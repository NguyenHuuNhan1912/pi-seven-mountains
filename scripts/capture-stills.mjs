/** Renders the poster, fallback and social images from the live scene: node scripts/capture-stills.mjs [base] */
import { chromium } from "playwright-core";
import sharp from "sharp";
import fs from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
fs.mkdirSync("public/stage", { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const jobs = [
  { file: "hero-dark.webp", theme: "dark", size: [1920, 1080], title: false },
  { file: "hero-light.webp", theme: "light", size: [1920, 1080], title: false },
  { file: "og.jpg", theme: "dark", size: [1200, 630], title: true },
];
await Promise.all(jobs.map(async ({ file, theme, size: [width, height], title }) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.addInitScript(([t, keep]) => {
    localStorage.setItem("that-son-theme", t);
    // The poster sits under a real heading, so it must not carry the words itself.
    if (!keep) CanvasRenderingContext2D.prototype.fillText = () => {};
  }, [theme, title]);
  await page.goto(`${base}/vi?quality=high`, { waitUntil: "load" });
  await page.waitForSelector("[data-stage=ready]", { timeout: 45000 });
  await page.addStyleTag({ content: "header,main,nextjs-portal,[role=status]{visibility:hidden!important} main *{visibility:hidden!important}" });
  await page.waitForTimeout(6000);
  const shot = sharp(await page.screenshot());
  await (file.endsWith("jpg") ? shot.jpeg({ quality: 84, mozjpeg: true }) : shot.webp({ quality: 74 })).toFile(`public/stage/${file}`);
}));
await browser.close();
