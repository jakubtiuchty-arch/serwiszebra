// Generuje src/zt231/Seria.ts: które filmy serii „jedna usterka = jeden film” (ZT231, ZT111, ZT220, ZT230) mają już choreografię.
// Wystarczy, że plik tematu eksportuje komponent o nazwie ze sluga (zt231-ribbon-out -> Zt231RibbonOut). Użycie: node scripts/zt-seria.mjs
// ZT_KAT=zt411: to samo dla serii ZT411/ZT421 (src/zt411, eksporty Zt411…/Zt421…, foldery zt411-…/zt421-…, plik src/zt411/Seria.ts)
// ZT_KAT=zt510: seria ZT510 (src/zt510, eksporty Zt510…, foldery zt510-…, plik src/zt510/Seria.ts)
// ZT_KAT=zt610: seria ZT610/ZT620 (src/zt610, eksporty Zt610…/Zt620…, foldery zt610-…/zt620-…, plik src/zt610/Seria.ts)
// ZT_KAT=zd220: seria ZD220/ZD230 (src/zd220, eksporty Zd220d…/Zd220t…/Zd230d…/Zd230t…, foldery zd220d-… itd., plik src/zd220/Seria.ts)
// ZT_KAT=zd62x: seria ZD620/ZD621 (src/zd62x, eksporty Zd620d…/Zd620t…/Zd621d…/Zd621t…, foldery zd620d-… itd., plik src/zd62x/Seria.ts)
// ZT_KAT=gk420: seria GK420/GC420 (src/gk420, eksporty Gk420d…/Gk420t…/Gc420d…/Gc420t…, foldery gk420d-… itd., plik src/gk420/Seria.ts)
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
const KAT = process.env.ZT_KAT || 'zt231'
const Z4 = KAT === 'zt411' || KAT === 'zt510' || KAT === 'zt610' || KAT === 'zd220' || KAT === 'zd62x' || KAT === 'gk420' // seria na zestawie ZT411 (Film z ../zt231)
const WZOR = KAT === 'gk420' ? [/export const (G[kc]420[dt]\w+) = utworzFilm\(/g, /^g[kc]420[dt]-/] : KAT === 'zd62x' ? [/export const (Zd62[01][dt]\w+) = utworzFilm\(/g, /^zd62[01][dt]-/] : KAT === 'zd220' ? [/export const (Zd2[23]0[dt]\w+) = utworzFilm\(/g, /^zd2[23]0[dt]-/] : KAT === 'zt610' ? [/export const (Zt6[12]0\w+) = utworzFilm\(/g, /^zt6[12]0-/] : KAT === 'zt510' ? [/export const (Zt510\w+) = utworzFilm\(/g, /^zt510-/] : Z4 ? [/export const (Zt4[12]1\w+) = utworzFilm\(/g, /^zt4[12]1-/] : [/export const (Zt(?:231r?|111|220|230)\w+) = utworzFilm\(/g, /^zt(231r?|111|220|230)-/]
const kat = new URL(`../src/${KAT}/`, import.meta.url)
const docs = new URL('../../docs/youtube/', import.meta.url)
const naz = (s) => s.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('')
const film = []
for (const p of readdirSync(kat).filter((x) => x.endsWith('.tsx')).sort()) {
  const t = readFileSync(new URL(p, kat), 'utf8')
  for (const m of t.matchAll(WZOR[0])) film.push([m[1], p.slice(0, -4)])
}
const slugi = readdirSync(docs).filter((s) => WZOR[1].test(s) && existsSync(new URL(`${s}/slowa.json`, docs)))
const l = film.map(([n, p], i) => {
  const s = slugi.find((x) => naz(x) === n)
  if (!s) throw new Error(`Brak folderu docs/youtube dla ${n} (${p}.tsx)`)
  return { n, p, s, i }
})
// --slugi <Plik>: foldery filmów z tego pliku; --podglad <Plik> <cel>: wejście Remotion tylko z tym tematem
const [tryb, plik, cel] = process.argv.slice(2)
const wyb = tryb ? l.filter((x) => x.p === plik) : l
if (tryb && !wyb.length) throw new Error(`${plik}.tsx nie eksportuje żadnego filmu (export const ZtNNN… = utworzFilm(…))`)
if (tryb === '--slugi') {
  console.log(wyb.map((x) => x.s).join('\n'))
  process.exit(0)
}
const src = new URL(`../src/${KAT}/`, import.meta.url).pathname
const yt = docs.pathname
if (tryb === '--podglad') {
  const im = wyb.map(({ n, p, s, i }) => `import { ${n} } from '${src}${p}'\nimport d${i} from '${yt}${s}/sceny.json'\nimport s${i} from '${yt}${s}/slowa.json'`).join('\n')
  const ko = wyb.map(({ n, s, i }) => `<Composition key="${s}" id="${s}" component={${n}} durationInFrames={Math.round(d${i}.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: d${i}, slowa: s${i}, katalog: '${s}', probki: 20, skala: 1 }} />`).join('\n    ')
  writeFileSync(cel, `// Plik generowany przez scripts/zt-seria.mjs --podglad\nimport React from 'react'\nimport { Composition, registerRoot } from 'remotion'\n${im}\nregisterRoot(() => (\n  <>\n    ${ko}\n  </>\n))\n`)
  process.exit(0)
}
const imp = l.map(({ n, p, s, i }) => `import { ${n} } from './${p}'\nimport d${i} from '../../../docs/youtube/${s}/sceny.json'\nimport s${i} from '../../../docs/youtube/${s}/slowa.json'`).join('\n')
writeFileSync(new URL('Seria.ts', kat), `// Plik generowany przez scripts/zt-seria.mjs${KAT !== 'zt231' ? ` (ZT_KAT=${KAT})` : ''} — nie edytować ręcznie.\nimport type React from 'react'\nimport type { Dane, Slowa, Zt231Props } from '${Z4 ? '../zt231/Film' : './Film'}'\n${imp}\n\nexport const SERIA: { id: string; film: React.FC<Zt231Props>; dane: Dane; slowa: Slowa }[] = [\n${l.map(({ n, s, i }) => `  { id: '${s}', film: ${n}, dane: d${i} as Dane, slowa: s${i} as Slowa },`).join('\n')}\n]\n`)
console.log(l.map((x) => x.s).join('\n'))
