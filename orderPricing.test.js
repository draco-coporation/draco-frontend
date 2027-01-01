const test = require('node:test');
const assert = require('node:assert/strict');
const { getCommissionRate, normalizeItems, calculateLine } = require('../src/services/orderPricing');

test('commission defaults to 8% and is capped between 0% and 30%', () => {
  assert.equal(getCommissionRate(undefined), 0.08);
  assert.equal(getCommissionRate('-5'), 0);
  assert.equal(getCommissionRate('45'), 0.30);
});

test('duplicate product lines are consolidated to avoid split quantity checks', () => {
  assert.deepEqual(normalizeItems([
    { productId: 7, quantity: 2 },
    { productId: 3, quantity: 1 },
    { productId: 7, quantity: 3 },
  ]), [
    { productId: 7, quantity: 5 },
    { productId: 3, quantity: 1 },
  ]);
});

test('consolidated quantity cannot exceed 50 units per product', () => {
  assert.throws(() => normalizeItems([
    { productId: 7, quantity: 30 },
    { productId: 7, quantity: 21 },
  ]), /quantidade máxima/);
});

test('line totals split seller amount and platform fee in cents', () => {
  assert.deepEqual(calculateLine(1000, 2, 0.08), {
    amountCents: 2000,
    platformFeeCents: 160,
    sellerAmountCents: 1840,
  });
});

test('unsafe or excessive prices are rejected', () => {
  assert.throws(() => calculateLine(Number.MAX_SAFE_INTEGER, 2, 0.08), /Preço/);
});
