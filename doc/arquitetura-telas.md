# Arquitetura das telas Ngala boba — padrão `app/_screens`

> Este documento substitui o antigo `doc/prompt.md` (que descrevia a rota genérica
> `/design/[code]`). Essa abordagem foi rejeitada: as telas devem ser componentes React
> Native normais, com JSX próprio, exactamente como `book`, `bookings`, `providers`, etc.

---

## 1. O que estava errado

A implementação anterior punha as 112 telas atrás de uma única rota dinâmica
`app/design/[code].tsx` e renderizava JSON com posicionamento absoluto
(`FigcraftScreen`). Isso produz "telas de dados", não telas de aplicação: não há
JSX por tela, não há composição com `Screen`/`Card`/`Button`, e a navegação fica
presa a códigos em vez de caminhos de router.

**Nova regra:** cada tela é um componente com JSX escrito à mão. O JSON do FIGCRAFT
passa a ser apenas a fonte de textos, imagens e cores de referência — nunca o layout.

---

## 2. Estado actual do repositório

- O commit actual é `ff3dbc6 chore: remove apps admin e mobile e configuração local do MCP`.
  `apps/mobile` não existe no working tree.
- A base com a stack (Expo ~58, React Native 0.88.1, Expo Router, NativeWind 4,
  TanStack Query, Zustand), as rotas ligadas à API, os 112 specs, tokens, fontes e
  ícones está no commit `b97a9c7`.
- **Passo zero da implementação:** recuperar essa base (`git checkout b97a9c7 -- apps/mobile`)
  e aplicar a migração descrita aqui. Não recriar a app de novo nem adicionar dependências.
- O FIGCRAFT continua **somente leitura**: nenhuma página, frame, componente ou estilo
  pode ser criado, editado ou apagado lá.

---

## 3. Árvore-alvo

```text
apps/mobile/app/
├── _layout.tsx                      # root: fontes, QueryClient, SafeArea (inalterado)
├── _screens/                        # TODOS os componentes de tela (JSX real)
│   ├── app-entry.tsx                # antigo app/index.tsx
│   ├── auth/{otp,register}.tsx
│   ├── tabs/{discover,bookings,notifications,profile,requests}.tsx
│   ├── book-service.tsx             # antigo app/book/[serviceId].tsx
│   ├── booking-detail.tsx
│   ├── provider-profile.tsx
│   ├── request-detail.tsx
│   ├── request-new.tsx
│   ├── service-detail.tsx
│   ├── finance.tsx
│   ├── client/c01-....tsx ... c60-....tsx
│   ├── professional/p01-....tsx ... p24-....tsx
│   ├── business/e01-....tsx ... e12-....tsx
│   └── admin/a01-....tsx ... a16-....tsx
├── index.tsx                        # rota fina -> _screens/app-entry
├── auth/{otp,register}.tsx          # rotas finas
├── (tabs)/_layout.tsx               # layout de tabs (fica)
├── (tabs)/*.tsx                     # rotas finas -> _screens/tabs/*
├── book/[serviceId].tsx             # rota fina -> _screens/book-service
├── bookings/[id].tsx                # rota fina -> _screens/booking-detail
├── providers/[id].tsx               # rota fina -> _screens/provider-profile
├── requests/{new,[id]}.tsx          # rotas finas
├── services/[id].tsx                # rota fina
├── finance.tsx                      # rota fina
├── client/c01.tsx ... c60.tsx       # 60 rotas finas
├── professional/p01.tsx ... p24.tsx
├── business/e01.tsx ... e12.tsx
└── admin/a01.tsx ... a16.tsx
```

**Aviso técnico verificado:** nesta versão do Expo Router, ficheiros em `app/_screens/`
também entram no contexto de rotas (confirmado num export web: `./_screens/probe.tsx`
aparece no mapa). Estas URLs `/_screens/...` existem, mas não são linkadas e não são
usadas pela app. Decisão aprovada: manter `_screens` e aceitar essas rotas extras.

---

## 4. Contrato de um ecrã

### 4.1 Componente (`app/_screens/client/c07-home.tsx`)

