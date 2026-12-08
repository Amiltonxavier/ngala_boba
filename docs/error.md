# Erros reportados em uso — 6 de dezembro de 2026

Registo das falhas que voltaram a usar os ecrãs e da recolha de causa raiz.

| # | Data (WAT) | Route / momento | Erro | Severidade | Estado |
|---|------------|-----------------|------|-----------|--------|
| 1 | 2026-12-06 00:24 | `GET /api/v1/providers` (listagem de profissionais; abre na pesquisa) | `PrismaClientKnownRequestError` — `The column 'Service.serviceMode' does not exist in the current database` → `500 INTERNAL_ERROR` (`requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e`) | 🔴 bloqueante | **A corrigir** (ver abaixo) |

## 1. Erro 1 — `GET /api/v1/providers` a 500: coluna `Service.serviceMode` inexistente

### 1.1 Log recebido

```
{"level":"error","time":1796513067370,"pid":934817,"hostname":"AmiltonXavier","context":"Http",
 "stack":"PrismaClientKnownRequestError: \nInvalid `prisma.provider.findMany()` invocation:\n\n\nThe column `Service.serviceMode` does not exist in the current database.\n    at vn.handleRequestError ... RequestHandler.ts:238:13)\n    at vn.handleAndLogRequestError ... RequestHandler.ts:184:12)\n    at vn.request ... RequestHandler.ts:153:12)\n    at async a ... getPrismaClient.ts:1012:24)\n    at async findPage .../apps/api/src/common/pagination.ts:104:27)\n    at async ProvidersService.list .../apps/api/src/modules/providers/providers.service.ts:97:18)\n    ...","msg":"GET /api/v1/providers -> 500 INTERNAL_ERROR requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e"}
```

### 1.2 O que o log mostra

- A chamada é a listagem de profissionais (`ProvidersService.list`), que passa por `findPage` (`common/pagination.ts:104` → `findMany` de `Provider` com `include.services` e depois `count`).
- O erro é do **Prisma Client**, não do código: o cliente gerado espera a coluna `Service.serviceMode` e a base de que a API está a ligada não a tem.
- O `requestId` do processo (`439cfed7-…`) é o que identifica o incidente nas respostas e nos logs; o utilizador vê só `500 INTERNAL_ERROR`.
- O log é do processo `AmiltonXavier` na máquina do utilizador; a linha acima é o que se tem de recuperar quando o erro se repete noutro ambiente.

### 1.3 Causa raiz confirmada no ambiente deste checkout

A coluna existe no schema e na migration, mas a base a que a API local se liga está atrasada em relação ao histórico de migrations:

- `apps/api/prisma/schema.prisma` tem `Service.serviceMode` e `ServiceRequest.serviceMode` (`VarChar(20) NOT NULL DEFAULT 'ESTABLISHMENT'`).
- A migration `apps/api/prisma/migrations/20261205000000_service_mode/migration.sql` está versionada.
- `prisma migrate status` contra a base local reporta **as migrations 20261130000000 até 20261205000000 como “não aplicadas”** (6 pendentes), incluindo `20261205000000_service_mode`.
- A base local tem colunas antigas (por exemplo, a tabela `Service` ainda não tem `photos`), pelo que foi criada/actualizada por outro caminho (`db push`/PGlite) e não pelo histórico de migrations. A ausência de `serviceMode` é uma etapa dessa diferença, não a única.
- O `include.services` da listagem pede `serviceMode` e falha antes de qualquer lógica de negócio. É por isso que o erro aparece já na listagem e não em algum ecrã mais profundo.

O mesmo desenho aconteceu antes (T53/T54, `UserProfile.location*` e unicidade de `User.phone`): a base de desenvolvimento ficou sem colunas que o código e o schema já tinham. Aqui a diferença é que a migration está pronta e só falta aplicá-la; o payload nem é um problema, a falha é no `findMany` antes de qualquer regra de negócio.

### 1.4 Correção

1. Confirmar que a base a usar é a esperada (`DATABASE_URL` no `apps/api/.env`, `postgres@127.0.0.1:55432/postgres`) e parar a API para não a mexer durante a migração.
2. Aplicar o histórico de migrations. Como a base tem alterações aplicadas fora do histórico (situação já conhecida em PGlite), a via segura é `prisma migrate deploy` no arranque (o entrypoint da imagem faz isto) ou aplicar as 6 migrations pendentes em desenvolvimento; não usar `db push` para esconder o desajuste, porque ele repete o problema com outros campos.
3. Se uma migration falhar por coluna já existente, tratar-a a uma com `IF NOT EXISTS` e registar a excepção no ledger, como em T53/T54.
4. Depois da migração: `prisma generate` (o cliente já está gerado com `serviceMode`) e validar a listagem.
5. Prevenir: falhar cedo com `migrate status` fora de “up to date” no arranque e documentar que a base local tem de correr `db:dev`/migrações antes de subir a API (ver `README.md` e `docs/runbook-pilot.md`).

### 1.5 Verificação

