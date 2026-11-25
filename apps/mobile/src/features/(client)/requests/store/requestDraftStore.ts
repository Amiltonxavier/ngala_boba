import { create } from "zustand";
import type { Modality } from "@ngala/contracts";

type RequestDraft = {
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  modality: Modality;
  city: string;
  neighborhood: string;
  desiredDate: string;
};

type RequestDraftStore = RequestDraft & {
  update: (values: Partial<RequestDraft>) => void;
  reset: () => void;
};

const emptyDraft: RequestDraft = {
  categoryId: "",
  categoryName: "",
  title: "",
  description: "",
  modality: "salon",
  city: "",
  neighborhood: "",
  desiredDate: "",
};

export const useRequestDraftStore = create<RequestDraftStore>((set) => ({
  ...emptyDraft,
  update: (values) => set(values),
  reset: () => set(emptyDraft),
}));
