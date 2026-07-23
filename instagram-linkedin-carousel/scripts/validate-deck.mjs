import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const ALLOWED_PLATFORMS = new Set(["instagram", "linkedin"]);
const ALLOWED_SURFACES = new Set(["dark", "paper"]);
const ALLOWED_GRAIN = new Set(["subtle", "standard", "heavy"]);
const ALLOWED_SLIDE_TYPES = new Set([
  "cover",
  "editorial",
  "list",
  "process",
  "conclusion"
]);
const ALLOWED_VISUALS = new Set(["switchboard", "process", "rails"]);
const DISALLOWED_KEYS = /image|screenshot|attachment|photo/i;
const HASHTAG = /#[\p{L}\p{N}_]+/u;
const EMOJI = /\p{Extended_Pictographic}/u;
const CTA =
  /\b(follow|subscribe)\b|comment below|share this|save this|link in bio|visit (?:my|the) profile|dm me|let me know|click the link|歡迎.*(?:分享|追蹤|關注|留言)|請(?:追蹤|關注|留言|分享|收藏|訂閱)|記得(?:追蹤|關注|留言|分享|收藏|訂閱)|連結.*(?:首頁|主頁|個人檔案)|到.*個人(?:首頁|主頁|檔案)|私訊我/iu;

function visibleStrings(deck) {
  const values = [deck.caption];

  for (const slide of deck.slides ?? []) {
    values.push(slide.title, slide.highlight, slide.body);
    values.push(...(slide.items ?? []));
    values.push(...(slide.visual?.labels ?? []));
  }

  return values.filter((value) => typeof value === "string");
}

function numericTokens(value) {
  return value.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
}

function normalizeNumber(value) {
  return value.replaceAll(",", "").replace(/^0+(?=\d)/, "");
}

function findDisallowedKeys(value, path = "deck", matches = []) {
  if (!value || typeof value !== "object") return matches;

  for (const [key, child] of Object.entries(value)) {
    const childPath = `${path}.${key}`;
    if (DISALLOWED_KEYS.test(key)) matches.push(childPath);
    findDisallowedKeys(child, childPath, matches);
  }

  return matches;
}

export function validateDeck(deck) {
  const errors = [];

  if (!deck || typeof deck !== "object") return ["Deck must be a JSON object."];
  if (!ALLOWED_PLATFORMS.has(deck.platform)) {
    errors.push("platform must be instagram or linkedin.");
  }
  if (typeof deck.sourceText !== "string" || !deck.sourceText.trim()) {
    errors.push("sourceText is required for factual-integrity checks.");
  }
  if (typeof deck.caption !== "string" || !deck.caption.trim()) {
    errors.push("caption is required.");
  }
  if (!ALLOWED_SURFACES.has(deck.surface)) {
    errors.push("surface must be dark or paper.");
  }
  if (!ALLOWED_GRAIN.has(deck.grain)) {
    errors.push("grain must be subtle, standard, or heavy; it cannot be off.");
  }
  if (!Array.isArray(deck.slides)) {
    errors.push("slides must be an array.");
    return errors;
  }

  const slideCount = deck.slides.length;
  if (deck.platform === "instagram" && (slideCount < 4 || slideCount > 10)) {
    errors.push("Instagram supports 4–10 slides.");
  }
  if (deck.platform === "linkedin" && (slideCount < 4 || slideCount > 14)) {
    errors.push("LinkedIn supports 4–14 slides.");
  }

  const disallowedKeys = findDisallowedKeys(deck);
  if (disallowedKeys.length) {
    errors.push(`Pure-text decks cannot contain image fields: ${disallowedKeys.join(", ")}.`);
  }

  deck.slides.forEach((slide, index) => {
    const label = `slides[${index}]`;
    if (!ALLOWED_SLIDE_TYPES.has(slide?.type)) {
      errors.push(`${label} has an unsupported slide type.`);
    }
    if (typeof slide?.title !== "string" || !slide.title.trim()) {
      errors.push(`${label}.title is required.`);
    }
    if (typeof slide?.eyebrow !== "string" || !slide.eyebrow.trim()) {
      errors.push(`${label}.eyebrow is required.`);
    }
    if (slide?.items && (!Array.isArray(slide.items) || slide.items.length > 6)) {
      errors.push(`${label}.items must contain no more than 6 text items.`);
    }
    if (slide?.visual && !ALLOWED_VISUALS.has(slide.visual.kind)) {
      errors.push(`${label}.visual.kind is unsupported.`);
    }
  });

  const visible = visibleStrings(deck);
  const combined = visible.join("\n");
  if (CTA.test(combined)) errors.push("CTA language is prohibited.");
  if (HASHTAG.test(combined)) errors.push("Social hashtags are prohibited.");
  if (EMOJI.test(combined)) errors.push("emoji are prohibited.");

  const sourceNumbers = new Set(
    numericTokens(deck.sourceText ?? "").map(normalizeNumber)
  );
  const inventedNumbers = numericTokens(combined)
    .map(normalizeNumber)
    .filter((number) => !sourceNumbers.has(number));
  if (inventedNumbers.length) {
    errors.push(
      `Every numeric claim must exist in sourceText; unmatched: ${[...new Set(inventedNumbers)].join(", ")}.`
    );
  }

  return errors;
}

async function runCli() {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node validate-deck.mjs <deck.json>");
    process.exitCode = 2;
    return;
  }

  const deck = JSON.parse(await readFile(file, "utf8"));
  const errors = validateDeck(deck);
  if (errors.length) {
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log("Deck validation passed.");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
