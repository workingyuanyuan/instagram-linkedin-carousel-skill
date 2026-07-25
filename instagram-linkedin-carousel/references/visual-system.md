# Mandatory visual system

Read this file before creating or modifying the renderer. These rules are non-negotiable. The visual language is inspired by an archival, cinematic, printed publication; do not use official game assets, logos, character art, or branded interface copies.

## Invariants

- Treat `assets/renderer/src/visual-foundation.css` and `visual-layouts.css` as the canonical visual primitives. The prototype imports these files; never reimplement their atmosphere or page layouts in a separate stylesheet.
- Keep a persistent dark outer frame on every slide.
- Allow only `dark` and `paper` content surfaces.
- Treat Paper as a light content field embedded inside the dark frame, never as the global background.
- Keep high-density fine grain visible on every slide. Do not offer an off state.
- Allow grain opacity only at `0.08`, `0.10`, or `0.12` with a roughly 180–220px repeating monochrome noise tile.
- Reduce texture only under local text masks; never weaken it globally for readability.
- Use warm serif typography for titles, reading text, and diagram labels. Use monospace or restrained sans-serif only for chrome, numeric indices, and technical metadata.
- Use large editorial scale contrast, wide-tracked English metadata, thin rules, page numbers, and asymmetric but stable composition.
- Put copy primarily in the upper region and drawn structure in the lower region. Choose the ratio per page from content density; do not force a universal 50/50 split.
- Use CSS, SVG, Canvas, and JS primitives only. Do not render images or screenshots.
- Avoid rounded pills, neon, glass, plastic highlights, 3D icons, large blurred shadows, generic floating cards, and high-saturation gradients.

## Tokens

```css
:root {
  --accent-primary: #a95d35;
  --accent-secondary: #b55829;
  --accent-hover: #db6f39;
  --accent-pressed: #7c4120;

  --frame: #171814;
  --deep: #10110f;
  --surface-dark: #29241e;
  --surface-dark-secondary: #40362c;

  --paper: #e8dfcf;
  --paper-light: #f0e8da;
  --paper-letter: #d8c8aa;

  --text-on-dark: #eee4d5;
  --text-muted-on-dark: #bba893;
  --text-on-light: #29241e;
  --text-muted-on-light: #6f6559;

  --border-on-dark: rgb(238 228 213 / 32%);
  --border-on-light: rgb(124 65 32 / 28%);
}
```

Do not add user-selectable accent colors. Static highlighted text uses `#a95d35`; `#db6f39` is reserved for hover/focus and should occupy less than 2% of the frame.

## Surface rules

### Dark

- Field: `#10110f`
- Secondary surface: `#29241e`
- Text: `#eee4d5`
- Muted text: `#bba893`
- Rules: `rgb(238 228 213 / 32%)`

### Paper

- Persistent frame: `#171814`
- Field: `#e8dfcf`
- Secondary paper: `#d8c8aa`
- Text: `#29241e`
- Muted text: `#6f6559`
- Rules: `rgb(124 65 32 / 28%)`

## Five page types

- **Cover:** dominant title and source-supported deck above; large switchboard, matrix, or route drawing below. Increase the lower visual share when the copy is compact; reduce it only when copy density requires more room.
- **Editorial:** claim or question above; ledger, comparison, or structured evidence below. When an item has `Name｜Description`, render the technical name as the primary label and the explanation as smaller muted reading text.
- **List:** title and framing sentence above; indexed ruled list below.
- **Process:** title above; vertically or horizontally routed SVG steps below. Keep the thin route drawing dominant; pair each technical label with its visible approved item as a restrained secondary annotation instead of replacing the drawing with cards or large rows.
- **Conclusion:** concrete thesis above; rails or synthesis diagram followed by a compact paper note below. Treat rail labels as primary/description pairs: technical allocation labels use orange monospace, while their explanations use light serif text.

## Dynamic composition

- Derive layout from content density, item length, and item count; never shrink solely because a list contains five items.
- Give short copy a larger visual share and larger item text. Reduce visual scale or typography only when measured copy density would otherwise wrap or overflow.
- Preserve the page-type hierarchy while scaling. Dynamic sizing must not turn diagrams, primary labels, and explanations into one uniform visual level.
- Verify the decision in both Dark and Paper raster output; CSS values alone are not evidence that the visual share is correct.

The footer may contain a collection label but must not display `1080 × 1350`.

## Accessibility

- Maintain WCAG AA contrast for reading text.
- Give every explanatory SVG `role="img"` and an accessible name.
- Pair state colors with text or structure.
- Keep visible focus outlines using `#db6f39`.
- Respect `prefers-reduced-motion`.
- Preserve structural borders in high-contrast mode.

## Required visual regression

Use the renderer's `?qa=1` mode after every visual change. It must validate the live DOM and the actual 1080×1350 raster for Dark and Paper, with the fixture containing `cover`, `editorial`, `list`, `process`, and `conclusion`. Missing pseudo-element backgrounds, grid fade masks, local copy masks, grain, surface separation, or raster detail are blocking failures.
