// Ponto de integração futuro com um modelo de IA. A IA não pode aprovar pagamentos,
// alterar saldos, liberar repasses ou excluir contas sem regras e autorização explícitas.
async function classifyProduct(input) {
  return { configured: false, message: 'Integração de IA ainda não configurada.', received: input };
}
module.exports = { classifyProduct };
