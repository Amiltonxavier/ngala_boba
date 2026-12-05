import { describe, expect, it } from "vitest";
import { normalizeAngolaPhone } from "@ngala/contracts";
import {
  angolaPhoneFormValue,
  formatAngolaPhoneInput,
} from "./phone";

describe("formatAngolaPhoneInput", () => {
  it("starts with the +244 prefix even when empty", () => {
    expect(formatAngolaPhoneInput("")).toBe("+244");
    expect(formatAngolaPhoneInput("+244 ")).toBe("+244");
  });

  it("groups the nine national digits", () => {
    expect(formatAngolaPhoneInput("923000111")).toBe("+244 923 000 111");
    expect(formatAngolaPhoneInput("+244 923 000 111")).toBe("+244 923 000 111");
    expect(formatAngolaPhoneInput("244923000111")).toBe("+244 923 000 111");
  });

  it("keeps at most nine digits and keeps the prefix while deleting", () => {
    expect(formatAngolaPhoneInput("923000111999")).toBe("+244 923 000 111");
    expect(formatAngolaPhoneInput("+244")).toBe("+244");
    expect(formatAngolaPhoneInput("+244 9")).toBe("+244 9");
  });
});

describe("angolaPhoneFormValue", () => {
  it("hands the form a value that normalizeAngolaPhone accepts", () => {
    for (const input of ["923000111", "244923000111", "+244 923 000 111"]) {
      expect(normalizeAngolaPhone(angolaPhoneFormValue(input))).toBe("+244923000111");
    }
    expect(angolaPhoneFormValue("")).toBe("");
  });
});
