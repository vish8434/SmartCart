const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based order line-item store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'order_details.json');

async function addOrderDetail({ orderId, productId, productName, quantity, price, subtotal, costPrice = null }) {
  const details = readJSON(DATA_FILE);
  details.push({
    id: nextId(details),
    order_id: Number(orderId),
    product_id: Number(productId),
    product_name: productName,
    quantity: Number(quantity),
    price: Number(price),
    // Purchase price at the time of sale, so later cost changes never rewrite past profit.
    cost_price: costPrice === null || costPrice === undefined ? null : Number(costPrice),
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

// Gross profit of a set of order lines (selling subtotal minus cost). Returns null if any cost is unknown.
function profitOf(items) {
  if (!items.length || items.some((d) => d.cost_price === null || d.cost_price === undefined)) return null;
  const cost = items.reduce((s, d) => s + d.cost_price * d.quantity, 0);
  const revenue = items.reduce((s, d) => s + d.subtotal, 0);
  return { cost: Math.round(cost * 100) / 100, profit: Math.round((revenue - cost) * 100) / 100 };
}

module.exports = { addOrderDetail, findDetailsByOrderId, listAllDetails, profitOf };
