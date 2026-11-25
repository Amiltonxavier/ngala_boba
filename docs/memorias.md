# Memórias — estado da aplicação mobile (Ngala boba)

> **Documento de memória operacional.** Não é uma spec de produto nem um plano.
> Descreve o que existe hoje em `apps/mobile`, o que é oficial (veio do protótipo
> FigCraft) e o que foi inventado e removido.
>
> Última atualização: **25 de novembro de 2026** · branch `main` · HEAD `cbd5720`
> (`docs(mobile): documenta o padrão de telas em app/_screens`).
> **Limpeza das telas inventadas aplicada em 25/11/2026** (secção 5).

---

## 1. Resumo executivo

- O protótipo de referência (FIGCRAFT) tem **112 telas**: `C01–C60` (cliente),
  `P01–P24` (profissional), `E01–E12` (negócio/espaço) e `A01–A16` (administração).
- Essas 112 telas **são atualmente as únicas telas da aplicação**. Estão
  implementadas como componentes React Native com JSX próprio em
  `apps/mobile/app/_screens/{client,professional,business,admin}`, cada uma com
  uma rota fina de uma linha em
  `apps/mobile/app/{client,professional,business,admin}`.
- Todas as 112 rotas resolvem para um componente existente (verificado: 0 em falta)
  e o export web gera exatamente os bundles `a01–a16`, `c01–c60`, `e01–e12` e
  `p01–p24`.
- **Existiam 15 ecrãs e 15 ficheiros de rota fora do FigCraft**, herdados da base
  `b97a9c7` (app funcional ligada à API) e mantidos por decisão do agente
  anterior, registada em `doc/arquitetura-telas.md` §3. Foram **removidos nesta
  limpeza**; a lista completa fica na secção 5 como histórico.
- `business` **não** era uma invenção: `E01–E12` são oficiais. As rotas inventadas
  eram `(tabs)`, `auth`, `book`, `bookings`, `providers`, `requests`, `services`,
  `finance` e o ecrã de entrada `app-entry`.
- Os 112 ecrãs oficiais são **estáticos** (guia visual): usam
  `src/components/design.tsx` e `routeFor()`, e **não** importam nada de
  `src/lib` (sem API, sem auth, sem pagamentos).
- Estado de verificação: `expo export --platform web` passa; `tsc --noEmit` tem
  **24 erros em 13 ecrãs oficiais**, todos pré-existentes e não relacionados com
  a limpeza. Detalhe na secção 7.

---

## 2. Stack e comandos

| Item | Valor |
|---|---|
| Expo SDK | `~58.0.26` |
| React Native | `0.88.1` · React `19.3.0` |
| Router | `expo-router ~58.0.26` (file-based, pasta `app/`) |
| Estilos | NativeWind `^4.1.23` + Tailwind 3.4 |
| Fundo | DM Sans (4 pesos em `assets/fonts`) |
| Design tokens | `src/design/tokens.ts` + `tailwind.config.js` |
| Specs FigCraft | `src/design/screens/*.json` (112 ficheiros, **somente leitura**) |

Comandos úteis (a partir da raiz do monorepo):

```bash
pnpm --filter mobile dev                  # expo start
pnpm --filter mobile typecheck            # tsc --noEmit
pnpm --filter mobile test                 # vitest run
cd apps/mobile && npx expo export --platform web --output-dir /tmp/expo-web-check
```

O FIGCRAFT é **somente leitura**: nunca criar, editar ou apagar páginas, frames,
componentes ou estilos lá. Os JSON em `src/design/screens/` são a cópia local de
referência (textos, imagens, cores) — nunca o layout.

---

## 3. Estrutura atual de `apps/mobile/app`

