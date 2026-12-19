
import express from 'express';

import {
  getAllRestaurants,
  getRestaurantById
} from '../controllers/restaurantController.js';

const router = express.Router();

// Get all restaurants
router.get('/', getAllRestaurants);

// Get restaurant by ID
router.get('/:id', getRestaurantById);

export default router;
