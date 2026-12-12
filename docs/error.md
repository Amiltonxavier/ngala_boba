# Erros reportados em uso — 6 de dezembro de 2026

Registo das falhas que voltaram a usar os ecrãs e da recolha de causa raiz.

| # | Data (WAT) | Route / momento | Erro | Severidade | Estado |
|---|------------|-----------------|------|-----------|--------|
| 1 | 2026-12-06 00:24 | `GET /api/v1/providers` (listagem de profissionais; abre na pesquisa) | `PrismaClientKnownRequestError` — `The column 'Service.serviceMode' does not exist in the current database` → `500 INTERNAL_ERROR` (`requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e`) | 🔴 bloqueante | **A corrigir** (ver abaixo) |
| 4 | 2026-12-10 08:44 | Mobile (arranque/pedido à API) | `Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.` (falha de `fetch` no `httpClient`) | 🔴 bloqueante | **Corrigido/diagnosticado** (T78) |
| 5 | 2026-12-11 | Arranque da API (`pnpm --filter api dev`) | Guard de migrations: `A base de dados está atrasada: 7 migration(s) por aplicar` — a API não arranca | 🔴 bloqueante | **Corrigido** (T86) |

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

## 6. Erro 4 — Mobile não consegue ligar ao servidor (EXPO_PUBLIC_API_URL / rede)

- **Data (WAT):** 2026-12-10 08:44
- **Momento:** arranque/pedido à API a partir da app mobile (momento exacto não especificado pelo utilizador).
- **Erro (UI):** `Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.`
- **Severidade:** 🔴 bloqueante (impede uso da app contra a API)
- **Estado:** **Corrigido/diagnosticado** (T78) — causa raiz confirmada: API/base de dados não estavam a correr; a configuração de `EXPO_PUBLIC_API_URL` (IP LAN 10.251.1.169) já estava correcta. Ver secção 6.5.

### 6.1 Origem no código

- Mensagem emitida por `apps/mobile/src/core/network/httpClient.ts` no `catch` do `fetch`: quando o erro não é timeout (`AbortError`) e não é o caso de loopback em dispositivo nativo, cai na mensagem genérica de rede/host.
- O URL base é resolvido por `apps/mobile/src/core/config/environment.ts` + `apps/mobile/src/core/config/apiUrl.ts` a partir de `EXPO_PUBLIC_API_URL` (ou `extra.apiUrl`); em dev sem valor usa `http://localhost:3000/api/v1`.
- Configuração local observada neste checkout: `apps/mobile/.env` define `EXPO_PUBLIC_API_URL="http://10.251.1.169:3000/api/v1"`; `apps/mobile/.env.example` usa `http://localhost:3000/api/v1`.

### 6.2 Hipóteses (a confirmar — não é causa raiz fechada)

1. API não está a correr ou não está a escutar na interface/porta acessível ao dispositivo (`:3000`).
2. `10.251.1.169` já não é o IP LAN correcto da máquina que corre a API, ou a máquina mudou de rede.
3. Dispositivo/emulador e máquina não estão na mesma rede, ou firewall bloqueia a porta 3000.
4. Alvo errado para o ambiente: dispositivo físico precisa do IP LAN; emulador Android normalmente precisa de `10.0.2.2`; simulador iOS/web pode usar `localhost`.
5. `EXPO_PUBLIC_API_URL` foi embebido com valor antigo no arranque do Expo (variável é inlined; pode exigir reinício com cache limpo após mudar `.env`).

### 6.3 Diagnóstico mínimo a executar

- Confirmar que a API responde localmente: `curl -sS http://localhost:3000/healthz` (ou porta configurada).
- Confirmar que responde no IP configurado, a partir da mesma rede do dispositivo: `curl -sS http://10.251.1.169:3000/healthz`.
- Confirmar o IP LAN actual da máquina (`ip addr` / `hostname -I`) e comparar com `apps/mobile/.env`.
- Confirmar que o Expo/mobile foi reiniciado após alteração de `.env`.
- Se for emulador Android, testar com `http://10.0.2.2:3000/api/v1`; se for dispositivo físico, usar IP LAN acessível.

### 6.4 Próximo passo

- Tratar pela tarefa **T78** em `docs/task.md` (diagnóstico + correcção/documentação de configuração por alvo).

### 6.5 Diagnóstico executado (10 de dezembro de 2026, WAT)

- `hostname -I` / `ip -4 addr show`: IP LAN actual `10.251.1.169` (interface `enp2s0`) — **coincide** com o valor em `apps/mobile/.env`.
- `ss -ltnp` (antes do arranque): **nenhum processo a escutar em `:3000`**. Portas relevantes em escuta: 5432 (Postgres/docker), 55432 (PGlite local, após `db:dev`), 6379, 8080/8081 etc.
- `curl http://localhost:3000/healthz` e `curl http://10.251.1.169:3000/healthz`: **falha de conexão** (`Couldn't connect to server`) — confirma API inacessível no host.
- `apps/mobile/.env` = `http://10.251.1.169:3000/api/v1` (IP correcto). `apps/mobile/.env.example` = `http://localhost:3000/api/v1` (default local).
- `apps/api/.env` define `PORT=3000` e `DATABASE_URL` para `127.0.0.1:55432/postgres`.

