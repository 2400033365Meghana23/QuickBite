import db from '../config/db.js';
import {
  OWNER_ORDER_TRANSITIONS,
  isAllowedOrderTransition,
} from '../utils/orderWorkflow.js';

async function findOwnedRestaurant(userId, restaurantId) {
  const [restaurants] = await db.query(
    `SELECT restaurant_id
     FROM restaurants
     WHERE restaurant_id = ? AND owner_user_id = ?`,
    [restaurantId, userId]
  );

  return restaurants[0];
}

function isValidImageUrl(value) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

async function categoryExists(categoryId) {
  if (categoryId === null) return true;
  const [categories] = await db.query(
    'SELECT category_id FROM categories WHERE category_id = ?',
    [categoryId]
  );
  return categories.length > 0;
}

export const getOwnerDashboard = async (req, res) => {
  try {
    const [restaurants] = await db.query(
      `SELECT r.restaurant_id, r.restaurant_name, r.description,
              r.address, r.contact_number, r.is_approved, r.is_available,
              (SELECT COUNT(*) FROM food_items f
               WHERE f.restaurant_id = r.restaurant_id) AS food_item_count,
              (SELECT COUNT(*) FROM orders o
               WHERE o.restaurant_id = r.restaurant_id) AS order_count
       FROM restaurants r
       WHERE r.owner_user_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.user_id]
    );

    return res.status(200).json({ success: true, restaurants });
  } catch (error) {
    console.error('Owner dashboard error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load owner dashboard.' });
  }
};

export const getOwnerFoodItems = async (req, res) => {
  try {
    const [foodItems] = await db.query(
      `SELECT f.food_id, f.restaurant_id, f.category_id, f.food_name,
              f.description, f.price, f.image_url, f.is_available,
              f.is_deleted,
              r.restaurant_name
       FROM food_items f
       JOIN restaurants r ON r.restaurant_id = f.restaurant_id
       WHERE r.owner_user_id = ?
       ORDER BY r.restaurant_name, f.food_name`,
      [req.user.user_id]
    );

    return res.status(200).json({ success: true, foodItems });
  } catch (error) {
    console.error('Owner food list error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load food items.' });
  }
};

export const getOwnerCategories = async (req, res) => {
  try {
    const [categories] = await db.query(
      'SELECT category_id, category_name FROM categories ORDER BY category_name'
    );
    return res.status(200).json({ success: true, categories });
  } catch (error) {
    console.error('Owner categories error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load food categories.' });
  }
};

export const createOwnerFoodItem = async (req, res) => {
  try {
    const restaurantId = Number(req.body.restaurant_id);
    const foodName = typeof req.body.food_name === 'string'
      ? req.body.food_name.trim()
      : '';
    const price = Number(req.body.price);
    const description = typeof req.body.description === 'string'
      ? req.body.description.trim()
      : '';
    const categoryValue = req.body.category_id;
    const categoryId = categoryValue === undefined || categoryValue === null || categoryValue === ''
      ? null
      : Number(categoryValue);
    const imageUrlValue = req.body.image_url;
    const imageUrl = typeof req.body.image_url === 'string'
      ? req.body.image_url.trim()
      : null;
    const hasInvalidImageUrlType = imageUrlValue !== undefined &&
      imageUrlValue !== null && imageUrlValue !== '' &&
      typeof imageUrlValue !== 'string';

    if (
      !Number.isInteger(restaurantId) || restaurantId <= 0 ||
      !foodName || foodName.length > 150 || !Number.isFinite(price) || price <= 0 ||
      (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) ||
      hasInvalidImageUrlType ||
      (imageUrl && imageUrl.length > 500) || !isValidImageUrl(imageUrl)
    ) {
      return res.status(400).json({ success: false, message: 'Enter valid food item details.' });
    }

    if (!await findOwnedRestaurant(req.user.user_id, restaurantId)) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    if (!await categoryExists(categoryId)) {
      return res.status(400).json({ success: false, message: 'Selected food category does not exist.' });
    }

    const [result] = await db.query(
      `INSERT INTO food_items
        (restaurant_id, category_id, food_name, description, price, image_url, is_available)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [restaurantId, categoryId, foodName, description, price, imageUrl]
    );

    return res.status(201).json({
      success: true,
      message: 'Food item added.',
      food_id: result.insertId,
    });
  } catch (error) {
    console.error('Create owner food error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to add food item.' });
  }
};

