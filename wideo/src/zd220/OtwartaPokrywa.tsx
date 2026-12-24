import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lot, type Kl } from '../zt231/Film'
import { SZER, type DrukarkaFilm } from './film'
import { poGorze } from './skorupa'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, bl, bry, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, przesunRolke, dlTor, scenaKoncowa, swiatlo, uniesTasme, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Miga na czerwono, chociaż pokrywa jest zamknięta (ZD220d, ZD220t, ZD230d, ZD230t).
// Motyw: para. Zatrzaski są dwa, więc kadr dzieli się na lewą i prawą stronę: każda połowa obrazu leci do swojego zatrzasku,
// a gdy obie strony robią to samo, połowy schodzą się z powrotem w jeden obraz. Na pokrywie parą są pierścienie i strzałki na obu przednich rogach.
// Zatrzask, który nie trzyma: prawy przód pokrywy odstaje o niecałe 4 mm (lekki przechył samej klapy, model bez zmian).
// Dioda według instrukcji Zebry: otwarta pokrywa = miga na czerwono. Rolka: najwyżej 12,7 cm średnicy.

type F = (t: number) => number
/** największa rolka z instrukcji i za duża (cm, promień) */
const R_MAX = 6.35
const R_ZA = 7.2

// ───────────────────────── klapa, która trzyma tylko z lewej ─────────────────────────

