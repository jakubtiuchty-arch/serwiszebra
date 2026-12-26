import * as THREE from 'three'
import { zaokr } from '../zt231/model'
import { Zbior } from '../zd220/skorupa'
import { tab, type P2, type V3 } from './skorupa'

// Narzędzia do opcji fabrycznych ZD620/ZD621 (opcje.ts): moduły o zaokrąglonym obrysie z przodu i wycinanie kawałka obudowy.
// Milimetry rysunku: x od osi, y nad blatem, zr = odległość od czoła w głąb; wynik w centymetrach modelu.

/** [x lub zr, y, promień] w mm */
export type Pkt = [number, number, number?]

/** wypukły wielokąt z zaokrąglonymi rogami, zwężony o d; stała liczba punktów, więc pętle dają się łączyć w płaty */
export const petla = (P: Pkt[], d = 0, NE = 24, NC = 10): P2[] => {
  const n = P.length
  const pole = P.reduce((s, p, i) => { const q = P[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  const zn = Math.sign(pole)
  const kr = P.map((p, i) => { const q = P[(i + 1) % n]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; const m: P2 = [-zn * u[1], zn * u[0]]; return { u, o: [p[0] + m[0] * d, p[1] + m[1] * d] as P2 } })
  const rog = P.map((_, i) => {
    const [a, b] = [kr[(i - 1 + n) % n], kr[i]]
    const w = a.u[0] * b.u[1] - a.u[1] * b.u[0]
    const t = ((b.o[0] - a.o[0]) * b.u[1] - (b.o[1] - a.o[1]) * b.u[0]) / w
    return { k: [a.o[0] + a.u[0] * t, a.o[1] + a.u[1] * t] as P2, a: a.u, b: b.u, fi: Math.acos(Math.max(-1, Math.min(1, a.u[0] * b.u[0] + a.u[1] * b.u[1]))) }
  })
  const luk = rog.map(({ k, a, b, fi }, i) => {
    const r = Math.max(0.02, (P[i][2] ?? 0) - d)
    const t = r * Math.tan(fi / 2)
    const p0: P2 = [k[0] - a[0] * t, k[1] - a[1] * t]
    const m: P2 = [-zn * a[1], zn * a[0]]
    const c: P2 = [p0[0] + m[0] * r, p0[1] + m[1] * r]
    return Array.from({ length: NC + 1 }, (_, j): P2 => { const f = (zn * fi * j) / NC; const [x, y] = [p0[0] - c[0], p0[1] - c[1]]; return j === NC ? [k[0] + b[0] * t, k[1] + b[1] * t] : [c[0] + x * Math.cos(f) - y * Math.sin(f), c[1] + x * Math.sin(f) + y * Math.cos(f)] })
  })
  const w: P2[] = []
  luk.forEach((L, i) => {
    w.push(...L)
    const [a, b] = [L[NC], luk[(i + 1) % n][0]]
    for (let j = 1; j < NE; j++) w.push([a[0] + ((b[0] - a[0]) * j) / NE, a[1] + ((b[1] - a[1]) * j) / NE])
  })
  w.push(w[0])
  return w
}
const miedzy = (A: P2[], B: P2[], f: number) => A.map((a, i): P2 => [a[0] + (B[i][0] - a[0]) * f, a[1] + (B[i][1] - a[1]) * f])

/** linia w widoku z boku [zr, y, promień] jako funkcja zr(y) */
export const linia = (P: Pkt[], n = 16) => tab([...zaokr(P, n)].map(([z, y]): P2 => [y, z]).sort((a, b) => a[0] - b[0]))

export type OpisModulu = {
  /** obrys od przodu i obrys tylnej krawędzi */
  ob: Pkt[]
  tyl?: Pkt[]
  /** czoło i tylna krawędź: zr(y) */
  cz: (y: number) => number
  tz: (y: number) => number
  /** promień krawędzi czoła, cienki rowek obwódki w odległości row od brzegu */
  r: number
  row?: number
  /** szczelina lejkowata: rama na czole, otwór w głębi gl mm */
  szcz?: { rama: Pkt[]; wew: Pkt[]; gl: number }
  /** grubość ścianki: od tyłu widać wnętrze */
  sc?: number
  /** czoło zwrócone do tyłu drukarki */
  odwr?: boolean
}
/** moduł: czoło o krzywiźnie z widoku z boku, zaokrąglone krawędzie, ścianki do tylnej krawędzi; [obudowa, lejek] */
export const modul = (Z: (zr: number) => number, m: OpisModulu): [THREE.BufferGeometry, THREE.BufferGeometry | null] => {
  const s = m.odwr ? -1 : 1
  const v = (L: P2[], gl: number, f = m.cz): V3[] => L.map(([x, y]) => [x / 10, y / 10, Z(f(y) + s * gl)])
  const Q = new Zbior().mat(0)
  const N = 7
  const R = [v(petla(m.tyl ?? m.ob), 0, m.tz)]
  for (let i = N; i >= 0; i--) { const a = ((i / N) * Math.PI) / 2; R.push(v(petla(m.ob, m.r * (1 - Math.sin(a))), m.r * (1 - Math.cos(a)))) }
  if (m.row) for (const [d, g] of [[-0.28, 0], [0, 0.45], [0.28, 0]]) R.push(v(petla(m.ob, m.row + d), g))
  const A = petla(m.ob, m.row ? m.row + 0.28 : m.r)
  const c = A.reduce((q, p) => [q[0] + p[0] / A.length, q[1] + p[1] / A.length], [0, 0]) as P2
  const B = m.szcz ? petla(m.szcz.rama, -0.7) : A.map((): P2 => c)
  const K = 14
  for (let i = 1; i <= K; i++) R.push(v(miedzy(A, B, i / K), 0))
  if (m.sc) {
    const t = m.tyl ?? m.ob
    Q.plat([v(petla(t), 0, m.tz), v(petla(t, m.sc), 0, m.tz), v(petla(m.ob, m.sc), m.sc + 3)])
  }
  Q.plat(R)
  const g = Q.geometria(0.42)
  if (!m.szcz) return [g, null]
  const L = new Zbior().mat(0)
  const { rama, wew, gl } = m.szcz
  L.plat([v(petla(rama, -0.7), 0), v(petla(rama, -0.35), 0.12), v(petla(rama, -0.1), 0.4), v(petla(rama), 0.8), ...[0.33, 0.66, 1].map((f) => v(miedzy(petla(rama), petla(wew), f), 0.8 + (gl - 0.8) * f))])
  return [g, L.geometria(0.42)]
}

/** wypukły słup do wycięcia: |x| < X, przekrój [zr, y] w mm */
export type Slup = { X: number; P: P2[] }
/** siatka bez części leżącej w słupach; M = położenie siatki we współrzędnych drukarki; null = nic do wycięcia */
export const wytnij = (g0: THREE.BufferGeometry, M: THREE.Matrix4, Z: (zr: number) => number, slupy: Slup[]): THREE.BufferGeometry | null => {
  const pl = slupy.map(({ X, P }) => {
    const q = P.map(([a, y]): P2 => [Z(a), y / 10])
    const zn = Math.sign(q.reduce((s, p, i) => { const r = q[(i + 1) % q.length]; return s + p[0] * r[1] - r[0] * p[1] }, 0))
    const w: [number, number, number, number][] = [[1, 0, 0, X / 10], [-1, 0, 0, X / 10]]
    q.forEach((p, i) => { const r = q[(i + 1) % q.length]; const l = Math.hypot(r[0] - p[0], r[1] - p[1]); const [nz, ny] = [(zn * (r[1] - p[1])) / l, (-zn * (r[0] - p[0])) / l]; w.push([0, ny, nz, ny * p[1] + nz * p[0]]) })
    return w
  })
  const g = g0.index ? g0.toNonIndexed() : g0
  const naz = ['position', ...Object.keys(g.attributes).filter((n) => n !== 'position')]
  const at = naz.map((n) => g.attributes[n] as THREE.BufferAttribute)
  const roz = at.map((a) => a.itemSize)
  const e = M.elements
  const odl = (v: number[], p: number[]) => {
    const [x, y, z] = [e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]]
    return p[0] * x + p[1] * y + p[2] * z - p[3]
  }
  let ciete = false
  const bez = (w: number[][], pp: [number, number, number, number][]): number[][][] => {
    const D = pp.map((p) => w.map((v) => odl(v, p)))
    if (D.some((d) => d.every((x) => x > -1e-6))) return [w]
    ciete = true
    const poza: number[][][] = []
    let r = w
    for (const p of pp) {
      const d = r.map((v) => odl(v, p))
      const [we, na]: [number[][], number[][]] = [[], []]
      r.forEach((v, i) => {
        const j = (i + 1) % r.length
        ;(d[i] <= 0 ? we : na).push(v)
        if (d[i] <= 0 !== d[j] <= 0) { const t = d[i] / (d[i] - d[j]); const s = v.map((x, k) => x + (r[j][k] - x) * t); we.push(s); na.push(s) }
      })
      if (na.length > 2) poza.push(na)
      if (we.length < 3) break
      r = we
    }
    return poza
  }
  const wy = naz.map((): number[] => [])
  const h = new THREE.BufferGeometry()
  let ile = 0
  for (const q of g.groups.length ? g.groups : [{ start: 0, count: at[0].count, materialIndex: 0 }]) {
    const od = ile
    for (let i = q.start; i < q.start + Math.min(q.count, at[0].count - q.start); i += 3) {
      const t = [0, 1, 2].map((k) => at.flatMap((a, j) => Array.from({ length: roz[j] }, (_, c) => a.array[(i + k) * roz[j] + c])))
      let W = [t]
      for (const p of pl) W = W.flatMap((w) => bez(w, p))
      for (const w of W) for (let k = 1; k + 1 < w.length; k++) for (const v of [w[0], w[k], w[k + 1]]) { let o = 0; roz.forEach((r, j) => { for (let c = 0; c < r; c++) wy[j].push(v[o + c]); o += r }); ile++ }
    }
    h.addGroup(od, ile - od, q.materialIndex)
  }
  if (!ciete) return null
  naz.forEach((n, j) => h.setAttribute(n, new THREE.Float32BufferAttribute(wy[j], roz[j])))
  if (!g.groups.length) h.clearGroups()
  return h
}
