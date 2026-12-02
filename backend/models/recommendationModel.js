const path = require('node:path');
const { readJSON } = require('../utils/jsonStore');

// TEMPORARY: file-based recommendation lookup used while no MySQL server is available.
const PRODUCTS_FILE = path.join(__dirname, '..', 'data', 'products.json');
const RECOMMENDATIONS_FILE = path.join(__dirname, '..', 'data', 'recommendations.json');

// Returns products from the same category as the given product, excluding itself,
// ranked by any stored recommendation score first, falling back to popularity.
async function getRecommendationsForProduct(productId, limit = 4) {
  const products = readJSON(PRODUCTS_FILE).filter((p) => p.is_active);
  const id = Number(productId);

  const stored = readJSON(RECOMMENDATIONS_FILE)
    .filter((r) => r.product_id === id)
    .sort((a, b) => b.score - a.score)
    .map((r) => products.find((p) => p.id === r.recommended_product_id))
    .filter(Boolean)
    .slice(0, limit);

  if (stored.length >= limit) return stored;

  const current = products.find((p) => p.id === id);
  const existingIds = new Set([...stored.map((p) => p.id), id]);
  const sameCategory = current
    ? products
        .filter((p) => p.category_id === current.category_id && !existingIds.has(p.id))
        .sort((a, b) => b.stock - a.stock)
        .slice(0, limit - stored.length)
    : [];

  return [...stored, ...sameCategory];
}

module.exports = { getRecommendationsForProduct };
