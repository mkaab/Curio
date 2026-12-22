import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { PWARegister } from "@/components/PWARegister";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import TranslationProvider from "@/lib/i18n/client";
import { getServerTranslation } from "@/lib/i18n/server";

const cormorantGaramond = Cormorant_Garamond({
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  subsets: ["latin"],
});

const jost = Jost({
  weight: ["300", "400", "500", "600"],
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://curiopk.com"),
  title: "Curio | Preloved Fashion Marketplace",
  description: "Curated preloved fashion and lifestyle marketplace in Pakistan.",
  manifest: "/manifest.json",
  openGraph: {
    title: "Curio | Preloved Fashion Marketplace",
    description: "Curated preloved fashion and lifestyle marketplace in Pakistan.",
    url: "https://curiopk.com",
    siteName: "Curio",
    locale: "en_PK",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Curio | Preloved Fashion",
    description: "Curated preloved fashion and lifestyle marketplace in Pakistan.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Curio",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale } = await getServerTranslation();

  return (
    <html
      lang={locale}
      className={`${jost.variable} ${cormorantGaramond.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <PWARegister />
        <AnalyticsTracker />
        <TranslationProvider defaultLocale={locale}>
          {children}
        </TranslationProvider>
      </body>
    </html>
  );
}
