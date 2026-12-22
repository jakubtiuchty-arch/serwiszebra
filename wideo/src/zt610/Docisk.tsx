import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { DROGA, ET_X, GL_KAT, GL_OS, PRET, SCIANA, SKOK, SZER_W, WAL, WN, tor, type Drukarka } from './model'
import { M, ZIEL, ZOLTE, azK, cien, haslo, miesz, oknoSlowa, otwarta, panel, samaGlowica, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import { ALERTY } from './ekrany'
import { DN0, GD, GR, SK_V, dociski, yNakr, zuzycie } from './dociski'

// „Etykiety uciekają na bok albo druk jest jaśniejszy z jednej strony” na ZT610 i ZT620: dwa dociski głowicy.
// Motyw: waga. Kadr przechyla się jak szala. Strona, w którą zjeżdżają etykiety, jest niżej; strona z bladym drukiem jest wyżej.
// Dokręcenie docisku po stronie, która jest w górze, wraca do poziomu. Ta jedna zasada zgadza się z całą tabelą w instrukcji Zebry:
// w lewo → zewnętrzny, w prawo → wewnętrzny, jaśniej z lewej → wewnętrzny, jaśniej z prawej → zewnętrzny.
// „Lewa” strona to dla osoby stojącej przed drukarką strona przy ściance komory (małe x): tam siedzi docisk wewnętrzny.
// Obrót nakrętek pokazują strzałki 3D w układzie docisków (zasłania je trzpień): „w prawo” to ruch wskazówek zegara, patrząc z góry.

// ───────────── waga: przechył kadru, etykiety, strzałki ─────────────

/** przechył kadru w stopniach: st > 0 = lewa strona niżej, st < 0 = prawa strona niżej */
const waga = (c: Kadr, st: number): Kadr => {
  const a = azK(c)
  const r = (st * Math.PI) / 180
  return { ...c, gora: [Math.sin(r) * Math.cos(a), Math.cos(r), -Math.sin(r) * Math.sin(a)] }
}
/** tło żółknie razem z przechyłem i jaśnieje, gdy wraca poziom */
const tloWagi = (st: number) => miesz(TLO, '#F2DCA0', Math.min(1, Math.abs(st) / 5))
/** wartość, która w kolejnych chwilach przeskakuje na następną */
const schodki = (t: number, v0: number, K: [number, number][], dl = 0.34) => K.reduce((v, [a, b]) => lerp(v, b, k(t, a, a + dl, IO)), v0)
/** kolejne etykiety: każda to skok o jedną podziałkę w chwili a */
const skoki = (t: number, A: number[], dl = 0.36) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)
/** pas zbacza tym bardziej, im dalej od rolki: b = o ile cm na krawędzi odrywania */
const skos = (b: number) => (s: number) => b * Math.max(0, 1 + s / DROGA) ** 1.7
/** punkt (w świecie) na torze etykiet: s = cm od krawędzi odrywania, x = współrzędna w poprzek */
const naEt = (s: number, x: number, ug = 0.8): V3 => {
  const [z, y] = tor(s, ug)
  return M(x, y, z)
}
/** punkt (w świecie) podany względem belki docisków, która unosi się razem z głowicą (dz 0..1) */
const naPrecie = (x: number, y: number, z: number, dz = 0): V3 => {
  const a = -GL_KAT * dz
  const [Y, Z] = [y + PRET[1] - GL_OS[1], z + PRET[0] - GL_OS[0]]
  return M(x, GL_OS[1] + Y * Math.cos(a) - Z * Math.sin(a), GL_OS[0] + Y * Math.sin(a) + Z * Math.cos(a))
}
/** linia na torze etykiet: tu powinna iść ich krawędź (s0..s1 = odcinek toru) */
const linia = (d: Drukarka, i: number, s0: number, s1: number, x: number, kol: string, ug: number, gr: number) => {
  if (s1 - s0 < 0.05 || gr < 0.004) return
  const n = 70
  d.dod.wstega(
    i,
    Array.from({ length: n + 1 }, (_, j) => {
      const s = lerp(s0, s1, j / n)
      const [z, y] = tor(s, ug)
      const [z2, y2] = tor(s + 0.05, ug)
      const L = Math.hypot(z2 - z, y2 - y) || 1
      return [z - (0.07 * (y2 - y)) / L + WN.z, y + (0.07 * (z2 - z)) / L + WN.y] as [number, number]
    }),
    x - gr / 2,
    gr,
    kol
  )
}

// ───────────── strzałki 3D wokół nakrętek i uchwyty: siedzą w grupie docisków, więc unoszą się z głowicą i chowają się za trzpieniem ─────────────

