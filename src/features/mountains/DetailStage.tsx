"use client";

import { useRef, type ReactNode } from "react";
import type { MountainSlug } from "@/data/mountains";
import { useStageSection } from "@/hooks/use-stage-section";

export function DetailStage({ slug, children }: { slug: MountainSlug; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useStageSection(ref, "detail", slug);
  return <section ref={ref} className="relative flex min-h-svh flex-col justify-end">{children}</section>;
}
