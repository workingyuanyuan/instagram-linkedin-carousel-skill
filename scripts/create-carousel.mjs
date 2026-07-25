import {
  access,
  cp,
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertApprovedCopy } from "./copy-integrity.mjs";
import { validateDeck } from "./validate-deck.mjs";

const SKILL_ROOT = fileURLToPath(
  new URL("../", import.meta.url)
);
const BUILD_ONLY_DIRECTORIES = new Set(["dist", "node_modules"]);

export async function resolveRendererPath(skillRoot = SKILL_ROOT) {
  const candidates = [
    path.join(skillRoot, "assets", "renderer"),
    path.join(skillRoot, "assets")
  ];

  for (const candidate of candidates) {
    try {
      await access(path.join(candidate, "package.json"));
      return candidate;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }

  throw new Error(
    `Renderer template not found under ${path.join(skillRoot, "assets")}`
  );
}

function rendererSourceFilter(rendererPath, source) {
  const relative = path.relative(rendererPath, source);
  const [topLevel] = relative.split(path.sep);
  return !BUILD_ONLY_DIRECTORIES.has(topLevel);
}

async function ensureSafeOutput(outputPath) {
  try {
    const info = await stat(outputPath);
    if (!info.isDirectory()) {
      throw new Error(`Output exists and is not a directory: ${outputPath}`);
    }
    const entries = await readdir(outputPath);
    if (entries.length) {
      throw new Error(`Output directory must be empty: ${outputPath}`);
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await mkdir(outputPath, { recursive: true });
  }
}

export async function createCarousel({ deckPath, approvalPath, outputPath }) {
  const resolvedDeck = path.resolve(deckPath);
  if (!approvalPath) {
    throw new Error(
      "An approval receipt is required. Seal the reviewed draft with approve-copy.mjs first."
    );
  }
  const resolvedApproval = path.resolve(approvalPath);
  const resolvedOutput = path.resolve(outputPath);
  const deck = JSON.parse(await readFile(resolvedDeck, "utf8"));
  const approval = JSON.parse(await readFile(resolvedApproval, "utf8"));
  const errors = validateDeck(deck);

  if (errors.length) {
    throw new Error(errors.join("\n"));
  }
  assertApprovedCopy(deck, approval);

  const rendererPath = await resolveRendererPath();
  await ensureSafeOutput(resolvedOutput);
  await cp(rendererPath, resolvedOutput, {
    recursive: true,
    filter: (source) => rendererSourceFilter(rendererPath, source)
  });
  await mkdir(path.join(resolvedOutput, "public"), { recursive: true });
  await writeFile(
    path.join(resolvedOutput, "public", "deck.json"),
    `${JSON.stringify(deck, null, 2)}\n`,
    "utf8"
  );

  return resolvedOutput;
}

function readArg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function runCli() {
  const deckPath = readArg("--deck");
  const approvalPath = readArg("--approval");
  const outputPath = readArg("--output");
  if (!deckPath || !approvalPath || !outputPath) {
    console.error(
      "Usage: node create-carousel.mjs --deck <deck.json> --approval <approval.json> --output <empty-directory>"
    );
    process.exitCode = 2;
    return;
  }

  try {
    const created = await createCarousel({ deckPath, approvalPath, outputPath });
    console.log(`Carousel working copy created: ${created}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
