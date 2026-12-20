import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const css = await readFile(
  new URL("../assets/renderer/src/slides.css", import.meta.url),
  "utf8"
);

function theme(name) {
  const block = css.match(new RegExp(`\\[data-theme="${name}"\\]\\s*{([^}]*)}`))?.[1];
  assert.ok(block, `missing ${name} theme`);
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, key, value]) => [key, value])
  );
}

const channels = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

function luminance(hex) {
  const [r, g, b] = channels(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function hue(hex) {
  const [r, g, b] = channels(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return null;
  const h = max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
  return (h * 60 + 360) % 360;
}

for (const name of ["dark", "light"]) {
  test(`${name} theme meets contrast and hue rules`, () => {
    const tokens = theme(name);
    for (const text of ["text", "text-muted"]) {
      assert.ok(contrast(tokens[text], tokens["bg-page"]) >= 4.5, `${text} on bg-page`);
    }
    assert.ok(contrast(tokens["accent-line"], tokens["bg-page"]) >= 3, "accent-line on bg-page");
    // DESIGN.md asks for 15–35°, yet its own light bg-page (#f0e8da) sits at 38°;
    // accept its tokens and keep backgrounds warm and out of the olive 60–90° band.
    const pageHue = hue(tokens["bg-page"]);
    assert.ok(pageHue >= 15 && pageHue <= 40, `bg-page hue ${pageHue}`);
  });
}

test("both themes define the same tokens", () => {
  assert.deepEqual(Object.keys(theme("dark")).sort(), Object.keys(theme("light")).sort());
});
