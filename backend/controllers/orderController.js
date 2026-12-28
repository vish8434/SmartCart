const cartModel = require('../models/cartModel');
const addressModel = require('../models/addressModel');
const productModel = require('../models/productModel');
const orderModel = require('../models/orderModel');
const orderDetailModel = require('../models/orderDetailModel');
const paymentModel = require('../models/paymentModel');
const invoiceService = require('../services/invoiceService');
const userModel = require('../models/userModel');
const { validatePayment } = require('../utils/paymentValidator');

function generateOrderNumber() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `SC-${timestamp}-${random}`;
}

// The delivery OTP is for the customer who owns the order, and only while it is out for delivery.
// The return pickup OTP is likewise shown only to the owner while a pickup is pending.
// Admins and delivery staff never receive them, so they can't be used to fake a handover.
function withVisibleOtp(order, viewer) {
  const { delivery_otp, ...rest } = order;
  const isOwner = viewer && viewer.id === order.user_id;
  if (rest.return_request) {
    const { pickup_otp, ...request } = rest.return_request;
    rest.return_request = isOwner && request.status === 'approved' ? { ...request, pickup_otp } : request;
  }
  return isOwner && order.status === 'shipped' ? { ...rest, delivery_otp } : rest;
}

// Adds the assigned delivery person's name/phone for admin and delivery views.
async function withAssignee(order) {
  let view = { ...order, assigned_name: null, assigned_phone: null };
  if (order.assigned_to) {
    const person = await userModel.findUserById(order.assigned_to);
    view = { ...view, assigned_name: person?.name || null, assigned_phone: person?.phone || null };
  }
  if (order.return_request?.pickup_assigned_to) {
    const picker = await userModel.findUserById(order.return_request.pickup_assigned_to);
    view.return_request = { ...order.return_request, pickup_assigned_name: picker?.name || null };
  }
  return view;
}

// @route POST /api/orders/create  (body: payment_method, address_id)
async function createOrder(req, res, next) {
  try {
    const { payment_method = 'cash', payment_details } = req.body;
    const payment = validatePayment(payment_method, payment_details);
    if (payment.error) {
      return res.status(400).json({ success: false, message: payment.error });
    }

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

    let cartItems = await cartModel.getCartByUser(req.user.id);
    // Buy Now sends product_ids so only those items are ordered; otherwise the whole cart is.
    const selectedIds = Array.isArray(req.body.product_ids) ? req.body.product_ids.map(Number) : null;
    if (selectedIds && selectedIds.length > 0) {
      cartItems = cartItems.filter((i) => selectedIds.includes(Number(i.product_id)));
    }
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

    await paymentModel.createPayment({
      orderId,
      paymentMethod: payment_method,
      amount: grandTotal,
      transactionId: `TXN-${Date.now()}`,
      status: payment.paid ? 'success' : 'pending',
      details: payment.summary,
    });

    if (payment.paid) await orderModel.updateOrderStatus(orderId, 'paid');
    if (selectedIds && selectedIds.length > 0) {
      for (const item of cartItems) await cartModel.removeFromCart(req.user.id, item.product_id);
    } else {
      await cartModel.clearCart(req.user.id);
    }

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
    const details = await orderDetailModel.listAllDetails();
    // Attach a short item list (no cost price) so the order cards can show what was bought.
    const withItems = orders.map((o) => ({
      ...withVisibleOtp(o, req.user),
      items: details
        .filter((d) => d.order_id === o.id)
        .map(({ product_name, quantity, price }) => ({ product_name, quantity, price })),
    }));
    res.json({ success: true, orders: withItems });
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
    const view = await withAssignee(withVisibleOtp(order, req.user));
    if (req.user.role === 'admin') {
      const result = orderDetailModel.profitOf(items);
      return res.json({
        success: true,
        order: { ...view, items, payment, cost: result?.cost ?? null, profit: result?.profit ?? null },
      });
    }
    const publicItems = items.map(({ cost_price, ...rest }) => rest);
    res.json({ success: true, order: { ...view, items: publicItems, payment } });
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
    const withProfit = await Promise.all(
      rows.map(async (o) => {
        const base = await withAssignee(withVisibleOtp(o, null));
        if (o.status === 'cancelled' || o.status === 'returned') return { ...base, profit: 0 };
        const result = orderDetailModel.profitOf(allDetails.filter((d) => d.order_id === o.id));
        return { ...base, profit: result ? result.profit : null };
      })
    );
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
    res.json({ success: true, message: 'Order cancelled', order: withVisibleOtp(updated, req.user) });
  } catch (err) {
    next(err);
  }
}

const RETURN_WINDOW_DAYS = 7;

