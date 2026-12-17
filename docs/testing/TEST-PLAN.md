# TEST-PLAN — ngala_boba

> **Documento:** `docs/testing/TEST-PLAN.md`
> **Produto:** Ngala boba — marketplace de serviços pessoais, beleza e bem-estar (Luanda)
> **Tipo:** Plano de testes funcionais e E2E
> **Estado:** Auditoria concluída — implementação de testes pendente
> **Referências:** `docs/MVP.md`, `docs/task.md`, `docs/architecture.md`, `docs/prd.md`, `docs/database.md`, `docs/IMPLEMENTATION-LEDGER.md`

---

## 1. Introdução e objectivos

### 1.1. Objectivo

Realizar uma auditoria funcional completa do projecto `ngala_boba` e definir um plano de testes E2E que sirva de referência central para a implementação, organização e execução da suite automatizada. Esta fase é exclusivamente de auditoria e documentação: não se implementam testes nem se altera o comportamento da aplicação.

### 1.2. Princípios

- Compreender primeiro o funcionamento real da aplicação; só depois documentar.
- Não assumir comportamentos não comprovados no código.
- Não inventar funcionalidades ou regras de negócio.
- Distinguir funcionalidades implementadas, parcialmente implementadas e inexistentes.
- Identificar inconsistências entre Frontend e Backend.
- Reutilizar a stack de testes já instalada (Vitest, Jest, Supertest).
- Não modificar a lógica da aplicação durante esta fase.

### 1.3. Âmbito

- `apps/api` — API REST NestJS 12, Prisma 7, PostgreSQL/PostGIS.
- `apps/mobile` — Expo 58 / Expo Router, React Native, React Query, Zustand.
- `packages/contracts` — schemas Zod partilhados.
- `packages/shared` — utilitários de dinheiro, datas, proximidade e preços.
- `apps/api/prisma` — schema e migrations.

---

## 2. Descrição do negócio ngala_boba

### 2.1. Modelo operacional

A Ngala boba é um marketplace que liga clientes a profissionais independentes de serviços pessoais, beleza e bem-estar em Luanda. O MVP suporta apenas atendimento **no estabelecimento** do profissional (modalidade `salon`). Atendimento ao domicílio está fora do MVP.

### 2.2. Perfis

- **Cliente (customer):** regista-se, pesquisa profissionais, cria reservas directas ou publica pedidos, recebe propostas, aceita uma proposta, acompanha a reserva, cancela/reagenda conforme regras, avalia após conclusão, regista método de pagamento operacional.
- **Profissional (provider):** regista-se, submete verificação, gere perfil, portefólio, serviços, preços, duração, horários, excepções e bloqueios, recebe reservas e pedidos, aceita/rejeita, inicia e conclui serviços, consulta histórico e métricas.
- **Administrador (admin):** aprova/rejeita profissionais, gere catálogo (categorias e serviços), consulta reservas/pedidos, trata denúncias (tickets), consulta relatório operacional e auditoria.

### 2.3. Modalidades e preços

- Apenas `salon` (no estabelecimento). `modalitySchema = z.literal("salon")`.
- `Service.serviceMode`: `ESTABLISHMENT`, `DOMICILE` ou `BOTH` (campo do serviço; o MVP usa `ESTABLISHMENT`).
- Preço final calculado no backend; snapshot guardado na reserva.
- Comissão versionada (`CommissionRule`); snapshot na reserva. Fora do MVP como módulo operacional, mas o schema mantém os registos.

---

## 3. Arquitectura e tecnologias

### 3.1. Stack

| Camada | Tecnologia |
|---|---|
| Backend | NestJS 12, Prisma 7, PostgreSQL + PostGIS, Pino, Sentry (opcional) |
| Mobile | Expo 58, Expo Router, React Native 0.88, React 19, React Query 5, Zustand 5, NativeWind 4 |
| Partilhado | `@ngala/contracts` (Zod), `@ngala/shared` |
| Testes | Vitest (API, mobile, contracts, shared), Jest + jest-expo (mobile), Supertest (API integração) |
| Build | Turborepo, pnpm 9.12.3, Node 26.13.1 |

### 3.2. Estrutura de pastas

