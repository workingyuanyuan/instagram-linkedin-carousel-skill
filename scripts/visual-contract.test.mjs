import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

test("renderer uses the authoritative visual-system color tokens", async () => {
  const guide = await readFile(
    path.join(skillRoot, "references", "visual-system.md"),
    "utf8"
  );
  const renderer = await readFile(
    path.join(
      skillRoot,
      "assets",
      "renderer",
      "src",
      "visual-foundation.css"
    ),
    "utf8"
  );
  const requiredTokens = [
    "--accent-primary",
    "--accent-secondary",
    "--accent-hover",
    "--accent-pressed",
    "--frame",
    "--deep",
    "--surface-dark",
    "--surface-dark-secondary",
    "--paper",
    "--paper-light",
    "--paper-letter",
    "--text-on-dark",
    "--text-muted-on-dark",
    "--text-on-light",
    "--text-muted-on-light"
  ];

  for (const token of requiredTokens) {
    const declaration = guide.match(
      new RegExp(`${token}:\\s*([^;]+);`)
    )?.[0];
    assert.ok(declaration, `visual guide is missing ${token}`);
    assert.ok(
      renderer.includes(declaration),
      `renderer must include authoritative declaration: ${declaration}`
    );
  }

  assert.doesNotMatch(renderer, /#ef6b2e|#b7431f/i);
});
