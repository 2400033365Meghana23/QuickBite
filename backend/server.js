
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import db from './config/db.js';
import ensureRequestBody from './middleware/ensureRequestBody.js';

import authRoutes from './routes/authRoutes.js';
import restaurantRoutes from './routes/restaurantRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import ownerRoutes from './routes/ownerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

dotenv.config();

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use(ensureRequestBody);

// Authentication routes
app.use('/api/auth', authRoutes);

// Restaurant routes
app.use('/api/restaurants', restaurantRoutes);

// Food routes
app.use('/api/food', foodRoutes);

// Order routes
app.use('/api/orders', orderRoutes);

// Restaurant owner routes
app.use('/api/owner', ownerRoutes);

// Administrator routes
app.use('/api/admin', adminRoutes);

// Clearly marked demo payment routes; these do not charge real money.
app.use('/api/payments', paymentRoutes);

// Restaurant reviews
app.use('/api/reviews', reviewRoutes);

// Backend health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'QuickBite backend is running!',
  });
});

// Database check
app.get('/api/db-check', async (req, res) => {
  try {
    const [result] = await db.query(
      'SELECT DATABASE() AS database_name'
    );

    res.json({
      success: true,
      message: 'MySQL connected successfully!',
      database: result[0].database_name,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed.',
    });
  }
});

app.use((error, req, res, next) => {
  console.error('Unhandled request error:', error.message);
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  return res.status(status).json({
    success: false,
    message: status === 413 ? 'Request body is too large.' : 'Request could not be processed.',
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`QuickBite backend running on http://localhost:${PORT}`);
});
