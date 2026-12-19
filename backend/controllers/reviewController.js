import db from '../config/db.js';

export const getRestaurantReviews = async (req, res) => {
  try {
    const restaurantId = Number(req.params.id);
    if (!Number.isInteger(restaurantId) || restaurantId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID.' });
    }

    const [reviews] = await db.query(
      `SELECT rv.review_id, rv.rating, rv.comment, rv.created_at,
              u.full_name AS customer_name
       FROM reviews rv
       JOIN users u ON u.user_id = rv.user_id
       WHERE rv.restaurant_id = ?
       ORDER BY rv.created_at DESC, rv.review_id DESC
       LIMIT 50`,
      [restaurantId]
    );

    return res.status(200).json({ success: true, reviews });
  } catch (error) {
    console.error('Get restaurant reviews error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load reviews.' });
  }
};

export const createReview = async (req, res) => {
  try {
    const orderId = Number(req.body.order_id);
    const rating = Number(req.body.rating);
    const comment = typeof req.body.comment === 'string'
      ? req.body.comment.trim()
      : '';

    if (
      !Number.isInteger(orderId) || orderId <= 0 ||
      !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      comment.length > 1000
    ) {
      return res.status(400).json({ success: false, message: 'Enter an order ID, rating from 1 to 5, and comment up to 1000 characters.' });
    }

    const [orders] = await db.query(
      `SELECT order_id, restaurant_id, order_status
       FROM orders
       WHERE order_id = ? AND user_id = ?`,
      [orderId, req.user.user_id]
    );
    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (orders[0].order_status !== 'COMPLETED') {
      return res.status(409).json({ success: false, message: 'Only completed orders can be reviewed.' });
    }

    const [existingReviews] = await db.query(
      'SELECT review_id FROM reviews WHERE order_id = ?',
      [orderId]
    );
    if (existingReviews.length > 0) {
      return res.status(409).json({ success: false, message: 'This order has already been reviewed.' });
    }

    const [result] = await db.query(
      `INSERT INTO reviews (user_id, restaurant_id, order_id, rating, comment)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.user_id, orders[0].restaurant_id, orderId, rating, comment || null]
    );

    return res.status(201).json({
      success: true,
      message: 'Review submitted.',
      review_id: result.insertId,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'This order has already been reviewed.' });
    }
    console.error('Create review error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to submit review.' });
  }
};