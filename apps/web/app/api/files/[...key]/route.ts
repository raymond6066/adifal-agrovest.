import { getSession } from "@/lib/auth";
import { getPrivateStorage } from "@/lib/storage";

interface RouteProperties {
  params: Promise<{ key: string[] }>;
}

export async function GET(request: Request, { params }: RouteProperties) {
  const session = await getSession();
  if (!session) return new Response("Authentication required.", { status: 401 });
  const expiry = Number(new URL(request.url).searchParams.get("expires"));
  if (!Number.isFinite(expiry) || expiry < Date.now()) {
    return new Response("Download link expired.", { status: 410 });
  }
  const key = (await params).key.join("/");
  try {
    const bytes = await getPrivateStorage().read(key);
    return new Response(Uint8Array.from(bytes).buffer, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": "attachment",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("File not found.", { status: 404 });
  }
}