export const updateOwnerFoodItem = async (req, res) => {
  try {
    const foodId = Number(req.params.id);
    const fields = [];
    const values = [];
    const body = req.body;

    if (!Number.isInteger(foodId) || foodId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid food item ID.' });
    }

    if (Object.hasOwn(body, 'food_name')) {
      if (typeof body.food_name !== 'string' || !body.food_name.trim() || body.food_name.trim().length > 150) {
        return res.status(400).json({ success: false, message: 'Enter a valid food name.' });
      }
      fields.push('f.food_name = ?');
      values.push(body.food_name.trim());
    }

    if (Object.hasOwn(body, 'description')) {
      if (typeof body.description !== 'string') {
        return res.status(400).json({ success: false, message: 'Enter a valid description.' });
      }
      fields.push('f.description = ?');
      values.push(body.description.trim());
    }

    if (Object.hasOwn(body, 'price')) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0) {
        return res.status(400).json({ success: false, message: 'Price must be greater than zero.' });
      }
      fields.push('f.price = ?');
      values.push(price);
    }

    if (Object.hasOwn(body, 'category_id')) {
      const categoryId = body.category_id === null ? null : Number(body.category_id);
      if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) {
        return res.status(400).json({ success: false, message: 'Invalid category.' });
      }
      if (!await categoryExists(categoryId)) {
        return res.status(400).json({ success: false, message: 'Selected food category does not exist.' });
      }
      fields.push('f.category_id = ?');
      values.push(categoryId);
    }

    if (Object.hasOwn(body, 'image_url')) {
      if (
        typeof body.image_url !== 'string' || body.image_url.length > 500 ||
        !isValidImageUrl(body.image_url.trim())
      ) {
        return res.status(400).json({ success: false, message: 'Invalid image URL.' });
      }
      fields.push('f.image_url = ?');
      values.push(body.image_url.trim());
    }

    if (Object.hasOwn(body, 'is_available')) {
      if (![true, false, 0, 1].includes(body.is_available)) {
        return res.status(400).json({ success: false, message: 'Invalid availability value.' });
      }
      fields.push('f.is_available = ?');
      values.push(Number(body.is_available));
    }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid changes were provided.' });
    }

    const [result] = await db.query(
      `UPDATE food_items f
       JOIN restaurants r ON r.restaurant_id = f.restaurant_id
       SET ${fields.join(', ')}
      WHERE f.food_id = ? AND r.owner_user_id = ? AND f.is_deleted = 0`,
      [...values, foodId, req.user.user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    return res.status(200).json({ success: true, message: 'Food item updated.' });
  } catch (error) {
    console.error('Update owner food error:', error.code, error.sqlMessage || error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to update food item.',
      ...(process.env.NODE_ENV !== 'production'
        ? { details: error.sqlMessage || error.message }
        : {}),
    });
  }
};

export const deleteOwnerFoodItem = async (req, res) => {
  try {
    const foodId = Number(req.params.id);

    if (!Number.isInteger(foodId) || foodId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid food item ID.' });
    }

    const [result] = await db.query(
      `UPDATE food_items f
       JOIN restaurants r ON r.restaurant_id = f.restaurant_id
       SET f.is_deleted = 1, f.is_available = 0
       WHERE f.food_id = ? AND r.owner_user_id = ? AND f.is_deleted = 0`,
      [foodId, req.user.user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Food item not found.' });
    }

    return res.status(200).json({ success: true, message: 'Food item removed from the menu.' });
  } catch (error) {
    console.error('Delete owner food error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete food item.' });
  }
};

export const getOwnerOrders = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT o.order_id, o.user_id, o.restaurant_id, r.restaurant_name,
              o.total_amount, o.order_status, o.created_at,
              oi.food_id, f.food_name, oi.quantity, oi.item_price
       FROM orders o
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       LEFT JOIN order_items oi ON oi.order_id = o.order_id
       LEFT JOIN food_items f ON f.food_id = oi.food_id
       WHERE r.owner_user_id = ?
       ORDER BY o.created_at DESC, o.order_id DESC`,
      [req.user.user_id]
    );
    const ordersById = new Map();

    for (const row of rows) {
      if (!ordersById.has(row.order_id)) {
        ordersById.set(row.order_id, {
          order_id: row.order_id,
          user_id: row.user_id,
          restaurant_id: row.restaurant_id,
          restaurant_name: row.restaurant_name,
          total_amount: Number(row.total_amount),
          order_status: row.order_status,
          created_at: row.created_at,
          items: [],
        });
      }
      if (row.food_id !== null) {
        ordersById.get(row.order_id).items.push({
          food_id: row.food_id,
          food_name: row.food_name,
          quantity: row.quantity,
          item_price: Number(row.item_price),
        });
      }
    }

    return res.status(200).json({ success: true, orders: [...ordersById.values()] });
  } catch (error) {
    console.error('Owner order list error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load restaurant orders.' });
  }
};

export const updateOwnerOrderStatus = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.id);
    const nextStatus = req.body?.order_status;

    if (
      !Number.isSafeInteger(orderId) || orderId <= 0 ||
      !Object.hasOwn(OWNER_ORDER_TRANSITIONS, nextStatus)
    ) {
      return res.status(400).json({ success: false, message: 'Invalid order or target status.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [orders] = await connection.query(
      `SELECT o.order_status
       FROM orders o
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       WHERE o.order_id = ? AND r.owner_user_id = ?
       FOR UPDATE`,
      [orderId, req.user.user_id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const currentStatus = orders[0].order_status;
    if (!isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, currentStatus, nextStatus)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Order cannot move from ${currentStatus} to ${nextStatus}.`,
      });
    }

    const [result] = await connection.query(
      `UPDATE orders o
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       SET o.order_status = ?
       WHERE o.order_id = ?
         AND r.owner_user_id = ?
         AND o.order_status = ?`,
      [nextStatus, orderId, req.user.user_id, currentStatus]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'Order status changed; refresh and try again.' });
    }

    if (nextStatus === 'REJECTED') {
      await connection.query(
        `UPDATE payments
         SET payment_status = CASE
           WHEN payment_status = 'PENDING' THEN 'FAILED'
           WHEN payment_status = 'SUCCESS' AND payment_method = 'DEMO_SIMULATED' THEN 'REFUNDED'
           ELSE payment_status
         END
         WHERE order_id = ? AND payment_status IN ('PENDING', 'SUCCESS')`,
        [orderId]
      );
    }
    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Order status updated.',
      order: { order_id: orderId, order_status: nextStatus },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Owner order status error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update order status.' });
  } finally {
    if (connection) connection.release();
  }
};