const addressModel = require('../models/addressModel');

// Loads an address and makes sure it belongs to the logged-in user.
async function loadOwned(req, res) {
  const address = await addressModel.findById(req.params.id);
  if (!address) {
    res.status(404).json({ success: false, message: 'Address not found' });
    return null;
  }
  if (address.user_id !== req.user.id) {
    res.status(403).json({ success: false, message: 'Access denied' });
    return null;
  }
  return address;
}

// @route GET /api/addresses
async function getAddresses(req, res, next) {
  try {
    res.json({ success: true, addresses: await addressModel.listByUser(req.user.id) });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/addresses
async function addAddress(req, res, next) {
  try {
    const address = await addressModel.create(req.user.id, req.body);
    res.status(201).json({ success: true, message: 'Address saved', address });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/addresses/:id
async function updateAddress(req, res, next) {
  try {
    if (!(await loadOwned(req, res))) return;
    const address = await addressModel.update(req.params.id, req.body);
    res.json({ success: true, message: 'Address updated', address });
  } catch (err) {
    next(err);
  }
}

// @route DELETE /api/addresses/:id
async function deleteAddress(req, res, next) {
  try {
    if (!(await loadOwned(req, res))) return;
    await addressModel.remove(req.params.id);
    res.json({ success: true, message: 'Address deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAddresses, addAddress, updateAddress, deleteAddress };
