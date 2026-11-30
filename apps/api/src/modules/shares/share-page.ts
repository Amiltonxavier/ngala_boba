/**
 * Server-rendered public page for a share link. It is intentionally
 * dependency-free and receives only the already-filtered public fields, so no
 * phone, e-mail, exact coordinates, proposals or booking data can leak.
 */

export interface PublicProviderShare {
  displayName: string;
  photoUrl: string | null;
  bio: string;
  city: string;
  neighborhood: string;
  rating: number | null;
  reviewCount: number;
  categories: string[];
  services: Array<{ name: string; priceKz: number; durationMinutes: number }>;
}

export interface PublicRequestShare {
  title: string;
  description: string;
  desiredDate: string;
  city: string;
  neighborhood: string;
  categoryName: string;
  photoUrl: string | null;
}

export type PublicShareView =
  | {
      kind: "provider";
      expiresAt: Date;
      appUrl: string;
      provider: PublicProviderShare;
    }
  | {
      kind: "request";
      expiresAt: Date;
      appUrl: string;
      request: PublicRequestShare;
    };

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function formatDesiredDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function formatKz(value: number): string {
  return `${value.toLocaleString("pt-AO")} Kz`;
}

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="pt">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title>${escapeHtml(title)} · Ngala boba</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; padding: 24px 16px;
      background: #f2f5ef; color: #1c2b26;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex; justify-content: center;
    }
    main { width: 100%; max-width: 560px; }
    .brand { display: inline-block; margin-bottom: 18px; color: #255c4d; font-weight: 700; letter-spacing: .2px; }
    .card { background: #fff; border-radius: 20px; padding: 20px; box-shadow: 0 8px 30px rgba(28, 43, 38, .08); }
    .photo { width: 100%; height: 220px; object-fit: cover; border-radius: 16px; background: #dfe7e0; display: block; }
    h1 { margin: 18px 0 6px; font-size: 26px; line-height: 1.2; }
    h2 { margin: 22px 0 8px; font-size: 16px; }
    p { margin: 8px 0; line-height: 1.5; color: #52615b; }
    .meta { color: #255c4d; font-weight: 600; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #eef1ec; font-size: 15px; }
    li:last-child { border-bottom: 0; }
    .price { color: #255c4d; font-weight: 700; white-space: nowrap; }
    .button { display: block; margin-top: 20px; padding: 15px; border-radius: 14px; background: #255c4d; color: #fff; text-align: center; font-weight: 700; text-decoration: none; }
    .footer { margin-top: 14px; text-align: center; font-size: 12px; color: #7b8a83; }
    .empty { padding: 28px 0; text-align: center; }
  </style>
</head>
<body>
  <main>
    <span class="brand">Ngala boba</span>
    <section class="card">${body}</section>
    <p class="footer">Esta página mostra apenas informação pública.</p>
  </main>
</body>
</html>`;
}

export function renderSharePage(share: PublicShareView): string {
  const body =
    share.kind === "provider"
      ? renderProvider(share)
      : renderRequest(share);

  return layout(share.kind === "provider" ? share.provider.displayName : share.request.title, body);
}

function renderProvider(share: Extract<PublicShareView, { kind: "provider" }>): string {
  const provider = share.provider;
  const photo = provider.photoUrl
    ? `<img class="photo" src="${escapeHtml(provider.photoUrl)}" alt="" />`
    : "";
  const rating =
    provider.rating !== null
      ? `★ ${provider.rating.toLocaleString("pt-AO")} (${provider.reviewCount})`
      : "Ainda sem avaliações";
  const services = provider.services.length
    ? `<ul>${provider.services
        .map(
          (service) =>
            `<li><span>${escapeHtml(service.name)}<br /><small>${service.durationMinutes} min</small></span><span class="price">${escapeHtml(formatKz(service.priceKz))}</span></li>`,
        )
        .join("")}</ul>`
    : `<p class="empty">Ainda não há serviços públicos.</p>`;

  return `${photo}
    <h1>${escapeHtml(provider.displayName)}</h1>
    <p class="meta">${escapeHtml(provider.categories.join(" · ") || "Profissional")}</p>
    <p class="meta">${escapeHtml(provider.neighborhood)}, ${escapeHtml(provider.city)} · ${escapeHtml(rating)}</p>
    <p>${escapeHtml(provider.bio)}</p>
    <h2>Serviços</h2>
    ${services}
    <a class="button" href="${escapeHtml(share.appUrl)}">Abrir na app</a>
    <p class="footer">Link válido até ${formatDate(share.expiresAt)}.</p>`;
}

function renderRequest(share: Extract<PublicShareView, { kind: "request" }>): string {
  const request = share.request;
  const photo = request.photoUrl
    ? `<img class="photo" src="${escapeHtml(request.photoUrl)}" alt="" />`
    : "";

  return `${photo}
    <h1>${escapeHtml(request.title)}</h1>
    <p class="meta">${escapeHtml(request.categoryName)} · ${escapeHtml(request.neighborhood)}, ${escapeHtml(request.city)}</p>
    <p class="meta">Data pretendida: ${escapeHtml(formatDesiredDate(request.desiredDate))}</p>
    <h2>Descrição</h2>
    <p>${escapeHtml(request.description)}</p>
    <a class="button" href="${escapeHtml(share.appUrl)}">Abrir na app</a>
    <p class="footer">Link válido até ${formatDate(share.expiresAt)}.</p>`;
}

/** Clear state for a revoked, expired or unknown link. */
export function renderShareUnavailable(title: string, message: string): string {
  return layout(
    title,
    `<h1>${escapeHtml(title)}</h1>
     <p>${escapeHtml(message)}</p>
     <p class="footer">Pede um novo link a quem partilhou.</p>`,
  );
}
