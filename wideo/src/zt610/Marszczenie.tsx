import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { wysun } from '../zt231/Docisk'
import { Blona, boczna, plotno, zmarszczka } from '../zt231/model'
import { dociski } from './dociski'
import { LISTA_JAKOSC } from './ekrany'
import { ET_X, GILZA, GL_OS, KAL_X, PRET, SCIANA, SKOK, TRZ_P, TRZ_T, WAL, tor, torKalki, type Drukarka } from './model'
import { M, NAW_KAT, R_EK, R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, miesz, nawlekanie, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// „Taśma się marszczy, a na etykietach są szare skośne kreski” na ZT610 i ZT620.
// Motyw: zmarszczki biegnące po taśmie barwiącej. Pokazują kierunek (w którą stronę poprawić docisk) i z każdym krokiem maleją.
// Większe części filmu zmienia pas taśmy przejeżdżający przez kadr: na początku mocno pomarszczony, na „Taśma jest gładka” zupełnie gładki.
// Kierunki według instrukcji Zebry: od lewego dołu do prawej góry → docisk zewnętrzny mocniej; od lewej góry do prawego dołu →
// wewnętrzny mocniej; zmarszczki w środku → oba dociski bliżej środka etykiety. Patrzymy na taśmę z przodu drukarki.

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
      const { film } = czesci(d)
      tylkoPustka(d)
      d.kalka.visible = true
      d.barwiaca(null)
      const p = 16 * (t - od)
      film.ustaw(-18, 18, (s) => [0, 60 - s], -7.7, 15.4, (x, s) => -zm * zmarszczka(x, p - s) - 0.0001)
      const K: Kl[] = [{ t: 0, az: 0, el: 0, d: 40, cel: [0, 60, 0], fov: 28, prz: -24 }]
      return { kadr: lot(t, K, { dryf: 0 }), ust: jasno({ tlo: '#0B0C0E', podloga: false, klucz: [-30, 26, 30], kluczSila: lerp(0.9, 2.4, Math.min(1, zm * 3)), cienCel: [0, 60, 0], cienR: 16, otoczenie: lerp(0.13, 0.8, Math.min(1, zm * 3)) }) }
    },
  })
  B.dz('wysun', od + dl * 0.35, 0.6)
  if (zm > 0.1) B.dz('marszcz', od + dl * 0.4, 0.45 + 0.5 * Math.min(1, zm))
}

// ───────────────────────── własne części ─────────────────────────

type Czesci = {
  /** taśma o gęstszej siatce: zmarszczki w obu kierunkach i w środku */
  film: Blona
  /** odcinek przed głowicą o bardzo gęstej siatce: fałdy w drugą stronę bez ząbków; reszta drogi w dwóch kawałkach */
  przod: Blona
  dol: Blona
  gora: Blona
  /** ogon rolki: strona zewnętrzna (farba) i wewnętrzna (folia) */
  ogonF: THREE.Mesh
  ogonW: THREE.Mesh
  /** rozgrzany spód głowicy */
  zar: THREE.Mesh
  mZar: THREE.MeshBasicMaterial
  /** rozgrzany pas taśmy tuż za linią druku */
  pas: THREE.Mesh
  mPas: THREE.MeshBasicMaterial
  /** przepalone miejsca na taśmie */
  dziury: THREE.Mesh[]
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
type Krzywa = (s: number) => [number, number]
const normalna = (p: Krzywa, s: number): [number, number] => {
  const [za, ya] = p(s - 0.02)
  const [zb, yb] = p(s + 0.02)
  const l = Math.hypot(zb - za, yb - ya) || 1
  return [-(yb - ya) / l, (zb - za) / l]
}
/** kładzie pasek wzdłuż krzywej p(s) = [z, y]; odsunięty o h po stronie zn normalnej, na którą też patrzy */
const ulozPasek = (m: THREE.Mesh, s0: number, s1: number, p: Krzywa, x0: number, sz: number, h: number, zn: 1 | -1) => {
  const P = m.geometry.attributes.position as THREE.BufferAttribute
  const N = m.geometry.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i <= NSO; i++) {
    const s = lerp(s0, s1, i / NSO)
    const [z, y] = p(s)
    const [a, b] = normalna(p, s)
    const [nz, ny] = [a * zn, b * zn]
    for (const j of [0, 1]) {
      P.setXYZ(i * 2 + j, x0 + j * sz, y + ny * h, z + nz * h)
      N.setXYZ(i * 2 + j, 0, ny, nz)
    }
  }
  P.needsUpdate = N.needsUpdate = true
  m.visible = true
}
/** łata 1,5 × 1,5 cm leżąca na pomarszczonej taśmie; (x, s) = środek, h = odkształcenie taśmy */
const NL = 12
const LATA = 1.6
const ulozLate = (m: THREE.Mesh, x: number, s: number, p: Krzywa, h: (x: number, s: number) => number, szer = LATA, wys = LATA) => {
  const P = m.geometry.attributes.position as THREE.BufferAttribute
  const N = m.geometry.attributes.normal as THREE.BufferAttribute
  for (let i = 0; i <= NL; i++)
    for (let j = 0; j <= NL; j++) {
      const ss = s + (0.5 - i / NL) * wys
      const xx = x + (j / NL - 0.5) * szer
      const [z, y] = p(ss)
      const [nz, ny] = normalna(p, ss)
      const u = h(xx - KAL_X, ss) - 0.03
      P.setXYZ(i * (NL + 1) + j, xx, y + ny * u, z + nz * u)
      N.setXYZ(i * (NL + 1) + j, 0, -ny, -nz)
    }
  P.needsUpdate = N.needsUpdate = true
  m.visible = true
}
const czesci = (d: Drukarka): Czesci => {
  const w = PAM.get(d)
  if (w) return w
  const film = new Blona(300, 100)
  const przod = new Blona(160, 300)
  const dol = new Blona(200, 8)
  const gora = new Blona(200, 8)
  d.kalka.add(film.g, przod.g, dol.g, gora.g)
  const farba = new THREE.MeshPhysicalMaterial({ color: '#0A0B0D', roughness: 0.62, clearcoat: 0.12, side: THREE.DoubleSide })
  const folia = new THREE.MeshPhysicalMaterial({ color: '#69727A', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.4, side: THREE.DoubleSide })
  const ogonF = pasek(farba)
  const ogonW = pasek(folia)
  d.srodek.add(ogonF, ogonW)
  // żar: pasek grzejny pod głowicą i jej dolna przednia krawędź
  const mZar = new THREE.MeshBasicMaterial({ color: '#FF6A1A', transparent: true, opacity: 0, toneMapped: false })
  const zar = new THREE.Mesh(boczna([[18.1, 28.67], [19.0, 28.62], [19.86, 28.71], [20.08, 28.95], [20.08, 29.2], [18.1, 29.2]], SCIANA + 0.7, 9.8 + d.W, 0), mZar)
  zar.position.set(0, -GL_OS[1], -GL_OS[0])
  d.glowica.add(zar)
  const cvP = plotno(8, 128)
  const cP = cvP.getContext('2d')!
  const gr = cP.createLinearGradient(0, 0, 0, 128)
  gr.addColorStop(0, 'rgba(255,90,20,0)')
  gr.addColorStop(0.55, 'rgba(255,96,22,.5)')
  gr.addColorStop(1, 'rgba(255,140,40,.95)')
  cP.fillStyle = gr
  cP.fillRect(0, 0, 8, 128)
  const mPas = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cvP), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
  mPas.map!.colorSpace = THREE.SRGBColorSpace
  const pas = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, NL, NL), mPas)
  pas.frustumCulled = false
  pas.renderOrder = 2
  d.kalka.add(pas)
  // przepalone miejsca: nieregularna dziura z osmalonym brzegiem
  const dziury = [3, 11, 29].map((ziarno) => {
    const cv = plotno(256, 256)
    const c = cv.getContext('2d')!
    let z = ziarno
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    const r = Array.from({ length: 14 }, () => 0.72 + 0.4 * los())
    const ksztalt = (R: number) => {
      c.beginPath()
      for (let i = 0; i <= 112; i++) {
        const a = (i / 112) * Math.PI * 2
        const u = (i / 112) * 14
        const j = Math.floor(u)
        const f = u - j
        const q = lerp(r[j % 14], r[(j + 1) % 14], f * f * (3 - 2 * f))
        const [x, y] = [128 + Math.cos(a) * R * q * 0.7, 128 + Math.sin(a) * R * q * 1.15]
        if (i) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.closePath()
    }
    ;[['rgba(92,44,16,.55)', 104], ['#7A3510', 88], ['#D06A1E', 72], ['#E9E4DA', 62]].forEach(([kol, R]) => {
      c.fillStyle = kol as string
      ksztalt(R as number)
      c.fill()
    })
    const g = new THREE.PlaneGeometry(1, 1, NL, NL)
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }))
    ;(m.material.map as THREE.Texture).colorSpace = THREE.SRGBColorSpace
    m.frustumCulled = false
    m.renderOrder = 3
    d.kalka.add(m)
    return m
  })
  const c: Czesci = { film, przod, dol, gora, ogonF, ogonW, zar, mZar, pas, mPas, dziury }
  PAM.set(d, c)
  const mech = d.mech.children.map((q) => [q, q.visible] as const)
  const wroc = () => {
    film.g.visible = przod.g.visible = dol.g.visible = gora.g.visible = ogonF.visible = ogonW.visible = zar.visible = pas.visible = false
    for (const q of dziury) q.visible = false
    for (const [q, v] of mech) q.visible = v
    d.glowica.rotation.y = d.glowica.rotation.z = 0
  }
  d.poZeruj.push(wroc)
  wroc()
  return c
}

