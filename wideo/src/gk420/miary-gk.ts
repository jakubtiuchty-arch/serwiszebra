import type { Miary, Typ, V3 } from './odm'
import { bryla } from './skorupa-gk'
import { PLYTA, ZLACZA } from './tyl-gk'

// Wymiary GK420 dla kamer, kabli i wielkich słów (cm, świat).
const zd = bryla('d').Z
const zt = bryla('t').Z
const zl = (typ: Typ): Miary['ZL'] => {
  const Z = typ === 'd' ? zd : zt
  const p = ([x, y]: readonly number[]): V3 => [x / 10, y / 10, Z(PLYTA[typ](y))]
  const L = ZLACZA[typ]
  return { usb: p(L.usb), lan: p(L.lan), zas: p(L.zas), com: p(L.com), lpt: p(L.com), wlacznik: p(L.wlacznik) }
}
export const MIARY: Record<Typ, Miary> = {
  d: { X: 9.06, YG: 15.5, ZB: 10.9, F: 1, WYL: [0, 7.35, zd(1)], ZATRZ: [9.06, 7.49, zd(43)], tyl: PLYTA.d(17), ZL: zl('d'), otw: 28.7, osad: { x: [-5.7, 5.4], wys: 1.5 } },
  t: { X: 10, YG: 19.04, ZB: 12.9, F: 1.17, WYL: [0, 7.6, zt(1)], ZATRZ: [10, 10.1, zt(43)], tyl: PLYTA.t(18), ZL: zl('t'), otw: 34.8, osad: { x: [-5.8, 5.6], wys: 0.78 }, kam: { tasma: { el: 30, d: 54 } } },
}