```
ngala_boba/
├── apps/api/                 # API NestJS
│   ├── src/modules/          # identity, catalog, providers, geography, availability, bookings, requests, reviews, notifications, admin, files, payments, support, shares, pricing
│   ├── src/common/           # erros, booking-availability, email, observability
│   ├── src/prisma/           # PrismaService, migration-guard
│   ├── prisma/               # schema.prisma, migrations, seed
│   └── test/                 # unitários + integration/
├── apps/mobile/src/
│   ├── app/                  # Expo Router: client/, professional/, admin/, auth
│   ├── features/             # ecrãs por perfil (c*, p*, a*)
│   ├── services/             # httpClient, api clients, types
│   ├── shared/               # utils, hooks, components, constants
│   └── store/                # Zustand
├── packages/contracts/src/   # schemas Zod
└── packages/shared/src/       # pricing, slots, date-time-utils, geo
```

### 3.3. Comunicação e autenticação

- API REST versionada em `/api/v1`.
- Respostas em envelope: `{ success, data, meta }` / `{ success, error: { code, message, details } }`.
- Paginação por cursor: `meta: { nextCursor, total }`.
- Autenticação exclusiva por e-mail + OTP (6 dígitos). JWT de acesso curto + refresh com rotação. Sessão persistida em `expo-secure-store`.
- Autorização por perfil (customer/provider/admin) e propriedade do recurso.

### 3.4. Base de dados

- PostgreSQL + PostGIS. Entidades principais: `User`, `UserProfile`, `Session`, `VerificationCode`, `Provider`, `Service`, `Category`, `Schedule`, `ScheduleException`, `TimeBlock`, `Booking`, `BookingStatusHistory`, `ServiceRequest`, `Proposal`, `MatchCandidate`, `Payment`, `CommissionRule`, `CommissionRecord`, `Review`, `Notification`, `SupportTicket`, `ShareLink`, `AuditLog`, `OutboxEvent`, `File`.

### 3.5. Rotas da API (resumo)

