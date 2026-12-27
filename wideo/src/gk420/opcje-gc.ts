import * as THREE from 'three'
import { boczna, walec, zaokr } from '../zt231/model'
import { wytnij, type Slup } from '../zd62x/opcje-bryly'
import type { Drukarka } from './model'
import { bryla, Zbior, type Bryla, type P2, type V3 } from './skorupa-gc'
import { RW, WN } from './wnetrze-gc'

// Odklejak etykiet (opcja „Label Dispenser”) do GC420d i GC420t: rysunki wymiarowe z instrukcji GC420t (s. 85) i GC420d (s. 83) oraz
// rysunek otwartego odklejaka „Dispenser Option” (GC420t, s. 5). API takie samo jak w opcje-gk.ts. Wymiary w mm rysunku: x od osi,
// y nad blatem, zr od czoła w głąb (ujemne = przed drukarką). Drzwiczki w położeniu zamkniętym.

type Typ = 'd' | 't'
type Pkt = [number, number, number?]
const RAD = Math.PI / 180
/** wersja „d” ma te same drzwiczki, tylko wyżej i bardziej z przodu */
const prz = (P: Pkt[]): Pkt[] => P.map(([a, y, r]) => [a - 1.8, y + 6.9, r])
const BOK: Pkt[] = [[0.2, 75.6], [-2.8, 76.4], [-7.6, 75.4, 1], [-8.4, 74.4, 1], [-6.8, 63.8, 1], [-5.8, 62.6, 1], [0, 61.8], [5, 57.4, 2], [8.9, 55.6, 3.4], [12.7, 59.4, 3.4], [11.4, 63, 3], [13.6, 66.6, 3], [13.2, 71, 3.2], [9.4, 72.2, 3], [5.6, 69.6, 3], [3.4, 72.6, 2]]
const obrys = (zewn: Pkt[], wewn: Pkt[]): Pkt[] => [...zewn, ...[...wewn].reverse()]

const D = {
  d: {
    /** oś obrotu i kąt otwarcia: policzone z dwóch położeń na rysunku; XW = połowa szerokości wnęki */
    H: [6.7, 66.3] as P2, kat: 42.5, X: 58.2, XW: 58.9, dol: 53.4, gora: 83, dz: -0.4,
    przod: [[-1.87, 83], [-3, 84, 0.6], [-4.4, 84], [-7.4, 83.6], [-9.6, 83, 1], [-10.8, 81.5, 1.2], [-9.2, 70.3, 1], [-7.9, 68.7, 1], [-2.8, 68.1]] as Pkt[],
    rant: obrys([[-3, 83.4], [-9.3, 82.6, 1], [-10.4, 81.4, 1], [-8.8, 70.3, 1], [-7.7, 69.2, 0.8], [-2.8, 68.6]], [[-2.9, 81.1], [-6.9, 80.7, 0.8], [-8.1, 79.2, 0.8], [-6.9, 71.9, 0.8], [-6, 70.6, 0.8], [-2.7, 70.3]]),
    bok: prz(BOK), walek: [9.2, 74.05] as P2, czujnik: [-4.7, 83.96] as P2, pret: [0.6, 77.6] as P2,
  },
  t: {
    H: [8.9, 59.4] as P2, kat: 42.5, X: 57.2, XW: 57.7, dol: 46.6, gora: 76.8, dz: 0,
    przod: [[0.2, 76.2], [-1.2, 77.2, 0.6], [-2.8, 77.2], [-6.1, 76.7], [-7.95, 76.2, 1], [-9.1, 74.8, 1.2], [-7.4, 63.2, 1], [-6.1, 61.8, 1], [-0.9, 61.2]] as Pkt[],
    rant: obrys([[-1.2, 76.6], [-7.6, 75.8, 1], [-8.7, 74.7, 1], [-7, 63.2, 1], [-5.9, 62.3, 0.8], [-0.9, 61.8]], [[-1.2, 74.3], [-5.5, 73.9, 0.8], [-6.4, 72.5, 0.8], [-5.4, 65.1, 0.8], [-4.3, 63.8, 0.8], [-1, 63.4]]),
    bok: BOK, walek: [9.6, 68.15] as P2, czujnik: [-3, 77.16] as P2, pret: [2.4, 70.7] as P2,
  },
}
/** promień wałka dociskowego */
const RD = 4.4
/** punkt drzwiczek [zr, y] z położenia zamkniętego przy otwarciu k 0..1 */
const obrot = (typ: Typ, [zr, y]: P2, k: number): P2 => {
  const { H, kat } = D[typ]
  const [c, s] = [Math.cos(kat * k * RAD), Math.sin(kat * k * RAD)]
  const [a, b] = [zr - H[0], y - H[1]]
  return [H[0] + a * c - b * s, H[1] + a * s + b * c]
}

