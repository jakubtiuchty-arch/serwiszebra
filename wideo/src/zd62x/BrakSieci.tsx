import React from 'react'
import type { V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { adresEkranu } from './ekrany'
import { SZER, type DrukarkaFilm } from './film'
import { MON_POZ, Przewod, nadZas, strumien, swiatloSz, zasWLewo, type Imp, type Kon } from './kable'
import { Blysk, Kalendarz, KlodkaHaslo, Kursor, Obwod, Opcje } from './kableNakladki'
import { DRUKARKI, KREATOR, PORT, monitorOkien, otworz, warstwa, type Ekran } from './okna'
import { SWIECI, ZIEL, ZOLTE, haslo, kl, nazwaNaStart, oknoSlowa, pktTasmy, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarki nie widać w sieci (ZD620d, ZD620t, ZD621d, ZD621t): podłączona kablem do routera, ale komputery jej nie widzą.
// Motyw: piąta dioda (sieć) na panelu. Jej kolor prowadzi film i zalewa kadr: gaśnie = kabel, czerwona = router, zielona albo żółta = kabel
// działa i krople idą od drukarki przez router do komputera. Na końcu komputer ma drukarkę pod jej adresem.
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna (Windows: urządzenia i drukarki, port TCP/IP; kreator sieci z Zebra Setup Utilities).

// ekran ZD620 pokazuje ten sam adres, co raport sieci
adresEkranu.tx = '192.168.1.45'

const NIEB = '#1E9BFF'
const CZW = '#FF3B2E'
const ZLN = '#2BC255'
const BIEL = '#FFFFFF'
type Kable = { stary: Przewod; nowy: Przewod; pc: Przewod }
const KABLE = new WeakMap<DrukarkaFilm, Kable>()
const kable = (d: DrukarkaFilm): Kable => {
  let m = KABLE.get(d)
  if (!m) KABLE.set(d, (m = { stary: new Przewod(d, 'lan', '#2B3138'), nowy: new Przewod(d, 'lan', '#98A3AC'), pc: new Przewod(d, 'lan', '#3A434B') }))
  return m
}

// stanowisko oglądane od tyłu: drukarka po prawej kadru, router w środku, komputer po lewej (ekranem do widza)
const RP: V3 = [22, 0, -7]
const MP: V3 = [45, 0, 12]
/** monitor w planach od tyłu jest trochę mniejszy, żeby zmieścił się obok routera i zostawił miejsce na napis */
const MSK = 0.82
/** gniazdo nr i routera (0 = kabel komputera, 2 i 3 = drukarka) */
const gni = (i: number, wys = 0): Kon => ({ p: [RP[0] + 5.4 - 2.7 * i, 2.1, RP[2] - 6.1], os: [0, 0, -1], wys })
/** żółta dioda gniazda: szybkie, nierówne miganie jak przy ruchu w sieci */
const ruch = (t: number, a: number) => {
  if (t < a) return 0
  const f = ((t - a) % 0.62) / 0.62
  return f < 0.3 || (f > 0.46 && f < 0.68) ? 1 : 0.06
}

const brakSieci = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  /** przyciski trochę wyżej w kadrze ZD620, żeby podpisy zmieściły się obok nich */
  const GUZ: V3 = H.z620 ? [K.guziki.cel[0], K.guziki.cel[1] - 0.25, K.guziki.cel[2] + 1] : K.guziki.cel
  const KOD = H.z620 ? 'zd620' : 'zd621'
  const LAN = H.ZL.lan
  const z0 = LAN[2]
  const SIEC = H.LEDY.network
  const ZAS = zasWLewo(H)
  /** droga kabla od drukarki do gniazda routera; w = o ile cm odsunięta jest wtyczka drukarki, gx = x gniazda */
  const sr = (w: number, gx: number): V3[] => [...nadZas(H, 'lan', w), [14.6, 0.32, Math.min(z0 - 10 - 0.4 * w, -23.4)], [gx - 1.6, 0.5, -22.6]]
  const wR = (i: number, wys = 0) => ({ kon: gni(i, wys), sr: (w: number) => sr(w, gni(i).p[0]) })
  const PC_START: V3[] = [[43.4, 6, 14.2], [39.6, 1.2, 15], [35, 0.3, 11], [33.7, 0.3, 1], [33.4, 0.3, -9]]
  const PC_SR: V3[] = [[32.2, 0.3, -17.4], [29.2, 0.6, -21.6]]

  /** rzeczy, które stoją z tyłu przez cały film; zwraca długość kabla komputera */
  const tlo = (d: DrukarkaFilm, s: Ekran, rled = 0.25) => {
    d.barwiaca({})
    d.zasilanie(1, ZAS)
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
    d.dod.pokazRouter(RP, Math.PI, rled)
    d.dod.pokazMonitor(MP, Math.PI, s)
    d.dod.monitor.scale.setScalar(MSK)
    return kable(d).pc.ustaw({ druk: 0, start: PC_START, kon: gni(0), sr: PC_SR })
  }
  const tyl = (t: number, az: number, el: number, d: number, cel: V3): Kl => ({ t, az, el, d, cel, fov: 26 })
  const szer = (t: number, o: { az?: number; el?: number; d?: number; cel?: V3 } = {}): Kl => tyl(t, o.az ?? 176, o.el ?? 17, o.d ?? 106, o.cel ?? [26.5, 13.4, 0])
  const naGn = (t: number, o: { az?: number; el?: number; d?: number; dx?: number; dy?: number; dz?: number } = {}): Kl => tyl(t, o.az ?? 165, o.el ?? 13, o.d ?? 19, [LAN[0] + (o.dx ?? 0.3), LAN[1] + (o.dy ?? 0.2), z0 - 0.8 + (o.dz ?? 0)])
  const naRo = (t: number, o: { az?: number; el?: number; d?: number; cel?: V3 } = {}): Kl => tyl(t, o.az ?? 172, o.el ?? 24, o.d ?? 40, o.cel ?? [21.4, 1.8, -15])
  /** rząd diod: piąta (sieć) po prawej, pozostałe cztery też w kadrze */
  const RZAD: V3 = [lerp(H.LEDY.data[0], SIEC[0], H.z620 ? 0.42 : 0.3), K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.4 : 0.3)]
  const naDiody = (t: number, dm: number, o: { x?: number; az?: number } = {}): Kl => kl(t, K.diody, { az: o.az ?? -2, dm, cel: [RZAD[0] + (o.x ?? 0), RZAD[1], RZAD[2]] })
  const podpisD = (tx: string, od: number, doo: number) => B.podpis(tx, SIEC, od, doo, -70, -250)
  // ── prawdziwe okna: Windows na komputerze za routerem, kreator Zebra Setup Utilities na stanowisku
  /** drukarka na liście: wyszarzona, od chwili a z powrotem gotowa (albo odwrotnie) */
  const LISTA = { ok: warstwa(`drukarki-ok-${KOD}`, DRUKARKI), szara: warstwa(`drukarki-szara-${KOD}`, DRUKARKI) }
  const lista = (n: 'ok' | 'szara', t = 1, a = 0): Ekran => ({ warstwy: [LISTA[n === 'ok' ? 'szara' : 'ok'], { ...LISTA[n], moc: k(t, a, a + 0.16) }] })
  const M2 = monitorOkien(MP, Math.PI, MSK)
  const M6 = monitorOkien(MON_POZ)

  // ═════ 1. Nazwa modelu; piąta dioda świeci na zielono i gaśnie: BRAK SIECI ═════
  const s2 = S(2)
  const nz = nazwaNaStart(B, null)
  const ZAL = Math.max(nz.N + 0.95, T(1, H.t ? 'te' : 'de') + 0.12)
  const GAS = ZAL - 0.42
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, nz.kad)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      nz.rys(d, c, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k1: Kl[] = [naDiody(nz.N - 0.1, 1.7, { x: -0.5 }), naDiody(GAS, 1.12), naDiody(ZAL + 0.5, 1.0)]
  B.ujecie({
    od: nz.N,
    krag: { p: SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k1)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      if (t > GAS) d.dioda('network', SWIECI.g, 1 - k(t, GAS, GAS + 0.06))
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 9, dm: 1.52, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1 = haslo({ tx: 'BRAK SIECI', ref: lot(s2 - 0.5, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: SIEC, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      stan(d, H, 'gotowa', t)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1(d, c, oknoSlowa(t, ZAL + 0.2, s2 + 0.1), BIEL, { dy: -0.9 * (1 - k(t, ZAL + 0.2, ZAL + 0.46, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('szum', nz.N, 0.4)
  B.dz('przelacznik', GAS, 0.8)
  B.dz('uderzenie', ZAL + 0.22, 1)

  // ═════ 2. Piąta dioda z rzędu nie świeci: krople z routera gasną przy luźnej wtyczce ═════
  const ost = T(2, 'ostatnią')
  const pia = T(2, 'piątą')
  const nsw = T(2, 'nie')
  const LUZN = T(2, 'drukarka') - 0.12
  const s3 = S(3)
  const LUZ = 1.35
  const k2: Kl[] = [naDiody(s2 - 0.05, 1.5, { x: -0.6 }), naDiody(pia + 0.1, 1.24, { x: -0.2 }), naDiody(nsw + 0.1, 1.05, { x: 0.1 }), naDiody(LUZN + 0.3, 0.94, { x: 0.2 })]
  B.ujecie({
    od: s2,
    krag: { p: SIEC, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      stan(d, H, 'gotowa', t)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  // odliczanie do piątej: błysk idzie po ikonach od lewej, ostatni jest największy
  const RZ = [H.LEDY.status, H.LEDY.pause, H.LEDY.data, H.LEDY.supplies, SIEC]
  RZ.forEach((p, i) => {
    const a = lerp(ost - 0.1, pia - 0.02, i / 4)
    B.N.push({ od: a, doo: a + 0.5, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={p} kol={i === 4 ? BIEL : '#9FB0BC'} r={i === 4 ? 170 : 95} dl={0.46} /> })
    B.dz('dotyk', a + 0.02, i === 4 ? 0.9 : 0.45)
  })
  podpisD('piąta dioda: sieć', pia + 0.02, LUZN - 0.02)
  B.napis('dioda nie świeci', nsw - 0.02, LUZN - 0.04)

  // ═════ 3. Wtyczki z obu stron do kliknięcia, potem inny kabel ═════
  const wci = T(3, 'wciśnij')
  const obu = T(3, 'obu')
  const KL1 = T(3, 'gniazdo') + 0.12
  const KL2 = T(3, 'router') + 0.12
  const INN = T(3, 'innego') - 0.1
  const NOW = T(3, 'kabla') + 0.32
  const s4 = S(4)
  const SRW: V3 = [12.6, 2.4, -15.5]
  const k3: Kl[] = [
    kl(LUZN - 0.05, K.tyl, { az: 158, el: 18, dm: 0.8, cel: [3.4, H.YG * 0.34, -4] }),
    naGn(LUZN + 0.62, { az: 161, el: 15, d: 28, dx: 1.2, dy: 1 }),
    naGn(s3 + 0.1, { az: 164, el: 14, d: 23, dx: 1, dy: 0.7 }),
    tyl(obu + 0.3, 171, 25, 60, SRW),
    tyl(T(3, 'kliknie'), 173, 25, 57, SRW),
    naGn(KL1 - 0.04, { az: 162, el: 15, d: 21, dx: 0.8, dz: -0.8 }),
    naGn(KL1 + 0.3, { az: 163, el: 15, d: 20.5, dx: 1, dz: -0.8 }),
    tyl(lerp(KL1, KL2, 0.6), 169, 25, 42, SRW),
    naRo(KL2 - 0.04, { az: 172, d: 27, cel: [20.6, 1.9, -15.4] }),
    naRo(KL2 + 0.2, { az: 172, d: 27.5, cel: [20.4, 1.9, -15.4] }),
    tyl(INN + 0.3, 174, 28, 62, [12.6, 2.6, -15]),
    tyl(NOW, 175, 27, 57, [12.8, 2.4, -15]),
    tyl(s4 + 0.3, 176, 26, 53, [12.6, 2.4, -15]),
  ]
  B.ujecie({
    od: LUZN,
    krag: { p: SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      tlo(d, lista('szara'))
      stan(d, H, 'gotowa', t)
      const { stary, nowy } = kable(d)
      const got = k(t, INN, INN + 0.5, IN)
      if (got < 1) {
        const wyj = 4.4 * k(t, INN - 0.22, INN + 0.04, OUT)
        const kiw = 0.7 * impuls(t, wci + 0.04, 0.32) + 0.7 * impuls(t, obu + 0.1, 0.32)
        const w = (t < KL1 ? LUZ + kiw - (LUZ + kiw) * k(t, KL1 - 0.16, KL1, IN) : 0) + wyj
        const wys = (1.6 + kiw) * (1 - k(t, KL2 - 0.16, KL2, IN)) + wyj
        const r = wR(2, wys)
        const L = stary.ustaw({ druk: w, kon: r.kon, sr: r.sr(w), up: [0, 56 * got, 0] })
        // sygnał z routera czerwienieje i gaśnie przy luźnej wtyczce
        const I: Imp[] = []
        for (let i = 0; i < 4; i++) {
          const y = L * 0.5 - 62 * (t - (LUZN + 0.1 + i * 0.6))
          if (y > L * 0.5 || LUZN + 0.1 + i * 0.6 > wci - 0.4) continue
          I.push({ s: Math.max(0, y), kol: y < 6 ? CZW : NIEB, wstecz: true, ogon: 8, moc: y > 0 ? 1 : Math.max(0, 1 + y / 14) })
        }
        stary.sygnal(I, 0.7)
      }
      const we = k(t, INN + 0.26, NOW - 0.16, OUT)
      if (t > INN + 0.26) {
        const w = 4.6 * (1 - k(t, NOW - 0.16, NOW, IN))
        const r = wR(2, w)
        nowy.ustaw({ druk: w, kon: r.kon, sr: r.sr(w), up: [0, 48 * (1 - we), 0] })
      }
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  for (let i = 0; i < 4; i++) {
    const a0 = LUZN + 0.1 + i * 0.6
    if (a0 > wci - 0.4) break
    const a = a0 + 0.36
    B.N.push({ od: a, doo: a + 0.45, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[LAN[0], LAN[1], z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.4)
  }
  B.napis('drukarka nie wykrywa kabla', LUZN + 0.3, s3 + 0.06)
  B.napis('wciśnij kabel z obu stron', wci + 0.02, KL1 - 0.3)
  B.podpis('drukarka', [LAN[0], LAN[1] + 0.4, z0 - 2], obu + 0.16, KL1 - 0.36, -250, 130)
  B.podpis('router', [gni(2).p[0], 3.2, RP[2] - 5], obu + 0.24, T(3, 'kliknie') + 0.1, -40, -210)
  B.napis('gniazdo z tyłu drukarki', KL1 - 0.1, T(3, 'router') - 0.34)
  B.napis('gniazdo w routerze', T(3, 'router') - 0.2, INN - 0.18)
  B.napis('inny kabel', INN + 0.14, s4 - 0.02)
  B.dz('szum', LUZN, 0.4)
  B.dz('wysun', wci + 0.1, 0.5)
  B.dz('wysun', obu + 0.16, 0.5)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.9)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.45)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.9)
  B.dz('wysun', INN, 0.6)
  B.dz('szum', INN + 0.25, 0.4)
  B.dz('wtyczka', NOW, 0.9)
  B.dz('klik', NOW + 0.02, 0.7)

  // ═════ 4. Dioda świeci na czerwono: kabel jest, sieć nie odpowiada; inne gniazdo w routerze ═════
  const CZE = s4 + 0.24
  const ZAL4 = T(4, 'kabel') - 0.06
  const IN2 = T(4, 'innego')
  const KL3 = T(4, 'routerze') + 0.02
  const s5 = S(5)
  B.ujecie({
    od: s4,
    krag: { p: [LAN[0], LAN[1], z0 - 2], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naDiody(s4 - 0.05, 1.4, { x: -0.3 }), naDiody(ZAL4 + 0.4, 0.98, { x: 0.1 })])
      stan(d, H, 'gotowa', t, { siec: t > CZE ? 'r' : null })
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: CZE, doo: CZE + 0.5, el: (t, c) => <Blysk t={t} a={CZE} kadr={c} p={SIEC} kol={CZW} r={170} dl={0.46} /> })
  podpisD('świeci na czerwono', T(4, 'na') - 0.02, ZAL4 - 0.02)
  B.dz('szum', s4, 0.35)
  B.dz('lampka', CZE, 1)
  const V4 = 78
  const k4: Kl[] = [
    szer(ZAL4 - 0.05, { az: 171, el: 21, d: 113, cel: [25.8, 13, 0] }),
    szer(IN2 - 0.5, { az: 175, el: 20, d: 109, cel: [25.8, 13.4, 0] }),
    naRo(IN2 + 0.16, { az: 174, el: 25, d: 33, cel: [19.6, 2, -15.4] }),
    naRo(KL3 - 0.06, { az: 177, el: 23, d: 28, cel: [18.6, 2, -15.6] }),
    naRo(s5 + 0.3, { az: 179, el: 21, d: 25, cel: [18.2, 2, -15.4] }),
  ]
  B.ujecie({
    od: ZAL4,
    krag: { p: SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4)
      const Lp = tlo(d, lista('szara'), 0.25)
      stan(d, H, 'gotowa', t, { siec: 'r' })
      d.lan(null, [1, 0])
      const { nowy, pc } = kable(d)
      // przepięcie do sąsiedniego gniazda: wyjazd, krok w bok, wjazd
      const x = k(t, IN2 + 0.24, KL3 - 0.22, IO)
      const wys = 3.4 * k(t, IN2 - 0.02, IN2 + 0.26, OUT) * (1 - k(t, KL3 - 0.18, KL3, IN))
      const kon: Kon = { ...gni(2, wys), p: lerp3(gni(2).p, gni(3).p, x) }
      const L = nowy.ustaw({ druk: 0, kon, sr: sr(0, kon.p[0]) })
      // krople dochodzą do routera i tam giną; z komputera też nic nie przechodzi
      const I: Imp[] = []
      const J: Imp[] = []
      for (let i = 0; i < 5; i++) {
        const a = ZAL4 - 0.1 + i * 0.5
        if (a > IN2 - 0.9) break
        const y = V4 * (t - a)
        if (y > 0 && y < L + 14) I.push({ s: Math.min(L, y), kol: BIEL, ogon: 10, moc: y < L ? 1 : Math.max(0, 1 - (y - L) / 14) })
        const z = V4 * (t - a - 0.2)
        if (z > 0 && z < Lp + 14) J.push({ s: Math.min(Lp, z), kol: BIEL, ogon: 10, moc: z < Lp ? 1 : Math.max(0, 1 - (z - Lp) / 14) })
      }
      nowy.sygnal(I, 2)
      pc.sygnal(J, 2)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('sieć nie odpowiada', T(4, 'sieć') - 0.02, T(4, 'spróbuj') - 0.02, { x: 1440 })
  B.napis('inne gniazdo w routerze', IN2 + 0.02, s5 - 0.02)
  B.podpis('router', [RP[0], 3.9, RP[2] - 3], ZAL4 + 0.34, T(4, 'spróbuj') - 0.02, 40, -330)
  B.dz('uderzenie', ZAL4 + 0.16, 0.9)
  B.dz('szum', IN2 - 0.3, 0.45)
  B.dz('wysun', IN2, 0.5)
  B.dz('wtyczka', KL3, 1)
  B.dz('klik', KL3 + 0.02, 0.8)

  // ═════ 5. Zielona albo żółta: kabel działa, krople idą od drukarki przez router do komputera ═════
  const ZIE = T(5, 'świeci') - 0.04
  const ZOL = T(5, 'żółto') - 0.1
  const kab = T(5, 'kabel') - 0.1
  const s6 = S(6)
  B.ujecie({
    od: s5,
    krag: { p: gni(3).p, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naDiody(s5 - 0.05, 1.32, { x: -0.3 }), naDiody(kab + 0.3, 0.98, { x: 0.1 })])
      stan(d, H, 'gotowa', t, { siec: t < ZIE ? null : t < ZOL ? 'g' : 'y' })
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: ZIE, doo: ZIE + 0.5, el: (t, c) => <Blysk t={t} a={ZIE} kadr={c} p={SIEC} kol={ZLN} r={170} dl={0.46} /> })
  B.N.push({ od: ZOL, doo: ZOL + 0.5, el: (t, c) => <Blysk t={t} a={ZOL} kadr={c} p={SIEC} kol="#F2B705" r={170} dl={0.46} /> })
  podpisD('zielona', ZIE + 0.08, ZOL - 0.2)
  podpisD('albo żółta', ZOL + 0.02, kab - 0.02)
  B.dz('szum', s5, 0.35)
  B.dz('lampka', ZIE, 1)
  B.dz('lampka', ZOL, 1)
  /** zielone krople od drukarki przez router do komputera */
  const plyn = (d: DrukarkaFilm, t: number, od: number, L: number, Lp: number, kol: string, sk: number) => {
    const { nowy, pc } = kable(d)
    nowy.sygnal(strumien(t, L, { od, dt: 0.4, v: V4, kol, zKomp: false, ogon: 9 }), sk)
    pc.sygnal(strumien(t, Lp, { od: od + L / V4, dt: 0.4, v: V4, kol, zKomp: true, ogon: 9 }), sk)
  }
  B.ujecie({
    od: kab,
    krag: { p: SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [szer(kab - 0.05, { az: 171, el: 21, d: 112, cel: [25.8, 13, 0] }), szer(s6 + 0.3, { az: 176, el: 19, d: 107, cel: [25.8, 13.6, 0] })])
      const Lp = tlo(d, lista('szara'), 0.5)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      d.lan(null, [1, ruch(t, kab - 0.4)])
      const r = wR(3)
      const L = kable(d).nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      plyn(d, t, kab - 0.5, L, Lp, ZLN, 2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('kabel działa', kab + 0.2, s6 - 0.04, { x: 1440 })
  B.dz('szum', kab, 0.4)

  // ═════ 6. Adres: wysuw i anulowanie razem przez dwie sekundy, adres na drugiej etykiecie ═════
  const adr0 = T(6, 'adres')
  const fee = T(6, 'wysuwu') - 0.05
  const anu = T(6, 'anulowania') - 0.05
  const PUSC = T(6, 'sekundy') + 0.44
  const DR = PUSC + 0.12
  const dru = T(6, 'drugiej')
  const s7 = S(7)
  /** jedna etykieta z przerwą; koniec papieru przed drukiem */
  const DRK = 5.4
  const WY0 = 0.5
  B.ujecie({
    od: s6,
    krag: { p: MP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [
        { t: s6 - 0.05, az: -22, el: 24, d: 74 * H.F, cel: [0, H.YG * 0.6, 0], fov: 26 },
        { t: adr0 + 0.2, az: -14, el: 27, d: 68 * H.F, cel: [0, H.YG * 0.66, 0], fov: 26 },
        kl(T(6, 'przyciski') + 0.16, K.guziki, { dm: 1.42, cel: GUZ }),
        kl(PUSC + 0.2, K.guziki, { dm: 1.22, cel: GUZ }),
      ])
      stan(d, H, 'gotowa', t, { siec: 'g' })
      d.barwiaca({})
      d.etykiety({ wystaje: WY0, druk: 'puste' })
      d.wcisnij('feed', trzymaj(t, fee, PUSC))
      d.wcisnij('anuluj', trzymaj(t, anu, PUSC))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('adres drukarki', adr0 - 0.04, T(6, 'przytrzymaj') - 0.06)
  B.R.push({ i: 'feed', od: fee, doo: PUSC - 0.2 })
  B.R.push({ i: 'anuluj', od: anu, doo: PUSC - 0.2 })
  B.podpis('wysuw', H.GUZ.feed, fee + 0.06, PUSC - 0.04, H.z620 ? -440 : 330, H.z620 ? 140 : -20)
  B.podpis('anulowanie', H.GUZ.anuluj, anu + 0.06, PUSC - 0.04, 330, H.z620 ? 40 : 20)
  B.napis('przytrzymaj 2 sekundy', T(6, 'przez') - 0.04, PUSC - 0.04, { x: 1500 })
  B.dz('szum', s6, 0.35)
  B.dz('klik', fee + 0.02, 0.9)
  B.dz('klik', anu + 0.02, 0.9)
  B.dz('klik', PUSC, 0.5)
  /** kadr na wydruk: środek raportu na wysuniętej etykiecie */
  const RAP: V3 = [0, H.WYL[1] - 0.9, H.WYL[2] + 2.6]
  const naRap = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: -16, el: 38, d: 30, cel: RAP, fov: 26, ...o })
  /** dwie etykiety jedna za drugą: pierwsza z ustawieniami, druga z siecią (r); x = ile papieru już wyszło */
  const raporty = (d: DrukarkaFilm, x: number, r: 'rapsiec' | 'rapzera') => {
    d.barwiaca({ posuw: x })
    const kon = WY0 + x
    d.etykiety({ posuw: x, wystaje: kon - DRK - WY0, druk: r })
    d.odciete(0, kon - DRK - WY0, kon, { posuw: x, druk: 'raport' })
  }
  const DWA = 2 * DRK
  const v6 = DWA / (dru + 0.2 - DR)
  B.ujecie({
    od: PUSC + 0.06,
    krag: { p: H.GUZ.anuluj, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, [
        kl(PUSC, K.wylot, { az: -24, el: 30, dm: 1.0 }),
        kl(dru - 0.1, K.wylot, { az: -18, el: 34, dm: 0.96 }),
        naRap(dru + 0.5, { az: -10, el: 42, d: 25.5 }),
        naRap(s7 + 0.3, { az: -5, el: 44, d: 21.5, cel: [RAP[0] - 0.5, RAP[1] + 0.1, RAP[2]] }),
      ])
      stan(d, H, 'gotowa', t, { siec: 'g' })
      raporty(d, Math.min(DWA, bieg(t, DR, 1e9, v6)), 'rapsiec')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  /** rogi prostokąta na raporcie: cm od lewej i cm od góry etykiety */
  const rog = (x0: number, x1: number, y0: number, y1: number): V3[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => pktTasmy(H, y + 0.08, x - SZER / 2, 0.02))
  B.N.push({ od: dru + 0.42, doo: s7 + 0.02, el: (t, c) => <Obwod t={t} od={dru + 0.42} doo={s7 + 3} kadr={c} P={rog(0.5, 4.35, 2.42, 2.93)} ods={2} kol="#15994A" /> })
  B.napis('adres na drugiej etykiecie', dru - 0.02, s7 + 0.04)
  B.dz('druk', DR, 0.45, { dl: dru + 0.2 - DR })
  B.dz('dotyk', dru + 0.44, 0.7)

  // ═════ 7. Same zera: drukarka nie dostała adresu; DHCP w programie Zebry ═════
  const zer = T(7, 'zera')
  const PRG = T(7, 'programie') - 0.24
  const DH = T(7, 'de')
  const s8 = S(8)
  B.ujecie({
    od: s7,
    krag: { p: [-2.6, RAP[1], RAP[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [
        naRap(s7 - 0.05, { az: -5, el: 44, d: 22, cel: [RAP[0] - 0.4, RAP[1] + 0.1, RAP[2]] }),
        naRap(zer + 0.4, { az: 2, el: 45, d: 19.5, cel: [RAP[0] - 0.8, RAP[1] + 0.1, RAP[2]] }),
        naRap(PRG + 0.4, { az: 7, el: 43, d: 23, cel: [RAP[0] - 0.2, RAP[1], RAP[2]] }),
      ])
      stan(d, H, 'gotowa', t, { siec: 'g' })
      raporty(d, DWA, 'rapzera')
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.N.push({ od: zer - 0.06, doo: PRG + 0.02, el: (t, c) => <Obwod t={t} od={zer - 0.06} doo={PRG + 3} kadr={c} P={rog(0.52, 5.25, 2.42, 4.2)} ods={3} kol="#D3211C" /> })
  B.napis('same zera', T(7, 'same') - 0.05, T(7, 'drukarka') - 0.04)
  B.napis('drukarka nie dostała adresu', T(7, 'drukarka') + 0.08, PRG - 0.02)
  B.dz('uderzenie', s7 + 0.18, 0.8)
  B.dz('dotyk', zer, 0.6)
  const KDH = DH + 0.04
  const RAD = M6.srodek(KREATOR, KREATOR.dhcp)
  const k7b: Kl[] = [M6.kam(PRG - 0.05, 920, 72, { az: -8 }), M6.kam(T(7, 'ustaw'), 860, 48, { az: -4 }), M6.kam(DH - 0.12, 780, 40, { az: -3 }), M6.kam(KDH + 0.3, 790, 41, { az: -2 }), M6.kam(s8 + 0.3, 860, 50, { az: 1 })]
  const kreator = (d: DrukarkaFilm, n: 'kreator-ip' | 'kreator-dhcp') => {
    d.barwiaca({})
    d.dod.pokazMonitor(MON_POZ, 0, { warstwy: [warstwa(n, KREATOR)] })
  }
  B.ujecie({
    od: PRG,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      kreator(d, t < KDH ? 'kreator-ip' : 'kreator-dhcp')
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: T(7, 'ustaw') - 0.06, doo: s8 - 0.04, el: (t, c) => <Obwod t={t} od={T(7, 'ustaw') - 0.06} doo={s8 - 0.04} kadr={c} P={M6.rogi(KREATOR, KREATOR.dhcp)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: PRG + 0.3, doo: s8 + 0.02, el: (t, c) => <Kursor t={t} od={PRG + 0.3} doo={s8 + 0.02} kadr={c} p={lerp3([RAD[0] + 14, RAD[1] - 11, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, PRG + 0.4, KDH - 0.14, IO))} klik={[KDH]} /> })
  B.napis('Zebra Setup Utilities', PRG + 0.3, T(7, 'ustaw') - 0.1, { y: 44 })
  B.napis('ustaw DHCP', T(7, 'ustaw') + 0.02, s8 - 0.02, { y: 44 })
  B.dz('szum', PRG, 0.35)
  B.dz('klik', KDH, 0.9)

  const s9 = S(9)
  if (H.z620) {
    // ═════ 8 (ZD620). Adres zmienia się po wyłączeniu drukarki: stały adres, maska i brama w kreatorze ═════
    const WYL = T(8, 'wyłączeniu') - 0.22
    const WLA = WYL + 0.42
    const STA = T(8, 'ustaw') - 0.22
    const k8a: Kl[] = [
      kl(s8 - 0.1, K.przod, { az: -12, el: 13, dm: 1.52, cel: [0, H.YG * 0.72, 0] }),
      kl(STA + 0.3, K.przod, { az: -5, el: 12, dm: 1.4, cel: [0, H.YG * 0.72, 0] }),
    ]
    const ref8 = lot(STA - 0.2, k8a, { dryf: 0 })
    const ad1 = haslo({ tx: '192.168.1.45', ref: ref8, szer: 0.78 })
    const ad2 = haslo({ tx: '192.168.1.62', ref: ref8, szer: 0.78 })
    const ZM = WLA + 0.24
    B.ujecie({
      od: s8,
      krag: { p: RAD, dl: 0.38 },
      poza: (d, t) => {
        const c = lot(t, k8a)
        const m = t < WLA ? 1 - k(t, WYL, WYL + 0.08) : k(t, WLA, WLA + 0.2)
        stan(d, H, 'gotowa', t, { siec: 'g', moc: m })
        d.barwiaca({})
        d.etykiety({ wystaje: 0.5, druk: 'puste' })
        d.wcisnij('moc', Math.max(wcis(t, WYL), wcis(t, WLA)))
        ad1(d, c, oknoSlowa(t, s8 + 0.14, WYL + 0.1), TUSZ, { dy: -0.9 * (1 - k(t, s8 + 0.14, s8 + 0.4, OUT)) })
        ad2(d, c, k(t, ZM, ZM + 0.1) * (1 - k(t, STA + 0.12, STA + 0.3)), TUSZ, { dy: -0.9 * (1 - k(t, ZM, ZM + 0.26, OUT)) })
        return { kadr: c, ust: zalane(ZOLTE, c) }
      },
    })
    B.dz('uderzenie', s8 + 0.18, 0.8)
    B.dz('przelacznik', WYL, 0.9)
    B.dz('klik', WLA, 0.9)
    B.dz('uderzenie', ZM + 0.06, 0.9)
    const RST = M6.srodek(KREATOR, KREATOR.staly)
    const KST = T(8, 'stały') + 0.02
    const ADR = T(8, 'adres', 2) - 0.04
    const wiersz = (i: number): [number, number, number, number] => [783, 940 + 111 * i, 2060, 1034 + 111 * i]
    B.ujecie({
      od: STA,
      krag: { p: [0, H.YG * 0.5, 4], dl: 0.38 },
      poza: (d, t) => {
        const c = lot(t, [M6.kam(STA - 0.05, 900, 66, { az: -6 }), M6.kam(KST - 0.02, 790, 44, { az: -3 }), M6.kam(ADR + 0.1, 960, 53, { az: -1 }), M6.kam(s9 + 0.3, 970, 49.5, { az: 2 })])
        stan(d, H, 'gotowa', t, { siec: 'g' })
        kreator(d, t < KST ? 'kreator-dhcp' : 'kreator-ip')
        return { kadr: c, ust: swiatloSz(c) }
      },
    })
    B.N.push({ od: STA + 0.18, doo: ADR - 0.02, el: (t, c) => <Kursor t={t} od={STA + 0.18} doo={ADR - 0.02} kadr={c} p={lerp3([RST[0] + 10, RST[1] - 8, RST[2]], [RST[0] + 1.55, RST[1] - 0.05, RST[2]], k(t, STA + 0.14, KST - 0.04, IO))} klik={[KST]} /> })
    B.N.push({ od: KST - 0.1, doo: ADR - 0.02, el: (t, c) => <Obwod t={t} od={KST - 0.1} doo={ADR - 0.02} kadr={c} P={M6.rogi(KREATOR, KREATOR.staly)} kol={ZOLTE} ods={7} /> })
    ;[ADR, T(8, 'maskę') - 0.04, T(8, 'bramę') - 0.04].forEach((a, i) => {
      B.N.push({ od: a, doo: s9 - 0.02, el: (t, c) => <Obwod t={t} od={a} doo={s9 - 0.02} kadr={c} P={M6.rogi(KREATOR, wiersz(i))} kol={ZOLTE} ods={1} /> })
      B.dz('dotyk', a + 0.02, 0.7)
    })
    B.napis('stały adres', STA + 0.2, ADR - 0.04, { y: 44 })
    B.napis('adres, maska i brama', ADR, T(8, 'poda') - 0.04, { y: 44 })
    B.napis('dane od administratora sieci', T(8, 'poda') + 0.02, s9 - 0.04, { y: 44 })
    B.dz('szum', STA, 0.4)
    B.dz('klik', KST, 0.9)
  } else {
    // ═════ 8 (ZD621). Opcje wyłączone w drukarkach kupionych po 1 sierpnia 2025: najpierw hasło ═════
    const PLA = T(8, 'drukarki') - 0.22
    const DZI = T(8, 'pierwszym') + 0.06
    const MAJ = T(8, 'mają')
    const WYL = T(8, 'wyłączoną')
    const NAJ = T(8, 'najpierw')
    const HAS = T(8, 'ustaw') + 0.02
    const OTW = T(8, 'hasło') + 0.28
    const PROB = [T(8, 'możesz') + 0.06, T(8, 'zmienić') + 0.12]
    B.ujecie({
      od: s8,
      krag: { p: RAD, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, [M6.kam(s8 - 0.05, 860, 54, { az: 5 }), M6.kam(PROB[0], 780, 42, { az: 3 }), M6.kam(PLA + 0.4, 780, 38, { az: 1 })])
        stan(d, H, 'gotowa', t, { siec: 'g' })
        kreator(d, 'kreator-ip')
        return { kadr: c, ust: swiatloSz(c) }
      },
    })
    B.N.push({ od: s8 + 0.16, doo: PLA + 0.04, el: (t, c) => <Kursor t={t} od={s8 + 0.16} doo={PLA + 0.04} kadr={c} p={lerp3([RAD[0] + 8, RAD[1] - 7, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, s8 + 0.1, PROB[0] - 0.02, IO))} klik={PROB} /> })
    B.N.push({ od: PROB[0] + 0.1, doo: PLA + 0.04, el: (t, c) => <Obwod t={t} od={PROB[0] + 0.1} doo={PLA + 0.04} kadr={c} P={M6.rogi(KREATOR, KREATOR.dhcp)} kol={CZERW} ods={7} /> })
    B.napis('ustawień nie można zmienić', T(8, 'nie') - 0.05, PLA - 0.02, { y: 44 })
    for (const a of PROB) B.dz('klik', a, 0.7)
    // drukarka po lewej, karty po prawej; bok = o ile cm kadr jest przesunięty w prawo
    const obok = (t: number, az: number, el: number, dm: number, bok: number): Kl => kl(t, K.przod, { az, el, dm, cel: [bok * H.F * Math.cos((az * Math.PI) / 180), H.YG * 0.5, -bok * H.F * Math.sin((az * Math.PI) / 180)] })
    B.ujecie({
      od: PLA,
      krag: { p: RAD, dl: 0.4 },
      poza: (d, t) => {
        const c = lot(t, [obok(PLA - 0.05, -22, 13, 1.34, 12.4), obok(NAJ - 0.14, -17, 11, 1.4, 13), obok(NAJ + 0.36, -15, 11, 1.52, 18.4), obok(s9 + 0.3, -13, 10, 1.54, 18.8)])
        stan(d, H, 'gotowa', t, { siec: 'g' })
        d.barwiaca({})
        d.etykiety({ wystaje: 0.5, druk: 'puste' })
        return { kadr: c, ust: zalane(ZOLTE, c) }
      },
    })
    const CX = 1330
    B.N.push({ od: PLA + 0.2, doo: MAJ + 0.3, el: (t) => <Kalendarz t={t} od={PLA + 0.2} dz={DZI} doo={MAJ + 0.24} x={CX} y={580} mies="sierpień" rok="2025" rk={DZI + 0.86} dzien="1" /> })
    B.N.push({ od: MAJ + 0.06, doo: s9 + 0.02, el: (t) => <Opcje t={t} od={MAJ + 0.06} doo={s9 + 0.02} x={lerp(CX, 1075, k(t, NAJ - 0.12, NAJ + 0.3, IO))} y={600} tyt="Opcje sieciowe" wyl={[WYL - 0.05, null, WYL + 0.12]} wl={OTW + 0.1} /> })
    B.N.push({ od: NAJ, doo: s9 + 0.02, el: (t) => <KlodkaHaslo t={t} od={NAJ} ha={HAS} otw={OTW} doo={s9 + 0.02} x={1655} y={600} /> })
    B.napis('kupione po 1 sierpnia 2025', T(8, 'kupione') - 0.05, MAJ - 0.08)
    B.napis('część opcji wyłączona', MAJ + 0.22, NAJ - 0.1)
    B.napis('najpierw ustaw hasło', NAJ + 0.02, s9 - 0.04)
    B.dz('uderzenie', PLA + 0.34, 0.7)
    B.dz('dotyk', DZI + 0.06, 0.8)
    B.dz('dotyk', DZI + 0.92, 0.7)
    B.dz('szum', MAJ + 0.1, 0.5)
    B.dz('przelacznik', WYL - 0.02, 0.8)
    B.dz('przelacznik', WYL + 0.16, 0.8)
    B.dz('uderzenie', NAJ + 0.12, 0.7)
    for (let i = 0; i < 6; i++) B.dz('dotyk', lerp(HAS, OTW - 0.18, i / 5), 0.6)
    B.dz('kaseta', OTW + 0.02, 0.8)
  }

  // ═════ 9. Krople idą do komputera, drukarka dodana pod swoim adresem; zielone zalanie i GOTOWE ═════
  const dod = T(9, 'dodaj')
  const DOD = T(9, 'komputerze') + 0.02
  const MOC = T(9, 'gotowe') - 0.02
  const s10 = S(10)
  const WPIS = T(9, 'nim') // adres wpisuje się znak po znaku, potem nazwa portu
  const IPA = M2.srodek(PORT, PORT.adres)
  const OK9 = M2.srodek(PORT, PORT.ok)
  /** lista drukarek, nad nią okno portu z adresem; po kliknięciu OK okno się zamyka, a drukarka na liście jest gotowa */
  const okna9 = (t: number): Ekran => {
    const L = lista('ok', t, DOD + 0.1)
    const a = dod - 0.06
    const zam = 1 - k(t, DOD + 0.04, DOD + 0.18, IN)
    if (t < a || zam <= 0) return L
    const q = t < DOD ? otworz(t, a, [920, 900]) : { skala: lerp(0.8, 1, zam), moc: zam }
    // koniec każdego kolejnego znaku adresu 192.168.1.45 (px pliku okna)
    const KZ = [940, 975, 1021, 1058, 1076, 1106, 1153, 1191, 1207, 1238, 1264, 1304, 1343]
    const zn = (od: number) => Math.min(12, Math.max(0, Math.floor((t - od) / 0.032) + 1))
    const W = [...L.warstwy, warstwa('port-pusty', PORT, q)]
    if (t >= DOD) W.push(warstwa('port-adres', PORT, q))
    else {
      const [n, m] = [zn(WPIS), zn(WPIS + 0.1)]
      if (n > 0 && t >= WPIS) W.push(warstwa('port-adres', PORT, { wyt: [940, 638, KZ[n], 728] }))
      if (m > 0 && t >= WPIS + 0.1) W.push(warstwa('port-adres', PORT, { wyt: [688, 330, KZ[m] - 254, 418] }))
    }
    return { warstwy: W }
  }
  /** kamera przed monitorem za routerem: u = punkt ekranu pośrodku, d = odległość */
  const na2 = (t: number, u: number, d: number, az: number, el: number): Kl => { const q = M2.p(u, 540); return tyl(t, az, el, d, [q[0], MSK * 38.9 - 0.1667 * d, q[2]]) }
  const k9: Kl[] = [
    szer(s9 - 0.05, { az: 171, el: 20, d: 113, cel: [25.8, 13, 0] }),
    szer(dod - 0.12, { az: 175, el: 18, d: 109, cel: [26, 13.6, 0] }),
    na2(WPIS - 0.02, 960, 45, 179, 3),
    na2(DOD - 0.1, 960, 43.5, 180, 3),
    na2(DOD + 0.36, 760, 47, 181, 3),
    na2(MOC + 0.3, 740, 46, 181, 3),
  ]
  B.ujecie({
    od: s9,
    krag: { p: H.z620 ? M6.p(920, 540) : SIEC, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k9)
      const Lp = tlo(d, okna9(t), 0.5)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      d.lan(null, [1, ruch(t, s9 - 0.6)])
      const r = wR(3)
      const L = kable(d).nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      plyn(d, t, s9 - 0.8, L, Lp, ZLN, 2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('adres jest', T(9, 'adres') - 0.04, dod - 0.14, { x: 1440 })
  B.napis('dodaj drukarkę pod tym adresem', dod + 0.1, MOC - 0.34, { y: 44 })
  B.N.push({ od: WPIS - 0.06, doo: DOD + 0.02, el: (t, c) => <Obwod t={t} od={WPIS - 0.06} doo={DOD + 0.02} kadr={c} P={M2.rogi(PORT, PORT.adres)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: dod + 0.3, doo: MOC - 0.3, el: (t, c) => <Kursor t={t} od={dod + 0.3} doo={MOC - 0.3} kadr={c} p={lerp3([IPA[0] - 5, IPA[1] - 1.4, IPA[2]], [OK9[0] - 0.5, OK9[1] - 0.1, OK9[2]], k(t, WPIS + 0.3, DOD - 0.08, IO))} klik={[DOD]} /> })
  B.dz('szum', s9, 0.4)
  B.dz('szum', dod, 0.4)
  for (let i = 0; i < 4; i++) B.dz('dotyk', WPIS + i * 0.1, 0.35)
  B.dz('klik', DOD, 0.9)
  const k9b: Kl[] = [kl(MOC - 0.4, K.przod, { az: -13, el: 9, dm: 1.52, cel: [0, H.YG * 0.7, 0] }), kl(s10 + 0.4, K.przod, { az: -6, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] })]
  const sl9 = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.4, k9b, { dryf: 0 }), szer: 0.74 })
  const DR9 = MOC - 0.12
  B.ujecie({
    od: MOC - 0.34,
    krag: { p: M2.p(234, 596), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9b)
      stan(d, H, 'gotowa', t, { siec: 'g' })
      const p = bieg(t, DR9, s10 + 0.05, 9)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
      sl9(d, c, oknoSlowa(t, MOC - 0.08, s10 + 0.24), BIEL, { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', DR9, 0.45, { dl: s10 + 0.05 - DR9 })

  // ═════ 10. Sieć dalej nie działa: krople gasną na gnieździe, uszkodzona karta sieciowa; plansza serwisu ═════
  const S10 = s10 + 0.14
  const kar = T(10, 'karta')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    kl(S10 - 0.05, K.tyl, { az: 202, el: 19, dm: 0.9, cel: [0.6, H.YG * 0.36, -4] }),
    naGn(kar - 0.1, { az: 190, el: 14, d: 27, dy: 1.6 }),
    naGn(kar + 0.6, { az: 183, el: 12, d: 18, dy: 1.6 }),
    naGn(zgl + 0.3, { az: 178, el: 11, d: 15.6, dy: 1.5 }),
  ]
  const WYJ = kar - 0.16
  B.ujecie({
    od: S10,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k10)
      stan(d, H, 'gotowa', t)
      d.barwiaca({})
      d.zasilanie(1, ZAS)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.dod.pokazRouter(RP, Math.PI, 0.25)
      const w = 6.5 * k(t, WYJ, WYJ + 0.5, IO)
      const r = wR(3)
      const { nowy } = kable(d)
      const L = nowy.ustaw({ druk: w, spad: k(t, WYJ + 0.2, WYJ + 0.5, IO), kon: r.kon, sr: r.sr(w) })
      const I: Imp[] = []
      for (let i = 0; i < 3; i++) {
        const a = S10 + 0.02 + i * 0.44
        const y = L * 0.5 - 70 * (t - a)
        if (t < a || a > WYJ - 0.3) continue
        I.push({ s: Math.max(0, y), kol: BIEL, wstecz: true, ogon: 8, moc: y > 0 ? 1 : Math.max(0, 1 + y / 14) })
      }
      nowy.sygnal(I, 0.7)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('sieć nadal nie działa', T(10, 'sieć') + 0.02, kar - 0.12)
  B.napis('uszkodzona karta sieciowa', kar + 0.04, zgl - 0.14)
  B.podpis('gniazdo sieciowe', LAN, kar + 0.5, zgl - 0.1, 340, 170)
  B.dz('uderzenie', S10 + 0.14, 0.8)
  B.dz('wtyczka', WYJ + 0.08, 0.7)
  B.dz('dotyk', kar + 0.52, 0.6)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: LAN })
  return q
}

const OKNA620 = ['drukarki-ok-zd620', 'drukarki-szara-zd620', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres']
const OKNA621 = ['drukarki-ok-zd621', 'drukarki-szara-zd621', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres']
export const Zd620dBrakSieci = utworzFilm('ZD620d', brakSieci, OKNA620)
export const Zd620tBrakSieci = utworzFilm('ZD620t', brakSieci, OKNA620)
export const Zd621dBrakSieci = utworzFilm('ZD621d', brakSieci, OKNA621)
export const Zd621tBrakSieci = utworzFilm('ZD621t', brakSieci, OKNA621)
