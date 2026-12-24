import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Obudowy ZD220/ZD230 z rysunków wymiarowych Zebry (ZD200 Series User Guide, rozdział „Dimensions”): wersja „d” (termiczna,
// 177,7 × 150,7 × 219,8 mm) i „t” (z taśmą barwiącą, 202,1 × 190,9 × 266,6 mm). Dane w milimetrach rysunku: zr = odległość od czoła
// w widoku z boku, y = wysokość nad blatem, x = połowa szerokości. Model jest w centymetrach: x w prawo, y w górę, z do przodu.
// Każdy przekrój to: obrys zewnętrzny o (na środku), wewnętrzna krawędź i (tam zaczyna się ściana boczna), pół szerokości czoła xo.

export type P2 = [number, number]
export type V3 = [number, number, number]
export type Wezel = { o: P2; i: P2; xo: number }

/** krzywa Catmulla-Roma przez węzły (wszystkie wartości razem), krok w mm wzdłuż obrysu zewnętrznego */
const przez = (w: Wezel[], krok: number): Wezel[] => {
  const v = w.map((q) => [...q.o, ...q.i, q.xo])
  const t = [0]
  for (let k = 1; k < v.length; k++) t.push(t[k - 1] + Math.sqrt(Math.max(0.5, Math.hypot(v[k][0] - v[k - 1][0], v[k][1] - v[k - 1][1]) + 0.3 * Math.hypot(v[k][2] - v[k - 1][2], v[k][3] - v[k - 1][3]))))
  const wynik: Wezel[] = []
  const pkt = (k: number, u: number) => {
    const a = v[Math.max(0, k - 1)]
    const b = v[k]
    const c = v[k + 1]
    const d = v[Math.min(v.length - 1, k + 2)]
    const h = t[k + 1] - t[k]
    const h0 = k > 0 ? t[k] - t[k - 1] : h
    const h1 = k + 2 < v.length ? t[k + 2] - t[k + 1] : h
    const s = u * u
    const q = s * u
    return b.map((_, j) => {
      const m0 = k > 0 ? ((c[j] - b[j]) / h - (c[j] - a[j]) / (h + h0) + (b[j] - a[j]) / h0) * h : c[j] - b[j]
      const m1 = k + 2 < v.length ? ((d[j] - c[j]) / h1 - (d[j] - b[j]) / (h + h1) + (c[j] - b[j]) / h) * h : c[j] - b[j]
      return (2 * q - 3 * s + 1) * b[j] + (q - 2 * s + u) * m0 + (-2 * q + 3 * s) * c[j] + (q - s) * m1
    })
  }
  const daj = (z: number[]): Wezel => ({ o: [z[0], z[1]], i: [z[2], z[3]], xo: z[4] })
  for (let k = 0; k < v.length - 1; k++) {
    const n = Math.max(1, Math.round(Math.max(Math.hypot(v[k + 1][0] - v[k][0], v[k + 1][1] - v[k][1]), Math.hypot(v[k + 1][2] - v[k][2], v[k + 1][3] - v[k][3])) / krok))
    for (let j = 0; j < n; j++) wynik.push(daj(pkt(k, j / n)))
  }
  wynik.push(w[w.length - 1])
  return wynik
}

/** łamana [y, wartość] → wartość */
const tab = (T: P2[]) => (y: number) => {
  if (y <= T[0][0]) return T[0][1]
  for (let k = 1; k < T.length; k++) if (y <= T[k][0]) return T[k - 1][1] + ((T[k][1] - T[k - 1][1]) * (y - T[k - 1][0])) / (T[k][0] - T[k - 1][0])
  return T[T.length - 1][1]
}

export type Opis = {
  /** środek głębokości (zr) i pozioma linia podziału: y = sz[0] + sz[1]·(zr − sz[2]) */
  zc: number
  sz: V3
  /** oś zawiasu [zr, y], promień kołpaka i beczki, kąt otwarcia w stopniach */
  zaw: { o: P2; r: number; rb: number; kat: number; x: V3 }
  /** czoło klapy: węzły od szwu do początku łuku narożnika, potem łuk: górny koniec czoła i dziób */
  czolo: Wezel[]
  luk: { o: P2; xo: number }
  gora: Wezel[]
  baza: Wezel[]
  /** połowa szerokości ściany bocznej: klapa (też od głębokości) i podstawa */
  bokK: (y: number, zr: number) => number
  bokB: (y: number) => number
  cokol: { zr: P2; y: P2; x: number }
  /** otwór szczeliny wylotowej: pół szerokości i wysokość krawędzi (d: w czole klapy, t: w czole podstawy) */
  szcz: { x: number; y: number }
  /** szczelina na etykiety składane w tylnej ścianie: y od–do */
  tyl: P2
}

const gl = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const szew = (sz: V3) => (zr: number) => sz[0] + sz[1] * (zr - sz[2])

const D_BK = tab([[74, 86.1], [101, 84.2], [115, 82.2], [132, 78.6], [143, 75.4], [152, 73]])
const D_BB = tab([[4, 81.5], [12, 83], [20, 84.1], [28, 84.9], [46, 86.1], [60, 86.4], [75, 86.3]])
const T_BK = tab([[70, 97.1], [104, 96.6], [122.6, 95.9], [147, 94.4], [162, 92.6], [170, 91.7], [179, 89.7], [191, 87]])
const T_BB = tab([[4, 88], [12, 90.9], [20, 92.7], [29, 93.9], [44, 95.5], [58, 96.3], [71, 97.1], [110, 97.2]])

export const OPIS: Record<'d' | 't', Opis> = {
  d: {
    zc: 114.5,
    sz: [74.3, 0.0375, 6.6],
    zaw: { o: [211.4, 81.3], r: 12.65, rb: 11.6, kat: 97, x: [87.6, 66.4, 86] },
    czolo: [
      { o: [6.6, 74.3], i: [22.5, 74.9], xo: 81.5 },
      { o: [6.35, 77.4], i: [22.2, 80], xo: 81.4 },
      { o: [5.6, 88], i: [21.3, 97.5], xo: 81.1 },
    ],
    luk: { o: [4.8, 96.8], xo: 71.9 },
    gora: [
      { o: [18.4, 108.3], i: [21.3, 97.5], xo: 71.9 },
      { o: [19.49, 108.96], i: [22.43, 98.16], xo: 71.93 },
      { o: [26.8, 113.4], i: [30, 102.6], xo: 72.1 },
      { o: [42.6, 122.1], i: [45, 111], xo: 72.4 },
      { o: [65.3, 132.2], i: [66, 121.8], xo: 72 },
      { o: [83.3, 138.4], i: [84, 129], xo: 70.6 },
      { o: [97.5, 142.4], i: [98, 133.4], xo: 68.7 },
      { o: [119.7, 147.2], i: [120, 138.7], xo: 66 },
      { o: [136.5, 149.8], i: [136, 141.4], xo: 64.8 },
      { o: [155.5, 150.7], i: [152, 142.4], xo: 64.4 },
      { o: [169.6, 148.5], i: [166, 140.7], xo: 65.8 },
      { o: [183.7, 142.8], i: [178.5, 135.2], xo: 69 },
      { o: [195.1, 134.9], i: [188.5, 127.2], xo: 72.2 },
      { o: [207.8, 120.2], i: [198, 114], xo: 76.6 },
      { o: [213.8, 107.9], i: [203, 102.5], xo: 79.6 },
      { o: [217.3, 92.9], i: [206, 92.5], xo: 81.4 },
    ],
    baza: [
      { o: [6.7, 73.0], i: [22.5, 73.6], xo: 81.5 },
      { o: [7.8, 58], i: [23.6, 60], xo: 81.5 },
      { o: [9, 41], i: [24.9, 44], xo: 81.3 },
      { o: [10.1, 26], i: [26, 30], xo: 80.9 },
      { o: [11.2, 20.6], i: [26.6, 26.2], xo: 80.9 },
      { o: [13.2, 16.3], i: [27.8, 23.6], xo: 80.9 },
      { o: [15.6, 13], i: [29.2, 21.8], xo: 80.9 },
      { o: [18.9, 9.7], i: [31, 20.6], xo: 80.9 },
      { o: [23.4, 7.1], i: [32.6, 20], xo: 80.9 },
      { o: [28.5, 5.3], i: [34, 19.8], xo: 80.9 },
      { o: [34, 4.6], i: [37, 19.8], xo: 80.9 },
      { o: [90, 4.5], i: [90, 19.8], xo: 80.9 },
      { o: [140, 4.5], i: [140, 19.8], xo: 80.9 },
      { o: [189, 4.6], i: [187, 19.8], xo: 80.9 },
      { o: [195, 5.2], i: [190, 19.8], xo: 80.9 },
      { o: [200.4, 7], i: [192.4, 20.1], xo: 80.9 },
      { o: [205, 9.8], i: [194.6, 21], xo: 80.9 },
      { o: [208.6, 13.4], i: [196.6, 22.7], xo: 80.9 },
      { o: [211.2, 17.8], i: [198, 25], xo: 80.9 },
      { o: [213, 23], i: [198.8, 27.8], xo: 80.9 },
      { o: [214.4, 32], i: [199.6, 34], xo: 81 },
      { o: [216.3, 52], i: [201.6, 53], xo: 81.2 },
      { o: [216.95, 58], i: [202.2, 58.8], xo: 81.3 },
      { o: [218.2, 69.9], i: [203.4, 70.5], xo: 81.4 },
    ],
    bokK: (y) => D_BK(y),
    bokB: (y) => D_BB(y),
    cokol: { zr: [19, 214], y: [1.3, 33], x: 77.8 },
    szcz: { x: 56.3, y: 77.4 },
    tyl: [58, 69.9],
  },
  t: {
    zc: 133,
    sz: [73.9, 0.1512, 19.5],
    zaw: { o: [253, 110], r: 13.3, rb: 12, kat: 107, x: [98.6, 62, 97] },
    czolo: [
      { o: [19.4, 73.9], i: [34.2, 76.1], xo: 91.4 },
      { o: [18.39, 77.14], i: [33.91, 78.91], xo: 91.33 },
      { o: [18, 78.4], i: [33.8, 80], xo: 91.3 },
      { o: [17.43, 79.57], i: [33.71, 81.1], xo: 91.02 },
      { o: [5.87, 103.33], i: [31.89, 103.4], xo: 85.28 },
      { o: [5.3, 104.5], i: [31.8, 104.5], xo: 85 },
      { o: [5.19, 105.81], i: [31.71, 105.94], xo: 84.89 },
      { o: [0.95, 157], i: [28, 162], xo: 80.4 },
    ],
    luk: { o: [0.2, 169.8], xo: 64 },
    gora: [
      { o: [26, 179.4], i: [28, 162], xo: 71 },
      { o: [61.6, 182.8], i: [62, 167], xo: 73 },
      { o: [100, 186.5], i: [100, 172.6], xo: 75.2 },
      { o: [131.3, 189.6], i: [131, 177], xo: 76.4 },
      { o: [148, 190.8], i: [147, 179.2], xo: 77 },
      { o: [163.4, 190.9], i: [161, 179.4], xo: 77.6 },
      { o: [183.5, 188], i: [179, 175.6], xo: 79 },
      { o: [197, 183.9], i: [191, 171], xo: 80.4 },
      { o: [209.6, 178.3], i: [202, 165.2], xo: 82 },
      { o: [229.7, 165], i: [219, 152.8], xo: 85.4 },
      { o: [248, 146.2], i: [233.6, 137.6], xo: 89.4 },
      { o: [256, 134.4], i: [240, 127.8], xo: 91.4 },
      { o: [262, 122.4], i: [244.4, 119.6], xo: 92.6 },
    ],
    baza: [
      { o: [19.5, 72.6], i: [34.2, 74.8], xo: 91.4 },
      { o: [20.14, 63], i: [35.1, 66], xo: 90.8 },
      { o: [20.6, 55], i: [35.6, 58], xo: 90.4 },
      { o: [21.4, 38], i: [37, 42], xo: 89.4 },
      { o: [22.8, 30.5], i: [38.6, 35], xo: 88.6 },
      { o: [25.5, 24.4], i: [41.4, 29.6], xo: 87.8 },
      { o: [29.6, 18.4], i: [45.4, 25], xo: 87 },
      { o: [36, 12.2], i: [50.4, 21.9], xo: 86.2 },
      { o: [44, 7.4], i: [55.4, 20.4], xo: 85.8 },
      { o: [52, 4.9], i: [59.6, 20.1], xo: 85.5 },
      { o: [60, 4], i: [64, 20.1], xo: 85.5 },
      { o: [120, 3.9], i: [120, 20.1], xo: 85.5 },
      { o: [170, 3.9], i: [170, 20.1], xo: 85.5 },
      { o: [218, 4], i: [214, 20.1], xo: 85.5 },
      { o: [227, 5], i: [219, 20.3], xo: 85.6 },
      { o: [235, 7.9], i: [225, 21.6], xo: 86 },
      { o: [243, 13], i: [231, 24.6], xo: 86.6 },
      { o: [249.6, 20], i: [236, 29], xo: 87.4 },
      { o: [254.6, 29], i: [239.8, 34.6], xo: 88.2 },
      { o: [257.6, 39.4], i: [241.8, 41], xo: 89 },
      { o: [261.5, 69], i: [245.1, 69], xo: 90.6 },
      { o: [263.1, 81.2], i: [246.4, 81], xo: 91.2 },
      { o: [265.4, 97.6], i: [248.4, 97], xo: 92 },
    ],
    bokK: (y, zr) => T_BK(y) - 3.2 * gl(74, 162, y) * (1 - gl(28, 120, zr)),
    bokB: (y) => T_BB(y),
    cokol: { zr: [32, 262], y: [1.6, 40], x: 76.6 },
    szcz: { x: 58.3, y: 63 },
    tyl: [69, 81.2],
  },
}

/** zbiera trójkąty w grupach materiałów; na końcu wspólne normalne, więc załamania dostają miękki brzeg */
export class Zbior {
  p: number[] = []
  uv: number[] = []
  grupy: { od: number; ile: number; m: number }[] = []
  private m = 0
  mat(m: number) {
    this.m = m
    return this
  }
  tr(a: V3, b: V3, c: V3, ua: P2 = [0, 0], ub: P2 = [0, 0], uc: P2 = [0, 0]) {
    const pole = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).length()
    if (pole < 1e-9) return
    const g = this.grupy[this.grupy.length - 1]
    if (g && g.m === this.m) g.ile += 3
    else this.grupy.push({ od: this.p.length / 3, ile: 3, m: this.m })
    this.p.push(...a, ...b, ...c)
    this.uv.push(...ua, ...ub, ...uc)
  }
  /** płat z siatki punktów w[i][j]; odwr = druga strona na wierzchu */
  plat(w: V3[][], odwr = false, uv?: P2[][], pomin?: (i: number, j: number) => boolean) {
    for (let i = 0; i + 1 < w.length; i++)
      for (let j = 0; j + 1 < w[i].length; j++) {
        if (pomin?.(i, j)) continue
        const [a, b, c, d] = [w[i][j], w[i + 1][j], w[i + 1][j + 1], w[i][j + 1]]
        const u = uv ? [uv[i][j], uv[i + 1][j], uv[i + 1][j + 1], uv[i][j + 1]] : ([[0, 0], [0, 0], [0, 0], [0, 0]] as P2[])
        if (odwr) {
          this.tr(a, c, b, u[0], u[2], u[1])
          this.tr(a, d, c, u[0], u[3], u[2])
        } else {
          this.tr(a, b, c, u[0], u[1], u[2])
          this.tr(a, c, d, u[0], u[2], u[3])
        }
      }
  }
  /** s = punkt w środku bryły: trójkąty ustawione wierzchem na zewnątrz */
  geometria(kat = 1.75, s?: V3) {
    if (s)
      for (let k = 0; k < this.p.length; k += 9) {
        const q = this.p
        const [a, b, c] = [0, 3, 6].map((d) => new THREE.Vector3(q[k + d] - s[0], q[k + d + 1] - s[1], q[k + d + 2] - s[2]))
        if (b.clone().sub(a).cross(c.clone().sub(a)).dot(a.add(b).add(c)) < 0) {
          for (let j = 0; j < 3; j++) [q[k + 3 + j], q[k + 6 + j]] = [q[k + 6 + j], q[k + 3 + j]]
          const e = (k / 9) * 6
          for (let j = 0; j < 2; j++) [this.uv[e + 2 + j], this.uv[e + 4 + j]] = [this.uv[e + 4 + j], this.uv[e + 2 + j]]
        }
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const w = kat > 0 ? toCreasedNormals(g, kat) : (g.computeVertexNormals(), g)
    // płaty bez własnego układu dostają rzut w centymetrach wzdłuż dominującej osi (drobna faktura tworzywa)
    const P = w.attributes.position
    const U = w.attributes.uv
    for (let k = 0; k < P.count; k += 3) {
      if (U.getX(k) || U.getY(k) || U.getX(k + 1) || U.getY(k + 1) || U.getX(k + 2) || U.getY(k + 2)) continue
      const n = new THREE.Vector3().subVectors(new THREE.Vector3().fromBufferAttribute(P, k + 1), new THREE.Vector3().fromBufferAttribute(P, k)).cross(new THREE.Vector3().subVectors(new THREE.Vector3().fromBufferAttribute(P, k + 2), new THREE.Vector3().fromBufferAttribute(P, k)))
      const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]
      for (let j = 0; j < 3; j++) U.setXY(k + j, ax > ay && ax > az ? P.getZ(k + j) : P.getX(k + j), ay > ax && ay > az ? P.getZ(k + j) : P.getY(k + j))
    }
    w.clearGroups()
    for (const q of this.grupy) w.addGroup(q.od, q.ile, q.m)
    return w
  }
}

