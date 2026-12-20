import { getFontEmbedCSS, toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { inlineSvgComputedStyles } from "./inline-svg-styles.js";
import type { Slide } from "./types";

export const WIDTH = 1080;
export const HEIGHT = 1350;

// Embedding the CJK web fonts is the slow part of a capture; every slide uses
// the same two families, so build that CSS once.
let fontCss: Promise<string> | undefined;

/** Renders one slide to a 1080×1350 PNG data URL; `skipFonts` for text-free captures. */
export async function captureSlide(slide: HTMLElement, { skipFonts = false } = {}) {
  await document.fonts?.ready;
  if (!skipFonts) {
    fontCss ??= getFontEmbedCSS(slide).catch((error) => {
      fontCss = undefined;
      throw error;
    });
  }
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => resolve())
  );
  const restoreSvgStyles = inlineSvgComputedStyles(slide);

  try {
    return await toPng(slide, {
      width: WIDTH,
      height: HEIGHT,
      pixelRatio: 1,
      cacheBust: true,
      skipFonts,
      fontEmbedCSS: skipFonts ? undefined : await fontCss,
      backgroundColor: getComputedStyle(slide).backgroundColor,
      style: {
        width: `${WIDTH}px`,
        height: `${HEIGHT}px`,
        maxWidth: "none"
      }
    });
  } finally {
    restoreSvgStyles();
  }
}

function download(dataUrl: string, name: string) {
  const anchor = document.createElement("a");
  anchor.href = dataUrl;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
}

function fileName(slide: Slide, index: number) {
  const number = String(index + 1).padStart(2, "0");
  return `${number}-${slide.type}.png`;
}

export async function exportPng(
  elements: HTMLElement[],
  slides: Slide[],
  onProgress: (message: string) => void
) {
  for (const [index, element] of elements.entries()) {
    onProgress(`正在輸出 ${index + 1} / ${elements.length}`);
    download(await captureSlide(element), fileName(slides[index], index));
  }
  onProgress(`已輸出 ${elements.length} 張 1080 × 1350 PNG`);
}

export async function exportPdf(
  elements: HTMLElement[],
  onProgress: (message: string) => void
) {
  const document = new jsPDF({
    orientation: "portrait",
    unit: "px",
    format: [WIDTH, HEIGHT],
    compress: true,
    hotfixes: ["px_scaling"]
  });

  for (const [index, element] of elements.entries()) {
    onProgress(`正在建立 PDF ${index + 1} / ${elements.length}`);
    if (index > 0) document.addPage([WIDTH, HEIGHT], "portrait");
    document.addImage(
      await captureSlide(element),
      "PNG",
      0,
      0,
      WIDTH,
      HEIGHT
    );
  }

  document.save("carousel.pdf");
  onProgress(`已輸出 ${elements.length} 頁 PDF`);
}
