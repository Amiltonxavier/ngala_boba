# Estrutura do monorepo

Documento de referência rápida sobre a organização actual do projecto `ngala-boba`.

## Raiz

- `package.json` — scripts gerais (`dev`, `build`, `lint`, `typecheck`, `test`, `db:*`).
- `pnpm-workspace.yaml` — workspaces `apps/*` e `packages/*`.
- `turbo.json` — pipeline de build, lint, typecheck e testes (Turborepo).
- `.env` / `.env.example` / `.env.pilot.example` — variáveis de ambiente.
- `infra/` — Docker (Postgres + PostGIS, Redis, API, Nginx) e scripts de backup/piloto.
- `scripts/` — scripts auxiliares.
- `docs/` — documentação (arquitectura, tarefas, memórias, ledger, runbooks).
- `doc/` — documentação de telas.

## Aplicações (`apps/`)

- `apps/api` — API REST (NestJS 12, Prisma 7, PostgreSQL/PostGIS).
  - `src/modules/` — módulos de negócio: `identity`, `providers`, `availability`, `bookings`, `requests`, `payments`, `reviews`, `shares`, `notifications`, `support`, `files`, `catalog`, `geography`, `admin`, `pricing`.
  - `src/common`, `src/config`, `src/prisma`, `src/generated`.
  - `prisma/` — schema, migrations e seed.
  - `test/` — testes unitários e de integração (Vitest + Supertest).
- `apps/mobile` — app Expo 58 / Expo Router.
  - `src/app/` — rotas.
  - `src/features/` — `(client)`, `(professional)`, `(admin)`, `auth`.
  - `src/shared`, `src/core`, `src/services`, `src/store`, `src/theme`.

## Pacotes partilhados (`packages/`)

- `packages/contracts` — schemas Zod partilhados entre API e clientes (`@ngala/contracts`).
- `packages/shared` — utilitários de dinheiro, datas, proximidade e preços (`@ngala/shared`).

## Stack principal

- Node 26.13.1, pnpm 9.12.3, TypeScript.
- API: NestJS, Prisma, PostgreSQL/PostGIS.
- Mobile: Expo, React Native, Tailwind (NativeWind), Zustand, React Query.
- Testes: Vitest (API e shared/contracts), Jest (mobile).

## Árvore de pastas

```
ngala_boba/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   └── migrations/
│   │   ├── scripts/
│   │   ├── src/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── generated/
│   │   │   ├── modules/
│   │   │   │   ├── admin/
│   │   │   │   ├── availability/
│   │   │   │   ├── bookings/
│   │   │   │   ├── catalog/
│   │   │   │   ├── files/
│   │   │   │   │   └── storage/
│   │   │   │   ├── geography/
│   │   │   │   ├── identity/
│   │   │   │   ├── notifications/
│   │   │   │   ├── payments/
│   │   │   │   ├── pricing/
│   │   │   │   ├── providers/
│   │   │   │   ├── requests/
│   │   │   │   ├── reviews/
│   │   │   │   ├── shares/
│   │   │   │   └── support/
│   │   │   └── prisma/
│   │   └── test/
│   │       ├── factories/
│   │       └── integration/
│   └── mobile/
│       └── src/
│           ├── app/
│           │   ├── admin/
│           │   ├── client/
│           │   │   └── c29/
│           │   └── professional/
│           ├── assets/
│           ├── core/
│           ├── features/
│           │   ├── (admin)/
│           │   ├── (client)/
│           │   ├── (professional)/
│           │   └── auth/
│           ├── services/
│           ├── shared/
│           ├── store/
│           └── theme/
├── doc/
├── docs/
│   ├── superpowers/
│   │   ├── plans/
│   │   └── specs/
│   ├── testing/
│   └── ui/
│       └── design/
├── infra/
│   ├── docker/
│   └── scripts/
├── packages/
│   ├── contracts/
│   │   ├── src/
│   │   └── test/
│   └── shared/
│       ├── src/
│       └── test/
└── scripts/
```