```tsx
import { router } from "expo-router";
import { Image, Text, View } from "react-native";
import { Badge, Button, Card, Header, Screen } from "../../../src/components/ui";
import { designScreens } from "../../../src/design/registry";
import { routeFor } from "../../../src/design/routes";
import { colors } from "../../../src/design/tokens";

export default function ClientHomeScreen() {
  const spec = designScreens.C07; // textos/imagens de referência; NÃO é usado como layout

  return (
    <Screen>
      <Header title="ngala boba" subtitle="Estou aqui, em Luanda" />
      <Card onPress={() => router.push(routeFor("C08"))}>
        <Text className="text-[17px] font-semibold text-ink">Pesquisar serviços</Text>
      </Card>
    </Screen>
  );
}
```

Regras do componente:

1. Um `export default function <Nome>()` por ficheiro; nome em `PascalCase`.
2. Ficheiros em `kebab-case`, com o código no início (`c07-home.tsx`).
3. Usar `Screen`, `Header`, `Button`, `Field`, `Card`, `Money`, `Badge`, `Rating`,
   `EmptyState`, `ErrorState`, `Loading`, `BackLink`, `Divider` de `src/components/ui.tsx`.
4. **Não** usar posicionamento absoluto, escala 390 px, `FigcraftScreen` nem `transform`.
5. Cores e fontes vêm de `src/design/tokens.ts` / classes NativeWind (`text-ink`,
   `bg-primary`, `bg-canvas`, `rounded-card`).
6. Ícones: PNGs em `assets/design/icons/`; a única foto é `assets/design/placeholder.png`.
7. O texto visível deve vir do spec (`spec.nodes[].s`) sempre que existir — é assim que
   se garante fidelidade sem copiar o layout absoluto.
8. Nada de API, pagamento, upload ou chat funcional nas telas do guia. Os ecrãs
   ligados à API mantêm exactamente os hooks que já tinham.

### 4.2 Rota fina (`app/client/c07.tsx`)

```tsx
export { default } from "../_screens/client/c07-home";
```

Uma linha. Para rotas com parâmetros o mesmo padrão serve:

```tsx
// app/book/[serviceId].tsx
export { default } from "../_screens/book-service";
```

O `useLocalSearchParams()` continua dentro do componente em `_screens`.

### 4.3 Navegação (`src/design/routes.ts`)

```ts
import type { Href } from "expo-router";

const paths: Record<string, string> = {
  C: "client", P: "professional", E: "business", A: "admin",
};

export function routeFor(code: string): Href {
  const group = paths[code[0].toUpperCase()];
  if (!group) throw new Error(`Código de tela desconhecido: ${code}`);
  return `/${group}/${code.toLowerCase()}` as Href;
}
```

Os campos `to` dos specs continuam intactos como documentação dos 543 links;
o código usa `routeFor("C08")`, nunca uma string `/design/c08`.

---

## 5. Inventário e mapeamento das 112 telas

`h` = altura do frame no FIGCRAFT; `camadas` = nº de nós de referência.

### Cliente (C01–C60)

