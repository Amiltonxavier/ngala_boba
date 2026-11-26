# SDD ledger — plan: docs/task.md

Rulings, in order made:

1. Runtime ruling (25 Nov, supersedes 20 Nov): Node 26.13.1 is the single runtime for local development, CI and the API image. `.nvmrc`, `package.json`, `setup-node` and Docker use this exact patch; local lint, typecheck, tests, build and Expo web export passed under it.
2. Local database uses PGlite behind a Postgres wire-protocol socket (`pnpm db:dev`) because this environment has no Docker socket access — Docker Compose with PostgreSQL 19 + PostGIS 3.7 remains the deployment path and is checked into `infra/docker`. Cost: local checks do not exercise PostGIS itself.
3. Prisma schema stores latitude/longitude as `Decimal` and proximity is computed with a shared haversine helper, so it works on both local PGlite and production PostGIS. A PostGIS migration adds `geography` indexes in production. Cost: proximity filtering happens in SQL/application instead of a GiST index locally.
4. Canonical API prefix is `/api/v1` (architecture §7.1); the `EXPO_PUBLIC_API_URL` example in `task.md` is corrected to match. Cost: none for clients using the shared API client.
5. Commit only when the user explicitly requests it. A local commit was created after the user's direct instruction; no push was performed.
6. Chat/messaging is not implemented, per `task.md`; only booking and proposal notifications are present.
7. `DEV_OTP=true` includes `devCode` in the OTP response and prints it server-side so local auth flows are testable without SMTP. Cost: must be disabled in production.
8. Superseded product ruling: commissions and platform fees are outside the MVP. New bookings store zero commission/platform fee, no commission record is created, and payment/finance controllers are not registered. Legacy schema columns remain for migration compatibility.
9. The Prisma `pg` adapter is capped at one connection because the local PGlite socket accepts a single client; production Postgres uses the same `DATABASE_URL` and is not capped by code. Cost: local API throughput is single-client.
10. Idempotency fingerprints are compared with stable key ordering because PostgreSQL JSONB reorders keys. Cost: one small canonicaliser; prevents false `IDEMPOTENCY_CONFLICT` on retries.
11. Historical ruling: a React/Vite admin console was planned, but `apps/admin` is absent from the current checkout. The MVP requires a minimal internal admin flow; its implementation remains pending rather than being treated as delivered.
12. API unit tests use Vitest (already the repo standard) instead of Jest; Supertest remains installed for future HTTP integration tests. Cost: no Jest config.
13. NativeWind 4.2 ships `nativewind/babel` as a preset, so the mobile Babel config uses it as a preset and declares `react-native-css-interop` directly for pnpm resolution. Cost: none.
14. Mobile notifications are local-only (permission + display handler): the API has no device-token registration endpoint, so no server push is claimed. Cost: background push is not available until that endpoint exists.
15. The planned `packages/config` was folded into `apps/api/src/config/env.ts` (Zod parse of `process.env`) because only the API consumes it. Cost: no shared config package; the `task.md` T01 scope listing is descriptive, not a delivered directory.
16. `docs/design.md` and `docs/regras.md` referenced in the brief do not exist in this workspace; scope/design rules were reconciled from `PD.md`, `conventions.md`, `figma-prompt.md` and the Figma file. Cost: no separate design/rules source to cross-check beyond those documents.
17. Docker Compose pins `DEV_OTP=false` and requires `JWT_SECRET` explicitly, because the root `.env` is a local-development file and must not leak OTP codes or a weak signing key into containers. Compose interpolation therefore requires `docker compose --env-file .env ...` (the helper scripts already do this). Cost: one extra flag in manual Docker commands; README corrected.
18. The HTTP smoke script picks a distinct business date per run. Fixed dates collided with the API's (correct) double-booking protection on repeat executions. Cost: no product-code change; three consecutive smoke runs now pass.

Pre-flight (historical): `packages/contracts` is consumed by the API and mobile from shared Zod schemas. No admin web package exists in the current checkout.

Tasks are tracked below as they complete, with the verification command and result.

## Verificação executada (20 de Novembro de 2026)

