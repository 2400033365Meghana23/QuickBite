import { useEffect, useState } from 'react';
import {
  createOwnerFoodItemAPI,
  deleteOwnerFoodItemAPI,
  getOwnerDashboardAPI,
  getOwnerCategoriesAPI,
  getOwnerFoodItemsAPI,
  getOwnerOrdersAPI,
  updateOwnerFoodItemAPI,
  updateOwnerOrderStatusAPI,
} from '../services/api';

async function fetchOwnerData(token) {
  const [dashboard, foodResult, orderResult, categoryResult] = await Promise.all([
    getOwnerDashboardAPI(token),
    getOwnerFoodItemsAPI(token),
    getOwnerOrdersAPI(token),
    getOwnerCategoriesAPI(token),
  ]);

  return {
    restaurants: dashboard.restaurants,
    foodItems: foodResult.foodItems,
    orders: orderResult.orders,
    categories: categoryResult.categories,
  };
}

function OwnerDashboard({ token }) {
  const [restaurants, setRestaurants] = useState([]);
  const [foodItems, setFoodItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [savingFoodItem, setSavingFoodItem] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editingFoodId, setEditingFoodId] = useState(null);
  const [foodForm, setFoodForm] = useState({
    restaurant_id: '',
    food_name: '',
    description: '',
    price: '',
    category_id: '',
    image_url: '',
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError('');
        const data = await fetchOwnerData(token);
        if (active) {
          setRestaurants(data.restaurants);
          setFoodItems(data.foodItems);
          setOrders(data.orders);
          setCategories(data.categories);
          setFoodForm((current) => ({
            ...current,
            restaurant_id: current.restaurant_id || data.restaurants[0]?.restaurant_id || '',
          }));
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [token]);

  async function refreshData() {
    const data = await fetchOwnerData(token);
    setRestaurants(data.restaurants);
    setFoodItems(data.foodItems);
    setOrders(data.orders);
    setCategories(data.categories);
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setFoodForm((current) => ({ ...current, [name]: value }));
  }

  async function saveFoodItem(event) {
    event.preventDefault();
    if (savingFoodItem) return;
    setError('');
    setMessage('');

    const payload = {
      ...foodForm,
      restaurant_id: Number(foodForm.restaurant_id),
      price: Number(foodForm.price),
      category_id: foodForm.category_id ? Number(foodForm.category_id) : null,
    };

    setSavingFoodItem(true);
    try {
      if (editingFoodId) {
        await updateOwnerFoodItemAPI(editingFoodId, payload, token);
        setMessage('Food item updated.');
      } else {
        await createOwnerFoodItemAPI(payload, token);
        setMessage('Food item added.');
      }
      setEditingFoodId(null);
      setFoodForm((current) => ({
        restaurant_id: current.restaurant_id,
        food_name: '',
        description: '',
        price: '',
        category_id: '',
        image_url: '',
      }));
      await refreshData();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSavingFoodItem(false);
    }
  }

  function editFoodItem(food) {
    setEditingFoodId(food.food_id);
    setFoodForm({
      restaurant_id: String(food.restaurant_id),
      food_name: food.food_name,
      description: food.description || '',
      price: String(food.price),
      category_id: food.category_id ? String(food.category_id) : '',
      image_url: food.image_url || '',
    });
    document.getElementById('owner-food-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function removeFoodItem(food) {
    if (!window.confirm(`Remove ${food.food_name} from your menu?`)) return;
    setActionId(`food-${food.food_id}`);
    setError('');
    setMessage('');
    try {
      await deleteOwnerFoodItemAPI(food.food_id, token);
      setMessage('Food item removed from the menu.');
      await refreshData();
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setActionId(null);
    }
  }

  async function setAvailability(food) {
    setActionId(`food-${food.food_id}`);
    setError('');
    try {
      await updateOwnerFoodItemAPI(
        food.food_id,
        { is_available: !food.is_available },
        token
      );
      await refreshData();
    } catch (availabilityError) {
      setError(availabilityError.message);
    } finally {
      setActionId(null);
    }
  }

  async function updateOrder(orderId, status) {
    setActionId(`order-${orderId}`);
    setError('');
    setMessage('');
    try {
      await updateOwnerOrderStatusAPI(orderId, status, token);
      setMessage(`Order #${orderId} updated to ${status.replaceAll('_', ' ')}.`);
      await refreshData();
    } catch (statusError) {
      setError(statusError.message);
    } finally {
      setActionId(null);
    }
  }

  if (loading) {
    return <section className="owner-dashboard"><p>Loading owner dashboard...</p></section>;
  }

  return (
    <section className="owner-dashboard">
      <h2>Restaurant Owner Dashboard</h2>
      <p>Manage your restaurant menu and incoming orders.</p>

      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="owner-message" role="status">{message}</p>}

      <section className="owner-dashboard-section">
        <h3>Your Restaurants</h3>
        {restaurants.length === 0 ? (
          <p>No restaurant application is linked to this account.</p>
        ) : (
          <div className="owner-restaurant-list">
            {restaurants.map((restaurant) => (
              <article className="owner-restaurant-row" key={restaurant.restaurant_id}>
                <h4>{restaurant.restaurant_name}</h4>
                <p>{restaurant.address}</p>
                <p>
                  Approval: {restaurant.is_approved ? 'Approved' : 'Pending'}
                  {' | '}
                  Availability: {restaurant.is_available ? 'Open' : 'Closed'}
                  {' | '}
                  {restaurant.food_item_count} menu items
                  {' | '}
                  {restaurant.order_count} orders
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="owner-dashboard-section" id="owner-food-form">
        <h3>{editingFoodId ? 'Edit Food Item' : 'Add Food Item'}</h3>
        {restaurants.length > 0 && (
          <form className="owner-food-form" onSubmit={saveFoodItem}>
            <div className="owner-form-field">
              <label htmlFor="owner-restaurant-id">Restaurant</label>
              <select
                id="owner-restaurant-id"
                name="restaurant_id"
                value={foodForm.restaurant_id}
                onChange={updateForm}
                required
              >
                {restaurants.map((restaurant) => (
                  <option key={restaurant.restaurant_id} value={restaurant.restaurant_id}>
                    {restaurant.restaurant_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="owner-form-field">
              <label htmlFor="owner-food-name">Food name</label>
              <input
                id="owner-food-name"
                name="food_name"
                value={foodForm.food_name}
                onChange={updateForm}
                placeholder="Food name"
                maxLength={150}
                required
              />
            </div>
            <div className="owner-form-field">
              <label htmlFor="owner-food-price">Price</label>
              <input
                id="owner-food-price"
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={foodForm.price}
                onChange={updateForm}
                placeholder="Price"
                required
              />
            </div>
            <div className="owner-form-field">
              <label htmlFor="owner-food-category">Food category</label>
              <select
                id="owner-food-category"
                name="category_id"
                value={foodForm.category_id}
                onChange={updateForm}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.category_id} value={category.category_id}>
                    {category.category_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="owner-form-field">
              <label htmlFor="owner-food-image">Image URL (optional)</label>
              <input
                id="owner-food-image"
                name="image_url"
                type="url"
                value={foodForm.image_url}
                onChange={updateForm}
                placeholder="https://example.com/image.jpg"
              />
            </div>
            <div className="owner-form-field owner-form-field-wide">
              <label htmlFor="owner-food-description">Description (optional)</label>
              <textarea
                id="owner-food-description"
                name="description"
                value={foodForm.description}
                onChange={updateForm}
                placeholder="Describe this menu item"
                rows="3"
              />
            </div>
            <div className="owner-form-actions">
              <button type="submit" className="view-btn" disabled={savingFoodItem}>
                {savingFoodItem
                  ? 'Saving...'
                  : editingFoodId
                    ? 'Save Changes'
                    : 'Add Food Item'}
              </button>
              {editingFoodId && (
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => {
                    setEditingFoodId(null);
                    setFoodForm((current) => ({ ...current, food_name: '', description: '', price: '', category_id: '', image_url: '' }));
                  }}
                >
                  Stop Editing
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      <section className="owner-dashboard-section">
        <h3>Menu Items</h3>
        {foodItems.length === 0 ? (
          <p>No food items yet.</p>
        ) : (
          <div className="owner-food-list">
            {foodItems.map((food) => (
              <article className="owner-food-row" key={food.food_id}>
                <h4>{food.food_name}</h4>
                <p>{food.restaurant_name} · ₹{food.price} · {food.is_deleted ? 'Removed' : food.is_available ? 'Available' : 'Unavailable'}</p>
                {food.description && <p>{food.description}</p>}
                <div className="owner-row-actions">
                  <button className="view-btn" disabled={Boolean(food.is_deleted)} onClick={() => editFoodItem(food)}>Edit</button>
                  <button
                    className="remove-btn"
                    disabled={Boolean(food.is_deleted) || actionId === `food-${food.food_id}`}
                    onClick={() => setAvailability(food)}
                  >
                    {food.is_deleted ? 'Removed' : food.is_available ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    className="remove-btn"
                    disabled={Boolean(food.is_deleted) || actionId === `food-${food.food_id}`}
                    onClick={() => removeFoodItem(food)}
                  >
                    {food.is_deleted ? 'Removed' : 'Remove'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="owner-dashboard-section">
        <h3>Restaurant Orders</h3>
        {orders.length === 0 ? (
          <p>No orders yet.</p>
        ) : (
          <div className="owner-orders-list">
            {orders.map((order) => (
              <article className="owner-order-row" key={order.order_id}>
                <h4>Order #{order.order_id} · {order.restaurant_name}</h4>
                <p>Status: <strong>{order.order_status.replaceAll('_', ' ')}</strong></p>
                <p>Placed: {new Date(order.created_at).toLocaleString()} · Total: ₹{order.total_amount}</p>
                <ul>
                  {order.items.map((item, index) => (
                    <li key={`${item.food_id}-${index}`}>
                      {item.food_name} × {item.quantity} · ₹{item.item_price}
                    </li>
                  ))}
                </ul>
                <div className="owner-row-actions">
                  {order.order_status === 'PAID' && (
                    <>
                      <button
                        className="view-btn"
                        disabled={actionId === `order-${order.order_id}`}
                        onClick={() => updateOrder(order.order_id, 'ACCEPTED')}
                      >
                        Accept
                      </button>
                      <button
                        className="remove-btn"
                        disabled={actionId === `order-${order.order_id}`}
                        onClick={() => updateOrder(order.order_id, 'REJECTED')}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {order.order_status === 'PAYMENT_PENDING' && (
                    <button
                      className="remove-btn"
                      disabled={actionId === `order-${order.order_id}`}
                      onClick={() => updateOrder(order.order_id, 'REJECTED')}
                    >
                      Reject
                    </button>
                  )}
                  {order.order_status === 'ACCEPTED' && (
                    <button
                      className="view-btn"
                      disabled={actionId === `order-${order.order_id}`}
                      onClick={() => updateOrder(order.order_id, 'PREPARING')}
                    >
                      Start Preparing
                    </button>
                  )}
                  {order.order_status === 'PREPARING' && (
                    <button
                      className="view-btn"
                      disabled={actionId === `order-${order.order_id}`}
                      onClick={() => updateOrder(order.order_id, 'READY_FOR_PICKUP')}
                    >
                      Mark Ready
                    </button>
                  )}
                  {order.order_status === 'READY_FOR_PICKUP' && (
                    <button
                      className="view-btn"
                      disabled={actionId === `order-${order.order_id}`}
                      onClick={() => updateOrder(order.order_id, 'COMPLETED')}
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

export default OwnerDashboard;