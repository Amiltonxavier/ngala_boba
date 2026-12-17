# TASK — Plano de execução para entrega do MVP

**Produto:** Ngala boba  
**Referência funcional única:** `docs/MVP.md`  
**Auditoria:** 26 de novembro de 2026  
**Actualização:** 6 de dezembro de 2026 (T37–T44; T44 leva o seed a mais de 50 registos por tabela; T49–T57, T58–T61 e T62–T70 registam as correcções reportadas em uso; T71–T72 tratam o 500 de `GET /api/v1/providers` por base desactualizada; T73 regista a falha de entrega do e-mail OTP; T74 torna accionável o arranque sobre base sem histórico de migrations; T79–T85 cobrem o esquadrinhamento de produto; T86 aplica as 7 migrations pendentes reportadas a 11 de dezembro de 2026)
**Âmbito auditado:** `apps/api`, `apps/mobile`, `packages/contracts`, `packages/shared`, `apps/api/prisma`

> Este documento é o plano de execução. Nenhuma tarefa abaixo foi implementada durante a auditoria.
>
> O plano contém **apenas** trabalho necessário para satisfazer o `docs/MVP.md`. Funcionalidades já correctas não geram tarefas. Funcionalidades fora do MVP são identificadas para remoção ou desactivação na T01.
>
> O estado de execução de T01–T35 está registado em `docs/IMPLEMENTATION-LEDGER.md`. A secção 5 contém o backlog atual de usabilidade e melhorias, com dependências e critérios próprios.

---

## 1. Resumo da auditoria

### 1.1. Método

- Leitura integral dos módulos da API, contratos partilhados, schema Prisma, seed e migrações.
- Leitura de todas as rotas e ecrãs mobile, serviços de rede, stores e regras de navegação.
- Execução da API local com a base embebida e chamadas HTTP reais aos fluxos críticos.
- Execução de `vitest` e `tsc` existentes: API com 10 testes verdes; mobile com 15 testes verdes. Nenhum destes testes cobre os fluxos E2E abaixo.

### 1.2. Evidência de runtime

| Verificação executada                                 | Resultado observado                                                                                                                                                                                             |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/categories`                              | `200` com categorias do seed                                                                                                                                                                                    |
| `GET /api/v1/providers`                               | `200`; `portfolio: []` e `photoUrl: null` fixos                                                                                                                                                                 |
| `GET /api/v1/availability/slots`                      | `200` com objectos `{ start, end, available }`                                                                                                                                                                  |
| `POST /api/v1/bookings`                               | `201`/`200`; reserva criada em `pending`                                                                                                                                                                        |
| Repetir `POST /bookings` no mesmo horário             | `409 BOOKING_SLOT_UNAVAILABLE` (prevenção de duplicados funciona)                                                                                                                                               |
| `POST /api/v1/bookings/:id/confirm`                   | `404` — endpoint não existe                                                                                                                                                                                     |
| `POST /api/v1/bookings/:id/complete` em `pending`     | `500 INTERNAL_ERROR` em vez de erro de domínio                                                                                                                                                                  |
| `POST /api/v1/payments`                               | `404` — `PaymentsModule` não está registado                                                                                                                                                                     |
| `POST /api/v1/providers/:id/verifications`            | `404` — profissional não consegue submeter verificação                                                                                                                                                          |
| `POST /api/v1/providers/:id/portfolio`                | `404` — portefólio não tem API                                                                                                                                                                                  |
| `GET /api/v1/admin/requests`                          | `404`                                                                                                                                                                                                           |
| `GET /api/v1/admin/tickets`                           | `404`                                                                                                                                                                                                           |
| Notificação ao profissional após reserva              | `booking_created` criada correctamente                                                                                                                                                                          |
| Login mobile em dispositivo físico (Expo SDK 58.0.26) | `NETWORK_ERROR` — “Não foi possível ligar à API. Num dispositivo físico, configura EXPO_PUBLIC_API_URL com o IP local do computador e /api/v1.”; `apps/mobile/.env` usa loopback `http://localhost:3001/api/v1` |
| Perfil do profissional (`P20`)                        | Sem opção “Terminar sessão”; só `C30` a tem                                                                                                                                                                     |
| Tab bar em dispositivo com indicador inferior         | Barra deixa uma faixa da cor do canvas entre o fim da barra e o bordo do ecrã (`DesignScreen` aplica o inset inferior ao ecrã inteiro)                                                                          |
| Criar serviço (`P07`)                                 | Sem campo de fotografias; `Service` não tem fotos (só `Provider.photoUrl` e portefólio do profissional)                                                                                                         |
| Categoria em `P07`                                    | 5 categorias de topo apresentadas como chips num `flex-wrap`; não há select (as 45 subcategorias existem na base, mas `GET /categories` devolve só as de topo)                                                  |
| Seed (`prisma/seed.ts`)                               | 2 utilizadores, 1 profissional, 1 serviço, 2 itens de portefólio, 6 horários; reservas, pagamentos, avaliações, pedidos, propostas, notificações e denúncias não existem                                        |
| Navegação entre tabs                                  | Cada ecrã monta a sua própria `TabBar` dentro de `DesignScreen` e a tab usa `router.replace`; o layout é um `Stack` sem shell persistente, pelo que a ecrã inteira (incluindo menu) volta a montar e a carregar |
| Menu do profissional                                  | 4 itens (`P06`, `P14`, `P10`, `P20`); “Adicionar serviço” é um botão em `P06`                                                                                                                                   |

### 1.3. Conclusão

A base técnica está funcional: autenticação OTP, sessões, perfis, catálogo, criação de reservas com idempotência, pedidos, propostas, avaliações e notificações persistidas existem. Porém, o MVP **não é entregável no estado actual**:

1. **O ciclo da reserva está interrompido**: o profissional não tem endpoint para confirmar a reserva; `confirm` só é chamado pelo módulo de pagamentos, que não está registado. Sem confirmação, `complete` falha e a avaliação nunca é desbloqueada.
2. **O onboarding do profissional está interrompido**: não existe endpoint para submeter a verificação. A fila de aprovação da administração nunca recebe processos, e um profissional novo nunca fica visível publicamente.
3. **A aplicação do profissional é 100% estática**: nenhum ecrã `P*` consome a API.
4. **A administração está quase toda estática**: apenas `A01` consome a API.
5. **O portefólio e as imagens não existem**: a API devolve `portfolio: []`/`photoUrl: null` e não há upload nem armazenamento.
6. **A pesquisa não cumpre o MVP**: sem filtro por localização, sem filtros na UI e sem paginação.
7. **O contrato de horários está quebrado**: a API devolve objectos e o mobile trata-os como strings.
8. **Pagamentos e denúncias não existem**: módulo de pagamentos não registado; não há API de denúncias.
9. **Existem rotas e tab bars que rebentam**: `C47`, `P05`, `P17` e `A11` não estão na allowlist, mas são usadas nas tab bars.
10. **O registo termina numa rota inexistente**: `/client/feedback` não tem ficheiro de rota.

### 1.4. Matriz de requisitos do MVP

Legenda: **OK** funcional · **PARCIAL** existe mas incompleto · **ERRO** comportamento incorrecto · **AUSENTE** não implementado · **FORA** fora do MVP.

#### 3.1. Aplicação do cliente

| Requisito                          | Estado        | Evidência                                                                                                                       | Tarefas            |
| ---------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1. Criar conta e gerir perfil      | PARCIAL       | Registo/OTP e `PATCH /auth/me` funcionam; `C29` mostra dados fixos; registo navega para rota inexistente; avatar não é editável | T18, T20           |
| 2. Consultar categorias e serviços | PARCIAL       | `GET /categories` e `GET /services` funcionam; seed não corresponde às categorias do MVP                                        | T02, T08, T21      |
| 3. Pesquisar e filtrar             | PARCIAL       | Só `q` e `categoryId`; localização não é enviada; `C33` está estático e sem rota; sem paginação                                 | T08, T21           |
| 4. Perfis e portefólios            | PARCIAL       | Perfil público e serviços funcionam; portefólio vazio e foto nula por hardcode                                                  | T06, T21           |
| 5. Reserva directa                 | PARCIAL       | Criação com idempotência e conflito funcionam; não há confirmação pelo profissional                                             | T09, T10, T22      |
| 6. Publicar pedido                 | OK            | `POST /requests` e `C19`–`C21` funcionam                                                                                        | T11, T23           |
| 7. Receber/consultar propostas     | PARCIAL       | API e `C23` funcionam; campo `message` não é renderizado (mobile espera `note`); profissional não recebe aviso de novo pedido   | T11, T14, T23      |
| 8. Escolher proposta e acompanhar  | PARCIAL       | `accept` cria reserva automaticamente confirmada, sem validar disponibilidade; acompanhamento sem histórico                     | T09, T10, T11, T22 |
| 9. Histórico de pedidos/reservas   | AUSENTE/ERRO  | Abas “Histórico”/“Concluídos” estáticas; API lista tudo sem filtro nem paginação                                                | T10, T22, T23      |
| 10. Notificações                   | AUSENTE na UI | API lista notificações; `C28` é estática; faltam eventos de confirmação e verificação                                           | T14, T24           |
| 11. Avaliar serviço concluído      | ERRO          | API e `C31` correctos, mas inalcançável porque a reserva nunca passa a `confirmed`                                              | T10, T22           |

#### 3.2. Aplicação do profissional

| Requisito                             | Estado        | Evidência                                                                              | Tarefas       |
| ------------------------------------- | ------------- | -------------------------------------------------------------------------------------- | ------------- |
| 1. Conta e submissão para verificação | AUSENTE       | Registo cria sempre `customer`; não há endpoint de submissão; `P03` estático           | T05, T26      |
| 2. Criar/actualizar perfil            | AUSENTE na UI | `POST/PATCH /providers` existem; `P02`/`P20` estáticos                                 | T06, T27      |
| 3. Portefólio                         | AUSENTE       | Sem CRUD, sem upload, resposta pública fixa em `[]`                                    | T06, T27      |
| 4. Serviços, preços e duração         | PARCIAL       | API `POST/PATCH /services` funcional; `P06`/`P07` estáticos                            | T27           |
| 5. Horários e zonas                   | PARCIAL       | `Schedule` tem leitura/escrita; sem excepções, bloqueios nem zonas; UI estática        | T07, T28      |
| 6. Receber/consultar pedidos          | PARCIAL       | `GET /requests/inbox` funcional; sem notificação de novo pedido; UI estática           | T11, T14, T29 |
| 7. Enviar propostas                   | PARCIAL       | `POST /requests/:id/proposals` funcional; sem lista de propostas enviadas; UI estática | T11, T29      |
| 8. Gerir reservas                     | AUSENTE       | Sem endpoint de confirmação; UI estática                                               | T10, T30      |
| 9. Confirmar conclusão                | ERRO          | `complete` existe mas inalcançável e devolve 500 em estados inválidos                  | T10, T30      |
| 10. Histórico e notificações          | AUSENTE       | `P24` sem rota; não existe ecrã de notificações do profissional                        | T30, T31      |

#### 4–8. Regras, pagamentos e requisitos técnicos

| Requisito                               | Estado    | Evidência                                                                                                                   | Tarefas       |
| --------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 5 categorias iniciais                   | ERRO      | Seed cria Cabelo/Unhas/Beleza/Bem-estar/Moda                                                                                | T02           |
| Apenas profissionais aprovados          | PARCIAL   | Listagens filtram `isVerified`, mas `POST /bookings` não valida profissional aprovado                                       | T05, T09      |
| Preço e duração visíveis                | OK        | Catálogo e serviços devolvem ambos                                                                                          | —             |
| Horários/zonas considerados             | ERRO      | Criação de reserva não valida horários, excepções, bloqueios nem zona                                                       | T09           |
| Reserva confirmada após disponibilidade | ERRO      | Não há confirmação; proposta aceite fica `confirmed` automaticamente                                                        | T09, T10, T11 |
| Cliente vê propostas antes de escolher  | OK        | `GET /requests/:id` devolve propostas ao dono                                                                               | —             |
| Avaliação associada a serviço concluído | OK na API | `POST /reviews` exige `completed`                                                                                           | —             |
| Denúncias tratadas pela administração   | AUSENTE   | `SupportTicket` existe, sem endpoints nem UI; `A09/A12/A16` sem rota                                                        | T13, T33      |
| Permissões administrativas              | PARCIAL   | `RolesGuard` funciona; não há operações administrativas completas; `PATCH /providers` rejeita admin por verificação de dono | T03, T13, T32 |
| Autenticação e sessões                  | OK        | OTP, JWT, sessão persistida, refresh e logout funcionam                                                                     | —             |
| Autorização por perfil                  | PARCIAL   | API correcta na maioria; mobile com gates e entrada incorrectos                                                             | T18           |
| Protecção de dados e acessos            | PARCIAL   | Falta armazenamento de ficheiros e validação de propriedade em horários/portefólio                                          | T04, T06, T07 |
| Persistência dos fluxos                 | OK        | Schema cobre os fluxos                                                                                                      | —             |
| Imagens de perfil/portefólio            | AUSENTE   | Sem upload, sem storage, sem URLs públicas                                                                                  | T04, T06      |
| Pesquisa por categoria/localização      | PARCIAL   | Categoria funciona; localização (cidade/bairro) não filtra                                                                  | T08           |
| Paginação e carregamento progressivo    | AUSENTE   | `take: 100/200` fixo em todas as listas                                                                                     | T03, T08      |
| Prevenção de reservas duplicadas        | PARCIAL   | Conflito de horário funciona; holds pendentes nunca expiram                                                                 | T09           |
| Erros e conectividade                   | PARCIAL   | `httpClient` trata rede; API devolve 500 em erros de negócio                                                                | T03, T19      |
| Notificações de pedidos/reservas        | PARCIAL   | Persistidas, mas UI estática e eventos em falta                                                                             | T14, T24, T31 |
| Registo/monitorização de erros          | AUSENTE   | Pino existe; `SENTRY_DSN` não é usado; faltam dependências/telemetria                                                       | T15           |
| Backups e recuperação                   | AUSENTE   | Sem script, política ou teste de restauro                                                                                   | T16           |

#### 10. Critérios de conclusão

Todos os critérios são cobertos pelas tarefas indicadas; a verificação final é a T34.

| Critério do MVP                                                                   | Tarefas            |
| --------------------------------------------------------------------------------- | ------------------ |
| Cliente cria conta e gere perfil                                                  | T18, T20           |
| Cliente consulta categorias, pesquisa e filtra                                    | T02, T08, T21      |
| Cliente consulta perfis e portefólios aprovados                                   | T06, T21           |
| Cliente solicita reserva directa                                                  | T09, T10, T22      |
| Cliente publica pedido, recebe e selecciona proposta                              | T11, T23           |
| Cliente acompanha, consulta histórico e recebe notificações                       | T10, T14, T22, T24 |
| Cliente avalia serviço concluído                                                  | T10, T22           |
| Profissional regista-se e submete verificação                                     | T05, T26           |
| Administração aprova/rejeita profissionais                                        | T05, T32           |
| Profissional gere perfil, portefólio, serviços, preços, duração, horários e zonas | T06, T07, T27, T28 |
| Profissional recebe pedidos, envia propostas, gere reservas e conclui serviços    | T10, T11, T29, T30 |
| Administração gere catálogo, consulta pedidos/reservas e trata denúncias          | T13, T33           |
| Registo de método, valor acordado e confirmação de pagamento                      | T12, T25, T30      |
| Relatórios operacionais básicos                                                   | T13, T33           |
| Acessos protegidos por autenticação e permissões                                  | T03, T18           |
| Erros tratados e reservas duplicadas evitadas                                     | T03, T09, T19      |

### 1.5. Funcionalidades fora do MVP

As seguintes superfícies existem no código e devem ser removidas ou desactivadas na T01. Não devem receber tarefas de implementação.

| Superfície                                                                                            | Localização                                      | Acção                                                                                |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| App de estabelecimentos/negócio (`E01`–`E12`)                                                         | `apps/mobile/src/features/(business)`, JSON `E*` | Remover ecrãs e referências; manter JSON apenas como referência de design            |
| Perfil de estabelecimento `C12`                                                                       | `features/(client)/c12`                          | Remover do fluxo (MVP só tem profissional)                                           |
| Chat/mensagens `C24`, `C47`, `C55`–`C57`, `P16`                                                       | ecrãs e tab bar                                  | Remover; chat está fora do MVP                                                       |
| Favoritos `C27`                                                                                       | ecrã e navegação                                 | Remover                                                                              |
| Atendimento ao domicílio `C54` e textos de domicílio                                                  | ecrãs e cópias                                   | Remover/ajustar para “no estabelecimento”                                            |
| Carteira/levantamentos `P17`, `P18`, `P23`                                                            | ecrãs                                            | Remover                                                                              |
| Dashboard de negócio `P05`                                                                            | ecrã e tab bar                                   | Remover                                                                              |
| Comissões/taxas automáticas `A10`, `A15`, `payments/finance`                                          | ecrãs e API                                      | Desactivar; comissão é controlo manual, não módulo do MVP                            |
| Estabelecimentos na administração `A04`                                                               | ecrã                                             | Remover                                                                              |
| Gateway Multicaixa/`C17`, comprovativo `C39`, `C44`                                                   | ecrãs                                            | Remover o fluxo automático; o MVP só regista método/valor/confirmação operacional    |
| Ecrãs duplicados/estados sem rota (`C32`, `C34`–`C36`, `C40`, `C42`, `C48`–`C50`, `C53`, `C58`–`C60`) | `features/(client)`                              | Remover rotas/ecrãs duplicados; preservar apenas componentes de estado reutilizáveis |
| Avaliações do profissional `P19`                                                                      | ecrã                                             | Remover; não é requisito do MVP                                                      |
| Push remoto                                                                                           | `expo-notifications`                             | Desactivar plugin/dependência não utilizada; MVP exige notificações in-app           |
| Organizações/filiais e regras de comissão                                                             | schema Prisma                                    | Sem superfície de execução; não criar endpoints nem migrações nesta entrega          |

---

## 2. Regras de execução

- Executar por ordem de ID. Uma tarefa só começa quando todas as dependências estiverem concluídas e verificadas.
- A API é a fonte de verdade dos contratos. O mobile consome `packages/contracts`; não duplicar tipos nem usar `as` para esconder divergências.
- Nenhuma tarefa pode introduzir funcionalidade fora do `docs/MVP.md`.
- Não manter ecrãs estáticos com dados de demonstração em fluxos do MVP. Dados fixos só são aceitáveis em componentes de estado (vazio/erro/carregamento).
- Preservar os layouts existentes; não criar ecrãs em JSON. Os ecrãs são `.tsx` e devem reutilizar componentes de `shared/components` e `shared/ui`.
- Toda a lista pública nova deve ser paginada.
- Toda a operação crítica deve validar propriedade/perfil e devolver erro de domínio 4xx com código estável.
- Critérios de conclusão devem ser comprovados com chamadas HTTP, execução da app ou testes automatizados; não basta o ficheiro existir.

---

## 3. Fases e tarefas

### Fase 0 — Preparação, âmbito e contratos

#### T01 — Remover ou desactivar tudo o que está fora do MVP

- **Âmbito:** mobile (principal), api (pontos indicados)
- **Descrição:** Remover/desactivar as superfícies da tabela 1.5. Eliminar ficheiros de ecrãs sem uso, respectivas rotas e referências de navegação. Corrigir as tab bars para conter apenas rotas do MVP: cliente sem “Mensagens” (C47); profissional com `P06`, `P10`, `P14` e `P20` (sem `P05`/`P17`); administração com `A01`, `A06` e `A02` (sem `A11` até à T33). Actualizar `routes.ts` e os testes de rotas/design. Remover do `app.module.ts` qualquer módulo fora do MVP e retirar `providerFinance`/comissões do runtime. Desactivar `expo-notifications` (plugin/dependência) enquanto não houver push no MVP. Não apagar os JSON de design `E*`; mantê-los apenas como referência, sem importação em runtime.
- **Critério de conclusão:**
  - Nenhuma rota, tab bar ou `router.push` referencia `E*`, `C12`, `C24`, `C27`, `C32`, `C47`, `C54`–`C57`, `P05`, `P16`–`P18`, `P23`, `A04`, `A10`, `A15`.
  - `routeFor` rejeita todos os códigos fora do conjunto MVP e aceita os ecrãs que permanecem.
  - Tocar em cada item de tab bar abre uma rota existente (sem excepção).
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
  - `GET /api/v1/payments/finance` deixa de existir ou fica explicitamente desactivado.
- **Dependências:** nenhuma.

#### T02 — Alinhar seed e catálogo inicial com as categorias do MVP

- **Âmbito:** api
- **Descrição:** Substituir as categorias do seed pelas cinco do `docs/MVP.md`: “Barbearia e cuidados masculinos”, “Cabeleireiro, penteados e tranças”, “Manicure e pedicure”, “Aplicação e manutenção de perucas”, “Maquilhagem e preparação para eventos”. Ajustar subcategorias e o profissional de demonstração (categoria, serviço, portefólio mínimo, horários). Garantir seed idempotente. Não criar regras de comissão.
- **Critério de conclusão:**
  - Seed numa base limpa cria exactamente as cinco categorias activas de topo com os nomes do MVP.
  - `GET /api/v1/categories` devolve as cinco categorias.
  - O profissional de demonstração fica aprovado, com serviço, preço, duração, horário e portefólio.
  - Executar o seed duas vezes não duplica registos.
- **Dependências:** nenhuma.

#### T03 — Normalizar erros, validações, permissões e paginação na API

- **Âmbito:** api
- **Descrição:** Substituir todos os `throw new Error(...)` de regras de negócio por `AppError`/`Errors` com código e status adequados (409 para conflito, 400 para validação, 403 para permissão, 404 para ausência). Corrigir o filtro de excepções para nunca expor 500 em rejeições de domínio. Aplicar paginação (`limit`/`cursor`) e meta (`nextCursor`, `total` quando aplicável) às listas de serviços, profissionais, reservas, pedidos, propostas, notificações e administração. Adicionar validação de query obrigatória e de UUID. Corrigir `PATCH /providers/:id` para não rejeitar administradores por engano e garantir que só o dono (ou admin) altera o perfil.
- **Critério de conclusão:**
  - Reserva em estado inválido, cancelamento repetido, reagendamento inválido, proposta duplicada e serviço inexistente devolvem 4xx com código estável; nenhum devolve `INTERNAL_ERROR`.
  - `GET /bookings?limit=2&cursor=...`, `GET /providers`, `GET /services`, `GET /requests`, `GET /notifications` devolvem `meta.nextCursor` (ou `null`) e respeitam o limite.
  - Query inválida devolve `VALIDATION_ERROR` com campo.
  - Um administrador consegue executar uma actualização permitida sem receber 403 indevido.
- **Dependências:** nenhuma.

#### T04 — Infra-estrutura de ficheiros e imagens

- **Âmbito:** api
- **Descrição:** Implementar upload autenticado para imagens de perfil, portefólio e documentos de verificação. Validar MIME (JPEG/PNG/WebP), tamanho máximo e extensão; gerar chave única; guardar em armazenamento configurável por ambiente (S3-compatible ou disco local em desenvolvimento); persistir `File` e devolver URL pública. Garantir que só o dono associa a URL ao seu perfil/portefólio/verificação.
- **Critério de conclusão:**
  - `POST /files` autenticado devolve `{ id, url, mimeType, sizeBytes }`.
  - Ficheiro inválido (tipo/tamanho) devolve 4xx.
  - Utilizador não autenticado recebe 401; outro utilizador não consegue reutilizar a chave de outrem.
  - A URL devolvida é acessível e o registo `File` existe na base.
  - Variáveis de armazenamento documentadas em `.env.example`.
- **Dependências:** T03.

---

### Fase 1 — API: identidade, verificação e perfil profissional

#### T05 — Submissão e decisão de verificação do profissional

- **Âmbito:** api
- **Descrição:** Criar `POST /providers/:id/verifications` (apenas o dono) com `documentType` e `documentUrl` validados pela T04. Estado inicial `pending`; impedir mais de um processo pendente; permitir nova submissão após rejeição. Completar a decisão administrativa: aprovar marca `Provider.isVerified = true`; rejeitar mantém `false` e guarda o motivo; ambas registam auditoria e enviam notificação ao profissional. Incluir o motivo de rejeição na resposta de consulta do profissional.
- **Critério de conclusão:**
  - Profissional autenticado submete documento e recebe 201; o processo aparece em `GET /admin/verifications/pending`.
  - Aprovação torna o profissional visível em `GET /providers` e notifica-o.
  - Rejeição mantém-no invisível, notifica-o e permite nova submissão.
  - Dono diferente recebe 403; segundo processo pendente recebe 409.
  - A decisão fica em `AuditLog`.
- **Dependências:** T04.

#### T06 — Perfil profissional, fotografia, portefólio e zonas de atendimento

- **Âmbito:** api
- **Descrição:** Passar a devolver `photoUrl` e `portfolio` reais nas respostas pública e privada. Aceitar `photoUrl` no `PATCH /providers/:id`. Criar CRUD de portefólio (`GET/POST/PATCH/DELETE /providers/:id/portfolio`) e CRUD de zonas de atendimento (`GET/POST/PATCH/DELETE /providers/:id/locations`) com validação de propriedade. Remover o hardcode `portfolio: []`/`photoUrl: null`.
- **Critério de conclusão:**
  - Profissional adiciona foto e itens de portefólio; `GET /providers/:id` devolve-os.
  - Profissional adiciona/remove zonas; a resposta pública reflecte-as.
  - Outro utilizador recebe 403 em todas as escritas.
  - Profissional não aprovado continua invisível na listagem pública.
- **Dependências:** T04, T05.

#### T07 — Horários, excepções e bloqueios de disponibilidade

- **Âmbito:** api
- **Descrição:** Completar a gestão de disponibilidade: listar horários do próprio profissional (sem expor dados privados a outros profissionais), criar/actualizar/remover horários semanais, criar/remover excepções por data (`ScheduleException`) e bloqueios de período (`TimeBlock`). Validar horas (`HH:MM`, início < fim), sobreposições e propriedade. A disponibilidade calculada (`GET /availability/slots`) deve usar horários, excepções, bloqueios e reservas activas.
- **Critério de conclusão:**
  - Profissional cria horário semanal, marca um dia como não útil, cria um bloqueio e remove-o.
  - `GET /availability/slots` reflecte cada alteração imediatamente.
  - Profissional diferente recebe 403 ao alterar; leitura de horários alheios não expõe dados privados.
  - Horário inválido/sobreposto devolve 4xx com código.
- **Dependências:** T03.

#### T08 — Pesquisa, filtros e paginação do catálogo público

- **Âmbito:** api
- **Descrição:** Completar `GET /providers` e `GET /services` com pesquisa por texto, categoria, cidade, bairro, raio/distância e modalidade `salon`; devolver apenas profissionais aprovados e serviços activos de profissionais aprovados. Incluir `photoUrl`, portefólio resumido, rating/reviewCount e preço mínimo. Paginar com `limit`/`cursor` e `meta`. Paginar também `GET /providers/:id/reviews`.
- **Critério de conclusão:**
  - `GET /providers?city=Luanda&neighborhood=Talatona&categoryId=...&q=...&limit=...&cursor=...` filtra e pagina correctamente.
  - Profissional não aprovado e serviço inactivo nunca aparecem.
  - `GET /services` aplica os mesmos filtros de localização via profissional.
  - A resposta de cada item inclui foto e portefólio (ou lista vazia real).
  - Reviews do profissional são paginadas.
- **Dependências:** T06, T03.

---

### Fase 2 — API: reservas, propostas, pagamentos e administração

#### T09 — Consistência de disponibilidade na contratação

- **Âmbito:** api
- **Descrição:** Validar, no `POST /bookings`, no reagendamento e na aceitação de proposta: profissional aprovado, serviço activo, modalidade `salon`, horário dentro de janela semanal, ausência de excepção de não-trabalho, ausência de bloqueio, ausência de sobreposição e zona de atendimento compatível. Expirar holds/reservas `pending` não confirmados (por leitura e/ou job) para libertar horários. Manter a transacção e a chave de idempotência.
- **Critério de conclusão:**
  - Reserva fora do horário, em dia bloqueado ou em zona fora do raio devolve 409/422 com código.
  - Reserva concorrente no mesmo intervalo continua a impedir duplicação.
  - Reserva `pending` expirada liberta o horário em `GET /availability/slots`.
  - Profissional não aprovado ou serviço inactivo não pode ser reservado via API directa.
- **Dependências:** T07, T08.

#### T10 — Ciclo de vida completo da reserva

- **Âmbito:** api
- **Descrição:** Adicionar `POST /bookings/:id/confirm` (profissional dono ou admin) e `POST /bookings/:id/reject` (ou usar cancelamento com motivo) para reservas `pending`. Confirmar apenas depois de revalidar disponibilidade. Notificar o cliente em confirmação, rejeição, cancelamento e reagendamento. Corrigir `complete` para exigir `confirmed`/`in_progress`, devolver erro de domínio em estados inválidos e notificar o cliente. Garantir que cancelar/reagendar usa máquina de estados e histórico. Listar com filtros (`status`, `upcoming|history`) e paginação; detalhe deve incluir `serviceId`, `providerId`, pagamento, avaliação e histórico. Suportar reagendamento de reservas criadas por proposta (sem `serviceId`) usando a duração registada.
- **Critério de conclusão:**
  - Profissional confirma reserva `pending`; cliente recebe notificação; estado passa a `confirmed`.
  - Cliente não consegue confirmar a própria reserva.
  - `complete` em `pending` devolve 4xx; em `confirmed` passa a `completed` e notifica.
  - `GET /bookings?status=completed&limit=...` e filtro de histórico funcionam.
  - Reserva de proposta pode ser reagendada e cancelada.
  - Transições inválidas devolvem 409 com código estável.
- **Dependências:** T09.

#### T11 — Pedidos, matching e propostas

