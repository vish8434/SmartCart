const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');
const userModel = require('./userModel');

// TEMPORARY: file-based order store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'orders.json');

const byNewest = (a, b) => b.created_at.localeCompare(a.created_at);
const notCancelled = (o) => o.status !== 'cancelled';

async function withCustomer(order) {
  const user = await userModel.findUserById(order.user_id);
  return {
    ...order,
    customer_name: user ? user.name : null,
    customer_email: user ? user.email : null,
    customer_address: user ? user.address : null,
  };
}

async function createOrder({ orderNumber, userId, totalAmount, gstAmount, grandTotal, shippingAddress = null }) {
  const orders = readJSON(DATA_FILE);
  const id = nextId(orders);
  const now = new Date().toISOString();
  orders.push({
    id,
    order_number: orderNumber,
    user_id: Number(userId),
    shipping_address: shippingAddress,
    total_amount: Number(totalAmount.toFixed(2)),
    gst_amount: Number(gstAmount.toFixed(2)),
    grand_total: Number(grandTotal.toFixed(2)),
    status: 'pending',
    created_at: now,
    updated_at: now,
  });
  writeJSON(DATA_FILE, orders);
  return id;
}

async function updateOrderStatus(orderId, status) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  order.status = status;
  order.updated_at = new Date().toISOString();
  writeJSON(DATA_FILE, orders);
}

async function markCancelled(orderId, reason) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  order.status = 'cancelled';
  order.cancel_reason = reason || null;
  order.cancelled_at = now;
  order.updated_at = now;
  writeJSON(DATA_FILE, orders);
}

async function findOrderById(id) {
  const order = readJSON(DATA_FILE).find((o) => o.id === Number(id));
  return order ? withCustomer(order) : undefined;
}

async function findOrdersByUser(userId) {
  return readJSON(DATA_FILE)
    .filter((o) => o.user_id === Number(userId))
    .sort(byNewest);
}

async function listAllOrders({ limit, offset }) {
  const all = readJSON(DATA_FILE).sort(byNewest);
  const rows = await Promise.all(all.slice(offset, offset + limit).map(withCustomer));
  return { rows, total: all.length };
}

async function countOrders() {
  return readJSON(DATA_FILE).length;
}

async function sumSales() {
  return Number(
    readJSON(DATA_FILE)
      .filter(notCancelled)
      .reduce((sum, o) => sum + o.grand_total, 0)
      .toFixed(2)
  );
}

function sumBy(orders, keyOf) {
  const totals = new Map();
  for (const o of orders) {
    const key = keyOf(o);
    totals.set(key, (totals.get(key) || 0) + o.grand_total);
  }
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b));
}

async function monthlyRevenue() {
  return sumBy(readJSON(DATA_FILE).filter(notCancelled), (o) => o.created_at.slice(0, 7))
    .slice(-12)
    .map(([month, revenue]) => ({ month, revenue: Number(revenue.toFixed(2)) }));
}

async function dailyRevenue() {
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = readJSON(DATA_FILE).filter((o) => notCancelled(o) && new Date(o.created_at).getTime() >= since);
  return sumBy(recent, (o) => o.created_at.slice(0, 10)).map(([day, revenue]) => ({
    day,
    revenue: Number(revenue.toFixed(2)),
  }));
}

// Ids of orders that count towards sales (not cancelled), used for top-selling products.
async function activeOrderIds() {
  return new Set(readJSON(DATA_FILE).filter(notCancelled).map((o) => o.id));
}

module.exports = {
  createOrder,
  updateOrderStatus,
  markCancelled,
  findOrderById,
  findOrdersByUser,
  listAllOrders,
  countOrders,
  sumSales,
  monthlyRevenue,
  dailyRevenue,
  activeOrderIds,
};
