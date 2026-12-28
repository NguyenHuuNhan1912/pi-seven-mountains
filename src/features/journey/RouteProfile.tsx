"use client";

import { useTranslations } from "next-intl";
import { Fragment, useEffect, useRef } from "react";
import { route } from "@/data/mountains";
import { gsap } from "@/lib/gsap";
import { live } from "@/stores/experience";

const W = 1000;
const H = 90;
const top = Math.max(...route.profile);
const n = route.profile.length - 1;
const y = (h: number) => H - 2 - (h / top) * (H - 12);
const line = "M" + route.profile.map((h, i) => `${((i / n) * W).toFixed(1)} ${y(h).toFixed(1)}`).join("L");

/** Progress bar cut from the land: the elevation profile along the straight line between summits. */
export function RouteProfile({ stop, onPick }: { stop: number; onPick: (i: number) => void }) {
  const t = useTranslations();
  const clip = useRef<SVGRectElement>(null);
  useEffect(() => {
    const legs = route.stops.length - 1;
    const tick = () => {
      const s = live.journey * legs;
      const i = Math.min(legs - 1, Math.floor(s));
      const x = route.stops[i] + (route.stops[i + 1] - route.stops[i]) * (s - i);
      clip.current?.setAttribute("width", String(x * W));
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return (
    <div className="relative" role="group" aria-label={t("journey.progress")}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-16 w-full overflow-visible md:h-22" aria-hidden="true">
        <defs><clipPath id="walked"><rect ref={clip} x="0" y="-10" width="0" height={H + 20} /></clipPath></defs>
        <path d={line} fill="none" stroke="var(--ink)" strokeOpacity="0.35" vectorEffect="non-scaling-stroke" />
        <g clipPath="url(#walked)">
          <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="var(--jade)" fillOpacity="0.16" />
          <path d={line} fill="none" stroke="var(--jade)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {/* Small screens steer by scrolling: the last summits stand too close together to tap. */}
      {route.order.map((slug, i) => (
        <Fragment key={slug}>
        <button
          type="button" onClick={() => onPick(i)} aria-label={t(`m.${slug}.name`)} aria-current={stop === i ? "step" : undefined}
          className="peer absolute bottom-0 top-0 hidden w-6 -translate-x-1/2 lg:block" style={{ left: `${route.stops[i] * 100}%` }}
        />
          <span aria-hidden="true" className={`pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-[background-color,scale] duration-500 ${stop >= i ? "border-jade bg-jade" : "border-ink/60 bg-ground"} ${stop === i ? "scale-150" : "peer-hover:scale-125"}`} style={{ left: `${route.stops[i] * 100}%`, top: `${(y(route.profile[Math.round(route.stops[i] * n)]) / H) * 100}%` }} />
        </Fragment>
      ))}
    </div>
  );
}
