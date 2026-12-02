import type { Metadata, Viewport } from "next";
import { AnalyticsInit } from "@/components/AnalyticsInit";
import { copy } from "@/lib/copy.ru";
import "@fontsource-variable/manrope/index.css"; // шрифт из пакета: сборка не зависит от Google Fonts
import "./globals.css";


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: copy.meta.title,
  description: copy.meta.description,
  openGraph: { title: copy.meta.title, description: copy.meta.description, locale: "ru_RU", type: "website" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAF8F6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="flex min-h-dvh flex-col font-sans">
        <AnalyticsInit />
        {children}
      </body>
    </html>
  );
}
