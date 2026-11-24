# Design — Telas do MVP da Ngala boba no Figma

**Data:** 2026-11-23
**Estado:** Proposta para aprovação
**Fonte de verdade:** `docs/prd.md`, `docs/PD.md`, `docs/task.md`, `docs/conventions.md`, `docs/figma-prompt.md`, app implementada em `apps/`.

## 1. Intenção e porquê

Produzir no Figma a referência visual completa do MVP da Ngala boba — identidade,
design system e ecrãs dos quatro perfis — para servir de fonte de verdade à
implementação React (admin) e Expo/React Native (cliente e profissional) que já
existe no repositório.

O MVP valida três capacidades (PRD §3.10): **Descobrir → Contratar → Gerir**.
O Figma deve mostrar esses fluxos de ponta a ponta, com estados reais
(carregamento, vazio, erro, sucesso), e não apenas ecrãs "felizes".

## 2. Objectivos

- Identidade visual aplicada: logótipo, cor, tipografia, regras de marca.
- Design system nativo Figma: variáveis (tokens), estilos, componentes com
  variantes e Auto Layout, reaproveitáveis nos ecrãs.
- Ecrãs do MVP alinhados 1:1 com as rotas implementadas em `apps/mobile/app` e
  com as páginas de `apps/admin`.
- Protótipo navegável dos fluxos principais (cliente: onboarding→reserva;
  profissional: pedido→proposta; admin: login→gestão).
- Consistência visual e conformidade WCAG 2.2 AA (contraste, foco, alvos ≥44px).

## 3. Não-objectivos / anti-objectivos

- Não desenhar as telas de `figma-prompt.md` fora do MVP (favoritos, chat,
  pesquisa por imagem, pacotes, fidelização, eventos, etc.).
- Não desenhar telas que o PRD coloca fora do MVP (`task.md` pós-MVP).
- Não implementar código de produto neste trabalho.
- Não alterar a API, contratos ou base de dados.
- Anti-objectivo: ecrãs bonitos mas sem design system por trás (não se aceita
  "cópia de frames" sem componentes/variáveis).

## 4. Restrições

- Figma MCP autenticado na Team "Hamilton Xavier's Team" (plano starter).
- Não existe ficheiro Figma referenciado nos docs → **decisão do utilizador:
  criar um ficheiro novo** "Ngala boba — MVP" na Team existente.
- **Decisão do utilizador: âmbito = MVP completo do PRD** (cliente, profissional,
  estabelecimento e admin), mesmo que o código só tenha hoje a experiência de
  cliente. O Figma é especificação do próximo passo, não apenas espelho do código.
- A imagem `original-*.webp` é uma **referência de UI** (escura, azul eléctrico),
  não um logótipo. Serve apenas de referência de qualidade/composição; **não**
  define a paleta.
- A app já implementada fixa os tokens visuais em
  `apps/mobile/tailwind.config.js` (e `apps/admin/tailwind.config.js`). Esses
  tokens são a fonte de verdade e o Figma deve replicá-los (ver §6).
- Idioma da UI: português de Angola; moeda Kz; mercado Luanda.
- Dados de exemplo realistas (nomes e serviços angolanos), sem dados pessoais reais.

## 5. Abordagens consideradas

| Abordagem | O que é | Trade-off | Decisão |
|---|---|---|---|
| **A. Construção nativa via `use_figma`** | Variáveis, estilos, componentes e Auto Layout criados por API no ficheiro | Editável, mantém design system vivo; construção mais lenta | **Escolhida** |
| B. `html_to_figma` por ecrã | HTML→camadas para cada ecrã | Controlo pixel-perfect, mas gera frames "mortos", sem variantes nem tokens | Rejeitada |
| C. Stitch (design system + ecrãs) | Geração externa e upload | Rápido, mas fora do Figma nativo e menos controlo de marca | Rejeitada |

Motivo: o objectivo é um design system reutilizável, não imagens de ecrãs.

## 6. Decisões de design (propostas, corrigíveis)

