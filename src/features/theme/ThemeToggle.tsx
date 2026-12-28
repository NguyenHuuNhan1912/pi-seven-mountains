"use client";

import { Moon, Sun1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { STORAGE_THEME } from "@/lib/site";
import { useExperience, type Theme } from "@/stores/experience";

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  useExperience.getState().set({ theme });
}

export function ThemeToggle() {
  const t = useTranslations("nav");
  const theme = useExperience((s) => s.theme);
  useEffect(() => apply(document.documentElement.dataset.theme === "light" ? "light" : "dark"), []);

  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(STORAGE_THEME, next); } catch { /* private mode: the choice lasts for this visit */ }
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply(next);
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(() => flushSync(() => apply(next))).ready.then(
      () => document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 900, easing: "cubic-bezier(0.22, 0.8, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
      () => undefined,
    );
  };
  const Icon = theme === "dark" ? Sun1 : Moon;
  return (
    <button type="button" onClick={toggle} aria-label={t(theme === "dark" ? "toLight" : "toDark")} className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:text-jade">
      <Icon size={22} variant="Bulk" color="currentColor" />
    </button>
  );
}
