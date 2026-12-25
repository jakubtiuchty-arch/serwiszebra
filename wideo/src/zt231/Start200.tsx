import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { STRONA, monitorOkien } from '../zd220/okna'
import { IOQ, SPR, bieg, jasno, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { CIEMNA, GORA200, GOTOWA, KL, kadry200, polami } from './Zestaw200'
import { zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import type { Drukarka } from './model'
import { ZIEL, ZOLTE, bl, cien, haslo, panel, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// Drukarka zatrzymuje się przy starcie (ZT220: diody świecą i nie gasną, ZT230: na ekranie zostaje logo Zebry).
// Motyw: pętla. Wokół drukarki leży tor, po którym biegnie start. Kamera jedzie razem z nim dookoła i za każdym razem wraca
// dokładnie w to samo miejsce, coraz bliżej: te same diody, to samo logo. Wyłącznik i kabel USB są z tyłu, więc naprawa też leży
// na tej drodze. Gdy nowe oprogramowanie domknie okrąg, tor pęka, prostuje się w drogę i kamera wychodzi z kręgu.

const BIEL = '#FFFFFF'
const SZARY = '#B4C1CA' // tor na jasnym tle
const WSZYSTKIE: St[] = ['g', 'y', 'y', 'y', 'y']
const A0 = -14 // azymut, do którego kamera zawsze wraca
const R0 = 28 // promień toru: drukarka mieści się w środku

// ───────────────────────── tor na podłodze ─────────────────────────

const rad = (a: number) => (a * Math.PI) / 180
/** Tor: okrąg o promieniu R, który może się rozprostować w drogę (roz 0..1). Miejsce na torze = azymut w stopniach; srod = azymut punktu, w którym droga zostaje przy drukarce. */
class Tor {
  private pasy: { m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; n: number }[] = []
  private glowa: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>
  constructor(d: Drukarka) {
    const mat = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
    for (let q = 0; q < 2; q++) {
      const n = 260
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3))
      const I: number[] = []
      for (let i = 0; i < n; i++) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
      g.setIndex(I)
      const m = new THREE.Mesh(g, mat())
      m.frustumCulled = false
      m.renderOrder = -9 + q
      d.g.add(m)
      this.pasy.push({ m, n })
    }
    this.glowa = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat())
    this.glowa.rotation.x = -Math.PI / 2
    this.glowa.renderOrder = -7
    this.glowa.frustumCulled = false
    d.g.add(this.glowa)
    this.ukryj()
  }
  ukryj() {
    for (const { m } of this.pasy) m.visible = false
    this.glowa.visible = false
  }
  /** punkt toru i kierunek na zewnątrz */
  static na(az: number, R: number, roz: number, srod: number): { p: [number, number]; n: [number, number] } {
    const s = rad(az - srod) * R // cm od środka drogi
    const kr = (1 - roz) / R
    const f = rad(srod)
    const [styk, zew] = [[Math.cos(f), -Math.sin(f)], [Math.sin(f), Math.cos(f)]]
    const u = kr < 1e-5 ? s : Math.sin(kr * s) / kr
    const w = kr < 1e-5 ? 0 : -(1 - Math.cos(kr * s)) / kr
    const [c, q] = [Math.cos(kr * s), Math.sin(kr * s)]
    return { p: [zew[0] * (R + w) + styk[0] * u, zew[1] * (R + w) + styk[1] * u], n: [zew[0] * c + styk[0] * q, zew[1] * c + styk[1] * q] }
  }
  ustaw(o: { od: number; doo: number; R?: number; roz?: number; srod?: number; kolB?: string; kolW?: string; szer?: number; glowa?: number }) {
    const { od, doo, R = R0, roz = 0, srod = A0, kolB = BIEL, kolW = TUSZ, szer = 2.5, glowa = 1 } = o
    const pas = (i: number, a: number, b: number, w: number, y: number, kol: string) => {
      const { m, n } = this.pasy[i]
      m.visible = b - a > 0.05
      if (!m.visible) return
      const P = m.geometry.attributes.position as THREE.BufferAttribute
      for (let j = 0; j <= n; j++) {
        const { p, n: z } = Tor.na(lerp(a, b, j / n), R, roz, srod)
        P.setXYZ(2 * j, p[0] - (z[0] * w) / 2, y, p[1] - (z[1] * w) / 2)
        P.setXYZ(2 * j + 1, p[0] + (z[0] * w) / 2, y, p[1] + (z[1] * w) / 2)
      }
      P.needsUpdate = true
      m.material.color.set(kol)
    }
    pas(0, srod - 180, srod + 180, szer, 0.05, kolB)
    pas(1, od, doo, szer, 0.08, kolW)
    this.glowa.visible = glowa > 0.01
    if (this.glowa.visible) {
      const { p } = Tor.na(doo, R, roz, srod)
      this.glowa.position.set(p[0], 0.11, p[1])
      this.glowa.scale.setScalar(szer * 0.98 * glowa)
      this.glowa.material.color.set(kolW)
    }
  }
}
/** nowe oprogramowanie w kablu USB: krótkie odcinki jadące od komputera do drukarki */
class Paczki {
  private M: THREE.Mesh[] = []
  constructor(d: Drukarka) {
    const mat = new THREE.MeshBasicMaterial({ color: NIEB, toneMapped: false })
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.9, 8, 20), mat)
      m.frustumCulled = false
      d.g.add(m)
      this.M.push(m)
    }
    this.ukryj()
  }
  ukryj() {
    this.M.forEach((m) => (m.visible = false))
  }
  /** krzywa od drukarki (0) do komputera (1); faza = ile odstępów już przejechało */
  ustaw(krz: THREE.CatmullRomCurve3, faza: number, moc: (u: number) => number) {
    const n = this.M.length
    const os = new THREE.Vector3(0, 1, 0)
    this.M.forEach((m, i) => {
      const u = 1 - (((i + faza) / n) % 1)
      const s = moc(u) * k(u, 0.01, 0.05) * (1 - k(u, 0.95, 0.99))
      m.visible = s > 0.02
      if (!m.visible) return
      m.position.copy(krz.getPointAt(u))
      m.quaternion.setFromUnitVectors(os, krz.getTangentAt(u))
      m.scale.setScalar(s)
    })
  }
}
type Wlasne = { tor: Tor; pacz: Paczki }
const WL = new WeakMap<Drukarka, Wlasne>()
const moje = (d: Drukarka): Wlasne => {
  let w = WL.get(d)
  if (!w) {
    const n: Wlasne = (w = { tor: new Tor(d), pacz: new Paczki(d) })
    d.poZeruj.push(() => {
      n.tor.ukryj()
      n.pacz.ukryj()
      d.dod.kabelUSB.m.position.x = 0
    })
    WL.set(d, w)
  }
  return w
}

