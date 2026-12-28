import * as THREE from "three";
import { route, type MountainSlug } from "@/data/mountains";
import { live, type StageMode } from "@/stores/experience";
import { portraits, summits } from "../config";
import { clamp01, lerp, smoothstep } from "../lib/math";

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}
export const makePose = (): Pose => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 38 });

const right = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Where the subject sits on screen. Text owns one side, so the mountain moves to the other.
 * On portrait screens text is at the bottom and the mountain moves up.
 */
function compose(pose: Pose, side: number, aspect: number) {
  const distance = pose.position.distanceTo(pose.target);
  if (aspect < 1) {
    const drop = distance * 0.17;
    pose.position.y -= drop * 0.2;
    pose.target.y -= drop;
    return;
  }
  right.subVectors(pose.target, pose.position).cross(UP).normalize().multiplyScalar(-side * distance * 0.17);
  pose.position.add(right);
  pose.target.add(right);
}

export function focusPose(out: Pose, slug: MountainSlug, time: number, aspect: number, side = 1) {
  const p = portraits[slug];
  const [x, y, z] = summits[slug];
  const wide = aspect < 1 ? 1.55 : aspect < 1.4 ? 1.2 : 1;
  const drift = live.reducedMotion ? 0 : Math.sin(time * 0.07) * 9;
  const a = ((p.bearing + drift) * Math.PI) / 180;
  const d = p.distance * wide;
  out.target.set(x, y * p.aim, z);
  out.position.set(x + Math.sin(a) * d, y * p.aim + p.height * wide, z - Math.cos(a) * d);
  out.fov = 34;
  compose(out, side, aspect);
  return out;
}

const from = makePose();
const to = makePose();

/** Seven dwells joined by six flights. progress 0..1 covers the whole route. */
export function journeyPose(out: Pose, progress: number, time: number, aspect: number) {
  const legs = route.order.length - 1;
  const s = clamp01(progress) * legs;
  const leg = Math.min(legs - 1, Math.floor(s));
  const t = smoothstep(0.24, 0.76, s - leg);
  focusPose(from, route.order[leg], time, aspect, leg % 2 ? -1 : 1);
  focusPose(to, route.order[leg + 1], time, aspect, leg % 2 ? 1 : -1);
  out.position.lerpVectors(from.position, to.position, t);
  out.target.lerpVectors(from.target, to.target, t);
  const span = from.position.distanceTo(to.position);
  const arc = Math.sin(t * Math.PI);
  out.position.y += arc * Math.min(3.4, span * 0.24);
  // Swing out to the west so flights pass over the plain instead of through the slopes.
  out.position.x -= arc * Math.min(4.5, span * 0.32);
  out.fov = lerp(from.fov, to.fov, t) + arc * 5;
  return out;
}

export function modePose(out: Pose, mode: StageMode, focus: MountainSlug | null, time: number, aspect: number) {
  const still = live.reducedMotion ? 0 : 1;
  const tall = aspect < 1;
  if (mode === "journey") return journeyPose(out, live.journey, time, aspect);
  if (focus && mode !== "hero" && mode !== "final") return focusPose(out, focus, time, aspect, 1);
  switch (mode) {
    case "hero": {
      const p = live.hero;
      const sway = Math.sin(time * 0.06) * 0.7 * still;
      out.position.set(lerp(-14.2, -9.6, p), lerp(1.05, 2.5, p), lerp(5.2, 3.2, p) + sway);
      out.target.set(4, lerp(2.0, 0.7, p), -0.4 + sway * 0.3);
      out.fov = tall ? 58 : aspect < 1.5 ? 44 : 36;
      if (tall) out.target.y -= 1.2;
      break;
    }
    case "mountains":
      // From the south-west the range recedes instead of stretching across the text.
      out.position.set((tall ? -13 : -18) + Math.sin(time * 0.05) * 1.4 * still, tall ? 21 : 19, tall ? 25 : 28);
      out.target.set(0.6, 0, tall ? 1.5 : 1.4);
      out.fov = tall ? 60 : 38;
      if (!tall) compose(out, 0.82, aspect);
      break;
    case "map":
    case "detail":
      // North is up, as on paper.
      out.position.set(-1.2, tall ? 34 : 34.5, tall ? 24 : 24);
      out.target.set(-0.4, 0, tall ? 1 : 1.9);
      out.fov = tall ? 62 : 42;
      break;
    case "final": {
      const p = live.final;
      const a = (((292 - p * 40 + Math.sin(time * 0.04) * 4 * still) * Math.PI) / 180);
      out.position.set(Math.sin(a) * 27, 5.4 + (1 - p) * 4, -Math.cos(a) * 27);
      out.target.set(0, tall ? 0.4 : 2.1, 0);
      out.fov = tall ? 62 : 40;
      break;
    }
  }
  return out;
}
