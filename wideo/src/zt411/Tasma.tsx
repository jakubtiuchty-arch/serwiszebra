import type { Kadr, V3 } from '../hc100/silnik'
import { naEkran } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, TLO, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, PR, bieg, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { GUZIK, WIERSZ, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, KAL_X, SCIANA, naEkranie, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, bl, haslo, lotMenu, miesz, NAW_KAT, nawlekanie, odlec, oknoSlowa, otwarta, panel, przesunTasme, R_EK, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Ribbon Out” na ZT411 i ZT421 (port filmu ZT231): drukarka nie widzi taśmy barwiącej.
// Motyw: czarna taśma prowadzi kamerę. Jedziemy wzdłuż niej, widać wolne miejsce przy ściance, zasłania kadr i otwiera następną scenę.
// Taśma nigdy nie mruga ani nie znika: przesuwa się i schodzi z trzpieni jak prawdziwa.
// ZT421 różni się tylko szerokością (H.W = 6,7 cm więcej z prawej, taśma 11,6 cm zamiast 7 cm): kadry ogólne odsuwają się o F.

const ALERT_OUT: StanEkranu = { e: 'alert', tyt: 'Ribbon Out', l: ['Ribbon is out.', 'Replace the ribbon.'], kol: 'r' }
const ALERT_IN: StanEkranu = { e: 'alert', tyt: 'Ribbon In', l: ['Ribbon was detected in', 'Direct Thermal mode.', 'Remove the ribbon.'], kol: 'y' }

/** źle założona taśma: tyle cm brakuje jej do ścianki, przy której patrzy czujnik */
const LUKA = 2.6

/** mechanizm bez obudowy, ze ścianką; bez rolki etykiet */
const wnetrze = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
  d.rolka.visible = d.wieszak.visible = false
}