| Cód. | Nome | Papel | Rota pública | Componente em `_screens` | h | camadas |
| --- | --- | --- | --- | --- | ---: | ---: |
| C01 | Bem-vindo | Cliente | `/client/c01` | `client/c01-bem-vindo.tsx` | 902 | 15 |
| C02 | Como queres usar? | Cliente | `/client/c02` | `client/c02-como-queres-usar.tsx` | 844 | 29 |
| C03 | Iniciar sessão | Cliente | `/client/c03` | `client/c03-iniciar-sesso.tsx` | 844 | 20 |
| C04 | Criar conta | Cliente | `/client/c04` | `client/c04-criar-conta.tsx` | 844 | 25 |
| C05 | Verificar e-mail | Cliente | `/client/c05` | `client/c05-verificar-e-mail.tsx` | 844 | 21 |
| C06 | A tua localização | Cliente | `/client/c06` | `client/c06-a-tua-localizao.tsx` | 844 | 25 |
| C07 | ngala boba | Cliente | `/client/c07` | `client/c07-ngala-boba.tsx` | 955 | 56 |
| C08 | Pesquisar | Cliente | `/client/c08` | `client/c08-pesquisar.tsx` | 847 | 52 |
| C09 | Categorias | Cliente | `/client/c09` | `client/c09-categorias.tsx` | 844 | 55 |
| C10 | Resultados | Cliente | `/client/c10` | `client/c10-resultados.tsx` | 880 | 52 |
| C11 | Ana Manuel | Cliente | `/client/c11` | `client/c11-ana-manuel.tsx` | 917 | 28 |
| C12 | Estúdio Raiz | Cliente | `/client/c12` | `client/c12-estdio-raiz.tsx` | 901 | 33 |
| C13 | Portefólio e avaliações | Cliente | `/client/c13` | `client/c13-porteflio-e-avaliaes.tsx` | 844 | 24 |
| C14 | Detalhes do serviço | Cliente | `/client/c14` | `client/c14-detalhes-do-servio.tsx` | 865 | 23 |
| C15 | Data e horário | Cliente | `/client/c15` | `client/c15-data-e-horrio.tsx` | 892 | 123 |
| C16 | Resumo da reserva | Cliente | `/client/c16` | `client/c16-resumo-da-reserva.tsx` | 844 | 36 |
| C17 | Pagamento | Cliente | `/client/c17` | `client/c17-pagamento.tsx` | 844 | 30 |
| C18 | Reserva confirmada | Cliente | `/client/c18` | `client/c18-reserva-confirmada.tsx` | 844 | 33 |
| C19 | Publicar um pedido | Cliente | `/client/c19` | `client/c19-publicar-um-pedido.tsx` | 844 | 30 |
| C20 | Preferências do pedido | Cliente | `/client/c20` | `client/c20-preferncias-do-pedido.tsx` | 844 | 30 |
| C21 | Rever e publicar | Cliente | `/client/c21` | `client/c21-rever-e-publicar.tsx` | 844 | 26 |
| C22 | Os meus pedidos | Cliente | `/client/c22` | `client/c22-os-meus-pedidos.tsx` | 844 | 41 |
| C23 | Comparar propostas | Cliente | `/client/c23` | `client/c23-comparar-propostas.tsx` | 844 | 26 |
| C24 | Conversa com Ana | Cliente | `/client/c24` | `client/c24-conversa-com-ana.tsx` | 844 | 44 |
| C25 | As minhas reservas | Cliente | `/client/c25` | `client/c25-as-minhas-reservas.tsx` | 844 | 41 |
| C26 | Detalhes da reserva | Cliente | `/client/c26` | `client/c26-detalhes-da-reserva.tsx` | 860 | 34 |
| C27 | Favoritos | Cliente | `/client/c27` | `client/c27-favoritos.tsx` | 844 | 45 |
| C28 | Notificações | Cliente | `/client/c28` | `client/c28-notificaes.tsx` | 844 | 47 |
| C29 | O meu perfil | Cliente | `/client/c29` | `client/c29-o-meu-perfil.tsx` | 844 | 51 |
| C30 | Definições | Cliente | `/client/c30` | `client/c30-definies.tsx` | 844 | 41 |
| C31 | Avaliar serviço | Cliente | `/client/c31` | `client/c31-avaliar-servio.tsx` | 844 | 22 |
| C32 | Histórico | Cliente | `/client/c32` | `client/c32-histrico.tsx` | 844 | 42 |
| C33 | Filtros | Cliente | `/client/c33` | `client/c33-filtros.tsx` | 924 | 41 |
| C34 | Sem resultados | Cliente | `/client/c34` | `client/c34-sem-resultados.tsx` | 844 | 36 |
| C35 | Sem ligação | Cliente | `/client/c35` | `client/c35-sem-ligao.tsx` | 844 | 17 |
| C36 | Código inválido | Cliente | `/client/c36` | `client/c36-cdigo-invlido.tsx` | 844 | 24 |
| C37 | Cancelar reserva | Cliente | `/client/c37` | `client/c37-cancelar-reserva.tsx` | 844 | 31 |
| C38 | Reserva cancelada | Cliente | `/client/c38` | `client/c38-reserva-cancelada.tsx` | 844 | 22 |
| C39 | Comprovativo | Cliente | `/client/c39` | `client/c39-comprovativo.tsx` | 844 | 29 |
| C40 | Pagamento não concluído | Cliente | `/client/c40` | `client/c40-pagamento-no-concludo.tsx` | 844 | 18 |
| C41 | Editar perfil | Cliente | `/client/c41` | `client/c41-editar-perfil.tsx` | 844 | 29 |
| C42 | Ajuda e apoio | Cliente | `/client/c42` | `client/c42-ajuda-e-apoio.tsx` | 844 | 32 |
| C43 | Contratar proposta | Cliente | `/client/c43` | `client/c43-contratar-proposta.tsx` | 844 | 35 |
| C44 | Confirmar no Multicaixa | Cliente | `/client/c44` | `client/c44-confirmar-no-multicaixa.tsx` | 844 | 24 |
| C45 | Proposta contratada | Cliente | `/client/c45` | `client/c45-proposta-contratada.tsx` | 844 | 26 |
| C46 | Confirmar contratação | Cliente | `/client/c46` | `client/c46-confirmar-contratao.tsx` | 844 | 23 |
| C47 | Mensagens | Cliente | `/client/c47` | `client/c47-mensagens.tsx` | 844 | 37 |
| C48 | A carregar serviços | Cliente | `/client/c48` | `client/c48-a-carregar-servios.tsx` | 844 | 28 |
| C49 | Ainda sem reservas | Cliente | `/client/c49` | `client/c49-ainda-sem-reservas.tsx` | 844 | 13 |
| C50 | Ainda sem propostas | Cliente | `/client/c50` | `client/c50-ainda-sem-propostas.tsx` | 844 | 19 |
| C51 | Reagendar reserva | Cliente | `/client/c51` | `client/c51-reagendar-reserva.tsx` | 844 | 28 |
| C52 | Reserva reagendada | Cliente | `/client/c52` | `client/c52-reserva-reagendada.tsx` | 844 | 19 |
| C53 | Pedido de apoio enviado | Cliente | `/client/c53` | `client/c53-pedido-de-apoio-enviado.tsx` | 844 | 15 |
| C54 | Reserva ao domicílio | Cliente | `/client/c54` | `client/c54-reserva-ao-domiclio.tsx` | 844 | 25 |
| C55 | Reservas · Após reagendar | Cliente | `/client/c55` | `client/c55-reservas---aps-reagendar.tsx` | 844 | 41 |
| C56 | Detalhes · Após reagendar | Cliente | `/client/c56` | `client/c56-detalhes---aps-reagendar.tsx` | 844 | 30 |
| C57 | Conversa · Após reagendar | Cliente | `/client/c57` | `client/c57-conversa---aps-reagendar.tsx` | 856 | 44 |
| C58 | Histórico · Após cancelar | Cliente | `/client/c58` | `client/c58-histrico---aps-cancelar.tsx` | 923 | 46 |
| C59 | Reservas · Após cancelar | Cliente | `/client/c59` | `client/c59-reservas---aps-cancelar.tsx` | 844 | 18 |
| C60 | Detalhes · Após cancelar | Cliente | `/client/c60` | `client/c60-detalhes---aps-cancelar.tsx` | 844 | 30 |

