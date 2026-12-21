import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { IOQ, Napis, PR, PlanszaKoncowa, SPR, bieg, ciemno, czerwono, glosnoscMuzyki, jasno, lerp3, lot, zaPlecami, type Dane, type Dzw, type Kl, type Zt231Props } from '../zt231/Film'
import { EK_H, GUZIK, NIEB_UI, WIERSZ, type StanEkranu } from './ekrany'
import { CZERWONY, DROGA, ET_X, POSZ, SKOK, SZER_W, S_CZUJ, ZIELONY, ZOLTY, naEkranie, tor, type Czesc, type Drukarka, type Rodzaj, type Wersja } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Film „Media Out” w Zebrze ZT421: ten sam film co przyjęty Zt411MediaOut (src/zt411/Film.tsx), przeniesiony na szerszy model.
// Film.tsx zostaje bez zmian (obraz ZT411 ma się nie zmienić), tu jest jego kopia z poprawkami dla szerokości:
// kadry ogólne odsunięte o F i przesunięte o połowę poszerzenia W, etykiety 10,6 cm (w modelu bez części serii etykiety
// mają 5,6 cm, więc taśmę etykiet układa tu własna funkcja), czujnik „obok etykiet” stoi za ich szerszą krawędzią.
// Motyw ten sam: zielona plamka czujnika szuka etykiety. Czujnik jeździ w poprzek toru na żółtym suwaku.

const niebiesko = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: NIEB_UI, klucz: PR, cienR: 40, cienCel: [0, 12, 0], cien: 0.5, kluczSila: 1.9, ...p })

type Ujecie = { od: number; poza: Poza; krag?: { p: V3; dl: number; przed?: number } }

const KOL: Czesc[] = ['drzwi', 'przod', 'kolumna', 'lewa', 'tyl', 'spod', 'sciana']
const DOB = 1.2 // czujnik pod otworem etykiety (otwór jest 2,8 cm od brzegu przy ściance)
/** plamka czujnika na taśmie przy położeniu x */
const CZ = (x: number): V3 => [x, 14.26, 9.53]
const E_MID = naEkranie(240, 424) as V3
const E_NAP = naEkranie(240, 300) as V3 // napis „Media Out” na ekranie
const PB: V3 = [-11.26, 15.2, 25.1] // przycisk PAUSE
const PLAN: V3 = [0, 60, 0] // ekrany latają wysoko nad drukarką
const PL_H = (12 * EK_H) / 480 // wysokość planszy ekranu w cm przy skali 1
/** położenie elementu ekranu w pionie planszy (cm od środka, w górę dodatnie) */
const naPlanszy = (v: number) => (0.5 - v / EK_H) * PL_H

