import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { NacisnijBlokade, blokada, kamDioda, miejsceBlokady } from './ruchyA'
import { MIARY } from './miary'
import { poGorze } from './skorupa'
import type { Poza } from './Zasoby'
import type { Odm } from './odm'
import { ZIEL, ZOLTE, bl, bry, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, przesunRolke, dlTor, scenaKoncowa, swiatlo, uniesTasme, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Miga na czerwono, chociaż pokrywa jest zamknięta (GK420d, GK420t, GC420d, GC420t): głowica w pokrywie nie siedzi na miejscu.
// Motyw: para. Zatrzaski są dwa, więc kadr dzieli się na lewą i prawą stronę: każda połowa obrazu leci do swojego zatrzasku,
// a gdy obie strony robią to samo, połowy schodzą się z powrotem w jeden obraz. Na pokrywie parą są pierścienie i strzałki na obu przednich rogach.
// Zatrzask, który nie trzyma: prawy przód pokrywy odstaje o niecałe 4 mm (lekki przechył samej klapy, model bez zmian).
// Dioda według instrukcji Zebry: otwarta pokrywa = miga na czerwono. Rolka: najwyżej 12,7 cm średnicy.

type F = (t: number) => number
/** największa rolka z instrukcji i za duża (cm, promień) */
const R_MAX = 6.35
const R_ZA = 7.2

// ───────────────────────── klapa, która trzyma tylko z lewej ─────────────────────────

/**
 * Obrys podstawy tuż pod linią podziału, odczytany z bryły danej drukarki (każda z czterech ma inny): od prawego brzegu wylotu,
 * przez narożnik i bok, prawie do zawiasu; 4 mm w głąb obudowy. Punkty [x, z] w cm.
 */
const obrys = (d: DrukarkaFilm): [number, number][] => {
  const { S, Z } = d.b
  const linia = (z: number) => S((Z(0) - z) * 10) / 10 - 0.4
  const KR = 1.5
  const N = 112
  const R = new Array<number>(N).fill(0)
  d.g.updateMatrixWorld(true)
  const doG = d.g.matrixWorld.clone().invert()
  d.baza.traverse((o) => {
    const m = o as THREE.Mesh
    const P = m.isMesh ? m.geometry.getAttribute('position') : undefined
    if (!P || (m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) return
    const M = doG.clone().multiply(m.matrixWorld)
    const I = m.geometry.index
    const ile = I ? I.count : P.count
    const V = [0, 1, 2].map(() => new THREE.Vector3())
    for (let i = 0; i + 2 < ile; i += 3) {
      const f = V.map((v, j) => { v.fromBufferAttribute(P, I ? I.getX(i + j) : i + j).applyMatrix4(M); return v.y - linia(v.z) })
      const q: [number, number][] = []
      for (let j = 0; j < 3; j++) {
        const n = (j + 1) % 3
        if (f[j] > 0 === f[n] > 0) continue
        const u = f[j] / (f[j] - f[n])
        q.push([V[j].x + (V[n].x - V[j].x) * u, V[j].z + (V[n].z - V[j].z) * u])
      }
      if (q.length < 2) continue
      for (let j = 0; j <= 16; j++) {
        const [x, z] = [q[0][0] + ((q[1][0] - q[0][0]) * j) / 16, q[0][1] + ((q[1][1] - q[0][1]) * j) / 16]
        const nr = Math.floor((Math.atan2(x, z) * 180) / Math.PI / KR)
        if (x > 0 && nr < N) R[nr] = Math.max(R[nr], Math.hypot(x, z))
      }
    }
  })
  // zatrzask na podstawie wystaje poza bok: liczy się najmniejszy promień z sąsiedztwa
  const W: [number, number][] = []
  for (let i = 2; i < N - 2; i++) {
    const s = R.slice(i - 2, i + 3).filter((r) => r > 6)
    if (!s.length) continue
    const r = Math.min(...s) - 0.4
    const kat = ((i + 0.5) * KR * Math.PI) / 180
    if (r * Math.sin(kat) > 6.1) W.push([r * Math.sin(kat), r * Math.cos(kat)])
  }
  return W
}
const WROC = new WeakMap<DrukarkaFilm, THREE.Mesh>()
/** ciemne wnętrze za prawą i przednią krawędzią podziału, żeby w szparze nie prześwitywało tło za drukarką */
const zaslona = (d: DrukarkaFilm) => {
  const { S, Z } = d.b
  const L = obrys(d)
  const p: number[] = []
  const I: number[] = []
  L.forEach(([x, z], i) => {
    const y = S((Z(0) - z) * 10) / 10
    p.push(x, y - 0.6, z, x, y + 0.8, z)
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setIndex(I)
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#07080A', side: THREE.DoubleSide }))
  d.g.add(m)
  return m
}
/** x = otwarcie klapy 0..1, g = o ile odstaje prawy przedni róg (1 = kilka milimetrów, lewy zostaje na miejscu) */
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
  const kat = d.b.O.zaw.kat
  const L = MIARY[d.odm].WYL[2] - d.b.Z(d.b.O.zaw.o[0])
  const { X } = MIARY[d.odm]
  const h = (d.odm.endsWith('t') ? 0.62 : 0.42) * g // w wersji „t” rant podstawy zasłania część szpary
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

/** miejsce dłoni na pokrywie: x jako część połowy szerokości, zr w mm; obok nazwy modelu i diody */
const ROGI: Record<Odm, [number, number]> = { gkd: [0.69, 15], gkt: [0.66, 20], gcd: [0.73, 12], gct: [0.74, 19] }
/** przedni górny róg pokrywy i styczne do niej */
const rog = (o: Odm, zn: -1 | 1) => {
  const top = poGorze(bry(o))
  const q = top.s(top.sZr(ROGI[o][1]))
  return { p: [zn * MIARY[o].X * ROGI[o][0], q.p[1], q.p[0]] as V3, v: [0, -q.n[0], q.n[1]] as V3 }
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
const Rog: React.FC<{ t: number; c: Kadr; o: Odm; zn: -1 | 1; q: Nacisk }> = ({ t, c, o, zn, q }) => {
  const { p, v } = rog(o, zn)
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
  const ROG = rog(H.odm, 1).p
  /** kadr na zatrzask po stronie zn: bok i przedni róg pokrywy */
  const zatrz = (zn: -1 | 1, o: { az?: number; el?: number; d?: number; dy?: number } = {}) => {
    const [x, y, z] = H.ZATRZ(zn)
    return { az: zn * (o.az ?? 50), el: o.el ?? 14, d: (o.d ?? 35) * (H.t ? 1.3 : 1), cel: [x - zn * 1.2, y + (o.dy ?? 0.8) * (H.t ? 2.6 : 1), z + 1.2] as V3, fov: 26 }
  }
  /** szpara pod prawym zatrzaskiem */
  // szpara między zatrzaskiem a przednim narożnikiem
  const SZPARA: V3 = (([x, , z]) => [x - 0.35, bry(H.odm).S((bry(H.odm).Z(0) - z - 1.9) * 10) / 10 + 0.14, z + 1.9] as V3)(H.ZATRZ(1))
  const etyk = (o: Parameters<DrukarkaFilm['etykiety']>[0] = {}) => ({ wystaje: 0.5, druk: 'puste' as const, R: R_MAX, ...o })
  const gct = !H.gk && H.t // GC420t: pokrywę podpiera blokada

  // ═════ 1. Pokrywa opada, klika tylko jedna strona; dioda miga, czerwone zalanie, GŁOWICA OTWARTA; z prawej widać szparę ═════
  const ZAM = 0.5
  const ZAL = T(1, 'miga') - 0.2
  const zmk = T(1, 'jest')
  const nz = nazwaNaStart(B, ZAL, { gora: H.YG + 1.6, N: Math.min(1.4, ZAL - 0.9) })
  const s2 = S(2)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.52, kamDioda(H), { dm: 1.05 }),
    kl(ZAL + 0.02, kamDioda(H), { dm: 1.0 }),
    kl(ZAL + 0.46, K.przod, { el: 9, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(zmk - 0.1, K.przod, { az: -6, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
    kl(zmk + 0.72, zatrz(1, { az: 34, el: 11, d: 40 })),
    kl(s2 + 0.4, zatrz(1, { az: 38, el: 11, d: 36 })),
  ]
  const s1 = haslo({ tx: 'GŁOWICA OTWARTA', ref: lot(zmk - 0.4, k1, { dryf: 0 }), szer: 0.84 })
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

  // ═════ 2. Głowica jest w pokrywie; pokrywa opada, kadr dzieli się na dwie strony: lewa trzyma, prawa nie; drukarka stoi ═════
  const glo = T(2, 'głowica')
  const DOL: [number, number] = [T(2, 'pokrywie') + 0.3, T(2, 'dopóki') - 0.02] // pokrywa opada
  const SP = DOL[1] - 0.02
  const zly = T(2, 'nie') - 0.1
  const TK = T(2, 'nie', 2) - 0.12
  const s3 = S(3)
  const pocz2 = [
    kl(s2 - 0.1, K.glowica, { az: 14, el: 8, dm: 1.75 }),
    kl(DOL[0], K.glowica, { az: 6, el: 6, dm: 1.35 }),
    kl(SP, K.przod, { az: 0, el: 15, dm: 0.98, cel: [0, H.YG * 0.52, 2] }),
  ]
  const kL2: Kl[] = [...pocz2, kl(SP + 0.55, zatrz(-1)), kl(TK + 0.5, zatrz(-1, { d: 32 }))]
  const kP2: Kl[] = [...pocz2, kl(SP + 0.55, zatrz(1)), kl(TK, zatrz(1, { d: 31 })), kl(TK + 0.62, K.przod, { az: 20, el: 32, dm: 1.04, cel: [0, H.YG * 0.72, 1] }), kl(s3 + 0.4, K.przod, { az: 16, el: 33, dm: 0.99, cel: [0, H.YG * 0.72, 1] })]
  const u2 = (t: number) => k(t, SP, SP + 0.5, IO)
  const cL2 = (t: number) => wBok(lot(t, kL2), -0.25 * u2(t))
  const cP2 = (t: number) => wBok(lot(t, kP2), 0.25 * u2(t) * (1 - k(t, TK, TK + 0.5, IO)))
  const x2 = (t: number) => (t < SP ? 1920 : 960 * (1 - k(t, TK, TK + 0.42, IO)))
  const p2 = (cam: (t: number) => Kadr, czer = false): Poza => (d, t) => {
    const c = cam(t)
    led(d, 'r', bl(t))
    d.barwiaca({})
    d.etykiety(etyk())
    pokrywa(d, 1 - k(t, DOL[0], DOL[1], IOQ) + 0.004 * Math.abs(drga(t, DOL[1], 9, 9)), k(t, DOL[0], DOL[0] + 0.3))
    return { kadr: c, ust: czer ? zalane(CZERW, c) : swiatlo(c) }
  }
  const [L2, P2] = [p2(cL2), p2(cP2)]
  B.ujecie({ od: s2, krag: { p: SZPARA, dl: 0.38 }, poza: L2 })
  B.ujecie({ od: SP, doo: s3 + 0.5, poza: P2, sc: prawa(x2) })
  B.ujecie({ od: zly, doo: s3 + 0.5, poza: p2(cP2, true), sc: kolo(cP2, H.ZATRZ(1), (t) => k(t, zly, zly + 0.44, IO), x2) })
  kreska(B, SP, TK + 0.4, L2, x2)
  B.podpis('głowica', H.GLOW, glo - 0.05, DOL[0] - 0.06, 300, 170)
  B.podpis('trzyma', H.ZATRZ(-1), SP + 0.5, TK - 0.06, -40, 300, { poza: L2, tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('nie trzyma', H.ZATRZ(1), zly + 0.12, TK - 0.06, 40, 300, { poza: P2 })
  B.napis('drukarka nie ruszy', TK + 0.2, s3 - 0.06)
  B.dz('dotyk', glo, 0.6)
  B.dz('szum', s2, 0.4)
  B.dz('pokrywa', DOL[1] - 0.05, 0.7)
  B.dz('klik', DOL[1] + 0.02, 0.6)
  B.dz('uderzenie', zly + 0.18, 0.8)
  B.dz('wysun', TK + 0.1, 0.5)

  // ═════ 3. Dłonie po obu stronach pokrywy, nacisk naraz; kadr dzieli się i oba zatrzaski klikają w tej samej chwili ═════
  const poc = T(4, 'pociągnij')
  const zat = T(4, 'zatrzaski')
  const otw = T(4, 'otwórz')
  const uwa = T(4, 'uważaj')
  const gor = T(4, 'gorąca')
  const s4 = S(4)
  const s5 = S(5)
  const N3: Nacisk = { od: T(3, 'pokrywie') - 0.05, str: T(3, 'naciśnij') - 0.2, dot: T(3, 'naciśnij') + 0.3, klik: T(3, 'dwa') + 0.02, doo: s4 + 0.1 }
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
  const dalej: Kl[] = [
    kl(otw + 0.8, K.otwarta, { dm: 1.06 }),
    kl(uwa + 0.7, K.glowica, { dm: 1.2 }),
    kl(s5 - 0.1, K.glowica, { az: -22, el: K.glowica.el + 1, dm: 1.08 }),
  ]
  const strona = (zn: -1 | 1): Kl[] => [...gora, kl(N3.klik - 0.25, zatrz(zn, { d: 36, dy: H.t ? 2.1 : 1.6 })), kl(s4 + 0.2, zatrz(zn, { d: 34, dy: H.t ? 1.7 : 1.3 })), kl(poc, zatrz(zn, { az: 56, d: 32 })), kl(zat + 0.35, zatrz(zn, { az: 60, el: 16, d: 31 })), ...koniec4]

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
  const u3 = (t: number) => k(t, SP3, N3.klik - 0.3, IO) * (1 - k(t, zat + 0.36, SK, IO))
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
    pokrywa(d, x + 0.012 * drga(t, otw + 0.85, 5, 7), g3(t) * (1 - k(t, otw, otw + 0.12)))
    d.zatrzaskPociagnij(0.55 * kliki(t) + k(t, zat - 0.12, zat + 0.2, IO) * (1 - k(t, otw + 0.35, otw + 0.6)))
    // ostrzeżenie: linia grzejna rozżarza się i gaśnie, zanim rolka wyjedzie
    d.zar(k(t, uwa + 0.35, gor, IO) * (0.88 + 0.12 * Math.sin(t * 7)) * (1 - k(t, s5 - 0.15, wyj + 0.35, IO)))
    const { y, z } = rol(t)
    if (t < wyj - 0.05) d.etykiety(etyk())
    else {
      d.prowadnice(SZER / 2 + 0.03 + 2.1 * k(t, wyj - 0.05, wyj + 0.25, IOQ))
      const w = lerp(0.5, -dlTor(H.odm, R_MAX) + 2.2, k(t, wyj - 0.05, wyj + 0.4, IOQ))
      d.etykiety(etyk({ wystaje: w, posuw: w - 0.5 }))
      przesunRolke(d, [0, DZ[1] * y + 0.12 * Math.sin((t - wyj) * 2.2) * y, DZ[2] * z])
    }
    return { kadr: c, ust: czer ? zalane(CZERW, c) : swiatlo(c) }
  }
  const [L3, P3] = [p3(cL3), p3(cP3)]
  B.ujecie({ od: s3, krag: { p: ROG, dl: 0.38 }, poza: L3 })
  B.ujecie({ od: SP3, doo: SK, poza: P3, sc: prawa(x3) })
  B.ujecie({ od: ods, doo: poc + 0.5, poza: p3(cP3, true), sc: kolo(cP3, H.ZATRZ(1), (t) => k(t, ods + 0.02, ods + 0.42, IO) * (1 - k(t, poc - 0.02, poc + 0.4, IO)), x3) })
  for (const zn of ZN) warstwa(B, 0, N3.od, SP3, L3, (t, c) => <Rog t={t} c={c} o={H.odm} zn={zn} q={N3} />)
  for (const zn of ZN)
    warstwa(B, zn, SP3, N3.doo, zn < 0 ? L3 : P3, (t, c) => (
      <>
        <Rog t={t} c={c} o={H.odm} zn={zn} q={N3} />
        <Fala t={t} c={c} p={H.ZATRZ(zn)} a={N3.klik} />
      </>
    ))
  kreska(B, SP3, SK, L3)
  B.napis('dłonie po obu stronach', N3.od, N3.str - 0.02)
  B.napis('naciśnij jednocześnie', N3.str + 0.1, N3.klik - 0.16)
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
  B.napis('oba zatrzaski do siebie', T(4, 'siebie') - 0.3, otw - 0.14)
  B.napis('otwórz pokrywę', otw, uwa - 0.04)
  B.napis('głowica może być gorąca', T(4, 'głowica') - 0.08, s5 - 0.02)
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
  B.dz('prad', uwa + 0.6, 0.5)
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
    const w = -dlTor(H.odm, R_ZA) + 2.2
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

  // ═════ 6. „d”: rolka między uchwytami, etykiety płasko; „t”: taśma i pusta gilza do końca na trzpieniach. 7. Pokrywa i docisk z obu stron ═════
  const s7 = S(7)
  const s8 = S(8)
  const uch = H.t ? s6 - 1 : T(6, 'uchwytami')
  const DOC = H.t ? T(6, 'końca') : T(6, 'leżą') + 0.3 // taśma wskakuje na trzpienie albo etykiety kładą się płasko
  const zam = gct ? T(7, 'opuść') : T(7, 'zamknij')
  const ZT = zam + 0.8
  // GC420t: najpierw naciśnięcie blokady, która podpiera pokrywę
  const BLOK = gct ? miejsceBlokady(H) : undefined
  const BL = gct ? T(7, 'blokadę') + 0.1 : 0
  const N7: Nacisk = { od: T(7, 'jeszcze') - 0.05, str: T(7, 'dociśnij') - 0.05, dot: T(7, 'obu') - 0.2, klik: T(7, 'stron') + 0.08, doo: s8 + 0.16 }
  // taśma i pusta gilza: w GC420t rolka z taśmą jest w głębi, a gilza z przodu; w GK420t rolka na dole, gilza u góry za głowicą
  const TA = gct
    ? { el: 38, cel: [0, 25.4, -4.2] as V3, dol: [0, 1.6, 0.7] as V3, gora: [0, 0.9, 1.5] as V3, pd: [330, -150], pg: [330, 170] }
    : { el: 30, cel: [0, 24.4, -8] as V3, dol: [0, 0.8, 1.8] as V3, gora: [0, 1.5, 0.5] as V3, pd: [330, 150], pg: [330, -120] }
  const NAT = ([['dol', TA.dol], ['gora', TA.gora]] as const).map(([n, q]) => H.TRZP[n].map((v, i) => v + q[i]) as V3)
  const k6: Kl[] = [
    ...(H.t
      ? [kl(s6 - 0.1, K.tasma, { az: 40, el: TA.el - 6, dm: 1.12, cel: TA.cel }), kl(T(6, 'barwiąca') + 0.2, K.tasma, { az: 28, el: TA.el, dm: 0.92, cel: TA.cel }), kl(s7 - 0.1, K.tasma, { az: 18, el: TA.el, dm: 0.84, cel: TA.cel })]
      : [kl(s6 - 0.1, K.rolka, { az: -26, el: 44, dm: 1.12, cel: [0, 10.2, 0] }), kl(uch + 0.15, K.rolka, { az: -20, el: 42, dm: 1.0, cel: [0, 10.2, 0] }), kl(DOC, K.rolka, { az: -50, el: 20, dm: 1.0, cel: [0, 10.4, 3] }), kl(s7 - 0.1, K.rolka, { az: -56, el: 18, dm: 0.95, cel: [0, 10.2, 3.4] })]),
    ...(BLOK ? [{ t: BL - 0.05, az: 52, el: 30, d: 44, cel: BLOK, fov: 26 }, { t: BL + 0.8, az: 46, el: 29, d: 42, cel: BLOK, fov: 26 }] : gct ? [kl(zam - 0.2, K.otwarta, { az: 34, el: 30, dm: 0.92 })] : []),
    kl(ZT, K.przod, { az: -8, el: 24, dm: 1.0 }),
    kl(N7.dot, K.przod, { az: 0, el: 33, dm: 0.82, cel: [0, H.YG * 0.68, 2.6] }),
    kl(s8 + 0.4, K.przod, { az: 2, el: 34, dm: 0.76, cel: [0, H.YG * 0.7, 2.8] }),
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    d.barwiaca({})
    // taśma i gilza oparte o prawe trzpienie, 5 mm od końca; w chwili DOC wskakują na miejsce
    d.kalka.position.x = H.t ? 0.55 * (1 - k(t, DOC - 0.16, DOC, IN)) : 0
    d.prowadnice(SZER / 2 + 0.03 + 1.7 * (1 - k(t, uch - 0.42, uch, IOQ)))
    const u = H.t ? 0 : 1 - k(t, DOC - 0.42, DOC, IOQ)
    d.etykiety(etyk({ posuw: 0.2, tor: H.t ? undefined : uniesTasme(u + 0.05 * Math.abs(drga(t, DOC, 4, 9)), 26) }))
    const x = 1 - k(t, zam, ZT, IOQ)
    if (gct) blokada(d, k(t, BL - 0.1, BL + 0.12, IO))
    const zamk = t >= ZT - 0.3 ? 1 - 0.5 * k(t, N7.dot, N7.dot + 0.1, OUT) - 0.5 * k(t, N7.klik - 0.07, N7.klik, IN) : 1
    pokrywa(d, x + 0.004 * Math.abs(drga(t, ZT, 9, 9)), zamk * k(t, zam, zam + 0.3))
    d.zatrzaskPociagnij(0.55 * k(t, N7.klik - 0.16, N7.klik - 0.05) * (1 - k(t, N7.klik - 0.04, N7.klik + 0.02, IN)))
    led(d, 'r', bl(t))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s6, krag: { p: [0, H.ROLKA[1] + dyZ, H.ROLKA[2]], dl: 0.38 }, poza: p6 })
  if (H.t) {
    B.podpis('taśma barwiąca', [2.4, NAT[0][1], NAT[0][2]], T(6, 'taśma') - 0.05, DOC - 0.72, TA.pd[0], TA.pd[1])
    B.podpis('pusta gilza', [2.4, NAT[1][1], NAT[1][2]], T(6, 'pusta') - 0.05, DOC - 0.72, TA.pg[0], TA.pg[1])
    warstwa(B, 0, DOC - 0.7, DOC + 0.4, p6, (t, c) => {
      const o = 0.55 * (1 - k(t, DOC - 0.16, DOC, IN))
      return NAT.map((p, i) => <Strzalka key={i} c={c} a={[3.6 + o, p[1] + 0.1, p[2]]} b={[-3.6 + o, p[1] + 0.1, p[2]]} w={0.8} kryc={k(t, DOC - 0.7, DOC - 0.5) * (1 - k(t, DOC + 0.12, DOC + 0.34))} />)
    })
    warstwa(B, 0, DOC, DOC + 0.8, p6, (t, c) => [H.TRZP.dol, H.TRZP.gora].map((p, i) => <Fala key={i} t={t} c={c} p={[-6.4, p[1], p[2]]} a={DOC} />))
    B.napis('do końca na trzpieniach', T(6, 'siedzą') - 0.05, s7 - 0.02)
  } else {
    // para strzałek: uchwyty dosuwają się do rolki z obu stron naraz
    warstwa(B, 0, uch - 0.75, uch + 0.4, p6, (t, c) =>
      ZN.map((zn) => {
        const x = SZER / 2 + 1.1 + 1.7 * (1 - k(t, uch - 0.42, uch, IOQ))
        const y = H.ROLKA[1] + 1.2
        return <Strzalka key={zn} c={c} a={[zn * (x + 4.4), y + 2.6, H.ROLKA[2]]} b={[zn * (x + 0.4), y + 0.6, H.ROLKA[2]]} w={1.05} kryc={k(t, uch - 0.75, uch - 0.55) * (1 - k(t, uch + 0.14, uch + 0.36))} />
      })
    )
    B.napis('rolka między uchwytami', T(6, 'rolka') - 0.05, T(6, 'etykiety') - 0.12)
    B.napis('etykiety leżą płasko', T(6, 'etykiety') - 0.03, s7 - 0.02)
    B.dz('nasun', uch - 0.05, 0.7)
    B.dz('klik', uch, 0.8)
  }
  warstwa(B, 0, N7.od, N7.doo, p6, (t, c) => (
    <>
      {ZN.map((zn) => <Rog key={zn} t={t} c={c} o={H.odm} zn={zn} q={N7} />)}
      {ZN.map((zn) => <Fala key={`f${zn}`} t={t} c={c} p={H.ZATRZ(zn)} a={N7.klik} />)}
    </>
  ))
  if (BLOK) {
    B.podpis('blokada', BLOK, BL - 0.2, zam - 0.02, 260, -170)
    B.N.push({ od: BL - 0.4, doo: BL + 0.9, poza: p6, el: (t, c) => <NacisnijBlokade t={t} a={BL} doo={BL + 0.9} kadr={c} p={BLOK} /> })
    B.dz('klik', BL, 0.9)
  }
  B.napis('dociśnij z obu stron', N7.str, s8 - 0.02)
  B.dz('szum', s6, 0.35)
  B.dz(H.t ? 'klik' : 'dotyk', DOC, 0.8)
  if (H.t) B.dz('klik', DOC + 0.02, 0.6)
  B.dz('pokrywa', ZT - 0.05, 0.7)
  B.dz('dotyk', N7.od + 0.05, 0.5)
  B.dz('uderzenie', N7.dot, 0.6)
  B.dz('klik', N7.klik, 1)
  B.dz('klik', N7.klik + 0.015, 0.9)

  // ═════ 8. Jedno naciśnięcie przycisku, etykieta wychodzi; zielona dioda, zalanie i GOTOWE ═════
  const NA = T(8, 'raz') + 0.05
  const MOC = T(8, 'świeci') + 0.1
  const s9 = S(9)
  const zgl = T(9, 'zgłoś')
  const zas = T(9, 'zatrzask')
  const czj = T(9, 'czujnik')
  const k8: Kl[] = [
    kl(s8 - 0.1, K.panel, { az: 10, el: 50, dm: 1.05 }),
    kl(NA, K.panel, { az: 2, el: 52, dm: 0.84 }),
    kl(NA + 0.75, K.przod, { az: -6, el: 38, dm: 0.84, cel: [0, H.YG * 0.6, 3.5] }),
    kl(MOC - 0.3, kamDioda(H), { dm: 1.5 }),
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
    const p1 = SKOK * k(t, NA + 0.14, NA + 0.64, IO)
    const p = p1 + bieg(t, MOC + 0.1, s9 - 0.2, 7)
    d.barwiaca({ posuw: p })
    d.wcisnij('feed', wcis(t, NA))
    if (t > s9 + 0.02) led(d, 'r', bl(t, s9))
    else if (t < NA + 0.12) led(d, 'r', bl(t))
    else led(d, 'g', k(t, NA + 0.12, NA + 0.22))
    d.etykiety(etyk({ posuw: p, wystaje: Math.min(11.5, 0.4 + p), druk: t < MOC - 0.1 ? 'puste' : 'druk' }))
    s8w(d, c, oknoSlowa(t, MOC - 0.02, s9 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  const p9: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(CZERW, c) } }
  B.ujecie({ od: s9, krag: { p: H.LED, dl: 0.32 }, poza: p9 })
  B.napis('jedno naciśnięcie', T(8, 'naciśnij') - 0.05, T(8, 'dioda') - 0.1)
  B.dz('klik', NA, 0.9)
  B.dz('druk', NA + 0.14, 0.4, { dl: 0.5 })
  B.dz('lampka', NA + 0.16, 0.7)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s9 - MOC - 0.3 })
  B.dz('lampka', s9 + 0.04, 0.9)

  // ═════ 9. Kadr znów dzieli się na dwoje: z lewej zatrzask, z prawej schemat czujnika pokrywy ═════
  B.podpis('zatrzask', H.ZATRZ(-1), zas + 0.12, zgl - 0.14, -60, 300, { poza: p9 })
  B.N.push({ od: czj - 0.5, doo: zgl + 0.36, poza: p9, el: (t) => <Czujnik t={t} od={czj - 0.45} x={T(9, 'uszkodzony') - 0.1} doo={zgl + 0.36} zgl={zgl} /> })
  B.dz('wysun', czj - 0.3, 0.6)
  B.dz('klik', T(9, 'uszkodzony') - 0.05, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED, reszta: (d) => d.barwiaca({}) })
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

export const Gk420dOtwartaGlowica = utworzFilm('GK420d', otwarta)
export const Gk420tOtwartaGlowica = utworzFilm('GK420t', otwarta)
export const Gc420dOtwartaGlowica = utworzFilm('GC420d', otwarta)
export const Gc420tOtwartaGlowica = utworzFilm('GC420t', otwarta)
