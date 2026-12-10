# Ngala boba

Marketplace de serviços pessoais, beleza e bem-estar em Luanda.

## Estrutura

- `apps/api` — API REST NestJS 12, Prisma 7, PostgreSQL/PostGIS
- `apps/mobile` — aplicação Expo 58 / Expo Router, com rotas em `apps/mobile/src/app`
- `packages/contracts` — schemas Zod partilhados entre API e clientes
- `packages/shared` — utilitários de dinheiro, datas, proximidade e preços
- `infra/docker` — PostgreSQL + PostGIS, Redis, API e Nginx

## Arranque local (sem Docker)

Exige Node 26.13.1 e pnpm 9.12.3 (fixados pelo repositório e usados no pipeline).
Execute `nvm use` para seleccionar o Node definido em `.nvmrc`.

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm db:dev          # arranca Postgres embebido na porta 55432 (outro terminal)
pnpm db:migrate      # aplica prisma/migrations; confirme com pnpm db:status
pnpm db:seed
pnpm dev             # API :3000 e Expo; também podem ser iniciados separadamente
```

A API recusa arrancar quando a base está atrasada face a `prisma/migrations`:
o erro lista as migrations pendentes e indica `pnpm db:migrate`, e o processo
sai com código 1 sem aceitar pedidos. `pnpm db:status` mostra o estado sem
alterar nada. `SKIP_MIGRATION_CHECK=1` desliga a verificação e existe apenas
para ferramentas que criam o schema por outro caminho; não usar em piloto.
Numa base embebida (PGlite) não existe PostGIS, pelo que `db:migrate` marca a
migration `postgis_geography` como aplicada; em PostgreSQL/PostGIS o efeito
continua a ser aplicado normalmente e, em produção, a falta de PostGIS faz o
comando falhar em vez de a marcar.

A app mobile usa `EXPO_PUBLIC_API_URL` (por omissão
`http://localhost:3000/api/v1`). O valor tem de corresponder ao alvo de execução,
porque é inlined no bundle e a variável não é reavaliada em runtime:

| Alvo | Valor de `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Browser / Expo web / simulador iOS (mesma máquina) | `http://localhost:3000/api/v1` |
| Emulador Android | `http://10.0.2.2:3000/api/v1` |
| Dispositivo físico (LAN) | `http://<IP-LAN-da-máquina>:3000/api/v1` (ex.: `http://10.251.1.169:3000/api/v1`) |

Para dispositivo físico, confirmar o IP LAN actual (`hostname -I` / `ip addr`) e
que a API escuta nessa interface (`curl http://<IP>:3000/api/v1/categories` a
partir de outra máquina na mesma rede). Após alterar `.env`, reiniciar o Expo
com cache limpa (`npx expo start -c`) para o novo valor ser inlined. A consola
web administrativa não está presente neste checkout.

Definir a variável em `apps/mobile/.env` (ver `apps/mobile/.env.example`) ou no
ambiente antes de arrancar o Expo. O valor tem de ser uma URL absoluta HTTP(S)
que termine em `/api/v1`; não colocar segredos em variáveis `EXPO_PUBLIC_*`,
porque são incluídas no bundle do cliente.

As listas da API devolvem os itens em `data` e a paginação em
`meta: { nextCursor, total }`. No mobile, `requestPage` preserva o `meta` e
`usePaginatedQuery` acumula as páginas (`items`, `total`, `hasMore`,
`loadMore`); `nextCursor: null` marca a última página.

`DEV_OTP=true` devolve o código OTP na resposta e imprime-o no terminal para
permitir testar o fluxo sem servidor SMTP. Em produção, configurar SMTP e
colocar `DEV_OTP=false`.

## Observabilidade e erros

- `LOG_LEVEL` controla o nível do Pino (`trace`…`fatal`, por omissão `info`).
- `SENTRY_DSN` activa o envio de erros 5xx; vazio desactiva a integração.
  `SENTRY_ENVIRONMENT` identifica o ambiente nos eventos.
- Todas as respostas incluem `x-request-id`; um valor bem formado enviado pelo
  cliente é reutilizado. O mesmo id aparece nos logs de 4xx e nos eventos 5xx.
- Erros de negócio 4xx são registados como aviso e não são enviados para o
  monitor. Os 5xx levam apenas `request_id`, rota, método e id do utilizador;
  cabeçalhos, corpo, query string e breadcrumbs são removidos do evento.
- Operações críticas (verificação, papéis, catálogo, denúncias, pagamento e
  reserva) ficam em `AuditLog` e são consultáveis em `GET /admin/audit`.

## Arranque com Docker (produção / PostGIS)

