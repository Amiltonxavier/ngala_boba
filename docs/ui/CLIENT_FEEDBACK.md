# CLIENT_FEEDBACK — Confirmação

## 1. Identificação

- **Código:** (ecrã de feedback/estado)
- **Nome:** Confirmação
- **Ficheiro de ecrã:** `apps/mobile/src/features/(client)/feedback/screen.tsx`
- **Finalidade:** Ecrã genérico de sucesso/confirmação com acções primária e secundária.

## 2. Layout

- AppBar "Confirmação".
- Page com pt-10.
- FeedbackPanel (centrado) com variantes.

## 3. Componentes

- AppBar
- DesignScreen
- Page
- FeedbackPanel (variantes: account-created, booking-confirmed, support-request-sent, request-published, success)

## 8. Comportamento

- Variantes válidas via query param `variant`; por defeito "success".
- Acção primária: account-created → C05/C03; booking-confirmed → C26; support-request-sent → C07; request-published → C22; outros → voltar.
- Acção secundária: account-created → C03 (limpa desafio); booking-confirmed → C25; outros → C07.

## 10. Estados visuais

- Sucesso (por variante).

## Estado do documento

- **Fonte de verdade:** implementação (código).
- **Snapshot de referência:** `docs/snapshots/` (a capturar).
- **Última revisão:** 2026-12-16.

## Tokens

Paleta global HEX: ink #182D29, primary #255C4D, canvas #FAF9F6, surface #FFFFFF, muted #63716C, line #E2E6E0, soft #EAF1EB, lime #DDEAB0, warm #F5E5D5, error #AF3535, success #246247. Tipografia DM Sans. Raios: input 12, botão 14, cartão 20. Sombra de cartões: não identificada.

## Estados de interação

- Pressed: opacity ~0.88 / 0.72 conforme componente.
- Desativado: opacity 0.55.
- Input focado: borda primary; erro: borda error.

## Acessibilidade e testes

- accessibilityRole="button" nos botões/links quando aplicável.
- Ordem de foco: de cima para baixo.

## Regras para agentes

- Fonte de verdade é o código; não inventar telas/funcionalidades.
- Usar componentes partilhados de `design.tsx`.
- Manter safe areas e scroll vertical.

## Snapshot visual

- Imagem: `docs/snapshots/` (a capturar).
- Wireframe textual: ver ordem de componentes/layout descrita neste documento.


## Wireframe textual (de cima para baixo)

- AppBar
- DesignScreen
- Page
- FeedbackPanel (variantes: account-created, booking-confirmed, support-request-sent, request-published, success)


## 14. Wireframe (ASCII)

```text
Wireframe não disponível (spec JSON ausente).
```

Representa a ordem vertical dos elementos, a distribuição horizontal (indentação proporcional a x) e as áreas de conteúdo. Elementos fixos (AppBar, TabBar) aparecem no topo/base quando aplicável.

## 15. Comportamentos e interacções

- **Toque/Click:** cada elemento interactivo responde com feedback visual (opacity/scale) e executa a acção associada (navegação, submissão, abertura de modal).
- **Hover (web):** destaque visual (fundo soft/primary-light ou opacity reduzida).
- **Focus:** campos e botões recebem borda primary; erros mostram borda error.
- **Disabled:** opacity 0.55, sem resposta a toque.
- **Loading:** spinner ou skeleton conforme o contexto; botão mostra estado busy.
- **Success:** confirmação visual (SuccessMark ou mensagem) quando aplicável.
- **Error:** mensagem inline ou Banner; acção "Tentar de novo" quando aplicável.
- **Empty state:** mensagem explicativa e acção sugerida; sem dados de demonstração.
- **Expanded/Collapsed:** secções expansíveis alternam visibilidade do conteúdo.
- **Navegação:** transições padrão do expo-router; voltar via AppBar.

## 16. Responsividade

- **Mobile (base):** layout de coluna única, 390 px, margens de 24 px.
- **Tablet:** conteúdo pode expandir; manter margens e hierarquia; componentes em grelha quando aplicável.
- **Desktop (web):** layout centrado com largura máxima; tab bar pode tornar-se navegação lateral; espaçamentos aumentam.
- Breakpoints seguem a configuração Tailwind/NativeWind do projecto.

## 17. Referências técnicas

- **Ecrã:** `apps/mobile/src/features/.../client_feedback/screen.tsx`
- **Componentes partilhados:** `apps/mobile/src/shared/components/design.tsx`
- **Tokens de design:** `apps/mobile/src/theme/tokens.ts`
- **Tailwind:** `apps/mobile/tailwind.config.js`
- **Spec de design:** `apps/mobile/src/shared/constants/design/screens/CLIENT_FEEDBACK.json`
- **Rotas:** `apps/mobile/src/shared/constants/design/routes.ts`
- **Tabs:** `apps/mobile/src/shared/constants/design/tabs.ts`
