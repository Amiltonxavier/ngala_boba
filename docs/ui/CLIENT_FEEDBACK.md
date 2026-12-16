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
