import { describe, expect, it } from "vitest";
import { generateContributionPdf, verifyDocumentHash } from "../../packages/documents/src/index";

describe("verifiable investor documents", () => {
  it("generates a non-empty PDF with a stable content hash", async () => {
    const document = await generateContributionPdf({
      type: "RECEIPT",
      reference: "RCT-TEST-001",
      verificationCode: "VERIFY-001",
      verificationUrl: "http://localhost:3000/verify?code=VERIFY-001",
      issuedAt: new Date("2026-01-01T00:00:00Z"),
      investorName: "Ada Nwosu",
      investorReference: "INV-001",
      campaignTitle: "Kaduna One-Hectare Maize",
      campaignCode: "AGV-MAIZE-2026-001",
      contributionReference: "CON-001",
      amountMinor: 500_000n,
      returnPolicyLabel: "Realised profit share",
      demonstration: true,
    });
    expect(document.bytes.byteLength).toBeGreaterThan(2_000);
    expect(document.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyDocumentHash(document.bytes, document.contentHash)).toBe(true);
  });
});
