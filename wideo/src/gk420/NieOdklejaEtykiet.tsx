import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { lerp3, lot, type Kl } from '../zt231/Film'
import { PODKLAD } from '../zt231/model'
import { ROLKA_R as RGC, torPrzez as torGC } from './etykiety-gc'
import { ROLKA_R as RGK, torPrzez as torGK, type Tor } from './etykiety-gk'
import type { DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, otworz, warstwa } from './okna'
import * as OGC from './opcje-gc'
import * as OGK from './opcje-gk'
import { ZIEL, ZOLTE, haslo, kl, led, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, utworzFilm, wcis, zalane, bry, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Etykiety się nie odklejają (GK420d, GK420t, GC420d, GC420t z odklejakiem, „Label Dispenser”).
// Motyw: kadr jest etykietą na podkładzie. Widać pas podkładu wokół obrazu; sceny są kolejnymi etykietami na tej samej taśmie.
// Dopóki jest usterka, róg kadru próbuje się podnieść i wraca, a cała etykieta odjeżdża razem z podkładem (przewin).
// Od założenia podkładu za drzwiczki kadr daje się zdjąć: najpierw z zacięciem, potem gładko (odklej), a po naprawie podkład znika z obrazu.
// „To opcja, nie ma jej każda sztuka”: dwie etykiety obok siebie na jednym podkładzie, drukarka z odklejakiem i bez niego.
// Kroki według instrukcji Zebry („Label Dispenser Option”, „Cleaning the Media Path”).

type P2 = [number, number]
type Poza = Ujecie['poza']
const SKOK = 5.4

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
/** dwie etykiety obok siebie na jednym podkładzie: przerwa stoi w x = X (px) */
const PARA = (m: number, X: number, dy = 0): Pt[][] => {
  const pas = (a: number, b: number): Pt[] => {
    const r = Math.min(RG, Math.max(1, (b - a) / 2))
    return ([[a + r, m + r, 180], [b - r, m + r, 270], [b - r, HH - m - r, 0], [a + r, HH - m - r, 90]] as const).flatMap(([x, y, q]) =>
      Array.from({ length: 10 }, (_, i): Pt => { const f = ((q + i * 10) * Math.PI) / 180; return [x + r * Math.cos(f), y + dy + r * Math.sin(f)] })
    )
  }
  const pr = Math.max(X + MG / 2, W - m)
  return X >= W - m + MG / 2 ? [ETYK(m, RG, dy)] : [pas(m, X - MG / 2), pas(X + MG / 2, pr)]
}
/** wspólny podkład filmu: pas wokół kadru i przerwy między scenami, które odjeżdżają nieodklejone */
class Tasma {
  private P: [number, number][] = []
  /** od tej chwili pas podkładu schodzi z kadru: ostatnia etykieta jest już zdjęta */
  koniec = Infinity
  /** kadr podzielony na dwie etykiety od chwili od do odjazdu tej sceny (doo); X = miejsce przerwy */
  para: { od: number; doo: number; X: (t: number) => number } | null = null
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
        const q = this.para
        const stara = (dy: number) => (q && t >= q.od && t < q.doo ? PARA(m, q.X(t), dy) : [ETYK(m, RG, dy)])
        const E = (f ? [...stara(-HH * u), ETYK(m, RG, HH * (1 - u))] : stara(0)).map(droga).join('')
        return (
          <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={`M-10 -10H${W + 10}V${HH + 10}H-10Z${E}`} fill={PODKLAD} fillRule="evenodd" />
            <path d={E} fill="none" stroke="#C9B98B" strokeWidth={3} />
          </svg>
        )
      },
    })
  }
  /** etykieta trzyma się podkładu: stare sceny odjeżdżają w górę razem z nim, nowa przyjeżdża z dołu; pod = sceny leżące pod starą */
  przewin(stare: Ujecie[], nowa: Ujecie, t: number, pod: Ujecie[] = [], dl = 0.6) {
    const u = (tt: number) => RUCH(clamp01((tt - t) / dl))
    for (const q of pod) q.doo = t
    for (const stara of stare) {
      stara.doo = t + dl
      const we = stara.styl // przesunięcie tej sceny sprzed odjazdu
      stara.styl = (tt) => (tt < t ? (we?.(tt) ?? null) : { transform: `translateY(${(-HH * u(tt)).toFixed(2)}px) ${we?.(tt)?.transform ?? ''}` })
    }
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

/** odklejak właściwy dla obudowy: części, miejsca i drogi z opcje-gk.ts / opcje-gc.ts */
const modul = (d: DrukarkaFilm) => (d.odm.startsWith('gk') ? OGK.odklejakGK(d) : OGC.odklejakGC(d))
const odk = (d: DrukarkaFilm, otwarty = 0) => modul(d).ustaw({ otwarty })
const miejsca = (H: Sprzet) => (H.gk ? OGK : OGC).miejscaOdklejaka(H.typ)
/** nachylenie okienka czujnika na zamkniętych drzwiczkach (wymiary z opcje-gk.ts i opcje-gc.ts) */
const NACHYL: Record<Sprzet['odm'], number> = { gkd: Math.atan2(4.7, 5.3), gkt: Math.atan2(2.7, 7.6), gcd: 0.13, gct: 0.13 }

const drogi = (H: Sprzet) => {
  const b = bry(H.odm)
  const O = (H.gk ? OGK : OGC).toryOdklejaka(H.typ)
  const MO = miejsca(H)
  const tor = (P: P2[]): Tor => (H.gk ? torGK(b as never, H.typ, RGK[H.typ], P) : torGC(b as never, H.typ, RGC[H.typ], P))
  const naBlat = (P: P2[]): P2[] => [...P, [P[P.length - 1][0] + 40, 0.08]]
  // taśma z etykietami nad zamkniętymi drzwiczkami, zwisa na blat
  const [z3, y3] = O.etykieta[3]
  const wisi = tor([...O.etykieta.slice(0, 4), [z3 + 0.62, y3 * 0.9], [z3 + 1.05, y3 * 0.7], [z3 + 1.35, y3 * 0.44], [z3 + 1.9, y3 * 0.2], [z3 + 3.1, 0.24], [z3 + 4.8, 0.08], [z3 + 46, 0.08]])
  const et = tor(O.etykieta)
  const zam = tor(naBlat(O.podklad))
  const otw = tor(naBlat(O.podkladOtw))
  // pusty podkład uniesiony: najpierw przed czoło, potem w górę
  const wy = 0.7
  const kG = (s: number) => (s < wy ? -0.25 : s < wy + 2 ? lerp(-0.25, 1.52, gl((s - wy) / 2)) : lerp(1.52, H.t ? 1.6 : 1.85, clamp01((s - wy - 2) / 7)))
  const kW = katyToru(wisi)
  /** 0 = zwisa, 1 = uniesiony */
  const unies = (x: number) => (x <= 0 ? wisi : zKatow(wisi, (s) => lerp(kW(s), kG(s), x), 14))

  // ── zakładanie: podkład tworzy pętlę przed czołem, jego koniec wchodzi w szparę nad wałkiem otwartych drzwiczek (punkt G)
  const g0 = 0.95
  const [E, G] = [otw.p(0), otw.p(g0)]
  const E1: P2 = [E[0] + 0.45, E[1] - 0.07]
  const LM = 2.4 // krótsza pętla przechodzi w napiętą drogę otw
  const kat = (a: number, h: number): P2 => [Math.cos(a) * h, Math.sin(a) * h]
  const dl = (P: P2[]) => P.reduce((q, p, i) => q + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0)
  /** punkty co KROK wzdłuż linii */
  const rowno = (P: P2[]): P2[] => {
    const R: P2[] = [P[0]]
    let [i, zost] = [1, KROK]
    let a = P[0]
    while (i < P.length) {
      const h = Math.hypot(P[i][0] - a[0], P[i][1] - a[1])
      if (h < zost) { zost -= h; a = P[i++]; continue }
      a = [a[0] + ((P[i][0] - a[0]) * zost) / h, a[1] + ((P[i][1] - a[1]) * zost) / h]
      R.push(a)
      zost = KROK
    }
    return R
  }
  /** taśma wkładana w szparę: L = całkowita długość za krawędzią, petla = ile z niej jest jeszcze nad szparą */
  const wkladana = (petla: number, L: number): Tor => {
    const l = Math.max(LM, petla)
    const u = clamp01((l - LM) / 8)
    const [a, e] = [lerp(0.75, 1.42, u), H.gk ? lerp(0.15, 0.6, u) : lerp(0.1, 0.35, u)]
    const bez = (h: number): P2[] => {
      const [B1, B2] = [kat(a, h), kat(e, h)]
      return Array.from({ length: 61 }, (_, i): P2 => {
        const [q, w] = [i / 60, 1 - i / 60]
        const m = (j: 0 | 1) => w * w * w * E1[j] + 3 * w * w * q * (E1[j] + B1[j]) + 3 * w * q * q * (G[j] + B2[j]) + q * q * q * G[j]
        return [m(0), m(1)]
      })
    }
    let [h0, h1] = [0.01, 20]
    for (let i = 0; i < 30; i++) { const h = (h0 + h1) / 2; if (dl(bez(h)) + 0.45 < l) h0 = h; else h1 = h }
    let P = rowno([E, ...bez(h0), ...Array.from({ length: Math.ceil((L - l + 1) / KROK) }, (_, i) => otw.p(g0 + (i + 1) * KROK))])
    // miękkie zagięcia przy krawędzi i w szparze
    for (let n = 0; n < 6; n++) P = P.map((p, i): P2 => (i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p))
    P = rowno(P)
    const Q: Tor = {
      ...otw,
      p: (s) => {
        if (s <= 0) return otw.p(s)
        const i = Math.min(P.length - 2, Math.floor(s / KROK))
        const f = s / KROK - i
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]
      },
    }
    return miedzy(otw, Q, k(petla, g0, LM))
  }

  // ── zamykanie: wałek drzwiczek (promień 5 mm) popycha podkład przed sobą w głąb, więc droga ustępuje dopiero, gdy wałek jej dotknie
  const [oz, oy] = [MO.osDrzwi[2], MO.osDrzwi[1]]
  const kt = (p: V3) => Math.atan2(p[1] - oy, p[2] - oz)
  const [a0, a1] = [kt(MO.walek), kt(MO.walekOtw)]
  const pr = Math.hypot(MO.walek[2] - oz, MO.walek[1] - oy)
  const popych: number[] = []
  for (let i = 40; i >= 0; i--) {
    const a = lerp(a0, a1, i / 40)
    const [cz, cy] = [oz + pr * Math.cos(a), oy + pr * Math.sin(a)]
    let u = popych.length ? popych[popych.length - 1] : 0
    for (; u < 1; u += 0.02) {
      const Q = miedzy(otw, zam, u)
      let wolne = true
      for (let s = 0.4; s < 5 && wolne; s += 0.1) {
        const [z, y] = Q.p(s)
        const dy = Math.abs(y - cy)
        if (dy < 0.5 && z > cz - Math.sqrt(0.25 - dy * dy)) wolne = false
      }
      if (wolne) break
    }
    popych.push(Math.min(1, u))
  }
  popych.reverse() // [x × 40]
  popych[0] = 1
  /** droga podkładu przy drzwiczkach otwartych na x */
  const przy = (x: number): Tor => {
    const f = clamp01(x) * 40
    const i = Math.min(39, Math.floor(f))
    return miedzy(otw, zam, lerp(popych[i], popych[i + 1], f - i))
  }
  return { wisi, et, zam, otw, unies, wkladana, przy, luz: g0 }
}

