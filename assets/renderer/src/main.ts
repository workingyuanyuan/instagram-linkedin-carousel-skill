import "@fontsource-variable/noto-serif-tc";
import "@fontsource-variable/noto-sans-tc";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/ibm-plex-mono/700.css";
import "./workspace.css";
import "./visual-foundation.css";
import "./visual-layouts.css";
import {
  exportPdf,
  exportPng
} from "./export";
import { renderSlide } from "./render-slide";
import type { Deck, Grain, Surface } from "./types";
import { GRAIN_OPACITY } from "./types";
import { runVisualRegressionQa } from "./visual-qa";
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

    if (
      slide.visual &&
      !visualZone.querySelector('svg[role="img"]')
    ) {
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

    const renderedItems = [
      ...visualZone.querySelectorAll<Element>('[data-rendered-item="true"]')
    ];
    if (slide.items && renderedItems.length !== slide.items.length) {
      throw new Error(
        `Slide ${slide.id} rendered ${renderedItems.length} of ${slide.items.length} items`
      );
    }
    slide.items?.forEach((item, itemIndex) => {
      const renderedItem = renderedItems[itemIndex];
      if (renderedItem?.getAttribute("data-source-text") !== item) {
        throw new Error(
          `Slide ${slide.id} must render item ${itemIndex + 1} exactly once`
        );
      }
      const visibleCopy = renderedItem.textContent
        ?.replaceAll("｜", "")
        .replace(/\s+/g, "");
      const expectedCopy = item.replaceAll("｜", "").replace(/\s+/g, "");
      if (!visibleCopy?.includes(expectedCopy)) {
        throw new Error(
          `Slide ${slide.id} item ${itemIndex + 1} lost visible copy`
        );
      }
      const style = getComputedStyle(renderedItem);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0
      ) {
        throw new Error(
          `Slide ${slide.id} item ${itemIndex + 1} is not visible`
        );
      }
    });
  });
}

const COVER_COPY_SHARE = 0.44;
const COVER_COPY_FIT_STEPS = ["", "tight", "compact"] as const;

async function fitCoverCopy(preview: HTMLElement) {
  await document.fonts?.ready;

  preview.querySelectorAll<HTMLElement>(".slide--cover").forEach((slide) => {
    const content = slide.querySelector<HTMLElement>(".slide-content");
    const copy = slide.querySelector<HTMLElement>('[data-zone="copy"]');
    if (!content || !copy) return;

    for (const step of COVER_COPY_FIT_STEPS) {
      slide.dataset.copyFit = step;
      if (copy.scrollHeight <= content.clientHeight * COVER_COPY_SHARE) break;
    }
  });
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
      <div class="export-actions" aria-label="匯出格式">
        <button type="button" class="export-button" data-export="png">匯出 PNG</button>
        <button type="button" class="export-button" data-export="pdf">匯出 PDF</button>
      </div>
      <p class="export-status" role="status" aria-live="polite">準備輸出</p>
    </aside>
    <section class="carousel-preview" data-surface="${surface}"
      style="--grain-opacity: ${GRAIN_OPACITY[grain]}"
      aria-label="${platformName} 預覽">
      ${deck.slides.map((slide) => renderSlide(slide, deck.slides.length)).join("")}
    </section>
  `;

  const preview = app.querySelector<HTMLElement>(".carousel-preview");
  const exportButtons = [
    ...app.querySelectorAll<HTMLButtonElement>(".export-button")
  ];
  const status = app.querySelector<HTMLElement>(".export-status");
  if (!preview || exportButtons.length !== 2 || !status) {
    throw new Error("Incomplete workspace");
  }

  await fitCoverCopy(preview);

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

  exportButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const elements = [...preview.querySelectorAll<HTMLElement>(".slide")];
      exportButtons.forEach((candidate) => (candidate.disabled = true));
      try {
        assertRenderedVisualContract(deck, elements);
        if (button.dataset.export === "pdf") {
          await exportPdf(elements, (message) => (status.textContent = message));
        } else {
          await exportPng(
            elements,
            deck.slides,
            (message) => (status.textContent = message)
          );
        }
      } catch (error) {
        status.textContent = "匯出失敗，請查看瀏覽器主控台";
        console.error(error);
      } finally {
        exportButtons.forEach((candidate) => (candidate.disabled = false));
      }
    });
  });

  const searchParams = new URL(window.location.href).searchParams;
  if (searchParams.has("qa")) {
    exportButtons.forEach((button) => (button.disabled = true));
    const elements = [...preview.querySelectorAll<HTMLElement>(".slide")];
    assertRenderedVisualContract(deck, elements);
    await runVisualRegressionQa(
      app,
      preview,
      deck.slides,
      elements,
      status
    );
    exportButtons.forEach((button) => (button.disabled = false));
  }
}

start().catch((error) => {
  if (app) app.textContent = error instanceof Error ? error.message : String(error);
  throw error;
});