```bash
cp .env.example .env            # base local; para piloto usar .env.pilot.example
# Antes de expor: JWT_SECRET forte, DEV_OTP=false e SEED_DEMO=false.
# O compose força DEV_OTP=false e ignora o DATABASE_URL local.
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d --build
```

O entrypoint da API aplica `prisma migrate deploy`, confirma o resultado com
`prisma migrate status` (falha e não arranca se restar alguma migration
pendente) e só depois corre o seed automaticamente.
O seed de produção cria apenas as categorias do MVP e a geografia; as contas de
demonstração só são criadas fora de produção ou com `SEED_DEMO=true` explícito.
As fotografias de demonstração são URLs fixas do Unsplash (licença Unsplash, com
atribuição aos autores) escolhidas por categoria; não são imagens `picsum`
aleatórias. O `DEV_OTP` local nunca é herdado pelo contentor; em produção
configurar SMTP.

### Só a base de dados

```bash
bash infra/scripts/db-up.sh        # postgres + redis, espera pelo healthcheck
docker compose --env-file .env -f infra/docker/docker-compose.yml ps

# Migrations e seed a partir do host, na porta publicada em .env
export DATABASE_URL="postgresql://${POSTGRES_USER:-kubika}:${POSTGRES_PASSWORD:-kubika}@127.0.0.1:${POSTGRES_PORT:-55432}/${POSTGRES_DB:-kubika}?schema=public"
pnpm --filter api exec prisma migrate deploy
SEED_DEMO=true pnpm --filter api db:seed   # só em desenvolvimento

# Confirmar PostGIS e parar sem apagar o volume
docker compose --env-file .env -f infra/docker/docker-compose.yml exec -T postgres \
  sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "select postgis_full_version()"'
docker compose --env-file .env -f infra/docker/docker-compose.yml stop postgres redis
```

`stop` mantém o volume `postgres-data`; `down` remove os contentores mas o volume
só desaparece com `down -v`. O Postgres fica publicado em
`127.0.0.1:${POSTGRES_PORT}` (5432 por omissão no compose). A `DATABASE_URL` do
host tem de apontar para essa mesma porta (ex.: `55432` para `db:dev`/PGlite,
ou a porta publicada pelo Docker).

Variáveis da base: `POSTGRES_USER`, `POSTGRES_PASSWORD` e `POSTGRES_DB` criam o
cluster; `POSTGRES_PORT` publica-o no host; dentro da rede do compose o
`DATABASE_URL` é substituído por `postgres:5432`. Em desenvolvimento a base é o
Postgres embebido (`pnpm db:dev`, porta 55432) ou o contentor, com
`DEV_OTP=true` e `SEED_DEMO=true`; no piloto é o contentor PostGIS com volume
persistente, `DEV_OTP=false` e `SEED_DEMO=false` (`.env.pilot.example`).
O `.dockerignore` da raiz mantém `.env`, `node_modules` e artefactos locais fora
do contexto de build, para que segredos não entrem na imagem da API.

## Piloto

O ambiente de piloto tem template próprio (`.env.pilot.example`) e um runbook
completo em `docs/runbook-pilot.md`. Antes de arrancar:

```bash
cp .env.pilot.example .env
bash infra/scripts/pilot-preflight.sh .env
```

O preflight recusa `DEV_OTP` activo, `SEED_DEMO=true`, JWT fraco, falta de SMTP,
`SENTRY_DSN` vazio e armazenamento não-S3. O primeiro administrador é promovido
depois de se registar por OTP:

```bash
ADMIN_EMAIL=operacao@<dominio> pnpm --filter api admin:grant
```

O comando não cria contas e fica registado em `AuditLog` (`admin.granted`).
Nunca executar `SEED_DEMO=true` no piloto: criaria a conta `admin@ngalaboba.ao`,
o cliente e os cinco profissionais `*@exemplo.ao`. A lista completa está em
`docs/user-account.md`.

## Verificação

```bash
pnpm lint && pnpm typecheck && pnpm test
```

Os testes de integração da API usam PostgreSQL real. Sem `TEST_DATABASE_URL`
são ignorados; para os executar, apontar para uma base dedicada (o nome deve
conter `test`, porque o schema `public` é limpo):

```bash
TEST_DATABASE_URL='postgresql://kubika:kubika@localhost:5432/kubika_test' \
  pnpm --filter api test
```

O seed é aplicado automaticamente; não usar uma base com dados reais.

Documentação de execução: `docs/IMPLEMENTATION-LEDGER.md`.

## Backup e recuperação

`infra/scripts/db-backup.sh` gera um dump lógico com checksum, contagens de
verificação e retenção configurável; `infra/scripts/db-restore.sh` restaura para
uma base limpa e compara as contagens. Política, agendamento e procedimento de
incidente em `docs/runbook-backup.md`. Os dumps contêm dados pessoais e nunca
devem ser versionados.
