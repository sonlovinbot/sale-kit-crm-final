import { describe, expect, it } from "vitest";

import { canAssignOwner, canManageLead, isLeader } from "@/lib/auth/permissions";

describe("auth permissions", () => {
  it("treats leader as the global manager", () => {
    expect(isLeader({ role: "leader" })).toBe(true);
    expect(canManageLead({ role: "leader" }, "someone-else")).toBe(true);
    expect(canAssignOwner({ role: "leader" })).toBe(true);
  });

  it("limits sales to their own ownership", () => {
    expect(isLeader({ role: "sales" })).toBe(false);
    expect(canManageLead({ id: "sales-1", role: "sales" }, "sales-1")).toBe(true);
    expect(canManageLead({ id: "sales-1", role: "sales" }, "sales-2")).toBe(false);
    expect(canAssignOwner({ role: "sales" })).toBe(false);
  });
});
