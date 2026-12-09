const cartModel = require('../models/cartModel');
const addressModel = require('../models/addressModel');
const productModel = require('../models/productModel');
const orderModel = require('../models/orderModel');
const orderDetailModel = require('../models/orderDetailModel');
const paymentModel = require('../models/paymentModel');
const invoiceService = require('../services/invoiceService');

function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `SC-${timestamp}-${random}`;
}

// @route POST /api/orders/create  (body: payment_method, address_id)
async function createOrder(req, res, next) {
  try {
    const address = await addressModel.findById(req.body.address_id);
    if (!address || address.user_id !== req.user.id) {
      return res.status(400).json({ success: false, message: 'Please select a delivery address' });
    }
    const shippingAddress = {
      full_name: address.full_name,
      phone: address.phone,
      pincode: address.pincode,
      line1: address.line1,
      line2: address.line2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      type: address.type,
    };

    const cartItems = await cartModel.getCartByUser(req.user.id);
    if (cartItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    for (const item of cartItems) {
      if (item.stock < item.quantity) {
        return res
          .status(400)
          .json({ success: false, message: `Insufficient stock for product: ${item.name}` });
      }
    }

    let totalAmount = 0;
    let gstAmount = 0;
    cartItems.forEach((item) => {
      totalAmount += Number(item.subtotal);
      gstAmount += (Number(item.subtotal) * Number(item.gst_percent)) / 100;
    });
    const grandTotal = totalAmount + gstAmount;

    const orderId = await orderModel.createOrder({
      orderNumber: generateOrderNumber(),
      userId: req.user.id,
      totalAmount,
      gstAmount,
      grandTotal,
      shippingAddress,
    });

    for (const item of cartItems) {
      const costPrice = (await productModel.findProductById(item.product_id))?.cost_price ?? null;
      await orderDetailModel.addOrderDetail({
        orderId,
        productId: item.product_id,
        productName: item.name,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
        costPrice,
      });
      await productModel.decrementStock(item.product_id, item.quantity);
    }

    const { payment_method = 'cash' } = req.body;
    await paymentModel.createPayment({
      orderId,
      paymentMethod: payment_method,
      amount: grandTotal,
      transactionId: `TXN-${Date.now()}`,
      status: 'success',
    });

    await orderModel.updateOrderStatus(orderId, 'paid');
    await cartModel.clearCart(req.user.id);

    const order = await orderModel.findOrderById(orderId);
    res.status(201).json({ success: true, message: 'Order placed successfully', order });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/orders/history
async function getOrderHistory(req, res, next) {
  try {
    const orders = await orderModel.findOrdersByUser(req.user.id);
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/orders/:id
async function getOrderById(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const items = await orderDetailModel.findDetailsByOrderId(req.params.id);
    const payment = (await paymentModel.findPaymentByOrderId(req.params.id)) || null;

    // Cost and profit are business data: only admins see them.
    if (req.user.role === 'admin') {
      const result = orderDetailModel.profitOf(items);
      return res.json({
        success: true,
        order: { ...order, items, payment, cost: result?.cost ?? null, profit: result?.profit ?? null },
      });
    }
    const publicItems = items.map(({ cost_price, ...rest }) => rest);
    res.json({ success: true, order: { ...order, items: publicItems, payment } });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/orders/:id/invoice
async function downloadInvoice(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await invoiceService.streamOrderInvoice(req.params.id, res);
  } catch (err) {
    next(err);
  }
}

// @route GET /api/orders  (admin - manage orders)
async function getAllOrders(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = (page - 1) * limit;

    const { rows, total } = await orderModel.listAllOrders({ limit, offset });

    // Attach profit (admin-only route) so Manage Orders can show it; cancelled orders earn nothing.
    const allDetails = await orderDetailModel.listAllDetails();
    const withProfit = rows.map((o) => {
      if (o.status === 'cancelled') return { ...o, profit: 0 };
      const result = orderDetailModel.profitOf(allDetails.filter((d) => d.order_id === o.id));
      return { ...o, profit: result ? result.profit : null };
    });
    res.json({
      success: true,
      orders: withProfit,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

const CANCELLABLE_STATUSES = ['pending', 'paid'];

// Marks the order cancelled, returns its items to stock and refunds a successful payment.
async function applyCancellation(order, reason) {
  const items = await orderDetailModel.findDetailsByOrderId(order.id);
  for (const item of items) {
    await productModel.incrementStock(item.product_id, item.quantity);
  }
  await paymentModel.markRefunded(order.id);
  await orderModel.markCancelled(order.id, reason);
}

// @route PUT /api/orders/:id/cancel  (order owner, only before the order is shipped)
async function cancelOrder(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `A ${order.status} order cannot be cancelled`,
      });
    }

    await applyCancellation(order, req.body.reason?.trim());
    const updated = await orderModel.findOrderById(order.id);
    res.json({ success: true, message: 'Order cancelled', order: updated });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/orders/:id/status (admin)
async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'paid', 'shipped', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const existing = await orderModel.findOrderById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (existing.status === 'cancelled' && status !== 'cancelled') {
      return res.status(400).json({ success: false, message: 'A cancelled order cannot be reactivated' });
    }

    if (status === 'cancelled' && existing.status !== 'cancelled') {
      await applyCancellation(existing, 'Cancelled by admin');
    } else {
      await orderModel.updateOrderStatus(req.params.id, status);
    }
    const order = await orderModel.findOrderById(req.params.id);
    res.json({ success: true, message: 'Order status updated', order });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createOrder,
  getOrderHistory,
  getOrderById,
  downloadInvoice,
  getAllOrders,
  cancelOrder,
  updateOrderStatus,
};
