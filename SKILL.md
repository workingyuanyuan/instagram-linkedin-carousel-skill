---
name: instagram-linkedin-carousel
description: "Transform pure-text long-form writing directly into platform-specific Instagram carousels or LinkedIn document posts, then render approved copy with a fixed archival Reverse: 1999-inspired visual system. Use when a user asks to repurpose an article, essay, thread, transcript, or long post into concise 4:5 carousel pages, including carousel planning, slide-by-slide copy review, code-drawn diagrams, preview, PNG export, and PDF export."
---

# Instagram-LinkedIn Carousel

Transform source text into distinct Instagram or LinkedIn carousel narratives, require explicit copy approval, then create a lightweight browser preview with both PNG and PDF export.

## Collect the input

Require:

- the complete raw long-form text;
- `platform`: Instagram or LinkedIn;
- `Goals`;
- `Audience`.

Accept `Brand Voice` as optional. Accept optional visual choices:

- `surface`: Dark or Paper; default to Dark;
- `grain`: Subtle, Standard, or Heavy; default to Standard.

Treat Goals as selection and prioritization context, not permission to insert conversion language. Use Audience to choose terminology, assumed knowledge, and density. Use Brand Voice to shape tone without changing facts.

Accept pure text only. If the user supplies an image, screenshot, or photo as content input, explain that this Skill does not process images and ask for the relevant text instead. Ignore product-marketing context files and external background documents.

## Follow the gated workflow

### 1. Select platform strategy and framework

Read [references/instagram-linkedin-platforms.md](references/instagram-linkedin-platforms.md) after the platform is known. Read [references/frameworks.md](references/frameworks.md) before drafting slides.

Select the framework that matches the source shape. Respect an explicit framework override unless the source cannot support it without invention; explain the conflict and choose a source-faithful alternative.

### 2. Transform the copy

Create a platform-specific companion caption/post and a slide sequence using only:

- `cover`
- `editorial`
- `list`
- `process`
- `conclusion`

Keep one primary idea per slide. Apply the **Prototype Compact Copy Contract** in [references/instagram-linkedin-platforms.md](references/instagram-linkedin-platforms.md): extract the conflict and resolution, turn each slide title into one claim or contrast, keep the body to one mechanism sentence, and reduce items to concrete visual nouns or verbs. Preserve the author’s claims and meaning. Never invent a fact, number, quote, result, experience, proof artifact, causal claim, or screenshot.

Write in the source text’s dominant language unless the user explicitly requests another language. Default to 12–24 CJK characters for a title, 35–70 for an optional body, 6–18 per item, and 2–4 items. These are target ranges, not padding targets; omit body or items when they add no mechanism. Never exceed the hard renderer limits in [references/deck-contract.md](references/deck-contract.md), and never shrink type to rescue an over-dense draft.

Do not generate:

- CTA or engagement bait;
- follow, comment, share, save, subscribe, profile, or newsletter directions;
- hashtags or emoji;
- a CTA slide;
- clickbait or slogan-like endings.

Close with a concrete synthesis, implication, boundary, decision rule, or source-supported result.

### 3. Stop for copy approval

Write the candidate `deck.json` before presenting the draft. This is a copy artifact only, not permission to scaffold or render. Validate it, then generate the review text directly from that exact file:

```powershell
node "<skill-dir>\scripts\validate-deck.mjs" "<deck.json>"
node "<skill-dir>\scripts\format-draft.mjs" "<deck.json>"
```

State the selected framework before the generated block, then paste the formatter output unchanged. Never manually transcribe, summarize, polish, or regenerate slide copy between `deck.json` and the review message. The generated block contains the target platform, companion caption/post, and every slide number, type, title, body, list/process item, highlight, and planned diagram. Add a factual-integrity note after it identifying any source claims or numbers retained.

Offer the user a choice to suggest revisions or directly edit the copy. Continue revising until the user explicitly approves.

After explicit approval, seal the exact reviewed fields:

```powershell
node "<skill-dir>\scripts\approve-copy.mjs" "<deck.json>" "<approval.json>"
```