export type StanOdklejaka = { widac?: boolean; /** 0 zamknięte, 1 otwarte drzwiczki */ otwarty?: number }
export type OdklejakGC = {
  g: THREE.Group
  /** grupa drzwiczek z początkiem w osi obrotu; dokładane części: współrzędne świata drukarki minus osDrzwi, położenie zamknięte */
  drzwi: THREE.Group
  /** kąt otwarcia w radianach (drzwi.rotation.x przy otwarty = 1) */
  kat: number
  ustaw: (s: StanOdklejaka | null) => void
}
const GOTOWE = new WeakMap<Drukarka, OdklejakGC>()
/** Odklejak do drukarki d (budowany przy pierwszym użyciu). Bez wywołania ustaw() i po d.zeruj() drukarka jest standardowa. */
export const odklejakGC = (d: Drukarka): OdklejakGC => {
  const jest = GOTOWE.get(d)
  if (jest) return jest
  if (!d.odm.startsWith('gc')) throw new Error('odklejakGC: tylko GC420d i GC420t')
  const typ = d.typ
  const b = d.b as unknown as Bryla
  const { Z } = b
  const Q = D[typ]
  const { X, XW } = Q
  const wy = WN[typ].wal[1]
  const g = new THREE.Group()
  g.visible = false
  d.g.add(g)
  const { obud } = d.mat
  const mat = (color: string, roughness: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...o })
  const stal = mat('#C9CDD1', 0.26, { metalness: 0.95 })
  const wneka = mat('#4A4B49', 0.7)
  const szary = mat('#97978F', 0.6)
  const siatka = (ge: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D) => {
    const s = new THREE.Mesh(ge, m)
    s.castShadow = s.receiveShadow = true
    r.add(s)
    return s
  }
  const lam = (P: Pkt[], n = 6) => zaokr(P.map(([a, y, r]) => [a, y, r ?? 0] as [number, number, number]), n) as P2[]
  /** wycisk profilu [zr, y, promień] między x0 a x1 (mm) */
  const pr = (P: Pkt[], x0: number, x1: number, m: THREE.Material, r: THREE.Object3D, faza = 0.3) =>
    siatka(boczna(zaokr(P.map(([a, y, p]) => [Z(a), y / 10, (p ?? 0) / 10] as [number, number, number]), 6), x0 / 10, x1 / 10, faza / 10), m, r)
  const wal = (r: number, x: number, [zr, y]: P2, m: THREE.Material, rodzic: THREE.Object3D) => siatka(walec(r / 10, -x / 10, x / 10, y / 10, Z(zr), 48, 0.04), m, rodzic)
  /** czoło podstawy: zr w punkcie (x, y) */
  const czolo = (x: number, y: number) => b.O.zc - b.naCzole(x, y, 0).p[2] * 10

  // ── wnęka pod wałkiem: tylna ściana i boki
  {
    const dno = wy - 5.9
    const T = lam([[21.3, dno], [21.1, Q.dol + 13, 3], [17, Q.dol + 4, 5], [9, Q.dol + 0.6, 2], [czolo(0, Q.dol) + 0.4, Q.dol + 0.05]], 8)
    const W = new Zbior()
    W.plat(T.map(([zr, y], i): V3[] => [-XW, -XW / 2, 0, XW / 2, XW].map((x): V3 => [x / 10, y / 10, Z(i === T.length - 1 ? czolo(x, Q.dol) + 0.2 : zr)])))
    siatka(W.geometria(0.6), wneka, g)
    for (const zn of [-1, 1]) {
      const kr = (y0: number, y1: number) => Array.from({ length: 12 }, (_, i): P2 => { const y = y0 + ((y1 - y0) * i) / 11; return [czolo(zn * XW, y) + 0.15, y] })
      const dolny: P2[] = [...T.slice(0, -1), ...kr(Q.dol + 0.05, dno)]
      const gorny: P2[] = [...kr(dno - 0.02, Q.gora), [9, Q.gora], [9, dno - 0.02]]
      for (const P of [dolny, gorny]) {
        const sg = new THREE.ShapeGeometry(new THREE.Shape(P.map(([zr, y]) => new THREE.Vector2(-Z(zr), y / 10))))
        sg.rotateY(Math.PI / 2)
        sg.translate((zn * (XW + 0.03)) / 10, 0, 0)
        siatka(sg, wneka, g)
      }
    }
  }
  // ── krawędź odklejania: płytka przed wałkiem ze stalową listwą
  {
    const na = (P: Pkt[]) => P.map(([a, y, r]): Pkt => [a + Q.dz, wy + y, r])
    pr(na([[-1.2, 4, 0.4], [-0.7, 4.9, 0.4], [1.5, 5.2], [7, 5.6, 0.4], [7.7, 4.9, 0.4], [7, 3.7], [1.5, 3.4], [-0.9, 3.6, 0.3]]), -X + 0.4, X - 0.4, szary, g, 0.15)
    pr(na([[-1.5, 3.5, 0.3], [-1.55, 4.3, 0.4], [-0.8, 5.15, 0.4], [3, 5.55], [3, 4.9], [-0.4, 4.6, 0.3], [-1, 3.5]]), -55.4, 55.4, stal, g, 0.05)
  }

  // ── drzwiczki
  const drzwi = new THREE.Group()
  const [hz, hy] = [Z(Q.H[0]), Q.H[1] / 10]
  drzwi.position.set(0, hy, hz)
  g.add(drzwi)
  const W = new THREE.Group()
  W.position.set(0, -hy, -hz)
  drzwi.add(W)
  const P = lam(Q.przod)
  {
    const n = P.length
    const gr = 1.6
    const wew = P.map((p, i): P2 => {
      const [u, v] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]]
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      return [p[0] - ((v[1] - u[1]) / l) * gr, p[1] + ((v[0] - u[0]) / l) * gr]
    })
    const xs = [-X, -X + 0.3, 0, X - 0.3, X]
    const M = new Zbior()
    M.plat([wew[0], ...P, wew[n - 1]].map(([zr, y]): V3[] => xs.map((x): V3 => [x / 10, y / 10, Z(zr)])))
    siatka(M.geometria(0.7), obud, W)
    const N = new Zbior()
    N.plat(wew.map(([zr, y]): V3[] => xs.map((x): V3 => [x / 10, y / 10, Z(zr)])))
    siatka(N.geometria(0.7), szary, W)
    for (const x of [xs[0], xs[4]]) {
      const E = new Zbior()
      E.plat([P.map(([zr, y]): V3 => [x / 10, y / 10, Z(zr)]), wew.map(([zr, y]): V3 => [x / 10, y / 10, Z(zr)])])
      siatka(E.geometria(0.2), obud, W)
    }
  }
  // boki z ramionami, z zewnątrz obrzeże w kształcie litery C jak na rysunku
  for (const zn of [-1, 1]) {
    const x = (a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
    pr(Q.bok, ...x(X - 3.2, X - 0.7), obud, W, 0.3)
    pr(Q.rant, ...x(X - 1, X - 0.1), obud, W, 0.2)
  }
  // żeberka w poprzek drzwiczek: odklejona etykieta się do nich nie przykleja; na środku jest czujnik
  for (let k = -4; k <= 4; k++) {
    if (!k) continue
    const F = P.filter(([, y]) => y > P[0][1] - 3)
    const wierzch = F.map(([a, y], i): Pkt => {
      const [u, v] = [F[Math.max(0, i - 1)], F[Math.min(F.length - 1, i + 1)]]
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      const h = i === F.length - 1 ? 0.05 : 0.65
      return [a + ((v[1] - u[1]) / l) * h, y - ((v[0] - u[0]) / l) * h]
    })
    pr([...wierzch, ...F.slice().reverse().map(([a, y]): Pkt => [a + 0.5, y - 0.5])], k * 12.4 - 0.45, k * 12.4 + 0.45, obud, W, 0.1)
  }
  // wałek dociskowy, pręt z wieszakami
  wal(RD, 53, Q.walek, mat('#3A3C3E', 0.75, { specularIntensity: 0.4 }), W)
  wal(1.7, X - 1.4, Q.walek, stal, W)
  wal(1.5, X - 2.4, Q.pret, szary, W)
  for (const x of [-26, 0.6, 26]) {
    const [a, y] = Q.pret
    pr([[a - 2.6, y - 2.6, 2.4], [a - 2.8, y + 0.6, 2.4], [a, y + 2.7, 2.4], [a + 2.6, y + 0.6, 2.4], [a + 2, y - 2, 1.4]], x - 0.8, x + 0.8, szary, W, 0.2)
  }
  // ── czujnik pobrania etykiety: okienko z dwiema soczewkami pośrodku, na górnej krawędzi drzwiczek
  {
    const [cz, cy] = Q.czujnik
    const czern = mat('#1A1B1C', 0.45, { clearcoat: 0.3 })
    pr([[cz - 2.5, cy + 0.1], [cz - 2.5, cy + 0.55, 0.3], [cz + 1.9, cy + 0.6, 0.3], [cz + 1.9, cy + 0.1]], -5.4, 5.4, szary, W, 0.12)
    pr([[cz - 2, cy + 0.2], [cz - 2, cy + 0.68], [cz + 1.4, cy + 0.72], [cz + 1.4, cy + 0.2]], -4.7, 4.7, czern, W, 0.08)
    for (const [x, k] of [[-2.2, '#7A2F33'], [2.2, '#2B3A4A']] as [number, string][]) {
      const s = siatka(new THREE.CylinderGeometry(0.135, 0.15, 0.05, 32), mat(k, 0.5, { clearcoat: 0.15, clearcoatRoughness: 0.3 }), W)
      s.position.set(x / 10, (cy + 0.82) / 10, Z(cz - 0.3))
    }
  }

  // ── podstawa: standardowa ścianka z grzebieniem ustępuje wnęce
  const slupy: Slup[] = [
    { X: XW, P: [[-6, Q.dol], [12, Q.dol], [21, Q.dol + 9], [21.2, wy - 5.9], [-6, wy - 5.9]] },
    { X: XW, P: [[-6, wy - 6], [8.9 + Q.dz, wy - 6], [8.9 + Q.dz, wy + 7.4], [-6, wy + 7.4]] },
  ]
  const wyciete: { m: THREE.Mesh; g: THREE.BufferGeometry; w: THREE.BufferGeometry }[] = []
  d.g.updateMatrixWorld(true)
  const odw = d.g.matrixWorld.clone().invert()
  d.baza.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return
    for (let r: THREE.Object3D | null = m; r; r = r.parent) if (r === d.w.wal || r === d.w.prowL || r === d.w.prowP) return
    const w = wytnij(m.geometry, odw.clone().multiply(m.matrixWorld), Z, slupy)
    if (w) wyciete.push({ m, g: m.geometry, w })
  })
  const kat = Q.kat * RAD
  const ustaw = (s: StanOdklejaka | null) => {
    const widac = !!s && s.widac !== false
    g.visible = widac
    for (const c of wyciete) c.m.geometry = widac ? c.w : c.g
    drzwi.rotation.x = kat * Math.max(0, Math.min(1, s?.otwarty ?? 0))
  }
  ;(d as unknown as { poZeruj?: (() => void)[] }).poZeruj?.push(() => ustaw(null))
  const wynik: OdklejakGC = { g, drzwi, kat, ustaw }
  GOTOWE.set(d, wynik)
  return wynik
}

