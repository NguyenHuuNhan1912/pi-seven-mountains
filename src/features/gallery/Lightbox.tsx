"use client";

import { ArrowLeft2, ArrowRight2, CloseCircle } from "iconsax-reactjs";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { photos, type PhotoId } from "@/data/photos";
import { lockScroll } from "@/lib/scroll";

export function Lightbox({ ids, index, onIndex, onClose }: { ids: PhotoId[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const [dir, setDir] = useState(1);
  const touch = useRef(0);
  const id = ids[index];
  const p = photos[id];
  const go = (d: number) => { setDir(d); onIndex((index + d + ids.length) % ids.length); };

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    lockScroll(true);
    return () => { lockScroll(false); d?.close(); };
  }, []);

  const round = "grid size-12 place-items-center rounded-full border border-white/30 text-white transition-colors hover:border-[#3ecf8e] hover:text-[#3ecf8e]";
  return (
    <dialog
      ref={dialog} aria-label={t(`photos.${id}`)} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-[#040b09] text-white backdrop:bg-black"
    >
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex h-full flex-col">
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={id} custom={dir} className="absolute inset-4 grid place-items-center md:inset-10 [grid-template-rows:minmax(0,1fr)]"
              variants={{ in: (d: number) => ({ opacity: 0, x: d * 90, scale: 0.98 }), on: { opacity: 1, x: 0, scale: 1 }, out: (d: number) => ({ opacity: 0, x: d * -90, scale: 0.98 }) }}
              initial="in" animate="on" exit="out" transition={{ duration: 0.6, ease: [0.22, 0.8, 0.2, 1] }}
            >
              {/* Sized to the picture itself, so the rounded corners are the picture's own. */}
              <Image src={p.src} alt={t(`photos.${id}`)} width={p.width} height={p.height} sizes="100vw" quality={80} className="max-h-full w-auto max-w-full rounded-2xl" />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="gutter flex flex-wrap items-center justify-between gap-4 pb-6">
          <div>
            <p className="text-lead font-medium">{t(`photos.${id}`)}</p>
            <a href={p.source} target="_blank" rel="noreferrer" className="link-line text-small text-white/70">{t("common.photoBy", { author: p.author, license: p.license })}</a>
          </div>
          <div className="flex items-center gap-2">
            <p className="tnum mr-3 text-small text-white/70" aria-live="polite">{t("gallery.count", { current: String(index + 1), total: String(ids.length) })}</p>
            <button type="button" className={round} aria-label={t("common.previous")} onClick={() => go(-1)}><ArrowLeft2 size={20} variant="Bulk" color="currentColor" /></button>
            <button type="button" className={round} aria-label={t("common.next")} onClick={() => go(1)}><ArrowRight2 size={20} variant="Bulk" color="currentColor" /></button>
            <button type="button" className={round} aria-label={t("nav.close")} onClick={onClose}><CloseCircle size={22} variant="Bulk" color="currentColor" /></button>
          </div>
        </div>
      </motion.div>
    </dialog>
  );
}
