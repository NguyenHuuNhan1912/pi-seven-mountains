"use client";

import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { mountains, route } from "@/data/mountains";
import { RouteProfile } from "@/features/journey/RouteProfile";
import { useStageSection } from "@/hooks/use-stage-section";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { live, useExperience } from "@/stores/experience";
import { ButtonLink } from "../ui/Button";
import { Photograph } from "../ui/Photograph";
import { RevealTitle } from "../ui/RevealTitle";

const LAST = route.order.length - 1;

export function Journey() {
  const t = useTranslations();
  const locale = useLocale();
  const ref = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const stop = useExperience((s) => (s.mode === "journey" ? s.stop : 0));
  useStageSection(ref, "journey");

  useGSAP(() => {
    trigger.current = ScrollTrigger.create({
      trigger: track.current, start: "top top", end: "bottom bottom",
      onUpdate: ({ progress }) => {
        live.journey = progress;
        const next = Math.round(progress * LAST);
        const s = useExperience.getState();
        if (s.mode === "journey" && s.stop !== next) s.set({ stop: next });
      },
    });
  }, { scope: ref });

  // Arriving mid-route, by a link or a restored scroll position, starts at the right stop.
  const here = useExperience((s) => s.mode === "journey");
  useEffect(() => {
    if (here) useExperience.getState().set({ stop: Math.round(live.journey * LAST) });
  }, [here]);

  const slug = route.order[stop];
  const next = route.order[stop + 1];
  const left = stop % 2 === 0;
  const pick = (i: number) => { const s = trigger.current; if (s) scrollToTarget(s.start + ((s.end - s.start) * i) / LAST, 2.2); };

  return (
    <section ref={ref} id="journey" className="relative" aria-labelledby="journey-title">
      <div className="gutter relative flex min-h-[70svh] flex-col justify-end pb-[12svh]">
        <div className="absolute inset-0 [background:linear-gradient(180deg,transparent,rgb(var(--scrim)/0.6)_50%,transparent)]" aria-hidden="true" />
        <RevealTitle id="journey-title" className="display relative max-w-[14ch] text-section">{t("journey.title")}</RevealTitle>
        <p className="relative mt-5 max-w-[44ch] text-lead text-ink-soft">{t("journey.intro")}</p>
      </div>
      <div ref={track} style={{ height: `${LAST * 115 + 100}svh` }}>
        <div className="sticky top-0 flex h-svh flex-col justify-end overflow-hidden pb-6">
          <div className={`${left ? "veil-left left-0" : "veil-right right-0"} absolute inset-y-0 hidden w-1/2 lg:block`} aria-hidden="true" />
          <div className="veil-bottom absolute inset-x-0 bottom-0 h-3/4 lg:h-1/3" aria-hidden="true" />
          <AnimatePresence mode="wait">
            <motion.article
              key={slug} initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.55, ease: [0.22, 0.8, 0.2, 1] }}
              className={`gutter relative w-full lg:my-auto lg:w-[max(40%,33rem)] ${left ? "" : "lg:self-end"}`}
            >
              <p className="text-small text-jade">{t("journey.stage", { n: String(stop + 1) })}</p>
              <h3 className="display mt-1 text-[clamp(2rem,4vw,4rem)] leading-[1.15]">{t(`m.${slug}.name`)}</h3>
              <div className="mt-4 grid gap-6 sm:grid-cols-[1fr_9.5rem]">
                <div>
                  <p className="text-ink-soft">{t(`m.${slug}.summary`)}</p>
                  <p className="mt-4 text-small text-muted">{t("journey.places")}</p>
                  <ul className="mt-1 text-small leading-7">{(["h1", "h2", "h3"] as const).map((h) => <li key={h}>{t(`m.${slug}.${h}`)}</li>)}</ul>
                </div>
                <Photograph id={mountains[slug].photo} sizes="(min-width: 640px) 160px, 100vw" frame="aspect-3/4" caption={false} className="max-sm:hidden" />
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                <ButtonLink href={`/mountains/${slug}`} variant="ghost">{t("journey.explore", { name: t(`m.${slug}.name`) })}</ButtonLink>
                <p className="text-small text-ink-soft">{next ? t("journey.toNext", { km: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(route.legsKm[stop]), name: t(`m.${next}.name`) }) : t("journey.end")}</p>
              </div>
            </motion.article>
          </AnimatePresence>
          <div className="gutter relative mt-6 lg:mt-0"><RouteProfile stop={stop} onPick={pick} /></div>
        </div>
      </div>
      <div className="h-[30svh]" />
    </section>
  );
}
