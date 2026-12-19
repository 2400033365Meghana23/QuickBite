
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Keep unpinned RSA key retrieval limited to explicit loopback hosts.
  allowPublicKeyRetrieval: ['localhost', '127.0.0.1', '::1'].includes(
    (process.env.DB_HOST || '').trim().toLowerCase()
  ),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default db;