### Profissional (P01–P24)

| Cód. | Nome | Papel | Rota pública | Componente em `_screens` | h | camadas |
| --- | --- | --- | --- | --- | ---: | ---: |
| P01 | Ngala boba · Profissional | Profissional | `/professional/p01` | `professional/p01-ngala-boba---profissional.tsx` | 847 | 15 |
| P02 | Configurar perfil | Profissional | `/professional/p02` | `professional/p02-configurar-perfil.tsx` | 844 | 33 |
| P03 | Verificar identidade | Profissional | `/professional/p03` | `professional/p03-verificar-identidade.tsx` | 844 | 29 |
| P04 | Perfil em análise | Profissional | `/professional/p04` | `professional/p04-perfil-em-anlise.tsx` | 844 | 22 |
| P05 | O meu negócio | Profissional | `/professional/p05` | `professional/p05-o-meu-negcio.tsx` | 844 | 48 |
| P06 | Os meus serviços | Profissional | `/professional/p06` | `professional/p06-os-meus-servios.tsx` | 844 | 41 |
| P07 | Editar serviço | Profissional | `/professional/p07` | `professional/p07-editar-servio.tsx` | 844 | 32 |
| P08 | O meu portefólio | Profissional | `/professional/p08` | `professional/p08-o-meu-porteflio.tsx` | 844 | 20 |
| P09 | Disponibilidade | Profissional | `/professional/p09` | `professional/p09-disponibilidade.tsx` | 865 | 46 |
| P10 | Pedidos na tua zona | Profissional | `/professional/p10` | `professional/p10-pedidos-na-tua-zona.tsx` | 844 | 44 |
| P11 | Detalhes do pedido | Profissional | `/professional/p11` | `professional/p11-detalhes-do-pedido.tsx` | 844 | 21 |
| P12 | Criar proposta | Profissional | `/professional/p12` | `professional/p12-criar-proposta.tsx` | 844 | 29 |
| P13 | As minhas propostas | Profissional | `/professional/p13` | `professional/p13-as-minhas-propostas.tsx` | 844 | 43 |
| P14 | A minha agenda | Profissional | `/professional/p14` | `professional/p14-a-minha-agenda.tsx` | 844 | 47 |
| P15 | Detalhes da reserva | Profissional | `/professional/p15` | `professional/p15-detalhes-da-reserva.tsx` | 844 | 32 |
| P16 | Conversa com Joana | Profissional | `/professional/p16` | `professional/p16-conversa-com-joana.tsx` | 844 | 25 |
| P17 | Rendimentos | Profissional | `/professional/p17` | `professional/p17-rendimentos.tsx` | 844 | 47 |
| P18 | Levantar saldo | Profissional | `/professional/p18` | `professional/p18-levantar-saldo.tsx` | 844 | 32 |
| P19 | As minhas avaliações | Profissional | `/professional/p19` | `professional/p19-as-minhas-avaliaes.tsx` | 844 | 25 |
| P20 | Perfil profissional | Profissional | `/professional/p20` | `professional/p20-perfil-profissional.tsx` | 858 | 54 |
| P21 | Adicionar ao portefólio | Profissional | `/professional/p21` | `professional/p21-adicionar-ao-porteflio.tsx` | 844 | 18 |
| P22 | Bloquear período | Profissional | `/professional/p22` | `professional/p22-bloquear-perodo.tsx` | 844 | 25 |
| P23 | Levantamento solicitado | Profissional | `/professional/p23` | `professional/p23-levantamento-solicitado.tsx` | 844 | 25 |
| P24 | Histórico de serviços | Profissional | `/professional/p24` | `professional/p24-histrico-de-servios.tsx` | 844 | 43 |

