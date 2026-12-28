"use client";

import { useLocale } from "next-intl";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

export function Counter({ value }: { value: number }) {
  const locale = useLocale();
  const ref = useRef<HTMLSpanElement>(null);
  const text = new Intl.NumberFormat(locale).format(value);
  useGSAP(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = { v: 0 };
    const format = new Intl.NumberFormat(locale);
    gsap.to(n, { v: value, duration: 1.6, ease: "power3.out", onUpdate: () => { el.textContent = format.format(Math.round(n.v)); }, scrollTrigger: { trigger: el, start: "top 95%", once: true } });
  }, { dependencies: [value, locale], revertOnUpdate: true });
  return <span className="tnum"><span ref={ref} aria-hidden="true">{text}</span><span className="sr-only">{text}</span></span>;
}
