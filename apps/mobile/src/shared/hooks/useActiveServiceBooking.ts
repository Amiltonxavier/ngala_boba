import { useQuery } from "@tanstack/react-query";
import { bookingsApi, type BookingSummary } from "../../services";

export const ACTIVE_BOOKING_QUERY_KEY = ["bookings", "active-in-progress"] as const;

async function fetchActiveInProgress(): Promise<BookingSummary | null> {
  const page = await bookingsApi.list({ status: "in_progress", view: "upcoming" }, { limit: 1 });
  return page.items[0] ?? null;
}

/**
 * Single source for the provider's active in-progress booking.
 * Initial fetch only (no polling). Mutations update this cache directly.
 */
export function useActiveServiceBooking(enabled = true) {
  return useQuery({
    queryKey: ACTIVE_BOOKING_QUERY_KEY,
    queryFn: fetchActiveInProgress,
    enabled,
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
