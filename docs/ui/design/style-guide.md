# Style Guide — Ngala boba (mobile)

Complementa `docs/ui/design/design-system.md`. Define convenções visuais e de conteúdo para todos os ecrãs.

## 1. Inventário de ecrãs

Total: ~80 ecrãs. Organizados por módulo. Código de ecrã = identificador único (ex.: C11, P06, A01).

### Cliente (C)

C01 Bem-vindo · C02 Criar conta/entrada · C03 Iniciar sessão · C04 Registo · C05 Verificar e-mail · C06 Localização · C07 Início · C08 Pesquisa · C09 Filtros · C10 Resultados · C11 Perfil público · C13 Avaliações · C14 Detalhe do serviço · C15 Escolher data/hora · C16 Resumo da reserva · C18 Detalhe da reserva · C19 Publicar pedido · C20 Detalhe do pedido · C21 Propostas recebidas · C22 Pedidos · C23 Proposta · C25 Reservas (lista) · C26 Detalhe da reserva (cliente) · C28 Notificações · C29 Perfil · C30 Definições/sessão · C31 Avaliar · C33 Filtros avançados · C37 Cancelar reserva · C38 Reagendar · C41 Editar perfil · C43 Aceitar proposta · C44 Contratação criada · C45 Pagamento · C46 Reserva criada (proposta) · C51 Reagendar (proposta) · C52 Histórico · CLIENT_FEEDBACK Confirmação · CLIENT_C29_LOCATION Localização do perfil.

### Profissional (P)

P01–P04 Onboarding · P06 Início · P07 Adicionar serviço · P08 · P09 · P10 Pedidos · P11 · P12 · P13 · P14 Agenda · P15 · P20 Perfil · P21 · P22 · P24 Histórico · PROFESSIONAL_NOTIFICATIONS Notificações · PROFESSIONAL_TRAVEL_CONFIG Configurar deslocação.

### Administração (A)

A01 Resumo · A02 Gestão · A03 · A05 · A06 Verificações · A07 · A08 · A09 · A11 Relatórios · A12 · A13 · A14 · A16 · ADMIN_BOOKING Detalhe da reserva · ADMIN_REQUEST Detalhe do pedido.

### Autenticação

AUTH_SIGNIN Iniciar sessão · AUTH_VERIFY_EMAIL Verificar e-mail · AUTH_REGISTRATION Criar conta.

Detalhe de cada ecrã: `docs/ui/<CODIGO>.md`.

## 2. Convenções de layout

- Canvas 390 × (variável) px, fundo canvas, raio de ecrã 28.
- Margens horizontais 24 px; conteúdo útil 342 px.
- Estrutura vertical: AppBar → conteúdo (Page) → TabBar (quando aplicável).
- Listas longas usam FlatList com SkeletonList no carregamento inicial.
- Formulários usam DesignField com label acima e erro abaixo.
- Acções primárias no fundo do ecrã (PrimaryButton full width).
- Acções secundárias como GhostButton ou SecondaryButton.
- Cartões com raio 20 e padding 16; sombra não usada.

## 3. Hierarquia visual

1. Title (28) para o título principal do ecrã.
2. SectionTitle (20) para secções.
3. Body (15) para texto corrido.
4. Caption (13, muted) para informação secundária.
5. Eyebrow (11, primary, uppercase) para etiquetas.

Espaçamento vertical entre blocos: 24 px. Dentro de cartões: 12–16 px.

## 4. Copy e idioma

- Idioma: português de Angola.
- Tom: directo, claro, profissional, sem jargão técnico.
- Botões: verbo no infinitivo ou imperativo curto ("Enviar mensagem", "Ver portefólio e avaliações", "Tentar de novo").
- Mensagens de erro: claras, accionáveis, sem detalhes técnicos.
- Labels de campo: substantivo curto ("Nome", "E-mail", "Telefone").
- Placeholders: exemplo de formato ("ex.: +244 9XX XXX XXX").
- Textos de estado vazio: explicar o que falta e a próxima acção.
- Não inventar copy ausente no código; a fonte de verdade é a implementação.

## 5. Navegação e rotas

- Rotas centralizadas; não usar strings soltas.
- Navegação por código de ecrã (`routeFor`).
- Tab bar por perfil (cliente/profissional/admin).
- Acção de voltar via AppBar (back=true).
- Transições padrão do expo-router.

## 6. Estados de ecrã (obrigatórios)

Todo o ecrã com dados assíncronos implementa:

| Estado | O que mostrar |
|---|---|
| loading | Skeleton (listagens/detalhe) ou Spinner (acções curtas) |
| empty | Mensagem + acção sugerida |
| error | Mensagem + "Tentar de novo" |
| success | Confirmação visual (SuccessMark quando aplicável) |
| disabled | opacity 0.55 |

## 7. Formulários

- Um campo por linha, label acima, erro abaixo.
- Botão primário full width no fim.
- Validação inline ao perder foco; submissão com loading.
- Desabilitar botão durante submissão.
- KeyboardAvoidingView para não bloquear campos.

## 8. Listas e paginação

- FlatList para listas longas.
- SkeletonList no carregamento inicial.
- Spinner apenas no botão "Carregar mais".
- ListEmptyComponent para estado vazio.
- keyExtractor obrigatório.

## 9. Acessibilidade

- accessibilityLabel em botões e ícones.
- accessibilityRole adequado (button, tab, etc.).
- accessibilityState para disabled/busy.
- Alvos de toque mínimos de 44 px.
- Contraste suficiente.
- Não depender apenas de cor.

## 10. Do / Don't

**Fazer:**
- Reutilizar componentes de `design.tsx`.
- Usar tokens de cor, espaçamento e tipografia.
- Manter consistência entre ecrãs do mesmo fluxo.
- Implementar estados loading/empty/error/success.

**Evitar:**
- Valores visuais espalhados (hex soltos, px soltos).
- Componentes gigantes com múltiplas responsabilidades.
- Gradientes sem necessidade.
- Emojis como ícones.
- Dados de demonstração em estados vazios.

## 11. Regras para agentes

- Fonte de verdade é o código; o design JSON pode estar desatualizado.
- Não reintroduzir elementos do design ausentes no código.
- Textos em português de Angola; não inventar copy.
- Usar componentes partilhados; evitar View crua quando existir equivalente.
- Manter SafeAreaView/ScrollView e safe areas.
- Não adicionar funcionalidades, rotas ou ecrãs não pedidos.
- Executar lint e typecheck após alterações.

## 12. Referências

- Design system: `docs/ui/design/design-system.md`
- Tokens: `apps/mobile/src/theme/tokens.ts`
- Componentes: `apps/mobile/src/shared/components/design.tsx`
- Ecrãs: `docs/ui/*.md`, `docs/ui/README.md`
- Convenções: `docs/conventions.md`