import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, k } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { MENU_Y, POZ_Y, type StanEkranu } from './ekrany'
import { CZERWONY, CZUJ, EKR, EKR_Z, ET_X, naPanelu, G_CZ, KAL_X, R_NAP, R_PROW, ZIELONY, type Drukarka } from './model'
import { ZIEL, bl, cien, haslo, lotMenu, miesz, NAW_KAT, oknoSlowa, otwarta, panel, przesunTasme, R_EK, scenaKoncowa, trzymaj, utworzFilm, zalane, zamknij, type Budowa, type Koniec, type St } from './Zestaw'

// „RIBBON OUT” na ZT510: taśma barwiąca jest w środku, a drukarka jej nie widzi.
// Motyw: światło czujnika taśmy. Etykiety założone górą zatrzymują je tuż nad okienkiem (czerwona poświata);
// etykiety poprowadzone dołem przepuszczają je do taśmy (zielona plamka na taśmie). Tor etykiet przechodzi z góry na dół płynnie,
// w przekroju z prawej strony (bez szarej płyty mechanizmu). Nic nie mruga: części wjeżdżają i zjeżdżają.
// Diody RIBBON OUT według tabeli na s. 181: STATUS świeci na czerwono, SUPPLIES miga na czerwono.

const ALERT: StanEkranu = { e: 'kom', l: ['ALERT', 'RIBBON OUT'] }
const GOTOWA: StanEkranu = { e: 'gotowa' }
/** RIBBON OUT: STATUS stale czerwony, SUPPLIES miga na czerwono */
const alarm = (d: Drukarka, t: number) => panel(d, ['r', null, null, bl(t) > 0.5 ? 'r' : null, null])
/** środek taśmy barwiącej w poprzek (cm) */
const XC = KAL_X + 5.3
/** okienko czujnika taśmy */
const OKO: V3 = [CZUJ.x, CZUJ.y, CZUJ.z]
/** przekrój z prawej: drzwi otwarte, bez szarej płyty, bez rolki etykiet */
const przekroj = (d: Drukarka) => {
  d.otworz(1)
  d.plyta.visible = false
}
/** światło czujnika: zas = 1 etykiety zasłaniają okienko (czerwone), 0 = dochodzi do taśmy (zielone) */
const czujnik = (d: Drukarka, moc: number, zas: number) => d.swiatlo(moc, zas, zas < 0.5, miesz(ZIELONY, CZERWONY, k(zas, 0.3, 0.7, (v) => v)))

