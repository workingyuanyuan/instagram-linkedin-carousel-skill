import "./style.css";
import { exportInstagram, exportLinkedIn } from "./export";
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
}

start().catch((error) => {
  if (app) app.textContent = error instanceof Error ? error.message : String(error);
  throw error;
});
