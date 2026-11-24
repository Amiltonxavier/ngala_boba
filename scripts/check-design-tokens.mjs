import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const REQUIRED_COLOR_KEYS = [
  "ink",
  "primary",
  "primaryDark",
  "primaryLight",
  "gold",
  "canvas",
  "surface",
  "muted",
  "line",
  "success",
  "danger",
];

const TOKENS_PATH = fileURLToPath(new URL("../docs/design-tokens.json", import.meta.url));

export function loadTokens(path = TOKENS_PATH) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function channel(value) {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const raw = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(raw)) throw new Error(`Cor inválida: ${hex}`);
  const r = channel(parseInt(raw.slice(0, 2), 16));
  const g = channel(parseInt(raw.slice(2, 4), 16));
  const b = channel(parseInt(raw.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function checkContrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

export function validate(tokens) {
  const failures = [];
  for (const pair of tokens.contrastPairs) {
    const fg = tokens.colors[pair.fg];
    const bg = tokens.colors[pair.bg];
    const ratio = checkContrast(fg, bg);
    const pass = ratio >= pair.min;
    console.log(
      `${pass ? "PASS" : "FAIL"} ${pair.fg}/${pair.bg} ${ratio.toFixed(2)}:1 (mín ${pair.min})`,
    );
    if (!pass) failures.push(`${pair.fg}/${pair.bg} = ${ratio.toFixed(2)}:1`);
  }
  return failures;
}

function isMain() {
  return process.argv[1] === fileURLToPath(import.meta.url);
}

if (isMain()) {
  const tokens = loadTokens();
  const missing = REQUIRED_COLOR_KEYS.filter((key) => !/^#[0-9A-Fa-f]{6}$/.test(tokens.colors[key] ?? ""));
  if (missing.length > 0) {
    console.error(`Cores obrigatórias em falta: ${missing.join(", ")}`);
    process.exitCode = 1;
  }
  const failures = validate(tokens);
  if (failures.length > 0) {
    console.error(`\nContraste reprovado: ${failures.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log("\nTodos os tokens e contrastes WCAG AA passaram.");
  }
}
