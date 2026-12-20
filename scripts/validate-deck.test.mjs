import assert from "node:assert/strict";
import test from "node:test";
import { validateDeck } from "./validate-deck.mjs";

const validDeck = {
  platform: "instagram",
  sourceText: "A clear system routes work through three steps. First assess risk, then dispatch, then verify.",
  caption: "A clear system makes model routing easier to inspect.",
  surface: "dark",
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
  deck.slides[2].type = "image";

  const errors = validateDeck(deck);

  assert.ok(errors.some((error) => error.includes("surface")));
  assert.ok(errors.some((error) => error.includes("slide type")));
});

test("accepts legacy paper surface and grain fields", () => {
  const deck = structuredClone(validDeck);
  deck.surface = "paper";
  deck.grain = "heavy";
  assert.deepEqual(validateDeck(deck), []);
  deck.surface = "light";
  assert.deepEqual(validateDeck(deck), []);
});

test("checks eyebrows for CTA and invented numbers", () => {
  const deck = structuredClone(validDeck);
  deck.slides[1].eyebrow = "STEP 7 / FOLLOW FOR MORE";
  const errors = validateDeck(deck);
  assert.ok(errors.some((error) => error.includes("CTA")));
  assert.ok(errors.some((error) => error.includes("numeric claim")));
});

test("rejects process visuals with more labels than the renderer shows", () => {
  const deck = structuredClone(validDeck);
  deck.slides[1].visual = { kind: "process", labels: ["A", "B", "C", "D", "E", "F", "G"] };
  delete deck.slides[1].items;
  assert.ok(
    validateDeck(deck).some((error) => error.includes("process visual requires 2–6 labels"))
  );
});

