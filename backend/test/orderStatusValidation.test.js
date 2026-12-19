import test from 'node:test';
import assert from 'node:assert/strict';
import { updateOwnerOrderStatus } from '../controllers/ownerController.js';
import { updateAdminOrderStatus } from '../controllers/adminController.js';
import { recordDemoPaymentResult } from '../controllers/paymentController.js';

function createResponse() {
  return {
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
}

test('owner and admin status endpoints reject missing status fields', async () => {
  for (const handler of [updateOwnerOrderStatus, updateAdminOrderStatus]) {
    const response = createResponse();
    await handler({ params: { id: '1' }, body: undefined }, response);
    assert.equal(response.statusCode, 400);
    assert.equal(response.payload.success, false);
  }
});

test('demo payment result endpoint rejects a missing result before database access', async () => {
  const response = createResponse();
  await recordDemoPaymentResult(
    { params: { paymentId: '1' }, body: undefined },
    response
  );
  assert.equal(response.statusCode, 400);
  assert.equal(response.payload.success, false);
});
