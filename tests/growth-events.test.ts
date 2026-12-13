import { describe, expect, it } from "vitest";
import { EVENT_NAMES } from "@/lib/niches";
import { eventPropsSchemas } from "@/lib/validation";
import { getCopy, langFromCookieHeader } from "@/lib/i18n";
import { copy as ru } from "@/lib/copy.ru";
import { copy as kk } from "@/lib/copy.kk";
import { NICHES } from "@/lib/niches";
import { makeRequestSchema } from "@/lib/validation";

describe("growth-события", () => {
  it("старые события воронки не переименованы", () => {
    for (const n of ["wishes_submitted", "results_viewed", "card_opened", "contact_clicked", "deal_choice", "time_to_results"]) {
      expect(EVENT_NAMES).toContain(n);
    }
  });

  it("creator_signup сохраняет UTM реферальной ссылки", () => {
    const r = eventPropsSchemas.creator_signup.safeParse({
      niches: ["Лайфстайл"],
      lang: "kk",
      utm_source: "referral",
      utm_medium: "creator",
      utm_campaign: "almaty_foodie",
    });
    expect(r.success).toBe(true);
    expect(r.success && r.data.utm_campaign).toBe("almaty_foodie");
  });

  it("новые события проходят валидацию, лишние поля отбрасываются", () => {
    expect(eventPropsSchemas.request_started.safeParse({ lang: "ru" }).success).toBe(true);
    expect(eventPropsSchemas.business_cta_click.safeParse({ place: "hero" }).success).toBe(true);
    expect(eventPropsSchemas.creator_cta_click.safeParse({ place: "header" }).success).toBe(true);
    expect(eventPropsSchemas.referral_share.safeParse({ channel: "telegram" }).success).toBe(true);
    expect(eventPropsSchemas.referral_share.safeParse({ channel: "sms" }).success).toBe(false);
    expect(eventPropsSchemas.lang_switched.safeParse({ from: "ru", to: "kk", x: 1 }).success).toBe(false);
  });
});

describe("языки", () => {
  it("язык из cookie, по умолчанию русский", () => {
    expect(langFromCookieHeader("a=1; am_lang=kk")).toBe("kk");
    expect(langFromCookieHeader("am_lang=en")).toBe("ru");
    expect(langFromCookieHeader(null)).toBe("ru");
    expect(getCopy("kk")).toBe(kk);
  });

  it("у каждой ниши есть казахское название", () => {
    for (const n of NICHES) expect(kk.niches[n]).toBeTruthy();
  });

  it("ошибки формы на казахском", () => {
    const r = makeRequestSchema(kk.errors).safeParse({});
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain(kk.errors.required);
    expect(JSON.stringify(r.error?.issues)).not.toContain(ru.errors.required);
  });

  it("«бюджет не определён» проходит валидацию (0–500 000)", () => {
    const r = makeRequestSchema().safeParse({
      product: "кофейня", city: "Алматы", niches: ["Еда и рестораны"], age_from: 18, age_to: 35,
      gender: "all", goal: "sales", budget_min: 0, budget_max: 500000, deadline_type: "month",
      contact: "@admatch_kz", consent: true,
    });
    expect(r.success).toBe(true);
  });
});
