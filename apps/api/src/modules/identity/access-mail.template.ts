// Single transactional template for the access code ("credenciais de acesso").
// Colours mirror apps/mobile/src/theme/tokens.ts so the e-mail matches the app.

const palette = {
  ink: "#182D29",
  primary: "#255C4D",
  canvas: "#FAF9F6",
  surface: "#FFFFFF",
  muted: "#63716C",
  line: "#E2E6E0",
  soft: "#EAF1EB",
} as const;

export interface AccessMailContent {
  subject: string;
  text: string;
  html: string;
}

export function buildAccessMail(code: string, ttlMinutes: number): AccessMailContent {
  const subject = "O teu código de acesso à Ngala boba";

  const text = [
    "Ngala boba",
    "",
    `O teu código de acesso é: ${code}`,
    "",
    `Expira em ${ttlMinutes} minutos. Não o partilhes com ninguém.`,
    "Se não pediste este código, ignora esta mensagem.",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="pt">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background:${palette.canvas};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${palette.canvas};padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:${palette.surface};border:1px solid ${palette.line};border-radius:24px;overflow:hidden;font-family:'DM Sans',Arial,Helvetica,sans-serif;">
            <tr>
              <td style="padding:32px 32px 8px 32px;">
                <p style="margin:0;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:${palette.muted};">Ngala boba</p>
                <h1 style="margin:12px 0 0 0;font-size:24px;line-height:32px;color:${palette.ink};">O teu código de acesso</h1>
                <p style="margin:12px 0 0 0;font-size:15px;line-height:23px;color:${palette.muted};">
                  Usa o código abaixo para entrar na tua conta. Não é preciso palavra-passe.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px;">
                <div style="background:${palette.soft};border-radius:18px;padding:24px;text-align:center;">
                  <p style="margin:0;font-size:13px;color:${palette.muted};">Código de acesso</p>
                  <p style="margin:8px 0 0 0;font-size:36px;line-height:44px;font-weight:700;letter-spacing:0.3em;color:${palette.primary};font-family:'Courier New',monospace;">
                    ${code}
                  </p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 32px 32px;">
                <p style="margin:0;font-size:14px;line-height:22px;color:${palette.muted};">
                  O código expira em <strong style="color:${palette.ink};">${ttlMinutes} minutos</strong>.
                  Não o partilhes com ninguém — a Ngala boba nunca te pede o código por telefone.
                </p>
                <p style="margin:20px 0 0 0;padding-top:20px;border-top:1px solid ${palette.line};font-size:13px;line-height:20px;color:${palette.muted};">
                  Se não pediste este código, podes ignorar esta mensagem.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
