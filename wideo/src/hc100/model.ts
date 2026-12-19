import * as THREE from 'three'
import { mergeVertices, toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Model Zebry HC100 w centymetrach: x w prawo, y w górę, z do przodu (szczelina wydruku). Wymiary z instrukcji Zebry
// (127 × 178 × 242 mm), proporcje z rysunków instrukcji 61207L-003 i oficjalnych filmów Zebry (hc100-02features,
// -05cart, -07cleaning, -08eject). Panel: obrys z rysunku „Figure 3 • Control Panel Lights”.

export const W = 12.7
export const ZOLTY = '#FFC21A'
export const POMARANCZ = '#FF7A12'
export const ZIELEN = '#35C35A'

// ───────────────────────── profil boczny ─────────────────────────

type P2 = { z: number; y: number }
const bez = (a: P2, b: P2, c: P2, d: P2, n: number): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / n
    const u = 1 - t
    const f = (p: 'z' | 'y') => u * u * u * a[p] + 3 * u * u * t * b[p] + 3 * u * t * t * c[p] + t * t * t * d[p]
    return { z: f('z'), y: f('y') }
  })
const lin = (a: P2, b: P2, n: number): P2[] => Array.from({ length: n }, (_, i) => ({ z: a.z + ((b.z - a.z) * i) / n, y: a.y + ((b.y - a.y) * i) / n }))

const surowy: P2[] = [
  ...lin({ z: 12.0, y: 1.2 }, { z: 12.1, y: 10.6 }, 60),
  ...bez({ z: 12.1, y: 10.6 }, { z: 12.14, y: 13.9 }, { z: 9.7, y: 15.5 }, { z: 5.6, y: 15.97 }, 90),
  ...lin({ z: 5.6, y: 15.97 }, { z: -9.4, y: 17.5 }, 110),
  ...bez({ z: -9.4, y: 17.5 }, { z: -11.2, y: 17.66 }, { z: -12.1, y: 16.9 }, { z: -12.1, y: 15.0 }, 24),
  ...lin({ z: -12.1, y: 15.0 }, { z: -11.9, y: 2.0 }, 60),
  ...bez({ z: -11.9, y: 2.0 }, { z: -11.9, y: 1.2 }, { z: -11.5, y: 0.75 }, { z: -10.7, y: 0.7 }, 12),
  ...lin({ z: -10.7, y: 0.7 }, { z: 10.9, y: 0.05 }, 60),
  ...bez({ z: 10.9, y: 0.05 }, { z: 11.6, y: 0.03 }, { z: 12.0, y: 0.5 }, { z: 12.0, y: 1.2 }, 12),
]
const PROFIL = (() => {
  const n = surowy.length
  const s = [0]
  for (let i = 1; i <= n; i++) s.push(s[i - 1] + Math.hypot(surowy[i % n].z - surowy[i - 1].z, surowy[i % n].y - surowy[i - 1].y))
  const N = surowy.map((_, i) => {
    const a = surowy[(i - 1 + n) % n]
    const b = surowy[(i + 1) % n]
    const d = Math.hypot(b.z - a.z, b.y - a.y)
    const tz = (b.z - a.z) / d
    const ty = (b.y - a.y) / d
    return { z: ty, y: -tz } // na zewnątrz (obieg: przodem w górę, wierzchem do tyłu)
  })
  return { p: surowy, s, N, L: s[n] }
})()
/** punkt, normalna i styczna na profilu dla długości łuku s (od dołu przodu w górę) */
export const naProfilu = (s: number) => {
  const n = PROFIL.p.length
  let i = 0
  while (i < n - 1 && PROFIL.s[i + 1] < s) i++
  const f = Math.min(1, Math.max(0, (s - PROFIL.s[i]) / (PROFIL.s[i + 1] - PROFIL.s[i])))
  const a = PROFIL.p[i]
  const b = PROFIL.p[(i + 1) % n]
  const na = PROFIL.N[i]
  const nb = PROFIL.N[(i + 1) % n]
  let nz = na.z + (nb.z - na.z) * f
  let ny = na.y + (nb.y - na.y) * f
  const d = Math.hypot(nz, ny)
  nz /= d
  ny /= d
  return { z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, nz, ny, tz: -ny, ty: nz }
}
const sDla = (war: (p: P2) => boolean) => PROFIL.s[PROFIL.p.findIndex(war)]
export const S_SZCZELINA = sDla((p) => p.y > 11.35) // szczelina wydruku
export const S_DOL = sDla((p) => p.y > 8.7) // dolna krawędź szarej wargi
export const S_OTW = sDla((p) => p.z < 4.2 && p.y > 15) // przedni koniec gniazda kasety
export const S_SPOINA = S_OTW + 0.95 // podział: pokrywa / listwy
export const S_OTW_T = sDla((p) => p.z < -9.9 && p.y > 15)
export const S_TYL = sDla((p) => p.z < -11.0 && p.y > 15)
export const S_PANEL = S_SZCZELINA + 4.55 // środek panelu
export const GNIAZDO = 2.42 // pół szerokości gniazda

// ───────────────────────── geometria pomocnicza ─────────────────────────

/** Płaską bryłę (x, s, h) nakłada na profil: s biegnie po łuku, h na zewnątrz. */
const wygnij = (g0: THREE.BufferGeometry, maks = 0.45, kat = 0.6) => {
  let g = g0.index ? g0.toNonIndexed() : g0
  g.deleteAttribute('normal')
  g = toCreasedNormals(mergeVertices(g, 1e-4), kat)
  g = new TessellateModifier(maks, 26).modify(g)
  const a = g.attributes.position as THREE.BufferAttribute
  const n = g.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i < a.count; i++) {
    const p = naProfilu(a.getY(i))
    const h = a.getZ(i)
    const ns = n.getY(i)
    const nh = n.getZ(i)
    a.setXYZ(i, a.getX(i), p.y + p.ny * h, p.z + p.nz * h)
    n.setXYZ(i, n.getX(i), ns * p.ty + nh * p.ny, ns * p.tz + nh * p.nz)
  }
  return g
}
const bryla = (sh: THREE.Shape | THREE.Shape[], gr: number, faza = 0.08, seg = 24) => {
  const g = new THREE.ExtrudeGeometry(sh, { depth: gr, bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 3, curveSegments: seg })
  return g
}
const prost = (x0: number, y0: number, x1: number, y1: number, r: [number, number, number, number]) => {
  // promienie rogów: lewy-dół, prawy-dół, prawa-góra, lewa-góra
  const s = new THREE.Shape()
  s.moveTo(x0 + r[0], y0)
  s.lineTo(x1 - r[1], y0)
  if (r[1]) s.absarc(x1 - r[1], y0 + r[1], r[1], -Math.PI / 2, 0, false)
  s.lineTo(x1, y1 - r[2])
  if (r[2]) s.absarc(x1 - r[2], y1 - r[2], r[2], 0, Math.PI / 2, false)
  s.lineTo(x0 + r[3], y1)
  if (r[3]) s.absarc(x0 + r[3], y1 - r[3], r[3], Math.PI / 2, Math.PI, false)
  s.lineTo(x0, y0 + r[0])
  if (r[0]) s.absarc(x0 + r[0], y0 + r[0], r[0], Math.PI, Math.PI * 1.5, false)
  return s
}

// obrys panelu (px z rysunku instrukcji, środek 0,0, oś y w dół); a = odsunięcie do środka
export const obrysPanelu = (a = 0): [string, ...number[]][] => {
  const X = 168 - a
  const G = -100 + a
  const D = 100 - a
  const m = 1 - a / 260
  return [
    ['M', -X, -22],
    ['C', -X, -22 - 52 * m, -108 * m, G, 0, G],
    ['C', 108 * m, G, X, -22 - 52 * m, X, -22],
    ['L', X, 34],
    ['C', X, 34 + 50 * m, 108 * m, D, 0, D],
    ['C', -108 * m, D, -X, 34 + 50 * m, -X, 34],
    ['Z'],
  ]
}
export const obrysSvg = (a = 0) => obrysPanelu(a).map((k) => k[0] + k.slice(1).join(' ')).join(' ')
const PX = 6.35 / 336 // cm na px rysunku
const ksztalt = (kom: [string, ...number[]][], dy: number, Kl: typeof THREE.Shape | typeof THREE.Path = THREE.Shape) => {
  const s = new Kl()
  const x = (v: number) => v * PX
  const y = (v: number) => dy - v * PX
  for (const k of kom) {
    const [c, ...v] = k
    if (c === 'M') s.moveTo(x(v[0]), y(v[1]))
    if (c === 'L') s.lineTo(x(v[0]), y(v[1]))
    if (c === 'C') s.bezierCurveTo(x(v[0]), y(v[1]), x(v[2]), y(v[3]), x(v[4]), y(v[5]))
  }
  return s as THREE.Shape
}

