# Design brief — ngala boba

Source of truth: the read-only FigCraft project `ngala_boba` (`figcraft/ngala_boba.figcraft`, pages
`01 · Marca & Sistema`, `02 · Cliente · Mobile`, `03 · Operações · Mobile`). No design-tool edits were
made. This brief records what the reference answers and what was assumed while implementing.

## Product

Mobile marketplace for beauty and wellbeing services in Luanda. Clients discover and book services or
publish requests; professionals, establishments and administration have their own mobile screens.
The reference contains 112 mobile screens (C01–C60, P01–P24, E01–E12, A01–A16) plus four system boards.

## Audience and voice

Clients, professionals, establishments and administrators. Portuguese (pt-AO), direct and warm
("Estou aqui. Para cuidar de ti."), short labels and actionable button text.

## Mood

Calm, trustworthy, close to the person. Green primary with warm neutral canvas; no gradients,
shadows or decorative effects in the reference.

## Brand

Tokens transcribed from the FigCraft "Foundations & Tokens" board:

- ink `#182D29`, primary `#255C4D`, canvas `#FAF9F6`, surface `#FFFFFF`, muted `#63716C`,
  line `#E2E6E0`, soft `#EAF1EB`, lime `#DDEAB0`, warm `#F5E5D5`, error `#AF3535`, success `#246247`.
- DM Sans in Regular / Medium / Semi Bold / Bold; type scale 11/13/15/17/20/24/28.
- Spacing 4/8/16/24/32/48; 390 px grid with 24 px margins; touch targets ≥44 px, buttons 52–54 px.
- Radii: input 12, button 14, image 18, card 24, screen 28.
- One 17-icon line set at 24×24, 1.8 px round stroke, plus one reused placeholder photograph.

Design system source in code: `apps/mobile/src/theme/tokens.ts`, `apps/mobile/tailwind.config.js`,
`apps/mobile/src/shared/constants/design/icons.ts`, `apps/mobile/src/shared/components/design.tsx`.

## References

Only the FigCraft project: take its exact layout, type, colour, spacing, iconography and navigation
labels; avoid inventing flows, business rules or visual alternatives.

## Constraints

- FigCraft is read-only: no pages, frames, components or styles were changed there.
- Preserve the existing Expo Router, NativeWind, TanStack Query and Zustand stack; no new runtime
  UI dependencies were added.
- Preserve the existing API-backed screens and their routes; design screens are exposed through one
  dynamic route (`/design/[code]`) linked from the welcome screen.
- Prototype `dest` ids in FigCraft are unreliable; navigation uses the `[Cxx]/[Pxx]/[Exx]/[Axx]`
  labels encoded in layer names (543 links).

## Decisions log

- 2026-11-24 — Use the FigCraft palette and DM Sans across the app, replacing the older terracotta
  palette in `tailwind.config.js` and shared components, because the reference is the visual source.
- 2026-11-24 — Render each design screen from a generated, read-only spec with absolute 390 px
  coordinates scaled to the device width; this reproduces all 112 screens without duplicating
  thousands of JSX nodes or rewriting the API-backed screens.
- 2026-11-24 — Export the 17 library icons to local PNGs and reuse the single embedded photograph;
  no icon library was added.
- 2026-11-24 — Add `nativewind/types` to mobile TypeScript types so `className` usage typechecks.
- 2026-11-24 — After the merge, keep `nativewind-env.d.ts` (already referenced by `tsconfig.json`)
  instead of duplicating the type registration.
- 2026-11-25 — Keep auth forms controlled, use one 16 px field/action rhythm and fixed 54 px primary
  actions, and clear values only after successful submissions so errors remain recoverable.
- 2026-11-25 — Render OTP as six visible cells backed by one paste-friendly, one-time-code input; this
  keeps keyboard autofill and web paste usable while the six-digit state stays visually clear.
- 2026-11-25 — Use the available service, salon and professional photos in their matching client
  screens, and use the local professional photo when an API image fails to load.
