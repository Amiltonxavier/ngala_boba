import { describe, expect, it } from "vitest";
import { calculateQuote } from "../src/pricing";

describe("calculateQuote", () => {
  it("snapshots service price, commission and total for an in-salon booking", () => {
    const quote = calculateQuote({
      servicePriceKz: 18000,
      travelKz: 0,
      addonPricesKz: [],
      commissionRate: 0.1,
      platformFeeKz: 1000,
    });

    expect(quote).toEqual({
      serviceSubtotalKz: 18000,
      travelKz: 0,
      commissionKz: 1800,
      platformFeeKz: 1000,
      totalKz: 19000,
      providerPayoutKz: 16200,
    });
  });

  it("adds travel and add-ons to the customer total but not to the commission base", () => {
    const quote = calculateQuote({
      servicePriceKz: 15000,
      travelKz: 2500,
      addonPricesKz: [1000, 500],
      commissionRate: 0.1,
      platformFeeKz: 1000,
    });

    expect(quote.serviceSubtotalKz).toBe(16500);
    expect(quote.commissionKz).toBe(1500);
    expect(quote.totalKz).toBe(20000);
    expect(quote.providerPayoutKz).toBe(17500);
  });

  it("keeps integers because Angolan kwanza amounts are whole units", () => {
    const quote = calculateQuote({
      servicePriceKz: 12345,
      travelKz: 0,
      addonPricesKz: [],
      commissionRate: 0.1,
      platformFeeKz: 1000,
    });

    expect(Number.isInteger(quote.commissionKz)).toBe(true);
    expect(quote.totalKz).toBe(13345);
  });
});
