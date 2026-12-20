import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import type { StanEkranu } from './ekrany'
import { CZERW, czerwono, jasno, lot, type Kl } from './Film'
import { DROGA, ET_X, PODKLAD, SKOK, SZER, plotno, tekstura, tor, type Drukarka, type Rodzaj } from './model'
import { R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, odlec, oknoSlowa, scenaKoncowa, tylkoPustka, utworzFilm, wcis, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// Etykiety z nadrukiem VOID (ZT231R): drukarka nie zapisała chipa RFID.
// Motyw: prześwietlenie. Przez kadr jedzie pionowe pasmo, w którym drukarka jest szkicem, a w etykietach widać chip i antenę.
// Pasmo odsłania też każdą następną scenę; w scenie 6 wypełnia cały kadr.

// ───────────────────────── własne części ─────────────────────────

const SKP = 150 // px na cm
/** etykieta z samym nadrukiem VOID, w układzie taśmy z modelu */
const voidTeks = () => {
  const c0 = plotno(SZER * SKP, SKOK * SKP)
  const c = c0.getContext('2d')!
  const [w, h] = [c0.width, c0.height]
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(0.2 * SKP, 0.15 * SKP, w - 0.4 * SKP, h - 0.3 * SKP, 0.16 * SKP)
  c.fill()
  c.fillStyle = '#15171A'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = `800 ${3.7 * SKP}px InterHC, Inter, Arial, sans-serif`
  const m = c.measureText('VOID')
  c.fillText('VOID', w / 2, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  return tekstura(c0, true)
}
type Wlasne = { luzne: THREE.Mesh[]; teks: Record<'void' | 'druk', THREE.Texture> }
const WL = new WeakMap<Drukarka, Wlasne>()
const VOID = 'void' as Rodzaj
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const teks = { void: voidTeks(), druk: d.teks.druk }
  ;(d.teks as Record<string, THREE.Texture>)[VOID] = teks.void
  // luźne etykiety bez podkładu, stojące w pustej przestrzeni (scena 3)
  const r = 0.16
  const [a, b] = [(SZER - 0.4) / 2, (SKOK - 0.3) / 2]
  const ksz = new THREE.Shape()
  ksz.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r).lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b).lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r).lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
  const geo = new THREE.ShapeGeometry(ksz, 8)
  const P = geo.attributes.position
  const U = geo.attributes.uv
  for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / SZER, 0.5 + P.getY(i) / SKOK)
  const luzne = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: teks.druk, roughness: 0.6, side: THREE.DoubleSide }))
    m.castShadow = m.receiveShadow = true
    m.visible = false
    d.g.add(m)
    return m
  })
  // ścieżka anteny widoczna przez etykietę (płytka pod nią zostaje zasłonięta)
  const sciezka = d.op.antena.children[1] as THREE.Mesh
  sciezka.material = new THREE.MeshBasicMaterial({ color: '#2FA4D8', depthTest: false, transparent: true, toneMapped: false })
  sciezka.renderOrder = 5
  const w = { luzne, teks }
  d.poZeruj.push(() => luzne.forEach((m) => { m.visible = false; (m.material as THREE.MeshStandardMaterial).color.setScalar(1) }))
  WL.set(d, w)
  return w
}
/** środek etykiety nr n (0 = wystająca, 1 = następna w drukarce) na torze, gdy przeszło p cm taśmy */
const srodek = (p: number, n: number) => p - SKOK * (n + 3.5)
/** jedna etykieta VOID wystaje z drukarki, następne są jeszcze puste */
const P2 = 4 * SKOK + 0.1
export const etVoid = (d: Drukarka) => {
  wlasne(d)
  d.etykiety({ posuw: P2, wystaje: SKOK + 0.1, druk: VOID })
  d.tasma.ustaw(-DROGA - 2, 0.1, tor, ET_X, P2, 'puste')
  d.wydruk.ustaw(0.1, SKOK + 0.1, tor, ET_X, P2, VOID)
}
const punkt = (s: number, x = ET_X + SZER / 2, ug = 1): V3 => {
  const [z, y] = tor(s, ug)
  return [x, y + 0.05, z]
}
/** oderwana etykieta spada przed drukarkę; u = sekundy od oderwania */
const spada = (d: Drukarka, i: number, u: number, rodz: Rodzaj, bok = 0) => {
  if (u < 0 || u > 0.9) return
  const g = d.tasmy[i]
  const kat = -(0.35 + 2.2 * u)
  const [z0, y0] = [19.5 + 24 * u, 12.2 - 52 * u * u]
  if (y0 < 0.2) return
  g.ustaw(0, SKOK, (s) => [z0 + s * Math.cos(kat), y0 + s * Math.sin(kat)], ET_X + bok * u * 8, SKOK, rodz)
}

