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
