const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const productController = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/scan/:sku', productController.getProductBySKU);
router.get('/:id', productController.getProductById);

router.get('/:id/reviews', reviewController.getProductReviews);
router.post(
  '/:id/reviews',
  protect,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').optional().isLength({ max: 1000 }).withMessage('Comment must be at most 1000 characters'),
  ],
  validate,
  reviewController.addReview
);
router.delete('/:id/reviews/:reviewId', protect, reviewController.deleteReview);

router.post(
  '/',
  protect,
  admin,
  upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 8 }]),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('price').isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
    body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
    body('sku').trim().notEmpty().withMessage('SKU is required'),
  ],
  validate,
  productController.createProduct
);

router.put(
  '/:id',
  protect,
  admin,
  upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 8 }]),
  productController.updateProduct
);
router.put('/:id/stock', protect, admin, productController.addStock);
router.delete('/:id', protect, admin, productController.deleteProduct);

module.exports = router;
