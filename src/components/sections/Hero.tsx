"use client";

import { ArrowRight2, Map1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useStageSection } from "@/hooks/use-stage-section";
import { gsap, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { live, useExperience } from "@/stores/experience";
import { Button } from "../ui/Button";

export function Hero() {
  const t = useTranslations("hero");
  const ref = useRef<HTMLElement>(null);
  const ready = useExperience((s) => s.status === "ready");
  useStageSection(ref, "hero");
  useGSAP(() => {
    gsap.to(live, { hero: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top top", end: "bottom top", scrub: true } });
    gsap.to("[data-hero-copy]", { opacity: 0, y: -60, ease: "none", scrollTrigger: { trigger: ref.current, start: "20% top", end: "75% top", scrub: true } });
  }, { scope: ref });

  return (
    <section ref={ref} id="home" className="relative h-[130svh]">
      <div className="sticky top-0 flex h-svh flex-col justify-end overflow-hidden">
        {/* Until the live scene is up the heading is type on the page. Then the same words stand in the sky behind the summits. */}
        <h1 className={`display-tight pointer-events-none absolute inset-x-0 top-[13svh] text-center text-colossal text-ink transition-opacity duration-1000 max-lg:top-[17svh] ${ready ? "opacity-0" : ""}`}>{t("title")}</h1>
        <div className="veil-bottom pointer-events-none absolute inset-x-0 bottom-0 h-[62%]" aria-hidden="true" />
        <div data-hero-copy className="gutter relative flex items-end justify-between gap-10 pb-[clamp(2rem,6svh,4.5rem)]">
          <div>
            <p className="display-wide text-title text-jade" lang="en">{t("subtitle")}</p>
            <p className="mt-3 max-w-[34ch] text-lead text-ink">{t("line1")}<br />{t("line2")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button onClick={() => scrollToTarget("explore", 3.2)}>{t("start")}<ArrowRight2 size={18} variant="Bulk" color="currentColor" /></Button>
              <Button variant="ghost" onClick={() => scrollToTarget("map", 3.6)}><Map1 size={18} variant="Bulk" color="currentColor" />{t("openMap")}</Button>
            </div>
          </div>
          <div className="hidden shrink-0 items-center gap-4 text-small text-ink-soft md:flex">
            {t("scroll")}
            <span aria-hidden="true" className="relative block h-16 w-px overflow-hidden bg-line"><span className="drop absolute inset-x-0 top-0 h-1/2 bg-jade" /></span>
          </div>
        </div>
      </div>
    </section>
  );
}
