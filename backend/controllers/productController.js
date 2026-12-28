const productModel = require('../models/productModel');
const { generateProductQRCode } = require('../utils/qrGenerator');
const recommendationService = require('../services/recommendationService');

const MAX_IMAGES = 8;

// Public paths of every file uploaded in this request (both the legacy `image` and new `images` fields).
function uploadedPaths(req) {
  const files = req.files || {};
  return [...(files.image || []), ...(files.images || [])]
    .slice(0, MAX_IMAGES)
    .map((f) => `/uploads/products/${f.filename}`);
}

// @route GET /api/products  (supports ?search=&category=&minPrice=&maxPrice=&sortBy=&sortOrder=&page=&limit=)
// With includeCost (admin route) the purchase price is kept; the public route always strips it.
function makeListHandler(includeCost) {
  return async function listHandler(req, res, next) {
    try {
      const { rows, total, page, limit, totalPages } = await productModel.listProducts(req.query);
      res.json({
        success: true,
        products: includeCost ? rows : rows.map(productModel.stripCost),
        pagination: { total, page, limit, totalPages },
      });
    } catch (err) {
      next(err);
    }
  };
}

const getProducts = makeListHandler(false);
const getAdminProducts = makeListHandler(true);

// @route GET /api/products/:id
async function getProductById(req, res, next) {
  try {
    const product = await productModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const recommendations = (await recommendationService.getRecommendations(product.id)).map(productModel.stripCost);

    res.json({ success: true, product: productModel.stripCost(product), recommendations });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/products  (admin)
async function createProduct(req, res, next) {
  try {
    const { name, description, price, mrp, cost_price, gst_percent, stock, category_id, sku } = req.body;
    const images = uploadedPaths(req);

    const existingSku = await productModel.findProductBySKU(sku);
    if (existingSku) {
      return res.status(409).json({ success: false, message: 'SKU already exists' });
    }

    if (cost_price && Number(cost_price) < 0) {
      return res.status(400).json({ success: false, message: 'Cost price cannot be negative' });
    }

    const productId = await productModel.createProduct({
      name,
      description,
      price,
      mrp,
      cost_price,
      gst_percent,
      stock,
      category_id,
      images,
      sku,
    });

    const qrCodePath = await generateProductQRCode(productId, sku);
    await productModel.setProductQRCode(productId, qrCodePath);

    const product = await productModel.findProductById(productId);
    res.status(201).json({ success: true, message: 'Product created', product });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/products/:id (admin)
async function updateProduct(req, res, next) {
  try {
    const existing = await productModel.findProductById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const { name, description, price, mrp, cost_price, gst_percent, stock, category_id, kept_images } = req.body;

    // kept_images (JSON array) = existing gallery images the admin chose to keep, in display order.
    let images;
    const uploaded = uploadedPaths(req);
    if (kept_images !== undefined || uploaded.length) {
      let kept = existing.images;
      if (kept_images !== undefined) {
        try {
          kept = JSON.parse(kept_images).filter((p) => existing.images.includes(p));
        } catch {
          return res.status(400).json({ success: false, message: 'Invalid kept_images value' });
        }
      }
      images = [...kept, ...uploaded].slice(0, MAX_IMAGES);
    }

    await productModel.updateProduct(req.params.id, {
      name,
      description,
      price,
      mrp,
      cost_price,
      gst_percent,
      stock,
      category_id,
      images,
    });

    const product = await productModel.findProductById(req.params.id);
    res.json({ success: true, message: 'Product updated', product });
  } catch (err) {
    next(err);
  }
}

// @route DELETE /api/products/:id (admin)
async function deleteProduct(req, res, next) {
  try {
    const existing = await productModel.findProductById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await productModel.deleteProduct(req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/products/:id/stock (admin)  body: { quantity, note? }  - adds to the current stock
async function addStock(req, res, next) {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      return res.status(400).json({ success: false, message: 'Quantity must be a whole number between 1 and 100000' });
    }
    const updated = await productModel.addStock(req.params.id, quantity, {
      userId: req.user.id,
      note: req.body.note?.trim().slice(0, 255),
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, message: `Added ${quantity} to stock. New stock: ${updated.stock}`, product: updated });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/products/scan/:sku  - used by the QR scanner workflow
async function getProductBySKU(req, res, next) {
  try {
    const product = await productModel.findProductBySKU(req.params.sku);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found for scanned QR code' });
    }
    res.json({ success: true, product: productModel.stripCost(product) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getAdminProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addStock,
  getProductBySKU,
};
