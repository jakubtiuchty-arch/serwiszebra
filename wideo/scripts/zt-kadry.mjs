// Wiele kadrów filmu w jednej przeglądarce (szybsze niż zt231-kadry.sh): SERWIS=<paczka> node scripts/zt-kadry.mjs <slug> <wynik.jpg> <klatki> [skala] [próbki] [kolumny]
import { createRequire } from 'node:module'
import { mkdtempSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const req = createRequire(import.meta.url)
const { openBrowser, selectComposition, renderStill } = req('@remotion/renderer')
const [slug, out, kl, sk = '0.35', pr = '6', kol = '4'] = process.argv.slice(2)
const serveUrl = process.env.SERWIS
const D = mkdtempSync(join(tmpdir(), 'zt-kadry-'))

const chromiumOptions = { gl: 'angle' }
const logLevel = 'error'
const b = await openBrowser('chrome', { chromiumOptions })
try {
  const inputProps = { probki: +pr, skala: +sk }
  const composition = await selectComposition({ serveUrl, id: slug, inputProps, logLevel, puppeteerInstance: b, chromiumOptions, onBrowserLog: () => {} })
  const F = []
  for (const k of kl.split(',')) {
    const output = `${D}/${String(F.length).padStart(3, '0')}.jpg`
    await renderStill({ composition, serveUrl, output, frame: +k, imageFormat: 'jpeg', jpegQuality: 90, scale: +sk, inputProps, logLevel, puppeteerInstance: b, chromiumOptions, onBrowserLog: () => {} })
    F.push(output)
  }
  execFileSync('magick', ['montage', ...F, '-tile', `${kol}x`, '-geometry', '+4+4', out])
} finally {
  await b.close({ silent: true })
  rmSync(D, { recursive: true, force: true })
}
