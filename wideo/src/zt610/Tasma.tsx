import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, k } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { ALERTY, GUZIK, KAFEL, WIERSZ, type StanEkranu } from './ekrany'
import { CZERWONY, ET_X, KAL_W, KAL_X, R_NAP, SZER_W, ZIELONY, naCzujniku, type Drukarka } from './model'
import { CZ, M, NAW_KAT, R_EK, R_WYBOR, ZIEL, bl, cien, haslo, lotMenu, miesz, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, utworzFilm, zalane, zamknij, type Budowa, type Koniec } from './Zestaw'

// „Ribbon Out” na ZT610 i ZT620: taśma barwiąca jest w środku, a drukarka jej nie widzi.
// Motyw: światło czujnika taśmy. Etykiety założone górą zatrzymują je tuż nad okienkiem (czerwona poświata);
// etykiety poprowadzone dołem przepuszczają je do taśmy (zielona plamka na taśmie). Tor etykiet przechodzi z góry na dół płynnie,
// w przekroju z prawej strony (bez ramy mechanizmu). Nic nie mruga: części wjeżdżają i zjeżdżają.
// Diody Ribbon Out według instrukcji Zebry (Indicator Lights): STATUS świeci na czerwono, SUPPLIES miga na czerwono.

const ALERT: StanEkranu = ALERTY.ribbonOut
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }
/** Ribbon Out: STATUS stale czerwony, SUPPLIES miga na czerwono */
const alarm = (d: Drukarka, t: number) => panel(d, ['r', null, null, bl(t) > 0.5 ? 'r' : null, null])
/** przekrój z prawej: drzwi otwarte, bez ramy mechanizmu, bez rolki etykiet */
const przekroj = (d: Drukarka) => {
  d.otworz(1)
  d.plyty(false)
}
const tasma = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  // ZT620 jest szersza: kadry ogólne z większej odległości i z celem na środku bryły
  const F = H.z620 ? 1.13 : 1
  const P = W / 2
  /** prawa krawędź etykiet i środek taśmy barwiącej w poprzek (cm) */
  const XE = ET_X + SZER_W[H.w] + 0.15
  const XC = KAL_X + KAL_W[H.w] / 2
  /** czujnik przesuwa się w poprzek toru: tu stoi blisko prawej krawędzi etykiet, żeby w przekroju było widać jego światło */
  const XB = XE - 1.35
  /** okienko czujnika taśmy (w świecie) */
  const OKO: V3 = [XB, CZ[1], CZ[2]]
  /** światło czujnika: zas = 1 etykiety zasłaniają okienko (czerwone), 0 = dochodzi do taśmy (zielone) */
  const czujnik = (d: Drukarka, moc: number, zas: number) => {
    d.czujnikX(XB)
    d.swiatlo(moc, zas, zas < 0.5, miesz(ZIELONY, CZERWONY, k(zas, 0.3, 0.7, (v) => v)))
  }

  // ═════ 1. Od okienka czujnika do całej drukarki: alarm, a taśma jest w środku ═════
  const ALARM = T(1, 'ribbon') - 0.12
  const cho = T(1, 'chociaż')
  const ZAM = 2.3 // drzwi zamknięte
  const k1: Kl[] = [
    { t: 0, az: 88, el: 7, d: 15, cel: [OKO[0], OKO[1] + 0.5, OKO[2] - 0.5], fov: 28 },
    { t: 0.9, az: 80, el: 9, d: 21, cel: [OKO[0], OKO[1] + 0.7, OKO[2] + 0.5], fov: 28 },
    { t: ZAM, az: 30, el: 10, d: 100 * F, cel: [P, 21, 2], fov: 28 },
    { t: ALARM + 0.1, az: -4, el: 6, d: 118 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: cho - 0.05, az: -8, el: 6, d: 116 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: S(2) - 0.4, az: 36, el: 14, d: 92 * F, cel: [2 + P, 24, 2], fov: 28 },
    { t: S(2) + 0.3, az: 40, el: 14, d: 88 * F, cel: [2 + P, 24, 2], fov: 28 },
  ]
  const s1 = haslo({ tx: 'RIBBON OUT', ref: lot(ALARM + 0.35, k1, { dryf: 0 }), szer: 0.8 })
  // rama mechanizmu: w pierwszym ujęciu schowana (przekrój), wraca w ujęciu alarmu — przy zamkniętych drzwiach, pod przejściem kołem
  const p1 = (d: Drukarka, t: number, plyta = false): Kadr => {
    const c = lot(t, k1)
    d.otworz(1 - k(t, 1.0, ZAM, IOQ) + k(t, cho - 0.06, cho + 0.6, IOQ))
    d.plyty(plyta)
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
  B.podpis('taśma jest', M(XC, 34.6, -3.3), T(1, 'jest') - 0.1, S(2) - 0.08, 300, -200)
  B.dz('lampka', 0.2, 0.6)
  B.dz('pokrywa', 1.2, 0.6)
  B.dz('uderzenie', ZAM, 0.8)
  B.dz('lampka', ALARM, 0.9)
  B.dz('uderzenie', ALARM + 0.22, 1)
  B.dz('pokrywa', cho, 0.55)

  // ═════ 2. Etykiety założone górą zasłaniają czujnik taśmy ═════
  const s2 = S(2)
  const GC = naCzujniku(-1, 2.42) // etykiety na wierzchu czujnika
  const gor = T(2, 'górą')
  const zas = T(2, 'zasłaniają')
  const czu = T(2, 'czujnik')
  const k2: Kl[] = [
    { t: s2, az: 56, el: 14, d: 48 + W, cel: M(4 + P, 28, 5), fov: 28 },
    { t: gor, az: 68, el: 9, d: 36 + W, cel: M(4 + P, 27.4, 5), fov: 28 },
    { t: zas, az: 78, el: 9, d: 20, cel: [XB, OKO[1] + 0.35, OKO[2] - 0.2], fov: 28 },
    { t: S(3), az: 82, el: 9, d: 16.5, cel: [XB, OKO[1] + 0.35, OKO[2] + 0.1], fov: 28 },
  ]
  B.ujecie({
    od: s2,
    krag: { p: M(XC, 34.6, -3.3), dl: 0.36 },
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
  B.podpis('etykiety', M(XE - 0.4, GC[1] + 0.12, GC[0]), T(2, 'etykiety') - 0.05, zas - 0.1, -260, -200)
  B.dz('szum', s2, 0.4)
  B.dz('lampka', zas + 0.1, 0.9)

  // ═════ 3. Podnieś pokrywę, obróć dźwignię, głowica może być gorąca ═════
  const s3 = S(3)
  const pdn = T(3, 'podnieś')
  const obr = T(3, 'obróć')
  const uwa = T(3, 'uważaj')
  const k3: Kl[] = [
    { t: s3, az: 32, el: 14, d: 104 * F, cel: [1 + P, 23, 0], fov: 28 },
    { t: pdn + 0.6, az: 42, el: 16, d: 96 * F, cel: [2 + P, 25, 2], fov: 28 },
    { t: obr + 0.2, az: 64, el: 12, d: 46, cel: M(8 + W, 30, 10), fov: 28 },
    { t: uwa, az: 50, el: 12, d: 40, cel: M(6 + W, 30, 14), fov: 28 },
    { t: S(4) - 0.1, az: 36, el: 8, d: 34 * F, cel: M(4 + P, 29.6, 17), fov: 28 },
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
  B.podpis('dźwignia', M(11.6 + W, 34.0, 15.0), obr - 0.05, uwa - 0.1, 260, 200)
  B.dz('pokrywa', pdn + 0.1, 0.8)
  B.dz('dzwignia', obr + 0.4, 0.9)

  // ═════ 4. Etykiety dołem: pod rolką napinacza, pod rolką prowadzącą, pod górnym czujnikiem ═════
  const s4 = S(4)
  const pro = T(4, 'prowadź')
  const nap = T(4, 'napinaczem')
  const pcz = T(4, 'przez')
  const pgl = T(4, 'pod', 2)
  const s5 = S(5)
  const DOL = [pro + 0.1, T(4, 'pod', 1) + 0.1] as const
  const SC = naCzujniku(0, 0) // szczelina czujnika etykiet
  const k4: Kl[] = [
    { t: s4, az: 70, el: 9, d: 38 + W, cel: M(4 + P, 26.8, 4), fov: 28 },
    { t: nap, az: 76, el: 6, d: 30 + W, cel: M(4 + P, 25.8, 1), fov: 28 },
    { t: pcz + 0.2, az: 76, el: 6, d: 29 + W, cel: M(4 + P, 26.2, 5), fov: 28 },
    { t: pgl + 0.2, az: 70, el: 8, d: 32 + W, cel: M(4 + P, 27.6, 12), fov: 28 },
    { t: s5, az: 66, el: 9, d: 33 + W, cel: M(4 + P, 27.8, 13), fov: 28 },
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
  B.napis('etykiety dołem', pro - 0.05, nap - 0.12)
  B.podpis('napinacz', M(XE, R_NAP.y - R_NAP.r, R_NAP.z), nap - 0.05, pcz - 0.12, -150, 230)
  B.podpis('czujnik etykiet', M(XE, SC[1], SC[0]), pcz - 0.05, pgl - 0.12, 230, 260)
  B.napis('pod głowicą', pgl - 0.05, s5 - 0.1)
  B.dz('wysun', DOL[0] + 0.1, 0.7)
  B.dz('lampka', DOL[1] + 0.3, 0.7)
  B.dz('klik', pcz + 0.2, 0.5)

  // ═════ 5. Taśma pod głowicą aż do ścianki: tylko tam widzi ją czujnik ═════
  const sci = T(5, 'ścianki')
  const tyl = T(5, 'tylko')
  const wid = T(5, 'widzi')
  const s6 = S(6)
  const LUKA = 2.4
  const k5: Kl[] = [
    { t: s5, az: 30, el: 24, d: 56 * F, cel: M(XC, 30, 2), fov: 28 },
    { t: sci, az: 20, el: 26, d: 48 * F, cel: M(XC - 1, 30.4, 2), fov: 28 },
    { t: tyl, az: 16, el: 26, d: 46 * F, cel: M(XC - 1.4, 30.4, 2), fov: 28 },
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
    { t: tyl - 0.1, az: 84, el: 5, d: 19, cel: [XB, OKO[1] + 0.6, OKO[2]], fov: 28 },
    { t: s6, az: 88, el: 3, d: 15, cel: [XB, OKO[1] + 0.7, OKO[2]], fov: 28 },
  ]
  B.ujecie({
    od: tyl - 0.08,
    krag: { p: M(XC, 30, 8), dl: 0.34 },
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
  B.podpis('taśma barwiąca', M(XC, 28.6, 5), tyl + 0.1, s6 - 0.1, 220, -200)
  B.dz('nasun', T(5, 'aż'), 0.7)
  B.dz('uderzenie', sci + 0.3, 0.6)
  B.dz('lampka', wid, 0.9)

  // ═════ 6. Prowadnica do krawędzi etykiet, dźwignia w dół ═════
  const dos = T(6, 'dosuń')
  const opu = T(6, 'opuść')
  const zab = T(6, 'zablokuje') + 0.25
  const s7 = S(7)
  const k6: Kl[] = [
    { t: s6, az: 48, el: 20, d: 42, cel: M(7 + W, 26.6, 8), fov: 28 },
    { t: dos + 0.6, az: 52, el: 17, d: 34, cel: M(8 + W, 26.4, 8.6), fov: 28 },
    { t: opu, az: 60, el: 12, d: 50, cel: M(8 + W, 29.6, 11), fov: 28 },
    { t: s7, az: 52, el: 10, d: 56, cel: M(6 + W, 28.6, 11), fov: 28 },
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
      d.prowadnica.position.x += 2.4 * (1 - k(t, dos + 0.05, dos + 0.75, IO))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('dosuń prowadnicę', dos - 0.1, opu - 0.12)
  B.napis('dźwignia w dół', opu - 0.05, s7 - 0.1)
  B.podpis('prowadnica', M(XE + 0.2, 26.9, 9.9), dos + 0.55, opu - 0.12, 210, -190)
  B.dz('wysun', dos + 0.1, 0.6)
  B.dz('klik', dos + 0.75, 0.6)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.6)

  // ═════ 7. Komunikat zostaje: Menu › Print › Sensors › Manual Calibration ═════
  const men = T(7, 'menu')
  const dru = T(7, 'druk')
  const sen = T(7, 'czujniki')
  const rec = T(7, 'ręczna')
  const dal = T(7, 'dalej')
  const s8 = S(8)
  const k7: Kl[] = [
    { t: s7, az: -16, el: 6, d: 74, cel: [-8.0, 24.4, 24], fov: 27 },
    { t: T(7, 'zostaje') + 0.3, az: -8, el: 5, d: 58, cel: [-8.4, 24.6, 24], fov: 27 },
    { t: men, az: 0, el: 3.6, d: 21, cel: H.EKR, fov: 27 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      alarm(d, t - s7)
      d.pokaz(ALERT)
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  B.dz('lampka', s7 + 0.1, 0.7)
  lotMenu(
    B,
    [
      { od: men - 0.1, e: ALERT, tr: men + 0.1, traf: true, r: R_EK(KAFEL[1] + 60) },
      { od: dru - 0.06, e: { e: 'druk' }, tr: sen - 0.02, traf: 2, r: R_EK(WIERSZ(2)[1] + 38) },
      { od: sen + 0.26, e: { e: 'druk', sensory: 1 }, tr: rec + 0.05, traf: 3, r: R_EK(WIERSZ(3)[1] + 38) },
      { od: rec + 0.32, e: { e: 'kal' }, tr: dal - 0.24, traf: true, r: R_EK(GUZIK[1] + 42) },
    ],
    s8,
    { krag: { p: H.EKR, dl: 0.34 }, talia: { od: dal + 0.06, kon: s8 - 0.5 } }
  )
  B.sciezka([['Menu', men - 0.02], ['Print', dru - 0.04], ['Sensors', sen - 0.04], ['Manual Calibration', rec - 0.04]], dal - 0.02)
  B.napis('wykonuj polecenia z ekranu', T(7, 'prowadzi') - 0.05, s8 - 0.1)

  // ═════ 8. Bez taśmy: Print › Print Quality › Print Type › Direct Thermal ═════
  const bez = T(8, 'bez')
  const zmi = T(8, 'zmień')
  const rod = T(8, 'rodzaj')
  const ter = T(8, 'termiczny')
  const s9 = S(9)
  const k8: Kl[] = [
    { t: s8, az: 34, el: 14, d: 92 * F, cel: [2 + P, 24, 2], fov: 28 },
    { t: bez + 0.3, az: 46, el: 14, d: 80 * F, cel: [4 + P, 25, 2], fov: 28 },
    { t: zmi, az: 50, el: 13, d: 76 * F, cel: [4 + P, 25, 2], fov: 28 },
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
        przesunTasme(d, (44 + W) * w)
      } else d.kalka.visible = false
      d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
      panel(d, ['g', null, null, null, null])
      d.pokaz(GOTOWA)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('etykiety termiczne, bez taśmy', bez - 0.05, zmi - 0.1)
  B.dz('dzwignia', bez - 0.1, 0.6)
  B.dz('wysun', bez + 0.3, 0.7)
  lotMenu(B, [{ od: zmi, e: (t) => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Print Type', op: ['Thermal Transfer', 'Direct Thermal'], wyb: t < ter + 0.14 ? 0 : 1 }), tr: ter, traf: 1, r: R_WYBOR(1) }], s9 + 0.3, { krag: { p: M(XC, 30, 18), dl: 0.36 } })
  B.sciezka([['Print', zmi], ['Print Quality', zmi + 0.16], ['Print Type', rod], ['Direct Thermal', ter]], s9 - 0.08)

  // ═════ 9. STATUS na zielono: zalanie i GOTOWE na mocnym wejściu muzyki (pół sekundy po starcie sceny) ═════
  const MOC = s9 + 0.5
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const L0 = LED(0)
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -10, el: 5, d: 9, cel: [L0[0] + 0.8, L0[1] - 0.3, L0[2]], fov: 27 },
    { t: MOC - 0.18, az: -4, el: 5, d: 14, cel: [L0[0] + 1.4, L0[1] - 0.8, L0[2]], fov: 27 },
    { t: MOC + 0.25, az: 12, el: 6, d: 118 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: s10 - 0.12, az: 4, el: 6, d: 114 * F, cel: [P, 25.6, 0], fov: 28 },
    { t: s10 + 0.3, az: -8, el: 5, d: 44, cel: [H.EKR[0], H.EKR[1] + 0.8, H.EKR[2]], fov: 27 },
    { t: zgl + 0.1, az: 2, el: 4, d: 38, cel: [H.EKR[0], H.EKR[1] + 0.6, H.EKR[2]], fov: 27 },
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
    d.etykiety({ posuw: p, wystaje: Math.min(13, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, MOC - 0.08, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: [0, 60, 0], dl: 0.36, przed: 0.06 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: L0, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, 1), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) } } })
  B.podpis('STATUS', L0, s9 + 0.1, MOC - 0.3, 230, 240)
  B.dz('lampka', T(9, 'zielono') - 0.4, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s10 - MOC - 0.3 })
  B.dz('lampka', s10 + 0.04, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

export const Zt610RibbonOut = utworzFilm('ZT610', tasma)
export const Zt620RibbonOut = utworzFilm('ZT620', tasma)