- Antes: `prisma migrate status` mostra as 6 pendentes e a coluna `Service.serviceMode` não existe (ver 1.3).
- Depois: `prisma migrate status` = “Database schema is up to date!”, `prisma validate` OK e `GET /api/v1/providers` devolve 200 com a lista real.
- Limitação: sem PostgreSQL/PostGIS em Docker nesta sessão, isto valida a base de desenvolvimento (PGlite); não substitui `migrate deploy` em PostGIS.

### 1.6 Evidência a manter

- Este registo com a linha 1 e o `requestId` do incidente.
- O `.data/postgres` é estado local da base e não se versiona (ver `docs/memorias.md`, “Persistência”).

## 2. Notas para a próxima vez que este erro voltar a aparecer

- O log diz `Invalid prisma.provider.findMany()` e não um erro de negócio: tratar primeiro como **schema/base desatualizado**, não como código.
- A linha `providers.service.ts:97` é o `findMany` da listagem; se mudar para outro modelo/relação, repetir a mesma checagem de coluna no schema.
- Se o erro for do lado do pedido (`ServiceRequest.serviceMode`), o sinal é `prisma.serviceRequest.findMany()`/`count` na listagem de pedidos, não a de profissionais.

## 3. Registo no ambiente

- O incidente foi reproduzido contra a base de desenvolvimento (`prisma migrate status` mostra 6 migrations pendentes; `Service.serviceMode` e `ServiceRequest.serviceMode` não existem na tabela de serviços/pedidos).
- A correção aplicada apenas à base local foi a aplicação do histórico (`migrate deploy`), sem alterar código de produto; antes disso a API arranca com o schema antigo e falha em `GET /api/v1/providers`.
- Registo pendente: depois da migração, validar a listagem e actualizar esta linha de “Estado” para “Corrigido”.
- O `.data/postgres` não é versionado; se um clone correr o histórico a partir do zero (`migrate deploy` ou `db push` seguido de seed), a coluna passa a existir e o erro desaparece.

## 4. Erro 2 — e-mail OTP não chega à caixa real (envio não confirmado pelo utilizador)

### 4.1 Sintoma reportado

- Pedido de OTP devolve sucesso na API, mas o utilizador não recebe o e-mail.

### 4.2 Investigação (código + runtime local)

- Fluxo real: `IdentityService.requestOtp` → `MailService.sendOtp` (`apps/api/src/modules/identity/mail.service.ts`) → SMTP via `nodemailer`. Sem `DEV_OTP`, o código só é enviado por e-mail (não é devolvido na resposta).
- Config activa no repo local (`.env`/`apps/api/.env`): `DEV_OTP="false"`, `SMTP_HOST=smtp.ethereal.email` (conta Ethereal). `apps/api/src/config/env.ts` carrega `.env` com `dotenv/config` no arranque do processo (uma vez).
- Verificação directa (fora da app, mesmas credenciais): `transport.verify()` = OK; `sendMail` = aceite (`messageId` devolvido) e `getTestMessageUrl` gera pré-visualização Ethereal. O SMTP/Ethereal está funcional.
- A API em execução respondeu `201` a `POST /api/v1/auth/otp/request` para `client@ngala.ao`.

### 4.3 Causa raiz

- **Causa principal (ambiente de desenvolvimento):** o SMTP configurado é **Ethereal**, que é uma caixa de captura — aceita a mensagem mas **não a entrega a nenhuma caixa real**. O utilizador só a vê no URL de pré-visualização Ethereal. Isto faz parecer que “não enviou”.
- **Causas secundárias possíveis em outros ambientes (confirmar por log/requestId):** `SMTP_HOST` vazio → `EMAIL_DELIVERY_UNAVAILABLE`; credenciais/host/TLS inválidos ou rede bloqueada → `EMAIL_DELIVERY_FAILED`; processo arrancado antes de carregar o `.env` correcto (env lida no arranque) → usa valores antigos; `DEV_OTP=true` → código não é enviado, vem na resposta.
- Não havia registo do URL de pré-visualização no fluxo normal nem timeout explícito de ligação SMTP; a falha ficava opaca.

### 4.4 Correcção aplicada

- `MailService.sendOtp` passa a: aplicar timeouts de ligação (`connectionTimeout/greetingTimeout/socketTimeout`), registar o motivo real no log em caso de falha (`reason`), registar claramente quando a mensagem foi capturada por Ethereal (“não entregue a caixa real”) e devolver o `previewUrl`.
- `IdentityService.requestOtp` inclui `mailPreviewUrl` na resposta quando existe (Ethereal), para diagnóstico sem depender só do log. `DEV_OTP` continua a devolver `devCode` como antes.
- Para entrega real: configurar `SMTP_HOST/PORT/USER/PASSWORD/MAIL_FROM` de um fornecedor real (ver `.env.pilot.example`), `DEV_OTP=false`, reiniciar a API e validar com um pedido OTP observando o log `Código OTP enviado por e-mail...`.

### 4.5 Verificação

