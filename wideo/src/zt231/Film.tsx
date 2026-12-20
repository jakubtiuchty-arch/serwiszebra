import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, KAT, LEWE, OUT, SZARY, TLO, TUSZ, clamp01, drga, impuls, k, lerp, type E, type Linia, type Tf } from '../hc100/wspolne'
import { CZERWONY, CZUJ, DROGA, SZER, ZIELONY, type Czesc, type Drukarka } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Film „Media Out” w Zebrze ZT231: etykiety są, a drukarka zgłasza ich brak.
// Pomysł na ruch: widz idzie za światłem. Czerwień diody zalewa kadr, prowadzi do wiązki w czujniku i na końcu zmienia się w zieleń.

export type Dane = { koniec: number; sceny: { od: number; do: number; tekstOd: number; tekstDo: number; tekst: string }[] }
export type Slowa = { sceny: { s: string; t: number }[][] }
export type Zt231Props = { dane: Dane; slowa: Slowa; katalog: string; probki?: number; skala?: number; tylkoDzwiek?: boolean }

export const CZERW = '#D3201A'
export const MROK = '#12161A'
const STAL = '#8FA2AF' // pod białe wstęgi: na jasnym tle by znikły
export const IOQ: E = Easing.inOut(Easing.poly(4))
export const SPR: E = Easing.out(Easing.back(1.25))

// ───────────────────────── kamera: jeden płynny lot przez wszystkie klucze (prędkość bez skoków, bez przestrzeleń) ─────────────────────────

export type Kl = { t: number; az: number; el: number; d: number; cel: V3; fov?: number; so?: number; dy?: number; prz?: number; os?: V3 }
export const krzywa = (T: number[], V: number[], t: number, ped0: boolean) => {
  const n = T.length
  if (n === 1 || t <= T[0]) return V[0] + (ped0 && t < T[0] && n > 1 ? ((V[1] - V[0]) / (T[1] - T[0])) * (t - T[0]) : 0)
  if (t >= T[n - 1]) return V[n - 1]
  let i = 0
  while (t >= T[i + 1]) i++
  const h = (j: number) => T[j + 1] - T[j]
  const D = (j: number) => (V[j + 1] - V[j]) / h(j)
  const m = (j: number) => {
    if (j === 0) return ped0 ? D(0) : 0
    if (j === n - 1) return 0
    const a = D(j - 1)
    const b = D(j)
    if (a * b <= 0) return 0
    const w1 = 2 * h(j) + h(j - 1)
    const w2 = h(j) + 2 * h(j - 1)
    return (w1 + w2) / (w1 / a + w2 / b)
  }
  const x = (t - T[i]) / h(i)
  const x2 = x * x
  const x3 = x2 * x
  return (2 * x3 - 3 * x2 + 1) * V[i] + (x3 - 2 * x2 + x) * h(i) * m(i) + (3 * x2 - 2 * x3) * V[i + 1] + (x3 - x2) * h(i) * m(i + 1)
}
export const lot = (t: number, K: Kl[], o: { dryf?: number; ped?: boolean } = {}): Kadr => {
  const { dryf = 1, ped = false } = o
  const T = K.map((x) => x.t)
  const c = (f: (x: Kl) => number) => krzywa(T, K.map(f), t, ped)
  const az = ((c((x) => x.az) + 0.4 * dryf * Math.sin(t * 0.6)) * Math.PI) / 180
  const el = ((c((x) => x.el) + 0.25 * dryf * Math.sin(t * 0.47 + 1)) * Math.PI) / 180
  const d = Math.exp(c((x) => Math.log(x.d)))
  const cel: V3 = [c((x) => x.cel[0]), c((x) => x.cel[1]), c((x) => x.cel[2])]
  const prz = (c((x) => x.prz ?? 0) * Math.PI) / 180
  const os = K.some((x) => x.os) ? ([0, 1, 2].map((j) => c((x) => (x.os ?? x.cel)[j])) as V3) : undefined
  return {
    poz: [cel[0] + d * Math.sin(az) * Math.cos(el), cel[1] + d * Math.sin(el), cel[2] + d * Math.cos(az) * Math.cos(el)],
    cel,
    fov: c((x) => x.fov ?? 26),
    soczewka: c((x) => x.so ?? 0),
    ostrosc: os,
    dy: c((x) => x.dy ?? 0),
    gora: [Math.sin(prz) * Math.cos(az), Math.cos(prz), -Math.sin(prz) * Math.sin(az)],
    blisko: d < 24 ? 0.25 : 1,
  }
}

// ───────────────────────── światło ─────────────────────────

export const PR: V3 = [18, 46, 38]
export const jasno = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: TLO, klucz: PR, cienR: 40, cienCel: [0, 12, 0], cien: 0.36, ...p })
export const czerwono = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: CZERW, klucz: PR, cienR: 40, cienCel: [0, 12, 0], cien: 0.5, kluczSila: 1.9, ...p })
export const ciemno = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: MROK, klucz: [26, 40, -8], kluczSila: 1.0, niebo: 0.5, otoczenie: 0.32, podloga: false, cienR: 30, cienCel: [0, 12, 2], ...p })

const blad = (d: Drukarka) => {
  d.dioda('status', CZERWONY, 1)
  d.dioda('supplies', CZERWONY, 1)
  d.pokaz({ e: 'home', stan: 'out' })
}
export const KOL: Czesc[] = ['drzwi', 'przod', 'kolumna', 'lewa', 'tyl', 'spod', 'sciana']
/** wstęga lecąca w poziomie, przodem do kamery */
const POZIOMO = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)))

export type Ujecie = { od: number; poza: Poza; krag?: { p: V3; dl: number; przed?: number } }
export type Dzw = { p: string; t: number; g: number; dl?: number; tempo?: number }

