# Deck data contract

Read this file before writing the candidate `deck.json`. The candidate deck is the single source of truth for both user review and rendering.

## Approval integrity

Never compose the chat review separately from the deck. Validate the candidate, then generate the complete user-facing draft from it:

```powershell
node "<skill-dir>\scripts\validate-deck.mjs" "<deck.json>"
node "<skill-dir>\scripts\format-draft.mjs" "<deck.json>"
```

Paste that output unchanged. After the user explicitly approves it, seal the exact visible copy:

```powershell
node "<skill-dir>\scripts\approve-copy.mjs" "<deck.json>" "<approval.json>"
```

`create-carousel.mjs` requires this receipt and rejects any drift in the platform, caption, slide type, eyebrow, title, body, items, highlight, visual kind, or visual labels. A changed draft requires renewed user review and a new receipt.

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

- `switchboard`: a central route matrix with up to four terminal labels
- `process`: a routed sequence with two to six labels
- `rails`: two to four labeled horizontal decision or synthesis rails

Editorial slides must provide either `visual` for a drawn diagram or non-empty `items` for a structured ledger. List slides use non-empty `items` as their lower visual field.

`process` slides require 2–6 visible `items`, `visual.kind: "process"`, and exactly one concise visual label per item. The renderer displays both the label and the approved item text.

## Content limits

- Keep `eyebrow` short, structural, and uppercase when Latin.
- Keep titles readable in two to four lines at 1080px width.
- Keep titles at 60 characters or fewer and eyebrows at 48 characters or fewer.
- Keep body text at 180 characters or fewer.
- Keep `items` to six or fewer.
- Keep every item at 80 characters or fewer.
- Keep each process or visual label concise enough to read inside a diagram.
- Keep every visual label at 32 characters or fewer.
- Make `highlight` an exact substring of `title`.
- Keep captions within 2,200 characters for Instagram and 3,000 for LinkedIn.
- Do not include image paths, screenshots, attachments, photos, URLs, or HTML.
- Do not include a CTA slide type.

## Validation

Run before scaffolding a preview:

```powershell
node "<skill-dir>\scripts\validate-deck.mjs" "<path-to-deck.json>"
```

Treat every validation error as blocking. Any visible copy edit invalidates the prior approval; regenerate the formatted draft and return to the user for approval again.
