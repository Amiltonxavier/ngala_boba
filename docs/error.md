# Erros reportados em uso

Registo das falhas observadas em uso e da recolha de causa raiz. A ordem é cronológica (data WAT); cada erro segue o mesmo padrão de secções.

<<<<<<< HEAD
## Índice de erros

| # | Data (WAT) | Momento / rota | Erro | Severidade | Estado |
|---|------------|----------------|------|-----------|--------|
| 1 | 2026-12-06 00:24 | `GET /api/v1/providers` (listagem de profissionais) | `PrismaClientKnownRequestError` — coluna `Service.serviceMode` inexistente → 500 | 🔴 bloqueante | A corrigir |
| 2 | não registada | Envio de OTP por e-mail (registo/login) | OTP não chega à caixa real (SMTP Ethereal) | 🟡 médio | Diagnosticado / corrigido parcialmente |
| 3 | 2026-12-08 | Arranque da API (`bootstrap`) | `relation "_prisma_migrations" does not exist` (`P2010`/`42P01`) | 🔴 bloqueante | Diagnosticado (T74) |
| 4 | 2026-12-08 | `pnpm db:dev` (arranque do PGlite) | `RuntimeError: Aborted()` no WASM do PGlite (cluster `.data/postgres`) | 🔴 bloqueante | Diagnosticado (T74) |
| 5 | 2026-12-10 08:44 | Mobile (arranque / pedido à API) | Falha de `fetch` → "Não foi possível ligar ao servidor" | 🔴 bloqueante | Corrigido / diagnosticado (T78) |
| 6 | 2026-12-16 | `pnpm db:dev` (arranque do PGlite) | `EADDRINUSE: address already in use 127.0.0.1:5432` (porta ocupada pelo PostGIS em Docker) | 🔴 bloqueante | Diagnosticado (ambiente) |

---
=======
| # | Data (WAT) | Route / momento | Erro | Severidade | Estado |
|---|------------|-----------------|------|-----------|--------|
| 1 | 2026-12-06 00:24 | `GET /api/v1/providers` (listagem de profissionais; abre na pesquisa) | `PrismaClientKnownRequestError` — `The column 'Service.serviceMode' does not exist in the current database` → `500 INTERNAL_ERROR` (`requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e`) | 🔴 bloqueante | **A corrigir** (ver abaixo) |
| 4 | 2026-12-10 08:44 | Mobile (arranque/pedido à API) | `Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.` (falha de `fetch` no `httpClient`) | 🔴 bloqueante | **Corrigido/diagnosticado** (T78) |
| 5 | 2026-12-11 | Arranque da API (`pnpm --filter api dev`) | Guard de migrations: `A base de dados está atrasada: 7 migration(s) por aplicar` — a API não arranca | 🔴 bloqueante | **Corrigido** (T86) |
>>>>>>> 4c52bf19bf9fe957311a9970ed96b9c9ac93b55f

## 1. Erro 1 — `GET /api/v1/providers` a 500: coluna `Service.serviceMode` inexistente

### 1.1 Log recebido

```
{"level":"error","time":1796513067370,"pid":934817,"hostname":"AmiltonXavier","context":"Http",
 "stack":"PrismaClientKnownRequestError: \nInvalid `prisma.provider.findMany()` invocation:\n\nThe column `Service.serviceMode` does not exist in the current database.\n    at vn.handleRequestError ... RequestHandler.ts:238:13)\n    at vn.handleAndLogRequestError ... RequestHandler.ts:184:12)\n    at vn.request ... RequestHandler.ts:153:12)\n    at async a ... getPrismaClient.ts:1012:24)\n    at async findPage .../apps/api/src/common/pagination.ts:104:27)\n    at async ProvidersService.list .../apps/api/src/modules/providers/providers.service.ts:97:18)\n    ...","msg":"GET /api/v1/providers -> 500 INTERNAL_ERROR requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e"}
```

### 1.2 O que o log mostra

- A chamada é a listagem de profissionais (`ProvidersService.list`), que passa por `findPage` (`common/pagination.ts:104` → `findMany` de `Provider` com `include.services` e depois `count`).
- O erro é do Prisma Client, não do código: o cliente gerado espera a coluna `Service.serviceMode` e a base a que a API está ligada não a tem.
- O `requestId` (`439cfed7-…`) identifica o incidente nas respostas e nos logs; o utilizador vê só `500 INTERNAL_ERROR`.
- O log é do processo `AmiltonXavier` na máquina do utilizador.

