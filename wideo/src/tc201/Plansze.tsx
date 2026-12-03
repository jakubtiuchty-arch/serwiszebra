import React from 'react'
import { Easing } from 'remotion'
import { odcinek } from './Tc201Film'

// Plansze z parametrami TC201 (HTML nad sceną 3D). Fakty: karta katalogowa Zebry (06/2026) i takma.com.pl.

export type ReklamaDane = {
  koniec: number
  sceny: { od: number; do: number; tekst: string; tekstOd?: number; tekstDo?: number }[]
}

type Plansza = { etykieta: string; tytul: string; linie: string[]; bateria?: boolean }

const PLANSZE: (Plansza | null)[] = [
  { etykieta: 'NOWOŚĆ', tytul: 'Zebra TC201', linie: ['Następca TC21, TC22, TC26 i TC27', 'Czwarta generacja terminali TC2x'] },
  {
    etykieta: 'WYDAJNOŚĆ',
    tytul: 'do +150%',
    linie: ['wydajności względem TC21, TC22, TC26 i TC27', 'Qualcomm Dragonwing Q-6690, do 2,0 GHz', 'RAM / pamięć: 6 / 64 GB lub 8 / 128 GB'],
  },
  {
    etykieta: 'EKRAN',
    tytul: '6″ Full HD+',
    linie: ['2160 × 1080, jasność 450 nitów', 'Corning Gorilla Glass: ekran i okno skanera', 'Dotyk w rękawiczkach, odporny na krople wody'],
  },
  {
    etykieta: 'WYTRZYMAŁOŚĆ',
    tytul: 'IP68 / IP65',
    linie: ['Upadki na beton z 1,53 m (od −10 do +50°C)', '1,83 m w temp. pokojowej, do 2,13 m w osłonie', 'Praca od −20°C do +50°C'],
  },
  {
    etykieta: 'SKANOWANIE',
    tytul: 'do 30 m',
    linie: ['AC670: kody z 30 m i kolorowe zdjęcia', 'SR500: kody 1D/2D, żółty celownik LED', 'Bez skanera: skanowanie aparatem 16 Mpx'],
  },
  {
    etykieta: 'ŁĄCZNOŚĆ',
    tytul: 'Wi-Fi 7 + 5G',
    linie: ['5G w wersjach TC201G: SIM + dwie eSIM', 'Bluetooth 6.0 i NFC', 'GPS dwuzakresowy L1 + L5 (wersje 5G)'],
  },
  {
    etykieta: 'ZASILANIE',
    tytul: '3800 / 5200 mAh',
    linie: ['Bateria wymienna przez użytkownika', 'Hot swap bez wyłączania (wybrane wersje)', 'Pasują baterie z TC22 i TC27'],
    bateria: true,
  },
  {
    etykieta: 'BEZPIECZEŃSTWO I DŹWIĘK',
    tytul: 'FIPS 140-3',
    linie: ['Certyfikat Common Criteria', 'Secure Element (wybrane wersje)', 'Audio AI: bez echa i hałasu w rozmowach'],
  },
  null, // konfiguracje — osobny układ
  { etykieta: 'ZAMÓW W TAKMA', tytul: 'Zebra TC201', linie: ['takma.com.pl', 'Autoryzowany partner Zebra'] },
]

const KONFIGURACJE: [string, string[]][] = [
  ['Łączność', ['Wi-Fi 7', '5G + Wi-Fi 7']],
  ['Skaner', ['SR500', 'AC670 (30 m)', 'bez skanera']],
  ['Pamięć', ['6 / 64 GB', '8 / 128 GB']],
  ['Bateria', ['standardowa', 'rozszerzona']],
]

const FONT = 'Inter, Helvetica, Arial, sans-serif'
const LIM = '#b8dc2a'

const wjazd = (t: number, od: number, zPrawej: boolean) => {
  const k = odcinek(t, od, od + 0.7, Easing.out(Easing.cubic))
  return { opacity: k, transform: `translateX(${(1 - k) * (zPrawej ? 50 : -50)}px)` }
}

