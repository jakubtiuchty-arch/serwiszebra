import * as THREE from 'three'
import type { Odm } from './odm'
import { KONT } from './kontury-gk'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Obudowy GK420d (181,1 × 154,9 × 216,6 mm) i GK420t (200,4 × 190,4 × 255,2 mm) z rysunków wektorowych instrukcji Zebry. Dane w
// milimetrach rysunku: zr = odległość od czoła w widoku z boku, y = wysokość nad blatem, x = odległość od osi. Model w centymetrach:
// x w prawo, y w górę, z do przodu. Bryła to stos krawędzi (szew, brzeg ścianki, uskok, krawędzie ścinki, góra); każda biegnie od
// środka czoła przez narożnik (elipsa w rzucie z góry) i bokiem po obrysie aż do zawiasu, więc płaty między nimi mają wspólny podział.

export type P2 = [number, number]
export type V3 = [number, number, number]

export type Opis = {
  /** środek głębokości (zr) i pozioma linia podziału: y = sz[0] + sz[1]·(zr − sz[2]) */
  zc: number
  sz: V3
  /** oś zawiasu [zr, y], promień, kąt otwarcia w stopniach, x krążka od–do */
  zaw: { o: P2; r: number; kat: number; x: P2 }
  /** koniec prostej części czoła (x) i koniec narożnika (zr) w klapie i podstawie */
  xf: number
  zk: number
  zb: number
  /** wybrzuszenie linii czoła do góry na środku */
  kor: number
  /** pół szerokości na kolejnych krawędziach: z przodu i przy zawiasie */
  xk: Record<string, P2>
  /** szew: pół szerokości przy narożniku i w połowie głębokości, zr czoła klapy i podstawy, wybrzuszenie czoła klapy */
  szew: { x: P2; zf: P2; wyb: number }
  /** szczelina wylotowa: pół szerokości, y od–do */
  szcz: { x: number; y: P2 }
  /** okno klapy: pół szerokości prostej przedniej krawędzi, boku, grzbietu, koniec narożnika */
  okno: { xf: number; xs: number; xg: number; zk: number; tyl: number }
  /** podstawa pod korpusem: przód u góry i u dołu, tył, pół szerokości u góry i u dołu, promień rogów */
  cokol: { zg: number; yg: number; zd: number; yd: number; zt: P2; xg: number; xd: number; r: number }
}

