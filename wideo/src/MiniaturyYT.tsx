import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'

// Miniatury YouTube serii ZT: zdjęcie elementu bez napisów (docs/youtube/<film>/miniatura-tlo.jpg) + tekst składany tutaj.
// Zasada Jakuba (20.12.2026): teksty oficjalne – nazwa usterki i rzeczowe wyjaśnienie, bez pytań i mowy potocznej.
// Krój DIN Condensed (systemowy w macOS): techniczny, z pełnymi polskimi znakami. Render tylko na Macu.
export type MiniaturaYTProps = { film: string; model: string; tytul: [string, string]; akcent: 0 | 1; kolor: string; opis: [string, string]; szer: number; szerOpis: number }

const KROJ = "'DIN Condensed'"
const LIMONKA = '#B6FF1A'
const WERS = 0.712 // wysokość wersalika względem stopnia pisma

/** największy stopień (do max), przy którym najdłuższa linia mieści się w szerokości */
const dopasuj = (linie: string[], szer: number, max: number) => {
  const c = document.createElement('canvas').getContext('2d')!
  c.font = `700 200px ${KROJ}`
  return Math.min(max, ...linie.map((l) => (szer / c.measureText(l).width) * 200))
}
/** linia tekstu ustawiona po wersalikach: wysokość pudełka = wysokość dużej litery */
const Wers: React.FC<{ r: number; kolor?: string; dol: number; children: string }> = ({ r, kolor = '#fff', dol, children }) => (
  <div style={{ position: 'relative', height: r * WERS, marginBottom: dol }}>
    <svg width={1280} height={r * 1.6} style={{ position: 'absolute', left: 0, top: -r * 0.45, overflow: 'visible', filter: 'drop-shadow(0 3px 12px rgba(0,0,0,.75))' }}>
      <text x={0} y={r * (0.45 + WERS)} fontSize={r} fontWeight={700} fill={kolor} fontFamily={KROJ}>
        {children}
      </text>
    </svg>
  </div>
)

export const MiniaturaYT: React.FC<MiniaturaYTProps> = ({ film, model, tytul, akcent, kolor, opis, szer, szerOpis }) => {
  const [a, b] = [dopasuj([tytul[0]], szer, 136), dopasuj([tytul[1]], szer, 184)]
  const o = dopasuj(opis, szerOpis, 84)
  return (
    <AbsoluteFill style={{ background: '#0B0D10' }}>
      <Img src={staticFile(`${film}/miniatura-tlo.jpg`)} style={{ position: 'absolute', width: 1280, height: 720 }} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,9,12,.8) 0%, rgba(8,9,12,.62) 30%, rgba(8,9,12,0) 50%)' }} />
      <div style={{ position: 'absolute', left: 52, top: 52 }}>
        <svg width={352} height={86}>
          <rect width={352} height={86} rx={43} fill={LIMONKA} />
          <text x={176} y={43 + (76 * WERS) / 2} textAnchor="middle" fontSize={76} fontWeight={700} fill="#07080A" fontFamily={KROJ} letterSpacing={1}>
            {model}
          </text>
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 52, top: 150, height: 530, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start' }}>
        <Wers r={a} dol={a * 0.2 + 18} kolor={akcent === 0 ? kolor : undefined}>{tytul[0]}</Wers>
        <Wers r={b} dol={36} kolor={akcent === 1 ? kolor : undefined}>{tytul[1]}</Wers>
        <div style={{ width: 120, height: 9, background: kolor, marginBottom: 36 }} />
        <Wers r={o} dol={o * 0.2 + 10}>{opis[0]}</Wers>
        <Wers r={o} dol={0}>{opis[1]}</Wers>
      </div>
    </AbsoluteFill>
  )
}

export const MINIATURY_YT: MiniaturaYTProps[] = [
  { film: 'zt231-media-out', model: 'ZEBRA ZT231', tytul: ['BŁĄD', 'MEDIA OUT'], akcent: 1, kolor: '#FF3630', opis: ['CZUJNIK NIE', 'WYKRYWA ETYKIET'], szer: 500, szerOpis: 470 },
  { film: 'zt231-kreski', model: 'ZEBRA ZT231', tytul: ['UKOŚNE KRESKI', 'NA WYDRUKU'], akcent: 0, kolor: '#14C8FF', opis: ['POMARSZCZONA', 'TAŚMA BARWIĄCA'], szer: 470, szerOpis: 425 },
  { film: 'zt231-head-open', model: 'ZEBRA ZT231', tytul: ['BŁĄD', 'HEAD OPEN'], akcent: 1, kolor: '#FF7A1A', opis: ['NIEDOMKNIĘTA', 'GŁOWICA DRUKUJĄCA'], szer: 500, szerOpis: 480 },
  { film: 'zt231-docisk', model: 'ZEBRA ZT231', tytul: ['BLADY WYDRUK', 'Z JEDNEJ STRONY'], akcent: 0, kolor: '#FFD21A', opis: ['REGULACJA', 'DOCISKU GŁOWICY'], szer: 480, szerOpis: 440 },
  { film: 'zt111-dioda', model: 'ZEBRA ZT111', tytul: ['CZERWONA DIODA', 'STATUS'], akcent: 0, kolor: '#FF3630', opis: ['PRZYCZYNY', 'ZATRZYMANIA DRUKU'], szer: 500, szerOpis: 470 },
]
