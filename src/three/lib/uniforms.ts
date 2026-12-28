import * as THREE from "three";
import { SIZE, SUNS } from "../config";
import type { TerrainData } from "./terrain-data";

/** One set of uniform objects shared by reference across every material in the scene. */
export const atmosphere = {
  uTime: { value: 0 },
  uDay: { value: 0 },
  uSunDir: { value: new THREE.Vector3(...SUNS.dawn) },
};

const dawn = new THREE.Vector3(...SUNS.dawn);
const day = new THREE.Vector3(...SUNS.day);
export function setDay(value: number) {
  atmosphere.uDay.value = value;
  atmosphere.uSunDir.value.copy(dawn).lerp(day, value).normalize();
}

export const terrainUniforms = (t: TerrainData) => ({
  tHeight: { value: t.height },
  tSurface: { value: t.surface },
  tLight: { value: t.light },
  uSize: { value: new THREE.Vector2(...SIZE) },
});

/** Glow per mountain, indexed 1..7 to match region ids. Slot 0 and 8 are the plain and lesser hills. */
export const highlight = {
  uGlow: { value: new Float32Array(9) },
  uDim: { value: 0 },
  uContour: { value: 0.35 },
};
