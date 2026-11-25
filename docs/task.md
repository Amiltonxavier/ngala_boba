# TASK — Ordem de execução de tarefas (MVP)

> Baseado em `prd.md`, `ARCHITECTURE.md` e `DATABASE.md`.

## Regras de sequência

- Executar por dependência: fundação → modelo de dados → domínios base → fluxos centrais → administração → mobile → entrega.
- Nenhuma fase avança enquanto as tarefas bloqueantes da fase anterior estiverem por concluir.
- A aplicação mobile (Fase 9) pode correr em paralelo a partir da Fase 2, consumindo os contratos partilhados em `packages/contracts`.
- Prioridade alinhada com as três capacidades do PRD: **Descobrir → Contratar → Gerir**.

---

## Setup e ferramentas (pré-requisitos)

> Executar antes de T01. Versões conforme `ARCHITECTURE.md` §25.1/25.2 e `DATABASE.md` §3 (verificadas em novembro de 2026).

### Ferramentas a instalar

| Ferramenta | Versão | Instalação / nota |
|---|---|---|
| Node.js | 26 LTS | `nvm install 26 && nvm use 26` (ou fnm/asdf); activar Corepack com `corepack enable` |
| pnpm | compatível com Node 26 | `corepack prepare pnpm@latest --activate` — gestor de pacotes do monorepo |
| Turborepo | 2.11 | `pnpm add turbo --save-dev --ignore-workspace-root-check` na raiz; ver `ARCHITECTURE.md` §5.2 |
| Git | — | `git` com `user.name` e `user.email` configurados |
| Docker Engine | 29 | Docker Desktop ou `docker-ce` + `docker-compose-plugin`; utilizador no grupo `docker` |
| PostgreSQL + PostGIS | 19 / 3.7 | Via container em `infra/docker`; `psql` local apenas para inspecção |
| Redis | 8 | Via container em `infra/docker` |
| Expo CLI / EAS CLI | SDK 58 | `pnpm add -g eas-cli`; Expo Go no telemóvel ou Android Studio/Xcode (Fase 9) |
| k6 | — | `sudo apt install k6` — testes de carga (Fase 10) |
| VS Code | — | Extensões: ESLint, Prettier, Prisma, Docker, Expo |

### Ficheiros de configuração (criar em T01)

- `pnpm-workspace.yaml` com `apps/*` e `packages/*`.
- `turbo.json` com tarefas `build`, `lint`, `typecheck`, `test` e `dev` (`cache: false`, `persistent: true`).
- `package.json` raiz com scripts delegando em `turbo run` (`dev`, `build`, `lint`, `typecheck`, `test`), mais `db:migrate` e `db:seed`.
- `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `.editorconfig` partilhados.
- `.gitignore` com `node_modules`, `dist`, `.env`, cobertura e `.expo`.
- `.env.example` na raiz, em `apps/api` e em `apps/mobile`, sem segredos reais.
- `infra/docker/docker-compose.yml` com API, PostgreSQL + PostGIS, Redis e Nginx.
- `.github/workflows/ci.yml` com lint, typecheck, testes e build (T05).

### Variáveis de ambiente (`.env.example`)

| Variável | Exemplo local | Utilização |
|---|---|---|
| `DATABASE_URL` | `postgresql://kubika:kubika@localhost:5432/kubika?schema=public` | Prisma / migrations |
| `REDIS_URL` | `redis://localhost:6379` | Cache, rate limit e filas |
| `PORT` | `3000` | API |
| `JWT_SECRET` | (gerar localmente) | Sessões |
| `OTP_TTL_MINUTES` | `10` | Validade do código OTP |
| `SMTP_*` / `ETHEREAL_*` | Ethereal Email | Envio de OTP em desenvolvimento/teste |
| `SENTRY_DSN` | (vazio em dev) | Captura de erros |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://localhost:4318` | Tracing |
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000/api/v1` | App mobile |

### Arranque local

1. `pnpm install`
2. `cp .env.example .env` e preencher os valores locais.
3. `docker compose -f infra/docker/docker-compose.yml up -d --build` — API, PostgreSQL + PostGIS e Redis em Docker.
4. `docker compose -f infra/docker/docker-compose.yml exec api pnpm prisma generate && docker compose -f infra/docker/docker-compose.yml exec api pnpm prisma migrate deploy && docker compose -f infra/docker/docker-compose.yml exec api pnpm db:seed`
5. API em `http://localhost:3000`, Swagger em `/docs` (porta publicada pelo compose).
6. `pnpm --filter mobile start` — abrir no Expo Go.

### Verificação local (antes de cada fase)

`pnpm lint && pnpm typecheck && pnpm test` (scripts de raiz executados via Turborepo)

---

## Fase 0 — Fundação e infraestrutura (bloqueante)

