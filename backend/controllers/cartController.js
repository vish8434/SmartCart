const cartModel = require('../models/cartModel');
const productModel = require('../models/productModel');

// @route POST /api/cart/add
async function addToCart(req, res, next) {
  try {
    const { product_id, quantity } = req.body;
    const qty = Number(quantity) || 1;

    const product = await productModel.findProductById(product_id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.stock < qty) {
      return res.status(400).json({ success: false, message: 'Insufficient stock available' });
    }

    await cartModel.addToCart(req.user.id, product_id, qty);
    const cart = await cartModel.getCartByUser(req.user.id);
    res.status(201).json({ success: true, message: 'Product added to cart', cart });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/cart
async function getCart(req, res, next) {
  try {
    const cart = await cartModel.getCartByUser(req.user.id);
    const summary = cart.reduce(
      (acc, item) => {
        const gst = (item.subtotal * item.gst_percent) / 100;
        acc.totalAmount += Number(item.subtotal);
        acc.gstAmount += gst;
        return acc;
      },
      { totalAmount: 0, gstAmount: 0 }
    );
    summary.grandTotal = summary.totalAmount + summary.gstAmount;

    res.json({ success: true, cart, summary });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/cart/update
async function updateCart(req, res, next) {
  try {
    const { product_id, quantity } = req.body;
    const qty = Number(quantity);

    if (qty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be greater than zero' });
    }

    const product = await productModel.findProductById(product_id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    if (product.stock < qty) {
      return res.status(400).json({ success: false, message: 'Insufficient stock available' });
    }

    await cartModel.updateCartQuantity(req.user.id, product_id, qty);
    const cart = await cartModel.getCartByUser(req.user.id);
    res.json({ success: true, message: 'Cart updated', cart });
  } catch (err) {
    next(err);
  }
}

// @route DELETE /api/cart/remove
async function removeFromCart(req, res, next) {
  try {
    const { product_id } = req.body;
    await cartModel.removeFromCart(req.user.id, product_id);
    const cart = await cartModel.getCartByUser(req.user.id);
    res.json({ success: true, message: 'Product removed from cart', cart });
  } catch (err) {
    next(err);
  }
}

module.exports = { addToCart, getCart, updateCart, removeFromCart };
