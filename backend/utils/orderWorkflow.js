export const OWNER_ORDER_TRANSITIONS = Object.freeze({
  ACCEPTED: ['PAID'],
  REJECTED: ['PLACED', 'PAYMENT_PENDING', 'PAID'],
  PREPARING: ['ACCEPTED'],
  READY_FOR_PICKUP: ['PREPARING'],
  COMPLETED: ['READY_FOR_PICKUP'],
});

export const ADMIN_ORDER_TRANSITIONS = Object.freeze({
  PAYMENT_PENDING: ['PLACED'],
  PAID: [],
  ACCEPTED: ['PAID'],
  PREPARING: ['ACCEPTED'],
  READY_FOR_PICKUP: ['PREPARING'],
  COMPLETED: ['READY_FOR_PICKUP'],
  REJECTED: ['PLACED', 'PAYMENT_PENDING', 'PAID'],
  CANCELLED: ['PLACED', 'PAYMENT_PENDING'],
});

export const CUSTOMER_CANCELLABLE_STATUSES = Object.freeze([
  'PLACED',
  'PAYMENT_PENDING',
]);

export function isAllowedOrderTransition(transitions, currentStatus, nextStatus) {
  return Object.hasOwn(transitions, nextStatus) &&
    transitions[nextStatus].includes(currentStatus);
}