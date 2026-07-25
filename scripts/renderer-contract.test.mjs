import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

async function source(file) {
  return readFile(
    path.join(skillRoot, "assets", "renderer", "src", file),
    "utf8"
  );
}

test("reading copy has an explicit bundled serif contract", async () => {
  const layouts = await source("visual-layouts.css");

  assert.match(
    layouts,
    /\.slide-body[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
  assert.match(
    layouts,
    /\.metric-description[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
  assert.match(
    layouts,
    /\.scope-list strong[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
  assert.match(
    layouts,
    /\.process-description[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
});

test("visual labels use the editorial serif family", async () => {
  const foundation = await source("visual-foundation.css");
  const layouts = await source("visual-layouts.css");

  assert.match(
    foundation,
    /\.figure-label\s*\{[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
  assert.match(
    foundation,
    /\.section-label,[\s\S]*?\.figure-index,[\s\S]*?font-family:\s*var\(--font-technical\)/
  );
  assert.match(
    layouts,
    /\.process-description[\s\S]*?font-family:\s*var\(--font-editorial\)/
  );
});

test("diagram labels preserve primary and explanatory hierarchy", async () => {
  const visuals = await source("visuals.ts");

  assert.match(visuals, /class="figure-label figure-label--accent"[^>]*>ROUTE<\/text>/);
  assert.match(visuals, /class="figure-label figure-label--accent"[^>]*>MATRIX<\/text>/);
  assert.match(visuals, /class="figure-index"[^>]*>\$\{String\(index \+ 1\)/);
  assert.match(visuals, /class="figure-index allocation-primary"/);
  assert.match(visuals, /class="figure-label figure-label--large allocation-description"/);
});

test("both PNG and PDF export actions are always rendered", async () => {
  const main = await source("main.ts");

  assert.match(main, /data-export="png"[^>]*>匯出 PNG</);
  assert.match(main, /data-export="pdf"[^>]*>匯出 PDF</);
  assert.doesNotMatch(main, /const exportLabel\s*=/);
  assert.match(main, /button\.dataset\.export === "pdf"/);
});

test("rendered item text is asserted for every item-bearing slide", async () => {
  const main = await source("main.ts");

  assert.match(main, /slide\.items\?\.forEach/);
  assert.match(main, /must render item \$\{itemIndex \+ 1\}/);
});
