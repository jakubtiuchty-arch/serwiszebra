import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lerp3, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { kabelDoZas, listwa, mZas, nic, stawWtyke, trasaDruk, trasaSieci, trasaZas, wGniazdku, wListwie, zasilacz, type Gn, type Wt, type Zasil } from './pradGk'
import type { Poza } from './Zasoby'
import { Fala, Licznik, Svg, chwilaModelu } from './zegar'
import { ZIEL, ZOLTE, Zakaz, haslo, kl, led, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarka się nie włącza, dioda nie świeci (GK420d, GK420t, GC420d, GC420t).
// Motyw: droga prądu. Jasna linia płynie gniazdko → zasilacz → drukarka. Gdzie się urywa, tam film staje i sprawdza ten element:
// przełącznik z tyłu, obie wtyczki, dioda zasilacza, listwa, zasilacz. Na końcu dochodzi do diody: żółta, potem zielona i kadr zmienia kolor razem z nią.
// Fakty (instrukcje GK420/GC420): przełącznik z tyłu, górna część włącza; zasilacz zewnętrzny z diodą, kabel do gniazdka i kabel do drukarki;
// zasilacz, który był z drukarką; po włączeniu żółta ok. 10 s, potem zielona; nie otwierać zasilacza ani drukarki.

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const ZG = H.ZL.zas // gniazdo zasilania z tyłu drukarki
  const zt = ZG[2]
  const slowo = { el: 9, cel: [0, YG * 0.69, 0] as V3 }
  const dio = (t: number, dm: number, az = -12, el = 50): Kl => kl(t, K.dioda, { az, el, dm, cel: H.LED })
  const tyl = (t: number, az: number, dm: number, el = 15): Kl => kl(t, K.wlacznik, { az, el, dm })
  const pusta = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
    led(d, null)
  }

  // ───── stałe miejsca z tyłu: drukarka z lewej, zasilacz w środku, gniazdko z prawej (kamera patrzy od tyłu) ─────
  const ZAS: Zasil = { poz: [Math.min(-19, ZG[0] - 16), 0, zt - 11], obrY: Math.PI + 0.12 }
  const M = mZas(ZAS)
  // kabel do drukarki: jeden łagodny łuk po podłodze, od wtyczki do boku zasilacza
  const ogonZas = (z: Zasil, sr: V3[]): V3[] => [...sr, ...kabelDoZas(z).slice(1)]
  const OGON = ogonZas(ZAS, [[ZG[0] - 1.3, 0.45, zt - 10.2]])
  const Y = (150 * Math.PI) / 180
  const GA: Gn = { p: [-58, 13, zt - 7], y: Y }
  const LIS: V3 = [-46, 0, zt - 27]
  const srSc: V3[] = [[-36, 0.4, zt - 14], [-44, 0.4, zt - 18], [-50, 3.6, zt - 21]]
  const srLi: V3[] = [[-35.5, 0.4, zt - 13], [-41, 1.6, zt - 17], [-46, 8.4, zt - 22.5]]
  const TZ = trasaZas(ZAS)
  const TD = trasaDruk(ZG, 1, OGON)
  const TSk = trasaSieci(ZAS, srSc, wGniazdku(GA, 0))
  /** zasilacz z oboma kablami; xd = wtyczka w drukarce, q = wtyczka sieciowa, sr = kabel sieciowy po drodze */
  const zasil = (d: DrukarkaFilm, q: Wt, sr: V3[], swieci: number, xd = 1) => {
    d.zasilanie(xd, OGON)
    zasilacz(d, 0, { ...ZAS, led: swieci, siec: { x: 1, sr: [...sr, ...stawWtyke(d, q)] } })
  }
  const cienT = (c: Kadr, p = {}) => swiatlo(c, { cienCel: [-26, 4, zt - 8], cienR: 66, ...p })
  const drzy = (t: number) => (Math.sin(t * 23) > 0.2 ? 0.01 : 0)
  const uLed = 1 - (M.led[0] - M.dc[0]) / (M.ac[0] - M.dc[0]) - 0.035 // mniej więcej tam jest dioda na wierzchu

  // ═════ 1. Nazwa modelu, zjazd do ciemnej diody; czerwone zalanie z diody i NIE WŁĄCZA SIĘ, potem dioda, która nie świeci ═════
  const nz = nazwaNaStart(B, null, { N: Math.max(1.3, Math.min(chwilaModelu(B) + 0.6, T(1, 'nie') - 0.95)) })
  const ZAL = T(1, 'nie') - 0.3
  const SLO = Math.max(ZAL + 0.28, T(1, 'nie') - 0.04)
  const DIO = Math.max(SLO + 0.95, T(1, 'dioda') - 0.04)
  const k1: Kl[] = [
    ...nz.kad,
    dio(ZAL - 0.05, 1.5, -14),
    kl(ZAL + 0.42, K.przod, { ...slowo, dm: 1.44 }),
    kl(DIO, K.przod, { ...slowo, az: -13, dm: 1.4 }),
    dio(DIO + 0.42, 1.35, -14),
    dio(s2 + 0.4, 1.1, -9),
  ]
  const w1 = haslo({ tx: 'NIE WŁĄCZA SIĘ', ref: lot((SLO + DIO) / 2, k1, { dryf: 0 }), szer: 0.8 })
  const poza1 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    pusta(d)
    if (z) w1(d, c, oknoSlowa(t, SLO, DIO + 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, SLO, SLO + 0.24, OUT)) })
    else nz.rys(d, c, t)
    return { kadr: c, ust: z ? zalane(CZERW, c) : swiatlo(c) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.34 }, poza: poza1(true) })
  B.napis('dioda nie świeci', DIO + 0.26, s2 - 0.02)
  // cienki krąg wokół ciemnej diody, żeby było wiadomo, na co patrzeć (GC420: dioda to pierścień wokół przycisku, na jasnej obudowie krąg jest ciemny)
  const krag = (od: number, doo: number, poza: Poza) => B.N.push({ od, doo, poza, el: (t, c) => { const SR = H.LED; const [x, y] = naEkran(c, SR); const [x2] = naEkran(c, [SR[0] + (H.gk ? 0.62 : 1.2), SR[1], SR[2]]); const r = Math.abs(x2 - x) * (1 + 0.5 * (1 - k(t, od, od + 0.3, OUT))); return <Svg op={k(t, od, od + 0.14) * (1 - k(t, doo - 0.12, doo))}><circle cx={x} cy={y} r={r} fill="none" stroke={H.gk ? '#FFFFFF' : '#14212C'} strokeWidth={9} /></Svg> } })
  krag(DIO + 0.4, s2 - 0.04, poza1(true))
  B.dz('szum', nz.N, 0.4)
  B.dz('uderzenie', ZAL + 0.12, 0.8)
  B.dz('uderzenie', SLO + 0.06, 1)
  B.dz('szum', DIO, 0.45)

  // ═════ 2. Jeden lot z boku na tył; górna część przełącznika wciśnięta, dalej nic ═════
  const PRZ = T(2, 'przełącznik')
  const NAC = T(2, 'naciśnij')
  const GOR = T(2, 'górną') + 0.1
  const WL: V3 = H.ZL.wlacznik
  const WG: V3 = [WL[0], WL[1] + 0.42, WL[2] - 0.12]
  const k2: Kl[] = [
    // start z boku: z przodu byłoby widać, gdzie kończy się kabel na podłodze
    kl(s2 - 0.1, K.calosc, { az: 74, el: 20, dm: 1.0 }),
    kl(PRZ + 0.6, K.calosc, { az: 118, el: 20, dm: 1.06 }),
    tyl(T(2, 'tyłu') + 0.34, 156, 1.4, 18),
    tyl(GOR - 0.1, 162, 0.92, 14),
    tyl(s3 + 0.3, 166, 0.86, 13),
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    pusta(d)
    d.zasilanie(1)
    d.wlacznik(k(t, GOR - 0.05, GOR + 0.03))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s2 - 0.08, krag: { p: H.LED, dl: 0.36 }, poza: p2 })
  B.napis('przełącznik z tyłu drukarki', T(2, 'tyłu') - 0.06, NAC - 0.06)
  B.napis('naciśnij górną część', NAC, s3 - 0.1)
  // strzałka dochodzi do górnej części i cofa się po wciśnięciu
  B.N.push({
    od: NAC + 0.04,
    doo: s3 - 0.04,
    poza: p2,
    el: (t, c) => {
      const [x, y] = naEkran(c, WG)
      const od = 118 - 96 * k(t, GOR - 0.26, GOR, IN) + 60 * k(t, GOR + 0.12, GOR + 0.4, OUT)
      const we = k(t, NAC + 0.04, NAC + 0.3, SPR) * (1 - k(t, s3 - 0.2, s3 - 0.06))
      return (
        <Svg op={we}>
          <g transform={`translate(${x + od * 0.86} ${y - od * 0.5}) rotate(-30)`}>
            <path d="M0 0L46 -34V-15H176V15H46V34Z" fill={ZOLTE} stroke="#FFFFFF" strokeWidth={9} strokeLinejoin="round" />
          </g>
        </Svg>
      )
    },
  })
  B.N.push({ od: GOR, doo: GOR + 0.6, poza: p2, el: (t, c) => { const [x, y] = naEkran(c, WG); return <Fala t={t} a={GOR} x={x} y={y} r0={30} r1={190} kol={ZOLTE} /> } })
  B.dz('szum', s2, 0.5)
  B.dz('szum', PRZ + 0.5, 0.35)
  B.dz('przelacznik', GOR, 1)

  // ═════ 3. Dalej nic: zasilacz i jego dwa kable, linia pokazuje je po kolei; obie wtyczki do końca ═════
  const zas = T(3, 'zasilacz')
  const jed = T(3, 'jeden')
  const gn = T(3, 'gniazdka')
  const dru = T(3, 'drugi')
  const drk = T(3, 'drukarki')
  const wci = T(3, 'wciśnij')
  const KON = T(3, 'końca') + 0.02
  const POD = wci - 0.1
  const LOT3 = T(3, 'sprawdź') - 0.24
  const p3d: Poza = (d, t) => { const c = lot(t, [dio(s3 - 0.1, 1.35, -16), dio(LOT3 + 0.4, 1.12, -9)]); pusta(d); d.wlacznik(1); return { kadr: c, ust: swiatlo(c) } }
  B.ujecie({ od: s3 - 0.08, doo: LOT3 + 0.5, krag: { p: WL, dl: 0.34 }, poza: p3d })
  krag(s3 + 0.22, LOT3 + 0.02, p3d)
  const k3: Kl[] = [
    { t: LOT3, az: 150, el: 22, d: 74 * H.F, cel: [-9, 5, zt - 5], fov: 26 },
    { t: zas + 0.4, az: 160, el: 25, d: 58, cel: [-17, 3, zt - 9], fov: 26 },
    { t: jed - 0.28, az: 163, el: 26, d: 53, cel: [-18, 2.8, zt - 10], fov: 26 },
    { t: gn - 0.1, az: 166, el: 17, d: 116, cel: [-29, 6.4, zt - 9], fov: 26 },
    { t: dru + 0.3, az: 167, el: 17, d: 112, cel: [-27, 6.4, zt - 9], fov: 26 },
    { t: wci + 0.6, az: 169, el: 17, d: 106, cel: [-25, 6, zt - 9], fov: 26 },
  ]
  const xd = (t: number) => lerp(0.62, 1, k(t, KON - 0.16, KON, IN))
  const wys = (t: number) => 2.8 * (1 - k(t, KON - 0.16, KON, IN))
  const TS2 = trasaSieci(ZAS, srSc, wGniazdku(GA, 2.8))
  const TD2 = trasaDruk(ZG, 0.62, OGON)
  B.ujecie({
    od: LOT3,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      pusta(d)
      d.wlacznik(1)
      zasil(d, wGniazdku(GA, 2.8), srSc, 0, 0.62)
      d.dod.sciana(GA.p, GA.y)
      // linia pokazuje oba kable: najpierw do gniazdka, potem do drukarki
      const a = k(t, jed - 0.04, gn + 0.14, IO)
      if (a > 0) nic(d, 0, TS2, 1 - a, 1, c, { glowa: 0 })
      const b = k(t, dru - 0.04, drk + 0.16, IO)
      if (b > 0) nic(d, 1, TD2, 0, b, c, { glowa: b < 1 ? 1 : 0 })
      return { kadr: c, ust: cienT(c) }
    },
  })
  B.napis('sprawdź zasilacz', zas - 0.06, jed - 0.2)
  B.podpis('do gniazdka', GA.p, gn - 0.02, POD, -300, 230)
  B.podpis('do drukarki', [ZG[0] - 0.4, 1.9, zt - 0.6], drk - 0.02, POD, 430, -260)
  B.dz('szum', LOT3, 0.45)
  B.dz('klik', zas, 0.5)
  B.dz('prad', jed, 0.4)
  B.dz('dotyk', gn, 0.6)
  B.dz('prad', dru, 0.4)
  B.dz('dotyk', drk, 0.6)
  // kadr dzieli się na dwa: z lewej drukarka, z prawej gniazdko; obie wtyczki wchodzą naraz
  const kL: Kl[] = [
    { t: POD, az: 146, el: 20, d: 40, cel: [ZG[0], 2, zt - 1.5], fov: 26 },
    { t: s4 + 0.4, az: 150, el: 18, d: 31, cel: [ZG[0], 1.8, zt - 1.5], fov: 26 },
  ]
  const SG: V3 = [GA.p[0] + 2 * Math.sin(Y), GA.p[1] - 0.6, GA.p[2] + 2 * Math.cos(Y)]
  const kP: Kl[] = [
    { t: POD, az: 194, el: 12, d: 48, cel: SG, fov: 26 },
    { t: s4 + 0.4, az: 190, el: 11, d: 39, cel: SG, fov: 26 },
  ]
  const wtyki2 = (d: DrukarkaFilm, t: number, c: Kadr) => {
    pusta(d)
    d.wlacznik(1)
    zasil(d, wGniazdku(GA, wys(t)), srSc, 0, xd(t))
    d.dod.sciana(GA.p, GA.y)
    const p = k(t, KON + 0.1, KON + 0.8, IO)
    if (p > 0) nic(d, 0, TSk, 0, p, c)
  }
  const X = (t: number) => lerp(1930, 960, k(t, POD, POD + 0.34, IO))
  const pL: Poza = (d, t) => { const c = wBok(lot(t, kL), -0.25); wtyki2(d, t, c); return { kadr: c, ust: cienT(c, { cienCel: [0, 4, zt], cienR: 40 }) } }
  B.ujecie({ od: POD + 0.3, poza: pL })
  B.ujecie({ od: POD, doo: POD + 0.31, sc: (t) => `M0 0H${(1930 - X(t)).toFixed(1)}V1080H0Z`, poza: pL })
  B.ujecie({ od: POD, doo: s4 + 0.4, sc: (t) => `M${X(t).toFixed(1)} 0H1920V1080H${X(t).toFixed(1)}Z`, poza: (d, t) => { const c = wBok(lot(t, kP), 0.25); wtyki2(d, t, c); return { kadr: c, ust: cienT(c, { cienCel: GA.p, cienR: 40 }) } } })
  B.N.push({ od: POD, doo: s4 - 0.02, el: (t) => { const sz = 10 * (1 - k(t, s4 - 0.24, s4 - 0.06)); return <div style={{ position: 'absolute', left: X(t) - sz / 2, top: 0, width: sz, height: 1080, background: '#FFFFFF' }} /> } })
  B.napis('wciśnij obie wtyczki do końca', wci + 0.1, s4 - 0.1)
  B.dz('szum', POD, 0.4)
  B.dz('wtyczka', KON - 0.04, 0.9)
  B.dz('uderzenie', KON, 0.5)
  B.dz('prad', KON + 0.12, 0.45)

  // ═════ 4. Linia dopływa do zasilacza, zapala się na nim dioda ═════
  const ZIE = T(4, 'dioda')
  const LED3 = ZIE - 0.04
  const omi = T(5, 'omiń')
  const k4: Kl[] = [
    { t: s4 - 0.06, az: 168, el: 25, d: 54, cel: [-23, 2.6, zt - 11.5], fov: 26 },
    { t: ZIE - 0.3, az: 164, el: 31, d: 38, cel: [-18, 3, zt - 11], fov: 26 },
    { t: ZIE + 0.4, az: 160, el: 35, d: 28, cel: lerp3(M.led, M.wierzch, 0.3), fov: 26 },
    { t: omi - 0.3, az: 157, el: 36, d: 25, cel: lerp3(M.led, M.wierzch, 0.26), fov: 26 },
  ]
  B.ujecie({
    od: s4 - 0.06,
    krag: { p: ZG, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      pusta(d)
      d.wlacznik(1)
      zasil(d, wGniazdku(GA, 0), srSc, k(t, LED3, LED3 + 0.07) * (1 - k(t, s5 + 0.06, s5 + 0.12)))
      d.dod.sciana(GA.p, GA.y)
      const a = k(t, s4 + 0.1, LED3 - 0.34, IO)
      const z = k(t, LED3 - 0.34, LED3, (v) => v) * uLed
      const zn = k(t, s5 + 0.02, s5 + 0.36, IN) // prąd się urywa: linia cofa się do gniazdka
      if (zn < 1) nic(d, 0, TSk, 0.3, lerp(1, 0.3, zn) * (a < 1 ? lerp(0.62, 1, a) : 1), c, { glowa: a < 1 || zn > 0 ? 1 : 0 })
      if (z > 0 && zn <= 0) nic(d, 0, TZ, 0, z, c, { glowa: z < uLed ? 1 : 0, wylot: true })
      return { kadr: c, ust: cienT(c) }
    },
  })
  B.podpis('dioda zasilacza', M.led, ZIE + 0.08, s5 - 0.02, 330, 250, { tlo: ZIEL, kol: '#FFFFFF' })
  B.napis('prąd dochodzi do zasilacza', T(4, 'prąd') - 0.04, s5 - 0.06)
  B.dz('prad', s4 + 0.2, 0.5)
  B.dz('lampka', LED3, 0.9)
  B.dz('dotyk', LED3 + 0.1, 0.5)

  // ═════ 5–6. Dioda gaśnie: listwa na znaku zakazu, wtyczka prosto do ściany; potem trzydzieści sekund poza gniazdkiem i jeszcze raz ═════
  const lis = T(5, 'listwę')
  const pod = T(5, 'podłącz')
  const W1 = T(5, 'ściany') - 0.02
  const LZ = W1 + 0.5
  const ODL = T(6, 'gniazdka') - 0.12
  const TRZ = T(6, 'trzydzieści')
  const W2 = T(6, 'raz') + 0.04
  const LZ2 = W2 + 0.44
  const k5: Kl[] = [
    { t: omi - 0.3, az: 157, el: 36, d: 25, cel: lerp3(M.led, M.wierzch, 0.26), fov: 26 },
    { t: omi + 0.3, az: 166, el: 32, d: 74, cel: [-38, 3, zt - 19], fov: 26 },
    { t: pod - 0.1, az: 168, el: 31, d: 68, cel: [-40, 3, zt - 20], fov: 26 },
    { t: W1 - 0.2, az: 176, el: 19, d: 76, cel: [-49, 9, zt - 14], fov: 26 },
    { t: LZ, az: 172, el: 22, d: 82, cel: [-42, 7, zt - 13], fov: 26 },
    { t: ODL, az: 176, el: 18, d: 70, cel: [-49, 9.4, zt - 13], fov: 26 },
    { t: W2 - 0.1, az: 179, el: 16, d: 62, cel: [-51, 10, zt - 13], fov: 26 },
    { t: s7 + 0.3, az: 172, el: 22, d: 80, cel: [-42, 7, zt - 13], fov: 26 },
  ]
  const OBL = 0.16
  const LWT = wListwie(LIS, OBL, 1)
  /** wtyczka sieciowa: z listwy w górę, w powietrzu obraca się do ściany i wchodzi w gniazdko; w scenie 6 wychodzi na 30 sekund i wraca */
  const wt5 = (t: number): Wt => {
    const up = k(t, pod - 0.02, pod + 0.3, OUT)
    const lec = k(t, pod + 0.16, W1 - 0.16, IO)
    const wsu = k(t, W1 - 0.12, W1, IN)
    const poza = k(t, ODL, ODL + 0.26, OUT) * (1 - k(t, W2 - 0.34, W2, IN))
    const q = wGniazdku(GA, 5 * (1 - wsu) + 8.5 * poza)
    const p = lerp3([LWT.poz[0], LWT.poz[1] + 6 * up, LWT.poz[2]], q.poz, lec)
    p[1] += 3 * Math.sin(Math.PI * lec) - 0.8 * poza
    return { poz: p, obrY: lerp(Math.PI, Y, lec), obrX: (-Math.PI / 2) * (1 - lec) - 0.1 * poza }
  }
  const sr5 = (t: number): V3[] => {
    const lec = k(t, pod + 0.1, W1 - 0.1, IO)
    const up = k(t, pod - 0.02, pod + 0.3, OUT) * (1 - lec) // kabel idzie w górę razem z wtyczką
    return srLi.map((p, i) => { const q = lerp3(p, srSc[i], lec); return [q[0], q[1] + (i ? 2.4 * Math.sin(Math.PI * lec) : 0) + [0, 2.4, 6.4][i] * up, q[2]] })
  }
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    pusta(d)
    d.wlacznik(1)
    const swieci = k(t, LZ, LZ + 0.07) * (1 - k(t, ODL + 0.1, ODL + 0.18)) + k(t, LZ2, LZ2 + 0.07)
    zasil(d, wt5(t), sr5(t), swieci)
    d.dod.sciana(GA.p, GA.y)
    // listwa bez wtyczki odjeżdża za swoim kablem poza kadr
    const od = k(t, pod + 0.36, W1 - 0.1, IO)
    if (od < 1) listwa(d, [LIS[0] - 66 * od, 0, LIS[2] - 9 * od], OBL, [[-66 - 66 * od, 0.4, zt - 26 - 9 * od], [-90 - 66 * od, 0.4, zt - 31 - 9 * od], [-128 - 66 * od, 0.4, zt - 33 - 9 * od]])
    for (const [w, l, zn] of [[W1, LZ, ODL], [W2, LZ2, 1e9]]) {
      if (t < w + 0.04 || t > zn + 0.24) continue
      const a = k(t, w + 0.04, l - 0.1, IO)
      const cofa = k(t, zn, zn + 0.24, IN)
      nic(d, 0, TSk, cofa, a, c, { glowa: a < 1 ? 1 : 0 })
      const z = k(t, l - 0.12, l, (v) => v) * uLed
      if (z > 0 && cofa <= 0) nic(d, 0, TZ, 0, z, c, { glowa: 0, wylot: true })
    }
    return { kadr: c, ust: cienT(c) }
  }
  B.ujecie({ od: omi - 0.3, poza: p5 })
  B.podpis('nie świeci', M.led, T(5, 'nie') + 0.02, omi - 0.36, 330, 250)
  B.napis('omiń listwę i przedłużacz', omi + 0.04, pod - 0.1)
  B.N.push({ od: lis - 0.02, doo: pod + 0.1, el: (t, c) => <Zakaz t={t} od={lis} doo={pod + 0.08} kadr={c} p={[LIS[0], 2, LIS[2]]} r={210} /> })
  B.napis('prosto do ściany', T(5, 'prosto') - 0.04, s6 + 0.1)
  B.dz('lampka', s5 + 0.06, 0.8)
  B.dz('szum', omi - 0.05, 0.5)
  B.dz('uderzenie', lis + 0.28, 0.8)
  B.dz('oderwij', pod + 0.06, 0.4)
  B.dz('szum', pod + 0.4, 0.4)
  B.dz('wtyczka', W1 - 0.04, 0.9)
  B.dz('prad', W1 + 0.08, 0.5)
  B.dz('lampka', LZ, 0.9)
  // 6: licznik trzydziestu sekund przy wyjętej wtyczce
  const L6: [number, number] = [TRZ - 0.14, W2 - 0.3]
  B.N.push({ od: L6[0], doo: W2 + 0.1, el: (t) => <Licznik t={t} od={L6[0]} doo={W2 + 0.08} x={520} y={560} n={Math.round(30 * k(t, L6[0] + 0.1, L6[1], (v) => v))} jedn="s" rozm={210} /> })
  B.napis('odłącz zasilacz od gniazdka', T(6, 'odłącz') + 0.08, TRZ + 0.3)
  B.napis('na trzydzieści sekund', TRZ + 0.46, T(6, 'podłącz') - 0.06)
  B.napis('podłącz jeszcze raz', T(6, 'podłącz') + 0.1, s7 - 0.08)
  B.dz('oderwij', ODL, 0.5)
  B.dz('lampka', ODL + 0.12, 0.6)
  B.dz('licznik', L6[0] + 0.1, 0.4)
  B.dz('wtyczka', W2 - 0.04, 0.9)
  B.dz('prad', W2 + 0.08, 0.5)
  B.dz('lampka', LZ2, 0.8)

  // ═════ 7. Właściwy zasilacz: linia dochodzi do drukarki; inny jest za słaby i linia staje w połowie kabla ═════
  const byl = T(7, 'który')
  const in7 = T(7, 'inny')
  const sla = T(7, 'słaby')
  const F7 = 1.17 / H.F
  const inny = (t: number): Zasil => {
    const w = 46 * (1 - k(t, in7 - 0.14, in7 + 0.4, OUT))
    return { poz: [-20.4 - w, 0, zt - 22], obrY: Math.PI + 0.12, sk: 0.68, led: 1, dc: [[42 - w, 0.24, zt - 40], [12 - w, 0.24, zt - 34], [-3 - w, 0.24, zt - 27]], siec: { x: 1, sr: [[-36 - w, 0.4, zt - 23], [-54 - w, 0.4, zt - 20], [-92 - w, 0.4, zt - 14]] } }
  }
  const TI = trasaDruk([42, 0.24, zt - 40], 1, kabelDoZas({ ...inny(in7 + 1) }, [[12, 0.24, zt - 34], [-3, 0.24, zt - 27]]))
  const k7: Kl[] = [
    kl(s7 - 0.06, K.tyl, { az: 150, el: 23, dm: 1.02 * F7, cel: [-6, 6, zt] }),
    kl(byl, K.tyl, { az: 158, el: 28, dm: 0.88 * F7, cel: [-10.5, 5, zt - 4] }),
    kl(in7 - 0.1, K.tyl, { az: 161, el: 30, dm: 0.82 * F7, cel: [-12.5, 4.2, zt - 7] }),
    kl(in7 + 0.4, K.tyl, { az: 165, el: 33, dm: 0.9 * F7, cel: [-13.6, 4, zt - 11] }),
    kl(s8 + 0.3, K.tyl, { az: 167, el: 34, dm: 0.86 * F7, cel: [-14, 3.8, zt - 12] }),
  ]
  const DAL: [Wt, V3[]] = [{ poz: [-92, 1.9, zt - 2], obrY: Math.PI / 2, obrX: 0 }, [[-36, 0.5, zt - 13], [-52, 0.5, zt - 9], [-70, 0.5, zt - 5]]]
  B.ujecie({
    od: s7 - 0.06,
    krag: { p: M.led, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      pusta(d)
      d.wlacznik(1)
      zasil(d, ...DAL, 1)
      const a = k(t, s7 + 0.3, byl + 0.1, IO)
      if (a > 0 && t < in7 + 0.1) nic(d, 1, TD, k(t, in7 - 0.3, in7 + 0.1, IN), a, c, { glowa: a < 1 ? 1 : 0 })
      if (t > in7 - 0.16) zasilacz(d, 1, inny(t))
      const b = k(t, in7 + 0.42, sla - 0.06, OUT) * 0.1
      if (b > 0) nic(d, 0, TI, 0, b - drzy(t), c, { px: 4 })
      return { kadr: c, ust: swiatlo(c, { cienCel: [-10, 4, zt - 6], cienR: 48 }) }
    },
  })
  B.napis('oryginalny zasilacz', T(7, 'zasilacza') - 0.1, in7 - 0.12)
  B.podpis('był z drukarką', M.wierzch, T(7, 'był') - 0.06, s8 - 0.12, 60, -180, { tlo: ZIEL, kol: '#FFFFFF' })
  B.napis('inny może być za słaby', in7 - 0.02, s8 - 0.12)
  B.podpis('za słaby', (t) => mZas(inny(t)).bok, T(7, 'za') - 0.06, s8 - 0.12, 320, 60, { tlo: CZERW, kol: '#FFFFFF' })
  B.dz('prad', s7 + 0.34, 0.45)
  B.dz('dotyk', byl + 0.1, 0.6)
  B.dz('nasun', in7 + 0.1, 0.6)
  B.dz('dotyk', T(7, 'za'), 0.7)

  // ═════ 8. Dioda: na „żółto” kadr robi się żółty, na „zielono” zielony, GOTOWE ═════
  const ZOL = T(8, 'żółto') - 0.1
  const ZIL = T(8, 'zielono') - 0.1
  const GOT = Math.max(ZIL + 0.28, T(8, 'gotowe') - 0.12)
  const k8: Kl[] = [
    dio(s8 - 0.1, 1.6, -16),
    dio(ZOL, 1.2, -10),
    kl(ZOL + 0.5, K.przod, { az: -20, el: 30, dm: 1.16, cel: [0, YG * 0.6, 1] }),
    kl(ZIL, K.przod, { az: -16, el: 32, dm: 1.06, cel: [0, YG * 0.6, 1] }),
    kl(GOT + 0.16, K.przod, { ...slowo, el: 10, az: -12, dm: 1.44 }),
    kl(s9 + 0.4, K.przod, { ...slowo, el: 10, az: -9, dm: 1.38 }),
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot((GOT + s9) / 2, k8, { dryf: 0 }), szer: 0.72 })
  const poza8 = (z: 0 | 1 | 2): Poza => (d, t) => {
    const c = lot(t, k8)
    const p = 5.4 * k(t, GOT, GOT + 0.62, (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: p > 0 ? 'druk' : 'puste' })
    if (t < ZIL) led(d, 'y', k(t, ZOL - 0.1, ZOL - 0.03))
    else led(d, 'g')
    if (z === 2) w8(d, c, oknoSlowa(t, GOT, s9 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, GOT, GOT + 0.24, OUT)) })
    return { kadr: c, ust: z ? zalane(z === 1 ? ZOLTE : ZIEL, c) : swiatlo(c) }
  }
  B.ujecie({ od: s8 - 0.08, krag: { p: [ZG[0], 5, zt], dl: 0.36 }, poza: poza8(0) })
  B.ujecie({ od: ZOL, krag: { p: H.LED, dl: 0.38 }, poza: poza8(1) })
  B.ujecie({ od: ZIL, krag: { p: H.LED, dl: 0.38 }, poza: poza8(2) })
  B.napis('najpierw żółta', ZOL + 0.16, ZIL + 0.02)
  B.dz('lampka', ZOL - 0.08, 0.9)
  B.dz('uderzenie', ZOL + 0.14, 0.6)
  B.dz('lampka', ZIL, 1)
  B.dz('uderzenie', ZIL + 0.14, 1)
  B.dz('uderzenie', GOT + 0.06, 0.8)
  B.dz('druk', GOT, 0.4, { dl: 0.62 })

  // ═════ 9. Dalej nic: czerwone zalanie, zasilacz albo płyta główna; nie otwierać, serwis ═════
  const usz = T(9, 'uszkodzony')
  const za9 = T(9, 'zasilacz')
  const ply = T(9, 'płyta')
  const nie = T(9, 'nie')
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  B.ujecie({
    od: s9 - 0.04,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [dio(s9 - 0.1, 1.9, -16), dio(usz + 0.3, 1.5, -8)])
      pusta(d)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  const kT: Kl[] = [
    kl(usz - 0.12, K.tyl, { az: 150, el: 22, dm: 1.06 * F7, cel: [-6, 6, zt] }),
    kl(za9 + 0.2, K.tyl, { az: 158, el: 25, dm: 0.96 * F7, cel: [-8.6, 5.4, zt - 3] }),
    kl(q.zgl + 0.3, K.tyl, { az: 162, el: 25, dm: 0.9 * F7, cel: [-8.6, 5.4, zt - 3] }),
  ]
  const PLY: V3 = [-1, 5.4, zt + 0.6]
  B.ujecie({
    od: usz - 0.12,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, kT)
      pusta(d)
      d.wlacznik(1)
      zasil(d, ...DAL, 0)
      return { kadr: c, ust: zalane(CZERW, c, { cienCel: [-10, 4, zt - 6], cienR: 48 }) }
    },
  })
  B.napis('dioda dalej nie świeci', T(9, 'dalej') - 0.02, usz - 0.14)
  B.podpis('zasilacz', M.wierzch, za9 - 0.04, nie - 0.1, 60, -200)
  B.podpis('płyta główna', PLY, ply - 0.04, nie - 0.1, -220, -330)
  B.napis('nie otwieraj ich', nie, q.zgl - 0.14)
  for (const [i, p] of [M.sr, PLY].entries()) B.N.push({ od: nie + 0.06 + 0.2 * i, doo: q.zgl + 0.1, el: (t, c) => { const [x, y] = naEkran(c, p); return <><Svg op={k(t, nie + 0.08 + 0.2 * i, nie + 0.3 + 0.2 * i) * (1 - k(t, q.zgl - 0.08, q.zgl + 0.08))}><circle cx={x} cy={y} r={126} fill="rgba(255,255,255,.92)" /></Svg><Zakaz t={t} od={nie + 0.08 + 0.2 * i} doo={q.zgl + 0.08} kadr={c} p={p} r={104} /></> } })
  B.dz('uderzenie', s9 + 0.18, 0.9)
  B.dz('szum', usz - 0.1, 0.35)
  B.dz('dotyk', za9, 0.6)
  B.dz('dotyk', ply, 0.6)
  B.dz('prasa', nie + 0.3, 0.6)
  scenaKoncowa(B, { ...q, p: M.sr, reszta: (d) => d.barwiaca({}) })
  return q
}

export const Gk420dNieWlaczaSie = utworzFilm('GK420d', film)
export const Gk420tNieWlaczaSie = utworzFilm('GK420t', film)
export const Gc420dNieWlaczaSie = utworzFilm('GC420d', film)
export const Gc420tNieWlaczaSie = utworzFilm('GC420t', film)
