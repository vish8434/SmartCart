const path = require('node:path');
const { readJSON, writeJSON, nextId } = require('../utils/jsonStore');

// TEMPORARY: file-based address book used while no MySQL server is available.
const DATA_FILE = path.join(__dirname, '..', 'data', 'addresses.json');

const FIELDS = ['full_name', 'phone', 'pincode', 'line1', 'line2', 'landmark', 'city', 'state', 'type'];

function pick(data) {
  const out = {};
  for (const f of FIELDS) out[f] = typeof data[f] === 'string' ? data[f].trim() : data[f] ?? '';
  out.type = out.type === 'Work' ? 'Work' : 'Home';
  return out;
}

async function listByUser(userId) {
  return readJSON(DATA_FILE)
    .filter((a) => a.user_id === Number(userId))
    .sort((a, b) => Number(b.is_default) - Number(a.is_default) || a.id - b.id);
}

async function findById(id) {
  return readJSON(DATA_FILE).find((a) => a.id === Number(id));
}

function clearDefault(all, userId) {
  all.forEach((a) => {
    if (a.user_id === userId) a.is_default = false;
  });
}

// The user's first address always becomes the default.
async function create(userId, data) {
  const all = readJSON(DATA_FILE);
  const uid = Number(userId);
  const isFirst = !all.some((a) => a.user_id === uid);
  const makeDefault = isFirst || Boolean(data.is_default);
  if (makeDefault) clearDefault(all, uid);
  const address = { id: nextId(all), user_id: uid, ...pick(data), is_default: makeDefault };
  all.push(address);
  writeJSON(DATA_FILE, all);
  return address;
}

async function update(id, data) {
  const all = readJSON(DATA_FILE);
  const address = all.find((a) => a.id === Number(id));
  if (!address) return undefined;
  Object.assign(address, pick(data));
  if (data.is_default) {
    clearDefault(all, address.user_id);
    address.is_default = true;
  }
  writeJSON(DATA_FILE, all);
  return address;
}

async function remove(id) {
  let all = readJSON(DATA_FILE);
  const address = all.find((a) => a.id === Number(id));
  if (!address) return;
  all = all.filter((a) => a.id !== address.id);
  // Promote the oldest remaining address if the default was deleted.
  if (address.is_default) {
    const next = all.find((a) => a.user_id === address.user_id);
    if (next) next.is_default = true;
  }
  writeJSON(DATA_FILE, all);
}

module.exports = { listByUser, findById, create, update, remove };
