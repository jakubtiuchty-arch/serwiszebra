import type { V3 } from '../hc100/silnik'
import { IN, IO, OUT, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SZER, type DrukarkaFilm } from './film'
import { MON_POZ, Przewod, strumien, swiatloSz, type Imp, type Kon } from './kable'
import { Blysk, DwieDiody, Kalendarz, KlodkaHaslo, Kursor, Obwod, Opcje } from './kableNakladki'
import { DRUKARKI, KREATOR, PORT, monitorOkien, otworz, warstwa, type Ekran } from './okna'
import { Grupy, ZIEL, ZOLTE, blyskG, haslo, kl, led, nazwaNaStart, oknoSlowa, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarka ZD230d / ZD230t bez sieci: podłączona kablem, ale komputery jej nie widzą.
// Motyw: dwie małe diody gniazda sieciowego z tyłu. Gasną przy luźnej wtyczce; gdy kabel jest dobry, zielona świeci,
// żółta miga i sygnał idzie dalej: kablem do routera, z routera do komputera. Na końcu komputer ma drukarkę pod jej adresem.

const NIEB = '#1E9BFF'
const CZW = '#FF3B2E'
const ZLN = '#2BC255'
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
/** żółta dioda: szybkie, nierówne miganie jak przy ruchu w sieci */
const ruch = (t: number, a: number) => {
  if (t < a) return 0
  const f = ((t - a) % 0.62) / 0.62
  return f < 0.3 || (f > 0.46 && f < 0.68) ? 1 : 0.06
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const LAN = H.ZL.lan
  const z0 = LAN[2]
  const DIODY: V3 = [LAN[0], 2.15, z0]
  /** droga kabla od drukarki do gniazda routera; w = o ile cm odsunięta jest wtyczka drukarki, gx = x gniazda */
  const sr = (w: number, gx: number): V3[] => [[4.8, 0.95, z0 - 5.8 - w], [8.6, 0.3, z0 - 9.4 - 0.7 * w], [13.4, 0.3, Math.min(z0 - 9.6 - 0.3 * w, -21)], [gx - 2.6, 0.45, -22.8]]
  const wR = (i: number, wys = 0) => ({ kon: gni(i, wys), sr: (w: number) => sr(w, gni(i).p[0]) })
  const PC_START: V3[] = [[43.4, 6, 14.2], [39.6, 1.2, 15], [35, 0.3, 11], [33.7, 0.3, 1], [33.4, 0.3, -9]]
  const PC_SR: V3[] = [[32.2, 0.3, -17.4], [29.2, 0.6, -21.6]]

  /** rzeczy, które stoją z tyłu przez cały film; zwraca długość kabla komputera */
  const tlo = (d: DrukarkaFilm, s: Ekran, rled = 0.25) => {
    d.barwiaca({})
    d.zasilanie(1, [[-3, 0.5, z0 - 7.6], [-10, 0.24, z0 - 9.6], [-34, 0.24, z0 - 13], [-90, 0.24, z0 - 26]])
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
  // ── prawdziwe okna: Windows (urządzenia i drukarki, port TCP/IP) na komputerze za routerem, kreator Zebra Setup Utilities na stanowisku
  /** drukarka na liście: wyszarzona, od chwili a z powrotem gotowa (albo odwrotnie) */
  const LISTA = { ok: warstwa('drukarki-ok', DRUKARKI), szara: warstwa('drukarki-szara', DRUKARKI) }
  const lista = (n: 'ok' | 'szara', t = 1, a = 0): Ekran => ({ warstwy: [LISTA[n === 'ok' ? 'szara' : 'ok'], { ...LISTA[n], moc: k(t, a, a + 0.16) }] })
  const M2 = monitorOkien(MP, Math.PI, MSK)
  const M6 = monitorOkien(MON_POZ)

  // ═════ 1. Diody gniazda sieciowego świecą, wtyczka się obluzowuje i gasną: BRAK SIECI; komputer nie widzi drukarki ═════
  const s2 = S(2)
  const ZAL = T(1, H.t ? 'te' : 'de') + 0.12
  const WR = T(1, 'kablem') - 0.16
  const nz = nazwaNaStart(B, ZAL)
  const GAS = nz.N + 0.62
  const LUZ = 1.25
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, nz.kad)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      nz.rys(d, c, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k1: Kl[] = [naGn(nz.N - 0.1, { az: 170, el: 11, d: 14.5 }), naGn(ZAL + 0.5, { az: 164, el: 13, d: 17 })]
  B.ujecie({
    od: nz.N,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k1, { ped: true })
      tlo(d, lista('ok'))
      led(d, 'g')
      const w = LUZ * k(t, GAS - 0.1, GAS + 0.2, OUT)
      const m = 1 - k(t, GAS, GAS + 0.05)
      d.lan(null, [m, m * ruch(t, -0.1)])
      const { stary } = kable(d)
      const r = wR(2)
      const L = stary.ustaw({ druk: w, kon: r.kon, sr: r.sr(w) })
      stary.sygnal(strumien(t, L, { od: -1.2, doo: GAS - 0.5, dt: 0.42, v: 60, kol: ZLN, zKomp: false, ogon: 8, moc: m }))
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 10, dm: 1.5, cel: [0, H.YG * 0.7, 0] }),
    kl(WR + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1 = haslo({ tx: 'BRAK SIECI', ref: lot(WR - 0.5, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: DIODY, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1(d, c, oknoSlowa(t, ZAL + 0.22, WR + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.22, ZAL + 0.48, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('szum', nz.N, 0.4)
  B.dz('wysun', GAS, 0.6)
  B.dz('przelacznik', GAS + 0.04, 0.6)
  B.dz('uderzenie', ZAL + 0.2, 1)

  // szeroki plan od tyłu: zapytanie z komputera idzie przez router i gaśnie przy luźnej wtyczce drukarki
  const ale = T(1, 'komputery')
  const WID = T(1, 'nie') - 0.05
  const V1 = 105
  const k1b: Kl[] = [szer(WR - 0.05, { az: 169, d: 101 }), szer(WID, { az: 175, d: 106 }), szer(s2 + 0.3, { az: 178, d: 101, cel: [27, 13.8, 0] })]
  B.ujecie({
    od: WR,
    krag: { p: H.WYL, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      const Lp = tlo(d, lista('szara', t, WID))
      led(d, 'g')
      const { stary, pc } = kable(d)
      const r = wR(2)
      const L = stary.ustaw({ druk: LUZ, kon: r.kon, sr: r.sr(LUZ) })
      const I: Imp[] = []
      const J: Imp[] = []
      for (let i = 0; i < 6; i++) {
        const x = V1 * (t - (WR + 0.1 + i * 0.62))
        if (x < 0) continue
        if (x < Lp + 10) J.push({ s: x, kol: NIEB, ogon: 11 })
        const y = L - (x - Lp)
        if (x > Lp && y > -16) I.push({ s: Math.max(0, y), kol: y < L * 0.3 ? CZW : NIEB, wstecz: true, ogon: 11, moc: y > 0 ? 1 : Math.max(0, 1 + y / 16) })
      }
      pc.sygnal(J, 2)
      stary.sygnal(I, 2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.podpis('router', [RP[0], 3.9, RP[2] - 3], T(1, 'kablem') + 0.24, ale + 0.2, 40, -330)
  B.podpis('drukarka', [0, H.YG * 0.86, z0 + 5], T(1, 'kablem') + 0.1, ale + 0.2, 60, -200)
  B.napis('komputer nie widzi drukarki', ale + 0.3, s2 - 0.05, { x: 1440 })
  B.dz('szum', WR, 0.45)
  for (let i = 0; i < 4; i++) B.dz('lampka', WR + 1.05 + i * 0.62, 0.35)
  B.dz('klik', WID, 0.6)

  // ═════ 2. Dwie małe diody przy gnieździe z tyłu: nie świecą, drukarka nie widzi kabla ═════
  const dwi = T(2, 'dwie')
  const dio = T(2, 'diody')
  const gnz = T(2, 'gnieździe')
  const nsw = T(2, 'nie')
  const nwi = T(2, 'nie', 2)
  const s3 = S(3)
  // ═════ 3. Wtyczki do kliknięcia z obu stron, potem inny kabel i inne gniazdo routera ═════
  const wci = T(3, 'wciśnij')
  const KL1 = T(3, 'kabel') + 0.22
  const KL2 = T(3, 'kliknie') + 0.1
  const INN = T(3, 'innego') - 0.08
  const NOW = T(3, 'kabla') + 0.3
  const IN2 = T(3, 'innego', 2)
  const KL3 = T(3, 'routerze') + 0.04
  const s4 = S(4)
  const SRW: V3 = [13, 2.4, -14.5]
  const k2: Kl[] = [
    naGn(s2 - 0.05, { az: 156, el: 17, d: 30, dy: 1 }),
    naGn(dwi, { az: 168, el: 11, d: 17, dy: 0.5 }),
    naGn(gnz + 0.3, { az: 171, el: 10, d: 14.5, dy: 0.5 }),
    naGn(nsw + 0.4, { az: 165, el: 12, d: 16, dy: 0.4 }),
    naGn(nwi + 0.4, { az: 158, el: 16, d: 23, dx: 1, dz: -1.4 }),
    naGn(KL1, { az: 160, el: 15, d: 20, dx: 0.6, dz: -0.8 }),
    tyl(lerp(KL1, KL2, 0.5), 168, 25, 40, SRW),
    naRo(KL2, { az: 170, d: 27, cel: [21.4, 1.9, -15.4] }),
    naRo(KL2 + 0.35, { az: 171, d: 27.5, cel: [21.2, 1.9, -15.4] }),
    tyl(INN + 0.25, 174, 29, 62, [12.8, 2.6, -14]),
    tyl(NOW, 175, 28, 57, [13.4, 2.4, -14.2]),
    naRo(KL3 - 0.1, { az: 177, el: 22, d: 27, cel: [20.4, 1.9, -15.6] }),
    naRo(s4 + 0.3, { az: 179, el: 20, d: 24.5, cel: [20, 2, -15.4] }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: DIODY, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k2)
      tlo(d, lista('szara'))
      led(d, 'g')
      const { stary, nowy } = kable(d)
      const got = k(t, INN, INN + 0.56, IN)
      if (got < 1) {
        const wyj = 4.4 * k(t, INN - 0.24, INN + 0.04, OUT)
        const kiw = 0.6 * impuls(t, wci + 0.02, 0.3)
        const w = (t < KL1 ? LUZ - kiw - (LUZ - kiw) * k(t, KL1 - 0.16, KL1, IN) : 0) + wyj
        const wys = 1.5 * (1 - k(t, KL2 - 0.16, KL2, IN)) * k(t, s2, s2 + 0.1) + wyj
        const r = wR(2, wys)
        const L = stary.ustaw({ druk: w, kon: r.kon, sr: r.sr(w), up: [0, 56 * got, 0] })
        // sygnał z routera czerwienieje i gaśnie przy luźnej wtyczce
        const I: Imp[] = []
        for (let i = 0; i < 3; i++) {
          const y = L * 0.5 - 62 * (t - (nsw + 0.5 + i * 0.62))
          if (y > L * 0.5) continue
          I.push({ s: Math.max(0, y), kol: y < 5 ? CZW : NIEB, wstecz: true, ogon: 8, moc: y > 0 ? 1 : Math.max(0, 1 + y / 14) })
        }
        stary.sygnal(I, 0.6)
      }
      const we = k(t, INN + 0.3, NOW - 0.16, OUT)
      if (t > INN + 0.3) {
        const w = 4.6 * (1 - k(t, NOW - 0.16, NOW, IN))
        // przepięcie do sąsiedniego gniazda: wyjazd, krok w bok, wjazd
        const x = k(t, IN2 + 0.26, KL3 - 0.24, IO)
        const wys = w + 3.4 * k(t, IN2 + 0.02, IN2 + 0.3, OUT) * (1 - k(t, KL3 - 0.18, KL3, IN))
        const kon: Kon = { ...gni(2, wys), p: lerp3(gni(2).p, gni(3).p, x) }
        nowy.ustaw({ druk: w, kon, sr: sr(w, kon.p[0]), up: [0, 48 * (1 - we), 0] })
      }
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  const [DZI, DZO]: V3[] = [[3.98, 2.15, z0], [4.82, 2.15, z0]]
  for (const [p, a] of [[DZO, dwi - 0.02], [DZI, dwi + 0.2]] as [V3, number][]) B.N.push({ od: a, doo: a + 0.6, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={p} kol="#FFFFFF" r={120} dl={0.55} /> })
  B.podpis('dwie diody', DZO, dio - 0.05, nsw - 0.1, -330, -190)
  B.napis('gniazdo sieciowe z tyłu', gnz - 0.05, nsw - 0.12)
  B.napis('diody nie świecą', nsw, T(2, 'drukarka') - 0.02)
  B.napis('drukarka nie widzi kabla', T(2, 'drukarka') + 0.1, s3 + 0.06)
  for (let i = 0; i < 3; i++) {
    const a = nsw + 0.5 + i * 0.62 + 0.36
    B.N.push({ od: a, doo: a + 0.45, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[LAN[0], LAN[1], z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.35)
  }
  B.dz('szum', s2, 0.4)
  B.dz('dotyk', dwi, 0.6)
  B.dz('dotyk', dwi + 0.2, 0.6)
  B.napis('wciśnij kabel z obu stron', wci + 0.05, KL2 - 0.3)
  B.napis('aż kliknie', KL2 - 0.12, INN - 0.24)
  B.napis('inny kabel', INN + 0.06, IN2 - 0.1)
  B.napis('inne gniazdo w routerze', IN2 + 0.06, s4 - 0.02)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.9)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.45)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.9)
  B.dz('wysun', INN, 0.6)
  B.dz('szum', INN + 0.25, 0.4)
  B.dz('wtyczka', NOW, 0.9)
  B.dz('klik', NOW + 0.02, 0.7)
  B.dz('wysun', IN2 + 0.1, 0.5)
  B.dz('wtyczka', KL3, 1)
  B.dz('klik', KL3 + 0.02, 0.8)

  // ═════ 4. Zielona świeci, żółta miga: kabel działa, sygnał idzie do routera i do komputera ═════
  const ZIE = T(4, 'świeci') - 0.06
  const ZOL = T(4, 'miga') - 0.1
  const kab = T(4, 'kabel')
  const s5 = S(5)
  const k4: Kl[] = [
    naGn(s4 - 0.05, { az: 170, el: 12, d: 18, dy: 0.5 }),
    naGn(ZIE + 0.1, { az: 170, el: 10, d: 14, dy: 0.5 }),
    naGn(kab - 0.25, { az: 166, el: 11, d: 13, dy: 0.5 }),
    szer(kab + 0.62, { az: 174, el: 20, d: 104, cel: [26.5, 13.4, 0] }),
    szer(s5 + 0.3, { az: 177, el: 19, d: 100, cel: [26.5, 13.6, 0] }),
  ]
  const dD = (t: number): [number, number] => [k(t, ZIE, ZIE + 0.05), ruch(t, ZOL)]
  const V4 = 78
  /** zielone krople od drukarki przez router do komputera */
  const plyn = (d: DrukarkaFilm, t: number, od: number, L: number, Lp: number, kol: string, sk: number) => {
    const { nowy, pc } = kable(d)
    nowy.sygnal(strumien(t, L, { od, dt: 0.4, v: V4, kol, zKomp: false, ogon: 9 }), sk)
    pc.sygnal(strumien(t, Lp, { od: od + L / V4, dt: 0.4, v: V4, kol, zKomp: true, ogon: 9 }), sk)
  }
  B.ujecie({
    od: s4,
    krag: { p: gni(3).p, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4)
      const Lp = tlo(d, lista('szara'), t > ZIE ? 0.5 : 0.25)
      led(d, 'g')
      d.lan(null, dD(t))
      const r = wR(3)
      const L = kable(d).nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      if (t > ZOL) plyn(d, t, ZOL + 0.1, L, Lp, ZLN, lerp(1, 2, k(t, kab - 0.1, kab + 0.5)))
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('zielona świeci', T(4, 'zielona') - 0.02, T(4, 'żółta') - 0.16)
  B.napis('żółta miga', T(4, 'żółta') - 0.02, kab - 0.12)
  B.napis('kabel działa', kab + 0.3, s5 - 0.05, { x: 1440 })
  B.N.push({ od: ZIE, doo: ZIE + 0.5, el: (t, c) => <Blysk t={t} a={ZIE} kadr={c} p={DZI} kol={ZLN} r={150} dl={0.5} /> })
  B.N.push({ od: kab + 0.45, doo: s5, el: (t, c) => { const [zie, zol] = dD(t); return <DwieDiody t={t} od={kab + 0.45} doo={s5} kadr={c} p={DIODY} dx={-70} dy={-330} zie={zie} zol={zol} /> } })
  B.dz('szum', s4, 0.4)
  B.dz('lampka', ZIE, 1)
  for (let i = 0; i < 5; i++) if (ZOL + i * 0.36 < s5 - 0.2) B.dz('lampka', ZOL + i * 0.36, i < 3 ? 0.5 : 0.3)

  // ═════ 5. Adres: przycisk ze strzałką do pierwszego mignięcia, wydruk z adresem ═════
  const trz = T(5, 'przytrzymaj')
  const PUS = T(5, 'mignięciu') + 0.12
  const MIG = PUS - 0.34
  const G = [[MIG]]
  const wyj = T(5, 'wyjdzie')
  const adr = T(5, 'adresem')
  const s6 = S(6)
  const DR = wyj - 0.12
  /** etykieta wysunięta o tyle, że cały raport jest na zewnątrz */
  const DRK = 5.4
  const WY0 = 0.5
  const k5: Kl[] = [kl(s5 - 0.05, K.panel, { dm: 1.0 }), kl(PUS - 0.5, K.panel, { az: -5, dm: 0.84 }), kl(DR + 0.2, K.panel, { az: -4, dm: 0.82 })]
  B.ujecie({
    od: s5,
    krag: { p: DIODY, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.barwiaca({})
      d.etykiety({ wystaje: WY0, druk: 'puste' })
      d.wcisnij('feed', trzymaj(t, trz, PUS))
      led(d, 'g', t < trz ? 1 : t < PUS + 0.1 ? blyskG(t, G) : 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('raport z adresem drukarki', T(5, 'adres') - 0.05, trz - 0.12)
  B.napis('przytrzymaj przycisk ze strzałką', trz - 0.02, T(5, 'puść') - 0.12)
  B.napis('puść po pierwszym mignięciu', T(5, 'puść'), DR - 0.02)
  B.R.push({ i: 'feed', od: trz, doo: PUS })
  B.N.push({ od: trz + 0.3, doo: DR + 0.02, el: (t) => <Grupy t={t} od={trz + 0.3} doo={DR + 0.02} G={G} cel={0} kon={PUS} /> })
  B.dz('klik', trz, 0.8)
  B.dz('lampka', MIG, 1)
  B.dz('klik', PUS, 0.7)
  /** kadr na wydruk: środek raportu na wysuniętej etykiecie */
  const RAP: V3 = [0, H.WYL[1] - 0.9, H.WYL[2] + 2.6]
  const naRap = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: -16, el: 38, d: 30, cel: RAP, fov: 26, ...o })
  const k5b: Kl[] = [
    naRap(DR - 0.1, { az: -24, el: 32, d: 40 }),
    naRap(adr - 0.05, { az: -10, el: 42, d: 26 }),
    naRap(s6 + 0.3, { az: -5, el: 44, d: 20.5, cel: [RAP[0] - 0.6, RAP[1] + 0.1, RAP[2]] }),
  ]
  const raport = (d: DrukarkaFilm, t: number, r: 'rapsiec' | 'rapzera') => {
    d.barwiaca({})
    const p = bieg(t, DR + 0.12, 1e9, 7.2)
    const x = Math.min(DRK, p)
    d.etykiety({ posuw: x, wystaje: WY0 + x, druk: r })
  }
  B.ujecie({
    od: DR,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5b)
      led(d, 'g')
      raport(d, t, 'rapsiec')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.dz('druk', DR + 0.12, 0.45, { dl: DRK / 7.2 })
  /** rogi prostokąta na raporcie: cm od lewej i cm od góry etykiety */
  const rog = (x0: number, x1: number, y0: number, y1: number): V3[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => pktTasmy(H, y + 0.08, x - SZER / 2, 0.02))
  B.N.push({ od: adr - 0.04, doo: s6 + 0.02, el: (t, c) => <Obwod t={t} od={adr - 0.04} doo={s6 + 3} kadr={c} P={rog(0.5, 4.75, 2.46, 2.93)} ods={7} kol="#15994A" /> })
  B.napis('adres drukarki', adr - 0.02, s6 + 0.06)
  B.dz('dotyk', adr, 0.7)

  // ═════ 6. Same zera: drukarka nie dostała adresu; DHCP w programie Zebry ═════
  const zer = T(6, 'zera')
  const nie6 = T(6, 'nie')
  const PRG = T(6, 'programie') - 0.24
  const DH = T(6, 'de')
  const s7 = S(7)
  const k6: Kl[] = [
    naRap(s6 - 0.05, { az: -5, el: 44, d: 22, cel: [RAP[0] - 0.4, RAP[1] + 0.1, RAP[2]] }),
    naRap(zer + 0.4, { az: 2, el: 45, d: 19.5, cel: [RAP[0] - 0.8, RAP[1] + 0.1, RAP[2]] }),
    naRap(PRG + 0.4, { az: 7, el: 43, d: 23, cel: [RAP[0] - 0.2, RAP[1], RAP[2]] }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: [-2.6, RAP[1], RAP[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      led(d, 'g')
      raport(d, t, 'rapzera')
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.N.push({ od: zer - 0.06, doo: PRG + 0.02, el: (t, c) => <Obwod t={t} od={zer - 0.06} doo={PRG + 3} kadr={c} P={rog(0.52, 5.64, 2.42, 4.2)} ods={5} kol="#D3211C" /> })
  B.napis('same zera', T(6, 'same') - 0.05, T(6, 'drukarka') - 0.04)
  B.napis('drukarka nie dostała adresu', T(6, 'drukarka') + 0.08, PRG - 0.02)
  B.dz('uderzenie', s6 + 0.18, 0.8)
  B.dz('dotyk', nie6, 0.4)
  const KDH = DH + 0.04
  const RAD = M6.srodek(KREATOR, KREATOR.dhcp)
  const k6b: Kl[] = [M6.kam(PRG - 0.05, 920, 72, { az: -8 }), M6.kam(T(6, 'ustaw'), 860, 48, { az: -4 }), M6.kam(DH - 0.12, 780, 40, { az: -3 }), M6.kam(KDH + 0.3, 790, 41, { az: -2 }), M6.kam(s7 + 0.3, 860, 50, { az: 1 })]
  B.ujecie({
    od: PRG,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k6b)
      led(d, 'g')
      d.barwiaca({})
      d.dod.pokazMonitor(MON_POZ, 0, { warstwy: [warstwa(t < KDH ? 'kreator-ip' : 'kreator-dhcp', KREATOR)] })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: T(6, 'ustaw') - 0.06, doo: s7 - 0.04, el: (t, c) => <Obwod t={t} od={T(6, 'ustaw') - 0.06} doo={s7 - 0.04} kadr={c} P={M6.rogi(KREATOR, KREATOR.dhcp)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: PRG + 0.3, doo: s7 + 0.02, el: (t, c) => <Kursor t={t} od={PRG + 0.3} doo={s7 + 0.02} kadr={c} p={lerp3([RAD[0] + 14, RAD[1] - 11, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, PRG + 0.4, KDH - 0.14, IO))} klik={[KDH]} /> })
  B.napis('Zebra Setup Utilities', PRG + 0.12, T(6, 'ustaw') - 0.1, { y: 44 })
  B.napis('ustaw DHCP', T(6, 'ustaw') + 0.02, s7 - 0.02, { y: 44 })
  B.dz('szum', PRG, 0.35)
  B.dz('klik', KDH, 0.9)

  // ═════ 7. Opcje wyłączone w drukarkach kupionych po 1 sierpnia 2025: najpierw hasło ═════
  const PLA = T(7, 'drukarki') - 0.22
  const SIE = T(7, 'pierwszym') + 0.06
  const MAJ = T(7, 'mają')
  const WYL = T(7, 'wyłączoną')
  const NAJ = T(7, 'najpierw')
  const HAS = T(7, 'ustaw') + 0.02
  const OTW = T(7, 'hasło') + 0.28
  const s8 = S(8)
  const MOC = s8 + 0.5
  const PROB = [T(7, 'możesz') + 0.06, T(7, 'zmienić') + 0.12]
  const k7: Kl[] = [M6.kam(s7 - 0.05, 860, 54, { az: 5 }), M6.kam(PROB[0], 780, 42, { az: 3 }), M6.kam(PLA + 0.4, 780, 38, { az: 1 })]
  B.ujecie({
    od: s7,
    krag: { p: RAD, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      led(d, 'g')
      d.barwiaca({})
      d.dod.pokazMonitor(MON_POZ, 0, { warstwy: [warstwa('kreator-ip', KREATOR)] })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: s7 + 0.16, doo: PLA + 0.04, el: (t, c) => <Kursor t={t} od={s7 + 0.16} doo={PLA + 0.04} kadr={c} p={lerp3([RAD[0] + 8, RAD[1] - 7, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, s7 + 0.1, PROB[0] - 0.02, IO))} klik={PROB} /> })
  B.N.push({ od: PROB[0] + 0.1, doo: PLA + 0.04, el: (t, c) => <Obwod t={t} od={PROB[0] + 0.1} doo={PLA + 0.04} kadr={c} P={M6.rogi(KREATOR, KREATOR.dhcp)} kol={CZERW} ods={7} /> })
  B.napis('ustawień nie można zmienić', T(7, 'nie') - 0.05, PLA - 0.02, { y: 44 })
  for (const a of PROB) B.dz('klik', a, 0.7)
  // drukarka po lewej, karty po prawej; bok = o ile cm kadr jest przesunięty w prawo
  const obok = (t: number, az: number, el: number, dm: number, bok: number): Kl => kl(t, K.przod, { az, el, dm, cel: [bok * H.F * Math.cos((az * Math.PI) / 180), H.YG * 0.5, -bok * H.F * Math.sin((az * Math.PI) / 180)] })
  const k7b: Kl[] = [obok(PLA - 0.05, -22, 13, 1.34, 12.4), obok(NAJ - 0.14, -17, 11, 1.4, 13), obok(NAJ + 0.36, -15, 11, 1.52, 18.4), obok(s8 + 0.3, -13, 10, 1.54, 18.8)]
  B.ujecie({
    od: PLA,
    krag: { p: RAD, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const CX = 1330
  B.N.push({ od: PLA + 0.2, doo: MAJ + 0.3, el: (t) => <Kalendarz t={t} od={PLA + 0.2} dz={SIE} doo={MAJ + 0.24} x={CX} y={580} mies="sierpień" rok="2025" rk={SIE + 0.86} dzien="1" /> })
  B.N.push({ od: MAJ + 0.06, doo: s8 + 0.2, el: (t) => <Opcje t={t} od={MAJ + 0.06} doo={s8 + 0.18} x={lerp(CX, 1075, k(t, NAJ - 0.12, NAJ + 0.3, IO))} y={600} tyt="Opcje sieciowe" wyl={[WYL - 0.05, null, WYL + 0.12]} wl={OTW + 0.14} /> })
  B.N.push({ od: NAJ, doo: s8 + 0.2, el: (t) => <KlodkaHaslo t={t} od={NAJ} ha={HAS} otw={OTW} doo={s8 + 0.18} x={1655} y={600} /> })
  B.napis('kupione po 1 sierpnia 2025', T(7, 'kupione') - 0.05, MAJ - 0.08)
  B.napis('część opcji wyłączona', MAJ + 0.22, NAJ - 0.1)
  B.napis('najpierw ustaw hasło', NAJ + 0.02, s8 + 0.06)
  B.dz('uderzenie', PLA + 0.34, 0.7)
  B.dz('dotyk', SIE + 0.06, 0.8)
  B.dz('dotyk', SIE + 0.92, 0.7)
  B.dz('szum', MAJ + 0.1, 0.5)
  B.dz('przelacznik', WYL - 0.02, 0.8)
  B.dz('przelacznik', WYL + 0.16, 0.8)
  B.dz('uderzenie', NAJ + 0.12, 0.7)
  for (let i = 0; i < 6; i++) B.dz('dotyk', lerp(HAS, OTW - 0.18, i / 5), 0.6)
  B.dz('kaseta', OTW + 0.02, 0.8)

  // ═════ 8. Zielone zalanie: sygnał idzie do komputera, drukarka dodana pod adresem; GOTOWE ═════
  const dod = T(8, 'dodaj')
  const DOD = T(8, 'komputerze') - 0.02
  const GOT = T(8, 'gotowe')
  const s9 = S(9)
  const WPIS8 = T(8, 'nim') // adres wpisuje się znak po znaku, potem nazwa portu
  const IPA = M2.srodek(PORT, PORT.adres)
  const OK8 = M2.srodek(PORT, PORT.ok)
  /** lista drukarek, nad nią okno portu z adresem; po kliknięciu OK okno się zamyka, a drukarka na liście jest gotowa */
  const okna8 = (t: number): Ekran => {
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
      const [n, m] = [zn(WPIS8), zn(WPIS8 + 0.1)]
      if (n > 0 && t >= WPIS8) W.push(warstwa('port-adres', PORT, { wyt: [940, 638, KZ[n], 728] }))
      if (m > 0 && t >= WPIS8 + 0.1) W.push(warstwa('port-adres', PORT, { wyt: [688, 330, KZ[m] - 254, 418] }))
    }
    return { warstwy: W }
  }
  /** kamera przed monitorem za routerem: u, v = punkt ekranu pośrodku, d = odległość */
  const na2 = (t: number, u: number, d: number, az: number, el: number): Kl => { const q = M2.p(u, 540); return tyl(t, az, el, d, [q[0], MSK * 38.9 - 0.1667 * d, q[2]]) }
  const k8: Kl[] = [
    szer(MOC - 0.4, { az: 171, el: 20, d: 104, cel: [26.5, 13, 0] }),
    szer(dod - 0.1, { az: 175, el: 18, d: 100, cel: [27, 13.6, 0] }),
    na2(WPIS8 - 0.02, 960, 45, 179, 3),
    na2(DOD - 0.1, 960, 43.5, 180, 3),
    na2(DOD + 0.42, 900, 50, 181, 3),
    na2(GOT + 0.3, 900, 49, 181, 3),
  ]
  B.ujecie({
    od: MOC - 0.36,
    krag: { p: H.LED, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k8)
      const Lp = tlo(d, okna8(t), 0.5)
      led(d, 'g')
      d.lan(null, [1, ruch(t, MOC - 0.6)])
      const r = wR(3)
      const L = kable(d).nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      plyn(d, t, MOC - 1.2, L, Lp, '#FFFFFF', 2)
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.N.push({ od: MOC + 0.06, doo: dod - 0.02, el: (t, c) => <DwieDiody t={t} od={MOC + 0.06} doo={dod - 0.02} kadr={c} p={DIODY} dx={-70} dy={-330} zie={1} zol={ruch(t, MOC - 0.6)} /> })
  B.napis('dodaj drukarkę pod tym adresem', dod - 0.04, GOT - 0.3, { y: 44 })
  B.N.push({ od: WPIS8 - 0.06, doo: DOD + 0.02, el: (t, c) => <Obwod t={t} od={WPIS8 - 0.06} doo={DOD + 0.02} kadr={c} P={M2.rogi(PORT, PORT.adres)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: dod + 0.3, doo: GOT - 0.24, el: (t, c) => <Kursor t={t} od={dod + 0.3} doo={GOT - 0.24} kadr={c} p={lerp3([IPA[0] - 5, IPA[1] - 1.4, IPA[2]], [OK8[0] - 0.5, OK8[1] - 0.1, OK8[2]], k(t, WPIS8 + 0.36, DOD - 0.1, IO))} klik={[DOD]} /> })
  for (let i = 0; i < 4; i++) B.dz('dotyk', WPIS8 + i * 0.1, 0.35)
  B.dz('uderzenie', MOC, 1)
  B.dz('lampka', MOC + 0.06, 0.6)
  B.dz('klik', DOD, 0.9)
  const k8b: Kl[] = [kl(GOT - 0.32, K.przod, { az: -13, el: 9, dm: 1.5, cel: [0, H.YG * 0.7, 0] }), kl(s9 + 0.4, K.przod, { az: -6, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] })]
  const sl8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.4, k8b, { dryf: 0 }), szer: 0.74 })
  const DR8 = GOT - 0.1
  B.ujecie({
    od: GOT - 0.3,
    krag: { p: M2.p(234, 596), dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k8b)
      led(d, 'g')
      const p = bieg(t, DR8, s9 + 0.05, 9)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
      sl8(d, c, oknoSlowa(t, GOT - 0.02, s9 + 0.24), '#FFFFFF', { dy: -0.9 * (1 - k(t, GOT - 0.02, GOT + 0.2, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('uderzenie', GOT + 0.06, 0.8)
  B.dz('druk', DR8, 0.45, { dl: s9 + 0.05 - DR8 })

  // ═════ 9. Sieć dalej nie działa: diody gaszone, plansza serwisu ═════
  const zgl = T(9, 'zgłoś')
  const S9 = s9 + 0.14
  const k9: Kl[] = [naGn(S9 - 0.05, { az: 158, el: 16, d: 27, dy: 1 }), naGn(T(9, 'działa'), { az: 167, el: 12, d: 17.5, dy: 0.5 }), naGn(zgl + 0.3, { az: 170, el: 11, d: 14.5, dy: 0.4 })]
  const G9 = s9 + 0.62
  B.ujecie({
    od: S9,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      led(d, 'g')
      d.barwiaca({})
      d.zasilanie(1, [[-3, 0.5, z0 - 7.6], [-10, 0.24, z0 - 9.6], [-34, 0.24, z0 - 13], [-90, 0.24, z0 - 26]])
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      const m = 1 - k(t, G9, G9 + 0.05)
      d.lan(null, [m, m * ruch(t, S9 - 0.3)])
      const r = wR(3)
      const { nowy } = kable(d)
      const L = nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      const I: Imp[] = []
      for (let i = 0; i < 4; i++) {
        const y = L * 0.5 - 66 * (t - (S9 + 0.05 + i * 0.5))
        if (y > L * 0.5) continue
        I.push({ s: Math.max(0, y), kol: '#FFFFFF', wstecz: true, ogon: 8, moc: y > 0 ? 1 : Math.max(0, 1 + y / 14) })
      }
      nowy.sygnal(I, 0.45)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('sieć dalej nie działa', T(9, 'sieć') - 0.02, zgl - 0.14)
  B.dz('uderzenie', S9 + 0.16, 0.8)
  B.dz('przelacznik', G9, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: DIODY })
  return q
}

export const Zd230dBrakSieci = utworzFilm('ZD230d', film, ['drukarki-ok', 'drukarki-szara', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres'])
export const Zd230tBrakSieci = utworzFilm('ZD230t', film, ['drukarki-ok', 'drukarki-szara', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres'])
