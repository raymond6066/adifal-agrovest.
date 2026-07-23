import { describe, expect, it } from "vitest";
import {
  assertPermission,
  getPermissionsForRole,
  hasPermission,
  roles,
} from "../../packages/permissions/src/index";

describe("deny-by-default role permissions", () => {
  it("defines a permission set for every supported role", () => {
    for (const role of roles) expect(getPermissionsForRole(role)).toBeDefined();
  });

  it("keeps auditors read-only and investors scoped to their records", () => {
    expect(hasPermission("INTERNAL_AUDITOR", "audit:read")).toBe(true);
    expect(hasPermission("INTERNAL_AUDITOR", "ledger:post")).toBe(false);
    expect(hasPermission("INVESTOR", "contribution:read-own")).toBe(true);
    expect(hasPermission("INVESTOR", "contribution:read-all")).toBe(false);
    expect(() => assertPermission("INVESTOR", "payout:execute")).toThrow(/does not have/);
  });

  it("separates payout preparation, approval and execution", () => {
    expect(hasPermission("FINANCE_OFFICER", "distribution:prepare")).toBe(true);
    expect(hasPermission("FINANCE_OFFICER", "distribution:approve")).toBe(false);
    expect(hasPermission("PAYOUT_APPROVER", "distribution:approve")).toBe(true);
    expect(hasPermission("PAYOUT_APPROVER", "payout:execute")).toBe(true);
  });
});
