import assert from "node:assert/strict";
import test from "node:test";
import {
  cjkAwareLength,
  layoutMetadata
} from "../assets/renderer/src/layout.ts";
import { renderSlide } from "../assets/renderer/src/render-slide.ts";

test("weights CJK glyphs more heavily than narrow Latin characters", () => {
  assert.ok(cjkAwareLength("模型能力") > cjkAwareLength("model"));
});

test("marks five wrapping CJK list items for compact list treatment", () => {
  const slide = {
    id: "05",
    type: "list",
    eyebrow: "CAPABILITY MATRIX",
    title: "模型能力與成本矩陣",
    body: "結合高推理強度配置與方案配額最佳化。",
    items: [
      "主控架構與高難度推理解算",
      "中等複雜度程式碼重構",
      "快速單元測試與局部修正",
      "密集規格與語言指令任務",
      "預設執行具體實作與介面審美"
    ]
  };

  assert.deepEqual(layoutMetadata(slide), {
    density: "dense",
    itemCount: 5,
    itemDensity: "tight"
  });
});

test("keeps five concise list items large instead of shrinking by count alone", () => {
  const slide = {
    id: "04",
    type: "list",
    eyebrow: "ORCHESTRATOR / RETAINED SCOPE",
    title: "有些工作不值得下放",
    body: "委派的前提，是分工收益高於協作成本。",
    items: [
      "架構與共用契約",
      "跨模組整合",
      "高風險判斷",
      "模糊需求的拆解",
      "最終品質驗收"
    ]
  };

  assert.deepEqual(layoutMetadata(slide), {
    density: "standard",
    itemCount: 5,
    itemDensity: "standard"
  });
});

test("marks three concise process items without treating them as overflow", () => {
  const slide = {
    id: "06",
    type: "process",
    eyebrow: "ROUTING RULES",
    title: "具體路由規則與條件派發",
    body: "針對不同開發情境，明確派發相應工作。",
    items: ["介面與編輯任務", "規格與語言任務", "具體執行任務"]
  };

  assert.deepEqual(layoutMetadata(slide), {
    density: "standard",
    itemCount: 3,
    itemDensity: "standard"
  });
});

test("renders approved process items inside the routed SVG instead of bulky rows", () => {
  const slide = {
    id: "06",
    type: "process",
    eyebrow: "ROUTING RULES",
    title: "具體路由規則與條件派發",
    body: "針對不同開發情境，明確派發相應工作。",
    items: ["介面與編輯任務", "規格與語言任務", "具體執行任務"],
    visual: {
      kind: "process",
      labels: ["FLASH", "PRO", "TERRA"]
    }
  };

  const html = renderSlide(slide, 7);

  assert.match(html, /class="routing-figure routing-figure--process"/);
  assert.match(html, /data-rendered-item/);
  assert.match(html, /介面與編輯任務/);
  assert.match(html, /FLASH/);
  assert.doesNotMatch(html, /class="process-list"/);
});
