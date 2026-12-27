import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Obudowy GC420d i GC420t z rysunków wymiarowych Zebry (GC420 User Guide, dodatek „Dimensions”): widok z przodu, z boku i z tyłu.
// Dane w milimetrach rysunku: zr = odległość od czoła w widoku z boku, y = wysokość nad blatem, x = połowa szerokości.
// Model jest w centymetrach: x w prawo, y w górę, z do przodu.
// Ściany: na każdej wysokości y obrys w rzucie z góry = łuk czoła, naroże, wypukły bok, naroże, łuk tyłu.
// Góra klapy: profil środka i krawędź boczna, między nimi łuk w poprzek.

export type P2 = [number, number]
export type V3 = [number, number, number]
type Tab = P2[]

/** gładka krzywa przez punkty (monotoniczna, Fritsch–Carlson), poza zakresem stała pochodna = 0 */
export const krzywa = (T: Tab) => {
  const n = T.length
  const h: number[] = []
  const d: number[] = []
  for (let i = 0; i < n - 1; i++) {
    h.push(T[i + 1][0] - T[i][0])
    d.push((T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]))
  }
  const m = T.map((_, i) => {
    if (i === 0) return d[0]
    if (i === n - 1) return d[n - 2]
    if (d[i - 1] * d[i] <= 0) return 0
    const [a, b] = [2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]]
    return (a + b) / (a / d[i - 1] + b / d[i])
  })
  return (x: number) => {
    if (x <= T[0][0]) return T[0][1] + (x - T[0][0]) * m[0]
    if (x >= T[n - 1][0]) return T[n - 1][1] + (x - T[n - 1][0]) * m[n - 1]
    let i = 0
    while (x > T[i + 1][0]) i++
    const u = (x - T[i][0]) / h[i]
    const [u2, u3] = [u * u, u * u * u]
    return (2 * u3 - 3 * u2 + 1) * T[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (3 * u2 - 2 * u3) * T[i + 1][1] + (u3 - u2) * h[i] * m[i + 1]
  }
}
export const lin = (T: Tab) => (x: number) => {
  if (x <= T[0][0]) return T[0][1]
  for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return T[i - 1][1] + ((T[i][1] - T[i - 1][1]) * (x - T[i - 1][0])) / (T[i][0] - T[i - 1][0])
  return T[T.length - 1][1]
}
const gl = (a: number, c: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (c - a)))
  return t * t * (3 - 2 * t)
}

/** obrys w rzucie na wysokości y: czoło (0,f0) → (xa,fa), naroże → (xb,fb), bok do xm przy zm, → (xc,bc), naroże → (xd,bd), tył → (0,b0) */
type Obrys = Record<'f0' | 'fa' | 'xa' | 'fb' | 'xb' | 'xm' | 'xc' | 'bc' | 'xd' | 'bd' | 'b0', (y: number) => number> & { zm: number }

