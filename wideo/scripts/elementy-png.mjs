// Elementy plansz do animacji w Remotion (np. pola z modelami, które po kolei lekko się powiększają).
// W plansze.html oznacz element atrybutem data-anim. Skrypt zapisuje każdy taki element jako osobny PNG
// z przezroczystym tłem (z marginesem na poświatę) do plansze/anim/<plansza>-<n>.png i dopisuje do sceny
// w sceny.json pole "elementy": [{ src, x, y, w, h }] — pozycje w układzie 1920×1080.
// Plansza PNG zostaje bez zmian (element jest też na niej), animowana kopia leży dokładnie na nim.
// Użycie (po plansze-png.mjs): node scripts/elementy-png.mjs kalibracja-4-zt-przyciski
import { chromium } from 'playwright'
import { join } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const FONTY = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=block'
const MARGINES = 40 // px w układzie 1920×1080 — na box-shadow / poświatę

const film = process.argv[2]
if (!film) throw new Error('Podaj katalog filmu, np. kalibracja-4-zt-przyciski')
const katalog = join(import.meta.dirname, '../../docs/youtube', film)
const plansze = join(katalog, 'plansze')
mkdirSync(join(plansze, 'anim'), { recursive: true })

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
await page.goto('file://' + join(plansze, 'plansze.html'))
try {
  await page.addStyleTag({ url: FONTY })
  await page.evaluate(async () => {
    await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Inter`)))
  })
} catch {
  console.warn('Brak Google Fonts — elementy z fontami systemowymi')
}
await page.evaluate(() => document.fonts.ready)
// Przezroczyste tło: bez tła strony, slajdów i ich ozdobnych ::before
await page.addStyleTag({ content: 'html, body, .slide { background: transparent !important; } .slide::before { display: none !important; }' })

const wynik = {}
const ids = await page.$$eval('section.slide', (els) => els.filter((e) => e.querySelector('[data-anim]')).map((e) => e.id))
for (const id of ids) {
  const ile = await page.$$eval(`#${id} [data-anim]`, (els) => els.length)
  wynik[id] = []
  for (let i = 0; i < ile; i++) {
    const r = await page.evaluate(([id, i]) => {
      const slide = document.getElementById(id)
      slide.scrollIntoView({ block: 'start' })
      const el = slide.querySelectorAll('[data-anim]')[i]
      for (const x of slide.querySelectorAll('*')) x.style.visibility = 'hidden'
      el.style.visibility = 'visible'
      for (const x of el.querySelectorAll('*')) x.style.visibility = 'visible'
      const s = slide.getBoundingClientRect()
      const e = el.getBoundingClientRect()
      return { sx: s.x, sy: s.y, x: e.x - s.x, y: e.y - s.y, w: e.width, h: e.height }
    }, [id, i])
    const M = MARGINES
    const plik = `anim/${id}-${i + 1}.png`
    await page.screenshot({
      path: join(plansze, plik),
      omitBackground: true,
      clip: { x: r.sx + r.x - M, y: r.sy + r.y - M, width: r.w + 2 * M, height: r.h + 2 * M },
    })
    wynik[id].push({ src: `plansze/${plik}`, x: +(r.x - M).toFixed(2), y: +(r.y - M).toFixed(2), w: +(r.w + 2 * M).toFixed(2), h: +(r.h + 2 * M).toFixed(2) })
    await page.evaluate((id) => {
      for (const x of document.getElementById(id).querySelectorAll('*')) x.style.visibility = ''
    }, id)
  }
}
await browser.close()

const scenyPlik = join(katalog, 'sceny.json')
const dane = JSON.parse(readFileSync(scenyPlik, 'utf8'))
for (const s of dane.sceny) {
  const id = s.plansza.replace(/\.png$/, '')
  if (wynik[id]) s.elementy = wynik[id]
  else delete s.elementy
}
writeFileSync(scenyPlik, JSON.stringify(dane, null, 2) + '\n')
for (const [id, el] of Object.entries(wynik)) console.log(`${id}: ${el.length} elementów`)
