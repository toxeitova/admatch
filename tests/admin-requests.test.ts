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

import { profileSchema } from "@/lib/creatorValidation";

describe("trust fields", () => {
  it("rating must be 1 to 5, review up to 300 chars", () => {
    expect(contactStatusSchema.safeParse({ id, status: "deal", rating: 5, review: "Всё отлично" }).success).toBe(true);
    expect(contactStatusSchema.safeParse({ id, status: "deal", rating: 6 }).success).toBe(false);
    expect(contactStatusSchema.safeParse({ id, status: "deal", rating: 4, review: "x".repeat(301) }).success).toBe(false);
  });
  it("profile checkboxes default to off", () => {
    const r = profileSchema.parse({ display_name: "Аня", niches: ["Лайфстайл"], contact: "@anya", tiktok_url: "" });
    expect(r.replies_24h).toBe(false);
    expect(r.show_proof).toBe(false);
  });
});

import { forgotSchema, resetSchema } from "@/lib/creatorValidation";

describe("password reset", () => {
  it("normalises the email", () => {
    expect(forgotSchema.parse({ email: "  Anya@Mail.KZ " }).email).toBe("anya@mail.kz");
  });
  it("needs a long token and an 8+ char password", () => {
    const token = "a".repeat(43);
    expect(resetSchema.safeParse({ token, password: "12345678" }).success).toBe(true);
    expect(resetSchema.safeParse({ token, password: "123" }).success).toBe(false);
    expect(resetSchema.safeParse({ token: "short", password: "12345678" }).success).toBe(false);
    expect(resetSchema.safeParse({ token: "a".repeat(42) + "'", password: "12345678" }).success).toBe(false);
  });
});
