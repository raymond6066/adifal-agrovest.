import { randomUUID } from "node:crypto";
import { authenticateCredentials, issueSession } from "@/lib/auth";
import { jsonError, jsonSuccess } from "@/lib/http";
import { loginSchema } from "@agrovest/validation";
import { roleHomeRoutes } from "@agrovest/permissions";

export async function POST(request: Request) {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  try {
    const input = loginSchema.parse(await request.json());
    const user = await authenticateCredentials(input.email, input.password);
    if (!user) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      return Response.json(
        {
          error: {
            code: "INVALID_CREDENTIALS",
            message: "The email or password is not recognised.",
            requestId,
          },
        },
        { status: 401 },
      );
    }
    await issueSession(user);
    return jsonSuccess({ home: roleHomeRoutes[user.role], role: user.role });
  } catch (error) {
    return jsonError(error, requestId);
  }
}
