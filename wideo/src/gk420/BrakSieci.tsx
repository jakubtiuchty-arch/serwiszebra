import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SZER, type DrukarkaFilm } from './film'
import { MON_POZ, Przewod, strumien, swiatloSz, type Imp, type Kon } from './kable'
import { Blysk, Kursor, Obwod } from './kableNakladki'
import { DRUKARKI, KREATOR, PORT, monitorOkien, otworz, warstwa, type Ekran } from './okna'
import { Grupy, ZIEL, ZOLTE, blyskG, haslo, kl, led, nazwaNaStart, oknoSlowa, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// Drukarki nie widać w sieci (GK420d, GK420t z gniazdem sieciowym; seria GC tego gniazda nie ma).
// Motyw: dwie małe diody gniazda sieciowego z tyłu. Gasną przy luźnej wtyczce; gdy kabel jest dobry, jedna świeci, druga miga
// i sygnał idzie dalej: kablem do routera, z routera do komputera. Na końcu komputer ma drukarkę pod jej adresem.
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna (Windows: urządzenia i drukarki, port TCP/IP; kreator sieci z Zebra Setup Utilities).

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

/** dwie diody gniazda sieciowego tuż przed ich szkiełkami: zgaszone są ciemne, zapalone świecą z poświatą */
class DiodyLan {
  private cz: { m: THREE.MeshBasicMaterial; p: THREE.MeshBasicMaterial; g: THREE.Group; kol: THREE.Color }[] = []
  constructor(d: DrukarkaFilm, p: [V3, V3]) {
    const pl = document.createElement('canvas')
    pl.width = pl.height = 128
    const c = pl.getContext('2d')!
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    ;[[0, 0.95], [0.18, 0.62], [0.45, 0.2], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`))
    c.fillStyle = gr
    c.fillRect(0, 0, 128, 128)
    const map = new THREE.CanvasTexture(pl)
    this.cz = p.map((q, i) => {
      const g = new THREE.Group()
      g.position.set(q[0], q[1], q[2] - 0.1)
      g.rotation.y = Math.PI
      const m = new THREE.MeshBasicMaterial({ toneMapped: false })
      const sz = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.18, 0.3), m)
      sz.position.z = -0.15
      g.add(sz)
      const kol = new THREE.Color(i ? '#FFB01F' : '#2CE05A')
      const po = new THREE.MeshBasicMaterial({ map, color: kol, transparent: true, depthWrite: false, toneMapped: false })
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), po)
      s.position.z = 0.02
      s.renderOrder = 6
      g.add(s)
      d.g.add(g)
      return { m, p: po, g, kol }
    })
    d.poZeruj.push(() => this.cz.forEach((x) => (x.g.visible = false)))
  }
  swiec(moc: [number, number]) {
    this.cz.forEach((x, i) => {
      x.g.visible = true
      x.m.color.set(i ? '#6B5836' : '#45563F').lerp(x.kol, moc[i])
      x.p.opacity = moc[i]
      x.g.children[1].visible = moc[i] > 0.02
    })
  }
}
const DIODY_L = new WeakMap<DrukarkaFilm, DiodyLan>()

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

/** prawdziwe okna z nazwą modelu z filmu */
const OKNA_M = {
  GK420d: { ok: 'drukarki-ok-gk420d', szara: 'drukarki-szara-gk420d' },
  GK420t: { ok: 'drukarki-ok-gk420t', szara: 'drukarki-szara-gk420t' },
} as const

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const LAN = H.ZL.lan
  const OK = OKNA_M[H.odm === 'gkt' ? 'GK420t' : 'GK420d']
  const z0 = LAN[2]
  const DIODY: V3 = [LAN[0], LAN[1] + 0.48, z0]
  /** zielona (patrząc z tyłu lewa) i żółta dioda gniazda */
  const [DZI, DZO]: V3[] = [[LAN[0] + 0.42, DIODY[1], z0], [LAN[0] - 0.42, DIODY[1], z0]]
  const diody = (d: DrukarkaFilm, moc: [number, number]) => {
    let m = DIODY_L.get(d)
    if (!m) DIODY_L.set(d, (m = new DiodyLan(d, [DZI, DZO])))
    m.swiec(moc)
  }
  /** kabel zasilania odchodzi w lewo, z dala od kabla sieciowego */
  const ZX = H.ZL.zas[0]
  const ZAS: V3[] = [[ZX - 1, 0.5, z0 - 7.6], [ZX - 7.5, 0.24, z0 - 9.8], [-34, 0.24, z0 - 13], [-90, 0.24, z0 - 26]]
  /** droga kabla od drukarki do gniazda routera; w = o ile cm odsunięta jest wtyczka drukarki, gx = x gniazda */
  const sr = (w: number, gx: number): V3[] => [[LAN[0] + 0.4, 0.95, z0 - 5.8 - w], [LAN[0] + 4.2, 0.3, z0 - 9.4 - 0.7 * w], [13.4, 0.3, Math.min(z0 - 9.6 - 0.3 * w, -21)], [gx - 2.6, 0.45, -22.8]]
  const wR = (i: number, wys = 0) => ({ kon: gni(i, wys), sr: (w: number) => sr(w, gni(i).p[0]) })
  const PC_START: V3[] = [[43.4, 6, 14.2], [39.6, 1.2, 15], [35, 0.3, 11], [33.7, 0.3, 1], [33.4, 0.3, -9]]
  const PC_SR: V3[] = [[32.2, 0.3, -17.4], [29.2, 0.6, -21.6]]

  /** rzeczy, które stoją z tyłu przez cały film; zwraca długość kabla komputera */
  const tlo = (d: DrukarkaFilm, s: Ekran, rled = 0.25) => {
    d.barwiaca({})
    diody(d, [0, 0])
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
  // ── prawdziwe okna: Windows (urządzenia i drukarki, port TCP/IP) na komputerze za routerem, kreator Zebra Setup Utilities na stanowisku
  /** drukarka na liście: wyszarzona, od chwili a z powrotem gotowa (albo odwrotnie) */
  const LISTA = { ok: warstwa(OK.ok, DRUKARKI), szara: warstwa(OK.szara, DRUKARKI) }
  const lista = (n: 'ok' | 'szara', t = 1, a = 0): Ekran => ({ warstwy: [LISTA[n === 'ok' ? 'szara' : 'ok'], { ...LISTA[n], moc: k(t, a, a + 0.16) }] })
  const M2 = monitorOkien(MP, Math.PI, MSK)
  const M6 = monitorOkien(MON_POZ)

  // ═════ 1. Diody gniazda sieciowego świecą, wtyczka się obluzowuje i gasną; pytanie z komputera ginie przy drukarce: BRAK SIECI ═════
  const s2 = S(2)
  const nz = nazwaNaStart(B, null, { N: 1.2 })
  const ZAL = T(1, 'nie') - 0.08
  const GAS = nz.N + 0.5
  /** szeroki plan z komputerem mieści się tylko wtedy, gdy nazwa modelu jest czytana dość długo */
  const WR = Math.min(GAS + 0.42, ZAL - 1.2)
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
  const k1: Kl[] = [naGn(nz.N - 0.1, { az: 171, el: 19, d: 13 }), naGn(WR + 0.4, { az: 166, el: 21, d: 15.5 })]
  B.ujecie({
    od: nz.N,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k1, { ped: true })
      tlo(d, lista('ok'))
      led(d, 'g')
      const w = LUZ * k(t, GAS - 0.1, GAS + 0.2, OUT)
      const m = 1 - k(t, GAS, GAS + 0.05)
      diody(d, [m, m * ruch(t, -0.1)])
      const { stary } = kable(d)
      const r = wR(2)
      const L = stary.ustaw({ druk: w, kon: r.kon, sr: r.sr(w) })
      stary.sygnal(strumien(t, L, { od: -1.2, doo: GAS - 0.5, dt: 0.42, v: 60, kol: ZLN, zKomp: false, ogon: 8, moc: m }))
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.dz('szum', nz.N, 0.4)
  B.dz('wysun', GAS, 0.6)
  B.dz('przelacznik', GAS + 0.04, 0.6)
  // szeroki plan od tyłu: zapytanie z komputera idzie przez router i gaśnie przy luźnej wtyczce drukarki
  const V1 = 118
  const WID = lerp(WR, ZAL, 0.55)
  const k1b: Kl[] = [szer(WR - 0.05, { az: 168, d: 101 }), szer(ZAL + 0.4, { az: 176, d: 106 })]
  B.ujecie({
    od: WR,
    krag: { p: DIODY, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      const Lp = tlo(d, lista('szara', t, WID))
      led(d, 'g')
      const { stary, pc } = kable(d)
      const r = wR(2)
      const L = stary.ustaw({ druk: LUZ, kon: r.kon, sr: r.sr(LUZ) })
      const I: Imp[] = []
      const J: Imp[] = []
      for (let i = 0; i < 4; i++) {
        const x = V1 * (t - (WR - 0.1 + i * 0.5))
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
  B.dz('szum', WR, 0.45)
  B.dz('klik', WID, 0.6)
  B.dz('lampka', WR + 0.9, 0.35)
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 10, dm: 1.5, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1 = haslo({ tx: 'BRAK SIECI', ref: lot(s2 - 0.4, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: DIODY, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1(d, c, oknoSlowa(t, ZAL + 0.3, s2 + 0.04), BIEL, { dy: -0.9 * (1 - k(t, ZAL + 0.3, ZAL + 0.54, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', ZAL + 0.2, 1)

  // ═════ 2. Gniazdo sieciowe to opcja; dwie małe diody przy nim ═════
  const gnz = T(2, 'gniazdo') + 0.1
  const opc = T(2, 'opcja')
  const mas = T(2, 'masz')
  const dwi = T(2, 'dwie')
  const dio = T(2, 'diody')
  const s3 = S(3)
  // ═════ 3. Nie świecą: drukarka nie czuje kabla; wtyczki do kliknięcia z obu stron ═════
  const nsw = T(3, 'nie')
  const nwi = T(3, 'drukarka')
  const wci = T(3, 'wciśnij')
  const obu = T(3, 'obu')
  const KL2 = T(3, 'kliknie') + 0.1
  const KL1 = Math.min(obu + 0.1, KL2 - 0.9)
  const s4 = S(4)
  // ═════ 4. Inny kabel, potem inne gniazdo w routerze ═════
  const INN = T(4, 'innego') - 0.06
  const NOW = T(4, 'kabla') + 0.3
  const IN2 = T(4, 'innego', 2)
  const KL3 = T(4, 'routerze') + 0.04
  const s5 = S(5)
  const SRW: V3 = [13, 2.4, -14.5]
  const k2: Kl[] = [
    kl(s2 - 0.05, K.tyl, { az: 152, el: 18, dm: 0.92 }),
    naGn(opc + 0.1, { az: 162, el: 15, d: 31, dy: 1.6 }),
    naGn(mas, { az: 166, el: 13, d: 25, dy: 1 }),
    naGn(dwi, { az: 171, el: 19, d: 14, dy: 0.5 }),
    naGn(nsw + 0.4, { az: 167, el: 20, d: 13, dy: 0.5 }),
    naGn(nwi + 0.4, { az: 158, el: 16, d: 23, dx: 1, dz: -1.4 }),
    naGn(KL1, { az: 160, el: 15, d: 20, dx: 0.6, dz: -0.8 }),
    tyl(lerp(KL1, KL2, 0.5), 168, 25, 40, SRW),
    naRo(KL2, { az: 170, d: 27, cel: [21.4, 1.9, -15.4] }),
    naRo(KL2 + 0.3, { az: 171, d: 27.5, cel: [21.2, 1.9, -15.4] }),
    tyl(INN + 0.25, 174, 29, 62, [12.8, 2.6, -14]),
    tyl(NOW, 175, 28, 57, [13.4, 2.4, -14.2]),
    naRo(KL3 - 0.1, { az: 177, el: 22, d: 27, cel: [20.4, 1.9, -15.6] }),
    naRo(s5 + 0.3, { az: 179, el: 20, d: 24.5, cel: [20, 2, -15.4] }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k2)
      tlo(d, lista('szara'))
      led(d, 'g')
      const { stary, nowy } = kable(d)
      const got = k(t, INN, INN + 0.56, IN)
      if (got < 1) {
        const wyj = 4.4 * k(t, INN - 0.24, INN + 0.04, OUT)
        const kiw = 0.6 * impuls(t, wci - 0.1, 0.3)
        const w = (t < KL1 ? LUZ - kiw - (LUZ - kiw) * k(t, KL1 - 0.16, KL1, IN) : 0) + wyj
        const wys = 1.5 * (1 - k(t, KL2 - 0.16, KL2, IN)) * k(t, s2, s2 + 0.1) + wyj
        const r = wR(2, wys)
        const L = stary.ustaw({ druk: w, kon: r.kon, sr: r.sr(w), up: [0, 56 * got, 0] })
        // sygnał z routera czerwienieje i gaśnie przy luźnej wtyczce
        const I: Imp[] = []
        for (let i = 0; i < 3; i++) {
          const y = L * 0.5 - 62 * (t - (nsw + 0.45 + i * 0.6))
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
  B.N.push({ od: gnz, doo: gnz + 0.6, el: (t, c) => <Blysk t={t} a={gnz} kadr={c} p={LAN} kol={NIEB} r={170} dl={0.55} /> })
  for (const [p, a] of [[DZI, dwi - 0.02], [DZO, dwi + 0.2]] as [V3, number][]) B.N.push({ od: a, doo: a + 0.6, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={p} kol="#FFFFFF" r={120} dl={0.55} /> })
  B.podpis('gniazdo sieciowe', [LAN[0], LAN[1], z0 - 0.1], gnz + 0.1, dwi - 0.26, -420, -190)
  B.napis('opcja, nie w każdej sztuce', opc - 0.04, mas - 0.06)
  B.podpis('dwie diody', DZI, dio - 0.05, nsw - 0.1, -330, -190)
  B.napis('diody nie świecą', nsw, nwi - 0.04)
  B.napis('drukarka nie czuje kabla', nwi + 0.06, wci - 0.06)
  for (let i = 0; i < 3; i++) {
    const a = nsw + 0.45 + i * 0.6 + 0.36
    if (a > KL1 - 0.3) break
    B.N.push({ od: a, doo: a + 0.45, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[LAN[0], LAN[1], z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.35)
  }
  B.dz('szum', s2, 0.4)
  B.dz('dotyk', gnz, 0.7)
  B.dz('dotyk', dwi, 0.6)
  B.dz('dotyk', dwi + 0.2, 0.6)
  B.napis('wciśnij kabel z obu stron', wci + 0.05, KL2 - 0.3)
  B.napis('aż kliknie', KL2 - 0.12, INN - 0.24)
  B.napis('inny kabel', INN + 0.06, IN2 - 0.1)
  B.napis('inne gniazdo w routerze', IN2 + 0.06, s5 - 0.02)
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

  // ═════ 5. Świeci zielona albo żółta: kabel działa, sygnał idzie do routera i do komputera ═════
  const ZIE = T(5, 'zielona') + 0.06
  const ZOL = T(5, 'żółta') + 0.02
  const kab = T(5, 'kabel')
  const s6 = S(6)
  const k5: Kl[] = [
    naGn(s5 - 0.05, { az: 172, el: 20, d: 16, dy: 0.5 }),
    naGn(ZIE + 0.1, { az: 172, el: 19, d: 12, dy: 0.5 }),
    naGn(kab - 0.25, { az: 168, el: 20, d: 11, dy: 0.5 }),
    szer(kab + 0.5, { az: 174, el: 20, d: 104, cel: [26.5, 13.4, 0] }),
    szer(s6 + 0.3, { az: 177, el: 19, d: 100, cel: [26.5, 13.6, 0] }),
  ]
  /** zielona = 100 Mb/s, żółta = 10 Mb/s: świeci jedna, druga miga przy ruchu w sieci */
  const dD = (t: number): [number, number] => {
    const x = k(t, ZOL - 0.02, ZOL + 0.04)
    return [Math.max(k(t, ZIE, ZIE + 0.05) * (1 - x), 0.95 * ruch(t, ZOL + 0.55)), x]
  }
  const V4 = 78
  /** zielone krople od drukarki przez router do komputera */
  const plyn = (d: DrukarkaFilm, t: number, od: number, L: number, Lp: number, kol: string, sk: number) => {
    const { nowy, pc } = kable(d)
    nowy.sygnal(strumien(t, L, { od, dt: 0.4, v: V4, kol, zKomp: false, ogon: 9 }), sk)
    pc.sygnal(strumien(t, Lp, { od: od + L / V4, dt: 0.4, v: V4, kol, zKomp: true, ogon: 9 }), sk)
  }
  B.ujecie({
    od: s5,
    krag: { p: gni(3).p, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5)
      const Lp = tlo(d, lista('szara'), t > ZIE ? 0.5 : 0.25)
      led(d, 'g')
      diody(d, dD(t))
      const r = wR(3)
      const L = kable(d).nowy.ustaw({ druk: 0, kon: r.kon, sr: r.sr(0) })
      // krople ruszają dopiero, gdy kamera odjeżdża: w zbliżeniu na gniazdo przelatywały w trzy klatki i wyglądały jak zielone mignięcia
      plyn(d, t, kab + 0.08, L, Lp, ZLN, lerp(1, 2, k(t, kab - 0.1, kab + 0.4)))
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('zielona albo żółta', ZIE - 0.04, kab - 0.12)
  B.napis('kabel działa', kab + 0.16, s6 - 0.04, { x: 1440 })
  for (const [a, p, kol] of [[ZIE, DZI, ZLN], [ZOL, DZO, '#FFB01F']] as [number, V3, string][]) {
    B.N.push({ od: a, doo: a + 0.5, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={p} kol={kol} r={150} dl={0.5} /> })
    B.dz('lampka', a, 1)
  }
  B.dz('szum', s5, 0.4)
  B.dz('szum', kab, 0.4)
  B.dz('dotyk', kab + 0.3, 0.5)

  // ═════ 6. Adres: przycisk wysuwu do pierwszego mignięcia, wydruk z adresem ═════
  const trz = T(6, 'przytrzymaj')
  const PUS = T(6, 'mignięciu') + 0.12
  const MIG = PUS - 0.34
  const G = [[MIG]]
  const wyj = T(6, 'wyjdzie')
  const adr = T(6, 'adresem')
  const s7 = S(7)
  const DR = wyj - 0.12
  /** etykieta wysunięta o tyle, że cały raport jest na zewnątrz */
  const DRK = 5.4
  const WY0 = 0.5
  const k6: Kl[] = [kl(s6 - 0.05, K.panel, { dm: 1.0 }), kl(PUS - 0.5, K.panel, { az: -5, dm: 0.84 }), kl(DR + 0.2, K.panel, { az: -4, dm: 0.82 })]
  B.ujecie({
    od: s6,
    krag: { p: DIODY, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.barwiaca({})
      d.etykiety({ wystaje: WY0, druk: 'puste' })
      d.wcisnij('feed', trzymaj(t, trz, PUS))
      led(d, 'g', t < trz ? 1 : t < PUS + 0.1 ? blyskG(t, G) : 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('przytrzymaj przycisk wysuwu', trz - 0.02, T(6, 'puść') - 0.1)
  B.napis('puść po pierwszym mignięciu', T(6, 'puść'), DR - 0.02)
  B.R.push({ i: 'feed', od: trz, doo: PUS })
  B.N.push({ od: trz + 0.3, doo: DR + 0.02, el: (t) => <Grupy t={t} od={trz + 0.3} doo={DR + 0.02} G={G} cel={0} kon={PUS} /> })
  B.dz('klik', trz, 0.8)
  B.dz('lampka', MIG, 1)
  B.dz('klik', PUS, 0.7)
  /** kadr na wydruk: środek raportu na wysuniętej etykiecie */
  const RAP: V3 = [0, H.WYL[1] - 0.9, H.WYL[2] + 2.6]
  const naRap = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: -16, el: 38, d: 30, cel: RAP, fov: 26, ...o })
  const k6b: Kl[] = [
    naRap(DR - 0.1, { az: -24, el: 32, d: 40 }),
    naRap(adr - 0.05, { az: -10, el: 42, d: 26 }),
    naRap(s7 + 0.3, { az: -5, el: 44, d: 20.5, cel: [RAP[0] - 0.6, RAP[1] + 0.1, RAP[2]] }),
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
      const c = lot(t, k6b)
      led(d, 'g')
      raport(d, t, 'rapsiec')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.dz('druk', DR + 0.12, 0.45, { dl: DRK / 7.2 })
  /** rogi prostokąta na raporcie: cm od lewej i cm od góry etykiety */
  const rog = (x0: number, x1: number, y0: number, y1: number): V3[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => pktTasmy(H, y + 0.08, x - SZER / 2, 0.02))
  B.N.push({ od: adr - 0.04, doo: s7 + 0.02, el: (t, c) => <Obwod t={t} od={adr - 0.04} doo={s7 + 3} kadr={c} P={rog(0.5, 4.75, 2.46, 2.93)} ods={7} kol="#15994A" /> })
  B.napis('adres drukarki', adr - 0.02, s7 + 0.06)
  B.dz('dotyk', adr, 0.7)

  // ═════ 7. Same zera: drukarka nie dostała adresu; DHCP w programie Zebry ═════
  const zer = T(7, 'zera')
  const PRG = T(7, 'programie') - 0.24
  const DH = T(7, 'de')
  const s8 = S(8)
  const k7: Kl[] = [
    naRap(s7 - 0.05, { az: -5, el: 44, d: 22, cel: [RAP[0] - 0.4, RAP[1] + 0.1, RAP[2]] }),
    naRap(zer + 0.4, { az: 2, el: 45, d: 19.5, cel: [RAP[0] - 0.8, RAP[1] + 0.1, RAP[2]] }),
    naRap(PRG + 0.4, { az: 7, el: 43, d: 23, cel: [RAP[0] - 0.2, RAP[1], RAP[2]] }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: [-2.6, RAP[1], RAP[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      led(d, 'g')
      raport(d, t, 'rapzera')
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.N.push({ od: zer - 0.06, doo: PRG + 0.02, el: (t, c) => <Obwod t={t} od={zer - 0.06} doo={PRG + 3} kadr={c} P={rog(0.52, 5.64, 2.42, 4.2)} ods={5} kol="#D3211C" /> })
  B.napis('same zera', s7 + 0.2, T(7, 'drukarka') - 0.04)
  B.napis('drukarka nie dostała adresu', T(7, 'drukarka') + 0.08, PRG - 0.02)
  B.dz('uderzenie', s7 + 0.18, 0.8)
  B.dz('dotyk', zer, 0.6)
  const KDH = DH + 0.04
  const RAD = M6.srodek(KREATOR, KREATOR.dhcp)
  const k7b: Kl[] = [M6.kam(PRG - 0.05, 920, 72, { az: -8 }), M6.kam(T(7, 'ustaw'), 860, 48, { az: -4 }), M6.kam(DH - 0.12, 780, 40, { az: -3 }), M6.kam(KDH + 0.3, 790, 41, { az: -2 }), M6.kam(s8 + 0.3, 860, 50, { az: 1 })]
  B.ujecie({
    od: PRG,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k7b)
      led(d, 'g')
      d.barwiaca({})
      d.dod.pokazMonitor(MON_POZ, 0, { warstwy: [warstwa(t < KDH ? 'kreator-ip' : 'kreator-dhcp', KREATOR)] })
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: T(7, 'ustaw') - 0.06, doo: s8 - 0.04, el: (t, c) => <Obwod t={t} od={T(7, 'ustaw') - 0.06} doo={s8 - 0.04} kadr={c} P={M6.rogi(KREATOR, KREATOR.dhcp)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: PRG + 0.3, doo: s8 + 0.02, el: (t, c) => <Kursor t={t} od={PRG + 0.3} doo={s8 + 0.02} kadr={c} p={lerp3([RAD[0] + 14, RAD[1] - 11, RAD[2]], [RAD[0] + 1.55, RAD[1] - 0.05, RAD[2]], k(t, PRG + 0.4, KDH - 0.14, IO))} klik={[KDH]} /> })
  B.napis('Zebra Setup Utilities', PRG + 0.12, T(7, 'ustaw') - 0.1, { y: 44 })
  B.napis('ustaw DHCP', T(7, 'ustaw') + 0.02, s8 - 0.02, { y: 44 })
  B.dz('szum', PRG, 0.35)
  B.dz('klik', KDH, 0.9)

  // ═════ 8. Adres zmienia się po wyłączeniu drukarki: stały adres, maska i brama w kreatorze ═════
  const s9 = S(9)
  const WYL = T(8, 'wyłączeniu') - 0.26
  const WLA = WYL + 0.3
  const STA = T(8, 'ustaw') + 0.02
  const k8a: Kl[] = [
    kl(s8 - 0.1, K.przod, { az: -12, el: 13, dm: 1.52, cel: [0, H.YG * 0.72, 0] }),
    kl(STA + 0.3, K.przod, { az: -5, el: 12, dm: 1.4, cel: [0, H.YG * 0.72, 0] }),
  ]
  const ref8 = lot(STA - 0.2, k8a, { dryf: 0 })
  const ad1 = haslo({ tx: '192.168.1.45', ref: ref8, szer: 0.78 })
  const ad2 = haslo({ tx: '192.168.1.62', ref: ref8, szer: 0.78 })
  const ZM = WLA + 0.06
  B.ujecie({
    od: s8,
    krag: { p: RAD, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k8a)
      const m = t < WLA ? 1 - k(t, WYL, WYL + 0.08) : k(t, WLA, WLA + 0.2)
      if (t < WYL + 0.08) led(d, 'g', m)
      else led(d, 'y', t < WLA ? 0 : m)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      ad1(d, c, oknoSlowa(t, s8 + 0.28, WYL + 0.1), TUSZ, { dy: -0.9 * (1 - k(t, s8 + 0.28, s8 + 0.52, OUT)) })
      ad2(d, c, k(t, ZM, ZM + 0.1) * (1 - k(t, STA - 0.08, STA + 0.04)), TUSZ, { dy: -0.9 * (1 - k(t, ZM, ZM + 0.26, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.dz('uderzenie', s8 + 0.18, 0.8)
  B.dz('przelacznik', WYL, 0.9)
  B.dz('przelacznik', WLA, 0.8)
  B.dz('uderzenie', ZM + 0.06, 0.9)
  const RST = M6.srodek(KREATOR, KREATOR.staly)
  const KST = T(8, 'stały') + 0.18
  const ADR = T(8, 'adres', 2) - 0.04
  /** pola Address, Subnet mask, Gateway na stronie kreatora */
  const wiersz = (i: number): [number, number, number, number] => [783, 940 + 111 * i, 2060, 1034 + 111 * i]
  B.ujecie({
    od: STA,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [M6.kam(STA - 0.05, 900, 66, { az: -6 }), M6.kam(KST - 0.02, 790, 44, { az: -3 }), M6.kam(ADR + 0.1, 960, 53, { az: -1 }), M6.kam(s9 + 0.3, 970, 49.5, { az: 2 })])
      led(d, 'g')
      d.barwiaca({})
      d.dod.pokazMonitor(MON_POZ, 0, { warstwy: [warstwa(t < KST ? 'kreator-dhcp' : 'kreator-ip', KREATOR)] })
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

  // ═════ 9. Krople idą do komputera, drukarka dodana pod swoim adresem; na końcu zielone zalanie i GOTOWE ═════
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
    na2(WPIS - 0.02, 960, 54, 179, 3),
    na2(DOD - 0.1, 960, 52.5, 180, 3),
    na2(DOD + 0.3, 800, 61, 181, 3),
    na2(MOC + 0.3, 790, 60, 181, 3),
  ]
  B.ujecie({
    od: s9,
    krag: { p: M6.p(920, 540), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k9)
      const Lp = tlo(d, okna9(t), 0.5)
      led(d, 'g')
      diody(d, [1, ruch(t, s9 - 0.6)])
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
      led(d, 'g')
      const p = bieg(t, DR9, s10 + 0.05, 9)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
      sl9(d, c, oknoSlowa(t, MOC - 0.06, s10 + 0.16), BIEL, { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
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
      led(d, 'g')
      d.barwiaca({})
      diody(d, [0, 0])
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

export const Gk420dBrakSieci = utworzFilm('GK420d', film, ['drukarki-ok-gk420d', 'drukarki-szara-gk420d', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres'])
export const Gk420tBrakSieci = utworzFilm('GK420t', film, ['drukarki-ok-gk420t', 'drukarki-szara-gk420t', 'kreator-ip', 'kreator-dhcp', 'port-pusty', 'port-adres'])
