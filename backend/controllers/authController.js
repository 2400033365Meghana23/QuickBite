
import db from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// REGISTER USER
export const registerUser = async (req, res) => {
  let connection;

  try {
    const fullName = typeof req.body.full_name === 'string'
      ? req.body.full_name.trim()
      : '';
    const email = typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    const password = req.body.password;
    const accountType = req.body.account_type === 'owner' ? 'owner' : 'customer';
    const restaurant = req.body.restaurant || {};
    const restaurantName = typeof restaurant.name === 'string'
      ? restaurant.name.trim()
      : '';
    const restaurantAddress = typeof restaurant.address === 'string'
      ? restaurant.address.trim()
      : '';

    if (
      !fullName || fullName.length > 100 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150 ||
      typeof password !== 'string' || password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid name, email, and password of at least 8 characters.',
      });
    }

    if (accountType === 'owner' && (
      !restaurantName || restaurantName.length > 150 ||
      !restaurantAddress || restaurantAddress.length > 255
    )) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant name and address are required for an owner application.',
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [existingUser] = await connection.query(
      'SELECT user_id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser.length > 0) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await connection.query(
      `INSERT INTO users (full_name, email, password, role)
       VALUES (?, ?, ?, ?)`,
      [fullName, email, hashedPassword, accountType]
    );

    let restaurantId;

    if (accountType === 'owner') {
      const description = typeof restaurant.description === 'string'
        ? restaurant.description.trim()
        : '';
      const contactNumber = typeof restaurant.contact_number === 'string'
        ? restaurant.contact_number.trim()
        : '';

      if (description.length > 5000 || contactNumber.length > 20) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Restaurant description or contact number is too long.',
        });
      }

      const [restaurantResult] = await connection.query(
        `INSERT INTO restaurants
          (owner_user_id, restaurant_name, description, address,
           contact_number, is_approved, is_available)
         VALUES (?, ?, ?, ?, ?, 0, 0)`,
        [result.insertId, restaurantName, description, restaurantAddress, contactNumber]
      );

      restaurantId = restaurantResult.insertId;
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: accountType === 'owner'
        ? 'Owner application submitted. An administrator must approve the restaurant.'
        : 'Registration successful!',
      user: {
        user_id: result.insertId,
        full_name: fullName,
        email,
        role: accountType,
      },
      ...(restaurantId ? { restaurant_id: restaurantId } : {}),
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Registration error:', error.message);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Email already registered.',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Registration failed.',
    });
  } finally {
    if (connection) connection.release();
  }
};

// LOGIN USER
export const loginUser = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    const password = req.body.password;

    if (!email || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter email and password.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Authentication is not configured.',
      });
    }

    const [users] = await db.query(
      `SELECT user_id, full_name, email, password, role
       FROM users
       WHERE email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = users[0];

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error('Login error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Login failed.',
    });
  }
};
