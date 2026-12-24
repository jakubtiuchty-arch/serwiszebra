import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, type DrukarkaFilm } from './film'
import { Wzor, ZIEL, ZOLTE, Zakaz, bl, ciag, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import { liniaGrzejna, zarGlowicy, zarWylotu } from './zarGlowicy'

// Przegrzana głowica (ZD220d, ZD220t, ZD230d, ZD230t): dioda miga na żółto, druk stanął w połowie etykiety.
// Motyw: żar linii grzejnej. Rośnie podczas szybkiego druku i wychodzi szczeliną wylotu, zatrzymuje druk, w ciszy powoli gaśnie,
// a potem ta sama etykieta wychodzi do końca. Dalej każda rada jest pokazana przez to, jak mocno żarzy się linia.
// Fakty (instrukcja ZD200): miga na żółto = za gorąca głowica, druk rusza sam po ostygnięciu; duże zadania, słońce, praca do 40 °C,
// wolne miejsce z każdej strony, nic miękkiego pod spodem; czerwony, czerwony, zielony = awaria głowicy albo silnika.

const TLO_K = '#FFFFFF'
const GOR = '#E8501A'

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Dodane = { slonce: THREE.Mesh; obrys: THREE.Mesh[]; strzalki: { g: THREE.Group; trzon: THREE.Mesh; grot: THREE.Mesh }[]; mata: THREE.Mesh }
const DODANE = new WeakMap<DrukarkaFilm, Dodane>()
/** podstawa drukarki na stole: pół szerokości, tył, przód (cm) */
const podstawa = (typ: 'd' | 't') => (typ === 't' ? { x: 9.9, z0: -13, z1: 12.6 } : { x: 8.7, z0: -11, z1: 10.6 })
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
  // obrys wolnego miejsca i strzałki na stole
  const farba = new THREE.MeshBasicMaterial({ color: '#13202B', toneMapped: false })
  const obrys = Array.from({ length: 4 }, () => new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 1), farba))
  const strzalki = Array.from({ length: 4 }, () => {
    const q = new THREE.Group()
    const trzon = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 1), farba)
    const s = new THREE.Shape([new THREE.Vector2(-1.5, 0), new THREE.Vector2(1.5, 0), new THREE.Vector2(0, -2.4)])
    const grot = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(0), farba)
    q.add(trzon, grot)
    d.g.add(q)
    return { g: q, trzon, grot }
  })
  // miękka mata: zaokrąglona, z delikatną falą na wierzchu
  const b = podstawa(d.typ)
  const mg = new RoundedBoxGeometry(2 * b.x + 7, 3, b.z1 - b.z0 + 6, 10, 1.1)
  const mata = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ color: '#D98A4B', roughness: 0.95 }))
  mata.castShadow = mata.receiveShadow = true
  d.g.add(slonce, mata, ...obrys)
  const n: Dodane = { slonce, obrys, strzalki, mata }
  const zeruj = () => {
    slonce.visible = mata.visible = false
    for (const o of obrys) o.visible = false
    for (const s of strzalki) s.g.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** wolne miejsce: obrys odsunięty o m cm od podstawy, s = długość strzałek 0..1 */
const miejsce = (d: DrukarkaFilm, m: number, s: number) => {
  const { obrys, strzalki } = dodane(d)
  const b = podstawa(d.typ)
  const [x, z0, z1] = [b.x + m, b.z0 - m, b.z1 + m]
  const W = 0.5
  const B: [number, number, number, number][] = [[0, z1, 2 * x + W, W], [0, z0, 2 * x + W, W], [-x, (z0 + z1) / 2, W, z1 - z0 + W], [x, (z0 + z1) / 2, W, z1 - z0 + W]]
  obrys.forEach((o, i) => {
    o.visible = m > 0.3
    o.position.set(B[i][0], 0.025, B[i][1])
    o.scale.set(B[i][2], 1, B[i][3])
  })
  const zs = (b.z0 + b.z1) / 2
  const S: [number, number, number][] = [[0, b.z1, 0], [b.x, zs, Math.PI / 2], [0, b.z0, Math.PI], [-b.x, zs, -Math.PI / 2]]
  strzalki.forEach(({ g, trzon, grot }, i) => {
    const L = Math.max(0, (m - 1.8) * s)
    g.visible = L > 2.8
    if (!g.visible) return
    g.position.set(S[i][0], 0.03, S[i][1])
    g.rotation.y = S[i][2]
    trzon.scale.set(0.8, 1, L - 2.4)
    trzon.position.set(0, 0, 0.9 + (L - 2.4) / 2)
    grot.position.set(0, 0.01, 0.9 + L - 2.4)
  })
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
        <linearGradient id="zd220-zar" x1="0" y1={gr} x2="0" y2={y0} gradientUnits="userSpaceOnUse">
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
        <path d={`${linia}L${P[n][0].toFixed(1)} ${y0}L${x0} ${y0}Z`} fill="url(#zd220-zar)" />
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

/** czerwone przekreślenie w punkcie sceny */
const Iks: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; r: number }> = ({ t, od, doo, kadr, p, r }) => {
  const [x, y] = naEkran(kadr, p)
  const [u, v] = [k(t, od, od + 0.16, IO), k(t, od + 0.12, od + 0.28, IO)]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
      {[[-1, -1, u], [1, -1, v]].map(([a, b, w], i) => w > 0 && <path key={i} d={`M${x + a * r} ${y + b * r * 0.62}L${x + a * r * (1 - 2 * w)} ${y + b * r * 0.62 * (1 - 2 * w)}`} stroke={CZERW} strokeWidth={34} strokeLinecap="round" />)}
    </svg>
  )
}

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
  const nz = nazwaNaStart(B, STOP - 0.02)
  const k1: Kl[] = [
    ...nz.kad,
    wyl(nz.N + 0.6, 18, 19, { el: 21 }),
    wyl(STOP, 6, 23, { el: 24 }),
    wyl(STOP + 0.5, 3, 20, { el: 22 }),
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
  B.napis('druk stanął w połowie', STOP + 0.1, mig - 0.3)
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
  const k3: Kl[] = [kl(s3 - 0.1, K.panel, { dm: 0.92 }), kl(STY + 0.4, K.panel, { dm: 0.8 })]
  B.ujecie({
    od: s3 - 0.04,
    krag: { p: PUNKT, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({ posuw: PST })
      etyk(d, PST + 6 * SKOK, w0)
      led(d, 'y', bl(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', nic - 0.04, STY - 0.06)
  B.N.push({ od: nic, doo: STY + 0.02, el: (t, c) => <Zakaz t={t} od={nic + 0.05} doo={STY + 0.02} kadr={c} p={H.GUZ.moc} r={112} /> })
  B.dz('dotyk', nic + 0.1, 0.6)
  const zar3 = (t: number) => lerp(0.86, 0.02, k(t, STY + 0.1, WR + 0.3, (x) => x ** 1.25))
  const k3b: Kl[] = [glo(STY - 0.1, 14.5, { az: -3, dy: -0.4 }), glo(WR + 0.5, 17, { az: 3, dy: -0.6 })]
  B.ujecie({
    od: STY,
    krag: { p: H.LED, dl: 0.4 },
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
    wyl(WR - 0.1, 10, 27, { el: 34, dy: 1.6, dz: 0 }),
    wyl(RUSZ, 4, 24, { el: 30, dy: 0.6, dz: 1 }),
    wyl(s4 + 0.3, -6, 26, { el: 26, dy: 0, dz: 1.5 }),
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
    kl(s5 - 0.1, K.przod, { az: 22, el: 15, dm: 1.2, cel: [8.4 * F, H.YG * 0.5, 1] }),
    kl(s6 + 0.3, K.przod, { az: 14, el: 14, dm: 1.16, cel: [8.4 * F, H.YG * 0.5, 1] }),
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
      if (t > B5 && t < DZ + 0.3) led(d, 'y', 1)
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

  // ═════ 7. Wolne miejsce z każdej strony; miękka mata pod spodem precz ═════
  const wol = T(7, 'wolne')
  const dok = T(7, 'dookoła')
  const npk = T(7, 'nie')
  const podD = T(7, 'pod')
  const nmi = T(7, 'nic')
  const SIAD = podD + 0.12
  const WYJ = T(7, 'miękkiego') + 0.18
  const SPAD = s8 - 0.12
  const k7: Kl[] = [
    { t: s7 - 0.1, az: -20, el: 38, d: 92 * F, cel: [0, 4, 0], fov: 28 },
    { t: dok + 0.1, az: -14, el: 46, d: 116 * F, cel: [0, 3, 0], fov: 28 },
    { t: npk + 0.25, az: -22, el: 9, d: 82 * F, cel: [0, 8.2 * F, 0], fov: 28 },
    { t: s8 + 0.3, az: -14, el: 9, d: 78 * F, cel: [0, 7.6 * F, 0], fov: 28 },
  ]
  const wM = 3
  B.ujecie({
    od: s7 - 0.06,
    krag: { p: [jazX(s7), 6, 8], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      const roz = k(t, wol - 0.12, dok + 0.25, IO) * (1 - k(t, npk - 0.42, npk + 0.02, IO))
      miejsce(d, 14 * roz, roz)
      // mata: drukarka unosi się, mata wjeżdża pod spód, drukarka się w niej zapada; potem mata wyjeżdża, drukarka staje na twardym
      const wj = k(t, npk - 0.05, SIAD - 0.1, OUT)
      const wy = k(t, WYJ, WYJ + 0.36, IN)
      const { mata } = dodane(d)
      const gora = 4.2 * k(t, npk - 0.12, npk + 0.22, OUT)
      const siad = 2.35 + 0.18 * drga(t, SIAD, 3, 6)
      let y = t < SIAD ? lerp(gora, 2.35, k(t, SIAD - 0.14, SIAD, IN)) : siad
      if (t > WYJ - 0.16) y = lerp(2.35, 3.8, k(t, WYJ - 0.16, WYJ + 0.05, OUT))
      if (t > WYJ + 0.05) y = lerp(3.8, 0, k(t, SPAD - 0.2, SPAD, IN))
      if (t > SPAD) y = 0.12 * Math.abs(drga(t, SPAD, 5, 9))
      d.g.position.y = y
      const scis = (t >= SIAD ? 1 : 0) * (1 - k(t, WYJ - 0.16, WYJ))
      const b = podstawa(H.typ)
      mata.visible = t > npk - 0.05 && wy < 1
      mata.scale.y = 1 - 0.2 * scis
      mata.position.set(lerp(70, 0, wj) + 80 * wy, (wM / 2) * mata.scale.y - y, (b.z0 + b.z1) / 2)
      d.barwiaca({})
      etyk(d, PST, 3)
      led(d, 'g')
      zarWylotu(d, 0.75 * k(t, SIAD, nmi + 0.3) * (1 - wy))
      return { kadr: c, ust: swiatlo(c, { cienR: 30 * F, cienCel: [0, 3, 0] }) }
    },
  })
  B.napis('wolne miejsce dookoła', wol - 0.05, npk - 0.2)
  B.napis('nic miękkiego pod drukarką', npk + 0.02, s8 - 0.08)
  B.N.push({ od: nmi, doo: WYJ + 0.02, el: (t, c) => <Iks t={t} od={nmi + 0.02} doo={WYJ + 0.02} kadr={c} p={[0, 1.2, podstawa(H.typ).z1 + 3]} r={150} /> })
  B.dz('szum', s7, 0.35)
  B.dz('powietrze', wol, 0.6)
  B.dz('nasun', npk + 0.25, 0.6)
  B.dz('dotyk', SIAD, 0.8)
  B.dz('uderzenie', nmi + 0.1, 0.5)
  B.dz('wysun', WYJ + 0.05, 0.6)
  B.dz('uderzenie', SPAD, 0.8)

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
  B.ujecie({ od: s8 - 0.02, krag: { p: WYLOT, dl: 0.32 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('lampka', s8 + 0.1, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', dru - 0.05, 0.4, { dl: s9 - dru })

  // ═════ 9. Dwa razy czerwono, raz zielono: awaria ═════
  const dwa = T(9, 'dwa')
  const awa = T(9, 'już') - 0.12
  const zgl = T(9, 'zgłoś')
  const FAZA = dwa
  const L: ('r' | 'g')[] = ['r', 'r', 'g']
  const k9: Kl[] = [kl(s9 - 0.1, K.dioda, { dm: 1.75 }), kl(awa, K.dioda, { dm: 1.45 }), kl(awa + 0.6, K.przod, { az: -10, el: 16, dm: 1.2, cel: [0, H.YG * 0.6, 0] }), kl(zgl + 0.4, K.przod, { az: -7, el: 15, dm: 1.14, cel: [0, H.YG * 0.59, 0] })]
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    d.barwiaca({})
    etyk(d, PST, w0)
    const [st, m] = t < FAZA ? [null, 0] as const : ciag(t, FAZA, L)
    led(d, st, m)
    zarWylotu(d, k(t, awa, awa + 0.4))
    return c
  }
  B.ujecie({ od: s9 - 0.04, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: awa, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.N.push({ od: dwa - 0.3, doo: awa + 0.06, el: (t) => <Wzor t={t} od={dwa - 0.3} doo={awa + 0.06} L={L} faza={FAZA} /> })
  B.napis('awaria głowicy albo silnika', awa + 0.12, zgl - 0.14)
  B.dz('szum', s9, 0.35)
  for (const a of [0, 0.5, 1]) B.dz('lampka', FAZA + a, 0.9)
  B.dz('uderzenie', awa + 0.2, 0.9)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Zd220dPrzegrzanaGlowica = utworzFilm('ZD220d', goraco)
export const Zd220tPrzegrzanaGlowica = utworzFilm('ZD220t', goraco)
export const Zd230dPrzegrzanaGlowica = utworzFilm('ZD230d', goraco)
export const Zd230tPrzegrzanaGlowica = utworzFilm('ZD230t', goraco)
