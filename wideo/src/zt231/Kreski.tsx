import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { IOQ, Napis, PR, PlanszaKoncowa, SPR, bieg, glosnoscMuzyki, jasno, lerp3, lot, zaPlecami, type Dane, type Dzw, type Kl, type Slowa, type Zt231Props } from './Film'
import { azDo, wysun } from './Docisk'
import { ET_X, KAL_SZER, KAL_X, SKOK, SZER, TRZ_P, TRZ_T, ZM, ZM_SKOS, torKalki, zmarszczka, type Drukarka } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Film „ukośne kreski na etykietach” w Zebrze ZT231: marszczy się taśma barwiąca.
// Pomysł na ruch: te same ukośne kreski, które psują etykietę, tną cały kadr i otwierają następną scenę. Na „Gotowe” kadr składa się w całość.

export const NIEB = '#1E86C8'
const niebiesko = (p: Parameters<typeof jasno>[0] = {}) => jasno({ tlo: NIEB, cien: 0.42, kluczSila: 1.9, ...p })

// ───────────────────────── cięcie kadru ukośnymi kreskami ─────────────────────────

// kierunek kreski na ekranie: 63,4° (tyle co fałda oglądana z góry), N = w poprzek kresek
const KIER = [0.4472, -0.8944]
const POP = [0.8944, 0.4472]
const UM = 1104
const VM = 916
const pkt = (u: number, v: number) => [960 + u * POP[0] + v * KIER[0], 540 + u * POP[1] + v * KIER[1]]
const wstega = (u0: number, u1: number, v0 = -VM, v1 = VM) => [pkt(u0, v0), pkt(u1, v0), pkt(u1, v1), pkt(u0, v1)]
const sciezka = (w: number[][][]) => (w.length ? w.map((p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('') : 'M0 0Z')
type Wejscie = { dl: number; przed?: number; ksztalt: (x: number) => number[][][] }
/** nowa scena wchodzi kreskami: najpierw cienkie linie przecinają kadr, potem każda rozszerza się do sąsiadów */
const kreskami = (srodki: number[], o: { opoz?: number; gr?: number } = {}): Wejscie['ksztalt'] => {
  const { opoz = 0.22, gr = 3 } = o
  const c = [...srodki].sort((a, b) => a - b)
  const g = [-UM, ...c.slice(1).map((x, i) => (x + c[i]) / 2), UM]
  return (x) =>
    c.flatMap((s, i) => {
      const y = clamp01((x - (opoz * ((i * 2) % c.length)) / c.length) / (1 - opoz))
      if (y <= 0) return []
      const a = OUT(clamp01(y / 0.42))
      const b = Easing.inOut(Easing.poly(3))(clamp01((y - 0.3) / 0.7))
      const [v0, v1] = i % 2 ? [lerp(VM, -VM, a), VM] : [-VM, lerp(-VM, VM, a)]
      return [wstega(lerp(s - gr, g[i] - 1, b), lerp(s + gr, g[i + 1] + 1, b), v0, v1)]
    })
}
type Ciecie = { gr: number[]; prz: number[]; lin?: number; kol?: string; zbliz?: number }
type Ujecie = { od: number; poza: Poza; wej?: Wejscie; tnij?: (t: number) => Ciecie | null; nad?: boolean }

let kopia: HTMLCanvasElement | null = null
/** rozcina gotowy kadr wzdłuż kresek i zsuwa kawałki (z rozmyciem ruchu) */
const rozetnij = (c: HTMLCanvasElement, f: (t: number) => Ciecie | null, t: number) => {
  if (!f(t)) return
  kopia ??= document.createElement('canvas')
  kopia.width = c.width
  kopia.height = c.height
  kopia.getContext('2d')!.drawImage(c, 0, 0)
  const x = c.getContext('2d')!
  const sk = c.width / 1920
  const n = 5
  for (let i = 0; i < n; i++) {
    const q = f(t + ((i + 0.5) / n - 0.5) * (0.55 / 60))
    if (!q) continue
    x.save()
    x.scale(sk, sk)
    x.globalAlpha = 1 / (i + 1)
    const g = [-UM - 400, ...q.gr, UM + 400]
    for (let j = 0; j < g.length - 1; j++) {
      const s = q.prz[j] ?? 0
      x.save()
      x.beginPath()
      wstega(g[j] - 0.7, g[j + 1] + 0.7, -VM - 900, VM + 900).forEach(([a, b], m) => (m ? x.lineTo(a, b) : x.moveTo(a, b)))
      x.clip()
      x.translate(s * KIER[0], s * KIER[1])
      if (q.zbliz) {
        // kadr lekko się zbliża, więc zsunięty kawałek nie odsłania pustych rogów
        const m = 1 + q.zbliz
        x.drawImage(kopia, 960 - 960 * m, 540 - 540 * m, 1920 * m, 1080 * m)
      } else {
        // gładkie tło: ostatni wiersz i ostatnia kolumna przedłużone poza kadr
        const W = c.width
        const H = c.height
        x.drawImage(kopia, 0, 2, W, 1, 0, -400, 1920, 401)
        x.drawImage(kopia, 0, H - 3, W, 1, 0, 1079, 1920, 401)
        x.drawImage(kopia, 2, 0, 1, H, -400, 0, 401, 1080)
        x.drawImage(kopia, W - 3, 0, 1, H, 1919, 0, 401, 1080)
        x.drawImage(kopia, 0, 0, 1920, 1080)
      }
      x.restore()
    }
    x.restore()
  }
  // linie cięcia na wierzchu, po uśrednieniu
  const q = f(t)!
  if (!q.lin) return
  x.save()
  x.scale(sk, sk)
  x.fillStyle = q.kol ?? '#FFFFFF'
  for (const u of q.gr) {
    x.beginPath()
    wstega(u - q.lin / 2, u + q.lin / 2).forEach(([a, b], m) => (m ? x.lineTo(a, b) : x.moveTo(a, b)))
    x.fill()
  }
  x.restore()
}

export type Znak = { od: number; doo: number; p: V3 | ((t: number) => V3); tx: string; dx: number; dy: number; tlo?: string; kol?: string; rozm?: number }

/** czarna folia tuż przed kamerą, biegnie na ukos kadru: s0..s1 = odcinek w cm wzdłuż kreski (0 = środek kadru) */
const przedKamera = (d: Drukarka, kadr: Kadr, s0: number, s1: number, q: number, o: { odl?: number; zm?: number; kat?: number } = {}) => {
  const { odl = 9.2, zm = 1, kat = -26.6 } = o
  const p = new THREE.Vector3(...kadr.poz)
  const m = new THREE.Matrix4().lookAt(p, new THREE.Vector3(...kadr.cel), new THREE.Vector3(...(kadr.gora ?? [0, 1, 0])))
  const R = new THREE.Quaternion().setFromRotationMatrix(m)
  const f = new THREE.Vector3(0, 0, -odl).applyQuaternion(R)
  d.arkusz.g.position.copy(p.add(f))
  d.arkusz.g.quaternion.copy(R).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (kat * Math.PI) / 180))
  d.arkusz.ustaw(s0, s1, (s) => [0.5 * Math.sin(s * 0.32 + q * 0.1), -s], -KAL_SZER / 2, KAL_SZER, (x, s) => zm * zmarszczka(x, q - s))
}

