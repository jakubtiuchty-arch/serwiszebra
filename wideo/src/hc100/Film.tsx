import React from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Plotno, useZasoby } from './Zasoby'
import {
  OPASKA_DL,
  POMARANCZ,
  S_PANEL,
  W,
  WYLOT,
  ZIELEN,
  ZOLTY,
  naProfilu,
  obrysSvg,
  zwis,
  type Drukarka,
} from './model'
import { naEkran, type Kadr, type Ustawienia, type V3 } from './silnik'

// Film o naprawie drukarki opasek Zebra HC100. Motyw: świecący pierścień wokół przycisków (jego kolor otwiera każdy
// problem i rośnie w przejście do następnej sceny) oraz biała opaska, która zacina się, jest obcinana, blednie
// i na końcu drukuje adres serwisu. Fakty: HC100 User Guide 61207L-003 i filmy Zebry. Chwile akcji = słowa lektora.

export type Hc100Dane = { koniec: number; sceny: { od: number; do: number; tekst: string; tekstOd?: number; tekstDo?: number }[] }
export type Hc100Slowa = { sceny: { s: string; t: number }[][] }
export type Hc100Props = { dane: Hc100Dane; slowa: Hc100Slowa; lektor: string | null; muzyka: string | null; probki?: number; skala?: number }

const KAT = 'serwis-hc100/'
const TLO = '#E4E9EC'
const STOL = '#55616D' // ciemny blat: biała opaska musi się odcinać
const TUSZ = '#13202B'
const SZARY = '#5B6873'
const FONT = 'InterHC, Inter, Helvetica, Arial, sans-serif'

// ───────────────────────── czas i krzywe ─────────────────────────

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const lerp = (a: number, b: number, x: number) => a + (b - a) * x
type E = (x: number) => number
const IO = Easing.inOut(Easing.cubic)
const OUT = Easing.out(Easing.poly(4))
const IN = Easing.in(Easing.poly(3))
const k = (t: number, a: number, b: number, e: E = IO) => e(clamp01((t - a) / (b - a)))
const impuls = (t: number, a: number, d = 0.3) => (t < a || t > a + d ? 0 : Math.sin((Math.PI * (t - a)) / d))
const drga = (t: number, a: number, f = 9, tl = 7) => (t < a ? 0 : Math.sin((t - a) * 2 * Math.PI * f) * Math.exp(-(t - a) * tl))
/** miganie ok. 1,4 razy na sekundę, od chwili t0, z miękkimi zboczami */
const miga = (t: number, t0: number, okres = 0.72) => {
  const f = (((t - t0) % okres) + okres) % okres
  return Math.min(k(f, 0, 0.05), 1 - k(f, okres * 0.55, okres * 0.55 + 0.08))
}

// kamera na orbicie: az = kąt od przodu w stronę +x, el = wysokość, d = odległość od celu
type Klucz = { t: number; az: number; el: number; d: number; cel: V3; fov?: number; so?: number; dy?: number; e?: E }
const PAN = naProfilu(S_PANEL)
const P_EL = (Math.atan2(PAN.ny, PAN.nz) * 180) / Math.PI
const P_CEL: V3 = [0, PAN.y, PAN.z]
const kamera = (t: number, kl: Klucz[], dryf = 1): Kadr => {
  let i = 0
  while (i < kl.length - 1 && t >= kl[i + 1].t) i++
  const a = kl[i]
  const b = kl[Math.min(i + 1, kl.length - 1)]
  const x = a === b ? 0 : k(t, a.t, b.t, b.e ?? IO)
  const az = ((lerp(a.az, b.az, x) + 0.55 * dryf * Math.sin(t * 0.55)) * Math.PI) / 180
  const el = ((lerp(a.el, b.el, x) + 0.35 * dryf * Math.sin(t * 0.43 + 1)) * Math.PI) / 180
  const d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), x)) * (1 - 0.006 * dryf * Math.sin(t * 0.37))
  const cel = [0, 1, 2].map((j) => lerp(a.cel[j], b.cel[j], x)) as V3
  return {
    poz: [cel[0] + d * Math.sin(az) * Math.cos(el), cel[1] + d * Math.sin(el), cel[2] + d * Math.cos(az) * Math.cos(el)],
    cel,
    fov: lerp(a.fov ?? 26, b.fov ?? 26, x),
    soczewka: lerp(a.so ?? 0, b.so ?? 0, x),
    dy: lerp(a.dy ?? 0.11, b.dy ?? 0.11, x),
  }
}

type Tf = (scena: number, slowo: string, n?: number) => number
type Ujecie = { od: number; poza: (d: Drukarka, t: number) => { kadr: Kadr; ust: Ustawienia }; wejscie?: { kolor: string; z?: [number, number, number] } }

const LEWE: V3 = [-20, 46, 36]
const PRAWE: V3 = [18, 46, 38]
const ust = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: TLO, klucz: PRAWE, ...p })
const zgas = { kolor: POMARANCZ, moc: 0 }

// ───────────────────────── ujęcia ─────────────────────────

