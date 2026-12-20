# Deck contract

`deck.json` is the single source for the review draft and the rendered slides. Never write the chat draft separately; print it with `format-draft.mjs`.

## Top level

```json
{
  "platform": "instagram",
  "sourceText": "The complete original text, including any literal URLs",
  "caption": "Companion caption or post",
  "surface": "dark",
  "slides": []
}
```

- `platform`: `instagram` (4–10 slides, caption ≤ 2,200 characters) or `linkedin` (4–14 slides, post ≤ 3,000 characters).
- `surface`: `dark` (the default when omitted) or `light` (paper). Older decks may say `paper` for `light` and carry a `grain` field; both are accepted, and grain is ignored because its strength is fixed.

## Slides

```json
{
  "id": "03",
  "type": "process",
  "eyebrow": "WORKFLOW / ROUTING",
  "title": "把分工寫成系統",
  "highlight": "分工",
  "body": "Optional supporting sentence.",
  "items": ["Assess the task", "Dispatch it", "Verify the output"],
  "visual": { "kind": "process", "labels": ["ASSESS", "DISPATCH", "VERIFY"] }
}
```

`highlight` must be an exact substring of `title`; it is set in the orange accent colour. Visible copy is plain text: no image paths, screenshots, URLs or HTML.

Every field a slide accepts is shown, unknown fields are rejected, and the renderer adds no text of its own (no page numbers, indices or captions). Each type has a closed shape:

| Type | Lower field | Rules |
|---|---|---|
| `cover` | `switchboard` visual, 1–4 labels | No `items`. |
| `editorial` | Either a visual of any kind, or 1–6 `items` as a ledger | Never both. An item `Name｜Explanation` (full-width `｜`, U+FF5C; both sides non-empty) shows the name as the primary line and the explanation below it. |
| `list` | 2–6 `items` | No `visual`. |
| `process` | `process` visual with exactly one label per item, 2–6 items | Each step shows its label above its item. |
| `conclusion` | `rails` visual, 2–4 labels; `body` appears below the rails | No `items`. With 3–4 labels the order is primary 1, explanation 1, primary 2, explanation 2. |

Visual kinds: `switchboard` (a hub routed to 1–4 labelled terminals), `process` (a routed sequence of 2–6 steps), `rails` (2–4 labels on equal-length rails; length never encodes a quantity).

## Limits

The validator counts CJK and full-width characters as two units and other characters as one.

| Field | Limit |
|---|---|
| `title` | 72 units (36 CJK) |
| `body` | 180 units (90 CJK) |
| each item | 64 units (32 CJK) |
| each visual label | 48 units (24 CJK) |
| `eyebrow` | 48 units (24 CJK); short and structural |

Fields can each be within limits yet overflow together. The validator estimates every slide's height at the smallest type the renderer allows and rejects slides that would not fit; split or shorten them before review.

## What validation cannot check

`validate-deck.mjs` checks fields, page-type shapes, slide fit, CTA/hashtag/emoji patterns, and that every number in visible copy occurs in `sourceText`. It cannot judge what a claim means or whether a number is used in the right context: review factual fidelity against the source yourself.

`create-carousel.mjs` refuses decks whose platform, caption, slide ids, types, eyebrows, titles, highlights, bodies, items or visual labels differ from the approval receipt. `surface` is not sealed.