- **Âmbito:** api
- **Descrição:** Corrigir o matching para usar categoria, cidade/bairro do pedido e zonas de atendimento do profissional (não coordenadas fixas de Luanda), respeitando disponibilidade na data desejada, e registar os candidatos elegíveis. A entrega das notificações de pedido é tratada na T14. Expor `GET /proposals` (propostas enviadas pelo profissional) e `GET /requests/:id/proposals` quando aplicável. Harmonizar o campo de mensagem (`message`) com o mobile. Na aceitação: validar disponibilidade, preço, duração e estado da proposta; criar reserva com a duração correcta; fechar as restantes propostas; tratar proposta expirada/closed. A rejeição actualiza o estado para que o profissional a possa consultar.
- **Critério de conclusão:**
  - Pedido em Talatona aparece no inbox dos profissionais com zona compatível e gera candidato elegível; profissional fora da zona não aparece.
  - Profissional não elegível não consegue propor (403).
  - Cliente vê `message`, preço e horário na proposta.
  - Aceitar cria reserva consistente com a disponibilidade e fecha as demais.
  - A lista de propostas enviadas mostra estados `pending/accepted/rejected/expired/closed`.
- **Dependências:** T09, T10.

#### T12 — Registo operacional de pagamentos

- **Âmbito:** api
- **Descrição:** Registar o `PaymentsModule` no `AppModule` e reformular o serviço: o MVP **não processa pagamentos**. O cliente registra o método (`cash`/`multicaixa_express`) e o valor acordado; o profissional/admin confirma operacionalmente o pagamento (`pending` → `paid`) ou regista falha. Não confirmar automaticamente a reserva. Impedir duplicados por reserva. Incluir método/status/valor no detalhe da reserva. Remover `providerFinance`/comissões do MVP.
- **Critério de conclusão:**
  - `POST /payments` cria registo para reserva do cliente com valor total acordado; duplicado devolve 409.
  - `PATCH /payments/:id/confirm` (profissional dono/admin) marca `paid` e notifica o cliente.
  - A reserva mantém o estado que o profissional definiu; o pagamento não a confirma sozinho.
  - Cliente de outra reserva recebe 403.
  - `GET /bookings/:id` inclui pagamento.
- **Dependências:** T10, T03.

#### T13 — Operações administrativas em falta

- **Âmbito:** api
- **Descrição:** Adicionar: listagem administrativa de pedidos; actualização/desactivação de categorias; moderação/desactivação de serviços; denúncias (`POST /support-tickets` autenticado, `GET /admin/tickets`, `GET /admin/tickets/:id`, `PATCH /admin/tickets/:id` para estado e decisão com auditoria); relatório operacional básico (reservas por estado, serviços concluídos, valor acordado, profissionais pendentes/aprovados, pedidos/propostas). Todas as rotas sob `@Protected("admin")`.
- **Critério de conclusão:**
  - Administrador lista pedidos e reservas com paginação.
  - Actualiza/desactiva categoria e serviço; deixam de aparecer no catálogo público.
  - Cria/consulta/actualiza denúncia com estado e nota; decisão fica em auditoria.
  - Relatório devolve valores conferíveis contra a base.
  - Utilizador não-admin recebe 403 em todas as rotas.
- **Dependências:** T03, T10, T11.

#### T14 — Cobertura completa de notificações

- **Âmbito:** api
- **Descrição:** Consolidar as notificações num único ponto de criação: impedir duplicados, garantir destinatário e actor correctos, paginar a listagem, manter contagem de não lidas e marcação de leitura com ownership. Verificar os eventos já emitidos nas T05/T10/T11/T12 e completar as lacunas: pedido publicado para profissionais elegíveis, proposta rejeitada, verificação aprovada/rejeitada e pagamento confirmado. Não notificar o próprio actor e não introduzir push remoto.
- **Critério de conclusão:**
  - Cada evento coberto (reserva, pedido, proposta, verificação e pagamento) gera exactamente uma notificação para o destinatário esperado.
  - O actor não recebe notificação da sua própria acção.
  - `GET /notifications` pagina; `unread-count` e `PATCH /:id/read` funcionam apenas sobre notificações do utilizador.
  - Teste de integração cobre todos os eventos.
- **Dependências:** T05, T10, T11, T12.

#### T15 — Observabilidade, erros e auditoria

- **Âmbito:** api
- **Descrição:** Implementar captura centralizada de erros e operações críticas. Configurar monitorização de erros por DSN/endpoint de ambiente (Sentry ou OTLP já suportado pela infra), com `requestId`/utilizador e sem dados sensíveis. Auditar operações administrativas e de estado crítico (verificação, papéis, categoria/serviço, pagamento, reserva). Garantir que erros 4xx não são registados como falhas internas e que 5xx têm stack.
- **Critério de conclusão:**
  - Um erro 5xx induzido é capturado com identificador de pedido e rota, sem segredos.
  - Aprovação de verificação, alteração de papel, desactivação de catálogo e confirmação de pagamento geram `AuditLog`.
  - Logs de erro de negócio aparecem como 4xx, não como 500.
  - Variáveis de configuração documentadas.
- **Dependências:** T03.

#### T16 — Backups e recuperação

- **Âmbito:** api/infra
- **Descrição:** Criar script e procedimento de backup/restauro da base PostgreSQL, com retenção e verificação. Documentar no runbook e testar o restauro numa base limpa.
- **Critério de conclusão:**
  - Script gera dump consistente a partir da base semeada.
  - Restauro numa base limpa reproduz categorias, utilizadores, profissionais, serviços e reservas.
  - Procedimento e periodicidade documentados; comando repetível em CI/local.
- **Dependências:** T02.

#### T17 — Testes de integração dos fluxos críticos da API

- **Âmbito:** api
- **Descrição:** Criar suite com base PostgreSQL real (definida por `TEST_DATABASE_URL`) cobrindo: OTP/sessão/refresh/logout; permissões por perfil; submissão/aprovação/rejeição de verificação; criação/confirmação/conclusão/cancelamento/reagendamento de reserva; conflito e idempotência; pedido → matching → proposta → aceite → reserva; pagamento; avaliação; paginação; denúncias. Validar também a forma dos contratos consumidos pelo mobile (nomes de campos, tipos, datas, valores).
- **Critério de conclusão:**
  - `pnpm --filter api test` executa a suite de integração contra Postgres e passa.
  - Existem casos negativos para 401/403/409/422.
  - O contrato de slots, propostas e reservas coincide com os tipos usados no mobile.
- **Dependências:** T05–T14.

---

### Fase 3 — Mobile: fundação e aplicação do cliente

#### T18 — Sessão, entrada e navegação por perfil

- **Âmbito:** mobile
- **Descrição:** Corrigir a entrada da aplicação: `app/index.tsx` deve redireccionar conforme sessão e papel (`customer` → C07, `provider` → área profissional, `admin` → A01, sem sessão → C01). Corrigir o fluxo de registo para uma rota existente (criar `app/client/feedback.tsx` ou redireccionar para C05). Após criação do perfil profissional, actualizar a sessão com `GET /auth/me` para o gate reconhecer `provider`. Ajustar `RoleRouteGate` para redireccionar cada papel ao seu próprio início. Fazer o logout de `C30` chamar `authService.signOut`.
- **Critério de conclusão:**
  - Sem sessão, a app abre em C01; cliente autenticado em C07; profissional em P06/P14; admin em A01.
  - Registar conta conduz ao ecrã de verificação OTP, não a rota inexistente.
  - Criar perfil profissional muda a área acessível sem reiniciar a app.
  - “Terminar sessão” apaga sessão local e chama `/auth/logout`; volta a C01.
  - Nenhum gate entra em ciclo de redireccionamento.
- **Dependências:** T01, T05.

#### T19 — Camada de dados mobile, contratos e estados

- **Âmbito:** mobile
- **Descrição:** Alinhar tipos e serviços com os contratos reais: corrigir slots para `{ start, end, available }`; remover casts que mascaram divergências; normalizar respostas paginadas; implementar hook de carregamento progressivo; padronizar estados de carregamento, vazio, erro de rede e retry. Reutilizar `ErrorMessage`/`Banner`/componentes de estado. Documentar `EXPO_PUBLIC_API_URL`.
- **Critério de conclusão:**
  - `tsc` passa sem casts inseguros nos fluxos do MVP.
  - Listas usam paginação e carregam mais resultados.
  - Falha de rede mostra mensagem com retry e não ecrã branco.
  - Slots são consumidos como objectos e apenas os `available: true` são seleccionáveis.
- **Dependências:** T03, T08.

#### T20 — Perfil e sessão do cliente

- **Âmbito:** mobile
- **Descrição:** Ligar `C29` a `GET /auth/me`/sessão (nome, e-mail, telefone, cidade, bairro, avatar), `C41` a `PATCH /auth/me` (incluindo avatar quando disponível) e `C30` ao logout real. Remover definições sem funcionalidade (idioma, eliminar conta, toggles não persistidos) ou desactivá-las visualmente. Não inventar gestão de conta fora do MVP.
- **Critério de conclusão:**
  - `C29` mostra os dados reais do utilizador autenticado.
  - Editar nome/telefone/cidade/bairro persiste e sobrevive a reload.
  - Logout funciona e limpa o estado.
  - Nenhum controlo visível promete funcionalidade inexistente.
- **Dependências:** T18, T19.

#### T21 — Descoberta, pesquisa, filtros e perfil público

- **Âmbito:** mobile
- **Descrição:** Substituir dados fixos: `C07` lista profissionais reais aprovados; `C08` envia texto e localização; `C09`/`C10` aplicam categoria, cidade/bairro, raio e paginação; `C33` (reactivada como filtros do MVP) aplica e limpa filtros; `C11` mostra foto, portefólio, avaliações e serviços reais; `C13` consome avaliações paginadas; `C14` mantém detalhe do serviço. Garantir que o cartão de profissional de `C07` navega com `providerId`.
- **Critério de conclusão:**
  - Home apresenta profissionais da API; nenhum cartão é estático.
  - Pesquisa por texto/categoria/cidade devolve resultados filtrados; paginação carrega mais.
  - Filtros aplicados em `C33` reflectem-se em `C10` e podem ser limpos.
  - `C11` mostra portefólio e foto reais; “Ver avaliações” abre `C13` com dados do profissional.
  - Estados vazio/erro funcionam.
- **Dependências:** T08, T19, T20.

#### T22 — Reserva directa, histórico e avaliação

- **Âmbito:** mobile
- **Descrição:** Completar o fluxo: `C15` consome slots objecto, ignora indisponíveis e permite escolher data; `C16` cria reserva com idempotência; `C18` mostra estado real; `C25` separa “Próximas” e “Histórico” com dados reais e paginação; `C26` mostra detalhe, pagamento, estado e acção de avaliação quando `completed`; `C37` cancela; `C51` reagenda respeitando slots e reservas de proposta; `C31` avalia apenas concluídas e fica acessível a partir de `C26`/notificação. Ajustar cópias para “no estabelecimento”.
- **Critério de conclusão:**
  - Reserva completa em dispositivo contra a API: serviço → data/hora → resumo → criada.
  - Horários indisponíveis não são seleccionáveis; reserva duplicada mostra erro claro.
  - Reserva confirmada pelo profissional aparece em “Próximas”; concluída passa a “Histórico”.
  - Cancelar e reagendar actualizam o detalhe.
  - Avaliação só é possível em `completed` e fica visível no perfil do profissional.
- **Dependências:** T09, T10, T12, T19.

#### T23 — Pedidos e propostas do cliente

- **Âmbito:** mobile
- **Descrição:** Ligar `C19`–`C21` (publicação com categoria, descrição, localização, data e modalidade `salon`), `C22` (pedidos em aberto/concluídos com dados reais), `C23` (propostas com preço, horário, `message` e reputação), `C43` (aceitar com confirmação) e `C46` (contratação criada). Tratar propostas expiradas/fechadas e erros de conflito.
- **Critério de conclusão:**
  - Publicar pedido aparece em `C22` e no inbox do profissional elegível.
  - Propostas recebidas mostram mensagem, preço e horário.
  - Aceitar cria reserva e abre `C46`; propostas restantes deixam de estar pendentes.
  - Abas de estado filtram correctamente; erros são visíveis e recuperáveis.
- **Dependências:** T11, T19, T22.

#### T24 — Notificações do cliente

- **Âmbito:** mobile
- **Descrição:** Ligar `C28` a `GET /notifications`, contagem de não lidas e `PATCH /:id/read`. Navegar para o destino indicado no payload (reserva, pedido, proposta, avaliação). Actualizar após acções relevantes. Não implementar chat nem push remoto.
- **Critério de conclusão:**
  - Notificação gerada por reserva/proposta aparece em `C28`.
  - Abrir uma notificação abre o ecrã correcto com o identificador certo.
  - Marcar como lida actualiza a lista e a contagem.
  - Lista vazia e erro de rede têm estado próprio.
- **Dependências:** T14, T19, T22, T23.

#### T25 — Registo de pagamento no cliente

- **Âmbito:** mobile
- **Descrição:** Criar um ecrã de registo operacional de pagamento (a rota automática `C17` foi removida na T01; reutilizar os componentes visuais e o padrão dos restantes ecrãs): escolher método (`cash`/`multicaixa_express`), confirmar o valor acordado e enviar `POST /payments`; mostrar método/estado/valor em `C26`. Não pedir PIN, não processar pagamento e não prometer confirmação automática.
- **Critério de conclusão:**
  - Cliente registra método e vê o estado `pending` na reserva.
  - Não existe chamada a gateway nem recolha de PIN.
  - Pagamento duplicado mostra erro claro.
  - Profissional/admin vêem o método e o valor no detalhe da reserva.
- **Dependências:** T12, T22.

---

### Fase 4 — Mobile: aplicação do profissional

#### T26 — Entrada e onboarding do profissional

- **Âmbito:** mobile
- **Descrição:** Ligar `P01`–`P04`: autenticação/registo, criação do perfil profissional (`POST /providers`), selecção de imagem (adicionar dependência Expo compatível com SDK 58), upload do documento (T04), submissão de verificação (T05), ecrã de “em análise” com estado real e motivo de rejeição. Após criar perfil, actualizar sessão/papel e encaminhar para a área profissional. Remover textos de domicílio.
- **Critério de conclusão:**
  - Novo profissional cria conta, perfil e submete documento pela app.
  - `P04` mostra estado `pending`; após aprovação, a app entra na área profissional; após rejeição mostra motivo e permite reenviar.
  - Profissional não aprovado não acede a reservas/pedidos.
  - Não há dados fixos no onboarding.
- **Dependências:** T05, T18, T19.

#### T27 — Perfil, serviços e portefólio do profissional

- **Âmbito:** mobile
- **Descrição:** Ligar `P20`/`P02` a `GET/PATCH /providers`, incluindo foto; `P06`/`P07` a `GET/POST/PATCH /services` (categoria, preço, duração, modalidade, activação, extras quando aplicável); `P08`/`P21` ao CRUD de portefólio com upload, reutilizando o selector de imagem da T26. Validar propriedade e mostrar erros.
- **Critério de conclusão:**
  - Alterações de perfil/foto e portefólio aparecem no perfil público do cliente.
  - Criar/editar/desactivar serviço reflecte-se no catálogo.
  - Preço e duração são obrigatórios e validados.
  - Profissional só edita os seus próprios serviços.
- **Dependências:** T06, T26.

#### T28 — Disponibilidade e zonas de atendimento

- **Âmbito:** mobile
- **Descrição:** Ligar `P09` a horários semanais, excepções e bloqueios (`P22`); ligar zonas de atendimento ao CRUD de `ProviderLocation`. Mostrar estado actual, permitir adicionar/remover e validar horas. Garantir que as alterações se reflectem nos slots vistos pelo cliente.
- **Critério de conclusão:**
  - Profissional define dias/horas, marca um dia não útil e cria um bloqueio.
  - Cliente deixa de ver slots nesses períodos.
  - Zonas adicionadas/removidas persistem e condicionam o matching.
  - Horas inválidas mostram erro antes do envio.
- **Dependências:** T07, T27.

#### T29 — Pedidos e propostas do profissional

- **Âmbito:** mobile
- **Descrição:** Ligar `P10` (inbox de pedidos com filtro disponíveis/minhas propostas), `P11` (detalhe do pedido com descrição, zona, data e contagem), `P12` (criar proposta com preço, mensagem, validade e horário) e `P13` (propostas enviadas e estados). Corrigir cópias de domicílio para estabelecimento.
- **Critério de conclusão:**
  - Pedidos compatíveis aparecem em `P10`; não elegíveis não aparecem.
  - Enviar proposta faz aparecer no cliente e em `P13`.
  - Estados accepted/rejected/expired/closed são visíveis.
  - Tentativa de propor duas vezes mostra erro claro.
- **Dependências:** T11, T26, T27.

#### T30 — Agenda, reservas e conclusão do serviço

- **Âmbito:** mobile
- **Descrição:** Ligar `P14` (agenda por data), `P15` (detalhe com cliente, serviço, valor, pagamento) e `P24` (histórico) às reservas do profissional. Adicionar acções de confirmar, cancelar e concluir conforme o estado; mostrar pagamento registado e permitir confirmação operacional (T12).
- **Critério de conclusão:**
  - Profissional confirma reserva pendente e o cliente vê `confirmed`.
  - Concluir reserva confirmada desbloqueia a avaliação do cliente.
  - Acções inválidas ficam desactivadas ou mostram erro de domínio.
  - Agenda e histórico usam dados reais e paginação.
- **Dependências:** T10, T12, T28.

#### T31 — Notificações do profissional

- **Âmbito:** mobile
- **Descrição:** Criar/ligar um ecrã de notificações na área profissional (reutilizando os componentes de `C28`), com lista, contagem de não lidas, marcação de leitura e navegação para reserva/pedido/verificação.
- **Critério de conclusão:**
  - Notificações de reserva, proposta e verificação aparecem para o profissional.
  - Abrir navega para o ecrã correcto.
  - Marcar como lida actualiza contagem.
  - Acesso é restrito a profissional autenticado.
- **Dependências:** T14, T18, T30.

---

### Fase 5 — Mobile: administração

#### T32 — Verificações e utilizadores na administração

- **Ámbito:** mobile
- **Descrição:** Ligar `A01` (indicadores reais), `A02`/`A03` (lista/pesquisa de utilizadores e profissionais), `A06` (fila de verificações pendentes), `A07` (detalhe e decisão), `A13`/`A14` (resultado/pedido de correcção). Remover segmento “Espaços” e dados fixos.
- **Critério de conclusão:**
  - Aprovar/rejeitar em `A07` altera o estado na API e actualiza a fila.
  - `A01` mostra contagens reais.
  - Pesquisa de utilizadores/profissionais devolve dados reais.
  - Utilizador não-admin não acede.
- **Dependências:** T05, T18, T19, T26.

#### T33 — Catálogo, reservas, pedidos, denúncias e relatórios

- **Âmbito:** mobile
- **Descrição:** Ligar `A05` (criar/editar/desactivar categorias e moderar serviços), `A08` (reservas e pedidos da plataforma com filtros), `A09`/`A12`/`A16` (denúncias: lista, detalhe, decisão, confirmação) e `A11` (relatório operacional básico). Reactivar `A11` na allowlist e na tab bar de administração. Ajustar `A11` para métricas do MVP, sem comissões/receita automática.
- **Critério de conclusão:**
  - Categoria/serviço desactivado desaparece do catálogo público.
  - Reservas e pedidos são consultáveis e filtráveis.
  - Denúncia pode ser analisada e resolvida com nota; decisão fica auditada.
  - Relatório mostra valores da API, sem dados fixos.
  - Todas as acções exigem perfil admin.
- **Dependências:** T13, T18, T19.

---

### Fase 6 — Validação e entrega

#### T34 — Validação final dos critérios do MVP

- **Âmbito:** api + mobile
- **Descrição:** Executar o checklist da secção 10 do `docs/MVP.md` de ponta a ponta, com API e base reais e ambas as apps. Corrigir apenas defeitos bloqueantes ou violações do MVP encontrados nesta validação, registando evidência. Confirmar que nenhum fluxo do MVP depende de dados fixos.
- **Critério de conclusão:**
  - Os 16 critérios de conclusão do MVP são verificados com evidência (pedido HTTP, ecrã ou teste).
  - Fluxo completo cliente: conta → pesquisa → reserva → confirmação → conclusão → avaliação.
  - Fluxo completo profissional: conta → verificação → perfil/serviços → horários → pedido/proposta → reserva → conclusão.
  - Fluxo completo administração: aprovação → catálogo → reservas/pedidos → denúncia → relatório.
  - Nenhum ecrã do MVP apresenta dados de demonstração fixos.
  - Limitações residuais (push remoto, comissões automáticas) estão documentadas como fora do MVP.
- **Dependências:** T01–T33.

#### T35 — Preparação operacional do piloto

- **Âmbito:** api + infra
- **Descrição:** Preparar ambiente de piloto em Luanda: variáveis de produção, armazenamento de imagens, SMTP, monitorização, seed de categorias, backup/restauro verificado e runbook de operação. Confirmar que os acessos de administração e os dados de demonstração não vão para produção.
- **Critério de conclusão:**
  - API arranca com configuração de piloto e `SENTRY_DSN`/monitorização activos.
  - Upload de imagem e envio de OTP funcionam no ambiente alvo.
  - Backup gerado e restaurado com sucesso; procedimento disponível.
  - Runbook cobre arranque, migrações, seed, backup, restauro e incidentes.
  - Nenhuma credencial ou conta de demonstração fica activa em produção.
- **Dependências:** T15, T16, T34.

---

### Fase 7 — Defeitos reportados em execução

#### T36 — Login em dispositivo físico falha ao ligar à API

- **Âmbito:** mobile (configuração) + api (exposição na rede local)
- **Descrição:** Num dispositivo físico com Expo SDK 58.0.26, o login mostra “Não foi possível ligar à API. Num dispositivo físico, configura EXPO_PUBLIC_API_URL com o IP local do computador e /api/v1”. Em `apps/mobile/src/core/network/httpClient.ts` essa mensagem só é construída quando o `fetch` falha e `isLoopbackApiHost(environment.apiUrl)` é verdadeiro, ou seja, quando a base em uso ainda é loopback; num telefone, `localhost`/`127.0.0.1` aponta para o próprio telefone e nunca para a máquina que corre a API. Causas confirmadas no checkout:
  - `apps/mobile/.env` contém `EXPO_PUBLIC_API_URL="http://localhost:3001/api/v1"` — host loopback; num telefone, `localhost` aponta para o próprio telefone e nunca para o computador. A porta 3001 é a da instância local da API (escuta em `0.0.0.0:3001` e `GET /api/v1/categories` responde `200`), portanto a porta não é a causa.
  - `apps/mobile/app.json` fixava `extra.apiUrl = "http://localhost:3000/api/v1"` e `environment.ts` usa esse valor como fallback; uma variável ausente, vazia ou não carregada ficava mascarada por um endereço loopback em vez de falhar de forma explícita.
  - `EXPO_PUBLIC_*` é inlined pelo Metro no bundle: editar o `.env` com o Metro em execução continua a servir o bundle antigo até reiniciar com `expo start --clear`.
  - O `.env` que o Expo lê é o da raiz do projecto Expo (`apps/mobile/.env`); o `.env` da raiz do monorepo é lido pela API, não pelo Expo, e arrancar o Expo a partir da raiz também não carrega `apps/mobile/.env`.
  - A API já escuta em `0.0.0.0` (`apps/api/src/main.ts`), mas o telefone tem de estar na mesma rede e a firewall tem de permitir a porta da API.
- **Critério de conclusão:**
  - `apps/mobile/.env` aponta para `http://<IP LAN do computador>:<porta da API>/api/v1`, sem loopback.
  - Após `expo start --clear`, um login completo (pedido de OTP e verificação) num dispositivo físico chega à API e devolve sessão; o pedido correspondente aparece no log da API.
  - A mensagem de loopback deixa de aparecer nesse fluxo; um host inacessível passa a dar o erro genérico de rede, não a orientação sobre loopback.
  - `apps/mobile/app.json` deixa de fixar `localhost` como fallback da API (ou o fallback passa a ser inlined apenas em desenvolvimento e rejeitado nas builds), para não gerar builds com loopback.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam, com teste de `apiUrl` a cobrir o caso.
- **Dependências:** T19, T35.

---

### Fase 8 — Pedidos de produto reportados em execução

#### T37 — Terminar sessão no perfil do profissional

- **Âmbito:** mobile
- **Descrição:** `P20` (`features/(professional)/p20/screen.tsx`) não oferece forma de terminar sessão; só `C30` (`features/(client)/c30/screen.tsx`) tem “Terminar sessão”, com `useAuthActions().signOut`, estado `signingOut` e `router.replace(routeFor("C01"))`. Extrair esse bloco para um componente partilhado (`features/auth/components/SignOutButton.tsx`), reutilizá-lo em `C30` e adicioná-lo a `P20` com o mesmo comportamento: apaga a sessão local, chama `/auth/logout` e encaminha para `P01`; em caso de falha da API, a sessão local continua a ser limpa e o utilizador não fica preso na área profissional. Não criar ecrã de definições novo nem funcionalidades fora do MVP.
- **Critério de conclusão:**
  - `P20` mostra “Terminar sessão” no fundo do perfil, com o mesmo texto e estado de carregamento de `C30`, mesmo quando a conta ainda não tem perfil profissional.
  - Tocar termina a sessão local, chama `/auth/logout` e abre `P01`; recarregar a app não restaura a sessão.
  - `C30` continua a terminar sessão pelo mesmo componente partilhado.
  - `RoleRouteGate` deixa de permitir aceder a `P06`/`P20` após o logout.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T18, T20, T35.

#### T38 — Tab bar encostada ao fundo do ecrã

- **Âmbito:** mobile
- **Descrição:** `DesignScreen` (`shared/components/design.tsx`) envolve conteúdo e tab bar num `SafeAreaView` com `edges={["top", "bottom"]}`. O inset inferior é aplicado ao ecrã inteiro, por isso a `TabBar` fica acima da zona segura e sobra uma faixa da cor do canvas (`bg-canvas` da `SafeAreaView`) entre a barra e o bordo. Passar a `SafeAreaView` a `edges={["top"]}` e aplicar o inset inferior dentro da própria `TabBar` (`useSafeAreaInsets().bottom` como `paddingBottom`, mantendo `bg-surface` e a linha superior). A barra deve continuar a medir 74 px de conteúdo e o `ScrollView` deve continuar a poder rolar até ao último elemento sem ficar tapado pela barra. Verificar em iOS com home indicator e em Android com navegação por gestos.
- **Critério de conclusão:**
  - Em dispositivo iOS com home indicator e em Android com barra de gestos, o fundo da tab bar toca o bordo inferior, sem faixa de outra cor.
  - O conteúdo da tab bar não fica comprimido; ícones e etiquetas mantêm o alinhamento actual.
  - O último elemento de uma lista longa continua alcançável com scroll.
  - Nenhum ecrã passa a mostrar a barra por baixo do indicador de forma cortada.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T01.

#### T39 — Fotografias no serviço

- **Âmbito:** api + contracts + mobile + prisma
- **Descrição:** O `Service` (`apps/api/prisma/schema.prisma`) não tem fotografias: só `Provider.photoUrl` e `ProviderPortfolio` guardam imagens. Adicionar `photos String[] @default([])` a `Service` com migração Prisma. Em `packages/contracts/src/catalog.ts`, aceitar `photos: z.array(z.url()).max(6).default([])` em `createServiceSchema` (e, por consequência, em `updateServiceSchema`) e devolver `photos` no serviço. Em `apps/api/src/modules/catalog`, persistir e devolver `photos` em criar, actualizar, listar e obter. No mobile (`services/types.ts`), acrescentar `photos` a `ProviderService` e enviar no `P07`; adicionar selecção de fotografias com `expo-image-picker` e upload por `filesApi` (reutilizando `shared/utils/upload.ts` e o padrão de `P21`), com limite de 6, pré-visualização e remoção, tanto ao criar como ao editar. Mostrar a primeira fotografia no cartão de `P06` e a galeria no detalhe do serviço (`C14`, e no perfil público `C11`), com fallback quando não há fotos. Não reutilizar o portefólio do profissional como substituto das fotos do serviço.
- **Critério de conclusão:**
  - Criar um serviço com duas fotografias pela app guarda-as e devolve-as em `GET /api/v1/services/:id` e em `GET /providers/:id/services`.
  - Editar o serviço remove uma fotografia, acrescenta outra e a alteração persiste após reload.
  - Um serviço sem fotografias continua a renderizar o cartão e o detalhe com o fallback, sem imagem quebrada.
  - Mais de 6 fotografias e URLs inválidos são rejeitados com 4xx em vez de 500.
  - As fotografias aparecem no catálogo (`P06`/`C10`), no detalhe `C14` e no perfil `C11`.
  - Migração aplicada; `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T04, T06, T27, T33.

#### T40 — Categoria do serviço num select

- **Âmbito:** mobile
- **Descrição:** `P07` apresenta a categoria como chips num `View` `flex-wrap` (5 categorias de topo; as 45 subcategorias existem na base, mas `GET /categories` devolve só as de topo). Criar um componente de selecção reutilizável em `shared/ui` (campo que abre uma lista/modal com pesquisa, estado seleccionado e fecho), usar as categorias de topo e substituir os chips em `P07` ao criar e ao editar. Manter o fallback do nome quando o serviço já tem categoria e limpar o erro ao escolher. O componente deve ser acessível (`accessibilityRole`, etiqueta, estado seleccionado) e não alterar o contrato da API.
- **Critério de conclusão:**
  - Criar e editar serviço escolhe a categoria no select; o valor persiste e aparece no cartão/perfil.
  - As 5 categorias de topo são localizáveis por pesquisa; a categoria actual aparece como fallback quando não está na lista.
  - O select mostra a categoria actualmente escolhida e fecha ao escolher ou cancelar.
  - Não há chips de categoria em `P07`.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T27, T39.

#### T41 — Seed com dados reais do MVP

- **Âmbito:** api + prisma
- **Descrição:** O seed actual (`apps/api/prisma/seed.ts`) cria 5 categorias de topo e 45 subcategorias, 2 utilizadores, 1 profissional, 1 serviço, 2 itens de portefólio e 6 horários; as restantes tabelas do MVP ficam vazias. Alargar o seed com dados determinísticos e realistas de Luanda, com **mais de 20 registos por tabela usada pelo MVP**: `GeoLocation`, `User`, `UserProfile`, `Provider`, `ProviderCategory`, `ProviderPortfolio`, `ProviderVerification`, `ProviderLocation`, `Service` (com `photos`), `ServiceAddon`, `Schedule`, `ScheduleException`, `TimeBlock`, `Booking`, `BookingItem`, `BookingStatusHistory`, `ServiceRequest`, `MatchCandidate`, `Proposal`, `PaymentMethod`, `Payment`, `Review`, `Notification`, `NotificationDelivery`, `SupportTicket`, `AuditLog`, `File`, `OutboxEvent`, `ProcessedEvent` e `IdempotencyRecord`. Cobrir estados necessários à administração e aos históricos: profissionais aprovados/pendentes/rejeitados, serviços activos/pausados, reservas `pending`/`confirmed`/`completed`/`cancelled`, pagamentos `pending`/`paid`, denúncias abertas/resolvidas, notificações lidas/não lidas. Usar nomes, bairros, serviços e preços angolanos coerentes; nada de dados aleatórios irreais. O seed tem de ser idempotente (ids fixos válidos ou chaves naturais, `upsert`/`createMany({ skipDuplicates: true })`) para que correr duas vezes não duplique nem rebente com unicidade. Manter as contas de demonstração com credenciais documentadas. `Role`/`Permission` mantêm os valores fixos do sistema, não 20 linhas.
- **Critério de conclusão:**
  - Numa base limpa, `prisma db seed` termina com sucesso e cada tabela do MVP tem mais de 20 linhas (excepto `Role`/`Permission`, fixas).
  - Correr o seed duas vezes mantém as contagens e não devolve erro de unicidade.
  - `GET /api/v1/providers` devolve mais de 20 profissionais aprovados, com fotos, categorias, serviços e portefólio.
  - `GET /api/v1/services`, reservas, pedidos, propostas, notificações e administração devolvem dados suficientes para paginar e filtrar.
  - Todas as reservas têm pagamento/avaliação coerentes com o estado e todas as notificações apontam para entidades existentes.
  - `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`test` passam.
