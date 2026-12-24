import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AbsoluteFill, Audio, Easing, Img, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import type * as THREE from 'three'
import { naEkran, nowySwiat, rysuj, type Kadr, type Swiat, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, KAT, OUT, SZARY, TLO, TUSZ, clamp01, drga, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { IOQ, Napis, SPR, bieg, ciemno, glosnoscMuzyki, lot, type Dane, type Dzw, type Kl, type Slowa, type Zt231Props } from '../zt231/Film'
import { ROLKA_R, torEtykiet, torTasmy, GILZA_T } from './etykiety'
import { SKOK, DrukarkaFilm, type Rodzaj } from './film'
import type { Wersja } from './model'
import { Rekwizyty } from './rekwizyty'
import { ATAK, ZIEL, ZOLTE, ZRODLO, bry, kl, led, miesz, nawlekanie, otworzKlape, sprzet, swiatlo, wBok, wlozRolke, zalane } from './Zestaw'

// Reklama porównawcza: ZD220d, ZD220t, ZD230d i ZD230t w jednym świecie 3D. Motyw: nazwa modelu to kod z dwóch części.
// Litera: „d” = żółta (bez taśmy), „t” = zielona (z taśmą). Liczba: „230” = niebieska (szybciej, sieć, obcinak, taśma 300 m).
// Płytka litery albo liczby rozlewa się w tło następnej sceny. Osobny komponent, bo zestaw serii (Zestaw.tsx) prowadzi jedną drukarkę.

const NIEB = '#2E86F0'
const W4: Wersja[] = ['ZD220d', 'ZD220t', 'ZD230d', 'ZD230t']
const H = Object.fromEntries(W4.map((w) => [w, sprzet(w)])) as Record<Wersja, ReturnType<typeof sprzet>>

// ───────────────────────── świat: cztery drukarki i rekwizyty ─────────────────────────

class Zespol {
  constructor(public d: Record<Wersja, DrukarkaFilm>, public r: Rekwizyty) {}
  zeruj() {
    for (const w of W4) this.d[w].g.visible = false
    this.r.zeruj()
  }
  /** drukarka w początkowym stanie, z zieloną diodą, postawiona w (x, z) i obrócona o ry */
  daj(w: Wersja, x = 0, z = 0, ry = 0, y = 0): DrukarkaFilm {
    const d = this.d[w]
    d.zeruj()
    d.g.position.set(x, y, z)
    d.g.rotation.y = ry
    led(d, 'g')
    return d
  }
}
type Plan = { sw: Swiat; z: Zespol }
let wspolny: Plan | null = null
const useZespol = (): Plan | null => {
  const [gotowe, ustaw] = useState<Plan | null>(wspolny)
  const [uchwyt] = useState(() => delayRender('porównanie: zasoby', { timeoutInMilliseconds: 180000 }))
  useEffect(() => {
    const font = (plik: string, zakres: string) => new FontFace('InterHC', `url(${staticFile(KAT + 'fonty/' + plik)}) format('woff2')`, { weight: '100 900', unicodeRange: zakres })
    const fonty = [
      font('inter-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
      font('inter-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB'),
    ]
    const zebra = new Promise<HTMLImageElement>((ok, zle) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => zle(new Error('brak logo Zebry'))
      i.src = staticFile(KAT + 'obrazy/logo-zebra.png')
    })
    Promise.all([zebra, ...fonty.map((f) => f.load())]).then(([z]) => {
      fonty.forEach((f) => document.fonts.add(f))
      if (!wspolny) {
        const sw = nowySwiat()
        const d = Object.fromEntries(W4.map((w) => [w, new DrukarkaFilm({ zebra: z as HTMLImageElement }, w, true)])) as Record<Wersja, DrukarkaFilm>
        W4.forEach((w) => sw.scena.add(d[w].g))
        const r = new Rekwizyty()
        sw.scena.add(r.g)
        wspolny = { sw, z: new Zespol(d, r) }
      }
      ustaw(wspolny)
      continueRender(uchwyt)
    })
  }, [uchwyt])
  return gotowe
}

type Scena = {
  od: number
  doo?: number
  /** nowa scena otwiera się kołem z punktu ekranu p (px) */
  krag?: { p: (t: number) => [number, number]; dl: number }
  kadr: (t: number) => Kadr
  ust: (c: Kadr, t: number) => Ustawienia
  stan: (z: Zespol, t: number, c: Kadr) => void
}
const Plotno4: React.FC<{ plan: Plan; t: number; s: Scena; probki: number; skala: number; style?: React.CSSProperties }> = ({ plan, t, s, probki, skala, style }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    rysuj(
      ref.current,
      plan.sw,
      t,
      (tt) => {
        const kadr = s.kadr(tt)
        plan.z.zeruj()
        s.stan(plan.z, tt, kadr)
        return { kadr, ust: s.ust(kadr, tt) }
      },
      { w: Math.round(1920 * skala), h: Math.round(1080 * skala), probki, migawka: 0.55 / 60 }
    )
  })
  return <canvas ref={ref} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, ...style }} />
}

// ───────────────────────── nazwa modelu jako kod: płytki litery i liczby ─────────────────────────

