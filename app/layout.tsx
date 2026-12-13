import type { Metadata, Viewport } from "next";
import { AnalyticsInit } from "@/components/AnalyticsInit";
import { LangProvider } from "@/components/LangProvider";
import { ThirdPartyAnalytics } from "@/components/ThirdPartyAnalytics";
import { getServerCopy } from "@/lib/i18n.server";
import "@fontsource-variable/manrope/index.css"; // шрифт из пакета: сборка не зависит от Google Fonts
import "./globals.css";


export async function generateMetadata(): Promise<Metadata> {
  const { lang, copy } = await getServerCopy();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: copy.meta.title,
    description: copy.meta.description,
    openGraph: { title: copy.meta.title, description: copy.meta.description, locale: lang === "kk" ? "kk_KZ" : "ru_RU", type: "website" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF8F6",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getServerCopy();
  return (
    <html lang={lang}>
      <body className="flex min-h-dvh flex-col font-sans">
        <AnalyticsInit />
        <LangProvider lang={lang}>
          {children}
          <ThirdPartyAnalytics />
        </LangProvider>
      </body>
    </html>
  );
}