export type MiejscaOdklejaka = Record<'krawedz' | 'osDrzwi' | 'czujnik' | 'czujnikOtw' | 'walek' | 'walekOtw' | 'drzwi' | 'drzwiOtw' | 'wylotPodkladu', V3>
const OSIE: Partial<Record<Typ, (zr: number) => number>> = {}
const osZ = (typ: Typ) => (OSIE[typ] ??= bryla(typ).Z)
/** miejsca do kamer i podpisów (cm, świat): krawędź odklejania, oś obrotu, czujnik, wałek dociskowy, środek drzwiczek, szczelina podkładu */
export const miejscaOdklejaka = (typ: Typ): MiejscaOdklejaka => {
  const Z = osZ(typ)
  const Q = D[typ]
  const wy = WN[typ].wal[1]
  const V = ([zr, y]: P2): V3 => [0, y / 10, Z(zr)]
  const sr: P2 = typ === 'd' ? [-10, 76] : [-8.3, 69]
  return {
    krawedz: V([-1.4 + Q.dz, wy + 4.9]), osDrzwi: V(Q.H),
    czujnik: V(Q.czujnik), czujnikOtw: V(obrot(typ, Q.czujnik, 1)), walek: V(Q.walek), walekOtw: V(obrot(typ, Q.walek, 1)),
    drzwi: V(sr), drzwiOtw: V(obrot(typ, sr, 1)), wylotPodkladu: V(typ === 'd' ? [0.6, 56.8] : [0.6, 50.2]),
  }
}
/**
 * Drogi [z, y] w cm od wałka drukarki na zewnątrz, do torPrzez z etykiety-gc.ts (punkt numer 2 = krawędź odklejania, s = 0):
 * etykieta = odklejona etykieta nad drzwiczkami; podklad = podkład przy zamkniętych drzwiczkach (za krawędź, między wałkami, wylotem
 * pod drzwiczkami); podkladOtw = zakładanie przy otwartych drzwiczkach.
 */
