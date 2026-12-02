const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.post(
  '/create',
  protect,
  [body('order_id').isInt().withMessage('order_id is required')],
  validate,
  paymentController.createPayment
);

module.exports = router;