### 1.3 Causa raiz

A coluna existe no schema e na migration, mas a base local está atrasada em relação ao histórico de migrations:

- `apps/api/prisma/schema.prisma` tem `Service.serviceMode` e `ServiceRequest.serviceMode` (`VarChar(20) NOT NULL DEFAULT 'ESTABLISHMENT'`).
- A migration `apps/api/prisma/migrations/20261205000000_service_mode/migration.sql` está versionada.
- `prisma migrate status` contra a base local reporta as migrations `20261130000000` até `20261205000000` como "não aplicadas" (6 pendentes), incluindo `20261205000000_service_mode`.
- A base local tem colunas antigas (por exemplo, a tabela `Service` ainda não tem `photos`), pelo que foi criada/actualizada por outro caminho (`db push`/PGlite) e não pelo histórico de migrations.
- O `include.services` da listagem pede `serviceMode` e falha antes de qualquer lógica de negócio.

O mesmo desenho aconteceu antes (T53/T54, `UserProfile.location*` e unicidade de `User.phone`): a base de desenvolvimento ficou sem colunas que o código e o schema já tinham.

### 1.4 Correção

1. Confirmar a base a usar (`DATABASE_URL` no `apps/api/.env`, `postgres@127.0.0.1:55432/postgres`) e parar a API antes de migrar.
2. Aplicar o histórico de migrations (`prisma migrate deploy` no arranque, ou aplicar as 6 pendentes em desenvolvimento); não usar `db push` para esconder o desajuste.
3. Se uma migration falhar por coluna já existente, tratá-la com `IF NOT EXISTS` e registar a excepção no ledger (como em T53/T54).
4. Depois da migração: `prisma generate` e validar a listagem.
5. Prevenir: falhar cedo com `migrate status` fora de "up to date" no arranque e documentar que a base local tem de correr `db:dev`/migrações antes de subir a API.

### 1.5 Verificação

- Antes: `prisma migrate status` mostra 6 pendentes e a coluna `Service.serviceMode` não existe.
- Depois: `prisma migrate status` = "Database schema is up to date!", `prisma validate` OK e `GET /api/v1/providers` devolve 200.
- Limitação: sem PostgreSQL/PostGIS em Docker nesta sessão, isto valida a base de desenvolvimento (PGlite); não substitui `migrate deploy` em PostGIS.

### 1.6 Evidência a manter

- Este registo com a linha 1 e o `requestId` do incidente.
- O `.data/postgres` é estado local da base e não se versiona (ver `docs/memorias.md`, "Persistência").

### 1.7 Notas

- O log diz `Invalid prisma.provider.findMany()` e não um erro de negócio: tratar primeiro como schema/base desatualizado, não como código.
- A linha `providers.service.ts:97` é o `findMany` da listagem; se mudar para outro modelo/relação, repetir a checagem de coluna no schema.
- Se o erro for do lado do pedido (`ServiceRequest.serviceMode`), o sinal é `prisma.serviceRequest.findMany()`/`count` na listagem de pedidos.

---

## 2. Erro 2 — e-mail OTP não chega à caixa real (envio não confirmado pelo utilizador)

### 2.1 Sintoma reportado

- Pedido de OTP devolve sucesso na API, mas o utilizador não recebe o e-mail.

### 2.2 Investigação (código + runtime local)

- Fluxo real: `IdentityService.requestOtp` → `MailService.sendOtp` (`apps/api/src/modules/identity/mail.service.ts`) → SMTP via `nodemailer`. Sem `DEV_OTP`, o código só é enviado por e-mail (não é devolvido na resposta).
- Config activa no repo local: `DEV_OTP="false"`, `SMTP_HOST=smtp.ethereal.email` (conta Ethereal). `apps/api/src/config/env.ts` carrega `.env` com `dotenv/config` no arranque do processo (uma vez).
- Verificação directa (fora da app, mesmas credenciais): `transport.verify()` = OK; `sendMail` = aceite (`messageId` devolvido) e `getTestMessageUrl` gera pré-visualização Ethereal. O SMTP/Ethereal está funcional.
- A API em execução respondeu `201` a `POST /api/v1/auth/otp/request` para `client@ngala.ao`.

### 2.3 Causa raiz

