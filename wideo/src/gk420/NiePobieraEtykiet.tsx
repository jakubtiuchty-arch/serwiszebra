import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { SKOK, type DrukarkaFilm } from './film'
import { WN } from './wnetrze'
import { OPIS } from './skorupa-gk'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, haslo, kl, led, nazwaNaStart, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, uniesTasme, utworzFilm, wcis, wlozRolke, wyjmijRolke, zalane, zamknijKlape, type Budowa, type Koniec, type Sprzet } from './Zestaw'

// Drukarka nie pobiera etykiet, chociaż silnik pracuje (GK420d, GK420t, GC420d, GC420t).
// Motyw: gumowy wałek. Najpierw kręci się w miejscu i niczego nie przesuwa; w filmie ten sam wałek przetacza się przez cały kadr i odsłania następne
// miejsce. Brudny ślizga się, po wyczyszczeniu łapie za pierwszym razem i zostawia za sobą zieleń.
// Wałek według instrukcji Zebry: zaczepy odgiąć na zewnątrz i obrócić do góry, wyjąć, czyścić od środka na zewnątrz, założyć kołem zębatym w lewo,
// zaczepy obrócić z powrotem aż klikną, odczekać minutę. GC420 (instrukcje GC420d i GC420t): zaczepów nie odgina się na boki,
// tylko pociąga do przodu i obraca do góry.

const NIC = 'M0 0Z'
const Svg: React.FC<React.PropsWithChildren<{ o?: number }>> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>

// ───────────────────────── wałek 2D na całą szerokość kadru ─────────────────────────

const RW2 = 150
const ZEBRA_N = 18 // żłobki na obwodzie
const los = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const PLAMY = Array.from({ length: 34 }, (_, i) => ({ x: 40 + los(i) * 1840, a: los(i + 50) * Math.PI * 2, w: 26 + los(i + 90) * 92, h: 0.1 + los(i + 130) * 0.16 }))
/** y = środek wałka, fi = obrót (rad), brud = 0..1 */
const Walek2D: React.FC<{ y: number; fi: number; brud?: number }> = ({ y, fi, brud = 0 }) => {
  if (y < -RW2 - 12 || y > 1080 + RW2 + 12) return null
  const przod = (a: number) => { const q = ((a + fi) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return Math.abs(q) < Math.PI / 2 - 0.03 ? q : null }
  return (
    <Svg>
      <defs><linearGradient id="wal2d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#05080B" /><stop offset="0.3" stopColor="#25313B" /><stop offset="0.52" stopColor="#1C262F" /><stop offset="1" stopColor="#040608" /></linearGradient></defs>
      <rect x={-10} y={y - RW2 - 9} width={1940} height={2 * RW2 + 18} fill="#FFFFFF" />
      <rect x={-10} y={y - RW2} width={1940} height={2 * RW2} fill="url(#wal2d)" />
      {Array.from({ length: ZEBRA_N }, (_, i) => {
        const q = przod((i / ZEBRA_N) * 2 * Math.PI)
        return q === null ? null : <rect key={i} x={-10} y={y - RW2 * Math.sin(q) - 3.6 * Math.cos(q)} width={1940} height={7.2 * Math.cos(q)} fill="#465662" />
      })}
      {brud > 0.01 && PLAMY.map((p, i) => {
        const q = przod(p.a)
        return q === null ? null : <ellipse key={i} cx={p.x} cy={y - RW2 * Math.sin(q)} rx={p.w * brud} ry={RW2 * p.h * Math.cos(q) * brud} fill="#CDBF98" />
      })}
    </Svg>
  )
}

// ───────────────────────── wałek z zaczepami w drukarce ─────────────────────────

type Zes = { g: THREE.Group; L: THREE.Group; P: THREE.Group; baza: THREE.Vector3; lewy: THREE.Mesh | null; a: number }
const ZES = new WeakMap<DrukarkaFilm, Zes>()
/** nachylenie leżącego zaczepu nad poziom (rad) */
const LEZY = 0.14
/** łożysko z ramieniem: leży do tyłu, obrócone do góry stoi pionowo; zn = strona (−1 lewa) */
const zaczep = (zn: -1 | 1) => {
  const g = new THREE.Group()
  const m = new THREE.MeshPhysicalMaterial({ color: '#8B939A', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 })
  const wyt = (s: THREE.Shape, gr: number, x: number) => {
    const q = new THREE.ExtrudeGeometry(s, { depth: gr - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 32 })
    q.rotateY(Math.PI / 2)
    q.translate(x + 0.03, 0, 0)
    const w = new THREE.Mesh(q, m)
    w.castShadow = w.receiveShadow = true
    g.add(w)
  }
  const kolo = new THREE.Shape().absarc(0, 0, 0.6, 0, Math.PI * 2, false)
  kolo.holes.push(new THREE.Path().absarc(0, 0, 0.28, 0, Math.PI * 2, true))
  wyt(kolo, 0.3, -0.15)
  const ram = new THREE.Shape([[0.1, 0.28], [0.1, 0.58], [2.15, 0.58], [2.15, 0.26], [0.5, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)))
  wyt(ram, 0.3, -0.15)
  // uchwyt na końcu ramienia, wystaje na zewnątrz
  const uch = new THREE.Shape([[1.82, 0.26], [1.82, 0.92], [2.15, 0.92], [2.15, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)))
  wyt(uch, 0.72, zn < 0 ? -0.57 : -0.15)
  return g
}
const zespol = (d: DrukarkaFilm, H: Sprzet): Zes => {
  const jest = ZES.get(d)
  if (jest) return jest
  const w = d.w.wal
  const g = new THREE.Group()
  const baza = w.position.clone()
  w.parent!.add(g)
  g.add(w)
  w.position.set(0, 0, 0)
  const [x0, x1] = WN[H.odm].walX
  const [L, P] = [zaczep(-1), zaczep(1)]
  L.position.x = x0 / 10 - 0.25
  P.position.x = x1 / 10 + 0.25
  g.add(L, P)
  // drugi pas brudu, od lewej krawędzi do patyczka
  const br = w.children.find((q) => (q as THREE.Mesh).isMesh && q.renderOrder === 1) as THREE.Mesh | undefined
  let lewy: THREE.Mesh | null = null
  if (br) {
    const mt = (br.material as THREE.MeshStandardMaterial).clone()
    mt.map = mt.map!.clone()
    lewy = new THREE.Mesh(br.geometry, mt)
    lewy.renderOrder = 1
    lewy.position.x = x0 / 10
    w.add(lewy)
  }
  const z: Zes = { g, L, P, baza, lewy, a: x0 / 10 }
  ZES.set(d, z)
  const zero = () => {
    g.position.copy(baza)
    g.rotation.set(0, 0, 0)
    L.rotation.set(LEZY, 0, 0)
    P.rotation.set(LEZY, 0, 0)
    if (lewy) lewy.visible = false
  }
  d.poZeruj.push(zero)
  zero()
  return z
}
/** odg = odgięcie na zewnątrz 0..1, gora = obrót do góry 0..1 */
const zaczepy = (z: Zes, odg: number, gora: number) => {
  for (const [q, zn] of [[z.L, -1], [z.P, 1]] as [THREE.Group, number][]) q.rotation.set(LEZY + (Math.PI / 2 - LEZY) * gora, -zn * 0.17 * odg, 0)
}
/** brud od lewej krawędzi do xl i od xr do prawej krawędzi (cm) */
const brudMiedzy = (d: DrukarkaFilm, z: Zes, xl: number, xr: number) => {
  d.brudnyWalek(xr)
  if (!z.lewy) return
  const w = xl - z.a
  z.lewy.visible = w > 0.02
  if (!z.lewy.visible) return
  z.lewy.scale.x = w
  const t = (z.lewy.material as THREE.MeshStandardMaterial).map!
  t.repeat.set(1, w / (-2 * z.a))
  t.offset.set(0, 0)
}

/** otwarta klapa: etykiety przechodzą nad przednią krawędzią podstawy, a nie przez nią */
type Tor = DrukarkaFilm['tor']
const nadRantem = (H: Sprzet, moc = 1) => {
  const rant = H.odm === 'gkt' ? OPIS.t.sz[0] / 10 + 0.1 : 0
  return (s: number, T: Tor): [number, number] => {
    const [z, y] = T.p(s)
    const L = Math.max(0, rant - T.p(-0.15)[1])
    return [z, y + moc * L * k(s, T.druk + 0.25, -0.35, IO)]
  }
}

/**
 * Oba kable z tyłu biegną skośnie za drukarkę i daleko poza kadr: do ogona z modelu dochodzi prosty odcinek (ten sam materiał i grubość),
 * więc w żadnym ujęciu nie widać końca, także wtedy, gdy kamera leci od włącznika do przodu.
 */
const OGON = new WeakMap<DrukarkaFilm, THREE.Mesh[]>()
const kable = (d: DrukarkaFilm, H: Sprzet) => {
  let M = OGON.get(d)
  if (!M) {
    const mt = new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.5, clearcoat: 0.1, clearcoatRoughness: 0.3 })
    M = [0.2, 0.24].map((r) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16, 1, true).translate(0, 0.5, 0), mt)
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      d.g.add(m)
      return m
    })
    const N = M
    d.poZeruj.push(() => N.forEach((m) => (m.visible = false)))
    OGON.set(d, M)
  }
  const [KX, KZ] = H.gk ? [-0.5, -0.866] : [-0.31, -0.951] // kierunek po blacie: za otwartą pokrywą, patrząc od przodu
  ;(['zas', 'usb'] as const).forEach((n, i) => {
    const [x, , z] = H.ZL[n]
    const p = (l: number): V3 => [x - 2.4 + i * 1.6 + KX * l, 0.26, z - 12.5 + KZ * l]
    const tail: V3[] = [[x - 0.4, 0.5, z - 7], p(0), p(12), p(24), p(40)]
    if (i) d.usb(1, tail)
    else d.zasilanie(1, tail)
    const m = M![i]
    m.visible = true
    m.position.set(...p(39.8))
    m.scale.set(1, 260, 1)
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(KX, 0, KZ).normalize())
  })
}

