const orderModel = require('../models/orderModel');
const orderDetailModel = require('../models/orderDetailModel');
const paymentModel = require('../models/paymentModel');
const { generateInvoicePDF } = require('../utils/pdfGenerator');

function formatAddress(a) {
  return [a.line1, a.line2, a.landmark, `${a.city}, ${a.state} - ${a.pincode}`, `Phone: ${a.phone}`]
    .filter(Boolean)
    .join(', ');
}

/**
 * Builds the invoice payload for an order and streams the generated PDF to the response.
 */
async function streamOrderInvoice(orderId, res) {
  const order = await orderModel.findOrderById(orderId);
  if (!order) {
    throw new Error('Order not found');
  }

  const items = await orderDetailModel.findDetailsByOrderId(orderId);
  const payment = await paymentModel.findPaymentByOrderId(orderId);

  const invoiceData = {
    order_number: order.order_number,
    created_at: order.created_at,
    status: order.status,
    payment,
    total_amount: order.total_amount,
    gst_amount: order.gst_amount,
    grand_total: order.grand_total,
    customer: {
      name: order.shipping_address?.full_name || order.customer_name,
      email: order.customer_email,
      address: order.shipping_address ? formatAddress(order.shipping_address) : order.customer_address,
    },
    items,
  };

  generateInvoicePDF(invoiceData, res);
}

module.exports = { streamOrderInvoice };
