"use client";

import { CloseCircle, HamburgerMenu } from "iconsax-reactjs";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { LanguageSwitcher } from "@/features/localization/LanguageSwitcher";
import { ThemeToggle } from "@/features/theme/ThemeToggle";
import { Link, usePathname } from "@/i18n/routing";
import { lockScroll, scrollToTarget } from "@/lib/scroll";
import { Skyline } from "../ui/Skyline";

const items = [["home", "home"], ["explore", "explore"], ["map", "map"], ["culture", "culture"], ["gallery", "gallery"], ["about", "about"]] as const;
/** Sections without an entry of their own light up the nearest one. */
const sections: Record<string, string> = { home: "home", explore: "explore", map: "map", journey: "explore", culture: "culture", discover: "culture", gallery: "gallery", about: "about" };

export function Header() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [active, setActive] = useState("home");
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const home = pathname === "/";

  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(sections[e.target.id]); }), { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(sections).forEach((id) => { const el = document.getElementById(id); if (el) seen.observe(el); });
    // Over opaque sections the bar needs its own ground.
    const covers = document.querySelectorAll("[data-opaque]");
    const under = new Set<Element>();
    const cover = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? under.add(e.target) : under.delete(e.target))); setSolid(under.size > 0); }, { rootMargin: "0px 0px -92% 0px" });
    covers.forEach((c) => cover.observe(c));
    return () => { seen.disconnect(); cover.disconnect(); };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const button = toggle.current;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", key);
    return () => { lockScroll(false); document.removeEventListener("keydown", key); button?.focus(); };
  }, [open]);

  const go = (id: string) => (e: MouseEvent) => {
    setOpen(false);
    if (home) { e.preventDefault(); lockScroll(false); scrollToTarget(id); history.replaceState(null, "", `#${id}`); }
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${solid || open ? "bg-ground/92 backdrop-blur-md" : ""}`}>
      <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 transition-opacity duration-500 [background:linear-gradient(180deg,rgb(var(--scrim)/0.8),transparent)] ${solid || open ? "opacity-0" : home && active === "home" ? "opacity-60" : ""}`} />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-jade focus:px-4 focus:py-2 focus:text-on-jade">{t("skip")}</a>
      <div className="gutter flex h-18 items-center justify-between gap-6">
        <Link href="/" onClick={go("home")} className="group flex items-center gap-3" aria-label="Thất Sơn">
          <Skyline className="h-5 w-14 text-jade" />
          <span className="display-wide text-[1.3rem] leading-none">Thất Sơn</span>
        </Link>
        <nav aria-label="Thất Sơn" className="hidden lg:block">
          <ul className="flex gap-8 text-small">
            {items.map(([key, id]) => (
              <li key={key}><Link href={`/#${id}`} onClick={go(id)} aria-current={home && active === id ? "true" : undefined} className="link-line py-2 text-ink aria-[current]:text-jade">{t(key)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="menu" aria-label={t(open ? "close" : "menu")} onClick={() => setOpen(!open)} className="grid size-11 place-items-center lg:hidden">
            {open ? <CloseCircle size={24} variant="Bulk" color="currentColor" /> : <HamburgerMenu size={24} variant="Bulk" color="currentColor" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav id="menu" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.6, ease: [0.22, 0.8, 0.2, 1] }} className="gutter absolute inset-x-0 top-18 h-[calc(100dvh-4.5rem)] overflow-y-auto bg-ground pt-8 lg:hidden">
            <ul>
              {items.map(([key, id]) => (
                <li key={key} className="border-b border-line"><Link href={`/#${id}`} onClick={go(id)} className="display block py-4 text-title">{t(key)}</Link></li>
              ))}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
