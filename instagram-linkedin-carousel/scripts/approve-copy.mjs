import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createApprovalReceipt } from "./copy-integrity.mjs";
import { validateDeck } from "./validate-deck.mjs";

export async function approveCopyFile(deckPath, approvalPath) {
  const deck = JSON.parse(await readFile(deckPath, "utf8"));
  const errors = validateDeck(deck);
  if (errors.length) throw new Error(errors.join("\n"));

  const receipt = createApprovalReceipt(deck);
  await writeFile(
    approvalPath,
    `${JSON.stringify(receipt, null, 2)}\n`,
    "utf8"
  );
  return receipt;
}

async function runCli() {
  const deckPath = process.argv[2];
  const approvalPath = process.argv[3];
  if (!deckPath || !approvalPath) {
    console.error("Usage: node approve-copy.mjs <deck.json> <approval.json>");
    process.exitCode = 2;
    return;
  }

  try {
    const receipt = await approveCopyFile(deckPath, approvalPath);
    console.log(`Approved copy sealed: ${receipt.digest}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await runCli();
}
