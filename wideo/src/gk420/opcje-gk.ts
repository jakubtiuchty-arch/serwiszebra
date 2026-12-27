import * as THREE from 'three'
import { boczna, walec, zaokr } from '../zt231/model'
import { wytnij, type Slup } from '../zd62x/opcje-bryly'
import type { Drukarka } from './model'
import { bryla, Zbior, type Bryla, type P2, type V3 } from './skorupa-gk'

// Odklejak etykiet (opcja „Label Dispenser”) do GK420d i GK420t: rysunki wymiarowe z instrukcji GK420d (s. 95) i GX420t/GX430t
// (s. 117). Wymiary w mm rysunku: x od osi, y nad blatem, zr od czoła w głąb (ujemne = przed drukarką). Drzwiczki w położeniu zamkniętym.

type Typ = 'd' | 't'
type Pkt = [number, number, number?]
const RAD = Math.PI / 180

const D = {
  d: {
    /** oś obrotu i kąt otwarcia: z dwóch położeń na rysunku */
    H: [6.5, 41] as P2, kat: 77.5, X: 56.7,
    wyc: [[-9, 24.9], [13, 24.9], [21, 44], [20, 66], [9, 73.6], [-9, 73.6]] as P2[],
    tyl: [[8.6, 73.4], [19.4, 66, 3], [20.6, 57, 6], [20.2, 44, 8], [16.4, 33, 8], [12.4, 24.9]] as Pkt[],
    krawedz: [[-2.7, 74.1, 0.5], [-2.1, 74.9, 0.5], [0.3, 75], [5.4, 76.1, 0.4], [6.2, 75.2, 0.4], [5.8, 73.2], [0.4, 71.6], [-2.2, 73.3, 0.4]] as Pkt[],
    /** zewnętrzna powierzchnia drzwiczek od górnej krawędzi do dołu */
    przod: [[-4.2, 73.3], [-5.1, 73.2, 0.4], [-5.8, 71.8, 1], [-11.1, 67.1, 3], [-12.3, 64.6, 3], [-11.7, 62.3, 2], [-10.3, 59.8, 2], [-8.3, 58.7, 1.5], [-6.7, 59], [0.6, 57.1, 0.6], [1.3, 47]] as Pkt[],
    bok: [[-4.2, 73.3], [-3.1, 70.9], [-0.2, 69.2], [3.6, 69.5, 1], [8.1, 65.3], [15.1, 65, 3], [17, 58, 4], [13.4, 48], [10.4, 40.4, 3], [6.5, 37.6, 3], [3, 41, 2], [1.6, 47], [1, 57.2], [-6.7, 59.4], [-11.4, 62.5, 2], [-11.9, 64.8, 2], [-10.6, 67, 2], [-5.6, 71.6]] as Pkt[],
    walce: [{ o: [-5.35, 64.6] as P2, r: 4.5, x: 52, c: '#8B9196' }, { o: [12.7, 61.6] as P2, r: 4.9, x: 51, c: '#23262A' }],
    /** odcinek z żeberkami: numery punktów powierzchni */
    zebra: [[-5.9, 71.9], [-11.2, 67.2], [-12.4, 64.6], [-11.8, 62.2]] as P2[], podz: 5.07,
    czujnik: [-8.45, 69.45] as P2, nachyl: Math.atan2(4.7, 5.3),
    dol: 24.9, szczelina: [34.8, 39.6] as P2, gora: 46.2,
  },
  t: {
    H: [10.8, 45] as P2, kat: 84.4, X: 57.1,
    wyc: [[-9, 43.2], [17, 43.2], [25, 51], [25, 69.6], [4, 73.8], [-9, 73.8]] as P2[],
    tyl: [[5, 73.6], [24.4, 69.4, 3], [25.4, 58, 6], [22, 48.6, 5], [14, 43.2]] as Pkt[],
    krawedz: [[-1.4, 75, 0.5], [-0.8, 75.8, 0.5], [2, 75.9], [6.4, 76.6, 0.4], [7.2, 75.6, 0.4], [5, 73.7], [0.4, 73.4], [-1, 74.2, 0.4]] as Pkt[],
    przod: [[0.6, 73.4], [-0.2, 73.3, 0.5], [-7.8, 70.6, 0.8], [-7.3, 62.2, 0.8], [-6.7, 61.7, 0.5], [1.4, 60, 0.5], [2.6, 47.4]] as Pkt[],
    bok: [[0.6, 73], [4, 71.6], [10, 70.2, 2], [21, 69, 4], [23, 60, 5], [17.6, 52, 4], [14, 44, 3], [9.6, 42.6, 2], [5, 46.8, 2], [3, 47.6], [1.8, 60], [-6.6, 62.2], [-7.2, 70.4]] as Pkt[],
    walce: [{ o: [-2.4, 66.4] as P2, r: 3.6, x: 52, c: '#8B9196' }, { o: [16.8, 63] as P2, r: 5.4, x: 51, c: '#23262A' }],
    zebra: [[-0.6, 73.3], [-7.6, 70.8]] as P2[], podz: 5,
    czujnik: [-4.2, 71.98] as P2, nachyl: Math.atan2(2.7, 7.6),
    dol: 0, szczelina: [43.2, 47.4] as P2, gora: 0,
  },
}
/** punkt drzwiczek [zr, y] z położenia zamkniętego przy otwarciu k 0..1 */
const obrot = (typ: Typ, [zr, y]: P2, k: number): P2 => {
  const { H, kat } = D[typ]
  const [c, s] = [Math.cos(kat * k * RAD), Math.sin(kat * k * RAD)]
  const [a, b] = [zr - H[0], y - H[1]]
  return [H[0] + a * c - b * s, H[1] + a * s + b * c]
}

