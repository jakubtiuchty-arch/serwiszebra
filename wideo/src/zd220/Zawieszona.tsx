import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, type DrukarkaFilm } from './film'
import { MON_POZ, Przewod, gniazdoPC, naMonitorze, stanowisko, strumien, swiatloSz, zasWLewo } from './kable'
import { Kursor, Obwod } from './kableNakladki'
import { PLIK, ZSU, jednostki, monitorOkien, otworz, warstwa, type Ekran } from './okna'
import type { Poza } from './Zasoby'
import { Grupy, ZIEL, ZOLTE, azK, bl, blyskG, haslo, kl, led, nazwaNaStart, miesz, odl, oknoSlowa, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Świeci, ale na nic nie reaguje (ZD220d, ZD220t, ZD230d, ZD230t).
// Motyw: zamrożony obraz i żółta linia czekania. Druk staje w połowie etykiety, razem z nim staje kamera, a linia obiega cały kadr;
// potem ta sama linia obiega to, na co trzeba poczekać: przycisk zasilania, kabel, przycisk ze strzałką, pasek na ekranie komputera.
// Etykieta zatrzymana w połowie rusza na dobre dopiero w scenie GOTOWE.
// Dioda: przy zablokowanej drukarce świecą się wszystkie światła naraz i nic nie miga (instrukcja ZD200); model ma jedną diodę, więc świeci stale na żółto.

const NIEB = '#1E9BFF'
const KABEL = new WeakMap<DrukarkaFilm, Przewod>()
const kabel = (d: DrukarkaFilm) => {
  let m = KABEL.get(d)
  if (!m) KABEL.set(d, (m = new Przewod(d, 'usb', '#17181A')))
  return m
}

// ───────────────────────── kadr i wycinki ─────────────────────────

const pxNaCm = (c: Kadr) => 1080 / (2 * odl(c) * Math.tan(((c.fov ?? 26) * Math.PI) / 360))
/** ten sam obraz przesunięty tak, że środek kadru wypada w punkcie (x, y) */
const wPunkt = (c: Kadr, x: number, y: number): Kadr => {
  const a = azK(c)
  const e = Math.asin((c.poz[1] - c.cel[1]) / odl(c))
  const q = 1 / pxNaCm(c)
  const [dx, dy] = [-(x - 960) * q, (y - 540) * q]
  const v: V3 = [Math.cos(a) * dx - Math.sin(e) * Math.sin(a) * dy, Math.cos(e) * dy, -Math.sin(a) * dx - Math.sin(e) * Math.cos(a) * dy]
  const g = (p: V3): V3 => [p[0] + v[0], p[1] + v[1], p[2] + v[2]]
  return { ...c, poz: g(c.poz as V3), cel: g(c.cel as V3) }
}
const krag = (x: number, y: number, r: number) => (r < 1 ? 'M0 0Z' : `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`)

// ───────────────────────── nakładki ─────────────────────────

const Plotno: React.FC<{ children: React.ReactNode; op?: number }> = ({ children, op = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
    {children}
  </svg>
)
/** linia czekania wokół całego kadru: obraz zamarł w chwili od */
const Zamarl: React.FC<{ t: number; od: number; doo: number }> = ({ t, od, doo }) => {
  const u = k(t, od, od + 0.42, IOQ)
  const zn = 1 - k(t, doo - 0.22, doo, IN)
  const q = { x: 40, y: 40, width: 1840, height: 1000, rx: 34, fill: 'none' }
  return (
    <Plotno op={zn}>
      <rect {...q} stroke="#FFFFFF" strokeWidth={24} pathLength={1} strokeDasharray={`${u} 1.2`} />
      <rect {...q} stroke={ZOLTE} strokeWidth={14} pathLength={1} strokeDasharray={`${u} 1.2`} />
    </Plotno>
  )
}
/** naciśnięcie bez odpowiedzi: biały pierścień rozchodzi się od przycisku i gaśnie */
const Bez: React.FC<{ t: number; a: number; c: Kadr; p: V3; kol?: string }> = ({ t, a, c, p, kol = '#FFFFFF' }) => {
  if (t < a || t > a + 0.6) return null
  const [x, y] = naEkran(c, p)
  const q = pxNaCm(c)
  const u = k(t, a, a + 0.58, OUT)
  return <circle cx={x} cy={y} r={q * lerp(0.7, 2.3, u)} fill="none" stroke={kol} strokeWidth={24 * (1 - 0.7 * u)} opacity={(1 - u) ** 0.7} />
}
/** licznik sekund: 1…5 przy przycisku */
const Sekundy: React.FC<{ t: number; od: number; doo: number; ile: number; kon: number; x: number; y: number }> = ({ t, od, doo, ile, kon, x, y }) => {
  const kr = (kon - od) / ile
  const n = Math.min(ile, 1 + Math.floor((t - od) / kr))
  const u = k(t, od + (n - 1) * kr, od + (n - 1) * kr + 0.16, OUT)
  const op = k(t, od, od + 0.12) * (1 - k(t, doo - 0.16, doo))
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', opacity: op, background: '#FFFFFF', color: TUSZ, borderRadius: 26, width: 250, height: 170, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 14, boxShadow: '0 12px 40px rgba(19,32,43,.18)' }}>
      <span style={{ fontSize: 138, fontWeight: 760, lineHeight: '166px', letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', display: 'inline-block', transform: `translateY(${(14 * (1 - u)).toFixed(1)}px)`, opacity: lerp(0.35, 1, u) }}>{n}</span>
      <span style={{ fontSize: 72, fontWeight: 700 }}>s</span>
    </div>
  )
}
/** linia czekania wokół punktu: rysuje się od od do doo, po doo robi się zielona i znika */
const Czekaj: React.FC<{ t: number; od: number; doo: number; kon: number; c: Kadr; p: V3; r: number }> = ({ t, od, doo, kon, c, p, r }) => {
  const [x, y] = naEkran(c, p)
  const R = r * pxNaCm(c)
  const u = clamp01((t - od) / (doo - od))
  const g = k(t, kon, kon + 0.12)
  return (
    <Plotno op={k(t, od - 0.12, od) * (1 - k(t, kon + 0.24, kon + 0.5))}>
      <g transform={`rotate(-90 ${x} ${y})`} fill="none">
        <circle cx={x} cy={y} r={R * (1 + 0.16 * k(t, kon, kon + 0.5, OUT))} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={15} />
        <circle cx={x} cy={y} r={R * (1 + 0.16 * k(t, kon, kon + 0.5, OUT))} pathLength={1} stroke={miesz(ZOLTE, ZIEL, g)} strokeWidth={15} strokeLinecap="round" strokeDasharray={`${u} 1.2`} />
      </g>
    </Plotno>
  )
}
/** karta ustawień: trzy suwaki wracają na środek w chwilach a */
const Karta: React.FC<{ t: number; od: number; doo: number; a: number[] }> = ({ t, od, doo, a }) => {
  const x = lerp(1960, 1010, k(t, od, od + 0.42, IOQ)) + 960 * k(t, doo - 0.36, doo, IN)
  const W: [string, number][] = [['ciemność', 0.86], ['prędkość', 0.2], ['szerokość', 0.74]]
  return (
    <div style={{ position: 'absolute', left: x, top: 230, width: 800, height: 620, borderRadius: 40, background: '#FFFFFF', boxShadow: '0 22px 70px rgba(19,32,43,.2)', padding: '46px 60px', boxSizing: 'border-box', color: TUSZ }}>
      <div style={{ fontSize: 58, fontWeight: 720, letterSpacing: '-0.022em' }}>twoje ustawienia</div>
      {W.map(([tx, v], i) => {
        const u = k(t, a[i], a[i] + 0.34, IOQ)
        const p = lerp(v, 0.5, u)
        const kol = miesz(ZOLTE, '#B4C0C7', u)
        return (
          <div key={tx} style={{ position: 'absolute', left: 60, top: 160 + i * 146, width: 680 }}>
            <div style={{ fontSize: 40, fontWeight: 620, color: miesz(TUSZ, '#8796A0', u) }}>{tx}</div>
            <div style={{ position: 'absolute', left: 0, top: 78, width: 680, height: 16, borderRadius: 8, background: '#E3E9EC' }} />
            <div style={{ position: 'absolute', left: 0, top: 78, width: 680 * p, height: 16, borderRadius: 8, background: kol }} />
            <div style={{ position: 'absolute', left: 680 * p - 26, top: 60, width: 52, height: 52, borderRadius: 26, background: kol, border: '7px solid #FFFFFF', boxSizing: 'border-box', boxShadow: '0 4px 14px rgba(19,32,43,.3)' }} />
          </div>
        )
      })}
    </div>
  )
}
/** prawa połowa kadru: schemat płyty głównej (model jej nie ma). Sygnał biegnie od zasilania do układu i tam staje. */
const Plyta: React.FC<{ t: number; od: number; stop: number; tx: number; zgl: number }> = ({ t, od, stop, tx, zgl }) => {
  const L = lerp(1920, 960, k(t, od, od + 0.42, IOQ)) + 960 * k(t, zgl - 0.12, zgl + 0.2, IN)
  const zly = k(t, stop, stop + 0.2, OUT)
  const kr = (g: number) => ({ stroke: TUSZ, strokeWidth: g, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })
  const sciezki = ['M250 690V610H330V520H410', 'M410 460H290V390', 'M560 460H680V380', 'M560 520H640V600H710V690', 'M485 375V320H560', 'M485 605V690']
  // najpierw ścieżka od zasilania do układu, potem od układu dalej; sygnał nie dochodzi do końca, bo układ staje
  const bieg0 = (i: number) => (i === 0 ? k(t, od + 0.4, stop, (v) => v) : 0)
  const uk = k(t, tx, tx + 0.22, OUT)
  return (
    <div style={{ position: 'absolute', left: L, top: 0, width: 960, height: 1080, background: TLO, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 12, height: 1080, background: '#FFFFFF' }} />
      <svg width={960} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={180} y={270} width={610} height={460} rx={26} fill="#FFFFFF" {...kr(12)} />
        {[[214, 304], [756, 304], [214, 640], [756, 640]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={12} fill={TLO} {...kr(7)} />)}
        {sciezki.map((p, i) => (
          <g key={p} fill="none">
            <path d={p} stroke={TUSZ} strokeOpacity={0.2} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
            {bieg0(i) > 0.01 && <path d={p} pathLength={1} stroke={miesz(ZIEL, ZOLTE, zly)} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${bieg0(i)} 2`} />}
          </g>
        ))}
        {/* drobne elementy i złącza przy krawędzi */}
        {[[262, 350, 56, 44], [652, 340, 56, 44], [556, 298, 60, 40]].map(([x, y, w, h]) => <rect key={x} x={x} y={y} width={w} height={h} rx={7} fill="#C3CBD0" {...kr(7)} />)}
        {[[206, 90], [440, 90], [666, 90]].map(([x, w]) => <rect key={x} x={x} y={686} width={w} height={74} rx={10} fill={TUSZ} />)}
        {/* układ */}
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${433 + i * 26} 368V612M396 ${438 + i * 26}H574`} fill="none" {...kr(9)} />)}
        <rect x={412} y={386} width={146} height={208} rx={14} fill={miesz(TUSZ, ZOLTE, zly)} {...kr(10)} />
        {zly > 0.01 && (
          <g transform={`translate(485 490) scale(${lerp(0.4, 1, zly)})`} opacity={zly}>
            <path d="M0 -52V12" stroke={TUSZ} strokeWidth={22} strokeLinecap="round" />
            <circle cx={0} cy={50} r={13} fill={TUSZ} />
          </g>
        )}
      </svg>
      <div style={{ position: 'absolute', left: 0, width: 960, top: 846, display: 'flex', justifyContent: 'center', opacity: uk, transform: `translateY(${(18 * (1 - uk)).toFixed(1)}px)` }}>
        <div style={{ background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1 }}>płyta główna</div>
      </div>
      <div style={{ position: 'absolute', left: 0, width: 960, top: 150, textAlign: 'center', fontSize: 34, fontWeight: 650, color: '#5B6B77' }}>schemat</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const zawieszona = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, YG } = H
  const { moc, feed } = H.GUZ
  /** panel i etykieta w jednym kadrze */
  const oba = (t: number, o: Partial<Kl> & { dm?: number } = {}) => kl(t, K.przod, { az: -12, el: H.t ? 42 : 40, dm: 0.86, cel: [0, YG * 0.62, 4], ...o })
  const etyk = (d: DrukarkaFilm, p: number) => {
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.4 + p), druk: 'druk' })
  }

  // ═════ 1. Druk staje w połowie etykiety, kamera razem z nim; przyciski nic nie dają ═════
  const nz = nazwaNaStart(B, null)
  const STOP = nz.N + 0.8
  const P1 = 6.4 // tyle wystaje etykieta zatrzymana w połowie wydruku
  const p1cm = (t: number) => bieg(Math.min(t, STOP), STOP - 1.6, STOP + 2, P1 / 1.6)
  const s2 = S(2)
  const NAC: ['feed' | 'moc', number][] = [['feed', T(1, 'na', 2) - 0.2], ['moc', T(1, 'nie') - 0.02], ['feed', T(1, 'nie') + 0.36]]
  const swi = T(1, 'świeci')
  // 2: żółte zalanie z diody, ZAWIESZONA; przytrzymany przycisk zasilania, dioda gaśnie i zabiera ze sobą żółte tło
  const ZAL = s2 - 0.16
  const HOLD = T(2, 'przycisk') - 0.1
  const ZGA = T(2, 'zgaśnie')
  const s3 = S(3)
  const k1: Kl[] = [
    ...nz.kad,
    kl(STOP - 0.1, K.wylot, { az: -24, el: 27, dm: H.t ? 1.42 : 1.34, cel: [0, H.t ? 10.6 : 8.6, H.WYL[2] - 1] }),
    kl(swi - 0.42, K.wylot, { az: -24, el: 27, dm: H.t ? 1.42 : 1.34, cel: [0, H.t ? 10.6 : 8.6, H.WYL[2] - 1] }),
    kl(swi + 0.05, K.dioda, { dm: 1.6 }),
    kl(swi + 0.3, K.dioda, { dm: 1.5 }),
    oba(NAC[0][1] - 0.02),
    oba(ZAL - 0.1, { dm: 0.8, az: -8 }),
    kl(ZAL + 0.46, K.przod, { el: 9, dm: 1.42, cel: [0, YG * 0.69, 0] }),
    kl(HOLD - 0.6, K.przod, { az: -5, el: 9, dm: 1.38, cel: [0, YG * 0.69, 0] }),
    kl(HOLD + 0.08, K.panel, { dm: 1.12 }),
    kl(ZGA, K.panel, { az: -4, el: 56, dm: 0.98 }),
    kl(s3 + 0.4, K.panel, { az: -2, el: 54, dm: 0.94 }),
  ]
  const s1 = haslo({ tx: 'ZAWIESZONA', ref: lot(HOLD - 0.8, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    if (t < STOP) led(d, 'g')
    else led(d, t < ZGA ? 'y' : null)
    etyk(d, p1cm(t))
    for (const g of ['moc', 'feed'] as const) d.wcisnij(g, Math.max(g === 'moc' ? trzymaj(t, HOLD, ZGA + 0.1) : 0, ...NAC.filter(([i]) => i === g).map(([, a]) => wcis(t, a))))
    nz.rys(d, c, t)
    s1(d, c, oknoSlowa(t, ZAL + 0.24, HOLD - 0.5), TUSZ, { dy: -0.9 * (1 - k(t, ZAL + 0.24, ZAL + 0.5, OUT)) })
    return c
  }
  const p1a: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } }
  B.ujecie({ od: 0, poza: p1a })
  B.ujecie({
    od: ZAL,
    doo: ZGA + 0.7,
    poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } },
    sc: (t) => {
      const u = k(t, ZAL, ZAL + 0.36, IO) * (1 - k(t, ZGA + 0.02, ZGA + 0.66, IO))
      if (u >= 0.999) return null
      const [x, y] = naEkran(lot(t, k1), H.LED)
      return krag(x, y, 1500 * u)
    },
  })
  B.N.push({ od: STOP, doo: swi + 0.1, poza: p1a, el: (t) => <Zamarl t={t} od={STOP} doo={swi - 0.12} /> })
  B.N.push({ od: NAC[0][1], doo: NAC[2][1] + 0.62, poza: p1a, el: (t, c) => <Plotno>{NAC.map(([g, a], i) => <Bez key={i} t={t} a={a} c={c} p={g === 'moc' ? moc : feed} />)}</Plotno> })
  B.R.push({ i: 'moc', od: HOLD, doo: ZGA, poza: p1a })
  B.N.push({
    od: HOLD,
    doo: ZGA + 0.4,
    poza: p1a,
    el: (t, c) => {
      const [x, y] = naEkran(c, moc)
      return <Sekundy t={t} od={HOLD} doo={ZGA + 0.4} ile={5} kon={ZGA} x={x} y={y + 330} />
    },
  })
  B.dz('druk', STOP - 1.55, 0.5, { dl: 1.55 })
  B.dz('uderzenie', STOP, 0.8)
  B.napis('świeci na żółto', swi + 0.04, T(1, 'nic'))
  B.dz('lampka', swi, 0.4)
  for (const [, a] of NAC) B.dz('guziki', a, 0.7)
  B.dz('uderzenie', ZAL + 0.16, 1)
  B.dz('klik', HOLD, 0.7)
  for (let i = 1; i < 5; i++) B.dz('dotyk', HOLD + (i * (ZGA - HOLD)) / 5, 0.35)
  B.dz('lampka', ZGA, 0.9)

  // ═════ 3. Dioda dalej świeci: przelot nad drukarką do tyłu, kabel zasilania wychodzi i wraca; w okienku widać diodę ═════
  const WYJ = T(3, 'kabel') - 0.08
  const POC = T(3, 'poczekaj')
  const POD = T(3, 'podłącz')
  const WP = T(3, 'powrotem') - 0.08
  const s4 = S(4)
  const Z = H.ZL.zas
  const k3: Kl[] = [
    kl(s3 - 0.1, K.dioda, { dm: 1.7 }),
    kl(T(3, 'gaśnie') + 0.1, K.dioda, { dm: 1.5 }),
    kl(T(3, 'gaśnie') + 0.62, K.przod, { az: -100, el: 44, dm: 1.02 }),
    kl(WYJ - 0.02, K.zlacza, { az: -204, el: 18, d: 34, cel: [Z[0] + 1.2, 3.1, Z[2] - 2.4] }),
    kl(POD, K.zlacza, { az: -210, el: 17, d: 30, cel: [Z[0] + 1.0, 2.8, Z[2] - 2.2] }),
    kl(s4 + 0.4, K.zlacza, { az: -207, el: 15, d: 27, cel: [Z[0] + 0.9, 2.6, Z[2] - 1.6] }),
  ]
  /** wysunięcie wtyczki: 1 = w gnieździe, 0 = 7 cm przed nim */
  const wtyk = (t: number) => 1 - 0.8 * k(t, WYJ, WYJ + 0.4, IO) + 0.8 * k(t, POD - 0.05, WP, IN)
  const p3 = (t: number) => lot(t, k3)
  B.ujecie({
    od: s3,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = p3(t)
      led(d, t < WYJ + 0.12 ? 'y' : null)
      etyk(d, P1)
      d.zasilanie(wtyk(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('odłącz zasilanie', T(3, 'wyjmij') + 0.1, POC - 0.1, { x: 700 })
  B.napis('chwila przerwy', POC, POD - 0.1, { x: 700 })
  B.napis('podłącz ponownie', POD - 0.02, s4 - 0.24, { x: 700 })
  B.N.push({ od: POC - 0.15, doo: WP + 0.6, el: (t, c) => <Czekaj t={t} od={POC} doo={POD - 0.02} kon={WP} c={c} p={[Z[0], Z[1], Z[2] - 7 * (1 - wtyk(t)) - 1.2]} r={2.5} /> })
  B.dz('szum', s3, 0.4)
  B.dz('wysun', T(3, 'gaśnie') + 0.5, 0.4)
  B.dz('wtyczka', WYJ + 0.12, 0.8)
  B.dz('lampka', WYJ + 0.14, 0.5)
  B.dz('wtyczka', WP, 1)

  // ═════ 4. Okienko z diodą rośnie do pełnego kadru; krótkie naciśnięcie i drukarka wstaje ═════
  const [ox, oy, or] = [1500, 320, 230]
  const KR = T(4, 'krótkim') + 0.12
  const s5 = S(5)
  const ROS = s4 - 0.2
  const pelne = (t: number) => k(t, ROS, ROS + 0.44, IO)
  // 5: druk rusza i znowu staje
  const zn = T(5, 'znowu')
  const P5 = P1 + 4.2
  const p5cm = (t: number) => P1 + bieg(Math.min(t, zn), s5 + 0.02, zn + 3, (P5 - P1) / (zn - s5 - 0.02))
  const RES = T(5, 'przywróć') - 0.12
  const k4: Kl[] = [
    kl(WYJ - 0.4, K.dioda, { dm: 1.75 }),
    kl(ROS, K.dioda, { dm: 1.6 }),
    kl(ROS + 0.5, K.panel, { dm: 1.06 }),
    kl(KR + 0.2, K.panel, { az: -5, el: 56, dm: 0.98 }),
    kl(s5 - 0.12, K.panel, { az: -4, el: 55, dm: 0.96 }),
    oba(s5 + 0.42, { az: -20, dm: 0.92, cel: [0, YG * 0.52, 5] }),
    oba(zn, { az: -16, dm: 0.88, cel: [0, YG * 0.52, 5] }),
    oba(zn + 0.45, { az: -16, dm: 0.88, cel: [0, YG * 0.52, 5] }),
  ]
  const c4 = (t: number) => { const u = pelne(t); return wPunkt(lot(t, k4), lerp(ox, 960, u), lerp(oy, 540, u)) }
  const promien = (t: number) => or * k(t, WYJ - 0.34, WYJ - 0.02, OUT) + 1700 * pelne(t)
  const p4: Poza = (d, t) => {
    const c = c4(t)
    if (t < WYJ + 0.12) led(d, 'y')
    else if (t < KR + 0.16) led(d, null)
    else if (t < s5 - 0.32) led(d, 'y', k(t, KR + 0.16, KR + 0.24))
    else led(d, t < zn ? 'g' : 'y')
    d.wcisnij('moc', wcis(t, KR))
    etyk(d, p5cm(t))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: WYJ - 0.34, poza: p4, sc: (t) => (pelne(t) >= 0.999 ? null : krag(lerp(ox, 960, pelne(t)), lerp(oy, 540, pelne(t)), promien(t))) })
  B.N.push({
    od: WYJ - 0.34,
    doo: ROS + 0.46,
    poza: p4,
    el: (t) => <Plotno><circle cx={lerp(ox, 960, pelne(t))} cy={lerp(oy, 540, pelne(t))} r={promien(t)} fill="none" stroke="#FFFFFF" strokeWidth={14} /></Plotno>,
  })
  B.napis('krótkie naciśnięcie', T(4, 'krótkim') - 0.05, s5 - 0.04)
  B.N.push({ od: KR, doo: KR + 0.62, poza: p4, el: (t, c) => <Plotno><Bez t={t} a={KR} c={c} p={moc} kol={ZOLTE} /></Plotno> })
  B.N.push({ od: zn, doo: RES + 0.4, poza: p4, el: (t) => <Zamarl t={t} od={zn} doo={RES + 0.32} /> })
  B.dz('szum', ROS, 0.4)
  B.dz('klik', KR, 1)
  B.dz('lampka', KR + 0.18, 0.6)
  B.dz('lampka', s5 - 0.32, 0.8)
  B.dz('druk', s5 + 0.05, 0.45, { dl: zn - s5 - 0.05 })
  B.dz('uderzenie', zn, 0.8)

  // ═════ 5b–6. Ustawienia fabryczne: przycisk ze strzałką trzymany do trzeciej grupy mignięć ═════
  const F0 = T(5, 'przytrzymaj') + 0.06
  const PUSC = T(6, 'puść')
  const [raz, dwa, trzy] = [T(6, 'mignie') + 0.06, T(6, 'dwa') - 0.02, T(6, 'trzy') - 0.06]
  const G6 = [[raz], [dwa, dwa + 0.32], [trzy, trzy + 0.3, trzy + 0.6]]
  const s7 = S(7)
  // 7: karta z ustawieniami, potem kalibracja
  const KAS = T(7, 'kasuje')
  const POT = T(7, 'potem')
  const F7 = T(7, 'skalibruj') - 0.08
  const G7 = [[T(7, 'etykiety') - 0.1], [T(7, 'etykiety') + 0.26, T(7, 'etykiety') + 0.52]]
  const PU7 = T(7, 'nowa') + 0.1
  const s8 = S(8)
  const naPrzyciski: V3 = [(H.LED[0] + feed[0]) / 2, (H.LED[1] + feed[1]) / 2, (H.LED[2] + feed[2]) / 2 - 0.9]
  const k6: Kl[] = [
    kl(RES - 0.1, K.dioda, { dm: 2.3 }),
    kl(F0 - 0.2, K.panel, { az: -7, el: 55, dm: 1.0 }),
    kl(S(6), K.panel, { az: -3, el: 56, dm: 0.86, cel: naPrzyciski }),
    kl(trzy, K.panel, { az: 3, el: 58, dm: 0.7, cel: naPrzyciski }),
    kl(PUSC + 0.3, K.panel, { az: 4, el: 58, dm: 0.68, cel: naPrzyciski }),
    oba(KAS - 0.05, { az: -14, dm: 1.06 }),
    oba(POT, { az: -18, dm: 1.02 }),
    oba(F7, { az: -8, dm: 0.88, cel: [0, YG * 0.62 + (H.t ? 1.9 : 0.8), 4] }),
    oba(s8 + 0.4, { az: -2, dm: 0.84, cel: [0, YG * 0.62 + (H.t ? 1.9 : 0.8), 4] }),
  ]
  const c6 = (t: number) => wBok(lot(t, k6), -0.23 * k(t, PUSC + 0.4, KAS, IO) * (1 - k(t, POT - 0.1, F7, IO)))
  const p7cm = (t: number) => SKOK * k(t, PU7 + 0.06, PU7 + 0.42, IOQ)
  const p6: Poza = (d, t) => {
    const c = c6(t)
    const b6 = t > S(6) + 0.2 && t < PUSC + 0.1
    const b7 = t > F7 && t < PU7
    led(d, 'g', b6 ? blyskG(t, G6) : b7 ? blyskG(t, G7) : t < S(6) + 0.2 || t > PUSC + 0.35 ? 1 : 0)
    d.wcisnij('feed', Math.max(trzymaj(t, F0, PUSC), trzymaj(t, F7, PU7)))
    const p = p7cm(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'puste' })
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: RES, krag: { p: H.LED, dl: 0.38 }, poza: p6 })
  B.napis('ustawienia fabryczne', T(5, 'ustawienia') - 0.05, S(6) - 0.1)
  B.R.push({ i: 'feed', od: F0, doo: PUSC, poza: p6 })
  B.N.push({ od: S(6) + 0.1, doo: s7 - 0.12, poza: p6, el: (t) => <Grupy t={t} od={S(6) + 0.1} doo={s7 - 0.12} G={G6} cel={2} kon={PUSC} /> })
  B.napis('puść po trzech mignięciach', T(6, 'dopiero') - 0.05, s7 - 0.12)
  B.N.push({ od: s7 + 0.02, doo: POT + 0.12, poza: p6, el: (t) => <Karta t={t} od={s7 + 0.02} doo={POT + 0.12} a={[KAS + 0.22, KAS + 0.46, KAS + 0.7]} /> })
  B.R.push({ i: 'feed', od: F7, doo: PU7, poza: p6 })
  B.N.push({ od: F7, doo: s8 + 0.1, poza: p6, el: (t) => <Grupy t={t} od={F7} doo={s8 + 0.02} G={G7} cel={1} kon={PU7} /> })
  B.napis('kalibracja etykiet', F7 - 0.05, s8)
  B.dz('szum', RES, 0.4)
  B.dz('klik', F0, 0.8)
  for (const a of G6.flat()) B.dz('lampka', a, 0.7)
  B.dz('klik', PUSC, 0.9)
  B.dz('wysun', s7 + 0.1, 0.6)
  for (const o of [0.22, 0.46, 0.7]) B.dz('klik', KAS + o + 0.26, 0.5)
  B.dz('klik', F7, 0.8)
  for (const a of G7.flat()) B.dz('lampka', a, 0.7)
  B.dz('klik', PU7, 0.8)
  B.dz('wysun', PU7 + 0.1, 0.6)

  // ═════ 8. Komputer wysyła oprogramowanie kablem USB; linia czekania obiega pasek na ekranie ═════
  const WGR = T(8, 'wgraj')
  const PRG = T(8, 'programem') - 0.1
  const s9 = S(9)
  const PEL = s9 - 0.42
  const [, , z0] = H.ZL.usb
  const SR: V3[] = [[6.9, 1.0, z0 - 6.4], [10.4, 0.35, z0 - 8.2], [14.4, 0.3, z0 - 5.2], [15.4, 0.3, -8], [14.9, 0.8, -2.8]]
  const M8 = monitorOkien(MON_POZ)
  const NAR = M8.srodek(ZSU, ZSU.narz)
  const WYSL = M8.srodek(PLIK, PLIK.wyslij)
  const OTW = s8 + 0.42 // Open Printer Tools
  // pasek postępu pod oknem, na tapecie
  const [PAS_X, PAS_V] = [[450, 1390], 1016]
  /** Zebra Setup Utilities, a na nim okno Tools z plikiem oprogramowania */
  const okna = (t: number): Ekran => ({ warstwy: [warstwa(`zsu-wybrana-${H.z230 ? 'zd230' : 'zd220'}`, ZSU), ...(t > OTW + 0.04 ? [warstwa('tools-plik', PLIK, otworz(t, OTW + 0.04, jednostki(ZSU, ZSU.narz)))] : [])] })
  const k8: Kl[] = [
    M8.kam(s8 - 0.1, 930, 71, { az: 5 }),
    M8.kam(OTW, 930, 68, { az: 4 }),
    M8.kam(WGR + 0.02, 930, 66.5, { az: 3 }),
    { t: WGR + 0.75, az: 10, el: 13, d: 118, cel: [32, 21.4, -3], fov: 26 },
    { t: PRG - 0.2, az: 13, el: 12, d: 116, cel: [32.6, 21.3, -3], fov: 26 },
    M8.kam(PRG + 0.5, 920, 74, { az: 3 }),
    M8.kam(s9 + 0.4, 920, 72, { az: -2 }),
  ]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    led(d, 'g', t < WGR ? 1 : t < PEL ? Math.max(0, bl(t, WGR)) : 1)
    d.barwiaca({})
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
    d.zasilanie(1, zasWLewo(H))
    stanowisko(d, okna(t))
    const kb = kabel(d)
    const L = kb.ustaw({ druk: 0, kon: gniazdoPC(0), sr: SR })
    kb.sygnal(strumien(t, L, { od: WGR, doo: PEL, dt: 0.36, v: 95, kol: NIEB, ogon: 9 }), 1.5)
    return { kadr: c, ust: swiatloSz(c) }
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.4 }, poza: p8 })
  /** postęp: rusza szybko, zwalnia, domyka się w chwili PEL */
  const postep = (t: number) => 0.62 * k(t, WGR, PRG + 0.2, (x) => x) + 0.38 * k(t, PRG + 0.2, PEL, IO)
  B.N.push({
    od: WGR - 0.1,
    doo: s9 + 0.14,
    poza: p8,
    el: (t, c) => {
      const pas = (a: number, b: number, h: number) => {
        const [u0, u1, v] = [lerp(PAS_X[0], PAS_X[1], a), lerp(PAS_X[0], PAS_X[1], b), PAS_V]
        const P = [...Array.from({ length: 13 }, (_, i) => { const f = -Math.PI / 2 + (i / 12) * Math.PI; return [u1 + h * Math.cos(f), v + h * Math.sin(f)] }), ...Array.from({ length: 13 }, (_, i) => { const f = Math.PI / 2 + (i / 12) * Math.PI; return [u0 + h * Math.cos(f), v + h * Math.sin(f)] })]
        return `M${P.map(([u, w]) => naEkran(c, naMonitorze(u, w)).map((q) => q.toFixed(1)).join(' ')).join('L')}Z`
      }
      const p = postep(t)
      // pełny pasek zbiega się do prawego końca: z tego punktu otwiera się następny kadr
      const z = k(t, PEL + 0.2, s9 + 0.02, IOQ)
      const h = 26 * (1 - k(t, s9 + 0.02, s9 + 0.13, IN))
      return (
        <Plotno op={k(t, WGR - 0.1, WGR + 0.05)}>
          {z < 0.01 && <path d={pas(0, 1, 26)} fill="#DDE4E8" />}
          <path d={pas(z, Math.max(0.004, p), h)} fill={miesz(ZOLTE, ZIEL, k(t, PEL, PEL + 0.14))} />
        </Plotno>
      )
    },
  })
  B.napis('Zebra Setup Utilities', s8 + 0.12, WGR - 0.08, { y: 44 })
  B.napis('wgraj oprogramowanie', WGR, PRG - 0.3, { y: 44 })
  B.napis('zakładka Sterowniki na naszej stronie', T(8, 'programem') - 0.05, s9 - 0.06, { y: 44 })
  B.N.push({ od: s8 + 0.1, doo: OTW + 0.12, poza: p8, el: (t, c) => <Obwod t={t} od={s8 + 0.1} doo={OTW + 0.12} kadr={c} P={M8.rogi(ZSU, ZSU.narz)} kol={ZOLTE} ods={6} /> })
  B.N.push({ od: s8 + 0.06, doo: WGR + 0.3, poza: p8, el: (t, c) => <Kursor t={t} od={s8 + 0.06} doo={WGR + 0.3} kadr={c} p={lerp3(lerp3([NAR[0] + 9, NAR[1] - 7, NAR[2]], [NAR[0] + 2.4, NAR[1] - 0.1, NAR[2]], k(t, s8 + 0.08, OTW - 0.08, IO)), [WYSL[0] + 1, WYSL[1] - 0.1, WYSL[2]], k(t, OTW + 0.12, WGR - 0.14, IO))} klik={[OTW, WGR - 0.05]} /> })
  B.dz('klik', OTW, 0.7)
  B.dz('szum', s8, 0.4)
  B.dz('klik', WGR - 0.05, 0.7)
  B.dz('prad', WGR, 0.35, { dl: 2 })
  B.dz('wysun', PRG, 0.4)
  B.dz('klik', PEL, 0.9)

  // ═════ 9. Zielona dioda: zalanie i GOTOWE pół sekundy po starcie sceny; etykieta wreszcie jedzie do końca ═════
  const MOC = s9 + 0.5
  const s10 = S(10)
  const DAL = T(10, 'zawiesza') - 0.02 // druk staje jeszcze raz
  const zgl = T(10, 'zgłoś')
  const PL = T(10, 'uszkodzona') - 0.06
  const k9: Kl[] = [
    kl(s9 - 0.1, K.dioda, { dm: 0.8 }),
    kl(MOC - 0.16, K.dioda, { dm: 1.0 }),
    kl(MOC + 0.26, K.przod, { el: 8, dm: 1.45, cel: [0, YG * 0.7, 0] }),
    kl(s10 - 0.12, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, YG * 0.7, 0] }),
    oba(DAL - 0.08, { az: -14, dm: 0.98 }),
    oba(DAL + 0.32, { az: -14, dm: 0.98 }),
    oba(PL + 0.55, { az: -20, dm: 1.0, cel: [0, YG * 0.56, 3] }),
    oba(zgl + 0.4, { az: -24, dm: 0.94, cel: [0, YG * 0.56, 3] }),
  ]
  const c9 = (t: number) => wBok(lot(t, k9), -0.24 * k(t, PL - 0.05, PL + 0.5, IO))
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  // zaczyna od etykiety zatrzymanej w połowie, na końcu znowu staje w połowie
  const p9cm = (t: number) => P1 + bieg(t, MOC + 0.1, T(9, 'gotowe') - 0.1, 7) + bieg(Math.min(t, DAL), s10 - 0.1, DAL + 3, 7)
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = c9(t)
    led(d, t < DAL ? 'g' : 'y')
    etyk(d, p9cm(t))
    s9w(d, c, oknoSlowa(t, MOC - 0.08, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: naMonitorze(PAS_X[1], PAS_V), dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('lampka', s9 + 0.05, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: T(9, 'gotowe') - MOC - 0.2 })
  B.dz('druk', s10 - 0.1, 0.4, { dl: DAL - s10 + 0.1 })

  // ═════ 10. Znowu stoi: żółte zalanie, z prawej schemat płyty głównej, w którym sygnał też staje ═════
  const p10: Poza = (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } }
  B.ujecie({ od: DAL + 0.04, krag: { p: H.LED, dl: 0.36 }, poza: p10 })
  B.N.push({ od: PL, doo: zgl + 0.36, poza: p10, el: (t) => <Plyta t={t} od={PL} stop={T(10, 'płyta') - 0.02} tx={T(10, 'płyta') - 0.05} zgl={zgl} /> })
  B.dz('uderzenie', DAL, 0.9)
  B.dz('wysun', PL + 0.1, 0.6)
  B.dz('klik', T(10, 'płyta'), 0.8)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED, reszta: (d) => d.barwiaca({}) })
  return q
}
export const Zd220dZawieszona = utworzFilm('ZD220d', zawieszona, ['zsu-wybrana-zd220', 'tools-plik'])
export const Zd220tZawieszona = utworzFilm('ZD220t', zawieszona, ['zsu-wybrana-zd220', 'tools-plik'])
export const Zd230dZawieszona = utworzFilm('ZD230d', zawieszona, ['zsu-wybrana-zd230', 'tools-plik'])
export const Zd230tZawieszona = utworzFilm('ZD230t', zawieszona, ['zsu-wybrana-zd230', 'tools-plik'])
