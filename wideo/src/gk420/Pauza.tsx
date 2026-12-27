import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { SPR, bieg, lot, type Kl } from '../zt231/Film'
import { SKOK } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, DRUKARKI, jednostki, monitorOkien, warstwa } from './okna'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, bl, haslo, kl, led, nazwaNaStart, scenaKoncowa, swiatlo, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Pauza (GK420d, GK420t, GC420d, GC420t): drukarka nie drukuje, dioda miga na zielono po dwa razy.
// Motyw: ślad światła diody. Każdy błysk zostawia zieloną kreskę, więc dwa błyski rysują znak pauzy. Dwie kreski zjeżdżają się i w tej samej
// klatce staje wszystko (kamera, etykiety, kolejka wydruków), rozjeżdżają się i ruch rusza dalej. Równe miganie = równe kreski, które wpadają
// do drukarki jak dane. Światło bez przerwy = kreski zamykają przerwę i zalewają cały kadr.
// Instrukcja GK420/GC420: „Double Flashing Green: Paused”, „Flashing Green: Normal operation” (odbiera dane), „The printer is put into pause
// by either a programming command or an error condition”, wyjście z pauzy jednym naciśnięciem FEED.

type Pr = [number, number, number, number] // x0, y0, x1, y1
const NIC = 'M0 0Z'
const f1 = (x: number) => x.toFixed(1)
const sciezka = (P: Pr[]) => P.filter(([a, b, c, d]) => c - a > 0.5 && d - b > 0.5).map(([a, b, c, d]) => `M${f1(a)} ${f1(b)}H${f1(c)}V${f1(d)}H${f1(a)}Z`).join('') || NIC
const mieszP = (a: Pr, b: Pr, u: number): Pr => [0, 1, 2, 3].map((i) => lerp(a[i], b[i], u)) as Pr
const Svg: React.FC<React.PropsWithChildren<{ o?: number }>> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>

// ───────────────────────── rytm diody ─────────────────────────

/** odcinki świecenia, które zahaczają o [a, b] */
type Rytm = (a: number, b: number) => [number, number][]
const [BL, PRZ, OKR] = [0.26, 0.2, 1.72]
/** pauza: dwa błyski i przerwa; f = początek którejś pary */
const pary = (f: number): Rytm => (a, b) => {
  const L: [number, number][] = []
  for (let n = Math.floor((a - f) / OKR) - 1; f + n * OKR < b; n++) for (const q of [0, BL + PRZ]) L.push([f + n * OKR + q, f + n * OKR + q + BL])
  return L.filter(([x, y]) => y > a && x < b)
}
/** odbiór danych: równe miganie */
const rowno = (f: number): Rytm => (a, b) => {
  const L: [number, number][] = []
  for (let n = Math.floor((a - f) / 0.8) - 1; f + n * 0.8 < b; n++) L.push([f + n * 0.8, f + n * 0.8 + 0.4])
  return L.filter(([x, y]) => y > a && x < b)
}
/** jasność diody w chwili t */
const blask = (R: Rytm, t: number) => Math.max(0, ...R(t - 0.1, t + 0.01).map(([a, b]) => Math.min(k(t, a, a + 0.04), 1 - k(t, b, b + 0.06))))

/** ślad światła: każdy błysk zostawia kreskę, która odjeżdża w lewo; wiersze jeden pod drugim, na białej płytce u góry kadru */
type Wiersz = { tx: string; R: Rytm; od: number; blady?: number }
const Slad: React.FC<{ t: number; od: number; doo: number; W: Wiersz[]; y?: number }> = ({ t, od, doo, W, y = 56 }) => {
  const [X0, X1, WY, V] = [740, 1570, 118, 250]
  const we = k(t, od, od + 0.26, SPR)
  const n = W.reduce((s, w) => s + k(t, w.od, w.od + 0.24, OUT), 0)
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.16, doo)), transform: `translateY(${lerp(-40, 0, we) - 60 * k(t, doo - 0.2, doo, IN)}px)` }}>
      <Svg>
        <rect x={330} y={y} width={X1 - 330 + 40} height={26 + n * WY} rx={26} fill={TLO} />
        {W.map((w, i) => {
          const o = k(t, w.od, w.od + 0.24, OUT)
          if (o < 0.02) return null
          const yy = y + 24 + i * WY
          return (
            <g key={i} opacity={o * (1 - 0.62 * (w.blady === undefined ? 0 : k(t, w.blady, w.blady + 0.3)))}>
              <text x={372} y={yy + 60} fontSize={52} fontWeight={700} letterSpacing="-0.022em" fill={TUSZ}>{w.tx}</text>
              <line x1={X0} x2={X1} y1={yy + 86} y2={yy + 86} stroke="#AEBBC3" strokeWidth={6} strokeLinecap="round" />
              {w.R(t - (X1 - X0) / V, t).map(([a, b], j) => {
                const [x0, x1] = [Math.max(X0, X1 - V * (t - a)), Math.min(X1, X1 - V * (t - b))]
                return x1 - x0 < 1 ? null : <rect key={j} x={x0} y={yy + 2} width={x1 - x0} height={84} rx={Math.min(8, (x1 - x0) / 2)} fill={ZIEL} />
              })}
            </g>
          )
        })}
      </Svg>
    </div>
  )
}

// ───────────────────────── wydruki czekające w środku (schemat) ─────────────────────────

