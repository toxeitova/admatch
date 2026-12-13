import { describe, expect, it } from "vitest";
import { EVENT_NAMES } from "@/lib/niches";
import { eventPropsSchemas } from "@/lib/validation";
import { copy as ru } from "@/lib/copy.ru";
import { copy as kk } from "@/lib/copy.kk";

describe("каталог и тема", () => {
  it("новые события есть в белом списке", () => {
    for (const n of ["theme_switched", "catalog_viewed", "catalog_filtered", "catalog_action"]) expect(EVENT_NAMES).toContain(n);
  });
  it("theme_switched принимает только light/dark", () => {
    expect(eventPropsSchemas.theme_switched.safeParse({ to: "dark" }).success).toBe(true);
    expect(eventPropsSchemas.theme_switched.safeParse({ to: "blue" }).success).toBe(false);
  });
  it("catalog_filtered не принимает текст поиска (личные данные)", () => {
    expect(eventPropsSchemas.catalog_filtered.safeParse({ sort: "er", has_query: true }).success).toBe(true);
    expect(eventPropsSchemas.catalog_filtered.safeParse({ query: "иван" }).success).toBe(false);
  });
  it("catalog_action требует uuid блогера", () => {
    expect(eventPropsSchemas.catalog_action.safeParse({ action: "request", creator_id: "x" }).success).toBe(false);
    expect(eventPropsSchemas.catalog_action.safeParse({ action: "profile", creator_id: "3f1c8c3e-9a2b-4f7e-8d55-1c2b3a4d5e6f" }).success).toBe(true);
  });
  it("тексты каталога есть на обоих языках", () => {
    expect(Object.keys(kk.catalog).sort()).toEqual(Object.keys(ru.catalog).sort());
    expect(ru.catalog.count(1)).toBe("1 блогер");
    expect(ru.catalog.count(3)).toBe("3 блогера");
    expect(ru.catalog.count(12)).toBe("12 блогеров");
  });
});
