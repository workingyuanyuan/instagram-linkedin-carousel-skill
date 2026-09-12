# Instagram-LinkedIn Carousel

A lightweight skill that turns pure-text long-form writing into approved Instagram or LinkedIn carousels.

## What it does

- Adapts the narrative for Instagram or LinkedIn while keeping the visual system consistent.
- Requires copy review and explicit approval before rendering.
- Draws five page types with CSS, SVG, Canvas, and JavaScript: Cover, Editorial, Process, List, and Conclusion.
- Supports Dark or Paper surfaces, three grain levels, and the fixed orange-brown accent palette.
- Provides both PNG and PDF export from the browser preview.

## Showcase

Every image below is a real 1080 × 1350 export from this skill, produced from `SKILL.md` itself as the source text and rendered after the copy-approval gate.

### Five page types

| Cover | Editorial | Process |
|---|---|---|
| ![Cover page](assets/showcase/cover.png) | ![Editorial page](assets/showcase/editorial.png) | ![Process page](assets/showcase/process.png) |

| List | Conclusion |
|---|---|
| ![List page](assets/showcase/list.png) | ![Conclusion page](assets/showcase/conclusion.png) |

### The same system in Chinese

The visual system, page types, and limits are identical across languages; only the copy density changes.

| Cover | Editorial | Process |
|---|---|---|
| ![Cover page in Chinese](assets/showcase/cover-zh.png) | ![Editorial page in Chinese](assets/showcase/editorial-zh.png) | ![Process page in Chinese](assets/showcase/process-zh.png) |

| List | Conclusion |
|---|---|
| ![List page in Chinese](assets/showcase/list-zh.png) | ![Conclusion page in Chinese](assets/showcase/conclusion-zh.png) |

## Use

Invoke `$instagram-linkedin-carousel` and provide:

```text
Platform: Instagram or LinkedIn
Goals: ...
Audience: ...
Brand Voice: ...

[paste the complete source text]
```

Request an outline, a copy draft, a preview, or exported files. Goals and audience can be inferred from the request; Brand Voice is optional. Review the generated slide copy and explicitly approve it before preview or export. The editorial style uses compact, source-faithful text and a concrete closing insight.

Requires Node.js 20+, npm, and a Chromium-compatible browser.

## Attribution

Thanks to [coreyhaines31](https://github.com/coreyhaines31/marketingskills). The narrative framework is informed by `marketingskills/skills/social/references`.
