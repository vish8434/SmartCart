const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { delivery } = require('../middleware/deliveryMiddleware');
const deliveryController = require('../controllers/deliveryController');

const router = express.Router();

router.use(protect, delivery);

router.get('/orders', deliveryController.getMyDeliveries);
router.put('/orders/:id/deliver', deliveryController.completeDelivery);
router.put('/orders/:id/pickup', deliveryController.completeReturnPickup);

module.exports = router;
