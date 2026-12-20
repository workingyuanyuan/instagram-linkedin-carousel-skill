import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const ALLOWED_PLATFORMS = new Set(["instagram", "linkedin"]);
// "paper" is the legacy name of "light"; a legacy "grain" field is ignored.
const ALLOWED_SURFACES = new Set(["dark", "light", "paper"]);
const ALLOWED_SLIDE_TYPES = new Set([
  "cover",
  "editorial",
  "list",
  "process",
  "conclusion"
]);
const ALLOWED_VISUALS = new Set(["switchboard", "process", "rails"]);
const DISALLOWED_KEYS = /image|screenshot|attachment|photo/i;
const SLIDE_KEYS = new Set(["id", "type", "eyebrow", "title", "highlight", "body", "items", "visual"]);
const VISUAL_KEYS = new Set(["kind", "labels"]);
const HASHTAG = /#[\p{L}\p{N}_]+/u;
const EMOJI = /\p{Extended_Pictographic}/u;
const CTA =
  /\b(follow|subscribe)\b|comment below|share this|save this|link in bio|visit (?:my|the) profile|dm me|let me know|click the link|歡迎.*(?:分享|追蹤|關注|留言)|請(?:追蹤|關注|留言|分享|收藏|訂閱)|記得(?:追蹤|關注|留言|分享|收藏|訂閱)|連結.*(?:首頁|主頁|個人檔案)|到.*個人(?:首頁|主頁|檔案)|私訊我/iu;
const COPY_LIMITS = {
  title: 72,
  body: 180,
  item: 64,
  visualLabel: 48,
  eyebrow: 48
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
    values.push(slide.eyebrow, slide.title, slide.highlight, slide.body);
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

// Height estimate at the renderer's most compact fit step (assets/renderer/src/slides.css).
// The browser QA measures the real layout; this catches overflow before approval.
const SLIDE = { width: 904, height: 1166, zoneGap: 30, stackGap: 18 };
const SIZE = { label: 32, body: 40, terminal: 36, title: 58, coverTitle: 68 };

// Greedy line breaking: CJK characters break anywhere at exact 1em advances
// plus tracking, except that closing punctuation stays on the line before;
// Latin words get a width margin and wrap at spaces. Titles and body are
// serif, labels sans; `tracking` is the CSS letter-spacing in em.
const NO_LINE_START = /[，。、；：？！」』）》〉】〕…—,.;:?!)\]}]/u;
const LATIN_EM = {
  serif: { space: 0.26, upper: 0.72, other: 0.56 },
  sans: { space: 0.26, upper: 0.68, other: 0.54 }
};
// Tracking and body leading follow the deck language, as the renderer sets
// `lang` once per deck (zh-Hant when any title or body has CJK) and switches
// them with :lang(en).
const TYPE = {
  title: { family: "serif", tracking: { zh: 0.04, en: 0.01 }, lineHeight: 1.18 },
  body: { family: "serif", tracking: { zh: 0, en: 0 }, lineHeight: { zh: 1.85, en: 1.7 } },
  row: { family: "serif", tracking: { zh: 0, en: 0 } },
  label: { family: "sans", tracking: { zh: 0.02, en: 0.02 } },
  eyebrow: { family: "sans", tracking: { zh: 0.08, en: 0.16 }, indent: 78 }
};

/** The renderer's language rule: zh when any title or body contains CJK. */
export function deckLanguage(slides) {
  const copy = (Array.isArray(slides) ? slides : [slides])
    .map((slide) => `${slide?.title ?? ""}${slide?.body ?? ""}`)
    .join("");
  return CJK_OR_FULL_WIDTH.test(copy) ? "zh" : "en";
}

function charEm(character, style, lang) {
  const tracking = style.tracking[lang];
  if (CJK_OR_FULL_WIDTH.test(character)) return 1 + tracking;
  const widths = LATIN_EM[style.family];
  const em = character === " " ? widths.space : /[A-Z]/.test(character) ? widths.upper : widths.other;
  return em * 1.06 + tracking;
}

