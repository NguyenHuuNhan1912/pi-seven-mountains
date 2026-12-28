import type { MetadataRoute } from "next";
import { mountainSlugs } from "@/data/mountains";
import { htmlLang, locales } from "@/i18n/config";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...mountainSlugs.map((s) => `/mountains/${s}`), "/credits"].flatMap((path) =>
    locales.map((l) => ({ url: `${SITE_URL}/${l}${path}`, alternates: { languages: Object.fromEntries(locales.map((x) => [htmlLang[x], `${SITE_URL}/${x}${path}`])) } })),
  );
}
