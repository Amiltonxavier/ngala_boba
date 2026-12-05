import { describe, expect, it } from "vitest";
import { isRequestDraftComplete, type RequestDraft } from "./requestDraftStore";

const complete: RequestDraft = {
  categoryId: "category-1",
  categoryName: "Cabeleireiro",
  title: "Tranças para evento",
  description: "Preciso de box braids médias para um evento familiar.",
  modality: "salon",
  serviceMode: "ESTABLISHMENT",
  city: "Luanda",
  neighborhood: "Talatona",
  desiredDate: "2026-12-04",
  images: [],
};

describe("isRequestDraftComplete", () => {
  it("accepts a draft filled through the three steps", () => {
    expect(isRequestDraftComplete(complete)).toBe(true);
  });

  it("rejects an empty or partial draft", () => {
    expect(isRequestDraftComplete({ ...complete, categoryId: "" })).toBe(false);
    expect(isRequestDraftComplete({ ...complete, title: "   " })).toBe(false);
    expect(isRequestDraftComplete({ ...complete, description: "curta" })).toBe(false);
    expect(isRequestDraftComplete({ ...complete, city: "" })).toBe(false);
    expect(isRequestDraftComplete({ ...complete, neighborhood: "" })).toBe(false);
  });

  it("requires an ISO calendar date", () => {
    expect(isRequestDraftComplete({ ...complete, desiredDate: "" })).toBe(false);
    expect(isRequestDraftComplete({ ...complete, desiredDate: "04/12/2026" })).toBe(false);
  });
});
