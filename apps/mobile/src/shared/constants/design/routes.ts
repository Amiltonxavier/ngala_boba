import type { Href } from "expo-router";

const groups = { C: "client", P: "professional", A: "admin" } as const;

const limits = { C: 60, P: 24, A: 16 } as const;

const mvpRouteCodes = new Set([
  ...Array.from({ length: 11 }, (_, index) => `C${String(index + 1).padStart(2, "0")}`),
  ...[13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 25, 26, 28, 29, 30, 31, 33, 37, 38, 41, 43, 45, 46, 51, 52].map((n) => `C${String(n).padStart(2, "0")}`),
  ...[1, 2, 3, 4, ...Array.from({ length: 10 }, (_, index) => index + 6), 20, 21, 22, 24].map((n) => `P${String(n).padStart(2, "0")}`),
  ...[1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 13, 14, 16].map((n) => `A${String(n).padStart(2, "0")}`),
]);

/** Public route for a FigCraft screen code (`C07` → `/client/c07`). */
export type UserRole = "customer" | "provider" | "organization_admin" | "admin";

/** Landing route for each authenticated role, or the public welcome without a session. */
export function homeRouteFor(role: UserRole | string | null | undefined): Href {
  if (role === "provider") return routeFor("P06");
  if (role === "admin" || role === "organization_admin") return routeFor("A01");
  if (role === "customer") return routeFor("C07");
  return routeFor("C01");
}

export function routeFor(code: string): Href {
  const normalized = code.trim().toUpperCase();
  const prefix = normalized[0] as keyof typeof groups;
  const group = groups[prefix];
  const number = Number(normalized.slice(1));

  if (!group || !/^[CPA]\d{2}$/.test(normalized) || number < 1 || number > limits[prefix]) {
    throw new Error(`Código de tela desconhecido: ${code}`);
  }

  if (!mvpRouteCodes.has(normalized)) {
    throw new Error(`A rota ${normalized} não está disponível no MVP.`);
  }

  return `/${group}/${normalized.toLowerCase()}` as Href;
}

/**
 * Location management inside the customer profile (T69). It is not a FigCraft
 * screen of its own, so it has no design code; `C30` redirects here.
 */
export const profileLocationRoute = "/client/c29/location" as Href;

export const designCodes = (Object.keys(groups) as (keyof typeof groups)[]).flatMap((prefix) =>
  Array.from({ length: limits[prefix] }, (_, index) =>
    `${prefix}${String(index + 1).padStart(2, "0")}`,
  ),
);
