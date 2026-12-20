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

for (const name of ["dark", "light"]) {
  test(`${name} theme meets contrast rules`, () => {
    const tokens = theme(name);
    for (const text of ["text", "text-muted"]) {
      assert.ok(contrast(tokens[text], tokens["bg-nominal"]) >= 4.5, `${text} on bg-nominal`);
    }
    // Accent text only appears in titles (large text).
    assert.ok(contrast(tokens["text-accent"], tokens["bg-nominal"]) >= 3, "text-accent on bg-nominal");
    assert.ok(contrast(tokens["accent-line"], tokens["bg-nominal"]) >= 3, "accent-line on bg-nominal");
  });
}

test("dark theme paints pure black and lets grain build the page colour", () => {
  // Kage invariant 1: background-global (#0d0d0d) is the composite, not a paint colour.
  assert.equal(theme("dark").base, "#000000");
  assert.match(css, /\.slide-grain\s*{[^}]*opacity:\s*var\(--grain-opacity\)/);
  assert.match(css, /\[data-theme="dark"\]\s*{[^}]*--grain-opacity:\s*0\.1;[^}]*--grain-blend:\s*normal;/);
});

test("both themes define the same tokens", () => {
  assert.deepEqual(Object.keys(theme("dark")).sort(), Object.keys(theme("light")).sort());
});
