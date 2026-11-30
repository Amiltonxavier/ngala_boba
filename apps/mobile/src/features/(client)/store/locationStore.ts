import { create } from "zustand";

export type LocationSource = "profile" | "automatic" | "manual" | null;

export type LocationState = {
  city: string;
  neighborhood: string;
  source: LocationSource;
  /** True after this app session already asked for the device location. */
  attempted: boolean;
  setLocation: (city: string, neighborhood: string, source?: Exclude<LocationSource, null>) => void;
  /** Applies the location saved on the account, used after login and on startup. */
  hydrate: (city: string | null | undefined, neighborhood: string | null | undefined) => void;
  markAttempted: () => void;
  reset: () => void;
};

const emptyLocation = {
  city: "Luanda",
  neighborhood: "",
  source: null,
  attempted: false,
} satisfies Pick<LocationState, "city" | "neighborhood" | "source" | "attempted">;

export function hasSavedLocation(state: Pick<LocationState, "city" | "neighborhood" | "source">): boolean {
  return Boolean(state.source && state.neighborhood.trim());
}

export const useLocationStore = create<LocationState>((set) => ({
  ...emptyLocation,
  setLocation: (city, neighborhood, source = "manual") =>
    set({ city: city.trim() || "Luanda", neighborhood: neighborhood.trim(), source }),
  hydrate: (city, neighborhood) => {
    const savedCity = city?.trim() ?? "";
    const savedNeighborhood = neighborhood?.trim() ?? "";
    set({
      city: savedCity || "Luanda",
      neighborhood: savedNeighborhood,
      source: savedCity || savedNeighborhood ? "profile" : null,
      attempted: Boolean(savedCity || savedNeighborhood),
    });
  },
  markAttempted: () => set({ attempted: true }),
  reset: () => set(emptyLocation),
}));
