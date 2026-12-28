"use client";

import { useRef } from "react";
import { useExperience } from "@/stores/experience";
import { bridge } from "@/three/lib/bridge";

/** Hover and click on the real shape of a mountain, from any transparent element over the canvas. */
export function useTerrainPointer() {
  const down = useRef<{ x: number; y: number } | null>(null);
  const last = useRef(0);
  const pick = (e: React.PointerEvent) => bridge.pick?.((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2) ?? null;
  return {
    onPointerDown: (e: React.PointerEvent) => { down.current = { x: e.clientX, y: e.clientY }; },
    onPointerMove: (e: React.PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || e.timeStamp - last.current < 40) return;
      last.current = e.timeStamp;
      const hit = pick(e);
      if (hit !== useExperience.getState().hover) useExperience.getState().set({ hover: hit });
      (e.currentTarget as HTMLElement).style.cursor = hit ? "pointer" : "";
    },
    onPointerLeave: () => useExperience.getState().set({ hover: null }),
    onPointerUp: (e: React.PointerEvent) => {
      const d = down.current;
      down.current = null;
      if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
      const hit = pick(e);
      if (hit) useExperience.getState().set({ focus: hit, touring: false });
    },
  };
}
