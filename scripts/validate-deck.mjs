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
const COPY_LIMITS = {
  title: 72,
  body: 180,
  item: 64,
  visualLabel: 48,
  eyebrow: 64
};
const CJK_OR_FULL_WIDTH =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\uFF01-\uFF60\uFFE0-\uFFE6]/u;

function displayUnits(value) {
  if (typeof value !== "string") return 0;
  return [...value].reduce(
    (total, character) =>
      total + (CJK_OR_FULL_WIDTH.test(character) ? 2 : 1),
    0
  );
}

function textLength(value) {
  return typeof value === "string" ? [...value].length : 0;
}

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
  } else {
    const captionLimit = deck.platform === "instagram" ? 2200 : 3000;
    if (textLength(deck.caption) > captionLimit) {
      errors.push(`caption exceeds the ${captionLimit}-character platform limit.`);
    }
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

  const slideIds = [];
  deck.slides.forEach((slide, index) => {
    const label = `slides[${index}]`;
    if (!ALLOWED_SLIDE_TYPES.has(slide?.type)) {
      errors.push(`${label} has an unsupported slide type.`);
    }
    if (typeof slide?.id !== "string" || !slide.id.trim()) {
      errors.push(`${label}.id is required.`);
    } else {
      slideIds.push(slide.id);
    }
    if (typeof slide?.title !== "string" || !slide.title.trim()) {
      errors.push(`${label}.title is required.`);
    } else if (displayUnits(slide.title) > COPY_LIMITS.title) {
      errors.push(`${label}.title exceeds ${COPY_LIMITS.title} display units.`);
    }
    if (typeof slide?.eyebrow !== "string" || !slide.eyebrow.trim()) {
      errors.push(`${label}.eyebrow is required.`);
    } else if (displayUnits(slide.eyebrow) > COPY_LIMITS.eyebrow) {
      errors.push(`${label}.eyebrow exceeds ${COPY_LIMITS.eyebrow} display units.`);
    }
    if (slide?.body !== undefined && typeof slide.body !== "string") {
      errors.push(`${label}.body must be text.`);
    } else if (displayUnits(slide?.body) > COPY_LIMITS.body) {
      errors.push(`${label}.body exceeds ${COPY_LIMITS.body} display units.`);
    }
    if (slide?.highlight !== undefined && typeof slide.highlight !== "string") {
      errors.push(`${label}.highlight must be text.`);
    }
    if (
      typeof slide?.highlight === "string" &&
      slide.highlight &&
      !slide.title?.includes(slide.highlight)
    ) {
      errors.push(`${label}.highlight must appear verbatim in its title.`);
    }
    if (slide?.items !== undefined && !Array.isArray(slide.items)) {
      errors.push(`${label}.items must be an array.`);
    } else if (slide?.items?.length > 6) {
      errors.push(`${label}.items must contain no more than 6 text items.`);
    } else if (slide?.items?.some((item) => typeof item !== "string")) {
      errors.push(`${label}.items must contain only text.`);
    }
    for (const item of Array.isArray(slide?.items) ? slide.items : []) {
      if (displayUnits(item) > COPY_LIMITS.item) {
        errors.push(`${label} item exceeds ${COPY_LIMITS.item} display units.`);
      }
    }
    if (
      slide?.visual !== undefined &&
      (!slide.visual || typeof slide.visual !== "object" || Array.isArray(slide.visual))
    ) {
      errors.push(`${label}.visual must be an object.`);
    } else if (slide?.visual) {
      if (!ALLOWED_VISUALS.has(slide.visual.kind)) {
        errors.push(`${label}.visual.kind is unsupported.`);
      }
      if (!Array.isArray(slide.visual.labels)) {
        errors.push(`${label}.visual.labels must be an array.`);
      } else if (slide.visual.labels.some((item) => typeof item !== "string")) {
        errors.push(`${label}.visual.labels must contain only text.`);
      } else {
        const visualLabelCount = slide.visual.labels.length;
        if (
          slide.visual.kind === "switchboard" &&
          (visualLabelCount < 1 || visualLabelCount > 4)
        ) {
          errors.push(`${label} switchboard visual requires 1–4 labels.`);
        }
        if (
          slide.visual.kind === "rails" &&
          (visualLabelCount < 2 || visualLabelCount > 4)
        ) {
          errors.push(`${label} rails visual requires 2–4 labels.`);
        }
      }
    }
    for (const visualLabel of Array.isArray(slide?.visual?.labels)
      ? slide.visual.labels
      : []) {
      if (displayUnits(visualLabel) > COPY_LIMITS.visualLabel) {
        errors.push(
          `${label} visual label exceeds ${COPY_LIMITS.visualLabel} display units.`
        );
      }
    }
    const itemCount = Array.isArray(slide?.items) ? slide.items.length : 0;
    if (slide?.type === "cover") {
      if (itemCount) {
        errors.push(`${label} cover slide cannot contain items because its lower field renders the switchboard visual.`);
      }
      if (slide.visual?.kind !== "switchboard") {
        errors.push(`${label} cover slide requires a switchboard visual.`);
      }
    }
    if (
      slide?.type === "editorial" &&
      slide?.visual &&
      itemCount
    ) {
      errors.push(`${label} editorial must use either visual or items, never both.`);
    }
    if (slide?.type === "list") {
      if (itemCount < 2 || itemCount > 6) {
        errors.push(`${label} list slide requires 2–6 visible items.`);
      }
      if (slide?.visual) {
        errors.push(`${label} list slide cannot contain visual because its lower field renders items.`);
      }
    }
    if (slide?.type === "process") {
      const labelCount = Array.isArray(slide.visual?.labels)
        ? slide.visual.labels.length
        : 0;
      if (itemCount < 2 || itemCount > 6) {
        errors.push(`${label} process slide requires 2–6 visible items.`);
      }
      if (slide.visual?.kind !== "process") {
        errors.push(`${label} process slide requires a process visual.`);
      } else if (labelCount !== itemCount) {
        errors.push(
          `${label} process slide requires one visual label for each visible item.`
        );
      }
    }
    if (slide?.type === "conclusion") {
      if (itemCount) {
        errors.push(`${label} conclusion slide cannot contain items because its lower field renders the synthesis visual.`);
      }
      if (slide.visual?.kind !== "rails") {
        errors.push(`${label} conclusion slide requires a rails visual.`);
      }
    }
    if (
      slide?.type === "editorial" &&
      !slide?.visual &&
      !(Array.isArray(slide?.items) && slide.items.length)
    ) {
      errors.push(
        `${label} editorial requires visual or non-empty items for its lower visual field.`
      );
    }
  });
  if (new Set(slideIds).size !== slideIds.length) {
    errors.push("slide ids must be unique.");
  }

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
