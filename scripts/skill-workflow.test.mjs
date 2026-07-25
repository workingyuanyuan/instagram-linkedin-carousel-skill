import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const skillRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

test("requires agent QA of raster output before handing off the preview", async () => {
  const instructions = await readFile(
    path.join(skillRoot, "SKILL.md"),
    "utf8"
  );

  assert.match(instructions, /actual raster|實際點陣/i);
  assert.match(instructions, /QA[\s\S]+preview URL|QA[\s\S]+預覽網址/i);
  assert.match(instructions, /user.+export|使用者.+匯出/i);
  assert.match(instructions, /keep.+QA|保留.+QA/i);
  assert.match(instructions, /delete.+temporary|刪除.+暫存/i);
});

test("keeps summary-file policy out of the skill context", async () => {
  const instructions = await readFile(
    path.join(skillRoot, "SKILL.md"),
    "utf8"
  );

  assert.doesNotMatch(instructions, /Carousel Export Summary/i);
});