- Causa principal (ambiente de desenvolvimento): o SMTP configurado é Ethereal, que é uma caixa de captura — aceita a mensagem mas não a entrega a nenhuma caixa real. O utilizador só a vê no URL de pré-visualização Ethereal.
- Causas secundárias possíveis em outros ambientes (confirmar por log/requestId): `SMTP_HOST` vazio → `EMAIL_DELIVERY_UNAVAILABLE`; credenciais/host/TLS inválidos ou rede bloqueada → `EMAIL_DELIVERY_FAILED`; processo arrancado antes de carregar o `.env` correcto → usa valores antigos; `DEV_OTP=true` → código não é enviado, vem na resposta.
- Não havia registo do URL de pré-visualização no fluxo normal nem timeout explícito de ligação SMTP; a falha ficava opaca.

### 2.4 Correção aplicada

- `MailService.sendOtp` passa a: aplicar timeouts de ligação (`connectionTimeout/greetingTimeout/socketTimeout`), registar o motivo real no log em caso de falha (`reason`), registar claramente quando a mensagem foi capturada por Ethereal ("não entregue a caixa real") e devolver o `previewUrl`.
- `IdentityService.requestOtp` inclui `mailPreviewUrl` na resposta quando existe (Ethereal), para diagnóstico sem depender só do log. `DEV_OTP` continua a devolver `devCode` como antes.
- Para entrega real: configurar `SMTP_HOST/PORT/USER/PASSWORD/MAIL_FROM` de um fornecedor real (ver `.env.pilot.example`), `DEV_OTP=false`, reiniciar a API e validar com um pedido OTP observando o log `Código OTP enviado por e-mail...`.

### 2.5 Verificação

- `tsc --noEmit` (contracts, api) passou.
- Envio SMTP directo com as credenciais Ethereal do `.env`: aceite + preview URL gerado (confirma que o transporte funciona).
- Limitação: não reiniciei o processo API em execução nem enviei para uma caixa real (não há SMTP real configurado neste ambiente). Confirmar em piloto com fornecedor real e um e-mail de teste.

---

## 3. Erro 3 — API não arranca: `relation "_prisma_migrations" does not exist` (8 de dezembro de 2026)

### 3.1 Log recebido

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

### 3.2 O que o log mostra

- A falha é no arranque, dentro de `bootstrap()` (`src/main.ts:67`), antes de `app.listen` — nenhum pedido é aceite.
- O `$queryRaw` vem de `readAppliedMigrations` (`migration-guard.ts:115`), que lê as linhas concluídas de `_prisma_migrations` para comparar com as pastas de `prisma/migrations` (guard da T72).
- O driver devolve `42P01` / `TableDoesNotExist` para `_prisma_migrations`, ou seja, a base nunca teve o histórico de migrations aplicado (foi criada por `db push` ou acabou de ser inicializada).
- O processo sai com `msg` genérica (`Não foi possível arrancar a API`); o motivo real só aparece no stack do Prisma.

### 3.3 Causa raiz

- Nesta sessão o cluster PGlite em `apps/api/.data/postgres` deixou de abrir (abortava no WASM, `RuntimeError: Aborted()`, mesmo após remover um `postmaster.pid` obsoleto); um diretório novo arrancava de imediato, o que isolou o problema no cluster e não no código nem no Node 20.19.6.
- O cluster antigo foi preservado em `apps/api/.data/postgres.broken-20261208` e o PGlite reinicializou um cluster novo e vazio, em `127.0.0.1:55432`, sem migrations nem seed.
- Com a base vazia, o guard faz o que deve (histórico vazio = tudo pendente) mas o erro sai como excepção Prisma, não como `PendingMigrationsError` com a lista e o comando a correr.
- Não é regressão de código de produto nem schema: `prisma/migrations` está completo (13 migrations) e `apps/api/scripts/migrate.mjs` já aplica o histórico com a excepção PostGIS documentada na T72.

### 3.4 Correção

1. Em `migration-guard.ts`, tratar `TableDoesNotExist`/`42P01` como histórico vazio e lançar `PendingMigrationsError` com todas as migrations listadas, a instrução `pnpm --filter api db:migrate` (ou `pnpm db:migrate`) e saída código 1 — nunca propagar o `P2010` cru.
2. Manter a distinção de erros de ligação (`P1001`/`P1000`/timeout) a propagarem-se como hoje; só `42P01` em `_prisma_migrations` é convertido.
3. Garantir que o teste cobre o caso real: base sem `_prisma_migrations` (PGlite limpo) → mensagem accionável e exit 1.
4. Documentar a sequência de arranque num cluster novo: `db:dev` → `db:migrate` → seed → `dev` (README e `docs/runbook-pilot.md`).

