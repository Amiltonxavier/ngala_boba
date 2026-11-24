# Relatório de Erros — App Mobile (`apps/mobile`)

**Data:** 23/11/2026
**Escopo:** diagnóstico dos erros exibidos pelo `mobile:dev` (Expo/Metro) no Android, Web e no `typecheck`.
**Status:** ✅ **todos os 6 erros corrigidos** em 23/11/2026 — ver seção 11 para o resumo das alterações e validações.

---

## 1. Resumo executivo

| # | Severidade | Onde | Erro | Causa raiz | Afeta |
|---|-----------|------|------|-----------|-------|
| 1 | 🔴 Bloqueante | Android (Metro) | `Unable to resolve "react-native/Libraries/Renderer/shims/ReactNative"` | `react-native-gesture-handler@2.30.1` incompatível com RN 0.88 (SDK 58 exige `~3.3.0`) | Bundle Android não gera |
| 2 | 🔴 Bloqueante | Web (runtime) | `ExpoSecureStore.default.getValueWithKeyAsync is not a function` | `expo-secure-store` não tem implementação para web (`ExpoSecureStore.web.js` exporta `{}`) e o `auth-store` chama sem verificar disponibilidade | App web fica travado no spinner |
| 3 | 🟡 Warning | Web (Metro/CSS) | `Unknown at rule: @tailwind` (3x em `global.css`) | Falta `metro.config.js` com `withNativeWind(...)`; o CSS não passa pelo Tailwind | Classes NativeWind não são geradas no web |
| 4 | 🟡 Warning | Web (runtime) | `[expo-notifications] ... not yet fully supported on web` (2x) | `expo-notifications` não implementa push/handling no web e o app importa o módulo sem guarda | Ruído no console; listener sem efeito |
| 5 | 🟠 Alto | `pnpm build` / `tsc` | **344 erros** `Property 'className' does not exist` | Falta o arquivo `nativewind-env.d.ts` (`/// <reference types="nativewind/types" />`) | `pnpm build` do mobile falha |
| 6 | 🟠 Alto | `expo-doctor` | 2 checks falhando: schema do `app.json` + 7 pacotes fora da versão do SDK | `android.edgeToEdgeEnabled` inválido no SDK 58 e versões divergentes | Build nativo / EAS pode falhar |

**Ordem de correção sugerida:** 1 → 2 → 5 → 6 → 3 → 4.

---

## 2. Ambiente verificado

| Pacote | Declarado em `package.json` | Instalado | Esperado pelo SDK 58 | Situação |
|---|---|---|---|---|
| `expo` | `~58.0.26` | 58.0.26 | — | ✅ |
| `react-native` | `0.88.0` | 0.88.0 | 0.88.1 | ⚠️ patch |
| `react-native-gesture-handler` | `~2.30.0` | **2.30.1** | **~3.3.0** | ❌ major |
| `react-native-reanimated` | `^4.8.0` | 4.8.0 | 4.7.1 | ⚠️ minor |
| `react-native-worklets` | `^0.14.0` | 0.14.0 | 0.13.0 | ⚠️ minor |
| `expo-notifications` | `~58.0.0` | 58.0.11 | ~58.1.9 | ⚠️ minor |
| `expo-secure-store` | `~58.0.0` | 58.0.3 | ~58.0.3 | ✅ |
| `react-native-safe-area-context` | `~5.6.0` | 5.6.2 | ~5.11.1 | ⚠️ minor |
| `nativewind` | `^4.1.23` | 4.2.7 | — | ✅ |
| `typescript` | `^5.9.3` | 5.9.3 | ~6.0.3 | ⚠️ major |

Metro bundlava **1832 módulos** no Android antes de falhar e **1428 módulos** no web (web conclui o bundle e falha em runtime).

---

## 3. Erro 1 — Android: falha de bundling por `react-native-gesture-handler`

### 3.1 Log