### Estabelecimento (E01–E12)

| Cód. | Nome | Papel | Rota pública | Componente em `_screens` | h | camadas |
| --- | --- | --- | --- | --- | ---: | ---: |
| E01 | Registar estabelecimento | Estabelecimento | `/business/e01` | `business/e01-registar-estabelecimento.tsx` | 844 | 30 |
| E02 | Estúdio Raiz | Estabelecimento | `/business/e02` | `business/e02-estdio-raiz.tsx` | 844 | 47 |
| E03 | Gestão do espaço | Estabelecimento | `/business/e03` | `business/e03-gesto-do-espao.tsx` | 858 | 54 |
| E04 | Equipa | Estabelecimento | `/business/e04` | `business/e04-equipa.tsx` | 844 | 48 |
| E05 | Convidar profissional | Estabelecimento | `/business/e05` | `business/e05-convidar-profissional.tsx` | 844 | 25 |
| E06 | Catálogo de serviços | Estabelecimento | `/business/e06` | `business/e06-catlogo-de-servios.tsx` | 844 | 43 |
| E07 | Agenda da equipa | Estabelecimento | `/business/e07` | `business/e07-agenda-da-equipa.tsx` | 844 | 46 |
| E08 | Reserva do espaço | Estabelecimento | `/business/e08` | `business/e08-reserva-do-espao.tsx` | 844 | 35 |
| E09 | Pedidos e propostas | Estabelecimento | `/business/e09` | `business/e09-pedidos-e-propostas.tsx` | 844 | 38 |
| E10 | Proposta do espaço | Estabelecimento | `/business/e10` | `business/e10-proposta-do-espao.tsx` | 844 | 29 |
| E11 | Indicadores e saldo | Estabelecimento | `/business/e11` | `business/e11-indicadores-e-saldo.tsx` | 844 | 48 |
| E12 | Disponibilidade da equipa | Estabelecimento | `/business/e12` | `business/e12-disponibilidade-da-equipa.tsx` | 844 | 46 |

