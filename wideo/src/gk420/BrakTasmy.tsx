import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { GILZA_T, torTasmy } from './etykiety'
import type { DrukarkaFilm } from './film'
import { KON_G, WYC, owin, pasekKleju, pochyl, samaTasma, sprezyna, tasma, trzpienie, wyciecia } from './gilza'
import { LukStrzalka, Strzala, Svg, naBarwiacej } from './gilzaNakladki'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa } from './okna'
import { lukNawijania, rama, zaGilze } from './tasmaRama'
import { ZIEL, ZOLTE, Zakaz, bl, bry, haslo, kl, led, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, utworzFilm, wcis, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'

// Skończyła się taśma barwiąca (GK420t, GC420t).
// Motyw: koniec taśmy w drodze z rolki podającej pod głowicę i na odbiorczą. Na początku srebrny koniec starej taśmy, w środku filmu klejący
// początek nowej; tą samą drogą, tym samym ruchem. Wymiana rolek od otwarcia klapy do jej zamknięcia to jedno ujęcie.
// Instrukcje GK420t i GC420t: „Loading Transfer Ribbon”, „Replacing Ribbon”, „Status Light Descriptions”. Która rolka podaje: tasmaRama.ts.

const brakTasmy = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const { dol, gora } = H.TRZP
  const { W, M, D, odGory } = rama(H)
  /** punkt przy trzpieniu podającym albo odbiorczym: y w górę, z do przodu (cm od osi) */
  const przy = (o: V3, x: number, y: number, z: number): V3 => [x, o[1] + y, o[2] + z]
  const RS = 1.0 // promień zużytej, dolnej rolki: sama gilza z ostatnim odcinkiem folii
  const T0 = torTasmy(bry(H.odm), RS, 2.3) // droga starej taśmy
  /** mechanizm bez klapy: wózek opuszczony, drukarka drukuje */
  const bezKlapy = (d: DrukarkaFilm) => { d.klapa.visible = false }
  /** zaczęty wydruk: tyle etykiety wystaje, gdy skończyła się taśma */
  const WYST = 3.1
  const etyk = (d: DrukarkaFilm, p = 0) => d.etykiety({ posuw: WYST + p, wystaje: WYST + Math.min(p, 8), druk: 'druk' })

  // ═════ 1. Taśma schodzi z rolki, na końcu jest srebrna; czerwone zalanie i słowo; dioda miga ═════
  const ZAL = T(1, 'skończyła') - 0.16
  const dio = T(1, 'dioda')
  const s2 = S(2)
  const V1 = 11
  const STOP1 = ZAL + 0.1
  const front1 = (t: number) => T0.druk + 6.2 - V1 * STOP1 + V1 * 0.045 + bieg(t, -1, STOP1, V1) - V1 * (1 - 0.045)
  const sr1 = (t: number) => front1(t) // dokąd doszło srebro (cm toru)
  const nz = nazwaNaStart(B, ZAL, { N: T(1, 'zebra') + 0.8 })
  const k1a: Kl[] = [
    { t: nz.N - 0.05, az: -70, el: 6, d: D(17), cel: [-2.4, dol[1] + 0.6, dol[2] + 1.2], fov: 28 },
    { t: lerp(nz.N, ZAL, 0.55), az: -54, el: 9, d: D(27), cel: [-1, dol[1] + 2.4, dol[2] + 2], fov: 28 },
    { t: ZAL + 0.4, az: -40, el: 13, d: D(40), cel: [0, dol[1] + 2.8, dol[2] + 1.4], fov: 28 },
  ]
  const srebrna = (d: DrukarkaFilm, s: number, p: number) => {
    d.otworz(1)
    samaTasma(d)
    tasma(d, { rz: RS, rn: 2.3, posuw: p, srebro: s, od: -6.2 })
    wyciecia(d)
    owin(d, RS, 2.3, T0.L, s)
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = lot(t, nz.kad); led(d, 'g'); etyk(d); nz.rys(d, c, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({
    od: nz.N,
    krag: { p: [0, H.YG * 0.72, 0], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k1a)
      srebrna(d, sr1(t), sr1(t) + 30)
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: W(0, 25, -6), cienR: 14 }) }
    },
  })
  const k1: Kl[] = [
    kl(ZAL, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(dio - 0.45, K.przod, { az: -5, el: 9, dm: 1.37, cel: [0, H.YG * 0.69, 0] }),
    kl(dio + 0.25, K.dioda, { dm: 1.12 }),
    kl(s2 + 0.3, K.dioda, { dm: 0.86 }),
  ]
  const s1 = haslo({ tx: 'BRAK TAŚMY', ref: lot(dio - 0.7, k1, { dryf: 0 }), szer: 0.78 })
  B.ujecie({
    od: ZAL,
    krag: { p: naBarwiacej(H, RS, 2.3, T0.druk + 6, 2), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1)
      led(d, 'r', bl(t))
      etyk(d)
      s1(d, c, oknoSlowa(t, ZAL + 0.2, dio - 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.2, ZAL + 0.46, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.podpis('dioda stanu', H.LED, T(1, 'miga') - 0.1, s2 - 0.06, -330, -210)
  B.dz('szum', nz.N, 0.5)
  B.dz('wysun', nz.N + 0.3, 0.7)
  B.dz('uderzenie', ZAL + 0.2, 1)
  B.dz('szum', dio - 0.1, 0.4)
  B.dz('lampka', Math.ceil(dio), 0.8)
  B.dz('lampka', Math.ceil(dio) + 1, 0.6)

  // ═════ 2. Srebrny koniec: cała droga taśmy; druk zatrzymuje się w pół etykiety ═════
  const sre = T(2, 'srebrny')
  const dru = T(2, 'drukarka')
  const zat = T(2, 'zatrzymuje')
  const s3 = S(3)
  const k2a: Kl[] = [
    { t: s2, az: -58, el: 16, d: D(38), cel: W(0, 25.2, -6.8), fov: 28 },
    { t: dru + 0.2, az: -26, el: 9, d: D(33), cel: W(0, 25.2, -6), fov: 28 },
  ]
  B.ujecie({
    od: s2,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2a)
      const s = T0.druk + 6.2 + 4.4 * k(t, s2 + 0.1, sre + 0.4, OUT)
      srebrna(d, s, s + 30)
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: W(0, 25, -6), cienR: 14 }) }
    },
  })
  B.podpis('srebrny koniec taśmy', naBarwiacej(H, RS, 2.3, 4.6, 1.5), sre - 0.08, dru - 0.18, 420, 210)
  const V2 = 7
  const STOP2 = zat + 0.12
  const SR2 = T0.druk + 3.6 // tyle srebra widać, gdy druk staje
  const p2 = (t: number) => bieg(t, dru - 2, STOP2, V2) - bieg(STOP2 + 1, dru - 2, STOP2, V2)
  const k2b: Kl[] = [
    { t: dru - 0.1, az: 26, el: 24, d: D(52), cel: M(0, 9.6, 3), fov: 27 },
    { t: zat - 0.1, az: 6, el: 17, d: D(37), cel: M(0, 8.8, 6), fov: 27 },
    { t: s3 + 0.2, az: -6, el: 20, d: D(34), cel: M(0, 7.6, 8), fov: 27 },
  ]
  B.ujecie({
    od: dru - 0.1,
    krag: { p: naBarwiacej(H, RS, 2.3, 4.6, 1.5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2b)
      bezKlapy(d)
      const p = p2(t)
      tasma(d, { rz: RS, rn: 2.3, posuw: 40 + p, srebro: SR2 + p })
      wyciecia(d)
      trzpienie(d)
      etyk(d, p < 0 ? p : 0)
      d.etykiety({ posuw: 14 + WYST + p, wystaje: 5.4 + WYST + p, druk: 'druk' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('druk zatrzymany', zat + 0.05, s3 - 0.1)
  B.dz('szum', s2, 0.4)
  B.dz('klik', sre, 0.5)
  B.dz('druk', dru, 0.4, { dl: STOP2 - dru })
  B.dz('uderzenie', STOP2, 0.8)
  B.dz('lampka', STOP2 + 0.12, 0.5)

  // ═════ 3. Nie wyłączaj: zaczęty wydruk; zatrzaski, klapa w górę ═════
  const nie = T(3, 'nie')
  const str = T(3, 'stracisz')
  const zac = T(3, 'zaczęty')
  const poc = T(3, 'pociągnij')
  const lat = T(3, 'zatrzaski')
  const otw = T(3, 'otwórz')
  const s4 = S(4)
  const k3: Kl[] = [
    kl(str - 0.02, K.wylot, { az: -34, el: 30, dm: 1.12 }),
    kl(zac + 0.05, K.wylot, { az: -20, el: 26, dm: 0.92 }),
    kl(poc - 0.15, K.wylot, { az: -14, el: 23, dm: 0.88 }),
    kl(lat - 0.1, K.przod, { az: -4, el: 16, dm: 0.96 }),
    kl(otw, K.przod, { az: 2, el: 15, dm: 0.93 }),
    kl(s4 + 0.1, K.otwarta, { az: -30, dm: 0.96 }),
  ]
  /** stara taśma: pełna rolka u góry, na dole gilza ze srebrnym końcem */
  const stara = (d: DrukarkaFilm) => {
    tasma(d, { rz: RS, rn: 2.3, posuw: 40, srebro: SR2 })
    wyciecia(d)
    trzpienie(d)
  }
  // włącznik jest z tyłu: przejście do tyłu drukarki i z powrotem do zaczętej etykiety; kamera od tej strony, z której wtyczki go nie zasłaniają
  const k3t: Kl[] = [
    kl(s3, K.wlacznik, { az: H.gk ? 214 : 142, el: 17, dm: 1.35 }),
    kl(str + 0.4, K.wlacznik, { az: H.gk ? 200 : 154, el: 13, dm: 0.92 }),
  ]
  B.ujecie({
    od: s3,
    krag: { p: M(0, 7.4, 8.2), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3t)
      led(d, 'r', bl(t))
      etyk(d)
      d.zasilanie(1)
      d.usb(1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.ujecie({
    od: str - 0.02,
    krag: { p: H.ZL.wlacznik, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      led(d, 'r', bl(t))
      stara(d)
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      d.zatrzaskPociagnij(k(t, lat - 0.1, lat + 0.15, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
      etyk(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', nie - 0.05, str + 0.04)
  B.N.push({ od: nie, doo: str + 0.14, el: (t, c) => <Zakaz t={t} od={nie + 0.05} doo={str + 0.12} kadr={c} p={H.ZL.wlacznik} r={150} /> })
  B.podpis('zaczęty wydruk', [2.2, H.WYL[1] - 0.75, H.WYL[2] + 2.1], zac - 0.02, poc - 0.2, 400, 150)
  B.podpis('zatrzask', H.ZATRZ(-1), lat - 0.1, otw - 0.05, -210, 150)
  B.podpis('zatrzask', H.ZATRZ(1), lat, otw - 0.05, 210, 150)
  B.napis('otwórz pokrywę', otw - 0.05, s4 - 0.1)
  B.dz('dotyk', nie + 0.1, 0.7)
  B.dz('szum', str + 0.15, 0.4)
  B.dz('klik', lat, 0.8)
  B.dz('klik', lat + 0.08, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)

  // ═════ 4–7. Jedno ujęcie: pełna rolka z góry schodzi, pusta gilza z dołu na górę, nowa rolka na dół, taśma pod głowicą, pokrętło ═════
  const pel = T(4, 'pełną')
  const zdj = T(4, 'rolkę')
  const prz = T(4, 'przełóż')
  const pus = T(4, 'pustą')
  const GK = T(4, 'z', 2) + 0.4 // pusta gilza wskakuje na górny trzpień
  const s5 = S(5)
  const nowa = T(5, 'nową')
  const pra = T(5, 'prawa')
  const lew = T(5, 'lewa')
  const wyc = T(5, 'wycięcia')
  const WS = T(5, 'wskoczą') + 0.1 // wycięcia wskakują
  const s6 = S(6)
  const prw = T(6, 'przeprowadź')
  const glo = T(6, 'głowicą')
  const prk = T(6, 'przyklej')
  const gor = T(6, 'do') + 0.12
  const PRZY = T(6, 'gilzy') + 0.1 // początek taśmy przyklejony
  const s7 = S(7)
  const obr = T(7, 'obróć')
  const pok = T(7, 'pokrętło')
  const NAP = T(7, 'napięta')
  const s8 = S(8)
  // GC420t: najpierw blokada, która podpiera pokrywę; w GK420t klapa opada od razu na słowach „Zamknij pokrywę”
  const BLOK = !H.gk
  const opu = BLOK ? T(8, 'opuść') : T(8, 'zamknij') - 0.1
  const MOC = T(8, 'pokrywę', BLOK ? 2 : 1) + 0.42 // zielone zalanie i GOTOWE
  const ZAT = MOC - 0.36 // zatrzaśnięta klapa, dioda na zielono
  // miejsce blokady przy otwartej pokrywie: jest tylko w modelu GC420t; bez niego sama opuszczana pokrywa
  const PB = BLOK ? (H as { BLOK?: V3 }).BLOK : undefined
  const wblo = BLOK ? T(8, 'blokadę') : s8
  const blokada = (d: DrukarkaFilm, t: number) => {
    if (PB) (d as unknown as { blokada?: (u: number) => void }).blokada?.(k(t, wblo + 0.14, wblo + 0.5, IO) * (1 - k(t, ZAT, ZAT + 0.2)))
  }

  const RN = GILZA_T + 0.012
  const T1 = torTasmy(bry(H.odm), 1.95, RN)
  const DG: [number, number] = [gora[1] - dol[1], gora[2] - dol[2]]
  // GC420t: podający trzpień jest w głębi, więc gilza wychodzi przed drugi trzpień i wraca na niego
  const krzywa = new THREE.CatmullRomCurve3((odGory ? [[0, 0], [0.3, 3.4], [1.0, 7.4], [0.4, 8.6], [-0.4, 6.6], DG] : [[0, 0], [-0.9, 5.2], [2.4, 9.0], [7.4, 8.2], [8.6, 2.6], DG]).map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal')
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
    kl(s4, K.tasma, { az: -34, el: 32, dm: 0.98, cel: W(0, 25.4, -7) }),
    kl(pel + 0.1, K.tasma, { az: -20, el: 36, dm: 0.84, cel: W(0, 26.0, -7) }),
    kl(zdj + 0.55, K.tasma, { az: -14, el: 24, dm: 0.94, cel: W(0, 26.2, -6) }),
    kl(pus, K.tasma, { az: -18, el: H.gk ? 16 : 5, dm: 0.88, cel: W(0, 24.6, -6) }),
    kl(GK + 0.1, K.tasma, { az: -14, el: H.gk ? 42 : 17, dm: 0.86, cel: W(0, 25.6, -6.5) }),
    kl(nowa + 0.7, K.tasma, odGory ? { az: -10, el: 14, dm: 1.06, cel: W(0, 27.0, -5) } : { az: -4, el: 6, dm: 0.92, cel: W(0, 23.6, -5) }),
    kl(pra + 0.25, K.tasma, odGory ? { az: -18, el: 18, dm: 0.72, cel: przy(dol, 1.4, 1.5, 1.71) } : { az: -20, el: 4, dm: 0.62, cel: przy(dol, 2.6, 0.36, 1.71) }),
    kl(lew + 0.1, K.tasma, odGory ? { az: -6, el: 18, dm: 0.7, cel: przy(dol, -0.8, 1.2, 1.71) } : { az: -4, el: 5, dm: 0.7, cel: przy(dol, -1.0, 0.16, 1.71) }),
    kl(wyc + 0.25, K.tasma, { az: 5, el: 10, dm: 0.27, cel: przy(dol, -5.1, 0.06, 0.71) }),
    kl(T(5, 'miejsce') + 0.2, K.tasma, { az: 4, el: 9, dm: 0.26, cel: przy(dol, -5.0, 0.06, 0.71) }),
    kl(prw + 0.15, K.tasma, { az: -16, el: 0, dm: 0.72, cel: W(0, 23.8, -6) }),
    kl(glo + 0.1, K.tasma, { az: -16, el: 3, dm: 0.7, cel: W(0, 25.4, -5) }),
    kl(gor, K.tasma, { az: -14, el: H.gk ? 44 : 28, dm: 0.72, cel: W(0, 26.8, -7) }),
    kl(s7 - 0.1, K.tasma, { az: -4, el: H.gk ? 46 : 31, dm: 0.72, cel: W(-0.6, 26.8, -7) }),
    // zielone pokrętło GC420t jest na zewnątrz lewej ścianki, więc widać je z lewej strony
    kl(pok, K.tasma, H.gk ? { az: 20, el: 44, dm: 0.6, cel: przy(gora, -3.4, -1.08, 2.19) } : { az: -38, el: 16, dm: 0.62, cel: przy(gora, -1.6, 0.2, 1.2) }),
    kl(NAP, K.tasma, H.gk ? { az: 17, el: 38, dm: 0.64, cel: W(-2.4, 26.2, -7) } : { az: -33, el: 14, dm: 0.66, cel: przy(gora, -1.2, 0.2, 0.8) }),
    kl(NAP + 0.45, K.tasma, { az: 8, el: 18, dm: 0.86, cel: W(-0.6, 24.6, -5) }),
    ...(PB
      ? [
          kl(wblo + 0.05, K.tasma, { az: 14, el: 20, dm: 0.46, cel: [PB[0], PB[1] + 0.9, PB[2]] }),
          kl(T(8, 'podpiera') + 0.2, K.tasma, { az: 11, el: 19, dm: 0.43, cel: [PB[0], PB[1] + 0.9, PB[2]] }),
        ]
      : []),
    kl(ZAT - 0.05, K.przod, { az: -8, el: 12, dm: 1.3, cel: [0, H.YG * 0.62, 0] }),
    kl(MOC + 0.1, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
  ]
  const stara4 = (d: DrukarkaFilm, t: number) => {
    // srebrny koniec schodzi z dolnej gilzy i nawija się na górną rolkę
    const w = k(t, s4 + 0.12, pel + 0.05, Easing.bezier(0.45, 0, 0.35, 1))
    const od = (T0.L + 5) * w
    const x1 = 0.5 * k(t, zdj - 0.1, zdj + 0.16, IOQ)
    const g = k(t, zdj + 0.12, zdj + 1.0, Easing.bezier(0.5, 0, 0.85, 0.6))
    const obrG = -(40 + od) / 2.3
    tasma(d, { rz: RS, rn: 2.3, posuw: 40 + od, srebro: SR2 + od, od: od < 0.02 ? undefined : od, gilza: g < 1 })
    d.rolkaT.rotation.x = -40 - 1.6 * k(t, s4 + 0.12, s4 + 0.7, OUT)
    const p: V3 = [x1 - 5 * g, 17 * g + 0.9 * k(t, zdj + 0.02, zdj + 0.2), 12 * g]
    if (g > 0 || x1 > 0) {
      pochyl(d, 'gora', p, { obr: obrG, z: -0.24 * k(t, zdj + 0.05, zdj + 0.5), y: 0.2 * g })
    }
    return { od, x1, g, obrG, p }
  }
  B.ujecie({
    od: s4,
    krag: { p: gora, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      if (t < opu) d.otworz(1)
      else zamknijKlape(d, t, opu, ZAT)
      blokada(d, t)
      etyk(d)
      led(d, t < ZAT ? 'r' : 'g', t < ZAT ? bl(t) : k(t, ZAT, ZAT + 0.08))
      let gG = 0 // obroty lewych kół
      let gD = 0
      if (t < s5 - 0.02) {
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
        const T2 = torTasmy(bry(H.odm), 1.95, rn)
        // rolka wjeżdża z przodu, prawy koniec na trzpień ze sprężyną, potem lewy; na końcu wycięcia trafiają na żeberka
        const we = k(t, nowa - 0.05, nowa + 1.15, Easing.bezier(0.2, 0, 0.25, 1))
        const na = k(t, pra - 0.35, pra + 0.12, IOQ)
        const leL = k(t, lew - 0.3, lew + 0.4, IOQ)
        const x = dosuw(t)
        const zg = zaGilze(we, na, leL, x)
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
        if (odGory) pochyl(d, 'dol', zg.p, { obr: obD, y: zg.y, z: zg.z })
        else pochyl(d, 'dol', pp, { obr: obD, y: 0.5 * (1 - leL) * lerp(0.6, 1, we), z: 0.3 * (1 - leL) })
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
  B.podpis('pusta gilza', [1.5, dol[1], dol[2] + 0.98], T(4, 'na') - 0.3, prz + 0.12, 380, 180)
  B.napis(odGory ? 'przełóż na dół' : 'przełóż na górę', prz + 0.05, s5 - 0.1)
  B.napis(odGory ? 'nowa taśma na górę' : 'nowa taśma na dół', nowa - 0.05, pra - 0.42)
  B.napis('najpierw prawa strona', pra - 0.26, lew - 0.42)
  B.napis('potem lewa', lew - 0.26, wyc - 0.2)
  B.podpis('wycięcie', (t) => { const a = KATL + obrot(t); return [-(KON_G - WYC.gl / 2) + dosuw(t), dol[1] - 0.94 * Math.sin(a), dol[2] + 0.94 * Math.cos(a)] as V3 }, wyc + 0.2, s6 - 0.1, 330, 300)
  B.podpis('głowica', [4.9, H.GLOW[1] - 0.2, H.GLOW[2]], glo - 0.1, prk - 0.05, 330, -170)
  B.napis(odGory ? 'przyklej do dolnej gilzy' : 'przyklej do górnej gilzy', prk + 0.1, s7 - 0.1)
  B.napis('pokrętło do tyłu', pok - 0.1, T(7, 'taśma') - 0.05, { x: 1240 })
  B.napis('taśma napięta', NAP - 0.1, s8 - 0.12)
  B.N.push({ od: obr, doo: NAP + 0.1, el: (t, c) => <LukStrzalka kadr={c} P={lukNawijania(H)} u={k(t, pok - 0.25, pok + 0.45, IO)} o={1 - k(t, NAP - 0.25, NAP - 0.05)} /> })
  if (PB) {
    B.podpis('blokada pokrywy', PB, wblo - 0.05, T(8, 'pokrywę') + 0.3, 330, -300)
    // strzałka pokazuje, w którą stronę wciska się blokadę (tak jak strzałka na gnieździe w podstawie)
    B.N.push({
      od: wblo - 0.05, doo: T(8, 'pokrywę') + 0.3,
      el: (t, c) => {
        const [x, y] = naEkran(c, [PB[0], PB[1] - 0.5, PB[2]])
        const w = 46 * k(t, wblo + 0.14, wblo + 0.5, IO)
        return <Svg o={1 - k(t, T(8, 'pokrywę') + 0.16, T(8, 'pokrywę') + 0.28)}><Strzala a={[x + 330 - w, y]} b={[x + 96 - w, y]} u={k(t, wblo - 0.02, wblo + 0.18, OUT)} kol={TUSZ} gr={22} /></Svg>
      },
    })
    B.dz('klik', wblo + 0.4, 0.8)
  }
  B.dz('szum', s4, 0.35)
  B.dz('wysun', s4 + 0.3, 0.8)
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
  B.dz('pokrywa', opu + 0.18, 0.6)
  B.dz('uderzenie', ZAT, 0.7)
  B.dz('lampka', ZAT + 0.03, 0.7)

  // ═════ 8. Klapa zatrzaśnięta: zielone zalanie, GOTOWE; jedno naciśnięcie i druk rusza dalej ═════
  const nac = T(8, 'naciśnij', BLOK ? 2 : 1)
  const NACI = T(8, 'wysuwu') + 0.06
  const dok = T(8, 'dokończy')
  const s9 = S(9)
  const RUSZA = dok - 0.42
  const k8: Kl[] = [
    ...k4.slice(-3),
    kl(nac + 0.1, K.przod, { az: -7, el: 8, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(T(8, 'przycisk') + 0.4, K.panel, { dm: 0.96 }),
    kl(NACI + 0.15, K.panel, { dm: 0.88 }),
    kl(dok - 0.1, K.wylot, { az: -22, el: 24, dm: 1.02 }),
    kl(s9 + 0.2, K.wylot, { az: -12, el: 21, dm: 0.96 }),
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(nac - 0.2, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    if (t < ZAT) zamknijKlape(d, t, opu, ZAT)
    tasma(d, { rz: 1.95, rn: RN + 0.05, posuw: 20 })
    led(d, 'g')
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
  const ter = T(9, 'termicznych')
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
    krag: { p: [0, H.WYL[1] - 0.55, H.WYL[2] + 2], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      d.otworz(1)
      led(d, 'g')
      d.etykiety({ posuw: 0.2, wystaje: 0.6, druk: 'puste' })
      const g = k(t, wyj + 0.12, wyj + 0.95, Easing.bezier(0.5, 0, 0.8, 0.5))
      tasma(d, g < 1 ? { rz: 1.95, rn: RN + 0.05, posuw: 20 } : null)
      d.kalka.position.set(-7 * g, 20 * g, 34 * g)
      d.dod.pokazMonitor(MON, -0.04, { warstwy: [warstwa(H.gk ? 'druk-gk420t' : 'druk-gc420t', DRUK), ...(t < PDR ? [] : [warstwa(t < zmi + 0.06 ? 'druk-transfer-a' : 'druk-termiczny-a', DRUK)])] })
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

  // ═════ 10. Nowa taśma, a dioda dalej miga: czujnik; plansza serwisu ═════
  const dal = T(10, 'dioda')
  const czu = T(10, 'czujnik')
  const zgl = T(10, 'zgłoś')
  const ZAM = dal - 0.2
  const k10: Kl[] = [
    kl(s10, K.tasma, { az: -22, el: 24, dm: 1.12, cel: W(0, 24.4, -6) }),
    kl(T(10, 'nowa'), K.tasma, { az: -16, el: 20, dm: 1.2, cel: W(0, 22.4, -5) }),
    kl(dal + 0.05, K.przod, { az: -10, el: 26, dm: 0.86, cel: [0, H.YG * 0.56, 1] }),
    kl(T(10, 'miga') + 0.2, K.panel, { el: 50, dm: 0.92 }),
    kl(zgl + 0.1, K.panel, { az: -3, el: 45, dm: 0.84 }),
  ]
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    if (t < ZAM - 0.62) d.otworz(1)
    else zamknijKlape(d, t, ZAM - 0.62, ZAM)
    tasma(d, { rz: 1.95, rn: RN + 0.05, posuw: 20 })
    wyciecia(d)
    etyk(d, 0)
    led(d, 'r', bl(t, dal))
    return c
  }
  B.ujecie({ od: s10, krag: { p: TRYB, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: dal + 0.02, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('czujnik może być uszkodzony', czu - 0.05, zgl - 0.12)
  B.dz('pokrywa', ZAM - 0.4, 0.6)
  B.dz('uderzenie', ZAM, 0.7)
  B.dz('lampka', dal + 0.04, 0.9)
  B.dz('lampka', dal + 1.02, 0.6)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420tBrakTasmy = utworzFilm('GK420t', brakTasmy, ['druk-gk420t', 'druk-termiczny-a', 'druk-transfer-a'])
export const Gc420tBrakTasmy = utworzFilm('GC420t', brakTasmy, ['druk-gc420t', 'druk-termiczny-a', 'druk-transfer-a'])
