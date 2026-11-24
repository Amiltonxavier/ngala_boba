# Ngala boba — MVP no Figma: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (execução nativa, escolhida pelo utilizador: "executa as tarefas sequencialmente"). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Construir no Figma um ficheiro novo com identidade, design system, 39 ecrãs do MVP e 5 fluxos navegáveis, validado contra os tokens da app.

**Architecture:** Construção nativa via Figma MCP `use_figma` (variáveis, estilos, componentes e Auto Layout). Os tokens vivem primeiro em `docs/design-tokens.json`, validados por um script Node; o Figma replica-os como variables com os mesmos nomes.

**Tech stack:** Figma Plugin API (via MCP `use_figma`), Node 24 + `node:test`, Markdown.

**Spec:** `docs/superpowers/specs/2026-11-23-ngala-boba-mvp-figma-design.md`

## Global Constraints

- Paleta: `ink #1F1B18`, `primary #B8472B`, `primaryDark #8E3520`, `primaryLight #F6E7E1`, `gold #E9A23B`, `canvas #FBF7F3`, `surface #FFFFFF`, `muted #6B625A`, `line #E7DED6`, `success #2E7D5B`, `danger #C0392B`.
- Tipografia: Inter. Escala 12/13/14/15/16/18/20/25/28. Raio de cartão 20, controlo 16, sheet 24.
- Mobile 390×844 (margem 24); admin 1440×900 (sidebar 256).
- Sem emojis na UI; sem gradientes; sem estados do PD que a API não produz.
- Nomes de ecrãs: `C — 01 Onboarding`, `P — 01 Onboarding`, `E — 01 ...`, `A — 01 ...`.
- Antes de `use_figma`/`create_new_file`, carregar as skills MCP `figma-use` / `figma-create-new-file`.
- Não expor credenciais; não commitar.

## Review Focus

- Contraste do texto `muted` sobre `canvas` e sobre `surface` (pode falhar AA).
- Texto branco sobre `primary` e sobre `primaryDark` (botões e badges).
- Ecras de ecrãs longos (perfil, admin tabelas) — overflow/corte de conteúdo.
- Navegação do protótipo: ligações entre passos da reserva e entre tabs.
- Consistência de nomes de variáveis entre `design-tokens.json` e o Figma.

---

### Task 1: Tokens + validador (TDD)

**Files:**
- Create: `docs/design-tokens.json`
- Create: `scripts/check-design-tokens.mjs`
- Test: inline `node --test` no próprio script.

**Interfaces:**
- Produces: `checkContrast(hexA, hexB) -> number`; `tokens.colors`, `tokens.radius`; comando `node scripts/check-design-tokens.mjs` com exit 0/1.

- [ ] **Step 1: Escrever o teste que falha** — `scripts/check-design-tokens.mjs` começa por `import test from "node:test"` com casos: `checkContrast("#1F1B18","#FBF7F3") >= 4.5`; `checkContrast("#FFFFFF","#B8472B") >= 4.5`; `checkContrast("#6B625A","#FBF7F3") >= 4.5`; e "todas as chaves obrigatórias existem".
- [ ] **Step 2: Correr e ver falhar** — `node --test scripts/check-design-tokens.mjs` → FAIL (checkContrast indefinido).
- [ ] **Step 3: Implementar** — `checkContrast(a,b)` converte sRGB→luminância relativa (WCAG 2.2) e devolve `(L1+0.05)/(L2+0.05)`; ler `docs/design-tokens.json`; validar chaves `ink, primary, primaryDark, primaryLight, gold, canvas, surface, muted, line, success, danger, radius.card`; pares obrigatórios: ink/canvas, ink/surface, muted/canvas, muted/surface, white/primary, white/primaryDark; imprimir tabela e `process.exitCode=1` se algum par < 4.5 (corpo) — e < 3.0 para texto ≥ 24px.
- [ ] **Step 4: Correr e ver passar** — `node --test scripts/check-design-tokens.mjs` → PASS.
- [ ] **Step 5: Commit** — `git add docs/design-tokens.json scripts/check-design-tokens.mjs && git commit -m "feat: add design tokens and contrast validator"` (só se o utilizador autorizar commits; caso contrário, deixar na árvore).

### Task 2: Ficheiro Figma + páginas

**Files:** Figma (novo ficheiro), nenhum ficheiro local.

**Interfaces:**
- Consumes: nada.
- Produces: `fileKey`, `sessionId`, node ids das 10 páginas.

- [ ] **Step 1:** Carregar skill `figma-create-new-file` (MCP resource) e chamar `create_new_file` com nome "Ngala boba — MVP".
- [ ] **Step 2:** `create_session({fileKey, task})` e guardar o `sessionId`.
- [ ] **Step 3:** `use_figma` para criar/renomear as páginas: Brand Identity, Foundations, Design Tokens, Components, Patterns, Client App, Professional App, Establishment App, Admin Dashboard, Prototypes.
- [ ] **Step 4:** `get_metadata` na raiz → confirmar 10 páginas e nomes exactos.

### Task 3: Brand Identity

**Files:** Figma página `Brand Identity`.

**Interfaces:**
- Consumes: `fileKey`, `sessionId`.
- Produces: componentes `Brand/Logo`, `Brand/Symbol`, `Brand/Wordmark`; frame de regras de marca.

- [ ] **Step 1:** `use_figma` cria símbolo (pino arredondado com "N" negativo + ponto dourado), wordmark "ngala boba" Inter 700, versões principal/mono/negativa, ícone de app 1024×1024 fundo `primary`.
- [ ] **Step 2:** Criar frame "Marca — regras" com usos correctos/incorrectos.
- [ ] **Step 3:** `get_screenshot` do frame → inspeccionar visualmente.

