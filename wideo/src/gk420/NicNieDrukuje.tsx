import React from 'react'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gniazdoPC, stanowisko, strumien, swiatloSz, zasWLewo, type Imp } from './kable'
import { Blysk, Kursor, Obwod } from './kableNakladki'
import { ROLKA_R as ROLKA_GC, torPrzez as torGC } from './etykiety-gc'
import { ROLKA_R as ROLKA_GK, torPrzez as torGK } from './etykiety-gk'
import type { Wersja } from './model'
import { odklejakGC, toryOdklejaka as toryGC } from './opcje-gc'
import { odklejakGK, toryOdklejaka as toryGK } from './opcje-gk'
import { DRUK, OPCJE, rogi, srodek, type Ekran, type Warstwa } from './okna'
import { Grupy, ZIEL, ZOLTE, bl, blyskG, bry, haslo, kl, led, oknoSlowa, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Etykieta wysłana, a nic się nie drukuje (GK420d, GK420t, GC420d, GC420t).
// Motyw: dane idą z komputera kablem USB jako zielone krople, a jedyna dioda mówi, na którym etapie giną: nie miga = nie doszły,
// miga = doszły, ale drukarka ich nie rozumie. Na końcu krople, dioda i etykieta idą razem.
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna (ustawienia sterownika ZDesigner, instalator sterownika z listą portów).

const NIEB = '#1E9BFF'
const CZW = '#FF3B2E'
const ZLN = '#2BC255'
const BIEL = '#FFFFFF'
/** pola okna sterownika w pikselach okna (szerokość 2400) */
type Pole = [number, number, number, number]
const TEST: Pole = [66, 1246, 470, 1331] // przycisk „Print test page”
const TYT: Pole = [8, 4, 728, 66] // nazwa sterownika na pasku okna
const MODEL: Pole = [244, 10, 384, 62]
/** prawdziwe okna z nazwą modelu z filmu */
const OKNA_M: Record<Wersja, { ster: string; opcje: string }> = {
  GK420d: { ster: 'druk-gk420d', opcje: 'opcje-gk420d' },
  GK420t: { ster: 'druk-gk420t', opcje: 'opcje-gk420t' },
  GC420d: { ster: 'druk-gc420d', opcje: 'opcje-gc420d' },
  GC420t: { ster: 'druk-gc420t', opcje: 'opcje-gc420t' },
}

/** dwie wersje sterownika na białych płytkach: ZPL, potem EPL */
const Wersje: React.FC<{ t: number; a: number; b: number; doo: number }> = ({ t, a, b, doo }) => (
  <div style={{ position: 'absolute', left: 960, top: 610, transform: 'translate(-50%,-50%)', display: 'flex', alignItems: 'center', gap: 56, opacity: 1 - k(t, doo - 0.16, doo, IN) }}>
    {[['ZPL', a], ['EPL', b]].map(([tx, od], i) => (
      <React.Fragment key={tx}>
        {i === 1 && <div style={{ fontSize: 76, fontWeight: 750, letterSpacing: '-0.02em', color: TUSZ, background: BIEL, borderRadius: 18, padding: '6px 30px 12px', opacity: k(t, b - 0.24, b - 0.14), transform: `scale(${lerp(0.7, 1, k(t, b - 0.24, b, SPR))})` }}>albo</div>}
        <div style={{ width: 560, height: 330, borderRadius: 44, background: BIEL, color: TUSZ, boxShadow: '0 26px 60px rgba(19,32,43,.26)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 220, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1, opacity: k(t, od as number, (od as number) + 0.08), transform: `translateY(${(700 * (1 - k(t, od as number, (od as number) + 0.34, SPR))).toFixed(1)}px)` }}>{tx}</div>
      </React.Fragment>
    ))}
  </div>
)

const KABLE = new WeakMap<DrukarkaFilm, Przewod>()
const kabel = (d: DrukarkaFilm): Przewod => {
  let m = KABLE.get(d)
  if (!m) KABLE.set(d, (m = new Przewod(d, 'usb', '#2B3138')))
  return m
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const USB = H.ZL.usb
  const z0 = USB[2]
  const ZX = H.ZL.zas[0]
  /** kabel zasilania odchodzi w lewo, z dala od kabla USB */
  const ZAS: V3[] = ZX < -2.5 ? [[ZX - 0.8, 0.5, z0 - 7.6], [ZX - 7, 0.24, z0 - 10], [-34, 0.24, z0 - 13], [-90, 0.24, z0 - 26]] : zasWLewo(H)
  const PC0 = gniazdoPC(0)
  /** droga kabla USB za drukarką do komputera; w = o ile cm wtyczka jest odsunięta od gniazda */
  const srW = (w: number): V3[] => [[USB[0] + 0.7, 1.0 - 0.6 * k(w, 2, 5.5), z0 - 6.4 - w * 1.05], [10.4, 0.35, z0 - 8.2 - w * 0.75], [14.4, 0.3, z0 - 5.2 - w * 0.3], [15.4, 0.3, -8], [14.9, 0.8, -2.8]]
  const tlo = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.zasilanie(1, ZAS)
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  /** kabel USB z kroplami danych od komputera do drukarki; zwraca jego długość */
  const usb = (d: DrukarkaFilm, w: number, I: (L: number) => Imp[], sk = 1.4) => {
    const p = kabel(d)
    const L = p.ustaw({ druk: w, kon: PC0, sr: srW(w) })
    p.sygnal(I(L), sk)
    return L
  }
  const szer = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: 9, el: 13, d: 119, cel: [32.4, 18.4, -3], fov: 26, ...o })
  const naWtyk = (t: number, o: { az?: number; el?: number; d?: number; dx?: number; dy?: number; dz?: number } = {}): Kl => ({ t, az: o.az ?? 158, el: o.el ?? 17, d: o.d ?? 26, cel: [USB[0] + (o.dx ?? 0.6), USB[1] + (o.dy ?? 0.7), z0 - 1.4 + (o.dz ?? 0)], fov: 26 })
  const nadMon = (d: number) => 38.9 - 0.1667 * d
  const MZ = MON_POZ[2]
  const napisM = (tx: string, od: number, doo: number) => B.napis(tx, od, doo, { y: 44 })
  const naMon = (t: number, d: number, x = MON_POZ[0], o: Partial<Kl> = {}): Kl => ({ t, az: 0, el: 2.5, d, cel: [x, nadMon(d), MZ], fov: 26, ...o })
  const OK = OKNA_M[H.w]
  const okno = (img: string, o: { x: number; y: number; w: number }, q: Partial<Warstwa> = {}): Warstwa => ({ img, x: o.x, y: o.y, w: o.w, ...q })
  const STER: Ekran = { warstwy: [okno(OK.ster, DRUK), ...(H.t ? [] : [okno('druk-termiczny', DRUK)])] }
  const PTEST = srodek(DRUK, TEST)
  /** kadr na wylot z miejscem na napis nad znakiem Zebry */
  const WYLK: V3 = [K.wylot.cel[0], H.WYL[1] - 2.7, K.wylot.cel[2]]
  const wyjazd = (t: number): Kl => ({ t, az: 24, el: 26, d: 68, cel: [16, 7, -3], fov: 26 })

  // ═════ 1. Nazwa modelu od pierwszej klatki; dioda świeci na zielono, etykieta wysłana, wylot pusty: BRAK WYDRUKU ═════
  const s2 = S(2)
  const N = 1.25
  const zie = T(1, 'zielono')
  const KLK1 = T(1, 'wysłane') + 0.22
  const MON1 = KLK1 - 0.44
  const ZAL = T(1, 'nie') - 0.06
  const k1: Kl[] = [
    { t: 0, az: -10, el: 10, d: 84 * H.F, cel: [0, H.YG * 0.86, 0], fov: 26 },
    { t: N, az: -6, el: 9, d: 79 * H.F, cel: [0, H.YG * 0.85, 0], fov: 26 },
  ]
  const sl1 = haslo({ tx: H.w, ref: lot(N, k1, { dryf: 0 }), szer: 0.8, maxH: 17 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1(d, c, 1, TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k1d: Kl[] = [kl(N - 0.05, K.panel, { dm: 1.35 }), kl(zie, K.panel, { az: -5, dm: 0.92 }), kl(MON1 + 0.4, K.panel, { az: -3, dm: 0.84 })]
  B.ujecie({
    od: N,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1d)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('dioda świeci na zielono', T(1, 'świeci') - 0.04, MON1 - 0.02)
  B.N.push({ od: zie, doo: zie + 0.5, el: (t, c) => <Blysk t={t} a={zie} kadr={c} p={H.LED} kol={ZLN} r={190} dl={0.48} /> })
  const k1m: Kl[] = [
    naMon(MON1 - 0.05, 58, MON_POZ[0] - 5.6, { az: 3 }),
    naMon(KLK1 + 0.04, 56, MON_POZ[0] - 6, { az: 4 }),
    { t: ZAL + 0.1, az: 5, el: 13, d: 110, cel: [15, 15, -3], fov: 26 },
    { t: ZAL + 0.5, az: 4, el: 13, d: 108, cel: [13, 15, -3], fov: 26 },
  ]
  B.ujecie({
    od: MON1,
    krag: { p: H.LED, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k1m)
      led(d, 'g')
      tlo(d)
      stanowisko(d, STER)
      usb(d, 0, (L) => strumien(t, L, { od: KLK1 + 0.04, doo: ZAL + 0.2, dt: 0.24, v: 115, kol: ZLN, ogon: 9 }), 2.2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.N.push({ od: MON1 + 0.04, doo: KLK1 + 0.24, el: (t, c) => <Kursor t={t} od={MON1 + 0.04} doo={KLK1 + 0.24} kadr={c} p={lerp3([PTEST[0] + 5, PTEST[1] + 3, PTEST[2]], [PTEST[0] + 1.4, PTEST[1] - 0.1, PTEST[2]], k(t, MON1 + 0.06, KLK1 - 0.05, IO))} klik={[KLK1]} /> })
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 9, dm: 1.52, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 0.3, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl1w = haslo({ tx: 'BRAK WYDRUKU', ref: lot(s2 - 0.5, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      led(d, 'g')
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      sl1w(d, c, oknoSlowa(t, ZAL + 0.3, s2 + 0.04), BIEL, { dy: -0.9 * (1 - k(t, ZAL + 0.3, ZAL + 0.54, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', 0.06, 0.8)
  B.dz('szum', N, 0.35)
  B.dz('lampka', zie, 0.9)
  B.dz('szum', MON1, 0.35)
  B.dz('klik', KLK1, 0.9)
  B.dz('szum', KLK1 + 0.2, 0.45)
  B.dz('uderzenie', ZAL + 0.24, 1)

  // ═════ 2. Test samej drukarki: przycisk wysuwu do pierwszego mignięcia, wychodzi etykieta z ustawieniami ═════
  const trz = T(2, 'przytrzymaj')
  const PUS = T(2, 'mignięciu') + 0.12
  const MIG2 = PUS - 0.34
  const G2 = [[MIG2]]
  const DR2 = T(2, 'wyszła') - 0.3
  const spr = T(2, 'drukarka')
  const s3 = S(3)
  const k2: Kl[] = [
    { t: s2 - 0.05, az: -24, el: 22, d: 78 * H.F, cel: [0, H.YG * 0.6, 0], fov: 26 },
    { t: T(2, 'drukarkę') + 0.2, az: -14, el: 26, d: 68 * H.F, cel: [0, H.YG * 0.66, 0], fov: 26 },
    kl(trz, K.panel, { az: -6, dm: 1.0 }),
    kl(DR2 + 0.3, K.panel, { az: -3, dm: 0.84 }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      led(d, 'g', t < trz ? 1 : t < PUS + 0.1 ? blyskG(t, G2) : 1)
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.wcisnij('feed', trzymaj(t, trz, PUS))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k2w: Kl[] = [
    kl(DR2 - 0.05, K.wylot, { az: -22, el: 30, dm: 0.94, cel: WYLK }),
    kl(spr - 0.2, K.wylot, { az: -17, el: 34, dm: 0.9, cel: WYLK }),
    kl(spr + 0.42, K.calosc, { az: -20, el: 24, dm: 1.2, cel: [0, H.YG * 0.45, 2] }),
    kl(s3 + 0.3, K.calosc, { az: -14, el: 23, dm: 1.16, cel: [0, H.YG * 0.45, 2] }),
  ]
  const WYD2 = 5.4 // cały raport jest na zewnątrz
  B.ujecie({
    od: DR2,
    krag: { p: H.LED, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k2w)
      led(d, 'g')
      const p = Math.min(WYD2, bieg(t, DR2 + 0.1, 1e9, 6.2))
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'raport' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('najpierw sama drukarka', T(2, 'sprawdź') - 0.05, trz - 0.14)
  B.napis('przytrzymaj przycisk wysuwu', trz - 0.02, T(2, 'puść') - 0.1)
  B.napis('puść po pierwszym mignięciu', T(2, 'puść'), DR2 - 0.02)
  B.R.push({ i: 'feed', od: trz, doo: PUS })
  B.N.push({ od: trz + 0.3, doo: DR2 + 0.02, el: (t) => <Grupy t={t} od={trz + 0.3} doo={DR2 + 0.02} G={G2} cel={0} kon={PUS} /> })
  B.napis('etykieta z ustawieniami', T(2, 'etykieta') + 0.06, spr - 0.1)
  B.napis('drukarka sprawna', spr + 0.24, s3 - 0.08)
  B.dz('szum', s2, 0.4)
  B.dz('klik', trz, 0.8)
  B.dz('lampka', MIG2, 1)
  B.dz('klik', PUS, 0.7)
  B.dz('druk', DR2 + 0.1, 0.5, { dl: WYD2 / 6.2 })
  B.dz('szum', spr + 0.1, 0.35)
  B.dz('dotyk', spr + 0.28, 0.6)

  // ═════ 3. Etykieta z komputera, dioda nie miga: krople gasną przy luźnej wtyczce ═════
  const KLK3 = T(3, 'etykietę') + 0.14
  const DID = T(3, 'popatrz') + 0.02
  const nmi = T(3, 'nie')
  const DNE = T(3, 'dane') - 0.12
  const s4 = S(4)
  const LUZ = 1.5
  const KL = T(4, 'kabel') + 0.16 // wtyczka wciśnięta do końca
  const krople3 = (t: number, L: number): Imp[] => {
    // przy luźnej wtyczce krople czerwienieją i gasną tuż przed gniazdem
    const I: Imp[] = []
    for (let i = 0; i < 24; i++) {
      const a = KLK3 + 0.06 + i * 0.5
      if (a > KL - 0.9) break
      const x = L - 100 * (t - a)
      if (t < a || x < -16) continue
      const q = Math.max(x, 0)
      I.push({ s: q, kol: q < 6 ? CZW : ZLN, wstecz: true, ogon: 9, moc: x > 0 ? 1 : 1 + x / 16 })
    }
    return I
  }
  const k3: Kl[] = [
    naMon(s3 - 0.05, 66, MON_POZ[0] - 4, { az: 3 }),
    naMon(KLK3 - 0.05, 58, MON_POZ[0] - 6, { az: 4 }),
    naMon(KLK3 + 0.12, 58.5, MON_POZ[0] - 6.4, { az: 5 }),
    wyjazd(KLK3 + 0.62),
    { t: DID + 0.3, az: 18, el: 32, d: 58, cel: [7, 9, -3], fov: 26 },
  ]
  const p3 = (K3: Kl[]) => (d: DrukarkaFilm, t: number) => {
    const c = lot(t, K3)
    led(d, 'g')
    tlo(d)
    stanowisko(d, STER)
    usb(d, LUZ, (L) => krople3(t, L), 1.5)
    return { kadr: c, ust: swiatloSz(c) }
  }
  B.ujecie({ od: s3, krag: { p: H.WYL, dl: 0.36 }, poza: p3(k3) })
  const k3d: Kl[] = [
    kl(DID, K.panel, { dm: 1.3 }),
    kl(DID + 0.7, K.panel, { az: -5, dm: 0.96 }),
    kl(DNE + 0.3, K.panel, { az: -3, dm: 0.82 }),
  ]
  B.ujecie({ od: DID, krag: { p: H.LED, dl: 0.34 }, poza: p3(k3d) })
  napisM('wyślij etykietę', T(3, 'wyślij') - 0.05, KLK3 + 0.1)
  B.N.push({ od: s3 + 0.1, doo: KLK3 + 0.3, el: (t, c) => <Kursor t={t} od={s3 + 0.1} doo={KLK3 + 0.3} kadr={c} p={lerp3([PTEST[0] + 8, PTEST[1] + 5, PTEST[2]], [PTEST[0] + 1.6, PTEST[1] - 0.1, PTEST[2]], k(t, s3 + 0.2, KLK3 - 0.12, IO))} klik={[KLK3]} /> })
  B.N.push({ od: T(3, 'wyślij'), doo: KLK3 + 0.1, el: (t, c) => <Obwod t={t} od={T(3, 'wyślij')} doo={KLK3 + 0.1} kadr={c} P={rogi(DRUK, TEST)} kol={ZOLTE} ods={7} /> })
  B.podpis('dioda', H.LED, DID + 0.34, nmi - 0.06, -380, -150)
  B.napis('dioda nie miga', nmi - 0.02, DNE - 0.06)
  const k4k: Kl[] = [
    kl(DNE - 0.05, K.tyl, { az: 152, el: 19, dm: 0.86, cel: [4.5, H.YG * 0.36, -4] }),
    naWtyk(DNE + 0.62, { az: 158, d: 30, dy: 1.3 }),
    naWtyk(s4 + 0.3, { az: 162, d: 26 }),
    naWtyk(KL + 0.1, { az: 164, d: 25, dx: 0.9 }),
    naWtyk(KL + 0.9, { az: 168, d: 27, dx: 1.2 }),
  ]
  const STR = KL + 0.04
  B.ujecie({
    od: DNE,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4k)
      led(d, 'g')
      tlo(d)
      stanowisko(d, STER)
      const kiw = 0.6 * impuls(t, T(4, 'sprawdź') + 0.02, 0.3)
      const w = t < KL ? LUZ + kiw - (LUZ + kiw) * k(t, KL - 0.16, KL, IN) : 0.05 * Math.abs(drga(t, KL, 9, 14))
      usb(d, w, (L) => (t < STR ? krople3(t, L) : strumien(t, L * 0.7, { od: STR, dt: 0.3, v: 80, kol: ZLN, ogon: 9 })), 0.8)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  for (let i = 0; i < 24; i++) {
    const a = KLK3 + 0.06 + i * 0.5 + 0.44 // kropla dolatuje do gniazda
    if (a < DNE + 0.2 || a > KL - 0.35) continue
    B.N.push({ od: a, doo: a + 0.42, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={[USB[0], USB[1] + 0.3, z0 - LUZ]} kol={CZW} r={120} /> })
    B.dz('lampka', a, 0.35)
  }
  B.napis('dane nie docierają', T(3, 'dane') + 0.06, s4 + 0.2)
  B.napis('wciśnij kabel do końca', T(4, 'sprawdź') + 0.04, T(4, 'sterowniku') - 0.2)
  B.dz('szum', s3, 0.35)
  B.dz('klik', KLK3, 0.9)
  B.dz('szum', KLK3 + 0.3, 0.45)
  B.dz('szum', DID, 0.3)
  B.dz('uderzenie', nmi + 0.02, 0.6)
  B.dz('szum', DNE, 0.45)
  B.dz('wtyczka', KL, 1)
  B.dz('klik', KL + 0.02, 0.8)

  // ═════ 4b. Port USB w sterowniku: ten, do którego podłączony jest kabel ═════
  const STW = T(4, 'sterowniku') - 0.14
  const POR = T(4, 'port') - 0.03
  const POD = T(4, 'podłączona')
  const s5 = S(5)
  const OPC: Ekran = { warstwy: [okno(OK.opcje, OPCJE)] }
  const k4p: Kl[] = [
    naMon(STW - 0.05, 60, MON_POZ[0], { az: -3 }),
    naMon(POR + 0.1, 52, MON_POZ[0] - 1.6),
    naMon(POD - 0.02, 50.5, MON_POZ[0] - 2.2, { az: 1 }),
    szer(POD + 0.66, { az: 6, d: 126, cel: [29.2, 18.6, -3] }),
    szer(s5 + 0.3, { az: 10, d: 121, cel: [28.6, 18.4, -3] }),
  ]
  B.ujecie({
    od: STW,
    krag: { p: [USB[0], USB[1], z0 - 1.6], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4p)
      led(d, 'g')
      tlo(d)
      stanowisko(d, OPC)
      usb(d, 0, (L) => strumien(t, L, { od: POD + 0.1, dt: 0.34, v: 90, kol: NIEB, ogon: 10 }), 2.2)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('port w sterowniku', STW + 0.2, POD - 0.06)
  B.N.push({ od: POR, doo: POD + 0.14, el: (t, c) => <Obwod t={t} od={POR} doo={POD + 0.14} kadr={c} P={rogi(OPCJE, [...OPCJE.usb])} kol={ZOLTE} ods={7} /> })
  B.podpis('port USB drukarki', [14.4, 0.9, -10], POD + 0.62, s5 - 0.06, -40, 170)
  B.dz('szum', STW, 0.4)
  B.dz('dotyk', POR + 0.04, 0.8)
  B.dz('szum', POD + 0.2, 0.45)

  // ═════ 5. Dioda miga na zielono, a wylot pusty: dane dochodzą, drukarka ich nie rozumie ═════
  const MIG = s5 + 0.1
  const nic = T(5, 'nic')
  const ZAL5 = T(5, 'drukarka') - 0.06
  const s6 = S(6)
  /** dioda miga na zielono (dane dochodzą) od chwili a */
  const mig = (d: DrukarkaFilm, t: number, a: number) => led(d, 'g', t < a ? 1 : bl(t, a))
  const k5: Kl[] = [
    kl(s5 - 0.05, K.panel, { dm: 1.2 }),
    kl(nic - 0.12, K.panel, { az: -4, dm: 0.88 }),
    kl(nic + 0.5, K.wylot, { az: -20, el: 28, dm: 0.98, cel: WYLK }),
    kl(ZAL5 + 0.4, K.wylot, { az: -16, el: 27, dm: 0.88, cel: WYLK }),
  ]
  B.ujecie({
    od: s5,
    krag: { p: H.LED, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5)
      mig(d, t, MIG)
      tlo(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k5w: Kl[] = [
    kl(ZAL5 - 0.1, K.przod, { az: -12, el: 9, dm: 1.54, cel: [0, H.YG * 0.7, 0] }),
    kl(s6 + 0.3, K.przod, { az: -5, el: 9, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl5 = haslo({ tx: 'DANE BEZ WYDRUKU', ref: lot(s6 - 0.6, k5w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL5,
    krag: { p: H.WYL, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5w)
      mig(d, t, MIG)
      tlo(d)
      stanowisko(d, STER, false)
      usb(d, 0, (L) => strumien(t, L, { od: ZAL5 - 0.7, dt: 0.4, v: 60, kol: ZLN, ogon: 9 }), 1.8)
      sl5(d, c, oknoSlowa(t, ZAL5 + 0.3, s6 + 0.04), TUSZ, { dy: -0.9 * (1 - k(t, ZAL5 + 0.3, ZAL5 + 0.54, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.napis('dioda miga na zielono', T(5, 'miga') + 0.04, nic - 0.06)
  B.napis('nic nie wychodzi', nic + 0.4, ZAL5 - 0.02)
  B.dz('szum', s5, 0.3)
  for (let i = 0; i < 2; i++) B.dz('lampka', MIG + i, 0.55)
  B.dz('szum', nic + 0.1, 0.4)
  B.dz('uderzenie', ZAL5 + 0.24, 1)

  // ═════ 6. Sterownik do tego modelu, w wersji ZPL albo EPL: nazwa na pasku prawdziwego okna ═════
  const ste = T(6, 'sterownik')
  const mod = T(6, 'twojego')
  const wer = T(6, 'wersji') - 0.1
  const zpl = T(6, 'zet') - 0.08
  const epl = T(6, 'e') - 0.08
  const s7 = S(7)
  const PM = srodek(DRUK, MODEL)
  const k6: Kl[] = [
    naMon(s6 - 0.05, 66, MON_POZ[0], { az: -4 }),
    naMon(ste + 0.3, 40, srodek(DRUK, TYT)[0] + 3.4, { az: -2 }),
    naMon(mod - 0.05, 38, srodek(DRUK, TYT)[0] + 3, { az: -1 }),
    naMon(mod + 0.4, 27, PM[0] + 2.4),
    naMon(wer, 26, PM[0] + 2.4),
    naMon(zpl + 0.3, 46, PM[0] + 9, { az: 2 }),
    naMon(s7 + 0.3, 48, PM[0] + 9.6, { az: 3 }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      led(d, 'g')
      tlo(d)
      stanowisko(d, STER)
      usb(d, 0, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('sterownik drukarki', ste - 0.02, mod - 0.06)
  napisM('zgodny z modelem', mod - 0.02, wer - 0.04)
  napisM('wersja ZPL albo EPL', wer + 0.02, s7 - 0.04)
  B.N.push({ od: ste + 0.1, doo: mod + 0.04, el: (t, c) => <Obwod t={t} od={ste + 0.1} doo={mod + 0.04} kadr={c} P={rogi(DRUK, TYT)} kol={ZOLTE} ods={5} /> })
  B.N.push({ od: mod + 0.2, doo: wer + 0.2, el: (t, c) => <Obwod t={t} od={mod + 0.2} doo={wer + 0.2} kadr={c} P={rogi(DRUK, MODEL)} kol={ZOLTE} ods={6} /> })
  B.N.push({ od: zpl, doo: s7 - 0.02, el: (t) => <Wersje t={t} a={zpl} b={epl} doo={s7 - 0.02} /> })
  B.dz('szum', s6, 0.35)
  B.dz('dotyk', ste + 0.12, 0.7)
  B.dz('dotyk', mod + 0.22, 0.7)
  B.dz('szum', wer + 0.1, 0.3)
  B.dz('uderzenie', zpl + 0.12, 0.7)
  B.dz('uderzenie', epl + 0.12, 0.7)

  // ═════ 7. Odklejak: etykieta czeka w wylocie, drukarka też; po zdjęciu z podkładu wychodzi następna ═════
  const cze = T(7, 'czekać')
  const ZDJ = T(7, 'zdejmij') + 0.08
  const s8 = S(8)
  /** prawdziwy odklejak: podkład zawraca na krawędzi, a etykieta czeka odklejona nad drzwiczkami */
  const TOR7 = (() => {
    const Q = (H.gk ? toryGK : toryGC)(H.typ)
    const t = (P: [number, number][]) => (H.gk ? torGK(bry(H.odm) as never, H.typ, ROLKA_GK[H.typ], P) : torGC(bry(H.odm) as never, H.typ, ROLKA_GC[H.typ], P))
    return { podklad: t(Q.podklad), etykieta: t(Q.etykieta) }
  })()
  const DL7 = 5.2 // odklejona etykieta wystaje i czeka
  /** punkt etykiety, która czeka: s = cm od krawędzi, x = cm od osi */
  const pkt7 = (s: number, x = 0): V3 => {
    const [z, y] = TOR7.etykieta.p(s)
    return [x, y + 0.03, z]
  }
  const DR7 = s7 + 0.16
  /** GC420d: tabliczka z nazwą i dioda leżą tuż nad wylotem, więc kadr sięga wyżej i podpis ich nie zasłania */
  const GD = H.odm === 'gcd'
  const CEL7: V3 = GD ? [WYLK[0], WYLK[1] + 4.1, WYLK[2]] : WYLK
  const D7 = GD ? 1.12 : 1
  const k7: Kl[] = [
    kl(s7 - 0.05, K.wylot, { az: -30, el: 29, dm: 1.05 * D7, cel: CEL7 }),
    kl(cze, K.wylot, { az: -22, el: 31, dm: 1.0 * D7, cel: CEL7 }),
    kl(ZDJ, K.wylot, { az: -17, el: 30, dm: 0.96 * D7, cel: CEL7 }),
    kl(s8 + 0.3, K.wylot, { az: -10, el: 26, dm: 1.1 * D7, cel: CEL7 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: [srodek(DRUK, TYT)[0] + 9, 24, MZ], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7)
      led(d, 'g')
      const p = Math.min(DL7, bieg(t, DR7, 1e9, 6))
      const x = k(t, ZDJ - 0.04, ZDJ + 1.1, IOQ)
      const lot7: V3 = [34 * x * x, 17 * x * x + 0.8 * x, 6 * x]
      const rx = -0.5 * k(x, 0, 0.5)
      d.barwiaca({ posuw: p })
      ;(H.gk ? odklejakGK(d) : odklejakGC(d)).ustaw({ otwarty: 0 })
      d.etykiety({ posuw: p, wystaje: -1, druk: 'druk' }) // rolka i taśma w środku, widoczne przez szybę
      d.odciete(0, 0, 14, { T: TOR7.podklad, druk: 'podklad', posuw: p })
      if (p > 0.05) d.odciete(1, x > 0 ? DL7 - 5.4 : 0, p, { T: TOR7.etykieta, druk: 'odklejona', posuw: p, p: lot7, rx })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka z odklejakiem', T(7, 'masz') - 0.02, T(7, 'drukarka') - 0.04)
  B.napis('czeka na zabranie etykiety', cze - 0.3, ZDJ - 0.18)
  B.napis('zdejmij etykietę z podkładu', ZDJ - 0.04, s8 - 0.04)
  B.N.push({ od: cze, doo: ZDJ + 0.02, el: (t, c) => <Obwod t={t} od={cze} doo={ZDJ + 0.02} kadr={c} P={([[-1, 0.04], [1, 0.04], [1, DL7 - 0.16], [-1, DL7 - 0.16]] as [number, number][]).map(([a, y]) => pkt7(y, a * 5.05))} kol={ZOLTE} ods={7} /> })
  B.dz('szum', s7, 0.35)
  B.dz('druk', DR7, 0.45, { dl: DL7 / 6 })
  B.dz('dotyk', cze + 0.02, 0.7)
  B.dz('oderwij', ZDJ + 0.2, 0.9)

  // ═════ 8. Etykieta wychodzi: zielone zalanie i GOTOWE ═════
  const MOC = s8 + 0.92 // zielone zalanie 0,56 s po początku sceny: tam wchodzi muzyka
  const DR = s8 + 0.1
  const s9 = S(9)
  const k8: Kl[] = [
    kl(s8 - 0.1, K.wylot, { az: -22, el: 26, dm: 1.0 }),
    kl(MOC - 0.3, K.wylot, { az: -18, el: 24, dm: 1.03 }),
    kl(MOC + 0.12, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 + 0.1, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const sl8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    if (t < MOC) mig(d, t, s8 - 0.1)
    else led(d, 'g')
    const p = bieg(t, DR, s9 - 0.3, 8)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk: 'druk' })
    sl8(d, c, oknoSlowa(t, MOC - 0.08, s9 + 0.04), BIEL, { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.34 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: H.WYL, dl: 0.38 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('druk', DR, 0.45, { dl: s9 - 0.3 - DR })
  B.dz('uderzenie', MOC, 1)

  // ═════ 9. Dalej nic: gniazdo USB albo elektronika; plansza serwisu ═════
  const usz = T(9, 'uszkodzone')
  const gni = T(9, 'gniazdo') - 0.02
  const ele = T(9, 'elektronika') - 0.02
  const zgl = T(9, 'zgłoś')
  const WYJ = usz - 0.1
  const k9: Kl[] = [
    kl(s9 - 0.05, K.tyl, { az: 200, el: 20, dm: 0.9, cel: [2, H.YG * 0.36, -4] }),
    naWtyk(usz, { az: 186, d: 32, dx: -0.6, dy: 1.4 }),
    naWtyk(gni + 0.24, { az: 174, d: 19.5, el: 14, dx: 0, dy: 0.8, dz: 0.8 }),
    naWtyk(ele + 0.36, { az: 178, d: 30, el: 13, dx: -2.6, dy: 3.2, dz: 1 }),
    naWtyk(zgl + 0.3, { az: 180, d: 28.5, el: 13, dx: -2.6, dy: 3.2, dz: 1 }),
  ]
  B.ujecie({
    od: s9,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      led(d, 'g')
      tlo(d)
      stanowisko(d, STER, false)
      const wy = k(t, WYJ, WYJ + 0.5, IOQ)
      const p = kabel(d)
      const L = p.ustaw({ druk: 7 * wy, spad: 1.0 * k(t, WYJ + 0.2, WYJ + 0.5, IO), kon: PC0, sr: srW(7 * wy) })
      const I: Imp[] = []
      for (let i = 0; i < 2; i++) {
        const a = s9 + 0.06 + i * 0.4
        const x = L * 0.5 - 80 * (t - a)
        if (t < a) continue
        I.push({ s: Math.max(0, x), kol: BIEL, wstecz: true, ogon: 9, moc: x > 0 ? 1 : Math.max(0, 1 + x / 14) })
      }
      p.sygnal(I, 0.6)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('gniazdo albo elektronika', usz + 0.02, zgl - 0.14)
  B.podpis('gniazdo USB', USB, gni, zgl - 0.1, 340, 170)
  B.podpis('elektronika', [USB[0] - 5.4, 5, z0 - 0.05], ele + 0.06, zgl - 0.1, 250, -20)
  B.dz('uderzenie', s9 + 0.12, 0.8)
  B.dz('wtyczka', WYJ + 0.08, 0.7)
  B.dz('dotyk', gni + 0.04, 0.6)
  B.dz('dotyk', ele + 0.08, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: USB })

  return q
}

export const Gk420dNicNieDrukuje = utworzFilm('GK420d', film, ['druk-gk420d', 'druk-termiczny', 'opcje-gk420d'])
export const Gk420tNicNieDrukuje = utworzFilm('GK420t', film, ['druk-gk420t', 'opcje-gk420t'])
export const Gc420dNicNieDrukuje = utworzFilm('GC420d', film, ['druk-gc420d', 'druk-termiczny', 'opcje-gc420d'])
export const Gc420tNicNieDrukuje = utworzFilm('GC420t', film, ['druk-gc420t', 'opcje-gc420t'])
