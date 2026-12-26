import React from 'react'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gniazdoPC, srUSB, stanowisko, strumien, swiatloSz, zasWLewo, type Imp } from './kable'
import { Blysk, Kursor, Obwod } from './kableNakladki'
import { DRUK, OPCJE, naOknie, rogi, srodek, type Ekran, type Warstwa } from './okna'
import { SWIECI, ZIEL, ZOLTE, haslo, kl, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Etykieta wysłana, a nic się nie drukuje (ZD620d, ZD620t, ZD621d, ZD621t).
// Motyw: dane idą z komputera kablem USB jako zielone krople, a trzecia dioda (dane) mówi, na którym etapie giną: ciemna = nie doszły,
// miga = doszły, ale drukarka ich nie rozumie, świeci = wydruk urwał się w połowie. Na końcu krople, dioda i etykieta idą razem.
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna (ustawienia sterownika ZDesigner, instalator sterownika z listą portów).

const NIEB = '#1E9BFF'
const CZW = '#FF3B2E'
const ZLN = '#2BC255'
const BIEL = '#FFFFFF'
/** pola okna sterownika w pikselach okna (szerokość 2400) */
type Pole = [number, number, number, number]
const TEST: Pole = [66, 1246, 470, 1331] // przycisk „Print test page”
const TYT: Pole = [8, 4, 985, 66] // nazwa sterownika na pasku okna
const MODEL: Pole = [244, 10, 470, 62]
const ZPL: Pole = [474, 10, 540, 62]

const KABLE = new WeakMap<DrukarkaFilm, Przewod>()
const kabel = (d: DrukarkaFilm): Przewod => {
  let m = KABLE.get(d)
  if (!m) KABLE.set(d, (m = new Przewod(d, 'usb', '#2B3138')))
  return m
}

const nicNieDrukuje = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  /** przyciski trochę wyżej w kadrze ZD620, żeby podpisy zmieściły się obok nich */
  const GUZ: V3 = H.z620 ? [K.guziki.cel[0], K.guziki.cel[1] - 0.25, K.guziki.cel[2] + 1] : K.guziki.cel
  const USB = H.ZL.usb
  const z0 = USB[2]
  const ZAS = zasWLewo(H)
  const PC0 = gniazdoPC(0)
  const srW = (w: number): V3[] => srUSB(H, w)
  const tlo = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.zasilanie(1, ZAS)
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  /** kabel USB z kroplami danych od komputera do drukarki; zwraca jego długość */
  const usb = (d: DrukarkaFilm, w: number, I: (L: number) => Imp[], sk = 1.4) => {
    const p = kabel(d)
    const L = p.ustaw({ druk: w, kon: PC0, sr: srW(w) })
    p.sygnal(I(L), sk)
    return L
  }
  const szer = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: 9, el: 13, d: 119, cel: [32.4, 18.4, -3], fov: 26, ...o })
  const naWtyk = (t: number, o: { az?: number; el?: number; d?: number; dx?: number; dy?: number; dz?: number } = {}): Kl => ({ t, az: o.az ?? 158, el: o.el ?? 17, d: o.d ?? 26, cel: [USB[0] + (o.dx ?? 0.6), USB[1] + (o.dy ?? 0.7), z0 - 1.4 + (o.dz ?? 0)], fov: 26 })
  const nadMon = (d: number) => 38.9 - 0.1667 * d
  const MZ = MON_POZ[2]
  const napisM = (tx: string, od: number, doo: number) => B.napis(tx, od, doo, { y: 44 })
  const naMon = (t: number, d: number, x = MON_POZ[0], o: Partial<Kl> = {}): Kl => ({ t, az: 0, el: 2.5, d, cel: [x, nadMon(d), MZ], fov: 26, ...o })
  const KOD = H.z620 ? 'zd620' : 'zd621'
  const okno = (img: string, o: { x: number; y: number; w: number }, q: Partial<Warstwa> = {}): Warstwa => ({ img, x: o.x, y: o.y, w: o.w, ...q })
  const STER: Ekran = { warstwy: [okno(`druk-${KOD}`, DRUK), ...(H.t ? [] : [okno('druk-termiczny', DRUK)])] }
  const PTEST = srodek(DRUK, TEST)
  /** klatka z diodami: pięć ikon w poziomie, trzecia pośrodku */
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.4 : 0.3)]
  /** kadr na wylot z miejscem na napis nad znakiem Zebry */
  const WYLK: V3 = [K.wylot.cel[0], K.wylot.cel[1] + 0.9, K.wylot.cel[2]]
  const wyjazd = (t: number): Kl => ({ t, az: 24, el: 26, d: 68, cel: [16, 7, -3], fov: 26 })

  // ═════ 1. Nazwa modelu od pierwszej klatki; etykieta wysłana z komputera, krople dochodzą do drukarki, wylot pusty: BRAK WYDRUKU ═════
  const s2 = S(2)
  const KLK1 = T(1, 'etykietę') + 0.36
  const DOJ = KLK1 + 0.62
  const ZAL = T(1, 'nic') - 0.04
  const k1: Kl[] = [
    { t: 0, az: -7, el: 9, d: 84 * H.F, cel: [-4.6, H.YG * 0.8, 0], fov: 26 },
    { t: 0.14, az: -7, el: 9, d: 83.6 * H.F, cel: [-4.6, H.YG * 0.8, 0], fov: 26 },
    { t: KLK1 - 0.2, az: 4, el: 11, d: 146, cel: [20.6, 19.6, -3], fov: 26 },
    { t: KLK1 + 0.2, az: 4, el: 11, d: 144, cel: [20.2, 19.6, -3], fov: 26 },
    { t: DOJ + 0.36, az: -9, el: 10, d: 80 * H.F, cel: [-4.4, H.YG * 0.8, 0], fov: 26 },
    { t: ZAL + 0.5, az: -12, el: 11, d: 74 * H.F, cel: [-4, H.YG * 0.8, 0], fov: 26 },
  ]
  const sl1 = haslo({ tx: H.w, ref: wBok(lot(0, k1, { dryf: 0 }), 0.06), szer: 0.6, maxH: 15 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1, { ped: true })
      stan(d, H, 'gotowa', t)
      tlo(d)
      stanowisko(d, STER)
      sl1(d, c, 1, TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
      usb(d, 0, (L) => strumien(t, L, { od: KLK1 + 0.04, doo: ZAL - 0.3, dt: 0.3, v: 110, kol: ZLN, ogon: 9 }), 2.2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: 0.3, doo: KLK1 + 0.24, el: (t, c) => <Kursor t={t} od={0.3} doo={KLK1 + 0.24} kadr={c} p={lerp3([PTEST[0] + 9, PTEST[1] + 5, PTEST[2]], [PTEST[0] + 1.4, PTEST[1] - 0.1, PTEST[2]], k(t, 0.36, KLK1 - 0.08, IO))} klik={[KLK1]} /> })
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 9, dm: 1.52, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1w = haslo({ tx: 'BRAK WYDRUKU', ref: lot(s2 - 0.5, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      stan(d, H, 'gotowa', t)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1w(d, c, oknoSlowa(t, ZAL + 0.2, s2 + 0.1), BIEL, { dy: -0.9 * (1 - k(t, ZAL + 0.2, ZAL + 0.46, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', 0.1, 0.8)
  B.dz('szum', 0.24, 0.45)
  B.dz('klik', KLK1, 0.9)
  B.dz('szum', KLK1 + 0.3, 0.45)
  B.dz('lampka', DOJ, 0.6)
  B.dz('szum', ZAL, 0.4)
  B.dz('uderzenie', ZAL + 0.24, 1)

  // ═════ 2. Test samej drukarki: wysuw i anulowanie razem przez dwie sekundy, wychodzi etykieta z ustawieniami ═════
  const fee = T(2, 'wysuwu') - 0.05
  const anu = T(2, 'anulowania') - 0.05
  const PUSC = T(2, 'wyszła') - 0.05
  const DR2 = PUSC + 0.1
  const spr = T(2, 'drukarka')
  const s3 = S(3)
  const k2: Kl[] = [
    { t: s2 - 0.05, az: -24, el: 22, d: 78 * H.F, cel: [0, H.YG * 0.6, 0], fov: 26 },
    { t: T(2, 'drukarkę') + 0.3, az: -14, el: 26, d: 70 * H.F, cel: [0, H.YG * 0.66, 0], fov: 26 },
    kl(T(2, 'przyciski') + 0.3, K.guziki, { dm: 1.42, cel: GUZ }),
    kl(PUSC + 0.2, K.guziki, { dm: 1.24, cel: GUZ }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      stan(d, H, 'gotowa', t)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.wcisnij('feed', trzymaj(t, fee, PUSC))
      d.wcisnij('anuluj', trzymaj(t, anu, PUSC))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k2w: Kl[] = [
    kl(PUSC, K.wylot, { az: -22, el: 30, dm: 0.94, cel: WYLK }),
    kl(spr - 0.2, K.wylot, { az: -17, el: 34, dm: 0.9, cel: WYLK }),
    kl(spr + 0.42, K.calosc, { az: -20, el: 24, dm: 1.2, cel: [0, H.YG * 0.45, 2] }),
    kl(s3 + 0.3, K.calosc, { az: -14, el: 23, dm: 1.16, cel: [0, H.YG * 0.45, 2] }),
  ]
  B.ujecie({
    od: PUSC + 0.06,
    krag: { p: H.GUZ.anuluj, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k2w)
      stan(d, H, 'gotowa', t)
      const p = bieg(t, DR2, spr + 0.1, 5.4)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'raport' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('najpierw sama drukarka', T(2, 'sprawdź') - 0.05, T(2, 'przytrzymaj') - 0.06)
  B.R.push({ i: 'feed', od: fee, doo: PUSC - 0.2 })
  B.R.push({ i: 'anuluj', od: anu, doo: PUSC - 0.2 })
  B.podpis('wysuw', H.GUZ.feed, fee + 0.06, PUSC - 0.04, H.z620 ? -440 : 330, H.z620 ? 140 : -20)
  B.podpis('anulowanie', H.GUZ.anuluj, anu + 0.06, PUSC - 0.04, 330, H.z620 ? 40 : 20)
  B.napis('przytrzymaj 2 sekundy', T(2, 'przez') - 0.04, PUSC - 0.04, { x: 1500 })
  B.napis('etykieta z ustawieniami', T(2, 'etykieta') + 0.1, spr - 0.1)
  B.napis('drukarka sprawna', spr + 0.24, s3 - 0.08)
  B.dz('szum', s2, 0.4)
  B.dz('klik', fee + 0.02, 0.9)
  B.dz('klik', anu + 0.02, 0.9)
  B.dz('klik', PUSC, 0.5)
  B.dz('druk', DR2, 0.5, { dl: spr + 0.1 - DR2 })
  B.dz('szum', spr + 0.1, 0.35)
  B.dz('lampka', spr + 0.28, 0.6)

  // ═════ 3. Etykieta z komputera, trzecia dioda nie miga: krople gasną przy luźnej wtyczce ═════
  const KLK3 = T(3, 'etykietę') + 0.14
  const trz = T(3, 'trzecią') - 0.24
  const nmi = T(3, 'nie')
  const DNE = T(3, 'dane') - 0.12
  const s4 = S(4)
  const LUZ = 1.5
  const KL = T(4, 'kabel') + 0.16 // wtyczka wciśnięta do końca
  const krople3 = (t: number, L: number): Imp[] => {
    // przy luźnej wtyczce krople czerwienieją i gasną tuż przed gniazdem
    const I: Imp[] = []
    for (let i = 0; i < 24; i++) {
      const a = KLK3 + 0.06 + i * 0.5
      if (a > KL - 0.9) break
      const x = L - 100 * (t - a)
      if (t < a || x < -16) continue
      const q = Math.max(x, 0)
      I.push({ s: q, kol: q < 6 ? CZW : ZLN, wstecz: true, ogon: 9, moc: x > 0 ? 1 : 1 + x / 16 })
    }
    return I
  }
  const k3: Kl[] = [
    naMon(s3 - 0.05, 66, MON_POZ[0] - 4, { az: 3 }),
    naMon(KLK3 - 0.05, 58, MON_POZ[0] - 6, { az: 4 }),
    naMon(KLK3 + 0.12, 58.5, MON_POZ[0] - 6.4, { az: 5 }),
    wyjazd(KLK3 + 0.62),
    { t: trz + 0.3, az: 18, el: 32, d: 58, cel: [7, 9, -3], fov: 26 },
  ]
  const p3 = (K3: Kl[]) => (d: DrukarkaFilm, t: number) => {
    const c = lot(t, K3)
    stan(d, H, 'gotowa', t)
    tlo(d)
    stanowisko(d, STER)
    usb(d, LUZ, (L) => krople3(t, L), 1.5)
    return { kadr: c, ust: swiatloSz(c) }
  }
  B.ujecie({ od: s3, krag: { p: H.WYL, dl: 0.36 }, poza: p3(k3) })
  const k3d: Kl[] = [
    kl(trz, K.diody, { dm: 1.5, cel: DIO }),
    kl(trz + 0.7, K.diody, { dm: 1.2, cel: DIO }),
    kl(DNE + 0.3, K.diody, { dm: 0.96, cel: DIO }),
  ]
  B.ujecie({ od: trz, krag: { p: H.LEDY.data, dl: 0.34 }, poza: p3(k3d) })
  napisM('wyślij etykietę', T(3, 'wyślij') - 0.05, KLK3 + 0.1)
  B.N.push({ od: s3 + 0.1, doo: KLK3 + 0.3, el: (t, c) => <Kursor t={t} od={s3 + 0.1} doo={KLK3 + 0.3} kadr={c} p={lerp3([PTEST[0] + 8, PTEST[1] + 5, PTEST[2]], [PTEST[0] + 1.6, PTEST[1] - 0.1, PTEST[2]], k(t, s3 + 0.2, KLK3 - 0.12, IO))} klik={[KLK3]} /> })
  B.N.push({ od: T(3, 'wyślij'), doo: KLK3 + 0.1, el: (t, c) => <Obwod t={t} od={T(3, 'wyślij')} doo={KLK3 + 0.1} kadr={c} P={rogi(DRUK, TEST)} kol={ZOLTE} ods={7} /> })
  B.podpis('trzecia dioda: dane', H.LEDY.data, trz + 0.4, DNE - 0.04, 150, -250)
  B.napis('dioda nie miga', nmi - 0.02, DNE - 0.06)
  const k4k: Kl[] = [
    kl(DNE - 0.05, K.tyl, { az: 152, el: 19, dm: 0.86, cel: [4.5, H.YG * 0.36, -4] }),
    naWtyk(DNE + 0.62, { az: 158, d: 30, dy: 1.3 }),
    naWtyk(s4 + 0.3, { az: 162, d: 26 }),
    naWtyk(KL + 0.1, { az: 164, d: 25, dx: 0.9 }),
    naWtyk(KL + 0.9, { az: 168, d: 27, dx: 1.2 }),
  ]
  const STR = KL + 0.04
  B.ujecie({
    od: DNE,
    krag: { p: H.LEDY.data, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4k)
      stan(d, H, 'gotowa', t)
      tlo(d)
      stanowisko(d, STER)
      const kiw = 0.6 * impuls(t, T(4, 'sprawdź') + 0.02, 0.3)
      const w = t < KL ? LUZ + kiw - (LUZ + kiw) * k(t, KL - 0.16, KL, IN) : 0.05 * Math.abs(drga(t, KL, 9, 14))
      usb(d, w, (L) => (t < STR ? krople3(t, L) : strumien(t, L * 0.7, { od: STR, dt: 0.3, v: 80, kol: ZLN, ogon: 9 })), 0.8)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  for (let i = 0; i < 24; i++) {
    const a = KLK3 + 0.06 + i * 0.5 + 0.44 // kropla dolatuje do gniazda
    if (a < DNE + 0.2 || a > KL - 0.35) continue
    B.N.push({ od: a, doo: a + 0.42, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[USB[0], USB[1] + 0.3, z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.35)
  }
  B.napis('dane nie docierają', T(3, 'dane') + 0.06, s4 + 0.12)
  B.napis('wciśnij kabel do końca', T(4, 'sprawdź') - 0.05, T(4, 'sterowniku') - 0.2)
  B.dz('szum', s3, 0.35)
  B.dz('klik', KLK3, 0.9)
  B.dz('szum', KLK3 + 0.3, 0.45)
  B.dz('szum', trz, 0.3)
  B.dz('uderzenie', nmi + 0.02, 0.6)
  B.dz('szum', DNE, 0.45)
  B.dz('wtyczka', KL, 1)
  B.dz('klik', KL + 0.02, 0.8)

  // ═════ 4b. Port USB w sterowniku: ten, do którego podłączony jest kabel ═════
  const STW = T(4, 'sterowniku') - 0.14
  const POR = T(4, 'port') - 0.03
  const POD = T(4, 'podłączona')
  const s5 = S(5)
  const OPC: Ekran = { warstwy: [okno(`opcje-${KOD}`, OPCJE)] }
  const k4p: Kl[] = [
    naMon(STW - 0.05, 60, MON_POZ[0], { az: -3 }),
    naMon(POR + 0.1, 52, MON_POZ[0] - 1.6),
    naMon(POD - 0.02, 50.5, MON_POZ[0] - 2.2, { az: 1 }),
    szer(POD + 0.66, { az: 6, d: 126, cel: [29.2, 18.6, -3] }),
    szer(s5 + 0.3, { az: 10, d: 121, cel: [28.6, 18.4, -3] }),
  ]
  B.ujecie({
    od: STW,
    krag: { p: [USB[0], USB[1], z0 - 1.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4p)
      stan(d, H, 'gotowa', t)
      tlo(d)
      stanowisko(d, OPC)
      usb(d, 0, (L) => strumien(t, L, { od: POD + 0.1, dt: 0.34, v: 90, kol: NIEB, ogon: 10 }), 2.2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('port w sterowniku', STW + 0.2, POD - 0.06)
  B.N.push({ od: POR, doo: POD + 0.14, el: (t, c) => <Obwod t={t} od={POR} doo={POD + 0.14} kadr={c} P={rogi(OPCJE, [...OPCJE.usb])} kol={ZOLTE} ods={7} /> })
  B.podpis('port USB drukarki', [14.4, 0.9, -10], POD + 0.62, s5 - 0.06, -40, 170)
  B.dz('szum', STW, 0.4)
  B.dz('dotyk', POR + 0.04, 0.8)
  B.dz('szum', POD + 0.2, 0.45)

  // ═════ 5. Trzecia dioda miga na zielono, a wylot pusty: dane dochodzą, drukarka ich nie rozumie ═════
  const MIG = s5 + 0.1
  const nic = T(5, 'nic')
  const ZAL5 = T(5, 'drukarka') - 0.06
  const s6 = S(6)
  const mig = (d: DrukarkaFilm, t: number, a: number) => (t < a ? stan(d, H, 'gotowa', t) : stan(d, H, 'dane', t, { z: 'gotowa', x: k(t, a, a + 0.12), faza: a }))
  const k5: Kl[] = [
    kl(s5 - 0.05, K.diody, { dm: 1.4, cel: DIO }),
    kl(nic - 0.12, K.diody, { dm: 1.02, cel: DIO }),
    kl(nic + 0.5, K.wylot, { az: -20, el: 27, dm: 1.0 }),
    kl(ZAL5 + 0.4, K.wylot, { az: -16, el: 24, dm: 0.88 }),
  ]
  B.ujecie({
    od: s5,
    krag: { p: H.LEDY.data, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5)
      mig(d, t, MIG)
      tlo(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k5w: Kl[] = [
    kl(ZAL5 - 0.1, K.przod, { az: -12, el: 9, dm: 1.54, cel: [0, H.YG * 0.7, 0] }),
    kl(s6 + 0.3, K.przod, { az: -5, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl5 = haslo({ tx: 'DANE BEZ WYDRUKU', ref: lot(s6 - 0.6, k5w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL5,
    krag: { p: H.WYL, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5w)
      mig(d, t, MIG)
      tlo(d)
      stanowisko(d, STER, false)
      usb(d, 0, (L) => strumien(t, L, { od: ZAL5 - 0.7, dt: 0.4, v: 60, kol: ZLN, ogon: 9 }), 1.8)
      sl5(d, c, oknoSlowa(t, ZAL5 + 0.2, s6 + 0.1), TUSZ, { dy: -0.9 * (1 - k(t, ZAL5 + 0.2, ZAL5 + 0.46, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.podpis('trzecia dioda miga', H.LEDY.data, T(5, 'miga') + 0.12, nic - 0.1, 150, -250)
  B.napis('nic nie wychodzi', nic + 0.4, ZAL5 - 0.02)
  B.dz('szum', s5, 0.3)
  for (let i = 0; i < 2; i++) B.dz('lampka', MIG + i, 0.55)
  B.dz('szum', nic + 0.1, 0.4)
  B.dz('uderzenie', ZAL5 + 0.24, 1)

  // ═════ 6. Sterownik do tego modelu, w wersji ZPL: nazwa na pasku prawdziwego okna ═════
  const ste = T(6, 'sterownik')
  const mod = T(6, 'twojego')
  const wer = T(6, 'wersji') - 0.1
  const zpl = T(6, 'zet') - 0.06
  const s7 = S(7)
  const PM = srodek(DRUK, MODEL)
  const PZ = srodek(DRUK, ZPL)
  const k6: Kl[] = [
    naMon(s6 - 0.05, 66, MON_POZ[0], { az: -4 }),
    naMon(ste + 0.3, 40, srodek(DRUK, TYT)[0] + 3.4, { az: -2 }),
    naMon(mod - 0.05, 38, srodek(DRUK, TYT)[0] + 3, { az: -1 }),
    naMon(mod + 0.4, 27, PM[0] + 2.4),
    naMon(wer, 26, PM[0] + 2.4),
    naMon(zpl + 0.2, 22, PZ[0] + 0.6),
    naMon(s7 + 0.3, 20.5, PZ[0] + 0.4),
  ]
  B.ujecie({
    od: s6,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      stan(d, H, 'gotowa', t)
      tlo(d)
      stanowisko(d, STER)
      usb(d, 0, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('sterownik drukarki', ste - 0.02, mod - 0.06)
  napisM('zgodny z modelem', mod - 0.02, wer - 0.04)
  napisM('wersja ZPL', wer + 0.02, s7 - 0.06)
  B.N.push({ od: ste + 0.1, doo: mod + 0.04, el: (t, c) => <Obwod t={t} od={ste + 0.1} doo={mod + 0.04} kadr={c} P={rogi(DRUK, TYT)} kol={ZOLTE} ods={5} /> })
  B.N.push({ od: mod + 0.2, doo: wer + 0.2, el: (t, c) => <Obwod t={t} od={mod + 0.2} doo={wer + 0.2} kadr={c} P={rogi(DRUK, MODEL)} kol={ZOLTE} ods={6} /> })
  B.N.push({ od: zpl - 0.1, doo: s7 + 0.02, el: (t, c) => <Obwod t={t} od={zpl - 0.1} doo={s7 + 0.02} kadr={c} P={rogi(DRUK, ZPL)} kol={ZIEL} ods={8} /> })
  B.dz('szum', s6, 0.35)
  B.dz('dotyk', ste + 0.12, 0.7)
  B.dz('dotyk', mod + 0.22, 0.7)
  B.dz('szum', wer + 0.1, 0.3)
  B.dz('dotyk', zpl - 0.06, 0.8)

  // ═════ 7. Trzecia dioda świeci bez migania: wydruk urwany w połowie; wyłącz, włącz, wyślij jeszcze raz ═════
  const URW = T(7, 'wydruk') - 0.12
  const wyl = T(7, 'wyłącz') - 0.04
  const GAS = T(7, 'włącz') - 0.2 // po przytrzymaniu przycisku drukarka gaśnie
  const NAC = T(7, 'włącz') + 0.06
  const WYS = T(7, 'wyślij') - 0.06
  const KLK7 = T(7, 'etykietę') + 0.1
  const s8 = S(8)
  const POL = 3.3 // etykieta stanęła w połowie
  const urwana = (d: DrukarkaFilm) => {
    d.barwiaca({ posuw: POL })
    d.etykiety({ posuw: POL, wystaje: POL + 0.2, druk: 'druk' })
  }
  const k7: Kl[] = [
    kl(s7 - 0.05, K.diody, { dm: 1.3, cel: DIO }),
    kl(URW - 0.06, K.diody, { dm: 1.0, cel: DIO }),
    kl(URW + 0.52, K.wylot, { az: -20, el: 30, dm: 0.88, cel: WYLK }),
    kl(wyl + 0.2, K.wylot, { az: -14, el: 27, dm: 0.82, cel: WYLK }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: naOknie(DRUK, 507, 36), dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7)
      stan(d, H, 'daneStop', t)
      urwana(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k7p: Kl[] = [kl(wyl - 0.05, K.panel, { dm: 1.0 }), kl(GAS + 0.2, K.panel, { az: -4, dm: 0.9 }), kl(WYS + 0.2, K.panel, { az: -2, dm: 0.84 })].map((q) => ({ ...q, dy: H.t && !H.z620 ? 0.07 : 0 })) // ZD621t: podpis nad paskiem diod
  B.ujecie({
    od: wyl - 0.1,
    krag: { p: H.WYL, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7p)
      urwana(d)
      d.wcisnij('moc', t < NAC - 0.1 ? trzymaj(t, wyl, GAS + 0.04) : wcis(t, NAC))
      if (t < GAS) stan(d, H, 'daneStop', t)
      else if (t < NAC) stan(d, H, 'daneStop', t, { moc: 1 - k(t, GAS, GAS + 0.08) })
      else {
        stan(d, H, 'gotowa', t, { moc: k(t, NAC + 0.08, NAC + 0.3) })
        if (t < NAC + 0.32) d.dioda('status', SWIECI.g, 0)
      }
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('trzecia dioda świeci', H.LEDY.data, T(7, 'świeci') + 0.04, URW - 0.06, 150, -250)
  B.napis('wydruk urwany w połowie', URW + 0.42, wyl - 0.14)
  B.napis('przytrzymaj przycisk zasilania', wyl, GAS + 0.02)
  B.R.push({ i: 'moc', od: wyl, doo: GAS })
  B.napis('włącz drukarkę', NAC - 0.02, WYS - 0.04)
  B.dz('szum', s7, 0.3)
  B.dz('lampka', s7 + 0.2, 0.6)
  B.dz('szum', URW + 0.1, 0.4)
  B.dz('szum', wyl - 0.1, 0.3)
  B.dz('klik', wyl + 0.02, 0.9)
  B.dz('przelacznik', GAS, 0.8)
  B.dz('klik', NAC + 0.02, 1)
  B.dz('lampka', NAC + 0.34, 0.8)
  // etykieta wysłana jeszcze raz: krople idą aż do drukarki, trzecia dioda miga
  const k7c: Kl[] = [
    naMon(WYS - 0.05, 60, MON_POZ[0] - 5.6, { az: 3 }),
    naMon(KLK7 - 0.02, 57, MON_POZ[0] - 6.2, { az: 4 }),
    naMon(KLK7 + 0.1, 57.5, MON_POZ[0] - 6.6, { az: 5 }),
    wyjazd(KLK7 + 0.56),
    { t: s8 + 0.3, az: 20, el: 30, d: 62, cel: [9, 8.4, -3], fov: 26 },
  ]
  const MIG8 = KLK7 + 0.62
  B.ujecie({
    od: WYS,
    krag: { p: H.LED, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7c)
      mig(d, t, MIG8)
      tlo(d)
      stanowisko(d, STER)
      usb(d, 0, (L) => strumien(t, L, { od: KLK7 + 0.06, dt: 0.22, v: 90, kol: ZLN, ogon: 8 }), 1.6)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('wyślij etykietę jeszcze raz', WYS + 0.14, KLK7 + 0.12)
  B.N.push({ od: WYS + 0.06, doo: KLK7 + 0.26, el: (t, c) => <Kursor t={t} od={WYS + 0.06} doo={KLK7 + 0.26} kadr={c} p={lerp3([PTEST[0] + 7, PTEST[1] + 4, PTEST[2]], [PTEST[0] + 1.6, PTEST[1] - 0.1, PTEST[2]], k(t, WYS + 0.08, KLK7 - 0.06, IO))} klik={[KLK7]} /> })
  B.dz('szum', WYS, 0.35)
  B.dz('klik', KLK7, 0.9)
  B.dz('szum', KLK7 + 0.3, 0.45)
  B.dz('lampka', MIG8, 0.5)

  // ═════ 8. Etykieta wychodzi: zielone zalanie i GOTOWE razem ze słowem lektora ═════
  const MOC = T(8, 'gotowe') - 0.02
  const DR = s8 + 0.1
  const s9 = S(9)
  const k8: Kl[] = [
    kl(s8 - 0.1, K.wylot, { az: -22, el: 26, dm: 1.0 }),
    kl(MOC - 0.3, K.wylot, { az: -18, el: 24, dm: 1.03 }),
    kl(MOC + 0.12, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 + 0.1, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    if (t < s9 - 0.5) mig(d, t, MIG8)
    else stan(d, H, 'gotowa', t, { z: 'dane', x: k(t, s9 - 0.5, s9 - 0.38), faza: MIG8 })
    const p = bieg(t, DR, s9 - 0.3, 8)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
    sl8(d, c, oknoSlowa(t, MOC - 0.08, s9 + 0.12), BIEL, { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.34 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: H.WYL, dl: 0.38 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('druk', DR, 0.45, { dl: s9 - 0.3 - DR })
  B.dz('uderzenie', MOC, 1)

  // ═════ 9. Dalej nic: gniazdo USB albo elektronika; plansza serwisu ═════
  const usz = T(9, 'uszkodzone')
  const gni = T(9, 'gniazdo') - 0.02
  const ele = T(9, 'elektronika') - 0.02
  const zgl = T(9, 'zgłoś')
  const WYJ = usz - 0.1
  const k9: Kl[] = [
    kl(s9 - 0.05, K.tyl, { az: 200, el: 20, dm: 0.9, cel: [2, H.YG * 0.36, -4] }),
    naWtyk(usz, { az: 186, d: 32, dx: -0.6, dy: 1.4 }),
    naWtyk(gni + 0.24, { az: 174, d: 19.5, el: 14, dx: 0, dy: 0.8, dz: 0.8 }),
    naWtyk(ele + 0.36, { az: 178, d: 30, el: 13, dx: -2.6, dy: 3.2, dz: 1 }),
    naWtyk(zgl + 0.3, { az: 180, d: 28.5, el: 13, dx: -2.6, dy: 3.2, dz: 1 }),
  ]
  B.ujecie({
    od: s9,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      stan(d, H, 'gotowa', t)
      tlo(d)
      stanowisko(d, STER, false)
      const wy = k(t, WYJ, WYJ + 0.5, IOQ)
      const p = kabel(d)
      const L = p.ustaw({ druk: 7 * wy, spad: 1.0 * k(t, WYJ + 0.2, WYJ + 0.5, IO), kon: PC0, sr: srW(7 * wy) })
      const I: Imp[] = []
      for (let i = 0; i < 2; i++) {
        const a = s9 + 0.06 + i * 0.4
        const x = L * 0.5 - 80 * (t - a)
        if (t < a) continue
        I.push({ s: Math.max(0, x), kol: BIEL, wstecz: true, ogon: 9, moc: x > 0 ? 1 : Math.max(0, 1 + x / 14) })
      }
      p.sygnal(I, 0.6)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('gniazdo albo elektronika', usz + 0.02, zgl - 0.14)
  B.podpis('gniazdo USB', USB, gni, zgl - 0.1, 340, 170)
  B.podpis('elektronika', [USB[0] - 5.4, 5, z0 - 0.05], ele + 0.06, zgl - 0.1, 250, -20)
  B.dz('uderzenie', s9 + 0.12, 0.8)
  B.dz('wtyczka', WYJ + 0.08, 0.7)
  B.dz('dotyk', gni + 0.04, 0.6)
  B.dz('dotyk', ele + 0.08, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: USB })

  return q
}

const OKNA620 = ['druk-zd620', 'druk-termiczny', 'opcje-zd620']
const OKNA621 = ['druk-zd621', 'druk-termiczny', 'opcje-zd621']
export const Zd620dNicNieDrukuje = utworzFilm('ZD620d', nicNieDrukuje, OKNA620)
export const Zd620tNicNieDrukuje = utworzFilm('ZD620t', nicNieDrukuje, OKNA620)
export const Zd621dNicNieDrukuje = utworzFilm('ZD621d', nicNieDrukuje, OKNA621)
export const Zd621tNicNieDrukuje = utworzFilm('ZD621t', nicNieDrukuje, OKNA621)