const M = 14 // podział pasa między czołem a bokiem
const BRZEG = [0, 0.05, 0.12, 0.24, 0.4, 0.6, 0.8, 0.92, 1]

export type Bryla = ReturnType<typeof bryla>
/** płaty klapy i podstawy dla wersji d albo t */
export const bryla = (w: 'd' | 't') => {
  const O = OPIS[w]
  const Z = (zr: number) => (O.zc - zr) / 10
  const S = szew(O.sz)
  /** pas od czoła (t = 0) do boku (t = 1): łuk na górze, prawie płaska ścinka z przodu i u dołu */
  const pas = (q: Wezel, t: number, luk: number, xi: number): V3 => {
    const a = (t * Math.PI) / 2
    const h1 = luk * (1 - Math.cos(a)) + (1 - luk) * t
    const h2 = luk * Math.sin(a) + (1 - luk) * t
    return [(q.xo + (xi - q.xo) * h2) / 10, (q.o[1] + (q.i[1] - q.o[1]) * h1) / 10, Z(q.o[0] + (q.i[0] - q.o[0]) * h1)]
  }
  const T = Array.from({ length: M + 1 }, (_, k) => k / M)
  const lustro = (p: V3): V3 => [-p[0], p[1], p[2]]
  /** wiersze czoła: od lewego do prawego brzegu, gęściej przy krawędziach */
  const kol = (xo: number) => {
    const b = [0.6, 1.6, 4].map((d) => xo - d)
    const s = O.szcz.x
    return [-xo, ...b.map((x) => -x), -s, 0, s, ...[...b].reverse(), xo].map((x) => x / 10)
  }
  const NK = 11 // liczba kolumn
  const JS = 4 // kolumny 4 i 5 leżą w świetle szczeliny
  /** ściana boczna: pierścienie od obrysu do środka, x z tabeli szerokości */
  const bok = (Q: Zbior, obrys: P2[], x: (y: number, zr: number) => number) => {
    const c: P2 = [obrys.reduce((a, p) => a + p[0], 0) / obrys.length, obrys.reduce((a, p) => a + p[1], 0) / obrys.length]
    const F = [1, 0.988, 0.96, 0.9, 0.8, 0.66, 0.5, 0.34, 0.17, 0]
    const w3 = F.map((f) =>
      [...obrys, obrys[0]].map((p): V3 => {
        const zr = c[0] + (p[0] - c[0]) * f
        const y = c[1] + (p[1] - c[1]) * f
        return [x(y, zr) / 10, y / 10, Z(zr)]
      })
    )
    Q.plat(w3, true)
    Q.plat(w3.map((r) => r.map(lustro)))
  }
  const dlug = (R: Wezel[]) => {
    let s = 0
    return R.map((q, k) => (k ? (s += Math.hypot(q.o[0] - R[k - 1].o[0], q.o[1] - R[k - 1].o[1]) / 10) : 0))
  }

  // ── klapa
  const K = new Zbior()
  const cz = przez(O.czolo, 1.6)
  const kc = cz[cz.length - 1]
  const g0 = O.gora[0]
  const xi0 = O.bokK(g0.i[1], g0.i[0])
  // narożnik czoła: łuk brzegu czoła razem z łukiem krawędzi dzioba (te same punkty ma pierwszy przekrój góry)
  const luk = T.map((t) => {
    const a = (t * Math.PI) / 2
    const o: P2 = [kc.o[0] + (O.luk.o[0] - kc.o[0]) * Math.sin(a), kc.o[1] + (O.luk.o[1] - kc.o[1]) * Math.sin(a)]
    return { o, xo: kc.xo + (O.luk.xo - kc.xo) * (1 - Math.cos(a)), b: pas(g0, 1 - t, 1, xi0) }
  })
  const wzor = (R: { o: P2; xo: number }[]) => R.map((q) => kol(q.xo).map((x): V3 => [x, q.o[1] / 10, Z(q.o[0])]))
  const RC = [...cz, ...luk.slice(1)]
  // nakładka czoła (materiał 1) kończy się 1,6 mm od krawędzi, dalej jest już obudowa
  const nakl = (i: number, j: number) => j > 1 && j < NK - 3 && RC[i + 1].o[1] < O.luk.o[1] - 1.2
  const dziura = (i: number, j: number) => w === 'd' && (j === JS || j === JS + 1) && RC[i + 1].o[1] <= O.szcz.y + 0.01
  K.mat(1).plat(wzor(RC), false, undefined, (i, j) => !nakl(i, j) || dziura(i, j))
  K.mat(0).plat(wzor(RC), false, undefined, nakl)
  const pasC: V3[][] = [
    ...cz.map((q) => BRZEG.map((t) => pas(q, t, 0.3, O.bokK(q.i[1], q.i[0])))),
    ...luk.slice(1).map((q) => BRZEG.map((t): V3 => {
      const a: V3 = [q.xo / 10, q.o[1] / 10, Z(q.o[0])]
      return [a[0] + (q.b[0] - a[0]) * t, a[1] + (q.b[1] - a[1]) * t, a[2] + (q.b[2] - a[2]) * t]
    })),
  ]
  K.mat(0).plat(pasC)
  K.plat(pasC.map((r) => r.map(lustro)), true)
  // dziób: skos od czoła do góry
  const konc = luk[M]
  const dz = [0, 0.06, 0.16, 0.5, 0.84, 0.94, 1].map((t) => {
    const xo = konc.xo + (g0.xo - konc.xo) * t
    return kol(xo).map((x): V3 => [x, (konc.o[1] + (g0.o[1] - konc.o[1]) * t) / 10, Z(konc.o[0] + (g0.o[0] - konc.o[0]) * t)])
  })
  K.plat(dz)
  const go = przez(O.gora, 2)
  const sg = dlug(go)
  K.mat(2).plat(go.map((q) => kol(q.xo).map((x): V3 => [x, q.o[1] / 10, Z(q.o[0])])), false, go.map((q, k) => kol(q.xo).map((x): P2 => [x, sg[k]])))
  const pasG = go.map((q) => T.map((t) => pas(q, t, 1, O.bokK(q.i[1], q.i[0]))))
  K.mat(0).plat(pasG)
  K.plat(pasG.map((r) => r.map(lustro)), true)
  // bok klapy: krawędź dzioba (od szwu w górę), wewnętrzny łuk, zawias, szew
  const kon = go[go.length - 1]
  const szwK: P2[] = Array.from({ length: 26 }, (_, k) => {
    const zr = kon.i[0] + (cz[0].i[0] - kon.i[0]) * (k / 26)
    return [zr, S(zr)] as P2
  })
  bok(K, [...cz.map((q) => q.i), ...go.slice(1).map((q) => q.i), ...szwK], O.bokK)

  // ── podstawa
  const B = new Zbior()
  const ba = przez(O.baza, 2)
  B.mat(0).plat(wzor(ba), true, undefined, (i, j) => (j === JS || j === JS + 1) && ((w === 't' && ba[i + 1].o[1] >= O.szcz.y - 0.01 && ba[i].o[0] < 60) || (ba[i].o[0] > 200 && ba[i].o[1] >= O.tyl[0] - 0.01 && ba[i + 1].o[1] <= O.tyl[1] + 0.01)))
  const pasB = ba.map((q) => BRZEG.map((t) => pas(q, t, 0.35, O.bokB(q.i[1]))))
  B.plat(pasB, true)
  B.plat(pasB.map((r) => r.map(lustro)))
  const kb = ba[ba.length - 1]
  const szwB: P2[] = Array.from({ length: 26 }, (_, k) => {
    const zr = kb.i[0] + (ba[0].i[0] - kb.i[0]) * (k / 26)
    return [zr, S(zr) - 1.4] as P2
  })
  bok(B, [...ba.map((q) => q.i), ...szwB], (y) => O.bokB(y))
  return { O, Z, S, K, B, go, sg, ba, cz, pasC, pasB, luk }
}

