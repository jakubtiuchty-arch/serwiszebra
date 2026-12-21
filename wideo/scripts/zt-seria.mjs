// Generuje src/zt231/Seria.ts: które filmy serii „jedna usterka = jeden film” mają już choreografię.
// Wystarczy, że plik tematu eksportuje komponent o nazwie ze sluga (zt231-ribbon-out -> Zt231RibbonOut). Użycie: node scripts/zt-seria.mjs
// ZT_KAT=zt411: to samo dla serii ZT411/ZT421 (src/zt411, eksporty Zt411…/Zt421…, foldery zt411-…/zt421-…, plik src/zt411/Seria.ts)
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
const KAT = process.env.ZT_KAT || 'zt231'
const Z4 = KAT === 'zt411'
const kat = new URL(`../src/${KAT}/`, import.meta.url)
const docs = new URL('../../docs/youtube/', import.meta.url)
const naz = (s) => s.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('')
const film = []
for (const p of readdirSync(kat).filter((x) => x.endsWith('.tsx')).sort()) {
  const t = readFileSync(new URL(p, kat), 'utf8')
  for (const m of t.matchAll(Z4 ? /export const (Zt4[12]1\w+) = utworzFilm\(/g : /export const (Zt(?:231r?|111)\w+) = utworzFilm\(/g)) film.push([m[1], p.slice(0, -4)])
}
const slugi = readdirSync(docs).filter((s) => (Z4 ? /^zt4[12]1-/ : /^zt(231r?|111)-/).test(s) && existsSync(new URL(`${s}/slowa.json`, docs)))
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
writeFileSync(new URL('Seria.ts', kat), `// Plik generowany przez scripts/zt-seria.mjs${Z4 ? ' (ZT_KAT=zt411)' : ''} — nie edytować ręcznie.\nimport type React from 'react'\nimport type { Dane, Slowa, Zt231Props } from '${Z4 ? '../zt231/Film' : './Film'}'\n${imp}\n\nexport const SERIA: { id: string; film: React.FC<Zt231Props>; dane: Dane; slowa: Slowa }[] = [\n${l.map(({ n, s, i }) => `  { id: '${s}', film: ${n}, dane: d${i} as Dane, slowa: s${i} as Slowa },`).join('\n')}\n]\n`)
console.log(l.map((x) => x.s).join('\n'))
