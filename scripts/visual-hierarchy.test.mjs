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

async function source(file) {
  return readFile(
    path.join(skillRoot, "assets", "renderer", "src", file),
    "utf8"
  );
}

test("cover restores the tall switchboard geometry and density-aware scale", async () => {
  const visuals = await source("visuals.ts");
  const layouts = await source("visual-layouts.css");

  assert.match(visuals, /viewBox="0 0 460 480"/);
  assert.match(
    layouts,
    /\.slide--cover \.slide-content\s*\{[\s\S]*?grid-template-rows:\s*minmax\(38cqw,\s*auto\)/
  );
  assert.match(
    layouts,
    /\.slide--cover\[data-density="compact"\] \.slide-content\s*\{[\s\S]*?grid-template-rows:\s*minmax\(32cqw,\s*auto\)/
  );
  assert.match(
    layouts,
    /\.slide--cover\[data-density="dense"\] \.slide-content\s*\{[\s\S]*?grid-template-rows:\s*minmax\(46cqw,\s*auto\)/
  );
  assert.match(
    layouts,
    /\.cover-visual\s*\{[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;[\s\S]*?min-height:\s*0;/
  );
  assert.match(
    layouts,
    /\.routing-figure--switchboard\s*\{[\s\S]*?width:\s*64cqw;[\s\S]*?height:\s*auto;[\s\S]*?max-width:\s*100%;[\s\S]*?min-height:\s*0;[\s\S]*?flex:\s*0 1 auto;/
  );
  assert.match(
    layouts,
    /\.slide--cover\[data-density="compact"\] \.routing-figure--switchboard\s*\{[\s\S]*?width:\s*70cqw;/
  );
  assert.match(
    layouts,
    /\.slide--cover\[data-density="dense"\] \.routing-figure--switchboard\s*\{[\s\S]*?width:\s*56cqw;/
  );
});

test("cover keeps the drawn field dominant by stepping copy scale down", async () => {
  const layouts = await source("visual-layouts.css");
  const main = await source("main.ts");

  for (const step of ["tight", "compact"]) {
    assert.match(
      layouts,
      new RegExp(`\\.slide--cover\\[data-copy-fit="${step}"\\] h2\\s*\\{[\\s\\S]*?font-size:`)
    );
    assert.match(
      layouts,
      new RegExp(
        `\\.slide--cover\\[data-copy-fit="${step}"\\] \\.slide-deck\\s*\\{[\\s\\S]*?font-size:`
      )
    );
  }

  assert.match(main, /const COVER_COPY_SHARE = 0\.44;/);
  assert.match(main, /COVER_COPY_FIT_STEPS = \["", "tight", "compact"\]/);
  assert.match(main, /await document\.fonts\?\.ready;/);
  assert.match(
    main,
    /copy\.scrollHeight <= content\.clientHeight \* COVER_COPY_SHARE/
  );
  assert.match(main, /await fitCoverCopy\(preview\);/);
});

test("process pairs technical labels with visible approved descriptions", () => {
  const html = renderSlide(
    {
      id: "03",
      type: "process",
      eyebrow: "AGENTS.MD / ROUTING PROTOCOL",
      title: "把分工寫成系統",
      items: ["任務進入", "判斷能力與風險", "選擇合格模型"],
      visual: {
        kind: "process",
        labels: ["TASK_IN", "RISK_EVAL", "DISPATCH"]
      }
    },
    5
  );

  assert.match(
    html,
    /class="figure-label figure-label--large process-label"[^>]*>TASK_IN/
  );
  assert.match(html, /class="process-description"[^>]*>任務進入/);
  assert.match(html, /class="figure-route figure-route--secondary figure-rule--dashed"/);
});

test("conclusion groups four labels into two primary-description pairs", () => {
  const html = renderSlide(
    {
      id: "05",
      type: "conclusion",
      eyebrow: "ALLOCATION PRINCIPLE / FINAL NOTE",
      title: "把昂貴推理留在真正需要判斷的地方",
      body: "架構、整合與驗收由主 Agent 掌握。",
      visual: {
        kind: "rails",
        labels: [
          "HIGH REASONING",
          "ARCHITECTURE / INTEGRATION / ACCEPTANCE",
          "HIGH EFFICIENCY",
          "CLEAR / BOUNDED / VERIFIABLE EXECUTION"
        ]
      }
    },
    5
  );

  assert.equal((html.match(/allocation-primary/g) ?? []).length, 2);
  assert.equal((html.match(/allocation-description/g) ?? []).length, 2);
  assert.match(
    html,
    /allocation-primary"[^>]*>HIGH REASONING<\/text>[\s\S]*allocation-description"[^>]*>ARCHITECTURE/
  );
});
