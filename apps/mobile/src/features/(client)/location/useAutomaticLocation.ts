import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "../../auth/services/authService";
import { geographyApi } from "../../../services";
import { useSessionStore } from "../../../store/sessionStore";
import { errorMessage } from "../../../shared/utils/errors";
import { getCurrentCoordinates, getLocationPermission } from "../../../core/location/deviceLocation";
import { hasSavedLocation, useLocationStore } from "../store/locationStore";
import { useDiscoveryStore } from "../store/discoveryStore";
import { filtersForLocation } from "../../../shared/utils/discovery";
import { planLocation } from "./locationPlan";

export type AutomaticLocationStatus = "idle" | "loading" | "saved" | "denied" | "unavailable" | "error";

/**
 * Asks for the device location at most once per app session when no location is
 * saved on the account. A manual fallback is always available when it fails.
 */
export function useAutomaticLocation(options: { auto?: boolean; enabled?: boolean } = {}) {
  const auto = options.auto ?? true;
  const enabled = options.enabled ?? true;
  const queryClient = useQueryClient();
  const saved = useLocationStore(hasSavedLocation);
  const attempted = useLocationStore((state) => state.attempted);
  const [status, setStatus] = useState<AutomaticLocationStatus>(saved ? "saved" : "idle");
  const [message, setMessage] = useState<string | null>(null);

  const run = useCallback(async (force = false) => {
    if (saved && !force) {
      setStatus("saved");
      return;
    }
    if (status === "loading") return;

    setStatus("loading");
    setMessage(null);
    useLocationStore.getState().markAttempted();

    const permission = await getLocationPermission();
    const plan = planLocation({ saved: false, attempted: false, permission });
    if (plan.action === "manual") {
      setStatus(plan.reason);
      setMessage(
        plan.reason === "denied"
          ? "A permissão de localização foi negada. Define a zona manualmente."
          : "A localização automática não está disponível neste dispositivo. Define a zona manualmente.",
      );
      return;
    }

    const result = await getCurrentCoordinates();
    if (result.status !== "granted") {
      setStatus(result.status);
      setMessage(result.message);
      return;
    }

    try {
      const match = await geographyApi.reverse(result.coordinates.latitude, result.coordinates.longitude);
      const updated = await authService.updateProfile({
        city: match.city,
        neighborhood: match.neighborhood,
        locationSource: "device",
      });
      queryClient.setQueryData(["auth", "me"], updated);
      const currentUser = useSessionStore.getState().user;
      if (currentUser) {
        await useSessionStore.getState().updateUser({
          ...currentUser,
          city: updated.city,
          neighborhood: updated.neighborhood,
        });
      }
      useLocationStore.getState().setLocation(match.city, match.neighborhood, "automatic");
      useDiscoveryStore
        .getState()
        .applyFilters(
          filtersForLocation(useDiscoveryStore.getState().filters, match.city, match.neighborhood),
        );
      setStatus("saved");
    } catch (cause) {
      setStatus("error");
      setMessage(errorMessage(cause, "Não foi possível guardar a tua localização."));
    }
  }, [queryClient, saved, status]);

  useEffect(() => {
    if (!auto || !enabled || saved || attempted) return;
    void run();
  }, [attempted, auto, enabled, run, saved]);

  return { status, message, saved, run, retry: () => run(true) };
}
