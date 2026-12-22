import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { lot, jasno, type Kl } from '../zt231/Film'
import type { Drukarka, Wersja } from './model'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne modelu ZT610/ZT620: klatka = numer widoku. Wejście: npx remotion still src/zt610/WidokSerii.tsx Widok-ZT610 --frame=N …
// 0–2 = kamery dopasowane do zdjęć producenta (kwadrat, środek kadru), potem ujęcia otwartej drukarki i zbliżenia.
type W = [Kl, ((d: Drukarka) => void)?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
/** kamera dopasowana do zdjęcia: [az, el, odległość, tx, ty, fov, przechył] */
const fot = ([az, el, d, tx, ty, fov, prz]: number[]): Kl => ({ t: 0, az, el, d, cel: [tx, ty + 0.28, 0], fov, prz })
const otw = (d: Drukarka) => {
  d.otworz(1)
  d.podnies(1, 1)
}
const wnetrze = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}
const pelna = (d: Drukarka) => {
  d.barwiaca({})
  d.etykiety({ posuw: 0, wystaje: 0.4 })
}
const pusta = (d: Drukarka) => {
  d.kalka.visible = false
  d.tasma.g.visible = d.tasma2.g.visible = d.wydruk.g.visible = false
  d.rolka.visible = false
}
const gotowa = (d: Drukarka) => {
  d.dioda('status', '#2ECF5B', 1)
  d.dioda('network', '#2ECF5B', 1)
  d.pokaz({ e: 'home', stan: 'idle' })
}
const KAM: Record<Wersja, number[][]> = {
  ZT610: [[-28.815, 12.204, 248.784, 2.237, 16.91, 13.797, 0.568], [25.965, 10.336, 181.25, -2.757, 18.06, 18.28, 0.078], [-1.577, 11.066, 267.555, 0.147, 19.185, 12.546, 0.468]],
  ZT620: [[-27.487, 12.019, 248.756, 3.85, 18.365, 14.291, 0.556], [27.449, 12.523, 213.125, 3.071, 18.997, 17.211, -0.338], [-29.144, 12.294, 223.668, 3.48, 19.402, 16.254, 0.092]],
}
const V = (w: Wersja): W[] => {
  const s = w === 'ZT620' ? 3.66 : 0
  return [
    /* 0 zdjęcie 1 */ [fot(KAM[w][0]), (d) => { pusta(d); gotowa(d) }],
    /* 1 zdjęcie 2 */ [fot(KAM[w][1]), (d) => { d.kalka.visible = false; d.etykiety({ posuw: 0, wystaje: 0.1 }); gotowa(d) }],
    /* 2 zdjęcie 3 */ [fot(KAM[w][2]), (d) => { pusta(d); gotowa(d) }],
    /* 3 otwarte drzwi, taśma i etykiety */ [kl(38, 14, 130, [3 + s, 27, 0], 28), (d) => { d.otworz(1); pelna(d); gotowa(d) }],
    /* 4 bok otwarty */ [kl(90, 10, 150, [0, 24, -1], 22), (d) => { d.otworz(1); pelna(d) }],
    /* 5 głowica otwarta */ [kl(48, 14, 74, [4 + s, 30, 6], 28), (d) => { otw(d); pelna(d) }],
    /* 6 panel */ [kl(0, 3, 60, [-8.6, 22.6, 24], 26), gotowa],
    /* 7 wylot */ [kl(16, 6, 46, [4 + s, 27.5, 20], 28), (d) => { pelna(d); gotowa(d) }],
    /* 8 tył */ [kl(160, 12, 150, [0, 20, -2], 22), (d) => { d.zasilanie(1); d.lan(1, true); d.usb(1); d.antena(1) }],
    /* 9 mechanizm bez obudowy */ [kl(40, 14, 70, [4 + s, 29, 6], 28), (d) => { wnetrze(d); pelna(d) }],
    /* 10 lewy bok */ [kl(-90, 6, 150, [0, 20, 0], 22)],
    /* 11 z góry */ [kl(0, 80, 150, [s, 20, 0], 24)],
    /* 12 zbliżenie na dziób i kolumnę */ [kl(-26, 16, 70, [-6, 35, 23], 22), gotowa],
    /* 13 okno z boku */ [kl(62, 6, 110, [12 + 2 * s, 24, 0], 26), (d) => { pelna(d); gotowa(d) }],
    /* 14 przełączniki docisku i głowica bez taśmy */ [kl(24, 10, 46, [3.4 + s, 33.2, 18], 28), (d) => { otw(d); pelna(d); d.kalka.visible = d.tasma2.g.visible = false; d.tasmy.forEach((q) => (q.g.visible = false)) }],
    /* 15 czujnik, napinacz, prowadnica */ [kl(62, 14, 44, [8 + 2 * s, 26.5, 6], 28), (d) => { d.otworz(1); pelna(d) }],
  ]
}
const widok =
  (wersja: Wersja): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja, true)
    if (!p) return null
    const [k, fn] = V(wersja)[f]
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={0} probki={probki} skala={skala} poza={(d) => {
          fn?.(d)
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({ klucz: f === 2 ? [-30, 52, 6] : f === 0 || f === 10 || f === 12 ? [-26, 44, 30] : [26, 44, 30], kluczSila: 1.9 }) }
        }} />
      </AbsoluteFill>
    )
  }
const A = widok('ZT610')
const B = widok('ZT620')
registerRoot(() => (
  <>
    <Composition id="Widok-ZT610" component={A} durationInFrames={16} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
    <Composition id="Widok-ZT620" component={B} durationInFrames={16} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
  </>
))
