"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { galleryItems, photos, type GalleryCategory } from "@/data/photos";
import { Lightbox } from "@/features/gallery/Lightbox";
import { RevealTitle } from "../ui/RevealTitle";

const categories: ("all" | GalleryCategory)[] = ["all", "mountain", "dusk", "temple", "culture", "water", "above"];
/** Six-tile rhythm on a 12-column grid: wide, tall, then a row of three set off-centre. */
const rhythm = [
  "md:col-span-8 md:row-span-4", "md:col-span-4 md:row-span-5", "md:col-span-5 md:row-span-4",
  "md:col-span-3 md:row-span-3", "md:col-span-4 md:row-span-3", "md:col-span-7 md:row-span-4",
  "md:col-span-5 md:row-span-4", "md:col-span-6 md:row-span-3", "md:col-span-6 md:row-span-3",
];

export function Gallery() {
  const t = useTranslations();
  const [filter, setFilter] = useState<(typeof categories)[number]>("all");
  const [open, setOpen] = useState<number | null>(null);
  const items = galleryItems.filter((i) => filter === "all" || i.category === filter);
  return (
    <section id="gallery" data-opaque className="relative bg-ground py-[clamp(6rem,12vw,11rem)]" aria-labelledby="gallery-title">
      <div className="gutter">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <RevealTitle id="gallery-title" className="display text-section">{t("gallery.title")}</RevealTitle>
            <p className="mt-4 max-w-[48ch] text-ink-soft">{t("gallery.intro")}</p>
          </div>
          <ul className="-mx-2 flex flex-wrap lg:max-w-[52%] lg:justify-end">
            {categories.map((c) => (
              <li key={c}><button type="button" aria-pressed={filter === c} onClick={() => setFilter(c)} className="link-line mx-2 min-h-11 text-small text-ink-soft transition-colors hover:text-ink aria-pressed:text-jade">{t(`gallery.${c}`)}</button></li>
            ))}
          </ul>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-3 md:auto-rows-[7.2vw] md:grid-cols-12 md:gap-4 [grid-auto-flow:dense]">
          <AnimatePresence mode="popLayout">
            {items.map(({ id }, i) => {
              const caption = t(`photos.${id}`);
              return (
                <motion.li key={id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.22, 0.8, 0.2, 1] }} className={`${i % 3 === 0 ? "col-span-2" : ""} ${rhythm[i % rhythm.length]}`}>
                  <button type="button" onClick={() => setOpen(i)} aria-label={t("gallery.open", { caption })} className="group relative block h-full w-full overflow-hidden rounded-2xl bg-surface max-md:aspect-4/3">
                    <Image src={photos[id].src} alt="" fill sizes="(min-width: 768px) 60vw, 100vw" quality={70} placeholder="blur" blurDataURL={photos[id].blur} className="object-cover transition-transform duration-[1400ms] ease-land group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 translate-y-full bg-[linear-gradient(0deg,rgb(4_11_9/0.85),transparent)] px-5 pb-4 pt-14 text-left text-small text-white transition-transform duration-500 ease-land group-hover:translate-y-0 group-focus-visible:translate-y-0">{caption}</span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
      {open !== null && <Lightbox ids={items.map((i) => i.id)} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </section>
  );
}
