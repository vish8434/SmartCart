const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based order line-item store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'order_details.json');

async function addOrderDetail({ orderId, productId, productName, quantity, price, subtotal }) {
  const details = readJSON(DATA_FILE);
  details.push({
    id: nextId(details),
    order_id: Number(orderId),
    product_id: Number(productId),
    product_name: productName,
    quantity: Number(quantity),
    price: Number(price),
    subtotal: Number(subtotal),
  });
  writeJSON(DATA_FILE, details);
}

async function findDetailsByOrderId(orderId) {
  return readJSON(DATA_FILE).filter((d) => d.order_id === Number(orderId));
}

async function listAllDetails() {
  return readJSON(DATA_FILE);
}

module.exports = { addOrderDetail, findDetailsByOrderId, listAllDetails };
