import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import { ROLKA_R, torEtykiet } from './etykiety'
import type { DrukarkaFilm, OpcjeEtykiet } from './film'
import { ZIEL, bl, bry, haslo, kl, led, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Zablokowany nóż obcinaka (ZD230d i ZD230t z obcinakiem, opcja fabryczna).
// Motyw: nóż opada z góry na dół. Tnie etykiety w szczelinie, a tym samym ruchem odcina całe sceny: arkusz schematu wjeżdża za ostrzem i spada po odcięciu.
// Według instrukcji Zebry: wyłączyć i włączyć (nóż sam sprawdza drogę), nic nie wkładać, bez alkoholu, ciąć w przerwie, odcinek co najmniej 25,4 mm.

const SKOK = 5.4
/** nóż zablokowany: oparty o etykietę w połowie drogi */
const ZAC = 0.34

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

const Ikona: React.FC<{ i: number }> = ({ i }) =>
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

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  /** miejsce noża na drodze etykiety (cm od krawędzi wylotu) */
  const SN = H.t ? -1.6 : -1.54
  const TOR = torEtykiet(bry(H.typ), H.typ, ROLKA_R[H.typ], true, 1)
  /** etykiety zawsze po założeniu obcinaka: od tego zależy ich droga; nóż ustawia się potem przez d.obetnij */
  const etyk = (d: DrukarkaFilm, o: OpcjeEtykiet) => { d.obetnij(true, 0); d.etykiety(o) }
  /** odcięty kawałek w drodze na blat (u = 0..1): prostuje się i kładzie płasko przed drukarką */
  const kawalek = (d: DrukarkaFilm, i: number, s1: number, pos: number, u: number, druk: 'druk' | 'puste', bok = 0) => {
    const Tk = torEtykiet(bry(H.typ), H.typ, ROLKA_R[H.typ], true, Math.round((1 - u) * 20) / 20)
    const [a, b] = [Tk.p(SN + 0.02), Tk.p(s1 - 0.02)]
    const wys = Tk.p((SN + s1) / 2)[1]
    d.odciete(i, SN, s1, { posuw: pos, druk, T: Tk, p: [0, (0.05 + i * 0.03 - wys) * u, 5.4 * Math.pow(u, 0.62) + bok * u], rx: Math.atan2(b[1] - a[1], b[0] - a[0]) * u })
  }
  const pkt = (s: number, x: number, h = 0.03): V3 => { const [z, y] = TOR.p(s); return [x, y + h, z] }
  const slot = (o: Parameters<typeof kl>[2] = {}) => ({ cel: [0, H.OBC[1] - 0.2, H.OBC[2]] as V3, ...o })

  /**
   * Druk z cięciem: kolejne odcinki [początek druku, chwila cięcia, długość]. Odcięty kawałek zsuwa się po pochylni i kładzie przed drukarką.
   * p0 = ile etykiet wysunięto wcześniej (w cm), przed pierwszym odcinkiem przód taśmy leży pod nożem.
   */
  const tnijEtykiety = (d: DrukarkaFilm, t: number, C: [number, number, number][], druk: 'druk' | 'puste' = 'druk', p0 = 0) => {
    let p = p0
    let w = 0
    let noz = 0
    const spada: { i: number; s1: number; pos: number; c: number }[] = []
    C.forEach(([a, c, dl], i) => {
      if (t >= c) spada.push({ i, s1: SN + dl, pos: SN + p + dl, c })
      const x = dl * k(t, a, c - 0.1, IO)
      p += x
      w = t >= c ? 0 : w + x
      noz = Math.max(noz, k(t, c - 0.09, c, IN) * (1 - k(t, c + 0.09, c + 0.26, OUT)))
    })
    d.barwiaca({ posuw: p })
    etyk(d, { posuw: SN + p, wystaje: SN + w, druk })
    d.obetnij(true, noz)
    for (const { i, s1, pos, c } of spada) {
      if (i > 3) continue
      const u = k(t, c + 0.05, c + 0.62, IN)
      kawalek(d, i, s1, pos, u, druk, i * 0.7)
    }
    return p
  }

  // ═════ 1. Druk i cięcie w szczelinie; przy drugiej etykiecie nóż staje. Czerwone zalanie i BŁĄD OBCINAKA ═════
  const sta = T(1, 'stanęła')
  const ZAL = T(1, 'miga') - 0.16
  const s2 = S(2)
  const nz = nazwaNaStart(B, ZAL)
  const C1 = nz.N + 0.8
  const P1: [number, number, number][] = [[C1 - 2.28, C1, SKOK]]
  const JAM = sta + 0.02
  const jamEtyk = (d: DrukarkaFilm, t: number) => {
    tnijEtykiety(d, t, P1)
    if (t > C1 + 0.3) {
      const x = SKOK * k(t, C1 + 0.34, JAM - 0.1, IO)
      d.barwiaca({ posuw: SKOK + x })
      etyk(d, { posuw: SN + SKOK + x, wystaje: SN + x, druk: 'druk' })
      d.obetnij(true, ZAC * k(t, JAM - 0.07, JAM, IN) + 0.03 * drga(t, JAM, 9, 9))
      kawalek(d, 0, SN + SKOK, SN + SKOK, k(t, C1 + 0.05, C1 + 0.62, IN), 'druk')
    }
  }
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.obcinak, slot({ az: -22, el: 14, dm: 0.68 })),
    kl(C1 + 0.5, K.obcinak, slot({ az: -18, el: 12, dm: 0.72 })),
    kl(sta, K.obcinak, slot({ az: -12, el: 9, dm: 0.6 })),
    kl(ZAL - 0.05, K.obcinak, slot({ az: -10, el: 10, dm: 0.66 })),
    kl(ZAL + 0.5, K.przod, { el: 9, dm: 1.44, cel: [0, H.YG * 0.68, 0] }),
    kl(s2 + 0.1, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, H.YG * 0.68, 0] }),
  ]
  const h1 = haslo({ tx: 'BŁĄD OBCINAKA', ref: lot(s2 - 0.1, k1, { dryf: 0 }), szer: 0.84 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    jamEtyk(d, t)
    if (t < JAM) led(d, 'g')
    else led(d, 'r', bl(t, JAM))
    nz.rys(d, c, t)
    h1(d, c, oknoSlowa(t, ZAL + 0.44, s2 + 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.44, ZAL + 0.68, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.OBC, dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.dz('druk', 0, 0.4, { dl: C1 - 0.12 })
  B.dz('ciecie', C1, 0.9)
  B.dz('druk', C1 + 0.34, 0.35, { dl: JAM - C1 - 0.4 })
  B.dz('uderzenie', JAM, 0.8)
  B.dz('uderzenie', ZAL + 0.42, 1)

  // ═════ 2. Z bliska: nóż oparty o etykietę w połowie drogi; potem schemat: etykieta, klej albo coś obcego ═════
  const zat = T(2, 'zatrzymała')
  const poz = [T(2, 'etykieta') + 0.12, T(2, 'klej') + 0.1, T(2, 'obcego') + 0.04]
  const s3 = S(3)
  const k2: Kl[] = [
    kl(s2, K.obcinak, slot({ az: -20, el: 5, dm: 0.5, cel: [-1.6, H.OBC[1] + 0.1, H.OBC[2]] })),
    kl(T(2, 'połowie'), K.obcinak, slot({ az: -13, el: 2.5, dm: 0.4, cel: [-2.4, H.OBC[1] + 0.2, H.OBC[2]] })),
    kl(zat + 0.3, K.obcinak, slot({ az: -10, el: 2.5, dm: 0.38, cel: [-2.4, H.OBC[1] + 0.2, H.OBC[2]] })),
  ]
  B.ujecie({
    od: s2,
    krag: { p: H.OBC, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      led(d, 'r', bl(t, JAM))
      d.barwiaca({})
      etyk(d, { posuw: SN + SKOK, wystaje: SN + SKOK, druk: 'druk' })
      // nóż próbuje jeszcze dwa razy i staje
      d.obetnij(true, ZAC - 0.16 * [T(2, 'stanął') - 0.1, T(2, 'połowie') - 0.02].reduce((m, a) => m + k(t, a - 0.14, a - 0.05) * (1 - k(t, a - 0.05, a, IN)), 0))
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
      const y = lerp(-20, 1310, k(t, WJ, WJ + 0.36, IN))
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
          {t < WJ + 0.4 && <Ostrze x0={-10} x1={1930} y={y} h={210} />}
        </svg>
      )
    },
  })
  B.dz('szum', s2, 0.4)
  B.dz('uderzenie', T(2, 'stanął') - 0.1, 0.5)
  B.dz('uderzenie', T(2, 'połowie') - 0.02, 0.5)
  B.dz('ciecie', WJ + 0.3, 0.7)
  poz.forEach((a, i) => B.dz('uderzenie', a, 0.7 + 0.1 * i))

  // ═════ 3. Arkusz spada; przycisk zasilania przytrzymany pięć sekund, dioda gaśnie ═════
  const prz = T(3, 'przytrzymaj')
  const poc = T(3, 'poczekaj')
  const gas = T(3, 'wyłączy')
  const s4 = S(4)
  const cel3 = [K.panel.cel[0] - 0.6, K.panel.cel[1] + 0.6, K.panel.cel[2]] as V3
  const k3: Kl[] = [
    kl(s3 - 0.1, K.panel, { az: -14, dm: 1.18, cel: cel3 }),
    kl(prz + 0.2, K.panel, { az: -9, dm: 0.96, cel: cel3 }),
    kl(gas, K.panel, { az: -4, dm: 0.84, cel: cel3 }),
    kl(s4 + 0.2, K.panel, { az: -2, dm: 0.82, cel: cel3 }),
  ]
  B.ujecie({
    od: s3 - 0.06,
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({})
      etyk(d, { posuw: SN, wystaje: SN, druk: 'druk' })
      d.obetnij(true, ZAC)
      d.wcisnij('moc', trzymaj(t, prz, gas))
      led(d, 'r', t < gas ? bl(t, JAM) : 0)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('przytrzymaj 5 sekund', prz - 0.04, poc - 0.12)
  B.napis('drukarka się wyłącza', poc - 0.02, s4 - 0.1)
  B.R.push({ i: 'moc', od: prz, doo: gas })
  B.dz('szum', s3 + 0.2, 0.5)
  B.dz('klik', prz, 0.9)
  B.dz('klik', gas, 0.7)
  B.dz('przelacznik', gas + 0.06, 0.6)

  // ═════ 4. Krótkie naciśnięcie, żółta dioda, nóż przejeżdża całą drogę ═════
  const kr = T(4, 'krótkim') + 0.12
  const noz = T(4, 'nóż')
  const spr = T(4, 'sprawdzi')
  const wol = T(4, 'wolna')
  const s5 = S(5)
  const k4: Kl[] = [
    kl(s4, K.panel, { az: -12, dm: 0.86, cel: cel3 }),
    kl(kr + 0.35, K.panel, { az: -8, dm: 0.8, cel: cel3 }),
    kl(noz + 0.2, K.obcinak, slot({ az: -12, el: 6, dm: 0.5, cel: [-1.6, H.OBC[1], H.OBC[2]] })),
    kl(s5 + 0.2, K.obcinak, slot({ az: -8, el: 4, dm: 0.44, cel: [-1.6, H.OBC[1], H.OBC[2]] })),
  ]
  const droga = (t: number) => {
    const a = spr - 0.05
    return ZAC * (1 - k(t, a, a + 0.16, IO)) + k(t, a + 0.24, a + 0.52, IO) * (1 - k(t, a + 0.66, wol + 0.12, IO))
  }
  B.ujecie({
    od: s4,
    krag: { p: H.GUZ.moc, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.barwiaca({})
      etyk(d, { posuw: SN - 0.6, wystaje: SN - 0.6, druk: 'puste' })
      d.obetnij(true, droga(t))
      d.wcisnij('moc', wcis(t, kr))
      led(d, 'y', k(t, kr + 0.12, kr + 0.2))
      return { kadr: c, ust: swiatlo(c, { klucz: [-6, 20, 60] }) }
    },
  })
  B.napis('naciśnij krótko', kr - 0.3, kr + 0.5)
  B.napis('nóż sprawdza drogę', noz - 0.02, s5 - 0.1)
  B.dz('klik', kr, 0.9)
  B.dz('lampka', kr + 0.14, 0.7)
  B.dz('nasun', spr + 0.3, 0.7)
  B.dz('klik', wol + 0.12, 0.7)

  // ═════ 5. Czego nie wkładać do szczeliny ═════
  const Z5 = [T(5, 'palców'), T(5, 'patyczka'), T(5, 'śrubokręta'), T(5, 'alkoholu')]
  const s6 = S(6)
  const k5: Kl[] = [
    kl(s5, K.obcinak, slot({ az: 14, el: 9, dm: 1.0, cel: [0, H.OBC[1] - 3.6, H.OBC[2]] })),
    kl(s6 + 0.2, K.obcinak, slot({ az: 4, el: 8, dm: 0.94, cel: [0, H.OBC[1] - 3.6, H.OBC[2]] })),
  ]
  B.ujecie({
    od: s5,
    krag: { p: H.OBC, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.barwiaca({})
      etyk(d, { posuw: SN - 0.6, wystaje: SN - 0.6, druk: 'puste' })
      d.obetnij(true, 0)
      led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nic nie wkładaj do szczeliny', T(5, 'nie') - 0.05, s6 - 0.1)
  B.N.push({
    od: Z5[0] - 0.4,
    doo: s6 + 0.36,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {['palce', 'patyczek', 'śrubokręt', 'alkohol'].map((tx, i) => {
          const a = Z5[i]
          const y = 790 + 520 * (1 - k(t, a - 0.32, a + 0.06, SPR)) + 560 * k(t, s6 - 0.12 + i * 0.03, s6 + 0.2 + i * 0.03, IN)
          const u = k(t, a + 0.12, a + 0.36, OUT)
          const l = k(t, a + 0.26, a + 0.44, OUT)
          return (
            <g key={tx} transform={`translate(${312 + i * 432} ${y})`}>
              <rect x={-196} y={-196} width={392} height={410} rx={34} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 14px 26px rgba(19,32,43,.22))' }} />
              <g transform="translate(0 -34) scale(1.02)"><Ikona i={i} /></g>
              <circle cx={0} cy={-34} r={134} fill="none" stroke={CZERW} strokeWidth={19} pathLength={1} strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} transform="rotate(-90 0 -34)" />
              {l > 0 && <line x1={-95} y1={-129} x2={-95 + 190 * l} y2={-129 + 190 * l} stroke={CZERW} strokeWidth={19} />}
              <text x={0} y={184} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={54} fill={TUSZ}>{tx}</text>
            </g>
          )
        })}
      </svg>
    ),
  })
  B.dz('szum', s5, 0.4)
  Z5.forEach((a) => { B.dz('dotyk', a, 0.6); B.dz('klik', a + 0.36, 0.6) })

  // ═════ 6. Zielone zalanie, GOTOWE i próbne cięcie ═════
  const MOC = s6 + 0.5
  const wyd = T(6, 'wydrukuj')
  const utn = T(6, 'utnij') + 0.12
  const s7 = S(7)
  const C6: [number, number, number][] = [[wyd - 0.05, utn, SKOK]]
  const k6: Kl[] = [
    kl(s6 - 0.1, K.dioda, { dm: 0.72 }),
    kl(MOC - 0.16, K.dioda, { dm: 0.95 }),
    kl(MOC + 0.26, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(wyd - 0.14, K.przod, { az: -5, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(wyd + 0.42, K.wylot, { az: -20, el: 20, dm: 0.92, cel: [0, H.OBC[1] - 1.8, H.OBC[2] + 2] }),
    kl(s7 + 0.2, K.wylot, { az: -28, el: 26, dm: 0.96, cel: [0, H.OBC[1] - 2.6, H.OBC[2] + 3] }),
  ]
  const h6 = haslo({ tx: 'GOTOWE', ref: lot(wyd - 0.5, k6, { dryf: 0 }), szer: 0.74 })
  const p6 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k6)
    led(d, 'g')
    tnijEtykiety(d, t, C6)
    h6(d, c, oknoSlowa(t, MOC - 0.08, wyd - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s6, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.ujecie({ od: wyd - 0.04, krag: { p: H.OBC, dl: 0.34 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.napis('próbna etykieta', T(6, 'jedną') - 0.1, s7 - 0.1)
  B.dz('lampka', s6 + 0.05, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', wyd, 0.45, { dl: utn - wyd - 0.1 })
  B.dz('ciecie', utn, 1)
  B.dz('dotyk', utn + 0.62, 0.5)

  // ═════ 7. Drukarka tnie, obok widać etykiety z góry: w przerwie dobrze, przez etykietę zbiera się klej ═════
  const cie = T(7, 'przerwie') + 0.14
  const gdy = T(7, 'gdy')
  const zla = T(7, 'etykietę') + 0.2
  const zbi = T(7, 'zbiera')
  const s8 = S(8)
  const C7: [number, number, number][] = [[s7 + 0.1, cie, SKOK], [gdy - 0.1, zla, SKOK / 2]]
  const k7: Kl[] = [
    kl(s7, K.wylot, { az: -30, el: 20, dm: 1.34, cel: [0, H.OBC[1] - 1.2, H.OBC[2] + 1] }),
    kl(s8 + 0.2, K.wylot, { az: -20, el: 24, dm: 1.26, cel: [0, H.OBC[1] - 1.4, H.OBC[2] + 1] }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.OBC, dl: 0.36 },
    poza: (d, t) => {
      const c = wBok(lot(t, k7), -0.24)
      led(d, 'g')
      tnijEtykiety(d, t, C7)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const CM = 64 // px na 1 cm na schemacie
  const X7 = 1390 // środek schematu
  const L7 = SZE * CM
  const Y7 = 620 // linia cięcia
  B.N.push({
    od: s7,
    doo: s8 + 0.4,
    el: (t) => {
      const zj = 1250 * k(t, s8 - 0.06, s8 + 0.32, IN)
      const wj = -760 * (1 - k(t, s7 + 0.02, s7 + 0.46, OUT))
      // ile etykiety wyszło spod noża (px) i dwa odcięte kawałki
      const a = SKOK * CM * k(t, C7[0][0], cie - 0.1, IO)
      const b = (SKOK / 2) * CM * k(t, C7[1][0], zla - 0.1, IO)
      const przed = t < cie ? a : b * (t < zla ? 1 : 0)
      const razem = a + b
      const n = (c: number) => k(t, c - 0.09, c, IN) * (1 - k(t, c + 0.1, c + 0.36, OUT))
      const y = lerp(368, Y7, Math.max(n(cie), n(zla)))
      const pas = (y0: number, y1: number, faza: number, klucz: string) => {
        // podkład od y0 do y1; faza = położenie jednej przerwy
        const Q = SKOK * CM
        const i0 = Math.floor((y0 - faza) / Q)
        const ile = Math.ceil((y1 - y0) / Q) + 1
        return (
          <g key={klucz} clipPath={`url(#${klucz})`}>
            <clipPath id={klucz}><rect x={X7 - L7 / 2 - 20} y={y0} width={L7 + 40} height={Math.max(0, y1 - y0)} /></clipPath>
            <rect x={X7 - L7 / 2 - 14} y={y0} width={L7 + 28} height={y1 - y0} fill="#F1DDB0" />
            {Array.from({ length: ile }, (_, i) => <Etykieta key={i} x={X7 - L7 / 2} y={faza + (i0 + i) * Q + 9} w={L7} h={Q - 18} />)}
          </g>
        )
      }
      const spad = (c: number) => 900 * k(t, c + 0.08, c + 0.6, IN)
      const klej = k(t, zla + 0.06, zla + 0.3) // klej na krawędzi noża
      const nit = 1 - k(t, zbi + 0.5, zbi + 0.9, IO)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: wj + zj, overflow: 'visible' }}>
          <Stal />
          <clipPath id="podob"><rect x={900} y={250} width={980} height={1400} /></clipPath>
          <g clipPath="url(#podob)">
            {pas(200, Y7 + przed, Y7 + razem - (t >= cie ? SKOK * CM : 0), 'pasA')}
            {t >= cie && t < cie + 0.7 && <g transform={`translate(0 ${spad(cie)}) rotate(${-7 * k(t, cie + 0.1, cie + 0.6)} ${X7} ${Y7})`}>{pas(Y7, Y7 + SKOK * CM, Y7, 'pasB')}</g>}
            {t >= zla && t < zla + 0.7 && <g transform={`translate(0 ${spad(zla)}) rotate(${8 * k(t, zla + 0.1, zla + 0.6)} ${X7} ${Y7})`}>{pas(Y7, Y7 + (SKOK / 2) * CM, Y7 + (SKOK / 2) * CM, 'pasC')}</g>}
            {klej > 0 && nit > 0 && [-250, -140, -30, 90, 210].map((dx, i) => <path key={i} d={`M${X7 + dx} ${y - 6} Q${X7 + dx + 5} ${(y + Y7) / 2} ${X7 + dx} ${Y7 + 4}`} stroke="#E7B53A" strokeWidth={(i % 2 ? 10 : 15) * nit} strokeLinecap="round" fill="none" opacity={klej} />)}
            <Ostrze x0={X7 - 400} x1={X7 + 400} y={y} h={460} czer={k(t, zla, zla + 0.1)} />
            {klej > 0 && [-262, -196, -140, -76, -30, 34, 90, 156, 210, 268].map((dx, i) => <ellipse key={i} cx={X7 + dx} cy={y - 8} rx={(18 + ((i * 7) % 5) * 4) * klej} ry={(11 + ((i * 5) % 4) * 3) * klej} fill="#E7B53A" />)}
          </g>
          <rect x={X7 - 430} y={190} width={860} height={92} rx={18} fill="#343A40" />
          {/* linia cięcia: zielona w przerwie, czerwona przez etykietę */}
          {[{ c: cie, od: s7 + 0.4, kol: ZIEL }, { c: zla, od: gdy + 0.05, kol: CZERW }].map(({ c, od, kol }, i) => {
            const m = k(t, od, od + 0.2) * (1 - k(t, c + 0.7, c + 0.86))
            return m > 0 && <path key={i} d={`M${X7 - 420} ${Y7} H${X7 + 420}`} stroke={kol} strokeWidth={8} strokeDasharray="26 18" opacity={m} />
          })}
        </svg>
      )
    },
  })
  B.napis('cięcie w przerwie', T(7, 'ciąć') - 0.06, gdy - 0.14, { x: X7 })
  B.napis('klej na nożu', zbi - 0.04, s8 - 0.12, { x: X7 })
  B.dz('szum', s7, 0.4)
  B.dz('druk', s7 + 0.1, 0.35, { dl: cie - s7 - 0.25 })
  B.dz('ciecie', cie, 0.9)
  B.dz('druk', gdy - 0.1, 0.35, { dl: zla - gdy - 0.05 })
  B.dz('ciecie', zla, 0.8)
  B.dz('oderwij', zbi + 0.6, 0.5)

  // ═════ 8. Odcinek co najmniej 2,5 cm: wymiar na etykiecie ═════
  const naj = T(8, 'najmniej')
  const dwa = T(8, 'dwa')
  const cen = T(8, 'centymetra')
  const s9 = S(9)
  const C8: [number, number, number][] = [[s8 + 0.1, cen + 0.42, SKOK]]
  const k8: Kl[] = [
    kl(s8, K.wylot, { az: -34, el: 30, dm: 0.86, cel: [0, H.OBC[1] - 1.2, H.OBC[2] + 2] }),
    kl(naj, K.wylot, { az: -24, el: 42, dm: 0.66, cel: [0.8, H.OBC[1] - 1.0, H.OBC[2] + 1.8] }),
    kl(s9 + 0.1, K.wylot, { az: -18, el: 44, dm: 0.68, cel: [0.8, H.OBC[1] - 1.0, H.OBC[2] + 2] }),
  ]
  const p8 = (d: DrukarkaFilm, t: number): { kadr: Kadr; ust: ReturnType<typeof swiatlo> } => {
    const c = lot(t, k8)
    led(d, 'g')
    // etykieta wychodzi do chwili „najmniej”, cięcie dopiero po podaniu wymiaru
    const [, c0, dl] = C8[0]
    if (t < c0) {
      const x = dl * k(t, s8 + 0.1, naj, IO)
      d.barwiaca({ posuw: x })
      etyk(d, { posuw: SN + x, wystaje: SN + x, druk: 'puste' })
      d.obetnij(true, k(t, c0 - 0.09, c0, IN))
    } else tnijEtykiety(d, t, [[s8, c0, dl]], 'puste')
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s8, krag: { p: H.OBC, dl: 0.36 }, poza: p8 })
  B.N.push({
    od: naj,
    doo: C8[0][1] - 0.06,
    el: (t, c) => {
      const u = k(t, naj + 0.05, dwa + 0.1, OUT)
      const kr = 1 - k(t, C8[0][1] - 0.22, C8[0][1] - 0.06)
      const e = SN + SKOK
      const XW = 3.4
      const A = naEkran(c, pkt(e, XW))
      const Bk = naEkran(c, pkt(e - 2.5 * u, XW))
      const bok = (s: number) => [naEkran(c, pkt(s, XW - 0.9)), naEkran(c, pkt(s, XW + 0.9))]
      const [a0, a1] = bok(e - 0.04)
      const [b0, b1] = bok(e - 2.5 * u)
      const lin = (p: number[], q: number[], w = 10) => <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={ZIEL} strokeWidth={w} strokeLinecap="round" />
      const pole = [pkt(e, -4.9), pkt(e, 4.9), pkt(e - 2.5 * u, 4.9), pkt(e - 2.5 * u, -4.9)].map((p) => naEkran(c, p).slice(0, 2).map((x) => x.toFixed(1)).join(',')).join(' ')
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kr }}>
          <polygon points={pole} fill={ZIEL} opacity={0.2} />
          {lin(A as unknown as number[], Bk as unknown as number[])}
          {lin(a0 as unknown as number[], a1 as unknown as number[])}
          {lin(b0 as unknown as number[], b1 as unknown as number[])}
        </svg>
      )
    },
  })
  B.napis('odcinek co najmniej 2,5 cm', naj - 0.05, s9 - 0.1)
  B.dz('druk', s8 + 0.1, 0.35, { dl: naj - s8 - 0.2 })
  B.dz('nasun', dwa, 0.5)
  B.dz('klik', dwa + 0.1, 0.7)
  B.dz('ciecie', C8[0][1], 0.9)

  // ═════ 9. Błąd wraca: czerwone zalanie, plansza serwisu ═════
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    kl(s9, K.obcinak, slot({ az: -16, el: 12, dm: 0.8 })),
    kl(T(9, 'środku') + 0.2, K.przod, { az: -8, el: 13, dm: 1.04, cel: [0, H.YG * 0.56, 2] }),
    kl(zgl + 0.1, K.przod, { az: -3, el: 12, dm: 1.0, cel: [0, H.YG * 0.56, 2] }),
  ]
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    d.barwiaca({})
    etyk(d, { posuw: SN + SKOK, wystaje: SN + SKOK, druk: 'druk' })
    const J = T(9, 'wraca')
    d.obetnij(true, ZAC * k(t, J - 0.07, J, IN) + 0.03 * drga(t, J, 9, 9))
    if (t < J) led(d, 'g')
    else led(d, 'r', bl(t, J))
    return c
  }
  B.ujecie({ od: s9, krag: { p: H.OBC, dl: 0.34 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: T(9, 'wraca') - 0.02, krag: { p: H.OBC, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('naprawa w serwisie', T(9, 'części') - 0.1, zgl - 0.12)
  B.dz('uderzenie', T(9, 'wraca'), 0.9)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED, obcinak: true })
  return q
}
/** szerokość etykiety na schemacie (cm) */
const SZE = 9.6

export const Zd230dBladObcinaka = utworzFilm('ZD230d', film)
export const Zd230tBladObcinaka = utworzFilm('ZD230t', film)
