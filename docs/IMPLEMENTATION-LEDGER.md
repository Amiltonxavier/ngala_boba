# SDD ledger — plan: docs/task.md

Rulings, in order made:

1. Local runtime uses Node 22.23.3 (installed via nvm) instead of the documented Node 26 — only Node 20 and 22 are installed and Expo SDK 58 requires >=22.13. Cost: production should still pin Node 26; local checks are not on the exact target runtime.
2. Local database uses PGlite behind a Postgres wire-protocol socket (`pnpm db:dev`) because this environment has no Docker socket access — Docker Compose with PostgreSQL 19 + PostGIS 3.7 remains the deployment path and is checked into `infra/docker`. Cost: local checks do not exercise PostGIS itself.
3. Prisma schema stores latitude/longitude as `Decimal` and proximity is computed with a shared haversine helper, so it works on both local PGlite and production PostGIS. A PostGIS migration adds `geography` indexes in production. Cost: proximity filtering happens in SQL/application instead of a GiST index locally.
4. Canonical API prefix is `/api/v1` (architecture §7.1); the `EXPO_PUBLIC_API_URL` example in `task.md` is corrected to match. Cost: none for clients using the shared API client.
5. No commits are made — the user did not authorize them. Cost: work stays in the working tree.
6. Chat/messaging is not implemented, per `task.md`; only booking and proposal notifications are present.
7. `DEV_OTP=true` includes `devCode` in the OTP response and prints it server-side so local auth flows are testable without SMTP. Cost: must be disabled in production.
8. Commission is charged on the service/proposal price only; travel and add-ons change totals and provider payout but not the commission base, with kwanza amounts kept as integers. Cost: none for the documented rule.
9. The Prisma `pg` adapter is capped at one connection because the local PGlite socket accepts a single client; production Postgres uses the same `DATABASE_URL` and is not capped by code. Cost: local API throughput is single-client.
10. Idempotency fingerprints are compared with stable key ordering because PostgreSQL JSONB reorders keys. Cost: one small canonicaliser; prevents false `IDEMPOTENCY_CONFLICT` on retries.
11. The admin console is React 19 + Vite rather than the Next.js 16 mentioned in the draft README (corrected); it is an auth-gated internal tool with no SSR requirement. Cost: dev port 5173, no server rendering.
12. API unit tests use Vitest (already the repo standard) instead of Jest; Supertest remains installed for future HTTP integration tests. Cost: no Jest config.
13. NativeWind 4.2 ships `nativewind/babel` as a preset, so the mobile Babel config uses it as a preset and declares `react-native-css-interop` directly for pnpm resolution. Cost: none.
14. Mobile notifications are local-only (permission + display handler): the API has no device-token registration endpoint, so no server push is claimed. Cost: background push is not available until that endpoint exists.
15. The planned `packages/config` was folded into `apps/api/src/config/env.ts` (Zod parse of `process.env`) because only the API consumes it. Cost: no shared config package; the `task.md` T01 scope listing is descriptive, not a delivered directory.
16. `docs/design.md` and `docs/regras.md` referenced in the brief do not exist in this workspace; scope/design rules were reconciled from `PD.md`, `conventions.md`, `figma-prompt.md` and the Figma file. Cost: no separate design/rules source to cross-check beyond those documents.
17. Docker Compose pins `DEV_OTP=false` and requires `JWT_SECRET` explicitly, because the root `.env` is a local-development file and must not leak OTP codes or a weak signing key into containers. Compose interpolation therefore requires `docker compose --env-file .env ...` (the helper scripts already do this). Cost: one extra flag in manual Docker commands; README corrected.
18. The HTTP smoke script picks a distinct business date per run. Fixed dates collided with the API's (correct) double-booking protection on repeat executions. Cost: no product-code change; three consecutive smoke runs now pass.

Pre-flight: `packages/contracts` is consumed by the API, mobile and admin; all three are generated from the same Zod schemas before their own code is written.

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

