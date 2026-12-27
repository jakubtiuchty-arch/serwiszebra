import React from 'react'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa, type Ekran } from './okna'
import { ZIEL, ZOLTE, Zakaz, bl, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import { liniaGrzejna, zarGlowicy, zarWylotu } from './zarGlowicy'

// Przegrzana głowica (GK420d, GK420t, GC420d, GC420t): dioda miga na żółto, druk stanął w połowie etykiety.
// Motyw: żar linii grzejnej. Rośnie podczas szybkiego druku i wychodzi szczeliną wylotu, zatrzymuje druk, w ciszy powoli gaśnie,
// a potem ta sama etykieta wychodzi do końca. Dalej każda rada (krótsze zadania, cień, sterownik) jest pokazana przez to, jak mocno żarzy się linia;
// na końcu linia jest ciemna, a dioda miga dalej: to już awaria.
// Fakty (instrukcje GK420/GC420): miga na żółto = za gorąca głowica, druk rusza sam po ostygnięciu; praca do ok. 40 °C; włącznik jest z tyłu.

const TLO_K = '#FFFFFF'
const GOR = '#E8501A'

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Dodane = { slonce: THREE.Mesh }
const DODANE = new WeakMap<DrukarkaFilm, Dodane>()
const dodane = (d: DrukarkaFilm): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  // plama słońca na stole: światło z okna o dwóch skrzydłach
  const kn = plotno(1024, 1024)
  const c = kn.getContext('2d')!
  const gr = c.createLinearGradient(0, 0, 1024, 1024)
  gr.addColorStop(0, 'rgba(255,214,92,.95)')
  gr.addColorStop(1, 'rgba(255,226,140,.8)')
  c.fillStyle = gr
  for (const [x, w] of [[24, 466], [534, 466]]) for (const [y, h] of [[24, 466], [534, 466]]) c.fillRect(x, y, w, h)
  const g = new THREE.BufferGeometry()
  const P: V3[] = [[-20, 0.02, 19], [24, 0.02, 24], [31, 0.02, -21], [-9, 0.02, -24]]
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.flat()), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const slonce = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tekstura(kn), transparent: true, depthWrite: false }))
  slonce.receiveShadow = true
  slonce.renderOrder = -1
  d.g.add(slonce)
  const n: Dodane = { slonce }
  const zeruj = () => {
    slonce.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}

// ───────────────────────── nakładki 2D ─────────────────────────

/** znak ostrzeżenia albo pauzy obok płytki napisu */
const Znaczek: React.FC<{ t: number; od: number; doo: number; x: number; y?: number; r: 'uwaga' | 'pauza' }> = ({ t, od, doo, x, y = 126, r }) => {
  const s = k(t, od, od + 0.22, OUT) * (1 + 0.1 * drga(t, od + 0.12, 5, 7))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x={-50} y={-46} width={100} height={92} rx={18} fill="#FFFFFF" />
        {r === 'uwaga' ? (
          <>
            <path d="M0 -25L29 22H-29Z" fill={ZOLTE} stroke={ZOLTE} strokeWidth={13} strokeLinejoin="round" />
            <path d="M0 -12V7M0 18V18.5" stroke={TUSZ} strokeWidth={8} strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle r={33} fill={ZOLTE} />
            <path d="M-9 -13V13M9 -13V13" stroke={TUSZ} strokeWidth={9} strokeLinecap="round" />
          </>
        )}
      </g>
    </svg>
  )
}

