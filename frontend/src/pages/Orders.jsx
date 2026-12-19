
import { useState } from 'react';

function ReviewForm({ orderId, onSubmit }) {
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSubmit(orderId, Number(rating), comment);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <label>
        Rating
        <select value={rating} onChange={(event) => setRating(event.target.value)}>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
        </select>
      </label>
      <label>
        Comment
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={1000}
          rows="3"
          placeholder="Share your experience (optional)"
        />
      </label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="view-btn" type="submit" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Submit Review'}
      </button>
    </form>
  );
}

const ORDER_STAGES = [
  'PLACED',
  'PAYMENT_PENDING',
  'PAID',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'COMPLETED',
];

function Orders({
  user,
  orders,
  ordersLoading,
  ordersError,
  cancelOrder,
  finishDemoPayment,
  retryDemoPayment,
  submitReview,
}) {
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [paymentActionId, setPaymentActionId] = useState(null);

  async function handleCancel(orderId) {
    setCancellingOrderId(orderId);
    try {
      await cancelOrder(orderId);
    } finally {
      setCancellingOrderId(null);
    }
  }

  async function handlePaymentAction(orderId, callback, ...args) {
    setPaymentActionId(orderId);
    try {
      await callback(...args);
    } finally {
      setPaymentActionId(null);
    }
  }

  if (!user) {
    return (
      <section className="orders-section">
        <h2>📦 My Order History</h2>
        <p>Please login to view your order history.</p>
      </section>
    );
  }

  return (
    <section className="orders-section">
      <h2>📦 My Order History</h2>

      {ordersLoading ? (
        <p>Loading your orders from database...</p>
      ) : ordersError ? (
        <p className="no-results">
          {ordersError}
          <br />
          Please try logging in again.
        </p>
      ) : orders.length === 0 ? (
        <p>You have not placed any orders yet.</p>
      ) : (
        orders.map((order) => (
          <div className="order-card" key={order.id}>
            <div className="order-heading">
              <h3>Order #{order.id}</h3>
              <span className="order-status">{order.status}</span>
            </div>

            <p>
              <strong>Restaurant:</strong> {order.restaurant}
            </p>

            <p>
              <strong>Date:</strong> {order.date}
            </p>

            <p>
              <strong>Total Items:</strong> {order.totalItems}
            </p>

            <p>
              <strong>Amount:</strong> ₹{order.totalPrice}
            </p>

            {['CANCELLED', 'REJECTED'].includes(order.status) ? (
              <p className="order-final-status">
                This order was {order.status.toLowerCase()}.
              </p>
            ) : (
              <ol className="order-tracking" aria-label="Order progress">
                {ORDER_STAGES.map((stage, index) => {
                  const currentIndex = ORDER_STAGES.indexOf(order.status);
                  const isComplete = currentIndex >= index;

                  return (
                    <li
                      className={`${isComplete ? 'is-complete' : ''} ${
                        order.status === stage ? 'is-current' : ''
                      }`}
                      key={stage}
                    >
                      {stage.replaceAll('_', ' ')}
                    </li>
                  );
                })}
              </ol>
            )}

            {order.status === 'PAYMENT_PENDING' && (
              <div className="demo-payment-panel">
                <p>
                  Demo payment only. No real payment is processed and no money is charged.
                </p>
                <p>Payment status: {order.paymentStatus || 'NOT STARTED'}</p>
                {order.paymentStatus === 'PENDING' && (
                  <div className="order-action-row">
                    <button
                      className="view-btn"
                      disabled={paymentActionId === order.id}
                      onClick={() => handlePaymentAction(
                        order.id,
                        finishDemoPayment,
                        order.paymentId,
                        'SUCCESS'
                      )}
                    >
                      Simulate Success
                    </button>
                    <button
                      className="remove-btn"
                      disabled={paymentActionId === order.id}
                      onClick={() => handlePaymentAction(
                        order.id,
                        finishDemoPayment,
                        order.paymentId,
                        'FAILED'
                      )}
                    >
                      Simulate Failure
                    </button>
                  </div>
                )}
                {order.paymentStatus === 'FAILED' && (
                  <button
                    className="view-btn"
                    disabled={paymentActionId === order.id}
                    onClick={() => handlePaymentAction(order.id, retryDemoPayment, order.id)}
                  >
                    Retry Demo Payment
                  </button>
                )}
              </div>
            )}

            {order.status === 'PLACED' && (
              <div className="demo-payment-panel">
                <p>Demo payment has not started. No real payment has been processed.</p>
                <button
                  className="view-btn"
                  disabled={paymentActionId === order.id}
                  onClick={() => handlePaymentAction(order.id, retryDemoPayment, order.id)}
                >
                  Start Demo Payment
                </button>
              </div>
            )}

            {['PLACED', 'PAYMENT_PENDING'].includes(order.status) &&
              order.paymentStatus !== 'SUCCESS' && (
              <button
                className="remove-btn order-cancel-btn"
                onClick={() => handleCancel(order.id)}
                disabled={cancellingOrderId === order.id}
              >
                {cancellingOrderId === order.id ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}

            <div className="order-foods">
              {order.items.map((item, index) => (
                <p key={`${item.id}-${index}`}>
                  {item.emoji} {item.name} × {item.quantity}
                </p>
              ))}
            </div>

            {order.status === 'COMPLETED' && user.role === 'customer' && (
              order.reviewId ? (
                <p className="review-submitted">Review submitted for this order.</p>
              ) : (
                <ReviewForm orderId={order.id} onSubmit={submitReview} />
              )
            )}
          </div>
        ))
      )}
    </section>
  );
}

export default Orders;
