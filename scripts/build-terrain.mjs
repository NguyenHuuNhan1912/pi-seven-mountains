/**
 * Builds every terrain asset from real elevation data.
 *
 *   node scripts/build-terrain.mjs
 *
 * Inputs (downloaded once into scripts/cache):
 *   - Terrain Tiles (Terrarium encoding), AWS Open Data / Mapzen, z13
 *   - Water polygons and canals, OpenStreetMap (ODbL)
 * Outputs:
 *   - public/terrain/height.png   RG = 16-bit height, B = water mask
 *   - public/terrain/light.png    R = dawn sun visibility, G = day sun visibility, B = sky visibility
 *   - public/terrain/regions.png  R = mountain id (1..7, 8 = other hills)
 *   - src/data/terrain.json       extents, peaks, contour paths, route profile
 */
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { contours } from "d3-contour";

const ROOT = path.resolve(import.meta.dirname, "..");
const CACHE = path.join(ROOT, "scripts/cache");
const OUT = path.join(ROOT, "public/terrain");

const BOUNDS = { west: 104.835, east: 105.085, south: 10.33, north: 10.655 };
const W = 672;
const H = 880;
const KM_LON = 111.32 * Math.cos((10.4925 * Math.PI) / 180);
const KM_LAT = 110.6;
const EXAGGERATION = 2.2;
const HEIGHT_SCALE = 64; // png units per metre
const Z = 13;
const N = 2 ** Z;

/** Order follows the traditional list used across the site. */
const PEAKS = [
  ["cam", 10.4971995, 104.9792991, 705],
  ["dai-nam-gieng", 10.6036321, 104.9831579, 265],
  ["co-to", 10.3772256, 104.9927928, 614],
  ["dai", 10.4759134, 104.942797, 554],
  ["tuong", 10.4975367, 104.8975286, 145],
  ["ket", 10.6092613, 105.0012839, 266],
  ["nuoc", 10.492604, 104.8905659, 54],
];
const ROUTE = ["ket", "dai-nam-gieng", "cam", "co-to", "dai", "tuong", "nuoc"];
const OTHER = [
  [10.5398, 105.0442], [10.6172, 104.9757], [10.5938, 105.008], [10.4934, 105.0299],
  [10.6005, 104.9696], [10.4525, 105.0037], [10.5849, 104.9896], [10.4387, 104.9625],
  [10.6197, 104.9954], [10.5713, 104.9474], [10.4073, 104.9748], [10.6146, 104.9801],
  [10.5842, 104.9559], [10.5906, 104.905], [10.5911, 104.8628], [10.611, 104.8579],
];
const EXTRA = { cam: [[10.4828, 105.0001], [10.4924, 104.9915], [10.4743, 104.9889], [10.505, 105.0065], [10.5124, 104.9755]], dai: [[10.4733, 104.9247]] };