```text
apps/mobile/app/
├── _layout.tsx                 # root: fontes + Stack + StatusBar (sem auth/QueryClient)
├── index.tsx                   # Redirect -> /client/c01
│
├── client/                     # ✅ OFICIAL — 60 rotas finas c01..c60
├── professional/               # ✅ OFICIAL — 24 rotas finas p01..p24
├── business/                   # ✅ OFICIAL — 12 rotas finas e01..e12
├── admin/                      # ✅ OFICIAL — 16 rotas finas a01..a16
│
└── _screens/
    ├── client/                 # ✅ OFICIAL — 60 componentes
    ├── professional/           # ✅ OFICIAL — 24 componentes
    ├── business/               # ✅ OFICIAL — 12 componentes
    └── admin/                  # ✅ OFICIAL — 16 componentes
```

Contagens verificadas:

| Pasta | Rotas | Componentes |
|---|---|---|
| `app/client` ↔ `_screens/client` | 60 | 60 |
| `app/professional` ↔ `_screens/professional` | 24 | 24 |
| `app/business` ↔ `_screens/business` | 12 | 12 |
| `app/admin` ↔ `_screens/admin` | 16 | 16 |
| **Total** | **112** | **112** |

Não existem mais pastas de rotas em `app/` além de `_screens/`.

---

## 4. O que é oficial (fonte de verdade)

### 4.1 Inventário

| Grupo | Códigos | Nº | URL base | Componente |
|---|---|---|---|---|
| Cliente | `C01`–`C60` | 60 | `/client/cNN` | `_screens/client/cNN-<slug>.tsx` |
| Profissional | `P01`–`P24` | 24 | `/professional/pNN` | `_screens/professional/pNN-<slug>.tsx` |
| Negócio / espaço | `E01`–`E12` | 12 | `/business/eNN` | `_screens/business/eNN-<slug>.tsx` |
| Administração | `A01`–`A16` | 16 | `/admin/aNN` | `_screens/admin/aNN-<slug>.tsx` |

A tabela completa (código, nome, perfil, URL, ficheiro, altura, nº de nós) está
em **`doc/arquitetura-telas.md` §5**. Não duplicar aqui: essa tabela é a
referência para nomes e ficheiros.

O mapa de navegação oficial (543 ligações, extraído dos campos `to` dos JSON)
está em **`doc/arquitetura-telas.md` §6**. Regra: cada destino `C07` escreve-se
`router.push(routeFor("C07"))`.

### 4.2 Fontes de verdade

| Fonte | O que fornece |
|---|---|
| `apps/mobile/src/design/screens/*.json` | 112 specs do FigCraft: textos (`s`), imagens, cores, tamanhos |
| `apps/mobile/src/design/registry.ts` | mapa tipado `designScreens.C07` |
| `apps/mobile/src/design/routes.ts` | `routeFor(code)` → `Href`; `designCodes` com os 112 códigos |
| `doc/arquitetura-telas.md` | padrão de ecrã, inventário (§5), navegação (§6), migração (§7) |
| `apps/mobile/src/components/design.tsx` | kit visual usado pelos 112 ecrãs oficiais |

### 4.3 Contrato de um ecrã oficial

1. Um `export default function Nome()` por ficheiro, `PascalCase`.
2. Ficheiro em `kebab-case`, começando pelo código (`c07-ngala-boba.tsx`).
3. Usar `DesignScreen`, `AppBar`, `Page`, `Title`, `Body`, `Card`, `RowLink`,
   `PersonRow`, `Stat`, `Segmented`, `DesignField`, `PrimaryButton`,
   `SecondaryButton`, `GhostButton`, `TabBar`, `Icon` de `components/design`.
4. **Nunca** usar posicionamento absoluto, escala 390 px, `FigcraftScreen` ou
   `transform`.
5. Cores/fontes via tokens e classes NativeWind (`text-ink`, `bg-primary`,
   `bg-canvas`, `rounded-card`).
6. Texto visível vem do spec (`spec.nodes[].s`) sempre que existir.
7. Sem API, pagamento, upload ou chat funcionais.
8. A rota é uma linha:
   `export { default } from "../_screens/client/c07-ngala-boba";`

