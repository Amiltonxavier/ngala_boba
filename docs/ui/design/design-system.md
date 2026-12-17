# Design System — Ngala boba (mobile)

Fonte de verdade: implementação em `apps/mobile`. O design JSON (`apps/mobile/src/shared/constants/design/screens/*.json`) é referência e pode estar desatualizado. Consultar sempre o código antes de alterar.

## 1. Princípios

- Mobile-first, ecrã único de 390 px de largura com margens de 24 px.
- Interface limpa, profissional, com hierarquia clara e poucos elementos por ecrã.
- Reutilizar componentes partilhados de `apps/mobile/src/shared/components/design.tsx`.
- Respeitar safe areas, teclado e diferentes tamanhos de ecrã.
- Estados de carregamento, vazio, erro e sucesso sempre presentes.

## 2. Tokens

Definidos em `apps/mobile/src/theme/tokens.ts` e `apps/mobile/tailwind.config.js`.

### 2.1 Cores

| Token | HEX | Uso |
|---|---|---|
| ink | #182D29 | Texto principal |
| primary | #255C4D | Acções primárias, links, ícones activos |
| primary-dark | #246247 | Hover/pressed primário, sucesso |
| primary-light | #EAF1EB | Hover secundário, fundos suaves |
| canvas | #FAF9F6 | Fundo do ecrã |
| surface | #FFFFFF | Cartões, inputs, superfícies |
| muted | #63716C | Texto secundário |
| line | #E2E6E0 | Bordas, divisores |
| soft | #EAF1EB | Fundos suaves, botões secundários |
| lime | #DDEAB0 | Destaque (gold) |
| warm | #F5E5D5 | Destaque quente |
| error | #AF3535 | Erro, perigo (alias danger) |
| success | #246247 | Sucesso |

Aliases Tailwind: `danger` = `error`. `gold` = `lime`.

### 2.2 Tipografia

- Família: DM Sans (Regular, Medium, Semi Bold, Bold).
- Escala (px): 11, 13, 15, 17, 20, 24, 28.
- Pesos: Regular (400), Medium (500), Semi Bold (600), Bold (700).
- Line-height típico: 1.4.

Mapeamento de componentes tipográficos:

| Componente | Tamanho | Peso | Cor | Uso |
|---|---|---|---|---|
| Title | 28 px | Bold | ink | Título de ecrã |
| SectionTitle | 20 px | Bold | ink | Secção |
| Body | 15 px | Regular | ink | Texto corrido |
| Caption | 13 px | Regular | muted | Texto secundário |
| Eyebrow | 11 px | Semi Bold | primary | Etiqueta superior (uppercase, tracking 1.5) |
| AppBar title | 16 px | Bold | ink | Título da barra |

### 2.3 Espaçamento

Escala (px): 4, 8, 16, 24, 32, 48.

- Margens horizontais de ecrã: 24 px (`Page` usa `px-6`).
- Padding interno de cartões: 16 px (`p-4`).
- Espaçamento vertical entre blocos: 24 px.

### 2.4 Grid e dimensões

- Largura de canvas: 390 px.
- Margens laterais: 24 px.
- Conteúdo útil: 342 px.

### 2.5 Raios

| Token | px | Uso |
|---|---|---|
| input | 12 | Campos de formulário |
| button | 14 | Botões |
| image | 18 | Imagens |
| card | 20–24 | Cartões (Card 20, RowLink 20) |
| screen | 28 | Ecrã (raio do canvas) |
| pill | 999 | Chips, badges |

### 2.6 Alvos de toque

- Mínimo: 44 px.
- Botões: 52–54 px de altura (`h-[54px]`).
- Ícones de acção: 44×44 px.

### 2.7 Sombras

Não existem sombras explícitas no código. Elevação é feita por contraste de cor (surface sobre canvas) e bordas (line).

## 3. Layout e estrutura de ecrã

### 3.1 Estrutura base

Todo o ecrã usa `DesignScreen`:

```
SafeAreaView (edges top, bg canvas)
  └─ KeyboardAvoidingView
       └─ ScrollView (paddingBottom insets.bottom + 24)
            └─ children
```

- Safe area no topo via `SafeAreaView`.
- Base via `paddingBottom` do `ScrollView`.
- Scroll vertical por defeito.
- Teclado gerido por `KeyboardAvoidingView` + `keyboardShouldPersistTaps="handled"`.

### 3.2 AppBar

- Altura: 54 px (sem back) / 76 px (com back).
- Título centrado à esquerda, 16 px Bold.
- Botão de voltar: 44×44 px, círculo, ícone back em primary.
- Área de acções à direita (`right`).

### 3.3 TabBar

- Altura mínima: 74 + insets.bottom.
- 4–5 itens; item activo em primary (ícone + texto semi-bold).
- Item de destaque (highlight) é um botão circular primary de 46×46 px com ícone plus.
- Badge de não lidas em error, canto superior direito.