| ID | Tarefa | Âmbito |
|---|---|---|
| T00 | Preparar ambiente local | Instalar ferramentas, criar `.env` e validar arranque conforme secção Setup (bloqueante para T01) |
| T01 | Criar a estrutura do monorepo | `apps/api`, `packages/{contracts,shared,config}`, `turbo.json`, `infra/{docker,nginx,scripts}`, `docs/` (secção 5.2 da arquitectura) |
| T02 | Ambientes e contentores | Docker (API, PostgreSQL + PostGIS, Redis), Nginx, scripts de arranque |
| T03 | Bootstrap da API | NestJS, `main.ts`, `config/`, `common/`, Swagger, validação com Zod |
| T04 | Observabilidade e erros | Pino, OpenTelemetry, Sentry, logs estruturados e tracing |
| T05 | CI/CD | GitHub Actions: lint, typecheck, testes, build e publicação |
| T06 | Base de dados | Prisma 7, `schema.prisma`, migrations iniciais, extensão PostGIS, seeders de geografia e categorias |

## Fase 1 — Identidade e perfis

| ID | Tarefa | Âmbito |
|---|---|---|
| T07 | Autenticação | Registo e login por e-mail + OTP, sessões, NestJS + Passport (PRD 3.1) |
| T08 | Utilizadores | Perfis de cliente e profissional, dados pessoais e profissionais |
| T09 | Profissionais | Perfil, portefólio, localizações, áreas de serviço e submissão de documentação |
| T10 | Estabelecimentos | Registo, filiais, membros e horários (PRD 2.3) |
| T11 | Papéis e permissões | `roles`, `permissions` e isolamento entre organizações |

## Fase 2 — Geografia e catálogo (Descobrir)

| ID | Tarefa | Âmbito |
|---|---|---|
| T12 | Geografia | Países, regiões, municípios, localidades e `locations` com PostGIS |
| T13 | Catálogo | Categorias/subcategorias, serviços, variantes, custos adicionais, preço, duração, modalidades e activação (PRD 3.3) |
| T14 | Pesquisa e filtros | Listagem, pesquisa por nome/serviço, filtros por categoria, localização e modalidade, proximidade (PRD 3.2) |
| T15 | Perfis públicos | Visualização de perfil, portefólio, preços, duração, avaliações e selo de verificado |

## Fase 3 — Disponibilidade e reservas (Contratar)

| ID | Tarefa | Âmbito |
|---|---|---|
| T16 | Disponibilidade | `schedules`, excepções e blocos de tempo |
| T17 | Reservas directas | Consulta de disponibilidade, selecção, resumo/preço, confirmação, estados, cancelamento, reagendamento e histórico (PRD 3.4) |
| T18 | Consistência | Prevenção de reservas duplicadas, idempotência, transacções e Transactional Outbox (arquitectura, secções 9 e 10) |

## Fase 4 — Pedidos sob demanda e propostas

| ID | Tarefa | Âmbito |
|---|---|---|
| T19 | Pedidos | Criação com descrição, categoria, modalidade, localização e data (PRD 3.5) |
| T20 | Matching | Distribuição a profissionais elegíveis por categoria, localização, disponibilidade e reputação — sem IA |
| T21 | Propostas | Recepção, comparação, selecção e conversão da proposta em contratação |

## Fase 5 — Pagamentos e comissões (Não não parte para o MVP)

| ID | Tarefa | Âmbito |
|---|---|---|
| T22 | Pagamentos | Registo do método e do estado; dinheiro e meios digitais disponíveis na operação (PRD 3.7) |
| T23 | Comissões | Cálculo da comissão da plataforma e histórico financeiro do profissional |

## Fase 6 — Avaliações e reputação (Gerir)

| ID | Tarefa | Âmbito |
|---|---|---|
| T24 | Avaliações | Classificação por estrelas, comentários, apenas reservas verificadas e exposição nos perfis (PRD 3.8) |

## Fase 7 — Notificações (sem chat)

| ID | Tarefa | Âmbito |
|---|---|---|
| T25 | Notificações | Avisos de reservas e propostas e actualizações relevantes (PRD 3.6) |
| T26 | Push notifications | Integração com Expo Notifications na aplicação mobile |

> **Fora do MVP:** o módulo `messaging` (chat entre cliente e profissional). Não deve ser implementado nesta fase nem bloquear a entrega; fica para uma versão posterior.

## Fase 8 — Administração (Não faz parte para o MVP)

| ID | Tarefa | Âmbito |
|---|---|---|
| T27 | Administração | Dashboard, gestão de utilizadores, profissionais e estabelecimentos, validação de perfis, categorias/serviços, reservas, denúncias e indicadores (PRD 3.9) |

## Fase 9 — Desenvolvimento da Aplicação Mobile

| ID  | Tarefa                          | Âmbito                                                                                                                          |
| --- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| T28 | Configuração do projecto mobile | Configurar React Native, Expo SDK 58, Expo Router, TypeScript e NativeWind.                                                     |
| T29 | Implementação dos fundamentos   | Integrar TanStack Query, Zustand, React Hook Form, Zod, contratos partilhados de `packages/contracts` e Expo SecureStore.       |
| T30 | Implementação dos ecrãs do MVP  | Implementar os ecrãs de autenticação OTP, descoberta, perfil, serviços, reservas, pedidos/propostas, avaliações e notificações. |

