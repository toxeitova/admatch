import { describe, expect, it } from "vitest";
import { formatAvailability } from "@/lib/availability";
import { getCopy } from "@/lib/copy";
import { copy as kk } from "@/lib/copy.kk";
import { copy as ru } from "@/lib/copy.ru";
import { formatCount, formatDate } from "@/lib/format";
import { toLocale } from "@/lib/i18n";
import { NICHES } from "@/lib/niches";

/** Все пути к строкам и функциям словаря: «card.fit», «niches.Авто» и т. д. */
function keys(o: unknown, prefix = ""): string[] {
  if (o === null || typeof o !== "object") return [prefix];
  if (Array.isArray(o)) return [`${prefix}[${o.length}]`];
  return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("словари ru и kk", () => {
  it("одинаковые ключи и длины списков", () => {
    expect(keys(kk).sort()).toEqual(keys(ru).sort());
  });
  it("у каждой ниши есть подпись на обоих языках", () => {
    for (const n of NICHES) {
      expect(ru.niches[n]).toBeTruthy();
      expect(kk.niches[n]).toBeTruthy();
    }
  });
  it("в казахском словаре нет пустых строк", () => {
    const empties = keys(kk).filter((k) => {
      const v = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)?.[p], kk);
      return v === "";
    });
    // пустые хвосты у согласий допустимы — в русском они тоже пустые
    expect(empties.filter((k) => !/consent\.after|consentAfter/.test(k))).toEqual([]);
  });
});

describe("язык из cookie", () => {
  it("неизвестное значение → русский", () => {
    expect(toLocale(undefined)).toBe("ru");
    expect(toLocale("en")).toBe("ru");
    expect(toLocale("kk")).toBe("kk");
  });
  it("getCopy отдаёт нужный словарь", () => {
    expect(getCopy("kk")).toBe(kk);
    expect(getCopy("ru")).toBe(ru);
  });
});

describe("форматирование по-казахски", () => {
  it("дата", () => {
    expect(formatDate("2026-10-15", "ru")).toBe("15 октября 2026");
    expect(formatDate("2026-10-15", "kk")).toBe("2026 жылғы 15 қазан");
  });
  it("числа", () => {
    expect(formatCount(38200, "kk")).toBe("38,2\u00a0мың");
    expect(formatCount(38200)).toBe("38,2\u00a0тыс.");
  });
  it("свободные даты", () => {
    const ru1 = formatAvailability(["2026-12-20", "2026-12-21"], "ru").join(" ");
    const kk1 = formatAvailability(["2026-12-20", "2026-12-21"], "kk").join(" ");
    expect(ru1).toMatch(/декабря/);
    expect(kk1).toMatch(/желтоқсан/);
  });
});
