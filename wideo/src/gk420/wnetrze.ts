import * as GK from './wnetrze-gk'
import * as GC from './wnetrze-gc'

// Wspólne wejście do wnętrz GK420 (wnetrze-gk.ts) i GC420 (wnetrze-gc.ts). Wymiary w mm rysunku: zr od czoła, y nad blatem, x od osi.
export type Wnetrze = GK.Wnetrze
/** promień wałka w mm rysunku: GK i GC mają różne wałki, więc zawsze RW[odm] */
export const RW = { gkd: GK.RW, gkt: GK.RW, gcd: GC.RW, gct: GC.RW }
export const WN = { gkd: GK.WN.d, gkt: GK.WN.t, gcd: GC.WN.d, gct: GC.WN.t }
export const WOZ = { gkd: GK.WOZ, gkt: GK.WOZ, gcd: GC.WOZ, gct: GC.WOZ }
