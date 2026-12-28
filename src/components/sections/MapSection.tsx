"use client";

import { Add, Minus, Pause, Play, Refresh2 } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { route } from "@/data/mountains";
import terrain from "@/data/terrain.json";
import { useMedia } from "@/hooks/use-media";
import { useStageSection } from "@/hooks/use-stage-section";
import { useTerrainPointer } from "@/hooks/use-terrain-pointer";
import { useExperience } from "@/stores/experience";
import { bridge } from "@/three/lib/bridge";
import { Button } from "../ui/Button";
import { RevealTitle } from "../ui/RevealTitle";

const STOP_MS = 5600;

export function MapSection() {
  const t = useTranslations();
  const locale = useLocale();
  const ref = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const { focus, touring, stop, set } = useExperience();
  const pointer = useTerrainPointer();
  const touch = useMedia("(pointer: coarse)");
  useStageSection(ref, "map");

  useEffect(() => {
    bridge.surface = surface.current;
    return () => { bridge.surface = null; };
  }, []);

  useEffect(() => {
    if (!touring) return;
    const id = setTimeout(() => {
      if (stop >= route.order.length - 1) set({ touring: false, focus: null });
      else set({ stop: stop + 1, focus: route.order[stop + 1] });
    }, STOP_MS);
    return () => clearTimeout(id);
  }, [touring, stop, set]);

  const tour = () => (touring ? set({ touring: false }) : set({ touring: true, stop: 0, focus: route.order[0] }));
  const round = "grid size-11 place-items-center rounded-full border border-ink/30 bg-ground/50 transition-colors hover:border-jade hover:text-jade";

  return (
    <section ref={ref} id="map" className="relative min-h-[140svh]" aria-labelledby="map-title">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={surface} data-map-surface className="absolute inset-0 cursor-grab active:cursor-grabbing" {...pointer} />
        <div className="gutter pointer-events-none absolute inset-x-0 top-0 pb-40 pt-24 veil-top lg:[background:radial-gradient(42%_50%_at_14%_48%,rgb(var(--scrim)/0.62),transparent)]">
          <RevealTitle id="map-title" className="display text-[clamp(2rem,3.1vw,3.3rem)] leading-[1.15]">{t("map.title")}</RevealTitle>
          <p className="mt-2 max-w-[46ch] text-ink-soft">{t("map.intro", { factor: new Intl.NumberFormat(locale).format(terrain.exaggeration) })}</p>
        </div>

        <div className="absolute right-[clamp(1.25rem,4.2vw,5rem)] top-1/2 flex -translate-y-1/2 flex-col items-center gap-2">
          <div className="mb-3 grid justify-items-center gap-1 text-small" role="img" aria-label={t("map.north")}>
            <div ref={(el) => { bridge.compass = el; }}><svg width="26" height="34" viewBox="0 0 26 34"><path d="M13 1 22 30 13 24Z" fill="var(--jade)" /><path d="M13 1 4 30 13 24Z" fill="none" stroke="var(--jade)" strokeLinejoin="round" /></svg></div>
            {t("map.north")}
          </div>
          <button type="button" className={round} aria-label={t("map.zoomIn")} onClick={() => bridge.zoom?.(0.72)}><Add size={20} variant="Bulk" color="currentColor" /></button>
          <button type="button" className={round} aria-label={t("map.zoomOut")} onClick={() => bridge.zoom?.(1.38)}><Minus size={20} variant="Bulk" color="currentColor" /></button>
          <button type="button" className={round} aria-label={t("map.reset")} onClick={() => { set({ focus: null, touring: false }); bridge.reset?.(); }}><Refresh2 size={20} variant="Bulk" color="currentColor" /></button>
        </div>

        <div className="gutter veil-bottom pointer-events-none absolute inset-x-0 bottom-0 pb-6 pt-24">
          <div className="pointer-events-auto flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <Button onClick={tour} className="self-start">{touring ? <Pause size={18} variant="Bulk" color="currentColor" /> : <Play size={18} variant="Bulk" color="currentColor" />}{t(touring ? "map.stopTour" : "map.tour")}</Button>
            <ul aria-label={t("map.pick")} className="-mx-5 flex overflow-x-auto px-5 [scrollbar-width:none]" data-lenis-prevent>
              {route.order.map((slug, i) => (
                <li key={slug} className="flex items-center">
                  {i > 0 && <span aria-hidden="true" className={`h-px w-4 xl:w-6 ${touring && i <= stop ? "bg-jade" : "bg-ink/25"}`} />}
                  <button type="button" aria-pressed={focus === slug} onClick={() => set({ focus: slug, touring: false })} onPointerEnter={() => set({ hover: slug })} onPointerLeave={() => set({ hover: null })} className="min-h-11 whitespace-nowrap px-2 text-small transition-colors hover:text-jade aria-pressed:text-jade">{t(`m.${slug}.name`)}</button>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-x-8 gap-y-1 text-small text-ink-soft">
            <p>{t("map.disclaimer")}</p>
            <p>{t(touch ? "map.controlsTouch" : "map.controls")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
