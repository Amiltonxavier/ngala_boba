import { create } from "zustand";

type DrawerState = {
  serviceOpen: boolean;
  serviceId: string | null;
  requestOpen: boolean;
  openService: (serviceId?: string | null) => void;
  closeService: () => void;
  openRequest: () => void;
  closeRequest: () => void;
};

export const useDrawerStore = create<DrawerState>((set) => ({
  serviceOpen: false,
  serviceId: null,
  requestOpen: false,
  openService: (serviceId = null) => set({ serviceOpen: true, serviceId: serviceId ?? null }),
  closeService: () => set({ serviceOpen: false, serviceId: null }),
  openRequest: () => set({ requestOpen: true }),
  closeRequest: () => set({ requestOpen: false }),
}));
