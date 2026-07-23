import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getSession } from "@/lib/auth";
import { roleHomeRoutes } from "@agrovest/permissions";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect(roleHomeRoutes[session.role]);
  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-layout">
          <div className="auth-context">
            <p className="eyebrow">Secure portal access</p>
            <h1>One account. Role-aware work.</h1>
            <p>
              Investors, farm teams, supervisors, finance, compliance, administrators, executives
              and auditors each see only the records and actions authorised for their role.
            </p>
          </div>
          <div className="auth-form">
            <LoginForm />
          </div>
        </div>
      </div>
    </section>
  );
}