const tasma = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H

  // ═════ 1. Od okienka czujnika do całej drukarki: alarm, a taśma jest w środku ═════
  const ALARM = T(1, 'ribbon') - 0.12
  const cho = T(1, 'chociaż')
  const ZAM = 2.3 // drzwi zamknięte
  const k1: Kl[] = [
    { t: 0, az: 89, el: 4, d: 18, cel: [OKO[0] + 3, OKO[1] + 0.5, OKO[2] - 0.5], fov: 28 },
    { t: 0.9, az: 80, el: 8, d: 26, cel: [OKO[0] + 3, OKO[1] + 0.7, OKO[2] + 0.5], fov: 28 },
    { t: ZAM, az: 30, el: 10, d: 100, cel: [0, 21, 2], fov: 28 },
    { t: ALARM + 0.1, az: -4, el: 6, d: 118, cel: [0, 24.5, 0], fov: 28 },
    { t: cho - 0.05, az: -8, el: 6, d: 116, cel: [0, 24.5, 0], fov: 28 },
    { t: S(2) - 0.4, az: 36, el: 14, d: 92, cel: [2, 24, 2], fov: 28 },
    { t: S(2) + 0.3, az: 40, el: 14, d: 88, cel: [2, 24, 2], fov: 28 },
  ]
  const s1 = haslo({ tx: 'RIBBON OUT', ref: lot(ALARM + 0.35, k1, { dryf: 0 }), szer: 0.8 })
  // płyta mechanizmu: w pierwszym ujęciu schowana (przekrój), wraca w ujęciu alarmu — przy zamkniętych drzwiach, pod przejściem kołem
  const p1 = (d: Drukarka, t: number, plyta = false): Kadr => {
    const c = lot(t, k1)
    d.otworz(1 - k(t, 1.0, ZAM, IOQ) + k(t, cho - 0.06, cho + 0.6, IOQ))
    d.plyta.visible = plyta
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8, gora: 1 })
    czujnik(d, 1 - k(t, 1.2, 1.6), 1)
    if (t < ALARM) {
      panel(d, ['g', null, null, null, null])
      d.pokaz(GOTOWA)
    } else {
      alarm(d, t - ALARM)
      d.pokaz(ALERT)
    }
    s1(d, c, oknoSlowa(t, ALARM + 0.22, cho + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.22, ALARM + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: t > 1.2 }) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t, true); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.podpis('czujnik taśmy', OKO, 0.2, 1.2, -260, 230)
  B.podpis('taśma jest', [XC, 34.6, -3.3], T(1, 'jest') - 0.1, S(2) - 0.08, 300, -200)
  B.dz('lampka', 0.2, 0.6)
  B.dz('pokrywa', 1.2, 0.6)
  B.dz('uderzenie', ZAM, 0.8)
  B.dz('lampka', ALARM, 0.9)
  B.dz('uderzenie', ALARM + 0.22, 1)
  B.dz('pokrywa', cho, 0.55)

  // ═════ 2. Etykiety założone górą zasłaniają czujnik taśmy ═════
  const s2 = S(2)
  const gor = T(2, 'górą')
  const zas = T(2, 'zasłaniają')
  const czu = T(2, 'czujnik')
  const k2: Kl[] = [
    { t: s2, az: 56, el: 14, d: 48, cel: [4, 28, 5], fov: 28 },
    { t: gor, az: 68, el: 9, d: 36, cel: [4, 27.4, 5], fov: 28 },
    { t: zas, az: 76, el: 6, d: 24, cel: [3, 27, 5.8], fov: 28 },
    { t: S(3), az: 78, el: 6, d: 20, cel: [3, 27.1, 6.4], fov: 28 },
  ]
  B.ujecie({
    od: s2,
    krag: { p: [XC, 34.6, -3.3], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      przekroj(d)
      d.barwiaca({})
      d.etykiety({ posuw: 0.4 * (t - s2), wystaje: 0.6, druk: 'druk', ugiecie: 0.8, gora: 1 })
      czujnik(d, k(t, zas - 0.1, zas + 0.25), 1)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#F6D9D6', k(t, zas, zas + 0.3)) }) }
    },
  })
  B.napis('etykiety górą', gor - 0.3, zas - 0.05)
  B.napis('czujnik nie widzi taśmy', czu - 0.05, S(3) - 0.1)
  B.podpis('etykiety', [ET_X + 10, G_CZ.y1 + 0.1, G_CZ.z0 + 0.6], T(2, 'etykiety') - 0.05, zas - 0.1, -260, -200)
  B.dz('szum', s2, 0.4)
  B.dz('lampka', zas + 0.1, 0.9)

  // ═════ 3. Podnieś pokrywę, obróć dźwignię, głowica może być gorąca ═════
  const s3 = S(3)
  const pdn = T(3, 'podnieś')
  const obr = T(3, 'obróć')
  const uwa = T(3, 'uważaj')
  const k3: Kl[] = [
    { t: s3, az: 32, el: 14, d: 104, cel: [1, 23, 0], fov: 28 },
    { t: pdn + 0.6, az: 42, el: 16, d: 96, cel: [2, 25, 2], fov: 28 },
    { t: obr + 0.2, az: 64, el: 12, d: 46, cel: [8, 30, 10], fov: 28 },
    { t: uwa, az: 50, el: 12, d: 40, cel: [6, 30, 14], fov: 28 },
    { t: S(4) - 0.1, az: 36, el: 8, d: 34, cel: [4, 29.6, 17], fov: 28 },
  ]
  B.ujecie({
    od: s3,
    krag: { p: OKO, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.otworz(k(t, pdn - 0.05, pdn + 0.6, IOQ))
      const o = k(t, obr + 0.05, obr + 0.7, IO)
      otwarta(d, o)
      d.barwiaca({ kat: NAW_KAT * o })
      d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8, gora: 1 })
      panel(d, ['r', null, null, null, null])
      d.pokaz(ALERT)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('głowica może być gorąca', uwa - 0.05, S(4) - 0.1)
  B.podpis('dźwignia', [11.6, 34.0, 15.0], obr - 0.05, uwa - 0.1, 260, 200)
  B.dz('pokrywa', pdn + 0.1, 0.8)
  B.dz('dzwignia', obr + 0.4, 0.9)

  // ═════ 4. Etykiety dołem: pod rolką napinacza, pod rolką prowadzącą, pod górnym czujnikiem ═════
  const s4 = S(4)
  const pro = T(4, 'prowadź')
  const r1 = T(4, 'rolką', 1)
  const r2 = T(4, 'rolką', 2)
  const gcz = T(4, 'górnym')
  const s5 = S(5)
  const DOL = [pro + 0.1, T(4, 'pod', 1) + 0.1] as const
  const k4: Kl[] = [
    { t: s4, az: 70, el: 9, d: 38, cel: [4, 26.8, 4], fov: 28 },
    { t: r1, az: 76, el: 6, d: 30, cel: [4, 25.8, 1], fov: 28 },
    { t: r2, az: 76, el: 6, d: 30, cel: [4, 26, 2.6], fov: 28 },
    { t: gcz, az: 76, el: 6, d: 30, cel: [4, 26.2, 4.4], fov: 28 },
    { t: s5, az: 70, el: 9, d: 34, cel: [4, 26.8, 5], fov: 28 },
  ]
  B.ujecie({
    od: s4,
    krag: { p: OKO, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      przekroj(d)
      otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT })
      const g = 1 - k(t, DOL[0], DOL[1] + 0.3, IO)
      d.etykiety({ posuw: 1.2 * k(t, DOL[0], DOL[1] + 0.3), wystaje: 0.6, druk: 'druk', ugiecie: 0.8, gora: g })
      czujnik(d, 1, g)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('etykiety dołem', pro - 0.05, r1 - 0.1)
  B.podpis('rolka napinacza', [9.2, R_NAP.y - R_NAP.r, R_NAP.z], r1 - 0.05, r2 - 0.12, -150, 230)
  B.podpis('rolka prowadząca', [9.2, R_PROW.y - R_PROW.r, R_PROW.z], r2 - 0.05, gcz - 0.12, 60, 300)
  B.podpis('górny czujnik', [9.2, G_CZ.y1, (G_CZ.z0 + G_CZ.z1) / 2], gcz - 0.05, s5 - 0.1, 260, -230)
  B.dz('wysun', DOL[0] + 0.1, 0.7)
  B.dz('lampka', DOL[1] + 0.3, 0.7)

  // ═════ 5. Taśma pod głowicą aż do ścianki: tylko tam widzi ją czujnik ═════
  const sci = T(5, 'ścianki')
  const tyl = T(5, 'tylko')
  const wid = T(5, 'widzi')
  const s6 = S(6)
  const LUKA = 2.4
  const k5: Kl[] = [
    { t: s5, az: 30, el: 24, d: 56, cel: [XC, 30, 2], fov: 28 },
    { t: sci, az: 20, el: 26, d: 48, cel: [XC - 1, 30.4, 2], fov: 28 },
    { t: tyl, az: 16, el: 26, d: 46, cel: [XC - 1.4, 30.4, 2], fov: 28 },
  ]
  B.ujecie({
    od: s5,
    krag: { p: OKO, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT })
      przesunTasme(d, LUKA * (1 - k(t, T(5, 'aż') - 0.1, sci + 0.3, IO)))
      d.etykiety({ posuw: 1.2, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  // przekrój z prawej: światło przechodzi między etykietami a taśmą i daje plamkę na taśmie
  const k5b: Kl[] = [
    { t: tyl - 0.1, az: 86, el: 4, d: 23, cel: [OKO[0] + 3, OKO[1] + 0.6, OKO[2]], fov: 28 },
    { t: s6, az: 90, el: 3, d: 18, cel: [OKO[0] + 3, OKO[1] + 0.7, OKO[2]], fov: 28 },
  ]
  B.ujecie({
    od: tyl - 0.08,
    krag: { p: [XC, 30, 8], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5b)
      przekroj(d)
      otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT })
      d.etykiety({ posuw: 1.2, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
      czujnik(d, k(t, wid - 0.3, wid + 0.05), 0)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('do samej ścianki', sci - 0.15, tyl - 0.12)
  B.napis('czujnik widzi taśmę', wid - 0.05, s6 - 0.1)
  B.podpis('taśma barwiąca', [XC, 28.6, 5], tyl + 0.1, s6 - 0.1, 220, -200)
  B.dz('nasun', T(5, 'aż'), 0.7)
  B.dz('uderzenie', sci + 0.3, 0.6)
  B.dz('lampka', wid, 0.9)

  // ═════ 6. Prowadnica, śruba, dźwignia w dół ═════
  const dos = T(6, 'dosuń')
  const dok = T(6, 'dokręć')
  const opu = T(6, 'opuść')
  const zab = T(6, 'zablokuje') + 0.25
  const s7 = S(7)
  const k6: Kl[] = [
    { t: s6, az: 58, el: 16, d: 44, cel: [8, 26, 3], fov: 28 },
    { t: dok + 0.3, az: 64, el: 12, d: 36, cel: [9, 25.6, 2.6], fov: 28 },
    { t: opu, az: 62, el: 12, d: 52, cel: [8, 29, 10], fov: 28 },
    { t: s7, az: 54, el: 10, d: 58, cel: [6, 28, 10], fov: 28 },
  ]
  B.ujecie({
    od: s6,
    krag: { p: OKO, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      const kat = t < opu - 0.02 ? 1 : zamknij(d, t, opu, zab)
      if (t < opu - 0.02) otwarta(d, 1)
      d.barwiaca({ kat: NAW_KAT * kat })
      d.etykiety({ posuw: 1.2, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
      d.prowadnica.position.x += 2.6 * (1 - k(t, dos + 0.05, dos + 0.6, IO))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('dosuń prowadnicę', dos - 0.1, dok - 0.1)
  B.napis('dokręć śrubę', dok - 0.05, opu - 0.1)
  B.napis('dźwignia w dół', opu - 0.05, s7 - 0.1)
  B.dz('wysun', dos + 0.1, 0.6)
  B.dz('pokretlo', dok + 0.1, 0.6)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.6)

  // ═════ 7. PAUSE + CANCEL przez 2 s: kalibracja ═════
  const prz = T(7, 'przytrzymaj')
  const HOLD = prz + 0.42
  const PUSC = HOLD + 2
  const rus = T(7, 'ruszy')
  const ekr = T(7, 'ekran')
  const s8 = S(8)
  const k7: Kl[] = [
    { t: s7, az: -12, el: 5, d: 82, cel: [-5.6, 29.4, 24], fov: 27 },
    { t: prz, az: -4, el: 4, d: 74, cel: [-6.4, 29.2, 24], fov: 27 },
    { t: PUSC, az: 3, el: 4, d: 72, cel: [-6.6, 29.2, 24], fov: 27 },
    { t: ekr + 0.1, az: 0, el: 2, d: 13, cel: H.EKR, fov: 27 },
  ]
  /** diody: alarm do puszczenia przycisków; potem STATUS i SUPPLIES raz na żółto, PAUSE miga na żółto (s. 137) */
  const diody7 = (d: Drukarka, t: number) => {
    if (t < PUSC + 0.05) return alarm(d, t - S(1))
    const raz = t < PUSC + 0.55
    const st: St[] = [raz ? 'y' : null, bl(t - PUSC - 0.55) > 0.5 ? 'y' : null, null, raz ? 'y' : null, null]
    panel(d, st)
  }
  B.ujecie({
    od: s7,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      diody7(d, t)
      d.pokaz(t < PUSC + 0.3 ? ALERT : { e: 'kom', l: ['LOAD BACKING', 'REMOVE RIBBON'] })
      for (const i of [0, 2]) d.wcisnij(i, trzymaj(t, HOLD, PUSC))
      const zl = t < PUSC
      return { kadr: c, ust: zl ? czerwono(cien(c)) : jasno(cien(c)) }
    },
  })
  for (const i of [0, 2]) B.R.push({ i, od: HOLD, doo: PUSC })
  B.napis('PAUSE + CANCEL', prz - 0.05, T(7, 'dwie') - 0.1)
  B.napis('2 sekundy', T(7, 'dwie') - 0.05, rus - 0.1)
  B.napis('kalibracja', rus - 0.05, ekr - 0.05)
  B.dz('guziki', HOLD, 0.9)
  B.dz('klik', PUSC, 0.8)
  B.dz('lampka', PUSC + 0.05, 0.8)
  lotMenu(B, [{ od: ekr + 0.12, e: { e: 'kom', l: ['LOAD BACKING', 'REMOVE RIBBON'] } }], s8, { krag: { p: H.EKR, dl: 0.3 } })
  B.napis('wykonuj polecenia z ekranu', T(7, 'co') - 0.1, s8 - 0.1, { y: 960 })

  // ═════ 8. Bez taśmy: SETTINGS › PRINT METHOD › DIRECT THERMAL ═════
  const bez = T(8, 'bez')
  const ust = T(8, 'ustawieniach')
  const zmi = T(8, 'zmień')
  const ter = T(8, 'termiczną')
  const s9 = S(9)
  const k8: Kl[] = [
    { t: s8, az: 34, el: 14, d: 92, cel: [2, 24, 2], fov: 28 },
    { t: bez + 0.3, az: 46, el: 14, d: 80, cel: [4, 25, 2], fov: 28 },
    { t: ust, az: 50, el: 13, d: 76, cel: [4, 25, 2], fov: 28 },
  ]
  B.ujecie({
    od: s8,
    krag: { p: [0, 60, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      d.otworz(1)
      const o = k(t, bez - 0.2, bez + 0.2, IO)
      const w = k(t, bez + 0.15, bez + 0.85, IN)
      otwarta(d, o * (1 - k(t, bez + 0.8, bez + 1.1, IN)))
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, 44 * w)
      }
      d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
      panel(d, ['g', null, null, null, null])
      d.pokaz(GOTOWA)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('etykiety termiczne, bez taśmy', bez - 0.05, ust - 0.1)
  B.dz('dzwignia', bez - 0.1, 0.6)
  B.dz('wysun', bez + 0.3, 0.7)
  lotMenu(
    B,
    [
      { od: ust, e: { e: 'menu', wyb: 0 }, tr: zmi - 0.1, traf: true, r: R_EK(MENU_Y[0]) },
      { od: zmi + 0.3, e: (t) => ({ e: 'pozycja', naz: 'PRINT METHOD', war: t < ter + 0.1 ? 'THERMAL TRANS' : 'DIRECT THERMAL' }), tr: ter + 0.1, traf: true, r: R_EK(POZ_Y) },
    ],
    s9,
    { krag: { p: [XC, 30, 18], dl: 0.36 } }
  )
  B.sciezka([['SETTINGS', ust], ['PRINT METHOD', zmi + 0.3], ['DIRECT THERMAL', ter + 0.1]], s9 - 0.08)

  // ═════ 9. STATUS na zielono: zalanie i GOTOWE na mocnym wejściu muzyki (48,0 s) ═════
  const MOC = 48.0
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const L0 = LED(0)
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -10, el: 5, d: 9, cel: [L0[0] + 0.8, L0[1] - 0.3, L0[2]], fov: 27 },
    { t: MOC - 0.18, az: -4, el: 5, d: 14, cel: [L0[0] + 1.4, L0[1] - 0.8, L0[2]], fov: 27 },
    { t: MOC + 0.25, az: 12, el: 6, d: 118, cel: [0, 25.6, 0], fov: 28 },
    { t: s10 - 0.12, az: 4, el: 6, d: 114, cel: [0, 25.6, 0], fov: 28 },
    { t: s10 + 0.3, az: -8, el: 4, d: 30, cel: naPanelu(EKR.x + 0.5, EKR.y - 1.4, EKR_Z), fov: 27 },
    { t: zgl + 0.1, az: 2, el: 4, d: 26, cel: naPanelu(EKR.x + 0.5, EKR.y - 1.6, EKR_Z), fov: 27 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k9)
    const zle = t > s10 + 0.02
    if (zle) alarm(d, t - s10)
    else panel(d, ['g', null, null, null, null])
    d.pokaz(zle ? ALERT : GOTOWA)
    const p = bieg(t, MOC + 0.1, s10 - 0.2, 12)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(15, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, MOC - 0.08, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: [XC, 30, 18], dl: 0.36, przed: 0.06 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: L0, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, 1), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) } } })
  B.podpis('STATUS', L0, s9 + 0.1, MOC - 0.3, 230, 240)
  B.dz('lampka', T(9, 'zielono') - 0.4, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s10 - MOC - 0.3 })
  B.dz('lampka', s10 + 0.04, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR, F: 1.15, przes: [-3.4, 5, 0] })
  return q
}

export const Zt510RibbonOut = utworzFilm('ZT510', tasma)
