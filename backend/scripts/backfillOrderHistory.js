// One-off: adds a status timeline (status_history) to orders created before the shipping workflow existed.
// Usage: node scripts/backfillOrderHistory.js   (skips orders that already have a history)
const path = require('node:path');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const FILE = path.join(__dirname, '..', 'data', 'orders.json');
const FLOW = ['pending', 'paid', 'shipped', 'completed'];
const HOUR = 3600000;

const orders = readJSON(FILE);
let done = 0;

for (const o of orders) {
  if (o.status_history?.length) continue;
  const start = new Date(o.created_at).getTime();
  const end = new Date(o.updated_at || o.created_at).getTime();
  // Steps up to the current status; a cancelled order is assumed to have been cancelled right after payment.
  const reached = o.status === 'cancelled' ? ['pending', 'paid', 'cancelled'] : FLOW.slice(0, FLOW.indexOf(o.status) + 1);
  const span = Math.max(end - start, reached.length * HOUR);
  o.status_history = reached.map((status, i) => ({
    status,
    at: new Date(i === reached.length - 1 && o.status === 'cancelled' && o.cancelled_at
      ? new Date(o.cancelled_at).getTime()
      : start + (span / reached.length) * i).toISOString(),
  }));
  if (o.status === 'shipped' || o.status === 'completed') {
    o.courier_name = o.courier_name || 'Delhivery';
    o.tracking_number = o.tracking_number || `DLV${String(1000000 + o.id * 7919).slice(0, 9)}`;
    o.shipped_at = o.status_history.find((h) => h.status === 'shipped').at;
  }
  if (o.status === 'completed') o.delivered_at = o.status_history.find((h) => h.status === 'completed').at;
  done += 1;
}

writeJSON(FILE, orders);
console.log(`Added status history to ${done} orders`);
