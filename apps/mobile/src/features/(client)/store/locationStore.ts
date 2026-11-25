import { create } from "zustand";
type LocationState = { city: string; neighborhood: string; setLocation: (city: string, neighborhood: string) => void };
export const useLocationStore = create<LocationState>((set) => ({ city: "Luanda", neighborhood: "", setLocation: (city, neighborhood) => set({ city, neighborhood }) }));
