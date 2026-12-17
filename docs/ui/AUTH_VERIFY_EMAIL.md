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

- **Ecrã:** `apps/mobile/src/features/.../auth_verify_email/screen.tsx`
- **Componentes partilhados:** `apps/mobile/src/shared/components/design.tsx`
- **Tokens de design:** `apps/mobile/src/theme/tokens.ts`
- **Tailwind:** `apps/mobile/tailwind.config.js`
- **Spec de design:** `apps/mobile/src/shared/constants/design/screens/AUTH_VERIFY_EMAIL.json`
- **Rotas:** `apps/mobile/src/shared/constants/design/routes.ts`
- **Tabs:** `apps/mobile/src/shared/constants/design/tabs.ts`
