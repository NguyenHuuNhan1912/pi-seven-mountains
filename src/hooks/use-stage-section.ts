"use client";

import { useEffect, type RefObject } from "react";
import type { MountainSlug } from "@/data/mountains";
import { useExperience, type StageMode } from "@/stores/experience";

const visible = new Set<Element>();

/** Binds a transparent section to the 3D stage: it sets the scene mode, and keeps rendering alive while on screen. */
export function useStageSection(ref: RefObject<HTMLElement | null>, mode: StageMode, focus: MountainSlug | null = null) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { set } = useExperience.getState();
    const presence = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) visible.add(el);
      else visible.delete(el);
      set({ onStage: visible.size > 0 });
    }, { rootMargin: "10% 0px" });
    const centre = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && (useExperience.getState().mode !== mode || focus)) set({ mode, focus, hover: null, touring: false });
    }, { rootMargin: "-50% 0px -50% 0px" });
    presence.observe(el);
    centre.observe(el);
    // Veils clear while the section enters or leaves, so no dark band travels over the scene.
    const fade = () => {
      const { top, bottom } = el.getBoundingClientRect();
      const h = window.innerHeight;
      if (top > h || bottom < 0) return;
      const enter = 1 - Math.max(0, top) / (h * 0.6);
      const leave = (bottom - h * 0.3) / (h * 0.6);
      el.style.setProperty("--stage-fade", Math.min(1, Math.max(0, Math.min(enter, leave))).toFixed(3));
    };
    fade();
    window.addEventListener("scroll", fade, { passive: true });
    return () => {
      window.removeEventListener("scroll", fade);
      presence.disconnect();
      centre.disconnect();
      visible.delete(el);
      set({ onStage: visible.size > 0 });
    };
  }, [ref, mode, focus]);
}