| Comando | Resultado |
|---|---|
| `pnpm lint` | 7/7 tarefas Turborepo OK |
| `pnpm typecheck` | 7/7 tarefas OK |
| `pnpm test` | 7/7 tarefas OK — 12 testes `shared`, 4 `contracts`, 9 `api`, 5 `admin`, 4 `mobile` |
| `pnpm build` | 5/5 tarefas OK |
| `pnpm --filter api prisma validate && pnpm --filter api db:generate` | OK (Prisma 7.10.1) |
| `pnpm --filter api db:push && pnpm --filter api db:seed` | OK no socket PGlite local; nenhuma perda de dados aceite |
| `node /tmp/opencode/smoke.mjs` (fluxo HTTP real) | **ALL SMOKE CHECKS PASSED** — OTP, catálogo, disponibilidade, reserva com idempotência, pagamento, pedidos, propostas, notificações e admin |
| `EXPO_NO_TELEMETRY=1 expo export --platform web` | Bundle web concluído (1356 módulos); valida Babel/Metro/rotas |
| `docker compose --env-file .env -f infra/docker/docker-compose.yml config --quiet` | OK — DEV_OTP forçado a `false`, `DATABASE_URL` resolvido para o serviço `postgres` |
| `bash -n` em `infra/docker/api-entrypoint.sh` e `infra/scripts/*.sh` | OK (4 scripts) |
| Smoke HTTP repetido 3× após reinício do ambiente | 3/3 `ALL SMOKE CHECKS PASSED` |
| Runtime de contentores / build do Dockerfile / migrations PostGIS | não executado — daemon Docker indisponível neste ambiente |

O smoke corre com `DEV_OTP=true`, `DATABASE_URL` apontando para o PGlite local e chaves de idempotência únicas por execução. Os testes de API cobrem envelopes de sucesso/erro, códigos de domínio e comparação de fingerprints; os fluxos HTTP são verificados pelo smoke acima.


## Reconciliação da documentação — 25 de Novembro de 2026

- Actualizado `docs/memorias.md` para reflectir os caminhos existentes em `apps/mobile/src`, autenticação/OTP, inicialização, HTTP, armazenamento por plataforma e integrações observadas.
- A raiz de rotas foi movida de `apps/mobile/app` para `apps/mobile/src/app`, conforme a arquitectura solicitada. Foi removido o adaptador antigo solto em `_screens/` e o script mobile de lint passou a verificar `src` (a pasta `app` deixou de existir na raiz do pacote).
- Validação em Node 22.23.3 / pnpm 9.12.3: instalação `--frozen-lockfile --offline` dos 998 pacotes numa cópia limpa em `/tmp/ngala-boba-clean-phase0`; nessa cópia passaram `pnpm db:generate`, lint, typecheck, 36 testes em quatro pacotes, build e export web. Prisma validate passou no checkout. Expo reportou `src/app` como raiz.
- `db:push` e duas execuções de `db:seed` passaram na PGlite temporária em `/tmp/ngala-boba-mvp-db`. A API arrancou ligada a essa base e `GET /api/v1/categories` respondeu com envelope de sucesso e dados persistidos.
- Limites históricos desse gate: migrations/constraints em PostgreSQL + PostGIS real, SMTP, E2E e instalação de dispositivo não foram verificados. Naquela data o seed ainda tinha comissão e modalidade `home`; ambos foram retirados nesta etapa.
- O README documenta o arranque sem `apps/admin`, distingue browser/dispositivo e fixa Node 26.13.1 conforme o ruling actual. O resultado Node 22.23.3 acima é apenas histórico.
- P0 de ambiente mobile: `EXPO_PUBLIC_API_URL` é validado como URL absoluta HTTP(S) com `/api/v1`; erros de configuração são apresentados como `API_CONFIGURATION_ERROR`. Erros de rede com `localhost`/loopback em native dizem para configurar o IP LAN. Testes mobile: 14/14; lint e typecheck passaram; export web passou.
- O README foi corrigido para não anunciar `apps/admin`, ausente no checkout. As regras actuais de seed e modalidade foram alinhadas ao MVP; não usar dados de demonstração em produção sem isolamento.
- A verificação mobile sob Node 22.23.3 foi histórica; os resultados correntes sob Node 26.13.1 e as lacunas estão registados na secção P0 abaixo. Nenhum desses checks substitui E2E, runtime nativo, SMTP ou PostgreSQL + PostGIS.

## P0 e allowlist do MVP — 25 de Novembro de 2026