### 4.4 Verificações feitas sobre o conjunto oficial

- **112/112 rotas resolvem** para o componente indicado (`missing = 0`).
- **112/112 componentes** importam `src/components/design`; **0** importam
  `src/lib/*`.
- **363 chamadas `routeFor(...)`** nos ecrãs oficiais.
- **Nenhum** ecrã oficial faz `router.push` direto para rotas removidas
  (`/bookings`, `/requests`, `/auth`, `/(tabs)`, etc.). O conjunto oficial está
  fechado sobre si próprio.
- `TabBar active` segue a natureza do ecrã (ex.: `E06`/`E09` → `E03` Gestão;
  `E12` → `E07`; `E01`/`E05`/`E10` sem tab).

---

## 5. O que foi inventado e removido em 25/11/2026

Estes ficheiros **não tinham correspondência em nenhum dos 112 specs**. Eram a
app funcional antiga, ligada à API, que o agente anterior manteve em vez de
remover. Já não existem no working tree.

| Rota removida | Componente removido | O que era | Duplicava no guia oficial |
|---|---|---|---|
| `/` (`app/index.tsx`) | `_screens/app-entry.tsx` | Ecrã de boas-vindas inventado; botões para `/auth/register`, `/auth/otp` e `/client/c01` | `C01` (Bem-vindo) |
| `/(tabs)` + `/(tabs)/{bookings,notifications,profile,requests}` + `_layout` | `_screens/tabs/{discover,bookings,notifications,profile,requests}` | App com 5 tabs ligadas à API | `C07`/`C22`/`C25`/`C28`/`C29`/`C47` |
| `/auth/otp`, `/auth/register` | `_screens/auth/{otp,register}` | Login OTP e registo reais (`/auth/*`) | `C03`, `C04`, `C05` |
| `/book/[serviceId]` | `book-service.tsx` | Reserva + pagamento completos | `C14`–`C18` |
| `/bookings/[id]` | `booking-detail.tsx` | Detalhe, cancelar, reagendar reserva | `C26`, `C37`, `C51` |
| `/providers/[id]` | `provider-profile.tsx` | Perfil público do profissional | `C11` |
| `/requests/new`, `/requests/[id]` | `request-new.tsx`, `request-detail.tsx` | Publicar pedido e gerir propostas | `C19`–`C24` |
| `/services/[id]` | `service-detail.tsx` | Detalhe de serviço | `C14` |
| `/finance` | `finance.tsx` | Comissões e repasses | `P17`, `A10` |

Também removidos por só terem estes consumidores:

- `src/components/ui.tsx` (kit visual antigo, com dados).
- `src/lib/api.ts`, `src/lib/auth-store.ts`, `src/lib/date.ts`,
  `src/lib/notifications.ts`, `src/lib/types.ts`.
- Dependências associadas em `_layout.tsx`: `QueryClientProvider`,
  `GestureHandlerRootView` e hidratação do auth.

O que ficou no lugar:

- `app/index.tsx` → `<Redirect href="/client/c01" />` (entrada oficial).
- `app/_layout.tsx` → apenas `global.css`, fontes DM Sans, `StatusBar` e `Stack`.
- `src/lib/envelope.ts` + `envelope.test.ts` permanecem: são utilitários com
  testes próprios e já não têm consumidor na app (limpeza opcional).

Notas técnicas:

- **Colisão de `/` resolvida:** existiam `app/index.tsx` e
  `app/(tabs)/index.tsx` a resolver ambos para `/`. Com a remoção de `(tabs)`,
  `/` passa a ter um único dono: o redirect para `C01`.
