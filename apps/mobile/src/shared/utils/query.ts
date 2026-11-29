export type QueryParams = Record<string, unknown>;

/**
 * Builds the `?a=1&b=2` suffix used by the API services. `undefined`, `null`
 * and empty strings are omitted so an empty filter never reaches the server.
 */
export function buildQuery(params?: object): string {
  const values = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    values.set(key, String(value));
  });
  const encoded = values.toString();
  return encoded ? `?${encoded}` : "";
}
