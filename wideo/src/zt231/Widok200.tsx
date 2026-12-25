import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import type { V3 } from '../hc100/silnik'
import { lot, jasno, type Kl } from './Film'
import type { Drukarka, Wersja } from './model'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne modeli ZT220 i ZT230: klatka = numer widoku.
// npx remotion still src/zt231/Widok200.tsx Widok-ZT230 --frame=N …
// 0–3 = kamery dopasowane do zdjęć producenta (kadr przycięty do proporcji zdjęcia), dalej otwarta drukarka i zbliżenia.
type W = [Kl, ((d: Drukarka) => void)?, V3?]
const kl = (az: number, el: number, d: number, cel: V3, fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
/** kamera ze zdjęcia: położenie (podstawa zdjęć jest o 0,4 wyżej niż w modelu), azymut, wzniesienie, przechył, kąt widzenia */
const fot = ([x, y, z, az, el, ro, fov]: number[]): Kl => {
  const d = Math.hypot(x, y, z)
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { t: 0, az, el, d, fov, prz: -ro, cel: [x - d * Math.sin(a) * Math.cos(e), y - 0.4 - d * Math.sin(e), z - d * Math.cos(a) * Math.cos(e)] }
}
const KAM: Record<'ZT220' | 'ZT230', number[][]> = {
  ZT220: [
    [-67.338, 16.963, 130.622, -28.488, 1.336, 0.511, 12.96],
    [63.462, 19.377, 137.13, 25.332, 2.213, 0.399, 12.48],
    [93.779, 77.665, 124.368, 37.606, 22.944, -2.451, 13.94],
    [53.739, 27.714, 2.277, 88.207, 16.352, -0.228, 40.77],
  ],
  ZT230: [
    [-72.077, 18.579, 147.393, -26.996, 1.519, 0.329, 11.7],
    [63.5, 19.264, 141.121, 24.942, 2.261, 0.487, 12.47],
    [112.13, 82.703, 149.599, 37.188, 20.623, -2.583, 11.58],
    [112.13, 82.703, 149.599, 37.188, 20.623, -2.583, 11.58],
  ],
}
const pusta = (d: Drukarka) => {
  d.kalka.visible = false
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.rolka.visible = false
}
const gotowa = (d: Drukarka) => {
  d.dioda('status', '#2ECF5B', 1)
  d.dioda('network', '#2ECF5B', 1)
  d.pokaz({ e: 'home', stan: 'idle' })
}
const pelna = (d: Drukarka) => {
  d.barwiaca({})
  d.etykiety({ posuw: 0, wystaje: 0.4 })
}
const V = (w: 'ZT220' | 'ZT230'): W[] => {
  const zgas = (d: Drukarka) => {
    pusta(d)
    d.dioda('status', '#000', 0)
    d.lcd(null)
  }
  // na zdjęciach producenta w środku jest taśma barwiąca, a etykiet nie ma
  const zTasma = (d: Drukarka) => {
    zgas(d)
    d.kalka.visible = true
    d.barwiaca({})
  }
  return [
    [fot(KAM[w][0]), zTasma, [-26, 44, 40]],
    [fot(KAM[w][1]), zTasma],
    [fot(KAM[w][2]), zgas],
    [fot(KAM[w][3]), zgas],
    /* 4 otwarte drzwi */ [kl(38, 14, 128, [3, 20, 0], 26), (d) => { d.otworz(1); pelna(d); gotowa(d) }],
    /* 5 bok otwarty */ [kl(90, 8, 140, [0, 18, -1], 22), (d) => { d.otworz(1); pelna(d) }],
    /* 6 głowica otwarta */ [kl(48, 16, 72, [3, 14, 7], 28), (d) => { d.otworz(1); d.glowica.rotation.x = -0.5; d.dzwignia.rotation.x = 1.35; pelna(d) }],
    /* 7 panel */ [kl(0, 2, w === 'ZT230' ? 60 : 32, [-7.9, w === 'ZT230' ? 19.2 : 22.7, 21], 22), gotowa, [10, 44, 44]],
    /* 8 wylot */ [kl(22, 8, 46, [3.4, 12.5, 19], 28), (d) => { pelna(d); gotowa(d) }],
    /* 9 tył od strony złączy */ [kl(200, 14, 110, [0, 14.5, 0], 22), undefined, [-26, 44, -36]],
    /* 10 tył od strony drzwi */ [kl(152, 14, 110, [0, 14.5, 0], 22), undefined, [26, 44, -36]],
    /* 11 lewy bok */ [kl(-90, 4, 140, [0, 14.5, 0], 20), gotowa, [-40, 44, 20]],
    /* 12 prawy bok */ [kl(90, 4, 140, [0, 14.5, 0], 20), pelna, [40, 44, 20]],
    /* 13 z góry */ [kl(0, 78, 130, [0, 14, 0], 22), gotowa],
    /* 14 części */ [kl(34, 16, 300, [4, 14, 2], 22), (d) => { d.rozloz(() => 1); pelna(d); gotowa(d) }],
    /* 15 kolumna z bliska */ [kl(-34, 8, 60, [-8.5, 15, 20], 26), gotowa, [-26, 44, 40]],
  ]
}
const widok =
  (wersja: 'ZT220' | 'ZT230'): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja as Wersja)
    if (!p) return null
    const [k, fn, sw] = V(wersja)[f]
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={0} probki={probki} skala={skala} poza={(d) => {
          fn?.(d)
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({ klucz: sw ?? [26, 44, 30], kluczSila: 1.9 }) }
        }} />
      </AbsoluteFill>
    )
  }
const A = widok('ZT220')
const B = widok('ZT230')
registerRoot(() => (
  <>
    <Composition id="Widok-ZT220" component={A} durationInFrames={16} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
    <Composition id="Widok-ZT230" component={B} durationInFrames={16} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
  </>
))