**Causa raiz (confirmada):** a API (e a BD embebida de dev) não estavam a correr no momento do erro reportado. O `EXPO_PUBLIC_API_URL` já apontava para o IP LAN correcto da máquina; o problema não foi de valor de configuração nem de validação de URL, foi de disponibilidade do serviço.

### 6.6 Verificação / correcção aplicada

- Arranque efectuado: `pnpm db:dev` (PGlite em `127.0.0.1:55432`) e `pnpm --filter api dev` (Nest em `0.0.0.0:3000`).
- Após arranque: `ss` mostra listener em `0.0.0.0:3000` (node). `curl http://localhost:3000/api/v1/categories` → **200** com JSON (`success:true`). `curl http://10.251.1.169:3000/api/v1/categories` → **200** com o mesmo payload.
- Nota: `/healthz` não existe como rota (devolve 404 HTML “Cannot GET /healthz”); o endpoint real de verificação é `/api/v1/*` (ex.: `/api/v1/categories`).
- Sem alteração de código de produto/contratos. Mensagem de erro no mobile mantida (accionável). Documentação reforçada em `apps/mobile/.env.example` e `README.md` com valores por alvo (localhost / `10.0.2.2` / IP LAN) e nota de reinício do Expo com cache limpa.
- **Limitação:** não foi reproduzido no dispositivo físico do utilizador nesta sessão; firewall/rede do dispositivo não verificados. Se o erro persistir com a API a correr, confirmar que o dispositivo está na mesma rede e que a porta 3000 está acessível (firewall).

### 6.5 Causa raiz confirmada (T78, 10/12/2026)

Diagnóstico executado no ambiente local (máquina `Amilton-devetic-HP-ProDesk-490-G2-MT`):

1. `EXPO_PUBLIC_API_URL` em `apps/mobile/.env` aponta para `http://10.251.1.169:3000/api/v1`, que é o IP LAN actual da máquina (`hostname -I` → `10.251.1.169`). O valor está correcto para um dispositivo físico na mesma rede.
2. A API **não estava a correr** na porta 3000 (`curl` a `localhost:3000` e a `10.251.1.169:3000` devolvia `curl: (7) Failed to connect`). A causa imediata era a base de dados PGlite não estar activa em `127.0.0.1:55432` (a API abortava no arranque com `P2010`/`Can't reach database server at 127.0.0.1:55432`).
3. Não há evidência de IP desactualizado, firewall ou alvo errado: após arrancar `pnpm db:dev` e `pnpm --filter api dev`, a API respondeu `200` em `http://localhost:3000/api/v1/categories` e em `http://10.251.1.169:3000/api/v1/categories`. O código de validação de `EXPO_PUBLIC_API_URL` (`apps/mobile/src/core/config/apiUrl.ts`) e a mensagem de rede em `httpClient.ts` permanecem válidos e não foram alterados.

Conclusão: a falha era operacional (API/base de dados não arrancadas), não um defeito de configuração do cliente. A hipótese 1 de 6.2 (API não a correr) é a confirmada; as hipóteses 2–5 não se verificaram neste ambiente, mas continuam a ser as causas mais prováveis quando o erro reaparecer noutro dispositivo.

### 6.6 Verificação e documentação

- `curl -sS http://localhost:3000/api/v1/categories` → `200` com as cinco categorias após seed.
- `curl -sS http://10.251.1.169:3000/api/v1/categories` → `200` (acessível pela LAN).
- `apps/mobile/.env.example` actualizado com os valores por plataforma (localhost / `10.0.2.2` / IP LAN) e nota sobre reinício com cache limpa.
- `README.md` actualizado com tabela de valores por alvo e passos de verificação.
- Nenhuma alteração a contratos da API nem à validação de `EXPO_PUBLIC_API_URL`; `apps/mobile/src/core/config/apiUrl.ts` e `httpClient.ts` mantidos.
- Sem alteração de código mobile, por isso `pnpm --filter mobile typecheck`/`test` não foram re-executados nesta tarefa (a suite de `apiUrl` permanece verde na última execução registada).

### 6.7 Log recebido (P2010 — base de dados inacessível em dev)

```
{"level":"error","time":1796890197425,"pid":49133,"hostname":"Amilton-devetic-HP-ProDesk-490-G2-MT","database":"127.0.0.1:55432","code":"P2010","reason":"\nInvalid `prisma.$queryRaw()` invocation:\n\n\nRaw query failed. Code: `N/A`. Message: `Can't reach database server at 127.0.0.1:55432`","msg":"Não foi possível ligar à base de dados em 127.0.0.1:55432.\nA API só arranca quando a base de dados está acessível.\nConfirme se o PostgreSQL está activo e se DATABASE_URL aponta para o host/porta correctos."}
```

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
