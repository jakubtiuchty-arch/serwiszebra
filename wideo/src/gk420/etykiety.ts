import * as GK from './etykiety-gk'
import * as GC from './etykiety-gc'
import type { Bryla, Odm, P2 } from './odm'
import type { Bryla as BK } from './skorupa-gk'
import type { Bryla as BC } from './skorupa-gc'

// Wspólne wejście do dróg etykiet i taśmy barwiącej: GK420 (etykiety-gk.ts) i GC420 (etykiety-gc.ts).
export type Tor = GK.Tor
export { GILZA_E, GILZA_T, naKole, stycznaDo } from './etykiety-gk'
export const ROLKA_R: Record<Odm, number> = { gkd: GK.ROLKA_R.d, gkt: GK.ROLKA_R.t, gcd: GC.ROLKA_R.d, gct: GC.ROLKA_R.t }
export const LIN_T: Record<Odm, P2> = { gkd: GK.LIN_T, gkt: GK.LIN_T, gcd: GC.LIN_T, gct: GC.LIN_T }
const gk = (b: Bryla) => b.odm.startsWith('gk')
export const osRolki = (b: Bryla): P2 => (gk(b) ? GK.osRolki(b as BK, b.typ) : GC.osRolki(b as BC, b.typ))
export const torEtykiet = (b: Bryla, R: number, ug: number): Tor => (gk(b) ? GK.torEtykiet(b as BK, b.typ, R, false, ug) : GC.torEtykiet(b as BC, b.typ, R, false, ug))
export const trzpien = (b: Bryla, i: 'dol' | 'gora'): P2 => (gk(b) ? GK.trzpien(b as BK, i) : GC.trzpien(b as BC, i))
export const torTasmy = (b: Bryla, rz: number, rn: number): Tor => (gk(b) ? GK.torTasmy(b as BK, rz, rn) : GC.torTasmy(b as BC, rz, rn))