```
Android Bundling failed 629ms expo-router/entry.js (1832 modules)
Unable to resolve "react-native/Libraries/Renderer/shims/ReactNative"
from "node_modules/.pnpm/react-native-gesture-handler@2.30.1.../src/RNRenderer.ts"

> 3 | export { default as RNRenderer } from 'react-native/Libraries/Renderer/shims/ReactNative';

Import stack:
  .../react-native-gesture-handler/src/RNRenderer.ts
  .../react-native-gesture-handler/src/handlers/gestures/GestureDetector/utils.ts
  .../react-native-gesture-handler/src/handlers/gestures/GestureDetector/index.tsx
  .../react-native-gesture-handler/src/components/Text.tsx
  .../react-native-gesture-handler/src/index.ts
  apps/mobile/app/_layout.tsx        ← import "react-native-gesture-handler"
  apps/mobile/app (require.context)
```

### 3.2 Causa raiz (confirmada)

- `react-native@0.88.0` **removeu** o arquivo `Libraries/Renderer/shims/ReactNative.js`. O diretório hoje contém apenas:

  ```
  Libraries/Renderer/shims/
    createReactNativeComponentClass.js
    ReactFabric.js
    ReactFeatureFlags.js
    ReactNativeTypes.js
    ReactNativeViewConfigRegistry.js
  ```

- `react-native-gesture-handler@2.30.1` ainda importa esse caminho, tanto em `src/RNRenderer.ts` quanto no build publicado (`lib/commonjs/RNRenderer.js:12`). Ou seja, não é um problema de cache: **o pacote 2.x é incompatível com RN 0.88**.
- O Metro resolve o campo `"react-native": "src/index.ts"` do pacote, por isso o erro aponta para `src/RNRenderer.ts`.
- O `expo-doctor` confirma que o SDK 58 espera `react-native-gesture-handler@~3.3.0`; o projeto está em `~2.30.0`.
- Não existe `metro.config.js` no projeto que possa redirecionar/alias esse módulo.

### 3.3 Correção recomendada

```bash
cd apps/mobile
npx expo install react-native-gesture-handler
# resulta em ~3.3.0, versão compatível com RN 0.88
```

Se o upgrade para 3.x não for viável agora, um paliativo é criar `apps/mobile/metro.config.js` com um alias para `ReactFabric`, mas isso tende a quebrar no runtime (a API interna também mudou). **Preferir o upgrade.**

Após o upgrade, validar:

```bash
cd apps/mobile && npx expo start --android --clear
```

> Observação: a chamada `import "react-native-gesture-handler"` no topo de `apps/mobile/app/_layout.tsx` está correta por si só — ela só expõe a incompatibilidade do pacote.

---

## 4. Erro 2 — Web: `SecureStore.getValueWithKeyAsync is not a function`

### 4.1 Log

```
Web ERROR [TypeError: ExpoSecureStore.default.getValueWithKeyAsync is not a function]

Code: SecureStore.js
  79 | export async function getItemAsync(key, options = {}) {
  80 |     ensureValidKey(key);
> 81 |     return await ExpoSecureStore.getValueWithKeyAsync(key, options);

Call Stack
  getItemAsync (expo-secure-store/build/SecureStore.js:81:34)
  hydrate (apps/mobile/src/lib/auth-store.ts:32:37)
  useEffect$argument_0 (apps/mobile/app/_layout.tsx:19:10)
```

### 4.2 Causa raiz (confirmada)

- `apps/mobile/node_modules/expo-secure-store/build/ExpoSecureStore.web.js` é literalmente:

  ```js
  export default {};
  ```

  Ou seja, **no web `expo-secure-store` não implementa nada**. `getItemAsync`, `setItemAsync`, `deleteItemAsync` e `isAvailableAsync` lançam `TypeError`.
- `apps/mobile/src/lib/auth-store.ts` chama `SecureStore.getItemAsync` incondicionalmente dentro de `hydrate()` (linhas 32–33).
- `apps/mobile/app/_layout.tsx` dispara `hydrate()` no `useEffect` (linha 19). A promise é rejeitada (`void hydrate()`), então `ready` **nunca vira `true`** e a tela fica permanentemente no `<ActivityIndicator />` — o app web não renderiza nenhuma rota.
- O mesmo risco existe em `setSession` e `clear`, que também usam `SecureStore` direto.

### 4.3 Correção recomendada

Abstrair o storage por plataforma em `apps/mobile/src/lib/auth-store.ts` (ou em `src/lib/storage.ts`), com fallback para `localStorage` no web e tratamento de erro no `hydrate`:

```ts
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
```

