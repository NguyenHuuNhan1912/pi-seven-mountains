export const damp = (from: number, to: number, lambda: number, dt: number) => to + (from - to) * Math.exp(-lambda * Math.min(dt, 0.1));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
