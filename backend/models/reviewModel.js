const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based review store, same approach as the other models while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'reviews.json');

async function listByProduct(productId) {
  return readJSON(DATA_FILE)
    .filter((r) => r.product_id === Number(productId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function listAll() {
  return readJSON(DATA_FILE).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function findById(id) {
  return readJSON(DATA_FILE).find((r) => r.id === Number(id));
}

// One review per user per product: a second submission updates the existing one.
async function upsertReview({ product_id, user_id, user_name, rating, comment }) {
  const reviews = readJSON(DATA_FILE);
  const now = new Date().toISOString();
  let review = reviews.find((r) => r.product_id === Number(product_id) && r.user_id === user_id);

  if (review) {
    review.rating = Number(rating);
    review.comment = comment || null;
    review.user_name = user_name;
    review.updated_at = now;
  } else {
    review = {
      id: nextId(reviews),
      product_id: Number(product_id),
      user_id,
      user_name,
      rating: Number(rating),
      comment: comment || null,
      created_at: now,
      updated_at: now,
    };
    reviews.push(review);
  }

  writeJSON(DATA_FILE, reviews);
  return review;
}

async function deleteReview(id) {
  writeJSON(DATA_FILE, readJSON(DATA_FILE).filter((r) => r.id !== Number(id)));
}

// Map of productId -> { rating, rating_count } so product lists need a single file read.
function getStatsMap() {
  const map = new Map();
  for (const r of readJSON(DATA_FILE)) {
    const entry = map.get(r.product_id) || { sum: 0, count: 0 };
    entry.sum += r.rating;
    entry.count += 1;
    map.set(r.product_id, entry);
  }
  const stats = new Map();
  for (const [id, { sum, count }] of map) {
    stats.set(id, { rating: Math.round((sum / count) * 10) / 10, rating_count: count });
  }
  return stats;
}

function statsFor(statsMap, productId) {
  return statsMap.get(productId) || { rating: 0, rating_count: 0 };
}

module.exports = { listByProduct, listAll, findById, upsertReview, deleteReview, getStatsMap, statsFor };
