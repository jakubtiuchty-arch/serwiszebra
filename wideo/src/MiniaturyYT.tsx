import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'

// Miniatury YouTube serii ZT: zdjęcie elementu bez napisów (docs/youtube/<film>/miniatura-tlo.jpg) + tekst składany tutaj.
// Zasady Jakuba (20.12.2026): teksty oficjalne (nazwa usterki, bez pytań i mowy potocznej), litery wielkie i w stylu
// reszty kanału: bardzo gruby krój z czarnym obrysem, trzy linie na całą wysokość, duża plakietka z modelem.
// Krój Helvetica Neue Condensed Black jest systemowy w macOS, więc render tylko na Macu.
export type MiniaturaYTProps = {
  film: string
  model: string
  linie: string[]
  /** szerokość każdej linii w px */
  szer: number[]
  /** numery linii w kolorze akcentu */
  akcent: number[]
  kolor: string
  /** biały obrys akcentu (czerwony i pomarańczowy na ciemnym tle) */
  bialyObrys?: boolean
  /** trójkąt ostrzegawczy przed pierwszą linią */
  trojkat?: boolean
  /** przesunięcie zdjęcia w prawo, robi miejsce na napis */
  przesun?: number
}

const KROJ = 'HelveticaNeue-CondensedBlack'
const LIMONKA = '#B6FF1A'
const LEWO = 34
const SWIATLO = 0.034 // odstęp między literami (em): bez niego Ł, Ą, D, A sklejają się
const GORA = 182 // od tej wysokości zaczynają się napisy
const DOL = 686
const PRZERWA = 26
const PRZERWA_OGONEK = 23 // po linii z Ą, Ę: odstęp liczony od końca ogonka

const miara = (t: string, r: number) => {
  const c = document.createElement('canvas').getContext('2d')!
  c.font = `${r}px ${KROJ}`
  c.letterSpacing = `${r * SWIATLO}px`
  const m = c.measureText(t)
  return { lewo: m.actualBoundingBoxLeft, szer: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gora: m.actualBoundingBoxAscent, dol: m.actualBoundingBoxDescent }
}