const film = (T: Tf, dane: Dane) => {
  const S = (n: number) => dane.sceny[n - 1].od
  const U: Ujecie[] = []
  const L: Linia[] = []
  const A: Znak[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })

  // ═════ 1. Czarna folia, drukarka, etykieta z trzema ukośnymi kreskami ═════
  const START = 0.5
  const zos = T(1, 'zostawia')
  const cie = T(1, 'cienkie')
  const uko = T(1, 'ukośne')
  const kre = T(1, 'kreski')
  const P1 = 2 * SKOK
  const k0: Kl[] = [
    { t: 0, az: -16, el: 4, d: 40, cel: [0, 12, 0], fov: 30, prz: -10 },
    { t: 1, az: 10, el: 4, d: 40, cel: [0, 12, 0], fov: 30, prz: 4 },
  ]
  U.push({
    od: 0,
    poza: (d, t) => {
      d.g.position.y = 0
      d.obudowa(false)
      for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
      d.etykiety({ wystaje: -99 })
      const kadr = lot(t, k0, { ped: true })
      przedKamera(d, kadr, -13, 13, 4 + 34 * t - 18 * t * t, { odl: 9.6, kat: 0 })
      return { kadr, ust: niebiesko({ podloga: false, klucz: [lerp(-30, 24, k(t, 0, 0.9)), 30, 40] }) }
    },
  })
  const k1: Kl[] = [
    { t: START - 0.1, az: -62, el: 6, d: 92, cel: [0, 17.4, 0], fov: 28 },
    { t: 1.2, az: -36, el: 6, d: 104, cel: [0, 20.4, 0], fov: 28 },
    { t: zos - 0.16, az: -8, el: 6, d: 101, cel: [0.2, 20.6, 0], fov: 28 },
    { t: cie - 0.06, az: 2, el: 52, d: 17, cel: [1.85, 10.6, 22.2], fov: 36 },
    { t: 4.9, az: 0, el: 60, d: 13.4, cel: [1.85, 10.4, 22.6], fov: 36 },
  ]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const p = wysun(t, zos - 0.06, cie - 0.12, P1)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.7 - 0.12 * drga(t, cie - 0.12, 5, 6) })
    d.wydruk.kreski([k(t, cie - 0.02, cie + 0.12, OUT), k(t, uko - 0.02, uko + 0.12, OUT), k(t, kre - 0.04, kre + 0.1, OUT)], 1.25)
    const u = k(t, T(1, 'zt') - 0.08, T(1, 'zt') + 0.28, OUT)
    const w = k(t, 0.74, 0.84) * (1 - k(t, zos - 0.2, zos - 0.02))
    const aw = lerp(-34, -10, k(t, 0.7, zos, (v) => v)) // słowo obraca się razem z kamerą
    if (t > 0.6 && w > 0) d.slowo(0, zaPlecami(aw, 32, lerp(0, 35.2, u)), 25.5, (aw * Math.PI) / 180, TUSZ, w)
    return lot(t, k1)
  }
  const GR1 = [-420, 40, 500]
  U.push({
    od: START - 0.06,
    wej: { dl: 0.42, ksztalt: kreskami([-820, -360, 160, 700]) },
    poza: (d, t) => ({ kadr: p1(d, t), ust: jasno({ klucz: lerp3(LEWE, PR, k(t, 1.9, 2.9)), cien: 0.32, cienR: lerp(40, 15, k(t, zos, cie)), cienCel: lerp3([0, 12, 0], [2, 11, 20], k(t, zos, cie)) }) }),
    tnij: (t) => {
      // na „kreski” kadr pęka i kawałki się zsuwają
      const x = k(t, kre + 0.02, kre + 0.34, SPR)
      if (x <= 0) return null
      return { gr: GR1, prz: [-66 * x, 48 * x, -36 * x, 70 * x], lin: 6 * Math.min(1, x * 2), zbliz: 0.12 * x }
    },
  })
  L.push({ od: cie - 0.02, doo: 4.72, y: 70, rozm: 76, halo: TLO, grupy: [{ tx: 'cienkie, ', od: cie }, { tx: 'ukośne ', od: uko }, { tx: 'kreski', od: kre }] })
  dz('oderwij', 0.2, 0.5)
  dz('uderzenie', START + 0.1, 0.8)
  dz('druk', zos - 0.06, 0.5, { dl: cie - zos - 0.06 })
  dz('szum', zos + 0.4, 0.5)
  dz('klik', cie, 0.45)
  dz('klik', uko, 0.45)
  dz('marszcz', kre + 0.06, 0.9)

  // ═════ 2. Taśma barwiąca marszczy się przed głowicą, fałda przechodzi w kreskę ═════
  const s2 = S(2)
  const mar = T(2, 'marszczy')
  const zmz = T(2, 'zmarszczka')
  const CUT2 = 7.0
  const ODB = T(2, 'etykiecie')
  const k2: Kl[] = [
    { t: s2 - 0.1, az: -6, el: -4, d: 33, cel: [1.9, 14.6, 17], fov: 30 },
    { t: mar, az: 8, el: 2, d: 29, cel: [2, 16, 17], fov: 30 },
    { t: 6.1, az: 20, el: 9, d: 24.5, cel: [2, 17, 17], fov: 30 },
    { t: CUT2 + 0.1, az: 34, el: 16, d: 23, cel: [2, 17.6, 16.5], fov: 30 },
  ]
  const wTasmie = (d: Drukarka) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
  }
  U.push({
    od: s2 - 0.12,
    wej: { dl: 0.44, ksztalt: kreskami([-700, -420, 40, 500, 860], { opoz: 0.12 }) },
    poza: (d, t) => {
      wTasmie(d)
      const p = 9 * (t - s2)
      d.etykiety({ posuw: p, wystaje: 2.6, druk: 'kod', ugiecie: 0.8, od: -9 })
      d.wydruk.kreski(k(t, mar, mar + 0.4))
      d.barwiaca({ rz: 3.4, rn: 1.9, posuw: p, zm: 0.06 + 0.94 * k(t, mar - 0.1, mar + 0.62, IO) })
      return { kadr: lot(t, k2), ust: niebiesko({ podloga: false, cienR: 15, cienCel: [2, 16, 14], klucz: [lerp(-26, 24, k(t, s2, CUT2)), 34, 40] }) }
    },
  })
  // na stole: etykieta wychodzi spod folii, fałdy biegną dalej jako kreski
  const ARK_X = -5.45
  const p2 = (t: number) => 3 + 1.7 * (t - CUT2) + 4.6 * (1 - Math.exp(-(t - CUT2) / 0.42))
  const KRAW = (t: number) => lerp(3.4, 0.4, k(t, 7.1, 8.5, IO))
  const k2b: Kl[] = [
    { t: CUT2, az: 10, el: 30, d: 20, cel: [0.4, 10.6, -2.6], fov: 34, prz: 4 },
    { t: zmz + 0.35, az: 2, el: 42, d: 19, cel: [0, 10.4, -0.6], fov: 34, prz: 1 },
    { t: ODB + 0.1, az: -3, el: 56, d: 18.5, cel: [0, 10.1, 1.0], fov: 34 },
    { t: 9.6, az: -5, el: 60, d: 17.6, cel: [0, 10, 1.4], fov: 34 },
  ]
  /** x fałdy nr i (w cm od lewego brzegu folii) na wysokości s, najbliżej x0 */
  const faldaX = (i: number, q: number, x0: number, q0: number) => {
    // fałdę wybiera położenie z chwili q0, potem podpis idzie już za nią
    const b0 = ZM[i][0] + ZM_SKOS * q0
    return ZM[i][0] + ZM_SKOS * q + Math.round((x0 - b0) / 7.3) * 7.3
  }
  const bezDrukarki = (d: Drukarka) => {
    d.obudowa(false)
    for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
    d.etykiety({ wystaje: -99 })
  }
  U.push({
    od: CUT2,
    poza: (d, t) => {
      bezDrukarki(d)
      const p = p2(t)
      const kr = KRAW(t)
      d.tasmy[0].ustaw(-13, 13, (s) => [s, 10], -5.2, p, 'kod')
      d.tasmy[0].kreski(1, 1.15)
      d.arkusz.ustaw(-13, kr, (s) => [s, 10.06 + 0.052 * Math.max(0, kr - 2 - s) ** 1.7], ARK_X, KAL_SZER, (x, s) => 0.05 + zmarszczka(x - 0.25, p - s) * clamp01((kr - s) * 0.17 - 0.05))
      return { kadr: lot(t, k2b), ust: niebiesko({ podloga: false, cienR: 14, cienCel: [0, 10, 0], klucz: [20, 34, 26] }) }
    },
  })
  A.push({ od: zmz, doo: 9.3, p: (t) => { const s = KRAW(t) - 5; const q = p2(t) - s; return [ARK_X + 0.25 + faldaX(2, q, 3.6, p2(8) - KRAW(8) + 5), 10.06 + 0.052 * 3 ** 1.7 + 0.25, s] }, tx: 'zmarszczka', dx: -360, dy: 30 })
  A.push({ od: ODB - 0.05, doo: 9.3, p: (t) => { const s = KRAW(t) + 2.4; const q = p2(t) - s; return [-5.2 + faldaX(2, q, 3.6, p2(ODB) - KRAW(ODB) - 2.4), 10.02, s] }, tx: 'kreska', dx: 520, dy: 60 })
  dz('szum', s2 + 0.02, 0.5)
  dz('marszcz', mar + 0.1, 1)
  dz('marszcz', T(2, 'taśma') + 0.1, 0.6)
  dz('uderzenie', CUT2, 0.7)
  dz('druk', CUT2 + 0.05, 0.4, { dl: 1.9 })
  dz('klik', zmz, 0.4)
  dz('klik', ODB, 0.5)

  // ═════ 3. Pokrywa, stara taśma wylatuje, nowa rolka i pusta gilza na trzpienie ═════
  const s3 = S(3)
  const otw = T(3, 'otwórz')
  const taS = T(3, 'taśmę')
  const PRZ3 = 11.5 // folia zasłania cały kadr: pod nią zmiana ujęcia
  const rol = T(3, 'rolkę')
  const gil = T(3, 'gilzę')
  const wsu = T(3, 'wsuń')
  const kon = T(3, 'końca')
  const k3a: Kl[] = [
    { t: s3 - 0.1, az: 30, el: 8, d: 96, cel: [1, 16, 0], fov: 28 },
    { t: otw + 0.4, az: 46, el: 13, d: 112, cel: [0, 19.8, 0], fov: 28 },
    { t: T(3, 'załóż'), az: 52, el: 13, d: 74, cel: [2, 19, 5], fov: 28 },
    { t: PRZ3 + 0.1, az: 58, el: 12, d: 46, cel: [3, 18.6, 7], fov: 28 },
  ]
  U.push({
    od: s3 - 0.1,
    wej: { dl: 0.4, ksztalt: kreskami([-900, -560, -180, 240, 620, 940]) },
    poza: (d, t) => {
      d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
      d.etykiety({ posuw: 10.6, wystaje: 2.4, druk: 'kod', ugiecie: 0.75 })
      d.wydruk.kreski(1)
      const kadr = lot(t, k3a)
      // stara taśma zostaje do chwili, w której zasłoni ją przelatująca folia, i rozpędza się razem z nią
      d.barwiaca({ rz: 3.0, rn: 2.2, posuw: 8 + 2 * (t - s3) + 70 * Math.max(0, t - taS + 0.05) ** 2, zm: 1 })
      przelot(d, kadr, t)
      return { kadr, ust: jasno({ cienR: 34, cienCel: [0, 15, 2] }) }
    },
  })
  /** stara taśma wystrzeliwuje i na moment zasłania cały kadr; pod nią zmienia się ujęcie */
  function przelot(d: Drukarka, kadr: Kadr, t: number) {
    const b = lerp(-6.2, 8.5, k(t, taS + 0.0, PRZ3 - 0.06, Easing.in(Easing.quad)))
    const a = lerp(-9, 6.5, k(t, PRZ3 + 0.05, PRZ3 + 0.42, Easing.inOut(Easing.quad)))
    if (t > taS && t < PRZ3 + 0.42) przedKamera(d, kadr, a, b, 26 * t, { odl: 9.2 })
  }
  const RZ = 3.5
  // jedno ujęcie bez cięcia: rolka i gilza na trzpienie, przeciąganie pod głowicą, nawijanie, końcówki trzpieni
  const s4 = S(4)
  const s5 = S(5)
  const s6 = S(6)
  const prze = T(4, 'przeciągnij')
  const glo = T(4, 'głowicą')
  const naw = T(4, 'nawiń')
  const gil4 = T(4, 'gilzę')
  const kil = T(4, 'kilka')
  const gla = T(4, 'gładka')
  const nap = T(4, 'napięta')
  const KAT = 0.36
  const TO = torKalki(RZ, 1.62, KAT)
  const kat = (t: number) => KAT * k(t, s4 - 0.15, s4 + 0.3, IO) * (1 - k(t, kil - 0.2, kil + 0.06, IN))
  // początek taśmy: schodzi z rolki, pod głowicę, w górę i na gilzę
  const czolo = (t: number) => {
    const Z: [number, number][] = [[s4 - 0.1, -0.6], [prze + 0.1, 1.5], [glo - 0.1, 12.5], [glo + 0.36, TO.druk + 1.2], [naw + 0.1, TO.druk + 7], [gil4 - 0.05, TO.L - 1.5], [gil4 + 0.42, TO.L + 7]]
    if (t <= Z[0][0]) return Z[0][1]
    for (let i = 0; i < Z.length - 1; i++) if (t < Z[i + 1][0]) return lerp(Z[i][1], Z[i + 1][1], (t - Z[i][0]) / (Z[i + 1][0] - Z[i][0]))
    return Z[Z.length - 1][1]
  }
  const gladkie = (t: number) => {
    // średnia z ±0,12 s: prędkość czoła bez skoków
    let w = 0
    for (let i = -4; i <= 4; i++) w += czolo(t + i * 0.03)
    return w / 9
  }
  const kli = T(5, 'klikną')
  const was = T(5, 'wąska')
  const obi = T(5, 'obie')
  const zaw = T(5, 'zawsze')
  const sam = T(5, 'samo')
  const k3: Kl[] = [
    { t: PRZ3 - 0.1, az: 30, el: 20, d: 44, cel: [3.6, 19, 9], fov: 28 },
    { t: rol + 0.2, az: 43, el: 14, d: 41, cel: [6.6, 20, 7.6], fov: 28 },
    { t: wsu, az: 50, el: 11, d: 38, cel: [6.8, 20.2, 7.6], fov: 28 },
    { t: kon + 0.1, az: 60, el: 10, d: 31, cel: [4.2, 20.4, 7.6], fov: 28 },
    { t: s4 + 0.1, az: 56, el: 14, d: 38, cel: [2.6, 17.6, 9], fov: 28 },
    { t: glo - 0.1, az: 66, el: 5, d: 31, cel: [2.6, 14.4, 11], fov: 28 },
    { t: glo + 0.4, az: 48, el: 6, d: 31, cel: [2.2, 14.6, 16], fov: 28 },
    { t: naw + 0.2, az: 30, el: 13, d: 35, cel: [2, 17.4, 16], fov: 28 },
    { t: gil4 + 0.3, az: 32, el: 25, d: 33, cel: [2.2, 19, 13.5], fov: 28 },
    { t: kil + 0.3, az: 16, el: 12, d: 31, cel: [2, 17.6, 16], fov: 28 },
    { t: nap + 0.1, az: 8, el: 8, d: 28, cel: [2, 17.4, 16.5], fov: 28 },
    { t: s5 + 0.2, az: 34, el: 9, d: 33, cel: [3.4, 19, 12], fov: 28 },
    { t: T(5, 'końcówki') + 0.2, az: 57, el: 10, d: 26, cel: [6.8, 20.8, 7.8], fov: 28 },
    { t: kli + 0.1, az: 70, el: 8, d: 20.5, cel: [7.6, 20.9, 7.6], fov: 28 },
    { t: was + 0.4, az: 50, el: 14, d: 27, cel: [5.4, 20.4, 7.8], fov: 28 },
    { t: obi + 0.1, az: 54, el: 12, d: 23, cel: [6.4, 20.8, 7.6], fov: 28 },
    { t: s6 + 0.2, az: 60, el: 10, d: 22, cel: [7, 20.8, 7.6], fov: 28 },
  ]
  const KONS = kon + 0.1 // uderzenie o kołnierz
  U.push({
    od: PRZ3,
    poza: (d, t) => {
      d.obudowa(false)
      d.wieszak.visible = d.rolka.visible = false
      d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
      const kadr = lot(t, k3)
      // rolka i gilza nadlatują z prawej, nasuwają się i stukają o kołnierze
      const leci = (a: number) => lerp(46, 11.5, k(t, a - 0.2, a + 0.3, OUT)) - 0.25 * Math.max(0, t - a - 0.3) - lerp(0, 8.6, k(t, wsu - 0.06, kon - 0.12, IO))
      const dob = (a: number, do_: number) => {
        const x = leci(a)
        const y = k(t, do_ - 0.2, do_, IN)
        return Math.max(0, lerp(x, 0, y)) + (t > do_ ? 0.16 * Math.abs(drga(t, do_, 7, 9)) : 0)
      }
      const xz = dob(rol, KONS)
      const xn = dob(gil - 0.14, KONS + 0.14)
      przelot(d, kadr, t)
      const ka = kat(t)
      d.glowica.rotation.x = -ka
      d.dzwignia.rotation.x = 1.35 * (ka / KAT)
      const c = gladkie(t)
      const nawij = wysun(t, kil - 0.02, nap - 0.02, 36)
      const zwykle = t < s4 + 0.1 ? 1 : 0
      // marszczenie gaśnie z każdym obrotem i znika na „napięta”
      const zm = t < kil ? 0.75 * k(t, gil4, kil) : 0.75 * (1 - k(t, kil + 0.5, gla + 0.2, IO)) * 0.86 + 0.1 * (1 - k(t, nap - 0.12, nap, IN))
      const sz = lerp(KAL_SZER, 5.6, k(t, was - 0.04, was + 0.42, IOQ))
      const drg = 0.22 * drga(t, nap, 8, 8)
      d.barwiaca({
        rz: RZ - 0.12 * k(t, kil, nap),
        rn: 1.62 + 0.2 * k(t, kil, nap),
        kat: ka,
        do: zwykle ? 0.01 : Math.min(c, TO.L + 2),
        od: -1,
        posuw: (zwykle ? 0 : Math.max(0, c * 0.9)) + nawij,
        zm: zm < 0.004 ? 0 : zm,
        xz,
        xn,
        szer: sz,
        rolka: t > rol - 0.22,
        gilza: t > gil - 0.36,
        zwis: Math.abs(drg) > 0.004 ? (_, s) => drg * Math.max(0, Math.sin(((s - TO.druk - 1) / (TO.L - TO.druk - 2)) * Math.PI)) : undefined,
      })
      // końcówki trzpieni: najpierw wciśnięte, wysuwają się i klikają, dla wąskiej taśmy wciśnięte
      const wys = (d0: number) => 0.72 * k(t, T(5, 'końcówki') - 0.1 + d0, kli - 0.3 + d0, IO) + 0.28 * k(t, kli - 0.16 + d0, kli + 0.04 + d0, IN) + 0.05 * drga(t, kli + 0.04 + d0, 9, 10) - k(t, obi - 0.14 + d0, obi + 0.1 + d0, IN)
      const jeszcze = k(t, zaw + 0.02, zaw + 0.24, IN) - k(t, sam - 0.06, sam + 0.14, IN)
      d.koncowka(0, wys(0) + jeszcze)
      d.koncowka(1, wys(0) + jeszcze)
      const z = k(t, kon, s4 + 0.6) * (1 - k(t, s5, s5 + 0.8))
      return { kadr, ust: jasno({ podloga: false, cienR: 16, cienCel: lerp3([4, 19, 8], [2, 15, 12], z) }) }
    },
  })
  A.push({ od: rol + 0.28, doo: wsu - 0.02, p: (t) => [KAL_X + 11.6 + 11.5 - 0.25 * Math.max(0, t - rol), 21.1 + 2.6, TRZ_T[0]], tx: 'Rolka: tylny trzpień', dx: -330, dy: -170 })
  A.push({ od: gil + 0.16, doo: wsu - 0.02, p: (t) => [KAL_X + 11 + 11.5 - 0.25 * Math.max(0, t - gil), 20.7 - 1.4, TRZ_P[0]], tx: 'Pusta gilza: przedni trzpień', dx: -170, dy: 210 })
  L.push({ od: T(3, 'do') - 0.02, doo: s4 - 0.1, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'do samego końca', od: T(3, 'do') }] })
  L.push({ od: glo, doo: gil4 - 0.1, y: 80, rozm: 56, halo: TLO, grupy: [{ tx: 'Uwaga: głowica może być gorąca', od: glo }] })
  L.push({ od: gla - 0.02, doo: s5 - 0.1, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'gładka ', od: gla }, { tx: 'i napięta', od: T(4, 'i', 2) }] })
  L.push({ od: kli + 0.04, doo: was - 0.12, y: 80, rozm: 60, halo: TLO, grupy: [{ tx: 'Zwykła taśma: obie wysunięte', od: kli }] })
  L.push({ od: T(5, 'wciśnij') + 0.1, doo: zaw - 0.12, y: 80, rozm: 60, halo: TLO, grupy: [{ tx: 'Wąska taśma: obie wciśnięte', od: T(5, 'wciśnij') }] })
  L.push({ od: zaw + 0.02, doo: s6 - 0.16, y: 80, rozm: 60, halo: TLO, grupy: [{ tx: 'Zawsze obie tak samo', od: zaw }] })
  dz('szum', s3 - 0.02, 0.5)
  dz('uderzenie', s3 + 0.04, 0.6)
  dz('pokrywa', otw + 0.1, 0.7)
  dz('oderwij', taS + 0.14, 0.55)
  dz('marszcz', taS + 0.3, 0.5)
  dz('wysun', rol + 0.1, 0.5)
  dz('wysun', gil, 0.45)
  dz('nasun', KONS, 1)
  dz('prasa', KONS, 0.45)
  dz('klik', KONS + 0.14, 0.8)
  dz('dzwignia', s4 + 0.1, 0.6)
  dz('marszcz', prze + 0.2, 0.5)
  dz('wysun', glo + 0.05, 0.5)
  dz('szum', naw + 0.1, 0.4)
  dz('dzwignia', kil + 0.02, 0.7)
  for (let i = 0; i < 4; i++) dz('wysun', kil + 0.3 + i * 0.4, 0.4 - 0.04 * i)
  dz('napiecie', nap, 1)
  dz('wysun', kli - 0.2, 0.4)
  dz('klik', kli + 0.04, 1)
  dz('prasa', kli + 0.04, 0.3)
  dz('szum', was + 0.2, 0.4)
  dz('klik', obi + 0.1, 1)
  dz('klik', zaw + 0.24, 0.6)
  dz('klik', sam + 0.14, 0.8)

  // ═════ 6. Temperatura druku: najniższa, przy której druk jest wyraźny ═════
  const tem = T(6, 'temperatura')
  const ust6 = T(6, 'ustaw')
  const naj = T(6, 'najniższą')
  const wyr = T(6, 'wyraźny')
  // chwila, wartość na ekranie, moc druku; każda próba to cała nowa etykieta
  const STOPNIE: [number, number, number][] = [[naj + 0.14, 6, 0.2], [T(6, 'której') + 0.02, 10, 0.55], [wyr - 0.06, 14, 1]]
  const wart = (t: number) => {
    let v = lerp(lerp(20, 30, k(t, tem - 0.34, tem + 0.4, IO)), 6, k(t, ust6 - 0.1, naj + 0.16, IO))
    for (const [a, b] of STOPNIE.slice(1)) v = lerp(v, b, k(t, a - 0.1, a + 0.04, IO))
    return Math.round(v * 2) / 2
  }
  const k6: Kl[] = [
    { t: s6 - 0.12, az: -30, el: 8, d: 23, cel: [-6.6, 18.8, 21], fov: 28 },
    { t: tem + 0.2, az: -14, el: 10, d: 26, cel: [-5.2, 18.8, 21], fov: 28 },
    { t: ust6, az: -5, el: 14, d: 34, cel: [-2.6, 16.6, 21], fov: 28 },
    { t: naj + 0.2, az: 1, el: 21, d: 40, cel: [-1.6, 15.3, 21], fov: 28 },
    { t: S(7) + 0.1, az: 5, el: 24, d: 37, cel: [-1.6, 15.2, 21], fov: 28 },
  ]
  const GORACO = '#F2602A'
  U.push({
    od: s6 - 0.12,
    wej: { dl: 0.42, ksztalt: kreskami([-760, -260, 300, 800]) },
    poza: (d, t) => {
      const v = wart(t)
      d.pokaz({ e: 'temp', v, traf: STOPNIE.slice(1).some(([a]) => t > a - 0.08 && t < a + 0.1) ? 1 : t > ust6 - 0.1 && t < naj + 0.16 ? -1 : undefined })
      // każda próba to jedna nowa etykieta, coraz mocniejszy druk
      const p = STOPNIE.reduce((a, [c]) => a + wysun(t, c + 0.04, c + 0.44, SKOK), SKOK)
      d.etykiety({ posuw: p, wystaje: p - 3.2, druk: 'kod', ugiecie: 0.66 })
      d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, ...STOPNIE.map(([, , m], i) => ({ od: SKOK * (1 + i), l: m, p: m })))
      const B = [[6, '#C2DAE7'], [12, TLO], [18, '#F5BE93'], [30, GORACO]] as [number, string][]
      const j = v <= 12 ? 0 : v <= 18 ? 1 : 2
      const c = new THREE.Color(B[j][1]).lerp(new THREE.Color(B[j + 1][1]), clamp01((v - B[j][0]) / (B[j + 1][0] - B[j][0])))
      return { kadr: lot(t, k6), ust: jasno({ tlo: `#${c.getHexString()}`, cienR: 22, cienCel: [-2, 15, 18], klucz: LEWE }) }
    },
  })
  L.push({ od: tem, doo: S(7) - 0.25, x: 1270, y: 64, rozm: 50, halo: TLO, grupy: [{ tx: 'Print → Print Quality → Darkness', od: tem }] })
  dz('uderzenie', s6 + 0.04, 0.7)
  dz('szum', ust6 + 0.2, 0.4)
  STOPNIE.forEach(([a], i) => {
    if (i) dz('dotyk', a, 0.9)
    dz('druk', a + 0.04, 0.4, { dl: 0.4 })
  })

  // ═════ 7. Etykiety nie jeżdżą na boki: prowadnica i równy docisk ═════
  const s7 = S(7)
  const jez = T(7, 'jeździć')
  const dos = T(7, 'dosuń')
  const pro = T(7, 'prowadnicę')
  const kra = T(7, 'krawędzi')
  const wyr7 = T(7, 'wyrównaj')
  const doc = T(7, 'docisk')
  const DOT = kra + 0.06 // prowadnica dotyka etykiet
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 34, el: 44, d: 50, cel: [2.6, 11, 9], fov: 28 },
    { t: jez, az: 8, el: 58, d: 37, cel: [2.8, 11, 13], fov: 28 },
    { t: dos, az: 14, el: 50, d: 34, cel: [3.6, 11, 12.5], fov: 28 },
    { t: DOT, az: 42, el: 33, d: 27, cel: [5.6, 11.2, 11], fov: 28 },
    { t: wyr7 - 0.02, az: 40, el: 30, d: 28, cel: [5, 12.4, 12.4], fov: 28 },
    { t: doc + 0.1, az: 26, el: 14, d: 30, cel: [2, 15.8, 17], fov: 28 },
    { t: S(8) + 0.1, az: 20, el: 12, d: 28.5, cel: [2, 15.9, 17], fov: 28 },
  ]
  U.push({
    od: s7 - 0.1,
    wej: { dl: 0.4, ksztalt: kreskami([-880, -440, 60, 520, 900]) },
    poza: (d, t) => {
      d.obudowa(false)
      d.kalka.visible = false
      d.wieszak.visible = false
      const uspok = 1 - k(t, DOT - 0.3, DOT, IO)
      const bok = (s: number) => uspok * (0.95 + 1.15 * Math.sin((t - s7) * 6.28 + s * 0.11))
      const gor = k(t, doc - 0.3, doc + 0.1)
      // przy etykietach głowica odjeżdża w górę, żeby było widać prowadnicę; wraca na docisk
      d.glowica.position.y += 22 * (1 - k(t, wyr7 - 0.34, wyr7 + 0.2, IOQ)) - 0.1 * drga(t, wyr7 + 0.2, 8, 8)
      d.glowica.visible = t > wyr7 - 0.4
      d.etykiety({ posuw: 14 * (t - s7), wystaje: 5, druk: 'puste', ugiecie: 0.7, bokS: bok })
      d.prowadnica.position.x = ET_X + SZER + lerp(3.6, 0, k(t, pro - 0.1, DOT, IO)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
      const o0 = k(t, doc - 0.06, doc + 0.36, IO)
      d.docisk(lerp(3, 2, o0), lerp(1.5, 2, o0))
      const kadr = lot(t, k7)
      for (const i of [0, 1]) d.skala(i, k(t, wyr7 + 0.2, wyr7 + 0.4), azDo(kadr, i), TUSZ, 1.1 + 0.25 * impuls(t, doc + 0.2, 0.4))
      return { kadr, ust: jasno({ podloga: false, cienR: lerp(26, 15, k(t, pro, DOT)), cienCel: lerp3([2, 11, 4], [2, 14, 15], gor) }) }
    },
  })
  A.push({ od: pro + 0.1, doo: wyr7 - 0.3, p: (t) => [ET_X + SZER + lerp(3.6, 0, k(t, pro - 0.1, DOT, IO)) + 0.2, 11.9, 11.4], tx: 'prowadnica: tylko dotyka etykiet', dx: -120, dy: -260 })
  L.push({ od: doc + 0.1, doo: S(8) - 0.14, y: 70, rozm: 60, halo: TLO, grupy: [{ tx: 'Docisk: równy i jak najmniejszy', od: doc + 0.1 }] })
  dz('uderzenie', s7 + 0.02, 0.6)
  dz('wysun', jez, 0.35)
  dz('wysun', jez + 0.56, 0.35)
  dz('nasun', DOT, 0.7)
  dz('klik', DOT, 0.8)
  dz('prasa', wyr7 + 0.2, 0.6)
  dz('pokretlo', doc + 0.36, 1)

  // ═════ 8. Gładka taśma, czysta etykieta, kadr składa się w całość ═════
  const s8 = S(8)
  const gl8 = T(8, 'gładka')
  const ety = T(8, 'etykieta')
  const GOT = 40.5
  const k8: Kl[] = [
    { t: s8 - 0.1, az: -12, el: 2, d: 27, cel: [-1, 16, 17], fov: 30 },
    { t: gl8 + 0.1, az: 6, el: 8, d: 24, cel: [1.2, 17, 17], fov: 30 },
    { t: GOT + 0.1, az: 18, el: 12, d: 23, cel: [4.4, 16.8, 17], fov: 30 },
  ]
  U.push({
    od: s8 - 0.1,
    wej: { dl: 0.4, ksztalt: kreskami([-820, -360, 160, 700]) },
    poza: (d, t) => {
      wTasmie(d)
      const p = 9 * (t - s8)
      d.etykiety({ posuw: p, wystaje: 2.6, druk: 'kod', ugiecie: 0.8, od: -9 })
      d.barwiaca({ rz: 3.3, rn: 1.9, posuw: p })
      return { kadr: lot(t, k8), ust: niebiesko({ podloga: false, cienR: 15, cienCel: [2, 16, 14], klucz: [lerp(-34, 20, k(t, s8, GOT)), 34, 40] }) }
    },
  })
  const k8b: Kl[] = [
    { t: ety - 0.3, az: 14, el: 34, d: 21, cel: [-3.6, 10, 2], fov: 34 },
    { t: GOT + 0.1, az: 2, el: 50, d: 18, cel: [-3.4, 10, 2.4], fov: 34 },
  ]
  U.push({
    od: ety - 0.16,
    nad: true, // zajmuje tylko prawą połowę: lewa dalej pokazuje taśmę
    wej: { dl: 0.36, ksztalt: (x) => [wstega(lerp(UM, 0, OUT(x)), UM + 10)] },
    poza: (d, t) => {
      bezDrukarki(d)
      d.tasmy[0].ustaw(-13, 13, (s) => [s, 10], -5.2, 3 + wysun(t, ety - 0.16, T(8, 'czysta') + 0.1, 8), 'kod')
      return { kadr: lot(t, k8b), ust: jasno({ podloga: false, cienR: 14, cienCel: [0, 10, 0] }) }
    },
  })
  const mar9 = T(9, 'marszczy')
  const GLOW9 = T(9, 'głowica') - 0.16
  const k8c: Kl[] = [
    { t: GOT - 0.1, az: 40, el: 9, d: 74, cel: [0.6, 17.6, 2], fov: 28 },
    { t: GOT + 0.4, az: 24, el: 7, d: 108, cel: [0.4, 20, 2], fov: 28 },
    { t: GLOW9 + 0.1, az: 8, el: 6, d: 112, cel: [0.2, 20.2, 2], fov: 28 },
  ]
  U.push({
    od: GOT - 0.1,
    wej: { dl: 0.3, ksztalt: kreskami([-600, 0, 600], { opoz: 0 }) },
    poza: (d, t) => {
      const p = wysun(t, GOT + 0.02, GOT + 0.6, 2 * SKOK) + wysun(t, mar9 - 0.1, mar9 + 0.36, SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.9 - 0.1 * drga(t, GOT + 0.6, 5, 6) })
      d.wydruk.kreski(k(t, mar9 - 0.1, mar9 - 0.08), 2, 2 * SKOK + 0.6)
      d.slowo(5, zaPlecami(16, 32, lerp(2, 35.5, k(t, GOT - 0.04, GOT + 0.3, OUT))), 21, (16 * Math.PI) / 180, '#FFFFFF', k(t, GOT + 0.06, GOT + 0.14) * (1 - k(t, mar9 - 0.16, mar9 - 0.02)))
      return { kadr: lot(t, k8c), ust: niebiesko({ cien: 0.4 }) }
    },
    tnij: (t) => {
      const x = k(t, mar9 + 0.02, mar9 + 0.32, SPR)
      if (x <= 0) return null
      return { gr: [-520, -80, 380], prz: [70 * x, -84 * x, 52 * x, -96 * x], lin: 5 * Math.min(1, x * 2) }
    },
  })
  dz('szum', s8, 0.5)
  dz('wysun', ety, 0.6)
  dz('uderzenie', GOT, 0.75)
  dz('napiecie', GOT, 0.45)
  dz('druk', GOT + 0.02, 0.45, { dl: 0.6 })
  dz('marszcz', mar9 + 0.08, 1)

  // ═════ 9. Źle zamontowana głowica albo wałek: serwis ═════
  const wal = T(9, 'wałek')
  const zle = T(9, 'źle')
  const zgl = T(9, 'zgłoś')
  const ad = T(9, 'serwis')
  const k9: Kl[] = [
    { t: GLOW9 - 0.1, az: -26, el: 18, d: 52, cel: [2.4, 14.6, 14], fov: 28 },
    { t: T(9, 'albo'), az: -10, el: 14, d: 41, cel: [1.8, 14.4, 15], fov: 28 },
    { t: zle, az: 4, el: 15, d: 42, cel: [1.4, 14.7, 15.6], fov: 28 },
    { t: zgl + 0.1, az: 14, el: 16, d: 41, cel: [1.6, 14.7, 15.6], fov: 28 },
  ]
  U.push({
    od: GLOW9 - 0.1,
    wej: { dl: 0.4, ksztalt: kreskami([-760, -520, -80, 380, 780]) },
    poza: (d, t) => {
      bezDrukarki(d)
      d.mech.visible = d.glowica.visible = true
      // z mechanizmu zostają dwie części: głowica u góry i wałek pod nią
      for (const c of d.mech.children) c.visible = c === d.walek
      const r = k(t, GLOW9 - 0.1, GLOW9 + 0.4, OUT)
      const kr = k(t, zle - 0.06, zle + 0.3, SPR)
      const dr = 0.012 * Math.sin(t * 40) * impuls(t, zle - 0.04, 0.5)
      d.glowica.position.y += lerp(0, 2.6, r) + 0.12 * Math.sin(t * 1.7)
      d.glowica.rotation.set(0, 0.04 * kr, 0.075 * kr + dr)
      d.walek.position.y -= lerp(0, 3.0, r) + 0.1 * Math.sin(t * 1.5 + 1)
      d.walek.rotation.set(0, -0.05 * kr, -0.085 * kr - dr)
      // między nimi etykieta: od „źle” wychodzą na niej kreski
      const pe = 7 * (t - GLOW9)
      d.tasmy[0].ustaw(-9, 1.4, (s) => [18.3 + s, 12.35], ET_X, pe, 'kod')
      d.tasmy[0].kreski(1, 1.3, 7 * (zle - 0.05 - GLOW9) + 1.2)
      return { kadr: lot(t, k9), ust: jasno({ podloga: false, cienR: 16, cienCel: [2, 14, 15] }) }
    },
  })
  A.push({ od: T(9, 'głowica') + 0.04, doo: zgl - 0.2, p: [-3.4, 16.6, 18.6], tx: 'głowica', dx: -250, dy: -150 })
  A.push({ od: wal + 0.04, doo: zgl - 0.2, p: [-2.2, 8.5, 17.8], tx: 'wałek dociskowy', dx: -330, dy: 70 })
  dz('szum', GLOW9, 0.6)
  dz('uderzenie', GLOW9 + 0.02, 0.6)
  dz('klik', T(9, 'głowica'), 0.4)
  dz('klik', wal, 0.4)
  dz('prasa', zle, 0.7)
  const k9c: Kl[] = [
    { t: zgl - 0.14, az: -2, el: 6, d: 66, cel: [-4, 13, 6], fov: 27 },
    { t: ad + 0.05, az: -19, el: 8, d: 126, cel: [-21.6, 17.6, -7.4], fov: 27 },
    { t: T(9, 'link') + 0.9, az: -21, el: 8, d: 126, cel: [-21.8, 17.6, -8.2], fov: 27 },
  ]
  U.push({
    od: zgl - 0.14,
    wej: { dl: 0.44, ksztalt: kreskami([-820, -360, 160, 700]) },
    poza: (d, t) => {
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.62 })
      return { kadr: lot(t, k9c, { dryf: 1 - k(t, 49.4, 50.6) }), ust: jasno({ klucz: LEWE }) }
    },
  })
  dz('szum', zgl, 0.4)
  dz('druk', ad - 0.1, 0.4, { dl: 1.05 })

  // podpis schodzi, zanim zmieni się ujęcie
  for (const z of [...A, ...L]) {
    const c = U.find((u) => u.od > z.od + 0.3)
    if (c) z.doo = Math.min(z.doo, c.od - 0.15)
  }
  return { U, L, D, A, zgl, ad, li: T(9, 'link') }
}

