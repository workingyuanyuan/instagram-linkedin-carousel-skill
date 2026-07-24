import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  assertApprovedCopy,
  createApprovalReceipt,
  formatApprovedDraft
} from "./copy-integrity.mjs";

const deck = {
  platform: "instagram",
  sourceText: "Route work by capability, cost, and risk.",
  caption: "A visible routing policy makes delegation reviewable.",
  surface: "dark",
  grain: "standard",
  slides: [
    {
      id: "01",
      type: "cover",
      eyebrow: "ROUTING / POLICY",
      title: "Make routing reviewable",
      highlight: "routing",
      body: "Keep the decision path visible.",
      visual: { kind: "switchboard", labels: ["ASSESS", "ROUTE", "VERIFY"] }
    },
    {
      id: "02",
      type: "editorial",
      eyebrow: "CAPABILITY / FIT",
      title: "Match work to capability",
      highlight: "capability",
      items: ["Reasoning", "Implementation", "Verification"]
    },
    {
      id: "03",
      type: "process",
      eyebrow: "PROCESS / THREE STEPS",
      title: "Route in three explicit steps",
      highlight: "three explicit steps",
      items: ["Assess the task", "Select the worker", "Verify the result"],
      visual: { kind: "process", labels: ["ASSESS", "SELECT", "VERIFY"] }
    },
    {
      id: "04",
      type: "conclusion",
      eyebrow: "FINAL NOTE",
      title: "Visible rules make delegation auditable",
      highlight: "Visible rules",
      body: "Use the same approved words in review and rendering.",
      visual: { kind: "rails", labels: ["APPROVE", "RENDER"] }
    }
  ]
};

test("formats the review draft directly from canonical deck fields", () => {
  const draft = formatApprovedDraft(deck);

  assert.match(draft, /Carousel 逐頁簡報腳本 \(Slide-by-Slide Draft\)/);
  assert.match(draft, /Make routing reviewable/);
  assert.match(draft, /Assess the task/);
  assert.match(draft, /ASSESS/);
  assert.match(draft, /A visible routing policy makes delegation reviewable/);
});

test("approval receipt rejects any later copy drift", () => {
  const receipt = createApprovalReceipt(deck);
  const changed = structuredClone(deck);
  changed.slides[2].items[1] = "Choose a different worker";

  assert.doesNotThrow(() => assertApprovedCopy(deck, receipt));
  assert.throws(
    () => assertApprovedCopy(changed, receipt),
    /does not match the user-approved draft/
  );
});

test("approval receipt survives JSON serialization without changing identity", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-approval-test-"));
  const receiptPath = path.join(root, "approval.json");

  try {
    const receipt = createApprovalReceipt(deck);
    await writeFile(receiptPath, JSON.stringify(receipt), "utf8");
    const restored = JSON.parse(await readFile(receiptPath, "utf8"));

    assert.doesNotThrow(() => assertApprovedCopy(deck, restored));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