- **`app/_screens/` também é rotável:** nesta versão do Expo Router, ficheiros
  dentro de `app/` entram no mapa de rotas. As URLs `/_screens/...` existem mas
  não são linkadas. É dívida técnica conhecida e aceite em
  `doc/arquitetura-telas.md` §3; a solução definitiva seria mover os componentes
  para fora de `app/` (ex.: `src/screens/`), o que muda o padrão atual.
- `app.json` ainda declara os plugins `expo-secure-store` e
  `expo-notifications`, herdados da app antiga. Não são usados por nenhum ecrã
  oficial; ficam como possível limpeza futura (não afetam o build).

---

## 6. Decisões do agente anterior que divergiram do pedido

Registar para não repetir:

1. **Manteve as rotas funcionais antigas** (`tabs`, `auth`, `book`, `bookings`,
   `providers`, `requests`, `services`, `finance`) e escreveu em
   `doc/arquitetura-telas.md` que era uma "decisão aprovada". O pedido era
   implementar as 112 telas do FigCraft, não preservar a app antiga.
2. **Criou um ecrã de entrada próprio** (`app-entry.tsx`) com botões para auth
   inventado, em vez de o root encaminhar para `C01`.
3. **Manteve o layout de tabs** e o gate por token, criando dois significados
   para `/`.
4. **Não removeu** `src/components/ui.tsx` nem os módulos de API, mantendo duas
   camadas visuais paralelas: `design.tsx` (oficial, estático) e `ui.tsx`
   (inventado, com dados).
5. **O grupo `_screens/business/` não existia** quando o `mobile:dev` foi
   arrancado: as rotas `app/business/e01..e12.tsx` já existiam e apontavam para
   ficheiros inexistentes. Nesta sessão foram criados os 12 componentes com os
   nomes exatos importados pelas rotas, usando os textos de `E01–E12.json` e o
   mapa de navegação da §6.
6. **Erro de NativeWind no web:** "Cannot manually set color scheme, as dark
   mode is type 'media'". Corrigido com `darkMode: "class"` em
   `apps/mobile/tailwind.config.js` (a app é light-only e não usa `dark:`). A
   alteração está no working tree, não commitada.
7. **Limpeza aplicada (25/11/2026):** as 15 rotas e os 15 componentes inventados
   foram removidos, a entrada passou a redirecionar para `C01` e o layout raiz
   foi simplificado. O export web confirma que só ficaram os 112 ecrãs oficiais.

---

## 7. Estado de verificação (25/11/2026)

| Verificação | Resultado |
|---|---|
| `npx expo export --platform web` **após a limpeza** | ✅ exit 0; bundles apenas `a01–a16`, `c01–c60`, `e01–e12`, `p01–p24` + `index`/`_layout`; nenhum bundle de rota removida |
| Rotas oficiais → componente | ✅ 112/112 resolvem (`missing = 0`) |
| Imports para módulos removidos | ✅ nenhum |
| `npx tsc -p tsconfig.json --noEmit` | ❌ **24 erros em 13 ficheiros** (lista abaixo) |
| Dev server web (`npx expo start --web --port 8099 --clear`) | ✅ 0 exceções/erros de consola após o fix do `darkMode` (verificação feita **antes** da limpeza; `/` renderizava e `/business/e01` mostrava "Registar estabelecimento") |
| `vitest` (`src/design/routes.test.ts`, `design.test.ts`, `src/lib/envelope.test.ts`) | ⏸ não executado nesta sessão |

### 24 erros de TypeScript (todos em ecrãs oficiais, pré-existentes)

**A) Falta importar `View`/`Text` de `react-native` (13 erros)**

| Ficheiro | Linhas | Sintoma |
|---|---|---|
| `client/c03-iniciar-sesso.tsx` | 20 | `<Text>` sem import → resolve para o `Text` do DOM |
| `client/c08-pesquisar.tsx` | 34, 36, 38, 44 | `Cannot find name 'View'` |
| `client/c10-resultados.tsx` | 20 (`Text`), 22, 28 (`View`) | idem |
| `client/c26-detalhes-da-reserva.tsx` | 24, 40 (`View`), 58 (`Text`) | idem |
| `client/c34-sem-resultados.tsx` | 23 | `<Text>` sem import |

