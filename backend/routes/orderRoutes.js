const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const orderController = require('../controllers/orderController');

const router = express.Router();

router.use(protect);

router.post('/create', orderController.createOrder);
router.get('/history', orderController.getOrderHistory);
router.get('/', admin, orderController.getAllOrders);
router.get('/:id', orderController.getOrderById);
router.get('/:id/invoice', orderController.downloadInvoice);
router.put('/:id/cancel', orderController.cancelOrder);
router.put('/:id/return', orderController.requestReturn);
router.put('/:id/return/resolve', admin, orderController.resolveReturn);
router.put('/:id/status', admin, orderController.updateOrderStatus);
router.put('/:id/assign', admin, orderController.assignOrder);

module.exports = router;