/** g = połowa odstępu między kreskami, h = wysokość kresek, f = ile przejechała kolejka (cm schematu) */
type Kolejka = { g: number; h: number; f: number; w?: number; karty?: boolean }
const KARTA = 3.7 // karta 3,2 cm + odstęp
const KR = 0.95 // szerokość kreski
const HK = 9.9 // wysokość okienka
const KOD = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1]
const Karta: React.FC<{ x: number; y: number; s: number; n: number; w: number }> = ({ x, y, s, n, w }) => {
  let q = -2.6
  return w < 0.02 ? null : (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${(s * w).toFixed(4)} ${s.toFixed(4)})`}>
      <rect x={-3.1} y={-1.6} width={6.2} height={3.2} rx={0.16} fill="#FBFBF8" />
      <text x={-2.7} y={-0.62} fontSize={0.92} fontWeight={750} fill={TUSZ}>{`A12-${String(5 + n).padStart(2, '0')}`}</text>
      {KOD.map((b, i) => {
        const gr = b * 0.094
        const e = <rect key={i} x={q} y={-0.26} width={gr} height={1.44} fill={TUSZ} />
        q += gr + 0.09 * (1 + ((i * 5) % 3) * 0.32)
        return e
      })}
    </g>
  )
}
const Okienko: React.FC<{ id: string; x: number; y: number; s: number; q: Kolejka; kol: string }> = ({ id, x, y, s, q: { g, h, f, w = 1, karty = true }, kol }) => {
  const G = Math.max(0, g)
  const n0 = Math.max(0, Math.floor((f - h / 2 - 2) / KARTA))
  return h < 0.05 ? null : (
    <Svg>
      <defs><clipPath id={id}><rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} /></clipPath></defs>
      {G > 0.01 && <rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} fill="#0D1116" />}
      {karty && G > 0.01 && <g clipPath={`url(#${id})`}>{Array.from({ length: 6 }, (_, i) => n0 + i).map((n) => { const yy = f - n * KARTA - h / 2 - 1.75; return yy > h / 2 + 2 ? null : <Karta key={n} x={x} y={y + yy * s} s={s} n={n} w={w} /> })}</g>}
      {[-1, 1].map((z) => <rect key={z} x={x + (z < 0 ? -G - KR : G) * s - (z > 0 && G < 0.03 ? 1.5 : 0)} y={y - (h / 2) * s} width={KR * s + (G < 0.03 ? 1.5 : 0)} height={h * s} fill={kol} />)}
    </Svg>
  )
}

// ───────────────────────── film ─────────────────────────

