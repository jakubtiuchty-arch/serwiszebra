import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, bieg, czerwono, jasno, lot, type Kl } from './Film'
import { ET_X, PODKLAD, SKOK, SZER, tor, zaokr, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, haslo, odlec, oknoSlowa, otwarta, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// Tryb odklejania (ZT111): podkład zawija się w dół, a etykieta powinna wyjść sama; klej ją zatrzymuje.
// Motyw: odklejanie kadru. Róg obrazu zawija się jak etykieta i widać jej spód. W otwarciu kadr nie chce się odkleić i wraca,
// po czyszczeniu odkleja się coraz gładziej, w scenie 8 jednym ruchem.

// ───────────────────────── tor podkładu i etykiety ─────────────────────────

/** miejsce na torze etykiet, w którym podkład skręca w dół */
const SE = -0.25
const E0 = tor(SE)
/** środek krawędzi odrywania */
const KRAW: V3 = [ET_X + SZER / 2, 12.42, 19.1]
type P2 = [number, number] // [z, y]
type Tor2 = (u: number) => P2
const KROK = 0.05
/** kąty łamanej co KROK cm: z nich składa się kształt pośredni między dwoma torami */
const katy = (pts: P2[]) => {
  const D = [0]
  for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const A: number[] = []
  for (let s = 0, i = 0; s < D[D.length - 1]; s += KROK) {
    while (i < pts.length - 2 && D[i + 1] < s) i++
    A.push(Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]))
  }
  return (u: number) => A[Math.max(0, Math.min(A.length - 1, Math.round(u / KROK)))]
}
/** podkład: za klapkę, po przedniej ściance i na blat */
const K_DOL = katy(zaokr([E0, [19.18, 12.41, 0.1], [19.1, 11.6, 0.6], [19.34, 10.2, 1], [20.3, 8.2, 1.4], [21.32, 6.7, 1.2], [21.35, 4.6, 1.5], [22.1, 1.6, 1.5], [24.6, 0.12, 2], [90, 0.12]], 10))
/** przy zamkniętej klapce: za wałkami niewidoczny, wychodzi spod klapki */
const K_ZAM = katy(zaokr([E0, [19.18, 12.41, 0.1], [19.27, 10.7, 0.2], [19.1, 9.9, 0.4], [19.6, 8.1, 0.2], [20.95, 7.62, 0.25], [21.37, 6.4, 0.6], [21.35, 4.6, 1.5], [22.1, 1.6, 1.5], [24.6, 0.12, 2], [90, 0.12]], 10))
/** to samo w przekroju z boku, gdy nie ma obudowy: prosto w dół za wałkiem */
const K_PRZ = katy(zaokr([E0, [19.17, 12.41, 0.1], [19.02, 10.4, 1.2], [18.85, 8.2, 1.5], [18.95, 5.9, 1.6], [20.6, 4.6, 1.6], [25, 3.2, 3], [33, 0.12, 3], [90, 0.12]], 10))
/** podkład wyciągnięty nad otwartą klapką i położony na blacie */
const K_BLAT = katy(zaokr([E0, [24.2, 12.1, 4], [32.5, 0.12, 5], [110, 0.12]], 14))
/** etykieta, która odeszła od podkładu: prawie prosto, lekko w dół */
const K_PROSTO = (u: number) => 0.03 - 0.035 * u - 0.004 * u * u
const zlozona = (kat: (u: number) => number, L: number): Tor2 => {
  const P: P2[] = [E0]
  for (let i = 0; i * KROK < L; i++) {
    const a = kat((i + 0.5) * KROK)
    const [z, y] = P[i]
    P.push([z + Math.cos(a) * KROK, y + Math.sin(a) * KROK])
  }
  return (u) => {
    if (u <= 0) return tor(SE + u)
    const f = u / KROK
    const i = Math.min(P.length - 2, Math.floor(f))
    const g = f - i
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * g, P[i][1] + (P[i + 1][1] - P[i][1]) * g]
  }
}
/** x = 0 przyklejona do podkładu, 1 = odklejona */
const torEt = (x: number, dol = K_DOL) => zlozona((u) => lerp(dol(u), K_PROSTO(u), x), 8)
const T_DOL = zlozona(K_DOL, 64)
const T_ZAM = zlozona(K_ZAM, 64)
const T_PRZ = zlozona(K_PRZ, 64)
const T_BLAT = zlozona(K_BLAT, 64)

/** tor podkładu zależnie od otwarcia klapki 0..1 */
const zaKlapka = (klapka: number): [Tor2, (u: number) => number] => {
  const x = k(klapka, 0.02, 0.4)
  if (x <= 0) return [T_ZAM, K_ZAM]
  if (x >= 1) return [T_DOL, K_DOL]
  const K = (u: number) => lerp(K_ZAM(u), K_DOL(u), x)
  return [zlozona(K, 64), K]
}
const ET_L = 5.1
const NE = 40
/** sama etykieta, bez podkładu: z wierzchu nadruk, od spodu biały klej */
class Etykieta {
  g = new THREE.Group()
  private geo = new THREE.BufferGeometry()
  constructor(d: Drukarka) {
    const n = (NE + 1) * 2
    for (const [a, w] of [['position', 3], ['normal', 3], ['uv', 2]] as const) this.geo.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * w), w))
    const I: number[] = []
    for (let i = 0; i < NE; i++) I.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3)
    this.geo.setIndex(I)
    const wierzch = new THREE.MeshStandardMaterial({ map: d.teks.druk, roughness: 0.6, side: THREE.BackSide })
    const spod = new THREE.MeshStandardMaterial({ color: '#F1EEE4', roughness: 0.4, side: THREE.FrontSide })
    for (const m of [wierzch, spod]) {
      const s = new THREE.Mesh(this.geo, m)
      s.castShadow = s.receiveShadow = true
      s.frustumCulled = false
      this.g.add(s)
    }
    this.g.visible = false
  }
  /** a = jak daleko za krawędzią jest przedni brzeg; pkt = kształt; uniesienie w cm w funkcji odległości od przedniego brzegu (0..1) */
  ustaw(a: number, pkt: Tor2, od = 0, unies?: (q: number) => number) {
    const L = Math.min(ET_L, a - od)
    this.g.visible = L > 0.04
    if (!this.g.visible) return
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const U = this.geo.attributes.uv as THREE.BufferAttribute
    const x0 = ET_X + 0.2
    const x1 = ET_X + SZER - 0.2
    const p = (u: number): P2 => {
      const [z, y] = pkt(a - u)
      return [z, y + (unies ? unies(u / ET_L) : 0)]
    }
    for (let i = 0; i <= NE; i++) {
      const u = (L * i) / NE
      const [z, y] = p(u)
      const [za, ya] = p(u + 0.04)
      const [zb, yb] = p(u - 0.04)
      const h = Math.hypot(zb - za, yb - ya) || 1
      const nz = -(yb - ya) / h
      const ny = (zb - za) / h
      for (let j = 0; j < 2; j++) {
        P.setXYZ(2 * i + j, j ? x1 : x0, y + ny * 0.03, z + nz * 0.03)
        N.setXYZ(2 * i + j, 0, -ny, -nz)
        U.setXY(2 * i + j, j ? 1 - 0.2 / SZER : 0.2 / SZER, (0.15 + u) / SKOK)
      }
    }
    P.needsUpdate = N.needsUpdate = U.needsUpdate = true
  }
}

