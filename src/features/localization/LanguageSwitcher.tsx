"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Flag } from "@/components/ui/Flag";
import { htmlLang, LOCALE_COOKIE, localeNames, locales } from "@/i18n/config";
import { Link, usePathname } from "@/i18n/routing";

export function LanguageSwitcher() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("nav");

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button type="button" aria-expanded={open} aria-controls="languages" aria-label={`${t("language")}: ${localeNames[locale]}`} onClick={() => setOpen(!open)} className="flex h-11 items-center gap-2 rounded-full px-2 text-small transition-colors hover:text-jade">
        <span className="hidden sm:inline">{localeNames[locale]}</span>
        <Flag locale={locale} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            id="languages"
            initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }} animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)" }} exit={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.35, ease: [0.22, 0.8, 0.2, 1] }}
            className="absolute right-0 top-13 grid w-84 max-w-[calc(100vw-2.5rem)] grid-cols-2 gap-x-2 rounded-2xl bg-raised p-3 shadow-(--lift)"
          >
            {locales.map((l) => (
              <li key={l}>
                <Link
                  href={pathname} locale={l} lang={htmlLang[l]} scroll={false} aria-current={l === locale ? "true" : undefined}
                  onClick={() => { document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; SameSite=Lax`; setOpen(false); }}
                  className="flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-small text-ink-soft transition-colors hover:bg-jade/10 hover:text-jade aria-[current]:bg-jade/12 aria-[current]:font-medium aria-[current]:text-jade"
                >
                  {localeNames[l]}
                  <Flag locale={l} />
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
