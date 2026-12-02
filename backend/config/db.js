const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'smart_cart',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('MySQL connected successfully');
    connection.release();
  } catch (err) {
    // Non-fatal: auth currently runs on a temporary file-based store (see models/userModel.js),
    // so the server keeps running even without MySQL. Product/cart/order routes still need a DB.
    console.warn('MySQL connection failed, continuing without it:', err.message);
  }
}

module.exports = { pool, testConnection };