test("rejects slides whose combined copy cannot fit at the minimum type size", () => {
  const deck = structuredClone(validDeck);
  deck.slides[2].title = "標".repeat(36);
  deck.slides[2].body = "文".repeat(90);
  deck.slides[2].items = Array.from({ length: 6 }, () => "項".repeat(32));
  deck.slides[2].visual.labels = Array.from({ length: 6 }, () => "籤".repeat(24));
  assert.ok(
    validateDeck(deck).some((error) => error.includes("taller than the slide"))
  );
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

test("rejects copy that cannot fit the fixed slide system", () => {
  const deck = structuredClone(validDeck);
  deck.slides[0].title = "標".repeat(37);
  deck.slides[1].body = "文".repeat(91);
  deck.slides[2].items[0] = "項".repeat(33);
  deck.slides[2].visual.labels[0] = "籤".repeat(25);
  deck.slides[3].highlight = "not in title";

  const errors = validateDeck(deck);

  assert.ok(errors.some((error) => error.includes("title exceeds")));
  assert.ok(errors.some((error) => error.includes("body exceeds")));
  assert.ok(errors.some((error) => error.includes("item exceeds")));
  assert.ok(errors.some((error) => error.includes("visual label exceeds")));
  assert.ok(errors.some((error) => error.includes("highlight must appear")));
});

test("rejects malformed slide data before it reaches the renderer", () => {
  const deck = structuredClone(validDeck);
  deck.slides[0].id = "";
  deck.slides[1].id = deck.slides[2].id;
  deck.slides[1].body = 42;
  deck.slides[2].items[0] = null;
  deck.slides[2].visual.labels = "ASSESS";

  const errors = validateDeck(deck);

  assert.ok(errors.some((error) => error.includes("id is required")));
  assert.ok(errors.some((error) => error.includes("ids must be unique")));
  assert.ok(errors.some((error) => error.includes("body must be text")));
  assert.ok(errors.some((error) => error.includes("items must contain only text")));
  assert.ok(errors.some((error) => error.includes("visual.labels must be an array")));
});

test("requires process copy and route labels to remain one-to-one", () => {
  const missingItems = structuredClone(validDeck);
  delete missingItems.slides[2].items;

  const mismatchedLabels = structuredClone(validDeck);
  mismatchedLabels.slides[2].visual.labels.pop();

  assert.ok(
    validateDeck(missingItems).some((error) =>
      error.includes("process slide requires 2–6 visible items")
    )
  );
  assert.ok(
    validateDeck(mismatchedLabels).some((error) =>
      error.includes("one visual label for each visible item")
    )
  );
});

test("rejects slide fields that a page type would silently discard", () => {
  const coverItems = structuredClone(validDeck);
  coverItems.slides[0].items = ["Invisible cover item"];

  const ambiguousEditorial = structuredClone(validDeck);
  ambiguousEditorial.slides[1].visual = {
    kind: "rails",
    labels: ["COST", "QUALITY"]
  };

  const emptyList = structuredClone(validDeck);
  emptyList.slides[1].type = "list";
  delete emptyList.slides[1].items;

  const conclusionItems = structuredClone(validDeck);
  conclusionItems.slides[3].items = ["Invisible conclusion item"];

  assert.ok(
    validateDeck(coverItems).some((error) =>
      error.includes("cover slide cannot contain items")
    )
  );
  assert.ok(
    validateDeck(ambiguousEditorial).some((error) =>
      error.includes("editorial must use either visual or items")
    )
  );
  assert.ok(
    validateDeck(emptyList).some((error) =>
      error.includes("list slide requires 2–6 visible items")
    )
  );
  assert.ok(
    validateDeck(conclusionItems).some((error) =>
      error.includes("conclusion slide cannot contain items")
    )
  );
});

test("requires every page type to provide a renderable lower-field contract", () => {
  const wrongCover = structuredClone(validDeck);
  wrongCover.slides[0].visual.kind = "rails";

  const wrongConclusion = structuredClone(validDeck);
  wrongConclusion.slides[3].visual.kind = "switchboard";

  const emptyLabels = structuredClone(validDeck);
  emptyLabels.slides[0].visual.labels = [];

  const oversizedRails = structuredClone(validDeck);
  oversizedRails.slides[3].visual.labels.push("EXTRA", "TOO MANY");

  assert.ok(
    validateDeck(wrongCover).some((error) =>
      error.includes("cover slide requires a switchboard visual")
    )
  );
  assert.ok(
    validateDeck(wrongConclusion).some((error) =>
      error.includes("conclusion slide requires a rails visual")
    )
  );
  assert.ok(
    validateDeck(emptyLabels).some((error) =>
      error.includes("switchboard visual requires 1–4 labels")
    )
  );
  assert.ok(
    validateDeck(oversizedRails).some((error) =>
      error.includes("rails visual requires 2–4 labels")
    )
  );
});

test("requires editorial slides to provide a diagram or structured ledger", () => {
  const deck = structuredClone(validDeck);
  delete deck.slides[1].visual;
  delete deck.slides[1].items;

  const errors = validateDeck(deck);

  assert.ok(
    errors.some((error) =>
      error.includes("editorial requires visual or non-empty items")
    )
  );
});

test("accepts editorial slides with either a diagram or structured ledger", () => {
  const diagramDeck = structuredClone(validDeck);
  diagramDeck.slides[1].visual = {
    kind: "rails",
    labels: ["COST", "THROUGHPUT"]
  };
  delete diagramDeck.slides[1].items;

  const ledgerDeck = structuredClone(validDeck);
  ledgerDeck.slides[1].items = ["Cost", "Throughput"];
  delete ledgerDeck.slides[1].visual;

  assert.deepEqual(validateDeck(diagramDeck), []);
  assert.deepEqual(validateDeck(ledgerDeck), []);
});

test("rejects fields the renderer would silently drop", () => {
  const deck = structuredClone(validDeck);
  deck.slides[1].subtitle = "Never shown";
  deck.slides[0].visual.caption = "Never shown";
  const errors = validateDeck(deck);
  assert.ok(errors.some((error) => error.includes("would not show: subtitle")));
  assert.ok(errors.some((error) => error.includes("unsupported fields: caption")));
});

test("rejects an empty side of a paired item", () => {
  const deck = structuredClone(validDeck);
  deck.slides[1].items[0] = "｜Only a description";
  assert.ok(validateDeck(deck).some((error) => error.includes("empty side")));
});

test("returns an error instead of throwing on a non-text title", () => {
  const deck = structuredClone(validDeck);
  deck.slides[0].title = 42;
  assert.ok(validateDeck(deck).some((error) => error.includes("title is required")));
});

test("accepts a deck without surface and a CJK list that fills each line exactly", () => {
  const deck = structuredClone(validDeck);
  delete deck.surface;
  deck.sourceText += " 審核閘門把逐頁稿與輸出綁在一起";
  deck.slides[1] = {
    id: "02",
    type: "list",
    eyebrow: "規則",
    title: "規則",
    body: "審".repeat(30),
    items: Array.from({ length: 6 }, () => "核".repeat(21))
  };
  assert.deepEqual(validateDeck(deck), []);
});

test("estimates a Latin body in a Chinese deck at the Chinese leading", async () => {
  const { estimatedOverflow, deckLanguage } = await import("./validate-deck.mjs");
  const slide = {
    id: "02",
    type: "editorial",
    eyebrow: "NOTE",
    title: "Claude Code",
    body: "A Latin body line that wraps across several lines of the slide at forty pixels.",
    items: ["One｜Two"]
  };
  assert.equal(deckLanguage([slide, { title: "中文標題" }]), "zh");
  assert.ok(estimatedOverflow(slide, "zh") > estimatedOverflow(slide, "en"));
});