// ───────────────────────── własne części ─────────────────────────

type Wlasne = { krawedz: THREE.Mesh[]; pyl: THREE.Mesh[] }
const WL = new WeakMap<DrukarkaFilm, Wlasne>()
/** osad z kleju na krawędzi odklejania i pył na okienku czujnika (jeździ z drzwiczkami) */
const wlasne = (d: DrukarkaFilm, H: Sprzet): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const klej = new THREE.MeshPhysicalMaterial({ color: '#B08F4E', roughness: 0.25, clearcoat: 0.8 })
  const kurz = new THREE.MeshStandardMaterial({ color: '#BDB8AC', roughness: 1 })
  const kula = new THREE.SphereGeometry(1, 18, 12)
  let z = 11
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  los()
  const plama = (r: THREE.Object3D, m0: THREE.Material) => { const m = new THREE.Mesh(kula, m0); m.receiveShadow = true; m.visible = false; r.add(m); return m }
  const { krawedz: KR, osDrzwi: OS, czujnik: CZ } = miejsca(H)
  const krawedz = Array.from({ length: 15 }, (_, i) => {
    const m = plama(d.g, klej)
    m.userData.x = -5.1 + (i / 14) * 10.2
    m.scale.set(0.16 + 0.2 * los(), 0.05, 0.07 + 0.05 * los())
    m.position.set(m.userData.x, KR[1] + 0.02, KR[2] - 0.06 + 0.06 * los())
    return m
  })
  const a = NACHYL[H.odm]
  const pyl = Array.from({ length: 13 }, () => {
    const m = plama(modul(d).drzwi, kurz)
    const [u, v, r] = [(H.gk ? 0.34 : 0.86) * (los() - 0.5), 0.34 * (los() - 0.5), 0.028 + 0.03 * los()]
    m.userData.r = r
    m.position.set(u, CZ[1] - OS[1] + 0.07 * Math.cos(a) - v * Math.sin(a), CZ[2] - OS[2] + 0.07 * Math.sin(a) + v * Math.cos(a))
    m.rotation.x = a
    return m
  })
  d.poZeruj.push(() => { for (const m of [...krawedz, ...pyl]) m.visible = false })
  const w: Wlasne = { krawedz, pyl }
  WL.set(d, w)
  return w
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const MO = miejsca(H)
  const D = drogi(H)
  const tasma = new Tasma(B)
  const ujecie = (u: Ujecie) => { B.ujecie(u); return u }
  const KR = MO.krawedz
  /** kamera na odklejak; cel podany względem krawędzi odklejania */
  const od = (t: number, az: number, el: number, dm: number, c: V3 = [0, -1.4, 0]): Kl => kl(t, K.wylot, { az, el, d: 32 * H.F, dm, cel: [c[0], KR[1] + c[1], KR[2] + c[2]] })
  const nadDrzwiami = (s: number, x: number, h = 0.03): V3 => { const [z, y] = D.wisi.p(s); return [x, y + h, z] }
  /** taśma w drukarce i rolka: droga własna zamiast zwykłej, która przecinałaby drzwiczki */
  const etyk = (d: DrukarkaFilm, Q: Tor, posuw: number, wystaje = 0, druk: 'druk' | 'adres' | 'puste' = 'druk') => {
    d.barwiaca({ posuw })
    d.etykiety({ tor: (s) => Q.p(s), posuw, wystaje, druk })
  }

  /** taśma z etykietami, które trzymają się podkładu; x = ile cm za krawędzią, u = jak bardzo podniósł się przód ostatniej etykiety */
  const przyklejone = (d: DrukarkaFilm, x: number, posuw: number, u = 0) => {
    odk(d)
    if (u < 0.004) return etyk(d, D.wisi, posuw, x)
    const a = x - SKOK
    etyk(d, D.wisi, posuw, a)
    d.odciete(0, a, x, { T: D.wisi, druk: 'podklad', posuw })
    d.odciete(1, a, x, { T: uniesiona(D.wisi, (s) => 0.02 + 1.5 * u * clamp01((s - a) / SKOK) ** 2.2), druk: 'odklejona', posuw })
  }
  /** odlot zabranej etykiety: f = 0..1 */
  const odlot = (f: number): { p: V3; rx: number } => ({ p: [3.2 * f, 7 * f, 34 * f], rx: -0.5 * f })
  /**
   * Odklejak pracuje: p = ile cm taśmy przeszło (etykieta n zaczyna wychodzić przy p = n × SKOK), L = ile podkładu za krawędzią,
   * zdj(n) = 0..1, jak daleko odleciała etykieta n.
   */
  const odkleja = (d: DrukarkaFilm, p: number, L: number, o: { zdj?: (n: number) => number; ile?: number } = {}) => {
    const { zdj = () => 0, ile = 3 } = o
    odk(d)
    etyk(d, D.zam, p)
    d.odciete(0, 0, L, { T: D.zam, druk: 'podklad', posuw: p })
    const n1 = Math.floor(p / SKOK - 1e-4)
    for (let j = 0; j < ile; j++) {
      const n = n1 - j
      const f = zdj(n)
      if (n < 0 || f >= 1) continue
      const a = Math.min(p - n * SKOK, SKOK)
      if (a < 0.2) continue
      d.odciete(1 + (((n % ile) + ile) % ile), 0, a, { T: D.et, druk: 'odklejona', posuw: n * SKOK + a, ...(f > 0 ? odlot(f) : {}) })
    }
  }

  // ═════ 1. Etykiety wychodzą razem z podkładem; róg kadru próbuje się podnieść i wraca. Żółte zalanie z krawędzi odklejania ═════
  const ZA = T(1, 'nie') - 0.08
  const s2 = S(2)
  const c2 = s2 - 0.1
  const nz = nazwaNaStart(B, ZA, { N: Math.min(1.35, ZA - 1) })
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
    led(d, 'g')
    nz.rys(d, c, t)
    h1(d, c, oknoSlowa(t, ZA + 0.42, c2 + 0.03), '#13202B', { dy: -0.9 * (1 - k(t, ZA + 0.42, ZA + 0.66, OUT)) })
    return c
  }
  const u1a = ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  const u1b = ujecie({ od: ZA, krag: { p: KR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  pr1.forEach(([a, b], i) => probuj(B, a, b, [300, 330, 350][i], 'pd', [34, 30, 33][i]))
  B.dz('druk', pr1[0][1], 0.4, { dl: 0.45 })
  B.dz('druk', pr1[1][1], 0.35, { dl: 0.5 })
  B.dz('uderzenie', ZA + 0.42, 1)

  // ═════ 2. Odklejak = moduł z przodu drukarki. „To opcja”: dwie etykiety obok siebie, drukarka z odklejakiem i bez niego ═════
  const odj = T(2, 'odklejak')
  const mod2 = T(2, 'moduł')
  const opc = T(2, 'opcja')
  const nie2 = T(2, 'nie')
  const s3 = S(3)
  const c3 = s3 - 0.1
  const PA: [number, number] = [opc - 0.2, opc + 0.4]
  const DZ = (t: number) => k(t, ...PA, IO)
  const k2: Kl[] = [
    kl(c2, K.calosc, { az: -40, el: 18, dm: 1.0 }),
    od(odj + 0.2, -34, H.t ? 18 : 15, 1.02, [0, H.t ? -1.6 : -2.4, 0.6]),
    od(PA[0] - 0.05, -26, H.t ? 16 : 13, H.t ? 0.92 : 0.86, [0, H.t ? -1.6 : -2.5, 0.8]),
    kl(PA[1] + 0.1, K.calosc, { az: -28, el: 15, dm: 1.24, cel: [0, H.YG * 0.42, 2] }),
    kl(c3 + 0.6, K.calosc, { az: -24, el: 14, dm: 1.18, cel: [0, H.YG * 0.42, 2] }),
  ]
  // etykieta odchodzi od podkładu przy słowie „odklejak”, druga po podziale kadru
  const P2n = (t: number) => SKOK * (1 + 0.94 * k(t, odj + 0.05, odj + 1.1, IO) + 1.0 * k(t, nie2 + 0.05, nie2 + 0.9, IO))
  const zd2 = (n: number, t: number) => (n < 1 ? k(t, c2 + 0.3, c2 + 0.85, IN) : n === 1 ? k(t, PA[0] - 0.5, PA[0] + 0.02, IN) : 0)
  const u2 = ujecie({
    od: c2,
    poza: (d, t) => {
      const c = lot(t, k2)
      odkleja(d, P2n(t), 16, { zdj: (n) => zd2(n, t) })
      led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  tasma.przewin([u1b], u2, c2, [u1a])
  {
    const we = u2.styl
    u2.styl = (t) => { const a = we?.(t); return a || t < PA[0] ? (a ?? null) : { transform: `translateX(${(-480 * DZ(t)).toFixed(2)}px)` } }
    u2.sc = (t) => (t < PA[0] ? null : `M0 0H${W / 2 + 480 + 960 * (1 - DZ(t))}V${HH}H0Z`)
  }
  const u2b = ujecie({
    od: PA[0],
    sc: () => `M480 0H${W}V${HH}H480Z`,
    styl: (t) => ({ transform: `translateX(${(480 + 960 * (1 - DZ(t))).toFixed(2)}px)` }),
    poza: (d, t) => {
      const c = lot(t, k2)
      const p = SKOK * (0.9 + 1.0 * k(t, nie2 + 0.05, nie2 + 0.9, IO))
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: p, druk: 'druk' })
      led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  tasma.para = { od: PA[0], doo: c3 + 0.6, X: (t) => lerp(W + 40, W / 2, DZ(t)) }
  B.podpis('odklejak', [-5.35, MO.drzwi[1], MO.drzwi[2]], odj - 0.04, PA[0] - 0.02, -270, 290)
  B.napis('moduł z przodu drukarki', mod2 - 0.04, PA[0] - 0.02)
  B.napis('z odklejakiem', PA[1] - 0.04, c3 - 0.04, { x: 480, rozm: 56 })
  B.napis('bez odklejaka', nie2 + 0.02, c3 - 0.04, { x: 1440, rozm: 56 })
  B.dz('szum', c2 + 0.5, 0.4)
  B.dz('oderwij', c2 + 0.45, 0.5)
  B.dz('druk', odj + 0.05, 0.35, { dl: 1 })
  B.dz('oderwij', PA[0] - 0.36, 0.5)
  B.dz('wysun', PA[0] + 0.1, 0.7)
  B.dz('druk', nie2 + 0.05, 0.3, { dl: 0.8 })

  // ═════ 3. Sterownik na komputerze: prawdziwe okno, pozycja „Operation Mode” ═════
  const ste = T(3, 'sterownik')
  const ust3 = T(3, 'ustawiony')
  const s4 = S(4)
  const c4 = s4 - 0.1
  const MON: V3 = [64, 0, -8]
  const M = monitorOkien(MON, -0.04)
  const OPER = [18, 385, 523, 491] as const
  const OKNO = { GK420d: 'druk-gk420d', GK420t: 'druk-gk420t', GC420d: 'druk-gc420d', GC420t: 'druk-gc420t' }[H.w as 'GK420d']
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
      odkleja(d, 1.95 * SKOK, 16)
      led(d, 'g')
      d.dod.pokazMonitor(MON, -0.04, { warstwy: t < OKN ? [] : [warstwa(OKNO, DRUK, otworz(t, OKN)), ...(H.t ? [] : [warstwa('druk-termiczny', DRUK, otworz(t, OKN))])] })
      return { kadr: c, ust: swiatlo(c, { cienCel: [24, 10, 0], cienR: 44 }) }
    },
  })
  tasma.przewin([u2, u2b], u3, c3)
  B.napis('sterownik na komputerze', ste - 0.02, T(3, 'sposób') - 0.14, { y: 62 })
  B.napis('sposób odbioru etykiet', T(3, 'sposób') + 0.02, ust3 - 0.1, { y: 62 })
  B.napis('odklejanie (Peel-Off)', ust3 + 0.08, c4 - 0.04, { y: 62 })
  B.N.push({ od: OKN + 0.3, doo: c4, el: (t, c) => <Kursor t={t} od={OKN + 0.3} doo={c4} kadr={c} p={lerp3([CEL[0] + 9, CEL[1] - 9, CEL[2]], [CEL[0] + 3.2, CEL[1] - 0.2, CEL[2]], k(t, OKN + 0.34, KLI - 0.06, IO))} klik={[KLI]} /> })
  B.N.push({ od: KLI + 0.04, doo: c4, el: (t, c) => <Obwod t={t} od={KLI + 0.04} doo={c4} kadr={c} P={M.rogi(DRUK, OPER)} kol={ZOLTE} ods={6} /> })
  B.dz('wysun', OKN + 0.08, 0.6)
  B.dz('klik', KLI, 0.9)

  // ═════ 4. Przycisk wysuwu: wychodzi dziesięć centymetrów etykiet; potem obie etykiety schodzą z podkładu ═════
  const N4 = [T(4, 'naciskaj') + 0.34, T(4, 'przycisk') + 0.36]
  const dzi = T(4, 'dziesięć')
  const zdj = T(4, 'zdejmij')
  const s5 = S(5)
  const c5 = s5 - 0.1
  const LT = 2 * SKOK // długość podkładu za krawędzią od tej sceny
  const X4 = (t: number) => 0.7 + (LT - 0.7) * (0.5 * k(t, N4[0] + 0.06, N4[0] + 0.5, IO) + 0.5 * k(t, N4[1] + 0.12, dzi - 0.1, IO))
  // [początek odrywania, odlot, koniec odlotu]: dalsza etykieta, potem bliższa
  const ZD: [number, number, number][] = [[zdj - 0.12, zdj + 0.2, zdj + 0.62], [zdj + 0.34, zdj + 0.62, zdj + 1.02]]
  const k4: Kl[] = [
    kl(c4, K.panel, { dm: 1.12 }),
    kl(N4[1] - 0.05, K.panel, { dm: 1.0 }),
    od(dzi - 0.1, -40, 30, 1.0, [0, -2.6, 3.2]),
    od(zdj, -32, 31, 0.94, [0, -2.6, 3.2]),
    od(c5 + 0.7, -26, 30, 0.98, [0, -2.4, 3.2]),
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    if (t < ZD[0][0]) przyklejone(d, X4(t), X4(t))
    else {
      odk(d)
      etyk(d, D.wisi, LT)
      d.odciete(0, 0, LT, { T: D.wisi, druk: 'podklad', posuw: LT })
      ZD.forEach(([a, b, e], j) => {
        const f = k(t, b, e, IN)
        if (f >= 1) return
        const [s0, s1] = [LT - (j + 1) * SKOK, LT - j * SKOK]
        const u = k(t, a, b, IO)
        // od wolnego końca do krawędzi: linia odrywania przesuwa się w głąb etykiety
        const gr = lerp(s1, s0 - 0.6, u)
        const Q = u > 0 ? uniesiona(D.wisi, (s) => 0.02 + 0.34 * Math.max(0, s - gr) ** 1.35 * (1 - 0.35 * f)) : uniesiona(D.wisi, () => 0.02)
        d.odciete(1 + j, s0, s1, { T: Q, druk: 'odklejona', posuw: LT, ...(f > 0 ? odlot(f) : {}) })
      })
    }
    led(d, 'g')
    d.wcisnij('feed', Math.max(...N4.map((a) => wcis(t, a))))
    return { kadr: c, ust: swiatlo(c) }
  }
  const u4 = ujecie({ od: c4, poza: p4 })
  tasma.przewin([u3], u4, c4)
  B.napis('naciskaj przycisk wysuwu', T(4, 'naciskaj') - 0.02, N4[1] + 0.12)
  B.napis('10 cm etykiet', dzi - 0.02, zdj - 0.12)
  B.napis('zdejmij etykiety z podkładu', zdj - 0.04, c5 - 0.02)
  B.N.push({
    od: dzi - 0.06,
    doo: zdj - 0.08,
    el: (t, c) => {
      const u = 10 * k(t, dzi - 0.04, T(4, 'centymetrów') + 0.3, IO)
      const X0 = 5.9
      const pt = Array.from({ length: 61 }, (_, i) => naEkran(c, nadDrzwiami((u * i) / 60, X0)))
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, zdj - 0.22, zdj - 0.09) }}>
          <path d={`M${pt.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} fill="none" stroke={ZIEL} strokeWidth={10} strokeLinecap="round" />
          {[0, u].map((s, i) => { const [a, b] = [naEkran(c, nadDrzwiami(s, X0 - 0.7)), naEkran(c, nadDrzwiami(s, X0 + 0.7))]; return <path key={i} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={ZIEL} strokeWidth={10} strokeLinecap="round" /> })}
        </svg>
      )
    },
  })
  N4.forEach((a, i) => { B.dz('klik', a, 0.9); B.dz('druk', a + 0.08, 0.4, { dl: i ? 0.8 : 0.4 }); B.R.push({ i: 'feed', od: a - 0.34, doo: a + 0.3 }) })
  ZD.forEach(([a]) => B.dz('oderwij', a + 0.2, 0.7))

  // ═════ 5. Pusty podkład w górę, drzwiczki odklejaka się otwierają ═════
  const uni = T(5, 'unieś')
  const otw = T(5, 'otwórz')
  const drz = T(5, 'drzwiczki')
  const s6 = S(6)
  const c6 = s6 - 0.12
  const OT5 = (t: number) => k(t, otw + 0.1, drz + 0.42, Easing.bezier(0.45, 0, 0.7, 0.8)) + 0.02 * drga(t, drz + 0.42, 7, 8)
  const k5: Kl[] = [
    // w wersjach d panel z diodą leży tuż nad odklejakiem: niższa kamera zostawia go poza napisem
    ...(H.t ? [od(c5, -34, 22, 1.24, [0, -0.6, 1.8]), od(uni + 0.8, -30, 18, 1.14, [0, -0.2, 1.4])] : [od(c5, -34, 12, 1.0, [0, -3.0, 1.8]), od(uni + 0.8, -30, 12, 1.0, [0, -2.3, 1.4])]),
    od(otw + 0.1, -34, 22, 0.94, [0, -1.0, 1.4]),
    od(drz + 0.6, -38, 30, 0.88, [0, -1.6, 1.8]),
    od(c6 + 0.8, -42, 31, 0.88, [0, -1.6, 1.8]),
  ]
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    odk(d, OT5(t))
    const Q = D.unies(k(t, uni - 0.02, uni + 0.76, IO))
    etyk(d, Q, LT)
    d.odciete(0, 0, LT, { T: Q, druk: 'podklad', posuw: LT })
    led(d, 'g')
    return { kadr: c, ust: swiatlo(c) }
  }
  const u5 = ujecie({ od: c5, poza: p5 })
  tasma.przewin([u4], u5, c5)
  probuj(B, drz + 0.12, c6 - 0.04, 360, 'ld', 34)
  B.napis('unieś pusty podkład', uni - 0.04, otw - 0.12)
  B.napis('otwórz drzwiczki odklejaka', otw - 0.02, c6 - 0.06)
  B.dz('wysun', uni + 0.1, 0.6)
  B.dz('klik', otw + 0.1, 0.8)
  B.dz('pokrywa', drz + 0.38, 0.8)

  // ═════ 6. Podkład między drzwiczki a drukarkę, drzwiczki zamknięte. Pierwszy raz kadr schodzi z podkładu, jeszcze z zacięciem ═════
  const wlo = T(6, 'włóż')
  const dru6 = T(6, 'drukarkę')
  const zam = T(6, 'zamknij')
  const s7 = S(7)
  const c7 = s7 - 0.12
  const ZM = T(6, 'drzwiczki', 2) + 0.34
  const PET = (t: number) => lerp(LT - 0.2, D.luz + 1.6, k(t, wlo + 0.1, dru6 - 0.02, Easing.bezier(0.4, 0, 0.5, 1))) - 1.6 * k(t, dru6 + 0.06, zam - 0.04, IO)
  const OT6 = (t: number) => 1 - 0.94 * k(t, zam - 0.02, ZM - 0.12, IO) - 0.06 * k(t, ZM - 0.1, ZM, IN)
  const k6: Kl[] = [
    od(c6, -52, 24, 1.04, [0, -0.2, 2.0]),
    od(T(6, 'między'), -46, 32, 0.88, [0, -1.5, 1.6]),
    od(dru6 + 0.2, -34, 34, 0.8, [0, -2.4, 1.8]),
    od(ZM, -24, 22, 0.86, [0, -2.2, 1.8]),
    od(c7 + 0.7, -18, 18, 0.88, [0, -2.2, 1.8]),
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    const x = OT6(t)
    odk(d, x)
    const Q = x > 0.995 ? D.wkladana(PET(t), LT) : D.przy(x)
    etyk(d, Q, LT)
    d.odciete(0, 0, LT, { T: Q, druk: 'podklad', posuw: LT })
    led(d, 'g')
    return { kadr: c, ust: swiatlo(c) }
  }
  ujecie({ od: c6, poza: p6 })
  odklej(B, c6, p5, 'ld', { dl: 0.8, zac: 1 })
  B.napis('podkład między drzwiczki a drukarkę', wlo - 0.02, zam - 0.1)
  B.napis('zamknij drzwiczki', zam, c7 - 0.04)
  B.dz('wysun', wlo + 0.3, 0.6)
  B.dz('napiecie', dru6 + 0.2, 0.6)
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
    kl(c7, K.panel, { dm: 1.14 }),
    kl(NA7, K.panel, { dm: 0.98 }),
    od(NA7 + 0.5, -36, 20, 0.9, [0, -2.2, 2]),
    od(MOC - 0.34, -24, 18, 0.82, [0, -2.0, 2.2]),
    kl(MOC + 0.18, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(c8 + 0.4, K.przod, { az: -6, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const h7 = haslo({ tx: 'GOTOWE', ref: lot(c8, k7, { dryf: 0 }), szer: 0.74 })
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    odkleja(d, P7(t), LT + P7(t), { ile: 1 })
    led(d, 'g')
    d.wcisnij('feed', wcis(t, NA7))
    h7(d, c, oknoSlowa(t, MOC + 0.08, c8 + 0.1), '#FFFFFF', { dy: -0.6 * (1 - k(t, MOC + 0.08, MOC + 0.28, OUT)) })
    return c
  }
  ujecie({ od: c7, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } })
  odklej(B, c7, p6, 'pg', { dl: 0.62, zac: 0.35 })
  ujecie({ od: MOC - 0.38, krag: { p: H.LED, dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  tasma.koniec = MOC - 0.3
  B.R.push({ i: 'feed', od: NA7 - 0.5, doo: NA7 + 0.3 })
  B.napis('jedno naciśnięcie', T(7, 'raz') - 0.02, NA7 + 0.3)
  B.napis('etykieta schodzi z podkładu', T(7, 'etykieta') + 0.12, MOC - 0.5)
  B.dz('klik', NA7, 1)
  B.dz('druk', WYJ[0], 0.45, { dl: WYJ[1] - WYJ[0] })
  B.dz('oderwij', T(7, 'odkleja'), 0.8)
  B.dz('uderzenie', MOC + 0.1, 1)

  // ═════ 8. Czyszczenie: krawędź patyczkiem z alkoholem przy otwartych drzwiczkach, potem czujnik suchym patyczkiem ═════
  const dal8 = T(8, 'dalej')
  const pat = T(8, 'patyczkiem')
  const wyc = T(8, 'wyczyść')
  const krw = T(8, 'krawędź')
  const czj = T(8, 'czujnik')
  const s9 = S(9)
  const OT8: [number, number] = [dal8 + 0.02, dal8 + 0.6]
  const C1: [number, number] = [wyc - 0.1, czj - 0.3] // patyczek na krawędzi
  const ZA8: [number, number] = [czj - 0.3, czj + 0.2] // drzwiczki wracają: czujnik jest na nich, u góry
  const C3: [number, number] = [czj + 0.52, s9 - 0.3]
  const naCz: V3 = [0, MO.czujnik[1] - KR[1], MO.czujnik[2] - KR[2]]
  const k8: Kl[] = [
    od(c8, -30, 20, 1.0, [0, -2.2, 1.6]),
    od(OT8[1], -24, 30, 0.86, [0, -2.0, 1.4]),
    od(C1[0], -16, 34, 0.58, [0.3, -0.6, 0.6]),
    od(C1[1], -8, 36, 0.56, [1.2, -0.6, 0.6]),
    od(C3[0], -12, 40, 0.42, [0, naCz[1] - 0.1, naCz[2]]),
    od(s9 + 0.4, -14, 40, 0.42, [0, naCz[1] - 0.1, naCz[2]]),
  ]
  const na8 = NACHYL[H.odm]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    const w = wlasne(d, H)
    odk(d, (k(t, ...OT8, Easing.bezier(0.45, 0, 0.7, 0.8)) + 0.02 * drga(t, OT8[1], 7, 8)) * (1 - k(t, ...ZA8, IO)))
    etyk(d, D.et, 0, -1.6)
    led(d, 'g')
    // pierwszy patyczek: krawędź od lewej do prawej; drugi, suchy: okienko czujnika kółkami
    const x1 = lerp(-5.3, 5.5, k(t, ...C1, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
    w.krawedz.forEach((m) => (m.visible = m.userData.x > (t < C1[0] ? -9 : x1)))
    w.pyl.forEach((m, i) => {
      const q = m.userData.r * (1 - k(t, C3[0] + 0.05 + i * 0.05, C3[0] + 0.2 + i * 0.05))
      m.visible = q > 0.003
      m.scale.set(q, 0.012, q)
    })
    const f = 11 * Math.max(0, t - C3[0])
    const A: V3 = [x1 + 0.14 * Math.sin(t * 24) * k(t, C1[0], C1[0] + 0.2), KR[1] + 0.3, KR[2] + 0.06]
    const O: V3 = [(H.gk ? 0.2 : 0.42) * Math.cos(f), MO.czujnik[1] + 0.34 * Math.cos(na8) - 0.13 * Math.sin(f) * Math.sin(na8), MO.czujnik[2] + 0.34 * Math.sin(na8) + 0.13 * Math.sin(f) * Math.cos(na8)]
    const drugi = t > (C1[1] + C3[0]) / 2
    const [p, a, b] = drugi ? [O, C3[0], C3[1]] : [A, C1[0], C1[1]]
    const wj = 1 - k(t, a - 0.4, a, OUT) + k(t, b, b + 0.4, IN)
    d.patyczek.visible = wj < 1
    d.patyczek.position.set(p[0] + 18 * wj, p[1] + 13 * wj ** 0.7, p[2] + 9 * wj)
    d.patyczek.rotation.set(-0.72, 0.62, 0, 'YXZ')
    return { kadr: c, ust: swiatlo(c) }
  }
  ujecie({ od: c8, krag: { p: KR, dl: 0.36 }, poza: p8 })
  B.napis('patyczek z alkoholem', pat - 0.02, czj - 0.12)
  B.podpis('krawędź', [-3.4, KR[1], KR[2]], krw - 0.04, C1[1] + 0.04, -140, -260)
  B.napis('suchy patyczek', czj + 0.3, s9 - 0.08)
  B.podpis('czujnik', MO.czujnik, czj + 0.16, s9 - 0.1, -430, -190)
  B.dz('klik', OT8[0], 0.7)
  B.dz('pokrywa', OT8[1] - 0.04, 0.7)
  B.dz('pokrywa', ZA8[1] - 0.06, 0.6)
  for (const a of [C1[0], C1[0] + 0.5, C3[0], C3[0] + 0.45]) B.dz('wysun', a, 0.35)

  // ═════ 9. Etykieta zabrana od razu; drukarka czeka na zabranie, dopiero potem drukuje następną ═════
  const zab = T(9, 'zabieraj')
  const ety = T(9, 'etykietę')
  const raz = T(9, 'razu')
  const cze = T(9, 'czeka')
  const dop = T(9, 'dopiero')
  const dru9 = T(9, 'drukuje')
  const s10 = S(10)
  // kolejne etykiety: [początek wyjścia, koniec, zabranie]
  const E9: [number, number, number][] = [[s9 - 0.5, zab + 0.08, zab + 0.4], [ety + 0.1, raz - 0.08, raz + 0.06], [raz + 0.5, cze - 0.02, dop + 0.02], [dru9 - 0.06, dru9 + 0.5, Infinity]]
  const k9: Kl[] = [
    od(s9, -40, 24, 0.9, [0, -1.2, 2.4]),
    od(cze, -32, 26, 0.76, [0, -0.9, 2.4]),
    od(dop, -28, 26, 0.72, [0, -0.9, 2.4]),
    od(s10 + 0.3, -24, 20, 0.86, [0, -1.2, 2.2]),
  ]
  B.ujecie({
    od: s9,
    krag: { p: MO.czujnik, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      const p = E9.reduce((s, [a, b]) => s + SKOK * k(t, a, b, IO), 0)
      odkleja(d, p, 18, { zdj: (n) => (E9[n] ? k(t, E9[n][2], E9[n][2] + 0.5, IN) : 0) })
      led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('zabieraj każdą etykietę', zab - 0.04, cze - 0.34)
  B.napis('drukarka czeka na zabranie', cze - 0.3, dop + 0.2)
  B.podpis('czujnik pod etykietą', [1.6, MO.czujnik[1] + 0.5, MO.czujnik[2] + 0.4], cze + 0.06, dop - 0.02, 440, -120)
  B.napis('następna etykieta', dru9 - 0.04, s10 - 0.06)
  E9.forEach(([a, b, z]) => { B.dz('druk', a, 0.35, { dl: b - a }); if (z < 1e3) B.dz('oderwij', z + 0.05, 0.7) })

  // ═════ 10. Etykieta znowu idzie z podkładem w dół; moduł i czujnik; plansza serwisu ═════
  const nie10 = T(10, 'nie')
  const mod = T(10, 'moduł')
  const czu = T(10, 'czujnik')
  const zgl = T(10, 'zgłoś')
  const ZA10 = nie10 + 0.02
  const k10: Kl[] = [
    od(s10, -36, 20, 0.86, [0, -1.4, 1.8]),
    od(ZA10 + 0.3, -30, 20, 0.92, [0, -2.4, 2.4]),
    od(mod + 0.1, -26, 22, 0.92, [0, -2.4, 2.4]),
    od(czu + 0.1, -18, 34, 0.56, [0, naCz[1] - 0.3, naCz[2]]),
    od(zgl + 0.1, -14, 36, 0.52, [0, naCz[1] - 0.3, naCz[2]]),
  ]
  const kE = katyToru(D.et)
  const kZ = katyToru(D.zam)
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    // przód etykiety unosi się w szczelinie nad drzwiczkami, wraca na podkład, a dopiero potem schodzi z nim pod drzwiczki i wychodzi
    // na dole nieodklejona; taśma rusza, gdy etykieta już leży, inaczej przecięłaby drzwiczki
    const p = 0.2 + 0.5 * k(t, s10 - 0.05, s10 + 0.3, IO) + 10.6 * k(t, ZA10 - 0.06, mod + 0.55, IO)
    const od1 = 0.6 * k(t, s10 + 0.08, s10 + 0.36, IO) * (1 - k(t, ZA10 - 0.24, ZA10 - 0.06, IO))
    odk(d)
    etyk(d, D.zam, p, od1 > 0.004 ? 0 : p)
    d.odciete(0, od1 > 0.004 ? 0 : p, 18, { T: D.zam, druk: 'podklad', posuw: p })
    if (od1 > 0.004) d.odciete(1, 0, p, { T: zKatow(D.zam, (s) => lerp(kZ(s), kE(s), od1), 6), druk: 'odklejona', posuw: p })
    led(d, 'g')
    return c
  }
  B.ujecie({ od: s10, krag: { p: KR, dl: 0.34 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZA10, krag: { p: KR, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.podpis('moduł', [4.6, MO.drzwi[1], MO.drzwi[2]], mod - 0.04, czu - 0.12, 330, -60)
  B.podpis('czujnik', MO.czujnik, czu + 0.02, zgl - 0.12, 330, -200)
  B.napis('etykieta zostaje na podkładzie', nie10 + 0.24, czu - 0.14)
  B.napis('naprawa w serwisie', T(10, 'wymaga') - 0.04, zgl - 0.12)
  B.dz('druk', s10 + 0.05, 0.35, { dl: mod - s10 + 0.3 })
  B.dz('uderzenie', ZA10 + 0.1, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, {
    ...q,
    p: MO.czujnik,
    reszta: (d, t) => {
      const p = SKOK * k(t, q.ad - 0.1, q.ad + 0.8, IO)
      odk(d)
      etyk(d, D.zam, p, 0, 'adres')
      d.odciete(0, 0, 16, { T: D.zam, druk: 'podklad', posuw: p })
      if (p > 0.2) d.odciete(1, 0, p, { T: D.et, druk: 'adres', posuw: p })
    },
  })
  return q
}

export const Gk420dNieOdklejaEtykiet = utworzFilm('GK420d', film, ['druk-gk420d', 'druk-termiczny'])
export const Gk420tNieOdklejaEtykiet = utworzFilm('GK420t', film, ['druk-gk420t'])
export const Gc420dNieOdklejaEtykiet = utworzFilm('GC420d', film, ['druk-gc420d', 'druk-termiczny'])
export const Gc420tNieOdklejaEtykiet = utworzFilm('GC420t', film, ['druk-gc420t'])
