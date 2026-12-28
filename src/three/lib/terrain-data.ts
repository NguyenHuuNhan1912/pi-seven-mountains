import * as THREE from "three";
import terrain from "@/data/terrain.json";
import { mountainSlugs, type MountainSlug } from "@/data/mountains";
import { EXAGGERATION, SIZE } from "../config";

const [W, H] = terrain.grid as [number, number];

export interface TerrainData {
  /** R16F, height in world units. */
  height: THREE.DataTexture;
  /** RGBA8: normal x, normal z, water, open sky. */
  surface: THREE.DataTexture;
  /** RGBA8: dawn sun, day sun, 0, 255. */
  light: THREE.DataTexture;
  /** R8 nearest: region id * 30. */
  regions: THREE.DataTexture;
  heightAt: (x: number, z: number) => number;
  waterAt: (x: number, z: number) => number;
  regionAt: (x: number, z: number) => number;
  mountainAt: (x: number, z: number) => MountainSlug | null;
}

async function pixels(url: string) {
  const blob = await (await fetch(url)).blob();
  // Raw data, not a picture: colour conversion would corrupt the height bytes.
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function texture(data: Uint8Array<ArrayBuffer> | Uint16Array<ArrayBuffer>, format: THREE.PixelFormat, type: THREE.TextureDataType, filter: "linear" | "nearest" | "mipmap") {
  const t = new THREE.DataTexture(data, W, H, format, type);
  t.magFilter = filter === "nearest" ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = filter === "nearest" ? THREE.NearestFilter : filter === "mipmap" ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = filter === "mipmap";
  t.anisotropy = filter === "mipmap" ? 8 : 1;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

async function load(): Promise<TerrainData> {
  const [h, l, r] = await Promise.all(["height", "light", "regions"].map((n) => pixels(`/terrain/${n}.png`)));
  const n = W * H;
  const world = new Float32Array(n);
  const half = new Uint16Array(n);
  const region = new Uint8Array(n);
  const k = EXAGGERATION / 1000 / terrain.heightScale;
  for (let i = 0; i < n; i++) {
    world[i] = (h[i * 4] * 256 + h[i * 4 + 1]) * k;
    half[i] = THREE.DataUtils.toHalfFloat(world[i]);
    region[i] = r[i * 4];
  }
  const surface = new Uint8Array(n * 4);
  const light = new Uint8Array(n * 4);
  const dx = (2 * SIZE[0]) / (W - 1);
  const dz = (2 * SIZE[1]) / (H - 1);
  for (let y = 0; y < H; y++) {
    const up = Math.max(0, y - 1) * W;
    const down = Math.min(H - 1, y + 1) * W;
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const nx = -(world[y * W + Math.min(W - 1, x + 1)] - world[y * W + Math.max(0, x - 1)]) / dx;
      const nz = -(world[down + x] - world[up + x]) / dz;
      const inv = 1 / Math.hypot(nx, 1, nz);
      surface[i * 4] = (nx * inv * 0.5 + 0.5) * 255;
      surface[i * 4 + 1] = (nz * inv * 0.5 + 0.5) * 255;
      surface[i * 4 + 2] = h[i * 4 + 2];
      surface[i * 4 + 3] = l[i * 4 + 2];
      light[i * 4] = l[i * 4];
      light[i * 4 + 1] = l[i * 4 + 1];
      light[i * 4 + 3] = 255;
    }
  }
  const col = (x: number) => (x / SIZE[0] + 0.5) * (W - 1);
  const row = (z: number) => (z / SIZE[1] + 0.5) * (H - 1);
  const nearest = (x: number, z: number) => {
    const i = Math.round(col(x));
    const j = Math.round(row(z));
    return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i;
  };
  const heightAt = (x: number, z: number) => {
    const fx = col(x);
    const fz = row(z);
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return 0;
    const u = fx - i;
    const v = fz - j;
    const a = j * W + i;
    return (world[a] * (1 - u) + world[a + 1] * u) * (1 - v) + (world[a + W] * (1 - u) + world[a + W + 1] * u) * v;
  };
  const regionAt = (x: number, z: number) => {
    const i = nearest(x, z);
    return i < 0 ? 0 : region[i] / 30;
  };
  return {
    height: texture(half, THREE.RedFormat, THREE.HalfFloatType, "linear"),
    surface: texture(surface, THREE.RGBAFormat, THREE.UnsignedByteType, "mipmap"),
    light: texture(light, THREE.RGBAFormat, THREE.UnsignedByteType, "mipmap"),
    regions: texture(region, THREE.RedFormat, THREE.UnsignedByteType, "nearest"),
    heightAt,
    regionAt,
    waterAt: (x, z) => {
      const i = nearest(x, z);
      return i < 0 ? 0 : h[i * 4 + 2] / 255;
    },
    mountainAt: (x, z) => mountainSlugs[regionAt(x, z) - 1] ?? null,
  };
}

let pending: Promise<TerrainData> | null = null;
export const loadTerrain = () => (pending ??= load());
