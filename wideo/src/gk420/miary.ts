import { MIARY as GK } from './miary-gk'
import { MIARY as GC } from './miary-gc'
import type { Miary, Odm } from './odm'

export const MIARY: Record<Odm, Miary> = { gkd: GK.d, gkt: GK.t, gcd: GC.d, gct: GC.t }
