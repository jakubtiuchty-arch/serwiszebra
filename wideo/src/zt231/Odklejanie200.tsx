import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { DRUK, monitorOkien, otworz, warstwa } from '../zd220/okna'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { CZERW, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { pasek } from './Goraco'
import type { StanLcd } from './lcd200'
import { ET_X, PODKLAD, SKOK, SZER, tor, zaokr, type Drukarka } from './model'
import { BLEDY, GORA200, GOTOWA, KL, PAUZA, RDY, bezObudowy, menu200, poz } from './Zestaw200'
import { ZIEL, ZOLTE, cien, haslo, oknoSlowa, otwarta, panel, scenaKoncowa, utworzFilm, zalane, zamknij, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Etykiety się nie odklejają (ZT220 i ZT230): w trybie odklejania podkład skręca w dół, a etykieta ma wyjść sama; klej ją zatrzymuje.
// Motyw: kadr jest etykietą na podkładzie. Widać pas podkładu wokół obrazu; sceny są kolejnymi etykietami na tej samej taśmie.
// Dopóki jest usterka, róg kadru próbuje się podnieść i wraca, a cała etykieta odjeżdża razem z podkładem (przewin).
// Od otwarcia drukarki kadr daje się zdjąć: najpierw z zacięciem, po każdym czyszczeniu gładziej (odklej), po naprawie jednym ruchem.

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
/** podkład przy otwartej klapce: przed pochyłą ścianką z żeberkami (w ZT230 wystaje dalej niż w ZT220), za wałkiem klapki i na blat */
const K_DOL = katy(zaokr([E0, [19.3, 12.41, 0.12], [19.5, 11.5, 0.6], [20.05, 9.9, 1.2], [20.82, 8.3, 1.2], [21.34, 6.7, 1.2], [21.35, 4.6, 1.5], [22.1, 1.6, 1.5], [24.6, 0.12, 2], [90, 0.12]], 10))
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
const tryb = (d: Drukarka, p: number, odkl: (n: number, a: number) => number, o: { klapka?: number; doo?: number; leci?: (n: number, a: number) => number; przekroj?: boolean } = {}) => {
  const { klapka = 0, doo = 46, leci, przekroj } = o
  const [dol, K] = przekroj ? [T_PRZ, K_PRZ] : zaKlapka(klapka)
  const w = wlasne(d)
  d.op.pokazOdklejanie(klapka, (-p / 0.52) % (Math.PI * 2))
  d.etykiety({ posuw: p + SE + 0.15 + 20 * SKOK, wystaje: SE, druk: 'druk' })
  d.tasmy[0].ustaw(0, doo, dol, ET_X, p, 'spod')
  const n1 = Math.floor(p / SKOK)
  for (let i = 0; i < 10; i++) {
    const n = n1 - i
    const a = p - n * SKOK
    const x = odkl(n, a)
    const f = leci ? leci(n, a) : 0
    const e = w.et[i]
    // gotowa etykieta nie idzie dalej z podkładem: czeka na krawędzi albo odlatuje
    const aa = x > 0.5 ? Math.min(a, ET_L + 0.02) : a
    if (f >= 60 || (aa > doo && x < 0.5)) continue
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

const stan = (d: Drukarka, st: St[], lcd: StanLcd = RDY) => {
  panel(d, st)
  if (d.wersja === 'ZT230') d.lcd(lcd)
}
const OTW = BLEDY.otwarta
/** pokrywa otwarta o pok, głowica podniesiona o gl; diody i ekran zgłaszają otwartą głowicę */
const otwarte = (d: Drukarka, t: number, pok = 1, gl = 1) => {
  d.otworz(pok)
  otwarta(d, gl)
  if (gl > 0.3) stan(d, OTW.st(t), OTW.lcd)
  else stan(d, GOTOWA)
}
const mieszK = (a: Kadr, b: Kadr, x: number): Kadr => ({ ...b, poz: lerp3(a.poz, b.poz, x), cel: lerp3(a.cel, b.cel, x), fov: lerp(a.fov ?? 28, b.fov ?? 28, x), dy: lerp(a.dy ?? 0, b.dy ?? 0, x), gora: undefined })

// ───────────────────────── kadr jako etykieta na podkładzie ─────────────────────────

const W = 1920
const HH = 1080
const MG = 22 // pas podkładu wokół kadru
const RG = 46 // zaokrąglenie rogów etykiety
type Pt = [number, number]
type Rog = 'pd' | 'ld' | 'pg' | 'lg'
/** kadr z zaokrąglonymi rogami, odsunięty od brzegu o m, przesunięty w pionie o dy */
const ETYK = (m = MG, r = RG, dy = 0): Pt[] =>
  ([[m + r, m + r, 180], [W - m - r, m + r, 270], [W - m - r, HH - m - r, 0], [m + r, HH - m - r, 90]] as const).flatMap(([x, y, a]) =>
    Array.from({ length: 10 }, (_, i): Pt => { const b = ((a + i * 10) * Math.PI) / 180; return [x + r * Math.cos(b), y + dy + r * Math.sin(b)] })
  )
const droga = (V: Pt[]) => (V.length > 2 ? `M${V.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z` : 'M0 0Z')
const KADR: Pt[] = [[0, 0], [W, 0], [W, HH], [0, HH]]
/** linia zagięcia: kat = kierunek odrywania od rogu; dl = odległość punktu od rogu wzdłuż tego kierunku */
const uklad = (rog: Rog, kat: number) => {
  const C: Pt = [rog[0] === 'p' ? W - MG : MG, rog[1] === 'd' ? HH - MG : MG]
  const a = (kat * Math.PI) / 180
  const n: Pt = [(rog[0] === 'p' ? -1 : 1) * Math.cos(a), (rog[1] === 'd' ? -1 : 1) * Math.sin(a)]
  const dl = ([x, y]: Pt) => (x - C[0]) * n[0] + (y - C[1]) * n[1]
  return { C, n, dl, max: Math.max(...KADR.map(dl)) }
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
/** podniesiony róg etykiety o zagięciu w odległości p od rogu: biały spód z klejem, cień pod nim i (opcjonalnie) pusty podkład */
const Zagiecie: React.FC<{ rog: Rog; kat: number; p: number; podklad?: boolean; id: string }> = ({ rog, kat, p, podklad, id }) => {
  const { C, n, dl } = uklad(rog, kat)
  const V = utnij(ETYK(), dl, p, -1).map(([x, y]): Pt => { const q = 2 * (p - dl([x, y])); return [x + n[0] * q, y + n[1] * q] })
  if (V.length < 3) return null
  const g = (a: number, b: number) => ({ gradientUnits: 'userSpaceOnUse' as const, x1: C[0] + n[0] * a, y1: C[1] + n[1] * a, x2: C[0] + n[0] * b, y2: C[1] + n[1] * b })
  const odkryte = droga(utnij(ETYK(), dl, p, -1))
  const wal = Math.min(150, p * 0.5) // szerokość zaokrąglonego grzbietu
  return (
    <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <linearGradient id={`${id}c`} {...g(p - Math.min(260, p), p)}>
          <stop offset="0" stopColor="#0B1218" stopOpacity="0" />
          <stop offset="1" stopColor="#0B1218" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={`${id}s`} {...g(p, 2 * p)}>
          <stop offset="0" stopColor="#B4AD9C" />
          <stop offset={(wal * 0.45) / p} stopColor="#FFFFFF" />
          <stop offset={wal / p} stopColor="#F6F4EC" />
          <stop offset="1" stopColor="#E6E1D3" />
        </linearGradient>
        <filter id={`${id}f`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={Math.min(26, 5 + p * 0.05)} />
        </filter>
      </defs>
      {podklad && <path d={odkryte} fill={PODKLAD} stroke="#C9B98B" strokeWidth={3} />}
      <path d={odkryte} fill={`url(#${id}c)`} />
      <path d={droga(V)} transform={`translate(${(n[0] * 16).toFixed(1)},${(n[1] * 16 + 14).toFixed(1)})`} fill="#0B1218" fillOpacity="0.4" filter={`url(#${id}f)`} />
      <path d={droga(V)} fill={`url(#${id}s)`} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}
const RUCH = Easing.bezier(0.45, 0, 0.16, 1)
/** wspólny podkład filmu: pas wokół kadru i przerwy między scenami, które odjeżdżają nieodklejone */
class Tasma {
  private P: [number, number][] = []
  /** od tej chwili pas podkładu schodzi z kadru: ostatnia etykieta jest już zdjęta */
  koniec = Infinity
  constructor(private B: Budowa) {
    const stoi: Poza = () => ({ kadr: { poz: [0, 20, 100], cel: [0, 20, 0], fov: 28 }, ust: jasno() })
    B.N.push({
      od: 0,
      doo: 1e6,
      poza: stoi,
      el: (t) => {
        const f = this.P.find(([a, dl]) => t >= a && t < a + dl)
        const u = f ? RUCH(clamp01((t - f[0]) / f[1])) : 0
        const m = lerp(MG, -60, k(t, this.koniec, this.koniec + 0.5, IO))
        if (m <= -50) return null
        const E = (f ? [ETYK(m, RG, -HH * u), ETYK(m, RG, HH * (1 - u))] : [ETYK(m, RG)]).map(droga).join('')
        return (
          <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={`M-10 -10H${W + 10}V${HH + 10}H-10Z${E}`} fill={PODKLAD} fillRule="evenodd" />
            <path d={E} fill="none" stroke="#C9B98B" strokeWidth={3} />
          </svg>
        )
      },
    })
  }
  /** etykieta trzyma się podkładu: stara scena odjeżdża w górę razem z nim, nowa przyjeżdża z dołu; pod = sceny leżące pod starą */
  przewin(stara: Ujecie, nowa: Ujecie, t: number, pod: Ujecie[] = [], dl = 0.6) {
    const u = (tt: number) => RUCH(clamp01((tt - t) / dl))
    for (const q of pod) q.doo = t
    stara.doo = t + dl
    const we = stara.styl // wjazd tej sceny z poprzedniego przewinięcia
    stara.styl = (tt) => (tt < t ? (we?.(tt) ?? null) : { transform: `translateY(${(-HH * u(tt)).toFixed(2)}px)` })
    nowa.od = t
    nowa.styl = (tt) => (tt >= t + dl ? null : { transform: `translateY(${(HH * (1 - u(tt))).toFixed(2)}px)` })
    this.P.push([t, dl])
    this.B.dz('druk', t, 0.4, { dl })
    this.B.dz('wysun', t + dl * 0.45, 0.5)
  }
}
/** Stara scena odkleja się od rogu i odsłania nową. Wywołać zaraz po dodaniu nowej sceny. zac = zacięcie w połowie (0..1). */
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
/** Róg kadru podnosi się do P px, drży, bo klej trzyma, i wraca na podkład. */
const probuj = (B: Budowa, a: number, b: number, P: number, rog: Rog = 'pd', kat = 32) => {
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
/** strzałka obrotu wokół poziomej osi (łuk w płaszczyźnie x = const), rysuje się od od */
const Obrot: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; s: V3; r: number }> = ({ t, od, doo, kadr, s, r }) => {
  const u = k(t, od, od + 0.42, OUT)
  const kr = -0.5 - 2.6 * Math.max(0, t - od)
  const c0 = naEkran(kadr, s)
  const w = ([a, b]: number[]): Pt => [a - c0[0], b - c0[1]]
  const pion = w(naEkran(kadr, [s[0], s[1] + r, s[2]]))
  const gl = w(naEkran(kadr, [s[0], s[1], s[2] + r]))
  // widziane prawie z boku koło byłoby kreską: trzymamy co najmniej połowę szerokości
  const sz = Math.max(1, (0.55 * Math.hypot(...pion)) / (Math.abs(gl[0]) || 1))
  const p = (f: number): Pt => { const a = kr + 4.7 * (1 - f); return [c0[0] + pion[0] * Math.cos(a) + gl[0] * sz * Math.sin(a), c0[1] + pion[1] * Math.cos(a) + gl[1] * Math.sin(a)] }
  const pt = Array.from({ length: 41 }, (_, i) => p((i / 40) * u))
  const [gx, gy] = pt[40]
  const [hx, hy] = p(Math.max(0, u - 0.09))
  const al = Math.atan2(gy - hy, gx - hx)
  const gr = (x: number) => `${gx - 40 * Math.cos(al + x)} ${gy - 40 * Math.sin(al + x)}`
  return (
    <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.08) * (1 - k(t, doo - 0.14, doo)) }}>
      {[['#FFFFFF', 24], [TUSZ, 12]].map(([c, w]) => (
        <path key={c} d={`M${pt.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}M${gr(0.6)}L${gx} ${gy}L${gr(-0.6)}`} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)
  const Z230 = B.H.w === 'ZT230'
  const tasma = new Tasma(B)
  const ujecie = (u: Ujecie) => { B.ujecie(u); return u }

  // ═════ 1. Kadr próbuje się odkleić i wraca, tak jak etykieta w drukarce ═════
  const nie = T(1, 'nie')
  const ZA = Math.max(nie + 0.02, T(1, 'odkleja') - 0.14)
  const s2 = S(2)
  const c2 = s2 - 0.12
  const pr1: [number, number][] = [[0.14, 0.94], [1.06, ZA - 0.1], [ZA + 0.62, c2 - 0.14]]
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 116, cel: [0, 21.6, 0], fov: 28 },
    { t: ZA, az: -9, el: 5, d: 106, cel: [0, 22, 0], fov: 28 },
    { t: c2 + 0.6, az: 1, el: 5, d: 102, cel: [0, 22, 0], fov: 28 },
  ]
  const w0 = haslo({ tx: B.H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const w1 = haslo({ tx: 'NIE ODKLEJA', ref: lot(ZA + 0.9, k1, { dryf: 0 }), gora: GORA200, szer: 0.79 })
  // każda etykieta unosi się, staje i zostaje wciągnięta z podkładem
  const P1 = (t: number) => 0.9 + pr1.reduce((s, [a], i) => s + (i ? SKOK - 2.6 : 0) * k(t, a - 0.2, a + 0.12, IO) + 2.6 * k(t, a - 0.05, a + 0.5, OUT), 0)
  const u1 = (t: number) => pr1.reduce((m, [a, b]) => Math.max(m, 0.95 * k(t, a, a + 0.34, OUT) * (1 - k(t, b - 0.2, b, IN)) + (t > b ? 0.05 * Math.abs(drga(t, b, 7, 9)) : 0)), 0)
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const n1 = Math.floor(P1(t) / SKOK)
    stan(d, GOTOWA)
    tryb(d, P1(t), (n) => (n === n1 ? u1(t) : 0))
    w0(d, c, 1 - k(t, ZA - 0.14, ZA - 0.02), TUSZ)
    w1(d, c, oknoSlowa(t, ZA + 0.34, c2 - 0.02), TUSZ)
    return c
  }
  const u1a = ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  const u1b = ujecie({ od: ZA, krag: { p: KRAW, dl: 0.34 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  pr1.forEach(([a, b], i) => probuj(B, a, b, [300, 330, 350][i], 'pd', [34, 30, 33][i]))
  B.dz('szum', 0.1, 0.35)
  B.dz('uderzenie', ZA + 0.16, 0.95)

  // ═════ 2. Przekrój z boku: podkład w dół, etykieta prosto, kropla kleju ją zatrzymuje ═════
  const s3 = S(3)
  const pod2 = T(2, 'podkład')
  const zaw = T(2, 'zawija')
  const et2 = T(2, 'etykieta')
  const sama = T(2, 'sama')
  const wys = T(2, 'wystarczy')
  const kle = T(2, 'kleju')
  const sta = T(2, 'stanęło')
  const c3 = s3 - 0.12
  const k2: Kl[] = [
    { t: c2, az: 58, el: 14, d: 33, cel: [2.5, 11.2, 19], fov: 28 },
    { t: zaw + 0.4, az: 82, el: 6, d: 25, cel: [2.5, 10, 20.8], fov: 28 },
    { t: et2 + 0.8, az: 78, el: 8, d: 24, cel: [2.5, 10.4, 21.6], fov: 28 },
    { t: kle, az: 68, el: 13, d: 12.6, cel: [4.2, 11.9, 20.2], fov: 28 },
    { t: c3 + 0.6, az: 60, el: 15, d: 11.6, cel: [4.2, 11.9, 20.2], fov: 28 },
  ]
  const V2 = SKOK / 1.36
  const P2n = (t: number) => bieg(t, s2 - 0.2, sta + 0.04, V2) + 1.2
  const A2 = Math.floor(P2n(sta + 1) / SKOK) // etykieta, która zostaje na kleju
  const p2: Poza = (d, t) => {
    bezObudowy(d)
    stan(d, GOTOWA)
    const w = tryb(d, P2n(t), (n, a) => (n === A2 ? 0.62 * k(a, 0.3, 1.5) * (1 - k(t, sta - 0.12, sta + 0.16, IN)) + 0.05 * Math.abs(drga(t, sta + 0.16, 6, 6)) : n > A2 ? 0 : k(a, 0, 0.9)), { przekroj: true, leci: (_, a) => (a > ET_L ? 190 * ((a - ET_L) / V2) ** 1.8 : 0) })
    w.prawe.forEach((o) => (o.visible = false))
    const kr = k(t, kle - 0.35, kle + 0.25, OUT)
    w.kropla.visible = kr > 0.02
    w.kropla.scale.set(0.5 * kr, 0.2 * kr, 0.24 * kr)
    w.kropla.position.set(6.6, 12.42, 19.16)
    const c = lot(t, k2)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const u2 = ujecie({ od: c2, poza: p2 })
  tasma.przewin(u1b, u2, c2, [u1a])
  const PR2 = ET_X + SZER
  B.podpis('podkład', () => { const [z, y] = T_PRZ(5.3); return [PR2, y, z] }, pod2 - 0.06, sama - 0.24, 270, 60)
  // podpis trzyma się jednej etykiety i gaśnie, zanim ta się odklei
  let odl = et2 + 0.4
  while (odl < wys - 0.3 && P2n(odl) % SKOK < ET_L) odl += 0.02
  B.podpis('etykieta', (t) => { const a = P2n(t) % SKOK; const [z, y] = torEt(1)(Math.min(a, ET_L) * 0.88); return [PR2 - 1.2, y, z] }, et2 - 0.04, odl - 0.02, -150, -190)
  B.napis('klej zatrzymuje etykietę', kle + 0.02, c3 - 0.06)
  // róg kadru podnosi się sam razem z etykietą, a klej ściąga go z powrotem
  probuj(B, sama - 0.06, sta + 0.12, 380, 'pd', 34)
  B.dz('druk', s2 + 0.4, 0.25, { dl: sta - s2 - 0.5 })
  B.dz('klik', sta + 0.02, 0.9)
  B.dz('uderzenie', sta + 0.06, 0.6)

  // ═════ 3. Pokrywa i głowica ═════
  const otw = T(3, 'otwórz')
  const gl3 = T(3, 'podnieś')
  const uwa = T(3, 'uważaj')
  const gor = T(3, 'gorąca')
  const s4 = S(4)
  const c4 = s4 - 0.12
  const P0 = P2n(99) // w drukarce stoi od teraz ta sama etykieta
  const k3: Kl[] = [
    { t: c3, az: 42, el: 11, d: 116, cel: [3, 16.5, 0], fov: 28 },
    { t: otw + 0.7, az: 54, el: 14, d: 94, cel: [3, 17.5, 2], fov: 28 },
    { t: gl3 + 0.5, az: 50, el: 13, d: 44, cel: [3.2, 15.5, 13], fov: 28 },
    { t: gor, az: 38, el: 4, d: 26, cel: [2.8, 15.2, 15.5], fov: 28 },
    { t: c4 + 0.8, az: 32, el: 3, d: 25, cel: [2.8, 15.2, 15.5], fov: 28 },
  ]
  const PAS: V3 = [2.6, 15.0, 17.2]
  const p3 = (d: Drukarka, t: number): Kadr => {
    otwarte(d, t, k(t, otw + 0.02, otw + 0.66, IO), k(t, gl3 + 0.02, gl3 + 0.44, IO) + 0.03 * drga(t, gl3 + 0.44, 8, 9))
    tryb(d, P0, () => 0)
    pasek(d, k(t, uwa, gor))
    return lot(t, k3)
  }
  const p3z: Poza = (d, t) => { const c = p3(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  const u3 = ujecie({ od: c3, poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  tasma.przewin(u2, u3, c3)
  ujecie({ od: gor - 0.16, krag: { p: PAS, dl: 0.34 }, poza: p3z })
  B.napis('otwórz pokrywę', otw, gl3 - 0.1)
  B.napis('podnieś głowicę', gl3 + 0.02, uwa - 0.04)
  B.napis('uwaga, może być gorąca', uwa + 0.06, c4 - 0.04)
  B.dz('pokrywa', otw + 0.5, 0.9)
  B.dz('dzwignia', gl3 + 0.08, 0.9)
  B.dz('syk', gor - 0.1, 0.5)

  // ═════ 4. Dźwignia w dół, klapka z wałkiem ═════
  const nac = T(4, 'dół')
  const dzw = T(4, 'dźwignię')
  const otk = T(4, 'otworzy')
  const kla = T(4, 'klapka')
  const s5 = S(5)
  const c5 = s5 - 0.12
  const kl4 = (t: number) => 0.07 * k(t, nac - 0.04, nac + 0.22, IN) + 0.93 * k(t, otk - 0.04, otk + 0.46, Easing.bezier(0.5, 0, 0.8, 0.7)) + 0.02 * drga(t, otk + 0.46, 7, 8)
  const k4: Kl[] = [
    { t: c4, az: 50, el: 15, d: 28, cel: [5, 12.6, 20], fov: 28 },
    { t: dzw, az: 38, el: 17, d: 20, cel: [6, 12.6, 20.4], fov: 28 },
    { t: kla + 0.2, az: 28, el: 29, d: 29, cel: [3.2, 9.8, 20.8], fov: 28 },
    { t: c5 + 0.7, az: 20, el: 33, d: 28, cel: [3, 9.4, 21], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    otwarte(d, t)
    tryb(d, P0, () => 0, { klapka: kl4(t) })
    const c = lot(t, k4)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c4, poza: p4 })
  odklej(B, c4, p3z, 'ld', { dl: 0.86, zac: 1 })
  B.podpis('dźwignia w dół', (t) => naKlapce([9.3, 14.6, 21.6], kl4(t)), nac - 0.06, otk - 0.14, -330, -60)
  B.podpis('klapka z wałkiem', (t) => naKlapce([0.5, 10.3, 19.1], kl4(t)), kla, c5 - 0.1, -350, -230)
  B.dz('dzwignia', nac + 0.1, 0.9)
  B.dz('klik', nac + 0.22, 0.7)
  B.dz('pokrywa', otk + 0.42, 0.7)

  // ═════ 5. Podkład wychodzi, patyczek czyści wałek klapki, wałek obraca się ręką ═════
  const wyj = T(5, 'wyjmij')
  const wyc = T(5, 'wyczyść')
  const wal = T(5, 'wałek')
  const pat = T(5, 'patyczkiem')
  const alk = T(5, 'alkoholem')
  const obr = T(5, 'obracaj')
  const s6 = S(6)
  const c6 = s6 - 0.12
  const CZ5: [number, number] = [pat - 0.1, s6 - 0.42]
  const k5: Kl[] = [
    { t: c5, az: -20, el: 27, d: 38, cel: [2.6, 10.5, 20], fov: 28 },
    { t: wyj + 0.5, az: -8, el: 30, d: 35, cel: [2.6, 10, 20.5], fov: 28 },
    { t: pat + 0.1, az: 14, el: 38, d: 18, cel: [1.2, 7.8, 21.8], fov: 28 },
    { t: obr, az: 24, el: 35, d: 17.5, cel: [5, 7.6, 21.9], fov: 28 },
    { t: c6 + 0.7, az: 30, el: 33, d: 20, cel: [6.6, 7.8, 21.8], fov: 28 },
  ]
  const OBR5 = (t: number) => 5.4 * Math.max(0, Math.min(t, CZ5[1]) - CZ5[0]) * k(t, CZ5[0], CZ5[0] + 0.3)
  const COF = 17 // o tyle taśma cofa się na rolkę po wyjęciu podkładu z klapki
  const p5: Poza = (d, t) => {
    otwarte(d, t)
    const w = wlasne(d)
    d.op.pokazOdklejanie(1, OBR5(t))
    // podkład wysuwa się do przodu, potem taśma cofa się na rolkę
    const x = k(t, wyj, wyj + 0.4, IO)
    const cof = k(t, wyj + 0.34, wyc + 0.1, IN)
    d.etykiety({ posuw: 8 * SKOK - COF * cof, wystaje: SE - COF * cof, druk: 'druk' })
    const L = 46 * (1 - k(cof, 0, 0.62))
    if (L > 0.1) d.tasmy[0].ustaw(0, L, zlozona((u) => lerp(K_DOL(u), 0.1 - 0.05 * u, x * k(u, 24, 12)), 64), ET_X, 0, 'spod')
    const xw = lerp(-3.7, 8.7, k(t, ...CZ5, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.plamyW.forEach((m) => (m.visible = m.userData.x > xw + 0.1))
    const c = naKlapce([0, 10.05, 19.55], 1)
    if (t > CZ5[0] - 0.36) patyk(d, [xw + 0.16 * Math.sin(t * 24) * k(t, CZ5[0], CZ5[0] + 0.2), c[1] + 0.7, c[2] + 0.25], 9 * (1 - k(t, CZ5[0] - 0.36, CZ5[0], OUT)) + 9 * k(t, CZ5[1], CZ5[1] + 0.34, IN))
    const ka = lot(t, k5)
    return { kadr: ka, ust: jasno(cien(ka)) }
  }
  ujecie({ od: c5, poza: p5 })
  odklej(B, c5, p4, 'pg', { dl: 0.72, zac: 0.55 })
  B.napis('wyjmij podkład', wyj, wal - 0.2)
  B.napis('alkohol izopropylowy', alk, obr - 0.1)
  B.napis('obracaj wałek ręką', obr - 0.02, c6 - 0.06)
  B.N.push({ od: obr, doo: c6 - 0.04, el: (t, c) => { const s = naKlapce([9.62, 10.05, 19.55], 1); return <Obrot t={t} od={obr} doo={c6 - 0.04} kadr={c} s={s} r={1.5} /> } })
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
  const c7 = s7 - 0.12
  const CZ6: [number, number] = [zet + 0.12, moc + 0.05]
  const YL = 12.36
  const ZL6 = 18.85
  const k6: Kl[] = [
    { t: c6, az: -32, el: 27, d: 19, cel: [0.6, 12.2, 18.6], fov: 28 },
    { t: lis + 0.2, az: -16, el: 25, d: 14.2, cel: [1.6, 12.1, 18.7], fov: 28 },
    { t: lek + 0.3, az: 6, el: 22, d: 15.6, cel: [3, 12.1, 18.7], fov: 28 },
    { t: wyg, az: 2, el: 14, d: 23, cel: [2.6, 12, 18.8], fov: 28 },
    { t: c7 + 0.7, az: -3, el: 14, d: 24, cel: [2.6, 12, 18.8], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    otwarte(d, t)
    const w = wlasne(d)
    d.op.pokazOdklejanie(1)
    d.etykiety({ posuw: 8 * SKOK - COF, wystaje: SE - COF, druk: 'druk' })
    const x = lerp(-3.7, 8.6, k(t, ...CZ6, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.plamyL.forEach((m) => (m.visible = m.userData.x > x))
    if (t > CZ6[0] - 0.34) patyk(d, [x, YL + 0.22, ZL6 + 0.04 * Math.sin(t * 22)], 9 * (1 - k(t, CZ6[0] - 0.34, CZ6[0], OUT)) + 9 * k(t, CZ6[1], CZ6[1] + 0.34, IN))
    const ka = lot(t, k6)
    return { kadr: ka, ust: jasno(cien(ka)) }
  }
  ujecie({ od: c6, poza: p6 })
  odklej(B, c6, p5, 'ld', { dl: 0.68, zac: 0.3 })
  B.podpis('listwa', [5.6, YL, ZL6 + 0.1], lis - 0.04, lek + 0.1, 150, 210)
  B.napis('wycieraj lekko', lek - 0.02, moc - 0.02)
  B.napis('mocny nacisk ją wygnie', moc + 0.02, c7 - 0.06)
  // wygięcie tylko narysowane: czerwona linia przerywana pokazuje, dokąd uciekłaby listwa
  B.N.push({
    od: moc,
    doo: c7 - 0.02,
    el: (t, c) => {
      const u = k(t, moc + 0.06, wyg + 0.1, IO)
      const pt = Array.from({ length: 41 }, (_, i) => { const q = i / 40; return naEkran(c, [lerp(-4, 9.2, q), YL - 1.25 * u * Math.sin(Math.PI * q) ** 1.4, ZL6 + 0.2]) })
      const [sx, sy] = naEkran(c, [2.6, YL - 1.25 * u, ZL6 + 0.2])
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, moc, moc + 0.14) * (1 - k(t, c7 - 0.16, c7 - 0.02)) }}>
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
  const c7b = prz - 0.14
  const LE = 10 // etykiet na pół metra
  const k7: Kl[] = [
    { t: c7, az: 40, el: 20, d: 98, cel: [3, 9, 32], fov: 28 },
    { t: pol + 0.2, az: 55, el: 23, d: 116, cel: [3, 8.4, 37], fov: 28 },
    { t: c7b + 0.6, az: 62, el: 24, d: 110, cel: [3, 8.4, 38], fov: 28 },
  ]
  const ODL = (i: number) => ode + 0.02 + i * 0.115
  const p7: Poza = (d, t) => {
    otwarte(d, t)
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
  ujecie({ od: c7, poza: p7 })
  odklej(B, c7, p6, 'pd', { dl: 0.64, zac: 0.12 })
  B.napis('pół metra bez etykiet', pol - 0.04, c7b - 0.04)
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
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, fontVariantNumeric: 'tabular-nums', opacity: 1 - k(t, c7b - 0.16, c7b - 0.01, IN) }}>
          <path d={`M${li.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} fill="none" stroke={TUSZ} strokeWidth={8} strokeLinecap="round" />
          {Array.from({ length: 6 }, (_, i) => {
            if (i > ile) return null
            const [a, b] = [pk(i * 10, X0 - 0.9), pk(i * 10, X0 + 0.9)]
            const [x, y] = pk(i * 10, X0 + 4.2)
            return (
              <g key={i}>
                <path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={TUSZ} strokeWidth={8} strokeLinecap="round" />
                {/* 10 wypada na tle drukarki */}
                {i > 1 && <text x={x} y={y + 16} textAnchor="middle" fontSize={i === 5 ? 62 : 40} fontWeight={750} fill={TUSZ}>{i === 5 ? '50 cm' : i * 10}</text>}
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
  const c8 = s8 - 0.12
  const ZK = dz7 + 0.42
  const kl7 = (t: number) => 1 - 0.86 * k(t, zam - 0.02, ZK - 0.14, IO) - 0.14 * k(t, ZK - 0.12, ZK, IN) + 0.012 * Math.abs(drga(t, ZK, 9, 10))
  const k7b: Kl[] = [
    { t: c7b, az: -28, el: 33, d: 32, cel: [2.6, 9.6, 21], fov: 28 },
    { t: za + 0.3, az: -14, el: 29, d: 28, cel: [2.6, 8.8, 21], fov: 28 },
    { t: zam + 0.2, az: 20, el: 23, d: 31, cel: [3.4, 10, 20.5], fov: 28 },
    { t: pra, az: 38, el: 16, d: 25, cel: [5.2, 12, 20.4], fov: 28 },
    { t: c8 + 0.7, az: 44, el: 14, d: 24, cel: [5.4, 12, 20.4], fov: 28 },
  ]
  /** podkład bez etykiet, zawinięty za klapkę na długość L; klapka otwarta o kl */
  const goly = (d: Drukarka, kl: number, L = 46) => {
    d.op.pokazOdklejanie(kl)
    d.etykiety({ posuw: SE + 0.15 + 20 * SKOK, wystaje: SE, druk: 'puste' })
    d.tasmy[0].ustaw(0, L, zaKlapka(kl)[0], ET_X, L, 'spod')
  }
  const p7b: Poza = (d, t) => {
    otwarte(d, t)
    goly(d, kl7(t), 46 * k(t, prz - 0.02, za + 0.55, IO))
    const c = lot(t, k7b)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c7b, poza: p7b })
  odklej(B, c7b, p7, 'lg', { dl: 0.58 })
  B.podpis('za klapką', () => { const [z, y] = T_DOL(3.2); return [0.4, y, z + 0.05] }, za - 0.02, zam - 0.1, -420, -150)
  B.podpis('tylko prawą ręką', (t) => naKlapce(DZW, kl7(t)), T(7, 'tylko') + 0.02, c8 - 0.1, -420, -60)
  B.dz('wysun', prz + 0.16, 0.6)
  B.dz('dzwignia', zam + 0.2, 0.5)
  B.dz('dzwignia', ZK, 1)

  // ═════ 8. Głowica i pokrywa wracają, potem tryb druku: sterownik (ZT220) albo menu na ekranie (ZT230) ═════
  const s9 = S(9)
  const MOC = s9 + 0.5
  const c9 = MOC - 0.08
  const GLZ = s8 + 0.42 // głowica zamknięta
  const POK = GLZ + 0.44 // pokrywa zamknięta
  const k8p: Kl[] = [
    { t: c8, az: 40, el: 14, d: 62, cel: [3, 15.5, 8], fov: 28 },
    { t: GLZ, az: 30, el: 12, d: 76, cel: [2, 16.5, 6], fov: 28 },
  ]
  const zamykanie = (d: Drukarka, t: number) => {
    d.otworz(1 - k(t, GLZ + 0.02, POK, IO))
    zamknij(d, t, c8 + 0.1, GLZ)
    if (t < GLZ) stan(d, OTW.st(t), OTW.lcd)
    else stan(d, PAUZA)
    goly(d, 0)
  }
  let p8: Poza
  if (Z230) {
    const dalej = (c: Kadr): Kadr => ({ ...c, poz: lerp3(c.cel, c.poz, 1.12) })
    const MA = T(8, 'tryb') + 0.02
    const [men, ust] = [T(8, 'druku') + 0.1, T(8, 'ustawieniach') - 0.06]
    const pr = ust + 0.28
    const KR = 0.15
    const plus = T(8, 'ma') + 0.1
    // kamera dojeżdża do panelu dokładnie tam, gdzie zaczyna się menu
    const u8 = ujecie({ od: c8, poza: p7b })
    const m = menu200(B, {
      a: MA, b: c9 - 0.02, st: PAUZA,
      kroki: [
        { t: men, kl: KL.lewy, lcd: { menu: 0 } },
        { t: ust, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
        ...[poz('PRINT SPEED', '6.0'), poz('MEDIA TYPE', 'GAP/NOTCH'), poz('PRINT METHOD', 'DIRECT THERMAL'), poz('TEAR OFF', '0'), poz('PRINT WIDTH', '832'), poz('PRINT MODE', 'TEAR OFF')].map((lcd, i) => ({ t: pr + i * KR, kl: KL.wPrawo, lcd })),
        { t: plus, kl: KL.wGore, lcd: poz('PRINT MODE', 'CUTTER') },
        { t: plus + 0.26, kl: KL.wGore, lcd: poz('PRINT MODE', 'PEEL') },
      ],
    })
    u8.poza = (d, t) => {
      zamykanie(d, t)
      const c = mieszK(lot(t, k8p), dalej(m.kadr(Math.max(t, MA))), k(t, GLZ + 0.1, MA, IO))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    const u = B.U[B.U.length - 1]
    const pm = u.poza
    // trochę dalej niż w menu200: pas podkładu wokół kadru zasłaniałby podpisy diod u góry panelu
    p8 = u.poza = (d, t) => { const r = pm(d, t); goly(d, 0); return { ...r, kadr: dalej(r.kadr) } }
    for (const q of [...B.N, ...B.R]) if (q.poza === pm) q.poza = p8
    const POD = { x: 496, y: 128 }
    B.napis('tryb druku', pr + 5 * KR, plus + 0.14, POD)
    B.napis('odklejanie', plus + 0.3, c9 - 0.6, POD)
  } else {
    const ste = T(8, 'sterowniku')
    const kom = T(8, 'komputerze')
    const M = monitorOkien([-46, 0, -4], 0.3)
    const OPER = [18, 385, 523, 491] as const // pozycja „Operation Mode” na liście z lewej
    const OKN = ste + 0.16
    const KLI = kom + 0.44
    const k8: Kl[] = [
      ...k8p,
      { t: POK - 0.04, az: 20, el: 9, d: 92, cel: [-8, 18, 2], fov: 28 },
      M.kam(ste + 0.3, 920, 80),
      M.kam(KLI, 720, 46, { az: 4 }),
      M.kam(c9 + 0.5, 700, 42, { az: 7 }),
    ]
    p8 = (d, t) => {
      zamykanie(d, t)
      d.op.pokazMonitor([-46, 0, -4], 0.3, { warstwy: t < OKN ? [] : [warstwa('druk-zt220', DRUK, otworz(t, OKN))] })
      const c = lot(t, k8, { dryf: 0.6 })
      return { kadr: c, ust: jasno({ ...cien(c), ...(t > POK ? { cienCel: [lerp(0, -40, k(t, POK, ste)), 11, 0] as V3, cienR: 44 } : {}) }) }
    }
    ujecie({ od: c8, poza: p8 })
    const CEL = M.srodek(DRUK, OPER)
    B.N.push({ od: OKN + 0.3, doo: c9, el: (t, c) => <Kursor t={t} od={OKN + 0.3} doo={c9 - 0.02} kadr={c} p={lerp3([CEL[0] + 9, CEL[1] - 9, CEL[2]], [CEL[0] + 3.2, CEL[1] - 0.2, CEL[2]], k(t, OKN + 0.34, KLI - 0.06, IO))} /> })
    B.N.push({ od: KLI + 0.04, doo: c9, el: (t, c) => <Obwod t={t} od={KLI + 0.04} doo={c9 - 0.02} kadr={c} P={M.rogi(DRUK, OPER)} kol={ZOLTE} ods={5} /> })
    B.napis('sterownik na komputerze', ste + 0.02, T(8, 'ma') - 0.14, { y: 54 })
    B.napis('tryb druku: odklejanie', T(8, 'ma') + 0.02, c9 - 0.02, { y: 54 })
    B.dz('wysun', POK + 0.3, 0.5)
    B.dz('wysun', OKN + 0.08, 0.6)
    B.dz('dotyk', KLI, 0.8)
  }
  odklej(B, c8, p7b, 'ld', { dl: 0.54 })
  B.dz('dzwignia', GLZ, 0.9)
  B.dz('pokrywa', POK, 0.9)

  // ═════ 9. Kadr schodzi jednym ruchem i odsłania zieleń; etykiety odklejają się same ═════
  const got = T(9, 'gotowe')
  const s10 = S(10)
  const c10 = s10 + 0.06
  const k9: Kl[] = [
    { t: c9, az: 50, el: 11, d: 74, cel: [1.4, 15, 9], fov: 28 },
    { t: c9 + 0.72, az: 43, el: 13, d: 31, cel: [2.6, 11.8, 21], fov: 28 },
    { t: got - 0.62, az: 32, el: 14, d: 27, cel: [2.4, 11.8, 21.4], fov: 28 },
    { t: got - 0.04, az: 13, el: 6, d: 107, cel: [0, 21.8, 0], fov: 28 },
    { t: c10 + 0.6, az: 7, el: 5, d: 103, cel: [0, 21.8, 0], fov: 28 },
  ]
  const w9 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k9, { dryf: 0 }), gora: GORA200, szer: 0.76 })
  const V9 = SKOK / 0.66
  const P9 = (t: number) => 0.3 + bieg(t, c9 + 0.02, c10 + 0.6, V9)
  const p9: Poza = (d, t) => {
    const c = lot(t, k9)
    stan(d, GOTOWA)
    tryb(d, P9(t), (_, a) => k(a, 0, 0.8), { leci: (_, a) => (a > ET_L ? 210 * ((a - ET_L) / V9) ** 1.7 : 0) })
    w9(d, c, oknoSlowa(t, got - 0.02, c10), '#FFFFFF')
    return { kadr: c, ust: zalane(ZIEL, cien(c)) }
  }
  ujecie({ od: c9, poza: p9 })
  odklej(B, c9, p8, 'pd', { dl: 0.52, g: 1 })
  B.napis('odkleja się sama', T(9, 'sama') + 0.1, got - 0.62)
  B.dz('uderzenie', MOC + 0.1, 1)
  B.dz('lampka', MOC, 0.6)
  B.dz('druk', c9 + 0.3, 0.35, { dl: c10 - c9 - 0.3 })
  for (let i = 1; i * 0.66 < c10 - c9; i++) B.dz('oderwij', c9 + 0.1 + i * 0.66, 0.35)
  B.dz('uderzenie', got, 0.8)

  // ═════ 10a. Dalej nic: moduł odklejania albo jego czujnik ═════
  const mod = T(10, 'moduł')
  const czu = T(10, 'czujnik')
  const nap = T(10, 'naprawy')
  const zgl = T(10, 'zgłoś')
  const KON = zgl - 0.12
  const pr10: [number, number][] = [[c10 + 0.62, mod - 0.08], [czu - 0.1, czu + 0.62]]
  const k10: Kl[] = [
    { t: c10, az: -24, el: 13, d: 50, cel: [1.6, 13.5, 18], fov: 28 },
    { t: mod + 0.2, az: 4, el: 15, d: 41, cel: [1.6, 12.4, 19], fov: 28 },
    { t: czu + 0.3, az: 28, el: 17, d: 30, cel: [2.6, 11.8, 20.4], fov: 28 },
    { t: zgl + 0.6, az: 39, el: 15, d: 32, cel: [2.6, 12, 20], fov: 28 },
  ]
  const u10 = (t: number) => pr10.reduce((m, [a, b]) => Math.max(m, 0.6 * k(t, a, a + 0.3, OUT) * (1 - k(t, b - 0.2, b, IN))), 0)
  const P10 = (t: number) => 2.2 + pr10.reduce((s, [a], i) => s + (i ? SKOK : 0) * k(t, a - 0.5, a - 0.05, IO) + (i ? 0 : 1.1) * k(t, a - 0.05, a + 0.3, OUT), 0)
  const p10: Poza = (d, t) => {
    const n1 = Math.floor(P10(t) / SKOK)
    stan(d, GOTOWA)
    tryb(d, P10(t), (n) => (n === n1 ? u10(t) : 0))
    const c = lot(t, k10)
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  }
  ujecie({ od: c10, poza: p10 })
  odklej(B, c10, p9, 'ld', { dl: 0.56, g: 1 })
  pr10.forEach(([a, b], i) => probuj(B, a, b, i ? 320 : 300, 'pd'))
  B.podpis('moduł odklejania', naKlapce([0.6, 10.4, 21.5], 0), mod, czu - 0.14, -250, 240)
  B.napis('moduł albo jego czujnik', czu - 0.02, KON - 0.06)
  B.dz('szum', nap, 0.3)

  // ═════ 10b. Zgłoszenie: ostatnia etykieta schodzi, pas podkładu znika z kadru ═════
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: KRAW, reszta: (d) => d.op.pokazOdklejanie(0) })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  odklej(B, KON, p10, 'pd', { dl: 0.6, g: 1 })
  tasma.koniec = KON + 0.06
  return q
}

export const Zt220NieOdklejaEtykiet = utworzFilm('ZT220', film, ['druk-zt220'])
export const Zt230NieOdklejaEtykiet = utworzFilm('ZT230', film)
