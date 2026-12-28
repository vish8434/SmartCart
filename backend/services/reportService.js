const path = require('node:path');
const { readJSON } = require('../utils/jsonStore');

const dataFile = (name) => path.join(__dirname, '..', 'data', `${name}.json`);
const r2 = (n) => Math.round(n * 100) / 100;
const LOW_STOCK_LIMIT = 30;

const sortDesc = (rows, key) => rows.sort((a, b) => b[key] - a[key]);

// Builds every admin report from the JSON stores. Cancelled orders are excluded from revenue figures.
function buildReports() {
  const products = readJSON(dataFile('products'));
  const categories = readJSON(dataFile('categories'));
  const orders = readJSON(dataFile('orders'));
  const details = readJSON(dataFile('order_details'));
  const payments = readJSON(dataFile('payments'));
  const users = readJSON(dataFile('users'));
  const reviews = readJSON(dataFile('reviews'));

  const active = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'returned');
  const activeIds = new Set(active.map((o) => o.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Uncategorized';
  const userById = new Map(users.map((u) => [u.id, u]));

  const totalRevenue = active.reduce((s, o) => s + o.grand_total, 0);
  const cancelled = orders.filter((o) => o.status === 'cancelled');

  // ---- Overview KPIs ----
  const overview = {
    totalRevenue: r2(totalRevenue),
    totalOrders: orders.length,
    activeOrders: active.length,
    cancelledOrders: cancelled.length,
    cancellationRate: orders.length ? r2((cancelled.length / orders.length) * 100) : 0,
    avgOrderValue: active.length ? r2(totalRevenue / active.length) : 0,
    totalGst: r2(active.reduce((s, o) => s + o.gst_amount, 0)),
    customers: users.filter((u) => u.role === 'customer').length,
    products: products.length,
    reviews: reviews.length,
    avgRating: reviews.length ? r2(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0,
  };

  // ---- Sales by category (units + revenue from line items) ----
  const catMap = new Map();
  for (const d of details) {
    if (!activeIds.has(d.order_id)) continue;
    const name = catName(productById.get(d.product_id)?.category_id);
    const row = catMap.get(name) || { category: name, units: 0, revenue: 0 };
    row.units += d.quantity;
    row.revenue += d.subtotal;
    catMap.set(name, row);
  }
  const salesByCategory = sortDesc([...catMap.values()].map((r) => ({ ...r, revenue: r2(r.revenue) })), 'revenue');

  // ---- Best sellers ----
  const prodMap = new Map();
  for (const d of details) {
    if (!activeIds.has(d.order_id)) continue;
    const row = prodMap.get(d.product_id) || { product: d.product_name, units: 0, revenue: 0 };
    row.units += d.quantity;
    row.revenue += d.subtotal;
    prodMap.set(d.product_id, row);
  }
  const bestSellers = sortDesc([...prodMap.values()].map((r) => ({ ...r, revenue: r2(r.revenue) })), 'units').slice(0, 10);

  // ---- Order status breakdown ----
  const statusMap = new Map();
  for (const o of orders) {
    const row = statusMap.get(o.status) || { status: o.status, orders: 0, amount: 0 };
    row.orders += 1;
    row.amount += o.grand_total;
    statusMap.set(o.status, row);
  }
  const orderStatus = [...statusMap.values()].map((r) => ({ ...r, amount: r2(r.amount) }));

  // ---- Payment methods ----
  const payMap = new Map();
  for (const p of payments) {
    const row = payMap.get(p.payment_method) || { method: p.payment_method, payments: 0, amount: 0, refunded: 0 };
    row.payments += 1;
    if (p.payment_status === 'success') row.amount += p.amount;
    if (p.payment_status === 'refunded') row.refunded += p.amount;
    payMap.set(p.payment_method, row);
  }
  const paymentMethods = [...payMap.values()].map((r) => ({ ...r, amount: r2(r.amount), refunded: r2(r.refunded) }));

  // ---- Top customers ----
  const custMap = new Map();
  for (const o of active) {
    const u = userById.get(o.user_id);
    const row = custMap.get(o.user_id) || { customer: u?.name || 'Unknown', email: u?.email || '', orders: 0, spent: 0 };
    row.orders += 1;
    row.spent += o.grand_total;
    custMap.set(o.user_id, row);
  }
  const topCustomers = sortDesc([...custMap.values()].map((r) => ({ ...r, spent: r2(r.spent) })), 'spent').slice(0, 10);

  // ---- Sales by state (from the saved shipping address) ----
  const stateMap = new Map();
  for (const o of active) {
    const state = o.shipping_address?.state || 'Not recorded';
    const row = stateMap.get(state) || { state, orders: 0, revenue: 0 };
    row.orders += 1;
    row.revenue += o.grand_total;
    stateMap.set(state, row);
  }
  const salesByState = sortDesc([...stateMap.values()].map((r) => ({ ...r, revenue: r2(r.revenue) })), 'revenue');

  // ---- Daily revenue, last 30 days ----
  const since = Date.now() - 30 * 86400000;
  const dayMap = new Map();
  for (const o of active) {
    if (new Date(o.created_at).getTime() < since) continue;
    const day = o.created_at.slice(0, 10);
    const row = dayMap.get(day) || { day, orders: 0, revenue: 0 };
    row.orders += 1;
    row.revenue += o.grand_total;
    dayMap.set(day, row);
  }
  const dailySales = [...dayMap.values()].sort((a, b) => a.day.localeCompare(b.day)).map((r) => ({ ...r, revenue: r2(r.revenue) }));

  // ---- Monthly revenue ----
  const monthMap = new Map();
  for (const o of active) {
    const month = o.created_at.slice(0, 7);
    const row = monthMap.get(month) || { month, orders: 0, revenue: 0, gst: 0 };
    row.orders += 1;
    row.revenue += o.grand_total;
    row.gst += o.gst_amount;
    monthMap.set(month, row);
  }
  const monthlySales = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month))
    .map((r) => ({ ...r, revenue: r2(r.revenue), gst: r2(r.gst) }));

  // ---- Inventory ----
  const lowStock = products
    .filter((p) => p.stock <= LOW_STOCK_LIMIT)
    .map((p) => ({ product: p.name, sku: p.sku, category: catName(p.category_id), stock: p.stock }))
    .sort((a, b) => a.stock - b.stock);
  const soldIds = new Set(details.filter((d) => activeIds.has(d.order_id)).map((d) => d.product_id));
  const neverSold = products
    .filter((p) => !soldIds.has(p.id))
    .map((p) => ({ product: p.name, sku: p.sku, category: catName(p.category_id), stock: p.stock, price: p.price }));
  const inventoryByCategory = categories.map((c) => {
    const items = products.filter((p) => p.category_id === c.id);
    return {
      category: c.name,
      products: items.length,
      units: items.reduce((s, p) => s + p.stock, 0),
      value: r2(items.reduce((s, p) => s + p.stock * p.price, 0)),
    };
  }).sort((a, b) => b.value - a.value);

  // ---- Reviews ----
  const ratingDistribution = [5, 4, 3, 2, 1].map((star) => ({ star, count: reviews.filter((r) => r.rating === star).length }));
  const byProduct = new Map();
  for (const r of reviews) {
    const row = byProduct.get(r.product_id) || { sum: 0, count: 0 };
    row.sum += r.rating;
    row.count += 1;
    byProduct.set(r.product_id, row);
  }
  const rated = [...byProduct.entries()].map(([id, v]) => ({
    product: productById.get(id)?.name || 'Deleted product',
    rating: r2(v.sum / v.count),
    reviews: v.count,
  }));
  const topRated = [...rated].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 10);
  const lowestRated = [...rated].sort((a, b) => a.rating - b.rating || b.reviews - a.reviews).slice(0, 10);

  // ---- Cancellations ----
  const cancellations = cancelled
    .map((o) => ({
      order: o.order_number,
      customer: userById.get(o.user_id)?.name || 'Unknown',
      amount: o.grand_total,
      reason: o.cancel_reason || '—',
      date: (o.cancelled_at || o.updated_at || o.created_at).slice(0, 10),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  // ---- Profit (gross): selling subtotal excluding GST minus purchase cost; GST is passed on, never profit ----
  const orderMonth = new Map(orders.map((o) => [o.id, o.created_at.slice(0, 7)]));
  const lines = details
    .filter((d) => activeIds.has(d.order_id))
    .map((d) => {
      const cost = d.cost_price ?? productById.get(d.product_id)?.cost_price ?? null;
      return { ...d, cost, profit: cost === null ? null : d.subtotal - cost * d.quantity };
    });
  const costed = lines.filter((l) => l.cost !== null);
  const netSales = costed.reduce((s, l) => s + l.subtotal, 0);
  const cogs = costed.reduce((s, l) => s + l.cost * l.quantity, 0);
  const grossProfit = netSales - cogs;

  const sumInto = (map, key, l, label) => {
    const row = map.get(key) || { ...label, units: 0, sales: 0, cost: 0, profit: 0 };
    row.units += l.quantity;
    row.sales += l.subtotal;
    row.cost += l.cost * l.quantity;
    row.profit += l.profit;
    map.set(key, row);
  };
  const finish = (rows) => rows.map((r) => ({
    ...r,
    sales: r2(r.sales),
    cost: r2(r.cost),
    profit: r2(r.profit),
    margin: r.sales ? r2((r.profit / r.sales) * 100) : 0,
  }));

  const profitMonthMap = new Map();
  const profitCatMap = new Map();
  const profitProdMap = new Map();
  for (const l of costed) {
    sumInto(profitMonthMap, orderMonth.get(l.order_id), l, { month: orderMonth.get(l.order_id) });
    const cat = catName(productById.get(l.product_id)?.category_id);
    sumInto(profitCatMap, cat, l, { category: cat });
    sumInto(profitProdMap, l.product_id, l, { product: l.product_name });
  }
  const monthlyProfit = finish([...profitMonthMap.values()]).sort((a, b) => a.month.localeCompare(b.month));
  const profitByCategory = sortDesc(finish([...profitCatMap.values()]), 'profit');
  const topProfitProducts = sortDesc(finish([...profitProdMap.values()]), 'profit').slice(0, 10);

  // Per-product price list margins (what every unit earns, independent of sales so far).
  const margins = products
    .filter((p) => p.cost_price !== undefined && p.cost_price !== null)
    .map((p) => ({
      product: p.name,
      category: catName(p.category_id),
      price: p.price,
      cost: p.cost_price,
      unitProfit: r2(p.price - p.cost_price),
      margin: p.price ? r2(((p.price - p.cost_price) / p.price) * 100) : 0,
      stock: p.stock,
      stockProfit: r2((p.price - p.cost_price) * p.stock),
    }));
  const lowMargin = [...margins].sort((a, b) => a.margin - b.margin).slice(0, 10);
  const highMargin = [...margins].sort((a, b) => b.margin - a.margin).slice(0, 10);
  const missingCost = products
    .filter((p) => p.cost_price === undefined || p.cost_price === null)
    .map((p) => ({ product: p.name, sku: p.sku, category: catName(p.category_id), price: p.price }));

  const profit = {
    netSales: r2(netSales),
    cogs: r2(cogs),
    grossProfit: r2(grossProfit),
    margin: netSales ? r2((grossProfit / netSales) * 100) : 0,
    potentialStockProfit: r2(margins.reduce((s, m) => s + m.stockProfit, 0)),
    monthlyProfit,
    profitByCategory,
    topProfitProducts,
    lowMargin,
    highMargin,
    missingCost,
  };

  return {
    overview: { ...overview, grossProfit: profit.grossProfit, profitMargin: profit.margin },
    profit,
    sales: { monthlySales, dailySales, salesByCategory, bestSellers, salesByState },
    orders: { orderStatus, paymentMethods, cancellations },
    customers: { topCustomers },
    inventory: { lowStockLimit: LOW_STOCK_LIMIT, lowStock, neverSold, inventoryByCategory },
    reviews: { ratingDistribution, topRated, lowestRated },
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildReports };
