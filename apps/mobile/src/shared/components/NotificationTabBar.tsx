import { notificationsApi } from "../../services";
import { useSessionStore } from "../../store/sessionStore";
import { useApiQuery } from "../hooks/useApiQuery";
import { TabBar } from "./design";

/**
 * Professional tab bar with the unread notification count on the tab that
 * leads to the profile, where the notifications entry lives. Kept outside the
 * design primitives so the pure `TabBar` stays free of data dependencies.
 */
export function NotificationTabBar({ active }: { active: string }) {
  const token = useSessionStore((state) => state.accessToken);
  const role = useSessionStore((state) => state.user?.role);
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount, {
    enabled: Boolean(token) && role === "provider",
  });

  const count = unread.data ?? 0;
  return <TabBar active={active} badges={count > 0 ? { P20: count } : undefined} />;
}