- **Dependências:** T02, T09, T10, T11, T12, T13, T14, T27, T39.

#### T42 — Navegação estável: só o conteúdo muda

- **Âmbito:** mobile
- **Descrição:** Investigação concluída: a navegação entre tabs volta a montar o ecrã inteiro, incluindo o menu. Cada ecrã `C*`/`P*`/`A*` renderiza a sua própria `TabBar` dentro de `DesignScreen`, cada item da tab bar chama `router.replace(routeFor(...))` e os layouts de papel (`client/_layout.tsx`, `professional/_layout.tsx`, `admin/_layout.tsx`) são apenas um `Stack`, sem shell persistente. Qualquer troca de tab cria uma nova instância do ecrã, reconstrói a barra e volta a disparar os pedidos do ecrã. Introduzir uma shell persistente nos layouts de papel: `<View class="flex-1"><Stack .../><RoleTabBar/></View>`, com a barra a derivar o tab activo de `usePathname()` e a manter os badges; remover a prop `tabBar` de `DesignScreen` e as importações/instâncias de `TabBar`/`NotificationTabBar` dos ecrãs de tab. Manter a barra nos ecrãs que já a mostravam (`C07`, `C08`, `C09`, `C10`, `C28`, `C25`, `C22`, `C29`; `P06`, `P14`, `P09`, `P24`, `P10`, `P13`, `P20`, `notifications`; `A01`, `A06`, `A02`, `A03`, `A05`, `A08`, `A09`, `A11`) e escondê-la nos restantes ecrãs de detalhe, formulário e autenticação. O conteúdo continua a navegar normalmente; o menu não pode desmontar nem deslizar com o ecrã.
- **Critério de conclusão:**
  - Trocar entre tabs mantém a mesma instância da barra (sem flash, sem deslize do menu) e só o conteúdo é substituído.
  - A tab activa, o badge de notificações e o item “+” mantêm o estado correcto após a troca.
  - Ecrãs de detalhe/formulário (`P07`, `C14`, `C30`, `P02`, …) não mostram a tab bar.
  - O botão voltar mantém o comportamento actual e não duplica barras.
  - Nenhum ecrã do MVP deixa de ter menu quando é um ecrã raiz de tab.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T01, T18, T19, T38.

#### T43 — Item “+” central no menu do profissional

- **Âmbito:** mobile
- **Descrição:** O menu do profissional tem 4 itens (`P06` Início, `P14` Agenda, `P10` Pedidos, `P20` Perfil) e o criar serviço é um `PrimaryButton` “Adicionar serviço” no fim de `P06` (`features/(professional)/p06/screen.tsx`). Passar o menu a 5 itens com “Adicionar serviço” no centro (`P07`), com ícone `+` sobre um círculo na cor primária, maior que os restantes itens e sem estado seleccionado; acessibilidade com etiqueta “Adicionar serviço”. Remover o `PrimaryButton` “Adicionar serviço” de `P06`. Manter o estado vazio informativo e o acesso ao criar serviço apenas pelo “+” (e pelo fluxo existente de edição). A shell da T42 deve desenhar o item central sem o marcar como tab activo e sem alterar a ordem dos restantes.
- **Critério de conclusão:**
  - O menu do profissional mostra 5 itens, com “+” no centro, em cor primária e visualmente destacado.
  - Tocar no “+” abre `P07`; o item não fica marcado como activo.
  - `P06` já não tem o botão “Adicionar serviço”.
  - Os quatro itens restantes mantêm rótulos, rotas e badge.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T27, T42.

#### T44 — Base de dados com mais de 50 registos por tabela

- **Âmbito:** api + prisma
- **Descrição:** O seed de volume (`apps/api/prisma/seed-demo-volume.ts`) fica em 20–24 registos por tabela (T41), o que não chega para paginar, filtrar e testar listas longas com realismo. Alargar o seed para **mais de 50 registos por tabela do MVP**: `GeoLocation`, `User`, `UserProfile`, `Provider`, `ProviderCategory`, `ProviderPortfolio`, `ProviderVerification`, `ProviderLocation`, `Service` (com `photos`), `ServiceAddon`, `Schedule`, `ScheduleException`, `TimeBlock`, `Booking`, `BookingItem`, `BookingStatusHistory`, `ServiceRequest`, `MatchCandidate`, `Proposal`, `PaymentMethod`, `Payment`, `Review`, `Notification`, `NotificationDelivery`, `SupportTicket`, `AuditLog`, `File`, `OutboxEvent`, `ProcessedEvent` e `IdempotencyRecord`; `Role`/`Permission` mantêm os valores fixos do sistema. Manter nomes, bairros, serviços e preços angolanos coerentes e cobrir os estados que a administração e os históricos usam: profissionais aprovados/pendentes/rejeitados, serviços activos/pausados, reservas `pending`/`confirmed`/`completed`/`cancelled`, pagamentos `pending`/`paid`, denúncias abertas/resolvidas, notificações lidas/não lidas. **Preservar os utilizadores já existentes:** o seed não pode apagar nem reescrever contas, perfis, palavras-passe, papéis ou dados criados fora do seed; usa `upsert` com ids fixos e chaves naturais (nunca `deleteMany`/`delete` de utilizadores ou do que lhes pertence), para que uma base já usada — com contas registadas pela app e o profissional existente — conserve essas contas e os seus dados intactos e receba apenas os registos de demonstração em falta. As relações mantêm-se coerentes: cada reserva tem pagamento/avaliação de acordo com o estado, cada notificação aponta para entidades existentes, cada proposta pertence a um pedido existente. O seed continua idempotente: correr duas vezes não duplica nem rebenta em unicidade.
- **Critério de conclusão:**
  - Numa base limpa, `prisma db seed` termina com sucesso e cada tabela do MVP tem mais de 50 linhas (excepto `Role`/`Permission`).
  - Numa base que já tem contas registadas pela app (incluindo o profissional existente), correr o seed mantém essas contas com o mesmo id, e-mail, palavra-passe e perfil; nenhum utilizador ou dado seu é apagado ou reescrito.
  - Correr o seed duas vezes mantém as contagens e não devolve erro de unicidade.
  - `GET /api/v1/providers`, `/services`, reservas, pedidos, propostas, notificações e administração devolvem mais de 50 registos e paginam/filtram correctamente.
  - Todas as reservas têm pagamento/avaliação coerentes com o estado e todas as notificações apontam para entidades existentes.
  - `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`test` passam.
- **Dependências:** T02, T09–T14, T27, T39, T41.

---

## 4. Checklist de aceitação do plano

Antes de considerar o MVP entregue, confirmar:

- [ ] Todos os requisitos de `docs/MVP.md` têm evidência de funcionamento, não apenas código.
- [ ] O profissional consegue submeter verificação; a administração consegue aprovar/rejeitar.
- [ ] A reserva percorre `pending → confirmed → completed` e desbloqueia a avaliação.
- [ ] O cliente consulta propostas, escolhe uma e acompanha a reserva.
- [ ] O profissional gere perfil, portefólio, serviços, horários e zonas.
- [ ] O cliente pesquisa por categoria e localização, com filtros e paginação.
- [x] O pagamento saiu do fluxo mobile sem processamento automático; reservas, conclusão e avaliação funcionam sem o pedir.
- [ ] A administração trata denúncias e consulta relatórios operacionais.
- [ ] Nenhum ecrã do MVP usa dados fixos de demonstração.
- [ ] Nenhuma rota, tab bar ou navegação aponta para ecrãs removidos ou fora do MVP.
- [ ] Erros de negócio devolvem 4xx com código; erros internos são monitorizados.
- [ ] O login num dispositivo físico alcança a API pelo IP LAN, sem depender de base loopback.
- [ ] O profissional termina sessão pelo perfil e volta à entrada.
- [ ] A tab bar toca o bordo inferior em iOS e Android, sem faixa de outra cor.
- [ ] Criar/editar serviço permite escolher fotografias e a categoria por select.
- [ ] A base de desenvolvimento tem mais de 50 registos reais por tabela do MVP e o seed preserva os utilizadores já existentes.
- [ ] Trocar de tab substitui só o conteúdo; o menu mantém-se montado.
- [ ] O “+” central do menu abre a criação de serviço e `P06` não tem botão duplicado.
- [ ] Backups e restauro foram testados.
- [ ] Funcionalidades fora do MVP foram removidas ou desactivadas.

---

## 5. Backlog de usabilidade e melhorias (30 de novembro de 2026)

Esta secção amplia o escopo do `docs/MVP.md` com as melhorias pedidas após a auditoria. T01–T35 permanecem como histórico de entrega; as tarefas abaixo executam-se por ordem de ID e não reabrem trabalho já verificado.

| Pedido                                                | Tarefa |
| ----------------------------------------------------- | ------ |
| Terminar sessão em todos os perfis                    | T36    |
| Telefone obrigatório no registo com formato de Angola | T37    |
| Partilhar perfil e pedido no WhatsApp                 | T38    |
| Anexar imagem de referência ao pedido                 | T39    |
| Localização automática e não repetida a cada login    | T40    |
| Mapa com marcação do local do serviço                 | T41    |
| Recurso de áudio no sistema                           | T42    |
| Base de dados em Docker                               | T43    |
| Seed coerente e credenciais documentadas              | T44    |
| Privacidade, consentimento e auditoria das melhorias  | T45    |
| Validação final das melhorias                         | T46    |
| Povoar todas as tabelas do MVP com dados relacionados | T48    |

Regras específicas desta iteração:

- Nenhuma melhoria pode voltar a introduzir chat, favoritos, carteira, comissões automáticas ou estabelecimentos no MVP.
- Toda a funcionalidade nova com dados do utilizador deve ter estado de carregamento, vazio, erro, negação de permissão e retry.
- As contas de demonstração e as suas credenciais vivem em `docs/user-account.md`; nunca em ecrãs nem em ambientes de piloto/produção.
- O mapa é uma visualização estática do local acordado; não é rastreamento em tempo real.

#### T36 — Terminar sessão disponível nos três perfis

- **Âmbito:** mobile (cliente, profissional, admin), api
- **Descrição:** Hoje apenas `C30` (cliente) liga “Terminar sessão” a `authService.signOut`. Disponibilizar a mesma acção num ponto de definições da área profissional e da área de administração, reutilizando o hook `useAuthActions` e o componente existente, sem criar um segundo serviço de logout. Confirmar que `POST /auth/logout` revoga a sessão actual, que access/refresh tokens e cache são limpos em todos os perfis, e que uma rota protegida volta a exigir OTP depois do logout. Se um ecrã de definições não existir para um papel, acrescentar a acção ao ecrã de perfil desse papel.
- **Critério de conclusão:**
  - Cliente, profissional e admin encontram e executam “Terminar sessão” sem navegar para um ecrã sem rota.
  - Depois do logout, os três perfis voltam a C01 e não consegue reentrar com a sessão antiga (401 em `/auth/me`).
  - Falha de rede na chamada à API não impede a limpeza local da sessão, e a mensagem de erro é visível.
  - Teste de navegação cobre os três papéis.
- **Dependências:** T18 (já entregue; verificar comportamento actual antes de editar).

#### T37 — Telefone obrigatório e validado para Angola

- **Âmbito:** api, contracts, mobile, prisma/seed, docs
- **Descrição:** Tornar `phone` obrigatório no registo e no perfil (`registerSchema`, `updateProfileSchema`) e validar o formato de Angola: após remover espaços e hífenes, aceitar `+2449XXXXXXXX`, `2449XXXXXXXX` ou `9XXXXXXXX` (9 dígitos, começando por 9) e normalizar para `+2449XXXXXXXX`. Rejeitar com `VALIDATION_ERROR` e campo `phone` os restantes formatos. Manter unicidade do número. Definir como tratam as contas já registadas sem telefone (actualização obrigatória no perfil ou no primeiro login) e documentar essa decisão. Atualizar `C41` para exigir o campo e os ecrãs de registo para o pedir; actualizar as contas semeadas em `apps/api/prisma/seed.ts` com números válidos.
- **Critério de conclusão:**
  - Registo sem telefone devolve 400; `+244923000111`, `244923000111` e `923000111` são aceites e persistidos como `+244923000111`.
  - Números inválidos (ex.: `123`, `+258...`, 8 ou 10 dígitos) devolvem 400 com código de campo.
  - Duplicado devolve 409; `GET /auth/me` devolve o número normalizado.
  - Mobile mostra erro junto ao campo e não submete um formulário inválido.
  - `docs/user-account.md` reflecte os números das contas de teste.
- **Dependências:** T03, T20 (ambas entregues).

#### T38 — Partilha de perfil e pedido no WhatsApp

- **Âmbito:** api, mobile, web (página de destino)
- **Descrição:** Acrescentar um botão “Partilhar no WhatsApp” no perfil público do profissional (`C11`) e no detalhe do pedido (`C22`), usando a partilha nativa com `wa.me` e um link opaco gerado pela API (`shareToken`) para perfil e para pedido. A página de destino mostra apenas campos públicos (nome, foto, categoria, serviço, zona, descrição do pedido) e um botão para abrir a app; nunca expõe telefone, e-mail, localização exacta, propostas nem dados de reserva. O token pode ser revogado pelo dono e expira; registar auditoria da criação/revogação e limitar a criação por utilizador.
- **Critério de conclusão:**
  - Partilhar perfil e partilhar pedido abrem o WhatsApp com texto e link válidos; o link abre uma página legível mesmo sem sessão.
  - A página não contém dados privados; token revogado/expirado mostra estado claro.
  - Dono revoga o link na app; outro utilizador não revoga (403).
  - Sem WhatsApp instalado, a partilha copia o link ou usa a partilha do sistema, sem ecrã em branco.
  - Teste de integração cobre criação, leitura pública, revogação e 403.
- **Dependências:** T06, T11, T39 (para pedidos com imagem de referência).

#### T39 — Imagem de referência anexa ao pedido

- **Âmbito:** api, contracts, mobile
- **Descrição:** Permitir anexar até 3 imagens ao publicar um pedido (`C19`–`C21`) e mostrá-las no detalhe do cliente e no inbox/detalhe do profissional (`P10`/`P11`). Reutilizar o fluxo de upload da T04 e a tabela `File`; criar a relação pedido↔ficheiro com validação de propriedade e tamanho/tipo iguais aos do portefólio. Remover metadados EXIF com localização antes de servir a imagem publicamente. A imagem é opcional e o pedido continua a publicar-se sem ela.
- **Critério de conclusão:**
  - Publicar pedido com 1–3 imagens devolve URLs que o cliente e o profissional elegível conseguem ver.
  - 4 imagens, tipo inválido ou ficheiro acima do limite devolvem 4xx com campo.
  - Outro utilizador não consegue associar um `fileId` que não possui (403).
  - A imagem servida não contém EXIF de geolocalização.
  - Pedido sem imagem mantém o estado vazio próprio.
- **Dependências:** T04, T11, T23 (todas entregues).

#### T40 — Localização automática, consentida e não repetida

- **Âmbito:** mobile (principal), api
- **Descrição:** Substituir a apresentação obrigatória de `C06` a cada login por um pedido único de localização: pedir permissão ao utilizador, usar `expo-location` (ou a dependência já compatível com o SDK), converter coordenadas em cidade/bairro via API e guardar a escolha na store de localização e no perfil. Só voltar a pedir localização nos pontos de uso — pesquisa (`C08`/`C33`), publicação de pedido (`C20`) e proposta do profissional — quando não há localização guardada ou quando o utilizador a altera. Permitir reverter a decisão em definições, com fallback manual para cidade/bairro quando a permissão é negada. Não pedir permissão em ecrãs que não a utilizam.
- **Critério de conclusão:**
  - Primeiro login: um único pedido de permissão; com consentimento, a app entra directamente em C07 sem exigir C06.
  - Segundo login: nenhum ecrã de localização é apresentado novamente.
  - Com permissão negada, o utilizador introduz cidade/bairro manualmente e continua a pesquisar, publicar e propor.
  - Alterar/revogar a localização em definições actualiza filtros e pedidos futuros.
  - Testes unitários cobrem os fluxos consentido, negado e já guardado.
- **Dependências:** T08, T20, T21 (entregues).

#### T41 — Mapa com marcação do local do serviço

- **Âmbito:** mobile, api
- **Descrição:** Adicionar um mapa estático no detalhe da reserva e no detalhe do pedido/proposta, marcando o local acordado: estabelecimento do profissional para reserva directa, ou zona acordada no pedido. Usar as coordenadas já presentes em `Provider`/`GeoLocation` e incluir endereço/cidade/bairro em texto para acessibilidade e para quando o mapa não carrega. Não mostrar coordenadas exactas do cliente antes da contratação e não introduzir actualização em tempo real. Escolher biblioteca compatível com o Expo SDK do projecto; se não houver mapa disponível num dispositivo, mostrar o endereço e um link para o mapa externo.
- **Critério de conclusão:**
  - A reserva e a proposta aceite mostram um mapa com um marcador no local acordado e o endereço por baixo.
  - Sem coordenadas, o ecrã mostra a zona em texto e estado de indisponibilidade do mapa, sem quebrar o fluxo.
  - O cliente não vê a localização exacta do profissional antes da contratação (quando aplicável) e o profissional não vê coordenadas do cliente antes da proposta ser aceite.
  - Não existe rastreamento em tempo real nem actualização periódica de posição.
  - Teste visual em web e dispositivo ou fallback documentado quando o dispositivo não estiver disponível.
- **Dependências:** T40, T10, T11.

#### T42 — Recurso de áudio no sistema

- **Âmbito:** api, contracts, mobile
- **Descrição:** Disponibilizar áudio como anexo em contexto de serviço: nota de voz na criação do pedido e apresentação em áudio no perfil do profissional, com reprodução simples (tocar/pausar) e sem chat. Reutilizar o armazenamento da T04, validar MIME (`audio/mpeg`, `audio/mp4`, `audio/webm`), tamanho e duração máxima, e associar o ficheiro ao dono. **Decisão pendente:** confirmar com o produto o que significa “serviço audomício” — se é nota de voz, descrição áudio do perfil/serviço ou outro uso; implementar apenas a interpretação confirmada antes de escrever código.
- **Critério de conclusão:**
  - Áudio gravado/enviado é reproduzível pelo cliente e pelo profissional no fluxo acordado.
  - Tipos, tamanho ou duração inválidos devolvem 4xx e mensagem clara.
  - Só o dono associa/substitui o seu áudio; leitura pública expõe apenas o áudio marcado como público.
  - A decisão de âmbito está registada em `docs/MVP.md` antes da implementação.
- **Dependências:** T04, T39; decisão de produto pendente.

#### T43 — Base de dados em Docker de ponta a ponta

- **Âmbito:** infra, api, docs
- **Descrição:** Garantir que a base usada em desenvolvimento, CI e piloto sobe por `docker compose` com PostgreSQL 19 + PostGIS 3.7, volume persistente, healthcheck, migrations e seed. Publicar os comandos exatos de arranque, espera pela saúde do serviço, migração, seed e paragem no README/runbook; documentar variáveis (`POSTGRES_*`, `DATABASE_URL`, `DEV_OTP=false`, `SEED_DEMO=false`) e a diferença entre base de desenvolvimento e base de piloto. Validar o fluxo com daemon Docker real; se não estiver disponível no ambiente actual, registar explicitamente o que ficou por verificar.
- **Critério de conclusão:**
  - `docker compose up -d postgres` arranca a base e o healthcheck fica `healthy`.
  - `prisma migrate deploy` aplica todas as migrations e `postgis_full_version()` responde.
  - Seed de catálogo é idempotente; seed de demonstração só corre com `SEED_DEMO=true` fora de produção.
  - Reiniciar o contentor preserva os dados do volume.
  - Comandos e variáveis documentados; nenhuma credencial real no repositório.
- **Dependências:** T02, T35 (entregues).

#### T44 — Seed coerente para teste ao extremo e contas documentadas

- **Âmbito:** api/prisma, docs
- **Descrição:** Alargar o seed de demonstração com dados que cubram as cinco categorias, pelo menos um profissional aprovado por categoria em zonas diferentes de Luanda, serviços com preço/duração, portefólio, horários, e um conjunto pequeno mas coerente de pedidos, propostas, reservas em `pending`/`confirmed`/`completed`, pagamentos, avaliações, notificações e denúncias. Os dados devem permitir testar os fluxos críticos e os estados vazios sem fabricar dados directamente na UI. Manter o seed idempotente e desactivado em produção por omissão. Actualizar `docs/user-account.md` com todas as credenciais, perfis, números de telefone e o comando para as obter.
- **Critério de conclusão:**
  - Seed em base limpa e repetido não duplica registos; contagens conferem com o esperado.
  - Cada um dos três perfis consegue entrar com OTP e executar as acções do respectivo papel.
  - Existe pelo menos um caso de cada estado relevante para testar filtros e transições inválidas.
  - Nenhuma conta de demonstração é criada com `NODE_ENV=production` e `SEED_DEMO=false`.
  - `docs/user-account.md` contém e-mails, papéis, telefones, código OTP de desenvolvimento e aviso de que não se usam em piloto.
- **Dependências:** T43, T37.

#### T45 — Privacidade, consentimento e auditoria das melhorias

- **Âmbito:** api, mobile, docs
- **Descrição:** Tratar de forma consistente os dados sensíveis introduzidos por T37–T42: consentimento de localização com data e possibilidade de revogação, tokens de partilha com expiração/revogação, ficheiros com dono e visibilidade, e áudio com os mesmos controlos. Registar em `AuditLog` a criação/revogação de links de partilha, a alteração de telefone e a alteração de preferência de localização. Evitar expor telefone e localização exacta em respostas públicas e em logs. Documentar o comportamento no `docs/MVP.md` e no runbook de piloto.
- **Critério de conclusão:**
  - Respostas públicas de perfil/pedido não contêm telefone, e-mail nem coordenadas exactas.
  - Cada acção sensível tem registo de auditoria com actor e data.
  - Revogar consentimento de localização remove a localização guardada e volta a pedir autorização no próximo ponto de uso.
  - Logs e monitorização não incluem telefone, áudio nem conteúdo de imagem.
- **Dependências:** T37, T38, T39, T40, T42.

#### T46 — Validação final das melhorias

- **Âmbito:** api + mobile + infra
- **Descrição:** Repetir o checklist da secção 10 do `docs/MVP.md` incluindo os novos critérios, com base Docker semeada e API real, e executar os fluxos completos dos três perfis. Verificar especialmente: logout nos três perfis, registo com telefone obrigatório, partilha, imagem de referência, localização consentida e não repetida, mapa, áudio (quando decidido), arranque Docker e credenciais do `docs/user-account.md`. Registar evidência e limitações residuais.
- **Critério de conclusão:**
  - Todos os critérios do MVP e da secção 5 têm evidência (HTTP, ecrã ou teste).
  - Fluxo cliente: conta → localização → pesquisa → pedido com imagem → proposta → reserva → pagamento → conclusão → avaliação → partilha → logout.
  - Fluxo profissional: conta → verificação → perfil com áudio/partilha → horários → pedido com imagem → proposta → reserva no mapa → logout.
  - Fluxo admin: aprovação → catálogo → denúncia → relatório → logout.
  - `docs/user-account.md` permite reproduzir todos os três fluxos.
  - Limitações conhecidas (sem rastreamento em tempo real, sem push remoto) continuam documentadas.
- **Dependências:** T36–T45.

#### T47 — E-mail real em desenvolvimento: Nodemailer + Ethereal e template único

- **Âmbito:** api, infra, docs
- **Descrição:** Configurar o envio real de e-mail em desenvolvimento com Nodemailer contra o SMTP de captura do Ethereal (`smtp.ethereal.email`, porta `587`, STARTTLS), com as credenciais de desenvolvimento guardadas apenas no `.env` local (`.env.example` mantém os campos vazios). Criar um único template transaccional para as credenciais de acesso (código OTP): HTML e texto alternativo, gerados a partir do mesmo módulo, com as cores de marca (`apps/mobile/src/theme/tokens.ts`), o código em destaque, aviso de expiração e nota de segurança. Registar no log a URL de pré-visualização do Ethereal quando existir. Manter `DEV_OTP=false` neste ambiente para que o envio seja efectivamente exercido; `DEV_OTP=true` continua a ser o atalho de testes automatizados, que não enviam e-mail.
- **Critério de conclusão:**
  - `POST /api/v1/auth/otp/request` para uma conta existente envia um e-mail aceite pelo Ethereal e o log mostra a URL de pré-visualização.
  - O e-mail e o texto usam o mesmo template único; o código e o prazo aparecem em ambos.
  - Porta `587` negocia STARTTLS; porta `465` continua a usar TLS directo.
  - Credenciais SMTP não estão no repositório; `.env.example` e `docker-compose` recebem os valores por variável.
  - Falha de SMTP devolve `EMAIL_DELIVERY_FAILED` (503) sem expor credenciais em logs.
- **Dependências:** T37.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T48 — Povoar completamente as tabelas do MVP com dados coerentes

- **Âmbito:** api/prisma, docs
- **Descrição:** Antes de escrever o seed, inspeccionar integralmente `apps/api/prisma/schema.prisma`, as migrations e o seed actual. Identificar todas as tabelas, campos obrigatórios, enums, defaults, índices únicos, relações, regras de propriedade e estados válidos; não inventar campos nem contornar constraints. Criar/actualizar `apps/api/prisma/seed-demo-volume.ts` para popular as tabelas operacionais do MVP com dados determinísticos e relacionados: clientes distintos, profissionais distintos (aprovados, pendentes e rejeitados), perfis, fotografias, categorias/subcategorias, serviços por categoria, extras, portefólios variados, verificações, zonas/localizações, horários, excepções, bloqueios, pedidos, candidatos, propostas, reservas, itens e histórico de reservas, pagamentos, avaliações, notificações, denúncias, ficheiros, auditoria e restantes tabelas efectivamente usadas pelo MVP. Usar nomes, telefones angolanos fictícios, bairros de Luanda, descrições, preços em Kz, durações, datas e imagens coerentes com cada serviço. Distribuir os registos por diferentes clientes e profissionais; evitar que todos os serviços, reservas ou portefólios pertençam à mesma conta. Respeitar a máquina de estados: por exemplo, reservas concluídas podem ter avaliação e pagamento coerentes; reservas pendentes não devem ter avaliação; propostas aceites devem apontar para pedidos e reservas compatíveis; notificações devem referenciar entidades existentes. Garantir que cada FK aponta para um registo válido, que campos obrigatórios e enums são respeitados e que os dados permitem testar pesquisa, filtros, paginação, perfis, categorias, histórico e estados administrativos. A meta de volume é **mais de 50 registos em cada tabela operacional do MVP**, alinhada com T44; tabelas de configuração fixa, como `Role`/`Permission`, mantêm apenas os registos definidos pelo sistema. O seed deve ser idempotente e não apagar, substituir nem reescrever contas reais já registadas pela aplicação, os seus perfis, credenciais ou dados relacionados. Não executar `deleteMany` destrutivo sobre utilizadores ou relações pertencentes a utilizadores reais. Manter `SEED_DEMO=false` em produção e actualizar `docs/user-account.md` com contas estritamente de demonstração, sem credenciais em código mobile ou ambientes de piloto/produção.
- **Critério de conclusão:**
  - Existe um inventário das tabelas/campos/relações usados pelo seed, confirmado contra o schema Prisma e migrations.
  - A base de desenvolvimento contém vários clientes e profissionais, serviços de diferentes categorias, portefólios distintos, pedidos, propostas e reservas coerentes; os dados não estão concentrados numa única conta.
  - Cada tabela operacional do MVP tem mais de 50 registos, excepto tabelas fixas/de configuração e tabelas técnicas cuja semântica não permita criar registos artificiais válidos; cada excepção fica justificada no documento de seed.
  - Uma verificação de integridade confirma zero relações órfãs e coerência entre estados, pagamentos, avaliações, propostas e notificações.
  - Executar o seed duas vezes mantém as contagens e não altera contas existentes criadas pela aplicação.
  - Os endpoints de listagem devolvem dados suficientes para testar paginação, filtros e estados; nenhuma conta de demonstração fica activa em produção.
  - `pnpm --filter api typecheck`/`test` passam e o seed é validado numa base limpa e numa base já utilizada.
- **Dependências:** T43, T44, T45.
- **Estado:** concluída a 13 de dezembro de 2026.

### Checklist da iteração

- [x] Os três perfis terminam sessão e a sessão antiga deixa de funcionar.
- [x] O telefone é obrigatório, validado para Angola e normalizado.
- [x] Perfil e pedido podem ser partilhados no WhatsApp sem expor dados privados.
- [x] O pedido aceita imagem de referência com validação e sem EXIF de localização.
- [x] A localização é pedida uma vez, com consentimento e fallback manual.
- [x] O mapa mostra o local acordado, sem rastreamento em tempo real.
- [x] O âmbito do áudio está decidido e documentado antes da implementação (bloqueado por decisão de produto — T42).
- [ ] A base sobe em Docker com PostGIS, migrations e seed idempotente.
- [x] O código de acesso é enviado por e-mail real em desenvolvimento (Nodemailer + Ethereal, template único — T47).
- [x] O seed cobre estados suficientes para teste ao extremo e as credenciais estão em `docs/user-account.md`.
- [x] Auditoria e privacidade cobrem telefone, localização, links e ficheiros.

---

## 6. Correções reportadas em uso (5 de dezembro de 2026)

T49–T57 corrigem problemas vistos a correr a app com a API real, sem alargar o MVP. Executam-se por ordem de ID, cada uma sem regressões nos fluxos já verificados. **Regra de registo:** ao concluir qualquer tarefa desta secção (ou das anteriores), actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` com o que mudou, os rulings e a verificação executada — T57 — e só depois marcar a tarefa como concluída.

