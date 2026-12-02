const orderModel = require('../models/orderModel');
const orderDetailModel = require('../models/orderDetailModel');
const { generateInvoicePDF } = require('../utils/pdfGenerator');

/**
 * Builds the invoice payload for an order and streams the generated PDF to the response.
 */
async function streamOrderInvoice(orderId, res) {
  const order = await orderModel.findOrderById(orderId);
  if (!order) {
    throw new Error('Order not found');
  }

  const items = await orderDetailModel.findDetailsByOrderId(orderId);

  const invoiceData = {
    order_number: order.order_number,
    created_at: order.created_at,
    total_amount: order.total_amount,
    gst_amount: order.gst_amount,
    grand_total: order.grand_total,
    customer: {
      name: order.customer_name,
      email: order.customer_email,
      address: order.customer_address,
    },
    items,
  };

  generateInvoicePDF(invoiceData, res);
}

module.exports = { streamOrderInvoice };
