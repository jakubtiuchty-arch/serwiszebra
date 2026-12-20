import type { Kadr, V3 } from '../hc100/silnik'
import { naEkran } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, TLO, k, lerp } from '../hc100/wspolne'
import type { StanEkranu } from './ekrany'
import { CZERW, IOQ, PR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { KAL_X, SCIANA, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, bl, haslo, kalibracja111, lotMenu, miesz, NAW_KAT, nawlekanie, odlec, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Ribbon Out” (ZT231) i migająca SUPPLIES (ZT111): drukarka nie widzi taśmy barwiącej.
// Motyw: czarna taśma prowadzi kamerę. Jedziemy wzdłuż niej, widać wolne miejsce przy ściance, zasłania kadr i otwiera następną scenę.
// Taśma nigdy nie mruga ani nie znika: przesuwa się i schodzi z trzpieni jak prawdziwa.

/** pionowy odcinek taśmy przed głowicą: tu kamera wpada w czerń */
const PION: V3 = [2.1, 18, 19.4]
const ALERT_OUT: StanEkranu = { e: 'alert', tyt: 'Ribbon Out', l: ['Ribbon is out.', 'Replace the ribbon.'], kol: 'r' }
const ALERT_IN: StanEkranu = { e: 'alert', tyt: 'Ribbon In', l: ['Ribbon was detected in', 'Direct Thermal mode.', 'Remove the ribbon.'], kol: 'y' }

/** źle założona taśma: tyle cm brakuje jej do ścianki, przy której patrzy czujnik */
const LUKA = 2.6

/** mechanizm bez obudowy, ze ścianką; bez rolki etykiet */
const wnetrze = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.rolka.visible = d.wieszak.visible = false
  d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
  d.rolka.visible = d.wieszak.visible = false
}

const tasma = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H

  // ═════ 1. Jazda po taśmie, obudowa zamyka się wokół niej, alarm ═════
  const ala = z ? T(1, 'miga') : T(1, 'pokazuje')
  const cho = T(1, 'chociaż')
  const tas = T(1, 'taśma')
  const ZAM = ala - 0.3 // części wpadają na miejsce
  const ALARM = z ? T(1, 'czerwona') - 0.05 : T(1, 'ribbon') - 0.1
  const st0: St[] = ['r', null, null, 'r', null]
  const mig = (t: number, kol: 'r' | 'y' = 'r'): St[] => [kol, null, null, bl(t) > 0.5 ? kol : null, null]
  const k1: Kl[] = [
    { t: 0, az: 64, el: 24, d: 9, cel: [2.2, 22.2, 1.2], fov: 34 },
    { t: 0.55, az: 66, el: 10, d: 10, cel: [2.2, 14.6, 8.6], fov: 34 },
    { t: 1.05, az: 44, el: 8, d: 11, cel: [2.2, 13.6, 17], fov: 34 },
    { t: 1.5, az: 22, el: 6, d: 22, cel: [1.6, 18.2, 17], fov: 30 },
    { t: ZAM, az: 10, el: 5, d: 92, cel: [0, 20, 2], fov: 28 },
    { t: ALARM + 0.1, az: -5, el: 5, d: 108, cel: [0, 23.4, 0], fov: 28 },
    { t: cho - 0.05, az: -10, el: 5, d: 104, cel: [0, 23.4, 0], fov: 28 },
    { t: tas + 0.1, az: 34, el: 11, d: 86, cel: [2, 18.6, 2], fov: 28 },
    { t: S(2) - 0.5, az: 50, el: 13, d: 56, cel: [2.4, 18.2, 5], fov: 28 },
    { t: S(2) + 0.3, az: 54, el: 12, d: 52, cel: [2.4, 18.2, 6], fov: 28 },
  ]
  const ref1 = lot(ALARM + 0.35, k1, { dryf: 0 })
  const s1 = haslo({ tx: z ? 'SUPPLIES' : 'RIBBON OUT', ref: ref1, szer: 0.8 })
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
      panel(d, z ? mig(t) : st0)
      d.pokaz(ALERT_OUT)
    }
    s1(d, c, oknoSlowa(t, ALARM + 0.22, cho + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.22, ALARM + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(LEWE, PR, k(t, 0.6, 1.8)), podloga: t > 1.1 }) } } })
  B.ujecie({ od: ALARM, krag: { p: z ? LED(3) : H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.podpis('taśma jest', PION, T(1, 'jest') - 0.1, S(2) - 0.08, 380, -250)
  B.dz('wysun', 0.18, 0.5)
  B.dz('marszcz', 0.7, 0.45)
  B.dz('szum', 1.2, 0.5)
  B.dz('uderzenie', ZAM, 0.9)
  B.dz('uderzenie', ALARM + 0.22, 1)
  B.dz('lampka', ALARM, 0.9)
  B.dz('pokrywa', cho + 0.1, 0.55)
  if (z) for (const x of [4, 5]) B.dz('lampka', x + 0.02, 0.5)

  // ═════ 2. Co mówi komunikat; czujnik patrzy w puste miejsce między ścianką a taśmą ═════
  const s2 = S(2)
  const brk = T(2, 'brak')
  const czu = T(2, 'czujnik')
  const nie = T(2, 'nie')
  if (z) {
    const mi = T(2, 'miga')
    const k2: Kl[] = [
      { t: s2 - 0.15, az: -24, el: 8, d: 10, cel: [-7.4, 25.4, 20.5], fov: 27 },
      { t: T(2, 'czwarta') + 0.1, az: -4, el: 4, d: 13, cel: [-8.2, 25.0, 20.5], fov: 27 },
      { t: brk, az: 7, el: 4, d: 14.6, cel: [-8.1, 24.9, 20.5], fov: 27 },
    ]
    B.ujecie({
      od: s2 - 0.08,
      krag: { p: PION, dl: 0.36 },
      poza: (d, t) => {
        const b = bl(t)
        panel(d, mig(t))
        const c = lot(t, k2)
        return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, b), kluczSila: lerp(0.5, 1.9, b), niebo: lerp(0.6, 1.5, b), otoczenie: lerp(0.28, 0.5, b) }) }
      },
    })
    B.C.push({ od: T(2, 'czwarta') - 0.1, doo: brk - 0.26, do_: 3 })
    B.podpis('SUPPLIES', LED(3), T(2, 'czwarta') + 0.02, brk - 0.26, 250, -250)
    B.dz('szum', s2, 0.4)
    for (const x of [7, 8]) B.dz('lampka', x + 0.02, 0.9)
    void mi
  } else {
    lotMenu(B, [{ od: s2, e: ALERT_OUT }], brk - 0.1, { tlo: CZERW, przed: 0.08, krag: { p: PION, dl: 0.36 } })
    B.dz('szum', s2, 0.4)
    B.dz('dotyk', T(2, 'komunikat'), 0.6)
  }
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
  const k3: Kl[] = [
    { t: ZNIK - 0.1, az: 26, el: 8, d: 68, cel: [1.4, 21.4, 6], fov: 28 },
    { t: czu - 0.05, az: 33, el: 8, d: 63, cel: [1.4, 21.2, 6.4], fov: 28 },
    { t: czu + 0.62, az: 20, el: 7, d: 29, cel: [0.1, 18, 16.4], fov: 28 },
    { t: s3 - 0.1, az: 12, el: 6, d: 25, cel: [-0.3, 17.8, 17], fov: 28 },
    { t: T(3, 'głowicę') + 0.2, az: 55, el: 9, d: 42, cel: [2.6, 17.4, 11], fov: 28 },
    { t: gil + 0.1, az: 40, el: 14, d: 52, cel: [4, 18.8, 9], fov: 28 },
    { t: sci + 0.1, az: 17, el: 16, d: 40, cel: [2.0, 18.9, 11], fov: 28 },
    { t: pce, az: 34, el: 12, d: 36, cel: [2.4, 18.6, 8], fov: 28 },
    { t: pod + 0.1, az: 62, el: 5, d: 32, cel: [2.6, 15, 10.5], fov: 28 },
    { t: tuz, az: 42, el: 9, d: 32, cel: [2.2, 16, 15], fov: 28 },
    { t: tyl, az: 13, el: 9, d: 22, cel: [-0.9, 17.2, 17], fov: 28 },
    { t: S(5) - 0.3, az: 4, el: 8, d: 17, cel: [-1.6, 17.2, 17.4], fov: 28 },
    { t: naw + 0.5, az: 24, el: 12, d: 27, cel: [2.2, 19.8, 13.6], fov: 28 },
    { t: opu - 0.1, az: 36, el: 10, d: 27, cel: [2.4, 19.4, 14], fov: 28 },
    { t: zab - 0.05, az: 58, el: 8, d: 36, cel: [3.6, 15.4, 14], fov: 28 },
    { t: zab + 0.15, az: 57, el: 8, d: 36, cel: [3.6, 15.4, 14], fov: 28 },
    { t: s6 - 0.02, az: 8, el: 2, d: 5.2, cel: [2.1, 18.2, 19.5], fov: 28 },
  ]
  // stara taśma zjeżdża z trzpieni w całości, zanim wjedzie nowa rolka
  const ZDJ = s3 + 0.52
  const KZD = rol - 0.08
  const s2b = haslo({ tx: 'BRAK TAŚMY', ref: lot(czu, k3, { dryf: 0 }), szer: 0.74, gora: 27.6, gl: 26 })
  B.ujecie({
    od: ZNIK,
    krag: { p: z ? LED(3) : [0, 60, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      wnetrze(d)
      if (t < rol - 0.16) {
        const o = k(t, s3 + 0.14, s3 + 0.6, IO)
        otwarta(d, 0.72 * o)
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, LUKA + 44 * k(t, ZDJ, KZD, IN))
        s2b(d, c, oknoSlowa(t, brk + 0.12, czu - 0.02), CZERW)
      } else threading(d, t)
      const cz = t < s3 + 0.1 ? 1 : 0
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: miesz(TLO, '#F6D9D6', cz * k(t, nie, nie + 0.2) * (1 - k(t, s3 - 0.2, s3 + 0.1))) }) }
    },
  })
  B.napis('czujnik jej nie widzi', czu + 0.08, s3 - 0.1)
  // wolne miejsce między ścianką a brzegiem taśmy świeci na czerwono
  B.N.push({
    od: czu,
    doo: s3 + 0.1,
    el: (t, c) => {
      const we = k(t, czu + 0.34, czu + 0.62, OUT)
      const x = [SCIANA + 0.1, KAL_X + LUKA - 0.06]
      const y = [13.2, lerp(13.2, 21.4, we)]
      const p = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]].map(([a, b]) => naEkran(c, [a, b, 19.3]).map((v) => v.toFixed(1)).join(' '))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: we > 0 ? lerp(0.5, 0.8, bl(t)) * (1 - k(t, s3 - 0.1, s3 + 0.06)) : 0 }}>
          <path d={`M${p.join('L')}Z`} fill={CZERW} />
        </svg>
      )
    },
  })
  B.podpis('taśma za daleko od ścianki', [KAL_X + LUKA / 2 - 0.5, 16.6, 19.3], nie - 0.1, s3 - 0.1, -230, 240)
  B.podpis('rolka', [8.4, 24.2, 4.2], rol + 0.4, T(3, 'do') - 0.24, 250, -130)
  B.podpis('pusta gilza', [9.4, 20, 12.2], gil + 0.36, T(3, 'do') - 0.24, 330, 190)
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

  // ═════ 6–7. Kalibracja ═════
  const s7 = S(7)
  const s8 = S(8)
  const s9 = S(9)
  if (z) {
    const prz = T(6, 'przytrzymaj')
    const HOLD = T(6, 'anulowania')
    const PUSC = HOLD + 2
    const K = { a: PUSC + 0.12, b: s8 + 0.12, pod: T(7, 'podkład'), z1: T(7, 'bok') + 0.2, n1: T(7, 'potem') - 0.02, o2: T(7, 'etykieta') - 0.06, etk: T(7, 'taśma', 2), z2: T(7, 'zamknij') + 0.1, n2: T(7, 'pauzę') }
    const k6: Kl[] = [
      { t: s6 - 0.02, az: -16, el: 6, d: 9, cel: [-7.6, 25.6, 20.5], fov: 27 },
      { t: T(6, 'skalibruj'), az: -4, el: 5, d: 15, cel: [-8.3, 24.8, 20.5], fov: 27 },
      { t: prz, az: 4, el: 7, d: 19.4, cel: [-8.45, 23.9, 20.6], fov: 27 },
      { t: PUSC, az: -2, el: 5, d: 18, cel: [-8.45, 23.9, 20.6], fov: 27 },
      { t: K.a + 0.5, az: -3, el: 5, d: 21, cel: [-8.45, 24.1, 20.6], fov: 27 },
      { t: s8 - 0.4, az: 3, el: 5, d: 20, cel: [-8.45, 24.1, 20.6], fov: 27 },
      { t: s8 + 0.2, az: -6, el: 4, d: 12, cel: [-7.7, 25.2, 20.5], fov: 27 },
    ]
    const { podzial } = { podzial: (t: number) => k(t, K.a, K.a + 0.42) * (1 - k(t, K.b - 0.32, K.b, IOQ)) }
    const stK = (t: number): St[] => {
      if (t < HOLD) return mig(t)
      if (t < PUSC) return ['r', null, null, null, null]
      if (t < PUSC + 0.24) return ['y', 'y', null, null, null]
      return [null, ((t * 2) % 1) < 0.5 ? 'y' : null, null, null, null]
    }
    const poza6 = (d: Drukarka, t: number) => {
      const c = wBok(lot(t, k6), 0.307 * podzial(t))
      panel(d, stK(t))
      const tr = trzymaj(t, HOLD, PUSC)
      d.wcisnij(0, Math.max(tr, wcis(t, K.n1), wcis(t, K.n2)))
      d.wcisnij(2, tr)
      // przytrzymanie może zacząć się w ciemnej połowie migania, więc jasne tło rozświetla się, a nie przeskakuje w jednej klatce
      const j = k(t, HOLD - 0.1, HOLD + 0.2)
      const b = bl(Math.min(t, HOLD - 0.1))
      const L = (c0: number, c1: number, cj: number) => lerp(lerp(c0, c1, b), cj, j)
      return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz(miesz('#3A0C0A', CZERW, b), TLO, j), cien: lerp(0.5, 0.36, j), kluczSila: L(0.5, 1.9, 1.7), niebo: L(0.6, 1.5, 1.5), otoczenie: L(0.28, 0.5, 0.5) }) }
    }
    B.ujecie({ od: s6, poza: poza6 })
    B.ujecie({ od: prz - 0.1, krag: { p: H.GUZ(1), dl: 0.36 }, poza: poza6 })
    B.R.push({ i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
    B.napis('PAUSE + CANCEL, 2 sekundy', HOLD - 0.3, PUSC + 0.1)
    for (const x of [27]) B.dz('lampka', x + 0.02, 0.9)
    B.dz('guziki', HOLD, 1)
    B.dz('lampka', PUSC, 0.8)
    kalibracja111(B, K, { tasma: { bok: T(7, 'odsunięta') - 0.16 } })
    B.napis('sam podkład, taśma na bok', K.pod - 0.5, K.z1 + 0.1, { x: 590, rozm: 50 })
    B.napis('etykieta, taśma na miejscu', K.etk - 0.4, K.z2 - 0.1, { x: 590, rozm: 50 })
    B.napis('PAUSE', K.n1 - 0.16, K.n1 + 0.5, { x: 1550, rozm: 50 })
    B.napis('PAUSE', K.n2 - 0.4, K.n2 + 0.5, { x: 1550, rozm: 50 })

    // ═════ 8. SUPPLIES miga na żółto ═════
    const k8: Kl[] = [
      { t: s8 - 0.1, az: -10, el: 5, d: 10, cel: [-7.2, 25.5, 20.5], fov: 27 },
      { t: T(8, 'żółto') + 0.2, az: 2, el: 4, d: 13.4, cel: [-8, 25, 20.5], fov: 27 },
      { t: T(8, 'drukarka'), az: 8, el: 4, d: 14, cel: [-8, 25, 20.5], fov: 27 },
    ]
    B.ujecie({
      od: s8,
      krag: { p: LED(3), dl: 0.36 },
      poza: (d, t) => {
        const b = bl(t)
        panel(d, mig(t, 'y'))
        const c = lot(t, k8)
        return { kadr: c, ust: zalane(miesz('#4A3608', ZOLTE, b), { ...cien(c), kluczSila: lerp(0.5, 1.9, b), niebo: lerp(0.6, 1.5, b), otoczenie: lerp(0.28, 0.5, b) }) }
      },
    })
    B.podpis('miga na żółto', LED(3), T(8, 'na') - 0.06, T(8, 'drukarka') - 0.16, 240, -260)
    B.dz('szum', s8, 0.4)
    B.dz('lampka', Math.ceil(s8 + 0.3) + 0.02, 0.9)
  } else {
    const men = T(6, 'menu')
    const pri = T(6, 'druk')
    const sen = T(6, 'czujniki')
    const man = T(6, 'ręczna')
    const dal = T(6, 'dalej')
    // z czerni taśmy wychodzi czarny panel alertu na ekranie drukarki
    const k6: Kl[] = [
      { t: s6 - 0.02, az: 0, el: 1, d: 6, cel: [-8.33, 21.4, 21.1], fov: 27 },
      { t: T(6, 'zostaje') + 0.1, az: -12, el: 5, d: 30, cel: [-7.6, 19.6, 21], fov: 27 },
      { t: T(6, 'skalibruj') + 0.2, az: -4, el: 5, d: 26, cel: [-8.1, 19.2, 21], fov: 27 },
      { t: men, az: 0, el: 4, d: 12, cel: [-8.9, 17, 21.2], fov: 27 },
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
        { od: men + 0.02, e: { e: 'menu' }, tr: pri, traf: 2, r: -0.9 },
        { od: pri + 0.26, e: { e: 'menu', sensory: true }, tr: sen, traf: 3, r: -0.6 },
        { od: sen + 0.26, e: { e: 'kal' }, tr: man + 0.1, traf: true, r: -8.4 },
      ],
      s7,
      { talia: { od: T(6, 'kalibracja') + 0.36, kon: dal + 0.9 } }
    )
    B.sciezka([['Print', pri - 0.06], ['Sensors', sen - 0.06], ['Manual Calibration', man - 0.06]], s7 - 0.06)

    // ═════ 7. Bez taśmy: Print Type na Direct Thermal ═════
    const bez = T(7, 'bez')
    const zmi = T(7, 'zmień')
    const k7: Kl[] = [
      { t: s7 - 0.1, az: 30, el: 12, d: 62, cel: [3, 18, 7], fov: 28 },
      { t: bez, az: 42, el: 11, d: 54, cel: [4, 18, 8], fov: 28 },
      { t: zmi, az: 50, el: 11, d: 50, cel: [4, 17.6, 9], fov: 28 },
    ]
    B.ujecie({
      od: s7,
      krag: { p: [0, 60, 0], dl: 0.36 },
      poza: (d, t) => {
        wnetrze(d)
        const w = k(t, bez - 0.12, bez + 0.5, IN)
        otwarta(d, 0.72 * k(t, s7 + 0.1, s7 + 0.5, IO) * (1 - k(t, bez + 0.4, bez + 0.62, IN)))
        if (w < 1) {
          d.barwiaca({ kat: NAW_KAT * k(t, s7 + 0.1, s7 + 0.5, IO) })
          przesunTasme(d, 46 * w)
        }
        const c = lot(t, k7)
        return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
    B.napis('druk bez taśmy', bez - 0.04, zmi - 0.06)
    B.dz('wysun', bez + 0.1, 0.6)
    lotMenu(B, [{ od: zmi, e: (t) => ({ e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Print Type', op: ['Thermal Transfer', 'Direct Thermal'], wyb: t < T(7, 'termiczny') + 0.12 ? 0 : 1 }), tr: T(7, 'termiczny'), traf: 1 }], s8 + 0.3, { krag: { p: [2, 13, 17], dl: 0.36 } })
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
        for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
        d.tasma.g.visible = d.wydruk.g.visible = false
        const a = obr(t)
        const zz = 5 * Math.sin(a)
        if (a < Math.PI / 2) d.plansza(0, ALERT_OUT, [0, 60, zz], [0, a, 0], 1.15)
        else d.plansza(1, ALERT_IN, [0, 60, zz], [0, a - Math.PI, 0], 1.15)
        const kk: Kl[] = [
          { t: s8, az: 8, el: 1, d: 52, cel: [0, 60, 0], fov: 28, dy: 0.05 },
          { t: T(8, 'tryb'), az: -5, el: 1, d: 56, cel: [0, 60, 0], fov: 28, dy: 0.05 },
        ]
        return { kadr: lot(t, kk, { dryf: 0.5 }), ust: jasno({ tlo: miesz(CZERW, ZOLTE, k(a, 1.3, 1.85, (v) => v)), podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
      },
    })
    B.napis('odwrotna sytuacja', ODW - 0.04, T(8, 'tryb') - 0.1, { x: 1560, y: 560 })
    B.dz('szum', s8, 0.4)
    B.dz('nasun', rin + 0.16, 0.8)
    B.dz('uderzenie', rin + 0.3, 0.7)
  }

  // ═════ 8b. Wyjmij taśmę ═════
  const tra = z ? T(8, 'drukarka') - 0.12 : T(8, 'tryb') - 0.08
  const jes = T(8, 'taśma')
  const wyj = T(8, 'wyjmij')
  const k8b: Kl[] = [
    { t: tra - 0.1, az: 22, el: 9, d: 66, cel: [1.4, 18.6, 5], fov: 28 },
    { t: jes, az: 36, el: 11, d: 52, cel: [2, 18.4, 8], fov: 28 },
    { t: wyj, az: 46, el: 12, d: 50, cel: [4, 18.2, 8], fov: 28 },
    { t: s9 + 0.2, az: 50, el: 12, d: 56, cel: [5, 17.6, 8], fov: 28 },
  ]
  B.ujecie({
    od: tra,
    krag: { p: z ? LED(3) : [0, 60, 0], dl: 0.38 },
    poza: (d, t) => {
      wnetrze(d)
      const o = k(t, wyj - 0.2, wyj + 0.12, IO)
      const w = k(t, wyj + 0.02, wyj + 0.62, IN)
      otwarta(d, 0.72 * o)
      if (w < 1) {
        d.barwiaca({ kat: NAW_KAT * o })
        przesunTasme(d, 46 * w)
      }
      const c = lot(t, k8b)
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false, cien: 0.3 }) }
    },
  })
  B.napis('tryb bez taśmy', T(8, z ? 'bez' : 'tryb') - 0.04, jes - 0.1)
  B.napis('taśma założona', jes - 0.04, wyj - 0.06)
  B.napis('wyjmij ją', wyj - 0.02, s9 - 0.1)
  B.dz('szum', tra + 0.04, 0.4)
  B.dz('dzwignia', wyj - 0.06, 0.6)
  B.dz('wysun', wyj + 0.2, 0.7)

  // ═════ 9. Zielono: druk ═════
  const sta = T(9, 'status')
  const zie = T(9, z ? 'zielony' : 'zielono')
  const got = z ? T(9, 'gotowe') : T(9, 'możesz')
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const k9: Kl[] = [
    { t: s9 - 0.1, az: -12, el: 5, d: 8.6, cel: [-10.4, 25.7, 20.5], fov: 27 },
    { t: zie, az: -2, el: 5, d: 12, cel: [-9.6, 25.2, 20.5], fov: 27 },
    { t: got + 0.1, az: 12, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: s10 - 0.12, az: 4, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
    { t: s10 + 0.3, az: -8, el: 5, d: z ? 13 : 26, cel: z ? [-8.4, 25.2, 20.5] : [-8.1, 20.4, 21], fov: 27 },
    { t: zgl + 0.1, az: 2, el: 4, d: z ? 11 : 22, cel: z ? [-8.4, 25.2, 20.5] : [-8.1, 20.2, 21], fov: 27 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.5, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k9)
    const zle = t > s10 + 0.02
    panel(d, zle ? (z ? mig(t) : st0) : ['g', null, null, null, null])
    d.pokaz(zle ? ALERT_OUT : { e: 'home', stan: 'idle' })
    const p = bieg(t, got - 0.1, s10 - 0.2, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(15, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    s9w(d, c, oknoSlowa(t, got - 0.02, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.02, got + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: [3, 17, 10], dl: 0.36, przed: 0.06 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: zie - 0.06, krag: { p: LED(0), dl: 0.42 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: s10, krag: { p: z ? LED(3) : H.EKR, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); const b = z ? bl(t) : 1; return { kadr: c, ust: czerwono({ ...cien(c), tlo: miesz('#3A0C0A', CZERW, b), kluczSila: lerp(0.5, 1.9, b), niebo: lerp(0.6, 1.5, b), otoczenie: lerp(0.28, 0.5, b) }) } } })
  B.podpis('STATUS', LED(0), Math.min(sta, zie) - 0.04, got - 0.3, 230, 240)
  B.dz('szum', s9, 0.4)
  B.dz('lampka', zie, 1)
  B.dz('uderzenie', got + 0.04, 0.9)
  B.dz('druk', got - 0.1, 0.4, { dl: s10 - got - 0.1 })
  B.dz('lampka', s10 + 0.04, 0.9)
  if (z) B.napis('czujnik taśmy do sprawdzenia', T(10, 'czujnik') - 0.04, zgl - 0.14)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: z ? LED(3) : H.EKR })
  return q
}

export const Zt231RibbonOut = utworzFilm('ZT231', tasma)
export const Zt111NieWidziTasmy = utworzFilm('ZT111', tasma)
