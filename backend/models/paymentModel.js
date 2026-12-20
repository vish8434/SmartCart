const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based payment store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'payments.json');

async function createPayment({ orderId, paymentMethod, amount, transactionId, status, details = {} }) {
  const payments = readJSON(DATA_FILE);
  const id = nextId(payments);
  payments.push({
    id,
    order_id: Number(orderId),
    payment_method: paymentMethod,
    payment_status: status,
    transaction_id: transactionId,
    amount: Number(Number(amount).toFixed(2)),
    ...details,
    created_at: new Date().toISOString(),
  });
  writeJSON(DATA_FILE, payments);
  return id;
}

// Cash is collected on pickup/delivery, so its pending payment becomes successful then.
async function markSuccess(orderId) {
  const payments = readJSON(DATA_FILE);
  const payment = payments.find((p) => p.order_id === Number(orderId) && p.payment_status === 'pending');
  if (!payment) return;
  payment.payment_status = 'success';
  writeJSON(DATA_FILE, payments);
}

async function findPaymentByOrderId(orderId) {
  return readJSON(DATA_FILE).find((p) => p.order_id === Number(orderId));
}

async function markRefunded(orderId) {
  const payments = readJSON(DATA_FILE);
  const payment = payments.find((p) => p.order_id === Number(orderId) && p.payment_status === 'success');
  if (!payment) return;
  payment.payment_status = 'refunded';
  writeJSON(DATA_FILE, payments);
}

module.exports = { createPayment, findPaymentByOrderId, markRefunded, markSuccess };
