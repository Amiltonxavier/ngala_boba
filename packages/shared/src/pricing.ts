export interface QuoteInput {
  servicePriceKz: number;
  travelKz: number;
  addonPricesKz: number[];
  commissionRate: number;
  platformFeeKz: number;
}

export interface Quote {
  serviceSubtotalKz: number;
  travelKz: number;
  commissionKz: number;
  platformFeeKz: number;
  totalKz: number;
  providerPayoutKz: number;
}

export function calculateQuote(input: QuoteInput): Quote {
  const serviceSubtotalKz =
    input.servicePriceKz + input.addonPricesKz.reduce((sum, price) => sum + price, 0);
  // Commission is charged on the service only; travel is passed through to the provider.
  const commissionKz = Math.round(input.servicePriceKz * input.commissionRate);
  const totalKz = serviceSubtotalKz + input.travelKz + input.platformFeeKz;

  return {
    serviceSubtotalKz,
    travelKz: input.travelKz,
    commissionKz,
    platformFeeKz: input.platformFeeKz,
    totalKz,
    providerPayoutKz: serviceSubtotalKz + input.travelKz - commissionKz,
  };
}

export function formatKz(amountKz: number): string {
  return `${new Intl.NumberFormat("pt-AO").format(amountKz)} Kz`;
}
