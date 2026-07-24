import { createHash } from "node:crypto";

const RECEIPT_VERSION = 1;

function copyProjection(deck) {
  return {
    platform: deck.platform,
    caption: deck.caption,
    slides: (deck.slides ?? []).map((slide) => ({
      id: slide.id,
      type: slide.type,
      eyebrow: slide.eyebrow,
      title: slide.title,
      ...(slide.highlight === undefined ? {} : { highlight: slide.highlight }),
      ...(slide.body === undefined ? {} : { body: slide.body }),
      ...(slide.items === undefined ? {} : { items: slide.items }),
      ...(slide.visual === undefined
        ? {}
        : {
            visual: {
              kind: slide.visual.kind,
              labels: slide.visual.labels
            }
          })
    }))
  };
}

function digest(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function line(label, value) {
  return value === undefined ? [] : [`- ${label}: ${value}`];
}

export function formatApprovedDraft(deck) {
  const sections = [
    "# Carousel 逐頁簡報腳本 (Slide-by-Slide Draft)",
    "",
    `- Platform: ${deck.platform}`,
    "",
    "## Companion caption / post",
    "",
    deck.caption
  ];

  for (const slide of deck.slides ?? []) {
    sections.push(
      "",
      `## Slide ${slide.id} — ${slide.type}`,
      "",
      ...line("Eyebrow", slide.eyebrow),
      ...line("Title", slide.title),
      ...line("Body", slide.body),
      ...line("Highlight", slide.highlight)
    );

    if (slide.items?.length) {
      sections.push("- Items:");
      for (const item of slide.items) sections.push(`  - ${item}`);
    }

    if (slide.visual) {
      sections.push(
        `- Visual: ${slide.visual.kind}`,
        `- Visual labels: ${slide.visual.labels.join(" / ")}`
      );
    }
  }

  return `${sections.join("\n")}\n`;
}

export function createApprovalReceipt(deck) {
  const approvedCopy = copyProjection(deck);
  return {
    schemaVersion: RECEIPT_VERSION,
    approvedCopy,
    digest: digest(approvedCopy)
  };
}

export function assertApprovedCopy(deck, receipt) {
  if (
    !receipt ||
    receipt.schemaVersion !== RECEIPT_VERSION ||
    !receipt.approvedCopy ||
    typeof receipt.digest !== "string"
  ) {
    throw new Error("Approval receipt is missing or unsupported.");
  }

  if (digest(receipt.approvedCopy) !== receipt.digest) {
    throw new Error("Approval receipt has been modified.");
  }

  if (digest(copyProjection(deck)) !== receipt.digest) {
    throw new Error(
      "Deck copy does not match the user-approved draft. Return to copy review and create a new approval receipt."
    );
  }
}
