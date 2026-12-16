# AUTH_VERIFY_EMAIL — Verificar e-mail

## 1. Identificação

- **Código:** (sem código de design; ecrã de autenticação)
- **Nome:** Verificar e-mail
- **Ficheiro de ecrã:** `apps/mobile/src/features/auth/screens/verify-email/screen.tsx`
- **Finalidade:** Confirmar o código OTP de 6 dígitos enviado por e-mail e concluir a autenticação.

## 2. Layout

- Canvas 390px, fundo canvas.
- AppBar "Verificar e-mail" com voltar.
- Page com título "Confirma que és tu." e texto de apoio com o e-mail.
- Campo OTP de 6 células (OtpCodeField).
- Botão primário "Confirmar e continuar".
- Contagem decrescente (MM:SS), link "Reenviar o código", banner de código de desenvolvimento (quando existir).

## 3. Componentes

- AppBar (back)
- Title
- Banner (sem e-mail / código de desenvolvimento)
- FormStack
- OtpCodeField (6 células)
- Button (loading=isSubmitting)
- ErrorMessage
- SecondaryButton "Ir para iniciar sessão"
- Pressable "Reenviar o código" (rounded-full bg-soft)

## 8. Comportamento

- Resolve e-mail a partir de params ou store; se ausente mostra banner e botão para C03.
- Contador regressivo baseado em expiresAt; ao chegar a 0 marca expirado e permite reenvio.
- onSubmit chama authService.verifyOtp; em sucesso limpa desafio e redirecciona: se params.next==="provider" → P02; senão conforme role (customer → C07, outros homeRouteFor).
- Reenviar chama authService.requestOtp e actualiza desafio.
- Reenviar desabilitado enquanto countdown > 0 ou em submissão.

## 9. Responsividade

Coluna única; OTP com 6 células.

## 10. Estados visuais

- loading (isSubmitting), erro (submitError/errors.code), vazio (sem e-mail), expirado (código expirou).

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
- Banner (sem e-mail / código de desenvolvimento)
- FormStack
- OtpCodeField (6 células)
- Button (loading=isSubmitting)
- ErrorMessage
- SecondaryButton "Ir para iniciar sessão"
- Pressable "Reenviar o código" (rounded-full bg-soft)