- **Tema:** claro (canvas `#FBF7F3`), superfícies brancas, texto tinta `#1F1B18`,
  texto secundário `#6B625A`, linhas `#E7DED6`. É o tema já usado pela app; o
  Figma não introduz um tema escuro.
- **Primário:** terracota `#B8472B` (hover `#8E3520`, ténue `#F6E7E1`).
  **Acento:** dourado `#E9A23B`. **Semânticas:** sucesso `#2E7D5B`,
  perigo `#C0392B`.
- **Tipografia:** *Inter* em toda a UI. Escala 12/13/14/15/16/18/20/25/28 px
  (corresponde às classes já usadas nos ecrãs). Display usa a mesma família com
  peso 700.
- **Forma:** raio de cartão `20px` (`rounded-card`), controlos `16px`, sheets
  `24px`; sombras suaves em 3 níveis; grelha mobile de 4 colunas, gutter 16,
  margem horizontal 24 (`px-6`).
- **Marca:** símbolo = pino de localização arredondado com "N" em negativo e um
  ponto dourado ("estou aqui"); wordmark "ngala boba" em minúsculas, Inter 700.
  Versões: principal, monocromática, negativa, ícone de app (fundo `#B8472B`).
- **Imagens:** gerar 4–6 imagens realistas (hero, portefólio, avatares) via
  `generate_image`; restantes avatares por iniciais para não inflacionar o ficheiro.
- **Admin:** sidebar branca fixa de 256 px com marca e navegação (Visão geral,
  Utilizadores, Profissionais, Categorias e serviços, Reservas, Denúncias),
  conteúdo sobre canvas, cartões brancos com borda `line` e raio 12.
- **Conteúdo:** a copy dos ecrãs reutiliza os textos reais da app (ex.: "Descobre",
  "Profissionais de confiança perto de ti.", "Reserva · passo 1 de 3",
  "Dinheiro no local", "Multicaixa Express", "Publicar pedido").
- **Nota:** se se pretender migrar a app para o tema escuro/azul da referência,
  isso é um trabalho separado que altera `tailwind.config.js` e não este design.


## 7. Estrutura do ficheiro Figma (páginas)

1. `Brand Identity`
2. `Foundations`
3. `Design Tokens`
4. `Components`
5. `Patterns`
6. `Client App`
7. `Professional App`
8. `Establishment App`
9. `Admin Dashboard`
10. `Prototypes`

## 8. Inventário de ecrãs (âmbito: MVP completo do PRD)

> Nota de âmbito: a app implementada cobre a experiência de cliente e o admin.
> Os ecrãs de profissional e estabelecimento são **especificação do próximo
> passo** (PRD §3.2–3.4, §15.3) e não têm ainda rota no código. Isto é
> intencional, por decisão do utilizador.

### Cliente — mobile 390×844 (18)
1. Onboarding — proposta de valor
2. Registo (e-mail)
3. Verificação OTP (6 dígitos)
4. Home / descoberta (tabs)
5. Pesquisa + filtros
6. Categorias
7. Resultados de pesquisa
8. Perfil do profissional
9. Detalhe do serviço
10. Selecção de data e horário
11. Resumo da reserva (preço + deslocação)
12. Confirmação / sucesso
13. Reservas — activas e histórico (tabs)
14. Detalhe da reserva (estados, cancelar/reagendar)
15. Novo pedido sob demanda
16. Pedido + comparação de propostas
17. Notificações (tab)
18. Perfil e definições (tab)

### Profissional — mobile 390×844 (10)
19. Onboarding profissional (shell própria)
20. Configuração de perfil
21. Verificação de documentos
22. Gestão de serviços (lista)
23. Criar/editar serviço
24. Disponibilidade e calendário
25. Pedidos recebidos
26. Enviar proposta
27. Reservas do profissional
28. Rendimentos e comissões (finance)

> A app do profissional usa shell própria com bottom nav:
> Painel · Pedidos · Agenda · Rendimentos · Perfil.

### Estabelecimento — mobile 390×844 (3)
29. Perfil público do estabelecimento (lado cliente, na `Client App`)
30. Gestão de profissionais associados
31. Catálogo e agenda do estabelecimento

