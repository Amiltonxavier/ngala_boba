import { usePathname } from "expo-router";
import { TabBar } from "./design";
import { notificationsApi } from "../../services";
import { useSessionStore } from "../../store/sessionStore";
import { useApiQuery } from "../hooks/useApiQuery";

/**
 * Which tab (if any) is shown for each route. Detail, form and auth screens
 * keep the previous behaviour and hide the bar.
 */
const tabByRoute: Record<string, string> = {
  "/client/c07": "C07",
  "/client/c08": "C07",
  "/client/c09": "C07",
  "/client/c10": "C07",
  "/client/c28": "C07",
  "/client/c22": "C22",
  "/client/c25": "C25",
  "/client/c29": "C29",
  "/professional/p06": "P06",
  "/professional/p14": "P14",
  "/professional/p09": "P14",
  "/professional/p24": "P14",
  "/professional/p10": "P10",
  "/professional/p13": "P10",
  "/professional/p20": "P20",
  "/professional/notifications": "P20",
  "/admin/a01": "A01",
  "/admin/a06": "A06",
  "/admin/a02": "A02",
  "/admin/a03": "A02",
  "/admin/a05": "A02",
  "/admin/a08": "A02",
  "/admin/a09": "A02",
  "/admin/a11": "A11",
};

/** The single tab bar mounted by the role layout, outside the screen content. */
export function RoleTabBar() {
  const pathname = usePathname();
  const active = tabByRoute[pathname.replace(/\/+$/, "") || "/"];
  const token = useSessionStore((state) => state.accessToken);
  const role = useSessionStore((state) => state.user?.role);
  const unread = useApiQuery(["notifications", "unread"], notificationsApi.unreadCount, {
    enabled: Boolean(token) && role === "provider" && Boolean(active),
  });

  if (!active) return null;

  const count = unread.data ?? 0;
  return <TabBar active={active} badges={count > 0 ? { P20: count } : undefined} />;
}