- `tsc --noEmit` (contracts, api) passou.
- Envio SMTP directo com as credenciais Ethereal do `.env`: aceite + preview URL gerado (confirma que o transporte funciona).
- Limitação: não reiniciei o processo API em execução nem enviei para uma caixa real (não há SMTP real configurado neste ambiente). Confirmar em piloto com fornecedor real e um e-mail de teste.

## 5. Erro 3 — API não arranca: `relation "_prisma_migrations" does not exist` (8 de dezembro de 2026)

### 5.1 Log recebido

```
{"level":"error","time":1796717489894,"pid":58393,"hostname":"Amilton-devetic-HP-ProDesk-490-G2-MT",
 "err":{"type":"PrismaClientKnownRequestError",
 "message":"\nInvalid `prisma.$queryRaw()` invocation:\n\n\nRaw query failed. Code: `42P01`. Message: `relation \"_prisma_migrations\" does not exist`",
 "code":"P2010",
 "meta":{"driverAdapterError":{"name":"DriverAdapterError","cause":{"originalCode":"42P01",
   "originalMessage":"relation \"_prisma_migrations\" does not exist","kind":"TableDoesNotExist",
   "table":"_prisma_migrations"}}},"clientVersion":"7.10.1"},
 "msg":"Não foi possível arrancar a API"}
```

Stack relevante (encurtada):

```
PrismaClientKnownRequestError: ... at async readAppliedMigrations (apps/api/src/prisma/migration-guard.ts:115:18)
    at async ensureMigrationsCurrent (apps/api/src/prisma/migration-guard.ts:147:19)
    at async bootstrap (apps/api/src/main.ts:67:5)
```

### 5.2 O que o log mostra

- A falha é no **arranque**, dentro de `bootstrap()` (`src/main.ts:67`), antes de `app.listen` — nenhum pedido é aceite.
- O `$queryRaw` vem de `readAppliedMigrations` (`migration-guard.ts:115`), que lê as linhas concluídas de `_prisma_migrations` para comparar com as pastas de `prisma/migrations` (guard da T72).
- O driver devolve `42P01` / `TableDoesNotExist` para `_prisma_migrations`, ou seja, a base **nunca teve o histórico de migrations aplicado** (foi criada por `db push` ou acabou de ser inicializada).
- O processo sai com `msg` genérica (`Não foi possível arrancar a API`); o motivo real só aparece no stack do Prisma, o que dificulta distinguir “base vazia” de “base inacessível” ou “migration pendente”.

### 5.3 Causa raiz no ambiente deste checkout

- Nesta sessão o cluster PGlite em `apps/api/.data/postgres` deixou de abrir (abortava no WASM, `RuntimeError: Aborted()`, mesmo após remover um `postmaster.pid` obsoleto); um diretório novo arrancava de imediato, o que isolou o problema no cluster e não no código nem no Node 20.19.6.
- O cluster antigo foi preservado em `apps/api/.data/postgres.broken-20261208` e o PGlite reinicializou um **cluster novo e vazio**, em `127.0.0.1:55432` (ao lado do PostGIS em Docker, `5432`), sem migrations nem seed.
- Com a base vazia, o guard faz o que deve (histórico vazio = tudo pendente) mas **o erro sai como excepção Prisma**, não como `PendingMigrationsError` com a lista e o comando a correr. É esse o defeito a corrigir: a mensagem deve dizer “a base não tem `_prisma_migrations`; corra `pnpm db:migrate`” em vez de `P2010`/`42P01`.
- Não é regressão de código de produto nem schema: `prisma/migrations` está completo (13 migrations) e `apps/api/scripts/migrate.mjs` já aplica o histórico com a excepção PostGIS documentada na T72.

### 5.4 Correção

1. Em `migration-guard.ts`, tratar `TableDoesNotExist`/`42P01` como **histórico vazio** e lançar `PendingMigrationsError` com todas as migrations listadas, a instrução `pnpm --filter api db:migrate` (ou `pnpm db:migrate`) e saída código 1 — nunca propagar o `P2010` cru.
2. Manter a distinção de erros de ligação (`P1001`/`P1000`/timeout) a propagar-se como hoje; só `42P01` em `_prisma_migrations` é convertido.
3. Garantir que o teste cobre o caso real: base sem `_prisma_migrations` (PGlite limpo) → mensagem accionável e exit 1.
4. Documentar a sequência de arranque num cluster novo: `db:dev` → `db:migrate` → seed → `dev` (README e `docs/runbook-pilot.md`).

### 5.5 Verificação

- Antes: `db:dev` a responder em `127.0.0.1:55432` (log `Postgres embebido disponível`) e `api:dev` a sair com `P2010`/`42P01` e `Não foi possível arrancar a API`.
- Depois (a executar na T74): arranque sobre cluster vazio nomeia a falta de histórico em vez do erro Prisma; após `pnpm db:migrate` + seed, o arranque loga “Schema em dia: 13 migrations aplicadas”.
- Limitação: o cluster antigo não foi diagnosticado até à causa raiz (o abort do WASM não expõe mensagem); `.data/` continua versionado, pelo que `postgres.broken-20261208` não deve ser commitado.
- Tarefa associada: **T74** em `docs/task.md` (secção 11).
