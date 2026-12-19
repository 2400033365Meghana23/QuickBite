
import db from '../config/db.js';

// Get all approved and available restaurants
export const getAllRestaurants = async (req, res) => {
  try {
    const [restaurants] = await db.query(
      `SELECT restaurant_id, restaurant_name, description,
              address, contact_number, is_approved,
              is_available, created_at,
              (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv
               WHERE rv.restaurant_id = restaurants.restaurant_id) AS average_rating,
              (SELECT COUNT(*) FROM reviews rv
               WHERE rv.restaurant_id = restaurants.restaurant_id) AS review_count
       FROM restaurants
       WHERE is_approved = 1 AND is_available = 1
       ORDER BY created_at DESC`
    );

    res.status(200).json({
      success: true,
      count: restaurants.length,
      restaurants,
    });
  } catch (error) {
    console.error('Get restaurants error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch restaurants.',
    });
  }
};

// Get one restaurant by ID
export const getRestaurantById = async (req, res) => {
  try {
    const { id } = req.params;

    const [restaurants] = await db.query(
      `SELECT restaurant_id, restaurant_name, description,
              address, contact_number, is_approved,
              is_available, created_at,
              (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv
               WHERE rv.restaurant_id = restaurants.restaurant_id) AS average_rating,
              (SELECT COUNT(*) FROM reviews rv
               WHERE rv.restaurant_id = restaurants.restaurant_id) AS review_count
       FROM restaurants
       WHERE restaurant_id = ?
       AND is_approved = 1
       AND is_available = 1`,
      [id]
    );

    if (restaurants.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found.',
      });
    }

    res.status(200).json({
      success: true,
      restaurant: restaurants[0],
    });
  } catch (error) {
    console.error('Get restaurant error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch restaurant.',
    });
  }
};
