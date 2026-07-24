import { captureSlide } from "./export";
import type { Slide, Surface } from "./types";

const QA_SURFACES = ["dark", "paper"] as const;
const EXPECTED_PAGE_TYPES = [
  "cover",
  "editorial",
  "process",
  "list",
  "conclusion"
] as const;

type RasterMetrics = {
  meanLuminance: number;
  luminanceDeviation: number;
  colorBins: number;
};

function requireVisualLayer(
  value: string,
  expected: string,
  slideId: string
) {
  if (!value.includes(expected)) {
    throw new Error(`Slide ${slideId} is missing ${expected} in the live DOM`);
  }
}

export function assertLiveDomVisualContract(
  slides: Slide[],
  elements: HTMLElement[],
  surface: Surface
) {
  const pageTypes = new Set(slides.map((slide) => slide.type));
  for (const pageType of pageTypes) {
    if (!EXPECTED_PAGE_TYPES.includes(pageType)) {
      throw new Error(`Visual QA encountered the unsupported ${pageType} page type`);
    }
  }

  slides.forEach((slide, index) => {
    const element = elements[index];
    const field = getComputedStyle(element, "::before");
    const grid = getComputedStyle(element, "::after");
    const grain = element.querySelector<HTMLElement>(".slide-grain");
    if (!grain) throw new Error(`Slide ${slide.id} is missing its grain layer`);

    requireVisualLayer(field.backgroundImage, "radial-gradient", slide.id);
    requireVisualLayer(field.backgroundImage, "linear-gradient", slide.id);
    requireVisualLayer(grid.backgroundImage, "repeating-linear-gradient", slide.id);
    const gridMask = grid.maskImage || grid.webkitMaskImage;
    if (!gridMask || gridMask === "none") {
      throw new Error(`Slide ${slide.id} is missing its grid fade mask`);
    }
    requireVisualLayer(
      getComputedStyle(grain).backgroundImage,
      "data:image/svg+xml",
      slide.id
    );

    const fieldColor = getComputedStyle(element)
      .getPropertyValue("--slide-field")
      .trim()
      .toLowerCase();
    const expectedField = surface === "dark" ? "#10110f" : "#e8dfcf";
    if (fieldColor !== expectedField) {
      throw new Error(
        `Slide ${slide.id} resolved ${fieldColor || "no field color"} for ${surface}`
      );
    }

    const copyMask = element.querySelector<HTMLElement>(
      ".cover-copy, .editorial-copy, .process-copy, .conclusion-copy"
    );
    if (copyMask) {
      requireVisualLayer(
        getComputedStyle(copyMask).backgroundImage,
        "linear-gradient",
        slide.id
      );
    }
  });
}

async function rasterMetrics(
  dataUrl: string,
  slideId: string
): Promise<RasterMetrics> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  if (image.naturalWidth !== 1080 || image.naturalHeight !== 1350) {
    throw new Error(
      `Slide ${slideId} raster is ${image.naturalWidth} × ${image.naturalHeight}`
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = 54;
  canvas.height = 68;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Unable to inspect QA raster pixels");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const luminance: number[] = [];
  const bins = new Set<string>();

  for (let offset = 0; offset < pixels.length; offset += 4) {
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    luminance.push(0.2126 * red + 0.7152 * green + 0.0722 * blue);
    bins.add(`${red >> 4}:${green >> 4}:${blue >> 4}`);
  }

  const meanLuminance =
    luminance.reduce((total, value) => total + value, 0) / luminance.length;
  const variance =
    luminance.reduce(
      (total, value) => total + (value - meanLuminance) ** 2,
      0
    ) / luminance.length;

  return {
    meanLuminance,
    luminanceDeviation: Math.sqrt(variance),
    colorBins: bins.size
  };
}

export async function assertRasterVisualContract(
  dataUrl: string,
  slideId: string
) {
  if (!dataUrl.startsWith("data:image/png;base64,")) {
    throw new Error(`Slide ${slideId} did not produce a PNG raster`);
  }
  const metrics = await rasterMetrics(dataUrl, slideId);
  if (metrics.luminanceDeviation < 8 && metrics.colorBins < 20) {
    throw new Error(
      `Slide ${slideId} raster lost visual detail ` +
        `(σ=${metrics.luminanceDeviation.toFixed(1)}, bins=${metrics.colorBins})`
    );
  }
  return metrics;
}

export async function runVisualRegressionQa(
  root: HTMLElement,
  preview: HTMLElement,
  slides: Slide[],
  elements: HTMLElement[],
  status: HTMLElement
) {
  const qaPreview = document.createElement("section");
  qaPreview.className = "qa-raster-preview";
  qaPreview.setAttribute("aria-label", "Actual raster export QA");
  qaPreview.innerHTML = `
    <header>
      <p class="workspace-kicker">LIVE DOM + ACTUAL RASTER / AGENT QA</p>
      <h2>Dark / Paper visual regression</h2>
    </header>
  `;
  root.append(qaPreview);

  const darkMetrics = new Map<string, RasterMetrics>();
  const originalSurface = preview.dataset.surface as Surface;

  for (const surface of QA_SURFACES) {
    preview.dataset.surface = surface;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    assertLiveDomVisualContract(slides, elements, surface);

    const group = document.createElement("section");
    group.className = "qa-raster-group";
    group.dataset.surface = surface;
    group.innerHTML = `
      <h3>${surface === "dark" ? "Dark" : "Paper"} · live DOM / raster</h3>
      <div class="qa-raster-grid"></div>
    `;
    const grid = group.querySelector<HTMLElement>(".qa-raster-grid");
    if (!grid) throw new Error("Unable to create QA raster grid");
    qaPreview.append(group);

    for (const [index, element] of elements.entries()) {
      const slide = slides[index];
      status.textContent =
        `正在驗證 ${surface} QA ${index + 1} / ${elements.length}`;
      const dataUrl = await captureSlide(element);
      const metrics = await assertRasterVisualContract(dataUrl, slide.id);
      if (surface === "dark") {
        darkMetrics.set(slide.id, metrics);
      } else {
        const dark = darkMetrics.get(slide.id);
        if (!dark || metrics.meanLuminance - dark.meanLuminance < 70) {
          throw new Error(
            `Slide ${slide.id} raster did not preserve the Paper surface`
          );
        }
      }

      const image = document.createElement("img");
      image.src = dataUrl;
      image.alt = `${surface} QA raster ${index + 1} / ${elements.length}`;
      image.width = 1080;
      image.height = 1350;
      image.dataset.pageType = slide.type;
      grid.append(image);
    }
  }

  preview.dataset.surface = originalSurface;
  status.textContent =
    `QA raster ready · ${elements.length} pages × ${QA_SURFACES.length} surfaces`;
  document.documentElement.dataset.qaReady = "true";
}
