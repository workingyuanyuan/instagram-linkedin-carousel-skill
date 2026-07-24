import "@fontsource-variable/noto-serif-tc";
import "@fontsource-variable/noto-sans-tc";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/ibm-plex-mono/700.css";
import "./style.css";
import {
  captureSlide,
  exportInstagram,
  exportLinkedIn
} from "./export";
import { renderSlide } from "./render-slide";
import type { Deck, Grain, Surface } from "./types";
import { GRAIN_OPACITY } from "./types";
import { escapeHtml } from "./visuals";

const app = document.querySelector<HTMLElement>("#app");

function control(
  name: string,
  value: string,
  label: string,
  selected: boolean
) {
  return `<button type="button" class="segmented-control" data-control="${name}"
    data-value="${value}" aria-pressed="${selected}">${label}</button>`;
}

function assertRenderedVisualContract(
  deck: Deck,
  elements: HTMLElement[]
) {
  if (elements.length !== deck.slides.length) {
    throw new Error(
      `Rendered ${elements.length} slides for a ${deck.slides.length}-slide deck`
    );
  }

  deck.slides.forEach((slide, index) => {
    const element = elements[index];
    const visualZone = element.querySelector<HTMLElement>('[data-zone="visual"]');
    if (!visualZone) {
      throw new Error(`Slide ${slide.id} is missing its lower visual field`);
    }

    if (slide.visual && !visualZone.querySelector('svg[role="img"]')) {
      throw new Error(`Slide ${slide.id} expects an SVG visual`);
    }

    if (
      slide.type === "editorial" &&
      !slide.visual &&
      !visualZone.querySelector(".metric-ledger")
    ) {
      throw new Error(`Slide ${slide.id} expects a structured editorial ledger`);
    }

    if (slide.type === "editorial" && slide.body) {
      const matchingBodyCopies = [...element.querySelectorAll(".slide-body")]
        .filter((node) => node.textContent?.trim() === slide.body?.trim());
      if (matchingBodyCopies.length !== 1) {
        throw new Error(
          `Slide ${slide.id} must render editorial body copy exactly once`
        );
      }
    }
  });
}

async function renderQaRasterPreview(
  elements: HTMLElement[],
  status: HTMLElement
) {
  const qaPreview = document.createElement("section");
  qaPreview.className = "qa-raster-preview";
  qaPreview.setAttribute("aria-label", "Actual raster export QA");
  qaPreview.innerHTML = `
    <header>
      <p class="workspace-kicker">ACTUAL RASTER OUTPUT / AGENT QA</p>
      <h2>Export renderer verification</h2>
    </header>
    <div class="qa-raster-grid"></div>
  `;
  const grid = qaPreview.querySelector<HTMLElement>(".qa-raster-grid");
  if (!grid) throw new Error("Unable to create QA raster grid");
  app?.append(qaPreview);

  for (const [index, element] of elements.entries()) {
    status.textContent = `正在產生 QA 點陣圖 ${index + 1} / ${elements.length}`;
    const image = document.createElement("img");
    image.src = await captureSlide(element);
    image.alt = `QA raster ${index + 1} / ${elements.length}`;
    image.width = 1080;
    image.height = 1350;
    grid.append(image);
  }

  status.textContent = `QA raster ready · ${elements.length} pages`;
  document.documentElement.dataset.qaReady = "true";
}

async function start() {
  if (!app) throw new Error("Missing #app");
  const response = await fetch("/deck.json");
  if (!response.ok) throw new Error(`Unable to load deck.json: ${response.status}`);
  const deck = (await response.json()) as Deck;
  let surface: Surface = deck.surface;
  let grain: Grain = deck.grain;
  const platformName =
    deck.platform === "linkedin" ? "LinkedIn Document" : "Instagram Carousel";
  const exportLabel =
    deck.platform === "linkedin" ? "匯出 PDF" : "匯出 PNG";

  app.innerHTML = `
    <header class="workspace-header">
      <div>
        <p class="workspace-kicker">APPROVED COPY / EXPORT WORKSPACE</p>
        <h1>${platformName}</h1>
        <p class="workspace-caption">${escapeHtml(deck.caption)}</p>
      </div>
      <p class="workspace-meta">${deck.slides.length} PAGES · 4:5</p>
    </header>
    <aside class="toolbar" aria-label="預覽及匯出控制">
      <fieldset>
        <legend>Surface</legend>
        <div class="segmented">
          ${control("surface", "dark", "Dark", surface === "dark")}
          ${control("surface", "paper", "Paper", surface === "paper")}
        </div>
      </fieldset>
      <fieldset>
        <legend>Grain</legend>
        <div class="segmented">
          ${control("grain", "subtle", "Subtle", grain === "subtle")}
          ${control("grain", "standard", "Standard", grain === "standard")}
          ${control("grain", "heavy", "Heavy", grain === "heavy")}
        </div>
      </fieldset>
      <button type="button" class="export-button">${exportLabel}</button>
      <p class="export-status" role="status" aria-live="polite">準備輸出</p>
    </aside>
    <section class="carousel-preview" data-surface="${surface}"
      style="--grain-opacity: ${GRAIN_OPACITY[grain]}"
      aria-label="${platformName} 預覽">
      ${deck.slides.map((slide) => renderSlide(slide, deck.slides.length)).join("")}
    </section>
  `;

  const preview = app.querySelector<HTMLElement>(".carousel-preview");
  const exportButton = app.querySelector<HTMLButtonElement>(".export-button");
  const status = app.querySelector<HTMLElement>(".export-status");
  if (!preview || !exportButton || !status) throw new Error("Incomplete workspace");

  function select(name: "surface" | "grain", value: string) {
    app?.querySelectorAll<HTMLButtonElement>(`[data-control="${name}"]`).forEach(
      (button) => button.setAttribute("aria-pressed", String(button.dataset.value === value))
    );
  }

  app.querySelectorAll<HTMLButtonElement>("[data-control]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.control === "surface") {
        surface = button.dataset.value as Surface;
        preview.dataset.surface = surface;
        select("surface", surface);
      } else {
        grain = button.dataset.value as Grain;
        preview.style.setProperty("--grain-opacity", String(GRAIN_OPACITY[grain]));
        select("grain", grain);
      }
    });
  });

  exportButton.addEventListener("click", async () => {
    const elements = [...preview.querySelectorAll<HTMLElement>(".slide")];
    exportButton.disabled = true;
    try {
      assertRenderedVisualContract(deck, elements);
      if (deck.platform === "linkedin") {
        await exportLinkedIn(elements, (message) => (status.textContent = message));
      } else {
        await exportInstagram(
          elements,
          deck.slides,
          (message) => (status.textContent = message)
        );
      }
    } catch (error) {
      status.textContent = "匯出失敗，請查看瀏覽器主控台";
      console.error(error);
    } finally {
      exportButton.disabled = false;
    }
  });

  const searchParams = new URL(window.location.href).searchParams;
  if (searchParams.has("qa")) {
    exportButton.disabled = true;
    const elements = [...preview.querySelectorAll<HTMLElement>(".slide")];
    assertRenderedVisualContract(deck, elements);
    await renderQaRasterPreview(
      elements,
      status
    );
    exportButton.disabled = false;
  }
}

start().catch((error) => {
  if (app) app.textContent = error instanceof Error ? error.message : String(error);
  throw error;
});