// ───────────────────────── własne części ─────────────────────────

type Wlasne = { et: Etykieta[]; kropla: THREE.Mesh; plamyW: THREE.Mesh[]; plamyL: THREE.Mesh[]; prawe: THREE.Object3D[] }
const WL = new WeakMap<Drukarka, Wlasne>()
const KLEJ = '#B08F4E'
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const et = Array.from({ length: 10 }, () => new Etykieta(d))
  et.forEach((e) => d.g.add(e.g))
  const klej = new THREE.MeshPhysicalMaterial({ color: KLEJ, roughness: 0.18, clearcoat: 1 })
  const plama = (r: THREE.Object3D) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), klej)
    m.receiveShadow = true
    r.add(m)
    return m
  }
  const kropla = plama(d.g)
  let z = 11
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  los()
  // klej na gładkim wałku klapki (kręci się razem z nim) i na listwie odrywania
  const plamyW = Array.from({ length: 26 }, (_, i) => {
    const m = plama(d.op.walekOdkl)
    const a = los() * Math.PI * 2
    m.scale.set(0.16 + 0.26 * los(), 0.045, 0.09 + 0.1 * los())
    m.userData.x = -3.4 + (i / 25) * 11.8
    m.position.set(m.userData.x, 0.515 * Math.cos(a), 0.515 * Math.sin(a))
    m.rotation.x = a
    return m
  })
  const plamyL = Array.from({ length: 13 }, (_, i) => {
    const m = plama(d.g)
    m.userData.x = -3.1 + (i / 12) * 11
    m.scale.set(0.2 + 0.28 * los(), 0.05, 0.08 + 0.07 * los())
    m.position.set(m.userData.x, 12.34, 18.72 + 0.16 * los())
    return m
  })
  // prawy policzek klapki, uchwyt i dźwignia: w przekroju z boku zasłaniałyby podkład
  const prawe: THREE.Object3D[] = []
  d.op.pokazOdklejanie(0)
  d.g.updateMatrixWorld(true)
  d.op.odklejanie.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && new THREE.Box3().setFromObject(o).min.x > 8.5) prawe.push(o)
  })
  d.op.odklejanie.visible = false
  const w: Wlasne = { et, kropla, plamyW, plamyL, prawe }
  d.poZeruj.push(() => {
    et.forEach((e) => {
      e.g.visible = false
      e.g.position.set(0, 0, 0)
      e.g.rotation.set(0, 0, 0)
    })
    for (const m of [kropla, ...plamyW, ...plamyL]) m.visible = false
    prawe.forEach((o) => (o.visible = true))
  })
  for (const m of [kropla, ...plamyW, ...plamyL]) m.visible = false
  WL.set(d, w)
  return w
}
/**
 * Drukarka w trybie odklejania. p = ile cm taśmy przeszło (etykieta nr n zaczyna wychodzić przy p = n × SKOK),
 * odkl(n, a) = 0..1, jak bardzo odkleiła się etykieta n, gdy wystaje o a cm; lot2(n, a) = odlot gotowej etykiety w cm.
 */
export const tryb = (d: Drukarka, p: number, odkl: (n: number, a: number) => number, o: { klapka?: number; doo?: number; leci?: (n: number, a: number) => number; przekroj?: boolean } = {}) => {
  const { klapka = 0, doo = 46, leci, przekroj } = o
  const [dol, K] = przekroj ? [T_PRZ, K_PRZ] : zaKlapka(klapka)
  const w = wlasne(d)
  d.op.pokazOdklejanie(klapka, (-p / 0.52) % (Math.PI * 2))
  d.etykiety({ posuw: p + SE + 0.15 + 20 * SKOK, wystaje: SE, druk: 'druk' })
  d.tasmy[0].ustaw(0, doo, dol, ET_X, p, 'spod')
  const n1 = Math.floor(p / SKOK)
  for (let i = 0; i < 5; i++) {
    const n = n1 - i
    const a = p - n * SKOK
    const x = odkl(n, a)
    const f = leci ? leci(n, a) : 0
    const e = w.et[i]
    // gotowa etykieta nie idzie dalej z podkładem: czeka na krawędzi albo odlatuje
    const aa = x > 0.5 ? Math.min(a, ET_L + 0.02) : a
    if (f >= 60 || (aa > 20 && x < 0.5)) continue
    e.ustaw(aa, x < 0.004 ? dol : torEt(x, K))
    e.g.position.set(0, -0.0035 * f * f, f)
  }
  return w
}

