import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { PODKLAD } from '../zt231/model'
import { ROLKA_R, torPrzez, type Tor } from './etykiety'
import type { DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, otworz, warstwa } from './okna'
import { toryOpcji } from './opcje'
import type { P2 } from './skorupa'
import { ZIEL, ZOLTE, bry, haslo, kl, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, utworzFilm, wcis, zalane, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Etykiety się nie odklejają (ZD620d, ZD620t, ZD621d, ZD621t z odklejakiem, „Label Dispenser”).
// Motyw: kadr jest etykietą na podkładzie. Widać pas podkładu wokół obrazu; sceny są kolejnymi etykietami na tej samej taśmie.
// Dopóki jest usterka, róg kadru próbuje się podnieść i wraca, a cała etykieta odjeżdża razem z podkładem (przewin).
// Od założenia podkładu za drzwiczki kadr daje się zdjąć: najpierw z zacięciem, potem gładko (odklej), a po naprawie podkład znika z obrazu.
// Kroki według instrukcji Zebry („Using the Label Dispenser Option”, „Cleaning the Label Dispenser Option”).

type Poza = Ujecie['poza']
const SKOK = 5.4
/** kąt obrotu drzwiczek (jak w opcje.ts) */
const KAT = { d: 73.3, t: 59.7 }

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
    const stoi: Poza = () => ({ kadr: { poz: [0, 20, 100], cel: [0, 20, 0], fov: 28 }, ust: swiatlo({ poz: [0, 20, 100], cel: [0, 20, 0], fov: 28 }) })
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
// ───────────────────────── drogi taśmy ─────────────────────────

const KROK = 0.05
/** kąt drogi (w płaszczyźnie z, y) w odległości s od krawędzi odklejania */
const katyToru = (T: Tor) => (s: number) => {
  const [a, b] = [T.p(Math.max(0, s - 0.04)), T.p(Math.max(0, s - 0.04) + 0.08)]
  return Math.atan2(b[1] - a[1], b[0] - a[0])
}
/** do krawędzi droga T, dalej kształt złożony z kątów */
const zKatow = (T: Tor, kat: (s: number) => number, L: number): Tor => {
  const P: P2[] = [T.p(0)]
  for (let i = 0; i * KROK < L; i++) {
    const a = kat((i + 0.5) * KROK)
    P.push([P[i][0] + Math.cos(a) * KROK, P[i][1] + Math.sin(a) * KROK])
  }
  return {
    ...T,
    p: (s) => {
      if (s <= 0) return T.p(s)
      const i = Math.min(P.length - 2, Math.floor(s / KROK))
      const g = s / KROK - i
      return [P[i][0] + (P[i + 1][0] - P[i][0]) * g, P[i][1] + (P[i + 1][1] - P[i][1]) * g]
    },
  }
}
const miedzy = (A: Tor, B: Tor, x: number): Tor => (x <= 0 ? A : x >= 1 ? B : { ...A, p: (s) => { const [a, b] = [A.p(s), B.p(s)]; return [lerp(a[0], b[0], x), lerp(a[1], b[1], x)] } })
/** dalszy ciąg drogi podniesiony o ile(s) cm prostopadle do niej */
const uniesiona = (T: Tor, ile: (s: number) => number): Tor => ({
  ...T,
  p: (s) => {
    const [z, y] = T.p(s)
    const a = katyToru(T)(s)
    const h = ile(s)
    return [z - Math.sin(a) * h, y + Math.cos(a) * h]
  },
})
const gl = (x: number) => x * x * (3 - 2 * x)

const drogi = (H: Sprzet) => {
  const b = bry(H.typ)
  const O = toryOpcji(H.w)
  const R = ROLKA_R[H.typ]
  const mm = (P: P2[]): P2[] => P.map(([zr, y]) => [b.Z(zr), y / 10])
  const naBlat = (P: P2[]): P2[] => [...P, [P[P.length - 1][0] + 40, 0.08]]
  const poczatek = O.etykieta.slice(0, 4)
  /** taśma z etykietami nad drzwiczkami, zwisa na blat */
  const wisi = torPrzez(b, H.typ, R, [...poczatek, ...mm(H.t ? [[2, 56.8], [-8, 52], [-17, 42], [-23, 28], [-30, 12], [-42, 1.4], [-460, 0.8]] : [[-12, 67.6], [-23, 63], [-33, 53], [-40, 38], [-46, 20], [-55, 6], [-70, 1.2], [-460, 0.8]])])
  const et = torPrzez(b, H.typ, R, O.etykieta)
  const zam = torPrzez(b, H.typ, R, naBlat(O.podklad))
  const otw = torPrzez(b, H.typ, R, naBlat(O.podkladOtw))
  // taśma uniesiona nad wierzch drukarki: najpierw przed czoło, potem w górę i do tyłu
  const wy = H.t ? 1.9 : 0.8
  const kG = (s: number) => (s < wy ? -0.25 : s < wy + 2 ? lerp(-0.25, 1.52, gl((s - wy) / 2)) : lerp(1.52, H.t ? 1.6 : 1.9, clamp01((s - wy - 2) / 7)))
  const kW = katyToru(wisi)
  /** 0 = zwisa, 1 = uniesiona */
  const unies = (x: number) => (x <= 0 ? wisi : zKatow(wisi, (s) => lerp(kW(s), kG(s), x), 14))

  // ── pętla luzu nad drzwiczkami: od krawędzi do punktu G w szparze; dl = długość pętli
  const g0 = H.t ? 1.6 : 1.9
  const [E, G] = [otw.p(0), otw.p(g0)]
  const kO = katyToru(otw)
  const kon = kO(g0 + 0.1)
  const cel: P2 = [G[0] - E[0], G[1] - E[1]]
  const cie = Math.hypot(...cel)
  const kat = (u: number, a: number, c: number) => (u < 0.3 ? lerp(-0.3, a, gl(u / 0.3)) : u < 0.78 ? lerp(a, c, (u - 0.3) / 0.48) : lerp(c, kon, gl((u - 0.78) / 0.22)))
  const koniec = (L: number, a: number, c: number): P2 => {
    let [z, y] = [0, 0]
    for (let i = 0; i < 60; i++) { const q = kat((i + 0.5) / 60, a, c); z += (Math.cos(q) * L) / 60; y += (Math.sin(q) * L) / 60 }
    return [z - cel[0], y - cel[1]]
  }
  // kąty pętli dla kolejnych długości (każda startuje z rozwiązania poprzedniej)
  const TAB: [number, number, number][] = []
  {
    let [a, c] = [2.1, -2.5]
    for (let L = 13; L > cie + 0.02; L -= 0.1) {
      for (let n = 0; n < 40; n++) {
        const f = koniec(L, a, c)
        if (Math.hypot(...f) < 1e-3) break
        const h = 1e-3
        const [fa, fc] = [koniec(L, a + h, c), koniec(L, a, c + h)]
        const [m, q, r, s] = [(fa[0] - f[0]) / h, (fc[0] - f[0]) / h, (fa[1] - f[1]) / h, (fc[1] - f[1]) / h]
        const w = m * s - q * r || 1e-6
        const kr = (x: number) => Math.max(-0.3, Math.min(0.3, x))
        a -= kr((s * f[0] - q * f[1]) / w)
        c -= kr((m * f[1] - r * f[0]) / w)
      }
      TAB.push([L, a, c])
    }
  }
  /** taśma wkładana w szparę: L = całkowita długość za krawędzią, petla = ile z niej jest jeszcze nad drzwiczkami */
  const wkladana = (petla: number, L: number): Tor => {
    const l = Math.max(cie + 0.03, Math.min(12.9, petla))
    const f = Math.max(0, Math.min(TAB.length - 1.001, (13 - l) / 0.1))
    const i = Math.floor(f)
    const [p, q] = [TAB[i], TAB[Math.min(i + 1, TAB.length - 1)]]
    const [a, c] = [lerp(p[1], q[1], f - i), lerp(p[2], q[2], f - i)]
    return miedzy(zKatow(otw, (s) => (s < l ? kat(s / l, a, c) : kO(g0 + s - l)), L + 0.2), otw, 1 - k(l, cie + 0.04, cie + 0.5))
  }
  return { wisi, et, zam, otw, unies, wkladana, luz: cie }
}

// ───────────────────────── własne części ─────────────────────────

type Wlasne = { krawedz: THREE.Mesh[]; walek: THREE.Mesh[]; okno: THREE.Mesh; naDrzwiach: THREE.Group; prawe: THREE.Object3D[] }
const WL = new WeakMap<DrukarkaFilm, Wlasne>()
const wlasne = (d: DrukarkaFilm, H: Sprzet): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const klej = new THREE.MeshPhysicalMaterial({ color: '#B08F4E', roughness: 0.25, clearcoat: 0.8 })
  const kula = new THREE.SphereGeometry(1, 18, 12)
  let z = 11
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  los()
  const plama = (r: THREE.Object3D) => { const m = new THREE.Mesh(kula, klej); m.receiveShadow = true; m.visible = false; r.add(m); return m }
  const { krawedz: KR, osDrzwi: OS, walekOtw: WA, czujnikOtw: CZ } = H.MO
  const krawedz = Array.from({ length: 15 }, (_, i) => {
    const m = plama(d.g)
    m.userData.x = -5.2 + (i / 14) * 10.6
    m.scale.set(0.16 + 0.2 * los(), 0.05, 0.07 + 0.06 * los())
    m.position.set(m.userData.x, KR[1] + 0.02, KR[2] - 0.04 + 0.08 * los())
    return m
  })
  // osad na wałku i na okienku jeździ razem z drzwiczkami: współrzędne z położenia otwartego, względem osi obrotu
  const naDrzwiach = new THREE.Group()
  naDrzwiach.position.set(...OS)
  d.g.add(naDrzwiach)
  const walek = Array.from({ length: 20 }, (_, i) => {
    const m = plama(naDrzwiach)
    m.userData.x = -3.9 + (i / 19) * 8.3
    const a = 0.1 + 1.0 * los()
    m.scale.set(0.14 + 0.2 * los(), 0.045, 0.09 + 0.09 * los())
    m.position.set(m.userData.x, WA[1] - OS[1] + 0.47 * Math.cos(a), WA[2] - OS[2] + 0.47 * Math.sin(a))
    m.rotation.x = a
    return m
  })
  const okno = plama(naDrzwiach)
  okno.scale.set(0.27, 0.04, 0.25)
  okno.position.set(CZ[0], CZ[1] - OS[1], CZ[2] - OS[2])
  // prawy policzek modułu i prawy bok drzwiczek: w przekroju z boku zasłaniałyby drogę podkładu
  d.op.odklejak({})
  d.g.updateMatrixWorld(true)
  const prawe: THREE.Object3D[] = []
  d.op.gOdklejak.traverse((o) => { if ((o as THREE.Mesh).isMesh && new THREE.Box3().setFromObject(o).min.x > d.g.position.x + 5.7) prawe.push(o) })
  d.op.odklejak(null)
  const w: Wlasne = { krawedz, walek, okno, naDrzwiach, prawe }
  d.poZeruj.push(() => {
    for (const m of [...krawedz, ...walek, okno]) m.visible = false
    prawe.forEach((o) => (o.visible = true))
  })
  WL.set(d, w)
  return w
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, MO } = H
  const D = drogi(H)
  const tasma = new Tasma(B)
  const ujecie = (u: Ujecie) => { B.ujecie(u); return u }
  const KR = MO.krawedz
  /** kamera na odklejak; cel podany względem krawędzi odklejania */
  const od = (t: number, az: number, el: number, dm: number, c: V3 = [0, -1.4, 0]): Kl => kl(t, K.obcinak, { az, el, dm, cel: [c[0], KR[1] + c[1], KR[2] + c[2]] })
  const nadDrzwiami = (s: number, x: number, h = 0.03): V3 => { const [z, y] = D.wisi.p(s); return [x, y + h, z] }

  /** taśma z etykietami, które trzymają się podkładu; x = ile cm za krawędzią, u = jak bardzo podniósł się przód ostatniej etykiety */
  const przyklejone = (d: DrukarkaFilm, x: number, posuw: number, u = 0) => {
    d.op.odklejak({})
    d.barwiaca({ posuw })
    if (u < 0.004) return void d.etykiety({ T: D.wisi, posuw, wystaje: x })
    const a = x - SKOK
    d.etykiety({ T: D.wisi, posuw, wystaje: a })
    d.odciete(0, a, x, { T: D.wisi, druk: 'podklad', posuw })
    d.odciete(1, a, x, { T: uniesiona(D.wisi, (s) => 0.02 + 1.5 * u * clamp01((s - a) / SKOK) ** 2.2), druk: 'odklejona', posuw })
  }
  /** odlot zabranej etykiety: f = 0..1 */
  const odlot = (f: number): { p: V3; rx: number } => ({ p: [3.2 * f, 7 * f, 34 * f], rx: -0.5 * f })
  /**
   * Odklejak pracuje: p = ile cm taśmy przeszło (etykieta n zaczyna wychodzić przy p = n × SKOK), L = ile podkładu za krawędzią,
   * zdj(n) = 0..1, jak daleko odleciała etykieta n; stare = ile cm z końca podkładu ma jeszcze etykiety (z zakładania).
   */
  const odkleja = (d: DrukarkaFilm, p: number, L: number, o: { zdj?: (n: number) => number; T?: Tor; stare?: number; ile?: number } = {}) => {
    const { zdj = () => 0, T: Tp = D.zam, stare = 0, ile = 3 } = o
    d.barwiaca({ posuw: p })
    d.etykiety({ T: Tp, posuw: p, wystaje: 0 })
    d.odciete(0, 0, L - stare, { T: Tp, druk: 'podklad', posuw: p })
    if (stare > 0) d.odciete(3, L - stare, L, { T: Tp, druk: 'druk', posuw: p })
    const n1 = Math.floor(p / SKOK - 1e-4)
    for (let j = 0; j < ile; j++) {
      const n = n1 - j
      const f = zdj(n)
      if (n < 0 || f >= 1) continue
      const a = Math.min(p - n * SKOK, SKOK)
      if (a < 0.2) continue
      d.odciete(1 + ((((n % ile) + ile) % ile)), 0, a, { T: D.et, druk: 'odklejona', posuw: n * SKOK + a, ...(f > 0 ? odlot(f) : {}) })
    }
  }

  // ═════ 1. Etykiety wychodzą razem z podkładem; róg kadru próbuje się podnieść i wraca. Żółte zalanie z krawędzi odklejania ═════
  const nie = T(1, 'nie')
  const ZA = nie - 0.08
  const s2 = S(2)
  const c2 = s2 - 0.1
  const nz = nazwaNaStart(B, ZA)
  const pr1: [number, number][] = [[0.16, 0.92], [1.3, ZA - 0.12], [ZA + 0.7, c2 - 0.12]]
  const u1 = (t: number) => pr1.reduce((m, [a, b]) => Math.max(m, 0.95 * k(t, a, a + 0.34, OUT) * (1 - k(t, b - 0.2, b, IN)) + (t > b ? 0.05 * Math.abs(drga(t, b, 7, 9)) : 0)), 0)
  const X1 = (t: number) => SKOK * (1 + k(t, pr1[0][1] - 0.02, pr1[1][0] + 0.12, IO) + k(t, pr1[1][1] - 0.02, pr1[2][0] + 0.1, IO))
  const k1: Kl[] = [
    ...nz.kad,
    od(nz.N + 0.55, -30, 24, 0.86, [0, -1.6, 2.4]),
    od(ZA + 0.04, -20, 22, 0.8, [0, -1.8, 3]),
    kl(ZA + 0.52, K.przod, { el: 9, dm: 1.43, cel: [0, H.YG * 0.69, 0] }),
    kl(c2 + 0.6, K.przod, { az: -6, el: 9, dm: 1.37, cel: [0, H.YG * 0.69, 0] }),
  ]
  const h1 = haslo({ tx: 'NIE ODKLEJA', ref: lot(c2, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    przyklejone(d, X1(t), X1(t), u1(t))
    stan(d, H, 'gotowa', t)
    nz.rys(d, c, t)
    h1(d, c, oknoSlowa(t, ZA + 0.42, c2 + 0.7), '#13202B', { dy: -0.9 * (1 - k(t, ZA + 0.42, ZA + 0.66, OUT)) })
    return c
  }
  const u1a = ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  const u1b = ujecie({ od: ZA, krag: { p: KR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  pr1.forEach(([a, b], i) => probuj(B, a, b, [300, 330, 350][i], 'pd', [34, 30, 33][i]))
  B.dz('druk', pr1[0][1], 0.4, { dl: 0.45 })
  B.dz('druk', pr1[1][1], 0.35, { dl: 0.5 })
  B.dz('uderzenie', ZA + 0.42, 1)

  // ═════ 2. Moduł z przodu drukarki; potem przekrój: podkład w dół, etykieta prosto ═════
  const odk = T(2, 'odklejak')
  const pod2 = T(2, 'podkład')
  const et2 = T(2, 'etykieta')
  const s3 = S(3)
  const c3 = s3 - 0.1
  const C2B = pod2 - 0.22
  const k2: Kl[] = [
    kl(c2, K.calosc, { az: -40, el: 18, dm: 1.0 }),
    od(odk + 0.2, -34, 16, 1.12, [0, -1.6, 0.6]),
    od(C2B + 0.5, -26, 15, 0.98, [0, -1.6, 0.8]),
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    d.op.odklejak({})
    odkleja(d, bieg(t, c2 - 0.2, C2B - 0.2, 4) * 0 + SKOK * (1 + 0.94 * k(t, odk + 0.1, odk + 1.3, IO)), 16, { zdj: (n) => (n < 1 ? k(t, c2 + 0.35, c2 + 0.95, IN) : 0) })
    stan(d, H, 'gotowa', t)
    return { kadr: c, ust: swiatlo(c) }
  }
  const u2 = ujecie({ od: c2, poza: p2 })
  tasma.przewin(u1b, u2, c2, [u1a])
  B.podpis('odklejak', [4.6, MO.drzwi[1], MO.drzwi[2]], odk - 0.04, C2B - 0.02, 330, -200)
  B.napis('moduł z przodu drukarki', T(2, 'moduł') - 0.04, C2B - 0.04)
  const V2 = 5
  const P2n = (t: number) => 0.8 * SKOK + V2 * Math.max(0, t - C2B)
  const k2b: Kl[] = [
    od(C2B, 62, 12, 0.72, [1.5, -2.2, 0.4]),
    od(et2, 72, 8, 0.6, [1.5, -1.9, 0.8]),
    od(c3 + 0.6, 66, 12, 0.6, [1.5, -1.7, 1.4]),
  ]
  const zd2 = (n: number, t: number) => k(P2n(t) - n * SKOK, SKOK, SKOK + 2.6, IN)
  const p2b: Poza = (d, t) => {
    const c = lot(t, k2b)
    const w = wlasne(d, H)
    d.op.odklejak({})
    w.prawe.forEach((o) => (o.visible = false))
    odkleja(d, P2n(t), 20, { zdj: (n) => zd2(n, t) })
    stan(d, H, 'gotowa', t)
    return { kadr: c, ust: swiatlo(c, { klucz: [44, 46, 40] }) }
  }
  const u2b = ujecie({ od: C2B, krag: { p: KR, dl: 0.36 }, poza: p2b })
  const naTorze = (Q: Tor, s: number, x: number): V3 => { const [z, y] = Q.p(s); return [x, y, z] }
  B.podpis('podkład w dół', naTorze(D.zam, H.t ? 5.6 : 5.4, 5.0), pod2 + 0.02, et2 + 0.3, 330, 30)
  B.podpis('etykieta prosto', (t) => naTorze(D.et, Math.min(SKOK, P2n(t) - Math.floor(P2n(t) / SKOK - 1e-4) * SKOK) * 0.8, 4.2), et2 - 0.02, T(2, 'sama') + 0.1, 170, -230)
  B.napis('etykieta wychodzi sama', T(2, 'wychodzi') - 0.02, c3 - 0.04)
  B.dz('szum', c2 + 0.5, 0.4)
  B.dz('oderwij', c2 + 0.5, 0.5)
  B.dz('druk', odk + 0.1, 0.35, { dl: 1.1 })
  B.dz('druk', C2B + 0.1, 0.3, { dl: c3 - C2B - 0.2 })
  for (let n = 1; ; n++) {
    const t = C2B + ((n + 0.2) * SKOK) / V2
    if (t > c3 - 0.2) break
    B.dz('oderwij', t, 0.4)
  }

  // ═════ 3. Sterownik na komputerze: prawdziwe okno, pozycja „Operation Mode” ═════
  const ste = T(3, 'sterownik')
  const ust3 = T(3, 'ustawiony')
  const s4 = S(4)
  const c4 = s4 - 0.1
  const MON: V3 = [64, 0, -8]
  const M = monitorOkien(MON, -0.04)
  const OPER = [18, 385, 523, 491] as const
  const OKN = ste + 0.06
  const KLI = T(3, 'odbioru') + 0.1
  const CEL = M.srodek(DRUK, OPER)
  const k3: Kl[] = [
    kl(c3, K.calosc, { az: -14, el: 10, dm: 1.24, cel: [14, H.YG * 0.6, 0] }),
    M.kam(ste + 0.35, 940, 56, { az: -5 }),
    M.kam(KLI, 760, 44, { az: -3 }),
    M.kam(c4 + 0.6, 740, 40, { az: -1 }),
  ]
  const u3 = ujecie({
    od: c3,
    poza: (d, t) => {
      const c = lot(t, k3)
      d.op.odklejak({})
      odkleja(d, 1.95 * SKOK, 16)
      stan(d, H, 'gotowa', t)
      d.dod.pokazMonitor(MON, -0.04, { warstwy: t < OKN ? [] : [warstwa(H.z620 ? 'druk-zd620' : 'druk-zd621', DRUK, otworz(t, OKN)), ...(H.t ? [] : [warstwa('druk-termiczny', DRUK, otworz(t, OKN))])] })
      return { kadr: c, ust: swiatlo(c, { cienCel: [24, 10, 0], cienR: 44 }) }
    },
  })
  tasma.przewin(u2b, u3, c3, [u2])
  B.napis('sterownik na komputerze', ste - 0.02, T(3, 'sposób') - 0.14, { y: 62 })
  B.napis('sposób odbioru etykiet', T(3, 'sposób') + 0.02, ust3 - 0.1, { y: 62 })
  B.napis('odklejanie (Peel-Off)', ust3 + 0.08, c4 - 0.04, { y: 62 })
  B.N.push({ od: OKN + 0.3, doo: c4, el: (t, c) => <Kursor t={t} od={OKN + 0.3} doo={c4} kadr={c} p={lerp3([CEL[0] + 9, CEL[1] - 9, CEL[2]], [CEL[0] + 3.2, CEL[1] - 0.2, CEL[2]], k(t, OKN + 0.34, KLI - 0.06, IO))} klik={[KLI]} /> })
  B.N.push({ od: KLI + 0.04, doo: c4, el: (t, c) => <Obwod t={t} od={KLI + 0.04} doo={c4} kadr={c} P={M.rogi(DRUK, OPER)} kol={ZOLTE} ods={6} /> })
  B.dz('wysun', OKN + 0.08, 0.6)
  B.dz('klik', KLI, 0.9)

  // ═════ 4. Przycisk wysuwu: wychodzi dziesięć centymetrów etykiet ═════
  const N4 = [T(4, 'naciskaj') + 0.34, T(4, 'przycisk') + 0.36]
  const dzi = T(4, 'dziesięć')
  const s5 = S(5)
  const c5 = s5 - 0.1
  const LT = 2 * SKOK // długość taśmy za krawędzią od tej sceny
  const X4 = (t: number) => 0.7 + (LT - 0.7) * (0.5 * k(t, N4[0] + 0.06, N4[0] + 0.5, IO) + 0.5 * k(t, N4[1] + 0.12, dzi - 0.1, IO))
  const k4: Kl[] = [
    kl(c4, K.guziki, { dm: 1.12 }),
    kl(N4[1] - 0.05, K.guziki, { dm: 1.0 }),
    od(dzi - 0.1, -40, 30, 1.0, [0, -2.6, 3.2]),
    od(c5 + 0.7, -30, 31, 0.94, [0, -2.6, 3.4]),
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    przyklejone(d, X4(t), X4(t))
    stan(d, H, 'gotowa', t)
    d.wcisnij('feed', Math.max(...N4.map((a) => wcis(t, a))))
    return { kadr: c, ust: swiatlo(c) }
  }
  const u4 = ujecie({ od: c4, poza: p4 })
  tasma.przewin(u3, u4, c4)
  B.napis('naciskaj przycisk wysuwu', T(4, 'naciskaj') - 0.02, T(4, 'wyjdzie') + 0.1)
  B.napis('10 cm etykiet', dzi - 0.02, c5 - 0.04)
  B.N.push({
    od: dzi - 0.06,
    doo: c5,
    el: (t, c) => {
      const u = 10 * k(t, dzi - 0.04, T(4, 'centymetrów') + 0.3, IO)
      const X0 = 5.9
      const pt = Array.from({ length: 61 }, (_, i) => naEkran(c, nadDrzwiami((u * i) / 60, X0)))
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, c5 - 0.12, c5 - 0.01) }}>
          <path d={`M${pt.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} fill="none" stroke={ZIEL} strokeWidth={10} strokeLinecap="round" />
          {[0, u].map((s, i) => { const [a, b] = [naEkran(c, nadDrzwiami(s, X0 - 0.7)), naEkran(c, nadDrzwiami(s, X0 + 0.7))]; return <path key={i} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={ZIEL} strokeWidth={10} strokeLinecap="round" /> })}
        </svg>
      )
    },
  })
  N4.forEach((a, i) => { B.dz('klik', a, 0.9); B.dz('druk', a + 0.08, 0.4, { dl: i ? 0.8 : 0.4 }) })

  // ═════ 5. Etykiety w górę, złoty zatrzask do siebie, drzwiczki się otwierają ═════
  const uni = T(5, 'unieś')
  const poc = T(5, 'pociągnij')
  const zlo = T(5, 'złoty')
  const drz = T(5, 'drzwiczki')
  const s6 = S(6)
  const c6 = s6 - 0.12
  const OT5 = (t: number) => 0.05 * k(t, zlo + 0.1, zlo + 0.4, IO) + 0.95 * k(t, drz - 0.06, drz + 0.5, Easing.bezier(0.45, 0, 0.7, 0.8)) + 0.02 * drga(t, drz + 0.5, 7, 8)
  const ZT5 = (t: number) => k(t, poc + 0.2, zlo + 0.16, IO) * (1 - k(t, drz + 0.6, drz + 0.9, IO))
  const k5: Kl[] = [
    od(c5, -34, 22, 1.24, [0, -0.6, 1.8]),
    od(uni + 0.8, -26, 18, 1.12, [0, -0.6, 1.4]),
    od(zlo, -20, 26, 0.72, [0, -2.8, 1.6]),
    od(drz + 0.6, -26, 34, 0.86, [0, -3.0, 2.2]),
    od(c6 + 0.7, -30, 36, 0.86, [0, -3.0, 2.2]),
  ]
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    d.op.odklejak({ otwarty: OT5(t), zatrzask: ZT5(t) })
    d.barwiaca({ posuw: LT })
    d.etykiety({ T: D.unies(k(t, uni - 0.02, uni + 0.66, IO)), posuw: LT, wystaje: LT })
    stan(d, H, 'gotowa', t)
    return { kadr: c, ust: swiatlo(c) }
  }
  const u5 = ujecie({ od: c5, poza: p5 })
  tasma.przewin(u4, u5, c5)
  probuj(B, drz + 0.12, c6 - 0.04, 360, 'ld', 34)
  B.napis('unieś etykiety', uni - 0.04, poc - 0.02)
  B.podpis('złoty zatrzask', [0.6, MO.zatrzask[1] - 0.75, MO.zatrzask[2] + 0.2], poc + 0.1, drz - 0.08, 380, 190)
  B.napis('drzwiczki otwarte', drz + 0.06, c6 - 0.06)
  B.dz('wysun', uni + 0.1, 0.6)
  B.dz('klik', zlo + 0.14, 0.9)
  B.dz('pokrywa', drz + 0.46, 0.8)

  // ═════ 6. Podkład w szparę, napięty, drzwiczki zamknięte. Pierwszy raz kadr schodzi z podkładu, jeszcze z zacięciem ═════
  const wlo = T(6, 'włóż')
  const nap = T(6, 'napnij')
  const zam = T(6, 'zamknij')
  const s7 = S(7)
  const c7 = s7 - 0.12
  const ZM = T(6, 'drzwiczki', 2) + 0.24
  const PET = (t: number) => lerp(LT - 0.2, D.luz + 1.7, k(t, wlo + 0.1, nap - 0.1, Easing.bezier(0.4, 0, 0.5, 1))) - 1.7 * k(t, nap, nap + 0.42, IO)
  const OT6 = (t: number) => 1 - 0.94 * k(t, zam - 0.02, ZM - 0.12, IO) - 0.06 * k(t, ZM - 0.1, ZM, IN)
  const k6: Kl[] = [
    od(c6, -48, 24, 0.98, [0, -1.6, 2.2]),
    od(T(6, 'między'), -42, 30, 0.84, [0, -2.4, 1.8]),
    od(nap + 0.2, -30, 28, 0.8, [0, -2.8, 2.2]),
    od(ZM, -22, 18, 0.86, [0, -2.6, 1.8]),
    od(c7 + 0.7, -18, 16, 0.88, [0, -2.4, 1.8]),
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    const x = OT6(t)
    d.op.odklejak({ otwarty: x, zatrzask: k(t, ZM - 0.1, ZM - 0.02) * (1 - k(t, ZM, ZM + 0.06)) })
    d.barwiaca({ posuw: LT })
    d.etykiety({ T: x > 0.995 ? D.wkladana(PET(t), LT) : miedzy(D.otw, D.zam, k(1 - x, 0, 0.9)), posuw: LT, wystaje: LT })
    stan(d, H, 'gotowa', t)
    return { kadr: c, ust: swiatlo(c) }
  }
  ujecie({ od: c6, poza: p6 })
  odklej(B, c6, p5, 'ld', { dl: 0.8, zac: 1 })
  B.napis('podkład między drzwiczki a drukarkę', wlo - 0.02, nap - 0.12)
  B.napis('napnij podkład', nap - 0.02, zam - 0.1)
  B.napis('zamknij drzwiczki', zam, c7 - 0.04)
  B.dz('wysun', wlo + 0.3, 0.6)
  B.dz('napiecie', nap + 0.1, 0.7)
  B.dz('pokrywa', ZM - 0.2, 0.5)
  B.dz('klik', ZM, 1)

  // ═════ 7. Jedno naciśnięcie: etykieta sama schodzi z podkładu. Zielone zalanie, GOTOWE; pas podkładu znika z obrazu ═════
  const NA7 = T(7, 'wysuwu') + 0.02
  const WYJ: [number, number] = [NA7 + 0.16, T(7, 'odkleja') + 0.14]
  const MOC = T(7, 'gotowe') - 0.3
  const s8 = S(8)
  const c8 = s8 + 0.12
  const P7 = (t: number) => SKOK * 0.96 * k(t, ...WYJ, Easing.bezier(0.3, 0, 0.5, 1))
  const k7: Kl[] = [
    kl(c7, K.guziki, { dm: 1.14 }),
    kl(NA7, K.guziki, { dm: 0.98 }),
    od(NA7 + 0.5, -36, 20, 0.9, [0, -2.2, 2]),
    od(MOC - 0.34, -24, 18, 0.82, [0, -2.0, 2.2]),
    kl(MOC + 0.18, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(c8 + 0.4, K.przod, { az: -6, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const h7 = haslo({ tx: 'GOTOWE', ref: lot(c8, k7, { dryf: 0 }), szer: 0.74 })
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    d.op.odklejak({})
    odkleja(d, P7(t), LT + P7(t), { stare: LT, ile: 1 })
    stan(d, H, 'gotowa', t)
    d.wcisnij('feed', wcis(t, NA7))
    h7(d, c, oknoSlowa(t, MOC - 0.02, c8 + 0.5), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  ujecie({ od: c7, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } })
  odklej(B, c7, p6, 'pg', { dl: 0.62, zac: 0.35 })
  ujecie({ od: MOC - 0.38, krag: { p: H.LED, dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  tasma.koniec = MOC - 0.3
  B.napis('jedno naciśnięcie', T(7, 'raz') - 0.02, NA7 + 0.3)
  B.napis('etykieta schodzi z podkładu', T(7, 'etykieta') + 0.12, MOC - 0.5)
  B.dz('klik', NA7, 1)
  B.dz('druk', WYJ[0], 0.45, { dl: WYJ[1] - WYJ[0] })
  B.dz('oderwij', T(7, 'odkleja'), 0.8)
  B.dz('uderzenie', MOC, 1)

  // ═════ 8. Czyszczenie: krawędź, wałek, okienko czujnika ═════
  const otw8 = T(8, 'otwórz')
  const pat = T(8, 'patyczkiem')
  const wyc = T(8, 'wyczyść')
  const krw = T(8, 'krawędź')
  const wal = T(8, 'wałek')
  const okn = T(8, 'okienko')
  const s9 = S(9)
  const OT8: [number, number] = [otw8 - 0.02, otw8 + 0.52]
  const C1: [number, number] = [wyc - 0.1, wal - 0.16]
  const C2: [number, number] = [wal + 0.06, okn + 0.02]
  const C3: [number, number] = [okn + 0.26, s9 - 0.42]
  const k8: Kl[] = [
    od(c8, -30, 20, 1.0, [0, -2.2, 1.6]),
    od(otw8 + 0.5, -24, 30, 0.86, [0, -2.8, 1.8]),
    od(C1[0], -16, 36, 0.58, [0.4, -1.2, 0.8]),
    // drzwiczki wersji d otwierają się niżej i dalej niż w wersji t: kadr idzie za wałkiem i okienkiem
    od(C1[1], -8, 38, H.t ? 0.54 : 0.6, H.t ? [1.4, -1.4, 1.0] : [1.4, -1.9, 1.4]),
    od(C2[1], -4, 40, H.t ? 0.54 : 0.58, [0.4, MO.walekOtw[1] - KR[1] - 0.76, MO.walekOtw[2] - KR[2] - 0.9]),
    od(C3[0] + 0.4, -10, 42, 0.42, [0, MO.czujnikOtw[1] - KR[1] - 0.17, MO.czujnikOtw[2] - KR[2] - 2.32]),
    od(s9 + 0.4, -12, 42, 0.44, [0, MO.czujnikOtw[1] - KR[1] - 0.17, MO.czujnikOtw[2] - KR[2] - 2.32]),
  ]
  const RAD = Math.PI / 180
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    const w = wlasne(d, H)
    const x = k(t, ...OT8, Easing.bezier(0.45, 0, 0.7, 0.8)) + 0.02 * drga(t, OT8[1], 7, 8)
    d.op.odklejak({ otwarty: x, zatrzask: k(t, OT8[0] - 0.2, OT8[0]) * (1 - k(t, OT8[1], OT8[1] + 0.2)) })
    w.naDrzwiach.rotation.x = KAT[H.typ] * RAD * (x - 1)
    d.barwiaca({})
    d.etykiety({ T: D.et, posuw: 0, wystaje: -1.6 })
    stan(d, H, 'otwarta', t, { z: 'gotowa', x: 0 })
    // patyczek: krawędź od lewej do prawej, wałek z powrotem, okienko czujnika kółkami
    const tr = (a: number) => 0.14 * Math.sin(t * 24) * a
    const x1 = lerp(-5.3, 5.4, k(t, ...C1, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    const x2 = lerp(4.5, -4.1, k(t, ...C2, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.krawedz.forEach((m) => (m.visible = m.userData.x > (t < C1[0] ? -9 : x1)))
    w.walek.forEach((m) => (m.visible = m.userData.x < (t < C2[0] ? 9 : x2)))
    w.okno.visible = t < C3[0] + 0.5
    const zm = 1 - k(t, C3[0] + 0.05, C3[0] + 0.5)
    w.okno.scale.set(0.27 * zm + 0.001, 0.04, 0.25 * zm + 0.001)
    const A: V3 = [x1 + tr(k(t, C1[0], C1[0] + 0.2)), KR[1] + 0.3, KR[2] + 0.1]
    const W2: V3 = [x2 + tr(1), MO.walekOtw[1] + 0.72, MO.walekOtw[2] + 0.24]
    const f = 11 * Math.max(0, t - C3[0])
    const O: V3 = [MO.czujnikOtw[0] + 0.24 * Math.cos(f), MO.czujnikOtw[1] + 0.3, MO.czujnikOtw[2] + 0.18 * Math.sin(f)]
    const luk = (a: number, b: number) => 1.1 * Math.sin(Math.PI * k(t, a, b))
    let p = lerp3(A, W2, k(t, C1[1], C2[0], IO))
    p = lerp3(p, O, k(t, C2[1], C3[0], IO))
    const wj = 1 - k(t, C1[0] - 0.5, C1[0], OUT) + k(t, C3[1], C3[1] + 0.4, IN)
    d.patyczek.visible = t > C1[0] - 0.5 && t < C3[1] + 0.4
    d.patyczek.position.set(p[0] + 18 * wj, p[1] + luk(C1[1], C2[0]) + luk(C2[1], C3[0]) + 13 * wj ** 0.7, p[2] + 9 * wj)
    d.patyczek.rotation.set(-0.72, 0.62, 0, 'YXZ')
    return { kadr: c, ust: swiatlo(c) }
  }
  ujecie({ od: c8, krag: { p: KR, dl: 0.36 }, poza: p8 })
  B.napis('otwórz drzwiczki', otw8 - 0.04, pat - 0.1)
  B.napis('patyczek z alkoholem', pat, krw - 0.1)
  B.podpis('krawędź', [-3.4, KR[1], KR[2]], krw - 0.04, wal - 0.08, -140, -260)
  B.podpis('wałek', [-3.2, MO.walekOtw[1] + 0.3, MO.walekOtw[2] + 0.3], wal - 0.02, okn - 0.02, -170, 220)
  B.podpis('okienko czujnika', MO.czujnikOtw, okn + 0.06, s9 - 0.1, -430, -190)
  B.dz('klik', OT8[0] - 0.02, 0.8)
  B.dz('pokrywa', OT8[1] - 0.04, 0.7)
  for (const a of [C1[0], C1[0] + 0.5, C2[0], C3[0], C3[0] + 0.45]) B.dz('wysun', a, 0.35)

  // ═════ 9. Etykieta zabrana od razu; potem etykiety się sklejają i blokują odklejak ═════
  const zab = T(9, 'zabieraj')
  const ety = T(9, 'etykietę')
  const raz = T(9, 'razu')
  const ina = T(9, 'inaczej')
  const skl = T(9, 'skleją')
  const blo = T(9, 'zablokują')
  const s10 = S(10)
  // kolejne etykiety: chwile wyjścia
  const E9: [number, number][] = [[s9 - 0.5, zab + 0.1], [ety - 0.06, raz - 0.06], [ina - 0.04, skl - 0.06], [skl + 0.02, blo - 0.18], [blo - 0.1, blo + 0.3]]
  const Z9 = [ety - 0.32, raz + 0.12]
  const P9 = (t: number) => E9.reduce((s, [a, b], i) => s + (i === 4 ? 0.55 : 1) * SKOK * k(t, a, b, IO), 0)
  const k9: Kl[] = [
    od(s9, -40, 24, 0.9, [0, -1.2, 2.4]),
    od(ina, -30, 24, 0.84, [0, -0.8, 2.6]),
    od(blo, -34, 18, 0.7, [0, -0.2, 2.6]),
    od(s10 + 0.3, -28, 16, 0.66, [0, 0, 2.6]),
  ]
  B.ujecie({
    od: s9,
    krag: { p: MO.czujnikOtw, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      const p = P9(t)
      d.op.odklejak({})
      d.barwiaca({ posuw: p })
      d.etykiety({ T: D.zam, posuw: p, wystaje: 0 })
      d.odciete(0, 0, 18, { T: D.zam, druk: 'podklad', posuw: p })
      const dr = 0.06 * drga(t, blo + 0.3, 8, 9)
      E9.forEach(([a], n) => {
        if (t < a + 0.03) return
        const f = n < 2 ? k(t, Z9[n], Z9[n] + 0.5, IN) : 0
        if (f >= 1) return
        const x = Math.min(SKOK, p - n * SKOK)
        if (x < 0.2) return
        // etykieta, której nikt nie zabrał: następna wsuwa się pod nią, podnosi ją i klei się do niej
        const na = n >= 2 ? E9.slice(n + 1).reduce((s, [q, w]) => s + k(t, q + 0.08, w, IO), 0) : 0
        const fala = na > 0 ? (s: number) => 0.12 + 0.42 * na + 0.55 * na * Math.sin((s / SKOK) * (2.4 + n) + n * 1.3) * clamp01(s / 1.2) + dr : n === 4 ? (s: number) => 0.7 * k(t, blo - 0.02, blo + 0.3) * Math.sin((s / 2.4) * Math.PI) ** 2 + dr : undefined
        const q = f > 0 ? odlot(f) : { p: [0.35 * na * (n % 2 ? -1 : 1), 0, 0.9 * na] as V3, rx: 0 }
        d.odciete(1 + (n % 3), 0.02, x, { T: fala ? uniesiona(D.et, fala) : D.et, druk: 'odklejona', posuw: n * SKOK + x, ...q })
      })
      stan(d, H, 'gotowa', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('zabieraj każdą etykietę', zab - 0.04, ina - 0.12)
  B.napis('sklejone etykiety', skl - 0.04, blo - 0.1)
  B.napis('zablokowany odklejak', blo, s10 - 0.06)
  E9.forEach(([a, b], i) => { B.dz('druk', a, 0.35, { dl: b - a }); if (i < 2) B.dz('oderwij', Z9[i] + 0.05, 0.7) })
  B.dz('marszcz', blo - 0.05, 0.7)
  B.dz('uderzenie', blo + 0.3, 0.7)

  // ═════ 10. Etykieta znowu idzie z podkładem w dół; drzwiczki i czujnik; plansza serwisu ═════
  const nie10 = T(10, 'nie')
  const mod = T(10, 'moduł')
  const czu = T(10, 'czujnik')
  const zgl = T(10, 'zgłoś')
  const ZA10 = nie10 + 0.02
  const O10: [number, number] = [mod + 0.3, czu + 0.02]
  const k10: Kl[] = [
    od(s10, -36, 20, 0.86, [0, -1.4, 1.8]),
    od(ZA10 + 0.3, -30, 18, 0.84, [0, -1.4, 1.6]),
    od(mod + 0.1, -26, 24, 0.86, [0, -2.0, 1.4]),
    od(czu + 0.1, -20, 34, 0.64, [0, -2.6, 1.8]),
    od(zgl + 0.1, -16, 36, 0.62, [0, -2.6, 1.8]),
  ]
  const kE = katyToru(D.et)
  const kZ = katyToru(D.zam)
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    const x = k(t, ...O10, Easing.bezier(0.45, 0, 0.7, 0.8))
    d.op.odklejak({ otwarty: x, zatrzask: k(t, O10[0] - 0.16, O10[0]) * (1 - k(t, O10[1], O10[1] + 0.2)) })
    // przód etykiety odchodzi, wraca na podkład i schodzi z nim w dół
    const p = 0.3 + 4.6 * k(t, s10 + 0.02, mod - 0.1, IO)
    const od1 = k(t, s10, s10 + 0.2) * (1 - k(t, ZA10 - 0.04, ZA10 + 0.42, IO))
    const Tp = miedzy(D.zam, D.otw, k(x, 0.1, 1))
    d.barwiaca({ posuw: p })
    d.etykiety({ T: Tp, posuw: p, wystaje: od1 > 0.004 ? 0 : p })
    d.odciete(0, od1 > 0.004 ? 0 : p, 18, { T: Tp, druk: 'podklad', posuw: p })
    if (od1 > 0.004) d.odciete(1, 0, p, { T: zKatow(D.zam, (s) => lerp(kZ(s), kE(s), od1), 6), druk: 'odklejona', posuw: p })
    stan(d, H, 'gotowa', t)
    return c
  }
  B.ujecie({ od: s10, krag: { p: KR, dl: 0.34 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZA10, krag: { p: KR, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.podpis('moduł', [4.6, MO.drzwi[1], MO.drzwi[2]], mod - 0.04, czu - 0.12, 300, -190)
  B.podpis('czujnik', MO.czujnikOtw, czu + 0.02, zgl - 0.12, 330, -230)
  B.napis('naprawa w serwisie', T(10, 'wymaga') - 0.04, zgl - 0.12)
  B.dz('druk', s10 + 0.05, 0.35, { dl: mod - s10 - 0.2 })
  B.dz('uderzenie', ZA10 + 0.1, 0.9)
  B.dz('klik', O10[0] - 0.02, 0.8)
  B.dz('pokrywa', O10[1] - 0.04, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, {
    ...q,
    p: KR,
    reszta: (d, t) => {
      const p = SKOK * k(t, q.ad - 0.1, q.ad + 0.8, IO)
      d.op.odklejak({})
      d.etykiety({ T: D.zam, posuw: p, wystaje: 0, druk: 'adres' })
      d.odciete(0, 0, 16, { T: D.zam, druk: 'podklad', posuw: p })
      if (p > 0.2) d.odciete(1, 0, p, { T: D.et, druk: 'adres', posuw: p })
    },
  })
  return q
}

export const Zd620dNieOdklejaEtykiet = utworzFilm('ZD620d', film, ['druk-zd620', 'druk-termiczny'])
export const Zd620tNieOdklejaEtykiet = utworzFilm('ZD620t', film, ['druk-zd620'])
export const Zd621dNieOdklejaEtykiet = utworzFilm('ZD621d', film, ['druk-zd621', 'druk-termiczny'])
export const Zd621tNieOdklejaEtykiet = utworzFilm('ZD621t', film, ['druk-zd621'])
