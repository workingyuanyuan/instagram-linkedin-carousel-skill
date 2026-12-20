# Instagram-LinkedIn Carousel

An agent skill that turns long-form text into approved Instagram carousels and LinkedIn document posts.

## What it does

- Adapts the narrative for Instagram or LinkedIn while keeping one visual system.
- Requires copy review and explicit approval before rendering; scaffolding a preview refuses copy that changed after approval.
- Draws five page types in HTML and CSS: Cover, Editorial, Process, List and Conclusion.
- Follows the Kage design language: black base with warm light leaking in from the edges, film grain over every frame, serif titles and body, one orange-brown accent for highlights and lines, reading text no smaller than 40px (labels 32px) at 1080px, and no text on a slide that is not in the approved copy.
- Checks every export in the browser: copy inventory, overflow, type size and contrast against the real background in both themes, plus Kage's background measurements (leak composition, grain strength, dark reading column) on dark slides and grain and even lighting on paper.
- Exports PNG (one 1080 × 1350 file per slide) and PDF.

## Showcase

Every image below is a real 1080 × 1350 export, rendered from the test decks in `scripts/fixtures` after the copy-approval gate.

### Five page types

| Cover | Editorial | Process |
|---|---|---|
| ![Cover page](assets/showcase/cover.png) | ![Editorial page](assets/showcase/editorial.png) | ![Process page](assets/showcase/process.png) |

| List | Conclusion |
|---|---|
| ![List page](assets/showcase/list.png) | ![Conclusion page](assets/showcase/conclusion.png) |

### The same system in Chinese

The visual system, page types and limits are identical across languages; only the copy density changes.

| Cover | Editorial | Process |
|---|---|---|
| ![Cover page in Chinese](assets/showcase/cover-zh.png) | ![Editorial page in Chinese](assets/showcase/editorial-zh.png) | ![Process page in Chinese](assets/showcase/process-zh.png) |

| List | Conclusion |
|---|---|
| ![List page in Chinese](assets/showcase/list-zh.png) | ![Conclusion page in Chinese](assets/showcase/conclusion-zh.png) |

### Paper theme

The paper theme shares every size and position with the dark one; it swaps the black base and light leaks for a paper surface with multiply grain.

![List page, paper theme](assets/showcase/list-light.png)

## Use

Invoke `$instagram-linkedin-carousel` and provide:

```text
Platform: Instagram or LinkedIn
Goals: ...
Audience: ...
Brand Voice: ...

[paste the complete source text]
```

Request an outline, a copy draft, a preview, or exported files. Goals and audience can be inferred from the request; Brand Voice is optional. Review the generated slide copy and explicitly approve it before preview or export.

Requires Node.js 20.19+, npm, and a Chromium-based browser. The tests (`node --test scripts/*.test.mjs`) import TypeScript directly and need Node.js 22.18+.

## Attribution

Thanks to [coreyhaines31](https://github.com/coreyhaines31/marketingskills). The narrative framework is informed by `marketingskills/skills/social/references`.
