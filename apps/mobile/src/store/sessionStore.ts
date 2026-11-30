import { create } from "zustand";
import { Platform } from "react-native";
import type { Session } from "@ngala/contracts";
import * as SecureStore from "expo-secure-store";
import { SESSION_STORAGE_KEY } from "../core/constants";
import { useLocationStore } from "../features/(client)/store/locationStore";

const readStoredSession = async () => {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(SESSION_STORAGE_KEY) ?? null;
  return SecureStore.getItemAsync(SESSION_STORAGE_KEY);
};

const writeStoredSession = async (value: string) => {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(SESSION_STORAGE_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(SESSION_STORAGE_KEY, value);
};

const removeStoredSession = async () => {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_STORAGE_KEY);
};

type SessionState = {
  accessToken: string | null;
  expiresAt: string | null;
  user: Session["user"] | null;
  isReady: boolean;
  setSession: (session: Session) => Promise<void>;
  updateUser: (user: Session["user"]) => Promise<void>;
  clearSession: () => Promise<void>;
  initialize: () => Promise<void>;
};

export const useSessionStore = create<SessionState>((set, get) => ({
  accessToken: null,
  expiresAt: null,
  user: null,
  isReady: false,
  setSession: async (session) => {
    await writeStoredSession(JSON.stringify(session));
    set({ accessToken: session.accessToken, expiresAt: session.expiresAt, user: session.user, isReady: true });
    useLocationStore.getState().hydrate(session.user.city, session.user.neighborhood);
  },
  updateUser: async (user) => {
    const { accessToken, expiresAt } = get();
    if (accessToken && expiresAt) {
      await writeStoredSession(JSON.stringify({ accessToken, expiresAt, user }));
    }
    set({ user });
    useLocationStore.getState().hydrate(user.city, user.neighborhood);
  },
  clearSession: async () => {
    await removeStoredSession();
    set({ accessToken: null, expiresAt: null, user: null, isReady: true });
    useLocationStore.getState().reset();
  },
  initialize: async () => {
    try {
      const stored = await readStoredSession();
      if (stored) {
        const session = JSON.parse(stored) as Session;
        if (session.accessToken && new Date(session.expiresAt).getTime() > Date.now()) {
          set({ accessToken: session.accessToken, expiresAt: session.expiresAt, user: session.user, isReady: true });
          useLocationStore.getState().hydrate(session.user.city, session.user.neighborhood);
          return;
        }
      }
      await removeStoredSession();
    } finally { set({ isReady: true }); }
  },
}));
