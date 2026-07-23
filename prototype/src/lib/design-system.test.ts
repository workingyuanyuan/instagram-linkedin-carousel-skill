import { describe, expect, it } from "vitest";
import {
  GRAIN_OPACITY,
  VISUAL_SAMPLE_SLIDES,
  getSurfaceTokens
} from "./design-system";

describe("visual prototype contract", () => {
  it("keeps all grain settings within the immutable visual guide range", () => {
    expect(GRAIN_OPACITY).toEqual({
      subtle: 0.08,
      standard: 0.1,
      heavy: 0.12
    });
  });

  it("uses exactly five representative semantic slide types", () => {
    expect(VISUAL_SAMPLE_SLIDES.map((slide) => slide.type)).toEqual([
      "cover",
      "editorial",
      "process",
      "list",
      "conclusion"
    ]);
  });

  it("keeps Paper mode inside a persistent dark frame", () => {
    const paper = getSurfaceTokens("paper");

    expect(paper.frame).toBe("#171814");
    expect(paper.field).toBe("#e8dfcf");
    expect(paper.text).toBe("#29241e");
  });
});
