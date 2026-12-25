import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { KREATOR, ZSU, jednostki, monitorOkien, otworz, warstwa, type Warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { CZERW, IOQ, SPR, czerwono, jasno, lot, type Kl } from './Film'
import { KL, kadry200, lcdObok, menu200, poz, type KrokMenu } from './Zestaw200'
import { Kabel, zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import { ET_X, plotno, tekstura, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, oknoSlowa, panel, poWlaczeniu200, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Drukarki nie widać w sieci (kabel). Motyw: węzły i połączenia. Komputer, router i drukarka to trzy węzły jednej siatki rozpiętej na cały
// kadr; paczki danych skaczą od węzła do węzła i odbijają się od przerwanego połączenia. Kolor diody NETWORK zalewa kadr tą samą drogą:
// biegnie po połączeniach do sąsiednich węzłów, a węzły rosną. Zbliżenia otwierają się w okrągłych węzłach, a adres to cztery kostki.

const BIEL = '#FFFFFF'
const NIC = 'M0 0Z'
type P2 = [number, number]

// ───────────────────────── plan siatki (cm) ─────────────────────────

const BOK = 76
const WD: V3 = [0, 0, 0]
const WR: V3 = [-BOK / 2, 0, -0.866 * BOK]
const WK: V3 = [-1.5 * BOK, 0, -0.866 * BOK]
const M = monitorOkien(WK)
const RR = 14.5 // promień węzła routera
const RP = 25
const RK = 23
const PRZERWA: P2 = [0.37, 0.53] // przerwa na drodze od routera do drukarki
const GN = (i: number): V3 => [WR[0] - 5.4 + 2.7 * i, 2.1, WR[2] + 6.02] // gniazda routera
const naL = (u: number, y = 0): V3 => [lerp(WR[0], WD[0], u), y, lerp(WR[2], WD[2], u)]

type Pal = { siec: string; wez: string; ring: string; droga: string; pacz: string }
const JASNA: Pal = { siec: '#C6D1D8', wez: '#F8FAFB', ring: TUSZ, droga: TUSZ, pacz: TUSZ }
const CZERWONA: Pal = { siec: '#E8675E', wez: '#A31711', ring: BIEL, droga: BIEL, pacz: BIEL }
const ZIELONA: Pal = { siec: '#4BB97A', wez: '#0D7538', ring: BIEL, droga: BIEL, pacz: BIEL }

// ───────────────────────── siatka, paczki, kostki adresu ─────────────────────────

const plaskie = (o: number) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: o })
const KP = 8.6 // bok paczki
const KA = 13 // bok kostki adresu
/** jeden skok paczki: od, do, skąd, dokąd, wysokość łuku */
type Skok = [number, number, V3, V3, number]
type Lot = { S: Skok[]; zn?: number }

class Siatka {
  g = new THREE.Group()
  private linie: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private kropki: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
  private wezly: { tarcza: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; ring: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> }[] = []
  private pasy: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = []
  private np = 0
  private pacz: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] = []
  private adr: { g: THREE.Group; k: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>; a: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; b: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> }[] = []
  private krop: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] = []
  private cyfry = new Map<string, THREE.Texture>()
  constructor(d: Drukarka) {
    const P: number[] = []
    const A: number[] = []
    const Q: number[] = []
    const B: number[] = []
    const moc = (x: number, z: number) => 1 - k(Math.hypot(x + 20, z + 20), 150, 330, (v) => v)
    const wierz = (T: number[], C: number[], x: number, z: number) => {
      T.push(x, 0, z)
      C.push(1, 1, 1, moc(x, z))
    }
    const N: P2[] = []
    for (let i = -7; i <= 7; i++) for (let j = -5; j <= 5; j++) {
      const p: P2 = [BOK * (i + j / 2), 0.866 * BOK * j]
      if (Math.hypot(p[0] + 20, p[1] + 20) < 345) N.push(p)
    }
    N.forEach(([x, z], i) => {
      for (let q = 0; q < 28; q++) {
        const [a, b] = [(q / 28) * 2 * Math.PI, ((q + 1) / 28) * 2 * Math.PI]
        wierz(Q, B, x, z)
        wierz(Q, B, x + 3.1 * Math.cos(a), z + 3.1 * Math.sin(a))
        wierz(Q, B, x + 3.1 * Math.cos(b), z + 3.1 * Math.sin(b))
      }
      for (const [u, v] of N.slice(i + 1)) {
        const l = Math.hypot(u - x, v - z)
        if (l > BOK * 1.05) continue
        const [nx, nz] = [(-(v - z) / l) * 0.5, ((u - x) / l) * 0.5]
        // dzielona na odcinki, żeby krycie malało płynnie z odległością
        for (let q = 0; q < 4; q++) {
          const f = (w: number, s: number): P2 => [lerp(x, u, w) + s * nx, lerp(z, v, w) + s * nz]
          const R = [f(q / 4, -1), f(q / 4, 1), f((q + 1) / 4, 1), f((q + 1) / 4, -1)]
          for (const j of [0, 1, 2, 0, 2, 3]) wierz(P, A, ...R[j])
        }
      }
    })
    const siatka = (T: number[], C: number[], y: number, ro: number) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(T), 3))
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 4))
      const mt = plaskie(1)
      mt.vertexColors = true
      const m = new THREE.Mesh(g, mt)
      m.position.y = y
      m.renderOrder = ro
      m.frustumCulled = false
      this.g.add(m)
      return m
    }
    this.linie = siatka(P, A, 0.03, -14)
    this.kropki = siatka(Q, B, 0.035, -13)
    for (const [w, r] of [[WD, RP], [WR, RR], [WK, RK]] as [V3, number][]) {
      const kolo = (a: number, b: number, y: number, ro: number) => {
        const m = new THREE.Mesh(a ? new THREE.RingGeometry(a, b, 96) : new THREE.CircleGeometry(b, 96), plaskie(1))
        m.rotation.x = -Math.PI / 2
        m.position.set(w[0], y, w[2])
        m.renderOrder = ro
        this.g.add(m)
        return m as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>
      }
      this.wezly.push({ tarcza: kolo(0, r, 0.06, -8), ring: kolo(r - 1.7, r, 0.065, -7) })
    }
    for (let i = 0; i < 9; i++) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
      g.setIndex([0, 1, 2, 0, 2, 3])
      const m = new THREE.Mesh(g, plaskie(1))
      m.frustumCulled = false
      m.renderOrder = -12 + i * 0.1
      this.g.add(m)
      this.pasy.push(m)
    }
    const bryla = (a: number, r: number, kol: string) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(a, a, a, 4, r), new THREE.MeshPhysicalMaterial({ color: kol, roughness: 0.45, clearcoat: 0.25 }))
      m.castShadow = m.receiveShadow = true
      return m
    }
    for (let i = 0; i < 4; i++) {
      const m = bryla(KP, 1.1, TUSZ)
      this.g.add(m)
      this.pacz.push(m)
      const g = new THREE.Group()
      const kk = bryla(KA, 1.3, '#FBFCFC')
      const lico = (gora: boolean) => {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(KA - 1.6, KA - 1.6), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6 }))
        if (gora) {
          f.rotation.x = -Math.PI / 2
          f.position.y = KA / 2 + 0.02
        } else f.position.z = KA / 2 + 0.02
        g.add(f)
        return f as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
      }
      g.add(kk)
      this.g.add(g)
      this.adr.push({ g, k: kk, a: lico(false), b: lico(true) })
      if (i < 3) {
        const s = bryla(2.7, 0.5, TUSZ)
        this.g.add(s)
        this.krop.push(s)
      }
    }
    d.g.add(this.g)
    this.ukryj()
  }
  ukryj() {
    this.g.visible = false
    this.np = 0
    for (const m of [...this.pasy, ...this.pacz, ...this.krop]) m.visible = false
    for (const a of this.adr) a.g.visible = false
  }
  /** podłoga z siatką i trzema węzłami; glowne = czy widać węzły urządzeń */
  plansza(p: Pal, glowne = 1) {
    this.g.visible = true
    this.linie.material.color.set(p.siec)
    this.kropki.material.color.set(p.siec)
    for (const { tarcza, ring } of this.wezly) {
      tarcza.visible = ring.visible = glowne > 0.003
      tarcza.material.color.set(p.wez)
      ring.material.color.set(p.ring)
      tarcza.material.opacity = ring.material.opacity = glowne
    }
  }
  /** odcinek połączenia a→b od ułamka u0 do u1; sk0 / sk1 = ścięcie końca (cm) */
  pas(a: V3, b: V3, u0: number, u1: number, kol: string, szer = 5, sk0 = 0, sk1 = 0, moc = 1) {
    const m = this.pasy[this.np++]
    if (!m || u1 - u0 < 0.002 || moc < 0.003) return
    const l = Math.hypot(b[0] - a[0], b[2] - a[2])
    const [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]
    const w = szer / 2
    const q = (u: number, s: number, sc: number): V3 => {
      const e = u * l + s * sc
      return [a[0] + dx * e - dz * w * s, 0.045 + 0.002 * this.np, a[2] + dz * e + dx * w * s]
    }
    const P = m.geometry.attributes.position as THREE.BufferAttribute
    ;[q(u0, -1, sk0), q(u0, 1, sk0), q(u1, 1, sk1), q(u1, -1, sk1)].forEach((v, i) => P.setXYZ(i, ...v))
    P.needsUpdate = true
    m.material.color.set(kol)
    m.material.opacity = moc
    m.visible = true
  }
  /** paczka i skacze po kolejnych węzłach: w locie obraca się o ćwierć obrotu, przy lądowaniu lekko się spłaszcza */
  paczka(i: number, t: number, { S, zn }: Lot, kol: string) {
    const m = this.pacz[i]
    const wy = zn === undefined ? 1 : 1 - k(t, zn, zn + 0.16, IN)
    if (t < S[0][0] - 0.14 || wy < 0.01) return
    const sk = k(t, S[0][0] - 0.14, S[0][0] + 0.02, OUT) * wy
    let j = 0
    while (j + 1 < S.length && t >= S[j + 1][0]) j++
    const [a, b, A, C, h] = S[j]
    const u = clamp01((t - a) / (b - a))
    const kier = (q: Skok) => Math.atan2(q[3][0] - q[2][0], q[3][2] - q[2][2])
    const f0 = j ? kier(S[j - 1]) : kier(S[0])
    let f1 = kier(S[j])
    // sześcian wygląda tak samo co 90°, więc wystarczy najkrótszy obrót
    const cw = Math.PI / 2
    f1 = f0 + ((((f1 - f0 + cw / 2) % cw) + cw) % cw) - cw / 2
    const y0 = lerp(A[1], C[1], u) + 4 * h * u * (1 - u)
    const td = t - b
    const lad = td > 0 ? 0.24 * Math.exp(-td * 15) * Math.cos(td * 26) : 0
    const przed = j + 1 < S.length ? 0.16 * k(t, S[j + 1][0] - 0.09, S[j + 1][0], IN) : 0
    const roz = u > 0 && u < 1 ? -0.12 * Math.sin(Math.PI * u) : 0
    const sy = (1 - Math.max(-0.1, lad) - przed - roz) * sk
    m.visible = true
    m.material.color.set(kol)
    m.scale.set((1 + 0.45 * (1 - sy / Math.max(0.01, sk))) * sk, sy, (1 + 0.45 * (1 - sy / Math.max(0.01, sk))) * sk)
    m.position.set(lerp(A[0], C[0], u), y0 + (KP / 2) * sy, lerp(A[2], C[2], u))
    const os = new THREE.Vector3(Math.cos(kier(S[j])), 0, -Math.sin(kier(S[j])))
    m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), lerp(f0, f1, u))
    m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(os, (Math.PI / 2) * u))
  }
  private cyfra(tx: string) {
    let t = this.cyfry.get(tx)
    if (!t) {
      const p = plotno(512, 512)
      const c = p.getContext('2d')!
      const r = [0, 430, 330, 246][tx.length]
      c.font = `800 ${r}px ${FONT}`
      c.textAlign = 'center'
      c.textBaseline = 'alphabetic'
      c.fillStyle = TUSZ
      c.fillText(tx, 256, 256 + r * 0.364)
      this.cyfry.set(tx, (t = tekstura(p)))
    }
    return t
  }
  /** cztery części adresu: poz = środek podstawy kostki, a = z przodu, b = po obrocie (obr 0..1) */
  adres(q: { poz: (i: number) => V3 | null; a: string[]; b?: string[]; obr?: (i: number) => number; sk?: number | ((i: number) => number); kropki?: number; obrY?: number }) {
    const { poz, a, b = a, obr = () => 0, sk = 1, kropki = 1, obrY = 0 } = q
    const L = [0, 1, 2, 3].map(poz)
    const ski = typeof sk === 'function' ? sk : () => sk
    this.adr.forEach((z, i) => {
      const p = L[i]
      const s = ski(i)
      if (!p || s < 0.01) return
      const u = obr(i)
      // toczy się po krawędzi: środek unosi się w połowie obrotu
      const kat = (Math.PI / 2) * u
      const un = (KA / 2) * (Math.sin(kat) + Math.cos(kat) - 1) + 3.5 * Math.sin(Math.PI * u)
      z.g.visible = true
      z.g.position.set(p[0], p[1] + (KA / 2 + un) * s, p[2])
      z.g.scale.setScalar(s)
      // nowa cyfra jest na górnej ściance dopiero, gdy kostka zaczyna się toczyć
      z.b.material.opacity = k(u, 0, 0.25, (v) => v)
      z.b.visible = u > 0.002
      z.g.rotation.set(kat, obrY, 0, 'YXZ')
      for (const [m, tx] of [[z.a, a[i]], [z.b, b[i]]] as const) {
        const t = this.cyfra(tx)
        if (m.material.map !== t) {
          m.material.map = t
          m.material.needsUpdate = true
        }
      }
    })
    this.krop.forEach((m, i) => {
      const [p, r] = [L[i], L[i + 1]]
      if (!p || !r || kropki < 0.01) return
      const s = ski(i) * kropki
      m.visible = true
      m.scale.setScalar(s)
      m.position.set((p[0] + r[0]) / 2, Math.min(p[1], r[1]) + 1.35 * s, (p[2] + r[2]) / 2 + (KA / 2 - 1.6) * ski(i))
      m.rotation.set(0, obrY, 0)
    })
  }
}
type Wlasne = { s: Siatka; kabel: Kabel; wtyk: THREE.Group; kolor: string }
const WL = new WeakMap<Drukarka, Wlasne>()
const moje = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const mk = d.dod.kabelSieci.m.material as THREE.MeshPhysicalMaterial
  const drugi = mk.clone() // kabel komputera: ten sam wygląd, własny kolor
  const wtyk = d.dod.wtykRJ2.clone()
  wtyk.traverse((x) => {
    if (x instanceof THREE.Mesh && x.material === mk) x.material = drugi
  })
  const n: Wlasne = { s: new Siatka(d), kabel: new Kabel(0.3, drugi, 90), wtyk, kolor: `#${mk.color.getHexString()}` }
  d.g.add(n.kabel.m, wtyk)
  const ukryj = () => {
    n.s.ukryj()
    n.kabel.m.visible = wtyk.visible = false
    mk.color.set(n.kolor)
  }
  d.poZeruj.push(ukryj)
  ukryj()
  WL.set(d, n)
  return n
}

