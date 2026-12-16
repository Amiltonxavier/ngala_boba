# Regras.md

# Regras e Padrões de Desenvolvimento

## 1. Objectivo

Este documento define as convenções, regras e boas práticas que devem ser seguidas durante o desenvolvimento da aplicação.

O objectivo é manter uma base de código:

- Organizada, consistente e de fácil manutenção.
- Modular, reutilizável e escalável.
- Com componentes pequenos e responsabilidades bem definidas.
- Com tipagem rigorosa através de TypeScript.
- Sem duplicação desnecessária de código.
- Fácil de compreender por outros programadores e agentes de IA.

**Regra principal:** antes de implementar qualquer funcionalidade, analisa a estrutura existente e reutiliza os padrões e componentes já disponíveis no projecto.

---

## 2. Convenções de nomenclatura

### 2.1. Ficheiros e pastas

Utilizar sempre `kebab-case` para nomes de ficheiros e pastas.

Exemplos:

```text
user-profile.tsx
use-auth.ts
date-utils.ts
event-details/
components/
hooks/
```

Evitar:

```text
UserProfile.tsx
userProfile.tsx
useAuth.ts
DateUtils.ts
```

### 2.2. Variáveis e funções

Utilizar `camelCase`.

```ts
const userName = "Amilton";

function getUserProfile() {}

const handleSubmit = () => {};
```

### 2.3. Componentes e tipos

Utilizar `PascalCase`.

```tsx
export function UserProfile() {}

export type UserProfileProps = {};

export interface User {
  id: string;
  name: string;
}
```

### 2.4. Constantes

Utilizar `UPPER_SNAKE_CASE` para constantes globais e valores partilhados.

```ts
export const API_BASE_URL = "/api";

export const EVENT_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;
```

### 2.5. Hooks

Todos os hooks personalizados devem começar por `use`.

```ts
use-auth.ts
use-selected.ts
use-event-filters.ts
```

---

## 3. Exports e organização dos módulos

Preferir sempre `named exports` em vez de `default exports`, especialmente em componentes, hooks, utils, helpers e serviços.

Preferido:

```tsx
export function UserCard() {
  return null;
}
```

Evitar:

```tsx
export default function UserCard() {
  return null;
}
```

O objectivo é facilitar a identificação, importação e manutenção dos módulos.

### 3.1. Barrel exports

Sempre que existir um conjunto de componentes, hooks ou utilitários relacionados, utilizar um ficheiro `index.ts` para centralizar as exportações.

Exemplo:

```text
components/
├── user-card.tsx
├── user-avatar.tsx
├── user-status.tsx
└── index.ts
```

```ts
export { UserCard } from "./user-card";
export { UserAvatar } from "./user-avatar";
export { UserStatus } from "./user-status";
```

Evitar criar barrel exports desnecessários em todos os níveis da aplicação.

---

## 4. Princípios de arquitectura e Clean Code

### 4.1. Single Responsibility Principle

Cada componente, hook, função ou módulo deve ter uma única responsabilidade principal.

Um componente não deve concentrar:
- Requisições à API.
- Regras complexas de negócio.
- Gestão de múltiplos formulários.
- Tratamento de permissões.
- Lógica de apresentação de vários dialogs.
- Transformação de dados complexa.

Distribuir essas responsabilidades pelos módulos adequados.

### 4.2. Componentes pequenos

Criar componentes pequenos, simples e reutilizáveis.

Não criar componentes excessivamente grandes que fazem várias coisas.

Quando um componente começar a acumular responsabilidades, identificar as partes que podem ser extraídas para componentes ou hooks independentes.

Exemplo:

```text
event-details/
├── components/
│   ├── event-header.tsx
│   ├── event-information.tsx
│   ├── event-location.tsx
│   └── event-actions.tsx
├── hooks/
│   └── use-event-details.ts
└── event-details-screen.tsx
```

Não dividir componentes artificialmente. A extracção deve melhorar a legibilidade, reutilização ou separação de responsabilidades.

### 4.3. DRY — Don't Repeat Yourself

Evitar duplicação de código.

Antes de criar uma nova função, componente ou hook, verificar se já existe alguma implementação que resolva o mesmo problema.

