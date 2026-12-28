import Image from "next/image";
import type { Locale } from "@/i18n/config";

/** Decorative: the language name always stands next to it. */
export const Flag = ({ locale }: { locale: Locale }) => (
  <Image src={`/flags/${locale}.svg`} alt="" width={24} height={16} unoptimized className="h-4 w-6 shrink-0 rounded-[3px] object-cover shadow-[0_0_0_1px_rgb(127_127_127/0.35)]" />
);