const WROC = new WeakMap<DrukarkaFilm, THREE.Mesh>()
/** ciemne wnętrze za prawą i przednią krawędzią podziału, żeby w szparze nie prześwitywało tło za drukarką */
const zaslona = (d: DrukarkaFilm) => {
  const { S, Z } = d.b
  const t = d.typ === 't'
  const X = t ? 9.58 : 8.5
  const L: [number, number][] = t ? [[5.95, 24], [8.8, 23], [9.35, 27], [X, 35], [X, 60], [X, 120], [X, 240]] : [[4.95, 9], [7.9, 10.5], [8.35, 14.5], [X, 22], [X, 60], [X, 120], [X, 200]]
  const p: number[] = []
  const I: number[] = []
  L.forEach(([x, zr], i) => {
    p.push(x, S(zr) / 10 - 0.6, Z(zr), x, S(zr) / 10 + 0.8, Z(zr))
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(I)
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#07080A', side: THREE.DoubleSide }))
  d.g.add(m)
  return m
}
/** x = otwarcie klapy 0..1, g = o ile odstaje prawy przedni róg (1 = 3,6 mm, lewy zostaje na miejscu) */
const pokrywa = (d: DrukarkaFilm, x: number, g = 0) => {
  if (!WROC.has(d)) {
    const m = zaslona(d)
    WROC.set(d, m)
    d.poZeruj.push(() => {
      d.klapa.rotation.z = 0
      m.visible = false
    })
  }
  // przy otwieraniu i po domknięciu przysłona chowa się w podstawie ruchem, nie w jednej klatce
  const m = WROC.get(d)!
  const chowa = Math.max(x / 0.05, 1 - g / 0.25)
  m.visible = chowa < 1
  m.position.y = -1.5 * clamp01(chowa)
  const [L, X, kat] = d.typ === 't' ? [23.5, 9.7, 107] : [19.7, 8.6, 97]
  const h = 0.36 * g
  d.otworz(x + ((h / (2 * L)) * 180) / Math.PI / kat)
  d.klapa.rotation.z = h / (2 * X)
}

// ───────────────────────── połowy kadru ─────────────────────────

/** prawa część kadru od x px; 0 = cały kadr, 1920 = nic */
const prawa = (x: F) => (t: number) => {
  const v = x(t)
  return v >= 1919.5 ? 'M0 0Z' : v <= 0.5 ? null : `M${v.toFixed(1)} 0H1920V1080H${v.toFixed(1)}Z`
}
/** koło o promieniu r px ze środkiem w punkcie p sceny, przycięte do prawej części kadru od x */
const kolo = (kadr: (t: number) => Kadr, p: V3, u: F, x: F) => (t: number) => {
  const w = u(t)
  const v = x(t)
  if (w <= 0.002 || v >= 1919.5) return 'M0 0Z'
  if (w >= 0.999) return prawa(x)(t)
  const [cx, cy] = naEkran(kadr(t), p)
  const r = 1500 * w
  return `M${Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * 2 * Math.PI; return `${Math.max(v, cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}` }).join('L')}Z`
}
/** biała kreska między połowami: rośnie ze środka od a, znika do b */
const kreska = (B: Budowa, a: number, b: number, poza: Poza, x: F = () => 960) =>
  B.N.push({
    od: a,
    doo: b,
    poza,
    el: (t) => {
      const h = 1080 * k(t, a, a + 0.24, OUT) * (1 - k(t, b - 0.24, b, IN))
      return <div style={{ position: 'absolute', left: x(t) - 6, top: 540 - h / 2, width: 12, height: h, background: '#FFFFFF' }} />
    },
  })

// ───────────────────────── para na pokrywie: pierścienie i strzałki ─────────────────────────

/** przedni górny róg pokrywy i styczne do niej */
const rog = (typ: 'd' | 't', zn: -1 | 1) => {
  const top = poGorze(bry(typ))
  const q = top.s(top.sZr(typ === 't' ? 22 : 24))
  return { p: [zn * (typ === 't' ? 6.3 : 6.1), q.p[1], q.p[0]] as V3, v: [0, -q.n[0], q.n[1]] as V3 }
}
const dod = (a: V3, b: V3, x = 1): V3 => [a[0] + b[0] * x, a[1] + b[1] * x, a[2] + b[2] * x]
const sciezka = (P: [number, number][], zamk = true) => `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${zamk ? 'Z' : ''}`
/** ile px ma 1 cm w poprzek obrazu przy punkcie p */
const naCm = (c: Kadr, p: V3) => {
  const a = Math.atan2(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2])
  const [x0, y0] = naEkran(c, p)
  const [x1, y1] = naEkran(c, dod(p, [Math.cos(a), 0, -Math.sin(a)]))
  return Math.hypot(x1 - x0, y1 - y0)
}
/** strzałka z punktu a do b (świat, grot w b); w = szerokość drzewca w cm */
const Strzalka: React.FC<{ c: Kadr; a: V3; b: V3; w?: number; kol?: string; kryc?: number }> = ({ c, a, b, w = 1.1, kol = ZOLTE, kryc = 1 }) => {
  const [ax, ay] = naEkran(c, a)
  const [bx, by] = naEkran(c, b)
  const L = Math.hypot(bx - ax, by - ay)
  if (kryc <= 0.01 || L < 4) return null
  const q = naCm(c, b) * w
  const g = Math.min(L * 0.62, q * 1.25) // długość grotu
  const [ux, uy] = [(bx - ax) / L, (by - ay) / L]
  const P = ([[0, -0.5], [L - g, -0.5], [L - g, -1.15], [L, 0], [L - g, 1.15], [L - g, 0.5], [0, 0.5]] as [number, number][]).map(([l, s]): [number, number] => [ax + ux * l - uy * s * q, ay + uy * l + ux * s * q])
  return <path d={sciezka(P)} fill={kol} stroke="#FFFFFF" strokeWidth={9} strokeLinejoin="round" opacity={kryc} style={{ paintOrder: 'stroke' }} />
}
type Nacisk = {
  /** pierścienie się rysują, strzałki ruszają, dochodzą do pokrywy, zatrzaski klikają, wszystko znika */
  od: number
  str: number
  dot: number
  klik: number
  doo: number
}
/** pierścień na rogu zn i strzałka z góry */
const Rog: React.FC<{ t: number; c: Kadr; typ: 'd' | 't'; zn: -1 | 1; q: Nacisk }> = ({ t, c, typ, zn, q }) => {
  const { p, v } = rog(typ, zn)
  const ok = k(t, q.klik, q.klik + 0.12)
  const puls = 1 + 0.28 * Math.sin(Math.PI * k(t, q.klik, q.klik + 0.34, (x) => x))
  const r = 1.55 * lerp(1.35, 1, k(t, q.od, q.od + 0.3, OUT)) * puls * (1 - 0.1 * k(t, q.dot, q.dot + 0.1) * (1 - ok))
  const P = Array.from({ length: 48 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i / 48) * 2 * Math.PI
    return naEkran(c, dod(dod(p, [1, 0, 0], r * Math.cos(a)), v, -r * Math.sin(a) * -1))
  })
  const u = k(t, q.od, q.od + 0.42, IO)
  const wyj = 1 - k(t, q.doo - 0.2, q.doo)
  // strzałka: wisi wysoko, schodzi na pokrywę w chwili dot, dociska z drżeniem i po kliknięciu odchodzi do góry
  const h = 4.6 - 4.5 * k(t, q.str, q.dot, IOQ) + 0.05 * Math.sin(t * 40) * k(t, q.dot, q.dot + 0.1) * (1 - ok) + 5 * k(t, q.klik + 0.22, q.klik + 0.6, IN)
  return (
    <g opacity={wyj}>
      <path d={sciezka(P)} fill={miesz(ZOLTE, ZIEL, ok)} fillOpacity={0.3 * u} stroke="none" />
      <path d={sciezka(P)} fill="none" stroke="#FFFFFF" strokeOpacity={0.4 * u} strokeWidth={13} />
      <path d={sciezka(P)} pathLength={1} fill="none" stroke={miesz(ZOLTE, ZIEL, ok)} strokeWidth={13} strokeLinecap="round" strokeDasharray={`${u} 1.2`} />
      <Strzalka c={c} a={dod(p, [0, h + 3.4, 0])} b={dod(p, [0, h, 0])} w={1.25} kol={miesz(ZOLTE, ZIEL, ok)} kryc={k(t, q.str - 0.12, q.str + 0.08) * (1 - k(t, q.klik + 0.4, q.klik + 0.58))} />
    </g>
  )
}
/** fala od zatrzasku w chwili kliknięcia */
const Fala: React.FC<{ t: number; c: Kadr; p: V3; a: number; kol?: string }> = ({ t, c, p, a, kol = ZIEL }) => {
  if (t < a || t > a + 0.75) return null
  const [x, y] = naEkran(c, p)
  const q = naCm(c, p)
  return (
    <g fill="none" stroke={kol}>
      {[0, 0.13].map((o) => {
        const u = k(t, a + o, a + o + 0.6, OUT)
        return <circle key={o} cx={x} cy={y} r={q * lerp(1.1, 3.6, u)} strokeWidth={16 * (1 - u)} opacity={t < a + o ? 0 : 1 - u} />
      })}
    </g>
  )
}
/** nakładka 2D przycięta do lewej (−1) albo prawej (1) połowy; 0 = cały kadr */
const warstwa = (B: Budowa, zn: -1 | 0 | 1, od: number, doo: number, poza: Poza | undefined, el: (t: number, c: Kadr) => React.ReactNode) =>
  B.N.push({ od, doo, poza, el: (t, c) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, clipPath: zn ? `inset(0 ${zn < 0 ? 960 : 0}px 0 ${zn > 0 ? 960 : 0}px)` : undefined }}>{el(t, c)}</svg> })

// ───────────────────────── film ─────────────────────────

