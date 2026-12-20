import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import type { Kadr, V3 } from '../hc100/silnik'
import { ciemno } from './Film'
import { wBok } from './Zestaw'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Podkłady do miniatur YouTube: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje pusta na napis.
const orb = (cel: V3, d: number, az: number, el: number, fov = 24): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const CZ = '#FF2A1F'

export const MIN111: Poza[] = [
  // panel z diodami: świeci STATUS i SUPPLIES
  (d) => (d.dioda('status', CZ, 1), d.dioda('supplies', CZ, 1), { kadr: wBok(orb([-8.4, 24.55, 20.8], 18.5, -12, 5), 0.2), ust: ciemno({ tlo: TLO, cienR: 12, cienCel: [-7, 23, 18], klucz: [-16, 44, 40], kluczSila: 1.7, niebo: 0.8, otoczenie: 0.6 }) }),
]
const rozlozona: Poza = (d) => {
  d.obudowa(false)
  for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
  d.docisk(2, 2)
  d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
  d.wydruk.gestosc({ od: -1e6, l: 0.06, p: 1 })
  return { kadr: orb([2, 14, 17], 34, 14, 18), ust: ciemno({ tlo: TLO, cienR: 14, cienCel: [2, 13, 17], klucz: [12, 40, 34], kluczSila: 1.7, niebo: 0.85, otoczenie: 0.6 }) }
}
export const MIN231: Poza[] = [
  // docisk głowicy: dwa żółte pokrętła i etykieta, która blednie z jednej strony
  (d, t) => ({ ...rozlozona(d, t), kadr: wBok(orb([2.2, 13.9, 18.5], 33, 12, 20), 0.2) }),
]
export const Miniatury: React.FC<{ wersja: 'ZT231' | 'ZT111'; probki: number; skala: number }> = ({ wersja, probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby(wersja)
  const K = wersja === 'ZT111' ? MIN111 : MIN231
  return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}