E proteger o `hydrate` para que uma falha de storage não deixe o app travado:

```ts
hydrate: async () => {
  try {
    const token = await getItem(TOKEN_KEY);
    const rawUser = await getItem(USER_KEY);
    set({
      token,
      user: rawUser ? (JSON.parse(rawUser) as Session["user"]) : null,
      ready: true,
    });
  } catch {
    set({ token: null, user: null, ready: true });
  }
},
```

> Alternativa: usar `SecureStore.isAvailableAsync()` como guarda. Funciona no web (retorna `false`), mas ainda é necessário um storage alternativo para manter a sessão — o fallback com `localStorage` acima resolve os dois problemas.
>
> Segurança: `localStorage` não é seguro para tokens. Se o web for ambiente de produção, considerar cookie `httpOnly` via backend em vez de `localStorage`.

---

## 5. Erro 3 — Web: warnings de `@tailwind` no `global.css`

### 5.1 Log

```
Warning: Unknown at rule: @tailwind (global.css:1:10)
> 1 | @tailwind base;
Warning: Unknown at rule: @tailwind (global.css:2:10)
> 2 | @tailwind components;
Warning: Unknown at rule: @tailwind (global.css:3:10)
> 3 | @tailwind utilities;
```

### 5.2 Causa raiz

- `apps/mobile/global.css` contém apenas as três diretivas `@tailwind`.
- `apps/mobile/babel.config.js` está correto (`babel-preset-expo` com `jsxImportSource: "nativewind"` + `nativewind/babel`), mas **não existe `apps/mobile/metro.config.js`**.
- Sem `withNativeWind(config, { input: "./global.css" })`, o Metro trata o `.css` como CSS comum, não expande as diretivas Tailwind e o navegador/Metro reporta `Unknown at rule`. Consequência prática: as classes utilitárias não são geradas no bundle web e o layout tende a ficar sem estilo.

### 5.3 Correção recomendada

Criar `apps/mobile/metro.config.js`:

```js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

Reiniciar com cache limpo:

```bash
cd apps/mobile && npx expo start --web --clear
```

---

## 6. Erro 4 — Web: warnings de `expo-notifications`

### 6.1 Log

```
Web WARN [expo-notifications] Listening to push token changes is not yet fully supported on web.
         Adding a listener will have no effect.
Web WARN [expo-notifications] Notifications handling is not yet fully supported on web.
         Handling notifications will have no effect.
```

### 6.2 Causa raiz

- `apps/mobile/src/lib/notifications.ts` executa `Notifications.setNotificationHandler(...)` **no topo do módulo**, sem verificar plataforma.
- `apps/mobile/app/(tabs)/profile.tsx` (linhas 8, 31 e 74) importa e chama `enableLocalNotifications()`, que por sua vez chama `requestPermissionsAsync()`. No web o módulo registra os avisos de "not supported".

Não é bloqueante (o bundle web conclui e o app segue), mas polui o console e a permissão nunca é concedida no web.

### 6.3 Correção recomendada

Guardar por plataforma em `apps/mobile/src/lib/notifications.ts`:

```ts
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

const supported = Platform.OS !== "web";

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function enableLocalNotifications(): Promise<boolean> {
  if (!supported) return false;
  try {
    const permission = await Notifications.requestPermissionsAsync();
    return permission.granted;
  } catch {
    return false;
  }
}
```

---

## 7. Erro 5 — `typecheck`/`build`: 344 erros de `className`

### 7.1 Saída

```
$ pnpm --filter mobile build   # tsc -p tsconfig.json --noEmit

app/(tabs)/bookings.tsx(27,13): error TS2322: Type '{ children: Element[]; className: string; }'
  is not assignable to type 'IntrinsicAttributes & Omit<ViewProps, "ref"> & ...'.
  Property 'className' does not exist on type ...
