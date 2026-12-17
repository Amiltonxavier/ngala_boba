# TEST-DATA — ngala_boba

Estratégia de dados de teste. Referência: `docs/testing/TEST-PLAN.md` secção 13.

## Perfis de dados

- Conta de cliente (verificado).
- Conta de profissional aprovado (com serviço, preço, duração, horário, portefólio).
- Profissional sem disponibilidade (sem horários).
- Profissional com reserva activa (`in_progress`).
- Profissional com reservas sobrepostas (teste de conflito).
- Serviços com diferentes durações e preços.
- Admin.

## Criação e limpeza

- Usar seed idempotente (`pnpm --filter api db:seed`).
- Testes de integração usam `TEST_DATABASE_URL` apontando para base dedicada (nome contém `test`); schema `public` é limpo no setup.
- Não usar dados reais de produção.
- Testes independentes, repetíveis, determinísticos.
- Factories para criar reservas/pedidos/propostas em estados específicos.

## Isolamento

- Cada teste cria os seus próprios dados e limpa no teardown.
- Evitar partilha de estado entre testes.
- Usar transacções de teste quando possível.

## Comandos

- `TEST_DATABASE_URL='postgresql://kubika:kubika@localhost:5432/kubika_test' pnpm --filter api test`