Quando existir lógica repetida, avaliar a possibilidade de a centralizar num módulo reutilizável.

### 4.4. KISS — Keep It Simple

Preferir soluções simples e directas.

- Evitar abstrações desnecessárias.
- Evitar funções excessivamente genéricas.
- Não criar configurações complexas para problemas simples.
- Não adicionar dependências sem necessidade.
- Não implementar funcionalidades que não foram solicitadas.

### 4.5. Separação de responsabilidades

Separar claramente:

- Apresentação: componentes e layouts.
- Estado: hooks e stores.
- Dados: serviços e integração com API.
- Regras de negócio: funções e módulos de domínio.
- Validação: schemas e validadores.
- Utilitários: funções genéricas reutilizáveis.

---

## 5. Organização e reutilização de componentes

Antes de criar um componente, verificar se já existe uma implementação no projecto ou no design system.

### 5.1. Componentes partilhados

Componentes de utilização transversal devem ficar numa estrutura partilhada.

Exemplo:

```text
src/
├── components/
│   ├── ui/
│   ├── shared/
│   └── layouts/
```

Responsabilidades:

- `ui/`: componentes básicos e primitivos de interface.
- `shared/`: componentes reutilizáveis com alguma lógica de apresentação.
- `layouts/`: estruturas visuais partilhadas entre ecrãs.

### 5.2. Componentes específicos

Componentes utilizados exclusivamente por uma funcionalidade devem permanecer dentro do respectivo módulo.

Não colocar componentes específicos de eventos, utilizadores ou autenticação na pasta global sem necessidade.

### 5.3. Reutilização de componentes de listagem

Sempre que for necessário criar uma tabela, lista ou listagem com acções por registo:

1. Verificar se já existe um componente de listagem reutilizável.
2. Verificar se existe o hook `useSelected`.
3. Utilizar a implementação existente em vez de criar estados independentes para cada acção.
4. Manter os dialogs fora do ciclo de renderização dos registos.
5. Não duplicar lógica de selecção.

---

## 6. Hook useSelected — Gestão de selecção e acções

### Objectivo

O hook `useSelected<Item, Action>()` permite guardar o item seleccionado e a acção associada.

É especialmente útil para gerir acções de listagens, como visualizar, editar, eliminar ou gerir registos.

O hook não abre dialogs directamente. Apenas mantém o estado da selecção.

### API

```ts
const {
  isSelected,
  selectedItem,
  selectedAction,
  onSelect,
  clearSelection,
} = useSelected<Item, Action>();
```

- `isSelected`: indica se existe um item seleccionado.
- `selectedItem`: item seleccionado ou `null`.
- `selectedAction`: acção associada ou `null`.
- `onSelect(item, action?)`: selecciona um item e uma acção.
- `clearSelection()`: limpa a selecção.

### Definição das acções

Utilizar tipos explícitos e evitar `string` genérico.

```ts
export const EVENT_ACTIONS = {
  VIEW: "view",
  EDIT: "edit",
  DELETE: "delete",
} as const;

export type EventAction =
  (typeof EVENT_ACTIONS)[keyof typeof EVENT_ACTIONS];
```

### Padrão de utilização

O hook deve ficar dentro do componente da listagem quando a selecção for utilizada exclusivamente por esse componente.

```tsx
export function EventsList({ events }: EventsListProps) {
  const {
    isSelected,
    selectedItem,
    selectedAction,
    onSelect,
    clearSelection,
  } = useSelected<Event, EventAction>();

  return (
    <>
      {events.map((event) => (
        <EventListItem
          key={event.id}
          event={event}
          onView={() => onSelect(event, EVENT_ACTIONS.VIEW)}
          onEdit={() => onSelect(event, EVENT_ACTIONS.EDIT)}
          onDelete={() => onSelect(event, EVENT_ACTIONS.DELETE)}
        />
      ))}

      {isSelected && selectedItem && (
        <>
          {selectedAction === EVENT_ACTIONS.VIEW && (
            <ViewEventDialog
              event={selectedItem}
              onClose={clearSelection}
            />
          )}

          {selectedAction === EVENT_ACTIONS.EDIT && (
            <EditEventDialog
              event={selectedItem}
              onClose={clearSelection}
            />
          )}

          {selectedAction === EVENT_ACTIONS.DELETE && (
            <DeleteEventDialog
              event={selectedItem}
              onClose={clearSelection}
            />
          )}
        </>
      )}
    </>
  );
}
```