| Pedido                                                                     | Tarefa |
| -------------------------------------------------------------------------- | ------ |
| Cliente: item “+” no menu para publicar novo pedido                        | T49    |
| Mapa não abre com 403 mesmo com permissão concedida                        | T50    |
| Remover a questão de pagamento por agora                                   | T51    |
| Seed com imagens coerentes com o serviço/pedido                            | T52    |
| “Usar a minha localização” devolve erro inesperado                         | T53    |
| Perfil: listagem e edição de dados devolvem erro inesperado                | T54    |
| Input de telefone começa já com `+244`                                     | T55    |
| Listagem de propostas falha com “cursor de paginação inválido”             | T56    |
| Actualizar `memorias.md` e `IMPLEMENTATION-LEDGER.md` por tarefa concluída | T57    |

#### T49 — Item “+” no menu do cliente para publicar novo pedido

- **Âmbito:** mobile
- **Descrição:** O menu do profissional tem cinco itens, com “+” central (`tabSets.P` em `shared/components/design.tsx`) que abre `P07`; o menu do cliente tem quatro (`C07`, `C25`, `C22`, `C29`) e publicar um pedido só está no botão de estado vazio de `C22` (`features/(client)/c22/screen.tsx`, `SecondaryButton` “Publicar novo pedido” → `C19`). Acrescentar ao `tabSets.C` o item central `{ code: "C19", icon: "plus", label: "Publicar pedido", highlight: true }`, ficando cinco itens e o “+” no centro, com o mesmo visual do `P07`. O `TabBar` empurra `routeFor(item.code)` e usa a etiqueta acessível fixa “Adicionar serviço”: passar a etiqueta a vir do item (“Adicionar serviço” no profissional, “Publicar pedido” no cliente) e manter o item fora do estado activo. Remover o `SecondaryButton` de `C22`, como se fez em `P06` na T43, para o “+” ser a entrada principal; o estado vazio de `C22` continua a explicar o que é um pedido e a levar a `C19` por uma `RowLink`/acção secundária se necessário. `C19` continua a voltar a `C07`, não mostra a tab bar (é formulário) e mantém o fluxo de criação actual.
- **Critério de conclusão:**
  - O menu do cliente mostra cinco itens, com “+” no centro em cor primária e visualmente destacado, igual ao do profissional.
  - Tocar no “+” abre `C19`; o item não fica marcado como activo e o menu não desmonta ao navegar.
  - A etiqueta acessível é “Publicar pedido” no cliente e “Adicionar serviço” no profissional.
  - `C22` já não tem o botão “Publicar novo pedido” nem outra entrada duplicada para `C19`.
  - Os restantes itens do cliente mantêm rótulos, rotas, ícones e badge de notificações.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam; teste cobre os dois tab sets e a etiqueta acessível.
- **Dependências:** T19, T23, T42, T43.

#### T50 — Mapa estático abre com 403 dos tiles

- **Âmbito:** mobile (principal), docs
- **Descrição:** O mapa de `shared/components/LocationMap.tsx` carrega quatro imagens de `https://tile.openstreetmap.org` calculadas por `shared/utils/map.ts` (`TILE_BASE_URL`). Em uso, o mapa não abre e o servidor de tiles responde **403**, mesmo depois de o utilizador conceder a permissão de localização “só desta vez”; essa permissão diz respeito à geolocalização e não autoriza os tiles. Trocar a origem dos tiles por uma que permita uso a partir de apps (por exemplo Carto/Stadia com atribuição, ou um endpoint próprio da API que faça proxy e cache dos tiles com `User-Agent`/`Referer` correctos), sem introduzir `react-native-maps` nem chave de API no cliente. Manter a atribuição “© OpenStreetMap” e a ligação “Abrir no mapa”. Se os tiles falharem (403, rede, offline), mostrar o endereço/zona e o estado de indisponibilidade já existente, sem bloquear `C26`/`C23`/`P15`/`P11` nem os detalhes administrativos. Não voltar a pedir permissão de localização por causa do mapa: as coordenadas vêm do detalhe da reserva/pedido. Documentar a política de uso e o limite de pedidos do fornecedor escolhido em `docs/MVP.md`/runbook.
- **Critério de conclusão:**
  - Os quatro tiles do mapa carregam com HTTP 200 e a consola não mostra 403, em web e nativo.
  - A permissão de localização concedida uma vez não é pedida outra vez pelo mapa; revogá-la não impede o mapa de abrir quando há coordenadas na API.
  - Sem coordenadas ou com falha dos tiles, aparece o endereço/zona, a atribuição e o link externo, sem ecrã quebrado.
  - A origem dos tiles e a atribuição estão documentadas; nenhuma chave secreta vai para o bundle mobile.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam; teste cobre URL dos tiles e fallback.
- **Dependências:** T41, T45.

#### T51 — Remover a questão de pagamento do MVP

- **Âmbito:** mobile (principal), docs, api (leitura)
- **Descrição:** O pagamento foi considerado fora de interesse por agora: `C16` (`features/(client)/c16/screen.tsx`) encaminha para `C18`, o adaptador `app/client/payment.tsx` abre `features/(client)/payment/screen.tsx`, `C26` mostra a secção de pagamento, `P15` permite confirmar/falhar pagamentos e `services/index.ts` expõe `paymentsApi.create/confirm/fail`. Remover o pedido/registo de pagamento do fluxo mobile: depois de criar ou aceitar uma reserva, ir para o detalhe/confirmação (`C18` deixa de ser rota de pagamento), remover o ecrã/adaptador de pagamento, a opção “Registar pagamento” de `C26`/`C18`, as acções de confirmar/falhar de `P15` e os helpers `canRegisterPayment`/`paymentMethodLabel` quando deixarem de ser usados. Manter as leituras/`Payment` existentes apenas como legado para dados históricos e administração, sem criar novos pagamentos na app; decidir e documentar se o seed deixa de criar pagamentos (T48/T52) ou se os mantém só para leitura. Actualizar `docs/MVP.md` (critério de pagamento operacional e fluxo cliente), `docs/user-account.md` e a checklist da secção 4 para deixarem de exigir pagamento. Não alterar o schema por agora: a remoção é de fluxo/UI, para não quebrar dados históricos nem o administrador.
- **Critério de conclusão:**
  - Nenhum ecrã do cliente/profissional pede, registra, confirma ou falha um pagamento; `C18`/`payment` deixam de ser rotas alcançáveis e não ficam links pendentes.
  - Criar reserva directa e aceitar proposta levam ao detalhe/confirmação; conclusão e avaliação continuam a funcionar sem pagamento.
  - `C26`, `P15` e os detalhes administrativos continuam a abrir reservas com pagamentos antigos, sem botões de pagamento nem erros.
  - `docs/MVP.md`, `docs/task.md` §4 e `docs/user-account.md` já não exigem pagamento; a decisão sobre dados históricos está registada.
  - `pnpm --filter mobile typecheck`, `lint` e `test` e `pnpm --filter api typecheck`/`test` passam, incluindo reservas concluídas e avaliação.
- **Dependências:** T14, T22, T30, T44, T46.

#### T52 — Imagens do seed coerentes com o serviço/pedido

- **Âmbito:** api/prisma, docs
- **Descrição:** `seed-demo-volume.ts` e `seed.ts` usam `https://picsum.photos/seed/...` para avatares, portefólio, fotografias de serviço, imagens de pedido, documentos e ficheiros; as fotografias são aleatórias e não correspondem ao tipo de serviço ou pedido (por exemplo, uma paisagem num serviço de tranças). Substituir por imagens determinísticas e temáticas: um mapa por categoria de topo (cabelo/tranças, unhas, maquilhagem, massagem/estética, treino pessoal) com fotos de portefólio/serviço adequadas, avatares que sejam retratos e imagens de referência de pedido iguais ao serviço pedido; documentos de verificação com um placeholder plausível. Usar URLs estáveis (lista curada, por exemplo Unsplash com `photo-…` fixo e parâmetros de tamanho, ou assets próprios servidos pela API) sem chave, sem `random` e sem depender de um endpoint que devolva 403; documentar a origem/licença e manter a idempotência (mesmo URL por registo entre execuções). Não alterar os fluxos de upload reais nem o comportamento de EXIF.
- **Critério de conclusão:**
  - Cada serviço semeado tem fotografias que correspondem à sua categoria e cada pedido tem imagens de referência do mesmo tipo de serviço.
  - Avatares são retratos, o portefólio corresponde à categoria do profissional e o documento de verificação é plausível.
  - Correr o seed duas vezes produz os mesmos URLs e as mesmas contagens; nenhuma imagem aleatória do `picsum` fica nos dados de demonstração.
  - As imagens carregam em web e nativo (HTTP 200) e a origem/licença está documentada em `docs/user-account.md`/README.
  - `pnpm --filter api typecheck`, `lint` e `test` passam.
- **Dependências:** T39, T44, T48.

#### T53 — “Usar a minha localização” devolve “Ocorreu um erro inesperado”

- **Âmbito:** mobile (principal), api
- **Descrição:** Em `C08`/`C33`/`C06`, “Usar a minha localização” chama `useAutomaticLocation.run` (`features/(client)/location/useAutomaticLocation.ts`): permissão → `getCurrentCoordinates` (`core/location/deviceLocation.ts`) → `GET /geography/reverse` → `PATCH /auth/me` → stores. Em uso aparece “Ocorreu um erro inesperado”, que é exactamente a mensagem do filtro de excepções da API para **500** (`apps/api/src/common/all-exceptions.filter.ts`), não uma mensagem de permissão. Reproduzir em web e nativo com a API real, capturar `requestId`, rota e stack no log, e corrigir a causa: validar o payload/rota de `reverse` (incluindo o caso de nenhuma zona próxima e coordenadas fora da área conhecida), a ordenação das rotas `geography/reverse` vs `geography/:id`, a validação de `PATCH /auth/me` quando a conta não tem `UserProfile`/telefone, e o tratamento de erros no cliente para nunca apresentar a mensagem genérica de 500. O fallback manual e a mensagem específica (`LOCATION_NOT_FOUND`/`GEOGRAPHY_UNAVAILABLE`/rede) devem aparecer junto da acção; não repetir o pedido de permissão em ciclo. Adicionar testes de contrato para `reverse` e para o fluxo consentido/negado/sem zona.
- **Critério de conclusão:**
  - Com permissão concedida e zona conhecida, a localização é guardada em `PATCH /auth/me` e mostrada na pesquisa/perfil, sem 500.
  - Sem zona conhecida, permissão negada ou rede em baixo, aparece uma mensagem específica e o fallback manual, sem “Ocorreu um erro inesperado”.
  - O log da API identifica a causa por `requestId` e não expõe coordenadas exactas nem telefone.
  - `GET /geography/reverse` responde 200/400/404 documentados e tem teste para coordenadas válidas, inválidas e longe da área conhecida.
  - `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T40, T41, T45, T46.

#### T54 — Perfil: listagem e edição de dados devolvem “Ocorreu um erro inesperado”

- **Âmbito:** api (principal), mobile
- **Descrição:** Em `C29` (`features/(client)/c29/screen.tsx`) a leitura de alguns dados e em `C41` (`features/(client)/c41/screen.tsx`) a edição do perfil mostram “Ocorreu um erro inesperado”, a mensagem genérica do filtro de 500. Ambos dependem de `GET /auth/me` (`useCurrentUser`) e `PATCH /auth/me` (`IdentityService.me`/`updateProfile`). Reproduzir com contas diferentes (com/sem `UserProfile`, com/sem telefone, cliente/profissional/admin) e com a API real, capturar `requestId`/rota/stack e corrigir a causa; não esconder o 500 atrás da mensagem genérica. Rever o `include` de `provider`, o `upsert` de `UserProfile`, a serialização de `locationConsentAt`/`avatarUrl` e o tratamento de `P2002`/`P2025` (por exemplo, conta sem perfil ou telefone duplicado), devolvendo 4xx accionável quando for erro do utilizador. No mobile, mostrar a mensagem específica da API e permitir retry; não deixar o ecrã de edição num estado de carregamento permanente. Adicionar testes de `me`/`PATCH` para conta sem perfil e actualização parcial.
- **Critério de conclusão:**
  - `C29` abre para as três contas do seed e para uma conta nova sem `UserProfile`, sem 500.
  - `C41` guarda nome/telefone/cidade/bairro e devolve `GET /auth/me` actualizado, sem 500; um telefone duplicado devolve 409 com mensagem no campo.
  - Nenhuma falha de `me`/`PATCH` mostra “Ocorreu um erro inesperado” sem `requestId` no log; erros do utilizador são 4xx.
  - Testes cobrem conta com/sem perfil, sem telefone, actualização parcial e duplicado; `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T20, T37, T45, T46.

#### T55 — Input de telefone começa com `+244`

- **Âmbito:** mobile
- **Descrição:** O registo (`features/auth/screens/registration/screen.tsx`) e `C41` mostram o telefone num `Input` genérico (`shared/ui/index.tsx`) com `phone-pad` e placeholder `+244 900 000 000`, mas o valor começa vazio; o utilizador tem de escrever o indicativo e pode apagá-lo. Criar um campo de telefone reutilizável (ou uma variante do `Input`) que arranque com `+244 ` já preenchido, mantenha o prefixo ao editar (não deixa apagar os primeiros caracteres), aceite os nove dígitos nacionais com espaços/hífenes e devolva o valor normalizado por `normalizeAngolaPhone` ao submeter. O registo e `C41` devem usar o mesmo componente; o registo continua a exigir o número e a mostrar o erro junto do campo. Cuidar do teclado, do cursor e da acessibilidade, e não alterar o contrato da API nem a normalização existente.
- **Critério de conclusão:**
  - Ao abrir o registo e `C41`, o campo mostra `+244` e o utilizador só completa os nove dígitos.
  - Apagar não remove o prefixo; colar `923000111`, `244923000111` ou `+244 923 000 111` resulta no mesmo valor normalizado.
  - Um número com menos de nove dígitos mostra o erro existente e não submete.
  - O valor gravado em `POST /auth/register`/`PATCH /auth/me` continua `+2449XXXXXXXX`.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam, com teste do prefixo e da normalização.
- **Dependências:** T37, T41.

#### T56 — Listagem de propostas falha com “O cursor de paginação não é válido”

- **Âmbito:** api (principal), mobile
- **Descrição:** `P10`/`P13` (`features/(professional)/p10/screen.tsx`, `p13/screen.tsx`) listam propostas com `usePaginatedQuery` → `GET /proposals` e paginação por cursor; em uso a página seguinte devolve 400 “O cursor de paginação não é válido.” `listProposals` (`apps/api/src/modules/requests/requests.service.ts`) ordena por `[{createdAt:"desc"},{id:"desc"}]` e entrega o id ao cursor do Prisma; `findPage` (`apps/api/src/common/pagination.ts`) converte **qualquer** `PrismaClientKnownRequestError` em `invalidCursor`, incluindo falhas que não são do cursor. Reproduzir com mais de 20 propostas e com a API real (PGlite e PostgreSQL), registar o erro Prisma original e corrigir a paginação: usar um cursor composto estável (por exemplo `createdAt`+`id` codificados) ou keyset explícito em vez do cursor Prisma com `orderBy` composto; só mapear para `invalidCursor` um cursor realmente inválido/inexistente, não qualquer erro Prisma. Garantir que inserir/expirar propostas entre páginas não salta nem duplica itens e que o `nextCursor` volta a ser aceite. Não alterar o formato público sem versionar.
- **Critério de conclusão:**
  - Com mais de 50 propostas, a segunda e a terceira páginas carregam sem 400 e sem repetir/faltar itens.
  - Uma proposta nova/uma expiração entre páginas não quebra o cursor e não duplica a listagem.
  - Um cursor inválido devolve 400 `VALIDATION_ERROR`; outro erro Prisma não é mascarado como cursor inválido e fica no log com `requestId`.
  - Testes cobrem paginação completa, cursor inválido, mutação entre páginas e o mesmo comportamento em PGlite e PostgreSQL.
  - `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`test` passam.
- **Dependências:** T19, T29, T48.

#### T57 — Registar cada tarefa concluída nas memórias e no ledger

- **Âmbito:** docs
- **Descrição:** O estado real do projecto está em `docs/memorias.md` e o histórico de rulings/verificação em `docs/IMPLEMENTATION-LEDGER.md`; ao concluir T49–T56 (e qualquer tarefa futura), ambos ficam desactualizados se só `docs/task.md` for marcado. Tornar o registo obrigatório: por cada tarefa concluída, acrescentar uma entrada em `docs/memorias.md` com o comportamento actual (ecrãs/endpoints/ficheiros, decisões e limitações) e uma secção no `docs/IMPLEMENTATION-LEDGER.md` com a data, o que mudou, os rulings e a verificação executada (comandos, testes, resultados e limites do ambiente); actualizar o cabeçalho/“Próximos passos” de `docs/memorias.md` quando o estado mudar. Não marcar a tarefa como concluída em `docs/task.md` antes de os dois documentos reflectirem a mudança. T57 aplica-se a T49–T56 e às tarefas seguintes.
- **Critério de conclusão:**
  - Cada tarefa concluída tem entrada correspondente em `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md`, com data e verificação.
  - As entradas distinguem o que foi executado do que ficou por verificar e não apresentam um check não executado como passado.
  - `docs/memorias.md` descreve o estado actual (não só o histórico) e o ledger mantém a ordem dos rulings.
  - Nenhuma tarefa é marcada como concluída em `docs/task.md` sem as duas actualizações.
- **Dependências:** nenhuma; aplica-se a T49–T56.

### Checklist das correções

- [x] O cliente tem “+” central no menu e publica um pedido a partir dele.
- [x] O mapa abre com os tiles a 200, com atribuição e fallback.
- [x] O pagamento saiu do fluxo mobile sem quebrar reservas, conclusão ou avaliação.
- [x] O seed usa imagens coerentes com o serviço/pedido.
- [x] “Usar a minha localização” guarda a zona ou mostra erro específico, nunca o 500 genérico.
- [x] Perfil lista e edita dados sem “Ocorreu um erro inesperado”.
- [x] O telefone começa com `+244` no registo e na edição.
- [x] A listagem de propostas pagina sem “cursor de paginação inválido”.
- [x] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` foram actualizados por cada tarefa concluída.

---

## 7. Novas correcções reportadas em uso (5 de dezembro de 2026)

T58–T61 corrigem problemas vistos a partilhar, contactar, mapear e escolher datas/horas com a API real. Executam-se por ordem de ID, cada uma sem regressões. **Regra de registo:** ao concluir qualquer tarefa desta secção, actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` com o que mudou, os rulings e a verificação executada — T57 — e só depois marcar a tarefa como concluída. O “+” do cliente, o mapa, o pagamento, o seed, o perfil e o telefone de T49–T56 não podem regredir.

| Pedido                                                                                                                   | Tarefa |
| ------------------------------------------------------------------------------------------------------------------------ | ------ |
| Partilhar um serviço no WhatsApp devolve “Não foi possível partilhar” / “Não tens permissão para realizar esta operação” | T58    |
| O portefólio do prestador não mostra o contacto para ligar, WhatsApp ou mensagem do aparelho                             | T59    |
| Abrir o mapa dentro da app com a minha posição actual e o local do serviço, sempre actualizado                           | T60    |
| Datas/horas já passadas continuam seleccionáveis (ex.: às 14h, a opção das 12h de hoje)                                  | T61    |

#### T58 — Partilha de um serviço no WhatsApp devolve “Não tens permissão”

- **Âmbito:** api (principal), mobile
- **Descrição:** No perfil/serviço do prestador, `C11` (`features/(client)/c11/screen.tsx`) mostra o `ShareButton` com `kind="provider"` a qualquer cliente, mas `SharesService.authorizeTarget` (`apps/api/src/modules/shares/shares.service.ts`) só autoriza o `provider` quando `provider.userId === user.id`; um cliente que toca “Partilhar no WhatsApp” recebe 403 `FORBIDDEN` e o `ShareButton` mostra “Não foi possível partilhar” com “Não tens permissão para realizar esta operação”. Reproduzir com uma conta de cliente e um prestador verificado de outra conta, capturando `requestId`, `POST /shares` e a resposta. Corrigir a autorização para o que é público: partilhar o perfil/serviço de um prestador verificado deve ser permitido a qualquer conta autenticada, sem exigir ser o dono; `kind: request` continua restrito ao cliente dono. Manter a lista/revogação de links limitada ao `ownerId` (cada utilizador só vê e revoga os seus links), os limites por alvo/dia e a página pública opaca sem telefone, e-mail nem coordenadas exactas. Se o botão em `C14` representar um serviço específico, decidir e documentar se se partilha o perfil do prestador (`provider`) ou se é criado um `kind: service` com vista pública própria; não alargar o schema sem cobrir a vista pública e a privacidade. Não mostrar “Não tens permissão” para um prestador público. Tratar 403 só quando o alvo deixou de ser público/verificado ou a conta não tem sessão, com mensagem específica.
- **Critério de conclusão:**
  - Um cliente autenticado partilha o perfil/serviço de um prestador verificado de outra conta; `POST /shares` responde 201 e abre WhatsApp ou a partilha do sistema.
  - O dono continua a partilhar o seu perfil; um pedido continua a só ser partilhável pelo cliente dono, e um prestador não verificado devolve um erro específico (não o 403 genérico de dono).
  - Cada utilizador lista e revoga apenas os seus links; os limites de cinco por alvo e 20 por dia continuam.
  - A página pública e a API pública do link não mostram telefone, e-mail, coordenadas exactas nem dados internos; o log regista a acção sem esses dados.
  - `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam, com testes de cliente a partilhar prestador, pedido alheio recusado, privacidade da página e limites.
- **Dependências:** T19, T38, T44, T45, T46.

#### T59 — Contacto do prestador no portefólio (ligar, WhatsApp, mensagem)

- **Âmbito:** api (principal), mobile, contracts
- **Descrição:** Em `C11` (`features/(client)/c11/screen.tsx`) a secção “Portefólio” mostra as imagens/captions mas não o contacto do prestador; o cliente tem de sair da app para o procurar. Ao entrar no perfil/portefólio de um prestador aprovado, disponibilizar uma secção “Contactar” com três acções: **Ligar** (`tel:`), **WhatsApp** (`https://wa.me/<digits>?text=…`) e **Mensagem** (`sms:` com corpo; no iOS `sms:<n>&body=`, no Android `sms:<n>?body=`), usando o telefone normalizado `+2449XXXXXXXX` apenas no detalhe autenticado. Expor o telefone no `GET /providers/:id` (campo opcional, por exemplo `contactPhone`) para contas autenticadas, mas nunca na pesquisa (`GET /providers`), na página pública de partilha (`/s/:token`), em logs ou em notificações; se o número não existir, esconder as três acções e mostrar uma alternativa (mensagem in-app/pedido) sem bloquear o portefólio. Registar `provider.contact_revealed` na auditoria com `providerId` e origem (ligar/WhatsApp/SMS), sem o número. Não expor coordenadas exactas: o mapa continua na zona/centro do bairro. Manter o consentimento de partilha de T45 e a normalização de T55.
- **Critério de conclusão:**
  - No perfil/portefólio de um prestador com telefone, “Ligar” abre o marcador com `+244…`, “WhatsApp” abre a conversa com o número e “Mensagem” abre a app de SMS com o número.
  - Sem telefone, nenhuma das três acções aparece; o portefólio e o resto do perfil continuam a abrir.
  - O telefone não aparece na pesquisa, na página pública de partilha, nos links, nos logs nem em dados de outro utilizador; só no detalhe autenticado do prestador.
  - A auditoria regista a revelação por `providerId`/canal sem guardar o número, e o teste cobre URL de `tel`/`wa.me`/`sms` e a ausência do telefone na página pública.
  - `pnpm --filter api typecheck`/`test`, `pnpm --filter contracts test`/`build` (se aplicável) e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T19, T22, T38, T41, T45, T46, T55.

#### T60 — Mapa dentro da app com posição actual e do serviço, actualizado ao mover

- **Âmbito:** mobile (principal), docs
- **Descrição:** O mapa de `shared/components/LocationMap.tsx` é estático: mostra os tiles da zona e “Abrir no mapa” encaminha para o browser (`externalMapUrl`), sem marcar a posição actual nem acompanhar o movimento. Criar um mapa **dentro da app** (ecrã novo ou modo do componente) que marque a posição actual do utilizador e o local do serviço, e que se actualize enquanto o utilizador se aproxima: pedir permissão uma vez, subscrever `expo-location.watchPositionAsync` com precisão e intervalo adequados (por exemplo `Accuracy.Balanced`, `distanceInterval` 10–25 m), recentrar/“seguir-me” e recalcular os tiles com `mapTiles`/`moveMap` quando o centro muda; manter o marcador do serviço na zona/centro do bairro e mostrar distância/rumo. Parar a subscrição ao desmontar, ao passar a segundo plano e ao sair do ecrã; se a permissão for negada ou o GPS falhar, manter o mapa estático do serviço, o endereço e o link externo, com mensagem específica e sem repetir o pedido em ciclo. Não enviar a posição actual para a API nem a guardar no perfil; não expor coordenadas exactas do serviço. “Abrir no mapa” deve passar a abrir este mapa in-app quando possível, mantendo o link externo como alternativa. Documentar o consumo de bateria/precisão e o fallback.
- **Critério de conclusão:**
  - “Ver no mapa” abre o mapa dentro da app, com o marcador da posição actual e o marcador do serviço.
  - Ao mover-se, o mapa acompanha a posição e a distância ao serviço actualiza-se sem recarregar o ecrã; “seguir-me”/recentrar funciona.
  - Ao sair, a subscrição pára (sem updates em background); negar permissão ou falhar o GPS mostra o mapa estático/endereço e o link externo, sem erro genérico.
  - A posição actual não é enviada para a API/persistida; o serviço continua a mostrar a zona, não coordenadas exactas, e o link público não revela posição.
  - Testes cobrem o cálculo do centro/offsets, o recentrar e o fallback; `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T41, T50, T51, T53, T59.

#### T61 — Datas/horas passadas continuam seleccionáveis (transversal)

- **Âmbito:** mobile (principal), api, shared
- **Descrição:** A validação de datas/horas é só de formato (`dateIsValid`, `timeIsValid`, `timeRangeIsValid` em `shared/utils/availability.ts`) e `availableSlotStarts` (`shared/utils/slots.ts`) só filtra `available` da API; `agendaDays` começa hoje mas inclui horas já passadas. Exemplo: às 14h de 12/05/2026, a data 12/05/2026 continua válida e a opção 12:00 continua seleccionável, apesar de já ter passado. A API de disponibilidade (`availability.service.ts`/`generateSlots`) também devolve o slot das 12:00 como disponível (o guard de `BOOKING_TIME_IN_PAST` só existe na criação da reserva). Criar helpers transversais, com o fuso de Luanda, para “já passou” e “seleccionável”: uma data anterior a hoje e uma hora anterior à hora actual (com margem de antecedência acordada) não ficam activas; filtrar os dias e os slots antes de os mostrar e aplicar em `C14`/`C15` (reserva), `C51` (reagendar), `C16` (confirmação), `C19`/`C20`/`C21` (data preferida do pedido), `C43` (validade da proposta), `P09` (excepções), `P12` (validade/início da proposta) e `P22` (bloqueios). Mostrar o item como desactivado com “Já passou” (não seleccionável, sem submeter e sem alerta genérico), e não deixar o utilizador escolher uma data/hora inválida para depois receber “Ocorreu um erro inesperado”. O servidor deve devolver um código específico (`BOOKING_TIME_IN_PAST`/`VALIDATION_ERROR`) e nunca aceitar o slot passado; a API de slots não deve listar horas passadas de hoje. Manter a edição/consulta de registos históricos possível em modo leitura. A regra é transversal: qualquer nova área com data/hora usa os mesmos helpers.
- **Critério de conclusão:**
  - Às 14h, a data de hoje mostra apenas horas futuras; a opção das 12h não aparece ou está desactivada como “Já passou” em reserva, reagendamento, pedido, proposta, excepções e bloqueios.
  - Datas anteriores a hoje não são seleccionáveis em nenhuma área; uma data futura e horas futuras continuam a funcionar.
  - O servidor não devolve slots passados de hoje e recusa a criação/reserva/reagendamento com código específico, sem 500 nem mensagem genérica.
  - Registos históricos continuam a abrir em leitura; a regra usa o fuso `Africa/Luanda` e uma margem de antecedência documentada.
  - Testes com “agora” fixo cobrem hoje às 14h/12h, ontem/hoje/amanhã e o filtro de slots; `pnpm --filter mobile typecheck`/`lint`/`test` e `pnpm --filter api typecheck`/`test` passam.
- **Dependências:** T20, T28, T29, T40, T53, T55, T57.

### Checklist das novas correcções

- [x] Partilhar o perfil/serviço de um prestador verificado funciona para um cliente e a página pública não revela contactos.
- [x] O portefólio mostra “Ligar”, “WhatsApp” e “Mensagem” quando há telefone, e esconde-os quando não há.
- [x] O mapa abre dentro da app com a posição actual e o serviço, actualiza-se ao mover e pára ao sair.
- [x] Datas/horas passadas deixam de ser seleccionáveis em todas as áreas e a API não lista slots passados.
- [ ] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` foram actualizados por cada tarefa concluída (T57).

