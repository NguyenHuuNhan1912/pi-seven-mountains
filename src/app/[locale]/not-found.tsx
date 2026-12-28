import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Contour } from "@/components/ui/Contour";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <div data-opaque className="gutter relative flex min-h-svh flex-col justify-center overflow-hidden bg-ground">
      <Contour slug="dai" draw={false} className="absolute -right-[10%] top-1/2 h-[120%] -translate-y-1/2 text-(--contour) opacity-50" />
      <h1 className="display relative max-w-[14ch] text-section">{t("title")}</h1>
      <p className="relative mb-8 mt-5 text-lead text-ink-soft">{t("body")}</p>
      <div className="relative"><ButtonLink href="/">{t("cta")}</ButtonLink></div>
    </div>
  );
}
