const test = require('node:test');
const assert = require('node:assert/strict');
const { canTransitionOrderStatus } = require('../src/services/orderStatus');

test('pedido de teste não pode ser marcado como pago manualmente', () => {
  assert.equal(canTransitionOrderStatus('pending_payment', 'paid'), false);
  assert.equal(canTransitionOrderStatus('pending_payment', 'cancelled'), true);
});

test('status de entrega segue uma sequência permitida', () => {
  assert.equal(canTransitionOrderStatus('paid', 'processing'), true);
  assert.equal(canTransitionOrderStatus('processing', 'shipped'), true);
  assert.equal(canTransitionOrderStatus('shipped', 'delivered'), true);
  assert.equal(canTransitionOrderStatus('delivered', 'shipped'), false);
});

test('não permite ressuscitar pedido cancelado nem confirmar estorno manualmente', () => {
  assert.equal(canTransitionOrderStatus('cancelled', 'processing'), false);
  assert.equal(canTransitionOrderStatus('delivered', 'refunded'), false);
});
