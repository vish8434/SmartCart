// One-off: creates a demo delivery login and hands the existing shipped dummy order to them.
// Usage: node scripts/seedDeliveryUser.js        (safe to re-run)
// Demo login -> email: delivery@smartcart.com   password: delivery123   (change it after the first login!)
const path = require('node:path');
const bcrypt = require('bcrypt');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

const USERS = path.join(__dirname, '..', 'data', 'users.json');
const ORDERS = path.join(__dirname, '..', 'data', 'orders.json');

(async () => {
  const users = readJSON(USERS);
  let person = users.find((u) => u.email === 'delivery@smartcart.com');
  if (!person) {
    person = {
      id: nextId(users),
      name: 'Ravi Delivery',
      email: 'delivery@smartcart.com',
      password: await bcrypt.hash('delivery123', 10),
      phone: '9812345670',
      address: null,
      role: 'delivery',
      is_active: 1,
      created_at: new Date().toISOString(),
    };
    users.push(person);
    writeJSON(USERS, users);
    console.log(`Created delivery user #${person.id}`);
  }

  const orders = readJSON(ORDERS);
  let assigned = 0;
  for (const o of orders) {
    if (o.status !== 'shipped' || o.assigned_to) continue;
    o.assigned_to = person.id;
    o.delivery_otp = o.delivery_otp || String(1000 + Math.floor(Math.random() * 9000));
    assigned += 1;
    console.log(`Assigned ${o.order_number} to ${person.name} (customer OTP: ${o.delivery_otp})`);
  }
  writeJSON(ORDERS, orders);
  console.log(`Done. ${assigned} shipped order(s) assigned.`);
})();
