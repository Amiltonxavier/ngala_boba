# BUSINESS-RULES — ngala_boba

Regras de negócio efectivamente implementadas, extraídas da auditoria. Referência: `docs/testing/TEST-PLAN.md`.

## Autenticação e autorização

- Autenticação exclusiva por e-mail + OTP (6 dígitos, validade curta, hash no servidor).
- Roles: `customer`, `provider`, `organization_admin`, `admin`.
- Permissões verificadas no backend; o frontend não é fonte de verdade.
- Profissional não aprovado (`isVerified = false`) não aparece em listagens públicas.
- Admin não é rejeitado por engano em `PATCH /providers/:id`.

## Reservas

- Disponibilidade no frontend é indicativa; backend revalida no momento da criação.
- Criação protegida por transacção + lock por profissional (`SELECT ... FOR UPDATE`).
- Idempotência via `Idempotency-Key`.
- Conflito de horário → `BOOKING_SLOT_UNAVAILABLE` (409).
- Profissional ocupado (serviço `in_progress`) → `BOOKING_PROVIDER_BUSY`.
- `completedAt` persistido em `complete()`; `confirmCompletion()` mantém o valor.
- Histórico de estados em `BookingStatusHistory`.
- Reagendamento valida disponibilidade real e funciona para reservas de proposta (sem `serviceId`) usando a duração registada.
- Transições inválidas devolvem 409 com código estável.

## Disponibilidade

- Horários semanais (`Schedule`), excepções por data (`ScheduleException`), bloqueios (`TimeBlock`), reservas activas.
- Slots calculados considerando todos os anteriores.

## Pagamentos

- MVP não processa pagamentos (sem gateway).
- Registo operacional: método (`cash`/`multicaixa_express`), valor acordado, estado (`pending`/`paid`/`failed`).
- Pagamento não confirma a reserva automaticamente.
- Impede duplicados por reserva (409).

## Avaliações

- Apenas reservas `completed` podem ser avaliadas.
- Avaliação associada a `bookingId` único.

## Notificações

- Persistidas em `Notification` com `dedupeKey` opcional.
- Actor não recebe notificação da própria acção.
- Paginação + contagem de não lidas + marcar lida com ownership.

## Partilha

- `ShareLink` opaco, revogável, expirável; expõe apenas campos públicos.

## Ficheiros

- Upload autenticado; MIME validado (JPEG/PNG/WebP); tamanho máximo; chave única.
- Apenas o dono associa a URL ao seu perfil/portefólio/verificação.