const KOL = { d: ZOLTE, t: ZIEL, '220': '#C6D0D7', '230': NIEB } as const
const NA = { d: TUSZ, t: '#FFFFFF', '220': TUSZ, '230': '#FFFFFF' } as const
type Czesc = keyof typeof KOL
/** fragment nazwy z płytką koloru: x = 0 sam tekst, 1 = płytka */
const Kawalek: React.FC<{ c: Czesc; x: number; szary?: number }> = ({ c, x, szary = 0 }) => (
  <span style={{ position: 'relative', display: 'inline-block', padding: `0 ${(0.14 * x).toFixed(4)}em`, margin: `0 ${(0.035 * x).toFixed(4)}em` }}>
    <span style={{ position: 'absolute', left: 0, right: 0, top: '-0.02em', bottom: '-0.06em', borderRadius: '0.16em', background: KOL[c], opacity: clamp01(x * 2.5), transform: `scale(${lerp(0.72, 1, x)})` }} />
    <span style={{ position: 'relative', color: miesz(miesz(TUSZ, '#A9B5BD', szary), NA[c], x) }}>{c}</span>
  </span>
)
/** x, y = środek nazwy (px); lit, licz = płytka litery i liczby 0..1 */
const Nazwa: React.FC<{ w: Wersja; x: number; y: number; rozm: number; lit?: number; licz?: number; szary?: number; sk?: number; kryc?: number; plytka?: boolean; bezLit?: boolean }> = ({ w, x, y, rozm, lit = 0, licz = 0, szary = 0, sk = 1, kryc = 1, plytka, bezLit }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sk})`, opacity: kryc, fontSize: rozm, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.08, whiteSpace: 'nowrap', color: miesz(TUSZ, '#A9B5BD', szary), ...(plytka ? { background: '#FFFFFF', borderRadius: '0.26em', padding: '0.1em 0.26em 0.14em' } : {}) }}>
    ZD
    <Kawalek c={w.slice(2, 5) as Czesc} x={licz} szary={szary} />
    {bezLit ? null : <Kawalek c={w[5] as Czesc} x={lit} szary={szary} />}
  </div>
)
/** płytki w jednym rzędzie; to, co już widać, stoi na środku pod nazwą (szer = szerokości płytek w px) */
const Rzadek: React.FC<{ x: number; y: number; t: number; doo: number; l: { tx: React.ReactNode; od: number; szer: number; nieb?: boolean; goly?: boolean }[] }> = ({ x, y, t, doo, l }) => (
  <div style={{ position: 'absolute', left: x + l.reduce((s, e, i) => s + (i ? ((e.szer + 14) / 2) * (1 - k(t, e.od - 0.14, e.od + 0.16, IO)) : 0), 0), top: y, transform: 'translate(-50%,-50%)', display: 'flex', gap: 14, alignItems: 'center', opacity: 1 - k(t, doo - 0.14, doo) }}>
    {l.map((e, i) => {
      const we = k(t, e.od, e.od + 0.24, SPR)
      return <span key={i} style={{ opacity: clamp01(we * 2), transform: `scale(${lerp(0.8, 1, we)})`, background: e.goly ? undefined : e.nieb ? NIEB : '#FFFFFF', color: e.nieb ? '#FFFFFF' : TUSZ, borderRadius: 14, padding: e.goly ? '0 2px 6px' : '6px 22px 10px', fontSize: 54, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>{e.tx}</span>
    })}
  </div>
)
/** płytka z tekstem (jak napisy serii), środek w (x, y) */
const Plakietka: React.FC<{ tx: React.ReactNode; x: number; y: number; t: number; od: number; doo: number; rozm?: number; kol?: string; naK?: string }> = ({ tx, x, y, t, od, doo, rozm = 54, kol = '#FFFFFF', naK = TUSZ }) => {
  if (t < od || t > doo) return null
  const we = k(t, od, od + 0.24, SPR)
  return <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.8, 1, we)})`, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.14, doo)), background: kol, color: naK, borderRadius: 16, padding: '8px 26px 12px', fontSize: rozm, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.15, whiteSpace: 'nowrap' }}>{tx}</div>
}
const WiFi: React.FC<{ x: number }> = ({ x }) => (
  <svg width={58} height={46} viewBox="0 0 58 46" style={{ marginRight: 14, verticalAlign: '-6px' }}>
    <circle cx={29} cy={39} r={5.6} fill="#FFFFFF" />
    {[12, 22, 32].map((r, i) => (
      <path key={r} d={`M${29 - r * 0.72} ${39 - r * 0.72} A${r} ${r} 0 0 1 ${29 + r * 0.72} ${39 - r * 0.72}`} fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={k(x, i * 0.28, i * 0.28 + 0.4)} />
    ))}
  </svg>
)

// ───────────────────────── choreografia ─────────────────────────