const T_OB: Obrys = {
  f0: krzywa([[22, 7.4], [35, 4.8], [47.2, 2.9], [62, 1.1], [78, 0.2], [86, 0.3], [94, 0.7], [113.8, 1.7], [134, 2.7]]),
  fa: krzywa([[21.9, 10.6], [36.7, 7.1], [52, 4.6], [66, 3.1], [75, 2.6], [100, 3.8], [126, 5.4], [134, 6]]),
  xa: krzywa([[21.7, 79], [36.7, 81.1], [51.8, 82.8], [66.6, 83.9], [75, 84.2], [90.5, 83.5], [108.7, 82.3], [117.8, 81.3], [127.5, 80.1], [134, 79.2]]),
  xb: krzywa([[21.7, 84.7], [38.9, 87.4], [56, 89.2], [73, 90.1], [90.6, 89.4], [106.5, 88.4], [122, 86.6], [130, 85.2], [160, 79.4]]),
  fb: krzywa([[21.9, 16.2], [39, 12.3], [56, 9.8], [72.7, 8.4], [87.4, 8.8], [105.5, 9.6], [117.5, 10.3], [131, 11.1], [160, 13]]),
  xm: krzywa([[22, 90.2], [27.7, 91.7], [45, 95], [67, 97.7], [86, 98.7], [93, 98.6], [105.7, 97.9], [118.5, 97], [131.3, 95.8], [144, 94.2], [160, 91.6]]),
  xc: krzywa([[22, 84], [47, 89], [69.5, 92.9], [92.4, 95.2], [113, 95], [128, 92.2], [141, 88.2], [157, 82]]),
  bc: krzywa([[22, 227], [47, 228.2], [92, 230.2], [117, 231.6], [142, 230.4], [157, 226]]),
  xd: krzywa([[22, 77.5], [48, 82.6], [71, 86.3], [94, 88.6], [108.5, 89.6], [134.4, 84.6], [142.6, 81.4], [157, 75]]),
  bd: krzywa([[22, 232.7], [48, 234], [93.5, 236.3], [108, 237], [130, 236.4], [141.6, 235.2], [157, 231]]),
  b0: krzywa([[22, 234.2], [48, 235.6], [93.5, 238], [108, 238.4], [130, 237.6], [141, 236.6], [157, 235.2]]),
  zm: 128,
}
const D_OB: Obrys = {
  f0: krzywa([[21.9, 8.1], [28, 6.1], [38.5, 3.9], [46, 2.7], [61, 1.2], [68.3, 0.9], [80.2, 0.7], [89, 1.4], [97, 2.2], [105, 3.5], [116.2, 6.6]]),
  fa: krzywa([[21.9, 12], [26.8, 10.8], [41, 8.5], [55.7, 7], [74, 6.1], [85.6, 6.4], [98, 7.3], [112, 9.4], [118, 10.4]]),
  xa: krzywa([[21.9, 87.6], [31.5, 90], [41, 91.6], [50.7, 92.8], [60.4, 93.6], [73.6, 94.3], [85, 93.8], [97.5, 92.8], [112.5, 89.8], [118, 88.4]]),
  xb: krzywa([[21.9, 89.3], [31.5, 91.7], [41, 93.2], [50.7, 94.4], [60.4, 95.2], [73.6, 95.9], [85, 95.4], [97.5, 94.4], [112.5, 91.5], [141, 85.5]]),
  fb: krzywa([[21.9, 14], [26.8, 12.8], [41, 10.3], [55.7, 8.8], [74, 7.9], [85.6, 8.2], [98, 9.1], [112, 11], [141, 15]]),
  xm: krzywa([[21.6, 90.8], [28.8, 93.6], [45.4, 96.8], [66, 99.5], [80, 100.6], [88, 100.8], [104.3, 100], [121, 98.3], [137, 95.8], [142, 94.7]]),
  xc: krzywa([[22, 80.6], [44.9, 85.6], [56.3, 87.8], [67, 89.6], [79.6, 91], [101.5, 92.3], [115.5, 92], [126.8, 91.3], [140.6, 89.6], [157, 87]]),
  bc: krzywa([[22, 201], [44, 201.6], [60, 202.6], [75, 204.2], [90, 206], [101.5, 206], [110, 204.4], [115.4, 202.4], [120, 200.3], [127, 198], [134, 196.4], [141, 194.4], [157, 191]]),
  xd: krzywa([[22, 78.6], [44.9, 83.6], [56.3, 85.8], [67, 87.6], [79.6, 89], [101.5, 90.3], [115.5, 90], [126.8, 89.3], [140.6, 87.6], [157, 85]]),
  bd: krzywa([[22, 203.4], [44, 204], [60, 205], [75, 206.6], [90, 208.2], [101.5, 208.2], [110, 206.6], [115.4, 204.4], [120, 202.3], [127, 200], [134, 198.4], [141, 196.4], [157, 193]]),
  b0: krzywa([[22, 215.6], [47, 218.7], [60, 219.8], [81.7, 220.8], [100, 219.8], [112, 218.8], [126.4, 217], [141.8, 214.3], [156.6, 212]]),
  zm: 108,
}

type Opis = {
  zc: number
  ob: Obrys
  /** zawias: oś [zr, y], kąt otwarcia, promień kołpaka i beczki, kołpak x od–do, beczka do x */
  zaw: { o: P2; kat: number; r: number; rb: number; x: P2; beczka: P2 }
  /** profil środka góry (mm): przed i za grzbietem */
  yc: (zr: number) => number
  /** krawędź boczna góry: y w funkcji zr */
  ye: (zr: number) => number
  /** zr boku → zr środka w tym samym rzędzie */
  par: Tab
  /** kształt łuku w poprzek: u = 0–1 od osi do boku */
  w: (u: number, zc: number) => number
  /** zaokrąglenie górnej krawędzi: przód, bok, tył na środku, tył w narożu */
  r: { a: number; b: number; e: P2 }
  /** linia podziału na boku i na czole, dół klapy i góra podstawy */
  szew: (zr: number) => number
  klapaA: (x: number) => number
  bazaA: (x: number) => number
  klapaE: (x: number) => number
  bazaE: (x: number) => number
  /** dolna krawędź korpusu (nad cokołem) */
  stopien: (zr: number) => number
  /** podziały x na czole (mm) */
  xA: number[]
  /** węzły boku z załamaniami */
  zC: number[]
  okno: { x: number; bok: P2; srod: P2; profil: Tab; dol: Tab }
  wylot: { x: number; y: P2; panel: { x: P2; y: P2 }; grz: P2 }
  cokol: { f0: Tab; fa: Tab; xa: Tab; xb: Tab; fb: Tab; xm: Tab; xd: Tab; bd: Tab }
}

const przelam = (z: number, a: Tab, b: Tab) => {
  const [p, q] = [krzywa(a), krzywa(b)]
  return (x: number) => (x <= z ? p(x) : q(x))
}