### 3.5 Verificação

- Antes: `db:dev` a responder em `127.0.0.1:55432` e `api:dev` a sair com `P2010`/`42P01` e `Não foi possível arrancar a API`.
- Depois (T74): arranque sobre cluster vazio nomeia a falta de histórico em vez do erro Prisma; após `pnpm db:migrate` + seed, o arranque loga "Schema em dia: 13 migrations aplicadas".
- Limitação: o cluster antigo não foi diagnosticado até à causa raiz (o abort do WASM não expõe mensagem); `.data/` continua versionado, pelo que `postgres.broken-20261208` não deve ser commitado.
- Tarefa associada: T74 em `docs/task.md` (secção 11).

### 3.6 Evidência a manter

- Log com `P2010`/`42P01` e stack `migration-guard.ts:115/147`, `main.ts:67`.
- Cluster preservado em `apps/api/.data/postgres.broken-20261208` (não versionar).

---

## 4. Erro 4 — `pnpm db:dev` falha: PGlite `RuntimeError: Aborted()` (WASM)

### 4.1 Log recebido

Comando executado: `pnpm db:dev` (raiz do repo) → `pnpm --filter api db:dev` → `node scripts/dev-db.mjs`.

```
WARN  Unsupported engine: wanted: {"node":">=26.13.1 <27"} (current: {"node":"v20.19.6","pnpm":"9.12.3"})

> api@0.1.0 db:dev .../apps/api
> node scripts/dev-db.mjs

ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  api@0.1.0 db:dev: `node scripts/dev-db.mjs`
Exit status 1

... (saída minificada do @electric-sql/pglite) ...
RuntimeError: Aborted().
    at abort (file:///.../pglite/dist/chunk-CTPU3OXM.js:1:75490)
    at __abort_js (file:///.../pglite/dist/chunk-CTPU3OXM.js:2:73947)
    at wasm://wasm/022c915e:wasm-function[13347]:0x6226b4
    ...
    at Object.callMain (file:///.../pglite/dist/chunk-CTPU3OXM.js:3:195796)

Node.js v20.19.6
```

### 4.2 O que o log mostra

- O processo `node scripts/dev-db.mjs` aborta dentro do WASM do PGlite ao tentar criar/abrir o cluster em `apps/api/.data/postgres` (`PGlite.create(".data/postgres")`).
- O erro não é de ligação de rede nem de migração: é um abort do runtime WebAssembly (`RuntimeError: Aborted()`), que derruba o processo antes de `Postgres embebido disponível em 127.0.0.1:5432`.
- Aviso de engine (Node 20.19.6 vs. exigido >=26.13.1) aparece, mas o abort do WASM ocorre independentemente; o cluster em `.data/postgres` é o suspeito (já documentado em Erro 3).

### 4.3 Causa raiz

- Cluster PGlite em `apps/api/.data/postgres` corrompido/inutilizável: aborta no WASM ao abrir (mesmo cenário do Erro 3, secção 3.3). Um diretório novo arranca de imediato, o que isola o problema no cluster e não no código.
- Relacionado com Erro 3: a falha do `db:dev` é a causa de fundo que impede a base de desenvolvimento de subir, levando depois ao `P2010`/`42P01` no arranque da API.

### 4.4 Correção

1. Preservar o cluster actual em `apps/api/.data/postgres.broken-<data>` (não versionar).
2. Reinicializar um cluster novo: remover/renomear `.data/postgres` e voltar a correr `pnpm db:dev`.
3. Depois: `pnpm db:migrate` (aplicar histórico) e `pnpm db:seed`.
4. Não commitar `.data/` (estado local).

### 4.5 Verificação

- A executar na T74: confirmar que um cluster novo arranca com `Postgres embebido disponível em 127.0.0.1:5432` e que `pnpm db:migrate` aplica as 13 migrations.
- Limitação: neste ambiente o `pnpm db:dev` falhou com o abort acima; a validação de cluster novo fica pendente (renomear `.data/postgres` e repetir).

### 4.6 Evidência a manter

- Log acima com `RuntimeError: Aborted()` e `Node.js v20.19.6`.
- Cluster preservado em `apps/api/.data/postgres.broken-20261208` (não versionar).

---

## 5. Erro 5 — Mobile não consegue ligar ao servidor (EXPO_PUBLIC_API_URL / rede)

### 5.1 Log / sintoma