const SEG = 160
const PRO = 12
type Luk3 = { g: THREE.Group; rura: THREE.Mesh[]; grot: THREE.Group; kula: THREE.Group; kol: THREE.MeshBasicMaterial; f: (u: number) => number; R: number }
const LUKI = new WeakMap<Drukarka, { luki: Map<string, Luk3>; chw: Map<string, THREE.Group> }>()
const znaki = (d: Drukarka) => {
  let w = LUKI.get(d)
  if (!w) {
    const n = { luki: new Map<string, Luk3>(), chw: new Map<string, THREE.Group>() }
    LUKI.set(d, (w = n))
    d.poZeruj.push(() => {
      for (const l of n.luki.values()) l.g.visible = false
      for (const g of n.chw.values()) g.visible = false
    })
  }
  return w
}
const bialyM = new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.BackSide })
/** bryła w kolorze i jej większa biała kopia od środka = obwódka */
const zObw = (r: THREE.Object3D, a: THREE.BufferGeometry, b: THREE.BufferGeometry, m: THREE.Material) => {
  const s = [new THREE.Mesh(a, m), new THREE.Mesh(b, bialyM)]
  for (const x of s) {
    x.frustumCulled = false
    r.add(x)
  }
  return s
}
const nowyLuk = (d: Drukarka, prawo: boolean, R: number, gr: number): Luk3 => {
  const g = new THREE.Group()
  d.przel.add(g)
  const kol = new THREE.MeshBasicMaterial({ color: ZIEL })
  // kąt 0 = przód nakrętki, 90° = prawa strona; w prawo (patrząc z góry) = kąt maleje: tyłem w prawo, przodem w lewo
  const [f0, f1] = (prawo ? [212, -38] : [-212, 38]).map((x) => (x * Math.PI) / 180)
  const f = (u: number) => lerp(f0, f1, u)
  const kr = new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3())
  kr.getPoint = (u, o = new THREE.Vector3()) => o.set(R * Math.sin(f(u)), 0, R * Math.cos(f(u)))
  kr.getPointAt = kr.getPoint
  kr.getTangentAt = kr.getTangent = (u, o = new THREE.Vector3()) => o.set(Math.cos(f(u)), 0, -Math.sin(f(u))).multiplyScalar(Math.sign(f1 - f0))
  const ob = gr * 0.62
  const rura = zObw(g, new THREE.TubeGeometry(kr, SEG, gr, PRO), new THREE.TubeGeometry(kr, SEG, gr + ob, PRO), kol)
  const kula = new THREE.Group()
  zObw(kula, new THREE.SphereGeometry(gr, 20, 14), new THREE.SphereGeometry(gr + ob, 20, 14), kol)
  // grot: stożek wzdłuż +z
  const grot = new THREE.Group()
  const stoz = (r: number, h: number, z: number) => new THREE.ConeGeometry(r, h, 36).rotateX(Math.PI / 2).translate(0, 0, z)
  zObw(grot, stoz(gr * 2.7, gr * 5.2, gr * 1.9), stoz(gr * 2.7 + ob * 1.75, gr * 5.2 + ob * 3.3, gr * 1.9 + ob * 0.55), kol)
  g.add(kula, grot)
  return { g, rura, grot, kula, kol, f, R }
}
type OpLuk = { x: number; y: number; prawo: boolean; kol?: string; R?: number; gr?: number; nr?: number }
/** strzałka dookoła nakrętki od chwili od do doo: rośnie, krąży razem z nakrętką i ucieka za grotem; x, y względem belki docisków */
const luk3 = (d: Drukarka, t: number, od: number, doo: number, { x, y, prawo, kol = ZIEL, R = 1.4, gr = 0.13, nr = 0 }: OpLuk) => {
  if (t <= od || t >= doo + 0.26) return
  const w = znaki(d)
  const kl = `${nr}|${prawo}|${R}|${gr}`
  let l = w.luki.get(kl)
  if (!l) w.luki.set(kl, (l = nowyLuk(d, prawo, R, gr)))
  const u = k(t, od, od + 0.4, OUT)
  const v = k(t, doo, doo + 0.26, IN)
  l.g.visible = v < 0.98
  l.g.position.set(x, PRET[1] + y, PRET[0])
  l.g.rotation.y = (prawo ? -1 : 1) * 0.62 * k(t, od, doo + 0.26, (q) => q) + (prawo ? 0.31 : -0.31)
  l.kol.color.set(kol)
  const [a, b] = [Math.floor(v * SEG), Math.floor(u * SEG)]
  for (const r of l.rura) r.geometry.setDrawRange(a * PRO * 6, Math.max(0, b - a) * PRO * 6)
  const pol = (o: THREE.Object3D, q: number) => o.position.set(l!.R * Math.sin(l!.f(q)), 0, l!.R * Math.cos(l!.f(q)))
  pol(l.kula, a / SEG)
  pol(l.grot, b / SEG)
  l.grot.rotation.y = l.f(b / SEG) + (prawo ? -Math.PI / 2 : Math.PI / 2)
  l.grot.scale.setScalar(Math.max(0.001, k(t, od, od + 0.12) * (1 - k(v, 0.8, 1))))
}
/** dwa groty z boków przytrzymują nakrętkę; odl = odległość czubków od osi (cm) */
const chwyt = (d: Drukarka, x: number, y: number, odl: number, sk: number, kol = TUSZ) => {
  if (sk < 0.01) return
  const w = znaki(d)
  let g = w.chw.get('a')
  if (!g) {
    g = new THREE.Group()
    const m = new THREE.MeshBasicMaterial({ color: kol })
    for (const zn of [-1, 1]) {
      const h = new THREE.Group()
      // czubek w początku układu, patrzy w stronę osi nakrętki
      const zest = (o: number) => {
        const st = new THREE.ConeGeometry(0.26 + o * 1.5, 0.46 + o * 2.4, 36).rotateZ((zn * Math.PI) / 2).translate(zn * (0.23 - o * 0.1), 0, 0)
        return st
      }
      zObw(h, zest(0), zest(0.06), m)
      const tr = (o: number) => new THREE.CylinderGeometry(0.1 + o, 0.1 + o, 0.62 + 2 * o, 24).rotateZ(Math.PI / 2).translate(zn * 0.75, 0, 0)
      zObw(h, tr(0), tr(0.06), m)
      h.userData.zn = zn
      g.add(h)
    }
    d.przel.add(g)
    w.chw.set('a', g)
  }
  g.visible = true
  g.position.set(x, PRET[1] + y, PRET[0] + 0.15)
  for (const h of g.children) {
    h.position.x = h.userData.zn * odl
    h.scale.setScalar(sk)
  }
}

// ───────────── nakładki 2D ─────────────

