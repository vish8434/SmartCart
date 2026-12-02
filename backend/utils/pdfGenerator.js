const PDFDocument = require('pdfkit');

const TEAL = '#0d9488';
const DARK = '#0f172a';
const MUTED = '#64748b';
const LINE = '#e2e8f0';
const STRIPE = '#f0fdfa';

const money = (v) => `Rs. ${Number(v).toFixed(2)}`;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

/**
 * Streams a PDF invoice for the given order directly to the HTTP response.
 * order: { order_number, created_at, status, total_amount, gst_amount, grand_total,
 *          customer: {name, email, address, phone}, payment: {payment_method, payment_status, transaction_id}, items: [...] }
 */
function generateInvoicePDF(order, res) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  const left = 40;
  const right = doc.page.width - 40;
  const width = right - left;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.order_number}.pdf`);
  doc.pipe(res);

  // Header band
  doc.rect(0, 0, doc.page.width, 100).fill(TEAL);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(26).text('SMART CART', left, 30);
  doc.font('Helvetica').fontSize(10).text('AI-Powered QR Based Shopping Cart and Billing System', left, 62);
  doc.font('Helvetica-Bold').fontSize(20).text('TAX INVOICE', left, 36, { width, align: 'right' });
  doc.font('Helvetica').fontSize(10).text(`# ${order.order_number}`, left, 64, { width, align: 'right' });

  // Meta + Bill To
  let y = 124;
  const colW = width / 2 - 10;
  const label = (text, x, yy) => doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8).text(text.toUpperCase(), x, yy);

  label('Billed / Shipped To', left, y);
  doc.fillColor(DARK).font('Helvetica-Bold').fontSize(12).text(order.customer.name || '-', left, y + 14, { width: colW });
  doc.font('Helvetica').fontSize(10).fillColor(DARK);
  if (order.customer.email) doc.text(order.customer.email, left, doc.y + 2, { width: colW });
  if (order.customer.address) doc.fillColor(MUTED).text(order.customer.address, left, doc.y + 2, { width: colW });
  const leftEnd = doc.y;

  const mx = left + width / 2 + 10;
  const meta = [
    ['Invoice Date', new Date(order.created_at).toLocaleString('en-IN')],
    ['Order Status', cap(order.status)],
    ['Payment', order.payment ? `${cap(order.payment.payment_method)} (${cap(order.payment.payment_status)})` : '-'],
  ];
  if (order.payment?.transaction_id) meta.push(['Transaction ID', order.payment.transaction_id]);
  let my = y;
  meta.forEach(([k, v]) => {
    label(k, mx, my);
    doc.fillColor(DARK).font('Helvetica').fontSize(10).text(v, mx, my + 11, { width: colW });
    my += 32;
  });

  y = Math.max(leftEnd, my) + 16;

  // Items table
  const cols = { name: left + 10, qty: left + 270, price: left + 330, sub: left + 420 };
  const drawHead = (yy) => {
    doc.rect(left, yy, width, 26).fill(DARK);
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
    doc.text('PRODUCT', cols.name, yy + 9, { width: 250 });
    doc.text('QTY', cols.qty, yy + 9, { width: 50, align: 'right' });
    doc.text('PRICE', cols.price, yy + 9, { width: 80, align: 'right' });
    doc.text('AMOUNT', cols.sub, yy + 9, { width: width - 420 - 10, align: 'right' });
    return yy + 26;
  };
  y = drawHead(y);

  order.items.forEach((item, i) => {
    const rowH = 28;
    if (y + rowH > doc.page.height - 160) {
      doc.addPage();
      y = drawHead(40);
    }
    if (i % 2 === 0) doc.rect(left, y, width, rowH).fill(STRIPE);
    doc.fillColor(DARK).font('Helvetica').fontSize(10);
    doc.text(item.product_name, cols.name, y + 9, { width: 250, ellipsis: true, lineBreak: false });
    doc.text(String(item.quantity), cols.qty, y + 9, { width: 50, align: 'right' });
    doc.text(money(item.price), cols.price, y + 9, { width: 80, align: 'right' });
    doc.text(money(item.subtotal), cols.sub, y + 9, { width: width - 420 - 10, align: 'right' });
    y += rowH;
  });
  doc.moveTo(left, y).lineTo(right, y).strokeColor(LINE).lineWidth(1).stroke();

  // Totals box
  if (y + 120 > doc.page.height - 80) {
    doc.addPage();
    y = 40;
  }
  y += 16;
  const boxX = right - 220;
  const totalRow = (k, v, yy) => {
    doc.fillColor(MUTED).font('Helvetica').fontSize(10).text(k, boxX, yy, { width: 100 });
    doc.fillColor(DARK).text(v, boxX + 100, yy, { width: 120, align: 'right' });
  };
  totalRow('Subtotal', money(order.total_amount), y);
  totalRow('GST', money(order.gst_amount), y + 18);
  doc.rect(boxX - 10, y + 42, 230, 34).fill(TEAL);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(12).text('Grand Total', boxX, y + 53, { width: 100 });
  doc.text(money(order.grand_total), boxX + 100, y + 53, { width: 120, align: 'right' });

  if (order.status === 'cancelled') {
    doc.fillColor('#dc2626').font('Helvetica-Bold').fontSize(12).text('CANCELLED', left, y + 53);
  }

  // Footer
  const fy = doc.page.height - 100;
  doc.moveTo(left, fy).lineTo(right, fy).strokeColor(LINE).stroke();
  doc.fillColor(MUTED).font('Helvetica').fontSize(9);
  doc.text('Thank you for shopping with Smart Cart!', left, fy + 12, { width, align: 'center', lineBreak: false });
  doc.text('This is a computer-generated invoice and does not require a signature.', left, fy + 26, {
    width, align: 'center', lineBreak: false,
  });

  doc.end();
}

module.exports = { generateInvoicePDF };
