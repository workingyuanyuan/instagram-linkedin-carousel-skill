import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { formatApprovedDraft } from "./copy-integrity.mjs";
import { validateDeck } from "./validate-deck.mjs";

export async function formatDraftFile(deckPath) {
  const deck = JSON.parse(await readFile(deckPath, "utf8"));
  const errors = validateDeck(deck);
  if (errors.length) throw new Error(errors.join("\n"));
  return formatApprovedDraft(deck);
}

async function runCli() {
  const deckPath = process.argv[2];
  if (!deckPath) {
    console.error("Usage: node format-draft.mjs <deck.json>");
    process.exitCode = 2;
    return;
  }

  try {
    process.stdout.write(await formatDraftFile(deckPath));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
