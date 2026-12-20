import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { wysun } from './Docisk'
import { CZERW, IOQ, KOL, Napis, PR, PlanszaKoncowa, SPR, bieg, ciemno, czerwono, glosnoscMuzyki, jasno, lerp3, lot, zaPlecami, type Dane, type Dzw, type Kl, type Slowa, type Zt231Props } from './Film'
import { Podpis, type Znak } from './Kreski'
import { CZERWONY, CZUJ, DROGA, ET_X, SKOK, S_CZUJ, ZIELONY, tor, torKalki, type Drukarka, type Ikona } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Film „czerwona dioda” w Zebrze ZT111: drukarka bez ekranu mówi pięcioma diodami.
// Pomysł na ruch: pięć diod z panelu staje za drukarką jako pięć wielkich kół. Zapalone koło zalewa kadr swoim kolorem,
// a gdy dioda miga, miga cały kadr. Przy kalibracji kadr dzieli się na dwoje: z lewej czujnik, z prawej przycisk.

const ZOLTE = '#F5B400'
const ZIEL = '#15994A'
type S = 'r' | 'y' | 'g' | null
const SWIECI: Record<string, string> = { r: CZERWONY, y: '#FFC21A', g: ZIELONY }
const KADR: Record<string, string> = { r: CZERW, y: ZOLTE, g: ZIEL }
const NAZ: Ikona[] = ['status', 'pause', 'data', 'supplies', 'network']
const IX = [-10.78, -9.58, -8.4, -7.23, -5.92]
const LED = (i: number): V3 => [IX[i], 25.63, 20.55]
const PRZ = [-10.48, -8.44, -6.42] // PAUSE, FEED, CANCEL
const GUZ = (i: number): V3 => [PRZ[i], 22.6, 20.95]
const CZ: V3 = [CZUJ.x, CZUJ.y, CZUJ.z]