### Administração (A01–A16)

| Cód. | Nome | Papel | Rota pública | Componente em `_screens` | h | camadas |
| --- | --- | --- | --- | --- | ---: | ---: |
| A01 | Operações Ngala boba | Administração | `/admin/a01` | `admin/a01-operaes-ngala-boba.tsx` | 844 | 49 |
| A02 | Utilizadores | Administração | `/admin/a02` | `admin/a02-utilizadores.tsx` | 982 | 61 |
| A03 | Profissionais | Administração | `/admin/a03` | `admin/a03-profissionais.tsx` | 844 | 43 |
| A04 | Estabelecimentos | Administração | `/admin/a04` | `admin/a04-estabelecimentos.tsx` | 844 | 41 |
| A05 | Categorias e serviços | Administração | `/admin/a05` | `admin/a05-categorias-e-servios.tsx` | 844 | 47 |
| A06 | Verificações | Administração | `/admin/a06` | `admin/a06-verificaes.tsx` | 844 | 38 |
| A07 | Analisar verificação | Administração | `/admin/a07` | `admin/a07-analisar-verificao.tsx` | 844 | 31 |
| A08 | Reservas da plataforma | Administração | `/admin/a08` | `admin/a08-reservas-da-plataforma.tsx` | 844 | 44 |
| A09 | Moderação e denúncias | Administração | `/admin/a09` | `admin/a09-moderao-e-denncias.tsx` | 844 | 43 |
| A10 | Comissões e taxas | Administração | `/admin/a10` | `admin/a10-comisses-e-taxas.tsx` | 844 | 47 |
| A11 | Relatórios | Administração | `/admin/a11` | `admin/a11-relatrios.tsx` | 844 | 58 |
| A12 | Analisar denúncia | Administração | `/admin/a12` | `admin/a12-analisar-denncia.tsx` | 844 | 28 |
| A13 | Verificação aprovada | Administração | `/admin/a13` | `admin/a13-verificao-aprovada.tsx` | 844 | 15 |
| A14 | Pedir correcção | Administração | `/admin/a14` | `admin/a14-pedir-correco.tsx` | 844 | 20 |
| A15 | Rever regras | Administração | `/admin/a15` | `admin/a15-rever-regras.tsx` | 844 | 23 |
| A16 | Denúncia resolvida | Administração | `/admin/a16` | `admin/a16-denncia-resolvida.tsx` | 844 | 15 |

---

## 6. Mapa de navegação (543 links)

Lista de destinos únicos extraída dos campos `to`. Para cada destino, chamar
`routeFor(destino)` — por exemplo `C07 → C08` vira `router.push(routeFor("C08"))`.
Self-links representam tabs/estados internos e devem ser mantidos.

