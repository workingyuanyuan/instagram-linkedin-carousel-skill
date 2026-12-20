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
// Marks a directory as a working copy of this renderer version, so --update
// never writes into an unrelated project or an incompatible older copy.
const MARKER = ".carousel-working-copy.json";
const RENDERER_VERSION = 3;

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

async function writeDeck(outputPath, deck) {
  await mkdir(path.join(outputPath, "public"), { recursive: true });
  await writeFile(
    path.join(outputPath, "public", "deck.json"),
    `${JSON.stringify(deck, null, 2)}\n`,
    "utf8"
  );
}

export async function createCarousel({ deckPath, approvalPath, outputPath, update = false }) {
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

  if (update) {
    let marker;
    try {
      marker = JSON.parse(await readFile(path.join(resolvedOutput, MARKER), "utf8"));
    } catch {
      throw new Error(
        `${resolvedOutput} is not a carousel working copy; scaffold a new one without --update.`
      );
    }
    if (marker.rendererVersion !== RENDERER_VERSION) {
      throw new Error(
        `${resolvedOutput} was made by an older renderer; scaffold a new working copy without --update.`
      );
    }
    await writeDeck(resolvedOutput, deck);
    return resolvedOutput;
  }

  const rendererPath = await resolveRendererPath();
  await ensureSafeOutput(resolvedOutput);
  await cp(rendererPath, resolvedOutput, {
    recursive: true,
    filter: (source) => rendererSourceFilter(rendererPath, source)
  });
  await writeDeck(resolvedOutput, deck);
  await writeFile(
    path.join(resolvedOutput, MARKER),
    `${JSON.stringify({ rendererVersion: RENDERER_VERSION })}\n`,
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
  const update = process.argv.includes("--update");
  if (!deckPath || !approvalPath || !outputPath) {
    console.error(
      "Usage: node create-carousel.mjs --deck <deck.json> --approval <approval.json> --output <empty-directory> [--update]"
    );
    process.exitCode = 2;
    return;
  }

  try {
    const created = await createCarousel({ deckPath, approvalPath, outputPath, update });
    console.log(`Carousel working copy ${update ? "updated" : "created"}: ${created}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
