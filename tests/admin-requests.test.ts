import { describe, expect, it } from "vitest";
import { contactStatusSchema } from "@/lib/creatorValidation";

const id = "11111111-1111-4111-8111-111111111111";

describe("admin request status", () => {
  it("accepts a known status", () => {
    expect(contactStatusSchema.safeParse({ id, status: "checking" }).success).toBe(true);
  });
  it("keeps the deal amount for a deal", () => {
    const r = contactStatusSchema.parse({ id, status: "deal", dealAmount: 50000 });
    expect(r.dealAmount).toBe(50000);
  });
  it("rejects an unknown status", () => {
    expect(contactStatusSchema.safeParse({ id, status: "paid" }).success).toBe(false);
  });
  it("rejects a bad id and a negative amount", () => {
    expect(contactStatusSchema.safeParse({ id: "1", status: "new" }).success).toBe(false);
    expect(contactStatusSchema.safeParse({ id, status: "deal", dealAmount: -5 }).success).toBe(false);
  });
});
