import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { DROGA, ET_X, POKR_X, SCIANA, SKOK, SZER_W, tor, type Drukarka, type Rodzaj } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, cien, haslo, miesz, odlec, oknoSlowa, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// „Etykiety uciekają na bok” na ZT411 i ZT421 (port filmu ZT231): prowadnica, odrywanie, docisk głowicy dwoma żółtymi pokrętłami.
// Motyw: ucieczka w bok. Cały kadr zjeżdża w tę stronę, w którą uciekają etykiety; na końcu wszystko staje na osi.
// „Lewa” krawędź etykiet (patrząc od przodu) to ta przy ściance komory: tam stoi wewnętrzne pokrętło, zewnętrzne jest bliżej drzwi.
// Pokrętła startują z ustawienia z instrukcji dla naszych etykiet: ZT411 (51 mm) 3 i 1, ZT421 (szerokie) 3 i 2; jedna pozycja = 0,5 na skali.

/** przejście: cały obraz wyjeżdża w stronę kier (−1 = w lewo), a następna scena wjeżdża za nim */
type Zjazd = { a: number; kier: -1 | 1; dl: number }
const DL = 0.46
const SZYB = Easing.bezier(0.6, 0, 0.18, 1)
const ile = (t: number, z: Zjazd) => k(t, z.a, z.a + z.dl, SZYB)
/** kadr sceny przesuwa się razem z obrazem: we = jak wjechała, wy = jak odjeżdża */
const wRuchu = (poza: Poza, we: Zjazd | null, wy: Zjazd | null): Poza => (d, t) => {
  const r = poza(d, t)
  const x = (we ? -we.kier * (1 - ile(t, we)) : 0) + (wy ? wy.kier * ile(t, wy) : 0)
  return Math.abs(x) < 1e-4 ? r : { ...r, kadr: wBok(r.kadr, x) }
}
/** odsłonięta część wjeżdżającej sceny; null = zajmuje już cały kadr */
const wjazd = (z: Zjazd): Ujecie['sc'] => (t) => {
  const X = 1920 * ile(t, z)
  if (X >= 1919.5) return null
  return z.kier < 0 ? `M${(1920 - X).toFixed(1)} 0H1920V1080H${(1920 - X).toFixed(1)}Z` : `M0 0H${X.toFixed(1)}V1080H0Z`
}

/** ta sama scena w innym kolorze, otwarta kołem z punktu p: żółte = etykiety uciekają, jasne = naprawione */
const zalej = (B: Budowa, od: number, p: V3, kol: string | null, poza: Poza, wy: Zjazd | null) =>
  B.ujecie({ od, krag: { p, dl: 0.34 }, poza: wRuchu((d, t) => { const r = poza(d, t); return kol ? { ...r, ust: zalane(kol, { cienR: r.ust.cienR, cienCel: r.ust.cienCel, podloga: r.ust.podloga }) } : r }, null, wy) })
const wKolorze = (kol: string, poza: Poza): Poza => (d, t) => { const r = poza(d, t); return { ...r, ust: zalane(kol, { cienR: r.ust.cienR, cienCel: r.ust.cienCel, podloga: r.ust.podloga }) } }

/** pas zbacza tym bardziej, im dalej od rolki: b = o ile cm na krawędzi odrywania */
const skos = (b: number) => (s: number) => b * Math.max(0, 1 + s / DROGA) ** 1.7
/** kolejne etykiety: każda to skok o jedną podziałkę w chwili a */
const skoki = (t: number, A: number[], dl = 0.32) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)
/** wartość, która w kolejnych chwilach przeskakuje na następną */
const schodki = (t: number, v0: number, K: [number, number][], dl = 0.3) => K.reduce((v, [a, b]) => lerp(v, b, k(t, a, a + dl, OUT)), v0)
/** punkt na torze uniesiony o h nad wierzch taśmy (po normalnej) */
const nadTorem = (s: number, ug: number, h: number): [number, number] => {
  const [z, y] = tor(s, ug)
  const [z2, y2] = tor(s + 0.05, ug)
  const L = Math.hypot(z2 - z, y2 - y) || 1
  return [z - (h * (y2 - y)) / L, y + (h * (z2 - z)) / L]
}
/** linia pomocnicza na torze etykiet: tu powinna iść ich krawędź (s0..s1 = odcinek toru) */
const linia = (d: Drukarka, i: number, s0: number, s1: number, x: number, kol: string, ug: number, gr = 0.1) => {
  if (s1 - s0 < 0.05) return
  const n = 70
  d.dod.wstega(i, Array.from({ length: n + 1 }, (_, j) => nadTorem(lerp(s0, s1, j / n), ug, 0.07)), x - gr / 2, gr, kol)
}
/** model nie zeruje obrotu głowicy w bok ani przesunięcia taśm: robi to ten film */
const ZEROWANE = new WeakSet<Drukarka>()
const przygotuj = (d: Drukarka) => {
  if (ZEROWANE.has(d)) return
  ZEROWANE.add(d)
  d.poZeruj.push(() => {
    d.glowica.rotation.y = d.glowica.rotation.z = 0
    d.tasma.g.position.set(0, 0, 0)
    d.wydruk.g.position.set(0, 0, 0)
  })
}
/** mechanizm ze ścianką, bez obudowy i taśmy barwiącej */
const wnetrze = (d: Drukarka) => {
  przygotuj(d)
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.kalka.visible = false
}
/** pokrętło pęcznieje w poprzek; grupa pokrętła ma początek w y = 0, więc skala w pionie uniosłaby je w górę */
const puls = (d: Drukarka, i: number, s: number) => d.pokretla[i].scale.set(s, 1, s)
const etyk = (d: Drukarka, p: number, wystaje: number, b: number, ug: number, druk: Rodzaj = 'druk') => d.etykiety({ posuw: p, wystaje, druk, ugiecie: ug, bokS: skos(b) })

