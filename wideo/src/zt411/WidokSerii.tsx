import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { lot, jasno, type Kl } from '../zt231/Film'
import type { Drukarka, Wersja } from './model'
import { Plotno, useZasoby } from './Zasoby'

// Widoki kontrolne modelu serii (ZT411 i ZT421): klatka = numer widoku. Wejście: npx remotion still src/zt411/WidokSerii.tsx Widok-ZT421 …
type W = [Kl, ((d: Drukarka) => void)?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
const otw = (d: Drukarka) => {
  d.otworz(1)
  d.podnies(1, 1)
}
const V: W[] = [
  [kl(-32, 18, 110, [0, 15.5, 0])],
  [kl(2, 14, 110, [3, 16, 0])],
  [kl(90, 6, 120, [0, 16, -2])],
  [kl(10, 80, 120, [3, 16, 0])],
  [kl(40, 16, 120, [3, 20, 0]), (d) => { otw(d); d.barwiaca({}) }],
  [kl(48, 12, 56, [4, 18, 8]), (d) => { otw(d); d.barwiaca({}); d.etykiety({ posuw: 3, wystaje: 3 }) }],
  [kl(160, 14, 120, [0, 16, -2]), (d) => { d.zasilanie(1); d.lan(1, true); d.usb(1); d.antena(1) }],
  [kl(180, 4, 34, [-8.4, 16.5, -24]), (d) => { d.zasilanie(1); d.lan(1, true); d.usb(0.4) }],
  [kl(20, 40, 30, [5, 20, 16]), (d) => { otw(d); d.podnies(1, 0); d.docisk(3, 1); d.skala(0, 1, 20); d.skala(1, 1, 20) }],
  [kl(14, -24, 26, [4, 18.2, 19.0]), (d) => { d.otworz(1); d.obudowa(false); for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.belka, d.trzpienie, d.napinacz]) g.visible = false; d.tasma.g.visible = d.wydruk.g.visible = false; d.glowica.rotation.x = -0.16; d.brud(4) }],
  [kl(30, 26, 34, [4, 16.5, 19]), (d) => { otw(d); d.etykiety({ posuw: 0, wystaje: -3 }); d.brudnyWalek(3) }],
  [kl(30, 12, 50, [4, 17.5, 20]), (d) => { d.otworz(1); d.gilotynaUstaw({ oslona: 0.4, noz: 0.5 }); d.etykiety({ posuw: 4, wystaje: 2 }) }],
  [kl(40, 30, 34, [4, 19.5, 10]), (d) => { otw(d); d.kabelGlowicy.visible = true; d.kabelGl(0.5) }],
  [kl(0, 8, 26, [-8.6, 22, 24]), (d) => d.pokaz({ e: 'alert', tyt: 'Ribbon Out', l: ['Ribbon is out.', 'Replace the ribbon.'], kol: 'r' })],
  [kl(0, 8, 26, [-8.6, 22, 24]), (d) => d.pokaz({ e: 'logo', p: 0.6, model: d.wersja })],
  [kl(0, 8, 26, [-8.6, 22, 24]), (d) => d.pokaz({ e: 'krok', n: 3 })],
  // dodatki: gniazdko w ścianie, router z kablem sieciowym, monitor
  [kl(205, 16, 190, [-22, 10, -34]), (d) => {
    d.dod.sciana([-34, 14, -62])
    d.dod.zasilanie(1, { poz: [-34, 14, -60.6] }, [[-14, 0.5, -36], [-28, 0.5, -50]])
    d.dod.pokazRouter([-2, 0, -46], 0, 0.8)
    d.dod.lan(1, true, { poz: d.dod.gniazdoRoutera(0), obrY: Math.PI }, [[-7, 0.5, -34]])
  }],
  [kl(-20, 10, 150, [-20, 14, 0]), (d) => { d.dod.pokazMonitor([-44, 0, -4], 0.35, { tyt: 'Ustawienia sterownika', w: [['Prędkość (Speed)', '4 cale/s'], ['Temperatura druku (Darkness)', '+2']], traf: 1 }) }],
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
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({}) }
        }} />
      </AbsoluteFill>
    )
  }
const A = widok('ZT411')
const B = widok('ZT421')
registerRoot(() => (
  <>
    <Composition id="Widok-ZT411" component={A} durationInFrames={V.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
    <Composition id="Widok-ZT421" component={B} durationInFrames={V.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
  </>
))
