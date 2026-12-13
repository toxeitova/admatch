"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect, useRef } from "react";
import { GA_ID, YM_ID, isTrackedPath } from "@/lib/externalAnalytics";

/**
 * Подключает GA4 и Яндекс Метрику, если заданы NEXT_PUBLIC_GA_ID / NEXT_PUBLIC_YM_ID.
 * GA4 сам считает переходы между страницами (Enhanced measurement → «Page changes based on browser history»).
 * Метрике переходы внутри сайта передаём сами (hit), см. YmPageViews.
 */
export function ExternalAnalytics() {
  const pathname = usePathname();
  if ((!GA_ID && !YM_ID) || !isTrackedPath(pathname)) return null;
  return (
    <>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {YM_ID && (
        <>
          <Script id="ym-init" strategy="afterInteractive">
            {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js","ym");ym(${YM_ID},"init",{defer:true,clickmap:true,trackLinks:true,accurateTrackBounce:true});`}
          </Script>
          <Suspense fallback={null}>
            <YmPageViews id={YM_ID} />
          </Suspense>
        </>
      )}
    </>
  );
}

/** Метрика с defer:true не считает просмотры сама — отправляем hit при каждом переходе. */
function YmPageViews({ id }: { id: number }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const prev = useRef<string | null>(null);
  useEffect(() => {
    const url = pathname + (search ? `?${search}` : "");
    const referer = prev.current ? window.location.origin + prev.current : document.referrer;
    prev.current = url;
    window.ym?.(id, "hit", window.location.origin + url, { referer, title: document.title });
  }, [id, pathname, search]);
  return null;
}
