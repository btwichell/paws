// Renders each .card in brain-facts.html to web/brain/<id>.png (1200x900).
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
await page.goto(`file://${join(here, "brain-facts.html")}`);
await page.evaluate(() => document.fonts.ready);
for (const card of await page.$$(".card")) {
  const id = await card.getAttribute("id");
  await card.screenshot({ path: join(here, "../web/brain", `${id}.png`) });
  console.log(`web/brain/${id}.png`);
}
await browser.close();
