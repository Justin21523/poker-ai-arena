import { chromium } from "playwright";
import { mkdir, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const screenshotDir = path.join(root, "docs/demo/screenshots");
const videoDir = path.join(root, "docs/demo/video");
const baseUrl = process.env.DEMO_BASE_URL || "http://127.0.0.1:4173";

await mkdir(screenshotDir, { recursive: true });
await mkdir(videoDir, { recursive: true });

const browser = await chromium.launch();
const shots = [
  ["home-desktop.png", 1440, 900],
  ["lobby-desktop.png", 1440, 900],
  ["mobile.png", 390, 900],
];

for (const [file, width, height] of shots) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  if (file.includes("lobby")) {
    const button = page.getByRole("button", { name: /start|play|lobby|enter/i }).first();
    if (await button.count()) {
      await button.click();
      await page.waitForTimeout(500);
    }
  }
  await page.screenshot({ path: path.join(screenshotDir, file), fullPage: true });
  await page.close();
}

const context = await browser.newContext({
  viewport: { width: 1280, height: 820 },
  recordVideo: { dir: videoDir, size: { width: 1280, height: 820 } },
});
const page = await context.newPage();
await page.goto(baseUrl, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
const startButton = page.getByRole("button", { name: /start|play|lobby|enter/i }).first();
if (await startButton.count()) {
  await startButton.click();
  await page.waitForTimeout(1000);
}
const video = page.video();
await context.close();
await browser.close();

if (video) {
  const webmPath = await video.path();
  const target = path.join(videoDir, "demo-walkthrough.webm");
  if (existsSync(webmPath)) {
    await rename(webmPath, target);
  }
}

console.log(`Captured demo assets in ${path.relative(root, "docs/demo")}`);
