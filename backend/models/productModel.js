const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');
const reviewModel = require('./reviewModel');
const orderModel = require('./orderModel');
const orderDetailModel = require('./orderDetailModel');

// TEMPORARY: file-based product store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'products.json');
const CATEGORIES_FILE = path.join(__dirname, '..', 'data', 'categories.json');

function withCategoryName(product, statsMap = reviewModel.getStatsMap()) {
  const category = readJSON(CATEGORIES_FILE).find((c) => c.id === product.category_id);
  return {
    ...product,
    images: product.images && product.images.length ? product.images : product.image ? [product.image] : [],
    mrp: product.mrp ?? null,
    category_name: category ? category.name : null,
    ...reviewModel.statsFor(statsMap, product.id),
  };
}

async function createProduct(data) {
  const products = readJSON(DATA_FILE);
  const id = nextId(products);
  const now = new Date().toISOString();
  products.push({
    id,
    name: data.name,
    description: data.description || null,
    price: Number(data.price),
    mrp: data.mrp ? Number(data.mrp) : null,
    cost_price: data.cost_price ? Number(data.cost_price) : null,
    gst_percent: Number(data.gst_percent ?? 5),
    stock: Number(data.stock),
    category_id: data.category_id ? Number(data.category_id) : null,
    image: (data.images && data.images[0]) || data.image || null,
    images: data.images && data.images.length ? data.images : data.image ? [data.image] : [],
    qr_code: null,
    sku: data.sku,
    is_active: 1,
    created_at: now,
    updated_at: now,
  });
  writeJSON(DATA_FILE, products);
  return id;
}

async function setProductQRCode(id, qrCodePath) {
  const products = readJSON(DATA_FILE);
  const product = products.find((p) => p.id === Number(id));
  if (!product) return;
  product.qr_code = qrCodePath;
  writeJSON(DATA_FILE, products);
}

async function updateProduct(id, data) {
  const products = readJSON(DATA_FILE);
  const product = products.find((p) => p.id === Number(id));
  if (!product) return;

  if (data.name !== undefined) product.name = data.name;
  if (data.description !== undefined) product.description = data.description;
  if (data.price !== undefined) product.price = Number(data.price);
  if (data.mrp !== undefined) product.mrp = data.mrp ? Number(data.mrp) : null;
  if (data.cost_price !== undefined) product.cost_price = data.cost_price ? Number(data.cost_price) : null;
  if (data.gst_percent !== undefined) product.gst_percent = Number(data.gst_percent);
  if (data.stock !== undefined) product.stock = Number(data.stock);
  if (data.category_id !== undefined) product.category_id = data.category_id ? Number(data.category_id) : null;
  // `images` is the full ordered gallery; `image` always mirrors the first one (cover image).
  if (data.images !== undefined) {
    product.images = data.images;
    product.image = data.images[0] || null;
  } else if (data.image !== undefined) {
    product.image = data.image;
  }
  product.updated_at = new Date().toISOString();

  writeJSON(DATA_FILE, products);
}

async function deleteProduct(id) {
  writeJSON(DATA_FILE, readJSON(DATA_FILE).filter((p) => p.id !== Number(id)));
}

async function findProductById(id) {
  const product = readJSON(DATA_FILE).find((p) => p.id === Number(id));
  return product ? withCategoryName(product) : undefined;
}

async function findProductBySKU(sku) {
  return readJSON(DATA_FILE).find((p) => p.sku === sku);
}

const SORTABLE_COLUMNS = new Set(['name', 'price', 'stock', 'created_at', 'rating']);

async function listProducts(query = {}) {
  const statsMap = reviewModel.getStatsMap();
  let products = readJSON(DATA_FILE).map((p) => withCategoryName(p, statsMap));

  if (query.search) {
    const term = query.search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term)
    );
  }
  if (query.category) {
    products = products.filter((p) => p.category_id === Number(query.category));
  }
  if (query.minPrice) {
    products = products.filter((p) => p.price >= Number(query.minPrice));
  }
  if (query.maxPrice) {
    products = products.filter((p) => p.price <= Number(query.maxPrice));
  }

  const sortBy = SORTABLE_COLUMNS.has(query.sortBy) ? query.sortBy : 'created_at';
  const sortDirection = query.sortOrder?.toLowerCase() === 'desc' ? -1 : 1;
  products.sort((a, b) => {
    if (a[sortBy] < b[sortBy]) return -1 * sortDirection;
    if (a[sortBy] > b[sortBy]) return 1 * sortDirection;
    return 0;
  });

  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(query.limit, 10) || 10, 1), 100);
  const total = products.length;
  const rows = products.slice((page - 1) * limit, page * limit);

  return { rows, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function decrementStock(productId, quantity) {
  const products = readJSON(DATA_FILE);
  const product = products.find((p) => p.id === Number(productId));
  if (product && product.stock >= quantity) {
    product.stock -= quantity;
    writeJSON(DATA_FILE, products);
  }
}

async function incrementStock(productId, quantity) {
  const products = readJSON(DATA_FILE);
  const product = products.find((p) => p.id === Number(productId));
  if (product) {
    product.stock += Number(quantity);
    writeJSON(DATA_FILE, products);
  }
}

// Admin restock: adds to the current stock and keeps a log of who added how much and why.
async function addStock(productId, quantity, { userId, note } = {}) {
  const products = readJSON(DATA_FILE);
  const product = products.find((p) => p.id === Number(productId));
  if (!product) return undefined;
  product.stock += Number(quantity);
  product.stock_history = [
    ...(product.stock_history || []),
    { quantity: Number(quantity), note: note || null, added_by: userId ?? null, at: new Date().toISOString() },
  ];
  writeJSON(DATA_FILE, products);
  return product;
}

async function countProducts() {
  return readJSON(DATA_FILE).length;
}

async function topSellingProducts(limit = 5) {
  const activeIds = await orderModel.activeOrderIds();
  const sold = new Map();
  for (const d of await orderDetailModel.listAllDetails()) {
    if (!activeIds.has(d.order_id)) continue;
    sold.set(d.product_id, (sold.get(d.product_id) || 0) + d.quantity);
  }
  const products = readJSON(DATA_FILE);
  return [...sold.entries()]
    .map(([id, total_sold]) => ({ id, name: products.find((p) => p.id === id)?.name || 'Deleted product', total_sold }))
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, limit);
}

// Purchase (cost) price is admin-only business data: remove it from anything a shopper can see.
function stripCost(product) {
  if (!product) return product;
  const { cost_price, stock_history, ...rest } = product;
  return rest;
}

module.exports = {
  stripCost,
  createProduct,
  setProductQRCode,
  updateProduct,
  deleteProduct,
  findProductById,
  findProductBySKU,
  listProducts,
  decrementStock,
  incrementStock,
  addStock,
  countProducts,
  topSellingProducts,
};
