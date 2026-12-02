const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based cart store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'cart.json');
const PRODUCTS_FILE = path.join(__dirname, '..', 'data', 'products.json');

async function getCartByUser(userId) {
  const products = readJSON(PRODUCTS_FILE);
  return readJSON(DATA_FILE)
    .filter((c) => c.user_id === Number(userId))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((c) => {
      const p = products.find((prod) => prod.id === c.product_id);
      if (!p) return null;
      return {
        cart_id: c.id,
        quantity: c.quantity,
        product_id: p.id,
        name: p.name,
        price: p.price,
        gst_percent: p.gst_percent,
        image: p.image,
        stock: p.stock,
        subtotal: p.price * c.quantity,
      };
    })
    .filter(Boolean);
}

async function findCartItem(userId, productId) {
  return readJSON(DATA_FILE).find(
    (c) => c.user_id === Number(userId) && c.product_id === Number(productId)
  );
}

async function addToCart(userId, productId, quantity) {
  const items = readJSON(DATA_FILE);
  const existing = items.find(
    (c) => c.user_id === Number(userId) && c.product_id === Number(productId)
  );
  if (existing) {
    existing.quantity += quantity;
  } else {
    items.push({
      id: nextId(items),
      user_id: Number(userId),
      product_id: Number(productId),
      quantity,
      created_at: new Date().toISOString(),
    });
  }
  writeJSON(DATA_FILE, items);
}

async function updateCartQuantity(userId, productId, quantity) {
  const items = readJSON(DATA_FILE);
  const item = items.find((c) => c.user_id === Number(userId) && c.product_id === Number(productId));
  if (!item) return;
  item.quantity = quantity;
  writeJSON(DATA_FILE, items);
}

async function removeFromCart(userId, productId) {
  const items = readJSON(DATA_FILE).filter(
    (c) => !(c.user_id === Number(userId) && c.product_id === Number(productId))
  );
  writeJSON(DATA_FILE, items);
}

async function clearCart(userId) {
  writeJSON(
    DATA_FILE,
    readJSON(DATA_FILE).filter((c) => c.user_id !== Number(userId))
  );
}

module.exports = {
  getCartByUser,
  findCartItem,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
};
