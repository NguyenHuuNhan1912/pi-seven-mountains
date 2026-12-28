"use client";

import { Location } from "iconsax-reactjs";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { places, placeIds, type PlaceId } from "@/data/places";
import { Contour } from "../ui/Contour";
import { Photograph } from "../ui/Photograph";
import { RevealTitle } from "../ui/RevealTitle";

function Picture({ id, frame, sizes }: { id: PlaceId; frame: string; sizes: string }) {
  const t = useTranslations("discover");
  const p = places[id];
  if (p.photo) return <Photograph id={p.photo} sizes={sizes} frame={frame} />;
  return (
    <figure>
      <div className={`relative overflow-hidden rounded-2xl bg-forest ${frame}`}><Contour slug={p.near} className="absolute inset-0 m-auto h-[86%] w-[86%] text-(--contour)" /></div>
      <figcaption className="mt-3 text-small text-muted">{t("noPhoto")}</figcaption>
    </figure>
  );
}

export function Discover() {
  const t = useTranslations("discover");
  const [active, setActive] = useState<PlaceId>("ta-pa");
  return (
    <section id="discover" data-opaque className="relative bg-surface py-[clamp(6rem,12vw,11rem)]" aria-labelledby="discover-title">
      <div className="gutter grid gap-x-16 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <RevealTitle id="discover-title" className="display text-section">{t("title")}</RevealTitle>
          <p className="mt-4 max-w-[40ch] text-lead text-ink-soft">{t("intro")}</p>
          <div className="sticky top-24 mt-12 hidden lg:block">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={active} initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.2, 1] }}>
                <Picture id={active} sizes="48vw" frame="aspect-4/3 max-h-[68svh] w-full" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <ul className="mt-12 lg:col-span-6 lg:mt-4">
          {placeIds.map((id) => (
            <li key={id} onPointerEnter={() => setActive(id)} className="group border-t border-line py-8 last:border-b" data-active={active === id || undefined}>
              <div className="mb-6 lg:hidden"><Picture id={id} sizes="100vw" frame="aspect-3/2" /></div>
              <h3 className="display text-title transition-colors duration-500 lg:group-data-active:text-jade">
                <button type="button" onFocus={() => setActive(id)} onClick={() => setActive(id)} className="text-left">{t(`${id}.name`)}</button>
              </h3>
              <p className="mt-2 flex items-center gap-2 text-small text-muted"><Location size={18} variant="Bulk" color="currentColor" /><span className="sr-only">{t("where")}: </span>{places[id].commune}, An Giang</p>
              <p className="measure mt-4 text-ink-soft">{t(`${id}.text`)}</p>
              <p className="measure mt-3 text-small"><span className="text-muted">{t("tip")}: </span>{t(`${id}.tip`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