Os componentes apresentados são ilustrativos. Adaptar sempre à API real dos componentes existentes.

### Regras de utilização

1. Inspeccionar primeiro a implementação existente de `useSelected`.
2. Utilizar tipos explícitos para as entidades e acções.
3. Não criar vários estados para representar a mesma selecção.
4. Não renderizar um dialog por cada registo da listagem.
5. Renderizar os dialogs uma única vez, fora do ciclo de registos.
6. Limpar a selecção quando um dialog fechar.
7. Não utilizar o hook para acções globais sem entidade seleccionada, como criar um novo registo.
8. Não adicionar responsabilidades de API ou mutações ao hook.

---

## 7. Utilitários globais — Datas e horas

Criar um módulo universal de utilitários para centralizar todas as operações relacionadas com datas e horas.

**Não implementar funções isoladas de manipulação de datas e horas em componentes, hooks ou páginas quando a operação puder ser resolvida pelos utilitários partilhados.**

Estrutura recomendada:

```text
src/
└── shared/
    └── utils/
        ├── date-utils.ts
        ├── time-utils.ts
        ├── date-time-utils.ts
        └── index.ts
```

### Responsabilidades

`date-utils.ts`
- Formatar datas.
- Comparar datas.
- Verificar intervalos.
- Calcular diferenças entre datas.
- Validar datas.

`time-utils.ts`
- Formatar horas.
- Comparar horas.
- Converter unidades de tempo.
- Calcular duração.

`date-time-utils.ts`
- Combinar datas e horas.
- Calcular duração entre dois momentos.
- Validar intervalos de data e hora.
- Tratar horários que atravessam a meia-noite.

### Regras obrigatórias

1. Não duplicar lógica de datas e horas.
2. Utilizar sempre os utilitários existentes.
3. Evitar manipulação manual de strings de datas.
4. Definir um padrão consistente de armazenamento e serialização.
5. Considerar o fuso horário local e UTC conforme o contexto.
6. Evitar problemas de conversão de datas entre dispositivos.
7. Utilizar formatos de apresentação adequados ao idioma e região da aplicação.

Antes de adicionar uma nova função, verificar se já existe uma equivalente.

---

## 8. TypeScript e tipagem

Utilizar TypeScript em todo o projecto.

### Regras

- Evitar `any`.
- Não utilizar `@ts-ignore` para esconder problemas de tipagem.
- Preferir `unknown` quando o tipo ainda não é conhecido.
- Criar tipos e interfaces reutilizáveis.
- Evitar duplicação de tipos.
- Utilizar unions para estados e acções conhecidas.
- Utilizar `as const` para objectos de constantes.
- Tipar explicitamente as propriedades dos componentes.

Exemplo:

```ts
type UserStatus = "active" | "inactive" | "pending";

interface User {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
}
```

Não utilizar conversões de tipo para contornar erros que deveriam ser resolvidos correctamente.

---

## 9. React Native e Expo

### 9.1. Componentes nativos

Utilizar os componentes nativos do React Native sempre que forem adequados.

Exemplos:

- `View`
- `Text`
- `Pressable`
- `ScrollView`
- `FlatList`
- `TextInput`
- `KeyboardAvoidingView`
- `SafeAreaView` ou a solução de safe area adoptada pelo projecto.

Evitar substituir componentes nativos por implementações personalizadas sem necessidade.

### 9.2. Listagens

Para listas extensas, preferir `FlatList` em vez de `ScrollView` com `map`.

Utilizar correctamente:

- `keyExtractor`.
- `renderItem`.
- `ListEmptyComponent`.
- `ListHeaderComponent`.
- `ListFooterComponent`.

Evitar renderizações desnecessárias e funções recriadas sem necessidade em listas grandes.

### 9.3. Navegação

Centralizar e organizar as rotas de navegação.

