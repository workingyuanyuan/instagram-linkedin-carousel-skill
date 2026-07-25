import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

test("provides a download-free raster QA route for browser agents", async () => {
  const main = await readFile(
    path.join(skillRoot, "assets", "renderer", "src", "main.ts"),
    "utf8"
  );
  const exporter = await readFile(
    path.join(skillRoot, "assets", "renderer", "src", "export.ts"),
    "utf8"
  );
  const visualQa = await readFile(
    path.join(skillRoot, "assets", "renderer", "src", "visual-qa.ts"),
    "utf8"
  );

  assert.match(main, /searchParams\.has\(["']qa["']\)/);
  assert.match(main, /runVisualRegressionQa/);
  assert.match(visualQa, /qa-raster-preview/);
  assert.match(visualQa, /QA_SURFACES = \["dark", "paper"\]/);
  assert.match(exporter, /export async function captureSlide/);
});

test("blocks raster QA when rendered visuals do not match the deck contract", async () => {
  const main = await readFile(
    path.join(skillRoot, "assets", "renderer", "src", "main.ts"),
    "utf8"
  );

  assert.match(main, /assertRenderedVisualContract/);
  assert.match(main, /expects an SVG visual/);
  assert.match(main, /expects a structured editorial ledger/);
});
