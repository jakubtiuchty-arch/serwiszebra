import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import {
  IOQ,
  KOL,
  Napis,
  PlanszaKoncowa,
  SPR,
  bieg,
  ciemno,
  czerwono,
  glosnoscMuzyki,
  jasno,
  lerp3,
  lot,
  zaPlecami,
  type Dane,
  type Dzw,
  type Kl,
  type Slowa,
  type Ujecie,
  type Zt231Props,
} from './Film'
import { DROGA, ET_X, POKR, SZER, tor, type Drukarka } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Film „blado z jednej strony etykiety” (Zebra ZT231): docisk głowicy ustawiany dwoma złotymi pokrętłami.
// Pomysł na ruch: blednie lewa połowa całego kadru, docisk widać jako rząd złotych słupków, a wszystko poza złotymi częściami szarzeje.

const ZLOTO = '#F2B21B'
const PR: V3 = [18, 46, 38]
const BLADO = { od: -1e6, l: 0.1, p: 1 }
const PELNE = { od: -1e6, l: 1, p: 1 }
const zlote = (p: Parameters<typeof jasno>[0] = {}) => jasno({ tlo: ZLOTO, cien: 0.34, ...p })

/** wysunięcie etykiet o zadaną liczbę centymetrów między a i b */
export const wysun = (t: number, a: number, b: number, cm: number) => (cm * bieg(t, a, b, 1)) / bieg(b + 2, a, b, 1)
const SKOK = 5.4
/** punkt na wystającej etykiecie: s = cm od głowicy, x = cm od ścianki */
const naEt = (s: number, x: number, ugiecie = 1): V3 => {
  const [z, y] = tor(s, ugiecie)
  return [ET_X + x, y, z]
}
export const azDo = (kadr: Kadr, i: number) => (Math.atan2(kadr.poz[0] - POKR[i].x, kadr.poz[2] - POKR[i].z) * 180) / Math.PI
/** słupki nacisku na etykiecie tuż za głowicą: wysokości po lewej i prawej w cm */
const slupki = (d: Drukarka, l: number, p: number, fala = 1, s = 2.3, ug = 0.75) => {
  const [z, y] = tor(s, ug)
  const h = (x: number) => Math.max(0.02, lerp(l, p, k(x, 0.06, 0.9, (v) => v)) * k(fala * 1.5 - x * 0.5, 0, 1, OUT))
  d.nacisk(h, y + 0.02, (_, hh) => {
    const m = clamp01(hh / 2.3)
    return `rgb(${Math.round(lerp(104, 255, m))},${Math.round(lerp(84, 186, m))},${Math.round(lerp(52, 24, m))})`
  }, z)
}

type Znak = { od: number; doo: number; p: V3; tx: string; dx: number; dy: number; tlo?: string; kol?: string; rozm?: number }