The receipt is invalidated by any later change to the caption, slide types, titles, bodies, items, highlights, or visual labels. Never regenerate the receipt unless the user has reviewed and explicitly approved a newly formatted draft.

**Hard stop:** Do not create the renderer working copy, start a dev server, open a browser preview, render slides, or export files before explicit approval and a matching approval receipt. If approved copy later requires any visible edit, return to this gate.

### 4. Build the approved deck

Read [references/deck-contract.md](references/deck-contract.md) before writing the candidate `deck.json`. Read [references/visual-system.md](references/visual-system.md) before creating or modifying visual output.

Use the same sealed `deck.json`; do not create a second deck or rewrite its copy. It already contains the complete original text in `sourceText` and the approved platform copy. Use CSS/SVG/Canvas/JS drawings derived from the copy for processes, comparisons, systems, and results. Never request or synthesize screenshots.

Encode visual hierarchy in the approved deck:

- use `Name｜Explanation` for Editorial ledger items when the source contains that relationship;
- keep Process `visual.labels` technical and concise, with the corresponding approved `items` as visible secondary annotations;
- order four Conclusion rail labels as primary one, description one, primary two, description two.

Let the renderer derive visual share and item size from copy density. Never shrink a five-item List merely because it has five items, and never replace Process route geometry with bulky rows to make descriptions visible.

Validate before scaffolding:

```powershell
node "<skill-dir>\scripts\validate-deck.mjs" "<deck.json>"
```

Treat every validation error as blocking.

Create an isolated working copy:

```powershell
node "<skill-dir>\scripts\create-carousel.mjs" --deck "<deck.json>" --approval "<approval.json>" --output "<working-directory>"
```

Require Node.js 20+, npm, and a Chromium-compatible browser on Windows, macOS, or Linux. Install dependencies inside the working copy and start Vite on an available localhost port. Keep the source Skill clean; never inject user copy into `assets/renderer`.

### 5. Verify the actual raster output

Before giving the user the preview URL, open the preview with `?qa=1`. The built-in visual regression must exercise Dark and Paper across all five page types, validate the live DOM visual layers, and capture every slide through the final PNG/PDF raster path. Wait until the page reports `QA raster ready · <pages> pages × 2 surfaces`, then inspect every image inside `.qa-raster-preview`.

Treat any missing background field, grid, fade mask, local copy mask, SVG stroke or fill, wrong color token, fallback font, clipped or overflowing copy, unreadable grain, incorrect surface, raster-detail failure, or console error as blocking. Fix the renderer or deck and repeat QA; neither a correct live DOM preview nor a raster-only spot check is sufficient by itself.

Keep the working copy and any QA artifacts available for likely revisions. Do not treat QA downloads as the user's formal deliverables.

### 6. Hand off preview and user export

Keep the preview toolbar limited to:

- Dark or Paper;
- Subtle, Standard, or Heavy grain;
- an `Export PNG` action;
- an `Export PDF` action.

Always show both export formats, regardless of the narrative platform selected:

- PNG exports every page as a separate 1080×1350 file;
- PDF exports the same pages as one image-based multi-page document.

The selected platform controls copy strategy, pacing, and page count only; it does not hide an export format. Use the same visual system for both platforms. Do not display `1080 × 1350` in slide chrome.

After export, report the artifact paths and stop the temporary dev server when it is no longer needed.

After QA passes, give the user the preview URL without the `qa` query. Let the user trigger either export action in the browser. Do not trigger that formal export or copy its downloads on the user's behalf.

Keep the preview and QA working files available while revisions remain possible. In the final response, remind the user that, if no changes are needed, they can instruct the agent to stop the server and delete the working copy, QA images, and related temporary files.

## Preserve non-negotiable visual rules

- Keep the outer frame dark in both modes.
- Treat Paper as an embedded content field.
- Keep grain visible at exactly `0.08`, `0.10`, or `0.12`; never offer Off.
- Keep all accents within the fixed orange-brown tokens.
- Use serif-led editorial typography and monospace structural labels.
- Put copy mainly above and code-drawn structure below, with page-specific proportions determined by content.
- Keep all diagrams accessible and all controls keyboard operable.

Use [references/visual-system.md](references/visual-system.md) as the authoritative condensed visual guide.
