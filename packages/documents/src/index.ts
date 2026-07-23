import { createHash } from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { formatMoney, type MoneyMinor } from "@agrovest/finance";

export interface ContributionDocumentInput {
  type: "RECEIPT" | "CERTIFICATE" | "AGREEMENT" | "STATEMENT" | "PAYOUT_ADVICE";
  reference: string;
  verificationCode: string;
  verificationUrl: string;
  issuedAt: Date;
  investorName: string;
  investorReference: string;
  campaignTitle: string;
  campaignCode: string;
  contributionReference: string;
  amountMinor: MoneyMinor;
  returnPolicyLabel: string;
  demonstration: boolean;
}

export interface GeneratedPdfDocument {
  bytes: Uint8Array;
  contentHash: string;
  reference: string;
  verificationCode: string;
}

function wrapText(text: string, maxCharacters: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxCharacters && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function generateContributionPdf(
  input: ContributionDocumentInput,
): Promise<GeneratedPdfDocument> {
  const document = await PDFDocument.create();
  document.setTitle(`ADIFAL AGROVEST ${input.type} ${input.reference}`);
  document.setSubject("Agricultural crowdfunding demonstration document");
  document.setCreator("ADIFAL AGROVEST");
  const page = document.addPage([595.28, 841.89]);
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const navy = rgb(0.035, 0.102, 0.18);
  const green = rgb(0.047, 0.36, 0.22);
  const gold = rgb(0.71, 0.52, 0.17);
  const warm = rgb(0.97, 0.96, 0.93);

  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 81.89, color: navy });
  page.drawText("ADIFAL", { x: 44, y: 800, size: 24, font: bold, color: rgb(1, 1, 1) });
  page.drawText("AGROVEST", { x: 44, y: 780, size: 12, font: bold, color: gold });
  page.drawText(input.type.replaceAll("_", " "), {
    x: 360,
    y: 790,
    size: 15,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawRectangle({ x: 42, y: 596, width: 511, height: 132, color: warm });
  page.drawText("Document reference", { x: 58, y: 694, size: 9, font: regular, color: navy });
  page.drawText(input.reference, { x: 58, y: 676, size: 13, font: bold, color: navy });
  page.drawText("Campaign", { x: 58, y: 646, size: 9, font: regular, color: navy });
  page.drawText(input.campaignTitle, { x: 58, y: 627, size: 12, font: bold, color: navy });
  page.drawText(input.campaignCode, { x: 58, y: 610, size: 9, font: regular, color: green });
  page.drawText("Amount", { x: 356, y: 694, size: 9, font: regular, color: navy });
  page.drawText(formatMoney(input.amountMinor).replace("₦", "NGN "), {
    x: 356,
    y: 671,
    size: 18,
    font: bold,
    color: green,
  });

  const rows = [
    ["Investor", input.investorName],
    ["Investor reference", input.investorReference],
    ["Contribution reference", input.contributionReference],
    ["Return policy", input.returnPolicyLabel],
    ["Issued", input.issuedAt.toISOString().slice(0, 10)],
  ];
  let y = 554;
  for (const [label, value] of rows) {
    page.drawText(label ?? "", { x: 58, y, size: 9, font: regular, color: navy });
    page.drawText(value ?? "", { x: 220, y, size: 10, font: bold, color: navy });
    page.drawLine({
      start: { x: 58, y: y - 9 },
      end: { x: 537, y: y - 9 },
      thickness: 0.4,
      color: rgb(0.8, 0.81, 0.8),
    });
    y -= 45;
  }

  const disclosure =
    "This document records a demonstration agricultural crowdfunding transaction. Returns are not guaranteed. Any payout is determined by the signed campaign agreement and realised campaign outcome.";
  let disclosureY = 310;
  for (const line of wrapText(disclosure, 88)) {
    page.drawText(line, { x: 58, y: disclosureY, size: 9, font: regular, color: navy });
    disclosureY -= 14;
  }

  if (input.demonstration) {
    page.drawRectangle({ x: 42, y: 220, width: 511, height: 44, color: rgb(1, 0.94, 0.8) });
    page.drawText("DEMONSTRATION - NO LIVE PUBLIC MONEY ACCEPTANCE", {
      x: 72,
      y: 237,
      size: 11,
      font: bold,
      color: rgb(0.54, 0.3, 0.02),
    });
  }

  const qrDataUrl = await QRCode.toDataURL(input.verificationUrl, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 180,
  });
  const qrBytes = Uint8Array.from(
    Buffer.from(qrDataUrl.replace(/^data:image\/png;base64,/, ""), "base64"),
  );
  const qrImage = await document.embedPng(qrBytes);
  page.drawImage(qrImage, { x: 58, y: 74, width: 92, height: 92 });
  page.drawText("Verify this document", { x: 170, y: 140, size: 10, font: bold, color: navy });
  page.drawText(input.verificationCode, { x: 170, y: 119, size: 12, font: bold, color: green });
  page.drawText("Verification exposes only safe reference and validity information.", {
    x: 170,
    y: 97,
    size: 8,
    font: regular,
    color: navy,
  });
  page.drawText("Original demonstration wordmark; replace only with an approved brand asset.", {
    x: 58,
    y: 43,
    size: 7,
    font: regular,
    color: rgb(0.35, 0.35, 0.35),
  });
  page.drawText("Page 1 of 1", {
    x: 490,
    y: 43,
    size: 7,
    font: regular,
    color: rgb(0.35, 0.35, 0.35),
  });

  const bytes = await document.save();
  return {
    bytes,
    contentHash: createHash("sha256").update(bytes).digest("hex"),
    reference: input.reference,
    verificationCode: input.verificationCode,
  };
}

export function verifyDocumentHash(bytes: Uint8Array, expectedHash: string): boolean {
  return createHash("sha256").update(bytes).digest("hex") === expectedHash;
}