### 3.4 Navegação

- Rotas centralizadas em `apps/mobile/src/shared/constants/design/routes.ts` (`routeFor`).
- Tabs por perfil em `tabs.ts` (`tabSetFor`).
- Navegação via `expo-router`.

## 4. Componentes partilhados

Definidos em `apps/mobile/src/shared/components/design.tsx`.

### 4.1 Estrutura e texto

| Componente | Props principais | Descrição |
|---|---|---|
| DesignScreen | children | Wrapper de ecrã (SafeArea + Scroll) |
| AppBar | title, back, right, onBack | Barra superior |
| Page | children, className | Container com padding horizontal 24 |
| Title | children, className | Título 28 px |
| SectionTitle | children, className | Secção 20 px |
| Body | children, className | Texto 15 px |
| Caption | children, className | Texto secundário 13 px |
| Eyebrow | children, className | Etiqueta 11 px uppercase |

### 4.2 Formulários e acções

| Componente | Props principais | Descrição |
|---|---|---|
| DesignField | label, value, placeholder, onChangeText, keyboardType, error | Campo de input com label e erro |
| PrimaryButton | label, onPress, disabled, loading, loadingLabel | Botão primário (h 54, bg primary) |
| SecondaryButton | label, onPress, disabled, loading, loadingLabel | Botão secundário (bg soft, texto primary) |
| GhostButton | label, onPress, loading, loadingLabel | Botão fantasma (h 44, texto primary) |
| Chip | label, active, onPress | Pill seleccionável |
| Segmented | items, active, onChange | Controlo segmentado |

### 4.3 Conteúdo e listas

| Componente | Props principais | Descrição |
|---|---|---|
| Card | children, onPress, className | Cartão surface, raio 20 |
| RowLink | title, subtitle, onPress, right | Linha clicável em cartão |
| PersonRow | name, meta, rating, note, image, onPress, badges | Linha de profissional com foto |
| CategoryCard | label, icon, onPress | Cartão de categoria (48% largura) |
| Stat | value, label | Estatística em cartão |
| Banner | children, tone | Caixa de informação (soft/lime/warm) |
| SuccessMark | — | Círculo de sucesso com check |

### 4.4 Media e feedback

| Componente | Props principais | Descrição |
|---|---|---|
| Icon | name, size, tint, style | Ícone por nome (DesignIconName) |
| Avatar | name, size, uri | Avatar com fallback de inicial |
| Skeleton / SkeletonList | — | Placeholders de carregamento |

### 4.5 Padrões de interacção

- Pressed: opacity ~0.88 e scale 0.99 (botões, cartões, linhas).
- Disabled: opacity 0.55.
- Hover (web): fundo soft/primary-light ou opacity.
- Input focado: borda primary; com erro: borda error + mensagem alert.
- Tab activa: ícone e texto primary, peso semi-bold.

## 5. Iconografia

- Ícones definidos em `apps/mobile/src/shared/constants/design/icons.ts` (`designIcons`).
- Componente `Icon` renderiza `Image` com tintColor.
- Nomes tipados (`DesignIconName`).
- Tamanhos típicos: 14, 20, 24, 26, 36 px.
- Nunca usar emojis como substitutos de ícones.

## 6. Estados de ecrã

Toda a funcionalidade assíncrona considera:

| Estado | Visual |
|---|---|
| loading | Skeleton em listagens/detalhe; Spinner em acções curtas |
| empty | Banner/ErrorMessage, nunca dados de demonstração |
| error | Mensagem de erro com "Tentar de novo" quando aplicável |
| success | SuccessMark ou confirmação |
| disabled | opacity 0.55 |

Regra: Skeleton em ecrãs onde a estrutura final é conhecida (home, perfil, histórico, inbox, notificações, reservas, pedidos, administração). Spinner reservado para operações curtas (login, envio de formulário, upload).

## 7. Formulários

- Usar `DesignField` para inputs.
- Validação com Zod + React Hook Form (quando aplicável).
- Schemas separados da apresentação.
- Erros mostrados inline sob o campo (`error`).
- Teclado: `keyboardType` adequado; evitar bloqueio pelo teclado.

## 8. Acessibilidade

- `accessibilityRole` e `accessibilityLabel` em botões e controlos.
- Alvos de toque mínimos de 44 px.
- Contraste adequado (ink sobre canvas, primary sobre surface).
- Não usar apenas cor para representar estados.
- Compatibilidade com leitores de ecrã.

## 9. Referências

- Tokens: `apps/mobile/src/theme/tokens.ts`
- Tailwind: `apps/mobile/tailwind.config.js`
- Componentes: `apps/mobile/src/shared/components/design.tsx`
- Rotas: `apps/mobile/src/shared/constants/design/routes.ts`
- Tabs: `apps/mobile/src/shared/constants/design/tabs.ts`
- Ecrãs: `docs/ui/*.md` e `docs/ui/README.md`
- Convenções: `docs/conventions.md`