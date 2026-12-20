import assert from "node:assert/strict";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  createCarousel,
  resolveRendererPath
} from "./create-carousel.mjs";
import { createApprovalReceipt } from "./copy-integrity.mjs";

const deck = {
  platform: "linkedin",
  sourceText: "A routing system has four stages: assess, select, execute, and verify.",
  caption: "A routing system becomes useful when its decision path stays visible.",
  surface: "light",
  slides: [
    {
      id: "01",
      type: "cover",
      eyebrow: "ROUTING / FIELD NOTE",
      title: "Keep the decision path visible",
      highlight: "decision path",
      body: "Assess, select, execute, and verify.",
      visual: {
        kind: "switchboard",
        labels: ["ASSESS", "SELECT", "EXECUTE", "VERIFY"]
      }
    },
    {
      id: "02",
      type: "editorial",
      eyebrow: "PRINCIPLE / VISIBILITY",
      title: "Routing is a system",
      highlight: "system",
      body: "The value comes from a visible decision path.",
      items: ["Assess", "Select", "Execute"]
    },
    {
      id: "03",
      type: "process",
      eyebrow: "PROCESS / FOUR STAGES",
      title: "Move through each stage",
      highlight: "each stage",
      items: ["Assess", "Select", "Execute", "Verify"],
      visual: {
        kind: "process",
        labels: ["ASSESS", "SELECT", "EXECUTE", "VERIFY"]
      }
    },
    {
      id: "04",
      type: "conclusion",
      eyebrow: "FINAL NOTE",
      title: "Visibility makes routing inspectable",
      highlight: "Visibility",
      body: "Keep each decision visible from assessment through verification.",
      visual: {
        kind: "rails",
        labels: ["ASSESS / SELECT", "EXECUTE / VERIFY"]
      }
    }
  ]
};

test("creates an isolated renderer working copy with approved deck data", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-skill-test-"));
  const deckPath = path.join(root, "deck.json");
  const approvalPath = path.join(root, "approval.json");
  const outputPath = path.join(root, "working-copy");

  try {
    await writeFile(deckPath, JSON.stringify(deck), "utf8");
    await writeFile(
      approvalPath,
      JSON.stringify(createApprovalReceipt(deck)),
      "utf8"
    );
    await createCarousel({ deckPath, approvalPath, outputPath });

    const copiedDeck = JSON.parse(
      await readFile(path.join(outputPath, "public", "deck.json"), "utf8")
    );
    const packageJson = JSON.parse(
      await readFile(path.join(outputPath, "package.json"), "utf8")
    );

    assert.deepEqual(copiedDeck, deck);
    assert.equal(packageJson.scripts.dev, "vite");
    await assert.rejects(access(path.join(outputPath, "node_modules")));
    await assert.rejects(access(path.join(outputPath, "dist")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("refuses to scaffold an invalid deck", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-skill-test-"));
  const deckPath = path.join(root, "deck.json");
  const approvalPath = path.join(root, "approval.json");
  const outputPath = path.join(root, "working-copy");

  try {
    await writeFile(
      deckPath,
      JSON.stringify({ ...deck, surface: "white" }),
      "utf8"
    );
    await writeFile(
      approvalPath,
      JSON.stringify(createApprovalReceipt(deck)),
      "utf8"
    );

    await assert.rejects(
      createCarousel({ deckPath, approvalPath, outputPath }),
      /surface must be dark or light/
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("refuses to scaffold copy changed after approval", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-skill-test-"));
  const deckPath = path.join(root, "deck.json");
  const approvalPath = path.join(root, "approval.json");
  const outputPath = path.join(root, "working-copy");

  try {
    await writeFile(
      approvalPath,
      JSON.stringify(createApprovalReceipt(deck)),
      "utf8"
    );
    const changedDeck = structuredClone(deck);
    changedDeck.slides[1].body = "The approved explanation was silently rewritten.";
    await writeFile(deckPath, JSON.stringify(changedDeck), "utf8");

    await assert.rejects(
      createCarousel({ deckPath, approvalPath, outputPath }),
      /does not match the user-approved draft/
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("finds the renderer in canonical and flattened skill asset layouts", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-layout-test-"));
  const nestedRoot = path.join(root, "nested");
  const flatRoot = path.join(root, "flat");

  try {
    await mkdir(path.join(nestedRoot, "assets", "renderer"), {
      recursive: true
    });
    await writeFile(
      path.join(nestedRoot, "assets", "renderer", "package.json"),
      "{}",
      "utf8"
    );
    await mkdir(path.join(flatRoot, "assets"), { recursive: true });
    await writeFile(path.join(flatRoot, "assets", "package.json"), "{}", "utf8");

    assert.equal(
      await resolveRendererPath(nestedRoot),
      path.join(nestedRoot, "assets", "renderer")
    );
    assert.equal(
      await resolveRendererPath(flatRoot),
      path.join(flatRoot, "assets")
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("updates an existing working copy only with approved copy", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "carousel-update-test-"));
  const deckPath = path.join(root, "deck.json");
  const approvalPath = path.join(root, "approval.json");
  const outputPath = path.join(root, "working-copy");

  try {
    await writeFile(deckPath, JSON.stringify(deck), "utf8");
    await writeFile(approvalPath, JSON.stringify(createApprovalReceipt(deck)), "utf8");
    await createCarousel({ deckPath, approvalPath, outputPath });

    const restyled = { ...deck, surface: "dark" };
    await writeFile(deckPath, JSON.stringify(restyled), "utf8");
    await createCarousel({ deckPath, approvalPath, outputPath, update: true });
    const copiedDeck = JSON.parse(
      await readFile(path.join(outputPath, "public", "deck.json"), "utf8")
    );
    assert.equal(copiedDeck.surface, "dark");

    const unrelated = path.join(root, "unrelated");
    await mkdir(unrelated);
    await writeFile(path.join(unrelated, "package.json"), "{}", "utf8");
    await assert.rejects(
      createCarousel({ deckPath, approvalPath, outputPath: unrelated, update: true }),
      /not a carousel working copy/
    );

    const rewritten = structuredClone(restyled);
    rewritten.slides[0].body = "A rewritten deck line.";
    await writeFile(deckPath, JSON.stringify(rewritten), "utf8");
    await assert.rejects(
      createCarousel({ deckPath, approvalPath, outputPath, update: true }),
      /does not match the user-approved draft/
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
