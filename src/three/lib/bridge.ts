import type { MountainSlug } from "@/data/mountains";

/**
 * Thin seam between DOM and scene. The UI registers elements to be pinned to summits
 * and asks the scene what is under the pointer; neither side imports the other's code.
 */
export const bridge = {
  markers: new Map<MountainSlug, HTMLElement>(),
  compass: null as HTMLElement | null,
  /** Element that receives map gestures. */
  surface: null as HTMLElement | null,
  pick: null as ((ndcX: number, ndcY: number) => MountainSlug | null) | null,
  zoom: null as ((factor: number) => void) | null,
  reset: null as (() => void) | null,
};
