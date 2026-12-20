const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { generateToken } = require('../utils/generateToken');
const { createResetToken, hashResetToken } = require('../utils/passwordReset');
const { sendPasswordResetEmail } = require('../services/emailService');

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
    const { name, phone, address, gender, email } = req.body;
    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    }
    if (phone && !/^\+?\d{10,13}$/.test(String(phone).replace(/\s/g, ''))) {
      return res.status(400).json({ success: false, message: 'Enter a valid mobile number' });
    }
    if (gender !== undefined && !['Male', 'Female', ''].includes(gender)) {
      return res.status(400).json({ success: false, message: 'Invalid gender value' });
    }
    if (email !== undefined) {
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ success: false, message: 'Enter a valid email address' });
      }
      const existing = await userModel.findUserByEmail(email);
      if (existing && existing.id !== req.user.id) {
        return res.status(409).json({ success: false, message: 'Email already in use' });
      }
    }
    await userModel.updateUser(req.user.id, { name: name?.trim(), phone, address, gender, email });
    const user = await userModel.findUserById(req.user.id);
    res.json({ success: true, message: 'Profile updated', user });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/auth/change-password  (any logged-in user, customer or admin)
async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;

    // findUserById strips the hash, so load the full record by email to verify the current password.
    const user = await userModel.findUserByEmail(req.user.email);
    if (!user || !(await bcrypt.compare(current_password, user.password))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    if (await bcrypt.compare(new_password, user.password)) {
      return res.status(400).json({ success: false, message: 'New password must be different from the current one' });
    }

    await userModel.setPassword(user.id, await bcrypt.hash(new_password, 10));
    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/auth/forgot-password
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await userModel.findUserByEmail(email);

    // Always respond the same way whether or not the email is registered, so this
    // endpoint can't be used to discover which addresses have an account.
    if (user && user.is_active) {
      const { token, tokenHash, expiresAt } = createResetToken();
      await userModel.setResetToken(user.id, { tokenHash, expiresAt });
      const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}&email=${encodeURIComponent(email)}`;
      await sendPasswordResetEmail(email, resetUrl);
    }

    res.json({
      success: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/auth/reset-password
async function resetPassword(req, res, next) {
  try {
    const { email, token, new_password } = req.body;
    const user = await userModel.findUserByEmail(email);
    const tokenHash = hashResetToken(token);

    const isValid =
      user &&
      user.reset_token_hash === tokenHash &&
      user.reset_token_expires &&
      new Date(user.reset_token_expires) > new Date();

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'This reset link is invalid or has expired' });
    }

    await userModel.setPassword(user.id, await bcrypt.hash(new_password, 10));
    await userModel.clearResetToken(user.id);

    res.json({ success: true, message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, getProfile, updateProfile, changePassword, forgotPassword, resetPassword };
