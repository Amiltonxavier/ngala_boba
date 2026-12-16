# AUTH_REGISTRATION — Criar conta

## 1. Identificação

- **Código:** (sem código de design; ecrã de autenticação)
- **Nome:** Criar conta
- **Ficheiro de ecrã:** `apps/mobile/src/features/auth/screens/registration/screen.tsx`
- **Finalidade:** Registar novo utilizador (nome, e-mail, telefone) e pedir código OTP.

## 2. Layout

- AppBar "Criar conta" com voltar para C02.
- Title "Vamos conhecer-nos." + texto "Começa pelo essencial."
- Formulário com 3 campos (nome, e-mail, telefone) e botão "Criar conta e receber código".
- Nota de termos e privacidade (13px muted).

## 3. Componentes

- AppBar (back)
- Title
- FormStack
- Input (nome completo, e-mail)
- PhoneInput (telefone)
- ErrorMessage
- Button (loading=isSubmitting)

## 8. Comportamento

- Formulário controlado (registerSchema).
- onSubmit chama authService.register; em sucesso limpa form, guarda desafio (devCode) e redirecciona para /client/feedback?variant=account-created (e next se existir).
- Voltar para C02.

## 10. Estados visuais

- loading (isSubmitting), erro (submitError/campos).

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

- AppBar (back)
- Title
- FormStack
- Input (nome completo, e-mail)
- PhoneInput (telefone)
- ErrorMessage
- Button (loading=isSubmitting)
