import express from 'express';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import {
  createReview,
  getRestaurantReviews,
} from '../controllers/reviewController.js';

const router = express.Router();

router.get('/restaurants/:id', getRestaurantReviews);
router.post('/', protect, requireRole('customer'), createReview);

export default router;