import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Внешняя аналитика: домены добавляются в CSP только если задан ID (см. lib/externalAnalytics.ts).
const ga = /^G-[A-Z0-9]{4,20}$/i.test(process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "");
const ym = /^\d{5,12}$/.test(process.env.NEXT_PUBLIC_YM_ID?.trim() ?? "");
const extScript = [ga && "https://www.googletagmanager.com", ym && "https://mc.yandex.ru"].filter(Boolean);
const extConnect = [
  ...(ga ? ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.googletagmanager.com"] : []),
  ...(ym ? ["https://mc.yandex.ru", "https://mc.yandex.com"] : []),
];
const extFrame = ym ? ["https://mc.yandex.ru", "https://mc.yandex.com"] : [];
const list = (xs: unknown[]) => (xs.length ? ` ${xs.join(" ")}` : "");

// Content-Security-Policy: скрипты и стили только с нашего домена (плюс GA/Метрика, если включены).
// 'unsafe-inline' для скриптов нужен Next.js (встроенные данные страницы); eval — только в dev.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${list(extScript)}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}${list(extConnect)}`,
  ...(extFrame.length ? [`frame-src${list(extFrame)}`] : []),
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // кабинет, админка и API не кешируются и не индексируются
      {
        source: "/(admin|creator|api)(.*)",
        headers: [
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