export const toryOdklejaka = (typ: Typ): Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]> => {
  const Z = osZ(typ)
  const [wz, wy] = WN[typ].wal
  const g = wy + RW + 0.45
  const p: P2[] = [[wz + 0.4, g], [wz - 2, g - 0.05]]
  const T: Record<Typ, Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]>> = {
    d: {
      etykieta: [...p, [-1.7, 89.1], [-12, 86.4], [-21, 83.4], [-33, 78]],
      podklad: [...p, [-2.1, 89], [-2.6, 87.6], [-1.2, 85.9], [11.4, 77.8], [14, 74], [11.8, 68], [6, 61.5], [1.5, 57.6], [-6, 51.6], [-17, 34], [-28, 11], [-46, 0.8]],
      podkladOtw: [...p, [-2.1, 89], [-2.6, 87.6], [0.2, 83], [8.2, 77], [10, 72], [9, 64], [4.6, 58.2], [1.5, 55.4], [-5, 50.4], [-14, 33], [-25, 10], [-46, 0.8]],
    },
    t: {
      etykieta: [...p, [-1.3, 83.2], [-11.4, 80.4], [-20, 77.6], [-32, 72.4]],
      podklad: [...p, [-1.7, 83.1], [-2.2, 81.7], [-0.8, 80], [11.8, 71.9], [14.4, 68.1], [12.2, 62], [6.4, 55], [1.6, 50.9], [-6, 45], [-17, 28], [-27, 8], [-45, 0.8]],
      podkladOtw: [...p, [-1.7, 83.1], [-2.2, 81.7], [0.6, 77.2], [8.6, 71.2], [10.4, 66], [9.4, 58], [5, 51.6], [1.6, 48.8], [-5, 43.6], [-14, 27], [-24, 8], [-45, 0.8]],
    },
  }
  const w = {} as Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]>
  for (const k of Object.keys(T[typ]) as (keyof typeof w)[]) w[k] = T[typ][k].map(([zr, y]): P2 => [Z(zr), y / 10])
  return w
}