/** żar w czasie: jedno długie zadanie przekracza granicę, kilka krótszych z przerwami zostaje pod nią */
const dlugie = (x: number) => 0.12 + 1.02 * (1 - Math.exp(-2.6 * x)) / (1 - Math.exp(-2.6))
const krotkie = (x: number) => {
  const f = (x * 5) % 1
  const g = (u: number) => 0.12 + 0.52 * (1 - Math.exp(-2.2 * u))
  const m = g(0.74)
  return f < 0.74 ? g(f) : lerp(m, 0.12, ((f - 0.74) / 0.26) ** 0.8)
}
const Wykres: React.FC<{ t: number; od: number; dz: number; doo: number; a: number; b: number }> = ({ t, od, dz, doo, a, b }) => {
  const [X, Y, W, HH] = [1000, 230, 830, 640]
  const we = k(t, od, od + 0.34, SPR)
  const x0 = X + 56
  const sz = W - 112
  const y0 = Y + 430
  const wys = 300
  const m = k(t, dz, dz + 0.5, IO)
  const u = t < dz ? k(t, a, b, (v) => v) : 1
  const f = (x: number) => lerp(dlugie(x), krotkie(x), m)
  const n = 200
  const P = Array.from({ length: n + 1 }, (_, i) => (i / n) * u).map((x) => [x0 + x * sz, y0 - wys * f(x)])
  const gr = y0 - wys * 0.92
  const linia = P.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const ponad = clamp01((f(u) - 0.86) / 0.1) * (1 - m)
  const bity = 5
  const ods = 14 * m
  const sb = (sz - ods * (bity - 1)) / bity
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.16, doo)) }}>
      <defs>
        <linearGradient id="gk420-zar" x1="0" y1={gr} x2="0" y2={y0} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F0541C" stopOpacity={0.95} />
          <stop offset="0.45" stopColor="#F79A2E" stopOpacity={0.85} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity={0.55} />
        </linearGradient>
      </defs>
      <g transform={`translate(${X + W / 2} ${Y + HH / 2}) scale(${lerp(0.9, 1, we)}) translate(${-X - W / 2} ${-Y - HH / 2})`}>
        <rect x={X} y={Y} width={W} height={HH} rx={34} fill={TLO_K} />
        <text x={x0} y={Y + 72} fontSize={44} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>
          temperatura głowicy
        </text>
        <path d={`${linia}L${P[n][0].toFixed(1)} ${y0}L${x0} ${y0}Z`} fill="url(#gk420-zar)" />
        <path d={linia} fill="none" stroke={GOR} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M${x0} ${gr}H${x0 + sz}`} stroke={miesz(TUSZ, CZERW, ponad)} strokeWidth={6} strokeDasharray="22 14" />
        <circle cx={P[n][0]} cy={P[n][1]} r={15 + 7 * ponad * Math.abs(Math.sin(t * 8))} fill={GOR} opacity={1 - m} />
        <path d={`M${x0} ${y0}H${x0 + sz}`} stroke={TUSZ} strokeWidth={6} />
        {Array.from({ length: bity }, (_, i) => {
          const x = x0 + i * (sb + ods)
          const r = 16
          const [l, p] = [i === 0 ? r : r * m, i === bity - 1 ? r : r * m]
          const [ya, yb] = [y0 + 44, y0 + 144]
          return <path key={i} d={`M${x + l} ${ya}H${x + sb - p + (i < bity - 1 && m < 0.02 ? 1 : 0)}Q${x + sb} ${ya} ${x + sb} ${ya + p}V${yb - p}Q${x + sb} ${yb} ${x + sb - p} ${yb}H${x + l}Q${x} ${yb} ${x} ${yb - l}V${ya + l}Q${x} ${ya} ${x + l} ${ya}Z`} fill={TUSZ} />
        })}
        <text x={x0 + sz / 2} y={y0 + 111} textAnchor="middle" fontSize={50} fontWeight={700} fill="#FFFFFF" opacity={1 - k(t, dz - 0.05, dz + 0.12)}>
          500 etykiet
        </text>
        {Array.from({ length: bity }, (_, i) => (
          <text key={i} x={x0 + i * (sb + 14) + sb / 2} y={y0 + 111} textAnchor="middle" fontSize={50} fontWeight={700} fill="#FFFFFF" opacity={k(t, dz + 0.24, dz + 0.42)}>
            100
          </text>
        ))}
      </g>
    </svg>
  )
}

/** słońce: prosty znak z promieniami */
const Slonce: React.FC<{ t: number; od: number; doo: number; x: number; y: number }> = ({ t, od, doo, x, y }) => {
  const we = k(t, od, od + 0.4, SPR)
  const wy = k(t, doo - 0.35, doo, IN)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(${x + 520 * wy} ${y - 420 * wy}) scale(${Math.max(0.001, we)}) rotate(${(t * 9).toFixed(2)})`}>
        <circle r={92} fill={ZOLTE} />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M0 ${-122}V${-(158 + 10 * Math.sin(t * 5 + i * 2.1))}`} stroke={ZOLTE} strokeWidth={20} strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
      </g>
    </svg>
  )
}

/** termometr: słupek rośnie do granicy 40 °C */
const Termometr: React.FC<{ t: number; od: number; a: number; b: number; doo: number; x: number }> = ({ t, od, a, b, doo, x }) => {
  const we = k(t, od, od + 0.4, OUT)
  const st = lerp(20, 40, k(t, a, b, IO))
  const yT = (v: number) => lerp(790, 270, v / 50)
  const ud = Math.abs(drga(t, b, 3, 6))
  const kol = miesz('#F6A63A', GOR, k(st, 26, 40, (v) => v))
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: 1 - k(t, doo - 0.14, doo), transform: `translateX(${((1 - we) * 900).toFixed(1)}px)`, color: TUSZ }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={x - 46} y={200} width={92} height={690} rx={46} fill="#FFFFFF" />
        <circle cx={x} cy={866} r={84} fill="#FFFFFF" />
        <path d={`M${x} ${yT(40)}V270`} stroke="#F6C9BE" strokeWidth={40} />
        <circle cx={x} cy={270} r={20} fill="#F6C9BE" />
        <circle cx={x} cy={866} r={58} fill={kol} />
        <path d={`M${x} 860V${yT(st).toFixed(1)}`} stroke={kol} strokeWidth={40} />
        {[0, 10, 20, 30, 40, 50].map((v) => (
          <path key={v} d={`M${x + 66} ${yT(v)}h${v === 40 ? 70 : 36}`} stroke={v === 40 ? CZERW : TUSZ} strokeWidth={v === 40 ? 12 : 7} strokeLinecap="round" />
        ))}
      </svg>
      <div style={{ position: 'absolute', left: x + 160, top: yT(st) - 92, fontSize: 168, lineHeight: '184px', fontWeight: 800, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums', transform: `scale(${1 + 0.06 * ud})`, transformOrigin: '0 50%', whiteSpace: 'nowrap' }}>{Math.round(st)} °C</div>
    </div>
  )
}

/** pasek temperatury głowicy: q = 0..1, kreska = granica, przy której drukarka robi przerwę */
const Cieplo: React.FC<{ t: number; od: number; doo: number; x: number; y: number; q: number }> = ({ t, od, doo, x, y, q }) => {
  const [W, H] = [640, 188]
  const we = k(t, od, od + 0.34, SPR)
  const L = W - 80
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.12) * (1 - k(t, doo - 0.14, doo)) }}>
      <defs>
        <linearGradient id="gk420-pas" x1={0} y1="0" x2={L} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC76A" />
          <stop offset="0.5" stopColor="#F7902A" />
          <stop offset="1" stopColor="#E23A16" />
        </linearGradient>
      </defs>
      <g transform={`translate(${x - W / 2} ${y - H / 2 + 34 * (1 - we)})`}>
        <rect width={W} height={H} rx={28} fill={TLO_K} style={{ filter: 'drop-shadow(0 12px 26px rgba(19,32,43,.2))' }} />
        <text x={40} y={66} fontSize={42} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>
          temperatura głowicy
        </text>
        <g transform="translate(40 98)">
          <rect width={L} height={50} rx={25} fill="#E6EBEE" />
          <rect width={Math.max(50, L * q)} height={50} rx={25} fill="url(#gk420-pas)" />
          <path d={`M${L * 0.86} -10V60`} stroke={CZERW} strokeWidth={8} strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}

/** monitor ze sterownikiem stoi z prawej za drukarką */
const MON: V3 = [36, 0, -14]
const MB = monitorOkien(MON, -0.08)
const OKNO = { GK420d: 'druk-gk420d', GK420t: 'druk-gk420t', GC420d: 'druk-gc420d', GC420t: 'druk-gc420t' } as const
const POLA = ['druk-z19b', 'druk-z18', 'druk-z17', 'druk-z16', 'druk-p3']

const goraco = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, F } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const PUNKT = liniaGrzejna(H)
  const [, WY, WZ] = H.WYL
  const WYLOT: V3 = [0, WY, WZ + 0.3]
  /** druk staje w połowie etykiety i z tego samego miejsca rusza dalej */
  const PST = 2.7 + 2 * SKOK
  const wyl = (t: number, az: number, d: number, o: { el?: number; dy?: number; dz?: number; x?: number } = {}): Kl => ({ t, az, el: o.el ?? 24, d: d * F, cel: [o.x ?? 0, WY + (o.dy ?? 0), WZ + (o.dz ?? 1.5)], fov: 28 })
  const glo = (t: number, d: number, o: { az?: number; el?: number; dy?: number; x?: number } = {}): Kl => ({ t, az: o.az ?? 0, el: o.el ?? (H.t ? 4 : 8), d: d * (H.t ? 1.12 : 1), cel: [o.x ?? 0, PUNKT[1] + (o.dy ?? 0), PUNKT[2]], fov: 28 })
  // w GC420d znaczek modelu i przycisk leżą wysoko, na linii napisu: kamera wyżej, drukarka schodzi pod napis
  const ZN = !H.gk && !H.t ? 1 : 0
  const etyk = (d: DrukarkaFilm, p: number, wystaje: number) => d.etykiety({ posuw: p, wystaje, druk: 'druk' })

  // ═════ 1. Szybki druk, żar w szczelinie rośnie; na „stanęła” druk staje w połowie etykiety; dioda miga i zalewa kadr na żółto ═════
  const STOP = T(1, 'stanęła') + 0.08
  const mig = T(1, 'miga')
  const ZAL = T(1, 'żółto') - 0.22
  const V = 13
  const bieg1 = (t: number) => bieg(t, -1, STOP, V)
  const P1 = (t: number) => PST + 6 * SKOK + bieg1(t) - bieg1(STOP + 9)
  const zar1 = (t: number) => (t < STOP ? lerp(0.12, 1, k(t, 0, STOP, (x) => x ** 1.3)) : 1 - 0.1 * k(t, STOP + 0.3, STOP + 2.2)) * (0.95 + 0.05 * Math.sin(t * 9))
  const w0 = 10.4
  const nz = nazwaNaStart(B, STOP - 0.02, { N: Math.min(1.5, STOP - 1.2) })
  const k1: Kl[] = [
    ...nz.kad,
    wyl(nz.N + 0.6, 18, 19, { el: 21, dy: 2.1 * ZN }),
    wyl(STOP, 6, 23, { el: 24, dy: 2.1 * ZN }),
    wyl(STOP + 0.5, 3, 20, { el: 22, dy: 2.1 * ZN }),
    kl(mig + 0.05, K.dioda, { dm: 1.25 }),
    kl(ZAL + 0.1, K.dioda, { dm: 1.05 }),
    kl(ZAL + 0.55, K.przod, { el: 9, dm: 1.44, cel: [0, H.YG * 0.7, 0] }),
    kl(s2 + 1.7, K.przod, { az: -3, el: 9, dm: 1.36, cel: [0, H.YG * 0.69, 0] }),
    kl(s2 + 2.3, K.przod, { az: -1, el: 11, dm: 1.2, cel: [0, H.YG * 0.6, 0] }),
  ]
  const goTx = T(2, 'głowica')
  const PRZ = T(2, 'drukarka') - 0.14
  const s1w = haslo({ tx: 'GORĄCA GŁOWICA', ref: lot(s2 + 1, k1, { dryf: 0 }), szer: 0.84 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    c.cel[1] += 0.16 * drga(t, STOP, 7, 8)
    const p = P1(t)
    d.barwiaca({ posuw: p })
    etyk(d, p, w0)
    zarWylotu(d, zar1(t))
    if (t < STOP + 0.1) led(d, 'g')
    else led(d, 'y', bl(t, STOP + 0.35 - Math.floor(STOP + 0.35)))
    nz.rys(d, c, t)
    s1w(d, c, oknoSlowa(t, goTx - 0.08, PRZ - 0.04), TUSZ, { dy: -0.9 * (1 - k(t, goTx - 0.08, goTx + 0.18, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.napis('druk stanął w połowie', STOP + 0.1, mig - (!H.gk && H.t ? 0.5 : 0.3))
  B.napis('dioda miga na żółto', ZAL + 0.1, goTx - 0.24)
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('prad', nz.N + 0.2, 0.45)
  B.dz('uderzenie', STOP, 1)
  B.dz('szum', mig - 0.25, 0.4)
  B.dz('lampka', mig, 0.8)
  B.dz('uderzenie', goTx, 1)

  // ═════ 2b. Otwarta głowica: linia żarzy się najmocniej, drukarka czeka ═════
  const k2: Kl[] = [glo(PRZ - 0.1, 25, { az: -16, dy: -1.4 }), glo(s3 + 0.4, 15.5, { az: -4, dy: -0.5 })]
  const gorace = (d: DrukarkaFilm) => {
    d.otworz(1)
    d.barwiaca({ posuw: PST })
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
  }
  B.ujecie({
    od: PRZ,
    krag: { p: WYLOT, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k2)
      gorace(d)
      led(d, 'y', bl(t))
      zarGlowicy(d, 1 - 0.12 * k(t, PRZ + 0.8, s3) + 0.03 * Math.sin(t * 8))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('przerwa na ostygnięcie', T(2, 'przerwę') - 0.1, s3 - 0.04)
  B.N.push({ od: T(2, 'przerwę') - 0.1, doo: s3 + 0.09, el: (t) => <Znaczek t={t} od={T(2, 'przerwę') - 0.1} doo={s3 + 0.09} x={520} r="pauza" /> })
  B.dz('szum', PRZ + 0.1, 0.4)
  B.dz('prad', PRZ + 0.4, 0.3)

  // ═════ 3. Nic nie wyłączaj; żar powoli gaśnie; druk sam rusza z tego samego miejsca ═════
  const nic = T(3, 'nic')
  const STY = T(3, 'gdy') - 0.14
  const sama = T(3, 'sama')
  const RUSZ = sama - 0.05
  const WR = T(3, 'drukarka') - 0.06
  const WLA = H.ZL.wlacznik
  const k3: Kl[] = [kl(s3 - 0.1, K.wlacznik, { az: 154, el: 17, dm: 1.75 }), kl(nic + 0.25, K.wlacznik, { dm: 1.08 }), kl(STY + 0.4, K.wlacznik, { az: 163, dm: 0.96 })]
  B.ujecie({
    od: s3 - 0.04,
    krag: { p: PUNKT, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({ posuw: PST })
      etyk(d, PST + 6 * SKOK, w0)
      d.zasilanie(1)
      d.usb(1)
      led(d, 'y', bl(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', nic - 0.04, STY - 0.06)
  B.N.push({ od: nic + 0.1, doo: STY + 0.02, el: (t, c) => <Zakaz t={t} od={nic + 0.15} doo={STY + 0.02} kadr={c} p={WLA} r={150} /> })
  B.dz('dotyk', nic + 0.2, 0.6)
  const zar3 = (t: number) => lerp(0.86, 0.02, k(t, STY + 0.1, WR + 0.3, (x) => x ** 1.25))
  const k3b: Kl[] = [glo(STY - 0.1, 14.5, { az: -3, dy: -0.4 }), glo(WR + 0.5, 17, { az: 3, dy: -0.6 })]
  B.ujecie({
    od: STY,
    krag: { p: WLA, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3b)
      gorace(d)
      led(d, 'y', bl(t))
      zarGlowicy(d, zar3(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('głowica stygnie', T(3, 'głowica') - 0.04, WR - 0.02)
  B.dz('syk', STY + 0.3, 0.35)
  const k3c: Kl[] = [
    wyl(WR - 0.1, 10, 27, { el: 34, dy: 1.6 + ZN, dz: 0 }),
    wyl(RUSZ, 4, 24, { el: 30, dy: 0.6 + 1.3 * ZN, dz: 1 }),
    wyl(s4 + 0.3, -6, 26, { el: 26, dy: 1.4 * ZN, dz: 1.5 }),
  ]
  const P3 = (t: number) => PST + 6 * SKOK + bieg(t, RUSZ, s4 - 0.25, 7)
  B.ujecie({
    od: WR,
    krag: { p: PUNKT, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3c)
      const p = P3(t)
      d.barwiaca({ posuw: p })
      etyk(d, p, w0)
      if (t < RUSZ - 0.12) led(d, 'y', bl(t, WR))
      else led(d, 'g')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('druk sam rusza dalej', sama - 0.06, s4 - 0.08)
  B.dz('lampka', RUSZ - 0.12, 0.8)
  B.dz('druk', RUSZ, 0.4, { dl: s4 - 0.25 - RUSZ })

  // ═════ 4. Klapa w górę, żar: nie dotykaj głowicy ═════
  const dot = T(4, 'nie')
  const moz = T(4, 'może')
  const OT = s4 + 0.12
  const k4: Kl[] = [
    kl(s4 - 0.1, K.otwarta, { az: -22, dm: 0.94 }),
    kl(OT + 0.55, K.glowica, { az: -16, dm: 1.36 }),
    glo(moz, 17, { az: 14, el: H.t ? 8 : 12, dy: -0.8 }),
    glo(s5 + 0.3, 14, { az: 24, el: H.t ? 9 : 14, dy: -0.3 }),
  ]
  B.ujecie({
    od: s4 - 0.06,
    krag: { p: WYLOT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      const o = otworzKlape(d, t, OT - 0.2, OT + 0.55)
      d.barwiaca({ posuw: PST })
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      led(d, 'y', bl(t))
      zarGlowicy(d, k(o, 0.3, 0.7) * (0.82 + 0.2 * k(t, moz - 0.1, moz + 0.3) + 0.05 * Math.sin(t * 9)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie dotykaj głowicy', dot - 0.02, moz - 0.14)
  B.napis('może poparzyć', moz - 0.02, s5 - 0.1)
  B.N.push({ od: moz - 0.02, doo: s5 + 0.03, el: (t) => <Znaczek t={t} od={moz - 0.02} doo={s5 + 0.03} x={622} r="uwaga" /> })
  B.dz('klik', OT - 0.18, 0.6)
  B.dz('pokrywa', OT + 0.05, 0.8)
  B.dz('prad', OT + 0.6, 0.45)
  B.dz('syk', moz + 0.1, 0.5)

  // ═════ 5. Jedno długie zadanie przegrzewa głowicę, kilka krótszych nie ═════
  const DZ = T(5, 'podziel') - 0.02
  const [A5, B5] = [s5 + 0.3, DZ - 0.12]
  const k5: Kl[] = [
    kl(s5 - 0.1, K.przod, { az: 22, el: 15, dm: 1.32, cel: [12.6 * F, H.YG * 0.5, 1] }),
    kl(s6 + 0.3, K.przod, { az: 14, el: 14, dm: 1.28, cel: [12.6 * F, H.YG * 0.5, 1] }),
  ]
  /** żar w szczelinie idzie za wykresem */
  const zar5 = (t: number) => (t < DZ ? dlugie(k(t, A5, B5, (v) => v)) : lerp(1, 0.3 + 0.2 * Math.abs(Math.sin((t - DZ) * 4.2)), k(t, DZ, DZ + 0.5)))
  B.ujecie({
    od: s5 - 0.06,
    krag: { p: PUNKT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      const p = 4 + bieg(t, s5 - 0.4, B5, 11) + bieg(t, DZ + 0.35, s6 + 0.3, 6)
      d.barwiaca({ posuw: p })
      etyk(d, p, w0)
      if (t > B5 && t < DZ + 0.3) led(d, 'y', bl(t, B5))
      else led(d, 'g')
      zarWylotu(d, zar5(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: s5 + 0.1, doo: s6 - 0.02, el: (t) => <Wykres t={t} od={s5 + 0.1} dz={DZ} doo={s6 - 0.02} a={A5} b={B5} /> })
  B.napis('podziel duże zadania', DZ, s6 - 0.1)
  B.dz('szum', s5, 0.35)
  B.dz('druk', s5, 0.4, { dl: B5 - s5 })
  B.dz('uderzenie', B5, 0.6)
  B.dz('ciecie', DZ + 0.12, 0.6)
  B.dz('druk', DZ + 0.35, 0.3, { dl: s6 - DZ - 0.4 })

  // ═════ 6. Ze słońca w cień; w pomieszczeniu najwyżej 40 stopni ═════
  const ods = T(6, 'odsuń')
  const slo = T(6, 'słońca')
  const pom = T(6, 'pomieszczeniu')
  const czt = T(6, 'czterdzieści')
  const jazX = (t: number) => lerp(9, -19, k(t, ods + 0.24, slo + 0.4, IO)) * (H.t ? 1.08 : 1)
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 0, el: 24, d: 106 * F, cel: [2, 9, 0], fov: 28 },
    { t: slo + 0.3, az: -5, el: 21, d: 104 * F, cel: [3, 9.6, 0], fov: 28 },
    { t: s7 + 0.3, az: -8, el: 17, d: 96 * F, cel: [6, 9.8, 0], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.06,
    krag: { p: WYLOT, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      const x = jazX(t)
      d.g.position.x = x
      const { slonce } = dodane(d)
      slonce.visible = true
      slonce.position.x = 8 - x
      ;(slonce.material as THREE.MeshLambertMaterial).opacity = 1 - k(t, pom - 0.35, pom + 0.1)
      if (t > pom + 0.1) slonce.visible = false
      d.barwiaca({})
      etyk(d, PST, 3)
      const cie = k(x, 9, -12, (v) => v)
      if (cie < 0.7) led(d, 'y', bl(t))
      else led(d, 'g')
      zarWylotu(d, lerp(0.85, 0.08, cie))
      return { kadr: c, ust: swiatlo(c, { cienR: 44 * F, cienCel: [0, 4, 0] }) }
    },
  })
  B.N.push({ od: s6 + 0.05, doo: pom + 0.1, el: (t) => <Slonce t={t} od={s6 + 0.05} doo={pom - 0.02} x={1610} y={270} /> })
  B.N.push({ od: pom - 0.12, doo: s7 - 0.02, el: (t) => <Termometr t={t} od={pom - 0.04} a={pom + 0.3} b={czt + 0.12} doo={s7 - 0.02} x={1240} /> })
  B.napis('drukarka z dala od słońca', ods - 0.02, pom - 0.2)
  B.napis('w pomieszczeniu najwyżej 40 °C', T(6, 'najwyżej') - 0.06, s7 - 0.1)
  B.dz('szum', s6, 0.35)
  B.dz('nasun', ods + 0.4, 0.8)
  B.dz('szum', pom, 0.35)
  B.dz('licznik', pom + 0.4, 0.5)
  B.dz('klik', czt + 0.12, 0.9)

  // ═════ 7. Sterownik: zaczernienie i prędkość w dół, temperatura głowicy spada razem z nimi ═════
  const ste = T(7, 'sterowniku')
  const zmn = T(7, 'zmniejsz')
  const zac = T(7, 'zaczernienie')
  const pre = T(7, 'prędkość')
  const KROK = [0, 1, 2, 3].map((i) => zac + 0.04 + i * 0.17)
  const PRED = pre + 0.32
  /** zaczernienie 19 → 15, potem prędkość 4 → 3 cale na sekundę; okno ma 15 i 4, wyższe wartości są osobnymi zrzutami pola */
  const okno = (t: number): Ekran => {
    const n = KROK.filter((a) => t >= a).length
    const W = [warstwa(OKNO[H.w], DRUK)]
    if (!H.t) W.push(warstwa('druk-termiczny', DRUK))
    if (n < 4) W.push(warstwa(POLA[n], DRUK))
    if (t >= PRED) W.push(warstwa('druk-p3', DRUK))
    return { warstwy: W }
  }
  const zar7 = (t: number) => 0.92 - KROK.reduce((s, a) => s + 0.1 * k(t, a, a + 0.2, OUT), 0) - 0.18 * k(t, PRED, PRED + 0.3, OUT)
  const yM = H.t ? 0.6 : 0
  const k7: Kl[] = [
    { t: s7 - 0.1, az: -20, el: 18, d: 128, cel: [18.6, 20 + yM, 0], fov: 28 },
    { t: ste + 0.1, az: -14, el: 14, d: 118, cel: [21.5, 21 + yM, 0], fov: 28 },
    MB.kam(zac - 0.08, 960, 36, { az: -5 }),
    MB.kam(pre, 960, 34, { az: -4 }),
    MB.kam(s8 + 0.1, 960, 32.5, { az: -3 }),
  ]
  B.ujecie({
    od: s7 - 0.06,
    krag: { p: [jazX(s7), WY, WZ], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      const p = 30 + 7 * (t - s7)
      d.barwiaca({ posuw: p })
      etyk(d, p, w0)
      led(d, 'g')
      zarWylotu(d, 0.9 * zar7(t))
      d.dod.pokazMonitor(MON, -0.08, okno(t))
      return { kadr: c, ust: swiatlo(c, { cienCel: [20, 10, 0], cienR: 50 }) }
    },
  })
  const NL = { y: 44 } // nad monitorem
  B.napis('sterownik w komputerze', ste - 0.04, zmn - 0.02, NL)
  B.napis('mniejsze zaczernienie', zac - 0.12, pre - 0.1, NL)
  B.napis('mniejsza prędkość', pre - 0.02, s8 - 0.08, NL)
  const PZ = MB.srodek(DRUK, DRUK.zacz)
  const PP = MB.srodek(DRUK, DRUK.predk)
  B.N.push({ od: zac - 0.1, doo: pre + 0.04, el: (t, c) => <Obwod t={t} od={zac - 0.1} doo={pre + 0.04} kadr={c} P={MB.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: pre + 0.05, doo: s8, el: (t, c) => <Obwod t={t} od={pre + 0.05} doo={s8} kadr={c} P={MB.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: zmn, doo: s8, el: (t, c) => <Kursor t={t} od={zmn} doo={s8} kadr={c} p={lerp3(lerp3([PZ[0] + 9, PZ[1] - 8, PZ[2]], [PZ[0] + 3.9, PZ[1] - 0.1, PZ[2]], k(t, zmn + 0.05, KROK[0] - 0.05, IO)), [PP[0] + 3.9, PP[1] - 0.1, PP[2]], k(t, KROK[3] + 0.12, PRED - 0.1, IO))} klik={[...KROK, PRED]} /> })
  B.N.push({ od: zmn + 0.1, doo: s8, el: (t) => <Cieplo t={t} od={zmn + 0.1} doo={s8} x={1400} y={900} q={zar7(t)} /> })
  B.dz('szum', s7, 0.35)
  for (const a of KROK) B.dz('klik', a, 0.6)
  B.dz('klik', PRED, 0.8)

  // ═════ 8. Zielona dioda zalewa kadr, GOTOWE pół sekundy po starcie sceny; druk od tego samego miejsca ═════
  const MOC = s8 + 0.5
  const dru = T(8, 'drukuj')
  const k8: Kl[] = [
    kl(s8 - 0.1, K.dioda, { dm: 1.0 }),
    kl(s8 + 0.12, K.dioda, { dm: 1.05 }),
    kl(MOC + 0.04, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 - 0.1, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.8, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    const p = PST + 6 * SKOK + bieg(t, dru - 0.05, s9 + 0.3, 10)
    d.barwiaca({ posuw: p })
    etyk(d, p, w0)
    led(d, 'g')
    s8w(d, c, oknoSlowa(t, MOC - 0.08, s9 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s8 - 0.02, krag: { p: PP, dl: 0.32 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('lampka', s8 + 0.1, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', dru - 0.05, 0.4, { dl: s9 - dru })

  // ═════ 9. Linia grzejna jest ciemna, a dioda dalej miga na żółto: to już awaria ═════
  const chl = T(9, 'chłodna')
  const dio = T(9, 'dioda')
  const zol = T(9, 'żółto')
  const juz = T(9, 'już')
  const zgl = T(9, 'zgłoś')
  const PAN9 = dio - 0.16
  const ZAL9 = zol - 0.06
  const k9: Kl[] = [glo(s9 - 0.1, 24, { az: -14, dy: -1.2 }), glo(PAN9 + 0.4, 17, { az: -4, dy: -0.6 })]
  B.ujecie({
    od: s9 - 0.04,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      gorace(d)
      zarGlowicy(d, 0.5 * (1 - k(t, s9 + 0.1, chl + 0.2, IO)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k9b: Kl[] = [
    kl(PAN9 - 0.1, K.dioda, { dm: 1.7 }),
    kl(ZAL9 + 0.05, K.dioda, { dm: 1.2 }),
    kl(juz - 0.02, K.przod, { el: 9, dm: 1.44, cel: [0, H.YG * 0.7, 0] }),
    kl(zgl + 0.3, K.przod, { az: -5, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
  ]
  const s9w = haslo({ tx: 'AWARIA', ref: lot(zgl - 0.2, k9b, { dryf: 0 }), szer: 0.72 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9b)
    d.barwiaca({ posuw: PST })
    etyk(d, PST, w0)
    led(d, 'y', bl(t, PAN9 + 0.2 - Math.floor(PAN9 + 0.2)))
    s9w(d, c, oknoSlowa(t, juz, zgl - 0.05), TUSZ, { dy: -0.9 * (1 - k(t, juz, juz + 0.24, OUT)) })
    return c
  }
  B.ujecie({ od: PAN9, krag: { p: PUNKT, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL9, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.napis('głowica chłodna', chl - 0.04, PAN9 + 0.02)
  B.napis('dioda dalej miga na żółto', T(9, 'dalej') - 0.04, juz - 0.12)
  B.dz('szum', s9, 0.35)
  B.dz('szum', PAN9, 0.35)
  B.dz('lampka', PAN9 + 0.2, 0.8)
  B.dz('uderzenie', juz + 0.04, 1)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420dPrzegrzanaGlowica = utworzFilm('GK420d', goraco, ['druk-gk420d', 'druk-termiczny', ...POLA])
export const Gk420tPrzegrzanaGlowica = utworzFilm('GK420t', goraco, ['druk-gk420t', ...POLA])
export const Gc420dPrzegrzanaGlowica = utworzFilm('GC420d', goraco, ['druk-gc420d', 'druk-termiczny', ...POLA])
export const Gc420tPrzegrzanaGlowica = utworzFilm('GC420t', goraco, ['druk-gc420t', ...POLA])