- **Data (WAT):** 2026-12-10 08:44
- **Momento:** arranque/pedido à API a partir da app mobile.
- **Erro (UI):** `Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.`
- **Severidade:** 🔴 bloqueante
- **Estado:** Corrigido / diagnosticado (T78)

### 5.2 Origem no código

- Mensagem emitida por `apps/mobile/src/core/network/httpClient.ts` no `catch` do `fetch`: quando o erro não é timeout (`AbortError`) e não é o caso de loopback em dispositivo nativo, cai na mensagem genérica de rede/host.
- O URL base é resolvido por `apps/mobile/src/core/config/environment.ts` + `apps/mobile/src/core/config/apiUrl.ts` a partir de `EXPO_PUBLIC_API_URL` (ou `extra.apiUrl`); em dev sem valor usa `http://localhost:3000/api/v1`.
- Configuração local observada: `apps/mobile/.env` define `EXPO_PUBLIC_API_URL="http://10.251.1.169:3000/api/v1"`; `apps/mobile/.env.example` usa `http://localhost:3000/api/v1`.

### 5.3 Hipóteses (a confirmar)

1. API não está a correr ou não está a escutar na interface/porta acessível ao dispositivo (`:3000`).
2. `10.251.1.169` já não é o IP LAN correcto da máquina que corre a API.
3. Dispositivo/emulador e máquina não estão na mesma rede, ou firewall bloqueia a porta 3000.
4. Alvo errado para o ambiente: dispositivo físico precisa do IP LAN; emulador Android normalmente precisa de `10.0.2.2`; simulador iOS/web pode usar `localhost`.
5. `EXPO_PUBLIC_API_URL` foi embebido com valor antigo no arranque do Expo (variável é inlined; pode exigir reinício com cache limpo).

### 5.4 Diagnóstico mínimo

- Confirmar que a API responde localmente: `curl -sS http://localhost:3000/healthz` (ou porta configurada).
- Confirmar que responde no IP configurado: `curl -sS http://10.251.1.169:3000/healthz`.
- Confirmar o IP LAN actual (`ip addr` / `hostname -I`) e comparar com `apps/mobile/.env`.
- Confirmar que o Expo/mobile foi reiniciado após alteração de `.env`.
- Se for emulador Android, testar com `http://10.0.2.2:3000/api/v1`; se for dispositivo físico, usar IP LAN acessível.

### 5.5 Diagnóstico executado (10 de dezembro de 2026, WAT)

- `hostname -I` / `ip -4 addr show`: IP LAN actual `10.251.1.169` (interface `enp2s0`) — coincide com o valor em `apps/mobile/.env`.
- `ss -ltnp` (antes do arranque): nenhum processo a escutar em `:3000`. Portas relevantes: 5432 (Postgres/docker), 55432 (PGlite local, após `db:dev`), 6379, 8080/8081.
- `curl http://localhost:3000/healthz` e `curl http://10.251.1.169:3000/healthz`: falha de conexão (`Couldn't connect to server`) — API inacessível no host.
- `apps/mobile/.env` = `http://10.251.1.169:3000/api/v1` (IP correcto). `apps/mobile/.env.example` = `http://localhost:3000/api/v1`.
- `apps/api/.env` define `PORT=3000` e `DATABASE_URL` para `127.0.0.1:55432/postgres`.

Causa raiz (confirmada): a API (e a BD embebida de dev) não estavam a correr no momento do erro reportado. O `EXPO_PUBLIC_API_URL` já apontava para o IP LAN correcto; o problema foi de disponibilidade do serviço.

### 5.6 Verificação / correcção aplicada

- Arranque efectuado: `pnpm db:dev` (PGlite em `127.0.0.1:55432`) e `pnpm --filter api dev` (Nest em `0.0.0.0:3000`).
- Após arranque: `ss` mostra listener em `0.0.0.0:3000` (node). `curl http://localhost:3000/api/v1/categories` → 200 com JSON. `curl http://10.251.1.169:3000/api/v1/categories` → 200 com o mesmo payload.
- Nota: `/healthz` não existe como rota (devolve 404 HTML "Cannot GET /healthz"); o endpoint real de verificação é `/api/v1/*` (ex.: `/api/v1/categories`).
- Sem alteração de código de produto/contratos. Mensagem de erro no mobile mantida (accionável). Documentação reforçada em `apps/mobile/.env.example` e `README.md`.
- Limitação: não foi reproduzido no dispositivo físico do utilizador nesta sessão; firewall/rede do dispositivo não verificados.