// @route PUT /api/orders/:id/return  (order owner, delivered orders within the return window)  body: { reason }
async function requestReturn(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only delivered orders can be returned' });
    }
    if (order.return_request) {
      return res.status(400).json({ success: false, message: 'A return has already been requested for this order' });
    }
    const deliveredAt = new Date(order.delivered_at || order.updated_at).getTime();
    if (Date.now() - deliveredAt > RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000) {
      return res.status(400).json({ success: false, message: `The ${RETURN_WINDOW_DAYS}-day return window has passed` });
    }
    const reason = req.body.reason?.trim();
    if (!reason) {
      return res.status(400).json({ success: false, message: 'Please tell us why you are returning this order' });
    }

    await orderModel.requestReturn(order.id, reason.slice(0, 255));
    const updated = await orderModel.findOrderById(order.id);
    res.json({ success: true, message: 'Return requested', order: withVisibleOtp(updated, req.user) });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/orders/:id/return/resolve (admin)  body: { approve: boolean, note?, assigned_to? }
// Approving needs a delivery person for the pickup; stock and refund follow once they collect the item.
async function resolveReturn(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.return_request?.status !== 'requested') {
      return res.status(400).json({ success: false, message: 'This order has no pending return request' });
    }
    const approve = req.body.approve === true;
    let picker = null;
    if (approve) {
      picker = req.body.assigned_to ? await userModel.findUserById(req.body.assigned_to) : null;
      if (!picker || picker.role !== 'delivery' || !picker.is_active) {
        return res.status(400).json({ success: false, message: 'Choose an active delivery person for the pickup' });
      }
    }
    await orderModel.resolveReturn(order.id, approve, req.body.note?.trim(), picker?.id);
    const updated = await withAssignee(withVisibleOtp(await orderModel.findOrderById(order.id), null));
    res.json({
      success: true,
      message: approve ? `Return approved. Pickup assigned to ${picker.name}` : 'Return rejected',
      order: updated,
    });
  } catch (err) {
    next(err);
  }
}

// Orders move forward one step at a time; they can only be cancelled before they ship.
const ALLOWED_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
  returned: [],
};

// @route PUT /api/orders/:id/status (admin)  body: { status, courier_name?, tracking_number?, assigned_to? }
async function updateOrderStatus(req, res, next) {
  try {
    const { status, courier_name, tracking_number, assigned_to } = req.body;
    if (!Object.keys(ALLOWED_TRANSITIONS).includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const existing = await orderModel.findOrderById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (existing.status === status) {
      return res.status(400).json({ success: false, message: `Order is already ${status}` });
    }
    if (!ALLOWED_TRANSITIONS[existing.status].includes(status)) {
      const next = ALLOWED_TRANSITIONS[existing.status];
      return res.status(400).json({
        success: false,
        message: next.length
          ? `A ${existing.status} order can only move to: ${next.join(' or ')}`
          : `A ${existing.status} order cannot be changed any more`,
      });
    }

    let assignee = null;
    if (status === 'shipped') {
      if (!courier_name?.trim() || !tracking_number?.trim()) {
        return res.status(400).json({ success: false, message: 'Courier name and tracking number are required to ship an order' });
      }
      if (assigned_to) {
        assignee = await userModel.findUserById(assigned_to);
        if (!assignee || assignee.role !== 'delivery' || !assignee.is_active) {
          return res.status(400).json({ success: false, message: 'Choose an active delivery person' });
        }
      }
    }

    if (status === 'cancelled') {
      await applyCancellation(existing, 'Cancelled by admin');
    } else {
      await orderModel.updateOrderStatus(req.params.id, status, {
        courier_name: courier_name?.trim(),
        tracking_number: tracking_number?.trim(),
        assigned_to: assignee ? assignee.id : undefined,
        delivered_by: status === 'completed' ? req.user.id : undefined,
      });
    }
    const order = await orderModel.findOrderById(req.params.id);
    if (status === 'paid' || status === 'completed') await paymentModel.markSuccess(req.params.id);
    res.json({ success: true, message: 'Order status updated', order: withVisibleOtp(order, null) });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/orders/:id/assign (admin)  body: { assigned_to }  - reassign a shipped order
async function assignOrder(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.status !== 'shipped') {
      return res.status(400).json({ success: false, message: 'Only shipped orders can be assigned to a delivery person' });
    }
    const person = req.body.assigned_to ? await userModel.findUserById(req.body.assigned_to) : null;
    if (req.body.assigned_to && (!person || person.role !== 'delivery' || !person.is_active)) {
      return res.status(400).json({ success: false, message: 'Choose an active delivery person' });
    }
    await orderModel.assignOrder(order.id, person ? person.id : null);
    const updated = await withAssignee(withVisibleOtp(await orderModel.findOrderById(order.id), null));
    res.json({ success: true, message: person ? `Assigned to ${person.name}` : 'Assignment removed', order: updated });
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
  requestReturn,
  resolveReturn,
  updateOrderStatus,
  assignOrder,
};
