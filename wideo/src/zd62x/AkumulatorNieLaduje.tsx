import React from 'react'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, lerp3, lot, type Kl } from '../zt231/Film'
import { Kabel } from '../zt231/dodatki'
import type { DrukarkaFilm } from './film'
import { WYS_PODSTAWY } from './opcje'
import { SWIECI, ZIEL, ZOLTE, haslo, kl, miesz, oknoSlowa, scenaKoncowa, stan, swiatlo, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'
import { kabelDoZas, zasilacz, type Zasil } from './zasilacz'

// Akumulator się nie ładuje (ZD620d, ZD620t, ZD621d, ZD621t na podstawie z akumulatorem, „Attached Battery Base and Battery”).
// Motyw: kadr jest wskaźnikiem naładowania. Kolejne sceny wchodzą od dołu trzema pasami, jak trzy kreski na podstawie drukarki.
// Dopóki akumulator nie ładuje, pasy ruszają i opadają; po naprawie idą w górę jednym ruchem, a gdy błąd wraca, obraz się rozładowuje.
// Diody i przycisk tam, gdzie pokazuje je instrukcja Zebry („Battery Indicators and Controls”): błyskawica i trzy kreski z przodu
// podstawy, biały przycisk i gniazdo zasilacza z tyłu akumulatora.

type Poza = Ujecie['poza']
type St4 = { kolor: string; moc: number }
const [W, HH] = [1920, 1080]
const NIEB = '#2F7BC8'
/** wymienny akumulator: jak daleko wtyczka stoi przed gniazdem, zanim wejdzie */
const PRZED = 6

// ───────────────────────── trzy pasy: kadr jako wskaźnik naładowania ─────────────────────────

/** ścieżka przycięcia dla poziomu L (0..3 pasy): każdy pas rośnie od swojej dolnej krawędzi; od > 2,8 odstępy między pasami znikają */
const pas3 = (L: number): string | null => {
  if (L <= 0.001) return 'M0 0Z'
  if (L >= 2.999) return null
  const o = 6 * (1 - k(L, 2.82, 2.99))
  const h = HH / 3
  let s = ''
  for (let i = 0; i < 3; i++) {
    const f = clamp01(L - i)
    if (f <= 0) continue
    const [y1, pelny] = [HH - i * h - o, h - 2 * o]
    const y0 = y1 - pelny * f
    s += `M${o.toFixed(1)} ${y0.toFixed(1)}H${(W - o).toFixed(1)}V${y1.toFixed(1)}H${o.toFixed(1)}Z`
  }
  return s
}
/** ciemne ramki pasów, takie jak wokół kresek na ikonie akumulatora; giną, gdy pasy złożą się w pełny kadr */
const Ramki: React.FC<{ L: number }> = ({ L }) => {
  const p = pas3(L)
  const g = 12 * (1 - k(L, 2.82, 2.99))
  return p && L > 0.001 && g > 0.2 ? <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}><path d={p} fill="none" stroke={TUSZ} strokeWidth={g} /></svg> : null
}
/** ładowanie: pasy po kolei; zac = ile pasa opada po każdym kroku (akumulator nie ładuje) */
const laduj = (t: number, a: number, dl: number, zac = 0) => {
  const x = clamp01((t - a) / dl)
  if (x <= 0) return 0
  if (x >= 1) return 3
  if (!zac) return 3 * x * x * (3 - 2 * x)
  // 0 → 1 → 1 − zac → 2 → 2 − zac → 3
  const P: [number, number][] = [[0, 0], [0.24, 1], [0.4, 1 - zac], [0.62, 2], [0.76, 2 - zac * 0.7], [1, 3]]
  const i = P.findIndex(([u]) => x < u)
  const [[u0, v0], [u1, v1]] = [P[i - 1], P[i]]
  const u = (x - u0) / (u1 - u0)
  return lerp(v0, v1, u * u * (3 - 2 * u))
}

// ───────────────────────── rysunki 2D ─────────────────────────