### 5.7 Log recebido (P2010 — base de dados inacessível em dev)

```
{"level":"error","time":1796890197425,"pid":49133,"hostname":"Amilton-devetic-HP-ProDesk-490-G2-MT","database":"127.0.0.1:55432","code":"P2010","reason":"\nInvalid `prisma.$queryRaw()` invocation:\n\n\nRaw query failed. Code: `N/A`. Message: `Can't reach database server at 127.0.0.1:55432`","msg":"Não foi possível ligar à base de dados em 127.0.0.1:55432.\nA API só arranca quando a base de dados está acessível.\nConfirme se o PostgreSQL está activo e se DATABASE_URL aponta para o host/porta correctos."}
```

- Contexto: arranque da API em desenvolvimento (PGlite em `127.0.0.1:55432`), antes de `db:dev` ter sido iniciado.
- Causa raiz: base de dados de desenvolvimento inactiva (serviço `db:dev` não arrancado), não erro de configuração do cliente mobile nem de `DATABASE_URL`.
- Resolução: iniciar `pnpm db:dev` (PGlite) e só depois `pnpm --filter api dev`; confirmar com `curl` a `http://localhost:3000/api/v1/categories` (200). Ver secções 5.5 e 5.6.
- Tarefa associada: T78. Sem alteração de código de produto.

---

## 6. Erro 6 — `pnpm db:dev` falha: `EADDRINUSE` em `127.0.0.1:5432`

### 6.1 Log recebido

Comando executado: `pnpm db:dev` (raiz do repo) → `pnpm --filter api db:dev` → `node scripts/dev-db.mjs`.

```
> ngala-boba@0.1.0 db:dev /home/dev-etic/Desktop/ngala_boba
> pnpm --filter api db:dev

> api@0.1.0 db:dev /home/dev-etic/Desktop/ngala_boba/apps/api
> node scripts/dev-db.mjs

node:net:2391
    const ex = new UVExceptionWithHostPort(err, 'listen', address, port);
               ^

Error: listen EADDRINUSE: address already in use 127.0.0.1:5432
    at Server.setupListenHandle [as _listen2] (node:net:2391:16)
    at listenInCluster (node:net:2505:12)
    at node:net:2734:7
    at process.processTicksAndRejections (node:internal/process/task_queues:90:21) {
  code: 'EADDRINUSE',
  errno: -98,
  syscall: 'listen',
  address: '127.0.0.1',
  port: 5432
}

Node.js v26.15.0
ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  api@0.1.0 db:dev: `node scripts/dev-db.mjs`
Exit status 1
```

Contentores em execução no host:

```
3374f11cebc5  postgis/postgis:19-3.7  ...  Up (healthy)  5432/tcp, 0.0.0.0:5432->55432/tcp, [::]:5432->55432/tcp  ngala-boba-postgres-1
096e0d6b0834  redis:8-alpine          ...  Up (healthy)  0.0.0.0:6379->6379/tcp  ngala-boba-redis-1
```

### 6.2 O que o log mostra

- O `dev-db.mjs` tenta abrir o servidor PGlite em `127.0.0.1:5432` (porta por defeito `Number(process.env.DB_PORT ?? 5432)`), mas essa porta já está ocupada pelo contentor PostGIS (`ngala-boba-postgres-1`), que publica `0.0.0.0:5432`.
- O Node 26.15.0 falha com `EADDRINUSE` antes de criar o cluster; o processo sai com `ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL`.
- Não é o mesmo abort WASM do Erro 4: aqui a falha é de ligação/porta (sistema), não do cluster `.data/postgres`.

### 6.3 Causa raiz

- Conflito de portas no host: o PGlite de desenvolvimento e o PostGIS em Docker tentam usar a mesma porta `5432`.
- O script `dev-db.mjs` usa `5432` por defeito e não detecta a ocupação; o `.env`/`DB_PORT` não está a apontar para uma porta livre (ex.: `55432`).

### 6.4 Correção

1. Se se quiser usar o PostGIS em Docker, não correr `pnpm db:dev` (PGlite); apontar `DATABASE_URL` para `127.0.0.1:5432` (ou a porta publicada) e correr `pnpm db:migrate`/`pnpm db:seed` contra essa base.
2. Se se quiser usar o PGlite em desenvolvimento, libertar a porta `5432` (parar o contentor PostGIS) ou definir `DB_PORT=55432` (ou outra porta livre) antes de `pnpm db:dev`, e ajustar `DATABASE_URL` em conformidade.
3. Garantir que o `.env` documenta a porta escolhida por ambiente, para evitar o conflito silencioso.

