const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const cartController = require('../controllers/cartController');

const router = express.Router();

router.use(protect);

router.post(
  '/add',
  [
    body('product_id').isInt().withMessage('product_id is required'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
  ],
  validate,
  cartController.addToCart
);

router.get('/', cartController.getCart);

router.put(
  '/update',
  [
    body('product_id').isInt().withMessage('product_id is required'),
    body('quantity').isInt({ min: 1 }).withMessage('quantity must be a positive integer'),
  ],
  validate,
  cartController.updateCart
);

router.delete(
  '/remove',
  [body('product_id').isInt().withMessage('product_id is required')],
  validate,
  cartController.removeFromCart
);

module.exports = router;
