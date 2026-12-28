import { useTranslations } from "next-intl";
import { Contour } from "../ui/Contour";
import { Photograph } from "../ui/Photograph";
import { Provenance } from "../ui/Provenance";
import { RevealTitle } from "../ui/RevealTitle";

const h3 = "display text-title";

/** Editorial spread. Layout changes with each subject; the jade and amber marks keep record and hearsay apart. */
export function Culture() {
  const t = useTranslations("culture");
  return (
    <section id="culture" data-opaque className="relative bg-ground pb-[clamp(6rem,14vw,13rem)]" aria-labelledby="culture-title">
      <div className="gutter grid gap-x-12 gap-y-8 pb-[clamp(4rem,9vw,9rem)] pt-[clamp(7rem,14vw,13rem)] lg:grid-cols-12">
        <RevealTitle id="culture-title" className="display text-section lg:col-span-7">{t("title")}</RevealTitle>
        <div className="self-end lg:col-span-4 lg:col-start-9">
          <p className="text-lead text-ink-soft">{t("intro")}</p>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2"><Provenance kind="recorded" /><Provenance kind="oral" /></div>
        </div>
      </div>

      <div className="gutter grid items-end gap-x-12 gap-y-14 lg:grid-cols-12">
        <Photograph id="xa-ton-stupas" parallax sizes="(min-width: 1024px) 58vw, 100vw" frame="aspect-4/3" className="lg:col-span-7" />
        <article className="lg:col-span-5 lg:pb-9">
          <Provenance kind="recorded" className="mb-4" />
          <h3 className={h3}>{t("khmer.title")}</h3>
          <p className="measure mt-5 text-ink-soft">{t("khmer.body")}</p>
          <aside className="mt-10 border-l-2 border-amber pl-6">
            <Provenance kind="oral" className="mb-3" />
            <p className="measure text-ink-soft">{t("khmerOral.body")}</p>
          </aside>
        </article>
      </div>

      <div className="relative mt-[clamp(6rem,13vw,12rem)] overflow-hidden bg-forest py-[clamp(5rem,11vw,10rem)]">
        <Contour slug="ket" className="absolute -right-[8%] top-1/2 h-[135%] -translate-y-1/2 text-(--contour) opacity-60" />
        <figure className="gutter relative">
          <blockquote className="display max-w-[17ch] text-section text-ink">{t("faith.quote")}</blockquote>
          <figcaption className="mt-6"><Provenance kind="oral" className="mb-1" /><span className="text-small text-muted">{t("faith.quoteBy")}</span></figcaption>
        </figure>
        <article className="gutter relative mt-[clamp(3rem,6vw,6rem)] grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4 lg:col-start-3"><Provenance kind="recorded" className="mb-4" /><h3 className={h3}>{t("faith.title")}</h3></div>
          <p className="measure text-ink-soft lg:col-span-5">{t("faith.body")}</p>
        </article>
      </div>

      <div className="gutter mt-[clamp(6rem,13vw,12rem)] grid gap-x-12 gap-y-12 lg:grid-cols-12">
        <article className="lg:col-span-4 lg:pt-24">
          <Provenance kind="recorded" className="mb-4" />
          <h3 className={h3}>{t("temples.title")}</h3>
          <p className="mt-5 text-ink-soft">{t("temples.body")}</p>
        </article>
        <Photograph id="maitreya" parallax sizes="(min-width: 1024px) 50vw, 100vw" frame="aspect-5/6 lg:aspect-4/5" className="lg:col-span-6 lg:col-start-6" />
        <Photograph id="van-linh-tower" sizes="(min-width: 1024px) 25vw, 60vw" frame="aspect-3/4" className="max-lg:max-w-[60%] lg:col-span-3 lg:-mt-72" />
        <article className="lg:col-span-5 lg:col-start-7 lg:mt-10">
          <Provenance kind="recorded" className="mb-4" />
          <h3 className={h3}>{t("history.title")}</h3>
          <p className="mt-5 text-ink-soft">{t("history.body")}</p>
        </article>
      </div>

      <Photograph id="palms-sunset" parallax sizes="100vw" frame="aspect-4/3 md:aspect-21/9" className="gutter mt-[clamp(6rem,13vw,12rem)]" />
      <div className="gutter mt-14 grid gap-x-12 gap-y-16 lg:grid-cols-12">
        <article className="lg:col-span-5 lg:col-start-2">
          <Provenance kind="recorded" className="mb-4" />
          <h3 className={h3}>{t("life.title")}</h3>
          <p className="measure mt-5 text-ink-soft">{t("life.body")}</p>
        </article>
        <article className="border-l-2 border-amber pl-7 lg:col-span-5 lg:mt-28">
          <Provenance kind="oral" className="mb-4" />
          <h3 className={h3}>{t("legends.title")}</h3>
          <p className="measure mt-5 text-ink-soft">{t("legends.body")}</p>
        </article>
      </div>

      <div className="gutter mt-[clamp(6rem,13vw,12rem)] grid items-end gap-x-12 gap-y-10 lg:grid-cols-12">
        <Photograph id="ox-race" parallax sizes="(min-width: 1024px) 66vw, 100vw" frame="aspect-3/2 lg:aspect-16/10" className="lg:order-2 lg:col-span-8" />
        <article className="lg:col-span-4 lg:pb-9">
          <Provenance kind="recorded" className="mb-4" />
          <h3 className={h3}>{t("festivals.title")}</h3>
          <p className="mt-5 text-ink-soft">{t("festivals.body")}</p>
        </article>
      </div>
    </section>
  );
}