- Respeitar a solução de navegação já adoptada.
- Evitar strings de rotas espalhadas pela aplicação.
- Tipar os parâmetros das rotas.
- Separar rotas públicas e privadas quando aplicável.
- Proteger ecrãs que exigem autenticação.
- Não colocar regras complexas de negócio dentro dos componentes de navegação.

### 9.4. Safe Areas e teclado

Todos os ecrãs devem considerar:

- Safe areas.
- Notch e barras de sistema.
- Teclado virtual.
- Diferentes tamanhos de ecrã.
- Orientação do dispositivo, quando aplicável.

Não assumir que a interface terá sempre as mesmas dimensões.

### 9.5. Responsividade

Criar interfaces adaptáveis a diferentes dispositivos.

Evitar dimensões fixas desnecessárias e utilizar os recursos de layout do React Native.

Testar pelo menos em diferentes dimensões de ecrã e plataformas suportadas.

### 9.6. Acessibilidade

Sempre que aplicável:

- Definir `accessibilityLabel`.
- Utilizar `accessibilityRole`.
- Garantir contraste adequado.
- Permitir áreas de toque suficientemente grandes.
- Não utilizar apenas cores para representar estados.
- Garantir compatibilidade com leitores de ecrã.

### 9.7. Plataforma

Quando existir comportamento específico para Android ou iOS, utilizar os mecanismos próprios do React Native, como `Platform.select` e `Platform.OS`.

Evitar duplicar ecrãs inteiros quando apenas uma pequena parte do comportamento é diferente.

---

## 10. Hooks personalizados

Criar hooks para encapsular lógica reutilizável ou lógica de estado que não pertence directamente à apresentação.

Exemplos:

```text
hooks/
├── use-auth.ts
├── use-debounce.ts
├── use-selected.ts
└── use-network-status.ts
```

### Regras

1. Um hook deve resolver um problema específico.
2. Evitar hooks excessivamente grandes.
3. Não colocar lógica de apresentação dentro de hooks.
4. Não duplicar estado que já existe numa store.
5. Respeitar as Rules of Hooks.
6. Utilizar nomes claros e descritivos.
7. Não criar hooks apenas para envolver uma função simples sem benefício real.

---

## 11. Formulários e validações

Utilizar a solução de formulários e validação adoptada pelo projecto.

Quando aplicável, preferir React Hook Form e Zod.

### Regras

- Separar schemas da apresentação.
- Centralizar validações reutilizáveis.
- Inferir os tipos a partir dos schemas.
- Evitar validações duplicadas entre campos.
- Manter os componentes de formulário pequenos.
- Tratar erros de validação de forma consistente.
- Não colocar toda a lógica de submissão dentro do componente visual.

Exemplo:

```ts
export const userSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
});

export type UserFormData = z.infer<typeof userSchema>;
```

Utilizar componentes de formulário reutilizáveis quando existirem.

---

## 12. API e gestão de dados

Centralizar a comunicação com a API.

Não realizar requisições HTTP directamente dentro de componentes visuais.

Estrutura sugerida:

```text
shared/
├── api/
│   ├── api-client.ts
│   └── api-endpoints.ts
└── services/
    └── user-service.ts
```

### Regras

1. Reutilizar o cliente HTTP existente.
2. Centralizar configurações de autenticação e headers.
3. Separar serviços de componentes.
4. Tipar respostas e parâmetros.
5. Tratar erros de forma consistente.
6. Evitar requisições duplicadas.
7. Utilizar a solução de cache e gestão de estado remoto adoptada no projecto.
8. Não guardar tokens ou credenciais em locais inseguros.
9. Utilizar variáveis de ambiente para configurações sensíveis.
10. Nunca colocar segredos ou credenciais no código do frontend.

---

## 13. Gestão de estado

Escolher a solução de estado de acordo com a necessidade.

- Estado local: `useState` e `useReducer`.
- Estado partilhado: Zustand ou a store adoptada.
- Estado remoto: TanStack Query, quando utilizado.
- Estado de formulários: React Hook Form, quando utilizado.

### Regras

