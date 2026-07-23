"use client";

import { useState } from "react";
import { StatusBadge } from "@agrovest/ui";

interface VerificationResult {
  type: string;
  reference: string;
  title: string;
  status: string;
  valid: boolean;
  issuedAt?: string;
  demonstration: boolean;
}

export function VerificationForm({
  initialKind = "CAMPAIGN",
  initialReference = "AGV-MAIZE-2026-001",
}: {
  initialKind?: "CAMPAIGN" | "DOCUMENT";
  initialReference?: string;
}) {
  const [kind, setKind] = useState(initialKind);
  const [reference, setReference] = useState(initialReference);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch(
      `/api/verify?type=${encodeURIComponent(kind)}&reference=${encodeURIComponent(reference)}`,
    );
    const payload = (await response.json()) as {
      data?: VerificationResult;
      error?: { message: string };
    };
    if (!response.ok || !payload.data) {
      setResult(null);
      setError(payload.error?.message ?? "Reference not found.");
      return;
    }
    setResult(payload.data);
  }

  return (
    <div className="card" style={{ padding: "1.5rem" }}>
      <form className="form-grid" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="verify-type">Reference type</label>
            <select
              id="verify-type"
              value={kind}
              onChange={(event) =>
                setKind(event.target.value === "DOCUMENT" ? "DOCUMENT" : "CAMPAIGN")
              }
            >
              <option value="CAMPAIGN">Campaign</option>
              <option value="DOCUMENT">Document</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="verify-reference">Reference</label>
            <input
              id="verify-reference"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              required
            />
          </div>
        </div>
        <button className="button button--primary">Verify reference</button>
      </form>
      {error ? (
        <div
          className="form-message form-message--error"
          role="alert"
          style={{ marginTop: "1rem" }}
        >
          {error}
        </div>
      ) : null}
      {result ? (
        <div
          className="card"
          style={{ marginTop: "1rem", padding: "1rem", background: "var(--warm-100)" }}
        >
          <p className="eyebrow">{result.type}</p>
          <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "1.2rem" }}>{result.title}</h2>
          <p>
            <strong>{result.reference}</strong>
          </p>
          <p>
            <StatusBadge status={result.valid ? result.status : "INVALID"} />
          </p>
          <p style={{ color: "var(--slate-500)", fontSize: ".76rem" }}>
            {result.demonstration ? "Fictional demonstration record." : "Verified platform record."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