const plytka = (tx: string, x: number, y: number, rozm: number, o: { kol?: string; tlo?: string; kryc?: number; key?: React.Key; sr?: boolean } = {}) => (
  <div key={o.key} style={{ position: 'absolute', left: x, top: y, transform: `translate(${o.sr ? '-50%' : '0'}, -50%)`, opacity: o.kryc ?? 1, background: o.tlo ?? TLO, color: o.kol ?? TUSZ, fontFamily: FONT, fontWeight: 700, fontSize: rozm, lineHeight: 1, letterSpacing: '-0.01em', padding: '16px 26px 18px', borderRadius: 14, whiteSpace: 'nowrap' }}>{tx}</div>
)
/** obrys akumulatora z trzema polami; lev 0..1 */
const Bat: React.FC<{ x: number; y: number; w: number; h: number; lev: number; kol: string }> = ({ x, y, w, h, lev, kol }) => {
  const g = w * 0.05
  const m = w * 0.085
  const wys = (h - 2 * m - 2 * g) / 3
  return (
    <g>
      <rect x={x - w * 0.17} y={y - w * 0.13} width={w * 0.34} height={w * 0.2} rx={w * 0.04} fill={TUSZ} />
      <rect x={x - w / 2} y={y} width={w} height={h} rx={w * 0.1} fill={TUSZ} />
      {[0, 1, 2].map((i) => {
        const y1 = y + h - m - i * (wys + g)
        const f = clamp01(lev * 3 - i)
        return (
          <g key={i}>
            <rect x={x - w / 2 + m} y={y1 - wys} width={w - 2 * m} height={wys} rx={w * 0.03} fill="#2C3A46" />
            {f > 0.004 && <rect x={x - w / 2 + m} y={y1 - wys * f} width={w - 2 * m} height={wys * f} rx={Math.min(w * 0.03, (wys * f) / 2)} fill={kol} />}
          </g>
        )
      })}
    </g>
  )
}
/** wysokość poziomu lev na rysunku Bat */
const yPoz = (y: number, w: number, h: number, lev: number) => {
  const g = w * 0.05
  const m = w * 0.085
  const wys = (h - 2 * m - 2 * g) / 3
  const i = Math.min(2, Math.floor(lev * 3))
  return y + h - m - i * (wys + g) - wys * (lev * 3 - i)
}
type StanM = { lev: number; kol: string; czas: number; prog: number; pauza: number; wj: number }
/** duży wskaźnik naładowania po lewej stronie kadru */
const Miernik: React.FC<StanM> = ({ lev, kol, czas, prog, pauza, wj }) => {
  const [x, y, w, h] = [330, 236, 290, 620]
  const yp = yPoz(y, w, h, 0.9)
  return (
    <AbsoluteBox x={-760 * (1 - wj)}>
      <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Bat x={x} y={y} w={w} h={h} lev={lev} kol={kol} />
        {prog > 0 && <path d={`M${x - w / 2 - 34} ${yp}H${lerp(x - w / 2 - 34, x + w / 2 + 34, prog)}`} stroke={CZERW} strokeWidth={9} strokeDasharray="26 14" />}
        {pauza > 0 && (
          <g transform={`translate(${x} ${y + h / 2}) scale(${pauza})`}>
            <circle r={86} fill="#FFFFFF" />
            <rect x={-34} y={-42} width={24} height={84} rx={5} fill={TUSZ} />
            <rect x={10} y={-42} width={24} height={84} rx={5} fill={TUSZ} />
          </g>
        )}
        {czas > 0 &&
          [0, 1, 2].map((i) => {
            const yy = y + h - 26 - (i * (h - 52)) / 2
            const a = clamp01(czas * 2.02 - i + 0.02) > 0 ? 1 : 0.28
            return (
              <g key={i} opacity={k(czas, 0, 0.04)}>
                <path d={`M${x + w / 2 + 26} ${yy}h34`} stroke={TUSZ} strokeWidth={8} strokeLinecap="round" opacity={a} />
                <text x={x + w / 2 + 78} y={yy + 18} fontFamily={FONT} fontWeight={700} fontSize={52} fill={TUSZ} opacity={a}>{i} h</text>
              </g>
            )
          })}
      </svg>
      {prog > 0.6 && plytka('90%', x + w / 2 + 50, yp, 56, { kol: '#FFFFFF', tlo: CZERW, kryc: k(prog, 0.6, 1) })}
      <div style={{ position: 'absolute', left: x, top: 938, transform: 'translate(-50%, -50%)', fontFamily: FONT, fontWeight: 800, fontSize: 104, letterSpacing: '-0.02em', color: TUSZ, fontVariantNumeric: 'tabular-nums' }}>{Math.round(lev * 100)}%</div>
    </AbsoluteBox>
  )
}
const AbsoluteBox: React.FC<{ x?: number; children: React.ReactNode }> = ({ x = 0, children }) => <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: HH, transform: `translateX(${x}px)` }}>{children}</div>