// ───────────────────────── nakładki ─────────────────────────

const kolo = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
/** promień koła, które zakrywa cały kadr */
const PELNE = (x: number, y: number) => Math.max(Math.hypot(x, y), Math.hypot(1920 - x, y), Math.hypot(x, 1080 - y), Math.hypot(1920 - x, 1080 - y)) + 6
/** okrąg rysowany od u0 do u1 (ułamki obwodu, od góry zgodnie z zegarem) */
const Okrag: React.FC<{ x: number; y: number; r: number; u0: number; u1: number; gr?: number; tlo?: number; kol?: string; kryc?: number }> = ({ x, y, r, u0, u1, gr = 16, tlo = 1, kol = TUSZ, kryc = 1 }) => {
  const p = (u: number) => `${(x + r * Math.sin(2 * Math.PI * u)).toFixed(1)} ${(y - r * Math.cos(2 * Math.PI * u)).toFixed(1)}`
  const l = Math.min(0.9999, Math.max(0, u1 - u0))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }} fill="none">
      {tlo > 0 && <circle cx={x} cy={y} r={r} stroke={BIEL} strokeWidth={gr} opacity={tlo} />}
      {l > 0.001 && <path d={`M${p(u0)}A${r} ${r} 0 ${l > 0.5 ? 1 : 0} 1 ${p(u0 + l)}`} stroke={kol} strokeWidth={gr} strokeLinecap="round" />}
    </svg>
  )
}
/** umowny znak układu scalonego (prawdziwej płyty nie pokazujemy) */
export const Uklad: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={TUSZ} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
      <circle r={104} fill={BIEL} stroke="none" />
      <rect x={-40} y={-40} width={80} height={80} rx={9} />
      <rect x={-15} y={-15} width={30} height={30} rx={4} />
      {[-22, 0, 22].map((u) => <path key={u} d={`M${u} -40V-62M${u} 40V62M-40 ${u}H-62M40 ${u}H62`} />)}
    </g>
  </svg>
)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB, ED } = kadry200(H)
  const ZL = zlacza(H.w)
  const [W, U] = [ZL.wlacznik, ZL.usb]
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(S)

  // ───── chwile ─────
  const WL0 = 0.3 // start drukarki
  const O1 = [0.92, T(1, 'starcie') + 0.02] // pierwszy obieg
  const FL = T(1, Z230 ? 'ekranie' : 'diody') - 0.1 // żółte zalanie
  const O2 = [FL - 0.06, T(1, Z230 ? 'logo' : 'nie') + 0.26] // drugi obieg, kończy się na samych diodach albo na ekranie
  const O3 = [s2 + 0.06, T(2, 'wersja') + 0.02]
  const WE1 = O3[1] + 0.12 // 72.18.4
  const O4 = [s3 - 0.16, T(3, 'drukarkę') + 0.14] // na tył
  const OFF1 = O4[1] + 0.2
  const ON1 = T(3, 'ją') + 0.06
  const O5 = [ON1 + 0.24, s4 + 0.24] // z tyłu znowu na przód
  const RUS = T(4, 'ruszyła') + 0.2 // zostaje sam zielony STATUS
  const O6 = [T(4, 'nie') - 0.02, T(4, 'wgraj') + 0.02]
  const WE2 = T(4, 'siedemdziesiąt') - 0.1 // 72.19.6
  const FL2 = s5 + 0.24
  const TRYB = T(5, 'tryb')
  const O7 = [T(5, 'podłącz') - 0.12, T(5, 'komputera') + 0.1]
  const WTY = T(5, 'be') + 0.14
  const OFF2 = T(5, 'wyłącz') + 0.4
  const SOC = [s6 - 0.02, s6 + 0.62] // widok z tyłu zwija się w okrągłe okienko
  const HOLD = T(6, Z230 ? 'dwa' : 'wszystkie') + 0.3
  const ON2 = T(6, 'włącz') + 0.22
  const TRZ = T(6, 'trzymaj')
  const MIG = Z230 ? T(6, 'download') - 0.06 : T(6, 'zacznie') + 0.04
  const PUSC = s7 - 0.12
  const wys = T(7, 'wyślij')
  const prg = T(7, 'program')
  const zna = T(7, 'znajdziesz')
  const zak = T(7, 'zakładce')
  const MOC = s9 + 0.5
  const got = T(9, 'gotowe')
  const FL3 = s10 + 0.22
  const ply = T(10, 'płyta')
  const zgl = T(10, 'zgłoś')

  // ───── kamera: jeden lot przez cały film; az rośnie o 360 przy każdym obiegu ─────
  const TYL = 204 // widok na przełącznik i złącza
  const F1 = { el: 10, d: 122, cel: [0, 16.2, 0] as V3, fov: 28 }
  const F2 = { el: 10, d: 118, cel: [0, 16.2, 0] as V3, fov: 28 }
  const DIO = { el: 5, d: Z230 ? 13.2 : 10.6, cel: (Z230 ? [ED[0], ED[1] + 0.55, ED[2]] : ED) as V3, fov: 28 }
  const SW: V3 = [W[0] + 1.1, (W[1] + U[1]) / 2 + 0.6, W[2]]
  /** obieg: po drodze kamera trzyma odległość d, żeby nie wejść w obudowę */
  const obieg = ([a, b]: number[], n: number, d: [number, number, number], el = 13): Kl[] =>
    [0.36, 0.52, 0.68].map((u, i) => ({ t: lerp(a, b, u), az: A0 + 360 * (n + [0.27, 0.53, 0.78][i]), el, d: d[i], cel: [0, 15, 0] as V3, fov: 28 }))
  const MON: V3 = [-47, 0, -6]
  const M = monitorOkien(MON, 0.12)
  const L4 = 360 * 4
  const L6 = 360 * 6
  const K: Kl[] = [
    { t: 0, az: A0 + 3, ...F1, d: 126 },
    { t: O1[0], az: A0, ...F1 },
    ...obieg(O1, 0, [118, 116, 118]),
    { t: O1[1], az: A0 + 360, ...F1 },
    { t: O2[0], az: A0 + 360, ...F1, d: 121 },
    ...obieg(O2, 1, [108, 96, 72]),
    { t: O2[1], az: A0 + 720, ...DIO },
    { t: O3[0], az: A0 + 724, ...DIO, d: DIO.d * 0.94 },
    ...obieg(O3, 2, [104, 116, 116]),
    { t: O3[1], az: A0 + 1080, ...F2 },
    { t: O4[0], az: A0 + 1085, ...F2, d: 111 },
    { t: lerp(O4[0], O4[1], 0.5), az: 1080 + 96, el: 11, d: 88, cel: [-2, 15, -5], fov: 28 },
    { t: O4[1], az: 1080 + TYL, el: 7, d: 27, cel: SW, fov: 28 },
    { t: O5[0], az: 1080 + TYL + 5, el: 6, d: 21.5, cel: SW, fov: 28 },
    { t: lerp(O5[0], O5[1], 0.5), az: 1080 + 296, el: 10, d: 84, cel: [-2, 15, -3], fov: 28 },
    { t: O5[1], az: L4 + A0, ...F2, d: 110 },
    { t: O6[0], az: L4 + A0 + 2, ...F2, d: 108 },
    ...obieg(O6, 4, [104, 100, 102], 11),
    { t: O6[1], az: L4 + A0 + 360, ...F2 },
    { t: O7[0], az: L4 + A0 + 366, ...F2, d: 110 },
    { t: lerp(O7[0], O7[1], 0.5), az: L4 + 360 + 98, el: 12, d: 86, cel: [-2, 14, -5], fov: 28 },
    { t: O7[1], az: L4 + 360 + TYL + 6, el: 9, d: 33, cel: [SW[0], SW[1] - 0.6, SW[2] - 1.6], fov: 28 },
    { t: OFF2, az: L4 + 360 + TYL, el: 7, d: 24, cel: SW, fov: 28 },
    { t: s6 + 0.2, az: L4 + 360 + TYL - 3, el: 7, d: 23, cel: SW, fov: 28 },
  ]
  // od panelu z trzymanymi przyciskami przez komputer aż do wyjścia z kręgu
  const DM = Z230 ? DP * 1.19 : DP * 1.3
  /** ZT230: niżej i dalej, żeby zmieściły się podpisy PAUSE, FEED, CANCEL i napis ZEBRA */
  const PK: V3 = Z230 ? [PB[0], PB[1] - 1.1, PB[2]] : PB
  const K2: Kl[] = [
    { t: SOC[0], az: L6 - 30, el: 7, d: DM * (Z230 ? 1.2 : 1.35), cel: PK, fov: 28 },
    { t: HOLD, az: L6 - 9, el: 5, d: DM * 1.02, cel: PK, fov: 28 },
    { t: MIG - 0.1, az: L6 - 2, el: 5, d: DM * (Z230 ? 0.985 : 0.96), cel: PK, fov: 28 },
    { t: PUSC, az: L6 + 3, el: 5, d: DM * (Z230 ? 0.965 : 0.9), cel: PK, fov: 28 },
    { t: wys + 0.55, az: L6 - 5, el: 13, d: 148, cel: [-20, 17.4, -3], fov: 28 },
    { t: prg - 0.02, az: L6 - 6, el: 13, d: 145, cel: [-21, 17.4, -3], fov: 28 },
    { ...M.kam(zna + 0.36, 920, 66, { az: 3 }), az: L6 + 3, fov: 27 },
    { ...M.kam(s8 - 0.3, 920, 60, { az: 6 }), az: L6 + 6, fov: 27 },
    { t: s8 + 0.62, az: L6 - 44, el: 14, d: 132, cel: [-6, 14.6, 0], fov: 28 },
    { t: MOC - 0.04, az: L6 + A0, ...F2, d: 112 },
    { t: MOC + 0.7, az: L6 + 8, el: 9, d: 121, cel: [0, 17.8, 0], fov: 28 },
    { t: s10 + 0.08, az: L6 + 12, el: 9, d: 119, cel: [0, 17.8, 0], fov: 28 },
    { t: FL3 + 0.75, az: L6 - 40, el: 11, d: 96, cel: [0, 15, 0], fov: 28 },
    { t: ply - 0.02, az: L6 - 66, el: 9, d: 74, cel: [-6, 13.6, 1], fov: 28 },
    { t: zgl + 0.4, az: L6 - 72, el: 8, d: 68, cel: [-7, 13.4, 1.4], fov: 28 },
  ]
  const kam1 = (t: number) => lot(t, K, { dryf: 0.5 })
  const kam2 = (t: number) => {
    const c = lot(t, K2, { dryf: 0.5 })
    return c
  }

  // ───── stan drukarki ─────
  const diody = (t: number): St[] => {
    if (t < WL0) return CIEMNA
    if (t < OFF1) return WSZYSTKIE
    if (t < ON1 + 0.1) return CIEMNA
    if (t < RUS - 0.3) return WSZYSTKIE
    if (t < RUS) return CIEMNA
    if (t < FL2 - 0.08) return GOTOWA
    if (t < OFF2) return WSZYSTKIE
    if (t < ON2 + 0.1) return CIEMNA
    if (t < MIG) return WSZYSTKIE
    if (t < s9 - 0.35) return Z230 ? WSZYSTKIE : [bl(t, MIG) > 0.5 ? 'y' : null, null, null, null, null]
    if (t < MOC) return WSZYSTKIE
    return t < FL3 - 0.06 ? GOTOWA : WSZYSTKIE
  }
  const DNF: StanLcd = { a: 'Download New', b: 'Firmware' }
  const lcd = (t: number): StanLcd | null => {
    if (t < WL0 + 0.1) return null
    if (t < OFF1) return { logo: true }
    if (t < ON1 + 0.2) return null
    if (t < RUS) return { logo: true }
    if (t < FL2 - 0.08) return { b: 'V72.18.4Z' }
    if (t < OFF2) return { logo: true }
    if (t < ON2 + 0.2) return null
    if (t < MIG) return { logo: true }
    if (t < s9 - 0.35) return DNF
    if (t < MOC) return { logo: true }
    return t < FL3 - 0.06 ? {} : { logo: true }
  }
  const stan = (d: Drukarka, t: number) => {
    panel(d, diody(t))
    if (Z230) d.lcd(lcd(t))
    const x = (a: number, do_: number) => k(t, a - 0.03, a + 0.03, (v) => v) * (do_ * 2 - 1)
    d.dod.wlacznik(clamp01(1 + x(OFF1, 0) + x(ON1, 1) + x(OFF2, 0) + x(ON2, 1)))
    // przewód zasilający idzie po podłodze w lewo, aż poza kadr
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
  }
  // ───── tor: gdzie jest początek i koniec biegu startu ─────
  const KON = T(8, 'skończy') + 0.24 // nowe oprogramowanie wgrane, okrąg domknięty
  const DAN = [s8 - 0.1, KON]
  const RZ = [MOC + 0.04, MOC + 0.86] // okrąg pęka i się prostuje
  const DRO = L6 + 58 // przy tym boku drukarki zostaje droga
  const ZW = [FL3 - 0.02, FL3 + 0.6]
  const bieganie = (t: number, c: Kadr): { od: number; doo: number } => {
    const lap = (o: number[], n: number) => {
      const p = k(t, o[0], o[1], IO)
      // początek goni koniec dopiero po pełnym obiegu: start zaczyna się od nowa
      return { od: A0 + 360 * (n + k(t, o[1] + 0.02, o[1] + 0.42, IO)), doo: A0 + 360 * (n + 0.04 * (1 - p) * k(t, o[0] - 0.5, o[0]) + p) }
    }
    if (t < O1[1] + 0.44) return lap(O1, 0)
    if (t < O2[1] + 0.44) return lap(O2, 1)
    if (t < O3[1] + 0.5) return lap(O3, 2)
    if (t < O4[0]) return { od: A0, doo: A0 }
    if (t < O5[1] + 0.5) {
      // z tyłu, przy przełączniku, bieg czeka razem z kamerą
      const p = 0.6 * k(t, O4[0], O4[1], IO) + 0.4 * k(t, O5[0], O5[1], IO)
      return { od: A0 + 360 * k(t, O5[1] + 0.06, O5[1] + 0.46, IO), doo: A0 + 360 * p }
    }
    if (t < O6[1] + 0.5) return lap(O6, 0)
    if (t < O7[0]) return { od: A0, doo: A0 }
    void c
    return { od: A0, doo: A0 + 360 * 0.6 * k(t, O7[0], O7[1], IO) }
  }

  // ───── słowa ─────
  const ref = (t: number) => lot(t, K, { dryf: 0 })
  const w1 = haslo({ tx: H.w, ref: ref(O1[0]), gora: GORA200, szer: 0.62 })
  const w2 = haslo({ tx: '72.18.4', ref: ref(O3[1]), gora: GORA200, szer: 0.62 })
  const w3 = haslo({ tx: '72.19.6', ref: ref(O6[1]), gora: GORA200, szer: 0.62 })
  const w4 = haslo({ tx: 'TRYB RATUNKOWY', ref: ref(TRYB), gora: GORA200, szer: 0.84 })
  const w5 = haslo({ tx: 'GOTOWE', ref: lot(MOC + 0.9, K2, { dryf: 0 }), gora: GORA200, szer: 0.66 })
  /** słowo widać tylko wtedy, gdy kamera stoi w swoim miejscu na torze: znika na początku obiegu i czeka na powrót */
  const naMiejscu = (t: number, o: number[][]) => o.reduce((m, [a, b]) => Math.min(m, 1 - k(t, a, a + (b - a) * 0.2) * (1 - k(t, b - (b - a) * 0.16, b - 0.02))), 1)
  const okno = (t: number, a: number, b: number) => k(t, a, a + 0.16) * (1 - k(t, b - 0.14, b))
  const wjazd = (t: number, a: number) => ({ dy: -0.9 * (1 - k(t, a, a + 0.28, OUT)) })

  const p1 = (d: Drukarka, t: number, zolte: boolean): Kadr => {
    const c = kam1(t)
    stan(d, t)
    const { tor } = moje(d)
    const b = bieganie(t, c)
    tor.ustaw({ ...b, kolB: zolte ? BIEL : SZARY, glowa: 1 + 0.35 * Math.abs(drga(t, O1[1], 5, 6)) })
    w1(d, c, naMiejscu(t, [O1]) * (1 - k(t, O2[0] - 0.18, O2[0] + 0.02)), TUSZ)
    w2(d, c, okno(t, WE1, O4[0] + 0.1), TUSZ, wjazd(t, WE1))
    w3(d, c, okno(t, WE2, FL2 + 0.02), TUSZ, wjazd(t, WE2))
    if (zolte) w4(d, c, okno(t, TRYB - 0.06, O7[0] + 0.08), TUSZ, wjazd(t, TRYB - 0.06))
    if (t > O7[0] && t < s6 + 1) {
      const w = 34 * (1 - k(t, O7[0] + 0.3, T(5, 'kablem') + 0.2, OUT)) + 5 * (1 - k(t, WTY - 0.22, WTY, IN))
      d.dod.usb(w, KABEL_D(w))
      const dx = -170 * (1 - k(t, O7[0], O7[0] + 0.55, OUT))
      d.dod.wtykUSB.position.x += dx
      d.dod.kabelUSB.m.position.x = dx
    }
    return c
  }
  /** kabel USB od drukarki do komputera, po podłodze z tyłu */
  const KABEL = (w: number): V3[] => [[U[0] - 1.2, 3.4, U[2] - w - 16], [U[0] - 7, 0.4, U[2] - w - 24], [-30, 0.4, U[2] - 18], [MON[0] + 6, 0.4, MON[2] - 18], [MON[0], 0.5, MON[2] - 7]]
  /** ten sam kabel, dopóki komputera nie widać: idzie po podłodze poza kadr */
  const KABEL_D = (w: number): V3[] => [...KABEL(w).slice(0, 2), [-34, 0.4, U[2] - 26], [-90, 0.4, U[2] - 34], [-230, 0.4, U[2] - 40]]
  const J = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const Y = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  /** wejście koloru: ZT220 kołem z diody, ZT230 kwadratami jak odświeżany ekran */
  const wejscie = (a: number, p: V3, kadr: (t: number) => Kadr, dl = 0.42) => (Z230 ? { sc: polami(a, p, kadr, dl) } : { krag: { p, dl } })
  /** kolor wraca do przełącznika: po wyłączeniu drukarki kadr przestaje świecić */
  const zwin = (a: number, dl = 0.4) => (t: number) => {
    if (t < a) return null
    const [x, y] = naEkran(kam1(t), W)
    return kolo(x, y, Math.max(0.5, PELNE(x, y) * (1 - k(t, a, a + dl, IOQ))))
  }

  // ═════ 1. Start rusza po torze, kamera okrąża drukarkę i wraca w to samo miejsce; drugi obieg kończy się na diodach / logo ═════
  B.ujecie({ od: 0, poza: J((d, t) => p1(d, t, false)) })
  B.ujecie({ od: FL, doo: OFF1, ...wejscie(FL, LED(2), kam1), poza: Y((d, t) => p1(d, t, true)) })
  // po wyłączeniu żółty kolor zwija się do przełącznika
  B.ujecie({ od: OFF1, doo: OFF1 + 0.4, sc: zwin(OFF1), poza: Y((d, t) => p1(d, t, true)) })
  B.napis(Z230 ? 'logo nie znika' : 'diody nie gasną', O2[1] + 0.04, s2 + 0.02)
  B.dz('lampka', WL0, 0.9)
  B.dz('prad', WL0 + 0.2, 0.35)
  B.dz('szum', lerp(O1[0], O1[1], 0.5), 0.6)
  B.dz('uderzenie', O1[1], 0.8)
  B.dz('klik', O1[1] + 0.4, 0.5)
  B.dz('lampka', FL, 1)
  B.dz('uderzenie', FL + 0.1, 1)
  B.dz('szum', lerp(O2[0], O2[1], 0.5), 0.6)
  B.dz('uderzenie', O2[1], 0.7)

  // ═════ 2. Trzeci obieg: stare oprogramowanie ═════
  const POD = { x: 1610, y: 560 }
  B.napis('stare oprogramowanie', T(2, 'stare') + 0.02, WE1 - 0.14)
  B.napis('albo wcześniejsza', T(2, 'albo') - 0.02, O4[0] - 0.02, POD)
  B.dz('szum', lerp(O3[0], O3[1], 0.5), 0.6)
  B.dz('uderzenie', WE1 + 0.08, 0.9)
  B.dz('klik', T(2, 'albo'), 0.4)

  // ═════ 3. Pół obiegu na tył: przełącznik, chwila czekania, przełącznik i z powrotem na przód ═════
  const CZE = [T(3, 'poczekaj') - 0.04, ON1 - 0.06]
  B.N.push({
    od: CZE[0],
    doo: ON1 + 0.24,
    poza: J((d, t) => p1(d, t, false)),
    el: (t, c) => {
      const [x, y] = naEkran(c, [W[0], W[1], W[2] - 0.3])
      return <Okrag x={x} y={y} r={lerp(150, 190, k(t, CZE[0], CZE[0] + 0.2, SPR))} u0={0} u1={k(t, CZE[0] + 0.1, CZE[1], (v) => v)} kol={ZOLTE} kryc={k(t, CZE[0], CZE[0] + 0.12) * (1 - k(t, ON1 + 0.04, ON1 + 0.22))} />
    },
  })
  B.napis('wyłącz', OFF1 - 0.22, CZE[0] - 0.08)
  B.napis('poczekaj chwilę', CZE[0], T(3, 'włącz') - 0.1)
  B.napis('włącz jeszcze raz', T(3, 'włącz') - 0.02, O5[0] + 0.28)
  B.dz('szum', lerp(O4[0], O4[1], 0.5), 0.5)
  B.dz('przelacznik', OFF1, 1)
  B.dz('klik', lerp(CZE[0], CZE[1], 0.5), 0.35)
  B.dz('przelacznik', ON1, 1)
  B.dz('prad', ON1 + 0.2, 0.4)
  B.dz('szum', lerp(O5[0], O5[1], 0.55), 0.5)

  // ═════ 4. Ruszyła; jeszcze jeden obieg, bo stanie znowu; na miejscu starego numeru staje nowy ═════
  B.napis('może stanąć znowu', T(4, 'aż') - 0.02, O6[1] + 0.3)
  B.napis('nowsze oprogramowanie', T(4, 'nowsze') + 0.02, WE2 - 0.14)
  B.napis('albo późniejsze', T(4, 'albo') - 0.02, FL2 - 0.04, POD)
  B.dz('lampka', RUS, 0.8)
  B.dz('szum', lerp(O6[0], O6[1], 0.5), 0.5)
  B.dz('uderzenie', O6[1], 0.5)
  B.dz('uderzenie', WE2 + 0.08, 0.9)
  B.dz('klik', T(4, 'albo'), 0.4)

  // ═════ 5. Nie rusza wcale: tryb ratunkowy; pół obiegu na tył, kabel USB, wyłącznik ═════
  B.ujecie({ od: FL2, doo: OFF2, ...wejscie(FL2, LED(2), kam1), poza: Y((d, t) => p1(d, t, true)) })
  B.ujecie({ od: OFF2, doo: OFF2 + 0.4, sc: zwin(OFF2), poza: Y((d, t) => p1(d, t, true)) })
  B.podpis('kabel USB', [U[0], U[1], U[2] - 0.2], T(5, 'kablem') + 0.04, OFF2 - 0.34, 640, 60)
  B.napis('wyłącz drukarkę', OFF2 - 0.22, s6 + 0.1)
  B.dz('lampka', FL2, 1)
  B.dz('uderzenie', FL2 + 0.1, 0.9)
  B.dz('uderzenie', TRYB + 0.04, 0.8)
  B.dz('szum', lerp(O7[0], O7[1], 0.5), 0.5)
  B.dz('wysun', T(5, 'kablem') - 0.1, 0.6)
  B.dz('wtyczka', WTY, 1)
  B.dz('przelacznik', OFF2, 1)

  // ═════ 6–9. Panel z trzymanymi przyciskami; komputer; tor domyka się z nowym oprogramowaniem, pęka i się prostuje ═════
  const SRO = [s8 - 0.06, s9 + 0.1]
  const p2 = (d: Drukarka, t: number, kol: 'j' | 'z' | 'y'): Kadr => {
    const c = kam2(t)
    stan(d, t)
    for (const i of Z230 ? [KL.lewy, KL.prawy] : [KL.pause, KL.feed, KL.cancel]) d.wcisnij(i, trzymaj(t, HOLD, PUSC))
    const { tor, pacz } = moje(d)
    if (kol === 'z' || (kol === 'j' && t > MOC && t < MOC + 0.6)) {
      tor.ustaw({ od: DRO - 180, doo: DRO + 180, roz: k(t, RZ[0], RZ[1], IOQ), srod: DRO, kolB: kol === 'z' ? BIEL : NIEB, kolW: kol === 'z' ? BIEL : NIEB, glowa: 0 })
    } else if (kol === 'y' || t > FL3) {
      const z = k(t, ZW[0], ZW[1], IOQ)
      const g = DRO
      const p = 360 * 0.9 * k(t, ZW[1] - 0.1, zgl + 0.2, IO)
      tor.ustaw({ od: g + Math.max(0, p - 200), doo: g + p + 4, roz: 1 - z, srod: g, glowa: z, kolB: BIEL })
    } else {
      const u = k(t, DAN[0], DAN[1], (v) => v * v * (2.2 - 1.2 * v))
      tor.ustaw({ od: L6 + A0, doo: L6 + A0 + 360 * u, srod: L6 + A0 + 180, kolB: SZARY, kolW: NIEB, glowa: k(t, DAN[0], DAN[0] + 0.2) })
    }
    // komputer i kabel odjeżdżają w lewo, dopiero gdy okrąg jest domknięty
    const pre = k(t, KON + 0.2, MOC - 0.1, IN)
    if (t > PUSC && pre < 1) {
      const y = -240 * k(t, T(7, 'stronie') - 0.1, zak + 0.5, IO)
      d.op.pokazMonitor([MON[0] - 110 * pre, MON[1], MON[2]], 0.12, { warstwy: [{ img: 'strona-sterowniki', x: 0, y, w: STRONA.w }] })
      const krz = d.dod.usb(16 * k(t, KON + 0.02, KON + 0.4, IN), KABEL(0))
      // wtyczka wychodzi z gniazda i cały kabel jedzie razem z komputerem
      d.dod.wtykUSB.position.x -= 110 * pre
      d.dod.kabelUSB.m.position.x = -110 * pre
      if (t > wys - 0.2) pacz.ustaw(krz, (t - wys) * 1.9, () => k(t, wys - 0.1, wys + 0.3) * (1 - k(t, KON - 0.3, KON - 0.05)))
    }
    const p = bieg(t, MOC + 0.5, FL3 - 0.1, 9)
    d.etykiety({ posuw: 11.4 + p, wystaje: Math.min(12, 1.2 + p), druk: p > 0 ? 'druk' : 'puste', ugiecie: 0.85 })
    if (kol === 'z') w5(d, c, okno(t, got - 0.5, s10 + 0.16), BIEL, wjazd(t, got - 0.5))
    return c
  }
  // widok z tyłu zostaje w okrągłym okienku obok panelu
  // ZT230: okienko zakrywa całe logo na pokrywie
  const OK = Z230 ? { x: 1331, y: 505, r: 310 } : { x: 1440, y: 500, r: 300 }
  const kT: Kl[] = [
    { t: s6 - 0.02, az: TYL - 3, el: 7, d: 23, cel: SW, fov: 28 },
    { t: SOC[1], az: TYL - 6, el: 6, d: 15.5 * 1.5, cel: [W[0] + 0.2, W[1], W[2]], fov: 28 },
    { t: ON2, az: TYL - 14, el: 5, d: 21, cel: [W[0] + 0.2, W[1], W[2]], fov: 28 },
    { t: PUSC + 0.3, az: TYL - 22, el: 5, d: 21, cel: [W[0] + 0.2, W[1], W[2]], fov: 28 },
  ]
  const zam = (t: number) => k(t, SOC[0], SOC[1], IOQ)
  const kniec = (t: number) => k(t, MIG - 0.36, MIG - 0.06, IN)
  const okienko = (t: number) => {
    const z = zam(t)
    return { x: lerp(960, OK.x, z), y: lerp(540, OK.y, z), r: lerp(1110, OK.r, z) * (1 - kniec(t)) }
  }
  B.ujecie({ od: s6 - 0.02, poza: J((d, t) => p2(d, t, 'j')) })
  B.ujecie({
    od: s6 - 0.02,
    doo: MIG,
    sc: (t) => { const o = okienko(t); return kolo(o.x, o.y, Math.max(0.5, o.r)) },
    poza: J((d, t) => {
      stan(d, t)
      d.dod.usb(0, KABEL_D(0))
      const o = okienko(t)
      const c = wBok(lot(t, kT, { dryf: 0.4 }), (o.x - 960) / 1920)
      return { ...c, dy: (o.y - 540) / 1080 }
    }),
  })
  B.N.push({
    od: s6 + 0.05,
    doo: MIG,
    el: (t) => {
      const o = okienko(t)
      // okrąg wypełnia się, dopóki trzeba trzymać przyciski
      return o.r > 14 ? <Okrag x={o.x} y={o.y} r={o.r} gr={18} tlo={1} u0={0} u1={k(t, HOLD, MIG - 0.3, (v) => v)} kol={ZOLTE} kryc={k(t, s6 + 0.1, s6 + 0.4)} /> : null
    },
  })
  const guz = Z230 ? [KL.lewy, KL.prawy] : [KL.pause, KL.feed, KL.cancel]
  const pj = J((d, t) => p2(d, t, 'j'))
  for (const i of guz) B.R.push({ i, od: HOLD, doo: PUSC, poza: pj })
  B.napis(Z230 ? 'dwa przyciski pod ekranem' : 'wszystkie trzy przyciski', HOLD - 0.24, ON2 - 0.24, { x: OK.x })
  B.napis('włącz i trzymaj', ON2 - 0.14, MIG - 0.24, { x: OK.x })
  if (!Z230) B.podpis('STATUS miga', [LED(0)[0] + 0.42, LED(0)[1], LED(0)[2]], MIG + 0.06, PUSC - 0.02, 620, -20, { poza: pj })
  else B.napis('czeka na oprogramowanie', MIG + 0.1, PUSC - 0.02, { x: OK.x })
  B.dz('szum', s6 + 0.3, 0.4)
  B.dz('guziki', HOLD, 1)
  B.dz('przelacznik', ON2, 1)
  B.dz('prad', ON2 + 0.2, 0.3)
  B.dz('klik', TRZ, 0.4)
  B.dz('lampka', MIG, 1)
  B.dz('klik', PUSC, 0.6)
  B.napis('wyślij nowe oprogramowanie', wys + 0.1, prg - 0.1)
  B.napis('ZDownloader', prg + 0.02, zna - 0.02)
  B.napis('serwis-zebry.pl/sterowniki', zna + 0.22, s8 - 0.22)
  B.dz('szum', wys + 0.2, 0.5)
  B.dz('prad', wys + 0.4, 0.3)
  B.dz('klik', prg, 0.5)
  B.dz('wysun', zna, 0.6)
  B.dz('szum', zak + 0.2, 0.3)
  B.napis('nie wyłączaj drukarki', T(8, 'wyłączaj') - 0.06, SRO[1] - 0.2)
  B.dz('szum', s8 + 0.2, 0.5)
  B.dz('klik', T(8, 'nie'), 0.4)

  // ═════ 9. Okrąg domknięty: zielone zalanie, tor pęka i prostuje się w drogę ═════
  B.ujecie({ od: MOC, doo: FL3 + 0.6, ...wejscie(MOC, LED(0), kam2, 0.4), poza: (d, t) => { const c = p2(d, t, 'z'); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('szum', MOC + 0.4, 0.6)
  B.dz('druk', MOC + 0.5, 0.35, { dl: FL3 - MOC - 0.6 })
  B.dz('uderzenie', got - 0.42, 0.9)

  // ═════ 10. Dalej staje: droga znowu zwija się w pętlę, coraz ciaśniej, aż do płyty głównej ═════
  B.ujecie({ od: FL3, ...wejscie(FL3, LED(2), kam2, 0.4), poza: Y((d, t) => p2(d, t, 'y')) })
  const PL: V3 = [-12.2, 12.4, 3]
  B.N.push({
    od: ply - 0.3,
    doo: zgl - 0.02,
    poza: Y((d, t) => p2(d, t, 'y')),
    el: (t, c) => {
      const [x, y] = naEkran(c, PL)
      const we = k(t, ply - 0.08, ply + 0.2, SPR) * (1 - k(t, zgl - 0.2, zgl - 0.04, IN))
      const f = (t - ply) * 0.9
      return (
        <>
          <Okrag x={x} y={y} r={lerp(620, 132, k(t, ply - 0.3, ply + 0.1, OUT))} gr={14} tlo={0} u0={f} u1={f + 0.72} kol={Z230 ? TUSZ : BIEL} kryc={k(t, ply - 0.3, ply - 0.2) * (1 - k(t, zgl - 0.2, zgl - 0.06))} />
          {we > 0.02 && <Uklad x={x} y={y} s={we} />}
        </>
      )
    },
  })
  B.napis('płyta główna', ply + 0.02, zgl - 0.06)
  B.dz('lampka', FL3, 1)
  B.dz('uderzenie', FL3 + 0.1, 0.9)
  B.dz('szum', FL3 + 0.5, 0.5)
  B.dz('prasa', ply + 0.06, 0.8)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: PL })
  return q
}

export const Zt220StajePrzyStarcie = utworzFilm('ZT220', film, ['strona-sterowniki'])
export const Zt230StajePrzyStarcie = utworzFilm('ZT230', film, ['strona-sterowniki'])
