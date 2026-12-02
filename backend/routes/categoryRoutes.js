const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const categoryController = require('../controllers/categoryController');

const router = express.Router();

router.get('/', categoryController.getCategories);

router.post(
  '/',
  protect,
  admin,
  [body('name').trim().notEmpty().withMessage('Name is required')],
  validate,
  categoryController.createCategory
);

router.put(
  '/:id',
  protect,
  admin,
  [body('name').trim().notEmpty().withMessage('Name is required')],
  validate,
  categoryController.updateCategory
);

router.delete('/:id', protect, admin, categoryController.deleteCategory);

module.exports = router;