/** legenda kresek według instrukcji: trzy = pełny, dwie = niepełny, jedna = czas naładować */
const Kreski: React.FC<{ t: number; ch: number[]; doo: number }> = ({ t, ch, doo }) => (
  <AbsoluteBox x={-900 * k(t, doo - 0.26, doo, IN)}>
    {[3, 2, 1].map((n, i) => {
      const x = k(t, ch[i], ch[i] + 0.26, OUT)
      const y = 232 + i * 262
      return (
        <div key={n} style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${-1000 * (1 - x)}px)` }}>
          <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}><Bat x={190} y={y} w={130} h={200} lev={n / 3} kol={ZIEL} /></svg>
          {plytka(['pełny', 'niepełny', 'do naładowania'][i], 290, y + 100, 56)}
        </div>
      )
    })}
  </AbsoluteBox>
)

/** termometr: u góry za gorąco, pośrodku temperatura pokojowa, u dołu za zimno */
const Termometr: React.FC<{ t: number; od: number; doo: number; lev: number; ch: [number, number, number] }> = ({ t, od, doo, lev, ch }) => {
  const [x, y0, y1] = [190, 210, 790]
  const y = lerp(y1, y0 + 26, lev)
  const kol = lev > 0.5 ? miesz(ZIEL, CZERW, k(lev, 0.6, 0.74)) : miesz(NIEB, ZIEL, k(lev, 0.26, 0.4))
  const strefy: [number, number, string][] = [[y0, y0 + 180, CZERW], [y0 + 200, y1 - 200, ZIEL], [y1 - 180, y1, NIEB]]
  return (
    <AbsoluteBox x={-900 * (1 - k(t, od, od + 0.34, OUT)) - 900 * k(t, doo - 0.28, doo, IN)}>
      <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={x - 52} y={y0 - 44} width={104} height={y1 - y0 + 120} rx={52} fill={TUSZ} />
        <circle cx={x} cy={y1 + 84} r={98} fill={TUSZ} />
        <rect x={x - 24} y={y0 - 16} width={48} height={y1 - y0 + 80} rx={24} fill="#2C3A46" />
        <circle cx={x} cy={y1 + 84} r={70} fill={kol} />
        <rect x={x - 24} y={y} width={48} height={y1 + 60 - y} rx={24} fill={kol} />
        {strefy.map(([a, b, c], i) => <rect key={i} x={x + 76} y={a} width={18} height={b - a} rx={9} fill={c} />)}
      </svg>
      {['za gorący', 'temperatura pokojowa', 'za zimny'].map((tx, i) => {
        const [a, b] = strefy[i]
        const p = k(t, ch[i], ch[i] + 0.2, OUT)
        return p > 0 && <div key={i} style={{ position: 'absolute', left: 0, top: 0, transform: `translateX(${-40 * (1 - p)}px)`, opacity: p }}>{plytka(tx, x + 118, (a + b) / 2, 48, { kol: '#FFFFFF', tlo: strefy[i][2] })}</div>
      })}
    </AbsoluteBox>
  )
}

// ───────────────────────── wtyczka zasilacza w gnieździe akumulatora ─────────────────────────

type Wt = { g: THREE.Group; kab: Kabel }
const WTY = new WeakMap<DrukarkaFilm, Wt>()
/** u = 0 leży na blacie obok, 1 = stoi przed gniazdem; x = 0..1 wsunięcie; ten sam kształt co wtyczka zasilacza z tyłu drukarki */
const wtyczka = (d: DrukarkaFilm, gn: V3, z: Zasil, bok: V3, u: number, x: number) => {
  let q = WTY.get(d)
  if (!q) {
    const g = d['wtyki'].zas.clone()
    const kab = new Kabel(0.24, new THREE.MeshStandardMaterial({ color: '#17191C', roughness: 0.6 }), 150, 12)
    d.g.add(g, kab.m)
    const s: Wt = { g, kab }
    d.poZeruj.push(() => { s.g.visible = s.kab.m.visible = false })
    WTY.set(d, (q = s))
  }
  const pre: V3 = [gn[0], gn[1], gn[2] - 0.05 - PRZED * (1 - x)]
  const p = lerp3(bok, pre, u)
  p[1] += 2.2 * Math.sin(Math.PI * u)
  q.g.visible = q.kab.m.visible = true
  q.g.position.set(...p)
  const z1 = p[2] - 2.2
  const dno = bok[1] - 0.3
  q.kab.ustaw([[p[0], p[1], z1 + 0.05], [p[0], p[1], z1 - 1.2], [p[0] - 0.3, lerp(p[1], dno, 0.55), z1 - 3.4], ...kabelDoZas(z, [[lerp(p[0], z.poz[0], 0.35), dno, lerp(z1 - 6, z.poz[2] - 1.5, 0.6)]])], 0.5)
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, MO, F } = H
  const P = WYS_PODSTAWY[H.typ]
  /** wierzch drukarki stojącej na podstawie */
  const YT = H.YG + P
  /** punkt drukarki (układ drukarki) w świecie */
  const sw = (v: V3): V3 => [v[0], v[1] + P, v[2]]
  const LED = sw(MO.dioda0)
  const [zL, zB] = [MO.dioda0[2], MO.przycisk[2]]
  const przod = (t: number, az: number, el: number, d: number, c: V3 = [4.6, 3.5, 0]): Kl => ({ t, az, el, d, cel: [c[0], c[1], zL + c[2]], fov: 26 })
  const tyl = (t: number, az: number, el: number, d: number, c: V3 = [1.8, 2.8, 0]): Kl => ({ t, az, el, d, cel: [c[0], c[1], zB + c[2]], fov: 26 })
  const wBokT = (c: Kadr, x: number) => (Math.abs(x) < 1e-3 ? c : wBok(c, x))
  /** drukarka na podstawie; bl = błyskawica (górna dioda), kr = ile kresek świeci i jakim kolorem */
  const podstawa = (d: DrukarkaFilm, bl: St4 | null, kr: { n: number; kolor: string; moc?: number } | null, o: { w?: number; przycisk?: number } = {}) => {
    d.g.position.y = P
    const kreska = (i: number): St4 => (kr && i < kr.n ? { kolor: kr.kolor, moc: kr.moc ?? 1 } : { kolor: '#000000', moc: 0 })
    d.op.bateria({ diody: [bl ?? { kolor: '#000000', moc: 0 }, kreska(0), kreska(1), kreska(2)], wsuniecie: o.w ?? 1 })
    d.op.przycisk.position.z = 0.11 * (o.przycisk ?? 0)
  }
  const sw1 = (kolor: string, moc = 1): St4 => ({ kolor, moc })
  // wielkie słowo stoi w grupie drukarki, więc idzie w górę razem z podstawą: tu wraca na swoje miejsce
  const slowo = (q: Parameters<typeof haslo>[0]) => { const h = haslo({ gora: YT, ...q }); return (d: DrukarkaFilm, c: Kadr, kr: number, kol: string, o: { dy?: number; sk?: number } = {}) => h(d, c, kr, kol, { ...o, dy: (o.dy ?? 0) - P }) }
  /** ramki leżą pod wszystkimi rysunkami 2D */
  const ramki = (od: number, doo: number, L: (t: number) => number) => { B.N.unshift({ od, doo, el: (t) => <Ramki L={L(t)} /> }) }
  /** kolejna scena wchodzi pasami */
  const pasami = (u: Ujecie, a: number, dl: number, zac = 0) => {
    B.ujecie({ ...u, od: a, sc: (t) => pas3(laduj(t, a, dl, zac)) })
    ramki(a, a + dl, (t) => laduj(t, a, dl, zac))
    for (const x of zac ? [0.2, 0.58, 0.95] : [0.3, 0.55, 0.85]) B.dz('przelacznik', a + dl * x, 0.45)
    if (zac) B.dz('syk', a + dl * 0.28, 0.3)
  }

  // ═════ 1. Nazwa modelu, drukarka na podstawie; górna dioda czerwona, czerwone zalanie i BRAK ŁADOWANIA ═════
  const ZA = T(1, 'świeci') - 0.1
  const s2 = S(2)
  const c2 = s2 - 0.32
  const N = Math.max(1.35, T(1, 'zd') + 0.5)
  const kad: Kl[] = [
    { t: 0, az: -10, el: 10, d: 92 * F, cel: [0, YT * 0.8, 0], fov: 26 },
    { t: N, az: -5, el: 9, d: 87 * F, cel: [0, YT * 0.79, 0], fov: 26 },
  ]
  const naz = slowo({ tx: H.w, ref: lot(N, kad, { dryf: 0 }), szer: 0.8, maxH: 17 })
  const k1: Kl[] = [
    ...kad,
    przod(N + 0.6, 24, 11, 29),
    przod(ZA + 0.04, 18, 10, 24),
    kl(ZA + 0.56, K.przod, { az: 6, el: 9, dm: 1.62, cel: [0, YT * 0.68, 0] }),
    kl(c2 + 0.6, K.przod, { az: 2, el: 9, dm: 1.56, cel: [0, YT * 0.68, 0] }),
  ]
  const h1 = slowo({ tx: 'BRAK ŁADOWANIA', ref: lot(c2, k1, { dryf: 0 }), szer: 0.8 })
  const LO = 0.42 // dioda zapala się na oczach widza
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    podstawa(d, sw1(SWIECI.r, k(t, LO, LO + 0.06)), null)
    const p = 4.9 * k(t, 0.5, 1.5, IO)
    d.etykiety({ posuw: p, wystaje: 0.1 + p })
    stan(d, H, 'gotowa', t)
    if (t < N + 0.3) naz(d, c, 1 - k(t, N + 0.06, N + 0.26), TUSZ, { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) })
    h1(d, c, oknoSlowa(t, ZA + 0.42, c2 + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZA + 0.42, ZA + 0.66, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZA, krag: { p: LED, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis(`Zebra ${H.w}`, N + 0.36, ZA)
  B.dz('uderzenie', 0.06, 0.8)
  B.dz('lampka', LO, 0.8)
  B.dz('druk', 0.5, 0.4, { dl: 1 })
  B.dz('szum', N + 0.1, 0.4)
  B.dz('uderzenie', ZA + 0.42, 1)

  // ═════ 2. Przycisk z tyłu akumulatora, lot do przodu, trzy mignięcia, poziom naładowania ═════
  const prz = T(2, 'przycisk')
  const NA2 = prz + 0.34
  const mig = T(2, 'migną')
  const pok = T(2, 'pokażą')
  const s3 = S(3)
  const c3 = s3 - 0.3
  const k2: Kl[] = [
    tyl(c2, 160, 16, 36, [1.6, 3.4, 0]),
    tyl(NA2 - 0.1, 171, 11, 20),
    tyl(NA2 + 0.24, 170, 11, 20.5),
    { t: mig - 0.42, az: 104, el: 14, d: 58, cel: [2, 5.4, 0], fov: 26 },
    przod(mig + 0.06, 36, 11, 29),
    przod(pok, 30, 12, 36, [4.6, 4.2, 0]),
    przod(c3 + 0.8, 26, 12, 34, [4.6, 4.2, 0]),
  ]
  const BL2 = [mig + 0.06, mig + 0.42, mig + 0.78]
  const u2: Ujecie = {
    od: c2,
    poza: (d, t) => {
      const c = wBokT(lot(t, k2), 0.23 * k(t, pok - 0.4, pok + 0.1, IO))
      const m = Math.max(...BL2.map((a) => k(t, a, a + 0.04) * (1 - k(t, a + 0.2, a + 0.25))))
      const m1 = k(t, pok + 0.02, pok + 0.08)
      podstawa(d, sw1(SWIECI.g, m), m > 0.01 ? { n: 3, kolor: SWIECI.g, moc: m } : m1 > 0 ? { n: 1, kolor: SWIECI.g, moc: m1 } : null, { przycisk: wcis(t, NA2) })
      d.etykiety({ wystaje: 0.1 })
      stan(d, H, 'zgaszona', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  }
  pasami(u2, c2, 1.0, 0.45)
  B.napis('przycisk na akumulatorze', T(2, 'naciśnij') - 0.02, mig - 0.62)
  B.napis('trzy mignięcia diod', mig + 0.02, pok - 0.14)
  B.napis('poziom naładowania', pok, c3 - 0.02)
  B.N.push({ od: pok - 0.06, doo: c3 + 0.04, el: (t) => <Kreski t={t} ch={[pok - 0.02, T(2, 'ile') - 0.02, T(2, 'prądu') - 0.06]} doo={c3 + 0.02} /> })
  B.dz('klik', NA2, 1)
  B.dz('szum', NA2 + 0.4, 0.4)
  BL2.forEach((a) => B.dz('lampka', a, 0.7))
  for (const w of ['ile', 'prądu']) B.dz('dotyk', T(2, w), 0.5)

  // ═════ 3. Górna dioda: żółta ładuje się, zielona naładowany; zalania z samej diody ═════
  const gor = T(3, 'górna')
  const zol = T(3, 'żółta') - 0.06
  const zie = T(3, 'zielona') - 0.06
  const s4 = S(4)
  const c4 = s4 - 0.3
  const k3: Kl[] = [
    przod(c3, 34, 13, 29, [6.4, 3.7, 0]),
    przod(zol, 27, 12, 23, [7.6, 3.6, 0]),
    przod(zie, 20, 11, 25, [7.6, 3.7, 0]),
    przod(c4 + 0.9, 10, 10, 23, [7.4, 3.6, 0]),
  ]
  const p3 = (bl: St4, kr: Parameters<typeof podstawa>[2], tlo: string | null): Poza => (d, t) => {
    const c = lot(t, k3)
    podstawa(d, bl, kr)
    d.etykiety({ wystaje: 0.1 })
    stan(d, H, 'zgaszona', t)
    return { kadr: c, ust: tlo ? zalane(tlo, c) : swiatlo(c) }
  }
  pasami({ od: c3, poza: p3(sw1(SWIECI.r), null, null) }, c3, 0.9, 0.35)
  B.ujecie({ od: zol, krag: { p: LED, dl: 0.4 }, poza: p3(sw1(SWIECI.y), { n: 2, kolor: SWIECI.y }, ZOLTE) })
  B.ujecie({ od: zie, krag: { p: LED, dl: 0.4 }, poza: p3(sw1(SWIECI.g), { n: 3, kolor: SWIECI.g }, ZIEL) })
  B.podpis('górna dioda', LED, gor + 0.28, zol - 0.16, -430, -210)
  B.napis('żółta: ładuje się', zol + 0.12, zie - 0.1)
  B.napis('zielona: naładowany', zie + 0.12, c4 - 0.04)
  B.dz('dotyk', gor + 0.3, 0.5)
  for (const a of [zol, zie]) { B.dz('lampka', a, 0.8); B.dz('szum', a + 0.02, 0.4) }

  // ═════ 4. Zasilacz do gniazda w akumulatorze; wskaźnik od zera do pełna w około dwie godziny ═════
  const gni = T(4, 'gniazda')
  const lad = T(4, 'ładowanie')
  const zer = T(4, 'zera')
  const s5 = S(5)
  const c5 = s5 - 0.3
  const BOK: V3 = [-5.6, 0.62 - P, zB - 7]
  const BOK7: V3 = [-9, 0.62 - P, zB - 6]
  const ZAS: Zasil = { poz: [-17.5, -P, zB - 17], obrY: Math.PI, led: 1, siec: { x: 1, sr: [[-36, 0.35 - P, zB - 20], [-70, 0.35 - P, zB - 42], [-135, 0.35 - P, zB - 95]] } }
  const kabel = (d: DrukarkaFilm, u: number, x: number, bok: V3 = BOK) => { zasilacz(d, 0, ZAS); wtyczka(d, MO.gniazdo, ZAS, bok, u, x) }
  const WT4 = gni + 0.22
  const k4: Kl[] = [
    tyl(c4, 196, 24, 50, [-4, 2.6, -6]),
    tyl(WT4 - 0.3, 176, 14, 27, [2, 2.8, -2]),
    tyl(WT4 + 0.2, 172, 12, 24, [2.4, 2.9, -1.4]),
    tyl(lad + 0.5, 164, 15, 50, [0.6, 5.2, -2]),
    tyl(c5 + 0.7, 158, 16, 50, [0.6, 5.2, -2]),
  ]
  const u4: Ujecie = {
    od: c4,
    poza: (d, t) => {
      const c = wBokT(lot(t, k4), 0.2 * k(t, lad - 0.25, lad + 0.35, IO))
      podstawa(d, sw1(SWIECI.y, k(t, WT4, WT4 + 0.06)), null)
      kabel(d, k(t, c4 + 0.5, gni - 0.24, IO), k(t, gni - 0.2, WT4, IOQ))
      d.etykiety({ wystaje: 0.1 })
      stan(d, H, 'zgaszona', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  }
  pasami(u4, c4, 0.85, 0.25)
  B.napis('zasilacz do akumulatora', T(4, 'podłącz') - 0.02, lad - 0.12)
  B.podpis('gniazdo', sw([MO.gniazdo[0], MO.gniazdo[1] + 0.5, MO.gniazdo[2]]), T(4, 'gniazda') - 0.5, lad - 0.2, 300, -190)
  B.napis('około 2 godziny', T(4, 'około') - 0.04, c5 - 0.04)
  B.dz('szum', c4 + 0.5, 0.35)
  B.dz('wtyczka', WT4, 1)

  // wskaźnik stoi po lewej przez sceny 4 i 5, zmienia się tylko obraz za nim
  const pon = T(5, 'poniżej')
  const dzw = T(5, 'dziewięćdziesięciu')
  const zat = T(5, 'zatrzymuje')
  const dru = T(5, 'drukarka')
  const tak = T(5, 'tak')
  const s6 = S(6)
  const c6 = s6 - 0.26
  const PEL = T(4, 'godzin') + 0.2 // pełny
  const D90 = dzw + 0.42 // spada poniżej 90%
  const RUS = D90 + 0.14
  const STO = dru + 0.02
  const lev = (t: number) => {
    if (t < PEL) return k(t, zer - 0.05, PEL, (x) => x)
    if (t < RUS) return lerp(1, 0.88, k(t, s5 + 0.35, D90 + 0.08, (x) => x))
    return 0.88 + 0.04 * k(t, RUS, STO, (x) => x) + 0.08 * k(t, tak + 0.05, c6 - 0.3, (x) => x)
  }
  B.N.push({
    od: lad - 0.1,
    doo: c6 + 0.1,
    el: (t) => (
      <Miernik
        lev={lev(t)}
        kol={t < s5 ? miesz(ZOLTE, ZIEL, k(t, PEL - 0.04, PEL + 0.08)) : t < c6 - 0.32 ? miesz(ZIEL, ZOLTE, k(t, RUS - 0.06, RUS + 0.06)) : miesz(ZOLTE, ZIEL, k(t, c6 - 0.32, c6 - 0.24))}
        czas={t < s5 - 0.1 ? k(t, zer - 0.1, PEL, (x) => x) * (1 - k(t, c5 - 0.2, c5 - 0.04)) : 0}
        prog={k(t, pon - 0.06, pon + 0.3, IO) * (1 - k(t, tak - 0.1, tak + 0.1))}
        pauza={k(t, STO - 0.04, STO + 0.16, OUT) * (1 - k(t, tak - 0.08, tak + 0.08))}
        wj={k(t, lad - 0.08, lad + 0.34, OUT) * (1 - k(t, c6 - 0.16, c6 + 0.08, IN))}
      />
    ),
  })
  B.dz('szum', lad, 0.4)
  B.dz('licznik', zer - 0.05, 0.35, { dl: PEL - zer })
  B.dz('lampka', PEL, 0.7)

  // ═════ 5. Ładowanie dopiero poniżej 90%; w czasie druku stoi ═════
  // w czasie druku diody podstawy zostają pod dolną krawędzią kadru: instrukcja nie podaje, co wtedy świeci
  const WYZ = H.t ? 6 : 2.4
  const k5: Kl[] = [
    przod(c5, 34, 13, 44, [3.4, 5, 0]),
    przod(RUS + 0.2, 26, 12, 38, [4, 4.6, 0]),
    { t: STO + 0.1, az: 20, el: 18, d: 45 * F, cel: [0, P + H.WYL[1] + WYZ, H.WYL[2] + 1], fov: 26 },
    { t: c6 + 0.8, az: 14, el: 17, d: 42 * F, cel: [0, P + H.WYL[1] + WYZ, H.WYL[2] + 1], fov: 26 },
  ]
  const u5: Ujecie = {
    od: c5,
    poza: (d, t) => {
      const c = wBokT(lot(t, k5), 0.2)
      const x = k(t, RUS - 0.03, RUS + 0.03)
      podstawa(d, sw1(x < 0.5 ? SWIECI.g : SWIECI.y, Math.abs(2 * x - 1)), x < 0.5 ? { n: 3, kolor: SWIECI.g } : { n: 2, kolor: SWIECI.y })
      const p = (H.t ? 5.8 : 7.6) * k(t, STO, tak - 0.06, IO)
      d.etykiety({ posuw: p, wystaje: 0.1 + p })
      stan(d, H, 'gotowa', t, { z: 'zgaszona', x: k(t, zat, zat + 0.2) })
      return { kadr: c, ust: swiatlo(c) }
    },
  }
  pasami(u5, c5, 0.7)
  B.napis('ładowanie poniżej 90%', pon - 0.04, zat - 0.12)
  B.napis('druk wstrzymuje ładowanie', zat - 0.02, tak - 0.12)
  B.napis('praca prawidłowa', tak - 0.02, c6 - 0.04)
  B.dz('lampka', RUS, 0.8)
  B.dz('druk', STO, 0.5, { dl: tak - STO - 0.06 })

  // ═════ 6. Miga na czerwono: za gorący albo za zimny; temperatura pokojowa, ponowne sprawdzenie ═════
  const mi6 = T(6, 'miga')
  const ak6 = T(6, 'akumulator')
  const gor6 = T(6, 'gorący')
  const zim = T(6, 'zimny')
  const poj = T(6, 'pokojowej')
  const spr = T(6, 'sprawdź')
  const s7 = S(7)
  const c7 = s7 - 0.26
  const k6: Kl[] = [
    przod(c6, 16, 11, 25),
    przod(ak6, 24, 12, 35, [4.6, 4.2, 0]),
    przod(zim, 32, 13, 38, [4.6, 4.4, 0]),
    przod(c7 + 0.8, 24, 12, 35, [4.6, 4.2, 0]),
  ]
  const STOP6 = poj + 0.62
  const u6: Ujecie = {
    od: c6,
    poza: (d, t) => {
      const c = wBokT(lot(t, k6), 0.23 * k(t, ak6 - 0.35, ak6 + 0.2, IO))
      const f = (((t - mi6) % 0.8) + 0.8) % 0.8
      const m = t < STOP6 ? k(f, 0, 0.04) * (1 - k(f, 0.42, 0.47)) : 0
      const y = k(t, spr + 0.1, spr + 0.16)
      podstawa(d, y > 0 ? sw1(SWIECI.y, y) : sw1(SWIECI.r, m), y > 0 ? { n: 1, kolor: SWIECI.y, moc: y } : null)
      d.etykiety({ wystaje: 0.1 })
      stan(d, H, 'zgaszona', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  }
  pasami(u6, c6, 0.7)
  const temp = (t: number) => 0.5 + 0.42 * k(t, gor6 - 0.3, gor6 + 0.2, IO) - 0.84 * k(t, zim - 0.36, zim + 0.16, IO) + 0.42 * k(t, T(6, 'zostaw') + 0.1, poj + 0.4, IO)
  B.napis('miga na czerwono', mi6 - 0.04, gor6 - 0.14)
  B.napis('ponowne sprawdzenie', spr - 0.02, c7 - 0.02)
  B.N.push({ od: ak6 - 0.06, doo: c7 + 0.06, el: (t) => <Termometr t={t} od={ak6 - 0.04} doo={c7 + 0.04} lev={temp(t)} ch={[gor6 - 0.04, poj - 0.06, zim - 0.04]} /> })
  for (let i = 0; mi6 + i * 0.8 < STOP6 - 0.05; i++) B.dz('lampka', mi6 + i * 0.8, 0.45)
  B.dz('szum', ak6, 0.4)
  B.dz('dotyk', gor6, 0.6)
  B.dz('dotyk', zim, 0.6)
  B.dz('lampka', spr + 0.1, 0.8)

  // ═════ 7. Świeci bez przerwy: błąd w środku; wyjąć, włożyć, naładować ═════
  const sw7 = T(7, 'świeci') - 0.04
  const wyj = T(7, 'wyjmij')
  const wlo = T(7, 'włóż')
  const nal = T(7, 'naładuj')
  const s8 = S(8)
  const c8 = s8 - 0.26
  const c7b = wyj - 0.36
  const k7: Kl[] = [
    przod(c7, 36, 12, 30),
    przod(sw7 + 0.2, 30, 11, 26),
    przod(c7b + 0.7, 18, 10, 25),
  ]
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    podstawa(d, sw1(SWIECI.r), null)
    d.etykiety({ wystaje: 0.1 })
    stan(d, H, 'zgaszona', t)
    return c
  }
  pasami({ od: c7, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } }, c7, 0.6)
  B.ujecie({ od: sw7, krag: { p: LED, dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  const WL7 = wlo + 0.78
  const WS7 = (t: number) => 1 - k(t, wyj - 0.02, wyj + 0.86, IO) + k(t, wlo - 0.04, WL7, IOQ)
  const k7b: Kl[] = [
    { t: c7b, az: 128, el: 17, d: 74 * F, cel: [0, 6, zB + 2], fov: 26 },
    { t: wlo, az: 138, el: 17, d: 70 * F, cel: [0, 5, zB - 3], fov: 26 },
    { t: nal + 0.2, az: 158, el: 14, d: 42, cel: [1.6, 3.6, zB - 2], fov: 26 },
    { t: c8 + 0.6, az: 166, el: 12, d: 34, cel: [2, 3.2, zB - 2], fov: 26 },
  ]
  const WT7 = nal + 0.36
  const u7b: Ujecie = {
    od: c7b,
    poza: (d, t) => {
      const c = lot(t, k7b)
      podstawa(d, sw1(t < WT7 ? SWIECI.r : SWIECI.y, t < WT7 ? 1 : k(t, WT7, WT7 + 0.06)), null, { w: WS7(t) })
      kabel(d, k(t, WL7 - 0.1, nal + 0.12, IO), k(t, nal + 0.1, WT7, IOQ), BOK7)
      d.etykiety({ wystaje: 0.1 })
      stan(d, H, 'zgaszona', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  }
  pasami(u7b, c7b, 0.6)
  B.napis('świeci bez przerwy', sw7 + 0.1, T(7, 'środku') - 0.12)
  B.napis('błąd akumulatora', T(7, 'środku'), c7b - 0.02)
  B.napis('wyjmij akumulator', wyj, wlo - 0.12)
  B.napis('włóż z powrotem', wlo, nal - 0.12)
  B.napis('naładuj', nal, c8 - 0.02)
  B.dz('lampka', sw7, 0.8)
  B.dz('wysun', wyj + 0.1, 0.8)
  B.dz('nasun', wlo + 0.1, 0.8)
  B.dz('klik', WL7, 1)
  B.dz('wtyczka', WT7, 1)

  // ═════ 8. Górna dioda zielona: GOTOWE ═════
  const MOC = T(8, 'dioda') - 0.02
  const s9 = S(9)
  const ROZ = s9 - 0.3 // obraz się rozładowuje: pasy opadają
  const k8: Kl[] = [
    przod(c8, 30, 11, 28),
    przod(MOC + 0.04, 22, 10, 24),
    kl(MOC + 0.56, K.przod, { az: 6, el: 8, dm: 1.62, cel: [0, YT * 0.68, 0] }),
    kl(ROZ + 0.8, K.przod, { az: 0, el: 8, dm: 1.56, cel: [0, YT * 0.68, 0] }),
  ]
  const h8 = slowo({ tx: 'GOTOWE', ref: lot(ROZ, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number, ok: boolean): Kadr => {
    const c = lot(t, k8)
    podstawa(d, sw1(ok ? SWIECI.g : SWIECI.y), { n: ok ? 3 : 2, kolor: ok ? SWIECI.g : SWIECI.y })
    const p = 4.9 * k(t, MOC + 0.7, MOC + 1.7, IO)
    d.etykiety({ posuw: p, wystaje: 0.1 + p })
    stan(d, H, ok ? 'gotowa' : 'zgaszona', t)
    if (ok) h8(d, c, oknoSlowa(t, MOC + 0.36, ROZ + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.36, MOC + 0.58, OUT)) })
    return c
  }

  // ═════ 9. Dalej czerwona: wymiana akumulatora, plansza serwisu ═════
  const cze = T(9, 'czerwona') - 0.04
  const ak9 = T(9, 'akumulator')
  const zuz = T(9, 'zużyty')
  const trz = T(9, 'trzeba')
  const wym = T(9, 'wymienić')
  const zgl = T(9, 'zgłoś')
  const OUT9: [number, number] = [zuz + 0.42, trz - 0.02]
  const IN9: [number, number] = [trz + 0.12, wym + 0.34]
  const k9: Kl[] = [
    przod(ROZ, 28, 11, 27),
    przod(ak9, 20, 10, 25),
    { t: zuz + 0.4, az: 112, el: 16, d: 68 * F, cel: [0, 7.6, zB * 0.5], fov: 26 },
    { t: zgl + 0.4, az: 126, el: 16, d: 66 * F, cel: [0, 7.2, zB * 0.65], fov: 26 },
  ]
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    const nowy = t > (OUT9[1] + IN9[0]) / 2
    // stary akumulator wyjeżdża za kadr, z tej samej strony wjeżdża nowy
    podstawa(d, sw1(nowy ? SWIECI.g : SWIECI.r), nowy ? { n: 3, kolor: SWIECI.g } : null, { w: nowy ? lerp(-1.9, 1, k(t, ...IN9, OUT)) : lerp(1, -1.9, k(t, ...OUT9, IN)) })
    d.etykiety({ wystaje: 0.1 })
    stan(d, H, 'zgaszona', t)
    return c
  }
  // scena 9 leży pod sceną 8: odsłania się, gdy pasy ósemki opadają
  B.ujecie({ od: ROZ - 0.05, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  const poziom8 = (t: number) => (t < ROZ ? 3 : 2.99 * (1 - k(t, ROZ, ROZ + 0.62, IO)))
  const opada = (t: number) => pas3(poziom8(t))
  ramki(ROZ, ROZ + 0.62, poziom8)
  pasami({ od: c8, doo: MOC + 0.6, poza: (d, t) => { const c = p8(d, t, false); return { kadr: c, ust: swiatlo(c) } } }, c8, 0.5)
  B.ujecie({ od: MOC, doo: ROZ + 0.62, krag: { p: LED, dl: 0.36 }, sc: opada, poza: (d, t) => { const c = p8(d, t, true); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('lampka', MOC, 0.9)
  B.dz('uderzenie', MOC + 0.36, 1)
  B.dz('druk', MOC + 0.7, 0.35, { dl: 1 })
  B.dz('syk', ROZ + 0.05, 0.45)
  for (const x of [0.2, 0.36, 0.55]) B.dz('przelacznik', ROZ + x, 0.4)
  B.ujecie({ od: cze, krag: { p: LED, dl: 0.38 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  pasami({ od: trz - 0.14, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } }, trz - 0.14, 0.5)
  B.napis('zużyty albo uszkodzony', zuz - 0.04, trz - 0.16)
  B.napis('wymiana akumulatora', trz + 0.04, zgl - 0.14)
  B.dz('lampka', cze, 0.8)
  B.dz('uderzenie', cze + 0.1, 0.8)
  B.dz('szum', ak9 + 0.2, 0.4)
  B.dz('wysun', OUT9[0], 0.8)
  B.dz('nasun', IN9[0], 0.8)
  B.dz('klik', IN9[1] - 0.02, 1)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [6.6, 5.6, MO.wieza[2]] })
  return q
}

export const Zd620dAkumulatorNieLaduje = utworzFilm('ZD620d', film)
export const Zd620tAkumulatorNieLaduje = utworzFilm('ZD620t', film)
export const Zd621dAkumulatorNieLaduje = utworzFilm('ZD621d', film)
export const Zd621tAkumulatorNieLaduje = utworzFilm('ZD621t', film)