const film = (T: Tf, dane: Dane, wersja: Wersja) => {
  const S = (n: number) => dane.sceny[n - 1].od
  // szersza drukarka: W = poszerzenie w prawo, F = odsunięcie kadrów ogólnych, SZ = szerokość etykiet
  const W = POSZ[wersja]
  const F = W ? 1.12 : 1
  const SZ = SZER_W[wersja]
  const ZLE = ET_X + SZ + 1.9 // czujnik obok etykiet (w ZT411 5,9)
  const DZ = ZLE - 5.9 // o tyle dalej w prawo stoją ujęcia przy czujniku obok etykiet
  const DL = (SZ - SZER_W.ZT411) / 2 // środek etykiet dalej w prawo
  const FE = W ? 1.15 : 1 // zbliżenia etykiet: szersza etykieta, kamera trochę dalej
  /** punkt ujęcia ogólnego: środek szerszej drukarki */
  const og = (c: V3): V3 => [c[0] + W / 2, c[1], c[2]]
  /** taśma etykiet tak jak d.etykiety() w modelu bez części serii, ale w szerokości etykiet tej wersji */
  const etykiety = (d: Drukarka, o: { posuw?: number; wystaje?: number; ugiecie?: number; druk?: Rodzaj; druk2?: Rodzaj; zmiana?: number }) => {
    d.etykiety(o)
    const { posuw = 0, wystaje = 7.5, ugiecie = 1, druk = 'druk', druk2 = 'otwor', zmiana } = o
    const p = (s: number) => tor(s, ugiecie)
    const GL = -1.4
    const od = -DROGA - 0.6
    if (zmiana === undefined) {
      d.tasma.ustaw(od, Math.min(GL, wystaje), p, ET_X, posuw, 'puste', SZ)
      d.tasma2.ustaw(GL, wystaje, p, ET_X, posuw, druk, SZ)
    } else {
      d.tasma.ustaw(od, zmiana, p, ET_X, posuw, druk2, SZ)
      d.tasma2.ustaw(zmiana, wystaje, p, ET_X, posuw, 'puste', SZ)
    }
  }
  const U: Ujecie[] = []
  const L: Linia[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })

  // przesuw taśmy, przy którym środek etykiety stoi nad wiązką
  const pr = S_CZUJ - Math.floor(S_CZUJ / SKOK) * SKOK
  const p0 = pr + 0.46 * SKOK

  const blad = (d: Drukarka) => {
    d.dioda('status', CZERWONY, 1)
    d.dioda('supplies', CZERWONY, 1)
    d.pokaz({ e: 'home', stan: 'out' })
  }
  const gotowa = (d: Drukarka) => {
    d.dioda('status', ZIELONY, 1)
    d.pokaz({ e: 'home', stan: 'idle' })
  }

  // ═════ 1. Druk staje, „Media Out”, a etykiety są w środku ═════
  const STOP = 0.5
  const media = T(1, 'media')
  const out = T(1, 'out')
  const k1: Kl[] = [
    { t: 0, az: 30, el: 12, d: 19 * FE, cel: [1.4 + DL, 15.6, 27], fov: 46, prz: -8 },
    { t: STOP, az: 20, el: 9, d: 20.5 * FE, cel: [1.4 + DL, 15.8, 27], fov: 43, prz: -4 },
    { t: STOP + 0.18, az: 15, el: 8, d: 24 * FE, cel: [1.2 + DL, 16.4, 25], fov: 41, prz: -3 },
    { t: 1.15, az: -25, el: 6, d: 122 * F, cel: og([0, 22.5, 0]), fov: 27 },
    { t: 1.95, az: -20, el: 6, d: 118 * F, cel: og([0, 22.5, 0]), fov: 27 },
    { t: 2.5, az: -8, el: 8, d: 24, cel: E_NAP, fov: 27, prz: 2, so: 0.1 },
    { t: media + 0.1, az: -2, el: 8, d: 21, cel: E_NAP, fov: 27, so: 0.1 },
    { t: out + 0.2, az: 6, el: 7, d: 23, cel: E_NAP, fov: 27 },
    { t: 4.34, az: 24, el: 6, d: 116 * F, cel: og([0, 21, 0]), fov: 27 },
    { t: 4.8, az: 27, el: 6, d: 113 * F, cel: og([0.4, 21, 0]), fov: 27 },
    { t: T(1, 'założone') + 0.35, az: 78, el: 13, d: 58 * F, cel: [8 + W, 22, -5], fov: 27 },
    { t: S(2), az: 82, el: 14, d: 50 * F, cel: [9 + W, 21.5, -6], fov: 27 },
  ]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const p = bieg(t, -0.3, STOP - 0.05, 22)
    etykiety(d, { posuw: p, wystaje: -0.2 + p, ugiecie: lerp(0.5, 1, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.16 * drga(t, STOP, 5, 6) })
    if (t > STOP) blad(d)
    else gotowa(d)
    // „ZT411” wstaje za drukarką, gdy kamera odjeżdża; chowa się przed najazdem na ekran
    const u = k(t, 0.86, 1.22, OUT)
    const w = k(t, 0.98, 1.05) * (1 - k(t, 1.97, 2.09))
    if (t > 0.9 && t < 2.1) d.haslo('ZT421', og(zaPlecami(-23, 34, lerp(-8, 33, u))), 22, (-23 * Math.PI) / 180, TUSZ, w)
    if (t > 4.14 && t < 4.92) d.haslo('MEDIA OUT', og(zaPlecami(25, 34, lerp(20, 35, k(t, 4.14, 4.4, OUT)) - lerp(0, 16, k(t, 4.74, 4.92, IN)))), 14, (25 * Math.PI) / 180, '#FFFFFF', k(t, 4.21, 4.28) * (1 - k(t, 4.8, 4.9)))
    return lot(t, k1, { ped: true })
  }
  U.push({ od: 0, poza: (d, t) => ({ kadr: p1(d, t), ust: jasno({ klucz: lerp3(PR, LEWE, k(t, 0.7, 1.1)), cien: 0.3 }) }) })
  U.push({ od: media - 0.02, krag: { p: E_NAP, dl: 0.42 }, poza: (d, t) => ({ kadr: p1(d, t), ust: czerwono({ klucz: lerp3(LEWE, PR, k(t, 3.9, 4.3)) }) }) })
  dz('druk', 0.0, 0.5, { dl: 0.5 })
  dz('klik', STOP, 0.75)
  dz('uderzenie', 1.14, 0.8)
  dz('wysun', 2.3, 0.4)
  dz('uderzenie', media + 0.12, 0.95)
  dz('szum', 4.3, 0.5)
  dz('szum', 5.05, 0.5)

  // ═════ 2. Rozłożona drukarka; w ciemności czujnik jedzie i staje obok etykiet ═════
  const s2 = S(2)
  const czA = T(2, 'czujnik')
  const prz = T(2, 'przesuwa')
  const obok2 = T(2, 'obok')
  const CIEM = czA - 0.12
  const k2: Kl[] = [
    { t: s2, az: 60, el: 12, d: 108 * F, cel: og([2, 16, -2]), fov: 28 },
    { t: s2 + 0.55, az: 44, el: 18, d: 152 * F, cel: og([3, 15.5, 0]), fov: 28 },
    { t: CIEM - 0.05, az: 38, el: 19, d: 145 * F, cel: og([3, 15.5, 0]), fov: 28 },
    { t: CIEM + 0.5, az: 44, el: 23, d: 40, cel: [2.4, 14.6, 4], fov: 30 },
    { t: prz - 0.02, az: 38, el: 30, d: 15, cel: [2.2, 14.3, 9.2], fov: 30, prz: -2, so: 0.1, os: CZ(DOB) },
    { t: obok2 + 0.1, az: 46, el: 30, d: 14, cel: [4.4 + DZ, 14.3, 9.4], fov: 30, so: 0.1, os: CZ(ZLE) },
    { t: S(3), az: 42, el: 29, d: 12.5, cel: [4.9 + DZ, 14.3, 9.4], fov: 30, so: 0.1, os: CZ(ZLE) },
  ]
  const p2 = (d: Drukarka, t: number): Kadr => {
    blad(d)
    d.rozloz((c) => {
      const i = KOL.indexOf(c)
      const a = s2 + 0.02 + i * 0.022
      return 0.94 * k(t, a, a + 0.5, OUT) + 0.06 * k(t, a + 0.4, CIEM) + 3.2 * k(t, CIEM - 0.15 + i * 0.015, CIEM + 0.42, IN)
    })
    d.odslon(k(t, s2 + 0.35, CIEM + 0.3, IO))
    const x = lerp(DOB, ZLE, k(t, prz - 0.08, prz + 0.8, IO))
    d.czujnikX(x)
    etykiety(d, { posuw: p0, wystaje: 3 })
    d.tasma.barwa(lerp(1, 0.62, k(t, CIEM, CIEM + 0.4)))
    d.tasma2.barwa(lerp(1, 0.62, k(t, CIEM, CIEM + 0.4)))
    d.swiatlo(k(t, CIEM + 0.3, CIEM + 0.55), d.zasloniete(x, p0, 'puste', SZ), d.naTasmie(x, SZ))
    return lot(t, k2)
  }
  U.push({ od: s2, poza: (d, t) => ({ kadr: p2(d, t), ust: czerwono({ cien: 0.4 }) }) })
  U.push({
    od: CIEM,
    krag: { p: CZ(DOB), dl: 0.45 },
    poza: (d, t) => {
      const b = k(t, CIEM + 0.2, prz)
      return { kadr: p2(d, t), ust: ciemno({ cienR: lerp(34, 12, b), cienCel: lerp3([0, 12, 2], [2.4, 14, 9.5], b) }) }
    },
  })
  L.push({ od: prz - 0.05, doo: obok2 - 0.25, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Czujnik się przesuwa', od: prz - 0.05 }] })
  L.push({ od: obok2 - 0.05, doo: S(3) - 0.05, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Światło obok etykiet', od: obok2 - 0.05 }] })
  dz('uderzenie', s2 + 0.1, 0.9)
  dz('wysun', s2 + 0.35, 0.4)
  dz('szum', CIEM + 0.15, 0.6)
  dz('wysun', prz + 0.12, 0.55)
  dz('klik', prz + 0.78, 0.6)

  // ═════ 3–7. Otwarta drukarka: pokrywa, głowica, taśma, czujnik, suwak, otwór, zamknięcie ═════
  const s3 = S(3)
  const otw = T(3, 'otwórz')
  const pod = T(3, 'podnieś')
  const wyj = T(3, 'wyjmij')
  const ziel = T(4, 'zielone')
  const padac = T(4, 'padać')
  const przech = T(4, 'przechodzić')
  const przer = T(4, 'przerwę')
  const obok = T(5, 'obok')
  const suw = T(5, 'żółtym')
  const s6 = S(6)
  const ustaw = T(6, 'ustaw')
  const zaloz = T(7, 'załóż')
  const zamk = T(7, 'zamknij')
  const pokr = T(7, 'pokrywę')
  const ekr = T(7, 'ekranie')
  const wyb = T(7, 'wybierz')
  const druk = T(7, 'druk')
  const czu = T(7, 'czujniki')
  const recz = T(7, 'ręczną')
  const START = T(7, 'kalibrację') + 0.62
  const k3: Kl[] = [
    { t: s3, az: 44, el: 12, d: 112 * F, cel: og([3, 17, 0]), fov: 27 },
    { t: otw + 0.35, az: 52, el: 14, d: 128 * F, cel: og([0, 22, 0]), fov: 27 },
    { t: pod - 0.2, az: 54, el: 14, d: 122 * F, cel: og([0.5, 21.5, 1]), fov: 27 },
    { t: pod + 0.3, az: 58, el: 13, d: 47 * F, cel: og([4, 18.4, 13]), fov: 27 },
    { t: wyj - 0.02, az: 59, el: 12, d: 44 * F, cel: og([4, 18.6, 12]), fov: 27 },
    { t: wyj + 0.5, az: 50, el: 14, d: 66 * F, cel: og([6, 20, 7]), fov: 27 },
    { t: S(4) - 0.12, az: 48, el: 16, d: 62 * F, cel: og([5, 19.4, 7]), fov: 27 },
    { t: ziel + 0.1, az: 40, el: 33, d: 13.5, cel: [1.8, 14.4, 9.6], fov: 30 },
    { t: padac - 0.05, az: 38, el: 34, d: 12.4, cel: [1.7, 14.4, 9.6], fov: 30 },
    { t: przech, az: 34, el: 40, d: 11.2, cel: [1.6, 14.5, 10], fov: 30 },
    { t: S(5) - 0.15, az: 29, el: 41, d: 10.4, cel: [1.6, 14.5, 9.9], fov: 30 },
    { t: obok + 0.15, az: 46, el: 32, d: 12.6, cel: [4.6 + DZ, 14.4, 9.6], fov: 30 },
    { t: suw - 0.16, az: 126, el: -9, d: 17, cel: [4.6 + DZ, 11.9, 7.2], fov: 30 },
    { t: suw + 0.74, az: 120, el: -7, d: 16, cel: [3.0 + 0.4 * DZ, 11.9, 7.2], fov: 30 },
    { t: s6 + 0.28, az: 32, el: 38, d: 12, cel: [2.2, 14.5, 10], fov: 30 },
    { t: ustaw, az: 27, el: 42, d: 10.8, cel: [1.9, 14.5, 10], fov: 30 },
    { t: S(7) - 0.45, az: 20, el: 44, d: 9, cel: [1.4, 14.5, 9.8], fov: 30 },
    { t: zaloz + 0.12, az: 50, el: 13, d: 74 * F, cel: og([4, 19.5, 6]), fov: 27 },
    { t: zamk + 0.45, az: 56, el: 12, d: 50 * F, cel: og([4, 18.8, 11]), fov: 27 },
    { t: pokr + 0.1, az: 46, el: 13, d: 124 * F, cel: og([0, 21.5, 0]), fov: 27 },
    { t: pokr + 0.42, az: 36, el: 12, d: 104 * F, cel: og([-1, 19, 4]), fov: 27 },
    { t: ekr - 0.05, az: 10, el: 8, d: 34, cel: E_MID, fov: 27 },
    { t: wyb - 0.12, az: 2, el: 8, d: 17, cel: E_MID, fov: 27 },
    { t: druk, az: 0, el: 8, d: 15.5, cel: E_MID, fov: 27 },
  ]
  const wgl = (t: number, a: number, a1: number, b: number, b1: number) => k(t, a, a1, IO) * (1 - k(t, b, b1, IO))
  /** głowica, belka i taśma odjeżdżają w górę, gdy kamera jest przy czujniku */
  const odkryty = (t: number) => wgl(t, S(4) - 0.08, S(4) + 0.52, S(7) - 0.1, S(7) + 0.36)
  const otwarta = (d: Drukarka, t: number): Ustawienia => {
    blad(d)
    if (t > wyb - 0.04) d.pokaz({ e: 'home', stan: 'out', traf: true })
    d.otworz((k(t, otw - 0.05, otw + 0.72, IOQ) + 0.012 * drga(t, otw + 0.72, 5, 7)) * (1 - k(t, pokr - 0.02, pokr + 0.52, IOQ)))
    const gl = k(t, pod + 0.24, pod + 0.52, SPR) * (1 - k(t, zamk + 0.1, zamk + 0.36, IO))
    d.podnies(k(t, pod - 0.04, pod + 0.3, IO) * (1 - k(t, zamk + 0.34, zamk + 0.62, OUT)), gl)
    d.wysunTasme(lerp(0, 70, k(t, wyj - 0.02, wyj + 0.72, (x) => x * x * (3 - 2 * x)) * (1 - k(t, zaloz + 0.02, zaloz + 0.66, OUT))))
    d.odslon(odkryty(t))

    // czujnik: dobrze, potem „jeśli świeci obok”, suwak, otwór
    let x = DOB
    x = lerp(x, ZLE, k(t, S(5) - 0.06, obok + 0.12, IO))
    x = lerp(x, DOB, k(t, suw - 0.06, suw + 0.72, IO))
    x = lerp(x, 2.9, k(t, s6 + 0.1, s6 + 0.6, IO))
    x = lerp(x, DOB, k(t, ustaw + 0.06, ustaw + 0.78, IO))
    d.czujnikX(x)

    // przerwa wjeżdża w światło na słowie „przerwę”; potem dojeżdżają etykiety z otworem
    let pos = p0 + 0.5 * SKOK * k(t, przech + 0.1, przer + 0.12, IO) + 0.04 * SKOK
    pos += 0.5 * SKOK * k(t, S(5) - 0.5, S(5) - 0.08, IO)
    const zm = k(t, s6 - 0.32, s6 + 0.62, IO)
    const DRG = 17.5
    pos += zm * (DRG - 0.5 * SKOK)
    const usz = Math.round((pos - pr) / SKOK) * SKOK + pr
    if (t > s6 + 0.7) pos = lerp(pos, usz, k(t, ustaw - 0.3, ustaw + 0.1, IO))
    const rodz = t > s6 - 0.33
    etykiety(d, { posuw: pos, wystaje: 7.5, druk: 'druk', ...(rodz ? { zmiana: lerp(-30, S_CZUJ + 7.4, zm), druk2: 'otwor' as const } : {}) })
    const podOtw = rodz && zm > 0.62
    const sw = k(t, ziel - 0.16, ziel + 0.06) * (1 - k(t, S(7) - 0.1, S(7) + 0.2))
    d.swiatlo(sw, d.zasloniete(x, pos, podOtw ? 'otwor' : 'puste', SZ), d.naTasmie(x, SZ))

    const bl = odkryty(t)
    const zt = k(t, obok + 0.2, suw - 0.2) * (1 - k(t, suw + 0.8, s6 + 0.2)) // przy suwaku światło od strony kamery
    return jasno({ cienR: lerp(40, 12, bl), cienCel: lerp3([0, 12, 0], [2.4, 14, 9.5], bl), cien: 0.36 * (1 - bl), klucz: lerp3(lerp3(PR, [16, 46, 30], bl), [34, 16, -26], zt) })
  }
  U.push({ od: s3, poza: (d, t) => ({ ust: otwarta(d, t), kadr: lot(t, k3, { dryf: 1 - k(t, wyb - 0.4, wyb) }) }) })
  L.push({ od: pod - 0.02, doo: wyj - 0.08, y: 88, rozm: 54, halo: TLO, grupy: [{ tx: 'Uwaga: głowica może być gorąca', od: pod - 0.02 }] })
  L.push({ od: padac - 0.05, doo: T(4, 'tylko') - 0.14, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Światło pada na etykietę', od: padac - 0.05 }] })
  L.push({ od: T(4, 'tylko') - 0.06, doo: S(5) - 0.2, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Przechodzi tylko przez przerwę', od: T(4, 'tylko') - 0.06 }] })
  L.push({ od: obok - 0.1, doo: suw - 0.4, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Świeci obok etykiet', od: obok - 0.1 }] })
  L.push({ od: suw - 0.28, doo: s6 - 0.12, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Żółty suwak przesuwa czujnik', od: suw - 0.28 }] })
  L.push({ od: T(6, 'etykietach') - 0.05, doo: S(7) - 0.12, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Etykiety z otworem:', od: T(6, 'etykietach') - 0.05 }, { tx: ' światło na otworze', od: ustaw }] })
  L.push({ od: zaloz - 0.04, doo: zamk - 0.12, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Załóż taśmę barwiącą', od: zaloz - 0.04 }] })
  L.push({ od: zamk - 0.04, doo: pokr + 0.5, y: 88, rozm: 62, halo: TLO, grupy: [{ tx: 'Zamknij głowicę i pokrywę', od: zamk - 0.04 }] })
  dz('szum', s3 + 0.05, 0.45)
  dz('pokrywa', otw + 0.12, 0.7)
  dz('dzwignia', pod + 0.26, 0.9)
  dz('wysun', wyj + 0.2, 0.7)
  dz('szum', S(4) + 0.4, 0.5)
  dz('klik', ziel, 0.6)
  dz('wysun', przech + 0.3, 0.35)
  dz('klik', przer + 0.04, 0.7)
  dz('wysun', S(5) + 0.05, 0.35)
  dz('wysun', suw + 0.25, 0.6)
  dz('klik', suw + 0.72, 0.8)
  dz('druk', s6 - 0.2, 0.4, { dl: 0.7 })
  dz('wysun', ustaw + 0.35, 0.4)
  dz('klik', ustaw + 0.74, 0.8)
  dz('szum', S(7) + 0.1, 0.5)
  dz('wysun', zaloz + 0.35, 0.6)
  dz('dzwignia', zamk + 0.5, 0.9)
  dz('pokrywa', pokr + 0.42, 0.8)
  dz('szum', pokr + 0.75, 0.35)

  // ═════ 7b. Ekrany wylatują z drukarki: Print › Sensors › Manual Calibration ═════
  const NIEBO = druk - 0.04
  const et = [
    { od: NIEBO, e: { e: 'druk' } as StanEkranu, tr: czu - 0.04, traf: { e: 'druk', traf: 2 } as StanEkranu, r: naPlanszy(WIERSZ(2)[1] + 38) },
    { od: czu + 0.2, e: { e: 'druk', sensory: 1 } as StanEkranu, tr: recz - 0.08, traf: { e: 'druk', sensory: 1, traf: 3 } as StanEkranu, r: naPlanszy(WIERSZ(3)[1] + 38) },
    { od: recz + 0.12, e: { e: 'kal' } as StanEkranu, tr: START - 0.12, traf: { e: 'kal', traf: true } as StanEkranu, r: naPlanszy(GUZIK[1] + 42) },
  ]
  const KONIEC_EK = S(8) + 1 // ostatni ekran zostaje, aż przykryje go następne ujęcie
  U.push({
    od: NIEBO,
    poza: (d, t) => {
      blad(d)
      et.forEach((s, i) => {
        const nast = i < et.length - 1 ? et[i + 1].od : KONIEC_EK
        if (t < s.od || t > nast + 0.22) return
        const we = k(t, s.od, s.od + 0.34, OUT)
        const wy = k(t, nast - 0.1, nast + 0.22, IN)
        // po wyborze kamera przelatuje przez wybraną pozycję
        d.plansza(i, t >= s.tr ? s.traf : s.e, [0, PLAN[1] - s.r * 1.15 * wy, lerp(-46, 0, we) + 40 * wy], [0, 0.1 * (1 - we), 0], 1.15, (1 - k(wy, 0.1, 0.5)) * k(we, 0, 0.25))
      })
      const kk: Kl[] = [
        { t: NIEBO, az: 6, el: 1, d: 60, cel: PLAN, fov: 28, dy: 0.04 },
        { t: recz, az: -4, el: 1, d: 60, cel: PLAN, fov: 28, dy: 0.04 },
        { t: S(8), az: 0, el: 1, d: 56, cel: PLAN, fov: 28, dy: 0.04 },
      ]
      return { kadr: lot(t, kk, { dryf: 0.5 }), ust: jasno({ podloga: false, klucz: [-14, 30, 44], cienCel: PLAN, cienR: 34 }) }
    },
  })
  L.push({ od: druk - 0.1, doo: S(8) - 0.05, y: 30, rozm: 50, grupy: [{ tx: 'Print', od: druk - 0.1 }, { tx: '  ›  Sensors', od: czu - 0.02 }, { tx: '  ›  Manual Calibration', od: recz }] })
  dz('dotyk', wyb - 0.06, 0.8)
  dz('dotyk', czu - 0.06, 0.8)
  dz('dotyk', recz - 0.1, 0.8)
  dz('dotyk', START - 0.14, 0.8)
  for (const x of et) dz('wysun', x.od + 0.04, 0.4)

  // ═════ 8. Pauza, niebieski ekran, druk ═════
  const s8 = S(8)
  const pau = T(8, 'pauzę')
  const nieb = T(8, 'niebieski')
  const PO = pau + 0.14 // pauza zwolniona
  const RUSZ = nieb + 0.62
  const k8: Kl[] = [
    { t: s8 - 0.1, az: -30, el: 10, d: 28, cel: [-10.4, 16.4, 24.4], fov: 27 },
    { t: pau + 0.05, az: -20, el: 10, d: 15, cel: [PB[0] + 0.4, PB[1] + 0.6, PB[2]], fov: 27, so: 0.1 },
    { t: pau + 0.3, az: -18, el: 10, d: 15, cel: [PB[0] + 0.5, PB[1] + 0.7, PB[2]], fov: 27, so: 0.1 },
    { t: nieb + 0.08, az: -6, el: 8, d: 22, cel: E_MID, fov: 27 },
    { t: T(8, 'ekran') + 0.05, az: 2, el: 8, d: 24, cel: E_MID, fov: 27 },
    { t: T(8, 'oznacza') + 0.4, az: 16, el: 10, d: 80 * F, cel: og([-1, 21, 8]), fov: 27 },
    { t: S(9), az: 22, el: 9, d: 86 * F, cel: og([0, 21, 8]), fov: 27 },
  ]
  const p8 = (d: Drukarka, t: number): Kadr => {
    if (t < PO) {
      d.dioda('pause', ZOLTY, 1)
      d.pokaz({ e: 'home', stan: 'pauza' })
    } else {
      d.dioda('status', ZIELONY, 1)
      const a = PO + 0.02
      d.pokaz(t < a + 0.2 ? { e: 'zaslona', z: { e: 'home', stan: 'pauza' }, na: { e: 'home', stan: 'idle' }, p: (t - a) / 0.2 } : { e: 'home', stan: 'idle' })
    }
    d.wcisnij(0, impuls(t, pau - 0.04, 0.34))
    const p = bieg(t, RUSZ, S(9) + 0.03, 15)
    etykiety(d, { posuw: p, wystaje: 7.5 + p, ugiecie: 0.75 })
    return lot(t, k8)
  }
  U.push({ od: s8, krag: { p: [0, PLAN[1] - 0.8, 0], dl: 0.4, przed: 0.1 }, poza: (d, t) => ({ kadr: p8(d, t), ust: jasno({ klucz: LEWE, cienR: 22, cienCel: [-8, 14, 18] }) }) })
  U.push({ od: nieb + 0.02, krag: { p: E_MID, dl: 0.42 }, poza: (d, t) => ({ kadr: p8(d, t), ust: niebiesko() }) })
  L.push({ od: T(8, 'oznacza') + 0.15, doo: S(9) - 0.1, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Niebieski ekran: drukarka gotowa', od: T(8, 'oznacza') + 0.15 }] })
  dz('klik', pau + 0.02, 1)
  dz('uderzenie', nieb + 0.12, 0.85)
  dz('druk', RUSZ, 0.5, { dl: S(9) - RUSZ + 0.02 })

  // ═════ 9. Komunikat wraca: czujnik gaśnie, serwis ═════
  const s9 = S(9)
  const czj = T(9, 'czujnik')
  const usz = T(9, 'uszkodzony')
  const zgl = T(9, 'zgłoś')
  const ad = T(9, 'serwis')
  const li = T(9, 'link')
  const k9: Kl[] = [
    { t: s9, az: 22, el: 9, d: 86 * F, cel: og([0, 21, 8]), fov: 27 },
    { t: s9 + 0.5, az: 20, el: 6, d: 116 * F, cel: og([0, 21, 0]), fov: 27 },
    { t: czj, az: 16, el: 6, d: 112 * F, cel: og([0, 21, 0]), fov: 27 },
  ]
  U.push({
    od: s9,
    krag: { p: E_MID, dl: 0.4, przed: 0.06 },
    poza: (d, t) => {
      blad(d)
      const p = bieg(t, RUSZ, s9 + 0.03, 15)
      etykiety(d, { posuw: p, wystaje: 7.5 + p, ugiecie: lerp(0.75, 1, k(t, s9, s9 + 0.4)) - 0.12 * drga(t, s9 + 0.05, 5, 6) })
      if (t > s9 + 0.05) d.haslo('MEDIA OUT', og(zaPlecami(18, 34, lerp(4, 35, k(t, s9 + 0.12, s9 + 0.46, OUT)))), 14, (18 * Math.PI) / 180, '#FFFFFF')
      return { kadr: lot(t, k9), ust: czerwono() }
    },
  })
  const k9b: Kl[] = [
    { t: czj - 0.1, az: 48, el: 24, d: 32, cel: [2.4, 14.4, 8], fov: 28 },
    { t: T(9, 'może') + 0.1, az: 36, el: 28, d: 14, cel: [1.6, 14.3, 9.4], fov: 28, so: 0.12, os: CZ(DOB) },
    { t: zgl, az: 28, el: 30, d: 11.5, cel: [1.4, 14.3, 9.4], fov: 28, so: 0.12, os: CZ(DOB) },
  ]
  U.push({
    od: czj - 0.1,
    poza: (d, t) => {
      blad(d)
      d.obudowa(false)
      d.odslon(1)
      d.czujnikX(DOB)
      etykiety(d, { posuw: p0, wystaje: 3 })
      d.tasma.barwa(0.62)
      d.tasma2.barwa(0.62)
      // światło mruga i gaśnie na słowie „uszkodzony”
      const u = usz + 0.12
      const M = [0, 0.1, 0.16, 0.3, 0.36, 0.5]
      const gas = t < u ? 1 : t > u + M[5] ? 0 : M.filter((x) => t > u + x).length % 2 ? 0.12 : 0.85
      d.swiatlo(gas * k(t, czj - 0.1, czj + 0.05), d.zasloniete(DOB, p0, 'puste', SZ), true)
      return { kadr: lot(t, k9b), ust: ciemno({ cienR: 12, cienCel: [1.2, 14.2, 9.5], klucz: [10, 34, 30], kluczSila: 1.2 }) }
    },
  })
  L.push({ od: czj + 0.02, doo: zgl - 0.15, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'Czujnik może być uszkodzony', od: czj + 0.02 }] })
  // plansza końcowa: naprawiona drukarka po prawej drukuje adres serwisu, lewa połowa wolna na ekran końcowy YouTube
  const k9c: Kl[] = [
    { t: zgl - 0.1, az: 2, el: 8, d: 72 * F, cel: og([-4, 18, 6]), fov: 27 },
    { t: ad + 0.05, az: 22, el: 12, d: 140 * F, cel: [W / 2 - 28.2 * F, 19.6, 11.4], fov: 27 },
    { t: li + 0.9, az: 23, el: 12, d: 140 * F, cel: [W / 2 - 28.4 * F, 19.6, 11.2], fov: 27 },
  ]
  U.push({
    od: zgl - 0.1,
    krag: { p: CZ(DOB), dl: 0.45 },
    poza: (d, t) => {
      gotowa(d)
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      etykiety(d, { posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.62 })
      return { kadr: lot(t, k9c, { dryf: 1 - k(t, li - 0.4, li + 0.9) }), ust: jasno({ klucz: LEWE }) }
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

// moment uderzenia w plikach dźwiękowych
const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, kaseta: 0.48, pokrywa: 0.23, szum: 0.24, oderwij: 0.39, druk: 0, uderzenie: 0.25, dzwignia: 0.19, powietrze: 0.1, dotyk: 0.02 }
const NOWE = new Set(['uderzenie', 'dzwignia', 'powietrze', 'dotyk'])

/**
 * Komponent filmu dla danej wersji. Nazwa jak w Zestaw.tsx celowo: scripts/zt-seria.mjs szuka „export const Zt4…1… = utworzFilm(”,
 * więc ten film trafia do Seria.ts i do paczek podglądu jak inne filmy serii, choć nie korzysta z Zestaw.tsx.
 */
const utworzFilm = (wersja: Wersja): React.FC<Zt231Props> => ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZasoby(wersja)
  const t = frame / fps
  const { T, def } = useMemo(() => {
    const T: Tf = (scena, slowo, n = 1) => {
      const l = slowa.sceny[scena - 1].filter((x) => x.s === slowo)
      if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
      return l[n - 1].t
    }
    return { T, def: film(T, dane, wersja) }
  }, [dane, slowa, katalog])
  const dzwiek = (
    <>
      <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
      <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      {def.D.map((d, j) => (
        <Dz key={j} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat={NOWE.has(d.p) ? 'zt411-media-out/efekty/' : 'opaski-efekty/'} g={d.g} fps={fps} dl={d.dl} tempo={d.tempo} />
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
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && kolo && <Plotno plan={plan} t={t} poza={U[i - 1].poza} probki={probki} skala={skala} />}
      {plan && <Plotno plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} style={kolo ? { clipPath: `circle(${kolo.r}px at ${kolo.cx}px ${kolo.cy}px)` } : undefined} />}
      {def.L.map((l, j) => (
        <Napis key={j} l={l} t={t} />
      ))}
      {t > zgl && <PlanszaKoncowa t={t} ad={T(9, 'serwis')} li={T(9, 'link')} />}
      {dzwiek}
    </AbsoluteFill>
  )
}

export const Zt421MediaOut = utworzFilm('ZT421')
