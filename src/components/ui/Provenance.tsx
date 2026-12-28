import { useTranslations } from "next-intl";

/** Jade ring: written record. Amber dot: oral tradition. */
export function Provenance({ kind, className = "" }: { kind: "recorded" | "oral"; className?: string }) {
  const t = useTranslations("common");
  return (
    <p className={`flex items-center gap-2.5 text-small font-medium ${kind === "oral" ? "text-amber" : "text-jade"} ${className}`}>
      <span aria-hidden="true" className={`size-2.5 rounded-full ${kind === "oral" ? "bg-current" : "border-2 border-current"}`} />
      {t(kind)}
    </p>
  );
}