/** strzałka: rysuje się od punktu 3D o (dx, dy) px */
const strzalka = (B: Budowa, od: number, doo: number, p: V3, x0: number, y0: number, dx: number, dy: number, kol: string) =>
  B.N.push({
    od: od - 0.02,
    doo: doo + 0.16,
    el: (t, c) => {
      const [x, y] = naEkran(c, p)
      const u = k(t, od, od + 0.3, OUT)
      const [ax, ay] = [x + x0, y + y0]
      const [bx, by] = [ax + dx * u, ay + dy * u]
      const L = Math.hypot(dx, dy)
      const [ex, ey] = [dx / L, dy / L]
      const g = 46 * k(t, od, od + 0.14)
      const dr = `M${ax} ${ay}L${bx} ${by}M${bx - ex * g - ey * g} ${by - ey * g + ex * g}L${bx} ${by}L${bx - ex * g + ey * g} ${by - ey * g - ex * g}`
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo, doo + 0.14, IN) }}>
          <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
          <path d={dr} fill="none" stroke={kol} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    },
  })
let miara: CanvasRenderingContext2D | null = null
const szerNapisu = (tx: string) => {
  miara ??= document.createElement('canvas').getContext('2d')!
  miara.font = `650 62px ${FONT}`
  miara.letterSpacing = `${-0.022 * 62}px`
  return miara.measureText(tx).width
}
/** napis na płytce, która rośnie: kolejne człony dochodzą na swoich słowach */
const czlony = (B: Budowa, g: [string, number][], doo: number) =>
  B.N.push({
    od: g[0][1] - 0.02,
    doo: doo + 0.16,
    el: (t) => {
      const we = k(t, g[0][1] - 0.02, g[0][1] + 0.2, OUT)
      const wy = k(t, doo, doo + 0.14, IN)
      return (
        <div style={{ position: 'absolute', left: 0, width: 1920, top: 80, display: 'flex', justifyContent: 'center', opacity: (1 - wy) * Math.min(1, we * 3), transform: `translateY(${(1 - we) * 18 - 14 * wy}px)` }}>
          <div style={{ display: 'flex', background: '#FFFFFF', borderRadius: 18, padding: '8px 30px 12px', fontSize: 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.2, color: TUSZ, whiteSpace: 'pre' }}>
            {g.map(([tx, od], i) => {
              const x = i ? k(t, od - 0.02, od + 0.24, OUT) : 1
              return <span key={tx} style={{ display: 'block', overflow: 'hidden', width: szerNapisu(tx) * x, opacity: i ? k(t, od + 0.02, od + 0.16) : 1 }}>{tx}</span>
            })}
          </div>
        </div>
      )
    },
  })