export const OPIS: Record<'d' | 't', Opis> = {
  d: {
    zc: 108,
    sz: [73.1, 0.0473, 0.3],
    zaw: { o: [204.1, 82.3], r: 12.7, kat: 95.4, x: [57.6, 73.1] },
    xf: 57.5,
    zk: 26,
    zb: 27.5,
    kor: 0,
    xk: { A1: [84.6, 85], A2: [83.9, 84.4], B1: [83.1, 83.4], B2: [82.6, 82.9], C1: [74.2, 74.2], C2: [73.2, 73.2], a1: [84.4, 85], a2: [83.6, 84.4], b1: [83, 83.4], b2: [82.4, 82.9], c1: [74.2, 74.2], c2: [73.2, 73.2] },
    szew: { x: [85.5, 87.3], zf: [0.3, 0.4], wyb: 0 },
    szcz: { x: 57.2, y: [70.6, 76.3] },
    okno: { xf: 57, xs: 71.8, xg: 54.6, zk: 61.5, tyl: 94 },
    cokol: { zg: 22.4, yg: 22, zd: 25, yd: 2.7, zt: [199.6, 197.5], xg: 71.6, xd: 70.4, r: 9 },
  },
  t: {
    zc: 126,
    sz: [78.05, 0.0918, 0.8],
    zaw: { o: [242.05, 102.15], r: 12.6, kat: 101, x: [88.4, 98.6] },
    xf: 64,
    zk: 30,
    zb: 31,
    kor: 2.1,
    xk: { A1: [93.5, 95.6], A2: [92.4, 94.6], B1: [91.5, 93.4], B2: [91, 92.8], C1: [84.4, 88], C2: [82.4, 86.4], a1: [93.4, 95.6], a2: [92.3, 94.6], b1: [91.5, 93.4], b2: [91, 92.8], c1: [84.3, 87.6], c2: [82.2, 86] },
    szew: { x: [97.2, 98.9], zf: [0.8, 0.8], wyb: 0.7 },
    szcz: { x: 58, y: [73.4, 78.6] },
    okno: { xf: 61, xs: 78.6, xg: 55.5, zk: 93, tyl: 113.7 },
    cokol: { zg: 20.6, yg: 27.6, zd: 34.6, yd: 4, zt: [246, 243], xg: 81, xd: 76.2, r: 11 },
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

const NR = 12 // odcinki narożnika
const pary = (t: number[]): P2[] => Array.from({ length: t.length / 2 }, (_, i) => [t[2 * i], t[2 * i + 1]])
/** wysokość łamanej w części rosnącej po zr */
const naZr = (P: P2[], zr: number) => {
  let i = 0
  while (i < P.length - 2 && P[i + 1][0] < zr) i++
  const u = (zr - P[i][0]) / (P[i + 1][0] - P[i][0] || 1)
  return P[i][1] + (P[i + 1][1] - P[i][1]) * u
}
const mix = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const odl = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const TABL = new Map<string, unknown>()

export type Bryla = ReturnType<typeof bryla>
/** płaty klapy, podstawy i okna dla wersji d albo t; punkty krawędzi w mm: [x, y, zr] */
export const bryla = (w: 'd' | 't') => {
  const O = OPIS[w]
  const Q = KONT[w]
  const Z = (zr: number) => (O.zc - zr) / 10
  const S = (zr: number) => O.sz[0] + O.sz[1] * (zr - O.sz[2])
  const cm = (p: V3): V3 => [p[0] / 10, p[1] / 10, Z(p[2])]
  /** x na prostej części czoła; kolumna 57,2 to brzeg wylotu */
  const PX = w === 'd' ? [0, 9.5, 19, 28.6, 38.1, 47.6, 53.6, 57.2, 57.5] : [0, 9.5, 19, 28.6, 38.1, 47.6, 54.4, 58, 64]
  const NF = PX.length - 1
  const kor = (x: number) => O.kor * (1 - Math.min(1, Math.abs(x) / 75) ** 2)
  const szer = (n: string, P: P2[], j: number) => {
    const [a, b] = O.xk[n]
    const zr = P[j][0]
    const e = P[P.length - 1][0]
    const u = Math.max(0, (zr - e * 0.62) / (e * 0.38))
    return a + (b - a) * u * u
  }
  /** krawędź n: x ≥ 0 od środka czoła do zawiasu; d = wsunięcie do środka po wierzchu (dla krawędzi góry i spodu) */
  const krawedz = (n: string, d = 0): V3[] => {
    const P = pary(Q[n])
    const g = n[0] < 'a' ? 1 : -1
    const zf = P[0][0] + d
    const zk = P[NR][0]
    const y0 = naZr(P.slice(0, NR + 2), zf)
    const r: V3[] = PX.map((x) => [x, y0 + g * kor(x), zf])
    for (let j = 1; j < P.length; j++) {
      const xs = szer(n, P, j) - d
      if (j <= NR) {
        const a = ((j / NR) * Math.PI) / 2
        const x = O.xf + (xs - O.xf) * Math.sin(a)
        const zr = zf + (zk - zf) * (1 - Math.cos(a))
        r.push([x, (d ? naZr(P.slice(0, NR + 2), zr) : P[j][1]) + g * kor(x), zr])
      } else r.push([xs, P[j][1], P[j][0]])
    }
    return r
  }
  /** szew: te same podziały co krawędź A1 (klapa) i a1 (podstawa) */
  const szewK = (A: V3[], ktory: 0 | 1): V3[] => {
    const zf = O.szew.zf[ktory]
    const zk = ktory ? O.zb : O.zk
    const e = A[A.length - 1][2]
    const [x0, x1] = O.szew.x
    const n = A.length - 1
    return A.map((p, j): V3 => {
      const dy = ktory ? -0.35 : 0.15
      if (j <= NF) return [p[0], S(zf) + dy, zf]
      if (j <= NF + NR) {
        const a = (((j - NF) / NR) * Math.PI) / 2
        const zr = zf + (zk - zf) * (1 - Math.cos(a))
        return [O.xf + (x0 - O.xf) * Math.sin(a), S(zr) + dy, zr]
      }
      const u = (j - NF - NR) / (n - NF - NR)
      const zr = zk + (e - zk) * u
      const s = Math.min(1, u * 2.2)
      return [x0 + (x1 - x0) * s * (2 - s), S(zr) + dy, zr]
    })
  }
  const po = (a: V3[], b: V3[], mm: number): V3[] => a.map((p, j) => mix(p, b[j], Math.min(0.45, mm / (odl(p, b[j]) || 1))))
  const mid = (a: V3[], b: V3[], u: number): V3[] => a.map((p, j) => mix(p, b[j], u))
  const lustro = (R: V3[][]): V3[][] => R.map((r) => r.map(([x, y, z]): V3 => [-x, y, z]))
  const dodaj = (T: Zbior, R: V3[][], pomin?: (i: number, j: number) => boolean) => {
    T.plat(R.map((r) => r.map(cm)), false, undefined, pomin)
    T.plat(lustro(R).map((r) => r.map(cm)), true, undefined, pomin)
  }
  /** płat góry albo spodu rozpięty między lewym i prawym brzegiem r (pierwszy rząd = prosta część czoła) */
  const plaszcz = (r: V3[], kr: number): V3[][] => {
    const f = PX.map((x) => x / O.xf)
    return r.slice(NF).map((p) => f.map((u): V3 => [p[0] * u, p[1] + kr * (kor(p[0] * u) - kor(p[0])), p[2]]))
  }
  const sciana = (s: V3[], a: V3[], wyb: number): V3[][] =>
    [0, 0.012, 0.035, 0.1, 0.22, 0.38, 0.55, 0.72, 0.86, 0.95].map((u) => s.map((p, j) => {
      const q = mix(p, a[j], u)
      const f = 4 * u * (1 - u)
      return [q[0] + (j > NF ? 0.5 * f : 0), q[1], q[2] - (j <= NF ? wyb * f : 0)]
    }))
  const stos = (d: boolean) => {
    const [A1, A2, B1, B2, C1, C2] = (d ? ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] : ['a1', 'a2', 'b1', 'b2', 'c1', 'c2']).map((n) => krawedz(n))
    const c3 = krawedz(d ? 'C2' : 'c2', 1.6)
    const s = szewK(A1, d ? 0 : 1)
    const wst = po(A1, s, 1.3)
    const R = [...sciana(s, A1, d ? O.szew.wyb : 0), wst, A1, A2, po(A2, B1, 0.9), mid(A2, B1, 0.5), po(B1, A2, 1.2), B1, B2, po(B2, C1, 1.3), mid(B2, C1, 0.5), po(C1, B2, 1.3), C1, C2, c3]
    return { R, s, A1, A2, B1, B2, C1, C2, c3, ns: 10 }
  }
  const k = stos(true)
  const p = stos(false)
  const top = plaszcz(k.c3, 1)
  const spod = plaszcz(p.c3, -1)

  // ── klapa: w wersji d czoło ma u dołu wycięcie wylotu
  const K = new Zbior()
  const wyc = (R: V3[][], y: P2) => (i: number, j: number) => j < NF - (w === 'd' ? 1 : 1) && Math.min(R[i][j][1], R[i + 1][j][1]) >= y[0] - 0.05 && Math.max(R[i][j][1], R[i + 1][j][1]) <= y[1] + 0.05
  // rząd ściany dokładnie na brzegu wycięcia
  const naY = (R: V3[][], y: number) => {
    let i = 0
    let m = 1e9
    R.forEach((r, k) => { if (k < 12 && Math.abs(r[0][1] - y) < m) [m, i] = [Math.abs(r[0][1] - y), k] })
    for (let j = 0; j <= NF; j++) R[i][j] = [R[i][j][0], y, R[i][j][2]]
  }
  if (w === 'd') naY(k.R, O.szcz.y[1])
  dodaj(K, k.R, w === 'd' ? wyc(k.R, [70, O.szcz.y[1]]) : undefined)
  dodaj(K, top)

  // ── podstawa: wycięcie wylotu w górnej części czoła
  const B = new Zbior()
  naY(p.R, O.szcz.y[0])
  dodaj(B, p.R, wyc(p.R, [O.szcz.y[0], 90]))
  dodaj(B, spod)

  // ── okno klapy: pasma w poprzek od środka do krawędzi, na końcu rant do powierzchni klapy
  const G = new Zbior()
  const W = O.okno
  const sT = pary(Q.sT)
  const sR = Q.sR ? pary(Q.sR) : sT
  const sL = pary(Q.sL)
  const nw = sL.length - 1
  const c2 = pary(Q.C2)
  const dolne = (L: P2): P2 => {
    // najbliższy punkt powierzchni klapy, odrobinę pod nią
    let m = 1e9
    let b: P2 = c2[0]
    for (let i = 0; i + 1 < c2.length; i++) {
      const [a, c] = [c2[i], c2[i + 1]]
      const [dx, dy] = [c[0] - a[0], c[1] - a[1]]
      const u = Math.max(0, Math.min(1, ((L[0] - a[0]) * dx + (L[1] - a[1]) * dy) / (dx * dx + dy * dy)))
      const q: P2 = [a[0] + dx * u, a[1] + dy * u]
      const e = Math.hypot(q[0] - L[0], q[1] - L[1])
      if (e < m) [m, b] = [e, q]
    }
    return b
  }
  const naroz = Array.from({ length: 13 }, (_, i) => (i / 12) * (Math.PI / 2))
  const zf = sL[0][0]
  const lipa = w === 't' ? 82 : 51.4 // od tego miejsca wyrasta grzbiet okna
  const wiersze: { T: P2; R: P2; L: P2; D: P2; x: number }[] = []
  const przekroj = (u: number, zr: number | null) => {
    const wez = (P: P2[]): P2 => {
      if (zr !== null) return [Math.max(zr, P[0][0]), naZr(P.slice(0, 40), Math.max(zr, P[0][0]))]
      const f = u * (P.length - 1)
      const i = Math.min(P.length - 2, Math.floor(f))
      return [P[i][0] + (P[i + 1][0] - P[i][0]) * (f - i), P[i][1] + (P[i + 1][1] - P[i][1]) * (f - i)]
    }
    const L = wez(sL)
    const zz = Math.min(W.zk, L[0])
    const c = 1 - (zz - zf) / (W.zk - zf)
    const x = zr === null && L[0] >= W.zk ? W.xs : W.xf + (W.xs - W.xf) * Math.sqrt(Math.max(0, 1 - c * c))
    wiersze.push({ T: wez(sT), R: wez(sR), L, D: dolne(L), x })
  }
  for (const a of naroz) przekroj(0, zf + (W.zk - zf) * (1 - Math.cos(a)))
  {
    const u0 = sL.findIndex((q) => q[0] > W.zk + 0.8)
    // w połowie długości kąt „od–do” liczy się tak samo dla grzbietu i brzegu: te same ułamki długości
    for (let i = u0; i <= nw; i++) przekroj(i / nw, null)
  }
  const kolumny = (r: (typeof wiersze)[number]): V3[] => {
    const gr = Math.max(0, Math.min(1, (r.T[0] - lipa) / 9))
    const g = W.xg
    const h = (x: number, a: P2, b: P2): V3 => { const t = x; return [r.x, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t] }
    const kw = w === 't' ? 1.6 : 0 // środek okna lekko wypukły
    const s = (x: number, P: P2, dy = 0): V3 => [x, P[1] + dy, P[0]]
    const pas = [0, 12, 24, 36, 46, g - 3, g - 1.7].map((x) => s(x, r.T, kw * (1 - (x / (g - 1.7)) ** 2)))
    const rg = w === 't' ? [s(g - 1.1, r.T, 0), s(g - 0.7, [r.T[0] + (r.R[0] - r.T[0]) * gr, r.T[1] + (r.R[1] - r.T[1]) * gr]), s(g + 0.5, [r.T[0] + (r.R[0] - r.T[0]) * gr, r.T[1] + (r.R[1] - r.T[1]) * gr])] : [s(g - 0.6, r.T, -0.02), s(g + 0.3, r.T, -0.16), s(g + 1.1, r.T, -0.5)]
    const kr = rg[rg.length - 1]
    const kon: V3 = [r.x, r.L[1], r.L[0]]
    const bok = [0.05, 0.25, 0.5, 0.75, 0.93].map((u) => mix(kr, kon, u))
    void h
    const brz = [mix(mix(kr, kon, 0.985), [r.x, r.D[1], r.D[0]], 0.06), mix(kon, [r.x, r.D[1], r.D[0]], 0.35)]
    return [...pas, ...rg, ...bok, ...brz, [r.x, r.D[1], r.D[0]], [r.x - 0.6, r.D[1] - 0.8, r.D[0]]]
  }
  const okno = wiersze.map(kolumny)
  dodaj(G, okno)
  // przednia krawędź okna: rant od prostej części czoła okna do klapy
  {
    const r0 = okno[0]
    const y = naZr(c2.slice(0, 40), zf)
    dodaj(G, [r0, r0.map(([x, yy, z]): V3 => [x, yy - 0.5, z - 0.35]), r0.map(([x, , z]): V3 => [x, y + kor(x) - 0.4, z - 0.35])])
  }

  // powierzchnia góry na środku: od przedniej krawędzi do zawiasu
  const go: P2[] = [[k.C2[0][2], k.C2[0][1]], ...top.map((r): P2 => [r[0][2], r[0][1]])]
  const sg: number[] = []
  go.forEach((q, i) => sg.push(i ? sg[i - 1] + Math.hypot(q[0] - go[i - 1][0], q[1] - go[i - 1][1]) / 10 : 0))
  return { odm: ('gk' + w) as Odm, typ: w, O, Z, S, K, B, G, go, sg, k, p, okno, kor, NF, NR, PX, cm, mix, krawedz, top }
}
void TABL

/** punkt górnej powierzchni klapy (środek x), normalna i długość od przedniej krawędzi góry: do panelu i nadruków */
export const poGorze = (b: Bryla) => {
  const { go, sg, Z } = b
  const n = go.length
  const nr = (i: number): P2 => {
    const q = go[Math.max(0, i - 1)]
    const r = go[Math.min(n - 1, i + 1)]
    const d = Math.hypot(r[0] - q[0], r[1] - q[1])
    return [(r[1] - q[1]) / d, (r[0] - q[0]) / d] // [z, y]
  }
  const wg = (k: number, u: number): { p: [number, number]; n: [number, number] } => {
    const [a, c] = [go[k], go[k + 1]]
    const [n0, n1] = [nr(k), nr(k + 1)]
    const m: P2 = [n0[0] + (n1[0] - n0[0]) * u, n0[1] + (n1[1] - n0[1]) * u]
    const l = Math.hypot(...m)
    return { p: [Z(a[0] + (c[0] - a[0]) * u), (a[1] + (c[1] - a[1]) * u) / 10], n: [m[0] / l, m[1] / l] }
  }
  return {
    /** po długości obrysu (cm od przedniej krawędzi góry) */
    s: (s: number) => {
      let k = 0
      while (k < n - 2 && sg[k + 1] < s) k++
      return wg(k, (s - sg[k]) / (sg[k + 1] - sg[k]))
    },
    /** po odległości od czoła na rysunku (mm) → długość obrysu */
    sZr: (zr: number) => {
      let k = 0
      while (k < n - 2 && go[k + 1][0] < zr) k++
      return sg[k] + ((sg[k + 1] - sg[k]) * (zr - go[k][0])) / (go[k + 1][0] - go[k][0])
    },
    koniec: sg[n - 1],
  }
}
