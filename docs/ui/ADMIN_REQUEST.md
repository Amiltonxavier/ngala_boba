# ADMIN_REQUEST — Detalhe do pedido (administração)

## 1. Identificação

- **Código:** (ecrã de administração)
- **Nome:** Detalhe do pedido
- **Ficheiro de ecrã:** `apps/mobile/src/features/(admin)/request/screen.tsx`
- **Finalidade:** Mostrar detalhe de um pedido e as propostas recebidas para administração.

## 8. Comportamento

- Recebe id via params; chama requestsApi.get(id).
- Mostra estado, categoria, título, cliente, modalidade, descrição, data desejada, zona, nº propostas, localização, lista de propostas (preço, estado, horário, mensagem).
- Voltar para A08.

## 10. Estados visuais

- loading, erro, não identificado.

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

- Ver layout/componentes descritos neste documento.
