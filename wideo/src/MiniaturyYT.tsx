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
  { film: 'zt230-brak-etykiet', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'MEDIA OUT', 'BRAK ETYKIET'], szer: [560, 610, 610], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt220-biale-linie', model: 'ZEBRA ZT220', linie: ['BIAŁE', 'LINIE', 'NA WYDRUKU'], szer: [430, 430, 630], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt220-blad-gilotyny', model: 'ZEBRA ZT220', linie: ['ZACIĘTA', 'GILOTYNA', 'STATUS + PAUSE'], szer: [514, 566, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt220-blado-z-jednej-strony', model: 'ZEBRA ZT220', linie: ['BLADY WYDRUK', 'Z JEDNEJ', 'STRONY'], szer: [630, 566, 462], akcent: [1, 2], kolor: '#FFD21A' },
  { film: 'zt220-blady-wydruk', model: 'ZEBRA ZT220', linie: ['BLADY', 'WYDRUK', 'ZACZERNIENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt220-brak-etykiet', model: 'ZEBRA ZT220', linie: ['BRAK', 'ETYKIET', 'STATUS + SUPPLIES'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt220-brak-sieci', model: 'ZEBRA ZT220', linie: ['BRAK', 'SIECI', 'KABEL SIECIOWY'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-brak-tasmy', model: 'ZEBRA ZT220', linie: ['BRAK', 'TAŚMY', 'DIODA SUPPLIES'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt220-drukuje-co-druga-etykiete', model: 'ZEBRA ZT220', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt220-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT220', linie: ['ETYKIETY', 'SCHODZĄ', 'NA BOK'], szer: [566, 514, 462], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt220-kody-sie-nie-skanuja', model: 'ZEBRA ZT220', linie: ['NIECZYTELNY', 'KOD', 'KRESKOWY'], szer: [630, 440, 566], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-komputer-nie-widzi-drukarki', model: 'ZEBRA ZT220', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-marszczenie-tasmy', model: 'ZEBRA ZT220', linie: ['MARSZCZENIE', 'TAŚMY', 'UKOŚNE KRESKI'], szer: [630, 430, 630], akcent: [0], kolor: '#14C8FF' },
  { film: 'zt220-miga-data', model: 'ZEBRA ZT220', linie: ['DATA MIGA', 'BRAK', 'WYDRUKU'], szer: [618, 440, 514], akcent: [0], kolor: '#14C8FF' },
  { film: 'zt220-nie-odkleja-etykiet', model: 'ZEBRA ZT220', linie: ['NIE', 'ODKLEJA', 'ETYKIET'], szer: [440, 514, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt220-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT220', linie: ['NIE', 'ROZPOZNAJE', 'GŁOWICY'], szer: [440, 630, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-nie-wlacza-sie', model: 'ZEBRA ZT220', linie: ['NIE', 'WŁĄCZA SIĘ', 'BRAK ZASILANIA'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-nie-zapisuje-ustawien', model: 'ZEBRA ZT220', linie: ['NIE', 'ZAPISUJE', 'USTAWIEŃ'], szer: [440, 566, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-nieoryginalna-glowica', model: 'ZEBRA ZT220', linie: ['GŁOWICA', 'NIEORYGINALNA', '3 DIODY'], szer: [514, 630, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-nieudana-kalibracja', model: 'ZEBRA ZT220', linie: ['NIEUDANA', 'KALIBRACJA', 'ETYKIET'], szer: [566, 630, 514], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-odrywa-w-zlym-miejscu', model: 'ZEBRA ZT220', linie: ['ODRYWANIE', 'W ZŁYM', 'MIEJSCU'], szer: [618, 462, 514], akcent: [1, 2], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt220-otwarta-glowica', model: 'ZEBRA ZT220', linie: ['GŁOWICA', 'OTWARTA', 'STATUS + PAUSE'], szer: [514, 514, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt220-pauza', model: 'ZEBRA ZT220', linie: ['DIODA', 'PAUSE', 'NIE DRUKUJE'], szer: [430, 430, 630], akcent: [1], kolor: '#FFD21A' },
  { film: 'zt220-przegrzana-glowica', model: 'ZEBRA ZT220', linie: ['PRZEGRZANA', 'GŁOWICA', 'DIODA STATUS'], szer: [630, 514, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt220-puste-etykiety', model: 'ZEBRA ZT220', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-staje-przy-starcie', model: 'ZEBRA ZT220', linie: ['ZATRZYMANIE', 'PRZY', 'STARCIE'], szer: [630, 440, 514], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-tasma-w-trybie-bez-tasmy', model: 'ZEBRA ZT220', linie: ['TAŚMA', 'W TRYBIE', 'BEZ TAŚMY'], szer: [430, 566, 618], akcent: [1, 2], kolor: '#FFD21A' },
  { film: 'zt220-wifi', model: 'ZEBRA ZT220', linie: ['BRAK', 'WI-FI', 'DIODA NETWORK'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt220-wydruk-sie-rozmazuje', model: 'ZEBRA ZT220', linie: ['ROZMAZANY', 'WYDRUK', 'CZARNE SMUGI'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt220-zimna-glowica', model: 'ZEBRA ZT220', linie: ['STATUS MIGA', 'GŁOWICA', 'ZA ZIMNA'], szer: [630, 514, 566], akcent: [2], kolor: '#14C8FF' },
  { film: 'zt220-zrywa-tasme', model: 'ZEBRA ZT220', linie: ['ZRYWA', 'TAŚMĘ', 'BARWIĄCĄ'], szer: [430, 430, 566], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-biale-linie', model: 'ZEBRA ZT230', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt230-blad-gilotyny', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'CUT ERROR', 'GILOTYNA'], szer: [440, 618, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-blad-zasilania', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'POWER SUPPLY', 'ZASILACZ'], szer: [440, 630, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-blado-z-jednej-strony', model: 'ZEBRA ZT230', linie: ['BLADY DRUK', 'Z JEDNEJ', 'STRONY'], szer: [618, 566, 462], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt230-blady-wydruk', model: 'ZEBRA ZT230', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt230-brak-pamieci', model: 'ZEBRA ZT230', linie: ['OUT OF', 'MEMORY', 'BRAK PAMIĘCI'], szer: [560, 462, 630], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-brak-sieci', model: 'ZEBRA ZT230', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-brak-tasmy', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'RIBBON OUT', 'BRAK TAŚMY'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-brakuje-znakow', model: 'ZEBRA ZT230', linie: ['NIEPEŁNE', 'LITERY', 'NA EKRANIE'], szer: [566, 462, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-czujnik-temperatury-glowicy', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'THERMISTOR', 'CZUJNIK GŁOWICY'], szer: [440, 630, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt230-drukuje-co-druga-etykiete', model: 'ZEBRA ZT230', linie: ['POMIJA', 'ETYKIETY', 'KALIBRACJA'], szer: [462, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt230-etykiety-uciekaja-na-bok', model: 'ZEBRA ZT230', linie: ['ETYKIETY', 'SCHODZĄ', 'PROWADNICE'], szer: [566, 514, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt230-kody-sie-nie-skanuja', model: 'ZEBRA ZT230', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-komputer-nie-widzi-drukarki', model: 'ZEBRA ZT230', linie: ['BRAK', 'KOMUNIKACJI', 'PORT USB'], szer: [440, 630, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-marszczenie-tasmy', model: 'ZEBRA ZT230', linie: ['UKOŚNE', 'KRESKI', 'NA WYDRUKU'], szer: [462, 462, 630], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt230-miga-data', model: 'ZEBRA ZT230', linie: ['DIODA', 'DATA MIGA', 'STEROWNIK ZPL'], szer: [440, 618, 630], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt230-nie-odkleja-etykiet', model: 'ZEBRA ZT230', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt230-nie-rozpoznaje-glowicy', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'GŁOWICY', '203 / 300 DPI'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-nie-wlacza-sie', model: 'ZEBRA ZT230', linie: ['NIE', 'WŁĄCZA SIĘ', 'PUSTY EKRAN'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-nie-zapisuje-ustawien', model: 'ZEBRA ZT230', linie: ['UTRATA', 'USTAWIEŃ', 'OPROGRAMOWANIE'], szer: [462, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-nieoryginalna-glowica', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'NIEORYGINALNA', 'GŁOWICA'], szer: [440, 630, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zt230-nieudana-kalibracja', model: 'ZEBRA ZT230', linie: ['NIEUDANA', 'KALIBRACJA', 'CZUJNIK'], szer: [566, 630, 514], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-obcy-jezyk', model: 'ZEBRA ZT230', linie: ['ZMIANA', 'JĘZYKA', 'NA EKRANIE'], szer: [462, 462, 630], akcent: [1], kolor: '#14C8FF' },
  { film: 'zt230-odrywa-w-zlym-miejscu', model: 'ZEBRA ZT230', linie: ['POZYCJA', 'ODRYWANIA', 'TEAR OFF'], szer: [514, 618, 566], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt230-otwarta-glowica', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt230-pauza', model: 'ZEBRA ZT230', linie: ['PAUZA', 'DRUKARKI', 'NIE DRUKUJE'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zt230-przegrzana-glowica', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'OVERTEMP', 'GŁOWICA PRZEGRZANA'], szer: [440, 566, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zt230-puste-etykiety', model: 'ZEBRA ZT230', linie: ['PUSTE', 'ETYKIETY', 'TEST DRUKARKI'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-staje-przy-starcie', model: 'ZEBRA ZT230', linie: ['ZATRZYMANIE', 'NA LOGO', 'ZEBRA'], szer: [630, 514, 462], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-tasma-w-trybie-bez-tasmy', model: 'ZEBRA ZT230', linie: ['KOMUNIKAT', 'RIBBON IN', 'TRYB BEZ TAŚMY'], szer: [618, 618, 630], akcent: [1], kolor: '#FFD21A', trojkat: true },
  { film: 'zt230-wifi', model: 'ZEBRA ZT230', linie: ['BRAK', 'WI-FI', 'SIEĆ I HASŁO'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zt230-wydruk-sie-rozmazuje', model: 'ZEBRA ZT230', linie: ['ROZMAZANY', 'WYDRUK', 'TAŚMA I GŁOWICA'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zt230-zimna-glowica', model: 'ZEBRA ZT230', linie: ['BŁĄD', 'HEAD COLD', 'GŁOWICA ZA ZIMNA'], szer: [440, 618, 630], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zt230-zrywa-tasme', model: 'ZEBRA ZT230', linie: ['ZRYWA', 'TAŚMĘ', 'ZACZERNIENIE'], szer: [430, 430, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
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
  { film: 'zd620d-otwarta-glowica', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd620d-brak-etykiet', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'MEDIA OUT', 'BRAK ETYKIET'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620d-przegrzana-glowica', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd620d-zimna-glowica', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'UNDER TEMP', 'GŁOWICA ZA ZIMNA'], szer: [440, 630, 630], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd620d-awaria-glowicy', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'SHUTDOWN', 'AWARIA GŁOWICY'], szer: [440, 618, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620d-nie-rozpoznaje-glowicy', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'GŁOWICY', '203 / 300 DPI'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620d-blad-obcinaka', model: 'ZEBRA ZD620d', linie: ['BŁĄD', 'CUT ERROR', 'OBCINAK'], szer: [440, 618, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620d-brak-pamieci', model: 'ZEBRA ZD620d', linie: ['OUT OF', 'MEMORY', 'BRAK PAMIĘCI'], szer: [560, 462, 630], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620d-pauza', model: 'ZEBRA ZD620d', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620d-nie-wlacza-sie', model: 'ZEBRA ZD620d', linie: ['NIE', 'WŁĄCZA SIĘ', 'PUSTY EKRAN'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-zawieszona', model: 'ZEBRA ZD620d', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-akumulator-nie-laduje', model: 'ZEBRA ZD620d', linie: ['BRAK', 'ŁADOWANIA', 'DIODY BATERII'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-blady-wydruk', model: 'ZEBRA ZD620d', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620d-biale-linie', model: 'ZEBRA ZD620d', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd620d-kody-sie-nie-skanuja', model: 'ZEBRA ZD620d', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-puste-etykiety', model: 'ZEBRA ZD620d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-przesuniety-wydruk', model: 'ZEBRA ZD620d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620d-co-druga-etykieta', model: 'ZEBRA ZD620d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd620d-nie-odkleja-etykiet', model: 'ZEBRA ZD620d', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd620d-komputer-nie-widzi-drukarki', model: 'ZEBRA ZD620d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-nic-nie-drukuje', model: 'ZEBRA ZD620d', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-brak-sieci', model: 'ZEBRA ZD620d', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-wifi', model: 'ZEBRA ZD620d', linie: ['BRAK', 'WI-FI', 'SIEĆ I HASŁO'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620d-nie-zapisuje-ustawien', model: 'ZEBRA ZD620d', linie: ['UTRATA', 'USTAWIEŃ', 'OPROGRAMOWANIE'], szer: [462, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-otwarta-glowica', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd620t-brak-etykiet', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'MEDIA OUT', 'BRAK ETYKIET'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-brak-tasmy', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'RIBBON OUT', 'BRAK TAŚMY'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-przegrzana-glowica', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd620t-zimna-glowica', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'UNDER TEMP', 'GŁOWICA ZA ZIMNA'], szer: [440, 630, 630], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd620t-awaria-glowicy', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'SHUTDOWN', 'AWARIA GŁOWICY'], szer: [440, 618, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-nie-rozpoznaje-glowicy', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'GŁOWICY', '203 / 300 DPI'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-blad-obcinaka', model: 'ZEBRA ZD620t', linie: ['BŁĄD', 'CUT ERROR', 'OBCINAK'], szer: [440, 618, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-brak-pamieci', model: 'ZEBRA ZD620t', linie: ['OUT OF', 'MEMORY', 'BRAK PAMIĘCI'], szer: [560, 462, 630], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd620t-pauza', model: 'ZEBRA ZD620t', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620t-nie-wlacza-sie', model: 'ZEBRA ZD620t', linie: ['NIE', 'WŁĄCZA SIĘ', 'PUSTY EKRAN'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-zawieszona', model: 'ZEBRA ZD620t', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-akumulator-nie-laduje', model: 'ZEBRA ZD620t', linie: ['BRAK', 'ŁADOWANIA', 'DIODY BATERII'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-blady-wydruk', model: 'ZEBRA ZD620t', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620t-biale-linie', model: 'ZEBRA ZD620t', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd620t-kody-sie-nie-skanuja', model: 'ZEBRA ZD620t', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-puste-etykiety', model: 'ZEBRA ZD620t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-przesuniety-wydruk', model: 'ZEBRA ZD620t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd620t-co-druga-etykieta', model: 'ZEBRA ZD620t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd620t-nie-odkleja-etykiet', model: 'ZEBRA ZD620t', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd620t-komputer-nie-widzi-drukarki', model: 'ZEBRA ZD620t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-nic-nie-drukuje', model: 'ZEBRA ZD620t', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-brak-sieci', model: 'ZEBRA ZD620t', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-wifi', model: 'ZEBRA ZD620t', linie: ['BRAK', 'WI-FI', 'SIEĆ I HASŁO'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-nie-zapisuje-ustawien', model: 'ZEBRA ZD620t', linie: ['UTRATA', 'USTAWIEŃ', 'OPROGRAMOWANIE'], szer: [462, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd620t-marszczenie-tasmy', model: 'ZEBRA ZD620t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [630, 430, 566], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd620t-wydruk-sie-rozmazuje', model: 'ZEBRA ZD620t', linie: ['ROZMAZANY', 'WYDRUK', 'TAŚMA I GŁOWICA'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd621d-otwarta-glowica', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd621d-brak-etykiet', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'MEDIA OUT', 'BRAK ETYKIET'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621d-przegrzana-glowica', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd621d-zimna-glowica', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'UNDER TEMP', 'GŁOWICA ZA ZIMNA'], szer: [440, 630, 630], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd621d-awaria-glowicy', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'GŁOWICY', '2 CZERWONE DIODY'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621d-nie-rozpoznaje-glowicy', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'GŁOWICY', '203 / 300 DPI'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621d-blad-obcinaka', model: 'ZEBRA ZD621d', linie: ['BŁĄD', 'CUTTER ERROR', 'OBCINAK'], szer: [440, 630, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621d-brak-pamieci', model: 'ZEBRA ZD621d', linie: ['OUT OF', 'MEMORY', 'BRAK PAMIĘCI'], szer: [560, 462, 630], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621d-pauza', model: 'ZEBRA ZD621d', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621d-nie-wlacza-sie', model: 'ZEBRA ZD621d', linie: ['NIE', 'WŁĄCZA SIĘ', 'PUSTY EKRAN'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-zawieszona', model: 'ZEBRA ZD621d', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-akumulator-nie-laduje', model: 'ZEBRA ZD621d', linie: ['BRAK', 'ŁADOWANIA', 'DIODY BATERII'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-blady-wydruk', model: 'ZEBRA ZD621d', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621d-biale-linie', model: 'ZEBRA ZD621d', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd621d-kody-sie-nie-skanuja', model: 'ZEBRA ZD621d', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-puste-etykiety', model: 'ZEBRA ZD621d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-przesuniety-wydruk', model: 'ZEBRA ZD621d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621d-co-druga-etykieta', model: 'ZEBRA ZD621d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd621d-nie-odkleja-etykiet', model: 'ZEBRA ZD621d', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd621d-komputer-nie-widzi-drukarki', model: 'ZEBRA ZD621d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-nic-nie-drukuje', model: 'ZEBRA ZD621d', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-brak-sieci', model: 'ZEBRA ZD621d', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-wifi', model: 'ZEBRA ZD621d', linie: ['BRAK', 'WI-FI', 'SIEĆ I HASŁO'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-nie-zapisuje-ustawien', model: 'ZEBRA ZD621d', linie: ['UTRATA', 'USTAWIEŃ', 'OPROGRAMOWANIE'], szer: [462, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-ekran-nie-reaguje', model: 'ZEBRA ZD621d', linie: ['EKRAN', 'NIE REAGUJE', 'KALIBRACJA'], szer: [462, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621d-haslo-panelu', model: 'ZEBRA ZD621d', linie: ['HASŁO', 'PANELU', 'USTAWIENIA'], szer: [462, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621t-otwarta-glowica', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'HEAD OPEN', 'GŁOWICA OTWARTA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd621t-brak-etykiet', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'MEDIA OUT', 'BRAK ETYKIET'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-brak-tasmy', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'RIBBON OUT', 'BRAK TAŚMY'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-przegrzana-glowica', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'OVER TEMP', 'GŁOWICA PRZEGRZANA'], szer: [440, 618, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'zd621t-zimna-glowica', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'UNDER TEMP', 'GŁOWICA ZA ZIMNA'], szer: [440, 630, 630], akcent: [1], kolor: '#14C8FF', trojkat: true },
  { film: 'zd621t-awaria-glowicy', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'GŁOWICY', '2 CZERWONE DIODY'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-nie-rozpoznaje-glowicy', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'GŁOWICY', '203 / 300 DPI'], szer: [440, 514, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-blad-obcinaka', model: 'ZEBRA ZD621t', linie: ['BŁĄD', 'CUTTER ERROR', 'OBCINAK'], szer: [440, 630, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-brak-pamieci', model: 'ZEBRA ZD621t', linie: ['OUT OF', 'MEMORY', 'BRAK PAMIĘCI'], szer: [560, 462, 630], akcent: [0, 1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'zd621t-pauza', model: 'ZEBRA ZD621t', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621t-nie-wlacza-sie', model: 'ZEBRA ZD621t', linie: ['NIE', 'WŁĄCZA SIĘ', 'PUSTY EKRAN'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-zawieszona', model: 'ZEBRA ZD621t', linie: ['DRUKARKA', 'ZAWIESZONA', 'RESET'], szer: [570, 610, 470], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-akumulator-nie-laduje', model: 'ZEBRA ZD621t', linie: ['BRAK', 'ŁADOWANIA', 'DIODY BATERII'], szer: [440, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-blady-wydruk', model: 'ZEBRA ZD621t', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621t-biale-linie', model: 'ZEBRA ZD621t', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'zd621t-kody-sie-nie-skanuja', model: 'ZEBRA ZD621t', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-puste-etykiety', model: 'ZEBRA ZD621t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-przesuniety-wydruk', model: 'ZEBRA ZD621t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'zd621t-co-druga-etykieta', model: 'ZEBRA ZD621t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'zd621t-nie-odkleja-etykiet', model: 'ZEBRA ZD621t', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd621t-komputer-nie-widzi-drukarki', model: 'ZEBRA ZD621t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-nic-nie-drukuje', model: 'ZEBRA ZD621t', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-brak-sieci', model: 'ZEBRA ZD621t', linie: ['BRAK', 'SIECI', 'IP 0.0.0.0'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-wifi', model: 'ZEBRA ZD621t', linie: ['BRAK', 'WI-FI', 'SIEĆ I HASŁO'], szer: [440, 430, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-nie-zapisuje-ustawien', model: 'ZEBRA ZD621t', linie: ['UTRATA', 'USTAWIEŃ', 'OPROGRAMOWANIE'], szer: [462, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-marszczenie-tasmy', model: 'ZEBRA ZD621t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [630, 430, 566], akcent: [0], kolor: '#14C8FF' },
  { film: 'zd621t-wydruk-sie-rozmazuje', model: 'ZEBRA ZD621t', linie: ['ROZMAZANY', 'WYDRUK', 'TAŚMA I GŁOWICA'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
  { film: 'zd621t-ekran-nie-reaguje', model: 'ZEBRA ZD621t', linie: ['EKRAN', 'NIE REAGUJE', 'KALIBRACJA'], szer: [462, 630, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'zd621t-haslo-panelu', model: 'ZEBRA ZD621t', linie: ['HASŁO', 'PANELU', 'USTAWIENIA'], szer: [462, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420d-otwarta-glowica', model: 'ZEBRA GK420d', linie: ['OTWARTA', 'GŁOWICA', 'CZERWONA DIODA'], szer: [600, 514, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420d-brak-etykiet', model: 'ZEBRA GK420d', linie: ['BRAK', 'ETYKIET', 'CZERWONA DIODA'], szer: [440, 566, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420d-przegrzana-glowica', model: 'ZEBRA GK420d', linie: ['GŁOWICA', 'PRZEGRZANA', 'ŻÓŁTA DIODA'], szer: [590, 630, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420d-swieci-na-zolto', model: 'ZEBRA GK420d', linie: ['ŻÓŁTA', 'DIODA', 'BŁĄD DRUKARKI'], szer: [480, 430, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420d-awaria-glowicy', model: 'ZEBRA GK420d', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [560, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420d-pamiec-flash', model: 'ZEBRA GK420d', linie: ['BŁĄD', 'PAMIĘCI', 'FLASH'], szer: [440, 566, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420d-porzadkuje-pamiec', model: 'ZEBRA GK420d', linie: ['NIE', 'WYŁĄCZAĆ', 'PRACA PAMIĘCI'], szer: [440, 610, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420d-pauza', model: 'ZEBRA GK420d', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420d-nie-wlacza-sie', model: 'ZEBRA GK420d', linie: ['NIE', 'WŁĄCZA SIĘ', 'ZASILANIE'], szer: [440, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-nie-pobiera-etykiet', model: 'ZEBRA GK420d', linie: ['BRAK', 'PODAWANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gk420d-nie-odkleja-etykiet', model: 'ZEBRA GK420d', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gk420d-blady-wydruk', model: 'ZEBRA GK420d', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420d-biale-linie', model: 'ZEBRA GK420d', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'gk420d-puste-etykiety', model: 'ZEBRA GK420d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-przesuniety-wydruk', model: 'ZEBRA GK420d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420d-co-druga-etykieta', model: 'ZEBRA GK420d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'gk420d-kody-sie-nie-skanuja', model: 'ZEBRA GK420d', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-nie-widzi-usb', model: 'ZEBRA GK420d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-nic-nie-drukuje', model: 'ZEBRA GK420d', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-drukuje-znaki', model: 'ZEBRA GK420d', linie: ['DRUKUJE', 'SAME ZNAKI', 'STEROWNIK'], szer: [514, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420d-brak-sieci', model: 'ZEBRA GK420d', linie: ['BRAK', 'SIECI', 'ADRES IP'], szer: [440, 430, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-otwarta-glowica', model: 'ZEBRA GK420t', linie: ['OTWARTA', 'GŁOWICA', 'CZERWONA DIODA'], szer: [600, 514, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420t-brak-etykiet', model: 'ZEBRA GK420t', linie: ['BRAK', 'ETYKIET', 'CZERWONA DIODA'], szer: [440, 566, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420t-brak-tasmy', model: 'ZEBRA GK420t', linie: ['KONIEC', 'TAŚMY', 'WYMIANA'], szer: [540, 430, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420t-przegrzana-glowica', model: 'ZEBRA GK420t', linie: ['GŁOWICA', 'PRZEGRZANA', 'ŻÓŁTA DIODA'], szer: [590, 630, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420t-swieci-na-zolto', model: 'ZEBRA GK420t', linie: ['ŻÓŁTA', 'DIODA', 'BŁĄD DRUKARKI'], szer: [480, 430, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420t-awaria-glowicy', model: 'ZEBRA GK420t', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [560, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420t-pamiec-flash', model: 'ZEBRA GK420t', linie: ['BŁĄD', 'PAMIĘCI', 'FLASH'], szer: [440, 566, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gk420t-porzadkuje-pamiec', model: 'ZEBRA GK420t', linie: ['NIE', 'WYŁĄCZAĆ', 'PRACA PAMIĘCI'], szer: [440, 610, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gk420t-pauza', model: 'ZEBRA GK420t', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420t-nie-wlacza-sie', model: 'ZEBRA GK420t', linie: ['NIE', 'WŁĄCZA SIĘ', 'ZASILANIE'], szer: [440, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-nie-pobiera-etykiet', model: 'ZEBRA GK420t', linie: ['BRAK', 'PODAWANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gk420t-nie-odkleja-etykiet', model: 'ZEBRA GK420t', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gk420t-blady-wydruk', model: 'ZEBRA GK420t', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420t-biale-linie', model: 'ZEBRA GK420t', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'gk420t-puste-etykiety', model: 'ZEBRA GK420t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-przesuniety-wydruk', model: 'ZEBRA GK420t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'gk420t-co-druga-etykieta', model: 'ZEBRA GK420t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'gk420t-kody-sie-nie-skanuja', model: 'ZEBRA GK420t', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-nie-widzi-usb', model: 'ZEBRA GK420t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-nic-nie-drukuje', model: 'ZEBRA GK420t', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-drukuje-znaki', model: 'ZEBRA GK420t', linie: ['DRUKUJE', 'SAME ZNAKI', 'STEROWNIK'], szer: [514, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-brak-sieci', model: 'ZEBRA GK420t', linie: ['BRAK', 'SIECI', 'ADRES IP'], szer: [440, 430, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gk420t-marszczenie-tasmy', model: 'ZEBRA GK420t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [630, 430, 566], akcent: [0], kolor: '#14C8FF' },
  { film: 'gk420t-rozmazuje-sie', model: 'ZEBRA GK420t', linie: ['ROZMAZANY', 'WYDRUK', 'TAŚMA I GŁOWICA'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gc420d-otwarta-glowica', model: 'ZEBRA GC420d', linie: ['OTWARTA', 'GŁOWICA', 'CZERWONA DIODA'], szer: [600, 514, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420d-brak-etykiet', model: 'ZEBRA GC420d', linie: ['BRAK', 'ETYKIET', 'CZERWONA DIODA'], szer: [440, 566, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420d-przegrzana-glowica', model: 'ZEBRA GC420d', linie: ['GŁOWICA', 'PRZEGRZANA', 'ŻÓŁTA DIODA'], szer: [590, 630, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420d-swieci-na-zolto', model: 'ZEBRA GC420d', linie: ['ŻÓŁTA', 'DIODA', 'BŁĄD DRUKARKI'], szer: [480, 430, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420d-awaria-glowicy', model: 'ZEBRA GC420d', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [560, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420d-pamiec-flash', model: 'ZEBRA GC420d', linie: ['BŁĄD', 'PAMIĘCI', 'FLASH'], szer: [440, 566, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420d-porzadkuje-pamiec', model: 'ZEBRA GC420d', linie: ['NIE', 'WYŁĄCZAĆ', 'PRACA PAMIĘCI'], szer: [440, 610, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420d-pauza', model: 'ZEBRA GC420d', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420d-nie-wlacza-sie', model: 'ZEBRA GC420d', linie: ['NIE', 'WŁĄCZA SIĘ', 'ZASILANIE'], szer: [440, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420d-nie-pobiera-etykiet', model: 'ZEBRA GC420d', linie: ['BRAK', 'PODAWANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gc420d-nie-odkleja-etykiet', model: 'ZEBRA GC420d', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gc420d-blady-wydruk', model: 'ZEBRA GC420d', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420d-biale-linie', model: 'ZEBRA GC420d', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'gc420d-puste-etykiety', model: 'ZEBRA GC420d', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420d-przesuniety-wydruk', model: 'ZEBRA GC420d', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420d-co-druga-etykieta', model: 'ZEBRA GC420d', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'gc420d-kody-sie-nie-skanuja', model: 'ZEBRA GC420d', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420d-nie-widzi-usb', model: 'ZEBRA GC420d', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420d-nic-nie-drukuje', model: 'ZEBRA GC420d', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420d-drukuje-znaki', model: 'ZEBRA GC420d', linie: ['DRUKUJE', 'SAME ZNAKI', 'STEROWNIK'], szer: [514, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-otwarta-glowica', model: 'ZEBRA GC420t', linie: ['OTWARTA', 'GŁOWICA', 'CZERWONA DIODA'], szer: [600, 514, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420t-brak-etykiet', model: 'ZEBRA GC420t', linie: ['BRAK', 'ETYKIET', 'CZERWONA DIODA'], szer: [440, 566, 630], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420t-brak-tasmy', model: 'ZEBRA GC420t', linie: ['KONIEC', 'TAŚMY', 'WYMIANA'], szer: [540, 430, 566], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420t-przegrzana-glowica', model: 'ZEBRA GC420t', linie: ['GŁOWICA', 'PRZEGRZANA', 'ŻÓŁTA DIODA'], szer: [590, 630, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420t-swieci-na-zolto', model: 'ZEBRA GC420t', linie: ['ŻÓŁTA', 'DIODA', 'BŁĄD DRUKARKI'], szer: [480, 430, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420t-awaria-glowicy', model: 'ZEBRA GC420t', linie: ['AWARIA', 'GŁOWICY', 'LUB SILNIKA'], szer: [560, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420t-pamiec-flash', model: 'ZEBRA GC420t', linie: ['BŁĄD', 'PAMIĘCI', 'FLASH'], szer: [440, 566, 514], akcent: [1], kolor: '#FF1F1F', bialyObrys: true, trojkat: true },
  { film: 'gc420t-porzadkuje-pamiec', model: 'ZEBRA GC420t', linie: ['NIE', 'WYŁĄCZAĆ', 'PRACA PAMIĘCI'], szer: [440, 610, 630], akcent: [1], kolor: '#FF6A00', bialyObrys: true, trojkat: true },
  { film: 'gc420t-pauza', model: 'ZEBRA GC420t', linie: ['PAUZA', 'DRUKARKI', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420t-nie-wlacza-sie', model: 'ZEBRA GC420t', linie: ['NIE', 'WŁĄCZA SIĘ', 'ZASILANIE'], szer: [440, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-nie-pobiera-etykiet', model: 'ZEBRA GC420t', linie: ['BRAK', 'PODAWANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gc420t-nie-odkleja-etykiet', model: 'ZEBRA GC420t', linie: ['BRAK', 'ODKLEJANIA', 'ETYKIET'], szer: [440, 630, 514], akcent: [1], kolor: '#FF6A00', bialyObrys: true },
  { film: 'gc420t-blady-wydruk', model: 'ZEBRA GC420t', linie: ['BLADY', 'WYDRUK', 'CZYSZCZENIE'], szer: [430, 462, 630], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420t-biale-linie', model: 'ZEBRA GC420t', linie: ['BIAŁE', 'LINIE', 'GŁOWICA'], szer: [430, 430, 514], akcent: [1], kolor: '#14C8FF' },
  { film: 'gc420t-puste-etykiety', model: 'ZEBRA GC420t', linie: ['PUSTE', 'ETYKIETY', 'BRAK WYDRUKU'], szer: [430, 566, 630], akcent: [0], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-przesuniety-wydruk', model: 'ZEBRA GC420t', linie: ['PRZESUNIĘTY', 'WYDRUK', 'KALIBRACJA'], szer: [610, 560, 590], akcent: [0], kolor: '#FFD21A' },
  { film: 'gc420t-co-druga-etykieta', model: 'ZEBRA GC420t', linie: ['DRUKUJE', 'CO DRUGĄ', 'ETYKIETĘ'], szer: [514, 566, 566], akcent: [1], kolor: '#FFD21A' },
  { film: 'gc420t-kody-sie-nie-skanuja', model: 'ZEBRA GC420t', linie: ['KODY', 'SIĘ NIE', 'SKANUJĄ'], szer: [440, 514, 514], akcent: [1, 2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-nie-widzi-usb', model: 'ZEBRA GC420t', linie: ['BRAK', 'POŁĄCZENIA', 'KABEL USB'], szer: [440, 630, 618], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-nic-nie-drukuje', model: 'ZEBRA GC420t', linie: ['ZADANIE', 'WYSŁANE', 'BRAK WYDRUKU'], szer: [514, 514, 630], akcent: [2], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-drukuje-znaki', model: 'ZEBRA GC420t', linie: ['DRUKUJE', 'SAME ZNAKI', 'STEROWNIK'], szer: [514, 630, 590], akcent: [1], kolor: '#FF1F1F', bialyObrys: true },
  { film: 'gc420t-marszczenie-tasmy', model: 'ZEBRA GC420t', linie: ['MARSZCZENIE', 'TAŚMY', 'BARWIĄCEJ'], szer: [630, 430, 566], akcent: [0], kolor: '#14C8FF' },
  { film: 'gc420t-rozmazuje-sie', model: 'ZEBRA GC420t', linie: ['ROZMAZANY', 'WYDRUK', 'TAŚMA I GŁOWICA'], szer: [618, 462, 630], akcent: [0], kolor: '#FF6A00', bialyObrys: true },
]