// ───────────────────────── nakładki ─────────────────────────

type P2 = [number, number]
/** wymiar między dwoma punktami ekranu, z kreskami na końcach; u = 0..1 rysowanie */
const Wymiar: React.FC<{ a: P2; b: P2; u: number; kol: string; gr?: number }> = ({ a, b, u, kol, gr = 9 }) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const p = (q: P2) => [lerp(m[0], q[0], u), lerp(m[1], q[1], u)]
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
/** strzałka od a do b rysowana od początku (u 0..1) */
const Strzala: React.FC<{ a: P2; b: P2; u: number; kol: string; o?: number }> = ({ a, b, u, kol, o = 1 }) => {
  if (u <= 0.01 || o <= 0.01) return null
  const e: P2 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [x, y] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const g = 58 * Math.min(1, u * 4)
  const gr: P2 = [e[0] + x * g * 0.55, e[1] + y * g * 0.55]
  const d1 = `M${a[0]} ${a[1]}L${e[0]} ${e[1]}`
  const d2 = `M${gr[0]} ${gr[1]}L${gr[0] - x * g - y * g * 0.72} ${gr[1] - y * g + x * g * 0.72}L${gr[0] - x * g + y * g * 0.72} ${gr[1] - y * g - x * g * 0.72}Z`
  return (
    <g opacity={o}>
      <path d={d1} stroke="#FFFFFF" strokeWidth={34} strokeLinecap="round" fill="none" />
      <path d={d2} stroke="#FFFFFF" strokeWidth={18} strokeLinejoin="round" fill="#FFFFFF" />
      <path d={d1} stroke={kol} strokeWidth={18} strokeLinecap="round" fill="none" />
      <path d={d2} fill={kol} />
    </g>
  )
}
const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
    {children}
  </svg>
)

const JASNO_Z = '#F6EBCB' // jasne żółte tło: ostrzeżenie w zbliżeniach
const ZIELONKAWE = '#D6EBDC'
const ZLOTA = '#F5B400'