export const OPIS: Record<'d' | 't', Opis> = {
  t: {
    zc: 119,
    ob: T_OB,
    zaw: { o: [227.2, 102.4], kat: 84.6, r: 11, rb: 8.4, x: [103.8, 90], beczka: [58.5, 91] },
    yc: przelam(79.6, [[2.7, 133.2], [9, 137.4], [16.9, 141.8], [25.2, 146], [33.4, 150.1], [41.9, 153.8], [50.5, 157.4], [59.3, 160.6], [68, 163.4], [79.6, 166.5]], [[79.6, 166.5], [87.5, 164.4], [101.4, 160.8], [128.5, 157.4], [156, 155.9], [180, 155.9], [196, 156.3], [240, 156.3]]),
    ye: przelam(71.1, [[5.4, 126.2], [10.3, 131], [19.8, 138.6], [29.6, 145], [39.5, 150.4], [52.7, 155.7], [61, 158], [71.1, 159.6]], [[71.1, 159.6], [80, 157], [90.4, 153.8], [107.4, 149.6], [125, 146.4], [142.9, 144.2], [160.8, 142.7], [178.7, 141.8], [196, 141.3], [240, 141.1]]),
    par: [[5.4, 2.7], [71.1, 79.6], [76.9, 87.5], [214, 196], [235, 236]],
    w: (u, z) => {
      const a = u * u * (3 - 2 * u)
      const k = gl(4, 46, z)
      return a * (1 - k) + Math.pow(u, 2.4 - 0.4 * gl(80, 130, z)) * k
    },
    r: { a: 2.6, b: 3.2, e: [10, 4] },
    szew: krzywa([[2.5, 75], [8.8, 73.2], [22.6, 74.2], [36.5, 75.3], [50.7, 76.3], [67.6, 77.8], [84.3, 79.4], [99.5, 81.3], [114, 83.2], [128.4, 85.2], [142.9, 87.4], [157.3, 89.8], [171.6, 92.3], [186.1, 95], [200.3, 97.9], [216.2, 101.3], [232, 104.8]]),
    klapaA: lin([[0, 85.2], [55.5, 85.2], [57.5, 79.4], [62.6, 79.1], [70, 78.4], [77.4, 77.1], [84.4, 75.1], [90, 74]]),
    bazaA: lin([[0, 78.3], [55.5, 78.3], [57.5, 79.05], [62.6, 78.75], [70, 78.05], [77.4, 76.75], [84.4, 74.75], [90, 73.65]]),
    klapaE: lin([[0, 111.2], [57, 109.8], [88, 109.4], [92, 106]]),
    bazaE: lin([[0, 86], [57.5, 86], [58.2, 93.4], [88, 93.8], [92, 100]]),
    stopien: krzywa([[7.4, 22], [35.3, 22.7], [63.9, 24.4], [93, 26.9], [122.3, 30.1], [151.5, 34], [180, 38.4], [207.6, 43], [234, 47.6]]),
    xA: [0, 6, 13, 20, 27, 34, 41, 48, 55.5, 57.5, 58.5, 62],
    zC: [11, 15, 20, 26, 33, 41, 50, 60, 71.1, 76.9, 84, 93, 104, 116, 128, 140, 152, 164, 176, 188, 200, 208, 214, 220, 226, 230.6],
    okno: {
      x: 58.5,
      bok: [76.9, 214],
      srod: [87.5, 196],
      profil: [[82.6, 160.4], [84, 162.7], [87.4, 164.6], [94.6, 166], [102.5, 168.4], [111.1, 170.4], [121.5, 172], [129, 172.6], [140.4, 172.5], [151.5, 171.2], [162.7, 168.9], [173.3, 165.8], [181.8, 162.4], [189.9, 158.4], [197.8, 153.7], [202.4, 150.7], [204.6, 148.8]],
      dol: [[83.4, 161.2], [92.3, 159], [101.4, 157], [114.9, 154.8], [128.5, 153], [142.4, 151.6], [156.4, 150.8], [170, 150.5], [188, 150.4], [203, 150.6]],
    },
    wylot: { x: 55.5, y: [78.3, 85.2], panel: { x: [57.6, 58], y: [46.2, 78.3] }, grz: [78.3, 81] },
    cokol: {
      f0: [[4.3, 15.5], [22, 12.2]],
      fa: [[4.3, 19.6], [22, 15.6]],
      xa: [[4.3, 74.4], [22, 77]],
      xb: [[4.3, 80], [22, 82.9]],
      fb: [[4.3, 24.6], [22, 19.6]],
      xm: [[4.3, 84.4], [23.4, 88.4], [40, 90.6], [47, 91]],
      xd: [[4.3, 71.8], [27, 77], [46, 80]],
      bd: [[4.3, 228.5], [48, 231]],
    },
  },
  d: {
    zc: 109,
    ob: D_OB,
    zaw: { o: [212.1, 101.7], kat: 104.3, r: 11.7, rb: 9.6, x: [81, 56], beczka: [0, 56] },
    yc: krzywa([[6.6, 116.2], [20, 118.6], [35.4, 121.7], [50, 125.2], [67.7, 130], [82, 133], [100, 138], [125, 143.8], [145, 148.2], [160, 151.4], [173, 154.6], [188, 156.7], [200, 157], [211, 156.7], [230, 156.7]]),
    ye: krzywa([[9.3, 111.5], [16.8, 112.7], [38.6, 116.7], [60.2, 120.9], [82, 125.3], [103.6, 129.6], [125.4, 133.5], [147.3, 136.8], [169.3, 139.3], [191.3, 140.8], [200, 141.2]]),
    par: [[9.4, 6.6], [61.3, 67.7], [190.7, 172.8], [196.8, 213]],
    w: (u, z) => Math.pow(u, 1.5 + 0.5 * gl(10, 60, z) - 0.35 * gl(176, 212, z)),
    r: { a: 1.3, b: 1.6, e: [2.6, 2] },
    szew: krzywa([[5.9, 74], [19.2, 74.5], [32.4, 75.5], [47.5, 76.9], [64.6, 78.5], [83.5, 80.7], [96, 82.4], [108.6, 84], [121.2, 85.7], [133.7, 87.7], [146.3, 89.7], [158.7, 91.9], [171.3, 94.1], [183.6, 96.4], [206.6, 101.1], [216, 103]]),
    klapaA: lin([[0, 91.4], [58.5, 91.4], [60.6, 80.6], [69.5, 79.8], [77, 78.6], [86, 76.5], [95.6, 74]]),
    bazaA: lin([[0, 84.5], [58.5, 84.5], [60.6, 80.25], [69.5, 79.45], [77, 78.25], [86, 76.15], [95.6, 73.65]]),
    klapaE: lin([[0, 111.6], [40, 113], [55, 113.8], [82, 113.6], [88, 104]]),
    bazaE: lin([[0, 83.5], [74, 83.5], [79, 85.5], [81.5, 90], [82.5, 97], [88, 101]]),
    stopien: krzywa([[8, 21.7], [22.2, 22], [43.6, 23.1], [65.2, 24.6], [86.7, 26.4], [108.3, 28.6], [129.7, 31.3], [151, 34.5], [172.3, 38], [193.5, 41.8], [213.8, 46], [220, 47.4]]),
    xA: [0, 7, 15, 23, 31, 39, 46, 53, 58.5, 60.6, 63, 66],
    zC: [11, 15, 20, 27, 35, 44, 53, 61.3, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 169, 177, 184, 190.7, 193.6],
    okno: {
      x: 63,
      bok: [61.3, 190.7],
      srod: [67.7, 172.8],
      profil: [[64.2, 126.4], [66.4, 129], [69.6, 132.6], [72.9, 139.2], [76.8, 144], [81.5, 148.7], [86.3, 152.9], [91.7, 156.7], [97.4, 160.1], [103.4, 162.8], [109.6, 165], [116, 166.6], [122.7, 167.8], [131, 168.3], [139.4, 167.8], [148, 166.3], [156.2, 163.8], [164.2, 160.4], [169.8, 157.2], [174, 154.2], [182, 147.4]],
      dol: [[65, 124.2], [71, 126.6], [77.6, 128.4], [92.2, 132.3], [104.6, 135.1], [118, 138.1], [139.3, 142.4], [159.7, 145.8], [180.3, 148.5]],
    },
    wylot: { x: 58.5, y: [84.5, 91.4], panel: { x: [60.2, 60.9], y: [53.7, 80] }, grz: [84.5, 86.3] },
    cokol: {
      f0: [[4, 17], [21.4, 11.4]],
      fa: [[4, 20], [22, 15.4]],
      xa: [[4, 81.4], [22, 85.4]],
      xb: [[4, 82.6], [22, 86.9]],
      fb: [[4, 21.6], [22, 17]],
      xm: [[4, 83.6], [22, 88.4], [40, 90.4], [47, 91]],
      xd: [[4.4, 71.8], [27, 78], [43.7, 83]],
      bd: [[4, 197], [44, 201.6]],
    },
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
    if (pole < 1e-7) return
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
        const u = uv ? [uv[i][j], uv[i + 1][j], uv[i + 1][j + 1], uv[i][j + 1]] : ([a, b, c, d].map((q) => [q[0] + q[2], q[1] + 0.01]) as P2[])
        if (odwr) {
          this.tr(a, c, b, u[0], u[2], u[1])
          this.tr(a, d, c, u[0], u[3], u[2])
        } else {
          this.tr(a, b, c, u[0], u[1], u[2])
          this.tr(a, c, d, u[0], u[2], u[3])
        }
      }
    return this
  }
  geometria(kat = 0.55) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const w = toCreasedNormals(g, kat)
    w.clearGroups()
    for (const q of this.grupy) w.addGroup(q.od, q.ile, q.m)
    return w
  }
}