// ───────────────────────── pasmo prześwietlenia ─────────────────────────

const RTG = '#123A50'
const SZ = 430
const SKOS = 110
const W = 1920
const HH = 1080
/** ta sama poza widziana w paśmie: płaski ciemny kadr, drukarka jak szkic, etykiety przygaszone, chipy na wierzchu */
const rtg = (p: Poza, chipy?: (d: Drukarka, t: number) => void, tlo = RTG): Poza => (d, t) => {
  const r = p(d, t)
  d.glina(1, '#5F8296')
  d.tasma.barwa(0.5)
  d.wydruk.barwa(0.5)
  d.napis.forEach((n) => (n.visible = false))
  chipy?.(d, t)
  return { kadr: r.kadr, ust: { ...r.ust, tlo, cien: 0.2, kluczSila: 1.5 } }
}
const pasmo = (x: number, sz = SZ) => `M${(x + SKOS).toFixed(1)} 0H${(x + sz + SKOS).toFixed(1)}L${(x + sz - SKOS).toFixed(1)} 1080H${(x - SKOS).toFixed(1)}Z`
const Brzegi: React.FC<{ x: number; sz?: number; kryc?: number }> = ({ x, sz = SZ, kryc = 1 }) => (
  <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
    {[x, x + sz].map((v, i) => <path key={i} d={`M${v + SKOS} -10L${v - SKOS} 1090`} stroke="#FFFFFF" strokeWidth={8} />)}
  </svg>
)
/** pasmo stojące w obrazie: x(t) = lewy brzeg w px */
const skan = (B: Budowa, od: number, doo: number, x: (t: number) => number, poza: Poza, sz: (t: number) => number = () => SZ) => {
  B.ujecie({ od, doo, poza, sc: (t) => pasmo(x(t), sz(t)) })
  B.N.push({ od, doo, el: (t) => <Brzegi x={x(t)} sz={sz(t)} /> })
}
/** Przejście: pasmo przejeżdża przez cały kadr, za nim jest już nowa scena. Wywołać po dodaniu nowej sceny. wPrawo = kierunek jazdy. */
const przeswietl = (B: Budowa, t: number, stara: Poza, o: { wPrawo?: boolean; dl?: number; chipy?: (d: Drukarka, t: number) => void; stareRtg?: Poza; g?: number } = {}) => {
  const { wPrawo = true, dl = 0.56, chipy, stareRtg, g = 0.6 } = o
  const A = -SZ - SKOS - 10
  const Z = W + SKOS + 10
  const x = (tt: number) => (wPrawo ? lerp(A, Z, k(tt, t, t + dl, Easing.bezier(0.45, 0.05, 0.6, 1))) : lerp(Z, A, k(tt, t, t + dl, Easing.bezier(0.45, 0.05, 0.6, 1))))
  B.ujecie({ od: t, doo: t + dl, poza: stara, sc: (tt) => { const v = x(tt) + SZ / 2; return wPrawo ? `M${v + SKOS} 0H2100V1080H${v - SKOS}Z` : `M-200 0H${v + SKOS}L${v - SKOS} 1080H-200Z` } })
  skan(B, t, t + dl, x, stareRtg ?? rtg(stara, chipy))
  B.dz('wysun', t + 0.12, g)
  B.dz('prad', t + 0.1, 0.18)
}

// ───────────────────────── film ─────────────────────────

