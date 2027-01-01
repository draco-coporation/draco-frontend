const TRANSITIONS = Object.freeze({
  pending_payment: new Set(['cancelled']),
  paid: new Set(['processing', 'cancelled']),
  processing: new Set(['shipped', 'cancelled']),
  shipped: new Set(['delivered']),
  delivered: new Set(),
  cancelled: new Set(),
  refunded: new Set(),
});

function canTransitionOrderStatus(current, next) {
  return Boolean(TRANSITIONS[current]?.has(next));
}

module.exports = { canTransitionOrderStatus };
