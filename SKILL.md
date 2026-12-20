---
name: instagram-linkedin-carousel
description: Turns long-form text into Instagram carousels and LinkedIn document (PDF) posts, with slide-by-slide copy, a user approval gate, and a 1080×1350 PNG/PDF renderer. Use when the user wants to outline, draft, revise, preview or export a carousel, a LinkedIn document post, or swipeable slides from an article, post or notes (輪播, 輪播圖, 圖文懶人包).
---

# Instagram-LinkedIn Carousel

Turn source text into a platform-specific slide narrative and, when asked, a verified preview or exported files. Stop at what was requested: an outline, a copy draft, a preview, or files.

## Editorial rules

- Work from the text the user supplies or designates. For image-only sources, ask for the text. Ask only for missing facts that change the result; infer goals and audience from the request. Goals guide emphasis, audience guides terminology, brand voice guides tone.
- Keep the source's claims, qualifications and language unless translation is requested. Every number and diagram label must trace to the source.
- One primary idea per slide, compact substantive copy, and a final slide with a concrete synthesis, boundary or decision rule.
- No CTAs, engagement bait, hashtags, emoji or slogan endings. Do not explain these exclusions in the deliverable.

## Workflow

1. **Copy.** Read [platform and narrative guidance](references/instagram-linkedin-platforms.md) for the requested platform. For an outline or a copy-only request, deliver that and stop; the steps below apply when the work goes on to rendering.
2. **Deck.** Write one candidate `deck.json` following [the deck contract](references/deck-contract.md). It is the single source for review and rendering.
3. **Review.** Run `node <skill-dir>/scripts/format-draft.mjs deck.json`; it validates the deck and prints the draft. Fix any errors, then show the output unchanged and ask for approval.
4. **Seal.** After the user explicitly approves that exact draft, run `node <skill-dir>/scripts/approve-copy.mjs deck.json approval.json`. The receipt proves the copy is unchanged, not that the user approved it; create it only after real approval. Reuse a receipt while it still matches. Any change to approved copy needs a new review.
5. **Render and export.** Follow [rendering and delivery](references/rendering.md): scaffold, run the QA page, inspect the rasters, then hand over the preview or files.

Theme changes and layout fixes that keep the approved copy need no new approval.

## Delivery

Return only the current result: the outline or copy, the draft with its approval request, the verified preview URL, or links to the exported files.
