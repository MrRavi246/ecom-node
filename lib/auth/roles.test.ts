import { describe, expect, it } from "vitest";
import { roleAllows } from "./roles";

describe("admin authorization", () => {
  it("grants permissions only to the explicitly authorized database role", () => {
    expect(roleAllows("Super Admin", "admin:access")).toBe(true);
    expect(roleAllows("Super Admin", "admin:manage")).toBe(true);
    expect(roleAllows("Admin", "admin:access")).toBe(false);
    expect(roleAllows("unknown", "admin:manage")).toBe(false);
    expect(roleAllows(null, "admin:access")).toBe(false);
  });
});
