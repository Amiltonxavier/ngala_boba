# Memórias operacionais — Ngala boba

> Estado verificado em 26 de Novembro de 2026, no `HEAD` actual mais as tarefas T01–T06 do plano de execução (alterações ainda não commitadas). Este documento descreve o código presente; o plano de execução está em [`task.md`](./task.md) e os critérios de aceitação em [`MVP.md`](./MVP.md). Uma tela ou endpoint existente não é prova de fluxo aceite para piloto.

## Estado actual

- Monorepo com `apps/api` (NestJS + Prisma), `apps/mobile` (Expo Router), `packages/contracts` e `packages/shared`. A consola admin web não existe neste checkout; a API mantém endpoints administrativos.
- A app mobile mantém 112 JSON de referência de design em `apps/mobile/src/shared/constants/design/screens/` (C01–C60, P01–P24, A01–A16 e E01–E12). Os `E*` são apenas referência: a T01 removeu os ecrãs de negócio e o runtime só expõe os códigos C/P/A da allowlist (`designCodes` = 100). Restam 70 ecrãs `.tsx` em `src/features/` (13 admin, 39 cliente, 18 profissional), além de autenticação e feedback. Os adaptadores de rota estão em `apps/mobile/src/app/`.
- A estrutura mobile activa inclui `src/app`, `src/assets`, `src/core`, `src/features`, `src/services`, `src/shared`, `src/store` e `src/theme`. O Expo Router reconheceu `src/app` como raiz no export web.
- As telas são de estados mistos: há fluxos cliente ligados à API, mas várias telas de cliente, profissional e admin continuam estáticas ou usam conteúdo de demonstração. Consultar `MVP.md` para o escopo autorizado e os gates; não inferir que as telas restantes estão integradas.

## Stack e execução local

| Item | Configuração no repositório |
|---|---|
| Node | `26.13.1` em `.nvmrc`, `package.json`, CI e imagem Docker da API |
| pnpm | `9.12.3` em `package.json` |
| Expo / Expo Router | Expo `~58.0.26`, Router `~58.0.26` |
| API | NestJS, Prisma e prefixo `/api/v1` |
| Database local | PGlite via `pnpm db:dev`; não substitui validação em PostgreSQL + PostGIS real |
| API mobile | `EXPO_PUBLIC_API_URL`, exemplo `http://localhost:3000/api/v1` |
| Imagens | `STORAGE_DRIVER=local` (disco em `uploads/`, servido em `/uploads`) ou `s3` (bucket compatível); limite padrão 5 MB |

O Node escolhido para desenvolvimento/CI é `26.13.1`, fixado em `.nvmrc` e verificado pelo workflow. A imagem da API usa `node:26.13.1-alpine3.23`.

Comandos disponíveis a partir da raiz:

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:dev                 # manter num terminal
pnpm db:push
pnpm db:seed
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter mobile exec expo export --platform web
```

`localhost` serve para browser no mesmo computador; emulador ou dispositivo físico precisa do host/IP alcançável a partir desse dispositivo. Não copiar segredos de `.env` para `.env.example` nem para variáveis `EXPO_PUBLIC_*`.

## Inicialização, rede e sessão mobile

- `apps/mobile/src/app/_layout.tsx` carrega fontes, estilos, `GestureHandlerRootView`, providers e navegação Expo Router.
- `src/core/config/environment.ts` obtém a URL de API de `EXPO_PUBLIC_API_URL`/configuração Expo e usa `http://localhost:3000/api/v1` como fallback local. `src/core/config/apiUrl.ts` valida URL absoluta HTTP(S), host e sufixo `/api/v1`; erro de configuração chega à UI pelo cliente HTTP. Em erro de rede no native com host loopback, a mensagem orienta a usar o IP LAN do computador. A validação não consegue provar conectividade do host.
- `src/core/network/httpClient.ts` centraliza headers, timeout, token, envelope e erros de rede/API.
- `src/core/providers/AppProviders.tsx` inicializa sessão e disponibiliza React Query.
- `src/store/sessionStore.ts` usa `localStorage` no browser e `expo-secure-store` em iOS/Android. O `localStorage` não é armazenamento seguro para token numa aplicação web pública; trocar para cookie `httpOnly` ou fechar uma decisão de segurança antes do piloto.
- Autenticação por e-mail/OTP está em `src/features/auth`. O ecrã OTP usa seis caixas, reenvio e navegação após verificação. `DEV_OTP`/`devCode` são apenas para desenvolvimento/testes; verificar a configuração efectiva do deploy e SMTP antes do piloto.