- Não colocar tudo numa store global.
- Evitar estados duplicados.
- Não utilizar estado global para dados exclusivamente locais.
- Separar estado de interface de dados de negócio.
- Evitar efeitos secundários desnecessários.
- Não utilizar `useEffect` para calcular valores que podem ser derivados directamente do estado ou das propriedades.

---

## 14. Estilos e interface

Respeitar o design system e os padrões visuais existentes.

### Regras

- Reutilizar tokens de cores, espaçamentos e tipografia.
- Evitar valores visuais repetidos e espalhados.
- Manter consistência entre ecrãs.
- Não criar estilos globais desnecessários.
- Evitar componentes com estilos excessivamente complexos.
- Não utilizar gradientes sem necessidade ou indicação do design.
- Garantir estados de carregamento, vazio, erro e sucesso.
- Não utilizar emojis como substitutos de ícones da interface.

A interface deve manter uma aparência profissional, simples e consistente.

---

## 15. Performance

Ter em consideração o desempenho da aplicação, especialmente em dispositivos móveis.

### Regras

- Evitar renderizações desnecessárias.
- Utilizar `FlatList` para listagens extensas.
- Optimizar imagens e respectivos tamanhos.
- Evitar cálculos pesados durante a renderização.
- Utilizar `useMemo` e `useCallback` quando existir um benefício concreto.
- Evitar dependências desnecessárias.
- Limpar subscrições e listeners quando deixarem de ser necessários.
- Evitar carregar funcionalidades pesadas antes de serem necessárias.
- Não utilizar optimizações prematuras que prejudiquem a legibilidade.

---

## 16. Tratamento de erros e estados

Todas as funcionalidades que dependam de operações assíncronas devem considerar os respectivos estados.

- Loading.
- Success.
- Error.
- Empty.
- Disabled.

Não deixar operações sem tratamento de erros.

Evitar mensagens técnicas directamente apresentadas ao utilizador.

Utilizar um mecanismo centralizado de mensagens e feedback quando existir.

Não utilizar `console.log` para debugging em código de produção.

---

## 17. Segurança

- Nunca colocar tokens, passwords ou credenciais no código.
- Não guardar informações sensíveis em armazenamento inseguro.
- Validar dados recebidos de fontes externas.
- Não confiar exclusivamente nas validações do frontend.
- Proteger rotas e funcionalidades privadas.
- Evitar expor informações sensíveis em logs.
- Utilizar os mecanismos seguros de armazenamento disponibilizados pela plataforma quando necessário.
- Não incluir ficheiros `.env` no repositório.

A validação e autorização definitivas devem ser garantidas pelo backend.

---

## 18. Testes e qualidade

Criar testes para funcionalidades importantes.

Dar prioridade a:

- Funções utilitárias.
- Regras de negócio.
- Hooks personalizados.
- Validações.
- Componentes com comportamentos relevantes.
- Fluxos de autenticação e operações críticas.

Utilizar as ferramentas de testes já configuradas no projecto.

Antes de concluir uma implementação, executar, quando disponíveis:

```bash
pnpm lint
pnpm typecheck
pnpm test
```

Respeitar os scripts e comandos reais do projecto.

Não ignorar erros de TypeScript, lint ou testes para concluir uma tarefa.

---

## 19. Organização por funcionalidades

Preferir uma arquitectura orientada a funcionalidades (feature-based).

Exemplo:

```text
src/
├── app/
│   └── (routes)/
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   └── screens/
│   ├── events/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── schemas/
│   │   └── screens/
│   └── profile/
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── utils/
│   ├── services/
│   ├── constants/
│   ├── types/
│   └── api/
└── assets/
```

Adaptar a estrutura à arquitectura existente. Não criar pastas vazias ou camadas desnecessárias.

---

## 20. Git e controlo de versões

Utilizar Conventional Commits.

Exemplos:

```bash
git commit -m "feat: add user authentication"
git commit -m "fix: correct event date validation"
git commit -m "refactor: simplify event details screen"
git commit -m "docs: update development rules"
git commit -m "chore: update dependencies"
```

Tipos mais utilizados:

