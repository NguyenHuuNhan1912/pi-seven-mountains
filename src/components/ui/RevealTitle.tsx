"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

/** Section headings rise line by line, once. Reserved for the few headings that open a chapter. */
export function RevealTitle({ children, className, as: Tag = "h2", id }: { children: string; className?: string; as?: "h1" | "h2" | "h3" | "p"; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    if (!ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    SplitText.create(ref.current, {
      type: "lines", linesClass: "title-line", mask: "lines", autoSplit: true, aria: "none",
      onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 1.3, ease: "power4.out", stagger: 0.1, scrollTrigger: { trigger: ref.current, start: "top 86%", once: true } }),
    });
  }, { scope: ref });
  return <Tag ref={ref} id={id} className={className}>{children}</Tag>;
}
