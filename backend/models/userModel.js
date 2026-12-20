const fs = require('node:fs');
const path = require('node:path');

// TEMPORARY: file-based user store used while no MySQL server is available.
// Swap this module back to the MySQL-backed implementation once a DB is reachable.
const DATA_FILE = path.join(__dirname, '..', 'data', 'users.json');

function readUsers() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return raw.trim() ? JSON.parse(raw) : [];
}

function writeUsers(users) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

function nextId(users) {
  return users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
}

function stripPassword({ password, ...rest }) {
  return rest;
}

async function createUser({ name, email, password, phone, address, role = 'customer' }) {
  const users = readUsers();
  const id = nextId(users);
  users.push({
    id,
    name,
    email,
    password,
    phone: phone || null,
    address: address || null,
    role,
    is_active: 1,
    created_at: new Date().toISOString(),
  });
  writeUsers(users);
  return id;
}

async function findUserByEmail(email) {
  return readUsers().find((u) => u.email === email);
}

async function findUserById(id) {
  const user = readUsers().find((u) => u.id === Number(id));
  return user ? stripPassword(user) : undefined;
}

async function updateUser(id, { name, phone, address, gender, email }) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (gender !== undefined) user.gender = gender;
  if (email !== undefined) user.email = email;
  writeUsers(users);
}

async function setPassword(id, hashedPassword) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  user.password = hashedPassword;
  writeUsers(users);
}

// Only the hash + expiry are stored; the raw token is emailed to the user and never persisted.
async function setResetToken(id, { tokenHash, expiresAt }) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  user.reset_token_hash = tokenHash;
  user.reset_token_expires = expiresAt;
  writeUsers(users);
}

async function clearResetToken(id) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  delete user.reset_token_hash;
  delete user.reset_token_expires;
  writeUsers(users);
}

async function listUsers({ limit, offset }) {
  const users = readUsers()
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const rows = users.slice(offset, offset + limit).map(stripPassword);
  return { rows, total: users.length };
}

async function setUserActive(id, isActive) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  user.is_active = isActive;
  writeUsers(users);
}

async function setUserRole(id, role) {
  const users = readUsers();
  const user = users.find((u) => u.id === Number(id));
  if (!user) return;
  user.role = role;
  writeUsers(users);
}

async function countUsers() {
  return readUsers().length;
}

// Active users with the given role, without password hashes (e.g. delivery staff for the assign dropdown).
async function listByRole(role) {
  return readUsers()
    .filter((u) => u.role === role && u.is_active)
    .map(stripPassword);
}

module.exports = {
  listByRole,
  createUser,
  findUserByEmail,
  findUserById,
  updateUser,
  setPassword,
  setResetToken,
  clearResetToken,
  listUsers,
  setUserActive,
  setUserRole,
  countUsers,
};
