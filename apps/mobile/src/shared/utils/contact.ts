/**
 * Deep links for the provider contact actions. Phone numbers are always the
 * normalized `+2449XXXXXXXX` value returned only by the authenticated detail.
 */

export function telUrl(phone: string): string {
  return `tel:${phone}`;
}

/** wa.me expects the number without `+` or spaces. */
export function whatsappContactUrl(phone: string, message = ""): string {
  const digits = phone.replace(/\D/g, "");
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export function smsUrl(phone: string, body = "", platform: "ios" | "android" = "android"): string {
  const query = body ? `body=${encodeURIComponent(body)}` : "";
  if (!query) return `sms:${phone}`;
  return platform === "ios" ? `sms:${phone}&${query}` : `sms:${phone}?${query}`;
}

export function mailtoUrl(email: string, subject = "", body = ""): string {
  const params = [
    subject ? `subject=${encodeURIComponent(subject)}` : "",
    body ? `body=${encodeURIComponent(body)}` : "",
  ].filter(Boolean);
  return `mailto:${encodeURIComponent(email)}${params.length ? `?${params.join("&")}` : ""}`;
}
