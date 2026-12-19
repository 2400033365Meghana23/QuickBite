import express from 'express';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import {
  getAdminDashboard,
  getAdminUsers,
  updateUserRole,
  getAdminRestaurants,
  updateRestaurant,
  assignRestaurantOwner,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAdminOrders,
  updateAdminOrderStatus,
} from '../controllers/adminController.js';

const router = express.Router();

router.use(protect, requireRole('admin'));
router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.patch('/users/:id/role', updateUserRole);
router.get('/restaurants', getAdminRestaurants);
router.patch('/restaurants/:id', updateRestaurant);
router.patch('/restaurants/:id/owner', assignRestaurantOwner);
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.patch('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.get('/orders', getAdminOrders);
router.patch('/orders/:id/status', updateAdminOrderStatus);

export default router;