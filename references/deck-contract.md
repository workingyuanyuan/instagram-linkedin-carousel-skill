# Deck data contract

Read this file before writing the candidate `deck.json`. The candidate deck is the single source of truth for both user review and rendering.

## Approval integrity

Never compose the chat review separately from the deck. Validate the candidate, then generate the complete user-facing draft from it:

```powershell
node "<skill-dir>\scripts\validate-deck.mjs" "<deck.json>"
node "<skill-dir>\scripts\format-draft.mjs" "<deck.json>"
```

Paste that output unchanged and request approval when the next step is rendering. After the user explicitly approves it, seal the exact visible copy:

```powershell
node "<skill-dir>\scripts\approve-copy.mjs" "<deck.json>" "<approval.json>"
```

`create-carousel.mjs` requires this receipt and rejects any drift in the platform, caption, slide ID, type, eyebrow, title, body, items, highlight, visual kind, or visual labels. Changes to these fields require renewed user review and a new receipt. Surface and grain changes preserve the receipt. The receipt records a digest of copy; create it only when the conversation establishes approval of that exact draft.

## Required top-level fields

```json
{
  "platform": "instagram",
  "sourceText": "Original user-supplied long-form text",
  "caption": "Platform-specific companion text",
  "surface": "dark",
  "grain": "standard",
  "slides": []
}
```

- `platform`: `instagram` or `linkedin`
- `sourceText`: the complete original text, used for numeric-integrity validation
- `caption`: approved companion caption/post; no CTA, hashtags, emoji, or slogan ending
- `surface`: `dark` or `paper`
- `grain`: `subtle`, `standard`, or `heavy`
- `slides`: 4–10 for Instagram; 4–14 for LinkedIn

## Slide fields

```json
{
  "id": "01",
  "type": "process",
  "eyebrow": "OPERATION / ROUTING",
  "title": "把分工寫成系統",
  "highlight": "分工",
  "body": "Optional supporting paragraph.",
  "items": ["Step one", "Step two", "Step three"],
  "visual": {
    "kind": "process",
    "labels": ["ASSESS", "DISPATCH", "VERIFY"]
  }
}
```

Allowed `type` values:

- `cover`
- `editorial`
- `list`
- `process`
- `conclusion`

Allowed `visual.kind` values:

- `switchboard`: a central route matrix with one to four terminal labels
- `process`: a routed sequence with two to six labels
- `rails`: two to four labeled horizontal decision or synthesis rails

The page-type contract is closed: no field may be accepted and then omitted from the rendered raster.

- `cover`: use a `switchboard` visual; do not provide `items`.
- `editorial`: provide either `visual` for a drawn diagram or non-empty `items` for a structured ledger, never both. Use `Technical name｜Explanation` when the source supports a paired metric hierarchy; the renderer splits on the full-width `｜` (U+FF5C).
- `list`: provide 2–6 visible `items`; do not provide `visual`.
- `process`: provide 2–6 visible `items`, `visual.kind: "process"`, and exactly one concise visual label per item. The renderer displays both the label and approved item text.
- `conclusion`: use a `rails` synthesis visual; do not provide `items`. For a two-rail primary/explanation hierarchy, provide four labels in this order: primary one, description one, primary two, description two.

## Content limits

- Keep `eyebrow` short, structural, and uppercase when Latin.
- Keep titles readable in two to four lines at 1080px width.
- Title hard limit: 36 CJK-equivalent characters.
- Body hard limit: 90 CJK-equivalent characters.
- Keep eyebrows at 32 CJK-equivalent characters or fewer.
- Keep `items` to six or fewer.
- Item hard limit: 32 CJK-equivalent characters.
- Keep each process or visual label concise enough to read inside a diagram.
- Keep every visual label at 24 CJK-equivalent characters or fewer.
- Make `highlight` an exact substring of `title`.
- Keep captions within 2,200 characters for Instagram and 3,000 for LinkedIn.
- Visible copy uses plain text without image paths, screenshots, attachments, photos, URLs, or HTML. Preserve the complete original input in `sourceText`, including any literal source URLs.
- Do not include a CTA slide type.

The validator counts CJK and full-width glyphs as two display units and Latin glyphs as one. The hard limits above therefore equal 72 title units, 180 body units, 64 item units, 64 eyebrow units, and 48 visual-label units.

## Validation limits

Resolve validation errors before presenting the draft or scaffolding. The validator checks field constraints and whether numeric tokens occur in `sourceText`; it cannot verify the meaning of a claim or the relationship between a number and its context. Review factual fidelity against the source even when validation passes.
