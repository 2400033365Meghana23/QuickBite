
import { Link } from 'react-router-dom';

function Cart({
  cart,
  totalItems,
  totalPrice,
  increaseQuantity,
  decreaseQuantity,
  removeFromCart,
  placeOrder,
  orderLoading,
  user,
}) {
  return (
    <section className="cart-section">
      <h2>🛒 My Cart</h2>

      {cart.length === 0 ? (
        <>
          <p>Your cart is empty. Add some delicious food!</p>

          <Link to="/menu" className="view-btn">
            Explore Food Menu
          </Link>
        </>
      ) : (
        <>
          <p className="cart-restaurant">
            Restaurant: {cart[0].restaurant}
          </p>

          {cart.map((item) => (
            <div className="cart-item" key={item.id}>
              <div>
                <strong>
                  {item.emoji} {item.name}
                </strong>
                <p>₹{item.price} each</p>
              </div>

              <div className="quantity-controls">
                <button
                  type="button"
                  aria-label={`Decrease quantity of ${item.name}`}
                  onClick={() => decreaseQuantity(item.id)}
                >
                  −
                </button>

                <span>{item.quantity}</span>

                <button
                  type="button"
                  aria-label={`Increase quantity of ${item.name}`}
                  onClick={() => increaseQuantity(item.id)}
                >
                  +
                </button>
              </div>

              <strong>
                ₹{item.price * item.quantity}
              </strong>

              <button
                className="remove-btn"
                type="button"
                aria-label={`Remove ${item.name} from cart`}
                onClick={() => removeFromCart(item.id)}
              >
                Remove
              </button>
            </div>
          ))}

          <div className="cart-total">
            <h3>Total Items: {totalItems}</h3>
            <h2>Total Amount: ₹{totalPrice}</h2>
          </div>

          {!user && (
            <p>Please login before placing your order.</p>
          )}

          <button
            className="checkout-btn"
            onClick={placeOrder}
            disabled={orderLoading}
          >
            {orderLoading ? 'Placing Order...' : 'Place Order'}
          </button>

          <div style={{ marginTop: '20px' }}>
            <Link to="/menu">Continue Shopping</Link>
          </div>
        </>
      )}
    </section>
  );
}

export default Cart;
