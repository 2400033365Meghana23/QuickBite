import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_ORDER_TRANSITIONS,
  CUSTOMER_CANCELLABLE_STATUSES,
  OWNER_ORDER_TRANSITIONS,
  isAllowedOrderTransition,
} from '../utils/orderWorkflow.js';

test('owner can move paid orders into the preparation workflow', () => {
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'PAID', 'ACCEPTED'), true);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'ACCEPTED', 'PREPARING'), true);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'PREPARING', 'READY_FOR_PICKUP'), true);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'READY_FOR_PICKUP', 'COMPLETED'), true);
});

test('owner cannot accept an unpaid or already completed order', () => {
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'PLACED', 'ACCEPTED'), false);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'PAYMENT_PENDING', 'ACCEPTED'), false);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'COMPLETED', 'PREPARING'), false);
  assert.equal(isAllowedOrderTransition(OWNER_ORDER_TRANSITIONS, 'PAID', 'toString'), false);
});

test('only demo payment confirmation can advance a pending order to paid', () => {
  assert.equal(isAllowedOrderTransition(ADMIN_ORDER_TRANSITIONS, 'PLACED', 'PAYMENT_PENDING'), true);
  assert.equal(isAllowedOrderTransition(ADMIN_ORDER_TRANSITIONS, 'PAYMENT_PENDING', 'PAID'), false);
  assert.equal(isAllowedOrderTransition(ADMIN_ORDER_TRANSITIONS, 'PAYMENT_PENDING', 'CANCELLED'), true);
  assert.equal(isAllowedOrderTransition(ADMIN_ORDER_TRANSITIONS, 'PAID', 'CANCELLED'), false);
});

test('customers may request cancellation only before the paid stage', () => {
  assert.deepEqual(CUSTOMER_CANCELLABLE_STATUSES, ['PLACED', 'PAYMENT_PENDING']);
  assert.equal(CUSTOMER_CANCELLABLE_STATUSES.includes('PAID'), false);
});