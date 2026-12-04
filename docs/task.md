# TASK — Plano de execução para entrega do MVP

**Produto:** Ngala boba  
**Referência funcional única:** `docs/MVP.md`  
**Auditoria:** 26 de novembro de 2026  
**Actualização:** 5 de dezembro de 2026 (T37–T44; T44 leva o seed a mais de 50 registos por tabela)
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

| Verificação executada | Resultado observado |
|---|---|
| `GET /api/v1/categories` | `200` com categorias do seed |
| `GET /api/v1/providers` | `200`; `portfolio: []` e `photoUrl: null` fixos |
| `GET /api/v1/availability/slots` | `200` com objectos `{ start, end, available }` |
| `POST /api/v1/bookings` | `201`/`200`; reserva criada em `pending` |
| Repetir `POST /bookings` no mesmo horário | `409 BOOKING_SLOT_UNAVAILABLE` (prevenção de duplicados funciona) |
| `POST /api/v1/bookings/:id/confirm` | `404` — endpoint não existe |
| `POST /api/v1/bookings/:id/complete` em `pending` | `500 INTERNAL_ERROR` em vez de erro de domínio |
| `POST /api/v1/payments` | `404` — `PaymentsModule` não está registado |
| `POST /api/v1/providers/:id/verifications` | `404` — profissional não consegue submeter verificação |
| `POST /api/v1/providers/:id/portfolio` | `404` — portefólio não tem API |
| `GET /api/v1/admin/requests` | `404` |
| `GET /api/v1/admin/tickets` | `404` |
| Notificação ao profissional após reserva | `booking_created` criada correctamente |
| Login mobile em dispositivo físico (Expo SDK 58.0.26) | `NETWORK_ERROR` — “Não foi possível ligar à API. Num dispositivo físico, configura EXPO_PUBLIC_API_URL com o IP local do computador e /api/v1.”; `apps/mobile/.env` usa loopback `http://localhost:3001/api/v1` |
| Perfil do profissional (`P20`) | Sem opção “Terminar sessão”; só `C30` a tem |
| Tab bar em dispositivo com indicador inferior | Barra deixa uma faixa da cor do canvas entre o fim da barra e o bordo do ecrã (`DesignScreen` aplica o inset inferior ao ecrã inteiro) |
| Criar serviço (`P07`) | Sem campo de fotografias; `Service` não tem fotos (só `Provider.photoUrl` e portefólio do profissional) |
| Categoria em `P07` | 5 categorias de topo apresentadas como chips num `flex-wrap`; não há select (as 45 subcategorias existem na base, mas `GET /categories` devolve só as de topo) |
| Seed (`prisma/seed.ts`) | 2 utilizadores, 1 profissional, 1 serviço, 2 itens de portefólio, 6 horários; reservas, pagamentos, avaliações, pedidos, propostas, notificações e denúncias não existem |
| Navegação entre tabs | Cada ecrã monta a sua própria `TabBar` dentro de `DesignScreen` e a tab usa `router.replace`; o layout é um `Stack` sem shell persistente, pelo que a ecrã inteira (incluindo menu) volta a montar e a carregar |
| Menu do profissional | 4 itens (`P06`, `P14`, `P10`, `P20`); “Adicionar serviço” é um botão em `P06` |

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

| Requisito | Estado | Evidência | Tarefas |
|---|---|---|---|
| 1. Criar conta e gerir perfil | PARCIAL | Registo/OTP e `PATCH /auth/me` funcionam; `C29` mostra dados fixos; registo navega para rota inexistente; avatar não é editável | T18, T20 |
| 2. Consultar categorias e serviços | PARCIAL | `GET /categories` e `GET /services` funcionam; seed não corresponde às categorias do MVP | T02, T08, T21 |
| 3. Pesquisar e filtrar | PARCIAL | Só `q` e `categoryId`; localização não é enviada; `C33` está estático e sem rota; sem paginação | T08, T21 |
| 4. Perfis e portefólios | PARCIAL | Perfil público e serviços funcionam; portefólio vazio e foto nula por hardcode | T06, T21 |
| 5. Reserva directa | PARCIAL | Criação com idempotência e conflito funcionam; não há confirmação pelo profissional | T09, T10, T22 |
| 6. Publicar pedido | OK | `POST /requests` e `C19`–`C21` funcionam | T11, T23 |
| 7. Receber/consultar propostas | PARCIAL | API e `C23` funcionam; campo `message` não é renderizado (mobile espera `note`); profissional não recebe aviso de novo pedido | T11, T14, T23 |
| 8. Escolher proposta e acompanhar | PARCIAL | `accept` cria reserva automaticamente confirmada, sem validar disponibilidade; acompanhamento sem histórico | T09, T10, T11, T22 |
| 9. Histórico de pedidos/reservas | AUSENTE/ERRO | Abas “Histórico”/“Concluídos” estáticas; API lista tudo sem filtro nem paginação | T10, T22, T23 |
| 10. Notificações | AUSENTE na UI | API lista notificações; `C28` é estática; faltam eventos de confirmação e verificação | T14, T24 |
| 11. Avaliar serviço concluído | ERRO | API e `C31` correctos, mas inalcançável porque a reserva nunca passa a `confirmed` | T10, T22 |