### Task 4: Foundations + Design Tokens

**Files:** Figma páginas `Foundations`, `Design Tokens`.

**Interfaces:**
- Produces: variáveis `color/ink`, `color/primary`, ... `radius/card`; estilos de texto `Text/Display`, `Text/Title`, `Text/Body`, `Text/Label`, `Text/Caption`.

- [ ] **Step 1:** `use_figma` cria coleção de variáveis "Ngala boba" (modo Light) com todas as cores e `radius/card=20`.
- [ ] **Step 2:** Cria estilos de texto Inter (12–28) e grelha de espaçamento 4/8/12/16/24/32.
- [ ] **Step 3:** Desenhar amostras em `Foundations` (paleta, escala tipográfica, elevação, grelha mobile e admin).
- [ ] **Step 4:** `get_variable_defs` numa amostra → confirmar que os valores usam variáveis.

### Task 5: Components

**Files:** Figma página `Components`.

**Interfaces:**
- Produces: component sets `Button` (variant: primary/outline/ghost; state: default/disabled/loading), `Field`, `Card`, `Badge` (neutral/success/warning/danger), `Tabs`, `BottomNav`, `Rating`, `EmptyState`, `ErrorState`, `Loading`.

- [ ] **Step 1:** Construir cada componente com Auto Layout e propriedades de componente; combinar variantes com `combineAsVariants`.
- [ ] **Step 2:** Aplicar variáveis de cor e estilos de texto (sem hex solto).
- [ ] **Step 3:** `get_metadata` da página → confirmar component sets e variantes.

### Task 6: Patterns

**Files:** Figma página `Patterns`.

**Interfaces:**
- Produces: `Pattern/Header`, `Pattern/Screen`, `Pattern/PriceSummary`, `Pattern/State/Empty`, `Pattern/State/Error`, `Pattern/State/Loading`, `Pattern/State/Success`.

- [ ] **Step 1:** Criar os patterns reutilizando componentes da Task 5.
- [ ] **Step 2:** Documentar estados de reserva/pagamento (6 + 4) como chips.

### Task 7: Client App (18 ecrãs)

**Files:** Figma página `Client App`.

**Interfaces:**
- Consumes: Components + Patterns.
- Produces: frames `C — 01` … `C — 18` em 390×844.

- [ ] **Step 1:** Onboarding, Registo, OTP.
- [ ] **Step 2:** Home/descoberta, Pesquisa+filtros, Categorias, Resultados.
- [ ] **Step 3:** Perfil do profissional, Perfil do estabelecimento, Detalhe do serviço.
- [ ] **Step 4:** Data/horário, Resumo, Confirmação.
- [ ] **Step 5:** Reservas, Detalhe da reserva, Novo pedido, Pedido+propostas, Notificações, Perfil.
- [ ] **Step 6:** `get_metadata` → 18 frames com nomes correctos.

### Task 8: Professional App (10 ecrãs)

**Files:** Figma página `Professional App`.

- [ ] **Step 1:** Onboarding, Perfil, Documentos.
- [ ] **Step 2:** Serviços (lista), Criar/editar serviço, Disponibilidade.
- [ ] **Step 3:** Pedidos recebidos, Enviar proposta, Reservas, Rendimentos.
- [ ] **Step 4:** Bottom nav própria (Painel · Pedidos · Agenda · Rendimentos · Perfil) em cada ecrã.
- [ ] **Step 5:** `get_metadata` → 10 frames.

### Task 9: Establishment App (3 ecrãs)

**Files:** Figma página `Establishment App`.

- [ ] **Step 1:** Gestão de profissionais associados, Catálogo e agenda, Perfil próprio (equipa).
- [ ] **Step 2:** `get_metadata` → 3 frames.

### Task 10: Admin Dashboard (7 ecrãs)

**Files:** Figma página `Admin Dashboard`.

- [ ] **Step 1:** Login OTP (1440×900 centrado), shell com sidebar 256.
- [ ] **Step 2:** Visão geral, Utilizadores, Profissionais, Catálogo, Reservas, Denúncias.
- [ ] **Step 3:** `get_metadata` → 7 frames.

### Task 11: Protótipos

**Files:** Figma página `Prototypes`.

- [ ] **Step 1:** Duplicar os frames-chave dos 5 fluxos e ligar com `interactions` (ON_CLICK → NAVIGATE).
- [ ] **Step 2:** Fluxos: descoberta→reserva; gestão de reserva/avaliação; pedido→proposta; profissional; admin.
- [ ] **Step 3:** `get_screenshot` de cada ponto de entrada.

### Task 12: Verificação + memórias

**Files:**
- Modify: `docs/memorias.md`
- Create: `docs/figma-verification.md` (evidência)

- [ ] **Step 1:** Correr `node scripts/check-design-tokens.mjs` → PASS (guardar output).
- [ ] **Step 2:** `get_metadata` por página → contagens 18/10/7/3/7 e nomes; `get_variable_defs` → variáveis aplicadas; `get_screenshot` de 6 ecrãs-chave.
- [ ] **Step 3:** Escrever `docs/figma-verification.md` com tabela comando→resultado.
- [ ] **Step 4:** Preencher `docs/memorias.md` com: telas concluídas, ficheiros alterados, testes, pendências, ponto exacto e próximo passo.
- [ ] **Step 5:** Relatar ao utilizador com evidências; não declarar concluído o que não passou.
