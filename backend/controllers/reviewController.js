const reviewModel = require('../models/reviewModel');
const productModel = require('../models/productModel');

// @route GET /api/products/:id/reviews
async function getProductReviews(req, res, next) {
  try {
    const product = await productModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const reviews = await reviewModel.listByProduct(product.id);
    res.json({ success: true, reviews, rating: product.rating, rating_count: product.rating_count });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/products/:id/reviews  (customer; re-submitting updates the user's existing review)
async function addReview(req, res, next) {
  try {
    const product = await productModel.findProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const review = await reviewModel.upsertReview({
      product_id: product.id,
      user_id: req.user.id,
      user_name: req.user.name,
      rating: req.body.rating,
      comment: req.body.comment?.trim(),
    });
    res.status(201).json({ success: true, message: 'Review saved', review });
  } catch (err) {
    next(err);
  }
}

// @route DELETE /api/products/:id/reviews/:reviewId  (review owner or admin)
async function deleteReview(req, res, next) {
  try {
    const review = await reviewModel.findById(req.params.reviewId);
    if (!review || review.product_id !== Number(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }
    if (review.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not allowed to delete this review' });
    }
    await reviewModel.deleteReview(review.id);
    res.json({ success: true, message: 'Review deleted' });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/admin/reviews
async function getAllReviews(req, res, next) {
  try {
    const reviews = await reviewModel.listAll();
    const withProduct = await Promise.all(
      reviews.map(async (r) => {
        const product = await productModel.findProductById(r.product_id);
        return { ...r, product_name: product ? product.name : '(deleted product)' };
      })
    );
    res.json({ success: true, reviews: withProduct });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProductReviews, addReview, deleteReview, getAllReviews };