/** punkt klapki [x, y, z] po otwarciu o klapka 0..1 */
const naKlapce = (p: V3, klapka: number): V3 => {
  const a = 1.75 * klapka
  const y = p[1] - 7.6
  const z = p[2] - 19.5
  return [p[0], 7.6 + y * Math.cos(a) - z * Math.sin(a), 19.5 + y * Math.sin(a) + z * Math.cos(a)]
}
const DZW: V3 = [9.3, 14.3, 21.3] // żółta końcówka dźwigni
/** patyczek: wacik w punkcie p, trzonek w prawo, w górę i do widza; odl = odsunięcie od powierzchni */
const patyk = (d: Drukarka, p: V3, odl2: number, skos = 0.85) => {
  d.patyczek.visible = odl2 < 9
  d.patyczek.position.set(p[0] + 0.35 * odl2, p[1] + 0.75 * odl2, p[2] + 0.55 * odl2)
  d.patyczek.rotation.set(-2.56, 0, skos)
}

// ───────────────────────── odklejanie kadru ─────────────────────────

type Rog = 'pd' | 'ld' | 'pg' | 'lg'
const W = 1920
const HH = 1080
type Pt = [number, number]
const uklad = (rog: Rog, kat: number) => {
  const C: Pt = [rog[0] === 'p' ? W : 0, rog[1] === 'd' ? HH : 0]
  const a = (kat * Math.PI) / 180
  const n: Pt = [(rog[0] === 'p' ? -1 : 1) * Math.cos(a), (rog[1] === 'd' ? -1 : 1) * Math.sin(a)]
  const dl = ([x, y]: Pt) => (x - C[0]) * n[0] + (y - C[1]) * n[1]
  const max = Math.max(...([[0, 0], [W, 0], [0, HH], [W, HH]] as Pt[]).map(dl))
  return { C, n, dl, max }
}
/** część wielokąta, dla której zn × (odległość − p) > 0 */
const utnij = (V: Pt[], dl: (p: Pt) => number, p: number, zn: 1 | -1) => {
  const R: Pt[] = []
  V.forEach((a, i) => {
    const b = V[(i + 1) % V.length]
    const [da, db] = [zn * (dl(a) - p), zn * (dl(b) - p)]
    if (da >= 0) R.push(a)
    if (da * db < 0) {
      const f = da / (da - db)
      R.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
    }
  })
  return R
}
const droga = (V: Pt[]) => (V.length > 2 ? `M${V.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z` : 'M0 0Z')
const KADR: Pt[] = [[0, 0], [W, 0], [W, HH], [0, HH]]
/** kadr z zaokrąglonymi rogami, jak etykieta */
const ETYK = (r: number): Pt[] =>
  ([[r, r, 180], [W - r, r, 270], [W - r, HH - r, 0], [r, HH - r, 90]] as const).flatMap(([x, y, a]) =>
    Array.from({ length: 9 }, (_, i): Pt => { const b = ((a + (i * 90) / 8) * Math.PI) / 180; return [x + r * Math.cos(b), y + r * Math.sin(b)] })
  )
