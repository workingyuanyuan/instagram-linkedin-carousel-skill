import type { Slide } from "./types.ts";

const CJK_OR_FULL_WIDTH =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\uFF01-\uFF60\uFFE0-\uFFE6]/u;

export function cjkAwareLength(value: string) {
  return [...value].reduce(
    (total, character) => total + (CJK_OR_FULL_WIDTH.test(character) ? 2 : 1),
    0
  );
}

export function layoutMetadata(slide: Slide) {
  const items = slide.items ?? [];
  const itemLengths = items.map(cjkAwareLength);
  const score =
    cjkAwareLength(slide.title) +
    cjkAwareLength(slide.body ?? "") * 0.45 +
    itemLengths.reduce((sum, length) => sum + length * 0.6, 0) +
    Math.max(0, items.length - 3) * 8;
  const density = score > 110 ? "dense" : score < 58 ? "compact" : "standard";
  const longestItem = Math.max(0, ...itemLengths);
  const averageItem =
    itemLengths.length > 0
      ? itemLengths.reduce((sum, length) => sum + length, 0) / itemLengths.length
      : 0;
  const itemDensity =
    longestItem > 48 ||
    averageItem > 36 ||
    (items.length >= 5 && averageItem > 20) ||
    (items.length === 6 && longestItem > 40)
      ? "tight"
      : "standard";

  return {
    density,
    itemCount: items.length,
    itemDensity
  } as const;
}
