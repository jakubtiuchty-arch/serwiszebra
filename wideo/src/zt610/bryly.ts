import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Bryły obudowy ZT610/ZT620: profil boczny [z, y] przeciągnięty w poprzek (x) z osobnym zaokrągleniem lewego i prawego brzegu.
// Front ZT610 ma ostre załamania na całej szerokości, dlatego obudowa powstaje z profilu, a nie z płata z(y) jak w ZT510.

type P2 = [number, number]

/** normalne profilu (skierowane na zewnątrz przy obiegu z góry z tyłu → przodem w dół); zamk = profil zamknięty */
const normalne = (P: P2[], zamk: boolean): P2[] =>
  P.map((p, i) => {
    const n = P.length
    const a = zamk ? P[(i - 1 + n) % n] : P[Math.max(0, i - 1)]
    const b = zamk ? P[(i + 1) % n] : P[Math.min(n - 1, i + 1)]
    const e = (q: P2, r: P2): P2 | null => {
      const d = Math.hypot(r[0] - q[0], r[1] - q[1])
      return d > 1e-6 ? [-(r[1] - q[1]) / d, (r[0] - q[0]) / d] : null
    }
    const u = e(a, p)
    const v = e(p, b)
    const s: P2 = u && v ? [u[0] + v[0], u[1] + v[1]] : (u ?? v ?? [1, 0])
    const l = Math.hypot(s[0], s[1]) || 1
    const m: P2 = [s[0] / l, s[1] / l]
    const c = u ? u[0] * m[0] + u[1] * m[1] : 1
    const k = 1 / Math.max(0.5, c) // ścięcie na załamaniu, żeby odsunięty brzeg biegł równolegle
    return [m[0] * k, m[1] * k]
  })

/** punkty na okręgu brzegu: t = odległość od krawędzi, d = cofnięcie w głąb */
const brzeg = (r: number, n = 6) => Array.from({ length: n + 1 }, (_, i) => ({ t: r * (1 - Math.cos((i / n) * (Math.PI / 2))), d: r * (1 - Math.sin((i / n) * (Math.PI / 2))) }))

const siatkaKr = (pkt: (i: number, j: number) => [number, number, number], ni: number, nj: number, zamk = false) => {
  const p: number[] = []
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) p.push(...pkt(i, j))
  const I: number[] = []
  const N = zamk ? ni : ni - 1
  for (let i = 0; i < N; i++)
    for (let j = 0; j < nj - 1; j++) {
      const a = i * nj + j
      const b = ((i + 1) % ni) * nj + j
      I.push(a, b, a + 1, a + 1, b, b + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(I)
  g.computeVertexNormals()
  return g
}

/** ściana czołowa: wielokąt [z, y] na płaszczyźnie x, z otworami; zn = strona, w którą patrzy */
const sciana = (P: P2[], x: number, zn: 1 | -1, dziury: P2[][] = []) => {
  const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(-z, y)))
  for (const d of dziury) s.holes.push(new THREE.Path(d.map(([z, y]) => new THREE.Vector2(-z, y))))
  const g = new THREE.ShapeGeometry(s)
  g.rotateY(Math.PI / 2)
  g.translate(x, 0, 0)
  g.deleteAttribute('uv')
  const p = g.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setXYZ(i, zn, 0, 0)
  if (zn < 0) {
    const I = g.index!
    for (let i = 0; i < I.count; i += 3) {
      const a = I.getX(i + 1)
      I.setX(i + 1, I.getX(i + 2))
      I.setX(i + 2, a)
    }
  }
  return g
}

/** zamknięta bryła o profilu P (obieg: tył góra → przód góra → przodem w dół → tył) między x0 i x1; rl, rr = zaokrąglenie brzegów */
export const bryla = (P: P2[], x0: number, x1: number, rl = 0.06, rr = 0.06, dziuryP: P2[][] = [], dziuryL: P2[][] = []) => {
  const N = normalne(P, true)
  const L = brzeg(rl)
  const R = brzeg(rr)
  const kol = [...L.map((q) => ({ x: x0 + q.t, d: q.d })), ...R.map((q) => ({ x: x1 - q.t, d: q.d })).reverse()]
  const bok = siatkaKr((i, j) => [kol[j].x, P[i][1] - N[i][1] * kol[j].d, P[i][0] - N[i][0] * kol[j].d], P.length, kol.length, true)
  const wsun = (d: number): P2[] => P.map((p, i) => [p[0] - N[i][0] * d, p[1] - N[i][1] * d])
  return mergeGeometries([bok, sciana(wsun(rr), x1, 1, dziuryP), sciana(wsun(rl), x0, -1, dziuryL)])!
}

