import { useEffect, useState } from "react";
import { AppState } from "react-native";

export type ServiceTimerState = "normal" | "attention" | "overdue";

export function formatDurationClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function serviceTimerState(elapsedMinutes: number, estimatedMinutes: number): ServiceTimerState {
  if (elapsedMinutes > estimatedMinutes) return "overdue";
  if (elapsedMinutes === estimatedMinutes) return "attention";
  return "normal";
}

type Sync = { serverNowMs: number; perfMs: number };
const syncByKey = new Map<string, Sync>();
const listeners = new Set<() => void>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function emit() {
  for (const l of listeners) l();
}

function ensureInterval() {
  if (intervalId) return;
  intervalId = setInterval(emit, 1000);
}

function maybeClearInterval() {
  if (listeners.size === 0 && intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  ensureInterval();
  return () => {
    listeners.delete(listener);
    maybeClearInterval();
  };
}

/**
 * Elapsed seconds since startedAt, anchored to the server clock.
 * - Uses serverNow + performance.now() delta (monotonic) so device clock drift
 *   does not affect the result.
 * - Re-syncs whenever a fresh serverNow arrives (API response / refetch).
 * - Recalibrates on foreground return by forcing a tick (caller should refetch).
 * - Uses a single shared 1s interval across all mounted consumers.
 */
export function useElapsedSeconds(startedAtIso?: string | null, serverNowIso?: string | null): number {
  const key = startedAtIso ?? "";
  const [nowPerf, setNowPerf] = useState(() => performance.now());

  useEffect(() => {
    if (!startedAtIso || !serverNowIso) return;
    const serverNowMs = Date.parse(serverNowIso);
    if (!Number.isFinite(serverNowMs)) return;
    syncByKey.set(key, { serverNowMs, perfMs: performance.now() });
    setNowPerf(performance.now());
  }, [key, startedAtIso, serverNowIso]);

  useEffect(() => {
    if (!startedAtIso || !serverNowIso) return;
    return subscribe(() => setNowPerf(performance.now()));
  }, [startedAtIso, serverNowIso]);

  useEffect(() => {
    if (!startedAtIso || !serverNowIso) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setNowPerf(performance.now());
    });
    return () => sub.remove();
  }, [startedAtIso, serverNowIso]);

  if (!startedAtIso) return 0;
  const sync = syncByKey.get(key);
  const startedAtMs = Date.parse(startedAtIso);
  if (!sync || !Number.isFinite(startedAtMs)) return 0;
  return Math.max(0, Math.floor((sync.serverNowMs + (nowPerf - sync.perfMs) - startedAtMs) / 1000));
}