#### 3.2. Aplicação do profissional

| Requisito | Estado | Evidência | Tarefas |
|---|---|---|---|
| 1. Conta e submissão para verificação | AUSENTE | Registo cria sempre `customer`; não há endpoint de submissão; `P03` estático | T05, T26 |
| 2. Criar/actualizar perfil | AUSENTE na UI | `POST/PATCH /providers` existem; `P02`/`P20` estáticos | T06, T27 |
| 3. Portefólio | AUSENTE | Sem CRUD, sem upload, resposta pública fixa em `[]` | T06, T27 |
| 4. Serviços, preços e duração | PARCIAL | API `POST/PATCH /services` funcional; `P06`/`P07` estáticos | T27 |
| 5. Horários e zonas | PARCIAL | `Schedule` tem leitura/escrita; sem excepções, bloqueios nem zonas; UI estática | T07, T28 |
| 6. Receber/consultar pedidos | PARCIAL | `GET /requests/inbox` funcional; sem notificação de novo pedido; UI estática | T11, T14, T29 |
| 7. Enviar propostas | PARCIAL | `POST /requests/:id/proposals` funcional; sem lista de propostas enviadas; UI estática | T11, T29 |
| 8. Gerir reservas | AUSENTE | Sem endpoint de confirmação; UI estática | T10, T30 |
| 9. Confirmar conclusão | ERRO | `complete` existe mas inalcançável e devolve 500 em estados inválidos | T10, T30 |
| 10. Histórico e notificações | AUSENTE | `P24` sem rota; não existe ecrã de notificações do profissional | T30, T31 |

#### 4–8. Regras, pagamentos e requisitos técnicos

| Requisito | Estado | Evidência | Tarefas |
|---|---|---|---|
| 5 categorias iniciais | ERRO | Seed cria Cabelo/Unhas/Beleza/Bem-estar/Moda | T02 |
| Apenas profissionais aprovados | PARCIAL | Listagens filtram `isVerified`, mas `POST /bookings` não valida profissional aprovado | T05, T09 |
| Preço e duração visíveis | OK | Catálogo e serviços devolvem ambos | — |
| Horários/zonas considerados | ERRO | Criação de reserva não valida horários, excepções, bloqueios nem zona | T09 |
| Reserva confirmada após disponibilidade | ERRO | Não há confirmação; proposta aceite fica `confirmed` automaticamente | T09, T10, T11 |
| Cliente vê propostas antes de escolher | OK | `GET /requests/:id` devolve propostas ao dono | — |
| Avaliação associada a serviço concluído | OK na API | `POST /reviews` exige `completed` | — |
| Denúncias tratadas pela administração | AUSENTE | `SupportTicket` existe, sem endpoints nem UI; `A09/A12/A16` sem rota | T13, T33 |
| Permissões administrativas | PARCIAL | `RolesGuard` funciona; não há operações administrativas completas; `PATCH /providers` rejeita admin por verificação de dono | T03, T13, T32 |
| Autenticação e sessões | OK | OTP, JWT, sessão persistida, refresh e logout funcionam | — |
| Autorização por perfil | PARCIAL | API correcta na maioria; mobile com gates e entrada incorrectos | T18 |
| Protecção de dados e acessos | PARCIAL | Falta armazenamento de ficheiros e validação de propriedade em horários/portefólio | T04, T06, T07 |
| Persistência dos fluxos | OK | Schema cobre os fluxos | — |
| Imagens de perfil/portefólio | AUSENTE | Sem upload, sem storage, sem URLs públicas | T04, T06 |
| Pesquisa por categoria/localização | PARCIAL | Categoria funciona; localização (cidade/bairro) não filtra | T08 |
| Paginação e carregamento progressivo | AUSENTE | `take: 100/200` fixo em todas as listas | T03, T08 |
| Prevenção de reservas duplicadas | PARCIAL | Conflito de horário funciona; holds pendentes nunca expiram | T09 |
| Erros e conectividade | PARCIAL | `httpClient` trata rede; API devolve 500 em erros de negócio | T03, T19 |
| Notificações de pedidos/reservas | PARCIAL | Persistidas, mas UI estática e eventos em falta | T14, T24, T31 |
| Registo/monitorização de erros | AUSENTE | Pino existe; `SENTRY_DSN` não é usado; faltam dependências/telemetria | T15 |
| Backups e recuperação | AUSENTE | Sem script, política ou teste de restauro | T16 |

#### 10. Critérios de conclusão

Todos os critérios são cobertos pelas tarefas indicadas; a verificação final é a T34.

