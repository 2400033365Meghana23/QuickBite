import assert from 'node:assert/strict';
import db from '../config/db.js';
import jwt from 'jsonwebtoken';

const apiUrl = process.env.QUICKBITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  return fetch(`${apiUrl}${path}`, options);
}

async function expectStatus(name, response, expectedStatus) {
  assert.equal(
    response.status,
    expectedStatus,
    `${name}: expected HTTP ${expectedStatus}, received ${response.status}`
  );
  console.log(`PASS ${name} (${response.status})`);
}

try {
  await expectStatus('health check', await request('/health'), 200);
  await expectStatus('database check', await request('/db-check'), 200);

  const restaurantsResponse = await request('/restaurants');
  await expectStatus('public restaurant list', restaurantsResponse, 200);
  const restaurantData = await restaurantsResponse.json();
  const restaurantId = restaurantData.restaurants[0]?.restaurant_id || 1;

  const foodResponse = await request('/food');
  await expectStatus('public food list', foodResponse, 200);
  const foodData = await foodResponse.json();

  await expectStatus(
    'public restaurant reviews',
    await request(`/reviews/restaurants/${restaurantId}`),
    200
  );

  const [customers] = await db.query(
    'SELECT user_id, email FROM users WHERE role = ? ORDER BY user_id LIMIT 1',
    ['customer']
  );
  assert.ok(customers.length, 'A customer account is required for protected-route smoke tests.');
  assert.ok(process.env.JWT_SECRET, 'JWT_SECRET must be configured for protected-route smoke tests.');

  const token = jwt.sign(
    { user_id: customers[0].user_id, email: customers[0].email },
    process.env.JWT_SECRET,
    { expiresIn: '2m' }
  );
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const sessionResponse = await request('/auth/me', { headers });
  await expectStatus('verified current-user session', sessionResponse, 200);
  const session = await sessionResponse.json();
  assert.equal(session.user.role, 'customer', 'Current-user session must return the database role.');
  assert.ok(session.user.full_name, 'Current-user session must return the customer display name.');

  const historyResponse = await request('/orders/my-orders', { headers });
  await expectStatus('customer order history', historyResponse, 200);
  const history = await historyResponse.json();
  assert.ok(Array.isArray(history.orders), 'Order history response must contain an orders array.');

  await expectStatus(
    'customer is denied admin API',
    await request('/admin/dashboard', { headers }),
    403
  );
  await expectStatus(
    'customer is denied owner API',
    await request('/owner/dashboard', { headers }),
    403
  );
  await expectStatus(
    'invalid demo payment request is rejected',
    await request('/payments/orders/0/demo', { method: 'POST', headers }),
    400
  );
  await expectStatus(
    'invalid review request is rejected',
    await request('/reviews', {
      method: 'POST',
      headers,
      body: JSON.stringify({ order_id: 0, rating: 5 }),
    }),
    400
  );
  await expectStatus(
    'invalid cancellation request is rejected',
    await request('/orders/0/cancel', { method: 'PATCH', headers }),
    400
  );

  console.log(`Read-only smoke checks passed. Restaurants: ${restaurantData.count}; food items: ${foodData.count}; customer orders: ${history.count}.`);
} catch (error) {
  console.error('Smoke test failed:', error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}