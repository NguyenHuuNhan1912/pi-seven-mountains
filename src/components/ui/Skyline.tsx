import terrain from "@/data/terrain.json";

const max = Math.max(...terrain.skyline);
const n = terrain.skyline.length - 1;
const points = terrain.skyline.map((h, i) => `${((i / n) * 400).toFixed(1)} ${(60 - (h / max) * 54).toFixed(1)}`);

/** The true ridge line of the range from north to south, measured from the elevation data. */
export function Skyline({ className, filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 400 62" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d={`M${points.join("L")}${filled ? "L400 62L0 62Z" : ""}`} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 0 : 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}