> O estabelecimento reutiliza a shell do profissional, com separadores
> Equipa e Catálogo. O ecrã 29 pertence à `Client App`.

### Admin — desktop 1440×900 (7)
32. Login OTP
33. Dashboard / overview
34. Utilizadores
35. Profissionais e estabelecimentos (validação)
36. Catálogo (categorias e serviços)
37. Reservas
38. Denúncias / suporte

### Transversais
39. Avaliação do serviço (modal, a partir do detalhe da reserva)
40. Estados: carregamento, vazio, erro, sucesso (na página `Patterns`)

## 9. Fluxos de navegação (protótipo)

- **Descobrir→Contratar:** Onboarding → Registo → OTP → Home → Categorias/Pesquisa
  → Resultados → Perfil → Serviço → Data/Hora → Resumo → Confirmação → Reservas.
- **Gerir (cliente):** Reservas → Detalhe → (Cancelar | Reagendar | Avaliar) → Notificações.
- **Pedido sob demanda:** Home → Novo pedido → Pedido+Propostas → Aceitar → Detalhe da reserva.
- **Profissional:** Onboarding → Perfil → Documentos → Serviços → Disponibilidade
  → Pedidos recebidos → Proposta → Reservas → Rendimentos.
- **Admin:** Login OTP → Dashboard → (Utilizadores | Profissionais | Catálogo | Reservas | Denúncias).

## 10. Sequência de implementação (Task 3)

1. Criar ficheiro e as 10 páginas; fixar grelhas e frames padrão.
2. Brand Identity (símbolo, wordmark, versões, regras, paleta, tipografia).
3. Design Tokens (variáveis de cor, tipografia, espaçamento, raio) → publicar estilos.
4. Foundations (escala, grelha, elevação, ícones).
5. Components (Button, Input, Select, Checkbox, Card, Badge, Modal, Tabs,
   BottomNav, Rating, EmptyState) com variantes e estados.
6. Patterns (headers, listas, estados transversais, resumo de preços).
7. Client App (18 ecrãs, por ordem do fluxo).
8. Professional App (10) → Establishment (3) → Admin (7).
9. Protótipos e ligações entre ecrãs.
10. Validação (Task 4) e actualização de `docs/memorias.md` (Task 5).

## 11. Deixado ao construtor

- Número exacto de variantes por componente (mínimo: default/hover/focus/
  disabled e tamanhos sm/md/lg onde fizer sentido).
- Conteúdo de exemplo de cada ecrã (nomes, serviços, preços em Kz).
- Escolha de ícones (set consistente; sem emojis).
- Ajustes finos de imagem e composição, desde que respeitem tokens.

- **Estados de reserva:** usar apenas o vocabulário que a API produz hoje —
  `pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, `expired` —
  e os estados de pagamento correspondentes (`pending`, `paid`, `failed`,
  `refunded`). O ciclo de vida alargado de `PD.md` (no-show, disputed, etc.) fica
  como nota na página `Patterns`, não como ecrã.
- **Handoff de tokens:** criar `docs/design-tokens.json` com as chaves do
  Tailwind (`ink`, `primary`, `gold`, `canvas`, `surface`, `muted`, `line`,
  `success`, `danger`, `radius.card`) e `scripts/check-design-tokens.mjs` para
  validar contraste e presença das chaves. O JSON é a fonte de verdade deste
  trabalho; o Figma usa variáveis com os mesmos nomes.

## 12. Validação (Task 4)

- Automático: `scripts/check-design-tokens.mjs` valida o JSON de tokens e calcula
  contraste WCAG AA para cada par texto/fundo (falha se < 4.5:1 em corpo).
- Figma: `get_metadata` por página para confirmar contagem de frames e nomes;
  `get_variable_defs` para confirmar que os ecrãs usam variáveis; `get_screenshot`
  para revisão visual dos ecrãs-chave.
- Checklist de conformidade: 38 ecrãs presentes + 2 transversais, 5 fluxos
  ligados, tokens aplicados, estados transversais documentados.
- Evidência registada em `docs/memorias.md` (Task 5).
