import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { wysun } from '../zt231/Docisk'
import { boczna, prostokat, walec, zmarszczka } from '../zt231/model'
import { MENU_Y, POZ_Y } from './ekrany'
import { ET_X, GILZA, KAL_X, POKR_X, PRET, SCIANA, SKOK, TRZ_T, WAL, tor, torKalki, type Drukarka } from './model'
import { NAW_KAT, R_EK, ZIEL, ZOLTE, cien, haslo, lotMenu, miesz, nawlekanie, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'
import { dociski } from './dociski'
import type { Poza } from './Zasoby'

// „Taśma się marszczy, a na etykietach są szare skośne kreski” na ZT510 (instrukcja s. 74–77, 143–146, 189, 191).
// Motyw: zmarszczki biegnące po taśmie barwiącej. Kadr główny to taśma przed głowicą i etykieta pod nią: fałdy schodzą z taśmy
// i zostają na etykiecie jako kreski. Z każdym krokiem taśma jest gładsza, a kreski bledsze. Zmianę większych części filmu
// robi pas taśmy przejeżdżający przez kadr: na początku mocno pomarszczony, na „Taśma jest gładka” zupełnie gładki.

/** etykiety w tym filmie: podkład 8 cm; taśma barwiąca 10,6 cm jest od nich szersza */
const SZ = 8
const KS = 10.6
const XC = KAL_X + KS / 2
const XE = ET_X + SZ / 2

// ───────────────────────── pas taśmy przez kadr ─────────────────────────

const POCH = Math.tan((24 * Math.PI) / 180) // pochylenie pasa na ekranie
const PASW = 430 // pół szerokości pasa (px)
/** nowa scena (od = start) wchodzi za pasem taśmy; zm = jak mocno pas jest pomarszczony */
const pasem = (B: Budowa, od: number, dl: number, zm: number, poza: Poza) => {
  const X = (t: number) => lerp(-1640, 1640, k(t, od, od + dl, Easing.bezier(0.45, 0.1, 0.4, 0.95)))
  const kr = (x: number) => [`${(x + 540 * POCH).toFixed(1)} 0`, `${(x - 540 * POCH).toFixed(1)} 1080`]
  B.ujecie({
    od,
    sc: (t) => {
      if (t >= od + dl) return null
      const [a, b] = kr(960 + X(t))
      return `M-400 0L${a}L${b}L-400 1080Z`
    },
    poza,
  })
  B.ujecie({
    od,
    doo: od + dl,
    sc: () => {
      const [a, b] = kr(960 - PASW)
      const [c, e] = kr(960 + PASW)
      return `M${a}L${c}L${e}L${b}Z`
    },
    styl: (t) => ({ transform: `translate(${X(t).toFixed(1)}px, 0px)` }),
    poza: (d, t) => {
      tylkoPustka(d)
      d.kalka.visible = true
      const p = 16 * (t - od)
      d.blona.ustaw(-18, 18, (s) => [0, 60 - s], -7.7, 15.4, (x, s) => -zm * zmarszczka(x, p - s) - 0.0001)
      const K: Kl[] = [{ t: 0, az: 0, el: 0, d: 40, cel: [0, 60, 0], fov: 28, prz: -24 }]
      return { kadr: lot(t, K, { dryf: 0 }), ust: jasno({ tlo: '#0B0C0E', podloga: false, klucz: [-30, 26, 30], kluczSila: lerp(0.9, 2.4, Math.min(1, zm * 3)), cienCel: [0, 60, 0], cienR: 16, otoczenie: lerp(0.13, 0.8, Math.min(1, zm * 3)) }) }
    },
  })
  B.dz('wysun', od + dl * 0.35, 0.6)
  if (zm > 0.1) B.dz('marszcz', od + dl * 0.4, 0.45 + 0.5 * Math.min(1, zm))
}

// ───────────────────────── własne części ─────────────────────────

type Czesci = {
  /** trzy segmenty trzpienia podającego (s. 75) i sprężyny modelu, które zastępują */
  seg: THREE.Group[]
  stare: THREE.Object3D[]
  /** ogon rolki: strona zewnętrzna (farba) i wewnętrzna (folia) */
  ogonF: THREE.Mesh
  ogonW: THREE.Mesh
  /** etykieta, która łączy taśmę z paskiem podkładu */
  nalepka: THREE.Mesh
  /** rozgrzany spód głowicy */
  zar: THREE.Mesh
  mZar: THREE.MeshBasicMaterial
}
const PAM = new WeakMap<Drukarka, Czesci>()
const NSO = 90
const pasek = (m: THREE.Material) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NSO + 1) * 2 * 3), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((NSO + 1) * 2 * 3), 3))
  const I: number[] = []
  for (let i = 0; i < NSO; i++) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  g.setIndex(I)
  const s = new THREE.Mesh(g, m)
  s.castShadow = s.receiveShadow = true
  s.frustumCulled = false
  s.visible = false
  return s
}
/** kładzie pasek wzdłuż krzywej p(s) = [z, y]; odsuniety o h w kierunku normalnej, zn = strona, w którą patrzy */
const ulozPasek = (m: THREE.Mesh, s0: number, s1: number, p: (s: number) => [number, number], x0: number, sz: number, h: number, zn: 1 | -1) => {
  const P = m.geometry.attributes.position as THREE.BufferAttribute
  const N = m.geometry.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i <= NSO; i++) {
    const s = lerp(s0, s1, i / NSO)
    const [z, y] = p(s)
    const [za, ya] = p(s - 0.02)
    const [zb, yb] = p(s + 0.02)
    const l = Math.hypot(zb - za, yb - ya) || 1
    const nz = (-(yb - ya) / l) * zn
    const ny = ((zb - za) / l) * zn
    for (const j of [0, 1]) {
      P.setXYZ(i * 2 + j, x0 + j * sz, y + ny * h, z + nz * h)
      N.setXYZ(i * 2 + j, 0, ny, nz)
    }
  }
  P.needsUpdate = N.needsUpdate = true
  m.visible = true
}
const czesci = (d: Drukarka): Czesci => {
  const w = PAM.get(d)
  if (w) return w
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = s.receiveShadow = true
    r.add(s)
    return s
  }
  const alu = new THREE.MeshPhysicalMaterial({ color: '#C4C9CD', metalness: 0.78, roughness: 0.36, envMapIntensity: 1.35, clearcoat: 0.2, clearcoatRoughness: 0.4 })
  const stal = new THREE.MeshStandardMaterial({ color: '#7D858B', metalness: 0.8, roughness: 0.36, envMapIntensity: 1.3 })
  const czarny = new THREE.MeshPhysicalMaterial({ color: '#17191C', roughness: 0.5, clearcoat: 0.2 })
  const [zt, yt] = TRZ_T
  // segmenty: tuleje obracające się względem siebie, na każdej trzy listwy; ustawione w jednej linii tworzą ciągłą krawędź
  const seg = ([[SCIANA + 2.3, 2.3], [2.45, 5.9], [6.05, 9.3]] as [number, number][]).map(([a, b]) => {
    const g = new THREE.Group()
    g.position.set(0, yt, zt)
    d.trzpienie.add(g)
    siatka(walec(1.32, a, b, 0, 0, 64, 0.06), alu, g)
    for (let i = 0; i < 3; i++) {
      const q = (i / 3) * Math.PI * 2 + 0.62
      const m = siatka(new RoundedBoxGeometry(b - a - 0.3, 0.2, 0.52, 2, 0.05), i ? stal : czarny, g)
      m.position.set((a + b) / 2, 1.38 * Math.sin(q), 1.38 * Math.cos(q))
      m.rotation.x = -q + Math.PI / 2
    }
    return g
  })
  const stare = d.trzpienie.children.filter((c) => Math.abs(c.position.x - 5.6) < 0.01 && Math.abs(Math.hypot(c.position.y - yt, c.position.z - zt) - 1.3) < 0.02)
  const farba = new THREE.MeshPhysicalMaterial({ color: '#0A0B0D', roughness: 0.62, clearcoat: 0.12, side: THREE.DoubleSide })
  const folia = new THREE.MeshPhysicalMaterial({ color: '#69727A', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.4, side: THREE.DoubleSide })
  const ogonF = pasek(farba)
  const ogonW = pasek(folia)
  const ksz = new THREE.Shape(prostokat(-(SZ - 0.4) / 2, -2.1, (SZ - 0.4) / 2, 2.1, 0.2).map(([x, y]) => new THREE.Vector2(x, y)))
  const nalepka = new THREE.Mesh(new THREE.ExtrudeGeometry(ksz, { depth: 0.02, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#FBFBF8', roughness: 0.62 }))
  nalepka.castShadow = nalepka.receiveShadow = true
  d.g.add(ogonF, ogonW, nalepka)
  const mZar = new THREE.MeshBasicMaterial({ color: '#FF6A1A', transparent: true, opacity: 0, toneMapped: false })
  const zar = new THREE.Mesh(boczna([[18.03, 28.75], [19.0, 28.7], [19.92, 28.79], [20.04, 28.97], [20.04, 29.27], [18.03, 29.27]], SCIANA + 0.58, 9.93, 0), mZar)
  zar.position.set(0, -30.0, -9.2)
  d.glowica.add(zar)
  const c: Czesci = { seg, stare, ogonF, ogonW, nalepka, zar, mZar }
  PAM.set(d, c)
  const mech = d.mech.children.map((q) => [q, q.visible] as const)
  const wroc = () => {
    seg.forEach((g) => {
      g.visible = false
      g.rotation.x = 0
    })
    stare.forEach((q) => (q.visible = true))
    ogonF.visible = ogonW.visible = zar.visible = nalepka.visible = false
    nalepka.rotation.set(0, 0, 0)
    for (const [q, v] of mech) q.visible = v
    d.glowica.rotation.y = d.glowica.rotation.z = 0
  }
  d.poZeruj.push(wroc)
  wroc()
  return c
}
/** segmenty trzpienia podającego, obrócone o kat (rad) każdy */
const segmenty = (d: Drukarka, kat: [number, number, number]) => {
  const c = czesci(d)
  c.stare.forEach((q) => (q.visible = false))
  c.seg.forEach((g, i) => {
    g.visible = true
    g.rotation.x = kat[i]
  })
}

// ───────────────────────── nakładki ─────────────────────────

/** poziomy albo pionowy wymiar między dwoma punktami ekranu, z kreskami na końcach; u = 0..1 rysowanie */
const Wymiar: React.FC<{ a: [number, number]; b: [number, number]; u: number; kol: string; gr?: number }> = ({ a, b, u, kol, gr = 9 }) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const p = (q: [number, number]) => [lerp(m[0], q[0], u), lerp(m[1], q[1], u)]
  const [A, C] = [p(a), p(b)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const n = [(-(b[1] - a[1]) / l) * 24, ((b[0] - a[0]) / l) * 24]
  const d = `M${A[0]} ${A[1]}L${C[0]} ${C[1]}M${A[0] - n[0]} ${A[1] - n[1]}L${A[0] + n[0]} ${A[1] + n[1]}M${C[0] - n[0]} ${C[1] - n[1]}L${C[0] + n[0]} ${C[1] + n[1]}`
  return (
    <>
      <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={gr + 9} strokeLinecap="round" />
      <path d={d} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" />
    </>
  )
}
const Plytka: React.FC<{ x: number; y: number; w: number; tx: string; tlo?: string; kol?: string; rozm?: number }> = ({ x, y, w, tx, tlo = '#FFFFFF', kol = TUSZ, rozm = 52 }) =>
  w > 0.01 ? <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.8, 1, w)})`, opacity: w, background: tlo, color: kol, borderRadius: 18, padding: '8px 28px 12px', fontSize: rozm, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div> : null
const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
    {children}
  </svg>
)

const JASNO_Z = '#F6EBCB' // jasne żółte tło: ostrzeżenie w zbliżeniach

const marszczenie = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const et = (d: Drukarka, o: Parameters<Drukarka['etykiety']>[0] = {}) => d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'kod', ugiecie: 0.8, szer: SZ, ...o })
  /** sam mechanizm ze ścianką, bez obudowy i bez rolki etykiet */
  const wnetrze = (d: Drukarka) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
  }
  type Bar = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
  /**
   * Zmarszczki zm (0..1): fałdy odsuwają taśmę od czoła głowicy, żeby jej nie przecinały, a tuż przed głowicą zanikają,
   * bo tam docisk trzyma taśmę płasko.
   */
  const popraw = (o: Bar): Bar => {
    const zm = typeof o.zm === 'number' ? o.zm : 0
    if (zm <= 0.002) return o
    const T0 = torKalki(o.rz ?? 3.6, o.rn ?? GILZA + 0.12, o.kat ?? 0)
    const okno = (s: number) => k(s, T0.druk + 0.3, T0.druk + 1.6) * (1 - k(s, T0.L - 4, T0.L - 1))
    const z0 = o.zwis
    return { ...o, zm: (s) => zm * (1 - 0.94 * Math.exp(-(((s - T0.druk - 1.05) / 0.8) ** 2))), zwis: (x, s) => -0.34 * zm * okno(s) + (z0 ? z0(x, s) : 0) }
  }
  const tasma = (d: Drukarka, zm: number, o: Bar = {}) => d.barwiaca(popraw({ zm, ...o }))
  const naEt = (s: number, x: number, ug = 0.8): V3 => {
    const [z, y] = tor(s, ug)
    return [ET_X + x, y, z]
  }
  const gotowa = (d: Drukarka) => {
    panel(d, ['g', null, null, null, null])
    d.pokaz({ e: 'gotowa' })
  }
  /** taśma przed głowicą i etykieta pod nią: kadr główny filmu */
  const PION: V3 = [XC, 33.4, 20.5]

  // ═════ 1. Zmarszczki rosną na taśmie w okienku drukarki, żółte zalanie i słowo; na etykiecie trzy kreski ═════
  const mar = T(1, 'marszczy')
  const eti = T(1, 'etykietach')
  const sza = T(1, 'szare')
  const sko = T(1, 'skośne')
  const kre = T(1, 'kreski')
  const s2 = S(2)
  const ZOL = mar - 0.28
  const V0 = 7
  const k1: Kl[] = [
    { t: 0, az: -10, el: 7, d: 12.5, cel: [XC + 0.4, 32.4, 20.6], fov: 30 },
    { t: 1.1, az: 6, el: 5, d: 19, cel: [XC, 32.0, 20.6], fov: 30 },
    { t: ZOL + 0.05, az: -5, el: 6, d: 117, cel: [0, 24.5, 0], fov: 28 },
    { t: eti - 0.02, az: -1, el: 6, d: 114, cel: [0, 24.5, 0], fov: 28 },
    { t: sza, az: 6, el: 40, d: 27, cel: [XE, 26.4, 23.2], fov: 28 },
    { t: s2 + 0.5, az: -2, el: 46, d: 23, cel: [XE, 26.2, 23.6], fov: 28 },
  ]
  const s1 = haslo({ tx: 'ZMARSZCZKI', ref: lot(eti - 0.35, k1, { dryf: 0 }), szer: 0.82, gora: 40.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const p = V0 * t
    tasma(d, lerp(0.12, 1, k(t, 0.1, 1.5)), { posuw: p })
    et(d, { posuw: p, wystaje: Math.min(11.5, 0.4 + p) })
    d.wydruk.kreski([k(t, sza - 0.03, sza + 0.12, OUT), k(t, sko - 0.03, sko + 0.12, OUT), k(t, kre - 0.03, kre + 0.12, OUT)], 1.7)
    gotowa(d)
    s1(d, c, oknoSlowa(t, ZOL + 0.3, eti), TUSZ, { dy: -0.9 * (1 - k(t, ZOL + 0.3, ZOL + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZOL, krag: { p: [XC, 32.4, 20.6], dl: 0.32 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  B.L.push({ od: sza - 0.02, doo: s2 - 0.3, y: 72, rozm: 62, czl: true, grupy: [{ tx: 'szare', od: sza }, { tx: ' skośne', od: sko }, { tx: ' kreski', od: kre }] })
  B.dz('marszcz', 0.35, 0.8)
  B.dz('druk', 0.1, 0.35, { dl: 2.4 })
  B.dz('szum', 1.6, 0.45)
  B.dz('lampka', ZOL, 0.7)
  B.dz('uderzenie', ZOL + 0.3, 1)
  B.dz('marszcz', mar + 0.15, 0.7)
  for (const a of [sza, sko, kre]) B.dz('klik', a, 0.6)

  // ═════ 2. Źle założona taśma: rolka stoi przed ścianką, fałdy biegną przez całą taśmę; potem pokrywa i dźwignia ═════
  const zle = T(2, 'źle')
  const pdn = T(2, 'podnieś')
  const obr = T(2, 'obróć')
  const s3 = S(3)
  const LUKA = 2.6
  const k2: Kl[] = [
    { t: s2 - 0.3, az: 22, el: 20, d: 54, cel: [4.6, 32.4, 8], fov: 28 },
    { t: zle, az: 34, el: 24, d: 48, cel: [4.4, 33, 4], fov: 28 },
    { t: pdn, az: 40, el: 26, d: 42, cel: [3.6, 33.6, 0], fov: 28 },
  ]
  pasem(B, s2 - 0.34, 0.74, 1, (d, t) => {
    const c = lot(t, k2)
    wnetrze(d)
    tasma(d, 1, { posuw: 9 * (t - s2) })
    przesunTasme(d, LUKA)
    et(d, { posuw: 9 * (t - s2), wystaje: 5 })
    d.wydruk.kreski(1, 1.8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: JASNO_Z }) }
  })
  B.napis('taśma źle założona', zle - 0.1, pdn - 0.2)
  B.podpis('nie do końca', [SCIANA + 1.7, 36.6, -3.6], zle + 0.25, pdn - 0.2, -400, 40)
  const k2b: Kl[] = [
    { t: pdn - 0.1, az: 18, el: 14, d: 104, cel: [1, 24, 0], fov: 28 },
    { t: pdn + 0.7, az: 34, el: 17, d: 90, cel: [2, 27, 2], fov: 28 },
    { t: obr + 0.3, az: 54, el: 13, d: 48, cel: [8, 31.6, 11], fov: 28 },
    { t: s3 + 0.2, az: 44, el: 15, d: 46, cel: [6, 32, 11], fov: 28 },
  ]
  B.ujecie({
    od: pdn - 0.16,
    krag: { p: [XC + LUKA, 35.4, -4.9], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2b)
      d.otworz(k(t, pdn, pdn + 0.66, IOQ))
      const o = k(t, obr + 0.04, obr + 0.76, IO)
      otwarta(d, o)
      tasma(d, 0.9, { kat: NAW_KAT * o })
      przesunTasme(d, LUKA)
      et(d, { wystaje: 3 })
      d.wydruk.kreski(1, 1.8)
      gotowa(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('dźwignia do góry', obr - 0.05, s3 - 0.12)
  B.dz('szum', pdn - 0.1, 0.4)
  B.dz('pokrywa', pdn + 0.14, 0.8)
  B.dz('dzwignia', obr + 0.44, 0.9)

  // ═════ 3. Taśma szersza od etykiet; farba na zewnątrz rolki ═════
  const szr = T(3, 'szersza')
  const ety = T(3, 'etykiety')
  const far = T(3, 'farba')
  const zew = T(3, 'zewnątrz')
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3, az: 10, el: 10, d: 40, cel: [XC, 31.8, 20], fov: 28 },
    { t: ety, az: 2, el: 8, d: 35, cel: [XC, 31.8, 20], fov: 28 },
    { t: far + 0.2, az: -3, el: 8, d: 33.5, cel: [XC, 31.8, 20], fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const c = lot(t, k3)
    wnetrze(d)
    const p = 5 * (t - s3)
    tasma(d, 0.75, { posuw: p })
    et(d, { posuw: p, wystaje: 7.5 })
    d.wydruk.kreski(0.8, 1.8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: s3, krag: { p: [XC, 34, 20.5], dl: 0.36 }, poza: p3 })
  const F3 = far - 0.12
  B.N.push({
    od: szr - 0.4,
    doo: F3 + 0.02,
    poza: p3,
    el: (t, c) => {
      const o = 1 - k(t, F3 - 0.14, F3)
      const u1 = k(t, szr - 0.3, szr + 0.1, OUT)
      const u2 = k(t, ety - 0.12, ety + 0.2, OUT)
      const u3 = k(t, ety + 0.2, ety + 0.42, OUT)
      const yT = 36.2
      const E1 = naEt(3.4, 0)
      const E2 = naEt(3.4, SZ)
      const [r0, r1] = [naEkran(c, [ET_X + SZ, 37.9, 20.6]), naEkran(c, [KAL_X + KS, 30.0, 20.6])]
      return (
        <>
          <Svg o={o}>
            <rect x={r0[0]} y={r0[1]} width={Math.max(0, (r1[0] - r0[0]) * u3)} height={r1[1] - r0[1]} fill="#1FAF55" fillOpacity={0.62} />
            {u1 > 0 && <Wymiar a={naEkran(c, [KAL_X, yT, 20.7]) as [number, number]} b={naEkran(c, [KAL_X + KS, yT, 20.7]) as [number, number]} u={u1} kol="#1FAF55" />}
            {u2 > 0 && <Wymiar a={naEkran(c, E1) as [number, number]} b={naEkran(c, E2) as [number, number]} u={u2} kol={TUSZ} />}
          </Svg>
        </>
      )
    },
  })
  B.podpis('taśma', [KAL_X + 0.2, 36.2, 20.7], szr - 0.2, F3 - 0.1, -230, 0, { poza: p3 })
  B.podpis('etykiety', (() => naEt(3.4, 0))(), ety - 0.05, F3 - 0.1, -280, 0, { poza: p3 })
  B.napis('szersza niż etykiety', szr - 0.05, F3 - 0.06)
  // rolka w powietrzu: zewnętrzna strona = farba, od środka folia
  const RZ = 4.4
  const SR3: V3 = [XC, TRZ_T[1], TRZ_T[0]]
  const ogon = (s: number): [number, number] => {
    // z wierzchu rolki do przodu i w dół; koniec odgina się do przodu i pokazuje wewnętrzną stronę
    const a0 = Math.PI / 2 - 0.5
    if (s <= 0) return [TRZ_T[0] + RZ * Math.cos(a0 - s / RZ), TRZ_T[1] + RZ * Math.sin(a0 - s / RZ)]
    let z = TRZ_T[0] + RZ * Math.cos(a0)
    let y = TRZ_T[1] + RZ * Math.sin(a0)
    const N = 24
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * s
      const kat = a0 - Math.PI / 2 - 1.0 * k(u, 0, 5, (v) => v) + 2.7 * k(u, 6.2, 12.4, IO)
      z += (Math.cos(kat) * s) / N
      y += (Math.sin(kat) * s) / N
    }
    return [z, y]
  }
  const k3b: Kl[] = [
    { t: F3, az: 62, el: 8, d: 40, cel: [XC, 34.8, -0.4], fov: 28 },
    { t: zew, az: 46, el: 13, d: 32, cel: [XC, 35.9, 0.2], fov: 28 },
    { t: s4 + 0.3, az: 24, el: 17, d: 29, cel: [XC, 35.9, 0.4], fov: 28 },
  ]
  B.ujecie({
    od: F3,
    krag: { p: PION, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3b)
      tylkoPustka(d)
      const q = czesci(d)
      d.kalka.visible = true
      d.barwiaca({ rz: RZ, folia: false, gilza: false })
      const dl = 13 * k(t, F3 - 0.1, F3 + 0.9, OUT)
      d.rolkaK.rotation.x = 0.8 * (1 - k(t, F3 - 0.1, F3 + 0.9, OUT))
      ulozPasek(q.ogonF, -2, dl, ogon, KAL_X + 0.03, KS - 0.06, 0.03, 1)
      ulozPasek(q.ogonW, -2, dl, ogon, KAL_X + 0.03, KS - 0.06, 0.005, -1)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cienR: 16, cienCel: [XC, 34, 0] }) }
    },
  })
  B.napis('farba na zewnątrz rolki', zew - 0.25, s4 - 0.12)
  B.podpis('farba', (() => { const [z, y] = ogon(3.4); return [XC + 1.6, y, z] as V3 })(), far + 0.3, s4 - 0.16, 330, -190)
  B.podpis('folia', (() => { const [z, y] = ogon(11.6); return [XC + 2, y + 0.05, z] as V3 })(), zew + 0.1, s4 - 0.16, 300, 170)
  B.dz('nasun', szr, 0.5)
  B.dz('klik', ety, 0.5)
  B.dz('lampka', ety + 0.25, 0.6)
  B.dz('wysun', far + 0.2, 0.5)

  // ═════ 4–5. Jedno ujęcie: segmenty trzpienia w linii, rolka do ścianki, taśma pod głowicą, nad górną rolką, na trzpień ═════
  const wyr = T(4, 'wyrównaj')
  const trz = T(4, 'trzpienia')
  const wsu = T(4, 'wsuń')
  const sci = T(4, 'ścianki')
  const prz5 = T(5, 'przeprowadź')
  const pod = T(5, 'pod')
  const nad = T(5, 'nad')
  const naw = T(5, 'nawiń')
  const tr5 = T(5, 'trzpień')
  const kil = T(5, 'kilka')
  const s6 = S(6)
  const NAP = T(5, 'obrotów') + 0.42
  const nawl = nawlekanie({ rol: wsu, gil: wsu, sci: sci + 0.02, pce: prz5 + 0.05, pod: pod + 0.12, gora: naw + 0.05, naw: tr5 + 0.1, obr: kil - 0.2, nap: NAP, opu: 999, zab: 1000 })
  const k4: Kl[] = [
    { t: s4, az: 74, el: 18, d: 30, cel: [4.0, 35.2, -3.6], fov: 28 },
    { t: trz, az: 64, el: 22, d: 27, cel: [4.2, 35.2, -3.6], fov: 28 },
    { t: wsu + 0.4, az: 54, el: 22, d: 46, cel: [6.4, 34.4, 0], fov: 28 },
    { t: sci, az: 30, el: 26, d: 44, cel: [4, 34, 1], fov: 28 },
    { t: prz5, az: 38, el: 24, d: 46, cel: [4.6, 32.8, 5], fov: 28 },
    { t: pod + 0.4, az: 34, el: 12, d: 44, cel: [4.8, 31.6, 11], fov: 28 },
    { t: nad + 0.4, az: 20, el: 16, d: 44, cel: [4.6, 33.0, 14], fov: 28 },
    { t: tr5 + 0.3, az: 34, el: 27, d: 44, cel: [4.6, 34.4, 9], fov: 28 },
    { t: kil + 0.3, az: 30, el: 24, d: 42, cel: [4.4, 34.2, 10], fov: 28 },
    { t: s6 + 0.3, az: 18, el: 16, d: 40, cel: [4.2, 33.4, 14], fov: 28 },
  ]
  const KAT0: [number, number, number] = [0.55, -0.75, 0.95]
  const wLinii = (t: number) => [0, 1, 2].map((i) => KAT0[i] * (1 - k(t, wyr + 0.02 + 0.24 * i, wyr + 0.62 + 0.24 * i, IO))) as [number, number, number]
  B.ujecie({
    od: s4 - 0.02,
    krag: { p: SR3, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      segmenty(d, wLinii(t))
      // nawlekanie z Zestawu, ale fałdy układane tak jak w całym filmie
      const m = d as { barwiaca?: Drukarka['barwiaca'] }
      const stara = d.barwiaca.bind(d)
      m.barwiaca = (o) => stara(o && popraw(o))
      nawl(d, t)
      delete m.barwiaca
      if (t < prz5 - 0.1) d.blona.g.visible = false
      et(d, { wystaje: 1.2 })
      gotowa(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  // linia przerywana wzdłuż segmentów (jak na rysunku s. 75)
  B.N.push({
    od: wyr + 0.5,
    doo: wsu - 0.02,
    el: (t, c) => {
      const q = 0.62
      const p = (x: number): [number, number] => naEkran(c, [x, TRZ_T[1] + 1.62 * Math.sin(q), TRZ_T[0] + 1.62 * Math.cos(q)]) as [number, number]
      const [a, b] = [p(SCIANA + 0.6), p(11.6)]
      const u = k(t, wyr + 0.5, wyr + 1.15, OUT)
      const o = 1 - k(t, wsu - 0.2, wsu - 0.04)
      const e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
      return (
        <Svg o={o}>
          <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#FFFFFF" strokeWidth={13} strokeDasharray="34 26" strokeLinecap="round" />
          <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#1FAF55" strokeWidth={7} strokeDasharray="34 26" strokeLinecap="round" />
        </Svg>
      )
    },
  })
  B.napis('segmenty w jednej linii', wyr + 0.1, wsu - 0.1)
  B.napis('rolka do samej ścianki', T(4, 'samego') - 0.05, prz5 - 0.12)
  B.napis('pod głowicą', pod - 0.05, nad - 0.1)
  B.napis('nad górną rolką', nad - 0.05, naw - 0.1)
  B.napis('na trzpień nawijający', naw - 0.05, kil - 0.24)
  B.napis('kilka obrotów', kil - 0.18, s6 - 0.12)
  for (let i = 0; i < 3; i++) B.dz('klik', wyr + 0.55 + 0.24 * i, 0.6)
  B.dz('nasun', wsu + 0.24, 0.7)
  B.dz('uderzenie', sci + 0.12, 0.9)
  B.dz('marszcz', prz5 + 0.3, 0.45)
  B.dz('wysun', pod + 0.25, 0.5)
  B.dz('wysun', nad + 0.2, 0.5)
  B.dz('wysun', tr5 + 0.1, 0.45)
  for (let i = 0; i < 3; i++) B.dz('wysun', kil - 0.1 + i * 0.36, 0.4)
  B.dz('napiecie', NAP, 1)

  // ═════ 6. Pasek podkładu doklejony do końca taśmy, 10–15 cm ═════
  const pap = T(6, 'papierowego')
  const dok = T(6, 'doklej')
  const nie6 = T(6, 'niej')
  const psk = T(6, 'pasek')
  const dzi = T(6, 'dziesięciu')
  const pie = T(6, 'piętnastu')
  const cen = T(6, 'centymetrów')
  const s7 = S(7)
  const Z6 = TRZ_T[0] + 3.6 // taśma zwisa z przodu rolki
  const Y6 = 29.0 // koniec taśmy barwiącej
  const L10 = 10
  const L15 = 15
  const YE = Y6 - L15 // koniec paska
  const styk = nie6 + 0.06
  const k6: Kl[] = [
    { t: s6 - 0.06, az: 34, el: 6, d: 34, cel: [XC, 33.4, -2], fov: 28 },
    { t: pap + 0.2, az: 24, el: 5, d: 32, cel: [XC, 31.6, -1.6], fov: 28 },
    { t: styk + 0.2, az: 14, el: 4, d: 42, cel: [XC, 27.4, -1.4], fov: 28 },
    { t: dzi, az: 6, el: 3, d: 54, cel: [XC + 1.4, 24.8, -1.4], fov: 28 },
    { t: s7 + 0.4, az: -4, el: 3, d: 51, cel: [XC + 1.4, 24.6, -1.4], fov: 28 },
  ]
  /** na koniec pasek ciągnie taśmę z rolki */
  const ciag = (t: number) => 8 * k(t, s7 - 0.8, s7 + 0.3)
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    tylkoPustka(d)
    d.kalka.visible = true
    d.barwiaca({ rz: 3.6, folia: false, gilza: false })
    const zw = 0.05 * Math.sin(t * 1.7) * (1 - k(t, styk - 0.2, styk))
    const cg = ciag(t)
    d.rolkaK.rotation.x = cg / 3.6
    const p = (s: number): [number, number] => (s <= 0 ? [TRZ_T[0] + 3.6 * Math.cos(-s / 3.6), TRZ_T[1] + 3.6 * Math.sin(-s / 3.6)] : [Z6 + zw * s * s * 0.06, TRZ_T[1] - s])
    d.blona.ustaw(-3, TRZ_T[1] - Y6 + cg, p, KAL_X, KS, (x, s) => -0.12 * zmarszczka(x, 20 + cg - s) * k(s, 0, 2.4))
    // pasek podkładu nadjeżdża od dołu, na końcu etykieta łączy go z taśmą
    const wj = 22 * (1 - k(t, dok - 0.2, styk, Easing.bezier(0.2, 0, 0.25, 1)))
    const a = d.tasmy[0]
    a.ustaw(0, L15, (s) => [Z6 + 0.06 + zw, Y6 + 0.4 - wj - cg - s], XC - SZ / 2, 0, 'puste', SZ)
    const nk = k(t, styk - 0.1, styk + 0.4, Easing.bezier(0.3, 0, 0.5, 1))
    const { nalepka } = czesci(d)
    nalepka.visible = t > styk - 0.1
    nalepka.position.set(XC + 26 * (1 - nk), Y6 + 0.2 - cg, Z6 + 0.16 + 3 * (1 - nk))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [20, 34, 40], cienR: 18, cienCel: [XC, 27, 0] }) }
  }
  B.ujecie({ od: s6 - 0.04, krag: { p: [XC, 35.4, -1.4], dl: 0.36 }, poza: p6 })
  B.N.push({
    od: dzi - 0.3,
    doo: s7 - 0.6,
    poza: p6,
    el: (t, c) => {
      const o = 1 - k(t, s7 - 0.78, s7 - 0.62)
      const X = XC + SZ / 2 + 1.5
      const P = (y: number) => naEkran(c, [X, y, Z6]) as [number, number]
      const y1 = lerp(Y6, Y6 - L10, k(t, dzi - 0.3, dzi + 0.15, OUT)) - 5 * k(t, pie - 0.2, pie + 0.2, OUT)
      const [a, b] = [P(Y6), P(y1)]
      const m10 = P(Y6 - L10)
      const u10 = k(t, dzi, dzi + 0.2, OUT)
      const u15 = k(t, pie, pie + 0.2, OUT)
      return (
        <>
          <Svg o={o}>
            <Wymiar a={a} b={b} u={1} kol="#1FAF55" />
            {u15 > 0 && <Wymiar a={m10} b={[m10[0] + 0.01, m10[1]]} u={1} kol="#1FAF55" gr={0} />}
            {u15 > 0 && (
              <>
                <line x1={m10[0] - 24} y1={m10[1]} x2={m10[0] + 24} y2={m10[1]} stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round" />
                <line x1={m10[0] - 24} y1={m10[1]} x2={m10[0] + 24} y2={m10[1]} stroke="#1FAF55" strokeWidth={9} strokeLinecap="round" />
              </>
            )}
          </Svg>
          <div style={{ opacity: o }}>
            <Plytka x={m10[0] + 150} y={m10[1]} w={u10} tx="10 cm" />
            <Plytka x={P(YE)[0] + 150} y={P(YE)[1]} w={u15} tx="15 cm" />
          </div>
        </>
      )
    },
  })
  B.podpis('koniec taśmy', [XC + 3, Y6 + 0.3, Z6 + 0.1], pap - 0.05, dok - 0.12, 320, 120)
  B.podpis('pasek podkładu', [XC - SZ / 2 + 0.3, Y6 - 6.4, Z6 + 0.1], psk - 0.05, cen + 0.7, -330, 40, { poza: p6 })
  B.dz('szum', s6, 0.4)
  B.dz('wysun', dok + 0.1, 0.6)
  B.dz('klik', styk, 0.6)
  B.dz('nasun', styk + 0.36, 0.8)
  B.dz('klik', dzi, 0.6)
  B.dz('klik', pie, 0.6)
  B.dz('nasun', s7 - 0.35, 0.5)

  // ═════ 7. Dalej się marszczy: DARKNESS niżej, obok ekranu taśma wygładza się razem z liczbą; za gorąca głowica ═════
  const mr7 = T(7, 'marszczy')
  const obn = T(7, 'obniż')
  const zac = T(7, 'zaczernienie')
  const usw = T(7, 'ustawieniach')
  const zag = T(7, 'za')
  const glo7 = T(7, 'głowica')
  const mt7 = T(7, 'marszczy', 2)
  const s8 = S(8)
  const kH = (a: number, b: number, d0 = 42, d1 = 37): Kl[] => [
    { t: a, az: 12, el: 13, d: d0, cel: [XC - 0.6, 31.0, 20.4], fov: 28 },
    { t: b, az: 0, el: 16, d: d1, cel: [XC - 0.6, 30.8, 20.8], fov: 28 },
  ]
  /** kadr główny: taśma przed głowicą, pod nią etykieta */
  const glowny = (a: number, b: number, zm: (t: number) => number, kr: (t: number) => number, tlo: string, v = 8): Poza => (d, t) => {
    const c = lot(t, kH(a, b))
    wnetrze(d)
    const p = 40 + v * (t - a)
    tasma(d, zm(t), { posuw: p })
    et(d, { posuw: p, wystaje: 8 })
    d.wydruk.kreski(kr(t), 2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo }) }
  }
  const p7 = glowny(s7 - 0.3, obn, () => 0.5, () => 0.6, JASNO_Z)
  pasem(B, s7 - 0.3, 0.7, 0.55, p7)
  B.podpis('zmarszczki', [XC + 1.4, 34.2, 20.7], mr7 - 0.05, obn - 0.12, 420, -150)
  B.podpis('kreski', naEt(4.4, SZ * 0.62), mr7 + 0.15, obn - 0.12, 420, 60)
  const W7 = [24, 22, 20, 18, 16]
  const K7 = [0, 1, 2, 3].map((i) => usw + 0.02 + 0.17 * i)
  const kt = (t: number) => K7.filter((a) => t >= a).length
  const M7 = obn - 0.02
  const zm7 = (t: number) => lerp(0.55, 0.12, k(t, K7[0], K7[3] + 0.35))
  lotMenu(
    B,
    [
      { od: M7, e: { e: 'menu', wyb: 0 }, tr: zac + 0.02, traf: true, r: R_EK(MENU_Y[0]) },
      { od: zac + 0.24, e: (t) => ({ e: 'pozycja', naz: 'DARKNESS', war: `${W7[kt(t)]}.0`, traf: K7.some((a) => t >= a && t < a + 0.09) || undefined }), r: R_EK(POZ_Y) },
    ],
    zag,
    { krag: { p: PION, dl: 0.34 } }
  )
  {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.poza = (d, t) => {
      const r = p0(d, t)
      const w = k(t, zac - 0.1, zac + 0.5, IO)
      // obok ekranu biegnie taśma: gładzi się razem z liczbą
      d.kalka.visible = true
      const p = 40 + 9 * (t - M7)
      d.blona.ustaw(-14, 14, (s) => [0.2, 60 - s], 14.6 + 20 * (1 - w), 9, (x, s) => -zm7(t) * zmarszczka(x, p - s))
      const c = wBok(r.kadr, -0.13 * w)
      const f = lerp(1, 1.12, w)
      return { kadr: { ...c, poz: c.poz.map((v, i) => c.cel[i] + (v - c.cel[i]) * f) as V3 }, ust: { ...r.ust, klucz: [-22, 30, 34], kluczSila: 2.1 } }
    }
  }
  B.sciezka([['SETTINGS', M7 + 0.14], ['DARKNESS', zac + 0.24]], zag - 0.16)
  for (const a of K7) B.dz('klik', a, 0.6)
  // przekrój linii druku: rozgrzana głowica marszczy taśmę, po ostygnięciu taśma się wygładza
  const STYG = mt7 + 0.42
  const k7b: Kl[] = [
    { t: zag - 0.1, az: 64, el: 6, d: 23, cel: [7.8, 30.0, 19.4], fov: 28 },
    { t: mt7, az: 50, el: 5, d: 18, cel: [7.2, 30.2, 19.8], fov: 28 },
    { t: s8 + 0.4, az: 42, el: 7, d: 21, cel: [6.4, 30.8, 19.9], fov: 28 },
  ]
  B.ujecie({
    od: zag - 0.1,
    krag: { p: [0, 59.2, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      wnetrze(d)
      d.plyta.visible = false
      const q = czesci(d)
      const g = k(t, zag + 0.05, glo7 + 0.1) * (1 - k(t, STYG, STYG + 0.7))
      q.zar.visible = g > 0.01
      q.mZar.opacity = g
      q.mZar.color.set('#FF7A1F').multiplyScalar(1.2)
      const p = 60 + 6 * (t - zag)
      tasma(d, lerp(0.14, 0.75, k(t, glo7, mt7 + 0.2) * (1 - k(t, STYG + 0.1, STYG + 0.9))), { posuw: p })
      et(d, { posuw: p, wystaje: 6 })
      d.wydruk.kreski(0.4 * (1 - k(t, STYG + 0.1, STYG + 0.9)), 1.2)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, JASNO_Z, g) }) }
    },
  })
  B.napis('za gorąca głowica', zag + 0.05, s8 - 0.42)
  B.podpis('głowica', [9.95, 29.05, 19.2], glo7 - 0.02, STYG - 0.05, 260, 190)
  B.dz('szum', zag, 0.4)
  B.dz('prad', glo7, 0.4)
  B.dz('marszcz', mt7 + 0.05, 0.8)
  B.dz('syk', STYG + 0.1, 0.45)

  // ═════ 8. Dociski: oba naciskają tak samo; prowadnica trzyma etykiety ═════
  const doc = T(8, 'dociski')
  const nac = T(8, 'naciskać')
  const row = T(8, 'równo')
  const pro = T(8, 'prowadnica')
  const cia = T(8, 'ciasno')
  const s9 = S(9)
  const ROW = row + 0.16
  const wyrow = (t: number) => k(t, nac, ROW)
  const k8: Kl[] = [
    { t: s8 - 0.3, az: 26, el: 22, d: 42, cel: [4.4, 36.4, 17.6], fov: 28 },
    { t: nac, az: 16, el: 17, d: 35, cel: [4.2, 37.0, 18], fov: 28 },
    { t: pro + 0.4, az: 6, el: 14, d: 33, cel: [4.2, 36.9, 18.2], fov: 28 },
  ]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    wnetrze(d)
    // taśma i górna rolka zasłaniałyby dociski: ta scena ich nie pokazuje (wchodzi za pasem taśmy)
    d.kalka.visible = false
    const w = wyrow(t)
    dociski(d, { v: lerp(1.3, 0.4, w) }, { v: lerp(-0.3, 0.4, w) }) // sprężyny: najpierw ściśnięta tylko wewnętrzna, potem obie tak samo
    const p = 6 * (t - s8)
    et(d, { posuw: p, wystaje: 6 })
    d.wydruk.kreski(0.35 * (1 - w), 1.2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  pasem(B, s8 - 0.3, 0.7, 0.25, p8)
  const G8 = pro - 0.18
  B.N.push({
    od: doc,
    doo: G8 + 0.02,
    poza: p8,
    el: (t, c) => {
      const o = 1 - k(t, G8 - 0.14, G8)
      const w = wyrow(t)
      const kol = miesz(ZOLTE, '#1FAF55', k(w, 0.8, 1, (v) => v))
      return (
        <Svg o={o}>
          {POKR_X[H.w].map((x, i) => {
            const we = k(t, doc + 0.12 * i, doc + 0.3 + 0.12 * i, OUT)
            const [cx, cy] = naEkran(c, [x, PRET[1] + 1.0, PRET[0]])
            const L = lerp(i ? 100 : 250, 175, w) * we + 6 * Math.sin(t * 7 + i) * (1 - w)
            const y1 = cy - 16
            const d = `M${cx - 24} ${y1 - L}V${y1 - 54}H${cx - 58}L${cx} ${y1}L${cx + 58} ${y1 - 54}H${cx + 24}V${y1 - L}Z`
            return we > 0.05 ? <path key={i} d={d} fill={kol} stroke="#FFFFFF" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke" /> : null
          })}
        </Svg>
      )
    },
  })
  B.napis('dociski głowicy', doc - 0.05, nac - 0.12)
  B.napis('nacisk równy', row - 0.1, G8 - 0.02)
  const PX = ET_X + SZ
  const DOT = cia + 0.1
  const odsuw = (t: number) => lerp(2.5, 0, k(t, pro + 0.1, DOT, IO)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
  const k8b: Kl[] = [
    { t: G8, az: 24, el: 48, d: 40, cel: [XE + 1, 26, 2], fov: 28 },
    { t: DOT, az: 30, el: 38, d: 25, cel: [PX - 1.2, 26, 2], fov: 28 },
    { t: s9 + 0.4, az: 24, el: 38, d: 24, cel: [PX - 1.6, 26, 2.2], fov: 28 },
  ]
  B.ujecie({
    od: G8,
    krag: { p: [XC, 31.4, 18.4], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8b)
      wnetrze(d)
      d.odslon(1)
      for (const q of gorne(d)) q.visible = false
      const usp = 1 - k(t, DOT - 0.35, DOT, IO)
      et(d, { posuw: 9 * (t - G8), wystaje: 0.6, bokS: (s) => usp * (0.7 + 0.75 * Math.sin((t - G8) * 6.6 + s * 0.12)) })
      d.rolka.position.x = 0
      d.prowadnica.position.x = PX + odsuw(t)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.podpis('prowadnica', (t) => [PX + 0.6 + odsuw(t), 27.4, 0.9], pro + 0.1, cia - 0.1, 280, -190)
  B.napis('etykiety ciasno', cia - 0.08, s9 - 0.42)
  B.dz('klik', doc, 0.5)
  B.dz('klik', doc + 0.12, 0.5)
  B.dz('pokretlo', nac + 0.3, 0.9)
  B.dz('prasa', ROW, 0.7)
  B.dz('wysun', G8 + 0.2, 0.35)
  B.dz('wysun', G8 + 0.75, 0.3)
  B.dz('nasun', DOT, 0.7)
  B.dz('klik', DOT, 0.8)

  // ═════ 9. Gładki pas taśmy odsłania gładką taśmę i czystą etykietę; zielone zalanie, GOTOWE ═════
  const gla = T(9, 'gładka')
  const got = T(9, 'gotowe')
  const s10 = S(10)
  const GF = got - 0.32
  const G0 = GF + 0.3
  const G1 = s10 - 0.24
  const CZY = 40 + 8 * 0.62 // od tego centymetra etykiety wychodzą już bez kresek
  const p9: Poza = (d, t) => {
    const c = lot(t, kH(s9 - 0.3, got, 41, 35))
    wnetrze(d)
    const p = 40 + 8 * (t - s9 + 0.3)
    d.barwiaca({ posuw: p })
    et(d, { posuw: p, wystaje: 8 })
    d.wydruk.kreski(0.3, 1.2, -1e6, CZY)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: '#D6EBDC' }) }
  }
  pasem(B, s9 - 0.3, 0.74, 0, p9)
  B.podpis('taśma gładka', [XC + 1.4, 34.2, 20.7], gla - 0.1, GF - 0.08, 430, -150)
  B.podpis('bez kresek', naEt(3.2, SZ * 0.62), gla + 0.12, GF - 0.08, 430, 60)
  const kG: Kl[] = [
    { t: GF, az: 14, el: 6, d: 118, cel: [0, 25.6, 0], fov: 28 },
    { t: G1 + 0.3, az: 5, el: 6, d: 114, cel: [0, 25.6, 0], fov: 28 },
  ]
  const sG = haslo({ tx: 'GOTOWE', ref: lot(G1 - 0.4, kG, { dryf: 0 }), szer: 0.74, gora: 40.8 })
  B.ujecie({
    od: GF,
    krag: { p: naEt(2.6, SZ / 2), dl: 0.32 },
    poza: (d, t) => {
      const c = lot(t, kG)
      const p = 2 * SKOK + wysun(t, GF - 0.1, GF + 0.9, 1.4 * SKOK)
      d.barwiaca({ posuw: p })
      et(d, { posuw: p, wystaje: Math.min(13, p - 6) })
      gotowa(d)
      sG(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.28, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.dz('druk', s9, 0.35, { dl: 1.1 })
  B.dz('napiecie', gla, 0.6)
  B.dz('lampka', GF + 0.02, 0.9)
  B.dz('uderzenie', G0 + 0.02, 1)
  B.dz('druk', GF + 0.2, 0.35, { dl: 0.7 })

  // ═════ 10. Zmarszczki wracają: głowica albo wałek stoją krzywo; serwis ═════
  const mr10 = T(10, 'marszczy')
  const glo = T(10, 'głowica')
  const wal = T(10, 'wałek')
  const zl10 = T(10, 'źle')
  const zgl = T(10, 'zgłoś')
  const p10 = glowny(s10 - 0.24, glo, (t) => lerp(0.35, 1, k(t, mr10 - 0.3, mr10 + 0.3)), (t) => k(t, mr10 - 0.1, mr10 + 0.2), JASNO_Z)
  pasem(B, s10 - 0.24, 0.7, 0.9, p10)
  const G9 = glo - 0.12
  const XM = (SCIANA + 10.3) / 2
  const k10: Kl[] = [
    { t: G9 - 0.1, az: -24, el: 16, d: 46, cel: [XM, 29.0, 17.6], fov: 28 },
    { t: wal, az: -12, el: 12, d: 37, cel: [XM, 28.8, 18], fov: 28 },
    { t: zl10, az: 0, el: 11, d: 35, cel: [XM, 28.8, 18.4], fov: 28 },
    { t: zgl + 0.2, az: 8, el: 12, d: 34, cel: [XM, 28.8, 18.4], fov: 28 },
  ]
  const p10b: Poza = (d, t) => {
    czesci(d)
    tylkoPustka(d)
    d.mech.visible = d.glowica.visible = true
    for (const q of d.mech.children) q.visible = q === d.walek
    const r = k(t, G9 - 0.1, G9 + 0.4, OUT)
    const kr = k(t, zl10 - 0.06, zl10 + 0.3, SPR)
    const dr = 0.012 * Math.sin(t * 40) * impuls(t, zl10 - 0.04, 0.5)
    d.glowica.position.y += lerp(0, 2.4, r) + 0.1 * Math.sin(t * 1.7)
    d.glowica.rotation.set(0, 0.04 * kr, 0.055 * kr + dr)
    d.walek.position.y -= lerp(0, 2.6, r) + 0.08 * Math.sin(t * 1.5 + 1)
    d.walek.rotation.set(0, -0.05 * kr, -0.065 * kr - dr)
    const c = lot(t, k10)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 16, cienCel: [XM, 27, 18], klucz: [20, 40, 36], kluczSila: 1.9 }) }
  }
  B.ujecie({ od: G9, krag: { p: PION, dl: 0.36 }, poza: p10b })
  const STYK: V3 = [XM, 28.2, 19.2]
  B.ujecie({ od: zl10 - 0.08, krag: { p: STYK, dl: 0.34 }, poza: (d, t) => ({ ...p10b(d, t), ust: czerwono({ podloga: false, cienR: 16, cienCel: [XM, 27, 18] }) }) })
  B.podpis('głowica', [XM - 2.4, 33.2, 20.1], G9 + 0.42, zgl - 0.2, -330, -170, { poza: p10b })
  B.podpis('wałek', [XM + 3.4, WAL.y - 2.6, WAL.z + 0.8], wal + 0.02, zgl - 0.2, 330, 170, { poza: p10b })
  B.napis('źle zamontowane', zl10 + 0.1, zgl - 0.2, { y: 470 })
  B.dz('marszcz', mr10, 0.9)
  B.dz('szum', G9, 0.5)
  B.dz('uderzenie', G9 + 0.02, 0.5)
  B.dz('klik', wal, 0.5)
  B.dz('lampka', zl10 - 0.06, 0.8)
  B.dz('prasa', zl10, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: STYK, F: 1.15, przes: [-3.4, 5, 0] })
  return q
}

/** części mechanizmu nad głowicą (górna rolka taśmy, szczotka): w ujęciu z góry odjeżdżają razem z głowicą */
const GORNE = new WeakMap<Drukarka, THREE.Object3D[]>()
const gorne = (d: Drukarka) => {
  czesci(d)
  let g = GORNE.get(d)
  if (!g) {
    g = d.mech.children.filter((c) => {
      if (c === d.plyta || !(c instanceof THREE.Mesh || c instanceof THREE.LineSegments)) return false
      c.geometry.computeBoundingBox()
      return c.geometry.boundingBox!.min.y + c.position.y > 30.9
    })
    GORNE.set(d, g)
  }
  return g
}

export const Zt510MarszczenieTasmy = utworzFilm('ZT510', marszczenie)
