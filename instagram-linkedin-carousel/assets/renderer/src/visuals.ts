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

function accessibleLabel(slide: Slide) {
  return escapeHtml(`${slide.title} 圖解`);
}

function switchboard(slide: Slide, visual: SlideVisual) {
  const labels = visual.labels.slice(0, 4);
  const gap = labels.length > 1 ? 360 / (labels.length - 1) : 0;

  return `
    <svg class="routing-figure routing-figure--switchboard" viewBox="0 0 760 560"
      role="img" aria-label="${accessibleLabel(slide)}">
      <circle class="figure-rule" cx="355" cy="280" r="220"></circle>
      <circle class="figure-rule figure-rule--dashed" cx="355" cy="280" r="164"></circle>
      <circle class="figure-fill" cx="355" cy="280" r="62"></circle>
      <path class="figure-route" d="M30 280H293M417 280H510"></path>
      <path class="figure-tick" d="M355 24V62M355 498V536M98 280H136"></path>
      ${labels
        .map((label, index) => {
          const y = labels.length === 1 ? 280 : 100 + index * gap;
          return `
            <path class="figure-route" d="M510 280V${y}H700"></path>
            <circle class="figure-node" cx="510" cy="${y}" r="9"></circle>
            <circle class="figure-terminal" cx="700" cy="${y}" r="15"></circle>
            <text class="figure-label" x="680" y="${y - 24}" text-anchor="end">${escapeHtml(label)}</text>
          `;
        })
        .join("")}
      <text class="figure-label figure-label--accent" x="355" y="270" text-anchor="middle">ROUTE</text>
      <text class="figure-label figure-label--accent" x="355" y="304" text-anchor="middle">MATRIX</text>
      <text class="figure-label" x="30" y="258">TEXT / IN</text>
    </svg>
  `;
}

function process(slide: Slide, visual: SlideVisual) {
  const labels = visual.labels.slice(0, 6);
  const gap = labels.length > 1 ? 504 / (labels.length - 1) : 0;

  return `
    <svg class="routing-figure routing-figure--process" viewBox="0 0 760 660"
      role="img" aria-label="${accessibleLabel(slide)}">
      <path class="figure-route" d="M90 78V582"></path>
      ${labels
        .map((label, index) => {
          const y = labels.length === 1 ? 330 : 78 + index * gap;
          return `
            <circle class="figure-terminal" cx="90" cy="${y}" r="13"></circle>
            <line class="figure-rule" x1="114" y1="${y}" x2="650" y2="${y}"></line>
            <text class="figure-index" x="144" y="${y - 14}">${String(index + 1).padStart(2, "0")}</text>
            <text class="figure-label figure-label--large" x="214" y="${y + 10}">${escapeHtml(label)}</text>
          `;
        })
        .join("")}
      ${
        labels.length > 2
          ? '<path class="figure-route figure-route--secondary figure-rule--dashed" d="M90 456H690V204H620"></path><text class="figure-label" x="688" y="438" text-anchor="end">REVIEW LOOP</text>'
          : ""
      }
    </svg>
  `;
}

function rails(slide: Slide, visual: SlideVisual) {
  const labels = visual.labels.slice(0, 4);
  const gap = labels.length > 1 ? 330 / (labels.length - 1) : 0;

  return `
    <svg class="routing-figure routing-figure--rails" viewBox="0 0 760 460"
      role="img" aria-label="${accessibleLabel(slide)}">
      ${labels
        .map((label, index) => {
          const y = labels.length === 1 ? 230 : 70 + index * gap;
          const end = 470 + index * (190 / Math.max(1, labels.length - 1));
          return `
            <text class="figure-label figure-label--accent" x="48" y="${y - 28}">${escapeHtml(label)}</text>
            <path class="figure-rule" d="M48 ${y}H712"></path>
            <path class="figure-route" d="M48 ${y}H${end}"></path>
            <circle class="${index % 2 ? "figure-node" : "figure-terminal"}" cx="${end}" cy="${y}" r="${index % 2 ? 9 : 14}"></circle>
          `;
        })
        .join("")}
    </svg>
  `;
}

export function renderVisual(slide: Slide) {
  const visual =
    slide.visual ??
    ({
      kind: slide.type === "process" ? "process" : "switchboard",
      labels: slide.items?.slice(0, 4) ?? [slide.highlight ?? slide.title]
    } satisfies SlideVisual);

  if (visual.kind === "process") return process(slide, visual);
  if (visual.kind === "rails") return rails(slide, visual);
  return switchboard(slide, visual);
}
