import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { roleHomeRoutes } from "@agrovest/permissions";

export default async function PortalHome() {
  const session = await requireSession();
  redirect(roleHomeRoutes[session.role]);
}
