import { Easing } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { GILZA_T, torTasmy } from './etykiety'
import type { DrukarkaFilm } from './film'
import { KON_G, WYC, owin, pasekKleju, pochyl, samaTasma, sprezyna, tasma, trzpienie, wyciecia } from './gilza'
import { LukStrzalka, lukPokretla, naBarwiacej } from './gilzaNakladki'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa } from './okna'
import { ZIEL, ZOLTE, Zakaz, bry, haslo, kl, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, stan, swiatlo, utworzFilm, wcis, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'

// „Ribbon Out”: skończyła się taśma barwiąca (ZD620t, ZD621t).
// Motyw: koniec taśmy w drodze z dolnej rolki pod głowicę i na górną. Na początku srebrny koniec starej taśmy, w środku filmu klejący
// początek nowej; tą samą drogą, tym samym ruchem. Komunikat na ekranie i pięć diod mówią to samo co srebro na taśmie.
// Wymiana rolek od otwarcia pokrywy do jej zamknięcia to jedno ujęcie. Ruchy taśmy jak w przyjętym filmie ZD230t (ta sama budowa wnętrza).
// Instrukcja ZD621/ZD620: „Detecting a Ribbon Out Condition”, „Loading Zebra Transfer Roll Ribbon”.

const brakTasmy = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const { dol, gora } = H.TRZP
  const RS = 1.0 // promień zużytej, dolnej rolki: sama gilza z ostatnim odcinkiem folii
  const T0 = torTasmy(bry('t'), RS, 2.3) // droga starej taśmy
  /** mechanizm bez klapy: wózek opuszczony, drukarka drukuje */
  const bezKlapy = (d: DrukarkaFilm) => { d.klapa.visible = false }
  /** zaczęty wydruk: tyle etykiety wystaje, gdy skończyła się taśma */
  const WYST = 3.1
  const etyk = (d: DrukarkaFilm, p = 0) => d.etykiety({ posuw: WYST + p, wystaje: WYST + Math.min(p, 8), druk: 'druk' })

  // ═════ 1. Taśma schodzi z rolki, na końcu jest srebrna; czerwone zalanie; ekran: Ribbon Out ═════
  const ZAL = T(1, 'świeci') - 0.12
  const kom = T(1, 'komunikat')
  const rib = T(1, 'ribbon')
  const s2 = S(2)
  const V1 = 11
  const STOP1 = ZAL + 0.1
  const sr1 = (t: number) => T0.druk + 6.2 - V1 * STOP1 + bieg(t, -1, STOP1, V1) - V1 // dokąd doszło srebro (cm toru)
  const nz = nazwaNaStart(B, ZAL)
  const k1a: Kl[] = [
    { t: nz.N - 0.05, az: -70, el: 6, d: 17, cel: [-2.4, dol[1] + 0.6, dol[2] + 1.2], fov: 28 },
    { t: lerp(nz.N, ZAL, 0.55), az: -54, el: 9, d: 27, cel: [-1, dol[1] + 2.4, dol[2] + 2], fov: 28 },
    { t: ZAL + 0.4, az: -40, el: 13, d: 40, cel: [0, dol[1] + 2.8, dol[2] + 1.4], fov: 28 },
  ]
  const srebrna = (d: DrukarkaFilm, s: number, p: number) => {
    d.otworz(1)
    samaTasma(d)
    tasma(d, { rz: RS, rn: 2.3, posuw: p, srebro: s, od: -6.2 })
    wyciecia(d)
    owin(d, RS, 2.3, T0.L, s)
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = lot(t, nz.kad); stan(d, H, 'gotowa', t); etyk(d); nz.rys(d, c, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({
    od: nz.N,
    krag: { p: [0, H.YG * 0.72, 0], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k1a)
      srebrna(d, sr1(t), sr1(t) + 30)
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: [0, 25, -6], cienR: 14 }) }
    },
  })
  // jedno ujęcie przez dwie sceny: czerwona drukarka → ekran z komunikatem → wielkie słowo → rząd diod
  const sko = T(2, 'skończyła')
  const bar = T(2, 'barwiąca')
  const nie2 = T(2, 'nie')
  const pie = T(2, 'pierwsza')
  const czw = T(2, 'czwarta')
  const s3 = S(3)
  /** rząd diod bez ekranu w kadrze: lektor mówi tu o drukarce bez ekranu */
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.95 : 0.8)]
  const k1: Kl[] = [
    kl(ZAL, K.przod, { az: -18, el: 30, dm: 1.02, cel: [0, H.YG * 0.6, 1] }),
    kl(kom - 0.25, K.panel, { az: -8, dm: 1.35 }),
    kl(rib - 0.2, K.ekran, { dm: 1.06 }),
    kl(s2 + 0.1, K.ekran, { dm: 0.92 }),
    kl(sko + 0.05, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(nie2 - 0.1, K.przod, { az: -5, el: 9, dm: 1.37, cel: [0, H.YG * 0.69, 0] }),
    kl(pie - 0.12, K.diody, { dm: H.z620 ? 1.26 : 1.02, cel: DIO }),
    kl(s3 + 0.3, K.diody, { dm: H.z620 ? 1.12 : 0.88, cel: DIO }),
  ]
  const s1 = haslo({ tx: 'BRAK TAŚMY', ref: lot(nie2 - 0.35, k1, { dryf: 0 }), szer: 0.78 })
  B.ujecie({
    od: ZAL,
    krag: { p: naBarwiacej(RS, 2.3, T0.druk + 6, 2), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1)
      stan(d, H, 'tasma', t)
      etyk(d)
      s1(d, c, oknoSlowa(t, sko + 0.12, nie2 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, sko + 0.12, sko + 0.38, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.podpis('pierwsza: czerwona', H.LEDY.status, pie - 0.05, s3 - 0.08, H.z620 ? -40 : -120, -250)
  B.podpis('czwarta: miga', H.LEDY.supplies, czw - 0.05, s3 - 0.08, 130, -250)
  B.dz('szum', nz.N, 0.5)
  B.dz('wysun', nz.N + 0.3, 0.7)
  B.dz('uderzenie', ZAL + 0.12, 1)
  B.dz('szum', kom - 0.3, 0.4)
  B.dz('lampka', rib - 0.05, 0.8)
  B.dz('szum', s2 + 0.3, 0.4)
  B.dz('uderzenie', sko + 0.2, 0.9)
  B.dz('szum', nie2 + 0.3, 0.4)
  B.dz('lampka', pie, 0.7)
  B.dz('lampka', Math.ceil(czw), 0.7)

  // ═════ 3. Nie wyłączaj: zaczęty wydruk; zatrzaski, pokrywa w górę ═════
  const nie = T(3, 'nie')
  const str = T(3, 'stracisz')
  const zac = T(3, 'zaczęty')
  const poc = T(3, 'pociągnij')
  const zol = T(3, 'żółte')
  const lat = T(3, 'zatrzaski')
  const otw = T(3, 'otwórz')
  const s4 = S(4)
  const SR2 = T0.druk + 3.6 // tyle srebra widać, gdy druk staje
  const k3: Kl[] = [
    // ZD621: panel niżej i dalej, żeby podpis nie zasłaniał paska diod
    { ...kl(s3, K.panel, { dm: H.z620 ? 0.98 : 1.16 }), dy: H.z620 ? 0 : 0.13 },
    { ...kl(str - 0.1, K.panel, { dm: H.z620 ? 0.86 : 1.06 }), dy: H.z620 ? 0 : 0.13 },
    kl(zac + 0.05, K.wylot, { az: -20, el: 26, dm: 0.92 }),
    kl(poc - 0.15, K.wylot, { az: -14, el: 23, dm: 0.88 }),
    // z boku, żeby było widać żółty zatrzask i jego ruch do przodu
    kl(zol + 0.05, K.przod, { az: -50, el: 16, dm: 0.74, cel: [-3, 9.4, 1] }),
    kl(otw, K.przod, { az: -46, el: 17, dm: 0.8, cel: [-2, 10, 0] }),
    kl(s4 + 0.1, K.otwarta, { az: -34, dm: 0.96 }),
  ]
  /** stara taśma: pełna rolka u góry, na dole gilza ze srebrnym końcem */
  const stara = (d: DrukarkaFilm) => {
    tasma(d, { rz: RS, rn: 2.3, posuw: 40, srebro: SR2 })
    wyciecia(d)
    trzpienie(d)
  }
  B.ujecie({
    od: s3,
    krag: { p: H.LEDY.supplies, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      stan(d, H, 'tasma', t)
      stara(d)
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      d.zatrzaskPociagnij(k(t, lat - 0.1, lat + 0.15, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
      etyk(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', nie - 0.05, str + 0.1)
  B.N.push({ od: nie, doo: str + 0.14, el: (t, c) => <Zakaz t={t} od={nie + 0.05} doo={str + 0.12} kadr={c} p={H.GUZ.moc} r={104} /> })
  B.podpis('zaczęty wydruk', [2.2, 6.2, H.WYL[2] + 2.1], zac - 0.02, poc - 0.2, 400, 150)
  B.podpis('żółty zatrzask, z obu stron', H.ZATRZ(-1), zol - 0.02, otw - 0.02, -330, 250)
  B.napis('otwórz pokrywę', otw - 0.05, s4 - 0.1)
  B.dz('dotyk', nie + 0.1, 0.7)
  B.dz('szum', str + 0.15, 0.4)
  B.dz('klik', lat, 0.8)
  B.dz('klik', lat + 0.08, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)

  // ═════ 4. Srebrny koniec z bliska; po nim druk staje w pół etykiety ═════
  const sre = T(4, 'srebrny')
  const dru = T(4, 'drukarka')
  const zat = T(4, 'że')
  const s5 = S(5)
  const k2a: Kl[] = [
    { t: s4, az: -58, el: 16, d: 38, cel: [0, 25.2, -6.8], fov: 28 },
    { t: dru + 0.2, az: -26, el: 9, d: 33, cel: [0, 25.2, -6], fov: 28 },
  ]
  B.ujecie({
    od: s4,
    krag: { p: dol, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2a)
      const s = T0.druk + 6.2 + 4.4 * k(t, s4 + 0.1, sre + 0.5, OUT)
      srebrna(d, s, s + 30)
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: [0, 25, -6], cienR: 14 }) }
    },
  })
  B.podpis('srebrny koniec taśmy', naBarwiacej(RS, 2.3, 4.6, 1.5), sre - 0.08, dru - 0.18, 420, 210)
  const V2 = 7
  const STOP2 = zat + 0.12
  const p2 = (t: number) => bieg(t, dru - 2, STOP2, V2) - bieg(STOP2 + 1, dru - 2, STOP2, V2)
  const k2b: Kl[] = [
    { t: dru - 0.1, az: 26, el: 24, d: 52, cel: [0, 9.6, 3], fov: 27 },
    { t: zat - 0.1, az: 6, el: 17, d: 37, cel: [0, 8.8, 6], fov: 27 },
    { t: s5 + 0.3, az: -8, el: 21, d: 33, cel: [0, 7.6, 8], fov: 27 },
  ]
  B.ujecie({
    od: dru - 0.1,
    krag: { p: naBarwiacej(RS, 2.3, 4.6, 1.5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2b)
      bezKlapy(d)
      const p = p2(t)
      tasma(d, { rz: RS, rn: 2.3, posuw: 40 + p, srebro: SR2 + p })
      wyciecia(d)
      trzpienie(d)
      d.etykiety({ posuw: 14 + WYST + p, wystaje: 5.4 + WYST + p, druk: 'druk' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('srebro zatrzymuje druk', zat + 0.05, T(4, 'nową') - 0.1)
  B.napis('potrzebna nowa taśma', T(4, 'nową') - 0.02, s5 - 0.1)
  B.dz('szum', s4, 0.4)
  B.dz('klik', sre, 0.5)
  B.dz('druk', dru, 0.4, { dl: STOP2 - dru })
  B.dz('uderzenie', STOP2, 0.8)

  // ═════ 5–7. Jedno ujęcie: pełna rolka z góry schodzi, pusta gilza z dołu na górę, nowa rolka na dół, taśma pod głowicą, pokrętło ═════
  const pel = T(5, 'pełną')
  const zdj = T(5, 'rolkę')
  const prz = T(5, 'przełóż')
  const pus = T(5, 'pustą')
  const GK = T(5, 'dołu') + 0.3 // pusta gilza wskakuje na górny trzpień
  const s6 = S(6)
  const nowa = T(6, 'nową')
  const pra = T(6, 'prawa')
  const lew = T(6, 'lewa')
  const wyc = T(6, 'wycięcia')
  const WS = T(6, 'wskoczą') + 0.1 // wycięcia wskakują
  const s7 = S(7)
  const prw = T(7, 'przeprowadź')
  const glo = T(7, 'głowicą')
  const prk = T(7, 'przyklej')
  const gor = T(7, 'górnej')
  const PRZY = T(7, 'gilzy') + 0.1 // początek taśmy przyklejony
  const obr = T(7, 'obróć')
  const pok = T(7, 'pokrętło')
  const NAP = T(7, 'napięta')
  const s8 = S(8)
  const MOC = s8 + 0.72 // na słowie „pokrywę”: zielone zalanie i GOTOWE
  const ZAT = MOC - 0.36 // zatrzaśnięta klapa, dioda na zielono

  const RN = GILZA_T + 0.012
  const T1 = torTasmy(bry('t'), 1.95, RN)
  const krzywa = new THREE.CatmullRomCurve3([[0, 0], [-0.9, 5.2], [2.4, 9.0], [7.4, 8.2], [8.6, 2.6], [gora[1] - dol[1], gora[2] - dol[2]]].map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal')
  /** koniec nowej taśmy na torze (cm): powoli pod głowicą, szybciej na prostych, na końcu przyklejony do gilzy */
  const koniec = (t: number) => {
    const Z: [number, number][] = [[prw - 0.1, -0.7], [glo + 0.05, T1.druk + 0.3], [prk + 0.2, T1.druk + 3.6], [gor + 0.05, T1.L - 0.6], [PRZY, T1.L + 1.7]]
    const f = (x: number) => { if (x <= Z[0][0]) return Z[0][1]; for (let i = 0; i < Z.length - 1; i++) if (x < Z[i + 1][0]) return lerp(Z[i][1], Z[i + 1][1], (x - Z[i][0]) / (Z[i + 1][0] - Z[i][0])); return Z[Z.length - 1][1] }
    return [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((q, i) => q + f(t + i * 0.035), 0) / 9
  }
  const NAW = 14 // tyle cm nawija pokrętło
  const nawij = (t: number) => k(t, obr + 0.1, NAP + 0.02, Easing.bezier(0.35, 0, 0.3, 1))
  const KATL = -0.34 // położenie wycięć i żeberek, gdy rolka jest zablokowana: widać je z przodu
  /** nowa rolka tuż przed zatrzaśnięciem: o ile kąt jest jeszcze niewłaściwy i ile cm brakuje do lewego koła */
  const obrot = (t: number) => 1.25 * (1 - k(t, lew + 0.2, WS - 0.05, IO))
  const dosuw = (t: number) => 0.55 * k(t, pra + 0.14, pra + 0.42, IO) * (1 - k(t, WS - 0.09, WS, IN))
  const k4: Kl[] = [
    kl(s5, K.tasma, { az: -34, el: 32, dm: 0.98, cel: [0, 25.4, -7] }),
    kl(pel + 0.1, K.tasma, { az: -20, el: 36, dm: 0.84, cel: [0, 26.0, -7] }),
    kl(zdj + 0.55, K.tasma, { az: -14, el: 24, dm: 0.94, cel: [0, 26.2, -6] }),
    kl(pus, K.tasma, { az: -18, el: 5, dm: 0.88, cel: [0, 24.6, -6] }),
    kl(GK + 0.1, K.tasma, { az: -12, el: 17, dm: 0.86, cel: [0, 25.6, -6.5] }),
    kl(nowa + 0.7, K.tasma, { az: -4, el: 6, dm: 0.92, cel: [0, 23.6, -5] }),
    kl(pra + 0.25, K.tasma, { az: -20, el: 4, dm: 0.62, cel: [2.6, 22.8, -7] }),
    kl(lew + 0.1, K.tasma, { az: -4, el: 5, dm: 0.7, cel: [-1.0, 22.6, -7] }),
    kl(wyc + 0.25, K.tasma, { az: 5, el: 10, dm: 0.27, cel: [-5.1, 22.5, -8] }),
    kl(T(6, 'miejsce') + 0.2, K.tasma, { az: 4, el: 9, dm: 0.26, cel: [-5.0, 22.5, -8] }),
    kl(prw + 0.15, K.tasma, { az: -16, el: 0, dm: 0.72, cel: [0, 23.8, -6] }),
    kl(glo + 0.1, K.tasma, { az: -16, el: 3, dm: 0.7, cel: [0, 25.4, -5] }),
    kl(gor, K.tasma, { az: -14, el: 28, dm: 0.72, cel: [0, 26.8, -7] }),
    kl(obr - 0.2, K.tasma, { az: -4, el: 31, dm: 0.72, cel: [-0.6, 26.8, -7] }),
    kl(pok, K.tasma, { az: 26, el: 25, dm: 0.6, cel: [-3.4, 27.0, -8] }),
    kl(NAP, K.tasma, { az: 21, el: 21, dm: 0.64, cel: [-2.4, 26.2, -7] }),
    kl(NAP + 0.45, K.tasma, { az: 8, el: 18, dm: 0.86, cel: [-0.6, 24.6, -5] }),
    kl(ZAT - 0.05, K.przod, { az: -8, el: 12, dm: 1.3, cel: [0, H.YG * 0.62, 0] }),
    kl(MOC + 0.1, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
  ]
  const stara4 = (d: DrukarkaFilm, t: number) => {
    // srebrny koniec schodzi z dolnej gilzy i nawija się na górną rolkę
    const w = k(t, s5 + 0.12, pel + 0.05, Easing.bezier(0.45, 0, 0.35, 1))
    const od = (T0.L + 5) * w
    const x1 = 0.5 * k(t, zdj - 0.1, zdj + 0.16, IOQ)
    const g = k(t, zdj + 0.12, zdj + 1.0, Easing.bezier(0.5, 0, 0.85, 0.6))
    const obrG = -(40 + od) / 2.3
    tasma(d, { rz: RS, rn: 2.3, posuw: 40 + od, srebro: SR2 + od, od: od < 0.02 ? undefined : od, rolka: t < prz + 1.8, gilza: g < 1 })
    d.rolkaT.rotation.x = -40 - 1.6 * k(t, s5 + 0.12, s5 + 0.7, OUT)
    const p: V3 = [x1 - 5 * g, 17 * g + 0.9 * k(t, zdj + 0.02, zdj + 0.2), 12 * g]
    if (g > 0 || x1 > 0) {
      pochyl(d, 'gora', p, { obr: obrG, z: -0.24 * k(t, zdj + 0.05, zdj + 0.5), y: 0.2 * g })
    }
    return { od, x1, g, obrG, p }
  }
  B.ujecie({
    od: s5,
    krag: { p: [0, 7.4, 8.2], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      if (t < s8 - 0.3) d.otworz(1)
      else zamknijKlape(d, t, s8 - 0.28, ZAT)
      etyk(d)
      stan(d, H, 'gotowa', t, { z: 'tasma', x: k(t, ZAT, ZAT + 0.1) })
      let gG = 0 // obroty lewych kół
      let gD = 0
      if (t < s6 - 0.02) {
        const q = stara4(d, t)
        if (q.g < 1) owin(d, RS, 2.3, Math.max(T0.L, q.od), SR2 + q.od)
        gG = q.obrG
        // pusta gilza: z dolnego trzpienia przed głowicą na górny
        const u = k(t, prz + 0.12, GK - 0.16, Easing.bezier(0.45, 0, 0.35, 1))
        const x = 0.55 * k(t, prz - 0.12, prz + 0.1, IOQ) * (1 - k(t, GK - 0.09, GK, IN))
        gD = d.rolkaT.rotation.x
        if (x > 0 || u > 0) {
          const v = krzywa.getPoint(u)
          pochyl(d, 'dol', [x, v.y, v.z], { obr: lerp(gD, KATL, u), z: -0.1 * Math.sin(Math.PI * u) })
        }
        sprezyna(d, 'gora', q.g > 0.02 ? 0.5 * (1 - k(t, zdj + 0.2, zdj + 0.32)) + (u > 0.985 ? x : 0) : q.x1)
        sprezyna(d, 'dol', u < 0.01 ? x : 0.55 * (1 - k(t, prz + 0.2, prz + 0.32)))
        gG = lerp(gG, KATL, k(t, zdj + 1.0, GK - 0.3))
      } else {
        const nw = nawij(t)
        const cz = koniec(t)
        const rn = RN + 0.05 * nw * nw
        const px = NAW * nw
        const luz = clamp01((cz - T1.druk) / 6) * (1 - nw)
        const T2 = torTasmy(bry('t'), 1.95, rn)
        // rolka wjeżdża z przodu, prawy koniec na trzpień ze sprężyną, potem lewy; na końcu wycięcia trafiają na żeberka
        const we = k(t, nowa - 0.05, nowa + 1.15, Easing.bezier(0.2, 0, 0.25, 1))
        const na = k(t, pra - 0.35, pra + 0.12, IOQ)
        const leL = k(t, lew - 0.3, lew + 0.4, IOQ)
        const x = dosuw(t)
        const pp: V3 = [lerp(26, -1.6, we) * (1 - na) + x, lerp(-7, -1.4, we) * (1 - na), lerp(24, 6.4, we) * (1 - na)]
        const obD = KATL + obrot(t) - (cz > 0 ? cz : 0) / 1.95 - px / 1.95
        tasma(d, {
          rz: 1.95,
          rn,
          do: cz,
          posuw: Math.max(0, cz) + px,
          rolka: t > nowa - 0.05,
          folia: t > prw - 0.12,
          zwis: luz > 0.004 ? (_, s) => (s < T2.druk ? -0.34 * luz * Math.sin(Math.PI * clamp01(s / (T2.druk * 0.9))) ** 2 : -0.42 * luz * Math.sin(Math.PI * clamp01((s - T2.druk - 2.6) / (T2.L - T2.druk - 3.2))) ** 2) : Math.abs(drga(t, NAP, 8, 8)) > 0.02 && t > NAP ? (_, s) => 0.1 * drga(t, NAP, 8, 8) * Math.sin(Math.PI * clamp01(s / (T2.druk * 0.9))) : undefined,
        })
        pochyl(d, 'dol', pp, { obr: obD, y: 0.5 * (1 - leL) * lerp(0.6, 1, we), z: 0.3 * (1 - leL) })
        gG = KATL - (Math.max(0, cz - T1.L) + px) / 1.0
        d.gilzaT.rotation.x = gG
        gD = t < WS ? KATL : obD
        sprezyna(d, 'dol', x)
        if (cz > T1.L) owin(d, 1.95, rn, T2.L, cz + px, true)
        if (t > prw - 0.12) pasekKleju(d, 1.95, rn, cz + px)
      }
      wyciecia(d)
      trzpienie(d, { gora: gG, dol: gD })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('pełna rolka', [2.5, gora[1] + 2.0, gora[2] + 1.2], pel - 0.05, zdj + 0.02, 380, -180)
  B.podpis('pusta gilza', [1.5, dol[1], dol[2] + 0.98], T(5, 'na') - 0.3, prz + 0.12, 380, 180)
  B.napis('przełóż na górę', prz + 0.05, s6 - 0.1)
  B.napis('nowa taśma na dół', nowa - 0.05, pra - 0.42)
  B.napis('najpierw prawa strona', pra - 0.26, lew - 0.42)
  B.napis('potem lewa', lew - 0.26, wyc - 0.2)
  B.podpis('wycięcie', (t) => { const a = KATL + obrot(t); return [-(KON_G - WYC.gl / 2) + dosuw(t), dol[1] - 0.94 * Math.sin(a), dol[2] + 0.94 * Math.cos(a)] as V3 }, wyc + 0.2, s7 - 0.1, 330, 300)
  B.podpis('głowica', [4.9, H.GLOW[1] - 0.2, H.GLOW[2]], glo - 0.1, prk - 0.05, 330, -170)
  B.napis('przyklej do górnej gilzy', prk + 0.1, obr - 0.1)
  B.napis('górne pokrętło do tyłu', pok - 0.1, NAP - 0.28, { x: 1240 })
  B.napis('taśma napięta', NAP - 0.1, s8 - 0.12)
  B.N.push({ od: obr, doo: NAP + 0.1, el: (t, c) => <LukStrzalka kadr={c} P={lukPokretla(gora)} u={k(t, pok - 0.25, pok + 0.45, IO)} o={1 - k(t, NAP - 0.25, NAP - 0.05)} /> })
  B.dz('szum', s5, 0.35)
  B.dz('wysun', s5 + 0.3, 0.8)
  B.dz('klik', zdj + 0.1, 0.7)
  B.dz('kaseta', zdj + 0.35, 0.5)
  B.dz('klik', prz + 0.06, 0.6)
  B.dz('szum', prz + 0.5, 0.35)
  B.dz('klik', GK, 1)
  B.dz('szum', nowa + 0.4, 0.45)
  B.dz('klik', pra + 0.2, 0.8)
  B.dz('nasun', pra + 0.4, 0.5)
  B.dz('nasun', lew + 0.3, 0.5)
  B.dz('uderzenie', WS, 0.7)
  B.dz('klik', WS, 1)
  B.dz('wysun', prw + 0.2, 0.7)
  B.dz('szum', glo, 0.4)
  B.dz('nasun', PRZY - 0.05, 0.7)
  B.dz('pokretlo', obr + 0.3, 0.8)
  B.dz('pokretlo', pok + 0.4, 0.8)
  B.dz('napiecie', NAP, 1)
  B.dz('pokrywa', s8 - 0.1, 0.6)
  B.dz('uderzenie', ZAT, 0.7)
  B.dz('lampka', ZAT + 0.03, 0.7)

  // ═════ 8. Pokrywa zatrzaśnięta: zielone zalanie, GOTOWE; jedno naciśnięcie i druk rusza dalej ═════
  const nac = T(8, 'naciśnij')
  const NACI = T(8, 'wysuwu') + 0.06
  const dok = T(8, 'dokończy')
  const s9 = S(9)
  const RUSZA = dok - 0.42
  const k8: Kl[] = [
    ...k4.slice(-3),
    kl(nac + 0.1, K.przod, { az: -7, el: 8, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(T(8, 'przycisk') + 0.28, K.guziki, { dm: 1.15 }),
    kl(NACI + 0.2, K.guziki, { dm: 1.04 }),
    kl(dok - 0.1, K.wylot, { az: -22, el: 24, dm: 1.02 }),
    kl(s9 + 0.2, K.wylot, { az: -12, el: 21, dm: 0.96 }),
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(nac - 0.2, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    if (t < ZAT) zamknijKlape(d, t, s8 - 0.28, ZAT)
    tasma(d, { rz: 1.95, rn: RN + 0.05, posuw: 20 })
    stan(d, H, 'gotowa', t)
    d.wcisnij('feed', wcis(t, NACI))
    const p = bieg(t, RUSZA, s9 - 0.25, 7.2)
    etyk(d, p)
    s8w(d, c, oknoSlowa(t, MOC - 0.02, nac + 0.34), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: MOC - 0.36, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.ujecie({ od: NACI + 0.06, krag: { p: H.GUZ.feed, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.napis('jedno krótkie naciśnięcie', T(8, 'przycisk') + 0.05, NACI + 0.55)
  B.napis('wydruk dokończony', T(8, 'wydruk') - 0.05, s9 - 0.1)
  B.dz('uderzenie', MOC, 1)
  B.dz('klik', NACI, 1)
  B.dz('druk', RUSZA, 0.45, { dl: s9 - 0.25 - RUSZA })

  // ═════ 9. Etykiety termiczne: taśma wychodzi z drukarki, w sterowniku druk termiczny ═════
  const ter = T(9, 'termiczne')
  const wyj = T(9, 'wyjmij')
  const ust = T(9, 'ustaw')
  const zmi = T(9, 'termiczny')
  const s10 = S(10)
  const MON: V3 = [64, 0, -8]
  const M9 = monitorOkien(MON, -0.04)
  const TRYB = M9.srodek(DRUK, DRUK.tryb)
  const PDR = T(9, 'druk') - 0.06 // kliknięcie w pole „Printing mode”
  const k9: Kl[] = [
    kl(s9, K.rolka, { az: -26, el: 34, dm: 0.92, cel: [0, 9.4, 0] }),
    kl(ter + 0.35, K.rolka, { az: -20, el: 30, dm: 0.86, cel: [0, 9.8, 0] }),
    kl(wyj + 0.1, K.otwarta, { az: -18, el: 17, dm: 0.8, cel: [0, 19.5, -4] }),
    kl(ust - 0.1, K.otwarta, { az: -10, el: 13, dm: 0.9, cel: [6, 19.5, -4] }),
    M9.kam(T(9, 'sterowniku') + 0.12, 940, 52, { az: -5 }),
    M9.kam(PDR + 0.1, 960, 38, { az: -4 }),
    M9.kam(s10 + 0.2, 960, 33.5, { az: -1 }),
  ]
  B.ujecie({
    od: s9,
    krag: { p: [0, 6.4, H.WYL[2] + 2], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      d.otworz(1)
      stan(d, H, 'gotowa', t)
      d.etykiety({ posuw: 0.2, wystaje: 0.6, druk: 'puste' })
      const g = k(t, wyj + 0.12, wyj + 0.95, Easing.bezier(0.5, 0, 0.8, 0.5))
      tasma(d, g < 1 ? { rz: 1.95, rn: RN + 0.05, posuw: 20 } : null)
      d.kalka.position.set(-7 * g, 20 * g, 34 * g)
      d.dod.pokazMonitor(MON, -0.04, { warstwy: [warstwa(`druk-${H.z620 ? 'zd620' : 'zd621'}`, DRUK), ...(t < PDR ? [] : [warstwa(t < zmi + 0.06 ? 'druk-transfer-a' : 'druk-termiczny-a', DRUK)])] })
      return { kadr: c, ust: swiatlo(c, { cienCel: t < ust ? [0, 10, 0] : [24, 10, 0], cienR: 44 }) }
    },
  })
  B.podpis('etykiety termiczne', [1.6, H.ROLKA[1] + 5.0, H.ROLKA[2] + 2.6], ter - 0.25, wyj - 0.1, 420, -170)
  B.napis('bez taśmy barwiącej', wyj, ust - 0.02)
  B.napis('druk termiczny w sterowniku', T(9, 'sterowniku') - 0.05, s10 - 0.1, { y: 44 })
  B.N.push({ od: T(9, 'sterowniku') + 0.06, doo: s10, el: (t, c) => <Kursor t={t} od={T(9, 'sterowniku') + 0.06} doo={s10} kadr={c} p={lerp3([TRYB[0] + 9, TRYB[1] - 8, TRYB[2]], [TRYB[0] + 3.9, TRYB[1] - 0.1, TRYB[2]], k(t, T(9, 'sterowniku') + 0.1, PDR - 0.06, IO))} klik={[PDR, zmi + 0.06]} /> })
  B.N.push({ od: PDR + 0.04, doo: s10, el: (t, c) => <Obwod t={t} od={PDR + 0.04} doo={s10} kadr={c} P={M9.rogi(DRUK, DRUK.tryb)} kol={ZOLTE} ods={7} /> })
  B.dz('szum', s9, 0.4)
  B.dz('klik', wyj + 0.1, 0.6)
  B.dz('wysun', wyj + 0.35, 0.7)
  B.dz('szum', ust + 0.2, 0.35)
  B.dz('klik', PDR, 0.6)
  B.dz('klik', zmi + 0.06, 0.9)

  // ═════ 10. Nowa taśma, a komunikat wraca: czujnik; plansza serwisu ═════
  const dal = T(10, 'komunikat')
  const czu = T(10, 'czujnik')
  const zgl = T(10, 'zgłoś')
  const ZAM = dal - 0.2
  const EK10: V3 = [K.ekran.cel[0], K.ekran.cel[1], K.ekran.cel[2] - (H.z620 ? 0.78 : 0.7)] // ekran niżej: u góry stoi napis
  const k10: Kl[] = [
    kl(s10, K.tasma, { az: -22, el: 24, dm: 1.12, cel: [0, 24.4, -6] }),
    kl(T(10, 'nowa'), K.tasma, { az: -16, el: 20, dm: 1.2, cel: [0, 22.4, -5] }),
    kl(dal + 0.05, K.przod, { az: -10, el: 26, dm: 0.86, cel: [0, H.YG * 0.56, 1] }),
    { ...kl(T(10, 'wraca') + 0.1, K.ekran, { dm: H.z620 ? 1.6 : 1.5, cel: EK10 }), dy: H.z620 ? 0 : 0.08 },
    { ...kl(zgl + 0.1, K.ekran, { dm: H.z620 ? 1.44 : 1.4, cel: EK10 }), dy: H.z620 ? 0 : 0.08 },
  ]
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    if (t < ZAM - 0.62) d.otworz(1)
    else zamknijKlape(d, t, ZAM - 0.62, ZAM)
    tasma(d, { rz: 1.95, rn: RN + 0.05, posuw: 20 })
    wyciecia(d)
    etyk(d, 0)
    stan(d, H, 'tasma', t, { faza: dal })
    return c
  }
  B.ujecie({ od: s10, krag: { p: TRYB, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: dal + 0.02, krag: { p: H.EKR.sr, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('czujnik może być uszkodzony', czu - 0.05, zgl - 0.12)
  B.dz('pokrywa', ZAM - 0.4, 0.6)
  B.dz('uderzenie', ZAM, 0.7)
  B.dz('lampka', dal + 0.04, 0.9)
  B.dz('lampka', dal + 1.02, 0.6)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR.sr })
  return q
}

export const Zd620tBrakTasmy = utworzFilm('ZD620t', brakTasmy, ['druk-zd620', 'druk-termiczny-a', 'druk-transfer-a'])
export const Zd621tBrakTasmy = utworzFilm('ZD621t', brakTasmy, ['druk-zd621', 'druk-termiczny-a', 'druk-transfer-a'])