const PanelParametrow: React.FC<{ p: Plansza; t: number; od: number; do_: number; lewa: boolean; cta: boolean }> = ({
  p,
  t,
  od,
  do_,
  lewa,
  cta,
}) => {
  const wyjscie = cta ? 1 : 1 - odcinek(t, do_ - 0.35, do_)
  const kreska = odcinek(t, od + 0.25, od + 1.0, Easing.out(Easing.cubic))
  const ladowanie = odcinek(t, od + 0.8, od + 2.8, Easing.inOut(Easing.quad))
  return (
    <div
      style={{
        position: 'absolute',
        left: lewa ? 140 : 1000,
        top: 0,
        bottom: 0,
        width: 880,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontFamily: FONT,
        color: '#fff',
        opacity: wyjscie,
      }}
    >
      <div style={{ ...wjazd(t, od, !lewa), fontSize: 26, letterSpacing: '0.3em', fontWeight: 700, color: LIM }}>{p.etykieta}</div>
      <div
        style={{
          ...wjazd(t, od + 0.1, !lewa),
          fontSize: cta ? 118 : 104,
          fontWeight: 800,
          letterSpacing: '-0.02em',
          lineHeight: 1.02,
          marginTop: 14,
          whiteSpace: 'nowrap',
        }}
      >
        {p.tytul}
      </div>
      <div style={{ height: 6, width: 150 * kreska, background: LIM, borderRadius: 3, marginTop: 28 }} />
      {p.bateria && (
        <div style={{ ...wjazd(t, od + 0.3, !lewa), marginTop: 30, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 300, height: 64, border: '5px solid #e6ebee', borderRadius: 14, padding: 6, boxSizing: 'border-box' }}>
            <div style={{ height: '100%', width: `${100 * ladowanie}%`, background: LIM, borderRadius: 6 }} />
          </div>
          <div style={{ width: 12, height: 26, background: '#e6ebee', borderRadius: 3 }} />
        </div>
      )}
      <div style={{ marginTop: 30 }}>
        {p.linie.map((l, n) =>
          cta && n === 0 ? (
            <div key={l} style={{ ...wjazd(t, od + 0.35, !lewa), fontSize: 54, fontWeight: 800, color: LIM, marginBottom: 14 }}>
              {l}
            </div>
          ) : (
            <div
              key={l}
              style={{
                ...wjazd(t, od + 0.35 + n * 0.15, !lewa),
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                fontSize: cta ? 34 : 32,
                whiteSpace: 'nowrap',
                fontWeight: 600,
                color: '#dfe5ea',
                marginBottom: 16,
              }}
            >
              {!cta && <div style={{ width: 12, height: 12, background: LIM, borderRadius: 2, flexShrink: 0 }} />}
              {l}
            </div>
          )
        )}
      </div>
    </div>
  )
}

const PanelKonfiguracji: React.FC<{ t: number; od: number; do_: number }> = ({ t, od, do_ }) => {
  const wyjscie = 1 - odcinek(t, do_ - 0.35, do_)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 62, fontFamily: FONT, color: '#fff', opacity: wyjscie, textAlign: 'center' }}>
      <div style={{ ...wjazd(t, od + 0.6, true), fontSize: 26, letterSpacing: '0.3em', fontWeight: 700, color: LIM }}>KONFIGURACJE</div>
      <div style={{ ...wjazd(t, od + 0.7, true), fontSize: 64, fontWeight: 800, marginTop: 8 }}>Wybierz wersję dla siebie</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 34, marginTop: 26, flexWrap: 'wrap' }}>
        {KONFIGURACJE.map(([nazwa, opcje], n) => (
          <div key={nazwa} style={{ ...wjazd(t, od + 1.0 + n * 0.2, true), display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#9aa4ad', marginRight: 4 }}>{nazwa}</span>
            {opcje.map((o) => (
              <span
                key={o}
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  padding: '8px 16px',
                  borderRadius: 999,
                  border: `2px solid ${LIM}`,
                  color: '#eef3d8',
                  background: 'rgba(184,220,42,0.10)',
                }}
              >
                {o}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

// Przyciemnienie pod tekstem: czytelność na jasnym sklepie i na świetlistym magazynie
const Zaciemnienie: React.FC<{ lewa: boolean | 'gora'; sila: number; krycie: number }> = ({ lewa, sila, krycie }) => {
  const tlo =
    lewa === 'gora'
      ? `linear-gradient(180deg, rgba(0,0,0,${sila}) 0%, rgba(0,0,0,${sila * 0.6}) 22%, rgba(0,0,0,0) 42%)`
      : `linear-gradient(${lewa ? 90 : 270}deg, rgba(0,0,0,${sila}) 0%, rgba(0,0,0,${sila * 0.75}) 32%, rgba(0,0,0,0) 62%)`
  return <div style={{ position: 'absolute', inset: 0, background: tlo, opacity: krycie }} />
}

export const Plansze: React.FC<{ t: number; dane: ReklamaDane; start: number[]; tekstPoLewej: boolean[]; zaciemnienie: number[] }> = ({
  t,
  dane,
  start,
  tekstPoLewej,
  zaciemnienie,
}) => (
  <>
    {dane.sceny.map((s, n) => {
      const od = n === 0 ? 4.5 : s.od + 0.45 // w pierwszej scenie plansza po pytaniu
      const do_ = n + 1 < start.length ? start[n + 1] + 0.2 : dane.koniec + 1
      if (t < od - 0.6 || t > do_ + 0.1) return null
      const krycie = odcinek(t, od - 0.5, od + 0.3) * (n === 9 ? 1 : 1 - odcinek(t, do_ - 0.4, do_))
      if (n === 8)
        return (
          <React.Fragment key={n}>
            <Zaciemnienie lewa="gora" sila={zaciemnienie[n]} krycie={krycie} />
            <PanelKonfiguracji t={t} od={od} do_={do_} />
          </React.Fragment>
        )
      const p = PLANSZE[n]
      if (!p) return null
      return (
        <React.Fragment key={n}>
          <Zaciemnienie lewa={tekstPoLewej[n]} sila={zaciemnienie[n]} krycie={krycie} />
          <PanelParametrow p={p} t={t} od={od} do_={do_} lewa={tekstPoLewej[n]} cta={n === 9} />
        </React.Fragment>
      )
    })}
  </>
)