/** odklejony róg o zagięciu w odległości p od rogu: spód etykiety, cień na tym, co pod nią, i (opcjonalnie) sam podkład zamiast nowej sceny */
const Zagiecie: React.FC<{ rog: Rog; kat: number; p: number; podklad?: boolean; id: string }> = ({ rog, kat, p, podklad, id }) => {
  const { C, n, dl } = uklad(rog, kat)
  const r = Math.min(70, p * 0.3)
  const V = utnij(ETYK(r), dl, p, -1).map(([x, y]): Pt => { const q = 2 * (p - dl([x, y])); return [x + n[0] * q, y + n[1] * q] })
  const g = (a: number, b: number) => ({ gradientUnits: 'userSpaceOnUse' as const, x1: C[0] + n[0] * a, y1: C[1] + n[1] * a, x2: C[0] + n[0] * b, y2: C[1] + n[1] * b })
  const odkryte = droga(utnij(KADR, dl, p, -1))
  const wal = Math.min(150, p * 0.5) // szerokość zaokrąglonego grzbietu
  return (
    <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <linearGradient id={`${id}c`} {...g(p - Math.min(260, p), p)}>
          <stop offset="0" stopColor="#0B1218" stopOpacity="0" />
          <stop offset="1" stopColor="#0B1218" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id={`${id}s`} {...g(p, 2 * p)}>
          <stop offset="0" stopColor="#B9B2A2" />
          <stop offset={(wal * 0.45) / p} stopColor="#FFFFFF" />
          <stop offset={wal / p} stopColor="#F4F1E8" />
          <stop offset="1" stopColor="#E3DECF" />
        </linearGradient>
        <pattern id={`${id}p`} width="64" height="64" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
          <rect width="64" height="64" fill={PODKLAD} />
          <rect width="64" height="3" fill="#D8C899" />
        </pattern>
        <filter id={`${id}f`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={Math.min(26, 5 + p * 0.05)} />
        </filter>
      </defs>
      {podklad && <path d={odkryte} fill={`url(#${id}p)`} />}
      <path d={odkryte} fill={`url(#${id}c)`} />
      <path d={droga(V)} transform={`translate(${(n[0] * 16).toFixed(1)},${(n[1] * 16 + 14).toFixed(1)})`} fill="#0B1218" fillOpacity="0.42" filter={`url(#${id}f)`} />
      <path d={droga(V)} fill={`url(#${id}s)`} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}
/** Stara scena odkleja się od rogu i odsłania nową. Wywołać zaraz po dodaniu nowej sceny. zac = chwilowe zacięcie w połowie (0..1). */
const odklej = (B: Budowa, t: number, stara: Poza, rog: Rog, o: { kat?: number; dl?: number; zac?: number; g?: number } = {}) => {
  const { kat = 32, dl: DL = 0.62, zac = 0, g = 0.8 } = o
  const { dl, max } = uklad(rog, kat)
  const p = (tt: number) => {
    const u = clamp01((tt - t) / DL)
    const a = 0.1 * k(u, 0, 0.3, OUT)
    const b = 0.22 * k(u, 0.12, 0.42, IO)
    const c = k(u, lerp(0.12, 0.5, zac), 1, Easing.in(Easing.poly(1.9)))
    return max * (a + zac * b + (0.92 - zac * 0.22) * c) + zac * 10 * Math.sin(tt * 70) * k(u, 0.35, 0.42) * (1 - k(u, 0.5, 0.55))
  }
  B.ujecie({ od: t, doo: t + DL, poza: stara, sc: (tt) => droga(utnij(KADR, dl, p(tt), 1)) })
  B.N.push({ od: t, doo: t + DL, el: (tt) => (p(tt) > 4 ? <Zagiecie rog={rog} kat={kat} p={p(tt)} id={`o${t.toFixed(2).replace('.', '')}`} /> : null) })
  B.dz('oderwij', t + DL * 0.45, g)
}
/** Róg kadru odkleja się do P px, trzyma chwilę i wraca: pod spodem widać sam podkład. */
const probuj = (B: Budowa, a: number, b: number, P: number, rog: Rog, kat = 32) => {
  const wr = b - 0.2
  B.N.push({
    od: a,
    doo: b,
    el: (t) => {
      const p = P * (0.8 * k(t, a, a + 0.26, OUT) + 0.2 * k(t, a + 0.2, wr, IO)) * (1 - k(t, wr, b, IN)) + 9 * Math.sin(t * 62) * k(t, a + 0.24, a + 0.32) * (1 - k(t, wr - 0.02, wr + 0.04))
      return p > 4 ? <Zagiecie rog={rog} kat={kat} p={p} podklad id={`p${a.toFixed(2).replace('.', '')}`} /> : null
    },
  })
  B.dz('oderwij', a + 0.12, 0.4)
  B.dz('klik', b, 0.6)
}

// ───────────────────────── film ─────────────────────────

const odklejanie = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)

  // ═════ 1. Etykieta próbuje się odkleić i wraca, kadr razem z nią ═════
  const nie = T(1, 'nie')
  const CZ = nie - 0.2
  const K1 = T(1, 'podkładu') + 0.12 // słowo znika w całości, zanim róg znowu się ruszy
  const s2 = S(2)
  const pr1: [number, number][] = [[0.12, 0.92], [1.12, 1.8], [K1 + 0.06, s2 - 0.1]]
  const k1: Kl[] = [
    { t: 0, az: 47, el: 21, d: 19, cel: [2.4, 12.2, 20], fov: 30 },
    { t: CZ - 0.12, az: 30, el: 17, d: 22, cel: [2.2, 12.2, 20], fov: 30 },
    { t: CZ + 0.22, az: 12, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: K1, az: 7, el: 5, d: 105, cel: [0, 23.2, 0], fov: 28 },
    { t: s2 - 0.1, az: 38, el: 16, d: 23, cel: [2.4, 12.2, 20], fov: 30 },
    { t: s2 + 0.4, az: 46, el: 14, d: 21, cel: [2.4, 12.2, 20], fov: 30 },
  ]
  const s1w = haslo({ tx: 'NIE ODKLEJA', ref: lot(CZ + 0.5, k1, { dryf: 0 }), szer: 0.84 })
  // każda etykieta unosi się, staje i zostaje wciągnięta z podkładem
  const P1 = (t: number) => 0.9 + pr1.reduce((s, [a, b], i) => s + (i ? SKOK - 2.6 : 0) * k(t, a - 0.2, a + 0.12, IO) + 2.6 * k(t, a - 0.05, a + 0.5, OUT) + (i === pr1.length - 1 ? 0 : 0 * b), 0)
  const u1 = (t: number) => pr1.reduce((m, [a, b]) => Math.max(m, 0.95 * k(t, a, a + 0.34, OUT) * (1 - k(t, b - 0.2, b, IN)) + (t > b ? 0.05 * Math.abs(drga(t, b, 7, 9)) : 0)), 0)
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const n1 = Math.floor(P1(t) / SKOK)
    tryb(d, P1(t), (n) => (n === n1 ? u1(t) : 0))
    s1w(d, c, oknoSlowa(t, CZ + 0.23, K1), '#FFFFFF', { dy: -0.9 * (1 - k(t, CZ + 0.23, CZ + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: CZ, krag: { p: KRAW, dl: 0.25 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  pr1.forEach(([a, b], i) => probuj(B, a, b, [330, 400, 520][i], 'pd', [34, 30, 33][i]))
  B.dz('szum', 0.1, 0.35)
  B.dz('uderzenie', CZ + 0.24, 0.95)

  // ═════ 2. Przekrój z boku: podkład w dół, etykieta prosto, kropla kleju ją zatrzymuje ═════
  const s3 = S(3)
  const pod2 = T(2, 'podkład')
  const zaw = T(2, 'zawija')
  const et2 = T(2, 'etykieta')
  const sama = T(2, 'sama')
  const wys = T(2, 'wystarczy')
  const kle = T(2, 'kleju')
  const sta = T(2, 'stanęło')
  const k2: Kl[] = [
    { t: s2 - 0.1, az: 62, el: 12, d: 27, cel: [2.5, 10.6, 19.8], fov: 28 },
    { t: zaw + 0.4, az: 84, el: 6, d: 24, cel: [2.5, 10.2, 20.4], fov: 28 },
    { t: et2 + 0.8, az: 80, el: 8, d: 23.5, cel: [2.5, 10.6, 21], fov: 28 },
    { t: kle, az: 70, el: 13, d: 12, cel: [4.2, 12.1, 19.9], fov: 28 },
    { t: s3 + 0.3, az: 61, el: 15, d: 11.4, cel: [4.2, 12.1, 19.9], fov: 28 },
  ]
  const V2 = SKOK / 1.36
  const P2n = (t: number) => bieg(t, s2 - 0.2, sta + 0.04, V2) + 1.2
  const A2 = Math.floor(P2n(sta + 1) / SKOK) // etykieta, która zostaje na kleju
  const p2 = (d: Drukarka, t: number): Kadr => {
    odlec(d, 1)
    d.czesci.sciana.visible = true
    const p = P2n(t)
    const w = tryb(d, p, (n, a) => (n === A2 ? 0.62 * k(a, 0.3, 1.5) * (1 - k(t, sta - 0.12, sta + 0.16, IN)) + 0.05 * Math.abs(drga(t, sta + 0.16, 6, 6)) : n > A2 ? 0 : k(a, 0, 0.9)), { przekroj: true, leci: (n, a) => (a > ET_L ? 190 * ((a - ET_L) / V2) ** 1.8 : 0) })
    w.prawe.forEach((o) => (o.visible = false))
    const kr = k(t, kle - 0.35, kle + 0.25, OUT)
    w.kropla.visible = kr > 0.02
    w.kropla.scale.set(0.5 * kr, 0.2 * kr, 0.24 * kr)
    w.kropla.position.set(6.6, 12.42, 19.16)
    return lot(t, k2)
  }
  const p2c: Poza = (d, t) => { const c = p2(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  const C2 = sta - 0.02
  B.ujecie({ od: s2 - 0.06, krag: { p: KRAW, dl: 0.4 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: C2, krag: { p: [6.6, 12.42, 19.3], dl: 0.34 }, poza: p2c })
  const PR2 = ET_X + SZER
  B.podpis('podkład', () => { const [z, y] = T_PRZ(5.3); return [PR2, y, z] }, pod2 - 0.06, wys - 0.36, -430, 20)
  B.podpis('etykieta', (t) => { const a = P2n(t) % SKOK; const [z, y] = torEt(1)(Math.min(a, ET_L) * 0.88); return [PR2 - 1.2, y, z] }, et2 - 0.04, wys - 0.36, 150, -190)
  B.napis('klej zatrzymuje etykietę', kle + 0.02, s3 - 0.2)
  B.dz('szum', s2, 0.4)
  B.dz('druk', s2 + 0.1, 0.25, { dl: sta - s2 - 0.2 })
  B.dz('oderwij', sama, 0.35)
  B.dz('klik', sta + 0.02, 0.9)
  B.dz('uderzenie', sta + 0.06, 0.6)

  // ═════ 3. Pokrywa i głowica ═════
  const otw = T(3, 'otwórz')
  const gl3 = T(3, 'podnieś')
  const uwa = T(3, 'uważaj')
  const gor = T(3, 'gorąca')
  const s4 = S(4)
  const c3 = s3 - 0.1
  const k3: Kl[] = [
    { t: c3, az: 46, el: 12, d: 112, cel: [4, 16, 0], fov: 28 },
    { t: otw + 0.7, az: 58, el: 15, d: 92, cel: [3, 17, 2], fov: 28 },
    { t: gl3 + 0.5, az: 54, el: 16, d: 42, cel: [3.5, 15.5, 13], fov: 28 },
    { t: gor, az: 40, el: 11, d: 25, cel: [3, 15.4, 15.5], fov: 28 },
    { t: s4 + 0.5, az: 33, el: 10, d: 24, cel: [3, 15.2, 15.5], fov: 28 },
  ]
  const PAS: V3 = [2.6, 15.0, 17.2]
  const p3 = (d: Drukarka, t: number): Kadr => {
    d.otworz(k(t, otw + 0.02, otw + 0.66, IO))
    otwarta(d, k(t, gl3 + 0.02, gl3 + 0.44, IO) + 0.03 * drga(t, gl3 + 0.44, 8, 9))
    tryb(d, P2n(99), () => 0)
    return lot(t, k3)
  }
  const p3z: Poza = (d, t) => { const c = p3(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  B.ujecie({ od: c3, poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: gor - 0.16, krag: { p: PAS, dl: 0.34 }, poza: p3z })
  odklej(B, c3, p2c, 'pd', { dl: 0.8, zac: 1 })
  B.napis('otwórz pokrywę', otw, gl3 - 0.1)
  B.napis('podnieś głowicę', gl3 + 0.02, uwa - 0.04)
  B.napis('uwaga, może być gorąca', uwa + 0.06, s4 - 0.16)
  B.dz('pokrywa', otw + 0.5, 0.9)
  B.dz('dzwignia', gl3 + 0.08, 0.9)
  B.dz('syk', gor - 0.1, 0.5)

  // ═════ 4. Dźwignia w dół, klapka z wałkiem ═════
  const nac = T(4, 'dół')
  const dzw = T(4, 'dźwignię')
  const otk = T(4, 'otworzy')
  const kla = T(4, 'klapka')
  const s5 = S(5)
  const c4 = s4 - 0.1
  const kl4 = (t: number) => 0.07 * k(t, nac - 0.04, nac + 0.22, IN) + 0.93 * k(t, otk - 0.04, otk + 0.46, Easing.bezier(0.5, 0, 0.8, 0.7)) + 0.02 * drga(t, otk + 0.46, 7, 8)
  const k4: Kl[] = [
    { t: c4, az: 52, el: 16, d: 25, cel: [5.5, 12.6, 20], fov: 28 },
    { t: dzw, az: 40, el: 18, d: 19, cel: [6.4, 12.6, 20.4], fov: 28 },
    { t: kla + 0.2, az: 30, el: 30, d: 27, cel: [3.2, 9.8, 20.8], fov: 28 },
    { t: s5 + 0.5, az: 22, el: 35, d: 26, cel: [3, 9.4, 21], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    tryb(d, P2n(99), () => 0, { klapka: kl4(t) })
    const c = lot(t, k4)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: c4, poza: p4 })
  odklej(B, c4, p3z, 'ld', { dl: 0.72, zac: 0.6 })
  B.podpis('dźwignia w dół', (t) => naKlapce([9.3, 14.6, 21.6], kl4(t)), nac - 0.06, otk - 0.14, -330, -60)
  B.podpis('klapka z wałkiem', (t) => naKlapce([0.5, 10.3, 19.1], kl4(t)), kla, s5 - 0.2, -420, -230)
  B.dz('dzwignia', nac + 0.1, 0.9)
  B.dz('klik', nac + 0.22, 0.7)
  B.dz('pokrywa', otk + 0.42, 0.7)

  // ═════ 5. Podkład wychodzi, patyczek czyści wałek klapki ═════
  const wyj = T(5, 'wyjmij')
  const wyc = T(5, 'wyczyść')
  const pat = T(5, 'patyczkiem')
  const alk = T(5, 'alkoholem')
  const obr = T(5, 'obracaj')
  const s6 = S(6)
  const c5 = s5 - 0.1
  const CZ5: [number, number] = [pat - 0.1, s6 - 0.35]
  const k5: Kl[] = [
    { t: c5, az: -20, el: 26, d: 36, cel: [2.6, 10.5, 20], fov: 28 },
    { t: wyj + 0.5, az: -8, el: 30, d: 34, cel: [2.6, 10, 20.5], fov: 28 },
    { t: pat + 0.1, az: 14, el: 38, d: 17, cel: [1.2, 7.8, 21.8], fov: 28 },
    { t: obr, az: 24, el: 36, d: 16, cel: [4.4, 7.6, 21.9], fov: 28 },
    { t: s6 + 0.4, az: 30, el: 34, d: 18, cel: [7.2, 7.8, 21.8], fov: 28 },
  ]
  const OBR5 = (t: number) => 5.4 * Math.max(0, Math.min(t, CZ5[1]) - CZ5[0]) * k(t, CZ5[0], CZ5[0] + 0.3)
  const p5: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    const w = wlasne(d)
    const ob = OBR5(t)
    d.op.pokazOdklejanie(1, ob)
    // podkład wysuwa się do przodu, potem taśma cofa się na rolkę
    const x = k(t, wyj, wyj + 0.4, IO)
    const cof = k(t, wyj + 0.34, wyc + 0.1, IN)
    d.etykiety({ posuw: 8 * SKOK - 17 * cof, wystaje: SE - 17 * cof, druk: 'druk' })
    const L = 15 * (1 - k(cof, 0, 0.5))
    if (L > 0.1) d.tasmy[0].ustaw(0, L, zlozona((u) => lerp(K_DOL(u), 0.1 - 0.05 * u, x), 16), ET_X, 0, 'spod')
    const xw = lerp(-3.7, 8.7, k(t, ...CZ5, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.plamyW.forEach((m) => (m.visible = m.userData.x > xw + 0.1))
    const c = naKlapce([0, 10.05, 19.55], 1)
    if (t > CZ5[0] - 0.36) patyk(d, [xw + 0.16 * Math.sin(t * 24) * k(t, CZ5[0], CZ5[0] + 0.2), c[1] + 0.7, c[2] + 0.25], 9 * (1 - k(t, CZ5[0] - 0.36, CZ5[0], OUT)) + 9 * k(t, CZ5[1], CZ5[1] + 0.34, IN))
    const ka = lot(t, k5)
    return { kadr: ka, ust: jasno(cien(ka)) }
  }
  B.ujecie({ od: c5, poza: p5 })
  odklej(B, c5, p4, 'pg', { dl: 0.68, zac: 0.35 })
  B.napis('wyjmij podkład', wyj, wyc - 0.06)
  B.napis('alkohol izopropylowy', alk, obr - 0.1)
  B.napis('obracaj ręką', obr - 0.02, s6 - 0.2)
  B.dz('wysun', wyj + 0.16, 0.6)
  B.dz('wysun', wyj + 0.6, 0.5)
  for (const x of [0.05, 0.6, 1.15, 1.7]) B.dz('wysun', CZ5[0] + x, 0.3)

  // ═════ 6. Listwa: lekko ═════
  const zet = T(6, 'zetrzyj')
  const lis = T(6, 'listwy')
  const lek = T(6, 'lekko')
  const moc = T(6, 'mocny')
  const wyg = T(6, 'wygnie')
  const s7 = S(7)
  const c6 = s6 - 0.1
  const CZ6: [number, number] = [zet + 0.12, moc + 0.05]
  const YL = 12.36
  const ZL6 = 18.85
  const k6: Kl[] = [
    { t: c6, az: -34, el: 27, d: 18, cel: [0.6, 12.2, 18.6], fov: 28 },
    { t: lis + 0.2, az: -16, el: 25, d: 13.5, cel: [1.6, 12.1, 18.7], fov: 28 },
    { t: lek + 0.3, az: 6, el: 22, d: 15, cel: [3, 12.1, 18.7], fov: 28 },
    { t: wyg, az: 2, el: 14, d: 22, cel: [2.6, 12, 18.8], fov: 28 },
    { t: s7 + 0.4, az: -3, el: 14, d: 23, cel: [2.6, 12, 18.8], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    const w = wlasne(d)
    d.op.pokazOdklejanie(1)
    d.etykiety({ posuw: 4 * SKOK, wystaje: SE - 17 })
    const x = lerp(-3.7, 8.6, k(t, ...CZ6, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.plamyL.forEach((m) => (m.visible = m.userData.x > x))
    if (t > CZ6[0] - 0.34) patyk(d, [x, YL + 0.22, ZL6 + 0.04 * Math.sin(t * 22)], 9 * (1 - k(t, CZ6[0] - 0.34, CZ6[0], OUT)) + 9 * k(t, CZ6[1], CZ6[1] + 0.34, IN))
    const ka = lot(t, k6)
    return { kadr: ka, ust: jasno(cien(ka)) }
  }
  B.ujecie({ od: c6, poza: p6 })
  odklej(B, c6, p5, 'ld', { dl: 0.66, zac: 0.2 })
  B.podpis('listwa', [5.6, YL, ZL6 + 0.1], lis - 0.04, lek + 0.1, 150, 210)
  B.napis('wycieraj lekko', lek - 0.02, moc - 0.02)
  B.napis('mocny nacisk ją wygnie', moc + 0.02, s7 - 0.2)
  // wygięcie tylko narysowane: czerwona linia przerywana pokazuje, dokąd uciekłaby listwa
  B.N.push({
    od: moc,
    doo: s7 - 0.16,
    el: (t, c) => {
      const u = k(t, moc + 0.06, wyg + 0.1, IO)
      const pt = Array.from({ length: 41 }, (_, i) => { const q = i / 40; return naEkran(c, [lerp(-4, 9.2, q), YL - 1.25 * u * Math.sin(Math.PI * q) ** 1.4, ZL6 + 0.2]) })
      const [sx, sy] = naEkran(c, [2.6, YL - 1.25 * u, ZL6 + 0.2])
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, moc, moc + 0.14) * (1 - k(t, s7 - 0.28, s7 - 0.16)) }}>
          <path d={`M${pt.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} fill="none" stroke={CZERW} strokeWidth={11} strokeDasharray="34 20" strokeLinecap="round" />
          <path d={`M${sx} ${sy - 170}V${sy - 34}M${sx - 34} ${sy - 72}L${sx} ${sy - 34}L${sx + 34} ${sy - 72}`} fill="none" stroke={CZERW} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    },
  })
  for (const x of [0.02, 0.5, 1.0]) B.dz('wysun', CZ6[0] + x, 0.3)
  B.dz('prasa', moc + 0.1, 0.6)

  // ═════ 7a. Pół metra podkładu bez etykiet ═════
  const ode = T(7, 'odklej')
  const pol = T(7, 'pół')
  const prz = T(7, 'przełóż')
  const c7 = s7 - 0.1
  const c7b = prz - 0.14
  const LE = 10 // etykiet na pół metra
  const k7: Kl[] = [
    { t: c7, az: 40, el: 20, d: 96, cel: [3, 9, 32], fov: 28 },
    { t: pol + 0.2, az: 56, el: 23, d: 112, cel: [3, 8, 38], fov: 28 },
    { t: c7b + 0.6, az: 64, el: 24, d: 106, cel: [3, 8, 39], fov: 28 },
  ]
  const ODL = (i: number) => ode + 0.02 + i * 0.115
  const p7: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    const w = wlasne(d)
    d.op.pokazOdklejanie(1)
    d.etykiety({ posuw: SE + 0.15 + 20 * SKOK, wystaje: SE, druk: 'puste' })
    d.tasmy[0].ustaw(0, 54.2, T_BLAT, ET_X, 0, 'spod')
    for (let i = 0; i < LE; i++) {
      // zaczyna od przodu: brzeg unosi się pierwszy, reszta za nim
      const u = (t - ODL(LE - 1 - i)) / 0.46
      if (u >= 1) continue
      const e = w.et[i]
      e.ustaw((i + 1) * SKOK - 0.15, T_BLAT, 0, u > 0 ? (q) => 9 * k(u, 0.3 * q, 0.5 + 0.3 * q, Easing.in(Easing.quad)) : undefined)
      const f = k(u, 0.3, 1, Easing.in(Easing.quad))
      e.g.position.set(-30 * f, 62 * f, 22 * f)
      e.g.visible = true
    }
    const c = lot(t, k7)
    return { kadr: c, ust: jasno({ cienR: 62, cienCel: [0, 8, 26] }) }
  }
  B.ujecie({ od: c7, poza: p7 })
  odklej(B, c7, p6, 'pd', { dl: 0.62, zac: 0.1 })
  B.napis('pół metra bez etykiet', pol - 0.04, c7b - 0.1)
  // miarka wzdłuż podkładu
  B.N.push({
    od: pol - 0.1,
    doo: c7b,
    el: (t, c) => {
      const u = 50 * k(t, pol - 0.06, T(7, 'podkładu') + 0.2, IO)
      const pk = (s: number, x: number) => { const [z, y] = T_BLAT(s); return naEkran(c, [x, y + 0.05, z]) }
      const X0 = ET_X + SZER + 1.4
      const li = Array.from({ length: 61 }, (_, i) => pk((u * i) / 60, X0))
      const ile = Math.floor(u / 10 + 1e-6)
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, fontVariantNumeric: 'tabular-nums', opacity: 1 - k(t, c7b - 0.22, c7b - 0.04, IN) }}>
          <path d={`M${li.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} fill="none" stroke="#13202B" strokeWidth={8} strokeLinecap="round" />
          {Array.from({ length: 6 }, (_, i) => {
            if (i > ile) return null
            const [a, b] = [pk(i * 10, X0 - 0.9), pk(i * 10, X0 + 0.9)]
            const [x, y] = pk(i * 10, X0 + 4.2)
            return (
              <g key={i}>
                <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="#13202B" strokeWidth={8} strokeLinecap="round" />
                {/* 10 wypada na tle drukarki */}
                {i > 1 && <text x={x} y={y + 16} textAnchor="middle" fontSize={i === 5 ? 62 : 40} fontWeight={750} fill="#13202B">{i === 5 ? '50 cm' : i * 10}</text>}
              </g>
            )
          })}
        </svg>
      )
    },
  })
  for (let i = 0; i < LE; i += 2) B.dz('oderwij', ODL(i) + 0.08, 0.3)

  // ═════ 7b. Podkład za klapkę, klapka zamknięta dźwignią ═════
  const za = T(7, 'za')
  const zam = T(7, 'zamknij')
  const dz7 = T(7, 'dźwignią')
  const pra = T(7, 'prawą')
  const s8 = S(8)
  const ZK = dz7 + 0.42
  const kl7 = (t: number) => 1 - 0.86 * k(t, zam - 0.02, ZK - 0.14, IO) - 0.14 * k(t, ZK - 0.12, ZK, IN) + 0.012 * Math.abs(drga(t, ZK, 9, 10))
  const k7b: Kl[] = [
    { t: c7b, az: -30, el: 34, d: 30, cel: [2.6, 9.6, 21], fov: 28 },
    { t: za + 0.3, az: -14, el: 30, d: 26, cel: [2.6, 8.8, 21], fov: 28 },
    { t: zam + 0.2, az: 22, el: 24, d: 29, cel: [3.4, 10, 20.5], fov: 28 },
    { t: pra, az: 40, el: 16, d: 23, cel: [5.6, 12, 20.4], fov: 28 },
    { t: s8 + 0.4, az: 46, el: 14, d: 22, cel: [5.8, 12, 20.4], fov: 28 },
  ]
  const p7b: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, 1)
    d.op.pokazOdklejanie(kl7(t))
    d.etykiety({ posuw: SE + 0.15 + 20 * SKOK, wystaje: SE, druk: 'puste' })
    d.tasmy[0].ustaw(0, 46 * k(t, prz - 0.02, za + 0.55, IO), zaKlapka(kl7(t))[0], ET_X, 46 * k(t, prz - 0.02, za + 0.55, IO), 'spod')
    const c = lot(t, k7b)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: c7b, poza: p7b })
  odklej(B, c7b, p7, 'lg', { dl: 0.58, zac: 0 })
  B.podpis('za klapką', () => { const [z, y] = T_DOL(3.2); return [0.4, y, z + 0.05] }, za - 0.02, zam - 0.1, -420, -150)
  B.podpis('tylko prawą ręką', (t) => naKlapce(DZW, kl7(t)), T(7, 'tylko') + 0.02, s8 - 0.2, -420, -60)
  B.dz('wysun', prz + 0.16, 0.6)
  B.dz('dzwignia', zam + 0.2, 0.5)
  B.dz('dzwignia', ZK, 1)

  // ═════ 8. Etykiety odklejają się same ═════
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const ZI = got - 0.2
  const c8 = s8 - 0.1
  const c9 = s9 - 0.06
  const KG = c9 - 0.04
  const k8: Kl[] = [
    { t: c8, az: 52, el: 13, d: 34, cel: [2.6, 12, 20.5], fov: 28 },
    { t: ZI - 0.12, az: 34, el: 16, d: 25, cel: [2.4, 12, 21], fov: 28 },
    { t: ZI + 0.24, az: 12, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: c9 + 0.5, az: 6, el: 5, d: 104, cel: [0, 23.2, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(ZI + 0.5, k8, { dryf: 0 }), szer: 0.74 })
  const V8 = SKOK / 0.62
  const P8 = (t: number) => 0.6 + bieg(t, c8 + 0.1, c9 + 0.6, V8)
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    tryb(d, P8(t), (_, a) => k(a, 0, 0.8), { leci: (_, a) => (a > ET_L ? 210 * ((a - ET_L) / V8) ** 1.7 : 0) })
    s8w(d, c, oknoSlowa(t, ZI + 0.24, KG), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI + 0.24, ZI + 0.5, OUT)) })
    return c
  }
  const p8z: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } }
  B.ujecie({ od: c8, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZI, krag: { p: KRAW, dl: 0.25 }, poza: p8z })
  odklej(B, c8, p7b, 'pd', { dl: 0.6, zac: 0, g: 1 })
  B.napis('odkleja się sama', T(8, 'sama') - 0.04, ZI - 0.06)
  B.dz('szum', c8 + 0.1, 0.4)
  B.dz('druk', c8 + 0.2, 0.35, { dl: 2.4 })
  for (let i = 1; i * 0.62 < c9 - c8; i++) B.dz('oderwij', c8 + 0.1 + i * 0.62, 0.35)
  B.dz('uderzenie', ZI + 0.25, 0.95)

  // ═════ 9a. Dalej nic: moduł albo czujnik ═════
  const mod = T(9, 'moduł')
  const czu = T(9, 'czujnik')
  const nap = T(9, 'naprawy')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.12
  const pr9: [number, number][] = [[s9 + 0.3, mod - 0.1], [czu - 0.1, czu + 0.6]]
  const k9: Kl[] = [
    { t: c9, az: -24, el: 14, d: 46, cel: [1.6, 13.5, 18], fov: 28 },
    { t: mod + 0.2, az: 4, el: 16, d: 38, cel: [1.6, 12.4, 19], fov: 28 },
    { t: czu + 0.3, az: 30, el: 18, d: 27, cel: [2.6, 11.8, 20.4], fov: 28 },
    { t: zgl + 0.6, az: 41, el: 16, d: 30, cel: [2.6, 12, 20], fov: 28 },
  ]
  const u9 = (t: number) => pr9.reduce((m, [a, b]) => Math.max(m, 0.6 * k(t, a, a + 0.3, OUT) * (1 - k(t, b - 0.2, b, IN))), 0)
  const P9 = (t: number) => 2.2 + pr9.reduce((s, [a], i) => s + (i ? SKOK : 0) * k(t, a - 0.5, a - 0.05, IO) + (i ? 0 : 1.1) * k(t, a - 0.05, a + 0.3, OUT), 0)
  const p9: Poza = (d, t) => {
    const n1 = Math.floor(P9(t) / SKOK)
    tryb(d, P9(t), (n) => (n === n1 ? u9(t) : 0))
    const c = lot(t, k9)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  B.ujecie({ od: c9, poza: p9 })
  odklej(B, c9, p8z, 'ld', { dl: 0.6, zac: 0, g: 1 })
  probuj(B, czu - 0.06, czu + 0.62, 380, 'pd')
  B.podpis('moduł odklejania', naKlapce([0.6, 10.4, 21.5], 0), mod, czu - 0.14, -250, 240)
  B.napis('moduł albo czujnik', czu - 0.02, KON - 0.14)
  B.dz('klik', mod - 0.1, 0.7)
  B.dz('szum', nap, 0.3)

  // ═════ 9b. Zgłoszenie ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: KRAW })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  odklej(B, KON, p9, 'pd', { dl: 0.6, zac: 0, g: 1 })
  return q
}

export const Zt111NieOdklejaEtykiet = utworzFilm('ZT111', odklejanie)
