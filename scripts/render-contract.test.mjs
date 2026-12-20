import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { expectedCopy, renderSlide } from "../assets/renderer/src/render-slide.ts";
import { validateDeck } from "./validate-deck.mjs";

const fixtures = await Promise.all(
  ["five-types.zh.json", "five-types.en.json"].map(async (name) =>
    JSON.parse(await readFile(new URL(`./fixtures/${name}`, import.meta.url), "utf8"))
  )
);

const decode = (value) =>
  value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&amp;", "&");

/** Visible text of rendered markup: tag-stripped, entity-decoded, whitespace-free. */
const visibleText = (html) => decode(html.replace(/<[^>]*>/g, "")).replace(/\s+/g, "");

function copyNodes(html) {
  return [...html.matchAll(/<(\w+)[^>]*\bdata-copy\b[^>]*>([\s\S]*?)<\/\1>/g)].map(
    ([, , inner]) => decode(inner.replace(/<[^>]*>/g, "")).trim()
  );
}

test("fixtures are valid decks", () => {
  for (const deck of fixtures) assert.deepEqual(validateDeck(deck), []);
});

test("every slide shows exactly its approved copy and no other text", () => {
  for (const deck of fixtures) {
    for (const slide of deck.slides) {
      const html = renderSlide(slide);
      assert.deepEqual(copyNodes(html), expectedCopy(slide), `slide ${slide.id}`);
      assert.equal(visibleText(html), expectedCopy(slide).join("").replace(/\s+/g, ""));
    }
  }
});

test("every approved field reaches the slide", () => {
  for (const deck of fixtures) {
    for (const slide of deck.slides) {
      const shown = expectedCopy(slide).join("\n");
      const fields = [
        slide.eyebrow,
        slide.title,
        slide.body,
        ...(slide.items ?? []).flatMap((item) => item.split("｜").map((part) => part.trim())),
        ...(slide.visual?.labels ?? [])
      ].filter(Boolean);
      for (const field of fields) assert.ok(shown.includes(field), `${slide.id}: ${field}`);
    }
  }
});

test("highlight is set by weight inside the title, not by a separate string", () => {
  const slide = fixtures[0].slides[0];
  const html = renderSlide(slide);
  assert.match(html, new RegExp(`<strong>${slide.highlight}</strong>`));
});

test("diagram geometry carries no text", () => {
  for (const deck of fixtures) {
    for (const slide of deck.slides) {
      const html = renderSlide(slide);
      for (const [svg] of html.matchAll(/<svg[\s\S]*?<\/svg>/g)) {
        assert.doesNotMatch(svg, /<text/);
        assert.match(svg, /aria-hidden="true"/);
      }
    }
  }
});
