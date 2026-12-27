import * as GK from './skorupa-gk'
import * as GC from './skorupa-gc'
import type { Bryla, Gora, Odm, P2, V3 } from './odm'

// Wspólne wejście do brył GK420 (skorupa-gk.ts) i GC420 (skorupa-gc.ts) dla warstwy filmowej.
export type { Bryla, Odm, P2, V3 }
export const OPIS: Record<Odm, { zaw: { o: P2; kat: number } }> = { gkd: GK.OPIS.d, gkt: GK.OPIS.t, gcd: GC.OPIS.d, gct: GC.OPIS.t }
export const bryla = (o: Odm): Bryla => (o.startsWith('gk') ? GK.bryla(o.slice(-1) as 'd' | 't') : GC.bryla(o.slice(-1) as 'd' | 't'))
export const poGorze = (b: Bryla): Gora => (b.odm.startsWith('gk') ? GK.poGorze(b as GK.Bryla) : GC.poGorze(b as GC.Bryla))
