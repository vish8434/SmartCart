// One-off: gives every product with a single SVG image two extra gallery images (alternate views).
// Usage: node scripts/addGalleryImages.js   (skips products that already have 2+ images)
const fs = require('node:fs');
const path = require('node:path');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const PRODUCTS = path.join(__dirname, '..', 'data', 'products.json');
const root = path.join(__dirname, '..');

const FONT = 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const views = [
  (emoji) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#FFFFFF"/>
  <circle cx="200" cy="140" r="110" fill="#F1F5F9"/>
  <text x="200" y="190" font-size="150" text-anchor="middle" font-family="${FONT}">${emoji}</text>
  <text x="200" y="278" font-size="20" text-anchor="middle" font-family="Arial, sans-serif" fill="#475569">Close-up view</text>
</svg>
`,
  (emoji, name) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="#ECFDF5"/>
  <text x="95" y="150" font-size="70" text-anchor="middle" font-family="${FONT}" opacity="0.55">${emoji}</text>
  <text x="305" y="150" font-size="70" text-anchor="middle" font-family="${FONT}" opacity="0.55">${emoji}</text>
  <text x="200" y="185" font-size="110" text-anchor="middle" font-family="${FONT}">${emoji}</text>
  <text x="200" y="262" font-size="20" text-anchor="middle" font-family="Arial, sans-serif" fill="#065F46">${esc(name)} - family pack</text>
</svg>
`,
];

const products = readJSON(PRODUCTS);
let updated = 0;
for (const p of products) {
  if ((p.images && p.images.length > 1) || !p.image || !p.image.endsWith('.svg')) continue;
  const file = path.join(root, p.image);
  if (!fs.existsSync(file)) continue;
  const emoji = (fs.readFileSync(file, 'utf-8').match(/font-size="120"[^>]*>([^<]+)</) || [])[1];
  if (!emoji) continue;
  const extra = views.map((render, i) => {
    const rel = `/uploads/products/product-${p.id}-${i + 2}.svg`;
    fs.writeFileSync(path.join(root, rel), render(emoji, p.name), 'utf-8');
    return rel;
  });
  p.images = [p.image, ...extra];
  updated += 1;
}
writeJSON(PRODUCTS, products);
console.log(`Added gallery images to ${updated} products`);