### 6.5 Verificação

- Após escolher um dos caminhos acima, confirmar com `ss -ltnp | grep :5432`/`:55432` que a porta está livre/ocupada pelo serviço esperado e que `pnpm db:dev` (ou a API contra o PostGIS) arranca sem `EADDRINUSE`.
- Limitação: não alterei código nem parei contentores nesta sessão; a resolução fica a cargo do ambiente.

### 6.6 Evidência a manter

- Log acima com `EADDRINUSE` em `127.0.0.1:5432` e `Node.js v26.15.0`.
- Saída do `docker ps` com `ngala-boba-postgres-1` a publicar `0.0.0.0:5432`.

---

## Notas gerais

- O `.data/postgres` é estado local da base e não se versiona.
- Em caso de dúvida sobre inclusão de ficheiros, não adicionar automaticamente ao staging.
- **Contexto:** arranque da API em desenvolvimento (PGlite em `127.0.0.1:55432`), antes de `db:dev` ter sido iniciado — a API abortou porque não conseguia alcançar a base de dados.
- **Causa raiz:** base de dados de desenvolvimento inactiva (serviço `db:dev` não arrancado), não erro de configuração do cliente mobile nem de `DATABASE_URL`.
- **Resolução:** iniciar `pnpm db:dev` (PGlite) e só depois `pnpm --filter api dev`; confirmar com `curl` a `http://localhost:3000/api/v1/categories` (200). Ver secções 6.5 e 6.6.
- **Tarefa associada:** T78 (diagnóstico e documentação). Sem alteração de código de produto.

## 7. Erro 5 — API não arranca: base de dados atrasada em 7 migrations (11 de dezembro de 2026)

### 7.1 Log recebido

```
api:dev: {"level":"error","time":1797023403665,"pid":11026,"hostname":"AmiltonXavier","pending":["20261130000000_user_phone_unique","20261130010000_share_links","20261130020000_request_images","20261201000000_profile_location_consent","20261204000000_service_photos","20261205000000_service_mode","20261210000000_travel_pricing"],"msg":"A base de dados está atrasada: 7 migration(s) por aplicar.\n  - 20261130000000_user_phone_unique\n  - 20261130010000_share_links\n  - 20261130020000_request_images\n  - 20261201000000_profile_location_consent\n  - 20261204000000_service_photos\n  - 20261205000000_service_mode\n  - 20261210000000_travel_pricing\n\nA API não arranca com o schema desactualizado, porque o Prisma só falha\nno primeiro pedido que usa a coluna em falta.\nAplica-as com `pnpm --filter api db:migrate` e confirma com\n`pnpm --filter api db:status`.\nPara arrancar sem esta verificação (testes/ferramentas que criam a base\npor outro caminho), define SKIP_MIGRATION_CHECK=1."}
```

### 7.2 O que o log mostra

- O processo da API aborta no **arranque**, antes de aceitar pedidos: o guard de migrations (`src/prisma/migration-guard.ts`, introduzido na T72) comparou o histórico `_prisma_migrations` da base com `apps/api/prisma/migrations` e encontrou **7 migrations por aplicar**.
- Não há stack de Prisma nem `requestId`: a falha é anterior ao primeiro pedido e é intencional. O objectivo do guard é precisamente transformar o antigo `500` tardio (`The column ... does not exist`) num erro accionável à saída.
- As pendentes incluem `20261205000000_service_mode` (o mesmo tipo de avaria da T71) e a mais recente `20261210000000_travel_pricing` (preço dinâmico por distância).
- `pid`/`hostname` identificam o processo (`11026` em `AmiltonXavier`); o `time` é epoch em milissegundos.

### 7.3 Causa raiz provável

A base a que a API se liga (`DATABASE_URL` de `apps/api/.env`, `postgres@127.0.0.1:55432/postgres`) está **atrasada face ao histórico de migrations** — as migrations foram criadas/versionadas, mas não aplicadas nessa base. É o cenário que a T72 passou a bloquear de forma explícita; não é um defeito de código nem de schema.

Hipóteses a confirmar na execução:

1. Base de desenvolvimento recriada/limpa (data dir PGlite novo) sem correr `db:migrate` nem reconciliar o histórico — ver T71/T74.
2. Migrations novas (`travel_pricing` e afins) commitadas depois de a base local ter sido migrada pela última vez.
3. Base criada por `db push`/outro caminho, sem `_prisma_migrations` — nesse caso o guard conta todas como pendentes e é preciso reconciliar o histórico, não forçar `db push`.

