const productModel = require('../models/productModel');
const { generateProductQRCode } = require('../utils/qrGenerator');
const recommendationService = require('../services/recommendationService');

// @route GET /api/products  (supports ?search=&category=&minPrice=&maxPrice=&sortBy=&sortOrder=&page=&limit=)
async function getProducts(req, res, next) {
  try {
    const { rows, total, page, limit, totalPages } = await productModel.listProducts(req.query);

    res.json({
      success: true,
      products: rows,
      pagination: { total, page, limit, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/products/:id
async function getProductById(req, res, next) {
  try {
    const product = await productModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const recommendations = await recommendationService.getRecommendations(product.id);

    res.json({ success: true, product, recommendations });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/products  (admin)
async function createProduct(req, res, next) {
  try {
    const { name, description, price, mrp, gst_percent, stock, category_id, sku } = req.body;
    const image = req.file ? `/uploads/products/${req.file.filename}` : null;

    const existingSku = await productModel.findProductBySKU(sku);
    if (existingSku) {
      return res.status(409).json({ success: false, message: 'SKU already exists' });
    }

    const productId = await productModel.createProduct({
      name,
      description,
      price,
      mrp,
      gst_percent,
      stock,
      category_id,
      image,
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

    const { name, description, price, mrp, gst_percent, stock, category_id } = req.body;
    const image = req.file ? `/uploads/products/${req.file.filename}` : undefined;

    await productModel.updateProduct(req.params.id, {
      name,
      description,
      price,
      mrp,
      gst_percent,
      stock,
      category_id,
      image,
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

// @route GET /api/products/scan/:sku  - used by the QR scanner workflow
async function getProductBySKU(req, res, next) {
  try {
    const product = await productModel.findProductBySKU(req.params.sku);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found for scanned QR code' });
    }
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductBySKU,
};
