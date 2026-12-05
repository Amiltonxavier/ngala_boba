/**
 * Angola phone input helpers. The input always shows the `+244` prefix and
 * accepts only the nine national digits, while the API keeps storing
 * `+2449XXXXXXXX` through `normalizeAngolaPhone`.
 */

export const ANGOLA_PHONE_PREFIX = "+244";

/** Nine national digits, tolerating a pasted `244` or `+244` prefix. */
export function angolaNationalDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("244")) digits = digits.slice(3);
  return digits.slice(0, 9);
}

/** Stable display value: `+244`, `+244 923`, `+244 923 000 111`. */
export function formatAngolaPhoneInput(value: string): string {
  const digits = angolaNationalDigits(value);
  if (!digits) return ANGOLA_PHONE_PREFIX;
  const parts = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)].filter(Boolean);
  return `${ANGOLA_PHONE_PREFIX} ${parts.join(" ")}`;
}

/** Value handed to the form state; empty when the user has not typed digits. */
export function angolaPhoneFormValue(value: string): string {
  const digits = angolaNationalDigits(value);
  return digits ? `${ANGOLA_PHONE_PREFIX}${digits}` : "";
}
