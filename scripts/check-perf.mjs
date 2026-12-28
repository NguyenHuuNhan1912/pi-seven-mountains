/** Frame rate per section and start-up long tasks: node scripts/check-perf.mjs [base] */
import { chromium } from "playwright-core";
const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
// One at a time: parallel pages would share the GPU and spoil the numbers.
for (const [q, w, h, slow] of [["high", 1920, 1080, 1], ["medium", 1440, 900, 1], ["low", 390, 844, 4]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
  await page.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); });
  if (slow > 1) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.start"); }
  await page.goto(`${base}/vi?quality=${q}`);
  await page.waitForSelector("[data-stage=ready]", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(1500);
  const long = await page.evaluate(() => window.__long);
  console.log(q, `${w}x${h}`, `cpu/${slow}`, "blocking", long.reduce((s, [, d]) => s + d - 50, 0), "ms", JSON.stringify(long.filter((l) => l[1] > 90)));
  if (slow > 1) {
    const { profile } = await cdp.send("Profiler.stop");
    const self = new Map(); const by = new Map(profile.nodes.map((n) => [n.id, n]));
    profile.samples.forEach((id, i) => { const f = by.get(id).callFrame; const k = `${f.functionName || "anon"} ${f.url.split("/").pop().slice(0, 14)}:${f.lineNumber}:${f.columnNumber}`; self.set(k, (self.get(k) ?? 0) + profile.timeDeltas[i] / 1000); });
    console.log([...self].filter(([k]) => !/idle|program/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `   ${Math.round(v)}ms ${k}`).join("\n"));
  }
  const out = [];
  for (const id of ["home", "explore", "map", "journey"]) {
    await page.evaluate((i) => scrollTo(0, document.getElementById(i).getBoundingClientRect().top + scrollY + innerHeight * (i === "home" ? 0 : 0.2)), id);
    await page.waitForTimeout(1800);
    out.push(`${id} ${await page.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; const d = performance.now() - t; if (d > 1500) r(Math.round((n * 1000) / d)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }))} fps`);
  }
  console.log("  ", out.join(", "));
  await page.close();
}
await browser.close();
