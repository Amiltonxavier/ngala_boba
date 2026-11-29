/** First word of a full name, used in greetings. Returns "" when absent. */
export function firstName(fullName: string | null | undefined): string {
  const trimmed = fullName?.trim() ?? "";
  return trimmed ? trimmed.split(/\s+/)[0] : "";
}
