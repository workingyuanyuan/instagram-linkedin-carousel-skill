import type { Slide } from "./types.ts";
import { copy, escapeHtml, railGroups, renderVisual, splitPair } from "./visuals.ts";

function title(slide: Slide) {
  const text = slide.title;
  const highlight = slide.highlight?.trim();
  const start = highlight ? text.indexOf(highlight) : -1;
  const inner =
    start < 0 || !highlight
      ? escapeHtml(text)
      : `${escapeHtml(text.slice(0, start))}<strong>${escapeHtml(highlight)}</strong>${escapeHtml(
          text.slice(start + highlight.length)
        )}`;
  return `<h2 class="title" id="slide-title-${escapeHtml(slide.id)}" data-copy>${inner}</h2>`;
}

function ledger(slide: Slide) {
  return `
    <ul class="ledger" data-visual="ledger">
      ${(slide.items ?? [])
        .map((item) => {
          const { name, description } = splitPair(item);
          return `
            <li class="ledger-row${description ? "" : " ledger-row--single"}">
              ${copy("span", "ledger-name", name)}
              ${description ? copy("span", "ledger-description", description) : ""}
            </li>
          `;
        })
        .join("")}
    </ul>
  `;
}

function list(slide: Slide) {
  return `
    <ul class="marker-list" data-visual="list">
      ${(slide.items ?? [])
        .map((item) => `<li class="marker-item">${copy("span", "marker-text", item)}</li>`)
        .join("")}
    </ul>
  `;
}

function lowerField(slide: Slide) {
  if (slide.type === "list") return list(slide);
  if (slide.type === "editorial" && !slide.visual) return ledger(slide);
  return renderVisual(slide);
}

export function renderSlide(slide: Slide) {
  const body = slide.body ? copy("p", "body", slide.body) : "";
  const bodyInCopy = slide.type !== "conclusion";

  return `
    <article class="slide slide--${slide.type}" data-type="${slide.type}"
      aria-labelledby="slide-title-${escapeHtml(slide.id)}">
      <div class="slide-grain" aria-hidden="true"></div>
      <div class="slide-content">
        <header class="slide-copy" data-zone="copy">
          ${copy("p", "eyebrow", slide.eyebrow)}
          ${title(slide)}
          ${bodyInCopy ? body : ""}
        </header>
        <div class="slide-visual" data-zone="visual">${lowerField(slide)}</div>
        ${bodyInCopy ? "" : `<footer class="slide-note">${body}</footer>`}
      </div>
    </article>
  `;
}

/** The approved strings a slide must show, in reading order, and nothing else. */
export function expectedCopy(slide: Slide) {
  const strings = [slide.eyebrow, slide.title];
  const body = slide.body ? [slide.body] : [];
  if (slide.type !== "conclusion") strings.push(...body);

  if (slide.type === "list") {
    strings.push(...(slide.items ?? []));
  } else if (slide.type === "editorial" && !slide.visual) {
    for (const item of slide.items ?? []) {
      const { name, description } = splitPair(item);
      strings.push(name, ...(description ? [description] : []));
    }
  } else if (slide.visual?.kind === "process") {
    const items = slide.type === "process" ? slide.items ?? [] : [];
    slide.visual.labels.forEach((label, index) => {
      strings.push(label, ...(items[index] ? [items[index]] : []));
    });
  } else if (slide.visual?.kind === "rails") {
    for (const { primary, description } of railGroups(slide.visual.labels)) {
      strings.push(primary, ...(description ? [description] : []));
    }
  } else if (slide.visual) {
    strings.push(...slide.visual.labels);
  }

  if (slide.type === "conclusion") strings.push(...body);
  return strings;
}
