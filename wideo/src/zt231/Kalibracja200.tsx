import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { ROZMIAR, monitorOkien, warstwa } from '../zd220/okna'
import { CZERW, IOQ, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { CZERWONY, CZUJ, DROGA, ET_X, SCIANA, SKOK, SZER, S_CZUJ, ZIELONY, tor, torKalki, type Drukarka } from './model'
import { BLEDY, GORA200, GOTOWA, KL, PODK, RDY, bezObudowy, kadry200, kalibracja200, menu200, poz, type Kal200 } from './Zestaw200'
import { Budowa, CZ, NAW_KAT, ZIEL, ZOLTE, cien, haslo, panel, scenaKoncowa, trzymaj, tylkoPustka, utworzFilm, wcis, zalane, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: po kalibracji drukarka dalej gubi etykiety (STATUS i SUPPLIES na czerwono, ZT230: MEDIA OUT / LOAD MEDIA).
// Motyw: odmierzanie odstępów. Cyrkiel o dwóch nóżkach kroczy po pasie etykiet i szuka przerwy: przy złym ustawieniu trafia obok
// (czerwona kreska w poprzek etykiety), po dobrej kalibracji każdy krok trafia w przerwę (zielona kreska). Te same kroki prowadzą
// przez kadr następną scenę: najpierw nierówne, po kalibracji równe. Odległości (ścianka, przerwa) mierzą dwie kreski wymiaru.

type Tx = (t: number) => number
const NIC = 'M0 0Z'
const ZLE = CZERW

// ───────────────────────── cyrkiel ─────────────────────────

type Pkt = [number, number]
const Svg: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity }}>{children}</svg>
)
/** sam przyrząd w punktach ekranu: przegub i dwie nóżki; g = grubość nóżki przy przegubie (px) */
const Nozki: React.FC<{ o: Pkt; a: Pkt; b: Pkt; g: number; kol?: string }> = ({ o, a, b, g, kol = TUSZ }) => {
  const noga = ([x, y]: Pkt) => {
    const d = Math.hypot(x - o[0], y - o[1]) || 1
    const [nx, ny] = [(-(y - o[1]) / d) * (g / 2), ((x - o[0]) / d) * (g / 2)]
    // zwęża się do ostrza
    return `M${o[0] + nx} ${o[1] + ny}L${x + nx * 0.16} ${y + ny * 0.16}L${x - nx * 0.16} ${y - ny * 0.16}L${o[0] - nx} ${o[1] - ny}Z`
  }
  const up: Pkt = [2 * o[0] - (a[0] + b[0]) / 2, 2 * o[1] - (a[1] + b[1]) / 2]
  const du = Math.hypot(up[0] - o[0], up[1] - o[1]) || 1
  const tr: Pkt = [o[0] + ((up[0] - o[0]) / du) * g * 2.6, o[1] + ((up[1] - o[1]) / du) * g * 2.6]
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${o[0]} ${o[1]}L${tr[0]} ${tr[1]}`} stroke="#FFFFFF" strokeWidth={g * 1.25} fill="none" />
      <path d={noga(a) + noga(b)} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={g * 0.5} />
      <circle cx={o[0]} cy={o[1]} r={g * 1.3} fill="#FFFFFF" />
      <path d={`M${o[0]} ${o[1]}L${tr[0]} ${tr[1]}`} stroke={kol} strokeWidth={g * 0.72} fill="none" />
      <path d={noga(a) + noga(b)} fill={kol} />
      <circle cx={o[0]} cy={o[1]} r={g * 1.02} fill={kol} />
      <circle cx={o[0]} cy={o[1]} r={g * 0.34} fill="#FFFFFF" />
    </g>
  )
}
/** m = odległość od czoła pasa (cm), t = chwila lądowania nóżki, ok = trafiła w przerwę, bez = nóżka nie zostawia kreski */
type Stopa = { m: number; t: number; ok: boolean; bez?: boolean }
type Krocz = {
  od: number
  doo: number
  poza: Poza
  /** położenie czoła pasa w chwili t; stopa stoi w punkcie s = czolo(t) − m */
  czolo: Tx
  /** punkt pasa: s = odległość wzdłuż, x = 0..1 w poprzek */
  p: (s: number, x: number) => V3
  gora: V3 // kierunek, w którym stoi przyrząd (jednostkowy)
  stopy: Stopa[]
  dl?: number // czas przełożenia nóżki
  noga?: number // długość nóżki (cm)
  brzeg?: number // x stóp w poprzek pasa
  smin?: number // bliżej drukarki stopa jest schowana
  smax?: number // dalej pasa już nie widać
  kresek?: [number, number] // zasięg kreski w poprzek
  widac?: Tx
}
/** cyrkiel kroczy po pasie; każde lądowanie zostawia w poprzek pasa kreskę: zieloną w przerwie, czerwoną obok */
const krocz = (B: Budowa, q: Krocz) => {
  const { dl = 0.24, noga = 8.4, brzeg = 1, smin = 0.1, smax = 13.7, kresek = [-0.04, 1.04] } = q
  B.N.push({
    od: q.od,
    doo: q.doo,
    poza: q.poza,
    el: (t, c) => {
      const W = q.czolo(t)
      const S = q.stopy
      let i = 1
      while (i + 1 < S.length && t >= S[i + 1].t) i++
      const n = S[i + 1]
      const u = n ? k(t, n.t - dl, n.t, IO) : 0
      const sA = W - lerp(S[i - 1].m, n ? n.m : 0, u) // nóżka, która teraz idzie
      const sB = W - S[i].m
      const w = (s: number, h = 0, x = brzeg): V3 => { const r = q.p(s, x); return [r[0] + q.gora[0] * h, r[1] + q.gora[1] * h, r[2] + q.gora[2] * h] }
      const A = w(sA, 2.4 * Math.sin(Math.PI * u))
      const Bp = w(sB)
      const roz = Math.hypot(A[0] - Bp[0], A[1] - Bp[1], A[2] - Bp[2])
      const h = Math.sqrt(Math.max(4, noga * noga - (roz * roz) / 4))
      const sr = lerp3(w(lerp(W - S[i - 1].m, W - S[i].m, 0.5)), n ? w(lerp(W - S[i].m, W - n.m, 0.5)) : w(sB), u)
      const O: V3 = [sr[0] + q.gora[0] * h, sr[1] + q.gora[1] * h, sr[2] + q.gora[2] * h]
      const e = (v: V3) => naEkran(c, v)
      const [o, a, b] = [e(O), e(A), e(Bp)]
      const cm = Math.hypot(...([0, 1].map((j) => e(w(sB, 1))[j] - b[j]) as Pkt))
      const g = Math.max(12, Math.min(26, 0.42 * cm))
      const kry = q.widac ? q.widac(t) : 1
      return (
        <Svg opacity={k(t, q.od, q.od + 0.1) * (1 - k(t, q.doo - 0.12, q.doo)) * kry}>
          {S.map((z, j) => {
            const s = W - z.m
            const we = j < 2 ? 1 : k(t, z.t - 0.02, z.t + 0.12, OUT)
            if (z.bez || we <= 0 || s < smin || s > smax) return null
            const P = lerp(0.5, kresek[1], we)
            const L = lerp(0.5, kresek[0], we)
            const [x0, y0] = e(w(s, 0.03, L))
            const [x1, y1] = e(w(s, 0.03, P))
            const gr = Math.max(7, 0.2 * cm)
            return <g key={j}><path d={`M${x0} ${y0}L${x1} ${y1}`} stroke="#FFFFFF" strokeWidth={gr * 1.7} strokeLinecap="round" /><path d={`M${x0} ${y0}L${x1} ${y1}`} stroke={z.ok ? ZIEL : ZLE} strokeWidth={gr} strokeLinecap="round" /></g>
          })}
          <Nozki o={o} a={a} b={b} g={g} />
        </Svg>
      )
    },
  })
  q.stopy.forEach((z, j) => { if (j > 1 && z.t > q.od && z.t < q.doo) B.dz(z.ok ? 'klik' : 'uderzenie', z.t, z.ok ? 0.7 : 0.6) })
}

/** przejście: wielki cyrkiel robi trzy kroki przez kadr, nowa scena jest za przednią nóżką; kr = punkty lądowania (px), wstecz = z prawej do lewej */
let nrK = 0
const krokami = (B: Budowa, a: number, o: { kr?: [number, number]; dl?: number; wstecz?: boolean; g?: number } = {}) => {
  const { kr = [640, 1280], dl = 0.6, wstecz = false, g = 40 } = o
  const X = [-560, -40, kr[0], kr[1], 1990]
  const D = dl / 3
  const stopy = (t: number): [number, number, number, number] => {
    const i = Math.max(0, Math.min(2, Math.floor((t - a) / D)))
    const u = k(t, a + i * D, a + (i + 1) * D, IO)
    return [lerp(X[i], X[i + 2], u), X[i + 1], u, lerp((X[i] + X[i + 1]) / 2, (X[i + 1] + X[i + 2]) / 2, u)]
  }
  const lustro = (x: number) => (wstecz ? 1920 - x : x)
  nrK++
  B.N.push({
    od: a,
    doo: a + dl,
    el: (t) => {
      const [x, y, u, m] = stopy(t)
      const wy = k(t, a + dl - 0.07, a + dl, (v) => v)
      return <Svg opacity={1 - wy}><Nozki o={[lustro(m), 150]} a={[lustro(x), 1010 - 210 * Math.sin(Math.PI * u)]} b={[lustro(y), 1010]} g={g} /></Svg>
    },
  })
  for (const i of [0, 1, 2]) B.dz('klik', a + (i + 1) * D - 0.02, 0.7)
  B.dz('szum', a + dl * 0.5, 0.3)
  return (t: number) => {
    if (t <= a) return NIC
    if (t >= a + dl) return null
    const [x, y] = stopy(t)
    const e = Math.max(x, y)
    return e <= 0 ? NIC : wstecz ? `M${(1920 - e).toFixed(1)} -20H1940V1100H${(1920 - e).toFixed(1)}Z` : `M-20 -20H${e.toFixed(1)}V1100H-20Z`
  }
}

/** z jednego punktu rozchodzą się dwie kreski wymiaru, między nimi jest nowy obraz; bez wymiaru: zalanie kolorem z diody */
const rozwarcie = (B: Budowa, a: number, dl: number, pkt: (t: number) => Pkt, linia = true) => {
  const g = (t: number) => {
    const [x, y] = pkt(t)
    const u = k(t, a, a + dl, IO)
    const v = k(t, a, a + dl * 0.42, OUT)
    return { L: lerp(x, -40, u), P: lerp(x, 1960, u), G: lerp(y, -30, v), D: lerp(y, 1110, v), y }
  }
  B.N.push({
    od: a,
    doo: a + dl,
    el: (t) => {
      const { L, P, G, D, y } = g(t)
      const kr = `M${L} ${G}V${D}M${P} ${G}V${D}`
      if (!linia) return <Svg><path d={kr} stroke="#FFFFFF" strokeWidth={12} strokeLinecap="round" /></Svg>
      const w = `M${L} ${y}H${P}`
      const kry = 1 - k(t, a + dl * 0.5, a + dl * 0.85)
      return (
        <Svg>
          <path d={w} stroke="#FFFFFF" strokeWidth={24} opacity={kry} />
          <path d={kr} stroke="#FFFFFF" strokeWidth={30} strokeLinecap="round" />
          <path d={w} stroke={TUSZ} strokeWidth={12} opacity={kry} />
          <path d={kr} stroke={TUSZ} strokeWidth={16} strokeLinecap="round" />
        </Svg>
      )
    },
  })
  if (linia) { B.dz('wysun', a + 0.1, 0.55); B.dz('klik', a + 0.02, 0.5) }
  return (t: number) => {
    if (t <= a) return NIC
    if (t >= a + dl) return null
    const { L, P, G, D } = g(t)
    return `M${L.toFixed(1)} ${G.toFixed(1)}H${P.toFixed(1)}V${D.toFixed(1)}H${L.toFixed(1)}Z`
  }
}
/** kolor zalewa kadr z diody */
const zalew = (B: Budowa, a: number, dl: number, kadr: (t: number) => Kadr, p: V3) => rozwarcie(B, a, dl, (t) => naEkran(kadr(t), p) as Pkt, false)

/** wymiar: dwie kreski i linia między nimi; a, b = końce, v = kierunek i długość kresek (cm), licz = wartości nad linią, i = która teraz */
const wymiar = (B: Budowa, q: { od: number; doo: number; poza: Poza; a: (t: number) => V3; b: (t: number) => V3; v: V3; kol?: (t: number) => string; licz?: { w: string[]; i: (t: number) => number }; rozm?: number; gr?: number }) =>
  B.N.push({
    od: q.od,
    doo: q.doo,
    poza: q.poza,
    el: (t, c) => {
      const we = k(t, q.od, q.od + 0.22, OUT)
      const plus = (p: V3, f: number): V3 => [p[0] + q.v[0] * f, p[1] + q.v[1] * f, p[2] + q.v[2] * f]
      const [A, Bq] = [q.a(t), q.b(t)]
      const e = (p: V3) => naEkran(c, p)
      const [a0, a1, b0, b1, ma, mb] = [e(A), e(plus(A, we)), e(Bq), e(plus(Bq, we)), e(plus(A, 0.72 * we)), e(plus(Bq, 0.72 * we))]
      const { gr = 9 } = q
      const kol = q.kol ? q.kol(t) : TUSZ
      const d = `M${a0}L${a1}M${b0}L${b1}M${ma}L${mb}`
      const [tx0, ty0] = [(a1[0] + b1[0]) / 2, Math.min(a1[1], b1[1])]
      return (
        <>
          <Svg opacity={1 - k(t, q.doo - 0.14, q.doo)}>
            <path d={d} stroke="#FFFFFF" strokeWidth={gr * 2} strokeLinecap="round" fill="none" />
            <path d={d} stroke={kol} strokeWidth={gr} strokeLinecap="round" fill="none" />
          </Svg>
          {q.licz && (
            // wartość przewija się jak licznik: stara wyjeżdża w górę, nowa wchodzi od dołu
            <div style={{ position: 'absolute', left: tx0, top: ty0 - 20, transform: 'translate(-50%,-100%)', opacity: 1 - k(t, q.doo - 0.14, q.doo), height: '1.2em', overflow: 'hidden', fontSize: q.rozm ?? 150, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.2, color: TUSZ, whiteSpace: 'pre', textAlign: 'center' }}>
              <div style={{ transform: `translateY(${(-1.2 * q.licz.i(t)).toFixed(4)}em)` }}>
                {q.licz.w.map((w, i) => (
                  <div key={i} style={{ height: '1.2em' }}>{w}</div>
                ))}
              </div>
            </div>
          )}
        </>
      )
    },
  })

// ───────────────────────── pas etykiet widziany z boku ─────────────────────────

const Y = 60 // wysokość pasa w pustej przestrzeni
const GR = 0.07 // etykieta leży tyle nad podkładem
/** kawałek podkładu z osobnymi etykietami; w odróżnieniu od gotowej taśmy przerwa może mieć dowolną szerokość */
const pasBokiem = (d: Drukarka, z0: number, z1: number, ety: [number, number][], x0 = -SZER / 2) => {
  tylkoPustka(d)
  d.tasmy[0].g.visible = true
  d.tasmy[0].ustaw(z0, z1, (s) => [s, Y], x0, 0, 'spod')
  ety.slice(0, 3).forEach(([a, b], i) => {
    const e = d.tasmy[1 + i]
    e.g.visible = true
    e.ustaw(a, b, (s) => [s, Y + GR], x0 + 0.2, 0, 'ciagle', { szer: SZER - 0.4, spod: 'ciagle' })
  })
}
const PUSTKA = (c: Kadr) => jasno({ podloga: false, klucz: [40, 110, 30] as V3, cienCel: c.cel, cienR: 30, cien: 0.3 })

// ───────────────────────── taśma barwiąca przy podniesionej głowicy ─────────────────────────

const GILZA_RN = 1.62
type Barw = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
/** folia napina się przed przednią listwą podniesionej głowicy (bez tego listwa ją przebija) */
const barw = (d: Drukarka, o: Barw = {}) => {
  const kat = o.kat ?? 0
  const T = torKalki(o.rz ?? 3.5, o.rn ?? GILZA_RN, kat, d.wersja)
  const yl = 13.9 + 9.9 * Math.sin(kat)
  let s0 = T.druk + 1.5
  while (s0 < T.L && T.p(s0)[1] < yl) s0 += 0.1
  const w = 0.62 * k(kat, 0.02, 0.2, (v) => v)
  Object.getPrototypeOf(d).barwiaca.call(d, { ...o, zm: 0, zwis: w > 0.003 ? (_: number, s: number) => -w * Math.exp(-(((s - s0) / 1.9) ** 2)) : undefined })
}
const napieta = (d: Drukarka, f: () => void) => {
  d.barwiaca = (o) => (o ? barw(d, o) : Object.getPrototypeOf(d).barwiaca.call(d, null))
  f()
  delete (d as Partial<Drukarka>).barwiaca
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const Z230 = H.w === 'ZT230'
  const { DP, PB: PB0 } = kadry200(H)
  const PB: V3 = Z230 ? PB0 : [PB0[0] - 0.075 * DP, PB0[1] - 0.05 * DP, PB0[2]]
  const BL = BLEDY.etykiety
  const slowo = (tx: string, ref: Kadr, szer: number) => haslo({ tx, ref, gora: GORA200, szer })
  const stan = (d: Drukarka, st: St[], lcd = RDY) => {
    panel(d, st)
    if (Z230) d.lcd(lcd)
  }
  const UG = 0.72
  const WID = { el: 6, cel: [0, 21.8, 0] as V3, fov: 28 }

  // ═════ 1. Cyrkiel mierzy etykiety; drukarka gubi krok; czerwone zalanie z diody ═════
  const s2 = S(2)
  const GUB = T(1, 'gubi')
  const FL = T(1, 'czerwono') - 0.1
  const AL = FL - 0.5 // diody zapalają się na czerwono
  const k1: Kl[] = [
    { t: 0, az: 27, d: 110, ...WID },
    { t: 1.7, az: 12, d: 104, ...WID },
    { t: GUB - 0.26, az: -14, el: 13, d: 50, cel: [2.2, 13.4, 18], fov: 28 },
    { t: GUB + 0.46, az: -18, el: 14, d: 45, cel: [2.2, 12.6, 18.6], fov: 28 },
    { t: AL + 0.12, az: -4, el: 4, d: Z230 ? 15.4 : 13.4, cel: [LED(2)[0], LED(2)[1] + (Z230 ? 0.2 : 0.6), LED(2)[2]], fov: 28 },
    { t: s2 - 0.06, az: 4, el: 4, d: Z230 ? 14.2 : 12.6, cel: [LED(2)[0], LED(2)[1] + (Z230 ? 0.2 : 0.6), LED(2)[2]], fov: 28 },
    { t: T(2, 'kalibracja') + 0.12, az: -10, d: 107, ...WID },
    { t: T(2, 'gdzie') + 0.4, az: -4, d: 102, ...WID },
  ]
  const kd1 = (t: number) => lot(t, k1)
  const w1 = slowo(H.w, lot(0.7, k1, { dryf: 0 }), 0.72)
  // równe porcje po jednej etykiecie, od „gubi” porcje przypadkowe
  const POR: [number, number][] = [[0.1, SKOK], [0.62, SKOK], [1.14, SKOK], [GUB - 0.42, 3.4], [GUB + 0.0, 7.1], [GUB + 0.42, 4.1]]
  const wys1 = (t: number) => 0.5 + SKOK + POR.reduce((s, [a, v]) => s + v * k(t, a, a + 0.3, IO), 0)
  const pasD = (d: Drukarka, W: number, druk: 'puste' | 'druk' = 'puste') => d.etykiety({ posuw: W + 4 * SKOK, wystaje: Math.min(W, 13.6), druk, ugiecie: UG })
  const p1 = (d: Drukarka, t: number) => {
    const W = wys1(t)
    stan(d, t < AL ? GOTOWA : BL.st(t), t < AL ? RDY : BL.lcd)
    d.barwiaca({ posuw: W })
    pasD(d, W)
    return kd1(t)
  }
  const p1j: Poza = (d, t) => { const c = p1(d, t); w1(d, c, 1 - k(t, 1.75, 1.9), TUSZ); return { kadr: c, ust: jasno(cien(c)) } }
  B.ujecie({ od: 0, doo: FL + 0.6, poza: p1j })
  const naDruk = (s: number, x: number): V3 => { const [z, y] = tor(s, UG); return [ET_X + x * SZER, y + 0.04, z] }
  // m rośnie w stronę drukarki: przerwy są co SKOK od czoła; po „gubi” stopa ląduje na etykiecie
  const g3 = POR.slice(0, 3).reduce((s, [, v]) => s + v, 0)
  krocz(B, {
    od: 0,
    doo: AL + 0.02,
    poza: p1j,
    czolo: wys1,
    p: naDruk,
    gora: [0.1, 0.8, 0.59],
    stopy: [
      { m: 0, t: -2, ok: true },
      { m: SKOK, t: -1, ok: true },
      { m: 2 * SKOK, t: 0.52, ok: true },
      { m: 3 * SKOK, t: 1.04, ok: true },
      { m: 4 * SKOK, t: 1.56, ok: true },
      { m: g3 + SKOK + 2.6, t: GUB - 0.02, ok: false },
      { m: g3 + SKOK + 8.4, t: GUB + 0.4, ok: false },
    ],
  })
  B.dz('szum', 0.05, 0.4)
  for (const [a] of POR) B.dz('druk', a, 0.4, { dl: 0.3 })
  B.dz('szum', AL - 0.2, 0.4)
  B.dz('lampka', AL, 1)
  B.dz('uderzenie', FL + 0.24, 1)

  // ═════ 2. KALIBRACJA; co drukarka ma zapamiętać; podkład i etykieta w czujniku ═════
  const KA = T(2, 'kalibracja') - 0.1
  const N2 = T(2, 'gdzie') - 0.26
  const w2 = slowo('KALIBRACJA', lot(KA + 0.6, k1, { dryf: 0 }), 0.78)
  const zc1 = zalew(B, FL, 0.5, kd1, LED(0))
  B.ujecie({ od: FL, doo: N2 + 0.7, sc: zc1, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.ujecie({ od: KA, doo: N2 + 0.7, sc: krokami(B, KA, { kr: [820, 1330], dl: 0.5 }), poza: (d, t) => { const c = p1(d, t); w2(d, c, 1, '#FFFFFF'); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.dz('uderzenie', KA + 0.42, 0.7)

  const CZU2 = T(2, 'czujnik') - 0.3
  // pas z boku: etykiety po 5,1 cm, przerwa 0,3 cm
  const LE: [number, number][] = [[-7.95, -2.85], [-2.55, 2.55], [2.85, 7.95]]
  const k2: Kl[] = [
    { t: N2, az: 62, el: 30, d: 32, cel: [1, Y + 1.2, 1.4], fov: 28 },
    { t: T(2, 'kończy') + 0.1, az: 72, el: 26, d: 26, cel: [1, Y + 1.3, 0.4], fov: 28 },
    { t: CZU2 + 0.6, az: 82, el: 23, d: 23, cel: [1, Y + 1.2, 0.6], fov: 28 },
  ]
  const p2: Poza = (d, t) => { pasBokiem(d, -14, 14, LE); const c = lot(t, k2); return { kadr: c, ust: PUSTKA(c) } }
  B.ujecie({ od: N2, doo: CZU2 + 0.7, sc: krokami(B, N2, { kr: [470, 1400] }), poza: p2 })
  const KE = T(2, 'kończy') + 0.18
  krocz(B, {
    od: N2 + 0.42,
    doo: CZU2 + 0.02,
    poza: p2,
    czolo: () => 0,
    p: (s, x) => [-SZER / 2 + x * SZER, Y + GR, -s],
    gora: [0, 1, 0],
    noga: 5.6,
    smin: -99,
    smax: 99,
    stopy: [{ m: -8.1, t: -2, ok: true }, { m: -2.7, t: -1, ok: true }, { m: 2.7, t: KE, ok: true }],
  })
  B.podpis('koniec etykiety', [SZER / 2 - 0.4, Y + GR, 2.55], KE - 0.02, CZU2 - 0.08, 300, 150, { poza: p2 })

  const s3 = S(3)
  const POD = T(2, 'podkład')
  const ETY = T(2, 'etykietę')
  const SEN = { az: 34, el: 23, d: 14, cel: [-1, 10.7, 7.8] as V3, fov: 30 }
  const k2b: Kl[] = [
    { t: CZU2, ...SEN, az: 52, el: 26, d: 30, cel: [1.2, 11.4, 8.4] },
    { t: POD - 0.2, ...SEN, az: 40 },
    { t: s3 + 0.5, ...SEN, az: 27, d: 12.2 },
  ]
  // podkład bez etykiet w szczelinie, potem wjeżdża etykieta
  const pas2 = (d: Drukarka, t: number) => {
    const gr = S_CZUJ - 1.5 + 4 * k(t, ETY - 0.2, ETY + 0.18, IO) - 2.4 * (1 - k(t, CZU2, POD - 0.06, IO))
    d.etykiety({ posuw: gr + 6 * SKOK, wystaje: gr, druk: 'puste', ugiecie: UG })
    d.wydruk.g.visible = false
    d.tasmy[0].ustaw(gr, 1.2, (s) => tor(s, UG), ET_X, 0, 'spod')
    d.tasmy[0].g.visible = true
    const jest = gr > S_CZUJ ? 1 : 0
    d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest, 1, 0)
  }
  const bezGlowicy = (d: Drukarka) => {
    bezObudowy(d)
    d.glowica.visible = d.kalka.visible = d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = false
  }
  const p2b: Poza = (d, t) => { bezGlowicy(d); pas2(d, t); const c = lot(t, k2b); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }
  B.ujecie({ od: CZU2, doo: s3 + 0.6, sc: rozwarcie(B, CZU2, 0.46, (t) => naEkran(lot(t, k2), [2, Y, 2.7]) as Pkt), poza: p2b })
  B.napis('podkład w czujniku', POD - 0.08, ETY - 0.16)
  B.napis('etykieta w czujniku', ETY - 0.04, s3 - 0.02)
  B.dz('nasun', POD - 0.1, 0.5)
  B.dz('lampka', POD, 0.6)
  B.dz('nasun', ETY - 0.1, 0.5)
  B.dz('klik', ETY + 0.1, 0.8)

  // ═════ 3. Kurz w czujnikach: pokrywa, głowica, sprężone powietrze ═════
  const N3 = s3 - 0.04
  const POK = T(3, 'otwórz') - 0.04
  const PDN = T(3, 'podnieś') - 0.02
  const WYD = T(3, 'wydmuchaj') - 0.08
  const s4 = S(4)
  const CIEM = { tlo: '#1D2730', podloga: false, cien: 0.4, cienR: 9, cienCel: [0, 10.4, 7.5] as V3, kluczSila: 1.6, klucz: [10, 34, 30] as V3, niebo: 0.62, otoczenie: 0.34 }
  const k3: Kl[] = [
    { t: N3, az: 28, el: 20, d: 12, cel: [-1.5, 10.5, 7.5], fov: 30 },
    { t: POK - 0.3, az: 50, el: 15, d: 8.8, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: WYD - 0.2, az: 58, el: 14, d: 8.6, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: WYD + 0.4, az: 60, el: 13, d: 8, cel: [-1.6, 10.42, 7.5], fov: 30 },
    { t: s4 + 0.4, az: 70, el: 16, d: 10.6, cel: [-1.3, 10.45, 7.5], fov: 30 },
  ]
  const DM = T(3, 'kurz') + 0.06 // podmuch
  const p3: Poza = (d, t) => {
    d.obudowa(false)
    d.glowica.visible = d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.mech.visible = d.prowadnica.visible = false
    const b = k(t, DM, DM + 0.8, (x) => x)
    d.ustawKurz(t < DM + 0.86 ? 0.5 + 0.5 * k(t, N3, N3 + 0.9, (x) => x) : 0, t, b)
    d.tasma.g.visible = d.wydruk.g.visible = d.rolka.visible = false
    d.swiatlo(CZERWONY, lerp(0.3, 1, k(t, DM + 0.1, DM + 0.6)), 0)
    const r = k(t, WYD - 0.02, DM - 0.04, OUT) - k(t, s4 - 0.42, s4 - 0.1, IN)
    d.rurka.visible = r > 0.001
    d.rurka.position.set(lerp(9, 0.5, r), CZUJ.y + 0.06, CZUJ.z + 0.35)
    d.rurka.rotation.set(0, -0.2, 0.05)
    const c = lot(t, k3)
    return { kadr: c, ust: CIEM }
  }
  B.ujecie({ od: N3, doo: s4 + 0.6, sc: krokami(B, N3, { kr: [820, 1320] }), poza: p3 })
  B.podpis('kurz w czujniku', [-2.1, 10.2, 7.7], T(3, 'wyczyść') - 0.08, POK - 0.16, 430, -270, { poza: p3 })
  // między zbliżeniami: pokrywa i głowica w górę
  const X3 = POK - 0.14
  const X3b = WYD - 0.36
  const k3b: Kl[] = [
    { t: X3, az: 20, el: 10, d: 118, cel: [0, 20.6, 0], fov: 28 },
    { t: POK + 0.6, az: 36, el: 12, d: 100, cel: [0.6, 20, 3], fov: 28 },
    { t: PDN + 0.3, az: 48, el: 13, d: 56, cel: [2, 17, 10], fov: 28 },
    { t: X3b + 0.5, az: 54, el: 14, d: 42, cel: [1.6, 15, 11], fov: 28 },
  ]
  const p3b: Poza = (d, t) => {
    const c = lot(t, k3b)
    stan(d, t < PDN + 0.2 ? BL.st(t) : BLEDY.otwarta.st(0), t < PDN + 0.2 ? BL.lcd : BLEDY.otwarta.lcd)
    d.otworz(k(t, POK, POK + 0.7, IOQ) + 0.012 * drga(t, POK + 0.7, 5, 7))
    const g = k(t, PDN + 0.2, PDN + 0.62, OUT)
    d.dzwignia.rotation.x = 1.35 * k(t, PDN, PDN + 0.36, IO)
    d.glowica.rotation.x = -NAW_KAT * g
    barw(d, { kat: NAW_KAT * g })
    pasD(d, 1.2)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X3, doo: X3b + 0.6, sc: krokami(B, X3, { kr: [540, 1100], dl: 0.5 }), poza: p3b })
  B.ujecie({ od: X3b, doo: s4 + 0.6, sc: rozwarcie(B, X3b, 0.46, (t) => naEkran(lot(t, k3b), [CZUJ.x, CZUJ.y, CZUJ.z]) as Pkt), poza: p3 })
  B.napis('sprężone powietrze', T(3, 'sprężonym') - 0.06, s4 - 0.04)
  B.dz('pokrywa', POK + 0.2, 0.7)
  B.dz('dzwignia', PDN + 0.3, 0.9)
  B.dz('powietrze', DM, 0.95)

  // ═════ 4. Etykiety w szczelinie, przy samej ściance; prowadnica ═════
  const N4 = s4 - 0.06
  const s5 = S(5)
  const SCI = T(4, 'ściance') + 0.06
  const DOS = T(4, 'dosuń')
  const DOT = T(4, 'prowadnicę') + 0.2
  const KR = ET_X + SZER
  const k4: Kl[] = [
    { t: N4, az: 34, el: 34, d: 52, cel: [3, 11.8, 10], fov: 28 },
    { t: T(4, 'szczelinie'), az: 26, el: 34, d: 31, cel: [0.8, 11, 8.6], fov: 28 },
    { t: SCI, az: 20, el: 33, d: 21, cel: [-1.6, 10.8, 8], fov: 28 },
    { t: SCI + 0.3, az: 18, el: 34, d: 21, cel: [-1.4, 10.8, 8], fov: 28 },
    { t: DOS + 0.44, az: 21, el: 38, d: 42, cel: [4.4, 11.6, 10], fov: 28 },
    { t: DOT, az: 23, el: 38, d: 31, cel: [3.6, 11.4, 10.2], fov: 28 },
    { t: s5 + 0.4, az: 26, el: 36, d: 28, cel: [3.8, 11.4, 10.2], fov: 28 },
  ]
  // etykiety leżą obok, za głową czujnika; wjeżdżają w szczelinę z boku, potem do samej ścianki
  const we4 = (t: number) => 0.8 * k(t, N4 + 0.3, T(4, 'szczelinie') + 0.06, IO) + 0.2 * k(t, T(4, 'samej') - 0.1, SCI, IN)
  const prz4 = (t: number) => lerp(2.1, 0, we4(t))
  const bokS4 = (t: number, s: number) => (2.1 + 8.4 * (1 - we4(t)) - 2.1 * we4(t) - prz4(t)) * k(s, -DROGA + 1, -DROGA + 7)
  const bok4 = (t: number, s: number) => prz4(t) + bokS4(t, s)
  const pro4 = (t: number) => (t < T(4, 'przy') + 0.24 ? 40 : 4.2 * (1 - k(t, DOS + 0.36, DOT, IO)))
  const p4: Poza = (d, t) => {
    bezGlowicy(d)
    d.otworz(1)
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: prz4(t), bokS: (s) => bokS4(t, s), druk: 'puste', ugiecie: UG, podnies: 1.6 * (1 - k(t, T(4, 'szczelinie') - 0.3, T(4, 'szczelinie') + 0.06)) })
    const jest = bok4(t, S_CZUJ) < 0.6 ? 1 : 0
    d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest, 1, 0)
    d.prowadnica.position.x = KR + pro4(t) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
    const c = lot(t, k4)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: N4, doo: s5 + 0.6, sc: krokami(B, N4, { kr: [560, 1380] }), poza: p4 })
  // pas leży na torze: punkt przy czujniku
  const [zW, yW] = tor(-4.4, UG)
  wymiar(B, { od: T(4, 'szczelinie') + 0.1, doo: DOS - 0.02, poza: p4, a: () => [SCIANA + 1.22, yW + 0.05, zW], b: (t) => [ET_X + bok4(t, -4.4), yW + 0.05, zW], v: [0, 1.5, 0.3], gr: 12, kol: (t) => (t > SCI - 0.02 ? ZIEL : ZLE) })
  wymiar(B, { od: DOS + 0.2, doo: s5 - 0.02, poza: p4, a: () => [KR, yW + 0.05, zW], b: (t) => [KR + pro4(t), yW + 0.05, zW], v: [0, 2.2, 0.4], gr: 12, kol: (t) => (t > DOT - 0.02 ? ZIEL : ZLE) })
  B.napis('w szczelinie czujnika', T(4, 'szczelinie') - 0.12, T(4, 'przy') - 0.1)
  B.napis('przy samej ściance', T(4, 'przy') - 0.02, DOS - 0.1)
  B.napis('prowadnica do etykiet', T(4, 'prowadnicę') - 0.1, s5 - 0.02)
  B.dz('wysun', N4 + 0.5, 0.4)
  B.dz('nasun', T(4, 'szczelinie') - 0.1, 0.6)
  B.dz('klik', SCI, 1)
  B.dz('nasun', DOS + 0.2, 0.5)
  B.dz('klik', DOT, 0.9)

  // ═════ 5. Przerwa od 2 do 4 mm ═════
  const N5 = s5 - 0.04
  const s6 = S(6)
  const DWA = T(5, 'dwóch') - 0.06
  const CZT = T(5, 'czterech') - 0.1
  const pol5 = (t: number) => 0.1 * k(t, N5 + 0.2, N5 + 0.7, OUT) + 0.1 * k(t, CZT - 0.12, CZT + 0.24, IO)
  const k5: Kl[] = [
    { t: N5, az: 60, el: 28, d: 26, cel: [1, Y + 0.6, 0], fov: 28 },
    { t: DWA - 0.3, az: 76, el: 24, d: 9.6, cel: [SZER / 2 - 0.7, Y + 0.72, 0], fov: 28 },
    { t: s6 + 0.4, az: 84, el: 23, d: 8, cel: [SZER / 2 - 0.7, Y + 0.6, 0], fov: 28 },
  ]
  const p5: Poza = (d, t) => {
    const g = pol5(t)
    pasBokiem(d, -14, 14, [[-g - 5.1, -g], [g, g + 5.1]])
    const c = lot(t, k5)
    return { kadr: c, ust: PUSTKA(c) }
  }
  B.ujecie({ od: N5, doo: s6 + 0.6, sc: rozwarcie(B, N5, 0.5, () => [960, 640]), poza: p5 })
  wymiar(B, { od: N5 + 0.7, doo: s6 - 0.04, poza: p5, a: (t) => [SZER / 2 - 0.2, Y + GR, pol5(t)], b: (t) => [SZER / 2 - 0.2, Y + GR, -pol5(t)], v: [0, 0.86, 0], gr: 11, licz: { w: ['', '2 mm', 'od 2 do 4 mm'], i: (t) => k(t, DWA, DWA + 0.24, OUT) + k(t, CZT, CZT + 0.3, IOQ) }, rozm: 140 })
  B.napis('przerwa między etykietami', T(5, 'przerwa') + 0.2, s6 - 0.12, { y: 930 })
  B.dz('wysun', N5 + 0.7, 0.5)
  B.dz('klik', DWA, 0.8)
  B.dz('nasun', CZT, 0.5)
  B.dz('klik', CZT + 0.2, 0.9)

  // ═════ 6. Rodzaj etykiet taki jak na rolce ═════
  const N6 = s6 - 0.04
  const RL = T(6, 'rolce') - 0.02 // okno ustępuje trzem rodzajom
  const s7 = S(7)
  if (Z230) {
    const u = T(6, 'ustawieniach')
    menu200(B, {
      a: N6,
      b: RL + 0.1,
      opoz: 0.14,
      sc: krokami(B, N6, { kr: [1060, 1460], wstecz: true, dl: 0.42 }),
      doo: RL + 0.7,
      powrot: false,
      st: GOTOWA,
      kroki: [
        { t: N6 + 0.8, kl: KL.lewy, lcd: { menu: 0 } },
        { t: N6 + 1.12, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
        { t: N6 + 1.4, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6') },
        { t: u, kl: KL.wPrawo, lcd: poz('MEDIA TYPE', 'CONTINUOUS') },
        { t: T(6, 'ekranie') + 0.3, kl: KL.wGore, lcd: poz('MEDIA TYPE', 'GAP/NOTCH') },
      ],
    })
    B.napis('rodzaj etykiet', u - 0.02, RL - 0.12, { x: 496, y: 876 })
  } else {
    const MON: V3 = [42, 0, -10]
    const M = monitorOkien(MON, -0.06)
    const POLE = [881, 616, 1352, 668] as const
    const kM: Kl[] = [
      { t: N6 - 0.1, az: -14, el: 11, d: 132, cel: [24, 18, -6], fov: 26 },
      M.kam(T(6, 'sterowniku') + 0.1, 800, 62, { az: -7 }),
      M.kam(T(6, 'komputerze') + 0.6, 760, 36, { az: -4 }),
      M.kam(RL + 0.7, 760, 32, { az: -1 }),
    ]
    const pM: Poza = (d, t) => {
      const c = lot(t, kM)
      stan(d, GOTOWA)
      pasD(d, 1.2)
      d.op.pokazMonitor(MON, -0.06, { warstwy: [warstwa('rozmiar-zt220', ROZMIAR)] })
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [22, 10, 0], cienR: 50 }) }
    }
    B.ujecie({ od: N6, doo: RL + 0.7, sc: krokami(B, N6, { kr: [760, 1240], wstecz: true }), poza: pM })
    const PZ = M.srodek(ROZMIAR, POLE)
    const kli = T(6, 'komputerze') + 0.4
    B.N.push({ od: T(6, 'sterowniku'), doo: RL, poza: pM, el: (t, c) => <Kursor t={t} od={T(6, 'sterowniku')} doo={RL} kadr={c} p={lerp3([PZ[0] + 10, PZ[1] - 8, PZ[2]], [PZ[0] + 4, PZ[1] - 0.1, PZ[2]], k(t, T(6, 'sterowniku') + 0.06, kli - 0.1, IO))} klik={[kli]} /> })
    B.N.push({ od: kli, doo: RL, poza: pM, el: (t, c) => <Obwod t={t} od={kli} doo={RL} kadr={c} P={M.rogi(ROZMIAR, POLE)} kol={ZOLTE} ods={8} /> })
    B.napis('rodzaj etykiet w sterowniku', T(6, 'rodzaj') - 0.04, RL - 0.1, { y: 44 })
    B.dz('klik', kli, 0.9)
  }
  // trzy pasy: każdy wjeżdża na swoje słowo
  const RO: [string, number, 'puste' | 'spodZnak' | 'ciagle'][] = [
    ['z przerwami', T(6, 'przerwami') - 0.08, 'puste'],
    ['z czarnym znakiem', T(6, 'czarnym') - 0.04, 'spodZnak'],
    ['ciągłe', T(6, 'ciągłe') - 0.08, 'ciagle'],
  ]
  const X6 = [-13.4, 0, 13.4]
  const k6: Kl[] = [
    { t: RL, az: 90, el: 62, d: 92, cel: [0, Y, -2], fov: 28 },
    { t: RL + 1.2, az: 90, el: 60, d: 90, cel: [0, Y, -5.4], fov: 28 },
    { t: s7 + 0.4, az: 90, el: 58, d: 88, cel: [0, Y, -5.4], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    tylkoPustka(d)
    RO.forEach(([, a, r], i) => {
      const w = k(t, a - 0.24, a + 0.16, OUT)
      if (w <= 0) return
      const s = d.tasmy[i]
      s.g.visible = true
      const e = lerp(-62, 3, w)
      s.ustaw(-80, e, (q) => [q, Y], X6[i] - SZER / 2, e, r)
    })
    const c = lot(t, k6, { dryf: 0.4 })
    return { kadr: c, ust: PUSTKA(c) }
  }
  B.ujecie({ od: RL, doo: s7 + 0.6, sc: rozwarcie(B, RL, 0.46, () => [Z230 ? 1360 : 960, 560]), poza: p6 })
  RO.forEach(([tx, a], i) => {
    B.N.push({
      od: a - 0.04,
      doo: s7 - 0.04,
      poza: p6,
      el: (t, c) => {
        const y = naEkran(c, [X6[i], Y, 10])[1]
        return <div style={{ position: 'absolute', left: 110, top: y, transform: `translate(${-26 * (1 - k(t, a - 0.04, a + 0.2, OUT))}px,-50%)`, opacity: k(t, a - 0.04, a + 0.08) * (1 - k(t, s7 - 0.18, s7 - 0.04)), fontSize: 66, fontWeight: 750, letterSpacing: '-0.025em', color: TUSZ, whiteSpace: 'pre' }}>{tx}</div>
      },
    })
    B.dz('wysun', a - 0.06, 0.55)
    B.dz('klik', a + 0.14, 0.6)
  })

  // ═════ 7. OD NOWA; PAUSE i CANCEL przez dwie sekundy ═════
  const N7 = s7 - 0.04
  const HOLD = T(7, 'anulowania') - 0.34
  const PUSC = HOLD + 2
  const PRZ = T(7, 'przytrzymaj')
  const k7: Kl[] = [
    { t: N7, az: -14, d: 110, ...WID },
    { t: PRZ + 0.1, az: -5, d: 104, ...WID },
    { t: HOLD - 0.1, az: -6, el: 5, d: DP, cel: PB, fov: 28 },
    { t: PUSC + 0.5, az: 3, el: 4, d: DP * 0.95, cel: PB, fov: 28 },
  ]
  const kd7 = (t: number) => lot(t, k7)
  const w7 = slowo('OD NOWA', lot(N7 + 1.1, k7, { dryf: 0 }), 0.7)
  const p7: Poza = (d, t) => {
    const c = kd7(t)
    const st: St[] = t < PUSC ? BL.st(t) : t < PUSC + 0.24 ? ['y', 'y', null, 'y', null] : [null, 'y', null, null, null]
    stan(d, st, t < PUSC ? BL.lcd : PODK)
    d.wcisnij(0, trzymaj(t, HOLD, PUSC))
    d.wcisnij(2, trzymaj(t, HOLD, PUSC))
    pasD(d, 1.4)
    w7(d, c, 1 - k(t, PRZ, PRZ + 0.14), TUSZ)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: N7, doo: PUSC + 0.9, sc: krokami(B, N7, { kr: [700, 1340] }), poza: p7 })
  B.R.push({ i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  const NX = Z230 ? 1400 : 1540
  const NR = Z230 ? 84 : 72
  B.napis('PAUSE + CANCEL', T(7, 'pauzy') - 0.14, PUSC + 0.02, { x: NX, y: 96, rozm: NR })
  B.napis('2 sekundy', T(7, 'dwie') - 0.08, PUSC + 0.02, { x: NX, y: 690 + (Z230 ? 80 : 0), rozm: NR })
  // dwie sekundy = dwa równe kroki
  const KS = 176
  const YK = Z230 ? 90 : 0 // w ZT230 niżej, pod znaczkiem na pokrywie
  B.N.push({
    od: HOLD - 0.1,
    doo: PUSC + 0.16,
    el: (t) => {
      const x0 = NX - 1.5 * KS
      const u = clamp01((t - HOLD) / 2) * 2
      const i = Math.min(1, Math.floor(u))
      const f = k(u - i, 0.45, 1, IO)
      const idz = x0 + KS * lerp(i - 0, i + 2, f)
      const stoi = x0 + KS * (i + 1)
      const m = x0 + KS * lerp(i + 0.5, i + 1.5, f)
      return (
        <Svg opacity={k(t, HOLD - 0.1, HOLD + 0.04) * (1 - k(t, PUSC + 0.02, PUSC + 0.16))}>
          <path d={[1, 2, 3].reduce((q, n) => `${q}M${x0 + n * KS} ${606 + YK}V${654 + YK}`, `M${x0 - 40} ${630 + YK}H${x0 + 3 * KS + 40}`)} stroke="#FFFFFF" strokeWidth={20} strokeLinecap="round" />
          <path d={`M${x0 - 40} ${630 + YK}H${x0 + 3 * KS + 40}`} stroke={TUSZ} strokeWidth={8} strokeLinecap="round" />
          {[1, 2, 3].map((n) => <path key={n} d={`M${x0 + n * KS} ${606 + YK}V${654 + YK}`} stroke={n === 1 || u >= n - 1 - 0.01 ? ZOLTE : TUSZ} strokeWidth={n === 1 || u >= n - 1 - 0.01 ? 14 : 8} strokeLinecap="round" />)}
          <Nozki o={[m, 400 + YK]} a={[idz, 622 + YK - 60 * Math.sin(Math.PI * f)]} b={[stoi, 622 + YK]} g={22} />
        </Svg>
      )
    },
  })
  B.dz('uderzenie', N7 + 0.56, 0.8)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.6)
  B.dz('klik', PUSC, 0.7)

  // ═════ 8–9. Kalibracja krok po kroku ═════
  const s8 = S(8)
  const s9 = S(9)
  const s10 = S(10)
  const K: Kal200 = {
    a: PUSC + 0.12,
    zde: s8 + 0.14,
    wsu: T(8, 'wsuń') + 0.5,
    pd: T(8, 'podkład') + 0.12,
    wyj: T(8, 'wyjmij') + 0.02,
    zb: T(8, 'głowicę') + 0.2,
    n1: T(8, 'pauzę') + 0.08,
    kon: s9 + 0.14,
    etk: T(9, 'etykietę') + 0.12,
    zal: T(9, 'załóż') + 0.12,
    zc: T(9, 'głowicę') + 0.22,
    n2: T(9, 'pauzę') + 0.08,
    b: s10 + 0.06,
  }
  const nU = B.U.length
  kalibracja200(B, K, {
    sc: krokami(B, K.a, { kr: [640, 1280] }),
    skad: kd7,
    doo: s10 + 0.7,
    napisy: [
      ['sam podkład w czujniku', T(8, 'czujnik') - 0.04, K.wyj - 0.08],
      ['wyjmij taśmę', K.wyj + 0.02, T(8, 'zamknij') - 0.1],
      ['zamknij głowicę', T(8, 'zamknij') - 0.02, T(8, 'naciśnij') - 0.12],
      ['naciśnij PAUSE', T(8, 'naciśnij') - 0.02, s9 - 0.04],
      ['etykieta w czujniku', T(9, 'wsuń') - 0.04, T(9, 'załóż') - 0.1],
      ['załóż taśmę', T(9, 'załóż') - 0.02, T(9, 'zamknij') - 0.1],
      ['zamknij głowicę', T(9, 'zamknij') - 0.02, T(9, 'znowu') - 0.1],
      ['znowu PAUSE', T(9, 'znowu') - 0.02, s10 - 0.06],
    ],
  })
  const kal = B.U.slice(nU).find((u) => u.od === K.a)!
  const pKal = kal.poza
  kal.poza = (d, t) => {
    let w!: ReturnType<Poza>
    napieta(d, () => { w = pKal(d, t) })
    return w
  }

  // ═════ 10. Zielone zalanie; FEED; krok trafia dokładnie w przerwę; GOTOWE ═════
  const N10 = s10 - 0.02
  const MOC = s10 + 0.5
  const FEE = T(10, 'wysuwu') + 0.18
  const WY = T(10, 'wychodzi') - 0.02
  const STA = T(10, 'jedna') + 0.02
  const GOT = T(10, 'gotowe') - 0.08
  const s11 = S(11)
  const ZNO = T(11, 'dalej') - 0.06
  const k10: Kl[] = [
    { t: N10, az: -22, d: 104, ...WID },
    { t: MOC + 0.36, az: -12, d: 92, ...WID },
    { t: FEE - 0.04, az: -5, el: 5, d: DP * 1.04, cel: PB, fov: 28 },
    { t: WY - 0.24, az: -4, el: 5, d: DP, cel: PB, fov: 28 },
    { t: WY + 0.16, az: -20, el: 16, d: 42, cel: [2.4, 12.8, 18.4], fov: 28 },
    { t: STA + 0.3, az: -26, el: 17, d: 35, cel: [2.6, 12.6, 19], fov: 28 },
    { t: GOT + 0.06, az: -4, d: 107, ...WID },
    { t: ZNO + 0.4, az: 4, d: 103, ...WID },
  ]
  const kd10 = (t: number) => lot(t, k10)
  const w10 = slowo('GOTOWE', lot(GOT + 0.4, k10, { dryf: 0 }), 0.78)
  const wys10 = (t: number) => 0.4 + SKOK * k(t, WY, STA, IO)
  // za ostatnią etykietą z kalibracji dalej wystaje pusty podkład
  const zPodkladem = (d: Drukarka, W: number) => {
    pasD(d, W)
    if (W > 13.9) return
    d.tasmy[0].g.visible = true
    d.tasmy[0].ustaw(W, 14.2, (s) => tor(s, UG), ET_X, 0, 'spod')
  }
  const p10 = (d: Drukarka, t: number) => {
    const c = kd10(t)
    stan(d, GOTOWA)
    d.otworz(1 - k(t, N10 + 0.1, N10 + 0.8, IOQ))
    d.wcisnij(1, wcis(t, FEE))
    zPodkladem(d, wys10(t))
    d.barwiaca({ posuw: wys10(t), rn: GILZA_RN })
    return c
  }
  const p10g: Poza = (d, t) => { const c = p10(d, t); w10(d, c, k(t, GOT, GOT + 0.1), '#FFFFFF'); return { kadr: c, ust: zalane(ZIEL, cien(c)) } }
  B.ujecie({ od: N10, doo: MOC + 0.6, sc: krokami(B, N10, { kr: [640, 1280], dl: 0.46 }), poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: MOC, doo: ZNO + 0.7, sc: zalew(B, MOC, 0.5, kd10, LED(0)), poza: p10g })
  B.R.push({ i: KL.feed, od: FEE - 0.14, doo: FEE + 0.06, poza: p10g })
  B.napis('FEED', FEE - 0.26, WY - 0.2, { x: NX, y: 480, rozm: 96 })
  krocz(B, {
    od: WY - 0.06,
    doo: GOT - 0.16,
    poza: p10g,
    czolo: wys10,
    p: naDruk,
    gora: [0.1, 0.8, 0.59],
    smin: 0.02,
    stopy: [{ m: -SKOK, t: -2, ok: true, bez: true }, { m: 0, t: -1, ok: true }, { m: SKOK, t: STA + 0.1, ok: true }],
    dl: 0.4,
  })
  B.napis('dokładnie jedna etykieta', T(10, 'dokładnie') - 0.06, GOT - 0.14)
  B.dz('pokrywa', N10 + 0.7, 0.5)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.24, 0.9)
  B.dz('dotyk', FEE, 1)
  B.dz('klik', FEE + 0.02, 0.8)
  B.dz('druk', WY, 0.5, { dl: STA - WY })
  B.dz('uderzenie', GOT + 0.06, 0.9)

  // ═════ 11. Dalej się nie udaje: cyrkiel znów trafia obok; czujnik do serwisu ═════
  const CZU = T(11, 'czujnik')
  const zgl = T(11, 'zgłoś')
  const X11 = CZU - 0.2
  const k11: Kl[] = [
    { t: ZNO, az: -8, el: 15, d: 54, cel: [0.6, 15, 17], fov: 28 },
    { t: X11, az: -20, el: 15, d: 46, cel: [0.8, 14.4, 17.6], fov: 28 },
    { t: X11 + 0.6, az: -24, el: 15, d: 44, cel: [0.8, 14.4, 17.6], fov: 28 },
  ]
  const POR11: [number, number][] = [[ZNO + 0.1, 3.3], [ZNO + 0.5, 6.2]]
  const wys11 = (t: number) => 5.8 + POR11.reduce((s, [a, v]) => s + v * k(t, a, a + 0.32, IO), 0)
  const p11: Poza = (d, t) => {
    const c = lot(t, k11)
    stan(d, t < ZNO + 0.5 ? GOTOWA : BL.st(t), t < ZNO + 0.5 ? RDY : BL.lcd)
    zPodkladem(d, wys11(t))
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  B.ujecie({ od: ZNO, doo: X11 + 0.6, sc: krokami(B, ZNO, { kr: [860, 1200], dl: 0.5 }), poza: p11 })
  krocz(B, {
    od: ZNO + 0.4,
    doo: X11 + 0.04,
    poza: p11,
    czolo: wys11,
    p: naDruk,
    gora: [0.1, 0.8, 0.59],
    stopy: [{ m: 0, t: -2, ok: true }, { m: SKOK, t: -1, ok: true }, { m: SKOK + 2.7, t: ZNO + 0.5, ok: false }, { m: SKOK + 8.0, t: ZNO + 0.84, ok: false }],
  })
  const k12: Kl[] = [
    { t: X11, ...SEN, az: 58, el: 20, d: 24 },
    { t: CZU + 0.5, ...SEN, az: 44, el: 18, d: 14, cel: [-1.2, 10.6, 7.7] },
    { t: zgl + 0.5, ...SEN, az: 34, el: 18, d: 12.6, cel: [-1.2, 10.6, 7.7] },
  ]
  const p12: Poza = (d, t) => {
    bezGlowicy(d)
    d.tasma.g.visible = d.wydruk.g.visible = d.rolka.visible = d.wieszak.visible = d.prowadnica.visible = false
    // wiązka słabnie i gaśnie: czujnik już nie odpowiada
    d.swiatlo(CZERWONY, 1 - k(t, CZU + 0.3, T(11, 'uszkodzony') - 0.1, IO), 0, 1, 0)
    const c = lot(t, k12)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: X11, doo: zgl + 0.6, sc: rozwarcie(B, X11, 0.46, (t) => naEkran(lot(t, k11), [CZUJ.x, CZUJ.y + 2, CZUJ.z]) as Pkt), poza: p12 })
  B.podpis('czujnik', [CZ[0], CZ[1] + 0.2, CZ[2]], CZU + 0.24, zgl - 0.22, 380, -270, { poza: p12, rozm: 64 })
  B.napis('możliwe uszkodzenie', T(11, 'może') + 0.02, zgl - 0.2, { y: 930 })
  B.dz('lampka', ZNO + 0.5, 0.8)
  B.dz('prad', CZU + 0.4, 0.4)

  const ad = T(11, 'serwis')
  const li = T(11, 'link')
  scenaKoncowa(B, { zgl, ad, li, p: CZ })
  const ost = B.U[B.U.length - 1]
  ost.krag = undefined
  ost.sc = krokami(B, ost.od, { kr: [640, 1280], dl: 0.54 })
  return { zgl, ad, li }
}

export const Zt220NieudanaKalibracja = utworzFilm('ZT220', film, ['rozmiar-zt220'])
export const Zt230NieudanaKalibracja = utworzFilm('ZT230', film)