...
```

- **344 erros**, todos da mesma família: `Property 'className' does not exist`.
- Arquivos afetados: `app/_layout.tsx`, `app/index.tsx`, `app/auth/otp.tsx`, `app/auth/register.tsx`, `app/book/[serviceId].tsx`, `app/bookings/[id].tsx`, `app/finance.tsx`, `app/providers/[id].tsx`, `app/requests/new.tsx`, `app/requests/[id].tsx`, `app/services/[id].tsx`, `app/(tabs)/*.tsx` e `src/components/ui.tsx`.

### 7.2 Causa raiz (confirmada)

- O projeto usa `className` em todos os componentes RN (padrão NativeWind), mas **não existe `nativewind-env.d.ts`** no app (nenhum `*.d.ts` fora de `node_modules`).
- `apps/mobile/tsconfig.json` declara `"types": ["react"]`, o que restringe os tipos carregados e não inclui `nativewind/types`.
- `nativewind@4.2.7` publica `nativewind/types.d.ts`, então basta referenciá-lo.

### 7.3 Correção recomendada

Criar `apps/mobile/nativewind-env.d.ts`:

```ts
/// <reference types="nativewind/types" />
```

E garantir que o arquivo seja incluído no `tsconfig.json` (o `include` atual cobre `app/**/*.tsx`, `src/**/*.ts`, `src/**/*.tsx`; adicionar `"*.d.ts"`):

```json
"include": ["*.d.ts", "app/**/*.tsx", "src/**/*.ts", "src/**/*.tsx"]
```

Validar:

```bash
cd apps/mobile && npx tsc -p tsconfig.json --noEmit
```

---

## 8. Erro 6 — `expo-doctor`: schema do `app.json` e versões

### 8.1 Saída

```
✖ Check Expo config (app.json/ app.config.js) schema
 Field: android.edgeToEdgeEnabled - Additional property "edgeToEdgeEnabled" is not allowed.

✖ Check that packages match versions required by installed Expo SDK
 ❗ Major version mismatches
    react-native-gesture-handler   ~3.3.0   → 2.30.1
    typescript                     ~6.0.3   → 5.9.3
 ⚠️ Minor version mismatches
    expo-notifications             ~58.1.9  → 58.0.11
    react-native-reanimated        4.7.1    → 4.8.0
    react-native-safe-area-context ~5.11.1  → 5.6.2
    react-native-worklets          0.13.0   → 0.14.0
 🔧 Patch version mismatches
    react-native                   0.88.1   → 0.88.0

18/20 checks passed. 2 checks failed.
```

### 8.2 Causa raiz

- `apps/mobile/app.json` contém `"android": { "edgeToEdgeEnabled": true, ... }`. No schema do SDK 58 essa propriedade não é mais aceita (edge-to-edge passou a ser o padrão). Isso invalida a config e pode quebrar `prebuild`/EAS.
- As versões dos pacotes divergem das versões homologadas pelo SDK 58 (`expo/bundledNativeModules.json`). A divergência de `react-native-gesture-handler` é justamente a causa do Erro 1.

### 8.3 Correção recomendada

1. Remover `android.edgeToEdgeEnabled` de `apps/mobile/app.json`.
2. Alinhar as versões:

```bash
cd apps/mobile
npx expo install --check     # revisa e corrige as versões
npx expo-doctor              # deve passar 20/20
```

O `typescript ~6.0.3` do SDK 58 é um salto de major; se o monorepo não puder migrar agora, registrar a exceção em `expo.install.exclude` no `package.json` do mobile, em vez de deixar o check falhando silenciosamente.

---

## 9. Checklist de validação após as correções

```bash
# 1. Dependências alinhadas ao SDK
cd apps/mobile && npx expo install --check && npx expo-doctor

# 2. Typecheck limpo (deve sair com 0 erros)
cd apps/mobile && npx tsc -p tsconfig.json --noEmit

# 3. Android gera o bundle
cd apps/mobile && npx expo start --android --clear

