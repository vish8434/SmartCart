const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const productModel = require('../models/productModel');
const orderModel = require('../models/orderModel');
const { buildReports } = require('../services/reportService');

// @route GET /api/admin/dashboard
async function getDashboard(req, res, next) {
  try {
    const [totalUsers, totalProducts, totalOrders, totalSales, monthlyRevenue, dailyRevenue, topProducts] =
      await Promise.all([
        userModel.countUsers(),
        productModel.countProducts(),
        orderModel.countOrders(),
        orderModel.sumSales(),
        orderModel.monthlyRevenue(),
        orderModel.dailyRevenue(),
        productModel.topSellingProducts(5),
      ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalSales,
      },
      charts: {
        monthlyRevenue,
        dailyRevenue,
        topProducts,
      },
    });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/admin/reports
async function getReports(req, res, next) {
  try {
    res.json({ success: true, ...buildReports() });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/admin/delivery-staff  - active delivery people, for the "assign" dropdown
async function getDeliveryStaff(req, res, next) {
  try {
    const staff = await userModel.listByRole('delivery');
    res.json({ success: true, staff: staff.map(({ id, name, phone }) => ({ id, name, phone })) });
  } catch (err) {
    next(err);
  }
}

// @route GET /api/admin/users
async function getUsers(req, res, next) {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 100);
    const offset = (page - 1) * limit;

    const { rows, total } = await userModel.listUsers({ limit, offset });
    res.json({
      success: true,
      users: rows,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/admin/users/:id/status
async function updateUserStatus(req, res, next) {
  try {
    const { is_active } = req.body;
    await userModel.setUserActive(req.params.id, is_active ? 1 : 0);
    res.json({ success: true, message: 'User status updated' });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/admin/users/:id/role
async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!['customer', 'admin', 'delivery'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role value' });
    }
    await userModel.setUserRole(req.params.id, role);
    res.json({ success: true, message: 'User role updated' });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/admin/users
async function createUser(req, res, next) {
  try {
    const { name, email, password, phone, address, role = 'admin' } = req.body;
    if (await userModel.findUserByEmail(email)) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const id = await userModel.createUser({ name, email, password: hashed, phone, address, role });
    const user = await userModel.findUserById(id);
    res.status(201).json({ success: true, message: 'User created', user });
  } catch (err) {
    next(err);
  }
}

module.exports = { getDashboard, getReports, getDeliveryStaff, createUser, getUsers, updateUserStatus, updateUserRole };
