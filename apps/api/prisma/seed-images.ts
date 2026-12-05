/**
 * Deterministic demo image catalogue.
 *
 * Seeded rows must look like the service they represent instead of random
 * landscapes. The URLs are stable Unsplash photo ids (no API key, no random
 * seed); each category has three images so services, portfolio and request
 * references can reuse a matching picture. Attribution/licence notes live in
 * `docs/user-account.md`.
 */

const CATEGORY_PHOTOS = [
  // Barbearia e cuidados masculinos.
  [
    "photo-1503951914875-452162b0f3f1",
    "photo-1622286342621-4bd786c2447c",
    "photo-1599351431202-1e0f0137899a",
  ],
  // Cabeleireiro, penteados e tranças.
  [
    "photo-1522337360788-8b13dee7a37e",
    "photo-1560066984-138dadb4c035",
    "photo-1519699047748-de8e457a634e",
  ],
  // Manicure e pedicure.
  [
    "photo-1604654894610-df63bc536371",
    "photo-1610992015732-2449b76344bc",
    "photo-1632345031435-8727f6897d53",
  ],
  // Aplicação/manutenção de perucas e lace.
  [
    "photo-1595476108010-b4d1f102b1b1",
    "photo-1522337094846-8a818192de1f",
    "photo-1580618672591-eb180b1a973f",
  ],
  // Maquilhagem e preparação de eventos.
  [
    "photo-1487412947147-5cebf100ffc2",
    "photo-1522335789203-aabd1fc54bc9",
    "photo-1512496015851-a90fb38ba796",
  ],
] as const;

const CATEGORY_SLUGS = [
  "barbearia-cuidados-masculinos",
  "cabeleireiro-penteados-trancas",
  "manicure-pedicure",
  "aplicacao-manutencao-perucas",
  "maquilhagem-preparacao-eventos",
] as const;

const PORTRAITS = [
  "photo-1494790108377-be9c29b29330",
  "photo-1500648767791-00dcc994a43e",
  "photo-1531123897727-8f129e1688ce",
  "photo-1544005313-94ddf0286df2",
  "photo-1534528741775-53994a69daeb",
] as const;

const DOCUMENTS = [
  "photo-1554224155-6726b3ff858f",
  "photo-1450101499163-c8848c66ca85",
] as const;

const unsplash = (photoId: string, width: number): string =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=80`;

const pick = <T>(values: readonly T[], index: number): T =>
  values[Math.abs(index) % values.length]!;

/** Photo for a top-level category index (`0`–`4`) and a slot. */
export function categoryPhoto(categoryIndex: number, slot = 0, width = 800): string {
  const photos = CATEGORY_PHOTOS[Math.abs(categoryIndex) % CATEGORY_PHOTOS.length]!;
  return unsplash(pick(photos, slot), width);
}

/** Same catalogue addressed by the category slug used in the base seed. */
export function categoryPhotoForSlug(slug: string, slot = 0, width = 800): string {
  const index = CATEGORY_SLUGS.indexOf(slug as (typeof CATEGORY_SLUGS)[number]);
  return categoryPhoto(index < 0 ? 0 : index, slot, width);
}

/** Portrait avatar, stable per seed string (e-mail, name or slug). */
export function portraitPhoto(seed: string, width = 400): string {
  const sum = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  return unsplash(pick(PORTRAITS, sum), width);
}

/** Plausible identity/verification document, never a random landscape. */
export function documentPhoto(seed: string): string {
  const sum = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  return unsplash(pick(DOCUMENTS, sum), 800);
}
