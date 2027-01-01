# DRACO CORPORATION — Marketplace (MVP integrado)

Projeto com frontend React/Vite, API Express e banco SQLite. O logotipo fornecido foi integrado no cabeçalho e rodapé. A interface mantém a proposta escura e as áreas principais do componente React enviado.

## Requisitos
- Node.js 20+
- npm

## Publicação em um único serviço (Render)

O arquivo `render.yaml` prepara o deploy do frontend e da API no mesmo serviço. Para publicar: envie esta pasta a um repositório GitHub, entre no Render, escolha **New → Blueprint**, conecte o repositório e aplique o `render.yaml`. Configure `JWT_SECRET` como variável secreta no painel do provedor. **Atenção:** o plano gratuito pode suspender o serviço por inatividade e o banco SQLite em disco local pode ser perdido em reinicializações/redeploys; use PostgreSQL gerenciado antes de cadastrar clientes ou operar comercialmente.

## Rodar localmente
1. Extraia o ZIP.
2. Na pasta `compra-inteligente`, execute `npm install`.
3. Copie `.env.example` para `.env` e configure `JWT_SECRET` com pelo menos 32 caracteres aleatórios.
4. Execute `npm run dev`.
5. Abra `http://localhost:5173`.

A API fica em `http://localhost:3000`; `GET /health` confirma se está ativa.

## Administrador
Execute `npm run create-admin -- "Nome do Admin" admin@draco.local "Senha-forte-com-12"` para criar a conta administrativa inicial (troque os dados de exemplo). Entre na interface com essa conta para aprovar lojas em `Admin`.

## O que já funciona no MVP
- Cadastro e login com senha criptografada e token JWT.
- Cadastro de comprador e vendedor.
- Aprovação/suspensão de vendedores pelo administrador.
- Cadastro de produtos por vendedores aprovados.
- Busca e filtro por categoria consultando a API.
- Carrinho local, criação de pedido de teste e listagem de pedidos.
- Banco SQLite persistente no servidor.
- Regras de comissão demonstrativas no backend.
- Limite de tentativas de cadastro/login.
- Validação de URL de imagem e limite de preço no servidor.
- Transições de status de pedido validadas; o painel não pode declarar pagamento ou estorno sem confirmação do provedor.

## Ainda não está pronto para operação comercial
- **Pagamento real não está integrado**: pedidos são de teste e não cobram dinheiro.
- Frete, cálculo de entrega e rastreamento não estão integrados.
- Assistente de IA é apenas uma interface; falta conectar a um provedor de IA.
- Faltam recuperação/verificação de conta, auditoria, monitoramento, backups e revisão de segurança. O token JWT ainda é mantido no armazenamento do navegador nesta versão de desenvolvimento; para produção, migrar para cookie HttpOnly seguro e revisar CSRF.
- Antes de produção: escolher PSP que aceite marketplace e split, validar KYC/estornos/chargebacks, LGPD, regras fiscais e consumeristas, HTTPS, banco gerenciado e testes de ponta a ponta.

O backend não reserva nem desconta estoque ao registrar pedido de teste. A comissão atual é ilustrativa, não uma definição final do modelo comercial.