const otwarta = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, F: M } = H
  const ZN = [-1, 1] as const
  const ROG = rog(H.typ, 1).p
  /** kadr na zatrzask po stronie zn: bok i przedni róg pokrywy */
  const zatrz = (zn: -1 | 1, o: { az?: number; el?: number; d?: number; dy?: number } = {}) => {
    const [x, y, z] = H.ZATRZ(zn)
    return { az: zn * (o.az ?? 50), el: o.el ?? 14, d: (o.d ?? 35) * (H.t ? 1.3 : 1), cel: [x - zn * 1.2, y + (o.dy ?? 0.8) * (H.t ? 2.6 : 1), z + 1.2] as V3, fov: 26 }
  }
  /** szpara pod prawym zatrzaskiem */
  const SZPARA: V3 = H.t ? [9.7, 7.8, 9.0] : [8.6, 7.72, 7.6]
  const etyk = (o: Parameters<DrukarkaFilm['etykiety']>[0] = {}) => ({ wystaje: 0.5, druk: 'puste' as const, R: R_MAX, ...o })

  // ═════ 1. Pokrywa opada, klika tylko jedna strona; dioda miga, czerwone zalanie, POKRYWA OTWARTA; z prawej widać szparę ═════
  const ZAM = 0.5
  const ZAL = T(1, 'miga') - 0.2
  const zmk = T(1, 'jest')
  const nz = nazwaNaStart(B, ZAL, { gora: H.YG + 1.6 })
  const s2 = S(2)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.55, K.dioda, { dm: 1.05 }),
    kl(ZAL + 0.02, K.dioda, { dm: 1.0 }),
    kl(ZAL + 0.46, K.przod, { el: 9, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(zmk - 0.1, K.przod, { az: -6, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
    kl(zmk + 0.72, zatrz(1, { az: 34, el: 11, d: 40 })),
    kl(s2 + 0.4, zatrz(1, { az: 38, el: 11, d: 36 })),
  ]
  const s1 = haslo({ tx: 'POKRYWA OTWARTA', ref: lot(zmk - 0.4, k1, { dryf: 0 }), szer: 0.84 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'r', bl(t))
    d.barwiaca({})
    d.etykiety(etyk())
    pokrywa(d, 0.1 * (1 - k(t, 0.1, ZAM, IN)) + 0.004 * Math.abs(drga(t, ZAM, 9, 9)), 1)
    nz.rys(d, c, t)
    s1(d, c, oknoSlowa(t, ZAL + 0.24, zmk + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.24, ZAL + 0.5, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.podpis('szpara', SZPARA, zmk + 0.5, s2 - 0.06, 250, 190)
  B.dz('pokrywa', ZAM, 0.8)
  B.dz('klik', ZAM + 0.02, 0.8)
  B.dz('szum', nz.N, 0.4)
  B.dz('lampka', 2.02, 0.6)
  B.dz('uderzenie', ZAL + 0.16, 1)

  // ═════ 2. Kadr dzieli się na dwie strony: lewy zatrzask trzyma, prawy nie; prawa strona zatrzymuje całą drukarkę ═════
  const SP = T(2, 'po') - 0.06
  const str = T(2, 'strony')
  const zly = T(2, 'nie') - 0.1
  const TK = T(2, 'i') - 0.08
  const s3 = S(3)
  const pocz2 = [kl(s2 - 0.1, K.przod, { az: 0, el: 17, dm: 1.02, cel: [0, H.YG * 0.52, 2] }), kl(SP, K.przod, { az: 0, el: 15, dm: 0.95, cel: [0, H.YG * 0.52, 2] })]
  const kL2: Kl[] = [...pocz2, kl(str + 0.25, zatrz(-1)), kl(TK + 0.5, zatrz(-1, { d: 32 }))]
  const kP2: Kl[] = [...pocz2, kl(str + 0.25, zatrz(1)), kl(TK, zatrz(1, { d: 31 })), kl(TK + 0.62, K.przod, { az: 20, el: 32, dm: 1.04, cel: [0, H.YG * 0.72, 1] }), kl(s3 + 0.4, K.przod, { az: 16, el: 33, dm: 0.99, cel: [0, H.YG * 0.72, 1] })]
  const u2 = (t: number) => k(t, SP, str + 0.2, IO)
  const cL2 = (t: number) => wBok(lot(t, kL2), -0.25 * u2(t))
  const cP2 = (t: number) => wBok(lot(t, kP2), 0.25 * u2(t) * (1 - k(t, TK, TK + 0.5, IO)))
  const x2 = (t: number) => (t < SP ? 1920 : 960 * (1 - k(t, TK, TK + 0.42, IO)))
  const p2 = (cam: (t: number) => Kadr, czer = false): Poza => (d, t) => {
    const c = cam(t)
    led(d, 'r', bl(t))
    d.barwiaca({})
    d.etykiety(etyk())
    pokrywa(d, 0, 1)
    return { kadr: c, ust: czer ? zalane(CZERW, c) : swiatlo(c) }
  }
  const [L2, P2] = [p2(cL2), p2(cP2)]
  B.ujecie({ od: s2, krag: { p: SZPARA, dl: 0.38 }, poza: L2 })
  B.ujecie({ od: SP, doo: s3 + 0.5, poza: P2, sc: prawa(x2) })
  B.ujecie({ od: zly, doo: s3 + 0.5, poza: p2(cP2, true), sc: kolo(cP2, H.ZATRZ(1), (t) => k(t, zly, zly + 0.44, IO), x2) })
  kreska(B, SP, TK + 0.4, L2, x2)
  B.napis('dwa zatrzaski', T(2, 'zatrzaski') - 0.05, SP - 0.1)
  B.podpis('trzyma', H.ZATRZ(-1), str + 0.3, TK - 0.06, -40, 300, { poza: L2, tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('nie trzyma', H.ZATRZ(1), zly + 0.12, TK - 0.06, 40, 300, { poza: P2 })
  B.napis('drukarka stoi', T(2, 'drukarka') + 0.16, s3 - 0.06)
  warstwa(B, 0, T(2, 'zatrzaski'), SP + 0.6, L2, (t, c) => ZN.map((zn) => <Fala key={zn} t={t} c={c} p={H.ZATRZ(zn)} a={T(2, 'dwa') - 0.05} kol={ZOLTE} />))
  B.dz('klik', T(2, 'dwa'), 0.5)
  B.dz('szum', s2, 0.4)
  B.dz('wysun', SP + 0.1, 0.6)
  B.dz('klik', str + 0.3, 0.6)
  B.dz('uderzenie', zly + 0.18, 0.8)
  B.dz('wysun', TK + 0.1, 0.5)

  // ═════ 3. Dłonie na oba przednie rogi, nacisk naraz; kadr dzieli się i oba zatrzaski klikają w tej samej chwili ═════
  const poc = T(4, 'pociągnij')
  const zat = T(4, 'zatrzaski')
  const otw = T(4, 'otwórz')
  const s4 = S(4)
  const s5 = S(5)
  const N3: Nacisk = { od: T(3, 'przednich') - 0.05, str: T(3, 'naciśnij'), dot: T(3, 'oba') + 0.12, klik: T(3, 'dwa') + 0.02, doo: s4 + 0.1 }
  const SP3 = T(3, 'mają') - 0.3
  const SK = otw + 0.02 // połowy schodzą się w jeden obraz
  // zatrzask jednak nie trzyma (scena 4): prawy róg odskakuje
  const ods = T(4, 'klika') - 0.06
  const gora: Kl[] = [
    kl(s3 - 0.1, K.przod, { az: 0, el: 40, dm: 0.92, cel: [0, H.YG * 0.6, 2] }),
    kl(N3.str, K.przod, { az: 0, el: 36, dm: 0.8, cel: [0, H.YG * 0.68, 3] }),
    kl(SP3, K.przod, { az: 0, el: 32, dm: 0.78, cel: [0, H.YG * 0.68, 3] }),
  ]
  const koniec4: Kl[] = [kl(SK, K.przod, { az: 0, el: 22, dm: 1.0 })]
  const dalej: Kl[] = [kl(otw + 0.95, K.otwarta, { dm: H.t ? 1.24 : 1.16, cel: dod(K.otwarta.cel, [0, H.t ? 4.6 : 3.4, 0]) }), kl(s5 + 0.05, K.otwarta, { az: K.otwarta.az - 6, dm: H.t ? 1.2 : 1.12, cel: dod(K.otwarta.cel, [0, H.t ? 4.4 : 3.2, 0]) })]
  const strona = (zn: -1 | 1): Kl[] => [...gora, kl(N3.klik - 0.25, zatrz(zn, { d: 36, dy: H.t ? 2.1 : 1.6 })), kl(s4 + 0.2, zatrz(zn, { d: 34, dy: H.t ? 1.7 : 1.3 })), kl(poc, zatrz(zn, { az: 56, d: 32 })), kl(zat + 0.4, zatrz(zn, { az: 60, el: 16, d: 31 })), ...koniec4]

  // ═════ 5. (to samo ujęcie) rolka wyjeżdża do góry, widok z boku i wymiar ═════
  const wyj = T(5, 'sprawdź')
  const wym = T(5, 'dwanaście') - 0.1
  const wie = T(5, 'większa')
  const DZ: V3 = H.t ? [0, 13.4, 11] : [0, 12.6, 7]
  const GORA: V3 = [H.ROLKA[0], H.ROLKA[1] + DZ[1], H.ROLKA[2] + DZ[2]]
  const bokiem: Kl[] = [
    kl(wyj + 1.25, K.calosc, { az: -78, el: 7, d: H.t ? 72 : 68, cel: [0, GORA[1] - 1.6, GORA[2] - 2] }),
    kl(wie + 0.4, K.calosc, { az: -84, el: 6, d: H.t ? 64 : 61, cel: [0, GORA[1] - 0.6, GORA[2] - 1] }),
  ]
  const kL3 = [...strona(-1), ...dalej, ...bokiem]
  const kP3 = strona(1)
  const u3 = (t: number) => k(t, SP3, N3.klik - 0.3, IO) * (1 - k(t, zat + 0.42, SK, IO))
  const cL3 = (t: number) => wBok(lot(t, kL3), -0.25 * u3(t))
  const cP3 = (t: number) => wBok(lot(t, kP3), 0.25 * u3(t))
  const x3 = (t: number) => (t < SP3 || t >= SK ? 1920 : 960)
  /** ile odstaje prawy róg: ugina się pod strzałką, siada przy kliknięciu, w scenie 4 odskakuje */
  const g3 = (t: number) => (t < ods ? 1 - 0.55 * k(t, N3.dot, N3.dot + 0.12, OUT) - 0.45 * k(t, N3.klik - 0.07, N3.klik, IN) : k(t, ods, ods + 0.07, OUT) + 0.35 * drga(t, ods + 0.05, 8, 9))
  const kliki = (t: number) => k(t, N3.klik - 0.16, N3.klik - 0.05) * (1 - k(t, N3.klik - 0.04, N3.klik + 0.02, IN))
  const rol = (t: number) => ({ y: k(t, wyj + 0.1, wyj + 1.15, IOQ), z: k(t, wyj + 0.35, wyj + 1.2, IO) })
  const p3 = (cam: (t: number) => Kadr, czer = false): Poza => (d, t) => {
    const c = cam(t)
    d.barwiaca({})
    led(d, 'r', bl(t))
    const x = k(t, otw + 0.05, otw + 0.85, IOQ)
    pokrywa(d, x + 0.012 * drga(t, otw + 0.85, 5, 7), t < SP3 + 9 ? g3(t) * (1 - k(t, otw, otw + 0.12)) : 0)
    d.zatrzaskPociagnij(0.55 * kliki(t) + k(t, zat - 0.12, zat + 0.2, IO) * (1 - k(t, otw + 0.35, otw + 0.6)))
    const { y, z } = rol(t)
    if (t < wyj - 0.05) d.etykiety(etyk())
    else {
      d.prowadnice(SZER / 2 + 0.03 + 2.1 * k(t, wyj - 0.05, wyj + 0.25, IOQ))
      const w = lerp(0.5, -dlTor(H.typ, R_MAX) + 2.2, k(t, wyj - 0.05, wyj + 0.4, IOQ))
      d.etykiety(etyk({ wystaje: w, posuw: w - 0.5 }))
      przesunRolke(d, [0, DZ[1] * y + 0.12 * Math.sin((t - wyj) * 2.2) * y, DZ[2] * z])
    }
    return { kadr: c, ust: czer ? zalane(CZERW, c) : swiatlo(c) }
  }
  const [L3, P3] = [p3(cL3), p3(cP3)]
  B.ujecie({ od: s3, krag: { p: ROG, dl: 0.38 }, poza: L3 })
  B.ujecie({ od: SP3, doo: SK, poza: P3, sc: prawa(x3) })
  B.ujecie({ od: ods, doo: poc + 0.5, poza: p3(cP3, true), sc: kolo(cP3, H.ZATRZ(1), (t) => k(t, ods + 0.02, ods + 0.42, IO) * (1 - k(t, poc - 0.02, poc + 0.4, IO)), x3) })
  for (const zn of ZN) warstwa(B, 0, N3.od, SP3, L3, (t, c) => <Rog t={t} c={c} typ={H.typ} zn={zn} q={N3} />)
  for (const zn of ZN)
    warstwa(B, zn, SP3, N3.doo, zn < 0 ? L3 : P3, (t, c) => (
      <>
        <Rog t={t} c={c} typ={H.typ} zn={zn} q={N3} />
        <Fala t={t} c={c} p={H.ZATRZ(zn)} a={N3.klik} />
      </>
    ))
  kreska(B, SP3, SK, L3)
  B.napis('oba przednie rogi pokrywy', N3.od, N3.str - 0.12)
  B.napis('naciśnij jednocześnie', N3.str - 0.02, N3.klik - 0.16)
  B.napis('dwa kliknięcia', N3.klik + 0.04, s4 - 0.02)
  B.podpis('nie trzyma', H.ZATRZ(1), ods + 0.2, poc - 0.04, 40, 300, { poza: P3 })
  // strzałki przy zatrzaskach: do siebie, czyli do przodu drukarki
  for (const zn of ZN)
    warstwa(B, zn, poc, otw - 0.1, zn < 0 ? L3 : P3, (t, c) => {
      const [x, y, z] = H.ZATRZ(zn)
      const r = k(t, poc + 0.05, poc + 0.4, OUT)
      const j = 1.4 * k(t, zat - 0.12, zat + 0.2, IO)
      return <Strzalka c={c} a={[x + zn * 0.7, y, z + 1.6 + j]} b={[x + zn * 0.7, y, z + 1.6 + 4.4 * r + j]} w={0.95} kryc={r * (1 - k(t, otw - 0.3, otw - 0.12))} />
    })
  B.napis('zatrzaski do siebie', T(4, 'żółte') - 0.05, otw - 0.14)
  B.napis('otwórz pokrywę', otw, s5 - 0.02)
  B.dz('szum', s3, 0.4)
  B.dz('dotyk', N3.od + 0.05, 0.6)
  B.dz('uderzenie', N3.dot, 0.6)
  B.dz('wysun', SP3 + 0.1, 0.45)
  B.dz('klik', N3.klik, 1)
  B.dz('klik', N3.klik + 0.015, 0.9)
  B.dz('klik', ods, 0.5)
  B.dz('uderzenie', ods + 0.18, 0.7)
  B.dz('dzwignia', zat, 0.8)
  B.dz('pokrywa', otw + 0.15, 0.8)
  B.dz('wysun', wyj + 0.2, 0.6)

  // wymiar: linie pomocnicze od skrajnych punktów rolki i podpis na środku linii
  warstwa(B, 0, wym - 0.05, wie + 0.32, L3, (t, c) => {
    const o = 0.12 * Math.sin((t - wyj) * 2.2)
    const [gx, gy, gz] = [-SZER / 2, GORA[1] + o, GORA[2]]
    const yL = gy + R_MAX + 1.5
    const u = k(t, wym, wym + 0.5, IO)
    const pk = (zz: number, y: number) => naEkran(c, [gx, y, zz])
    const [a0, b0] = [gz - R_MAX, gz + R_MAX]
    const lin = (p: [number, number], q: [number, number], gr = 7) => (
      <>
        <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke="#FFFFFF" strokeWidth={gr + 7} strokeLinecap="round" />
        <line x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={TUSZ} strokeWidth={gr} strokeLinecap="round" />
      </>
    )
    const sr = (a0 + b0) / 2
    const koniecL = (zz: number, zn: number) => {
      const [x, y] = pk(zz, yL)
      const kier = Math.sign(x - pk(sr, yL)[0]) || zn
      return <path d={`M${x} ${y}l${-kier * 30} -15v30Z`} fill={TUSZ} stroke="#FFFFFF" strokeWidth={5} style={{ paintOrder: 'stroke' }} opacity={k(t, wym + 0.35, wym + 0.5)} />
    }
    return (
      <g opacity={1 - k(t, wie - 0.02, wie + 0.14)}>
        {[a0, b0].map((zz) => <React.Fragment key={zz}>{lin(pk(zz, gy), pk(zz, lerp(gy, yL + 0.5, k(t, wym - 0.05, wym + 0.25, IO))), 5)}</React.Fragment>)}
        {u > 0.01 && lin(pk(lerp(sr, a0, u), yL), pk(lerp(sr, b0, u), yL))}
        {koniecL(a0, -1)}
        {koniecL(b0, 1)}
      </g>
    )
  })
  B.N.push({
    od: wym + 0.1,
    doo: wie + 0.32,
    poza: L3,
    el: (t, c) => {
      const [x, y] = naEkran(c, [-SZER / 2, GORA[1] + 0.12 * Math.sin((t - wyj) * 2.2) + R_MAX + 1.5, GORA[2]])
      const we = k(t, wym + 0.1, wym + 0.32, OUT)
      return <div style={{ position: 'absolute', left: x, top: y - 78 + 18 * (1 - we), transform: 'translate(-50%,-50%)', opacity: we * (1 - k(t, wie - 0.02, wie + 0.14)), background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 62, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>najwyżej 12,7 cm</div>
    },
  })
  // obrys największej rolki, potem czerwony obrys za dużej
  const OBR = T(5, 'centymetra')
  const ZAD = wie - 0.42
  warstwa(B, 0, OBR, wie + 0.32, L3, (t, c) => {
    const o = 0.12 * Math.sin((t - wyj) * 2.2)
    const obrys = (R: number) => sciezka(Array.from({ length: 72 }, (_, i): [number, number] => { const a = (i / 72) * 2 * Math.PI; return naEkran(c, [-SZER / 2, GORA[1] + o + R * Math.cos(a), GORA[2] - R * Math.sin(a)]) }))
    const u = k(t, OBR, T(5, 'średnicy') + 0.1, IO)
    const w = k(t, ZAD, ZAD + 0.4, IOQ)
    const ost = 1 - k(t, wie + 0.05, wie + 0.2)
    return (
      <g opacity={ost} fill="none">
        <path d={obrys(R_MAX)} pathLength={1} stroke="#FFFFFF" strokeWidth={20} strokeDasharray={`${u} 1.2`} />
        <path d={obrys(R_MAX)} pathLength={1} stroke={ZOLTE} strokeWidth={12} strokeDasharray={`${u} 1.2`} />
        {w > 0.01 && <path d={obrys(lerp(R_MAX, R_ZA, w))} stroke={CZERW} strokeWidth={12} strokeDasharray="34 20" />}
      </g>
    )
  })
  B.dz('dotyk', ZAD + 0.1, 0.6)
  B.dz('wysun', wym + 0.1, 0.5)
  B.dz('klik', wym + 0.5, 0.6)

  // ═════ 5b. Za duża rolka: pokrywa opada na nią i zatrzymuje się w połowie drogi ═════
  const s6 = S(6)
  const STOP = T(5, 'pod') - 0.02
  const [dyZ, xZ] = H.t ? [3.5, 0.38] : [1.8, 0.245]
  const k5: Kl[] = [
    kl(wie - 0.1, K.calosc, { az: -76, el: 9, d: H.t ? 106 : 80, cel: [0, H.t ? 17.4 : 13.4, -1] }),
    kl(STOP, K.calosc, { az: -64, el: 11, d: H.t ? 104 : 73, cel: [0, H.t ? 16.4 : 11.2, -1] }),
    kl(s6 + 0.4, K.calosc, { az: -56, el: 12, d: H.t ? 100 : 69, cel: [0, H.t ? 16.2 : 10.6, -1] }),
  ]
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    d.barwiaca({})
    led(d, 'r', bl(t))
    d.prowadnice(SZER / 2 + 2.1)
    const w = -dlTor(H.typ, R_ZA) + 2.2
    d.etykiety(etyk({ R: R_ZA, wystaje: w, posuw: w }))
    przesunRolke(d, [0, dyZ, 0])
    const x = lerp(1, xZ, k(t, wie + 0.12, STOP, IN))
    pokrywa(d, x + 0.05 * Math.abs(drga(t, STOP, 3.2, 6)))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: wie, krag: { p: GORA, dl: 0.4 }, poza: p5 })
  B.napis('większa się nie mieści', T(5, 'nie') + 0.05, s6 - 0.06)
  B.dz('szum', wie, 0.4)
  B.dz('uderzenie', STOP, 0.9)
  B.dz('dotyk', STOP + 0.16, 0.5)

  // ═════ 6. Rolka między uchwytami, etykiety płasko („d”); rolka i taśma do końca na miejscach („t”) ═════
  const s7 = S(7)
  const uch = H.t ? T(6, 'rolka') + 0.12 : T(6, 'uchwytami')
  const DOC = H.t ? T(6, 'końca') : T(6, 'leżą') + 0.3 // druga czynność: taśma wskakuje na trzpienie albo etykiety kładą się płasko
  const zam = T(7, 'zamknij')
  const ZT = T(7, 'i') + 0.02
  const N7: Nacisk = { od: T(7, 'raz') - 0.05, str: T(7, 'dociśnij'), dot: T(7, 'oba'), klik: T(7, 'przednie') + 0.06, doo: S(8) + 0.16 }
  const k6: Kl[] = [
    kl(s6 - 0.1, K.rolka, { az: -26, el: 44, dm: 1.12, cel: [0, 10.2, 0] }),
    kl(uch + 0.15, K.rolka, { az: -20, el: 42, dm: 1.0, cel: [0, 10.2, 0] }),
    ...(H.t
      ? [kl(T(6, 'barwiąca') + 0.2, K.tasma, { az: 24, el: 8, dm: 0.96 }), kl(s7, K.tasma, { az: 18, el: 9, dm: 0.88 })]
      : [kl(DOC, K.rolka, { az: -50, el: 20, dm: 1.0, cel: [0, 10.4, 3] }), kl(s7, K.rolka, { az: -56, el: 18, dm: 0.95, cel: [0, 10.2, 3.4] })]),
    kl(ZT, K.przod, { az: -8, el: 24, dm: 1.0 }),
    kl(N7.dot, K.przod, { az: 0, el: 33, dm: 0.82, cel: [0, H.YG * 0.68, 2.6] }),
    kl(S(8) + 0.4, K.przod, { az: 2, el: 34, dm: 0.76, cel: [0, H.YG * 0.7, 2.8] }),
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    d.barwiaca({})
    // taśma barwiąca oparta o prawy trzpień, 5 mm od końca; w chwili DOC wskakuje na miejsce
    d.kalka.position.x = H.t ? 0.55 * (1 - k(t, DOC - 0.16, DOC, IN)) : 0
    d.prowadnice(SZER / 2 + 0.03 + 1.7 * (1 - k(t, uch - 0.42, uch, IOQ)))
    const u = H.t ? 0 : 1 - k(t, DOC - 0.42, DOC, IOQ)
    d.etykiety(etyk({ posuw: 0.2, tor: uniesTasme(u + 0.05 * Math.abs(drga(t, DOC, 4, 9)), 26) }))
    const x = 1 - k(t, zam, ZT, IOQ)
    const zamk = t >= ZT - 0.3 ? 1 - 0.5 * k(t, N7.dot, N7.dot + 0.1, OUT) - 0.5 * k(t, N7.klik - 0.07, N7.klik, IN) : 1
    pokrywa(d, x + 0.004 * Math.abs(drga(t, ZT, 9, 9)), zamk * k(t, zam, zam + 0.3))
    d.zatrzaskPociagnij(0.55 * k(t, N7.klik - 0.16, N7.klik - 0.05) * (1 - k(t, N7.klik - 0.04, N7.klik + 0.02, IN)))
    if (t < N7.klik) led(d, 'r', bl(t))
    else led(d, 'g', k(t, N7.klik + 0.04, N7.klik + 0.12))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s6, krag: { p: [0, H.ROLKA[1] + dyZ, H.ROLKA[2]], dl: 0.38 }, poza: p6 })
  // para strzałek: uchwyty dosuwają się do rolki z obu stron naraz
  warstwa(B, 0, uch - 0.75, uch + 0.4, p6, (t, c) =>
    ZN.map((zn) => {
      const x = SZER / 2 + 1.1 + 1.7 * (1 - k(t, uch - 0.42, uch, IOQ))
      const y = H.ROLKA[1] + 1.2
      return <Strzalka key={zn} c={c} a={[zn * (x + 4.4), y + 2.6, H.ROLKA[2]]} b={[zn * (x + 0.4), y + 0.6, H.ROLKA[2]]} w={1.05} kryc={k(t, uch - 0.75, uch - 0.55) * (1 - k(t, uch + 0.14, uch + 0.36))} />
    })
  )
  B.napis('rolka między uchwytami', H.t ? T(6, 'czy') : T(6, 'rolka') - 0.05, H.t ? T(6, 'taśma') + 0.1 : T(6, 'etykiety') - 0.12)
  if (H.t) {
    warstwa(B, 0, DOC - 0.7, DOC + 0.4, p6, (t, c) => {
      const o = 0.55 * (1 - k(t, DOC - 0.16, DOC, IN))
      return [H.TRZP.dol, H.TRZP.gora].map((p, i) => <Strzalka key={i} c={c} a={[3.6 + o, p[1], p[2] + 2]} b={[-3.6 + o, p[1], p[2] + 2]} w={0.9} kryc={k(t, DOC - 0.7, DOC - 0.5) * (1 - k(t, DOC + 0.12, DOC + 0.34))} />)
    })
    warstwa(B, 0, DOC, DOC + 0.8, p6, (t, c) => [H.TRZP.dol, H.TRZP.gora].map((p, i) => <Fala key={i} t={t} c={c} p={[-6.4, p[1], p[2]]} a={DOC} />))
    B.napis('taśma do końca na trzpieniach', T(6, 'siedzą') - 0.2, s7 - 0.02)
  } else B.napis('etykiety leżą płasko', T(6, 'etykiety') - 0.03, s7 - 0.02)
  warstwa(B, 0, N7.od, N7.doo, p6, (t, c) => (
    <>
      {ZN.map((zn) => <Rog key={zn} t={t} c={c} typ={H.typ} zn={zn} q={N7} />)}
      {ZN.map((zn) => <Fala key={`f${zn}`} t={t} c={c} p={H.ZATRZ(zn)} a={N7.klik} />)}
    </>
  ))
  B.napis('dociśnij oba rogi', N7.str, S(8) - 0.02)
  B.dz('szum', s6, 0.35)
  B.dz('nasun', uch - 0.05, 0.7)
  B.dz('klik', uch, 0.8)
  B.dz(H.t ? 'klik' : 'dotyk', DOC, 0.8)
  if (H.t) B.dz('klik', DOC + 0.02, 0.6)
  B.dz('pokrywa', ZT - 0.05, 0.7)
  B.dz('dotyk', N7.od + 0.05, 0.5)
  B.dz('uderzenie', N7.dot, 0.6)
  B.dz('klik', N7.klik, 1)
  B.dz('klik', N7.klik + 0.015, 0.9)

  // ═════ 8. Zielona dioda: zalanie i GOTOWE pół sekundy po starcie sceny (mocne wejście muzyki) ═════
  const s8 = S(8)
  const MOC = s8 + 0.5
  const s9 = S(9)
  const zgl = T(9, 'zgłoś')
  const zas = T(9, 'zatrzask')
  const czj = T(9, 'czujnik')
  const k8: Kl[] = [
    kl(s8 - 0.1, K.dioda, { dm: 0.72 }),
    kl(MOC - 0.16, K.dioda, { dm: 0.95 }),
    kl(MOC + 0.26, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 - 0.12, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 + 0.32, K.panel, { el: 46, dm: 1.0 }),
    kl(zas - 0.5, K.panel, { az: -6, el: 42, dm: 0.96 }),
    kl(zas + 0.25, zatrz(-1, { az: 44, el: 16, d: 38 })),
    kl(zgl + 0.4, zatrz(-1, { az: 50, el: 15, d: 33 })),
  ]
  const c8 = (t: number) => wBok(lot(t, k8), -0.24 * k(t, zas - 0.35, zas + 0.3, IO))
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = c8(t)
    const p = bieg(t, MOC + 0.1, s9 - 0.2, 7)
    d.barwiaca({ posuw: p })
    if (t > s9 + 0.02) led(d, 'r', bl(t, s9))
    else led(d, 'g')
    d.etykiety(etyk({ posuw: p, wystaje: Math.min(11.5, 0.4 + p), druk: 'druk' }))
    s8w(d, c, oknoSlowa(t, MOC - 0.08, s9 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  const p9: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(CZERW, c) } }
  B.ujecie({ od: s9, krag: { p: H.LED, dl: 0.32 }, poza: p9 })
  B.dz('lampka', s8 + 0.05, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s9 - MOC - 0.3 })
  B.dz('lampka', s9 + 0.04, 0.9)

  // ═════ 9. Kadr znów dzieli się na dwoje: z lewej zatrzask, z prawej schemat czujnika pokrywy ═════
  B.podpis('zatrzask', H.ZATRZ(-1), zas + 0.12, zgl - 0.14, -60, 300, { poza: p9 })
  B.N.push({ od: czj - 0.5, doo: zgl + 0.36, poza: p9, el: (t) => <Czujnik t={t} od={czj - 0.45} x={T(9, 'uszkodzony') - 0.1} doo={zgl + 0.36} zgl={zgl} /> })
  B.dz('wysun', czj - 0.3, 0.6)
  B.dz('klik', T(9, 'uszkodzony') - 0.05, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.ZATRZ(-1), reszta: (d) => d.barwiaca({}) })
  return q
}

/** prawa połowa kadru: schemat czujnika pokrywy (model go nie ma): sygnał nie dochodzi do drukarki */
const Czujnik: React.FC<{ t: number; od: number; x: number; doo: number; zgl: number }> = ({ t, od, x, zgl }) => {
  const we = k(t, od, od + 0.42, IOQ)
  const L = lerp(1920, 960, we) + 960 * k(t, zgl - 0.12, zgl + 0.2, IN)
  const zam = -56 * (1 - k(t, od + 0.42, od + 0.72, IOQ)) // pokrywa schematu opada na podstawę
  const jest = k(t, od + 0.7, od + 0.78)
  const syg = k(t, od + 0.74, od + 1.05, IO)
  const zly = k(t, x, x + 0.22, OUT)
  const kr = (g: number) => ({ stroke: TUSZ, strokeWidth: g, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })
  return (
    <div style={{ position: 'absolute', left: L, top: 0, width: 960, height: 1080, background: TLO, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 12, height: 1080, background: '#FFFFFF' }} />
      <svg width={960} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* pokrywa i podstawa w przekroju */}
        <path d="M210 560V704Q210 744 250 744H710Q750 744 750 704V560" fill="#FFFFFF" {...kr(12)} />
        <g transform={`translate(0 ${zam})`}>
          <path d="M210 538V382Q210 310 282 310H678Q750 310 750 382V538Z" fill="#FFFFFF" {...kr(12)} />
          <path d="M604 538V566" fill="none" {...kr(22)} />
        </g>
        {/* czujnik na podstawie, języczek jest na pokrywie */}
        <rect x={552} y={588} width={104} height={78} rx={14} fill={miesz(miesz('#C3CBD0', ZIEL, jest), '#C3CBD0', zly)} {...kr(10)} />
        {/* przewód do drukarki */}
        <path d="M552 627H392" fill="none" stroke={TUSZ} strokeOpacity={0.22} strokeWidth={14} strokeLinecap="round" />
        <path d="M552 627H392" pathLength={1} fill="none" stroke={ZIEL} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${syg} 2`} opacity={syg > 0.02 ? 1 - zly : 0} />
        <rect x={296} y={593} width={96} height={68} rx={12} fill={TUSZ} />
        {zly > 0.01 && (
          <g transform={`translate(604 627) scale(${zly})`} fill="none">
            <path d="M-58 -58L58 58M58 -58L-58 58" stroke="#FFFFFF" strokeWidth={40} />
            <path d="M-58 -58L58 58M58 -58L-58 58" stroke={CZERW} strokeWidth={24} />
          </g>
        )}
      </svg>
      <div style={{ position: 'absolute', left: 0, width: 960, top: 846, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1 }}>czujnik pokrywy</div>
      </div>
      <div style={{ position: 'absolute', left: 0, width: 960, top: 150, textAlign: 'center', fontSize: 34, fontWeight: 650, color: '#5B6B77' }}>schemat</div>
    </div>
  )
}

export const Zd220dOtwartaPokrywa = utworzFilm('ZD220d', otwarta)
export const Zd220tOtwartaPokrywa = utworzFilm('ZD220t', otwarta)
export const Zd230dOtwartaPokrywa = utworzFilm('ZD230d', otwarta)
export const Zd230tOtwartaPokrywa = utworzFilm('ZD230t', otwarta)