export type StanOdklejaka = { widac?: boolean; /** 0 zamknięte, 1 otwarte drzwiczki */ otwarty?: number }
export type OdklejakGK = {
  g: THREE.Group
  /** grupa drzwiczek z początkiem w osi obrotu; dokładane części: współrzędne świata drukarki minus osDrzwi, położenie zamknięte */
  drzwi: THREE.Group
  /** kąt otwarcia w radianach (drzwi.rotation.x przy otwarty = 1) */
  kat: number
  ustaw: (s: StanOdklejaka | null) => void
}
const GOTOWE = new WeakMap<Drukarka, OdklejakGK>()
/** Odklejak do drukarki d (budowany przy pierwszym użyciu). Bez wywołania ustaw() i po d.zeruj() drukarka jest standardowa. */
export const odklejakGK = (d: Drukarka): OdklejakGK => {
  const jest = GOTOWE.get(d)
  if (jest) return jest
  if (!d.odm.startsWith('gk')) throw new Error('odklejakGK: tylko GK420d i GK420t')
  const typ = d.typ
  const b = d.b as unknown as Bryla
  const { Z } = b
  const Q = D[typ]
  const X = Q.X
  const g = new THREE.Group()
  g.visible = false
  d.g.add(g)
  const { obud } = d.mat
  const mat = (color: string, roughness: number, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...o })
  const stal = mat('#C9CDD1', 0.26, { metalness: 0.95 })
  const wnetrze = mat('#1B1E22', 0.55, { clearcoat: 0.12, clearcoatRoughness: 0.5 })
  const ciemny = mat('#2B3036', 0.45, { clearcoat: 0.2, clearcoatRoughness: 0.3 })
  const mrok = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })
  const siatka = (ge: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D) => {
    const s = new THREE.Mesh(ge, m)
    s.castShadow = s.receiveShadow = true
    r.add(s)
    return s
  }
  /** wycisk profilu [zr, y, promień] między x0 a x1 (mm) */
  const pr = (P: Pkt[], x0: number, x1: number, m: THREE.Material, r: THREE.Object3D, faza = 0.3) =>
    siatka(boczna(zaokr(P.map(([a, y, p]) => [Z(a), y / 10, (p ?? 0) / 10] as [number, number, number]), 6), x0 / 10, x1 / 10, faza / 10), m, r)
  const wal = (r: number, x: number, [zr, y]: P2, m: THREE.Material, rodzic: THREE.Object3D) => siatka(walec(r / 10, -x / 10, x / 10, y / 10, Z(zr), 48, 0.04), m, rodzic)
  /** przednia powierzchnia podstawy na środku: zr dla wysokości y */
  const czolo = (() => {
    const L = b.p.R.map((r): P2 => [r[0][1], r[0][2]]).sort((u, v) => u[0] - v[0])
    return (y: number) => {
      let i = 0
      while (i < L.length - 2 && L[i + 1][0] < y) i++
      const [u, v] = [L[i], L[i + 1]]
      return u[1] + (v[1] - u[1]) * Math.max(0, Math.min(1, (y - u[0]) / (v[0] - u[0] || 1)))
    }
  })()

  // ── wnęka: tylna ściana, boki
  const T = zaokr(Q.tyl.map(([a, y, r]) => [a, y, r ?? 0] as [number, number, number]), 8) as P2[]
  {
    const W = new Zbior()
    W.plat(T.map(([zr, y]): V3[] => [-X, 0, X].map((x): V3 => [x / 10, y / 10, Z(zr)])))
    siatka(W.geometria(0.6), wnetrze, g)
    const yd = T[T.length - 1][1]
    const yg = T[0][1]
    const przod = Array.from({ length: 14 }, (_, i): P2 => { const y = yd + ((yg - 0.4 - yd) * i) / 13; return [czolo(y) + 0.25, y] })
    for (const x of [-X - 0.05, X + 0.05]) {
      const sg = new THREE.ShapeGeometry(new THREE.Shape([...T, ...przod].map(([zr, y]) => new THREE.Vector2(-Z(zr), y / 10))))
      sg.rotateY(Math.PI / 2)
      sg.translate(x / 10, 0, 0)
      siatka(sg, wnetrze, g)
    }
  }
  // ── krawędź odklejania: płytka przed wałkiem ze stalową listwą
  pr(Q.krawedz, -X, X, ciemny, g, 0.15)
  {
    const [a, c] = [Q.krawedz[0], Q.krawedz[1]]
    pr([[a[0] - 0.35, a[1] - 0.6, 0.3], [a[0] - 0.3, a[1] + 0.3, 0.4], [c[0] - 0.1, c[1] + 0.25, 0.4], [c[0] + 3.4, c[1] + 0.35], [c[0] + 3.4, c[1] - 0.3], [a[0] + 1, a[1] - 0.6]], -55.6, 55.6, stal, g, 0.05)
  }
  // ── dolna listwa ze szczeliną na podkład (d); w wersji t podkład wychodzi pod drzwiczkami
  if (typ === 'd') {
    const pas = (y0: number, y1: number, x0: number, x1: number) => {
      const yy = Array.from({ length: 7 }, (_, i) => y0 + ((y1 - y0) * i) / 6)
      pr([...yy.map((y): Pkt => [czolo(y) + 0.1, y]), ...yy.slice().reverse().map((y): Pkt => [czolo(y) + 2.2, y])], x0, x1, obud, g, 0.15)
    }
    pas(Q.dol, Q.szczelina[0], -X, X)
    pas(Q.szczelina[1], Q.gora, -X, X)
    for (const zn of [-1, 1]) pas(Q.szczelina[0] - 0.2, Q.szczelina[1] + 0.2, zn < 0 ? -X : 53.9, zn < 0 ? -53.9 : X)
  }

  // ── drzwiczki
  const drzwi = new THREE.Group()
  const [hz, hy] = [Z(Q.H[0]), Q.H[1] / 10]
  drzwi.position.set(0, hy, hz)
  g.add(drzwi)
  const W = new THREE.Group()
  W.position.set(0, -hy, -hz)
  drzwi.add(W)
  {
    const P = zaokr(Q.przod.map(([a, y, r]) => [a, y, r ?? 0] as [number, number, number]), 6) as P2[]
    const n = P.length
    const gr = 1.5
    const wew = P.map((p, i): P2 => {
      const [u, v] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]]
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      return [p[0] - ((v[1] - u[1]) / l) * gr, p[1] + ((v[0] - u[0]) / l) * gr]
    })
    const M = new Zbior()
    const xs = [-X + 0.4, -X + 0.7, 0, X - 0.7, X - 0.4]
    M.plat([wew[0], ...P, wew[n - 1]].map(([zr, y]): V3[] => xs.map((x): V3 => [x / 10, y / 10, Z(zr)])))
    siatka(M.geometria(0.7), obud, W)
    const N = new Zbior()
    N.plat(wew.map(([zr, y]): V3[] => xs.map((x): V3 => [x / 10, y / 10, Z(zr)])))
    siatka(N.geometria(0.7), ciemny, W)
    // zaślepki grubości na bokach
    for (const x of [xs[0], xs[4]]) {
      const E = new Zbior()
      E.plat([P.map(([zr, y]): V3 => [x / 10, y / 10, Z(zr)]), wew.map(([zr, y]): V3 => [x / 10, y / 10, Z(zr)])])
      siatka(E.geometria(0.2), obud, W)
    }
  }
  // żeberka: etykieta nie przykleja się do drzwiczek; środek zostaje wolny dla czujnika
  for (let k = 0; k < 22; k++) {
    const x = (k - 10.5) * Q.podz
    const L = Q.zebra
    const wierzch = L.map(([a, y], i): Pkt => {
      const [u, v] = [L[Math.max(0, i - 1)], L[Math.min(L.length - 1, i + 1)]]
      const l = Math.hypot(v[0] - u[0], v[1] - u[1])
      const h = i === L.length - 1 ? 0.1 : 0.7
      return [a + ((v[1] - u[1]) / l) * h, y - ((v[0] - u[0]) / l) * h, 0.6]
    })
    pr([...wierzch, ...L.slice().reverse().map(([a, y]): Pkt => [a + 0.7, y - 0.4])], x - 0.45, x + 0.45, obud, W, 0.12)
  }
  for (const zn of [-1, 1]) pr(Q.bok, zn < 0 ? -X + 0.6 : X - 3.4, zn < 0 ? -X + 3.4 : X - 0.6, ciemny, W, 0.3)
  Q.walce.forEach(({ o, r, x, c }, i) => {
    wal(r, x, o, mat(c, i ? 0.8 : 0.5, i ? { specularIntensity: 0.4 } : { clearcoat: 0.25, clearcoatRoughness: 0.4 }), W)
    wal(1.7, X - 1.2, o, stal, W)
  })
  // ── czujnik pobrania etykiety: okienko w górnej pochyłej części drzwiczek
  {
    const okno = (sx: number, sz: number, h: number, gr: number, m: THREE.Material) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(sx / 10, gr / 10, sz / 10), m)
      const a = Q.nachyl
      // normalna pochyłej powierzchni: w górę i do przodu
      const [nz, ny] = [-Math.sin(a), Math.cos(a)]
      o.position.set(0, (Q.czujnik[1] + ny * (h - gr / 2)) / 10, Z(Q.czujnik[0] + nz * (h - gr / 2)))
      o.rotation.x = a
      o.receiveShadow = true
      W.add(o)
    }
    okno(4, 4.4, 0.5, 1.4, wnetrze)
    okno(3.3, 3.7, 0.56, 1, mrok)
    okno(2.7, 3, 0.66, 0.8, mat('#6E3A3E', 0.12, { clearcoat: 1, clearcoatRoughness: 0.05 }))
  }

  // ── podstawa: standardowa ścianka z wylotem ustępuje wnęce
  const slupy: Slup[] = [{ X, P: Q.wyc }]
  const wyciete: { m: THREE.Mesh; g: THREE.BufferGeometry; w: THREE.BufferGeometry }[] = []
  d.g.updateMatrixWorld(true)
  const odw = d.g.matrixWorld.clone().invert()
  d.baza.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return
    for (let r: THREE.Object3D | null = m; r; r = r.parent) if (r === d.w.wal) return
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
  const wynik: OdklejakGK = { g, drzwi, kat, ustaw }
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
  const V = ([zr, y]: P2): V3 => [0, y / 10, Z(zr)]
  const sr: P2 = typ === 'd' ? [-10, 65] : [-7.6, 66]
  return {
    krawedz: V([Q.krawedz[0][0], Q.krawedz[1][1]]), osDrzwi: V(Q.H),
    czujnik: V(Q.czujnik), czujnikOtw: V(obrot(typ, Q.czujnik, 1)), walek: V(Q.walce[1].o), walekOtw: V(obrot(typ, Q.walce[1].o, 1)),
    drzwi: V(sr), drzwiOtw: V(obrot(typ, sr, 1)), wylotPodkladu: V([typ === 'd' ? 4.4 : 3, (Q.szczelina[0] + Q.szczelina[1]) / 2]),
  }
}
/**
 * Drogi [z, y] w cm od wałka drukarki na zewnątrz, do torPrzez z etykiety-gk.ts (punkt numer 2 = krawędź odklejania, s = 0):
 * etykieta = odklejona etykieta nad drzwiczkami; podklad = podkład przy zamkniętych drzwiczkach (za krawędź, między wałkami, wylotem
 * pod drzwiczkami); podkladOtw = zakładanie przy otwartych drzwiczkach.
 */
