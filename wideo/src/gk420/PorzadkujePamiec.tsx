import React from 'react'
import { naEkran, type Kadr } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { Fala, Svg, chwilaModelu, wPunkt } from './zegar'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, Zakaz, ciag, haslo, kl, led, miesz, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Dioda miga po kolei na czerwono, żółto i zielono: drukarka porządkuje pamięć (GK420d, GK420t, GC420d, GC420t).
// Motyw: układanka pamięci. Obok drukarki leży schemat jej pamięci: klocki (logo, czcionki, projekty) są porozrzucane i mają między sobą dziury.
// Przy każdym błysku diody jeden klocek wskakuje w pierwszą wolną dziurę, w kolorze tego błysku. Schemat towarzyszy wszystkim scenom czekania,
// zmienia się tylko to, czego nie wolno ruszyć. Gdy klocki leżą równo, schemat robi się zielony i rośnie na cały kadr (GOTOWE).
// Fakty (instrukcje GK420/GC420, Status Light Descriptions 10; ZPL II, memory defragmentation): czerwony, żółty, zielony = porządkowanie pamięci;
// nie wyłączać i nie resetować, bo można uszkodzić drukarkę; po przywróceniu ustawień fabrycznych i gdy drukarka tego potrzebuje;
// często = projekt etykiety stale zapisuje i kasuje dane; nie mija = serwis.

type Klocek = [kolumna: number, rzad: number, szer: number]
type Ruch = [klocek: number, k0: number, r0: number, k1: number, r1: number]
const [KOL, RZ] = [8, 6]
// oba układy policzone tak, że miejsce docelowe jest w chwili ruchu wolne, a na końcu nie ma ani jednej dziury
const UKLAD_A: Klocek[] = [[1, 0, 1], [3, 0, 3], [1, 1, 1], [3, 1, 1], [5, 1, 1], [7, 1, 1], [0, 2, 2], [2, 2, 1], [3, 2, 3], [6, 2, 1], [0, 3, 1], [2, 3, 3], [5, 3, 1], [1, 4, 2], [4, 4, 2], [0, 5, 2], [3, 5, 2], [6, 5, 1], [7, 5, 1]]
const RUCHY_A: Ruch[] = [[18, 7, 5, 0, 0], [17, 6, 5, 2, 0], [16, 3, 5, 6, 0], [12, 5, 3, 0, 1], [10, 0, 3, 2, 1], [9, 6, 2, 4, 1], [7, 2, 2, 6, 1], [8, 3, 2, 2, 2], [11, 2, 3, 5, 2], [15, 0, 5, 0, 3], [14, 4, 4, 2, 3], [13, 1, 4, 4, 3]]
const UKLAD_B: Klocek[] = [[1, 0, 1], [3, 0, 2], [5, 0, 2], [0, 1, 3], [3, 1, 2], [0, 2, 2], [2, 2, 1], [3, 2, 3], [0, 3, 1], [1, 3, 1], [3, 3, 1], [4, 3, 2], [0, 4, 3], [4, 4, 3], [1, 5, 3], [4, 5, 1], [6, 5, 1]]
const RUCHY_B: Ruch[] = [[16, 6, 5, 0, 0], [15, 4, 5, 2, 0], [10, 3, 3, 7, 0], [14, 1, 5, 5, 1], [11, 4, 3, 6, 2], [13, 4, 4, 2, 3], [12, 0, 4, 5, 3]]
const KOLORY = [CZERW, ZOLTE, ZIEL]
const WOLNE = '#E1E8EC'
type Znak = 'logo' | 'aa' | 'kod' | ''

