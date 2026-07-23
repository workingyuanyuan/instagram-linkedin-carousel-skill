import {
  cp,
  mkdir,
  readFile,
  readdir,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateDeck } from "./validate-deck.mjs";

const RENDERER_PATH = fileURLToPath(
  new URL("../assets/renderer/", import.meta.url)
);
const BUILD_ONLY_DIRECTORIES = new Set(["dist", "node_modules"]);

function rendererSourceFilter(source) {
  const relative = path.relative(RENDERER_PATH, source);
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

export async function createCarousel({ deckPath, outputPath }) {
  const resolvedDeck = path.resolve(deckPath);
  const resolvedOutput = path.resolve(outputPath);
  const deck = JSON.parse(await readFile(resolvedDeck, "utf8"));
  const errors = validateDeck(deck);

  if (errors.length) {
    throw new Error(errors.join("\n"));
  }

  await ensureSafeOutput(resolvedOutput);
  await cp(RENDERER_PATH, resolvedOutput, {
    recursive: true,
    filter: rendererSourceFilter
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
  const outputPath = readArg("--output");
  if (!deckPath || !outputPath) {
    console.error(
      "Usage: node create-carousel.mjs --deck <deck.json> --output <empty-directory>"
    );
    process.exitCode = 2;
    return;
  }

  try {
    const created = await createCarousel({ deckPath, outputPath });
    console.log(`Carousel working copy created: ${created}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
