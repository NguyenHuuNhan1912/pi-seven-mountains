import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Header } from "@/components/navigation/Header";
import { InlineScript } from "@/components/layout/InlineScript";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { StageHost } from "@/components/layout/StageHost";
import { Cursor } from "@/components/ui/Cursor";
import { ScrollBar } from "@/components/ui/ScrollBar";
import { htmlLang, isLocale, locales, scriptFonts } from "@/i18n/config";
import { SITE_URL, STORAGE_THEME } from "@/lib/site";
import "@/styles/globals.css";

const sans = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600"], variable: "--font-be-vietnam" });

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#07110f",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("title"), template: "%s | Thất Sơn" },
    description: t("description"),
    alternates: { canonical: `/${locale}`, languages: { ...Object.fromEntries(locales.map((l) => [htmlLang[l], `/${l}`])), "x-default": "/vi" } },
    openGraph: { type: "website", siteName: "Thất Sơn", title: t("title"), description: t("tagline"), locale: htmlLang[locale], images: [{ url: "/stage/og.jpg", width: 1200, height: 630, alt: t("tagline") }] },
    twitter: { card: "summary_large_image", title: t("title"), description: t("tagline"), images: ["/stage/og.jpg"] },
  };
}

const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(STORAGE_THEME)});if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { culture: _c, credits: _r, footer: _f, meta: _m, notFound: _n, detail: _d, ...client } = await getMessages();
  const fonts = scriptFonts[locale];
  return (
    <html lang={htmlLang[locale]} data-theme="dark" className={sans.variable} suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
        {fonts && <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />}
        {fonts && <link rel="stylesheet" href={fonts} precedence="default" />}
      </head>
      <body>
        <NextIntlClientProvider messages={client}>
          <SmoothScroll />
          <StageHost />
          <Header />
          <main id="main" className="relative z-10">{children}</main>
          <Cursor />
          <ScrollBar />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
