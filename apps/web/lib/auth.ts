import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { compare } from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { getConfig } from "@agrovest/config";
import { getDemoWorkflowStore } from "@agrovest/domain";
import { roleHomeRoutes, type Role } from "@agrovest/permissions";
import { getDatabaseRepository } from "./data";

const COOKIE_NAME = "agrovest_session";
const DEMO_PASSWORD = "AgrovestDemo!2026";
const registeredCredentialsKey = "__adifalAgrovestRegisteredCredentials" as const;
type GlobalWithRegisteredCredentials = typeof globalThis & {
  [registeredCredentialsKey]?: Map<string, string>;
};

function registeredCredentials(): Map<string, string> {
  const globalObject = globalThis as GlobalWithRegisteredCredentials;
  globalObject[registeredCredentialsKey] ??= new Map<string, string>();
  return globalObject[registeredCredentialsKey];
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  investorId?: string;
  kycStatus?: string;
  sessionId: string;
}

function secret(): Uint8Array {
  return new TextEncoder().encode(getConfig().AUTH_SECRET);
}

export async function authenticateCredentials(
  email: string,
  password: string,
): Promise<SessionUser | null> {
  const configuration = getConfig();
  if (configuration.DEMO_FIXTURE_MODE) {
    const user = getDemoWorkflowStore().getUserByEmail(email);
    const registeredHash = registeredCredentials().get(email.toLowerCase());
    const validPassword =
      password === DEMO_PASSWORD ||
      (registeredHash ? await compare(password, registeredHash) : false);
    if (!user || !validPassword || user.accountStatus !== "ACTIVE") return null;
    return {
      id: user.id,
      email: user.email,
      name: user.fullName,
      role: user.role,
      investorId: user.investorId,
      kycStatus: user.kycStatus,
      sessionId: randomUUID(),
    };
  }
  const user = await getDatabaseRepository().findUserForAuthentication(email);
  if (!user || user.status !== "ACTIVE" || !(await compare(password, user.passwordHash))) {
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    name: user.fullName,
    role: user.role,
    investorId: user.investorId ?? undefined,
    kycStatus: user.kycStatus ?? undefined,
    sessionId: randomUUID(),
  };
}

export async function rememberRegisteredCredential(
  email: string,
  passwordHash: string,
): Promise<void> {
  registeredCredentials().set(email.toLowerCase(), passwordHash);
}

export async function issueSession(user: SessionUser): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
    investorId: user.investorId,
    kycStatus: user.kycStatus,
    sessionId: user.sessionId,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuedAt(now)
    .setExpirationTime(now + 60 * 60 * 12)
    .setJti(randomUUID())
    .sign(secret());
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function revokeSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
    });
    if (
      !payload.sub ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.sessionId !== "string"
    ) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role as Role,
      investorId: typeof payload.investorId === "string" ? payload.investorId : undefined,
      kycStatus: typeof payload.kycStatus === "string" ? payload.kycStatus : undefined,
      sessionId: payload.sessionId,
    };
  } catch {
    return null;
  }
}

export async function requireSession(allowedRoles?: readonly Role[]): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  if (allowedRoles && !allowedRoles.includes(session.role)) redirect(roleHomeRoutes[session.role]);
  return session;
}

export async function requestMetadata(): Promise<{
  requestId: string;
  ipAddress: string;
  userAgent: string;
}> {
  const requestHeaders = await headers();
  return {
    requestId: requestHeaders.get("x-request-id") ?? randomUUID(),
    ipAddress:
      requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      requestHeaders.get("x-real-ip") ??
      "127.0.0.1",
    userAgent: requestHeaders.get("user-agent") ?? "unknown",
  };
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
