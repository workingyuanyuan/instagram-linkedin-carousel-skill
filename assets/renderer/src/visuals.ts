import type { Slide, SlideVisual } from "./types.ts";

export function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      })[character] ?? character
  );
}

/** Every visible string carries data-copy; the renderer adds no other text. */
export function copy(tag: string, className: string, text: string) {
  return `<${tag} class="${className}" data-copy>${escapeHtml(text)}</${tag}>`;
}

/** Splits a `Name｜Description` item on the full-width bar (U+FF5C). */
export function splitPair(item: string) {
  const divider = item.indexOf("｜");
  if (divider < 0) return { name: item, description: "" };
  return {
    name: item.slice(0, divider).trim(),
    description: item.slice(divider + 1).trim()
  };
}

/** Rails take labels as primary/description pairs: [p1, d1, p2, d2]. */
export function railGroups(labels: string[]) {
  if (labels.length < 3) {
    return labels.map((primary) => ({ primary, description: "" }));
  }
  return [
    { primary: labels[0], description: labels[1] },
    { primary: labels[2], description: labels[3] ?? "" }
  ];
}

// Pure geometry: no text, hidden from assistive technology.
const HUB = `
  <svg class="switchboard-hub" viewBox="0 0 400 400" aria-hidden="true">
    <circle class="hub-rule" cx="200" cy="200" r="170"></circle>
    <circle class="hub-rule hub-rule--dashed" cx="200" cy="200" r="118"></circle>
    <circle class="hub-core" cx="200" cy="200" r="46"></circle>
    <path class="hub-route" d="M246 200H400"></path>
  </svg>
`;

function switchboard(visual: SlideVisual) {
  return `
    <div class="switchboard" data-visual="switchboard">
      ${HUB}
      <ul class="switchboard-terminals">
        ${visual.labels.map((label) => copy("li", "terminal", label)).join("")}
      </ul>
    </div>
  `;
}

function process(slide: Slide, visual: SlideVisual) {
  const items = slide.type === "process" ? slide.items ?? [] : [];
  return `
    <ol class="route" data-visual="process">
      ${visual.labels
        .map(
          (label, index) => `
            <li class="route-step${items[index] ? "" : " route-step--label-only"}">
              ${copy("span", "route-label", label)}
              ${items[index] ? copy("span", "route-item", items[index]) : ""}
            </li>
          `
        )
        .join("")}
    </ol>
  `;
}

function rails(visual: SlideVisual) {
  return `
    <div class="rails" data-visual="rails">
      ${railGroups(visual.labels)
        .map(
          ({ primary, description }) => `
            <div class="rail${description ? "" : " rail--label-only"}">
              ${copy("span", "rail-primary", primary)}
              <span class="rail-line" aria-hidden="true"></span>
              ${description ? copy("span", "rail-description", description) : ""}
            </div>
          `
        )
        .join("")}
    </div>
  `;
}

export function renderVisual(slide: Slide) {
  const visual = slide.visual;
  if (!visual) return "";
  if (visual.kind === "process") return process(slide, visual);
  if (visual.kind === "rails") return rails(visual);
  return switchboard(visual);
}
