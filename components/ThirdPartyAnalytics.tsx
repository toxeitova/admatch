"use client";
// Google Analytics 4 и Яндекс Метрика. Включаются, только если в окружении заданы
// NEXT_PUBLIC_GA_ID (G-XXXXXXX) и/или NEXT_PUBLIC_YM_ID (номер счётчика).
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useLang } from "./LangProvider";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const YM_ID = process.env.NEXT_PUBLIC_YM_ID ?? "";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    ym?: (id: number, action: string, ...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** Просмотры страниц в Метрике при переходах внутри сайта (GA4 считает их сам). */
function YandexPageViews() {
  const pathname = usePathname();
  const search = useSearchParams();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false; // первый просмотр Метрика уже засчитала при загрузке
      return;
    }
    const q = search.toString();
    window.ym?.(Number(YM_ID), "hit", `${pathname}${q ? `?${q}` : ""}`);
  }, [pathname, search]);
  return null;
}

export function ThirdPartyAnalytics() {
  const lang = useLang();

  // язык интерфейса — свойство пользователя в GA4 и параметр визита в Метрике
  useEffect(() => {
    window.gtag?.("set", "user_properties", { site_lang: lang });
    window.ym?.(Number(YM_ID), "params", { site_lang: lang });
  }, [lang]);

  return (
    <>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{user_properties:{site_lang:'${lang}'}});`}
          </Script>
        </>
      )}
      {YM_ID && (
        <>
          <Script id="ym-init" strategy="afterInteractive">
            {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${Number(YM_ID)},"init",{clickmap:true,trackLinks:true,accurateTrackBounce:true,webvisor:true,params:{site_lang:"${lang}"}});`}
          </Script>
          <Suspense fallback={null}>
            <YandexPageViews />
          </Suspense>
        </>
      )}
    </>
  );
}
