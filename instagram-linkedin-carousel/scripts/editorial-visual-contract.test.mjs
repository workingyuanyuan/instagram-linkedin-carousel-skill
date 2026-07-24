import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

test("editorial slides render an explicit visual instead of repeating body copy", async () => {
  const renderer = await readFile(
    path.join(
      skillRoot,
      "assets",
      "renderer",
      "src",
      "render-slide.ts"
    ),
    "utf8"
  );

  assert.match(
    renderer,
    /function editorialVisual[\s\S]*slide\.visual[\s\S]*renderVisual\(slide\)/
  );
  assert.doesNotMatch(
    renderer,
    /editorial-pull[\s\S]{0,120}\$\{body\(slide\)\}/
  );
});
