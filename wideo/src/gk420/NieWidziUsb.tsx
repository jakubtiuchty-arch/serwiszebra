import type { Kadr, V3 } from '../hc100/silnik'
import { Easing } from 'remotion'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gladko, gniazdoHuba, gniazdoPC, miedzy, naMonitorze, px, rozgaleziacz, stanowisko, strumien, swiatloSz, zasWLewo, type Imp } from './kable'
import { Blysk, Kursor, Numer, Obwod, Strzalka, Wymiar } from './kableNakladki'
import type { Wersja } from './model'
import { DRUK, OPCJE, STRONA, STRONA_W, TOOLS, ZSU, naOknie, rogi, srodek, type Ekran, type Warstwa } from './okna'
import { ZIEL, ZOLTE, haslo, kl, led, oknoSlowa, scenaKoncowa, swiatlo, utworzFilm, zalane, wBok, type Budowa, type Koniec } from './Zestaw'

// Komputer nie widzi drukarki podłączonej kablem USB (GK420d, GK420t, GC420d, GC420t).
// Motyw: sygnał biegnący po kablu USB od komputera do drukarki. Niebieska kropla wraca czerwona albo gaśnie przy wtyczce;
// po dobrej kolejności (sterownik, potem drukarka) płyną zielone krople, dioda miga i drukarka drukuje.
// Kolejność według instrukcji Zebry: najpierw program ze sterownikiem, potem kabel USB i włączenie drukarki; gdy drukarki nie ma na liście,
// „Install New Printer”, model i port USB. Na monitorze są prawdziwe okna: Zebra Setup Utilities, ustawienia sterownika ZDesigner
// i strona serwis-zebry.pl/sterowniki (okna.ts). Nazwa modelu stoi od pierwszej klatki i wraca, gdy czyta ją lektor (Jakub 23.12.2026).

