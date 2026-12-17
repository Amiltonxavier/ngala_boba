# TASK.TEST — Plano de execução dos testes E2E e funcionais

**Produto:** Ngala boba
**Referência:** `docs/testing/TEST-PLAN.md`, `docs/testing/TEST-MATRIX.md`, `docs/testing/TEST-DATA.md`, `docs/testing/BUSINESS-RULES.md`
**Âmbito:** Implementação da suite de testes automatizados (unitários, integração, E2E).
**Regra:** Não alterar a lógica da aplicação durante esta fase; apenas adicionar/ajustar testes e infra-estrutura de teste.

---

## Fase 0 — Fundação

### TT01 — Configurar ambiente de teste da API

- **Âmbito:** api
- **Descrição:** Garantir que `TEST_DATABASE_URL` está documentado e funcional. Verificar que `global-setup.ts` aplica migrations + seed. Criar `.env.test.example` com variáveis necessárias. Confirmar que `pnpm --filter api test` corre sem erros na base de teste.
- **Critério de conclusão:**
  - `TEST_DATABASE_URL` documentado em `.env.example`.
  - `pnpm --filter api test` executa com base de teste e passa.
  - Schema `public` é limpo e recriado no setup.
- **Dependências:** nenhuma.

### TT02 — Testes de contrato (packages/contracts)

- **Âmbito:** contracts
- **Descrição:** Criar testes Vitest para validar schemas Zod (registo, OTP, reserva, proposta, disponibilidade, pagamento). Testar campos obrigatórios, formatos (email, telefone Angola, datas, horas), limites e rejeições.
- **Critério de conclusão:**
  - Todos os schemas têm teste positivo e negativo.
  - `pnpm --filter contracts test` passa.
- **Dependências:** TT01.

### TT03 — Testes unitários de utilitários (packages/shared)

- **Âmbito:** shared
- **Descrição:** Testar funções de `pricing`, `slots`, `date-time-utils`, `geo`. Cenários de boundary (valores mínimos/máximos, arredondamentos, fusos horários).
- **Critério de conclusão:**
  - Cobertura funcional dos utilitários críticos.
  - `pnpm --filter shared test` passa.
- **Dependências:** TT01.

### TT04 — Factories e helpers de teste (API)

- **Âmbito:** api/test
- **Descrição:** Criar factories em `test/factories/` para gerar utilizadores (customer/provider/admin), profissionais aprovados, serviços, horários, reservas em estados específicos, pedidos, propostas, pagamentos. Incluir helpers de autenticação (gerar token JWT de teste).
- **Critério de conclusão:**
  - Factories reutilizáveis e documentadas.
  - Testes de integração podem criar dados em estados específicos.
- **Dependências:** TT01.

---

## Fase 1 — API core (P0)

### TT05 — Testes de autenticação

- **Âmbito:** api/test
- **Descrição:** Testar registo, OTP request/verify, sessão, refresh, logout. Cenários positivos e negativos (email inválido/duplicado, OTP inválido/expirado, token inválido, conta inexistente).
- **Critério de conclusão:**
  - Todos os endpoints de auth cobertos.
  - Casos 401/403/409/422 presentes.
- **Dependências:** TT04.

### TT06 — Testes de autorização por perfil e propriedade

- **Âmbito:** api/test
- **Descrição:** Verificar que customer não acede a endpoints de profissional/admin; profissional não acede a dados de outro; admin acede às rotas permitidas. Testar propriedade de recursos (reserva, serviço, portefólio, zonas).
- **Critério de conclusão:**
  - 403 em todos os acessos indevidos.
  - Sem bypass por manipulação de IDs.
- **Dependências:** TT05.

### TT07 — Testes de disponibilidade

- **Âmbito:** api/test
- **Descrição:** Testar criação/edição/remoção de horários, excepções, bloqueios. Validar slots calculados. Cenários: horas inválidas, sobreposição, dia não útil, bloqueio de período, reserva activa.
- **Critério de conclusão:**
  - Slots reflectem horários/excepções/bloqueios/reservas.
  - Erros 4xx com código estável.
