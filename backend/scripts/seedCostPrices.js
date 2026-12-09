// One-off: fills in a purchase (cost) price for products that have none, and backfills past order lines.
// Strategy: cost = selling price minus a margin that depends on the category (typical retail margins),
// with a little random spread so products don't all look identical. Admin can edit any cost afterwards.
// Usage: node scripts/seedCostPrices.js   (never overwrites a cost that already exists)
const path = require('node:path');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const dir = path.join(__dirname, '..', 'data');
const PRODUCTS = path.join(dir, 'products.json');
const CATEGORIES = path.join(dir, 'categories.json');
const DETAILS = path.join(dir, 'order_details.json');

// [min margin %, max margin %] of the selling price
const MARGINS = {
  Groceries: [8, 15], Beverages: [20, 30], Snacks: [25, 35], Dairy: [10, 18], 'Personal Care': [30, 45],
  Electronic: [15, 25], Fashion: [35, 50], 'Home & Kitchen': [30, 40], 'Books & Stationery': [25, 35],
  'Toys & Games': [30, 45], 'Sports & Fitness': [25, 40],
};
const DEFAULT_MARGIN = [20, 30];

const products = readJSON(PRODUCTS);
const categories = readJSON(CATEGORIES);
let filled = 0;

for (const p of products) {
  if (p.cost_price !== undefined && p.cost_price !== null) continue;
  const cat = categories.find((c) => c.id === p.category_id)?.name;
  const [lo, hi] = MARGINS[cat] || DEFAULT_MARGIN;
  const margin = lo + Math.random() * (hi - lo);
  p.cost_price = Math.max(1, Math.round(p.price * (1 - margin / 100) * 100) / 100);
  filled += 1;
}
writeJSON(PRODUCTS, products);

const details = readJSON(DETAILS);
let backfilled = 0;
for (const d of details) {
  if (d.cost_price !== undefined && d.cost_price !== null) continue;
  const cost = products.find((p) => p.id === d.product_id)?.cost_price;
  if (cost !== undefined) {
    d.cost_price = cost;
    backfilled += 1;
  }
}
writeJSON(DETAILS, details);

console.log(`Cost price set on ${filled} products; backfilled ${backfilled} order lines`);
