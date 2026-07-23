"use client";

import { useState } from "react";
import Link from "next/link";

export function RegisterForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const body = {
      fullName: form.get("fullName"),
      email: form.get("email"),
      telephone: form.get("telephone"),
      password: form.get("password"),
      acceptPrivacy: form.get("acceptPrivacy") === "on",
      acceptTerms: form.get("acceptTerms") === "on",
      referralCode: form.get("referralCode") || undefined,
    };
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as {
        data?: { home: string; emailCode: string; telephoneCode: string };
        error?: { message: string };
      };
      if (!response.ok || !payload.data) {
        setMessage({ tone: "error", text: payload.error?.message ?? "Registration failed." });
        return;
      }
      setMessage({
        tone: "success",
        text: `Account created. Local mock verification codes: email ${payload.data.emailCode}, telephone ${payload.data.telephoneCode}. Redirecting…`,
      });
      window.setTimeout(
        () => window.location.assign(payload.data?.home ?? "/portal/investor"),
        1200,
      );
    } catch {
      setMessage({ tone: "error", text: "Registration service is temporarily unavailable." });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <p className="eyebrow">Create account</p>
      <h2>Investor registration</h2>
      <form className="form-grid" onSubmit={submit}>
        <div className="field">
          <label htmlFor="register-name">Full legal name</label>
          <input id="register-name" name="fullName" autoComplete="name" required minLength={2} />
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="register-email">Email</label>
            <input id="register-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="register-telephone">Nigerian telephone</label>
            <input
              id="register-telephone"
              name="telephone"
              type="tel"
              autoComplete="tel"
              placeholder="+2348012345678"
              required
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
          />
          <small>At least 12 characters with upper, lower, number and symbol.</small>
        </div>
        <div className="field">
          <label htmlFor="register-referral">Invite or referral code (optional)</label>
          <input id="register-referral" name="referralCode" maxLength={32} />
        </div>
        <label className="checkbox">
          <input type="checkbox" name="acceptPrivacy" required />
          <span>
            I accept the current <Link href="/privacy">privacy notice</Link>.
          </span>
        </label>
        <label className="checkbox">
          <input type="checkbox" name="acceptTerms" required />
          <span>
            I accept the current <Link href="/terms">platform terms</Link>.
          </span>
        </label>
        {message ? (
          <div className={`form-message form-message--${message.tone}`} role="status">
            {message.text}
          </div>
        ) : null}
        <button className="button button--primary" disabled={pending}>
          {pending ? "Creating account…" : "Create investor account"}
        </button>
      </form>
    </>
  );
}
