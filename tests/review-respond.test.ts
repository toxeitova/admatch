import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

describe("businessReviewSchema", () => {
  it("accepts 1-5 and trims text", async () => {
    const { businessReviewSchema } = await import("../lib/creatorValidation");
    const r = businessReviewSchema.parse({ token: "x".repeat(40), rating: 5, review: "  отлично  " });
    expect(r.review).toBe("отлично");
  });
  it("rejects rating 0 and 6", async () => {
    const { businessReviewSchema } = await import("../lib/creatorValidation");
    expect(businessReviewSchema.safeParse({ token: "x".repeat(40), rating: 0 }).success).toBe(false);
    expect(businessReviewSchema.safeParse({ token: "x".repeat(40), rating: 6 }).success).toBe(false);
  });
});

describe("creatorRespondSchema", () => {
  it("needs uuid and boolean", async () => {
    const { creatorRespondSchema } = await import("../lib/creatorValidation");
    expect(creatorRespondSchema.safeParse({ id: "abc", available: true }).success).toBe(false);
    expect(creatorRespondSchema.safeParse({ id: "8b6f1c3e-2a4d-4e5f-9a1b-1c2d3e4f5a6b", available: false }).success).toBe(true);
  });
});

describe("review token", () => {
  it("round-trips and rejects tampering", async () => {
    process.env.SESSION_SECRET ||= "test-secret-test-secret-test-secret-123";
    const { reviewToken, readReviewToken } = await import("../lib/auth");
    const t = reviewToken("8b6f1c3e-2a4d-4e5f-9a1b-1c2d3e4f5a6b");
    expect(readReviewToken(t)).toBe("8b6f1c3e-2a4d-4e5f-9a1b-1c2d3e4f5a6b");
    expect(readReviewToken(t.slice(0, -2) + "xx")).toBeNull();
  });
});
