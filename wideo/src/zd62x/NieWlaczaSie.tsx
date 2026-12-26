import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, lerp3, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { WYS_PODSTAWY } from './opcje'
import { IKONY } from './panele'
import { listwa, naTrasie, nic, drugieGniazdko, stawWtyke, trasaDruk, trasaPanelu, trasaSieci, trasaZas, wGniazdku, wListwie, wtykAku, type Gn, type Wt } from './prad'
import type { Poza } from './Zasoby'
import { SWIECI, ZIEL, Zakaz, haslo, kl, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'
import { kabelDoZas, mZas, zasilacz, type Zasil } from './zasilacz'

// Drukarka się nie włącza (ZD620d, ZD620t, ZD621d, ZD621t): nie świeci żadna dioda.
// Motyw: droga prądu. Jasna linia płynie gniazdko → zasilacz → drukarka → diody. Gdzie się urywa, tam film staje i sprawdza ten element:
// wtyczki, zielona dioda zasilacza, listwa, zasilacz, przycisk, akumulator. Na końcu dochodzi do pierwszej diody i kadr robi się zielony.

/** brak prądu: kadr gaśnie razem z panelem */
const NOC = '#2F3D4A'

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const ZG = H.ZL.zas // gniazdo zasilania z tyłu drukarki
  const zt = ZG[2]

  // ───── stałe miejsca z tyłu: drukarka z lewej, zasilacz w środku, gniazdka z prawej (kamera patrzy od tyłu) ─────
  const ZAS: Zasil = { poz: [-19, 0, zt - 11], obrY: Math.PI + 0.12 }
  const M = mZas(ZAS)
  const SRD: V3[] = [[ZG[0] - 2.4, 0.5, zt - 8.6]]
  const OGON = kabelDoZas(ZAS, SRD)
  const Y = (150 * Math.PI) / 180
  const GA: Gn = { p: [-58, 13, zt - 7], y: Y }
  const GB: Gn = { p: [GA.p[0] + 8.5 * Math.cos(Y), 13, GA.p[2] - 8.5 * Math.sin(Y)], y: Y }
  const LIS: V3 = [-46, 0, zt - 27]
  const srSc: V3[] = [[-36, 0.4, zt - 14], [-44, 0.4, zt - 18], [-50, 3.6, zt - 21]]
  const srLi: V3[] = [[-35.5, 0.4, zt - 13], [-41, 1.6, zt - 17], [-46, 8.4, zt - 22.5]]
  const srB: V3[] = [[-37, 0.4, zt - 15], [-48, 0.4, zt - 21], [-56, 3.4, zt - 25.5]]
  const TZ = trasaZas(ZAS)
  const TD = trasaDruk(ZG, 1, OGON)
  /** zasilacz z oboma kablami; xd = wtyczka w drukarce, q = wtyczka sieciowa, sr = kabel sieciowy po drodze */
  const zasil = (d: DrukarkaFilm, q: Wt, sr: V3[], led: number, xd = 1) => {
    d.zasilanie(xd, OGON)
    zasilacz(d, 0, { ...ZAS, led, siec: { x: 1, sr: [...sr, ...stawWtyke(d, q)] } })
  }
  const cienT = (c: Kadr, p = {}) => swiatlo(c, { cienCel: [-26, 4, zt - 8], cienR: 66, ...p })
  const drzy = (t: number) => (Math.sin(t * 23) > 0.2 ? 0.01 : 0)

  // ═════ 1. Nazwa modelu, przycisk zasilania dwa razy bez skutku; kadr gaśnie od przycisku, NIE WŁĄCZA SIĘ, ciemne diody ═════
  const nz = nazwaNaStart(B, null)
  const GAS = T(1, 'nie') - 0.36
  const ZAD = T(1, 'żadna') - 0.14
  const P1: [number, number] = [nz.N + 0.5, nz.N + 0.78]
  const P2: [number, number] = [GAS - 0.42, GAS - 0.08]
  const slowo = { el: 9, cel: [0, H.YG * 0.69, 0] as V3 }
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.46, K.panel, { dm: 1.02 }),
    kl(GAS, K.panel, { az: -3, dm: 0.92 }),
    kl(GAS + 0.52, K.przod, { ...slowo, dm: 1.44 }),
    kl(ZAD - 0.04, K.przod, { ...slowo, az: -6, dm: 1.4 }),
    kl(ZAD + 0.42, K.diody, { dm: 1.2 }),
    kl(s2 + 0.4, K.diody, { az: -2, dm: 1.04 }),
  ]
  const w1 = haslo({ tx: 'NIE WŁĄCZA SIĘ', ref: lot(GAS + 0.9, k1, { dryf: 0 }), szer: 0.79 })
  const poza1 = (noc: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    stan(d, H, 'zgaszona', t)
    d.zasilanie(null) // kabel dopiero w scenie 2: z góry wygląda jak antena
    d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
    d.wcisnij('moc', trzymaj(t, ...P1) + trzymaj(t, ...P2))
    if (noc) w1(d, c, oknoSlowa(t, GAS + 0.36, ZAD + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, GAS + 0.36, GAS + 0.6, OUT)) })
    else nz.rys(d, c, t)
    return { kadr: c, ust: noc ? zalane(NOC, c) : swiatlo(c) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  B.ujecie({ od: GAS, krag: { p: H.GUZ.moc, dl: 0.36 }, poza: poza1(true) })
  B.R.push({ i: 'moc', od: P1[0], doo: P1[1] }, { i: 'moc', od: P2[0], doo: P2[1] })
  B.napis('żadna dioda nie świeci', ZAD + 0.18, s2 - 0.12)
  B.dz('szum', nz.N, 0.4)
  B.dz('klik', P1[0], 0.9)
  B.dz('klik', P2[0], 0.9)
  B.dz('prasa', GAS + 0.06, 0.7)
  B.dz('uderzenie', GAS + 0.34, 1)
  B.dz('szum', ZAD, 0.45)

  // ═════ 2. Jeden lot dookoła na tył: zasilacz, kabel do gniazdka i kabel do drukarki; obie wtyczki do końca ═════
  const zas = T(2, 'zasilacza')
  const jed = T(2, 'jeden')
  const gn = T(2, 'gniazdka')
  const dru = T(2, 'drugi')
  const drk = T(2, 'drukarki')
  const wci = T(2, 'wciśnij')
  const KON = T(2, 'końca') + 0.02
  const POD = wci - 0.1
  const k2: Kl[] = [
    kl(s2 - 0.1, K.diody, { az: -2, dm: 1.06 }),
    { t: s2 + 0.42, az: 46, el: 17, d: 62 * H.F, cel: [-2, 7, -2], fov: 26 },
    { t: s2 + 0.8, az: 112, el: 19, d: 72 * H.F, cel: [-8, 5, -8], fov: 26 },
    { t: zas + 0.34, az: 160, el: 25, d: 58, cel: [-17, 3, zt - 9], fov: 26 },
    { t: jed - 0.28, az: 163, el: 26, d: 53, cel: [-18, 2.8, zt - 10], fov: 26 },
    { t: gn - 0.1, az: 166, el: 17, d: 116, cel: [-29, 6.4, zt - 9], fov: 26 },
    { t: dru + 0.3, az: 167, el: 17, d: 112, cel: [-27, 6.4, zt - 9], fov: 26 },
    { t: wci + 0.6, az: 169, el: 17, d: 106, cel: [-25, 6, zt - 9], fov: 26 },
  ]
  const xd = (t: number) => lerp(0.62, 1, k(t, KON - 0.16, KON, IN))
  const wys = (t: number) => 2.8 * (1 - k(t, KON - 0.16, KON, IN))
  const TS2 = trasaSieci(ZAS, srSc, wGniazdku(GA, 2.8))
  const TD2 = trasaDruk(ZG, 0.62, OGON)
  const poza2: Poza = (d, t) => {
    const c = lot(t, k2)
    stan(d, H, 'zgaszona', t)
    d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
    zasil(d, wGniazdku(GA, 2.8), srSc, 0, 0.62)
    d.dod.sciana(GA.p, GA.y)
    // linia pokazuje oba kable: najpierw do gniazdka, potem do drukarki
    const a = k(t, jed - 0.04, gn + 0.14, IO)
    if (a > 0) nic(d, 0, TS2, 1 - a, 1, c, { glowa: 0 })
    const b = k(t, dru - 0.04, drk + 0.16, IO)
    if (b > 0) nic(d, 1, TD2, 0, b, c, { glowa: b < 1 ? 1 : 0 })
    return { kadr: c, ust: cienT(c) }
  }
  B.ujecie({ od: s2 - 0.1, krag: { p: H.LEDY.data, dl: 0.36 }, poza: poza2 })
  B.napis('zacznij od zasilacza', T(2, 'zacznij') + 0.12, jed - 0.3)
  B.podpis('do gniazdka', GA.p, gn - 0.02, POD, -300, 230)
  B.podpis('do drukarki', [ZG[0] - 0.4, 1.9, zt - 0.6], drk - 0.02, POD, 430, -260)
  B.dz('szum', s2, 0.5)
  B.dz('klik', zas, 0.5)
  B.dz('prad', jed, 0.4)
  B.dz('dotyk', gn, 0.6)
  B.dz('prad', dru, 0.4)
  B.dz('dotyk', drk, 0.6)
  // kadr dzieli się na dwa: z lewej drukarka, z prawej gniazdko; obie wtyczki wchodzą naraz
  const kL: Kl[] = [
    { t: POD, az: 146, el: 20, d: 40, cel: [ZG[0], 2, zt - 1.5], fov: 26 },
    { t: s3 + 0.4, az: 150, el: 18, d: 31, cel: [ZG[0], 1.8, zt - 1.5], fov: 26 },
  ]
  const SG: V3 = [GA.p[0] + 2 * Math.sin(Y), GA.p[1] - 0.6, GA.p[2] + 2 * Math.cos(Y)]
  const kP: Kl[] = [
    { t: POD, az: 194, el: 12, d: 48, cel: SG, fov: 26 },
    { t: s3 + 0.4, az: 190, el: 11, d: 39, cel: SG, fov: 26 },
  ]
  const TSk = trasaSieci(ZAS, srSc, wGniazdku(GA, 0))
  const wtyki2 = (d: DrukarkaFilm, t: number, c: Kadr) => {
    stan(d, H, 'zgaszona', t)
    d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
    zasil(d, wGniazdku(GA, wys(t)), srSc, 0, xd(t))
    d.dod.sciana(GA.p, GA.y)
    const p = k(t, KON + 0.1, KON + 0.8, IO)
    if (p > 0) nic(d, 0, TSk, 0, p, c)
  }
  const X = (t: number) => lerp(1930, 960, k(t, POD, POD + 0.34, IO))
  B.ujecie({ od: POD + 0.3, poza: (d, t) => { const c = wBok(lot(t, kL), -0.25); wtyki2(d, t, c); return { kadr: c, ust: cienT(c, { cienCel: [0, 4, zt], cienR: 40 }) } } })
  B.ujecie({ od: POD, doo: POD + 0.31, sc: (t) => `M0 0H${(1930 - X(t)).toFixed(1)}V1080H0Z`, poza: (d, t) => { const c = wBok(lot(t, kL), -0.25); wtyki2(d, t, c); return { kadr: c, ust: cienT(c, { cienCel: [0, 4, zt], cienR: 40 }) } } })
  B.ujecie({ od: POD, doo: s3 + 0.4, sc: (t) => `M${X(t).toFixed(1)} 0H1920V1080H${X(t).toFixed(1)}Z`, poza: (d, t) => { const c = wBok(lot(t, kP), 0.25); wtyki2(d, t, c); return { kadr: c, ust: cienT(c, { cienCel: GA.p, cienR: 40 }) } } })
  B.N.push({ od: POD, doo: s3 - 0.02, el: (t) => <div style={{ position: 'absolute', left: X(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF' }} /> })
  B.napis('wciśnij obie wtyczki do końca', wci + 0.1, s3 - 0.1)
  B.dz('szum', POD, 0.4)
  B.dz('wtyczka', KON - 0.04, 0.9)
  B.dz('uderzenie', KON, 0.5)
  B.dz('prad', KON + 0.12, 0.45)

  // ═════ 3. Linia dopływa do zasilacza, zapala się zielona dioda ═════
  const ZIE = T(3, 'zielona')
  const pra = T(3, 'prąd')
  const LED3 = ZIE - 0.04
  const k3: Kl[] = [
    { t: s3 - 0.06, az: 168, el: 25, d: 54, cel: [-23, 2.6, zt - 11.5], fov: 26 },
    { t: ZIE - 0.3, az: 164, el: 31, d: 38, cel: [-18, 3, zt - 11], fov: 26 },
    { t: ZIE + 0.4, az: 160, el: 35, d: 28, cel: lerp3(M.led, M.wierzch, 0.3), fov: 26 },
    { t: T(4, 'omiń') - 0.3, az: 157, el: 36, d: 25, cel: lerp3(M.led, M.wierzch, 0.26), fov: 26 },
  ]
  const uLed = 1 - (M.led[0] - M.dc[0]) / (M.ac[0] - M.dc[0]) - 0.035 // mniej więcej tam jest dioda na wierzchu
  const poza3 = (d: DrukarkaFilm, t: number, c: Kadr) => {
    stan(d, H, 'zgaszona', t)
    zasil(d, wGniazdku(GA, 0), srSc, k(t, LED3, LED3 + 0.07) * (1 - k(t, s4 + 0.06, s4 + 0.12)))
    d.dod.sciana(GA.p, GA.y)
    const a = k(t, s3 + 0.1, LED3 - 0.34, IO)
    const z = k(t, LED3 - 0.34, LED3, (v) => v) * uLed
    const zn = k(t, s4 + 0.02, s4 + 0.36, IN) // prąd się urywa: linia cofa się do gniazdka
    if (zn < 1) nic(d, 0, TSk, 0.3, lerp(1, 0.3, zn) * (a < 1 ? lerp(0.62, 1, a) : 1), c, { glowa: a < 1 || zn > 0 ? 1 : 0 })
    if (z > 0 && zn <= 0) nic(d, 0, TZ, 0, z, c, { glowa: z < uLed ? 1 : 0, wylot: true })
  }
  B.ujecie({ od: s3 - 0.06, krag: { p: ZG, dl: 0.36 }, poza: (d, t) => { const c = lot(t, k3); poza3(d, t, c); return { kadr: c, ust: cienT(c) } } })
  B.podpis('zielona dioda', M.led, ZIE + 0.08, s4 - 0.02, 330, 250, { tlo: ZIEL, kol: '#FFFFFF' })
  B.napis('prąd dochodzi do zasilacza', pra - 0.04, s4 - 0.06)
  B.dz('prad', s3 + 0.2, 0.5)
  B.dz('lampka', LED3, 0.9)
  B.dz('dotyk', LED3 + 0.1, 0.5)

  // ═════ 4. Dioda gaśnie; listwa na znaku zakazu; wtyczka idzie prosto do ściany, potem do drugiego gniazdka ═════
  const omi = T(4, 'omiń')
  const lis = T(4, 'listwę')
  const pod = T(4, 'podłącz')
  const sci = T(4, 'ściany')
  const inn = T(4, 'innego')
  const W1 = sci - 0.02 // w pierwszym gniazdku
  const W2 = T(4, 'gniazdka') + 0.02 // w drugim
  const LZ = W2 + 0.5 // zielona dioda wraca
  const OTW: V3 = [-31, 3, zt - 13]
  const k4: Kl[] = [
    { t: omi - 0.3, az: 157, el: 36, d: 25, cel: lerp3(M.led, M.wierzch, 0.26), fov: 26 },
    { t: omi + 0.3, az: 166, el: 32, d: 74, cel: [-38, 3, zt - 19], fov: 26 },
    { t: pod - 0.1, az: 168, el: 31, d: 68, cel: [-40, 3, zt - 20], fov: 26 },
    { t: W1 - 0.2, az: 176, el: 19, d: 76, cel: [-51, 9, zt - 14], fov: 26 },
    { t: inn, az: 177, el: 17, d: 70, cel: [-55, 9.6, zt - 13], fov: 26 },
    { t: W2 + 0.1, az: 176, el: 17, d: 76, cel: [-53, 9, zt - 13], fov: 26 },
    { t: LZ, az: 170, el: 24, d: 88, cel: [-40, 6, zt - 13], fov: 26 },
    { t: s5 + 0.4, az: 169, el: 25, d: 84, cel: [-39, 6, zt - 13], fov: 26 },
  ]
  const OBL = 0.16
  const LWT = wListwie(LIS, OBL, 1)
  /** wtyczka sieciowa: z listwy w górę, w powietrzu obraca się do ściany, wchodzi w pierwsze gniazdko, potem w drugie */
  const wt4 = (t: number): Wt => {
    const up = k(t, pod - 0.02, pod + 0.3, OUT)
    const lec = k(t, pod + 0.16, W1 - 0.16, IO)
    const wsu = k(t, W1 - 0.12, W1, IN)
    const wyj = k(t, inn - 0.1, inn + 0.12, OUT)
    const bok = k(t, inn + 0.02, W2 - 0.12, IO)
    const w2 = k(t, W2 - 0.1, W2, IN)
    const g: Gn = { p: lerp3(GA.p, GB.p, bok), y: Y }
    const q = wGniazdku(g, 5 * (1 - wsu) + 5 * wyj * (1 - w2))
    const p = lerp3([LWT.poz[0], LWT.poz[1] + 6 * up, LWT.poz[2]], q.poz, lec)
    p[1] += 3 * Math.sin(Math.PI * lec)
    return { poz: p, obrY: lerp(Math.PI, Y, lec), obrX: (-Math.PI / 2) * (1 - lec) }
  }
  const sr4 = (t: number): V3[] => {
    const lec = k(t, pod + 0.1, W1 - 0.1, IO)
    const b = k(t, inn, W2, IO)
    const up = k(t, pod - 0.02, pod + 0.3, OUT) * (1 - lec) // kabel idzie w górę razem z wtyczką
    return srLi.map((p, i) => { const q = lerp3(lerp3(p, srSc[i], lec), srB[i], b); return [q[0], q[1] + (i ? 2.4 * Math.sin(Math.PI * lec) : 0) + [0, 2.4, 6.4][i] * up, q[2]] })
  }
  const TS4 = trasaSieci(ZAS, srB, wGniazdku(GB, 0))
  B.ujecie({
    od: omi - 0.3,
    poza: (d, t) => {
      const c = lot(t, k4)
      stan(d, H, 'zgaszona', t)
      const led = k(t, LZ, LZ + 0.07)
      zasil(d, wt4(t), sr4(t), led)
      d.dod.sciana(GA.p, GA.y)
      drugieGniazdko(d, GB)
      // listwa bez wtyczki odjeżdża za swoim kablem poza kadr
      const od = k(t, pod + 0.36, W1 - 0.1, IO)
      if (od < 1) listwa(d, [LIS[0] - 66 * od, 0, LIS[2] - 9 * od], OBL, [[-66 - 66 * od, 0.4, zt - 26 - 9 * od], [-90 - 66 * od, 0.4, zt - 31 - 9 * od], [-128 - 66 * od, 0.4, zt - 33 - 9 * od]])
      if (t > W2 + 0.04) {
        const a = k(t, W2 + 0.04, LZ - 0.12, IO)
        nic(d, 0, TS4, 0, a, c, { glowa: a < 1 ? 1 : 0 })
        const z = k(t, LZ - 0.12, LZ, (v) => v) * uLed
        if (z > 0) nic(d, 0, TZ, 0, z, c, { glowa: 0, wylot: true })
      }
      return { kadr: c, ust: cienT(c) }
    },
  })
  B.podpis('nie świeci', M.led, T(4, 'nie') + 0.02, omi - 0.44, 330, 250)
  B.napis('omiń listwę i przedłużacz', omi + 0.04, pod - 0.1)
  B.N.push({ od: lis - 0.02, doo: pod + 0.1, el: (t, c) => <Zakaz t={t} od={lis} doo={pod + 0.08} kadr={c} p={[LIS[0], 2, LIS[2]]} r={210} /> })
  B.napis('prosto do ściany', T(4, 'prosto') - 0.04, T(4, 'najlepiej') - 0.02)
  B.napis('inne gniazdko', inn - 0.1, s5 - 0.08)
  B.dz('lampka', s4 + 0.06, 0.8)
  B.dz('szum', omi - 0.05, 0.5)
  B.dz('uderzenie', lis + 0.28, 0.8)
  B.dz('oderwij', pod + 0.06, 0.4)
  B.dz('szum', pod + 0.4, 0.4)
  B.dz('wtyczka', W1 - 0.04, 0.9)
  B.dz('wtyczka', W2 - 0.04, 0.9)
  B.dz('prad', W2 + 0.1, 0.5)
  B.dz('lampka', LZ, 0.9)

  // ═════ 5. Właściwy zasilacz: linia dochodzi do drukarki; inny jest za słaby i linia staje w połowie kabla ═════
  const byl = T(5, 'który')
  const in5 = T(5, 'inny')
  const sla = T(5, 'słaby')
  const F7 = 1.17 / H.F
  const inny = (t: number): Zasil => {
    const w = 46 * (1 - k(t, in5 - 0.14, in5 + 0.4, OUT))
    return { poz: [-20.4 - w, 0, zt - 22], obrY: Math.PI + 0.12, sk: 0.68, led: 1, dc: [[42 - w, 0.24, zt - 40], [12 - w, 0.24, zt - 34], [-3 - w, 0.24, zt - 27]], siec: { x: 1, sr: [[-36 - w, 0.4, zt - 23], [-54 - w, 0.4, zt - 20], [-92 - w, 0.4, zt - 14]] } }
  }
  const TI = trasaDruk([42, 0.24, zt - 40], 1, kabelDoZas({ ...inny(in5 + 1) }, [[12, 0.24, zt - 34], [-3, 0.24, zt - 27]]))
  const k5: Kl[] = [
    kl(s5 - 0.06, K.tyl, { az: 150, el: 23, dm: 1.02 * F7, cel: [-6, 6, zt] }),
    kl(byl, K.tyl, { az: 158, el: 28, dm: 0.88 * F7, cel: [-10.5, 5, zt - 4] }),
    kl(in5 - 0.1, K.tyl, { az: 161, el: 30, dm: 0.82 * F7, cel: [-12.5, 4.2, zt - 7] }),
    kl(in5 + 0.4, K.tyl, { az: 165, el: 33, dm: 0.9 * F7, cel: [-13.6, 4, zt - 11] }),
    kl(s6 + 0.3, K.tyl, { az: 167, el: 34, dm: 0.86 * F7, cel: [-14, 3.8, zt - 12] }),
  ]
  B.ujecie({
    od: s5 - 0.06,
    krag: { p: M.led, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      stan(d, H, 'zgaszona', t)
      zasil(d, { poz: [-92, 1.9, zt - 2], obrY: Math.PI / 2, obrX: 0 }, [[-36, 0.5, zt - 13], [-52, 0.5, zt - 9], [-70, 0.5, zt - 5]], 1)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      const a = k(t, s5 + 0.3, byl + 0.1, IO)
      if (a > 0 && t < in5 + 0.1) nic(d, 1, TD, k(t, in5 - 0.3, in5 + 0.1, IN), a, c, { glowa: a < 1 ? 1 : 0 })
      if (t > in5 - 0.16) zasilacz(d, 1, inny(t))
      const b = k(t, in5 + 0.42, sla - 0.06, OUT) * 0.1
      if (b > 0) nic(d, 0, TI, 0, b - drzy(t), c, { px: 4 })
      return { kadr: c, ust: swiatlo(c, { cienCel: [-10, 4, zt - 6], cienR: 48 }) }
    },
  })
  B.napis('oryginalny zasilacz', T(5, 'zasilacza') - 0.1, in5 - 0.12)
  B.podpis('był z drukarką', M.wierzch, T(5, 'był') - 0.06, s6 - 0.12, 60, -180, { tlo: ZIEL, kol: '#FFFFFF' })
  B.napis('inny może być za słaby', in5 - 0.02, s6 - 0.12)
  B.podpis('za słaby', (t) => mZas(inny(t)).bok, T(5, 'za') - 0.06, s6 - 0.12, -400, -20, { tlo: CZERW, kol: '#FFFFFF' })
  B.dz('prad', s5 + 0.34, 0.45)
  B.dz('dotyk', byl + 0.1, 0.6)
  B.dz('nasun', in5 + 0.1, 0.6)
  B.dz('dotyk', T(5, 'za'), 0.7)

  // ═════ 6. Przycisk zasilania trzymany; linia idzie od przycisku do diod i zapala je jedną po drugiej ═════
  const nac = T(6, 'naciśnij')
  const NA = nac + 0.12
  const ZAP = T(6, 'zaświecą') + 0.02
  const PU = T(6, 'diody') + 0.42
  const TP = trasaPanelu(H)
  const dlp = TP.map((p, i) => (i ? Math.hypot(p[0] - TP[i - 1][0], p[1] - TP[i - 1][1], p[2] - TP[i - 1][2]) : 0))
  const cal = dlp.reduce((a, b) => a + b, 0)
  /** miejsce diody i na trasie od przycisku (0..1) */
  const uD = IKONY.map((_, i) => dlp.slice(0, i + 2).reduce((a, b) => a + b, 0) / cal)
  const DIO = 0.46 // tyle trwa zapalanie pięciu diod
  const chw = (i: number) => ZAP + (DIO * (uD[i] - uD[0])) / (1 - uD[0])
  const pan: V3 = [K.panel.cel[0], K.panel.cel[1] + 0.7, K.panel.cel[2]]
  const k6: Kl[] = [
    kl(s6 - 0.06, K.panel, { az: -14, dm: 1.16, cel: pan }),
    kl(nac, K.panel, { dm: 1.04, cel: pan }),
    kl(ZAP - 0.1, K.panel, { az: -3, dm: 0.9, cel: lerp3(pan, H.LEDY.status, 0.35) }),
    kl(PU, K.diody, { dm: 1.75, cel: [H.LEDY.data[0], H.LEDY.data[1] - 0.6, H.LEDY.data[2]] }),
    kl(s7 + 0.3, K.diody, { az: -2, dm: 1.68, cel: [H.LEDY.data[0], H.LEDY.data[1] - 0.6, H.LEDY.data[2]] }),
  ]
  B.ujecie({
    od: s6 - 0.06,
    krag: { p: [ZG[0], 5, zt], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      stan(d, H, 'zgaszona', t)
      IKONY.forEach((n, i) => d.dioda(n, SWIECI.g, k(t, chw(i), chw(i) + 0.07)))
      d.wcisnij('moc', trzymaj(t, NA, PU))
      const u = t < ZAP ? uD[0] * k(t, NA + 0.1, ZAP, (v) => v ** 1.6) : lerp(uD[0], 1, k(t, ZAP, ZAP + DIO, (v) => v))
      const zn = k(t, ZAP + DIO, ZAP + DIO + 0.34, IO) // linia wpływa do diod i znika
      if (u > 0 && zn < 1) nic(d, 0, TP, zn, u, c, { glowa: t < ZAP + DIO ? 0.8 : 0, wylot: true, px: 6 })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.R.push({ i: 'moc', od: NA, doo: ZAP })
  B.napis('trzymaj przycisk zasilania', nac, T(6, 'aż') - 0.02)
  B.napis('aż zaświecą się diody', T(6, 'aż') + 0.1, s7 - 0.1)
  B.dz('klik', NA, 0.9)
  B.dz('prad', NA + 0.4, 0.5)
  IKONY.forEach((_, i) => B.dz('lampka', chw(i), i ? 0.5 : 0.9))
  B.dz('klik', PU, 0.5)

  // ═════ 7. Podstawa z akumulatorem: zasilacz do gniazda akumulatora; na pustym drukarka nie rusza ═════
  const P = WYS_PODSTAWY[H.typ]
  const sw = (v: V3): V3 => [v[0], v[1] + P, v[2]]
  const { MO } = H
  const PDS = T(7, 'podstawę')
  const po7 = T(7, 'podłącz')
  const WE = T(7, 'zasilacz') + 0.1
  const pus = T(7, 'pustym')
  const nr = T(7, 'nie')
  const zG = MO.gniazdo[2]
  const ZA7: Zasil = { poz: [-20, -P, zG - 12], obrY: Math.PI + 0.16 }
  const OG7 = kabelDoZas(ZA7, [[MO.gniazdo[0] - 5, -P + 0.4, zG - 9.5]])
  const SR7: V3[] = [[-38, -P + 0.4, zG - 14], [-60, -P + 0.4, zG - 13], [-100, -P + 0.4, zG - 11], [-140, -P + 0.4, zG - 9]]
  const WT7: Wt = { poz: [-170, -P + 1.9, zG - 5], obrY: Math.PI / 2, obrX: 0 }
  const TD7 = trasaDruk(MO.gniazdo, 1, OG7)
  const TS7 = trasaSieci(ZA7, SR7, WT7)
  const TZ7 = trasaZas(ZA7)
  const przB = (t: number, az: number, el: number, dd: number, c: V3): Kl => ({ t, az, el, d: dd * H.F, cel: c, fov: 26 })
  const [dn, on] = H.t ? [1, 0] : [1.1, 1.2] // wersja d jest niższa: podpis na dole nie zasłania podstawy
  const k7: Kl[] = [
    przB(s7 - 0.06, 24, 10, 72 * dn, [-1, 8 - on, 0]),
    przB(T(7, 'akumulatorem') + 0.2, 34, 12, 65 * dn, [-1.4, 7.4 - on, 0]),
    przB(po7 - 0.3, 44, 13, 62 * dn, [-1.4, 7 - on, 0]),
    { t: po7 + 0.2, az: 112, el: 17, d: 70, cel: [-4, 5, -8], fov: 26 },
    { t: WE - 0.1, az: 156, el: 22, d: 52, cel: [-7, 3.4, zG - 4], fov: 26 },
    { t: pus + 0.1, az: 160, el: 22, d: 47, cel: [-6, 3.4, zG - 4], fov: 26 },
  ]
  const x7 = (t: number) => k(t, WE - 0.22, WE, IN)
  B.ujecie({
    od: s7 - 0.06,
    krag: { p: H.LEDY.data, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.g.position.y = P
      d.op.bateria({})
      stan(d, H, 'zgaszona', t)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      wtykAku(d, MO.gniazdo, x7(t), OG7)
      zasilacz(d, 0, { ...ZA7, led: 1, siec: { x: 1, sr: [...SR7, ...stawWtyke(d, WT7)] } })
      const cs = { ...c, poz: [c.poz[0], c.poz[1] - P, c.poz[2]] as V3, cel: [c.cel[0], c.cel[1] - P, c.cel[2]] as V3 }
      if (t > po7 + 0.1) {
        nic(d, 0, TS7, 0, 1, cs, { glowa: 0 })
        nic(d, 0, TZ7, 0, 1, cs, { glowa: 0, wylot: true })
        const a = k(t, WE + 0.03, WE + 0.5, IO)
        if (a > 0) nic(d, 1, TD7, 0, a, cs, { glowa: a < 1 ? 1 : 0 })
      }
      return { kadr: c, ust: swiatlo(c, { cienCel: [-4, 4, -4], cienR: 52 }) }
    },
  })
  const ob = H.t ? 0 : 1.5 // wersja d jest niższa
  const kF: Kl[] = [
    przB(pus - 0.16, 14, 24, 82, [2.8, 12.4 - ob, 0]),
    przB(nr - 0.1, 7, 26, 76, [3, 12.7 - ob, 0]),
    przB(s8 + 0.3, 4, 27, 74, [3, 12.9 - ob, 0]),
  ]
  B.ujecie({
    od: pus - 0.14,
    krag: { p: sw(MO.gniazdo), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, kF)
      d.g.position.y = P
      d.op.bateria({})
      stan(d, H, 'zgaszona', t)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      d.wcisnij('moc', wcis(t, nr - 0.2) + wcis(t, nr + 0.3))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('podstawa z akumulatorem', PDS - 0.06, po7 - 0.26, { y: 940 })
  B.napis('zasilacz do podstawy', po7 + 0.3, pus - 0.16)
  B.podpis('pusty akumulator', sw([MO.bateriaIkona[0] + 1.1, MO.bateriaIkona[1], MO.bateriaIkona[2]]), pus + 0.12, s8 - 0.12, 440, -60)
  B.napis('drukarka nie ruszy', T(7, 'drukarka') - 0.02, s8 - 0.12)
  B.dz('uderzenie', s7 + 0.14, 0.5)
  B.dz('szum', po7 - 0.1, 0.5)
  B.dz('wtyczka', WE - 0.04, 0.9)
  B.dz('prad', WE + 0.1, 0.45)
  B.dz('szum', pus - 0.1, 0.35)
  B.dz('klik', nr - 0.2, 0.7)
  B.dz('klik', nr + 0.3, 0.7)

  // ═════ 8. Pierwsza dioda na zielono: zielone zalanie z diody, GOTOWE ═════
  const pie = T(8, 'pierwsza')
  const ZAPAL = pie - 0.06
  const MOC = s8 + 0.62
  const SLO = T(8, 'gotowe') - 0.2
  const k8: Kl[] = [
    kl(s8 - 0.12, K.diody, { dm: 1.5, cel: lerp3(H.LEDY.data, H.LEDY.status, 0.5) }),
    kl(MOC + 0.4, K.diody, { az: -8, dm: 1.1, cel: lerp3(H.LEDY.data, H.LEDY.status, 0.75) }),
  ]
  // zalanie otwiera się na całą drukarkę: zielony kadr widać od pierwszej chwili, dioda dalej jest na wierzchu
  const kG: Kl[] = [
    kl(MOC - 0.1, K.przod, { az: -20, el: 34, dm: 1.14, cel: [0, H.YG * 0.6, 1] }),
    kl(SLO - 0.24, K.przod, { az: -16, el: 32, dm: 1.08, cel: [0, H.YG * 0.6, 1] }),
    kl(SLO + 0.2, K.przod, { ...slowo, az: -12, dm: 1.42 }),
    kl(s9 + 0.4, K.przod, { ...slowo, az: -8, dm: 1.36 }),
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(SLO + 0.7, kG, { dryf: 0 }), szer: 0.74 })
  const poza8 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, z ? kG : k8)
    stan(d, H, 'gotowa', t, { moc: k(t, ZAPAL, ZAPAL + 0.08) })
    const p = 5.2 * k(t, SLO - 0.1, SLO + 0.5, IO)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: 0.2 + p, wystaje: 0.8 + p, druk: 'druk' })
    if (z) w8(d, c, oknoSlowa(t, SLO, s9 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, SLO, SLO + 0.24, OUT)) })
    return { kadr: c, ust: z ? zalane(ZIEL, c) : swiatlo(c) }
  }
  B.ujecie({ od: s8 - 0.08, krag: { p: H.LEDY.status, dl: 0.36 }, poza: poza8(false) })
  B.ujecie({ od: MOC, krag: { p: H.LEDY.status, dl: 0.34 }, poza: poza8(true) })
  B.podpis('pierwsza dioda', H.LEDY.status, MOC + 0.2, SLO - 0.14, -480, -60, { poza: poza8(true) })
  B.dz('lampka', ZAPAL, 1)
  B.dz('uderzenie', MOC + 0.3, 1)
  B.dz('szum', SLO - 0.3, 0.4)
  B.dz('druk', SLO - 0.1, 0.4, { dl: 0.6 })

  // ═════ 9. Dalej nic: czerwone zalanie, zasilacz albo płyta główna; nie otwierać, serwis ═════
  const usz = T(9, 'uszkodzony')
  const za9 = T(9, 'zasilacz')
  const ply = T(9, 'płyta')
  const nie = T(9, 'nie')
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  const k9: Kl[] = [
    kl(s9 - 0.1, K.panel, { az: -12, dm: 1.16 }),
    kl(usz + 0.3, K.panel, { az: -4, dm: 1.0 }),
  ]
  B.ujecie({
    od: s9 - 0.04,
    krag: { p: H.LEDY.status, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      stan(d, H, 'zgaszona', t)
      d.wcisnij('moc', wcis(t, s9 + 0.42) + wcis(t, s9 + 0.84))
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
    krag: { p: H.GUZ.moc, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, kT)
      stan(d, H, 'zgaszona', t)
      zasil(d, { poz: [-92, 1.9, zt - 2], obrY: Math.PI / 2, obrX: 0 }, [[-36, 0.5, zt - 13], [-52, 0.5, zt - 9], [-70, 0.5, zt - 5]], 0)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      return { kadr: c, ust: zalane(CZERW, c, { cienCel: [-10, 4, zt - 6], cienR: 48 }) }
    },
  })
  B.napis('dalej nic nie świeci', T(9, 'dalej') - 0.02, usz - 0.14)
  B.podpis('zasilacz', M.wierzch, za9 - 0.04, nie - 0.1, 60, -200)
  B.podpis('płyta główna', PLY, ply - 0.04, nie - 0.1, -220, -330)
  B.napis('nie otwieraj ich', nie, q.zgl - 0.14)
  for (const [i, p] of [M.sr, PLY].entries()) B.N.push({ od: nie + 0.06 + 0.2 * i, doo: q.zgl + 0.1, el: (t, c) => <Zakaz t={t} od={nie + 0.08 + 0.2 * i} doo={q.zgl + 0.08} kadr={c} p={p} r={115} /> })
  B.dz('uderzenie', s9 + 0.18, 0.9)
  B.dz('klik', s9 + 0.42, 0.7)
  B.dz('klik', s9 + 0.84, 0.7)
  B.dz('dotyk', za9, 0.6)
  B.dz('dotyk', ply, 0.6)
  B.dz('prasa', nie + 0.3, 0.6)
  scenaKoncowa(B, { ...q, p: M.sr })
  return q
}

export const Zd620dNieWlaczaSie = utworzFilm('ZD620d', film)
export const Zd620tNieWlaczaSie = utworzFilm('ZD620t', film)
export const Zd621dNieWlaczaSie = utworzFilm('ZD621d', film)
export const Zd621tNieWlaczaSie = utworzFilm('ZD621t', film)