```text
A01: A01 A02 A06 A09 A11      A02: A01 A02 A03 A04 A05 A06 A08 A10 A11
A03: A01 A02 A06 A07 A11      A04: A01 A02 A06 A11
A05: A01 A02 A06 A11          A06: A01 A02 A06 A07 A11
A07: A06 A13 A14              A08: A01 A02 A06 A11
A09: A01 A02 A06 A11 A12      A10: A01 A02 A06 A11 A15
A11: A01 A02 A06 A11          A12: A09 A16
A13: A06                      A14: A06 A07
A15: A10                      A16: A09

C01: C02 C03                  C02: C01 C04
C03: C01 C04 C05              C04: C02 C05
C05: C03 C06                  C06: C05 C07
C07: C07 C08 C11 C19 C22 C25 C28 C29 C47
C08: C07 C09 C10 C22 C25 C29 C47
C09: C07 C08 C10 C22 C25 C29 C47
C10: C07 C08 C11 C12 C22 C25 C29 C33 C47
C11: C10 C13 C14 C24          C12: C10 C11 C12 C14
C13: C11                      C14: C11 C12 C15
C15: C14 C16                  C16: C12 C15 C17
C17: C16 C44                  C18: C12 C24 C25 C26
C19: C07 C20                  C20: C19 C21
C21: C19 C20 C22              C22: C07 C19 C22 C23 C25 C29 C47
C23: C22 C24 C43              C24: C07 C22 C24 C25 C26 C29 C47
C25: C07 C22 C25 C26 C29 C32 C47
C26: C12 C15 C24 C25 C37 C39 C51
C27: C07 C10 C11 C12 C22 C25 C29 C47
C28: C07 C22 C24 C25 C26 C29 C31 C47
C29: C07 C22 C25 C27 C28 C29 C30 C39 C41 C42 C47
C30: C03 C29 C42              C31: C32
C32: C07 C10 C22 C25 C29 C31 C47
C33: C08 C10
C34: C06 C07 C08 C19 C22 C25 C29 C33 C47
C35: C07                      C36: C03 C05 C06
C37: C26 C38                  C38: C10 C58 C59
C39: C26                      C40: C15 C17
C41: C29                      C42: C26 C29 C39 C53
C43: C23 C46                  C44: C17 C18 C40
C45: C22 C54                  C46: C43 C45
C47: C07 C22 C24 C25 C29 C42 C47
C48: C07                      C49: C07 C10
C50: C21 C22                  C51: C26 C52
C52: C25 C55                  C53: C07 C42
C54: C22
C55: C07 C22 C29 C32 C47 C55 C56
C56: C12 C15 C39 C55 C57
C57: C07 C22 C24 C29 C47 C55 C56
C58: C07 C10 C22 C29 C31 C47 C59 C60
C59: C07 C10 C58              C60: C12 C15 C39 C58 C59

E01: E03
E02: E02 E03 E04 E07 E08 E09 E11
E03: E01 E02 E03 E04 E06 E07 E09 E11 E12
E04: E02 E03 E04 E05 E07 E11 E12
E05: E04                      E06: E02 E03 E04 E07 E11
E07: E02 E03 E04 E07 E08 E11 E12
E08: E04 E07                  E09: E02 E03 E04 E07 E10 E11
E10: E09                      E11: E02 E03 E04 E07 E11
E12: E02 E03 E04 E07 E11

P01: P02 P05                  P02: P01 P03
P03: P02 P04                  P04: P02 P06 P20
P05: P05 P06 P10 P14 P15 P17 P20
P06: P05 P07 P08 P10 P14 P17 P20
P07: P06                      P08: P20 P21
P09: P05 P10 P14 P17 P20 P22
P10: P05 P10 P11 P13 P14 P17 P20
P11: P10 P12                  P12: P11 P13
P13: P05 P10 P14 P17 P20
P14: P05 P09 P10 P14 P15 P17 P20 P24
P15: P14 P16                  P16: P15 P16
P17: P05 P10 P14 P17 P18 P20 P24
P18: P17 P23                  P19: P20
P20: P02 P03 P05 P06 P08 P10 P14 P17 P18 P19 P20
P21: P08                      P22: P09
P23: P17 P24                  P24: P05 P10 P14 P17 P20
```

Nota: os `dest` de prototipagem do FIGCRAFT são pouco fiáveis (512 de 519 apontam
para nós que não são telas). A codificação veio dos rótulos `[Cxx]/[Pxx]/[Exx]/[Axx]`
nos nomes das camadas — é essa a fonte usada acima.

---

## 7. Migração das telas existentes

Todas as telas existentes passam ao mesmo padrão. A lógica (queries, mutations,
store, estado local) **vai junto** para o componente; a rota fica com uma linha.

