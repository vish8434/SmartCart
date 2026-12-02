const categoryModel = require('../models/categoryModel');

// @route GET /api/categories
async function getCategories(req, res, next) {
  try {
    const categories = await categoryModel.listCategories();
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
}

// @route POST /api/categories (admin)
async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;

    const existing = await categoryModel.findCategoryByName(name);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Category already exists' });
    }

    const id = await categoryModel.createCategory({ name, description });
    const category = await categoryModel.findCategoryById(id);
    res.status(201).json({ success: true, message: 'Category created', category });
  } catch (err) {
    next(err);
  }
}

// @route PUT /api/categories/:id (admin)
async function updateCategory(req, res, next) {
  try {
    const existing = await categoryModel.findCategoryById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const { name, description } = req.body;
    await categoryModel.updateCategory(req.params.id, { name, description });
    const category = await categoryModel.findCategoryById(req.params.id);
    res.json({ success: true, message: 'Category updated', category });
  } catch (err) {
    next(err);
  }
}

// @route DELETE /api/categories/:id (admin)
async function deleteCategory(req, res, next) {
  try {
    const existing = await categoryModel.findCategoryById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    await categoryModel.deleteCategory(req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