/** wysunięcie etykiet: rozpędza się i staje w miejscu */
export const bieg = (t: number, a: number, b: number, v: number) => {
  const r = 0.09
  const x = Math.max(0, Math.min(t, b) - a)
  const roz = x < r ? (x * x) / (2 * r) : x - r / 2
  const ham = t > b ? (r * 0.5 * (1 - Math.exp(-(t - b) / (r * 0.35)))) * 0.7 : 0
  return v * (roz + ham)
}

const film = (T: Tf, dane: Dane) => {
  const S = (n: number) => dane.sceny[n - 1].od
  const U: Ujecie[] = []
  const L: Linia[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })

  // ═════ 1. Czerwono, a rolka jest w środku ═════
  const STOP = 0.5
  const czerw = T(1, 'czerwono')
  const L_SUP: V3 = [-7.2, 25.95, 20.7]
  const k1: Kl[] = [
    { t: 0, az: 38, el: 13, d: 17, cel: [1.2, 11.0, 23], fov: 46, prz: -8 },
    { t: STOP, az: 25, el: 9, d: 18.5, cel: [1.4, 11.2, 23], fov: 43, prz: -4 },
    { t: STOP + 0.18, az: 20, el: 8, d: 22, cel: [1.2, 12, 21], fov: 41, prz: -3 },
    { t: 1.15, az: -25, el: 6, d: 105, cel: [0, 21.6, 0], fov: 27 },
    { t: 1.95, az: -20, el: 6, d: 101, cel: [0, 21.6, 0], fov: 27 },
    { t: 2.45, az: -14, el: 6, d: 13.5, cel: [-8.6, 25.4, 20.4], fov: 27, prz: 3, so: 0.12 },
    { t: czerw + 0.12, az: -4, el: 5, d: 12, cel: [-8.2, 25.4, 20.4], fov: 27, prz: 1, so: 0.12 },
    { t: T(1, 'brak') - 0.05, az: 8, el: 5, d: 21.5, cel: [-8.1, 19.6, 21], fov: 27 },
    { t: T(1, 'etykiet') + 0.05, az: 11, el: 5.5, d: 23.5, cel: [-8.0, 19.6, 21], fov: 27 },
    { t: 4.34, az: 24, el: 6, d: 102, cel: [0, 20.5, 0], fov: 27 },
    { t: 4.78, az: 27, el: 6, d: 99, cel: [0.4, 20.4, 0], fov: 27 },
    { t: T(1, 'rolka') + 0.45, az: 80, el: 9, d: 44, cel: [10, 19.2, -1], fov: 27 },
    { t: S(2), az: 84, el: 10, d: 36, cel: [11, 19.4, -3.4], fov: 27 },
  ]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const p = bieg(t, -0.3, STOP - 0.05, 22)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, ugiecie: lerp(0.5, 1, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.16 * drga(t, STOP, 5, 6) })
    if (t > STOP) blad(d)
    const u = k(t, 0.86, 1.22, OUT)
    const w = k(t, 0.98, 1.05) * (1 - k(t, 1.97, 2.09)) // tylko gdy całe słowo jest w kadrze
    if (t > 0.9 && t < 2.1) d.slowo(0, zaPlecami(-23, 32, lerp(0, 35.2, u)), 25.5, (-23 * Math.PI) / 180, TUSZ, w)
    // napis jest widoczny tylko wtedy, gdy cały mieści się w kadrze: wstaje po odjeździe kamery, chowa się przed najazdem
    if (t > 4.14 && t < 4.92) d.slowo(1, zaPlecami(25, 32, lerp(20, 33.5, k(t, 4.14, 4.4, OUT)) - lerp(0, 16, k(t, 4.74, 4.92, IN))), 19.6, (25 * Math.PI) / 180, '#FFFFFF', k(t, 4.21, 4.28) * (1 - k(t, 4.8, 4.9)))
    return lot(t, k1, { ped: true })
  }
  U.push({ od: 0, poza: (d, t) => ({ kadr: p1(d, t), ust: jasno({ klucz: lerp3(PR, LEWE, k(t, 0.7, 1.1)), cien: 0.3 }) }) })
  U.push({ od: czerw + 0.02, krag: { p: L_SUP, dl: 0.42 }, poza: (d, t) => ({ kadr: p1(d, t), ust: czerwono({ klucz: lerp3(LEWE, PR, k(t, 3.9, 4.3)) }) }) })
  
  dz('druk', 0.0, 0.5, { dl: 0.5 })
  dz('klik', STOP, 0.75)
  dz('uderzenie', 1.14, 0.8)
  dz('wysun', 2.3, 0.4)
  dz('uderzenie', czerw + 0.14, 0.95)
  dz('klik', T(1, 'brak'), 0.3)
  dz('szum', 4.3, 0.5)
  dz('szum', 5.05, 0.5)

  // ═════ 2. Rozłożona drukarka: widzi tylko to, co mija czujnik ═════
  const s2 = S(2)
  const nie = T(2, 'nie')
  const BOK = 2.1 // źle włożone: 2 cm od ścianki, wiązka idzie obok
  const CZ: V3 = [CZUJ.x, CZUJ.y, CZUJ.z]
  const k2: Kl[] = [
    { t: s2, az: 60, el: 12, d: 92, cel: [2, 14, -2], fov: 28 },
    { t: s2 + 0.55, az: 44, el: 18, d: 130, cel: [3, 13.5, 0], fov: 28 },
    { t: nie - 0.1, az: 38, el: 19, d: 124, cel: [3, 13.5, 0], fov: 28 },
    { t: nie + 0.5, az: 44, el: 12, d: 58, cel: [2, 13, -1], fov: 28 },
    { t: T(2, 'widzi', 2) - 0.1, az: 50, el: 11, d: 52, cel: [2, 13, -2], fov: 28 },
    { t: T(2, 'co'), az: 56, el: 20, d: 24, cel: [1.2, 10.8, 1.5], fov: 30, prz: -4 },
    { t: T(2, 'ten'), az: 34, el: 24, d: 12.5, cel: [-1.2, 10.5, 7.2], fov: 30, prz: -2, so: 0.1, os: CZ },
    { t: S(3), az: 22, el: 24, d: 10.2, cel: [-1.5, 10.45, 7.5], fov: 30, so: 0.12, os: CZ },
  ]
  const p2 = (d: Drukarka, t: number): Kadr => {
    blad(d)
    d.rozloz((c) => {
      const i = KOL.indexOf(c)
      const a = s2 + 0.02 + i * 0.022
      return 0.94 * k(t, a, a + 0.5, OUT) + 0.06 * k(t, a + 0.4, nie) + 3.2 * k(t, nie - 0.15 + i * 0.015, nie + 0.42, IN)
    })
    const g = k(t, T(2, 'widzi', 2) - 0.1, T(2, 'co') + 0.1, IO)
    d.glowica.position.y += 40 * g
    d.kalka.position.y += 34 * g
    d.glowica.visible = d.kalka.visible = g < 0.98
    const m = lerp(1, 0.035, k(t, nie - 0.05, nie + 0.45))
    d.przygasRolke(m)
    d.wieszak.visible = t < nie + 0.5
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: BOK, od: t > nie + 0.1 ? -DROGA - 0.1 : undefined })
    d.tasma.barwa(lerp(1, 0.55, k(t, nie - 0.05, nie + 0.45)))
    d.swiatlo(CZERWONY, k(t, T(2, 'przechodzi') + 0.1, T(2, 'ten') + 0.1), 0)
    return lot(t, k2)
  }
  U.push({ od: s2, poza: (d, t) => ({ kadr: p2(d, t), ust: czerwono({ cien: 0.4 }) }) })
  U.push({ od: nie - 0.08, krag: { p: CZ, dl: 0.45 }, poza: (d, t) => ({ kadr: p2(d, t), ust: ciemno({ cienR: lerp(34, 12, k(t, T(2, 'co'), T(2, 'ten'))), cienCel: lerp3([0, 12, 2], [0, 10, 7], k(t, T(2, 'co'), T(2, 'ten'))) }) }) })
  L.push({ od: T(2, 'ten') - 0.1, doo: S(3) - 0.05, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Etykiety mijają wiązkę', od: T(2, 'ten') - 0.1 }] })
  dz('uderzenie', s2 + 0.1, 0.9)
  dz('wysun', s2 + 0.35, 0.4)
  dz('szum', nie + 0.15, 0.6)
  dz('szum', T(2, 'przechodzi'), 0.5)
  dz('klik', T(2, 'ten'), 0.5)

  // ═════ 3. Pokrywa, głowica, etykiety w szczelinę ═════
  const s3 = S(3)
  const otw = T(3, 'otwórz')
  const pod = T(3, 'podnieś')
  const wsun = T(3, 'wsuń')
  const samego = T(3, 'samego')
  const k3: Kl[] = [
    { t: s3, az: 44, el: 12, d: 96, cel: [3, 15, 0], fov: 27 },
    { t: otw + 0.35, az: 50, el: 14, d: 112, cel: [0, 21, 0], fov: 27 },
    { t: pod - 0.08, az: 54, el: 15, d: 78, cel: [2, 19, 5], fov: 27 },
    { t: pod + 0.35, az: 58, el: 14, d: 38, cel: [4, 15.4, 13], fov: 27 },
    { t: wsun - 0.02, az: 55, el: 17, d: 39, cel: [4, 14.6, 12], fov: 27 },
    { t: wsun + 0.45, az: 40, el: 25, d: 35, cel: [3.6, 11.6, 9.5], fov: 30 },
    { t: T(3, 'szczelinę') + 0.1, az: 52, el: 19, d: 26, cel: [2.2, 11, 8.6], fov: 30 },
    { t: samego + 0.1, az: 27, el: 20.5, d: 12, cel: [-1.3, 10.7, 7.6], fov: 30, so: 0.1 },
    { t: T(3, 'końca') + 0.36, az: 23, el: 20.5, d: 11, cel: [-1.4, 10.65, 7.6], fov: 30, so: 0.1 },
    // bez cięcia: kamera odjeżdża wzdłuż etykiety do prowadnicy
    { t: T(4, 'prowadnicę') + 0.1, az: 48, el: 33, d: 29, cel: [5.2, 11, 10], fov: 30 },
    { t: T(4, 'ma'), az: 42, el: 31, d: 22, cel: [5.6, 11.2, 10.6], fov: 30 },
    { t: T(4, 'dotykać') + 0.1, az: 36, el: 29, d: 18.5, cel: [5.8, 11.2, 10.6], fov: 30 },
    { t: S(5), az: 30, el: 28, d: 17, cel: [5.4, 11.2, 10.6], fov: 30 },
  ]
  const GL_OTW = 0.5
  const glowicaOtw = (d: Drukarka, t: number) => {
    d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.02, pod + 0.36, IO)
    d.glowica.rotation.x = -GL_OTW * k(t, pod + 0.34, pod + 0.62, SPR) - 0.012 * drga(t, pod + 0.6, 7, 8)
  }
  U.push({
    od: s3,
    poza: (d, t) => {
      blad(d)
      d.otworz(k(t, otw - 0.05, otw + 0.72, IOQ) + 0.012 * drga(t, otw + 0.72, 5, 7))
      glowicaOtw(d, t)
      const wy = k(t, wsun - 0.5, wsun + 0.1, IO)
      const we = k(t, wsun + 0.18, samego + 0.28, Easing.bezier(0.45, 0, 0.15, 1))
      const b = BOK + (11.5 - BOK) * wy * (1 - we) - BOK * we
      const rolka = lerp(BOK, 0, we)
      d.etykiety({ posuw: 11.4, wystaje: 3 + 4 * wy * (1 - we), bok: rolka, bokS: (s) => (b - rolka) * k(s, -DROGA + 1, -DROGA + 7), druk: 'puste', podnies: 2.1 * k(t, wsun - 0.5, wsun - 0.15, OUT) * (1 - k(t, T(3, 'szczelinę') + 0.1, samego + 0.05)) })
      const jest = k(t, samego + 0.08, samego + 0.2)
      d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, k(t, pod + 0.5, wsun), jest)
      d.prowadnica.visible = false
      const cb = k(t, wsun, samego)
      return { kadr: lot(t, k3), ust: jasno({ cienR: lerp(40, 12, k(t, pod - 0.3, wsun)), cienCel: lerp3([0, 14, 0], [2, 11.5, 10], k(t, pod - 0.3, wsun)), cien: 0.36 * (1 - cb) }) }
    },
  })
  L.push({ od: pod - 0.02, doo: wsun - 0.05, y: 88, rozm: 54, halo: TLO, grupy: [{ tx: 'Uwaga: głowica może być gorąca', od: pod - 0.02 }] })
  L.push({ od: T(3, 'do') - 0.05, doo: S(4) - 0.04, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Wiązka musi trafiać w etykietę', od: T(3, 'do') - 0.05 }] })
  dz('pokrywa', otw + 0.12, 0.7)
  dz('dzwignia', pod + 0.36, 0.9)
  dz('wysun', wsun + 0.5, 0.6)
  dz('klik', samego + 0.16, 0.9)

  // ═════ 4. Prowadnica ═════
  const s4 = S(4)
  const dos = T(4, 'dosuń')
  const dot = T(4, 'dotykać')
  const KR = -3.35 + SZER
  U.push({
    od: s4,
    poza: (d, t) => {
      blad(d)
      d.otworz(1)
      d.glowica.rotation.x = -GL_OTW
      d.dzwignia.rotation.x = 1.35
      const a = k(t, dos - 0.02, T(4, 'prowadnicę') + 0.18, Easing.bezier(0.5, 0, 0.2, 1))
      const za = k(t, T(4, 'prowadnicę') + 0.12, T(4, 'ma') - 0.02, IO) * (1 - k(t, dot - 0.1, dot + 0.16, OUT))
      d.prowadnica.position.x = KR + lerp(9, 0, a) - 0.8 * za
      // za ciasno: taśma ściśnięta z boku wybrzusza się w garb
      const fala = (x: number, s: number) => za * 1.35 * Math.sin(Math.PI * clamp01((x - 0.42) / 0.58)) ** 2 * Math.exp(-(((s + 8.4) / 2.6) ** 2))
      d.etykiety({ posuw: 11.4, wystaje: 3, druk: 'puste', fala: za > 0.002 ? fala : undefined })
      d.swiatlo(ZIELONY, 1, 1)
      return { kadr: lot(t, k3), ust: jasno({ cienR: 12, cienCel: [2, 11.5, 10], cien: 0 }) }
    },
  })
  L.push({ od: T(4, 'prowadnicę') + 0.42, doo: dot - 0.12, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Za ciasno', od: T(4, 'prowadnicę') + 0.42 }] })
  L.push({ od: dot - 0.02, doo: S(5) - 0.04, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Tylko dotyka', od: dot - 0.02 }] })
  dz('wysun', dos + 0.4, 0.6)
  dz('klik', T(4, 'prowadnicę') + 0.15, 0.6)
  dz('klik', dot + 0.1, 0.8)

  // ═════ 5. Kurz ═════
  const s5 = S(5)
  const wyd = T(5, 'wydmuchaj')
  const k5: Kl[] = [
    { t: s5, az: 34, el: 26, d: 13, cel: [-1.6, 10.35, 7.5], fov: 30, so: 0.16, os: CZ },
    { t: wyd, az: 22, el: 24, d: 8.4, cel: [-1.7, 10.35, 7.5], fov: 30, so: 0.14, os: CZ },
    { t: wyd + 0.45, az: 20, el: 23.5, d: 9.2, cel: [-1.5, 10.35, 7.5], fov: 30, so: 0.12, os: CZ },
    { t: S(6), az: 14, el: 23, d: 8.8, cel: [-1.7, 10.35, 7.5], fov: 30, so: 0.12, os: CZ },
  ]
  U.push({
    od: s5,
    krag: { p: CZ, dl: 0.42, przed: 0.14 },
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.glowica.visible = d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.mech.visible = d.prowadnica.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      const b = k(t, wyd + 0.02, wyd + 0.62, (x) => x)
      d.ustawKurz(t < wyd + 0.7 ? 1 : 0, t, b)
      d.swiatlo(CZERWONY, lerp(0.42, 1, k(t, wyd + 0.1, wyd + 0.5)) * (1 + 0.1 * Math.sin(t * 23) * (1 - b)), 0)
      // rurka sprężonego powietrza wjeżdża z prawej, równo z taśmową szczeliną
      const r = k(t, wyd - 0.45, wyd - 0.04, OUT) - k(t, wyd + 0.62, wyd + 0.95, IN)
      d.rurka.visible = r > 0.001
      d.rurka.position.set(lerp(9, 0.3, r) + 0.08 * impuls(t, wyd, 0.5), CZUJ.y + 0.06, CZUJ.z + 0.35)
      d.rurka.rotation.set(0, -0.2, 0.05)
      return { kadr: lot(t, k5), ust: ciemno({ cienR: 9, cienCel: [0, 10.4, 7.5], kluczSila: 1.5, klucz: [10, 34, 30], niebo: 0.55, otoczenie: 0.3 }) }
    },
  })
  L.push({ od: wyd - 0.1, doo: S(6) - 0.04, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Sprężone powietrze lub miękki pędzelek', od: wyd - 0.1 }] })
  dz('szum', s5 + 0.1, 0.35)
  dz('powietrze', wyd + 0.03, 0.9)

  // ═════ 6. Rodzaj etykiet ═════
  const s6 = S(6)
  const c1 = T(6, 'ciągłe')
  const c2 = T(6, 'przerwami')
  const c3 = T(6, 'czarnym')
  const k6: Kl[] = [
    { t: s6 - 0.16, az: -24, el: 4, d: 25, cel: [-11.5, 3.4, 0], fov: 28 },
    { t: T(6, 'rodzaj'), az: -12, el: 2, d: 31, cel: [-11, 2.4, 0], fov: 28 },
    { t: c1 - 0.12, az: -8, el: 1, d: 35, cel: [-9.4, 1.6, 0], fov: 28 },
    { t: c1 + 0.42, az: 8, el: 2, d: 51, cel: [1.4, 0, 0], fov: 28 },
    { t: S(7) - 0.2, az: 12, el: 2.5, d: 50, cel: [2.0, 0, 0], fov: 28 },
    { t: S(7) + 0.06, az: 22, el: 2.5, d: 50, cel: [46, 0, 0], fov: 28 },
  ]
  const wybor = (t: number): 0 | 1 | 2 => (t < c1 - 0.06 ? 1 : t < c2 - 0.06 ? 0 : t < c3 - 0.06 ? 1 : 2)
  U.push({
    od: s6,
    krag: { p: CZ, dl: 0.4, przed: 0.16 },
    poza: (d, t) => {
      for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
      d.obudowa(false)
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.plansza(0, { e: 'typ', wybor: wybor(t) }, [-13, 0, 0], [0, 0.2, 0], 1.08)
      const R = ['ciagle', 'puste', 'spodZnak'] as const
      ;[c1, c2, c3].forEach((c, i) => {
        const tt = d.tasmy[i]
        const a = k(t, c - 0.12, c + 0.5, OUT)
        if (a <= 0) return
        const L0 = 130 * a
        const p = 9 * (t - c) + 24 * a
        tt.ustaw(0, L0, (s) => [s, 0.55 * Math.sin(s * 0.16 - t * 2.4 + i)], -SZER / 2, p, R[i], { spod: R[i] })
        tt.g.visible = true
        tt.g.quaternion.copy(POZIOMO)
        tt.g.scale.setScalar(0.42)
        tt.g.position.set(-9.5, 6.0 - i * 7.1, -1.6 - i * 0.02)
      })
      return { kadr: lot(t, k6), ust: jasno({ tlo: STAL, podloga: false, cienR: 34, cienCel: [4, 0, 0], klucz: [-14, 26, 44] }) }
    },
  })
  dz('wysun', s6 + 0.15, 0.45)
  ;[c1, c2, c3].forEach((c) => dz('dotyk', c - 0.04, 0.7))
  ;[c1, c2, c3].forEach((c) => dz('wysun', c + 0.12, 0.5))

  // ═════ 7. Kalibracja ręczna: lot przez kolejne ekrany ═════
  const s7 = S(7)
  const tMenu = T(7, 'menu')
  const tCz = T(7, 'czujniki')
  const tKal = T(7, 'ręczną')
  const tPop = T(7, 'poprowadzi')
  const kroki0 = T(7, 'drukarka') + 0.1
  const kroki1 = T(7, 'kroku') + 0.12
  const EKR: V3 = [-8.33, 19.1, 21.3]
  const PLAN: V3 = [0, 60, 0] // plansze latają wysoko nad drukarką, w pustej przestrzeni
  const k7: Kl[] = [
    { t: s7, az: -38, el: 8, d: 88, cel: [-44, 15, 4], fov: 27 },
    { t: s7 + 0.3, az: -28, el: 8, d: 80, cel: [-1, 15, 4], fov: 27 },
    { t: T(7, 'kalibracja') + 0.1, az: -14, el: 5, d: 46, cel: [-6, 18, 14], fov: 27 },
    { t: tMenu - 0.2, az: 0, el: 5.5, d: 20.5, cel: EKR, fov: 27 },
    { t: tMenu + 0.02, az: 0, el: 5.5, d: 14, cel: [-9.6, 16, 21.3], fov: 27 },
  ]
  const tOst = kroki1
  const et = [
    { od: tMenu - 0.02, e: { e: 'menu' } as const, tr: tCz - 0.02, traf: 2, r: -0.9 },
    { od: tCz + 0.22, e: { e: 'menu', sensory: true } as const, tr: tKal - 0.2, traf: 3, r: -0.6 },
    { od: tKal + 0.1, e: { e: 'kal' } as const, tr: kroki0 - 0.16, traf: 1, r: -8.4 },
  ]
  U.push({
    od: s7,
    poza: (d, t) => ({ kadr: lot(t, k7, { ped: true }), ust: jasno({ klucz: LEWE }) }),
  })
  U.push({
    od: tMenu - 0.02,
    poza: (d, t) => {
      for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
      d.obudowa(false)
      d.tasma.g.visible = d.wydruk.g.visible = false
      // każdy ekran nadlatuje z głębi, a po wyborze kamera przelatuje przez wybraną pozycję
      et.forEach((s, i) => {
        const nast = i < et.length - 1 ? et[i + 1].od : kroki0
        if (t < s.od || t > nast + 0.22) return
        const we = k(t, s.od, s.od + 0.34, OUT)
        const wy = k(t, nast - 0.1, nast + 0.22, IN)
        const e = t >= s.tr ? { ...s.e, traf: s.e.e === 'kal' ? true : s.traf } : s.e
        d.plansza(i, e as never, [0, PLAN[1] - s.r * 1.15 * wy * 1.2, lerp(-46, 0, we) + 40 * wy], [0, 0.1 * (1 - we), 0], 1.15, (1 - k(wy, 0.1, 0.5)) * k(we, 0, 0.25))
      })
      // karty kroków: talia przelatuje przed kamerą i staje na zielonym znaku
      if (t > kroki0 - 0.1) {
        const p = lerp(1, 15, k(t, kroki0, tOst, Easing.bezier(0.3, 0.05, 0.35, 1)))
        const we = k(t, kroki0 - 0.1, kroki0 + 0.22, OUT)
        const i0 = Math.max(1, Math.round(p) - 3)
        for (let j = 0; j < 7; j++) {
          const n = i0 + j
          if (n > 15) continue
          const u = n - p
          const a = Math.abs(u)
          const kryc = clamp01(3.3 - a) * k(we, 0, 0.3)
          if (kryc <= 0.003) continue
          // karty biorą plansze, których nie zajmuje odlatujący ekran; inaczej znikałby w jednej klatce
          d.plansza(
            (j + et.length) % 7,
            n === 15 ? { e: 'koniec' } : { e: 'krok', n },
            [u * 15.5 * (1 - 0.06 * a), PLAN[1], -9 * Math.min(1, a) - 4 * a + lerp(-40, 0, we)],
            [0, -0.55 * Math.max(-1, Math.min(1, u)), 0],
            1.15,
            kryc
          )
        }
      }
      const kk: Kl[] = [
        { t: tMenu, az: 6, el: 1, d: 56, cel: [0, 60, 0], fov: 28, dy: 0.05 },
        { t: kroki0, az: -4, el: 1, d: 56, cel: [0, 60, 0], fov: 28, dy: 0.05 },
        { t: kroki1, az: 0, el: 1, d: 60, cel: [0, 60, 0], fov: 28, dy: 0.05 },
        { t: S(8), az: 0, el: 1, d: 54, cel: [0, 60, 0], fov: 28, dy: 0.05 },
      ]
      return { kadr: lot(t, kk, { dryf: 0.5 }), ust: jasno({ podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
    },
  })
  L.push({ od: T(7, 'druku') - 0.1, doo: S(8) - 0.05, y: 34, rozm: 50, grupy: [{ tx: 'Print', od: T(7, 'druku') - 0.1 }, { tx: '  ›  Sensors', od: tCz - 0.02 }, { tx: '  ›  Manual Calibration', od: T(7, 'kalibrację') }] })
  dz('szum', s7 + 0.4, 0.4)
  dz('dotyk', tMenu - 0.12, 0.8)
  dz('dotyk', tCz - 0.02, 0.8)
  dz('dotyk', tKal - 0.2, 0.8)
  dz('dotyk', kroki0 - 0.16, 0.8)
  for (const x of [tMenu + 0.05, tCz + 0.3, tKal + 0.18]) dz('wysun', x, 0.4)
  for (let i = 0; i < 6; i++) dz('klik', kroki0 + 0.2 + i * 0.2, 0.22)
  dz('klik', tOst - 0.04, 0.8)

  // ═════ 8. Pauza i druk ═════
  const s8 = S(8)
  const pau = T(8, 'pauzę')
  const ZL = pau + 0.28 // 35,5: części wracają na miejsce
  const RUSZ = T(8, 'możesz') + 0.13 // 36,0
  const k8: Kl[] = [
    { t: s8 - 0.1, az: -30, el: 9, d: 24, cel: [-9.4, 10.6, 21], fov: 28 },
    { t: pau + 0.05, az: -22, el: 9, d: 12.5, cel: [-9.6, 11.1, 21.4], fov: 28, so: 0.1 },
    { t: pau + 0.2, az: -20, el: 9, d: 12.3, cel: [-9.6, 11.1, 21.4], fov: 28, so: 0.1 },
  ]
  const k8b: Kl[] = [
    { t: ZL, az: 52, el: 19, d: 138, cel: [2, 13, 1], fov: 28 },
    { t: RUSZ, az: 34, el: 10, d: 92, cel: [0, 13.4, 5], fov: 28 },
    { t: S(9), az: 22, el: 8, d: 74, cel: [0, 13, 9], fov: 28 },
  ]
  U.push({
    od: s8,
    krag: { p: [0, PLAN[1] - 0.8, 0], dl: 0.4, przed: 0.1 },
    poza: (d, t) => {
      d.dioda('pause', '#FFC400', 1)
      const n = k(t, pau - 0.1, pau + 0.02, IN) * (1 - k(t, pau + 0.1, pau + 0.22, OUT))
      d.wcisnij(0, n)
      return { kadr: lot(t, k8), ust: jasno({ klucz: LEWE, cienR: 20, cienCel: [-6, 12, 18] }) }
    },
  })
  U.push({
    od: ZL,
    poza: (d, t) => {
      d.rozloz((c) => {
        const i = KOL.indexOf(c)
        const a = ZL - 0.02 + (KOL.length - i) * 0.016
        return 1.15 * (1 - k(t, a, a + 0.36, Easing.bezier(0.5, 0, 0.9, 0.6)))
      })
      const p = bieg(t, RUSZ - 0.02, S(9) + 0.03, 15)
      d.etykiety({ posuw: 11.4 + p, wystaje: -0.2 + p, ugiecie: 0.75 })
      return { kadr: lot(t, k8b), ust: jasno() }
    },
  })
  dz('klik', pau + 0.02, 1)
  dz('szum', ZL + 0.2, 0.6)
  dz('uderzenie', ZL + 0.42, 0.9)
  dz('druk', RUSZ, 0.5, { dl: S(9) - RUSZ + 0.02 })

  // ═════ 9. Wraca? Serwis ═════
  const s9 = S(9)
  const czj = T(9, 'czujnik')
  const usz = T(9, 'uszkodzony')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: s9, az: 22, el: 8, d: 74, cel: [0, 13, 9], fov: 28 },
    { t: s9 + 0.5, az: 20, el: 6, d: 102, cel: [0, 20.5, 0], fov: 27 },
    { t: czj, az: 16, el: 6, d: 97, cel: [0, 20.5, 0], fov: 27 },
  ]
  U.push({
    od: s9,
    krag: { p: L_SUP, dl: 0.4, przed: 0.06 },
    poza: (d, t) => {
      if (t > s9 - 0.06) blad(d)
      const p = bieg(t, RUSZ - 0.02, S(9) + 0.03, 15)
      d.etykiety({ posuw: 11.4 + p, wystaje: -0.2 + p, ugiecie: lerp(0.75, 1, k(t, s9, s9 + 0.4)) - 0.12 * drga(t, s9 + 0.05, 5, 6) })
      if (t > s9 + 0.05) d.slowo(1, zaPlecami(18, 32, lerp(4, 33.5, k(t, s9 + 0.12, s9 + 0.46, OUT))), 19.6, (18 * Math.PI) / 180, '#FFFFFF')
      return { kadr: lot(t, k9), ust: czerwono() }
    },
  })
  const k9b: Kl[] = [
    { t: czj - 0.1, az: 48, el: 24, d: 30, cel: [1.4, 10.4, 7.5], fov: 28 },
    { t: T(9, 'może') + 0.1, az: 30, el: 25, d: 14, cel: [-0.8, 10.35, 7.5], fov: 28, so: 0.12, os: CZ },
    { t: zgl, az: 18, el: 24, d: 11, cel: [-1.5, 10.35, 7.5], fov: 28, so: 0.12, os: CZ },
  ]
  U.push({
    od: czj - 0.1,
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      for (const g of [d.mech, d.glowica, d.kalka, d.rolka, d.wieszak, d.prowadnica]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      // wiązka przygasa, mruga i gaśnie na słowie „uszkodzony”
      const u = usz + 0.12
      const M = [0, 0.1, 0.16, 0.3, 0.36, 0.5]
      const gas = t < u ? 1 : t > u + M[5] ? 0 : M.filter((x) => t > u + x).length % 2 ? 0.12 : 0.85
      d.swiatlo(CZERWONY, gas, 0)
      return { kadr: lot(t, k9b), ust: ciemno({ cienR: 12, cienCel: [0, 10.4, 7.5], klucz: [10, 34, 30], kluczSila: 1.2 }) }
    },
  })
  // plansza końcowa: drukarka po prawej drukuje adres serwisu, lewa połowa wolna na ekran końcowy YouTube
  const ad = T(9, 'serwis')
  const k9c: Kl[] = [
    { t: zgl - 0.1, az: -2, el: 6, d: 66, cel: [-4, 13, 6], fov: 27 },
    { t: ad + 0.05, az: -19, el: 8, d: 126, cel: [-21.6, 17.6, -7.4], fov: 27 },
    { t: T(9, 'link') + 0.9, az: -21, el: 8, d: 126, cel: [-21.8, 17.6, -8.2], fov: 27 },
  ]
  U.push({
    od: zgl - 0.1,
    krag: { p: CZ, dl: 0.45 },
    poza: (d, t) => {
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.62 })
      return { kadr: lot(t, k9c, { dryf: 1 - k(t, 43.2, 44.6) }), ust: jasno({ klucz: LEWE }) }
    },
  })
  dz('uderzenie', s9 + 0.12, 0.95)
  dz('klik', s9 + 0.03, 0.7)
  dz('szum', czj, 0.4)
  dz('klik', usz + 0.62, 0.6)
  dz('szum', zgl + 0.05, 0.4)
  dz('druk', ad - 0.1, 0.4, { dl: 1.05 })
  // napis schodzi, zanim zmieni się ujęcie
  for (const l of L) {
    const ost = l.grupy[l.grupy.length - 1].od
    const c = U.find((u) => u.od - (u.krag?.przed ?? 0) > Math.max(ost, l.od) + 0.3)
    if (c) l.doo = Math.min(l.doo, c.od - (c.krag?.przed ?? 0) - 0.15)
  }
  return { U, L, D }
}
/** punkt za drukarką na osi patrzenia kamery o azymucie az (stopnie) */
export const zaPlecami = (az: number, gl: number, y: number): V3 => [-Math.sin((az * Math.PI) / 180) * gl, y, -Math.cos((az * Math.PI) / 180) * gl]
export const lerp3 = (a: V3, b: V3, x: number): V3 => [lerp(a[0], b[0], x), lerp(a[1], b[1], x), lerp(a[2], b[2], x)]

// moment uderzenia w plikach dźwiękowych
const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, kaseta: 0.48, pokrywa: 0.23, szum: 0.24, oderwij: 0.39, druk: 0, uderzenie: 0.25, dzwignia: 0.19, powietrze: 0.1, dotyk: 0.02 }
const NOWE = new Set(['uderzenie', 'dzwignia', 'powietrze', 'dotyk'])

export const glosnoscMuzyki = (t: number, dane: Dane) => {
  let g = 0.62
  for (const s of dane.sceny) g = Math.min(g, lerp(0.62, 0.28, Math.min(k(t, s.tekstOd - 0.22, s.tekstOd), 1 - k(t, s.tekstDo, s.tekstDo + 0.3))))
  return g * (1 - k(t, dane.koniec - 1.2, dane.koniec))
}

/** Jedna linia tekstu; z polem halo stoi na jasnej płytce (czytelna na tle mechanizmu). */
export const Napis: React.FC<{ l: Linia; t: number }> = ({ l, t }) => {
  if (t < l.od - 0.02 || t > l.doo + 0.2) return null
  const we = k(t, l.od - 0.02, l.od + 0.2, OUT)
  const wy = k(t, l.doo - 0.02, l.doo + 0.14, IN)
  return (
    <div style={{ position: 'absolute', left: 0, width: 1920, top: l.y ?? 88, display: 'flex', justifyContent: 'center', opacity: (1 - wy) * clamp01(we * 3), transform: `translateY(${(1 - we) * 18 - 14 * wy}px)`, filter: we < 1 ? `blur(${(1 - we) * 5}px)` : undefined }}>
      <div style={{ fontSize: l.rozm ?? 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.15, whiteSpace: 'pre', color: l.b ? '#FFFFFF' : TUSZ, ...(l.halo ? { background: '#FFFFFF', borderRadius: 18, padding: '10px 30px 14px' } : {}) }}>
        {l.grupy.map((g, i) => (
          <span key={i} style={{ opacity: i ? k(t, g.od - 0.04, g.od + 0.14) : 1, ...(l.czl ? { display: 'inline-block', background: '#FFFFFF', padding: `8px 26px 11px ${i ? 0 : 26}px`, marginLeft: i ? -26 : 0, borderRadius: i ? '0 16px 16px 0' : 16 } : {}) }}>
            {typeof g.tx === 'function' ? g.tx(t) : g.tx}
          </span>
        ))}
      </div>
    </div>
  )
}

/** adres serwisu i logo na planszy końcowej; ad, li = chwile słów „serwis” i „link” */
export const PlanszaKoncowa: React.FC<{ t: number; ad: number; li: number }> = ({ t, ad, li }) => (
  <>
    <div style={{ position: 'absolute', left: 1010, top: 92, width: 830 }}>
      <div style={{ fontSize: 88, fontWeight: 750, letterSpacing: '-0.03em', color: TUSZ, opacity: k(t, ad - 0.05, ad + 0.15), transform: `translateY(${(1 - k(t, ad - 0.05, ad + 0.25, OUT)) * 22}px)` }}>serwis-zebry.pl</div>
      <div style={{ marginTop: 12, fontSize: 36, fontWeight: 500, color: SZARY, opacity: k(t, li - 0.05, li + 0.2) }}>Link masz w opisie ↓</div>
    </div>
    <div style={{ position: 'absolute', right: 70, bottom: 34, display: 'flex', alignItems: 'center', gap: 18, opacity: k(t, li - 0.1, li + 0.2) }}>
      <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 46, height: 46 }} />
      <span style={{ fontSize: 26, fontWeight: 600, color: TUSZ }}>TAKMA Autoryzowany Serwis</span>
      <div style={{ width: 2, height: 34, background: 'rgba(19,32,43,.18)' }} />
      <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 54 }} />
    </div>
  </>
)

