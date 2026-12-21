import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { lot, jasno, ciemno, type Kl } from '../zt231/Film'
import type { Drukarka } from './model'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne modelu: klatka = numer widoku.
type W = [Kl, ((d: Drukarka) => void)?, 1?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
const otw = (d: Drukarka) => {
  d.otworz(1)
  d.podnies(1, 1)
}
const czuj = (d: Drukarka) => {
  otw(d)
  d.glowica.visible = d.belka.visible = d.kalka.visible = d.trzpienie.visible = false
  d.swiatlo(1, 0)
}
const V: W[] = [
  [kl(-32, 18, 100, [0, 15.5, 0])],
  [kl(34, 22, 100, [0, 15.5, 0])],
  [kl(2, 22, 100, [0, 15.5, 0])],
  [kl(90, 3, 110, [0, 16, -2]), (d) => (d.czesci.drzwi.visible = false)],
  [kl(52, 16, 125, [0, 22, 0]), otw],
  [kl(58, 14, 52, [3, 17, 8]), (d) => { otw(d); d.wysunTasme(80) }],
  [kl(50, 30, 16, [3.5, 14.2, 9.3], 34), czuj],
  [kl(125, -8, 26, [3.2, 12.5, 7.5], 34), czuj],
  [kl(0, 8, 24, [-8.6, 20, 23], 34)],
  [kl(170, 18, 110, [0, 16, 0])],
]
const Widok: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const p = useZasoby()
  if (!p) return null
  const [k, fn, c] = V[f]
  return (
    <AbsoluteFill>
      <Plotno plan={p} t={0} probki={probki} skala={skala} poza={(d) => {
        d.pokaz({ e: 'home', stan: 'out' })
        d.dioda('status', '#FF2A1F', 1)
        fn?.(d)
        return { kadr: lot(0, [k], { dryf: 0 }), ust: (c ? ciemno : jasno)({}) }
      }} />
    </AbsoluteFill>
  )
}
registerRoot(() => <Composition id="Widok" component={Widok} durationInFrames={V.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />)
