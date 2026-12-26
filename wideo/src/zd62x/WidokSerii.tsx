import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { lot, jasno, type Kl } from '../zt231/Film'
import { ZIELONY, type Drukarka, type Uklad, type Wersja } from './model'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne ZD620/ZD621: Foto-<wersja>-<układ> = kwadrat 1200 × 1200 z kamer dopasowanych do zdjęć producenta,
// Widok-<wersja>-<układ> = ujęcia 1920 × 1080. Wejście: npx remotion still src/zd62x/WidokSerii.tsx …
type W = [Kl, ((d: Drukarka) => void)?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
/** kamera dopasowana do zdjęcia: [az, el, odległość, tx, ty, fov, przechył] */
const fot = ([az, el, d, tx, ty, fov, prz]: number[]): Kl => ({ t: 0, az, el, d, cel: [tx, ty, 0], fov, prz: -prz })
const wl = (d: Drukarka) => d.dioda('status', ZIELONY, 1)
const FOTO: Record<'d' | 't', W[]> = {
  d: [
    /* 0 zdjęcie d_2 */ [fot([-21.4495, 22.3695, 210.053, 0.5922, 6.6818, 7.5437, 2.0433])],
    /* 1 zdjęcie d_3 */ [fot([-21.4996, 23.8138, 121.9442, 0.8992, 5.9381, 13.5204, -1.8139])],
  ],
  t: [
    /* 0 zdjęcie t_2 */ [fot([-21.2118, 22.748, 134.0877, 0.4272, 8.2461, 13.9149, -2.064]), wl],
    /* 1 zdjęcie t_1 */ [fot([0.2831, 22.3567, 134.7246, -0.4401, 8.4625, 13.1585, -0.1742]), wl],
    /* 2 bez zatrzasków */ [fot([-21.2118, 22.748, 134.0877, 0.4272, 8.2461, 13.9149, -2.064]), (d) => d.zatrzaski.forEach((q) => { q.visible = false })],
    /* 3 tył */ [fot([147.36, 31.06, 74.84, 1.67, 10.62, 23.31, -1.31]), wl],
  ],
}
const WIDOK: Record<'d' | 't', W[]> = {
  d: [
    /* 0 */ [kl(-30, 20, 58, [0, 6.6, 0]), wl],
    /* 1 */ [kl(32, 24, 58, [0, 6.6, 0]), wl],
    /* 2 otwarta */ [kl(-34, 30, 96, [0, 13.2, -1.5], 25), (d) => { d.otworz(1); wl(d) }],
    /* 3 bok */ [kl(-90, 4, 86, [0, 7.4, 0], 16), wl],
    /* 4 tył */ [kl(152, 18, 58, [0, 6.6, 0]), wl],
    /* 5 panel */ [kl(-8, 58, 30, [0, 13, 5.6]), wl],
    /* 6 głowica */ [kl(-24, 14, 34, [0, 23, -3.4]), (d) => { d.otworz(1); wl(d) }],
    /* 7 pulpit */ [kl(-26, 40, 36, [0, 7.4, 5.4]), (d) => { d.otworz(1); d.prowadnice(4.3) }],
    /* 8 złącza */ [kl(158, 16, 30, [1.6, 2.6, -10]), (d) => { wl(d); d.tyl.diodyLan(2, 2) }],
  ],
  t: [
    [kl(-30, 20, 68, [0, 8.6, 0]), wl],
    [kl(32, 24, 68, [0, 8.6, 0]), wl],
    [kl(-38, 24, 112, [0, 15.4, -2], 24), (d) => { d.otworz(1); wl(d) }],
    [kl(-90, 4, 100, [0, 9.4, 0], 16), wl],
    [kl(152, 18, 68, [0, 8.6, 0]), wl],
    [kl(-8, 58, 33, [0, 18.2, 5.4]), wl],
    [kl(-30, 10, 46, [0, 23.5, -6]), (d) => { d.otworz(1); wl(d) }],
    [kl(-26, 40, 40, [0, 7.4, 6.4]), (d) => { d.otworz(1); d.prowadnice(4.3) }],
    [kl(158, 16, 30, [1.6, 2.6, -13]), (d) => { wl(d); d.tyl.diodyLan(2, 2) }],
  ],
}
const widok =
  (wersja: Wersja, uklad: Uklad, zb: Record<'d' | 't', W[]>, w: number, h: number): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja, uklad)
    if (!p) return null
    const [k, fn] = zb[wersja.endsWith('t') ? 't' : 'd'][f]
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={0} probki={probki} skala={skala} w={w} h={h} poza={(d) => {
          fn?.(d)
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({ cienCel: [0, 8, 0], cienR: 26, klucz: [-14, 48, 4], kluczSila: 2.3, niebo: 0.8, otoczenie: 0.8, ...(zb === FOTO ? { tlo: '#FFFFFF', cien: 0.25 } : {}) }) }
        }} />
      </AbsoluteFill>
    )
  }
const WER: Wersja[] = ['ZD620d', 'ZD620t', 'ZD621d', 'ZD621t']
const L = WER.flatMap((w) => (w.startsWith('ZD620') ? (['standard', 'lcd'] as Uklad[]) : (['standard', 'dotyk'] as Uklad[])).map((u) => ({ w, u, F: widok(w, u, FOTO, 1200, 1200), V: widok(w, u, WIDOK, 1920, 1080) })))
registerRoot(() => (
  <>
    {L.map(({ w, u, F, V }) => (
      <React.Fragment key={w + u}>
        <Composition id={`Foto-${w}-${u}`} component={F} durationInFrames={8} fps={60} width={1200} height={1200} defaultProps={{ probki: 12, skala: 1 }} />
        <Composition id={`Widok-${w}-${u}`} component={V} durationInFrames={24} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
      </React.Fragment>
    ))}
  </>
))
