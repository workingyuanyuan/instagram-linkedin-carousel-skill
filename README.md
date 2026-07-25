# Instagram-LinkedIn Carousel

A lightweight skill that turns pure-text long-form writing into approved Instagram or LinkedIn carousels.

## What it does

- Adapts the narrative for Instagram or LinkedIn while keeping the visual system consistent.
- Requires copy review and explicit approval before rendering.
- Draws five page types with CSS, SVG, Canvas, and JavaScript: Cover, Editorial, Process, List, and Conclusion.
- Supports Dark or Paper surfaces, three grain levels, and the fixed orange-brown accent palette.
- Provides both PNG and PDF export from the browser preview.

## Use

Invoke `$instagram-linkedin-carousel` and provide:

```text
Platform: Instagram or LinkedIn
Goals: ...
Audience: ...
Brand Voice: ...

[paste the complete source text]
```

Review the generated copy, request edits if needed, and explicitly approve it before preview or export. The skill does not process images, add CTAs, hashtags, or engagement prompts.

Requires Node.js 20+, npm, and a Chromium-compatible browser.

## Attribution

Thanks to [coreyhaines31](https://github.com/coreyhaines31/marketingskills). The narrative framework is informed by `marketingskills/skills/social/references`.
