import db from '../config/db.js';

export const startDemoPayment = async (req, res) => {
  let connection;

  try {
    const orderId = Number(req.params.orderId);
    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [orders] = await connection.query(
      `SELECT order_id, order_status, total_amount
       FROM orders
       WHERE order_id = ? AND user_id = ?
       FOR UPDATE`,
      [orderId, req.user.user_id]
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (!['PLACED', 'PAYMENT_PENDING'].includes(orders[0].order_status)) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'This order is not awaiting payment.' });
    }

    const [pendingPayments] = await connection.query(
      `SELECT payment_id, payment_status, amount
       FROM payments
       WHERE order_id = ? AND payment_method = 'DEMO_SIMULATED'
         AND payment_status = 'PENDING'
       ORDER BY payment_id DESC LIMIT 1`,
      [orderId]
    );

    if (pendingPayments.length > 0) {
      await connection.commit();
      return res.status(200).json({
        success: true,
        demo: true,
        real_payment: false,
        message: 'Demo payment is already pending; no real payment was processed.',
        payment: pendingPayments[0],
      });
    }

    const [paymentResult] = await connection.query(
      `INSERT INTO payments (order_id, payment_method, payment_status, amount)
       VALUES (?, 'DEMO_SIMULATED', 'PENDING', ?)`,
      [orderId, orders[0].total_amount]
    );

    await connection.query(
      `UPDATE orders SET order_status = 'PAYMENT_PENDING'
       WHERE order_id = ? AND user_id = ? AND order_status = 'PLACED'`,
      [orderId, req.user.user_id]
    );
    await connection.commit();

    return res.status(201).json({
      success: true,
      demo: true,
      real_payment: false,
      message: 'Demo payment created. No real payment was processed.',
      payment: {
        payment_id: paymentResult.insertId,
        order_id: orderId,
        payment_status: 'PENDING',
        amount: Number(orders[0].total_amount),
      },
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Start demo payment error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to start demo payment.' });
  } finally {
    if (connection) connection.release();
  }
};

export const recordDemoPaymentResult = async (req, res) => {
  let connection;

  try {
    const paymentId = Number(req.params.paymentId);
    const paymentStatus = req.body?.payment_status;
    if (
      !Number.isSafeInteger(paymentId) || paymentId <= 0 ||
      !['SUCCESS', 'FAILED'].includes(paymentStatus)
    ) {
      return res.status(400).json({ success: false, message: 'Choose a valid demo payment result.' });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [payments] = await connection.query(
      `SELECT p.payment_id, p.order_id, p.payment_method, p.payment_status,
              o.order_status, o.user_id
       FROM payments p
       JOIN orders o ON o.order_id = p.order_id
       WHERE p.payment_id = ? AND o.user_id = ?
       FOR UPDATE`,
      [paymentId, req.user.user_id]
    );

    if (payments.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }

    const payment = payments[0];
    if (payment.payment_method !== 'DEMO_SIMULATED') {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'This payment is not a demo payment.' });
    }
    if (payment.payment_status !== 'PENDING' || payment.order_status !== 'PAYMENT_PENDING') {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'This payment is no longer pending.' });
    }

    await connection.query(
      `UPDATE payments
       SET payment_status = ?, transaction_id = ?
       WHERE payment_id = ? AND payment_status = 'PENDING'`,
      [paymentStatus, `DEMO-${paymentId}-${paymentStatus}`, paymentId]
    );

    if (paymentStatus === 'SUCCESS') {
      const [orderResult] = await connection.query(
        `UPDATE orders SET order_status = 'PAID'
         WHERE order_id = ? AND user_id = ? AND order_status = 'PAYMENT_PENDING'`,
        [payment.order_id, req.user.user_id]
      );
      if (orderResult.affectedRows === 0) {
        await connection.rollback();
        return res.status(409).json({ success: false, message: 'Order status changed before payment confirmation.' });
      }
    }

    await connection.commit();
    return res.status(200).json({
      success: true,
      demo: true,
      real_payment: false,
      message: `Demo result ${paymentStatus.toLowerCase()} recorded. No real payment was processed.`,
      payment_status: paymentStatus,
      order_status: paymentStatus === 'SUCCESS' ? 'PAID' : 'PAYMENT_PENDING',
    });
  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Record demo payment result error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to record demo payment result.' });
  } finally {
    if (connection) connection.release();
  }
};