// ───────────────────────── opaska ─────────────────────────

export const OPASKA_DL = 27.9 // Z-Band Direct: 11 cali
export const OPASKA_SZ = 2.54
export type Wzor = 'dobra' | 'blada' | 'ucieta' | 'adres' | 'pusta'

const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 67; i++) {
    x = (x * 31 + 17) % 101
    w.push(1 + (x % 4))
  }
  return w
})()
/** Rysuje opaskę w skali px/cm; x = 0 to krawędź wiodąca (wychodzi pierwsza). */
export const rysujOpaske = (c: CanvasRenderingContext2D, sk: number, wzor: Wzor, przes = 2.54 + 0.35) => {
  const L = OPASKA_DL * sk
  const H = OPASKA_SZ * sk
  c.fillStyle = '#FCFCFA'
  c.fillRect(0, 0, L, H)
  if (wzor === 'pusta') return
  const blada = wzor === 'blada'
  const tusz = blada ? 'rgba(30,34,40,0.36)' : '#15181D'
  c.save()
  if (wzor === 'ucieta') {
    c.beginPath()
    c.rect(2.54 * sk, 0, L, H)
    c.clip()
  }
  c.fillStyle = tusz
  c.textBaseline = 'alphabetic'
  const f = (w: number, s: number) => `${w} ${s * sk}px InterHC, Inter, Arial, sans-serif`
  const x0 = przes * sk
  if (wzor === 'adres') {
    c.font = f(700, 1.12)
    c.fillText('serwis-zebry.pl', x0, 1.62 * sk)
  } else {
    c.font = f(700, 0.78)
    c.fillText('PACJENT TESTOWY', x0, 0.98 * sk)
    c.font = f(500, 0.46)
    c.fillText('ur. 12.04.1968   oddział 3', x0, 1.62 * sk)
    c.fillText('nr 004217', x0, 2.2 * sk)
  }
  // kod kreskowy
  const kx = x0 + (wzor === 'adres' ? 9.1 : 7.9) * sk
  const suma = KRESKI.reduce((a, b) => a + b, 0)
  const j = (4.6 * sk) / suma
  let x = kx
  KRESKI.forEach((w, i) => {
    if (i % 2 === 0) c.fillRect(x, 0.42 * sk, w * j, 1.72 * sk)
    x += w * j
  })
  if (blada) {
    // wypalone / zabrudzone miejsca: podłużne przerwy wzdłuż ruchu opaski
    c.fillStyle = '#FCFCFA'
    for (const [y, h] of [
      [0.62, 0.1],
      [1.3, 0.16],
      [1.9, 0.07],
    ])
      c.fillRect(0, y * sk, L, h * sk)
  }
  c.restore()
  // nacięcia zabezpieczające przy klejonym końcu
  c.strokeStyle = 'rgba(120,130,140,0.35)'
  c.lineWidth = 0.02 * sk
  for (let i = 0; i < 5; i++) {
    c.beginPath()
    c.moveTo((26.0 + i * 0.22) * sk, 0.35 * sk)
    c.quadraticCurveTo((26.25 + i * 0.22) * sk, 1.27 * sk, (26.0 + i * 0.22) * sk, 2.19 * sk)
    c.stroke()
  }
}
const teksturaOpaski = (wzor: Wzor, przes?: number) => {
  const k = document.createElement('canvas')
  k.width = 8192
  k.height = Math.round((8192 * OPASKA_SZ) / OPASKA_DL)
  rysujOpaske(k.getContext('2d')!, 8192 / OPASKA_DL, wzor, przes)
  const t = new THREE.CanvasTexture(k)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  t.generateMipmaps = true
  return t
}

const SEG_OP = 90
export class Opaska {
  siatka: THREE.Mesh
  geo: THREE.BufferGeometry
  mat: THREE.MeshPhysicalMaterial
  constructor(private teks: Record<Wzor, THREE.Texture>) {
    this.geo = new THREE.BufferGeometry()
    const n = (SEG_OP + 1) * 2
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    this.geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
    const idx: number[] = []
    for (let i = 0; i < SEG_OP; i++) {
      const a = i * 2
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
    this.geo.setIndex(idx)
    this.mat = new THREE.MeshPhysicalMaterial({ map: teks.dobra, roughness: 0.55, side: THREE.DoubleSide, clearcoat: 0.12, clearcoatRoughness: 0.5 })
    this.siatka = new THREE.Mesh(this.geo, this.mat)
    this.siatka.castShadow = this.siatka.receiveShadow = true
    this.siatka.frustumCulled = false
  }
  /** kształt: punkty (z, y) dla odległości u od początku; l0 = odległość końca od krawędzi wiodącej opaski */
  ustaw(dl: number, ksz: (u: number) => [number, number], wiodacaNaKoncu: number, wzor: Wzor = 'dobra', skret: (u: number) => number = () => 0) {
    this.siatka.visible = dl > 0.02
    if (!this.siatka.visible) return
    this.mat.map = this.teks[wzor]
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const U = this.geo.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i <= SEG_OP; i++) {
      const u = (dl * i) / SEG_OP
      const [z, y] = ksz(u)
      const [z1, y1] = ksz(Math.min(dl, u + 0.02))
      const [z0, y0] = ksz(Math.max(0, u - 0.02))
      const d = Math.hypot(z1 - z0, y1 - y0) || 1
      const tz = (z1 - z0) / d
      const ty = (y1 - y0) / d
      const q = skret(u)
      for (let k = 0; k < 2; k++) {
        const x = (k ? 1 : -1) * (OPASKA_SZ / 2)
        const j = i * 2 + k
        P.setXYZ(j, x * Math.cos(q), y + tz * x * Math.sin(q), z - ty * x * Math.sin(q))
        N.setXYZ(j, -Math.sin(q), tz * Math.cos(q), -ty * Math.cos(q))
        U.setXY(j, (dl - u + wiodacaNaKoncu) / OPASKA_DL, k ? 0 : 1)
      }
    }
    P.needsUpdate = N.needsUpdate = U.needsUpdate = true
  }
}
/** Opaska wychodząca ze szczeliny: najpierw prosto, potem opada pod własnym ciężarem. */
export const zwis = (z0: number, y0: number, kat0: number, k1 = 0.055, k2 = 0.0052) => {
  const tab: [number, number][] = [[z0, y0]]
  const D = 0.1
  let z = z0
  let y = y0
  for (let i = 0; i < 330; i++) {
    const u = (i + 0.5) * D
    const a = Math.max(-1.62, kat0 - (k1 * u + k2 * u * u))
    z += Math.cos(a) * D
    y += Math.sin(a) * D
    tab.push([z, y])
  }
  return (u: number): [number, number] => {
    const f = Math.max(0, u) / D
    const i = Math.min(tab.length - 2, Math.floor(f))
    const g = f - i
    return [tab[i][0] + (tab[i + 1][0] - tab[i][0]) * g, tab[i][1] + (tab[i + 1][1] - tab[i][1]) * g]
  }
}

// ───────────────────────── model ─────────────────────────

export type Obrazy = { zebra: HTMLImageElement }
export type Model = 'HC100' | 'ZD510-HC' // ta sama obudowa i mechanizm, inny napis na przodzie
export type StanLampy = { kolor: string; moc: number; wir?: number; wypel?: number }

export class Drukarka {
  g = new THREE.Group()
  pokrywa = new THREE.Group() // część otwierana, obrót wokół zawiasu
  kaseta = new THREE.Group()
  opaska: Opaska
  opaskaK: Opaska // opaska wystająca z kasety
  kawalek: Opaska // odcięty kawałek
  karta: THREE.Mesh
  patyczek = new THREE.Group()
  nozyczki = new THREE.Group()
  ostrza: THREE.Group[] = []
  wtyk = new THREE.Group()
  rolka: THREE.Mesh
  okno: THREE.Mesh
  wysuwPrzycisk: THREE.Mesh
  przyciskiBok: THREE.Mesh[] = []
  biale: THREE.MeshPhysicalMaterial
  wnetrze: THREE.MeshStandardMaterial
  szare: THREE.MeshPhysicalMaterial
  teks!: Record<Wzor, THREE.CanvasTexture>
  private przesUc = 0.5
  czesci: { glowica: THREE.Group; czytnik: THREE.Group; plyta: THREE.Group; walek: THREE.Group }
  private pierGeo: THREE.BufferGeometry
  private pierMat: THREE.MeshBasicMaterial
  private ledMat: THREE.MeshBasicMaterial
  private poswiata: THREE.Mesh
  private poswLed: THREE.Mesh
  private swPier: THREE.PointLight
  private swLed: THREE.PointLight
  zawias: THREE.Vector3
  kontakt!: THREE.Mesh
  wlacznik!: THREE.Mesh
  pauza!: THREE.Mesh
  // rzeczy potrzebne tylko w niektórych filmach serii (domyślnie schowane)
  spod = new THREE.Group() // szczeliny i nóżki na spodzie
  srubokret = new THREE.Group()
  podkladka = new THREE.Group() // złożony ręcznik pod drukarką
  karton = new THREE.Group() // pudło za drukarką
  okiennica = new THREE.Group() // rama okna: tylko rzuca cień
  kasety: THREE.Group[] = [] // kopie kasety do ustawienia w rzędzie
  czujnik = new THREE.Group()
  silnik = new THREE.Group()
  private grzane!: { glowica: THREE.MeshStandardMaterial; silnik: THREE.MeshStandardMaterial }

