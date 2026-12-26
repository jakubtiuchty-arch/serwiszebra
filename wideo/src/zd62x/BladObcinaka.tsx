import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import { ROLKA_R, torEtykiet, type Tor } from './etykiety'
import type { DrukarkaFilm, OpcjeEtykiet } from './film'
import { CZERWONY, ZIELONY, ZOLTY } from './model'
import type { P2 } from './skorupa'
import { ZIEL, bry, haslo, kl, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Ikona, type Koniec } from './Zestaw'

// „Cut Error” / „Cutter Error”: zablokowany nóż obcinaka (ZD620d, ZD620t, ZD621d, ZD621t z obcinakiem, opcja fabryczna).
// Motyw: nóż opada z góry na dół. Tnie etykiety w szczelinie, a tym samym ruchem odcina całe sceny: nowy obraz wjeżdża za ostrzem.
// Według instrukcji Zebry („Alert: Cutter Error”, „Cleaning the Cutter Option”, „Power-On Self Test”): przytrzymać POWER 5 s, włączyć,
// nic nie wkładać do szczeliny, bez alkoholu; ciąć w przerwie, odcinek co najmniej 25,4 mm.

const SKOK = 5.4
/** szerokość etykiety na schemacie (cm) */
const SZE = 9.6
/** nóż zablokowany: wbity w etykietę w połowie drogi */
const ZAC = 0.5

// ───────────────────────── schemat 2D: nóż, obudowa, etykiety ─────────────────────────

/** ostrze widziane z przodu: y = krawędź tnąca */
const Ostrze: React.FC<{ x0: number; x1: number; y: number; h: number; czer?: number }> = ({ x0, x1, y, h, czer = 0 }) => (
  <g>
    <rect x={x0} y={y - h} width={x1 - x0} height={h} fill="url(#stal)" />
    <polygon points={`${x0},${y - 40} ${x1},${y - 40} ${x1},${y - 3} ${x0},${y - 3}`} fill="#F7FAFB" />
    <rect x={x0} y={y - 42} width={x1 - x0} height={3} fill="#8E9AA3" />
    <rect x={x0} y={y - 5} width={x1 - x0} height={5} fill={TUSZ} />
    {czer > 0 && <rect x={x0} y={y - 9} width={x1 - x0} height={9} fill={CZERW} opacity={czer} />}
  </g>
)
const Stal: React.FC = () => (
  <defs>
    <linearGradient id="stal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9DA9B2" />
      <stop offset="0.45" stopColor="#CFD7DC" />
      <stop offset="1" stopColor="#B3BEC6" />
    </linearGradient>
  </defs>
)
const KRESKI = [6, 3, 9, 3, 4, 12, 4, 6, 3, 10, 5, 3, 8, 4, 12, 3, 5, 9, 3, 6, 4, 10, 3, 7, 5, 3, 11, 4, 6, 3]
/** jedna etykieta: w = szerokość, h = wysokość; kod kreskowy i napis */
const Etykieta: React.FC<{ x: number; y: number; w: number; h: number }> = ({ x, y, w, h }) => {
  let p = x + w * 0.1
  const sk = (w * 0.8) / KRESKI.reduce((a, b) => a + b + 4, 0)
  const m = h > 220
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill="#FFFFFF" stroke="#D9DEE2" strokeWidth={2} />
      {m && <text x={x + w * 0.1} y={y + h * 0.22} fontFamily={FONT} fontWeight={700} fontSize={h * 0.13} fill={TUSZ}>A12-04</text>}
      {KRESKI.map((b, i) => {
        const r = <rect key={i} x={p} y={y + h * (m ? 0.32 : 0.18)} width={b * sk} height={h * (m ? 0.42 : 0.64)} fill={TUSZ} />
        p += (b + 4) * sk
        return r
      })}
      {m && <text x={x + w / 2} y={y + h * 0.9} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={h * 0.095} fill={TUSZ}>5 901234 123457</text>}
    </g>
  )
}