// moment uderzenia w plikach dźwiękowych i katalog, z którego pochodzą
const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, pokrywa: 0.23, szum: 0.24, oderwij: 0.39, druk: 0, uderzenie: 0.25, dzwignia: 0.19, dotyk: 0.02, pokretlo: 0.29, prasa: 0.06, marszcz: 0.2, napiecie: 0.19, nasun: 0.4 }
const ZRODLO: Record<string, string> = {
  uderzenie: 'zt231-media-out/efekty/',
  dotyk: 'zt231-media-out/efekty/',
  dzwignia: 'zt231-media-out/efekty/',
  pokretlo: 'zt231-docisk/efekty/',
  prasa: 'zt231-docisk/efekty/',
  marszcz: 'zt231-kreski/efekty/',
  napiecie: 'zt231-kreski/efekty/',
  nasun: 'zt231-kreski/efekty/',
}

/** podpis na płytce, połączony kreską z punktem w 3D */
export const Podpis: React.FC<{ z: Znak; t: number; kadr: Kadr }> = ({ z, t, kadr }) => {
  if (t < z.od || t > z.doo + 0.16) return null
  const we = k(t, z.od, z.od + 0.24, OUT)
  const wy = k(t, z.doo, z.doo + 0.14, IN)
  const [x, y] = naEkran(kadr, typeof z.p === 'function' ? z.p(t) : z.p)
  const X = x + z.dx
  const Y = y + z.dy
  return (
    <div style={{ opacity: 1 - wy }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={x} y1={y} x2={lerp(x, X, we)} y2={lerp(y, Y, we)} stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
        <line x1={x} y1={y} x2={lerp(x, X, we)} y2={lerp(y, Y, we)} stroke={TUSZ} strokeWidth={4} strokeLinecap="round" />
        <circle cx={x} cy={y} r={10 * we} fill="#FFFFFF" />
        <circle cx={x} cy={y} r={7 * we} fill={TUSZ} />
      </svg>
      <div style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, k(t, z.od + 0.04, z.od + 0.3, SPR))})`, opacity: k(t, z.od + 0.04, z.od + 0.14), background: z.tlo ?? '#FFFFFF', color: z.kol ?? TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: z.rozm ?? 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{z.tx}</div>
    </div>
  )
}

export const Zt231Kreski: React.FC<Zt231Props> = ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZasoby()
  const t = frame / fps
  const def = useMemo(() => {
    const T: Tf = (scena, slowo, n = 1) => {
      const l = (slowa as Slowa).sceny[scena - 1].filter((x) => x.s === slowo)
      if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
      return l[n - 1].t
    }
    return film(T, dane)
  }, [dane, slowa, katalog])
  const dzwiek = (
    <>
      <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
      <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      {def.D.map((d, j) => (
        <Dz key={j} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat={ZRODLO[d.p] ?? 'opaski-efekty/'} g={d.g} fps={fps} dl={d.dl} tempo={d.tempo} />
      ))}
    </>
  )
  if (tylkoDzwiek) return <AbsoluteFill>{dzwiek}</AbsoluteFill>

  // warstwy od góry: schodzimy w dół, dopóki wierzchnia scena nie zasłania całego kadru
  const U = def.U
  let i = U.length - 1
  while (i > 0 && t < U[i].od) i--
  const warstwy: { u: Ujecie; sc: string | null; nr: number }[] = []
  for (let j = i; j >= 0; j--) {
    const u = U[j]
    const x = u.wej ? clamp01((t - u.od) / u.wej.dl) : 1
    const pelna = x >= 1 && !u.nad
    warstwy.unshift({ u, sc: pelna || !u.wej ? null : sciezka(u.wej.ksztalt(x)), nr: j })
    if (pelna) break
  }
  const podpisy = def.A.filter((z) => t >= z.od && t <= z.doo + 0.16)
  let kadrP: Kadr | null = null
  if (podpisy.length && plan) {
    plan.d.zeruj()
    kadrP = U[i].poza(plan.d, t).kadr
  }
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan &&
        warstwy.map(({ u, sc, nr }) => (
          <Plotno key={nr} plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} w={w} h={h} po={u.tnij ? (c) => rozetnij(c, u.tnij!, t) : undefined} style={sc ? { clipPath: `path('${sc}')` } : undefined} />
        ))}
      {kadrP && podpisy.map((z) => <Podpis key={z.tx} z={z} t={t} kadr={kadrP!} />)}
      {def.L.map((l, j) => (
        <div key={j} style={{ position: 'absolute', left: (l.x ?? 960) - 960, top: 0 }}>
          <Napis l={l} t={t} />
        </div>
      ))}
      {t > def.zgl && <PlanszaKoncowa t={t} ad={def.ad} li={def.li} />}
      {dzwiek}
    </AbsoluteFill>
  )
}