### Instruções para T30 — Implementação das interfaces

Antes de implementar os ecrãs, acede ao **FigCraft**, através do projecto `ngala_boba`, e consulta o projecto `MVP`, onde já estão desenhadas todas as interfaces mobile.

**Regras obrigatórias:**

1. Utiliza o FigCraft exclusivamente para consultar os layouts existentes. Não alteres, cries ou elimines qualquer elemento no FigCraft.
2. Reproduz as interfaces existentes no projecto mobile, utilizando componentes `.tsx` com React Native.
3. Respeita fielmente os layouts, espaçamentos, cores, tipografia, componentes, navegação e estrutura visual definidos no FigCraft.
4. Cria uma pasta dedicada para agrupar e organizar todos os ecrãs do MVP, respeitando a arquitectura existente do projecto.
5. Utiliza componentes reutilizáveis sempre que necessário, evitando duplicação de código.
6. Não inventes, redesenhes ou substituas interfaces. Todas as implementações devem ter como referência os layouts existentes no FigCraft.

**Objectivo:** transpor integralmente os ecrãs (MVP) já desenhados no FigCraft para o projecto React Native, mantendo a fidelidade visual e uma estrutura de código organizada e reutilizável.&#x20; 

**Nota:** Não montar as telas em JSON as telas devem ser montadas em .tsx, com reaproveitamento de components


## Fase 10 — Qualidade e entrega

| ID | Tarefa | Âmbito |
|---|---|---|
| T31 | Testes | Jest + Supertest (unitários, integração e feature), validação de contratos |
| T32 | Desempenho | Testes de carga (k6), índices e optimização de queries |
| T33 | Operação | Alertas, dashboards, Sentry, backups e recuperação |
| T34 | Lançamento | Verificar os critérios de sucesso do MVP (PRD 3.10) e lançar em Luanda |

---

## Estado de execução (20 de Novembro de 2026)

> Legenda: ✅ concluído e verificado · ⚠️ parcial / limitação local · ⏳ ficheiros entregues, runtime não validado · ⛔ não executado neste ambiente.
> A evidência de verificação está em `IMPLEMENTATION-LEDGER.md`.

| Fase | Tarefas | Estado | Nota |
|---|---|---|---|
| 0 — Fundação | T00, T01, T03, T04, T06 | ⚠️ | Node 26.13.1 alinhado no repo/CI/Docker; migrations ainda sem execução real PostgreSQL + PostGIS. |
| 0 — Contentores e CI | T02, T05 | ⚠️ | Compose e CI configurados; PostGIS gate aguarda run CI porque este ambiente não tem daemon acessível. |
| 1 — Identidade | T07–T11 | ⚠️ | Há OTP, perfis e papéis; faltam exercícios integrados de rate limit, SMTP, refresh/revogação e autorização por conta. |
| 2 — Geografia e catálogo | T12–T15 | ⚠️ | Haversine e catálogo existem; persistência real/PostGIS e fluxo profissional ainda sem gate integrado. |
| 3 — Disponibilidade e reservas | T16–T18 | ⚠️ | Idempotência e API estão implementadas; mobile integrado nesta etapa, mas conflito/retry/auth ainda aguardam E2E PostgreSQL. |
| 4 — Pedidos e propostas | T19–T21 | ⚠️ | Matching/API existem; fluxo cliente-profissional ainda sem teste integrado de persistência e autorização. |
| 5 — Pagamentos e comissões | T22–T23 | ⛔ | Fora do MVP; controllers/rotas não são registados e o seed não cria regras novas. |
| 6 — Avaliações | T24 | ⚠️ | API exige reserva concluída; falta executar o fluxo integrado cliente-profissional. |
| 7 — Notificações | T25 ✅ · T26 ⚠️ | ⚠️ | Avisos de reservas/propostas OK; mobile apenas notificações locais — a API não regista tokens de dispositivo. |
| 8 — Administração | T27 | ⚠️ | Rotas e API guardadas por `admin`; faltam testes integrados de operações e auditoria. |
| 9 — Aplicação mobile | T28–T30 | ⚠️ | Allowlist e ligações API ajustadas; export web, runtime nativo e E2E ainda devem ser executados nesta etapa. |
| 10 — Qualidade e entrega | T31 ✅ · T32 ⛔ · T33 ⚠️ · T34 ⛔ | ⚠️ | Vitest + smoke HTTP passam; k6 e lançamento não executados; Sentry/OTel só configurados. |

Fora do MVP por decisão documentada: chat/messaging (T26 parcial apenas em notificações locais), push remoto, testes de carga e deploy. Nada foi cometido — o trabalho permanece na árvore de trabalho.

## Pós-MVP (fora desta ordem)

- Chat/messaging entre cliente e profissional.
- Recomendações e matching por IA, assistentes e previsão de procura.
- Expansão geográfica, múltiplas moedas e funcionalidades financeiras avançadas.
- Funcionalidades sociais, gestão empresarial avançada, logística e marketplace de produtos.
