const QRCode = require('qrcode');
const path = require('node:path');
const fs = require('node:fs');

const qrDir = path.join(__dirname, '..', 'uploads', 'qrcodes');
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

/**
 * Generates a QR code PNG file encoding the product SKU/id and saves it to disk.
 * Returns the relative public path to be stored in products.qr_code.
 */
async function generateProductQRCode(productId, sku) {
  const payload = JSON.stringify({ productId, sku });
  const fileName = `product-${productId}.png`;
  const filePath = path.join(qrDir, fileName);

  await QRCode.toFile(filePath, payload, {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 300,
    margin: 1,
  });

  return `/uploads/qrcodes/${fileName}`;
}

module.exports = { generateProductQRCode };