const bok = (B: Budowa): Koniec => {
  const { T, H } = B
  const { z421, W } = H
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  // ZT421: szersze etykiety (10,6 cm) i komora szersza o W; kadry ogólne odsuwają się o F, zbliżenia etykiet o E, pokręteł o KP
  const F = z421 ? 1.12 : 1
  const E = z421 ? 1.5 : 1
  const KP = z421 ? 1.28 : 1
  const SZ = SZER_W[H.w]
  const PRAWA = ET_X + SZ
  const SRX = ET_X + SZ / 2
  const KX = POKR_X[H.w]
  const XK = (KX[0] + KX[1]) / 2
  const P0: [number, number] = z421 ? [3, 2] : [3, 1]
  const azDo = (c: Kadr, i: number) => (Math.atan2(c.poz[0] - KX[i], c.poz[2] - 19.0) * 180) / Math.PI
  const naEt = (s: number, x: number, ug: number): V3 => {
    const [z, y] = tor(s, ug)
    return [x, y, z]
  }
  const XW0 = -2.0
  const XW1 = 10.4 + W
  const WALEK: V3 = [(XW0 + XW1) / 2, 16.0, 19.35]

  const zj = (s: number, kier: -1 | 1): Zjazd => ({ a: s - 0.24, kier, dl: DL })
  const Z2 = { ...zj(s2, -1), a: s2 - 0.16 }
  const Z3 = zj(s3, -1)
  const Z4 = zj(s4, 1)
  const Z5 = zj(s5, -1)
  const Z6 = zj(s6, 1)
  const Z7 = zj(s7, 1)
  const Z9 = zj(s9, -1)
  for (const z of [Z2, Z3, Z4, Z5, Z6, Z7, Z9]) B.dz('szum', z.a + 0.22, 0.5)

  // ═════ 1. Każda etykieta wychodzi bardziej w lewo, kadr jedzie za nimi ═════
  const uc = T(1, 'uciekają')
  const nb = T(1, 'bok')
  const TY = [0.04, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]
  const ZOL = uc - 0.1
  const k1: Kl[] = [
    { t: 0, az: 6, el: 56, d: 17 * E, cel: [SRX - 0.4, 15.2, 25.4], fov: 36 },
    { t: 0.95, az: 0, el: 50, d: 21 * E, cel: [SRX - 0.6, 15.2, 25.4], fov: 36 },
    { t: 1.45, az: -5, el: 32, d: 36 * E, cel: [SRX - 0.4, 16.2, 23.4], fov: 32 },
    { t: 2.1, az: -13, el: 16, d: 58 * F, cel: [SRX - 0.4, 18, 17], fov: 28 },
    { t: ZOL - 0.25, az: -14, el: 12, d: 64 * F, cel: [W / 2, 19, 14], fov: 28 },
    { t: ZOL + 0.22, az: -6, el: 6, d: 106 * F, cel: [W / 2, 22.6, 0], fov: 28 },
    { t: s2, az: -2, el: 6, d: 104 * F, cel: [W / 2, 22.6, 0], fov: 28 },
  ]
  const s1w = haslo({ tx: 'W BOK', ref: lot(nb, k1, { dryf: 0 }), szer: 0.56 })
  const p1: Poza = (d, t) => {
    przygotuj(d)
    const b = schodki(t, 0, TY.slice(1).map((a, i) => [a, [-0.3, -0.6, -0.72, -0.84, -0.96, -1.08, -1.16, -1.2][i]]))
    etyk(d, 12 + skoki(t, TY), 12.4 + 0.35 * impuls(t % 0.5, 0.05, 0.3), b, 0.62)
    linia(d, 0, 0.2, lerp(0.2, 12.2, k(t, 0.05, 0.6, OUT)), ET_X, CZERW, 0.62, lerp(0.13, 0.2, k(t, 1.2, 2)))
    const ucz = schodki(t, 0, [[1.5, 0.05], [2, 0.1], [2.5, 0.05], [3, 0.1], [3.5, 0], [4, -0.11]], 0.4)
    const c = wBok(lot(t, k1), ucz)
    s1w(d, c, oknoSlowa(t, ZOL + 0.28, Z2.a - 0.01), TUSZ)
    return { kadr: c, ust: t < ZOL - 1 ? jasno({ ...cien(c), klucz: lerp3(LEWE, PR, k(t, 1, 1.8)) }) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: wRuchu(p1, null, Z2) })
  B.ujecie({ od: ZOL, krag: { p: naEt(4, ET_X - 1.2, 0.62), dl: 0.36 }, poza: wRuchu((d, t) => { const r = p1(d, t); return { kadr: r.kadr, ust: zalane(ZOLTE, cien(r.kadr)) } }, null, Z2) })
  for (const a of TY) B.dz('druk', a, 0.32, { dl: 0.3 })
  for (const a of TY.slice(1, 4)) B.dz('klik', a + 0.28, 0.4)
  B.dz('szum', 1.5, 0.4)
  B.dz('uderzenie', ZOL + 0.3, 1)
  B.dz('klik', 4.04, 0.4)

  // ═════ 2. Prowadnica: pas ma luz, potem prowadnica tylko dotyka krawędzi ═════
  const pro = T(2, 'prowadnica')
  const dos = T(2, 'dosuń')
  const dot = T(2, 'dotykała')
  const kra = T(2, 'krawędzi')
  const k2: Kl[] = [
    { t: s2 - 0.3, az: 52, el: 20, d: 74 * F, cel: [2 + W / 2, 15.5, 5], fov: 28 },
    { t: pro - 0.1, az: 42, el: 30, d: 56 * F, cel: [3 + W / 2, 15, 8], fov: 28 },
    { t: pro + 0.5, az: 22, el: 46, d: 25, cel: [PRAWA + 0.4, 14, 11.6], fov: 28 },
    { t: dot - 0.2, az: 18, el: 48, d: 21, cel: [PRAWA + 0.2, 14, 11.8], fov: 28 },
    { t: dot + 0.2, az: 16, el: 46, d: 19.5, cel: [PRAWA, 14.1, 12], fov: 28 },
    { t: kra + 0.5, az: 30, el: 44, d: 34 * E, cel: [PRAWA - 1.6, 14.8, 13.5], fov: 28 },
    { t: s3 + 0.3, az: 24, el: 44, d: 38 * E, cel: [SRX + 0.6, 15, 14.5], fov: 28 },
  ]
  const ODJ = pro - 0.1
  const luz2 = (t: number) => 2.1 * (1 - 0.86 * k(t, dos, dos + 0.42, IO) - 0.14 * k(t, dos + 0.5, dot + 0.04, IO))
  const p2: Poza = (d, t) => {
    wnetrze(d)
    // głowica z belką odjeżdża w górę, bo zasłania prowadnicę
    d.odslon(k(t, ODJ, ODJ + 0.5, IN))
    const luz = luz2(t)
    // pas jeździ w luzie na boki; im mniej luzu, tym mniej
    const b = luz * (0.5 + 0.5 * Math.sin((t - s2) * 6.2))
    const p = 4 + 9 * (t - s2 + 0.3)
    d.etykiety({ posuw: p, wystaje: 6, druk: 'druk', ugiecie: 0.7, bokS: (s) => b * k(s, -DROGA, -DROGA + 9) })
    d.prowadnica.position.x = PRAWA + luz
    linia(d, 0, -12, lerp(-12, 5.8, k(t, kra - 0.05, kra + 0.6, IO)), PRAWA - 0.05, ZIEL, 0.7, 0.16)
    const c = lot(t, k2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: Z2.a, sc: wjazd(Z2), poza: wRuchu(p2, Z2, Z3) })
  B.podpis('prowadnica', (t) => [PRAWA + luz2(t) + 0.17, 14.9, 11.4], pro + 0.3, T(2, 'tylko') - 0.18, 290, -230)
  B.napis('tylko dotyka', T(2, 'tylko') - 0.04, Z3.a - 0.12)
  B.dz('wysun', pro + 0.3, 0.5)
  B.dz('nasun', dos + 0.36, 0.7)
  B.dz('klik', dot + 0.03, 1)
  B.dz('wysun', kra + 0.2, 0.4)

  // ═════ 3. Odrywanie: w dół i w lewo dobrze, w prawo przesuwa cały pas ═════
  const odr = T(3, 'odrywanie')
  const cia = T(3, 'ciągnij')
  const dol = T(3, 'dół')
  const lew = T(3, 'lewo')
  const sza = T(3, 'szarpnięcie')
  const pra = T(3, 'prawo')
  const prz = T(3, 'przesuwa')
  const cal = T(3, 'cały')
  const NOWA = lew + 0.2 // następna etykieta wychodzi na miejsce oderwanej
  const SZA = pra - 0.06
  const k3: Kl[] = [
    { t: s3 - 0.3, az: -8, el: 12, d: 62 * F, cel: [SRX, 18, 15], fov: 28 },
    { t: odr + 0.3, az: 6, el: 26, d: 34 * E, cel: [SRX + 0.2, 16.4, 23], fov: 28 },
    { t: cia + 0.1, az: 12, el: 30, d: 30 * E, cel: [SRX + 0.2, 15.8, 23.6], fov: 28 },
    { t: dol, az: 10, el: 30, d: 30 * E, cel: [SRX - 0.4, 15.2, 23.8], fov: 28 },
    { t: lew + 0.1, az: 5, el: 28, d: 33 * E, cel: [SRX - 1.2, 15, 23.6], fov: 28 },
    { t: sza, az: 0, el: 30, d: 31 * E, cel: [SRX + 0.2, 15.8, 23.4], fov: 28 },
    { t: SZA + 0.2, az: -4, el: 32, d: 33 * E, cel: [SRX + 1.4, 16.2, 22.6], fov: 28 },
    { t: cal, az: 12, el: 52, d: 70 * F, cel: [SRX + 0.8, 15, 5], fov: 28 },
    { t: s4 + 0.3, az: 19, el: 56, d: 66 * F, cel: [SRX + 1, 15, 4], fov: 28 },
  ]
  const P3 = 2 * SKOK
  const p3: Poza = (d, t) => {
    przygotuj(d)
    const wyszla = wysun(t, s3 + 0.1, odr + 0.16, SKOK) // etykieta do oderwania
    const napr = k(t, cia - 0.04, cia + 0.4, IO) // palec ciągnie ją w dół
    const UG = 0.8 + (t < NOWA ? 1.3 * napr + 0.12 * Math.sin((t - cia) * 22) * napr * (1 - k(t, dol - 0.3, dol)) : 0)
    const b = 1.15 * k(t, SZA, SZA + 0.16, OUT) + 0.16 * drga(t, SZA + 0.1, 7, 7) + 0.75 * k(t, cal - 0.1, cal + 0.25, OUT)
    const g = k(t, prz - 0.16, cal + 0.1, (v) => v)
    odlec(d, g)
    if (g > 0.05) {
      d.czesci.sciana.visible = true
      d.czesci.sciana.position.set(0, 0, 0)
      d.odslon(k(t, prz - 0.1, cal + 0.15, IN))
    }
    // oderwana etykieta: najpierw puszcza prawy róg, potem cała idzie w dół i w lewo
    const oder = t > dol - 0.08
    const nowa = wysun(t, NOWA, NOWA + 0.3, SKOK)
    etyk(d, P3 - SKOK + wyszla + nowa, oder ? nowa - 0.02 : wyszla - 0.02, b, UG)
    if (oder && t < lew + 0.6) {
      const G = d.tasmy[0]
      G.ustaw(0, SKOK - 0.04, (s) => tor(s, UG), ET_X, P3, 'druk', SZ)
      const kat = -0.2 * k(t, dol - 0.08, dol + 0.26, IO) - 0.5 * k(t, lew - 0.14, lew + 0.5, IN)
      const [px, py] = [ET_X + 0.2, 16.6]
      const od = k(t, lew - 0.14, lew + 0.5, IN)
      const u = 0.5 * k(t, dol + 0.1, lew - 0.1, IO)
      G.g.rotation.z = kat
      G.g.position.set(px - px * Math.cos(kat) + py * Math.sin(kat) - 34 * od - u, py - px * Math.sin(kat) - py * Math.cos(kat) - 17 * od - u, 8 * od)
    }
    if (t > SZA) linia(d, 0, -DROGA + 1, 5, ET_X, '#FFFFFF', UG, 0.16 * k(t, cal - 0.1, cal + 0.15, OUT) + 0.001)
    const szarp = 0.1 * k(t, SZA, SZA + 0.14, OUT) * (1 - k(t, SZA + 0.2, prz + 0.2, IO))
    const c = wBok(lot(t, k3), szarp - 0.05 * k(t, lew - 0.1, lew + 0.2, IO) * (1 - k(t, NOWA + 0.2, sza, IO)))
    return { kadr: c, ust: t > SZA ? czerwono({ ...cien(c), podloga: t < cal, cien: 0.3 }) : jasno(cien(c)) }
  }
  B.ujecie({ od: Z3.a, sc: wjazd(Z3), poza: wRuchu((d, t) => ({ ...p3(d, t), ust: jasno(cien(lot(t, k3))) }), Z3, Z4) })
  B.ujecie({ od: SZA, krag: { p: naEt(2, PRAWA, 0.8), dl: 0.34 }, poza: wRuchu(p3, null, Z4) })
  B.napis('w dół i w lewo', dol - 0.04, sza - 0.04)
  const UCHO = naEt(3.6, ET_X + 1.2, 2.1)
  strzalka(B, cia + 0.1, dol - 0.1, UCHO, 0, 50, 0, 210, ZIEL)
  strzalka(B, dol, lew + 0.3, UCHO, 60, 70, -380, 230, ZIEL)
  B.napis('przesuwa cały pas', prz - 0.04, Z4.a - 0.12)
  strzalka(B, SZA - 0.1, prz - 0.24, naEt(2.4, PRAWA, 0.8), 40, 60, 330, 0, TUSZ)
  B.dz('druk', s3 + 0.1, 0.4, { dl: 0.6 })
  B.dz('marszcz', cia + 0.1, 0.4)
  B.dz('oderwij', dol + 0.1, 0.9)
  B.dz('wysun', lew + 0.1, 0.5)
  B.dz('druk', NOWA, 0.4, { dl: 0.3 })
  B.dz('marszcz', SZA + 0.02, 0.8)
  B.dz('uderzenie', SZA + 0.12, 0.8)
  B.dz('szum', prz + 0.1, 0.4)
  B.dz('wysun', cal + 0.1, 0.6)

  // ═════ 4. Dalej uciekają: dwa żółte pokrętła ═════
  const doc = T(4, 'docisk')
  const dwo = T(4, 'dwoma')
  const zol = T(4, 'żółtymi')
  const pok = T(4, 'pokrętłami')
  const wyr = T(4, 'wyrównaj')
  const k4: Kl[] = [
    { t: s4 - 0.3, az: 4, el: 34, d: 44 * E, cel: [SRX, 16.6, 22], fov: 28 },
    { t: wyr - 0.15, az: 8, el: 32, d: 40 * E, cel: [SRX, 16.8, 22], fov: 28 },
    { t: doc + 0.2, az: 22, el: 14, d: 32 * KP, cel: [XK, 19.8, 17.6], fov: 28 },
    { t: dwo, az: 14, el: 12, d: 27 * KP, cel: [lerp(KX[0], XK, 0.3), 20.2, 18], fov: 28 },
    { t: zol + 0.1, az: 22, el: 12, d: 27 * KP, cel: [lerp(XK, KX[1], 0.5), 20.2, 18], fov: 28 },
    { t: s5 + 0.3, az: 27, el: 13, d: 29.5 * KP, cel: [XK + 0.6, 20, 18], fov: 28 },
  ]
  const TY4 = [s4 + 0.1, s4 + 0.55, s4 + 1]
  const p4: Poza = (d, t) => {
    wnetrze(d)
    const b = schodki(t, 0.5, [[TY4[0], -0.6], [TY4[1], 0.8], [TY4[2], -0.5]], 0.34)
    etyk(d, 8 + skoki(t, TY4), 8.4, b, 0.7)
    linia(d, 0, 0.2, 8.2, ET_X, CZERW, 0.7, 0.14)
    puls(d, 0, 1 + 0.14 * impuls(t, dwo - 0.04, 0.36))
    puls(d, 1, 1 + 0.14 * impuls(t, zol - 0.04, 0.36))
    const ob = (a: number) => 0.5 * (k(t, a, a + 0.22, IO) - k(t, a + 0.3, a + 0.56, IO))
    d.docisk(P0[0] + ob(dwo), P0[1] + ob(zol))
    const c = wBok(lot(t, k4), 0.05 * schodki(t, 0.5, [[TY4[0], -1], [TY4[1], 1], [TY4[2], 0]], 0.4))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: Z4.a, sc: wjazd(Z4), poza: wRuchu(wKolorze(ZOLTE, p4), Z4, null) })
  zalej(B, wyr - 0.04, [XK, 21, 19], null, p4, Z5)
  B.napis('docisk głowicy', doc - 0.04, dwo - 0.14)
  B.podpis('wewnętrzne', [KX[0], 21.6, 19.2], dwo, Z5.a - 0.14, -210, -190, { tlo: ZOLTE })
  B.podpis('zewnętrzne', [KX[1], 21.6, 19.2], zol, Z5.a - 0.14, 250, -190, { tlo: ZOLTE })
  for (const a of TY4) B.dz('druk', a, 0.36, { dl: 0.3 })
  B.dz('szum', doc, 0.35)
  B.dz('pokretlo', dwo + 0.2, 0.8)
  B.dz('pokretlo', zol + 0.2, 0.8)
  B.dz('klik', pok, 0.4)

  // ═════ 5. W lewo: zewnętrzne o jeden. 6. W prawo: wewnętrzne o jeden ═════
  const para = (n: 5 | 6, we: Zjazd, wy: Zjazd) => {
    const s = S(n)
    const lewa = n === 5
    const i = lewa ? 1 : 0
    const kier = lewa ? -1 : 1
    const str = T(n, lewa ? 'lewo' : 'prawo')
    const zw = T(n, 'zwiększ')
    const ktore = T(n, lewa ? 'zewnętrznym' : 'wewnętrznym')
    const OBR = lewa ? T(5, 'jeden') : T(6, 'tym') // pokrętło staje na nowej pozycji
    const WR = OBR + 0.06
    const TYK = [s + 0.02, s + 0.46, s + 0.9]
    const x = KX[i]
    const K: Kl[] = [
      { t: s - 0.3, az: lewa ? -4 : 12, el: 40, d: 37 * E, cel: [SRX, 17, 22], fov: 28, dy: 0.13 },
      { t: zw - 0.1, prz: kier * 5, az: lewa ? 2 : 14, el: 36, d: 34 * E, cel: [SRX + kier * 0.5, 17.2, 22], fov: 28, dy: 0.13 },
      { t: ktore + 0.15, az: lewa ? 22 : 12, el: 30, d: 25.5 * KP, prz: kier * 3, cel: [lerp(SRX, x, 0.6), 19.2, 19.8], fov: 28, dy: 0.08 },
      { t: OBR, az: lewa ? 20 : 10, el: 31, d: 26.5 * KP, prz: kier * 2, cel: [lerp(SRX, x, 0.5), 19, 20], fov: 28, dy: 0.08 },
      { t: wy.a + 0.1, az: lewa ? 10 : 9, el: 35, d: 34 * E, cel: [SRX + 0.6, 17.6, 21.6], fov: 28, dy: 0.08 },
      { t: wy.a + 0.6, az: 8, el: 36, d: 34 * E, cel: [SRX + 0.6, 17.6, 21.6], fov: 28, dy: 0.08 },
    ]
    const p: Poza = (d, t) => {
      wnetrze(d)
      d.wieszak.visible = d.rolka.visible = false
      const M = kier * (lewa ? 1 : 1.2)
      const prosto = k(t, WR, WR + 0.36, IO)
      const b = schodki(t, 0, [[TYK[0], 0.35 * M], [TYK[1], 0.7 * M], [TYK[2], M]], 0.34) * (1 - prosto)
      d.etykiety({ posuw: 9 + skoki(t, TYK) + wysun(t, WR, WR + 0.42, SKOK), wystaje: 9.6, druk: 'druk', ugiecie: 0.62, bokS: skos(b), od: -9 })
      d.rolka.visible = false
      linia(d, 0, 0.2, 9.4, ET_X, miesz(CZERW, ZIEL, k(t, WR + 0.2, WR + 0.36)), 0.62, 0.15)
      const o = 0.5 * k(t, OBR - 0.34, OBR, IO) // skala 1–4 co pół: jedna pozycja = 0,5
      d.docisk(lewa ? P0[0] : P0[0] + o, lewa ? P0[1] + o : P0[1])
      puls(d, i, 1 + 0.1 * impuls(t, ktore, 0.36))
      const ucz = 0.07 * kier * k(t, str - 0.1, str + 0.3, OUT) * (1 - k(t, zw, ktore, IO))
      const c = wBok(lot(t, K), ucz)
      d.skala(i, k(t, ktore - 0.06, ktore + 0.2, OUT) * (1 - k(t, wy.a - 0.1, wy.a + 0.1)), azDo(c, i), TUSZ, 1.2 + 0.3 * impuls(t, OBR - 0.2, 0.5))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: lewa ? PR : LEWE }) }
    }
    B.ujecie({ od: we.a, sc: wjazd(we), poza: wRuchu(p, we, null) })
    const brzeg = naEt(3, lewa ? ET_X : PRAWA, 0.62)
    zalej(B, str - 0.06, brzeg, ZOLTE, p, null)
    zalej(B, WR + 0.28, naEt(3, ET_X, 0.62), null, p, wy)
    strzalka(B, str - 0.06, zw + 0.06, brzeg, lewa ? -60 : 60, 0, 250 * kier, 0, CZERW)
    czlony(B, [[lewa ? 'w lewo' : 'w prawo', str - 0.06], [lewa ? '  ›  zewnętrzne' : '  ›  wewnętrzne', ktore - 0.06], [' o pozycję wyżej', OBR - 0.3]], wy.a - 0.12)
    for (const a of TYK) B.dz('druk', a, 0.36, { dl: 0.3 })
    B.dz('wysun', str, 0.5)
    B.dz('pokretlo', OBR, 1)
    B.dz('druk', WR, 0.4, { dl: 0.4 })
    B.dz('klik', WR + 0.36, 0.8)
    B.dz('lampka', str - 0.04, 0.5)
  }
  para(5, Z5, Z6)
  para(6, Z6, Z7)
  B.podpis('ścianka', [SCIANA, 19.4, 17.6], T(6, 'przy') - 0.04, Z7.a - 0.12, -230, -110)

  // ═════ 7–8. Kilka etykiet: wahania maleją, krawędź trafia w linię, wszystko staje na osi ═════
  const zmi = T(7, 'zmianie')
  const wyd = T(7, 'wydrukuj')
  const spr = T(7, 'sprawdź')
  const krw = T(7, 'krawędź')
  const pro8 = T(8, 'prosto')
  const got = T(8, 'gotowe')
  const TY7 = [wyd, wyd + 0.46, wyd + 0.92]
  const ZAM = pro8 - 0.1 // obudowa wraca na miejsce
  const TY8 = [s8 + 0.1, pro8 + 0.35, got + 0.04]
  const GR = pro8 + 0.02
  const k7: Kl[] = [
    { t: s7 - 0.3, az: 22, el: 18, d: 27 * KP, cel: [lerp(XK, KX[1], 0.5), 19.8, 18.6], fov: 28 },
    { t: zmi + 0.1, az: 14, el: 26, d: 28 * KP, cel: [lerp(XK, KX[1], 0.3), 19, 19.4], fov: 28 },
    { t: wyd + 0.35, az: 2, el: 58, d: 37 * E, cel: [SRX, 14.8, 25], fov: 28 },
    { t: spr - 0.1, az: 0, el: 60, d: 36 * E, cel: [SRX - 0.4, 14.2, 25.8], fov: 28 },
    { t: krw + 0.05, az: 0, el: 52, d: 13, cel: [ET_X - 0.6, 15, 25.4], fov: 28 },
    { t: s8 + 0.1, az: 0, el: 46, d: 14.5, cel: [ET_X - 0.2, 15.2, 25], fov: 28 },
    { t: ZAM + 0.1, az: 0, el: 6, d: 108 * F, cel: [W / 2, 22.4, 0], fov: 28 },
    { t: s9 + 0.3, az: 0, el: 5, d: 106 * F, cel: [W / 2, 22.4, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'PROSTO', ref: lot(got, k7, { dryf: 0 }), szer: 0.74 })
  const p7: Poza = (d, t) => {
    if (t < ZAM - 0.62) {
      wnetrze(d)
      d.czesci.sciana.visible = false // z góry sterczałaby obok krawędzi etykiet jako ciemny klin
      d.wieszak.visible = false
    } else {
      przygotuj(d)
      odlec(d, 1 - k(t, ZAM - 0.62, ZAM, (v) => v))
    }
    const b = schodki(t, -0.95, [[TY7[0], 0.6], [TY7[1], -0.26], [TY7[2], 0]], 0.4)
    const wys = Math.min(16.4, 0.4 + skoki(t, TY7))
    etyk(d, 0.4 + skoki(t, [...TY7, ...TY8]), wys, b, 0.6)
    if (t < ZAM - 0.62) d.rolka.visible = false
    linia(d, 0, 0.2, lerp(0.2, 16, k(t, wyd - 0.2, wyd + 0.4, OUT)), ET_X, miesz(CZERW, ZIEL, k(t, krw - 0.05, krw + 0.15)), 0.6, 0.14 * (1 - k(t, s8 + 0.2, ZAM - 0.1)) + 0.001)
    d.docisk(P0[0], P0[1] + 0.5 * k(t, zmi - 0.2, zmi + 0.14, IO))
    // kadr waha się razem z pasem i uspokaja się razem z nim
    const c = wBok(lot(t, k7, { dryf: 1 - k(t, s8, pro8) }), 0.09 * schodki(t, 0, [[TY7[0], 1], [TY7[1], -0.5], [TY7[2], 0]], 0.42) + 0.13 * k(t, spr - 0.3, spr + 0.1, IO) * (1 - k(t, s8 + 0.1, ZAM, IO)))
    d.skala(1, k(t, zmi - 0.4, zmi - 0.2) * (1 - k(t, wyd - 0.3, wyd - 0.1)), azDo(c, 1), TUSZ, 1.2)
    s8w(d, c, oknoSlowa(t, GR + 0.28, Z9.a - 0.01), '#FFFFFF')
    return { kadr: c, ust: jasno({ ...cien(c), podloga: t > ZAM - 0.4 }) }
  }
  B.ujecie({ od: Z7.a, sc: wjazd(Z7), poza: wRuchu(p7, Z7, Z9) })
  B.ujecie({ od: GR, krag: { p: naEt(2, SRX, 0.6), dl: 0.36 }, poza: wRuchu((d, t) => { const r = p7(d, t); return { kadr: r.kadr, ust: zalane(ZIEL, cien(r.kadr)) } }, null, Z9) })
  B.napis('kilka etykiet', T(7, 'kilka') - 0.04, spr - 0.3, { x: 440 })
  B.napis('sprawdź krawędź', spr - 0.02, s8 + 0.1, { x: 440 })
  B.dz('pokretlo', zmi + 0.12, 0.9)
  for (const a of [...TY7, ...TY8]) B.dz('druk', a, 0.4, { dl: 0.3 })
  B.dz('szum', spr + 0.1, 0.4)
  B.dz('klik', krw + 0.1, 0.9)
  B.dz('wysun', ZAM - 0.3, 0.5)
  B.dz('uderzenie', ZAM, 0.8)
  B.dz('uderzenie', GR + 0.3, 0.9)
  B.dz('lampka', GR, 0.8)

  // ═════ 9. Krzywo zamontowana głowica albo wałek, potem serwis ═════
  const glo = T(9, 'głowica')
  const wal = T(9, 'wałek')
  const krz = T(9, 'krzywo')
  const zgl = T(9, 'zgłoś')
  const XG = 4.15 + W / 2 // środek głowicy w poprzek
  const k9: Kl[] = [
    { t: s9 - 0.3, az: 12, el: 40, d: 44 * F, cel: [XG, 17.4, 19], fov: 28 },
    { t: glo - 0.1, prz: -5, az: 14, el: 34, d: 36 * F, cel: [XG, 18, 18.4], fov: 28 },
    { t: wal, prz: -2, az: 10, el: 40, d: 33 * F, cel: [XG, 17, 18.8], fov: 28 },
    { t: krz, az: 6, el: 26, d: 29 * F, cel: [XG, 16.6, 19.2], fov: 28 },
    { t: zgl + 0.4, az: 1, el: 22, d: 28 * F, cel: [XG, 16.6, 19.2], fov: 28 },
  ]
  const TY9 = [s9 + 0.06, s9 + 0.5, s9 + 0.94]
  const p9: Poza = (d, t) => {
    wnetrze(d)
    d.wieszak.visible = false
    const b = schodki(t, 0, [[TY9[0], -0.4], [TY9[1], -0.75], [TY9[2], -1.05]], 0.34)
    const zdj = k(t, wal - 0.2, wal + 0.3, IN) // głowica odjeżdża, widać wałek pod nią
    d.etykiety({ posuw: 9 + skoki(t, TY9), wystaje: 9, druk: 'druk', ugiecie: 0.66, bokS: skos(b), od: -9 })
    d.rolka.visible = false
    // etykiety odjeżdżają w górę razem z głowicą
    d.tasma.g.position.y = d.wydruk.g.position.y = 40 * zdj
    if (zdj > 0.98) d.tasma.g.visible = d.wydruk.g.visible = false
    d.glowica.rotation.y = 0.07 * k(t, glo - 0.06, glo + 0.24, OUT)
    d.glowica.position.y += 40 * zdj
    d.glowica.visible = zdj < 0.98
    d.belka.position.y = d.trzpienie.position.y = 40 * zdj
    if (zdj > 0.98) d.belka.visible = d.trzpienie.visible = false
    const kw = k(t, krz - 0.04, krz + 0.16, OUT)
    // prawy koniec wałka nie siedzi w swoim miejscu
    const wz = 0.07 * kw + 0.016 * drga(t, krz + 0.04, 7, 7)
    d.walek.rotation.z = wz
    d.walek.position.y += ((XW1 - XW0) / 2) * Math.sin(wz)
    // proste linie: jak powinny leżeć przód głowicy i wałek
    const wpop = (i: number, y: number, z: number, u: number, kol: string) => u > 0.01 && d.dod.wstega(i, [[z - 0.07, y], [z + 0.07, y]], XG - (8 + W / 2) * u, (16 + W) * u, kol)
    if (t < wal - 0.16) wpop(0, 16.88, 20.5, k(t, glo - 0.4, glo, OUT), CZERW)
    else wpop(1, WALEK[1] + 0.62, WALEK[2] + 0.78, k(t, wal + 0.1, wal + 0.4, OUT), miesz(ZIEL, CZERW, kw))
    const c = lot(t, k9)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: Z9.a, sc: wjazd(Z9), poza: wRuchu(wKolorze(ZOLTE, p9), Z9, null) })
  B.podpis('głowica', [XG + 3, 18.6, 21], glo - 0.02, wal - 0.24, 330, 230)
  B.podpis('wałek', (t) => [XW1 - 2.5, WALEK[1] + 0.6 + (XW1 - 2.5 - XW0) * 0.07 * k(t, krz - 0.04, krz + 0.16, OUT), WALEK[2] + 0.6], wal + 0.12, zgl - 0.2, 330, 230)
  B.napis('krzywo zamontowane', krz - 0.04, zgl - 0.2)
  for (const a of TY9) B.dz('druk', a, 0.36, { dl: 0.3 })
  B.dz('dzwignia', glo + 0.04, 0.6)
  B.dz('wysun', wal, 0.5)
  B.dz('dzwignia', krz + 0.04, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: WALEK })
  return q
}

export const Zt411EtykietyUciekajaNaBok = utworzFilm('ZT411', bok)
export const Zt421EtykietyUciekajaNaBok = utworzFilm('ZT421', bok)
