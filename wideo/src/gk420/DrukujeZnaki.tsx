import React from 'react'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { Wstega } from '../zt610/model'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, SZER, rysujRodzaj, type DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gniazdoPC, naMonitorze, stanowisko, strumien, swiatloSz, zasWLewo, type Imp } from './kable'
import { Blysk, Kursor, Obwod } from './kableNakladki'
import type { Wersja } from './model'
import { DRUK, OPCJE, STRONA, STRONA_W, ZSU, otworz, rogi, srodek, jednostki, type Ekran, type Warstwa } from './okna'
import { ZIEL, ZOLTE, Zakaz, haslo, kl, led, oknoSlowa, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// Zamiast etykiet drukują się rzędy liter i cyfr (GK420d, GK420t, GC420d, GC420t).
// Motyw: równe rzędy znaków na taśmie, która jedzie na widza. Najpierw to tryb diagnostyczny (DUMP): drukarka wypisuje znaki i ich kody
// szesnastkowe; potem polecenia ZPL od niewłaściwego sterownika. Gdy usterka znika, w tym samym miejscu wychodzi zwykła etykieta.
// Zrzuty prawdziwych programów: docs/youtube/zd220-okna.

const NIEB = '#1E9BFF'
const ZLN = '#2BC255'
const BIEL = '#FFFFFF'
type Pole = [number, number, number, number]
/** pola okna sterownika w pikselach okna (szerokość 2400) */
const TEST: Pole = [66, 1246, 470, 1331] // przycisk „Print test page”
const TYT: Pole = [8, 4, 728, 66] // nazwa sterownika na pasku okna
const MODEL: Pole = [244, 10, 384, 62]
const TYT_INNY: Pole = [8, 4, 880, 66] // „ZDesigner ZT230-203dpi ZPL”
const ODINST: Pole = [1810, 402, 2355, 475] // „Uninstall Printer”
/** prawdziwe okna z nazwą modelu z filmu */
const OKNA_M: Record<Wersja, { ster: string; opcje: string; nowa: string; wybrana: string }> = {
  GK420d: { ster: 'druk-gk420d', opcje: 'opcje-gk420d', nowa: 'zsu-nowa-gk420d', wybrana: 'zsu-wybrana-gk420d' },
  GK420t: { ster: 'druk-gk420t', opcje: 'opcje-gk420t', nowa: 'zsu-nowa-gk420t', wybrana: 'zsu-wybrana-gk420t' },
  GC420d: { ster: 'druk-gc420d', opcje: 'opcje-gc420d', nowa: 'zsu-nowa-gc420d', wybrana: 'zsu-wybrana-gc420d' },
  GC420t: { ster: 'druk-gc420t', opcje: 'opcje-gc420t', nowa: 'zsu-nowa-gc420t', wybrana: 'zsu-wybrana-gc420t' },
}

// ───────────────────────── rzędy znaków na etykietach ─────────────────────────

type Druk = 'dump' | 'zpl'
/** ile różnych etykiet jest na jednym obrazie taśmy, ile rzędów na etykiecie i odstęp rzędów (cm) */
const N_ET = 5
const RZ = SKOK / 5
const ZN = 12 // znaków w rzędzie
const LEWY = 0.75 // cm od brzegu taśmy do pierwszego znaku
const KROK = (SZER - 2 * LEWY) / ZN
/** dane, które drukarka dostaje; w trybie DUMP każdy znak ma pod sobą swój kod szesnastkowy */
const DANE = '^XA^MMT^PW812^LL0406^LS0^FT32,96^A0N,68,67^FDA12-04^FS^FO32,120^GB740,4,4^FS^BY4,3,140^FT60,290^BCN,,N,N^FD041122310098^FS^PQ1,0,1,Y^XZ~JSN^XA^SZ2^PR4,4^MD15^JUS^XZ^XA^FO48,60^ADN,36,20^FDREGAL 12^FS^FO48,150^B3N,N,90,Y^FDMAG2-A12-04^FS^XZ^XA^ID000.GRF^FS^XZ~DG000.GRF,07680,048,FF80C3E1F0'
const POLEC = ['^XA^MMT^PW812', '^LL0406^LS0', '^FT32,96^A0N,68', '^FDA12-04^FS', '^FO32,120^GB740', '^BY4,3,140', '^FT60,290^BCN', '^FD0411223100', '^FS^PQ1,0,1,Y', '^XZ~JSN^XA', '^SZ2^PR4,4', '^MD15^JUS^XZ', '^XA^FO48,60', '^ADN,36,20^FD', 'REGAL 12^FS', '^FO48,150^B3N', ',N,90,Y^FDMAG2', '-A12-04^FS^XZ', '~DG000.GRF', ',07680,048', 'FF80C3E1F0', '^XA^ID000.GRF', '^FS^XZ^XA', '^PON^LH0,0', '^FWN^CI28^XZ']
const PX = 150 // px na cm
const obraz = (r: Druk, wierzch: boolean) => {
  const e = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
  rysujRodzaj(e, 'puste', wierzch, SZER)
  const m = plotno(Math.round(SZER * PX), Math.round(SKOK * PX * N_ET))
  const c = m.getContext('2d')!
  for (let i = 0; i < N_ET; i++) c.drawImage(e, 0, i * SKOK * PX, m.width, SKOK * PX)
  if (wierzch) {
    c.fillStyle = '#15171A'
    c.textBaseline = 'alphabetic'
    const f = (g: number, h: number) => `${g} ${h * PX}px "Courier New", Menlo, monospace`
    for (let i = 0; i < N_ET * 5; i++) {
      const y = i * RZ
      if (r === 'dump')
        for (let j = 0; j < ZN; j++) {
          const z = DANE[(i * ZN + j) % DANE.length]
          c.textAlign = 'center'
          c.font = f(700, 0.6)
          c.fillText(z, (LEWY + (j + 0.5) * KROK) * PX, (y + 0.66) * PX)
          c.font = f(700, 0.27)
          c.fillText(z.charCodeAt(0).toString(16).toUpperCase(), (LEWY + (j + 0.5) * KROK) * PX, (y + 0.95) * PX)
        }
      else {
        c.textAlign = 'left'
        c.font = f(700, 0.72)
        c.fillText(POLEC[i % POLEC.length], LEWY * PX, (y + 0.8) * PX, (SZER - 2 * LEWY) * PX)
      }
    }
  }
  const t = tekstura(m, true)
  t.repeat.set(1, 1 / N_ET)
  return t
}
const WSTEGI = new WeakMap<DrukarkaFilm, Wstega>()
/** wydruk złożony z rzędów znaków zamiast zwykłych etykiet; opcje jak w d.etykiety */
const znaki = (d: DrukarkaFilm, posuw: number, wystaje: number, r: Druk) => {
  let w = WSTEGI.get(d)
  if (!w) {
    const pam = new Map<string, [THREE.Texture, THREE.Texture]>()
    w = new Wstega((q) => {
      const n: Druk = q === 'druk' ? 'zpl' : 'dump'
      if (!pam.has(n)) pam.set(n, [obraz(n, true), obraz(n, false)])
      return pam.get(n)!
    }, 200, 8)
    d.g.add(w.g)
    WSTEGI.set(d, w)
    const q = w
    d.poZeruj.push(() => { q.g.visible = false })
  }
  d.etykiety({ posuw, wystaje, druk: 'puste' })
  d.wydruk.g.visible = false
  const T = d.tor
  w.ustaw(Math.max(-T.L, T.druk), Math.max(T.druk, wystaje), T.p, -SZER / 2, posuw, r === 'zpl' ? 'druk' : 'puste', SZER)
}
/** miejsca na torze (cm od wylotu), w których leży rząd nr i, gdy taśma przeszła posuw cm; dy = cm od góry rzędu */
const rzad = (posuw: number, i: number, dy: number) => (((i * RZ + dy + posuw) % (SKOK * N_ET)) + SKOK * N_ET) % (SKOK * N_ET)

/** zwykła etykieta pokazana na monitorze: w = szerokość na ekranie (cm) */
const PODGLADY = new WeakMap<DrukarkaFilm, THREE.Mesh>()
const naEkranie = (d: DrukarkaFilm, poz: V3, w: number, sk: number) => {
  let m = PODGLADY.get(d)
  if (!m) {
    const e = plotno(Math.round(SZER * 200), Math.round(SKOK * 200))
    rysujRodzaj(e, 'druk', true, SZER)
    // sama etykieta, bez podkładu
    const o = plotno(Math.round((SZER - 0.4) * 200), Math.round((SKOK - 0.3) * 200))
    const c = o.getContext('2d')!
    c.beginPath()
    c.roundRect(0, 0, o.width, o.height, 32)
    c.clip()
    c.drawImage(e, -40, -30)
    m = new THREE.Mesh(new THREE.PlaneGeometry(1, o.height / o.width), new THREE.MeshBasicMaterial({ map: tekstura(o, false), transparent: true, toneMapped: false }))
    m.renderOrder = 6
    d.g.add(m)
    PODGLADY.set(d, m)
    const q = m
    d.poZeruj.push(() => { q.visible = false })
  }
  m.visible = sk > 0.01
  m.position.set(...poz)
  m.scale.setScalar(w * sk)
}

const KABLE = new WeakMap<DrukarkaFilm, Przewod>()
const kabel = (d: DrukarkaFilm): Przewod => {
  let m = KABLE.get(d)
  if (!m) KABLE.set(d, (m = new Przewod(d, 'usb', '#2B3138')))
  return m
}

/** pół minuty bez prądu: pierścień z 30 pól i licznik sekund */
const PolMinuty: React.FC<{ t: number; a: number; b: number; wy: number; x: number; y: number }> = ({ t, a, b, wy, x, y }) => {
  const we = k(t, a - 0.14, a + 0.16, SPR)
  const u = k(t, a, b, (v) => v)
  const r = 214
  return (
    <div style={{ opacity: k(t, a - 0.14, a - 0.04) * (1 - k(t, wy - 0.16, wy, IN)) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={`translate(${x} ${y}) scale(${lerp(0.7, 1, we).toFixed(4)})`}>
          <circle r={r + 44} fill={BIEL} />
          {Array.from({ length: 30 }, (_, i) => {
            const m = k(u * 30, i, i + 0.6)
            return <rect key={i} x={-13} y={-r - 22} width={26} height={52} rx={9} fill={m > 0.5 ? TUSZ : '#D5DDE2'} transform={`rotate(${(i + 0.5) * 12})`} />
          })}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, color: TUSZ, textAlign: 'center' }}>
        <div style={{ fontSize: 176, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 0.95, fontVariantNumeric: 'tabular-nums' }}>{Math.min(30, Math.floor(u * 30 + 0.02))}</div>
        <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.1 }}>sekund</div>
      </div>
    </div>
  )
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
  const srW = (w: number): V3[] => [[USB[0] + 0.7, 1.0 - 0.6 * k(w, 2, 5.5), z0 - 6.4 - w * 1.05], [10.4, 0.35, z0 - 8.2 - w * 0.75], [14.4, 0.3, z0 - 5.2 - w * 0.3], [15.4, 0.3, -8], [14.9, 0.8, -2.8]]
  /** kabel USB z kroplami danych od komputera do drukarki */
  const usb = (d: DrukarkaFilm, I: (L: number) => Imp[], sk = 1.4) => {
    const p = kabel(d)
    p.sygnal(I(p.ustaw({ druk: 0, kon: PC0, sr: srW(0) })), sk)
  }
  const zasil = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.zasilanie(1, ZAS)
  }
  const naWtyk = (t: number, o: { az?: number; el?: number; d?: number; dx?: number; dy?: number; dz?: number } = {}): Kl => ({ t, az: o.az ?? 158, el: o.el ?? 17, d: o.d ?? 26, cel: [USB[0] + (o.dx ?? 0.6), USB[1] + (o.dy ?? 0.7), z0 - 1.4 + (o.dz ?? 0)], fov: 26 })
  const nadMon = (d: number) => 38.9 - 0.1667 * d
  const MZ = MON_POZ[2]
  const napisM = (tx: string, od: number, doo: number) => B.napis(tx, od, doo, { y: 44 })
  const naMon = (t: number, d: number, x = MON_POZ[0], o: Partial<Kl> = {}): Kl => ({ t, az: 0, el: 2.5, d, cel: [x, nadMon(d), MZ], fov: 26, ...o })
  const OK = OKNA_M[H.w]
  const okno = (img: string, o: { x: number; y: number; w: number }, q: Partial<Warstwa> = {}): Warstwa => ({ img, x: o.x, y: o.y, w: o.w, ...q })
  const STER: Ekran = { warstwy: [okno(OK.ster, DRUK), ...(H.t ? [] : [okno('druk-termiczny', DRUK)])] }
  const PTEST = srodek(DRUK, TEST)
  /** kadr na wydruk zwisający z wylotu */
  const RAP: V3 = [0, H.WYL[1] - 2, H.WYL[2] + 3]
  const naRap = (t: number, o: Partial<Kl> = {}): Kl => ({ t, az: -16, el: 38, d: 30, cel: RAP, fov: 26, ...o })
  /** bliżej: wylot niżej w kadrze, żeby napis u góry nie leżał na druku */
  const RAPB: V3 = [0, H.WYL[1] - 0.7, H.WYL[2] + 3]
  const MAX = 11.5 // tyle taśmy zwisa najwyżej (cm)

  /** włącznik z tyłu z tej strony, z której wtyczka zasilania go nie zasłania (da = kąt od osi drukarki) */
  const naWl = (t: number, da: number, o: { el?: number; dm?: number } = {}): Kl => kl(t, K.wlacznik, { az: 180 + (H.ZL.zas[0] > H.ZL.wlacznik[0] ? da : -da), ...o })

  // ═════ 1. Nazwa modelu od pierwszej klatki, z wylotu od razu wychodzą rzędy znaków; SAME ZNAKI ═════
  const s2 = S(2)
  const N = 1.3
  const DR1 = 0.3
  const ZAL = T(1, 'rzędy') - 0.06
  const V1 = 5.2
  const pas1 = (d: DrukarkaFilm, t: number) => {
    const p = bieg(t, DR1, s2 + 0.1, V1)
    d.barwiaca({ posuw: p })
    znaki(d, p, Math.min(MAX, 0.5 + p), 'dump')
  }
  const k1: Kl[] = [
    { t: 0, az: -10, el: 10, d: 84 * H.F, cel: [0, H.YG * 0.86, 0], fov: 26 },
    { t: N, az: -6, el: 9, d: 79 * H.F, cel: [0, H.YG * 0.85, 0], fov: 26 },
    naRap(ZAL - 1.1, { az: -20, el: 38, d: 30 }),
    naRap(ZAL - 0.3, { az: -8, el: 42, d: 23 }),
    naRap(ZAL + 0.4, { az: -5, el: 43, d: 21.5 }),
  ]
  const sl1 = haslo({ tx: H.w, ref: lot(N, k1, { dryf: 0 }), szer: 0.8, maxH: 17 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      led(d, 'g')
      pas1(d, t)
      sl1(d, c, 1, TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('znaki zamiast etykiet', T(1, 'zamiast') - 0.06, ZAL - 0.02)
  const k1w: Kl[] = [
    kl(ZAL - 0.1, K.przod, { az: -13, el: 9, dm: 1.5, cel: [0, H.YG * 0.69, 0] }),
    kl(s2 + 0.3, K.przod, { az: -6, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
  ]
  const sl1w = haslo({ tx: 'SAME ZNAKI', ref: lot(s2 - 0.5, k1w, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k1w)
      led(d, 'g')
      pas1(d, t)
      sl1w(d, c, oknoSlowa(t, ZAL + 0.3, s2 + 0.04), BIEL, { dy: -0.9 * (1 - k(t, ZAL + 0.3, ZAL + 0.54, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.dz('uderzenie', 0.06, 0.8)
  B.dz('druk', DR1, 0.45, { dl: s2 + 0.1 - DR1 })
  B.dz('szum', N, 0.4)
  B.dz('szum', ZAL, 0.35)
  B.dz('uderzenie', ZAL + 0.24, 1)

  // ═════ 2. Tryb diagnostyczny: dane z komputera drukarka wypisuje znak po znaku, z kodami ═════
  const tryb = T(2, 'tryb')
  const WID = T(2, 'drukarka') - 0.1
  const BLI = T(2, 'dostaje') - 0.06
  const zam = T(2, 'zamiast')
  const s3 = S(3)
  const k2w: Kl[] = [
    kl(s2 - 0.05, K.przod, { az: 13, el: 9, dm: 1.5, cel: [0, H.YG * 0.69, 0] }),
    kl(WID + 0.3, K.przod, { az: 6, el: 9, dm: 1.4, cel: [0, H.YG * 0.69, 0] }),
  ]
  const sl2 = haslo({ tx: 'TRYB DUMP', ref: lot(WID - 0.3, k2w, { dryf: 0 }), szer: 0.76 })
  const ZWIS2 = 8.6
  B.ujecie({
    od: s2,
    krag: { p: H.LED, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k2w)
      led(d, 'g')
      d.barwiaca({})
      znaki(d, 14, ZWIS2, 'dump')
      sl2(d, c, oknoSlowa(t, tryb - 0.1, WID + 0.04), TUSZ, { dy: -0.9 * (1 - k(t, tryb - 0.1, tryb + 0.16, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.dz('szum', s2, 0.35)
  B.dz('uderzenie', tryb, 1)
  // krople od komputera do drukarki i dalej: rzędy znaków z wylotu
  const V2 = 6
  const P2 = 27 + 10.8 // tyle taśmy przeszło, gdy druk staje: rzędy leżą równo na etykiecie
  const pas2 = (d: DrukarkaFilm, t: number) => {
    const p = Math.min(P2, P2 - 9 + bieg(t, WID + 0.3, 1e9, V2))
    d.barwiaca({ posuw: p })
    znaki(d, p, Math.min(ZWIS2, 0.5 + p - (P2 - 9)), 'dump')
  }
  B.ujecie({
    od: WID,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, [
        { t: WID - 0.05, az: 6, el: 13, d: 126, cel: [30, 18.6, -3], fov: 26 },
        { t: T(2, 'wypisuje') + 0.1, az: 2, el: 14, d: 112, cel: [22, 16.6, -3], fov: 26 },
        { t: BLI + 0.1, az: -8, el: 22, d: 62, cel: [3, 8, 2], fov: 26 },
        { t: BLI + 0.5, az: -10, el: 24, d: 58, cel: [2, 7.6, 2], fov: 26 },
      ])
      led(d, 'g')
      d.zasilanie(1, ZAS)
      stanowisko(d, STER)
      usb(d, (L) => strumien(t, L, { od: WID - 0.2, dt: 0.26, v: 105, kol: NIEB, ogon: 10 }), 2)
      pas2(d, t)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('drukarka wypisuje dane', WID + 0.2, BLI - 0.02)
  B.dz('szum', WID, 0.45)
  B.dz('lampka', WID + 0.4, 0.5)
  B.dz('druk', WID + 0.3, 0.45, { dl: 9 / V2 })
  B.ujecie({
    od: BLI,
    krag: { p: RAP, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naRap(BLI - 0.05, { az: -14, el: 40, d: 27, cel: RAPB }), naRap(zam + 0.3, { az: -7, el: 45, d: 20.6, cel: RAPB }), naRap(s3 + 0.3, { az: -2, el: 46, d: 19.2, cel: RAPB })])
      led(d, 'g')
      pas2(d, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  // rząd, który leży najbliżej 3 cm od wylotu
  const nrR = Array.from({ length: 25 }, (_, i) => i).reduce((m, i) => (Math.abs(rzad(P2, i, 0.5) - 3) < Math.abs(rzad(P2, m, 0.5) - 3) ? i : m), 0)
  B.podpis('znak', pktTasmy(H, rzad(P2, nrR, 0.45), LEWY + 1.5 * KROK - SZER / 2, 0.03), zam - 0.34, s3 - 0.04, -250, -120)
  B.podpis('kod znaku', pktTasmy(H, rzad(P2, nrR, 0.86), LEWY + 1.5 * KROK - SZER / 2, 0.03), zam + 0.06, s3 - 0.04, -270, 120)
  B.napis('zamiast etykiety same dane', zam + 0.02, s3 - 0.04)
  B.dz('szum', BLI, 0.35)
  B.dz('dotyk', zam - 0.32, 0.6)
  B.dz('dotyk', zam + 0.08, 0.6)

  // ═════ 3. Przypadkiem: przycisk wysuwu wciśnięty w chwili włączania ═════
  const trz = T(3, 'trzymać') - 0.08
  const TYL3 = T(3, 'przy') - 0.16
  const WLA3 = T(3, 'włączaniu') + 0.18
  const s4 = S(4)
  const wylaczona = (d: DrukarkaFilm) => {
    led(d, null)
    d.wlacznik(0)
    d.barwiaca({})
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  B.ujecie({
    od: s3,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [
        kl(s3 - 0.05, K.przod, { az: -20, el: 22, dm: 1.16, cel: [0, H.YG * 0.6, 0] }),
        kl(T(3, 'przypadkiem'), K.panel, { az: -8, dm: 1.2 }),
        kl(trz, K.panel, { az: -5, dm: 0.92 }),
        kl(TYL3 + 0.4, K.panel, { az: -3, dm: 0.84 }),
      ])
      wylaczona(d)
      d.wcisnij('feed', trzymaj(t, trz, 1e6))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('tryb włączony przypadkiem', T(3, 'łatwo') - 0.04, T(3, 'wystarczy') - 0.06)
  B.napis('przycisk wysuwu wciśnięty', trz + 0.02, TYL3 + 0.02)
  B.R.push({ i: 'feed', od: trz, doo: TYL3 - 0.12 })
  B.dz('szum', s3, 0.4)
  B.dz('klik', trz + 0.02, 0.9)
  B.ujecie({
    od: TYL3,
    krag: { p: H.GUZ.feed, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naWl(TYL3 - 0.05, 12, { dm: 1.16 }), naWl(WLA3, 20, { dm: 0.68 }), naWl(s4 + 0.3, 23, { dm: 0.63 })])
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.wlacznik(k(t, WLA3 - 0.05, WLA3 + 0.04, IN))
      led(d, t < WLA3 ? null : 'g')
      usb(d, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('w chwili włączania', TYL3 + 0.22, s4 - 0.04)
  B.dz('szum', TYL3, 0.35)
  B.N.push({ od: WLA3, doo: WLA3 + 0.5, el: (t, c) => <Blysk t={t} a={WLA3} kadr={c} p={H.ZL.wlacznik} kol={ZOLTE} r={230} dl={0.46} /> })
  B.dz('przelacznik', WLA3, 1)

  // ═════ 4. Wyłącznik z tyłu, pół minuty bez prądu, włączenie bez dotykania przycisku: dioda żółta, potem zielona ═════
  const wyl = T(4, 'wyłącz')
  const WYL4 = T(4, 'przełącznikiem') + 0.06
  const ODC = T(4, 'odczekaj') - 0.1
  const SEK = ODC + 0.32
  const WL = T(4, 'włącz') - 0.18
  const WLA4 = T(4, 'włącz') + 0.12
  const NIE4 = T(4, 'nie') - 0.12
  const s5 = S(5)
  const ZIE4 = s5 - 0.42
  B.ujecie({
    od: s4,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naWl(s4 - 0.05, 30, { el: 20, dm: 1.4 }), naWl(WYL4 - 0.05, 21, { dm: 0.68 }), naWl(ODC + 0.3, 18, { dm: 0.63 })])
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.wlacznik(1 - k(t, WYL4 - 0.05, WYL4 + 0.04, IN))
      led(d, t < WYL4 ? 'g' : null)
      usb(d, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('wyłącz przełącznikiem z tyłu', wyl - 0.02, ODC - 0.02)
  B.dz('szum', s4, 0.35)
  B.N.push({ od: WYL4, doo: WYL4 + 0.5, el: (t, c) => <Blysk t={t} a={WYL4} kadr={c} p={H.ZL.wlacznik} kol={BIEL} r={230} dl={0.46} /> })
  B.dz('przelacznik', WYL4, 1)
  /** drukarka po lewej, licznik po prawej; bok = o ile cm kadr jest przesunięty w prawo */
  const obok = (t: number, az: number, el: number, dm: number, bok: number): Kl => kl(t, K.przod, { az, el, dm, cel: [bok * H.F * Math.cos((az * Math.PI) / 180), H.YG * 0.5, -bok * H.F * Math.sin((az * Math.PI) / 180)] })
  B.ujecie({
    od: ODC,
    krag: { p: H.ZL.wlacznik, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [obok(ODC - 0.05, -22, 16, 1.3, 9.4), obok(WL + 0.3, -15, 14, 1.24, 9)])
      wylaczona(d)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: SEK - 0.14, doo: WL + 0.02, el: (t) => <PolMinuty t={t} a={SEK} b={WL - 0.2} wy={WL} x={1340} y={560} /> })
  B.napis('odczekaj pół minuty', ODC + 0.14, WL - 0.02, { x: 1340 })
  B.dz('szum', ODC, 0.3)
  B.dz('licznik', SEK, 0.5, { dl: WL - 0.2 - SEK })
  B.ujecie({
    od: WL,
    krag: { p: [0, H.YG * 0.5, 4], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, [naWl(WL - 0.05, 14, { dm: 0.84 }), naWl(WLA4, 19, { dm: 0.68 }), naWl(NIE4 + 0.4, 23, { dm: 0.63 })])
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      d.wlacznik(k(t, WLA4 - 0.05, WLA4 + 0.04, IN))
      led(d, t < WLA4 ? null : 'y')
      usb(d, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('włącz drukarkę', WL + 0.18, NIE4 + 0.04)
  B.dz('szum', WL, 0.3)
  B.N.push({ od: WLA4, doo: WLA4 + 0.5, el: (t, c) => <Blysk t={t} a={WLA4} kadr={c} p={H.ZL.wlacznik} kol={ZOLTE} r={230} dl={0.46} /> })
  B.dz('przelacznik', WLA4, 1)
  B.ujecie({
    od: NIE4,
    krag: { p: H.ZL.wlacznik, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, [kl(NIE4 - 0.05, K.panel, { az: -8, dm: 1.06 }), kl(s5 + 0.3, K.panel, { az: -2, dm: 0.84 })])
      d.barwiaca({})
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      led(d, t < ZIE4 ? 'y' : 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie dotykaj przycisku', NIE4 + 0.14, s5 - 0.02)
  B.N.push({ od: T(4, 'nie') + 0.1, doo: s5 - 0.02, el: (t, c) => <Zakaz t={t} od={T(4, 'nie') + 0.1} doo={s5 - 0.02} kadr={c} p={H.GUZ.feed} r={104} /> })
  B.dz('szum', NIE4, 0.3)
  B.dz('uderzenie', T(4, 'nie') + 0.3, 0.6)
  B.dz('lampka', ZIE4, 0.9)

  // ═════ 5. Etykieta wysłana jeszcze raz: wychodzi zwykła etykieta; zielone zalanie i GOTOWE ═════
  const KLK5 = T(5, 'etykietę') + 0.14
  const WY5 = T(5, 'raz') + 0.02
  const DR5 = WY5 + 0.16
  const MOC5 = T(5, 'gotowe') - 0.02
  const s6 = S(6)
  /** kliknięcie „Print test page” w ustawieniach sterownika i odjazd do drukarki; a = początek, kk = kliknięcie, b = koniec */
  const wyslij = (a: number, kk: number, b: number, p: V3) => {
    B.ujecie({
      od: a,
      krag: { p, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, [
          naMon(a - 0.05, 60, MON_POZ[0] - 5.4, { az: 3 }),
          naMon(kk - 0.02, 56, MON_POZ[0] - 6.2, { az: 4 }),
          naMon(kk + 0.1, 56.5, MON_POZ[0] - 6.6, { az: 5 }),
          { t: b + 0.1, az: 20, el: 24, d: 72, cel: [15, 8, -3], fov: 26 },
          { t: b + 0.5, az: 18, el: 26, d: 68, cel: [12, 8, -3], fov: 26 },
        ])
        led(d, 'g')
        zasil(d)
        d.etykiety({ wystaje: 0.5, druk: 'puste' })
        stanowisko(d, STER)
        usb(d, (L) => strumien(t, L, { od: kk + 0.04, dt: 0.24, v: 110, kol: ZLN, ogon: 9 }), 1.8)
        return { kadr: c, ust: swiatloSz(c) }
      },
    })
    B.N.push({ od: a + 0.08, doo: kk + 0.28, el: (t, c) => <Kursor t={t} od={a + 0.08} doo={kk + 0.28} kadr={c} p={lerp3([PTEST[0] + 7, PTEST[1] + 4, PTEST[2]], [PTEST[0] + 1.6, PTEST[1] - 0.1, PTEST[2]], k(t, a + 0.12, kk - 0.08, IO))} klik={[kk]} /> })
    B.dz('szum', a, 0.35)
    B.dz('klik', kk, 0.9)
    B.dz('szum', kk + 0.2, 0.45)
  }
  wyslij(s5, KLK5, WY5, H.LED)
  napisM('wyślij etykietę jeszcze raz', T(5, 'wyślij') - 0.05, KLK5 + 0.16)
  /** zwykłe etykiety wychodzą od chwili a do b */
  const dobre = (d: DrukarkaFilm, t: number, a: number, b: number, v = 8) => {
    const p = bieg(t, a, b, v)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(MAX, 0.5 + p), druk: 'druk' })
  }
  B.ujecie({
    od: WY5,
    krag: { p: [USB[0], 1.2, z0 - 2], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naRap(WY5 - 0.05, { az: -24, el: 32, d: 40 }), naRap(MOC5, { az: -8, el: 40, d: 26 }), naRap(MOC5 + 0.4, { az: -6, el: 40, d: 25 })])
      led(d, 'g')
      dobre(d, t, DR5, s6 + 0.1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('zwykła etykieta', T(5, 'wygląda') + 0.02, MOC5 - 0.34)
  const gotowe = (moc: number, dr: number, kon: number, p: V3) => {
    const kg: Kl[] = [kl(moc - 0.4, K.przod, { az: -13, el: 9, dm: 1.5, cel: [0, H.YG * 0.69, 0] }), kl(kon + 0.3, K.przod, { az: -5, el: 8, dm: 1.4, cel: [0, H.YG * 0.69, 0] })]
    const sl = haslo({ tx: 'GOTOWE', ref: lot(kon - 0.3, kg, { dryf: 0 }), szer: 0.74 })
    B.ujecie({
      od: moc - 0.36,
      krag: { p, dl: 0.38 },
      poza: (d, t) => {
        const c = lot(t, kg)
        led(d, 'g')
        dobre(d, t, dr, kon + 0.1)
        sl(d, c, oknoSlowa(t, moc - 0.06, kon + 0.04), BIEL, { dy: -0.9 * (1 - k(t, moc - 0.06, moc + 0.16, OUT)) })
        return { kadr: c, ust: zalane(ZIEL, c) }
      },
    })
    B.dz('uderzenie', moc, 1)
  }
  gotowe(MOC5, DR5, s6, RAP)
  B.dz('szum', WY5, 0.35)
  B.dz('druk', DR5, 0.45, { dl: s6 + 0.1 - DR5 })

  // ═════ 6. Dalej same znaki: na etykietach widać polecenia od sterownika ═════
  const STR6 = T(6, 'sterownik') - 0.1
  const ROZ = T(6, 'których') - 0.1
  const s7 = S(7)
  const P6 = 27 + 5.4
  const pas6 = (d: DrukarkaFilm, t: number, a: number, ile: number, v = 5.6) => {
    const p = Math.min(P6, P6 - ile + bieg(t, a, 1e9, v))
    d.barwiaca({ posuw: p })
    znaki(d, p, Math.min(ZWIS2, 0.5 + p - (P6 - ile)), 'zpl')
  }
  B.ujecie({
    od: s6,
    krag: { p: H.WYL, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [naRap(s6 - 0.05, { az: -22, el: 38, d: 31 }), naRap(STR6 + 0.4, { az: -9, el: 42, d: 23 })])
      led(d, 'g')
      pas6(d, t, s6 + 0.1, 8.1)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('dalej same znaki', T(6, 'dalej') - 0.04, STR6 - 0.02)
  B.dz('uderzenie', s6 + 0.16, 0.8)
  B.dz('druk', s6 + 0.1, 0.45, { dl: 8.1 / 5.6 })
  B.ujecie({
    od: STR6,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [
        naMon(STR6 - 0.05, 74, MON_POZ[0] - 2, { az: -4 }),
        naMon(T(6, 'wysyła') + 0.1, 70, MON_POZ[0] - 4, { az: 1 }),
        { t: ROZ, az: 12, el: 18, d: 92, cel: [18, 11, -3], fov: 26 },
        { t: ROZ + 0.4, az: 8, el: 20, d: 82, cel: [12, 10, -1], fov: 26 },
      ])
      led(d, 'g')
      zasil(d)
      stanowisko(d, { warstwy: [okno('druk-zt230', DRUK)] })
      usb(d, (L) => strumien(t, L, { od: STR6 + 0.3, dt: 0.26, v: 100, kol: '#FFB01F', ogon: 9 }), 2)
      pas6(d, t, T(6, 'polecenia'), 8.1)
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  B.napis('sterownik wysyła polecenia', STR6 + 0.2, ROZ - 0.02)
  B.dz('szum', STR6, 0.4)
  B.dz('lampka', T(6, 'wysyła') + 0.2, 0.4)
  B.dz('szum', T(6, 'polecenia'), 0.4)
  B.ujecie({
    od: ROZ,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naRap(ROZ - 0.05, { az: 12, el: 40, d: 26, cel: RAPB }), naRap(s7 + 0.3, { az: 3, el: 45, d: 20, cel: RAPB })])
      led(d, 'g')
      pas6(d, t, T(6, 'polecenia'), 8.1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka ich nie rozumie', T(6, 'drukarka') - 0.04, s7 - 0.02)
  B.dz('druk', T(6, 'polecenia'), 0.4, { dl: 8.1 / 5.6 })
  B.dz('szum', ROZ, 0.3)

  // ═════ 7. Sterownik do swojego modelu, nie do innej drukarki ═════
  const ste = T(7, 'sterownik')
  const mod = T(7, 'swojego')
  const INNY = T(7, 'sterownik', 2) - 0.1
  const nad = T(7, 'nadaje')
  const s8 = S(8)
  const TX = srodek(DRUK, TYT)[0]
  const PM = srodek(DRUK, MODEL)
  B.ujecie({
    od: s7,
    krag: { p: RAP, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [
        naMon(s7 - 0.05, 68, MON_POZ[0], { az: -5 }),
        naMon(ste + 0.2, 40, TX + 4.4, { az: -2 }),
        naMon(mod + 0.4, 31, PM[0] + 3.4, { az: -1 }),
        naMon(INNY - 0.02, 33, PM[0] + 4.2),
        naMon(INNY + 0.4, 40, TX + 5.2, { az: 1 }),
        naMon(s8 + 0.3, 37, TX + 4.8, { az: 2 }),
      ])
      led(d, 'g')
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      stanowisko(d, { warstwy: [...STER.warstwy, ...(t > INNY ? [okno('druk-zt230', DRUK, otworz(t, INNY, [920, 500]))] : [])] })
      usb(d, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('sterownik Zebry', ste - 0.02, mod - 0.08)
  napisM('do swojego modelu', mod - 0.02, INNY - 0.04)
  napisM('sterownik innej drukarki', INNY + 0.14, s8 - 0.02)
  B.N.push({ od: ste + 0.1, doo: mod + 0.12, el: (t, c) => <Obwod t={t} od={ste + 0.1} doo={mod + 0.12} kadr={c} P={rogi(DRUK, TYT)} kol={ZOLTE} ods={5} /> })
  B.N.push({ od: mod + 0.16, doo: INNY + 0.06, el: (t, c) => <Obwod t={t} od={mod + 0.16} doo={INNY + 0.06} kadr={c} P={rogi(DRUK, MODEL)} kol={ZIEL} ods={8} /> })
  B.N.push({ od: INNY + 0.4, doo: s8 + 0.02, el: (t, c) => <Obwod t={t} od={INNY + 0.4} doo={s8 + 0.02} kadr={c} P={rogi(DRUK, TYT_INNY)} kol={CZERW} ods={5} /> })
  B.N.push({ od: nad - 0.16, doo: s8 + 0.02, el: (t, c) => <Skreslenie t={t} od={nad - 0.16} doo={s8 + 0.02} P={rogi(DRUK, TYT_INNY)} kadr={c} /> })
  B.dz('szum', s7, 0.35)
  B.dz('dotyk', ste + 0.12, 0.7)
  B.dz('dotyk', mod + 0.18, 0.7)
  B.dz('wysun', INNY + 0.02, 0.5)
  B.dz('uderzenie', nad - 0.02, 0.8)

  // ═════ 8. Drukarka usunięta z komputera i zainstalowana od nowa programem z naszej strony ═════
  const usu = T(8, 'usuń')
  const KLU = T(8, 'komputera') + 0.06 // „Uninstall Printer”
  const zai = T(8, 'zainstaluj')
  const KLN = T(8, 'nowa') + 0.1 // „Install New Printer”
  const PRO = T(8, 'programem') - 0.04
  const s9 = S(9)
  const PRZ = PRO + 0.46 // strona przewija się do programu
  const NOWA = srodek(ZSU, [...ZSU.nowa])
  const ODI = srodek(ZSU, ODINST)
  const zsu = (n: string, q: Partial<Warstwa> = {}): Warstwa => ({ img: n, x: ZSU.x, y: ZSU.y, w: ZSU.w, ...q })
  const przew = (t: number) => STRONA.dol * k(t, PRZ, PRZ + 0.6, IOQ)
  const strona = (t: number): { x: number; y: number; w: number } => ({ x: 0, y: 1100 * (1 - k(t, PRO, PRO + 0.4, OUT)) - przew(t), w: STRONA.w })
  const naStronie = (t: number, [a, b, c, d]: readonly [number, number, number, number]) => srodek(strona(t), [a, b, c, d], STRONA_W)
  const POBZ = naStronie(s9, STRONA.pobierz)
  B.ujecie({
    od: s8,
    krag: { p: [TX + 8, 24, MZ], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [
        naMon(s8 - 0.05, 60, MON_POZ[0], { az: -5 }),
        naMon(usu, 45, MON_POZ[0] + 1.4, { az: -2 }),
        naMon(KLU, 38, MON_POZ[0] + 4.4, { az: -1 }),
        naMon(KLN, 37, MON_POZ[0] + 4.6, { az: 1 }),
        naMon(PRO + 0.36, 66, MON_POZ[0], { az: 1 }),
        naMon(s9 + 0.3, 61, MON_POZ[0] + 0.6, { az: 3 }),
      ])
      led(d, 'g')
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      const W = [zsu('zsu-pusta'), zsu(OK.wybrana, { moc: 1 - k(t, KLU + 0.06, KLU + 0.24) })]
      if (t > KLN + 0.06) W.push(okno(OK.opcje, OPCJE, otworz(t, KLN + 0.06, jednostki(ZSU, [...ZSU.nowa]))))
      if (t > PRO) W.push({ img: 'strona-sterowniki', ...strona(t) })
      stanowisko(d, { warstwy: W })
      usb(d, () => [])
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  napisM('usuń drukarkę z komputera', usu - 0.02, zai - 0.08)
  napisM('zainstaluj ją od nowa', zai - 0.02, PRO + 0.02)
  napisM('serwis-zebry.pl/sterowniki', PRO + 0.24, s9 - 0.02)
  B.N.push({ od: usu + 0.04, doo: KLU + 0.16, el: (t, c) => <Obwod t={t} od={usu + 0.04} doo={KLU + 0.16} kadr={c} P={rogi(ZSU, ODINST)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: zai + 0.06, doo: KLN + 0.14, el: (t, c) => <Obwod t={t} od={zai + 0.06} doo={KLN + 0.14} kadr={c} P={rogi(ZSU, [...ZSU.nowa])} kol={ZOLTE} ods={7} /> })
  B.N.push({
    od: usu - 0.1,
    doo: KLN + 0.3,
    el: (t, c) => <Kursor t={t} od={usu - 0.1} doo={KLN + 0.3} kadr={c} p={lerp3(lerp3([ODI[0] - 11, ODI[1] - 7, ODI[2]], [ODI[0] + 2.75, ODI[1] - 0.05, ODI[2]], k(t, usu - 0.06, KLU - 0.1, IO)), [NOWA[0] + 2.75, NOWA[1] - 0.05, NOWA[2]], k(t, zai, KLN - 0.12, IO))} klik={[KLU, KLN]} />,
  })
  B.N.push({ od: PRZ + 0.16, doo: s9 + 0.02, el: (t, c) => <Kursor t={t} od={PRZ + 0.16} doo={s9 + 0.02} kadr={c} p={lerp3([POBZ[0] - 11, POBZ[1] + 7, POBZ[2]], [POBZ[0] + 2.2, POBZ[1] - 0.1, POBZ[2]], k(t, PRZ + 0.2, s9 - 0.3, IO))} klik={[s9 - 0.22]} /> })
  B.dz('szum', s8, 0.35)
  B.dz('klik', KLU, 0.9)
  B.dz('klik', KLN, 0.9)
  B.dz('wysun', KLN + 0.1, 0.4)
  B.dz('wysun', PRO + 0.04, 0.5)
  B.dz('szum', PRZ + 0.1, 0.3)
  B.dz('klik', s9 - 0.22, 0.9)

  // ═════ 9. Etykieta z drukarki taka sama jak na ekranie: GOTOWE ═════
  const tak = T(9, 'tak')
  const ekr = T(9, 'ekranie')
  const MOC9 = T(9, 'gotowe') - 0.02
  const s10 = S(10)
  const DR9 = s9 + 0.12
  /** monitor za drukarką, z prawej strony */
  const M9: V3 = [30, 0, -16]
  const EW = 27 // szerokość etykiety na ekranie (cm)
  const SR9 = naMonitorze(920, 560, M9)
  const EK: V3 = [SR9[0], SR9[1], SR9[2] + 0.12]
  const EH = (EW * (SKOK - 0.3)) / (SZER - 0.4)
  const DL9 = 5.4
  B.ujecie({
    od: s9,
    krag: { p: POBZ, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, [{ t: s9 - 0.05, az: -3, el: 17, d: 108 * H.F, cel: [14, 15, -4], fov: 26 }, { t: MOC9 + 0.2, az: 3, el: 16, d: 94 * H.F, cel: [13.4, 15.4, -4], fov: 26 }])
      led(d, 'g')
      zasil(d)
      const p = Math.min(DL9, bieg(t, DR9, 1e9, 6.4))
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      d.dod.pokazMonitor(M9, 0, { warstwy: [] })
      naEkranie(d, EK, EW, k(t, s9 + 0.24, s9 + 0.6, SPR))
      return { kadr: c, ust: swiatloSz(c) }
    },
  })
  const rogE: V3[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [EK[0] + (a * EW) / 2, EK[1] + (b * EH) / 2, EK[2]])
  B.N.push({ od: tak - 0.06, doo: MOC9 - 0.2, el: (t, c) => <Obwod t={t} od={tak - 0.06} doo={MOC9 - 0.2} kadr={c} P={([[-1, 0.66], [1, 0.66], [1, 5.82], [-1, 5.82]] as const).map(([a, y]) => pktTasmy(H, y, a * 4.95, 0.02))} kol={ZIEL} ods={7} /> })
  B.N.push({ od: ekr - 0.06, doo: MOC9 - 0.2, el: (t, c) => <Obwod t={t} od={ekr - 0.06} doo={MOC9 - 0.2} kadr={c} P={rogE} kol={ZIEL} ods={9} /> })
  B.napis('taka sama jak na ekranie', tak - 0.04, MOC9 - 0.34, { x: 1330, y: 916 })
  B.dz('szum', s9, 0.35)
  B.dz('druk', DR9, 0.45, { dl: DL9 / 6.4 })
  B.dz('dotyk', tak, 0.7)
  B.dz('dotyk', ekr, 0.7)
  gotowe(MOC9, MOC9 - 0.1, s10, RAP)
  B.dz('druk', MOC9 - 0.1, 0.45, { dl: s10 + 0.2 - MOC9 })

  // ═════ 10. Dalej znaki: kabel albo elektronika; plansza serwisu ═════
  const S10 = s10 + 0.12
  const TYL = T(10, 'uszkodzony') - 0.14
  const kab = T(10, 'kabel') - 0.02
  const ele = T(10, 'elektronika') - 0.02
  const zgl = T(10, 'zgłoś')
  B.ujecie({
    od: S10,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, [naRap(S10 - 0.05, { az: 20, el: 32, d: 36 }), naRap(TYL + 0.3, { az: 9, el: 40, d: 25 })])
      led(d, 'g')
      const p = 30 + bieg(t, S10 - 0.1, 1e9, 5)
      d.barwiaca({ posuw: p })
      znaki(d, p, Math.min(MAX, 0.5 + p - 30), 'dump')
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('dalej drukuje znaki', T(10, 'dalej') + 0.04, TYL - 0.02)
  B.dz('uderzenie', S10 + 0.14, 0.8)
  B.dz('druk', S10 - 0.1, 0.4, { dl: TYL + 0.2 - S10 })
  const k10: Kl[] = [
    kl(TYL - 0.05, K.tyl, { az: 158, el: 19, dm: 0.9, cel: [2, H.YG * 0.36, -4] }),
    naWtyk(kab + 0.2, { az: 164, d: 24, el: 15, dx: 0.8, dy: 1.1 }),
    naWtyk(ele + 0.3, { az: 174, d: 31, el: 13, dx: -2.4, dy: 3 }),
    naWtyk(zgl + 0.3, { az: 177, d: 29.5, el: 13, dx: -2.4, dy: 3 }),
  ]
  B.ujecie({
    od: TYL,
    krag: { p: RAP, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k10)
      led(d, 'g')
      zasil(d)
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      stanowisko(d, STER, false)
      usb(d, (L) => strumien(t, L * 0.6, { od: TYL - 0.4, doo: ele, dt: 0.5, v: 60, kol: BIEL, ogon: 9 }), 0.7)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('kabel albo elektronika', TYL + 0.2, zgl - 0.14)
  B.podpis('kabel USB', [USB[0] + 0.05, USB[1] - 0.1, z0 - 2.2], kab, zgl - 0.1, 300, 190)
  B.podpis('elektronika', [USB[0] - 5.4, 5, z0 - 0.05], ele + 0.06, zgl - 0.1, 250, -20)
  B.dz('szum', TYL, 0.35)
  B.dz('dotyk', kab + 0.04, 0.6)
  B.dz('dotyk', ele + 0.08, 0.6)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: USB })
  return q
}

/** dwie czerwone kreski przez pole okna: tego nie wybieraj */
const Skreslenie: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; P: V3[] }> = ({ t, od, doo, kadr, P }) => <Obwod t={t} od={od} doo={doo} kadr={kadr} P={[lerp3(P[0], P[3], 0.5), lerp3(P[1], P[2], 0.5), lerp3(P[1], P[2], 0.5), lerp3(P[0], P[3], 0.5)]} kol={CZERW} ods={0} />

export const Gk420dDrukujeZnaki = utworzFilm('GK420d', film, ['druk-gk420d', 'druk-termiczny', 'druk-zt230', 'zsu-pusta', 'zsu-wybrana-gk420d', 'opcje-gk420d', 'strona-sterowniki'])
export const Gk420tDrukujeZnaki = utworzFilm('GK420t', film, ['druk-gk420t', 'druk-zt230', 'zsu-pusta', 'zsu-wybrana-gk420t', 'opcje-gk420t', 'strona-sterowniki'])
export const Gc420dDrukujeZnaki = utworzFilm('GC420d', film, ['druk-gc420d', 'druk-termiczny', 'druk-zt230', 'zsu-pusta', 'zsu-wybrana-gc420d', 'opcje-gc420d', 'strona-sterowniki'])
export const Gc420tDrukujeZnaki = utworzFilm('GC420t', film, ['druk-gc420t', 'druk-zt230', 'zsu-pusta', 'zsu-wybrana-gc420t', 'opcje-gc420t', 'strona-sterowniki'])
