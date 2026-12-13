import { describe, expect, it } from "vitest";
import { isTrackedPath, parseGaId, parseYmId, safeParams } from "@/lib/externalAnalytics";

describe("внешняя аналитика", () => {
  it("принимает только правильные ID", () => {
    expect(parseGaId("G-ABC123XYZ")).toBe("G-ABC123XYZ");
    expect(parseGaId(" g-abc123xyz ")).toBe("G-ABC123XYZ");
    expect(parseGaId("UA-1234-1")).toBeNull();
    expect(parseGaId("G-1');alert(1)//")).toBeNull();
    expect(parseGaId(undefined)).toBeNull();
    expect(parseYmId("98765432")).toBe(98765432);
    expect(parseYmId("98765432;alert(1)")).toBeNull();
    expect(parseYmId("")).toBeNull();
  });
  it("не шлёт идентификаторы и длинные строки", () => {
    expect(safeParams({ creator_id: "uuid", rank: 2, choice: "admatch", ok: true, text: "x".repeat(41), obj: {} })).toEqual({
      rank: 2,
      choice: "admatch",
      ok: true,
    });
  });
  it("не считает админку", () => {
    expect(isTrackedPath("/")).toBe(true);
    expect(isTrackedPath("/results/abc")).toBe(true);
    expect(isTrackedPath("/admin")).toBe(false);
    expect(isTrackedPath("/admin/creators")).toBe(false);
    expect(isTrackedPath("/administrator")).toBe(true);
  });
});