- `feat`: nova funcionalidade.
- `fix`: correcção de erros.
- `refactor`: melhoria estrutural sem alterar o comportamento esperado.
- `docs`: documentação.
- `style`: alterações de formatação sem impacto funcional.
- `test`: testes.
- `chore`: manutenção e configurações.

### Regras

- Não incluir alterações não relacionadas na mesma implementação.
- Não fazer commits com ficheiros temporários ou credenciais.
- Não alterar configurações existentes sem necessidade.
- Não fazer commits directamente para branches protegidas.
- Respeitar o fluxo de branches adoptado pelo projecto.

---

## 21. Dependências

Antes de instalar uma nova dependência:

1. Verificar se o projecto já possui uma biblioteca que resolve o problema.
2. Verificar a compatibilidade com a versão actual do Expo e React Native.
3. Avaliar o impacto no tamanho e desempenho da aplicação.
4. Preferir bibliotecas activamente mantidas.
5. Evitar dependências que dupliquem funcionalidades já disponíveis.

Não instalar bibliotecas apenas por conveniência quando uma solução simples já existe.

---

## 22. Regras obrigatórias para agentes de IA

Qualquer agente de IA que trabalhe no projecto deve seguir estas regras.

### Antes de implementar

1. Ler este documento.
2. Inspeccionar a estrutura do projecto.
3. Identificar os componentes, hooks e utilitários existentes.
4. Verificar os padrões utilizados nas funcionalidades semelhantes.
5. Identificar as dependências e tecnologias já instaladas.
6. Compreender o fluxo actual antes de propor alterações.

### Durante a implementação

1. Reutilizar o que já existe.
2. Não duplicar componentes, hooks ou funções.
3. Criar componentes pequenos e especializados.
4. Respeitar os padrões de nomenclatura.
5. Utilizar named exports.
6. Utilizar os utilitários globais de datas e horas.
7. Manter a tipagem rigorosa.
8. Não introduzir dependências sem justificação.
9. Não alterar funcionalidades fora do âmbito solicitado.
10. Não adicionar comentários desnecessários ou código redundante.

### Depois da implementação

1. Rever os ficheiros alterados.
2. Verificar se existem duplicações.
3. Executar lint e typecheck.
4. Executar os testes relevantes.
5. Corrigir os problemas introduzidos.
6. Apresentar um resumo objectivo das alterações.

### Comportamentos proibidos

- Criar componentes gigantes com múltiplas responsabilidades.
- Duplicar lógica existente.
- Utilizar `any` sem justificação excepcional.
- Utilizar `export default` como padrão.
- Manipular datas e horas fora dos utilitários partilhados.
- Criar estados independentes quando um hook existente resolve o problema.
- Instalar dependências sem verificar alternativas.
- Introduzir código não solicitado.
- Remover funcionalidades existentes sem autorização.
- Utilizar `console.log` em código de produção.
- Alterar a arquitectura global para resolver um problema localizado.

---

## 23. Princípio final

A qualidade do código não é medida pela quantidade de código produzido, mas pela clareza, simplicidade, organização e facilidade de manutenção.

Sempre que existir mais de uma forma de resolver um problema, preferir a solução que:

1. Respeita a arquitectura existente.
2. Reutiliza implementações já disponíveis.
3. Tem menos complexidade desnecessária.
4. Mantém responsabilidades bem separadas.
5. É fácil de testar.
6. É fácil de compreender e manter.

**Escrever código simples, organizado, reutilizável e previsível deve ser uma prioridade em todas as funcionalidades do projecto.**
## 13. Estados de carregamento (skeleton vs spinner)

- **Skeleton** (`shared/components/Skeleton.tsx`) é usado em ecrãs de listagem e detalhe onde a estrutura final é conhecida (home, perfil, histórico, inbox, notificações, reservas, pedidos, administração). Reduz a percepção de espera e evita saltos de layout.
- **Spinner** (`ActivityIndicator`) é reservado para operações curtas e desconhecidas (login, envio de formulário, acções pontuais, upload de ficheiros).
- Toda a lista paginada mostra `SkeletonList` durante o carregamento inicial e mantém o spinner apenas no botão "Carregar mais".
- Componentes de estado (vazio/erro) usam `Banner`/`ErrorMessage`, nunca dados de demonstração.
