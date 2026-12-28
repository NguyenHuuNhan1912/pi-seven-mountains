"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { photos, type PhotoId } from "@/data/photos";
import { gsap, useGSAP } from "@/lib/gsap";

interface Props {
  id: PhotoId;
  sizes: string;
  className?: string;
  /** Frame classes: set the aspect ratio here. */
  frame?: string;
  parallax?: boolean;
  caption?: boolean;
  preload?: boolean;
}

/** Every photograph carries its author and licence. */
export function Photograph({ id, sizes, className, frame = "aspect-3/2", parallax = false, caption = true, preload }: Props) {
  const p = photos[id];
  const t = useTranslations();
  const box = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!parallax || !box.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(box.current.querySelector("img"), { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: box.current, start: "top bottom", end: "bottom top", scrub: true } });
  }, { scope: box });
  return (
    <figure className={className}>
      <div ref={box} className={`relative overflow-hidden rounded-2xl bg-surface ${frame}`}>
        <Image src={p.src} alt={t(`photos.${id}`)} fill sizes={sizes} quality={80} placeholder="blur" blurDataURL={p.blur} preload={preload} className={`object-cover ${parallax ? "scale-[1.16]" : ""}`} />
      </div>
      {caption && (
        <figcaption className="mt-3 flex flex-wrap justify-between gap-x-6 text-small text-muted">
          <span>{t(`photos.${id}`)}</span>
          <a href={p.source} target="_blank" rel="noreferrer" className="link-line">{t("common.photoBy", { author: p.author, license: p.license })}</a>
        </figcaption>
      )}
    </figure>
  );
}
