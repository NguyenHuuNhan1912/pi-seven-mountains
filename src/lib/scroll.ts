import type Lenis from "lenis";

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { lenis = l; };
export const lockScroll = (locked: boolean) => (locked ? lenis?.stop() : lenis?.start());

/** No easing: for direct manipulation such as dragging the scrollbar. */
export function jumpTo(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

export function scrollToTarget(target: string | number, duration = 1.8) {
  const el = typeof target === "string" ? document.getElementById(target) : target;
  if (el === null) return false;
  if (lenis) lenis.scrollTo(el, { duration, force: true, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
  else if (typeof el === "number") window.scrollTo(0, el);
  else el.scrollIntoView();
  return true;
}
