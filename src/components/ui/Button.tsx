"use client";

import { clsx } from "clsx";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { gsap } from "@/lib/gsap";

const look = {
  solid: "bg-jade text-on-jade hover:shadow-[0_0_40px_-6px_var(--jade)]",
  ghost: "border border-ink/35 text-ink hover:border-jade hover:text-jade",
};
const base = "inline-flex min-h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-6 text-small font-medium transition-[color,background-color,border-color,box-shadow] duration-300";

/** Buttons lean towards the pointer, then settle back. */
function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  return {
    ref,
    onPointerMove: (e: React.PointerEvent<T>) => {
      if (e.pointerType !== "mouse" || !ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const b = ref.current.getBoundingClientRect();
      gsap.to(ref.current, { x: (e.clientX - b.left - b.width / 2) * 0.22, y: (e.clientY - b.top - b.height / 2) * 0.3, duration: 0.4, ease: "power3.out" });
    },
    onPointerLeave: () => { if (ref.current) gsap.to(ref.current, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.45)" }); },
  };
}

type Props = { variant?: keyof typeof look; children: ReactNode; className?: string };
export function Button({ variant = "solid", className, children, ...props }: Props & Omit<ComponentProps<"button">, "ref">) {
  const magnet = useMagnet<HTMLButtonElement>();
  return <button type="button" {...props} {...magnet} className={clsx(base, look[variant], className)}>{children}</button>;
}
export function ButtonLink({ variant = "solid", className, children, ...props }: Props & Omit<ComponentProps<typeof Link>, "ref">) {
  const magnet = useMagnet<HTMLAnchorElement>();
  return <Link {...props} {...magnet} className={clsx(base, look[variant], className)}>{children}</Link>;
}
