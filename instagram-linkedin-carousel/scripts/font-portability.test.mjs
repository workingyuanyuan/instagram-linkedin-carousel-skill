import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const rendererRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "assets",
  "renderer"
);

test("bundles deterministic serif, sans, and mono fonts through npm", async () => {
  const packageJson = JSON.parse(
    await readFile(path.join(rendererRoot, "package.json"), "utf8")
  );
  const main = await readFile(
    path.join(rendererRoot, "src", "main.ts"),
    "utf8"
  );

  for (const dependency of [
    "@fontsource-variable/noto-serif-tc",
    "@fontsource-variable/noto-sans-tc",
    "@fontsource/ibm-plex-mono"
  ]) {
    assert.ok(
      packageJson.dependencies?.[dependency],
      `renderer dependency is missing ${dependency}`
    );
    assert.ok(
      main.includes(dependency),
      `renderer entry point must import ${dependency}`
    );
  }
});