- Runtime confirmado no pipeline: `actions/setup-node` lê `.nvmrc`; Docker API está fixado em `node:26.13.1-alpine3.23`; `package.json` exige `>=26.13.1 <27`; pnpm permanece `9.12.3`.
- CI agora aplica migrations com `prisma migrate deploy`, verifica `prisma migrate status`, executa seed duas vezes e consulta `postgis_full_version()`. Isto é configuração reproduzível, ainda não é resultado executado: o ambiente local não consegue aceder ao daemon Docker (`permission denied` em `/var/run/docker.sock`) e não tem cliente/servidor PostgreSQL local. `prisma migrate status` foi tentado e falhou por indisponibilidade em `127.0.0.1:55432`; a validação real PostGIS fica pendente do próximo run CI.
- Expo Router publica apenas a allowlist de `docs/mvp.md`: adaptadores fora do escopo foram removidos, o helper `routeFor` rejeita códigos fora do MVP e layouts exigem sessão/papel para cliente, profissional e admin. A navegação para conteúdo de perfis business foi removida.
- Pagamentos/financeiro já não são registados em `AppModule`; endpoint admin de comissões e indicador financeiro também foram retirados. Contratos e filtros aceitam apenas modalidade `salon`; seed deixou de criar regra de comissão e novos booking snapshots usam taxa/plataforma zero.
- Autenticação ajustada: registo não devolve sessão antes do OTP; registo e pedido OTP partilham resposta para e-mail existente/desconhecido; limites persistentes de 3 pedidos/hora por e-mail e 10/IP, hash do IP com HMAC, comparação de OTP em tempo constante e bloqueio de endpoints protegidos para contas não verificadas. Logout revoga a sessão actual e refresh rotaciona o token enquanto ainda válido. Falta provar SMTP, rate limit sob concorrência, ausência de enumeração por tempo, refresh de sessão expirada e revogação com PostgreSQL integrado.
- Corrigido o `RolesGuard` para resolver metadata no handler e depois no controller; antes, papéis definidos com `@Protected()` ao nível do controller não eram aplicados. Regressão coberta por `apps/api/test/roles.test.ts`; isto confirma o comportamento unitário, não autorização integrada em DB.
- Ligação mobile/API trabalhada nesta etapa: slots vêm da API; criação idempotente de reserva; confirmação, detalhe, cancelamento, reagendamento, propostas e avaliação chamam endpoints reais. Pagamento não é afirmado nem processado; comissão e taxa da plataforma são zero. Isto ainda não fecha os fluxos: não houve execução integrada contra PostgreSQL + PostGIS nem teste E2E com autorização dos papéis cliente/profissional.
- Rotas permitidas exportadas: cliente 01–11, 13–16, 18–23, 25–26, 28–31, 37–38, 41, 43, 45–46, 51–52; profissional 01–04, 06–15, 19–20, 22; admin 01–03, 05–08, 13–14. Business não tem adaptadores Expo Router. O export web compilou com `src/app`; as pastas feature de referência permanecem no código, sem adaptadores acessíveis.
- Com Node `v26.13.1` / pnpm `9.12.3`, terminaram com código 0: `pnpm lint`, `pnpm typecheck`, `pnpm test` (42 testes em quatro pacotes), `pnpm build`, `pnpm --filter api exec prisma validate`, `pnpm db:generate`, `git diff --check` e `cd apps/mobile && EXPO_NO_TELEMETRY=1 pnpm exec expo export --platform web`. A verificação do bundle Expo comparou os segmentos exportados à allowlist em `docs/mvp.md`: zero rotas adicionais e zero rotas permitidas em falta.
- Comando de tentativa do gate de migrations: `pnpm --filter api exec prisma migrate status`; resultado: falhou porque PostgreSQL não estava acessível em `127.0.0.1:55432` (Prisma não conseguiu obter o estado). O comando não demonstra sucesso nem falha das migrations. `docker info`/Compose também não conseguiram abrir `/var/run/docker.sock` (`permission denied`).
- Incidente de registo (25 Nov): erro `P2022`, coluna `VerificationCode.requestIpHash` ausente. A ligação configurada aponta para PGlite 0.5.17/PostgreSQL 18.7, não para PostGIS; `migrate status` encontrou três migrations pendentes porque esta base local foi sincronizada fora do histórico Prisma. Para não executar `migrate deploy` sobre esse estado, foi aplicada em transacção apenas a alteração aditiva da migration `20261125000000_otp_ip_rate_limit`: `ALTER TABLE "VerificationCode" ADD COLUMN IF NOT EXISTS "requestIpHash" VARCHAR(64)` e índice `VerificationCode_requestIpHash_createdAt_idx` em `("requestIpHash", "createdAt")`. Verificação de leitura confirmou coluna e índice presentes. O endpoint não foi re-submetido; isto corrige o schema local, mas não valida PostgreSQL + PostGIS real nem reconcilia o histórico de migrations.
- Limitações P0 em ordem: o gate de migrations PostGIS aguarda CI; identidade ainda precisa testes integrados SMTP/rate limit/refresh e segurança contra enumeração por tempo; onboarding e gestão de catálogo/agenda profissional não passaram no gate de persistência/autorização; documentos privados de verificação, health/readiness, request ID/observabilidade e suite E2E versionada ainda estão pendentes. Nenhum desses fluxos foi marcado como concluído.
- O commit local actual é da identidade Git configurada do utilizador. A antiga nota de que não seriam criados commits já não descreve a política actual: commits só são criados quando o utilizador os pede explicitamente.

