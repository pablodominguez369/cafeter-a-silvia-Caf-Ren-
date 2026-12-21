import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { fontVariables } from "../fonts";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CookieConsent } from "@/components/site/CookieConsent";
import { RevealObserver } from "@/components/site/RevealObserver";
import { LocalBusinessJsonLd } from "@/components/site/LocalBusinessJsonLd";
import "../globals.css";

export const revalidate = 300;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: { default: t("defaultTitle"), template: `%s · Café René` },
    description: t("defaultDescription"),
    applicationName: "Café René",
    formatDetection: { telephone: false },
    icons: { icon: "/icon.png", apple: "/apple-icon.png" },
  };
}

export const viewport: Viewport = {
  themeColor: "#2a3122",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Without JavaScript, scroll-reveal content must be visible from the start. */}
        <noscript>
          <style>
            {
              "[data-reveal],[data-reveal=stagger]>*,[data-reveal=image]>*,[data-reveal=image] img{opacity:1!important;transform:none!important;clip-path:none!important}.reveal-line{transform:none!important}"
            }
          </style>
        </noscript>
      </head>
      <body className="flex min-h-dvh flex-col">
        <div aria-hidden className="scroll-progress pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 bg-gold-400" />
        <NextIntlClientProvider>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <CookieConsent />
          <RevealObserver />
        </NextIntlClientProvider>
        <LocalBusinessJsonLd locale={locale as Locale} />
      </body>
    </html>
  );
}
