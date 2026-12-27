import type { Miary, Typ, V3 } from './odm'
import { ZTR, bryla } from './skorupa-gc'
import { ZLACZA, zrTylu } from './tyl-gc'
import { BLOK } from './wnetrze-gc'

// Wymiary GC420 dla kamer, kabli i wielkich słów (cm, świat). GC420 nie ma gniazda sieci: „lan” wskazuje to samo miejsce co USB.
const B = { d: bryla('d'), t: bryla('t') }
const zl = (typ: Typ): Miary['ZL'] => {
  const Q = ZLACZA[typ]
  const p = ([x, y]: readonly [number, number]): V3 => [x / 10, y / 10, B[typ].Z(zrTylu(typ, y))]
  return { usb: p(Q.usb), lan: p(Q.usb), zas: p(Q.dc), com: p(Q.com), lpt: p(Q.lpt), wlacznik: p(Q.wl) }
}
const zatrz = (typ: Typ): V3 => { const [zr, y] = ZTR[typ].kl; return [B[typ].bok(y, zr) / 10, y / 10, B[typ].Z(zr)] }
export const MIARY: Record<Typ, Miary> = {
  d: { X: 10, YG: 16.8, ZB: 11, F: 1.08, WYL: [0, 8.74, B.d.Z(1.6)], ZATRZ: zatrz('d'), tyl: zrTylu('d', 16), ZL: zl('d'), otw: 30, osad: { x: [-5.7, 5.4], wys: 1.5 }, kam: { wlacznik: { az: 166, d: 18 } } },
  t: { X: 9.9, YG: 17.3, ZB: 11.9, F: 1.12, WYL: [0, 8.17, B.t.Z(0.5)], ZATRZ: zatrz('t'), tyl: zrTylu('t', 16), ZL: zl('t'), otw: 33, osad: { x: [-5.8, 5.6], wys: 0.78 }, kam: { wlacznik: { az: 166, d: 18 } } },
}
/** blokada pokrywy przy otwartej klapie (tylko GC420t), cm */
export const BLOKADA: V3 = [BLOK[0] / 10, BLOK[2] / 10, B.t.Z(BLOK[1])]