type Nakl = (t: number) => React.ReactNode
const film = (T: Tf, dane: Dane) => {
  const S = (n: number) => dane.sceny[n - 1].od
  const KON = dane.koniec
  const U: Scena[] = []
  const N: Nakl[] = []
  const L: Linia[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })
  const napis = (tx: string, od: number, doo: number, o: { x?: number; y?: number; rozm?: number } = {}) => L.push({ od, doo, x: o.x ?? 960, y: o.y ?? 80, rozm: o.rozm ?? 62, halo: TLO, grupy: [{ tx, od }] })
  const szeroko = (c: Kadr, p: Partial<Ustawienia> = {}) => swiatlo(c, { cienR: 62, cienCel: [0, 6, 10], ...p })

  /** wielkie słowa z lewej strony kadru (dwie linie), pod nimi mniejszy dopisek */
  const slowa = (l: string[], od: number, doo: number, o: { rozm: number; y: number; kol: string; pod?: string; podOd?: number }) =>
    N.push((t) => {
      if (t < od - 0.02 || t > doo + 0.02) return null
      const wy = k(t, doo - 0.14, doo, IN)
      return (
        <div style={{ position: 'absolute', left: 92, top: o.y, opacity: 1 - wy, transform: `translateY(${-22 * wy}px)`, color: o.kol, whiteSpace: 'nowrap' }}>
          {l.map((tx, i) => {
            const we = k(t, od + 0.09 * i, od + 0.26 + 0.09 * i, OUT)
            return <div key={tx} style={{ fontSize: o.rozm, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.12, opacity: clamp01(we * 2.4), transform: `translateX(${(1 - we) * -70}px)` }}>{tx}</div>
          })}
          {o.pod && <div style={{ marginTop: 26, fontSize: 66, fontWeight: 650, letterSpacing: '-0.022em', opacity: k(t, o.podOd!, o.podOd! + 0.18), transform: `translateX(${(1 - k(t, o.podOd!, o.podOd! + 0.26, OUT)) * -40}px)` }}>{o.pod}</div>}
        </div>
      )
    })
  /** nazwa modelu z boku kadru i pod nią kolejne wartości (pierwsza duża); x = środek */
  const bok = (w: Wersja, x: number, y: number, od: number, doo: number, l: [string, number][], o: { bezLit?: boolean; lit?: boolean; duzy?: number } = {}) =>
    N.push((t) => {
      if (t < od || t > doo) return null
      const we = k(t, od, od + 0.26, SPR)
      return (
        <>
          <Nazwa w={w} x={x} y={y} rozm={o.lit ? 78 : 92} licz={1} lit={o.lit ? 1 : 0} bezLit={o.bezLit} plytka sk={lerp(0.8, 1, we)} kryc={clamp01(we * 2) * (1 - k(t, doo - 0.14, doo))} />
          {l.map(([tx, a], i) => <Plakietka key={tx} t={t} od={a} doo={doo} x={x} y={y + (i ? 252 : 138)} rozm={i ? 50 : (o.duzy ?? 66)} tx={tx} />)}
        </>
      )
    })

  // ═════ 1–2. Cztery drukarki w rzędzie, nad każdą jej nazwa. „Litera” i „liczba” zapalają płytki ═════
  const XR = [-38.4, -12.8, 12.8, 38.4] // miejsca w rzędzie
  const s3 = S(3)
  const kLit = T(2, 'litera')
  const kLicz = T(2, 'liczba')
  const p220 = T(1, 'zd')
  const p230 = T(1, 'zd', 2)
  const skok = (t: number, a: number, b: number) => k(t, a - 0.1, a + 0.2, SPR) * (1 - k(t, b, b + 0.35, IOQ))
  const rzad: Kl[] = [
    { t: 0, az: -2, el: 17, d: 170, cel: [0, 16.2, 5], fov: 22 },
    { t: S(2), az: 0, el: 17, d: 166, cel: [0, 16.2, 5], fov: 22 },
    { t: kLicz + 0.3, az: 1, el: 17, d: 163, cel: [0, 16.2, 5], fov: 22 },
    { t: s3 + 0.5, az: 2, el: 17, d: 150, cel: [-5, 16.2, 5], fov: 22 },
  ]
  const kadrR = (t: number) => lot(t, rzad, { dryf: 0.5 })
  const wyb1 = (t: number, w: Wersja) => (w.startsWith('ZD220') ? skok(t, p220, p230 - 0.25) : skok(t, p230, S(2) - 0.2))
  const DRUK: Record<Wersja, Rodzaj> = { ZD220d: 'adres', ZD220t: 'druk', ZD230d: 'adres', ZD230t: 'kod' }
  const wyd1 = (t: number) => bieg(t, 0.1, 1.5, 7) + bieg(t, 5.6, 7.6, 5)
  U.push({
    od: 0,
    kadr: kadrR,
    ust: (c) => szeroko(c),
    stan: (z, t) => W4.forEach((w, i) => {
      const d = z.daj(w, XR[i], 9 * wyb1(t, w))
      const p = wyd1(t)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 3 + p, druk: DRUK[w] })
    }),
  })
  /** środek nazwy nad drukarką w rzędzie (px) */
  const nadD = (c: Kadr, x: number, z: number): [number, number] => {
    const [px, py] = naEkran(c, [x, 25.6, z])
    // wszystkie nazwy stoją na jednej linii, tylko wysunięta drukarka obniża swoją
    return [px, naEkran(c, [0, 25.6, 0])[1] + py - naEkran(c, [x, 25.6, 0])[1]]
  }
  const RN = 84
  N.push((t) => {
    if (t > s3 + 0.2) return null
    const c = kadrR(t)
    const zn = 1 - k(t, s3 + 0.02, s3 + 0.18)
    return W4.map((w, i) => {
      const s = wyb1(t, w)
      const [x, y] = nadD(c, XR[i], 9 * s)
      const lt = k(t, kLit + i * 0.05, kLit + 0.26 + i * 0.05, SPR)
      const lc = k(t, kLicz + i * 0.05, kLicz + 0.26 + i * 0.05, SPR)
      return <Nazwa key={w} w={w} x={x} y={y} rozm={RN} lit={lt} licz={lc} sk={lerp(0.92, 1, k(t, 0, 0.16, OUT)) * (1 + 0.07 * s)} kryc={zn} />
    })
  })
  napis('Drukarki etykiet Zebra', -0.2, S(2) + 0.1, { y: 74, rozm: 78 })
  napis('4 modele, 2 różnice', T(2, 'cztery') - 0.05, s3 - 0.02, { y: 74, rozm: 78 })
  dz('uderzenie', 0.06, 0.8)
  dz('druk', 0.1, 0.4, { dl: 1.35 })
  dz('nasun', p220, 0.4)
  dz('nasun', p230, 0.4)
  dz('przelacznik', kLit + 0.06, 0.6)
  dz('przelacznik', kLicz + 0.06, 0.6)

  // ═════ 3. „d”: klapa w górę, wpada sama rolka etykiet. BEZ TAŚMY ═════
  /** środek płytki z literą „d” przy ZD220d, z niej rozlewa się żółty */
  const plytD = (t: number): [number, number] => {
    const [x, y] = nadD(kadrR(t), XR[0], 0)
    return [x + RN * 1.9, y]
  }
    const k3: Kl[] = [
    { t: s3 - 0.1, az: -20, el: 15, d: 78, cel: [0, 11.6, 0], fov: 26 },
    { t: T(3, 'taśmy') - 0.05, az: -28, el: 18, d: 86, cel: [0, 13.8, 0], fov: 26 },
    { t: S(4) + 0.4, az: -33, el: 20, d: 83, cel: [0, 13.2, 0], fov: 26 },
  ]
  // drukarka stoi z prawej, wielkie słowa z lewej: nic ich nie zasłania
  const kad3 = (t: number) => wBok(lot(t, k3), 0.21)
  const eK = T(3, 'etykiety')
  U.push({
    od: s3,
    doo: S(4) + 0.6,
    krag: { p: plytD, dl: 0.46 },
    kadr: kad3,
    ust: (c) => zalane(ZOLTE, c),
    stan: (z, t) => {
      const d = z.daj('ZD220d')
      otworzKlape(d, t, s3 + 0.3, s3 + 1.0)
      wlozRolke(d, t, { a: eK - 0.75, b: eK - 0.02, c: eK + 0.12, e: eK + 0.62 }, { druk: 'puste' })
    },
  })
  slowa(['BEZ', 'TAŚMY'], T(3, 'bez') - 0.05, S(4) - 0.02, { rozm: 200, y: 320, kol: TUSZ, pod: 'Kupujesz same etykiety', podOd: T(3, 'kupujesz') - 0.05 })
  dz('szum', s3, 0.4)
  dz('pokrywa', s3 + 0.36, 0.55)
  dz('uderzenie', T(3, 'bez') + 0.04, 0.55)
  dz('kaseta', eK - 0.02, 0.6)

  // ═════ 4. Wydruk z czasem blednie; na paczkę w zupełności wystarczy ═════
  const s4 = S(4)
  const bled = T(4, 'czasem')
  const kPacz = T(4, 'na')
  const wyst4 = 25
  const k4: Kl[] = [
    { t: s4 - 0.2, az: -24, el: 42, d: 50, cel: [-1.5, 3.4, 22], fov: 26 },
    { t: kPacz + 0.2, az: -15, el: 48, d: 42, cel: [-1.2, 3, 23], fov: 26 },
  ]
  U.push({
    od: s4,
    doo: kPacz + 0.4,
    krag: { p: () => [960, 760], dl: 0.42 },
    kadr: (t) => lot(t, k4),
    ust: (c) => swiatlo(c),
    stan: (z, t) => {
      const d = z.daj('ZD220d')
      const g = lerp(1, 0.7, k(t, bled, bled + 0.95, IO))
      d.etykiety({ posuw: 4 * SKOK, wystaje: wyst4, druk: 'kod' })
      d.wydruk.gestosc({ od: -1e6, l: g, p: g })
    },
  })
  dz('szum', s4, 0.35)
  const przyk = T(4, 'wystarczy') + 0.04
  const k4b: Kl[] = [
    { t: kPacz - 0.2, az: -30, el: 20, d: 100, cel: [0, 9, 0], fov: 26 },
    { t: przyk, az: -20, el: 15, d: 86, cel: [0, 11.4, 2], fov: 26 },
    { t: S(5) + 0.5, az: -16, el: 14, d: 82, cel: [0, 11.4, 2], fov: 26 },
  ]
  U.push({
    od: kPacz - 0.12,
    doo: S(5) + 0.6,
    krag: { p: () => [960, 560], dl: 0.42 },
    kadr: (t) => lot(t, k4b),
    ust: (c) => swiatlo(c),
    stan: (z, t) => {
      const { paczka, kurier } = z.r
      const w = 1 - k(t, kPacz - 0.1, kPacz + 0.55, Easing.out(Easing.poly(3)))
      paczka.visible = kurier.visible = true
      paczka.position.set(-70 * w, 0, 0)
      const u = k(t, przyk - 0.62, przyk, Easing.bezier(0.5, 0, 0.3, 1))
      kurier.position.set(lerp(20, 0, u), lerp(4, 10.2, u), lerp(46, 12.03, u))
      kurier.rotation.set(lerp(-0.9, 0, u), lerp(0.7, 0, u), lerp(-0.3, 0, u))
      kurier.visible = t > przyk - 0.64
    },
  })
  dz('szum', kPacz - 0.1, 0.35)
  dz('dotyk', przyk, 0.9)
  napis('Z czasem blednie', bled - 0.05, kPacz - 0.14, { x: 1590, y: 320, rozm: 68 })
  napis('Etykiety kurierskie', T(4, 'kurierską') - 0.05, S(5) - 0.04, { x: 1010, y: 33, rozm: 72 })

  // ═════ 5. „t”: taśma barwiąca wchodzi do drukarki. Z TAŚMĄ ═════
  const s5 = S(5)
  const nie5 = T(5, 'nie')
  const k5: Kl[] = [
    { t: s5 - 0.1, az: -20, el: 13, d: 92, cel: [0, 14, 0], fov: 26 },
    { t: T(5, 'taśmą') - 0.05, az: -28, el: 14, d: 94, cel: [0, 17.6, 0], fov: 26 },
    { t: nie5 + 0.3, az: -32, el: 14, d: 88, cel: [0, 18.2, 0], fov: 26 },
  ]
  const tas = nawlekanie({ gil: s5 + 1.0, rol: s5 + 1.45, pas: s5 + 1.6, gora: s5 + 2.4, n1: s5 + 2.45, n2: s5 + 2.95 })
  U.push({
    od: s5,
    doo: nie5 + 0.5,
    krag: { p: () => BADT, dl: 0.46 },
    kadr: (t) => wBok(lot(t, k5), 0.23),
    ust: (c) => zalane(ZIEL, c),
    stan: (z, t) => {
      const d = z.daj('ZD220t')
      otworzKlape(d, t, s5 + 0.08, s5 + 0.7)
      d.etykiety({ druk: 'puste', wystaje: 1.4 })
      tas(d, t)
    },
  })
  slowa(['Z TAŚMĄ', 'BARWIĄCĄ'], T(5, 'z') - 0.05, nie5 - 0.12, { rozm: 134, y: 390, kol: '#FFFFFF' })
  dz('szum', s5, 0.4)
  dz('pokrywa', s5 + 0.14, 0.55)
  dz('klik', s5 + 1.0, 0.5)
  dz('klik', s5 + 1.45, 0.55)
  dz('uderzenie', T(5, 'z') + 0.04, 0.55)
  dz('nasun', s5 + 2.1, 0.45)

  // „d” obok „t”: ten sam kod po czasie; patyczek pociera wydruk z taśmą i nic się nie ściera
  const XP = 7.4
  const trz = T(5, 'trudniej')
  const zet = T(5, 'zetrzeć')
  const k5b: Kl[] = [
    { t: nie5 - 0.2, az: -8, el: 46, d: 68, cel: [0, 2, 27], fov: 26 },
    { t: S(6) + 0.4, az: 4, el: 50, d: 60, cel: [0, 2, 28], fov: 26 },
  ]
  const kad5b = (t: number) => wBok(lot(t, k5b), 0.085)
  U.push({
    od: nie5 - 0.1,
    doo: S(6) + 0.6,
    krag: { p: () => [960, 700], dl: 0.42 },
    kadr: kad5b,
    ust: (c) => swiatlo(c, { cienR: 30, cienCel: [0, 4, 22] }),
    stan: (z, t) => {
      const a = z.daj('ZD220d', -XP - 2.2, 0)
      a.etykiety({ posuw: 4 * SKOK, wystaje: 26, druk: 'kod' })
      a.wydruk.gestosc({ od: -1e6, l: 0.7, p: 0.7 })
      const b = z.daj('ZD220t', XP + 2.2, -2.2)
      b.etykiety({ posuw: 4 * SKOK, wystaje: 28, druk: 'kod' })
      // gumka wjeżdża z prawej, trze tam i z powrotem po kodzie i odjeżdża: wydruk zostaje
      const [a0, b0] = [trz - 0.02, zet + 0.72]
      const wj = 1 - k(t, a0 - 0.42, a0, OUT) + k(t, b0, b0 + 0.42, IN)
      const { gumka } = z.r
      gumka.visible = t > a0 - 0.42 && t < b0 + 0.42
      const pr = k(t, a0, a0 + 0.12) * (1 - k(t, b0 - 0.12, b0))
      gumka.position.set(XP + 2.2 + 2.9 * Math.sin((t - a0) * 13) * pr + 26 * wj, 0.34 + 9 * wj, 27.6 + 5 * wj)
      gumka.rotation.set(0, 0.5, -0.14 - 0.3 * wj)
    },
  })
  N.push((t) => {
    if (t < nie5 - 0.02 || t > S(6) + 0.3) return null
    const c = kad5b(t)
    const [x1] = naEkran(c, [-XP - 2.2, 0.3, 27])
    const [x2] = naEkran(c, [XP + 2.2, 0.3, 27])
    const doo = S(6) - 0.02
    return (
      <>
        <Plakietka t={t} od={nie5 + 0.2} doo={doo} x={x1 - 40} y={952} rozm={66} kol={ZOLTE} tx="d: z czasem blednie" />
        <Plakietka t={t} od={nie5 + 0.28} doo={doo} x={x2 + 40} y={952} rozm={66} kol={ZIEL} naK="#FFFFFF" tx="t: nie blednie" />
      </>
    )
  })
  dz('szum', nie5 - 0.1, 0.35)
  dz('powietrze', trz + 0.1, 0.35)

  // ═════ 6. Towar, półka, sprzęt: trzy etykiety z drukarki „t” ═════
  const s6 = S(6)
  const X6 = [-39, 0, 39]
  const naS = [T(6, 'towar'), T(6, 'półki'), T(6, 'sprzęt')]
  const k6: Kl[] = [
    { t: s6 - 0.2, az: -6, el: 14, d: 168, cel: [-1, 11.6, 0], fov: 24 },
    { t: S(7) + 0.4, az: 5, el: 13, d: 160, cel: [0.6, 11.6, 0], fov: 24 },
  ]
  const kad6 = (t: number) => lot(t, k6, { dryf: 0.5 })
  U.push({
    od: s6,
    doo: S(7) + 0.6,
    krag: { p: () => [960, 560], dl: 0.42 },
    kadr: kad6,
    ust: (c) => szeroko(c),
    stan: (z, t) => {
      const r = z.r
      r.towar.visible = r.regal.visible = r.laptop.visible = true
      r.towar.position.x = X6[0]
      r.regal.position.x = X6[1]
      r.laptop.position.set(X6[2], 0, 4)
      const kon: [THREE.Mesh, V3, number][] = [
        [r.eTowar, [X6[0], 9.6, 10.53], 0],
        [r.eRegal, [X6[1], 9.4, 2.63], 0],
        [r.eSprzet, [X6[2] + r.POKR.p[0], r.POKR.p[1], 4 + r.POKR.p[2] + 0.03], r.POKR.rx],
      ]
      kon.forEach(([m, p, rx], i) => {
        const a = naS[i] + 0.12
        const u = k(t, a - 0.6, a, Easing.bezier(0.4, 0, 0.3, 1))
        m.visible = t > a - 0.62
        m.position.set(p[0] + 9 * (1 - u), p[1] + 5 * (1 - u) ** 2, p[2] + 118 * (1 - u))
        m.rotation.set(lerp(-0.7, rx, u), 0.8 * (1 - u), -0.25 * (1 - u))
      })
    },
  })
  N.push((t) => {
    if (t < s6 || t > S(7) + 0.4) return null
    const c = kad6(t)
    return ['Towar', 'Półki', 'Sprzęt'].map((tx, i) => <Plakietka key={tx} t={t} od={naS[i] - 0.04} doo={S(7) + 0.3} x={naEkran(c, [X6[i], 0, 14])[0]} y={900} rozm={62} tx={tx} />)
  })
  dz('szum', s6, 0.35)
  naS.forEach((a) => dz('dotyk', a + 0.12, 0.85))

  // ═════ 7. Liczba: wyścig w prawdziwym tempie, 102 i 152 mm/s ═════
  const s7 = S(7)
  const STA = T(7, 'zd') + 0.1
  const STO = S(8) - 0.1
  const X7 = 15.5
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 0, el: 24, d: 104, cel: [0, 9, 8], fov: 26 },
    { t: STA + 0.4, az: 0, el: 34, d: 122, cel: [0, 6, 17], fov: 26 },
    { t: STO - 0.2, az: 0, el: 47, d: 166, cel: [0, 0, 35.6], fov: 26 },
    { t: S(8) + 0.5, az: 0, el: 47, d: 168, cel: [0, 0, 36], fov: 26 },
  ]
  const kad7 = (t: number) => lot(t, k7, { dryf: 0.4 })
  U.push({
    od: s7,
    doo: S(8) + 0.6,
    krag: { p: () => BAD230, dl: 0.46 },
    kadr: kad7,
    ust: (c) => zalane(NIEB, c, { cienR: 52, cienCel: [0, 4, 26] }),
    stan: (z, t) => {
      for (const [w, x, v] of [['ZD220d', -X7, 10.2], ['ZD230d', X7, 15.2]] as [Wersja, number, number][]) {
        const p = bieg(t, STA, STO, v)
        z.daj(w, x).etykiety({ posuw: p, wystaje: 1.2 + p, druk: 'kod' })
      }
    },
  })
  bok('ZD220d', 262, 400, s7 + 0.3, S(8) + 0.12, [['do 102 mm/s', T(7, 'drukuje') - 0.05]], { bezLit: true })
  bok('ZD230d', 1658, 400, s7 + 0.4, S(8) + 0.12, [['do 152 mm/s', T(7, 'drukuje') + 0.05], ['o 50% szybciej', T(7, 'połowę') - 0.05]], { bezLit: true })
  dz('szum', s7, 0.4)
  dz('przelacznik', s7 + 0.4, 0.5)
  dz('druk', STA, 0.42, { dl: 1.6 })
  dz('druk', STA + 1.55, 0.42, { dl: 1.6 })
  dz('druk', STA + 3.1, 0.42, { dl: Math.max(0.4, STO - STA - 3.1) })

  // ═════ 8. Tył: USB w obu, Ethernet i Wi-Fi tylko w ZD230 ═════
  const s8 = S(8)
  const uUsb = T(8, 'be') + 0.02
  const uLan = T(8, 'ethernet') + 0.06
  const uWf = T(8, 'wifi')
  const X8 = 15
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 196, el: 20, d: 92, cel: [0, 9.6, -6], fov: 26 },
    { t: uUsb, az: 184, el: 17, d: 88, cel: [0, 9.2, -8], fov: 26 },
    { t: S(9) + 0.4, az: 173, el: 16, d: 84, cel: [-1, 9.2, -8], fov: 26 },
  ]
  const kad8 = (t: number) => lot(t, k8)
  U.push({
    od: s8,
    doo: S(9) + 0.6,
    krag: { p: () => [960, 420], dl: 0.42 },
    kadr: kad8,
    ust: (c) => swiatlo(c, { cienR: 44, cienCel: [0, 5, -10] }),
    stan: (z, t) => {
      const wsun = (a: number) => k(t, a - 0.42, a, Easing.bezier(0.5, 0, 0.7, 1))
      for (const [w, x] of [['ZD220d', X8], ['ZD230d', -X8]] as [Wersja, number][]) {
        const d = z.daj(w, x)
        d.etykiety({ wystaje: 1.4, druk: 'puste' })
        d.zasilanie(1)
        if (t > uUsb - 1.2) d.usb(wsun(uUsb) - 9 * (1 - k(t, uUsb - 1.2, uUsb - 0.5, OUT)))
        if (w === 'ZD230d' && t > uLan - 1.2) {
          const m = k(t, uLan, uLan + 0.12)
          d.lan(wsun(uLan) - 9 * (1 - k(t, uLan - 1.2, uLan - 0.5, OUT)), [m, m])
        }
      }
    },
  })
  N.push((t) => {
    if (t < s8 + 0.1 || t > S(9) + 0.3) return null
    const c = kad8(t)
    const kr = k(t, s8 + 0.16, s8 + 0.34) * (1 - k(t, S(9), S(9) + 0.14))
    const [xa, ya] = naEkran(c, [X8, 21.6, 0])
    const [xb] = naEkran(c, [-X8, 21.6, 0])
    const doo = S(9) + 0.14
    const wf = k(t, uWf - 0.1, uWf + 0.5, (x) => x)
    return (
      <>
        <Nazwa w="ZD220d" x={xa} y={ya - 66} rozm={100} licz={1} kryc={kr} bezLit />
        <Nazwa w="ZD230d" x={xb} y={ya - 66} rozm={100} licz={1} kryc={kr} bezLit />
        <Rzadek x={xa} y={ya + 48} t={t} doo={doo} l={[{ tx: 'USB', od: uUsb - 0.16, szer: 152 }]} />
        <Rzadek x={xb} y={ya + 48} t={t} doo={doo} l={[{ tx: 'USB', od: uUsb - 0.06, szer: 152 }, { tx: 'Ethernet', od: uLan - 0.1, nieb: true, szer: 264 }, { tx: 'albo', od: T(8, 'albo') - 0.04, goly: true, szer: 112 }, { tx: <><WiFi x={wf} />Wi-Fi</>, od: uWf - 0.06, nieb: true, szer: 250 }]} />
      </>
    )
  })
  dz('szum', s8, 0.35)
  dz('wtyczka', uUsb, 0.6)
  dz('wtyczka', uLan, 0.6)
  dz('lampka', uWf + 0.1, 0.5)

  // ═════ 9. Obcinak: trzy cięcia; sieć i obcinak wybiera się przy zamówieniu ═════
  const s9 = S(9)
  const HC = H.ZD230d
  const SN = -1.54 // miejsce noża na drodze etykiety (cm od krawędzi wylotu)
  const CI: [number, number, number][] = [
    [s9 + 0.02, T(9, 'obcinak') + 0.1, SKOK],
    [T(9, 'sieć') + 0.05, T(9, 'wybierz') + 0.16, SKOK],
    [T(9, 'bo') - 0.1, T(9, 'ich') + 0.05, SKOK],
  ]
  const k9: Kl[] = [
    kl(s9 - 0.1, HC.K.obcinak, { az: -34, el: 22, dm: 2.02, cel: [0, 9.6, HC.OBC[2] - 2] }),
    kl(CI[0][1], HC.K.obcinak, { az: -26, el: 18, dm: 1.94, cel: [0, 9.2, HC.OBC[2]] }),
    kl(S(10) + 0.4, HC.K.obcinak, { az: -10, el: 23, dm: 2.02, cel: [0, 10.2, HC.OBC[2] + 1] }),
  ]
  U.push({
    od: s9,
    doo: S(10) + 0.6,
    krag: { p: () => [1290, 500], dl: 0.42 },
    kadr: (t) => lot(t, k9),
    ust: (c) => swiatlo(c),
    stan: (z, t) => {
      const d = z.daj('ZD230d')
      let p = 0
      let w = 0
      let noz = 0
      const spada: { i: number; s1: number; pos: number; c: number }[] = []
      CI.forEach(([a, c, dl], i) => {
        if (t >= c) spada.push({ i, s1: SN + dl, pos: SN + p + dl, c })
        const x = dl * k(t, a, c - 0.1, IO)
        p += x
        w = t >= c ? 0 : w + x
        noz = Math.max(noz, k(t, c - 0.09, c, IN) * (1 - k(t, c + 0.09, c + 0.26, OUT)))
      })
      d.obetnij(true, 0)
      d.etykiety({ posuw: SN + p, wystaje: SN + w, druk: 'druk' })
      d.obetnij(true, noz)
      for (const { i, s1, pos, c } of spada) {
        const u = k(t, c + 0.05, c + 0.62, IN)
        const Tk = torEtykiet(bry('d'), 'd', ROLKA_R.d, true, Math.round((1 - u) * 20) / 20)
        const [a, b] = [Tk.p(SN + 0.02), Tk.p(s1 - 0.02)]
        const wys = Tk.p((SN + s1) / 2)[1]
        d.odciete(i, SN, s1, { posuw: pos, druk: 'druk', T: Tk, p: [0.7 * i * u, (0.05 + i * 0.03 - wys) * u, 5.4 * Math.pow(u, 0.62)], rx: Math.atan2(b[1] - a[1], b[0] - a[0]) * u })
      }
    },
  })
  N.push((t) => (t < s9 + 0.16 || t > S(10) + 0.2 ? null : <Nazwa w="ZD230d" x={214} y={116} rozm={88} licz={1} kryc={k(t, s9 + 0.18, s9 + 0.34) * (1 - k(t, S(10), S(10) + 0.14))} plytka bezLit />))
  napis('Obcinak', T(9, 'obcinak') - 0.05, T(9, 'sieć') - 0.1, { x: 1090, y: 63, rozm: 72 })
  napis('Sieć i obcinak: wybór przy zamówieniu', T(9, 'sieć', 1) + 0.1, S(10) - 0.04, { x: 1110, y: 66, rozm: 66 })
  dz('szum', s9, 0.35)
  CI.forEach(([a, c]) => {
    dz('druk', a, 0.32, { dl: c - a - 0.1 })
    dz('ciecie', c, 0.6)
  })

  // ═════ 10. Taśma 74 m i 300 m w jednej skali ═════
  const s10 = S(10)
  const X10 = 13.4
  const wl = T(10, 'mieści') + 0.55 // rolki siadają na trzpieniach
  const k10: Kl[] = [
    { t: s10 - 0.1, az: -8, el: 16, d: 132, cel: [0, 16.4, 4], fov: 26 },
    { t: wl - 0.4, az: -13, el: 13, d: 122, cel: [0, 17.2, 2], fov: 26 },
    { t: S(11) + 0.4, az: -17, el: 12, d: 116, cel: [0, 18, 0], fov: 26 },
  ]
  const kad10 = (t: number) => lot(t, k10)
  const RZ = { ZD220t: 1.7, ZD230t: 3.3 } as Record<Wersja, number>
  U.push({
    od: s10,
    doo: S(11) + 0.6,
    krag: { p: () => [960, 560], dl: 0.42 },
    kadr: kad10,
    ust: (c) => zalane(NIEB, c, { cienR: 44, cienCel: [0, 10, 4] }),
    stan: (z, t) => {
      for (const [w, x] of [['ZD220t', -X10], ['ZD230t', X10]] as [Wersja, number][]) {
        const d = z.daj(w, x)
        d.otworz(1)
        d.etykiety({ druk: 'puste', wystaje: 1.4 })
        const rz = RZ[w]
        const u = 1 - k(t, wl - 0.75, wl, Easing.bezier(0.45, 0, 0.3, 1))
        const pas = k(t, wl + 0.1, wl + 1.0, IOQ)
        const To = torTasmy(d.b, rz, GILZA_T + 0.03)
        d.barwiaca({
          rz,
          rn: GILZA_T + 0.03 + 0.1 * k(t, wl + 0.9, wl + 1.4),
          do: lerp(0.01, To.L + 2.6, pas),
          posuw: 0.9 * To.L * pas + 0.5 * (t - s10) * u + 3 * k(t, wl + 1.0, wl + 1.6),
          folia: t > wl + 0.1,
          pz: [0, 2.6 * Math.sin(Math.PI * Math.min(1, u)) + 0 * u, 24 * u],
        })
      }
    },
  })
  bok('ZD220t', 232, 400, s10 + 0.3, S(11) + 0.12, [['74 m', s10 + 0.5]], { lit: true, duzy: 104 })
  bok('ZD230t', 1688, 400, s10 + 0.4, S(11) + 0.12, [['300 m', T(10, 'taśmę') - 0.05], ['4 razy dłuższa', T(10, 'cztery') - 0.05]], { lit: true, duzy: 104 })
  dz('szum', s10, 0.4)
  dz('kaseta', wl, 0.65)
  dz('nasun', wl + 0.5, 0.4)

  // ═════ 11–12. Rząd czterech: pasujące modele wychodzą do przodu; potem wszystkie z prawej i adres ═════
  const s11 = S(11)
  const s12 = S(12)
  const W1 = T(11, 'de')
  const W2 = T(11, 'te')
  const W3 = T(11, 'zd')
  const wyb = (t: number, w: Wersja) => {
    const a = w[5] === 'd' ? k(t, W1 - 0.12, W1 + 0.24, SPR) * (1 - k(t, T(11, 'etykiety') - 0.15, T(11, 'etykiety') + 0.25, IOQ)) : 0
    const b = w[5] === 't' ? k(t, W2 - 0.12, W2 + 0.24, SPR) * (1 - k(t, T(11, 'drukujesz') - 0.15, T(11, 'drukujesz') + 0.25, IOQ)) : 0
    const c = w.startsWith('ZD230') ? k(t, W3 - 0.12, W3 + 0.24, SPR) * (1 - k(t, s12 - 0.1, s12 + 0.4, IOQ)) : 0
    return { a, b, c, s: Math.max(a, b, c) }
  }
  /** ile sceny jest „wybrane”: reszta szarzeje i cofa się */
  const jest = (t: number) => Math.max(...W4.map((w) => wyb(t, w).s))
  // plansza końcowa: „d” z przodu, „t” za nimi, wszystkie przy prawej krawędzi
  const ZB = k
  const zbior = (t: number) => ZB(t, s12 - 0.05, s12 + 1.25, Easing.bezier(0.5, 0, 0.15, 1))
  const KONC: [number, number][] = [[-11.6, 13], [-11.6, -17], [11.6, 13], [11.6, -17]]
  const gdzie = (t: number, i: number): [number, number] => {
    const { s } = wyb(t, W4[i])
    const u = zbior(t)
    const z = 9 * s - 8 * clamp01(jest(t) - s)
    return [lerp(XR[i], KONC[i][0], u), lerp(z, KONC[i][1], u)]
  }
  const ad = T(12, 'serwis')
  const li = T(12, 'linki')
  const k11: Kl[] = [
    { t: s11 - 0.1, az: -1.5, el: 17, d: 176, cel: [0, 16.4, 6], fov: 22 },
    { t: s12 - 0.1, az: 1.5, el: 17, d: 172, cel: [0, 16.4, 6], fov: 22 },
    { t: s12 + 1.35, az: -17, el: 17, d: 218, cel: [-33, 12.6, -9], fov: 22 },
    { t: li + 1.2, az: -19, el: 17, d: 216, cel: [-33, 12.6, -9.6], fov: 22 },
  ]
  const kad11 = (t: number) => lot(t, k11, { dryf: 0.5 * (1 - k(t, KON - 5.5, KON - 4.1)) })
  U.push({
    od: s11 - 0.06,
    krag: { p: () => [960, 560], dl: 0.46 },
    kadr: kad11,
    ust: (c) => szeroko(c, { cienCel: [0, 6, 6] }),
    stan: (z, t) => W4.forEach((w, i) => {
      const [x, zz] = gdzie(t, i)
      const d = z.daj(w, x, zz)
      const e = w[5] === 'd' ? [W1] : [W2]
      if (w.startsWith('ZD230')) e.push(W3)
      const p = e.reduce((s, a) => s + bieg(t, a, a + 0.75, 7.2), 0) + bieg(t, ad - 0.1, ad + 0.65, w.startsWith('ZD230') ? 0 : 7.2)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 1.4 + p, druk: DRUK[w] })
    }),
  })
  N.push((t) => {
    if (t < s11 + 0.05) return null
    const c = kad11(t)
    const u = zbior(t)
    return W4.map((w, i) => {
      const [x, z] = gdzie(t, i)
      const { a, b, c: cc, s } = wyb(t, w)
      const tt = w[5] === 't'
      // nazwy schodzą na czas przejazdu i wracają przy gotowej grupie: „t” nad drukarką, „d” pod etykietą
      if (t > s12 + 0.2) {
        const we = k(t, s12 + 1.0 + 0.07 * i, s12 + 1.26 + 0.07 * i, SPR)
        const [qx, qy] = naEkran(c, tt ? [x + (i > 1 ? 3 : -2.4), 24, z] : [x - 6.6, 0, z + 28])
        return <Nazwa key={w} w={w} x={qx} y={qy} rozm={56} lit={1} licz={1} sk={lerp(0.8, 1, we)} kryc={clamp01(we * 2)} />
      }
      const [px, py] = nadD(c, x, z)
      const szary = clamp01(jest(t) - s)
      return <Nazwa key={w} w={w} x={px} y={py} rozm={RN} lit={Math.max(a, b)} licz={cc} szary={0.85 * szary} sk={1 + 0.02 * s - 0.16 * szary} kryc={k(t, s11 + 0.12, s11 + 0.3) * (1 - k(t, s12 - 0.04, s12 + 0.12))} />
    })
  })
  /** odpowiedź: zastosowanie i płytka z częścią nazwy, która do niego pasuje */
  const odp = (tx: string, od: number, c: Czesc, ch: number, doo: number) =>
    N.push((t) => {
      if (t < od - 0.02 || t > doo + 0.02) return null
      const we = k(t, od, od + 0.24, SPR)
      const x = k(t, ch, ch + 0.26, SPR)
      return (
        <div style={{ position: 'absolute', left: 960, top: 122, transform: `translate(-50%,-50%) scale(${lerp(0.86, 1, we)})`, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.14, doo)), display: 'flex', alignItems: 'center', background: '#FFFFFF', borderRadius: 24, padding: '14px 40px 18px', fontSize: 78, fontWeight: 750, letterSpacing: '-0.025em', lineHeight: 1.12, whiteSpace: 'nowrap', color: TUSZ }}>
          {tx}
          <span style={{ display: 'inline-block', width: `${(c.length > 1 ? 2.62 : 1.12) * x}em`, height: '1.1em', position: 'relative', clipPath: 'inset(-0.2em -0.2em -0.2em 0.1em)' /* płytka wysuwa się zza napisu i nie zasłania ostatniej litery */ }}>
            <span style={{ position: 'absolute', right: 0, top: '0.02em', bottom: '-0.02em', width: c.length > 1 ? '2.3em' : '0.86em', borderRadius: '0.18em', background: KOL[c], color: NA[c], display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, opacity: clamp01(x * 2.2 - 0.6), transform: `scale(${lerp(0.6, 1, x)})` }}>{c}</span>
          </span>
        </div>
      )
    })
  odp('Paczki', T(11, 'paczki') - 0.05, 'd', W1, T(11, 'etykiety') - 0.12)
  odp('Etykiety na lata', T(11, 'etykiety') - 0.02, 't', W2, T(11, 'drukujesz') - 0.12)
  odp('Dużo druku albo sieć', T(11, 'drukujesz') - 0.02, '230', W3, s12 - 0.06)
  dz('szum', s11, 0.45)
  for (const a of [W1, W2, W3]) {
    dz('uderzenie', a + 0.06, 0.55)
    dz('druk', a, 0.35, { dl: 0.75 })
  }
  dz('szum', s12 + 0.1, 0.45)

  // ═════ nazwy w rogu (sceny 3–6): która litera jest teraz omawiana ═════
  const RB = 58
  const BY = 86
  /** środki płytek w rogu, z nich rozlewają się kolory scen 5 i 7 */
  const BADT: [number, number] = [282, BY]
  const BAD230: [number, number] = [478, BY]
  N.push((t) => {
    if (t < s3 + 0.2 || t > s7 + 0.5) return null
    const we = k(t, s3 + 0.28, s3 + 0.5, SPR)
    const zm = k(t, s5 - 0.28, s5 - 0.02, IO) // litera „d” obraca się w „t”
    const lic = k(t, s7 - 0.3, s7 - 0.04, SPR)
    return (
      <div style={{ position: 'absolute', left: 52, top: BY, transform: `translate(0,-50%) translateY(${(1 - we) * -150}px)`, opacity: 1 - k(t, s7 + 0.1, s7 + 0.4), display: 'flex', gap: 24, background: '#FFFFFF', borderRadius: 20, padding: '10px 24px 14px', fontSize: RB, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.08, whiteSpace: 'nowrap', color: TUSZ }}>
        {(['220', '230'] as Czesc[]).map((n) => (
          <span key={n}>
            ZD
            <Kawalek c={n} x={n === '230' ? lic : 0} />
            <span style={{ display: 'inline-block', perspective: 400 }}>
              <span style={{ display: 'inline-block', transform: `rotateX(${zm < 0.5 ? -180 * zm : 180 * (1 - zm)}deg)` }}>
                <Kawalek c={zm < 0.5 ? 'd' : 't'} x={1} />
              </span>
            </span>
          </span>
        ))}
      </div>
    )
  })
  void drga
  return { U, N, L, D, ad, li, zgl: s12 }
}

