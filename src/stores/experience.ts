import { create } from "zustand";
import type { MountainSlug } from "@/data/mountains";

export type StageMode = "hero" | "mountains" | "map" | "journey" | "final" | "detail";
export type Theme = "dark" | "light";
export type Quality = "low" | "medium" | "high";
export type WebglStatus = "pending" | "loading" | "ready" | "unsupported";

interface ExperienceState {
  mode: StageMode;
  focus: MountainSlug | null;
  hover: MountainSlug | null;
  theme: Theme;
  quality: Quality;
  status: WebglStatus;
  touring: boolean;
  /** Current stop on the journey, 0..6 in route order. */
  stop: number;
  /** True while a transparent section is on screen. Otherwise nothing is rendered, or even loaded. */
  onStage: boolean;
  set: (patch: Partial<Omit<ExperienceState, "set">>) => void;
}

export const useExperience = create<ExperienceState>((set) => ({
  mode: "hero",
  focus: null,
  hover: null,
  theme: "dark",
  quality: "medium",
  status: "pending",
  touring: false,
  stop: 0,
  onStage: false,
  set: (patch) => set(patch),
}));

/** Values that change every frame. Kept out of React on purpose. */
export const live = {
  hero: 0,
  journey: 0,
  final: 0,
  /** Normalised pointer, -1..1. */
  pointer: { x: 0, y: 0 },
  reducedMotion: false,
};
