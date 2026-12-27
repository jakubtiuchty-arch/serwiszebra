import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { torEtykiet } from './etykiety'
import { lukPokretla } from './gilzaNakladki'
import { bry, type Sprzet } from './Zestaw'

// Filmy o taśmie barwiącej (brak taśmy, marszczenie, rozmazywanie, blady wydruk): kadry pochodzą z serii ZD230t, więc ich punkty są w jej układzie.
// Tu przechodzą na wymiary tej drukarki, której dotyczy film. Trzpienie nazywają się od roli: dol = podający, gora = odbiorczy.
// W GK420t podaje dolny trzpień, a nawija górny; w GC420t odwrotnie (instrukcja GC420t, „Printer Features”, „Loading Transfer Ribbon”).

/** ZD230t: podający, odbiorczy, linia grzejna (klapa otwarta) i linia druku, wylot (klapa zamknięta), [y, z] w cm */
const ZD = { dol: [22.44, -8.71], gora: [28.08, -10.19], glow: [27.52, -2.95], linia: [7.77, 9.85] }

export const rama = (H: Sprzet) => {
  const { dol, gora } = H.TRZP
  const TE = torEtykiet(bry(H.odm), 5, 1)
  const [lz, ly] = TE.p(TE.druk)
  /** miejsce druku: styk głowicy z wałkiem przy zamkniętej klapie */
  const LINIA: V3 = [0, ly, lz]
  const sr = (a: number[][]) => [0, 1].map((i) => a.reduce((s, p) => s + p[i], 0) / a.length)
  const w0 = sr([ZD.dol, ZD.gora, ZD.glow])
  const w1 = sr([dol, gora, H.GLOW].map((p) => [p[1], p[2]]))
  return {
    LINIA,
    /** podający trzpień jest u góry (GC420t) */
    odGory: dol[1] > gora[1],
    /** punkt przy otwartej klapie: okolica rolek taśmy i głowicy */
    W: (x: number, y: number, z: number): V3 => [x, w1[0] + y - w0[0], w1[1] + z - w0[1]],
    /** punkt przy zamkniętej klapie: okolica linii druku i wylotu */
    M: (x: number, y: number, z: number): V3 => [x, ly + y - ZD.linia[0], lz + z - ZD.linia[1]],
    /** odległość kamery z ZD230t */
    D: (d: number) => (d * H.F) / 1.17,
  }
}

/** GC420t: podający trzpień jest w głębi za odbiorczym, więc nowa rolka wchodzi za gilzę od góry. Droga prawego końca rolki [y, z] od osi trzpienia, u = 0..1 */
const ZA = new THREE.CatmullRomCurve3([[3.4, 6.6], [3.5, 3.9], [2.4, 0.9], [0, 0]].map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal')
/** we = nadlot z prawej, na = prawy koniec trafia na trzpień, lew = lewy koniec siada, x = ściśnięta sprężyna; wynik dla pochyl(d, 'dol', …) */
export const zaGilze = (we: number, na: number, lew: number, x: number): { p: V3; y: number; z: number } => {
  const q = ZA.getPoint(na)
  const w = 1 - we
  return { p: [(26 * w - 0.8 * we) * (1 - na) + x, q.y - 2 * w, q.z + 18 * w], y: (0.42 - 0.33 * na) * (1 - lew), z: -0.23 * (1 - lew) }
}
/** strzałka nad pokrętłem nawijania; w GC420t zielone pokrętło jest na zewnątrz lewej ścianki */
export const lukNawijania = (H: Sprzet): V3[] => (H.gk ? lukPokretla(H.TRZP.gora) : lukPokretla(H.TRZP.gora, 2.35, 25, 150).map((p): V3 => [-9.1, p[1], p[2]]))
