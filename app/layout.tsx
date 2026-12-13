import type { Metadata, Viewport } from "next";
import { AnalyticsInit } from "@/components/AnalyticsInit";
import { ExternalAnalytics } from "@/components/ExternalAnalytics";
import { LocaleProvider } from "@/components/LocaleProvider";
import { OG_LOCALE } from "@/lib/i18n";
import { getLocale, getServerCopy } from "@/lib/locale.server";
import "@fontsource-variable/manrope/index.css"; // шрифт из пакета: сборка не зависит от Google Fonts
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, copy] = await Promise.all([getLocale(), getServerCopy()]);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: copy.meta.title,
    description: copy.meta.description,
    openGraph: { title: copy.meta.title, description: copy.meta.description, locale: OG_LOCALE[locale], type: "website" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF8F6",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="flex min-h-dvh flex-col font-sans">
        <LocaleProvider locale={locale}>
          <AnalyticsInit />
          <ExternalAnalytics />
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
