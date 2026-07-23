import { createHash } from "node:crypto";
import type { Role } from "@agrovest/permissions";

export interface AuditEventInput {
  id: string;
  actorId: string | null;
  actorRole: Role | "SYSTEM";
  action: string;
  objectType: string;
  objectId: string;
  safeDiff: Record<string, unknown>;
  reason?: string;
  outcome: "SUCCESS" | "DENIED" | "FAILED";
  requestId: string;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}

export interface AuditEvent extends AuditEventInput {
  previousHash: string;
  eventHash: string;
}

function canonicalise(value: unknown): string {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalise).join(",")}]`;
  return `{${Object.entries(value as Record<string, unknown>)
    .filter(([, nested]) => nested !== undefined)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, nested]) => `${JSON.stringify(key)}:${canonicalise(nested)}`)
    .join(",")}}`;
}

export function appendAuditEvent(
  previous: AuditEvent | undefined,
  input: AuditEventInput,
): AuditEvent {
  const previousHash = previous?.eventHash ?? "GENESIS";
  const material = canonicalise({
    ...input,
    createdAt: input.createdAt.toISOString(),
    previousHash,
  });
  const eventHash = createHash("sha256").update(material).digest("hex");
  return { ...input, previousHash, eventHash };
}

export function verifyAuditChain(events: readonly AuditEvent[]): boolean {
  let previous: AuditEvent | undefined;
  for (const event of events) {
    const recalculated = appendAuditEvent(previous, {
      id: event.id,
      actorId: event.actorId,
      actorRole: event.actorRole,
      action: event.action,
      objectType: event.objectType,
      objectId: event.objectId,
      safeDiff: event.safeDiff,
      reason: event.reason,
      outcome: event.outcome,
      requestId: event.requestId,
      ipAddress: event.ipAddress,
      userAgent: event.userAgent,
      createdAt: event.createdAt,
    });
    if (
      recalculated.eventHash !== event.eventHash ||
      recalculated.previousHash !== event.previousHash
    ) {
      return false;
    }
    previous = event;
  }
  return true;
}