const pauza = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const LED = H.LED
  const tlo = (kol: string | null, c: Kadr) => (kol ? zalane(kol, c) : swiatlo(c))
  /** ile cm przejechały etykiety między a i b (dokładnie L, z rozpędem i hamowaniem) */
  const jazda = (t: number, a: number, b: number, L: number) => bieg(t, a, b, L / (b - a - 0.0135))
  /** wystaje najwyżej MAX cm, dalej taśma leżałaby na blacie */
  const MAX = 10.6
  /** dwie kreski na całą wysokość: g = pół przerwy, w = szerokość */
  const kresek = (g: number, w: number, y0 = -10, y1 = 1090): Pr[] => [[960 - g - w, y0, 960 - g, y1], [960 + g, y0, 960 + g + w, y1]]
  /** kreski uderzają o siebie w chwili z, odskakują na szerokość znaku pauzy i od w rozjeżdżają się poza kadr */
  const SZ = 330
  const zderz = (t: number, z: number, w: number) => (t < z ? lerp(1010, 0, k(t, z - 0.42, z, IN)) : 104 * k(t, z, z + 0.24, SPR) + 1100 * k(t, w, w + 0.32, IN))
  const stop = (z: number) => {
    B.dz('wysun', z - 0.28, 0.55)
    B.dz('uderzenie', z, 0.95)
    B.dz('klik', z + 0.02, 0.8)
  }

  // ═════ kamera i stan jednego długiego ujęcia: sceny 1–6 ═════
  const N0 = Math.max(1.35, T(1, 'zebra') + 1.05)
  const Z1 = T(1, 'nie') - 0.02 // staje wszystko
  const DR = Z1 + 0.5
  const MI = T(1, 'miga') - 0.05
  const P0 = T(1, 'dwa') - 0.08 // pierwszy z dwóch błysków
  const PA2 = P0 + BL + PRZ
  const FL = PA2 + BL + 0.02 // kreski rozlewają się na kadr
  const PA = Math.max(FL + 0.56, T(2, 'drukarka') + 0.04) // słowo PAUZA
  const WD = T(2, 'wydruki')
  const PW = WD - 0.22
  const CZE = T(2, 'czekają') + 0.06
  const ALE = T(2, 'ale') - 0.1
  const NC = T(3, 'wysuwu') + 0.12 // naciśnięcie
  const RU = Math.max(NC + 0.34, T(3, 'rusza') - 0.1)
  const DI4 = T(4, 'dioda') - 0.1
  const RO = T(4, 'równo') - 0.12
  const TP = T(4, 'to') - 0.05
  const OD = T(4, 'odbiera') - 0.1
  const PO = T(4, 'poczekaj') + 0.1 // dane doszły, etykieta wychodzi
  const nz = nazwaNaStart(B, MI + 0.2, { N: N0 })
  const Pst = kl(Z1, K.przod, { az: -4, el: 12, dm: 1.2, cel: [0, YG * 0.52, 2] })
  const blisko = (t: number, dm = 1, az = -10, dz = 0): Kl => kl(t, K.dioda, { az, dm: dm * 1.15, cel: [LED[0] + 0.5, LED[1], LED[2] - 0.9 + dz] })
  const KWE = { az: -2, el: 8, dm: 1.0, cel: [0, YG * 0.5, 2] as V3 }
  const PNL = { cel: [K.panel.cel[0], K.panel.cel[1], K.panel.cel[2] - 0.6] as V3 }
  const k1: Kl[] = [...nz.kad, Pst, { ...Pst, t: DR, az: -2.5, d: Pst.d * 0.96 }]
  const st1 = lot(Z1, k1, { dryf: 0 })
  const k2: Kl[] = [
    { ...Pst, t: DR },
    blisko(MI + 0.1, 1.05),
    blisko(FL + 0.3, 0.88, -4),
  ]
  const PEL = FL + 0.2 // cały kadr zielony, pod spodem zmienia się ujęcie
  const k2b: Kl[] = [
    kl(PEL, K.przod, { az: -12, el: 10, dm: 1.5, cel: [0, YG * 0.7, 0] }),
    kl(PA + 0.02, K.przod, { az: -8, el: 9, dm: 1.42, cel: [0, YG * 0.7, 0] }),
    kl(PW + 0.05, K.przod, { az: -4, el: 8, dm: 1.37, cel: [0, YG * 0.69, 0] }),
    kl(CZE, K.przod, KWE),
    kl(ALE, K.przod, { ...KWE, az: 1, dm: 0.96 }),
    kl(ALE + 0.6, K.przod, { ...KWE, az: -8, el: 16, dm: 0.84, cel: [0, YG * 0.4, 3] }),
    kl(s3 - 0.05, K.przod, { ...KWE, az: -12, el: 18, dm: 0.8, cel: [0, YG * 0.4, 3] }),
    kl(NC - 0.35, K.panel, { ...PNL, az: -10, dm: 0.9 }),
    kl(NC + 0.18, K.panel, { ...PNL, az: -7, dm: 0.86 }),
    kl(RU + 0.6, K.przod, { ...KWE, az: 6, el: 15, dm: 0.96, cel: [0, YG * 0.44, 3] }),
    kl(s4 - 0.05, K.przod, { ...KWE, az: 10, el: 17, dm: 0.92, cel: [0, YG * 0.44, 3] }),
    blisko(DI4 + 0.55, 1.05, 8, -0.5),
    blisko(OD - 0.35, 0.92, 2, -0.5),
    kl(OD + 0.42, K.przod, { ...KWE, az: 6, el: 11, dm: 1.18, cel: [0, YG * 0.5, 2] }),
    kl(PO, K.przod, { ...KWE, az: 2, el: 11, dm: 1.12, cel: [0, YG * 0.5, 2] }),
    kl(s5 + 0.1, K.przod, { ...KWE, az: -2, el: 12, dm: 1.12, cel: [0, YG * 0.47, 2] }),
    kl(s6, K.przod, { ...KWE, az: 2, el: 12, dm: 1.06, cel: [0, YG * 0.47, 2] }),
    kl(s7, K.przod, { ...KWE, az: 6, el: 15, dm: 0.98, cel: [0, YG * 0.42, 3] }),
  ]
  // scena 6: dwa razy wychodzi etykieta i drukarka staje
  const SP = T(6, 'sprawdź')
  const KR6 = Math.min(1.05, (SP - 0.1 - (s6 + 0.12)) / 2)
  const D6 = [0, 1].map((i) => s6 + 0.12 + i * KR6)
  const Z6 = D6.map((a) => a + 0.46)
  const BR = SP - 0.02 // kreski zjeżdżają się ostatni raz, między nimi otwiera się komputer
  const kdA = (t: number): Kadr => (t < Z1 ? lot(t, k1, { dryf: 0 }) : t < DR ? st1 : t < PEL ? lot(t, k2, { dryf: 0 }) : lot(t, k2b, { dryf: 0 }))
  const p3 = 2 * SKOK
  const pos = (t: number) => (t < Z1 ? lerp(0.6, SKOK, k(t, 0.02, Z1, (x) => x)) : SKOK + jazda(t, RU, s4 + 0.15, p3) + jazda(t, PO, PO + 0.6, SKOK) + D6.reduce((s, a, i) => s + jazda(t, a, Z6[i], SKOK), 0))
  /** gotowe etykiety są odrywane, gdy kamera patrzy na samą diodę */
  const CI = (DI4 + 0.55 + OD) / 2
  const oderw = (t: number) => (t < CI ? 0 : 3 * SKOK - 0.4)
  const rP = pary(P0)
  const rP5 = pary(s5 + 0.2)
  const rR = rowno(RO)
  const swA = (t: number) => {
    if (t < Z1) return 1
    if (t < NC + 0.1) return blask(rP, t)
    if (t < DI4 + 0.2) return 1
    if (t < PO) return blask(rR, t)
    if (t < s5 + 0.2) return 1
    if (t < D6[0]) return blask(rP5, t)
    for (let i = 0; i < 2; i++) if (t >= D6[i] && t < Z6[i]) return 1
    return blask(pary(Z6[0] + 0.02), t)
  }
  const pA = (kol: string | null, o: { slowo?: boolean; nazwa?: boolean } = {}): Poza => (d, t) => {
    const c = kdA(t)
    led(d, 'g', swA(t))
    d.wcisnij('feed', wcis(t, NC))
    const p = pos(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.max(0.4, Math.min(MAX, p - oderw(t))), druk: 'druk' })
    // słowo dopiero, gdy kreski już się rozsunęły, i znika, zanim ruszą z powrotem: żadna litera nie jest ucięta ani sklejona z kreską
    if (o.slowo) w2(d, c, k(t, PA + 0.15, PA + 0.29) * (1 - k(t, PW - 0.13, PW + 0.01)), TUSZ)
    if (o.nazwa) nz.rys(d, c, t)
    return { kadr: c, ust: tlo(kol, c) }
  }
  const [pAb, pAz] = [pA(null, { nazwa: true }), pA(ZIEL)]
  B.ujecie({ od: 0, doo: BR + 0.6, poza: pAb })

  // ═════ 1. Drukuje; kreski zjeżdżają się i wszystko staje; dioda: dwa błyski rysują dwie kreski, kreski zalewają kadr ═════
  B.ujecie({ od: Z1 - 0.42, doo: DR + 0.34, sc: (t) => sciezka(kresek(zderz(t, Z1, DR), SZ, 36, 1044)), poza: pAz })
  // dwa błyski = dwie pełne kreski z obu stron diody; domykają kadr i otwierają się od środka na drukarkę na zielonym tle
  const KS = 170
  const GP = 118
  B.N.push({ od: P0, doo: PEL + 0.42, el: (t, c) => {
    const [px, py] = t < PEL ? naEkran(c, LED) : [960, 540]
    const u = k(t, FL, PEL - 0.02, IN)
    const G = t < PEL ? lerp(GP, -2, k(t, FL + 0.04, PEL - 0.02, IN)) : 1000 * k(t, PEL + 0.03, PEL + 0.4, IO)
    const [l, p] = [k(t, P0, P0 + 0.2, OUT), k(t, PA2, PA2 + 0.2, OUT)]
    const [x0, x1] = t < PEL ? [lerp(px - GP - KS, -30, u), lerp(px + GP + KS, 1950, u)] : [-30, 1950]
    return <Svg><path d={sciezka([[x0, lerp(py, -30, l), px - G, lerp(py, 1110, l)], [px + G, lerp(py, -30, p), x1, lerp(py, 1110, p)]])} fill={ZIEL} /></Svg>
  } })
  const GA = NC + 0.12 // pauza znika
  const OL0: Pr = [-60, -30, -20, 1110]
  const OP0: Pr = [1940, -30, 1980, 1110]
  const splyw = (a: number, dl: number) => (t: number) => {
    if (t <= a) return null
    if (t >= a + dl) return NIC
    const u = k(t, a, a + dl, IO)
    return sciezka([mieszP([-30, -30, 962, 1110], OL0, u), mieszP([958, -30, 1950, 1110], OP0, u)])
  }
  B.ujecie({ od: PEL, doo: GA + 0.6, sc: (t) => (t < GA ? null : splyw(GA, 0.46)(t)), poza: pAz })
  B.napis('dwa błyski', P0 + 0.02, FL + 0.02)
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.1, 0.45, { dl: Z1 - 0.1 })
  B.dz('szum', nz.N + 0.2, 0.35)
  stop(Z1)
  B.dz('szum', DR + 0.25, 0.5)
  B.dz('lampka', MI + 0.2, 0.7)
  B.dz('lampka', P0, 1)
  B.dz('lampka', PA2, 1)
  B.dz('wysun', P0 + 0.1, 0.5)
  B.dz('wysun', PA2 + 0.1, 0.5)
  B.dz('uderzenie', PEL - 0.02, 1)
  B.dz('szum', PEL + 0.15, 0.5)

  // ═════ 2. PAUZA między dwiema kreskami; wydruki stoją w środku; z przodu nic nie wychodzi ═════
  const w2 = haslo({ tx: 'PAUZA', ref: lot(PA + 0.6, k2b, { dryf: 0 }), szer: 0.52 })
  const slW = (t: number) => (t < PW ? 640 * k(t, PA, PA + 0.34, OUT) : 640 * (1 - k(t, PW, PW + 0.24, IN)))
  const kr2 = (t: number): Pr[] => {
    const g = slW(t)
    const w = 88 * k(t, PA - 0.02, PA + 0.1) * (1 - k(t, PW + 0.18, PW + 0.26))
    return [[960 - g - w, 74, 960 - g, 392], [960 + g, 74, 960 + g + w, 392]]
  }
  B.ujecie({ od: PA, doo: PW + 0.26, sc: (t) => sciezka([[960 - slW(t), -10, 960 + slW(t), 1090]]), poza: pA(ZIEL, { slowo: true }) })
  B.ujecie({ od: PA - 0.02, doo: PW + 0.26, sc: (t) => sciezka(kr2(t)), poza: pA(TUSZ) })
  const KOL: V3 = [0, H.WYL[1] + (YG - H.WYL[1]) * (H.t ? 0.5 : 0.45), H.WYL[2] - 0.6]
  const SK = ((YG - H.WYL[1]) * (H.t ? 0.86 : 0.78)) / HK
  const kolejka = (od: number, doo: number, q: (t: number) => Kolejka) =>
    B.N.push({ od, doo, poza: pAb, el: (t, c) => {
      const [x, y] = naEkran(c, KOL)
      return <Okienko id={`kol${Math.round(od * 100)}`} x={x} y={y} s={((naEkran(c, [KOL[0] + 3, KOL[1], KOL[2]])[0] - x) / 3) * SK} q={q(t)} kol="#FFFFFF" />
    } })
  const F2 = 4.5 + 9 * (CZE - (PW + 0.3))
  const ZN2 = s3 - 0.08
  kolejka(PW + 0.02, ZN2 + 0.3, (t) => {
    const otw = 3.9 * k(t, PW + 0.3, WD + 0.28, OUT)
    const stoi = k(t, CZE - 0.12, CZE, IN)
    return { g: (otw - 0.72 * stoi * (otw / 3.9)) * (1 - k(t, ZN2, ZN2 + 0.18, IN)), h: HK * k(t, PW + 0.2, PW + 0.4, OUT) * (1 - k(t, ZN2 + 0.12, ZN2 + 0.28, IN)), f: 4.5 + 9 * Math.max(0, Math.min(t, CZE) - (PW + 0.3)) }
  })
  B.napis('wydruki czekają w środku', CZE - 0.1, ALE - 0.02, { y: 46, rozm: 60 })
  B.napis('nic nie wychodzi', T(2, 'nic') - 0.04, s3 - 0.02, { x: 1590, y: 940, rozm: 60 })
  B.dz('uderzenie', PA + 0.12, 0.9)
  B.dz('wysun', PW + 0.1, 0.5)
  B.dz('uderzenie', CZE, 0.8)
  B.dz('klik', CZE + 0.02, 0.7)
  B.dz('szum', ALE + 0.2, 0.35)

  // ═════ 3. Jedno naciśnięcie przycisku wysuwu: zieleń się rozstępuje, drukarka rusza ═════
  B.napis('naciśnij raz', T(3, 'naciśnij') - 0.02, NC + 0.1)
  B.podpis('przycisk wysuwu', H.GUZ.feed, T(3, 'przycisk') - 0.06, NC + 0.1, 130, 230)
  B.R.push({ i: 'feed', od: NC - 0.04, doo: NC + 0.22 })
  B.N.push({ od: NC, doo: NC + 0.7, el: (t, c) => { const [x, y] = naEkran(c, LED); return <Svg>{[0, 0.12].map((o) => { const u = k(t, NC + 0.1 + o, NC + 0.66, OUT); return <circle key={o} cx={x} cy={y} r={lerp(20, 210, u)} fill="none" stroke="#FFFFFF" strokeWidth={16 * (1 - u)} opacity={t < NC + 0.1 + o ? 0 : 1} /> })}</Svg> } })
  kolejka(RU + 0.16, s4 + 0.2, (t) => ({
    g: 3.2 * k(t, RU + 0.24, RU + 0.5, OUT) * (1 - k(t, s4 - 0.1, s4 + 0.08, IN)),
    h: HK * k(t, RU + 0.16, RU + 0.34, OUT) * (1 - k(t, s4 + 0.02, s4 + 0.18, IN)),
    f: F2 + (jazda(t, RU, s4 + 0.15, p3) / SKOK) * KARTA,
  }))
  B.napis('drukarka rusza dalej', T(3, 'drukarka') + 0.1, s4 - 0.1, { y: 46, rozm: 60 })
  B.dz('szum', s3 + 0.1, 0.4)
  B.dz('dotyk', NC, 1)
  B.dz('klik', NC + 0.02, 0.9)
  B.dz('lampka', NC + 0.12, 0.8)
  B.dz('wysun', GA + 0.2, 0.7)
  B.dz('druk', RU + 0.02, 0.5, { dl: s4 - RU + 0.1 })

  // ═════ 4. Dwa ślady światła obok siebie: pary i równe kreski; równe kreski wpadają do drukarki jak dane ═════
  const SL4 = Math.max(s4 + 0.3, DI4 + 0.3)
  B.N.push({ od: SL4, doo: OD - 0.06, el: (t) => <Slad t={t} od={SL4} doo={OD - 0.06} W={[{ tx: 'odbiór danych', R: rR, od: SL4 }, { tx: 'pauza', R: pary(RO), od: TP, blady: TP + 0.9 }]} /> })
  // strumień danych: równe kreski za drukarką, z lewej do środka
  const VD = 1300
  const ST = OD - 0.32
  const pas = (t: number): Pr[] => {
    const L: Pr[] = []
    for (let i = 0; i < 16; i++) {
      const x = -130 - i * 250
      if (x + VD * (PO + 0.08 - ST) < 960) break // tylko kreski, które zdążą wjechać przed wydrukiem
      const a = x + VD * (t - ST)
      if (a < 960) L.push([a, 330, Math.min(960, a + 125), 830])
    }
    return L
  }
  B.ujecie({ od: ST, doo: PO + 0.3, sc: (t) => sciezka(pas(t)), poza: pAz })
  B.napis('to nie pauza', T(4, 'nie') - 0.04, OD - 0.27, { y: 346 }) // schodzi, zanim kamera ruszy, inaczej wjechałby na logo i diodę
  B.napis('drukarka odbiera dane', OD - 0.02, T(4, 'więc') - 0.05)
  B.napis('poczekaj na wydruk', T(4, 'poczekaj') - 0.06, s5 - 0.08)
  B.dz('szum', s4 + 0.1, 0.4)
  B.dz('lampka', RO, 0.8)
  B.dz('lampka', RO + 0.8, 0.6)
  B.dz('wysun', TP + 0.1, 0.4)
  B.dz('szum', OD + 0.1, 0.5)
  for (let i = 0; i < 4; i++) if (ST + 0.72 + i * 0.19 < PO) B.dz('klik', ST + 0.72 + i * 0.19, 0.4)
  B.dz('druk', PO, 0.45, { dl: 0.6 })

  // ═════ 5. Dwie kreski = dwie przyczyny: polecenie z programu i błąd drukarki ═════
  const OL: Pr = [130, 230, 640, 1000]
  const OP: Pr = [1280, 230, 1790, 1000]
  const A5 = T(5, 'pauza') - 0.1
  const PRG = T(5, 'polecenie') - 0.06
  const BLA = T(5, 'błąd') - 0.12
  const WY5 = s6 - 0.3
  const wL = (t: number): Pr => { const x = -700 * (1 - k(t, PRG - 0.3, PRG + 0.06, OUT)) - 760 * k(t, WY5, WY5 + 0.3, IN); return [OL[0] + x, OL[1], OL[2] + x, OL[3]] }
  const wP = (t: number): Pr => { const x = 700 * (1 - k(t, BLA - 0.3, BLA + 0.06, OUT)) + 760 * k(t, WY5, WY5 + 0.3, IN); return [OP[0] + x, OP[1], OP[2] + x, OP[3]] }
  // znak pauzy za drukarką: rośnie z diody w rytmie dwóch błysków
  const zn5 = (t: number): Pr[] => {
    const [x, y] = [960, 560]
    const o = k(t, PRG - 0.3, PRG + 0.1, IN)
    const [l, p] = [k(t, A5, A5 + 0.22, OUT), k(t, A5 + 0.3, A5 + 0.52, OUT)]
    const w = 210
    return [[x - 330 - w - 900 * o, y - 480 * l, x - 330 - 900 * o, y + 480 * l], [x + 330 + 900 * o, y - 480 * p, x + 330 + w + 900 * o, y + 480 * p]]
  }
  B.ujecie({ od: A5, doo: PRG + 0.12, sc: (t) => sciezka(zn5(t)), poza: pAz })
  B.N.push({ od: PRG - 0.3, doo: s6 + 0.05, el: (t) => {
    const [a, b, c, d] = wL(t)
    const n = Math.floor(clamp01((t - PRG - 0.04) / 0.36) * 3.001)
    const m = (a + c) / 2
    return (
      <Svg>
        <rect x={a} y={b} width={c - a} height={d - b} fill={TUSZ} stroke="#FFFFFF" strokeWidth={14} />
        <text x={m - 182} y={(b + d) / 2 + 66} fontSize={202} fontWeight={700} fontFamily="Menlo, 'Courier New', monospace" fill="#FFFFFF" xmlSpace="preserve">{'~PP'.slice(0, n)}</text>
        {n < 3 && <rect x={m - 182 + n * 121.6 + 10} y={(b + d) / 2 + 90} width={96} height={16} fill={ZOLTE} />}
      </Svg>
    )
  } })
  {
    const kam = [kl(BLA - 0.3, K.dioda, { az: 10, dm: 1.0, cel: LED }), kl(s6, K.dioda, { az: 2, dm: 0.86, cel: LED })]
    const poza: Poza = (d, t) => {
      led(d, 'r', bl(t, BLA))
      const [a, b, c1, d1] = wP(t)
      const c = wBok(lot(t, kam, { dryf: 0 }), ((a + c1) / 2 - 960) / 1920)
      return { kadr: { ...c, dy: ((b + d1) / 2 - 540) / 1080 }, ust: swiatlo(c) }
    }
    B.ujecie({ od: BLA - 0.3, doo: s6 + 0.05, poza, sc: (t) => sciezka([wP(t)]) })
    B.N.push({ od: BLA - 0.3, doo: s6 + 0.05, el: (t) => <Svg><path d={sciezka([wP(t)])} fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinejoin="round" /></Svg> })
  }
  B.napis('polecenie z programu', PRG, WY5 - 0.02, { x: (OL[0] + OL[2]) / 2, y: 118, rozm: 54 })
  B.napis('błąd drukarki', BLA, WY5 - 0.02, { x: (OP[0] + OP[2]) / 2, y: 118, rozm: 54 })
  B.dz('uderzenie', A5 + 0.1, 0.7)
  B.dz('uderzenie', A5 + 0.4, 0.7)
  B.dz('wysun', PRG - 0.1, 0.6)
  for (let i = 0; i < 3; i++) B.dz('guziki', PRG + 0.16 + i * 0.12, 0.6)
  B.dz('wysun', BLA - 0.1, 0.6)
  B.dz('lampka', BLA + 0.06, 0.8)
  B.dz('wysun', WY5 + 0.1, 0.5)

  // ═════ 6. Po każdej etykiecie stop; prawdziwe okno sterownika: pole Pause ═════
  Z6.forEach((z, i) => {
    const w = i === 0 ? z + 0.22 : BR - 0.12
    B.ujecie({ od: z - 0.42, doo: Math.min(w + 0.34, i ? BR + 0.02 : 1e9), sc: (t) => sciezka(kresek(zderz(t, z, w), SZ, 36, 1044)), poza: pAz })
    B.dz('druk', D6[i], 0.5, { dl: 0.46 })
    stop(z)
  })
  B.napis('stop po każdej etykiecie', D6[0] + 0.1, BR - 0.1, { y: 46, rozm: 60 })
  /** przejście: dwie kreski schodzą się na środku, a gdy się rozjeżdżają, między nimi jest nowe miejsce */
  const brama = (a: number, poza: Poza, doo?: number) => {
    const Z = a + 0.24
    const g = (t: number) => 1010 * k(t, Z + 0.02, Z + 0.44, IO)
    const w = (t: number) => 330 * k(t, a, Z, IN) + 260 * k(t, Z, Z + 0.3, OUT)
    B.ujecie({ od: Z, doo, poza, sc: (t) => (t > Z + 0.46 ? null : sciezka([[960 - g(t), -10, 960 + g(t), 1090]])) })
    B.N.push({ od: a, doo: Z + 0.5, el: (t) => {
      const z = lerp(1010, 0, k(t, a, Z, IN)) // przed zderzeniem
      return <Svg><path d={sciezka(t < Z ? kresek(z, 330) : kresek(g(t) - 1, w(t)))} fill={ZIEL} /></Svg>
    } })
    B.dz('uderzenie', Z, 0.8)
    B.dz('wysun', Z + 0.2, 0.5)
    return Z
  }
  const M = monitorOkien([-46, 0, -4], 0)
  const PAUZA: [number, number, number, number] = [882, 957, 1357, 1015]
  const okD = { GK420d: 'druk-gk420d', GK420t: 'druk-gk420t', GC420d: 'druk-gc420d', GC420t: 'druk-gc420t' }[H.w]
  const okL = { GK420d: 'drukarki-ok-gk420d', GK420t: 'drukarki-ok-gk420t', GC420d: 'drukarki-ok-gc420d', GC420t: 'drukarki-ok-gc420t' }[H.w]
  const NP = T(6, 'pauza') - 0.06
  const kM: Kl[] = [
    M.kam(BR, 900, 70, { az: 9 }),
    M.kam(NP - 0.05, 860, 50, { az: 4 }),
    M.kam(NP + 0.7, 800, 38, { az: 1, cel: [M.p(800, 540)[0], 24.4, M.p(800, 540)[2]] }),
    M.kam(s7 + 0.3, 800, 35, { az: -3, cel: [M.p(800, 540)[0], 24.2, M.p(800, 540)[2]] }),
  ]
  const pM: Poza = (d, t) => {
    d.dod.pokazMonitor([-46, 0, -4], 0, { warstwy: [warstwa(okD, DRUK), ...(H.t ? [] : [warstwa('druk-termiczny', DRUK)])] })
    const c = lot(t, kM, { dryf: 0.4 })
    return { kadr: c, ust: swiatlo(c, { cienCel: [-46, 20, 0] }) }
  }
  const ZM = brama(BR, pM, s7 + 0.6)
  B.N.push({ od: NP, doo: s7 + 0.1, poza: pM, el: (t, c) => <Obwod t={t} od={NP} doo={s7 + 0.1} kadr={c} P={M.rogi(DRUK, PAUZA)} kol={ZOLTE} ods={9} /> })
  B.napis('ustawienia druku', ZM + 0.4, NP - 0.06)
  B.podpis('pauza wyłączona', M.srodek(DRUK, [PAUZA[2] - 30, PAUZA[1], PAUZA[2] + 10, PAUZA[3]]), T(6, 'nie') + 0.02, s7 - 0.3, 230, 180)
  B.dz('klik', NP + 0.1, 0.7)

  // ═════ 7. Kolejka na komputerze: kreski zgniatają stare wydruki; potem włącznik z tyłu ═════
  const USU = T(7, 'usuń')
  const ZGN = Math.max(USU + 0.62, T(7, 'kolejki') + 0.1)
  const WYL7 = T(7, 'wyłącz') + 0.12
  const WL7 = T(7, 'włącz') + 0.12
  const POT = T(7, 'potem') - 0.2
  const uM = jednostki(DRUKARKI, [1050, 380, 1540, 470])
  const kL: Kl[] = [
    M.kam(s7 - 0.3, 920, 74, { az: -8 }),
    M.kam(USU, 940, 66, { az: -3 }),
    M.kam(POT + 0.4, 960, 62, { az: 4 }),
  ]
  const pL: Poza = (d, t) => {
    d.dod.pokazMonitor([-46, 0, -4], 0, { warstwy: [warstwa(okL, DRUKARKI)] })
    const c = lot(t, kL, { dryf: 0.4 })
    return { kadr: c, ust: swiatlo(c, { cienCel: [-46, 20, 0] }) }
  }
  brama(s7 - 0.26, pL, POT + 0.6)
  const KO = s7 + 0.62 // klik w „See what's printing”
  const pKO = M.p(uM[0], uM[1])
  B.N.push({ od: s7 + 0.2, doo: KO + 0.4, poza: pL, el: (t, c) => <Kursor t={t} od={s7 + 0.2} doo={KO + 0.4} kadr={c} p={[pKO[0] + lerp(7, 0.6, k(t, s7 + 0.22, KO - 0.08, IO)), pKO[1] - lerp(8, 0.5, k(t, s7 + 0.22, KO - 0.08, IO)), pKO[2]]} klik={[KO]} /> })
  const KZN = Math.min(POT - 0.02, ZGN + 0.4)
  B.N.push({ od: KO, doo: KZN + 0.24, poza: pL, el: (t, c) => {
    const zg = k(t, ZGN - 0.18, ZGN, IN)
    const [x, y] = naEkran(c, M.p(1160, 745))
    const s = (naEkran(c, M.p(1260, 745))[0] - x) / 2.2
    return <Okienko id="kolPC" x={x} y={y} s={s} q={{ g: 4.4 * k(t, KO + 0.12, KO + 0.42, OUT) * (1 - zg), h: HK * 1.06 * k(t, KO, KO + 0.22, OUT) * (1 - k(t, KZN, KZN + 0.22, IN)), f: HK * 1.06 + 0.1, w: 1 - zg, karty: t < ZGN + 0.02 }} kol={ZIEL} />
  } })
  B.napis('stare wydruki w kolejce', T(7, 'starych') - 0.02, USU - 0.08)
  B.napis('usuń je w komputerze', USU - 0.02, POT - 0.04)
  B.dz('klik', KO, 0.8)
  B.dz('wysun', KO + 0.2, 0.5)
  B.dz('marszcz', ZGN - 0.02, 0.6)
  B.dz('uderzenie', ZGN, 1)
  const WLA = H.ZL.wlacznik
  const kT: Kl[] = [
    kl(POT, K.tyl, { az: 172, el: 16, dm: 0.95 }),
    kl(WYL7 - 0.3, K.wlacznik, { az: 164, dm: 1.0 }),
    kl(WL7 + 0.1, K.wlacznik, { az: 158, dm: 0.88 }),
    kl(s8 + 0.4, K.wlacznik, { az: 154, dm: 0.92 }),
  ]
  const wl7 = (t: number) => 1 - k(t, WYL7 - 0.05, WYL7 + 0.04, IN) + k(t, WL7 - 0.05, WL7 + 0.04, IN)
  brama(POT, (d, t) => {
    const c = lot(t, kT)
    d.wlacznik(wl7(t))
    d.zasilanie(1)
    d.usb(1)
    d.barwiaca({})
    d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste' })
    return { kadr: c, ust: swiatlo(c) }
  }, s8 + 0.6)
  B.podpis('wyłącz', WLA, WYL7 - 0.12, WL7 - 0.2, -330, -190)
  B.podpis('włącz', WLA, WL7 - 0.14, s8 - 0.1, -330, -190)
  B.dz('przelacznik', WYL7, 0.9)
  B.dz('przelacznik', WL7, 0.9)

  // ═════ 8. Zielona bez przerwy: kreski zamykają przerwę, GOTOWE ═════
  const MOC = s8 + 0.6
  const ZI = MOC - 0.34
  const DRK = T(8, 'drukuj') - 0.06
  const Z9 = T(9, 'wraca') + 0.1
  const LT9 = Z9 + 0.62
  const PRZ9 = T(9, 'przycisk') - 0.06
  const ELE = T(9, 'elektronika') - 0.02
  const zgl = T(9, 'zgłoś')
  const k8: Kl[] = [
    blisko(s8 - 0.2, 1.25, -14),
    blisko(ZI + 0.04, 1.0, -8),
    kl(MOC + 0.18, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(s9 - 0.1, K.przod, { az: -4, el: 8, dm: 1.38, cel: [0, YG * 0.7, 0] }),
    kl(s9 + 0.45, K.przod, { az: -5, el: 13, dm: 1.16, cel: [0, YG * 0.52, 2] }),
    kl(Z9 + 0.02, K.przod, { az: -3, el: 13, dm: 1.12, cel: [0, YG * 0.52, 2] }),
  ]
  const st9 = lot(Z9, k8, { dryf: 0 })
  const k9: Kl[] = [
    kl(LT9, K.przod, { az: -3, el: 13, dm: 1.12, cel: [0, YG * 0.52, 2] }),
    kl(PRZ9 + 0.2, K.panel, { ...PNL, az: -12, dm: 1.12 }),
    kl(ELE - 0.1, K.panel, { ...PNL, az: -18, dm: 1.2 }),
    kl(ELE + 0.5, K.calosc, { az: -46, el: 24, dm: 1.12, cel: [0, YG * 0.5, 0] }),
    kl(zgl + 0.2, K.calosc, { az: -52, el: 22, dm: 1.08, cel: [0, YG * 0.5, 0] }),
  ]
  const kd8 = (t: number) => (t < Z9 ? lot(t, k8, { dryf: 0 }) : t < LT9 ? st9 : lot(t, k9, { dryf: 0 }))
  const n8 = Math.max(1, Math.round((Z9 - DRK) * 9 / SKOK))
  const pos8 = (t: number) => 0.6 + jazda(t, DRK, Z9, n8 * SKOK - 0.2)
  const p8 = (kol: string | null, slowo = false): Poza => (d, t) => {
    const c = kd8(t)
    // po włączeniu dioda jest żółta, potem zielona
    if (t < ZI - 0.03) led(d, 'y')
    else led(d, 'g', t < Z9 ? 1 : blask(pary(Z9 + 0.04), t))
    const p = pos8(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(MAX, p), druk: t < DRK ? 'puste' : 'druk' })
    if (slowo && t > ZI + 0.46) w8(d, c, k(t, ZI + 0.46, ZI + 0.56) * (1 - k(t, s9 - 0.42, s9 - 0.3)), '#FFFFFF') // dopiero gdy białe kreski zejdą z kadru
    return { kadr: c, ust: tlo(kol, c) }
  }
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.3, k8, { dryf: 0 }), szer: 0.74 })
  const [p8b, p8z] = [p8(null), p8(ZIEL)]
  B.ujecie({ od: s8 - 0.06, krag: { p: WLA, dl: 0.34 }, poza: p8b })
  const zal8 = (t: number) => {
    if (t <= ZI) return NIC
    if (t >= ZI + 0.4) return null
    const [px] = naEkran(kd8(t), LED)
    const v = k(t, ZI, ZI + 0.16, OUT)
    const u = k(t, ZI + 0.04, ZI + 0.36, IO)
    const g = 60 * (1 - k(t, ZI + 0.2, ZI + 0.4, IO))
    const x0 = Math.max(200, Math.min(1720, px))
    return sciezka([[lerp(x0 - 200, -30, u), 540 - 580 * v, x0 - g, 540 + 580 * v], [x0 + g, 540 - 580 * v, lerp(x0 + 200, 1950, u), 540 + 580 * v]])
  }
  const KON8 = s9 - 0.06
  B.ujecie({ od: ZI, doo: KON8 + 0.5, poza: p8z, sc: (t) => (t < KON8 ? zal8(t) : splyw(KON8, 0.46)(t)) })
  const slW8 = (t: number) => 960 * k(t, MOC, MOC + 0.34, OUT) * (1 - k(t, s9 - 0.3, s9 - 0.06, IN))
  B.ujecie({ od: MOC, doo: s9 - 0.04, poza: p8(ZIEL, true), sc: (t) => sciezka([[960 - slW8(t), -10, 960 + slW8(t), 1090]]) })
  B.ujecie({ od: MOC, doo: MOC + 0.36, poza: p8('#FFFFFF'), sc: (t) => sciezka([[960 - slW8(t) - 60, -10, 960 - slW8(t), 1090], [960 + slW8(t), -10, 960 + slW8(t) + 60, 1090]]) })
  B.dz('lampka', s8 + 0.06, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', DRK, 0.5, { dl: Z9 - DRK })

  // ═════ 9. Pauza wraca bez naciśnięcia: kreski zderzają się same; przycisk, elektronika; plansza serwisu ═════
  B.ujecie({ od: Z9 - 0.42, doo: LT9 + 0.34, sc: (t) => sciezka(kresek(zderz(t, Z9, LT9), SZ, 36, 1044)), poza: p8z })
  B.napis('pauza bez powodu', Z9 + 0.06, LT9 + 0.1)
  B.podpis('przycisk', H.GUZ.feed, PRZ9 + 0.04, ELE - 0.12, 200, 230)
  B.podpis('elektronika', [-H.X, 3.4, -3], ELE + 0.1, zgl - 0.14, -230, 210)
  B.napis('możliwe uszkodzenie', T(9, 'mogą') - 0.02, zgl - 0.14)
  stop(Z9)
  B.dz('lampka', Z9 + 0.06, 0.8)
  B.dz('szum', LT9 + 0.2, 0.4)
  B.dz('klik', PRZ9 + 0.06, 0.5)
  B.dz('klik', ELE + 0.12, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: LED })
  return q
}

export const Gk420dPauza = utworzFilm('GK420d', pauza, ['druk-gk420d', 'druk-termiczny', 'drukarki-ok-gk420d'])
export const Gk420tPauza = utworzFilm('GK420t', pauza, ['druk-gk420t', 'drukarki-ok-gk420t'])
export const Gc420dPauza = utworzFilm('GC420d', pauza, ['druk-gc420d', 'druk-termiczny', 'drukarki-ok-gc420d'])
export const Gc420tPauza = utworzFilm('GC420t', pauza, ['druk-gc420t', 'drukarki-ok-gc420t'])