/** adres i logo na planszy końcowej; lewa połowa pusta na miniatury z ekranu końcowego YouTube */
const Koncowa: React.FC<{ t: number; ad: number; li: number }> = ({ t, ad, li }) => (
  <>
    <div style={{ position: 'absolute', left: 1010, top: 70, width: 850 }}>
      <div style={{ fontSize: 88, fontWeight: 750, letterSpacing: '-0.03em', color: TUSZ, opacity: k(t, ad - 0.05, ad + 0.15), transform: `translateY(${(1 - k(t, ad - 0.05, ad + 0.25, OUT)) * 22}px)` }}>serwis-zebry.pl</div>
      <div style={{ marginTop: 8, fontSize: 40, fontWeight: 600, color: SZARY, opacity: k(t, li - 0.05, li + 0.2) }}>Linki do sklepu masz w opisie ↓</div>
    </div>
    <div style={{ position: 'absolute', right: 70, bottom: 34, display: 'flex', alignItems: 'center', gap: 18, opacity: k(t, li - 0.1, li + 0.2) }}>
      <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 46, height: 46 }} />
      <span style={{ fontSize: 26, fontWeight: 600, color: TUSZ }}>TAKMA Autoryzowany Serwis</span>
      <div style={{ width: 2, height: 34, background: 'rgba(19,32,43,.18)' }} />
      <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 54 }} />
    </div>
  </>
)