/** punkt górnej powierzchni klapy (środek x), normalna i długość od dzioba: do panelu, nadruków i rowków */
export const poGorze = (b: Bryla) => {
  const { go, sg, Z } = b
  const n = go.length
  const wg = (k: number, u: number): { p: [number, number]; n: [number, number] } => {
    const a = go[k].o
    const c = go[k + 1].o
    const z = Z(a[0] + (c[0] - a[0]) * u)
    const y = (a[1] + (c[1] - a[1]) * u) / 10
    const nr = (i: number): P2 => {
      const q = go[Math.max(0, i - 1)].o
      const r = go[Math.min(n - 1, i + 1)].o
      const d = Math.hypot(r[0] - q[0], r[1] - q[1])
      return [(r[1] - q[1]) / d, (r[0] - q[0]) / d] // [z, y]
    }
    const n0 = nr(k)
    const n1 = nr(k + 1)
    const m: P2 = [n0[0] + (n1[0] - n0[0]) * u, n0[1] + (n1[1] - n0[1]) * u]
    const l = Math.hypot(...m)
    return { p: [z, y], n: [m[0] / l, m[1] / l] }
  }
  return {
    /** po długości obrysu (cm od dzioba) */
    s: (s: number) => {
      let k = 0
      while (k < n - 2 && sg[k + 1] < s) k++
      return wg(k, (s - sg[k]) / (sg[k + 1] - sg[k]))
    },
    /** po odległości od czoła na rysunku (mm) → długość obrysu */
    sZr: (zr: number) => {
      let k = 0
      while (k < n - 2 && go[k + 1].o[0] < zr) k++
      return sg[k] + ((sg[k + 1] - sg[k]) * (zr - go[k].o[0])) / (go[k + 1].o[0] - go[k].o[0])
    },
    koniec: sg[n - 1],
  }
}