export const toryOdklejaka = (typ: Typ): Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]> => {
  const Z = osZ(typ)
  const T: Record<Typ, Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]>> = {
    d: {
      etykieta: [[14.4, 78.85], [11.2, 78.8], [-2.3, 75.4], [-13.4, 72.6], [-20, 70.4], [-32, 65.6]],
      podklad: [[14.4, 78.85], [11.2, 78.8], [-2.8, 75.3], [-3.3, 74.2], [-1.6, 72.8], [5.6, 67.6], [12.7, 66.6], [18, 64], [18.4, 58], [15.6, 47], [10, 39.6], [4.4, 37.2], [-5, 32.6], [-18, 17], [-28, 4], [-46, 0.8]],
      podkladOtw: [[14.4, 78.85], [11.2, 78.8], [-2.8, 75.3], [-3.3, 74], [-1.4, 70], [4, 58], [8, 47], [8, 40.6], [4.4, 37.2], [-5, 31.4], [-18, 16], [-28, 4], [-46, 0.8]],
    },
    t: {
      etykieta: [[44.4, 90.35], [40.6, 90.2], [-1, 76.2], [-9.4, 73], [-16, 70.6], [-28, 65]],
      podklad: [[44.4, 90.35], [40.6, 90.2], [-1.5, 76.1], [-2, 75], [-0.4, 73.2], [8, 70.2], [16.8, 69], [22.6, 65], [22.8, 59], [17, 51.6], [10, 47.2], [3, 45.2], [-5, 41], [-18, 24], [-30, 6], [-50, 0.8]],
      podkladOtw: [[44.4, 90.35], [40.6, 90.2], [-1.5, 76.1], [-2, 74.8], [0, 70], [5, 60], [8.4, 51], [7, 46.6], [3, 44.6], [-1, 41.8], [-3, 34], [-9, 20], [-20, 5], [-50, 0.8]],
    },
  }
  const w = {} as Record<'etykieta' | 'podklad' | 'podkladOtw', P2[]>
  for (const k of Object.keys(T[typ]) as (keyof typeof w)[]) w[k] = T[typ][k].map(([zr, y]): P2 => [Z(zr), y / 10])
  return w
}
