import type { Metadata } from "next";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Footer } from "@/components/layout/Footer";
import { sources } from "@/data/mountains";
import { photos, type PhotoId } from "@/data/photos";

export async function generateMetadata({ params }: PageProps<"/[locale]/credits">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("credits");
  return { title: t("title"), description: t("intro"), alternates: { canonical: `/${locale}/credits` } };
}

export default function CreditsPage() {
  const t = useTranslations();
  return (
    <>
      <div data-opaque className="gutter min-h-svh bg-ground pb-28 pt-36">
        <h1 className="display max-w-[16ch] text-section">{t("credits.title")}</h1>
        <p className="mt-6 max-w-[52ch] text-lead text-ink-soft">{t("credits.intro")}</p>
        <section className="mt-20 grid gap-8 lg:grid-cols-12">
          <h2 className="display text-title lg:col-span-4">{t("credits.modelTitle")}</h2>
          <p className="measure text-ink-soft lg:col-span-7">{t("credits.modelNote")}</p>
        </section>
        <section className="mt-20 grid gap-8 lg:grid-cols-12">
          <h2 className="display text-title lg:col-span-4">{t("credits.dataTitle")}</h2>
          <ul className="border-t border-line lg:col-span-7">
            {Object.entries(sources).map(([id, s]) => <li key={id} className="border-b border-line py-3"><a href={s.url} target="_blank" rel="noreferrer" className="link-line">{s.label}</a></li>)}
          </ul>
        </section>
        <section className="mt-20">
          <h2 className="display text-title">{t("credits.photosTitle")}</h2>
          <p className="mt-3 text-ink-soft">{t("credits.photosNote")}</p>
          <ul className="mt-8 grid gap-x-8 md:grid-cols-2">
            {(Object.keys(photos) as PhotoId[]).map((id) => {
              const p = photos[id];
              return (
                <li key={id} className="flex gap-5 border-t border-line py-4 text-small">
                  <Image src={p.src} alt="" width={96} height={64} quality={70} sizes="96px" className="h-16 w-24 shrink-0 rounded-2xl object-cover" />
                  <div>
                    <a href={p.source} target="_blank" rel="noreferrer" className="link-line">{t(`photos.${id}`)}</a>
                    <p className="text-muted">{p.author}, {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer license" className="link-line">{p.license}</a> : p.license}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <div className="[&_footer>svg]:hidden"><Footer /></div>
    </>
  );
}
