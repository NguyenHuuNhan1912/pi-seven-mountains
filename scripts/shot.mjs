/** Dev helper: node scripts/shot.mjs <outDir> <base> <spec...>   spec = name|path|WxH|theme|scrollTarget|clickSelector|waitMs */
import { chromium } from "playwright-core";
import fs from "node:fs";

const [out, base, ...specs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all(specs.map(async (spec) => {
  const [name, url, size, theme, target, click, wait] = spec.split("|");
  const [width, height] = size.split("x").map(Number);
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 700, isMobile: width < 700, deviceScaleFactor: 1 });
  await ctx.addInitScript((t) => localStorage.setItem("that-son-theme", t), theme || "dark");
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text().slice(0, 500)); });
  page.on("pageerror", (e) => errors.push("PAGE " + e.message.slice(0, 500)));
  try {
    await page.goto(base + url, { waitUntil: "load", timeout: 45000 });
    if (!/nostage/.test(name)) await page.waitForFunction(() => document.querySelector("[data-stage=ready]"), null, { timeout: 45000 }).catch(() => errors.push("stage not ready"));
    if (target) {
      await page.evaluate((s) => {
        const [id, f = "0"] = s.split("@");
        const el = document.getElementById(id);
        window.scrollTo(0, (el ? el.getBoundingClientRect().top + scrollY : 0) + Number(f) * innerHeight);
      }, target);
      await page.waitForTimeout(900);
    }
    if (click) { await page.locator(click).first().click({ timeout: 5000 }).catch((e) => errors.push("click " + e.message.slice(0, 200))); }
    await page.waitForTimeout(Number(wait || 3500));
    await page.screenshot({ path: `${out}/${name}.png`, timeout: 20000 });
  } catch (e) { errors.push("FAIL " + e.message.slice(0, 300)); }
  console.log(name, [...new Set(errors)].join("\n   ") || "clean");
  await ctx.close();
}));
await browser.close();