// ───────────────────────── przejście: kolor biegnie po połączeniach ─────────────────────────

/** Nowa scena wchodzi siecią: od punktu p biegną połączenia do sąsiednich węzłów, a węzły rosną, aż zaleją cały kadr. */
const wezlami = (a: number, p: V3 | ((t: number) => V3), kadr: (t: number) => Kadr, dl = 0.62): NonNullable<Ujecie['sc']> => (t) => {
  if (t >= a + dl) return null
  if (t < a) return NIC
  const [X, Y] = naEkran(kadr(t), typeof p === 'function' ? p(t) : p)
  const [x0, y0] = [Math.max(-150, Math.min(2070, X)), Math.max(-150, Math.min(1230, Y))]
  const q = 330
  const ost = (q / Math.sqrt(3)) * 1.05
  const W: { n: number; x: number; y: number; ox: number; oy: number }[] = []
  for (let i = -8; i <= 8; i++)
    for (let j = -6; j <= 6; j++) {
      const n = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j))
      const [x, y] = [x0 + q * (i + j / 2), y0 + q * 0.866 * j]
      if (x < -ost - 20 || x > 1940 + ost || y < -ost - 20 || y > 1100 + ost) continue
      // sąsiad bliżej środka, od którego przyszło połączenie: ten najbliżej prostej do środka
      let [ii, jj] = [0, 0]
      let min = Infinity
      for (const [di, dj] of n ? [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] : []) {
        const [a1, b1] = [i + di, j + dj]
        if (Math.max(Math.abs(a1), Math.abs(b1), Math.abs(a1 + b1)) !== n - 1) continue
        const e = Math.hypot(a1 + b1 / 2, 0.866 * b1)
        if (e < min) [min, ii, jj] = [e, a1, b1]
      }
      W.push({ n, x, y, ox: x0 + q * (ii + jj / 2), oy: y0 + q * 0.866 * jj })
    }
  const nm = Math.max(...W.map((w) => w.n))
  const u = (t - a) / dl
  const kr = 0.5 / Math.max(1, nm)
  let D = ''
  for (const w of W) {
    const s = w.n * kr
    const l = w.n ? k(u, s - kr, s, IO) : 1
    if (l <= 0) continue
    if (w.n && l > 0.01) {
      const [ex, ey] = [lerp(w.ox, w.x, l), lerp(w.oy, w.y, l)]
      const g = 13 / Math.hypot(w.x - w.ox, w.y - w.oy)
      const [nx, ny] = [-(w.y - w.oy) * g, (w.x - w.ox) * g]
      // kierunek obiegu taki sam jak w kołach, inaczej wspólna część by się wycinała
      D += `M${(w.ox + nx).toFixed(1)} ${(w.oy + ny).toFixed(1)}L${(ex + nx).toFixed(1)} ${(ey + ny).toFixed(1)}L${(ex - nx).toFixed(1)} ${(ey - ny).toFixed(1)}L${(w.ox - nx).toFixed(1)} ${(w.oy - ny).toFixed(1)}Z`
    }
    const r = lerp(0, 46, k(u, s, s + 0.1, OUT)) + (ost - 46) * k(u, s + 0.04, s + 0.5, IOQ)
    if (r > 0.5) D += `M${(w.x - r).toFixed(1)} ${w.y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
  }
  return D || NIC
}
/** przesuwa kadr tak, żeby jego środek wypadł w punkcie (x, y) px */
const wPunkt = (c: Kadr, x: number, y: number): Kadr => ({ ...wBok(c, (x - 960) / 1920), dy: (c.dy ?? 0) + (y - 540) / 1080 })

// ───────────────────────── wydruki (ZT220) ─────────────────────────

const druczek = (W: [string, string][], tyt: string): Nadruk => (c, s) => {
  c.fillStyle = '#15171A'
  c.textAlign = 'left'
  c.font = `800 ${0.52 * s}px Menlo, Consolas, monospace`
  c.fillText(tyt, 0.6 * s, 0.98 * s)
  c.fillRect(0.6 * s, 1.2 * s, 9.1 * s, 0.05 * s)
  c.font = `700 ${0.46 * s}px Menlo, Consolas, monospace`
  W.forEach(([w, u], i) => {
    c.fillText(w, 0.6 * s, (1.86 + i * 0.62) * s)
    c.fillText(u, 6.1 * s, (1.86 + i * 0.62) * s)
  })
}
/** zapis jak na etykietach konfiguracji ZT200: najpierw wartość, potem nazwa */
const ETYKIETY = [
  druczek([['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE']], 'PRINTER CONFIGURATION'),
  druczek([['ALL', 'IP PROTOCOL'], ['000.000.000.000', 'IP ADDRESS'], ['255.255.255.000', 'SUBNET'], ['000.000.000.000', 'GATEWAY']], 'Network Configuration'),
]
const UG = 0.6
const P1 = 5.55
const P2K = P1 + 5.4
const wydruk = (d: Drukarka, p: number) => {
  d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: UG })
  if (p < 0.02) return
  const kon = -0.2 + p
  const e = kon - 1.55 * (1 - k(p, 0, 1.2, (v) => v))
  if (e < kon - 0.01) d.wydruk.ustaw(Math.max(-1.75, e), kon, (s) => tor(s, UG), ET_X, p, 'puste')
  else d.wydruk.g.visible = false
  if (e > -1.74) wlasnaTasma(d, 'zt200-siec', () => ETYKIETY).ustaw(-1.75, e, (s) => tor(s, UG), ET_X, p + 0.001, 'druk')
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB, ED, DIODY, PAN } = kadry200(H)
  const ZL = zlacza(H.w)
  const [RJ, US, WY] = [ZL.sieciowe, ZL.usb, ZL.wlacznik]
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const MODEL = Z230 ? 'zt230' : 'zt220'

  // ───── chwile ─────
  const NIE = T(1, 'nie') - 0.04
  const LUZ = T(2, 'czuje') - 0.1 // widać wtyczkę, która nie siedzi do końca
  const OK3 = T(3, 'z') - 0.1 // otwierają się dwa węzły
  const WP = T(3, 'tyłu') + 0.04 // wtyczka do końca w drukarce
  const WRO = T(3, 'router') + 0.08 // i w routerze
  const OK3B = T(3, 'spróbuj') + 0.02
  const KOUT = T(3, 'innego') - 0.12 // stary kabel wychodzi
  const KIN = T(3, 'kabla') + 0.26 // nowy wchodzi
  const POUT = T(3, 'innego', 2) + 0.02
  const PIN = T(3, 'portu') + 0.18
  const LACZ = PIN + 0.04 // połączenie całe
  const CZE = T(4, 'świeci') - 0.02
  const MIL = T(4, 'nie') - 0.06 // sieć nie odpowiada
  const MOC = s8 + 0.5
  const got = T(8, 'gotowe')
  const JA9 = s9 + 0.2
  const ZER9 = T(9, 'nic') + 0.02
  const USZ = T(9, 'uszkodzona') - 0.02
  const zgl = T(9, 'zgłoś')
  // ZT220
  const HOLD = Z230 ? -9 : T(5, 'wysuwu') - 0.06
  const REL = HOLD + 2.1
  const DR = [REL + 0.12, REL + 0.98]
  const OFF = Z230 ? 1e6 : T(6, 'drukarkę') + 0.06
  const HO2 = Z230 ? 1e6 : T(6, 'anulowania') - 0.08
  const HO3 = Z230 ? 1e6 : T(6, 'pauzy') - 0.06
  const ON = Z230 ? 1e6 : T(6, 'włącz') + 0.2
  const OK6: P2 = Z230 ? [1e6, 1e6] : [T(6, 'wyłącz') - 0.34, s7 + 0.1]
  // ZT230: ekran na zmianę, potem menu
  const KRO: KrokMenu[] = []
  let RES = 1e6
  if (Z230) {
    const w = T(6, 'wejdź')
    const wyb = T(6, 'wybierz')
    const wpi = T(6, 'wpisz')
    const PROT = ['ALL', 'DHCP', 'PERMANENT']
    KRO.push(
      { t: w + 0.02, kl: KL.lewy, lcd: { menu: 0 } },
      { t: w + 0.24, kl: KL.wPrawo, lcd: { menu: 1 } },
      { t: w + 0.42, kl: KL.wPrawo, lcd: { menu: 2 } },
      { t: T(6, 'sieci') - 0.02, kl: KL.ok, lcd: { ...poz('IP ADDRESS', '000.000.000.000'), prawy: 'NEXT' } },
      { t: wyb - 0.24, kl: KL.wPrawo, lcd: { ...poz('SUBNET MASK', '255.255.255.000'), prawy: 'NEXT' } },
      { t: wyb - 0.06, kl: KL.wPrawo, lcd: { ...poz('GATEWAY', '000.000.000.000'), prawy: 'NEXT' } },
      { t: wyb + 0.12, kl: KL.wPrawo, lcd: poz('IP PROTOCOL', PROT[0]) },
      { t: T(6, 'adres', 1) + 0.16, kl: KL.wGore, lcd: poz('IP PROTOCOL', PROT[1]) },
      { t: T(6, 'stały') + 0.02, kl: KL.wGore, lcd: poz('IP PROTOCOL', PROT[2]) },
      { t: wpi - 0.3, kl: KL.wLewo, lcd: { ...poz('GATEWAY', '000.000.000.000'), prawy: 'NEXT' } },
      { t: wpi - 0.16, kl: KL.wLewo, lcd: { ...poz('SUBNET MASK', '255.255.255.000'), prawy: 'NEXT' } },
      { t: wpi - 0.02, kl: KL.wLewo, lcd: { ...poz('IP ADDRESS', '000.000.000.000'), prawy: 'NEXT' } },
      { t: wpi + 0.22, kl: KL.wGore, lcd: { ...poz('IP ADDRESS', '192.000.000.000'), prawy: 'NEXT' } },
      { t: wpi + 0.42, kl: KL.wGore, lcd: { ...poz('IP ADDRESS', '192.168.000.000'), prawy: 'NEXT' } },
      { t: wpi + 0.62, kl: KL.wGore, lcd: { ...poz('IP ADDRESS', '192.168.001.000'), prawy: 'NEXT' } },
      { t: wpi + 0.82, kl: KL.wGore, lcd: { ...poz('IP ADDRESS', '192.168.001.045'), prawy: 'NEXT' } }
    )
    const mas = T(7, 'maskę')
    const bra = T(7, 'bramę')
    KRO.push(
      { t: mas - 0.02, kl: KL.wPrawo, lcd: { ...poz('SUBNET MASK', '255.255.255.000'), prawy: 'NEXT' } },
      { t: bra - 0.02, kl: KL.wPrawo, lcd: { ...poz('GATEWAY', '000.000.000.000'), prawy: 'NEXT' } },
      { t: bra + 0.5, kl: KL.wGore, lcd: { ...poz('GATEWAY', '192.000.000.000'), prawy: 'NEXT' } },
      { t: bra + 0.76, kl: KL.wGore, lcd: { ...poz('GATEWAY', '192.168.000.000'), prawy: 'NEXT' } },
      { t: bra + 1.02, kl: KL.wGore, lcd: { ...poz('GATEWAY', '192.168.001.000'), prawy: 'NEXT' } },
      { t: bra + 1.28, kl: KL.wGore, lcd: { ...poz('GATEWAY', '192.168.001.001'), prawy: 'NEXT' } }
    )
    const ko = T(7, 'na') - 0.1
    RES = T(7, 'sieci', 2) + 0.12
    KRO.push(
      { t: ko, kl: KL.wPrawo, lcd: poz('IP PROTOCOL', 'PERMANENT') },
      { t: ko + 0.18, kl: KL.wPrawo, lcd: poz('ACTIVE PRINT SERVER', 'INTERNAL WIRED') },
      { t: ko + 0.36, kl: KL.wPrawo, lcd: { a: 'MAC ADDRESS', b: '00:07:4D:2A:6C:18' } },
      { t: ko + 0.54, kl: KL.wPrawo, lcd: { a: 'ESSID', b: ' ' } },
      { t: ko + 0.72, kl: KL.wPrawo, lcd: { a: 'RESET NETWORK', b: ' ', prawy: 'RESET' } },
      { t: RES, kl: KL.prawy, lcd: { a: 'RESET NETWORK', b: ' ', prawy: 'RESET' } }
    )
  }
  const MA = Z230 ? T(6, 'wejdź') - 0.3 : 1e6 // menu zakrywa kadr
  const MB = Z230 ? RES + 0.42 : 1e6
  const ZE = T(6, 'zera')
  /** kostki adresu lądują jedna po drugiej, ostatnia na słowie „zera” */
  const LAD = [0, 1, 2, 3].map((i) => ZE + 0.14 - 0.1 * (3 - i))
  /** kostki odwracają się na nowy adres */
  const OBR = Z230 ? [0, 1, 2, 3].map((i) => T(7, 'nic') - 0.34 + 0.13 * i) : [0, 1, 2, 3].map(() => 1e6)
  const KW = [0, 1, 2, 3].map((i) => T(8, 'jest') - 0.02 + 0.12 * i)

  // ───── kamera: jedna przez cały film ─────
  const OV = { az: 5, el: 9, d: 205, cel: [-49, 30, -30] as V3, fov: 28 }
  const DIO = { el: 5, d: Z230 ? 17.5 : 13.6, cel: (Z230 ? [ED[0], ED[1] + 0.2, ED[2]] : [DIODY[0], DIODY[1] - 0.4, DIODY[2]]) as V3, fov: 28 }
  const DIOG: V3 = Z230 ? DIO.cel : [DIO.cel[0], DIO.cel[1] + 0.7, DIO.cel[2]] // wyżej: podpisy PAUSE, FEED, CANCEL w całości poza kadrem
  const TYL = { az: -152, el: 9, d: 27, cel: [RJ[0] + 0.4, RJ[1] - 0.6, RJ[2] - 2] as V3, fov: 28 }
  const KOST = { az: 0, el: 10, d: 134, cel: [0, 14.5, 18] as V3, fov: 28 }
  const PK: V3 = [PB[0], PB[1] - 1.3, PB[2]]
  const DM = DP * (Z230 ? 1.2 : 1.24)
  const K: Kl[] = [
    { t: 0, ...OV, d: 210, az: 9 },
    { t: NIE - 0.2, ...OV, d: 201, az: 4 },
    { t: NIE + 0.42, az: -52, el: 21, d: 84, cel: [-19, 6, -34], fov: 28 },
    { t: s2 - 0.02, az: -60, el: 20, d: 76, cel: [-18, 6, -32], fov: 28 },
    { t: T(2, 'ostatnią') - 0.1, az: -14, ...DIO, d: DIO.d * 1.08, cel: DIOG },
    { t: T(2, 'nie') - 0.05, az: -5, ...DIO, cel: DIOG },
    { t: T(2, 'drukarka') - 0.12, az: 2, ...DIO, d: DIO.d * 0.95 },
    { t: T(2, 'drukarka') + 0.2, az: -72, el: 13, d: 62, cel: [-6, 17, -2], fov: 28 },
    { t: LUZ + 0.1, ...TYL, d: 29 },
    { t: s3 + 0.12, ...TYL, az: -148, d: 25 },
    { t: OK3 - 0.02, az: -66, el: 60, d: 150, cel: [-20, 0, -34], fov: 28 },
    { t: OK3B - 0.24, az: -62, el: 60, d: 146, cel: [-20, 0, -34], fov: 28 },
    { t: KOUT - 0.02, az: 20, el: 15, d: 42, cel: [WR[0] + 1.5, 4.6, WR[2] + 6], fov: 28 },
    { t: KIN, az: 26, el: 16, d: 38, cel: [WR[0] + 1.5, 4, WR[2] + 6], fov: 28 },
    { t: PIN + 0.02, az: 31, el: 17, d: 35, cel: [WR[0] + 2, 3.8, WR[2] + 6], fov: 28 },
    { t: LACZ + 0.56, az: -30, el: 22, d: 120, cel: [-17, 11, -30], fov: 28 },
    { t: CZE - 0.4, az: -12, ...DIO, cel: DIOG },
    { t: CZE + 0.12, az: -6, ...DIO },
    { t: CZE + 0.95, ...OV, az: -4, d: 204 },
    { t: s5 - 0.1, ...OV, az: 4, d: 199 },
  ]
  if (Z230)
    K.push(
      { t: T(5, 'ekran') - 0.1, az: -6, el: 5, d: DM * 1.12, cel: [PAN[0] - 3.2, PAN[1] + 0.4, PAN[2]], fov: 28 },
      { t: s6 - 0.1, az: 4, el: 5, d: DM * 1.05, cel: [PAN[0] - 3.2, PAN[1] + 0.4, PAN[2]], fov: 28 },
      { t: LAD[0] - 0.02, ...KOST, d: 140, az: -5 },
      { t: MA + 0.7, ...KOST, az: 3 },
      { t: MB - 0.6, ...KOST, az: -5, d: 136 },
      { t: s8 - 0.5, ...KOST, az: 4, d: 131 }
    )
  else
    K.push(
      { t: HOLD - 0.3, az: -8, el: 5, d: DM * 1.08, cel: PK, fov: 28 },
      { t: REL + 0.02, az: 1, el: 5, d: DM * 1.04, cel: PK, fov: 28 },
      { t: DR[1] - 0.24, az: 4, el: 47, d: 25, cel: [3.6, 9.9, 20.8], fov: 32 },
      { t: s6 - 0.42, az: 7, el: 50, d: 22.4, cel: [3.6, 9.6, 20.9], fov: 32 },
      { t: LAD[0] - 0.02, ...KOST, d: 140, az: -5 },
      { t: T(6, 'zresetuj') + 0.36, ...KOST, az: 2, d: 132 },
      { t: OK6[0] + 0.5, az: 12, el: 54, d: 150, cel: [92, 0, 40], fov: 28 },
      { t: OK6[1] - 0.3, az: 20, el: 54, d: 146, cel: [92, 0, 40], fov: 28 },
      { ...M.kam(s7 + 0.72, 960, 84), fov: 27 },
      { ...M.kam(T(7, 'programem') - 0.1, 960, 72), fov: 27 },
      { ...M.kam(T(7, 'przez') - 0.1, 960, 68), fov: 27 },
      { ...M.kam(T(7, 'dane') - 0.1, 960, 68), fov: 27 },
      { t: T(7, 'dane') + 0.5, az: 0, el: 5, d: 125, cel: [WK[0], 19.5, WK[2] + 6], fov: 27 },
      { t: s8 - 0.5, az: 6, el: 6, d: 121, cel: [WK[0], 19.5, WK[2] + 6], fov: 27 }
    )
  K.push(
    { t: MOC - 0.34, az: -13, ...DIO, d: DIO.d * 1.08 },
    { t: MOC + 0.12, az: -7, ...DIO },
    { t: MOC + 0.98, ...OV, az: -5, d: 206 },
    { t: JA9 + 0.3, ...OV, az: 3, d: 200 },
    { t: ZER9 + 0.36, az: -48, el: 21, d: 86, cel: [-19, 6, -34], fov: 28 },
    { t: T(9, 'karta') + 0.24, ...TYL, d: 40, cel: [RJ[0] - 0.4, RJ[1] - 0.2, RJ[2]] },
    { t: zgl + 0.6, ...TYL, az: -156, d: 33, cel: [RJ[0] - 0.4, RJ[1] - 0.2, RJ[2]] }
  )
  const kam = (t: number) => lot(t, K, { dryf: 0.35 })
  const cn = (c: Kadr) => {
    const x = k(Math.hypot(c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2]), 60, 150, (v) => v)
    const q = cien(c)
    return { ...q, cienR: lerp(q.cienR!, 78, x), cienCel: (q.cienCel as V3).map((v, i) => lerp(v, [-48, 12, -28][i], x)) as V3 }
  }

  // ───── paczki ─────
  const NR: V3 = [WR[0], 3.9, WR[2]]
  const NK: V3 = [WK[0] + 13, 0, WK[2] + 12]
  const ND: V3 = [0, H.w === 'ZT220' ? 27.8 : 28.3, 0]
  const KON = naL(PRZERWA[0] - 0.065, 0.05) // koniec przerwanego połączenia
  const odbicia = (a: number, ile: number): Skok[] => Array.from({ length: ile }, (_, i): Skok[] => [[a + i * 0.86, a + 0.34 + i * 0.86, NR, KON, 11], [a + 0.42 + i * 0.86, a + 0.76 + i * 0.86, KON, NR, 13]]).flat()
  const L1: Lot = { S: [[0.12, 0.66, NK, NR, 27], ...odbicia(NIE - 1.24, 4)] }
  const L3: Lot = { S: [[LACZ + 0.24, LACZ + 0.76, NR, ND, 24]], zn: LACZ + 0.8 }
  // sieć nie odpowiada: paczka z drukarki dochodzi do routera i wraca z niczym
  const L4: Lot = { S: [[T(4, 'kabel') - 0.02, T(4, 'kabel') + 0.52, ND, NR, 24], [MIL - 0.42, MIL + 0.08, NR, ND, 24]] }
  const seria = (a: number, n: number, co: number): Lot[] => Array.from({ length: n }, (_, i) => ({ S: [[a + i * co, a + 0.4 + i * co, NK, NR, 15], [a + 0.46 + i * co, a + 0.88 + i * co, NR, ND, 11]] as Skok[], zn: a + 0.92 + i * co }))
  const L8 = seria(MOC + 0.5, 4, 0.62)
  const L9: Lot = { S: [[JA9 - 0.3, JA9 + 0.06, NK, NR, 26], ...odbicia(ZER9 - 0.32, 2)] }

  // ───── stan sceny ─────
  type Swiat = 'j' | 'c' | 'z' | 'n' | 'k'
  const warstwy = (t: number): Warstwa[] => {
    if (Z230 || t < s7 - 0.5) return []
    const L = [warstwa(`zsu-wybrana-${MODEL}`, ZSU, otworz(t, s7 + 0.72))]
    if (t >= KLW) L.push(warstwa('kreator-ip', KREATOR, otworz(t, KLW, jednostki(ZSU, LACZNOSC))))
    return L
  }
  const LACZNOSC = [240, 1512, 1100, 1590] as const // Configure Printer Connectivity
  const KLW = Z230 ? 1e6 : T(7, 'zebry') + 0.02
  const USI = Z230 ? 1e6 : T(7, 'be') - 0.06 // wtyczka USB w drukarce
  const zerX = (i: number) => -27.6 + 18.4 * i
  const stan = (d: Drukarka, t: number, w: Swiat) => {
    const n = moje(d)
    const p = w === 'c' ? CZERWONA : w === 'z' || w === 'k' ? ZIELONA : JASNA
    const po9 = w === 'n'
    // ── diody i ekran
    let st: St[] = ['g', null, null, null, w === 'z' ? 'g' : w === 'k' ? 'y' : po9 || t >= CZE - 0.04 ? 'r' : null]
    if (w === 'j' && t >= Math.min(OFF, RES + 0.14) && !po9) st = t < ON ? (Z230 ? ['g', null, null, null, null] : [null, null, null, null, null]) : poWlaczeniu200(t - ON)
    if (w === 'j' && t >= MOC - 0.04) st = ['g', null, null, null, 'g']
    panel(d, st)
    if (Z230) d.lcd({ b: w === 'z' || w === 'k' || (w === 'j' && t > OBR[3]) ? '192.168.1.45' : t > s4 && t < MA ? '0.0.0.0' : 'V72.20.25Z' })
    d.dod.wlacznik(1 - k(t, OFF - 0.03, OFF + 0.03, (v) => v) + k(t, ON - 0.03, ON + 0.03, (v) => v))
    const h = trzymaj(t, HOLD, REL)
    d.wcisnij(KL.feed, h)
    d.wcisnij(KL.cancel, Math.max(h, trzymaj(t, HO2, 1e6)))
    d.wcisnij(KL.pause, trzymaj(t, HO3, 1e6))
    d.dod.zasilanie(0, { poz: [240, 0.4, -70], obrY: -Math.PI / 2 }, [[-5.6, 0.6, -38], [8, 0.4, -50], [60, 0.4, -62]])
    d.dod.wtykSc.visible = false
    if (!Z230) wydruk(d, w === 'j' && t < s6 + 0.4 ? P1 * k(t, DR[0], DR[0] + 0.4, (v) => v) + (P2K - P1) * k(t, DR[0] + 0.46, DR[1], (v) => v) : 0)
    // ── router, komputer i kable
    d.dod.router.visible = true
    d.dod.router.position.set(...WR)
    d.dod.ledRouter(t > LACZ && !(po9 && t > ZER9) ? 0.3 : 0.05)
    d.op.pokazMonitor(WK, 0, { warstwy: w === 'j' && t < MOC + 0.7 ? warstwy(t) : [] })
    n.wtyk.visible = n.kabel.m.visible = true
    const g0 = GN(0)
    n.wtyk.position.set(...g0)
    n.kabel.ustaw([[g0[0], g0[1], g0[2] + 3.2], [g0[0] - 0.4, 1.8, g0[2] + 6.5], [g0[0] - 7, 0.4, g0[2] + 13], [WK[0] + 34, 0.4, WK[2] + 7], [WK[0] + 13, 0.4, WK[2] - 9], [WK[0] + 1, 5, WK[2] - 12]])
    const wysD = 1.9 * (1 - k(t, WP - 0.16, WP, IN))
    const ucz = k(t, KOUT, KOUT + 0.3, IN) * (1 - k(t, KIN - 0.42, KIN - 0.05, OUT))
    const skok = k(t, POUT, PIN - 0.1, IO)
    const wysR = 1.7 * (1 - k(t, WRO - 0.16, WRO, IN)) + 3.2 * k(t, KOUT - 0.08, KOUT + 0.1, OUT) * (1 - k(t, KIN - 0.12, KIN, IN)) + 3 * k(t, POUT - 0.06, POUT + 0.06, OUT) * (1 - k(t, PIN - 0.12, PIN, IN))
    const [ga, gb] = [GN(2), GN(3)]
    const cel: V3 = [lerp(ga[0], gb[0], skok) + 44 * ucz, ga[1] + 3.4 * Math.sin(Math.PI * skok) + 5 * ucz, ga[2] + 10 * ucz]
    const nowy = t > (KOUT + KIN) / 2 - 0.05
    ;(d.dod.kabelSieci.m.material as THREE.MeshPhysicalMaterial).color.set(nowy ? '#39454E' : n.kolor)
    d.dod.siec(wysD, { poz: cel, wys: wysR }, [[RJ[0] - 1.2, 9, -26], [-14, 0.5, -31], [lerp(-24, cel[0] + 9, 0.45), 0.4, -39 + 4 * ucz]])
    if (!Z230 && w === 'j' && t > OK6[0] + 1 && t < MOC + 0.7) d.dod.usb(5.5 * (1 - k(t, USI - 0.2, USI, IN)), [[US[0] - 3, 1.4, -26], [-26, 0.35, -26], [-74, 0.35, -30], [WK[0] + 19, 0.35, WK[2] + 2], [WK[0] + 9, 0.35, WK[2] - 11], [WK[0] - 1, 5, WK[2] - 12]])
    // ── siatka
    n.s.plansza(p)
    const Y = 5.4
    n.s.pas(WK, WR, RK / BOK - 0.01, 1 - RR / BOK + 0.01, p.droga, Y)
    const cala = w === 'c' || w === 'z' || w === 'k'
    const roz = cala ? 0 : po9 ? k(t, ZER9 - 0.04, ZER9 + 0.06, OUT) : 1 - k(t, LACZ - 0.1, LACZ, IN)
    const sr = (PRZERWA[0] + PRZERWA[1]) / 2
    const [a, b] = [lerp(sr, PRZERWA[0], roz), lerp(sr, PRZERWA[1], roz)]
    const [u0, u1] = [RR / BOK - 0.01, 1 - RP / BOK + 0.01]
    const kolo = cala ? p.droga : roz > 0.5 ? '#8397A3' : TUSZ
    if (roz > 0.004) {
      n.s.pas(WR, WD, u0, a, p.droga, Y, 0, 2.4 * roz)
      n.s.pas(WR, WD, b, u1, '#8397A3', Y, 2.4 * roz)
    } else n.s.pas(WR, WD, u0, u1, kolo, Y)
    // po czerwonej diodzie połączenie zostaje czerwone, dopóki sieć nie zostanie zresetowana
    if (w === 'j' && t > s5 - 0.6 && t < MOC + 0.7) {
      const zn = 1 - k(t, Math.min(OFF, OBR[0]), Math.min(OFF, OBR[0]) + 0.4, IO)
      n.s.pas(WR, WD, lerp(u1, u0, zn), u1, CZERW, Y)
    }
    // ── paczki
    if (w === 'j' && t < s2 + 0.3) n.s.paczka(0, t, L1, p.pacz)
    if (w === 'j' && t > LACZ - 0.1 && t < CZE + 0.8) n.s.paczka(0, t, L3, p.pacz)
    if (w === 'c') n.s.paczka(0, t, L4, p.pacz)
    if (w === 'z') L8.forEach((l, i) => n.s.paczka(i, t, l, p.pacz))
    if (po9) n.s.paczka(0, t, L9, p.pacz)
    // ── adres w czterech kostkach
    if (w === 'j' && t > LAD[0] - 0.5 && t < MOC + 0.7) {
      const wyr = Z230 ? 0 : k(t, OK6[0] + 0.4, OK6[0] + 0.5)
      const poz = (i: number): V3 | null => {
        const u = k(t, LAD[i] - 0.42, LAD[i], (v) => v)
        if (u <= 0) return null
        const sk0: V3 = Z230 ? [H.EKR[0] + (i - 1.5) * 1.4, H.EKR[1], H.EKR[2] + 4] : [2, 11, 27]
        const q: V3 = [lerp(sk0[0], zerX(i), u), lerp(sk0[1], 0, u) + 4 * (Z230 ? 5 : 13) * u * (1 - u), lerp(sk0[2], 50, u)]
        return q
      }
      if (wyr < 1) n.s.adres({ poz, a: ['0', '0', '0', '0'], b: ['192', '168', '1', '45'], obr: (i) => k(t, OBR[i], OBR[i] + 0.34, IO), sk: (i) => k(t, LAD[i] - 0.42, LAD[i] - 0.16, OUT), kropki: k(t, LAD[3], LAD[3] + 0.18, OUT) })
    }
    if (!Z230 && w === 'j' && t > T(7, 'dane') - 0.2 && t < MOC + 0.7) {
      const a0 = [T(7, 'dane') + 0.02, T(7, 'poda') - 0.04, T(7, 'ci') + 0.02, T(7, 'administrator') + 0.14]
      const poz = (i: number): V3 | null => {
        const u = k(t, a0[i], a0[i] + 0.44, (v) => v)
        return u <= 0 ? null : [lerp(WK[0] + 62, WK[0] - 18.3 + 12.2 * i, u), 4 * 14 * u * (1 - u), WK[2] + 20]
      }
      n.s.adres({ poz, a: ['192', '168', '1', '45'], sk: 0.68, kropki: k(t, a0[3] + 0.44, a0[3] + 0.6, OUT) })
    }
    if (w === 'z' && t > KW[0] - 0.5) {
      const poz = (i: number): V3 | null => {
        const u = k(t, KW[i] - 0.4, KW[i], (v) => v)
        return u <= 0 ? null : [lerp(ND[0], -96 + 15.4 * i, u), lerp(ND[1], 0, u) + 4 * 14 * u * (1 - u), 2 * u]
      }
      n.s.adres({ poz, a: ['192', '168', '1', '45'], sk: (i) => 0.84 * k(t, KW[i] - 0.4, KW[i] - 0.2, OUT), kropki: k(t, KW[3], KW[3] + 0.16, OUT) })
    }
  }

  // ───── wielkie słowa: stoją za całą siecią, nad komputerem i routerem ─────
  const slowo = (d: Drukarka, c: Kadr, tx: string, szer: number, kr: number, kol: string, dy = 0, y = 59, maxH = 34) => {
    if (kr <= 0.003) return
    const h = Math.min(maxH, szer / d.szerHasla(tx))
    d.haslo(tx, [-51, y + dy, -104], h, 0.03, kol, kr)
  }
  const swiat = (w: Swiat): Poza => (d, t) => {
    const c = kam(t)
    stan(d, t, w)
    if (w === 'j' && t < NIE + 0.3) slowo(d, c, H.w, 176, 1 - k(t, NIE - 0.2, NIE - 0.04), TUSZ, 0, 59.5, 37)
    if (w === 'c') slowo(d, c, 'BRAK ODPOWIEDZI', 190, oknoSlowa(t, MIL, s5 - 0.12), BIEL, -1.4 * (1 - k(t, MIL, MIL + 0.3, OUT)))
    if (w === 'z') slowo(d, c, 'GOTOWE', 168, k(t, got - 0.14, got) * (1 - k(t, JA9 - 0.18, JA9 - 0.04)), BIEL, -1.4 * (1 - k(t, got - 0.14, got + 0.14, OUT)), 59, 34)
    return { kadr: c, ust: w === 'c' ? czerwono(cn(c)) : w === 'z' ? zalane(ZIEL, cn(c)) : w === 'k' ? zalane(ZOLTE, cn(c)) : jasno(cn(c)) }
  }
  const [swJ, swC, swZ, swN] = (['j', 'c', 'z', 'n'] as Swiat[]).map(swiat)

  // ───── węzły-okna: zbliżenie w kole, które wyrasta z węzła siatki ─────
  type Okno = { a: number; b: number; x: number; y: number; r: number; z: V3; poza: Poza; ring?: string; z2?: V3 }
  const wez = (q: Okno) => {
    const st = (t: number): [number, number, number] => {
      const u = k(t, q.a, q.a + 0.44, OUT) * (1 - k(t, q.b - 0.32, q.b, IN))
      const [X, Y] = naEkran(kam(t), t > (q.a + q.b) / 2 ? q.z2 ?? q.z : q.z)
      return [lerp(Math.max(-100, Math.min(2020, X)), q.x, u), lerp(Math.max(-100, Math.min(1180, Y)), q.y, u), q.r * u]
    }
    const poza: Poza = (d, t) => {
      const w = q.poza(d, t)
      const [x, y] = st(t)
      return { ...w, kadr: wPunkt(w.kadr, x, y) }
    }
    B.ujecie({
      od: q.a,
      doo: q.b,
      sc: (t) => {
        const [x, y, r] = st(t)
        return r < 1 ? NIC : `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
      },
      poza,
    })
    return { st, poza }
  }
  /** obręcze węzłów-okien i połączenie między nimi (rysuje się, gdy pelne idzie 0 → 1) */
  const obrecze = (a: number, b: number, W: ReturnType<typeof wez>[], kol: string, pelne?: (t: number) => number) =>
    B.N.push({
      od: a,
      doo: b,
      el: (t) => {
        const P = W.map((w) => w.st(t))
        const [p, q] = P
        const L = q ? Math.hypot(q[0] - p[0], q[1] - p[1]) - p[2] - q[2] : 0
        const [dx, dy] = q ? [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])] : [0, 0]
        const odc = (x: number, y: number): string => `M${(p[0] + dx * (p[2] + x)).toFixed(1)} ${(p[1] + dy * (p[2] + x)).toFixed(1)}L${(p[0] + dx * (p[2] + y)).toFixed(1)} ${(p[1] + dy * (p[2] + y)).toFixed(1)}`
        const u = pelne ? pelne(t) : 1
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            {q && L > 6 && (
              <>
                <path d={u >= 1 ? odc(0, L) : odc(0, L * (0.36 + 0.14 * u)) + odc(L * (0.64 - 0.14 * u), L)} stroke={kol} strokeWidth={44} />
              </>
            )}
            {P.map(([x, y, r], i) => r > 8 && <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={kol} strokeWidth={20} />)}
          </svg>
        )
      },
    })

  // ═════ 1. Paczka z komputera dochodzi do routera i odbija się od przerwanego połączenia ═════
  B.ujecie({ od: 0, poza: swJ })
  B.dz('szum', 0.36, 0.5)
  B.dz('klik', 0.66, 0.8)
  L1.S.slice(1).forEach((q, i) => B.dz(i % 2 ? 'klik' : 'uderzenie', q[1], i % 2 ? 0.5 : 0.75))
  B.dz('szum', NIE + 0.1, 0.6)
  B.napis('przerwane połączenie', NIE + 0.4, s2 + 0.02)

  // ═════ 2. Ostatnia dioda, NETWORK, nie świeci; z tyłu luźna wtyczka ═════
  const SK = [0, 1, 2, 3, 4].map((i) => T(2, 'ostatnią') - 0.08 + i * 0.17)
  B.N.push({
    od: SK[0] - 0.2,
    doo: T(2, 'drukarka') - 0.06,
    poza: swJ,
    el: (t, c) => {
      let j = 0
      while (j < 3 && t >= SK[j + 1]) j++
      const u = clamp01((t - SK[j]) / (SK[j + 1] - SK[j]))
      const [A, C] = [naEkran(c, LED(j)), naEkran(c, LED(j + 1))]
      const wz = Math.abs(naEkran(c, LED(1))[0] - naEkran(c, LED(0))[0])
      const x = lerp(A[0], C[0], u)
      const y = lerp(A[1], C[1], u) - 4 * wz * 0.42 * u * (1 - u)
      const we = k(t, SK[0] - 0.2, SK[0], SPR)
      const wy = 1 - k(t, T(2, 'drukarka') - 0.22, T(2, 'drukarka') - 0.08)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: we * wy }}>
          {[0, 1, 2, 3].map((i) => {
            const [a, b] = [naEkran(c, LED(i)), naEkran(c, LED(i + 1))]
            const o = k(t, SK[i], SK[i] + 0.06)
            return o > 0 && <path key={i} d={`M${a[0]} ${a[1] - wz * 0.3}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - wz * 1.05} ${b[0]} ${b[1] - wz * 0.3}`} pathLength={1} strokeDasharray={`${k(t, SK[i], SK[i + 1], (v) => v)} 1.2`} fill="none" stroke={BIEL} strokeWidth={8} strokeLinecap="round" />
          })}
          <circle cx={x} cy={y} r={wz * 0.3 * (1 + 0.16 * k(t, SK[4], SK[4] + 0.1, OUT) * (1 - k(t, SK[4] + 0.1, SK[4] + 0.3)))} fill="none" stroke={BIEL} strokeWidth={13} />
        </svg>
      )
    },
  })
  SK.slice(1).forEach((t) => B.dz('klik', t, 0.45))
  B.napis('NETWORK', SK[4] - 0.04, T(2, 'nie') - 0.06)
  B.napis('NETWORK nie świeci', T(2, 'nie') - 0.02, T(2, 'drukarka') - 0.04)
  B.napis('wtyczka nie siedzi do końca', LUZ + 0.08, s3 + 0.1)
  B.dz('szum', s2 + 0.1, 0.5)
  B.dz('szum', T(2, 'drukarka') + 0.16, 0.6)

  // ═════ 3. Dwa węzły: gniazdo w drukarce i w routerze; inny kabel, inny port ═════
  const gR = GN(2)
  const okR = wez({ a: OK3, b: OK3B, x: 520, y: 590, r: 356, z: WR, poza: (d, t) => { stan(d, t, 'j'); const c = lot(t, [{ t: OK3, az: 40, el: 17, d: 24, cel: [gR[0] + 0.5, 2.4, gR[2] + 2], fov: 28 }, { t: OK3B, az: 30, el: 15, d: 21, cel: [gR[0] + 0.5, 2.4, gR[2] + 1.6], fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: jasno(cien(c)) } } })
  const okD = wez({ a: OK3 + 0.08, b: OK3B, x: 1400, y: 590, r: 356, z: WD, poza: (d, t) => { stan(d, t, 'j'); const c = lot(t, [{ t: OK3, az: -140, el: 11, d: 23, cel: [RJ[0] + 0.3, RJ[1] - 0.3, RJ[2] - 2], fov: 28 }, { t: OK3B, az: -150, el: 9, d: 20, cel: [RJ[0] + 0.3, RJ[1] - 0.2, RJ[2] - 1.6], fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: jasno(cien(c)) } } })
  obrecze(OK3, OK3B, [okR, okD], TUSZ, (t) => 0.5 * k(t, WP - 0.04, WP + 0.1, OUT) + 0.5 * k(t, WRO - 0.04, WRO + 0.1, OUT))
  B.napis('kabel z obu stron do końca', OK3 + 0.1, OK3B - 0.24)
  B.napis('drukarka', T(3, 'gniazdo') - 0.04, OK3B - 0.24, { x: 1400, y: 948, rozm: 54 })
  B.napis('router', WRO - 0.16, OK3B - 0.24, { x: 520, y: 948, rozm: 54 })
  B.napis('inny kabel', T(3, 'innego') - 0.02, T(3, 'i', 2) + 0.02)
  B.napis('inny port', T(3, 'innego', 2) - 0.02, LACZ - 0.06)
  B.dz('szum', OK3 - 0.1, 0.5)
  B.dz('wysun', OK3 + 0.16, 0.6)
  B.dz('wtyczka', WP, 1)
  B.dz('wtyczka', WRO, 1)
  B.dz('klik', KOUT, 0.7)
  B.dz('wysun', KOUT + 0.2, 0.5)
  B.dz('wtyczka', KIN, 1)
  B.dz('klik', POUT, 0.6)
  B.dz('wtyczka', PIN, 1)
  B.dz('szum', LACZ + 0.4, 0.6)
  B.dz('klik', LACZ + 0.76, 0.7)

  // ═════ 4. NETWORK świeci na czerwono: połączenie jest całe, ale paczka wraca bez odpowiedzi ═════
  B.ujecie({ od: CZE, doo: s5 + 0.7, sc: wezlami(CZE, LED(4), kam), poza: swC })
  B.napis('kabel podłączony', T(4, 'kabel') - 0.02, MIL - 0.22)
  B.dz('lampka', CZE - 0.02, 1)
  B.dz('uderzenie', CZE + 0.1, 0.9)
  B.dz('szum', T(4, 'kabel') + 0.24, 0.5)
  B.dz('klik', T(4, 'kabel') + 0.52, 0.7)
  B.dz('uderzenie', MIL + 0.08, 1)

  // ═════ 5. Adres ═════
  B.ujecie({ od: s5 - 0.12, sc: wezlami(s5 - 0.12, WD, kam), poza: swJ })
  B.dz('wysun', s5, 0.6)
  if (Z230) {
    const hist: [number, StanLcd][] = [[-9, { b: 'V72.20.25Z' }], [T(5, 'pokazuje') - 0.02, { b: '0.0.0.0' }], [T(5, 'numerem') - 0.04, { b: 'V72.20.25Z' }], [T(5, 'oprogramowania') + 0.92, { b: '0.0.0.0' }]]
    lcdObok(B, { a: T(5, 'adres') + 0.12, b: s6 + 0.04, h: hist, poza: swJ, x: 1010, y: 250, w: 800 })
    B.N[B.N.length - 1].doo = s6 + 0.12 // znika, gdy leży dokładnie na panelu, zanim wylecą kostki
    for (const [t] of hist.slice(1)) B.dz('klik', t + 0.06, 0.5)
    B.napis('adres sieciowy', T(5, 'pokazuje') + 0.02, T(5, 'numerem') - 0.1, { x: 1410 })
    B.napis('numer oprogramowania', T(5, 'numerem') - 0.02, T(5, 'oprogramowania') + 0.86, { x: 1410 })
    B.napis('adres sieciowy', T(5, 'oprogramowania') + 0.94, s6 + 0.02, { x: 1410 })
  } else {
    const NAP = { x: 1400 }
    B.R.push({ i: KL.feed, od: HOLD, doo: REL }, { i: KL.cancel, od: HOLD, doo: REL })
    B.napis('FEED + CANCEL', T(5, 'przytrzymaj') + 0.02, T(5, 'dwie') - 0.12, NAP)
    B.napis('2 sekundy', T(5, 'dwie') - 0.02, REL + 0.08, NAP)
    B.napis('adres na drugiej etykiecie', T(5, 'na') - 0.04, s6 - 0.02)
    B.dz('guziki', HOLD, 1)
    B.dz('klik', REL, 0.6)
    B.dz('druk', DR[0], 0.7, { dl: DR[1] - DR[0] })
    B.dz('klik', DR[1], 0.5)
  }

  // ═════ 6. Same zera ═════
  B.napis('adres 0.0.0.0', T(6, 'same') + 0.02, Z230 ? T(6, 'drukarka') + 0.02 : T(6, 'zresetuj') - 0.06)
  LAD.forEach((t) => B.dz('uderzenie', t, 0.6))
  if (Z230) {
    B.napis('drukarka nie dostała adresu', T(6, 'drukarka') + 0.1, MA + 0.16)
    const m = menu200(B, { a: MA, b: MB, doo: MB + 0.5, kroki: KRO, st: ['g', null, null, null, 'r'], start: { b: '0.0.0.0' }, sc: undefined, w: 820, x: 90 })
    const uj = B.U[B.U.length - 1]
    const wej = wezlami(MA, H.EKR, kam)
    // menu wchodzi i schodzi siecią: na końcu to samo przejście biegnie od tyłu
    // odrobinę dalej niż gotowy kadr menu: diody nad ekranem i podpisy pod przyciskami mieszczą się w całości
    const dal = (c: Kadr): Kadr => ({ ...c, poz: c.poz.map((q, i) => c.cel[i] + (q - c.cel[i]) * 1.08) as V3 })
    const p0 = uj.poza
    const p1: Poza = (d, t) => {
      const z = p0(d, t)
      return { ...z, kadr: dal(z.kadr) }
    }
    uj.poza = p1
    // powiększony ekran rusza z panelu dopiero, gdy przejście odsłoni panel: wcześniej wisiałby nad poprzednią sceną
    const lc = B.N.find((q) => q.poza === p0)
    if (lc) {
      const [a0, a1, b1, el0] = [MA + 0.06, MA + 0.34, MA + 0.7, lc.el]
      lc.od = a1
      lc.el = (t, c) => el0(t < b1 ? a0 + ((b1 - a0) * (t - a1)) / (b1 - a1) : t, c)
    }
    for (const q of [...B.N, ...B.R]) if (q.poza === p0) q.poza = p1
    const wyj = wezlami(0, H.EKR, (t) => dal(m.kadr(t)))
    uj.sc = (t) => (t < MB - 0.02 ? wej(t) : wyj(Math.max(0, MB + 0.5 - t)))
    // nazwy pozycji menu nad powiększonym ekranem, po jednej: razem zasłaniałyby ekran drukarki
    const POZ: [string, number][] = [['NETWORK', T(6, 'sieci') - 0.02], ['IP PROTOCOL: PERMANENT', T(6, 'stały') - 0.02], ['IP ADDRESS', T(6, 'wpisz')], ['SUBNET MASK', T(7, 'maskę')], ['GATEWAY', T(7, 'bramę')]]
    POZ.forEach(([tx, od], i) => B.napis(tx, od, i < 4 ? POZ[i + 1][1] - 0.06 : T(7, 'administrator') - 0.1, { x: 500, y: 142, rozm: 54 }))
    B.napis('dane od administratora sieci', T(7, 'administrator'), T(7, 'na') - 0.12, { x: 500, y: 142, rozm: 54 })
    B.napis('RESET NETWORK', T(7, 'reset') - 0.04, MB - 0.02, { x: 500, y: 142, rozm: 54 })
    B.napis('zmiany działają po resecie', T(7, 'nic') - 0.06, s8 - 0.1)
    OBR.forEach((t) => B.dz('klik', t + 0.34, 0.8))
    B.dz('uderzenie', RES + 0.06, 0.8)
    B.dz('wysun', MA + 0.1, 0.6)
  } else {
    const PAN2: V3 = [PAN[0], PAN[1] - 1, PAN[2]]
    const okW = wez({ a: OK6[0], b: OK6[1], x: 510, y: 560, r: 372, z: WD, z2: WD, poza: (d, t) => { stan(d, t, 'j'); const c = lot(t, [{ t: OK6[0], az: -150, el: 8, d: 24, cel: WY, fov: 28 }, { t: OFF, az: -158, el: 7, d: 17, cel: WY, fov: 28 }, { t: OK6[1], az: -165, el: 6, d: 15.5, cel: WY, fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: WY }) } } })
    const okP = wez({ a: OK6[0] + 0.1, b: OK6[1], x: 1410, y: 560, r: 372, z: WD, z2: WD, poza: (d, t) => { stan(d, t, 'j'); const c = lot(t, [{ t: OK6[0], az: -9, el: 5, d: DP * 2.12, cel: PAN2, fov: 28 }, { t: OK6[1], az: 4, el: 5, d: DP * 2.0, cel: PAN2, fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: jasno(cien(c)) } } })
    obrecze(OK6[0], OK6[1], [okW, okP], TUSZ, (t) => (t < OFF ? 1 : k(t, ON, ON + 0.14, OUT)))
    B.R.push({ i: KL.cancel, od: HO2, doo: OK6[1] - 0.34, poza: okP.poza }, { i: KL.pause, od: HO3, doo: OK6[1] - 0.34, poza: okP.poza })
    B.napis('reset sieci', T(6, 'zresetuj') + 0.02, OK6[0] + 0.06)
    B.napis('wyłącz', OFF - 0.24, T(6, 'przytrzymaj') + 0.1, { x: 510, y: 948, rozm: 54 })
    B.napis('CANCEL + PAUSE', HO2 - 0.04, OK6[1] - 0.24, { x: 1410, y: 948, rozm: 54 })
    B.napis('włącz', ON - 0.2, OK6[1] - 0.24, { x: 510, y: 948, rozm: 54 })
    B.dz('wysun', OK6[0] + 0.14, 0.7)
    B.dz('przelacznik', OFF, 1)
    B.dz('guziki', HO2, 1)
    B.dz('guziki', HO3, 1)
    B.dz('przelacznik', ON, 1)
    B.dz('prad', ON + 0.14, 0.4)

    // ═════ 7. Stały adres: program Zebry, kabel USB, dane od administratora ═════
    B.napis('stały adres', T(7, 'stałego') - 0.02, T(7, 'ustawisz') - 0.1)
    B.napis('Zebra Setup Utilities', T(7, 'programem') - 0.04, T(7, 'przez') - 0.1)
    const pocz = M.p(1180, 900)
    B.N.push({ od: T(7, 'ustawisz') - 0.1, doo: KLW + 0.3, poza: swJ, el: (t, c) => { const u = k(t, T(7, 'ustawisz'), KLW - 0.12, IO); const q = M.srodek(ZSU, LACZNOSC); return <Kursor t={t} od={T(7, 'ustawisz') - 0.1} doo={KLW + 0.26} kadr={c} p={[lerp(pocz[0], q[0], u), lerp(pocz[1], q[1], u), q[2]]} klik={[KLW]} /> } })
    B.N.push({ od: T(7, 'ustawisz') + 0.3, doo: KLW + 0.02, poza: swJ, el: (t, c) => <Obwod t={t} od={T(7, 'programem') - 0.1} doo={KLW} kadr={c} P={M.rogi(ZSU, LACZNOSC)} ods={8} /> })
    const OU: P2 = [T(7, 'przez') - 0.02, T(7, 'dane') - 0.02]
    const okU = wez({ a: OU[0], b: OU[1], x: 1480, y: 640, r: 340, z: [WK[0] + 26, 0, WK[2]], z2: [WK[0] + 26, 0, WK[2]], poza: (d, t) => { stan(d, t, 'j'); const c = lot(t, [{ t: OU[0], az: -138, el: 10, d: 24, cel: [US[0], US[1] - 0.2, US[2] - 2], fov: 28 }, { t: OU[1], az: -150, el: 8, d: 20, cel: [US[0], US[1], US[2] - 1.4], fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: jasno(cien(c)) } } })
    obrecze(OU[0], OU[1], [okU], TUSZ)
    B.napis('kabel USB', T(7, 'kabel') - 0.02, OU[1] - 0.24, { x: 1480, y: 948, rozm: 54 })
    B.napis('dane od administratora sieci', T(7, 'ci') + 0.02, s8 - 0.12)
    B.N.push({ od: T(7, 'dane') + 0.1, doo: s8 - 0.1, poza: swJ, el: (t, c) => <Obwod t={t} od={T(7, 'dane') + 0.2} doo={s8 - 0.14} kadr={c} P={M.rogi(KREATOR, KREATOR.pola)} ods={8} /> })
    B.dz('szum', s7 + 0.3, 0.6)
    B.dz('klik', KLW, 1)
    B.dz('wysun', KLW + 0.12, 0.6)
    B.dz('wysun', OU[0] + 0.12, 0.5)
    B.dz('wtyczka', USI, 1)
    for (const w of ['dane', 'poda', 'ci', 'administrator']) B.dz('uderzenie', T(7, w) + (w === 'administrator' ? 0.58 : w === 'poda' ? 0.4 : 0.46), 0.6)
  }

  // ═════ 8. Dioda NETWORK zielona albo żółta, adres i gotowe ═════
  B.dz('szum', s8 - 0.1, 0.5)
  B.ujecie({ od: MOC, doo: JA9 + 0.7, sc: wezlami(MOC, LED(4), kam), poza: swZ })
  const KO8: P2 = [T(8, 'albo') + 0.04, T(8, 'jest') + 0.1]
  // w ZT230 panel jest wysoki, więc węzeł pokazuje same diody i ekran
  const [OZD, OZC]: [number, V3] = Z230 ? [19.5, [LED(2)[0], LED(2)[1] - 1.5, LED(2)[2]]] : [DP * 2, [PAN[0], PAN[1] - 1, PAN[2]]]
  const okZ = wez({ a: KO8[0], b: KO8[1], x: 1450, y: 560, r: 372, z: WD, z2: WD, poza: (d, t) => { stan(d, t, 'k'); const c = lot(t, [{ t: KO8[0], az: -10, el: 5, d: OZD * 1.06, cel: OZC, fov: 28 }, { t: KO8[1], az: 2, el: 5, d: OZD, cel: OZC, fov: 28 }], { dryf: 0.2 }); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  obrecze(KO8[0], KO8[1], [okZ], BIEL)
  B.napis('NETWORK zielona', T(8, 'na') - 0.02, T(8, 'jest') - 0.24, { x: 560 })
  B.napis('albo żółta', T(8, 'żółto') - 0.06, KO8[1] - 0.2, { x: 1450, y: 948, rozm: 54 })
  B.napis('drukarka ma adres', T(8, 'jest') + 0.04, got - 0.3)
  B.dz('lampka', MOC - 0.02, 1)
  B.dz('uderzenie', MOC + 0.1, 0.9)
  L8.slice(0, 3).forEach((l) => l.S.forEach((q) => B.dz('klik', q[1], 0.45)))
  B.dz('wysun', KO8[0] + 0.12, 0.6)
  KW.forEach((t) => B.dz('klik', t, 0.7))
  B.dz('uderzenie', got - 0.02, 1)

  // ═════ 9. Dalej nic: połączenie znowu pęka przy drukarce, uszkodzona karta sieciowa ═════
  B.ujecie({ od: JA9, sc: wezlami(JA9, WD, kam, 0.5), poza: swN })
  B.napis('karta sieciowa', T(9, 'karta') + 0.06, zgl - 0.14)
  const karta: V3[] = [[-6.4, 27.1, RJ[2]], [-10.3, 27.1, RJ[2]], [-10.3, 17.4, RJ[2]], [-6.4, 17.4, RJ[2]]]
  B.N.push({ od: T(9, 'sieciowa'), doo: USZ + 0.3, poza: swN, el: (t, c) => <Obwod t={t} od={T(9, 'sieciowa') + 0.02} doo={USZ + 0.24} kadr={c} P={karta} kol={CZERW} ods={10} /> })
  const swR: Poza = (d, t) => {
    const w = swN(d, t)
    return { ...w, ust: czerwono(cien(w.kadr)) }
  }
  B.ujecie({ od: USZ, doo: zgl + 0.7, sc: wezlami(USZ, RJ, kam, 0.56), poza: swR })
  B.dz('ciecie', ZER9, 1)
  L9.S.slice(1).forEach((q, i) => B.dz(i % 2 ? 'klik' : 'uderzenie', q[1], i % 2 ? 0.4 : 0.7))
  B.dz('szum', T(9, 'karta'), 0.6)
  B.dz('uderzenie', USZ + 0.08, 0.9)

  const kon = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...kon, p: RJ, diody: ['g', null, null, null, 'g'], reszta: (d) => moje(d).s.plansza({ ...JASNA, siec: '#D3DCE2', ring: '#B9C6CE' }, 0) })
  const u = B.U[B.U.length - 1]
  u.krag = undefined
  u.sc = wezlami(u.od, RJ, kam, 0.5)
  return kon
}

export const Zt220BrakSieci = utworzFilm('ZT220', film, ['zsu-wybrana-zt220', 'kreator-ip'])
export const Zt230BrakSieci = utworzFilm('ZT230', film)