const glosnoscEfektow = (t: number, dane: Dane) => {
  let g = 1
  for (const s of dane.sceny) g = Math.min(g, lerp(1, 0.55, Math.min(k(t, s.tekstOd - 0.12, s.tekstOd), 1 - k(t, s.tekstDo, s.tekstDo + 0.2))))
  return g
}

export const PorownanieZd: React.FC<Zt231Props> = ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZespol()
  const t = frame / fps
  const F = useMemo(() => {
    const T: Tf = (scena, slowo, n = 1) => {
      const l = (slowa as Slowa).sceny[scena - 1].filter((x) => x.s === slowo)
      if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
      return l[n - 1].t
    }
    const f = film(T, dane)
    for (const a of f.L) for (const n of f.L) if (n !== a && n.od > a.od && Math.abs((n.y ?? 88) - (a.y ?? 88)) < 70) a.doo = Math.min(a.doo, n.od - 0.16)
    return f
  }, [dane, slowa, katalog])
  const dzwiek = (
    <>
      <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
      <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      {F.D.map((d, j) => {
        if (ATAK[d.p] === undefined) throw new Error(`${katalog}: nieznany dźwięk „${d.p}”`)
        return <Dz key={j} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat={ZRODLO[d.p] ?? 'opaski-efekty/'} g={d.g} fps={fps} dl={d.dl} tempo={d.tempo} gl={(x) => glosnoscEfektow(x, dane)} />
      })}
    </>
  )
  if (tylkoDzwiek) return <AbsoluteFill>{dzwiek}</AbsoluteFill>
  const zywe = F.U.map((s, nr) => ({ s, nr })).filter(({ s }) => t >= s.od && t < (s.doo ?? Infinity))
  const warstwy: { s: Scena; nr: number; st?: React.CSSProperties }[] = []
  for (let j = zywe.length - 1; j >= 0; j--) {
    const { s, nr } = zywe[j]
    const x = s.krag ? clamp01((t - s.od) / s.krag.dl) : 1
    if (x < 1 && j > 0) {
      const [cx, cy] = s.krag!.p(t)
      const R = Math.max(...[0, w].flatMap((a) => [0, h].map((b) => Math.hypot(a - cx, b - cy))))
      warstwy.unshift({ s, nr, st: { clipPath: `circle(${(R * 1.02 * Easing.inOut(Easing.poly(2.4))(x) + 2).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` } })
      continue
    }
    warstwy.unshift({ s, nr })
    break
  }
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && warstwy.map(({ s, nr, st }) => <Plotno4 key={nr} plan={plan} t={t} s={s} probki={probki} skala={skala} style={st} />)}
      {plan && F.N.map((n, j) => <React.Fragment key={`n${j}`}>{n(t)}</React.Fragment>)}
      {F.L.map((l, j) => (
        <div key={`l${j}`} style={{ position: 'absolute', left: (l.x ?? 960) - 960, top: 0 }}>
          <Napis l={l} t={t} />
        </div>
      ))}
      {t > F.zgl && <Koncowa t={t} ad={F.ad} li={F.li} />}
      {dzwiek}
    </AbsoluteFill>
  )
}

