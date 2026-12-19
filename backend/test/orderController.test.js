import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrder } from '../controllers/orderController.js';

async function submitOrder(body) {
  const response = {
    statusCode: 200,
    payload: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };

  await createOrder({ user: { user_id: 1 }, body }, response);
  return response;
}

test('order creation rejects missing or invalid restaurant IDs before database access', async () => {
  for (const body of [
    { items: [{ food_id: 1, quantity: 1 }] },
    { restaurant_id: 'invalid', items: [{ food_id: 1, quantity: 1 }] },
    { restaurant_id: true, items: [{ food_id: 1, quantity: 1 }] },
    { restaurant_id: Number.MAX_SAFE_INTEGER + 1, items: [{ food_id: 1, quantity: 1 }] },
  ]) {
    const response = await submitOrder(body);
    assert.equal(response.statusCode, 400);
  }
});

test('order creation rejects malformed item lists before database access', async () => {
  for (const items of [
    [],
    [null],
    ['not-an-item'],
    [{ food_id: true, quantity: 1 }],
    [{ food_id: 0, quantity: 1 }],
    [{ food_id: 1, quantity: 0 }],
    [{ food_id: 1, quantity: true }],
    [{ food_id: 1, quantity: Number.MAX_SAFE_INTEGER + 1 }],
  ]) {
    const response = await submitOrder({ restaurant_id: 1, items });
    assert.equal(response.statusCode, 400);
    assert.equal(response.payload.success, false);
  }
});

test('order creation rejects a non-object request body', async () => {
  const response = await submitOrder(null);
  assert.equal(response.statusCode, 400);
});
