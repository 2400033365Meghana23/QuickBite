
import db from '../config/db.js';
import { CUSTOMER_CANCELLABLE_STATUSES } from '../utils/orderWorkflow.js';

const isPositiveSafeInteger = (value) =>
  (typeof value === 'number' || typeof value === 'string') &&
  Number.isSafeInteger(Number(value)) &&
  Number(value) > 0;

// Create a new order
export const createOrder = async (req, res) => {
  let connection;

  try {
    const userId = req.user.user_id;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const restaurantId = Number(body.restaurant_id);
    const { items } = body;

    // Validate input
    if (
      !isPositiveSafeInteger(body.restaurant_id) ||
      !Array.isArray(items) || items.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID and order items are required.',
      });
    }

    // Validate each item
    for (const item of items) {
      if (
        !item || typeof item !== 'object' || Array.isArray(item) ||
        !isPositiveSafeInteger(item.food_id) ||
        !isPositiveSafeInteger(item.quantity)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid food item or quantity.',
        });
      }
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Check restaurant
    const [restaurants] = await connection.query(
      `SELECT restaurant_id
       FROM restaurants
       WHERE restaurant_id = ?
       AND is_approved = 1
       AND is_available = 1`,
      [restaurantId]
    );

    if (restaurants.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: 'Restaurant not found or unavailable.',
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    // Validate food items and calculate total on backend
    for (const item of items) {
      const [foods] = await connection.query(
        `SELECT food_id, price
         FROM food_items
         WHERE food_id = ?
         AND restaurant_id = ?
         AND is_available = 1`,
        [Number(item.food_id), restaurantId]
      );

      if (foods.length === 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `Food item ${item.food_id} is unavailable.`,
        });
      }

      const price = Number(foods[0].price);
      const quantity = Number(item.quantity);

      totalAmount += price * quantity;

      orderItems.push({
        food_id: foods[0].food_id,
        quantity,
        item_price: price,
      });
    }

    totalAmount = Number(totalAmount.toFixed(2));

    // Insert order
    const [orderResult] = await connection.query(
      `INSERT INTO orders
       (user_id, restaurant_id, total_amount, order_status)
       VALUES (?, ?, ?, 'PLACED')`,
      [userId, restaurantId, totalAmount]
    );

    const orderId = orderResult.insertId;

    // Insert order items
    for (const item of orderItems) {
      await connection.query(
        `INSERT INTO order_items
         (order_id, food_id, quantity, item_price)
         VALUES (?, ?, ?, ?)`,
        [
          orderId,
          item.food_id,
          item.quantity,
          item.item_price,
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: {
        order_id: orderId,
        user_id: userId,
        restaurant_id: restaurantId,
        total_amount: totalAmount,
        order_status: 'PLACED',
        items: orderItems,
      },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error('Create order error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to place order.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get orders of the logged-in user
export const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [rows] = await db.query(
      `SELECT
        o.order_id,
        o.user_id,
        o.restaurant_id,
        r.restaurant_name,
        o.total_amount,
        o.order_status,
        o.created_at,
        (SELECT p.payment_id FROM payments p
         WHERE p.order_id = o.order_id
         ORDER BY p.created_at DESC, p.payment_id DESC LIMIT 1) AS payment_id,
        (SELECT p.payment_status FROM payments p
         WHERE p.order_id = o.order_id
         ORDER BY p.created_at DESC, p.payment_id DESC LIMIT 1) AS payment_status,
        (SELECT rv.review_id FROM reviews rv
         WHERE rv.order_id = o.order_id LIMIT 1) AS review_id,
        oi.food_id,
        f.food_name,
        oi.quantity,
        oi.item_price
      FROM orders o
      JOIN restaurants r
        ON o.restaurant_id = r.restaurant_id
      LEFT JOIN order_items oi
        ON o.order_id = oi.order_id
      LEFT JOIN food_items f
        ON oi.food_id = f.food_id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC, o.order_id DESC`,
      [userId]
    );

    // Group food items under their respective orders
    const ordersMap = new Map();

    for (const row of rows) {
      if (!ordersMap.has(row.order_id)) {
        ordersMap.set(row.order_id, {
          order_id: row.order_id,
          user_id: row.user_id,
          restaurant_id: row.restaurant_id,
          restaurant_name: row.restaurant_name,
          total_amount: Number(row.total_amount),
          order_status: row.order_status,
          created_at: row.created_at,
          payment_id: row.payment_id,
          payment_status: row.payment_status,
          review_id: row.review_id,
          items: [],
        });
      }

      if (row.food_id !== null) {
        ordersMap.get(row.order_id).items.push({
          food_id: row.food_id,
          food_name: row.food_name,
          quantity: row.quantity,
          item_price: Number(row.item_price),
        });
      }
    }

    const orders = Array.from(ordersMap.values());

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error('Get my orders error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your orders.',
    });
  }
};

// Customers can cancel only their own orders that have not been accepted.
export const cancelMyOrder = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID.',
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [orders] = await connection.query(
      `SELECT order_status FROM orders
       WHERE order_id = ? AND user_id = ? FOR UPDATE`,
      [orderId, req.user.user_id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(orders[0].order_status)) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: `Order cannot be cancelled when its status is ${orders[0].order_status}.`,
      });
    }

    const [successfulPayments] = await connection.query(
      `SELECT payment_id FROM payments
       WHERE order_id = ? AND payment_status = 'SUCCESS'
       LIMIT 1 FOR UPDATE`,
      [orderId]
    );
    if (successfulPayments.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'An order with a successful payment cannot be cancelled here.',
      });
    }

    await connection.query(
      `UPDATE orders SET order_status = 'CANCELLED'
       WHERE order_id = ? AND user_id = ?`,
      [orderId, req.user.user_id]
    );
    await connection.query(
      `UPDATE payments SET payment_status = 'FAILED'
       WHERE order_id = ? AND payment_method = 'DEMO_SIMULATED'
         AND payment_status = 'PENDING'`,
      [orderId]
    );
    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully.',
      order: {
        order_id: orderId,
        order_status: 'CANCELLED',
      },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Cancel order error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to cancel order.',
    });
  } finally {
    if (connection) connection.release();
  }
};
