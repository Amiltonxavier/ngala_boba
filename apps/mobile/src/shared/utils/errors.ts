/** Turns an unknown thrown value into a user-facing message, never an empty string. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const message = error.message.trim();
    if (message) return message;
  }
  return fallback;
}
