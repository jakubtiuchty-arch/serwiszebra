// Plansze HTML → PNG w 2× rozdzielczości: 16:9 (1920×1080) → 3840×2160, Short 9:16 (1080×1920) → 2160×3840.
// Każda <section class="slide" id="..."> osobno.
// Użycie: node scripts/plansze-png.mjs kalibracja-1-zd400-zd600
// Playwright bierze się z głównego node_modules repo. Lokalnie raz: npx playwright install chromium.
// W chmurze Claude: CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/plansze-png.mjs ...
import { chromium } from 'playwright'
import { join } from 'node:path'

// Inter i JetBrains Mono z Google Fonts — lokalnie (macOS) nie są zainstalowane, a bez nich plansze
// wychodzą innym krojem niż w chmurze. Gdy sieci nie ma, zostają fonty systemowe.
const FONTY = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=block'

const katalog = join(import.meta.dirname, '../../docs/youtube', process.argv[2] ?? '', 'plansze')
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
await page.goto('file://' + join(katalog, 'plansze.html'))
try {
  await page.addStyleTag({ url: FONTY })
  await page.evaluate(async () => {
    await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Inter`)))
    await Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 40px "JetBrains Mono"`)))
  })
} catch {
  console.warn('Brak Google Fonts — plansze z fontami systemowymi')
}
await page.evaluate(() => document.fonts.ready)
// Elementy z data-pojawia wskakują w filmie później (elementy-png.mjs + Film.tsx) — na planszy ich nie ma
await page.addStyleTag({ content: '[data-pojawia] { visibility: hidden !important; }' })
// Okno co najmniej tak duże jak plansza (pionowe plansze Shorta są wyższe niż 1080)
const { w, h } = await page.$eval('section.slide', (e) => ({ w: e.offsetWidth, h: e.offsetHeight }))
await page.setViewportSize({ width: Math.max(1920, w), height: Math.max(1080, h) })
const ids = await page.$$eval('section.slide', (els) => els.map((e) => e.id))
for (const id of ids) await page.locator('#' + id).screenshot({ path: join(katalog, `${id}.png`) })
await browser.close()
console.log(`${ids.length} plansz ${w}×${h} → ${katalog}`)
