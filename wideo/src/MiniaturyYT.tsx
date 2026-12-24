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
const DOL_OGONEK = 700 // najniższy punkt ogonka, gdy Ą lub Ę stoi w ostatniej linii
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
  const ogonek = L[L.length - 1].pod
  const k = Math.min(1.42, (DOL - GORA - stale) / ruch, (DOL_OGONEK - GORA - stale) / (ruch + ogonek))
  const wys = ruch * k + stale
  let y = GORA + Math.max(0, Math.min((DOL - GORA - wys) / 2, DOL_OGONEK - ogonek * k - GORA - wys))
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
  { film: 'zt231-biale-linie', model: 'ZEBRA ZT231', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 540], akcent: [1], kolor: '#14C8FF', przesun: 75 },
  { film: 'zt231-brak-sieci', model: 'ZEBRA ZT231', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, przesun: 40 },
  { film: 'zt231-cutter-error', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'CUTTER ERROR', 'GILOTYNA'], szer: [560, 620, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 105 },
  { film: 'zt231-drukuje-co-druga-etykiete', model: 'ZEBRA ZT231', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A', przesun: 85 },
  { film: 'zt231-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT231', linie: ['ETYKIETY', 'SCHODZĄ', 'NA BOK'], szer: [560, 580, 540], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, przesun: 85 },
  { film: 'zt231-head-over-temp', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'HEAD OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [540, 630, 620], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 125 },
  { film: 'zt231-kody-sie-nie-skanuja', model: 'ZEBRA ZT231', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [600, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 75 },
  { film: 'zt231-nie-podaje-etykiet', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'PAPER JAM', 'ZACIĘTA ETYKIETA'], szer: [560, 610, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 105 },
  { film: 'zt231-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT231', linie: ['BŁĄD HEAD', 'IDENTIFICATION', 'FAILED'], szer: [610, 615, 500], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 112 },
  { film: 'zt231-nie-wlacza-sie', model: 'ZEBRA ZT231', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, przesun: 24 },
  { film: 'zt231-ribbon-out', model: 'ZEBRA ZT231', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 180 },
  { film: 'zt231-wifi', model: 'ZEBRA ZT231', linie: ['BRAK', 'WI-FI', 'DIODA NETWORK'], szer: [520, 500, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt231r-rfid-void', model: 'ZEBRA ZT231R', linie: ['BŁĄD RFID', 'VOID', 'NA ETYKIECIE'], szer: [600, 470, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 42 },
  { film: 'zt111-biale-linie', model: 'ZEBRA ZT111', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF', przesun: 168 },
  { film: 'zt111-blado-z-jednej-strony', model: 'ZEBRA ZT111', linie: ['BLADY WYDRUK', 'Z JEDNEJ', 'STRONY'], szer: [625, 600, 575], akcent: [1, 2], kolor: '#FFD21A', przesun: 112 },
  { film: 'zt111-brak-sieci', model: 'ZEBRA ZT111', linie: ['BRAK', 'SIECI', 'KABEL ETHERNET'], szer: [520, 480, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt111-drukuje-co-druga-etykiete', model: 'ZEBRA ZT111', linie: ['WYDRUK', 'NA PRZERWIE', 'KALIBRACJA'], szer: [530, 600, 550], akcent: [1], kolor: '#FFD21A', przesun: 112 },
  { film: 'zt111-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT111', linie: ['ETYKIETY', 'SCHODZĄ', 'NA BOK'], szer: [560, 580, 450], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, przesun: 270 },
  { film: 'zt111-gilotyna', model: 'ZEBRA ZT111', linie: ['BŁĄD', 'GILOTYNY', 'BRAK CIĘCIA'], szer: [560, 600, 600], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 112 },
  { film: 'zt111-glowica-otwarta', model: 'ZEBRA ZT111', linie: ['BŁĄD', 'GŁOWICA', 'OTWARTA'], szer: [550, 590, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 60 },
  { film: 'zt111-kody-sie-nie-skanuja', model: 'ZEBRA ZT111', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [590, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 34 },
  { film: 'zt111-komputer-nie-widzi-drukarki', model: 'ZEBRA ZT111', linie: ['BRAK', 'POŁĄCZENIA', 'PORT USB'], szer: [480, 600, 490], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, przesun: 60 },
  { film: 'zt111-nie-odkleja-etykiet', model: 'ZEBRA ZT111', linie: ['NIE', 'ODKLEJA', 'ETYKIET'], szer: [400, 590, 570], akcent: [0, 1], kolor: '#FF6A00', bialyObrys: true, przesun: 95 },
  { film: 'zt111-nie-podaje-etykiet', model: 'ZEBRA ZT111', linie: ['NIE', 'PODAJE', 'ETYKIET'], szer: [400, 560, 560], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, przesun: 155 },
  { film: 'zt111-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT111', linie: ['BŁĄD', 'GŁOWICA', 'NIEROZPOZNANA'], szer: [550, 600, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt111-nie-widzi-etykiet', model: 'ZEBRA ZT111', linie: ['NIE WYKRYWA', 'ETYKIET', 'CZUJNIK'], szer: [620, 580, 490], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, przesun: 90 },
  { film: 'zt111-nie-widzi-tasmy', model: 'ZEBRA ZT111', linie: ['NIE WYKRYWA', 'TAŚMY', 'CZUJNIK'], szer: [620, 540, 540], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, przesun: 125 },
  { film: 'zt111-nie-wlacza-sie', model: 'ZEBRA ZT111', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt111-puste-etykiety', model: 'ZEBRA ZT111', linie: ['PUSTE', 'ETYKIETY', 'BRAK NADRUKU'], szer: [520, 570, 555], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 172 },
  { film: 'zt111-ukosne-kreski', model: 'ZEBRA ZT111', linie: ['UKOŚNE', 'KRESKI', 'NA WYDRUKU'], szer: [590, 590, 560], akcent: [1], kolor: '#14C8FF', przesun: 65 },
  { film: 'zt111-wifi', model: 'ZEBRA ZT111', linie: ['BRAK', 'WI-FI', 'DIODA NETWORK'], szer: [440, 490, 600], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, przesun: 176 },
  { film: 'zt111-zolta-dioda', model: 'ZEBRA ZT111', linie: ['ŻÓŁTA DIODA', 'STATUS', 'GŁOWICA PRZEGRZANA'], szer: [620, 540, 620], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt411-biale-linie', model: 'ZEBRA ZT411', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 540], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt411-brak-sieci', model: 'ZEBRA ZT411', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt411-cutter-error', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'CUTTER ERROR', 'GILOTYNA'], szer: [560, 620, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 285 },
  { film: 'zt411-docisk', model: 'ZEBRA ZT411', linie: ['BLADY WYDRUK', 'Z JEDNEJ', 'STRONY'], szer: [625, 600, 575], akcent: [1, 2], kolor: '#FFD21A', przesun: 116 },
  { film: 'zt411-drukuje-co-druga-etykiete', model: 'ZEBRA ZT411', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt411-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT411', linie: ['ETYKIETY', 'SCHODZĄ', 'NA BOK'], szer: [560, 580, 540], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, przesun: 21 },
  { film: 'zt411-head-open', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 86 },
  { film: 'zt411-head-over-temp', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'HEAD OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [540, 630, 620], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 167 },
  { film: 'zt411-kody-sie-nie-skanuja', model: 'ZEBRA ZT411', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [600, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 55 },
  { film: 'zt411-kreski', model: 'ZEBRA ZT411', linie: ['UKOŚNE', 'KRESKI', 'NA WYDRUKU'], szer: [590, 590, 560], akcent: [1], kolor: '#14C8FF', przesun: 37 },
  { film: 'zt411-media-out', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [570, 620, 650], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 40 },
  { film: 'zt411-nie-podaje-etykiet', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'PAPER JAM', 'ZACIĘTA ETYKIETA'], szer: [560, 610, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 146 },
  { film: 'zt411-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT411', linie: ['BŁĄD HEAD', 'IDENTIFICATION', 'FAILED'], szer: [610, 615, 500], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 175 },
  { film: 'zt411-nie-wlacza-sie', model: 'ZEBRA ZT411', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt411-ribbon-out', model: 'ZEBRA ZT411', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 90 },
  { film: 'zt411-wifi', model: 'ZEBRA ZT411', linie: ['BRAK', 'WI-FI', 'DIODA NETWORK'], szer: [520, 500, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt421-biale-linie', model: 'ZEBRA ZT421', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 540], akcent: [1], kolor: '#14C8FF', przesun: 48 },
  { film: 'zt421-brak-sieci', model: 'ZEBRA ZT421', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt421-cutter-error', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'CUTTER ERROR', 'GILOTYNA'], szer: [560, 620, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 310 },
  { film: 'zt421-docisk', model: 'ZEBRA ZT421', linie: ['BLADY WYDRUK', 'Z JEDNEJ', 'STRONY'], szer: [625, 600, 575], akcent: [1, 2], kolor: '#FFD21A', przesun: 232 },
  { film: 'zt421-drukuje-co-druga-etykiete', model: 'ZEBRA ZT421', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt421-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT421', linie: ['ETYKIETY', 'SCHODZĄ', 'NA BOK'], szer: [560, 580, 540], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, przesun: 97 },
  { film: 'zt421-head-open', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 210 },
  { film: 'zt421-head-over-temp', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'HEAD OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [540, 630, 620], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 260 },
  { film: 'zt421-kody-sie-nie-skanuja', model: 'ZEBRA ZT421', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [600, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 52 },
  { film: 'zt421-kreski', model: 'ZEBRA ZT421', linie: ['UKOŚNE', 'KRESKI', 'NA WYDRUKU'], szer: [590, 590, 560], akcent: [1], kolor: '#14C8FF', przesun: 150 },
  { film: 'zt421-media-out', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [570, 620, 650], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 40 },
  { film: 'zt421-nie-podaje-etykiet', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'PAPER JAM', 'ZACIĘTA ETYKIETA'], szer: [560, 610, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 250 },
  { film: 'zt421-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT421', linie: ['BŁĄD HEAD', 'IDENTIFICATION', 'FAILED'], szer: [610, 615, 500], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 213 },
  { film: 'zt421-nie-wlacza-sie', model: 'ZEBRA ZT421', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt421-ribbon-out', model: 'ZEBRA ZT421', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 109 },
  { film: 'zt421-wifi', model: 'ZEBRA ZT421', linie: ['BRAK', 'WI-FI', 'DIODA NETWORK'], szer: [520, 500, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt411-rfid-void', model: 'ZEBRA ZT411', linie: ['BŁĄD RFID', 'VOID', 'NA ETYKIECIE'], szer: [600, 470, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 60 },
  { film: 'zt421-rfid-void', model: 'ZEBRA ZT421', linie: ['BŁĄD RFID', 'VOID', 'NA ETYKIECIE'], szer: [580, 450, 550], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 150 },
  { film: 'zt510-ribbon-out', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 90 },
  { film: 'zt510-media-out', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [560, 600, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 90 },
  { film: 'zt510-head-open', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 150 },
  { film: 'zt510-blady-wydruk', model: 'ZEBRA ZT510', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true, przesun: 45 },
  { film: 'zt510-docisk', model: 'ZEBRA ZT510', linie: ['REGULACJA', 'DOCISKU', 'GŁOWICY'], szer: [600, 560, 560], akcent: [1], kolor: '#FFD21A', przesun: 200 },
  { film: 'zt510-marszczenie-tasmy', model: 'ZEBRA ZT510', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [610, 480, 590], akcent: [0], kolor: '#14C8FF', przesun: 85 },
  { film: 'zt510-head-over-temp', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'PRINT HEAD', 'OVERTEMP'], szer: [540, 600, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true, przesun: 130 },
  { film: 'zt510-head-cold', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'HEAD COLD', 'ZIMNA GŁOWICA'], szer: [540, 590, 600], akcent: [1], kolor: '#14C8FF', trojkat: true, przesun: 30 },
  { film: 'zt510-cut-error', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'CUT ERROR', 'GILOTYNA'], szer: [540, 575, 530], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 165 },
  { film: 'zt510-biale-linie', model: 'ZEBRA ZT510', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt510-brak-sieci', model: 'ZEBRA ZT510', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt510-out-of-memory', model: 'ZEBRA ZT510', linie: ['BŁĄD', 'OUT OF', 'MEMORY'], szer: [560, 540, 590], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 10 },
  { film: 'zt610-ribbon-out', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt610-media-out', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [560, 600, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt610-head-open', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt610-blady-wydruk', model: 'ZEBRA ZT610', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zt610-docisk', model: 'ZEBRA ZT610', linie: ['REGULACJA', 'DOCISKU', 'GŁOWICY'], szer: [600, 560, 560], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt610-marszczenie-tasmy', model: 'ZEBRA ZT610', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [610, 480, 590], akcent: [0], kolor: '#14C8FF' },
  { film: 'zt610-head-over-temp', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'HEAD OVER', 'TEMP'], szer: [540, 600, 400], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt610-head-under-temp', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'HEAD UNDER', 'TEMP'], szer: [540, 600, 400], akcent: [1, 2], kolor: '#14C8FF', trojkat: true },
  { film: 'zt610-cutter-error', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'CUTTER ERROR', 'GILOTYNA'], szer: [540, 610, 530], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt610-biale-linie', model: 'ZEBRA ZT610', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt610-brak-sieci', model: 'ZEBRA ZT610', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt610-out-of-memory', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'OUT OF', 'MEMORY'], szer: [560, 540, 590], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt610-nie-wlacza-sie', model: 'ZEBRA ZT610', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt610-nie-podaje-etykiet', model: 'ZEBRA ZT610', linie: ['BŁĄD', 'PAPER JAM', 'ZACIĘTA ETYKIETA'], szer: [560, 610, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 70 },
  { film: 'zt610-kody-sie-nie-skanuja', model: 'ZEBRA ZT610', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [600, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt610-drukuje-co-druga-etykiete', model: 'ZEBRA ZT610', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt610-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT610', linie: ['BŁĄD HEAD', 'IDENTIFICATION', 'FAILED'], szer: [610, 615, 500], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 95 },
  { film: 'zt620-ribbon-out', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'RIBBON OUT', 'CZUJNIK TAŚMY'], szer: [540, 580, 585], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt620-media-out', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'MEDIA OUT', 'CZUJNIK ETYKIET'], szer: [560, 600, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt620-head-open', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [550, 585, 600], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt620-blady-wydruk', model: 'ZEBRA ZT620', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zt620-docisk', model: 'ZEBRA ZT620', linie: ['REGULACJA', 'DOCISKU', 'GŁOWICY'], szer: [600, 560, 560], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt620-marszczenie-tasmy', model: 'ZEBRA ZT620', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [610, 480, 590], akcent: [0], kolor: '#14C8FF' },
  { film: 'zt620-head-over-temp', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'HEAD OVER', 'TEMP'], szer: [540, 600, 400], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt620-head-under-temp', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'HEAD UNDER', 'TEMP'], szer: [540, 600, 400], akcent: [1, 2], kolor: '#14C8FF', trojkat: true },
  { film: 'zt620-cutter-error', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'CUTTER ERROR', 'GILOTYNA'], szer: [540, 610, 530], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt620-biale-linie', model: 'ZEBRA ZT620', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt620-brak-sieci', model: 'ZEBRA ZT620', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt620-out-of-memory', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'OUT OF', 'MEMORY'], szer: [560, 540, 590], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt620-nie-wlacza-sie', model: 'ZEBRA ZT620', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [400, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt620-nie-podaje-etykiet', model: 'ZEBRA ZT620', linie: ['BŁĄD', 'PAPER JAM', 'ZACIĘTA ETYKIETA'], szer: [560, 610, 620], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 80 },
  { film: 'zt620-kody-sie-nie-skanuja', model: 'ZEBRA ZT620', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [600, 400, 570], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, przesun: 50 },
  { film: 'zt620-drukuje-co-druga-etykiete', model: 'ZEBRA ZT620', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt620-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT620', linie: ['BŁĄD HEAD', 'IDENTIFICATION', 'FAILED'], szer: [610, 615, 500], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true, trojkat: true, przesun: 145 },
  { film: 'zd220d-brak-etykiet', model: 'ZEBRA ZD220d', linie: ['BŁĄD', 'BRAK ETYKIET', 'CZUJNIK ETYKIET'], szer: [540, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd220d-otwarta-pokrywa', model: 'ZEBRA ZD220d', linie: ['BŁĄD', 'OTWARTA', 'POKRYWA'], szer: [550, 590, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd220d-puste-etykiety', model: 'ZEBRA ZD220d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [520, 590, 600], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd220d-blady-wydruk', model: 'ZEBRA ZD220d', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zd220d-biale-linie', model: 'ZEBRA ZD220d', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd220d-przegrzana-glowica', model: 'ZEBRA ZD220d', linie: ['BŁĄD', 'PRZEGRZANA', 'GŁOWICA'], szer: [540, 610, 570], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd220d-zimna-glowica', model: 'ZEBRA ZD220d', linie: ['BŁĄD', 'ZIMNA', 'GŁOWICA'], szer: [540, 520, 580], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd220d-awaria-glowicy', model: 'ZEBRA ZD220d', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [600, 580, 590], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd220d-co-druga-etykieta', model: 'ZEBRA ZD220d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd220d-przesuniety-wydruk', model: 'ZEBRA ZD220d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd220d-zawieszona', model: 'ZEBRA ZD220d', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd220d-nie-widzi-usb', model: 'ZEBRA ZD220d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [480, 610, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd220t-brak-etykiet', model: 'ZEBRA ZD220t', linie: ['BŁĄD', 'BRAK ETYKIET', 'CZUJNIK ETYKIET'], szer: [540, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd220t-otwarta-pokrywa', model: 'ZEBRA ZD220t', linie: ['BŁĄD', 'OTWARTA', 'POKRYWA'], szer: [550, 590, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd220t-puste-etykiety', model: 'ZEBRA ZD220t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [520, 590, 600], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd220t-blady-wydruk', model: 'ZEBRA ZD220t', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zd220t-biale-linie', model: 'ZEBRA ZD220t', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd220t-przegrzana-glowica', model: 'ZEBRA ZD220t', linie: ['BŁĄD', 'PRZEGRZANA', 'GŁOWICA'], szer: [540, 610, 570], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd220t-zimna-glowica', model: 'ZEBRA ZD220t', linie: ['BŁĄD', 'ZIMNA', 'GŁOWICA'], szer: [540, 520, 580], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd220t-awaria-glowicy', model: 'ZEBRA ZD220t', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [600, 580, 590], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd220t-co-druga-etykieta', model: 'ZEBRA ZD220t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd220t-przesuniety-wydruk', model: 'ZEBRA ZD220t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd220t-zawieszona', model: 'ZEBRA ZD220t', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd220t-nie-widzi-usb', model: 'ZEBRA ZD220t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [480, 610, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd220t-brak-tasmy', model: 'ZEBRA ZD220t', linie: ['BŁĄD', 'BRAK TAŚMY', 'BARWIĄCEJ'], szer: [540, 610, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd220t-marszczenie-tasmy', model: 'ZEBRA ZD220t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [610, 480, 590], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd230d-brak-etykiet', model: 'ZEBRA ZD230d', linie: ['BŁĄD', 'BRAK ETYKIET', 'CZUJNIK ETYKIET'], szer: [540, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230d-otwarta-pokrywa', model: 'ZEBRA ZD230d', linie: ['BŁĄD', 'OTWARTA', 'POKRYWA'], szer: [550, 590, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd230d-puste-etykiety', model: 'ZEBRA ZD230d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [520, 590, 600], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd230d-blady-wydruk', model: 'ZEBRA ZD230d', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zd230d-biale-linie', model: 'ZEBRA ZD230d', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd230d-przegrzana-glowica', model: 'ZEBRA ZD230d', linie: ['BŁĄD', 'PRZEGRZANA', 'GŁOWICA'], szer: [540, 610, 570], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd230d-zimna-glowica', model: 'ZEBRA ZD230d', linie: ['BŁĄD', 'ZIMNA', 'GŁOWICA'], szer: [540, 520, 580], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd230d-awaria-glowicy', model: 'ZEBRA ZD230d', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [600, 580, 590], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230d-co-druga-etykieta', model: 'ZEBRA ZD230d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd230d-przesuniety-wydruk', model: 'ZEBRA ZD230d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd230d-zawieszona', model: 'ZEBRA ZD230d', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd230d-nie-widzi-usb', model: 'ZEBRA ZD230d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [480, 610, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd230d-blad-obcinaka', model: 'ZEBRA ZD230d', linie: ['BŁĄD', 'OBCINAKA', 'BLOKADA NOŻA'], szer: [540, 590, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230d-brak-sieci', model: 'ZEBRA ZD230d', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd230t-brak-etykiet', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'BRAK ETYKIET', 'CZUJNIK ETYKIET'], szer: [540, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230t-otwarta-pokrywa', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'OTWARTA', 'POKRYWA'], szer: [550, 590, 590], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd230t-puste-etykiety', model: 'ZEBRA ZD230t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [520, 590, 600], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd230t-blady-wydruk', model: 'ZEBRA ZD230t', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [490, 570, 590], akcent: [0], kolor: '#B06BFF', bialyObrys: true },
  { film: 'zd230t-biale-linie', model: 'ZEBRA ZD230t', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [560, 470, 560], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd230t-przegrzana-glowica', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'PRZEGRZANA', 'GŁOWICA'], szer: [540, 610, 570], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd230t-zimna-glowica', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'ZIMNA', 'GŁOWICA'], szer: [540, 520, 580], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd230t-awaria-glowicy', model: 'ZEBRA ZD230t', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [600, 580, 590], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230t-co-druga-etykieta', model: 'ZEBRA ZD230t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [560, 600, 580], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd230t-przesuniety-wydruk', model: 'ZEBRA ZD230t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd230t-zawieszona', model: 'ZEBRA ZD230t', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd230t-nie-widzi-usb', model: 'ZEBRA ZD230t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [480, 610, 570], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd230t-brak-tasmy', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'BRAK TAŚMY', 'BARWIĄCEJ'], szer: [540, 610, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230t-marszczenie-tasmy', model: 'ZEBRA ZD230t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [610, 480, 590], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd230t-blad-obcinaka', model: 'ZEBRA ZD230t', linie: ['BŁĄD', 'OBCINAKA', 'BLOKADA NOŻA'], szer: [540, 590, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd230t-brak-sieci', model: 'ZEBRA ZD230t', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [520, 480, 560], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd220-zd230-porownanie', model: 'ZEBRA ZD220 / ZD230', linie: ['PORÓWNANIE', '4 MODELI', 'DRUKAREK'], szer: [590, 520, 560], akcent: [0], kolor: '#FFD21A' },
]
