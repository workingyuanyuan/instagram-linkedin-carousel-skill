---
name: instagram-linkedin-carousel
description: "Create or revise Instagram carousels and LinkedIn document posts from long-form text, with copy review and an archival-style PNG/PDF renderer."
---

# Instagram-LinkedIn Carousel

Turn source text into a platform-specific narrative and, when requested, an approved browser preview or exported files. Match the deliverable to the request: an outline, copy revision, preview, or export has its own completion point.

## Input and editorial scope

Use the supplied source text and target platform. Infer goals, audience, and voice from the request where reasonable; ask only for missing information that materially affects the result. For image-only sources, request the relevant text. Use additional context only when the user supplies or designates it for this task.

Preserve the source's claims, qualifications, and dominant language unless translation is requested. Goals guide emphasis, audience guides terminology, and brand voice guides tone. Keep factual claims and diagram labels traceable to the source.

The default editorial style uses compact, substantive copy with one primary idea per slide and a source-supported resolution. Exclude CTAs, engagement bait, hashtags, emoji, and slogan endings. These are content rules; do not append an explanation of the exclusions to the deliverable.

## Choose the relevant guidance

- **Draft or revise copy:** Read the requested platform's section in [platform guidance](references/instagram-linkedin-platforms.md). Consult [narrative frameworks](references/frameworks.md) when choosing or changing the structure.
- **Prepare a slide-by-slide draft for rendering or review:** Read [the deck contract](references/deck-contract.md) for fields, limits, formatting, and approval commands. Use one candidate `deck.json` as the source of truth for review and rendering.
- **Build a preview or export approved copy:** Read [rendering and delivery](references/rendering.md). Read [the visual system](references/visual-system.md) when creating, inspecting, or changing visual output.

## Copy approval and completion

Present the validated slide-by-slide draft directly from `format-draft.mjs`. Obtain explicit approval of that exact copy before creating the renderer working copy, starting its preview server, rendering, or exporting. Record approval with `approve-copy.mjs`; the receipt verifies copy integrity, not user authorization by itself. Reuse an existing approval when it still covers the exact draft. Any change to a sealed field requires review and approval of the revised draft.

Once approved, continue through the requested visual deliverable, raster inspection, and corrections within scope. Layout and surface adjustments that preserve sealed copy do not require another copy approval. If the user requests only an outline or copy edit, deliver that result; use the approval gate when proceeding to rendering.

## Output discipline

Return only the requested final-state content and necessary actions: the draft and its approval request, the verified preview link, or the exported artifact links. Keep constraints, exclusions, and negative instructions internal unless asked. Omit revision history, unchanged or unperformed work, unsolicited alternatives, and cleanup reminders. Use plain, direct language without contrastive framing, canned transitions, invented compound labels, or a concluding summary.
