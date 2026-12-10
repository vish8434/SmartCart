const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validateMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const adminController = require('../controllers/adminController');
const reviewController = require('../controllers/reviewController');
const productController = require('../controllers/productController');

const router = express.Router();

router.use(protect, admin);

router.get('/dashboard', adminController.getDashboard);
router.get('/products', productController.getAdminProducts);
router.get('/delivery-staff', adminController.getDeliveryStaff);
router.get('/reviews', reviewController.getAllReviews);
router.get('/reports', adminController.getReports);
router.get('/users', adminController.getUsers);
router.post(
  '/users',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['customer', 'admin', 'delivery']).withMessage('Invalid role value'),
  ],
  validate,
  adminController.createUser
);
router.put('/users/:id/status', adminController.updateUserStatus);
router.put('/users/:id/role', adminController.updateUserRole);

module.exports = router;
