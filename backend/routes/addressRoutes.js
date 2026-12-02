const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const addressController = require('../controllers/addressController');

const router = express.Router();

const rules = [
  body('full_name').trim().notEmpty().withMessage('Full name is required'),
  body('phone').trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
  body('pincode').trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit pincode'),
  body('line1').trim().notEmpty().withMessage('Flat / house / building is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('state').trim().notEmpty().withMessage('State is required'),
];

router.use(protect);

router.get('/', addressController.getAddresses);
router.post('/', rules, validate, addressController.addAddress);
router.put('/:id', rules, validate, addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
