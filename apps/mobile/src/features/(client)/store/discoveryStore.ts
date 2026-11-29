import { create } from "zustand";
import { emptyDiscoveryFilters, type DiscoveryFilters } from "../../../shared/utils/discovery";

type DiscoveryState = {
  filters: DiscoveryFilters;
  applyFilters: (filters: DiscoveryFilters) => void;
  resetFilters: () => void;
};

export const useDiscoveryStore = create<DiscoveryState>((set) => ({
  filters: { ...emptyDiscoveryFilters },
  applyFilters: (filters) => set({ filters }),
  resetFilters: () => set({ filters: { ...emptyDiscoveryFilters } }),
}));