- **Dependências:** TT04.

### TT08 — Testes de reserva directa (criação)

- **Âmbito:** api/test
- **Descrição:** Testar `POST /bookings`: criação válida, conflito de horário, idempotência, profissional não aprovado, serviço inactivo, horário fora da janela, dia bloqueado.
- **Critério de conclusão:**
  - Reserva criada em `pending`.
  - Conflito devolve `BOOKING_SLOT_UNAVAILABLE`.
  - Idempotência devolve resultado anterior.
- **Dependências:** TT07.

### TT09 — Testes de concorrência

- **Âmbito:** api/test
- **Descrição:** Testar duas requisições simultâneas para o mesmo horário (apenas uma succeeds). Testar `BOOKING_PROVIDER_BUSY` quando existe serviço `in_progress`. Testar lock por profissional.
- **Critério de conclusão:**
  - Sem duplicação de reservas.
  - Provider busy bloqueia início de segundo serviço.
- **Dependências:** TT08.

---

## Fase 2 — API ciclo de vida (P0/P1)

### TT10 — Testes de ciclo de vida da reserva

- **Âmbito:** api/test
- **Descrição:** Testar confirmar, rejeitar, iniciar, concluir, cancelar, reagendar. Estados inválidos devolvem 4xx (não 500). Confirmar `completedAt` persistido e duração real.
- **Critério de conclusão:**
  - Transições válidas funcionam.
  - Transições inválidas devolvem 4xx com código.
  - `complete` em `pending` devolve 4xx.
- **Dependências:** TT08.

### TT11 — Testes de pedidos e propostas

- **Âmbito:** api/test
- **Descrição:** Testar publicação de pedido, matching (profissional elegível por zona), envio de proposta, listagem, aceitação (cria reserva e fecha restantes), rejeição, expiração.
- **Critério de conclusão:**
  - Pedido aparece no inbox de profissionais elegíveis.
  - Aceitação cria reserva consistente e fecha demais.
  - Proposta expirada/closed não pode ser aceite.
- **Dependências:** TT10.

### TT12 — Testes de pagamentos operacionais

- **Âmbito:** api/test
- **Descrição:** Testar `POST /payments` (criação, duplicado 409), confirmação (`paid`), falha. Pagamento não altera estado da reserva. Ownership (403).
- **Critério de conclusão:**
  - Duplicado devolve 409.
  - Confirmação marca `paid` e notifica.
  - Reserva mantém estado definido pelo profissional.
- **Dependências:** TT10.

### TT13 — Testes de verificação de profissional

- **Âmbito:** api/test
- **Descrição:** Testar submissão (`pending`), segundo pendente (409), aprovação (isVerified=true + notificação), rejeição (motivo + notificação + nova submissão permitida), 403 para não-dono.
- **Critério de conclusão:**
  - Fila admin recebe o processo.
  - Aprovação torna profissional visível.
  - Rejeição permite nova submissão.
- **Dependências:** TT04.

### TT14 — Testes de administração

- **Âmbito:** api/test
- **Descrição:** Testar listagem de users/reservas/pedidos, CRUD de categorias, moderação de serviços, tickets (criar/listar/ler/actualizar), relatório operacional, auditoria. Não-admin recebe 403.
- **Critério de conclusão:**
  - Todas as rotas admin cobertas.
  - 403 para não-admin.
  - Relatório confere com a base.
- **Dependências:** TT10, TT11.

### TT15 — Testes de notificações

- **Âmbito:** api/test
- **Descrição:** Testar listagem paginada, contagem de não lidas, marcar lida (ownership). Validar que cada evento gera exactamente uma notificação para o destinatário esperado e que o actor não recebe a própria.
- **Critério de conclusão:**
  - Eventos cobertos: reserva, pedido, proposta, verificação, pagamento.
  - Paginação e ownership funcionam.
- **Dependências:** TT10, TT11, TT12, TT13.

### TT16 — Testes de avaliações

