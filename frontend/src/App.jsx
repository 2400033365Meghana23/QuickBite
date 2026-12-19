
import { useState, useEffect, useEffectEvent } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import './App.css';

import {
  registerAPI,
  loginAPI,
  getCurrentUserAPI,
  getRestaurantsAPI,
  getFoodItemsAPI,
  createOrderAPI,
  getMyOrdersAPI,
  cancelMyOrderAPI,
  startDemoPaymentAPI,
  recordDemoPaymentResultAPI,
} from './services/api';

import Home from './pages/Home';
import Restaurants from './pages/Restaurants';
import Menu from './pages/Menu';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Login from './pages/Login';
import Register from './pages/Register';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { createReviewAPI } from './services/api';

function formatRestaurant(item) {
  let emoji = '🍛';
  const name = item.restaurant_name.toLowerCase();

  if (name.includes('pizza')) emoji = '🍕';
  else if (name.includes('burger')) emoji = '🍔';
  else if (name.includes('sweet')) emoji = '🍰';

  return {
    id: item.restaurant_id,
    name: item.restaurant_name,
    category: item.description || 'Restaurant',
    address: item.address || 'Address not available',
    emoji,
    averageRating: Number(item.average_rating) || 0,
    reviewCount: Number(item.review_count) || 0,
  };
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthPage = ['/login', '/register'].includes(location.pathname);

  const [restaurants, setRestaurants] = useState([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState('');

  const [foodItems, setFoodItems] = useState([]);
  const [foodLoading, setFoodLoading] = useState(true);
  const [foodError, setFoodError] = useState('');

  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderLoading, setOrderLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');

  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [authChecking, setAuthChecking] = useState(true);
  const [authMessage, setAuthMessage] = useState('');

  function formatOrders(databaseOrders) {
    return databaseOrders.map((order) => {
      const formattedItems = order.items.map((item) => {
        const name = item.food_name.toLowerCase();

        let emoji = '🍽️';

        if (name.includes('biryani')) emoji = '🍛';
        else if (name.includes('pizza')) emoji = '🍕';
        else if (name.includes('burger')) emoji = '🍔';
        else if (name.includes('cake')) emoji = '🍰';
        else if (name.includes('ice cream')) emoji = '🍨';

        return {
          id: item.food_id,
          name: item.food_name,
          quantity: item.quantity,
          price: Number(item.item_price),
          emoji,
        };
      });

      return {
        id: order.order_id,
        restaurant: order.restaurant_name,
        items: formattedItems,
        totalItems: formattedItems.reduce(
          (total, item) => total + Number(item.quantity),
          0
        ),
        totalPrice: Number(order.total_amount),
        status: order.order_status,
        date: new Date(order.created_at).toLocaleString(),
        paymentId: order.payment_id,
        paymentStatus: order.payment_status,
        reviewId: order.review_id,
      };
    });
  }

  async function loadMyOrders(authToken) {
    try {
      setOrdersLoading(true);
      setOrdersError('');

      const result = await getMyOrdersAPI(authToken);
      setOrders(formatOrders(result.orders));
    } catch (error) {
      setOrdersError(error.message);
      throw error;
    } finally {
      setOrdersLoading(false);
    }
  }

  const loadOrdersFromSessionEffect = useEffectEvent(loadMyOrders);

  // Restore login session
  useEffect(() => {
    async function restoreSession() {
      const savedToken = localStorage.getItem('quickbite_token');

      if (!savedToken) {
        localStorage.removeItem('quickbite_token');
        localStorage.removeItem('quickbite_user');
        setAuthChecking(false);
        return;
      }

      try {
        const sessionResult = await getCurrentUserAPI(savedToken);
        const parsedUser = {
          name: sessionResult.user.full_name,
          email: sessionResult.user.email,
          role: sessionResult.user.role,
        };

        setToken(savedToken);
        setUser(parsedUser);
        localStorage.setItem('quickbite_user', JSON.stringify(parsedUser));

        try {
          await loadOrdersFromSessionEffect(savedToken);
        } catch (error) {
          console.error('Unable to restore orders:', error);
        }
      } catch {
        localStorage.removeItem('quickbite_token');
        localStorage.removeItem('quickbite_user');

        setToken('');
        setUser(null);
        setOrders([]);
      } finally {
        setAuthChecking(false);
      }
    }

    restoreSession();
  }, []);

  // Fetch restaurants
  useEffect(() => {
    async function fetchRestaurants() {
      try {
        setRestaurantsLoading(true);
        setRestaurantsError('');

        const result = await getRestaurantsAPI();

        const formattedRestaurants = result.restaurants.map(formatRestaurant);

        setRestaurants(formattedRestaurants);
      } catch (error) {
        setRestaurantsError(error.message);
      } finally {
        setRestaurantsLoading(false);
      }
    }

    fetchRestaurants();
  }, []);

  // Fetch food items
  useEffect(() => {
    async function fetchFoodItems() {
      try {
        setFoodLoading(true);
        setFoodError('');

        const result = await getFoodItemsAPI();

        const formattedFoodItems = result.foodItems.map((item) => {
          const name = item.food_name.toLowerCase();

          let emoji = '🍽️';

          if (name.includes('biryani')) emoji = '🍛';
          else if (name.includes('pizza')) emoji = '🍕';
          else if (name.includes('burger')) emoji = '🍔';
          else if (name.includes('cake')) emoji = '🍰';
          else if (name.includes('ice cream')) emoji = '🍨';

          return {
            id: item.food_id,
            restaurantId: item.restaurant_id,
            name: item.food_name,
            description: item.description || '',
            price: Number(item.price),
            emoji,
            restaurant: item.restaurant_name,
          };
        });

        setFoodItems(formattedFoodItems);
      } catch (error) {
        setFoodError(error.message);
      } finally {
        setFoodLoading(false);
      }
    }

    fetchFoodItems();
  }, []);

  // Add food to cart
  function addToCart(food) {
    const currentRestaurant = cart[0]?.restaurant;

    if (currentRestaurant && currentRestaurant !== food.restaurant) {
      const replaceCart = window.confirm(
        `Your cart contains items from ${currentRestaurant}. Replace them with items from ${food.restaurant}?`
      );

      if (!replaceCart) return;

      setCart([{ ...food, quantity: 1 }]);
      return;
    }

    setCart((previousCart) => {
      const existingItem = previousCart.find(
        (item) => item.id === food.id
      );

      if (existingItem) {
        return previousCart.map((item) =>
          item.id === food.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...food, quantity: 1 }];
    });
  }

  function increaseQuantity(foodId) {
    setCart((previousCart) =>
      previousCart.map((item) =>
        item.id === foodId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(foodId) {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item.id === foodId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(foodId) {
    setCart((previousCart) =>
      previousCart.filter((item) => item.id !== foodId)
    );
  }

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Place order
  async function placeOrder() {
    if (!user || !token) {
      alert('Please login before placing an order.');
      navigate('/login');
      return;
    }

    if (cart.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    const restaurantId = cart[0].restaurantId;

    if (!restaurantId) {
      alert('Restaurant information is missing. Please refresh the page.');
      return;
    }

    try {
      setOrderLoading(true);

      const orderData = {
        restaurant_id: restaurantId,
        items: cart.map((item) => ({
          food_id: item.id,
          quantity: item.quantity,
        })),
      };

      const result = await createOrderAPI(orderData, token);

      setCart([]);

      let paymentMessage = 'Demo payment has not been started.';
      try {
        await startDemoPaymentAPI(result.order.order_id, token);
        paymentMessage = 'Demo payment is pending; no real money was charged.';
      } catch (paymentError) {
        paymentMessage = `Payment setup failed: ${paymentError.message}`;
      }

      try {
        await loadMyOrders(token);

        alert(
          `Order #${result.order.order_id} was placed. ${paymentMessage}`
        );
      } catch {
        alert(
          `Order #${result.order.order_id} was placed. ${paymentMessage} Order history could not be refreshed.`
        );
      }

      navigate('/orders');
    } catch (error) {
      alert(`Order failed: ${error.message}`);
    } finally {
      setOrderLoading(false);
    }
  }

  async function cancelOrder(orderId) {
    if (!window.confirm(`Cancel order #${orderId}?`)) return;

    try {
      await cancelMyOrderAPI(orderId, token);

      try {
        await loadMyOrders(token);
        alert(`Order #${orderId} was cancelled.`);
      } catch {
        alert(`Order #${orderId} was cancelled, but history could not be refreshed.`);
      }
    } catch (error) {
      alert(`Unable to cancel order: ${error.message}`);
    }
  }

  async function finishDemoPayment(paymentId, paymentStatus) {
    try {
      const result = await recordDemoPaymentResultAPI(paymentId, paymentStatus, token);
      await loadMyOrders(token);
      alert(result.message);
    } catch (error) {
      alert(`Demo payment update failed: ${error.message}`);
    }
  }

  async function retryDemoPayment(orderId) {
    try {
      await startDemoPaymentAPI(orderId, token);
      await loadMyOrders(token);
    } catch (error) {
      alert(`Unable to restart demo payment: ${error.message}`);
    }
  }

  async function submitReview(orderId, rating, comment) {
    const result = await createReviewAPI({ order_id: orderId, rating, comment }, token);
    await loadMyOrders(token);
    const restaurantResult = await getRestaurantsAPI();
    setRestaurants(restaurantResult.restaurants.map(formatRestaurant));
    return result;
  }

  // Login
  async function handleLogin(loginData) {
    setAuthMessage('');

    try {
      const result = await loginAPI(loginData);

      const loginToken = result.token;

      const loggedInUser = {
        name: result.user.full_name,
        email: result.user.email,
        role: result.user.role,
      };

      localStorage.setItem('quickbite_token', loginToken);
      localStorage.setItem(
        'quickbite_user',
        JSON.stringify(loggedInUser)
      );

      setUser(loggedInUser);
      setToken(loginToken);

      try {
        await loadMyOrders(loginToken);
      } catch (error) {
        console.error('Unable to load orders:', error);
      }

      alert('Login successful! Welcome to QuickBite.');
      navigate('/');
    } catch (error) {
      setAuthMessage(error.message);
    }
  }

  // Register
  async function handleRegister(registerData) {
    setAuthMessage('');

    try {
      const result = await registerAPI(registerData);

      alert(result.message + ' Please log in with your new account.');

      navigate('/login');
    } catch (error) {
      setAuthMessage(error.message);
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem('quickbite_token');
    localStorage.removeItem('quickbite_user');

    setUser(null);
    setToken('');
    setCart([]);
    setOrders([]);
    setOrdersError('');

    alert('You have logged out.');
    navigate('/');
  }

  if (authChecking) {
    return (
      <div className="app">
        <p style={{ textAlign: 'center', padding: '50px' }}>
          Checking your login session...
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <nav className="navbar">
        <Link to="/" className="logo">
          🍔 QuickBite
        </Link>

        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/restaurants">Restaurants</Link>
          <Link to="/menu">Food Menu</Link>
          <Link to="/cart">Cart ({totalItems})</Link>
          <Link to="/orders">My Orders</Link>
          {user?.role === 'owner' && <Link to="/owner">Owner Dashboard</Link>}
          {user?.role === 'admin' && <Link to="/admin">Admin Dashboard</Link>}
        </div>

        {user ? (
          <div className="user-menu">
            <span>Hi, {user.name}</span>

            <button className="login-btn" onClick={logout}>
              Logout
            </button>
          </div>
        ) : (
          <Link to="/login" className="login-btn">
            Login
          </Link>
        )}
      </nav>

      <main className={isAuthPage ? 'auth-main' : undefined}>
        <Routes>
          <Route
            path="/"
            element={
              <Home
                restaurants={restaurants}
                restaurantsLoading={restaurantsLoading}
                restaurantsError={restaurantsError}
                searchText={searchText}
                setSearchText={setSearchText}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
              />
            }
          />

          <Route
            path="/restaurants"
            element={
              <Restaurants
                restaurants={restaurants}
                restaurantsLoading={restaurantsLoading}
                restaurantsError={restaurantsError}
                searchText={searchText}
                setSearchText={setSearchText}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
              />
            }
          />

          <Route
            path="/menu"
            element={
              <Menu
                foodItems={foodItems}
                foodLoading={foodLoading}
                foodError={foodError}
                addToCart={addToCart}
              />
            }
          />

          <Route
            path="/cart"
            element={
              <Cart
                cart={cart}
                totalItems={totalItems}
                totalPrice={totalPrice}
                increaseQuantity={increaseQuantity}
                decreaseQuantity={decreaseQuantity}
                removeFromCart={removeFromCart}
                placeOrder={placeOrder}
                orderLoading={orderLoading}
                user={user}
              />
            }
          />

          <Route
            path="/orders"
            element={
              user ? (
                <Orders
                  user={user}
                  orders={orders}
                  ordersLoading={ordersLoading}
                  ordersError={ordersError}
                  cancelOrder={cancelOrder}
                  finishDemoPayment={finishDemoPayment}
                  retryDemoPayment={retryDemoPayment}
                  submitReview={submitReview}
                />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/login"
            element={
              user ? (
                <Navigate to="/" replace />
              ) : (
                <div className="auth-page">
                  <Login
                    handleLogin={handleLogin}
                    authMessage={authMessage}
                    setAuthMessage={setAuthMessage}
                  />
                </div>
              )
            }
          />

          <Route
            path="/register"
            element={
              user ? (
                <Navigate to="/" replace />
              ) : (
                <div className="auth-page">
                  <Register
                    handleRegister={handleRegister}
                    authMessage={authMessage}
                    setAuthMessage={setAuthMessage}
                  />
                </div>
              )
            }
          />

          <Route
            path="/owner"
            element={
              user?.role === 'owner' ? (
                <OwnerDashboard token={token} />
              ) : (
                <Navigate to={user ? '/' : '/login'} replace />
              )
            }
          />

          <Route
            path="/admin"
            element={
              user?.role === 'admin' ? (
                <AdminDashboard token={token} />
              ) : (
                <Navigate to={user ? '/' : '/login'} replace />
              )
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </main>

      <footer className="footer">
        <h2>🍔 QuickBite</h2>
        <p>Good food, great moments. Order with QuickBite!</p>
        <p>© 2026 QuickBite. All rights reserved.</p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
