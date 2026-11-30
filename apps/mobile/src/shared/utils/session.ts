import type { Href } from "expo-router";
import { routeFor } from "../constants/design/routes";

/** Screen of each authenticated role where "Terminar sessão" is available. */
export const signOutSurface = {
  customer: "C30",
  provider: "P20",
  admin: "A01",
} as const;

export type SignOutRole = keyof typeof signOutSurface;

/** Every role leaves the authenticated area through the welcome screen. */
export function signedOutRoute(): Href {
  return routeFor("C01");
}
