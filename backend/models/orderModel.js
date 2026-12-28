const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');
const userModel = require('./userModel');

// TEMPORARY: file-based order store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'orders.json');

const byNewest = (a, b) => b.created_at.localeCompare(a.created_at);
// Cancelled and returned orders no longer count as sales.
const notCancelled = (o) => o.status !== 'cancelled' && o.status !== 'returned';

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
    status_history: [{ status: 'pending', at: now }],
    created_at: now,
    updated_at: now,
  });
  writeJSON(DATA_FILE, orders);
  return id;
}

// Moves an order to a new status and records it in the timeline. `extra` carries shipping details
// (courier_name, tracking_number) when the order is marked shipped.
async function updateOrderStatus(orderId, status, extra = {}) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  if (order.status !== status) {
    order.status_history = [...(order.status_history || []), { status, at: now }];
  }
  order.status = status;
  order.updated_at = now;
  if (status === 'shipped') {
    order.courier_name = extra.courier_name || order.courier_name || null;
    order.tracking_number = extra.tracking_number || order.tracking_number || null;
    order.shipped_at = now;
    // The customer reads this 4-digit code to the delivery person at the door to confirm the handover.
    order.delivery_otp = order.delivery_otp || String(1000 + Math.floor(Math.random() * 9000));
    if (extra.assigned_to !== undefined) order.assigned_to = extra.assigned_to;
  }
  if (status === 'completed') {
    order.delivered_at = now;
    if (extra.delivered_by !== undefined) order.delivered_by = extra.delivered_by;
  }
  writeJSON(DATA_FILE, orders);
}

// Orders handed to a delivery person, newest first.
async function listByAssignee(userId) {
  const rows = readJSON(DATA_FILE)
    .filter((o) => o.assigned_to === Number(userId) && ['shipped', 'completed'].includes(o.status))
    .sort(byNewest);
  return Promise.all(rows.map(withCustomer));
}

async function assignOrder(orderId, userId) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  order.assigned_to = userId === null ? null : Number(userId);
  order.updated_at = new Date().toISOString();
  writeJSON(DATA_FILE, orders);
}

async function markCancelled(orderId, reason) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  order.status = 'cancelled';
  order.status_history = [...(order.status_history || []), { status: 'cancelled', at: now }];
  order.cancel_reason = reason || null;
  order.cancelled_at = now;
  order.updated_at = now;
  writeJSON(DATA_FILE, orders);
}

// A delivered order stays 'completed' while its return is pending; return_request tracks the request.
async function requestReturn(orderId, reason) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  order.return_request = { status: 'requested', reason, requested_at: now };
  order.updated_at = now;
  writeJSON(DATA_FILE, orders);
}

// Approving schedules a pickup: the assigned delivery person collects the item from the customer.
// The order only becomes 'returned' once the pickup is confirmed with the customer's OTP.
async function resolveReturn(orderId, approved, adminNote, pickupAssignedTo) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  order.return_request = {
    ...order.return_request,
    status: approved ? 'approved' : 'rejected',
    admin_note: adminNote || null,
    resolved_at: now,
  };
  if (approved) {
    order.return_request.pickup_assigned_to = Number(pickupAssignedTo);
    order.return_request.pickup_otp = String(1000 + Math.floor(Math.random() * 9000));
  }
  order.updated_at = now;
  writeJSON(DATA_FILE, orders);
}

async function completeReturnPickup(orderId, pickedUpBy) {
  const orders = readJSON(DATA_FILE);
  const order = orders.find((o) => o.id === Number(orderId));
  if (!order) return;
  const now = new Date().toISOString();
  order.status = 'returned';
  order.status_history = [...(order.status_history || []), { status: 'returned', at: now }];
  order.returned_at = now;
  order.return_request = { ...order.return_request, status: 'picked_up', picked_up_at: now, picked_up_by: Number(pickedUpBy) };
  order.updated_at = now;
  writeJSON(DATA_FILE, orders);
}

// Return pickups handed to a delivery person (pending and finished), newest first.
async function listReturnPickups(userId) {
  const rows = readJSON(DATA_FILE)
    .filter(
      (o) =>
        o.return_request?.pickup_assigned_to === Number(userId) &&
        ['approved', 'picked_up'].includes(o.return_request.status)
    )
    .sort(byNewest);
  return Promise.all(rows.map(withCustomer));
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
  listByAssignee,
  assignOrder,
  markCancelled,
  requestReturn,
  resolveReturn,
  completeReturnPickup,
  listReturnPickups,
  findOrderById,
  findOrdersByUser,
  listAllOrders,
  countOrders,
  sumSales,
  monthlyRevenue,
  dailyRevenue,
  activeOrderIds,
};
