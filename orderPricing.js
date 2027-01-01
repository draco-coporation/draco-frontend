const MAX_ITEMS_PER_PRODUCT = 50;
const MAX_UNIT_PRICE_CENTS = 100_000_000; // R$ 1.000.000,00

function getCommissionRate(rawValue = process.env.PLATFORM_COMMISSION_PERCENT) {
  const parsed = Number(rawValue ?? 8);
  if (!Number.isFinite(parsed)) throw new Error('PLATFORM_COMMISSION_PERCENT inválida.');
  return Math.min(30, Math.max(0, parsed)) / 100;
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    throw new Error('O pedido deve conter de 1 a 30 linhas de produtos.');
  }
  const quantities = new Map();
  for (const item of items) {
    if (!Number.isSafeInteger(item.productId) || item.productId < 1 ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new Error('Produto ou quantidade inválidos.');
    }
    const next = (quantities.get(item.productId) || 0) + item.quantity;
    if (next > MAX_ITEMS_PER_PRODUCT) {
      throw new Error(`A quantidade máxima por produto é ${MAX_ITEMS_PER_PRODUCT}.`);
    }
    quantities.set(item.productId, next);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

function calculateLine(priceCents, quantity, commissionRate) {
  if (!Number.isSafeInteger(priceCents) || priceCents < 0 || priceCents > MAX_UNIT_PRICE_CENTS) {
    throw new Error('Preço do produto inválido.');
  }
  const amountCents = priceCents * quantity;
  if (!Number.isSafeInteger(amountCents)) throw new Error('Valor do item excede o limite permitido.');
  const platformFeeCents = Math.round(amountCents * commissionRate);
  return {
    amountCents,
    platformFeeCents,
    sellerAmountCents: amountCents - platformFeeCents,
  };
}

module.exports = { getCommissionRate, normalizeItems, calculateLine };
