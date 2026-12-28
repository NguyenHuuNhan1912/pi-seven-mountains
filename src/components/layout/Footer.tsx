import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { Skyline } from "../ui/Skyline";

export function Footer() {
  const t = useTranslations();
  return (
    <footer data-opaque className="relative z-10 bg-ground">
      <Skyline filled className="absolute inset-x-0 bottom-full -mb-px h-[clamp(2rem,6vw,6rem)] w-full text-ground" />
      <div className="gutter grid gap-10 py-14 text-small text-muted md:grid-cols-12">
        <p className="display-wide text-title text-ink md:col-span-4">Thất Sơn</p>
        <p className="max-w-[44ch] md:col-span-4">{t("footer.about")}</p>
        <div className="space-y-3 md:col-span-4">
          <p>{t("footer.updated")}</p>
          <p>{t("footer.data")}</p>
          <Link href="/credits" className="link-line inline-block py-1 text-ink">{t("footer.credits")}</Link>
        </div>
      </div>
    </footer>
  );
}
