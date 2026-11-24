import { create } from "zustand";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { Session } from "@ngala/contracts";

const TOKEN_KEY = "ngala.accessToken";
const USER_KEY = "ngala.user";

// expo-secure-store has no web implementation (ExpoSecureStore.web.js exports `{}`),
// so fall back to localStorage there. Native platforms keep using the keychain/keystore.
const isWeb = Platform.OS === "web";

async function getItem(key: string): Promise<string | null> {
  if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteItem(key: string): Promise<void> {
  if (isWeb) {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

interface AuthState {
  token: string | null;
  user: Session["user"] | null;
  ready: boolean;
  setSession: (session: Session) => Promise<void>;
  clear: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  token: null,
  user: null,
  ready: false,
  setSession: async (session) => {
    await setItem(TOKEN_KEY, session.accessToken);
    await setItem(USER_KEY, JSON.stringify(session.user));
    set({ token: session.accessToken, user: session.user, ready: true });
  },
  clear: async () => {
    await deleteItem(TOKEN_KEY);
    await deleteItem(USER_KEY);
    set({ token: null, user: null, ready: true });
  },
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
}));
