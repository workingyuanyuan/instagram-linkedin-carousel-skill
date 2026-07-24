import type { Slide } from "./types.ts";
import { layoutMetadata } from "./layout.ts";
import { escapeHtml, renderVisual } from "./visuals.ts";

function highlightedTitle(slide: Slide) {
  const title = slide.title;
  const highlight = slide.highlight?.trim();
  if (!highlight || !title.includes(highlight)) return escapeHtml(title);

  const start = title.indexOf(highlight);
  const before = title.slice(0, start);
  const after = title.slice(start + highlight.length);
  return `${escapeHtml(before)}<mark>${escapeHtml(highlight)}</mark>${escapeHtml(after)}`;
}

function chrome(slide: Slide, total: number) {
  return `
    <header class="slide-chrome slide-chrome--top">
      <span>${escapeHtml(slide.eyebrow)}</span>
      <span>${escapeHtml(slide.id)} / ${String(total).padStart(2, "0")}</span>
    </header>
    <footer class="slide-chrome slide-chrome--bottom">
      <span>ARCHIVAL CAROUSEL / APPROVED COPY</span>
    </footer>
    <div class="route-spine" aria-hidden="true"><i></i><i></i><i></i></div>
  `;
}

function sectionLabel(slide: Slide) {
  return `<p class="section-label">${escapeHtml(slide.eyebrow)}</p>`;
}

function body(slide: Slide, className = "slide-body") {
  return slide.body
    ? `<p class="${className}">${escapeHtml(slide.body)}</p>`
    : "";
}

function editorialItems(slide: Slide) {
  return `
    <ol class="metric-ledger">
      ${(slide.items ?? [])
        .map(
          (item, index) => `
            <li>
              <span class="metric-number">${String(index + 1).padStart(2, "0")}</span>
              <strong>${escapeHtml(item)}</strong>
              <span class="metric-scale" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            </li>
          `
        )
        .join("")}
    </ol>
  `;
}

function editorialVisual(slide: Slide) {
  if (slide.visual) return renderVisual(slide);
  return editorialItems(slide);
}

function listItems(slide: Slide) {
  return `
    <ol class="scope-list">
      ${(slide.items ?? [])
        .map(
          (item, index) => `
            <li>
              <span>${String(index + 1).padStart(2, "0")}</span>
              <strong>${escapeHtml(item)}</strong>
            </li>
          `
        )
        .join("")}
    </ol>
  `;
}

function processItems(slide: Slide) {
  const items = slide.items ?? [];
  const labels = slide.visual?.labels ?? [];
  if (!items.length) return renderVisual(slide);

  return `
    <ol class="process-list">
      ${items
        .map(
          (item, index) => `
            <li>
              <span class="process-number">${String(index + 1).padStart(2, "0")}</span>
              <div>
                <span class="process-label">${escapeHtml(labels[index] ?? `STEP ${index + 1}`)}</span>
                <strong>${escapeHtml(item)}</strong>
              </div>
            </li>
          `
        )
        .join("")}
    </ol>
  `;
}

function cover(slide: Slide) {
  return `
    <div class="cover-copy" data-zone="copy">
      ${sectionLabel(slide)}
      <h2 id="slide-title-${escapeHtml(slide.id)}">${highlightedTitle(slide)}</h2>
      ${body(slide, "slide-deck")}
    </div>
    <div class="cover-visual" data-zone="visual">${renderVisual(slide)}</div>
  `;
}

function editorial(slide: Slide) {
  return `
    <div class="editorial-copy" data-zone="copy">
      ${sectionLabel(slide)}
      <h2 id="slide-title-${escapeHtml(slide.id)}">${highlightedTitle(slide)}</h2>
      ${body(slide)}
    </div>
    <div class="editorial-visual" data-zone="visual">${editorialVisual(slide)}</div>
  `;
}

function process(slide: Slide) {
  return `
    <div class="process-copy" data-zone="copy">
      ${sectionLabel(slide)}
      <h2 id="slide-title-${escapeHtml(slide.id)}">${highlightedTitle(slide)}</h2>
      ${body(slide)}
    </div>
    <div class="process-visual" data-zone="visual">${processItems(slide)}</div>
  `;
}

function list(slide: Slide) {
  return `
    <div class="list-copy" data-zone="copy">
      ${sectionLabel(slide)}
      <h2 id="slide-title-${escapeHtml(slide.id)}">${highlightedTitle(slide)}</h2>
      ${body(slide, "margin-note")}
    </div>
    <div class="list-visual" data-zone="visual">${listItems(slide)}</div>
  `;
}

function conclusion(slide: Slide) {
  return `
    <div class="conclusion-copy" data-zone="copy">
      ${sectionLabel(slide)}
      <h2 id="slide-title-${escapeHtml(slide.id)}">${highlightedTitle(slide)}</h2>
    </div>
    <div class="conclusion-visual" data-zone="visual">
      ${renderVisual(slide)}
      ${body(slide, "conclusion-note")}
    </div>
  `;
}

export function renderSlide(slide: Slide, total: number) {
  const layout = layoutMetadata(slide);
  const content = {
    cover,
    editorial,
    list,
    process,
    conclusion
  }[slide.type](slide);

  return `
    <article class="slide slide--${slide.type}" data-type="${slide.type}"
      data-density="${layout.density}" data-item-count="${layout.itemCount}"
      data-item-density="${layout.itemDensity}" style="--item-count: ${Math.max(1, layout.itemCount)}"
      aria-labelledby="slide-title-${escapeHtml(slide.id)}">
      ${chrome(slide, total)}
      <div class="slide-grain" aria-hidden="true"></div>
      <section class="slide-content">${content}</section>
    </article>
  `;
}
