const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based category store used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'categories.json');

async function listCategories() {
  return readJSON(DATA_FILE)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function findCategoryById(id) {
  return readJSON(DATA_FILE).find((c) => c.id === Number(id));
}

async function findCategoryByName(name) {
  return readJSON(DATA_FILE).find((c) => c.name.toLowerCase() === name.toLowerCase());
}

async function createCategory({ name, description }) {
  const categories = readJSON(DATA_FILE);
  const id = nextId(categories);
  categories.push({ id, name, description: description || null });
  writeJSON(DATA_FILE, categories);
  return id;
}

async function updateCategory(id, { name, description }) {
  const categories = readJSON(DATA_FILE);
  const category = categories.find((c) => c.id === Number(id));
  if (!category) return;
  if (name !== undefined) category.name = name;
  if (description !== undefined) category.description = description;
  writeJSON(DATA_FILE, categories);
}

async function deleteCategory(id) {
  writeJSON(DATA_FILE, readJSON(DATA_FILE).filter((c) => c.id !== Number(id)));
}

module.exports = {
  listCategories,
  findCategoryById,
  findCategoryByName,
  createCategory,
  updateCategory,
  deleteCategory,
};
