// One-off: wait for the OTP rate-limit window of cliente@exemplo.ao to pass,
// then run request -> read Ethereal preview -> verify -> /auth/me.
import { writeFileSync, readFileSync } from "node:fs";

const API = "http://127.0.0.1:3000/api/v1";
const LOG = "/tmp/codebuff-process-jqVsNM/stdout.log";
const STATUS = "/tmp/cliente-login-status.json";
const EMAIL = "cliente@exemplo.ao";
const FREE_AT = Date.parse("2026-12-01T14:33:54.160Z") + 5_000;

const state = { startedAt: new Date().toISOString(), freeAt: new Date(FREE_AT).toISOString(), phase: "waiting" };
const save = () => writeFileSync(STATUS, JSON.stringify(state, null, 2));

async function post(path, body) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

save();
const waitMs = FREE_AT - Date.now();
if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));

try {
  state.phase = "requesting";
  save();
  const req = await post("/auth/otp/request", { email: EMAIL });
  state.request = { status: req.status, body: req.json };
  save();
  if (req.status !== 201) throw new Error(`otp/request devolveu ${req.status}`);

  state.phase = "locating-mail";
  save();
  let previewUrl = null;
  for (let i = 0; i < 20 && !previewUrl; i++) {
    const log = readFileSync(LOG, "utf8");
    const urls = [...log.matchAll(/Ethereal\): (https:\/\/ethereal\.email\/message\/\S+)/g)];
    if (urls.length) previewUrl = urls.at(-1)[1];
    else await new Promise((r) => setTimeout(r, 1000));
  }
  if (!previewUrl) throw new Error("URL de pré-visualização não encontrada no log");
  state.previewUrl = previewUrl;

  state.phase = "reading-mail";
  save();
  const html = await (await fetch(previewUrl)).text();
  const code = html.match(/O teu código de acesso é: (\d{6})/)?.[1];
  if (!code) throw new Error("código não encontrado na mensagem");
  state.phase = "verifying";
  save();

  const verify = await post("/auth/otp/verify", { email: EMAIL, code });
  state.verify = { status: verify.status, body: verify.json };
  save();
  if (verify.status !== 201) throw new Error(`otp/verify devolveu ${verify.status}`);

  const token = verify.json.data.accessToken;
  const me = await fetch(`${API}/auth/me`, { headers: { authorization: `Bearer ${token}` } });
  state.me = { status: me.status, body: await me.json() };
  state.phase = "done";
  save();
} catch (error) {
  state.phase = "failed";
  state.error = String(error);
  save();
  process.exitCode = 1;
}