export const MiniaturaYT: React.FC<MiniaturaYTProps> = ({ film, model, linie, szer, akcent, kolor, bialyObrys, trojkat, przesun = 0 }) => {
  const wers = miara('H', 1000).gora / 1000
  // stopień pisma z szerokości linii; trójkąt ma wysokość wersalika i zabiera ok. 1,2 tej wysokości
  const L = linie.map((t, i) => {
    const m = miara(t, 1000)
    const ikona = trojkat && i === 0 ? wers * 1.28 : 0
    const r = szer[i] / (m.szer / 1000 + ikona)
    return { t, r, lewo: (m.lewo / 1000) * r, ikona: ikona * r, h: wers * r, nad: Math.max(0, (m.gora / 1000) * r - wers * r - 3), pod: Math.max(0, (m.dol / 1000) * r - 3) }
  })
  // litery rozciągnięte w pionie tak, żeby trzy linie wypełniły całą wysokość
  const odstep = (l: (typeof L)[number]) => (l.pod > 4 ? PRZERWA_OGONEK : PRZERWA)
  const stale = L.slice(0, -1).reduce((s, l) => s + odstep(l), 0)
  const ruch = L.reduce((s, l, i) => s + l.h + (i ? l.nad : l.nad * 0.8) + (i < L.length - 1 ? l.pod : 0), 0)
  const k = Math.min(1.42, (DOL - GORA - stale) / ruch)
  const wys = ruch * k + stale
  let y = GORA + (DOL - GORA - wys) / 2
  const P = L.map((l, i) => {
    y += (i ? l.nad : l.nad * 0.8) * k + l.h * k
    const baza = y
    y += l.pod * k + odstep(l)
    return { ...l, baza }
  })
  const napis = (l: (typeof P)[number], i: number, w: 'cien' | 'bialy' | 'lico') => {
    const ak = akcent.includes(i)
    if (w === 'bialy' && !(ak && bialyObrys)) return null
    const obrys = w === 'cien' ? (ak && bialyObrys ? 24 : 17) : w === 'bialy' ? 9 : 0
    const kol = w === 'cien' ? '#000' : w === 'bialy' ? '#fff' : ak ? kolor : '#fff'
    return (
      <g key={w + i} transform={`translate(${LEWO + l.ikona + l.lewo} ${l.baza}) scale(1 ${k})`}>
        <text fontSize={l.r} letterSpacing={l.r * SWIATLO} fontFamily={KROJ} fill={kol} stroke={kol} strokeWidth={obrys} strokeLinejoin="round" style={{ vectorEffect: 'non-scaling-stroke' } as React.CSSProperties}>
          {l.t}
        </text>
      </g>
    )
  }
  const h0 = P[0].h * k
  const tr = P[0].ikona * 0.86
  const pm = miara(model, 100)
  const pr = 96
  const pw = (pm.szer / 100) * pr + 74
  return (
    <AbsoluteFill style={{ background: '#07080B' }}>
      <Img src={staticFile(`${film}/miniatura-tlo.jpg`)} style={{ position: 'absolute', left: przesun, width: 1280, height: 720 }} />
      <AbsoluteFill style={{ background: `linear-gradient(90deg, #07080B ${przesun / 12.8}%, rgba(7,8,11,.5) 26%, rgba(7,8,11,0) 52%)` }} />
      <svg width={1280} height={720} style={{ position: 'absolute' }}>
        <g style={{ filter: 'drop-shadow(0 5px 9px rgba(0,0,0,.7))' }}>
          <rect x={22} y={30} width={pw} height={114} rx={57} fill={LIMONKA} />
          <text x={22 + pw / 2} y={30 + 57 + (wers * pr * 1.06) / 2} textAnchor="middle" letterSpacing={pr * 0.012} fontSize={pr} fontFamily={KROJ} fill="#07080A">
            {model}
          </text>
        </g>
        <g style={{ filter: 'drop-shadow(0 7px 9px rgba(0,0,0,.75))' }}>
          {P.map((l, i) => napis(l, i, 'cien'))}
          {trojkat ? <path d={`M ${LEWO + 10} ${P[0].baza - 9} L ${LEWO + tr / 2 + 5} ${P[0].baza - h0 + 9} L ${LEWO + tr} ${P[0].baza - 9} Z`} fill="#000" stroke="#000" strokeWidth={34} strokeLinejoin="round" /> : null}
        </g>
        {P.map((l, i) => napis(l, i, 'bialy'))}
        {P.map((l, i) => napis(l, i, 'lico'))}
        {trojkat ? (
          <g>
            <path d={`M ${LEWO + 10} ${P[0].baza - 9} L ${LEWO + tr / 2 + 5} ${P[0].baza - h0 + 9} L ${LEWO + tr} ${P[0].baza - 9} Z`} fill="#FFB400" stroke="#FFB400" strokeWidth={18} strokeLinejoin="round" />
            <path d={`M ${LEWO + tr / 2 + 5} ${P[0].baza - h0 * 0.68} v ${h0 * 0.3}`} stroke="#07080A" strokeWidth={h0 * 0.12} strokeLinecap="round" />
            <circle cx={LEWO + tr / 2 + 5} cy={P[0].baza - h0 * 0.16} r={h0 * 0.068} fill="#07080A" />
          </g>
        ) : null}
      </svg>
    </AbsoluteFill>
  )
}

export const MINIATURY_YT: MiniaturaYTProps[] = [
  { film: 'zt231-media-out', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [570, 620, 650], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 90 },
  { film: 'zt231-kreski', model: 'ZEBRA ZT231', linie: ['UKOŚNE', 'KRESKI', 'NA WYDRUKU'], szer: [590, 590, 560], akcent: [1], kolor: '#14C8FF', przesun: 135 },
  { film: 'zt231-head-open', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 78 },
  { film: 'zt231-docisk', model: 'ZEBRA ZT231', linie: ['BLADY WYDRUK', 'Z JEDNEJ', 'STRONY'], szer: [625, 600, 575], akcent: [1, 2], kolor: '#FFD21A', przesun: 115 },
  { film: 'zt111-dioda', model: 'ZEBRA ZT111', linie: ['CZERWONA', 'DIODA', 'BRAK WYDRUKU'], szer: [610, 470, 610], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 70 },
]
