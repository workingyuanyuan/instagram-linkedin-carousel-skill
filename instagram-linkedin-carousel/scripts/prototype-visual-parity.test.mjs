import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  ".."
);
const skillRoot = path.join(repositoryRoot, "instagram-linkedin-carousel");
const rendererSource = path.join(skillRoot, "assets", "renderer", "src");

async function source(relativePath) {
  return readFile(path.join(repositoryRoot, relativePath), "utf8");
}

test("portable renderer owns the canonical visual foundation", async () => {
  const renderer = await source(
    "instagram-linkedin-carousel/assets/renderer/src/main.ts"
  );
  const foundation = await readFile(
    path.join(rendererSource, "visual-foundation.css"),
    "utf8"
  );

  assert.match(renderer, /import "\.\/visual-foundation\.css";/);
  assert.doesNotMatch(renderer, /import "\.\/style\.css";/);
  assert.match(foundation, /\.slide::before/);
  assert.match(foundation, /\.slide::after/);
});

test("development prototype consumes the canonical foundation when present", async (t) => {
  let prototype;
  try {
    prototype = await source("prototype/src/main.tsx");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    t.skip("portable Skill archive intentionally excludes the development prototype");
    return;
  }

  assert.match(
    prototype,
    /import "\.\.\/\.\.\/instagram-linkedin-carousel\/assets\/renderer\/src\/visual-foundation\.css";/
  );
  assert.match(
    prototype,
    /import "\.\.\/\.\.\/instagram-linkedin-carousel\/assets\/renderer\/src\/visual-layouts\.css";/
  );
  assert.doesNotMatch(prototype, /import "\.\/styles\.css";/);
});

test("canonical foundation preserves the approved atmospheric field", async () => {
  const foundation = await readFile(
    path.join(rendererSource, "visual-foundation.css"),
    "utf8"
  );

  assert.match(
    foundation,
    /radial-gradient\(circle at 18% 16%, rgb\(169 93 53 \/ 9%\), transparent 34%\)/
  );
  assert.match(
    foundation,
    /radial-gradient\(circle at 80% 70%, rgb\(64 54 44 \/ 17%\), transparent 42%\)/
  );
  assert.match(foundation, /linear-gradient\(112deg,/);
  assert.equal(
    (foundation.match(/repeating-linear-gradient\(/g) ?? []).length,
    2
  );
  assert.match(
    foundation,
    /mask-image:\s*linear-gradient\(to bottom, transparent, #000 18%, #000 82%, transparent\)/
  );
});

test("canonical layouts retain local copy masks and all five page types", async () => {
  const layouts = await readFile(
    path.join(rendererSource, "visual-layouts.css"),
    "utf8"
  );

  for (const pageType of [
    "cover",
    "editorial",
    "process",
    "list",
    "conclusion"
  ]) {
    assert.match(layouts, new RegExp(`\\.slide--${pageType}\\b`));
  }

  for (const copyZone of [
    "cover-copy",
    "editorial-copy",
    "process-copy",
    "conclusion-copy"
  ]) {
    assert.match(
      layouts,
      new RegExp(`\\.${copyZone}[\\s\\S]*?var\\(--content-mask\\)`)
    );
  }
});

test("visual foundation defines both Dark and Paper surface contracts", async () => {
  const foundation = await readFile(
    path.join(rendererSource, "visual-foundation.css"),
    "utf8"
  );

  assert.match(
    foundation,
    /\.carousel-preview\[data-surface="dark"\][\s\S]*?--slide-field:\s*#10110f/
  );
  assert.match(
    foundation,
    /\.carousel-preview\[data-surface="paper"\][\s\S]*?--slide-field:\s*#e8dfcf/
  );
  assert.match(
    foundation,
    /\.carousel-preview\[data-surface="paper"\][\s\S]*?--content-mask:\s*rgb\(232 223 207 \/ 92%\)/
  );
});

test("renderer QA exercises live DOM and raster output for both surfaces", async () => {
  const main = await source(
    "instagram-linkedin-carousel/assets/renderer/src/main.ts"
  );
  const qa = await source(
    "instagram-linkedin-carousel/assets/renderer/src/visual-qa.ts"
  );

  assert.match(main, /runVisualRegressionQa/);
  assert.match(qa, /const QA_SURFACES = \["dark", "paper"\]/);
  assert.match(qa, /assertLiveDomVisualContract/);
  assert.match(qa, /assertRasterVisualContract/);
  assert.match(qa, /EXPECTED_PAGE_TYPES/);
});
