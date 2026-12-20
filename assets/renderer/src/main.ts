import "@fontsource-variable/noto-serif-tc";
import "@fontsource-variable/noto-sans-tc";
import "./slides.css";
import "./workspace.css";
import { exportPdf, exportPng } from "./export";
import { renderSlide } from "./render-slide";
import type { Deck, Theme } from "./types";
import { deckTheme } from "./types";
import { overflowPx, runVisualQa, slideContractFailures } from "./visual-qa";
import { escapeHtml } from "./visuals";

const app = document.querySelector<HTMLElement>("#app");
const FIT_STEPS = ["roomy", "", "tight", "compact"] as const;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Uses the largest type step that fits; body text never goes below its 40px floor. */
async function fitSlides(preview: HTMLElement) {
  await document.fonts?.ready;
  preview.querySelectorAll<HTMLElement>(".slide").forEach((slide) => {
    for (const step of FIT_STEPS) {
      slide.dataset.fit = step;
      if (!overflowPx(slide)) break;
    }
  });
}

function themeButton(theme: Theme, label: string, selected: Theme) {
  return `<button type="button" class="theme-control" data-theme-value="${theme}"
    aria-pressed="${theme === selected}">${label}</button>`;
}

async function start() {
  if (!app) throw new Error("Missing #app");
  const response = await fetch("/deck.json");
  if (!response.ok) throw new Error(`Unable to load deck.json: ${response.status}`);
  const deck = (await response.json()) as Deck;
  const theme = deckTheme(deck);
  const visibleCopy = deck.slides.map((slide) => `${slide.title}${slide.body ?? ""}`).join("");
  const lang = CJK.test(visibleCopy) ? "zh-Hant" : "en";
  const platformName =
    deck.platform === "linkedin" ? "LinkedIn document" : "Instagram carousel";

  app.innerHTML = `
    <header class="workspace-header">
      <h1>${platformName}</h1>
      <p class="workspace-caption">${escapeHtml(deck.caption)}</p>
    </header>
    <div class="toolbar">
      <div role="group" aria-label="Theme">
        ${themeButton("dark", "Dark", theme)}
        ${themeButton("light", "Light", theme)}
      </div>
      <button type="button" class="export-button" data-export="png">匯出 PNG</button>
      <button type="button" class="export-button" data-export="pdf">匯出 PDF</button>
      <p class="export-status" role="status" aria-live="polite"></p>
    </div>
    <section class="carousel-preview" data-theme="${theme}" lang="${lang}"
      aria-label="${platformName}">
      ${deck.slides.map(renderSlide).join("")}
    </section>
  `;

  const preview = app.querySelector<HTMLElement>(".carousel-preview")!;
  const status = app.querySelector<HTMLElement>(".export-status")!;
  const exportButtons = [...app.querySelectorAll<HTMLButtonElement>(".export-button")];
  const elements = [...preview.querySelectorAll<HTMLElement>(".slide")];
  const fit = () => fitSlides(preview);
  await fit();

  app.querySelectorAll<HTMLButtonElement>(".theme-control").forEach((button) => {
    button.addEventListener("click", async () => {
      preview.dataset.theme = button.dataset.themeValue;
      app.querySelectorAll(".theme-control").forEach((candidate) =>
        candidate.setAttribute("aria-pressed", String(candidate === button))
      );
      await fit();
    });
  });

  exportButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      exportButtons.forEach((candidate) => (candidate.disabled = true));
      try {
        const failures = deck.slides.flatMap((slide, index) =>
          slideContractFailures(slide, elements[index])
        );
        if (failures.length) throw new Error(failures.join("\n"));
        const progress = (message: string) => (status.textContent = message);
        if (button.dataset.export === "pdf") await exportPdf(elements, progress);
        else await exportPng(elements, deck.slides, progress);
      } catch (error) {
        status.textContent = "匯出失敗，請查看瀏覽器主控台";
        console.error(error);
      } finally {
        exportButtons.forEach((candidate) => (candidate.disabled = false));
      }
    });
  });

  if (new URL(window.location.href).searchParams.has("qa")) {
    exportButtons.forEach((button) => (button.disabled = true));
    await runVisualQa(app, preview, deck.slides, elements, status, fit);
    exportButtons.forEach((button) => (button.disabled = false));
  }
}

start().catch((error) => {
  if (app) app.textContent = error instanceof Error ? error.message : String(error);
  throw error;
});