---

## 8. Novas correcções reportadas em uso (5 de dezembro de 2026)

T62–T70 registam os pedidos desta ronda: modo de atendimento no serviço/pedido, opções do mapa, spinner nos botões assíncronos, horários passados na reserva, ícones reais em vez de glifos, quebra de linha em vez de `·`, contacto e WhatsApp do prestador, reorganização do menu do cliente e nova inspecção de “Usar a minha localização”. Executam-se por ordem de ID, cada uma sem regressões. **Regra de registo:** ao concluir qualquer tarefa desta secção, actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` com o que mudou, os rulings e a verificação executada — T57 — e só depois marcar a tarefa como concluída. As correcções de T49–T61 não podem regredir.

| Pedido                                                                                                                               | Tarefa |
| ------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| O profissional define se o serviço é no estabelecimento, ao domicílio ou ambos; o cliente escolhe o mesmo ao criar o pedido          | T62    |
| Identificar como o mapa pode ser melhorado e que opções mostrar                                                                      | T63    |
| Todos os botões que carregam algo devem ter spinner dentro                                                                           | T64    |
| Na reserva, horas já passadas do dia continuam seleccionáveis (ex.: às 19h, 15:00 de hoje)                                           | T65    |
| Remover `✓` e usar ícones reais em vez de glifos de texto                                                                            | T66    |
| Remover o separador `·` e usar quebra de linha em toda a aplicação                                                                   | T67    |
| Detalhe do prestador com contacto, WhatsApp, e-mail; abrir app de contactos; WhatsApp 1 e WhatsApp 2 no perfil                       | T68    |
| “Terminar sessão” e “Localização” saem de Definições do cliente; Definições desaparece do menu e Localização passa a opção do Perfil | T69    |
| “Usar a minha localização” continua a falhar depois de T53                                                                           | T70    |

#### T62 — Modo de atendimento no serviço e no pedido

- **Âmbito:** api (principal), prisma, contracts, mobile, docs
- **Descrição:** Hoje o serviço e o pedido não dizem onde o atendimento acontece; o cliente só descobre pelo texto da descrição ou pergunta ao profissional. Adicionar um modo de atendimento explícito com três valores — **No estabelecimento**, **Ao domicílio** e **Ambos** — ao serviço e ao pedido. Na API/Prisma, acrescentar `serviceMode` (enum ou `VarChar` com `ESTABLISHMENT`/`DOMICILE`/`BOTH`, por exemplo) a `Service` e a `ServiceRequest`, com default seguro para os registos existentes (`ESTABLISHMENT`, o caso mais comum no seed) e migração compatível; validar no contrato partilhado (`packages/contracts`) e aceitar o campo na criação/edição de serviço e na criação/edição de pedido, rejeitando valores desconhecidos com `VALIDATION_ERROR`. No mobile, `P07` (`features/(professional)/p07/screen.tsx`) mostra o selector com `Segmented` ao criar/editar serviço, pré-preenchido a partir do existente; `C21` (`features/(client)/c21/screen.tsx`, criar pedido) mostra o mesmo selector, pré-preenchido com o modo do serviço escolhido e editável; `C14`/detalhe do serviço e o detalhe do pedido mostram o modo em texto (“No estabelecimento”, “Ao domicílio” ou “No estabelecimento ou ao domicílio”), e a pesquisa/lista pode filtrar por modo. Não alterar o preço nem a disponibilidade por causa do modo nesta tarefa; não obrigar morada para “Ao domicílio” enquanto o pedido não tiver morada estruturada — se o modo for “Ao domicílio”/“Ambos”, mostrar a zona pública do profissional e pedir a morada na confirmação apenas se esse campo já existir. Actualizar `docs/MVP.md` e `docs/user-account.md`. Testes de contrato/API para default, criação/edição e valor inválido, e testes mobile do selector e da apresentação.
- **Critério de conclusão:**
  - Ao criar um serviço, o profissional escolhe No estabelecimento, Ao domicílio ou Ambos; ao reabrir para editar, o valor está seleccionado e é guardado.
  - Ao criar um pedido, o cliente escolhe o modo (pré-preenchido pelo serviço), e o pedido guarda esse valor; o detalhe mostra o modo em texto legível.
  - Serviços/pedidos antigos continuam a abrir com o default documentado, sem 500 nem campo vazio na UI.
  - Um valor inválido devolve 400 `VALIDATION_ERROR`; nenhum ecrã envia o campo em falta.
  - `pnpm --filter api typecheck`/`test`, `pnpm --filter contracts build`/`test` (se aplicável) e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T05, T14, T20, T22, T51, T57.

#### T63 — Opções do mapa: legenda, filtro por raio/categoria, lista e controlos

- **Âmbito:** mobile (principal), docs
- **Descrição:** O mapa actual (`shared/components/LocationMap.tsx`, `shared/utils/map.ts`) só mostra os tiles da zona e “Abrir no mapa”, sem opções de exploração; T60 trata do mapa in-app com posição actual e do serviço. Esta tarefa define as opções de mapa que faltam para orientar o cliente: (1) **legenda** dos marcadores (posição actual, serviço, estabelecimento) e atribuição visível; (2) **filtro por categoria** e **raio** (1/3/5/10 km ou “toda a zona”) sincronizado com os filtros de descoberta, com “Limpar”; (3) **lista alternativa** (“Ver lista”) com os mesmos resultados ordenados por distância, para acessibilidade e para quando o mapa falhar; (4) **controlos** de recentrar, zoom +/- e “seguir-me”, com estados claros; (5) **clusterização** quando há muitos marcadores, abrindo a lista ao tocar; (6) **estado vazio/erro** com mensagem específica e link externo. Implementar primeiro legenda, raio/categoria, lista e controlos; agrupamento e camadas ficam documentados como fase seguinte se não couberem no âmbito. Manter os tiles CARTO com atribuição, não enviar a posição para a API, não expor coordenadas exactas do serviço e manter o fallback estático. Actualizar os testes de `map.test.ts` (centro, offsets, raio) e `docs/MVP.md`.
- **Critério de conclusão:**
  - O mapa mostra legenda dos marcadores e a atribuição “© OpenStreetMap · © CARTO”.
  - O filtro de categoria/raio altera os resultados e o mapa, e “Limpar” repõe a zona; a lista mostra os mesmos resultados ordenados por distância.
  - “Recentrar”, zoom e “seguir-me” funcionam sem recarregar o ecrã; sem permissão/GPS o mapa mantém o fallback e a lista.
  - Muitos marcadores não tornam o mapa inutilizável (agrupamento ou limite documentado); o estado vazio/erro tem mensagem específica e link externo.
  - A posição actual não é enviada para a API nem guardada; o serviço continua a mostrar a zona e não coordenadas exactas.
  - `pnpm --filter mobile typecheck`/`lint`/`test` passam, com testes de raio/centro e do estado vazio.
- **Dependências:** T41, T50, T53, T60, T61, T70.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T64 — Spinner dentro de todos os botões que carregam algo

- **Âmbito:** mobile (principal), docs
- **Descrição:** Vários botões mudam só o texto para “A carregar…”, “A obter localização…”, “A preparar link…”, “A remover…” ou ficam sem feedback nenhum (`PrimaryButton`/`SecondaryButton` em `shared/components/design.tsx` só têm `label`/`onPress`/`disabled`). Criar suporte de carregamento nos botões base (`loading`, `loadingLabel` opcional) que mostre um `ActivityIndicator` **dentro** do botão, à esquerda do texto ou no lugar do texto, mantenha a largura/altura, desactive toques repetidos, exponha `accessibilityState={{ busy, disabled }}` e mantenha o rótulo acessível; usar a cor contrastante do botão. Aplicar em todos os botões assíncronos da aplicação: autenticação/registo, guardar perfil/serviço, reservar/reagendar/cancelar, aceitar/recusar proposta, “Carregar mais” (`C10`, `C13`, `C22`, `C25`, `C28`, `C30` e equivalentes do profissional), partilha, upload, remoção de localização e confirmações. Remover os rótulos textuais “A carregar…” onde o spinner já comunica o estado (manter texto específico quando acrescenta informação, por exemplo “A remover…”), sem mudar o comportamento de erro/sucesso. Actualizar os testes de componentes para o estado `loading` e `busy`.
- **Critério de conclusão:**
  - Qualquer botão que dispara um pedido mostra um spinner dentro do botão durante o pedido e volta ao normal no fim (sucesso ou erro).
  - Durante o carregamento, toques repetidos não enviam o pedido duas vezes; o botão continua legível e acessível (`busy`/`disabled`).
  - “Carregar mais” mostra o spinner dentro do botão e não muda a altura da lista nem salta o scroll.
  - Nenhum botão fica sem feedback visual enquanto espera a API; os rótulos “A carregar…” deixam de ser a única indicação.
  - `pnpm --filter mobile typecheck`/`lint`/`test` passam, com teste do botão em `loading`.
- **Dependências:** T37, T41, T45, T46, T47, T57.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T65 — Reserva: horas passadas do próprio dia desactivadas

- **Âmbito:** mobile (principal), api, shared
- **Descrição:** Reforça T61 no fluxo de reserva: ao escolher a data de hoje, a lista de horas ainda mostra opções já passadas. Exemplo reportado: são 19h de 12/05/2026, a data 12/05/2026 continua aceite e a opção 15:00 continua seleccionável; ao confirmar, a API recusa com `BOOKING_TIME_IN_PAST` ou o cliente recebe um erro genérico. Em `C15` (`features/(client)/c15/screen.tsx`) e nas utils de slots (`shared/utils/slots.ts`, `shared/utils/availability.ts`), filtrar/marcar como indisponíveis as horas anteriores a “agora” no fuso `Africa/Luanda`, com margem de antecedência acordada (por exemplo 30 min) e relógio injectável para testes; o item aparece desactivado com “Já passou” (ou é omitido, conforme o padrão de T61), não selecciona, não destaca e não permite submeter; se a hora passar enquanto o ecrã está aberto, a opção desactiva-se sem perder a data escolhida. A API (`availability.service.ts`/`generateSlots`) deixa de devolver slots passados de hoje e a criação/reagendamento recusa com `BOOKING_TIME_IN_PAST`/`VALIDATION_ERROR`, sem 500; registos históricos continuam em leitura. Testes com “agora” fixo às 19h (15:00 desactivada, 20:00 disponível) e às 00:05 (dia anterior inválido).
- **Critério de conclusão:**
  - Às 19h, a data de hoje mostra 15:00 desactivada como “Já passou” (ou ausente) e 20:00 seleccionável; não é possível submeter 15:00.
  - O servidor não lista 15:00 e recusa a reserva com código específico, sem 500 nem mensagem genérica.
  - Uma hora que passa com o ecrã aberto fica desactivada sem perder a data; mudar de data recalcula as horas.
  - A regra usa `Africa/Luanda` e a margem documentada; datas/horas futuras continuam a funcionar e o histórico abre em leitura.
  - Testes cobrem hoje às 19h/15h, ontem/hoje/amanhã e o filtro da API; `pnpm --filter mobile typecheck`/`lint`/`test` e `pnpm --filter api typecheck`/`test` passam.
- **Dependências:** T20, T28, T29, T40, T53, T55, T57, T61.

#### T66 — Ícones reais em vez de glifos `✓`/`★`/`›`

- **Âmbito:** mobile (principal), docs
- **Descrição:** A UI usa caracteres de texto como `✓` (“✓ Identidade verificada”, “✓ Estabelecimento verificado”, `SelectField`), `★` (avaliação) e `›` (setas de linha) misturados com o texto, o que quebra o alinhamento, não escala com o tamanho da fonte e é lido de forma estranha por leitores de ecrã. Substituir os glifos por ícones reais do conjunto existente (`shared/constants/design/icons.ts` e o componente de ícone usado em `design.tsx`), com tamanho/cor consistentes e `accessibilityLabel` significativo (por exemplo “Identidade verificada”, “Avaliação 4,9”, “Abrir”); o `✓` de selecção em `SelectField` passa a ícone de check, o `★` a ícone de estrela e o `›` a ícone de seta. Aplicar em `C11`, `C12`, `C14`, `P20`, `SelectField`, listas/detalhes com estado ou rating e nas restantes vistas que usam glifos (excluir os JSON de referência de design, que são artefactos). Não mudar textos nem dados; manter o fallback textual quando o ícone não existir. Actualizar `docs/MVP.md` se a apresentação mudar e cobrir com teste a selecção do `SelectField` e a etiqueta acessível.
- **Critério de conclusão:**
  - Nenhum ecrã da aplicação mostra `✓`, `★` ou `›` como parte de uma frase; o estado/rating/seta é um ícone alinhado e colorido.
  - O leitor de ecrã anuncia o significado (“Identidade verificada”, “Avaliação…”, “Abrir…”) em vez do glifo.
  - O ícone de check do `SelectField` continua a marcar a opção escolhida e o teste existente passa.
  - Textos e dados não mudam; os JSON de referência de design ficam intactos.
  - `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T37, T41, T45, T57.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T67 — Remover o separador `·` e usar quebra de linha

- **Âmbito:** mobile (principal), docs
- **Descrição:** Muitos textos juntam informações com `·` numa só linha (“Ana Manuel · Estúdio Raiz”, “2 h 30 min · No salão”, “✓ Identidade verificada ★ 4,9 (128)”, “14:00–16:30 · Hora de Angola”, “Talatona · Luanda”), que fica denso e difícil de ler em ecrãs pequenos e com leitor de ecrã. Remover o separador `·` da UI e apresentar cada informação em **linha própria** (ou numa segunda linha secundária), com espaçamento consistente, sem perder informação nem alterar dados. Aplicar de forma transversal em `C11`, `C12`, `C14`, `C15`, `C18`, `C26`, `C45`, `P20` e restantes ecrãs/listas com `·` (excluir textos legais que usem `·` como pontuação e os JSON de referência). Manter acessibilidade: cada linha é um `Text` separado ou o texto tem quebras reais, sem `·` escondido; verificar que a linha secundária continua truncada correctamente. Actualizar `docs/MVP.md` e cobrir com teste de renderização onde já exista.
- **Critério de conclusão:**
  - Nenhuma frase visível da aplicação usa `·` para separar informações; nome/local, duração/modo, estado/rating e data/hora aparecem em linhas separadas.
  - A informação não se perde, o layout não parte em ecrãs pequenos e os textos secundários continuam legíveis.
  - O leitor de ecrã lê as informações em sequência, sem “ponto médio”.
  - Padrões legais/documentais e os JSON de referência ficam intactos.
  - `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T37, T41, T45, T57.

#### T68 — Contacto do prestador, WhatsApp 1/2 e e-mail no perfil e detalhe

- **Âmbito:** api (principal), prisma, contracts, mobile, docs
- **Descrição:** O detalhe do prestador (`C11`/`C12`) mostra portefólio e “Enviar mensagem”, mas não o contacto directo; o perfil profissional não tem WhatsApp. Acrescentar ao perfil do profissional os campos **WhatsApp 1**, **WhatsApp 2** (opcionais, normalizados `+2449XXXXXXXX`) e **e-mail de contacto** (opcional, validado), editáveis em `P02`/dados do profissional, todos opcionais e mostrando só os preenchidos. No detalhe autenticado do prestador, acrescentar a secção “Contactar” com: **Ligar** (`tel:` do telefone existente), **WhatsApp 1**, **WhatsApp 2** (`https://wa.me/<digits>?text=…`), **Mensagem** (`sms:` com corpo) e **E-mail** (`mailto:`); “Ligar” abre o marcador e, onde o sistema permitir, o cartão de contacto do aparelho com a opção de guardar/obter contacto (não inventar API de contactos no iOS; usar `tel:` e o cartão do sistema, com fallback para copiar o número). Se o campo não existir, esconder a acção correspondente sem bloquear o resto. Expor o contacto apenas no detalhe autenticado (`GET /providers/:id`), nunca na pesquisa, na página pública de partilha, nos logs ou nas notificações; registar `provider.contact_revealed` com `providerId` e canal, sem o número. Manter T59 (telefone) e T45 (consentimento/privacidade). Migração compatível, contratos actualizados, testes de normalização/validação, da presença das acções e da ausência do contacto na página pública.
- **Critério de conclusão:**
  - O profissional guarda WhatsApp 1/2 e e-mail no perfil; valores inválidos mostram erro no campo e não são gravados.
  - Num prestador com telefone/WhatsApp/e-mail, o detalhe mostra Ligar, WhatsApp 1, WhatsApp 2, Mensagem e E-mail; cada acção abre a app correcta com o número/e-mail certo.
  - “Ligar” abre o marcador e permite guardar/obter o contacto no aparelho quando suportado; sem esse suporte, o número pode ser copiado.
  - Campos em falta escondem só a acção correspondente; o resto do perfil continua a abrir.
  - Contacto não aparece na pesquisa, na página pública de partilha, nos logs nem em notificações; a auditoria regista o canal sem o número.
  - `pnpm --filter api typecheck`/`test`, `pnpm --filter contracts test`/`build` (se aplicável) e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T19, T22, T38, T41, T44, T45, T46, T55, T59, T70.

#### T69 — Menu do cliente: tirar Definições, Localização e Terminar sessão para o Perfil

- **Âmbito:** mobile (principal), docs
- **Descrição:** O menu do cliente mostra cinco itens com “+” central e ainda “Definições” (`C30`), onde estão “Localização” e “Terminar sessão”. Reorganizar: **remover “Definições” do menu do cliente** (o item e a rota de topo), **mover “Terminar sessão” para o Perfil** (`C29`/`C41`) e **mover “Localização” para uma nova opção “Localização” dentro do Perfil** (`C29`), mantendo notificações e privacidade onde já estão ou no Perfil conforme o desenho actual. O ecrã `C30` deixa de ser alcançável pelo menu; se ficar rota legada, redireccionar para o Perfil/Localização ou removê-la, sem deixar links pendentes. A nova opção “Localização” reutiliza o conteúdo de `C30` (estado, consentimento, usar/definir/remover) e “Terminar sessão” aparece no fundo do Perfil com confirmação. Actualizar `shared/components/design.tsx` (tab set do cliente), `shared/constants/design/routes.ts` e os ecrãs `C29`/`C30`/`C41`; o menu do profissional não muda. Verificar que “+” central, reservas, pedidos, mensagens e perfil continuam a navegar e que o Perfil tem todas as opções que saíram de Definições.
- **Critério de conclusão:**
  - O menu do cliente deixa de mostrar “Definições”; o “+” central e os restantes itens continuam a funcionar.
  - “Terminar sessão” só aparece no Perfil (com confirmação) e termina a sessão a partir daí.
  - O Perfil mostra a opção “Localização”, que abre o estado/consentimento e permite usar, definir e remover a zona como antes.
  - `C30` não é alcançável pelo menu e não há links pendentes para ele; se a rota ficar, redirecciona para o Perfil/Localização.
  - O menu do profissional não muda; nenhuma opção de notificações/privacidade se perde.
  - `pnpm --filter mobile typecheck`/`lint`/`test` passam, com teste das rotas/tab sets.
- **Dependências:** T24, T37, T41, T45, T46, T53, T57, T70.
- **Estado:** concluída a 8 de dezembro de 2026. O menu do cliente continua com cinco itens (Início, Reservas, “+”, Pedidos, Perfil) e não tem “Definições”. O `C29` trocou a opção “Definições” por **“Localização”**, que abre o novo ecrã `features/(client)/c29/location.tsx` em `/client/c29/location` (rota sem código de design, `profileLocationRoute` em `shared/constants/design/routes.ts`) com a gestão que vivia em `C30`: estado da zona, consentimento, usar a minha localização, definir manualmente e remover. O “Terminar sessão” passou para o fundo do `C29` (`SignOutButton` com `confirm`, que pede confirmação antes de revogar a sessão) e deixou de existir em `C30`. O `C30` ficou só com um `Redirect` para `/client/c29/location`, pelo que links antigos não ficam pendentes; `C06` (definir manualmente) passou a devolver a `profileLocationRoute` quando `returnTo=C29` e o `C07` abre a mesma gestão. Os tab sets saíram de `shared/components/design.tsx` para `shared/constants/design/tabs.ts` (`tabSets`, `tabSetFor`) para poderem ser testados sem React Native; `signOutSurface.customer` passou de `C30` para `C29`. O menu do profissional não mudou. Verificação: `pnpm --filter mobile lint` limpo, **168 testes em 28 ficheiros** (3 novos em `tabs.test.ts`), `tsc --noEmit` só com o erro pré-existente de `@expo/vector-icons` em `contact-action.tsx` e `expo export --platform web` concluído. Limitação: sem inspecção visual em browser/dispositivo; a confirmação usa o diálogo do sistema (web: `confirm`).

#### T70 — “Usar a minha localização” continua a falhar: inspecção e correcção

- **Âmbito:** mobile (principal), api
- **Descrição:** Depois de T53, “Usar a minha localização” volta a não funcionar no cliente (botão sem efeito, erro ou mensagem inesperada). Reproduzir em web e nativo com a API real e sessão de cliente, a partir de `C06`/`C08`/`C30`/novo Perfil → Localização, capturando `requestId`, rota, payload e stack; inspeccionar `useAutomaticLocation`, `core/location/deviceLocation.ts`, `GET /geography/reverse`, `PATCH /auth/me`, stores e permissões. Cobrir os casos: permissão negada, permissão “só desta vez”, GPS desligado, timeout, coordenadas fora da área conhecida, zona sem bairro, conta sem `UserProfile`, token expirado, duplo toque e pedido concorrente; confirmar que o botão não fica preso em “A obter localização…” e que o spinner de T64 aparece. Corrigir a causa (rota/validação/payload/estado), devolver mensagem específica (`LOCATION_PERMISSION_DENIED`, `LOCATION_UNAVAILABLE`, `GEOGRAPHY_UNAVAILABLE`) e fallback manual, nunca “Ocorreu um erro inesperado” sem `requestId`; não repetir o pedido de permissão em ciclo. Adicionar testes do hook/fluxo com permissão concedida/negada e reverse 200/400/404 e actualizar `docs/memorias.md` com a causa encontrada.
- **Critério de conclusão:**
  - Com permissão e zona conhecida, tocar “Usar a minha localização” guarda a zona e actualiza pesquisa/Perfil sem erro e sem ficar preso a carregar.
  - Permissão negada, GPS desligado, timeout, coordenadas fora da área ou conta sem perfil mostram mensagem específica e fallback manual, sem 500 genérico.
  - O log identifica a causa por `requestId` e não expõe coordenadas exactas nem telefone.
  - Tocar duas vezes ou em concorrência não duplica `PATCH`/`reverse` nem deixa o botão bloqueado; o pedido de permissão não entra em ciclo.
  - `GET /geography/reverse` responde 200/400/404 documentados e `PATCH /auth/me` mantém 200; testes do hook e da API passam.
  - `pnpm --filter mobile typecheck`/`lint`/`test` e `pnpm --filter api typecheck`/`test` passam.
- **Dependências:** T40, T41, T45, T46, T53, T57, T64, T69.

### Checklist das novas correcções

- [x] O serviço e o pedido têm modo de atendimento (estabelecimento/domicílio/ambos), editável e visível no detalhe.
- [ ] O mapa tem legenda, filtro de categoria/raio, lista alternativa e controlos, com fallback.
- [ ] Todos os botões assíncronos mostram spinner dentro do botão e bloqueiam toques repetidos.
- [ ] Horas passadas do próprio dia estão desactivadas na reserva e a API não as devolve.
- [ ] `✓`/`★`/`›` foram substituídos por ícones reais com etiqueta acessível.
- [ ] O separador `·` saiu da UI e cada informação aparece em linha própria.
- [ ] O detalhe do prestador tem contacto/WhatsApp 1/WhatsApp 2/mensagem/e-mail, e o perfil guarda esses campos.
- [ ] O menu do cliente perdeu Definições; Localização e Terminar sessão estão no Perfil.
- [ ] “Usar a minha localização” funciona ou mostra erro específico, sem 500 genérico.
- [ ] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` foram actualizados por cada tarefa concluída (T57).

---

## 9. Erro reportado em uso (6 de dezembro de 2026)

Registo de origem: `docs/error.md`. Um único incidente, com causa já confirmada: **a base a que a API local se liga está atrasada em relação ao histórico de migrations**, não é um defeito de regra de negócio nem do payload. O cliente Prisma gerado conhece `Service.serviceMode` (T62), a migration `20261205000000_service_mode` está versionada, mas a base local foi criada/actualizada fora do histórico (`db push`/PGlite) e não tem a coluna. A listagem de profissionais (`ProvidersService.list` → `findPage` → `provider.findMany` com `include.services`) falha antes de qualquer lógica de negócio.

Incidente de referência: `2026-12-06 00:24` (WAT), `GET /api/v1/providers` → `500 INTERNAL_ERROR`, `requestId=439cfed7-39bc-48bc-86bb-50e3a3ccbe2e`, `PrismaClientKnownRequestError: The column 'Service.serviceMode' does not exist in the current database`. Severidade 🔴 bloqueante — a pesquisa/entrada do cliente não abre.

| Item do `error.md`                                                            | Tarefa |
| ----------------------------------------------------------------------------- | ------ |
| Aplicar o histórico de migrations à base local e validar a listagem            | T71    |
| Prevenir a repetição: falhar cedo com schema atrasado e documentar o arranque  | T72    |

**Regra desta secção:** nenhuma das correcções altera regras de negócio nem o payload da listagem. Se uma migration falhar por objecto já existente, resolver o histórico (não esconder com `db push`) e registar a excepção e a decisão no `docs/IMPLEMENTATION-LEDGER.md`, como em T53/T54. Ao concluir, actualizar `docs/memorias.md`, o ledger e a linha de “Estado” de `docs/error.md` (T57).

**Estado:** T71 concluída a 7 de dezembro de 2026 (ver `docs/error.md`, secção 4). A base real tinha duas avarias: o data dir PGlite sem as pastas vazias padrão e nenhuma tabela `_prisma_migrations` (13 pendentes, não 6). Reparada a base, reconciliado o histórico com `migrate resolve --applied` para `init`, `postgis_geography` (excepção PGlite) e `otp_ip_rate_limit`, e aplicadas as 10 restantes por `migrate deploy`. `migrate status` está “up to date”, `GET /api/v1/providers` responde 200 e a suite da API passa. A prevenção ficou na T72, concluída no mesmo dia.

#### T71 — Sincronizar a base de desenvolvimento com o histórico de migrations

- **Âmbito:** api (prisma), infra, docs
- **Descrição:** O `Service.serviceMode` existe em `apps/api/prisma/schema.prisma` (`Service` e `ServiceRequest`, `VarChar(20) NOT NULL DEFAULT 'ESTABLISHMENT'`) e na migration `20261205000000_service_mode`, mas a base de desenvolvimento responde com a coluna em falta. Sequência: (1) confirmar a base em uso (`DATABASE_URL` de `apps/api/.env`, `postgres@127.0.0.1:55432/postgres`) e arrancar a base com `pnpm --filter api db:dev` (o script só abre o socket PGlite, não migra); (2) parar a API antes de mexer na base; (3) correr `prisma migrate status` e registar as 6 pendentes (`20261130000000_user_phone_unique`, `20261130010000_share_links`, `20261130020000_request_images`, `20261201000000_profile_location_consent`, `20261204000000_service_photos`, `20261205000000_service_mode`); (4) aplicar o histórico com `pnpm --filter api exec prisma migrate deploy` — **não** usar `prisma db push` para alinhar, porque repete o problema no próximo campo; (5) se uma migration falhar porque o objecto já existe (coluna, tabela ou índice criados por `db push`), escolher caso a caso: se o efeito já está presente e foi verificado por consulta ao catálogo (`information_schema`/`pg_indexes`), reconciliar o histórico com `prisma migrate resolve --applied <migration>`; se estiver parcialmente aplicado, tornar o SQL idempotente (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) sem perder dados e confirmar que o SQL continua a correr de zero numa base limpa. A migration `20261130000000_user_phone_unique` pode falhar por telefones duplicados: identificar os duplicados e corrigir os dados antes de a aplicar, nunca remover ou ignorar a restrição. (6) `prisma generate` e `prisma validate`; (7) arrancar a API e validar a listagem e os ecrãs que dependem do modo de atendimento. Registar em `docs/error.md` a decisão tomada para cada migration reconciliada e o `requestId` do incidente.
- **Critério de conclusão:**
  - `pnpm --filter api exec prisma migrate status` devolve “Database schema is up to date!” contra a base de `apps/api/.env`, sem pendentes.
  - `Service.serviceMode` e `ServiceRequest.serviceMode` existem na base, e `prisma validate`/`prisma generate` passam.
  - `GET /api/v1/providers` devolve **200** com a lista real (incluindo `serviceMode` em cada serviço), sem `PrismaClientKnownRequestError`; a listagem de pedidos (`prisma.serviceRequest.findMany`) também responde sem erro de coluna.
  - Nenhuma migration foi escondida com `db push`; toda a reconciliação ficou registada no ledger e em `docs/error.md`, com justificação de ausência de perda de dados.
  - `pnpm --filter api typecheck` e `pnpm --filter api test` passam (a suite unitária não depende da base; a de integração continua a exigir `TEST_DATABASE_URL`).
- **Dependências:** T62, T57.

#### T72 — Falhar cedo quando o schema da base está atrasado

- **Âmbito:** api (arranque), infra, docs
- **Descrição:** Hoje nem o arranque local (`tsx watch src/main.ts`) nem `db:dev` verificam o histórico; a API sobe com schema antigo e só falha no primeiro `findMany`. O entrypoint de produção (`infra/docker/api-entrypoint.sh`) já aplica `prisma migrate deploy`, mas não confirma o estado. Acrescentar: scripts `db:status` (só leitura) e `db:migrate` (`migrate deploy`) em `apps/api/package.json`; verificação no arranque — em `bootstrap()`/`PrismaService.onModuleInit`, consultar `_prisma_migrations` (ou correr `prisma migrate status` a partir de um processo filho no script `predev`/`prestart`) e **abortar com mensagem explícita e exit 1** quando houver migrations por aplicar, listando-as e indicando `pnpm --filter api db:migrate`; escape hatch documentada `SKIP_MIGRATION_CHECK=1` para testes/ferramentas que criam a base por outro caminho. No entrypoint da imagem, correr `migrate status` depois do `deploy` e falhar se não estiver “up to date”. Actualizar `README.md` (secção de arranque local: `db:dev` → `db:migrate` → seed → `dev`), `docs/runbook-pilot.md` (o passo 4 deixa de ser manual e passa a ser imposto) e `.env.example`/template de piloto com a nova variável. Não alterar o comportamento do CI, que já aplica e verifica migrations.
- **Critério de conclusão:**
  - Com 6 migrations pendentes, a API **não** arranca: a mensagem nomeia as pendentes, indica o comando de correcção e o processo sai com código ≠ 0, sem aceitar pedidos.
  - Com a base actualizada, o arranque continua normal e `GET /api/v1/providers` responde 200.
  - `SKIP_MIGRATION_CHECK=1` permite arrancar sem a verificação e está documentada como uso restrito.
  - O entrypoint da imagem falha de forma visível se `migrate deploy` deixar pendentes.
  - `README.md`/`docs/runbook-pilot.md` descrevem a ordem `db:dev` → `db:migrate` → seed → API, e o erro deixa de poder acontecer por esquecimento.
  - `pnpm --filter api typecheck`/`lint`/`test` passam (teste do guard com histórico pendente e actualizado, sem base real).
- **Dependências:** T71, T43.
- **Estado:** concluída a 7 de dezembro de 2026. Novo `src/prisma/migration-guard.ts` lê `_prisma_migrations` (histórico ausente conta como tudo pendente) e compara com `prisma/migrations`; `bootstrap()` aborta com `PendingMigrationsError`, lista as pendentes, indica `pnpm --filter api db:migrate`/`db:status` e sai com código 1 antes de abrir o socket. `SKIP_MIGRATION_CHECK=1` desliga a verificação com aviso no log. Scripts `db:status`, `db:migrate` (api e raiz); `db:migrate` marca a migration PostGIS como aplicada apenas quando não há PostGIS e não é produção (ruling 40), pelo que a sequência `db:dev` → `db:migrate` → seed → `dev` funciona numa base PGlite vazia. O entrypoint corre `migrate status` depois do `deploy`. README, runbook, `.env.example`, `.env.pilot.example` e `/apps/api/.env.example` actualizados. Verificação: base PGlite nova migrada 13/13; API com migration extra pendente sai com `exit 1` e nomeia-a; `SKIP_MIGRATION_CHECK=1` arranca (200 em `/providers`); base em dia arranca com “Schema em dia: 13 migrations aplicadas”; api **202 verdes + 15 ignorados**.

### Checklist desta correcção

- [x] `prisma migrate status` está “up to date” na base de desenvolvimento e as colunas `serviceMode` existem.
- [x] `GET /api/v1/providers` responde 200 com a lista real; o incidente `439cfed7-…` fica registado como corrigido em `docs/error.md`.
- [x] Nenhuma migration foi substituída por `db push`; reconciliações ficaram no ledger com justificação.
- [x] A API recusa arrancar com schema atrasado (`exit 1` com as pendentes listadas) e a documentação de arranque local está actualizada (T72).
- [x] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` actualizados (T57).

