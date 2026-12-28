"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";
import { useStageSection } from "@/hooks/use-stage-section";
import { gsap, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { live } from "@/stores/experience";
import { Button } from "../ui/Button";
import { RevealTitle } from "../ui/RevealTitle";

export function Final() {
  const t = useTranslations("final");
  const ref = useRef<HTMLElement>(null);
  useStageSection(ref, "final");
  useGSAP(() => { gsap.to(live, { final: 1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom bottom", scrub: true } }); }, { scope: ref });
  return (
    <section ref={ref} id="about" className="relative h-[150svh]" aria-labelledby="final-title">
      <div className="sticky top-0 flex h-svh flex-col justify-between overflow-hidden pb-[8svh] pt-[15svh]">
        <div className="pointer-events-none absolute inset-x-0 top-0 veil-top h-2/3" aria-hidden="true" />
        <div className="veil-bottom pointer-events-none absolute inset-x-0 bottom-0 h-1/2" aria-hidden="true" />
        <h2 id="final-title" lang="en" className="gutter display-tight relative text-center text-[clamp(2.1rem,7.6vw,9rem)] leading-[1.08]">
          <RevealTitle as="p">{t("title1")}</RevealTitle>
          <RevealTitle as="p">{t("title2")}</RevealTitle>
        </h2>
        <div className="gutter relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
          <p className="max-w-[40ch] text-lead">{t("line1")}<br />{t("line2")}</p>
          <Button onClick={() => scrollToTarget("explore", 3.4)}>{t("cta")}</Button>
        </div>
      </div>
    </section>
  );
}