// ───────────────────────── podkład miniatury: cztery drukarki z bliska, z literą „d” albo „t” na każdej parze ─────────────────────────

const MIN_KADR: Kadr = (() => {
  const [az, el, d] = [(-26 * Math.PI) / 180, (17 * Math.PI) / 180, 118]
  const cel: V3 = [-1, 12.6, -3]
  return { poz: [cel[0] + d * Math.sin(az) * Math.cos(el), cel[1] + d * Math.sin(el), cel[2] + d * Math.cos(az) * Math.cos(el)], cel, fov: 26, dy: 0 }
})()
export const MiniaturaPorownanie: React.FC<{ probki?: number; skala?: number }> = ({ probki = 48, skala = 4 / 3 }) => {
  const plan = useZespol()
  const kadr = wBok(MIN_KADR, 0.216)
  const s: Scena = {
    od: 0,
    kadr: () => kadr,
    ust: () => ciemno({ tlo: '#0B0D10', cienR: 40, cienCel: [0, 8, 0], klucz: [-26, 58, 44], kluczSila: 2.6, niebo: 1.5, otoczenie: 1.25 }),
    stan: (z) => {
      const a = z.daj('ZD230d', 0, 11)
      a.etykiety({ posuw: 11, wystaje: 11, druk: 'adres' })
      const b = z.daj('ZD230t', 3, -20)
      b.etykiety({ posuw: 3, wystaje: 3, druk: 'druk' })
    },
  }
  const znak = (c: 'd' | 't', x: number, y: number) => (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', width: 210, height: 210, borderRadius: 44, background: KOL[c], color: NA[c], border: '9px solid #000', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 190, fontWeight: 850, lineHeight: 1, paddingBottom: c === 'd' ? 12 : 16 }}>{c}</div>
  )
  return (
    <AbsoluteFill style={{ backgroundColor: '#0B0D10', fontFamily: FONT, overflow: 'hidden' }}>
      {plan && <Plotno4 plan={plan} t={0} s={s} probki={probki} skala={skala} />}
      {plan && znak('d', 1196, 872)}
      {plan && znak('t', 1664, 338)}
    </AbsoluteFill>
  )
}
