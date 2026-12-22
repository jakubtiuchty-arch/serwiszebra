import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { DROGA, DZW_KAT, ET_X, PRET, SCIANA, SKOK, SZER, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, azK, cien, haslo, miesz, oknoSlowa, otwarta, panel, samaGlowica, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { StanEkranu } from './ekrany'
import { DN0, GR, KX, SK_V, dociski, yNakr, zuzycie } from './dociski'

// „Etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony” na ZT510: dwa dociski głowicy.
// Motyw: waga. Kadr przechyla się jak szala. Strona, w którą zjeżdżają etykiety, jest niżej; strona z bladym drukiem jest wyżej.
// Dokręcenie docisku po stronie, która jest w górze, wraca do poziomu. Ta jedna zasada zgadza się z całą tabelą w instrukcji (s. 146):
// w lewo → zewnętrzny, w prawo → wewnętrzny, jaśniej po lewej → wewnętrzny, jaśniej po prawej → zewnętrzny.
// „Lewa” strona to dla patrzącego z przodu strona przy ściance komory (małe x): tam siedzi docisk wewnętrzny.

// ───────────── waga: przechył kadru, etykiety, strzałki ─────────────

/** przechył kadru w stopniach: st > 0 = lewa strona niżej, st < 0 = prawa strona niżej */
const waga = (c: Kadr, st: number): Kadr => {
  const a = azK(c)
  const r = (st * Math.PI) / 180
  return { ...c, gora: [Math.sin(r) * Math.cos(a), Math.cos(r), -Math.sin(r) * Math.sin(a)] }
}
/** tło żółknie razem z przechyłem i jaśnieje, gdy wraca poziom */
const tloWagi = (st: number) => miesz(TLO, '#F2DCA0', Math.min(1, Math.abs(st) / 5))
/** wartość, która w kolejnych chwilach przeskakuje na następną */
const schodki = (t: number, v0: number, K: [number, number][], dl = 0.34) => K.reduce((v, [a, b]) => lerp(v, b, k(t, a, a + dl, IO)), v0)
/** kolejne etykiety: każda to skok o jedną podziałkę w chwili a */
const skoki = (t: number, A: number[], dl = 0.36) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)
/** pas zbacza tym bardziej, im dalej od rolki: b = o ile cm na krawędzi odrywania */
const skos = (b: number) => (s: number) => b * Math.max(0, 1 + s / DROGA) ** 1.7
/** punkt na wystającej etykiecie: s = cm od krawędzi odrywania, x = współrzędna w poprzek */
const naEt = (s: number, x: number, ug = 0.8): V3 => {
  const [z, y] = tor(s, ug)
  return [x, y, z]
}
/** punkt podany względem osi pręta docisków, obrócony razem z dźwignią (x 0..1) */
const naPrecie = (x: number, y: number, z: number, dz = 0): V3 => {
  const a = DZW_KAT * dz
  return [x, PRET[1] + y * Math.cos(a) - z * Math.sin(a), PRET[0] + y * Math.sin(a) + z * Math.cos(a)]
}
/** linia na torze etykiet: tu powinna iść ich krawędź (s0..s1 = odcinek toru) */
const linia = (d: Drukarka, i: number, s0: number, s1: number, x: number, kol: string, ug: number, gr: number) => {
  if (s1 - s0 < 0.05 || gr < 0.004) return
  const n = 70
  d.dod.wstega(
    i,
    Array.from({ length: n + 1 }, (_, j) => {
      const s = lerp(s0, s1, j / n)
      const [z, y] = tor(s, ug)
      const [z2, y2] = tor(s + 0.05, ug)
      const L = Math.hypot(z2 - z, y2 - y) || 1
      return [z - (0.07 * (y2 - y)) / L, y + (0.07 * (z2 - z)) / L] as [number, number]
    }),
    x - gr / 2,
    gr,
    kol
  )
}
/** ścieżka SVG z białą obwódką i grotem na końcu */
const Strzala: React.FC<{ P: [number, number][]; kol: string; gr?: number; op: number; grot: number }> = ({ P, kol, gr = 15, op, grot }) => {
  const n = P.length
  const [bx, by] = P[n - 1]
  const [ax, ay] = P[Math.max(0, n - 4)]
  const L = Math.hypot(bx - ax, by - ay) || 1
  const [ex, ey] = [(bx - ax) / L, (by - ay) / L]
  const g = 42 * grot
  const dr = `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}M${bx - ex * g - ey * g} ${by - ey * g + ex * g}L${bx} ${by}L${bx - ex * g + ey * g} ${by - ey * g - ex * g}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={gr + 13} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dr} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
/** łuk ze strzałką wokół nakrętki, jak na rysunkach w instrukcji; kier −1 = przód nakrętki jedzie w lewo (nakrętka schodzi w dół) */
const luk = (B: Budowa, od: number, doo: number, q: (t: number) => { x: number; y: number; dz?: number }, kier: 1 | -1, kol: string, R = 1.45) =>
  B.N.push({
    od: od - 0.02,
    doo: doo + 0.16,
    el: (t, c) => {
      const { x, y, dz = 0 } = q(t)
      const u = k(t, od, od + 0.42, OUT)
      const f0 = (-kier * 62 * Math.PI) / 180
      const P = Array.from({ length: 25 }, (_, j) => {
        const f = f0 + (-2 * f0 * u * j) / 24
        return naEkran(c, naPrecie(x + R * Math.sin(f), y, R * Math.cos(f), dz))
      })
      return <Strzala P={P} kol={kol} op={1 - k(t, doo, doo + 0.14, IN)} grot={k(t, od, od + 0.14)} />
    },
  })
/** prosta strzałka od punktu 3D, przesunięta o (x0, y0) px, długa na (dx, dy) px */
const strzalka = (B: Budowa, od: number, doo: number, p: (t: number) => V3, x0: number, y0: number, dx: number, dy: number, kol: string) =>
  B.N.push({
    od: od - 0.02,
    doo: doo + 0.16,
    el: (t, c) => {
      const [x, y] = naEkran(c, p(t))
      const u = k(t, od, od + 0.3, OUT)
      const P = Array.from({ length: 8 }, (_, j): [number, number] => [x + x0 + (dx * u * j) / 7, y + y0 + (dy * u * j) / 7])
      return <Strzala P={P} kol={kol} op={1 - k(t, doo, doo + 0.14, IN)} grot={k(t, od, od + 0.14)} />
    },
  })
/** usterka (biała płytka) i rada (zielona) jedna pod drugą w prawej części kadru: nie zasłaniają docisków */
const para = (B: Budowa, [u, uOd]: [string, number], [ra, rOd]: [string, number], doo: number) =>
  B.N.push({
    od: uOd - 0.02,
    doo: doo + 0.16,
    el: (t) => {
      const wy = k(t, doo, doo + 0.14, IN)
      return (
        <div style={{ position: 'absolute', left: 1500 - 400, width: 800, top: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, opacity: 1 - wy, transform: `translateY(${-14 * wy}px)` }}>
          {([[u, uOd, '#FFFFFF', TUSZ], [ra, rOd, ZIEL, '#FFFFFF']] as [string, number, string, string][]).map(([tx, od, tlo, kol]) => {
            const we = k(t, od - 0.02, od + 0.22, OUT)
            return (
              <div key={tx} style={{ background: tlo, color: kol, borderRadius: 18, padding: '8px 30px 12px', fontSize: 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.2, whiteSpace: 'pre', opacity: Math.min(1, we * 3), transform: `translateY(${(1 - we) * 22}px)` }}>
                {tx}
              </div>
            )
          })}
        </div>
      )
    },
  })

const OTW: StanEkranu = { e: 'kom', l: ['HEAD OPEN', 'CLOSE HEAD'] }
const PRAWA = ET_X + SZER
const SRX = ET_X + SZER / 2
/** położenie docisków, zanim ustawimy je równo */
const NIEROWNO: [number, number] = [0.0, 4.2]
const BLADE_L = 0.1

const docisk = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)
  const [s2, s3, s5, s6, s7, s8, s9, s10] = [2, 3, 5, 6, 7, 8, 9, 10].map(S)

  // ═════ 1. Każda etykieta wychodzi bardziej w lewo, kadr przechyla się za nimi; potem lewa strona druku blednie i idzie w górę ═════
  const nb = T(1, 'na')
  const ZOL = T(1, 'uciekają') + 0.02 // żółte koło z krawędzi etykiet
  const SL0 = nb - 0.04
  const SL1 = T(1, 'jedna') + 0.02
  const jas = T(1, 'jaśniejsza')
  const TY1 = [0.1, 1.1, 2.3, 3.85, 4.35]
  const P0 = SKOK
  const BLAD1 = 4 * SKOK // od tej etykiety lewa strona jest blada
  const pos1 = (t: number) => P0 + skoki(t, TY1)
  const bok1 = (t: number) => schodki(t, 0, [[TY1[0], -0.5], [TY1[1], -1], [TY1[2], -1.45], [TY1[3], -0.3]], 0.36)
  const st1 = (t: number) => schodki(t, 0, [[TY1[0], 2], [TY1[1], 4], [TY1[2], 3], [SL1 - 0.05, -4.5]], 0.5)
  const k1: Kl[] = [
    { t: 0, az: 10, el: 44, d: 19, cel: [0.6, 26.8, 22.6], fov: 34 },
    { t: 0.95, az: 4, el: 38, d: 24, cel: [1.4, 26.6, 22.6], fov: 34 },
    { t: 1.7, az: -8, el: 18, d: 58, cel: [2, 25.6, 16], fov: 28 },
    { t: ZOL - 0.1, az: -11, el: 6, d: 116, cel: [0, 25.6, 0], fov: 28 },
    { t: SL1, az: -6, el: 6, d: 118, cel: [0, 25.8, 0], fov: 28 },
    { t: jas - 0.25, az: 2, el: 42, d: 27, cel: [2.6, 25.4, 22.8], fov: 28 },
    { t: s2 + 0.3, az: -8, el: 44, d: 23, cel: [1.4, 25.2, 23.0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'NA BOK', ref: lot((SL0 + SL1) / 2, k1, { dryf: 0 }), szer: 0.6, maxH: 12.4 })
  const p1 = (d: Drukarka, t: number) => {
    const p = pos1(t)
    dociski(d, { x: NIEROWNO[0] }, { x: NIEROWNO[1] })
    d.etykiety({ posuw: p, wystaje: Math.min(18.5, p - 1.2), druk: 'kod', ugiecie: 0.8, bokS: skos(bok1(t)) })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, { od: BLAD1, l: BLADE_L, p: 1 })
    linia(d, 0, 0.2, lerp(0.2, 14, k(t, 0.05, 0.7, OUT)), ET_X, CZERW, 0.8, lerp(0.13, 0.22, k(t, 1.2, 2)) * (1 - k(t, SL1 - 0.1, SL1 + 0.2)))
    const c = waga(lot(t, k1), st1(t))
    s1(d, c, oknoSlowa(t, SL0, SL1 + 0.02), TUSZ, { dy: -0.9 * (1 - k(t, SL0, SL0 + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: t > 1.2 }) } } })
  B.ujecie({ od: ZOL, krag: { p: (t) => naEt(3, ET_X + 1.2 * bok1(t)), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  B.podpis('jaśniejsza strona', naEt(4.4, ET_X + 2.2), jas - 0.05, s2 - 0.12, -330, -260)
  for (const a of TY1) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('klik', TY1[0] + 0.36, 0.5)
  B.dz('klik', TY1[1] + 0.36, 0.5)
  B.dz('szum', 1.9, 0.45)
  B.dz('lampka', ZOL + 0.02, 0.8)
  B.dz('uderzenie', SL0 + 0.02, 1)
  B.dz('szum', SL1 + 0.3, 0.45)

  // ═════ 2. Prowadnica: pas pływa w luzie i kołysze kadrem; prowadnica dojeżdża i wszystko się uspokaja ═════
  const pro = T(2, 'prowadnica')
  const dos = T(2, 'dosuń')
  const dok2 = T(2, 'dokręć')
  const KON2 = dos + 0.62 // prowadnica dotyka etykiet
  const LUZ = 1.35 // pas mieści się jeszcze przed zewnętrzną płytą mechanizmu
  const k2: Kl[] = [
    { t: s2, az: 48, el: 26, d: 58, cel: [7, 27, 3], fov: 28 },
    { t: pro + 0.1, az: 72, el: 36, d: 30, cel: [9.4, 26.4, 1.8], fov: 28 },
    { t: KON2, az: 68, el: 39, d: 24, cel: [9.3, 26.4, 1.8], fov: 28 },
    { t: dok2 + 0.2, az: 52, el: 50, d: 15.5, cel: [9.7, 26.6, 1.9], fov: 28 },
    { t: s3 + 0.3, az: 46, el: 51, d: 14.5, cel: [9.7, 26.6, 1.9], fov: 28 },
  ]
  const luz2 = (t: number) => LUZ * (1 - k(t, dos + 0.04, KON2, IO))
  const kol2 = (t: number) => Math.sin((t - s2) * 7.4)
  const SRUBA = 2.2 * Math.PI
  B.ujecie({
    od: s2,
    krag: { p: naEt(4.4, ET_X + 1), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { x: NIEROWNO[0] }, { x: NIEROWNO[1] })
      const l = luz2(t)
      const b = l * (0.5 + 0.5 * kol2(t))
      d.etykiety({ posuw: 6 * (t - s2), wystaje: 6, druk: 'kod', ugiecie: 0.8, bokS: (s) => b * k(s, -DROGA, -DROGA + 9) })
      d.prowadnica.position.x = PRAWA + l + 0.05 * drga(t, KON2, 9, 9)
      const sr = d.prowadnica.children[2]
      sr.rotation.z = -SRUBA * k(t, dok2, dok2 + 0.7, IO)
      const st = -4 * (l / LUZ) * kol2(t - 0.05)
      const c = waga(lot(t, k2), st)
      return { kadr: c, ust: jasno({ ...cien(c), tlo: tloWagi(1.2 * st) }) }
    },
  })
  B.napis('dosuń do etykiet', dos - 0.04, dok2 - 0.14)
  B.napis('dokręć śrubę', dok2 - 0.04, s3 - 0.08)
  B.podpis('prowadnica', (t) => [PRAWA + luz2(t) + 0.6, 27.35, 1.0], pro - 0.02, dos - 0.1, 330, 250)
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('nasun', KON2 - 0.02, 0.7)
  B.dz('klik', KON2, 1)
  B.dz('pokretlo', dok2 + 0.7, 0.9)
  // strzałka dookoła śruby prowadnicy (oś śruby biegnie do przodu): w prawo = dokręcanie
  B.N.push({
    od: dok2 - 0.02,
    doo: s3 + 0.1,
    el: (t, c) => {
      const u = k(t, dok2, dok2 + 0.5, OUT)
      const P = Array.from({ length: 25 }, (_, j) => {
        const f = ((205 - 230 * u * (j / 24)) * Math.PI) / 180
        return naEkran(c, [PRAWA + 0.65 + 0.95 * Math.cos(f), 26.7 + 0.95 * Math.sin(f), 2.1])
      })
      return <Strzala P={P} kol={ZIEL} op={1 - k(t, s3 - 0.1, s3 + 0.02, IN)} grot={k(t, dok2, dok2 + 0.14)} />
    },
  })

  // ═════ 3–4. Jedno ujęcie: dalej krzywo, drzwi w górę, dwa dociski, dźwignia, rozstawienie i dokręcenie ═════
  const ust = T(3, 'ustaw')
  const nad = T(3, 'nad')
  const dwa = T(3, 'dwa')
  const wew = T(3, 'wewnętrzny')
  const zew = T(3, 'zewnętrzny')
  const WEJ = 15.25 // wejście muzyki po oddechu: docisk przy ściance
  const ZEJ = zew + 0.3
  const obr = T(4, 'obróć')
  const GORA = T(4, 'góry') + 0.02
  const roz = T(4, 'rozstaw')
  const row = T(4, 'równo')
  const dok = T(4, 'dokręć')
  const nak = T(4, 'nakrętki')
  const ROWNO = row + 0.3
  const X0 = (t: number) => lerp(NIEROWNO[0], KX[0], k(t, roz + 0.05, ROWNO, IO))
  const X1 = (t: number) => lerp(NIEROWNO[1], KX[1], k(t, roz + 0.05, ROWNO, IO))
  const DZ = (t: number) => k(t, obr + 0.05, GORA, IOQ)
  const luz4 = (t: number, i: number) => k(t, GORA + 0.12, GORA + 0.5, IO) * (1 - k(t, dok + 0.1 * i, nak + 0.05 + 0.18 * i, IO))
  const st3 = (t: number) => schodki(t, -4.5, [[ust - 0.1, 0], [WEJ - 0.2, 4], [ZEJ - 0.25, -4], [16.55, 0], [GORA - 0.1, 4]], 0.4) - 4 * k(t, roz + 0.05, ROWNO + 0.1, IO)
  const k3: Kl[] = [
    { t: s3, az: -8, el: 36, d: 28, cel: [2.4, 26.4, 22.4], fov: 28 },
    { t: ust - 0.15, az: 2, el: 32, d: 32, cel: [3, 27, 22], fov: 28 },
    { t: ust + 0.75, az: 22, el: 14, d: 74, cel: [2, 28, 10], fov: 28 },
    { t: nad + 0.1, az: 28, el: 13, d: 36, cel: [3.2, 34, 17], fov: 28 },
    { t: dwa + 0.25, az: 22, el: 12, d: 30, cel: [2.6, 34.2, 17.6], fov: 28 },
    { t: WEJ - 0.1, az: 10, el: 11, d: 22, cel: [0.2, 34.2, 17.8], fov: 28 },
    { t: zew - 0.1, az: 10, el: 11, d: 22, cel: [0.6, 34.2, 17.8], fov: 28 },
    { t: ZEJ + 0.1, az: 24, el: 12, d: 24, cel: [3.4, 34.2, 17.8], fov: 28 },
    { t: 16.95, az: 34, el: 14, d: 36, cel: [5, 33, 16.6], fov: 28 },
    { t: GORA, az: 42, el: 16, d: 42, cel: [6, 32.4, 15.6], fov: 28 },
    { t: roz + 0.35, az: 16, el: 57, d: 38, cel: [3.8, 33.6, 18], fov: 28, dy: 0.05 },
    { t: dok - 0.25, az: 8, el: 59, d: 36, cel: [3.9, 33.6, 18], fov: 28, dy: 0.05 },
    { t: dok + 0.25, az: 14, el: 7, d: 27, cel: [3.8, 35, 17.4], fov: 28 },
    { t: s5 + 0.3, az: 20, el: 7, d: 25, cel: [4.2, 35, 17.4], fov: 28 },
  ]
  const TY3 = [s3 + 0.02, s3 + 0.55]
  const p3 = (d: Drukarka, t: number) => {
    d.otworz(k(t, ust - 0.02, ust + 0.6, IOQ))
    const dz = DZ(t)
    otwarta(d, dz)
    d.dzwignia.rotation.x += 0.025 * drga(t, GORA, 9, 9)
    const v0 = 0.25 * impuls(t, dwa - 0.05, 0.3) + 0.8 * k(t, WEJ - 0.26, WEJ, IN) * (1 - k(t, 16.45, 16.85, IO))
    const v1 = 0.25 * impuls(t, dwa + 0.14, 0.3) + 0.8 * k(t, ZEJ - 0.26, ZEJ, IN) * (1 - k(t, 16.5, 16.9, IO))
    dociski(d, { x: X0(t), v: v0, luz: luz4(t, 0) }, { x: X1(t), v: v1, luz: luz4(t, 1) })
    d.etykiety({ posuw: 3 * SKOK + skoki(t, TY3), wystaje: 9, druk: 'kod', ugiecie: 0.8 })
    d.wydruk.gestosc({ od: -1e6, l: BLADE_L, p: 1 })
    if (dz > 0.25) {
      panel(d, ['r', 'y', null, null, null])
      d.pokaz(OTW)
    }
    const st = st3(t)
    const c = waga(lot(t, k3), st)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: t > ust && t < nad, tlo: tloWagi(st) }) }
  }
  B.ujecie({ od: s3, krag: { p: [PRAWA + 0.6, 26.7, 2], dl: 0.36 }, poza: p3 })
  B.napis('docisk głowicy', T(3, 'docisk') - 0.04, nad + 0.3)
  B.podpis('wewnętrzny', (t) => [X0(t) - 0.6, yNakr(0) + 0.3, PRET[0] + 0.7], wew - 0.04, 16.9, -330, 200)
  B.podpis('ścianka', [SCIANA + 0.02, 33.4, 19.2], T(3, 'przy') - 0.04, zew - 0.06, -200, -230)
  B.podpis('zewnętrzny', (t) => [X1(t) + 0.6, yNakr(0) + 0.3, PRET[0] + 0.7], zew - 0.04, 16.9, 330, 200)
  B.napis('dźwignia w górę', obr - 0.02, GORA + 0.34)
  B.napis('równo na szerokości etykiet', row - 0.04, dok - 0.14)
  B.napis('dokręć nakrętki', dok - 0.02, s5 - 0.08)
  for (const a of TY3) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('pokrywa', ust + 0.12, 0.7)
  B.dz('szum', nad - 0.3, 0.4)
  B.dz('klik', dwa + 0.05, 0.6)
  B.dz('klik', dwa + 0.24, 0.6)
  B.dz('prasa', WEJ, 1)
  B.dz('prasa', ZEJ, 0.9)
  B.dz('dzwignia', GORA, 1)
  B.dz('pokretlo', GORA + 0.45, 0.6)
  B.dz('wysun', roz + 0.3, 0.7)
  B.dz('klik', ROWNO, 0.9)
  B.dz('pokretlo', nak + 0.05, 0.9)
  B.dz('pokretlo', nak + 0.23, 0.9)
  // odstępy od krawędzi etykiet do docisków: rosną i maleją razem z przesuwem, na końcu równe
  B.N.push({
    od: roz + 0.3,
    doo: dok + 0.1,
    el: (t, c) => {
      const s = 1.7
      const we = k(t, roz + 0.36, roz + 0.62, OUT) * (1 - k(t, dok - 0.16, dok - 0.02))
      const kol = miesz(CZERW, ZIEL, k(t, ROWNO - 0.1, ROWNO + 0.05))
      const x = [ET_X, X0(t), X1(t), PRAWA].map((q) => naEkran(c, naEt(s, q)))
      const g = [X0(t), X1(t)].map((q) => naEkran(c, naPrecie(q, 0.5, 0, 1)))
      const pul = 1 + 0.35 * impuls(t, ROWNO, 0.36)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: we }}>
          {[1, 2].map((i) => (
            <line key={i} x1={g[i - 1][0]} y1={g[i - 1][1]} x2={x[i][0]} y2={x[i][1]} stroke={kol} strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
          ))}
          {([[0, 1], [2, 3]] as [number, number][]).map(([a, b]) => {
            const [p, q] = [x[a], x[b]]
            const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
            const [nx, ny] = [(-(q[1] - p[1]) / L) * 26, ((q[0] - p[0]) / L) * 26]
            const dr = `M${p[0]} ${p[1]}L${q[0]} ${q[1]}M${p[0] - nx} ${p[1] - ny}L${p[0] + nx} ${p[1] + ny}M${q[0] - nx} ${q[1] - ny}L${q[0] + nx} ${q[1] + ny}`
            return (
              <g key={a} fill="none" strokeLinecap="round">
                <path d={dr} stroke="#FFFFFF" strokeWidth={22 * pul} />
                <path d={dr} stroke={kol} strokeWidth={11 * pul} />
              </g>
            )
          })}
        </svg>
      )
    },
  })
  for (const i of [0, 1]) luk(B, dok + 0.06 + 0.1 * i, s5 - 0.12, (t) => ({ x: i ? X1(t) : X0(t), y: -0.95, dz: 1 }), 1, ZIEL, 1.35)

  // ═════ 5. W lewo: zewnętrzny mocniej. W prawo: wewnętrzny mocniej ═════
  const lew = T(5, 'lewo')
  const zw1 = T(5, 'zwiększ')
  const zew5 = T(5, 'zewnętrzny')
  const jad2 = T(5, 'jadą', 2)
  const pra = T(5, 'prawo')
  const wew5 = T(5, 'wewnętrzny')
  const OK5 = zew5 + 0.24 // sprężyna ściśnięta
  const OK6 = wew5 + 0.34
  const TY5 = [s5 + 0.05, s5 + 0.5, s5 + 0.95]
  const TY5b = [jad2 - 0.02, jad2 + 0.42]
  const pos5 = (t: number) => 2 * SKOK + skoki(t, [...TY5, ...TY5b]) + wysun(t, OK5 - 0.16, OK5 + 0.24, SKOK) + wysun(t, OK6 - 0.16, OK6 + 0.24, SKOK)
  const bok5 = (t: number) => schodki(t, 0, [[TY5[0], -0.6], [TY5[1], -1.1], [TY5[2], -1.6], [OK5 - 0.16, 0], [TY5b[0], 0.9], [TY5b[1], 1.6], [OK6 - 0.16, 0]], 0.38)
  const st5 = (t: number) => schodki(t, 0, [[TY5[0], 2], [TY5[1], 4], [TY5[2], 5.5], [OK5 - 0.3, 0], [TY5b[0], -3], [TY5b[1], -5.5], [OK6 - 0.3, 0]], 0.44) + 0.7 * (drga(t, OK5 + 0.1, 3, 5) - drga(t, OK6 + 0.1, 3, 5))
  const v5 = (t: number, i: number) => 0.9 * (i ? k(t, zw1 + 0.3, OK5, IO) : k(t, T(5, 'zwiększ', 2) + 0.1, OK6, IO))
  const k5: Kl[] = [
    { t: s5, az: 4, el: 21, d: 43, cel: [6.6, 29.6, 20], fov: 28 },
    { t: lew + 0.1, az: -2, el: 20, d: 41, cel: [6.4, 29.6, 20], fov: 28 },
    { t: zw1 + 0.4, az: 14, el: 14, d: 32, cel: [7.6, 31.9, 18.8], fov: 28 },
    { t: OK5 + 0.12, az: 18, el: 14, d: 31, cel: [7.8, 31.9, 18.8], fov: 28 },
    { t: jad2 + 0.25, az: 8, el: 20, d: 41, cel: [7.4, 29.6, 20], fov: 28 },
    { t: pra + 0.25, az: 10, el: 20, d: 41, cel: [7.6, 29.6, 20], fov: 28 },
    { t: wew5 - 0.06, az: 3, el: 14, d: 32, cel: [6.4, 31.9, 18.8], fov: 28 },
    { t: OK6, az: -1, el: 14, d: 31, cel: [6.2, 31.9, 18.8], fov: 28 },
    { t: s6 + 0.3, az: -2, el: 21, d: 40, cel: [6.8, 29.6, 20], fov: 28 },
  ]
  B.ujecie({
    od: s5,
    krag: { p: (t) => naPrecie(X1(t), -0.9, 0, 1), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { v: v5(t, 0), kon: 0.28 }, { v: v5(t, 1), kon: 0.28 })
      d.etykiety({ posuw: pos5(t), wystaje: 11, druk: 'kod', ugiecie: 0.8, bokS: skos(bok5(t)) })
      const w2 = k(t, jad2 - 0.1, jad2 + 0.06)
      const ok = Math.max(k(t, OK5 + 0.02, OK5 + 0.18) * (1 - w2), k(t, OK6 + 0.02, OK6 + 0.2))
      linia(d, 0, 0.2, 10.5, ET_X, miesz(CZERW, ZIEL, ok), 0.8, 0.18 * (1 - w2))
      linia(d, 1, 0.2, 10.5, PRAWA, miesz(CZERW, ZIEL, ok), 0.8, 0.18 * w2)
      const st = st5(t)
      const c = waga(lot(t, k5), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(st) }) }
    },
  })
  strzalka(B, lew - 0.06, zw1 + 0.12, (t) => naEt(4, ET_X + 1.25 * bok5(t)), -50, 0, -250, 0, CZERW)
  strzalka(B, pra - 0.06, T(5, 'zwiększ', 2) + 0.1, (t) => naEt(4, PRAWA + 1.25 * bok5(t)), 50, 0, 250, 0, CZERW)
  luk(B, zw1 + 0.26, OK5 + 0.12, (t) => ({ x: KX[1], y: DN0 - SK_V * v5(t, 1) - 0.1 }), -1, ZIEL)
  luk(B, T(5, 'zwiększ', 2) + 0.08, OK6 + 0.14, (t) => ({ x: KX[0], y: DN0 - SK_V * v5(t, 0) - 0.1 }), -1, ZIEL)
  para(B, ['etykiety w lewo', lew - 0.06], ['zewnętrzny mocniej', zew5 - 0.06], jad2 - 0.1)
  para(B, ['etykiety w prawo', pra - 0.06], ['wewnętrzny mocniej', wew5 - 0.06], s6 - 0.12)
  for (const a of [...TY5, ...TY5b]) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('wysun', lew, 0.5)
  B.dz('pokretlo', OK5, 1)
  B.dz('druk', OK5 - 0.1, 0.42, { dl: 0.36 })
  B.dz('klik', OK5 + 0.26, 0.7)
  B.dz('wysun', pra, 0.5)
  B.dz('pokretlo', OK6, 1)
  B.dz('druk', OK6 - 0.1, 0.42, { dl: 0.36 })
  B.dz('klik', OK6 + 0.26, 0.7)

  // ═════ 6. Jaśniej po lewej: wewnętrzny mocniej. Jaśniej po prawej: zewnętrzny mocniej ═════
  const jas6 = T(6, 'jaśniejszy')
  const zw6 = T(6, 'zwiększ')
  const wew6 = T(6, 'wewnętrzny')
  const po2 = T(6, 'po', 2)
  const zw6b = T(6, 'zwiększ', 2)
  const zew6 = T(6, 'zewnętrzny')
  const OK7 = wew6 + 0.4
  const OK8 = zew6 + 0.42
  const pos6 = (t: number) => 10 * SKOK + skoki(t, [s6 + 0.12, OK7 - 0.12, po2 - 0.08, OK8 - 0.12], 0.4)
  const v6 = (t: number, i: number) => 0.95 * (i ? k(t, zw6b + 0.05, OK8, IO) : k(t, zw6 + 0.05, OK7, IO))
  // blada strona jest wyżej: po lewej → kadr leci w prawo (st < 0)
  const st6 = (t: number) => schodki(t, 0, [[s6 + 0.2, -5], [OK7 - 0.3, 0], [po2 - 0.08, 5], [OK8 - 0.3, 0]], 0.44) + 0.7 * (drga(t, OK8 + 0.1, 3, 5) - drga(t, OK7 + 0.1, 3, 5))
  const k6: Kl[] = [
    { t: s6, az: -2, el: 35, d: 36, cel: [6.6, 27.8, 21.2], fov: 28 },
    { t: jas6 + 0.4, az: -8, el: 34, d: 31, cel: [5.6, 27.9, 21.2], fov: 28 },
    { t: zw6 + 0.1, az: -4, el: 25, d: 31, cel: [5.6, 30.3, 20], fov: 28 },
    { t: OK7, az: -1, el: 24, d: 31, cel: [5.8, 30.5, 20], fov: 28 },
    { t: po2 + 0.35, az: 9, el: 34, d: 32, cel: [7.6, 27.9, 21.2], fov: 28 },
    { t: zw6b + 0.1, az: 9, el: 25, d: 31, cel: [7.8, 30.3, 20], fov: 28 },
    { t: OK8, az: 7, el: 24, d: 31, cel: [7.6, 30.5, 20], fov: 28 },
    { t: s7 + 0.3, az: 2, el: 30, d: 35, cel: [7, 29.2, 20.6], fov: 28 },
  ]
  B.ujecie({
    od: s6,
    krag: { p: naEt(3, ET_X + 1), dl: 0.36 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { v: v6(t, 0), kon: 0.28 }, { v: v6(t, 1), kon: 0.28 })
      d.etykiety({ posuw: pos6(t), wystaje: 12, druk: 'kod', ugiecie: 0.8 })
      d.wydruk.gestosc({ od: -1e6, l: BLADE_L, p: 1 }, { od: 11 * SKOK, l: 1, p: 1 }, { od: 12 * SKOK, l: 1, p: BLADE_L }, { od: 13 * SKOK, l: 1, p: 1 })
      const st = st6(t)
      const c = waga(lot(t, k6), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(st) }) }
    },
  })
  luk(B, zw6 + 0.02, OK7 + 0.12, (t) => ({ x: KX[0], y: DN0 - SK_V * v6(t, 0) }), -1, ZIEL)
  luk(B, zw6b + 0.02, OK8 + 0.14, (t) => ({ x: KX[1], y: DN0 - SK_V * v6(t, 1) }), -1, ZIEL)
  para(B, ['jaśniej po lewej', jas6 - 0.04], ['wewnętrzny mocniej', wew6 - 0.06], po2 - 0.18)
  para(B, ['jaśniej po prawej', po2 - 0.02], ['zewnętrzny mocniej', zew6 - 0.06], s7 - 0.12)
  B.dz('druk', s6 + 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', s6 + 0.5, 0.6)
  B.dz('pokretlo', OK7, 1)
  B.dz('druk', OK7 - 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', OK7 + 0.28, 0.7)
  B.dz('druk', po2 - 0.08, 0.42, { dl: 0.36 })
  B.dz('pokretlo', OK8, 1)
  B.dz('druk', OK8 - 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', OK8 + 0.28, 0.7)

  // ═════ 7. Górna nakrętka schodzi na dolną i ją blokuje; kilka etykiet, wahania gasną ═════
  const zab = T(7, 'zablokuj')
  const BL0 = T(7, 'górną') + 0.02
  const BL1 = T(7, 'nakrętką') + 0.32
  const wyd = T(7, 'wydrukuj')
  const TY7 = [wyd, wyd + 0.46, wyd + 0.92]
  const kon7 = (t: number, i: number) => 0.34 * (1 - (i ? k(t, BL1 - 0.55, BL1, IN) : k(t, BL0 - 0.6, BL0, IN)))
  const st7 = (t: number) => schodki(t, 0, [[BL0 - 0.1, 2.2], [BL1 - 0.1, -2.2], [wyd - 0.16, 3.2], [TY7[1], -1.6], [TY7[2], 0]], 0.42)
  const bok7 = (t: number) => schodki(t, 0, [[TY7[0], -0.6], [TY7[1], 0.3], [TY7[2], 0]], 0.42)
  const k7: Kl[] = [
    { t: s7, az: 0, el: 14, d: 24, cel: [2.4, 33.8, 18], fov: 28 },
    { t: zab, az: 6, el: 11, d: 16.5, cel: [1.6, 34.3, 18.2], fov: 28 },
    { t: BL0, az: 9, el: 11, d: 16, cel: [1.8, 34.3, 18.2], fov: 28 },
    { t: BL1 - 0.16, az: 22, el: 11, d: 16.5, cel: [6.2, 34.3, 18.2], fov: 28 },
    { t: BL1 + 0.12, az: 24, el: 11, d: 16.5, cel: [6.2, 34.3, 18.2], fov: 28 },
    { t: wyd + 0.55, az: 6, el: 29, d: 39, cel: [7, 27.8, 20.6], fov: 28 },
    { t: s8 + 0.3, az: -3, el: 31, d: 37, cel: [6.8, 27.8, 20.8], fov: 28 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: [KX[1], yNakr(0.95), PRET[0] + 0.9], dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { v: 0.5, kon: kon7(t, 0) }, { v: 0.5, kon: kon7(t, 1) })
      d.etykiety({ posuw: 14 * SKOK + skoki(t, TY7), wystaje: 12, druk: 'kod', ugiecie: 0.8, bokS: skos(bok7(t)) })
      const u = k(t, wyd - 0.1, wyd + 0.3)
      linia(d, 0, 0.2, lerp(0.2, 11.5, u), ET_X, miesz(CZERW, ZIEL, k(t, TY7[2] + 0.2, TY7[2] + 0.4)), 0.8, 0.18)
      const st = st7(t)
      const c = waga(lot(t, k7), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(t > wyd - 0.2 ? st : 0) }) }
    },
  })
  luk(B, BL0 - 0.46, BL0 + 0.12, (t) => ({ x: KX[0], y: DN0 - SK_V * 0.5 + GR + kon7(t, 0) + 0.15 }), -1, ZIEL, 1.3)
  luk(B, BL1 - 0.42, BL1 + 0.14, (t) => ({ x: KX[1], y: DN0 - SK_V * 0.5 + GR + kon7(t, 1) + 0.15 }), -1, ZIEL, 1.3)
  B.napis('zablokuj górną nakrętką', zab - 0.04, wyd - 0.06, { y: 930 })
  B.napis('kilka etykiet na próbę', T(7, 'kilka') - 0.04, s8 - 0.1, { x: 1500, y: 96 })
  B.dz('szum', s7 + 0.2, 0.35)
  B.dz('pokretlo', BL0, 0.9)
  B.dz('uderzenie', BL0 + 0.01, 0.5)
  B.dz('pokretlo', BL1, 0.9)
  B.dz('uderzenie', BL1 + 0.01, 0.5)
  for (const a of TY7) B.dz('druk', a, 0.42, { dl: 0.36 })
  B.dz('klik', TY7[2] + 0.36, 0.8)

  // ═════ 8. Od słabego w górę: stop, gdy druk wyraźny. Za mocno: czerwień i starty pasek grzejny ═════
  const naj = T(8, 'najmniejszy')
  const wyr = T(8, 'wyraźny')
  const zam = T(8, 'za')
  const zuz = T(8, 'zużywa')
  const NAK0 = T(8, 'ma') - 0.04
  const STOP8 = NAK0 + 1.25 // nakrętki stają; do słowa „wyraźny” wyjeżdża już pełny druk
  const MOC8 = T(8, 'mocny') + 0.12
  const D8 = [NAK0 + 0.3, NAK0 + 0.6, NAK0 + 0.9, STOP8] // chwile, w których druk robi się mocniejszy
  const G8 = [0.12, 0.34, 0.6, 0.82, 1]
  const pos8 = (t: number) => 20 * SKOK + 8 * bieg(t, s8 + 0.1, wyr + 0.55, 1)
  const v8 = (t: number) => lerp(-0.45, 0.35, k(t, NAK0, STOP8, (x) => x)) + 1.35 * k(t, zam, MOC8, IN)
  const k8: Kl[] = [
    { t: s8, az: -11, el: 27, d: 36, cel: [6.4, 29.4, 20.2], fov: 28 },
    { t: naj, az: -5, el: 26, d: 34, cel: [6.6, 29.6, 20.2], fov: 28 },
    { t: wyr + 0.3, az: 5, el: 25, d: 33, cel: [7, 29.4, 20.2], fov: 28 },
    { t: MOC8, az: 12, el: 13, d: 28, cel: [6.6, 32.6, 18.6], fov: 28 },
    { t: zuz + 0.2, az: 13, el: 12, d: 27, cel: [6.4, 32.4, 18.6], fov: 28 },
  ]
  const p8 = (d: Drukarka, t: number): Kadr => {
    d.otworz(1)
    const v = v8(t)
    dociski(d, { v, kon: 0.2 }, { v, kon: 0.2 })
    d.etykiety({ posuw: pos8(t), wystaje: 12, druk: 'kod', ugiecie: 0.8 })
    const q = D8.map((a) => pos8(a) + 1.4)
    d.wydruk.gestosc({ od: -1e6, l: G8[0], p: G8[0] }, ...q.map((od, i) => ({ od, l: G8[i + 1], p: G8[i + 1] })))
    // oba dociski naraz: kadr nie przechyla się, tylko siada
    const c = lot(t, k8)
    return { ...c, dy: (c.dy ?? 0) + 0.02 * k(t, MOC8 - 0.1, MOC8, IN) + 0.012 * drga(t, MOC8, 8, 8) }
  }
  B.ujecie({ od: s8, krag: { p: naEt(3, SRX), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } } })
  B.ujecie({ od: MOC8 - 0.06, krag: { p: (t) => [KX[1], yNakr(v8(t)), PRET[0] + 0.9], dl: 0.32 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono({ ...cien(c), podloga: false }) } } })
  for (const i of [0, 1]) {
    luk(B, NAK0 + 0.02, STOP8 + 0.12, (t) => ({ x: KX[i], y: DN0 - SK_V * v8(t) }), -1, ZIEL)
    luk(B, zam + 0.02, zuz - 0.12, (t) => ({ x: KX[i], y: DN0 - SK_V * v8(t) - 0.1 }), -1, TUSZ)
  }
  const k8b: Kl[] = [
    { t: zuz - 0.1, az: -16, el: -27, d: 34, cel: [3.2, 29.6, 18.4], fov: 28 },
    { t: zuz + 0.45, az: 2, el: -30, d: 19, cel: [3.8, 30.1, 18.9], fov: 28 },
    { t: s9, az: 16, el: -30, d: 13, cel: [5.6, 30.2, 19], fov: 28 },
  ]
  const PASEK: V3 = [4.6, 29.9, 19.2]
  B.ujecie({
    od: zuz - 0.08,
    krag: { p: [SRX, 29.6, 20.4], dl: 0.34 },
    poza: (d, t) => {
      samaGlowica(d)
      zuzycie(d, k(t, zuz + 0.12, s9 - 0.25, (x) => x))
      d.glowica.position.x = t > zuz + 0.1 && t < s9 - 0.25 ? 0.045 * Math.sin(t * 95) : 0
      return { kadr: lot(t, k8b), ust: czerwono({ podloga: false, cienR: 13, cienCel: [4, 29, 17], klucz: [10, 20, 46], kluczSila: 1.8 }) }
    },
  })
  B.napis('najmniejszy docisk', naj - 0.04, wyr - 0.2, { x: 1500, y: 96 })
  B.napis('druk wyraźny – stop', wyr - 0.06, zam - 0.06, { x: 1500, y: 96 })
  B.napis('za mocno', zam + 0.02, zuz - 0.12, { rozm: 72, x: 1500, y: 96 })
  B.napis('głowica się zużywa', zuz, s9 - 0.3, { y: 900 })
  B.dz('druk', s8 + 0.1, 0.4, { dl: wyr + 0.45 - s8 })
  B.dz('pokretlo', NAK0 + 0.55, 0.6)
  B.dz('pokretlo', STOP8, 0.9)
  B.dz('klik', wyr, 0.8)
  B.dz('pokretlo', zam + 0.18, 0.8)
  B.dz('prasa', MOC8, 1)
  B.dz('lampka', MOC8 - 0.04, 0.7)
  B.dz('szum', zuz + 0.05, 0.45)
  B.dz('oderwij', zuz + 0.4, 0.5)
  B.dz('oderwij', zuz + 0.8, 0.45)

  // ═════ 9. Zielone zalanie na wejściu muzyki (43,5 s): waga staje w poziomie, etykiety prosto, druk równy, GOTOWE ═════
  const MOC = 43.5
  const pros = T(9, 'prosto')
  const rowny = T(9, 'równy')
  const got = T(9, 'gotowe')
  const G0 = got - 0.06
  const G1 = s10 + 0.12
  const k9: Kl[] = [
    { t: MOC - 0.26, az: -20, el: 8, d: 104, cel: [0, 22, 3], fov: 28 },
    { t: MOC + 0.12, az: -15, el: 9, d: 96, cel: [0, 22.4, 4], fov: 28 },
    { t: pros + 0.02, az: -3, el: 41, d: 24, cel: [1.0, 25.6, 22.6], fov: 28 },
    { t: rowny, az: 4, el: 42, d: 27, cel: [SRX, 25.4, 22.8], fov: 28 },
    { t: got - 0.14, az: 8, el: 6, d: 118, cel: [0, 25.8, 0], fov: 28 },
    { t: s10 + 0.5, az: 1, el: 6, d: 115, cel: [0, 25.8, 0], fov: 28 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k9, { dryf: 0 }), szer: 0.68, maxH: 12.4 })
  B.ujecie({
    od: MOC - 0.26,
    krag: { p: PASEK, dl: 0.36 },
    poza: (d, t) => {
      dociski(d, { v: 0.5 }, { v: 0.5 })
      const p = 3 + bieg(t, MOC - 0.3, rowny + 0.5, 4.6)
      d.etykiety({ posuw: p, wystaje: Math.min(16, p - 0.6), druk: 'kod', ugiecie: 0.8 })
      linia(d, 0, 0.2, lerp(0.2, 12.5, k(t, pros - 0.3, pros + 0.35, IO)), ET_X, '#0C6B33', 0.8, 0.18 * (1 - k(t, got - 0.5, got - 0.25)))
      const st = -6 * (1 - k(t, MOC - 0.24, MOC, IN)) + 1.3 * drga(t, MOC, 3.2, 5)
      const c = waga(lot(t, k9), st)
      s9w(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, { ...cien(c), podloga: t > got - 0.4 || t < MOC + 0.5 }) }
    },
  })
  B.napis('etykiety idą prosto', T(9, 'idą') - 0.04, T(9, 'druk') - 0.12)
  B.napis('druk równy', T(9, 'druk') - 0.02, got - 0.34)
  B.dz('lampka', MOC - 0.24, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC - 0.2, 0.4, { dl: rowny + 0.6 - MOC })
  B.dz('wysun', pros, 0.4)
  B.dz('szum', got - 0.4, 0.45)
  B.dz('uderzenie', G0 + 0.02, 1)

  // ═════ 10. Dalej krzywo: głowica albo wałek. Waga już nie wraca do poziomu; serwis ═════
  const glo = T(10, 'głowica')
  const wal = T(10, 'wałek')
  const zle = T(10, 'źle')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: s10 + 0.1, az: 26, el: 13, d: 84, cel: [1, 26, 6], fov: 28 },
    { t: glo - 0.05, az: 15, el: 9, d: 40, cel: [3.6, 30.2, 19.6], fov: 28 },
    { t: wal, az: 11, el: 8, d: 34, cel: [3.6, 29.6, 19.8], fov: 28 },
    { t: zle + 0.1, az: 5, el: 8, d: 30, cel: [3.6, 29.4, 20], fov: 28 },
    { t: zgl + 0.4, az: 2, el: 8, d: 29, cel: [3.6, 29.4, 20], fov: 28 },
  ]
  const WAL: V3 = [SRX, 27.7, 19.8]
  B.ujecie({
    od: G1 + 0.02,
    krag: { p: naEt(3, SRX), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      otwarta(d, 1)
      dociski(d)
      d.tasma.g.visible = d.wydruk.g.visible = false
      panel(d, ['r', 'y', null, null, null])
      d.pokaz(OTW)
      const kg = -0.045 * k(t, glo - 0.04, glo + 0.24, OUT) - 0.008 * drga(t, glo + 0.14, 7, 7)
      const kw = 0.05 * k(t, wal - 0.04, wal + 0.24, OUT) + 0.01 * drga(t, wal + 0.14, 7, 7)
      d.glowica.rotation.z = kg
      d.glowica.position.y += -kg * -SRX
      d.walek.rotation.z = kw
      const wpop = (i: number, y: number, z: number, u: number, kol: string) => u > 0.01 && d.dod.wstega(i, [[z, y - 0.07], [z, y + 0.07]], SRX - 7 * u, 14 * u, kol)
      wpop(0, 30.78, 21.2, k(t, glo + 0.1, glo + 0.4, OUT), CZERW)
      wpop(1, 27.7, 21.2, k(t, wal + 0.1, wal + 0.4, OUT), CZERW)
      const st = schodki(t, 0, [[s10 + 0.16, 4], [glo - 0.04, 2.5], [wal, -3], [zle, 4.5]], 0.46)
      const c = waga(lot(t, k10), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: t < glo, tlo: tloWagi(st) }) }
    },
  })
  B.podpis('głowica', [7.4, 32.2, 20.6], glo - 0.02, zgl - 0.16, 480, -170)
  B.podpis('wałek', [8.0, 28.5, 19.4], wal + 0.04, zgl - 0.16, 440, 190)
  B.napis('źle zamontowane', zle - 0.06, zgl - 0.16, { y: 930 })
  B.dz('szum', s10 + 0.3, 0.45)
  B.dz('dzwignia', glo + 0.1, 0.6)
  B.dz('dzwignia', wal + 0.1, 0.7)
  B.dz('uderzenie', zle, 0.5)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: WAL, F: 1.15, przes: [-3.4, 5, 0], reszta: (d) => dociski(d) })
  return q
}

export const Zt510Docisk = utworzFilm('ZT510', docisk)
