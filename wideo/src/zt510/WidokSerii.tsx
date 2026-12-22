import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { lot, jasno, type Kl } from '../zt231/Film'
import type { Drukarka, Wersja } from './model'
import type { StanEkranu } from './ekrany'
import { tylkoPustka, S_PL } from './Zestaw'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne modelu ZT510: klatka = numer widoku. Wejście: npx remotion still src/zt510/WidokSerii.tsx Widok-ZT510 --frame=N …
// 0–2 = ujęcia jak na zdjęciach producenta zdj1–3, dalej rysunki instrukcji (s. 45, 48–50, 74, 29–30) i ekrany LCD.
type W = [Kl, ((d: Drukarka) => void)?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
const otw = (d: Drukarka) => {
  d.otworz(1)
  d.podnies(1, 1)
}
/** mechanizm bez obudowy, ze ścianką */
const wnetrze = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}
const pelna = (d: Drukarka) => {
  d.barwiaca({})
  d.etykiety({ posuw: 0, wystaje: 0.4 })
}
const V: W[] = [
  /* 0 zdj1 */ [kl(-24, 14, 200, [-1, 20, 0], 16), pelna],
  /* 1 zdj2 */ [kl(31, 9, 150, [1.0, 19.5, -2], 25), pelna],
  /* 2 zdj3 */ [kl(0, 6, 190, [0, 20.5, 0], 17), (d) => { d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 9, druk: 'adres' }) }],
  /* 3 lewy bok */ [kl(-90, 6, 150, [0, 20, -2], 22)],
  /* 4 z góry */ [kl(-10, 78, 150, [0, 20, 0], 22)],
  /* 5 tył (s. 29–30) */ [kl(160, 12, 150, [0, 20, -2], 22), (d) => { d.zasilanie(1); d.lan(1, true); d.usb(1); d.antena(1) }],
  /* 6 otwarte drzwi, taśma i etykiety (s. 74, 48) */ [kl(48, 18, 120, [2, 24, 0], 24), (d) => { d.otworz(1); pelna(d) }],
  /* 7 otwarta głowica, pusto */ [kl(52, 14, 120, [2, 24, 0], 24), (d) => { otw(d) }],
  /* 8 tor etykiet z boku, dobrze (pod rolkami) */ [kl(90, 3, 40, [4, 27, 6], 26), (d) => { otw(d); d.plyta.visible = false; d.napinacz.visible = true; d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 2 }); d.swiatlo(1, 0, true) }],
  /* 9 tor etykiet z boku, źle (górą) */ [kl(90, 3, 40, [4, 27, 6], 26), (d) => { otw(d); d.plyta.visible = false; d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 2, gora: 1 }); d.swiatlo(1, 1, false, '#FF3030') }],
  /* 10 komora ukośnie z przodu, ścianka */ [kl(62, 22, 56, [1, 27, 6], 26), (d) => { otw(d); d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 2 }) }],
  /* 11 panel */ [kl(0, 4, 44, [-8.46, 28.9, 24], 26), (d) => { d.dioda('status', '#FF2A2A', 1); d.dioda('supplies', '#FF2A2A', 1); d.pokaz({ e: 'kom', l: ['ALERT', 'RIBBON OUT'] }) }],
  /* 12 ekran: menu */ [kl(0, 2, 22, [-8.46, 34.67, 24], 26), (d) => d.pokaz({ e: 'menu', wyb: 0 })],
  /* 13 ekran: PRINT METHOD */ [kl(0, 2, 22, [-8.46, 34.67, 24], 26), (d) => d.pokaz({ e: 'pozycja', naz: 'PRINT METHOD', war: 'DIRECT THERMAL' })],
  /* 14 ekran: kalibracja */ [kl(0, 2, 22, [-8.46, 34.67, 24], 26), (d) => d.pokaz({ e: 'kom', l: ['LOAD BACKING', 'REMOVE RIBBON'] })],
  /* 15 ekran: gotowa */ [kl(0, 2, 22, [-8.46, 34.67, 24], 26), (d) => d.pokaz({ e: 'gotowa' })],
  /* 16 docisk i skala */ [kl(20, 40, 34, [3, 32, 14]), (d) => { otw(d); d.docisk(3, 1); d.skala(0, 1, 20); d.skala(1, 1, 20) }],
  /* 17 głowica od spodu */ [kl(14, -24, 26, [3.5, 30.6, 19.0]), (d) => { d.otworz(1); d.obudowa(false); for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.belka, d.trzpienie, d.napinacz]) g.visible = false; d.tasma.g.visible = d.wydruk.g.visible = false; d.glowica.rotation.x = -0.2; d.brud(4) }],
  /* 18 gilotyna */ [kl(30, 12, 50, [3, 25, 20]), (d) => { d.otworz(1); d.gilotynaUstaw({ oslona: 0.4, noz: 0.5 }); d.etykiety({ posuw: 4, wystaje: 2 }) }],
  /* 19–23 plansze ekranu w locie przez menu (lotMenu, skala S_PL) */
  ...([{ e: 'menu', wyb: 0 }, { e: 'pozycja', naz: 'PRINT METHOD', war: 'DIRECT THERMAL', traf: true }, { e: 'kom', l: ['ALERT', 'RIBBON OUT'] }, { e: 'kom', l: ['LOAD BACKING', 'REMOVE RIBBON'] }, { e: 'gotowa' }] as StanEkranu[]).map(
    (e): W => [kl(1, 1, 54, [0, 60, 0], 28), (d) => { tylkoPustka(d); d.plansza(0, e, [0, 60, 0], [0, 0, 0], S_PL) }]
  ),
  /* 24 mechanizm bez obudowy, ze ścianką (jak wnętrze w filmach ZT411) */ [kl(40, 14, 70, [4, 29, 6], 28), (d) => { wnetrze(d); pelna(d) }],
  /* 25 jw., głowica otwarta, dźwignia w górze */ [kl(40, 14, 70, [4, 29, 6], 28), (d) => { wnetrze(d); otw(d); pelna(d) }],
  /* 26 przekrój z prawej: tor etykiet pod rolkami i czujnikami */ [kl(74, 8, 40, [4, 28, 7], 28), (d) => { wnetrze(d); otw(d); d.plyta.visible = false; pelna(d); d.swiatlo(1, 0, true) }],
  /* 27 przełączniki docisku z bliska (bez taśmy barwiącej, s. 145) */ [kl(34, 14, 26, [4.4, 33.0, 15.4], 28), (d) => { wnetrze(d); d.etykiety({ posuw: 0, wystaje: 0.4 }); d.kalka.visible = false; d.tasma.g.visible = false }],
  /* 28 dźwignia i zewnętrzna płyta */ [kl(62, 10, 30, [9, 29, 12], 28), (d) => { wnetrze(d); pelna(d) }],
  /* 29 głowica z bliska, z przodu i z dołu */ [kl(24, -6, 24, [4, 30, 19], 28), (d) => { wnetrze(d); otw(d) }],
  // 30–33: kamera jak na zdjęciach wzorcowych ($S/zt510/ref): porównanie scripts/zt510-wzorce.sh
  /* 30 otwarta1: drzwi otwarte, taśma i etykiety, wydruk wisi z przodu */ [kl(38, 12, 112, [2, 22, 4], 26), (d) => { d.otworz(1); d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 9, druk: 'adres' }) }],
  /* 31 bok-otwarty: z prawego boku, pusto */ [kl(90, 15, 144, [0, 20.5, -1.6], 20), (d) => { d.otworz(1) }],
  /* 32 głowica-zbliżenie */ [kl(40, 9, 44, [3.5, 31.2, 15.5], 26), (d) => { d.otworz(1); d.etykiety({ posuw: 0, wystaje: 2 }) }],
  /* 33 sklep1 (zdj1) */ [kl(-24, 14, 200, [-1, 20, 0], 16), pelna],
  /* 34 bok z taśmą i etykietami (rysunek s. 48) */ [kl(90, 15, 144, [0, 20.5, -1.6], 20), (d) => { d.otworz(1); d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 4 }) }],
  /* 35 sklep2 (zdj2), kamera dopasowana do narożników, pusto */ [kl(27.73, 11.64, 224.7, [-1.2, 18.3, 1.0], 16.59), (d) => { d.tasma.g.visible = d.wydruk.g.visible = false; d.kalka.visible = false }],
  /* 36 otwarta1, kamera dopasowana do narożników panelu i zawiasów */ [{ t: 0, az: 48.73, el: 10.24, d: 287.8, cel: [-1.71, 19.55, 2.08], fov: 10.83, prz: -2.38 }, (d) => { d.otworz(1); d.barwiaca({}); d.etykiety({ posuw: 0, wystaje: 9, druk: 'adres' }) }],
]
const widok =
  (wersja: Wersja): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja, true)
    if (!p) return null
    const [k, fn] = V[f]
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={0} probki={probki} skala={skala} poza={(d) => {
          fn?.(d)
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({ klucz: [26, 44, 30], kluczSila: 1.9 }) }
        }} />
      </AbsoluteFill>
    )
  }
const A = widok('ZT510')
registerRoot(() => <Composition id="Widok-ZT510" component={A} durationInFrames={V.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />)
