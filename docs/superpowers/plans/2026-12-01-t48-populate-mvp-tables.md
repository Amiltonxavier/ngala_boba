# T48 — Povoar completamente as tabelas do MVP

**Spec:** `docs/task.md` T48 (secção 5) e `docs/MVP.md`.
**Objectivo:** depois de `pnpm --filter api db:seed`, nenhuma tabela usada pelo MVP fica vazia e todas as FK apontam para registos existentes.

## Contexto

O seed actual (`apps/api/prisma/seed.ts`) cobre catálogo, geografia, utilizadores, profissionais, serviços, reservas, pedidos, propostas, notificações e denúncias, mas deixa vazias tabelas como `Role`, `Permission`, `ProviderLocation`, `ScheduleException`, `TimeBlock`, `PaymentMethod`, `ShareLink`, `AuditLog`, `OutboxEvent`, `ProcessedEvent`, `IdempotencyRecord` e outras. A verificação é feita contra a base de desenvolvimento em `127.0.0.1:55432` (`apps/api/.env`).

## Global constraints

- Abranger apenas tabelas do MVP: excluir `Organization`, `Branch`, `OrganizationMember`, `CommissionRule`, `CommissionRecord` (T01).
- `SEED_DEMO=false` / `NODE_ENV=production` continua a não criar dados de demonstração.
- Idempotente: repetir o seed não duplica registos nem altera dados já existentes.
- `VerificationCode` semeado deve ter `createdAt` com mais de uma hora, para não contar para o limite de OTP (`identity.service.ts:67-73`).
- Não sobrescrever `UserProfile` de contas existentes (consentimento de localização da T45).

## Task 1 — Teste de cobertura (RED)

- Criar `apps/api/scripts/verify-seed-coverage.mjs`: lista as tabelas MVP, conta linhas por tabela via `pg`, imprime as vazias e termina com código 1 se houver alguma.
- `node apps/api/scripts/verify-seed-coverage.mjs` → Expected: falha com a lista de tabelas vazias.

## Task 2 — Povoar as tabelas em falta (GREEN)

- Em `apps/api/prisma/seed.ts`, acrescentar `seedFullMvp()` chamada no fim de `seedDemo()`, usando chaves naturais determinísticas e `upsert`/`findFirst` para idempotência:
  - `UserProfile`, `Session`, `VerificationCode` (histórico, fora da janela de rate limit), `Role`, `Permission`, `RolePermission`;
  - `ProviderLocation`, `ScheduleException`, `TimeBlock`, `ServiceRequestImage` + `File`;
  - `PaymentMethod`, `NotificationDelivery`, `ShareLink`, `AuditLog`, `OutboxEvent`, `ProcessedEvent`, `IdempotencyRecord`.
- `pnpm --filter api db:seed` → Expected: termina sem erro.
- `node apps/api/scripts/verify-seed-coverage.mjs` → Expected: passa, nenhuma tabela MVP vazia.

## Task 3 — Idempotência, docs e suite

- Guardar contagens, repetir `db:seed`, comparar → Expected: contagens iguais.
- Actualizar `docs/user-account.md` com a cobertura completa do seed.
- `pnpm --filter api test` → Expected: suite verde.
- `pnpm --filter api typecheck` → Expected: sem erros.

## Progresso

Ruling: Executar na branch `main` existente, sem worktree — a árvore já tem alterações não commitadas desta sessão e um worktree não as incluiria; o custo é perder isolamento de branch, não os dados.
Task 1: complete (tests: `node apps/api/scripts/verify-seed-coverage.mjs` → RED, 15 tabelas vazias: Role, Permission, RolePermission, ProviderVerification, ProviderLocation, ScheduleException, TimeBlock, Proposal, PaymentMethod, Payment, Review, SupportTicket, ShareLink, ProcessedEvent, IdempotencyRecord).
Task 2: complete (tests: `pnpm --filter api db:seed` → OK; `node apps/api/scripts/verify-seed-coverage.mjs` → GREEN, 38/38 tabelas MVP com dados).
Task 3: complete (tests: segundo `db:seed` + comparação de contagens → idênticas; `pnpm --filter api test` → 179 passed / 15 skipped; `pnpm --filter api typecheck` e `pnpm --filter api lint` → limpos; `POST /auth/otp/request` → 201, confirmando que os OTP semeados não contam para o rate limit).

Final review: subagent read-only (`ses_dce0fe394ffeIFb5ClfOE0z1xJ`) — 0 Critical; 3 Important, 5 Minor.
Final: fixed "zona sem consentimento" (seed.ts:880) — `node scripts/verify-seed-coverage.mjs` RED (1 perfil) → GREEN (0) após criar perfis sem city/neighborhood; cleanup pontual de 6 perfis com zona artificial introduzida pela versão anterior do seed.
Final: fixed "providers[0] não determinístico" (seed.ts:876) — `findMany({ orderBy: { slug: "asc" } })`; segundo `db:seed` mantém contagens iguais.
Final: fixed "request lookup sem customerId" (seed.ts:997) — filtro por `customerId: customer.id`.
Final: minor fixed — verificação passou a carregar `apps/api/.env`, exigir `DATABASE_URL`, verificar referências sem FK (0 órfãs) e consentimento; token de partilha passou a derivar de `JWT_SECRET`; seed limitado às contas demo; docs ajustados.
Final: minor (deferred): `ShareLink` semeado é dev-only; tokens agora dependem de `JWT_SECRET`, mas continuam determinísticos por design.
