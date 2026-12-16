# Documentação da Interface — Ngala boba

## Módulos e ecrãs

### Cliente (C)
- [C01 — Bem-vindo](C01.md)
- [C02 — Criar conta / entrada](C02.md)
- [C03 — Iniciar sessão](C03.md)
- [C04 — Registo](C04.md)
- [C05 — Verificar e-mail](C05.md)
- [C06 — Localização](C06.md)
- [C07 — Início](C07.md)
- [C08 — Pesquisa](C08.md)
- [C09 — Filtros](C09.md)
- [C10 — Resultados](C10.md)
- [C11 — Perfil público](C11.md)
- [C13 — Avaliações](C13.md)
- [C14 — Detalhe do serviço](C14.md)
- [C15 — Escolher data/hora](C15.md)
- [C16 — Resumo da reserva](C16.md)
- [C18 — Detalhe da reserva](C18.md)
- [C19 — Publicar pedido](C19.md)
- [C20 — Detalhe do pedido](C20.md)
- [C21 — Propostas recebidas](C21.md)
- [C22 — Pedidos](C22.md)
- [C23 — Proposta](C23.md)
- [C25 — Reservas (lista)](C25.md)
- [C26 — Detalhe da reserva (cliente)](C26.md)
- [C28 — Notificações (cliente)](C28.md)
- [C29 — Perfil (cliente)](C29.md)
- [C30 — Definições / sessão](C30.md)
- [C31 — Avaliar](C31.md)
- [C33 — Filtros avançados](C33.md)
- [C37 — Cancelar reserva](C37.md)
- [C38 — Reagendar](C38.md)
- [C41 — Editar perfil](C41.md)
- [C43 — Aceitar proposta](C43.md)
- [C44 — Contratação criada](C44.md)
- [C45 — Pagamento](C45.md)
- [C46 — Reserva criada (proposta)](C46.md)
- [C51 — Reagendar (proposta)](C51.md)
- [C52 — Histórico](C52.md)
- [CLIENT_FEEDBACK — Confirmação](CLIENT_FEEDBACK.md)
- [CLIENT_C29_LOCATION — Localização do perfil](CLIENT_C29_LOCATION.md)

### Profissional (P)
- [P01](P01.md) · [P02](P02.md) · [P03](P03.md) · [P04](P04.md)
- [P06 — Início](P06.md) · [P07 — Adicionar serviço](P07.md) · [P08](P08.md) · [P09](P09.md)
- [P10 — Pedidos](P10.md) · [P11](P11.md) · [P12](P12.md) · [P13](P13.md) · [P14 — Agenda](P14.md) · [P15](P15.md)
- [P20 — Perfil](P20.md) · [P21](P21.md) · [P22](P22.md) · [P24 — Histórico](P24.md)
- [PROFESSIONAL_NOTIFICATIONS — Notificações](PROFESSIONAL_NOTIFICATIONS.md)
- [PROFESSIONAL_TRAVEL_CONFIG — Configurar deslocação](PROFESSIONAL_TRAVEL_CONFIG.md)

### Administração (A)
- [A01 — Resumo](A01.md) · [A02 — Gestão](A02.md) · [A03](A03.md) · [A05](A05.md) · [A06 — Verificações](A06.md)
- [A07](A07.md) · [A08](A08.md) · [A09](A09.md) · [A11 — Relatórios](A11.md) · [A12](A12.md) · [A13](A13.md) · [A14](A14.md) · [A16](A16.md)
- [ADMIN_BOOKING — Detalhe da reserva](ADMIN_BOOKING.md)
- [ADMIN_REQUEST — Detalhe do pedido](ADMIN_REQUEST.md)

### Autenticação
- [AUTH_SIGNIN — Iniciar sessão](AUTH_SIGNIN.md)
- [AUTH_VERIFY_EMAIL — Verificar e-mail](AUTH_VERIFY_EMAIL.md)
- [AUTH_REGISTRATION — Criar conta](AUTH_REGISTRATION.md)

## Mapa de navegação (resumo)

- Entrada: C01 (boas-vindas) → C02 (criar conta) / C03 (iniciar sessão) → C04 (registo) → C05 (verificar e-mail) → C07 (início) ou P02 (onboarding profissional).
- Cliente: C07 → C08 (pesquisa) → C09/C10 (filtros/resultados) → C11 (perfil público) → C14 (serviço) → C15 (data/hora) → C16 (resumo) → C44/C46 (confirmação) → C26 (detalhe) → C31 (avaliar).
- Pedidos: C19 (publicar) → C22 (lista) → C20/C21 (detalhe/propostas) → C43 (aceitar) → C46.
- Notificações: C28 (cliente), PROFESSIONAL_NOTIFICATIONS (profissional).
- Perfil: C29 → C41 (editar), CLIENT_C29_LOCATION.
- Profissional: P01–P04 (onboarding) → P06 (início) → P07 (serviço), P10 (pedidos), P14 (agenda), P20 (perfil), P24 (histórico), PROFESSIONAL_TRAVEL_CONFIG.
- Administração: A01 (resumo) → A06 (verificações), A02 (gestão), A11 (relatórios); detalhes em ADMIN_BOOKING/ADMIN_REQUEST.

## Componentes partilhados

Definidos em `apps/mobile/src/shared/components/design.tsx`:

- DesignScreen, AppBar, Page, Title, SectionTitle, Body, Caption, Eyebrow
- DesignField, PrimaryButton, SecondaryButton, GhostButton
- Banner, Card, RowLink, PersonRow, Stat, Segmented, CategoryCard, Chip, SuccessMark, Avatar, TabBar, Icon

Propriedades visuais: ver ficheiro de origem. Cores/tokens globais em `apps/mobile/src/theme/tokens.ts`.

## Paleta de cores global (HEX)

- ink #182D29
- primary #255C4D (primary-dark #246247, primary-light #EAF1EB)
- canvas #FAF9F6
- surface #FFFFFF
- muted #63716C
- line #E2E6E0
- soft #EAF1EB
- lime #DDEAB0
- warm #F5E5D5
- error #AF3535
- success #246247

## Tipografia global

- Família: DM Sans (Regular/Medium/Semi Bold/Bold).
- Escala: 11, 13, 15, 17, 20, 24, 28 px.
- Espaçamentos: 4, 8, 16, 24, 32, 48 px.
- Grid: 390px, margens 24px.
- Raios: input 12, botão 14, imagem 18, card 24, ecrã 28 px.
- Alvos de toque: mínimo 44px, botões 52–54px.


## Snapshots

- Imagens de referência a capturar em `docs/snapshots/<CODIGO>.png` (ex.: `docs/snapshots/C29.png`).
- Enquanto não capturadas, os documentos usam wireframe textual.