### 7.4 Correção

1. Garantir a base a correr: `pnpm db:dev` (PGlite em `127.0.0.1:55432`) — o script só abre o socket, não migra.
2. Aplicar o histórico: `pnpm --filter api db:migrate` (`prisma migrate deploy`). **Não** usar `db push` para alinhar.
3. Confirmar: `pnpm --filter api db:status` → “Database schema is up to date!”.
4. Se uma migration falhar porque o objecto já existe (coluna/tabela/índice criados por `db push`), tratar caso a caso: se o efeito já está presente e verificado no catálogo (`information_schema`/`pg_indexes`), reconciliar com `prisma migrate resolve --applied <migration>`; se estiver parcial, tornar o SQL idempotente (`IF NOT EXISTS`) sem perder dados e confirmar que corre de zero numa base limpa. Registar a decisão no `docs/IMPLEMENTATION-LEDGER.md` e aqui, como em T53/T54/T71.
5. Se `20261130000000_user_phone_unique` falhar por telefones duplicados, corrigir os dados antes de aplicar — nunca remover nem ignorar a restrição.
6. Arrancar a API (`pnpm --filter api dev`) e validar a listagem e os ecrãs que dependem de `serviceMode`/`travel_pricing`.

`SKIP_MIGRATION_CHECK=1` existe para testes/ferramentas que criam a base por outro caminho, **não** para esconder uma base atrasada em desenvolvimento.

### 7.5 Verificação

- Antes: o log lista 7 pendentes e a API não abre o socket.
- Depois: `pnpm --filter api db:status` = “Database schema is up to date!”; a API arranca e `GET /api/v1/providers` devolve 200 com `serviceMode`; `GET /api/v1/categories` responde 200.
- `pnpm --filter api typecheck` e `pnpm --filter api test` passam.

### 7.6 Tarefa associada

- **T86** em `docs/task.md` — aplicar as 7 migrations pendentes, confirmar `db:status` e validar a API. Sem alteração de código de produto (o guard T72 já funciona como previsto).

### 7.7 Execução da T86 (11 de dezembro de 2026)

**Resultado:** corrigido — `Database schema is up to date!` e a API arranca normalmente.

- **Estado da base (`db:status`):** 6 migrations pendentes (`share_links`, `request_images`, `profile_location_consent`, `service_photos`, `service_mode`, `travel_pricing`) e 1 falhada (`user_phone_unique`).
- **Causa real:** *drift* entre a base e o histórico — parte dos objectos das migrations já existia (criada por `db push`), parte faltava. Não bastava correr `db:migrate`: as migrations colidiriam com objectos existentes.
- **Reconciliação (sem `db push`, sem alterar ficheiros de migration):**
  - `share_links`, `request_images`, `service_photos`: efeito já completo (tabelas/índices/FKs/colunas verificados no catálogo) → `prisma migrate resolve --applied`.
  - `profile_location_consent`: colunas presentes; aplicado o `UPDATE` de dados que a migration faria (`locationConsentAt`/`locationSource='manual'` para perfis com cidade/bairro) → `resolve --applied`. 118 perfis ficaram com consentimento.
  - `service_mode`: `Service.serviceMode` e `ServiceRequest.serviceMode` em falta → `ADD COLUMN IF NOT EXISTS` e `resolve --applied`.
  - `travel_pricing`: colunas de `Service`/`Booking` e tabelas `ProviderTravelConfig`, `ProviderTravelTier`, `ServicePriceHistory` em falta → DDL idempotente e `resolve --applied`.
  - `user_phone_unique`: falhou por `42P07` (`User_phone_key` já existia); índice único verificado → `resolve --applied`.
- **Verificação:** `pnpm --filter api db:status` = “Database schema is up to date!” (14 migrations); `prisma validate`/`generate` OK; API arrancou com o log `Schema em dia: 14 migrations aplicadas.`; `GET /api/v1/categories` e `GET /api/v1/providers` → **200**; `pnpm --filter api typecheck` limpo; `pnpm --filter api test` → **253 passed, 15 skipped**.
- **Limitação:** apenas a base de desenvolvimento (PGlite) foi validada; não foi executado `migrate deploy` num PostgreSQL/PostGIS real nem o entrypoint Docker.