/** węzeł obrysu: a = czoło, b = naroże, c = bok, d = naroże tyłu, e = tył; t = 0–1 albo mm (czoło, bok) */
type Wez = { s: 'a' | 'b' | 'c' | 'd' | 'e'; t: number; zn: 1 | -1 }

export type Bryla = ReturnType<typeof bryla>
export const bryla = (w: 'd' | 't') => {
  const O = OPIS[w]
  const Z = (zr: number) => (O.zc - zr) / 10
  const S = (zr: number) => O.szew(zr)
  const ob = O.ob
  const XM = O.xA[O.xA.length - 1]

  /** pół szerokości boku na wysokości y w odległości zr od czoła (bez naroży) */
  const bok = (y: number, zr: number, o: Obrys = ob) => {
    const [xm, zm] = [o.xm(y), o.zm]
    if (zr < zm) return xm - (xm - o.xb(y)) * ((zm - zr) / (zm - o.fb(y))) ** 2
    return xm - (xm - o.xc(y)) * ((zr - zm) / (o.bc(y) - zm)) ** 2
  }
  const bez = (a: P2, k: P2, c: P2, t: number): P2 => [0, 1].map((i) => a[i] * (1 - t) ** 2 + 2 * k[i] * t * (1 - t) + c[i] * t * t) as P2
  /** punkt obrysu [x, zr] dla węzła na wysokości y; zawsze x ≥ 0 */
  const kontur = (n: Wez, y: number, o: Obrys = ob): P2 => {
    if (n.s === 'a') {
      const xa = o.xa(y)
      const x = n.t <= XM ? n.t : XM + (xa - XM) * (n.t - XM)
      return [x, o.f0(y) + (o.fa(y) - o.f0(y)) * (x / xa) ** 2]
    }
    if (n.s === 'c') {
      const zr = o.fb(y) + (o.bc(y) - o.fb(y)) * n.t
      return [bok(y, zr, o), zr]
    }
    if (n.s === 'b') {
      const [xa, fa, xb, fb] = [o.xa(y), o.fa(y), o.xb(y), o.fb(y)]
      const m1 = (2 * (fa - o.f0(y))) / xa
      const m2 = (2 * (o.xm(y) - xb)) / (o.zm - fb)
      // przecięcie stycznych czoła i boku
      const x = (xb - m2 * (fb - fa + m1 * xa)) / (1 - m1 * m2)
      return bez([xa, fa], [x, fa + m1 * (x - xa)], [xb, fb], n.t)
    }
    const [xc, bc, xd, bd, b0] = [o.xc(y), o.bc(y), o.xd(y), o.bd(y), o.b0(y)]
    if (n.s === 'e') {
      const x = n.t <= XM ? n.t : XM + (xd - XM) * (n.t - XM)
      return [x, b0 + (bd - b0) * (x / xd) ** 2]
    }
    const m1 = (2 * (b0 - bd)) / xd
    const m2 = (2 * (o.xm(y) - xc)) / (bc - o.zm)
    const x = (xc - m2 * (bd - bc + m1 * xd)) / (1 - m1 * m2)
    return bez([xc, bc], [x, bd - m1 * (x - xd)], [xd, bd], n.t)
  }

  // ── góra klapy jako powierzchnia nad rzutem
  const srodek = lin(O.par)
  const odwrotnie = lin(O.par.map(([a, c]) => [c, a]))
  const ext = (zr: number) => (zr < O.par[0][0] ? O.par[0][1] + (zr - O.par[0][0]) : srodek(zr))
  const rzad = (x: number, zr: number) => {
    const ax = Math.abs(x)
    let zc = zr
    let xe = 90
    for (let k = 0; k < 14; k++) {
      const ze = odwrotnie(zc)
      xe = bok(O.ye(ze), ze)
      const u = Math.min(1.06, ax / xe)
      zc = zc * 0.4 + 0.6 * (zr - (ze - zc) * u * u)
    }
    return { zc, ze: odwrotnie(zc), u: Math.min(1.06, ax / xe) }
  }
  /** wysokość góry klapy (mm) nad punktem rzutu */
  const yT = (x: number, zr: number) => {
    const { zc, ze, u } = rzad(x, zr)
    const y = O.yc(zc)
    return y - (y - O.ye(ze)) * O.w(Math.min(u, 1.06), zc)
  }

  // ── węzły obrysu dookoła
  const nA = [...O.xA, ...[0.2, 0.4, 0.6, 0.8, 0.92, 1].map((t) => XM + t)]
  const uC = O.zC.map((z) => z) // odległości od czoła przy górnej krawędzi
  const pol: Wez[] = []
  for (const t of nA) pol.push({ s: 'a', t, zn: 1 })
  for (const t of [0.17, 0.34, 0.5, 0.66, 0.83]) pol.push({ s: 'b', t, zn: 1 })
  const [c0, c1] = [uC[0], uC[uC.length - 1]]
  for (const z of uC) pol.push({ s: 'c', t: (z - c0) / (c1 - c0), zn: 1 })
  for (const t of [0.17, 0.34, 0.5, 0.66, 0.83]) pol.push({ s: 'd', t, zn: 1 })
  for (const t of [...nA].reverse()) pol.push({ s: 'e', t, zn: 1 })
  const nP = pol.length
  const petla: Wez[] = [...pol, ...pol.slice(1, -1).reverse().map((q) => ({ ...q, zn: -1 as const })), pol[0]]

  /** punkt ściany na wysokości y, wsunięty o d w głąb bryły */
  const sciana = (n: Wez, y: number, d = 0, o: Obrys = ob): V3 => {
    let [x, zr] = kontur(n, y, o)
    if (d) {
      const nn = normPlan(n, y, o)
      x -= nn[0] * d
      zr -= nn[1] * d
      if (x < 0) x = 0
    }
    return [n.zn * x, y, zr]
  }
  /** normalna obrysu w rzucie (na zewnątrz): [x, zr] */
  const normPlan = (n: Wez, y: number, o: Obrys = ob): P2 => {
    const [x, zr] = kontur(n, y, o)
    if (n.s === 'a') return nz([(2 * (o.fa(y) - o.f0(y)) * x) / o.xa(y) ** 2, -1])
    if (n.s === 'e') return nz([(2 * (o.b0(y) - o.bd(y)) * x) / o.xd(y) ** 2, 1])
    if (n.s === 'c') return nz([1, -(bok(y, zr + 0.5, o) - bok(y, zr - 0.5, o))])
    const e = 0.04
    const p = kontur({ ...n, t: Math.max(0, n.t - e) }, y, o)
    const q = kontur({ ...n, t: Math.min(1, n.t + e) }, y, o)
    return nz([q[1] - p[1], -(q[0] - p[0])])
  }
  const nz = ([a, b]: P2): P2 => {
    const d = Math.hypot(a, b) || 1
    return [a / d, b / d]
  }
  /** wysokość krawędzi (dowolna funkcja zr albo x) w węźle: kilka kroków zbieżności */
  const wys = (n: Wez, f: (n: Wez, x: number, zr: number) => number, y0: number, o: Obrys = ob) => {
    let y = y0
    for (let k = 0; k < 6; k++) {
      const [x, zr] = kontur(n, y, o)
      y = f(n, x, zr)
    }
    return y
  }
  const gora = (n: Wez) => wys(n, (_, x, zr) => yT(x, zr), n.s === 'a' || n.s === 'b' ? 118 : 142)
  const dolK = (n: Wez) => wys(n, (q, x, zr) => (q.s === 'a' ? O.klapaA(x) : q.s === 'e' ? O.klapaE(x) : q.s === 'd' ? O.klapaE(x) : O.szew(zr)), 85)
  const goraB = (n: Wez) => wys(n, (q, x, zr) => (q.s === 'a' ? O.bazaA(x) : q.s === 'e' ? O.bazaE(x) : q.s === 'd' ? O.bazaE(x) : O.szew(zr) - 0.35), 85)
  const dolB = (n: Wez) => wys(n, (_, __, zr) => O.stopien(zr), 25)

  const cm = ([x, y, zr]: V3): V3 => [x / 10, y / 10, Z(zr)]
  const promien = (n: Wez, x: number) => (n.s === 'a' ? O.r.a : n.s === 'b' ? O.r.a + (O.r.b - O.r.a) * n.t : n.s === 'c' ? O.r.b + (O.r.e[1] - O.r.b) * gl(0.8, 1, n.t) : O.r.e[1] + (O.r.e[0] - O.r.e[1]) * (1 - gl(0, 1, x / 86)))

  /** klapa: zewnętrzna skorupa (materiał 0 = ściany, 1 = góra) i wewnętrzna (materiał 2) */
  const klapa = () => {
    const K = new Zbior()
    const W = new Zbior()
    const dol: V3[] = []
    const [zewn, zaokr, wewn]: V3[][][] = [[], [], []]
    const wst: V3[] = []
    const wsG: V3[] = []
    const GR = 2.6
    for (const n of petla) {
      const y1 = gora(n)
      const y0 = dolK(n)
      const [ex, ez] = kontur(n, y1)
      const r = promien(n, ex)
      const nn = normPlan(n, y1)
      const yr = y1 - r
      const kol: V3[] = []
      const NV = 12
      for (let i = 0; i <= NV; i++) kol.push(sciana(n, y0 + (yr - y0) * (i / NV)))
      const ix = Math.max(0, ex - nn[0] * r * 1.15)
      const iz = ez - nn[1] * r * 1.15
      const I: V3 = [n.zn * ix, yT(ix, iz), iz]
      const A = kol[NV]
      const E: V3 = [n.zn * ex, y1, ez]
      const zk: V3[] = []
      for (let i = 0; i <= 7; i++) {
        const t = i / 7
        zk.push([0, 1, 2].map((k) => A[k] * (1 - t) ** 2 + 2 * E[k] * t * (1 - t) + I[k] * t * t) as V3)
      }
      dol.push(kol[0])
      zewn.push(kol)
      zaokr.push(zk)
      wst.push(I)
      // wewnętrzna strona
      const ww: V3[] = []
      const yg = y1 - GR - r * 0.5
      for (let i = 0; i <= 8; i++) ww.push(sciana(n, y0 + (yg - y0) * (i / 8), GR))
      wewn.push(ww)
      const jx = Math.max(0, ex - nn[0] * (GR + r))
      const jz = ez - nn[1] * (GR + r)
      wsG.push([n.zn * jx, yT(jx, jz) - GR, jz])
    }
    const uvS = (w: V3[][]) => w.map((k, i) => k.map((p) => [i * 0.4 + 0.01, p[1] / 10] as P2))
    // uv ścian: rzut na dłuższą oś w centymetrach
    const uvP = (w: V3[][]): P2[][] => w.map((k) => k.map((p) => [(p[0] + p[2]) / 10, p[1] / 10] as P2))
    K.mat(0).plat(zewn.map((k) => k.map(cm)), false, uvP(zewn))
    K.plat(zaokr.map((k) => k.map(cm)), false, uvP(zaokr))
    // góra: rzędy między lewym a prawym brzegiem
    const plast = (brzeg: V3[], obn: number, otwor: boolean, dod: Zbior, odwr: boolean) => {
      const L = petla.length - 1
      const na = nA.length
      const przod = [...Array.from({ length: na - 1 }, (_, k) => brzeg[L - (na - 1 - k)]), ...Array.from({ length: na }, (_, k) => brzeg[k])]
      const tyl = [...Array.from({ length: na - 1 }, (_, k) => brzeg[nP - 1 + (na - 1 - k)]), ...Array.from({ length: na }, (_, k) => brzeg[nP - 1 - k])]
      const rz: V3[][] = [przod]
      const [j0, j1] = [na - 1, nP - na] // koniec czoła, początek tyłu
      const oknoR: number[] = []
      for (let j = j0 + 1; j < j1; j++) {
        const s = brzeg[j]
        const q = petla[j]
        const zs = s[2]
        const zcP = przod[na - 1][2]
        const zcT = tyl[na - 1][2]
        const zc = Math.min(zcT - 0.3 * (j1 - j), Math.max(zcP + 0.35 * (j - j0), ext(zs)))
        const w: V3[] = []
        for (let k = -(na - 1); k <= na - 1; k++) {
          const t = nA[Math.abs(k)]
          const x = t <= XM ? t : XM + (s[0] - XM) * (t - XM)
          const zr = zc + (zs - zc) * (x / s[0]) ** 2
          w.push([Math.sign(k) * x, yT(x, zr) - obn, zr])
        }
        if (q.s === 'c') {
          const z = uC[Math.round(j - j0 - 6)]
          if (z === O.okno.bok[0] || z === O.okno.bok[1]) oknoR.push(rz.length)
        }
        rz.push(w)
      }
      rz.push(tyl)
      const kx = nA.indexOf(O.okno.x)
      const pom = otwor ? (i: number, k: number) => i >= oknoR[0] && i < oknoR[1] && k >= na - 1 - kx && k < na - 1 + kx : undefined
      dod.plat(rz.map((w) => w.map(cm)), odwr, rz.map((w) => w.map((p) => [p[0] / 10, -p[2] / 10] as P2)), pom)
      return { rz, oknoR, kx }
    }
    K.mat(1)
    const pl = plast(wst, 0, true, K, true)
    W.mat(0).plat(wewn.map((k) => k.map(cm)), true)
    W.plat(wewn.map((k, i) => [cm(k[k.length - 1]), cm([(k[k.length - 1][0] + wsG[i][0]) / 2, wsG[i][1] - 0.6, (k[k.length - 1][2] + wsG[i][2]) / 2]), cm(wsG[i])]), true)
    plast(wsG, GR, true, W, false)
    // ciemny pasek w szczelinie podziału
    const szp = new Zbior()
    szp.plat(petla.map((n, i) => [cm(sciana(n, dol[i][1] - 0.5, 0.28)), cm(sciana(n, dol[i][1] + 0.3, 0.28))]), false)
    // cienka ciemna kreska podziału na powierzchni (na zdjęciach szew jest ciemniejszy od obudowy)
    const szew = new Zbior()
    szew.plat(petla.map((n, i) => [cm(sciana(n, dol[i][1] - 0.62, -0.05)), cm(sciana(n, dol[i][1] + 0.06, -0.05))]), false)
    // wewnętrzna listwa klapy zachodzi za brzeg podstawy: przez okno nie widać światła w szparze
    W.plat(petla.map((n, i) => { const h = n.s === 'a' ? -2 : 1.8; return [cm(sciana(n, dol[i][1] + 4, GR - 0.1)), cm(sciana(n, dol[i][1] + 2.4, GR + 0.45)), cm(sciana(n, dol[i][1] - h, GR + 0.45))] }), true)
    // dolny rant i brzeg otworu okna
    K.mat(0).plat(petla.map((n, i) => [cm(wewn[i][0]), cm(dol[i])]), false)
    {
      const [a, b] = pl.oknoR
      const na = nA.length
      const R: V3[] = []
      for (let k = na - 1 - pl.kx; k <= na - 1 + pl.kx; k++) R.push(pl.rz[a][k])
      for (let i = a + 1; i <= b; i++) R.push(pl.rz[i][na - 1 + pl.kx])
      for (let k = na - 2 + pl.kx; k >= na - 1 - pl.kx; k--) R.push(pl.rz[b][k])
      for (let i = b - 1; i >= a; i--) R.push(pl.rz[i][na - 1 - pl.kx])
      W.mat(1).plat(R.map((p) => [cm(p), cm([p[0], p[1] - GR - 0.6, p[2]])]), false)
    }
    return { K, W, szp, szew, okno: pl, dol }
  }

  /** podstawa: korpus z rantem, wnęka i cokół */
  const podstawa = (dno: number) => {
    const B = new Zbior()
    const W = new Zbior()
    const GR = 2.8
    const kor: V3[][] = []
    const wew: V3[][] = []
    const spod: V3[][] = []
    const rant: V3[][] = []
    const RD = 1.6
    // pomocniczy obrys cokołu
    const c = O.cokol
    const co: Obrys = {
      f0: lin(c.f0), fa: lin(c.fa), xa: lin(c.xa), xb: lin(c.xb), fb: lin(c.fb), xm: lin(c.xm),
      xc: (y) => lin(c.xd)(y) + (w === 'd' ? lin([[24, 5], [43.7, 1.9]])(y) : 5), bc: (y) => lin(c.bd)(y) - 4.5, xd: lin(c.xd), bd: lin(c.bd), b0: (y) => lin(c.bd)(y) + (w === 'd' ? 0.6 : 1.2), zm: ob.zm,
    }
    const cok: V3[][] = []
    for (const n of petla) {
      const [y0, y1] = [dolB(n), goraB(n)]
      // sfazowana dolna krawędź
      const k: V3[] = [sciana(n, y0, 0.9), sciana(n, y0 + 0.35, 0.35), sciana(n, y0 + 0.9, 0.08)]
      for (let i = 1; i <= 11; i++) k.push(sciana(n, y0 + RD + (y1 - 0.16 - y0 - RD) * (i / 11)))
      k.push(sciana(n, y1, 0.16))
      kor.push(k)
      rant.push([sciana(n, y1, 0.16), sciana(n, y1, GR)])
      wew.push(Array.from({ length: 7 }, (_, i) => sciana(n, y1 + (dno - y1) * (i / 6), GR + 3.5 * gl(0, 6, i))))
      const yk = dolB(n)
      const ck = Array.from({ length: 7 }, (_, i) => sciana(n, 3.6 + (yk + 0.6 - 3.6) * (i / 6), i === 0 ? 0.8 : 0, co))
      ck.splice(1, 0, sciana(n, 4.4, 0, co))
      cok.push(ck)
      // „d”: z tyłu półka zaczyna się dopiero przy wygiętej ścianie (tyl-gc.ts), żeby nie wystawała do komory
      const sp = sciana(n, yk + 0.6, 0, co)
      if (w === 'd' && n.s === 'e') sp[2] = Math.max(sp[2], sp[2] + 13.8 * (1 - (sp[0] / 83.6) ** 2) - 1.2)
      spod.push([sp, k[0]])
    }
    const uvP = (w2: V3[][]): P2[][] => w2.map((k) => k.map((p) => [(p[0] + p[2]) / 10, p[1] / 10] as P2))
    B.mat(0).plat(kor.map((k) => k.map(cm)), false, uvP(kor))
    B.plat(rant.map((k) => k.map(cm)), false)
    B.plat(spod.map((k) => k.map(cm)), false)
    W.plat(wew.map((k) => k.map(cm)), false)
    const C = new Zbior()
    // „d”: tylną ścianę cokołu z wnęką na złącza buduje tyl-gc.ts
    C.plat(cok.map((k) => k.map(cm)), false, uvP(cok), w === 'd' ? (i) => petla[i].s === 'e' && petla[i + 1].s === 'e' : undefined)
    // spód
    C.plat(cok.map((k) => [cm([0, 3.6, O.zc]), cm(k[0])]), false)
    return { B, W, C, co }
  }

  /** punkt na czole (mm) z normalną w płaszczyźnie z–y */
  const naCzole = (x: number, y: number, h = 0): { p: V3; n: V3 } => {
    const n: Wez = { s: 'a', t: Math.min(XM, Math.abs(x)), zn: x < 0 ? -1 : 1 }
    const q = (yy: number) => {
      const xa = ob.xa(yy)
      return ob.f0(yy) + (ob.fa(yy) - ob.f0(yy)) * (Math.abs(x) / xa) ** 2
    }
    void n
    const zr = q(y)
    const N = new THREE.Vector3((2 * (ob.fa(y) - ob.f0(y)) * x) / ob.xa(y) ** 2, -(-(q(y + 0.5) - q(y - 0.5))), 1)
    N.y = q(y + 0.5) - q(y - 0.5)
    N.normalize()
    return { p: [x / 10 + (N.x * h) / 10, y / 10 + (N.y * h) / 10, Z(zr) + (N.z * h) / 10], n: [N.x, N.y, N.z] }
  }
  /** punkt na boku: zn = strona, zwraca punkt i normalną */
  const naBoku = (zn: 1 | -1, y: number, zr: number, h = 0): { p: V3; n: V3 } => {
    const x = bok(y, zr)
    const N = new THREE.Vector3(1, -(bok(y + 0.5, zr) - bok(y - 0.5, zr)), bok(y, zr + 0.5) - bok(y, zr - 0.5)).normalize()
    return { p: [(zn * (x + N.x * h)) / 10, (y + N.y * h) / 10, Z(zr) + (N.z * h) / 10], n: [zn * N.x, N.y, N.z] }
  }
  /** punkt na górze klapy: x w mm, zr w mm, h w cm nad powierzchnią */
  const naGorze = (x: number, zr: number, h = 0): { p: V3; n: V3 } => {
    const e = 0.6
    const N = new THREE.Vector3(-(yT(x + e, zr) - yT(x - e, zr)) / (2 * e), 1, (yT(x, zr + e) - yT(x, zr - e)) / (2 * e)).normalize()
    return { p: [x / 10 + N.x * h, yT(x, zr) / 10 + N.y * h, Z(zr) + N.z * h], n: [N.x, N.y, N.z] }
  }
  return { odm: `gc${w}` as 'gcd' | 'gct', typ: w, O, Z, S, bok, yT, klapa, podstawa, naCzole, naBoku, naGorze, kontur, petla }
}