| Módulo | Endpoints principais |
|---|---|
| identity | `POST /auth/register`, `POST /auth/otp/request`, `POST /auth/otp/verify`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/refresh`, `POST /auth/logout` |
| catalog | `GET /categories`, `POST /categories`, `GET /services`, `GET /services/:id`, `POST /services`, `PATCH /services/:id`, `POST /services/:id/quote` |
| providers | `GET /providers`, `GET /providers/:id`, `POST /providers`, `PATCH /providers/:id`, `GET/POST/PATCH/DELETE .../portfolio`, `.../locations`, `.../verifications`, `.../services`, `.../reviews`, `GET/PUT /providers/me/travel-config` |
| geography | `GET /geography`, `GET /geography/reverse`, `GET /geography/:id` |
| availability | `GET /availability/schedules`, `POST/PATCH/DELETE`, `GET/POST/DELETE exceptions`, `GET/POST/DELETE blocks`, `GET /availability/slots`, `GET /availability/bookings/:id/slots` |
| bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/performance`, `GET /bookings/:id`, `POST .../confirm`, `.../reject`, `.../start`, `.../complete`, `.../confirm-completion`, `.../dispute`, `.../no-show`, `PATCH .../cancel`, `.../reschedule` |
| requests | `POST /requests`, `GET /requests`, `GET /requests/inbox`, `GET /requests/:id`, `GET/POST .../proposals`, `POST /proposals/:id/accept`, `.../reject`, `POST /requests/:id/close`, `GET /proposals` |
| reviews | `POST /reviews`, `GET /providers/:id/reviews` |
| notifications | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read` |
| payments | `POST /payments`, `PATCH /payments/:id/confirm`, `PATCH /payments/:id/fail` |
| support | `POST /support-tickets`, `GET /admin/tickets`, `GET /admin/tickets/:id`, `PATCH /admin/tickets/:id` |
| shares | `POST /shares`, `GET /shares`, `DELETE /shares/:id`, `GET /public/shares/:token`, `GET /s/:token` |
| files | `POST /files` |
| admin | `GET /admin/overview`, `GET /admin/users`, `PATCH /admin/users/:id/role`, `GET /admin/verifications/pending`, `GET /admin/verifications/:id`, `POST .../review`, `GET /admin/bookings`, `GET /admin/requests`, `GET/POST/PATCH /admin/categories`, `GET /admin/services`, `PATCH /admin/services/:id`, `GET /admin/reports/operations`, `GET /admin/audit` |

### 3.6. Pontos de entrada e saída

- Entrada: ecrãs mobile (`app/index.tsx` → `homeRouteFor`), endpoints REST, upload `POST /files`.
- Saída: respostas JSON, alterações na BD, notificações persistidas (`Notification`), auditoria (`AuditLog`), eventos Outbox, ficheiros em storage.

---

## 4. Perfis e responsabilidades

### 4.1. Cliente

- Registo e autenticação OTP.
- Gestão de perfil (`C29`, `C41`, `C30`).
- Localização (consentimento, origem `device`/`manual`).
- Pesquisa e descoberta de profissionais (`C07`–`C11`, `C33`).
- Consulta de serviços, preços, duração.
- Selecção da modalidade (apenas `salon`).
- Criação de reserva directa (`C15`, `C16`).
- Validação de disponibilidade e impedimento de horários indisponíveis.
- Detalhe da reserva (`C18`, `C26`).
- Acompanhamento de estados.
- Cancelamento (`C37`) e reagendamento (`C51`).
- Histórico (`C25`).
- Publicação de pedido (`C19`–`C21`), consulta de propostas (`C23`), aceitação (`C43`, `C46`).
- Notificações (`C28`).
- Avaliação (`C31`).
- Registo operacional de pagamento (`C25`-derivado, sem gateway).

### 4.2. Profissional

- Registo e autenticação.
- Submissão de verificação (`P03`).
- Gestão de perfil profissional (`P02`, `P20`).
- Gestão de serviços (`P06`, `P07`).
- Configuração de preços e duração.
- Modalidades de atendimento (serviceMode).
- Disponibilidade: horários (`P08`/availability), excepções, bloqueios.
- Gestão da agenda (`P14`, `P12`).
- Recepção de reservas (`P12`, `P13`).
- Aceitação e rejeição.
- Prevenção de conflitos.
- Início de atendimento (`P15`).
- Banner de serviço activo e cronómetro.
- Ultrapassagem do tempo estimado.
- Finalização (`P15`).
- Histórico de execução (`P24`).
- Métricas de cumprimento dos tempos estimados (`P24`).
- Gestão da localização/zonas (`P04`).
- Portefólio (`P09`).

### 4.3. Administrador

- Aprovação/rejeição de profissionais (`A05`, `A06`).
- Gestão de categorias (`A02`, `A03`).
- Moderação de serviços (`A07`, `A08`).
- Consulta de reservas (`A09`?) e pedidos (`A13`).
- Tratamento de denúncias/tickets (`A12`, `A14`, `A16`).
- Relatório operacional (`A01`).
- Auditoria (`A14`?).

---

## 5. Mapa de módulos e funcionalidades

### 5.1. Módulos backend

| Módulo | Funcionalidades implementadas (confirmadas no código) |
|---|---|
| identity | registo, OTP request/verify, sessão, refresh, logout, perfil (`GET/PATCH /auth/me`), upload de avatar via URL |
| catalog | categorias (CRUD admin), serviços (CRUD, quote) |
| providers | perfil, portefólio CRUD, zonas CRUD, verificações, serviços, avaliações, travel config |
| geography | hierarquia, reverse geocoding |
| availability | horários, excepções, bloqueios, slots, slots de reagendamento |
| bookings | ciclo de vida completo (create, list, get, performance, confirm, reject, cancel, reschedule, start, complete, confirm-completion, dispute, no-show) |
| requests | pedidos, inbox, propostas, aceitar/rejeitar, fechar, propostas enviadas |
| reviews | criação (exige completed), listagem por profissional |
| notifications | listagem, contagem não lidas, marcar lida |
| payments | criação, confirmar, falhar |
| support | tickets (criar, admin listar/ler/actualizar) |
| shares | criação, listagem, revogação, acesso público |
| files | upload autenticado |
| admin | overview, users, roles, verifications, bookings, requests, categories, services, reports, audit |
| pricing | serviço de preços |

### 5.2. Ecrãs mobile (MVP allowlist)

Cliente (MVP): C01, C02, C03, C04, C05, C06, C07, C08, C09, C10, C11, C13, C14, C15, C16, C18, C19, C20, C21, C22, C23, C25, C26, C28, C29, C30, C31, C33, C37, C38, C41, C43, C45, C46, C51, C52.

Profissional (MVP): P01, P02, P03, P04, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P20, P21, P22, P24.

Admin (MVP): A01, A02, A03, A05, A06, A07, A08, A09, A11, A12, A13, A14, A16.

---

## 6. Fluxos principais da aplicação

### 6.1. Registo e autenticação

1. Cliente/Profissional submete `POST /auth/register` (fullName, email, phone).
2. `POST /auth/otp/request` envia código (DEV_OTP devolve código).
3. `POST /auth/otp/verify` valida 6 dígitos → sessão (accessToken, expiresAt, user).
4. Sessão persistida em secure store; `GET /auth/me` carrega perfil.
5. Logout: `POST /auth/logout` + limpeza local.

### 6.2. Reserva directa

1. Cliente consulta profissional/serviço e disponibilidade (`GET /availability/slots`).
2. `POST /bookings` cria reserva `pending` (idempotência via `Idempotency-Key`).
3. Backend valida disponibilidade dentro da transacção (T09/T125).
4. Profissional confirma (`POST /bookings/:id/confirm`) → `confirmed`.
5. Profissional inicia (`POST /bookings/:id/start`) → `in_progress` (bloqueia segundo serviço — T124).
6. Profissional conclui (`POST /bookings/:id/complete`) → `completed` (grava `completedAt`, duração real, resultado).
7. Cliente pode confirmar recepção (`POST .../confirm-completion`) ou contestar (`.../dispute`).
8. Cliente avalia (`POST /reviews`) apenas se `completed`.

### 6.3. Pedido sob demanda

1. Cliente publica pedido (`POST /requests`) com categoria, descrição, modalidade, data, cidade/bairro, foto.
2. Backend identifica profissionais elegíveis (matching por categoria, zona, disponibilidade) → `MatchCandidate`.
3. Profissionais elegíveis recebem notificação e podem propor (`POST /requests/:id/proposals`).
4. Cliente consulta propostas (`GET /requests/:id/proposals`) com preço, horário, mensagem, reputação.
5. Cliente aceita uma proposta (`POST /proposals/:id/accept`) → cria reserva `confirmed` (valida disponibilidade) e fecha as restantes (`closed`).
6. Reserva segue o ciclo de vida normal.

### 6.4. Verificação do profissional

1. Profissional submete documento (`POST /providers/:id/verifications`) → `pending`.
2. Admin consulta fila (`GET /admin/verifications/pending`).
3. Admin aprova (`POST .../review` status `approved`) → `Provider.isVerified = true` + notificação.
4. Admin rejeita (status `rejected`, motivo) → permanece invisível + notificação + permite nova submissão.

### 6.5. Pagamento operacional

1. Cliente regista método (`cash`/`multicaixa_express`) e valor acordado (`POST /payments`) → `pending`.
2. Profissional/admin confirma (`PATCH /payments/:id/confirm`) → `paid` + notificação.
3. Falha registada (`PATCH /payments/:id/fail`).
4. O pagamento não altera o estado da reserva automaticamente.

---

## 7. Regras de negócio identificadas

### 7.1. Autenticação e autorização

- Autenticação exclusiva por e-mail + OTP (6 dígitos, validade curta, hash no servidor).
- Roles: `customer`, `provider`, `organization_admin`, `admin`.
- Um utilizador pode ter mais de um contexto, mas as permissões são verificadas no backend.
- Profissional não aprovado (`isVerified = false`) não aparece em listagens públicas.
- Admin não é rejeitado por engano em `PATCH /providers/:id` (T03).

### 7.2. Reservas

- Disponibilidade no frontend é indicativa; backend revalida no momento da criação (T09, T125).
- Transacção protege criação + bloqueio de agenda (T09).
- Idempotência via `Idempotency-Key` (T09, T17).
- Conflito de horário → `BOOKING_SLOT_UNAVAILABLE` (409).
- Profissional ocupado (serviço `in_progress`) → `BOOKING_PROVIDER_BUSY` (T124).
- Serialização por profissional via `SELECT ... FOR UPDATE` na tabela `Provider` (T125).
- `completedAt` persistido em `complete()`; `confirmCompletion()` mantém o valor já gravado (T123).
- Histórico de estados em `BookingStatusHistory`.
- Reagendamento valida disponibilidade real e funciona para reservas de proposta (sem `serviceId`) usando duração registada (T10).
- Cancelamento/reagendamento usam máquina de estados e histórico.

### 7.3. Estados da reserva

Ver secção 8 (ciclo de vida).

### 7.4. Disponibilidade

- Horários semanais (`Schedule`: dayOfWeek, startTime, endTime).
- Excepções por data (`ScheduleException`: isWorking, startTime, endTime).
- Bloqueios de período (`TimeBlock`: startsAt, endsAt, reason).
- Reservas activas bloqueiam o intervalo.
- Slots calculados considerando tudo acima (T07).

### 7.5. Pagamentos

- MVP não processa pagamentos (sem gateway).
- Registo operacional: método (`cash`/`multicaixa_express`), valor acordado, estado (`pending`/`paid`/`failed`).
- Pagamento não confirma a reserva automaticamente (T12).
- Impede duplicados por reserva (409).

### 7.6. Avaliações

- Apenas reservas `completed` podem ser avaliadas (`POST /reviews` exige `completed`).
- Avaliação associada a `bookingId` único.

### 7.7. Notificações

- Persistidas em `Notification` com `dedupeKey` opcional.
- Eventos: reserva criada/confirmada/rejeitada/cancelada/reagendada/concluída, pedido publicado, proposta recebida/aceite/rejeitada, verificação aprovada/rejeitada, pagamento confirmado.
- Actor não recebe notificação da própria acção (T14).
- Paginação + contagem de não lidas + marcar lida com ownership.

### 7.8. Partilha

- `ShareLink` opaco, revogável, expirável; expõe apenas campos públicos de perfil/pedido.

### 7.9. Ficheiros

- Upload autenticado (`POST /files`), MIME validado (JPEG/PNG/WebP), tamanho máximo, chave única, storage configurável.
- Apenas o dono associa a URL ao seu perfil/portefólio/verificação.

---

## 8. Ciclo de vida das reservas

### 8.1. Estados permitidos

`pending` → `confirmed` → `in_progress` → `awaiting_confirmation` → `completed`
- `cancelled` (a partir de `pending`/`confirmed`/`in_progress` conforme regras)
- `expired` (hold não confirmado)
- `disputed` (cliente contesta conclusão)
- `no_show` (cliente não compareceu)
- `completed` (profissional conclui ou cliente confirma recepção)

### 8.2. Transições e condições

| De | Para | Quem | Condição |
|---|---|---|---|
| (criação) | `pending` | cliente | disponibilidade validada |
| `pending` | `confirmed` | profissional dono/admin | revalidar disponibilidade |
| `pending` | `cancelled` (rejeição) | profissional dono | motivo |
| `pending` | `expired` | sistema | hold expirado |
| `confirmed` | `in_progress` | profissional dono | serviço não em curso noutro booking |
| `in_progress` | `completed` | profissional dono | grava `completedAt`, duração real, resultado |
| `confirmed`/`in_progress` | `completed` | cliente | `confirm-completion` |
| `completed` | `disputed` | cliente | motivo |
| qualquer activo | `cancelled` | cliente/profissional/admin | conforme política |
| `confirmed` | `no_show` | profissional | cliente não compareceu |

### 8.3. Regras de transição

- Transições inválidas devolvem 409 com código estável.
- `complete` em `pending` devolve 4xx (não 500) — T10.
- `startedAt`/`completedAt` persistidos; duração real calculada.
- Métricas (P24) calculadas a partir do histórico real sem duplicações (T123): total de execuções, dentro/acima do prazo, tempo médio, atraso médio.

---

## 9. Estratégia de testes

### 9.1. Stack recomendada (já instalada)

- **API unitários:** Vitest (testes em `apps/api/test/*.test.ts`).
- **API integração:** Vitest + Supertest contra PostgreSQL real (`TEST_DATABASE_URL`).
- **Mobile unitários:** Vitest + Jest (jest-expo) para componentes.
- **E2E mobile:** a stack actual não tem framework E2E dedicado (Detox/Maestro). Recomendação: Maestro (leve, YAML, adequado a Expo) para E2E em dispositivo/emulador; manter Vitest para lógica e componentes. Não instalar sem necessidade; validar com o utilizador antes.
- **Contratos:** Vitest em `packages/contracts`.

### 9.2. Organização proposta

```
docs/testing/
├── TEST-PLAN.md            # este documento
├── BUSINESS-RULES.md       # (a criar quando houver conteúdo suficiente)
├── TEST-MATRIX.md          # (a criar)
├── TEST-DATA.md            # (a criar)
└── scenarios/
    ├── authentication.md
    ├── shared.md
    ├── client.md
    ├── professional.md
    ├── reservations.md
    ├── services.md
    └── integration.md
```

Complementares criados apenas quando houver conteúdo suficiente (evitar fragmentação).

### 9.3. Classificação dos cenários

- Smoke Tests
- Happy Path
- Negative Tests
- Boundary Tests
- Validation Tests
- Authorization Tests
- Integration Tests
- End-to-End Tests
- Regression Tests
- Concurrency Tests

### 9.4. Prioridade

- **P0:** funcionalidades críticas para o negócio (autenticação, reserva directa, ciclo de vida, disponibilidade, autorização).
- **P1:** funcionalidades importantes (pedidos/propostas, verificação, administração, notificações, pagamentos operacionais).
- **P2:** funcionalidades complementares (partilha, portefólio, métricas, geography).

---

## 10. Matriz de cobertura

### 10.1. Módulos × cenários (resumo)

| Módulo | Cenários positivos | Cenários negativos | Prioridade |
|---|---|---|---|
| Autenticação | registo válido, OTP válido, login, sessão persistente, logout | email inválido/duplicado, OTP inválido/expirado, token inválido, rota protegida | P0 |
| Perfil cliente | criar/actualizar, localização | campos inválidos, sem sessão | P1 |
| Catálogo/descoberta | listar categorias, pesquisar, filtrar, paginar | filtros inválidos, profissional não aprovado invisível | P1 |
| Perfil profissional | criar/actualizar, foto, portefólio, zonas | outro utilizador 403, não aprovado invisível | P1 |
| Disponibilidade | criar horário/excepção/bloqueio, slots | horas inválidas, sobreposição, 403 | P0 |
| Reserva directa | criar, confirmar, iniciar, concluir, cancelar, reagendar | conflito, profissional ocupado, estado inválido, 403/401 | P0 |
| Pedido/proposta | publicar, propor, aceitar, fechar | não elegível, expirada, conflito | P1 |
| Pagamento operacional | registar, confirmar, falhar | duplicado, 403 | P1 |
| Avaliação | criar em completed, listar | em estado não completed, duplicada | P1 |
| Verificação | submeter, aprovar, rejeitar | segundo pendente, 403 | P1 |
| Administração | listar, moderar, relatório, auditoria | não-admin 403 | P1 |
| Notificações | listar, contagem, marcar lida, eventos | ownership, paginação | P1 |
| Partilha | criar, listar, revogar, acesso público | expirada/revogada | P2 |
| Ficheiros | upload válido | tipo/tamanho inválido, não autenticado | P1 |
| Concorrência | reserva concorrente, provider busy, lock | duplicação | P0 |

---

## 11. Organização dos testes por Cliente e Profissional

### 11.1. Testes partilhados (Smoke/Shared)

- Abertura e carregamento da app.
- Navegação entre tabs e rotas.
- Tratamento de erros de rede (retry, mensagem).
- Gestão de sessões (persistência, expiração, logout).
- Persistência de dados após reinício.
- Permissões (acesso a rotas protegidas).
- Conectividade.
- Comportamento em background.
- Responsividade (web).
- Upload de ficheiros/imagens.

### 11.2. Testes de autenticação

**Registo:** válido; campos obrigatórios; email inválido; email duplicado; telefone inválido; password (N/A — OTP); confirmação de password (N/A); OTP válido; OTP inválido; OTP expirado; reenvio de OTP; tentativas repetidas; registo interrompido; recuperação após falha.

**Login:** credenciais válidas (OTP); password incorrecta (N/A); conta inexistente; sessão expirada; token inválido; logout; persistência da sessão; acesso a rotas protegidas.

Separar cenários por tipo de conta (customer/provider/admin) e fluxo real (OTP).

### 11.3. Testes exclusivos do Cliente

- Criar e actualizar perfil (nome, telefone, cidade, bairro, avatar).
- Configurar localização (consentimento, device/manual, revogação).
- Consultar profissionais próximos (geography reverse).
- Pesquisar profissionais (texto, categoria, cidade/bairro, raio).
- Consultar serviços, preços, duração.
- Seleccionar modalidade (apenas `salon`).
- Criar reserva (slots objecto, ignorar indisponíveis).
- Validar disponibilidade; impedir reservas em horários indisponíveis.
- Detalhe da reserva; acompanhar alterações de estado.
- Cancelar reserva (respeitando regras).
- Reagendar (slots de reagendamento).
- Consultar histórico (próximas/histórico, paginação).
- Recuperar dados após reiniciar a app.
- Publicar pedido; consultar propostas; aceitar proposta.
- Notificações (listar, abrir destino, marcar lida).
- Avaliar serviço concluído.
- Registar pagamento operacional.

### 11.4. Testes exclusivos do Profissional

- Configuração do perfil profissional (foto, bio, cidade, bairro).
- Gestão dos serviços (criar/editar, preço, duração, modalidades, fotos).
- Configuração das modalidades de atendimento.
- Gestão de disponibilidade (horários, excepções, bloqueios).
- Gestão da agenda (reservas por dia).
- Recepção de reservas.
- Aceitação e rejeição.
- Prevenção de conflitos.
- Início de atendimento (bloqueio de segundo serviço).
- Bloqueio de início fora do horário permitido (a confirmar no código — verificar).
- Banner de serviço activo; cronómetro.
- Ultrapassagem do tempo estimado.
- Finalização do serviço.
- Histórico de execução.
- Métricas de cumprimento dos tempos estimados (P24).
- Portefólio (CRUD, zonas CRUD).
- Submissão de verificação.

### 11.5. Testes exclusivos do Administrador

- Aprovar/rejeitar profissionais.
- Gestão de categorias (criar/actualizar/desactivar).
- Moderação de serviços.
- Consulta de reservas e pedidos (paginação).
- Tratamento de denúncias (tickets): criar, listar, ler, actualizar estado com nota.
- Relatório operacional.
- Auditoria.

---

## 12. Cenários de integração

Validar processos completos envolvendo as duas contas (cliente + profissional) e admin.

1. Cliente cria reserva → Backend regista → Profissional recebe/consulta → Profissional aceita → Cliente visualiza alteração → Profissional inicia → Cliente recebe alteração de estado → Profissional conclui → Sistema regista duração real → Ambos visualizam estado final.
2. Cliente publica pedido → Profissionais elegíveis recebem → Propõem → Cliente compara → Aceita uma → Reserva criada → Restantes fechadas.
3. Verificação: Profissional submete → Admin aprova → Profissional fica visível → Cliente encontra-o.
4. Pagamento: Cliente regista método → Profissional confirma → Cliente notificado.
5. Avaliação: Reserva concluída → Cliente avalia → Avaliação aparece no perfil do profissional.
6. Cancelamentos, rejeições, conflitos, alterações de disponibilidade, operações concorrentes.

---

## 13. Estratégia de dados de teste

### 13.1. Perfis de dados

- Conta de cliente (verificado).
- Conta de profissional aprovado (com serviço, preço, duração, horário, portefólio).
- Profissional com atendimento ao domicílio (fora do MVP — não testar no MVP).
- Profissional com atendimento no estabelecimento (MVP).
- Profissional com ambas (fora do MVP).
- Profissional sem disponibilidade (sem horários).
- Profissional com reserva activa (in_progress).
- Profissional com reservas sobrepostas (para teste de conflito).
- Serviços com diferentes durações e preços.
- Admin.

### 13.2. Criação e limpeza

- Usar seed idempotente (`pnpm --filter api db:seed`) para categorias e profissional demo.
- Testes de integração usam `TEST_DATABASE_URL` apontando para base dedicada (nome contém `test`); schema `public` é limpo no setup.
- Não usar dados reais de produção.
- Testes independentes, repetíveis, determinísticos; não depender da ordem de execução.
- Factories/fixtures para criar reservas/pedidos/propostas em estados específicos.

### 13.3. Isolamento

- Cada teste cria os seus próprios dados e limpa no teardown.
- Evitar partilha de estado entre testes.
- Usar transacções de teste quando possível.

---

## 14. Ambiente de testes

- **API:** Node 26.13.1, pnpm 9.12.3. Base PostgreSQL (embebida PGlite em dev, PostGIS em Docker). `TEST_DATABASE_URL` para integração.
- **Mobile:** Expo, emulador Android/iOS ou dispositivo físico. `EXPO_PUBLIC_API_URL` deve apontar para a API (IP LAN em dispositivo físico).
- **DEV_OTP=true** para testar fluxo OTP sem SMTP.
- **Variáveis:** `.env` (API) e `apps/mobile/.env` (mobile).
- **Comandos:** `pnpm --filter api test`, `pnpm --filter mobile test`, `pnpm --filter api typecheck`, `pnpm --filter mobile typecheck`.

---

## 15. Critérios de aceitação

- Cada funcionalidade identificada possui cenários de teste.
- Cada regra de negócio crítica possui pelo menos um teste positivo e um negativo.
- Fluxos de Cliente e Profissional testados separadamente.
- Fluxos de integração validam os dois perfis.
- Testes validam resultados persistidos no Backend, não apenas alterações visuais.
- Testes de autorização confirmam que um perfil não acede indevidamente a operações do outro.
- Testes independentes, repetíveis e determinísticos.
- Falhas produzem evidências úteis para diagnóstico.

---

## 16. Riscos e pontos críticos

- Reserva duplicada por concorrência (mitigado por transacção + lock T125, mas requer testes de concorrência).
- Profissional ocupado (serviço in_progress) bloqueia novo início (T124).
- Disponibilidade calculada depende de horários/excepções/bloqueios/reservas — alto risco de regressão.
- Inconsistências de contrato mobile/API (slots, propostas, reservas) — requer validação de campos.
- Estados inválidos a devolver 500 em vez de 4xx (T03/T10) — requer testes negativos.
- Profissional não aprovado visível/invisível.
- Paginação e filtros — alto risco de regressão.
- Upload de ficheiros (MIME, tamanho) — segurança.

---

## 17. Lacunas funcionais e técnicas identificadas

### 17.1. Funcionalidades não implementadas (confirmadas)

- Chat/mensagens (fora do MVP).
- Atendimento ao domicílio (fora do MVP).
- Gateway de pagamento (fora do MVP; apenas registo operacional).
- Push remoto (fora do MVP; notificações in-app).
- Favoritos, carteira/levantamentos, dashboard de negócio, comissões automáticas (fora do MVP).
- Organizações/filiais (schema existe, sem superfície de execução no MVP).

### 17.2. Inconsistências Frontend/Backend

- Slots: API devolve `{ start, end, available }`; mobile tratava como strings (T19).
- Propostas: campo `message` vs `note` (T11).
- Profissional estático em vários ecrãs P* (T26+).
- Administração quase toda estática (T32+).
- Rotas sem ficheiro: `/client/feedback` (T18).

### 17.3. Regras existentes apenas no Frontend

- Validações de formulário (react-hook-form + zod) devem ser revalidadas no backend.
- Gates de navegação por papel devem ser reforçados no backend.

### 17.4. Funcionalidades parcialmente implementadas

- Pesquisa por localização (cidade/bairro) no backend (T08).
- Paginação em todas as listas (T03/T08).
- Expiração de holds pending (T09).
- Notificações: eventos em falta (T14).

---

## 18. Roadmap de implementação dos testes

### Fase 0 — Fundação
1. Configurar ambiente de teste (TEST_DATABASE_URL, seed).
2. Testes de contrato (packages/contracts).
3. Testes unitários de utils (packages/shared).

### Fase 1 — API core (P0)
4. Autenticação (OTP, sessão, refresh, logout).
5. Autorização por perfil e propriedade.
6. Disponibilidade (horários, excepções, bloqueios, slots).
7. Reserva directa (criar, conflito, idempotência).
8. Concorrência (provider busy, lock).

### Fase 2 — API ciclo de vida (P0/P1)
9. Confirmar/rejeitar/iniciar/concluir/cancelar/reagendar.
10. Estados inválidos → 4xx.
11. Pedidos/propostas/matching/aceitação.
12. Pagamentos operacionais.
13. Verificação (submissão, decisão, notificação).
14. Administração (CRUD, moderação, tickets, relatório, auditoria).
15. Notificações (eventos, paginação, ownership).

### Fase 3 — Mobile (P1)
16. Sessão e navegação por perfil.
17. Descoberta e pesquisa.
18. Reserva directa e histórico.
19. Pedidos e propostas.
20. Notificações.
21. Pagamento.
22. Perfil profissional e onboarding.

### Fase 4 — Integração E2E (P0/P1)
23. Fluxos completos cliente↔profissional.
24. Fluxos com admin.
25. Cenários negativos e concorrência.
26. Regressão.

---

## 19. Entrega final — resumo da auditoria

### 19.1. Arquitectura e fluxos compreendidos

Monólito modular NestJS + Expo Router mobile, PostgreSQL/PostGIS, autenticação OTP, reservas com transacção e idempotência, pedidos/propostas, notificações persistidas, administração parcial.

### 19.2. Módulos e funcionalidades inventariados

16 módulos backend; ~40 ecrãs mobile MVP; 14 contratos partilhados.

### 19.3. Quantidade de cenários identificados por perfil

- Partilhados: ~10 cenários.
- Autenticação: ~18 cenários (registo + login).
- Cliente: ~25 cenários.
- Profissional: ~22 cenários.
- Admin: ~12 cenários.
- Integração: ~6 fluxos completos.
- Total estimado: ~93 cenários + variações negativas/boundary.

### 19.4. Regras de negócio críticas

Disponibilidade revalidada no backend; transacção + lock por profissional; idempotência; provider busy; completedAt persistido; avaliação apenas em completed; pagamento não confirma reserva; profissional não aprovado invisível; autorização por perfil e propriedade.

### 19.5. Lacunas e inconsistências encontradas

Ver secção 17. Principalmente: slots/propostas contract mismatch, ecrãs estáticos P*/A*, rotas sem ficheiro, paginação em falta, holds não expiram, notificações incompletas.

### 19.6. Stack de testes recomendada

Vitest (unitários + integração API com Supertest), Jest/jest-expo (mobile componentes), Maestro (E2E mobile — a validar com o utilizador antes de instalar).

### 19.7. Ordem de implementação dos testes

Fundação → API core (P0) → API ciclo de vida (P0/P1) → Mobile (P1) → Integração E2E (P0/P1) → Regressão.
