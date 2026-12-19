import { useEffect, useState } from 'react';
import {
  assignRestaurantOwnerAPI,
  createCategoryAPI,
  deleteCategoryAPI,
  getAdminCategoriesAPI,
  getAdminDashboardAPI,
  getAdminOrdersAPI,
  getAdminRestaurantsAPI,
  getAdminUsersAPI,
  updateAdminOrderStatusAPI,
  updateAdminRestaurantAPI,
  updateCategoryAPI,
  updateUserRoleAPI,
} from '../services/api';

async function fetchAdminData(token) {
  const [dashboard, userResult, restaurantResult, categoryResult, orderResult] =
    await Promise.all([
      getAdminDashboardAPI(token),
      getAdminUsersAPI(token),
      getAdminRestaurantsAPI(token),
      getAdminCategoriesAPI(token),
      getAdminOrdersAPI(token),
    ]);

  return {
    stats: dashboard.stats,
    users: userResult.users,
    restaurants: restaurantResult.restaurants,
    categories: categoryResult.categories,
    orders: orderResult.orders,
  };
}

function AdminDashboard({ token }) {
  const [data, setData] = useState({
    stats: null,
    users: [],
    restaurants: [],
    categories: [],
    orders: [],
  });
  const [categoryName, setCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isActing, setIsActing] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError('');
        const result = await fetchAdminData(token);
        if (active) setData(result);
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

  async function refresh() {
    setData(await fetchAdminData(token));
  }

  async function runAction(action, successMessage) {
    if (isActing) return false;
    setError('');
    setMessage('');
    setIsActing(true);
    try {
      await action();
      await refresh();
      setMessage(successMessage);
      return true;
    } catch (actionError) {
      setError(actionError.message);
      return false;
    } finally {
      setIsActing(false);
    }
  }

  async function submitCategory(event) {
    event.preventDefault();
    if (isActing) return;
    const name = categoryName.trim();
    if (!name) {
      setError('Enter a category name.');
      setMessage('');
      return;
    }

    const saved = await runAction(
      () => editingCategoryId
        ? updateCategoryAPI(editingCategoryId, name, token)
        : createCategoryAPI(name, token),
      editingCategoryId ? 'Category updated.' : 'Category created.'
    );
    if (saved) {
      setCategoryName('');
      setEditingCategoryId(null);
    }
  }

  if (loading) {
    return <section className="admin-dashboard"><p>Loading admin dashboard...</p></section>;
  }

  const owners = data.users.filter((user) => user.role === 'owner');

  return (
    <section className="admin-dashboard">
      <h2>QuickBite Administration</h2>
      <p>Review applications and manage platform records.</p>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="owner-message" role="status">{message}</p>}

      {data.stats && (
        <div className="admin-stats">
          <article><span>Users</span><strong>{data.stats.user_count}</strong></article>
          <article><span>Restaurants</span><strong>{data.stats.restaurant_count}</strong></article>
          <article><span>Pending approvals</span><strong>{data.stats.pending_restaurant_count || 0}</strong></article>
          <article><span>Orders</span><strong>{data.stats.order_count}</strong></article>
          <article><span>Order value</span><strong>₹{Number(data.stats.order_value).toFixed(2)}</strong></article>
        </div>
      )}

      <section className="admin-section">
        <h3>Restaurant Applications</h3>
        {data.restaurants.length === 0 ? <p>No restaurants registered.</p> : (
          <div className="admin-list">
            {data.restaurants.map((restaurant) => (
              <article className="admin-row" key={restaurant.restaurant_id}>
                <div>
                  <h4>{restaurant.restaurant_name}</h4>
                  <p>{restaurant.address || 'No address provided'}</p>
                  <p>Owner: {restaurant.owner_name || 'Unassigned'}{restaurant.owner_email ? ` (${restaurant.owner_email})` : ''}</p>
                  <p>Approval: {restaurant.is_approved ? 'Approved' : 'Pending'} · {restaurant.is_available ? 'Open' : 'Closed'}</p>
                </div>
                <div className="admin-actions">
                  <button
                    className="view-btn"
                    disabled={isActing}
                    onClick={() => runAction(
                      () => updateAdminRestaurantAPI(restaurant.restaurant_id, { is_approved: !restaurant.is_approved }, token),
                      restaurant.is_approved ? 'Restaurant approval removed.' : 'Restaurant approved.'
                    )}
                  >
                    {restaurant.is_approved ? 'Unapprove' : 'Approve'}
                  </button>
                  <button
                    className="remove-btn"
                    disabled={isActing}
                    onClick={() => runAction(
                      () => updateAdminRestaurantAPI(restaurant.restaurant_id, { is_available: !restaurant.is_available }, token),
                      restaurant.is_available ? 'Restaurant closed.' : 'Restaurant reopened.'
                    )}
                  >
                    {restaurant.is_available ? 'Close' : 'Open'}
                  </button>
                  <select
                    aria-label={`Assign owner for ${restaurant.restaurant_name}`}
                    value={restaurant.owner_user_id || ''}
                    disabled={isActing}
                    onChange={(event) => runAction(
                      () => assignRestaurantOwnerAPI(
                        restaurant.restaurant_id,
                        event.target.value ? Number(event.target.value) : null,
                        token
                      ),
                      'Restaurant owner updated.'
                    )}
                  >
                    <option value="">Unassigned</option>
                    {owners.map((owner) => (
                      <option key={owner.user_id} value={owner.user_id}>{owner.full_name}</option>
                    ))}
                  </select>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <h3>Categories</h3>
        <form className="admin-category-form" onSubmit={submitCategory}>
          <label htmlFor="admin-category-name">Category name</label>
          <input
            id="admin-category-name"
            value={categoryName}
            onChange={(event) => {
              setCategoryName(event.target.value);
              setError('');
            }}
            placeholder="Category name"
            maxLength={100}
            required
            disabled={isActing}
          />
          <button type="submit" className="view-btn" disabled={isActing}>
            {isActing ? 'Saving...' : editingCategoryId ? 'Save Category' : 'Add Category'}
          </button>
          {editingCategoryId && (
            <button type="button" className="remove-btn" disabled={isActing} onClick={() => { setEditingCategoryId(null); setCategoryName(''); }}>
              Cancel Edit
            </button>
          )}
        </form>
        {data.categories.length === 0 ? <p>No categories.</p> : (
          <div className="admin-list">
            {data.categories.map((category) => (
              <article className="admin-row admin-category-row" key={category.category_id}>
                <div><strong>{category.category_name}</strong><p>{category.food_item_count} menu items</p></div>
                <div className="admin-actions">
                  <button className="view-btn" disabled={isActing} onClick={() => { setEditingCategoryId(category.category_id); setCategoryName(category.category_name); }}>Edit</button>
                  <button
                    className="remove-btn"
                    disabled={isActing}
                    onClick={() => window.confirm(`Delete category ${category.category_name}? Food items will remain uncategorized.`) && runAction(
                      () => deleteCategoryAPI(category.category_id, token),
                      'Category deleted.'
                    )}
                  >Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <h3>Users</h3>
        {data.users.length === 0 ? <p>No users.</p> : (
          <div className="admin-list">
            {data.users.map((user) => (
              <article className="admin-row" key={user.user_id}>
                <div><h4>{user.full_name}</h4><p>{user.email}</p></div>
                <label className="admin-role-control">
                  Role
                  <select
                    value={user.role}
                    disabled={isActing}
                    onChange={(event) => runAction(
                      () => updateUserRoleAPI(user.user_id, event.target.value, token),
                      'User role updated.'
                    )}
                  >
                    <option value="customer">Customer</option>
                    <option value="owner">Owner</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-section">
        <h3>Orders</h3>
        {data.orders.length === 0 ? <p>No orders.</p> : (
          <div className="admin-list">
            {data.orders.map((order) => (
              <article className="admin-row" key={order.order_id}>
                <div>
                  <h4>Order #{order.order_id} · {order.restaurant_name}</h4>
                  <p>{order.customer_name} · {order.order_status.replaceAll('_', ' ')}</p>
                  <p>{order.items.map((item) => `${item.food_name} × ${item.quantity}`).join(', ')}</p>
                  <p>Total: ₹{order.total_amount}</p>
                </div>
                <div className="admin-actions">
                  {order.order_status === 'PAYMENT_PENDING' && (
                    <>
                      <button className="remove-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'REJECTED', token), 'Order rejected.')}>Reject</button>
                      <button className="remove-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'CANCELLED', token), 'Order cancelled.')}>Cancel</button>
                    </>
                  )}
                  {order.order_status === 'PAID' && (
                    <>
                      <button className="view-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'ACCEPTED', token), 'Order accepted.')}>Accept</button>
                      <button className="remove-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'REJECTED', token), 'Order rejected.')}>Reject</button>
                    </>
                  )}
                  {order.order_status === 'ACCEPTED' && <button className="view-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'PREPARING', token), 'Order moved to preparation.')}>Start Preparing</button>}
                  {order.order_status === 'PREPARING' && <button className="view-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'READY_FOR_PICKUP', token), 'Order marked ready.')}>Mark Ready</button>}
                  {order.order_status === 'READY_FOR_PICKUP' && <button className="view-btn" disabled={isActing} onClick={() => runAction(() => updateAdminOrderStatusAPI(order.order_id, 'COMPLETED', token), 'Order completed.')}>Complete</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

export default AdminDashboard;