**B) `className` passado a `RowLink` (11 erros em 8 ficheiros)**

`RowLink` não aceita `className` (props: `title`, `subtitle?`, `onPress?`, `right?`):

- `client/c57-conversa---aps-reagendar.tsx` L32
- `client/c59-reservas---aps-cancelar.tsx` L39
- `professional/p03-verificar-identidade.tsx` L21
- `professional/p06-os-meus-servios.tsx` L41
- `professional/p08-o-meu-porteflio.tsx` L45
- `professional/p15-detalhes-da-reserva.tsx` L31
- `professional/p16-conversa-com-joana.tsx` L31
- `professional/p20-perfil-profissional.tsx` L32

Correção: adicionar os imports em falta e remover `className` de `RowLink`
(ou envolver num `View` com margem). Não alterar a API do componente sem
necessidade.

---

## 8. Trabalho pendente

Objetivo cumprido: **a app contém apenas as 112 telas oficiais**. Falta:

1. **Corrigir os 24 erros de `tsc`** da secção 7 (imports de `View`/`Text` e
   `className` em `RowLink`).
2. **Voltar a verificar** depois da correção: `pnpm --filter mobile typecheck`,
   `pnpm --filter mobile test` e `npx expo export --platform web`.
3. **Opcional — `_screens` rotável:** mover os componentes para fora de `app/`
   para eliminar as URLs `/_screens/...`, o que muda o padrão documentado.
4. **Opcional — código órfão:** `src/lib/envelope.ts` + `envelope.test.ts` e os
   plugins `expo-secure-store`/`expo-notifications` em `app.json` já não são
   usados por nenhum ecrã oficial.
5. **Commits/push** não foram autorizados; tudo está no working tree.

---

## 9. Ficheiros-chave

| Caminho | Papel |
|---|---|
| `apps/mobile/app/_layout.tsx` | Root layout (fontes + Stack + StatusBar) |
| `apps/mobile/app/index.tsx` | Redirect para `/client/c01` |
| `apps/mobile/app/{client,professional,business,admin}/` | 112 rotas finas oficiais |
| `apps/mobile/app/_screens/{client,professional,business,admin}/` | 112 ecrãs oficiais em JSX |
| `apps/mobile/src/components/design.tsx` | Kit visual dos ecrãs oficiais |
| `apps/mobile/src/design/screens/*.json` | 112 specs FigCraft (read-only) |
| `apps/mobile/src/design/registry.ts` | Registo tipado dos specs |
| `apps/mobile/src/design/routes.ts` | `routeFor(code)` / `designCodes` |
| `apps/mobile/src/design/icons.ts` | Ícones e imagem placeholder |
| `apps/mobile/tailwind.config.js` | Tokens; `darkMode: "class"` (fix NativeWind web) |
| `doc/arquitetura-telas.md` | Padrão, inventário, mapa de navegação |
| `docs/IMPLEMENTATION-LEDGER.md` | Decisões e verificações do MVP (API, mobile, admin) |

---

## 10. Regras para quem continuar

1. **FIGCRAFT é read-only.** Nunca escrever no protótipo.
2. **Só existem 112 telas.** Não criar ecrãs, rotas ou fluxos novos sem pedido
   explícito do utilizador.
3. **Não adicionar dependências** nem alterar a API para implementar o guia.
4. Texto visível vem dos specs; navegação vem de `routeFor()`.
5. Um ecrã = um componente em `_screens/<grupo>/` + uma rota fina de uma linha.
6. O utilizador escreve em português; responder em português.
7. Antes de remover ou reescrever, confirmar com o utilizador — as alterações
   atuais estão no working tree e não foram commitadas.