| Critério do MVP | Tarefas |
|---|---|
| Cliente cria conta e gere perfil | T18, T20 |
| Cliente consulta categorias, pesquisa e filtra | T02, T08, T21 |
| Cliente consulta perfis e portefólios aprovados | T06, T21 |
| Cliente solicita reserva directa | T09, T10, T22 |
| Cliente publica pedido, recebe e selecciona proposta | T11, T23 |
| Cliente acompanha, consulta histórico e recebe notificações | T10, T14, T22, T24 |
| Cliente avalia serviço concluído | T10, T22 |
| Profissional regista-se e submete verificação | T05, T26 |
| Administração aprova/rejeita profissionais | T05, T32 |
| Profissional gere perfil, portefólio, serviços, preços, duração, horários e zonas | T06, T07, T27, T28 |
| Profissional recebe pedidos, envia propostas, gere reservas e conclui serviços | T10, T11, T29, T30 |
| Administração gere catálogo, consulta pedidos/reservas e trata denúncias | T13, T33 |
| Registo de método, valor acordado e confirmação de pagamento | T12, T25, T30 |
| Relatórios operacionais básicos | T13, T33 |
| Acessos protegidos por autenticação e permissões | T03, T18 |
| Erros tratados e reservas duplicadas evitadas | T03, T09, T19 |

### 1.5. Funcionalidades fora do MVP

As seguintes superfícies existem no código e devem ser removidas ou desactivadas na T01. Não devem receber tarefas de implementação.

| Superfície | Localização | Acção |
|---|---|---|
| App de estabelecimentos/negócio (`E01`–`E12`) | `apps/mobile/src/features/(business)`, JSON `E*` | Remover ecrãs e referências; manter JSON apenas como referência de design |
| Perfil de estabelecimento `C12` | `features/(client)/c12` | Remover do fluxo (MVP só tem profissional) |
| Chat/mensagens `C24`, `C47`, `C55`–`C57`, `P16` | ecrãs e tab bar | Remover; chat está fora do MVP |
| Favoritos `C27` | ecrã e navegação | Remover |
| Atendimento ao domicílio `C54` e textos de domicílio | ecrãs e cópias | Remover/ajustar para “no estabelecimento” |
| Carteira/levantamentos `P17`, `P18`, `P23` | ecrãs | Remover |
| Dashboard de negócio `P05` | ecrã e tab bar | Remover |
| Comissões/taxas automáticas `A10`, `A15`, `payments/finance` | ecrãs e API | Desactivar; comissão é controlo manual, não módulo do MVP |
| Estabelecimentos na administração `A04` | ecrã | Remover |
| Gateway Multicaixa/`C17`, comprovativo `C39`, `C44` | ecrãs | Remover o fluxo automático; o MVP só regista método/valor/confirmação operacional |
| Ecrãs duplicados/estados sem rota (`C32`, `C34`–`C36`, `C40`, `C42`, `C48`–`C50`, `C53`, `C58`–`C60`) | `features/(client)` | Remover rotas/ecrãs duplicados; preservar apenas componentes de estado reutilizáveis |
| Avaliações do profissional `P19` | ecrã | Remover; não é requisito do MVP |
| Push remoto | `expo-notifications` | Desactivar plugin/dependência não utilizada; MVP exige notificações in-app |
| Organizações/filiais e regras de comissão | schema Prisma | Sem superfície de execução; não criar endpoints nem migrações nesta entrega |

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
- [ ] O pagamento é registado operacionalmente, sem processamento automático.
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

| Pedido | Tarefa |
|---|---|
| Terminar sessão em todos os perfis | T36 |
| Telefone obrigatório no registo com formato de Angola | T37 |
| Partilhar perfil e pedido no WhatsApp | T38 |
| Anexar imagem de referência ao pedido | T39 |
| Localização automática e não repetida a cada login | T40 |
| Mapa com marcação do local do serviço | T41 |
| Recurso de áudio no sistema | T42 |
| Base de dados em Docker | T43 |
| Seed coerente e credenciais documentadas | T44 |
| Privacidade, consentimento e auditoria das melhorias | T45 |
| Validação final das melhorias | T46 |
| Povoar todas as tabelas do MVP com dados relacionados | T48 |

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

#### T48 — Povoar completamente as tabelas do MVP

- **Âmbito:** api/prisma, docs
- **Descrição:** Alargar o seed de desenvolvimento para encher todas as tabelas usadas pelo MVP com dados realistas e ligados por IDs válidos: utilizadores dos três papéis, perfis, sessões, papéis/permissões, geografia, categorias, profissionais aprovados, serviços, extras, portefólio, verificações, zonas, horários/excepções/bloqueios, pedidos com imagens, candidatos, propostas, reservas com itens e histórico, pagamentos, avaliações, notificações, denúncias, links de partilha, ficheiros, auditoria e registos técnicos. Nenhuma tabela do MVP fica vazia; nenhuma FK fica órfã. Manter idempotência e `SEED_DEMO=false` em produção. Actualizar `docs/user-account.md`.
- **Critério de conclusão:** contagem > 0 em cada tabela do MVP após o seed; integridade referencial verificada; executar o seed duas vezes não duplica registos; listas da API devolvem dados; nenhuma conta demo em produção.
- **Dependências:** T43, T44, T45.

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