const tasma = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  /** środek taśmy barwiącej w poprzek (cm) i mnożnik odległości kadrów ogólnych */
  const XC = KAL_X + (H.z421 ? 11.6 : 7) / 2
  const F = H.z421 ? 1.12 : 1
  /** pionowy odcinek taśmy przed głowicą: tu kamera wpada w czerń */
  const PION: V3 = [XC, 21.6, 21.45]

  // ═════ 1. Jazda po taśmie, obudowa zamyka się wokół niej, alarm ═════
  const ala = T(1, 'pokazuje')
  const cho = T(1, 'chociaż')
  const tas = T(1, 'taśma')
  const ZAM = ala - 0.3 // części wpadają na miejsce
  const ALARM = T(1, 'ribbon') - 0.1
  const st0: St[] = ['r', null, null, 'r', null]
  const k1: Kl[] = [
    { t: 0, az: 64, el: 24, d: 10, cel: [XC, 27.4, 2.6], fov: 34 },
    { t: 0.55, az: 66, el: 10, d: 11, cel: [XC, 18.6, 8.2], fov: 34 },
    { t: 1.05, az: 44, el: 8, d: 12, cel: [XC, 16.8, 17], fov: 34 },
    { t: 1.5, az: 22, el: 6, d: 25, cel: [XC - 0.4, 20.6, 20], fov: 30 },
    { t: ZAM, az: 10, el: 5, d: 104 * F, cel: [W / 2, 22.5, 2], fov: 28 },
    { t: ALARM + 0.1, az: -5, el: 5, d: 122 * F, cel: [W / 2, 27, 0], fov: 28 },
    { t: cho - 0.05, az: -10, el: 5, d: 118 * F, cel: [W / 2, 27, 0], fov: 28 },
    { t: tas + 0.1, az: 34, el: 11, d: 98 * F, cel: [XC, 22, 2], fov: 28 },
    { t: S(2) - 0.5, az: 50, el: 13, d: 64 * F, cel: [XC + 0.6, 21.4, 5], fov: 28 },
    { t: S(2) + 0.3, az: 54, el: 12, d: 60 * F, cel: [XC + 0.6, 21.4, 6], fov: 28 },
  ]
  const ref1 = lot(ALARM + 0.35, k1, { dryf: 0 })
  const s1 = haslo({ tx: 'RIBBON OUT', ref: ref1, szer: 0.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const we = k(t, 0.9, ZAM + 0.04, (v) => v)
    odlec(d, 1 - we)
    if (we <= 0) d.czesci.sciana.visible = true
    d.otworz(k(t, cho - 0.06, tas + 0.25, IOQ))
    const pr = t < ZAM ? 46 * (t - 0.5 * (t * t) / (ZAM + 0.4)) : 46 * (ZAM - 0.5 * (ZAM * ZAM) / (ZAM + 0.4))
    d.barwiaca({ posuw: pr })
    przesunTasme(d, LUKA)
    d.etykiety({ posuw: pr * 0.5, wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    const alarm = t > ALARM
    if (!alarm) {
      panel(d, ['g', null, null, null, null])
      d.pokaz({ e: 'home', stan: 'idle' })
    } else {
      panel(d, st0)
      d.pokaz(ALERT_OUT)
    }
    s1(d, c, oknoSlowa(t, ALARM + 0.22, cho + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.22, ALARM + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(LEWE, PR, k(t, 0.6, 1.8)), podloga: t > 1.1 }) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.podpis('taśma jest', PION, T(1, 'jest') - 0.1, S(2) - 0.08, 380, -250)
  B.dz('wysun', 0.18, 0.5)
  B.dz('marszcz', 0.7, 0.45)
  B.dz('szum', 1.2, 0.5)
  B.dz('uderzenie', ZAM, 0.9)
  B.dz('uderzenie', ALARM + 0.22, 1)
  B.dz('lampka', ALARM, 0.9)
  B.dz('pokrywa', cho + 0.1, 0.55)

  // ═════ 2. Co mówi komunikat; czujnik patrzy w puste miejsce między ścianką a taśmą ═════
  const s2 = S(2)
  const brk = T(2, 'brak')
  const czu = T(2, 'czujnik')
  const nie = T(2, 'nie')
  lotMenu(B, [{ od: s2, e: ALERT_OUT }], brk - 0.1, { tlo: CZERW, przed: 0.08, krag: { p: PION, dl: 0.36 } })
  B.dz('szum', s2, 0.4)
  B.dz('dotyk', T(2, 'komunikat'), 0.6)

  // jeden długi lot przez sceny 2–5
  const s3 = S(3)
  const rol = T(3, 'rolkę')
  const gil = T(3, 'gilzę')
  const sci = T(3, 'ścianki')
  const pce = T(4, 'przeciągnij')
  const pod = T(4, 'pod')
  const tuz = T(4, 'tuż')
  const tyl = T(4, 'tylko')
  const naw = T(5, 'nawiń')
  const kil = T(5, 'kilka')
  const opu = T(5, 'opuść')
  const zab = T(5, 'zablokuje') + 0.1
  const s6 = S(6)
  const threading = nawlekanie({ rol, gil, sci, pce, pod: pod + 0.1, gora: tuz + 0.1, naw: naw + 0.5, obr: kil - 0.1, nap: opu - 0.04, opu, zab })
  const ZNIK = brk - 0.14
  const SC = SCIANA + 2.4 // wolne miejsce przy ściance
  const k3: Kl[] = [
    { t: ZNIK - 0.1, az: 26, el: 8, d: 78 * F, cel: [XC, 22.4, 7], fov: 28 },
    { t: czu - 0.05, az: 33, el: 8, d: 72 * F, cel: [XC, 22.2, 7.4], fov: 28 },
    { t: czu + 0.62, az: 20, el: 7, d: 33, cel: [SC, 20.2, 19.2], fov: 28 },
    { t: s3 - 0.1, az: 12, el: 6, d: 29, cel: [SC - 0.3, 20, 19.6], fov: 28 },
    { t: T(3, 'głowicę') + 0.2, az: 55, el: 9, d: 48 * F, cel: [XC + 1.4, 20.4, 12], fov: 28 },
    { t: gil + 0.1, az: 40, el: 14, d: 58 * F, cel: [XC + 2.4, 22.6, 9], fov: 28 },
    { t: sci + 0.1, az: 17, el: 16, d: 46 * F, cel: [XC - 0.4, 22.8, 11], fov: 28 },
    { t: pce, az: 34, el: 12, d: 42 * F, cel: [XC, 22, 9], fov: 28 },
    { t: pod + 0.1, az: 62, el: 5, d: 36, cel: [XC + 1, 17.6, 12.5], fov: 28 },
    { t: tuz, az: 42, el: 9, d: 36, cel: [XC, 18.6, 17], fov: 28 },
    { t: tyl, az: 13, el: 9, d: 25, cel: [SC, 19.6, 19.6], fov: 28 },
    { t: S(5) - 0.3, az: 4, el: 8, d: 19.5, cel: [SC - 0.6, 19.6, 20], fov: 28 },
    { t: naw + 0.5, az: 24, el: 12, d: 31 * F, cel: [XC, 23.6, 15], fov: 28 },
    { t: opu - 0.1, az: 36, el: 10, d: 31 * F, cel: [XC, 23, 15.5], fov: 28 },
    { t: zab - 0.05, az: 58, el: 8, d: 41 * F, cel: [XC + 2, 18, 15.5], fov: 28 },
    { t: zab + 0.15, az: 57, el: 8, d: 41 * F, cel: [XC + 2, 18, 15.5], fov: 28 },
    { t: s6 - 0.02, az: 8, el: 2, d: 5.6, cel: PION, fov: 28 },
  ]
  // stara taśma zjeżdża z trzpieni w całości, zanim wjedzie nowa rolka
  const ZDJ = s3 + 0.52
  const KZD = rol - 0.08
  const s2b = haslo({ tx: 'BRAK TAŚMY', ref: lot(czu, k3, { dryf: 0 }), szer: 0.74, gl: 30 })
  B.ujecie({
    od: ZNIK,
    krag: { p: [0, 60, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      wnetrze(d)
      if (t < rol - 0.16) {
        const o = k(t, s3 + 0.14, s3 + 0.6, IO)
        otwarta(d, o)
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, LUKA + 44 * k(t, ZDJ, KZD, IN))
        s2b(d, c, oknoSlowa(t, brk + 0.12, czu - 0.02), CZERW)
      } else threading(d, t)
      const cz = t < s3 + 0.1 ? 1 : 0
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#F6D9D6', cz * k(t, nie, nie + 0.2) * (1 - k(t, s3 - 0.2, s3 + 0.1))) }) }
    },
  })
  B.napis('czujnik jej nie widzi', czu + 0.08, s3 - 0.1)
  // wolne miejsce między ścianką a brzegiem taśmy (na pionowym odcinku przed głowicą) świeci na czerwono
  B.N.push({
    od: czu,
    doo: s3 + 0.1,
    el: (t, c) => {
      const we = k(t, czu + 0.34, czu + 0.62, OUT)
      const x = [SCIANA + 0.1, KAL_X + LUKA - 0.06]
      const y = [17.4, lerp(17.4, 24.4, we)]
      const p = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map(([a, b]) => naEkran(c, [a, b, 21.45]).map((v) => v.toFixed(1)).join(' '))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: we > 0 ? lerp(0.5, 0.8, bl(t)) * (1 - k(t, s3 - 0.1, s3 + 0.06)) : 0 }}>
          <path d={`M${p.join('L')}Z`} fill={CZERW} />
        </svg>
      )
    },
  })
  B.podpis('taśma za daleko od ścianki', [KAL_X + LUKA / 2 - 0.5, 19, 21.45], nie - 0.1, s3 - 0.1, -230, 240)
  B.podpis('rolka', [KAL_X + 6.4 + W, 29.4, 1.6], rol + 0.4, T(3, 'do') - 0.24, 250, -130)
  B.podpis('pusta gilza', [KAL_X + 6.6 + W, 23.4, 10.8], gil + 0.36, T(3, 'do') - 0.24, 330, 190)
  B.napis('do samej ścianki', T(3, 'do') - 0.1, S(4) + 0.05)
  B.napis('tuż przy ściance', tuz - 0.02, S(5) - 0.1)
  B.napis('kilka obrotów', kil - 0.05, opu + 0.1)
  B.dz('szum', ZNIK + 0.04, 0.4)
  B.dz('lampka', brk, 0.8)
  B.dz('lampka', nie, 0.9)
  B.dz('wysun', ZDJ + 0.24, 0.6)
  B.dz('dzwignia', s3 + 0.42, 0.7)
  B.dz('nasun', rol + 0.24, 0.6)
  B.dz('nasun', gil + 0.24, 0.6)
  B.dz('uderzenie', sci + 0.1, 0.8)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod + 0.2, 0.5)
  B.dz('wysun', naw + 0.3, 0.4)
  B.dz('pokretlo', kil, 0.5)
  B.dz('napiecie', opu - 0.04, 0.9)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.6)
  B.dz('szum', s6 - 0.1, 0.5)

  // ═════ 6. Kalibracja: Menu › Print › Sensors › Manual Calibration ═════
  const s7 = S(7)
  const s8 = S(8)
  const s9 = S(9)
  const men = T(6, 'menu')
  const pri = T(6, 'druk')
  const sen = T(6, 'czujniki')
  const man = T(6, 'ręczna')
  const kal = T(6, 'kalibracja')
  const dal = T(6, 'dalej')
  // z czerni taśmy wychodzi czarny panel alertu na ekranie drukarki
  const k6: Kl[] = [
    { t: s6 - 0.02, az: 0, el: 1, d: 6.6, cel: naEkranie(240, 210), fov: 27 },
    { t: T(6, 'zostaje') + 0.1, az: -12, el: 5, d: 34, cel: [EKR.x + 0.8, EKR.y - 2, EKR_Z], fov: 27 },
    { t: T(6, 'skalibruj') + 0.2, az: -4, el: 5, d: 30, cel: [EKR.x + 0.3, EKR.y - 2.3, EKR_Z], fov: 27 },
    { t: men, az: 0, el: 4, d: 13, cel: naEkranie(80, 790), fov: 27 },
  ]
  B.ujecie({
    od: s6,
    poza: (d, t) => {
      const c = lot(t, k6)
      const al = t < T(6, 'skalibruj') - 0.05
      panel(d, al ? st0 : ['g', null, null, null, null])
      d.pokaz(al ? ALERT_OUT : { e: 'home', stan: 'idle' })
      return { kadr: c, ust: al ? czerwono(cien(c)) : jasno(cien(c)) }
    },
  })
  B.dz('dotyk', T(6, 'skalibruj') - 0.05, 0.8)
  lotMenu(
    B,
    [
      { od: men + 0.02, e: { e: 'druk' }, tr: sen, traf: 2, r: R_EK(WIERSZ(2)[1] + 38) },
      { od: sen + 0.26, e: { e: 'druk', sensory: 1 }, tr: man, traf: 3, r: R_EK(WIERSZ(3)[1] + 38) },
      { od: man + 0.24, e: { e: 'kal' }, tr: kal + 0.3, traf: true, r: 2 * R_EK(GUZIK[1] + 42) },
    ],
    s7,
    { talia: { od: kal + 0.62, kon: dal + 0.9 } }
  )
  B.sciezka([['Print', pri - 0.06], ['Sensors', sen - 0.06], ['Manual Calibration', man - 0.06]], s7 - 0.06)

  // ═════ 7. Bez taśmy: Print Type na Direct Thermal ═════
  const bez = T(7, 'bez')
  const zmi = T(7, 'zmień')
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 30, el: 12, d: 72 * F, cel: [XC + 1, 20.5, 7], fov: 28 },
    { t: bez, az: 42, el: 11, d: 62 * F, cel: [XC + 2, 20.5, 8], fov: 28 },
    { t: zmi, az: 50, el: 11, d: 58 * F, cel: [XC + 2, 20, 9], fov: 28 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: [0, 60, 0], dl: 0.36 },
    poza: (d, t) => {
      wnetrze(d)
      const w = k(t, bez - 0.12, bez + 0.5, IN)
      const o = k(t, s7 + 0.1, s7 + 0.5, IO)
      otwarta(d, o * (1 - k(t, bez + 0.4, bez + 0.62, IN)))
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, 46 * w)
      }
      const c = lot(t, k7)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('druk bez taśmy', bez - 0.04, zmi - 0.06)
  B.dz('wysun', bez + 0.1, 0.6)
  lotMenu(B, [{ od: zmi, e: (t) => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Print Type', op: ['Thermal Transfer', 'Direct Thermal'], wyb: t < T(7, 'termiczny') + 0.12 ? 0 : 1 }), tr: T(7, 'termiczny'), traf: 1 }], s8 + 0.3, { krag: { p: [XC, 16.4, 20.6], dl: 0.36 } })
  B.sciezka([['Print', zmi], ['Print Quality', zmi + 0.14], ['Print Type', T(7, 'rodzaj')]], s8 - 0.08)
  B.dz('szum', zmi, 0.4)

  // ═════ 8. Ribbon In: karta odwraca się z czerwonej na żółtą ═════
  const rin = T(8, 'ribbon')
  const ODW = T(8, 'odwrotna')
  const obr = (t: number) => Math.PI * k(t, rin - 0.1, rin + 0.5, IO)
  B.ujecie({
    od: s8 - 0.06,
    krag: { p: [0, 60, 0], dl: 0.34 },
    poza: (d, t) => {
      d.obudowa(false)
      for (const g of [d.mech, d.glowica, d.belka, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.trzpienie, d.napinacz]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      const a = obr(t)
      const zz = 5 * Math.sin(a)
      if (a < Math.PI / 2) d.plansza(0, ALERT_OUT, [0, 60, zz], [0, a, 0], 1.15)
      else d.plansza(1, ALERT_IN, [0, 60, zz], [0, a - Math.PI, 0], 1.15)
      const kk: Kl[] = [
        { t: s8, az: 8, el: 1, d: 54, cel: [0, 60, 0], fov: 28, dy: 0.05 },
        { t: T(8, 'tryb'), az: -5, el: 1, d: 58, cel: [0, 60, 0], fov: 28, dy: 0.05 },
      ]
      return { kadr: lot(t, kk, { dryf: 0.5 }), ust: jasno({ tlo: miesz(CZERW, ZOLTE, k(a, 1.3, 1.85, (v) => v)), podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
    },
  })
  B.napis('odwrotna sytuacja', ODW - 0.04, T(8, 'tryb') - 0.1, { x: 1560, y: 560 })
  B.dz('szum', s8, 0.4)
  B.dz('nasun', rin + 0.16, 0.8)
  B.dz('uderzenie', rin + 0.3, 0.7)

  // ═════ 8b. Wyjmij taśmę ═════
  const tra = T(8, 'tryb') - 0.08
  const jes = T(8, 'taśma')
  const wyj = T(8, 'wyjmij')
  const k8b: Kl[] = [
    { t: tra - 0.1, az: 22, el: 9, d: 76 * F, cel: [XC, 21.4, 5], fov: 28 },
    { t: jes, az: 36, el: 11, d: 60 * F, cel: [XC + 0.6, 21.2, 8], fov: 28 },
    { t: wyj, az: 46, el: 12, d: 58 * F, cel: [XC + 2.4, 21, 8], fov: 28 },
    { t: s9 + 0.2, az: 50, el: 12, d: 64 * F, cel: [XC + 3.4, 20.4, 8], fov: 28 },
  ]
  B.ujecie({
    od: tra,
    krag: { p: [0, 60, 0], dl: 0.38 },
    poza: (d, t) => {
      wnetrze(d)
      const o = k(t, wyj - 0.2, wyj + 0.12, IO)
      const w = k(t, wyj + 0.02, wyj + 0.62, IN)
      otwarta(d, o)
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, 46 * w)
      }
      const c = lot(t, k8b)
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false, cien: 0.3 }) }
    },
  })
  B.napis('tryb bez taśmy', T(8, 'tryb') - 0.04, jes - 0.1)
  B.napis('taśma założona', jes - 0.04, wyj - 0.06)
  B.napis('wyjmij ją', wyj - 0.02, s9 - 0.1)
  B.dz('szum', tra + 0.04, 0.4)
  B.dz('dzwignia', wyj - 0.06, 0.6)
  B.dz('wysun', wyj + 0.2, 0.7)

  // ═════ 9. Zielono: druk ═════
  const sta = T(9, 'status')
  const zie = T(9, 'zielono')
  const got = T(9, 'możesz')
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const L0 = LED(0)
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -12, el: 5, d: 9.6, cel: [L0[0] + 0.9, L0[1] - 0.2, L0[2]], fov: 27 },
    { t: zie, az: -2, el: 5, d: 13.4, cel: [L0[0] + 1.6, L0[1] - 0.6, L0[2]], fov: 27 },
    { t: got + 0.1, az: 12, el: 5, d: 120 * F, cel: [W / 2, 25.6, 0], fov: 28 },
    { t: s10 - 0.12, az: 4, el: 5, d: 116 * F, cel: [W / 2, 25.6, 0], fov: 28 },
    { t: s10 + 0.3, az: -8, el: 5, d: 30, cel: [EKR.x + 0.5, EKR.y - 1.4, EKR_Z], fov: 27 },
    { t: zgl + 0.1, az: 2, el: 4, d: 26, cel: [EKR.x + 0.5, EKR.y - 1.6, EKR_Z], fov: 27 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.5, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k9)
    const zle = t > s10 + 0.02
    panel(d, zle ? st0 : ['g', null, null, null, null])
    d.pokaz(zle ? ALERT_OUT : { e: 'home', stan: 'idle' })
    const p = bieg(t, got - 0.1, s10 - 0.2, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(15, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, got - 0.02, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.02, got + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: [XC + 1, 20, 12], dl: 0.36, przed: 0.06 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: zie - 0.06, krag: { p: L0, dl: 0.42 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, 1), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) } } })
  B.podpis('STATUS', L0, Math.min(sta, zie) - 0.04, got - 0.3, 230, 240)
  B.dz('szum', s9, 0.4)
  B.dz('lampka', zie, 1)
  B.dz('uderzenie', got + 0.04, 0.9)
  B.dz('druk', got - 0.1, 0.4, { dl: s10 - got - 0.1 })
  B.dz('lampka', s10 + 0.04, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

export const Zt411RibbonOut = utworzFilm('ZT411', tasma)
export const Zt421RibbonOut = utworzFilm('ZT421', tasma)
