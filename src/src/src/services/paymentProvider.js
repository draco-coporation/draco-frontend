

// Adaptador sem provedor real de pagamentos.
// Não simula cobranças nem divisão de pagamentos.

async function createPaymentIntent() {
  throw new Error(
    'PROVIDER_NOT_CONFIGURED: configure um provedor de pagamentos antes de aceitar cobranças.'
  );
}

module.exports = { createPaymentIntent };
