import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { LCD_H, LCD_W, rysujLcd, type StanLcd } from './lcd200'
import { EKRAN230, PAR200 } from './obudowa200'
import { plotno, type Drukarka } from './model'

// Piksele wyświetlacza ZT230: komunikat z ekranu rozpada się na kostki, które lecą i układają się w wielkie słowo za drukarką
// (albo z jednego słowa w drugie). Na końcu lotu na kostkach staje zwykłe, gładkie słowo, więc litery są zawsze całe.

/** zbiór punktów: środki komórek w świecie, bok komórki i obrót (radiany wokół osi y); punkty od lewej do prawej */
export type Uklad = { p: V3[]; bok: number; a: number }

const los = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const PAM = new Map<string, unknown>()
const raz = <T,>(kl: string, f: () => T): T => {
  if (!PAM.has(kl)) PAM.set(kl, f())
  return PAM.get(kl) as T
}

/** ciemne punkty dwóch wierszy tekstu na wyświetlaczu, w świecie (na szybce) */
export const zLcd = (s: StanLcd): Uklad =>
  raz('lcd' + JSON.stringify(s), () => {
    const k = rysujLcd(s)
    const sk = k.width / LCD_W
    const dane = k.getContext('2d')!.getImageData(0, 0, k.width, k.height).data
    const K = 3 // bok komórki w jednostkach rysunku wyświetlacza
    const z = PAR200.ZT230.zGora
    const [x0, x1] = EKRAN230.x
    const [y0, y1] = EKRAN230.y
    const p: V3[] = []
    // sam tekst: bez ramki, linii i ikony
    for (let x = 40; x < LCD_W - 40; x += K)
      for (let y = 40; y < 214; y += K) {
        if (s.ramka && (y < 74 || y > 182)) continue
        const i = (Math.floor((y + K / 2) * sk) * k.width + Math.floor((x + K / 2) * sk)) * 4
        if (dane[i] > 90) continue
        const wy = y1 - ((y + K / 2) / LCD_H) * (y1 - y0)
        p.push([x0 + ((x + K / 2) / LCD_W) * (x1 - x0), wy, z(wy) + 0.12])
      }
    return { p, bok: (K / LCD_W) * (x1 - x0), a: 0 }
  })

/** komórki wielkiego słowa stojącego w punkcie poz (środek wersalików), o wysokości h i obrocie a; wierszy = ile komórek na wysokość litery */
export const zeSlowa = (d: Drukarka, tx: string, poz: V3, h: number, a: number, wierszy = 17): Uklad =>
  raz(`slowo${tx}|${poz.map((v) => v.toFixed(2))}|${h.toFixed(2)}|${a.toFixed(3)}|${wierszy}`, () => {
    const m = d.haslo(tx, [0, 0, 0], 1, 0, '#FFFFFF', 0)
    const im = (m.material as THREE.MeshBasicMaterial).map!.image as HTMLCanvasElement
    const [w1, dy] = [m.scale.x, m.position.y]
    const cap = im.width / w1 // piksele płótna na wysokość wersalików
    const N = 4 // próbki na bok komórki
    const kom = 1 / wierszy
    const sk = (N * wierszy) / cap
    const k = plotno(Math.ceil(im.width * sk), Math.ceil(im.height * sk))
    const c = k.getContext('2d', { willReadFrequently: true })!
    c.imageSmoothingQuality = 'high'
    c.drawImage(im, 0, 0, k.width, k.height)
    const q = c.getImageData(0, 0, k.width, k.height).data
    // siatka zaczyna się dokładnie na linii pisma
    const dol = (im.height / 2 + (0.5 + dy) * cap) * sk
    const p: V3[] = []
    for (let i = 0; i * N < k.width; i++)
      for (let j = -1; j <= wierszy; j++) {
        let s = 0
        for (let u = 0; u < N; u++)
          for (let v = 0; v < N; v++) {
            const X = i * N + u
            const Y = Math.floor(dol - (j + 1) * N + v)
            if (X < k.width && Y >= 0 && Y < k.height) s += q[(Y * k.width + X) * 4 + 3]
          }
        if (s / (N * N * 255) < 0.5) continue
        const x = (i + 0.5) * kom - w1 / 2
        const y = (j + 0.5) * kom - 0.5
        // odrobinę za płaszczyzną słowa, żeby gładkie litery stanęły na wierzchu
        p.push([poz[0] + x * h * Math.cos(a) - 0.25 * Math.sin(a), poz[1] + y * h, poz[2] - x * h * Math.sin(a) - 0.25 * Math.cos(a)])
      }
    return { p, bok: kom * h, a }
  })

