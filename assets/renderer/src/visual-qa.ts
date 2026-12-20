import { captureSlide, HEIGHT, WIDTH } from "./export";
import { expectedCopy } from "./render-slide";
import type { Slide, Theme } from "./types";

const THEMES: Theme[] = ["dark", "light"];
const MIN_LABEL_PX = 32;
const MIN_BODY_PX = 40;
// Reading text (sentences) has the 40px floor; titles are larger, labels may be 32px.
const BODY_CLASSES = ["body", "marker-text", "ledger-name", "ledger-description", "route-item", "rail-description"];
const MIN_CONTRAST = 4.5;
// Accent text only appears inside titles, which are large text (WCAG 3:1).
const MIN_LARGE_CONTRAST = 3;
const FONT_FAMILIES = ["Noto Serif TC Variable", "Noto Sans TC Variable"];

const normalize = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, " ").trim();
const compact = (value: string | null | undefined) =>
  (value ?? "").replace(/\s+/g, "");

function rgb(color: string) {
  const hex = color.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (hex) return hex.slice(1).map((part) => parseInt(part, 16)) as [number, number, number];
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
  // The composited page colour (Kage background-global), not the painted black.
  const background = getComputedStyle(element).getPropertyValue("--bg-nominal").trim();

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
    for (const strong of node.querySelectorAll<HTMLElement>("strong")) {
      const accent = contrastRatio(getComputedStyle(strong).color, background);
      if (accent < MIN_LARGE_CONTRAST) {
        fail(`${label} highlight contrast ${accent.toFixed(2)} is below ${MIN_LARGE_CONTRAST}`);
      }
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

type Pixels = Uint8ClampedArray;
interface Box { x0: number; y0: number; x1: number; y1: number }

const fullFrame: Box = { x0: 0, y0: 0, x1: WIDTH, y1: HEIGHT };
/** Central box covering 20% of the frame's area. */
const centre: Box = (() => {
  const side = Math.sqrt(0.2);
  const [w, h] = [WIDTH * side, HEIGHT * side];
  return { x0: Math.round((WIDTH - w) / 2), y0: Math.round((HEIGHT - h) / 2), x1: Math.round((WIDTH + w) / 2), y1: Math.round((HEIGHT + h) / 2) };
})();
/** Width of the edge band that covers about 10% of the frame's area. */
const EDGE = 36;

function lumaAt(data: Pixels, x: number, y: number) {
  const offset = (y * WIDTH + x) * 4;
  return luma(data[offset], data[offset + 1], data[offset + 2]);
}

/** Mean colour of each size×size block inside a box. */
function blockMeans(data: Pixels, box: Box, size: number) {
  const blocks: [number, number, number][] = [];
  for (let by = box.y0; by + size <= box.y1; by += size) {
    for (let bx = box.x0; bx + size <= box.x1; bx += size) {
      let [r, g, b] = [0, 0, 0];
      for (let y = by; y < by + size; y += 1) {
        for (let x = bx; x < bx + size; x += 1) {
          const offset = (y * WIDTH + x) * 4;
          r += data[offset];
          g += data[offset + 1];
          b += data[offset + 2];
        }
      }
      const n = size * size;
      blocks.push([r / n, g / n, b / n]);
    }
  }
  return blocks;
}

function stats(values: number[]) {
  let [sum, max, min] = [0, -Infinity, Infinity];
  for (const value of values) {
    sum += value;
    if (value > max) max = value;
    if (value < min) min = value;
  }
  const mean = sum / values.length;
  let squares = 0;
  for (const value of values) squares += (value - mean) ** 2;
  return { mean, sd: Math.sqrt(squares / values.length), max, min };
}

function edgeMean(data: Pixels) {
  let [sum, count] = [0, 0];
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      if (x < EDGE || y < EDGE || x >= WIDTH - EDGE || y >= HEIGHT - EDGE) {
        sum += lumaAt(data, x, y);
        count += 1;
      }
    }
  }
  return sum / count;
}

function lumas(data: Pixels, box: Box) {
  const values: number[] = [];
  for (let y = box.y0; y < box.y1; y += 1) {
    for (let x = box.x0; x < box.x1; x += 1) values.push(lumaAt(data, x, y));
  }
  return values;
}

