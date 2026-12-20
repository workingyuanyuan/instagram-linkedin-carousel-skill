# Rendering and delivery

Requires Node.js 20.19+, npm and a Chromium-based browser.

## Build the preview

Scaffold an empty working directory from the approved deck, install, and start Vite on a free localhost port:

```sh
node <skill-dir>/scripts/create-carousel.mjs --deck deck.json --approval approval.json --output <empty-dir>
cd <empty-dir> && npm install && npx vite --port <port>
```

Keep user content in the working copy; `assets/renderer` is the template. Change the working copy's deck only by rerunning the same command with `--update`: it refuses copy that no longer matches the receipt and directories that are not a current working copy. The browser renders whatever `public/deck.json` holds, so never edit that file by hand.

## Verify

Open the preview with `?qa=1` and wait until `<html>` has a `data-qa` attribute (`passed` or `failed`); a ten-slide deck takes about a minute. Failures are listed under **Raster QA** and in the console. It checks that:

- each slide shows exactly its approved copy and no other text, including from CSS pseudo-elements;
- nothing overflows the slide, vertically or sideways, at the smallest type step;
- reading text is at least 40px, labels at least 32px, and all text at least 4.5:1 contrast (orange title highlights 3:1), measured against the actual background under each string;
- dark slides pass Kage's Verification on a background-only raster: leaks present, centre darker than the edges, luma ceilings, grain mean ≈ 12.8 with SD 6–14, achromatic grain without mottling, warm-only hue, and body text over a dark, even column; paper slides have visible, achromatic, evenly lit grain;
- the copy layer has no background images, shadows, filters, blends or fills behind copy; the raster is 1080×1350 and the bundled fonts loaded.

Then look at the rasters, which the QA page shows at phone width (390px), and judge what the checks cannot: reading order, emphasis, balance and whether the drawing helps the argument. An overflow means the copy must be shortened or split, which returns to copy approval; never shrink type below the floor or hide content.

When changing the renderer itself, run `node --test scripts/*.test.mjs` and the QA page on `scripts/fixtures/five-types.zh.json` and `five-types.en.json`, which cover all five slide types.

## Visual system

The renderer follows the Kage design language. Dark slides paint pure black, let warm light leak in from outside the frame (stronger on the cover, alternating sides between slides) and lay a static grain tile over the whole frame at opacity 0.10, normal blend; the centre stays darkest. Titles and body are serif, structural labels sans. Orange-brown marks title highlights (colour, not weight), the dash before each eyebrow, list markers, table rules and diagram lines. The light theme is Kage's paper surface used as the page, with multiply grain and no leaks; it shares every size and position with the dark one. No shadows or decoration that carries text. Tokens live in `assets/renderer/src/slides.css`; change them there and keep `scripts/tokens.test.mjs` passing.

Each slide puts its copy at the top and its drawn field below, which takes the remaining height. The renderer picks the largest of four type steps that fits (short copy gets larger type); reading text never goes below 40px.

## Deliver

The toolbar offers Dark/Paper and `匯出 PNG` / `匯出 PDF` (one 1080×1350 PNG per slide, or the same rasters in one PDF) for either platform.

- Preview request: give the verified URL without `?qa` and keep the server running.
- File request: export after QA passes, check the files and page count, and link them. Exports download through the browser rather than into the working copy, so find the real download paths with the browser tools; if you cannot, give the verified preview and the export step instead of claiming the files.

Local export does not authorize publishing to a social account. Stop the server when it is no longer needed.
