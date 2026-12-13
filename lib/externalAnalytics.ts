// Google Analytics 4 и Яндекс Метрика. Включаются только если задан ID в переменных окружения;
// без ID на сайт не грузится ни один внешний скрипт и ничего никуда не отправляется.
// Переменные NEXT_PUBLIC_* вшиваются при сборке, поэтому после их смены нужен Redeploy.

const GA_RE = /^G-[A-Z0-9]{4,20}$/;
const YM_RE = /^\d{5,12}$/;

/** «G-XXXXXXX» или null, если не задан или задан неверно. */
export function parseGaId(v: string | undefined): string | null {
  const id = v?.trim().toUpperCase();
  return id && GA_RE.test(id) ? id : null;
}

/** Номер счётчика Метрики или null. */
export function parseYmId(v: string | undefined): number | null {
  const id = v?.trim();
  return id && YM_RE.test(id) ? Number(id) : null;
}

export const GA_ID = parseGaId(process.env.NEXT_PUBLIC_GA_ID);
export const YM_ID = parseYmId(process.env.NEXT_PUBLIC_YM_ID);

/** Страницы, где внешние счётчики не нужны: админка команды. */
export function isTrackedPath(pathname: string): boolean {
  return !/^\/admin(\/|$)/.test(pathname);
}

/**
 * Параметры событий для внешних систем: только числа, да/нет и короткие строки,
 * без идентификаторов (*_id) — чтобы в GA и Метрику не уходило ничего лишнего.
 */
export function safeParams(props: Record<string, unknown>): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(props)) {
    if (/(^|_)id$/i.test(k)) continue;
    if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean") out[k] = v;
    else if (typeof v === "string" && v.length <= 40) out[k] = v;
  }
  return out;
}

type Gtag = (...args: unknown[]) => void;
type Ym = (id: number, method: string, ...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    ym?: Ym;
  }
}

/** Дублирует событие воронки в GA4 (event) и Метрику (цель reachGoal). */
export function sendExternal(name: string, props: Record<string, unknown>): void {
  if (typeof window === "undefined" || !isTrackedPath(window.location.pathname)) return;
  const params = safeParams(props);
  try {
    if (GA_ID && window.gtag) window.gtag("event", name, params);
    if (YM_ID && window.ym) window.ym(YM_ID, "reachGoal", name, params);
  } catch {
    /* аналитика не должна ломать интерфейс */
  }
}
