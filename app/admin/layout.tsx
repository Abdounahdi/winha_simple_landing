import type { Metadata, Viewport } from "next";
import { Baloo_Bhaijaan_2, Rubik } from "next/font/google";
import { I18nProvider } from "@/components/admin/I18n";
import { getAdminLang } from "@/lib/admin/lang";
import "@/styles/admin.scss";

// The backoffice is its own root layout: no site header, intro or language prefix.
const display = Baloo_Bhaijaan_2({ subsets: ["latin", "arabic"], weight: ["600", "800"], variable: "--font-display", display: "swap" });
const body = Rubik({ subsets: ["latin", "arabic"], weight: ["400", "500", "700"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Winha Backoffice", template: "%s · Winha Backoffice" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a1748", width: "device-width", initialScale: 1 };

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getAdminLang();
  return (
    <html lang={lang} className={`${display.variable} ${body.variable}`}>
      <body>
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
