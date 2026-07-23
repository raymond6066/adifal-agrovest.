"use client";

import { useState } from "react";

export function KycForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const body = {
      investorType: form.get("investorType"),
      legalName: form.get("legalName"),
      dateOfBirth: form.get("dateOfBirth") || undefined,
      address: form.get("address"),
      city: form.get("city"),
      state: form.get("state"),
      country: form.get("country"),
      nationality: form.get("nationality"),
      identificationType: form.get("identificationType"),
      identificationNumber: form.get("identificationNumber"),
      taxId: form.get("taxId") || undefined,
      occupationOrSector: form.get("occupationOrSector"),
      politicallyExposed: form.get("politicallyExposed") === "YES",
      sourceOfFunds: form.get("sourceOfFunds"),
      nextOfKinName: form.get("nextOfKinName"),
      nextOfKinTelephone: form.get("nextOfKinTelephone"),
    };
    try {
      const response = await fetch("/api/commands/submit-kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as {
        data?: { reference: string };
        error?: { message: string };
      };
      setMessage(
        response.ok
          ? `KYC case ${payload.data?.reference ?? ""} submitted to the review queue.`
          : (payload.error?.message ?? "KYC submission failed."),
      );
      if (response.ok) window.setTimeout(() => window.location.reload(), 700);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card portal-card">
      <h2>Complete identity verification</h2>
      <p style={{ color: "var(--slate-500)", fontSize: ".78rem" }}>
        Full identity values are encrypted and never displayed in ordinary support views.
      </p>
      <form className="form-grid" onSubmit={submit}>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-type">Investor type</label>
            <select id="kyc-type" name="investorType" defaultValue="INDIVIDUAL">
              <option value="INDIVIDUAL">Individual</option>
              <option value="ORGANISATION">Organisation</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="kyc-name">Full legal or company name</label>
            <input id="kyc-name" name="legalName" required />
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-dob">Date of birth (individual)</label>
            <input id="kyc-dob" name="dateOfBirth" type="date" />
          </div>
          <div className="field">
            <label htmlFor="kyc-id-type">Identification type</label>
            <select id="kyc-id-type" name="identificationType" defaultValue="NIN">
              <option value="NIN">NIN</option>
              <option value="PASSPORT">Passport</option>
              <option value="DRIVERS_LICENCE">Driver&apos;s licence</option>
              <option value="CAC">CAC</option>
            </select>
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-id-number">Identification number</label>
            <input id="kyc-id-number" name="identificationNumber" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-tax">Tax ID (where applicable)</label>
            <input id="kyc-tax" name="taxId" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="kyc-address">Residential or registered address</label>
          <input id="kyc-address" name="address" required />
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-city">City</label>
            <input id="kyc-city" name="city" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-state">State</label>
            <input id="kyc-state" name="state" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-country">Country</label>
            <input id="kyc-country" name="country" defaultValue="Nigeria" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-nationality">Nationality</label>
            <input id="kyc-nationality" name="nationality" defaultValue="Nigerian" required />
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-occupation">Occupation or sector</label>
            <input id="kyc-occupation" name="occupationOrSector" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-pep">Politically exposed person</label>
            <select id="kyc-pep" name="politicallyExposed" defaultValue="NO">
              <option value="NO">No</option>
              <option value="YES">Yes</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="kyc-source">Source of funds</label>
          <input id="kyc-source" name="sourceOfFunds" required />
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="kyc-nok">Next of kin or authorised contact</label>
            <input id="kyc-nok" name="nextOfKinName" required />
          </div>
          <div className="field">
            <label htmlFor="kyc-nok-phone">Contact telephone</label>
            <input
              id="kyc-nok-phone"
              name="nextOfKinTelephone"
              placeholder="+2348012345678"
              required
            />
          </div>
        </div>
        {message ? (
          <div className="form-message form-message--success" role="status">
            {message}
          </div>
        ) : null}
        <button className="button button--primary" disabled={pending}>
          {pending ? "Submitting…" : "Submit KYC case"}
        </button>
      </form>
    </div>
  );
}