export type Lot = { a: number; b: number; k0: string; k1: string; luk?: (z: V3, do_: V3, i: number) => [V3, V3] }

export class Piksele {
  m: THREE.InstancedMesh
  private n = 0
  constructor(d: Drukarka, private N = 5200) {
    const g = new THREE.BoxGeometry(1, 1, 1)
    // jasność ścian: przód w pełnym kolorze słowa, boki ciemniejsze, więc obracająca się kostka ma bryłę
    const cien = [0.72, 0.72, 0.9, 0.55, 1, 0.6]
    const kol = new Float32Array(24 * 3)
    cien.forEach((v, s) => kol.fill(v, s * 12, s * 12 + 12))
    g.setAttribute('color', new THREE.BufferAttribute(kol, 3))
    this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), N)
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.m.setColorAt(0, new THREE.Color('#FFFFFF'))
    this.m.frustumCulled = false
    this.m.castShadow = this.m.receiveShadow = false
    this.m.visible = false
    d.g.add(this.m)
    d.poZeruj.push(() => {
      this.m.visible = false
      this.n = 0
    })
  }
  private M = new THREE.Matrix4()
  private Q = new THREE.Quaternion()
  private E = new THREE.Euler()
  private P = new THREE.Vector3()
  private S = new THREE.Vector3()
  private C = new THREE.Color()
  private C2 = new THREE.Color()
  private dodaj(x: number, y: number, z: number, sx: number, sz: number, rx: number, ry: number, rz: number) {
    if (this.n >= this.N) return
    this.E.set(rx, ry, rz, 'YXZ')
    this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E), this.S.set(sx, sx, sz))
    this.m.setMatrixAt(this.n, this.M)
    this.m.setColorAt(this.n, this.C)
    this.n++
  }
  private pokaz() {
    this.m.visible = this.n > 0
    this.m.count = this.n
    this.m.instanceMatrix.needsUpdate = true
    this.m.instanceColor!.needsUpdate = true
  }
  /** kostki lecą z układu z do układu u między a i b; kolejne litery startują od lewej do prawej */
  lec(t: number, z: Uklad, u: Uklad, o: Lot) {
    if (t < o.a || !z.p.length || !u.p.length) return
    const n = Math.max(z.p.length, u.p.length)
    const D = o.b - o.a
    const LOT = 0.62 * D
    this.C2.set(o.k1)
    const C1 = new THREE.Color(o.k0)
    for (let i = 0; i < n; i++) {
      const p0 = z.p[Math.floor((i * z.p.length) / n)]
      const p3 = u.p[Math.floor((i * u.p.length) / n)]
      const st = o.a + (D - LOT) * (0.72 * (i / n) + 0.28 * los(i, 1))
      const x0 = Math.max(0, Math.min(1, (t - st) / LOT))
      const x = x0 * x0 * (3 - 2 * x0)
      const [p1, p2] = o.luk
        ? o.luk(p0, p3, i)
        : ([
            [p0[0] + 7 * (los(i, 2) - 0.5), p0[1] + 2 + 7 * los(i, 3), p0[2] + 12 + 12 * los(i, 4)],
            [p3[0] + 0.12 * (p0[0] - p3[0]) + 8 * (los(i, 5) - 0.5), p3[1] + 12 + 12 * los(i, 6), p3[2] + 12],
          ] as [V3, V3])
      const y = 1 - x
      const [b0, b1, b2, b3] = [y * y * y, 3 * y * y * x, 3 * y * x * x, x * x * x]
      const ob = Math.sin(Math.PI * x) // obrót tylko w locie
      const s = (z.bok + (u.bok * 1.04 - z.bok) * x) * (1 - 0.25 * ob)
      this.C.copy(C1).lerp(this.C2, Math.min(1, x * 3.2))
      this.dodaj(
        b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
        b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
        b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2],
        s, s * (0.12 + 0.88 * ob),
        ob * 3.1 * (los(i, 7) - 0.5), z.a + (u.a - z.a) * x + ob * 3.4 * (los(i, 8) - 0.5), ob * 2 * (los(i, 9) - 0.5)
      )
    }
    this.pokaz()
  }
  /** kostki układu z odrywają się od a (od lewej do prawej) i spadają; predkosc = siła wyrzutu do przodu [cm/s], g = przyspieszenie [cm/s²] */
  sypnij(t: number, z: Uklad, o: { a: number; kolor: string; dl?: number; v?: number; g?: number; sk?: number; bok?: number }) {
    if (t < o.a) return
    const { dl = 0.34, v = 9, g = 60, sk = 1, bok = z.bok } = o
    this.C.set(o.kolor)
    z.p.forEach((p, i) => {
      const x = Math.max(0, t - o.a - dl * (0.7 * (i / z.p.length) + 0.3 * los(i, 1)))
      if (x > 2.2) return
      const f = Math.min(1, x * 5)
      const [ca, sa] = [Math.cos(z.a), Math.sin(z.a)]
      const [bx, pz] = [v * 0.7 * (los(i, 2) - 0.5) * x, v * (0.3 + 0.7 * los(i, 3)) * x]
      this.dodaj(p[0] + (bx * ca + pz * sa) * sk, p[1] + (v * 0.35 * los(i, 4) * x - 0.5 * g * x * x) * sk, p[2] + (pz * ca - bx * sa) * sk, bok, bok * (0.12 + 0.88 * f), f * 9 * x * (los(i, 5) - 0.5), z.a + f * 9 * x * (los(i, 6) - 0.5), 0)
    })
    this.pokaz()
  }
}

