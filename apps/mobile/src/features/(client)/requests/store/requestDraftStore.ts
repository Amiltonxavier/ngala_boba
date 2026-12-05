import { create } from "zustand";
import type { Modality } from "@ngala/contracts";

export type RequestDraft = {
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  modality: Modality;
  serviceMode: "ESTABLISHMENT" | "DOMICILE" | "BOTH";
  city: string;
  neighborhood: string;
  desiredDate: string;
  /** URLs returned by the metadata-stripping request upload. */
  images: string[];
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
  serviceMode: "ESTABLISHMENT",
  city: "",
  neighborhood: "",
  desiredDate: "",
  images: [],
};

/** A draft is publishable once every step has valid, minimally complete values. */
export function isRequestDraftComplete(
  draft: Pick<RequestDraft, "categoryId" | "title" | "description" | "city" | "neighborhood" | "desiredDate">,
): boolean {
  return Boolean(
    draft.categoryId &&
      draft.title.trim().length >= 5 &&
      draft.description.trim().length >= 10 &&
      draft.city.trim().length >= 2 &&
      draft.neighborhood.trim().length >= 2 &&
      /^\d{4}-\d{2}-\d{2}$/.test(draft.desiredDate),
  );
}

export const useRequestDraftStore = create<RequestDraftStore>((set) => ({
  ...emptyDraft,
  update: (values) => set(values),
  reset: () => set(emptyDraft),
}));