export const Zt231Film: React.FC<Zt231Props> = ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZasoby()
  const t = frame / fps
  const { T, def } = useMemo(() => {
    const T: Tf = (scena, slowo, n = 1) => {
      const l = slowa.sceny[scena - 1].filter((x) => x.s === slowo)
      if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
      return l[n - 1].t
    }
    return { T, def: film(T, dane) }
  }, [dane, slowa, katalog])
  const dzwiek = (
    <>
      <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
      <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      {def.D.map((d, j) => (
        <Dz key={j} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat={NOWE.has(d.p) ? `${katalog}/efekty/` : 'opaski-efekty/'} g={d.g} fps={fps} dl={d.dl} tempo={d.tempo} />
      ))}
    </>
  )
  if (tylkoDzwiek) return <AbsoluteFill>{dzwiek}</AbsoluteFill>

  const U = def.U
  let i = U.length - 1
  while (i > 0 && t < U[i].od - (U[i].krag?.przed ?? 0)) i--
  const u = U[i]
  const kr = u.krag
  const x = kr ? clamp01((t - (u.od - (kr.przed ?? 0))) / kr.dl) : 1
  let kolo: { cx: number; cy: number; r: number } | null = null
  if (kr && x < 1 && plan) {
    plan.d.zeruj()
    const [cx, cy] = naEkran(U[i - 1].poza(plan.d, t).kadr, kr.p, w, h)
    const R = Math.max(...[0, w].flatMap((a) => [0, h].map((b) => Math.hypot(a - cx, b - cy))))
    kolo = { cx, cy, r: R * 1.02 * Easing.inOut(Easing.poly(2.4))(x) + 2 }
  }
  const zgl = T(9, 'zgłoś')
  const ad = T(9, 'serwis')
  const li = T(9, 'link')
  const c = [T(6, 'ciągłe'), T(6, 'przerwami'), T(6, 'czarnym')]
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && kolo && <Plotno plan={plan} t={t} poza={U[i - 1].poza} probki={probki} skala={skala} w={w} h={h} />}
      {plan && <Plotno plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} w={w} h={h} style={kolo ? { clipPath: `circle(${kolo.r}px at ${kolo.cx}px ${kolo.cy}px)` } : undefined} />}
      {t > dane.sceny[5].od && t < dane.sceny[5].do &&
        ['ciągłe', 'z przerwami', 'z czarnym znacznikiem'].map((n, j) => (
          <div
            key={n}
            style={{
              position: 'absolute',
              left: 860,
              top: 78 + j * 306,
              fontSize: 46,
              fontWeight: 650,
              letterSpacing: '-0.02em',
              color: TUSZ,
              opacity: k(t, c[j] - 0.02, c[j] + 0.14) * (1 - k(t, dane.sceny[5].do - 0.3, dane.sceny[5].do - 0.16)),
              transform: `translateY(${(1 - k(t, c[j] - 0.02, c[j] + 0.22, OUT)) * 14}px)`,
            }}
          >
            {n}
          </div>
        ))}
      {def.L.map((l, j) => (
        <Napis key={j} l={l} t={t} />
      ))}
      {t > zgl && <PlanszaKoncowa t={t} ad={ad} li={li} />}
      {dzwiek}
    </AbsoluteFill>
  )
}
