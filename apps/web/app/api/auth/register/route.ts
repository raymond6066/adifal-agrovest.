import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { getConfig } from "@agrovest/config";
import { getDemoWorkflowStore } from "@agrovest/domain";
import { registrationSchema } from "@agrovest/validation";
import { issueSession, rememberRegisteredCredential, requestMetadata } from "@/lib/auth";
import { getDatabaseRepository } from "@/lib/data";
import { jsonError, jsonSuccess } from "@/lib/http";

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  try {
    const input = registrationSchema.parse(await request.json());
    const passwordHash = await hash(input.password, 12);
    let user: {
      id: string;
      investorId: string;
      email: string;
      name: string;
      role: "INVESTOR";
      kycStatus: "NOT_STARTED";
      sessionId: string;
    };
    if (getConfig().DEMO_FIXTURE_MODE) {
      const created = await getDemoWorkflowStore().registerInvestor({
        email: input.email,
        fullName: input.fullName,
        telephone: input.telephone,
      });
      await rememberRegisteredCredential(input.email, passwordHash);
      user = {
        id: created.id,
        investorId: created.investorId ?? "",
        email: created.email,
        name: created.fullName,
        role: "INVESTOR",
        kycStatus: "NOT_STARTED",
        sessionId: randomUUID(),
      };
    } else {
      const created = await getDatabaseRepository().registerInvestor({
        email: input.email,
        telephone: input.telephone,
        fullName: input.fullName,
        passwordHash,
      });
      user = {
        id: created.userId,
        investorId: created.investorId,
        email: input.email,
        name: input.fullName,
        role: "INVESTOR",
        kycStatus: "NOT_STARTED",
        sessionId: randomUUID(),
      };
    }
    await issueSession(user);
    const metadata = await requestMetadata();
    return jsonSuccess(
      {
        home: "/portal/investor",
        emailCode: "123456",
        telephoneCode: "654321",
        verificationProvider: "LOCAL_MOCK",
        requestId: metadata.requestId,
      },
      { status: 201 },
    );
  } catch (error) {
    return jsonError(error, requestId);
  }
}
