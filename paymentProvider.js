// Adaptador intencionalmente sem provedor real. Não simula cobrança nem split.
// A integração só deve ser ativada após escolher um PSP que suporte marketplace,
// onboarding/KYC de vendedores, split, estornos, chargebacks e regras de repasse.
async function createPaymentIntent() {
  throw new Error('PROVIDER_NOT_CONFIGURED: configure um provedor de pagamentos antes de aceitar cobranças.');
}
module.exports = { createPaymentIntent };