const film = (T: Tf, dane: Dane) => {
  const S = (n: number) => dane.sceny[n - 1].od
  const U: Ujecie[] = []
  const L: Linia[] = []
  const A: Znak[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })

  // ═════ 1. Kod kreskowy blednie z lewej, potem blednie połowa kadru ═════
  const STOP = 0.55
  const druk2 = T(1, 'drukuje')
  const bl = T(1, 'blado')
  const jedn = T(1, 'jednej')
  const k1: Kl[] = [
    { t: 0, az: -10, el: 57, d: 13.5, cel: [2.6, 10.2, 22], fov: 44, prz: 7 },
    { t: STOP, az: 3, el: 47, d: 16, cel: [1.9, 10.4, 22], fov: 42, prz: 2 },
    { t: STOP + 0.16, az: 6, el: 42, d: 19.5, cel: [1.9, 11, 21], fov: 40, prz: 1 },
    { t: 1.18, az: 42, el: 7, d: 88, cel: [0, 17.5, 2], fov: 28 },
    { t: druk2, az: 22, el: 7, d: 90, cel: [0, 19.4, 2], fov: 28 },
    { t: jedn, az: 12, el: 7, d: 92, cel: [0.4, 20.6, 2], fov: 28 },
    { t: 4.2, az: 8, el: 8, d: 88, cel: [0.6, 20, 3], fov: 28 },
    { t: 4.6, az: 8, el: 14, d: 48, cel: [1.4, 14, 12], fov: 28 },
  ]
  const P1 = 2 * SKOK
  const p1 = (d: Drukarka, t: number): Kadr => {
    const p = wysun(t, -0.3, STOP - 0.05, P1) + wysun(t, druk2 - 0.02, bl + 0.12, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: lerp(0.5, 0.95, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.14 * drga(t, STOP, 5, 6) - 0.1 * drga(t, bl + 0.1, 5, 6) })
    d.wydruk.gestosc(BLADO)
    const u = k(t, bl - 0.12, bl + 0.26, OUT)
    if (t > bl - 0.14) d.slowo(2, zaPlecami(13, 32, lerp(4, 34.1, u)), 22.6, (13 * Math.PI) / 180, TUSZ, 1 - k(t, 4.22, 4.36))
    return lot(t, k1, { ped: true })
  }
  const GLOW: V3 = [2, 12.6, 17.4]
  U.push({ od: 0, poza: (d, t) => ({ kadr: p1(d, t), ust: jasno({ cien: 0.3, klucz: lerp3(LEWE, PR, k(t, 0.6, 1.1)) }) }) })
  dz('druk', 0.0, 0.5, { dl: 0.55 })
  dz('klik', STOP, 0.75)
  dz('uderzenie', 1.14, 0.75)
  dz('druk', druk2, 0.42, { dl: bl + 0.1 - druk2 })
  dz('uderzenie', bl + 0.1, 0.95)
  dz('szum', jedn + 0.1, 0.55)

  // ═════ 2. Głowica dociska nierówno: nacisk jako złote słupki ═════
  const s2 = S(2)
  const UDER = 6.0
  const moc = T(2, 'mocniej')
  const slab = T(2, 'słabiej')
  const k2: Kl[] = [
    { t: s2, az: 8, el: 14, d: 50, cel: [1.6, 14, 12], fov: 28 },
    { t: 5.4, az: 22, el: 12, d: 37, cel: [2, 14.8, 16], fov: 28 },
    { t: UDER, az: 18, el: 15, d: 33, cel: [2, 14.2, 17.4], fov: 28 },
    { t: T(2, 'z'), az: 4, el: 20, d: 32, cel: [1.9, 13.2, 18.6], fov: 28 },
    { t: moc + 0.1, az: 20, el: 20, d: 25, cel: [4.6, 12.9, 19], fov: 28 },
    { t: T(2, 'drugiej'), az: 14, el: 20, d: 26, cel: [4.0, 12.9, 19], fov: 28 },
    { t: slab + 0.05, az: -15, el: 21, d: 24, cel: [-0.6, 12.7, 19], fov: 28 },
    { t: S(3) + 0.1, az: -10, el: 22, d: 25, cel: [0.2, 12.7, 19], fov: 28 },
  ]
  U.push({
    od: s2,
    krag: { p: GLOW, dl: 0.45, przed: 0.16 },
    poza: (d, t) => {
      d.rozloz((c) => {
        const i = KOL.indexOf(c)
        return 4.2 * k(t, s2 - 0.1 + i * 0.02, s2 + 0.72 + i * 0.02, Easing.in(Easing.quad))
      })
      const g = k(t, s2 + 0.15, s2 + 0.9, IO)
      for (const x of [d.kalka, d.rolka, d.wieszak]) x.position.y += 46 * k(t, s2 - 0.05, s2 + 0.85, Easing.in(Easing.quad))
      d.kalka.visible = d.wieszak.visible = d.rolka.visible = t < s2 + 0.85
      // głowica unosi się i uderza w etykietę; zostaje minimalnie przechylona
      const spad = k(t, UDER - 0.2, UDER, IN)
      const po = t > UDER ? 1 : 0
      d.glowica.position.y += 4.6 * g * (1 - spad) + po * (0.16 + 0.1 * drga(t, UDER, 8, 9))
      d.glowica.rotation.z = -0.03 * spad - 0.012 * drga(t, UDER, 8, 8)
      d.docisk(2, 2)
      const p = P1 + SKOK + wysun(t, UDER + 0.1, S(3) + 0.3, 12.5)
      const wys = 2.2 + p - (P1 + SKOK)
      d.etykiety({ posuw: p, wystaje: wys, druk: 'kod', ugiecie: 0.75, od: lerp(-DROGA - 2, -9, k(t, s2 - 0.05, s2 + 0.8, IO)) })
      d.wydruk.gestosc(BLADO)
      if (t > UDER + 0.04) {
        const f = k(t, UDER + 0.04, T(2, 'nierówno') + 0.42, IO)
        const pr = 2.35 + 0.75 * impuls(t, moc - 0.04, 0.42)
        const le = 0.42 - 0.26 * k(t, slab - 0.05, slab + 0.2, OUT) + 0.3 * impuls(t, slab - 0.06, 0.3)
        slupki(d, le, pr, f)
      }
      return { kadr: lot(t, k2), ust: ciemno({ cienR: 14, cienCel: [2, 13, 17], klucz: [12, 40, 34], kluczSila: 1.35, niebo: 0.62, otoczenie: 0.42 }) }
    },
  })
  A.push({ od: moc - 0.02, doo: T(2, 'drugiej') - 0.06, p: naEt(2.3, 9.2, 0.75), tx: 'mocniej', dx: 150, dy: -330, tlo: ZLOTO })
  A.push({ od: slab - 0.02, doo: S(3) - 0.06, p: naEt(2.3, 1.2, 0.75), tx: 'słabiej', dx: -170, dy: -300 })
  dz('szum', s2 + 0.3, 0.6)
  dz('prasa', UDER, 1)
  dz('uderzenie', UDER + 0.02, 0.7)
  dz('wysun', UDER + 0.2, 0.4)
  dz('klik', moc, 0.6)
  dz('klik', slab, 0.35)

  // ═════ 3. Pokrywa i dwa złote pokrętła ═════
  const s3 = S(3)
  const otw = T(3, 'otwórz')
  const zol = T(3, 'żółtymi')
  const pok = T(3, 'pokrętłami')
  const wew = T(3, 'wewnętrzne')
  const zew = T(3, 'zewnętrzne')
  const k3: Kl[] = [
    { t: s3, az: 36, el: 10, d: 100, cel: [2, 16, 0], fov: 27 },
    { t: otw + 0.3, az: 46, el: 13, d: 112, cel: [0, 21, 0], fov: 27 },
    { t: T(3, 'docisk') + 0.1, az: 48, el: 14, d: 70, cel: [2, 18, 8], fov: 27 },
    { t: zol + 0.05, az: 34, el: 15, d: 40, cel: [2, 16, 15], fov: 27 },
    { t: wew - 0.12, az: 30, el: 13, d: 36, cel: [1.8, 16.2, 16], fov: 27 },
    { t: wew + 0.36, az: 24, el: 10, d: 19, cel: [-1.5, 16.5, 17], fov: 27, so: 0.06 },
    { t: zew - 0.18, az: 17, el: 11, d: 16.5, cel: [-1.5, 16.5, 17], fov: 27, so: 0.06 },
    { t: zew + 0.34, az: 40, el: 12, d: 18.5, cel: [5.9, 16.6, 17], fov: 27, so: 0.06 },
    { t: S(4), az: 47, el: 13, d: 17, cel: [6.1, 16.6, 17], fov: 27, so: 0.06 },
  ]
  U.push({
    od: s3,
    poza: (d, t) => {
      d.otworz(k(t, otw - 0.06, otw + 0.66, IOQ) + 0.012 * drga(t, otw + 0.66, 5, 7))
      d.etykiety({ posuw: 10.6, wystaje: 2.4, druk: 'kod', ugiecie: 0.75 })
      d.wydruk.gestosc(BLADO)
      const g = k(t, T(3, 'dwoma') - 0.1, zol + 0.25, IO)
      d.glina(g)
      d.pokaz({ e: 'home', stan: 'idle' }, 1 - 0.9 * g)
      // oba pokrętła przekręcają się o działkę i wracają, potem osobno na swoim słowie
      const ob = k(t, zol + 0.05, zol + 0.4, IO) - k(t, pok + 0.08, pok + 0.42, IO)
      const o0 = k(t, wew + 0.3, wew + 0.62, IO)
      const o1 = k(t, zew + 0.32, zew + 0.64, IO)
      d.docisk(2 + ob + o0, 2 + ob - o1)
      d.pokretla[0].scale.setScalar(1 + 0.1 * impuls(t, zol, 0.36))
      d.pokretla[1].scale.setScalar(1 + 0.1 * impuls(t, zol, 0.36))
      const b = k(t, otw + 0.5, zol)
      return { kadr: lot(t, k3), ust: jasno({ cienR: lerp(40, 13, b), cienCel: lerp3([0, 14, 0], [2, 15, 15], b), cien: 0.36 * (1 - g) }) }
    },
  })
  A.push({ od: wew + 0.06, doo: zew - 0.2, p: [POKR[0].x + 0.9, 17.6, 17.9], tx: 'Wewnętrzne: przy ściance', dx: 330, dy: -250, tlo: ZLOTO })
  A.push({ od: zew + 0.06, doo: S(4) - 0.06, p: [POKR[1].x - 0.4, 17.6, 18], tx: 'Zewnętrzne: przy dźwigni', dx: -380, dy: -250, tlo: ZLOTO })
  dz('uderzenie', s3 + 0.02, 0.7)
  dz('pokrywa', otw + 0.14, 0.7)
  dz('pokretlo', zol + 0.4, 0.9)
  dz('pokretlo', pok + 0.42, 0.7)
  dz('szum', wew + 0.2, 0.4)
  dz('pokretlo', wew + 0.62, 0.9)
  dz('szum', zew + 0.18, 0.4)
  dz('pokretlo', zew + 0.64, 0.9)

  // ═════ 4–5. Szerokość etykiet ustawia pokrętła: jedno ujęcie bez cięcia ═════
  const s4 = S(4)
  const s5 = S(5)
  const s6 = S(6)
  const dz9 = T(4, 'dziewięć')
  const wiec = T(4, 'więcej')
  const oba = T(4, 'oba')
  const dwa = T(4, 'dwa')
  const wyz = T(5, 'wyżej')
  const niz = T(5, 'niżej')
  const piec = T(5, 'pięciu')
  const trzy = T(5, 'trzy')
  const jed = T(5, 'jeden')
  const k4: Kl[] = [
    // z góry na szerokość etykiety, zbliżenie na pokrętła, odjazd z miejscem na tabelę, jeszcze raz bliżej
    { t: s4, az: 44, el: 26, d: 44, cel: [2, 12.6, 19], fov: 28 },
    { t: s4 + 0.6, az: 14, el: 38, d: 33, cel: [1.85, 11, 20.6], fov: 28 },
    { t: dz9 + 0.3, az: 4, el: 37, d: 30, cel: [1.85, 11, 20.6], fov: 28 },
    { t: wiec + 0.36, az: 0, el: 34, d: 30.5, cel: [1.9, 11.4, 20.2], fov: 28 },
    { t: oba - 0.02, az: 9, el: 12, d: 25.5, cel: [2, 15.9, 17.4], fov: 28 },
    { t: s5, az: 13, el: 11, d: 24, cel: [2, 15.9, 17.4], fov: 28 },
    { t: T(5, 'węższe') + 0.2, az: -3, el: 19, d: 41.5, cel: [-5, 14.2, 18], fov: 28 },
    { t: wyz + 0.3, az: 9, el: 13, d: 31.5, cel: [-4.3, 15.4, 17.6], fov: 28 },
    { t: niz + 0.36, az: 1, el: 12, d: 30.5, cel: [-4.25, 15.5, 17.6], fov: 28 },
    { t: piec + 0.24, az: -3, el: 24, d: 41, cel: [-5.2, 13.6, 18.6], fov: 28 },
    { t: trzy - 0.1, az: 0, el: 14, d: 31, cel: [-4.0, 15.2, 17.6], fov: 28 },
    { t: s6 + 0.1, az: 4, el: 12, d: 29.5, cel: [-4.1, 15.4, 17.6], fov: 28 },
  ]
  const WYST = 4.6
  /** szerokość etykiet w cm */
  const szer = (t: number) => {
    let w = SZER
    w = lerp(w, 8.9, k(t, dz9 - 0.05, dz9 + 0.42, IOQ))
    w = lerp(w, SZER, k(t, wiec - 0.06, wiec + 0.4, IOQ))
    w = lerp(w, 7.6, k(t, T(5, 'węższe') - 0.05, T(5, 'węższe') + 0.5, IOQ))
    w = lerp(w, 5.1, k(t, piec - 0.1, piec + 0.4, IOQ))
    return w
  }
  const OB = 0.34
  const pokW = (t: number) => {
    let v = 3
    v = lerp(v, 2, k(t, oba - 0.12, oba - 0.12 + OB, IO))
    v = lerp(v, 2.5, k(t, wyz, wyz + OB, IO))
    return lerp(v, 3, k(t, trzy - 0.16, trzy - 0.16 + OB, IO))
  }
  const pokZ = (t: number) => {
    let v = 3
    v = lerp(v, 2, k(t, dwa - 0.14, dwa - 0.14 + OB, IO))
    v = lerp(v, 1.5, k(t, niz, niz + OB, IO))
    return lerp(v, 1, k(t, jed - 0.16, jed - 0.16 + OB, IO))
  }
  const poza45: Poza = (d, t) => {
    d.obudowa(false)
    d.glina(1)
    d.kalka.visible = false
    d.wieszak.visible = false
    const w = szer(t)
    d.etykiety({ posuw: 4.2, wystaje: WYST, druk: 'puste', szer: w, ugiecie: 0.6 })
    d.docisk(pokW(t), pokZ(t))
    const kadr = lot(t, k4, { dryf: 0.6 })
    const sk = k(t, T(4, 'ustaw') - 0.1, T(4, 'ustaw') + 0.2, OUT)
    for (const i of [0, 1]) {
      const akt = i ? impuls(t, dwa - 0.1, 0.5) + impuls(t, niz, 0.5) + impuls(t, jed - 0.14, 0.5) : impuls(t, oba - 0.1, 0.5) + impuls(t, wyz, 0.5) + impuls(t, trzy - 0.14, 0.5)
      d.skala(i, sk, azDo(kadr, i), TUSZ, 1.12 + 0.2 * akt)
    }
    return { kadr, ust: jasno({ podloga: false, cienR: 15, cienCel: [1, 14, 15] }) }
  }
  U.push({ od: s4, poza: poza45 })
  dz('szum', s4 + 0.16, 0.5)
  dz('wysun', dz9 + 0.2, 0.45)
  dz('wysun', wiec + 0.16, 0.45)
  dz('pokretlo', oba - 0.12 + OB, 1)
  dz('pokretlo', dwa - 0.14 + OB, 1)
  dz('wysun', T(5, 'węższe') + 0.25, 0.5)
  dz('pokretlo', wyz + OB, 1)
  dz('pokretlo', niz + OB, 1)
  dz('wysun', piec + 0.15, 0.5)
  dz('pokretlo', trzy - 0.16 + OB, 1)
  dz('pokretlo', jed - 0.16 + OB, 1)
  for (let i = 0; i < 4; i++) dz('dotyk', T(4, 'szerokości') - 0.06 + i * 0.09, 0.35)

  // ═════ 6. Wydruk próbny i poprawka o jedną pozycję ═════
  const wyd = T(6, 'wydrukuj')
  const lew = T(6, 'lewej')
  const prz = T(6, 'przekręć')
  const wyz6 = T(6, 'wyżej')
  const CIE = 33.5
  const zew6 = T(6, 'zewnętrzne')
  const k6: Kl[] = [
    { t: s6, az: 46, el: 13, d: 74, cel: [0, 14.5, 8], fov: 28 },
    { t: wyd - 0.05, az: 26, el: 22, d: 46, cel: [1.4, 13, 17], fov: 28 },
    { t: T(6, 'etykietę') + 0.5, az: 16, el: 34, d: 34, cel: [1.2, 10.8, 20], fov: 28 },
    { t: lew + 0.25, az: 10, el: 35, d: 28, cel: [-0.2, 10.8, 20], fov: 28 },
    { t: T(6, 'wewnętrzne') + 0.1, az: 12, el: 20, d: 24, cel: [-0.2, 14.6, 18.2], fov: 28 },
    { t: T(6, 'pozycję') + 0.1, az: 10, el: 19, d: 22.5, cel: [-0.2, 14.7, 18.2], fov: 28 },
    { t: wyz6 + 0.35, az: 12, el: 33, d: 31, cel: [1.2, 11.8, 19.6], fov: 28 },
    { t: CIE + 0.1, az: 13, el: 34, d: 30, cel: [1.4, 11.6, 19.7], fov: 28 },
  ]
  const OK1 = T(6, 'pozycję') + 0.22 // pokrętło wewnętrzne o działkę wyżej
  U.push({
    od: s6,
    poza: (d, t) => {
      d.otworz(1)
      const p0 = wysun(t, wyd - 0.1, T(6, 'etykietę') + 0.5, 2 * SKOK)
      const p = p0 + wysun(t, OK1 + 0.02, CIE + 0.02, SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.72 - 0.1 * drga(t, T(6, 'etykietę') + 0.5, 5, 6) })
      d.wydruk.gestosc(BLADO, { od: 2 * SKOK + 0.5, l: 1, p: 1 })
      const o = k(t, OK1 - 0.36, OK1, IO)
      d.docisk(2 + 0.5 * o, 2)
      const kadr = lot(t, k6)
      d.skala(0, k(t, prz - 0.1, prz + 0.2, OUT) * (1 - k(t, OK1 + 0.12, OK1 + 0.3)), azDo(kadr, 0), TUSZ, 1.15 + 0.2 * impuls(t, OK1 - 0.3, 0.5))
      const f = k(t, prz - 0.1, prz + 0.3, OUT) * (1 - k(t, OK1 + 0.2, OK1 + 0.42, IN))
      if (f > 0.01) slupki(d, lerp(0.2, 1.6, o) * f, 1.6 * f, 1, 1.7, 0.72)
      return { kadr, ust: jasno({ cienR: lerp(30, 13, k(t, s6, wyd + 0.4)), cienCel: lerp3([0, 14, 6], [2, 13, 17], k(t, s6, wyd + 0.4)), cien: 0.3 }) }
    },
  })
  const k6b: Kl[] = [
    { t: CIE - 0.02, az: 12, el: 35, d: 31, cel: [-5, 11, 20], fov: 28 },
    { t: CIE + 0.3, az: 24, el: 35, d: 28, cel: [3.6, 10.9, 20], fov: 28 },
    { t: T(6, 'prawej') + 0.15, az: 26, el: 34, d: 27, cel: [3.8, 11, 20], fov: 28 },
    { t: zew6, az: 30, el: 21, d: 24, cel: [4.4, 14.4, 18.2], fov: 28 },
    { t: zew6 + 0.3, az: 30, el: 21, d: 23.5, cel: [4.4, 14.4, 18.2], fov: 28 },
    { t: S(7) + 0.1, az: 24, el: 30, d: 29, cel: [2.8, 12, 19.4], fov: 28 },
  ]
  const OK2 = zew6 + 0.24
  U.push({
    od: CIE,
    poza: (d, t) => {
      d.otworz(1)
      const p = 2 * SKOK + wysun(t, OK2 - 0.06, S(7) - 0.06, SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.72 })
      d.wydruk.gestosc({ od: -1e6, l: 1, p: 0.02 }, { od: 2 * SKOK + 0.5, l: 1, p: 1 })
      const o = k(t, OK2 - 0.34, OK2, IO)
      d.docisk(2, 2 + 0.5 * o)
      const kadr = lot(t, k6b)
      d.skala(1, k(t, zew6 - 0.3, zew6 - 0.05, OUT) * (1 - k(t, OK2 + 0.16, OK2 + 0.34)), azDo(kadr, 1), TUSZ, 1.15 + 0.2 * impuls(t, OK2 - 0.3, 0.5))
      const f = k(t, zew6 - 0.3, zew6, OUT) * (1 - k(t, OK2 + 0.1, OK2 + 0.3, IN))
      if (f > 0.01) slupki(d, 1.6 * f, lerp(0.2, 1.6, o) * f, 1, 1.7, 0.72)
      return { kadr, ust: jasno({ cienR: 13, cienCel: [2, 13, 17], cien: 0.3, klucz: LEWE }) }
    },
  })
  L.push({ od: T(6, 'blado') - 0.04, doo: prz - 0.06, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'Blado po lewej', od: T(6, 'blado') - 0.04 }] })
  L.push({ od: prz + 0.02, doo: CIE - 0.16, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'Wewnętrzne o jedną pozycję wyżej', od: prz + 0.02 }] })
  L.push({ od: T(6, 'blado', 2) - 0.04, doo: zew6 - 0.16, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'Blado po prawej', od: T(6, 'blado', 2) - 0.04 }] })
  L.push({ od: zew6 + 0.02, doo: S(7) - 0.14, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'Zewnętrzne o jedną pozycję wyżej', od: zew6 + 0.02 }] })
  dz('uderzenie', s6 + 0.03, 0.7)
  dz('druk', wyd - 0.1, 0.45, { dl: T(6, 'etykietę') + 0.58 - wyd })
  dz('klik', T(6, 'etykietę') + 0.5, 0.6)
  dz('szum', prz + 0.1, 0.35)
  dz('pokretlo', OK1, 1)
  dz('druk', OK1 + 0.02, 0.45, { dl: CIE - OK1 })
  dz('szum', CIE + 0.12, 0.6)
  dz('pokretlo', OK2, 1)
  dz('druk', OK2 - 0.04, 0.45, { dl: S(7) - OK2 })

  // ═════ 7. Za mocno: głowica się wyciera ═════
  const s7 = S(7)
  const zap = T(7, 'zapas')
  const zby = T(7, 'zbyt')
  const zuz = T(7, 'szybciej')
  const k7: Kl[] = [
    { t: s7, az: -16, el: 12, d: 37, cel: [2, 15.6, 17], fov: 28 },
    { t: zap, az: 6, el: 10, d: 27, cel: [2, 16, 17], fov: 28 },
    { t: zby, az: 9, el: 10, d: 25.5, cel: [2, 16, 17], fov: 28 },
  ]
  const ZAP = zap + 0.14
  const p7 = (czerw: boolean): Poza => (d, t) => {
    d.obudowa(false)
    d.kalka.visible = d.wieszak.visible = d.rolka.visible = false
    const wcisk = k(t, ZAP - 0.1, ZAP, IN)
    const o = k(t, T(7, 'dokręcaj') - 0.1, ZAP - 0.06, Easing.bezier(0.5, 0, 0.6, 1))
    d.glowica.position.y += -0.16 * wcisk - 0.14 * drga(t, ZAP, 9, 8)
    d.docisk(2 + 2 * o, 2 + 2 * o)
    d.etykiety({ posuw: 10.6, wystaje: 3, druk: 'puste', ugiecie: 0.6 })
    const kadr = lot(t, k7)
    d.skala(0, 1, azDo(kadr, 0), TUSZ, 1.2 + 0.3 * impuls(t, ZAP - 0.08, 0.4))
    d.skala(1, 1, azDo(kadr, 1), TUSZ, 1.2 + 0.3 * impuls(t, ZAP - 0.08, 0.4))
    return { kadr, ust: czerw ? czerwono({ podloga: false, cienR: 13, cienCel: [2, 15, 16] }) : jasno({ podloga: false, cienR: 13, cienCel: [2, 15, 16] }) }
  }
  U.push({ od: s7, poza: p7(false) })
  U.push({ od: ZAP - 0.1, krag: { p: [POKR[1].x, 16.6, 18], dl: 0.32 }, poza: p7(true) })
  const k7b: Kl[] = [
    { t: zby - 0.06, az: -22, el: -30, d: 40, cel: [1.5, 15.4, 16.4], fov: 28 },
    { t: T(7, 'docisk'), az: 6, el: -27, d: 27, cel: [2.4, 15.8, 16.4], fov: 28 },
    { t: zuz + 0.1, az: 16, el: -24, d: 20, cel: [3.4, 16.1, 16.4], fov: 28 },
    { t: S(8) + 0.1, az: 26, el: -22, d: 15.5, cel: [4.4, 16.3, 16.4], fov: 28 },
  ]
  const spod = (d: Drukarka, kat: number) => {
    d.obudowa(false)
    d.kalka.visible = d.wieszak.visible = d.rolka.visible = d.mech.visible = d.czujnik.visible = d.prowadnica.visible = false
    d.tasma.g.visible = d.wydruk.g.visible = false
    d.glowica.rotation.x = kat
  }
  U.push({
    od: zby - 0.06,
    poza: (d, t) => {
      spod(d, -0.5)
      d.docisk(4, 4)
      const z = k(t, zuz, T(7, 'głowicę') + 0.1, (x) => x)
      d.zuzycie(z)
      // cała głowica drży, gdy pasek się wyciera
      d.glowica.position.x = t > zuz && t < T(7, 'głowicę') + 0.2 ? 0.05 * Math.sin(t * 95) : 0
      return { kadr: lot(t, k7b), ust: czerwono({ podloga: false, cienR: 12, cienCel: [2, 15, 15], klucz: [10, 20, 46], kluczSila: 1.8 }) }
    },
  })
  L.push({ od: ZAP - 0.02, doo: zby - 0.12, y: 80, rozm: 72, halo: TLO, grupy: [{ tx: 'Za mocno', od: ZAP - 0.02 }] })
  L.push({ od: zuz - 0.02, doo: S(8) - 0.1, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'Głowica wyciera się szybciej', od: zuz - 0.02 }] })
  dz('pokretlo', T(7, 'dokręcaj') + 0.22, 0.9)
  dz('pokretlo', ZAP - 0.06, 1)
  dz('prasa', ZAP, 1)
  dz('szum', zby + 0.1, 0.5)
  dz('oderwij', zuz + 0.3, 0.5)
  dz('oderwij', zuz + 0.62, 0.4)

  // ═════ 8. Równo od brzegu do brzegu: złoty kadr ═════
  const s8 = S(8)
  const br1 = T(8, 'brzegu')
  const br2 = T(8, 'brzegu', 2)
  const GOT = 41.5
  const PB = 43.06 // „blado” w następnej scenie: kadr jeszcze raz blednie
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 46, el: 18, d: 132, cel: [2, 13, 1], fov: 28 },
    { t: T(8, 'jest') + 0.06, az: 24, el: 26, d: 62, cel: [0, 12, 13], fov: 28 },
    { t: br1 - 0.04, az: 2, el: 46, d: 12.5, cel: [-1.9, 10.6, 21.4], fov: 34 },
    { t: br2 + 0.04, az: 6, el: 46, d: 12.5, cel: [5.4, 10.6, 21.4], fov: 34 },
    { t: GOT + 0.04, az: 22, el: 8, d: 88, cel: [0.6, 20, 3], fov: 28 },
    { t: 42.6, az: 12, el: 7, d: 94, cel: [0.2, 20.8, 2], fov: 28 },
    { t: 43.4, az: 6, el: 7, d: 88, cel: [0.4, 20.4, 3], fov: 28 },
  ]
  const p8 = (d: Drukarka, t: number): Kadr => {
    d.rozloz((c) => {
      const i = KOL.indexOf(c)
      const a = s8 - 0.1 + (KOL.length - i) * 0.016
      return 1.2 * (1 - k(t, a, a + 0.44, Easing.bezier(0.5, 0, 0.9, 0.6)))
    })
    const p = wysun(t, s8 + 0.3, br1 - 0.04, 2 * SKOK) + wysun(t, PB - 0.14, PB + 0.4, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.9 - 0.1 * drga(t, br1 - 0.04, 5, 6) })
    d.wydruk.gestosc(PELNE, { od: 2 * SKOK + 0.5, l: 0.1, p: 1 })
    if (t > br2 + 0.2) d.slowo(3, zaPlecami(14, 32, lerp(2, 33.3, k(t, GOT - 0.16, GOT + 0.14, OUT))), 21.6, (14 * Math.PI) / 180, '#FFFFFF', k(t, GOT - 0.04, GOT + 0.04) * (1 - k(t, PB - 0.1, PB + 0.14)))
    return lot(t, k8)
  }
  U.push({ od: s8, krag: { p: [4, 16.2, 16.4], dl: 0.4, przed: 0.1 }, poza: (d, t) => ({ kadr: p8(d, t), ust: zlote() }) })
  U.push({ od: PB - 0.12, krag: { p: [-12, 18, 0], dl: 0.34 }, poza: (d, t) => ({ kadr: p8(d, t), ust: jasno() }) })
  dz('szum', s8 + 0.1, 0.6)
  dz('uderzenie', s8 + 0.36, 0.9)
  dz('druk', s8 + 0.34, 0.45, { dl: br1 - s8 - 0.4 })
  dz('wysun', br2 - 0.1, 0.5)
  dz('uderzenie', GOT, 1)
  dz('druk', PB - 0.14, 0.4, { dl: 0.5 })
  dz('szum', PB + 0.04, 0.4)

  // ═════ 9. Czyszczenie głowicy, potem serwis ═════
  const wyc = T(9, 'wyczyść')
  const zgl = T(9, 'zgłoś')
  const ad = T(9, 'serwis')
  const KAT_GL = -0.5
  const xP = (t: number) => lerp(-3.9, 9.3, k(t, wyc + 0.12, T(9, 'to') + 0.08, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  const k9: Kl[] = [
    { t: wyc - 0.14, az: 24, el: -24, d: 26, cel: [0, 15.4, 16.4], fov: 28 },
    { t: wyc + 0.4, az: 14, el: -24, d: 21, cel: [0.4, 15.5, 16.4], fov: 28 },
    { t: T(9, 'to') + 0.1, az: 6, el: -24, d: 21, cel: [3.6, 15.5, 16.4], fov: 28 },
    { t: zgl + 0.1, az: 0, el: -24, d: 27, cel: [3, 15.4, 16.4], fov: 28 },
  ]
  const PASEK: V3 = [0.5, 16.2, 16.2]
  U.push({
    od: wyc - 0.14,
    krag: { p: GLOW, dl: 0.4, przed: 0.04 },
    poza: (d, t) => {
      spod(d, KAT_GL)
      const x = xP(t)
      d.brud(x)
      d.patyczek.visible = true
      // szoruje w poprzek paska: w górę i w dół wzdłuż jego płaszczyzny
      const sz = 0.35 + 0.42 * Math.sin(t * 34) * k(t, wyc + 0.1, wyc + 0.3) * (1 - k(t, T(9, 'to') - 0.02, T(9, 'to') + 0.1))
      d.patyczek.position.set(x, 15.8 + 0.479 * sz - 3.2 * k(t, T(9, 'to') + 0.06, T(9, 'to') + 0.4, IN), 16.5 + 0.878 * sz)
      d.patyczek.rotation.set(-0.85, 0, -0.28)
      return { kadr: lot(t, k9), ust: ciemno({ cienR: 11, cienCel: [2, 15, 16], klucz: [8, 18, 46], kluczSila: 1.9, niebo: 0.7, otoczenie: 0.5 }) }
    },
  })
  L.push({ od: wyc + 0.02, doo: zgl - 0.2, y: 80, rozm: 56, halo: TLO, grupy: [{ tx: 'Zimna głowica, alkohol izopropylowy 99,7%', od: wyc + 0.02 }] })
  const k9c: Kl[] = [
    { t: zgl - 0.1, az: -2, el: 6, d: 66, cel: [-4, 13, 6], fov: 27 },
    { t: ad + 0.05, az: -19, el: 8, d: 126, cel: [-21.6, 17.6, -7.4], fov: 27 },
    { t: T(9, 'link') + 0.9, az: -21, el: 8, d: 126, cel: [-21.8, 17.6, -8.2], fov: 27 },
  ]
  U.push({
    od: zgl - 0.1,
    krag: { p: PASEK, dl: 0.45 },
    poza: (d, t) => {
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.62 })
      return { kadr: lot(t, k9c, { dryf: 1 - k(t, 48.2, 49.4) }), ust: jasno({ klucz: LEWE }) }
    },
  })
  dz('szum', wyc, 0.5)
  dz('wysun', wyc + 0.5, 0.5)
  dz('szum', zgl + 0.05, 0.4)
  dz('druk', ad - 0.1, 0.4, { dl: 1.05 })

  // podpis schodzi, zanim zmieni się ujęcie
  for (const z of [...A, ...L]) {
    const c = U.find((u) => u.od - (u.krag?.przed ?? 0) > z.od + 0.3)
    if (c) z.doo = Math.min(z.doo, c.od - (c.krag?.przed ?? 0) - 0.15)
  }
  const blednie = (t: number) => Math.max(k(t, jedn - 0.06, jedn + 0.36, OUT) * (1 - k(t, s2 - 0.02, s2 + 0.3, IO)), t > PB ? k(t, PB, PB + 0.3, OUT) * (t < wyc + 0.1 ? 1 : 0) : 0)
  const tabela = { wym: T(4, 'szerokości') - 0.1, od: T(5, 'im') - 0.02, doo: s6, wiersz: (t: number) => k(t, T(5, 'węższe') + 0.1, T(5, 'węższe') + 0.5, IOQ) + k(t, piec, piec + 0.4, IOQ), szer, kadr: poza45, wyst: WYST, jestWiersz: T(5, 'im') + 0.12 }
  return { U, L, D, A, blednie, tabela, zgl, ad, li: T(9, 'link') }
}

