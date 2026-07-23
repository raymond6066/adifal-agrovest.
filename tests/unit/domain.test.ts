import { describe, expect, it } from "vitest";
import {
  appendAuditEvent,
  canTransitionCampaign,
  postInventoryMovement,
  transitionCampaign,
  verifyAuditChain,
} from "../../packages/domain/src/index";

describe("domain controls", () => {
  it("enforces the campaign lifecycle and optimistic versions", () => {
    expect(canTransitionCampaign("APPROVED", "OPEN")).toBe(true);
    expect(canTransitionCampaign("DRAFT", "OPEN")).toBe(false);
    expect(transitionCampaign({ status: "APPROVED" as const, version: 4 }, "OPEN", 4)).toEqual({
      status: "OPEN",
      version: 5,
    });
    expect(() =>
      transitionCampaign({ status: "APPROVED" as const, version: 4 }, "OPEN", 3),
    ).toThrow(/version conflict/);
  });

  it("prevents negative or below-reserved inventory", () => {
    const lot = {
      id: "lot",
      itemId: "seed",
      warehouseId: "store",
      quantityMilliUnits: 10_000n,
      reservedMilliUnits: 2_000n,
      version: 1,
    };
    expect(
      postInventoryMovement(
        lot,
        {
          id: "movement",
          reference: "MOV-001",
          lotId: "lot",
          type: "CONSUMPTION",
          quantityMilliUnits: 7_000n,
          actorId: "field",
          createdAt: new Date(),
        },
        1,
      ).quantityMilliUnits,
    ).toBe(3_000n);
    expect(() =>
      postInventoryMovement(
        lot,
        {
          id: "movement-2",
          reference: "MOV-002",
          lotId: "lot",
          type: "CONSUMPTION",
          quantityMilliUnits: 9_000n,
          actorId: "field",
          createdAt: new Date(),
        },
        1,
      ),
    ).toThrow(/reserved quantity/);
  });

  it("detects modification of the append-only audit chain", () => {
    const base = {
      actorId: "actor",
      actorRole: "ADMIN" as const,
      objectType: "Campaign",
      outcome: "SUCCESS" as const,
      requestId: "request",
      ipAddress: "127.0.0.1",
      userAgent: "test",
      createdAt: new Date("2026-01-01T00:00:00Z"),
    };
    const first = appendAuditEvent(undefined, {
      ...base,
      id: "a",
      action: "CREATED",
      objectId: "one",
      safeDiff: { state: "DRAFT" },
    });
    const second = appendAuditEvent(first, {
      ...base,
      id: "b",
      action: "APPROVED",
      objectId: "one",
      safeDiff: { state: "APPROVED" },
    });
    expect(verifyAuditChain([first, second])).toBe(true);
    expect(verifyAuditChain([first, { ...second, action: "ALTERED" }])).toBe(false);
  });
});