## 10. Erro reportado em uso (7 de dezembro de 2026) — e-mail OTP não chega

Registo de origem: `docs/error.md` (secção 4). Sintoma: pedido de OTP devolve sucesso, mas o utilizador não recebe o e-mail.

| Item do `error.md` | Tarefa |
| --- | --- |
| Diagnóstico: SMTP configurado como Ethereal (captura, sem entrega real) + falta de timeout/log/preview no fluxo | T73 |
| Configurar SMTP real no piloto e validar entrega fim-a-fim | (operacional, ver T47/runbook) |

**Causa raiz confirmada (ambiente local):** `SMTP_HOST=smtp.ethereal.email` (Ethereal) aceita e captura a mensagem mas não entrega a caixas reais; o código parecia “não enviado”. O transporte SMTP em si estava funcional (verify/sendMail OK, preview URL gerada). Causas secundárias a confirmar por ambiente: `SMTP_HOST` vazio, credenciais/TLS/rede inválidas, `DEV_OTP` mal configurado, processo não reiniciado após mudar `.env`.

#### T73 — Tornar falha/diagnóstico de envio de OTP explícito e documentar SMTP real

- **Âmbito:** api (identity/mail), contracts, docs
- **Descrição:** `MailService.sendOtp` não tinha timeout de ligação e engolia o motivo do erro; com Ethereal (captura) não havia indicação de que a entrega não é real. Aplicar: timeouts SMTP (`connectionTimeout/greetingTimeout/socketTimeout`), log do motivo real em falha, log explícito quando a mensagem é capturada por Ethereal e retorno do `previewUrl`; `IdentityService.requestOtp` expõe `mailPreviewUrl` na resposta quando existir (Ethereal). Não alterar o comportamento de `DEV_OTP` (continua a devolver `devCode`). Documentar em `docs/error.md` e confirmar que piloto usa SMTP real (`.env.pilot.example`), `DEV_OTP=false` e reinício da API.
- **Critério de conclusão:**
  - Falha SMTP devolve `EMAIL_DELIVERY_FAILED`/`EMAIL_DELIVERY_UNAVAILABLE` com motivo registado no log (sem vazar segredo).
  - Com Ethereal configurado, o log/response identifica captura (preview URL) e não entrega real.
  - Com SMTP real válido, o pedido OTP resulta em e-mail recebido e log `Código OTP enviado por e-mail...`.
  - `pnpm -C apps/api exec tsc --noEmit` e `pnpm -C packages/contracts exec tsc --noEmit` passam.
- **Dependências:** T47.

### Checklist desta correcção

- [x] Causa registada em `docs/error.md` (secção 4) com evidência.
- [x] `MailService` com timeout + log de motivo + preview Ethereal; `mailPreviewUrl` exposto na resposta.
- [ ] Validar entrega real com SMTP de piloto (operacional) e reiniciar a API em execução.
- [ ] `docs/memorias.md` actualizado (T57) se a decisão de diagnóstico ficar como padrão.

## 11. Erro reportado em uso (8 de dezembro de 2026) — API não arranca por falta de `_prisma_migrations`

Registo de origem: `docs/error.md` (secção 5). Sintoma: `api:dev` sai no arranque com `PrismaClientKnownRequestError` (`P2010`, `42P01`): `relation "_prisma_migrations" does not exist`, em `readAppliedMigrations` (`apps/api/src/prisma/migration-guard.ts:115`) → `ensureMigrationsCurrent` (`:147`) → `bootstrap` (`apps/api/src/main.ts:67`), e a mensagem genérica `Não foi possível arrancar a API`.

| Item do `error.md` | Tarefa |
| --- | --- |
| Erro opaco `P2010`/`42P01` em vez de histórico vazio identificado | T74 |
| Aplicar migrations e seed no cluster PGlite novo (operacional) | T74 (passos) + runbook |

**Contexto:** nesta sessão o cluster `.data/postgres` abortava no WASM e foi substituído por um cluster novo e vazio (`127.0.0.1:55432`, ao lado do PostGIS em Docker em `5432`); o antigo ficou em `.data/postgres.broken-20261208`. O guard da T72 actuou correctamente ao recusar arrancar, mas o erro devia ser accionável.

#### T74 — Diagnóstico accionável quando a base não tem histórico de migrations

- **Âmbito:** api (prisma guard/bootstrap), scripts, docs
- **Descrição:** em `apps/api/src/prisma/migration-guard.ts`, tratar `TableDoesNotExist` (`42P01` em `_prisma_migrations`) como **histórico vazio** e lançar `PendingMigrationsError` com todas as migrations de `prisma/migrations` listadas, a instrução `pnpm --filter api db:migrate` (ou `pnpm db:migrate`) e saída com código **1** antes de `app.listen`, sem propagar o `P2010` cru nem um stack do driver. Manter a propagação actual para erros de ligação (`P1001`/`P1000`/timeout) e para falhas reais de leitura; só a ausência da tabela é convertida. Documentar em `README.md` e `docs/runbook-pilot.md` a sequência num cluster novo: `db:dev` → `db:migrate` → seed → `dev`, e o que fazer quando o PGlite aborta no arranque (preservar o cluster e reinicializar).
- **Critério de conclusão:**
  - Arranque sobre base sem `_prisma_migrations` (PGlite vazio) regista que o histórico está ausente, lista as migrations e indica `db:migrate`, com `exit 1` e sem stack do Prisma.
  - Após `pnpm db:migrate` + seed, a API arranca e loga “Schema em dia: 13 migrations aplicadas”.
  - Erro de ligação à base (host/porta errados) continua a falhar com a mensagem de ligação, não como migrations pendentes.
  - Novo teste em `apps/api/test/migration-guard.test.ts` cobre o caso `42P01` e a mensagem produzida.
  - `pnpm -C apps/api exec tsc --noEmit` e `pnpm -C apps/api test` passam.
- **Dependências:** T71, T72.
- **Estado:** concluída a 10 de dezembro de 2026. Código já tratava `42P01` como histórico vazio; adicionados testes (caso `42P01`, propagação de erro de ligação e conversão ponta-a-ponta em `PendingMigrationsError`). `pnpm --filter api test` → 207 verdes; `tsc --noEmit` limpo. Operacional: `db:migrate` aplicou 13/13, `db:seed` concluído, `db:status` “up to date”, API arrancou com 200 em `/api/v1/categories`. Processos parados; portas 3000/55432 libertadas. Docs actualizados (`docs/memorias.md`, `docs/IMPLEMENTATION-LEDGER.md`).

### Checklist desta correcção

- [x] `42P01` em `_prisma_migrations` convertido em `PendingMigrationsError` com lista e comando (via `isMissingMigrationsTable` + `readAppliedMigrations` → `[]` → `assertMigrationsCurrent`).
- [x] Teste novo em `migration-guard.test.ts` (casos 42P01, propagação de erro de ligação e conversão em `PendingMigrationsError`) e suite da API verde (207 testes).
- [x] Cluster novo migrado e semeado (operacional): `db:migrate` aplicou 13 migrations (0 pendentes), `db:seed` concluído, `db:status` = “Database schema is up to date!” e API arrancou respondendo 200 em `/api/v1/categories`.
- [x] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` actualizados (T57) com evidência desta execução.

---

## 12. Novas melhorias de experiência e descoberta (8 de dezembro de 2026)

Esta ronda acrescenta melhorias de navegação, autenticação e descoberta ao produto. As tarefas devem respeitar os contratos existentes, reutilizar os componentes partilhados e preservar os fluxos já implementados. A referência visual anexada é apenas uma referência de composição para a página inicial: adaptar categorias, cartões e conteúdo ao marketplace de beleza e serviços do Ngala boba; não copiar elementos próprios de restauração/comida.

| Pedido | Tarefa |
| --- | --- |
| Abrir criação de serviço e criação de pedido em drawer, em vez de navegar para páginas dedicadas | T75 |
| Countdown OTP baseado em `expiresAt` e acção compacta “Reenviar o código” | T76 |
| Melhorar o início com localização actual, perfil clicável, categorias e secção Nearby/Próximo | T77 |
| Perfil: terminar sessão e gerir localização no próprio Perfil | T69 (já existente; validar em conjunto) |
| Seed relacional com vários clientes, profissionais, serviços, reservas e portefólios | T48/T44 (reforço da tarefa existente) |

**Regra de execução:** T69 e T48 já existem no backlog e devem ser reforçadas/validadas, não duplicadas com novos IDs. Ao concluir cada tarefa, actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` conforme T57, com evidência real dos testes executados.

#### T75 — Criar serviço e publicar pedido através de drawer

- **Âmbito:** mobile (principal), navegação, componentes partilhados
- **Descrição:** Actualmente, a criação de serviço do profissional (`P07`) e a criação/publicação de pedido do cliente (`C19`/fluxo `C20`–`C21`, conforme a rota efectiva) são apresentadas como páginas de navegação. Alterar a apresentação para abrir cada fluxo num drawer/modal sheet sobre o ecrã de origem, sem empurrar o utilizador para uma página autónoma. Criar ou reutilizar um componente partilhado de drawer/bottom sheet em `shared/components`/`shared/ui`, respeitando o sistema visual actual, safe areas, teclado, scroll interno, acessibilidade, gesto/controlo de fecho e estados de carregamento. O drawer de serviço deve preservar todos os campos e validações já existentes em criar/editar serviço, incluindo categoria, preço, duração, modo de atendimento e fotografias; o drawer de pedido deve preservar categoria/serviço quando aplicável, descrição, localização, data pretendida, modo de atendimento e imagem de referência quando disponível. O formulário deve manter o estado durante interacções internas e só limpar após sucesso ou cancelamento confirmado. Ao concluir, fechar o drawer, actualizar a lista/ecrã de origem e apresentar feedback de sucesso; em erro, manter os dados preenchidos e mostrar o erro no contexto do formulário. Adaptar os pontos de entrada actuais — incluindo o “+” central do profissional e o “+” central do cliente — para abrir o drawer correspondente. Não manter duas implementações diferentes do mesmo formulário nem remover a possibilidade de editar um serviço existente.
- **Critério de conclusão:**
  - Tocar no “+” do profissional abre o formulário de serviço em drawer, sem navegar para uma página independente.
  - Tocar no “+” do cliente abre o formulário de pedido em drawer, sem navegar para uma página independente.
  - Criar/editar serviço e publicar pedido continuam a persistir correctamente na API, com os mesmos contratos e validações.
  - O drawer suporta teclado, scroll, safe areas, fecho explícito e acessibilidade; não fica escondido atrás da tab bar nem do teclado.
  - Fechar sem submeter não cria registos; em erro, os dados introduzidos permanecem; em sucesso, o drawer fecha e a origem actualiza-se.
  - Não existem botões/rotas duplicados nem regressões nos fluxos de edição, validação ou carregamento.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam, incluindo testes de abertura, fecho, submissão, erro e preservação do formulário.
- **Dependências:** T19, T27, T42, T43, T49, T64.
- **Estado:** concluída a 10 de dezembro de 2026. A criação de serviço e a publicação de pedido passaram a abrir em drawer (`Drawer` partilhado) sobre o ecrã de origem, com formulário reutilizável (`ServiceEditor` e `RequestComposer`), estado global (`drawerStore`) e pontos de entrada actualizados (tab “+” e ligação de C07). As rotas P07/C19–C21 mantêm-se como invólucros finos para edição. Verificação: `mobile` 168 testes em 28 ficheiros, `lint` limpo e `typecheck` apenas com o erro pré-existente `@expo/vector-icons`.

#### T76 — Countdown de expiração do OTP e reenvio compacto

- **Âmbito:** api (identity/contracts), mobile, docs
- **Descrição:** O ecrã de verificação OTP deve apresentar o tempo restante até à expiração do código, usando exclusivamente o instante `expiresAt` devolvido pela API no pedido de OTP. Se a resposta actual de `requestOtp` não incluir esse campo, actualizar o contrato e `IdentityService.requestOtp` para devolver `expiresAt` em formato ISO 8601 UTC, calculado a partir da mesma validade que o servidor usa para verificar o OTP; não calcular uma validade independente no mobile. No ecrã OTP, apresentar um countdown legível (por exemplo `04:59`) que diminui a cada segundo, com estado inicial correcto, sem deriva acumulada e com limpeza do intervalo ao desmontar ou ao trocar de pedido. Quando chegar a zero, mostrar que o código expirou e permitir solicitar outro, respeitando rate limit, cooldown e respostas de erro do servidor. Substituir o botão grande/texto “Pedir novo código” por uma acção secundária compacta, visualmente discreta e com área táctil acessível, com o texto exacto **“Reenviar o código”**. Enquanto o reenvio estiver indisponível ou em curso, apresentar o estado desactivado/loading sem permitir pedidos repetidos. Quando a API devolver novo `expiresAt`, reiniciar o countdown com esse valor. Não expor o OTP nem alterar a regra de validação no servidor.
- **Critério de conclusão:**
  - `POST` de pedido OTP devolve `expiresAt` com formato e fuso inequívocos, correspondente à expiração real validada pela API.
  - O ecrã apresenta o tempo restante e actualiza-o correctamente até `00:00`.
  - Ao expirar, a UI informa que o código expirou e disponibiliza “Reenviar o código”, respeitando os limites impostos pela API.
  - “Reenviar o código” é um botão pequeno/secundário, não um botão primário grande, e mantém uma área táctil acessível.
  - Após reenvio bem-sucedido, o countdown reinicia com o novo `expiresAt`; falhas mantêm o estado coerente e mostram mensagem recuperável.
  - O countdown não continua em background lógico após desmontar o ecrã, não cria intervalos duplicados e não depende do relógio de validade calculado no cliente.
  - Testes cobrem código válido, expiração, reenvio, rate limit, resposta sem `expiresAt` e desmontagem do ecrã; `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
- **Dependências:** T03, T18, T19, T73.
- **Estado:** concluída a 10 de dezembro de 2026. `requestOtp` devolve `expiresAt` em ISO 8601 UTC; o ecrã OTP apresenta countdown derivado desse instante, com limpeza do intervalo ao desmontar, mensagem de expiração e acção compacta "Reenviar o código" desactivada durante a contagem. Verificação: API typecheck/testes verdes, contracts build/testes verdes, mobile typecheck (apenas erro pré-existente `@expo/vector-icons`), lint e 168 testes verdes.

#### T77 — Página inicial: localização actual, perfil acessível, categorias e Nearby

- **Âmbito:** mobile (principal), api/catalog, contracts, docs
- **Referência visual:** imagem anexada nesta solicitação. Usar a estrutura como inspiração: cabeçalho com localização à esquerda e avatar à direita, pesquisa, secção de categorias e uma secção de resultados próximos em cartões. Adaptar integralmente ao Ngala boba e ao domínio de beleza/serviços; não incluir restaurantes, comida, descontos ou elementos comerciais que não pertençam ao produto.
- **Descrição:** Melhorar a página de início do cliente (`C07` e componentes de descoberta associados) para apresentar uma experiência de descoberta contextual. No cabeçalho, remover o texto/nome de marca **“ngala boba”** actualmente apresentado junto da localização. Esse espaço passa a mostrar a localização actual do utilizador, com hierarquia semelhante à referência: legenda curta (por exemplo, “A sua localização”) e cidade/bairro efectivamente guardados no perfil/estado de localização. O controlo de localização deve abrir a gestão de localização já definida em T69, sem duplicar a configuração. No lado direito, apresentar o avatar/fotografia do utilizador; tocar no avatar deve navegar directamente para o Perfil (`C29`), com estado de acessibilidade e fallback de avatar quando não existe fotografia. Manter a pesquisa visível e funcional. Adicionar uma secção **“Categorias”** com cartões compactos para as categorias reais devolvidas pela API, usando ícones/imagens adequados ao universo do Ngala boba e sem categorias hardcoded que não existam no catálogo. Cada categoria abre a descoberta já filtrada. Adicionar a secção **“Nearby” / “Próximo”** (usar “Próximo” se a localização da aplicação estiver em pt-PT), com profissionais e/ou serviços próximos da localização do utilizador, consumindo a pesquisa geográfica existente (`city`, `neighborhood`, raio/distância e paginação conforme T08). Os cartões devem usar fotografia real do serviço/profissional, nome, categoria/serviço, avaliação quando existir, preço a partir de quando aplicável e distância apenas quando a API fornecer dados suficientes; não inventar ratings, preços, distâncias ou disponibilidade. Incluir acção “Ver todos” para abrir a listagem completa com os mesmos filtros. Se a localização não estiver definida ou a permissão estiver negada, apresentar uma localização manual/fallback e manter a descoberta por categorias e pesquisa utilizável. Não mostrar coordenadas exactas na UI pública. Preservar a shell/tab bar e o “+” central do cliente.
- **Critério de conclusão:**
  - O cabeçalho já não apresenta “ngala boba” no lugar da localização; apresenta a cidade/bairro actuais do utilizador ou um estado vazio/fallback explícito.
  - Tocar na área da localização abre a gestão de localização prevista em T69.
  - O avatar do cabeçalho é clicável e abre `C29`; sem foto, o fallback continua clicável.
  - A pesquisa continua funcional e não perde os filtros já aplicados.
  - A secção “Categorias” apresenta categorias reais da API; seleccionar uma categoria abre resultados filtrados.
  - A secção “Próximo” apresenta resultados próximos reais e relevantes, com cartões adaptados a serviços/profissionais de beleza; “Ver todos” abre a listagem com os mesmos filtros.
  - A ordenação por proximidade só é apresentada quando suportada por dados de localização válidos; sem localização, a UI explica a limitação e oferece alternativa manual, sem bloquear o restante início.
  - Estados de loading, vazio, erro/retry e ausência de fotografia/localização estão implementados; nenhuma informação demonstrativa fixa é apresentada como dado real.
  - A implementação mantém acessibilidade, responsividade e o design system actual; não copia conteúdos de restauração da imagem de referência.
  - `pnpm --filter mobile typecheck`/`lint`/`test` e, se forem alterados contratos/endpoints, `pnpm --filter api typecheck`/`test` e `pnpm --filter contracts build`/`test` passam.
- **Dependências:** T08, T19, T20, T21, T42, T49, T53, T57, T69, T70.
- **Estado:** concluída a 8 de dezembro de 2026. `C07` ganhou um cabeçalho próprio (ícone de localização, legenda “A sua localização”, cidade/bairro guardados, sino com contador e avatar que abre `C29`), sem o texto de marca “ngala boba”. A área da localização abre a gestão dentro do Perfil (`/client/c29/location`, T69, concluída a 8 de dezembro de 2026; `C30` ficou como redireccionamento). A pesquisa mantém-se e ganhou ícone. “Categorias” passa de chips a grelha de cartões compactos (`CategoryCard` em `shared/components/design.tsx`) com o ícone do catálogo mapeado por `shared/utils/home.ts`. “Próximo” usa a mesma pesquisa de profissionais com `city`/`neighborhood`, obtém as coordenadas do centroide da zona por `geographyApi.list` + `areaCoordinates`, envia `latitude`/`longitude` (sem raio) para a API calcular `distanceFromUserKm`, ordena por `sortProvidersByDistance` e mostra a distância na segunda linha (`nearbyMeta`); “Ver todos” abre `C10` com os mesmos filtros. Sem localização guardada aparece um aviso a explicar a ausência de ordenação por proximidade. O painel promocional verde saiu para aproximar a composição da referência. Verificação: `mobile` **165 testes em 27 ficheiros** (4 novos em `home.test.ts`), `tsc` e `eslint` limpos com a excepção pré-existente de `@expo/vector-icons` em `apps/mobile/src/shared/components/contact-action.tsx` e `expo export --platform web` concluído. Limitações: sem inspecção visual (nem browser nem dispositivo) e sem testes de componente; na altura a T69 ainda não estava executada e a localização abria `C30` — foi concluída depois, com a gestão dentro do Perfil.

#### T78 — Mobile não consegue ligar ao servidor (`EXPO_PUBLIC_API_URL` / conectividade)

- **Âmbito:** mobile (config/rede), api (diagnóstico de disponibilidade), docs/ops
- **Origem:** registo em `docs/error.md` (2026-12-10 08:44 WAT) — utilizador recebeu no mobile: “Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL.”
- **Descrição:** Diagnosticar e corrigir a falha de conectividade entre a app mobile e a API. O erro é lançado pelo cliente HTTP (`apps/mobile/src/core/network/httpClient.ts`) quando `fetch` falha (rede/host inacessível) fora do caso de timeout/loopback em dispositivo nativo. Confirmar a causa real antes de alterar código: (1) API a correr e a escutar no host/porta esperados (`/healthz` responde no mesmo host que o mobile usa); (2) valor efectivo de `EXPO_PUBLIC_API_URL` na build/execução (`apps/mobile/.env` aponta actualmente para `http://10.251.1.169:3000/api/v1`; confirmar que é o IP LAN correcto da máquina que corre a API e que o dispositivo/emulador alcança esse IP); (3) dispositivo e máquina na mesma rede, sem firewall a bloquear a porta 3000; (4) em emulador Android usar `10.0.2.2` quando apropriado; em dispositivo físico usar o IP LAN; em web/simulador loopback funciona. Não mascarar o erro: manter mensagem accionável. Melhorar apenas o necessário para que a configuração seja verificável (ex.: log/diagnóstico de arranque em dev mostrando o `apiUrl` efectivo, ou nota clara em docs/runbook) e que o runbook local indique o passo-a-passo de verificação. Não alterar contratos da API nem o comportamento de validação de `EXPO_PUBLIC_API_URL`.
- **Critério de conclusão:**
  - Causa raiz confirmada e registada em `docs/error.md` (ambiente/rede/configuração, não suposição).
  - Com a API a correr e `EXPO_PUBLIC_API_URL` correcto para o alvo (simulador/emulador/dispositivo físico), o pedido inicial da app obtém resposta da API (sem o erro de rede).
  - `apps/mobile/.env.example` e a documentação de execução local indicam claramente que valor usar por plataforma/alvo (localhost vs IP LAN vs `10.0.2.2`).
  - A mensagem de erro permanece accionável e não expõe detalhes sensíveis; não há alteração de contrato.
  - Verificação executada e registada (comando/teste/manual conforme aplicável); `pnpm --filter mobile typecheck`/`test` passam se houver alteração de código.
- **Dependências:** T16, T19, T71/T72 (API local disponível e schema alinhado quando o problema for de backend).
- **Estado:** concluída a 10 de dezembro de 2026. Causa raiz confirmada (ambiente): a API não estava a correr na porta 3000 no momento do erro (`curl` para `localhost:3000` e `10.251.1.169:3000` falhou com conexão recusada; nenhum listener em `:3000`). O IP LAN configurado em `apps/mobile/.env` (`http://10.251.1.169:3000/api/v1`) coincidiu com o IP actual da máquina (`hostname -I` / `enp2s0`). Após arrancar `pnpm db:dev` (55432) e `pnpm --filter api dev`, a API passou a responder `200` em `http://localhost:3000/api/v1/categories` e `http://10.251.1.169:3000/api/v1/categories`. Não houve alteração de código/contratos; mensagem de erro e validação de URL mantidas. Docs actualizados (`docs/error.md`, `apps/mobile/.env.example`, `README.md`, `docs/memorias.md`, `docs/IMPLEMENTATION-LEDGER.md`).
- **Estado:** concluída a 10 de dezembro de 2026. Causa raiz confirmada: API/base de dados não estavam a correr; `EXPO_PUBLIC_API_URL` (IP LAN 10.251.1.169) já estava correcto. Após arrancar `pnpm db:dev` + `pnpm --filter api dev`, a API respondeu 200 em localhost e no IP LAN. Documentação actualizada em `docs/error.md` (6.5/6.6), `README.md` e `apps/mobile/.env.example` (valores por plataforma). Sem alteração de código nem de contratos.

- **Log recebido (P2010 — base de dados inacessível em dev):**

```
{"level":"error","time":1796890197425,"pid":49133,"hostname":"Amilton-devetic-HP-ProDesk-490-G2-MT","database":"127.0.0.1:55432","code":"P2010","reason":"\nInvalid `prisma.$queryRaw()` invocation:\n\n\nRaw query failed. Code: `N/A`. Message: `Can't reach database server at 127.0.0.1:55432`","msg":"Não foi possível ligar à base de dados em 127.0.0.1:55432.\nA API só arranca quando a base de dados está acessível.\nConfirme se o PostgreSQL está activo e se DATABASE_URL aponta para o host/porta correctos."}
```

  - Contexto: arranque da API em desenvolvimento (PGlite em `127.0.0.1:55432`) antes de `db:dev` ter sido iniciado; a API abortou porque não conseguia alcançar a base de dados.
  - Causa raiz: base de dados de desenvolvimento inactiva, não erro de configuração do cliente mobile nem de `DATABASE_URL`.
  - Resolução: iniciar `pnpm db:dev` (PGlite) e só depois `pnpm --filter api dev`; confirmar com `curl` a `http://localhost:3000/api/v1/categories` (200). Ver `docs/error.md` secções 6.5–6.7.

### Checklist desta ronda

