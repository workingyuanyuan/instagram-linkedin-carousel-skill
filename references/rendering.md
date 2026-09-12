# Rendering and delivery

Use this reference to build or revise a preview and deliver exports after copy approval. The renderer requires Node.js 20+, npm, and a Chromium-compatible browser on Windows, macOS, or Linux.

## Build from the approved deck

Follow [the deck contract](deck-contract.md) for validation and the approval receipt. Scaffold an empty working directory outside the skill's renderer assets:

```powershell
node "<skill-dir>\scripts\create-carousel.mjs" --deck "<deck.json>" --approval "<approval.json>" --output "<working-directory>"
```

Install dependencies in that working copy and start Vite on an available localhost port. Keep user content in the working copy; `assets/renderer` is the reusable template. For revisions, use the same reviewed deck as the source of truth and update the working copy's `public/deck.json` only after validating it and checking its receipt with `assertApprovedCopy` from `scripts/copy-integrity.mjs`.

The default surface is `dark` and grain is `standard`; accept `paper` and the `subtle` or `heavy` grain options. Use the [visual system](visual-system.md) for layout and styling. Diagram labels and item hierarchy must already be part of the approved copy, as specified in the deck contract.

## Verify the actual raster

Open the preview with `?qa=1`. This mode checks the live DOM and captures every slide in Dark and Paper through the raster path shared by PNG and PDF exports. Wait for `QA raster ready · <pages> pages × 2 surfaces`, then inspect the images in `.qa-raster-preview`.

Check for missing backgrounds, grid or copy masks, SVG strokes and fills, wrong surface colors, fallback fonts, clipped or overflowing text, and grain that obscures reading. Resolve QA failures and relevant console errors before handing off visual output. A successful status checks raster metrics; it does not establish that the text and composition are readable.

For a content deck, inspect its actual pages; its narrative determines the page types used. For changes to shared renderer styles or drawing logic, also exercise the affected page types and variants with isolated fixtures. A change affecting every page type warrants coverage of all five types in both surfaces. Keep synthetic fixture copy separate from the user's approved deck.

Fix layout issues in the working copy while preserving approved copy and the visual system. A visible copy edit returns to the approval process. Rerun affected checks after a fix; broaden verification when the failure or change affects shared behavior. Continue until the requested output passes, or report a concrete blocker if the environment prevents completion.

## Deliver the requested result

The toolbar provides Dark/Paper, three grain levels, `匯出 PNG` (Export PNG), and `匯出 PDF` (Export PDF). Both formats remain available for either platform:

- PNG: one 1080×1350 file per page.
- PDF: the same raster pages in one image-based document.

For a preview request, provide the verified URL without `qa` and keep the server available so the user can inspect it and use the export controls. For an explicit file-export request, perform the requested export after QA, verify the resulting files and page count, and provide artifact links. Local export does not authorize publishing to a social account.

Exports download through the browser; they are not written to the Vite server's working directory. Retrieve the actual download paths using the available browser tools before linking files. If download retrieval is unavailable, provide the verified preview and state the required export action instead of claiming file delivery.

Keep working files available for revisions. Stop the temporary server once it is no longer needed for the requested deliverable or the user asks to stop it. Cleanup is a separate action when requested; keep housekeeping instructions out of the final response.
