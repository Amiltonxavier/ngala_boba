import { useSessionStore } from "../../store/sessionStore";

export async function initializeApp(): Promise<void> {
  await useSessionStore.getState().initialize();
}