/** profil góry na środku: s = cm po obrysie od przedniej krawędzi, p i n = [z, y] */
export const poGorze = (b: Bryla) => {
  const { O, Z } = b
  const [z0, z1] = [O.par[0][1], O.par[O.par.length - 1][1]]
  const P: { zr: number; p: P2; s: number }[] = []
  let s = 0
  for (let i = 0; i <= 260; i++) {
    const zr = z0 + ((z1 - z0) * i) / 260
    const p: P2 = [Z(zr), O.yc(zr) / 10]
    if (i) s += Math.hypot(p[0] - P[i - 1].p[0], p[1] - P[i - 1].p[1])
    P.push({ zr, p, s })
  }
  const wS = (v: number) => {
    let i = 0
    while (i < P.length - 2 && P[i + 1].s < v) i++
    const [a, c] = [P[i], P[i + 1]]
    const u = (v - a.s) / (c.s - a.s)
    const [dz, dy] = [c.p[0] - a.p[0], c.p[1] - a.p[1]]
    const d = Math.hypot(dz, dy)
    return { p: [a.p[0] + dz * u, a.p[1] + dy * u] as P2, n: [dy / d, -dz / d] as P2 }
  }
  const sZr = (zr: number) => {
    let i = 0
    while (i < P.length - 2 && P[i + 1].zr < zr) i++
    const [a, c] = [P[i], P[i + 1]]
    return a.s + ((c.s - a.s) * (zr - a.zr)) / (c.zr - a.zr)
  }
  return { s: wS, sZr, koniec: s }
}

/** zatrzask: gniazdo [zr, y, promień], klawisz [zr, y, pół szerokości, pół wysokości] */
export const ZTR = { d: { gn: [30.8, 96.3, 10.2], kl: [28.6, 97, 2.3, 8.3] }, t: { gn: [28.5, 103.1, 10], kl: [29.4, 103.8, 2.2, 8.4] } } as const
