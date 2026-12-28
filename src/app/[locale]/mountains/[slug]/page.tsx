import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Contour } from "@/components/ui/Contour";
import { Counter } from "@/components/ui/Counter";
import { Photograph } from "@/components/ui/Photograph";
import { Provenance } from "@/components/ui/Provenance";
import { geo, isMountain, mountains, mountainSlugs, sources } from "@/data/mountains";
import { DetailStage } from "@/features/mountains/DetailStage";
import { htmlLang, locales } from "@/i18n/config";
import { Link } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site";

/** All seven pages are prerendered. The old page and the live scene stay up until the new one is in. */
export const instant = false;

export const generateStaticParams = () => mountainSlugs.map((slug) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/[locale]/mountains/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isMountain(slug)) return {};
  const t = await getTranslations(`m.${slug}`);
  return {
    title: t("name"),
    description: t("summary"),
    alternates: { canonical: `/${locale}/mountains/${slug}`, languages: Object.fromEntries(locales.map((l) => [htmlLang[l], `/${l}/mountains/${slug}`])) },
    openGraph: { title: t("name"), description: t("summary"), images: ["/stage/og.jpg"] },
  };
}

export default async function MountainPage({ params }: PageProps<"/[locale]/mountains/[slug]">) {
  const { slug } = await params;
  if (!isMountain(slug)) notFound();
  const [t, en, locale] = await Promise.all([getTranslations(), getTranslations({ locale: "en" }), getLocale()]);
  const m = mountains[slug];
  const g = geo[slug];
  const next = mountainSlugs[(mountainSlugs.indexOf(slug) + 1) % 7];
  const coord = new Intl.NumberFormat(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Mountain", name: t(`m.${slug}.name`), alternateName: [m.hanViet, en(`m.${slug}.name`)], description: t(`m.${slug}.summary`),
    url: `${SITE_URL}/${locale}/mountains/${slug}`, geo: { "@type": "GeoCoordinates", latitude: g.lat, longitude: g.lon, elevation: m.elevation },
  };
  const facts: [string, string][] = [
    [t("detail.hanViet"), m.hanViet],
    [t("detail.english"), en(`m.${slug}.name`)],
    [t("detail.coordinates"), `${coord.format(g.lat)}° N, ${coord.format(g.lon)}° E`],
    [t("detail.location"), t(`m.${slug}.location`)],
  ];
  const highest = Math.max(m.elevation, ...m.altElevations.map((a) => a.value));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <DetailStage slug={slug}>
        <div className="veil-bottom pointer-events-none absolute inset-x-0 bottom-0 h-3/4" aria-hidden="true" />
        <div className="gutter relative pb-[9svh] pt-28">
          <Link href="/#explore" className="link-line inline-block py-2 text-small text-ink-soft">{t("detail.back")}</Link>
          <h1 className="display-tight mt-2 text-[clamp(2.7rem,8.4vw,9.5rem)] leading-[1.1]">{t(`m.${slug}.name`)}</h1>
          <div className="mt-4 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <p className="max-w-[46ch] text-lead">{t(`m.${slug}.summary`)}</p>
            <p className="display-wide text-section leading-none text-jade"><Counter value={m.elevation} /> m</p>
          </div>
        </div>
      </DetailStage>

      <div data-opaque className="relative bg-ground pb-[clamp(5rem,10vw,9rem)] pt-[clamp(5rem,9vw,8rem)]">
        <div className="gutter grid gap-x-12 gap-y-14 lg:grid-cols-12">
          <figure className="lg:sticky lg:top-28 lg:col-span-6 lg:self-start">
            <Contour slug={slug} label={t("detail.contour")} className="max-h-[70svh] w-full text-(--contour)" />
            <figcaption className="mt-4 text-small text-muted">{t("detail.contour")}</figcaption>
          </figure>
          <div className="space-y-16 lg:col-span-5 lg:col-start-8">
            <dl className="divide-y divide-line border-y border-line">
              {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 py-3.5 text-small"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <section>
              <h2 className="display text-title">{t("detail.terrain")}</h2>
              <p className="measure mt-4 text-ink-soft">{t(`m.${slug}.terrain`)}</p>
              {m.altElevations.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-small text-muted">{t("detail.elevationSources")}</h3>
                  <ul className="mt-3 space-y-3">
                    {[{ value: m.elevation, source: "osm" as const }, ...m.altElevations].map((a) => (
                      <li key={a.source} className="text-small">
                        <span className="flex justify-between gap-4"><span>{sources[a.source].label}</span><span className="tnum">{a.value} m</span></span>
                        <span aria-hidden="true" className="mt-1.5 block h-1 bg-jade" style={{ width: `${(a.value / highest) * 100}%` }} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="mt-5 text-small text-muted">{t(`m.${slug}.elevationNote`)}</p>
            </section>
            <section>
              <Provenance kind="recorded" className="mb-3" />
              <h2 className="display text-title">{t("detail.history")}</h2>
              <p className="measure mt-4 text-ink-soft">{t(`m.${slug}.history`)}</p>
            </section>
            <section className="border-l-2 border-amber pl-7">
              <Provenance kind="oral" className="mb-3" />
              <h2 className="display text-title">{t("detail.legend")}</h2>
              <p className="measure mt-4 text-ink-soft">{t(`m.${slug}.legend`)}</p>
            </section>
          </div>
        </div>

        <div className="gutter mt-[clamp(5rem,10vw,9rem)] grid items-start gap-6 md:grid-cols-12">
          <Photograph id={m.photo} parallax sizes="(min-width: 768px) 60vw, 100vw" frame="aspect-3/2" className="md:col-span-7" />
          {m.gallery.slice(0, 3).map((id, i) => <Photograph key={id} id={id} sizes="(min-width: 768px) 40vw, 100vw" frame="aspect-3/2" className={["md:col-span-5 md:mt-28", "md:col-span-5", "md:col-span-6 md:col-start-7"][i]} />)}
        </div>

        <div className="gutter mt-[clamp(5rem,10vw,9rem)] grid gap-12 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <h2 className="display text-title">{t("detail.highlights")}</h2>
            <ul className="mt-6 border-t border-line">{(["h1", "h2", "h3"] as const).map((h) => <li key={h} className="border-b border-line py-4 text-lead">{t(`m.${slug}.${h}`)}</li>)}</ul>
          </section>
          <section className="lg:col-span-5 lg:col-start-8">
            <h2 className="display text-title">{t("detail.visit")}</h2>
            <p className="measure mt-6 text-ink-soft">{t(`m.${slug}.visit`)}</p>
            <h3 className="mt-10 text-small text-muted">{t("common.sources")}</h3>
            <ul className="mt-2 text-small leading-7">{m.sources.map((s) => <li key={s}><a href={sources[s].url} target="_blank" rel="noreferrer" className="link-line">{sources[s].label}</a></li>)}</ul>
          </section>
        </div>
      </div>

      <Link href={`/mountains/${next}`} className="group relative block overflow-hidden bg-forest py-[clamp(4rem,9vw,8rem)]">
        <Contour slug={next} draw={false} className="absolute -right-[4%] top-1/2 h-[150%] -translate-y-1/2 text-(--contour) opacity-50 transition-opacity duration-700 group-hover:opacity-100" />
        <span className="gutter relative block">
          <span className="text-small text-ink-soft">{t("detail.next")}</span>
          <span className="display mt-1 block text-section transition-colors duration-500 group-hover:text-jade">{t(`m.${next}.name`)}</span>
        </span>
      </Link>
      <div className="[&_footer>svg]:hidden"><Footer /></div>
    </>
  );
}
