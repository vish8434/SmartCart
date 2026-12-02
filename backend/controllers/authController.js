const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { generateToken } = require('../utils/generateToken');

// @route POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, phone, address } = req.body;

    const existing = await userModel.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = await userModel.createUser({ name, email, password: hashedPassword, phone, address });

    const token = generateToken(userId, 'customer');
    const user = await userModel.findUserById(userId);

    res.status(201).json({ success: true, message: 'Registration successful', token, user });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await userModel.findUserByEmail(email);
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user.id, user.role);
    delete user.password;

    res.json({ success: true, message: 'Login successful', token, user });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/auth/profile
async function getProfile(req, res, next) {
  try {
    const user = await userModel.findUserById(req.user.id);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/auth/profile
async function updateProfile(req, res, next) {
  try {
    const { name, phone, address } = req.body;
    await userModel.updateUser(req.user.id, { name, phone, address });
    const user = await userModel.findUserById(req.user.id);
    res.json({ success: true, message: 'Profile updated', user });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getProfile, updateProfile };