## Serviços mobile observados

Os serviços e hooks partilhados estão em `src/services/`, `src/features/*/services/` e `src/shared/hooks/`. Os fluxos cliente de disponibilidade, criação idempotente de reserva, detalhe, cancelamento, reagendamento e avaliação chamam API. Isso ainda não equivale a conclusão: nenhum passou no gate E2E com PostgreSQL + PostGIS e autorização real.

Não assumir como funcional uma ação apenas porque há um botão, rota, contrato ou endpoint. Registar para cada fluxo: rota, endpoint, payload/ID real, estados loading/vazio/erro/sucesso, regra de autorização, persistência e teste integrado.

## Persistência e dados de demonstração

- Migrations versionadas estão em `apps/api/prisma/migrations/`; o schema e seed ficam em `apps/api/prisma/`.
- O seed usa `upsert` para categorias, geografia e utilizadores de demonstração; modalidades permitidas são apenas `salon` e o seed não cria regra de comissão. Continua a ser conteúdo de demonstração; não executar em produção sem garantir isolamento desses dados.
- Categorias do seed (T02): exactamente as cinco do MVP como categorias de topo — “Barbearia e cuidados masculinos”, “Cabeleireiro, penteados e tranças”, “Manicure e pedicure”, “Aplicação e manutenção de perucas”, “Maquilhagem e preparação para eventos” — cada uma com subcategorias. As categorias antigas do seed (`cabelo`, `unhas`, `beleza`, `bem-estar`, `moda`) e os seus filhos são marcados `isActive = false` para não duplicarem o catálogo em bases já existentes.
- O profissional de demonstração “Ana Manuel” fica verificado na categoria “Cabeleireiro, penteados e tranças”, com o serviço “Tranças box braids” (18 000 Kz, 120 min), horário de segunda a sábado, 2 itens de portefólio e `photoUrl`. As imagens de demonstração são URLs externas do `picsum.photos`; serão substituídas por upload real na T04/T06.
- `GET /api/v1/categories` devolve apenas categorias de topo activas (as cinco). As respostas pública e privada do profissional devolvem `photoUrl`, `portfolio` e `locations` reais desde a T06; a infra-estrutura de upload da T04 valida a propriedade das imagens associadas.
- Uploads (T04): `POST /api/v1/files` recebe multipart no campo `file`, aceita JPEG/PNG/WebP confirmados por assinatura binária e grava `File` com `uploadedBy`, `key` única (`files/AAAA/MM/<uuid>.<ext>`), `url`, `mimeType` e `sizeBytes`. O driver local escreve em `STORAGE_LOCAL_DIR` e serve em `/uploads`; o driver `s3` usa `@aws-sdk/client-s3` e foi validado contra um bucket S3-compatible real (VersityGW local; ver “Verificações e limitações conhecidas”). Só o dono pode associar a URL ao perfil, portefólio ou verificação através de `FilesService.assertOwnedUrl` (T05/T06).
- O histórico local `apps/api/.data/postgres` contém ficheiros de runtime e não deve entrar em commits. `.freebuff/` e `.turbo/` também ficam fora do versionamento.
- Ainda é necessário validar migrations e constraints num PostgreSQL + PostGIS limpo; PGlite local não cobre esse gate.

## Verificações e limitações conhecidas

