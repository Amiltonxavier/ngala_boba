import type { Href } from "expo-router";

const groups = { C: "client", P: "professional", E: "business", A: "admin" } as const;

const limits = { C: 60, P: 24, E: 12, A: 16 } as const;

/** Public route for a FigCraft screen code (`C07` → `/client/c07`). */
export function routeFor(code: string): Href {
  const normalized = code.trim().toUpperCase();
  const prefix = normalized[0] as keyof typeof groups;
  const group = groups[prefix];
  const number = Number(normalized.slice(1));

  if (!group || !/^[CPEA]\d{2}$/.test(normalized) || number < 1 || number > limits[prefix]) {
    throw new Error(`Código de tela desconhecido: ${code}`);
  }

  return `/${group}/${normalized.toLowerCase()}` as Href;
}

export const designCodes = (Object.keys(groups) as (keyof typeof groups)[]).flatMap((prefix) =>
  Array.from({ length: limits[prefix] }, (_, index) =>
    `${prefix}${String(index + 1).padStart(2, "0")}`,
  ),
);