## T09 — consistência de disponibilidade na contratação (26 de Novembro de 2026)

- As regras de disponibilidade ficaram em `apps/api/src/common/booking-availability.ts` e são chamadas dentro da transacção de `POST /bookings`, do reagendamento e da aceitação de proposta. Cobrem profissional aprovado, modalidade `salon`, serviço activo, janela semanal, excepção de não-trabalho, bloqueio, sobreposição e (na aceitação de proposta) zona de atendimento.
- `expirePendingHolds` expira holds `pending` por leitura/escrita, com actualização condicional ao estado `pending`, histórico e evento `booking.expired`; não há worker periódico. `GET /availability/slots` deixa de mostrar horários cobertos por holds expirados.
- Corrigido o defeito da T08: o conflito exige agora sobreposição do intervalo e só `pending` com hold vivo bloqueia; holds noutros dias/horas deixam de bloquear a marcação.
- Ruling: `POST /bookings` não tem localização do cliente no contrato e a reserva `salon` ocorre no estabelecimento, pelo que a verificação de zona só se aplica à aceitação de proposta (que traz cidade/bairro do pedido). A comparação usa cidade/bairro, zonas `ProviderLocation` e, quando existe `GeoLocation` para o bairro, o raio `serviceRadiusKm` por haversine.
- Verificação executada em `apps/api`: `pnpm exec tsc -p tsconfig.json --noEmit`, `pnpm exec eslint src test` e `pnpm exec vitest run` — **92 testes em 12 ficheiros**, todos verdes (26 novos). Smoke HTTP contra PGlite local (`pnpm db:dev`) e API em 3301: **15/15** verificações (fora da janela, criação válida, sobreposição, dia não útil, bloqueio, concorrência 1×201/1×409, expiração a libertar slots, novo horário com hold alheio vivo, serviço inactivo, profissional não aprovado/restaurado, lista `expired` e 401 sem sessão).
- Limitações: a expiração não é um job agendado; a grelha de slots não soma addons; a zona não é validada na reserva directa; o PGlite local foi reconciliado com a coluna `VerificationCode.requestIpHash` apenas para o smoke; migrations em PostgreSQL + PostGIS continuam por validar. Os ficheiros `apps/api/.data/postgres` modificados são estado local da base e não fazem parte do commit.

## T10 — ciclo de vida completo da reserva (26 de Novembro de 2026)

- `POST /bookings/:id/confirm` e `POST /bookings/:id/reject` exigem o profissional dono ou `admin`. Confirmar revalida a disponibilidade na mesma transacção e notifica o cliente; rejeitar usa o estado `cancelled` do contrato, grava o motivo no histórico e notifica.
- Máquina de estados explícita: confirmar/rejeitar só `pending`, cancelar só `pending`/`confirmed`, reagendar só `pending`/`confirmed`, concluir só `confirmed`/`in_progress`. Transições inválidas devolvem 409 com código estável.
- `GET /bookings` aceita `status` validado e `view=upcoming|history`, com paginação e ordenação adequada; o detalhe inclui pagamento, avaliação e histórico. Reagendar uma reserva de proposta preserva a duração registada.
- Notificações adicionadas para confirmação, rejeição, reagendamento e conclusão (o cancelamento já notificava). Não há notificação ao profissional quando é o cliente a cancelar/reagendar.
- Verificação em `apps/api`: `pnpm exec tsc -p tsconfig.json --noEmit`, `pnpm exec eslint src test` e `pnpm exec vitest run` — **104 testes em 12 ficheiros** (12 novos). Smoke HTTP contra PGlite local e API 3301: **21/21** verificações, incluindo o fluxo pedido → proposta → aceitação → reagendamento → cancelamento sem `serviceId`.
- Limitações: rejeição não tem estado próprio (`cancelled`); a confirmação pode devolver 409 se a agenda mudou; expiração de holds continua sem job; migrations em PostgreSQL + PostGIS por validar. Os ficheiros `apps/api/.data/postgres` são estado local e não fazem parte de qualquer commit.