/* ---------- elevation ---------- */
const lonX = (lon) => ((lon + 180) / 360) * N;
const latY = (lat) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * N;
};
const tiles = new Map();
async function tile(x, y) {
  const key = `${x}_${y}`;
  if (tiles.has(key)) return tiles.get(key);
  const file = path.join(CACHE, "dem", `${key}.png`);
  if (!fs.existsSync(file)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);
    if (!res.ok) throw new Error(`tile ${key}: ${res.status}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const png = PNG.sync.read(fs.readFileSync(file));
  tiles.set(key, png);
  return png;
}
for (let x = Math.floor(lonX(BOUNDS.west)); x <= Math.floor(lonX(BOUNDS.east)); x++)
  for (let y = Math.floor(latY(BOUNDS.north)); y <= Math.floor(latY(BOUNDS.south)); y++) await tile(x, y);

const rawAt = (px, py) => {
  const t = tiles.get(`${Math.floor(px / 256)}_${Math.floor(py / 256)}`);
  if (!t) return 0;
  const i = ((py % 256) * 256 + (px % 256)) * 4;
  return t.data[i] * 256 + t.data[i + 1] + t.data[i + 2] / 256 - 32768;
};
const sampleLL = (lon, lat) => {
  const fx = lonX(lon) * 256 - 0.5, fy = latY(lat) * 256 - 0.5;
  const x = Math.floor(fx), y = Math.floor(fy), u = fx - x, v = fy - y;
  return (rawAt(x, y) * (1 - u) + rawAt(x + 1, y) * u) * (1 - v) + (rawAt(x, y + 1) * (1 - u) + rawAt(x + 1, y + 1) * u) * v;
};
const lonOf = (i) => BOUNDS.west + (i / (W - 1)) * (BOUNDS.east - BOUNDS.west);
const latOf = (j) => BOUNDS.north - (j / (H - 1)) * (BOUNDS.north - BOUNDS.south);
const colOf = (lon) => ((lon - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * (W - 1);
const rowOf = (lat) => ((BOUNDS.north - lat) / (BOUNDS.north - BOUNDS.south)) * (H - 1);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let h = new Float32Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = sampleLL(lonOf(i), latOf(j));
const blur = (src) => {
  const o = new Float32Array(src.length);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let s = 0, w = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const x = i + a, y = j + b;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const k = (2 - Math.abs(a)) * (2 - Math.abs(b));
      s += src[y * W + x] * k; w += k;
    }
    o[j * W + i] = s / w;
  }
  return o;
};
// The radar surface model carries tree and roof noise on the delta floor: flatten it, keep the slopes.
const soft = blur(blur(h));
for (let k = 0; k < h.length; k++) {
  const slope = smooth(9, 26, soft[k]);
  h[k] = Math.max(0, h[k] * slope * 0.75 + soft[k] * slope * 0.25 + Math.max(0, soft[k]) * (1 - slope) * 0.22);
}
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const e = Math.min(i, j, W - 1 - i, H - 1 - j);
  h[j * W + i] *= smooth(0, 46, e);
}

/*
 * Núi Nước is 54 m high and 1,070 m around: too small for a 30 m radar model, which shows a 10 m bump.
 * Rebuild it from its published height and circumference, at its OpenStreetMap position.
 */
{
  const [, lat, lon, top] = PEAKS.find((p) => p[0] === "nuoc");
  const cx = colOf(lon), cy = rowOf(lat), cellM = (((BOUNDS.east - BOUNDS.west) * KM_LON) / (W - 1)) * 1000;
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
    const x = Math.round(cx) + i, y = Math.round(cy) + j, a = Math.atan2(y - cy, x - cx);
    const r = (1070 / (2 * Math.PI)) * (1.12 + 0.16 * Math.sin(a * 2 + 0.6) + 0.07 * Math.sin(a * 5));
    const d = (Math.hypot(x - cx, y - cy) * cellM) / r;
    const k = y * W + x;
    h[k] = Math.max(h[k], top * (1 - smooth(0.05, 1.15, d)));
  }
}

/* ---------- regions: priority flood downhill from each summit ---------- */
const id = new Uint8Array(W * H);
{
  const buckets = Array.from({ length: 800 }, () => []);
  const push = (k, label) => buckets[Math.min(799, Math.max(0, Math.round(h[k])))].push(k, label);
  const cell = (lat, lon) => Math.round(rowOf(lat)) * W + Math.round(colOf(lon));
  PEAKS.forEach(([slug, lat, lon], n) => {
    push(cell(lat, lon), n + 1);
    (EXTRA[slug] ?? []).forEach(([a, b]) => push(cell(a, b), n + 1));
  });
  OTHER.forEach(([lat, lon]) => push(cell(lat, lon), 8));
  let level = 799;
  while (level >= 5) {
    const b = buckets[level];
    if (!b.length) { level--; continue; }
    const label = b.pop(), k = b.pop();
    if (id[k]) continue;
    id[k] = label;
    const x = k % W, y = (k / W) | 0;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + a, ny = y + c;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx;
      if (id[q] || h[q] < 5) continue;
      push(q, label);
      level = Math.max(level, Math.min(799, Math.round(h[q])));
    }
  }
}

/* ---------- water ---------- */
const water = new Uint8Array(W * H);
const lakes = {};
{
  const osm = JSON.parse(fs.readFileSync(path.join(CACHE, "water.json"), "utf8"));
  const stamp = (x, y, r, v) => {
    for (let b = Math.floor(y - r - 1); b <= y + r + 1; b++) for (let a = Math.floor(x - r - 1); a <= x + r + 1; a++) {
      if (a < 0 || b < 0 || a >= W || b >= H) continue;
      const d = Math.hypot(a - x, b - y), k = Math.round(v * (1 - smooth(r - 0.6, r + 0.6, d)));
      if (k > water[b * W + a]) water[b * W + a] = k;
    }
  };
  for (const e of osm.elements) {
    const geo = e.geometry ?? e.members?.find((m) => m.role === "outer")?.geometry;
    if (!geo) continue;
    const pts = geo.map((g) => [colOf(g.lon), rowOf(g.lat)]);
    if (e.tags.waterway) {
      for (let k = 1; k < pts.length; k++) {
        const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1;
        for (let t = 0; t <= n; t++) stamp(x0 + ((x1 - x0) * t) / n, y0 + ((y1 - y0) * t) / n, 0.75, 215);
      }
      continue;
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    let cells = 0, low = Infinity;
    const S = 3;
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++)
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.max(...xs)); x++) {
        let hit = 0;
        for (let a = 0; a < S * S; a++) {
          const px = x - 0.5 + ((a % S) + 0.5) / S, py = y - 0.5 + (((a / S) | 0) + 0.5) / S;
          let inside = false;
          for (let p = 0, q = pts.length - 1; p < pts.length; q = p++) {
            const [xi, yi] = pts[p], [xj, yj] = pts[q];
            if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
          }
          if (inside) hit++;
        }
        if (!hit) continue;
        cells++;
        low = Math.min(low, h[y * W + x]);
        water[y * W + x] = Math.max(water[y * W + x], Math.round((hit / (S * S)) * 255));
      }
    if (e.tags.name && cells) {
      const cx = geo.reduce((s, g) => s + g.lon, 0) / geo.length, cy = geo.reduce((s, g) => s + g.lat, 0) / geo.length;
      lakes[e.tags.name] = { lon: +cx.toFixed(5), lat: +cy.toFixed(5), h: Math.round(low) };
    }
  }
}

/* ---------- baked light (slow: skipped with --keep-light) ---------- */
const cellKm = ((BOUNDS.east - BOUNDS.west) * KM_LON) / (W - 1);
const hk = (x, y) => {
  if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return 0;
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * W + i;
  return (((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + W] * (1 - u) + h[k + W + 1] * u) * v) / 1000) * EXAGGERATION;
};
/** Direction towards the sun, in world axes (x east, z south). Mirrored in src/three/config.ts. */
const SUNS = { dawn: { azimuth: 78, elevation: 13 }, day: { azimuth: 125, elevation: 36 } };
const sunVis = ({ azimuth, elevation }) => {
  const a = (azimuth * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), slope = Math.tan((elevation * Math.PI) / 180);
  const o = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const base = hk(i, j);
    let vis = 1;
    for (let t = 1.2; t < 190; t *= 1.06, t += 0.35) {
      const d = t * cellKm, ray = base + d * slope;
      if (ray > 1.7) break;
      vis = Math.min(vis, 0.5 + (ray - hk(i + dx * t, j + dy * t)) / (d * 0.09));
      if (vis <= 0) break;
    }
    o[j * W + i] = Math.round(Math.max(0, vis) * 255);
  }
  return o;
};
const bake = !process.argv.includes("--keep-light");
const dawn = bake && sunVis(SUNS.dawn), day = bake && sunVis(SUNS.day);
const sky = new Uint8Array(W * H);
if (bake) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const base = hk(i, j);
  let open = 0;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    let m = 0;
    for (const t of [1.5, 3, 5, 8, 13, 20, 30, 45]) m = Math.max(m, (hk(i + dx * t, j + dy * t) - base) / (t * cellKm));
    open += 1 - m / Math.sqrt(1 + m * m);
  }
  sky[j * W + i] = Math.round((open / 12) * 255);
}

/* ---------- write textures ---------- */
fs.mkdirSync(OUT, { recursive: true });
const write = (name, fn) => {
  const png = new PNG({ width: W, height: H, colorType: 2 });
  for (let k = 0; k < W * H; k++) {
    const [r, g, b] = fn(k);
    png.data.set([r, g, b, 255], k * 4);
  }
  const buf = PNG.sync.write(png, { colorType: 2, deflateLevel: 9 });
  fs.writeFileSync(path.join(OUT, name), buf);
  console.log(name, (buf.length / 1024).toFixed(0) + " KB");
};
write("height.png", (k) => { const v = Math.round(h[k] * HEIGHT_SCALE); return [v >> 8, v & 255, water[k]]; });
if (bake) write("light.png", (k) => [dawn[k], day[k], sky[k]]);
write("regions.png", (k) => [id[k] * 30, 0, 0]);

/* ---------- vector drawings ---------- */
const simplify = (pts, tol) => {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let m = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay);
    for (let k = a + 1; k < b; k++) {
      const d = L < 1e-6 ? Math.hypot(pts[k][0] - ax, pts[k][1] - ay) : Math.abs((bx - ax) * (ay - pts[k][1]) - (ax - pts[k][0]) * (by - ay)) / L;
      if (d > m) { m = d; mi = k; }
    }
    if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, k) => keep[k]);
};
const mountains = {};
PEAKS.forEach(([slug, lat, lon, ele], n) => {
  let x0 = W, x1 = 0, y0 = H, y1 = 0, top = 0;
  for (let k = 0; k < W * H; k++) if (id[k] === n + 1) {
    const x = k % W, y = (k / W) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); top = Math.max(top, h[k]);
  }
  x0 -= 3; y0 -= 3; x1 += 3; y1 += 3;
  // Resample so even the smallest hill yields smooth lines.
  const up = Math.max(1, Math.ceil(170 / Math.max(x1 - x0, y1 - y0)));
  const gw = (x1 - x0) * up + 1, gh = (y1 - y0) * up + 1, grid = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const x = Math.min(W - 2, x0 + i / up), y = Math.min(H - 2, y0 + j / up), xi = x | 0, yi = y | 0, u = x - xi, v = y - yi;
    const g = (a, b) => { const k = (yi + b) * W + xi + a; return id[k] === n + 1 ? h[k] : 0; };
    grid[j * gw + i] = (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v;
  }
  const levels = 11, scale = 400 / Math.max(gw, gh);
  const paths = contours().size([gw, gh]).thresholds(Array.from({ length: levels }, (_, k) => top * (0.07 + (0.88 * k) / (levels - 1))))(grid).map((c) =>
    c.coordinates.flatMap((poly) => poly).map((ring) => ring.map(([x, y]) => [x * scale, y * scale]))
      .filter((r) => r.length > 14 * up ** 0.5).map((r) => simplify(r, 0.45)).filter((r) => r.length > 5)
      .map((r) => "M" + r.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z").join(""));
  // Ridge line seen from the east: highest ground at each latitude.
  const ridge = [];
  for (let y = y0; y <= y1; y++) { let m = 0; for (let x = x0; x <= x1; x++) if (id[y * W + x] === n + 1) m = Math.max(m, h[y * W + x]); ridge.push(Math.round(m)); }
  mountains[slug] = {
    lat, lon, elevation: ele, demTop: Math.round(top),
    world: [+(((lon - (BOUNDS.west + BOUNDS.east) / 2) * KM_LON).toFixed(3)), +((-(lat - (BOUNDS.south + BOUNDS.north) / 2) * KM_LAT).toFixed(3))],
    spanKm: [+((x1 - x0 - 6) * cellKm).toFixed(2), +((y1 - y0 - 6) * cellKm).toFixed(2)],
    contour: { width: Math.round(gw * scale), height: Math.round(gh * scale), paths },
    ridge,
  };
});
const haversine = (a, b) => {
  const R = 6371, r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const legs = ROUTE.slice(1).map((s, k) => +haversine(mountains[ROUTE[k]], mountains[s]).toFixed(2));
const total = legs.reduce((a, b) => a + b, 0);
const samples = 420, profile = [];
for (let s = 0; s <= samples; s++) {
  let d = (s / samples) * total, k = 0;
  while (k < legs.length - 1 && d > legs[k]) d -= legs[k++];
  const a = mountains[ROUTE[k]], b = mountains[ROUTE[k + 1]], t = Math.min(1, d / legs[k]);
  const x = colOf(a.lon + (b.lon - a.lon) * t), y = rowOf(a.lat + (b.lat - a.lat) * t);
  profile.push(Math.round((hk(x, y) * 1000) / EXAGGERATION));
}
let acc = 0;
const stops = [0, ...legs.map((l) => +((acc += l) / total).toFixed(4))];
const skyline = [];
for (let y = 60; y < H - 40; y += 2) { let m = 0; for (let x = 0; x < W; x++) m = Math.max(m, h[y * W + x], h[(y + 1) * W + x]); skyline.push(Math.round(m)); }

fs.writeFileSync(path.join(ROOT, "src/data/terrain.json"), JSON.stringify({
  bounds: BOUNDS, grid: [W, H], heightScale: HEIGHT_SCALE, exaggeration: EXAGGERATION,
  sizeKm: [+((BOUNDS.east - BOUNDS.west) * KM_LON).toFixed(3), +((BOUNDS.north - BOUNDS.south) * KM_LAT).toFixed(3)],
  suns: SUNS, mountains, route: { order: ROUTE, legsKm: legs, stops, profile }, skyline, lakes,
}));
for (const [s, m] of Object.entries(mountains)) console.log(s, "dem", m.demTop, "official", m.elevation, "span", m.spanKm, "contour bytes", m.contour.paths.join("").length);
console.log("legs", legs, "json KB", (fs.statSync(path.join(ROOT, "src/data/terrain.json")).size / 1024).toFixed(0));
console.log(lakes);
