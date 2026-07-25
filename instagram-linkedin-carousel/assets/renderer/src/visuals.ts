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
  const gap = labels.length > 1 ? 312 / (labels.length - 1) : 0;

  return `
    <svg class="routing-figure routing-figure--switchboard" viewBox="0 0 460 480"
      role="img" aria-label="${accessibleLabel(slide)}">
      <circle class="figure-rule" cx="230" cy="240" r="180"></circle>
      <circle class="figure-rule figure-rule--dashed" cx="230" cy="240" r="134"></circle>
      <circle class="figure-fill" cx="230" cy="240" r="50"></circle>
      <path class="figure-route" d="M20 240H180M280 240H338"></path>
      <path class="figure-tick" d="M230 40V72M230 408V440M30 240H68M392 240H430"></path>
      ${labels
        .map((label, index) => {
          const y = labels.length === 1 ? 240 : 84 + index * gap;
          const routeClass =
            index === labels.length - 1 && labels.length > 1
              ? "figure-route figure-route--secondary"
              : "figure-route";
          return `
            <path class="${routeClass}" d="M338 240V${y}H432"></path>
            <circle class="figure-node" cx="338" cy="${y}" r="8"></circle>
            <circle class="figure-terminal" cx="432" cy="${y}" r="13"></circle>
            <text class="figure-label" x="420" y="${y - 22}" text-anchor="end">${escapeHtml(label)}</text>
          `;
        })
        .join("")}
      <text class="figure-label figure-label--accent" x="230" y="227" text-anchor="middle">ROUTE</text>
      <text class="figure-label figure-label--accent" x="230" y="258" text-anchor="middle">MATRIX</text>
      <text class="figure-label" x="20" y="220">TASK / IN</text>
    </svg>
  `;
}

function process(slide: Slide, visual: SlideVisual) {
  const labels = visual.labels.slice(0, 6);
  const items = (slide.items ?? []).slice(0, labels.length);
  const gap = labels.length > 1 ? 376 / (labels.length - 1) : 0;
  const loopTop = labels.length <= 3 ? 72 : 72 + gap;
  const loopBottom =
    labels.length <= 3 ? 448 : 72 + gap * (labels.length - 2);

  return `
    <svg class="routing-figure routing-figure--process" viewBox="0 0 760 520"
      role="img" aria-label="${accessibleLabel(slide)}">
      <path class="figure-rule" d="M90 72V448"></path>
      <path class="figure-route" d="M90 72V448"></path>
      ${labels
        .map((label, index) => {
          const y = labels.length === 1 ? 260 : 72 + index * gap;
          const item = items[index] ?? "";
          return `
            <g data-rendered-item="true" data-source-text="${escapeHtml(item)}">
              <circle class="figure-terminal" cx="90" cy="${y}" r="13"></circle>
              <line class="figure-rule" x1="114" y1="${y}" x2="620" y2="${y}"></line>
              <text class="figure-index" x="144" y="${y - 14}">${String(index + 1).padStart(2, "0")}</text>
              <text class="figure-label figure-label--large process-label" x="206" y="${y - 5}">${escapeHtml(label)}</text>
              <text class="process-description" x="206" y="${y + 24}">${escapeHtml(item)}</text>
            </g>
          `;
        })
        .join("")}
      ${
        labels.length > 2
          ? `<path class="figure-route figure-route--secondary figure-rule--dashed" d="M90 ${loopBottom}H670V${loopTop}H610"></path><text class="figure-label" x="670" y="${loopBottom - 18}" text-anchor="end">FALLBACK LOOP</text>`
          : ""
      }
    </svg>
  `;
}

function rails(slide: Slide, visual: SlideVisual) {
  const labels = visual.labels.slice(0, 4);
  const groups =
    labels.length >= 3
      ? [
          { primary: labels[0], description: labels[1] },
          {
            primary: labels[2],
            description: labels.length === 4 ? labels[3] : ""
          }
        ]
      : labels.map((primary) => ({ primary, description: "" }));

  return `
    <svg class="routing-figure routing-figure--rails" viewBox="0 0 760 330"
      role="img" aria-label="${accessibleLabel(slide)}">
      ${groups
        .map((group, index) => {
          const y = index === 0 ? 90 : 250;
          const end = index === 0 ? 510 : 690;
          return `
            <text class="figure-index allocation-primary" x="48" y="${y - 32}">${escapeHtml(group.primary)}</text>
            <path class="figure-rule" d="M48 ${y}H712"></path>
            <path class="figure-route" d="M48 ${y}H${end}"></path>
            <circle class="${index % 2 ? "figure-node" : "figure-terminal"}" cx="${end}" cy="${y}" r="${index % 2 ? 9 : 14}"></circle>
            ${
              group.description
                ? `<text class="figure-label figure-label--large allocation-description" x="48" y="${y + 50}">${escapeHtml(group.description)}</text>`
                : ""
            }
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