/** klocek pamięci: środek pola (x, y), bok pola b, szerokość w polach */
const Kloc: React.FC<{ x: number; y: number; b: number; w: number; kol: string; zn: Znak; sk?: number; op?: number; cien?: number; obrys?: string; obrot?: number }> = ({ x, y, b, w, kol, zn, sk = 1, op = 1, cien = 0, obrys, obrot = 0 }) => {
  const g = b * 0.05
  const [W, H] = [w * b - 2 * g, b - 2 * g]
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${obrot.toFixed(2)}) scale(${sk.toFixed(4)})`} opacity={op}>
      {cien > 0.01 && <rect x={-W / 2 + b * 0.1 * cien} y={-H / 2 + b * 0.2 * cien} width={W} height={H} rx={b * 0.13} fill="#13202B" opacity={0.2 * cien} />}
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx={b * 0.13} fill={kol} stroke={obrys ?? 'none'} strokeWidth={obrys ? b * 0.09 : 0} />
      {zn === 'logo' && <g fill="none" stroke="#FFFFFF" strokeWidth={b * 0.075} strokeLinejoin="round" strokeLinecap="round"><path d={`M${-b * 0.36} ${b * 0.22}L${-b * 0.06} ${-b * 0.2}L${b * 0.12} ${b * 0.04}L${b * 0.2} ${-b * 0.06}L${b * 0.4} ${b * 0.22}Z`} /><circle cx={b * 0.32} cy={-b * 0.2} r={b * 0.07} fill="#FFFFFF" stroke="none" /></g>}
      {zn === 'aa' && <text x={0} y={b * 0.21} textAnchor="middle" fontSize={b * 0.62} fontWeight={800} letterSpacing="-0.02em" fill="#FFFFFF">Aa</text>}
      {zn === 'kod' && <path d={[-0.9, -0.72, -0.6, -0.36, -0.22, -0.02, 0.12, 0.34, 0.46, 0.66, 0.84].map((v, i) => `M${(v * b).toFixed(1)} ${(-b * 0.24).toFixed(1)}h${(b * (i % 3 === 0 ? 0.1 : 0.05)).toFixed(1)}v${(b * 0.48).toFixed(1)}h${(-b * (i % 3 === 0 ? 0.1 : 0.05)).toFixed(1)}Z`).join('')} fill="#FFFFFF" />}
    </g>
  )
}
const znakKlocka = (i: number, w: number): Znak => (w === 3 ? 'kod' : w === 2 ? (i % 2 ? 'aa' : 'logo') : '')
const barwaKlocka = (i: number, w: number) => (w === 3 ? '#6B8393' : w === 2 ? (i % 2 ? '#4E6879' : '#34495A') : '#93A5B0')

type PamiecProps = {
  /** środek schematu i bok pola w pikselach */
  x: number
  y: number
  b: number
  uklad: Klocek[]
  ruchy: Ruch[]
  /** postęp ruchu nr m (0..1) i jego kolor */
  u: (m: number) => number
  kol: (m: number) => string
  /** kolor kropki w nagłówku (kopia diody), null = zgaszona */
  dioda: string | null
  /** wielkość klocka i przy wejściu lub wyjściu */
  jest?: (i: number) => number
  /** 0..1 cały schemat na zielono */
  ziel?: number
  /** obwódki pustych miejsc między klockami */
  dziury?: number
  /** ruch przerwany: numer i siła */
  stop?: { m: number; x: number; t: number }
  op?: number
  dzieci?: (px: (kolumna: number, rzad: number, w: number) => [number, number]) => React.ReactNode
}
/** wymiary schematu: połowa szerokości, góra i dół względem środka pól */
const ramka = (b: number) => ({ w: (KOL * b) / 2 + b * 0.42, g: (RZ * b) / 2 + b * 1.12, d: (RZ * b) / 2 + b * 0.42 })
const Pamiec: React.FC<PamiecProps> = ({ x, y, b, uklad, ruchy, u, kol, dioda, jest = () => 1, ziel = 0, dziury = 0, stop, op = 1, dzieci }) => {
  const px = (c: number, r: number, w: number): [number, number] => [x + (c + w / 2 - KOL / 2) * b, y + (r + 0.5 - RZ / 2) * b]
  const R = ramka(b)
  const poz = uklad.map(([c, r, w]) => ({ c, r, w, l: 0, m: -1 }))
  ruchy.forEach(([i, , , c1, r1], m) => {
    const v = u(m)
    if (v <= 0) return
    poz[i] = { ...poz[i], c: lerp(poz[i].c, c1, v), r: lerp(poz[i].r, r1, v), l: v < 1 ? Math.sin(Math.PI * v) : 0, m }
  })
  const zaj = new Set<string>()
  uklad.forEach(([, , w], i) => { if (jest(i) > 0.5) for (let q = 0; q < w; q++) zaj.add(`${Math.round(poz[i].c) + q}|${Math.round(poz[i].r)}`) })
  const Z = (a: string, c = ZIEL) => miesz(a, c, ziel)
  return (
    <Svg op={op}>
      <rect x={x - R.w + 10} y={y - R.g + 18} width={2 * R.w} height={R.g + R.d} rx={b * 0.34} fill="#13202B" opacity={0.13 * (1 - ziel)} />
      <rect x={x - R.w} y={y - R.g} width={2 * R.w} height={R.g + R.d} rx={b * 0.34} fill={Z('#FFFFFF')} />
      <text x={x - (KOL * b) / 2 + b * 0.05} y={y - (RZ * b) / 2 - b * 0.36} fontSize={b * 0.47} fontWeight={740} letterSpacing="-0.015em" fill={Z(TUSZ)}>pamięć drukarki</text>
      <circle cx={x + (KOL * b) / 2 - b * 0.28} cy={y - (RZ * b) / 2 - b * 0.52} r={b * 0.19} fill={Z(dioda ?? '#C3CED5')} />
      {Array.from({ length: KOL * RZ }, (_, i) => {
        const [c, r] = [i % KOL, Math.floor(i / KOL)]
        const [a, e] = px(c, r, 1)
        const pusto = dziury > 0.01 && !zaj.has(`${c}|${r}`)
        return (
          <g key={i}>
            <rect x={a - b * 0.45} y={e - b * 0.45} width={b * 0.9} height={b * 0.9} rx={b * 0.12} fill={Z(WOLNE)} />
            {pusto && <rect x={a - b * 0.38} y={e - b * 0.38} width={b * 0.76} height={b * 0.76} rx={b * 0.1} fill="none" stroke={ZOLTE} strokeWidth={b * 0.075} strokeDasharray={`${b * 0.16} ${b * 0.11}`} opacity={dziury} />}
          </g>
        )
      })}
      {poz.map((p, i) => ({ p, i })).sort((a, c) => a.p.l - c.p.l).map(({ p, i }) => {
        const s = jest(i)
        if (s <= 0.01) return null
        const [a, e] = px(p.c, p.r, p.w)
        const zly = stop && p.m === stop.m ? stop.x : 0
        const ruch = p.m >= 0 && p.l > 0 ? Math.min(1, p.l * 1.7) : 0
        return <Kloc key={i} x={a + zly * 5 * Math.sin(stop ? stop.t * 46 : 0)} y={e - p.l * b * 0.3} b={b} w={p.w} zn={znakKlocka(i, p.w)} kol={Z(miesz(miesz(barwaKlocka(i, p.w), p.m >= 0 ? kol(p.m) : TUSZ, ruch), CZERW, zly))} sk={s * (1 + 0.1 * p.l)} cien={p.l} obrys={zly > 0.02 ? '#FFFFFF' : undefined} />
      })}
      {dzieci?.(px)}
    </Svg>
  )
}

/** projekt etykiety: kartka z logo, tekstem i kodem; pusto = 0..1 logo i czcionka zostają w drukarce, na kartce tylko miejsca */
const Projekt: React.FC<{ x: number; y: number; sk: number; pusto: number; t: number; puls: number }> = ({ x, y, sk, pusto, puls }) => (
  <Svg>
    <g transform={`translate(${x} ${y}) scale(${sk.toFixed(4)})`}>
      <rect x={-172} y={-216} width={368} height={456} rx={22} fill="#13202B" opacity={0.13} />
      <rect x={-184} y={-232} width={368} height={456} rx={22} fill="#FFFFFF" />
      <g opacity={1 - pusto}><Kloc x={-66} y={-154} b={96} w={2} zn="logo" kol="#34495A" sk={1 + 0.1 * puls} /></g>
      <g opacity={1 - pusto}><Kloc x={-66} y={-40} b={96} w={2} zn="aa" kol="#4E6879" sk={1 + 0.1 * puls} /></g>
      {[-154, -40].map((v) => <rect key={v} x={-154} y={v - 40} width={176} height={80} rx={12} fill="none" stroke="#9FB0BA" strokeWidth={6} strokeDasharray="14 11" opacity={pusto} />)}
      {[-176, -148, -120].map((v, i) => <rect key={v} x={48} y={v - 6} width={[106, 84, 96][i]} height={13} rx={6} fill="#C3CED5" />)}
      {[-62, -34, -6].map((v, i) => <rect key={v} x={48} y={v - 6} width={[92, 106, 70][i]} height={13} rx={6} fill="#C3CED5" />)}
      <path d={[0, 22, 36, 60, 74, 100, 112, 138, 160, 172, 198, 214, 238, 252, 276, 292].map((v, i) => `M${-152 + v} 56h${[12, 6, 16, 6, 14, 6, 18, 12, 6, 16, 8, 14, 6, 16, 8, 12][i]}v116h${-[12, 6, 16, 6, 14, 6, 18, 12, 6, 16, 8, 14, 6, 16, 8, 12][i]}Z`).join('')} fill={TUSZ} />
    </g>
  </Svg>
)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const slowo = { el: 9, cel: [0, YG * 0.69, 0] as [number, number, number] }
  const dio = (t: number, dm: number, az = -12, el = 50): Kl => kl(t, K.dioda, { az, el, dm, cel: H.LED })
  const pusta = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  }
  const RYG = ['r', 'y', 'g'] as ('r' | 'y' | 'g')[]
  /** chwile kolejnych błysków ciągu o danej fazie, w przedziale od..doo: [chwila, kolor 0..2] */
  const blyski = (faza: number, od: number, doo: number) => {
    const o: [number, number][] = []
    for (let c = Math.floor((od - faza) / 2) - 1; faza + c * 2 < doo; c++) for (let i = 0; i < 3; i++) { const t = faza + c * 2 + i * 0.5; if (t >= od - 1e-6 && t < doo) o.push([t, i]) }
    return o
  }
  const kropka = (t: number, faza: number) => { const [s, m] = ciag(t, faza, RYG); return s && m > 0.5 ? KOLORY[RYG.indexOf(s as 'r')] : null }
  const mig = (d: DrukarkaFilm, t: number, faza: number) => led(d, ...ciag(t, faza, RYG))
  /** kręgi z diody w kolorze każdego błysku */
  const fale = (od: number, doo: number, faza: number, poza: Poza, r1 = 150) =>
    B.N.push({ od, doo, poza, el: (t, c) => { const [x, y] = naEkran(c, H.LED); return <>{blyski(faza, od, doo).map(([a, i]) => <Fala key={a} t={t} a={a} x={x} y={y} r0={10} r1={r1} kol={KOLORY[i]} dl={0.46} />)}</> } })

  // ═════ 1. Nazwa modelu, zjazd do migającej diody; trzy pasy kadru zatrzymują trzy kolory w rytmie zdania ═════
  const nz = nazwaNaStart(B, null, { N: Math.max(1.35, chwilaModelu(B) + 0.6) })
  const PASY = [T(1, 'czerwono') - 0.12, T(1, 'żółto') - 0.12, T(1, 'zielono') - 0.12]
  const NAZ = [['r', 'czerwono'], ['y', 'żółto'], ['g', 'zielono']] as ['r' | 'y' | 'g', string][]
  const F1 = 0
  const k1: Kl[] = [...nz.kad, dio(T(1, 'miga') - 0.05, 1.5), dio(PASY[0], 1.25, -10), dio(s2 + 0.2, 1.15, -8)]
  const p1: Poza = (d, t) => {
    const c = lot(t, k1)
    pusta(d)
    mig(d, t, F1)
    nz.rys(d, c, t)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: 0, poza: p1 })
  fale(nz.N + 0.3, PASY[0], F1, p1, 230)
  const szer = (i: number, t: number) => 320 * k(t, PASY[i], PASY[i] + 0.34, IO)
  NAZ.forEach(([kol, tx], i) => {
    const X = 320 + 640 * i
    B.ujecie({
      od: PASY[i],
      doo: s2 + 0.5,
      sc: (t) => { const w = szer(i, t); return `M${(X - w).toFixed(1)} 0H${(X + w).toFixed(1)}V1080H${(X - w).toFixed(1)}Z` },
      poza: (d, t) => {
        const c = wPunkt(lot(t, [dio(PASY[i], 1.12, -22 + 10 * i), dio(s2 + 0.4, 0.98, -16 + 10 * i)]), X, 540)
        pusta(d)
        led(d, kol)
        return { kadr: c, ust: swiatlo(c) }
      },
    })
    B.napis(tx, PASY[i] + 0.16, s2 - 0.02, { x: X, y: 900 })
    B.dz('lampka', PASY[i] + 0.04, 0.9)
    B.dz('wysun', PASY[i], 0.3)
  })
  B.N.push({ od: PASY[0], doo: s2 + 0.1, el: (t) => <Svg op={1 - k(t, s2 - 0.06, s2 + 0.08)}>{[0, 1, 2].flatMap((i) => (t < PASY[i] + 0.02 ? [] : [-1, 1].map((s) => <rect key={`${i}${s}`} x={320 + 640 * i + s * szer(i, t) - 5} y={0} width={10} height={1080} fill="#FFFFFF" />)))}</Svg> })
  B.dz('szum', nz.N + 0.1, 0.4)

  // ═════ 2. Środkowy pas zalewa kadr: NIE WYŁĄCZAJ; potem drukarka i obok schemat pamięci, klocki wskakują w dziury w rytmie diody ═════
  const ZAL = s2 - 0.06
  const NW = Math.max(ZAL + 0.28, T(2, 'nie') - 0.08)
  const TO = Math.max(NW + 1.05, T(2, 'to') + 0.05)
  const F2 = T(2, 'porządkuje') - 0.12
  const k2: Kl[] = [kl(ZAL, K.przod, { ...slowo, dm: 1.44 }), kl(TO + 0.4, K.przod, { ...slowo, az: -13, dm: 1.4 })]
  const w2 = haslo({ tx: 'NIE WYŁĄCZAJ', ref: lot((NW + TO) / 2, k2, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    doo: TO + 0.6,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      pusta(d)
      mig(d, t, F2)
      w2(d, c, oknoSlowa(t, NW, TO + 0.02), TUSZ, { dy: -0.9 * (1 - k(t, NW, NW + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const [PX, PY, PB] = [1372, 590, 86] // schemat pamięci stoi w tym samym miejscu od sceny 2 do 6
  const WJ = T(2, 'drukarka') - 0.1
  const bok = -0.24
  const p2: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(TO, K.calosc, { az: -30, el: 24, dm: 1.42 }), kl(s3 + 0.4, K.calosc, { az: -22, el: 27, dm: 1.3 })]), bok * k(t, WJ - 0.1, WJ + 0.5, IO))
    pusta(d)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: TO, krag: { p: H.LED, dl: 0.36 }, poza: p2 })
  fale(TO + 0.3, s3 - 0.1, F2, p2)
  B.napis('to nie awaria', TO + 0.12, WJ + 0.2)
  B.napis('drukarka porządkuje pamięć', F2, s3 - 0.04, { x: PX })
  B.dz('uderzenie', ZAL + 0.12, 0.8)
  B.dz('uderzenie', NW + 0.06, 1)
  B.dz('szum', TO, 0.4)
  B.dz('wysun', WJ, 0.6)

  // ───── ruchy układu A: w scenie 2 na każdy błysk, jeden przerwany przez całą scenę 3, reszta spokojnie w scenie 4 ─────
  const CZ4 = T(4, 'poczekaj')
  const n1 = blyski(F2, F2, s3 - 0.34).slice(0, 5)
  const stopM = n1.length
  const ST = Math.max(s3 - 0.1, n1[n1.length - 1][0] + 0.46)
  const po = blyski(F2, CZ4 + 0.5, s5 - 0.5)
  const res = RUCHY_A.length - stopM - 1
  const wyb = po.length >= res ? Array.from({ length: res }, (_, i) => po[Math.round((i * (po.length - 1)) / Math.max(1, res - 1))]) : Array.from({ length: res }, (_, i): [number, number] => { const a = lerp(CZ4 + 0.5, s5 - 0.6, i / Math.max(1, res - 1)); const q = blyski(F2, a - 2, a + 0.01); return [a, q[q.length - 1][1]] })
  const chA: [number, number][] = [...n1, [ST, 0], ...wyb]
  const uA = (t: number) => (m: number) => (m === stopM ? 0.5 * k(t, ST, ST + 0.3, OUT) + 0.5 * k(t, CZ4 + 0.05, CZ4 + 0.35, IO) : k(t, chA[m][0], chA[m][0] + 0.4, IO))
  chA.forEach(([a], m) => { if (m !== stopM) B.dz('dotyk', a + 0.36, 0.5) })

  // ═════ 5–6. Układ B: po przywróceniu ustawień fabrycznych pamięć zapisuje się od nowa; klocki znowu trzeba poukładać ═════
  const FAB = T(5, 'fabrycznych') - 0.1
  const PRZ5 = T(5, 'przywróceniu') - 0.1
  const WTE = T(5, 'gdy') - 0.05
  const ZMI = FAB - 0.1 // stare klocki znikają, nowe wpadają
  const ZI6 = s6 + 0.58
  const F5 = WTE
  const chB = RUCHY_B.map((_, m) => lerp(T(5, 'pamięć') + 0.05, s6 + 0.02, m / (RUCHY_B.length - 1)))
  const kolB = (a: number) => { const q = blyski(F5, a - 2, a + 0.01); return q[q.length - 1][1] }
  const zie6 = (t: number) => k(t, s6 + 0.38, s6 + 0.54)
  const R0 = ramka(PB)
  B.N.push({
    od: WJ,
    doo: ZI6 + 0.02,
    el: (t) => {
      const w = 1 - k(t, WJ, WJ + 0.5, OUT)
      const wsp = { x: PX + 1000 * w, y: PY, b: PB }
      if (t < ZMI + 0.42) {
        const zn = (i: number) => 1 - k(t, ZMI + 0.012 * i, ZMI + 0.2 + 0.012 * i, IN)
        return <Pamiec {...wsp} uklad={UKLAD_A} ruchy={RUCHY_A} u={uA(t)} kol={(m) => KOLORY[chA[m][1]]} dioda={t < s5 ? kropka(t, F2) : null} jest={zn} stop={{ m: stopM, t, x: k(t, ST + 0.24, ST + 0.36) * (1 - k(t, CZ4 + 0.05, CZ4 + 0.2)) }} />
      }
      const wch = (i: number) => k(t, ZMI + 0.42 + 0.02 * i, ZMI + 0.66 + 0.02 * i, SPR)
      return <Pamiec {...wsp} uklad={UKLAD_B} ruchy={RUCHY_B} u={(m) => k(t, chB[m], chB[m] + 0.32, IO)} kol={(m) => KOLORY[kolB(chB[m])]} dioda={t < F5 ? null : t < s6 + 0.36 ? kropka(t, F5) : ZIEL} jest={wch} ziel={zie6(t)} dziury={k(t, WTE, WTE + 0.16) * (1 - k(t, chB[2], chB[2] + 0.2))} />
    },
  })
  B.dz('powietrze', ZMI, 0.4)
  B.dz('wysun', ZMI + 0.44, 0.5)
  chB.forEach((a) => B.dz('dotyk', a + 0.3, 0.5))

  // ═════ 3. Tył: włącznik zostaje włączony; klocek zatrzymany w połowie drogi robi się czerwony ═════
  const tyl = (t: number, az: number, dm: number, el = 15): Kl => kl(t, K.wlacznik, { az, el, dm })
  const p3: Poza = (d, t) => {
    const c = wBok(lot(t, [tyl(s3 - 0.1, 148, 1.5, 21), tyl(s3 + 1.1, 159, 1.1), tyl(s4 + 0.4, 165, 1.02)]), bok)
    pusta(d)
    d.zasilanie(1)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  const ZK3 = T(3, 'wyłączenie') + 0.12
  B.ujecie({ od: s3 - 0.06, krag: { p: H.LED, dl: 0.38 }, poza: p3 })
  B.N.push({ od: ZK3, doo: s4 - 0.02, poza: p3, el: (t, c) => <Zakaz t={t} od={ZK3} doo={s4 - 0.02} kadr={c} p={H.ZL.wlacznik} r={190} /> })
  B.napis('nie wyłączaj', ZK3, s4 - 0.06, { x: 480 })
  B.napis('przerwany zapis', T(3, 'momencie') - 0.05, s4 - 0.02, { x: PX })
  B.dz('szum', s3, 0.4)
  B.dz('uderzenie', ZK3 + 0.3, 0.7)
  B.dz('napiecie', ST + 0.3, 0.5)

  // ═════ 4. Czekanie: schemat układa się dalej, z lewej kolejno przycisk i zasilacz, których nie wolno ruszać ═════
  const NAC = T(4, 'naciskaj') - 0.35
  const ODL = T(4, 'odłączaj') - 0.35
  const p4a: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(s4 - 0.1, K.calosc, { az: -14, el: 27, dm: 1.4 }), kl(NAC + 0.4, K.calosc, { az: -26, el: 25, dm: 1.3 })]), bok)
    pusta(d)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s4 - 0.06, doo: NAC + 0.5, krag: { p: H.ZL.wlacznik, dl: 0.36 }, poza: p4a })
  fale(s4 + 0.2, NAC, F2, p4a)
  const p4b: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(NAC, K.panel, { az: -16, dm: 1.0, cel: H.GUZ.feed }), kl(ODL + 0.4, K.panel, { az: -8, dm: 0.88, cel: H.GUZ.feed })]), bok)
    pusta(d)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: NAC, doo: ODL + 0.5, krag: { p: H.LED, dl: 0.34 }, poza: p4b })
  B.N.push({ od: NAC + 0.26, doo: ODL, poza: p4b, el: (t, c) => <Zakaz t={t} od={NAC + 0.26} doo={ODL} kadr={c} p={H.GUZ.feed} r={170} /> })
  // GC420: kabel skręca w bok, bo prowadzony prosto do kamery byłby przed nią ucięty
  const BOK4: [number, number, number][] = [[H.ZL.zas[0] - 1.2, 0.6, H.ZL.zas[2] - 7], [H.ZL.zas[0] - 6, 0.3, H.ZL.zas[2] - 11], [H.ZL.zas[0] - 20, 0.3, H.ZL.zas[2] - 15], [H.ZL.zas[0] - 80, 0.3, H.ZL.zas[2] - 20]]
  const p4c: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(ODL, K.zlacza, { az: 150, dm: 1.0, cel: H.ZL.zas }), kl(s5 + 0.4, K.zlacza, { az: 164, dm: 0.88, cel: H.ZL.zas })]), bok)
    pusta(d)
    d.zasilanie(1, H.gk ? undefined : BOK4)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: ODL, krag: { p: H.GUZ.feed, dl: 0.34 }, poza: p4c })
  B.N.push({ od: ODL + 0.26, doo: s5 - 0.02, poza: p4c, el: (t, c) => <Zakaz t={t} od={ODL + 0.26} doo={s5 - 0.02} kadr={c} p={H.ZL.zas} r={170} /> })
  B.napis('poczekaj, aż skończy', CZ4 - 0.02, NAC - 0.02, { x: 480 })
  B.napis('nie naciskaj przycisku', NAC + 0.1, ODL - 0.02, { x: 480 })
  B.napis('nie odłączaj zasilacza', ODL + 0.1, s5 - 0.04, { x: 480 })
  B.dz('szum', s4, 0.35)
  B.dz('szum', NAC, 0.3)
  B.dz('uderzenie', NAC + 0.5, 0.6)
  B.dz('szum', ODL, 0.3)
  B.dz('uderzenie', ODL + 0.5, 0.6)

  // ═════ 5. Dwa powody: ustawienia fabryczne (przycisk trzymany do czterech błysków) i pamięć pełna dziur ═════
  const BL5 = Array.from({ length: 4 }, (_, i) => lerp(PRZ5, FAB - 0.24, i / 3))
  const TR5: [number, number] = [s5 + 0.3, FAB - 0.02]
  const PAN5: [number, number, number] = [H.GUZ.feed[0] - 1.4, H.GUZ.feed[1], H.GUZ.feed[2]]
  const p5: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(s5 - 0.1, K.panel, { az: -20, dm: 1.0, cel: PAN5 }), kl(FAB, K.panel, { az: -12, dm: 0.92, cel: PAN5 }), kl(WTE + 0.4, K.calosc, { az: -24, el: 28, dm: 1.38 }), kl(ZI6 + 0.4, K.calosc, { az: -16, el: 27, dm: 1.3 })]), bok)
    pusta(d)
    d.wcisnij('feed', trzymaj(t, ...TR5))
    if (t < FAB) led(d, 'g', BL5.reduce((m, a) => Math.max(m, k(t, a, a + 0.04) * (1 - k(t, a + 0.15, a + 0.2))), 0))
    else if (t < F5) led(d, null)
    else if (t < s6 + 0.36) mig(d, t, F5)
    else led(d, 'g')
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s5 - 0.06, krag: { p: H.ZL.zas, dl: 0.36 }, poza: p5 })
  B.R.push({ i: 'feed', od: TR5[0], doo: TR5[1] })
  fale(F5, s6 + 0.3, F5, p5)
  B.napis('ustawienia fabryczne', PRZ5 + 0.2, WTE - 0.04, { x: 480 })
  B.napis('gdy pamięć tego wymaga', WTE + 0.04, s6 + 0.1, { x: 480 })
  B.dz('szum', s5, 0.35)
  B.dz('klik', TR5[0], 0.8)
  BL5.forEach((a) => B.dz('lampka', a, 0.6))
  B.dz('klik', TR5[1], 0.5)

  // ═════ 6. Klocki leżą równo: schemat robi się zielony i rośnie na cały kadr, GOTOWE ═════
  const DR6 = T(6, 'drukuj') - 0.05
  const k6: Kl[] = [
    kl(ZI6 - 0.1, K.przod, { ...slowo, el: 10, dm: 1.46 }),
    kl(DR6, K.przod, { ...slowo, el: 10, az: -13, dm: 1.41 }),
    kl(s7 + 0.4, K.przod, { ...slowo, el: 10, az: -15, dm: 1.37 }),
  ]
  const w6 = haslo({ tx: 'GOTOWE', ref: lot(DR6, k6, { dryf: 0 }), szer: 0.72 })
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    const p = 5.4 * k(t, DR6, DR6 + 0.7, (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    led(d, 'g')
    w6(d, c, oknoSlowa(t, ZI6 + 0.26, s7 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI6 + 0.26, ZI6 + 0.5, OUT)) })
    return { kadr: c, ust: zalane(ZIEL, c) }
  }
  B.ujecie({
    od: ZI6,
    sc: (t) => {
      const v = k(t, ZI6, ZI6 + 0.38, IO)
      if (v >= 0.999) return null
      const [x0, y0, x1, y1] = [lerp(PX - R0.w, 0, v), lerp(PY - R0.g, 0, v), lerp(PX + R0.w, 1920, v), lerp(PY + R0.d, 1080, v)]
      const r = PB * 0.34 * (1 - v)
      return `M${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`
    },
    poza: p6,
  })
  const PU6 = Math.max(ZI6 + 0.5, T(6, 'zielono') - 0.05)
  B.N.push({ od: PU6, doo: PU6 + 0.7, poza: p6, el: (t, c) => { const [x, y] = naEkran(c, H.LED); return <Fala t={t} a={PU6} x={x} y={y} r0={14} r1={150} kol="#FFFFFF" dl={0.65} /> } })
  B.dz('lampka', s6 + 0.4, 0.9)
  B.dz('uderzenie', ZI6 + 0.26, 1)
  B.dz('druk', DR6, 0.45, { dl: 0.7 })

  // ═════ 7. Częste porządkowanie: projekt etykiety raz po raz zapisuje logo i czcionkę w pamięci i zaraz je kasuje ═════
  const F7 = s7 + 0.1
  const WIN = T(7, 'winny') - 0.1
  const p7a: Poza = (d, t) => {
    const c = lot(t, [dio(s7 - 0.1, 1.7), dio(WIN + 0.4, 1.35, -7)])
    pusta(d)
    mig(d, t, F7)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s7 - 0.06, doo: WIN + 0.6, krag: { p: H.LED, dl: 0.36 }, poza: p7a })
  fale(s7 + 0.1, WIN + 0.1, F7, p7a, 330)
  B.napis('częste porządkowanie pamięci', T(7, 'zdarza') + 0.1, WIN)
  const [EX, EY, MX, MY, MB] = [296, 566, 1536, 588, 66]
  const CIA = T(7, 'ciągle')
  const ZAP = T(7, 'zapisuje')
  const KAS = T(7, 'kasuje')
  // [zapis, kasowanie, kolumna i rząd logo, kolumna i rząd czcionki]
  const CYKLE: [number, number, number, number, number, number][] = [
    [CIA - 0.45, CIA + 0.12, 5, 2, 2, 4],
    [Math.max(CIA + 0.38, ZAP - 0.1), Math.max(KAS, ZAP + 0.5), 1, 3, 6, 1],
    [KAS + 0.4, KAS + 0.95, 4, 4, 0, 1],
  ]
  if (s8 - KAS > 1.9) CYKLE.push([KAS + 1.2, Math.min(KAS + 1.75, s8 - 0.1), 6, 3, 3, 1])
  const LOG = T(8, 'logo') - 0.1
  const CZC = T(8, 'czcionki') - 0.1
  const RAZ = T(8, 'raz') - 0.05
  const ZAM = T(8, 'zamiast') - 0.05
  // układ, w którym oba klocki mają stałe miejsce; zajęte pola nie nachodzą na żadne z miejsc zapisu
  const UKLAD_C: Klocek[] = [[0, 0, 3], [3, 0, 1], [4, 0, 3], [2, 1, 1], [5, 1, 1], [0, 2, 1], [3, 2, 1], [7, 2, 1], [0, 3, 1], [4, 3, 1], [0, 4, 1], [6, 4, 1], [1, 5, 1], [4, 5, 3]]
  const LOT = 0.44
  /** lot klocka z projektu do pola pamięci, łukiem nad drukarką */
  const lotK = (v: number, a: [number, number], z: [number, number]): [number, number] => [lerp(a[0], z[0], v), lerp(a[1], z[1], v) - 330 * Math.sin(Math.PI * v)]
  const skK = 96 / MB
  const DR8 = Array.from({ length: 3 }, (_, i) => lerp(ZAM + 0.35, Math.max(ZAM + 1, s9 - 0.64), i / 2))
  const posuw8 = (t: number) => DR8.reduce((s, a) => s + 5.4 * k(t, a, a + 0.5, (x) => x), 0)
  const p7b: Poza = (d, t) => {
    const c = wBok(lot(t, [kl(WIN, K.calosc, { az: -30, el: 20, dm: 1.86, cel: [0, YG * 0.62, 0] }), kl(s8, K.calosc, { az: -24, el: 20, dm: 1.76, cel: [0, YG * 0.62, 0] }), kl(s9 + 0.4, K.calosc, { az: -18, el: 21, dm: 1.68, cel: [0, YG * 0.62, 2] })]), -0.07)
    const p = posuw8(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: p > 0 ? 'druk' : 'puste' })
    const zap = [...CYKLE.map((q) => q[0]), LOG, CZC].reduce((m, a) => Math.max(m, k(t, a + 0.1, a + 0.14) * (1 - k(t, a + 0.3, a + 0.36))), 0)
    led(d, 'g', 1 - 0.95 * zap)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: WIN, krag: { p: H.LED, dl: 0.38 }, poza: p7b })
  B.N.push({
    od: WIN + 0.1,
    doo: s9 + 0.02,
    poza: p7b,
    el: (t, c) => {
      const out = 1 - k(t, s9 - 0.2, s9, IN)
      const we = k(t, WIN + 0.1, WIN + 0.44, SPR) * out
      const wm = k(t, WIN + 0.24, WIN + 0.62, SPR) * out
      const puls = [...CYKLE.map((q) => q[0]), LOG].reduce((m, a) => Math.max(m, k(t, a - 0.1, a) * (1 - k(t, a, a + 0.2))), 0)
      const pol = (co: number, r: number): [number, number] => [MX + (co + 1 - KOL / 2) * MB, MY + (r + 0.5 - RZ / 2) * MB]
      const ZR: [number, number][] = [[EX - 66, EY - 154], [EX - 66, EY - 40]]
      const stale = [k(t, LOG, LOG + LOT, IO), k(t, CZC, CZC + LOT, IO)]
      const M: [number, number][] = [pol(1, 3), pol(5, 2)]
      const zam = k(t, RAZ, RAZ + 0.2, OUT)
      const [lx, ly] = naEkran(c, [H.X * 0.6, YG * 0.9, 0])
      return (
        <>
          <Projekt x={EX} y={EY} sk={we} pusto={k(t, ZAM, ZAM + 0.3)} t={t} puls={puls} />
          <div style={{ position: 'absolute', inset: 0, transformOrigin: `${MX}px ${MY}px`, transform: `scale(${wm.toFixed(4)})` }}>
            <Pamiec x={MX} y={MY} b={MB} uklad={UKLAD_C} ruchy={[]} u={() => 0} kol={() => TUSZ} dioda={ZIEL} dzieci={(px) => (
              <>
                {CYKLE.map(([a, z, c1, r1, c2, r2], i) => {
                  const zn = k(t, z, z + 0.22, IN)
                  if (t < a + LOT - 0.01 || zn >= 1) return null
                  return [[c1, r1, 'logo', '#34495A'], [c2, r2, 'aa', '#4E6879']].map(([co, ro, zk, kb]) => {
                    const [x, y] = px(co as number, ro as number, 2)
                    return <Kloc key={`${i}${zk}`} x={x} y={y} b={MB} w={2} zn={zk as Znak} kol={miesz(kb as string, CZERW, k(t, z - 0.12, z))} sk={1 - zn} />
                  })
                })}
              </>
            )} />
          </div>
          <Svg op={out}>
            {CYKLE.map(([a, , c1, r1, c2, r2], i) => [[c1, r1, 0], [c2, r2, 1]].map(([co, ro, j]) => {
              const v = k(t, a + 0.05 * j, a + 0.05 * j + LOT - 0.05, IO)
              if (v <= 0 || t >= a + LOT) return null
              const [x, y] = lotK(v, ZR[j], pol(co, ro))
              return <Kloc key={`${i}${j}`} x={x} y={y} b={MB} w={2} zn={j ? 'aa' : 'logo'} kol={j ? '#4E6879' : '#34495A'} sk={lerp(skK, 1, v) * (1 + 0.12 * Math.sin(Math.PI * v))} cien={Math.sin(Math.PI * v)} obrot={8 * Math.sin(Math.PI * v)} />
            }))}
            {DR8.map((a, i) => { const v = k(t, a - 0.3, a + 0.06, IO); return v > 0 && v < 1 ? <g key={i}>{M.map(([x, y], j) => <circle key={j} cx={lerp(x, lx, v)} cy={lerp(y, ly, v) - 90 * Math.sin(Math.PI * v)} r={15} fill={ZIEL} stroke="#FFFFFF" strokeWidth={5} />)}</g> : null })}
            {stale.map((v, j) => {
              if (v <= 0) return null
              const [x, y] = lotK(v, ZR[j], M[j])
              const od = DR8.reduce((m, a) => Math.max(m, k(t, a - 0.34, a - 0.24) * (1 - k(t, a - 0.24, a))), 0)
              return (
                <g key={j}>
                  <Kloc x={x} y={y} b={MB} w={2} zn={j ? 'aa' : 'logo'} kol={miesz(j ? '#4E6879' : '#34495A', ZIEL, zam)} sk={lerp(skK, 1, v) * (1 + 0.12 * Math.sin(Math.PI * v) + 0.14 * od + 0.06 * drga(t, (j ? CZC : LOG) + LOT, 5, 6))} cien={v < 1 ? Math.sin(Math.PI * v) : 0} obrot={v < 1 ? 8 * Math.sin(Math.PI * v) : 0} />
                  {zam > 0.01 && <g transform={`translate(${x + MB * 0.94} ${y - MB * 0.44}) scale(${zam})`}><circle r={20} fill="#FFFFFF" stroke={ZIEL} strokeWidth={6} /><path d="M-8 0L-2 7L9 -7" fill="none" stroke={ZIEL} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></g>}
                </g>
              )
            })}
          </Svg>
        </>
      )
    },
  })
  B.napis('projekt etykiety', T(7, 'projekt') - 0.04, s9 - 0.14, { x: EX, y: 868 })
  B.napis('ciągły zapis i kasowanie', CIA - 0.05, s8 - 0.04)
  B.napis('logo i czcionki w pamięci drukarki', LOG, ZAM - 0.06)
  B.napis('bez wysyłania z każdą etykietą', ZAM + 0.06, s9 - 0.14)
  B.dz('szum', s7, 0.35)
  B.dz('szum', WIN, 0.35)
  B.dz('wysun', WIN + 0.12, 0.5)
  B.dz('wysun', WIN + 0.28, 0.4)
  for (const [a, z] of CYKLE) {
    B.dz('powietrze', a, 0.4)
    B.dz('dotyk', a + LOT, 0.7)
    B.dz('syk', z, 0.35)
  }
  for (const a of [LOG, CZC]) {
    B.dz('powietrze', a, 0.4)
    B.dz('uderzenie', a + LOT, 0.5)
  }
  B.dz('klik', RAZ, 0.8)
  for (const a of DR8) B.dz('druk', a, 0.42, { dl: 0.5 })

  // ═════ 9. Dioda nie przestaje migać: czerwone zalanie z diody, DO NAPRAWY ═════
  const NAP = T(9, 'drukarka') - 0.1
  const F9 = NAP - 4 // czerwony błysk wypada równo z zalaniem
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  const WW = Math.max(NAP + 0.3, T(9, 'wymaga') - 0.1)
  const k9: Kl[] = [
    dio(s9 - 0.1, 1.6),
    dio(NAP - 0.05, 1.2, -8),
    kl(NAP + 0.5, K.przod, { ...slowo, dm: 1.44 }),
    kl(q.zgl + 0.4, K.przod, { ...slowo, az: -13, dm: 1.4 }),
  ]
  const w9 = haslo({ tx: 'DO NAPRAWY', ref: lot((WW + q.zgl) / 2, k9, { dryf: 0 }), szer: 0.76 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    pusta(d)
    mig(d, t, F9)
    w9(d, c, oknoSlowa(t, WW, q.zgl - 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, WW, WW + 0.24, OUT)) })
    return c
  }
  const p9a: Poza = (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } }
  B.ujecie({ od: s9 - 0.06, krag: { p: H.LED, dl: 0.36 }, poza: p9a })
  B.ujecie({ od: NAP, krag: { p: H.LED, dl: 0.38 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  fale(s9 + 0.1, NAP - 0.05, F9, p9a, 330)
  B.napis('dioda dalej miga', T(9, 'nie') - 0.05, NAP + 0.02)
  B.dz('szum', s9, 0.35)
  B.dz('uderzenie', NAP + 0.12, 0.8)
  B.dz('uderzenie', WW + 0.06, 1)
  scenaKoncowa(B, { ...q, p: H.LED, reszta: (d) => d.barwiaca({}) })
  return q
}

export const Gk420dPorzadkujePamiec = utworzFilm('GK420d', film)
export const Gk420tPorzadkujePamiec = utworzFilm('GK420t', film)
export const Gc420dPorzadkujePamiec = utworzFilm('GC420d', film)
export const Gc420tPorzadkujePamiec = utworzFilm('GC420t', film)
