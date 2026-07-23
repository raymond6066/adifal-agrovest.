import { RegisterForm } from "@/components/register-form";

export const metadata = { title: "Create investor account" };

export default function RegisterPage() {
  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-layout">
          <div className="auth-context">
            <p className="eyebrow">Investor onboarding</p>
            <h1>Start with identity and understanding.</h1>
            <p>
              Registration creates the account. KYC, investor education, suitability and
              campaign-specific risk acknowledgement are still required before a contribution.
            </p>
          </div>
          <div className="auth-form">
            <RegisterForm />
          </div>
        </div>
      </div>
    </section>
  );
}
