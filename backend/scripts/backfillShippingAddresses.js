// One-off: gives orders that have no shipping address a copy of their customer's default saved address.
// Usage: node scripts/backfillShippingAddresses.js   (skips orders that already have one)
const path = require('node:path');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const dir = path.join(__dirname, '..', 'data');
const ORDERS = path.join(dir, 'orders.json');
const orders = readJSON(ORDERS);
const addresses = readJSON(path.join(dir, 'addresses.json'));

const FIELDS = ['full_name', 'phone', 'pincode', 'line1', 'line2', 'landmark', 'city', 'state', 'type'];
let done = 0;
const skipped = [];

for (const o of orders) {
  if (o.shipping_address) continue;
  const mine = addresses.filter((a) => a.user_id === o.user_id);
  const source = mine.find((a) => a.is_default) || mine[0];
  if (!source) {
    skipped.push(o.order_number);
    continue;
  }
  o.shipping_address = Object.fromEntries(FIELDS.map((f) => [f, source[f]]));
  done += 1;
}

writeJSON(ORDERS, orders);
console.log(`Added a shipping address to ${done} orders.${skipped.length ? ` No saved address for: ${skipped.join(', ')}` : ''}`);
