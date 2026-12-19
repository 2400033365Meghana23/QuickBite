
import express from 'express';

import {
  createOrder,
  getMyOrders,
  cancelMyOrder,
} from '../controllers/orderController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Create a new order
router.post('/', protect, createOrder);

// Get orders of the logged-in user
router.get('/my-orders', protect, getMyOrders);

// Cancel a customer-owned order while it is still awaiting acceptance.
router.patch('/:id/cancel', protect, cancelMyOrder);

export default router;
