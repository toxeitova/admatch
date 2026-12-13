import type { NextConfig } from "next";
import { GA_ID, YM_ID } from "./lib/analyticsIds";

const isDev = process.env.NODE_ENV !== "production";

const GA = !!GA_ID;
const YM = !!YM_ID;

// Внешняя аналитика (GA4, Яндекс Метрика): домены разрешаем, только если счётчик включён.
const extScripts = [...(GA ? ["https://www.googletagmanager.com"] : []), ...(YM ? ["https://mc.yandex.ru", "https://yastatic.net"] : [])];
const extConnect = [
  ...(GA ? ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"] : []),
  ...(YM ? ["https://mc.yandex.ru", "https://mc.yandex.com", "wss://mc.yandex.ru"] : []),
];
const ext = (list: string[]) => (list.length ? ` ${list.join(" ")}` : "");

// Content-Security-Policy: страница грузит скрипты, стили и картинки только с нашего домена.
// 'unsafe-inline' для скриптов нужен Next.js (встроенные данные страницы); eval — только в dev.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${ext(extScripts)}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}${ext(extConnect)}`,
  ...(YM ? ["frame-src blob: https://mc.yandex.ru https://mc.yandex.com"] : []),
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