// ───────────────────────── nakładki ─────────────────────────

/** strzałka po łuku wokół osi wałka (x = miejsce na osi, r = promień cm, a0..a1 = kąt w stopniach: 0 = do tyłu, 90 = w górę, 180 = do przodu) */
const Luk: React.FC<{ kadr: Kadr; o: V3; r: number; a0: number; a1: number; op: number; gr?: number; kol?: string }> = ({ kadr, o, r, a0, a1, op, gr = 13, kol = TUSZ }) => {
  if (op < 0.02 || Math.abs(a1 - a0) < 4) return null
  const p = (a: number, q = r) => { const x = (a * Math.PI) / 180; return naEkran(kadr, [o[0], o[1] + q * Math.sin(x), o[2] - q * Math.cos(x)]) }
  const L = Array.from({ length: 40 }, (_, i) => p(lerp(a0, a1, i / 39)))
  const zn = Math.sign(a1 - a0)
  const g = Math.min(20, Math.abs(a1 - a0) * 0.4)
  const s = `M${L.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}M${p(a1 - zn * g, r * 1.2).map((v) => v.toFixed(1)).join(' ')}L${p(a1).map((v) => v.toFixed(1)).join(' ')}L${p(a1 - zn * g, r * 0.8).map((v) => v.toFixed(1)).join(' ')}`
  return <Svg o={op}><path d={s} fill="none" stroke="#FFFFFF" strokeWidth={gr + 11} strokeLinecap="round" strokeLinejoin="round" /><path d={s} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" /></Svg>
}
/** prosta strzałka między dwoma punktami 3D, rośnie od a */
const Prosta: React.FC<{ kadr: Kadr; a: V3; b: V3; u: number; op: number; gr?: number; kol?: string }> = ({ kadr, a, b, u, op, gr = 13, kol = TUSZ }) => {
  if (op < 0.02 || u < 0.05) return null
  const [p, q0] = [naEkran(kadr, a), naEkran(kadr, b)]
  const q = [lerp(p[0], q0[0], u), lerp(p[1], q0[1], u)]
  const D = Math.hypot(q0[0] - p[0], q0[1] - p[1]) || 1
  const [vx, vy] = [(q0[0] - p[0]) / D, (q0[1] - p[1]) / D]
  const g = Math.min(34, D * u * 0.5)
  const s = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}M${(q[0] - g * (vx - vy * 0.8)).toFixed(1)} ${(q[1] - g * (vy + vx * 0.8)).toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}L${(q[0] - g * (vx + vy * 0.8)).toFixed(1)} ${(q[1] - g * (vy - vx * 0.8)).toFixed(1)}`
  return <Svg o={op}><path d={s} fill="none" stroke="#FFFFFF" strokeWidth={gr + 11} strokeLinecap="round" strokeLinejoin="round" /><path d={s} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" /></Svg>
}
/** minuta na tarczy: czoło wałka widziane z boku; u = 0..1 */
const Minuta: React.FC<{ t: number; od: number; doo: number; a: number; b: number; x: number; y: number; r: number }> = ({ t, od, doo, a, b, x, y, r }) => {
  const we = k(t, od, od + 0.3, SPR) * (1 - k(t, doo - 0.2, doo, IN))
  if (we < 0.01) return null
  const u = k(t, a, b, IOQ)
  const kat = u * 2 * Math.PI
  const pkt = (f: number, q: number) => `${(q * Math.sin(f)).toFixed(1)} ${(-q * Math.cos(f)).toFixed(1)}`
  return (
    <Svg>
      <g transform={`translate(${x} ${y}) scale(${we})`}>
        <circle r={r + 16} fill="#FFFFFF" />
        <circle r={r} fill="#161D23" />
        {u > 0.002 && <path d={u > 0.998 ? `M0 ${-r}A${r} ${r} 0 1 1 -0.1 ${-r}Z` : `M0 0L0 ${-r}A${r} ${r} 0 ${u > 0.5 ? 1 : 0} 1 ${pkt(kat, r)}Z`} fill={ZIEL} />}
        {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${pkt((i / 60) * 2 * Math.PI, r * (i % 5 ? 0.9 : 0.82))}L${pkt((i / 60) * 2 * Math.PI, r * 0.965)}`} stroke="#FFFFFF" strokeWidth={i % 5 ? 3 : 7} strokeLinecap="round" />)}
        <path d={`M0 0L${pkt(kat, r * 0.74)}`} stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" />
        <circle r={r * 0.36} fill={TLO} />
        <text y={r * 0.09} textAnchor="middle" fontSize={r * 0.25} fontWeight={750} letterSpacing="-0.03em" fill={TUSZ}>1 min</text>
      </g>
    </Svg>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG, WALEK } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const N = WN[H.odm]
  const RW = N.walX[1] / 10
  const [XL, XP] = [N.walX[0] / 10 - 0.25, N.walX[1] / 10 + 0.25]
  /** oś wałka w świecie */
  const OS: V3 = [0, N.wal[1] / 10, WALEK[2]]
  const OM = 8 // obroty ślizgającego się wałka (rad/s)

  /**
   * Wałek przetacza się przez kadr między a i a + dl i odsłania nowe ujęcie za sobą. kier −1 = w górę, 1 = w dół; brud = 0..1.
   * y0 = stąd rusza (środek wałka), fi0 = obrót na starcie.
   */
  const toczy = (a: number, dl: number, poza: Poza, o: { kier?: -1 | 1; brud?: number; y0?: number; fi0?: number; doo?: number } = {}) => {
    const { kier = -1, brud = 0, fi0 = 0, doo } = o
    const y0 = o.y0 ?? (kier < 0 ? 1080 + RW2 + 14 : -RW2 - 14)
    const y1 = kier < 0 ? -RW2 - 14 : 1080 + RW2 + 14
    const y = (t: number) => lerp(y0, y1, k(t, a, a + dl, (x) => (x < 0.5 ? 2 ** 0.6 * x ** 1.6 : 1 - 2 ** 0.6 * (1 - x) ** 1.6)))
    B.ujecie({ od: a, doo, poza, sc: (t) => { const q = y(t); return t >= a + dl ? null : kier < 0 ? (q > 1080 ? NIC : `M-10 ${q.toFixed(1)}H1930V1090H-10Z`) : q < 0 ? NIC : `M-10 -10H1930V${q.toFixed(1)}H-10Z` } })
    B.N.push({ od: a, doo: a + dl, el: (t) => <Walek2D y={y(t)} fi={fi0 + (kier < 0 ? 1 : -1) * (Math.abs(y(t) - y0) / RW2)} brud={brud} /> })
    B.dz('szum', a + dl * 0.5, 0.6)
    B.dz('nasun', a + dl * 0.45, 0.5)
  }

  // ═════ 1. Etykieta rusza i staje; BRAK WYSUWU; wałek kręci się w miejscu ═════
  const N0 = Math.max(1.35, T(1, 'zebra') + 1.05)
  const ZAL = T(1, 'nie') - 0.1
  const CHO = T(1, 'chociaż')
  const SIL = T(1, 'słychać') - 0.1
  const A2 = s2 - 0.3
  const STA = 0.95 // etykieta staje
  const nz = nazwaNaStart(B, ZAL - 0.05, { N: N0 })
  const Y0 = 985
  const k1: Kl[] = [
    ...nz.kad,
    kl(Math.max(N0 + 0.3, ZAL - 0.35), K.wylot, { az: -18, el: 20, dm: 1.18 }),
    kl(ZAL + 0.1, K.wylot, { az: -16, el: 19, dm: 1.22 }),
    kl(ZAL + 0.42, K.przod, { az: -8, el: 9, dm: 1.44, cel: [0, YG * 0.69, 0] }),
    kl(CHO, K.przod, { az: -5, el: 9, dm: 1.4, cel: [0, YG * 0.69, 0] }),
    kl(SIL + 0.35, K.przod, { az: -4, el: 12, dm: 1.16, cel: [0, YG * 0.3, 2] }),
    kl(s2 + 0.2, K.przod, { az: -1, el: 12, dm: 1.1, cel: [0, YG * 0.28, 2] }),
  ]
  const w1 = haslo({ tx: 'BRAK WYSUWU', ref: lot(CHO - 0.1, k1, { dryf: 0 }), szer: 0.84 })
  // etykieta rusza, zacina się po 1,3 cm i tylko drga
  const wyst1 = (t: number) => 0.5 + 1.3 * k(t, 0.15, STA, (x) => x) + (t > STA && t < ZAL + 0.1 ? 0.07 * Math.abs(Math.sin((t - STA) * 15)) * (1 - k(t, ZAL - 0.3, ZAL + 0.1)) : 0)
  const p1 = (slowo: boolean) => (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1, { dryf: 0.3 })
    led(d, 'g')
    d.barwiaca({ posuw: wyst1(t) })
    d.etykiety({ posuw: wyst1(t), wystaje: wyst1(t), druk: 'puste' })
    if (slowo) w1(d, c, oknoSlowa(t, ZAL + 0.24, CHO + 0.16), TUSZ, { dy: -0.9 * (1 - k(t, ZAL + 0.24, ZAL + 0.5, OUT)) })
    else nz.rys(d, c, t)
    return c
  }
  const [p1a, p1b] = [p1(false), p1(true)]
  B.ujecie({ od: 0, doo: s2 + 0.6, poza: (d, t) => { const c = p1a(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, doo: s2 + 0.6, krag: { p: H.WYL, dl: 0.36 }, poza: (d, t) => { const c = p1b(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  const y1 = (t: number) => lerp(1080 + RW2 + 14, Y0, k(t, SIL, SIL + 0.34, OUT))
  B.N.push({ od: SIL, doo: A2, el: (t) => <Walek2D y={y1(t)} fi={OM * 1.2 * (t - SIL)} brud={1} /> })
  B.napis('silnik pracuje', T(1, 'silnik') - 0.06, A2 + 0.02)
  B.dz('druk', 0.12, 0.45, { dl: STA - 0.1 })
  B.dz('prasa', STA, 0.6)
  B.dz('szum', N0 + 0.2, 0.35)
  B.dz('uderzenie', ZAL + 0.2, 1)
  B.dz('druk', SIL, 0.55, { dl: s2 + 0.2 - SIL })

  // ═════ 2. Wałek przesuwa etykiety; brudny kręci się, a etykiety stoją ═════
  const GUM = T(2, 'gumowy')
  const GDY = T(2, 'gdy') - 0.1
  const BRU = T(2, 'brudny')
  const SLI = T(2, 'ślizga') - 0.12
  const UN = GDY - 0.05 // taśma unosi się znad wałka
  const OP2 = SLI - 0.55
  const kat = H.t ? 19 : 24
  const unies = (x: number) => uniesTasme(x, kat, H.t ? { so: 1.6, dl: 6 } : {})
  const rant = nadRantem(H)
  const JZ = 7.4
  const pos2 = (t: number) => JZ * clamp01(bieg(t, A2, UN - 0.1, 1) / bieg(UN + 2, A2, UN - 0.1, 1))
  const k2: Kl[] = [
    kl(A2, K.pulpit, { az: -34, el: 34, dm: 1.12 }),
    kl(GUM + 0.1, K.walek, { az: -26, el: 34, dm: 1.18, cel: [0, WALEK[1], WALEK[2] - 0.4] }),
    kl(BRU - 0.05, K.walek, { az: -14, el: 26, dm: 1.02, cel: [0, WALEK[1] + 0.8, WALEK[2]] }),
    kl(SLI + 0.1, K.walek, { az: -50, el: 30, dm: 1.14, cel: [-1.6, WALEK[1], WALEK[2] - 0.4] }),
    kl(s3 + 0.3, K.walek, { az: -56, el: 28, dm: 1.02, cel: [-2, WALEK[1], WALEK[2] - 0.4] }),
  ]
  const lac = (t: number) => k(t, UN, UN + 0.5, IO) * (1 - k(t, OP2, OP2 + 0.5, IO))
  const fi2 = (t: number) => pos2(t) / 0.64 + OM * Math.max(0, t - (SLI - 0.05))
  toczy(A2, 0.62, (d, t) => {
    const c = lot(t, k2)
    const z = zespol(d, H)
    d.otworz(1)
    d.barwiaca({})
    led(d, 'g')
    brudMiedzy(d, z, -9, -9)
    d.w.wal.rotation.x = fi2(t)
    const u = lac(t)
    const drz = t > SLI ? 0.05 * Math.sin((t - SLI) * 26) : 0
    d.etykiety({ posuw: pos2(t) + drz, wystaje: 0.4 + drz, druk: 'puste', tor: (s, T) => { const a = rant(s, T); if (u < 0.001) return a; const b = unies(u)(s, T); const w = k(u, 0, 0.12); return [lerp(a[0], b[0], w), lerp(a[1], b[1], w)] } })
    return { kadr: c, ust: swiatlo(c) }
  }, { brud: 1, y0: Y0, fi0: OM * 1.2 * (A2 - SIL), doo: s3 + 0.5 })
  B.podpis('gumowy wałek', [RW - 0.25, WALEK[1] - 0.05, WALEK[2] + 0.2], GUM - 0.04, GDY - 0.1, 210, 190)
  B.podpis('brud i klej', [1.6, WALEK[1], WALEK[2] + 0.25], BRU - 0.04, OP2 + 0.05, 250, 190)
  B.napis('wałek ślizga się', SLI + 0.04, s3 - 0.1)
  // strzałka przy lewym końcu: wałek się obraca
  B.N.push({ od: SLI, doo: s3 + 0.05, el: (t, c) => { const f = OM * 0.55 * (t - SLI) * 57.3; return <Luk kadr={c} o={[-N.walX[1] / 10 - 1.7, OS[1], OS[2]]} r={1.75} a0={20 + f} a1={20 + f + 215 * k(t, SLI, SLI + 0.25, OUT)} op={k(t, SLI, SLI + 0.1) * (1 - k(t, s3 - 0.12, s3))} /> } })
  B.dz('druk', A2 + 0.3, 0.4, { dl: UN - A2 - 0.4 })
  B.dz('wysun', UN + 0.2, 0.45)
  B.dz('klik', BRU, 0.6)
  B.dz('druk', SLI, 0.55, { dl: s3 - SLI })

  // ═════ 3. Włącznik z tyłu, klapa w górę, rolka wychodzi; głowica może być gorąca ═════
  const WY = T(3, 'przełącznikiem') + 0.16
  const OT = T(3, 'otwórz') - 0.05
  const WJ = T(3, 'wyjmij') + 0.05
  const UW = T(3, 'uważaj') - 0.1
  const GL = T(3, 'głowica')
  const k3: Kl[] = [
    kl(s3 - 0.1, K.wlacznik, { az: 152, el: 18, dm: 1.15 }),
    kl(WY + 0.12, K.wlacznik, { az: 146, el: 18, dm: 0.98 }),
    { t: lerp(WY, OT, 0.72), az: 92, el: 24, d: 74 * H.F, cel: [0, YG * 0.6, 0], fov: 26 },
    kl(OT + 0.5, K.otwarta, { az: 38, el: 27, dm: 0.92 }),
    kl(WJ - 0.02, K.otwarta, { az: 30, el: 26, dm: 0.74 }), // górny brzeg pokrywy wychodzi z kadru i zasłania kable
    kl(WJ + 0.75, K.otwarta, { az: 24, el: 26, dm: 0.72 }),
    kl(GL + 0.05, K.glowica, { az: 16, dm: 1.12 }),
    kl(s4 + 0.4, K.glowica, { az: 8, dm: 1.02 }),
  ]
  B.ujecie({
    od: s3 - 0.04,
    doo: s4 + 0.6,
    krag: { p: [-N.walX[1] / 10 - 1, OS[1], OS[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      zespol(d, H)
      if (t < WJ + 0.08 || !H.gk) kable(d, H) // w GK dalej stoją za pokrywą, poza widokiem; w GC widać je przez okienko, więc zostają
      d.barwiaca({})
      d.wlacznik(1 - k(t, WY - 0.05, WY + 0.04, IN))
      if (t < WY) led(d, 'g')
      else led(d, null)
      otworzKlape(d, t, OT, OT + 0.8)
      wyjmijRolke(d, t, WJ, WJ + 0.9, { wystaje: 0.4, druk: 'puste', tor: rant })
      d.zar(0.45 * k(t, GL - 0.1, GL + 0.5))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('wyłącz', H.ZL.wlacznik, WY - 0.5, WY + 0.42, -320, -190)
  B.napis('wyjmij etykiety', WJ - 0.04, UW - 0.06)
  B.napis('głowica może być gorąca', GL - 0.04, s4 - 0.32)
  B.podpis('głowica', [H.t ? 5.75 : 2.6, H.GLOW[1], H.GLOW[2]], GL + 0.3, s4 - 0.32, H.t ? 270 : 380, 170)
  B.dz('szum', s3 + 0.05, 0.4)
  B.dz('przelacznik', WY, 1)
  B.dz('szum', WY + 0.7, 0.5)
  B.dz('pokrywa', OT + 0.15, 0.8)
  B.dz('wysun', WJ + 0.45, 0.7)
  B.dz('syk', GL + 0.1, 0.4)

  // ═════ 4. Dwa zaczepy: na zewnątrz, do góry, wałek wychodzi. 5. Patyczek od środka na zewnątrz ═════
  const ZAC = T(4, 'zaczepy') - 0.05
  const ODG = H.gk ? T(4, 'zewnątrz') - 0.35 : T(4, 'pociągnij') + 0.12
  const GOR = T(4, 'obróć')
  const WYJ = T(4, 'wyjmij') + 0.02
  const A4 = s4 - 0.3
  const GDZ: V3 = [0, 9.2, 9] // tak wysoko nad podstawą trzyma się wyjęty wałek
  const NAD: V3 = [0, WALEK[1] + GDZ[1], WALEK[2] + GDZ[2]]
  const C1 = T(5, 'przetrzyj') - 0.02
  const C1k = T(5, 'od') - 0.3
  const C2 = T(5, 'od') + 0.02
  const C2k = T(5, 'zewnątrz') + 0.5
  // ═════ 6. Wałek wraca, koło zębate w lewo, zaczepy klikają ═════
  const WL6 = T(6, 'włóż') - 0.1
  const KOL = T(6, 'kołem') - 0.06
  const LEW = T(6, 'lewo')
  const SIA = LEW + 0.34 // wałek siada
  const OB6 = T(6, 'obróć') + 0.02
  const KLI = T(6, 'klikną') + 0.06
  const ZAW: V3 = [0, 3.4, 1.6]
  const kW = { cel: [0, WALEK[1] + 0.5, WALEK[2] - 0.7] as V3 }
  const k4: Kl[] = [
    kl(A4, K.walek, { ...kW, az: 4, el: 50, dm: 1.3 }),
    kl(ZAC + 0.1, K.walek, { ...kW, az: -8, el: 46, dm: 1.06 }),
    kl(GOR - 0.1, K.walek, { ...kW, az: -14, el: 42, dm: 1.0 }),
    kl(WYJ, K.walek, { ...kW, az: -18, el: 34, dm: 1.08, cel: [0, WALEK[1] + 1.2, WALEK[2]] }),
    kl(WYJ + 0.75, K.walek, { az: -20, el: 20, dm: 1.12, cel: NAD }),
    kl(C1, K.walek, { az: -14, el: 24, dm: 1.0, cel: NAD }),
    kl(C1k, K.walek, { az: -6, el: 26, dm: 0.96, cel: [-0.6, NAD[1], NAD[2]] }),
    kl(C2k, K.walek, { az: 10, el: 26, dm: 0.96, cel: [0.6, NAD[1], NAD[2]] }),
    kl(WL6 + 0.1, K.walek, { az: 4, el: 24, dm: 1.06, cel: NAD }),
    kl(KOL, K.walek, { az: -14, el: 32, dm: 1.12, cel: [-0.5, WALEK[1] + 2.2, WALEK[2] + 0.4] }),
    kl(SIA + 0.05, K.walek, { ...kW, az: -16, el: 40, dm: 1.06 }),
    kl(KLI, K.walek, { ...kW, az: -10, el: 44, dm: 1.0 }),
    kl(s7 + 0.4, K.walek, { ...kW, az: -6, el: 45, dm: 1.02 }),
  ]
  const poz4 = (t: number): V3 => {
    const u = k(t, WYJ, WYJ + 0.75, IOQ)
    const v = k(t, WL6, KOL - 0.05, IOQ)
    const w = k(t, SIA - 0.42, SIA, IN)
    const f = (i: number) => lerp(lerp(GDZ[i] * u, ZAW[i], v), 0, w)
    return [0, f(1), f(2)]
  }
  const X1 = (t: number) => (t < C1k + 0.02 ? lerp(-0.1, -5.9, k(t, C1, C1k, (x) => x * x * (3 - 2 * x))) : t < C2 ? lerp(-5.9, 0.1, k(t, C1k + 0.02, C2, IO)) : lerp(0.1, 5.9, k(t, C2, C2k, (x) => x * x * (3 - 2 * x))))
  const pat = (d: DrukarkaFilm, t: number) => {
    d.patyczek.visible = t > C1 - 0.45 && t < C2k + 0.45
    const x = X1(t)
    const tr = clamp01(k(t, C1, C1 + 0.15) * (1 - k(t, C1k - 0.1, C1k)) + k(t, C2, C2 + 0.15) * (1 - k(t, C2k - 0.1, C2k)))
    const nad = 0.9 * Math.sin(Math.PI * k(t, C1k + 0.02, C2)) // między ruchami patyczek jest uniesiony
    const od = 0.34 + 0.05 * Math.sin(t * 31) * tr
    const wj = 1 - k(t, C1 - 0.45, C1, OUT) + k(t, C2k, C2k + 0.45, IN)
    d.patyczek.position.set(x + 0.18 * Math.sin(t * 22) * tr + 20 * wj, NAD[1] + od * 0.92 + nad + 15 * wj ** 0.7, NAD[2] + 0.1 + od * 0.4 + 6 * wj)
    d.patyczek.rotation.set(-0.72, 0.6, 0, 'YXZ')
  }
  const p4: Poza = (d, t) => {
    const c = lot(t, k4, { dryf: 0.35 })
    const z = zespol(d, H)
    d.otworz(1)
    d.barwiaca({})
    d.etykiety(null)
    led(d, null)
    const odg = H.gk ? k(t, ODG, ODG + 0.22, OUT) * (1 - k(t, GOR + 0.25, GOR + 0.5)) : 0
    const gora = (H.gk ? k(t, GOR, GOR + 0.55, IOQ) : 0.34 * k(t, ODG, ODG + 0.55, IOQ) + 0.66 * k(t, GOR, GOR + 0.55, IOQ)) * (1 - k(t, OB6, KLI - 0.12, IOQ) * 0.93 - 0.07 * k(t, KLI - 0.06, KLI, IN))
    zaczepy(z, odg, gora)
    const q = poz4(t)
    z.g.position.set(z.baza.x + q[0], z.baza.y + q[1], z.baza.z + q[2])
    // wałek obraca się pod patyczkiem, brud znika od środka na boki
    const x = X1(t)
    brudMiedzy(d, z, t < C1 ? 0 : t < C1k ? x : -9, t < C2 ? 0 : t < C2k ? x : 9)
    d.w.wal.rotation.x = 2.8 * (Math.max(0, Math.min(t, C1k) - C1) + Math.max(0, Math.min(t, C2k) - C2))
    pat(d, t)
    return { kadr: c, ust: swiatlo(c) }
  }
  toczy(A4, 0.6, p4, { kier: 1, brud: 1, doo: s7 + 0.6 })
  const KON = (zn: -1 | 1, u = 0): V3 => [(zn < 0 ? XL : XP) + 0.25 * zn, OS[1] + 0.75 + 1.4 * u, OS[2] - 1.95 + 1.6 * u]
  B.podpis('zaczep', KON(-1), ZAC, ODG - 0.02, -170, -210)
  B.podpis('zaczep', KON(1), ZAC + 0.08, ODG - 0.02, 170, -210)
  for (const zn of [-1, 1] as const) {
    B.N.push({ od: ODG - 0.1, doo: GOR + 0.12, el: (t, c) => { const [x, y, z] = KON(zn); return <Prosta kadr={c} a={H.gk ? [x + 0.5 * zn, y, z] : [x + 0.5 * zn, y + 0.9, z - 0.3]} b={H.gk ? [x + 2.3 * zn, y, z] : [x + 0.5 * zn, y + 0.9, z + 2.9]} u={k(t, ODG - 0.1, ODG + 0.2, OUT)} op={k(t, ODG - 0.1, ODG) * (1 - k(t, GOR - 0.02, GOR + 0.1))} /> } })
    const xb = (zn < 0 ? XL : XP) + 0.75 * zn
    const G = (y: number): V3 => [xb, OS[1] + y, OS[2] - 0.9]
    B.N.push({ od: GOR, doo: WYJ + 0.1, el: (t, c) => <Prosta kadr={c} a={G(0.9)} b={G(3.4)} u={k(t, GOR, GOR + 0.5, IOQ)} op={k(t, GOR, GOR + 0.1) * (1 - k(t, WYJ - 0.08, WYJ + 0.06))} /> })
    B.N.push({ od: OB6, doo: KLI + 0.5, el: (t, c) => <Prosta kadr={c} a={G(3.4)} b={G(0.9)} u={k(t, OB6, KLI - 0.05, IOQ)} op={k(t, OB6, OB6 + 0.1) * (1 - k(t, KLI + 0.3, KLI + 0.45))} /> })
  }
  B.napis(H.gk ? 'odegnij na zewnątrz' : 'pociągnij do przodu', T(4, H.gk ? 'odegnij' : 'pociągnij') - 0.02, GOR - 0.06)
  B.napis('obróć do góry', GOR - 0.02, WYJ - 0.06)
  B.napis('patyczek z alkoholem', T(5, 'patyczkiem') - 0.02, C2 - 0.12)
  B.napis('od środka na zewnątrz', C2 - 0.06, s6 - 0.08)
  B.podpis('koło zębate po lewej', (t) => { const q = poz4(t); return [N.zebX / 10, OS[1] + q[1] + 0.6, OS[2] + q[2] + 0.6] }, KOL, OB6 - 0.06, 170, 260)
  B.napis('aż klikną', T(6, 'aż') - 0.06, s7 - 0.1)
  B.dz('klik', ZAC, 0.6)
  B.dz('dzwignia', ODG + 0.1, 0.5)
  B.dz('dzwignia', GOR + 0.4, 0.8)
  B.dz('wysun', WYJ + 0.3, 0.7)
  B.dz('marszcz', C1 + 0.1, 0.4)
  B.dz('marszcz', C2 + 0.1, 0.4)
  B.dz('wysun', WL6 + 0.35, 0.5)
  B.dz('prasa', SIA, 0.9)
  B.dz('przelacznik', KLI - 0.02, 0.9)
  B.dz('klik', KLI + 0.04, 0.9)

  // ═════ 7. Minuta przerwy, potem rolka i klapa ═════
  const ODC = T(7, 'odczekaj') - 0.06
  const WYS = T(7, 'wyschnie')
  const POT = T(7, 'potem') - 0.1
  const RW7 = T(7, 'włóż') - 0.16
  const ZAM = T(7, 'zamknij') + 0.02
  const k7: Kl[] = [
    kl(s7 - 0.1, K.otwarta, { az: -30, el: 28, dm: 1.0 }),
    kl(POT, K.otwarta, { az: -24, el: 27, dm: 1.02 }),
    kl(RW7 + 0.7, K.otwarta, { az: -12, el: 25, dm: 1.0 }),
    kl(ZAM + 0.75, K.przod, { az: -4, el: 16, dm: 1.02 }),
    kl(s8 + 0.4, K.przod, { az: 2, el: 15, dm: 0.98 }),
  ]
  B.ujecie({
    od: s7 - 0.06,
    doo: s8 + 0.5,
    krag: { p: WALEK, dl: 0.36 },
    poza: (d, t) => {
      const c0 = lot(t, k7)
      const c = c0
      zespol(d, H)
      led(d, null)
      d.barwiaca({})
      d.blokada(k(t, ZAM - 0.16, ZAM + 0.02)) // GC420t: dźwignia podpierająca pokrywę ustępuje, zanim pokrywa opadnie
      if (t < ZAM) d.otworz(1)
      else zamknijKlape(d, t, ZAM, ZAM + 0.72)
      wlozRolke(d, t, { a: RW7, b: RW7 + 0.62, c: RW7 + 0.5, e: ZAM + 0.02, wystaje: 0.4 }, { druk: 'puste', tor: nadRantem(H, 1 - k(t, ZAM + 0.28, ZAM + 0.62, IO)) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: ODC, doo: POT + 0.1, el: (t) => <Minuta t={t} od={ODC} doo={POT + 0.1} a={ODC + 0.25} b={WYS + 0.35} x={1545} y={560} r={205} /> })
  B.napis('odczekaj minutę', ODC, POT - 0.1)
  B.napis('włóż etykiety', POT + 0.24, ZAM - 0.04)
  B.napis('zamknij pokrywę', ZAM, s8 - 0.1)
  B.dz('dotyk', ODC + 0.05, 0.6)
  B.dz('licznik', ODC + 0.3, 0.4)
  B.dz('klik', WYS + 0.35, 0.7)
  B.dz('kaseta', RW7 + 0.6, 0.7)
  B.dz('wysun', ZAM - 0.2, 0.5)
  B.dz('pokrywa', ZAM + 0.7, 0.9)

  // ═════ 8. Włącznik, jedno naciśnięcie, jedna etykieta; GOTOWE ═════
  const WLA = T(8, 'włącz') + 0.16
  const NAC = T(8, 'wysuwu') + 0.1
  const WYSZ = T(8, 'wyszła')
  const GOT = T(8, 'gotowe') - 0.12
  const E1 = NAC + 0.16
  const pas = (s: number, x = 0): V3 => pktTasmy(H, s, x, 0)
  const k8: Kl[] = [
    kl(s8 - 0.1, K.wlacznik, { az: 150, el: 18, dm: 1.05 }),
    kl(WLA + 0.14, K.wlacznik, { az: 146, el: 20, dm: 0.96 }),
    { t: lerp(WLA + 0.14, T(8, 'przycisk') - 0.1, 0.55), az: 76, el: 36, d: 64 * H.F, cel: [0, YG * 0.7, 0], fov: 26 },
    kl(T(8, 'przycisk') - 0.1, K.panel, { az: 8, dm: 0.92 }),
    kl(NAC + 0.1, K.panel, { az: 4, dm: 0.86 }),
    kl(WYSZ + 0.02, K.wylot, { az: -14, el: 26, dm: 1.1 }),
    kl(GOT + 0.02, K.wylot, { az: -20, el: 25, dm: 1.06 }),
    kl(GOT + 0.34, K.przod, { az: -8, el: 9, dm: 1.43, cel: [0, YG * 0.69, 0] }),
    kl(s9 + 0.3, K.przod, { az: -4, el: 9, dm: 1.39, cel: [0, YG * 0.69, 0] }),
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.3, k8, { dryf: 0 }), szer: 0.74 })
  const pos8 = (t: number) => 0.4 + (SKOK - 0.4) * clamp01(bieg(t, E1, E1 + 0.42, 1) / bieg(E1 + 2, E1, E1 + 0.42, 1))
  const p8 = (slowo: boolean) => (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8, { dryf: 0.3 })
    zespol(d, H)
    if (!slowo && t < NAC - 0.1) kable(d, H) // przy zbliżeniu na panel są poza kadrem
    d.wlacznik(k(t, WLA - 0.05, WLA + 0.04, IN))
    // po włączeniu żółta, gotowa = zielona
    if (t < WLA + 0.04) led(d, null)
    else if (t < T(8, 'naciśnij') - 0.1) led(d, 'y')
    else led(d, 'g')
    d.wcisnij('feed', wcis(t, NAC))
    d.barwiaca({ posuw: pos8(t) })
    d.etykiety({ posuw: pos8(t) - 0.4, wystaje: pos8(t), druk: 'puste' })
    if (slowo) w8(d, c, oknoSlowa(t, GOT + 0.2, s9 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, GOT + 0.2, GOT + 0.44, OUT)) })
    return c
  }
  const [p8a, p8b] = [p8(false), p8(true)]
  B.ujecie({ od: s8 - 0.06, doo: s9 + 0.6, krag: { p: H.WYL, dl: 0.36 }, poza: (d, t) => { const c = p8a(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: GOT, doo: s9 + 0.6, krag: { p: pas(2.6), dl: 0.34 }, poza: (d, t) => { const c = p8b(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.podpis('włącz', H.ZL.wlacznik, WLA - 0.3, WLA + 0.24, -320, -190)
  B.napis('naciśnij raz', T(8, 'raz') - 0.02, NAC + 0.12)
  B.R.push({ i: 'feed', od: NAC - 0.04, doo: NAC + 0.22 })
  B.napis('jedna etykieta', T(8, 'jedna') - 0.06, GOT - 0.02)
  B.dz('szum', s8 + 0.02, 0.4)
  B.dz('przelacznik', WLA, 1)
  B.dz('szum', WLA + 0.7, 0.5)
  B.dz('lampka', T(8, 'naciśnij') - 0.1, 0.6)
  B.dz('dotyk', NAC, 1)
  B.dz('druk', E1, 0.55, { dl: 0.42 })
  B.dz('uderzenie', GOT + 0.2, 1)

  // ═════ 9. Wałek dalej kręci się w miejscu; potem staje i on: silnik; plansza serwisu ═════
  const zgl = T(9, 'zgłoś')
  const ZUZ = T(9, 'wałek') - 0.04
  const ALB = T(9, 'albo') - 0.05
  const SI9 = T(9, 'silnik')
  const A9 = s9 - 0.28
  const k9: Kl[] = [
    kl(A9, K.pulpit, { az: 10, el: 36, dm: 1.1 }),
    kl(ZUZ + 0.1, K.walek, { az: -48, el: 30, dm: 1.16, cel: [-1.4, WALEK[1], WALEK[2] - 0.4] }),
    kl(ALB, K.walek, { az: -53, el: 28, dm: 1.08, cel: [-1.4, WALEK[1], WALEK[2] - 0.4] }),
    kl(SI9 + 0.05, K.otwarta, { az: -38, el: 26, dm: 0.92 }),
    kl(zgl + 0.4, K.otwarta, { az: -34, el: 26, dm: 0.9 }),
  ]
  const ST9 = SI9 - 0.35 // silnik staje
  const fi9 = (t: number) => OM * bieg(t, A9, ST9, 1)
  toczy(A9, 0.6, (d, t) => {
    const c = lot(t, k9)
    zespol(d, H)
    d.otworz(1)
    d.barwiaca({})
    led(d, 'g')
    d.w.wal.rotation.x = fi9(t)
    const drz = t < ST9 ? 0.05 * Math.sin((t - A9) * 26) : 0
    d.etykiety({ posuw: drz, wystaje: 0.4 + drz, druk: 'puste', tor: rant })
    return { kadr: c, ust: swiatlo(c) }
  }, { brud: 0 })
  B.N.push({ od: A9 + 0.6, doo: ST9 + 0.2, el: (t, c) => { const f = OM * 0.55 * (Math.min(t, ST9) - A9) * 57.3; return <Luk kadr={c} o={[-N.walX[1] / 10 - 1.7, OS[1], OS[2]]} r={1.75} a0={20 + f} a1={235 + f} op={k(t, A9 + 0.6, A9 + 0.75) * (1 - k(t, ALB, ALB + 0.14))} /> } })
  B.podpis('zużyty wałek', [-RW + 0.2, WALEK[1] - 0.25, WALEK[2] + 0.45], ZUZ, ALB + 0.02, 230, 250)
  B.podpis('silnik', [-H.X, WALEK[1] * 0.42, WALEK[2] - 3], SI9 - 0.05, zgl - 0.14, -260, -150)
  B.dz('druk', A9 + 0.3, 0.55, { dl: ST9 - A9 - 0.3 })
  B.dz('klik', ZUZ + 0.02, 0.5)
  B.dz('prasa', ST9, 0.8)
  B.dz('klik', SI9, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420dNiePobieraEtykiet = utworzFilm('GK420d', film)
export const Gk420tNiePobieraEtykiet = utworzFilm('GK420t', film)
export const Gc420dNiePobieraEtykiet = utworzFilm('GC420d', film)
export const Gc420tNiePobieraEtykiet = utworzFilm('GC420t', film)
