import db from '../config/db.js';
import {
  ADMIN_ORDER_TRANSITIONS,
  isAllowedOrderTransition,
} from '../utils/orderWorkflow.js';

const isValidId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;

export const getAdminDashboard = async (req, res) => {
  try {
    const [[userStats]] = await db.query('SELECT COUNT(*) AS user_count FROM users');
    const [[restaurantStats]] = await db.query(
      `SELECT COUNT(*) AS restaurant_count,
              SUM(is_approved = 0) AS pending_restaurant_count
       FROM restaurants`
    );
    const [[orderStats]] = await db.query(
      `SELECT COUNT(*) AS order_count,
              COALESCE(SUM(total_amount), 0) AS order_value
       FROM orders
       WHERE order_status NOT IN ('CANCELLED', 'REJECTED')`
    );

    return res.status(200).json({
      success: true,
      stats: { ...userStats, ...restaurantStats, ...orderStats },
    });
  } catch (error) {
    console.error('Admin dashboard error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load admin dashboard.' });
  }
};

export const getAdminUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT user_id, full_name, email, role, created_at
       FROM users ORDER BY created_at DESC, user_id DESC`
    );
    return res.status(200).json({ success: true, users });
  } catch (error) {
    console.error('Admin users error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load users.' });
  }
};

export const updateUserRole = async (req, res) => {
  let connection;

  try {
    const userId = Number(req.params.id);
    const nextRole = req.body.role;
    const allowedRoles = ['customer', 'owner', 'admin'];

    if (!isValidId(userId) || !allowedRoles.includes(nextRole)) {
      return res.status(400).json({ success: false, message: 'Invalid user or role.' });
    }
    if (userId === Number(req.user.user_id) && nextRole !== 'admin') {
      return res.status(409).json({ success: false, message: 'You cannot remove your own admin role.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [users] = await connection.query(
      'SELECT role FROM users WHERE user_id = ? FOR UPDATE',
      [userId]
    );

    if (users.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (users[0].role === 'admin' && nextRole !== 'admin') {
      const [[admins]] = await connection.query(
        "SELECT COUNT(*) AS admin_count FROM users WHERE role = 'admin'"
      );
      if (admins.admin_count <= 1) {
        await connection.rollback();
        return res.status(409).json({ success: false, message: 'The last admin account cannot be demoted.' });
      }
    }

    if (users[0].role === 'owner' && nextRole !== 'owner') {
      await connection.query(
        'UPDATE restaurants SET owner_user_id = NULL WHERE owner_user_id = ?',
        [userId]
      );
    }
    await connection.query('UPDATE users SET role = ? WHERE user_id = ?', [nextRole, userId]);
    await connection.commit();

    return res.status(200).json({ success: true, message: 'User role updated.' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Update user role error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update user role.' });
  } finally {
    if (connection) connection.release();
  }
};

export const getAdminRestaurants = async (req, res) => {
  try {
    const [restaurants] = await db.query(
      `SELECT r.restaurant_id, r.restaurant_name, r.description, r.address,
              r.contact_number, r.is_approved, r.is_available, r.owner_user_id,
              u.full_name AS owner_name, u.email AS owner_email
       FROM restaurants r
       LEFT JOIN users u ON u.user_id = r.owner_user_id
       ORDER BY r.created_at DESC`
    );
    return res.status(200).json({ success: true, restaurants });
  } catch (error) {
    console.error('Admin restaurants error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load restaurants.' });
  }
};

export const updateRestaurant = async (req, res) => {
  try {
    const restaurantId = Number(req.params.id);
    const fields = [];
    const values = [];

    if (!isValidId(restaurantId)) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant ID.' });
    }
    for (const field of ['is_approved', 'is_available']) {
      if (Object.hasOwn(req.body, field)) {
        if (![true, false, 0, 1].includes(req.body[field])) {
          return res.status(400).json({ success: false, message: `Invalid ${field} value.` });
        }
        fields.push(`${field} = ?`);
        values.push(Number(req.body[field]));
      }
    }
    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: 'No restaurant changes provided.' });
    }

    const [result] = await db.query(
      `UPDATE restaurants SET ${fields.join(', ')} WHERE restaurant_id = ?`,
      [...values, restaurantId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    return res.status(200).json({ success: true, message: 'Restaurant updated.' });
  } catch (error) {
    console.error('Update restaurant error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update restaurant.' });
  }
};

export const assignRestaurantOwner = async (req, res) => {
  try {
    const restaurantId = Number(req.params.id);
    const ownerId = req.body.owner_user_id === null ? null : Number(req.body.owner_user_id);

    if (!isValidId(restaurantId) || (ownerId !== null && !isValidId(ownerId))) {
      return res.status(400).json({ success: false, message: 'Invalid restaurant or owner ID.' });
    }
    if (ownerId !== null) {
      const [owners] = await db.query(
        "SELECT user_id FROM users WHERE user_id = ? AND role = 'owner'",
        [ownerId]
      );
      if (owners.length === 0) {
        return res.status(400).json({ success: false, message: 'The selected user is not an owner.' });
      }
    }

    const [result] = await db.query(
      'UPDATE restaurants SET owner_user_id = ? WHERE restaurant_id = ?',
      [ownerId, restaurantId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    return res.status(200).json({ success: true, message: 'Restaurant owner updated.' });
  } catch (error) {
    console.error('Assign restaurant owner error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to assign restaurant owner.' });
  }
};

export const getCategories = async (req, res) => {
  try {
    const [categories] = await db.query(
      `SELECT c.category_id, c.category_name,
              (SELECT COUNT(*) FROM food_items f WHERE f.category_id = c.category_id) AS food_item_count
       FROM categories c ORDER BY c.category_name`
    );
    return res.status(200).json({ success: true, categories });
  } catch (error) {
    console.error('Admin categories error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load categories.' });
  }
};

export const createCategory = async (req, res) => {
  try {
    const categoryName = typeof req.body.category_name === 'string'
      ? req.body.category_name.trim()
      : '';
    if (!categoryName || categoryName.length > 100) {
      return res.status(400).json({ success: false, message: 'Enter a category name up to 100 characters.' });
    }

    const [result] = await db.query(
      'INSERT INTO categories (category_name) VALUES (?)',
      [categoryName]
    );
    return res.status(201).json({ success: true, category_id: result.insertId });
  } catch (error) {
    console.error('Create category error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to create category.' });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const categoryName = typeof req.body.category_name === 'string'
      ? req.body.category_name.trim()
      : '';
    if (!isValidId(categoryId) || !categoryName || categoryName.length > 100) {
      return res.status(400).json({ success: false, message: 'Enter a valid category ID and name.' });
    }

    const [result] = await db.query(
      'UPDATE categories SET category_name = ? WHERE category_id = ?',
      [categoryName, categoryId]
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    return res.status(200).json({ success: true, message: 'Category updated.' });
  } catch (error) {
    console.error('Update category error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update category.' });
  }
};

export const deleteCategory = async (req, res) => {
  let connection;
  try {
    const categoryId = Number(req.params.id);
    if (!isValidId(categoryId)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [categories] = await connection.query(
      'SELECT category_id FROM categories WHERE category_id = ? FOR UPDATE',
      [categoryId]
    );
    if (categories.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    await connection.query('UPDATE food_items SET category_id = NULL WHERE category_id = ?', [categoryId]);
    await connection.query('DELETE FROM categories WHERE category_id = ?', [categoryId]);
    await connection.commit();
    return res.status(200).json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Delete category error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete category.' });
  } finally {
    if (connection) connection.release();
  }
};

export const getAdminOrders = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT o.order_id, o.user_id, u.full_name, o.restaurant_id,
              r.restaurant_name, o.total_amount, o.order_status, o.created_at,
              oi.food_id, f.food_name, oi.quantity, oi.item_price
       FROM orders o
       JOIN users u ON u.user_id = o.user_id
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       LEFT JOIN order_items oi ON oi.order_id = o.order_id
       LEFT JOIN food_items f ON f.food_id = oi.food_id
       ORDER BY o.created_at DESC, o.order_id DESC`
    );
    const ordersById = new Map();
    for (const row of rows) {
      if (!ordersById.has(row.order_id)) {
        ordersById.set(row.order_id, {
          order_id: row.order_id,
          customer_name: row.full_name,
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
    console.error('Admin orders error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load orders.' });
  }
};

export const updateAdminOrderStatus = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.id);
    const nextStatus = req.body?.order_status;
    if (!isValidId(orderId) || !Object.hasOwn(ADMIN_ORDER_TRANSITIONS, nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid order or target status.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [orders] = await connection.query(
      'SELECT order_status FROM orders WHERE order_id = ? FOR UPDATE',
      [orderId]
    );
    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    const currentStatus = orders[0].order_status;
    if (!isAllowedOrderTransition(ADMIN_ORDER_TRANSITIONS, currentStatus, nextStatus)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Order cannot move from ${currentStatus} to ${nextStatus}.`,
      });
    }

    const [result] = await connection.query(
      `UPDATE orders SET order_status = ?
       WHERE order_id = ? AND order_status = ?`,
      [nextStatus, orderId, currentStatus]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'Order status changed; refresh and retry.' });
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
    if (nextStatus === 'CANCELLED') {
      await connection.query(
        `UPDATE payments SET payment_status = 'FAILED'
         WHERE order_id = ? AND payment_method = 'DEMO_SIMULATED'
           AND payment_status = 'PENDING'`,
        [orderId]
      );
    }
    await connection.commit();
    return res.status(200).json({ success: true, message: 'Order status updated.' });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Admin order status error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update order status.' });
  } finally {
    if (connection) connection.release();
  }
};