// Схемы для кабинета блогера и админки (общие для клиента и сервера).
import { z } from "zod";
import { isValidContact } from "./contact";
import type { Copy } from "./copy";
import { copy as ruCopy } from "./copy.ru";
import { NICHES } from "./niches";
import { TIKTOK_URL } from "./url";

type E = Copy["creator"]["errors"];
const RU: E = ruCopy.creator.errors;

const buildTiktok = (e: E) =>
  z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || TIKTOK_URL.test(v), e.tiktok)
    .optional()
    .default("");
const tiktok = buildTiktok(RU);

const money = z.number().int().min(0).max(100_000_000).nullable();
const optInt = (max: number) => z.number().int().min(0).max(max).nullable().optional();

const buildHandle = (e: E) =>
  z
    .string()
    .trim()
    .transform((s) => s.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/+$/, "").toLowerCase())
    .pipe(z.string().regex(/^[a-z0-9._]{2,30}$/, e.handle));
export const handleSchema = buildHandle(RU);

/** Схема регистрации с сообщениями на нужном языке. */
export const buildRegisterSchema = (e: E) =>
  z.object({
    email: z.string().trim().toLowerCase().email(e.email).max(120),
    password: z.string().min(8, e.password).max(100),
    handle: buildHandle(e),
    display_name: z.string().trim().min(1, e.name).max(80),
    niches: z.array(z.enum(NICHES)).min(1, e.niches).max(3, e.niches),
    contact: z.string().trim().min(1).max(100).refine(isValidContact, e.contact),
    tiktok_url: buildTiktok(e),
    consent: z.literal(true, { errorMap: () => ({ message: e.consent }) }),
  });
export const registerSchema = buildRegisterSchema(RU);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(100),
});

export const profileSchema = z.object({
  display_name: z.string().trim().min(1).max(80),
  niches: z.array(z.enum(NICHES)).min(1).max(3),
  contact: z.string().trim().min(1).max(100).refine(isValidContact),
  tiktok_url: tiktok,
  replies_24h: z.boolean().optional().default(false),
  show_proof: z.boolean().optional().default(false),
});

export const PRICE_KEYS = [
  "price_reels_15",
  "price_reels_60",
  "price_post_photo",
  "price_post_carousel",
  "price_story_one",
  "price_story_series",
] as const;
export type PriceKey = (typeof PRICE_KEYS)[number];

/** Русские подписи (админка, Telegram). В интерфейсе — copy.priceLabels на нужном языке. */
export const PRICE_LABELS: Record<PriceKey, string> = ruCopy.priceLabels;

export const buildPricesSchema = (e: E) =>
  z
    .object({
      price_reels_15: money,
      price_reels_60: money,
      price_post_photo: money,
      price_post_carousel: money,
      price_story_one: money,
      price_story_series: money,
      production_included: z.boolean(),
    })
    .refine((p) => PRICE_KEYS.some((k) => p[k] != null && p[k]! > 0), { message: e.priceRequired });
export const pricesSchema = buildPricesSchema(RU);

const buildScreenshot = (e: E) =>
  z
    .string()
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, e.badFile)
    .max(1_200_000, e.fileTooBig);

/** Проверяем, что файл правда картинка (по первым байтам), а не просто назван картинкой. */
export function isRealImage(dataUrl: string): boolean {
  const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1, dataUrl.indexOf(",") + 1 + 24);
  let bin = "";
  try {
    bin = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("binary");
  } catch {
    return false;
  }
  const b = [...bin].map((ch) => ch.charCodeAt(0));
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp = bin.slice(0, 4) === "RIFF" && bin.slice(8, 12) === "WEBP";
  return jpeg || png || webp;
}

export const buildStatsSchema = (e: E) =>
  z
    .object({
      followers: z.number().int().min(0).max(100_000_000),
      almaty_share_pct: z.number().int().min(0).max(100),
      avg_reels_views: optInt(100_000_000),
      stories_reach: optInt(100_000_000),
      er_pct: z.number().min(0).max(100).nullable().optional(),
      audience_age_from: optInt(80),
      audience_age_to: optInt(80),
      audience_gender: z.enum(["f", "m", "mixed"]).nullable().optional(),
      screenshots: z.array(buildScreenshot(e).refine(isRealImage, e.notImage)).min(1, e.shotsMin).max(5, e.shotsMax),
    })
    .refine((s) => s.audience_age_from == null || s.audience_age_to == null || s.audience_age_from <= s.audience_age_to, {
      message: e.ageOrder,
    });
export const statsSchema = buildStatsSchema(RU);

export const availabilitySchema = z.object({
  days: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(200),
});

export const reviewSchema = z.object({
  submissionId: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional().default(""),
});

/** Старые поля цен, по которым работает подбор, считаем из новых. */
export function legacyPrices(p: Partial<Record<PriceKey, number | null>>) {
  const min = (...v: (number | null | undefined)[]) => {
    const xs = v.filter((x): x is number => x != null && x > 0);
    return xs.length ? Math.min(...xs) : null;
  };
  return {
    price_reels: min(p.price_reels_15, p.price_reels_60),
    price_post: min(p.price_post_photo, p.price_post_carousel),
    price_stories: min(p.price_story_one, p.price_story_series),
  };
}

export const contactStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "checking", "available", "unavailable", "intro_sent", "deal", "no_deal"]),
  dealAmount: z.number().int().min(0).max(100_000_000).nullable().optional().default(null),
  rating: z.number().int().min(1).max(5).nullable().optional().default(null),
  review: z.string().trim().max(300).optional().default(""),
});

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email().max(120) });
export const buildResetSchema = (e: E) =>
  z.object({
    token: z.string().regex(/^[A-Za-z0-9_-]{40,60}$/),
    password: z.string().min(8, e.password).max(100),
  });
export const resetSchema = buildResetSchema(RU);

/** Смена пароля в кабинете. */
export const buildPasswordChangeSchema = (e: E) =>
  z.object({ current: z.string().min(1).max(100), next: z.string().min(8, e.newPassword).max(100) });

export const CRM_OWNERS = ["Аружан", "Толеген", "Еркин", "Досжан"] as const;
export const businessUpdateSchema = z.object({
  id: z.string().uuid(),
  business_name: z.string().trim().max(120).nullable().optional(),
  crm_owner: z.string().trim().max(40).nullable().optional(),
  follow_up_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  archived: z.boolean().optional(),
});
export const crmNoteSchema = z.object({
  request_id: z.string().uuid(),
  author: z.string().trim().max(40).optional().default(""),
  body: z.string().trim().min(1, "Пустая заметка").max(2000),
});
export const creatorVisibilitySchema = z.object({ id: z.string().uuid(), active: z.boolean() });
export const businessReviewSchema = z.object({
  token: z.string().min(20).max(400),
  rating: z.number().int().min(1).max(5),
  review: z.string().trim().max(300).optional().default(""),
});
export const creatorRespondSchema = z.object({ id: z.string().uuid(), available: z.boolean() });