- Em 25/11/2026, com Node 22.23.3 e pnpm 9.12.3, `pnpm install --frozen-lockfile --offline` instalou os 998 pacotes numa cópia limpa em `/tmp/ngala-boba-clean-phase0`, sem `.env`, `.freebuff`, dados locais ou `node_modules` preexistente. O runtime foi depois padronizado em Node 26.13.1 e CI/Docker alinhados; esta etapa regista validações actualizadas em `IMPLEMENTATION-LEDGER.md`.
- Após a validação de URL API, os testes mobile passaram com 14 casos; inclui URL inválida, sufixo `/api/v1` e orientação para host loopback. O export web também passou com o tratamento de configuração integrado.
- `pnpm --filter api exec prisma validate`, `pnpm --filter api db:generate` passaram. `db:push` e `db:seed` foram executados duas vezes contra uma instância PGlite temporária em `/tmp`; o seed repetiu sem erro. Isto não valida migrations PostGIS nem PostgreSQL real.
- A API arrancou na porta local 3301 ligada à PGlite temporária; `GET /api/v1/categories` devolveu `success: true` com as categorias semeadas. A raiz de dados da PGlite ficou em `/tmp/ngala-boba-mvp-db`, sem tocar em `apps/api/.data/postgres`.
- **S3-compatible real (26/11/2026).** O driver `s3` foi testado contra um bucket real servido por VersityGW 1.11.0 (gateway S3 com assinatura SigV4) em modo POSIX, endpoint `http://127.0.0.1:7070`, região `us-east-1`, `S3_FORCE_PATH_STYLE=true`, bucket `ngala-files` com política de leitura pública em `files/*`. A API correu na porta 3301 sobre PGlite limpa (`/tmp/ngala-s3-db`) com `STORAGE_DRIVER=s3`, `S3_PUBLIC_BASE_URL=http://127.0.0.1:7070/ngala-files` e o limite padrão de 5 MB. Resultado: **16/16** verificações passaram — upload PNG e JPEG devolveu 201 com `{ id, url, mimeType, sizeBytes }` e URL sob o bucket; `GET` anónimo da URL devolveu 200 com `Content-Type` igual ao declarado, os mesmos bytes e `Cache-Control: public, max-age=31536000, immutable`; chaves únicas por upload; 415 para conteúdo falsificado, 413 para 6 MB, 401 sem sessão; dois utilizadores receberam chaves distintas. No backend do bucket ficaram exactamente os 3 objectos válidos (`files/2026/11/<uuid>.{png,jpg}`) e a base tinha 3 registos `File` com `uploadedBy` correcto (2 cliente, 1 Ana). Reprodução: arrancar o gateway (`versitygw --port :7070 --region us-east-1 posix <dir>` com `ROOT_ACCESS_KEY`/`ROOT_SECRET_ACCESS_KEY`), criar o bucket e a política pública, e arrancar a API com as variáveis `S3_*` acima. Limitações: não foi testado contra AWS S3, Cloudflare R2 ou MinIO; o gateway era local e não houve TLS, CDN, lifecycle, CORS nem credenciais IAM restritas; o binário do gateway não faz parte do repositório.
- Este registo não atesta testes E2E, execução em dispositivo, SMTP real, migrations em PostGIS, segurança de papéis, backup ou deploy.
- O ledger contém verificações históricas de 20/11/2026, incluindo smoke temporário e caminhos anteriores. Tratar essas linhas como evidência histórica, não como prova do estado actual do MVP.

## Plano de execução (`docs/task.md`)

Tarefas concluídas:

- **T01 — Remover ou desactivar tudo o que está fora do MVP.** Ecrãs de negócio (`E01`–`E12`), `C12`, `C24`, `C27`, `C32`, `C34`–`C36`, `C39`, `C40`, `C42`, `C44`, `C47`, `C48`–`C50`, `C53`–`C60`, `P05`, `P16`–`P18`, `P23`, `A04`, `A10` e `A15` removidos; `routes.ts` limitado a `C/P/A` com allowlist de 100 códigos; tab bars reduzidas ao MVP; `/payments/finance` e `providerFinance` removidos; `expo-notifications` retirado de dependências, plugin e permissões. Verificação: typecheck/lint/test de mobile (15 testes) e `tsc`/`eslint`/`vitest` da API (10 testes) passaram.
- **T02 — Seed e catálogo inicial do MVP.** Cinco categorias de topo do MVP com subcategorias, desactivação das categorias antigas, profissional demo verificado com serviço, preço, duração, horário e portefólio. `GET /api/v1/categories` devolve 5 categorias. Verificação em base PGlite limpa: `prisma db push`, seed executado 3 vezes sem duplicar (50 categorias totais, 1 profissional, 1 serviço, 2 itens de portefólio, 6 horários), legado forçado em base ficou inactivo; `tsc`, `eslint src prisma` e `vitest` (10 testes) passaram.

