const orderModel = require('../models/orderModel');
const orderDetailModel = require('../models/orderDetailModel');
const paymentModel = require('../models/paymentModel');
const productModel = require('../models/productModel');

// Only what a delivery person needs: where to go, who to call, what is in the parcel, how it was paid.
// Never includes cost/profit, the customer's email, or the delivery OTP.
async function toDeliveryView(order) {
  const items = (await orderDetailModel.findDetailsByOrderId(order.id)).map(({ product_name, quantity }) => ({
    product_name,
    quantity,
  }));
  const payment = await paymentModel.findPaymentByOrderId(order.id);
  const a = order.shipping_address;
  return {
    id: order.id,
    order_number: order.order_number,
    status: order.status,
    grand_total: order.grand_total,
    courier_name: order.courier_name,
    tracking_number: order.tracking_number,
    shipped_at: order.shipped_at,
    delivered_at: order.delivered_at,
    return_status: order.return_request?.status || null,
    return_reason: order.return_request?.reason || null,
    picked_up_at: order.return_request?.picked_up_at || null,
    payment_method: payment?.payment_method || null,
    payment_status: payment?.payment_status || null,
    customer_name: a?.full_name || order.customer_name,
    customer_phone: a?.phone || null,
    address: a
      ? {
          line1: a.line1,
          line2: a.line2,
          landmark: a.landmark,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          type: a.type,
        }
      : null,
    items,
  };
}

// @route GET /api/delivery/orders  - orders assigned to the logged-in delivery person
async function getMyDeliveries(req, res, next) {
  try {
    const orders = await orderModel.listByAssignee(req.user.id);
    const views = await Promise.all(orders.map(toDeliveryView));
    const pickups = await Promise.all((await orderModel.listReturnPickups(req.user.id)).map(toDeliveryView));
    res.json({
      success: true,
      toDeliver: views.filter((o) => o.status === 'shipped'),
      delivered: views.filter((o) => o.status === 'completed').slice(0, 30),
      toPickup: pickups.filter((o) => o.return_status === 'approved'),
      pickedUp: pickups.filter((o) => o.return_status === 'picked_up').slice(0, 30),
    });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/delivery/orders/:id/deliver  body: { otp }
// The customer reads the 4-digit OTP from their order page to the delivery person at handover.
async function completeDelivery(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    if (!order || order.assigned_to !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Delivery not found' });
    }
    if (order.status !== 'shipped') {
      return res.status(400).json({ success: false, message: `This order is already ${order.status}` });
    }
    if (!/^\d{4}$/.test(String(req.body.otp || '')) || String(req.body.otp) !== order.delivery_otp) {
      return res.status(400).json({ success: false, message: 'Incorrect delivery OTP. Ask the customer to check their order page.' });
    }

    await orderModel.updateOrderStatus(order.id, 'completed', { delivered_by: req.user.id });
    await paymentModel.markSuccess(order.id);
    const updated = await orderModel.findOrderById(order.id);
    res.json({ success: true, message: 'Delivery confirmed', order: await toDeliveryView(updated) });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/delivery/orders/:id/pickup  body: { otp }
// The customer reads the 4-digit return OTP from their order page when handing the item back.
// Only now is the stock restored and the payment refunded.
async function completeReturnPickup(req, res, next) {
  try {
    const order = await orderModel.findOrderById(req.params.id);
    const request = order?.return_request;
    if (!order || request?.pickup_assigned_to !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Return pickup not found' });
    }
    if (request.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'This pickup is already completed' });
    }
    if (!/^\d{4}$/.test(String(req.body.otp || '')) || String(req.body.otp) !== request.pickup_otp) {
      return res.status(400).json({ success: false, message: 'Incorrect pickup OTP. Ask the customer to check their order page.' });
    }

    const items = await orderDetailModel.findDetailsByOrderId(order.id);
    for (const item of items) {
      await productModel.incrementStock(item.product_id, item.quantity);
    }
    await paymentModel.markRefunded(order.id);
    await orderModel.completeReturnPickup(order.id, req.user.id);
    const updated = await orderModel.findOrderById(order.id);
    res.json({ success: true, message: 'Return picked up. Refund issued.', order: await toDeliveryView(updated) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyDeliveries, completeDelivery, completeReturnPickup };