const rfid = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { GUZ, EKR } = H

  // ═════ 1. Każda etykieta z nadrukiem VOID ═════
  const woj = T(1, 'void')
  const CZ = woj - 0.2
  const s2 = S(2)
  const c2 = s2 - 0.1
  /** chwile oderwania: co pół sekundy wychodzi następna etykieta */
  const OD1 = Array.from({ length: 12 }, (_, i) => 0.62 + i * 0.5)
  const KON1 = c2 - 0.3 // od tej chwili ostatnia etykieta zostaje w drukarce
  const C1 = OD1.filter((c) => c < KON1)
  const n1 = (t: number) => C1.reduce((s, c) => s + k(t, c, c + 0.34, IO), 0)
  const WYS = SKOK - 0.1
  const druk1 = (d: Drukarka, t: number) => {
    wlasne(d)
    const byly = C1.filter((c) => c <= t).length
    const w = t < C1[0] ? WYS * k(t, -0.3, 0.3, OUT) : WYS - SKOK * (byly - n1(t))
    const p = 3 * SKOK + (t < C1[0] ? w - WYS : SKOK * n1(t)) + WYS
    d.etykiety({ posuw: p - WYS + 0.05 + WYS, wystaje: w, druk: VOID })
    C1.filter((c) => c <= t).slice(-3).forEach((c, j, A) => spada(d, (byly - A.length + j) % 3, t - c, VOID, (((byly - A.length + j) * 7) % 5) / 5 - 0.4))
    return w
  }
  const k1: Kl[] = [
    { t: 0, az: 22, el: 33, d: 27, cel: [1.8, 11.4, 21], fov: 28 },
    { t: CZ - 0.1, az: 6, el: 27, d: 33, cel: [1.6, 11, 21], fov: 28 },
    { t: CZ + 0.22, az: -11, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: s2 - 0.34, az: -5, el: 5, d: 105, cel: [0, 23.2, 0], fov: 28 },
    { t: s2 + 0.5, az: 4, el: 22, d: 70, cel: [1, 16, 10], fov: 28 },
  ]
  const s1w = haslo({ tx: 'VOID', ref: lot(CZ + 0.5, k1, { dryf: 0 }), szer: 0.7 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    druk1(d, t)
    s1w(d, c, oknoSlowa(t, CZ + 0.23, s2 - 0.32), '#FFFFFF', { dy: -0.9 * (1 - k(t, CZ + 0.23, CZ + 0.5, OUT)) })
    return c
  }
  const p1c: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: CZ, krag: { p: punkt(2.6), dl: 0.25 }, poza: p1c })
  B.dz('szum', 0.1, 0.35)
  C1.forEach((c) => { B.dz('druk', c, 0.3, { dl: 0.3 }); B.dz('oderwij', c + 0.02, c > CZ ? 0.2 : 0.35) })
  B.dz('uderzenie', CZ + 0.24, 0.95)

  // ═════ 2. Pasmo staje na etykiecie: chip bez zapisu ═════
  const nie2 = T(2, 'nie')
  const chi = T(2, 'chipa')
  const ozn = T(2, 'oznacza')
  const nud = T(2, 'nieudaną')
  const s3 = S(3)
  const c3 = s3 - 0.1
  const k2: Kl[] = [
    { t: c2, az: -20, el: 36, d: 34, cel: [1.4, 11.6, 20.6], fov: 28 },
    { t: nie2, az: -7, el: 47, d: 24, cel: [1.85, 11.7, 21.4], fov: 28 },
    { t: ozn, az: 4, el: 50, d: 21.5, cel: [1.85, 11.7, 21.4], fov: 28 },
    { t: c3 + 0.5, az: 12, el: 46, d: 23, cel: [1.85, 11.7, 21.4], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    etVoid(d)
    const c = lot(t, k2)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const chip2 = (d: Drukarka) => d.op.chipNaTorze(0, srodek(P2, 0))
  const Xch = (t: number) => naEkran(lot(t, k2), punkt(srodek(P2, 0)))[0]
  // pasmo wjeżdża z lewej, staje na chipie, potem się cofa
  const SZ2 = (t: number) => lerp(SZ, 900, k(t, nie2 - 0.1, chi, IO))
  const X2 = (t: number) => lerp(-SZ - SKOS - 20, Xch(t) - SZ2(t) / 2, k(t, s2 + 0.5, nie2, IO)) - (Xch(t) + 900) * k(t, ozn + 0.1, nud - 0.1, IN)
  const p2x = rtg(p2, chip2)
  B.ujecie({ od: c2, poza: p2 })
  przeswietl(B, c2, p1c, { chipy: (d) => d.op.chipNaTorze(0, 2.6) })
  skan(B, s2 + 0.5, nud, X2, p2x, SZ2)
  B.podpis('chip RFID', punkt(srodek(P2, 0)), nie2 + 0.02, ozn - 0.06, 250, 250)
  B.napis('chip bez zapisu', chi - 0.1, ozn + 0.24)
  // przekreślenie etykiety: drukarka oznacza ją jako nieudaną
  B.N.push({
    od: nud - 0.1,
    doo: c3 + 0.02,
    el: (t, c) => {
      const s0 = srodek(P2, 0)
      const q = (x: number, s: number) => naEkran(c, punkt(s, x))
      const [a1, a2, b1, b2] = [q(ET_X + 0.7, s0 + 2.1), q(ET_X + SZER - 0.7, s0 - 2.1), q(ET_X + SZER - 0.7, s0 + 2.1), q(ET_X + 0.7, s0 - 2.1)]
      const li = (a: [number, number], b: [number, number], u: number) => `M${a[0]} ${a[1]}L${lerp(a[0], b[0], u)} ${lerp(a[1], b[1], u)}`
      const ile = 1 - k(t, c3 - 0.2, c3 - 0.02, IN) // kreski cofają się, zanim wejdzie następna scena
      return ile < 0.01 ? null : (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={li(a1, a2, ile * k(t, nud - 0.06, nud + 0.1, OUT))} stroke={CZERW} strokeWidth={26} strokeLinecap="round" />
          {t > nud + 0.06 && <path d={li(b1, b2, ile * k(t, nud + 0.06, nud + 0.22, OUT))} stroke={CZERW} strokeWidth={26} strokeLinecap="round" />}
        </svg>
      )
    },
  })
  B.dz('klik', nie2, 0.7)
  B.dz('uderzenie', nud + 0.02, 0.6)
  B.dz('uderzenie', nud + 0.16, 0.6)

  // ═════ 3. Trzy etykiety: w jednej nie ma chipa; RFID Gen 2 ═════
  const mus = T(3, 'musi')
  const chi3 = T(3, 'chip')
  const std = T(3, 'standardzie')
  const gen = T(3, 'drugiej')
  const s4 = S(4)
  const c4 = s4 - 0.1
  const Y3 = 60
  const XE = [-11.2, 0, 11.2]
  const k3: Kl[] = [
    { t: c3, az: -16, el: 9, d: 52, cel: [0, Y3, 0], fov: 28 },
    { t: chi3, az: -3, el: 6, d: 47, cel: [0, Y3, 0], fov: 28 },
    { t: c4 + 0.4, az: 9, el: 5, d: 45, cel: [0.3, Y3, 0], fov: 28 },
  ]
  const ZAM = std + 0.1 // etykieta bez chipa odwraca się i wraca z chipem
  const ob3 = (t: number) => Math.PI * 2 * k(t, ZAM - 0.1, ZAM + 0.5, IO)
  const p3: Poza = (d, t) => {
    tylkoPustka(d)
    const w = wlasne(d)
    w.luzne.forEach((m, i) => {
      m.visible = true
      const we = k(t, c3 - 0.1 + i * 0.07, c3 + 0.5 + i * 0.07, OUT)
      m.position.set(XE[i], Y3 + lerp(-16, 0, we), 0)
      m.rotation.set(0, i === 2 ? ob3(t) : 0, 0)
    })
    return { kadr: lot(t, k3), ust: jasno({ podloga: false, klucz: [-14, 30 + Y3, 44], cienCel: [0, Y3, 0], cienR: 26 }) }
  }
  const p3x = rtg(p3, (d, t) => {
    const w = wlasne(d)
    w.luzne.forEach((m, i) => {
      ;(m.material as THREE.MeshStandardMaterial).color.setScalar(0.5)
      if (i === 2 && t < ZAM + 0.2) return
      d.op.chip(i, [m.position.x, m.position.y, 0.06], [0, m.rotation.y, 0])
      ;(d.op.chipy[i].material as THREE.MeshBasicMaterial).depthTest = false
    })
  })
  const X3 = (t: number) => {
    const na = (i: number, u: number) => naEkran(lot(u, k3), [XE[i], Y3, 0])[0] - SZ / 2
    const A = -SZ - SKOS - 20
    const j = k(t, mus - 0.35, mus + 0.05, IO)
    const l = k(t, mus + 0.12, chi3 + 0.25, IO)
    const m = k(t, gen + 0.3, gen + 0.9, IN)
    return lerp(lerp(lerp(A, na(0, t), j), na(2, t), l), W + SKOS + 20, m)
  }
  const SZ3 = (t: number) => lerp(SZ, 520, k(t, mus, chi3))
  B.ujecie({ od: c3, poza: p3 })
  przeswietl(B, c3, p2, { wPrawo: false, chipy: chip2 })
  skan(B, mus - 0.35, c4, X3, p3x, SZ3)
  const znak = (i: number, od: number, doo: number, ok: boolean) =>
    B.N.push({
      od,
      doo,
      el: (t, c) => {
        const [x, y] = naEkran(c, [XE[i], Y3 - 5.1, 0])
        const s = k(t, od, od + 0.2, Easing.bezier(0.2, 1.6, 0.4, 1)) * (1 - k(t, doo - 0.1, doo))
        return (
          <svg width={150} height={150} viewBox="-75 -75 150 150" style={{ position: 'absolute', left: x - 75, top: y - 75, transform: `scale(${s})` }}>
            <circle r={62} fill={ok ? ZIEL : CZERW} />
            <path d={ok ? 'M-28 2L-8 22L30 -20' : 'M-23 -23L23 23M23 -23L-23 23'} fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )
      },
    })
  const KZ = c4 - 0.06
  znak(0, mus + 0.1, KZ, true)
  znak(1, mus + 0.36, KZ, true)
  znak(2, chi3 + 0.3, ZAM, false)
  znak(2, ZAM + 0.42, KZ, true)
  B.napis('chip w każdej etykiecie', T(3, 'każdej') - 0.04, std - 0.1)
  B.napis('RFID Gen 2', gen - 0.06, c4 - 0.04)
  for (const x of [0, 0.08, 0.16]) B.dz('wysun', c3 + 0.2 + x, 0.35)
  B.dz('klik', mus + 0.12, 0.7)
  B.dz('klik', mus + 0.38, 0.7)
  B.dz('uderzenie', chi3 + 0.32, 0.6)
  B.dz('nasun', ZAM + 0.2, 0.5)
  B.dz('klik', ZAM + 0.44, 0.8)

  // ═════ 4. Kalibracja etykiet: lot przez menu ═════
  const men = T(4, 'menu')
  const pri = T(4, 'druk')
  const sen = T(4, 'czujniki')
  const man = T(4, 'ręczna')
  const kal = T(4, 'kalibracja', 2)
  const s5 = S(5)
  const c5 = s5 - 0.1
  const SENS: StanEkranu = { e: 'menu', sensory: true }
  lotMenu(B, [
    { od: c4, e: { e: 'home', stan: 'idle' } },
    { od: men + 0.08, e: { e: 'menu' }, tr: sen, traf: 2, r: R_LISTA(2) },
    { od: sen + 0.26, e: SENS, tr: man + 0.06, traf: 3, r: R_LISTA(3) },
  ], c5 + 0.5, { talia: { od: kal + 0.02, kon: c5 - 0.12 } })
  const p4 = B.U[B.U.length - 1].poza
  przeswietl(B, c4, p3, { chipy: (d) => wlasne(d).luzne.forEach((m, i) => d.op.chip(i, [m.position.x, m.position.y, 0.06], [0, 0, 0])) })
  B.sciezka([['Menu', men - 0.04], ['Print', pri - 0.04], ['Sensors', sen - 0.04], ['Manual Calibration', man - 0.04]], c5 - 0.02)
  B.napis('kalibracja etykiet', T(4, 'kalibracja') - 0.04, men - 0.14, { y: 22 })
  B.dz('szum', c4 + 0.2, 0.3)

  // ═════ 5. FEED: jedna etykieta wystaje ═════
  const fid = T(5, 'wysuwu')
  const wys5 = T(5, 'wysunie')
  const jed = T(5, 'jedna')
  const odr = T(5, 'nie')
  const s6 = S(6)
  const c6 = s6 - 0.1
  const G = GUZ(1)
  const k5: Kl[] = [
    { t: c5, az: -24, el: 8, d: 88, cel: [-1, 15, 8], fov: 28 },
    { t: T(5, 'naciśnij'), az: -10, el: 7, d: 27, cel: [G[0] + 2.4, G[1] + 0.6, G[2]], fov: 28 },
    { t: fid + 0.15, az: -4, el: 8, d: 24, cel: [G[0] + 2.6, G[1] + 0.4, G[2]], fov: 28 },
    { t: jed + 0.1, az: 22, el: 25, d: 34, cel: [0.6, 11.8, 20.6], fov: 28 },
    { t: odr + 0.2, az: 31, el: 27, d: 27, cel: [1.8, 11.8, 20.8], fov: 28 },
    { t: c6 + 0.5, az: 38, el: 25, d: 26, cel: [1.8, 11.8, 20.8], fov: 28 },
  ]
  const w5 = (t: number) => -1.2 + (SKOK + 1.15) * k(t, fid + 0.08, wys5 + 0.5, IO)
  const p5 = (d: Drukarka, t: number): Kadr => {
    const w = w5(t)
    d.etykiety({ posuw: 3 * SKOK + w + 0.05, wystaje: w, druk: 'puste' })
    d.wcisnij(1, wcis(t, fid))
    return lot(t, k5)
  }
  const p5z: Poza = (d, t) => { const c = p5(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  B.ujecie({ od: c5, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: odr - 0.2, krag: { p: punkt(2.6), dl: 0.36 }, poza: p5z })
  przeswietl(B, c5, p4, { wPrawo: false })
  B.podpis('FEED', [G[0], G[1], G[2]], T(5, 'naciśnij') + 0.02, wys5 - 0.2, 340, -90)
  B.napis('jedna etykieta', jed - 0.04, odr - 0.1)
  B.napis('nie odrywaj jej', odr - 0.02, c6 - 0.06)
  B.dz('guziki', fid, 1)
  B.dz('druk', fid + 0.1, 0.35, { dl: wys5 + 0.35 - fid })
  B.dz('klik', odr, 0.6)

  // ═════ 6a. Menu RFID › RFID Calibrate ═════
  const men6 = T(6, 'menu')
  const wyb = T(6, 'wybierz')
  const kal6 = T(6, 'kalibrację')
  const dru = T(6, 'drukarka')
  const c6b = dru - 0.2
  const RF: [string, 0 | 1, string?][] = [['RFID Status', 1], ['RFID Test', 1], ['RFID Calibrate', 1], ['Read Power', 1], ['Write Power', 1]]
  lotMenu(B, [
    { od: c6, e: { e: 'home', stan: 'idle' } },
    { od: men6 + 0.3, e: { e: 'lista', karta: 3, nag: 'RFID', poz: RF }, tr: wyb + 0.1, traf: 2, r: R_LISTA(2) },
    { od: wyb + 0.36, e: { e: 'rfidkal', stan: 'start' }, tr: kal6 + 0.3, traf: true },
  ], c6b + 0.6)
  const p6m = B.U[B.U.length - 1].poza
  przeswietl(B, c6, p5z, { chipy: (d, t) => { for (let i = 0; i < 3; i++) d.op.chipNaTorze(i, srodek(3 * SKOK + w5(t) + 0.05, i)) } })
  B.sciezka([['Menu', men6 - 0.04], ['RFID', T(6, 'er') - 0.02], ['RFID Calibrate', wyb - 0.06]], c6b - 0.02)

  // ═════ 6b. Cały kadr prześwietlony: etykieta szuka miejsca nad anteną ═════
  const mie = T(6, 'miejsce')
  const nad = T(6, 'nad')
  const ant = T(6, 'anteną')
  const s7 = S(7)
  const c7 = s7 - 0.1
  const SA = (() => { let s = 0; while (tor(s)[0] > 14.65) s -= 0.01; return s })()
  const S6 = (t: number) => {
    const q: [number, number][] = [[c6b + 0.3, 2.6], [c6b + 0.95, SA - 3.4], [mie + 0.25, SA + 2.1], [mie + 0.6, SA - 1.3], [nad - 0.02, SA]]
    for (let i = 0; i < q.length - 1; i++) if (t < q[i + 1][0]) return lerp(q[i][1], q[i + 1][1], k(t, q[i][0], q[i + 1][0], IO))
    return SA
  }
  const ZI6 = nad
  const k6: Kl[] = [
    { t: c6b, az: 42, el: 30, d: 44, cel: [1.4, 11.4, 15.5], fov: 28 },
    { t: mie, az: 30, el: 42, d: 33, cel: [1.4, 11.2, 15.6], fov: 28 },
    { t: ant, az: 18, el: 60, d: 28, cel: [1.4, 11.2, 15], fov: 28 },
    { t: c7 + 0.5, az: 12, el: 62, d: 27, cel: [1.4, 11.2, 15], fov: 28 },
  ]
  const p6 = (d: Drukarka, t: number): Kadr => {
    odlec(d, 1)
    d.czesci.sciana.visible = true
    for (const g of [d.glowica, d.kalka, d.rolka, d.wieszak]) g.visible = false
    const s = S6(t)
    d.etykiety({ posuw: s + 0.5 * SKOK + 3 * SKOK, wystaje: s + SKOK / 2 + 0.1, druk: 'puste', od: -13 })
    d.rolka.visible = d.wieszak.visible = false
    return lot(t, k6)
  }
  const chip6 = (kol: string) => (d: Drukarka, t: number) => {
    wlasne(d)
    d.op.antena.visible = true
    const s = S6(t)
    d.op.chipNaTorze(0, s)
    d.op.chipNaTorze(1, s - SKOK, 1, 0.35)
    const [z, y] = tor(SA)
    const bl = clamp01(1.25 - Math.abs(s - SA) / 4.2)
    d.op.falowanie([ET_X + SZER / 2, y + 0.25, z], [-Math.PI / 2 - 0.2, 0, 0], t, 5.2, kol, 0.35 + 0.65 * bl, 4)
  }
  const p6x = rtg((d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }, chip6('#7FD1F2'))
  const p6z = rtg((d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }, chip6('#FFFFFF'), ZIEL)
  B.ujecie({ od: c6b, poza: p6x })
  B.ujecie({ od: ZI6, krag: { p: punkt(SA), dl: 0.34 }, poza: p6z })
  przeswietl(B, c6b, p6m, { wPrawo: false, stareRtg: p6x })
  B.podpis('chip', (t) => punkt(S6(t)), T(6, 'znajdzie') - 0.02, mie + 0.2, 300, -200)
  B.podpis('antena', [-1.2, 11.3, 15.7], mie + 0.3, ZI6 - 0.02, -260, 220)
  B.napis('chip nad anteną', ZI6 + 0.06, c7 - 0.04)
  B.dz('druk', c6b + 0.3, 0.3, { dl: nad - c6b - 0.3 })
  B.dz('klik', ZI6, 1)
  B.dz('lampka', ZI6 + 0.04, 0.8)

  // ═════ 7. RFID Test: odczyt i zapis, GOTOWE ═════
  const tes = T(7, 'er') + 0.4
  const odc = T(7, 'okej', 1)
  const zap = T(7, 'okej', 2)
  const got = T(7, 'gotowe')
  const s8 = S(8)
  const ZI = got - 0.22
  const c8 = s8 - 0.06
  lotMenu(B, [
    { od: c7, e: { e: 'lista', karta: 3, nag: 'RFID', poz: RF }, tr: T(7, 'teście') + 0.06, traf: 1, r: R_LISTA(1) },
    { od: T(7, 'teście') + 0.4, e: (t) => ({ e: 'rfidtest', odczyt: t > odc, zapis: t > zap }), tr: tes + 0.02, traf: true },
  ], ZI + 0.5)
  przeswietl(B, c7, p6z, { stareRtg: p6x })
  B.sciezka([['RFID', c7 + 0.2], ['RFID Test', T(7, 'teście') - 0.02]], ZI - 0.04)
  B.dz('klik', odc, 1)
  B.dz('klik', zap, 1)
  const k7: Kl[] = [
    { t: ZI, az: 10, el: 5, d: 112, cel: [0, 23.2, 0], fov: 28 },
    { t: c8 + 0.5, az: 3, el: 5, d: 105, cel: [0, 23.2, 0], fov: 28 },
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot(ZI + 0.5, k7, { dryf: 0 }), szer: 0.74 })
  const OD7 = [ZI + 0.2, ZI + 0.66, ZI + 1.12]
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    const byly = OD7.filter((x) => x <= t).length
    const w = WYS - SKOK * (byly - OD7.reduce((s, x) => s + k(t, x, x + 0.32, IO), 0))
    d.etykiety({ posuw: 3 * SKOK + w + 0.05, wystaje: w, druk: 'druk' })
    OD7.forEach((x, i) => spada(d, i, t - x, 'druk', i / 3 - 0.3))
    s7w(d, c, oknoSlowa(t, ZI + 0.24, c8 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI + 0.24, ZI + 0.5, OUT)) })
    return c
  }
  const p7z: Poza = (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } }
  B.ujecie({ od: ZI, krag: { p: [0, 59.4, 0], dl: 0.25 }, poza: p7z })
  B.dz('uderzenie', ZI + 0.25, 0.95)
  OD7.forEach((x) => B.dz('oderwij', x, 0.25))

  // ═════ 8. Pokrywa zamknięta, inne czytniki dalej ═════
  const zam = T(8, 'zamknij')
  const pok = T(8, 'pokrywę')
  const ods = T(8, 'odsuń')
  const inn = T(8, 'inne')
  const s9 = S(9)
  const c9 = s9 - 0.1
  const k8: Kl[] = [
    { t: c8, az: 44, el: 12, d: 104, cel: [5, 17, 0], fov: 28 },
    { t: pok + 0.3, az: 34, el: 14, d: 110, cel: [2, 16, 0], fov: 28 },
    { t: inn, az: 12, el: 19, d: 144, cel: [0, 13, 0], fov: 28 },
    { t: c9 + 0.5, az: 4, el: 20, d: 152, cel: [0, 13, 0], fov: 28 },
  ]
  const ZP = pok + 0.36
  const p8: Poza = (d, t) => {
    d.otworz(1 - k(t, zam - 0.02, ZP, Easing.bezier(0.5, 0, 0.85, 0.75)))
    etVoid(d)
    const c = lot(t, k8)
    return { kadr: c, ust: jasno({ ...cien(c), cienR: 46 }) }
  }
  const chip8 = (d: Drukarka) => { d.op.chipNaTorze(0, srodek(P2, 0)) }
  B.ujecie({ od: c8, poza: p8 })
  przeswietl(B, c8, p7z, { wPrawo: false, chipy: (d) => d.op.chipNaTorze(0, 2.6) })
  B.napis('zamknij pokrywę', zam - 0.02, ods - 0.1)
  B.napis('inne czytniki RFID dalej', inn - 0.04, c9 - 0.04)
  B.dz('pokrywa', ZP - 0.06, 1)
  // obce czytniki: schemat 2D, fale najpierw sięgają drukarki, potem odjeżdżają razem ze źródłem
  B.N.push({
    od: ods - 0.2,
    doo: c9,
    el: (t, c) => {
      const we = k(t, ods - 0.2, ods + 0.1, OUT) * (1 - k(t, c9 - 0.24, c9 - 0.04, IN))
      const u = k(t, inn - 0.1, T(8, 'czytniki') + 0.45, IO)
      const kol = u > 0.75 ? '#5B6873' : CZERW
      const [, gr] = naEkran(c, [0, 0.1, 6])
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
          {[-1, 1].map((s) => {
            const [x0] = naEkran(c, [s * 34, 10, 6])
            const x = lerp(x0, s < 0 ? 180 : W - 180, u)
            const y = gr - 190
            const R = lerp(Math.abs(x0 - naEkran(c, [s * 9, 10, 6])[0]), 170, u)
            return (
              <g key={s} opacity={we}>
                {[0, 1, 2].map((i) => {
                  const f = ((t * 1.1 + i / 3) % 1 + 1) % 1
                  const r = 84 + (R - 84) * f
                  const a = 0.72
                  const [cx, cy] = [Math.cos(a) * r, Math.sin(a) * r]
                  return <path key={i} d={`M${x - s * cx} ${y - cy}A${r} ${r} 0 0 ${s < 0 ? 1 : 0} ${x - s * cx} ${y + cy}`} fill="none" stroke={kol} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(Math.PI * f)} />
                })}
                <circle cx={x} cy={y} r={74} fill="#13202B" />
                <g transform={`translate(${x} ${y}) scale(${-s * 1.36} 1.36)`} fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round">
                  <circle cx={-20} r={6} fill="#FFFFFF" stroke="none" />
                  <path d="M-6 -15A21 21 0 0 1 -6 15M8 -26A37 37 0 0 1 8 26" />
                </g>
              </g>
            )
          })}
        </svg>
      )
    },
  })
  B.dz('wysun', inn + 0.1, 0.7)
  B.dz('szum', ods, 0.3)

  // ═════ 9a. Nie pomogło: pasmo staje na module RFID ═════
  const mod = T(9, 'moduł')
  const nap = T(9, 'naprawy')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.12
  const k9: Kl[] = [
    { t: c9, az: 30, el: 17, d: 84, cel: [1, 15, 6], fov: 28 },
    { t: mod + 0.1, az: 24, el: 26, d: 46, cel: [1.4, 12.6, 14], fov: 28 },
    { t: zgl + 0.6, az: 14, el: 30, d: 42, cel: [1.4, 12.4, 14.5], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    etVoid(d)
    const c = lot(t, k9)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  // w paśmie nie ma obudowy ani głowicy: widać samą antenę pod etykietami
  const p9x = rtg((d, t) => {
    const r = p9(d, t)
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const g of [d.glowica, d.kalka]) g.visible = false
    return r
  }, (d, t) => {
    d.op.antena.visible = true
    for (let i = 0; i < 2; i++) d.op.chipNaTorze(i, srodek(P2, i), 1, i ? 0.35 : 1)
    const u = k(t, nap - 0.2, nap + 0.2)
    const [z, y] = tor(SA)
    d.op.falowanie([ET_X + SZER / 2, y + 0.25, z], [-Math.PI / 2 - 0.2, 0, 0], t, 3.4, '#FF6A5E', 0.9 * (1 - u), 4)
  })
  const Xan = (t: number) => naEkran(lot(t, k9), [1.6, 11, 15.5])[0]
  const SZ9 = (t: number) => lerp(SZ, 820, k(t, mod - 0.1, mod + 0.5, IO))
  // pasmo wchodzi z prawej, a przed zgłoszeniem zjeżdża z kadru w lewo
  const X9 = (t: number) => lerp(lerp(W + SKOS + 20, Xan(t) - SZ9(t) / 2, k(t, T(9, 'pomogło'), mod + 0.2, IO)), -SZ9(t) - SKOS - 30, k(t, KON - 0.42, KON - 0.02, IN))
  B.ujecie({ od: c9, poza: p9 })
  przeswietl(B, c9, p8, { chipy: chip8 })
  skan(B, T(9, 'pomogło'), KON, X9, p9x, SZ9)
  B.podpis('moduł RFID', [-1.2, 11.3, 15.7], mod + 0.16, KON - 0.5, -330, 240)
  B.dz('klik', mod + 0.2, 0.7)
  B.dz('uderzenie', nap, 0.4)

  // ═════ 9b. Zgłoszenie ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: EKR })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  przeswietl(B, KON, p9, { wPrawo: false, stareRtg: p9x })
  B.dz('wysun', KON - 0.34, 0.4)
  return q
}

export const Zt231rRfidVoid = utworzFilm('ZT231', rfid)
