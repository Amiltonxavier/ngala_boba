import test from "node:test";
import assert from "node:assert/strict";
import { checkContrast, REQUIRED_COLOR_KEYS, loadTokens } from "./check-design-tokens.mjs";

test("checkContrast: tinta sobre canvas passa AA de corpo", () => {
  assert.ok(checkContrast("#1F1B18", "#FBF7F3") >= 4.5);
});

test("checkContrast: branco sobre primário passa AA de corpo", () => {
  assert.ok(checkContrast("#FFFFFF", "#B8472B") >= 4.5);
});

test("checkContrast: branco sobre primário escuro passa AA de corpo", () => {
  assert.ok(checkContrast("#FFFFFF", "#8E3520") >= 4.5);
});

test("checkContrast: texto secundário sobre canvas passa AA de corpo", () => {
  assert.ok(checkContrast("#6B625A", "#FBF7F3") >= 4.5);
});

test("checkContrast: preto sobre preto é 1", () => {
  assert.equal(checkContrast("#000000", "#000000"), 1);
});

test("tokens: todas as cores obrigatórias existem", () => {
  const tokens = loadTokens();
  for (const key of REQUIRED_COLOR_KEYS) {
    assert.match(tokens.colors[key], /^#[0-9A-Fa-f]{6}$/, `${key} em falta`);
  }
  assert.equal(tokens.radius.card, 20);
});