const ujecia = (T: Tf, S: (n: number) => number): Ujecie[] => {
  // 1 — opaska drukuje się i staje, pierścień zmienia się z zielonego na migający pomarańczowy
  const STOP = T(1, 'miga') - 0.06
  const dlOpaski = (t: number) => {
    const v = 5.1 // cm/s: 2 cale na sekundę, tyle drukuje HC100 opaski szpitalne
    return 2.6 + v * Math.min(t, STOP) - 0.25 * impuls(t, STOP, 0.16)
  }
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      d.opaska.ustaw(dlOpaski(t), zwis(WYLOT.z, WYLOT.y, 0.05 + 0.02 * drga(t, STOP, 7, 6)), 0)
      if (t < STOP) d.lampy({ kolor: ZIELEN, moc: 1, wir: t * 1.25 }, zgas)
      else {
        const m = miga(t, STOP)
        d.lampy({ kolor: POMARANCZ, moc: m }, { kolor: POMARANCZ, moc: m })
      }
      d.g.position.x = 0.05 * drga(t, STOP, 11, 9)
      return {
        kadr: kamera(t, [
          { t: -0.5, az: 62, el: 20, d: 17, cel: [0, 11.3, 14.2], fov: 30, so: 0.22, dy: 0 },
          { t: 0.75, az: 60, el: 21, d: 21, cel: [0, 11.1, 14.6], fov: 30, so: 0.2, dy: 0, e: Easing.linear },
          { t: STOP - 0.1, az: 50, el: 23, d: 68, cel: [0, 8.2, 4.6], so: 0, e: IO },
          { t: S(2), az: 45, el: 25, d: 64, cel: [0, 8.6, 4.4] },
        ]),
        ust: ust(),
      }
    },
  }
  // 2a — odczyt pierścienia: najazd na panel
  const ZIEL = T(2, 'zielony') - 0.05
  const LED = T(2, 'pomarańczowa') - 0.05
  const u2: Ujecie = {
    od: S(2),
    poza: (d, t) => {
      const m = miga(t, STOP)
      const g = k(t, ZIEL, ZIEL + 0.12)
      if (t < ZIEL) d.lampy({ kolor: POMARANCZ, moc: m * (1 - g) }, { kolor: POMARANCZ, moc: m * (1 - g) })
      else d.lampy({ kolor: ZIELEN, moc: 1, wypel: k(t, ZIEL, ZIEL + 0.42, OUT) * 1.03 }, { kolor: POMARANCZ, moc: k(t, LED, LED + 0.1) })
      return {
        kadr: kamera(t, [
          { t: S(2) - 0.4, az: 34, el: 33, d: 44, cel: [0, 11, 6] },
          { t: S(2) + 0.95, az: 0, el: P_EL, d: 22, cel: [0, PAN.y - 0.15, PAN.z], fov: 24, dy: 0.05, e: OUT },
          { t: LED - 0.2, az: 0, el: P_EL, d: 21, cel: [0, PAN.y - 0.1, PAN.z], fov: 24, dy: 0.05, e: Easing.linear },
          { t: LED + 0.5, az: 0, el: P_EL + 3, d: 15.5, cel: [0, PAN.y + 0.75, PAN.z - 1.0], fov: 24, dy: 0.1, e: OUT },
          { t: 20, az: 0, el: P_EL + 3, d: 14, cel: [0, PAN.y + 0.75, PAN.z - 1.0], fov: 24, dy: 0.1, e: Easing.linear },
        ]),
        ust: ust({ klucz: [8, 50, 34] }),
      }
    },
  }
  // sama kaseta w powietrzu; gora = przesunięcie
  const samaKaseta = (d: Drukarka, poz: V3, obrY: number, pelna: number, obrX = 0) => {
    d.tylko(d.kaseta)
    d.ustawKasete(0, true, pelna)
    d.kaseta.position.set(...poz)
    d.kaseta.rotation.set(obrX, obrY, 0)
  }
  // 2b — okienko kasety: ostatnie opaski
  const KAS2 = 10.5
  const u2b: Ujecie = {
    od: KAS2,
    poza: (d, t) => {
      samaKaseta(d, [0, 14.2, 0], lerp(0.12, -0.05, k(t, KAS2, 13.2, OUT)), lerp(1, 0.13, k(t, KAS2 + 0.1, T(2, 'dwudziestu') + 0.1, IO)))
      return {
        kadr: kamera(t, [
          { t: KAS2, az: -70, el: 12, d: 52, cel: [0, 8.2, 0] },
          { t: 13.2, az: -80, el: 9, d: 42, cel: [0, 8.2, -0.4], e: OUT },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  // 3 — miga i dioda, i pierścień: wysuń kasetę, zajrzyj w okienko, włóż nową
  const WYS = T(3, 'wysuwania') + 0.1
  const WYJ = T(3, 'wyjmij')
  const NOWA = T(3, 'włóż') - 0.1
  const KLIK3 = 21.62
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      const m = miga(t, S(3) - 0.1)
      d.wcisnij(impuls(t, WYS, 0.34))
      const gora = 1.1 * k(t, WYS + 0.1, WYS + 0.3, OUT) + 14.6 * k(t, WYJ, WYJ + 0.85, IO)
      if (t < NOWA) {
        d.ustawKasete(gora, true, 0.001)
        d.kaseta.position.x = -3.2 * k(t, WYJ + 0.35, WYJ + 1.1) - 26 * k(t, NOWA - 0.26, NOWA, IN)
        d.kaseta.rotation.y = -0.1 * k(t, WYJ + 0.4, WYJ + 1.2)
      } else {
        // pusta zniknęła z kadru, nowa wchodzi z drugiej strony, opada i zatrzaskuje się
        d.ustawKasete(lerp(15.2, 0, k(t, NOWA + 0.06, KLIK3, Easing.in(Easing.poly(1.6)))), true, 1)
        d.kaseta.position.x = lerp(22, 0, k(t, NOWA, NOWA + 0.28, OUT))
      }
      d.g.position.y = -0.12 * impuls(t, KLIK3, 0.14)
      const ok = k(t, KLIK3, KLIK3 + 0.08)
      if (ok > 0.5) d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      else d.lampy({ kolor: POMARANCZ, moc: m }, { kolor: POMARANCZ, moc: m })
      return {
        kadr: kamera(t, [
          { t: S(3), az: 0, el: P_EL + 2, d: 18.5, cel: [0, PAN.y + 0.45, PAN.z - 0.5], fov: 24, dy: 0.08 },
          { t: T(3, 'to') - 0.25, az: -3, el: P_EL + 1, d: 16.5, cel: [0, PAN.y + 0.45, PAN.z - 0.5], fov: 24, dy: 0.09, e: Easing.linear },
          { t: T(3, 'kłopot') + 0.2, az: -27, el: 32, d: 50, cel: [0, 13, 5], dy: 0.235, e: IO },
          { t: WYS, az: -26, el: 32, d: 48, cel: [0, 13.0, 5.2], dy: 0.24, e: Easing.linear },
          { t: WYJ + 0.95, az: -62, el: 14, d: 60, cel: [-1, 23.5, 1], e: IO },
          { t: T(3, 'boku') + 0.25, az: -70, el: 9, d: 43, cel: [-2.8, 25.2, 0], e: IO },
          { t: NOWA, az: -68, el: 10, d: 44, cel: [-2.6, 25, 0], e: Easing.linear },
          { t: NOWA + 0.12, az: -67, el: 11, d: 48, cel: [-2.0, 24, 0.2], dy: 0.15, e: Easing.linear },
          { t: KLIK3 + 0.3, az: -40, el: 26, d: 66, cel: [0, 10.5, 2], e: OUT },
          { t: 23, az: -37, el: 27, d: 64, cel: [0, 10.5, 2], e: OUT },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  // 4a — opaski są: pełne okienko
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      samaKaseta(d, [0, 14.2, 0], lerp(-0.2, 0.1, k(t, S(4) - 0.2, 24, OUT)), 1)
      return {
        kadr: kamera(t, [
          { t: S(4) - 0.2, az: -86, el: 8, d: 42, cel: [0, 8.2, -0.6] },
          { t: 24, az: -70, el: 11, d: 46, cel: [0, 8.2, -0.3], e: OUT },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  // 4b — tył: wyłącz i odłącz zasilacz
  const TYL = 23.5
  const ODL = T(4, 'odłącz')
  const u4b: Ujecie = {
    od: TYL,
    poza: (d, t) => {
      d.wtyk.visible = true
      const x = k(t, ODL + 0.08, ODL + 0.55, Easing.inOut(Easing.poly(3)))
      d.wtyk.position.set(-3.4 - 1.2 * x, 3.2 + 0.1 * x, -12.2 - 6.5 * x)
      d.wlacznik.position.z = -12.2 - 0.16 * k(t, T(4, 'wyłącz') + 0.08, T(4, 'wyłącz') + 0.16) + 0.12 * impuls(t, T(4, 'wyłącz'), 0.16)
      d.wtyk.rotation.y = 0.12 * x
      const z = 1 - k(t, T(4, 'wyłącz') + 0.1, T(4, 'wyłącz') + 0.25)
      d.lampy({ kolor: POMARANCZ, moc: z }, zgas)
      return {
        kadr: kamera(t, [
          { t: TYL, az: -152, el: 22, d: 62, cel: [-1.5, 7.5, -9], dy: 0.12 },
          { t: 25.6, az: -160, el: 18, d: 54, cel: [-2.6, 7.2, -12], dy: 0.13, e: OUT },
        ]),
        ust: ust({ klucz: [-28, 44, -34] }),
      }
    },
  }
  const ruchPat = (t: number, t0: number, f: number) => Math.sin((t - t0) * 2 * Math.PI * f)
  // 4c — złote styki z tyłu kasety
  const STYK = 25.5
  const GNI = 29.0
  const u4c: Ujecie = {
    od: STYK,
    poza: (d, t) => {
      samaKaseta(d, [-6, 1.95, 0], 0, 1)
      d.kaseta.rotation.set(0, 0, Math.PI / 2)
      d.patyczek.visible = true
      const we = k(t, STYK + 0.1, STYK + 0.6, OUT)
      const tr = k(t, STYK + 0.55, STYK + 0.85)
      d.patyczek.position.set(lerp(-3, 2.5 + 0.7 * ruchPat(t, STYK + 0.6, 1.5) * tr, we), lerp(8, 1.6, we), lerp(-12, -6.65, we))
      d.patyczek.rotation.set(-0.75, 0, -1.02)
      return {
        kadr: kamera(t, [
          { t: STYK, az: 160, el: 24, d: 36, cel: [0.6, 1.6, -5], so: 0.1, dy: 0.1 },
          { t: 27.2, az: 172, el: 19, d: 25, cel: [1.6, 1.9, -6], so: 0.12, dy: 0.13, e: OUT },
          { t: 29.4, az: 176, el: 18, d: 23, cel: [1.9, 1.9, -6], so: 0.12, dy: 0.13, e: Easing.linear },
        ]),
        ust: ust({ klucz: [18, 44, -36] }),
      }
    },
  }
  // 4d — piny w gnieździe, tylko góra-dół
  const u4d: Ujecie = {
    od: GNI,
    poza: (d, t) => {
      d.ustawKasete(0, false)
      d.lampy({ kolor: ZIELEN, moc: 0 }, zgas)
      d.patyczek.visible = true
      const we = k(t, GNI, GNI + 0.55, OUT)
      const f = 1.15
      const s = k(t, GNI + 0.5, GNI + 0.8) * ruchPat(t, GNI + 0.8, f)
      d.patyczek.position.set(lerp(1.5, 0.05, we), lerp(12, 5.95 + 0.72 * s, we), lerp(-5, -9.1, we))
      d.patyczek.rotation.set(0.62, 0, -0.1)
      return {
        kadr: kamera(t, [
          { t: GNI, az: 5, el: 60, d: 46, cel: [0, 12, -4], so: 0.1 },
          { t: GNI + 1.2, az: 3, el: 54, d: 29, cel: [0, 8.2, -7.6], so: 0.1, dy: 0.1, e: OUT },
          { t: 33.6, az: -3, el: 53, d: 25.5, cel: [0, 8.0, -7.8], so: 0.1, dy: 0.1, e: Easing.linear },
        ], 0.6),
        ust: ust({ klucz: [3, 60, 26], ekspozycja: 1.18 }),
      }
    },
  }
  // 5 — pierścień wiruje: oderwij gotową opaskę
  const ODE = T(5, 'gotową')
  const u5: Ujecie = {
    od: S(5),
    wejscie: { kolor: POMARANCZ, z: [960, 560, 0.45] },
    poza: (d, t) => {
      const zz = zwis(WYLOT.z, WYLOT.y, 0.02 + 0.015 * Math.sin(t * 2.3))
      const ode = k(t, ODE + 0.05, ODE + 0.75, IN)
      const nap = k(t, ODE - 0.28, ODE + 0.05)
      if (ode <= 0) d.opaska.ustaw(13.4, (u) => [zz(u)[0] + 0.02 * nap * u, zz(u)[1] - 0.004 * nap * u * u], 0)
      else {
        // oderwana: odlatuje w lewo i w dół, obracając się
        const a = -0.9 * ode
        const [z0, y0] = [WYLOT.z + 0.35, WYLOT.y]
        d.kawalek.ustaw(13.0, (u) => {
          const [z, y] = zz(u + 0.4)
          const dz = z - z0
          const dy = y - y0
          return [z0 + dz * Math.cos(a) - dy * Math.sin(a) + 17 * ode, y0 + dz * Math.sin(a) + dy * Math.cos(a) - 9 * ode * ode + 1.2 * impuls(t, ODE + 0.05, 0.5)]
        }, 0)
        d.kawalek.siatka.position.x = 4 * ode
      }
      if (ode <= 0) d.kawalek.siatka.position.x = 0
      const ZN = T(5, 'spróbuj') + 0.12
      d.wcisnij(impuls(t, ZN, 0.32))
      d.ustawKasete(7.6 * k(t, ZN + 0.14, ZN + 0.75, OUT))
      if (t < ODE + 0.35) d.lampy({ kolor: POMARANCZ, moc: 1, wir: t * 1.1 }, zgas)
      else d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(5) - 0.2, az: 0, el: P_EL, d: 18.5, cel: P_CEL, fov: 24, dy: 0.05 },
          { t: T(5, 'oderwij') - 0.2, az: 4, el: P_EL - 2, d: 21, cel: P_CEL, fov: 24, dy: 0.05, e: Easing.linear },
          { t: ODE - 0.12, az: 48, el: 22, d: 66, cel: [0, 8.6, 6.2], e: IO },
          { t: ODE + 1.1, az: 45, el: 23, d: 67, cel: [0, 9.2, 5], e: Easing.linear },
          { t: 38.5, az: 38, el: 23, d: 80, cel: [0, 11.4, 2], dy: 0.13, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  // 6 — opaska wystaje z kasety: nie ciągnij, obetnij równo, włóż z powrotem
  const CIA = T(6, 'ciągnij')
  const TNIJ = T(6, 'równo') + 0.06
  const WRA = T(6, 'włóż') - 0.1
  const KLIK6 = T(6, 'powrotem') + 0.22
  const u6: Ujecie = {
    od: S(6),
    poza: (d, t) => {
      const wra = k(t, WRA, KLIK6, IO)
      d.ustawKasete(0)
      const yS = d.kaseta.position.y
      const szar = 0.55 * impuls(t, CIA - 0.05, 0.28) + 0.75 * impuls(t, CIA + 0.28, 0.3)
      d.kaseta.position.set(0, yS + 17 * (1 - wra), d.kaseta.position.z + szar * 0.6)
      d.kaseta.rotation.x = 0.1017 * wra - 0.02 * szar
      const g0 = 30 * (1 - k(t, WRA - 0.25, WRA + 0.45, OUT))
      d.g.position.y = -g0
      d.kaseta.position.y += g0
      // opaska w układzie kasety: wylot (z 6.05, y -4.2)
      const zw = zwis(5.9, -4.2, 0.12 + 0.02 * Math.sin(t * 2.1), 0.03, 0.0042)
      if (t < TNIJ) d.opaskaK.ustaw(7.4 + szar * 0.5, (u) => [zw(u)[0], lerp(zw(u)[1], -4.2 + 0.03 * u, clamp01(szar * 1.4))], 0, 'pusta')
      else {
        d.opaskaK.ustaw(0.28, (u) => [5.9 + u, -4.2], 7, 'pusta')
        const q = t - TNIJ
        if (q < 1.2) {
          const yk = d.kaseta.position.y
          const zk = d.kaseta.position.z
          d.kawalek.ustaw(7.1, (u) => {
            const [z, y] = zw(u + 0.3)
            const a = -1.5 * q
            const dz = z - 9.6
            const dy = y + 4.6
            return [zk + 9.6 + dz * Math.cos(a) - dy * Math.sin(a) + 2.2 * q, yk - 4.6 + dz * Math.sin(a) + dy * Math.cos(a) + 1.5 * q - 46 * q * q]
          }, 0, 'pusta')
          d.kawalek.siatka.position.set(0, 0, 0)
        }
      }
      // nożyczki wchodzą z prawej strony kadru
      const no = k(t, T(6, 'obetnij') - 0.15, TNIJ - 0.12, OUT)
      const nw = k(t, TNIJ + 0.14, TNIJ + 0.6, IN)
      if (no > 0 && nw < 1) {
        d.nozyczki.visible = true
        const roz = lerp(0.42, 0.03, k(t, TNIJ - 0.16, TNIJ + 0.02, IN))
        d.ostrza[0].rotation.z = -roz
        d.ostrza[1].rotation.z = roz
        d.nozyczki.position.set(lerp(-17, -4.9, no) - 13 * nw, d.kaseta.position.y - 4.2 - 1.5 * (1 - no), d.kaseta.position.z + 6.5 + 1.5 * (1 - no))
        d.nozyczki.rotation.set(0, 0, -Math.PI / 2)
      }
      d.g.position.y += -0.12 * impuls(t, KLIK6, 0.14)
      const m = miga(t, S(6))
      if (t < KLIK6) d.lampy({ kolor: POMARANCZ, moc: m }, { kolor: POMARANCZ, moc: m })
      else d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(6), az: -50, el: 16, d: 52, cel: [0, 26.4, 3.6] },
          { t: CIA - 0.2, az: -54, el: 14, d: 47, cel: [0, 26.4, 4.2], e: OUT },
          { t: T(6, 'obetnij') - 0.1, az: -54, el: 14, d: 47, cel: [0, 26.4, 4.2] },
          { t: TNIJ - 0.14, az: -24, el: 18, d: 40, cel: [-1.6, 27.2, 5.2], dy: 0.14, e: IO },
          { t: WRA - 0.05, az: -22, el: 18, d: 41, cel: [-1.4, 27.0, 5.0], dy: 0.14, e: Easing.linear },
          { t: KLIK6 + 0.1, az: -30, el: 27, d: 66, cel: [0, 10.5, 2], e: IO },
          { t: 47, az: -28, el: 28, d: 65, cel: [0, 10.5, 2], e: OUT },
        ]),
        ust: ust({ klucz: LEWE, podloga: t > WRA }),
      }
    },
  }
  // 7 — kaseta nie wychodzi: wyłącz, włącz, naciśnij jeszcze raz
  const OFF = T(7, 'wyłącz') + 0.1
  const ON = T(7, 'włącz') + 0.1
  const ZNOW = T(7, 'wysuwanie')
  const u7: Ujecie = {
    od: S(7),
    poza: (d, t) => {
      const p1 = S(7) + 0.35
      d.wcisnij(impuls(t, p1, 0.3) + impuls(t, ZNOW, 0.34))
      d.ustawKasete(0.5 * Math.max(0, drga(t, p1 + 0.12, 5, 4.5)) + 0.45 * Math.max(0, drga(t, ZNOW + 0.14, 5, 4.5)))
      d.kaseta.rotation.z = 0.012 * drga(t, p1 + 0.12, 8, 4) + 0.012 * drga(t, ZNOW + 0.14, 8, 4)
      const gasnie = k(t, OFF, OFF + 0.12)
      if (t < ON) d.lampy({ kolor: ZIELEN, moc: 1 - gasnie }, zgas)
      else {
        // test po włączeniu: panel przechodzi przez kolory, potem gotowość
        const q = t - ON
        const kol = q < 0.24 ? ZIELEN : q < 0.48 ? ZOLTY : q < 0.74 ? POMARANCZ : ZIELEN
        d.lampy({ kolor: kol, moc: q < 0.74 ? 0.95 : 1, wypel: q < 0.74 ? 1.1 : k(q, 0.74, 1.1, OUT) * 1.03 }, { kolor: POMARANCZ, moc: q > 0.48 && q < 0.74 ? 1 : 0 })
      }
      return {
        kadr: kamera(t, [
          { t: S(7), az: 26, el: 31, d: 54, cel: [0, 13, 5], dy: 0.21 },
          { t: OFF - 0.1, az: 22, el: 32, d: 50, cel: [0, 13, 5], dy: 0.23, e: OUT },
          { t: ZNOW - 0.2, az: 17, el: 33, d: 48, cel: [0, 13.2, 5.2], dy: 0.25, e: Easing.linear },
          { t: S(8) + 0.2, az: 8, el: 37, d: 42, cel: [0, 13.6, 5.8], dy: 0.2, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  // 8a — przytrzymaj 6 sekund: pierścień jest stoperem
  const WCI = T(8, 'przytrzymaj') + 0.12
  const MIG = T(8, 'migać') - 0.05
  const PUS = T(8, 'puść') + 0.1
  const licz = (t: number) => 6 * clamp01((t - WCI) / (MIG - WCI))
  const OTW = 56.5
  const u8: Ujecie = {
    od: S(8),
    poza: (d, t) => {
      d.wcisnij(k(t, WCI - 0.08, WCI) - k(t, PUS, PUS + 0.12))
      const s = licz(t)
      if (t < WCI) d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      else if (s < 2) d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      else if (t < MIG) d.lampy({ kolor: ZOLTY, moc: 1 }, zgas)
      else d.lampy({ kolor: ZOLTY, moc: miga(t, MIG, 0.3) }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(8) - 0.3, az: 7, el: 38, d: 40, cel: [0, 13.6, 5.8], dy: 0.18 },
          { t: WCI, az: 0, el: P_EL, d: 19.5, cel: [0, PAN.y + 0.2, PAN.z], fov: 24, dy: 0.06, e: OUT },
          { t: OTW, az: 0, el: P_EL, d: 16.5, cel: [0, PAN.y + 0.15, PAN.z], fov: 24, dy: 0.07, e: Easing.linear },
        ]),
        ust: ust({ klucz: [8, 50, 34] }),
      }
    },
  }
  // 8b — otwórz pokrywę (oba przyciski z boków) i uwolnij opaskę
  const POK = T(8, 'pokrywę') - 0.02
  const UWO = T(8, 'uwolnij')
  const u8b: Ujecie = {
    od: OTW,
    poza: (d, t) => {
      d.lampy({ kolor: ZOLTY, moc: t < OTW + 0.35 ? miga(t, MIG, 0.3) : 0 }, zgas)
      const w = impuls(t, POK - 0.3, 0.42)
      d.przyciskiBok.forEach((p, i) => (p.position.x = (i ? -1 : 1) * (W / 2 - 0.22 * w)))
      d.pokrywa.rotation.x = -1.12 * k(t, POK, POK + 0.5, OUT) - 0.03 * drga(t, POK + 0.42, 4, 6)
      d.ustawKasete(1.6 * k(t, POK + 0.1, POK + 0.5, OUT) + 0.9 * k(t, UWO + 0.1, UWO + 0.8, IO))
      // opaska leżąca na wałku: unosi się i schodzi do przodu
      const u = k(t, UWO, UWO + 0.75, IO)
      d.opaska.ustaw(
        lerp(7.4, 9.5, u),
        (q) => {
          const z = 6.0 + q + 3.5 * u
          const gr = 11.72 + 0.28 * Math.sin(q * 0.9) * (1 - u) + 4.2 * u * Math.sin(Math.min(1, q / 8) * Math.PI * 0.55) + 0.5 * u
          return [z, gr - 0.05 * Math.max(0, q - 5) ** 2]
        },
        0,
        'dobra'
      )
      return {
        kadr: kamera(t, [
          { t: OTW, az: 40, el: 24, d: 60, cel: [0, 11.5, 6] },
          { t: POK + 0.55, az: 33, el: 30, d: 52, cel: [0, 12.6, 6.4], dy: 0.17, e: IO },
          { t: 59.2, az: 27, el: 32, d: 50, cel: [0, 12.8, 6.8], dy: 0.19, e: Easing.linear },
        ]),
        ust: ust(),
      }
    },
  }
  // płaska opaska na stole, widok prosto z góry; s = położenie krawędzi wiodącej (cm w prawo od środka kadru)
  const stol = (d: Drukarka, lewa: number, wzor: 'dobra' | 'blada' | 'ucieta') => {
    d.tylko(d.opaska.siatka)
    // krawędź wiodąca po lewej: w układzie kamery prawo = -z (patrzymy od strony +x)
    d.opaska.ustaw(OPASKA_DL, (u) => [-(lewa + OPASKA_DL) + u, 0.16 + 0.05 * Math.sin(u * 0.35)], 0, wzor)
  }
  const ZGORY = (d: number, dz = 0, dx = 0): Klucz => ({ t: 0, az: 90, el: 74, d, cel: [dx, 0, dz] })
  // 9a — blady wydruk
  const u9: Ujecie = {
    od: S(9),
    poza: (d, t) => {
      stol(d, lerp(-3.5, -7.4, k(t, S(9) - 0.3, 61.2, OUT)), 'blada')
      return {
        kadr: kamera(t, [
          { ...ZGORY(22), t: S(9), dy: 0.06 },
          { ...ZGORY(18.5), t: 61.5, el: 71, dy: 0.06, e: Easing.linear },
        ]),
        ust: ust({ klucz: [10, 46, 26], tlo: STOL }),
      }
    },
  }
  // 9b — czyszczenie kartą
  const CZY = 60.5
  const WYK = T(9, 'wyjmij')
  const WYL = T(9, 'wyłącz')
  const KAR = T(9, 'wsuń')
  const ZAM = T(9, 'zamknij')
  const TRZ = T(9, 'trzymając')
  const WLA = T(9, 'włącz') + 0.12
  const RUS = T(9, 'karta', 1) + 0.12
  // tor karty: z gniazda kasety, pod głowicą, do szczeliny i dalej na zewnątrz
  const torKarty = (() => {
    const zz = zwis(12.3, 11.36, -0.04, 0.02, 0.003)
    const p: [number, number][] = []
    const A: [number, number][] = [[-9.5, 25.5], [-3.6, 18.6], [0.8, 14.2], [5.6, 12.3], [9.5, 11.75], [12.3, 11.36]]
    for (let i = 0; i < A.length - 1; i++)
      for (let j = 0; j < 30; j++) {
        const g = (n: 0 | 1) => {
          const a = A[Math.max(0, i - 1)][n]
          const b = A[i][n]
          const c = A[i + 1][n]
          const e = A[Math.min(A.length - 1, i + 2)][n]
          const x = j / 30
          return 0.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - e) * x * x + (3 * b - a - 3 * c + e) * x * x * x)
        }
        p.push([g(0), g(1)])
      }
    const s = [0]
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
    const L = s[s.length - 1]
    return {
      L,
      f: (u: number): [number, number] => {
        if (u >= L) return zz(u - L)
        let i = 0
        while (i < p.length - 2 && s[i + 1] < u) i++
        const x = clamp01((u - s[i]) / Math.max(1e-6, s[i + 1] - s[i]))
        return [lerp(p[i][0], p[i + 1][0], x), lerp(p[i][1], p[i + 1][1], x)]
      },
    }
  })()
  const DL_K = 15
  const u9b: Ujecie = {
    od: CZY,
    poza: (d, t) => {
      const otw = 1 - k(t, ZAM + 0.05, ZAM + 0.42, IN)
      d.pokrywa.rotation.x = -1.12 * otw - 0.02 * drga(t, ZAM + 0.42, 9, 10)
      const wyj = k(t, WYK + 0.02, WYK + 0.75, IN)
      d.ustawKasete(13 * k(t, WYK + 0.02, WYK + 0.45, OUT) + 6 * wyj, t < WYK + 0.76)
      d.kaseta.position.x = 44 * wyj
      const zasil = 1 - k(t, WYL + 0.15, WYL + 0.27)
      const wl = k(t, WLA, WLA + 0.1)
      d.wcisnij(k(t, TRZ + 0.1, TRZ + 0.25) - k(t, RUS + 0.1, RUS + 0.25))
      if (wl <= 0) d.lampy({ kolor: POMARANCZ, moc: zasil }, zgas)
      else {
        // jak w filmie Zebry (hc100-07cleaning): chwilę żółty, potem pomarańczowy, a gdy karta ruszy – wirujący zielony
        if (t < RUS) d.lampy({ kolor: t < WLA + 0.35 ? ZOLTY : POMARANCZ, moc: 1 }, zgas)
        else d.lampy({ kolor: ZIELEN, moc: 1, wir: t * 1.25 }, zgas)
      }
      // karta: 6 mm wystaje z przodu, po starcie wyjeżdża przez szczelinę
      const we = k(t, KAR, KAR + 0.95, OUT)
      const ru = 4.5 * Math.max(0, t - RUS) + 3 * Math.max(0, t - RUS) ** 2
      if (we > 0) {
        const tyl = torKarty.L + 0.6 - DL_K - 13 * (1 - we) + ru
        d.kawalek.siatka.position.set(0, 0, 0)
        d.kawalek.ustaw(DL_K, (u) => {
          const s = tyl + u
          if (s >= 0) return torKarty.f(s)
          const a = torKarty.f(0)
          const b = torKarty.f(0.3)
          const L = Math.hypot(b[0] - a[0], b[1] - a[1])
          return [a[0] + ((b[0] - a[0]) / L) * s, a[1] + ((b[1] - a[1]) / L) * s]
        }, 4, 'pusta')
      }
      return {
        kadr: kamera(t, [
          { t: CZY, az: 14, el: 32, d: 48, cel: [0, 12.2, 8], so: 0.06, dy: 0.24 },
          { t: WYK - 0.05, az: 18, el: 32, d: 46, cel: [0, 12.2, 8], so: 0.06, dy: 0.25, e: Easing.linear },
          { t: WYL + 0.2, az: 34, el: 28, d: 62, cel: [0, 12.2, 3.6], dy: 0.15, e: IO },
          { t: ZAM, az: 30, el: 31, d: 57, cel: [0, 12.8, 4.2], dy: 0.19, e: Easing.linear },
          { t: TRZ + 0.25, az: 16, el: 33, d: 49, cel: [0, 13, 5.4], dy: 0.24, e: IO },
          { t: WLA + 0.4, az: 14, el: 33, d: 48, cel: [0, 13, 5.6], dy: 0.24, e: Easing.linear },
          { t: RUS + 0.35, az: 44, el: 22, d: 60, cel: [0, 9.6, 8], e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  // 10 — pierwsze 2,5 cm zostaje puste; projekt trzeba odsunąć
  const PRZ = T(10, 'przesuń') + 0.1
  const u10: Ujecie = {
    od: S(10),
    poza: (d, t) => {
      const zly = lerp(0.5, -1.35, k(t, T(10, 'opaski') - 0.1, T(10, 'drukuje') + 0.1))
      d.przesunProjekt(lerp(zly, 2.54 + 0.35, k(t, PRZ, PRZ + 0.75, Easing.inOut(Easing.poly(4)))))
      stol(d, lerp(-5.6, -7.9, k(t, S(10) - 0.2, 71.6, OUT)), 'ucieta')
      return { kadr: kamera(t, [{ ...ZGORY(25), t: S(10), el: 89, dy: 0.02 }, { ...ZGORY(23), t: 77.2, el: 89, dy: 0.02, e: Easing.linear }], 0), ust: ust({ klucz: [10, 46, 26], tlo: STOL }) }
    },
  }
  // 11 — stały pomarańczowy: poczekaj (cień wędruje po stole)
  const CZE = T(11, 'poczekaj')
  const u11: Ujecie = {
    od: S(11),
    wejscie: { kolor: POMARANCZ, z: [1000, 560, 0.5] },
    poza: (d, t) => {
      const c = k(t, CZE - 0.05, S(12) - 0.25, Easing.inOut(Easing.poly(2)))
      const got = k(t, S(12) - 0.55, S(12) - 0.4)
      if (got > 0.5) d.lampy({ kolor: ZIELEN, moc: 1 }, zgas)
      else d.lampy({ kolor: POMARANCZ, moc: 1 }, zgas)
      const a = lerp(-62, 62, c) * (Math.PI / 180)
      return {
        kadr: kamera(t, [
          { t: S(11) - 0.2, az: -14, el: 32, d: 49, cel: [0, 13, 5], dy: 0.24 },
          { t: T(11, 'głowica') - 0.1, az: -20, el: 31, d: 56, cel: [0, 11.5, 4], dy: 0.2, e: OUT },
          { t: CZE, az: -24, el: 27, d: 76, cel: [0, 8.4, 1], e: IO },
          { t: S(12), az: -26, el: 27, d: 74, cel: [0, 8.4, 1], e: Easing.linear },
        ]),
        ust: ust({ klucz: [48 * Math.sin(a), 30 + 14 * Math.cos(a), 34 * Math.cos(a) + 8], cien: 0.5 }),
      }
    },
  }
  // 12 — co psuje się w środku: czytnik kasety, głowica, płyta główna
  const GLO = T(12, 'głowica')
  const DRU = T(12, 'drukarka')
  const WTE = T(12, 'wtedy')
  const u12: Ujecie = {
    od: S(12),
    wejscie: { kolor: ZIELEN },
    poza: (d, t) => {
      const x = k(t, S(12) - 0.1, S(12) + 0.5) - k(t, WTE + 0.05, WTE + 0.75)
      d.przezrocz(lerp(1, 0.13, x))
      d.ustawKasete(0, false)
      const wroc = 1 - k(t, WTE, WTE + 0.6, IO)
      const a = k(t, S(12) + 0.15, S(12) + 0.75, OUT) * wroc
      const b = k(t, GLO - 0.1, GLO + 0.5, OUT) * wroc
      const c = k(t, DRU - 0.15, DRU + 0.5, OUT) * wroc
      d.czesci.plyta.visible = true
      d.czesci.czytnik.position.set(0, 6.35 + 13.6 * a, -9.6 + 3 * a)
      d.czesci.czytnik.scale.setScalar(1 + 0.7 * a)
      d.czesci.glowica.position.set(0, 12.25 + 8.5 * b, 8.35)
      d.czesci.glowica.rotation.x = lerp(0.22, 0.75, b)
      d.czesci.plyta.position.set(0, 1.6 + 1.2 * c, 17.5 * c)
      d.czesci.plyta.rotation.x = 0.35 * c
      d.lampy({ kolor: ZIELEN, moc: wroc < 0.5 ? 1 : 0 }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(12) - 0.2, az: 40, el: 23, d: 66, cel: [0, 11, 0] },
          { t: GLO - 0.1, az: 35, el: 20, d: 64, cel: [0, 12.2, 0], dy: 0.13, e: OUT },
          { t: DRU, az: 42, el: 22, d: 70, cel: [0, 11.5, 3], dy: 0.13, e: IO },
          { t: WTE, az: 46, el: 23, d: 76, cel: [0, 9.8, 6], dy: 0.13, e: IO },
          { t: S(13), az: 40, el: 21, d: 68, cel: [0, 8.8, 2], e: IO },
        ]),
        ust: ust({ cien: lerp(0.42, 0.3, x) }),
      }
    },
  }
  // 13 — opaska z adresem; lewa połowa kadru zostaje pusta (elementy końcowe YouTube)
  const DRA = T(13, 'zgłoś') + 0.1
  const u13: Ujecie = {
    od: S(13),
    poza: (d, t) => {
      const dl = Math.min(12.6, 5.1 * Math.max(0, t - DRA))
      const st = DRA + 12.6 / 5.1
      d.opaska.ustaw(dl, zwis(WYLOT.z, WYLOT.y, 0.06 + 0.012 * drga(t, st, 3, 3)), 0, 'adres')
      d.lampy({ kolor: ZIELEN, moc: 1, wir: t > DRA && t < st ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(13) - 0.2, az: 40, el: 21, d: 68, cel: [0, 8.8, 2] },
          { t: T(13, 'zgłoś'), az: 47, el: 19, d: 86, cel: [-11.2, 9.6, 14.0], dy: 0.075, e: IO },
          { t: st + 0.3, az: 48, el: 18.5, d: 87, cel: [-11.4, 9.6, 14.2], dy: 0.075, e: Easing.linear },
          { t: 120, az: 48, el: 18.5, d: 87, cel: [-11.4, 9.6, 14.2], dy: 0.075 },
        ], 1 - k(t, st, st + 1)),
        ust: ust(),
      }
    },
  }
  return [u1, u2, u2b, u3, u4, u4b, u4c, u4d, u5, u6, u7, u8, u8b, u9, u9b, u10, u11, u12, u13]
}

// ───────────────────────── napisy ─────────────────────────

type Grupa = { tx: string; od: number }
type Linia = { od: number; doo: number; y?: number; x?: number; rozm?: number; grupy: Grupa[]; b?: 1 }

/** Jedna linia: wszystkie słowa mają od razu ostateczne miejsce, kolejne grupy wyostrzają się na swoim słowie. */
const Napis: React.FC<{ l: Linia; t: number }> = ({ l, t }) => {
  if (t < l.od - 0.02 || t > l.doo + 0.2) return null
  const wy = k(t, l.doo - 0.02, l.doo + 0.14, IN)
  return (
    <div
      style={{
        position: 'absolute',
        left: (l.x ?? 960) - 900,
        width: 1800,
        top: l.y ?? 78,
        textAlign: 'center',
        fontFamily: FONT,
        fontSize: l.rozm ?? 72,
        fontWeight: 600,
        letterSpacing: '-0.022em',
        lineHeight: 1.2,
        color: l.b ? '#FFFFFF' : TUSZ,
        whiteSpace: 'pre',
        opacity: 1 - wy,
        transform: `translateY(${-14 * wy}px)`,
      }}
    >
      {l.grupy.map((g, i) => {
        const x = k(t, g.od - 0.04, g.od + 0.2, OUT)
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: t < g.od - 0.04 ? 0 : lerp(0.35, 1, x),
              transform: `translateY(${(1 - x) * 16}px)`,
              filter: x < 1 ? `blur(${(1 - x) * 5}px)` : undefined,
              color: undefined,
            }}
          >
            {g.tx}
          </span>
        )
      })}
    </div>
  )
}

// ───────────────────────── dźwięk ─────────────────────────

const glosnoscMuzyki = (t: number, dane: Hc100Dane) => {
  let g = 0.6
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    const x = Math.min(k(t, od - 0.22, od), 1 - k(t, doo, doo + 0.3))
    g = Math.min(g, lerp(0.6, 0.27, x))
  }
  return g * (1 - k(t, dane.koniec - 1.2, dane.koniec))
}
/** atak = gdzie w pliku jest uderzenie; ma trafić dokładnie w chwilę t */
const Dz: React.FC<{ plik: string; t: number; atak: number; g: number; fps: number; dl?: number; od?: number; tempo?: number }> = ({ plik, t, atak, g, fps, dl, od = 0, tempo = 1 }) => {
  const start = t - (atak - od) / tempo
  const przyciecie = Math.max(0, -start) + 0
  return (
    <Sequence from={Math.round(Math.max(0, start) * fps)} durationInFrames={dl ? Math.round(dl * fps) : undefined} layout="none">
      <Audio src={staticFile(KAT + 'dzwieki/' + plik)} startFrom={Math.round((od + przyciecie) * fps)} volume={g} playbackRate={tempo} />
    </Sequence>
  )
}

// ───────────────────────── całość ─────────────────────────

const IRIS = 0.5

export const Hc100Film: React.FC<Hc100Props> = ({ dane, slowa, lektor, muzyka, probki = 20, skala = 1 }) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const plan = useZasoby()
  const t = frame / fps
  const T: Tf = (scena, slowo, n = 1) => {
    const l = slowa.sceny[scena - 1].filter((w) => w.s === slowo)
    if (l.length < n) throw new Error(`Brak słowa „${slowo}” (${n}) w scenie ${scena}`)
    return l[n - 1].t
  }
  const S = (n: number) => dane.sceny[n - 1].od
  const U = ujecia(T, S)
  // ujęcie bieżące; przy wejściu pierścieniem nowe ujęcie rośnie w obrysie panelu jeszcze przed cięciem
  let i = U.length - 1
  while (i > 0 && t < U[i].od) i--
  const nast = U[i + 1]
  const irisT = nast?.wejscie ? clamp01((t - (nast.od - IRIS * 0.62)) / IRIS) : 0
  const wcz = U[i].wejscie ? clamp01((t - (U[i].od - IRIS * 0.62)) / IRIS) : 1
  const wIris = irisT > 0 ? { p: irisT, u: nast!, pod: U[i] } : wcz < 1 ? { p: wcz, u: U[i], pod: U[i - 1] } : null
  const baza = wIris ? wIris.pod : U[i]

  const STOPER_OD = T(8, 'przytrzymaj') + 0.12
  const STOPER_DO = T(8, 'migać') - 0.05
  const sek = Math.min(6, Math.floor(6 * clamp01((t - STOPER_OD) / (STOPER_DO - STOPER_OD)) + 0.02))

  const L: Linia[] = [
    { od: T(1, 'zebra'), doo: 4.4, grupy: [{ tx: 'Zebra HC100', od: T(1, 'zebra') }, { tx: ' miga', od: T(1, 'miga') }, { tx: ' i nie drukuje', od: T(1, 'nie') }] },
    { b: 1, od: T(2, 'pierścień'), doo: T(2, 'zielony') - 0.16, grupy: [{ tx: 'Sprawdź', od: T(2, 'pierścień') }, { tx: ' kolor pierścienia', od: T(2, 'pierścień') + 0.16 }] },
    { b: 1, od: T(2, 'zielony'), doo: T(2, 'pomarańczowa') - 0.14, grupy: [{ tx: 'Zielony:', od: T(2, 'zielony') }, { tx: ' gotowa do pracy', od: T(2, 'drukarka') }] },
    { b: 1, od: T(2, 'pomarańczowa'), doo: 10.42, grupy: [{ tx: 'Pomarańczowa dioda:', od: T(2, 'pomarańczowa') }] },
    { od: 10.56, doo: 12.86, grupy: [{ tx: 'Zostało', od: 10.56 }, { tx: ' ok. 20 opasek', od: T(2, 'zostało') }] },
    { b: 1, od: T(3, 'miga'), doo: T(3, 'to') - 0.16, grupy: [{ tx: 'Miga dioda', od: T(3, 'miga') }, { tx: ' i pierścień?', od: T(3, 'pierścień') }] },
    { od: T(3, 'kłopot') + 0.12, doo: T(3, 'naciśnij') - 0.14, grupy: [{ tx: 'Kłopot z kasetą', od: T(3, 'kłopot') + 0.12 }] },
    { od: T(3, 'naciśnij'), doo: T(3, 'zajrzyj') - 0.12, grupy: [{ tx: 'Wysuń kasetę', od: T(3, 'naciśnij') }] },
    { od: T(3, 'zajrzyj'), doo: 21.9, grupy: [{ tx: 'Okienko puste?', od: T(3, 'zajrzyj') }, { tx: ' Włóż nową', od: T(3, 'włóż') }] },
    { od: T(4, 'są'), doo: 23.42, grupy: [{ tx: 'Opaski są?', od: T(4, 'są') }] },
    { od: T(4, 'wyłącz'), doo: 25.4, grupy: [{ tx: 'Wyłącz', od: T(4, 'wyłącz') }, { tx: ' i odłącz zasilacz', od: T(4, 'odłącz') }] },
    { od: T(4, 'przetrzyj'), doo: 28.9, grupy: [{ tx: 'Przetrzyj styki', od: T(4, 'przetrzyj') }, { tx: ' alkoholem IPA min. 90%', od: T(4, 'alkoholem') }] },
    { b: 1, od: T(4, 'w', 3), doo: 32.86, grupy: [{ tx: 'W gnieździe', od: T(4, 'w', 3) }, { tx: ' tylko góra–dół', od: T(4, 'tylko') }] },
    { b: 1, od: T(5, 'pierścień'), doo: T(5, 'oderwij') - 0.12, grupy: [{ tx: 'Wiruje', od: T(5, 'pierścień') }, { tx: ' na pomarańczowo?', od: T(5, 'na') }] },
    { od: T(5, 'oderwij'), doo: 38.36, grupy: [{ tx: 'Oderwij', od: T(5, 'oderwij') }, { tx: ' gotową opaskę', od: T(5, 'gotową') }] },
    { od: T(6, 'opaska'), doo: T(6, 'nigdy') - 0.12, grupy: [{ tx: 'Opaska wystaje', od: T(6, 'opaska') }, { tx: ' z kasety?', od: T(6, 'samej') }] },
    { od: T(6, 'nigdy'), doo: T(6, 'obetnij') - 0.12, grupy: [{ tx: 'Nie ciągnij,', od: T(6, 'nigdy') }, { tx: ' uszkodzisz kasetę', od: T(6, 'uszkodzisz') }] },
    { od: T(6, 'obetnij'), doo: 45.86, grupy: [{ tx: 'Obetnij równo', od: T(6, 'obetnij') }, { tx: ' i włóż z powrotem', od: T(6, 'włóż') }] },
    { od: T(7, 'kaseta'), doo: T(7, 'wyłącz') - 0.12, grupy: [{ tx: 'Kaseta nie wychodzi?', od: T(7, 'kaseta') }] },
    { od: T(7, 'wyłącz'), doo: T(7, 'naciśnij') - 0.12, grupy: [{ tx: 'Wyłącz', od: T(7, 'wyłącz') }, { tx: ' i włącz', od: T(7, 'włącz') }] },
    { od: T(7, 'naciśnij'), doo: 50.86, grupy: [{ tx: 'Naciśnij jeszcze raz', od: T(7, 'naciśnij') }] },
    { b: 1, od: T(8, 'puść'), doo: 56.42, grupy: [{ tx: 'Miga na żółto? Puść', od: T(8, 'puść') }] },
    { od: T(8, 'otwórz'), doo: 58.86, grupy: [{ tx: 'Otwórz pokrywę', od: T(8, 'otwórz') }, { tx: ' i uwolnij opaskę', od: T(8, 'uwolnij') }] },
    { b: 1, od: T(9, 'wydruk'), doo: T(9, 'czas') - 0.1, grupy: [{ tx: 'Wydruk blady?', od: T(9, 'wydruk') }] },
    { od: T(9, 'czas'), doo: T(9, 'wyjmij') - 0.12, grupy: [{ tx: 'Wyczyść głowicę', od: T(9, 'wyczyścić') - 0.1 }] },
    { od: T(9, 'wyjmij'), doo: T(9, 'wsuń') - 0.12, grupy: [{ tx: 'Wyjmij kasetę', od: T(9, 'wyjmij') }, { tx: ' i wyłącz', od: T(9, 'wyłącz') }] },
    { od: T(9, 'wsuń'), doo: T(9, 'trzymając') - 0.12, grupy: [{ tx: 'Karta czyszcząca', od: T(9, 'wsuń') }, { tx: ' 61332M', od: T(9, 'czyszczącą') }] },
    { od: T(9, 'trzymając'), doo: T(9, 'puść') - 0.12, grupy: [{ tx: 'Trzymaj wysuwanie', od: T(9, 'trzymając') }, { tx: ' i włącz', od: T(9, 'włącz') }] },
    { od: T(9, 'puść'), doo: 69.9, grupy: [{ tx: 'Puść,', od: T(9, 'puść') }, { tx: ' gdy karta ruszy', od: T(9, 'gdy') }] },
    { b: 1, od: T(10, 'brakuje'), doo: T(10, 'na') - 0.1, grupy: [{ tx: 'Brakuje początku tekstu?', od: T(10, 'brakuje') }] },
    { b: 1, od: T(10, 'na'), doo: T(10, 'przesuń') - 0.12, grupy: [{ tx: 'Pierwsze 2,5 cm', od: T(10, 'na') }, { tx: ' zostaje puste', od: T(10, 'nie') }] },
    { b: 1, od: T(10, 'przesuń'), doo: 76.7, grupy: [{ tx: 'Przesuń projekt', od: T(10, 'przesuń') }] },
    { od: T(11, 'pierścień'), doo: T(11, 'głowica') - 0.1, grupy: [{ tx: 'Świeci', od: T(11, 'świeci') }, { tx: ' bez przerwy?', od: T(11, 'bez') }] },
    { od: T(11, 'głowica'), doo: T(11, 'poczekaj') - 0.12, grupy: [{ tx: 'Zła temperatura', od: T(11, 'głowica') }, { tx: ' głowicy lub silnika', od: T(11, 'silnik') }] },
    { od: T(11, 'poczekaj'), doo: 83.2, grupy: [{ tx: 'Poczekaj kilka minut', od: T(11, 'poczekaj') }] },
    { od: T(12, 'nie'), doo: T(12, 'głowica') - 0.1, grupy: [{ tx: 'Nie działa żadna kaseta', od: T(12, 'nie') }] },
    { od: T(12, 'głowica'), doo: T(12, 'drukarka') - 0.14, grupy: [{ tx: 'Zużyta głowica', od: T(12, 'głowica') }] },
    { od: T(12, 'drukarka'), doo: T(12, 'wtedy') - 0.1, grupy: [{ tx: 'Brak reakcji na włącznik', od: T(12, 'drukarka') }] },
    { od: T(12, 'wtedy'), doo: 89.9, grupy: [{ tx: 'Tu potrzebny jest serwis', od: T(12, 'wtedy') }] },
    { od: T(13, 'zebra'), doo: T(13, 'ale') - 0.06, grupy: [{ tx: 'Zebra zakończyła', od: T(13, 'zebra') }, { tx: ' wsparcie HC100', od: T(13, 'wsparcie') }] },
    { od: T(13, 'nadal') - 0.12, doo: T(13, 'zgłoś') - 0.12, grupy: [{ tx: 'My nadal ją naprawiamy', od: T(13, 'nadal') - 0.12 }] },
  ]

  // 10: strefa bez druku (2,5 cm) zaznaczona na opasce
  const u10 = U.find((u) => u.od === S(10))!
  const strefa = () => {
    if (!plan || t < T(10, 'na') - 0.1 || t > S(11) + 0.1) return null
    const kadr = u10.poza(plan.d, t).kadr
    const lewa = lerp(-5.6, -7.9, k(t, S(10) - 0.2, 71.6, OUT))
    const A = naEkran(kadr, [-1.27, 0.16, -lewa])
    const B = naEkran(kadr, [1.27, 0.16, -lewa - 2.54])
    const p = k(t, T(10, 'na'), T(10, 'na') + 0.45, OUT)
    const zn = k(t, T(10, 'krawędzi') + 0.5, T(10, 'krawędzi') + 0.7)
    const w = (B[0] - A[0]) * p
    return (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - zn }}>
        <defs>
          <pattern id="kr" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="9" height="22" fill={POMARANCZ} opacity="0.8" />
          </pattern>
        </defs>
        <rect x={A[0]} y={A[1]} width={w} height={B[1] - A[1]} fill="url(#kr)" />
        <g stroke="#fff" strokeWidth={4} strokeLinecap="round">
          <line x1={A[0]} x2={A[0]} y1={B[1] + 34} y2={B[1] + 74} />
          <line x1={A[0] + w} x2={A[0] + w} y1={B[1] + 34} y2={B[1] + 74} />
          <line x1={A[0]} x2={A[0] + w} y1={B[1] + 54} y2={B[1] + 54} />
        </g>
        <text x={A[0] + (B[0] - A[0]) / 2} y={B[1] + 132} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={50} fill="#fff" opacity={k(t, T(10, 'dwóch'), T(10, 'dwóch') + 0.2)}>
          2,5 cm
        </text>
      </svg>
    )
  }

  // przejście pierścieniem: obrys panelu rośnie z miejsca, gdzie pierścień jest w kończącym się ujęciu
  const iris = () => {
    if (!wIris || !plan) return null
    const kadr = wIris.pod.poza(plan.d, t).kadr
    const z = wIris.u.wejscie!.z
    const c = z ? [z[0], z[1]] : naEkran(kadr, P_CEL)
    const l = naEkran(kadr, [-3.175, PAN.y, PAN.z])
    const r = naEkran(kadr, [3.175, PAN.y, PAN.z])
    const s0 = z ? z[2] : Math.hypot(r[0] - l[0], r[1] - l[1]) / 336
    const cx = lerp(c[0], 960, wIris.p)
    const cy = lerp(c[1], 540, wIris.p)
    const s = Math.exp(lerp(Math.log(s0), Math.log(8.6), k(wIris.p, 0, 1, Easing.in(Easing.poly(1.9)))))
    const pas = lerp(1.0, 1.22, k(wIris.p, 0, 0.6))
    return { cx, cy, s, pas }
  }
  const ir = iris()
  const opK = T(13, 'zgłoś')

  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && <Plotno plan={plan} t={t} poza={baza.poza} probki={probki} skala={skala} />}
      {plan && strefa()}
      {L.map((l, j) => (
        <Napis key={j} l={l} t={t} />
      ))}
      {/* stoper przy przytrzymaniu przycisku */}
      {t > T(8, 'nadal') && t < T(8, 'puść') - 0.1 && (
        <Napis
          t={t}
          l={{
            b: 1,
            od: T(8, 'nadal'),
            doo: T(8, 'puść') - 0.14,
            grupy: t < T(8, 'przytrzymaj') - 0.1 ? [{ tx: 'Nadal nic?', od: T(8, 'nadal') }] : [{ tx: `Przytrzymaj: ${sek} s`, od: T(8, 'przytrzymaj') }],
          }}
        />
      )}
      {/* plansza końcowa: prawa połowa, lewa wolna na elementy YouTube */}
      {t > opK - 0.1 && (
        <div style={{ position: 'absolute', left: 1010, top: 92, width: 830 }}>
          <div style={{ fontSize: 80, fontWeight: 700, letterSpacing: '-0.025em', color: TUSZ, opacity: k(t, T(13, 'serwis') - 0.05, T(13, 'serwis') + 0.2), transform: `translateY(${(1 - k(t, T(13, 'serwis') - 0.05, T(13, 'serwis') + 0.25, OUT)) * 18}px)` }}>serwis-zebry.pl</div>
          <div style={{ marginTop: 14, fontSize: 36, fontWeight: 500, color: SZARY, opacity: k(t, T(13, 'link') - 0.05, T(13, 'link') + 0.2) }}>Link masz w opisie ↓</div>
        </div>
      )}
      {t > opK - 0.1 && (
        <div style={{ position: 'absolute', right: 70, bottom: 34, display: 'flex', alignItems: 'center', gap: 18, opacity: k(t, T(13, 'link') - 0.1, T(13, 'link') + 0.2) }}>
          <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 46, height: 46 }} />
          <span style={{ fontSize: 26, fontWeight: 600, color: TUSZ }}>TAKMA Autoryzowany Serwis</span>
          <div style={{ width: 2, height: 34, background: 'rgba(19,32,43,.18)' }} />
          <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 54 }} />
        </div>
      )}
      {wIris && ir && plan && (
        <>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={obrysSvg(0)} transform={`translate(${ir.cx} ${ir.cy}) scale(${ir.s * ir.pas})`} fill={wIris.u.wejscie!.kolor} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, clipPath: 'url(#iris)' }}>
            <svg width={0} height={0} style={{ position: 'absolute' }}>
              <clipPath id="iris" clipPathUnits="userSpaceOnUse">
                <path d={obrysSvg(13)} transform={`translate(${ir.cx} ${ir.cy}) scale(${ir.s})`} />
              </clipPath>
            </svg>
            <Plotno plan={plan} t={t} poza={wIris.u.poza} probki={probki} skala={skala} />
          </div>
        </>
      )}
      {lektor && <Audio src={staticFile(lektor)} />}
      {muzyka && <Audio src={staticFile(muzyka)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />}
      <Dzwieki T={T} S={S} fps={fps} />
    </AbsoluteFill>
  )
}

