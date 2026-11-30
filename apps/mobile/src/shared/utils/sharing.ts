/** Text and URL helpers for the WhatsApp share flow, kept free of React Native imports. */

export type ShareKind = "provider" | "request";

export function buildShareText(input: { kind: ShareKind; title: string; url: string }): string {
  return input.kind === "provider"
    ? `Vê o perfil de ${input.title} na Ngala boba: ${input.url}`
    : `Tenho um pedido na Ngala boba: ${input.title}. Vê os detalhes: ${input.url}`;
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Human label for the link expiry (`YYYY-MM-DD`), matching the app's date style. */
export function shareExpiryLabel(expiresAt: string): string {
  return expiresAt.slice(0, 10);
}
