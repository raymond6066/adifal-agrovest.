import { createHash } from "node:crypto";

export interface KycApplicant {
  reference: string;
  legalName: string;
  dateOfBirth?: string;
  identityType: string;
  identityNumber: string;
  politicallyExposed: boolean;
  country: string;
}

export interface KycProviderResult {
  providerReference: string;
  identityMatch: "MATCH" | "NO_MATCH" | "REVIEW";
  liveness: "PASSED" | "FAILED" | "NOT_RUN";
  sanctions: "CLEAR" | "POTENTIAL_MATCH";
  pep: "CLEAR" | "DECLARED" | "POTENTIAL_MATCH";
  duplicateFingerprint: string;
  safeEvidence: Record<string, unknown>;
}

export interface KycProvider {
  readonly name: string;
  verify(applicant: KycApplicant): Promise<KycProviderResult>;
}

export class MockKycProvider implements KycProvider {
  readonly name = "MOCK_KYC";

  async verify(applicant: KycApplicant): Promise<KycProviderResult> {
    const normalised = `${applicant.legalName.toLowerCase()}|${applicant.dateOfBirth ?? ""}|${applicant.identityNumber.toLowerCase()}`;
    const duplicateFingerprint = createHash("sha256").update(normalised).digest("hex");
    const forcedReview = applicant.identityNumber.toUpperCase().endsWith("REVIEW");
    return {
      providerReference: `MOCK-KYC-${applicant.reference}`,
      identityMatch: forcedReview ? "REVIEW" : "MATCH",
      liveness: forcedReview ? "NOT_RUN" : "PASSED",
      sanctions: applicant.legalName.toUpperCase().includes("SANCTION")
        ? "POTENTIAL_MATCH"
        : "CLEAR",
      pep: applicant.politicallyExposed ? "DECLARED" : "CLEAR",
      duplicateFingerprint,
      safeEvidence: {
        provider: this.name,
        demonstration: true,
        fullIdentityNumberRetained: false,
      },
    };
  }
}

export class ExternalIdentityProvider implements KycProvider {
  readonly name = "EXTERNAL_IDENTITY";

  constructor(
    private readonly endpoint: string | undefined,
    private readonly apiKey: string | undefined,
  ) {}

  async verify(applicant: KycApplicant): Promise<KycProviderResult> {
    if (!this.endpoint || !this.apiKey) {
      throw new Error(
        "External identity verification is disabled until its endpoint and credential are configured.",
      );
    }
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(applicant),
    });
    if (!response.ok) {
      throw new Error(`External identity provider returned ${response.status}.`);
    }
    return (await response.json()) as KycProviderResult;
  }
}