// moment uderzenia w plikach dźwiękowych i katalog, z którego pochodzą
const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, pokrywa: 0.23, szum: 0.24, oderwij: 0.39, druk: 0, uderzenie: 0.25, dotyk: 0.02, pokretlo: 0.29, prasa: 0.06 }
const ZRODLO: Record<string, string> = { uderzenie: 'zt231-media-out/efekty/', dotyk: 'zt231-media-out/efekty/', pokretlo: 'zt231-docisk/efekty/', prasa: 'zt231-docisk/efekty/' }

/** podpis na płytce, połączony kreską z punktem w 3D */
const Podpis: React.FC<{ z: Znak; t: number; kadr: Kadr }> = ({ z, t, kadr }) => {
  if (t < z.od || t > z.doo + 0.16) return null
  const we = k(t, z.od, z.od + 0.24, OUT)
  const wy = k(t, z.doo, z.doo + 0.14, IN)
  const [x, y] = naEkran(kadr, z.p)
  const X = x + z.dx
  const Y = y + z.dy
  return (
    <div style={{ opacity: 1 - wy }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={x} y1={y} x2={lerp(x, X, we)} y2={lerp(y, Y, we)} stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
        <line x1={x} y1={y} x2={lerp(x, X, we)} y2={lerp(y, Y, we)} stroke={TUSZ} strokeWidth={4} strokeLinecap="round" />
        <circle cx={x} cy={y} r={11 * we} fill={TUSZ} stroke="#FFFFFF" strokeWidth={4} />
      </svg>
      <div style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, k(t, z.od + 0.04, z.od + 0.3, SPR))})`, opacity: k(t, z.od + 0.04, z.od + 0.14), background: z.tlo ?? '#FFFFFF', color: z.kol ?? TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: z.rozm ?? 58, fontWeight: 700, letterSpacing: '-0.022em', whiteSpace: 'pre' }}>{z.tx}</div>
    </div>
  )
}

const WIERSZE = [
  ['od 89 mm', '2', '2'],
  ['76 mm', '2,5', '1,5'],
  ['51 mm', '3', '1'],
  ['25 mm', '4', '1'],
]
/** tabela ustawień startowych i wymiar szerokości na etykiecie */
const Tabela: React.FC<{ t: number; tab: ReturnType<typeof film>['tabela']; d: Drukarka }> = ({ t, tab, d }) => {
  if (t < tab.wym || t >= tab.doo) return null
  d.zeruj()
  const { kadr } = tab.kadr(d, t)
  const w = tab.szer(t)
  const s = tab.wyst + 0.75
  const a = naEkran(kadr, naEt(s, 0, 0.6))
  const b = naEkran(kadr, naEt(s, w, 0.6))
  const we = k(t, tab.wym, tab.wym + 0.4, OUT)
  const na = k(t, tab.od, tab.od + 0.35, OUT)
  const sr = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  // wymiar gaśnie, zanim liczba dojdzie do dolnej krawędzi kadru (najazd na pokrętła)
  const wid = we * (1 - k(Math.max(a[1], b[1], sr[1] + 24), 962, 992) * (1 - k(t, tab.od - 0.15, tab.od + 0.1)))
  const L = (x: number, y: number, u: number): [number, number] => [lerp(x, sr[0], 1 - u), lerp(y, sr[1], 1 - u)]
  const A0 = L(a[0], a[1], we)
  const B0 = L(b[0], b[1], we)
  const W = 104
  const K = [300, 245, 245]
  const wie = tab.wiersz(t)
  const akt = k(t, tab.jestWiersz, tab.jestWiersz + 0.25, OUT)
  return (
    <>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g stroke={TUSZ} strokeWidth={5} strokeLinecap="round" opacity={wid}>
          <line x1={A0[0]} y1={A0[1]} x2={B0[0]} y2={B0[1]} />
          <line x1={A0[0]} y1={A0[1] - 20} x2={A0[0]} y2={A0[1] + 20} />
          <line x1={B0[0]} y1={B0[1] - 20} x2={B0[0]} y2={B0[1] + 20} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: sr[0], top: sr[1] + 26, transform: 'translateX(-50%)', opacity: wid, fontSize: 64, fontWeight: 750, letterSpacing: '-0.03em', color: TUSZ, fontVariantNumeric: 'tabular-nums', whiteSpace: 'pre' }}>{Math.round(w * 10)} mm</div>
      <div style={{ position: 'absolute', left: 60, top: 262, width: 790, color: TUSZ }}>
        <div style={{ display: 'flex', height: 74, alignItems: 'center', fontSize: 37, fontWeight: 600, letterSpacing: '-0.02em', opacity: 0.8 * na }}>
          {['Szerokość', 'Wewnętrzne', 'Zewnętrzne'].map((n, i) => (
            <div key={n} style={{ width: K[i], boxSizing: 'border-box', paddingLeft: i ? 0 : 32, textAlign: i ? 'center' : 'left' }}>{n}</div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, top: 74 + wie * W, width: 790, height: W, borderRadius: 20, background: ZLOTO, opacity: akt, transform: `scale(${lerp(0.96, 1, akt)})` }} />
        {WIERSZE.map((r, i) => {
          const x = k(t, tab.od + 0.05 + i * 0.06, tab.od + 0.33 + i * 0.06, OUT)
          const n = clamp01(1 - Math.abs(i - wie)) * akt
          return (
            <div key={i} style={{ position: 'absolute', left: 0, top: 74 + i * W, width: 790, height: W, display: 'flex', alignItems: 'center', fontSize: 60, fontWeight: n > 0.5 ? 750 : 600, letterSpacing: '-0.025em', opacity: x * lerp(lerp(0.85, 0.55, akt), 1, n), transform: `translateX(${(1 - x) * -60}px)`, boxSizing: 'border-box', fontVariantNumeric: 'tabular-nums' }}>
              {r.map((v, j) => (
                <div key={j} style={{ width: K[j], boxSizing: 'border-box', paddingLeft: j ? 0 : 32, textAlign: j ? 'center' : 'left', whiteSpace: 'pre' }}>{v}</div>
              ))}
            </div>
          )
        })}
      </div>
    </>
  )
}

export const Zt231Docisk: React.FC<Zt231Props> = ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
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
  const podpisy = def.A.filter((z) => t >= z.od && t <= z.doo + 0.16)
  let kadrP: Kadr | null = null
  if (podpisy.length && plan) {
    plan.d.zeruj()
    kadrP = u.poza(plan.d, t).kadr
  }
  const b = def.blednie(t)
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && kolo && <Plotno plan={plan} t={t} poza={U[i - 1].poza} probki={probki} skala={skala} w={w} h={h} />}
      {/* połowa kadru blednie tak jak etykieta */}
      {b > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: 'linear-gradient(90deg, rgba(228,233,236,.93) 0%, rgba(228,233,236,.88) 24%, rgba(228,233,236,.62) 38%, rgba(228,233,236,.2) 52%, rgba(228,233,236,0) 62%)', transform: `translateX(${(b - 1) * 1250}px)` }} />
      )}
      {plan && (
        <Plotno plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} w={w} h={h} style={{ zIndex: kolo ? 2 : 0, ...(kolo ? { clipPath: `circle(${kolo.r}px at ${kolo.cx}px ${kolo.cy}px)` } : {}) }} />
      )}
      <div style={{ position: 'absolute', inset: 0, zIndex: 3 }}>
        {plan && <Tabela t={t} tab={def.tabela} d={plan.d} />}
        {kadrP && podpisy.map((z) => <Podpis key={z.tx} z={z} t={t} kadr={kadrP!} />)}
        {def.L.map((l, j) => (
          <Napis key={j} l={l} t={t} />
        ))}
        {t > def.zgl && <PlanszaKoncowa t={t} ad={def.ad} li={def.li} />}
      </div>
      {dzwiek}
    </AbsoluteFill>
  )
}