const marszczenie = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { W } = H
  const F = H.z620 ? 1.13 : 1
  const P = W / 2
  /** etykiety węższe od taśmy barwiącej, w obu modelach z widocznym zapasem */
  const SZ = H.z620 ? 13 : 8
  const KS = H.z620 ? 15.6 : 10.6
  const XC = KAL_X + KS / 2
  const XE = ET_X + SZ / 2
  /** zbliżenia taśmy: na ZT620 z większej odległości */
  const G = H.z620 ? 1.3 : 1
  /** zbliżenie etykiety: znak na pokrywie zostaje poza kadrem */
  const GE = H.z620 ? 1.14 : 1
  const et = (d: Drukarka, o: Parameters<Drukarka['etykiety']>[0] = {}) => d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'kod', ugiecie: 0.8, szer: SZ, ...o })
  /** sam mechanizm ze ścianką, bez obudowy */
  const wnetrze = (d: Drukarka) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
  }
  type Bar = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
  /**
   * Zmarszczki zm (0..1): tuż za linią druku i na górnej rolce taśma leży płasko, między nimi fałdy odstają do przodu,
   * żeby nie wchodziły w głowicę ani w belkę.
   */
  const popraw = (o: Bar): Bar => {
    const b = { szer: KS, ...o }
    const zm = typeof o.zm === 'number' ? o.zm : 0
    if (zm <= 0.002) return b
    const T0 = torKalki(o.rz ?? 3.6, o.rn ?? GILZA + 0.12, o.kat ?? 0)
    const D = T0.druk
    const przod = (s: number) => k(s, D + 1.5, D + 3.2) * (1 - k(s, D + 7.9, D + 9.6))
    const tyl = (s: number) => 0.35 * (1 - k(s, D - 5, D - 2)) + 0.3 * k(s, D + 12, D + 14) * (1 - k(s, T0.L - 4, T0.L - 1))
    const z0 = o.zwis
    return { ...b, zm: (s) => zm * (przod(s) + tyl(s)), zwis: (x, s) => -0.3 * zm * przod(s) + (z0 ? z0(x, s) : 0) }
  }
  const tasma = (d: Drukarka, zm: number, o: Bar = {}) => d.barwiaca(popraw({ zm, ...o }))
  /** taśma z przodu o gęstej siatce: fałdy od lewej góry do prawego dołu, takie same jak kreski na etykiecie */
  const fala = (d: Drukarka, zm: number, posuw: number) => {
    const { film: f } = czesci(d)
    const T0 = torKalki(3.6, GILZA + 0.12)
    const D = T0.druk
    d.barwiaca({ szer: KS, posuw })
    d.blona.g.visible = false
    f.ustaw(-1, T0.L + 2, T0.p, KAL_X, KS, (x, s) => {
      const pr = zm * k(s, D + 1.2, D + 2.8) * (1 - k(s, D + 7.9, D + 9.6))
      return pr < 0.001 ? 0 : -pr * (zmarszczka(x, posuw - s + D) + 0.28)
    })
  }
  const naEt = (s: number, x: number, ug = 0.8): V3 => {
    const [z, y] = tor(s, ug)
    return M(ET_X + x, y, z)
  }
  const gotowa = (d: Drukarka) => {
    panel(d, ['g', null, null, null, null])
    d.pokaz({ e: 'home', stan: 'idle' })
  }
  /** taśma przed głowicą */
  const PION: V3 = M(XC, 33.6, 20.4)

  // ═════ 1. Zmarszczki rosną na taśmie, żółte zalanie i słowo; na etykiecie trzy kreski ═════
  const mar = T(1, 'marszczy')
  const eti = T(1, 'etykietach')
  const sza = T(1, 'szare')
  const sko = T(1, 'skośne')
  const kre = T(1, 'kreski')
  const s2 = S(2)
  const ZOL = mar - 0.28
  const V0 = 7
  const k1a: Kl[] = [
    { t: 0, az: -20, el: 5, d: 17 * G, cel: M(XC + 0.4, 34.4, 20.2), fov: 28 },
    { t: 1.3, az: -4, el: 8, d: 25 * G, cel: M(XC, 33.4, 20.2), fov: 28 },
    { t: ZOL + 0.4, az: 12, el: 13, d: 37 * G, cel: M(XC - 0.4, 31.8, 20.4), fov: 28 },
  ]
  const k1: Kl[] = [
    { t: ZOL, az: -6, el: 6, d: 118 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: eti - 0.02, az: -1, el: 6, d: 115 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: sza - 0.05, az: 6, el: 40, d: 30 * GE, cel: [XE, 26.4, 22.6], fov: 28 },
    { t: s2 + 0.5, az: -2, el: 46, d: 25 * GE, cel: [XE, 26.0, 23.0], fov: 28 },
  ]
  const zm1 = (t: number) => lerp(0.22, 1, k(t, 0, 1.6, OUT))
  const s1 = haslo({ tx: 'ZMARSZCZKI', ref: lot(eti - 0.35, k1, { dryf: 0 }), szer: 0.82 })
  const p1a: Poza = (d, t) => {
    const c = lot(t, k1a)
    wnetrze(d)
    const p = V0 * t
    fala(d, zm1(t), p)
    et(d, { posuw: p, wystaje: Math.min(11.5, 0.4 + p) })
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: 0, poza: p1a })
  B.ujecie({
    od: ZOL,
    krag: { p: PION, dl: 0.32 },
    poza: (d, t) => {
      const c = lot(t, k1)
      const p = V0 * t
      tasma(d, 1, { posuw: p })
      et(d, { posuw: p, wystaje: Math.min(11.5, 0.4 + p) })
      d.wydruk.kreski([k(t, sza - 0.03, sza + 0.12, OUT), k(t, sko - 0.03, sko + 0.12, OUT), k(t, kre - 0.03, kre + 0.12, OUT)], 1.7)
      gotowa(d)
      s1(d, c, oknoSlowa(t, ZOL + 0.3, eti), TUSZ, { dy: -0.9 * (1 - k(t, ZOL + 0.3, ZOL + 0.56, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.podpis('taśma barwiąca', M(XC + 0.8, 35, 20.8), T(1, 'barwiąca') + 0.1, ZOL - 0.1, 480, -170)
  B.L.push({ od: sza - 0.02, doo: s2 - 0.3, y: 72, rozm: 62, czl: true, grupy: [{ tx: 'szare', od: sza }, { tx: ' skośne', od: sko }, { tx: ' kreski', od: kre }] })
  B.dz('marszcz', 0.35, 0.8)
  B.dz('druk', 0.1, 0.35, { dl: 2.4 })
  B.dz('szum', 1.6, 0.45)
  B.dz('lampka', ZOL, 0.7)
  B.dz('uderzenie', ZOL + 0.3, 1)
  B.dz('marszcz', mar + 0.15, 0.7)
  for (const a of [sza, sko, kre]) B.dz('klik', a, 0.6)

  // ═════ 2. Taśma założona źle: rolka stoi daleko od ścianki; pokrywa i dźwignia ═════
  const zal = T(2, 'załóż')
  const pdn = T(2, 'podnieś')
  const obr = T(2, 'obróć')
  const s3 = S(3)
  const LUKA = 2.6
  const k2: Kl[] = [
    { t: s2 - 0.3, az: 24, el: 20, d: 56 * F, cel: M(4.4 + P, 32, 7), fov: 28 },
    { t: zal, az: 36, el: 24, d: 48 * F, cel: M(4.0 + P, 32.8, 3), fov: 28 },
    { t: pdn, az: 42, el: 26, d: 42 * F, cel: M(3.4 + P, 33.4, 0), fov: 28 },
  ]
  pasem(B, s2 - 0.34, 0.74, 1, (d, t) => {
    const c = lot(t, k2)
    wnetrze(d)
    const p = 9 * (t - s2)
    tasma(d, 1, { posuw: p })
    przesunTasme(d, LUKA)
    et(d, { posuw: p, wystaje: 5 })
    d.wydruk.kreski(1, 1.8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: JASNO_Z }) }
  })
  B.napis('załóż taśmę od nowa', zal - 0.1, pdn - 0.2)
  B.podpis('nie do końca', M(KAL_X + 1.3, TRZ_T[1] + 1.7, TRZ_T[0] + 0.8), s2 + 0.5, pdn - 0.2, -420, 20)
  const k2b: Kl[] = [
    { t: pdn - 0.1, az: 20, el: 14, d: 106 * F, cel: [1 + P, 24, 0], fov: 28 },
    { t: pdn + 0.7, az: 38, el: 16, d: 92 * F, cel: [2 + P, 26, 2], fov: 28 },
    { t: obr + 0.35, az: 62, el: 13, d: 46, cel: M(8 + W, 31, 10), fov: 28 },
    { t: s3 + 0.2, az: 50, el: 15, d: 45, cel: M(6.6 + W, 31.6, 11), fov: 28 },
  ]
  B.ujecie({
    od: pdn - 0.16,
    krag: { p: M(XC + LUKA, 35, TRZ_T[0]), dl: 0.36 },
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
  B.podpis('dźwignia', M(11.6 + W, 34.0, 15.0), obr - 0.05, s3 - 0.1, 260, 200)
  B.dz('szum', pdn - 0.1, 0.4)
  B.dz('pokrywa', pdn + 0.14, 0.8)
  B.dz('dzwignia', obr + 0.44, 0.9)

  // ═════ 3. Taśma szersza niż etykiety; farba na zewnątrz rolki ═════
  const szr = T(3, 'szersza')
  const ety = T(3, 'etykiety')
  const far = T(3, 'farba')
  const zew = T(3, 'zewnątrz')
  const s4 = S(4)
  const k3: Kl[] = [
    { t: s3, az: 10, el: 10, d: 42 * G, cel: M(XC, 31.8, 20), fov: 28 },
    { t: ety, az: 2, el: 8, d: 37 * G, cel: M(XC, 31.8, 20), fov: 28 },
    { t: far + 0.2, az: -3, el: 8, d: 35.5 * G, cel: M(XC, 31.8, 20), fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const c = lot(t, k3)
    wnetrze(d)
    const p = 5 * (t - s3)
    fala(d, 0.6, p)
    et(d, { posuw: p, wystaje: 7.5 })
    d.wydruk.kreski(0.8, 1.8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: s3, krag: { p: M(11.6 + W, 34, 15), dl: 0.36 }, poza: p3 })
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
      const e = (p: V3) => naEkran(c, p) as P2
      const [r0, r1] = [e(M(ET_X + SZ, 37.4, 20.8)), e(M(KAL_X + KS, 30.0, 20.8))]
      return (
        <Svg o={o}>
          <rect x={r0[0]} y={r0[1]} width={Math.max(0, (r1[0] - r0[0]) * u3)} height={r1[1] - r0[1]} fill="#1FAF55" fillOpacity={0.62} />
          {u1 > 0 && <Wymiar a={e(M(KAL_X, 35.8, 20.9))} b={e(M(KAL_X + KS, 35.8, 20.9))} u={u1} kol="#1FAF55" />}
          {u2 > 0 && <Wymiar a={e(naEt(3.4, 0))} b={e(naEt(3.4, SZ))} u={u2} kol={TUSZ} />}
        </Svg>
      )
    },
  })
  B.podpis('taśma', M(KAL_X + 0.2, 35.8, 20.9), szr - 0.2, F3 - 0.1, -250, 0, { poza: p3 })
  B.podpis('etykiety', naEt(3.4, 0), ety - 0.05, F3 - 0.1, -290, 0, { poza: p3 })
  B.napis('szersza niż etykiety', szr - 0.05, F3 - 0.06)
  // rolka w powietrzu: na zewnątrz farba, od środka folia; taśma schodzi z rolki dołem, tak jak w drukarce
  const RZ = 4.4
  const ogon: Krzywa = (s) => {
    const a0 = -Math.PI / 2 + 0.2
    if (s <= 0) return [TRZ_T[0] + RZ * Math.cos(a0 + s / RZ), TRZ_T[1] + RZ * Math.sin(a0 + s / RZ)]
    let z = TRZ_T[0] + RZ * Math.cos(a0)
    let y = TRZ_T[1] + RZ * Math.sin(a0)
    const N = 24
    for (let i = 0; i < N; i++) {
      const u = ((i + 0.5) / N) * s
      const kat = a0 + Math.PI / 2 + 0.25 * k(u, 0, 3, (v) => v) - 1.75 * k(u, 3, 9, IO)
      z += (Math.cos(kat) * s) / N
      y += (Math.sin(kat) * s) / N
    }
    return [z, y]
  }
  const k3b: Kl[] = [
    { t: F3, az: 66, el: 10, d: 42 * G, cel: M(XC, 32.6, -1.5), fov: 28 },
    { t: zew, az: 48, el: 14, d: 35 * G, cel: M(XC, 32.8, -1), fov: 28 },
    { t: s4 + 0.3, az: 34, el: 17, d: 33 * G, cel: M(XC, 32.8, -0.8), fov: 28 },
  ]
  B.ujecie({
    od: F3,
    krag: { p: PION, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3b)
      tylkoPustka(d)
      const q = czesci(d)
      d.kalka.visible = true
      d.barwiaca({ rz: RZ, folia: false, gilza: false, szer: KS })
      const dl = 13.5 * k(t, F3 - 0.1, F3 + 0.95, OUT)
      d.rolkaK.rotation.x = -0.8 * (1 - k(t, F3 - 0.1, F3 + 0.95, OUT))
      ulozPasek(q.ogonF, -2, dl, ogon, KAL_X + 0.03, KS - 0.06, 0.02, -1)
      ulozPasek(q.ogonW, -2, dl, ogon, KAL_X + 0.03, KS - 0.06, 0.005, 1)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cienR: 18, cienCel: M(XC, 32, 0) }) }
    },
  })
  B.napis('farba na zewnątrz rolki', zew - 0.25, s4 - 0.12)
  B.podpis('farba', M(XC + 1.5, TRZ_T[1] + RZ * Math.sin(0.75), TRZ_T[0] + RZ * Math.cos(0.75)), far + 0.3, s4 - 0.16, -470, 30)
  B.podpis('folia', (() => { const [z, y] = ogon(7.0); return M(XC + 2.6, y, z) })(), zew + 0.1, s4 - 0.16, 390, 60)
  B.dz('nasun', szr, 0.5)
  B.dz('klik', ety, 0.5)
  B.dz('lampka', ety + 0.25, 0.6)
  B.dz('wysun', far + 0.2, 0.5)

  // ═════ 4. Jedno ujęcie: rolka do ścianki, taśma pod głowicą, na drugi trzpień, kilka obrotów ═════
  const wsu = T(4, 'wsuń')
  const sci = T(4, 'ścianki')
  const prz = T(4, 'przeprowadź')
  const pod = T(4, 'pod')
  const naw = T(4, 'nawiń')
  const trz = T(4, 'trzpień')
  const kil = T(4, 'kilka')
  const s5 = S(5)
  const NAP = T(4, 'obrotów') + 0.42
  const nawl = nawlekanie({ rol: wsu - 0.1, gil: wsu - 0.1, sci: sci + 0.04, pce: prz + 0.05, pod: pod + 0.12, gora: naw + 0.1, naw: trz + 0.1, obr: kil - 0.2, nap: NAP, opu: 999, zab: 1000 })
  const k4: Kl[] = [
    { t: s4, az: 60, el: 21, d: 54 * F, cel: M(6 + P, 32.6, 0), fov: 28 },
    { t: sci, az: 38, el: 24, d: 47 * F, cel: M(4 + P, 33, 1), fov: 28 },
    { t: prz, az: 42, el: 21, d: 46 * F, cel: M(4.4 + P, 32.2, 4), fov: 28 },
    { t: pod + 0.4, az: 40, el: 11, d: 42 * F, cel: M(4.4 + P, 31, 10), fov: 28 },
    { t: naw + 0.2, az: 24, el: 16, d: 43 * F, cel: M(4.2 + P, 32.6, 13), fov: 28 },
    { t: trz + 0.3, az: 34, el: 27, d: 44 * F, cel: M(4.4 + P, 33.6, 9), fov: 28 },
    { t: s5 + 0.3, az: 22, el: 18, d: 42 * F, cel: M(4.2 + P, 33, 13), fov: 28 },
  ]
  B.ujecie({
    od: s4 - 0.02,
    krag: { p: M(XC, TRZ_T[1], TRZ_T[0]), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      // nawlekanie z Zestawu, ale szerokość taśmy i fałdy takie jak w całym filmie
      const m = d as { barwiaca?: Drukarka['barwiaca'] }
      const stara = d.barwiaca.bind(d)
      m.barwiaca = (o) => stara(o && popraw(o))
      nawl(d, t)
      delete m.barwiaca
      if (t < prz - 0.1) d.blona.g.visible = false
      et(d, { wystaje: 1.2 })
      gotowa(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('do samej ścianki', T(4, 'aż') - 0.05, prz - 0.12)
  B.napis('pod głowicą', pod - 0.05, naw - 0.12)
  B.napis('na drugi trzpień', naw + 0.2, kil - 0.24)
  B.napis('kilka obrotów', kil - 0.18, s5 - 0.24)
  B.dz('nasun', wsu + 0.2, 0.7)
  B.dz('uderzenie', sci + 0.12, 0.9)
  B.dz('marszcz', prz + 0.3, 0.45)
  B.dz('wysun', pod + 0.25, 0.5)
  B.dz('wysun', trz + 0.1, 0.45)
  for (let i = 0; i < 3; i++) B.dz('wysun', kil - 0.1 + i * 0.36, 0.4)
  B.dz('napiecie', NAP, 1)

  // ═════ 5–7. Taśma z przodu: kierunek zmarszczek mówi, który docisk poprawić; z prawej dociski ═════
  const mr5 = T(5, 'marszczy')
  const zob = T(5, 'zobacz')
  const bie = T(5, 'biegną')
  const s6 = S(6)
  const s7 = S(7)
  const s8 = S(8)
  const zwi = T(6, 'zwiększ')
  const zwn = T(6, 'zewnętrzny')
  const od2 = T(6, 'od', 2)
  const wew = T(6, 'wewnętrzny')
  const psu = T(7, 'przesuń')
  const oba = T(7, 'oba')
  const sro = T(7, 'środka')
  const V5 = 10 // cm/s
  const TT = torKalki(3.6, GILZA + 0.12)
  /**
   * Zmarszczki powstają przy linii druku i jadą z taśmą w górę: siła zależy od chwili, w której dany centymetr spod głowicy wyszedł.
   * a = od lewego dołu do prawej góry, b = od lewej góry do prawego dołu, c = w środku
   */
  const okno1 = (x: number, a: number, a2: number, b: number, b2: number) => k(x, a, a2) * (1 - k(x, b, b2))
  const fA = (u: number) => okno1(u, -99, -98, zwn - 0.35, zwn + 0.25)
  const fB = (u: number) => okno1(u, zwn + 0.45, zwn + 0.85, wew - 0.2, wew + 0.3)
  const fC = (u: number) => okno1(u, s7 - 0.5, s7 - 0.1, sro - 0.25, sro + 0.3)
  const srodek = (x: number, q: number) => {
    const u = x - KS / 2
    const g = Math.exp(-((u / 2.1) ** 4))
    const w = 0.22 * Math.sin(q * 0.42)
    let h = 0
    for (const [c, sz, a] of [[-1.15, 0.28, 0.3], [0.1, 0.33, 0.42], [1.3, 0.26, 0.28]]) h += a * (Math.exp(-(((u - c - w) / sz) ** 2)) - 0.36 * Math.exp(-(((u - c - w - 2.1 * sz) / (1.4 * sz)) ** 2)))
    return h * g
  }
  const film = (d: Drukarka, t: number) => {
    const q0 = czesci(d)
    d.barwiaca({ szer: KS, posuw: V5 * (t - s5) })
    d.blona.g.visible = false
    const D = TT.druk
    q0.dol.ustaw(-1, D + 1, TT.p, KAL_X, KS)
    q0.gora.ustaw(D + 9.8, TT.L + 2, TT.p, KAL_X, KS)
    q0.przod.ustaw(D + 1, D + 9.8, TT.p, KAL_X, KS, (x, s) => {
      const u = t - Math.max(0, s - D) / V5
      const pr = k(s, D + 1.2, D + 2.8) * (1 - k(s, D + 7.9, D + 9.6))
      if (pr < 0.001) return 0
      const q = V5 * (t - s5) - s + D
      const [a, b, c] = [fA(u), fB(u), fC(u)]
      return -pr * (a * zmarszczka(KS - x, q) + b * zmarszczka(x, q) + c * srodek(x, q) + 0.28 * Math.max(a, b, c))
    })
  }
  const RUCH = [s6 - 0.12, s6 + 0.42] as const // taśma odsuwa się w lewo, z prawej wjeżdżają dociski
  const X6 = (t: number) => lerp(1920, 960, k(t, RUCH[0], RUCH[1], IOQ))
  const k5: Kl[] = [
    { t: s5 - 0.3, az: 10, el: 10, d: 34 * G, cel: M(XC, 33.0, 20.4), fov: 28 },
    { t: zob, az: 2, el: 6, d: 30 * G, cel: M(XC, 33.4, 20.4), fov: 28 },
    { t: s6 + 0.4, az: 0, el: 5, d: 33 * G, cel: M(XC, 33.4, 20.4), fov: 28 },
    { t: s8 + 0.3, az: -3, el: 5, d: 32 * G, cel: M(XC, 33.4, 20.4), fov: 28 },
  ]
  const p5: Poza = (d, t) => {
    const c = wBok(lot(t, k5), -0.25 * ((1920 - X6(t)) / 960))
    wnetrze(d)
    film(d, t)
    et(d, { posuw: V5 * (t - s5), wystaje: 1.2 })
    const zl = Math.max(fA(t - 0.4), fB(t - 0.4), fC(t - 0.4))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(ZIELONKAWE, JASNO_Z, zl) }) }
  }
  pasem(B, s5 - 0.3, 0.72, 0.6, p5)
  B.napis('w którą stronę biegną', zob - 0.05, s6 - 0.14)
  // docisk: x = [wewnętrzny, zewnętrzny]; na początku stoją za daleko od środka etykiety
  const X0 = [ET_X + 1.45, ET_X + SZ - 1.45]
  const X1 = H.z620 ? [ET_X + 3.4, ET_X + SZ - 3.4] : [ET_X + 2.7, ET_X + SZ - 2.7]
  const OBZ = [zwi + 0.1, zwn + 0.45] as const
  const OBW = [wew - 0.45, wew + 0.5] as const
  const JAZ = [oba - 0.1, sro + 0.35] as const
  /** docisk rośnie: najpierw luzuje się górna nakrętka, potem dolna schodzi w prawo, na końcu górna dokręca */
  const obrot = (t: number, [a, b]: readonly [number, number]) => ({ v: k(t, a + 0.2, b - 0.12, IO), kon: 0.34 * k(t, a, a + 0.2, IO) * (1 - k(t, b - 0.12, b + 0.1, IO)) })
  const luz = (t: number) => k(t, psu - 0.1, psu + 0.25, IO) * (1 - k(t, JAZ[1] + 0.05, JAZ[1] + 0.4, IO))
  const xD = (t: number, i: number) => lerp(X0[i], X1[i], k(t, JAZ[0], JAZ[1], IO))
  const XD = (X0[0] + X0[1]) / 2
  const gD = H.z620 ? 1.42 : 1
  const k6: Kl[] = [
    { t: s6 - 0.2, az: 24, el: 15, d: 33 * gD, cel: M(XD, 34.4, 18.4), fov: 28 },
    { t: zwn, az: 16, el: 13, d: 29.5 * gD, cel: M(XD, 34.4, 18.4), fov: 28 },
    { t: wew, az: 10, el: 13, d: 29.5 * gD, cel: M(XD, 34.4, 18.4), fov: 28 },
    { t: s8 + 0.3, az: 4, el: 11, d: 30.5 * gD, cel: M(XD, 34.0, 18.4), fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    const c = wBok(lot(t, k6), 0.25)
    wnetrze(d)
    d.plyty(false)
    // taśma wisi przed dociskami i zasłaniałaby je: w tej połowie kadru jej nie ma
    d.kalka.visible = false
    dociski(d, { x: xD(t, 0), luz: luz(t), ...obrot(t, OBW) }, { x: xD(t, 1), luz: luz(t), ...obrot(t, OBZ) })
    // pod napisami z sceny 6 nie ma etykiety; wysuwa się dopiero na „środek etykiety”
    et(d, { posuw: V5 * (t - s5), wystaje: lerp(0.8, 5, k(t, s7 - 0.2, s7 + 0.5, IO)) })
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: RUCH[0], doo: s8 + 0.4, sc: (t) => (X6(t) < 1919 ? `M${X6(t).toFixed(1)} 0H1920V1080H${X6(t).toFixed(1)}Z` : 'M0 0Z'), poza: p6 })
  // strzałki wzdłuż zmarszczek i strzałka docisku nad właściwym dociskiem
  const D0 = TT.druk
  const naTasmie = (x: number, s: number): V3 => {
    const [z, y] = TT.p(D0 + s)
    return M(x, y, z + 0.7)
  }
  const SK = 2.0
  const STR: { a: V3; b: V3; od: number; dl: number; doo: number }[] = [
    { a: naTasmie(XC - SK, 2.4), b: naTasmie(XC + SK, 9.2), od: T(6, 'lewego') - 0.05, dl: T(6, 'góry') + 0.15, doo: zwn - 0.1 },
    { a: naTasmie(XC - SK, 9.2), b: naTasmie(XC + SK, 2.4), od: T(6, 'lewej', 1) - 0.05, dl: T(6, 'dołu', 2) + 0.15, doo: wew + 0.2 },
  ]
  B.N.push({
    od: bie - 0.1,
    doo: s6 + 0.1,
    poza: p5,
    el: (t, c) => {
      // cienkie linie idą po grzbietach fałd: pokazują, o jaki kierunek chodzi
      const o = 1 - k(t, s6 - 0.1, s6 + 0.08)
      return (
        <Svg o={o}>
          {[-2.6, 0, 2.6].map((x, i) => {
            const u = k(t, bie - 0.05 + 0.12 * i, bie + 0.55 + 0.12 * i, OUT)
            const a = naEkran(c, naTasmie(XC + x - 1.7, 2.6)) as P2
            const b = naEkran(c, naTasmie(XC + x + 1.7, 8.6)) as P2
            const e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
            return u > 0.01 ? (
              <g key={i}>
                <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#FFFFFF" strokeWidth={15} strokeLinecap="round" />
                <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={ZLOTA} strokeWidth={8} strokeLinecap="round" />
              </g>
            ) : null
          })}
        </Svg>
      )
    },
  })
  B.N.push({
    od: RUCH[0],
    doo: s8 + 0.02,
    poza: p5,
    el: (t, c) => (
      <Svg o={1 - k(t, s8 - 0.14, s8)}>
        {STR.map((q, i) => (
          <Strzala key={i} a={naEkran(c, q.a) as P2} b={naEkran(c, q.b) as P2} u={k(t, q.od, q.dl, IO)} kol={ZLOTA} o={1 - k(t, q.doo - 0.2, q.doo)} />
        ))}
        <rect x={X6(t) - 5} y={0} width={10} height={1080} fill="#FFFFFF" />
      </Svg>
    ),
  })
  /** strzałka w dół nad dociskiem: żółta, zielenieje, gdy docisk jest już ustawiony */
  const nadDociskiem = (i: 0 | 1, a: number, gotowe: number, b: number) =>
    B.N.push({
      od: a - 0.1,
      doo: b,
      poza: p6,
      el: (t, c) => {
        const [x, y] = naEkran(c, M(xD(t, i), PRET[1] + 0.75, PRET[0] + 0.5))
        const we = k(t, a - 0.1, a + 0.16, SPR)
        const L = 150 + 26 * k(t, a + 0.2, gotowe, IO)
        const yy = y - 14 - 60 * (1 - clamp01(we)) + 16 * k(t, a + 0.2, gotowe, IO)
        return (
          <Svg o={clamp01(we * 2) * (1 - k(t, b - 0.16, b))}>
            <path d={`M${x - 24} ${yy - L}V${yy - 54}H${x - 58}L${x} ${yy}L${x + 58} ${yy - 54}H${x + 24}V${yy - L}Z`} fill={miesz(ZLOTA, '#1FAF55', k(t, gotowe - 0.1, gotowe + 0.05))} stroke="#FFFFFF" strokeWidth={9} strokeLinejoin="round" paintOrder="stroke" />
          </Svg>
        )
      },
    })
  nadDociskiem(1, zwi, OBZ[1], od2 + 0.1)
  nadDociskiem(0, wew - 0.5, OBW[1], s7 + 0.05)
  B.napis('zewnętrzny mocniej', zwi - 0.02, od2 - 0.05, { x: 1440, y: 960, rozm: 56 })
  B.napis('wewnętrzny mocniej', wew - 0.3, s7 - 0.02, { x: 1440, y: 960, rozm: 56 })
  // środek etykiety
  const xS = ET_X + SZ / 2
  B.N.push({
    od: psu - 0.05,
    doo: s8 + 0.1,
    poza: p6,
    el: (t, c) => {
      const u = k(t, psu, psu + 0.45, OUT)
      const a = naEkran(c, M(xS, 27.7, 21.6)) as P2
      const b = naEkran(c, M(xS, 37.6, 18.6)) as P2
      const e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
      return (
        <Svg o={1 - k(t, s8 - 0.1, s8 + 0.08)}>
          <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#FFFFFF" strokeWidth={14} strokeDasharray="30 24" strokeLinecap="round" />
          <line x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke="#1FAF55" strokeWidth={8} strokeDasharray="30 24" strokeLinecap="round" />
        </Svg>
      )
    },
  })
  B.napis('oba bliżej środka', oba - 0.05, s8 - 0.05, { x: 1440, y: 110, rozm: 56 })
  B.napis('zmarszczki w środku', T(7, 'są') - 0.05, oba - 0.1, { x: 480, y: 110, rozm: 56 })
  B.dz('marszcz', mr5, 0.8)
  B.dz('klik', zob, 0.5)
  B.dz('nasun', bie + 0.2, 0.5)
  B.dz('wysun', s6 + 0.05, 0.6)
  B.dz('nasun', T(6, 'lewego') + 0.5, 0.5)
  B.dz('pokretlo', OBZ[0] + 0.45, 0.9)
  B.dz('prasa', OBZ[1], 0.7)
  B.dz('marszcz', od2, 0.6)
  B.dz('nasun', T(6, 'lewej', 1) + 0.5, 0.5)
  B.dz('pokretlo', OBW[0] + 0.45, 0.9)
  B.dz('prasa', OBW[1], 0.7)
  B.dz('marszcz', s7 + 0.1, 0.6)
  B.dz('klik', psu + 0.1, 0.6)
  B.dz('nasun', (JAZ[0] + JAZ[1]) / 2, 0.8)
  B.dz('klik', JAZ[1], 0.8)
  B.dz('klik', JAZ[1] + 0.36, 0.6)

  // ═════ 8. Darkness niżej, obok ekranu taśma wygładza się razem z liczbą; za wysokie przepala taśmę ═════
  const obn = T(8, 'obniż')
  const zac = T(8, 'zaczernienie')
  const zaw = T(8, 'za')
  const prp = T(8, 'przepalić')
  const s9 = S(9)
  const LIC = obn + 0.42
  const K8 = [0, 1, 2, 3].map((i) => LIC + 0.24 + 0.17 * i)
  const W8 = [25, 23, 21, 19, 17]
  const kt = (t: number) => K8.filter((a) => t >= a).length
  const zm8 = (t: number) => lerp(0.55, 0.06, k(t, K8[0], K8[3] + 0.06))
  lotMenu(
    B,
    [
      { od: s8 + 0.02, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '25.0' }) }, tr: obn + 0.06, traf: 1, r: R_LISTA(1) },
      { od: LIC, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: W8[kt(t)], min: 0, max: 30, d: 1, traf: K8.some((a) => t >= a && t < a + 0.09) ? -1 : undefined }), r: R_EK(420) },
    ],
    zaw + 0.2,
    { krag: { p: PION, dl: 0.34 } }
  )
  {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.poza = (d, t) => {
      const r = p0(d, t)
      const w = k(t, LIC - 0.15, LIC + 0.4, IO)
      // obok ekranu biegnie taśma: gładzi się razem z liczbą
      const q = czesci(d)
      d.kalka.visible = true
      d.barwiaca(null)
      const p = 40 + 9 * (t - s8)
      q.film.ustaw(-14, 14, (s) => [0.2, 60 - s], 14.6 + 20 * (1 - w), 9, (x, s) => -zm8(t) * zmarszczka(x, p - s))
      const c = wBok(r.kadr, -0.13 * w)
      const f = lerp(1, 1.12, w)
      return { kadr: { ...c, poz: c.poz.map((v, i) => c.cel[i] + (v - c.cel[i]) * f) as V3 }, ust: { ...r.ust, klucz: [-22, 30, 34], kluczSila: 2.1 } }
    }
  }
  B.sciezka([['Print', s8 + 0.14], ['Print Quality', s8 + 0.3], ['Darkness', LIC]], zaw - 0.12)
  for (const a of K8) B.dz('klik', a, 0.6)
  // rozgrzana głowica przepala taśmę: dziury z osmalonym brzegiem wychodzą spod linii druku i jadą w górę
  const V8 = 6.5
  const k8b: Kl[] = [
    { t: zaw - 0.1, az: 34, el: 8, d: 30 * G, cel: M(XC + 0.4, 31.2, 20), fov: 28 },
    { t: prp, az: 20, el: 7, d: 24 * G, cel: M(XC, 31.2, 20.2), fov: 28 },
    { t: s9 + 0.4, az: 8, el: 8, d: 22 * G, cel: M(XC - 0.2, 32.0, 20.2), fov: 28 },
  ]
  const DZI: [number, number, number][] = [[XC - 2.6, prp - 0.12, 0], [XC + 1.5, prp + 0.12, 1], [XC - 0.4, prp + 0.42, 2]]
  B.ujecie({
    od: zaw - 0.1,
    krag: { p: [0, 59.2, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8b)
      wnetrze(d)
      const q = czesci(d)
      const g = k(t, zaw + 0.05, T(8, 'wysokie') + 0.35)
      q.zar.visible = g > 0.01
      q.mZar.opacity = g
      q.mZar.color.set('#FF7A1F').multiplyScalar(1.2)
      const p = 60 + V8 * (t - zaw)
      const zm = lerp(0.1, 0.4, k(t, prp - 0.3, prp + 0.5))
      d.barwiaca({ szer: KS, posuw: p })
      d.blona.g.visible = false
      const D = TT.druk
      const h = (x: number, s: number) => {
        const pr = zm * k(s, D + 1.2, D + 2.8) * (1 - k(s, D + 7.9, D + 9.6))
        return pr < 0.001 ? 0 : -pr * (zmarszczka(x, p - s + D) + 0.3)
      }
      q.film.ustaw(-1, TT.L + 2, TT.p, KAL_X, KS, h)
      if (g > 0.01) {
        q.mPas.opacity = g
        ulozLate(q.pas, XC, D + 1.75, TT.p, h, KS - 0.02, 2.3)
      }
      for (const [x, a, i] of DZI) {
        const s = D + 0.4 + V8 * (t - a)
        if (s > D + 0.4 && s < D + 11) ulozLate(q.dziury[i], x, s, TT.p, h)
      }
      et(d, { posuw: p, wystaje: 6 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, JASNO_Z, g) }) }
    },
  })
  B.napis('za wysokie zaczernienie', zaw + 0.05, prp - 0.12)
  B.napis('przepalona taśma', prp - 0.05, s9 - 0.36)
  B.dz('szum', zaw, 0.4)
  B.dz('prad', zaw + 0.2, 0.4)
  B.dz('syk', prp, 0.6)
  B.dz('marszcz', prp + 0.2, 0.5)

  // ═════ 9. Gładki pas taśmy odsłania gładką taśmę na zieleni; GOTOWE ═════
  const got = T(9, 'gotowe')
  const s10 = S(10)
  const GF = Math.min(got - 0.34, s10 - 1.42)
  const G0 = GF + 0.28
  const G1 = s10 - 0.02
  const kH = (a: number, b: number, d0 = 42, d1 = 37): Kl[] => [
    { t: a, az: 12, el: 13, d: d0 * G, cel: M(XC - 0.4, 31.4, 20.4), fov: 28 },
    { t: b, az: 0, el: 14, d: d1 * G, cel: M(XC - 0.4, 31.2, 20.6), fov: 28 },
  ]
  pasem(B, s9 - 0.3, 0.74, 0, (d, t) => {
    const c = lot(t, kH(s9 - 0.3, got, 41, 36))
    wnetrze(d)
    const p = 40 + 8 * (t - s9 + 0.3)
    d.barwiaca({ posuw: p, szer: KS })
    et(d, { posuw: p, wystaje: 8 })
    return { kadr: c, ust: zalane(ZIEL, { ...cien(c), podloga: false }) }
  })
  B.podpis('taśma gładka', M(XC + 1.4, 34.4, 20.8), s9 + 0.36, GF - 0.06, 470, -170)
  B.podpis('bez kresek', naEt(3.2, SZ * 0.62), s9 + 0.52, GF - 0.06, 470, 60)
  const kG: Kl[] = [
    { t: GF, az: 14, el: 6, d: 118 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: G1 + 0.3, az: 5, el: 6, d: 114 * F, cel: [P, 25.6, 0], fov: 28 },
  ]
  const sG = haslo({ tx: 'GOTOWE', ref: lot(G1 - 0.4, kG, { dryf: 0 }), szer: 0.74 })
  B.ujecie({
    od: GF,
    krag: { p: naEt(2.6, SZ / 2), dl: 0.32 },
    poza: (d, t) => {
      const c = lot(t, kG)
      const p = 2 * SKOK + wysun(t, GF - 0.1, GF + 0.9, 1.4 * SKOK)
      d.barwiaca({ posuw: p, szer: KS })
      et(d, { posuw: p, wystaje: Math.min(13, p - 6) })
      gotowa(d)
      sG(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.dz('druk', s9, 0.35, { dl: 1.1 })
  B.dz('napiecie', s9 + 0.3, 0.8)
  B.dz('lampka', GF + 0.02, 0.9)
  B.dz('uderzenie', G0 + 0.02, 1)
  B.dz('druk', GF + 0.2, 0.35, { dl: 0.7 })

  // ═════ 10. Zmarszczki wracają: głowica albo wałek zamontowane krzywo; serwis ═════
  const mr10 = T(10, 'marszczy')
  const glo = T(10, 'głowica')
  const wal = T(10, 'wałek')
  const zl10 = T(10, 'źle')
  const zgl = T(10, 'zgłoś')
  pasem(B, s10 - 0.06, 0.7, 0.9, (d, t) => {
    const c = lot(t, kH(s10 - 0.06, glo))
    wnetrze(d)
    const p = 40 + 8 * (t - s10 + 0.06)
    fala(d, lerp(0.2, 1, k(t, mr10 - 0.3, mr10 + 0.35)), p)
    et(d, { posuw: p, wystaje: 8 })
    d.wydruk.kreski(k(t, mr10 - 0.1, mr10 + 0.2), 2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: JASNO_Z }) }
  })
  const G9 = glo - 0.12
  const XS = (SCIANA + 10.3 + W) / 2
  const k10: Kl[] = [
    { t: G9 - 0.1, az: -24, el: 16, d: 46 * G, cel: M(XS, 28.8, 18.2), fov: 28 },
    { t: wal, az: -12, el: 12, d: 38 * G, cel: M(XS, 28.6, 18.6), fov: 28 },
    { t: zl10, az: 0, el: 11, d: 36 * G, cel: M(XS, 28.6, 19), fov: 28 },
    { t: zgl + 0.2, az: 8, el: 12, d: 35 * G, cel: M(XS, 28.6, 19), fov: 28 },
  ]
  const p10b: Poza = (d, t) => {
    czesci(d)
    tylkoPustka(d)
    d.mech.visible = d.glowica.visible = true
    for (const q of d.mech.children) q.visible = q === d.walek
    const r = k(t, G9 - 0.1, G9 + 0.4, OUT)
    const kr = k(t, zl10 - 0.06, zl10 + 0.3, SPR)
    const dr = 0.012 * Math.sin(t * 40) * impuls(t, zl10 - 0.04, 0.5)
    const s = H.z620 ? 0.72 : 1
    d.glowica.position.y += lerp(0, 2.4, r) + 0.1 * Math.sin(t * 1.7) - 0.055 * kr * s * XS
    d.glowica.rotation.set(0, 0.04 * kr * s, (0.055 * kr + dr) * s)
    d.walek.position.y -= lerp(0, 2.6, r) + 0.08 * Math.sin(t * 1.5 + 1)
    d.walek.rotation.set(0, -0.05 * kr * s, (-0.065 * kr - dr) * s)
    const c = lot(t, k10)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 16 * G, cienCel: M(XS, 27, 18), klucz: [20 + P, 40, 36], kluczSila: 1.9 }) }
  }
  B.ujecie({ od: G9, krag: { p: PION, dl: 0.36 }, poza: p10b })
  const STYK: V3 = M(XS, 28.2, 19.4)
  B.ujecie({ od: zl10 - 0.08, krag: { p: STYK, dl: 0.34 }, poza: (d, t) => ({ ...p10b(d, t), ust: czerwono({ podloga: false, cienR: 16 * G, cienCel: M(XS, 27, 18) }) }) })
  B.podpis('głowica', M(XS - 2.4, 32.6, 20.2), G9 + 0.42, zgl - 0.2, -330, -170, { poza: p10b })
  B.podpis('wałek', M(XS + 3.4, WAL.y - 2.6, WAL.z + 0.8), wal + 0.02, zgl - 0.2, 330, 170, { poza: p10b })
  B.napis('źle zamontowane', zl10 + 0.1, zgl - 0.2, { y: 480 })
  B.dz('marszcz', mr10, 0.9)
  B.dz('szum', G9, 0.5)
  B.dz('uderzenie', G9 + 0.02, 0.5)
  B.dz('klik', wal, 0.5)
  B.dz('lampka', zl10 - 0.06, 0.8)
  B.dz('prasa', zl10, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: STYK })
  return q
}

export const Zt610MarszczenieTasmy = utworzFilm('ZT610', marszczenie)
export const Zt620MarszczenieTasmy = utworzFilm('ZT620', marszczenie)