- [x] A criação de serviço abre em drawer e mantém criação/edição funcionais.
- [x] A criação de pedido abre em drawer e mantém validações e submissão funcionais.
- [x] O OTP apresenta countdown derivado de `expiresAt` e permite “Reenviar o código” num botão compacto.
- [x] O cabeçalho do início mostra a localização actual em vez de “ngala boba”.
- [x] O avatar do cabeçalho abre o Perfil.
- [x] O início apresenta categorias reais e a secção “Próximo” com resultados próximos reais.
- [x] T69 foi validada: “Terminar sessão” no fundo do Perfil e secção “Localização” dentro do Perfil.
- [x] T48/T44 foram executadas com seed relacional, idempotente e com volume suficiente, preservando contas existentes.
- [x] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` foram actualizados conforme T57/T78.

---

## 13. Esquadrinhamento do produto — limiar as arestas (10 de dezembro de 2026)

Esta secção concentra o trabalho de "esquadrinhamento" do produto: limar arestas, reorganizar e refinar ecrãs já existentes, sem introduzir funcionalidade nova fora do MVP. Cada tarefa deve preservar os fluxos já verificados e actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` conforme T57.

| Pedido | Tarefa |
| --- | --- |
| Reorganizar a página de perfil do profissional (`C11`) conforme a referência visual | T79 |
| Remover o glifo `✓` de toda a aplicação e usar o componente de ícone de check (`Icon Check`) em vez de `✓` | T80 |
| Modalidades de atendimento (Estabelecimento / Domicílio / Ambos) com preço dinâmico por distância | T81 |
| Auditoria e normalização de todos os formulários com React Hook Form e Zod | T82 |

#### T79 — Reorganizar a página de perfil do profissional (C11)

- **Âmbito:** mobile (principal), componentes partilhados, navegação
- **Ecrã de referência:** `http://localhost:8081/client/c11?providerId=00000000-0000-4000-8000-000000000252` (perfil de um prestador de serviço / provider)
- **Descrição:** Implementar uma página de perfil detalhado de um profissional, tomando como referência a imagem fornecida. A implementação deve respeitar a estrutura, a hierarquia visual e a disposição dos elementos apresentados na referência. O objectivo não é reproduzir as cores, mas sim a organização da página, a distribuição dos componentes e a experiência de navegação.

  A página deve ser organizada como uma página de perfil vertical, com scroll, dividida em secções independentes e claramente identificáveis, na seguinte ordem:

  1. Imagem principal de apresentação (Hero Section).
  2. Cartão de identificação do profissional.
  3. Secção de serviços.
  4. Secção de portfólio.
  5. Secção de confiança e segurança (Trust & Safety).
  6. Navegação entre informações do profissional (About us / Location / Reviews).
  7. Conteúdo detalhado da secção seleccionada.

  **Hero Section:** no topo, imagem de destaque ocupando toda a largura, com botão de voltar no canto superior esquerdo e botão de favorito no canto superior direito; altura significativa.

  **Cartão de identificação:** sobrepondo-se parcialmente à parte inferior da imagem; fotografia de perfil à esquerda e informações à direita — nome/estabelecimento, avaliação média, quantidade de avaliações, selo de profissional verificado, número de serviços/trabalhos realizados e estado de disponibilidade actual.

  **Secção de serviços ("Services"):** título à esquerda, acção "View all" à direita; grelha de dois colunas de cartões/chips com ícone representativo e nome do serviço, dimensões consistentes.

  **Secção de portfólio ("Portfolio"):** mesmo cabeçalho (título + "View all"); galeria horizontal com três imagens visíveis simultaneamente, dimensões uniformes, proporções consistentes, cantos arredondados, navegação para o portfólio completo.

  **Secção de confiança e segurança ("Trust & Safety"):** painel independente com indicadores em quatro colunas (ícone, nome/descrição, estado/valor) — por exemplo Background Checked, Food Safety Certified, Identity Verified, Satisfaction Rate — com alinhamento consistente e separadores visuais subtis.

  **Navegação das informações:** barra horizontal com About us, Location e Reviews, alternando conjuntos de informação sem sair da página; opção seleccionada com estado visual de destaque. Por defeito, apresentar "About us" com descrição textual (experiência, especialidades, serviços prestados, diferenciais, compromisso com a qualidade). "Location" e "Reviews" apresentam os respectivos conteúdos quando seleccionadas.

  **Comportamento e responsividade:** scroll vertical em toda a página; cartão de perfil mantém a sobreposição à imagem; hierarquia visual consistente; galerias com navegação horizontal; navegação About us/Location/Reviews funcional; adaptação a diferentes dimensões de dispositivos móveis; evitar sobreposições indevidas, conteúdos cortados e espaçamentos inconsistentes.

  **Orientações de implementação:** reproduzir a composição e a organização da referência; separar cada secção em componentes reutilizáveis; manter os dados do profissional desacoplados da apresentação visual; evitar página monolítica; preservar consistência de espaçamentos, alinhamentos e dimensões; não introduzir secções adicionais não previstas; não usar a imagem de referência como fundo — reconstruir cada elemento através de componentes reais da aplicação. Reutilizar os dados reais do profissional já expostos por `GET /providers/:id` (foto, portefólio, avaliações, serviços, contacto conforme T59/T68) e os componentes partilhados existentes (Drawer, estados, ícones, tab bar). Não duplicar implementações nem criar dados fixos de demonstração.

- **Critério de conclusão:**
  - A página apresenta a mesma lógica estrutural da referência: imagem de destaque no topo, cartão de perfil sobreposto, serviços, portfólio, indicadores de confiança e navegação entre informações do profissional, com experiência responsiva e funcional.
  - Cada secção é um componente reutilizável; os dados do profissional vêm da API e não estão hardcoded.
  - A navegação About us/Location/Reviews funciona sem sair da página; o estado seleccionado tem destaque visual.
  - Estados de carregamento, vazio, erro e retry estão implementados; nenhuma informação demonstrativa fixa é apresentada como dado real.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.

- **Dependências:** T21, T59, T68, T69, T75, T77.

#### T80 — Remover o glifo `✓` de toda a aplicação e usar o componente de ícone de check

- **Âmbito:** mobile (principal)
- **Descrição:** A UI usa o carácter de texto `✓` (por exemplo "✓ Identidade verificada", "✓ Estabelecimento verificado", selecção em `SelectField`) misturado com o texto, o que quebra o alinhamento, não escala com o tamanho da fonte e é lido de forma estranha por leitores de ecrã. Remover o glifo `✓` de toda a aplicação e usar o componente de ícone de check (`Icon Check` / ícone real do conjunto existente em `shared/constants/design/icons.ts` e do componente de ícone usado em `design.tsx`), com tamanho e cor consistentes e `accessibilityLabel` significativo (por exemplo "Identidade verificada", "Seleccionado"). O `✓` de selecção em `SelectField` passa a ícone de check. Aplicar em `C11`, `C12`, `C14`, `P20`, `SelectField`, listas/detalhes com estado e nas restantes vistas que usam o glifo (excluir os JSON de referência de design). Não mudar textos nem dados; manter o fallback textual quando o ícone não existir. Cuidar da acessibilidade e do alinhamento.
- **Critério de conclusão:**
  - Nenhum ecrã da aplicação mostra `✓` como parte de uma frase; o estado/selecção é um ícone de check alinhado e colorido.
  - O leitor de ecrã anuncia o significado ("Identidade verificada", "Seleccionado") em vez do glifo.
  - O ícone de check do `SelectField` continua a marcar a opção escolhida e o teste existente passa.
  - Textos e dados não mudam; os JSON de referência de design ficam intactos.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T66, T79.

#### T81 — Modalidades de atendimento (Estabelecimento / Domicílio / Ambos) com preço dinâmico por distância

- **Âmbito:** api + mobile + prisma (base de dados)
- **Descrição:** Implementar modalidades de atendimento (ESTABELECIMENTO, DOMICILIO, AMBOS) com preço dinâmico por distância, conforme especificação completa abaixo.

  **1. Contexto e regras:** plataforma angolana de serviços (moeda Kwanza, AOA/Kz). Profissionais publicam serviços; clientes fazem pedidos/reservas. A percentagem fixa de deslocação é substituída por taxa de deslocação calculada pela distância. Fórmula: Preço estabelecimento = preco_base; Preço domicílio = preco_base + acrescimo_domicilio (opcional, % sobre preco_base, default 0) + taxa_deslocacao (escalão de distância). Exemplo: corte 500 Kz; profissional no Benfica, cliente em Viana (~15 km), escalão 8–15 km = 3.000 Kz → 3.500 Kz ao domicílio.

  **2. Modelo de dados (Fase 1 — BD):**
  - Serviços: campo `modalidades` (ESTABELECIMENTO, DOMICILIO, AMBOS) ou dois booleanos; `preco_base` obrigatório > 0; `acrescimo_domicilio_percent` opcional default 0, intervalo 0–100.
  - Tabela `profissional_config_deslocacao`: profissional_id (FK, único), latitude_base, longitude_base, raio_max_km (>0), valor_minimo_domicilio (opcional), fator_distancia (default 1.3).
  - Tabela `profissional_escaloes_deslocacao`: id, profissional_id (FK), distancia_ate_km (limite superior inclusivo), taxa (>=0). Validações: distancia_ate_km único por profissional e >0; taxa >=0 e não decrescente; escalões não sobrepostos sem lacunas; maior distancia_ate_km >= raio_max_km.
  - Valores sugeridos: até 3 km → 500 Kz; até 8 km → 1.500 Kz; até 15 km → 3.000 Kz.
  - Tabela `servico_historico_precos`: servico_id, preco_base, acrescimo_domicilio_percent, modalidades, alterado_por, alterado_em (linha em cada alteração comercial).
  - Snapshot em pedidos e reservas: modalidade_escolhida (ESTABELECIMENTO|DOMICILIO), preco_base_acordado, acrescimo_domicilio_percent_acordado, acrescimo_domicilio_valor, distancia_km (nullable), taxa_deslocacao (0 no estabelecimento), preco_total, moeda, endereco_atendimento_texto, latitude_atendimento, longitude_atendimento (obrigatórios se DOMICILIO), escalao_aplicado. CHECKs correspondentes. Migração de dados existentes: serviços passam a ESTABELECIMENTO com preço actual como preco_base; pedidos/reservas existentes com snapshot ESTABELECIMENTO, taxa 0. Migration reversível.

  **3. Backend e API (Fase 2):**
  - PricingService isolado e testável: calcularPreco(servico, modalidade, localizacaoCliente?) → composição completa. Abstração DistanceProvider com implementação Haversine × fator_distancia, substituível por API de rotas. Arredondamento documentado (distância a 2 casas; monetários inteiros; acréscimo percentual determinístico). Erros: FORA_DO_RAIO, ABAIXO_DO_MINIMO, MODALIDADE_INDISPONIVEL.
  - Endpoints: criar/editar serviço (POST/PUT /servicos) com validações e rejeição de campo de preço manual ao domicílio; configuração de deslocação (GET/PUT /profissionais/me/config-deslocacao) com tabela sugerida quando não configurada; cotação (POST /servicos/{id}/cotacao); pesquisa (GET /servicos?modalidade=...&lat=&lng=...) com regras por modalidade; criar pedido/reserva com recálculo no servidor, opcional valor_cotado_esperado → PRECO_ALTEROU; edição de serviço publicado com histórico e bloqueio de retirada de modalidade com pedidos/reservas activos (MODALIDADE_COM_PEDIDOS_ACTIVOS).
  - Princípio: backend é a única autoridade sobre preços, distâncias e validações. Erros padronizados com código + mensagem em português.

  **4. Frontend mobile (Fase 3):**
  - Formulário criar/editar serviço: secção "Modalidade de atendimento" com selecção múltipla (No estabelecimento / Ao domicílio); campos dinâmicos por configuração; pré-visualização automática; atalho para configurar deslocação.
  - Ecrã "Configurar deslocação" (profissional): raio máximo, mínimo, ponto base, tabela de escalões editável com valores sugeridos pré-carregados.
  - Pesquisa: filtros Atendimento no estabelecimento / Atendimento ao domicílio; permissão de localização; cartão com selos das modalidades (🏪 / 🏠), preço da modalidade filtrada, localização quando estabelecimento.
  - Fluxo de pedido: cliente escolhe modalidade; estabelecimento mostra localização e preço; domicílio pede morada/localização, chama /cotacao e mostra composição do preço; trata erros (fora do raio, abaixo do mínimo, PRECO_ALTEROU); botão confirmar só com cotação válida; frontend só apresenta valores da API; pedidos/reservas mostram snapshot.

  **5. Testes (Fase 4):** unitários PricingService (8 casos), API/integração (10 casos), frontend (2 casos), migrations aplicam/revertem e CHECKs.

  **6. Critérios de aceitação e entrega:** um único serviço oferece uma ou duas modalidades sem duplicação; preço ao domicílio calculado no servidor; profissional configura raio/mínimo/escalões com sugestões; cliente escolhe modalidade e vê composição; pesquisa respeita modalidades e localização; snapshot imutável; histórico de preços; migrations reversíveis; constraints na BD; todos os testes a passar. Entrega: lista de ficheiros alterados por camada, decisões tomadas, como correr migrations e testes, pontos para evoluir.

- **Critério de conclusão:**
  - Migrations aplicam e revertem; dados antigos migrados; CHECKs da BD rejeitam configurações inválidas.
  - PricingService implementado e testado (casos 1–8).
  - Endpoints implementados e validados (casos 9–17).
  - Frontend implementado (casos 19–20).
  - `pnpm --filter api typecheck`, `lint` e `test`; `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T21, T59, T68, T69, T75, T77, T79.

#### T82 — Auditoria e normalização de todos os formulários com React Hook Form e Zod

- **Âmbito:** api + mobile + packages/contracts + docs
- **Descrição:** Auditar e normalizar todos os formulários da aplicação (cliente, profissional e administração), eliminando validações dispersas e a gestão individual de cada campo com `useState`. A tarefa contempla: (1) inventariar todos os formulários existentes, com ficheiro, ecrã e campos; (2) criar e centralizar schemas Zod em `packages/contracts`, reutilizáveis entre frontend e backend sempre que aplicável; (3) no frontend, utilizar obrigatoriamente React Hook Form + `zodResolver` em todos os formulários; (4) no backend, validar obrigatoriamente todos os dados de entrada com Zod; (5) reutilizar os mesmos schemas entre frontend e backend sempre que aplicável; (6) eliminar `useState` individual para cada campo, mantendo apenas estado de UI não relacionado com o valor dos campos (carregamento, visibilidade, etc.); (7) uniformizar mensagens de validação e de erro (códigos/strings consistentes, em português, com `VALIDATION_ERROR` e campo afectado); (8) criar testes para schemas e formulários; (9) actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` com o inventário, as decisões e a verificação executada (T57). Regra fundamental: nenhum formulário deve implementar validações dispersas nem gerir individualmente cada campo com `useState`.
- **Critério de conclusão:**
  - Inventário completo dos formulários (cliente, profissional, administração) documentado em `docs/memorias.md`, com ficheiro e ecrã.
  - Todos os schemas Zod dos formulários vivem em `packages/contracts` e são reutilizados no frontend e no backend quando aplicável.
  - Todos os formulários mobile usam React Hook Form + `zodResolver`; nenhum usa `useState` por campo.
  - Todos os endpoints que recebem dados validam com Zod e devolvem `VALIDATION_ERROR` com campo em caso de falha.
  - Mensagens de validação/erro uniformizadas e em português consistente.
  - Testes de schemas e de formulários passam; `pnpm --filter contracts build`/`test`, `pnpm --filter api typecheck`/`test` e `pnpm --filter mobile typecheck`/`lint`/`test` passam.
  - `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` actualizados conforme T57.
- **Dependências:** T01–T81 (formulários existentes).

#### T83 — Alterar localização em C08 através de drawer

- **Âmbito:** mobile
- **Descrição:** Substituir a navegação para C06 em C08 por um drawer, com selecção manual de cidade/bairro e a opção “Usar a minha localização actual”. Preservar os filtros e actualizar os resultados após a alteração.
- **Critério de conclusão:**
  - O drawer abre em C08 sem navegar para C06.
  - A selecção manual de cidade/bairro e a opção “Usar a minha localização actual” funcionam.
  - Os filtros mantêm-se e os resultados actualizam-se após a alteração.
- **Dependências:** T21.

#### T84 — Corrigir o retorno de C06 para utilizadores autenticados

- **Âmbito:** mobile
- **Descrição:** Garantir que o botão Voltar em C06 respeita a origem da navegação e, quando não existir histórico válido, encaminha o utilizador autenticado para C07 ou para o destino autenticado adequado. Nunca deve enviá-lo para C05 nem terminar a sessão.
- **Critério de conclusão:**
  - O botão Voltar respeita a origem da navegação.
  - Sem histórico válido, o utilizador autenticado é encaminhado para C07 (ou destino autenticado adequado).
  - Nunca redirecciona para C05 nem termina a sessão.
- **Dependências:** T18, T21.

---

### Fase 5 — Redesign da área profissional (UI)

#### T85 — Redesign dos ecrãs profissionais P11, P20, P06 e Novo serviço (modal)

- **Âmbito:** mobile (apenas layout e estilo)
- **Descrição:** Redesenhar 4 ecrãs da área do profissional, sem alterar lógica, rotas, chamadas à API nem dados. Reutilizar componentes e tokens existentes. Ecrãs: `/professional/p11` (detalhes do pedido), `/professional/p20` (perfil profissional), `/professional/p06` (os meus serviços) e modal “Novo serviço” (mesmo formulário para editar). Especificação visual completa no briefing anexo (tokens, barras fixas, estados, empty states, etc.).
- **Critério de conclusão:**
  - Os 4 ecrãs seguem a especificação visual e os tokens indicados.
  - Nenhuma lógica, rota ou chamada à API é alterada.
  - `pnpm --filter mobile typecheck` e `lint` passam.
- **Dependências:** T01, T18, T21, T27.


#### Briefing de redesign (T85)

Contexto: App Expo / React Native Web em localhost:8081. Redesenhar 4 ecrãs da área do PROFISSIONAL. Só layout e estilo: não mexer em lógica, rotas, chamadas à API nem em dados. Reutilizar componentes e tokens existentes. Ler primeiro os ficheiros actuais de cada ecrã. Não mexer noutros ecrãs.

Tokens (mapear para o tema existente, se houver): Fundo #FAF8F4 · cartões #FFFFFF com borda 1px #ECE7DE e raio 16 · divisórias #F0ECE4 · texto #1B2B24 · secundário #4F5B54 · verde #24503F · verde claro #E6EFE9 · vermelho #B3261E · fonte DM Sans (ou a actual). Padding lateral 20px, 28px entre secções, títulos de secção 17px bold, título de ecrã 26px bold. Botões 52px de altura e raio 14. Botão pequeno 40px, raio 12, contorno 2px verde. Áreas de toque mínimas de 44px. Contraste mínimo 4.5:1. Usar Pressable com accessibilityRole e accessibilityLabel em botões só com ícone. Respeitar safe area. Em ecrãs largos centrar o conteúdo com maxWidth 480. Se faltar um dado, esconder a secção em vez de mostrar uma caixa vazia.

