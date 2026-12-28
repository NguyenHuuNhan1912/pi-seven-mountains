"use client";

import { useEffect, useRef } from "react";
import { useMedia, useReducedMotion } from "@/hooks/use-media";
import { gsap } from "@/lib/gsap";

/** A soft lantern that follows the pointer and opens into a ring over anything that can be pressed. The system cursor stays. */
export function Cursor() {
  const fine = useMedia("(hover: hover) and (pointer: fine)");
  const reduced = useReducedMotion();
  const ring = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const on = fine && !reduced;
  useEffect(() => {
    if (!on || !ring.current || !glow.current) return;
    const move = [ring.current, glow.current].map((el, i) => {
      gsap.set(el, { xPercent: -50, yPercent: -50 });
      const d = i ? 0.9 : 0.28;
      return [gsap.quickTo(el, "x", { duration: d, ease: "power3" }), gsap.quickTo(el, "y", { duration: d, ease: "power3" })];
    });
    let active = false;
    const onMove = (e: PointerEvent) => {
      move.forEach(([x, y]) => { x(e.clientX); y(e.clientY); });
      const press = !!(e.target as Element).closest?.("a, button, [data-press]");
      if (press !== active) {
        active = press;
        gsap.to(ring.current, { scale: press ? 1 : 0, opacity: press ? 1 : 0, duration: 0.35, ease: "power3.out" });
      }
      gsap.to(glow.current, { opacity: 1, duration: 0.6, overwrite: "auto" });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [on]);
  if (!on) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      <div ref={glow} className="absolute left-0 top-0 size-[30rem] rounded-full opacity-0 mix-blend-screen [background:radial-gradient(closest-side,rgb(120_255_190/0.34),rgb(62_207_142/0.16)_38%,transparent)] in-data-[theme=light]:mix-blend-normal in-data-[theme=light]:[background:radial-gradient(closest-side,rgb(62_207_142/0.26),transparent)]" />
      <div ref={ring} className="absolute left-0 top-0 size-11 scale-0 rounded-full border-2 border-jade opacity-0 shadow-[0_0_26px_4px_rgb(62_207_142/0.6),inset_0_0_16px_rgb(62_207_142/0.45)]" />
    </div>
  );
}
