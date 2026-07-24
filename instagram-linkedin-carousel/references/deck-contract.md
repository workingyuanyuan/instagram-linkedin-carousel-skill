# Deck data contract

Read this file after the copy draft is approved and before writing `deck.json`.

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

Treat every validation error as blocking. Revise the approved copy only when necessary to resolve the error; if the change alters meaning, return to the user for approval again.