- **T03 — Erros, validações, permissões e paginação na API.** Todos os `throw new Error` de regras de negócio passaram a `AppError`/`Errors` com código estável (ex.: `BOOKING_NOT_CANCELLABLE`, `PROPOSAL_ALREADY_SUBMITTED`, `PAYMENT_ALREADY_EXISTS`, `PROVIDER_PROFILE_EXISTS`, `INVALID_SCHEDULE`, `BOOKING_TIME_IN_PAST`). O filtro global mapeia violações Prisma (`P2002`/`P2003` → 409, `P2025` → 404) e mantém 500 só para falhas inesperadas. Listas paginadas com `limit` (1–100, padrão 20) e `cursor` (UUID do último item): `GET /bookings`, `/providers`, `/services`, `/requests`, `/requests/inbox`, `/notifications`, `/admin/users`, `/admin/pending`, `/admin/bookings`, `/admin/audit`, `/requests/inbox`. A resposta mantém a lista em `data` e passou a expor `meta: { nextCursor, total }`; o mobile continua a receber o array. UUIDs de rota/query e query obrigatória (`providerId`, `serviceId`, `date`) são validados com `VALIDATION_ERROR` e campo. `PATCH /providers/:id` aceita admin e continua a rejeitar outros utilizadores com 403. Verificação: `tsc`, `eslint src test`, `vitest` (15 testes) e 25 chamadas HTTP contra PGlite limpa (erros 4xx, paginação com `nextCursor`, permissões), sem `INTERNAL_ERROR`. Limitações: cursor UUID inexistente devolve página vazia (não 4xx); `GET /providers` pagina na base e só depois aplica o filtro de raio/ordenação por distância, pelo que uma página pode vir com menos itens do que `limit`; as propostas dentro de `GET /requests/:id` continuam sem paginação própria.

- **T04 — Infra-estrutura de ficheiros e imagens.** Novo `FilesModule` com `POST /api/v1/files` autenticado (`customer`/`provider`/`admin`), multipart de um ficheiro, limite `STORAGE_MAX_BYTES` (5 MB por omissão) e MIME permitido JPEG/PNG/WebP validado por magic bytes (um tipo declarado que não corresponde ao conteúdo é rejeitado). Chave sempre gerada pelo servidor (`files/AAAA/MM/<uuid>.<ext>`), sem possibilidade de reutilização entre utilizadores; o registo `File` guarda `uploadedBy` e o endpoint devolve `{ id, url, mimeType, sizeBytes }`. Drivers configuráveis por ambiente: `local` (disco + estático em `/uploads`) e `s3` (S3-compatible, `@aws-sdk/client-s3`); variáveis documentadas em `.env.example`. Códigos de erro: `FILE_REQUIRED` (400), `INVALID_FILE_TYPE` (415), `FILE_TOO_LARGE` (413), `INVALID_FILE_UPLOAD` (400), `FILE_NOT_OWNED` (403) e `INVALID_FILE_URL` (400). `FilesService.assertOwnedUrl` fica exportado para a verificação de propriedade nas associações das T05/T06. Verificação: `tsc`, `eslint` e `vitest` com 22 testes em 6 ficheiros; runtime em PGlite limpa e API 3301 com 15/15 chamadas HTTP (401 sem sessão, 201 PNG/JPEG, URL pública 200 com os mesmos bytes, 415 para conteúdo falsificado/GIF, 413 para 6 MB, 400 sem ficheiro, chaves distintas por upload) e consulta directa à base confirmou 3 registos `File` com `uploadedBy` correcto e rejeição `FILE_NOT_OWNED` entre utilizadores. O driver S3 foi depois exercitado contra um bucket S3-compatible real (ver “Verificações e limitações conhecidas”). Limitações: o driver local é apenas para desenvolvimento; as imagens ficam públicas (incluindo documentos de verificação) e não há antivírus nem quota por utilizador; o limite é aplicado em memória.

