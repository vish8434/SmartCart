const PDFDocument = require('pdfkit');

/**
 * Streams a PDF invoice for the given order directly to the HTTP response.
 * order: { order_number, created_at, grand_total, total_amount, gst_amount, customer: {name, email, address}, items: [...] }
 */
function generateInvoicePDF(order, res) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.order_number}.pdf`);

  doc.pipe(res);

  // Header
  doc.fontSize(20).font('Helvetica-Bold').text('SMART CART', { align: 'left' });
  doc.fontSize(10).font('Helvetica').text('AI-Powered QR Based Shopping Cart and Billing System');
  doc.moveDown(0.5);
  doc.text('----------------------------------------------------------------------------------------');

  // Invoice meta
  doc.moveDown(0.5);
  doc.fontSize(14).font('Helvetica-Bold').text('TAX INVOICE', { align: 'center' });
  doc.moveDown(0.5);

  doc.fontSize(10).font('Helvetica');
  doc.text(`Order Number: ${order.order_number}`);
  doc.text(`Date & Time: ${new Date(order.created_at).toLocaleString('en-IN')}`);
  doc.moveDown(0.5);
  doc.text(`Customer Name: ${order.customer.name}`);
  doc.text(`Email: ${order.customer.email}`);
  if (order.customer.address) doc.text(`Address: ${order.customer.address}`);
  doc.moveDown(1);

  // Table header
  const tableTop = doc.y;
  doc.font('Helvetica-Bold');
  doc.text('Product', 50, tableTop, { width: 200 });
  doc.text('Qty', 260, tableTop, { width: 60, align: 'right' });
  doc.text('Price', 330, tableTop, { width: 80, align: 'right' });
  doc.text('Subtotal', 420, tableTop, { width: 100, align: 'right' });
  doc.moveDown(0.3);
  doc.font('Helvetica').text('----------------------------------------------------------------------------------------');

  // Table rows
  order.items.forEach((item) => {
    const rowY = doc.y + 4;
    doc.text(item.product_name, 50, rowY, { width: 200 });
    doc.text(String(item.quantity), 260, rowY, { width: 60, align: 'right' });
    doc.text(`Rs. ${Number(item.price).toFixed(2)}`, 330, rowY, { width: 80, align: 'right' });
    doc.text(`Rs. ${Number(item.subtotal).toFixed(2)}`, 420, rowY, { width: 100, align: 'right' });
    doc.moveDown(0.8);
  });

  doc.text('----------------------------------------------------------------------------------------');
  doc.moveDown(0.5);

  // Totals
  doc.font('Helvetica').text(`Subtotal: Rs. ${Number(order.total_amount).toFixed(2)}`, { align: 'right' });
  doc.text(`GST: Rs. ${Number(order.gst_amount).toFixed(2)}`, { align: 'right' });
  doc.font('Helvetica-Bold').fontSize(12).text(`Grand Total: Rs. ${Number(order.grand_total).toFixed(2)}`, { align: 'right' });

  doc.moveDown(2);
  doc.fontSize(9).font('Helvetica').text('Thank you for shopping with Smart Cart!', { align: 'center' });

  doc.end();
}

module.exports = { generateInvoicePDF };