Barra de acção fixa: quando o ecrã tem acção principal, ela fica fixa no fundo (fundo #FAF8F4, borda superior 1px #ECE7DE, padding 12/20/16) e o scroll ganha paddingBottom para não ficar tapado.

ECRÃ 1: Detalhes do pedido (/professional/p11, GET pedido). Campos: title, status, proposalCount, customer.fullName, category.name, desiredDate, location.neighborhood + city, serviceMode, description, location.latitude/longitude.
1. Barra superior 56px: voltar + "Detalhes do pedido".
2. Linha de estado: pílula verde clara com "● Aberto" (status "open"; outros estados com outras cores) à esquerda, "N propostas" à direita (0 → "0 propostas", 1 → "1 proposta").
3. Título (26px, até 2 linhas). Abaixo: avatar com a inicial do cliente + "Pedido de" + customer.fullName em bold. Abaixo, chip com category.name.
4. Cartão com 3 linhas de 56px (ícone, rótulo secundário, valor bold à direita): "Data pretendida" → formatar desiredDate como "Ter, 15 dez 2026" (nunca ISO); "Zona" → "Talatona, Luanda"; "Onde" → ESTABLISHMENT = "No estabelecimento", HOME = "Ao domicílio".
5. "O que o cliente pede": cartão com a descrição (15px, line-height 23, sem aspas).
6. "Zona do pedido": mapa de 130px de altura com raio 16 e pin na latitude/longitude. Sem controlos de zoom, sem atribuição duplicada. Se o mapa falhar ou faltar a chave (marca de água "API KEY REQUIRED"), esconder o mapa e mostrar só "Talatona, Luanda". Remover os links "Ver no mapa" e "Abrir no mapa". Abaixo, aviso (fundo verde claro, ícone de info, 14px): "A morada exacta é combinada depois de a proposta ser contratada." (só quando serviceMode for ESTABLISHMENT).
7. Barra fixa com um botão: "Enviar proposta". Remover "Voltar aos pedidos" (a seta do topo já faz isso). Se o pedido já não estiver "open", esconder o botão.

ECRÃ 2: Perfil profissional (/professional/p20)
1. Cabeçalho "Perfil profissional" alinhado à esquerda, sem seta de voltar (é uma aba).
2. Identidade: foto 76px circular + nome (24px bold) + "categoria · zona" (14px, secundário). Abaixo, chip "✓ Identidade verificada · Perfil activo" (só os estados verdadeiros). Abaixo, a biografia (15px, secundário).
3. REMOVER do topo: o texto "Sessão iniciada como…" e o botão grande "Terminar sessão".
4. UM único cartão com 6 linhas separadas por divisória, cada uma com: quadrado de 40px (raio 12, fundo verde claro) com ícone verde, título 16px bold, subtítulo 13px secundário, seta à direita. Ordem e subtítulos: Notificações ("N não lidas" ou "Sem novas", com selo vermelho com o número), Editar apresentação e foto, Serviços e preços ("N serviços activos"), Configurar deslocação, Portfólio ("N fotografias"), Verificação e documentos.
5. Nota pequena (13px, secundário): "O teu perfil é mostrado aos clientes tal como o completaste."
6. No fim do scroll: link de texto "Terminar sessão" (vermelho #B3261E, 15px bold, altura 48) centrado, com o email por baixo (12px, secundário). Deve pedir confirmação antes de sair.
7. Barra de abas inferior: manter a existente (Início, Agenda, +, Pedidos, Perfil), com "Perfil" activo em verde e bold.

ECRÃ 3: Os meus serviços (/professional/p06, GET serviços). Campos: name, priceKz, durationMinutes, serviceMode, isActive, photos[0], addons.length.
1. Cabeçalho "Os meus serviços". Linha com título "O teu catálogo" (26px) e "N serviços activos" (14px, secundário) à esquerda; botão "+ Novo" (verde preenchido, 40px, raio 12) à direita, que abre o ecrã Novo serviço.
2. Lista vertical de cartões (gap 12, padding 12). Em cada um: miniatura 80x80 (raio 12, photos[0]; sem foto → ícone neutro) à esquerda; à direita nome (16px bold), preço (17px bold, verde, formatar "22 000 Kz" com espaço de milhares), "duração · modalidade" (13px, secundário). Duração: 150 → "2 h 30 min", 120 → "2 h", 45 → "45 min". Modalidade: ESTABLISHMENT = "No estabelecimento", HOME = "Ao domicílio", BOTH = "Estabelecimento e domicílio". Se addons.length > 0, chip pequeno "+ N extra(s)".
3. Rodapé do cartão, separado por divisória: botão "Editar" (contorno, 40px) à esquerda; à direita o texto "Activo" (verde bold) ou "Pausado" (cinza) + interruptor ligado a isActive (substitui o botão "Pausar"). Ao mudar o interruptor, usar a mesma chamada que o "Pausar" usava.
4. Cartão "Gerir portfólio / Mostra resultados do teu trabalho" com ícone e seta, mantendo a acção.
5. Estado vazio (sem serviços): mensagem curta + botão "Criar o primeiro serviço".
6. Barra de abas inferior com "Início" activo.

ECRÃ 4: Novo serviço (modal / bottom sheet, mesmo formulário para editar)
1. Cabeçalho: botão X à esquerda + título "Novo serviço" (editar: "Editar serviço"). REMOVER o título duplicado "Novo serviço" que aparece abaixo.
2. Campos em coluna, gap 16, rótulo 14px bold por cima, input de 52px, raio 12, borda 1px #D5CFC4, placeholder #6B746E:
   - Nome do serviço (placeholder "Ex.: Tranças box braids")
   - Grelha de 2 colunas: "Preço final" (sufixo "Kz" dentro do campo, teclado numérico) e "Duração" (sufixo "min", teclado numérico)
   - Categoria (select com seta)
   - O que está incluído (multilinha, 96px)
   - Onde o serviço acontece: seletor segmentado de 3 opções ("No estabelecimento" mais largo, "Ao domicílio", "Ambos"); activo = fundo verde e texto branco, inactivo = branco com borda
   - Fotografias · opcional · até 6: grelha de 3 colunas com quadrados; primeiro é o botão tracejado (borda 2px #9DB8AB) com "+ Adicionar"; fotos adicionadas têm um X pequeno para remover
   - Extras · opcional: cartão com ícone "+", "Adicionar extra" e dica "Ex.: Hidratação · 2 000 Kz · 15 min". Extras já adicionados aparecem como linhas com nome, preço e duração
   - Estado: cartão com "Serviço activo / Visível para os clientes" e interruptor (substitui o par de botões Activo/Pausado)
3. Barra fixa no fundo: "Cancelar" (fundo verde claro, texto verde) + "Guardar serviço" (verde preenchido, mais largo). Validação: mostrar o erro por baixo do campo em #B3261E (13px), nunca só com a cor. O botão fica desactivado enquanto nome, preço, duração e categoria estiverem vazios. Se houver alterações por guardar, pedir confirmação ao cancelar.

Referência visual: https://claude.ai/artifact/LsTvpQYf1SWSmsLfEqHNgb (artboards "Pro · …")

No fim, lista os ficheiros alterados e o que mudou em cada ecrã.

---

## 14. Erro reportado em uso (11 de dezembro de 2026) — base de dados atrasada: 7 migrations por aplicar

Registo de origem: `docs/error.md` (secção 7). Sintoma: a API não arranca; o guard de migrations aborta com `A base de dados está atrasada: 7 migration(s) por aplicar` e lista as pendentes.

| Item do `error.md` | Tarefa |
| --- | --- |
| Aplicar as 7 migrations pendentes e validar a API | T86 |
| Prevenir a repetição: guard de migrations no arranque | T72 (já concluída, actuou como previsto) |

**Regra desta secção:** a correcção é operacional. Não altera regras de negócio, contratos nem o payload da listagem. Não usar `db push` para alinhar; se uma migration falhar por objecto já existente, reconciliar o histórico e registar a decisão no `docs/IMPLEMENTATION-LEDGER.md` e em `docs/error.md`, como em T53/T54/T71. Ao concluir, actualizar `docs/memorias.md`, o ledger e a linha de “Estado” de `docs/error.md` (T57).

#### T86 — Aplicar as 7 migrations pendentes e validar o arranque da API

- **Âmbito:** api (prisma), infra, docs
- **Origem:** registo em `docs/error.md` (2026-12-11, secção 7) — `pnpm --filter api dev` abortou com o guard de migrations da T72 e as pendentes `20261130000000_user_phone_unique`, `20261130010000_share_links`, `20261130020000_request_images`, `20261201000000_profile_location_consent`, `20261204000000_service_photos`, `20261205000000_service_mode`, `20261210000000_travel_pricing`.
- **Descrição:** Confirmar a base em uso (`DATABASE_URL` de `apps/api/.env`, `postgres@127.0.0.1:55432/postgres`), garantir que está a correr (`pnpm db:dev`) e aplicar o histórico com `pnpm --filter api db:migrate` (`prisma migrate deploy`). **Não** usar `prisma db push` para alinhar. Se uma migration falhar porque o objecto já existe (coluna/tabela/índice criados fora do histórico), decidir caso a caso: se o efeito já está presente e verificado no catálogo (`information_schema`/`pg_indexes`), reconciliar com `prisma migrate resolve --applied <migration>`; se estiver parcialmente aplicado, tornar o SQL idempotente (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE/INDEX IF NOT EXISTS`) sem perder dados e confirmar que corre de zero numa base limpa. Se `20261130000000_user_phone_unique` falhar por telefones duplicados, corrigir os dados antes de a aplicar — nunca remover ou ignorar a restrição. Depois: `prisma generate`/`prisma validate`, arrancar a API e validar a listagem e os ecrãs que dependem de `serviceMode`/`travel_pricing`. Registar em `docs/error.md` a decisão tomada para cada migration reconciliada.
- **Critério de conclusão:**
  - `pnpm --filter api db:status` devolve “Database schema is up to date!” contra a base de `apps/api/.env`, sem pendentes.
  - As colunas de `serviceMode` (T71) e de `travel_pricing` existem na base; `prisma validate`/`prisma generate` passam.
  - A API arranca sem o erro do guard; `GET /api/v1/providers` devolve **200** com a lista real e `GET /api/v1/categories` responde 200.
  - Nenhuma migration foi escondida com `db push`; toda a reconciliação ficou registada no ledger e em `docs/error.md`, com justificação de ausência de perda de dados.
  - `pnpm --filter api typecheck` e `pnpm --filter api test` passam (a suite de integração continua a exigir `TEST_DATABASE_URL`).
- **Dependências:** T71, T72, T74.
- **Estado:** concluída a 11 de dezembro de 2026. A base tinha *drift*: 3 migrations já totalmente aplicadas (`share_links`, `request_images`, `service_photos`), 1 parcial (`profile_location_consent`), 2 com peças em falta (`service_mode`, `travel_pricing`) e `user_phone_unique` falhada por índice já existente. Aplicadas as peças em falta com DDL idempotente e reconciliado o histórico com `prisma migrate resolve --applied` (sem `db push`, sem alterar ficheiros de migration). `db:status` = “Database schema is up to date!” (14 migrations); API arranca com `Schema em dia: 14 migrations aplicadas.`; `GET /categories` e `GET /providers` = 200; `typecheck` limpo; `test` 253 verdes (15 ignorados). Ver `docs/error.md` secção 7.7. Limitação: só PGlite de desenvolvimento, sem `migrate deploy` em PostGIS real.

---

## 15. Novas correcções reportadas em uso (11 de dezembro de 2026)

T87–T96 corrigem problemas reportados em uso nesta ronda. Executam-se por ordem de ID, cada uma sem regressões nos fluxos já verificados. **Regra de registo:** ao concluir qualquer tarefa desta secção, actualizar `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` com o que mudou, os rulings e a verificação executada — T57 — e só depois marcar a tarefa como concluída.

| Pedido | Tarefa |
| --- | --- |
| Remover sombras e cores de borda de todos os componentes | T87 |
| Notificações de alerta de proximidade de reserva (profissional e cliente) com e-mail | T88 |
| Remover botão "Criar pedido" da tela de pedidos | T89 |
| Body do drawer não aparece no mobile | T90 |
| Input inteligente para valores monetários | T91 |
| Campos não visíveis quando o teclado está aberto | T92 |
| Upload de imagem ao criar serviço falha (ligação ao servidor) | T93 |
| Preview de imagem após selecção em todos os pontos de upload | T94 |
| Input de minutos com valores por defeito e conversão para horas | T95 |
| Popular a base de dados com até 500 registos coerentes | T96 |

#### T87 — Remover sombras e cores de borda de todos os componentes

- **Âmbito:** mobile (principal), `shared/components`, `shared/ui`
- **Descrição:** Auditoria visual completa da aplicação: nenhum componente deve usar sombras (`shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`, `elevation`) nem cor de borda decorativa (`borderColor`) em cartões, botões, inputs, modais, drawers, tab bar, cabeçalhos e listas. O modelo de referência é a secção "Categorias" da página inicial do cliente, onde os cartões não têm sombra nem cor de borda. Remover essas propriedades de todos os componentes e substituir, quando necessário, por superfícies planas com fundo e separadores subtis. Não alterar layout, rotas nem funcionalidade; apenas estilo. Garantir consistência em iOS, Android e web, e actualizar testes/snapshots de componentes afectados.
- **Critério de conclusão:**
  - Pesquisa por `shadow`/`elevation`/`borderColor` decorativo não devolve ocorrências em componentes da app (excepto tokens necessários e componentes legados documentados).
  - Os cartões da secção "Categorias" da home e os restantes cartões seguem o modelo sem sombra nem borda colorida.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** nenhuma (transversal).

#### T88 — Notificações de alerta de proximidade de reserva (profissional e cliente) com e-mail

- **Âmbito:** api (notificações/mail), mobile, jobs/cron
- **Descrição:** Quando uma reserva se aproxima, disparar alertas para o profissional e para o cliente. Regras: se a reserva foi feita com dias de antecedência, avisar quando faltar 1 dia; se foi marcada a horas, disparar quando faltar 1h, 30min e 15min, incluindo envio de e-mail. Implementar verificação periódica (cron/job) ou cálculo por leitura que cria notificações in-app e envia e-mail nos marcos definidos. Garantir idempotência por reserva + marco (sem duplicados), respeitar estados (reserva cancelada ou concluída não gera alertas) e registar auditoria quando aplicável. Documentar a periodicidade e a margem de antecedência.
- **Critério de conclusão:**
  - Reserva feita com 2 dias de antecedência gera notificação + e-mail 1 dia antes.
  - Reserva feita a 2h gera alertas a 1h, 30min e 15min (in-app + e-mail).
  - Reserva cancelada ou concluída não gera alertas.
  - Nenhum marco gera duplicados; testes cobrem os marcos e os estados.
  - `pnpm --filter api typecheck` e `test` passam.
- **Dependências:** T10, T14, T47.

#### T89 — Remover botão "Criar pedido" da tela de pedidos

- **Âmbito:** mobile
- **Descrição:** Na tela de pedidos (`C22`) remover o botão "Criar pedido", uma vez que a criação passou a ser feita pelo item "+" central do menu do cliente (T49). Garantir que não fica nenhuma entrada duplicada para `C19` e que o estado vazio continua a explicar o que é um pedido, com acção secundária se necessário. Não alterar rotas nem o fluxo de criação.
- **Critério de conclusão:**
  - `C22` não apresenta o botão "Criar pedido" nem outra entrada duplicada para `C19`.
  - O item "+" central continua a abrir a criação de pedido.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T49.

#### T90 — Body do drawer não aparece no mobile

- **Âmbito:** mobile, `shared/components`, `shared/ui`
- **Descrição:** No mobile, o corpo (body) do drawer não está a aparecer. Investigar o componente `Drawer`/bottom sheet partilhado: altura, scroll interno, safe areas, teclado, animação e z-index. Corrigir para que o conteúdo seja visível e scrollável, sem ficar escondido atrás da tab bar nem do teclado. Testar em web e nativo.
- **Critério de conclusão:**
  - O drawer mostra o body com o conteúdo completo.
  - O scroll interno funciona e o conteúdo não fica cortado.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T75.

#### T91 — Input inteligente para valores monetários

- **Âmbito:** mobile, `shared/ui`
- **Descrição:** Criar um input especializado para dinheiro que ajude o utilizador a cometer menos erros: apresentar opções de valores predefinidos (chips) e permitir digitação livre, formatando sempre o valor visível (em Kz). Incluir validação, cursor correcto e acessibilidade. Reutilizar onde existem inputs de preço (serviço, proposta, extras).
- **Critério de conclusão:**
  - O input mostra valores predefinidos e aceita digitação livre.
  - O valor é sempre formatado para o utilizador.
  - É utilizado nos ecrãs de preço relevantes.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam, com teste do input.
- **Dependências:** T64.

#### T92 — Campos não visíveis quando o teclado está aberto

- **Âmbito:** mobile
- **Descrição:** Quando o teclado está aberto, alguns campos situados no fundo do formulário não ficam visíveis, pelo que o utilizador não consegue ver o campo nem o que está a digitar. Implementar scroll automático para o campo focado (`KeyboardAvoidingView`/`ScrollView` com `scrollIntoView` equivalente), mantendo o campo visível acima do teclado. Aplicar nos formulários principais (serviço, pedido, perfil, proposta).
- **Critério de conclusão:**
  - Ao focar um campo inferior, o scroll traz-no para cima do teclado.
  - Funciona em iOS, Android e web.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T75, T90.

#### T93 — Upload de imagem ao criar serviço falha (Não foi possível ligar ao servidor)

- **Âmbito:** mobile, api, docs/ops
- **Descrição:** Ao criar um serviço, o upload de imagem falha com "Não foi possível ligar ao servidor. Verifica a tua ligação à internet e o host configurado em EXPO_PUBLIC_API_URL". Diagnosticar a causa real: valor efectivo de `EXPO_PUBLIC_API_URL`, host/porta da API, endpoint de upload, rede/firewall, CORS. Corrigir a configuração e/ou código necessário (sem mascarar o erro) e documentar o valor correcto por plataforma/alvo. Verificar que o host configurado é alcançável.
- **Critério de conclusão:**
  - O upload de imagem ao criar um serviço funciona contra a API real.
  - A mensagem de erro de ligação não aparece em cenário válido.
  - `apps/mobile/.env.example` e a documentação local indicam o valor correcto por alvo.
  - `pnpm --filter mobile typecheck` e `test` passam se houver alteração de código.
- **Dependências:** T04, T39, T78.

#### T94 — Preview de imagem após selecção em todos os pontos de upload

- **Âmbito:** mobile, `shared/components`
- **Descrição:** Em todos os lugares da aplicação onde é possível subir uma imagem, após escolher a imagem deve ser disponibilizado um mecanismo de preview da foto (thumbnail), com opção de remover/substituir antes de enviar. Criar/reutilizar um componente partilhado de preview e aplicá-lo em perfil, portefólio, serviço, pedido, verificação e avatar.
- **Critério de conclusão:**
  - Todos os fluxos de upload mostram preview da imagem seleccionada.
  - Remover/substituir funciona sem enviar a imagem.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T39, T93.

#### T95 — Input de minutos com valores por defeito e conversão para horas

- **Âmbito:** mobile, `shared/ui`
- **Descrição:** No input de minutos, apresentar valores por defeito (chips) com a opção de digitar, e mostrar ao lado a conversão para horas (ex.: 90 min = 1 h 30 min). Utilizar em duração de serviço, bloqueios, excepções e propostas.
- **Critério de conclusão:**
  - O input mostra valores por defeito e permite digitação.
  - A conversão para horas aparece ao lado.
  - É utilizado nos ecrãs relevantes.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam, com teste do input.
- **Dependências:** T91.

#### T96 — Popular a base de dados com até 500 registos coerentes

- **Âmbito:** api/prisma, docs
- **Descrição:** Alargar o seed para até 500 registos por tabela operacional do MVP, mantendo dados limpos, coerentes e interligados (FKs válidas, estados coerentes, reservas com pagamento/avaliação conforme o estado, notificações a apontar para entidades existentes). O seed deve ser idempotente, preservar contas reais já registadas pela aplicação e não usar `deleteMany`/`delete` de utilizadores. Actualizar `docs/user-account.md` e o inventário de seed.
- **Critério de conclusão:**
  - Numa base limpa, `prisma db seed` termina com sucesso e as tabelas operacionais têm até 500 registos (excepto tabelas fixas/de configuração, justificadas).
  - Correr o seed duas vezes mantém as contagens e não devolve erro de unicidade.
  - Contas já existentes (incluindo o profissional existente) são preservadas com o mesmo id/e-mail/perfil.
  - Uma verificação de integridade confirma zero relações órfãs e coerência de estados.
  - `pnpm --filter api typecheck` e `test` passam.
- **Dependências:** T44, T48.

### Checklist desta ronda

- [ ] Sombras e cores de borda removidas de todos os componentes, com a secção "Categorias" da home como modelo.
- [ ] Notificações de alerta de proximidade de reserva (1 dia; 1h/30min/15min) funcionam para profissional e cliente, com e-mail.
- [ ] O botão "Criar pedido" foi removido da tela de pedidos.
- [ ] O body do drawer aparece e é scrollável no mobile.
- [ ] Existe input inteligente para valores monetários com sugestões e formatação.
- [ ] Campos inferiores ficam visíveis quando o teclado está aberto.
- [ ] O upload de imagem ao criar serviço funciona contra a API real.
- [x] Existe preview de imagem após a selecção em todos os pontos de upload.
- [ ] O input de minutos tem valores por defeito e conversão para horas.
- [ ] A base de dados tem até 500 registos coerentes por tabela operacional.
- [ ] `docs/memorias.md` e `docs/IMPLEMENTATION-LEDGER.md` foram actualizados por cada tarefa concluída (T57).

#### T97 — Confirmação dupla de conclusão do serviço (anti-fraude)

- **Âmbito:** api, mobile, contracts
- **Descrição:** Introduzir um estado intermédio `awaiting_confirmation` após o profissional marcar `complete`: o cliente deve confirmar a recepção do serviço (ou contestar) dentro de um prazo (ex.: 24h); se não contestar, a reserva passa automaticamente a `completed`. Isto evita fraude do profissional (marcar concluído sem servir) e do cliente (negar recepção). A avaliação só fica disponível após `completed`.
- **Critério de conclusão:**
  - Profissional marca "concluído" → estado `awaiting_confirmation` e notificação ao cliente.
  - Cliente confirma → `completed` e notificação ao profissional.
  - Cliente contesta → estado `disputed` e ticket de suporte criado automaticamente.
  - Sem resposta em 24h → job passa a `completed`.
  - `pnpm --filter api test` e mobile typecheck/lint/test passam.
- **Dependências:** T10, T13, T14.

#### T98 — Skeleton em ecrãs de listagem/detalhe

- **Âmbito:** mobile, shared/components
- **Descrição:** Substituir spinners por skeleton placeholders em ecrãs onde a estrutura final é conhecida (home, perfil, histórico, inbox, notificações), mantendo spinner apenas para acções curtas e desconhecidas. Reutilizar um componente `Skeleton` partilhado.
- **Critério de conclusão:**
  - Ecrãs de listagem/detalhe mostram skeleton durante o carregamento.
  - Spinner mantido em login/envio de formulário/acções pontuais.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
- **Dependências:** T19.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T99 — Expiração e renovação de pedidos

- **Âmbito:** api, mobile, contracts
- **Descrição:** Decidir e implementar a política de expiração de `ServiceRequest` (ex.: 7 dias sem proposta aceite → `expired`), com possibilidade de "renovar" (criar novo pedido a partir do anterior) ou fechar manualmente. Notificar o cliente quando o pedido expirar.
- **Critério de conclusão:**
  - Pedido sem aceite expira após N dias e notifica o cliente.
  - Cliente pode renovar (novo pedido) ou fechar manualmente.
  - Propostas pendentes do pedido expirado passam a `expired`.
  - `pnpm --filter api test` passa.
- **Dependências:** T11, T14.
- **Estado:** concluída a 13 de dezembro de 2026.

#### T100 — Notificação "a caminho" e estado in_progress

- **Âmbito:** api, mobile
- **Descrição:** Permitir ao profissional marcar a reserva como `in_progress` ("a caminho" / "iniciado"), notificando o cliente. O estado `in_progress` já existe no schema; expor o endpoint e o botão na app. A contagem de tempo do serviço começa neste momento.
- **Critério de conclusão:**
  - Profissional pode marcar `in_progress` em reserva `confirmed`.
  - Cliente recebe notificação.
  - `complete` aceita `in_progress` (já aceita).
  - `pnpm --filter api test` e mobile passam.
- **Dependências:** T10, T14.

#### T101 — Cancelamento com motivo e política de no-show

- **Âmbito:** api, mobile, contracts
- **Descrição:** Exigir motivo ao cancelar (já parcialmente suportado) e registar no-show (profissional ou cliente não compareceu) como estado/flag, criando ticket de suporte automaticamente e bloqueando avaliações indevidas. Expor no detalhe da reserva e na administração.
- **Critério de conclusão:**
  - Cancelamento exige motivo (validado).
  - No-show regista flag e cria ticket.
  - Administração consulta no-shows.
  - `pnpm --filter api test` passa.
- **Dependências:** T10, T13.

#### T102 — Dados de registo: género e data de nascimento (decisão)

- **Âmbito:** api, mobile, contracts
- **Descrição:** Decidir se o registo recolhe género e data de nascimento. Se aprovado, adicionar campos ao `User`/`UserProfile`, actualizar contratos, formulários de registo/perfil e seed. Caso contrário, documentar a decisão de não recolher.
- **Critério de conclusão:**
  - Decisão registada em `docs/MVP.md` §12.
  - Se aprovado: migração + contrato + UI + seed.
  - `pnpm --filter api typecheck` e mobile passam.
- **Dependências:** nenhuma.

#### T103 — Autenticação social (decisão)

- **Âmbito:** api, mobile
- **Descrição:** Avaliar adicionar autenticação social (Google/Apple) ao MVP. Se aprovado, implementar OAuth2 com verificação de e-mail e criação de conta; caso contrário, manter apenas OTP e documentar.
- **Critério de conclusão:**
  - Decisão registada em `docs/MVP.md` §12.
  - Se aprovado: fluxo OAuth funcional em mobile e API.
- **Dependências:** nenhuma.

#### T105 — Migração obrigatória para react-native-maps em toda a aplicação

- **Âmbito:** mobile, shared/utils, features
- **Prioridade:** SEVERA (obrigatória)
- **Descrição:** Substituir a implementação actual de mapas (tiles estáticos via OpenStreetMap/CARTO com `Image` e `mapTiles`) por `react-native-maps` em todos os ecrãs onde é mostrado um mapa (perfil do profissional, detalhe da reserva, pedido, partilha, etc.). A migração deve cobrir: instalação e configuração do `react-native-maps` (incluindo chave de API Google Maps para Android/iOS conforme a documentação oficial em https://www.npmjs.com/package/react-native-maps), substituição do componente de mapa estático, marcador do local acordado, fallback em texto quando não há coordenadas, e manutenção da regra do MVP de que o mapa é estático (sem rastreamento em tempo real). Documentar as variáveis de ambiente e os passos de configuração nativa (Android/iOS) em `docs/user-account.md` ou runbook.
- **Critério de conclusão:**
  - `react-native-maps` instalado e configurado para iOS e Android.
  - Todos os ecrãs que mostravam o mapa estático (tiles) passam a usar `react-native-maps`.
  - Marcador do local acordado visível; fallback em texto quando não há coordenadas.
  - Nenhuma referência a `mapTiles`/tiles estáticos permanece em runtime.
  - `pnpm --filter mobile typecheck`, `lint` e `test` passam.
  - Documentação de configuração nativa actualizada.
- **Dependências:** T01, T19.

#### T104 — Skeleton/Spinner inconsistência e estados de carregamento

- **Âmbito:** mobile
- **Descrição:** Auditar todos os ecrãs e padronizar: skeleton para listagens/detalhes, spinner para acções curtas. Documentar a regra em `docs/conventions.md`.
- **Critério de conclusão:**
  - Regra documentada.
  - Ecrãs auditados e corrigidos.
  - `pnpm --filter mobile lint` passa.
- **Dependências:** T98.


#### T110 — Separar “a caminho”, “cheguei” e “serviço iniciado”

- **Âmbito:** api, contracts, mobile, documentação
- **Prioridade:** alta
- **Descrição:** Corrigir a semântica da T100. `in_progress` deve significar que o serviço começou efectivamente, e não que o profissional está a caminho. Como o MVP actual é apenas no estabelecimento, não implementar deslocação nem tracking. No detalhe da reserva, o profissional pode indicar “Cheguei / pronto para iniciar” se isso for necessário ao fluxo; só a acção “Iniciar serviço” grava `startedAt` e transita para `in_progress`. O cliente vê o estado e a hora do início. Se futuramente o atendimento ao domicílio for aprovado, criar estados próprios de deslocação (`en_route`, `arrived`) numa tarefa separada.
- **Critério de conclusão:**
  - `confirmed` → `in_progress` só acontece quando o profissional inicia efectivamente o serviço.
  - `startedAt` é gerado pelo servidor, imutável e guardado em UTC.
  - Não existe texto “a caminho” associado a `in_progress`.
  - O cliente vê “Serviço iniciado” e a hora correspondente.
  - Não há GPS/tracking nem contagem de deslocação no MVP.
- **Dependências:** T10, T14, T106.

#### T113 — Fechar concorrência e prevenção de dupla reserva em todos os caminhos

- **Âmbito:** API, Prisma, testes de integração
- **Prioridade:** bloqueante
- **Descrição:** Auditar os caminhos de criação directa, aceitação de proposta e reagendamento. A disponibilidade mostrada no calendário é apenas informativa; a decisão final deve ser feita no servidor dentro de transacção e protegida por constraint/lock adequado. Definir claramente se reservas `pending` bloqueiam o horário e garantir expiração real dos holds, não apenas expiração lazy durante uma leitura.
- **Critério de conclusão:**
  - Duas reservas concorrentes para o mesmo profissional e intervalo: apenas uma é persistida.
  - Aceitação de proposta concorrente com reserva directa: apenas uma operação vence.
  - Reagendamento concorrente não cria sobreposição.
  - Holds expirados libertam o horário através de job ou limpeza transaccional segura.
  - Testes cobrem intervalos parcialmente sobrepostos, duração diferente, fuso horário, mudança de hora e pedidos repetidos.
  - Respostas de conflito usam códigos 409 estáveis.
- **Dependências:** T09, T10, T11, T107.

#### T114 — Tornar visível o estado e a duração real do serviço

- **Âmbito:** API, contracts, mobile
- **Prioridade:** alta
- **Descrição:** Mostrar no detalhe da reserva uma linha temporal simples: solicitada, confirmada, serviço iniciado, conclusão solicitada, confirmada/contestada. Guardar timestamps no servidor (`confirmedAt`, `startedAt`, `completionRequestedAt`, `completedAt`, `cancelledAt`). Mostrar duração decorrida desde `startedAt` enquanto `in_progress`; o relógio é calculado a partir do timestamp do servidor e não de um contador local que reinicia ao fechar a app. A duração estimada do catálogo deve ser apresentada como estimativa, não como limite rígido ou prova de conclusão.
- **Critério de conclusão:**
  - Cliente e profissional vêem o estado actual e o histórico temporal.
  - Duração decorrida mantém-se correcta após fechar/reabrir a app e em dispositivos com relógios diferentes.
  - O fim do tempo estimado não conclui nem cancela automaticamente o serviço.
  - A conclusão continua dependente do fluxo T111.
  - Não existe tracking de deslocação nem cobrança de tempo.
- **Dependências:** T110, T111.

#### T116 — Gate E2E de piloto com os três perfis e PostgreSQL/PostGIS

- **Âmbito:** API, mobile, contracts, CI, documentação operacional
- **Prioridade:** bloqueante para declarar o MVP pronto
- **Descrição:** Executar uma jornada completa com cliente, profissional e administrador, usando PostgreSQL + PostGIS real e migrations aplicadas. A memória operacional indica que ainda há fluxos sem validação E2E em dispositivo e que algumas verificações foram feitas apenas em PGlite ou browser. Criar dados isolados por teste e cobrir também falhas e concorrência.
- **Critério de conclusão:**
  - Cliente cria conta, completa OTP, pesquisa, consulta perfil e solicita reserva.
  - Profissional submete verificação; administração aprova; profissional configura serviço e disponibilidade.
  - Cliente publica pedido; profissional elegível recebe aviso e envia proposta; cliente aceita; reserva é criada atomicamente.
  - Ambas as modalidades de contratação (reserva directa e pedido/proposta) são testadas.
  - Serviço inicia, termina, cliente confirma ou contesta, avaliação/denúncia seguem as regras.
  - Cancelamento, reagendamento, expiração, no-show e conflitos concorrentes são testados.
  - Testes executam com permissões reais e sem dados hardcoded no mobile.
  - A app é exercitada em pelo menos um dispositivo Android físico e, se iOS fizer parte do piloto, num dispositivo iOS.
  - Runbook de deploy, migrations, SMTP, notificações, storage, backup/restauro e rollback é validado.
- **Dependências:** T106–T115 e tarefas base correspondentes.


---

## 16. Feature: Avaliação de serviço (rating)

### Fase 6 — Avaliação de serviço (rating)

#### T117 — Modelar a base de dados para o sistema de ratings

- **Âmbito:** api (prisma)
- **Descrição:** Adicionar `serviceId` (nullable, FK para `Service`, `ON DELETE SET NULL`) e índice `Review(serviceId, createdAt)` ao modelo `Review`. Adicionar campos `rating` (decimal nullable) e `reviewCount` (int, default 0) ao modelo `Service`, com relação `reviews Review[]`. Criar migration com backfill de `serviceId` a partir de `Booking.serviceId` e recálculo dos agregados por serviço. Não alterar dados existentes de `Review`.
- **Critério de conclusão:**
  - Migration aplicada sem erros numa base semeada.
  - `Review` referencia opcionalmente o `Service`; índice existe.
  - `Service` tem `rating` e `reviewCount`.
  - Backfill preenche `serviceId` nas reviews existentes.
- **Dependências:** T02, T10.

#### T118 — Calcular o rating final do profissional e por serviço na API

- **Âmbito:** api
- **Descrição:** Em `ReviewsService.create`, preencher `serviceId` a partir de `Booking.serviceId` e actualizar `Service.rating`/`Service.reviewCount` na mesma transacção. Em `ProvidersService`, substituir o cálculo baseado em `take: 20` por agregação Prisma (`_avg`, `_count`) sobre todas as reviews, em `list` e `getById`. Expor `rating`/`reviewCount` por serviço nos endpoints de serviços. Manter notificação `review_received`.
- **Critério de conclusão:**
  - `GET /providers/:id` devolve rating calculado sobre todas as reviews (não apenas 20).
  - Review criada actualiza `Service.rating`/`Service.reviewCount`.
  - Reserva não `completed`, não dono e duplicado devolvem 4xx com código estável.
  - `pnpm --filter api typecheck`, `lint` e `test` passam.
- **Dependências:** T117, T10.

#### T119 — Renderizar o rating final e o histórico por serviço no mobile (C11)

- **Âmbito:** mobile
- **Descrição:** Substituir as 5 estrelas fixas em `C11` por representação dinâmica baseada em `profile.rating` (cheias/meias/vazias ou valor numérico + contagem), mostrando “Ainda sem avaliações” quando `null`. Em `C26`, manter a avaliação recebida e mostrar o rating do serviço associado. Em listagens/detalhe de serviço, mostrar `rating` e `reviewCount`. Actualizar `services/types.ts` para incluir os novos campos. Após criar review em `C31`, invalidar queries de reserva, serviço e profissional.
- **Critério de conclusão:**
  - C11 reflecte o valor numérico do rating final.
  - Histórico da reserva e do serviço mostram o rating recebido.
  - `pnpm --filter mobile typecheck` passa.
- **Dependências:** T118, T19.

---


## 17. Implementação das Regras de Negócio — Gestão e Execução de Serviços

### Fase 7 — Gestão e execução de serviços

#### T120 — Validar o início de serviços no Backend e no Frontend

- **Âmbito:** api, mobile
- **Descrição:** Impedir o início de um serviço antes da data e hora agendadas, usando referência temporal do servidor (fuso horário configurado). Validar a janela de tolerância de início; caso ultrapassada, rejeitar. No Frontend, desabilitar a acção de iniciar e mostrar data/hora previstas. Aplicar validação no servidor (não confiar no relógio do dispositivo).
- **Critério de conclusão:**
  - Serviço não inicia antes da data/hora agendada.
  - Início fora da janela de tolerância devolve erro estável.
  - Frontend desabilita a acção e mostra mensagem clara.
  - Validação confirmada no Backend.
- **Dependências:** T10, T113.

#### T121 — Experiência de serviço em execução (UI persistente + cronómetro)

- **Âmbito:** mobile (profissional)
- **Descrição:** Ao iniciar, alterar estado para `in_progress` e apresentar indicação visual persistente com dados essenciais (cliente, serviço, modalidade, horário acordado, hora efectiva de início) e cronómetro em tempo real a partir do timestamp do Backend. O cronómetro persiste entre ecrãs, actualizações e regresso à sessão. Disponibilizar acção clara para finalizar.
- **Critério de conclusão:**
  - Estado muda para `in_progress` no Backend.
  - Indicação visual persistente aparece imediatamente.
  - Cronómetro baseado em timestamp do servidor persiste entre sessões.
  - Acção de finalizar disponível.
- **Dependências:** T120, T100, T110.

#### T122 — Cronómetro e controlo do tempo estimado

- **Âmbito:** mobile, api
- **Descrição:** Comparar tempo estimado com tempo decorrido (calculado a partir de timestamps persistidos). Estado normal dentro do prazo; estado de atenção ao atingir o tempo estimado; números a vermelho quando ultrapassado. O cronómetro não para ao fim do tempo estimado; continua até à finalização. Ao finalizar, calcular e guardar duração real e diferença face ao estimado.
- **Critério de conclusão:**
  - Indicador visual muda nos três estados (normal, atenção, atrasado).
  - Cronómetro continua após o fim do tempo estimado.
  - Duração real e diferença guardadas no Backend.
- **Dependências:** T121.

#### T123 — Histórico e métricas de desempenho do profissional

- **Âmbito:** api, mobile
- **Descrição:** Guardar por execução: data/hora agendadas, início/conclusão efectivos, duração estimada e real, tempo excedido/poupado, resultado (`within_time`/`overdue`). Calcular métricas: serviços dentro do prazo, acima do prazo, tempo médio de execução, tempo médio de atraso. Agregar a partir do histórico real, sem duplicações.
- **Critério de conclusão:**
  - Cada execução regista todos os campos exigidos.
  - Métricas calculadas correctamente a partir do histórico.
  - Ecrã de desempenho exibe as métricas.
- **Dependências:** T122, T114.

#### T124 — Bloqueio de agendamentos durante uma execução

- **Âmbito:** api, mobile
- **Descrição:** Enquanto existir serviço `in_progress`, o profissional é considerado ocupado. Bloquear criação/aceitação de serviços incompatíveis no Backend e reflectir no Frontend com mensagem explicativa. Impedir dois serviços em execução simultânea (mesmo clientes diferentes).
- **Critério de conclusão:**
  - Segundo serviço não inicia enquanto existir `in_progress`.
  - Criação/aceitação incompatível bloqueada no Backend.
  - Frontend mostra mensagem explicativa.
- **Dependências:** T120, T113.

#### T125 — Controlo de conflitos na agenda (sobreposição de horários)

- **Âmbito:** api
- **Descrição:** Antes de criar, aceitar ou reagendar um serviço, verificar disponibilidade real, existência de outros serviços confirmados/em execução, data/hora de início e fim previstas, duração estimada e intervalos de preparação/deslocação. Validar concorrência no Backend (transacções) para evitar reservas simultâneas do mesmo horário.
- **Critério de conclusão:**
  - Sobreposição de horários rejeitada.
  - Operações concorrentes não duplicam reserva.
  - Mensagem clara no Frontend.
- **Dependências:** T113, T124.

#### T126 — Requisitos técnicos e de integridade (estados e transições)

- **Âmbito:** api, mobile
- **Descrição:** Centralizar regras no Backend; reproduzir validações no Frontend. Definir estados e transições permitidas do ciclo de vida do serviço. Garantir consistência de estados/timestamps via transacções. Impedir contorno via chamadas directas à API. Garantir que actualização da página não reinicia/altera o cronómetro.
- **Critério de conclusão:**
  - Estados e transições documentados e aplicados.
  - Transacções garantem consistência.
  - Cronómetro não é alterado por refresh.
- **Dependências:** T120, T125.

#### T127 — Critérios de aceitação e testes automatizados

- **Âmbito:** api, mobile
- **Descrição:** Validar os 11 critérios de aceitação da feature (início temporal, janela, visualização, persistência do cronómetro, indicador, registo de duração/resultado, métricas, sem dois serviços simultâneos, sem conflitos de horário, validações em ambos os lados, testes automatizados de sucesso/falha/concorrência/limites).
- **Critério de conclusão:**
  - Testes automatizados cobrem cenários de sucesso, falha, concorrência e limites temporais.
  - Todos os critérios de aceitação verificados.
- **Dependências:** T120–T126.
