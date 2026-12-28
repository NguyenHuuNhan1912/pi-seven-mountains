/** Fails when a locale is missing keys, has extra keys, or changes an ICU placeholder. */
import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(import.meta.dirname, "../messages");
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${p}${k}.`) : [[p + k, v]]));
const read = (f) => new Map(flat(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))));
const base = read("vi.json");
const args = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
let bad = 0;
for (const f of fs.readdirSync(dir)) {
  const m = read(f);
  const problems = [
    ...[...base.keys()].filter((k) => !m.has(k)).map((k) => `missing ${k}`),
    ...[...m.keys()].filter((k) => !base.has(k)).map((k) => `extra ${k}`),
    ...[...base].filter(([k, v]) => m.has(k) && (args(v) !== args(m.get(k)) || !m.get(k).trim())).map(([k]) => `placeholder ${k}`),
  ];
  bad += problems.length;
  console.log(f, m.size, problems.length ? problems.join("; ") : "ok");
}
process.exit(bad ? 1 : 0);
