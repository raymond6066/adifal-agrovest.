import { revokeSession } from "@/lib/auth";
import { jsonSuccess } from "@/lib/http";

export async function POST() {
  await revokeSession();
  return jsonSuccess({ signedOut: true });
}