/** trzy przeszkody pod nożem: zagięta etykieta, klej, spinacz (środek x, spód y) */
const Przeszkoda: React.FC<{ i: number; x: number; y: number }> = ({ i, x, y }) =>
  i === 0 ? (
    <g>
      <path d={`M${x - 150} ${y} L${x - 112} ${y - 118} L${x - 20} ${y - 74} L${x + 62} ${y - 122} L${x + 150} ${y} Z`} fill="#FFFFFF" stroke="#C9D0D5" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M${x - 20} ${y - 74} L${x + 62} ${y - 122} L${x + 150} ${y} L${x + 6} ${y} Z`} fill="#EDF0F2" stroke="#C9D0D5" strokeWidth={3} strokeLinejoin="round" />
      {[0, 1, 2, 3, 4, 5].map((j) => <path key={j} d={`M${x - 104 + j * 15} ${y - 14} L${x - 92 + j * 13} ${y - 82 + j * 5}`} stroke={TUSZ} strokeWidth={j % 2 ? 4 : 8} />)}
      {[0, 1, 2, 3, 4].map((j) => <path key={`p${j}`} d={`M${x + 34 + j * 18} ${y - 14} L${x + 20 + j * 16} ${y - 74 + j * 3}`} stroke={TUSZ} strokeWidth={j % 2 ? 8 : 4} />)}
    </g>
  ) : i === 1 ? (
    <g>
      <path d={`M${x - 150} ${y} C${x - 150} ${y - 60} ${x - 104} ${y - 58} ${x - 82} ${y - 92} C${x - 58} ${y - 128} ${x - 14} ${y - 128} ${x + 14} ${y - 104} C${x + 44} ${y - 80} ${x + 74} ${y - 104} ${x + 100} ${y - 76} C${x + 122} ${y - 52} ${x + 150} ${y - 48} ${x + 150} ${y} Z`} fill="#E7B53A" />
      <path d={`M${x - 74} ${y - 78} C${x - 58} ${y - 104} ${x - 24} ${y - 106} ${x - 6} ${y - 92}`} fill="none" stroke="#FFF1C4" strokeWidth={11} strokeLinecap="round" />
    </g>
  ) : (
    <path d={`M${x + 96} ${y - 34} H${x - 84} a30 30 0 0 1 0 -72 H${x + 92} a42 42 0 0 1 0 96 H${x - 60}`} transform={`rotate(-4 ${x} ${y})`} fill="none" stroke="#5B6872" strokeWidth={13} strokeLinecap="round" />
  )

const Tekst: React.FC<{ x: number; y: number; tx: string; kr: number; rozm?: number }> = ({ x, y, tx, kr, rozm = 50 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={rozm} fill={TUSZ} opacity={kr}>{tx}</text>
)

// ───────────────────────── znaki zakazu ─────────────────────────

const Rzecz: React.FC<{ i: number }> = ({ i }) =>
  i === 0 ? (
    // dłoń z wyciągniętym palcem
    <path d="M-26 78 C-58 60 -74 34 -86 8 C-94 -10 -72 -22 -60 -6 L-42 18 V-84 C-42 -106 -10 -106 -10 -84 V-22 C-10 -40 20 -40 20 -20 V-12 C22 -28 48 -26 48 -8 V2 C52 -12 74 -8 74 10 V38 C74 60 62 70 56 78 Z" fill="#F0C6A2" stroke={TUSZ} strokeWidth={6} strokeLinejoin="round" />
  ) : i === 1 ? (
    <g transform="rotate(-38)">
      <rect x={-92} y={-6} width={184} height={12} fill="#CBD3D8" stroke={TUSZ} strokeWidth={4} />
      {[-1, 1].map((s) => <ellipse key={s} cx={s * 96} cy={0} rx={34} ry={20} fill="#FFFFFF" stroke={TUSZ} strokeWidth={6} />)}
    </g>
  ) : i === 2 ? (
    <g transform="rotate(-38)">
      <rect x={-20} y={-8} width={128} height={16} fill="#B9C3CA" stroke={TUSZ} strokeWidth={5} />
      <path d="M104 -13 H124 V13 H104 Z" fill="#B9C3CA" stroke={TUSZ} strokeWidth={5} />
      <rect x={-124} y={-27} width={106} height={54} rx={17} fill="#E0662B" stroke={TUSZ} strokeWidth={6} />
      <path d="M-106 -10 H-38 M-106 10 H-38" stroke={TUSZ} strokeWidth={5} strokeLinecap="round" />
    </g>
  ) : (
    <g>
      <path d="M-46 -30 C-46 -52 -20 -50 -20 -66 H20 C20 -50 46 -52 46 -30 V84 C46 92 40 96 34 96 H-34 C-40 96 -46 92 -46 84 Z" fill="#CFE6F2" stroke={TUSZ} strokeWidth={6} strokeLinejoin="round" />
      <rect x={-22} y={-98} width={44} height={32} rx={6} fill="#3E7CA6" stroke={TUSZ} strokeWidth={6} />
      <rect x={-46} y={-4} width={92} height={56} fill="#FFFFFF" stroke={TUSZ} strokeWidth={5} />
      <path d="M0 6 C14 22 14 40 0 40 C-14 40 -14 22 0 6 Z" fill="#3E7CA6" />
    </g>
  )

// ───────────────────────── cięcie między scenami ─────────────────────────

const DL_CIECIA = 0.38
/** krawędź ostrza (px od góry kadru) w cięciu zaczętym w chwili a */
const krawedz = (t: number, a: number) => lerp(-10, 1330, k(t, a, a + DL_CIECIA, (x) => x * x * (1.6 - 0.6 * x)))
/** nowa scena odsłania się od góry za ostrzem */
const zaOstrzem = (a: number) => (t: number) => (t < a + DL_CIECIA ? `M0 0H1920V${Math.max(1, krawedz(t, a)).toFixed(1)}H0Z` : null)
const cieciem = (B: Budowa, a: number) => {
  B.N.push({
    od: a,
    doo: a + DL_CIECIA,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Stal />
        <Ostrze x0={-10} x1={1930} y={krawedz(t, a)} h={230} />
      </svg>
    ),
  })
  B.dz('ciecie', a + 0.3, 0.7)
}

/** diody po włączeniu zapalają się i gasną w różnych układach („Power-On Self Test”), na końcu zostaje sama pierwsza */
const UKLADY: [Ikona, string][][] = [
  [['status', ZOLTY]],
  [['status', ZIELONY], ['pause', ZOLTY], ['data', ZIELONY], ['supplies', ZIELONY], ['network', ZIELONY]],
  [['pause', ZOLTY], ['supplies', CZERWONY]],
  [['status', CZERWONY], ['data', ZIELONY], ['network', ZOLTY]],
  [['status', ZOLTY], ['pause', ZOLTY], ['data', ZOLTY], ['supplies', ZOLTY], ['network', ZOLTY]],
]
const rozruch = (d: DrukarkaFilm, t: number, a: number) => {
  if (t < a) return
  const n = Math.floor((t - a) / 0.3)
  const x = t - a - n * 0.3
  const m = Math.min(k(x, 0, 0.05), 1 - k(x, 0.24, 0.3))
  for (const [i, kol] of UKLADY[n % UKLADY.length]) d.dioda(i, kol, m)
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  // droga etykiety przy obcinaku kończy się na linii noża: s = 0; czoło szczeliny jest H.CZOLO cm dalej
  const tor = (ug: number) => torEtykiet(bry(H.typ), H.typ, ROLKA_R[H.typ], true, Math.round(ug * 20) / 20, 0)
  const TOR = tor(1)
  /** nóż wbity w etykietę wygina ją w dół */
  const wgnieciona = (g: number) => (g < 0.002 ? undefined : (s: number, W: Tor): P2 => { const [z, y] = W.p(s); return [z, y - g * Math.exp(-((s / 0.75) ** 2))] })
  /** etykiety zawsze po założeniu obcinaka: od tego zależy ich droga; noz 0..1 */
  const etyk = (d: DrukarkaFilm, o: OpcjeEtykiet, noz = 0, wbity = false) => {
    d.obetnij(true, noz)
    d.etykiety({ ...o, tor: wbity ? wgnieciona(Math.max(0, 0.58 * noz - (H.t ? 0.03 : 0.09))) : undefined })
  }
  /** odcięty kawałek w drodze na blat (u = 0..1): prostuje się i kładzie płasko przed drukarką */
  const kawalek = (d: DrukarkaFilm, i: number, s1: number, pos: number, u: number, druk: 'druk' | 'puste', bok = 0, x = 0) => {
    const Tk = tor(1 - u)
    const [a, b] = [Tk.p(0.02), Tk.p(s1 - 0.02)]
    const wys = Tk.p(s1 / 2)[1]
const P: V3 = [x * u, (0.05 + i * 0.03 - wys) * u, 5.4 * Math.pow(u, 0.62) + bok * u]
    const w = d.odciete(i, 0, s1, { posuw: pos, druk, T: Tk, p: P, rx: Math.atan2(b[1] - a[1], b[0] - a[0]) * u })
    if (!x) return
    // skręt wokół osi pionowej: drugi kawałek leży na blacie krzywo, obok pierwszego
    w.g.rotation.y = -0.09 * x * u
    const [cz, cy] = Tk.p(s1 / 2)
    const c = new THREE.Vector3(0, cy, cz).applyEuler(w.g.rotation)
    w.g.position.set(P[0] - c.x, P[1] + cy - c.y, P[2] + cz - c.z)
  }
  const pkt = (s: number, x: number, h = 0.03): V3 => { const [z, y] = TOR.p(s); return [x, y + h, z] }
  const slot = (o: Parameters<typeof kl>[2] = {}) => ({ cel: [0, H.OBC[1] - 0.2, H.OBC[2]] as V3, ...o })
  const tasma = (d: DrukarkaFilm, posuw = 0) => d.barwiaca({ posuw })

  /**
   * Druk z cięciem: kolejne odcinki [początek druku, chwila cięcia, długość]. Odcięty kawałek zsuwa się i kładzie przed drukarką.
   */
  const tnijEtykiety = (d: DrukarkaFilm, t: number, C: [number, number, number][], druk: 'druk' | 'puste' = 'druk') => {
    let p = 0
    let w = 0
    let noz = 0
    const spada: { i: number; s1: number; pos: number; c: number }[] = []
    C.forEach(([a, c, dl], i) => {
      if (t >= c) spada.push({ i, s1: dl, pos: p + dl, c })
      const x = dl * k(t, a, c - 0.1, IO)
      p += x
      w = t >= c ? 0 : w + x
      noz = Math.max(noz, k(t, c - 0.09, c, IN) * (1 - k(t, c + 0.09, c + 0.26, OUT)))
    })
    tasma(d, p)
    etyk(d, { posuw: p, wystaje: w, druk }, noz)
    for (const { i, s1, pos, c } of spada) if (i < 4) kawalek(d, i, s1, pos, k(t, c + 0.05, c + 0.62, IN), druk, i * 1.6, i * 1.9)
    return p
  }

  // ═════ 1. Druk i cięcie w szczelinie; przy drugiej etykiecie nóż staje. Czerwone zalanie, BŁĄD OBCINAKA, ekran z komunikatem ═════
  const ZAL = T(1, 'świeci') - 0.1
  const kom = T(1, 'komunikat')
  const err = T(1, 'error')
  const s2 = S(2)
  const nz = nazwaNaStart(B, ZAL)
  const C1 = nz.N + 0.72
  const JAM = ZAL - 0.2
  const jamEtyk = (d: DrukarkaFilm, t: number) => {
    if (t <= C1 + 0.26) return void tnijEtykiety(d, t, [[C1 - 2.3, C1, SKOK]])
    const x = SKOK * 0.8 * k(t, C1 + 0.26, JAM - 0.08, IO)
    tasma(d, SKOK + x)
    etyk(d, { posuw: SKOK + x, wystaje: x, druk: 'druk' }, ZAC * k(t, JAM - 0.07, JAM, IN) + 0.03 * drga(t, JAM, 9, 9), true)
    kawalek(d, 0, SKOK, SKOK, k(t, C1 + 0.05, C1 + 0.62, IN), 'druk')
  }
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.obcinak, slot({ az: -22, el: 14, dm: 0.68 })),
    kl(C1 + 0.5, K.obcinak, slot({ az: -18, el: 12, dm: 0.72 })),
    kl(JAM, K.obcinak, slot({ az: -12, el: 9, dm: 0.58 })),
    kl(ZAL + 0.02, K.obcinak, slot({ az: -10, el: 10, dm: 0.62 })),
    kl(ZAL + 0.5, K.przod, { el: 9, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(kom - 0.12, K.przod, { az: -7, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
    kl(kom + 0.42, K.panel, { az: -8, dm: 1.02 }),
    kl(err + 0.1, K.ekran, { dm: 1.0 }),
    kl(s2 + 0.3, K.ekran, { dm: 0.9 }),
  ]
  const h1 = haslo({ tx: 'BŁĄD OBCINAKA', ref: lot(kom - 0.3, k1, { dryf: 0 }), szer: 0.84 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    jamEtyk(d, t)
    stan(d, H, 'noz', t, { z: 'gotowa', x: k(t, JAM, JAM + 0.06) })
    nz.rys(d, c, t)
    h1(d, c, oknoSlowa(t, ZAL + 0.42, kom - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.42, ZAL + 0.66, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.OBC, dl: 0.38 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.dz('druk', 0, 0.4, { dl: C1 - 0.12 })
  B.dz('ciecie', C1, 0.9)
  B.dz('druk', C1 + 0.26, 0.35, { dl: JAM - C1 - 0.34 })
  B.dz('uderzenie', JAM, 0.8)
  B.dz('uderzenie', ZAL + 0.4, 1)
  B.dz('szum', kom + 0.2, 0.4)
  B.dz('lampka', err - 0.1, 0.8)

  // ═════ 2. Z bliska: nóż wbity w etykietę w połowie drogi; potem schemat: etykieta, klej albo coś obcego ═════
  const zat = T(2, 'zatrzymała')
  const poz = [T(2, 'etykieta') + 0.12, T(2, 'klej') + 0.1, T(2, 'obcego') + 0.04]
  const s3 = S(3)
  const k2: Kl[] = [
    kl(s2, K.obcinak, slot({ az: -20, el: 7, dm: 0.5, cel: [-1.6, H.OBC[1] + 0.1, H.OBC[2]] })),
    kl(T(2, 'połowie'), K.obcinak, slot({ az: -13, el: 4, dm: 0.4, cel: [-2.4, H.OBC[1] + 0.2, H.OBC[2]] })),
    kl(zat + 0.3, K.obcinak, slot({ az: -10, el: 4, dm: 0.38, cel: [-2.4, H.OBC[1] + 0.2, H.OBC[2]] })),
  ]
  B.ujecie({
    od: s2,
    krag: { p: H.EKR.sr, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      stan(d, H, 'noz', t)
      tasma(d)
      // nóż próbuje jeszcze dwa razy i staje
      const u = [T(2, 'stanął') - 0.1, T(2, 'połowie') - 0.02].reduce((m, a) => m + k(t, a - 0.16, a - 0.06) * (1 - k(t, a - 0.06, a, IN)), 0)
      etyk(d, { posuw: 1.8 * SKOK, wystaje: 0.8 * SKOK, druk: 'druk' }, ZAC * (1 - 0.8 * u), true)
      return { kadr: c, ust: swiatlo(c, { klucz: [-6, 14, 60] }) }
    },
  })
  B.napis('nóż stanął w połowie drogi', T(2, 'nóż') - 0.05, zat - 0.2)
  const WJ = zat - 0.16 // arkusz schematu wjeżdża za ostrzem
  const G0 = 300 // krawędź noża w górze
  const GP = 588 // krawędź na przeszkodzie
  const XP = [420, 960, 1500]
  B.N.push({
    od: WJ,
    doo: s3 + 0.36,
    el: (t) => {
      const y = krawedz(t, WJ)
      const sp = 1200 * k(t, s3 - 0.02, s3 + 0.34, IN)
      let e = G0
      poz.forEach((a, i) => {
        const w = k(t, a - 0.12, a, IN) * (i === 2 ? 1 : 1 - k(t, a + 0.1, a + 0.34, OUT))
        e = Math.max(e, lerp(G0, GP, w) + 9 * drga(t, a, 9, 8) * w)
      })
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: sp, clipPath: `inset(0 0 ${Math.max(0, 1080 - y)}px 0)`, boxShadow: '0 -20px 60px rgba(19,32,43,.25)' }}>
          <Stal />
          <rect width={1920} height={1080} fill={TLO} />
          {XP.map((x, i) => <g key={i} transform={`translate(${x} ${764 + 560 * (1 - k(t, poz[i] - 0.52, poz[i] - 0.14, OUT))}) scale(1.45)`}><Przeszkoda i={i} x={0} y={0} /></g>)}
          <rect y={764} width={1920} height={316} fill={TLO} />
          <rect y={764} width={1920} height={92} fill="url(#stal)" />
          <rect y={764} width={1920} height={5} fill={TUSZ} />
          <Ostrze x0={-10} x1={1930} y={e} h={520} czer={k(t, poz[2], poz[2] + 0.1)} />
          {['etykieta', 'klej', 'coś obcego'].map((tx, i) => <Tekst key={tx} x={XP[i]} y={952} tx={tx} rozm={62} kr={k(t, poz[i] - 0.14, poz[i] + 0.02)} />)}
          {t < WJ + DL_CIECIA && <Ostrze x0={-10} x1={1930} y={y} h={210} />}
        </svg>
      )
    },
  })
  B.dz('szum', s2, 0.4)
  B.dz('uderzenie', T(2, 'stanął') - 0.1, 0.5)
  B.dz('uderzenie', T(2, 'połowie') - 0.02, 0.5)
  B.dz('ciecie', WJ + 0.3, 0.7)
  poz.forEach((a, i) => B.dz('uderzenie', a, 0.7 + 0.1 * i))

  // ═════ 3–5. Jedno ujęcie: arkusz spada, rząd diod bez ekranu, przytrzymany przycisk zasilania, wyłączenie, włączenie, nóż sprawdza drogę ═════
  const nie3 = T(3, 'nie')
  const wte = T(3, 'wtedy')
  const cze3 = T(3, 'czerwono')
  const s4 = S(4)
  const prz = T(4, 'przytrzymaj')
  const poc = T(4, 'poczekaj')
  const gas = T(4, 'wyłączy') + 0.08
  const s5 = S(5)
  const kr = T(5, 'krótkim') + 0.12
  const noz = T(5, 'nóż')
  const spr = T(5, 'sprawdzi')
  const wol = T(5, 'wolna')
  const s6 = S(6)
  /** rząd diod przy dolnej krawędzi kadru; przesunięcie rośnie z odległością, więc stoi w tym samym miejscu, a ekran zostaje poza kadrem */
  const DIO = (dm: number): Partial<Kl> & { dm: number } => ({ dm, ...(H.z620 ? { az: 0 } : {}), cel: [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 1.48 * dm : 1.35)] })
  const PAN: V3 = [K.panel.cel[0] - (H.z620 ? 0.4 : 0.8), K.panel.cel[1] + 0.4, K.panel.cel[2] - (H.z620 ? 0.2 : 0.9)]
  const k3: Kl[] = [
    kl(s3 - 0.1, K.diody, DIO(H.z620 ? 1.1 : 1.2)),
    kl(wte - 0.05, K.diody, DIO(H.z620 ? 1.0 : 1.06)),
    kl(s4 - 0.3, K.diody, DIO(0.9)),
    kl(T(4, 'przycisk') - 0.1, K.panel, { az: -9, dm: 0.98, cel: PAN }),
    kl(gas, K.panel, { az: -4, dm: 0.86, cel: PAN }),
    kl(kr + 0.1, K.panel, { az: -2, dm: 0.82, cel: PAN }),
    kl(noz - 0.32, K.panel, { az: 0, dm: 0.88, cel: PAN }),
    kl(noz + 0.3, K.obcinak, slot({ az: -12, el: 8, dm: 0.5, cel: [-1.6, H.OBC[1], H.OBC[2]] })),
    kl(s6 + 0.3, K.obcinak, slot({ az: -8, el: 5, dm: 0.42, cel: [-1.6, H.OBC[1], H.OBC[2]] })),
  ]
  const droga = (t: number) => {
    const a = spr - 0.05
    return ZAC * (1 - k(t, a, a + 0.16, IO)) + k(t, a + 0.24, a + 0.52, IO) * (1 - k(t, a + 0.66, wol + 0.12, IO))
  }
  B.ujecie({
    od: s3 - 0.06,
    poza: (d, t) => {
      const c = lot(t, k3)
      // po ponownym włączeniu etykieta jest odcięta i usunięta sprzed noża: czoło taśmy czeka tuż za nim
      const wyj = t > s5 ? 1 : 0
      tasma(d)
      if (!wyj) etyk(d, { posuw: 1.8 * SKOK, wystaje: 0.8 * SKOK, druk: 'druk' }, ZAC, true)
      else etyk(d, { posuw: -0.6, wystaje: -0.6, druk: 'puste' }, droga(t))
      if (t < gas + 0.3) stan(d, H, 'noz', t, { moc: 1 - k(t, gas, gas + 0.12) })
      else {
        stan(d, H, 'zgaszona', t)
        rozruch(d, t, kr + 0.14)
      }
      d.wcisnij('moc', Math.max(trzymaj(t, prz, gas), wcis(t, kr)))
      return { kadr: c, ust: swiatlo(c, t > noz - 0.3 ? { klucz: [lerp(-14, -6, k(t, noz - 0.3, noz + 0.3)), lerp(48, 20, k(t, noz - 0.3, noz + 0.3)), lerp(4, 60, k(t, noz - 0.3, noz + 0.3))] } : {}) }
    },
  })
  B.napis('drukarka bez ekranu', nie3 - 0.02, cze3 - 0.14)
  B.podpis('pierwsza: czerwona', H.LEDY.status, cze3 - 0.02, s4 - 0.1, H.z620 ? 70 : -40, -300)
  B.podpis('pozostałe: zgaszone', H.LEDY.data, T(3, 'tylko') - 0.02, s4 - 0.1, 300, -300)
  B.napis('przytrzymaj 5 sekund', prz - 0.04, poc - 0.12)
  B.napis('drukarka się wyłącza', poc - 0.02, s5 - 0.1)
  B.R.push({ i: 'moc', od: prz, doo: gas })
  B.napis('naciśnij krótko', kr - 0.3, noz - 0.3)
  B.napis('nóż sprawdza drogę', noz + 0.06, s6 - 0.1)
  B.dz('szum', s3 + 0.2, 0.5)
  B.dz('lampka', cze3, 0.7)
  B.dz('szum', s4 + 0.2, 0.4)
  B.dz('klik', prz, 0.9)
  B.dz('klik', gas, 0.7)
  B.dz('przelacznik', gas + 0.06, 0.6)
  B.dz('klik', kr, 0.9)
  B.dz('lampka', kr + 0.14, 0.7)
  B.dz('szum', noz - 0.1, 0.4)
  B.dz('nasun', spr + 0.3, 0.7)
  B.dz('klik', wol + 0.12, 0.7)

  // ═════ 6. Czego nie wkładać do szczeliny ═════
  const Z6 = [T(6, 'palców'), T(6, 'patyczka'), T(6, 'śrubokręta'), T(6, 'alkoholu')]
  const zni = T(6, 'zniszczy')
  const s7 = S(7)
  const k6: Kl[] = [
    kl(s6, K.obcinak, slot({ az: 14, el: 9, dm: 1.0, cel: [0, H.OBC[1] - 3.6, H.OBC[2]] })),
    kl(s7 + 0.2, K.obcinak, slot({ az: 4, el: 8, dm: 0.94, cel: [0, H.OBC[1] - 3.6, H.OBC[2]] })),
  ]
  cieciem(B, s6 - 0.06)
  B.ujecie({
    od: s6 - 0.06,
    sc: zaOstrzem(s6 - 0.06),
    poza: (d, t) => {
      const c = lot(t, k6)
      tasma(d)
      etyk(d, { posuw: -0.6, wystaje: -0.6, druk: 'puste' })
      stan(d, H, 'gotowa', t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nic nie wkładaj do szczeliny', T(6, 'nie') - 0.02, zni - 0.12)
  B.napis('alkohol niszczy powłokę noża', zni - 0.02, s7 - 0.1)
  B.N.push({
    od: Z6[0] - 0.4,
    doo: s7 + 0.36,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {['palce', 'patyczek', 'śrubokręt', 'alkohol'].map((tx, i) => {
          const a = Z6[i]
          const y = 790 + 520 * (1 - k(t, a - 0.32, a + 0.06, SPR)) + 560 * k(t, s7 - 0.12 + i * 0.03, s7 + 0.2 + i * 0.03, IN)
          const u = k(t, a + 0.12, a + 0.36, OUT)
          const l = k(t, a + 0.26, a + 0.44, OUT)
          return (
            <g key={tx} transform={`translate(${312 + i * 432} ${y})`}>
              <rect x={-196} y={-196} width={392} height={410} rx={34} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 14px 26px rgba(19,32,43,.22))' }} />
              <g transform="translate(0 -34) scale(1.02)"><Rzecz i={i} /></g>
              <circle cx={0} cy={-34} r={134} fill="none" stroke={CZERW} strokeWidth={19} pathLength={1} strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} transform="rotate(-90 0 -34)" />
              {l > 0 && <line x1={-95} y1={-129} x2={-95 + 190 * l} y2={-129 + 190 * l} stroke={CZERW} strokeWidth={19} />}
              <text x={0} y={184} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={54} fill={TUSZ}>{tx}</text>
            </g>
          )
        })}
      </svg>
    ),
  })
  Z6.forEach((a) => { B.dz('dotyk', a, 0.6); B.dz('klik', a + 0.36, 0.6) })

  // ═════ 7. Zielona pierwsza dioda, zielone zalanie, GOTOWE i próbne cięcie ═════
  const MOC = s7 + 0.6
  const wyd = T(7, 'wydrukuj')
  const utn = T(7, 'utnij') + 0.12
  const s8 = S(8)
  const C7: [number, number, number][] = [[wyd - 0.05, utn, SKOK]]
  const k7: Kl[] = [
    kl(s7 - 0.1, K.dioda, { dm: 1.05 }),
    kl(MOC - 0.2, K.dioda, { dm: 1.3 }),
    kl(MOC + 0.22, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(wyd - 0.14, K.przod, { az: -5, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(wyd + 0.42, K.wylot, { az: -20, el: 20, dm: 0.92, cel: [0, H.OBC[1] - 1.8, H.OBC[2] + 2] }),
    kl(s8 + 0.2, K.wylot, { az: -28, el: 26, dm: 0.96, cel: [0, H.OBC[1] - 2.6, H.OBC[2] + 3] }),
  ]
  const h7 = haslo({ tx: 'GOTOWE', ref: lot(wyd - 0.5, k7, { dryf: 0 }), szer: 0.74 })
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    stan(d, H, 'gotowa', t)
    tnijEtykiety(d, t, C7)
    h7(d, c, oknoSlowa(t, MOC - 0.02, wyd - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s7, krag: { p: H.OBC, dl: 0.34 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: H.LED, dl: 0.38 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.ujecie({ od: wyd - 0.04, krag: { p: H.OBC, dl: 0.34 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.napis('próbna etykieta', T(7, 'jedną') - 0.1, s8 - 0.1)
  B.dz('lampka', s7 + 0.05, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', wyd, 0.45, { dl: utn - wyd - 0.1 })
  B.dz('ciecie', utn, 1)
  B.dz('dotyk', utn + 0.62, 0.5)

  // ═════ 8. Drukarka tnie, obok widać etykiety z góry: w przerwie dobrze, przez etykietę zbiera się klej ═════
  const cie = T(8, 'przerwie') + 0.14
  const gdy = T(8, 'gdy')
  const zla = T(8, 'etykietę') + 0.2
  const zbi = T(8, 'zbiera')
  const s9 = S(9)
  const C8: [number, number, number][] = [[s8 + 0.1, cie, SKOK], [gdy - 0.1, zla, SKOK / 2]]
  const k8: Kl[] = [
    kl(s8, K.wylot, { az: -30, el: 20, dm: 1.34, cel: [0, H.OBC[1] - 1.2, H.OBC[2] + 1] }),
    kl(s9 + 0.2, K.wylot, { az: -20, el: 24, dm: 1.26, cel: [0, H.OBC[1] - 1.4, H.OBC[2] + 1] }),
  ]
  B.ujecie({
    od: s8,
    krag: { p: H.OBC, dl: 0.36 },
    poza: (d, t) => {
      const c = wBok(lot(t, k8), -0.24)
      stan(d, H, 'gotowa', t)
      tnijEtykiety(d, t, C8)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const CM = 64 // px na 1 cm na schemacie
  const X8 = 1390 // środek schematu
  const L8 = SZE * CM
  const Y8 = 620 // linia cięcia
  const CIE9 = s9 - 0.04
  B.N.push({
    od: s8,
    doo: CIE9 + DL_CIECIA,
    el: (t) => {
      const wj = -760 * (1 - k(t, s8 + 0.02, s8 + 0.46, OUT))
      // schemat znika za ostrzem, które odsłania następną scenę
      const gora = t < CIE9 ? 0 : krawedz(t, CIE9)
      // ile etykiety wyszło spod noża (px) i dwa odcięte kawałki
      const a = SKOK * CM * k(t, C8[0][0], cie - 0.1, IO)
      const b = (SKOK / 2) * CM * k(t, C8[1][0], zla - 0.1, IO)
      const przed = t < cie ? a : b * (t < zla ? 1 : 0)
      const razem = a + b
      const n = (c: number) => k(t, c - 0.09, c, IN) * (1 - k(t, c + 0.1, c + 0.36, OUT))
      const y = lerp(368, Y8, Math.max(n(cie), n(zla)))
      const pas = (y0: number, y1: number, faza: number, klucz: string) => {
        // podkład od y0 do y1; faza = położenie jednej przerwy
        const Q = SKOK * CM
        const i0 = Math.floor((y0 - faza) / Q)
        const ile = Math.ceil((y1 - y0) / Q) + 1
        return (
          <g key={klucz} clipPath={`url(#${klucz})`}>
            <clipPath id={klucz}><rect x={X8 - L8 / 2 - 20} y={y0} width={L8 + 40} height={Math.max(0, y1 - y0)} /></clipPath>
            <rect x={X8 - L8 / 2 - 14} y={y0} width={L8 + 28} height={y1 - y0} fill="#F1DDB0" />
            {Array.from({ length: ile }, (_, i) => <Etykieta key={i} x={X8 - L8 / 2} y={faza + (i0 + i) * Q + 9} w={L8} h={Q - 18} />)}
          </g>
        )
      }
      const spad = (c: number) => 900 * k(t, c + 0.08, c + 0.6, IN)
      const klej = k(t, zla + 0.06, zla + 0.3) // klej na krawędzi noża
      const nit = 1 - k(t, zbi + 0.5, zbi + 0.9, IO)
      return (
        <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'hidden', clipPath: `inset(${gora.toFixed(1)}px 0 0 0)` }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: wj, overflow: 'visible' }}>
            <Stal />
            <clipPath id="podob"><rect x={900} y={250} width={980} height={1400} /></clipPath>
            <g clipPath="url(#podob)">
              {pas(200, Y8 + przed, Y8 + razem - (t >= cie ? SKOK * CM : 0), 'pasA')}
              {t >= cie && t < cie + 0.7 && <g transform={`translate(0 ${spad(cie)}) rotate(${-7 * k(t, cie + 0.1, cie + 0.6)} ${X8} ${Y8})`}>{pas(Y8, Y8 + SKOK * CM, Y8, 'pasB')}</g>}
              {t >= zla && t < zla + 0.7 && <g transform={`translate(0 ${spad(zla)}) rotate(${8 * k(t, zla + 0.1, zla + 0.6)} ${X8} ${Y8})`}>{pas(Y8, Y8 + (SKOK / 2) * CM, Y8 + (SKOK / 2) * CM, 'pasC')}</g>}
              {klej > 0 && nit > 0 && [-250, -140, -30, 90, 210].map((dx, i) => <path key={i} d={`M${X8 + dx} ${y - 6} Q${X8 + dx + 5} ${(y + Y8) / 2} ${X8 + dx} ${Y8 + 4}`} stroke="#E7B53A" strokeWidth={(i % 2 ? 10 : 15) * nit} strokeLinecap="round" fill="none" opacity={klej} />)}
              <Ostrze x0={X8 - 400} x1={X8 + 400} y={y} h={460} czer={k(t, zla, zla + 0.1)} />
              {klej > 0 && [-262, -196, -140, -76, -30, 34, 90, 156, 210, 268].map((dx, i) => <ellipse key={i} cx={X8 + dx} cy={y - 8} rx={(18 + ((i * 7) % 5) * 4) * klej} ry={(11 + ((i * 5) % 4) * 3) * klej} fill="#E7B53A" />)}
            </g>
            <rect x={X8 - 430} y={190} width={860} height={92} rx={18} fill="#343A40" />
            {/* linia cięcia: zielona w przerwie, czerwona przez etykietę */}
            {[{ c: cie, od: s8 + 0.4, kol: ZIEL }, { c: zla, od: gdy + 0.05, kol: CZERW }].map(({ c, od, kol }, i) => {
              const m = k(t, od, od + 0.2) * (1 - k(t, c + 0.7, c + 0.86))
              return m > 0 && <path key={i} d={`M${X8 - 420} ${Y8} H${X8 + 420}`} stroke={kol} strokeWidth={8} strokeDasharray="26 18" opacity={m} />
            })}
          </svg>
        </div>
      )
    },
  })
  B.napis('cięcie w przerwie', T(8, 'ciąć') - 0.06, gdy - 0.14, { x: X8 })
  B.napis('klej na nożu', zbi - 0.04, s9 - 0.12, { x: X8 })
  B.dz('szum', s8, 0.4)
  B.dz('druk', s8 + 0.1, 0.35, { dl: cie - s8 - 0.25 })
  B.dz('ciecie', cie, 0.9)
  B.dz('druk', gdy - 0.1, 0.35, { dl: zla - gdy - 0.05 })
  B.dz('ciecie', zla, 0.8)
  B.dz('oderwij', zbi + 0.6, 0.5)

  // ═════ 9. Odcinek co najmniej 2,5 cm: wymiar na etykiecie ═════
  const naj = T(9, 'najmniej')
  const dwa = T(9, 'dwa')
  const cen = T(9, 'centymetra')
  const s10 = S(10)
  const C9: [number, number, number][] = [[s9 + 0.1, cen + 0.42, SKOK]]
  const k9: Kl[] = [
    kl(s9, K.wylot, { az: -34, el: 30, dm: 0.86, cel: [0, H.OBC[1] - 1.2, H.OBC[2] + 2] }),
    kl(naj, K.wylot, { az: -24, el: 42, dm: 0.66, cel: [0.8, H.OBC[1] - 1.0, H.OBC[2] + 1.8] }),
    kl(s10 + 0.1, K.wylot, { az: -18, el: 44, dm: 0.68, cel: [0.8, H.OBC[1] - 1.0, H.OBC[2] + 2] }),
  ]
  cieciem(B, CIE9)
  B.ujecie({
    od: CIE9,
    sc: zaOstrzem(CIE9),
    poza: (d, t) => {
      const c = lot(t, k9)
      stan(d, H, 'gotowa', t)
      // etykieta wychodzi do chwili „najmniej”, cięcie dopiero po podaniu wymiaru
      const [, c0, dl] = C9[0]
      if (t < c0) {
        const x = dl * k(t, s9 + 0.1, naj, IO)
        tasma(d, x)
        etyk(d, { posuw: x, wystaje: x, druk: 'puste' }, k(t, c0 - 0.09, c0, IN))
      } else tnijEtykiety(d, t, [[s9, c0, dl]], 'puste')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({
    od: naj,
    doo: C9[0][1] - 0.06,
    el: (t, c) => {
      const u = k(t, naj + 0.05, dwa + 0.1, OUT)
      const kry = 1 - k(t, C9[0][1] - 0.22, C9[0][1] - 0.06)
      const e = SKOK
      const XW = 3.4
      const P = (s: number, x: number) => naEkran(c, pkt(s, x))
      const lin = (p: readonly number[], q: readonly number[], w = 10) => <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={ZIEL} strokeWidth={w} strokeLinecap="round" />
      const pole = [P(e, -4.9), P(e, 4.9), P(e - 2.5 * u, 4.9), P(e - 2.5 * u, -4.9)].map((p) => p.slice(0, 2).map((x) => x.toFixed(1)).join(',')).join(' ')
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kry }}>
          <polygon points={pole} fill={ZIEL} opacity={0.2} />
          {lin(P(e, XW), P(e - 2.5 * u, XW))}
          {lin(P(e - 0.04, XW - 0.9), P(e - 0.04, XW + 0.9))}
          {lin(P(e - 2.5 * u, XW - 0.9), P(e - 2.5 * u, XW + 0.9))}
        </svg>
      )
    },
  })
  B.napis('odcinek co najmniej 2,5 cm', naj - 0.05, s10 - 0.1)
  B.dz('druk', s9 + 0.1, 0.35, { dl: naj - s9 - 0.2 })
  B.dz('nasun', dwa, 0.5)
  B.dz('klik', dwa + 0.1, 0.7)
  B.dz('ciecie', C9[0][1], 0.9)

  // ═════ 10. Błąd wraca: nóż znowu staje, czerwone zalanie, plansza serwisu ═════
  const zgl = T(10, 'zgłoś')
  const J = T(10, 'wraca')
  const k10: Kl[] = [
    kl(s10, K.obcinak, slot({ az: -16, el: 12, dm: 0.8 })),
    kl(J, K.obcinak, slot({ az: -13, el: 11, dm: 0.7 })),
    kl(T(10, 'środku') + 0.2, K.przod, { az: -8, el: 24, dm: 1.04, cel: [0, H.YG * 0.56, 2] }),
    kl(zgl + 0.1, K.przod, { az: -3, el: 22, dm: 1.0, cel: [0, H.YG * 0.56, 2] }),
  ]
  const p10 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k10)
    tasma(d)
    etyk(d, { posuw: 1.8 * SKOK, wystaje: 0.8 * SKOK, druk: 'druk' }, ZAC * k(t, J - 0.07, J, IN) + 0.03 * drga(t, J, 9, 9), true)
    stan(d, H, 'noz', t, { z: 'gotowa', x: k(t, J, J + 0.06) })
    return c
  }
  B.ujecie({ od: s10, krag: { p: H.OBC, dl: 0.34 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: J - 0.02, krag: { p: H.OBC, dl: 0.36 }, poza: (d, t) => { const c = p10(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('naprawa w serwisie', T(10, 'części') - 0.1, zgl - 0.12)
  B.dz('uderzenie', J, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED, obcinak: true })
  return q
}

export const Zd620dBladObcinaka = utworzFilm('ZD620d', film)
export const Zd620tBladObcinaka = utworzFilm('ZD620t', film)
export const Zd621dBladObcinaka = utworzFilm('ZD621d', film)
export const Zd621tBladObcinaka = utworzFilm('ZD621t', film)