# 4. Web sem warnings de @tailwind e sem erro de SecureStore
cd apps/mobile && npx expo start --web --clear
# esperado: nenhum "Unknown at rule", nenhum "getValueWithKeyAsync is not a function"
```

| Verificação | Critério de sucesso |
|---|---|
| Android bundling | `Android Bundled ... (N modules)` sem `Unable to resolve` |
| Web boot | App sai do `<ActivityIndicator />` e renderiza a rota inicial |
| Web console | Sem `Unknown at rule: @tailwind` e sem warnings do `expo-notifications` |
| `tsc --noEmit` | 0 erros |
| `expo-doctor` | 20/20 checks |

---

## 10. Observações adicionais

- **Nenhum erro apareceu para iOS** nos logs, mas o Erro 1 (RNGH 2.x + RN 0.88) também afeta iOS, pois o import é multiplataforma. Corrigir a versão resolve ambos.
- O pacote `react-native-css-interop@0.2.7` está alinhado ao `nativewind@4.2.7`, sem indício de problema.
- `babel-preset-expo@58` adiciona automaticamente o plugin `react-native-worklets/plugin` quando o pacote está instalado (`configs/expo.js:104-109`), portanto **não** é necessário adicionar plugin manualmente ao `babel.config.js`.
- O `.env` do mobile e a URL da API não foram avaliados; se o app carregar mas as requisições falharem, verificar `EXPO_PUBLIC_*` em `apps/mobile/.env`.
- `apps/api/.data/postgres/**` aparece modificado no `git status` — é dado local do Postgres, não relacionado aos erros acima, mas não deveria ser versionado (avaliar inclusão no `.gitignore`).

---

## 11. Correções aplicadas (23/11/2026)

### 11.1 Arquivos alterados

| Arquivo | Alteração |
|---|---|
| `apps/mobile/package.json` | `expo install --fix`: alinhou `react-native` 0.88.1, `react-native-gesture-handler` ~3.3.0, `expo-notifications` ~58.1.9, `react-native-reanimated` ^4.7.1, `react-native-worklets` ^0.13.0, `react-native-safe-area-context` ~5.11.1, `typescript` ^6.0.3; adicionou `expo-splash-screen` ~58.0.14 |
| `apps/mobile/app.json` | Removidos `android.edgeToEdgeEnabled`, `newArchEnabled` e o `splash` de nível raiz (inválidos no schema do SDK 58); splash migrado para o plugin `expo-splash-screen` com `resizeMode: contain` e `backgroundColor: #B8472B` |
| `apps/mobile/src/lib/auth-store.ts` | Storage multiplataforma (`getItem`/`setItem`/`deleteItem`): `SecureStore` no nativo, `localStorage` no web; `hydrate()` com `try/catch` que sempre finaliza com `ready: true` |
| `apps/mobile/src/lib/notifications.ts` | `setNotificationHandler` e `requestPermissionsAsync` guardados por `Platform.OS !== "web"` |
| `apps/mobile/metro.config.js` (novo) | `withNativeWind(config, { input: "./global.css" })` |
| `apps/mobile/nativewind-env.d.ts` (novo) | `/// <reference types="nativewind/types" />` + `declare module "*.css"` |
| `apps/mobile/tsconfig.json` | `include` passou a contemplar `*.d.ts` e `nativewind-env.d.ts` |
| `pnpm-lock.yaml` | Atualizado pelas instalações |

### 11.2 Validações executadas

| Comando | Resultado |
|---|---|
| `npx tsc -p tsconfig.json --noEmit` | ✅ **0 erros** (antes: 344) |
| `npx expo-doctor` | ✅ **20/20 checks passed** (antes: 18/20) |
| `npx expo export --platform android` | ✅ `Android Bundled ... (1788 modules)`, bundle `.hbc` de 4.2MB gerado (antes: `Bundling failed`) |
| `npx expo export --platform web` | ✅ export concluído; **0** ocorrências de `Unknown at rule` e **0** de `not yet fully supported` (antes: 3 e 2) |
| Inspeção do bundle web | ✅ `getItem` compilado para `globalThis.localStorage?.getItem` — o `SecureStore` não é mais chamado no web |

### 11.3 O que ainda depende de validação manual

- **Execução em dispositivo/emulador Android**: o bundle é gerado, mas a renderização e a navegação não foram testadas em aparelho (nenhum emulador disponível nesta sessão).
- **Sessão no web**: o fallback usa `localStorage`, que não é seguro para tokens de produção. Se o web for ambiente real, migrar para cookie `httpOnly` emitido pela API.
- **Splash nativo**: só é verificável em build de release/preview (`expo-splash-screen` não é fiel em Expo Go).
- **`@react-native/metro-config@0.88.0` vs `0.88.1`**: aviso de peer dependency emitido pelo `pnpm`; não bloqueia o bundle (export Android e web passaram). Pode ser resolvido com `pnpm dedupe` ou atualização explícita.
