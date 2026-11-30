import type { LocationPermission } from "../../../core/location/deviceLocation";

export type LocationPlan =
  | { action: "saved" }
  | { action: "request" }
  | { action: "manual"; reason: "denied" | "unavailable" }
  | { action: "wait" };

/** Decides whether a saved location wins, a permission prompt is due, or manual fallback is needed. */
export function planLocation(input: {
  saved: boolean;
  attempted: boolean;
  permission: LocationPermission;
}): LocationPlan {
  if (input.saved) return { action: "saved" };
  if (input.attempted) return { action: "wait" };
  if (input.permission === "denied") return { action: "manual", reason: "denied" };
  if (input.permission === "unavailable") return { action: "manual", reason: "unavailable" };
  return { action: "request" };
}
