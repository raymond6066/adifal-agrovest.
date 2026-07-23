"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatMoney, parseMoney } from "@agrovest/finance";
import { Alert } from "@agrovest/ui";

interface ReservationResult {
  id: string;
  reference: string;
  amountMinor: string;
  expiresAt: string;
}

export function ContributionForm({
  campaignId,
  campaignTitle,
  minimumMinor,
  unitSizeMinor,
  remainingMinor,
  disabled,
}: {
  campaignId: string;
  campaignTitle: string;
  minimumMinor: string;
  unitSizeMinor: string | null;
  remainingMinor: string;
  disabled: boolean;
}) {
  const [amount, setAmount] = useState((Number(BigInt(minimumMinor)) / 100).toFixed(2));
  const [consent, setConsent] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [reservation, setReservation] = useState<ReservationResult | null>(null);
  const [pending, setPending] = useState(false);
  const amountMinor = useMemo(() => {
    try {
      return parseMoney(amount);
    } catch {
      return 0n;
    }
  }, [amount]);
  const unitCount =
    unitSizeMinor && BigInt(unitSizeMinor) > 0n && amountMinor % BigInt(unitSizeMinor) === 0n
      ? Number(amountMinor / BigInt(unitSizeMinor))
      : null;
  const hectarePortion = Number(amountMinor) / 100_000_000;

  async function reserve(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/commands/reserve-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          amount,
          ...(unitCount === null ? {} : { unitCount }),
          consent,
          riskAcknowledged,
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const payload = (await response.json()) as {
        data?: ReservationResult;
        error?: { message: string; code: string };
      };
      if (!response.ok || !payload.data) {
        if (response.status === 401) {
          setMessage({ tone: "error", text: "Sign in with an investor account to contribute." });
        } else {
          setMessage({ tone: "error", text: payload.error?.message ?? "Reservation failed." });
        }
        return;
      }
      setReservation(payload.data);
      setMessage({
        tone: "success",
        text: `Reservation ${payload.data.reference} is active. Complete mock payment before it expires.`,
      });
    } catch {
      setMessage({ tone: "error", text: "The contribution service is temporarily unavailable." });
    } finally {
      setPending(false);
    }
  }

  async function settleMockPayment() {
    if (!reservation) return;
    setPending(true);
    try {
      const response = await fetch("/api/commands/settle-contribution", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservationId: reservation.id,
          paymentEventId: `MOCK-EVENT-${crypto.randomUUID()}`,
          paymentReference: `MOCK-PAY-${crypto.randomUUID().slice(0, 8)}`,
        }),
      });
      const payload = (await response.json()) as {
        data?: { reference?: string; contributionReference?: string };
        error?: { message: string };
      };
      if (!response.ok) {
        setMessage({ tone: "error", text: payload.error?.message ?? "Mock settlement failed." });
        return;
      }
      setMessage({
        tone: "success",
        text: `Payment settled. Contribution ${payload.data?.reference ?? payload.data?.contributionReference ?? ""} and documents are ready in the investor portal.`,
      });
      setReservation(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card" style={{ padding: "1.4rem" }}>
      <p className="eyebrow">Fractional contribution</p>
      <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "1.2rem" }}>
        Support {campaignTitle}
      </h2>
      {disabled ? (
        <Alert title="Contributions are closed" tone="info">
          This campaign is not currently accepting new contributions.
        </Alert>
      ) : (
        <form onSubmit={reserve} className="form-grid">
          <div className="field">
            <label htmlFor="contribution-amount">Amount (NGN)</label>
            <input
              id="contribution-amount"
              name="amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
              aria-describedby="amount-help"
            />
            <small id="amount-help">
              Minimum {formatMoney(BigInt(minimumMinor))}; remaining{" "}
              {formatMoney(BigInt(remainingMinor))}
            </small>
          </div>
          <div className="card" style={{ padding: ".9rem", background: "var(--warm-100)" }}>
            <strong>{formatMoney(amountMinor)}</strong>
            <p style={{ margin: ".2rem 0 0", fontSize: ".75rem", color: "var(--slate-600)" }}>
              {unitCount === null
                ? "Custom amount"
                : `${unitCount} investment unit${unitCount === 1 ? "" : "s"}`}
              {" · "}
              approximately {hectarePortion.toFixed(4)} of the ₦1m reference hectare cost
            </p>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={riskAcknowledged}
              onChange={(event) => setRiskAcknowledged(event.target.checked)}
              required
            />
            <span>
              I reviewed the campaign risks and understand that returns are not guaranteed.
            </span>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              required
            />
            <span>I consent to the current campaign agreement and disclosure versions.</span>
          </label>
          {message ? (
            <div className={`form-message form-message--${message.tone}`} role="status">
              {message.text}
              {message.tone === "error" && message.text.startsWith("Sign in") ? (
                <>
                  {" "}
                  <Link href="/login">Sign in</Link>
                </>
              ) : null}
            </div>
          ) : null}
          <button type="submit" className="button button--primary" disabled={pending}>
            {pending ? "Creating reservation…" : "Reserve contribution"}
          </button>
          {reservation ? (
            <button
              type="button"
              className="button button--secondary"
              disabled={pending}
              onClick={() => void settleMockPayment()}
            >
              Settle with mock payment
            </button>
          ) : null}
        </form>
      )}
    </div>
  );
}