/** ścieżka SVG z białą obwódką i grotem na końcu */
const Strzala: React.FC<{ P: [number, number][]; kol: string; gr?: number; op: number; grot: number }> = ({ P, kol, gr = 15, op, grot }) => {
  const n = P.length
  const [bx, by] = P[n - 1]
  const [ax, ay] = P[Math.max(0, n - 4)]
  const L = Math.hypot(bx - ax, by - ay) || 1
  const [ex, ey] = [(bx - ax) / L, (by - ay) / L]
  const g = 42 * grot
  const dr = `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}M${bx - ex * g - ey * g} ${by - ey * g + ex * g}L${bx} ${by}L${bx - ex * g + ey * g} ${by - ey * g - ex * g}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={gr + 13} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dr} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
/** prosta strzałka od punktu 3D, przesunięta o (x0, y0) px, długa na (dx, dy) px */
const strzalka = (B: Budowa, od: number, doo: number, p: (t: number) => V3, x0: number, y0: number, dx: number, dy: number, kol: string) =>
  B.N.push({
    od: od - 0.02,
    doo: doo + 0.16,
    el: (t, c) => {
      const [x, y] = naEkran(c, p(t))
      const u = k(t, od, od + 0.3, OUT)
      const P = Array.from({ length: 8 }, (_, j): [number, number] => [x + x0 + (dx * u * j) / 7, y + y0 + (dy * u * j) / 7])
      return <Strzala P={P} kol={kol} op={1 - k(t, doo, doo + 0.14, IN)} grot={k(t, od, od + 0.14)} />
    },
  })
/** usterka (biała płytka) i rada (zielona) jedna pod drugą w prawej części kadru: nie zasłaniają docisków */
const para = (B: Budowa, [u, uOd]: [string, number], [ra, rOd]: [string, number], doo: number) =>
  B.N.push({
    od: uOd - 0.02,
    doo: doo + 0.16,
    el: (t) => {
      const wy = k(t, doo, doo + 0.14, IN)
      return (
        <div style={{ position: 'absolute', left: 1500 - 400, width: 800, top: 84, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, opacity: 1 - wy, transform: `translateY(${-14 * wy}px)` }}>
          {([[u, uOd, '#FFFFFF', TUSZ], [ra, rOd, ZIEL, '#FFFFFF']] as [string, number, string, string][]).map(([tx, od, tlo, kol]) => {
            const we = k(t, od - 0.02, od + 0.22, OUT)
            return (
              <div key={tx} style={{ background: tlo, color: kol, borderRadius: 18, padding: '8px 30px 12px', fontSize: 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.2, whiteSpace: 'pre', opacity: Math.min(1, we * 3), transform: `translateY(${(1 - we) * 22}px)` }}>
                {tx}
              </div>
            )
          })}
        </div>
      )
    },
  })

const BLADE_L = 0.1

const docisk = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(S)
  const { W } = H
  const P = W / 2
  // ZT620: kadry ogólne z większej odległości (F), kadry na całą szerokość etykiet jeszcze dalej (G), zbliżenia na jeden docisk bez zmian
  const F = H.z620 ? 1.13 : 1
  const G = H.z620 ? 1.4 : 1
  const GRL = H.z620 ? 0.17 : 0.14 // grubość strzałek 3D w kadrach na całą szerokość
  /** krawędzie i środek etykiet w poprzek toru */
  const SZ = SZER_W[H.w]
  const XL = ET_X
  const XR = ET_X + SZ
  const XS = ET_X + SZ / 2
  /** dociski po ustawieniu: osie 2,5 cm od brzegów etykiet (na podziałce belki to 25 mm od zera) */
  const KX: [number, number] = [XL + 2.5, XR - 2.5]
  const KS = (KX[0] + KX[1]) / 2
  /** położenie docisków, zanim ustawimy je równo */
  const NIER: [number, number] = [KX[0] - 1.3, KX[1] - (H.z620 ? 3.2 : 2.2)]
  /** x z kadru ZT510 (środek etykiet 3,95) przeliczone na szerokość tej wersji */
  const px = (x: number) => XS + (x - 3.95) * G
  const kr = (t: number, az: number, el: number, d: number, x: number, y: number, z: number, o: Partial<Kl> = {}): Kl => ({ t, az, el, d: d * G, cel: M(px(x), y, z), fov: 28, ...o })

  // ═════ 1. Każda etykieta wychodzi bardziej w lewo, kadr przechyla się za nimi; potem lewa strona druku blednie i idzie w górę ═════
  const nb = T(1, 'na')
  const ZOL = T(1, 'uciekają') + 0.02 // żółte koło z krawędzi etykiet
  const SL0 = nb - 0.04
  const SL1 = T(1, 'jedna') + 0.02
  const jas = T(1, 'jaśniejsza')
  const TY1 = [0.1, 1.1, nb - 0.8, SL1 - 0.2, SL1 + 0.32]
  const P0 = SKOK
  const BLAD1 = 4 * SKOK // od tej etykiety lewa strona jest blada
  const pos1 = (t: number) => P0 + skoki(t, TY1)
  const bok1 = (t: number) => schodki(t, 0, [[TY1[0], -0.5], [TY1[1], -1], [TY1[2], -1.45], [TY1[3], -0.3]], 0.36)
  const st1 = (t: number) => schodki(t, 0, [[TY1[0], 2], [TY1[1], 4], [TY1[2], 3], [SL1 - 0.05, -4.5]], 0.5)
  const k1: Kl[] = [
    { t: 0, az: 10, el: 44, d: 19, cel: M(0.6, 26.8, 22.6), fov: 34 },
    { t: 0.95, az: 4, el: 38, d: 24, cel: M(1.4, 26.6, 22.6), fov: 34 },
    { t: 1.7, az: -8, el: 18, d: 58 * F, cel: M(2 + P / 2, 25.6, 16), fov: 28 },
    { t: ZOL - 0.1, az: -11, el: 6, d: 118 * F, cel: [P, 25.0, 0], fov: 28 },
    { t: SL1, az: -6, el: 6, d: 120 * F, cel: [P, 25.2, 0], fov: 28 },
    kr(jas - 0.25, 2, 42, 27, 2.6, 25.4, 22.8),
    kr(s2 + 0.3, -8, 44, 23, 1.4, 25.2, 23.0),
  ]
  const s1 = haslo({ tx: 'NA BOK', ref: lot((SL0 + SL1) / 2, k1, { dryf: 0 }), szer: 0.6, maxH: 12.4 })
  const p1 = (d: Drukarka, t: number) => {
    const p = pos1(t)
    dociski(d, { x: NIER[0] }, { x: NIER[1] })
    d.etykiety({ posuw: p, wystaje: Math.min(18.5, p - 1.2), druk: 'kod', ugiecie: 0.8, bokS: skos(bok1(t)) })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, { od: BLAD1, l: BLADE_L, p: 1 })
    linia(d, 0, 0.2, lerp(0.2, 14, k(t, 0.05, 0.7, OUT)), XL, CZERW, 0.8, lerp(0.13, 0.22, k(t, 1.2, 2)) * (1 - k(t, SL1 - 0.1, SL1 + 0.2)))
    const c = waga(lot(t, k1), st1(t))
    s1(d, c, oknoSlowa(t, SL0, SL1 + 0.02), TUSZ, { dy: -0.9 * (1 - k(t, SL0, SL0 + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: t > 1.2 }) } } })
  B.ujecie({ od: ZOL, krag: { p: (t) => naEt(3, XL + 1.2 * bok1(t)), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } } })
  B.podpis('jaśniejsza strona', naEt(4.4, XL + 2.2), jas - 0.05, s2 - 0.12, -330, -260)
  for (const a of TY1) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('klik', TY1[0] + 0.36, 0.5)
  B.dz('klik', TY1[1] + 0.36, 0.5)
  B.dz('szum', 1.9, 0.45)
  B.dz('lampka', ZOL + 0.02, 0.8)
  B.dz('uderzenie', SL0 + 0.02, 1)
  B.dz('szum', SL1 + 0.3, 0.45)

  // ═════ 2. Prowadnica: pas pływa w luzie i kołysze kadrem; prowadnica dojeżdża i tylko dotyka krawędzi, wszystko się uspokaja ═════
  const pro = T(2, 'prowadnica')
  const dos = T(2, 'dosuń')
  const tyl = T(2, 'tylko')
  const dot = T(2, 'dotykała')
  const kra = T(2, 'krawędzi')
  const KON2 = dot + 0.1 // prowadnica dotyka etykiet
  const LUZ = 1.05 // łapka mieści się jeszcze przed gniazdem pokrętła
  const ZEJ2 = s3 - 0.22 // żółte koło ze styku prowadnicy z etykietą
  const STYK: V3 = M(XR, 26.0, 9.6)
  const k2: Kl[] = [
    { t: s2, az: 52, el: 24, d: 62 * F, cel: M(7 + W, 28, 5), fov: 28 },
    { t: pro + 0.15, az: 76, el: 31, d: 30, cel: M(XR + 0.6, 26.4, 9.4), fov: 28 },
    { t: dos + 0.2, az: 82, el: 33, d: 22, cel: M(XR + 0.5, 26.2, 9.6), fov: 28 },
    { t: KON2, az: 80, el: 35, d: 15.5, cel: M(XR + 0.5, 26.0, 9.8), fov: 28 },
    { t: s3 + 0.2, az: 72, el: 37, d: 13.5, cel: M(XR + 0.3, 26.0, 10.2), fov: 28 },
  ]
  const luz2 = (t: number) => LUZ * (1 - k(t, dos + 0.1, KON2, IO))
  const kol2 = (t: number) => Math.sin((t - s2) * 7.4)
  B.ujecie({
    od: s2,
    krag: { p: naEt(4.4, XL + 1), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { x: NIER[0] }, { x: NIER[1] })
      const l = luz2(t)
      const b = l * (0.5 + 0.5 * kol2(t))
      d.etykiety({ posuw: 6 * (t - s2), wystaje: 6, druk: 'kod', ugiecie: 0.8, bokS: (s) => b * k(s, -DROGA, -DROGA + 9) })
      d.prowadnica.position.x = XR + l + 0.03 * drga(t, KON2, 9, 9)
      d.pokrP.rotation.x = 7 * k(t, dos + 0.05, KON2, IO)
      // po dosunięciu wzdłuż krawędzi etykiet rośnie zielona linia: idą prosto, prowadnica ich nie ściska
      linia(d, 1, lerp(-10.6, -17, k(t, KON2, kra + 0.3, OUT)), lerp(-10.6, -1.5, k(t, KON2, kra + 0.3, OUT)), XR - 0.06, ZIEL, 0.8, 0.12 * k(t, KON2, KON2 + 0.08))
      const st = -4 * (l / LUZ) * kol2(t - 0.05)
      const c = waga(lot(t, k2), st)
      return { kadr: c, ust: jasno({ ...cien(c), tlo: tloWagi(1.2 * st) }) }
    },
  })
  B.napis('dosuń prowadnicę', dos - 0.04, tyl - 0.12)
  B.napis('tylko dotyka krawędzi', tyl - 0.02, ZEJ2 - 0.02)
  B.podpis('prowadnica', (t) => M(XR + luz2(t) + 0.12, 26.8, 10.0), pro - 0.02, dos - 0.1, 330, -210)
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('pokretlo', dos + 0.5, 0.6)
  B.dz('nasun', KON2 - 0.02, 0.7)
  B.dz('klik', KON2, 1)

  // ═════ 3–4. Pełne wejście muzyki: dalej krzywo i blado, żółte zalanie. Drzwi w górę, dwa dociski, dźwignia, miarka, nakrętki ═════
  const ust = T(3, 'ustaw')
  const nad = T(3, 'nad')
  const dwa = T(3, 'dwa')
  const wew = T(3, 'wewnętrzny')
  const zew = T(3, 'zewnętrzny')
  const WEJ = wew + 0.3 // docisk przy ściance ściska sprężynę
  const ZEJ = zew + 0.34
  const PUS = s4 - 0.16 // oba puszczone, waga wraca
  const obr = T(4, 'obróć')
  const GORA = T(4, 'góry') + 0.02
  const roz = T(4, 'rozstaw')
  const mia = T(4, 'dwa')
  const cen = T(4, 'centymetra')
  const brz = T(4, 'brzegów')
  const dok = T(4, 'dokręć')
  const nak = T(4, 'nakrętki')
  const ROWNO = cen + 0.42 // dociski stają na końcu miarki
  const X0 = (t: number) => lerp(NIER[0], KX[0], k(t, roz + 0.1, ROWNO, IO))
  const X1 = (t: number) => lerp(NIER[1], KX[1], k(t, roz + 0.1, ROWNO, IO))
  const DZ = (t: number) => k(t, obr + 0.05, GORA, IOQ)
  const luz4 = (t: number, i: number) => k(t, GORA + 0.1, GORA + 0.46, IO) * (1 - k(t, dok + 0.1 * i, nak + 0.05 + 0.18 * i, IO))
  const TY3 = [s3 + 0.06, s3 + 0.5, s3 + 0.94]
  const st3 = (t: number) =>
    schodki(t, -5.5, [[s3 + 0.02, -3], [TY3[1], -5.2], [ust - 0.1, 0], [WEJ - 0.2, 4], [ZEJ - 0.25, -4], [PUS - 0.15, 0], [GORA - 0.1, 4]], 0.4) - 4 * k(t, roz + 0.1, ROWNO + 0.05, IO) - 1.2 * drga(t, s3 + 0.1, 3, 5)
  const k3: Kl[] = [
    { t: ZEJ2, az: -15, el: 10, d: 108 * F, cel: [P, 24.2, 3], fov: 28 },
    { t: s3 + 0.12, az: -12, el: 12, d: 98 * F, cel: [P, 24.4, 4], fov: 28 },
    kr(ust - 0.3, -4, 31, 37, 3.6, 27.2, 21.8),
    { t: ust + 0.65, az: 20, el: 14, d: 82 * F, cel: [2 + P, 29.4, 9], fov: 28 },
    kr(nad + 0.1, 25, 13, 35, 4.4, 33.6, 17.6),
    kr(dwa + 0.3, 20, 12, 27, 3.9, 34.0, 18),
    { t: WEJ - 0.12, az: 10, el: 12, d: 20, cel: M(NIER[0] + 0.5, 34.0, 18), fov: 28 },
    { t: zew - 0.12, az: 11, el: 12, d: 20, cel: M(NIER[0] + 0.9, 34.0, 18), fov: 28 },
    { t: ZEJ - 0.02, az: 22, el: 13, d: 21, cel: M(NIER[1] + 0.3, 34.0, 18), fov: 28 },
    { t: PUS + 0.02, az: 30, el: 14, d: 25 + 0.6 * W, cel: M(NIER[1] + 1.6, 33.8, 17.4), fov: 28 },
    { t: GORA, az: 40, el: 16, d: 41, cel: M(6.6 + W, 32.8, 16), fov: 28 },
    kr(roz + 0.5, 6, 23, H.z620 ? 32 : 37, 4.0, 31.2, 20.2),
    kr(dok - 0.2, 0, 23, H.z620 ? 30.5 : 35.5, 4.0, 31.0, 20.2),
    kr(dok + 0.3, 8, 11, 21, 4.0, H.z620 ? 35.6 : 36.3, 18),
    kr(s5 + 0.3, 14, 11, 19.5, 4.2, H.z620 ? 35.6 : 36.3, 18),
  ]
  const p3 = (d: Drukarka, t: number) => {
    d.otworz(k(t, ust - 0.02, ust + 0.6, IOQ))
    const dz = DZ(t)
    otwarta(d, dz)
    d.dzwignia.rotation.x += 0.025 * drga(t, GORA, 9, 9)
    const pusc = 1 - k(t, PUS - 0.1, PUS + 0.3, IO)
    const v0 = 0.25 * impuls(t, dwa - 0.05, 0.3) + 0.8 * k(t, WEJ - 0.26, WEJ, IN) * pusc
    const v1 = 0.25 * impuls(t, dwa + 0.14, 0.3) + 0.8 * k(t, ZEJ - 0.26, ZEJ, IN) * pusc
    dociski(d, { x: X0(t), v: v0, luz: luz4(t, 0) }, { x: X1(t), v: v1, luz: luz4(t, 1) })
    d.etykiety({ posuw: 3 * SKOK + skoki(t, TY3), wystaje: 9, druk: 'kod', ugiecie: 0.8, bokS: skos(-1.1 * (1 - k(t, ust + 0.5, nad, IO))) })
    d.wydruk.gestosc({ od: -1e6, l: BLADE_L, p: 1 })
    const mr = k(t, mia - 0.1, mia + 0.15) * (1 - k(t, dok - 0.14, dok + 0.04))
    const kol = miesz(CZERW, ZIEL, k(t, ROWNO - 0.06, ROWNO + 0.08))
    linia(d, 0, 0.2, 8.8, XL, kol, 0.8, 0.16 * mr)
    linia(d, 1, 0.2, 8.8, XR, kol, 0.8, 0.16 * mr)
    if (dz > 0.25) {
      panel(d, ['r', 'y', null, null, null])
      d.pokaz(ALERTY.headOpen)
    }
    const st = st3(t)
    const c = waga(lot(t, k3), st)
    const zl = 1 - k(t, ust - 0.12, ust + 0.3, IO)
    return { kadr: c, ust: jasno({ ...cien(c), cien: lerp(0.36, 0.44, zl), podloga: t < nad, tlo: miesz(tloWagi(st), ZOLTE, zl) }) }
  }
  B.ujecie({ od: ZEJ2, krag: { p: STYK, dl: 0.36 }, poza: p3 })
  B.napis('docisk głowicy', T(3, 'docisk') - 0.04, nad + 0.4)
  B.podpis('wewnętrzny', (t) => M(X0(t) - 0.7, yNakr(0) + 0.9, PRET[0] + 0.5), wew - 0.04, zew - 0.12, -300, 250)
  B.podpis('ścianka', M(SCIANA + 0.02, 35.2, 18.6), T(3, 'przy') - 0.02, zew - 0.12, -120, -230)
  B.podpis('zewnętrzny', (t) => M(X1(t) + 0.7, yNakr(0) + 0.9, PRET[0] + 0.5), zew + 0.12, obr - 0.14, 320, 240)
  B.napis('dźwignia w górę', obr - 0.02, GORA + 0.34)
  B.napis('dokręć nakrętki', dok - 0.02, s5 - 0.08)
  for (const a of TY3) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('lampka', ZEJ2 + 0.06, 0.7)
  B.dz('uderzenie', s3 + 0.02, 1)
  B.dz('pokrywa', ust + 0.12, 0.7)
  B.dz('szum', nad - 0.3, 0.4)
  B.dz('klik', dwa + 0.05, 0.6)
  B.dz('klik', dwa + 0.24, 0.6)
  B.dz('prasa', WEJ, 1)
  B.dz('prasa', ZEJ, 0.9)
  B.dz('dzwignia', GORA, 1)
  B.dz('pokretlo', GORA + 0.42, 0.6)
  B.dz('wysun', roz + 0.35, 0.7)
  B.dz('klik', cen, 0.5)
  B.dz('klik', ROWNO, 0.9)
  B.dz('pokretlo', nak + 0.05, 0.9)
  B.dz('pokretlo', nak + 0.23, 0.9)
  // nakrętki w strzemionach: obwódka pokazuje, które to, i zielenieje, gdy nakrętka dojdzie do belki. Kierunku nie rysujemy: instrukcja go nie podaje
  B.N.push({
    od: dok,
    doo: s5 + 0.06,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, s5 - 0.12, s5) }}>
        {[0, 1].map((i) => {
          const [x, y] = naEkran(c, naPrecie(KX[i], -0.72, 0, 1))
          const we = k(t, dok + 0.04 + 0.1 * i, dok + 0.32 + 0.1 * i, OUT)
          const kon = nak + 0.05 + 0.18 * i
          const r = 78 * lerp(1.7, 1, we) + 14 * impuls(t, kon, 0.3)
          return (
            <g key={i} opacity={Math.min(1, we * 2)}>
              <circle cx={x} cy={y} r={r} fill="none" stroke="#FFFFFF" strokeWidth={19} />
              <circle cx={x} cy={y} r={r} fill="none" stroke={miesz('#FFD23C', ZIEL, k(t, kon - 0.05, kon + 0.06))} strokeWidth={10} />
            </g>
          )
        })}
      </svg>
    ),
  })
  // miarka 2,5 cm leży na etykiecie od jej prawdziwej krawędzi; dociski dojeżdżają do jej końca
  B.N.push({
    od: mia - 0.3,
    doo: dok + 0.1,
    el: (t, c) => {
      const op = k(t, mia - 0.26, mia - 0.12) * (1 - k(t, dok - 0.16, dok - 0.02))
      const dl = 2.5 * k(t, mia - 0.24, cen + 0.1, IO)
      const kol = miesz(CZERW, ZIEL, k(t, ROWNO - 0.06, ROWNO + 0.08))
      const pul = 1 + 0.4 * impuls(t, ROWNO, 0.36)
      const [sa, sb] = [3.0, 3.95]
      const q = (s: number, x: number) => naEkran(c, naEt(s, x)).map((v) => v.toFixed(1)).join(' ')
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
          {([[XL, 1, X0(t)], [XR, -1, X1(t)]] as [number, number, number][]).map(([x, zn, xd]) => {
            const g = naEkran(c, naPrecie(xd, DN0 - 1.3, 0.6, 1))
            const e = naEkran(c, naEt(sa, xd))
            return (
              <g key={zn}>
                <path d={`M${g[0]} ${g[1]}L${e[0]} ${e[1]}`} stroke="#FFFFFF" strokeWidth={15} strokeLinecap="round" />
                <path d={`M${g[0]} ${g[1]}L${e[0]} ${e[1]}`} stroke={kol} strokeWidth={7} strokeDasharray="2 17" strokeLinecap="round" />
                <path d={`M${q(sa, x)}L${q(sa, x + zn * dl)}L${q(sb, x + zn * dl)}L${q(sb, x)}Z`} fill="#FFD23C" stroke={TUSZ} strokeWidth={4} strokeLinejoin="round" />
                {Array.from({ length: 24 }, (_, j) => (j + 1) / 10).filter((v) => v < dl - 0.04).map((v) => (
                  <path key={v} d={`M${q(sb, x + zn * v)}L${q(sb - (Math.round(v * 10) % 5 ? 0.3 : 0.55), x + zn * v)}`} stroke={TUSZ} strokeWidth={Math.round(v * 10) % 5 ? 2.5 : 4.5} />
                ))}
                <circle cx={e[0]} cy={e[1]} r={13 * pul} fill="#FFFFFF" />
                <circle cx={e[0]} cy={e[1]} r={8.5 * pul} fill={kol} />
              </g>
            )
          })}
        </svg>
      )
    },
  })
  B.podpis('2,5 cm', naEt(3.95, XL + 1.25), T(4, 'pół') - 0.06, dok - 0.16, -40, 140)
  B.podpis('2,5 cm', naEt(3.95, XR - 1.25), T(4, 'pół') + 0.02, dok - 0.15, 40, 140)
  B.napis('od brzegów etykiet', brz - 0.1, dok - 0.14, { x: 1560 })

  // ═════ 5. W lewo: zewnętrzny mocniej. W prawo: wewnętrzny mocniej ═════
  const lew = T(5, 'lewo')
  const zw1 = T(5, 'zwiększ')
  const zew5 = T(5, 'zewnętrzny')
  const jad2 = T(5, 'jadą', 2)
  const pra = T(5, 'prawo')
  const zw2 = T(5, 'zwiększ', 2)
  const wew5 = T(5, 'wewnętrzny')
  const OK5 = zew5 + 0.34 // sprężyna ściśnięta
  const OK6 = wew5 + 0.38
  const TY5 = [s5 + 0.05, s5 + 0.5, s5 + 0.95]
  const TY5b = [jad2 - 0.02, jad2 + 0.42]
  const pos5 = (t: number) => 2 * SKOK + skoki(t, [...TY5, ...TY5b]) + wysun(t, OK5 - 0.16, OK5 + 0.24, SKOK) + wysun(t, OK6 - 0.16, OK6 + 0.24, SKOK)
  const bok5 = (t: number) => schodki(t, 0, [[TY5[0], -0.6], [TY5[1], -1.1], [TY5[2], -1.6], [OK5 - 0.16, 0], [TY5b[0], 0.9], [TY5b[1], 1.6], [OK6 - 0.16, 0]], 0.38)
  const st5 = (t: number) => schodki(t, 0, [[TY5[0], 2], [TY5[1], 4], [TY5[2], 5.5], [OK5 - 0.3, 0], [TY5b[0], -3], [TY5b[1], -5.5], [OK6 - 0.3, 0]], 0.44) + 0.7 * (drga(t, OK5 + 0.1, 3, 5) - drga(t, OK6 + 0.1, 3, 5))
  const v5 = (t: number, i: number) => 0.9 * (i ? k(t, zw1 + 0.2, OK5, IO) : k(t, zw2 + 0.1, OK6, IO))
  const k5: Kl[] = [
    kr(s5, 4, 21, 43, 6.4, 29.8, 20),
    kr(lew + 0.1, -2, 20, 40, 6.2, 29.8, 20),
    kr(zw1 + 0.4, 12, 17, 31, 7.0, 31.4, 18.8),
    kr(OK5 + 0.12, 16, 17, 30, 7.2, 31.4, 18.8),
    kr(jad2 + 0.25, 8, 20, 40, 7.2, 29.8, 20),
    kr(pra + 0.25, 9, 20, 40, 7.3, 29.8, 20),
    kr(wew5 - 0.06, 2, 17, 31, 6.0, 31.4, 18.8),
    kr(OK6, -2, 17, 30, 5.8, 31.4, 18.8),
    kr(s6 + 0.3, -2, 22, 39, 6.6, 29.6, 20),
  ]
  const yD = (v: number) => DN0 - SK_V * v + GD / 2
  B.ujecie({
    od: s5,
    krag: { p: naPrecie(KX[1], -0.6, 0.8, 1), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { x: KX[0], v: v5(t, 0), kon: 0.28 }, { x: KX[1], v: v5(t, 1), kon: 0.28 })
      d.etykiety({ posuw: pos5(t), wystaje: 11, druk: 'kod', ugiecie: 0.8, bokS: skos(bok5(t)) })
      const w2 = k(t, jad2 - 0.1, jad2 + 0.06)
      const ok = Math.max(k(t, OK5 + 0.02, OK5 + 0.18) * (1 - w2), k(t, OK6 + 0.02, OK6 + 0.2))
      linia(d, 0, 0.2, 10.5, XL, miesz(CZERW, ZIEL, ok), 0.8, 0.18 * (1 - w2))
      linia(d, 1, 0.2, 10.5, XR, miesz(CZERW, ZIEL, ok), 0.8, 0.18 * w2)
      luk3(d, t, zw1 + 0.14, OK5 + 0.16, { x: KX[1], y: yD(v5(t, 1)), prawo: true, gr: GRL, nr: 1 })
      luk3(d, t, zw2 + 0.04, OK6 + 0.18, { x: KX[0], y: yD(v5(t, 0)), prawo: true, gr: GRL, nr: 0 })
      const st = st5(t)
      const c = waga(lot(t, k5), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(st) }) }
    },
  })
  strzalka(B, lew - 0.06, zw1 + 0.12, (t) => naEt(4, XL + 1.25 * bok5(t)), -50, 0, -250, 0, CZERW)
  strzalka(B, pra - 0.06, zw2 + 0.1, (t) => naEt(4, XR + 1.25 * bok5(t)), 50, 0, 250, 0, CZERW)
  para(B, ['etykiety w lewo', lew - 0.06], ['zewnętrzny mocniej', zew5 - 0.06], jad2 - 0.1)
  para(B, ['etykiety w prawo', pra - 0.06], ['wewnętrzny mocniej', wew5 - 0.06], s6 - 0.12)
  for (const a of [...TY5, ...TY5b]) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('wysun', lew, 0.5)
  B.dz('pokretlo', OK5, 1)
  B.dz('druk', OK5 - 0.1, 0.42, { dl: 0.36 })
  B.dz('klik', OK5 + 0.26, 0.7)
  B.dz('wysun', pra, 0.5)
  B.dz('pokretlo', OK6, 1)
  B.dz('druk', OK6 - 0.1, 0.42, { dl: 0.36 })
  B.dz('klik', OK6 + 0.26, 0.7)

  // ═════ 6. Jaśniej z lewej: wewnętrzny mocniej. Jaśniej z prawej: zewnętrzny mocniej ═════
  const jas6 = T(6, 'jaśniejszy')
  const zw6 = T(6, 'zwiększ')
  const wew6 = T(6, 'wewnętrzny')
  const po2 = T(6, 'po', 2)
  const zw6b = T(6, 'zwiększ', 2)
  const zew6 = T(6, 'zewnętrzny')
  const OK7 = wew6 + 0.4
  const OK8 = zew6 + 0.42
  const pos6 = (t: number) => 10 * SKOK + skoki(t, [s6 + 0.12, OK7 - 0.12, po2 - 0.08, OK8 - 0.12], 0.4)
  const v6 = (t: number, i: number) => 0.95 * (i ? k(t, zw6b + 0.05, OK8, IO) : k(t, zw6 + 0.05, OK7, IO))
  // blada strona jest wyżej: po lewej → kadr leci w prawo (st < 0)
  const st6 = (t: number) => schodki(t, 0, [[s6 + 0.2, -5], [OK7 - 0.3, 0], [po2 - 0.08, 5], [OK8 - 0.3, 0]], 0.44) + 0.7 * (drga(t, OK8 + 0.1, 3, 5) - drga(t, OK7 + 0.1, 3, 5))
  const k6: Kl[] = [
    kr(s6, -2, 35, 36, 6.4, 27.8, 21.2),
    kr(jas6 + 0.4, -8, 34, 31, 5.4, 27.9, 21.2),
    kr(zw6 + 0.1, -4, 26, 31, 5.4, 30.1, 20),
    kr(OK7, -1, 25, 31, 5.6, 30.3, 20),
    kr(po2 + 0.35, 9, 34, 32, 7.4, 27.9, 21.2),
    kr(zw6b + 0.1, 9, 26, 31, 7.6, 30.1, 20),
    kr(OK8, 7, 25, 31, 7.4, 30.3, 20),
    kr(s7 + 0.3, 2, 28, 34, 7, 29.4, 20.6),
  ]
  B.ujecie({
    od: s6,
    krag: { p: naEt(3, XL + 1), dl: 0.36 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { x: KX[0], v: v6(t, 0), kon: 0.28 }, { x: KX[1], v: v6(t, 1), kon: 0.28 })
      d.etykiety({ posuw: pos6(t), wystaje: 12, druk: 'kod', ugiecie: 0.8 })
      d.wydruk.gestosc({ od: -1e6, l: BLADE_L, p: 1 }, { od: 11 * SKOK, l: 1, p: 1 }, { od: 12 * SKOK, l: 1, p: BLADE_L }, { od: 13 * SKOK, l: 1, p: 1 })
      luk3(d, t, zw6 + 0.02, OK7 + 0.14, { x: KX[0], y: yD(v6(t, 0)), prawo: true, gr: GRL, nr: 0 })
      luk3(d, t, zw6b + 0.02, OK8 + 0.16, { x: KX[1], y: yD(v6(t, 1)), prawo: true, gr: GRL, nr: 1 })
      const st = st6(t)
      const c = waga(lot(t, k6), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(st) }) }
    },
  })
  para(B, ['jaśniej z lewej', jas6 - 0.04], ['wewnętrzny mocniej', wew6 - 0.06], po2 - 0.18)
  para(B, ['jaśniej z prawej', po2 - 0.02], ['zewnętrzny mocniej', zew6 - 0.06], s7 - 0.12)
  B.dz('druk', s6 + 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', s6 + 0.5, 0.6)
  B.dz('pokretlo', OK7, 1)
  B.dz('druk', OK7 - 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', OK7 + 0.28, 0.7)
  B.dz('druk', po2 - 0.08, 0.42, { dl: 0.36 })
  B.dz('pokretlo', OK8, 1)
  B.dz('druk', OK8 - 0.12, 0.42, { dl: 0.36 })
  B.dz('klik', OK8 + 0.28, 0.7)

  // ═════ 7. Z bliska: górna w górę, dolna w prawo ściska sprężynę, przytrzymana dolna, górna z powrotem na dolną ═════
  const pol = T(7, 'poluzuj')
  const gor = T(7, 'górną')
  const obr7 = T(7, 'obróć')
  const dol = T(7, 'dolną')
  const pr7 = T(7, 'prawo')
  const prz = T(7, 'przytrzymaj')
  const dol2 = T(7, 'dolną', 2)
  const dok7 = T(7, 'dokręć')
  const G1a = T(7, 'nakrętkę') + 0.34 // górna odsunięta
  const DO7 = pr7 + 0.52 // dolna dokręcona
  const BL7 = T(7, 'górną', 2) + 0.42 // górna dobija do dolnej
  const V7 = 0.85
  const v7 = (t: number) => V7 * k(t, obr7 + 0.05, DO7, IO)
  const g7 = (t: number) => 0.34 * k(t, gor - 0.05, G1a, IO) // droga górnej w górę (cm)
  // górna stoi, gdy dolna schodzi: odstęp rośnie o drogę dolnej; na końcu górna zjeżdża na dolną
  const kon7 = (t: number) => (g7(t) + SK_V * v7(t)) * (1 - k(t, dok7 + 0.02, BL7, IO))
  const st7 = (t: number) => schodki(t, 4.5, [[obr7 + 0.25, 2.4], [pr7 - 0.05, 0]], 0.6) + 0.9 * drga(t, BL7, 3, 5)
  const XB = KX[1]
  const k7: Kl[] = [
    { t: s7, az: 4, el: 17, d: 22, cel: M(XB + 0.6, 34, 18), fov: 28 },
    { t: gor, az: 10, el: 23, d: 12.4, cel: M(XB + 0.9, 34.05, 18.1), fov: 28 },
    { t: obr7, az: 6, el: 24, d: 11.8, cel: M(XB + 0.9, 33.75, 18.1), fov: 28 },
    { t: DO7, az: -6, el: 25, d: 11.6, cel: M(XB + 0.75, 33.6, 18.1), fov: 28 },
    { t: BL7, az: -14, el: 24, d: 11.8, cel: M(XB + 0.7, 33.7, 18.1), fov: 28 },
    { t: s8 + 0.3, az: -17, el: 22, d: 13.4, cel: M(XB + 0.6, 33.7, 18.1), fov: 28 },
  ]
  const yG = (t: number) => DN0 - SK_V * v7(t) + GD + 0.015 + kon7(t)
  B.ujecie({
    od: s7,
    krag: { p: M(KX[1], yNakr(0.95) + 0.8, PRET[0] + 0.9), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      dociski(d, { x: KX[0], v: 0.4 }, { x: XB, v: v7(t), kon: kon7(t) })
      d.etykiety({ posuw: 14 * SKOK, wystaje: 12, druk: 'kod', ugiecie: 0.8 })
      luk3(d, t, gor - 0.06, G1a + 0.02, { x: XB, y: yG(t) + GR / 2, prawo: false, gr: 0.075, R: 1.36, nr: 4 })
      luk3(d, t, obr7, DO7 + 0.02, { x: XB, y: yD(v7(t)), prawo: true, gr: 0.075, R: 1.36, nr: 5 })
      luk3(d, t, dok7 - 0.02, BL7 + 0.04, { x: XB, y: yG(t) + GR / 2, prawo: true, gr: 0.075, R: 1.36, nr: 6 })
      // uchwyt na dolnej: od „przytrzymaj” do dobicia górnej
      const u = k(t, prz - 0.06, prz + 0.26, OUT) * (1 - k(t, BL7 + 0.12, BL7 + 0.34, IN))
      chwyt(d, XB, yD(v7(t)) - 0.12, lerp(1.9, 0.86, u) - 0.05 * impuls(t, prz + 0.26, 0.24), Math.min(1, u * 1.6))
      const st = st7(t)
      const c = waga(lot(t, k7), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: tloWagi(st) }) }
    },
  })
  const NX = 1500 // napisy z prawej: docisk stoi w lewej części kadru
  B.podpis('górna', (t) => naPrecie(XB - 0.8, yG(t) + GR / 2, 0.2), gor - 0.04, BL7 + 0.3, -330, -90)
  B.podpis('dolna', (t) => naPrecie(XB - 0.77, yD(v7(t)) - 0.3, 0.2), dol - 0.1, prz - 0.12, -330, 60)
  B.napis('poluzuj górną', pol - 0.02, obr7 - 0.14, { x: NX, y: 96 })
  B.napis('dolna w prawo', obr7 - 0.02, T(7, 'potem') + 0.24, { x: NX, y: 96 })
  B.napis('przytrzymaj dolną', prz - 0.04, dok7 - 0.12, { x: NX, y: 96 })
  B.napis('dokręć górną', dok7 - 0.02, s8 - 0.1, { x: NX, y: 96 })
  B.dz('szum', s7 + 0.2, 0.35)
  B.dz('pokretlo', gor + 0.3, 0.7)
  B.dz('klik', G1a, 0.6)
  B.dz('pokretlo', pr7 - 0.05, 0.8)
  B.dz('pokretlo', DO7, 1)
  B.dz('klik', prz + 0.26, 0.9)
  B.dz('klik', dol2 + 0.05, 0.35)
  B.dz('pokretlo', BL7 - 0.02, 0.9)
  B.dz('uderzenie', BL7 + 0.01, 0.55)

  // ═════ 8. Od słabego w górę: stop, gdy druk wyraźny. Za mocno: czerwień i starty pasek grzejny ═════
  const naj = T(8, 'najmniejszy')
  const wyr = T(8, 'wyraźny')
  const zam = T(8, 'za')
  const zuz = T(8, 'zużywa')
  const NAK0 = T(8, 'ma') - 0.04
  const STOP8 = NAK0 + 1.25 // nakrętki stają; do słowa „wyraźny” wyjeżdża już pełny druk
  const MOC8 = T(8, 'mocny') + 0.05
  const D8 = [NAK0 + 0.3, NAK0 + 0.6, NAK0 + 0.9, STOP8] // chwile, w których druk robi się mocniejszy
  const G8 = [0.12, 0.34, 0.6, 0.82, 1]
  const pos8 = (t: number) => 20 * SKOK + 8 * bieg(t, s8 + 0.1, wyr + 0.55, 1)
  const v8 = (t: number) => lerp(-0.45, 0.35, k(t, NAK0, STOP8, (x) => x)) + 1.3 * k(t, zam, MOC8, IN)
  const k8: Kl[] = [
    kr(s8, -11, 27, 36, 6.2, 29.4, 20.2),
    kr(naj, -5, 26, 34, 6.4, 29.6, 20.2),
    kr(wyr + 0.3, 5, 25, 33, 6.8, 29.4, 20.2),
    kr(MOC8, 12, 15, 27, 6.0, 32.4, 18.6),
    kr(zuz + 0.2, 13, 14, 26, 5.8, 32.2, 18.6),
  ]
  const p8 = (d: Drukarka, t: number): Kadr => {
    d.otworz(1)
    const v = v8(t)
    dociski(d, { x: KX[0], v, kon: 0.12 }, { x: KX[1], v, kon: 0.12 })
    d.etykiety({ posuw: pos8(t), wystaje: 12, druk: 'kod', ugiecie: 0.8 })
    const q = D8.map((a) => pos8(a) + 1.4)
    d.wydruk.gestosc({ od: -1e6, l: G8[0], p: G8[0] }, ...q.map((od, i) => ({ od, l: G8[i + 1], p: G8[i + 1] })))
    for (const i of [0, 1]) {
      luk3(d, t, NAK0 + 0.02, STOP8 + 0.12, { x: KX[i], y: yD(v), prawo: true, gr: GRL, nr: i })
      luk3(d, t, zam + 0.02, zuz - 0.1, { x: KX[i], y: yD(v), prawo: true, gr: GRL, nr: 2 + i, kol: CZERW })
    }
    // oba dociski naraz: kadr nie przechyla się, tylko siada
    const c = lot(t, k8)
    return { ...c, dy: (c.dy ?? 0) + 0.02 * k(t, MOC8 - 0.1, MOC8, IN) + 0.012 * drga(t, MOC8, 8, 8) }
  }
  B.ujecie({ od: s8, krag: { p: M(XB, yNakr(0.85) + 1.5, PRET[0]), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } } })
  B.ujecie({ od: MOC8 - 0.08, krag: { p: (t) => M(KX[1], yNakr(v8(t)), PRET[0] + 0.9), dl: 0.32 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono({ ...cien(c), podloga: false }) } } })
  const k8b: Kl[] = [
    kr(zuz - 0.24, -16, -27, 34, 3.2, 29.6, 18.4),
    kr(zuz + 0.45, 2, -30, 20, 3.8, 29.6, 18.6),
    { t: s9, az: 16, el: -30, d: 13, cel: M(XS + 1.2, 29.4, 18.8), fov: 28 },
  ]
  const PASEK: V3 = M(XS + 0.6, 28.7, 19.0)
  B.ujecie({
    od: zuz - 0.2,
    krag: { p: naPrecie(KS, DN0 - 1.2, 0.8), dl: 0.34 },
    poza: (d, t) => {
      samaGlowica(d, 0)
      zuzycie(d, k(t, zuz + 0.12, s9 - 0.25, (x) => x))
      d.glowica.position.x = t > zuz + 0.1 && t < s9 - 0.25 ? 0.045 * Math.sin(t * 95) : 0
      return { kadr: lot(t, k8b), ust: czerwono({ podloga: false, cienR: 13 * G, cienCel: M(XS, 29, 17), klucz: [10, 20, 46], kluczSila: 1.8 }) }
    },
  })
  B.napis('najmniejszy docisk', naj - 0.04, wyr - 0.2, { x: NX, y: 96 })
  B.napis('druk wyraźny – stop', wyr - 0.06, zam - 0.06, { x: NX, y: 96 })
  B.napis('za mocno', zam + 0.02, zuz - 0.14, { rozm: 72, x: NX, y: 96 })
  B.napis('głowica się zużywa', zuz + 0.04, s9 - 0.3, { y: 900 })
  B.dz('druk', s8 + 0.1, 0.4, { dl: wyr + 0.45 - s8 })
  B.dz('pokretlo', NAK0 + 0.55, 0.6)
  B.dz('pokretlo', STOP8, 0.9)
  B.dz('klik', wyr, 0.8)
  B.dz('pokretlo', zam + 0.18, 0.8)
  B.dz('prasa', MOC8, 1)
  B.dz('lampka', MOC8 - 0.04, 0.7)
  B.dz('szum', zuz + 0.05, 0.45)
  B.dz('oderwij', zuz + 0.4, 0.5)
  B.dz('oderwij', zuz + 0.8, 0.45)

  // ═════ 9. Zielone zalanie na wejściu muzyki: waga staje w poziomie, etykiety prosto, druk równy, GOTOWE ═════
  const MOC = s9 + 0.06
  const pros = T(9, 'prosto')
  const rowny = T(9, 'równy')
  const got = T(9, 'gotowe')
  const G0 = got - 0.06
  const G1 = s10 + 0.28
  const k9: Kl[] = [
    { t: MOC - 0.28, az: -20, el: 8, d: 108 * F, cel: [P, 22.4, 3], fov: 28 },
    { t: MOC + 0.12, az: -15, el: 9, d: 98 * F, cel: [P, 22.8, 4], fov: 28 },
    kr(pros + 0.02, -3, 41, 24, 1.6, 25.6, 22.6),
    kr(rowny, 4, 42, H.z620 ? 23.5 : 27, 3.95, 25.4, 22.8),
    { t: got - 0.14, az: 8, el: 6, d: 120 * F, cel: [P, 25.2, 0], fov: 28 },
    { t: s10 + 0.7, az: 1, el: 6, d: 117 * F, cel: [P, 25.2, 0], fov: 28 },
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.5, k9, { dryf: 0 }), szer: 0.68, maxH: 12.4 })
  B.ujecie({
    od: MOC - 0.28,
    krag: { p: PASEK, dl: 0.36 },
    poza: (d, t) => {
      dociski(d, { x: KX[0], v: 0.35 }, { x: KX[1], v: 0.35 })
      const p = 3 + bieg(t, MOC - 0.3, rowny + 0.5, 4.6)
      d.etykiety({ posuw: p, wystaje: Math.min(16, p - 0.6), druk: 'kod', ugiecie: 0.8 })
      linia(d, 0, 0.2, lerp(0.2, 12.5, k(t, pros - 0.3, pros + 0.35, IO)), XL, '#0C6B33', 0.8, 0.18 * (1 - k(t, got - 0.5, got - 0.25)))
      const st = -6 * (1 - k(t, MOC - 0.24, MOC, IN)) + 1.3 * drga(t, MOC, 3.2, 5)
      const c = waga(lot(t, k9), st)
      s9w(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, { ...cien(c), podloga: t > got - 0.4 || t < MOC + 0.5 }) }
    },
  })
  B.napis('etykiety idą prosto', T(9, 'idą') - 0.04, T(9, 'druk') - 0.12, { x: 1540 })
  B.napis('druk równy', T(9, 'druk') - 0.02, got - 0.34, { x: 1540 })
  B.dz('lampka', MOC - 0.24, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC - 0.2, 0.4, { dl: rowny + 0.6 - MOC })
  B.dz('wysun', pros, 0.4)
  B.dz('szum', got - 0.4, 0.45)
  B.dz('uderzenie', G0 + 0.02, 1)

  // ═════ 10. Dalej krzywo: głowica albo wałek. Waga już nie wraca do poziomu; serwis ═════
  const glo = T(10, 'głowica')
  const wal = T(10, 'wałek')
  const zle = T(10, 'źle')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    { t: G1, az: 26, el: 13, d: 84 * F, cel: [1 + P, 27, 6], fov: 28 },
    kr(glo - 0.05, 15, 9, 38, 3.9, 30.4, 19.6),
    kr(wal, 11, 8, 32, 3.9, 29.6, 19.8),
    kr(zle + 0.1, 5, 8, 29, 3.9, 29.4, 20),
    kr(zgl + 0.4, 2, 8, 28, 3.9, 29.4, 20),
  ]
  const PW: V3 = M(XS, WAL.y, WAL.z + 0.8)
  B.ujecie({
    od: G1 + 0.02,
    krag: { p: naEt(3, XS), dl: 0.38 },
    poza: (d, t) => {
      d.otworz(1)
      otwarta(d, 1)
      dociski(d, { x: KX[0], v: 0.35 }, { x: KX[1], v: 0.35 })
      d.tasma.g.visible = d.wydruk.g.visible = false
      panel(d, ['r', 'y', null, null, null])
      d.pokaz(ALERTY.headOpen)
      const g = H.z620 ? 0.72 : 1 // szersza głowica: ten sam skok na końcach przy mniejszym kącie
      const kg = g * (-0.045 * k(t, glo - 0.04, glo + 0.24, OUT) - 0.008 * drga(t, glo + 0.14, 7, 7))
      const kw = g * (0.05 * k(t, wal - 0.04, wal + 0.24, OUT) + 0.01 * drga(t, wal + 0.14, 7, 7))
      d.glowica.rotation.z = kg
      d.glowica.position.y += -kg * -XS
      d.walek.rotation.z = kw
      const wpop = (i: number, y: number, z: number, u: number, kol: string) => u > 0.01 && d.dod.wstega(i, [[z + WN.z, y - 0.07 + WN.y], [z + WN.z, y + 0.07 + WN.y]], XS - (SZ / 2 + 1.6) * u, (SZ + 3.2) * u, kol)
      wpop(0, 30.3, 21.2, k(t, glo + 0.1, glo + 0.4, OUT), CZERW)
      wpop(1, 27.7, 21.2, k(t, wal + 0.1, wal + 0.4, OUT), CZERW)
      const st = schodki(t, 0, [[G1 + 0.04, 4], [glo - 0.04, 2.5], [wal, -3], [zle, 4.5]], 0.46)
      const c = waga(lot(t, k10), st)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: t < glo, tlo: tloWagi(st) }) }
    },
  })
  B.podpis('głowica', M(XR - 1.6, 31.4, 20.6), glo - 0.02, zgl - 0.16, H.z620 ? 300 : 430, -170)
  B.podpis('wałek', M(XR - 1.0, 28.3, 19.4), wal + 0.04, zgl - 0.16, H.z620 ? 270 : 390, 190)
  B.napis('źle zamontowane', zle - 0.06, zgl - 0.16, { y: 930 })
  B.dz('szum', s10 + 0.4, 0.45)
  B.dz('dzwignia', glo + 0.1, 0.6)
  B.dz('dzwignia', wal + 0.1, 0.7)
  B.dz('uderzenie', zle, 0.5)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: PW, reszta: (d) => dociski(d, { x: KX[0] }, { x: KX[1] }) })
  return q
}

export const Zt610Docisk = utworzFilm('ZT610', docisk)
export const Zt620Docisk = utworzFilm('ZT620', docisk)