/** High-pass residual SD of one channel (pixel minus its 8×8 block mean). */
function residualSd(data: Pixels, box: Box, channel: number) {
  const residuals: number[] = [];
  for (let by = box.y0; by + 8 <= box.y1; by += 8) {
    for (let bx = box.x0; bx + 8 <= box.x1; bx += 8) {
      let sum = 0;
      for (let y = by; y < by + 8; y += 1) for (let x = bx; x < bx + 8; x += 1) sum += data[(y * WIDTH + x) * 4 + channel];
      const mean = sum / 64;
      for (let y = by; y < by + 8; y += 1) for (let x = bx; x < bx + 8; x += 1) residuals.push(data[(y * WIDTH + x) * 4 + channel] - mean);
    }
  }
  return stats(residuals).sd;
}

/**
 * Low-frequency texture at one scale: each block mean minus the mean of its
 * four neighbours, so smooth leak gradients cancel and only mottling remains.
 */
function mottlingSd(data: Pixels, size: number) {
  const columns = Math.floor(WIDTH / size);
  const rows = Math.floor(HEIGHT / size);
  const grid = blockMeans(data, { x0: 0, y0: 0, x1: columns * size, y1: rows * size }, size).map(([r, g, b]) => luma(r, g, b));
  const at = (x: number, y: number) => grid[y * columns + x];
  const residuals: number[] = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < columns - 1; x += 1) {
      residuals.push(at(x, y) - (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 4);
    }
  }
  return stats(residuals).sd;
}

function hue([r, g, b]: [number, number, number]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  return (h * 60 + 360) % 360;
}

/** Copy boxes in raster pixels, with the colour each must contrast against. */
function copyBoxes(element: HTMLElement) {
  const frame = element.getBoundingClientRect();
  const scale = WIDTH / frame.width;
  const toBox = (rect: DOMRect): Box => ({
    x0: Math.max(0, Math.floor((rect.left - frame.left) * scale)),
    y0: Math.max(0, Math.floor((rect.top - frame.top) * scale)),
    x1: Math.min(WIDTH, Math.ceil((rect.right - frame.left) * scale)),
    y1: Math.min(HEIGHT, Math.ceil((rect.bottom - frame.top) * scale))
  });
  return [...element.querySelectorAll<HTMLElement>("[data-copy], [data-copy] strong")].map((node) => ({
    node,
    box: toBox(node.getBoundingClientRect()),
    color: getComputedStyle(node).color,
    minimum: node.tagName === "STRONG" ? MIN_LARGE_CONTRAST : MIN_CONTRAST,
    reading: node.classList.contains("body")
  }));
}

/**
 * Kage Verification on the background-only raster (content hidden): centre
 * darker than the edges, luma ceilings, grain mean and spread, achromatic
 * grain, no low-frequency mottling, warm-only hue, a dark reading column,
 * plus real contrast of every string against the brightest background under it.
 */
