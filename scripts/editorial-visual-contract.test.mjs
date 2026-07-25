import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { renderSlide } from "../assets/renderer/src/render-slide.ts";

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

test("editorial ledger separates metric names from their explanations", () => {
  const html = renderSlide(
    {
      id: "02",
      type: "editorial",
      eyebrow: "EVALUATION LEDGER / THREE AXES",
      title: "不要只問：哪個模型最聰明？",
      items: [
        "Intelligence｜能否獨立解題",
        "Capability｜是否適合這類任務"
      ]
    },
    5
  );

  assert.match(html, /class="metric-name">Intelligence<\/span>/);
  assert.match(html, /class="metric-description">能否獨立解題<\/span>/);
  assert.match(html, /data-rendered-item/);
  assert.doesNotMatch(
    html,
    /<strong>Intelligence｜能否獨立解題<\/strong>/
  );
});
