import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import type { Session } from "@ngala/contracts";

const TOKEN_KEY = "ngala.accessToken";
const USER_KEY = "ngala.user";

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
    await SecureStore.setItemAsync(TOKEN_KEY, session.accessToken);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user));
    set({ token: session.accessToken, user: session.user, ready: true });
  },
  clear: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    set({ token: null, user: null, ready: true });
  },
  hydrate: async () => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    const rawUser = await SecureStore.getItemAsync(USER_KEY);
    set({
      token,
      user: rawUser ? (JSON.parse(rawUser) as Session["user"]) : null,
      ready: true,
    });
  },
}));
