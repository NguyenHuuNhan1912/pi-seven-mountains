import terrain from "@/data/terrain.json";
import { mountainSlugs, type MountainSlug } from "@/data/mountains";
import type { Quality } from "@/stores/experience";

/** One world unit is one kilometre. +x is east, +z is south, heights are exaggerated. */
export const EXAGGERATION = terrain.exaggeration;
export const SIZE = terrain.sizeKm as [number, number];
export const toY = (metres: number) => (metres * EXAGGERATION) / 1000;

export const summits = Object.fromEntries(
  mountainSlugs.map((slug) => {
    const { world, demTop } = terrain.mountains[slug];
    return [slug, [world[0], toY(demTop), world[1]] as const];
  }),
) as Record<MountainSlug, readonly [number, number, number]>;

export const sunDirection = ({ azimuth, elevation }: { azimuth: number; elevation: number }): [number, number, number] => {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
};
export const SUNS = { dawn: sunDirection(terrain.suns.dawn), day: sunDirection(terrain.suns.day) };

export interface QualityProfile {
  dpr: number;
  segments: [number, number];
  trees: number;
  palms: number;
  fireflies: number;
  clouds: number;
  mist: number;
  composer: boolean;
  godRays: boolean;
  depthOfField: boolean;
  multisampling: number;
}
export const PROFILES: Record<Quality, QualityProfile> = {
  high: { dpr: 1.5, segments: [512, 672], trees: 34000, palms: 2600, fireflies: 900, clouds: 26, mist: 4, composer: true, godRays: true, depthOfField: true, multisampling: 2 },
  medium: { dpr: 1.4, segments: [384, 504], trees: 20000, palms: 1300, fireflies: 450, clouds: 20, mist: 4, composer: true, godRays: false, depthOfField: false, multisampling: 2 },
  low: { dpr: 1.15, segments: [224, 294], trees: 6000, palms: 400, fireflies: 160, clouds: 10, mist: 3, composer: false, godRays: false, depthOfField: false, multisampling: 0 },
};

/** Bearing (degrees from north) and distance from which each mountain is shown at its best. */
export const portraits: Record<MountainSlug, { bearing: number; distance: number; height: number; aim: number }> = {
  cam: { bearing: 236, distance: 8.6, height: 2.7, aim: 0.5 },
  "dai-nam-gieng": { bearing: 232, distance: 5.4, height: 1.9, aim: 0.35 },
  "co-to": { bearing: 292, distance: 7.6, height: 2.3, aim: 0.5 },
  dai: { bearing: 252, distance: 8.2, height: 2.5, aim: 0.45 },
  tuong: { bearing: 228, distance: 3.3, height: 1.25, aim: 0.3 },
  ket: { bearing: 262, distance: 4.2, height: 1.35, aim: 0.45 },
  nuoc: { bearing: 246, distance: 2.1, height: 0.8, aim: 0.2 },
};
