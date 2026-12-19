import express from 'express';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import {
  getOwnerDashboard,
  getOwnerFoodItems,
  getOwnerCategories,
  createOwnerFoodItem,
  updateOwnerFoodItem,
  deleteOwnerFoodItem,
  getOwnerOrders,
  updateOwnerOrderStatus,
} from '../controllers/ownerController.js';

const router = express.Router();

router.use(protect, requireRole('owner'));
router.get('/dashboard', getOwnerDashboard);
router.get('/food', getOwnerFoodItems);
router.get('/food/categories', getOwnerCategories);
router.post('/food', createOwnerFoodItem);
router.patch('/food/:id', updateOwnerFoodItem);
router.delete('/food/:id', deleteOwnerFoodItem);
router.get('/orders', getOwnerOrders);
router.patch('/orders/:id/status', updateOwnerOrderStatus);

export default router;