/** Przejście w kwadratach: ekran 1920 × 1080 wypełnia się polami siatki od punktu (x, y); u 0..1. null = cały kadr, 'M0 0Z' = nic. */
export const mozaika = (x: number, y: number, u: number, K = 60): string | null => {
  if (u <= 0) return 'M0 0Z'
  if (u >= 1) return null
  const R = Math.max(...[0, 1920].flatMap((a) => [0, 1080].map((b) => Math.hypot(a - x, b - y))))
  const PAS = 0.3 // jaka część przejścia to rośnięcie jednego pola
  let s = ''
  for (let i = 0; i < 1920 / K; i++)
    for (let j = 0; j < 1080 / K; j++) {
      const [cx, cy] = [(i + 0.5) * K, (j + 0.5) * K]
      const r = Math.hypot(cx - x, cy - y) / R
      const w = Math.max(0, Math.min(1, (u - (1 - PAS) * (0.88 * r + 0.12 * los(i * 41 + j, 11))) / PAS))
      if (w <= 0) continue
      const b = w >= 1 ? K / 2 : (K / 2) * (1 - (1 - w) ** 2)
      s += w >= 1 ? `M${i * K} ${j * K}h${K}v${K}h${-K}Z` : `M${(cx - b).toFixed(1)} ${(cy - b).toFixed(1)}h${(2 * b).toFixed(1)}v${(2 * b).toFixed(1)}h${(-2 * b).toFixed(1)}Z`
    }
  return s || 'M0 0Z'
}