- **Âmbito:** api/test
- **Descrição:** Testar criação de avaliação apenas em reserva `completed`. Duplicada, estado não completed, ownership.
- **Critério de conclusão:**
  - Avaliação criada e visível no perfil do profissional.
  - Rejeição em estados não completed.
- **Dependências:** TT10.

### TT17 — Testes de partilha e ficheiros

- **Âmbito:** api/test
- **Descrição:** Testar criação/listagem/revogação de ShareLink, acesso público (expirado/revogado). Testar upload de ficheiros (MIME válido/inválido, tamanho, não autenticado).
- **Critério de conclusão:**
  - Upload válido devolve `{ id, url, mimeType, sizeBytes }`.
  - Inválido devolve 4xx.
  - ShareLink expirado/revogado inacessível.
- **Dependências:** TT04.

---

## Fase 3 — Mobile (P1)

### TT18 — Testes de componentes e utils mobile

- **Âmbito:** mobile
- **Descrição:** Testar utils em `src/shared/utils/` (bookings, slots, errors, pagination, proposals, services, etc.) e hooks. Testar componentes de estado (loading, empty, error).
- **Critério de conclusão:**
  - `pnpm --filter mobile test` passa.
  - Cobertura dos fluxos do MVP.
- **Dependências:** nenhuma.

### TT19 — Testes de ecrãs mobile (unitários)

- **Âmbito:** mobile
- **Descrição:** Testar ecrãs MVP com React Testing Library (render, interacções, estados). Priorizar C07, C15, C16, C25, C26, C31, P15, P24, A01.
- **Critério de conclusão:**
  - Ecrãs renderizam sem erros.
  - Estados loading/empty/error cobertos.
- **Dependências:** TT18.

---

## Fase 4 — Integração E2E

### TT20 — Configurar E2E mobile (Maestro)

- **Âmbito:** mobile
- **Descrição:** Avaliar e, se aprovado, instalar Maestro. Criar estrutura `e2e/` com fluxos YAML. Configurar variáveis de ambiente (API URL, credenciais de teste).
- **Critério de conclusão:**
  - Aprovação do utilizador antes de instalar.
  - Estrutura de fluxos criada.
  - Pelo menos um fluxo smoke a correr.
- **Dependências:** TT18.

### TT21 — Fluxo E2E: reserva directa

- **Âmbito:** e2e
- **Descrição:** Automatizar o fluxo completo: login cliente → pesquisa → selecção de serviço → escolha de slot → criação de reserva → confirmação pelo profissional → início → conclusão → avaliação.
- **Critério de conclusão:**
  - Fluxo executa em emulador/dispositivo.
  - Valida estado final persistido.
- **Dependências:** TT20, TT10.

### TT22 — Fluxo E2E: pedido e proposta

- **Âmbito:** e2e
- **Descrição:** Automatizar: publicar pedido → profissional propõe → cliente aceita → reserva criada → conclusão.
- **Critério de conclusão:**
  - Fluxo completo executa.
- **Dependências:** TT20, TT11.

### TT23 — Fluxo E2E: verificação de profissional

- **Âmbito:** e2e
- **Descrição:** Automatizar: registo profissional → submissão de verificação → aprovação admin → visibilidade pública.
- **Critério de conclusão:**
  - Fluxo completo executa.
- **Dependências:** TT20, TT13.

### TT24 — Regressão e relatório de cobertura

- **Âmbito:** global
- **Descrição:** Executar toda a suite, gerar relatório de cobertura, identificar lacunas, corrigir falhas. Documentar resultados.
- **Critério de conclusão:**
  - `pnpm test` passa em todos os packages.
  - Relatório de cobertura gerado.
  - Lacunas documentadas.
- **Dependências:** TT02–TT23.

---

## Regras de execução

- Executar por ordem de ID.
- Uma tarefa só começa quando todas as dependências estiverem concluídas.
- Não modificar lógica da aplicação; apenas testes e infra-estrutura de teste.
- Critérios comprovados com execução real, não apenas ficheiro existente.
