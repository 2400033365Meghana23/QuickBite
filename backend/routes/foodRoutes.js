
import express from 'express';

import {
  getAllFoodItems,
  getFoodItemsByRestaurant,
} from '../controllers/foodController.js';

const router = express.Router();

// Get all available food items
router.get('/', getAllFoodItems);

// Get food items by restaurant ID
router.get('/restaurant/:id', getFoodItemsByRestaurant);

export default router;