export type Kieszen = { x: [number, number]; y: [number, number]; r: [number, number]; gl: number; faza: number }
/** odległość ze znakiem od prostokąta o zaokrąglonych rogach (r = [góra, dół]); ujemna w środku */
export const odlRamki = (k: Pick<Kieszen, 'x' | 'y' | 'r'>, x: number, y: number) => {
  const cx = (k.x[0] + k.x[1]) / 2
  const cy = (k.y[0] + k.y[1]) / 2
  const r = y > cy ? k.r[0] : k.r[1]
  const a = Math.abs(x - cx) - (k.x[1] - k.x[0]) / 2 + r
  const b = Math.abs(y - cy) - (k.y[1] - k.y[0]) / 2 + r
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r
}

/**
 * Czoło: otwarty profil P (od góry z tyłu przez przód do spodu) między x0 i x1, boki domknięte do płaszczyzny z = zt.
 * kiesz = płytkie zagłębienie w czole (gniazdo panelu) o miękko ściętych brzegach.
 */
export const czoloP = (P: P2[], x0: number, x1: number, zt: number, rl = 0.3, rr = 0.1, kiesz?: Kieszen) => {
  // gęstsze wiersze i kolumny tam, gdzie przechodzi brzeg zagłębienia
  const wiersze: P2[] = []
  P.forEach((p, i) => {
    wiersze.push(p)
    const q = P[i + 1]
    if (!q || !kiesz) return
    const d = Math.hypot(q[0] - p[0], q[1] - p[1])
    const ys: number[] = []
    for (const y of [kiesz.y[0], kiesz.y[1]]) {
      const zn = y === kiesz.y[0] ? 1 : -1
      const rr2 = y === kiesz.y[0] ? kiesz.r[1] : kiesz.r[0]
      for (let k = -6; k <= 26; k++) ys.push(y + zn * (k < 4 ? k * (kiesz.faza / 4) : kiesz.faza + ((k - 4) / 22) * Math.max(rr2, 0.1)))
    }
    for (const t of ys.filter((y) => y < p[1] - 1e-4 && y > q[1] + 1e-4).sort((a, b) => b - a)) if (d > 1e-6) wiersze.push([p[0] + ((q[0] - p[0]) * (p[1] - t)) / (p[1] - q[1]), t])
  })
  const N = normalne(wiersze, false)
  const kol: { x: number; d: number }[] = brzeg(rl).map((q) => ({ x: x0 + q.t, d: q.d }))
  if (kiesz) {
    const xs: number[] = []
    for (const [x, zn] of [[kiesz.x[0], 1], [kiesz.x[1], -1]]) for (let k = -6; k <= 22; k++) xs.push(x + zn * (k < 4 ? k * (kiesz.faza / 4) : kiesz.faza + ((k - 4) / 18) * Math.max(...kiesz.r)))
    for (const x of xs.filter((x) => x > x0 + rl + 1e-4 && x < x1 - rr - 1e-4).sort((a, b) => a - b)) kol.push({ x, d: 0 })
  }
  kol.push(...brzeg(rr).map((q) => ({ x: x1 - q.t, d: q.d })).reverse())
  const gl = (x: number, y: number) => {
    if (!kiesz) return 0
    const t = Math.max(0, Math.min(1, -odlRamki(kiesz, x, y) / kiesz.faza))
    return kiesz.gl * t * t * (3 - 2 * t)
  }
  const n = kol.length
  const M = wiersze.length
  const przod = siatkaKr(
    (i, j) => {
      const { x, d } = kol[j]
      const [z, y] = wiersze[i]
      const c = d + (N[i][0] > 0.5 ? gl(x, y) : 0)
      return [x, y - N[i][1] * c, z - N[i][0] * c]
    },
    M,
    n
  )
  // boki: od zaokrąglonego brzegu prosto do tyłu
  const bok = (j: number, zn: 1 | -1) => {
    const { x, d } = kol[j]
    const g = siatkaKr(
      (i, k) => {
        const [z, y] = wiersze[i]
        const yy = y - N[i][1] * d
        return k ? [x, yy, zt] : [x, yy, Math.max(zt, z - N[i][0] * d)]
      },
      M,
      2
    )
    const q = g.attributes.normal as THREE.BufferAttribute
    for (let i = 0; i < q.count; i++) q.setXYZ(i, zn, 0, 0)
    if (zn < 0) {
      const I = g.index!
      for (let i = 0; i < I.count; i += 3) {
        const a = I.getX(i + 1)
        I.setX(i + 1, I.getX(i + 2))
        I.setX(i + 2, a)
      }
    }
    return g
  }
  return mergeGeometries([przod, bok(0, -1), bok(n - 1, 1)])!
}