- **T05 — Submissão e decisão de verificação do profissional.** `POST /api/v1/providers/:id/verifications` (dono, papel `provider`) recebe `{ documentType, documentUrl }` com o schema de `packages/contracts` (`id`, `passport`, `professional_license`); a URL é validada por `FilesService.assertOwnedUrl` e o processo nasce `pending`. Um segundo processo pendente devolve 409 `VERIFICATION_ALREADY_PENDING`; após rejeição é possível reenviar. `GET /api/v1/providers/:id/verifications` devolve o histórico do próprio profissional, incluindo `rejectionReason`. A decisão admin (`POST /admin/verifications/:id/review`) passou a exigir estado `pending` (409 `VERIFICATION_ALREADY_REVIEWED` quando repetida) e motivo obrigatório na rejeição; aprovar marca `Provider.isVerified = true`, rejeitar marca `false` e guarda o motivo. Ambas as decisões escrevem `AuditLog` (`verification.approved`/`verification.rejected`) e criam `Notification` (`verification_approved`/`verification_rejected`) com entrega `database` para o dono. Nova coluna `ProviderVerification.rejectionReason` (`VARCHAR(500)`) com migration `20261126000000_provider_verification_rejection_reason`. Verificação: `tsc`, `eslint src test` e `vitest` com 31 testes em 7 ficheiros (9 novos); runtime em PGlite limpa e API 3301 com **30/30** verificações HTTP — registo/OTP do profissional, perfil novo invisível, 400 para URL não carregada, 403 para documento de outro utilizador, 201 pending, 409 no segundo pendente, 403 para outro utilizador, 401 sem sessão, processo na fila admin, aprovação torna visível, notificação e auditoria de aprovação, 409 na decisão repetida, rejeição sem motivo 400, rejeição com motivo torna invisível, histórico expõe o motivo e devolve 403 a outro profissional, notificação e auditoria de rejeição, reenvio após rejeição 201. Consulta directa à base confirmou os 3 processos, 2 `AuditLog` e 2 `Notification` com 2 entregas. Limitações: duas submissões simultâneas podem passar a verificação de pendência por não existir índice único parcial; reenviar depois de aprovado é aceite como re-verificação; a rejeição repõe `isVerified = false` mesmo que o profissional já tivesse sido aprovado antes; os documentos continuam públicos por URL (T04).

- **T06 — Perfil profissional, fotografia, portefólio e zonas de atendimento.** `GET /providers` e `GET /providers/:id` devolvem `photoUrl`, `portfolio` (até 4 itens na listagem, lista completa no detalhe) e `locations` reais, sem hardcode. `PATCH /providers/:id` aceita `photoUrl` (schema de `packages/contracts`) e valida a propriedade do upload com `FilesService.assertOwnedUrl`; a criação do perfil também aceita `photoUrl` opcional. CRUD de portefólio em `GET/POST /providers/:id/portfolio` e `PATCH/DELETE /providers/:id/portfolio/:itemId`; CRUD de zonas em `GET/POST /providers/:id/locations` e `PATCH/DELETE /providers/:id/locations/:locationId`. As escritas exigem o dono do perfil (403 caso contrário) e revalidam a imagem; as leituras públicas devolvem 404 para profissional não aprovado e são paginadas com `limit`/`cursor` e `meta`. Novos contratos `providerPortfolioInputSchema`/`providerPortfolioUpdateSchema` e `providerLocationInputSchema`/`providerLocationUpdateSchema`, com `caption` 2–200 e `label` 2–120. Verificação: `tsc`, `eslint src test` e `vitest` com **44 testes** em 8 ficheiros (13 novos); runtime em PGlite limpa e API 3301 com **36/36** chamadas HTTP — foto/portfolio reais na lista e no detalhe, upload e `PATCH photoUrl`, 400 para URL não carregada, criação/edição/remoção de itens de portefólio com paginação (`nextCursor`/`total`), adição/edição/remoção de zonas reflectidas de imediato no detalhe público, 400 para `caption` vazia, 403 em portefólio/zona/perfil de outro profissional, 401 sem sessão e profissional não aprovado ausente da listagem e com detalhe 404. Limitações: cada item de portefólio exige uma imagem carregada previamente (não há upload directo no endpoint); remover um item não apaga o ficheiro do armazenamento; as leituras públicas devolvem 404 para profissional pendente, pelo que o próprio profissional consulta portefólio/zonas através do perfil privado; não há limite de itens por profissional.

Próxima tarefa: **T07 — horários, excepções e bloqueios de disponibilidade**.

## Próximos passos normativos

1. Executar as tarefas de `docs/task.md` por ordem de dependências, começando na T07; não expor fluxos fora do MVP por rota directa/deep link.
2. Fechar os gates restantes da Fase 0 de `MVP.md`: confirmar a versão Node escolhida no pipeline e validar migrations em PostgreSQL + PostGIS real.
3. Actualizar este documento e o `IMPLEMENTATION-LEDGER.md` com comandos reproduzíveis e resultado, incluindo limitações do ambiente. Não marcar um fluxo como concluído sem teste integrado com persistência e autorização.