function tokens(value) {
  const result = [];
  for (const piece of value.match(/[A-Za-z0-9'’\-]+ ?|\s|./gu) ?? []) {
    if (result.length && NO_LINE_START.test(piece[0])) result[result.length - 1] += piece;
    else result.push(piece);
  }
  return result;
}

function lineCount(value, fontSize, width, style, lang) {
  let lines = 1;
  let used = 0;
  for (const token of tokens(value)) {
    const tokenWidth =
      [...token].reduce((sum, character) => sum + charEm(character, style, lang), 0) * fontSize;
    if (used + tokenWidth - (token.endsWith(" ") ? 0.28 * fontSize : 0) <= width + 0.5) {
      used += tokenWidth;
    } else if (tokenWidth <= width) {
      lines += 1;
      used = tokenWidth;
    } else {
      // A token wider than the line breaks anywhere (overflow-wrap: anywhere).
      const total = used + tokenWidth;
      lines += Math.ceil(total / width) - 1;
      used = total % width;
    }
  }
  return lines;
}

function textHeight(value, fontSize, lineHeight, width, style = TYPE.row, lang = "zh") {
  if (typeof value !== "string" || !value) return 0;
  const leading = typeof lineHeight === "object" ? lineHeight[lang] : lineHeight;
  return lineCount(value, fontSize, width - (style.indent ?? 0), style, lang) * fontSize * leading;
}

function splitPair(item) {
  const divider = item.indexOf("｜");
  return divider < 0
    ? { name: item, description: "" }
    : { name: item.slice(0, divider).trim(), description: item.slice(divider + 1).trim() };
}

function railGroups(labels) {
  if (labels.length < 3) return labels.map((primary) => ({ primary, description: "" }));
  return [
    { primary: labels[0], description: labels[1] },
    { primary: labels[2], description: labels[3] ?? "" }
  ];
}

function lowerFieldHeight(slide) {
  const { width } = SLIDE;
  const items = Array.isArray(slide.items) ? slide.items.filter((item) => typeof item === "string") : [];
  const labels = Array.isArray(slide.visual?.labels)
    ? slide.visual.labels.filter((item) => typeof item === "string")
    : [];
  const sum = (values) => values.reduce((total, value) => total + value, 0);

  if (slide.type === "list") {
    return 2 + sum(items.map((item) => textHeight(item, SIZE.body, 1.4, width - 44) + 38));
  }
  if (slide.type === "editorial" && !slide.visual) {
    return 4 + sum(items.map((item) => {
      const { name, description } = splitPair(item);
      return textHeight(name, SIZE.body, 1.35, width) +
        (description ? 8 + textHeight(description, SIZE.body, 1.4, width) : 0) + 38;
    }));
  }
  if (slide.visual?.kind === "process") {
    const stepItems = slide.type === "process" ? items : [];
    return sum(labels.map((label, index) =>
      stepItems[index]
        ? textHeight(label, SIZE.label, 1.3, width - 76, TYPE.label) + 6 + textHeight(stepItems[index], SIZE.body, 1.4, width - 76)
        : textHeight(label, SIZE.body, 1.05, width - 76, TYPE.label)
    )) + 40 * Math.max(0, labels.length - 1);
  }
  if (slide.visual?.kind === "rails") {
    const groups = railGroups(labels);
    return sum(groups.map(({ primary, description }) =>
      (description ? textHeight(primary, SIZE.label, 1.3, width, TYPE.label) : textHeight(primary, SIZE.body, 1.3, width, TYPE.label)) +
        18 + (description ? 14 + textHeight(description, SIZE.body, 1.4, width) : 0)
    )) + 44 * Math.max(0, groups.length - 1);
  }
  if (slide.visual?.kind === "switchboard") {
    const terminals = sum(labels.map((label) => textHeight(label, SIZE.terminal, 1.3, 400, TYPE.label) + 28));
    return Math.max(terminals, 260);
  }
  return 0;
}

export function estimatedOverflow(slide, lang = deckLanguage(slide)) {
  if (!slide || typeof slide !== "object") return 0;
  const { width, height, zoneGap, stackGap } = SLIDE;
  const titleSize = slide.type === "cover" ? SIZE.coverTitle : SIZE.title;
  const body = textHeight(slide.body, SIZE.body, TYPE.body.lineHeight, width, TYPE.body, lang);
  const copy =
    textHeight(slide.eyebrow, SIZE.label, 1.3, width, TYPE.eyebrow, lang) +
    stackGap +
    textHeight(slide.title, titleSize, TYPE.title.lineHeight, width, TYPE.title, lang);
  const bodyBlock = body ? stackGap + body : 0;
  const note = slide.type === "conclusion" && body ? zoneGap + 2 + bodyBlock : 0;
  const used =
    copy + (slide.type === "conclusion" ? note : bodyBlock) + zoneGap + lowerFieldHeight(slide);
  return used - height;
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
  if (deck.surface !== undefined && !ALLOWED_SURFACES.has(deck.surface)) {
    errors.push("surface must be dark or light.");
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
  const lang = deckLanguage(deck.slides);
  deck.slides.forEach((slide, index) => {
    const label = `slides[${index}]`;
    if (!slide || typeof slide !== "object" || Array.isArray(slide)) {
      errors.push(`${label} must be an object.`);
      return;
    }
    const unknownKeys = Object.keys(slide).filter((key) => !SLIDE_KEYS.has(key));
    if (unknownKeys.length) {
      errors.push(`${label} has fields the renderer would not show: ${unknownKeys.join(", ")}.`);
    }
    if (slide.visual && typeof slide.visual === "object") {
      const unknownVisual = Object.keys(slide.visual).filter((key) => !VISUAL_KEYS.has(key));
      if (unknownVisual.length) {
        errors.push(`${label}.visual has unsupported fields: ${unknownVisual.join(", ")}.`);
      }
    }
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
      !(typeof slide.title === "string" && slide.title.includes(slide.highlight))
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
      if (
        typeof item === "string" &&
        (!item.trim() || (item.includes("｜") && item.split("｜").some((part) => !part.trim())))
      ) {
        errors.push(`${label} has an empty item or an empty side of "｜".`);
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
          slide.visual.kind === "process" &&
          (visualLabelCount < 2 || visualLabelCount > 6)
        ) {
          errors.push(`${label} process visual requires 2–6 labels.`);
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
    const overflow = estimatedOverflow(slide, lang);
    if (overflow > 0) {
      errors.push(
        `${label} is about ${Math.ceil(overflow)}px taller than the slide at the smallest allowed type; shorten or split its copy.`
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
