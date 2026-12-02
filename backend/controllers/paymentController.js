const orderModel = require('../models/orderModel');
const paymentModel = require('../models/paymentModel');

// @route POST /api/payment/create
// Simulated payment gateway integration (cash/card/upi/wallet) suitable for an academic project.
async function createPayment(req, res, next) {
  try {
    const { order_id, payment_method } = req.body;

    const order = await orderModel.findOrderById(order_id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const existingPayment = await paymentModel.findPaymentByOrderId(order_id);
    if (existingPayment && existingPayment.payment_status === 'success') {
      return res.status(409).json({ success: false, message: 'Order already paid' });
    }

    const transactionId = `TXN-${Date.now()}`;
    await paymentModel.createPayment({
      orderId: order_id,
      paymentMethod: payment_method || 'cash',
      amount: order.grand_total,
      transactionId,
      status: 'success',
    });

    await orderModel.updateOrderStatus(order_id, 'paid');

    res.status(201).json({
      success: true,
      message: 'Payment processed successfully',
      transaction_id: transactionId,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createPayment };
