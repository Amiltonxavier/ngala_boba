# Ngala boba

Marketplace de serviços pessoais, beleza e bem-estar em Luanda.

## Estrutura

- `apps/api` — API REST NestJS 12, Prisma 7, PostgreSQL/PostGIS
- `apps/mobile` — aplicação cliente Expo 58 / Expo Router
- `apps/admin` — consola administrativa React 19 + Vite, limitada a contas `admin`
- `packages/contracts` — schemas Zod partilhados entre API e clientes
- `packages/shared` — utilitários de dinheiro, datas, proximidade e preços
- `infra/docker` — PostgreSQL + PostGIS, Redis, API e Nginx

## Arranque local (sem Docker)

Exige Node >= 22.13 e pnpm 9.

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm db:dev          # arranca Postgres embebido na porta 55432 (outro terminal)
pnpm db:push
pnpm db:seed
pnpm dev             # API :3000, admin :5173, mobile via Expo
```

A consola administrativa usa `/login` com OTP; apenas sessões com papel `admin`
acedem ao painel. A app mobile usa `EXPO_PUBLIC_API_URL` (por omissão
`http://localhost:3000/api/v1`).

`DEV_OTP=true` devolve o código OTP na resposta e imprime-o no terminal para
permitir testar o fluxo sem servidor SMTP. Em produção, configurar SMTP e
colocar `DEV_OTP=false`.

## Arranque com Docker (produção / PostGIS)

```bash
cp .env.example .env
# Definir um JWT_SECRET forte. O compose força DEV_OTP=false e ignora o DATABASE_URL local.
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d --build
```

O entrypoint da API aplica `prisma migrate deploy` e corre o seed automaticamente.
Para arrancar só a base de dados e o Redis, usar `bash infra/scripts/db-up.sh`.
O `DEV_OTP` local nunca é herdado pelo contentor; em produção configurar SMTP.

## Verificação

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Documentação de execução: `docs/IMPLEMENTATION-LEDGER.md`.
