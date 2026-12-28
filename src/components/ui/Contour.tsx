"use client";

import { useRef } from "react";
import { geo, type MountainSlug } from "@/data/mountains";
import { gsap, useGSAP } from "@/lib/gsap";

/** A mountain's own contour lines. They draw themselves from the foot to the summit when they come into view. */
export function Contour({ slug, className, draw = true, label }: { slug: MountainSlug; className?: string; draw?: boolean; label?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const { width, height, paths } = geo[slug].contour;
  useGSAP(() => {
    if (!draw || !ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.from(ref.current.querySelectorAll("path"), {
      strokeDashoffset: 1, duration: 2.6, ease: "power2.inOut", stagger: 0.12,
      scrollTrigger: { trigger: ref.current, start: "top 82%", once: true },
    });
  }, { scope: ref });
  return (
    <svg ref={ref} viewBox={`-2 -2 ${width + 4} ${height + 4}`} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={i % 5 === 0 ? 1.5 : 0.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray={draw ? 1 : undefined} />
      ))}
    </svg>
  );
}
