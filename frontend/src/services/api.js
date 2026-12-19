
const API_URL = import.meta.env.DEV
  ? '/api'
  : import.meta.env.VITE_API_URL || '/api';

const publicRequest = async (path) => {
  const response = await fetch(`${API_URL}${path}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
};

// Register API
export const registerAPI = async (userData) => {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Registration failed');
  }

  return data;
};

// Login API
export const loginAPI = async (userData) => {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data;
};

// Verify saved login token
export const getCurrentUserAPI = async (token) => {
  const response = await fetch(`${API_URL}/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Session expired');
  }

  return data;
};

// Get all restaurants
export const getRestaurantsAPI = async () => {
  const response = await fetch(`${API_URL}/restaurants`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to fetch restaurants');
  }

  return data;
};

// Get all food items
export const getFoodItemsAPI = async () => {
  const response = await fetch(`${API_URL}/food`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to fetch food items');
  }

  return data;
};

// Get food items by restaurant
export const getFoodItemsByRestaurantAPI = async (restaurantId) => {
  const response = await fetch(
    `${API_URL}/food/restaurant/${restaurantId}`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to fetch restaurant food items');
  }

  return data;
};

// Create order
export const createOrderAPI = async (orderData, token) => {
  const response = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(orderData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to place order');
  }

  return data;
};

// Get orders of logged-in user
export const getMyOrdersAPI = async (token) => {
  const response = await fetch(`${API_URL}/orders/my-orders`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to fetch your orders');
  }

  return data;
};

// Cancel a customer-owned order that is still in PLACED status
export const cancelMyOrderAPI = async (orderId, token) => {
  const response = await fetch(`${API_URL}/orders/${orderId}/cancel`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Unable to cancel order');
  }

  return data;
};

const ownerRequest = async (path, token, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) {
    const message = data.message || 'Owner request failed';
    throw new Error(data.details ? `${message} (${data.details})` : message);
  }

  return data;
};

export const getOwnerDashboardAPI = (token) =>
  ownerRequest('/owner/dashboard', token);

export const getOwnerFoodItemsAPI = (token) =>
  ownerRequest('/owner/food', token);

export const getOwnerCategoriesAPI = (token) =>
  ownerRequest('/owner/food/categories', token);

export const createOwnerFoodItemAPI = (foodItem, token) =>
  ownerRequest('/owner/food', token, {
    method: 'POST',
    body: JSON.stringify(foodItem),
  });

export const updateOwnerFoodItemAPI = (foodId, updates, token) =>
  ownerRequest(`/owner/food/${foodId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });

export const deleteOwnerFoodItemAPI = (foodId, token) =>
  ownerRequest(`/owner/food/${foodId}`, token, { method: 'DELETE' });

export const getOwnerOrdersAPI = (token) =>
  ownerRequest('/owner/orders', token);

export const updateOwnerOrderStatusAPI = (orderId, orderStatus, token) =>
  ownerRequest(`/owner/orders/${orderId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ order_status: orderStatus }),
  });

export const getAdminDashboardAPI = (token) =>
  ownerRequest('/admin/dashboard', token);

export const getAdminUsersAPI = (token) =>
  ownerRequest('/admin/users', token);

export const updateUserRoleAPI = (userId, role, token) =>
  ownerRequest(`/admin/users/${userId}/role`, token, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });

export const getAdminRestaurantsAPI = (token) =>
  ownerRequest('/admin/restaurants', token);

export const updateAdminRestaurantAPI = (restaurantId, updates, token) =>
  ownerRequest(`/admin/restaurants/${restaurantId}`, token, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });

export const assignRestaurantOwnerAPI = (restaurantId, ownerUserId, token) =>
  ownerRequest(`/admin/restaurants/${restaurantId}/owner`, token, {
    method: 'PATCH',
    body: JSON.stringify({ owner_user_id: ownerUserId }),
  });

export const getAdminCategoriesAPI = (token) =>
  ownerRequest('/admin/categories', token);

export const createCategoryAPI = (categoryName, token) =>
  ownerRequest('/admin/categories', token, {
    method: 'POST',
    body: JSON.stringify({ category_name: categoryName }),
  });

export const updateCategoryAPI = (categoryId, categoryName, token) =>
  ownerRequest(`/admin/categories/${categoryId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ category_name: categoryName }),
  });

export const deleteCategoryAPI = (categoryId, token) =>
  ownerRequest(`/admin/categories/${categoryId}`, token, { method: 'DELETE' });

export const getAdminOrdersAPI = (token) =>
  ownerRequest('/admin/orders', token);

export const updateAdminOrderStatusAPI = (orderId, orderStatus, token) =>
  ownerRequest(`/admin/orders/${orderId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ order_status: orderStatus }),
  });

export const startDemoPaymentAPI = (orderId, token) =>
  ownerRequest(`/payments/orders/${orderId}/demo`, token, {
    method: 'POST',
  });

export const recordDemoPaymentResultAPI = (paymentId, paymentStatus, token) =>
  ownerRequest(`/payments/${paymentId}/demo-result`, token, {
    method: 'POST',
    body: JSON.stringify({ payment_status: paymentStatus }),
  });

export const getRestaurantReviewsAPI = (restaurantId) =>
  publicRequest(`/reviews/restaurants/${restaurantId}`);

export const createReviewAPI = (review, token) =>
  ownerRequest('/reviews', token, {
    method: 'POST',
    body: JSON.stringify(review),
  });
