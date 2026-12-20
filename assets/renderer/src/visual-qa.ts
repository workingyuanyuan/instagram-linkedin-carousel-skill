import { captureSlide, HEIGHT, WIDTH } from "./export";
import { expectedCopy } from "./render-slide";
import type { Slide, Theme } from "./types";

const THEMES: Theme[] = ["dark", "light"];
const MIN_LABEL_PX = 32;
const MIN_BODY_PX = 40;
// Reading text (sentences) has the 40px floor; titles are larger, labels may be 32px.
const BODY_CLASSES = ["body", "marker-text", "ledger-name", "ledger-description", "route-item", "rail-description"];
const MIN_CONTRAST = 4.5;
const FONT_FAMILIES = ["Noto Serif TC Variable", "Noto Sans TC Variable"];

const normalize = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, " ").trim();
const compact = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, "");

function rgb(color: string) {
  const match = color.match(/[\d.]+/g);
  if (!match || match.length < 3) throw new Error(`Unreadable color ${color}`);
  return match.slice(0, 3).map(Number) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]) {
  const linear = (value: number) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrastRatio(foreground: string, background: string) {
  const a = luminance(rgb(foreground));
  const b = luminance(rgb(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Width by which the longest word exceeds its line, measured without mid-word breaks. */
function wordOverflowPx(content: HTMLElement) {
  content.style.overflowWrap = "normal";
  const overflow = Math.max(
    0,
    ...[...content.querySelectorAll<HTMLElement>("[data-copy]")].map(
      (node) => node.scrollWidth - node.clientWidth
    )
  );
  content.style.overflowWrap = "";
  return overflow;
}

/**
 * How far (in CSS px) the slide's copy or lower field runs past its box, or a
 * word past its line. Uses element boxes, not scroll overflow, so inline glyph
 * boxes taller than the line height do not count as overflow.
 */
export function overflowPx(slide: HTMLElement) {
  const content = slide.querySelector<HTMLElement>(".slide-content");
  if (!content) return 0;
  const bottom = content.getBoundingClientRect().bottom;
  let overflow = Math.max(
    0,
    ...[...content.children].map((child) => child.getBoundingClientRect().bottom - bottom),
    wordOverflowPx(content)
  );
  const visual = slide.querySelector<HTMLElement>('[data-zone="visual"]');
  const field = visual?.firstElementChild as HTMLElement | null;
  if (visual && field) {
    const zone = visual.getBoundingClientRect();
    const rows = [field, ...field.querySelectorAll<HTMLElement>("li, .rail, .switchboard-hub")];
    // Centred fields spill both ways, so add the spill above and below.
    const below = Math.max(0, ...rows.map((row) => row.getBoundingClientRect().bottom - zone.bottom));
    const above = Math.max(0, ...rows.map((row) => zone.top - row.getBoundingClientRect().top));
    overflow = Math.max(overflow, field.scrollHeight - visual.clientHeight, above + below);
  }
  return overflow > 1 ? overflow : 0;
}

/**
 * Live-DOM contract for one slide: the visible text is exactly the approved
 * copy, every string is legible and inside the slide, and no pseudo-element
 * draws glyphs. Returns failure messages instead of throwing.
 */
export function slideContractFailures(slide: Slide, element: HTMLElement) {
  const failures: string[] = [];
  const fail = (message: string) => failures.push(`Slide ${slide.id}: ${message}`);
  const copyNodes = [...element.querySelectorAll<HTMLElement>("[data-copy]")];
  const rendered = copyNodes.map((node) => normalize(node.textContent));
  const expected = expectedCopy(slide).map(normalize);

  if (JSON.stringify(rendered) !== JSON.stringify(expected)) {
    fail(
      `visible copy differs from approved copy.\n  expected ${JSON.stringify(expected)}\n  rendered ${JSON.stringify(rendered)}`
    );
  }
  if (compact(element.textContent) !== compact(rendered.join(""))) {
    fail("the slide shows text outside the approved copy fields");
  }

  const scale = WIDTH / element.getBoundingClientRect().width;
  const content = element.querySelector<HTMLElement>(".slide-content");
  const bounds = content?.getBoundingClientRect();
  const background = getComputedStyle(element).backgroundColor;

  const overflow = overflowPx(element);
  if (overflow) {
    const words = content ? wordOverflowPx(content) : 0;
    fail(
      words > 1
        ? "a word is wider than its line even at the smallest type step and breaks mid-word; shorten it (returns to copy approval)"
        : `copy overflows the slide by ${Math.ceil(overflow * scale)}px at the smallest type step; shorten or split it (returns to copy approval)`
    );
  }

  copyNodes.forEach((node, index) => {
    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const label = `"${rendered[index].slice(0, 24)}"`;
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) === 0 ||
      rect.width === 0 ||
      rect.height === 0
    ) {
      fail(`${label} is not visible`);
    }
    // Element box vertically; glyph boxes horizontally, so text spilling
    // sideways is caught (inline boxes are taller than the line, so only x).
    const range = document.createRange();
    range.selectNodeContents(node);
    const glyphs = [...range.getClientRects()];
    if (
      bounds &&
      (rect.top < bounds.top - 1 ||
        rect.bottom > bounds.bottom + 1 ||
        [rect, ...glyphs].some(
          (box) => box.left < bounds.left - 1 || box.right > bounds.right + 1
        ))
    ) {
      fail(`${label} extends outside the content area`);
    }
    const isBody =
      BODY_CLASSES.some((name) => node.classList.contains(name)) ||
      (node.classList.contains("route-label") && !node.closest(".route-step")?.querySelector(".route-item"));
    const floor = isBody ? MIN_BODY_PX : MIN_LABEL_PX;
    for (const target of [node, ...node.querySelectorAll<HTMLElement>("*")]) {
      const size = parseFloat(getComputedStyle(target).fontSize) * scale;
      if (size < floor - 0.5) {
        fail(`${label} is ${size.toFixed(1)}px; minimum is ${floor}px`);
      }
    }
    const ratio = contrastRatio(style.color, background);
    if (ratio < MIN_CONTRAST) {
      fail(`${label} contrast ${ratio.toFixed(2)} is below ${MIN_CONTRAST}`);
    }
  });

  // Flat page: nothing inside the slide may paint images, shadows, filters,
  // blends or translucency; copy and its containers have no background fill.
  for (const target of element.querySelectorAll<HTMLElement>(".slide-content, .slide-content *")) {
    const style = getComputedStyle(target);
    const effects = [
      style.backgroundImage !== "none" && "background-image",
      style.boxShadow !== "none" && "box-shadow",
      style.textShadow !== "none" && "text-shadow",
      style.filter !== "none" && "filter",
      style.backdropFilter && style.backdropFilter !== "none" && "backdrop-filter",
      style.mixBlendMode !== "normal" && "mix-blend-mode",
      Number(style.opacity) < 1 && "opacity",
      style.maskImage && style.maskImage !== "none" && "mask"
    ].filter(Boolean);
    if (effects.length) fail(`.${target.getAttribute("class")} uses ${effects.join(", ")}`);
    const holdsCopy = target.matches("[data-copy]") || !!target.querySelector("[data-copy]");
    if (holdsCopy && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor)) {
      fail(`.${target.getAttribute("class")} paints a background behind copy`);
    }
  }

  for (const target of [element, ...element.querySelectorAll<HTMLElement>("*")]) {
    for (const pseudo of ["::before", "::after"]) {
      const value = getComputedStyle(target, pseudo).content;
      if (!["none", "normal", '""'].includes(value)) {
        fail(`${pseudo} on .${target.getAttribute("class")} draws content ${value}`);
      }
    }
  }

  return failures;
}

function fontFailures() {
  const loaded = [...document.fonts].filter((face) => face.status === "loaded");
  return FONT_FAMILIES.filter(
    (family) => !loaded.some((face) => face.family.replace(/["']/g, "") === family)
  ).map((family) => `Font ${family} did not load; the raster would use a fallback`);
}

async function pixels(dataUrl: string) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  if (image.naturalWidth !== WIDTH || image.naturalHeight !== HEIGHT) {
    throw new Error(`raster is ${image.naturalWidth} × ${image.naturalHeight}`);
  }
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("unable to read raster pixels");
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, WIDTH, HEIGHT).data;
}

const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** With the content hidden, every pixel must equal the page colour. */
async function flatnessFailure(element: HTMLElement, slideId: string) {
  const content = element.querySelector<HTMLElement>(".slide-content");
  if (!content) return `Slide ${slideId}: missing content layer`;
  const [br, bg, bb] = rgb(getComputedStyle(element).backgroundColor);
  content.style.visibility = "hidden";
  try {
    const data = await pixels(await captureSlide(element));
    for (let offset = 0; offset < data.length; offset += 4) {
      const [r, g, b] = [data[offset], data[offset + 1], data[offset + 2]];
      if (
        Math.abs(luma(r, g, b) - luma(br, bg, bb)) > 1 ||
        Math.max(Math.abs(r - br), Math.abs(g - bg), Math.abs(b - bb)) > 2
      ) {
        const pixel = offset / 4;
        return `Slide ${slideId}: background is not flat at (${pixel % WIDTH}, ${Math.floor(pixel / WIDTH)})`;
      }
    }
    return "";
  } finally {
    content.style.visibility = "";
  }
}

async function foregroundFailure(dataUrl: string, element: HTMLElement, slideId: string) {
  const [br, bg, bb] = rgb(getComputedStyle(element).backgroundColor);
  const data = await pixels(dataUrl);
  let inked = 0;
  for (let offset = 0; offset < data.length; offset += 16) {
    if (Math.abs(luma(data[offset], data[offset + 1], data[offset + 2]) - luma(br, bg, bb)) > 24) {
      inked += 1;
    }
  }
  return inked < 400 ? `Slide ${slideId}: raster shows almost no foreground` : "";
}

export async function runVisualQa(
  root: HTMLElement,
  preview: HTMLElement,
  slides: Slide[],
  elements: HTMLElement[],
  status: HTMLElement,
  fit: () => Promise<void>
) {
  const failures = fontFailures();
  const report = document.createElement("section");
  report.className = "qa-raster-preview";
  report.setAttribute("aria-label", "Raster QA");
  report.innerHTML = `<h2>Raster QA</h2>`;
  root.append(report);
  const originalTheme = preview.dataset.theme as Theme;

  for (const theme of THEMES) {
    preview.dataset.theme = theme;
    await fit();
    const group = document.createElement("section");
    group.className = "qa-raster-group";
    group.dataset.theme = theme;
    group.innerHTML = `<h3>${theme} · phone width</h3><div class="qa-raster-grid"></div>`;
    const grid = group.querySelector<HTMLElement>(".qa-raster-grid")!;
    report.append(group);

    for (const [index, element] of elements.entries()) {
      const slide = slides[index];
      status.textContent = `QA ${theme} ${index + 1} / ${elements.length}`;
      failures.push(...slideContractFailures(slide, element));
      try {
        const dataUrl = await captureSlide(element);
        const ink = await foregroundFailure(dataUrl, element, slide.id);
        const flat = await flatnessFailure(element, slide.id);
        failures.push(...[ink, flat].filter(Boolean).map((message) => `${message} (${theme})`));
        const image = document.createElement("img");
        image.src = dataUrl;
        image.alt = `${theme} raster ${index + 1} / ${elements.length}`;
        image.dataset.pageType = slide.type;
        grid.append(image);
      } catch (error) {
        failures.push(`Slide ${slide.id} (${theme}): ${error instanceof Error ? error.message : error}`);
      }
    }
  }

  preview.dataset.theme = originalTheme;
  await fit();
  const unique = [...new Set(failures)];
  if (unique.length) {
    const list = document.createElement("pre");
    list.className = "qa-failures";
    list.textContent = unique.join("\n");
    report.prepend(list);
    status.textContent = `QA failed · ${unique.length} issue(s)`;
    document.documentElement.dataset.qa = "failed";
    console.error(unique.join("\n"));
  } else {
    status.textContent = `QA passed · ${elements.length} pages × ${THEMES.length} themes`;
    document.documentElement.dataset.qa = "passed";
  }
}