const Dzwieki: React.FC<{ T: Tf; S: (n: number) => number; fps: number }> = ({ T, S, fps }) => {
  const klik = (t: number, g = 0.5) => <Dz key={`k${t}`} plik="klik.mp3" t={t} atak={0.03} g={g * 3.4} fps={fps} dl={0.6} />
  const DRA = T(13, 'zgłoś') + 0.1
  return (
    <>
      <Dz plik="druk.mp3" t={0} atak={0} od={0.1} g={0.5} fps={fps} dl={1.35} />
      <Dz plik="druk.mp3" t={1.28} atak={0.1} od={0.1} g={0.5} fps={fps} dl={T(1, 'miga') - 0.06 - 1.28} />
      <Dz plik="pokrywa.mp3" t={T(1, 'miga') - 0.04} atak={0.23} g={0.4} fps={fps} />
      {klik(T(3, 'wysuwania') + 0.2)}
      <Dz plik="wysun.mp3" t={T(3, 'wysuwania') + 0.3} atak={0.13} g={0.6} fps={fps} />
      <Dz plik="kaseta.mp3" t={21.62} atak={0.48} g={0.75} fps={fps} dl={1.1} />
      {klik(T(4, 'wyłącz') + 0.12, 0.45)}
      <Dz plik="wysun.mp3" t={T(4, 'odłącz') + 0.2} atak={0.13} g={0.5} fps={fps} />
      <Dz plik="szum.mp3" t={S(5) - 0.06} atak={0.29} g={0.34} fps={fps} dl={1} />
      <Dz plik="oderwij.mp3" t={T(5, 'gotową') + 0.07} atak={0.39} g={0.85} fps={fps} />
      {klik(T(5, 'spróbuj') + 0.2)}
      <Dz plik="wysun.mp3" t={T(5, 'spróbuj') + 0.32} atak={0.13} g={0.5} fps={fps} />
      <Dz plik="nozyczki.mp3" t={T(6, 'równo') + 0.07} atak={0.47} g={0.95} fps={fps} />
      <Dz plik="kaseta.mp3" t={T(6, 'powrotem') + 0.22} atak={0.48} g={0.7} fps={fps} dl={1.1} />
      {klik(S(7) + 0.45)}
      {klik(T(7, 'wyłącz') + 0.12, 0.4)}
      {klik(T(7, 'włącz') + 0.12, 0.4)}
      {klik(T(7, 'wysuwanie') + 0.12)}
      {klik(T(8, 'przytrzymaj') + 0.1, 0.6)}
      {klik(T(8, 'puść') + 0.12, 0.45)}
      <Dz plik="pokrywa.mp3" t={T(8, 'pokrywę')} atak={0.23} g={1.5} fps={fps} />
      <Dz plik="szum.mp3" t={S(9) + 0.05} atak={0.29} g={0.22} fps={fps} dl={1} />
      <Dz plik="wysun.mp3" t={T(9, 'wyjmij') + 0.15} atak={0.13} g={0.5} fps={fps} />
      {klik(T(9, 'wyłącz') + 0.17, 0.4)}
      <Dz plik="pokrywa.mp3" t={T(9, 'zamknij') + 0.43} atak={0.23} g={1.6} fps={fps} />
      {klik(T(9, 'trzymając') + 0.2, 0.5)}
      {klik(T(9, 'włącz') + 0.12, 0.4)}
      <Dz plik="druk.mp3" t={T(9, 'karta') + 0.12} atak={0.1} od={0.1} g={0.42} fps={fps} dl={0.75} />
      <Dz plik="szum.mp3" t={T(10, 'przesuń') + 0.46} atak={0.29} g={0.24} fps={fps} dl={1} />
      <Dz plik="szum.mp3" t={S(11) - 0.06} atak={0.29} g={0.34} fps={fps} dl={1} />
      <Dz plik="szum.mp3" t={S(12) - 0.06} atak={0.29} g={0.34} fps={fps} dl={1} />
      <Dz plik="pokrywa.mp3" t={T(12, 'wtedy') + 0.62} atak={0.23} g={0.55} fps={fps} />
      <Dz plik="druk.mp3" t={DRA} atak={0.1} od={0.1} g={0.5} fps={fps} dl={1.4} />
      <Dz plik="druk.mp3" t={DRA + 1.3} atak={0.1} od={0.1} g={0.5} fps={fps} dl={1.17} />
      <Dz plik="pokrywa.mp3" t={DRA + 2.48} atak={0.23} g={0.3} fps={fps} />
    </>
  )
}
