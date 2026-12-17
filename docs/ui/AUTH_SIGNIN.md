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

- **Ecrã:** `apps/mobile/src/features/.../auth_signin/screen.tsx`
- **Componentes partilhados:** `apps/mobile/src/shared/components/design.tsx`
- **Tokens de design:** `apps/mobile/src/theme/tokens.ts`
- **Tailwind:** `apps/mobile/tailwind.config.js`
- **Spec de design:** `apps/mobile/src/shared/constants/design/screens/AUTH_SIGNIN.json`
- **Rotas:** `apps/mobile/src/shared/constants/design/routes.ts`
- **Tabs:** `apps/mobile/src/shared/constants/design/tabs.ts`