const panel = (d: Drukarka, st: S[]) => NAZ.forEach((n, i) => d.dioda(n, st[i] ? SWIECI[st[i]!] : '#000', st[i] ? 1 : 0))
const azK = (c: Kadr) => Math.atan2(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2])
const odl = (c: Kadr) => Math.hypot(c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2])
const miesz = (a: string, b: string, x: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(x)).getHexString()}`
/** pięć wielkich kół za drukarką, zawsze przodem do kamery; w = 0..1 pojawienie, pow = powiększenie (koło zalewa kadr) */
const rzad = (d: Drukarka, c: Kadr, st: S[], o: { w?: (i: number) => number; pow?: (i: number) => number; y?: number; r?: number } = {}) => {
  const { w = () => 1, pow = () => 1, y = 39.5, r = 6.3 } = o
  const a = azK(c)
  for (let i = 0; i < 5; i++) {
    const ww = w(i)
    if (ww <= 0.001) continue
    const p = pow(i)
    const [X, , Z] = zaPlecami((a * 180) / Math.PI, p > 1.5 ? 33 : 32, y)
    const x = (i - 2) * 17
    const zalew = clamp01((p - 1.3) / 1.2) // rosnące koło gubi ikonę i nazwę
    d.kolo(i, [X + x * Math.cos(a), y, Z - x * Math.sin(a)], r * ww * p, a, {
      kolor: st[i] ? KADR[st[i]!] : '#C0CAD0',
      ik: st[i] ? '#FFFFFF' : '#8B98A1',
      ikKr: 1 - zalew,
      nazwa: TUSZ,
      nzKr: clamp01(ww * 2 - 1) * (1 - zalew),
      rn: r,
    })
  }
}
const ZALEJ = 24 // powiększenie koła, które zasłania cały kadr
/** cień skupiony tam, gdzie patrzy kamera */
const cien = (c: Kadr): Partial<Ustawienia> => {
  const x = k(odl(c), 26, 96, (v) => v)
  return { cienR: lerp(13, 40, x), cienCel: lerp3(c.cel, [0, 12, 0], x) }
}
/** przesuwa obraz w prawo o część szerokości kadru, bez zmiany perspektywy */
const wBok = (c: Kadr, x: number): Kadr => {
  const a = azK(c)
  const s = -x * 2 * odl(c) * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (16 / 9)
  const v: V3 = [s * Math.cos(a), 0, -s * Math.sin(a)]
  return { ...c, poz: [c.poz[0] + v[0], c.poz[1], c.poz[2] + v[2]], cel: [c.cel[0] + v[0], c.cel[1], c.cel[2] + v[2]] }
}
/** części obudowy odlatują (x 0..1) albo wracają */
const odlec = (d: Drukarka, x: number) => {
  d.rozloz((c) => 4.2 * k(x, 0.04 * KOL.indexOf(c), 0.72 + 0.04 * KOL.indexOf(c), Easing.in(Easing.quad)))
  if (x >= 1) d.obudowa(false)
}

type Ujecie = { od: number; doo?: number; poza: Poza; krag?: { p: V3; dl: number; przed?: number }; sc?: (t: number) => string | null }
type ZnakD = Znak & { poza?: Poza }
type Ramka = { i: number; od: number; doo: number } // ramka wokół przycisku, wypełnia się od od do doo
type Cyfry = { od: number; doo: number; do_: number } // liczenie diod od lewej

const film = (T: Tf, dane: Dane) => {
  const S = (n: number) => dane.sceny[n - 1].od
  const U: Ujecie[] = []
  const L: Linia[] = []
  const A: ZnakD[] = []
  const C: Cyfry[] = []
  const D: Dzw[] = []
  const dz = (p: string, t: number, g: number, o: Partial<Dzw> = {}) => D.push({ p, t, g, ...o })

  // ═════ 1–3. Czerwona dioda, pięć kół, „stop”, druga dioda ═════
  const BLY = 0.46
  const zt = T(1, 'zt')
  const dru = T(1, 'drukuje')
  const czer = T(1, 'czerwono')
  const nma = T(2, 'nie')
  const roz = T(2, 'rozmawia')
  const pie = T(2, 'pięcioma')
  const dio = T(2, 'diodami')
  const stop = T(3, 'stop') - 0.04
  const SKUP = roz - 0.14 // czerwień kadru zbiega się w koło STATUS
  const SKUP2 = 10.84
  const POP = [0, 6.25, 6.375, 6.5, 6.625]
  const SKAN: [number, number][] = [[T(3, 'druga'), 1], [T(3, 'zapalona'), 3], [T(3, 'dioda'), 1], [12.28, 3]]
  const zlap = 12.28
  const s4 = S(4)
  const kA: Kl[] = [
    { t: 0, az: -34, el: 5, d: 5.4, cel: LED(0), fov: 27, prz: -9 },
    { t: BLY, az: -27, el: 5, d: 7.2, cel: [-10.2, 25.6, 20.5], fov: 27, prz: -5 },
    { t: 1.16, az: -20, el: 6, d: 105, cel: [0, 21.6, 0], fov: 27 },
    { t: 1.92, az: -15, el: 6, d: 102, cel: [0, 21.6, 0], fov: 27 },
    { t: 2.42, az: -2, el: 11, d: 44, cel: [0.6, 14.4, 20], fov: 27 },
    { t: czer - 0.06, az: 9, el: 5, d: 15, cel: [-8.9, 25.2, 20.5], fov: 27 },
    { t: 3.95, az: -4, el: 4, d: 21, cel: [-8.2, 22.6, 20.5], fov: 27 },
    { t: nma - 0.1, az: -12, el: 5, d: 34, cel: [-6.8, 19.6, 20], fov: 27 },
    { t: 5.45, az: -8, el: 5, d: 37, cel: [-6.4, 19.4, 20], fov: 27 },
    { t: 6.2, az: 4, el: 5, d: 112, cel: [0, 23.4, 0], fov: 28 },
    { t: 8.0, az: 10, el: 5, d: 107, cel: [0, 23.4, 0], fov: 28 },
    { t: 8.7, az: 6, el: 4, d: 88, cel: [-1.5, 27, 0], fov: 28 },
    { t: stop - 0.18, az: 4, el: 4, d: 83, cel: [-2, 27.8, 0], fov: 28 },
    { t: stop + 0.14, az: 1, el: 6, d: 104, cel: [0, 21, 0], fov: 28 },
    { t: SKUP2, az: -3, el: 6, d: 100, cel: [0, 21, 0], fov: 28 },
    { t: 11.26, az: -6, el: 5, d: 110, cel: [0, 23.4, 0], fov: 28 },
    { t: 12.4, az: -9, el: 5, d: 106, cel: [0, 23.4, 0], fov: 28 },
    { t: s4 + 0.08, az: 8, el: 4, d: 13.4, cel: [-8.3, 25.3, 20.5], fov: 27 },
    { t: 15.0, az: -5, el: 5, d: 12, cel: [-7.9, 25.3, 20.5], fov: 27 },
  ]
  const stA = (t: number): S[] => {
    if (t < dio) return ['r', null, null, null, null]
    if (t < 8.4) return (['r', 'y', 'g', 'r', 'g'] as S[]).map((x, i) => (!i || (t > dio + 0.1 * i && t < dio + 0.56 + 0.1 * i) ? x : null))
    const n = SKAN.filter(([a]) => t >= a).pop()
    return ['r', n?.[1] === 1 ? 'y' : null, null, n?.[1] === 3 ? 'r' : null, null]
  }
  const ZAL4 = s4 - 0.28
  /** tło: true = czerwień kadru */
  const czerwA = (t: number) => (t > czer && t < SKUP) || (t > stop + 0.2 && t < SKUP2) || t > s4 - 0.01
  const pA = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kA)
    panel(d, stA(t))
    // etykieta utknęła w połowie: silnik próbuje i nic
    const szarp = 0.22 * impuls(t, dru - 0.04, 0.13) + 0.22 * impuls(t, dru + 0.2, 0.13)
    d.etykiety({ posuw: 2.6 + szarp, wystaje: 2.4 + szarp, druk: 'druk', ugiecie: 0.9 })
    const aw = lerp(-28, -15, k(t, 1, dru, (v) => v))
    d.slowo(6, zaPlecami(aw, 32, lerp(8, 36.4, k(t, zt + 0.1, zt + 0.5, OUT))), 23.5, (aw * Math.PI) / 180, TUSZ, k(t, 1.1, 1.2) * (1 - k(t, 1.92, 2.02)))
    // ekran z większego modelu próbuje wskoczyć na panel i odpada
    if (t > 4.0 && t < 6) {
      const we = k(t, 4.06, 4.6, OUT)
      const od = Math.max(0, t - nma)
      d.plansza(0, { e: 'home', stan: 'idle' }, [lerp(34, -8.35, we) + 9 * od, 17.4 + lerp(9, 0, we) + 5 * od - 62 * od * od, lerp(52, 21.9, we) + 22 * od], [-2.6 * od, lerp(1.3, 0, we) + 1.2 * od, 2.2 * od], 0.5)
    }
    // koła
    if (t > SKUP && t < s4 + 0.1) {
      const zal = k(t, stop - 0.02, stop + 0.2, Easing.in(Easing.quad))
      const w = (i: number) => {
        const a = i ? k(t, POP[i], POP[i] + 0.3, SPR) : 1
        const b = i ? 1 - k(t, stop - 0.1, stop + 0.04, IN) : 1
        const c2 = i ? k(t, 10.98 + 0.05 * i, 11.2 + 0.05 * i, SPR) : 1
        return t < SKUP2 ? a * b : c2
      }
      const pow = (i: number) => {
        if (i === 0) return t < 8 ? lerp(ZALEJ, 1, k(t, SKUP, SKUP + 0.34, OUT)) : t < SKUP2 ? lerp(1, ZALEJ, zal) : lerp(ZALEJ, 1, k(t, SKUP2, SKUP2 + 0.34, OUT))
        const b = SKAN.reduce((s, [a, j]) => s + (j === i ? impuls(t, a, 0.28) : 0), 0)
        return (1 + 0.13 * b + 0.1 * (t < 8 ? impuls(t, dio + 0.1 * i, 0.3) : 0)) * (i === 3 ? lerp(1, ZALEJ, k(t, ZAL4, s4, Easing.in(Easing.quad))) : 1)
      }
      if (!czerwA(t)) rzad(d, c, stA(t), { w, pow })
    }
    d.slowo(7, zaPlecami((azK(c) * 180) / Math.PI, 31.4, 36.6), 24, azK(c), '#FFFFFF', k(t, stop + 0.16, stop + 0.22) * (1 - k(t, 10.7, 10.82)))
    return c
  }
  const ustA = (c: Kadr, t: number) => (czerwA(t) ? czerwono(cien(c)) : jasno(cien(c)))
  U.push({ od: 0, poza: (d, t) => ({ kadr: pA(d, t), ust: ciemno({ klucz: [-14, 30, 30], kluczSila: 0.5, niebo: 0.35, otoczenie: 0.25, cienR: 13, cienCel: [-8, 24, 18] }) }) })
  U.push({ od: BLY, krag: { p: LED(0), dl: 0.4 }, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(LEWE, PR, k(t, 1.9, 2.9)) }) } } })
  U.push({ od: czer, krag: { p: LED(0), dl: 0.42 }, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: t < czer + 0.5 ? czerwono(cien(c)) : ustA(c, t) } } })
  C.push({ od: T(4, 'czwarta') - 0.06, doo: 14.86, do_: 3 })
  A.push({ od: T(4, 'świeci'), doo: 14.8, p: LED(3), tx: 'świeci bez przerwy', dx: 220, dy: -250 })
  dz('lampka', 0.06, 0.9)
  dz('uderzenie', BLY + 0.3, 0.8)
  dz('dzwignia', dru, 0.5)
  dz('dzwignia', dru + 0.24, 0.4)
  dz('uderzenie', czer + 0.12, 0.95)
  dz('lampka', czer, 0.9)
  dz('wysun', 4.3, 0.4)
  dz('klik', 4.58, 0.7)
  dz('dzwignia', nma, 0.8)
  dz('szum', SKUP + 0.1, 0.5)
  POP.slice(1).forEach((a) => dz('lampka', a + 0.06, 0.7))
  ;[0, 1, 2, 3, 4].forEach((i) => dz('lampka', dio + 0.1 * i, 0.5))
  dz('szum', 8.3, 0.35)
  dz('uderzenie', stop + 0.1, 1)
  dz('prasa', stop + 0.1, 0.8)
  SKAN.forEach(([a]) => dz('lampka', a, 1))
  dz('szum', s4 - 0.14, 0.5)
  dz('uderzenie', s4, 0.85)

  // ═════ 4. Brak etykiet: pusty czujnik, rolka, etykiety w szczelinę do samego końca ═════
  const PUS = T(4, 'drukarka') - 0.1
  const zal = T(4, 'załóż')
  const rol = T(4, 'rolkę')
  const wsu = T(4, 'wsuń')
  const szc = T(4, 'szczelinę')
  const sam = T(4, 'samego')
  const kon = T(4, 'końca')
  const kB: Kl[] = [
    { t: PUS - 0.05, az: 38, el: 24, d: 15, cel: [-1.2, 10.4, 7.5], fov: 30, so: 0.12, os: CZ },
    { t: 15.6, az: 27, el: 21, d: 9, cel: [-1.7, 10.35, 7.5], fov: 30, so: 0.12, os: CZ },
    { t: 16.7, az: 20, el: 21, d: 8.2, cel: [-1.8, 10.35, 7.5], fov: 30, so: 0.12, os: CZ },
  ]
  U.push({
    od: PUS,
    krag: { p: LED(3), dl: 0.4 },
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      for (const g of [d.mech, d.glowica, d.kalka, d.rolka, d.wieszak, d.prowadnica]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.swiatlo(CZERWONY, k(t, PUS, PUS + 0.3), 0)
      return { kadr: lot(t, kB), ust: ciemno({ cienR: 12, cienCel: [0, 10.4, 7.5], klucz: [10, 34, 30], kluczSila: 1.5, niebo: 0.55, otoczenie: 0.3 }) }
    },
  })
  L.push({ od: T(4, 'nie') - 0.04, doo: zal - 0.3, y: 88, rozm: 62, b: 1, grupy: [{ tx: 'W czujniku nie ma etykiet', od: T(4, 'nie') }] })
  const kC: Kl[] = [
    { t: zal - 0.25, az: 64, el: 15, d: 70, cel: [4, 17, -3], fov: 27 },
    { t: rol + 0.06, az: 60, el: 14, d: 61, cel: [4, 16, -3], fov: 27 },
    { t: ety0(), az: 55, el: 18, d: 45, cel: [4, 13.8, 5], fov: 28 },
    { t: szc, az: 43, el: 25, d: 35, cel: [3.6, 11.6, 9.5], fov: 30 },
    { t: szc + 0.42, az: 51, el: 19, d: 26, cel: [2.2, 11, 8.6], fov: 30 },
    { t: sam + 0.1, az: 27, el: 20.5, d: 12.4, cel: [-1.3, 10.7, 7.6], fov: 30, so: 0.1 },
    { t: 20.7, az: 22, el: 20.5, d: 11, cel: [-1.4, 10.65, 7.6], fov: 30, so: 0.1 },
  ]
  function ety0() {
    return T(4, 'etykiety') - 0.1
  }
  const otwarta = (d: Drukarka, x: number) => {
    d.glowica.rotation.x = -0.5 * x
    d.dzwignia.rotation.x = 1.35 * x
  }
  U.push({
    od: zal - 0.16,
    krag: { p: CZ, dl: 0.4 },
    poza: (d, t) => {
      d.otworz(1)
      otwarta(d, 1)
      const xr = lerp(40, 0, k(t, zal - 0.1, rol + 0.12, Easing.bezier(0.3, 0, 0.6, 1)))
      const wy = lerp(-DROGA + 0.5, 3, k(t, rol + 0.14, ety0() + 0.22, IO))
      const we = k(t, szc - 0.16, kon - 0.02, Easing.bezier(0.45, 0, 0.15, 1))
      const b = 7.5 * (1 - we)
      d.etykiety({ posuw: 8.4 + wy, wystaje: wy, bokS: (s) => b * k(s, -DROGA + 1, -DROGA + 7), druk: 'puste', podnies: 2.1 * (1 - k(t, szc + 0.1, sam + 0.05)) })
      d.rolka.position.x += xr
      d.rolka.rotation.x += 0.5 * (xr / 40)
      const jest = k(t, sam + 0.12, sam + 0.24)
      d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, k(t, zal + 0.4, wsu), jest)
      d.prowadnica.visible = false
      const c = lot(t, kC)
      return { kadr: c, ust: jasno({ cienR: lerp(40, 12, k(t, rol, szc)), cienCel: lerp3([0, 14, 0], [2, 11.5, 10], k(t, rol, szc)), cien: 0.36 * (1 - k(t, wsu, sam)) }) }
    },
  })
  L.push({ od: zal + 0.1, doo: szc + 0.1, y: 80, rozm: 54, halo: TLO, grupy: [{ tx: 'Uwaga: głowica może być gorąca', od: zal + 0.1 }] })
  L.push({ od: T(4, 'do') - 0.04, doo: S(5) - 0.24, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'do samego końca', od: T(4, 'do') }] })
  dz('szum', PUS + 0.1, 0.5)
  dz('klik', PUS + 0.3, 0.4)
  dz('szum', zal - 0.06, 0.4)
  dz('nasun', rol + 0.1, 0.9)
  dz('wysun', ety0(), 0.6)
  dz('wysun', szc + 0.2, 0.6)
  dz('klik', sam + 0.18, 1)
  dz('lampka', sam + 0.2, 0.7)

  // ═════ 5. Czwarta dioda miga: brak taśmy barwiącej ═════
  const s5 = S(5)
  const miga5 = T(5, 'miga')
  const pce = T(5, 'przeciągnij')
  const glo = T(5, 'głowicą')
  const tuz = T(5, 'tuż')
  const sci = T(5, 'ściance')
  const nap = T(5, 'napnij')
  /** rytm diody: pół sekundy światła od każdej pełnej sekundy */
  const bl = (t: number) => {
    const f = ((t % 1) + 1) % 1
    return Math.min(k(f, 0, 0.05), 1 - k(f, 0.5, 0.56))
  }
  const kD: Kl[] = [
    { t: s5 - 0.2, az: -20, el: 6, d: 9.4, cel: [-7.6, 25.5, 20.5], fov: 27 },
    { t: miga5, az: -4, el: 4, d: 12.6, cel: [-8.1, 25.2, 20.5], fov: 27 },
    { t: 22.1, az: 6, el: 4, d: 14, cel: [-8.2, 25.1, 20.5], fov: 27 },
  ]
  U.push({
    od: s5,
    krag: { p: CZ, dl: 0.34, przed: 0.16 },
    poza: (d, t) => {
      const b = bl(t)
      panel(d, ['r', null, null, b > 0.5 ? 'r' : null, null])
      const c = lot(t, kD)
      return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, b), kluczSila: lerp(0.5, 1.9, b), niebo: lerp(0.6, 1.5, b), otoczenie: lerp(0.28, 0.5, b) }) }
    },
  })
  C.push({ od: T(5, 'czwarta') - 0.04, doo: 21.86, do_: 3 })
  A.push({ od: miga5 - 0.02, doo: 21.84, p: LED(3), tx: 'miga', dx: 200, dy: -230 })
  const SZER5 = 22.0
  const ZNIK = 23.1
  const kE: Kl[] = [
    { t: SZER5 - 0.05, az: 10, el: 5, d: 112, cel: [0, 23.4, 0], fov: 28 },
    { t: 22.7, az: 24, el: 7, d: 106, cel: [0, 22.6, 0], fov: 28 },
    { t: 23.3, az: 42, el: 11, d: 74, cel: [2, 18.8, 5], fov: 28 },
    { t: pce, az: 58, el: 12, d: 41, cel: [2.6, 18, 9], fov: 28 },
    { t: glo, az: 66, el: 5, d: 32, cel: [2.6, 14.8, 11], fov: 28 },
    { t: glo + 0.4, az: 50, el: 8, d: 32, cel: [2.2, 15.4, 15], fov: 28 },
    { t: sci, az: 18, el: 22, d: 34, cel: [1.0, 18.4, 14.5], fov: 28 },
    { t: nap + 0.1, az: 8, el: 11, d: 30, cel: [1.6, 17.6, 16], fov: 28 },
    { t: 27.4, az: 2, el: 9, d: 27, cel: [1.8, 17.4, 16.5], fov: 28 },
  ]
  const KAT = 0.36
  const TO = torKalki(3.5, 1.62, KAT)
  const czolo = (t: number) => {
    const Z: [number, number][] = [[pce - 0.14, -0.6], [pce + 0.1, 1.5], [glo - 0.06, 12.5], [glo + 0.26, TO.druk + 1.4], [tuz - 0.04, TO.L - 1.5], [tuz + 0.3, TO.L + 7]]
    if (t <= Z[0][0]) return Z[0][1]
    for (let i = 0; i < Z.length - 1; i++) if (t < Z[i + 1][0]) return lerp(Z[i][1], Z[i + 1][1], (t - Z[i][0]) / (Z[i + 1][0] - Z[i][0]))
    return Z[Z.length - 1][1]
  }
  const gladkie = (t: number) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((s, i) => s + czolo(t + i * 0.03), 0) / 9
  U.push({
    od: SZER5,
    krag: { p: LED(3), dl: 0.34, przed: 0.06 },
    poza: (d, t) => {
      const c = lot(t, kE)
      const st: S[] = ['r', null, null, bl(t) > 0.5 && t < nap ? 'r' : null, null]
      panel(d, st)
      d.otworz(k(t, 22.3, 22.95, IOQ))
      const x = k(t, 23.2, 23.95, (v) => v)
      odlec(d, x)
      // rolka etykiet odjeżdża do tyłu, zostaje sam tor taśmy barwiącej
      const tyl = k(t, 23.25, 23.9, Easing.in(Easing.quad))
      d.rolka.position.z -= 90 * tyl
      d.wieszak.position.z -= 90 * tyl
      d.rolka.visible = d.wieszak.visible = tyl < 1
      d.etykiety({ posuw: 10.6, wystaje: -0.2 + 2.4 * k(t, 23.2, 23.9), druk: 'puste', ugiecie: 0.75, od: tyl > 0 ? -9 : undefined })
      if (tyl > 0) d.rolka.position.z = -9.8 - 90 * tyl
      const otw = k(t, 22.9, 23.6, IO) * (1 - k(t, nap - 0.34, nap - 0.06, IN))
      d.glowica.rotation.x = -KAT * otw
      d.dzwignia.rotation.x = 1.35 * otw
      const cz = gladkie(t)
      const nawij = wysun(t, tuz + 0.34, nap - 0.02, 26)
      const drg = 0.26 * drga(t, nap, 8, 8)
      d.barwiaca({
        rz: 3.5,
        rn: 1.62 + 0.14 * k(t, tuz + 0.34, nap),
        kat: KAT * otw,
        do: t < pce - 0.14 ? 0.01 : Math.min(cz, TO.L + 2),
        od: -1,
        posuw: Math.max(0, cz * 0.9) + nawij,
        zm: t < pce ? 0 : 0.55 * k(t, glo, tuz) * (1 - k(t, sci, nap, IO)),
        zwis: Math.abs(drg) > 0.004 ? (_, s) => drg * Math.max(0, Math.sin(((s - TO.druk - 1) / (TO.L - TO.druk - 2)) * Math.PI)) : undefined,
      })
      // najpierw 2 cm od ścianki, na „ściance” dosuwa się do niej
      const dx = 2.2 * (1 - k(t, sci - 0.12, sci + 0.16, IO))
      d.rolkaK.position.x += dx
      d.gilza.position.x += dx
      d.blona.g.position.x = dx
      rzad(d, c, st, { w: () => 1 - k(t, ZNIK - 0.2, ZNIK, IN) })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: x < 0.9 }) }
    },
  })
  L.push({ od: ZNIK - 0.02, doo: pce - 0.02, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'brak taśmy barwiącej', od: ZNIK }] })
  L.push({ od: tuz - 0.02, doo: nap - 0.1, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: 'tuż przy ściance', od: tuz }] })
  dz('szum', s5, 0.4)
  ;[21, 22, 23].forEach((a) => dz('lampka', a + 0.03, 1))
  dz('uderzenie', SZER5 + 0.04, 0.7)
  dz('pokrywa', 22.4, 0.5)
  dz('szum', 23.5, 0.5)
  dz('marszcz', pce + 0.2, 0.5)
  dz('wysun', glo + 0.05, 0.5)
  dz('wysun', tuz, 0.4)
  dz('nasun', sci + 0.12, 0.9)
  dz('wysun', sci + 0.3, 0.4)
  dz('napiecie', nap, 1)

  // ═════ 6–7a. Żółta PAUSE: otwarta głowica; potem części, które są na miejscu ═════
  const s6 = S(6)
  const zol = T(6, 'żółta')
  const glw = T(6, 'głowica')
  const otwa = T(6, 'otwarta')
  const opu = T(6, 'opuść')
  const zab = T(6, 'zablokuje') + 0.1
  const s7 = S(7)
  const cz7 = T(7, 'czerwona')
  const ska = T(7, 'skalibruj')
  const prz = T(7, 'przytrzymaj')
  const ZLO = 34.92 // części wpadają na miejsce
  const HOLD = 38.0
  const PUSC = 40.0
  const n1 = T(8, 'pauzę')
  const n2 = T(8, 'pauza')
  const n3 = T(8, 'pauza', 2)
  const wla = T(8, 'włącza')
  const s9 = 48.0
  const zie = T(9, 'zielony')
  const moz = T(9, 'możesz')
  const wra = T(10, 'czerwona')
  const zgl = T(10, 'zgłoś')
  const DZW: V3 = [8.65, 9.6, 18.4] // dolny koniec zamkniętej dźwigni
  const kG: Kl[] = [
    { t: s6 - 0.1, az: 24, el: 5, d: 8.6, cel: [-10.3, 25.6, 20.5], fov: 27 },
    { t: zol, az: 5, el: 4, d: 12, cel: [-9.7, 25.4, 20.5], fov: 27 },
    { t: 28.85, az: -2, el: 5, d: 15, cel: [-9.2, 24.8, 20.5], fov: 27 },
    { t: glw + 0.08, az: 42, el: 9, d: 74, cel: [2.4, 17, 5], fov: 28 },
    { t: otwa, az: 56, el: 13, d: 46, cel: [3.6, 15.4, 12], fov: 28 },
    { t: opu, az: 60, el: 11, d: 39, cel: [4.2, 14.6, 13.5], fov: 28 },
    { t: zab - 0.1, az: 64, el: 8, d: 30, cel: [4.8, 13.4, 15.2], fov: 28 },
    { t: zab + 0.1, az: 63, el: 8, d: 30, cel: [4.8, 13.4, 15.2], fov: 28 },
    { t: s7 + 0.1, az: 40, el: 12, d: 168, cel: [0, 14.4, 0], fov: 28 },
    { t: 34.4, az: 24, el: 11, d: 156, cel: [0, 14.8, 0], fov: 28 },
    { t: ZLO + 0.1, az: 8, el: 5, d: 112, cel: [0, 23.4, 0], fov: 28 },
    { t: 36.3, az: -4, el: 5, d: 106, cel: [0, 23.4, 0], fov: 28 },
    { t: ska + 0.36, az: 4, el: 7, d: 19.4, cel: [-8.45, 23.9, 20.6], fov: 27 },
    { t: 40.4, az: -2, el: 5, d: 18, cel: [-8.45, 23.9, 20.6], fov: 27 },
    { t: 41.2, az: -3, el: 5, d: 21, cel: [-8.45, 24.1, 20.6], fov: 27 },
    { t: 45.4, az: 3, el: 5, d: 20, cel: [-8.45, 24.1, 20.6], fov: 27 },
    { t: n3 + 0.06, az: 4, el: 6, d: 17.4, cel: [-8.9, 23.9, 20.6], fov: 27 },
    { t: wla + 0.3, az: 16, el: 8, d: 80, cel: [0, 14.6, 6], fov: 28 },
    { t: 47.42, az: 9, el: 5, d: 110, cel: [0, 23.2, 0], fov: 28 },
    { t: s9 + 0.14, az: 6, el: 6, d: 106, cel: [0, 21.6, 0], fov: 28 },
    { t: 49.8, az: 0, el: 6, d: 102, cel: [0, 21.6, 0], fov: 28 },
    { t: wra + 0.06, az: -9, el: 5, d: 14, cel: [-9.4, 25.2, 20.5], fov: 27 },
    { t: zgl, az: 3, el: 4, d: 11, cel: [-10, 25.4, 20.5], fov: 27 },
  ]
  const stG = (t: number): S[] => {
    const b = bl(t) > 0.5
    if (t < zol) return ['r', null, null, null, null]
    if (t < zab) return ['r', 'y', null, null, null]
    if (t < PUSC) return ['r', null, null, null, null]
    if (t < PUSC + 0.24) return ['y', 'y', null, null, null]
    if (t < n1) return [null, ((t * 2) % 1 + 1) % 1 < 0.5 ? 'y' : null, null, null, null]
    if (t < 43.5) return [null, null, null, ((t - n1) * 3) % 1 < 0.55 && t > n1 + 0.08 ? 'y' : null, null]
    if (t < n2) return [null, 'y', null, null, null]
    if (t < n2 + 0.4) return [null, null, null, null, null]
    if (t < n3 + 0.1) return [null, 'y', null, null, null]
    if (t < wra) return [(t > wla - 0.1 && t < 47.5) || t > zie - 0.06 ? 'g' : 'g', null, null, null, null]
    return ['r', null, null, null, null]
  }
  const wcis = (t: number, a: number) => k(t, a - 0.06, a + 0.03, IN) * (1 - k(t, a + 0.12, a + 0.26, OUT))
  const DRUK0 = wla - 0.02
  const pG = (d: Drukarka, t: number): Kadr => {
    const bok = 0.307 * k(t, 40.44, 40.86) * (1 - k(t, 45.5, 45.82, IOQ))
    const c = wBok(lot(t, kG), bok)
    const st = stG(t)
    panel(d, st)
    // głowica: otwarta do „zablokuje”; dźwignia idzie powoli, a na końcu wskakuje
    const gl = t < s7 ? 1 - k(t, opu - 0.02, opu + 0.5, IN) : 0
    const dw = t < s7 ? 1 - (0.8 * k(t, opu + 0.36, zab - 0.1, IO) + 0.2 * k(t, zab - 0.08, zab, IN)) : 0
    d.glowica.rotation.x = -0.5 * gl - (t > otwa && t < opu ? 0.03 * drga(t, otwa, 5, 6) : 0) + 0.01 * drga(t, zab, 11, 12)
    d.dzwignia.rotation.x = 1.35 * dw + 0.03 * drga(t, zab, 11, 10)
    d.barwiaca({ kat: 0.5 * gl })
    const p1 = t > DRUK0 ? bieg(t, DRUK0, 47.46, 13) : 0
    const p2 = t > moz ? bieg(t, moz, 49.74, 12) : 0
    if (t < s7 + 2) d.etykiety({ posuw: 10.6, wystaje: -0.2, druk: 'puste' })
    else d.etykiety({ posuw: p1 + p2, wystaje: Math.min(15.2 + 0.25 * p2, -0.2 + p1), druk: 'druk', ugiecie: 0.85 })
    if (t > glw - 0.34 && t < ZLO + 0.4) {
      if (t < 32.1) odlec(d, k(t, glw - 0.3, glw + 0.42, (v) => v))
      else {
        // części wracają z daleka, wiszą rozłożone, a potem wpadają na miejsce
        d.rozloz((cz) => {
          const i = KOL.indexOf(cz)
          return lerp(4.2, 1, k(t, 32.1 + 0.03 * i, 32.95 + 0.03 * i, OUT)) * (1 - k(t, ZLO - 0.5 + 0.02 * i, ZLO - 0.12 + 0.02 * i, Easing.bezier(0.5, 0, 0.9, 0.6)))
        })
      }
    }
    // przyciski
    const trzym = k(t, HOLD - 0.06, HOLD + 0.04, IN) * (1 - k(t, PUSC + 0.02, PUSC + 0.16, OUT))
    d.wcisnij(0, Math.max(trzym, wcis(t, n1), wcis(t, n2), wcis(t, n3)))
    d.wcisnij(2, trzym)
    // koła: w 7. scenie świeci samo czerwone, w 9. zielone zalewa kadr
    if (t > ZLO - 0.02 && t < ska + 0.3) rzad(d, c, st, { w: (i) => k(t, ZLO + 0.03 * i, ZLO + 0.26 + 0.03 * i, SPR) * (1 - k(t, ska - 0.02, ska + 0.16, IN)), pow: (i) => (i ? 1 : 1 + 0.2 * [35.5, 36.0, 36.5].reduce((s, a) => s + impuls(t, a - 0.03, 0.34), 0)) })
    if (t > 47.1 && t < s9 + 0.06) rzad(d, c, st, { w: (i) => k(t, 47.12 + 0.03 * i, 47.36 + 0.03 * i, SPR) * (i ? 1 - k(t, s9 - 0.18, s9 - 0.04, IN) : 1), pow: (i) => (i ? 1 : (1 + 0.16 * impuls(t, zie - 0.16, 0.2)) * lerp(1, ZALEJ, k(t, s9 - 0.14, s9 + 0.06, Easing.in(Easing.quad)))) })
    d.slowo(8, zaPlecami((azK(c) * 180) / Math.PI, 31.4, 35.6), 21, azK(c), '#FFFFFF', k(t, s9 + 0.14, s9 + 0.22) * (1 - k(t, 49.72, 49.82)))
    return c
  }
  const ustG = (c: Kadr, t: number): Ustawienia => {
    if (t < zol + 0.6 && t < zol) return czerwono(cien(c))
    if (t < zab + 0.02) return czerwono({ ...cien(c), tlo: ZOLTE, cien: 0.36, kluczSila: 1.8, podloga: t < glw + 0.3 })
    if (t > s9 + 0.05) return czerwono({ ...cien(c), tlo: ZIEL, cien: 0.42 })
    return jasno({ ...cien(c), podloga: !(t > 31 && t < 32.4), tlo: miesz(TLO, ZOLTE, t > PUSC - 0.04 && t < PUSC + 0.4 ? 1 - k(t, PUSC + 0.06, PUSC + 0.36) : 0) })
  }
  const pozaG = (u?: (c: Kadr, t: number) => Ustawienia): Poza => (d, t) => {
    const c = pG(d, t)
    return { kadr: c, ust: (u ?? ustG)(c, t) }
  }
  U.push({ od: s6, krag: { p: [2, 17, 17], dl: 0.3, przed: 0.08 }, poza: pozaG((c) => czerwono(cien(c))) })
  U.push({ od: zol, krag: { p: LED(1), dl: 0.42 }, poza: pozaG((c, t) => ustG(c, Math.min(zab, Math.max(zol + 0.01, t)))) })
  const G7 = pozaG((c, t) => ustG(c, Math.max(zab + 0.03, t)))
  U.push({ od: zab, krag: { p: DZW, dl: 0.4 }, poza: G7 })
  A.push({ od: T(6, 'pauza') - 0.04, doo: glw - 0.42, p: LED(1), tx: 'PAUSE', dx: 210, dy: -240 })
  A.push({ od: otwa - 0.3, doo: opu - 0.06, p: [1.2, 17.9, 16.4], tx: 'głowica otwarta', dx: -300, dy: -190 })
  A.push({ od: T(7, 'etykiety') - 0.04, doo: ZLO - 0.62, p: [6.6, 23.2, -9.8], tx: 'etykiety', dx: 330, dy: -150 })
  A.push({ od: T(7, 'taśma') - 0.04, doo: ZLO - 0.62, p: [6.9, 24.2, 4.4], tx: 'taśma barwiąca', dx: -300, dy: -170 })
  L.push({ od: T(7, 'przez') - 0.04, doo: 40.4, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: '2 sekundy', od: T(7, 'dwie') }] })
  dz('uderzenie', s6 + 0.04, 0.7)
  dz('lampka', zol, 1)
  dz('uderzenie', zol + 0.12, 0.8)
  dz('szum', glw, 0.5)
  dz('dzwignia', otwa, 0.6)
  dz('wysun', opu + 0.3, 0.4)
  dz('dzwignia', zab, 1)
  dz('prasa', zab, 0.9)
  dz('szum', 32.5, 0.5)
  dz('klik', T(7, 'etykiety'), 0.6)
  dz('klik', T(7, 'taśma'), 0.6)
  dz('uderzenie', ZLO, 0.95)
  ;[35.5, 36.0, 36.5].forEach((a) => dz('lampka', a, 0.9))
  dz('szum', ska + 0.1, 0.45)
  dz('guziki', HOLD, 1)
  dz('lampka', PUSC + 0.02, 1)
  dz('klik', PUSC + 0.06, 0.8)

  // ═════ 8. Kalibracja: z lewej czujnik, z prawej przycisk PAUSE ═════
  const wsP = T(8, 'wsuń')
  const pod = T(8, 'podkład')
  const wsE = T(8, 'wsuń', 2)
  const P0 = S_CZUJ - 3.6 + 2 * SKOK
  const BLI = { az: 35, el: 23, d: 15, cel: [-0.95, 10.6, 7.7] as V3, fov: 30 }
  const DAL = { az: 57, el: 12, d: 40, cel: [3.8, 13.4, 9.5] as V3, fov: 30 }
  const kH: Kl[] = [
    { t: 40.3, az: 50, el: 25, d: 23, cel: [0.2, 11, 8], fov: 30 },
    { t: pod, ...BLI },
    { t: 41.84, ...BLI, d: 14.6 },
    { t: 42.22, ...DAL },
    { t: 43.2, ...DAL, az: 59, d: 38 },
    { t: 43.62, ...BLI, az: 37 },
    { t: 44.2, ...BLI, d: 14.6 },
    { t: 44.58, ...DAL },
    { t: 46, ...DAL, az: 60, d: 37 },
  ]
  const X = (t: number) => lerp(0, 1180, k(t, 40.44, 40.86)) * (1 - k(t, 45.5, 45.82, IOQ))
  const pH: Poza = (d, t) => {
    d.otworz(1)
    const o = Math.max(1 - k(t, 42.06, 42.42, IN), k(t, 43.16, 43.5, OUT) * (1 - k(t, 44.36, 44.72, IN)))
    otwarta(d, o)
    d.prowadnica.visible = false
    const b = 8 * (1 - k(t, wsP - 0.02, pod + 0.02, Easing.bezier(0.45, 0, 0.15, 1)))
    const x = k(t, wsE - 0.02, wsE + 0.42, Easing.bezier(0.45, 0, 0.15, 1))
    const P = P0 + 8 * x
    const gr = P - 2 * SKOK // tu kończą się etykiety, dalej sam podkład
    const bokS = (s: number) => b * k(s, -DROGA + 1, -DROGA + 7)
    const unies = 2.1 * (1 - k(t, 41.1, pod, IO))
    d.etykiety({ posuw: P, wystaje: gr, bokS, druk: 'puste', podnies: unies })
    d.tasmy[0].g.visible = true
    d.tasmy[0].ustaw(gr, 3, (s) => { const [z, y] = tor(s, 1); return [z, y + unies * k(s, -12, -6)] }, (s) => ET_X + bokS(s), P, 'spod')
    const jest = k(t, wsE + 0.14, wsE + 0.24)
    d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, 1, jest)
    return { kadr: wBok(lot(t, kH), -0.193), ust: jasno({ cienR: 12, cienCel: [2, 11.5, 10], cien: 0 }) }
  }
  U.push({ od: 40.44, doo: 45.82, poza: pH, sc: (t) => (X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : null) })
  const R: Ramka[] = [0, 2].map((i) => ({ i, od: HOLD, doo: PUSC }))
  ;[n1, n2, n3].forEach((a) => R.push({ i: 0, od: a - 0.02, doo: a + 0.3 }))
  L.push({ od: T(8, 'sam') - 0.04, doo: 43.3, x: 590, y: 70, rozm: 62, halo: TLO, grupy: [{ tx: '1. sam podkład', od: T(8, 'sam') }] })
  L.push({ od: T(8, 'etykietę') - 0.06, doo: 45.36, x: 590, y: 70, rozm: 62, halo: TLO, grupy: [{ tx: '2. etykieta', od: T(8, 'etykietę') }] })
  L.push({ od: wla, doo: 47.08, y: 70, rozm: 62, halo: TLO, grupy: [{ tx: '3. drukowanie włączone', od: wla }] })
  L.push({ od: 40.9, doo: 42.1, x: 590, y: 968, rozm: 38, halo: TLO, grupy: [{ tx: 'Głowica otwarta, taśma barwiąca odsunięta na bok', od: 40.9 }] })
  dz('wysun', 40.6, 0.5)
  dz('wysun', wsP + 0.3, 0.6)
  dz('klik', pod, 0.8)
  dz('dzwignia', 42.42, 0.8)
  dz('dotyk', n1, 1)
  dz('klik', n1 + 0.02, 0.7)
  dz('dzwignia', 43.2, 0.5)
  dz('wysun', wsE + 0.1, 0.6)
  dz('klik', wsE + 0.36, 0.8)
  dz('dzwignia', 44.72, 0.8)
  dz('dotyk', n2, 1)
  dz('klik', n2 + 0.02, 0.7)
  dz('szum', 45.6, 0.4)
  dz('dotyk', n3, 1)
  dz('klik', n3 + 0.02, 1)
  dz('lampka', n3 + 0.12, 0.8)
  dz('druk', DRUK0, 0.5, { dl: 1.1 })

  // ═════ 9–10. Zielony STATUS; czerwona wraca: serwis ═════
  U.push({ od: wra, krag: { p: LED(0), dl: 0.4 }, poza: pozaG((c) => czerwono(cien(c))) })
  const ad = T(10, 'serwis')
  const kZ: Kl[] = [
    { t: zgl - 0.14, az: -2, el: 6, d: 66, cel: [-4, 13, 6], fov: 27 },
    { t: ad + 0.05, az: -19, el: 8, d: 126, cel: [-21.6, 17.6, -7.4], fov: 27 },
    { t: T(10, 'link') + 0.9, az: -21, el: 8, d: 126, cel: [-21.8, 17.6, -8.2], fov: 27 },
  ]
  U.push({
    od: zgl - 0.12,
    krag: { p: LED(0), dl: 0.44 },
    poza: (d, t) => {
      panel(d, ['g', null, null, null, null])
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: 'adres', ugiecie: 0.62 })
      return { kadr: lot(t, kZ, { dryf: 1 - k(t, 55, 56.4) }), ust: jasno({ klucz: LEWE }) }
    },
  })
  dz('lampka', zie, 1)
  dz('uderzenie', s9, 1)
  dz('napiecie', s9, 0.4)
  dz('druk', moz, 0.5, { dl: 0.85 })
  dz('lampka', wra, 1)
  dz('uderzenie', wra + 0.14, 0.9)
  dz('szum', zgl, 0.4)
  dz('druk', ad - 0.1, 0.4, { dl: 1.05 })

  return { U, L, D, A, C, R, zgl, ad, li: T(10, 'link'), X, G7 }
}

// moment uderzenia w plikach dźwiękowych i katalog, z którego pochodzą
const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, pokrywa: 0.23, szum: 0.24, druk: 0, uderzenie: 0.25, dzwignia: 0.19, dotyk: 0.02, prasa: 0.06, marszcz: 0.2, napiecie: 0.19, nasun: 0.4, lampka: 0.03, guziki: 0.04 }
const ZRODLO: Record<string, string> = {
  uderzenie: 'zt231-media-out/efekty/',
  dotyk: 'zt231-media-out/efekty/',
  dzwignia: 'zt231-media-out/efekty/',
  prasa: 'zt231-docisk/efekty/',
  marszcz: 'zt231-kreski/efekty/',
  napiecie: 'zt231-kreski/efekty/',
  nasun: 'zt231-kreski/efekty/',
  lampka: 'zt111-dioda/efekty/',
  guziki: 'zt111-dioda/efekty/',
}

/** cyfry pod kolejnymi diodami: 1, 2, 3 i na końcu duża 4 */
const Licz: React.FC<{ z: Cyfry; t: number; kadr: Kadr }> = ({ z, t, kadr }) => (
  <>
    {Array.from({ length: z.do_ + 1 }, (_, i) => {
      const a = z.od + i * 0.09
      const ost = i === z.do_
      const [x, y] = naEkran(kadr, [IX[i], 24.9, 20.55])
      const we = k(t, a, a + 0.22, SPR)
      return (
        <div key={i} style={{ position: 'absolute', left: x, top: y, transformOrigin: '50% 0', transform: `translate(-50%,0) scale(${we})`, opacity: clamp01(we * 3) * (1 - k(t, z.doo - 0.14, z.doo)) * (ost ? 1 : 0.72), fontSize: ost ? 128 : 76, fontWeight: 750, lineHeight: 1, color: '#FFFFFF' }}>
          {i + 1}
        </div>
      )
    })}
  </>
)

/** ramka wokół przycisku: ile z czasu przytrzymania już minęło */
const Obrys: React.FC<{ z: Ramka; t: number; kadr: Kadr }> = ({ z: { i, od, doo }, t, kadr }) => {
  const [cx, cy] = naEkran(kadr, [PRZ[i], 22.6, 20.95])
  const [x2] = naEkran(kadr, [PRZ[i] + 1.02, 22.6, 20.95])
  const [, y2] = naEkran(kadr, [PRZ[i], 22.6 + 0.78, 20.95])
  const sk = lerp(1.22, 1, k(t, od - 0.1, od + 0.16, OUT)) * (1 + 0.1 * k(t, doo, doo + 0.26, OUT))
  const a = Math.abs(x2 - cx) * sk
  const b = Math.abs(y2 - cy) * sk
  const r = b * 0.42
  const u = clamp01((t - od) / (doo - od))
  const dr = `M${cx} ${cy - b}H${cx + a - r}A${r} ${r} 0 0 1 ${cx + a} ${cy - b + r}V${cy + b - r}A${r} ${r} 0 0 1 ${cx + a - r} ${cy + b}H${cx - a + r}A${r} ${r} 0 0 1 ${cx - a} ${cy + b - r}V${cy - b + r}A${r} ${r} 0 0 1 ${cx - a + r} ${cy - b}Z`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od - 0.1, od + 0.02) * (1 - k(t, doo + 0.08, doo + 0.28)) }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={12} />
      <path d={dr} pathLength={1} fill="none" stroke={ZOLTE} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
    </svg>
  )
}

export const Zt111Dioda: React.FC<Zt231Props> = ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZasoby('ZT111')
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
  const start = (u: Ujecie) => u.od - (u.krag?.przed ?? 0)
  const zywe = U.map((u, nr) => ({ u, nr })).filter(({ u }) => t >= start(u) && t < (u.doo ?? Infinity))
  const warstwy: { u: Ujecie; sc: string | null; nr: number }[] = []
  for (let j = zywe.length - 1; j >= 0; j--) {
    const { u, nr } = zywe[j]
    if (u.sc) {
      const sc = u.sc(t)
      if (sc) warstwy.unshift({ u, sc: `path('${sc}')`, nr })
      continue
    }
    const x = u.krag ? clamp01((t - start(u)) / u.krag.dl) : 1
    if (x < 1 && j > 0 && plan) {
      plan.d.zeruj()
      const pod = zywe.slice(0, j).reverse().find((z) => !z.u.sc)!
      const [cx, cy] = naEkran(pod.u.poza(plan.d, t).kadr, u.krag!.p, w, h)
      const R = Math.max(...[0, w].flatMap((a) => [0, h].map((b) => Math.hypot(a - cx, b - cy))))
      warstwy.unshift({ u, sc: `circle(${(R * 1.02 * Easing.inOut(Easing.poly(2.4))(x) + 2).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`, nr })
      continue
    }
    warstwy.unshift({ u, sc: null, nr })
    break
  }
  const kadrZ = (p?: Poza): Kadr | null => {
    const q = p ?? [...warstwy].reverse().find((z) => !z.u.sc)?.u.poza
    if (!plan || !q) return null
    plan.d.zeruj()
    return q(plan.d, t).kadr
  }
  const podpisy = def.A.filter((z) => t >= z.od && t <= z.doo + 0.16)
  const licz = def.C.filter((z) => t >= z.od && t <= z.doo)
  const ramki = def.R.filter((r) => t > r.od - 0.12 && t < r.doo + 0.3)
  const gl = podpisy.some((z) => !z.poza) || licz.length ? kadrZ() : null
  const g7 = podpisy.some((z) => z.poza) || ramki.length ? kadrZ(def.G7) : null
  const xp = def.X(t)
  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && warstwy.map(({ u, sc, nr }) => <Plotno key={nr} plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} w={w} h={h} style={sc ? { clipPath: sc } : undefined} />)}
      {xp > 1 && <div style={{ position: 'absolute', left: xp - 5, top: 0, width: 10, height: h, background: '#FFFFFF' }} />}
      {g7 && ramki.map((r) => <Obrys key={`${r.i}${r.od}`} z={r} t={t} kadr={g7} />)}
      {gl && licz.map((z) => <Licz key={z.od} z={z} t={t} kadr={gl} />)}
      {podpisy.map((z) => {
        const c = z.poza ? g7 : gl
        return c && <Podpis key={`${z.tx}${z.od}`} z={z} t={t} kadr={c} />
      })}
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