| Rota actual | Componente em `_screens` | Observação |
| --- | --- | --- |
| `app/index.tsx` | `app-entry.tsx` | Manter o botão de entrada, agora apontando para `/client/c01`. |
| `app/auth/otp.tsx` | `auth/otp.tsx` | Inalterado excepto caminhos de import. |
| `app/auth/register.tsx` | `auth/register.tsx` | Idem. |
| `app/(tabs)/index.tsx` | `tabs/discover.tsx` | `(tabs)/_layout.tsx` continua como layout. |
| `app/(tabs)/bookings.tsx` | `tabs/bookings.tsx` | Idem. |
| `app/(tabs)/notifications.tsx` | `tabs/notifications.tsx` | Idem. |
| `app/(tabs)/profile.tsx` | `tabs/profile.tsx` | Idem. |
| `app/(tabs)/requests.tsx` | `tabs/requests.tsx` | Idem. |
| `app/book/[serviceId].tsx` | `book-service.tsx` | Todo o fluxo de pagamento continua no componente. |
| `app/bookings/[id].tsx` | `booking-detail.tsx` | Mantém queries e mutations. |
| `app/providers/[id].tsx` | `provider-profile.tsx` | Mantém `useLocalSearchParams`. |
| `app/requests/[id].tsx` | `request-detail.tsx` | Idem. |
| `app/requests/new.tsx` | `request-new.tsx` | Idem. |
| `app/services/[id].tsx` | `service-detail.tsx` | Idem. |
| `app/finance.tsx` | `finance.tsx` | Idem. |
| `app/design/[code].tsx` | — | **Eliminar.** |

Atenção aos caminhos de import: em `_screens/<ficheiro>.tsx` o caminho para `src`
é `../../src/...`; em `_screens/<grupo>/<ficheiro>.tsx` é `../../../src/...`.

`src/components/FigcraftScreen.tsx` deixa de ser usado pelas rotas e deve ser
eliminado quando o último import desaparecer. `src/design/screens/*.json` e
`src/design/registry.ts` ficam como fonte de conteúdos e para os testes.

---

## 8. Fases de implementação

1. **Recuperar a base** do commit `b97a9c7` para `apps/mobile`.
2. **Criar `src/design/routes.ts`** com `routeFor()` e um teste pequeno que verifique
   os quatro grupos e os 112 códigos.
3. **Migrar as telas existentes** (secção 7), uma por uma, com `typecheck` a cada lote.
4. **Criar as 112 telas do guia** em `app/_screens/<grupo>/`, usando os textos e
   imagens dos specs. Começar por C01–C06, C07–C18, P01–P24, E01–E12, A01–A16,
   e depois C19–C60 (incluindo estados vazios/erro/confirmação).
5. **Criar as 112 rotas finas** em `app/<grupo>/<codigo>.tsx`.
6. **Trocar a navegação** nos componentes por `routeFor()`, preservando os 543 links.
7. **Eliminar** `app/design/[code].tsx` e `FigcraftScreen.tsx`; actualizar o botão
   em `app/index.tsx` (via `_screens/app-entry.tsx`).
8. **Verificar** com os comandos da secção 9.

Estados que não podem faltar: C34 (sem resultados), C35 (sem ligação), C36 (código
inválido), C40 (pagamento não concluído), C48 (a carregar), C49/C50 (vazios),
C37/C38/C51–C60 (cancelar/reagendar), A07/A12/A14/A15 (moderação),
C18/C38/C45/C52/C53/A13/A16/P23 (confirmação).

---

## 9. Critérios de aceitação

```bash
pnpm --filter mobile typecheck
pnpm --filter mobile lint
pnpm --filter mobile test
pnpm --filter mobile exec expo export --platform web --output-dir /tmp/opencode/expo-web-check
```

1. `app/_screens/` contém um componente por tela (112 do guia + 15 existentes).
2. Cada rota pública em `app/` é um ficheiro de uma linha (`export { default } ...`).
3. Não existe `app/design/`, nem qualquer import de `FigcraftScreen`.
4. Os 543 links usam `routeFor()` e apontam para rotas existentes.
5. Nenhuma rota/API antiga mudou de comportamento; nenhuma dependência nova.
6. Nenhuma alteração ao FIGCRAFT.

**Nota de ambiente:** `expo-splash-screen` está declarado mas sem módulo instalado;
o export directo falha com `Failed to resolve plugin for module "expo-splash-screen"`.
Para validar o bundle, remover temporariamente o plugin do `app.json`, exportar e
restaurar o ficheiro.

---

## 10. Fora de escopo

Escrever lógica de negócio nova, pagamento real, Multicaixa, chat em tempo real,
upload, notificações push, refactor da arquitectura, trocar Expo Router/NativeWind,
melhorar textos ou cores "por iniciativa própria", e qualquer escrita no FIGCRAFT.
