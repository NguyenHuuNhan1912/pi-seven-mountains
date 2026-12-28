"use client";

import { ArrowLeft2, ArrowRight2, Refresh2 } from "iconsax-reactjs";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { mountains, mountainSlugs, type MountainSlug } from "@/data/mountains";
import { useStageSection } from "@/hooks/use-stage-section";
import { useTerrainPointer } from "@/hooks/use-terrain-pointer";
import { useExperience } from "@/stores/experience";
import { ButtonLink } from "../ui/Button";
import { Counter } from "../ui/Counter";
import { Photograph } from "../ui/Photograph";
import { RevealTitle } from "../ui/RevealTitle";

const ease = [0.22, 0.8, 0.2, 1] as const;

function Facts({ slug }: { slug: MountainSlug }) {
  const t = useTranslations();
  const m = mountains[slug];
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-6 pb-6 pt-1">
      <div>
        <p className="text-small text-jade">{m.hanViet}</p>
        <p className="mt-2 max-w-[44ch] text-[0.98rem] leading-relaxed text-ink-soft">{t(`m.${slug}.summary`)}</p>
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-small">
          <div><dt className="text-muted">{t("mountains.elevation")}</dt><dd className="display-wide text-[1.5rem] leading-tight"><Counter value={m.elevation} /> m</dd></div>
          <div className="max-w-[24ch]"><dt className="text-muted">{t("mountains.commune")}</dt><dd className="mt-1">{t(`m.${slug}.commune`)}</dd></div>
        </dl>
        <ButtonLink href={`/mountains/${slug}`} className="mt-5">{t("common.viewDetail")}</ButtonLink>
      </div>
      <Photograph id={m.photo} sizes="180px" frame="aspect-3/4 w-28 xl:w-36" caption={false} className="hidden sm:block" />
    </div>
  );
}

export function Mountains() {
  const t = useTranslations();
  const ref = useRef<HTMLElement>(null);
  const { focus, hover, set } = useExperience();
  const pointer = useTerrainPointer();
  useStageSection(ref, "mountains");
  const step = (d: number) => {
    const i = focus ? mountainSlugs.indexOf(focus) : d > 0 ? -1 : 0;
    set({ focus: mountainSlugs[(i + d + 7) % 7] });
  };

  return (
    <section ref={ref} id="explore" className="relative min-h-[140svh]" aria-labelledby="explore-title">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0" {...pointer} />
        <div className="veil-left pointer-events-none absolute inset-y-0 left-0 hidden w-[58%] lg:block" aria-hidden="true" />
        <div className="veil-bottom pointer-events-none absolute inset-x-0 bottom-0 h-3/4 lg:hidden" aria-hidden="true" />

        <div className="gutter pointer-events-none relative flex h-full flex-col justify-end pb-6 pt-22 lg:w-[max(46%,36rem)] lg:justify-center lg:pb-10">
          <RevealTitle id="explore-title" className="display text-[clamp(2rem,3.1vw,3.3rem)] leading-[1.15]">{t("mountains.title")}</RevealTitle>
          <p className="mt-2 max-w-[42ch] text-ink-soft max-lg:hidden">{t("mountains.intro")}</p>

          {/* Desktop: one list that opens in place. */}
          <ul className="pointer-events-auto mt-5 hidden lg:block">
            {mountainSlugs.map((slug) => {
              const open = focus === slug;
              return (
                <li key={slug} className="border-t border-line last:border-b">
                  <button
                    type="button" aria-expanded={open} onClick={() => set({ focus: open ? null : slug })}
                    onPointerEnter={() => set({ hover: slug })} onPointerLeave={() => set({ hover: null })} onFocus={() => set({ hover: slug })} onBlur={() => set({ hover: null })}
                    className={`flex w-full items-baseline justify-between gap-6 py-[clamp(0.3rem,0.9svh,0.7rem)] text-left transition-[color,padding] duration-500 ease-land ${open || hover === slug ? "pl-3 text-jade" : focus ? "text-muted" : "text-ink"}`}
                  >
                    <span className="display text-[clamp(1.15rem,2.5svh,1.55rem)] leading-snug">{t(`m.${slug}.name`)}</span>
                    <span className="text-small text-muted">{t(`m.${slug}.epithet`)}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden pl-3"><Facts slug={slug} /></motion.div>}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>

          {/* Small screens: names scroll sideways, facts sit under them. */}
          <div className="pointer-events-auto lg:hidden">
            <ul className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none]" data-lenis-prevent>
              {mountainSlugs.map((slug) => (
                <li key={slug} className="snap-start"><button type="button" aria-pressed={focus === slug} onClick={() => set({ focus: focus === slug ? null : slug })} className="display-wide min-h-11 whitespace-nowrap border-b-2 border-line px-2 text-[1.15rem] aria-pressed:border-jade aria-pressed:text-jade">{t(`m.${slug}.name`)}</button></li>
              ))}
            </ul>
            <AnimatePresence mode="wait">
              <motion.div key={focus ?? "none"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                {focus ? <Facts slug={focus} /> : <p className="pb-6 text-ink-soft">{t("mountains.intro")}</p>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="gutter absolute bottom-8 right-0 hidden items-center gap-2 lg:flex">
          {focus ? (
            <button type="button" onClick={() => set({ focus: null })} className="mr-3 flex min-h-11 items-center gap-2 text-small transition-colors hover:text-jade"><Refresh2 size={18} variant="Bulk" color="currentColor" />{t("common.overview")}</button>
          ) : <p className="mr-3 text-small text-ink-soft">{t("mountains.hint")}</p>}
          <button type="button" aria-label={t("common.previous")} onClick={() => step(-1)} className="grid size-11 place-items-center rounded-full border border-ink/30 transition-colors hover:border-jade hover:text-jade"><ArrowLeft2 size={18} variant="Bulk" color="currentColor" /></button>
          <button type="button" aria-label={t("common.next")} onClick={() => step(1)} className="grid size-11 place-items-center rounded-full border border-ink/30 transition-colors hover:border-jade hover:text-jade"><ArrowRight2 size={18} variant="Bulk" color="currentColor" /></button>
        </div>
      </div>
    </section>
  );
}
