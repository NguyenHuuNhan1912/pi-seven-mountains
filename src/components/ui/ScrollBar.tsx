"use client";

import { useEffect, useRef } from "react";
import { useMedia } from "@/hooks/use-media";
import { jumpTo } from "@/lib/scroll";

const MIN = 56;
const INSET = 10;

/** A thread of light in place of the system scrollbar. Draggable; wheel, keys and touch keep their native behaviour. */
export function ScrollBar() {
  const fine = useMedia("(hover: hover) and (pointer: fine)");
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = track.current;
    const grip = thumb.current;
    if (!fine || !rail || !grip) return;
    const root = document.documentElement;
    root.classList.add("own-scrollbar");
    let range = 0;
    let travel = 0;
    const place = () => { grip.style.transform = `translateY(${range > 0 ? (window.scrollY / range) * travel : 0}px)`; };
    const measure = () => {
      const view = window.innerHeight;
      const room = view - INSET * 2;
      const size = Math.max(MIN, (view / root.scrollHeight) * room);
      range = root.scrollHeight - view;
      travel = room - size;
      grip.style.height = `${size}px`;
      rail.style.visibility = range > 4 ? "visible" : "hidden";
      place();
    };
    let grab: number | null = null;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const box = grip.getBoundingClientRect();
      // Pressing the rail brings the thumb to the pointer; pressing the thumb keeps the grip point.
      grab = e.clientY >= box.top && e.clientY <= box.bottom ? e.clientY - box.top : box.height / 2;
      rail.setPointerCapture(e.pointerId);
      rail.dataset.held = "";
      drag(e);
    };
    const drag = (e: PointerEvent) => { if (grab !== null && travel > 0) jumpTo(((e.clientY - grab - INSET) / travel) * range); };
    const up = () => { grab = null; delete rail.dataset.held; };
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    measure();
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", measure);
    rail.addEventListener("pointerdown", down);
    rail.addEventListener("pointermove", drag);
    rail.addEventListener("pointerup", up);
    rail.addEventListener("pointercancel", up);
    return () => {
      root.classList.remove("own-scrollbar");
      resize.disconnect();
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", measure);
      rail.removeEventListener("pointerdown", down);
      rail.removeEventListener("pointermove", drag);
      rail.removeEventListener("pointerup", up);
      rail.removeEventListener("pointercancel", up);
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div ref={track} data-scrollbar aria-hidden="true" className="group fixed inset-y-0 right-0 z-60 w-4 touch-none select-none">
      <span className="absolute inset-y-2.5 right-[7px] w-px bg-ink/15" />
      <div ref={thumb} className="absolute right-0 top-2.5 w-4">
        <span className="absolute inset-y-0 right-[5px] w-[5px] rounded-full bg-[linear-gradient(180deg,var(--emerald),var(--jade)_45%,var(--sun))] shadow-[0_0_14px_1px_rgb(62_207_142/0.55)] transition-[width,right,box-shadow] duration-300 ease-land group-hover:right-[3px] group-hover:w-[9px] group-hover:shadow-[0_0_22px_3px_rgb(62_207_142/0.75)] group-data-held:right-[3px] group-data-held:w-[9px]" />
      </div>
    </div>
  );
}
