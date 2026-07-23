import assert from "node:assert/strict";
import test from "node:test";
import { validateDeck } from "./validate-deck.mjs";

const validDeck = {
  platform: "instagram",
  sourceText: "A clear system routes work through three steps. First assess risk, then dispatch, then verify.",
  caption: "A clear system makes model routing easier to inspect.",
  surface: "dark",
  grain: "standard",
  slides: [
    {
      id: "01",
      type: "cover",
      eyebrow: "ROUTING / FIELD NOTE",
      title: "Build a clear routing system",
      highlight: "routing system",
      body: "Assess risk before choosing who executes the work.",
      visual: { kind: "switchboard", labels: ["ASSESS", "DISPATCH", "VERIFY"] }
    },
    {
      id: "02",
      type: "editorial",
      eyebrow: "PRINCIPLE / DECISION PATH",
      title: "Assess before assigning",
      highlight: "Assess",
      body: "Capability and risk determine where each task belongs.",
      items: ["Capability", "Risk", "Verification"]
    },
    {
      id: "03",
      type: "process",
      eyebrow: "PROCESS / THREE STEPS",
      title: "Route the work in order",
      highlight: "in order",
      items: ["Assess risk", "Dispatch work", "Verify output"],
      visual: { kind: "process", labels: ["ASSESS", "DISPATCH", "VERIFY"] }
    },
    {
      id: "04",
      type: "conclusion",
      eyebrow: "FINAL NOTE",
      title: "Clarity makes routing inspectable",
      highlight: "Clarity",
      body: "Keep the decision path visible from assessment through verification.",
      visual: {
        kind: "rails",
        labels: ["ASSESS / RISK", "DISPATCH / WORK", "VERIFY / OUTPUT"]
      }
    }
  ]
};

test("accepts a valid pure-text Instagram deck", () => {
  assert.deepEqual(validateDeck(validDeck), []);
});

test("rejects unsupported visual settings and slide types", () => {
  const deck = structuredClone(validDeck);
  deck.surface = "white";
  deck.grain = "off";
  deck.slides[2].type = "image";

  const errors = validateDeck(deck);

  assert.ok(errors.some((error) => error.includes("surface")));
  assert.ok(errors.some((error) => error.includes("grain")));
  assert.ok(errors.some((error) => error.includes("slide type")));
});

test("rejects CTA, hashtag, emoji, and invented numeric claims", () => {
  const deck = structuredClone(validDeck);
  deck.caption = "Follow for more #AI 🚀";
  deck.slides[3].body = "This improves output by 42%.";

  const errors = validateDeck(deck);

  assert.ok(errors.some((error) => error.includes("CTA")));
  assert.ok(errors.some((error) => error.includes("hashtag")));
  assert.ok(errors.some((error) => error.includes("emoji")));
  assert.ok(errors.some((error) => error.includes("numeric claim")));
});

test("enforces platform slide-count limits", () => {
  const deck = structuredClone(validDeck);
  deck.slides = Array.from({ length: 11 }, (_, index) => ({
    ...validDeck.slides[0],
    id: String(index + 1).padStart(2, "0")
  }));

  assert.ok(
    validateDeck(deck).some((error) => error.includes("Instagram supports 4–10"))
  );
});