const NIEB = '#1E9BFF'
const CZW = '#FF3B2E'
const ZLN = '#2BC255'
/** prawdziwe okna z nazwą modelu z filmu */
const OKNA_M: Record<Wersja, { ster: string; opcje: string; nowa: string; wybrana: string }> = {
  GK420d: { ster: 'druk-gk420d', opcje: 'opcje-gk420d', nowa: 'zsu-nowa-gk420d', wybrana: 'zsu-wybrana-gk420d' },
  GK420t: { ster: 'druk-gk420t', opcje: 'opcje-gk420t', nowa: 'zsu-nowa-gk420t', wybrana: 'zsu-wybrana-gk420t' },
  GC420d: { ster: 'druk-gc420d', opcje: 'opcje-gc420d', nowa: 'zsu-nowa-gc420d', wybrana: 'zsu-wybrana-gc420d' },
  GC420t: { ster: 'druk-gc420t', opcje: 'opcje-gc420t', nowa: 'zsu-nowa-gc420t', wybrana: 'zsu-wybrana-gc420t' },
}
/** nazwa sterownika na pasku okna ustawień (piksele okna, szerokość 2400) */
const TYT: [number, number, number, number] = [8, 4, 728, 66]
type Kable = { stary: Przewod; nowy: Przewod }
const KABLE = new WeakMap<DrukarkaFilm, Kable>()
const kable = (d: DrukarkaFilm): Kable => {
  let m = KABLE.get(d)
  if (!m) KABLE.set(d, (m = { stary: new Przewod(d, 'usb', '#3E4A56'), nowy: new Przewod(d, 'usb', '#8D979F') }))
  return m
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const USB = H.ZL.usb
  const z0 = USB[2]
  const ZASX = H.ZL.zas[0]
  /** kabel zasilania odchodzi w lewo, z dala od kabla USB */
  const ZAS: V3[] = ZASX < -2.5 ? [[ZASX - 0.8, 0.5, z0 - 7.6], [ZASX - 7, 0.24, z0 - 10], [-34, 0.24, z0 - 13], [-90, 0.24, z0 - 26]] : zasWLewo(H)
  /** zwykła droga kabla: od drukarki łukiem w prawo, wzdłuż jej boku do komputera */
  const srW = (w: number): V3[] => [[USB[0] + 0.7, 1.0 - 0.6 * k(w, 2, 5.5), z0 - 6.4 - w * 1.05], [10.4, 0.35, z0 - 8.2 - w * 0.75], [14.4, 0.3, z0 - 5.2 - w * 0.3], [15.4, 0.3, -8], [14.9, 0.8, -2.8]]
  const SR = srW(0) // w = o ile cm wtyczka jest odsunięta od gniazda
  const PC0 = gniazdoPC(0)
  const wPC = (wys: number) => gniazdoPC(0, wys)
  /** rzeczy, które stoją z tyłu przez cały film */
  const tlo = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.zasilanie(1, ZAS)
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  const szer = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: 9, el: 13, d: 119, cel: [32.4, 18.4, -3], fov: 26, ...o })
  const tyl = (t: number, az: number, el: number, d: number, cel: V3): Kl => ({ t, az, el, d, cel, fov: 26 })
  const naWtyk = (t: number, o: { az?: number; el?: number; d?: number; dx?: number; dy?: number; dz?: number } = {}): Kl => tyl(t, o.az ?? 158, o.el ?? 17, o.d ?? 26, [USB[0] + (o.dx ?? 0.6), USB[1] + (o.dy ?? 0.7), z0 - 1.4 + (o.dz ?? 0)])
  /** wysokość celu kamery, przy której podpis u góry kadru stoi nad monitorem i nie zasłania okien */
  const nadMon = (d: number) => 38.9 - 0.1667 * d
  const napisM = (tx: string, od: number, doo: number) => B.napis(tx, od, doo, { y: 44 })
  const naMon = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: 0, el: 3, d: 76, cel: [MON_POZ[0], 27.3, MON_POZ[2]], fov: 26, ...o })
  // ── prawdziwe okna na monitorze
  const OK = OKNA_M[H.w]
  const zsu = (n: 'pusta' | 'nowa' | 'wybrana', o: Partial<Warstwa> = {}): Warstwa => ({ img: n === 'pusta' ? 'zsu-pusta' : OK[n], x: ZSU.x, y: ZSU.y, w: ZSU.w, ...o })
  const okno = (img: string, o: { x: number; y: number; w: number }, q: Partial<Warstwa> = {}): Warstwa => ({ img, x: o.x, y: o.y, w: o.w, ...q })
  const PUSTA: Ekran = { warstwy: [zsu('pusta')] }
  /** okno otwiera się od a: rośnie z punktu piv */
  const otw = (t: number, a: number, piv?: [number, number]): Partial<Warstwa> => ({ skala: lerp(0.35, 1, k(t, a, a + 0.24, OUT)), moc: k(t, a, a + 0.12), ...(piv ? { piv } : {}) })
  const jedn = (o: { x: number; y: number; w: number }, [a, b, c, d]: readonly [number, number, number, number]): [number, number] => [o.x + (((a + c) / 2) * o.w) / 2400, o.y + (((b + d) / 2) * o.w) / 2400]

  // ═════ 1. Nazwa modelu od pierwszej klatki; kamera odjeżdża na komputer: sygnał wraca czerwony, lista drukarek jest pusta ═════
  const s2 = S(2)
  const ZAL = T(1, 'zebra') - 0.02
  const TYL = T(1, 'podłączonej') - 0.1
  const WID = T(1, 'widzi') - 0.02
  const WYS = WID // sygnał wychodzi z komputera
  const k1: Kl[] = [
    { t: 0, az: -7, el: 9, d: 84 * H.F, cel: [-4.6, H.YG * 0.8, 0], fov: 26 },
    { t: WID - 0.3, az: -6, el: 9, d: 82 * H.F, cel: [-4.4, H.YG * 0.8, 0], fov: 26 },
    { t: WID + 0.36, az: 4, el: 11, d: 146, cel: [20.6, 19.6, -3], fov: 26 },
    { t: ZAL + 0.5, az: 5, el: 11, d: 143, cel: [21, 19.6, -3], fov: 26 },
  ]
  // słowo stoi na lewo od osi drukarki, żeby monitor nie zasłonił ostatniej litery, gdy kamera odjedzie
  const slM = haslo({ tx: H.w, ref: wBok(lot(0, k1, { dryf: 0 }), 0.06), szer: 0.6, maxH: 15 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1, { ped: true })
      led(d, 'g')
      tlo(d)
      stanowisko(d, PUSTA)
      slM(d, c, 1 - k(t, ZAL - 0.1, ZAL + 0.02), TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
      const { stary } = kable(d)
      const L = stary.ustaw({ druk: 0, kon: PC0, sr: SR })
      const DOJ = WYS + 0.42
      const tam = L - (L / 0.42) * (t - WYS)
      stary.sygnal(t < WYS ? [] : t < DOJ ? [{ s: tam, kol: NIEB, wstecz: true, ogon: 12 }] : [{ s: 118 * (t - DOJ), kol: CZW, ogon: 12 }], 2.4)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  const k1w: Kl[] = [
    { t: ZAL - 0.1, az: -9, el: 9, d: 82 * H.F, cel: [0, H.YG * 0.86, 0], fov: 26 },
    { t: TYL + 0.3, az: -4, el: 8, d: 74 * H.F, cel: [0, H.YG * 0.84, 0], fov: 26 },
  ]
  const slM2 = haslo({ tx: H.w, ref: lot(TYL + 0.1, k1w, { dryf: 0 }), szer: 0.8, maxH: 17 })
  B.ujecie({
    od: ZAL,
    krag: { p: naOknie(ZSU, 1000, 617), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      slM2(d, c, k(t, ZAL + 0.28, ZAL + 0.4) * (1 - k(t, TYL - 0.08, TYL + 0.04)), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.28, ZAL + 0.52, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', 0.1, 0.8)
  B.dz('szum', WID - 0.1, 0.5)
  B.dz('lampka', WYS + 0.42, 0.6)
  B.dz('szum', ZAL, 0.4)
  B.dz('uderzenie', ZAL + 0.3, 1)

  // ═════ 1b–2. Tył drukarki: sygnał gaśnie przy luźnej wtyczce; wtyczki do końca z obu stron ═════
  const wci = T(2, 'wciśnij')
  const obu = T(2, 'obu')
  const KL1 = T(2, 'drukarkę') + 0.16
  const KL2 = T(2, 'komputer') + 0.2
  const s3 = S(3)
  const LUZ = 1.5
  const LUZ_PC = 1.5
  const SRODEK: V3 = [14.6, 3, -7]
  const k2: Kl[] = [
    kl(TYL - 0.05, K.tyl, { az: 150, el: 20, dm: 0.92, cel: [4.5, H.YG * 0.36, -4] }),
    naWtyk(T(1, 'kablem') + 0.35, { az: 156, d: 34, dy: 1.6 }),
    naWtyk(s2 + 0.5, { az: 161, d: 27 }),
    naWtyk(wci + 0.25, { az: 164, d: 25, dx: 0.9 }),
    tyl(obu + 0.35, 171, 27, 62, SRODEK),
    naWtyk(KL1 - 0.02, { az: 163, d: 27, dx: 1 }),
    naWtyk(KL1 + 0.1, { az: 163, d: 26.5, dx: 1.2 }),
    tyl(KL2, 176, 24, 27, [20.6, 2.8, 0]),
    tyl(s3 + 0.3, 172, 27, 24, [21.2, 2.7, 0]),
  ]
  const odst = { d: TYL + 0.16, v: 74, dt: 0.62 }
  B.ujecie({
    od: TYL,
    krag: { p: H.WYL, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k2)
      led(d, 'g')
      tlo(d)
      stanowisko(d, PUSTA)
      const kiw = 0.7 * impuls(t, wci + 0.05, 0.34) + 0.7 * impuls(t, obu + 0.05, 0.34)
      const druk = t < KL1 ? LUZ - kiw * (t < KL1 - 0.3 ? 1 : 0) - LUZ * k(t, KL1 - 0.16, KL1, IN) : 0.05 * Math.abs(drga(t, KL1, 9, 14))
      const wys = LUZ_PC * k(t, wci - 0.1, wci + 0.1) - kiw * (t > obu ? 1 : 0) - LUZ_PC * k(t, KL2 - 0.16, KL2, IN)
      const { stary } = kable(d)
      const L = stary.ustaw({ druk, kon: wPC(wys), sr: SR })
      // przy luźnej wtyczce krople czerwienieją i gasną tuż przed gniazdem
      const I: Imp[] = []
      for (let i = 0; i < 6; i++) {
        const x = L * 0.62 - odst.v * (t - odst.d - i * odst.dt)
        if (x > L * 0.62 || odst.d + i * odst.dt > wci - 0.5) continue
        const s = Math.max(x, 0)
        I.push({ s, kol: s < 5 ? CZW : NIEB, wstecz: true, ogon: 9, moc: x > 0 ? 1 : Math.max(0, 1 + x / 16) })
      }
      if (t > KL2) I.push(...strumien(t, L, { od: KL2 + 0.06, dt: 0.5, v: 60, kol: NIEB, ogon: 9 }))
      stary.sygnal(I, 0.7)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  for (let i = 0; i < 6; i++) {
    const a = odst.d + i * odst.dt + 0.42
    if (odst.d + i * odst.dt > wci - 0.5) break
    B.N.push({ od: a, doo: a + 0.45, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[USB[0], USB[1] + 0.3, z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.35)
  }
  B.podpis('kabel USB', [USB[0], USB[1] - 0.1, z0 - 5.4], T(1, 'kablem') - 0.05, s2 + 0.1, 330, -40)
  B.napis('wciśnij kabel do końca', wci - 0.05, KL1 - 0.45)
  B.podpis('drukarka', [USB[0], USB[1] + 0.6, z0 - 2.2], obu + 0.12, KL1 - 0.32, 210, -190)
  B.podpis('komputer', [20.4, 3, 0.6], obu + 0.2, KL1 - 0.32, 90, 180)
  B.dz('szum', TYL, 0.45)
  B.dz('wysun', wci + 0.12, 0.5)
  B.dz('wysun', obu + 0.12, 0.5)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.8)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.45)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.8)

  // ═════ 3. Bez rozgałęziacza, inny kabel, krótki ═════
  const omi = T(3, 'omiń')
  const HUB_K = T(3, 'rozgałęziacz') + 0.2 // rozgałęziacz odjeżdża w górę
  const WPR = HUB_K + 0.44 // wtyczka prosto do komputera
  const INN = T(3, 'innego') - 0.02
  const NOW = T(3, 'kabla') + 0.42 // nowy kabel wpięty
  const dwo = T(3, 'do') - 0.02
  const s4 = S(4)
  // długi kabel leży w pętlach za drukarką
  const petla: V3[] = Array.from({ length: 15 }, (_, i) => {
    const a = Math.PI * (1 + i / 4.2)
    return [9.6 + 4.6 * Math.cos(a), 0.3 + 0.045 * i, z0 - 14.5 + 4.3 * Math.sin(a)] as V3
  })
  const srH = (w: number): V3[] => [[USB[0] - 0.2, 1.0, z0 - 6.4 - 0.75 * w], [USB[0] - 1, 0.5, z0 - 10 - 0.4 * w], ...petla, [15.6, 0.7, z0 - 17.5], [17.8, 0.6, z0 - 14]]
  const srP = (w: number): V3[] => [[USB[0] - 0.2, 1.0, z0 - 6.4 - 0.75 * w], [USB[0] - 1, 0.5, z0 - 10 - 0.4 * w], ...petla, [15.4, 0.5, z0 - 11], [14.2, 0.9, -5]]
  const k3: Kl[] = [
    tyl(s3 - 0.05, 170, 30, 66, [13.5, 2.6, -13]),
    tyl(omi + 0.3, 168, 32, 50, [15, 2.4, -11]),
    tyl(WPR, 170, 31, 47, [15.5, 2.4, -9]),
    tyl(INN + 0.3, 172, 30, 58, [13.5, 3, -11]),
    tyl(NOW, 170, 31, 54, [13.8, 2.6, -9.5]),
    tyl(s4 + 0.2, 176, 34, 47, [13.6, 1.6, -9.6]),
  ]
  B.ujecie({
    od: s3,
    krag: { p: [20, 2.5, 0.6], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3)
      led(d, 'g')
      tlo(d)
      stanowisko(d, PUSTA)
      const { stary, nowy } = kable(d)
      const cof = k(t, HUB_K - 0.42, HUB_K - 0.06, IO) // wtyczka wychodzi z rozgałęziacza
      const x = k(t, HUB_K - 0.02, WPR - 0.14, IO)
      const kon = t < HUB_K - 0.02 ? gniazdoHuba(4.6 * cof) : t < WPR - 0.14 ? miedzy(gniazdoHuba(4.6), wPC(4), x, 3.4) : wPC(4 * (1 - k(t, WPR - 0.14, WPR, IN)))
      const got = k(t, INN, INN + 0.62, IN) // stary kabel odjeżdża w górę
      if (got < 1) {
        const wyj = k(t, INN - 0.22, INN + 0.05, OUT)
        const L = stary.ustaw({ druk: 4.5 * wyj, kon: wyj > 0 ? wPC(4.5 * wyj) : kon, sr: srH(4.5 * wyj).map((p, i) => lerp3(p, srP(4.5 * wyj)[i], x)), up: [0, 60 * got, 0] })
        // długi kabel: sygnał słabnie po drodze
        const slab = (q: Imp): Imp => ({ ...q, kol: q.s < L * 0.55 ? CZW : NIEB, moc: k(q.s, L * 0.32, L * 0.8, (v) => v) })
        stary.sygnal([...strumien(t, L, { od: s3 - 0.4, doo: HUB_K - 0.42, dt: 0.42, v: 120, kol: NIEB, ogon: 11 }), ...strumien(t, L, { od: WPR + 0.02, doo: INN - 0.2, dt: 0.42, v: 120, kol: NIEB, ogon: 11 })].map(slab))
      }
      const up = 52 * k(t, HUB_K, HUB_K + 0.6, IN)
      if (up < 51) rozgaleziacz(d, wPC(5 * k(t, HUB_K - 0.22, HUB_K + 0.05, OUT)), [0, up, 0])
      const we = k(t, INN + 0.34, NOW - 0.16, OUT)
      if (t > INN + 0.34) {
        const w = 5 * (1 - k(t, NOW - 0.16, NOW, IN))
        const L = nowy.ustaw({ druk: w, kon: wPC(w), sr: srW(w), up: [0, 46 * (1 - we), 0] })
        nowy.sygnal(strumien(t, L, { od: NOW + 0.1, dt: 0.55, v: 70, kol: NIEB, ogon: 10 }))
      }
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.podpis('rozgałęziacz', [17.4, 1.8, -10], omi - 0.2, HUB_K - 0.1, -470, 120)
  B.napis('kabel prosto do komputera', HUB_K + 0.06, INN - 0.12)
  B.napis('inny kabel', INN + 0.1, dwo - 0.18)
  B.N.push({
    od: dwo,
    doo: s4 + 0.02,
    el: (t, kadr) => <Wymiar t={t} od={dwo} doo={s4} kadr={kadr} P={DROGA} ods={64} tx="do 2 m" dx={-84} dy={58} />,
  })
  const DROGA = gladko([[USB[0], USB[1], z0 - 2.4], ...SR, [19.5, 2.4, 0.6]], 48)
  B.dz('wysun', HUB_K - 0.3, 0.5)
  B.dz('szum', HUB_K + 0.2, 0.5)
  B.dz('wtyczka', WPR, 0.9)
  B.dz('wysun', INN, 0.6)
  B.dz('szum', INN + 0.3, 0.4)
  B.dz('wtyczka', NOW, 1)
  B.dz('klik', NOW + 0.02, 0.7)
  B.dz('napiecie', dwo + 0.2, 0.4)

  // ═════ 4. Kabel dobry, a drukarki nie ma: sterownik. Kolejność: 1 sterownik, 2 drukarka ═════
  const win = T(4, 'winny')
  const ste = T(4, 'sterownik')
  const waz = T(4, 'ważna')
  const N1 = T(4, 'sterownik', 2) - 0.06
  const N2 = T(4, 'drukarka') - 0.08
  const s5 = S(5)
  const k4w: Kl[] = [
    { t: s4 - 0.1, az: 11, el: 9, d: 84 * H.F, cel: [0, H.YG * 0.86, 0], fov: 26 },
    { t: win + 0.3, az: 6, el: 8, d: 79 * H.F, cel: [0, H.YG * 0.84, 0], fov: 26 },
  ]
  const sl4 = haslo({ tx: 'BRAK POŁĄCZENIA', ref: lot(win - 0.3, k4w, { dryf: 0 }), szer: 0.86 })
  B.ujecie({
    od: s4,
    krag: { p: [20, 2.5, 0.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4w)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl4(d, c, oknoSlowa(t, s4 + 0.3, win + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, s4 + 0.3, s4 + 0.54, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  const MZ = MON_POZ[2]
  const TYTS = srodek(DRUK, TYT)
  const k4: Kl[] = [
    naMon(win - 0.05, { az: -5, el: 2, d: 62, cel: [MON_POZ[0], nadMon(62), MZ] }),
    naMon(ste + 0.12, { az: -2, el: 2, d: 42, cel: [TYTS[0] + 6, nadMon(42), MZ] }),
    naMon(waz - 0.06, { az: 0, el: 2, d: 37, cel: [TYTS[0] + 4.6, nadMon(37), MZ] }),
    szer(waz + 0.85, { az: 4, d: 122, cel: [31.5, 20.4, -3] }),
    szer(s5 + 0.3, { az: 10, d: 117, cel: [31.5, 20.4, -3] }),
  ]
  const STER: Ekran = { warstwy: [okno(OK.ster, DRUK), ...(H.t ? [] : [okno('druk-termiczny', DRUK)])] }
  B.ujecie({
    od: win - 0.02,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      led(d, 'g')
      tlo(d)
      stanowisko(d, STER)
      const { nowy } = kable(d)
      nowy.ustaw({ druk: 0, kon: PC0, sr: SR })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: ste + 0.04, doo: waz + 0.02, el: (t, c) => <Obwod t={t} od={ste + 0.04} doo={waz + 0.02} kadr={c} P={rogi(DRUK, TYT)} kol={ZOLTE} ods={5} /> })
  napisM('sterownik drukarki', win + 0.2, waz - 0.06)
  B.napis('ważna jest kolejność', waz + 0.34, N1 - 0.22)
  const MGORA: V3 = [MON_POZ[0], 39.4, MON_POZ[2]]
  const DGORA: V3 = [0, H.YG, 0]
  B.N.push({ od: N1, doo: s5 + 0.02, el: (t, c) => <Numer t={t} od={N1} doo={s5} kadr={c} p={MGORA} nr={1} tx="sterownik" dy={-76} /> })
  B.N.push({ od: N2, doo: s5 + 0.02, el: (t, c) => <Numer t={t} od={N2} doo={s5} kadr={c} p={DGORA} nr={2} tx="drukarka" dy={-110} /> })
  B.N.push({
    od: N2 - 0.34,
    doo: s5 + 0.02,
    el: (t, c) => {
      const [a, b] = [px(c, MGORA), px(c, DGORA)]
      return <Strzalka t={t} od={N2 - 0.34} doo={s5} a={[a[0] - 260, a[1] - 60]} b={[b[0] + 130, b[1] - 210]} luk={60} />
    },
  })
  B.dz('uderzenie', s4 + 0.2, 1)
  B.dz('szum', win, 0.4)
  B.dz('dotyk', ste + 0.06, 0.7)
  B.dz('szum', waz + 0.3, 0.45)
  B.dz('uderzenie', N1 + 0.06, 0.8)
  B.dz('uderzenie', N2 + 0.06, 0.8)

  // ═════ 5. Wyłącznik z tyłu, potem jednym ruchem do gniazda USB: kabel wychodzi ═════
  /** włącznik z tyłu z tej strony, z której wtyczka zasilania go nie zasłania (da = kąt od osi drukarki) */
  const naWl = (t: number, da: number, o: { el?: number; dm?: number } = {}): Kl => kl(t, K.wlacznik, { az: 180 + (H.ZL.zas[0] > H.ZL.wlacznik[0] ? da : -da), ...o })
  const wyl = T(5, 'wyłącz')
  const odl = T(5, 'odłącz')
  const ODL = T(5, 'kabel')
  const s6 = S(6)
  const PST = wyl + 0.2 // przełącznik w dół
  const LEZY = { druk: 5.6, spad: 1.0 }
  const k5: Kl[] = [
    naWl(s5 - 0.05, 12, { el: 18, dm: 1.3 }),
    naWl(PST - 0.06, 20, { dm: 0.68 }),
    naWl(odl - 0.1, 22, { dm: 0.64 }),
    naWtyk(ODL, { az: 157, d: 29, el: 19, dx: 1 }),
    naWtyk(s6 + 0.4, { az: 163, d: 31, el: 21, dx: 1.6, dz: -2 }),
  ]
  B.ujecie({
    od: s5,
    krag: { p: [0, H.YG * 0.5, 0], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5)
      led(d, 'g', 1 - k(t, PST, PST + 0.08))
      tlo(d)
      d.wlacznik(1 - k(t, PST - 0.05, PST + 0.04, IN))
      const { nowy } = kable(d)
      const w = LEZY.druk * k(t, ODL - 0.06, ODL + 0.5, IOQ)
      nowy.ustaw({ druk: w, sr: srW(w), spad: LEZY.spad * k(t, ODL + 0.3, ODL + 0.62, IO), kon: PC0 })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('wyłącz przełącznikiem z tyłu', wyl - 0.05, odl - 0.1)
  B.napis('odłącz kabel USB', odl, s6 - 0.1)
  B.dz('szum', s5, 0.35)
  B.N.push({ od: PST, doo: PST + 0.5, el: (t, c) => <Blysk t={t} a={PST} kadr={c} p={H.ZL.wlacznik} kol={'#FFFFFF'} r={230} dl={0.46} /> })
  B.dz('przelacznik', PST, 1)
  B.dz('szum', odl + 0.1, 0.4)
  B.dz('wtyczka', ODL + 0.04, 0.7)
  B.dz('wysun', ODL + 0.2, 0.6)

  // ═════ 6. Program Zebra Setup Utilities; jest na naszej stronie, w zakładce Sterowniki ═════
  const zna = T(6, 'znajdziesz')
  const PRZ = T(6, 'zakładce') // strona przewija się do programu
  const KLP = T(6, 'sterowniki') + 0.62 // kliknięcie „Pobierz”
  const s7 = S(7)
  const OTW = s6 + 0.2
  const przew = (t: number) => STRONA.dol * k(t, PRZ - 0.04, PRZ + 0.62, Easing.bezier(0.5, 0, 0.15, 1))
  const strona = (t: number): { x: number; y: number; w: number } => ({ x: 0, y: 1100 * (1 - k(t, zna - 0.1, zna + 0.3, Easing.bezier(0.3, 0, 0.1, 1))) - przew(t), w: STRONA.w })
  const naStronie = (t: number, [a, b, c, d]: readonly [number, number, number, number]) => srodek(strona(t), [a, b, c, d], STRONA_W)
  const POBZ = naStronie(s7, STRONA.pobierz)
  const TYTUL = naOknie(ZSU, 760, 500)
  const k6: Kl[] = [
    naMon(s6 - 0.05, { az: -10, d: 84, cel: [MON_POZ[0] - 1, nadMon(84), MZ] }),
    naMon(T(6, 'program') - 0.1, { az: -5, d: 46, cel: [TYTUL[0] + 3, TYTUL[1] + 1.6, MZ] }),
    naMon(zna - 0.16, { az: -3, d: 43, cel: [TYTUL[0] + 3, TYTUL[1] + 1.8, MZ] }),
    naMon(zna + 0.5, { az: 0, d: 68, cel: [MON_POZ[0], nadMon(68), MZ] }),
    naMon(PRZ + 0.02, { az: 1, d: 67, cel: [MON_POZ[0], nadMon(67), MZ] }),
    naMon(KLP - 0.2, { az: 2, d: 63.5, cel: [MON_POZ[0] + 0.4, nadMon(63.5), MZ] }),
    naMon(s7 + 0.3, { az: 3, d: 62.5, cel: [MON_POZ[0] + 0.6, nadMon(62.5), MZ] }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: [USB[0], 0.8, z0 - 7], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k6)
      led(d, null)
      tlo(d)
      const W = [zsu('pusta', otw(t, OTW, [920, 1000]))]
      if (t > zna - 0.1) W.push({ img: 'strona-sterowniki', ...strona(t) })
      stanowisko(d, { warstwy: W })
      kable(d).nowy.ustaw({ ...LEZY, kon: PC0, sr: srW(LEZY.druk) })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('Zebra Setup Utilities', T(6, 'zainstaluj') - 0.02, zna - 0.08)
  napisM('serwis-zebry.pl/sterowniki', zna + 0.3, s7 - 0.02)
  B.N.push({
    od: PRZ + 0.3,
    doo: s7 + 0.02,
    el: (t, c) => <Kursor t={t} od={PRZ + 0.3} doo={s7 + 0.3} kadr={c} p={lerp3([POBZ[0] - 13, POBZ[1] + 8, POBZ[2]], [POBZ[0] + 2.2, POBZ[1] - 0.1, POBZ[2]], k(t, PRZ + 0.4, KLP - 0.14, IO))} klik={[KLP]} />,
  })
  B.dz('szum', s6, 0.35)
  B.dz('klik', OTW + 0.04, 0.6)
  B.dz('wysun', zna + 0.02, 0.5)
  B.dz('szum', PRZ + 0.2, 0.3)
  B.dz('klik', KLP, 0.9)

  // ═════ 7. Kabel do drukarki, włącznik z tyłu, dioda żółta i zielona; drukarka sama pojawia się na liście ═════
  const POD = T(7, 'podłącz')
  const WP = T(7, 'kabel') + 0.06
  const wla = T(7, 'włącz')
  const NAC = wla + 0.24
  const PAN7 = T(7, 'drukarkę') + 0.2 // z włącznika na diodę
  const ZIE7 = T(7, 'powinna') + 0.06
  const LIS = T(7, 'sama') - 0.02 // wracamy na monitor
  const POJ = T(7, 'pojawić') + 0.14
  const s8 = S(8)
  const wtyk7 = (d: DrukarkaFilm, t: number) => {
    const { nowy } = kable(d)
    const w = LEZY.druk * (1 - k(t, POD - 0.2, WP - 0.12, IO) * 0.72) * (1 - k(t, WP - 0.12, WP, IN))
    const L = nowy.ustaw({ druk: w, sr: srW(w), spad: LEZY.spad * (1 - k(t, POD - 0.24, POD, IO)), kon: PC0 })
    nowy.sygnal(strumien(t, L, { od: WP - L / 90, dt: 0.42, v: 90, kol: NIEB, ogon: 9 }))
  }
  const k7: Kl[] = [
    naWtyk(s7 - 0.05, { az: 164, d: 35, el: 21, dx: 1.6, dz: -1.6 }),
    naWtyk(WP, { az: 157, d: 27, el: 18, dx: 0.9 }),
    naWtyk(WP + 0.12, { az: 157.5, d: 26.6, el: 18, dx: 0.8 }),
    naWl(NAC - 0.02, 20, { dm: 0.68 }),
    naWl(PAN7 + 0.4, 23, { dm: 0.62 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: POBZ, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      led(d, t < NAC ? null : 'y')
      tlo(d)
      d.wlacznik(k(t, NAC - 0.05, NAC + 0.04, IN))
      wtyk7(d, t)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: WP, doo: WP + 0.5, el: (t, c) => <Blysk t={t} a={WP} kadr={c} p={USB} kol={NIEB} r={150} dl={0.46} /> })
  B.napis('najpierw kabel', T(7, 'teraz') - 0.04, wla - 0.1)
  B.napis('potem przełącznik z tyłu', wla + 0.02, PAN7 + 0.04)
  B.dz('szum', s7, 0.35)
  B.dz('wtyczka', WP, 1)
  B.dz('klik', WP + 0.02, 0.8)
  B.N.push({ od: NAC, doo: NAC + 0.5, el: (t, c) => <Blysk t={t} a={NAC} kadr={c} p={H.ZL.wlacznik} kol={ZOLTE} r={230} dl={0.46} /> })
  B.dz('przelacznik', NAC, 1)
  const k7b: Kl[] = [kl(PAN7 - 0.05, K.panel, { dm: 0.98 }), kl(LIS + 0.4, K.panel, { az: -3, dm: 0.8 })]
  B.ujecie({
    od: PAN7,
    krag: { p: H.ZL.wlacznik, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      if (t < ZIE7) led(d, 'y')
      else led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('gotowa: dioda zielona', ZIE7 + 0.02, LIS + 0.02)
  B.dz('szum', PAN7, 0.3)
  B.dz('lampka', ZIE7 + 0.02, 0.9)
  const LSR = srodek(ZSU, [...ZSU.lista])
  const WPIS = srodek(ZSU, [...ZSU.wpis])
  const k7c: Kl[] = [
    naMon(LIS - 0.05, { az: -4, d: 58, cel: [LSR[0] + 2, nadMon(58), MZ] }),
    naMon(POJ - 0.05, { az: -2, d: 38, cel: [LSR[0] + 2.4, nadMon(38), MZ] }),
    naMon(s8 + 0.3, { az: 0, d: 32, cel: [WPIS[0] + 7.4, nadMon(32), MZ] }),
  ]
  B.ujecie({
    od: LIS,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7c)
      led(d, 'g')
      tlo(d)
      const W = [zsu('pusta')]
      if (t > POJ) W.push(zsu('nowa', { wyt: [...ZSU.wpis], skala: lerp(0.6, 1, k(t, POJ, POJ + 0.22, OUT)), moc: k(t, POJ, POJ + 0.14) }))
      stanowisko(d, { warstwy: W })
      kable(d).nowy.ustaw({ druk: 0, kon: PC0, sr: SR })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('drukarka na liście', POJ + 0.04, s8 - 0.04)
  B.N.push({ od: POJ + 0.24, doo: s8 + 0.04, el: (t, c) => <Obwod t={t} od={POJ + 0.24} doo={s8 + 0.04} kadr={c} P={rogi(ZSU, [...ZSU.wpis])} kol={ZIEL} ods={6} /> })
  B.dz('szum', LIS, 0.35)
  B.dz('klik', POJ + 0.04, 0.9)

  // ═════ 8. Lista dalej pusta: instalacja nowej drukarki, model i port USB ═════
  const nie = T(8, 'nie')
  const KLN = T(8, 'drukarki') + 0.2 // kliknięcie „Install New Printer”
  const wyb = T(8, 'wybierz')
  const MOD = T(8, 'model') - 0.04
  const POR = T(8, 'port') - 0.02
  const s9 = S(9)
  const NOWA = srodek(ZSU, [...ZSU.nowa])
  const PUSB = srodek(OPCJE, [...OPCJE.usb])
  const k8n: Kl[] = [
    naMon(s8 - 0.05, { az: 4, d: 47, cel: [LSR[0] + 2.4, nadMon(47), MZ] }),
    naMon(T(8, 'kliknij') - 0.05, { az: 2, d: 43, cel: [LSR[0] + 2.4, nadMon(43), MZ] }),
    naMon(KLN - 0.2, { az: 1, d: 31, cel: [NOWA[0] - 4.5, nadMon(31), MZ] }),
    naMon(wyb + 0.3, { az: 0, d: 50, cel: [MON_POZ[0], nadMon(50), MZ] }),
    naMon(s9 + 0.2, { az: -2, d: 47.5, cel: [MON_POZ[0], nadMon(47.5), MZ] }),
  ]
  B.ujecie({
    od: s8,
    krag: { p: WPIS, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8n)
      led(d, 'g')
      tlo(d)
      const W = [zsu('pusta')]
      if (t > KLN + 0.06) W.push(okno(OK.opcje, OPCJE, otw(t, KLN + 0.06, jedn(ZSU, ZSU.nowa))))
      stanowisko(d, { warstwy: W })
      kable(d).nowy.ustaw({ druk: 0, kon: PC0, sr: SR })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: nie - 0.02, doo: T(8, 'kliknij') + 0.02, el: (t, c) => <Obwod t={t} od={nie - 0.02} doo={T(8, 'kliknij') + 0.02} kadr={c} P={rogi(ZSU, [...ZSU.lista])} kol={CZERW} ods={2} /> })
  B.N.push({ od: T(8, 'instalację') - 0.02, doo: KLN + 0.1, el: (t, c) => <Obwod t={t} od={T(8, 'instalację') - 0.02} doo={KLN + 0.1} kadr={c} P={rogi(ZSU, [...ZSU.nowa])} kol={ZOLTE} ods={7} /> })
  B.N.push({
    od: T(8, 'kliknij') - 0.1,
    doo: KLN + 0.3,
    el: (t, c) => <Kursor t={t} od={T(8, 'kliknij') - 0.1} doo={KLN + 0.3} kadr={c} p={lerp3([NOWA[0] - 12, NOWA[1] - 7, NOWA[2]], [NOWA[0] + 2.75, NOWA[1] - 0.05, NOWA[2]], k(t, T(8, 'kliknij'), T(8, 'nowej'), IO))} klik={[KLN]} />,
  })
  B.N.push({ od: MOD, doo: s9 + 0.02, el: (t, c) => <Obwod t={t} od={MOD} doo={s9 + 0.02} kadr={c} P={rogi(OPCJE, [...OPCJE.nazwa])} kol={ZOLTE} ods={8} /> })
  B.N.push({ od: POR, doo: s9 + 0.02, el: (t, c) => <Obwod t={t} od={POR} doo={s9 + 0.02} kadr={c} P={rogi(OPCJE, [...OPCJE.usb])} kol={ZOLTE} ods={6} /> })
  napisM('nie ma drukarki na liście', nie - 0.02, T(8, 'kliknij') - 0.04)
  napisM('instalacja nowej drukarki', T(8, 'kliknij') + 0.02, KLN + 0.02)
  napisM('wybierz swój model', wyb - 0.02, POR - 0.04)
  napisM('port USB', POR + 0.02, s9 - 0.06)
  B.dz('szum', s8, 0.35)
  B.dz('uderzenie', nie + 0.02, 0.6)
  B.dz('klik', KLN, 0.9)
  B.dz('wysun', KLN + 0.1, 0.4)
  B.dz('dotyk', MOD + 0.02, 0.6)
  B.dz('dotyk', POR + 0.02, 0.6)

  // ═════ 9. Etykieta testowa z programu: zielone krople, dioda miga na zielono ═════
  const KNA = T(9, 'wydrukuj') + 0.06 // „Open Printer Tools”
  const DRK = T(9, 'testową') + 0.12 // „Send”
  const dio = T(9, 'dioda')
  const dan = T(9, 'dane')
  const s10 = S(10)
  const MIG = dio - 0.02
  const mig = (t: number) => (t < MIG ? 1 : (() => { const f = ((t - MIG) % 0.4) / 0.4; return f < 0.5 ? 1 - k(f, 0, 0.12) : k(f, 0.5, 0.62) })())
  const NRZ = srodek(ZSU, [...ZSU.narz])
  const WYSL = srodek(TOOLS, [...TOOLS.wyslij])
  const k9t: Kl[] = [
    naMon(s9 - 0.05, { az: 4, d: 62, cel: [MON_POZ[0] + 1, nadMon(62), MZ] }),
    naMon(KNA, { az: 3, d: 61, cel: [MON_POZ[0] + 1, nadMon(61), MZ] }),
    naMon(DRK - 0.1, { az: 4, d: 61, cel: [MON_POZ[0], nadMon(61), MZ] }),
    naMon(DRK + 0.06, { az: 6, d: 62, cel: [MON_POZ[0] - 0.6, nadMon(62), MZ] }),
    { t: DRK + 0.46, az: 24, el: 24, d: 66, cel: [19, 7, -3], fov: 26 },
    kl(MIG + 0.14, K.panel, { az: 8, el: 50, dm: 0.92 }),
    kl(dan - 0.25, K.panel, { az: 4, el: 52, dm: 0.72, cel: [K.panel.cel[0] + 0.6, K.panel.cel[1], K.panel.cel[2]] }),
    { t: dan + 0.5, az: 34, el: 36, d: 60 * H.F, cel: [7.5, H.YG * 0.42, -3], fov: 26 },
    { t: s10 + 0.3, az: 26, el: 38, d: 54 * H.F, cel: [6.5, H.YG * 0.46, -2.4], fov: 26 },
  ]
  B.ujecie({
    od: s9,
    krag: { p: PUSB, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9t)
      tlo(d)
      led(d, 'g', mig(t))
      const W = [zsu('wybrana')]
      if (t > KNA + 0.04) W.push(okno('tools', TOOLS, otw(t, KNA + 0.04, jedn(ZSU, ZSU.narz))))
      stanowisko(d, { warstwy: W })
      const { nowy } = kable(d)
      const L = nowy.ustaw({ druk: 0, kon: PC0, sr: SR })
      nowy.sygnal(strumien(t, L, { od: DRK + 0.05, dt: 0.2, v: 62, kol: ZLN, ogon: 8 }), 1.7)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('wydrukuj etykietę testową', T(9, 'wydrukuj') - 0.05, DRK + 0.02)
  B.N.push({
    od: s9 + 0.08,
    doo: DRK + 0.32,
    el: (t, c) => {
      const a = lerp3([NRZ[0] - 5, NRZ[1] - 4, NRZ[2]], [NRZ[0] + 2.5, NRZ[1] - 0.05, NRZ[2]], k(t, s9 + 0.06, KNA - 0.08, IO))
      return <Kursor t={t} od={s9 + 0.08} doo={DRK + 0.32} kadr={c} p={lerp3(a, [WYSL[0] + 1.15, WYSL[1] - 0.1, WYSL[2]], k(t, KNA + 0.14, DRK - 0.12, IO))} klik={[KNA, DRK]} />
    },
  })
  B.N.push({ od: s9 + 0.12, doo: KNA + 0.1, el: (t, c) => <Obwod t={t} od={s9 + 0.12} doo={KNA + 0.1} kadr={c} P={rogi(ZSU, [...ZSU.narz])} kol={ZOLTE} ods={6} /> })
  B.N.push({ od: KNA + 0.36, doo: DRK + 0.1, el: (t, c) => <Obwod t={t} od={KNA + 0.36} doo={DRK + 0.1} kadr={c} P={rogi(TOOLS, [...TOOLS.wyslij])} kol={ZOLTE} ods={6} /> })
  B.napis('miga na zielono', T(9, 'miga') - 0.05, dan - 0.12)
  B.napis('dane dochodzą do drukarki', dan + 0.02, s10 - 0.1)
  B.dz('szum', s9, 0.35)
  B.dz('klik', KNA, 0.9)
  B.dz('klik', DRK, 0.9)
  B.dz('szum', DRK + 0.3, 0.45)
  for (let i = 0; i < 7; i++) if (MIG + 0.22 + i * 0.4 < s10 - 0.1) B.dz('lampka', MIG + 0.22 + i * 0.4, i < 4 ? 0.55 : 0.3)

  // ═════ 10. Etykieta wychodzi: zielone zalanie i GOTOWE razem ze słowem lektora ═════
  const MOC = S(10) + 0.92 // zielone zalanie 0,56 s po początku sceny: tam wchodzi muzyka
  const s11 = S(11)
  const DR = s10 + 0.12
  const k10: Kl[] = [
    kl(s10 - 0.1, K.wylot, { az: -20, el: 26, dm: 1.0 }),
    kl(MOC - 0.3, K.wylot, { az: -18, el: 24, dm: 1.03 }),
    kl(MOC + 0.12, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s11 + 0.1, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl10 = haslo({ tx: 'GOTOWE', ref: lot(s11 - 0.6, k10, { dryf: 0 }), szer: 0.74 })
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    led(d, 'g', t < s11 - 0.5 ? mig(t) : 1)
    const p = bieg(t, DR, s11 - 0.3, 8)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
    sl10(d, c, oknoSlowa(t, MOC - 0.08, s11 + 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s10, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: H.WYL, dl: 0.38 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('druk', DR, 0.45, { dl: s11 - 0.3 - DR })
  B.dz('uderzenie', MOC, 1)

  // ═════ 11. Dalej bez połączenia: uszkodzone gniazdo USB w drukarce; potem plansza serwisu ═════
  const zgl = T(11, 'zgłoś')
  const usz = T(11, 'uszkodzone')
  const gni = T(11, 'gniazdo')
  const WYJ = usz - 0.12
  const k11: Kl[] = [
    kl(s11 - 0.05, K.tyl, { az: 152, el: 18, dm: 0.84, cel: [4.5, H.YG * 0.34, -4] }),
    naWtyk(usz - 0.1, { az: 159, d: 31, dy: 1.2 }),
    naWtyk(gni + 0.2, { az: 166, d: 18.5, el: 14, dx: 0.2, dy: 0.7, dz: 0.8 }),
    naWtyk(zgl + 0.3, { az: 168, d: 16, el: 13, dx: 0.1, dy: 0.7, dz: 1 }),
  ]
  const st11 = { od: s11 + 0.12, dt: 0.55, v: 80 }
  B.ujecie({
    od: s11,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k11)
      led(d, 'g', 1)
      tlo(d)
      const { nowy } = kable(d)
      const wy = k(t, WYJ, WYJ + 0.5, IOQ)
      const L = nowy.ustaw({ druk: 7 * wy, spad: 1.0 * k(t, WYJ + 0.2, WYJ + 0.5, IO), kon: PC0, sr: srW(7 * wy) })
      const I: Imp[] = []
      for (let i = 0; i < 4; i++) {
        const a = st11.od + i * st11.dt
        const x = L * 0.6 - st11.v * (t - a)
        if (t < a || a > WYJ - 0.4) continue
        I.push({ s: Math.max(0, x), kol: '#FFFFFF', wstecz: true, ogon: 9, moc: x > 0 ? 1 : Math.max(0, 1 + x / 14) })
      }
      nowy.sygnal(I, 0.6)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  for (let i = 0; i < 4; i++) {
    const a = st11.od + i * st11.dt + 0.36
    if (st11.od + i * st11.dt > WYJ - 0.4) break
    B.N.push({ od: a, doo: a + 0.45, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[USB[0], USB[1] + 0.2, z0 - 0.4]} kol="#FFFFFF" r={110} /> })
    B.dz('lampka', a, 0.4)
  }
  B.napis('gniazdo może być uszkodzone', usz + 0.02, zgl - 0.14)
  B.podpis('gniazdo USB', USB, gni, zgl - 0.1, 420, 150)
  B.dz('uderzenie', s11 + 0.12, 0.8)
  B.dz('wtyczka', WYJ + 0.08, 0.7)
  const q = { zgl, ad: T(11, 'serwis'), li: T(11, 'link') }
  scenaKoncowa(B, { ...q, p: USB })

  return q
}

export const Gk420dNieWidziUsb = utworzFilm('GK420d', film, ['zsu-pusta', 'zsu-nowa-gk420d', 'zsu-wybrana-gk420d', 'opcje-gk420d', 'druk-gk420d', 'druk-termiczny', 'tools', 'strona-sterowniki'])
export const Gk420tNieWidziUsb = utworzFilm('GK420t', film, ['zsu-pusta', 'zsu-nowa-gk420t', 'zsu-wybrana-gk420t', 'opcje-gk420t', 'druk-gk420t', 'tools', 'strona-sterowniki'])
export const Gc420dNieWidziUsb = utworzFilm('GC420d', film, ['zsu-pusta', 'zsu-nowa-gc420d', 'zsu-wybrana-gc420d', 'opcje-gc420d', 'druk-gc420d', 'druk-termiczny', 'tools', 'strona-sterowniki'])
export const Gc420tNieWidziUsb = utworzFilm('GC420t', film, ['zsu-pusta', 'zsu-nowa-gc420t', 'zsu-wybrana-gc420t', 'opcje-gc420t', 'druk-gc420t', 'tools', 'strona-sterowniki'])
