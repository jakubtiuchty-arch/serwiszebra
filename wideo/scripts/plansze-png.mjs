// Plansze HTML → PNG 3840×2160 (4K): każda <section class="slide" id="..."> osobno.
// Użycie: node scripts/plansze-png.mjs kalibracja-1-zd400-zd600
// Playwright bierze się z głównego node_modules repo. Lokalnie raz: npx playwright install chromium.
// W chmurze Claude: CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/plansze-png.mjs ...
import { chromium } from 'playwright'
import { join } from 'node:path'

const katalog = join(import.meta.dirname, '../../docs/youtube', process.argv[2] ?? '', 'plansze')
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
await page.goto('file://' + join(katalog, 'plansze.html'))
await page.evaluate(() => document.fonts.ready)
const ids = await page.$$eval('section.slide', (els) => els.map((e) => e.id))
for (const id of ids) await page.locator('#' + id).screenshot({ path: join(katalog, `${id}.png`) })
await browser.close()
console.log(`${ids.length} plansz → ${katalog}`)
