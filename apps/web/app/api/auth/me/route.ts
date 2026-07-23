import { getSession } from "@/lib/auth";
import { jsonSuccess } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return Response.json(
      {
        error: {
          code: "UNAUTHENTICATED",
          message: "Sign in required.",
          requestId: crypto.randomUUID(),
        },
      },
      { status: 401 },
    );
  }
  return jsonSuccess(session);
}
