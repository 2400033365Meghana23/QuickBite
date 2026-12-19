
import db from '../config/db.js';

// Get all available food items
export const getAllFoodItems = async (req, res) => {
  try {
    const [foodItems] = await db.query(
      `SELECT
        f.food_id,
        f.restaurant_id,
        f.category_id,
        f.food_name,
        f.description,
        f.price,
        f.image_url,
        f.is_available,
        r.restaurant_name
       FROM food_items f
       JOIN restaurants r
       ON f.restaurant_id = r.restaurant_id
       WHERE f.is_available = 1
      AND f.is_deleted = 0
       AND r.is_approved = 1
       AND r.is_available = 1
       ORDER BY f.food_id ASC`
    );

    res.status(200).json({
      success: true,
      count: foodItems.length,
      foodItems,
    });
  } catch (error) {
    console.error('Get food items error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch food items.',
    });
  }
};

// Get food items by restaurant ID
export const getFoodItemsByRestaurant = async (req, res) => {
  try {
    const { id } = req.params;

    const [foodItems] = await db.query(
      `SELECT
        f.food_id,
        f.restaurant_id,
        f.category_id,
        f.food_name,
        f.description,
        f.price,
        f.image_url,
        f.is_available,
        r.restaurant_name
       FROM food_items f
       JOIN restaurants r
       ON f.restaurant_id = r.restaurant_id
       WHERE f.restaurant_id = ?
       AND f.is_available = 1
      AND f.is_deleted = 0
       AND r.is_approved = 1
       AND r.is_available = 1
       ORDER BY f.food_id ASC`,
      [id]
    );

    res.status(200).json({
      success: true,
      count: foodItems.length,
      foodItems,
    });
  } catch (error) {
    console.error('Get restaurant food items error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch restaurant food items.',
    });
  }
};
