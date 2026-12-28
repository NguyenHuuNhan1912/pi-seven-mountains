export const locales = ["vi", "en", "zh", "ja", "ko", "es", "fr", "de", "pt", "th"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "vi";
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** Each language is written in its own script, so people can find theirs. */
export const localeNames: Record<Locale, string> = {
  vi: "Tiếng Việt",
  en: "English",
  zh: "简体中文",
  ja: "日本語",
  ko: "한국어",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  th: "ภาษาไทย",
};

export const htmlLang: Record<Locale, string> = { vi: "vi", en: "en", zh: "zh-Hans", ja: "ja", ko: "ko", es: "es", fr: "fr", de: "de", pt: "pt", th: "th" };

/** Extra families for scripts that Be Vietnam Pro does not cover. Loaded only on those locales. */
export const scriptFonts: Partial<Record<Locale, string>> = {
  zh: "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400..600&display=swap",
  ja: "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..600&display=swap",
  ko: "https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400..600&display=swap",
  th: "https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400..600&display=swap",
};

export const isLocale = (value: string | undefined): value is Locale => locales.includes(value as Locale);
