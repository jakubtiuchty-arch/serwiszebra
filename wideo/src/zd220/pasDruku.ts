import * as THREE from 'three'
import { Wstega, rysujTasme } from '../zt610/model'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, SZER, type DrukarkaFilm, type OpcjeEtykiet, type Tor } from './film'
import type { P2 } from './skorupa'

// Własny druk na taśmie etykiet ZD220/ZD230: każda kolejna etykieta może mieć inny wydruk (pusta, przesunięta o podane cm),
// a sam wydruk może być osobną warstwą, którą da się przesuwać i ściskać. Używają tego CoDrugaEtykieta i PrzesunietyWydruk.

/** przesunięcie wydruku (cm) w stronę następnej etykiety: 0 = na swoim miejscu, null = pusta etykieta */
export type Rzad = number | null
const PX = 120
const W = Math.round(SZER * PX)
const H = Math.round(SKOK * PX)

/** sam tusz etykiety „druk” na przezroczystym tle (układ jak w modelu, 200 px na cm) */
let TUSZ_E: HTMLCanvasElement | null = null
const tusz = () => {
  if (TUSZ_E) return TUSZ_E
  const k = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  const c = k.getContext('2d')!
  rysujTasme(c, 'druk', true, SZER)
  const I = c.getImageData(0, 0, k.width, k.height)
  for (let i = 0; i < I.data.length; i += 4) {
    const l = (I.data[i] * 0.3 + I.data[i + 1] * 0.6 + I.data[i + 2] * 0.1) / 255
    I.data[i] = 21
    I.data[i + 1] = 23
    I.data[i + 2] = 26
    I.data[i + 3] = Math.max(0, Math.min(255, (0.62 - l) * 520))
  }
  c.putImageData(I, 0, 0)
  return (TUSZ_E = k)
}
const tlo = (wierzch: boolean) => {
  const k = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  rysujTasme(k.getContext('2d')!, 'puste', wierzch, SZER)
  return k
}
type Pam = Map<string, Wstega>
const PAM = new WeakMap<DrukarkaFilm, Pam>()
const jedna = (d: DrukarkaFilm, klucz: string, zrob: () => Wstega): Wstega => {
  let p = PAM.get(d)
  if (!p) PAM.set(d, (p = new Map()))
  let w = p.get(klucz)
  if (!w) {
    w = zrob()
    d.g.add(w.g)
    const g = w.g
    g.visible = false
    d.poZeruj.push(() => {
      g.visible = false
    })
    p.set(klucz, w)
  }
  return w
}
/** taśma z wydrukiem według rzędów: rząd 0 wychodzi pierwszy, po ostatnim cykl zaczyna się od nowa */
const zRzedami = (d: DrukarkaFilm, R: Rzad[]) =>
  jedna(d, `r|${d.typ}|${R.join(',')}`, () => {
    const q = plotno(W, H * R.length)
    const c = q.getContext('2d')!
    const t = tlo(true)
    const tu = tusz()
    R.forEach((_, i) => c.drawImage(t, 0, i * H, W, H))
    // także rząd przed i za płótnem, żeby przesunięty wydruk przechodził przez łączenie
    for (let i = -1; i <= R.length; i++) {
      const v = R[(i + R.length) % R.length]
      if (v !== null) c.drawImage(tu, 0, (R.length - 1 - i) * H - v * PX, W, H)
    }
    // druk termiczny nie zostawia śladu na podkładzie: w przerwie zostaje goły podkład
    if (d.typ === 'd') {
      c.fillStyle = '#E7D9B4'
      for (let i = 0; i <= R.length; i++) c.fillRect(0, i * H - 0.13 * PX, W, 0.26 * PX)
    }
    const g = tekstura(q, true)
    g.repeat.set(1, 1 / R.length)
    const s = tekstura(tlo(false), true)
    return new Wstega(() => [g, s], 260, 8)
  })
/** jak d.etykiety, ale każda etykieta za linią grzejną ma wydruk z listy R */
export const pasek = (d: DrukarkaFilm, R: Rzad[], o: OpcjeEtykiet) => {
  const { posuw = 0, wystaje = 1.2, tor } = o
  d.etykiety({ ...o, druk: 'puste' })
  d.wydruk.g.visible = false
  const T = d.tor
  zRzedami(d, R).ustaw(T.druk, Math.max(T.druk, wystaje), tor ? (s) => tor(s, T) : T.p, -SZER / 2, posuw, 'puste', SZER)
}

export type Druk = {
  /** numer etykiety licząc od posuwu (0 = pierwsza) */
  n: number
  posuw: number
  wystaje: number
  /** przesunięcie w stronę następnej etykiety (cm) i wysokość wydruku (1 = zwykła, 0,5 = ściśnięty o połowę) */
  przes?: number
  skala?: number
  tor?: (s: number, t: Tor) => P2
}
/** sam wydruk jako osobna warstwa tuż nad etykietą nr n; i = numer warstwy (0…), wołać po d.etykiety z tym samym posuwem */
export const samDruk = (d: DrukarkaFilm, i: number, { n, posuw, wystaje, przes = 0, skala = 1, tor }: Druk) => {
  const w = jedna(d, `w|${i}`, () => {
    const t = tekstura(tusz())
    const w = new Wstega(() => [t, t], 90, 8)
    w.g.children.forEach((c, j) => {
      const s = c as THREE.Mesh
      const m = s.material as THREE.MeshStandardMaterial
      m.alphaTest = 0
      m.transparent = true
      m.depthWrite = false
      m.polygonOffset = true
      m.polygonOffsetFactor = m.polygonOffsetUnits = -2
      s.castShadow = false
      s.renderOrder = 1
      if (j) s.visible = false
    })
    return w
  })
  const T = d.tor
  const p = tor ? (s: number) => tor(s, T) : T.p
  const kon = posuw - SKOK * n - przes
  const s0 = Math.max(0, (T.druk - (kon - SKOK * skala)) / skala)
  const s1 = Math.min(SKOK, (wystaje - (kon - SKOK * skala)) / skala)
  w.ustaw(s0, s1, (v) => {
    const s = kon - SKOK * skala + v * skala
    const [a, b, c] = [p(s), p(s - 0.03), p(s + 0.03)]
    const l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
    return [a[0] - (0.012 * (c[1] - b[1])) / l, a[1] + (0.012 * (c[0] - b[0])) / l]
  }, -SZER / 2, SKOK, 'puste', SZER)
}
