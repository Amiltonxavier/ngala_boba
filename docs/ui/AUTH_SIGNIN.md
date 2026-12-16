# AUTH_SIGNIN — Iniciar sessão

## 1. Identificação

- **Código:** (sem código de design; ecrã de autenticação)
- **Nome:** Iniciar sessão
- **Ficheiro de ecrã:** `apps/mobile/src/features/auth/screens/sign-in/screen.tsx`
- **Ficheiro de rota:** `apps/mobile/src/app/auth/...` (re-exporta o ecrã)
- **Finalidade:** Pedir um código OTP por e-mail para autenticar o utilizador.

## 2. Layout

- Canvas de referência 390px, fundo canvas (#FAF9F6).
- AppBar com título "Iniciar sessão" e botão voltar (h-76 quando back).
- Page com padding horizontal 24px (px-6), padding top 24px.
- Título "Bom ter-te de volta." (28px bold, ink).
- FormStack com campo de e-mail e botão primário.
- Botão secundário "Criar uma conta" abaixo.

## 3. Componentes

- AppBar (back)
- Title
- FormStack
- Input (label "E-mail", placeholder "nome@email.com", keyboardType email-address)
- Button "Receber código" (loading=isSubmitting)
- SecondaryButton "Criar uma conta"
- Mensagem de erro (errors.email / submitError)

## 4–7. Posicionamento, dimensões, cores, tipografia

- Campo de entrada: h-55, rounded-12, bg surface, borda 1px line (foco primary, erro error).
- Botão primário: h-54, w-full, rounded-14, bg primary, texto surface 16px semibold.
- Botão secundário: h-54, w-full, rounded-14, bg soft, texto primary 16px semibold.
- Textos: Title 28px bold ink; corpo 15px.

## 8. Comportamento

- Formulário controlado com react-hook-form + zod (requestOtpSchema).
- onSubmit chama authService.requestOtp(values); em sucesso guarda desafio em useAuthFlowStore e navega para C05 (Verificar e-mail) com email (e next se existir).
- Erros de submissão mostrados no campo de e-mail.
- Botão "Criar uma conta" navega para C04 (Criar conta).
- Voltar navega para C01.

## 9. Responsividade

Layout de coluna única com scroll vertical; campos a 100% da largura.

## 10. Estados visuais

- loading: botão "Receber código" mostra spinner (isSubmitting).
- erro: mensagem vermelha no campo.
- desabilitado: não aplicável.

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
- Input (label "E-mail", placeholder "nome@email.com", keyboardType email-address)
- Button "Receber código" (loading=isSubmitting)
- SecondaryButton "Criar uma conta"
- Mensagem de erro (errors.email / submitError)
