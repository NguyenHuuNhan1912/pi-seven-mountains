"use client";

import { useTranslations } from "next-intl";
import { mountains, mountainSlugs } from "@/data/mountains";
import { useExperience } from "@/stores/experience";
import { bridge } from "@/three/lib/bridge";

/** Place names pinned to the summits. The scene writes their position each frame. */
export function MarkerLayer() {
  const t = useTranslations();
  const { mode, focus, hover, status, set } = useExperience();
  const shown = status === "ready" && (mode === "map" || (mode === "mountains" && !focus));
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" inert={!shown}>
      {mountainSlugs.map((slug) => {
        const lit = focus === slug || hover === slug;
        return (
          <div key={slug} ref={(el) => { if (el) bridge.markers.set(slug, el); else bridge.markers.delete(slug); }} className="absolute left-0 top-0 will-change-transform">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => set({ focus: slug, touring: false })}
              onPointerEnter={() => set({ hover: slug })}
              onPointerLeave={() => set({ hover: null })}
              className={`flex -translate-x-1/2 -translate-y-full flex-col items-center px-2 pb-1 text-center transition-[opacity,color] duration-500 ${shown ? "pointer-events-auto" : "opacity-0"} ${shown && (focus && !lit ? "opacity-45" : "opacity-100")} ${lit ? "text-jade" : "text-ink"}`}
            >
              <span className="display-wide whitespace-nowrap text-[1.05rem] leading-snug [text-shadow:0_0_14px_rgb(var(--scrim)),0_0_4px_rgb(var(--scrim))]">{t(`m.${slug}.name`)}</span>
              <span className="tnum text-[0.8rem] leading-none [text-shadow:0_0_10px_rgb(var(--scrim)),0_0_3px_rgb(var(--scrim))]">{t("common.metres", { value: String(mountains[slug].elevation) })}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