function backgroundFailures(
  data: Pixels,
  boxes: ReturnType<typeof copyBoxes>,
  theme: Theme,
  element: HTMLElement
) {
  const failures: string[] = [];
  // An invalid gradient silently computes to none (Kage, Implementation ①).
  if (theme === "dark" && !getComputedStyle(element).backgroundImage.includes("radial-gradient")) {
    failures.push("the light leaks did not compute (background-image is none)");
  }
  const centreLumas = lumas(data, centre);
  const grain = stats(centreLumas);
  // Achromatic grain: equal residual amplitude per channel. Multiply grain on
  // paper scales with each channel, so compare it relative to the channel mean.
  const means = [0, 1, 2].map((channel) => stats(blockMeans(data, centre, 8).map((block) => block[channel])).mean);
  const channels = [0, 1, 2].map(
    (channel) => residualSd(data, centre, channel) / (theme === "dark" ? 1 : means[channel])
  );
  if ((Math.max(...channels) - Math.min(...channels)) / Math.max(...channels) >= 0.05) {
    failures.push(`grain is not achromatic (channel residual SD ${channels.map((v) => v.toFixed(3)).join(" / ")})`);
  }
  for (const size of [64, 128]) {
    const mottling = mottlingSd(data, size);
    if (mottling >= 0.7) failures.push(`background mottles at ${size}px (residual SD ${mottling.toFixed(2)})`);
  }

  if (theme === "dark") {
    if (grain.mean < 10 || grain.mean > 16) failures.push(`grain mean ${grain.mean.toFixed(1)} is not about 12.8`);
    if (grain.sd < 6 || grain.sd > 14) failures.push(`grain SD ${grain.sd.toFixed(1)} is outside 6–14`);
    const edge = edgeMean(data);
    if (!(grain.mean < edge)) failures.push(`centre (${grain.mean.toFixed(1)}) is not darker than the edges (${edge.toFixed(1)})`);
    const all = lumas(data, fullFrame);
    const share = (test: (value: number) => boolean) => all.filter(test).length / all.length;
    const { max } = stats(all);
    if (max > 65) failures.push(`background luma peaks at ${max.toFixed(0)} (ceiling 65)`);
    if (share((v) => v >= 48) >= 0.04) failures.push("background luma ≥ 48 covers 4% or more");
    if (share((v) => v >= 80) >= 0.0015) failures.push("background luma ≥ 80 covers 0.15% or more");
    if (share((v) => v < 32) < 0.84) failures.push("background luma < 32 covers less than 84%");
    const blocks = blockMeans(data, fullFrame, 8);
    const chromatic = blocks.filter(([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) >= 12);
    if (chromatic.length / blocks.length >= 0.02) {
      const stray = chromatic.filter((block) => {
        const h = hue(block);
        return !(h >= 18 && h <= 30) && !(h >= 180 && h <= 192);
      });
      if (stray.length) failures.push(`background hue ${hue(stray[0]).toFixed(0)}° is outside 18–30° / 180–192°`);
    }
    for (const { box, reading, node } of boxes) {
      if (!reading) continue;
      const column = blockMeans(data, box, 16).map(([r, g, b]) => luma(r, g, b));
      if (!column.length) continue;
      const { max: top, min: bottom } = stats(column);
      if (top > 20 || top - bottom > 8) {
        failures.push(`"${normalize(node.textContent).slice(0, 24)}" sits on background luma up to ${top.toFixed(1)} (max 20, range ≤ 8)`);
      }
    }
  } else {
    if (grain.sd < 2 || grain.sd > 9) failures.push(`paper grain SD ${grain.sd.toFixed(1)} is outside 2–9`);
    const paper = stats(blockMeans(data, fullFrame, 64).map(([r, g, b]) => luma(r, g, b)));
    if (paper.max - paper.min > 3) failures.push("paper is not evenly lit");
  }

  for (const { box, color, minimum, node } of boxes) {
    const blocks = blockMeans(data, box, 16);
    if (!blocks.length) continue;
    const brightest = blocks.reduce((a, b) => (luma(...b) > luma(...a) ? b : a));
    const darkest = blocks.reduce((a, b) => (luma(...b) < luma(...a) ? b : a));
    const ratio = Math.min(
      contrastRatio(color, `rgb(${brightest.join(",")})`),
      contrastRatio(color, `rgb(${darkest.join(",")})`)
    );
    if (ratio < minimum) {
      failures.push(`"${normalize(node.textContent).slice(0, 24)}" contrast against the background is ${ratio.toFixed(2)} (minimum ${minimum})`);
    }
  }
  return failures;
}

/** Captures the slide with its content hidden: base, leaks and grain only. */
async function backgroundRaster(element: HTMLElement) {
  const content = element.querySelector<HTMLElement>(".slide-content");
  if (!content) throw new Error("missing content layer");
  content.style.visibility = "hidden";
  try {
    return await pixels(await captureSlide(element, { skipFonts: true }));
  } finally {
    content.style.visibility = "";
  }
}

/** The content must change a meaningful number of pixels over its background. */
function foregroundFailure(full: Pixels, background: Pixels) {
  let inked = 0;
  for (let offset = 0; offset < full.length; offset += 16) {
    const delta =
      luma(full[offset], full[offset + 1], full[offset + 2]) -
      luma(background[offset], background[offset + 1], background[offset + 2]);
    if (Math.abs(delta) > 24) inked += 1;
  }
  return inked < 400 ? "raster shows almost no foreground" : "";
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
  const edges: { tier: string; id: string; value: number }[] = [];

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
        const background = await backgroundRaster(element);
        const found = [
          foregroundFailure(await pixels(dataUrl), background),
          ...backgroundFailures(background, copyBoxes(element), theme, element)
        ].filter(Boolean);
        failures.push(...found.map((message) => `Slide ${slide.id} (${theme}): ${message}`));
        if (theme === "dark") {
          edges.push({ tier: slide.type === "cover" ? "A" : "B", id: slide.id, value: edgeMean(background) });
        }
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

  // Kage check 2: frames of the same tier light their edges alike (±10%).
  // Decks have one cover, so in practice this compares the tier-B slides.
  for (const tier of ["A", "B"]) {
    const group = edges.filter((edge) => edge.tier === tier);
    if (group.length < 2) continue;
    const mean = stats(group.map((edge) => edge.value)).mean;
    for (const edge of group) {
      if (Math.abs(edge.value - mean) > mean * 0.1) {
        failures.push(`Slide ${edge.id} (dark): edge luma ${edge.value.toFixed(1)} differs from its tier's ${mean.toFixed(1)} by more than 10%`);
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
