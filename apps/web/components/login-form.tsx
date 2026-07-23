"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const demoEmails = [
  "investor@agrovest.local",
  "farm.manager@agrovest.local",
  "field.officer@agrovest.local",
  "supervisor@agrovest.local",
  "operations@agrovest.local",
  "finance@agrovest.local",
  "compliance@agrovest.local",
  "support@agrovest.local",
  "auditor@agrovest.local",
  "executive@agrovest.local",
  "admin@agrovest.local",
  "superadmin@agrovest.local",
];

export function LoginForm() {
  const [email, setEmail] = useState("investor@agrovest.local");
  const [password, setPassword] = useState("AgrovestDemo!2026");
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setHydrated(true);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const payload = (await response.json()) as {
        data?: { home: string };
        error?: { message: string };
      };
      if (!response.ok || !payload.data) {
        setError(payload.error?.message ?? "Sign-in failed.");
        return;
      }
      window.location.assign(payload.data.home);
    } catch {
      setError("The sign-in service is temporarily unavailable.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <p className="eyebrow">Welcome back</p>
      <h2>Sign in to ADIFAL AGROVEST</h2>
      <p className="form-help">
        Demonstration accounts use <strong>AgrovestDemo!2026</strong>.
      </p>
      <form className="form-grid" onSubmit={submit}>
        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            list="demo-account-emails"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <datalist id="demo-account-emails">
            {demoEmails.map((value) => (
              <option key={value} value={value} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        {error ? (
          <div className="form-message form-message--error" role="alert">
            {error}
          </div>
        ) : null}
        <button className="button button--primary" disabled={!hydrated || pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="form-help" style={{ marginTop: "1.2rem" }}>
        Need an investor account? <Link href="/register">Create one</Link>.
      </p>
    </>
  );
}