  constructor(obrazy: Obrazy, model: Model = 'HC100') {
    const plast = (kolor: string, r = 0.46, cc = 0.18) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: cc, clearcoatRoughness: 0.45 })
    this.biale = plast('#F1F1EC', 0.42, 0.25)
    this.szare = plast('#59626C', 0.5, 0.15)
    const ciemne = plast('#24282C', 0.62, 0)
    const wnetrze = new THREE.MeshStandardMaterial({ color: '#1C1F22', roughness: 0.8, side: THREE.DoubleSide })
    this.wnetrze = wnetrze
    const czarne = plast('#17191B', 0.5, 0.1)
    const dod = (o: THREE.Object3D, rodzic: THREE.Object3D = this.g, cien = true) => {
      o.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) {
          m.castShadow = cien
          m.receiveShadow = true
        }
      })
      rodzic.add(o)
      return o
    }

    // ── biała obudowa: siatka (x × profil) z zaokrąglonymi bokami i wyciętymi otworami
    {
      const R = 1.05
      const xs: { x: number; w: number }[] = []
      const K = 10
      for (let i = 0; i <= K; i++) {
        const f = (Math.PI / 2) * (i / K)
        xs.push({ x: -W / 2 + R - R * Math.cos(f), w: R * (1 - Math.sin(f)) })
      }
      for (const x of [-4.75, -3.6, -GNIAZDO, -1.2, 0, 1.2, GNIAZDO, 3.6, 4.75]) xs.push({ x, w: 0 })
      for (let i = K; i >= 0; i--) xs.push({ x: -xs[i].x, w: xs[i].w })
      const n = PROFIL.p.length
      const poz: number[] = []
      xs.forEach(({ x, w }) => PROFIL.p.forEach((p, j) => poz.push(x, p.y - PROFIL.N[j].y * w, p.z - PROFIL.N[j].z * w)))
      const idx: number[] = []
      for (let i = 0; i < xs.length - 1; i++)
        for (let j = 0; j < n; j++) {
          const xm = Math.abs((xs[i].x + xs[i + 1].x) / 2)
          const sm = (PROFIL.s[j] + PROFIL.s[j + 1]) / 2
          if (xm < GNIAZDO && sm > S_OTW - 0.2 && sm < S_OTW_T) continue
          if (xm < 4.75 && sm > S_SZCZELINA - 0.25 && sm < S_OTW) continue
          const a = i * n + j
          const b = i * n + ((j + 1) % n)
          const c = (i + 1) * n + j
          const d = (i + 1) * n + ((j + 1) % n)
          idx.push(a, c, b, b, c, d)
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      this.biale.side = THREE.DoubleSide
      dod(new THREE.Mesh(g, this.biale))
      // boki
      const obr = PROFIL.p.map((p, j) => new THREE.Vector2(p.z - PROFIL.N[j].z * R, p.y - PROFIL.N[j].y * R))
      const bok = new THREE.ShapeGeometry(new THREE.Shape(obr))
      const bokP = bok.clone()
      bokP.index!.array.reverse()
      for (let i = 0; i < bokP.attributes.normal.count; i++) bokP.attributes.normal.setZ(i, -1)
      for (const zn of [1, -1]) {
        const m = new THREE.Mesh(zn > 0 ? bokP : bok, this.biale)
        m.rotation.y = -Math.PI / 2
        m.position.x = (zn * W) / 2
        dod(m)
      }
    }

    // ── gniazdo kasety i komora mechanizmu
    const sciany = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const g = new THREE.Group()
      const pl = (w: number, h: number, x: number, y: number, z: number, rx: number, ry: number) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wnetrze)
        m.position.set(x, y, z)
        m.rotation.set(rx, ry, 0)
        g.add(m)
      }
      const cx = (x0 + x1) / 2
      const cy = (y0 + y1) / 2
      const cz = (z0 + z1) / 2
      const gora = (z: number) => Math.min(...PROFIL.p.map((p) => (Math.abs(p.z - z) < 0.16 && p.y > 9 ? p.y - 0.12 : 99)))
      const bok = new THREE.Shape()
      bok.moveTo(z0, y0)
      bok.lineTo(z1, y0)
      for (let i = 24; i >= 0; i--) {
        const z = z0 + ((z1 - z0) * i) / 24
        bok.lineTo(z, gora(z))
      }
      const bg = new THREE.ShapeGeometry(bok)
      for (const x of [x0, x1]) {
        const m = new THREE.Mesh(bg, wnetrze)
        m.rotation.y = -Math.PI / 2
        m.position.x = x
        g.add(m)
      }
      const yt = Math.min(y1, gora(z0))
      pl(x1 - x0, yt - y0, cx, (y0 + yt) / 2, z0, 0, 0)
      void cy
      pl(x1 - x0, z1 - z0, cx, y0, cz, -Math.PI / 2, 0)
      return g
    }
    dod(sciany(-GNIAZDO, GNIAZDO, 2.6, 17.4, -9.75, 4.4))
    dod(sciany(-4.75, 4.75, 9.2, 15.4, 3.6, 11.6))

    // ── szara warga pod szczeliną, pokrywa i dwie listwy wokół gniazda
    const PW = 5.05
    const gr = 0.2
    const naklad = (sh: THREE.Shape, mat: THREE.Material, h0 = 0.0, g0 = gr, faza = 0.1, maks = 0.45) => {
      const b = bryla(sh, g0 - faza * 2, faza)
      b.translate(0, 0, h0 + faza)
      return new THREE.Mesh(wygnij(b, maks), mat)
    }
    const naciecie = 1.75
    const warga = null
    {
      const s = new THREE.Shape()
      const g = S_SZCZELINA - 0.035
      s.moveTo(-PW + 1.75, S_DOL)
      s.lineTo(PW - 1.75, S_DOL)
      s.absarc(PW - 1.75, S_DOL + 1.75, 1.75, -Math.PI / 2, 0, false)
      s.lineTo(PW, g)
      s.lineTo(naciecie + 0.14, g)
      s.lineTo(naciecie, g - 0.14)
      s.lineTo(-naciecie, g - 0.14)
      s.lineTo(-naciecie - 0.14, g)
      s.lineTo(-PW, g)
      s.lineTo(-PW, S_DOL + 1.75)
      s.absarc(-PW + 1.75, S_DOL + 1.75, 1.75, Math.PI, Math.PI * 1.5, false)
      dod(naklad(s, this.szare))
      dod(naklad(prost(-5.02, g - 0.35, 5.02, g + 0.2, [0, 0, 0, 0]), ciemne, 0.004, 0.05, 0.01))
      void warga
    }
    const z = naProfilu(S_SPOINA)
    this.zawias = new THREE.Vector3(0, z.y - 0.3, z.z)
    this.pokrywa.position.copy(this.zawias)
    this.g.add(this.pokrywa)
    const wPok = new THREE.Group()
    wPok.position.copy(this.zawias).multiplyScalar(-1)
    this.pokrywa.add(wPok)
    {
      const d = S_SZCZELINA + 0.035
      const g = S_SPOINA - 0.02
      const s = new THREE.Shape()
      s.moveTo(-PW, d)
      s.lineTo(-naciecie - 0.14, d)
      s.lineTo(-naciecie, d + 0.14)
      s.lineTo(naciecie, d + 0.14)
      s.lineTo(naciecie + 0.14, d)
      s.lineTo(PW, d)
      s.lineTo(PW, g)
      s.lineTo(GNIAZDO, g)
      s.lineTo(GNIAZDO, S_OTW + 0.9)
      s.absarc(GNIAZDO - 0.9, S_OTW + 0.9, 0.9, 0, -Math.PI / 2, true)
      s.lineTo(-GNIAZDO + 0.9, S_OTW)
      s.absarc(-GNIAZDO + 0.9, S_OTW + 0.9, 0.9, -Math.PI / 2, -Math.PI, true)
      s.lineTo(-GNIAZDO, g)
      s.lineTo(-PW, g)
      dod(naklad(s, this.szare), wPok)
      // spód pokrywy i boczne żebra (widoczne po otwarciu)
      const spod = naklad(prost(-4.55, d + 0.5, 4.55, S_OTW - 0.35, [0.3, 0.3, 0.3, 0.3]), ciemne, -0.5, 0.45, 0.05, 0.6)
      dod(spod, wPok)
      for (const zn of [1, -1]) {
        const zb = new THREE.Mesh(new RoundedBoxGeometry(0.28, 1.7, 4.2, 3, 0.1), ciemne)
        const p = naProfilu(S_SZCZELINA + 5.6)
        zb.position.set(zn * 4.2, p.y - 1.75, p.z - 0.6)
        zb.rotation.x = 0.32
        dod(zb, wPok)
      }
    }
    for (const zn of [1, -1]) {
      const a = zn > 0 ? GNIAZDO : -PW
      const b = zn > 0 ? PW : -GNIAZDO
      dod(naklad(prost(a, S_SPOINA + 0.02, b, S_TYL, zn > 0 ? [0, 0, 1.0, 0.25] : [0, 0, 0.25, 1.0]), this.szare))
    }

    // ── panel: przycisk wysuwania (biały), pauza/wysuw (ciemny), świecący pierścień, dioda mediów
    const pS = S_PANEL
    {
      const bialy = plast('#FBFBF8', 0.35, 0.4)
      const ciem = plast('#252A33', 0.4, 0.4)
      const wew = obrysPanelu(15)
      // dzielimy obrys wewnętrzny na część górną (wysuwanie) i dolną (pauza / wysuw)
      const pts = ksztalt(wew, 0).getPoints(40)
      const yD = -20 * PX
      const tnij = (gora: boolean) => {
        const o: THREE.Vector2[] = []
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length]
          const wp = gora ? p.y >= yD : p.y <= yD
          const wq = gora ? q.y >= yD : q.y <= yD
          if (wp) o.push(p.clone())
          if (wp !== wq) {
            const f = (yD - p.y) / (q.y - p.y)
            o.push(new THREE.Vector2(p.x + (q.x - p.x) * f, yD))
          }
        })
        return new THREE.Shape(o.map((v) => new THREE.Vector2(v.x, v.y + pS + (gora ? 0.012 : -0.012))))
      }
      this.wysuwPrzycisk = naklad(tnij(true), bialy, 0.16, 0.16, 0.04, 0.35)
      dod(this.wysuwPrzycisk, wPok)
      this.pauza = naklad(tnij(false), ciem, 0.16, 0.13, 0.04, 0.35)
      this.pauza.userData.ikony = []
      dod(this.pauza, wPok)
      const ikona = (kom: [string, ...number[]][], kol: string, h: number) => {
        const g = wygnij(new THREE.ShapeGeometry(ksztalt(kom, pS)), 0.3)
        const p = g.attributes.position as THREE.BufferAttribute
        void p
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: kol, roughness: 0.6, side: THREE.DoubleSide }))
        m.userData.h = h
        return m
      }
      const podnies = (m: THREE.Mesh, h: number) => {
        // odsunięcie wzdłuż normalnej profilu w środku panelu
        const n = naProfilu(pS)
        m.position.set(0, n.ny * h, n.nz * h)
        return m
      }
      const troj = podnies(ikona([['M', -28, -17], ['L', 28, -17], ['L', 0, -56], ['Z']], '#1B1F26', 0), 0.335)
      const kres = podnies(ikona([['M', -28, -10], ['L', 28, -10], ['L', 28, -3], ['L', -28, -3], ['Z']], '#1B1F26', 0), 0.335)
      this.wysuwPrzycisk.userData.ikony = [troj, kres]
      dod(troj, wPok, false)
      dod(kres, wPok, false)
      for (const k of [
        [['M', -74, 39], ['L', -67, 39], ['L', -67, 60], ['L', -74, 60], ['Z']],
        [['M', -56, 39], ['L', -49, 39], ['L', -49, 60], ['L', -56, 60], ['Z']],
        [['M', 46, 39], ['L', 65, 49.5], ['L', 46, 60], ['Z']],
        [['M', 72, 39], ['L', 91, 49.5], ['L', 72, 60], ['Z']],
      ] as [string, ...number[]][][])
      {
        const ik = podnies(ikona(k, '#F4F5F4', 0), 0.305)
        this.pauza.userData.ikony.push(ik)
        dod(ik, wPok, false)
      }
      // pierścień
      const pier = ksztalt(obrysPanelu(0), pS)
      pier.holes.push(ksztalt(obrysPanelu(13), pS, THREE.Path) as unknown as THREE.Path)
      const pg = bryla(pier, 0.1, 0.03, 40)
      pg.translate(0, 0, 0.17)
      this.pierGeo = wygnij(pg, 0.16, 0.9)
      this.pierMat = new THREE.MeshBasicMaterial({ vertexColors: true })
      const kol = new Float32Array(this.pierGeo.attributes.position.count * 3)
      this.pierGeo.setAttribute('color', new THREE.BufferAttribute(kol, 3))
      const mp = new THREE.Mesh(this.pierGeo, this.pierMat)
      wPok.add(mp)
      // kąt każdego wierzchołka wokół środka panelu (do wirowania i wypełniania)
      const srod = naProfilu(pS)
      const P = this.pierGeo.attributes.position as THREE.BufferAttribute
      const kat = new Float32Array(P.count)
      for (let i = 0; i < P.count; i++) {
        const v = (P.getY(i) - srod.y) * srod.ty + (P.getZ(i) - srod.z) * srod.tz
        kat[i] = (Math.atan2(P.getX(i), v) / (2 * Math.PI) + 1) % 1 // 0 = góra, zgodnie z zegarem
      }
      this.pierGeo.userData.kat = kat
      // dioda mediów (półksiężyc nad panelem)
      const dy = pS + 135 * PX
      const led = new THREE.Shape()
      led.moveTo(-30 * PX, dy)
      led.lineTo(30 * PX, dy)
      led.bezierCurveTo(26 * PX, dy + 12 * PX, 12 * PX, dy + 18 * PX, 0, dy + 18 * PX)
      led.bezierCurveTo(-12 * PX, dy + 18 * PX, -26 * PX, dy + 12 * PX, -30 * PX, dy)
      this.ledMat = new THREE.MeshBasicMaterial({ color: '#888' })
      const lg = bryla(led, 0.04, 0.02)
      lg.translate(0, 0, 0.18)
      wPok.add(new THREE.Mesh(wygnij(lg, 0.3), this.ledMat))
      // poświaty (dodawane do obrazu) i światła
      const blask = (ring: boolean) => {
        const k = document.createElement('canvas')
        k.width = k.height = 512
        const c = k.getContext('2d')!
        c.fillStyle = '#000'
        c.fillRect(0, 0, 512, 512)
        c.translate(256, 256)
        c.scale(512 / 560, 512 / 560)
        if (ring) {
          const p = new Path2D(obrysSvg(6))
          for (const [b, sz, al] of [
            [46, 26, 0.5],
            [20, 18, 0.55],
            [7, 12, 0.6],
          ]) {
            c.filter = `blur(${b}px)`
            c.lineWidth = sz
            c.strokeStyle = `rgba(255,255,255,${al})`
            c.globalCompositeOperation = 'lighter'
            c.stroke(p)
          }
          c.filter = 'none'
          c.globalCompositeOperation = 'multiply'
          c.fillStyle = 'rgb(70,70,70)'
          c.fill(new Path2D(obrysSvg(14)))
        } else {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 240)
          g.addColorStop(0, 'rgba(255,255,255,.9)')
          g.addColorStop(0.25, 'rgba(255,255,255,.3)')
          g.addColorStop(1, 'rgba(255,255,255,0)')
          c.fillStyle = g
          c.fillRect(-280, -280, 560, 560)
        }
        const t = new THREE.CanvasTexture(k)
        t.colorSpace = THREE.SRGBColorSpace
        return new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
      }
      const plat = (rozm: number, s: number, h: number, m: THREE.Material) => {
        const g = new THREE.PlaneGeometry(rozm, rozm, 24, 24)
        g.translate(0, s, h)
        const a = g.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < a.count; i++) {
          const p = naProfilu(a.getY(i))
          const hh = a.getZ(i)
          a.setXYZ(i, a.getX(i), p.y + p.ny * hh, p.z + p.nz * hh)
        }
        const me = new THREE.Mesh(g, m)
        me.renderOrder = 5
        wPok.add(me)
        return me
      }
      this.poswiata = plat(560 * PX, pS, 0.36, blask(true))
      this.poswLed = plat(2.6, pS + 142 * PX, 0.3, blask(false))
      const n = naProfilu(pS)
      this.swPier = new THREE.PointLight('#fff', 0, 14, 2)
      this.swPier.position.set(0, n.y + n.ny * 2.2, n.z + n.nz * 2.2)
      const m = naProfilu(pS + 142 * PX)
      this.swLed = new THREE.PointLight('#fff', 0, 6, 2)
      this.swLed.position.set(0, m.y + m.ny * 0.8, m.z + m.nz * 0.8)
      wPok.add(this.swPier, this.swLed)
    }

    // ── boczne przyciski zwalniające pokrywę
    for (const zn of [1, -1]) {
      const zag = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 12, 48), this.biale)
      zag.position.set((zn * W) / 2, 12.2, 8.6)
      zag.rotation.y = Math.PI / 2
      dod(zag)
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.46, 40, 24), this.biale)
      p.scale.set(0.55, 1, 1)
      p.position.set((zn * W) / 2, 12.2, 8.6)
      dod(p)
      this.przyciskiBok.push(p)
    }

    // ── znaki na przodzie: głowa zebry i napis ZEBRA HC100
    {
      const znak = (rys: (c: CanvasRenderingContext2D) => void, w: number, h: number, x: number, y: number) => {
        const k = document.createElement('canvas')
        k.width = Math.round(w * 300)
        k.height = Math.round(h * 300)
        rys(k.getContext('2d')!)
        const t = new THREE.CanvasTexture(k)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 16
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1 }))
        m.position.set(x, y, 12.0 + (0.1 * (y - 1.2)) / 9.4 + 0.012)
        m.rotation.x = -0.0106
        m.receiveShadow = true
        this.g.add(m)
      }
      if (model === 'HC100') {
        znak(
          (c) => {
            c.beginPath()
            c.roundRect(0, 0, 300, 300, 46)
            c.fillStyle = '#16181B'
            c.fill()
            const t = document.createElement('canvas')
            t.width = 191
            t.height = 216
            const q = t.getContext('2d')!
            q.drawImage(obrazy.zebra, 72, 44, 191, 216, 0, 0, 191, 216)
            q.globalCompositeOperation = 'source-in'
            q.fillStyle = '#F4F4F0'
            q.fillRect(0, 0, 191, 216)
            c.drawImage(t, 48, 34, 204, 232)
          },
          1.0, 1.0, -4.35, 1.75
        )
        znak(
          (c) => {
            c.drawImage(obrazy.zebra, 283, 90, 446, 112, 0, 0, 446 * 1.12, 112 * 1.12)
            c.fillStyle = '#30353B'
            c.font = '500 62px InterHC, Inter, Arial, sans-serif'
            c.fillText('HC100', 520, 60)
          },
          2.6, 0.5, 3.6, 1.6
        )
      } else {
        // ZD510-HC: głowa zebry, ZEBRA i pod spodem nazwa modelu, w lewym dolnym rogu przodu
        znak(
          (c) => {
            const t = document.createElement('canvas')
            t.width = 700
            t.height = 216
            const q = t.getContext('2d')!
            q.drawImage(obrazy.zebra, 72, 44, 191, 216, 0, 0, 191, 216)
            q.drawImage(obrazy.zebra, 283, 90, 446, 112, 220, 14, 446, 112)
            q.globalCompositeOperation = 'source-in'
            q.fillStyle = '#2B3036'
            q.fillRect(0, 0, 700, 216)
            c.drawImage(t, 0, 0, 1050, 324)
            c.fillStyle = '#2B3036'
            c.font = '500 112px InterHC, Inter, Arial, sans-serif'
            c.fillText('ZD510-HC', 334, 300)
          },
          3.5, 1.1, -3.1, 1.95
        )
      }
    }

    // ── mechanizm pod pokrywą: wałek z turkusowymi zaczepami i głowica
    const walek = new THREE.Group()
    {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 4.3, 48), plast('#EFEDE4', 0.55, 0.1))
      r.rotation.z = Math.PI / 2
      const os = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 7.6, 24), new THREE.MeshStandardMaterial({ color: '#AEB4B8', metalness: 0.9, roughness: 0.3 }))
      os.rotation.z = Math.PI / 2
      walek.add(r, os)
      for (const zn of [1, -1]) {
        const z1 = new THREE.Mesh(new RoundedBoxGeometry(0.55, 1.05, 1.15, 4, 0.2), plast('#0E8C93', 0.45, 0.2))
        z1.position.set(zn * 2.75, 0.02, 0)
        const z2 = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.45, 1.5, 4, 0.12), plast('#0E8C93', 0.45, 0.2))
        z2.position.set(zn * 3.15, 0.28, -0.3)
        walek.add(z1, z2)
      }
      walek.position.set(0, 11.05, 10.35)
      dod(walek)
    }
    const glowica = new THREE.Group()
    {
      const gMat = new THREE.MeshStandardMaterial({ color: '#D4D7D8', metalness: 0.85, roughness: 0.32 })
      const sMat = new THREE.MeshStandardMaterial({ color: '#2A2E33', roughness: 0.5, metalness: 0.2 })
      this.grzane = { glowica: gMat, silnik: sMat }
      const pl = new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.14, 2.7, 3, 0.05), gMat)
      const ram = new THREE.Mesh(new RoundedBoxGeometry(7.0, 0.5, 1.5, 3, 0.12), ciemne)
      ram.position.set(0, -0.2, -1.6)
      const pas = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 0.5), plast('#8A5A33', 0.4, 0.5))
      pas.position.set(0, -0.09, 1.0)
      glowica.add(pl, ram, pas)
      glowica.position.set(0, 12.25, 8.35)
      glowica.rotation.x = 0.22
      dod(glowica)
    }
    // ── czytnik kasety: złote piny na tylnej ścianie gniazda
    const zloto = new THREE.MeshStandardMaterial({ color: '#F2BE4A', metalness: 0.55, roughness: 0.34 })
    const czytnik = new THREE.Group()
    {
      const pod = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.75, 0.3, 4, 0.1), plast('#2E3338', 0.55, 0.2))
      czytnik.add(pod)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 12), zloto)
          p.position.set(-0.54 + i * 0.36, 0.32 - j * 0.64, 0.17)
          czytnik.add(p)
        }
      czytnik.position.set(0, 6.35, -9.6)
      dod(czytnik)
    }
    const plyta = new THREE.Group()
    {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 15.5), plast('#14603F', 0.45, 0.5))
      plyta.add(pcb)
      const losy = [
        [-2.4, 3.2, 2.2, 2.2, 0.34],
        [1.6, 2.4, 1.6, 1.6, 0.3],
        [2.9, -1.2, 1.1, 1.8, 0.28],
        [-2.8, -1.4, 1.3, 1.0, 0.26],
        [0.2, -2.0, 1.0, 1.0, 0.26],
        [-3.2, -5.6, 1.6, 1.4, 1.0],
        [-1.0, -6.0, 1.3, 1.3, 1.1],
        [1.1, -6.0, 1.2, 1.2, 0.9],
        [3.1, -5.8, 1.3, 1.5, 0.9],
      ]
      losy.forEach(([x, zz, a, b, h], i) => {
        const u = new THREE.Mesh(new RoundedBoxGeometry(a, h, b, 2, 0.04), i > 4 ? new THREE.MeshStandardMaterial({ color: '#B9BEC2', metalness: 0.8, roughness: 0.35 }) : czarne)
        u.position.set(x, h / 2 + 0.08, zz)
        plyta.add(u)
      })
      for (let i = 0; i < 5; i++) {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 24), plast('#22405C', 0.4, 0.3))
        k.position.set(-3.4 + i * 0.85, 0.48, 6.2)
        plyta.add(k)
      }
      plyta.position.set(0, 1.6, 0)
      dod(plyta)
    }
    this.czesci = { glowica, czytnik, plyta, walek }

    // ── kaseta z opaskami
    {
      const k = this.kaseta
      const obr = new THREE.Shape()
      // (z, y) względem górnej płytki: z od -6.4 (tył) do 6.4 (przód), y od 0 w dół
      obr.moveTo(-6.1, -0.2)
      obr.lineTo(-6.1, -10.6)
      obr.lineTo(-4.4, -12.2)
      obr.lineTo(4.2, -12.2)
      obr.lineTo(4.2, -6.2)
      obr.lineTo(4.9, -5.7)
      obr.lineTo(5.6, -5.7)
      obr.lineTo(6.0, -4.9)
      obr.lineTo(6.0, -0.2)
      const g = new THREE.ExtrudeGeometry(obr, { depth: 3.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelOffset: -0.12, bevelSegments: 3, curveSegments: 8 })
      g.translate(0, 0, -1.65)
      const kad = new THREE.Mesh(toCreasedNormals(g, 0.5), czarne)
      kad.rotation.y = -Math.PI / 2
      k.add(kad)
      const wieko = new THREE.Mesh(new RoundedBoxGeometry(4.15, 0.42, 13.2, 4, 0.12), czarne)
      wieko.position.y = -0.02
      k.add(wieko)
      // etykieta na wierzchu
      const kt = document.createElement('canvas')
      kt.width = 2048
      kt.height = 620
      const c = kt.getContext('2d')!
      c.fillStyle = '#F6F6F2'
      c.beginPath()
      c.roundRect(0, 0, 2048, 620, 40)
      c.fill()
      c.fillStyle = '#17191B'
      c.beginPath()
      c.roundRect(60, 150, 320, 320, 46)
      c.fill()
      const t2 = document.createElement('canvas')
      t2.width = 191
      t2.height = 216
      const q = t2.getContext('2d')!
      q.drawImage(obrazy.zebra, 72, 44, 191, 216, 0, 0, 191, 216)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#F6F6F2'
      q.fillRect(0, 0, 191, 216)
      c.drawImage(t2, 112, 186, 216, 246)
      c.fillStyle = '#17191B'
      c.font = '700 112px InterHC, Inter, Arial, sans-serif'
      c.fillText('Z-Band Direct', 450, 290)
      c.font = '500 66px InterHC, Inter, Arial, sans-serif'
      c.fillText('opaski 25 × 279 mm', 452, 396)
      let x = 1500
      KRESKI.slice(0, 49).forEach((w, i) => {
        if (i % 2 === 0) c.fillRect(x, 150, w * 3.6, 320)
        x += w * 3.6
      })
      const te = new THREE.CanvasTexture(kt)
      te.colorSpace = THREE.SRGBColorSpace
      te.anisotropy = 16
      const et = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.75), new THREE.MeshStandardMaterial({ map: te, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1 }))
      et.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
      et.position.y = 0.2
      k.add(et)
      // okienko z boku: wgłębienie, a w nim biała krawędź nawiniętych opasek
      for (const zn of [-1]) {
        const ram = new THREE.Shape()
        ram.absarc(0, 1.5, 0.82, 0, Math.PI, false)
        ram.absarc(0, -1.5, 0.82, Math.PI, Math.PI * 2, false)
        const otw = new THREE.Path()
        otw.absarc(0, 1.5, 0.58, 0, Math.PI, false)
        otw.absarc(0, -1.5, 0.58, Math.PI, Math.PI * 2, false)
        ram.holes.push(otw)
        const m = new THREE.Mesh(new THREE.ExtrudeGeometry(ram, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 32 }), czarne)
        m.rotation.y = (zn * Math.PI) / 2
        m.position.set(zn * 1.72, -5.6, -0.6)
        k.add(m)
      }
      const ok = new THREE.Shape()
      ok.absarc(0, 1.5, 0.6, 0, Math.PI, false)
      ok.absarc(0, -1.5, 0.6, Math.PI, Math.PI * 2, false)
      const tlo = new THREE.Mesh(new THREE.ShapeGeometry(ok, 32), new THREE.MeshStandardMaterial({ color: '#060708', roughness: 0.9 }))
      tlo.rotation.y = -Math.PI / 2
      tlo.position.set(-1.775, -5.6, -0.6)
      k.add(tlo)
      this.okno = new THREE.Mesh(new THREE.ShapeGeometry(ok, 32), new THREE.MeshStandardMaterial({ color: '#F4F3EE', roughness: 0.6 }))
      this.okno.rotation.y = -Math.PI / 2
      this.okno.position.set(-1.785, -5.6, -0.6)
      this.okno.onBeforeRender = () => undefined
      k.add(this.okno)
      const nak = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.9), new THREE.MeshStandardMaterial({ color: '#EDEDE8', roughness: 0.6 }))
      nak.rotation.y = -Math.PI / 2
      nak.position.set(-1.78, -4.4, -4.1)
      k.add(nak)
      // styk (chip) z tyłu kasety, nisko
      const pod = new THREE.Mesh(new RoundedBoxGeometry(1.35, 1.9, 0.08, 3, 0.03), plast('#F2F1EA', 0.5, 0.3))
      pod.position.set(0, -9.0, -6.12)
      k.add(pod)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.03), zloto)
          p.position.set(-0.39 + i * 0.26, -8.72 - j * 0.56, -6.17)
          k.add(p)
        }
      // wylot opaski z przodu
      const wyl = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 0.1), new THREE.MeshStandardMaterial({ color: '#050606', roughness: 0.9 }))
      wyl.position.set(0, -4.2, 6.03)
      k.add(wyl)
      k.traverse((m) => {
        if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true
      })
      this.g.add(k)
      this.rolka = this.okno
    }

    // ── opaski, karta czyszcząca, patyczek, nożyczki, wtyk
    const teks = { dobra: teksturaOpaski('dobra'), blada: teksturaOpaski('blada'), ucieta: teksturaOpaski('ucieta', 0.5), adres: teksturaOpaski('adres'), pusta: teksturaOpaski('pusta') }
    this.teks = teks
    this.opaska = new Opaska(teks)
    this.opaskaK = new Opaska(teks)
    this.kawalek = new Opaska(teks)
    this.g.add(this.opaska.siatka, this.kawalek.siatka)
    this.kaseta.add(this.opaskaK.siatka)
    {
      const sh = prost(-1.27, -7.5, 1.27, 7.5, [0.3, 0.3, 0.3, 0.3])
      const g = bryla(sh, 0.03, 0.012)
      this.karta = new THREE.Mesh(g, plast('#FDFDFB', 0.7, 0))
      this.karta.castShadow = this.karta.receiveShadow = true
      this.g.add(this.karta)
    }
    {
      const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 13, 20), plast('#D9B483', 0.7, 0))
      pr.position.y = 7
      const wat = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), plast('#FFFFFF', 0.95, 0))
      wat.scale.set(1, 2.1, 1)
      wat.position.y = 0.55
      this.patyczek.add(pr, wat)
      dod(this.patyczek)
    }
    {
      const stal = new THREE.MeshStandardMaterial({ color: '#C9CED2', metalness: 0.95, roughness: 0.22 })
      for (const zn of [1, -1]) {
        const p = new THREE.Group()
        const os = new THREE.Shape()
        os.moveTo(-0.1, 0)
        os.lineTo(0.62 * 1, 0.15)
        os.lineTo(0.5, 6.0)
        os.lineTo(0.06, 8.4)
        os.lineTo(-0.1, 8.5)
        os.lineTo(-0.1, 0)
        const gb = new THREE.ExtrudeGeometry(os, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 })
        const bl = new THREE.Mesh(toCreasedNormals(gb, 0.4), stal)
        bl.scale.x = zn
        bl.position.z = zn > 0 ? 0.0 : -0.14
        const ram = new THREE.Mesh(new RoundedBoxGeometry(0.62, 3.2, 0.5, 4, 0.2), czarne)
        ram.position.set(-zn * 0.55, -1.5, 0)
        ram.rotation.z = -zn * 0.28
        const ucho = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.28, 20, 60), czarne)
        ucho.scale.set(1, 1.45, 1)
        ucho.position.set(-zn * 1.5, -4.2, 0)
        p.add(bl, ram, ucho)
        this.ostrza.push(p)
        this.nozyczki.add(p)
      }
      const sr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 32), stal)
      sr.rotation.x = Math.PI / 2
      this.nozyczki.add(sr)
      dod(this.nozyczki)
    }
    // ── tył drukarki: pas złączy i wtyk zasilacza
    {
      const pas = new THREE.Mesh(new RoundedBoxGeometry(2.1, 12.4, 0.2, 4, 0.1), plast('#3C4349', 0.55, 0.1))
      pas.position.set(-3.4, 8.2, -12.02)
      dod(pas)
      const zl = (y: number, w: number, h: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.16, 3, 0.06), m)
        b.position.set(-3.4, y, -12.14)
        dod(b)
      }
      const met = new THREE.MeshStandardMaterial({ color: '#B7BCC0', metalness: 0.85, roughness: 0.35 })
      zl(12.6, 1.0, 2.4, met)
      zl(9.6, 1.1, 1.2, met)
      zl(7.6, 0.9, 0.9, met)
      zl(5.6, 1.15, 1.15, ciemne)
      zl(3.2, 0.95, 0.95, czarne)
      this.wlacznik = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 36), czarne)
      this.wlacznik.rotation.x = Math.PI / 2
      this.wlacznik.position.set(-3.4, 5.6, -12.2)
      dod(this.wlacznik)
      for (let i = 0; i < 9; i++) {
        const s = new THREE.Mesh(new RoundedBoxGeometry(0.3, 1.5, 0.06, 2, 0.02), ciemne)
        s.position.set(-4.4 + i * 1.1, 15.55, -12.1)
        dod(s)
      }
      const kor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.6, 32), czarne)
      kor.rotation.x = Math.PI / 2
      kor.position.z = -1.5
      const tul = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.9, 24), new THREE.MeshStandardMaterial({ color: '#C9CED2', metalness: 0.95, roughness: 0.25 }))
      tul.rotation.x = Math.PI / 2
      tul.position.z = 0.1
      const kr = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -2.7), new THREE.Vector3(0, -0.3, -4.8), new THREE.Vector3(-1.4, -2.0, -7.2), new THREE.Vector3(-5, -2.9, -9), new THREE.Vector3(-14, -2.95, -9), new THREE.Vector3(-40, -2.95, -4)])
      const kab = new THREE.Mesh(new THREE.TubeGeometry(kr, 120, 0.2, 14), czarne)
      this.wtyk.add(kor, tul, kab)
      this.wtyk.position.set(-3.4, 3.2, -12.2)
      dod(this.wtyk)
    }
    // ── czujnik opasek (pod pokrywą i głowicą) i silnik napędu: widoczne tylko w prześwietleniu
    {
      const pcb = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.16, 1.5, 3, 0.05), plast('#14603F', 0.45, 0.5))
      this.czujnik.add(pcb)
      for (const x of [-0.75, 0.75]) {
        const o = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.5, 0.75, 4, 0.1), czarne)
        o.position.set(x, 0.3, 0)
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 18), new THREE.MeshPhysicalMaterial({ color: '#7A1F1B', roughness: 0.15, clearcoat: 1, emissive: '#C2281C', emissiveIntensity: 0.5 }))
        l.position.set(x, 0.52, 0)
        this.czujnik.add(o, l)
      }
      const zl = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.34, 0.9, 2, 0.04), plast('#EFEDE4', 0.5, 0.2))
      zl.position.set(-1.35, 0.22, 0)
      this.czujnik.add(zl)
      dod(this.czujnik)
      const kor = new THREE.Mesh(new RoundedBoxGeometry(2.4, 3.6, 3.6, 5, 0.35), this.grzane.silnik)
      const met = new THREE.MeshStandardMaterial({ color: '#C3C8CC', metalness: 0.9, roughness: 0.3 })
      const bla = new THREE.Mesh(new RoundedBoxGeometry(0.4, 3.7, 3.7, 4, 0.12), met)
      bla.position.x = -1.2
      const os = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 24), met)
      os.rotation.z = Math.PI / 2
      os.position.x = -1.95
      const kolo = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 28), plast('#EFEDE4', 0.5, 0.2))
      kolo.rotation.z = Math.PI / 2
      kolo.position.x = -2.2
      this.silnik.add(kor, bla, os, kolo)
      dod(this.silnik)
    }
    // ── spód: siedem szczelin z przodu (środkowa z otworem), wywietrznik i cztery nóżki; wymiary z rys. 4 instrukcji ZD510
    {
      const szcz = new THREE.MeshStandardMaterial({ color: '#08090A', roughness: 0.95 })
      const kladz = (sh: THREE.Shape, gr: number, m: THREE.Material) => {
        const g = new THREE.ExtrudeGeometry(sh, { depth: gr, bevelEnabled: false, curveSegments: 24 })
        g.rotateX(Math.PI / 2)
        const o = new THREE.Mesh(g, m)
        o.position.y = 0.004
        this.spod.add(o)
        return o
      }
      for (let i = -3; i <= 3; i++) {
        const x = i * 1.08
        kladz(prost(x - 0.13, 5.6, x + 0.13, 7.6, [0.12, 0.12, 0.12, 0.12]), 0.016, szcz)
      }
      const kr = new THREE.Shape()
      kr.absarc(0, 6.6, 0.25, 0, Math.PI * 2, false)
      kladz(kr, 0.016, szcz)
      for (const [x, z0] of [[1.7, 10], [-1.7, 10], [2.4, -9.4], [-2.4, -9.4]]) kladz(prost(x - 0.14, z0 - 0.55, x + 0.14, z0 + 0.55, [0.05, 0.05, 0.05, 0.05]), 0.016, szcz)
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3
        const l = new THREE.Shape()
        l.absarc(0, -3.1, 1.45, a, a + 1.25, false)
        l.absarc(0, -3.1, 1.15, a + 1.25, a, true)
        kladz(l, 0.016, szcz)
      }
      const guma = plast('#AEB6C2', 0.75, 0)
      for (const [x, z0] of [[3.9, 9.6], [-3.9, 9.6], [4.1, -9.6], [-4.1, -9.6]]) {
        const n = new THREE.Shape()
        n.absarc(x, z0, 0.68, 0, Math.PI * 2, false)
        kladz(n, 0.16, guma).castShadow = true
      }
      this.spod.position.y = 0.378
      this.spod.rotation.x = 0.0301
      this.g.add(this.spod)
    }
    // ── płaski śrubokręt: ostrze w dół, koniec w (0,0,0), szerokość ostrza wzdłuż osi z
    {
      const stal = new THREE.MeshStandardMaterial({ color: '#C4CACF', metalness: 0.95, roughness: 0.24 })
      const o = new THREE.Shape()
      o.moveTo(-0.3, 0)
      o.lineTo(0.3, 0)
      o.lineTo(0.34, 0.9)
      o.lineTo(0.22, 1.7)
      o.lineTo(-0.22, 1.7)
      o.lineTo(-0.34, 0.9)
      const gb = new THREE.ExtrudeGeometry(o, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 })
      gb.translate(0, 0, -0.05)
      gb.rotateY(Math.PI / 2)
      const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 9, 32), stal)
      pr.position.y = 6
      const pkt = [[0.0, 10.2], [0.62, 10.2], [0.78, 10.6], [0.62, 11.3], [0.98, 12.4], [1.08, 15.2], [1.0, 17.6], [0.7, 18.3], [0, 18.4]].map(([x, y]) => new THREE.Vector2(x, y))
      const ucho = new THREE.Mesh(new THREE.LatheGeometry(pkt, 10), plast('#2E6FB0', 0.4, 0.5))
      this.srubokret.add(new THREE.Mesh(toCreasedNormals(gb, 0.4), stal), pr, ucho)
      dod(this.srubokret)
    }
    // ── rzeczy wokół drukarki (Short o temperaturze)
    {
      const mat = new THREE.MeshStandardMaterial({ color: '#8FB9CE', roughness: 0.98 })
      const mat2 = new THREE.MeshStandardMaterial({ color: '#7FACC3', roughness: 0.98 })
      ;[0.3, 0.88].forEach((y, i) => {
        const w = new THREE.Mesh(new RoundedBoxGeometry(17.5 - i * 0.4, 0.56, 27 - i * 0.6, 6, 0.27), i ? mat : mat2)
        w.position.set(i * 0.15, y, i * -0.1)
        this.podkladka.add(w)
      })
      dod(this.podkladka)
      const kr = plast('#C79F6C', 0.85, 0)
      const b = new THREE.Mesh(new RoundedBoxGeometry(20, 15, 11, 2, 0.12), kr)
      b.position.y = 7.5
      const ta = new THREE.Mesh(new THREE.BoxGeometry(20.06, 15.06, 2.2), plast('#DCC29A', 0.5, 0.2))
      ta.position.y = 7.5
      this.karton.add(b, ta)
      dod(this.karton)
      const cienM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
      for (const [w, h, x, y] of [[2, 44, 0, 0], [44, 2, 0, 3], [6, 44, -15, 0], [6, 44, 15, 0], [44, 8, 0, 19], [44, 8, 0, -19]]) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), cienM)
        l.position.set(x, y, 0)
        l.castShadow = true
        this.okiennica.add(l)
      }
      this.g.add(this.okiennica)
      for (let i = 0; i < 4; i++) {
        const kp = this.kaseta.clone(true)
        this.kasety.push(kp)
        this.g.add(kp)
      }
    }
    {
      const k = document.createElement('canvas')
      k.width = k.height = 512
      const c = k.getContext('2d')!
      c.filter = 'blur(22px)'
      c.fillStyle = 'rgba(8,20,30,0.62)'
      const s = 512 / 44
      c.beginPath()
      c.roundRect(256 - 5.6 * s, 256 - 11.0 * s, 11.2 * s, 22.0 * s, 1.6 * s)
      c.fill()
      const t = new THREE.CanvasTexture(k)
      t.colorSpace = THREE.SRGBColorSpace
      this.kontakt = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
      this.kontakt.rotation.x = -Math.PI / 2
      this.kontakt.position.y = 0.02
      this.g.add(this.kontakt)
    }
    void mergeGeometries
  }

  /** Pierścień i dioda: kolor, moc 0–1, wir = faza ogona (obrót), wypel = ile pierścienia świeci. */
  lampy(pier: StanLampy, led: StanLampy) {
    const zgasz = new THREE.Color('#8D949A')
    const k = new THREE.Color(pier.kolor)
    const kat = this.pierGeo.userData.kat as Float32Array
    const C = this.pierGeo.attributes.color as THREE.BufferAttribute
    const c = new THREE.Color()
    let sr = 0
    for (let i = 0; i < kat.length; i++) {
      let m = pier.moc
      if (pier.wir !== undefined) {
        const d = (((pier.wir - kat[i]) % 1) + 1) % 1
        m *= Math.max(0.1, Math.pow(1 - d, 1.5))
      }
      if (pier.wypel !== undefined) m *= THREE.MathUtils.smoothstep(pier.wypel - kat[i], -0.01, 0.015)
      sr += m
      c.copy(zgasz).lerp(k, m).multiplyScalar(1 + 0.12 * m)
      C.setXYZ(i, c.r, c.g, c.b)
    }
    sr /= kat.length
    C.needsUpdate = true
    const pm = this.poswiata.material as THREE.MeshBasicMaterial
    pm.color.copy(k).multiplyScalar(0.62 * sr)
    this.swPier.color.copy(k)
    this.swPier.intensity = 0 * sr
    const l = new THREE.Color(led.kolor)
    this.ledMat.color.copy(new THREE.Color('#7C848B')).lerp(l, led.moc).multiplyScalar(1 + 0.12 * led.moc)
    ;(this.poswLed.material as THREE.MeshBasicMaterial).color.copy(l).multiplyScalar(0.8 * led.moc)
    this.swLed.color.copy(l)
    this.swLed.intensity = 0 * led.moc
  }

  /** Przesunięcie wydruku na opasce „ucieta” (cm od krawędzi wiodącej). */
  przesunProjekt(p: number) {
    if (Math.abs(p - this.przesUc) < 0.002) return
    this.przesUc = p
    const t = this.teks.ucieta
    rysujOpaske((t.image as HTMLCanvasElement).getContext('2d')!, 8192 / OPASKA_DL, 'ucieta', p)
    t.needsUpdate = true
  }
  /** Pokazuje tylko wybrane części (np. samą kasetę). */
  tylko(...o: THREE.Object3D[]) {
    for (const c of this.g.children) c.visible = o.includes(c)
  }

  /** Wysokość kasety: 0 = włożona, >0 = wysunięta o tyle cm wzdłuż gniazda. */
  ustawKasete(gora: number, widoczna = true, pelna = 1) {
    const k = this.kaseta
    k.visible = widoczna
    const p = naProfilu((S_OTW + S_OTW_T) / 2)
    k.rotation.set(0.1017, 0, 0)
    k.position.set(0, p.y - 0.12 + gora, p.z)
    this.okno.visible = pelna > 0.001
    this.okno.scale.set(1, pelna, 1)
    this.okno.position.y = -5.6 - (1 - pelna) * 2.1
  }
  /** Stan wyjściowy: włożona kaseta, zamknięta pokrywa, narzędzia schowane. */
  zeruj() {
    this.g.position.set(0, 0, 0)
    this.g.rotation.set(0, 0, 0)
    this.g.visible = true
    for (const c of this.g.children) c.visible = true
    this.pokrywa.rotation.x = 0
    this.pokrywa.position.copy(this.zawias)
    this.ustawKasete(0)
    this.kaseta.scale.setScalar(1)
    this.opaska.siatka.visible = false
    this.opaskaK.siatka.visible = false
    this.kawalek.siatka.visible = false
    this.karta.visible = false
    this.patyczek.visible = false
    this.nozyczki.visible = false
    this.wtyk.visible = false
    for (const o of [this.spod, this.srubokret, this.podkladka, this.karton, this.okiennica, this.czujnik, this.silnik, ...this.kasety]) o.visible = false
    this.czujnik.position.set(0, 12.0, 6.4)
    this.czujnik.rotation.set(0, 0, 0)
    this.czujnik.scale.setScalar(1)
    this.silnik.position.set(3.6, 8.4, 7.6)
    this.silnik.rotation.set(0, 0, 0)
    this.srubokret.rotation.set(0, 0, 0)
    this.wcisnijPauze(0)
    this.grzej('glowica', 0)
    this.grzej('silnik', 0)
    this.kontakt.visible = true
    this.wlacznik.position.z = -12.2
    this.wcisnij(0)
    for (const [i, p] of this.przyciskiBok.entries()) p.position.x = (i ? -1 : 1) * (W / 2)
    this.przezrocz(1)
    this.czesci.glowica.position.set(0, 12.25, 8.35)
    this.czesci.glowica.rotation.set(0.22, 0, 0)
    this.czesci.czytnik.position.set(0, 6.35, -9.6)
    this.czesci.plyta.position.set(0, 1.6, 0)
    this.czesci.plyta.rotation.set(0, 0, 0)
    this.czesci.plyta.visible = false
    this.czesci.czytnik.scale.setScalar(1)
    this.czesci.walek.position.set(0, 11.05, 10.35)
    this.lampy({ kolor: ZIELEN, moc: 1 }, { kolor: POMARANCZ, moc: 0 })
  }
  wcisnij(x: number) {
    const n = naProfilu(S_PANEL)
    this.wysuwPrzycisk.position.set(0, -n.ny * 0.11 * x, -n.nz * 0.11 * x)
    for (const i of this.wysuwPrzycisk.userData.ikony as THREE.Mesh[]) i.position.set(0, n.ny * (0.335 - 0.11 * x), n.nz * (0.335 - 0.11 * x))
  }
  wcisnijPauze(x: number) {
    const n = naProfilu(S_PANEL)
    this.pauza.position.set(0, -n.ny * 0.09 * x, -n.nz * 0.09 * x)
    for (const i of this.pauza.userData.ikony as THREE.Mesh[]) i.position.set(0, n.ny * (0.305 - 0.09 * x), n.nz * (0.305 - 0.09 * x))
  }
  /** x > 0 = część rozżarzona, x < 0 = zimna (niebieska) */
  grzej(co: 'glowica' | 'silnik', x: number) {
    const m = this.grzane[co]
    m.emissive.set(x >= 0 ? '#FF3B14' : '#2C8CFF')
    m.emissiveIntensity = Math.abs(x) * (co === 'glowica' ? 1.1 : 0.9)
  }
  /** Drukarka odwrócona do góry nogami (p = 1), zawsze oparta o blat. */
  odwroc(p: number) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.1017 * p).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI * p))
    this.g.quaternion.copy(q)
    let min = 99
    const v = new THREE.Vector3()
    for (const r of PROFIL.p) for (const x of [-W / 2, W / 2]) min = Math.min(min, v.set(x, r.y, r.z).applyQuaternion(q).y)
    this.g.position.y = -min * Math.min(1, p * 8)
    this.spod.visible = p > 0.02
    this.kontakt.visible = p < 0.02
    this.g.updateMatrixWorld(true)
  }
  /** Punkt z układu drukarki w układzie sceny (po odwróceniu). */
  wSwiecie(x: number, y: number, z: number): [number, number, number] {
    const v = new THREE.Vector3(x, y, z)
    this.g.localToWorld(v)
    return [v.x, v.y, v.z]
  }
  przezrocz(o: number) {
    for (const m of [this.biale, this.wnetrze]) {
      m.transparent = o < 0.999
      m.opacity = m === this.wnetrze ? Math.max(0, (o - 0.2) / 0.8) : o
      m.depthWrite = o > 0.5
      m.visible = m.opacity > 0.01
    }
  }
}

/** Miejsce wylotu opaski ze szczeliny. */
export const WYLOT = (() => {
  const p = naProfilu(S_SZCZELINA)
  return { z: p.z - 0.4, y: p.y }
})()
