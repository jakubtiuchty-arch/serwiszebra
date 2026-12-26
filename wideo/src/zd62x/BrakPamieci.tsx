import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { DOT, LCD } from './ekrany'
import { SKOK, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { ROZMIAR, monitorOkien, warstwa } from './okna'
import { samBlat } from './zblizenie'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, haslo, kl, nazwaNaStart, odl, oknoSlowa, scenaKoncowa, stan, swiatlo, utworzFilm, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Brak pamięci: pierwsza dioda świeci na żółto, trzecia miga, na ekranie OUT OF MEMORY i drugi wiersz z tym, czego drukarka nie zapisała.
// Motyw: pola pamięci. Kadr jest podzielony na 16 × 9 równych pól. Na początku pola zapełniają się rzędami, a gdy zajmą wszystko,
// kadr robi się żółty i nowy plik odbija się od pełnej pamięci. Potem scena po scenie pola się zwalniają: za szeroka etykieta, za ciężki
// projekt, stare pliki, pamięć robocza. Na końcu etykieta mieści się w pamięci. Pola zmieniają też sceny: kadr przechodzi pole po polu.

type P2 = [number, number]
const NIC = 'M0 0Z'
const BOK = 120
const [KOL, RZ] = [16, 9]
const WOLNE = '#D8E0E4'
const ZAJ = '#AFBEC7'
const ZOL2 = '#FFC62B'
const SVG: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>
/** stała liczba 0..1 dla pola */
const los = (i: number, j: number) => { const x = Math.sin(i * 12.9898 + j * 78.233 + 4.1) * 43758.5453; return x - Math.floor(x) }

// ───────────────────────── ściana pól za drukarką ─────────────────────────

/** znaki plików: obrazek, litery, wzór etykiety, podpis */
const znak = (typ: string) => {
  const [w, h] = typ.startsWith('t:') ? [900, 200] : [480, 480]
  const q = plotno(w, h)
  const c = q.getContext('2d')!
  c.fillStyle = c.strokeStyle = TUSZ
  if (typ.startsWith('t:')) {
    c.font = `800 128px ${FONT}`
    c.letterSpacing = '-4px'
    c.textAlign = 'center'
    c.fillText(typ.slice(2), w / 2, 142)
  } else if (typ === 'grafika') {
    c.lineWidth = 34
    c.beginPath(); c.roundRect(40, 80, 400, 320, 40); c.stroke()
    c.beginPath(); c.arc(150, 178, 36, 0, 7); c.fill()
    c.beginPath(); c.moveTo(78, 366); c.lineTo(182, 250); c.lineTo(240, 306); c.lineTo(314, 200); c.lineTo(402, 366); c.closePath(); c.fill()
  } else if (typ === 'czcionka') {
    c.font = `800 330px ${FONT}`
    c.letterSpacing = '-16px'
    c.textAlign = 'center'
    c.fillText('Aa', 232, 356)
  } else {
    c.lineWidth = 34
    c.beginPath(); c.roundRect(40, 80, 400, 320, 40); c.stroke()
    let x = 92
    for (const s of [22, 10, 14, 30, 10, 18, 26, 12, 20]) { c.fillRect(x, 134, s, 130); x += s + 17 }
    c.fillRect(92, 302, 210, 38)
  }
  return new THREE.MeshBasicMaterial({ map: tekstura(q), transparent: true, toneMapped: false, depthWrite: false })
}
type Pole = { kol: string; s?: number }
type Ikona = { typ: string; x: number; y: number; w: number; s?: number }
type Sciana = { g: THREE.Group; w: THREE.InstancedMesh[]; ik: Map<string, THREE.Mesh>; ile: number[] }
const SCIANY = new WeakMap<DrukarkaFilm, Sciana>()
/**
 * Pola pamięci za drukarką, dokładnie na siatce kadru: spod = kolor pola pod spodem (null = nic), wierzch = pole zajęte i jego wielkość 0..1.
 * Ściana stoi daleko za drukarką i jest prostopadła do kamery, więc drukarka i jej cień zawsze leżą na wierzchu.
 */
const pola = (d: DrukarkaFilm, c: Kadr, o: { spod?: (i: number, j: number) => string | null; wierzch?: (i: number, j: number) => Pole | null; ikony?: Ikona[] }) => {
  let S = SCIANY.get(d)
  if (!S) {
    const g = new THREE.Group()
    const r = 0.07
    const f = new THREE.Shape()
    const a = 0.5 - r
    f.moveTo(-a, -0.5); f.lineTo(a, -0.5); f.absarc(a, -a, r, -Math.PI / 2, 0, false)
    f.lineTo(0.5, a); f.absarc(a, a, r, 0, Math.PI / 2, false)
    f.lineTo(-a, 0.5); f.absarc(-a, a, r, Math.PI / 2, Math.PI, false)
    f.lineTo(-0.5, -a); f.absarc(-a, -a, r, Math.PI, 1.5 * Math.PI, false)
    const geo = new THREE.ShapeGeometry(f, 5)
    const w = [0, 1].map((n) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), KOL * RZ)
      m.setColorAt(0, new THREE.Color('#FFFFFF'))
      m.frustumCulled = false
      m.position.z = n
      g.add(m)
      return m
    })
    g.visible = false
    d.g.add(g)
    S = { g, w, ik: new Map(), ile: [0, 0] }
    const q = S
    SCIANY.set(d, q)
    d.poZeruj.push(() => { q.g.visible = false; q.ik.forEach((m) => (m.visible = false)) })
  }
  const { g, w, ik } = S
  g.visible = true
  const D = Math.min(330, 2.2 * odl(c) + 40)
  const oko = new THREE.Vector3(...c.poz)
  const M = new THREE.Matrix4().lookAt(oko, new THREE.Vector3(...c.cel), new THREE.Vector3(0, 1, 0))
  g.quaternion.setFromRotationMatrix(M)
  g.position.copy(oko).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(g.quaternion), D)
  g.scale.setScalar((2 * D * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080)
  const T = new THREE.Matrix4()
  const kol = new THREE.Color()
  const wpisz = (m: THREE.InstancedMesh, f: (i: number, j: number) => Pole | null) => {
    let n = 0
    for (let j = 0; j < RZ; j++)
      for (let i = 0; i < KOL; i++) {
        const p = f(i, j)
        const s = p ? (p.s ?? 1) * (BOK - 8) : 0
        if (!p || s < 1) continue
        T.makeScale(s, s, 1)
        T.setPosition((i + 0.5) * BOK - 960, 540 - (j + 0.5) * BOK, 0)
        m.setMatrixAt(n, T)
        m.setColorAt(n, kol.set(p.kol))
        n++
      }
    m.count = n
    m.visible = n > 0
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }
  wpisz(w[0], (i, j) => { const q = o.spod?.(i, j); return q ? { kol: q } : null })
  wpisz(w[1], (i, j) => o.wierzch?.(i, j) ?? null)
  ;(o.ikony ?? []).forEach((q, n) => {
    if ((q.s ?? 1) <= 0.01) return
    const kl = `${q.typ}|${n}`
    let m = ik.get(kl)
    if (!m) {
      const mt = znak(q.typ)
      const o2 = (mt.map as THREE.Texture).image as HTMLCanvasElement
      m = new THREE.Mesh(new THREE.PlaneGeometry(1, o2.height / o2.width), mt)
      m.renderOrder = -1 // przed podłogą, która jest przezroczysta i zapisuje głębię
      g.add(m)
      ik.set(kl, m)
    }
    m.visible = true
    m.position.set(q.x - 960, 540 - q.y, 2)
    m.scale.setScalar(q.w * (q.s ?? 1))
  })
}
const wolne = () => WOLNE
const zolte = (i: number, j: number) => (los(i, j) > 0.5 ? ZOL2 : '#FBBE16')

// ───────────────────────── zmiana sceny pole po polu ─────────────────────────

/** ścieżka z pól: w(i, j) = wielkość pola 0..1 */
const sciezka = (w: (i: number, j: number) => number) => {
  let s = ''
  for (let j = 0; j < RZ; j++)
    for (let i = 0; i < KOL; i++) {
      const u = w(i, j)
      if (u <= 0.02) continue
      const b = BOK * u + (u > 0.985 ? 2 : 0)
      s += `M${((i + 0.5) * BOK - b / 2).toFixed(1)} ${((j + 0.5) * BOK - b / 2).toFixed(1)}h${b.toFixed(1)}v${b.toFixed(1)}h${(-b).toFixed(1)}Z`
    }
  return s || NIC
}
const DP = 0.17 // tyle rośnie jedno pole
/** chwila, w której rusza pole: fala od punktu p przez dl sekund */
const fala = (p: P2, i: number, j: number, dl: number) => {
  const r = (x: number, y: number) => Math.hypot(x - p[0], (y - p[1]) * 1.25)
  const m = Math.max(r(0, 0), r(1920, 0), r(0, 1080), r(1920, 1080))
  return (r((i + 0.5) * BOK, (j + 0.5) * BOK) / m) * dl + 0.05 * los(j, i)
}
const zmiana = (a: number, dl: number, p: P2 | (() => P2)) => {
  let q: P2 | null = null
  return (t: number) => {
    if (t <= a) return NIC
    if (t >= a + dl) return null
    q ??= typeof p === 'function' ? p() : p
    const z = q
    return sciezka((i, j) => { const s = a + fala(z, i, j, dl - DP - 0.05); return k(t, s, s + DP, OUT) })
  }
}

// ───────────────────────── rysunki płaskie ─────────────────────────

const Kom: React.FC<{ i: number; j: number; s?: number; kol: string; puste?: boolean }> = ({ i, j, s = 1, kol, puste }) => {
  if (s <= 0.02) return null
  const b = (BOK - 8) * s
  const [x, y] = [(i + 0.5) * BOK - b / 2, (j + 0.5) * BOK - b / 2]
  return (
    <g>
      <rect x={x} y={y} width={b} height={b} rx={8} fill={kol} />
      {puste && <path d={`M${x + b * 0.12} ${y + b * 0.5}L${x + b * 0.5} ${y + b * 0.12}M${x + b * 0.12} ${y + b * 0.88}L${x + b * 0.88} ${y + b * 0.12}M${x + b * 0.5} ${y + b * 0.88}L${x + b * 0.88} ${y + b * 0.5}`} stroke="#FFFFFF" strokeWidth={9 * s} strokeLinecap="round" />}
    </g>
  )
}
const PASKI = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 2, 1, 1, 3, 2, 2, 1, 3]
const Kod: React.FC<{ x: number; y: number; w: number; h: number; kol?: string }> = ({ x, y, w, h, kol = TUSZ }) => {
  const m = w / PASKI.reduce((a, b) => a + b, 0)
  let p = x
  return <g fill={kol}>{PASKI.map((v, i) => { const q = p; p += v * m; return i % 2 === 0 ? <rect key={i} x={q} y={y} width={v * m} height={h} /> : null })}</g>
}
const Obrazek: React.FC<{ x: number; y: number; w: number; h: number; kol?: string }> = ({ x, y, w, h, kol = TUSZ }) => (
  <g fill={kol}>
    <rect x={x} y={y} width={w} height={h} rx={14} fill="none" stroke={kol} strokeWidth={13} />
    <circle cx={x + w * 0.28} cy={y + h * 0.3} r={Math.min(w, h) * 0.09} />
    <path d={`M${x + w * 0.1} ${y + h * 0.88}L${x + w * 0.35} ${y + h * 0.52}L${x + w * 0.5} ${y + h * 0.7}L${x + w * 0.69} ${y + h * 0.38}L${x + w * 0.9} ${y + h * 0.88}Z`} />
  </g>
)

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, YG } = H
  const jasne = (c: Kadr) => swiatlo(c)
  const zam = (d: DrukarkaFilm) => d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  /** punkt na ekranie drukarki: x, y w pikselach rysunku ekranu */
  const E = H.z620 ? LCD : DOT
  const naLcd = (x: number, y: number): V3 => {
    const [lg, pg, , ld] = H.EKR.rogi
    const [u, v] = [x / E.w, y / E.h]
    return [0, 1, 2].map((i) => lg[i] + (pg[i] - lg[i]) * u + (ld[i] - lg[i]) * v) as V3
  }
  const ramka = ([a, b, c, d]: readonly [number, number, number, number]): V3[] => [naLcd(a, b), naLcd(c, b), naLcd(c, d), naLcd(a, d)]
  const WIERSZ = H.z620 ? ([[66, 90, 354, 134], [56, 136, 364, 180]] as const) : ([[100, 53, 382, 84], [160, 94, 322, 119]] as const)
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.95 : 0.75)]
  const DM = H.z620 ? 1.24 : 1.0
  const dzwZmiany = (a: number) => { B.dz('szum', a, 0.4); B.dz('guziki', a + 0.08, 0.45) }

  // ═════ 1. Pola pamięci zapełniają się rzędami, dioda świeci na żółto, pola zalewają kadr; komunikat na ekranie ═════
  const nz = nazwaNaStart(B, T(1, 'świeci') - 0.24)
  const FL = T(1, 'żółto') - 0.02
  const PEL = T(1, 'świeci') - 0.34 // rzędy zajęte aż do góry
  const s2 = S(2)
  const E1 = T(1, 'komunikat') + 0.04
  const zapel = (t: number) => (i: number, j: number): Pole | null => {
    const s = 0.3 + ((RZ - 1 - j + 0.86 * los(i, 40 + j)) / RZ) * (PEL - 0.3)
    return { kol: los(i, j) > 0.5 ? ZAJ : '#BBC8D0', s: k(t, s, s + 0.2, SPR) }
  }
  const k1: Kl[] = [
    ...nz.kad,
    kl(T(1, 'świeci') - 0.14, K.diody, { az: -9, dm: DM * 1.2, cel: DIO }),
    kl(FL, K.diody, { dm: DM * 1.02, cel: DIO }),
    kl(FL + 0.6, K.diody, { dm: DM * 0.96, cel: DIO }),
  ]
  const kd1 = (t: number) => lot(t, k1, { dryf: 0 })
  B.ujecie({
    od: 0,
    doo: FL + 0.6,
    poza: (d, t) => {
      const c = kd1(t)
      stan(d, H, 'pamiec', t, { z: 'gotowa', x: k(t, FL - 0.06, FL), faza: FL })
      zam(d)
      nz.rys(d, c, t)
      pola(d, c, { spod: wolne, wierzch: zapel(t) })
      return { kadr: c, ust: jasne(c) }
    },
  })
  const k1b: Kl[] = [
    kl(FL, K.przod, { az: 2, el: 15, dm: 1.3, cel: [0, YG * 0.9, 0] }),
    kl(FL + 0.7, K.przod, { az: -8, el: 13, dm: 1.12, cel: [0, YG * 0.56, 0] }),
    kl(E1 + 0.6, K.przod, { az: -5, el: 13, dm: 1.06, cel: [0, YG * 0.56, 0] }),
  ]
  const kd1b = (t: number) => lot(t, k1b, { dryf: 0 })
  B.ujecie({
    od: FL,
    doo: E1 + 0.6,
    sc: zmiana(FL, 0.56, () => naEkran(kd1(FL), H.LED) as P2),
    poza: (d, t) => { const c = kd1b(t); stan(d, H, 'pamiec', t, { faza: FL }); zam(d); pola(d, c, { wierzch: (i, j) => ({ kol: zolte(i, j) }) }); return { kadr: c, ust: zalane(ZOLTE, c) } },
  })
  const EK: Partial<Omit<Kl, 't'>> & { dm?: number } = { dm: H.z620 ? 1.16 : 1.0 }
  const k1c: Kl[] = [
    kl(E1, K.ekran, { ...EK, az: -10, dm: (EK.dm ?? 1) * 1.12 }),
    kl(T(1, 'out'), K.ekran, EK),
    kl(s2 + 0.5, K.ekran, { ...EK, dm: (EK.dm ?? 1) * 0.95 }),
  ]
  const p1c: Poza = (d, t) => { const c = lot(t, k1c, { dryf: 0 }); stan(d, H, 'pamiec', t, { faza: FL }); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: E1, doo: s2 + 0.5, sc: zmiana(E1, 0.5, () => naEkran(kd1b(E1), H.EKR.sr) as P2), poza: p1c })
  B.N.push({ od: T(1, 'out') - 0.02, doo: s2 + 0.1, poza: p1c, el: (t, c) => <Obwod t={t} od={T(1, 'out') - 0.02} doo={s2 + 0.08} kadr={c} P={ramka(WIERSZ[0])} kol={ZOLTE} ods={6} /> })
  for (let j = 0; j < 9; j++) B.dz('licznik', 0.36 + (j / 9) * (PEL - 0.3), 0.32)
  B.dz('lampka', FL - 0.02, 1)
  B.dz('uderzenie', FL + 0.2, 1)
  dzwZmiany(E1)
  B.dz('dotyk', T(1, 'out'), 0.8)

  // ═════ 2. BRAK PAMIĘCI; drugi wiersz mówi, czego nie zapisała; grafika i czcionka odbijają się od pełnej pamięci ═════
  const BR = T(2, 'zabrakło') - 0.02
  const E2 = T(2, 'drugi') - 0.4
  const WI = T(2, 'wiersz') - 0.06
  const W2 = T(2, 'przykład') - 0.26
  const ODB = [T(2, 'grafiki') + 0.06, T(2, 'czcionki') + 0.08]
  const s3 = S(3)
  const k2: Kl[] = [
    kl(s2, K.przod, { az: -10, el: 9, dm: 1.5, cel: [0, YG * 0.7, 0] }),
    kl(BR, K.przod, { az: -8, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(E2 + 0.6, K.przod, { az: -5, el: 8, dm: 1.4, cel: [0, YG * 0.7, 0] }),
  ]
  const kd2 = (t: number) => lot(t, k2, { dryf: 0 })
  const w2 = haslo({ tx: 'BRAK PAMIĘCI', ref: kd2((BR + E2) / 2), szer: 0.86 })
  B.ujecie({
    od: s2,
    doo: E2 + 0.6,
    sc: zmiana(s2, 0.5, [960, 540]),
    poza: (d, t) => {
      const c = kd2(t)
      stan(d, H, 'pamiec', t, { faza: FL })
      zam(d)
      pola(d, c, { wierzch: (i, j) => ({ kol: zolte(i, j) }) })
      w2(d, c, oknoSlowa(t, BR, E2 + 1), TUSZ)
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const k2b: Kl[] = [
    kl(E2, K.ekran, { ...EK, az: 6, dm: (EK.dm ?? 1) * 1.06 }),
    kl(WI, K.ekran, { ...EK, dm: (EK.dm ?? 1) * 0.96 }),
    kl(W2 + 0.5, K.ekran, { ...EK, dm: (EK.dm ?? 1) * 0.9 }),
  ]
  const p2b: Poza = (d, t) => { const c = lot(t, k2b, { dryf: 0 }); stan(d, H, 'pamiec', t, { faza: FL }); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: E2, doo: W2 + 0.5, sc: zmiana(E2, 0.5, () => naEkran(kd2(E2), H.EKR.sr) as P2), poza: p2b })
  B.N.push({ od: WI, doo: W2 + 0.1, poza: p2b, el: (t, c) => <Obwod t={t} od={WI} doo={W2 + 0.08} kadr={c} P={ramka(WIERSZ[1])} kol={ZOLTE} ods={6} /> })
  B.napis('drugi wiersz: czego nie zapisała', T(2, 'mówi') - 0.04, W2 + 0.02, { y: 940 })
  // pełna pamięć z lewej, pliki przylatują z prawej
  const gladka: Poza = (d) => { samBlat(d); const c = lot(0, [{ t: 0, az: 0, el: 5, d: 60, cel: [0, 8, 0], fov: 26 }], { dryf: 0 }); return { kadr: c, ust: { ...jasne(c), podloga: false } } }
  /** jak `gladka`, ale z wolnymi polami w całym kadrze */
  const zPolami: Poza = (d, t) => { const p = gladka(d, t); pola(d, p.kadr, { spod: wolne }); return p }
  const [PX, PY, PW, PH] = [1, 1, 8, 7] // pełna pamięć: kolumna, rząd, szerokość, wysokość
  B.ujecie({ od: W2, doo: s3 + 0.6, sc: zmiana(W2, 0.5, [1500, 540]), poza: zPolami })
  const Plik: React.FC<{ t: number; a: number; y: number; typ: 'grafika' | 'czcionka' }> = ({ t, a, y, typ }) => {
    const KR = (PX + PW) * BOK + 22 // tu kończy się pamięć
    const x = t < a ? lerp(2000, KR, k(t, a - 0.34, a, IN)) : KR + 230 * k(t, a, a + 0.34, OUT)
    const r = t < a ? 0 : 7 * k(t, a, a + 0.24, OUT) + 5 * drga(t, a, 5, 5)
    const sc = t < a ? 1 : 1 - 0.12 * Math.max(0, 1 - (t - a) / 0.1)
    return (
      <g transform={`translate(${x + 170} ${y}) rotate(${typ === 'grafika' ? r : -r}) scale(${sc} 1)`}>
        <rect x={-170} y={-170} width={340} height={340} rx={26} fill="#FFFFFF" stroke={TUSZ} strokeWidth={12} />
        {typ === 'grafika' ? <Obrazek x={-112} y={-88} w={224} h={176} /> : <text x={0} y={66} textAnchor="middle" fontFamily={FONT} fontSize={188} fontWeight={800} letterSpacing="-0.04em" fill={TUSZ}>Aa</text>}
      </g>
    )
  }
  B.N.push({
    od: W2,
    doo: s3 + 0.5,
    el: (t) => {
      const we = (i: number, j: number) => { const s = W2 + fala([1500, 540], i, j, 0.28) + 0.04; const w = s3 + fala([960, 540], i, j, 0.28); return k(t, s, s + 0.2, SPR) * (1 - k(t, w, w + 0.14, IN)) }
      const ud = ODB.reduce((a, b) => a + (t > b ? 9 * drga(t, b, 9, 7) : 0), 0)
      const o = k(t, W2 + 0.34, W2 + 0.5) * (1 - k(t, s3, s3 + 0.12))
      return (
        <SVG>
          <g transform={`translate(${-ud} 0)`}>
            {Array.from({ length: PW * PH }, (_, n) => { const [i, j] = [PX + (n % PW), PY + Math.floor(n / PW)]; return <Kom key={n} i={i} j={j} s={we(i, j)} kol={zolte(i, j)} /> })}
            <rect x={PX * BOK - 10} y={PY * BOK - 10} width={PW * BOK + 20} height={PH * BOK + 20} rx={20} fill="none" stroke={TUSZ} strokeWidth={14} opacity={o} />
            <text x={(PX + PW / 2) * BOK} y={(PY + PH / 2) * BOK - 28} textAnchor="middle" fontFamily={FONT} fontSize={148} fontWeight={800} letterSpacing="0.005em" fill={TUSZ} opacity={o}>pamięć</text>
            <text x={(PX + PW / 2) * BOK} y={(PY + PH / 2) * BOK + 140} textAnchor="middle" fontFamily={FONT} fontSize={148} fontWeight={800} letterSpacing="0.005em" fill={TUSZ} opacity={o}>pełna</text>
          </g>
          <g transform={`translate(${900 * k(t, s3 - 0.1, s3 + 0.22, IN)} 0)`}>
            <Plik t={t} a={ODB[0]} y={320} typ="grafika" />
            <Plik t={t} a={ODB[1]} y={760} typ="czcionka" />
          </g>
        </SVG>
      )
    },
  })
  dzwZmiany(s2)
  B.dz('uderzenie', BR + 0.08, 1)
  dzwZmiany(E2)
  B.dz('dotyk', WI, 0.8)
  dzwZmiany(W2)
  ODB.forEach((a) => { B.dz('szum', a - 0.3, 0.4); B.dz('uderzenie', a, 1); B.dz('klik', a + 0.02, 0.5) })

  // ═════ 3. Bez ekranu: okienko z rzędem diod, pierwsza świeci na żółto, trzecia miga ═════
  const PI = T(3, 'pierwsza') - 0.04
  const TR = T(3, 'trzecia') - 0.04
  const MI = T(3, 'miga') - 0.04
  const s4 = S(4)
  const [OX, OY, OW, OH] = [1, 2, 14, 5] // okienko w polach
  const DI3: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 1.1 : 0.6)] // rząd diod nisko w okienku: ekranu nie ma w kadrze
  const k3: Kl[] = [
    kl(s3, K.diody, { az: 3, dm: DM * 1.02, cel: DI3 }),
    kl(s4 + 0.5, K.diody, { az: 1, dm: DM * 0.94, cel: DI3 }),
  ]
  const p3: Poza = (d, t) => { const c = lot(t, k3, { dryf: 0 }); stan(d, H, 'pamiec', t, { z: 'zgaszona', x: k(t, PI + 0.02, PI + 0.1), faza: MI }); return { kadr: c, ust: jasne(c) } }
  B.ujecie({
    od: s3 + 0.1,
    doo: s4 + 0.6,
    sc: (t) => sciezka((i, j) => {
      if (i < OX || i >= OX + OW || j < OY || j >= OY + OH) return 0
      const s = s3 + 0.12 + fala([960, 540], i, j, 0.34)
      return k(t, s, s + DP, OUT)
    }),
    poza: p3,
  })
  B.napis('drukarka bez ekranu', T(3, 'nie') + 0.1, s4 - 0.02)
  B.podpis('pierwsza: żółta', H.LEDY.status, PI, s4 + 0.02, H.z620 ? -40 : -30, -190, { poza: p3 })
  B.podpis('trzecia: miga', H.LEDY.data, TR, s4 + 0.02, 150, -190, { poza: p3 })
  dzwZmiany(s3)
  B.dz('lampka', PI + 0.04, 1)
  B.dz('dotyk', PI, 0.6)
  B.dz('dotyk', TR, 0.6)
  B.dz('lampka', MI, 0.7)

  // ═════ 4. Szerokość etykiety w sterowniku: taka jak na rolce; za szeroka zajmuje puste pola ═════
  const SZ = T(4, 'szerokość') - 0.06
  const KLI = T(4, 'etykiety') + 0.1
  const L4 = T(4, 'ma') - 0.14
  const TAK = T(4, 'taka') - 0.04
  const WIE = T(4, 'większa') - 0.04
  const PRO = T(4, 'próżno') - 0.1
  const s5 = S(5)
  const MON: V3 = [90, 0, 0]
  const M = monitorOkien(MON, 0.04)
  const POLE = M.srodek(ROZMIAR, ROZMIAR.szer)
  const k4: Kl[] = [
    M.kam(s4, 930, 74, { az: 7 }),
    M.kam(SZ + 0.3, 880, 45, { az: 5 }),
    M.kam(L4 + 0.5, 870, 39, { az: 2 }),
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4, { dryf: 0 })
    stan(d, H, 'gotowa', t)
    d.barwiaca({})
    d.dod.pokazMonitor(MON, 0.04, { warstwy: [warstwa(H.z620 ? 'rozmiar-zd620' : 'rozmiar-zd621', ROZMIAR)] })
    return { kadr: c, ust: swiatlo(c, { cienR: 46, cienCel: [MON[0], 10, 0] }) }
  }
  B.ujecie({ od: s4, doo: L4 + 0.6, sc: zmiana(s4, 0.5, [960, 540]), poza: p4 })
  B.N.push({ od: SZ, doo: L4 + 0.1, poza: p4, el: (t, c) => <Obwod t={t} od={SZ} doo={L4 + 0.08} kadr={c} P={M.rogi(ROZMIAR, [560, ROZMIAR.szer[1], ROZMIAR.szer[2], ROZMIAR.szer[3]])} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: SZ, doo: L4 + 0.1, poza: p4, el: (t, c) => <Kursor t={t} od={SZ} doo={L4 + 0.06} kadr={c} p={lerp3([POLE[0] + 9, POLE[1] - 8, POLE[2]], [POLE[0] + 0.6, POLE[1] - 0.3, POLE[2]], k(t, SZ + 0.04, KLI - 0.06, IO))} klik={[KLI]} /> })
  B.napis('szerokość etykiety w sterowniku', SZ + 0.02, L4 + 0.04, { y: 44 })
  dzwZmiany(s4)
  B.dz('dotyk', SZ, 0.6)
  B.dz('klik', KLI, 0.8)
  // etykieta z rolki widziana z góry i ustawiona szerokość
  const [EX, EY, EW, EH] = [2, 2, 6, 5]
  const NAD = 5 // o tyle kolumn za szeroko
  const s6 = S(6)
  B.ujecie({ od: L4, doo: s6 + 0.6, sc: zmiana(L4, 0.5, [660, 540]), poza: zPolami })
  B.N.push({
    od: L4,
    doo: s5 + 0.4,
    el: (t) => {
      const we = k(t, L4 + 0.02, L4 + 0.46, OUT) * (1 - k(t, s5 - 0.02, s5 + 0.34, IN))
      const [x, y, w, h] = [EX * BOK, EY * BOK, EW * BOK, EH * BOK]
      const dy = 1300 * (1 - we)
      const szer = w + NAD * BOK * k(t, WIE, WIE + 0.4, IOQ) * (1 - k(t, s5 - 0.34, s5 - 0.06, IOQ))
      const o = k(t, TAK, TAK + 0.1) * (1 - k(t, s5 - 0.02, s5 + 0.1))
      return (
        <SVG>
          <g transform={`translate(0 ${dy})`}>
            <rect x={x - 26} y={-1400} width={w + 52} height={4000} fill="#EADDB8" />
            {[-1, 0, 1].map((n) => (
              <g key={n} transform={`translate(0 ${n * (h + 36)})`}>
                <rect x={x} y={y} width={w} height={h} rx={26} fill="#FFFFFF" />
                <text x={x + 48} y={y + 130} fontFamily={FONT} fontSize={104} fontWeight={800} letterSpacing="-0.03em" fill={TUSZ}>A12-04</text>
                <Kod x={x + 50} y={y + 196} w={w - 100} h={230} />
                <rect x={x + 50} y={y + 476} width={380} height={36} rx={6} fill={TUSZ} />
              </g>
            ))}
          </g>
          {Array.from({ length: NAD * EH }, (_, n) => {
            const [i, j] = [EX + EW + (n % NAD), EY + Math.floor(n / NAD)]
            const s = WIE + 0.1 + 0.07 * (i - EX - EW) + 0.05 * los(i, j)
            const w2 = s5 - 0.42 + 0.05 * (EX + EW + NAD - i)
            return <Kom key={n} i={i} j={j} kol={zolte(i, j)} puste s={k(t, s, s + 0.2, SPR) * (1 - k(t, w2, w2 + 0.16, IN))} />
          })}
          <g opacity={o}>
            <rect x={x - 12} y={y - 12} width={szer + 24} height={h + 24} rx={34} fill="none" stroke={TUSZ} strokeWidth={14} />
          </g>
        </SVG>
      )
    },
  })
  B.napis('szerokość jak na rolce', TAK, WIE + 0.02, { x: (EX + EW / 2) * BOK })
  B.napis('puste pola zajmują pamięć', WIE + 0.36, s5 - 0.1, { x: 1390 })
  dzwZmiany(L4)
  B.dz('klik', TAK + 0.06, 0.8)
  B.dz('szum', WIE, 0.5)
  for (let i = 0; i < NAD; i++) B.dz('licznik', WIE + 0.16 + 0.07 * i, 0.5)
  B.dz('uderzenie', PRO, 0.5)

  // ═════ 5. Lżejszy projekt etykiety: logo, zdjęcia, czcionki zwalniają pola ═════
  const LO = T(5, 'mniejsze') + 0.06
  const ZD = T(5, 'mniej') + 0.04
  const CZ = T(5, 'czcionek') - 0.02
  const [LX, LY, LW, LH] = [2, 1, 10, 7]
  const PROJ: P2 = [1500, 540]
  B.N.push({
    od: s5 + 0.12,
    doo: s6 + 0.5,
    el: (t) => {
      const we = k(t, s5 + 0.14, s5 + 0.5, OUT) * (1 - k(t, s6 - 0.02, s6 + 0.3, IN))
      const [x, y, w, h] = [LX * BOK, LY * BOK, LW * BOK, LH * BOK]
      const zolP = (i: number, j: number, wy: number) => <Kom key={`${i}-${j}`} i={i} j={j} kol={zolte(i, j)} s={k(t, s5 + 0.44 + 0.03 * (i + j - 3), s5 + 0.62 + 0.03 * (i + j - 3), SPR) * (1 - k(t, wy, wy + 0.18, IN))} />
      const pole = (x0: number, y0: number, a: number, b: number, wy: (i: number, j: number) => number) => Array.from({ length: a * b }, (_, n) => { const [i, j] = [x0 + (n % a), y0 + Math.floor(n / a)]; return zolP(i, j, wy(i, j)) })
      const NIGDY = s6 + 9
      const lo = k(t, LO, LO + 0.34, IOQ)
      const zd = 1 - k(t, ZD, ZD + 0.26, IN)
      const cz = k(t, CZ, CZ + 0.12)
      const tr = k(t, s5 + 0.5, s5 + 0.72)
      // wskaźnik pamięci: siedem pól
      const zaj = 7 - 1.5 * k(t, LO, LO + 0.4) - 2 * k(t, ZD, ZD + 0.4) - 1.5 * k(t, CZ, CZ + 0.4)
      return (
        <SVG>
          <g transform={`translate(${-1700 * (1 - we)} 0)`}>
            <rect x={x - 18} y={y - 18} width={w + 36} height={h + 36} rx={44} fill="#FFFFFF" stroke={TUSZ} strokeWidth={12} />
            {pole(LX, LY, 4, 3, (i, j) => (i < LX + 2 && j < LY + 1 ? NIGDY : LO + 0.05 * (LX + 3 - i + LY + 2 - j)))}
            {pole(LX + 4, LY, 3, 3, () => NIGDY)}
            {pole(LX + 7, LY, 3, 3, (i, j) => ZD + 0.04 * (i - LX - 7 + j - LY))}
            {pole(LX, LY + 3, 10, 2, (i, j) => (j === LY + 3 ? NIGDY : CZ + 0.03 * (LX + 9 - i)))}
            <g opacity={tr}>
              <g transform={`translate(${x + 22} ${y + 24}) scale(${lerp(0.84, 0.44, lo)})`}>
                <circle cx={104} cy={156} r={92} fill={TUSZ} />
                <path d="M60 156L104 86L148 156L104 226Z" fill="#FFFFFF" />
                <text x={222} y={206} fontFamily={FONT} fontSize={148} fontWeight={800} letterSpacing="-0.05em" fill={TUSZ}>logo</text>
              </g>
              <Obrazek x={x + 4 * BOK + 34} y={y + 60} w={3 * BOK - 68} h={3 * BOK - 120} />
              <g transform={`translate(${x + 8.5 * BOK} ${y + 1.5 * BOK}) scale(${Math.max(0.001, zd)}) translate(${-(x + 8.5 * BOK)} ${-(y + 1.5 * BOK)})`}>
                <Obrazek x={x + 7 * BOK + 34} y={y + 60} w={3 * BOK - 68} h={3 * BOK - 120} />
              </g>
              {(['600 86px Georgia, serif', '700 80px Menlo, monospace'] as const).map((f, n) => (
                <g key={n}>
                  <text x={x + 34} y={y + (3.7 + n) * BOK} style={{ font: f, fontStyle: n ? 'normal' : 'italic' }} fill={TUSZ} opacity={1 - cz}>{['Śruba nierdzewna M8', 'Partia 2041, sztuk 50'][n]}</text>
                  <text x={x + 34} y={y + (3.7 + n * lerp(1, 0.76, cz)) * BOK} style={{ font: `700 ${n ? 66 : 76}px ${FONT}` }} letterSpacing="-0.02em" fill={TUSZ} opacity={cz}>{['Śruba nierdzewna M8', 'Partia 2041, sztuk 50'][n]}</text>
                </g>
              ))}
              <Kod x={x + 40} y={y + 5 * BOK + 46} w={w - 80} h={150} />
            </g>
          </g>
          <g opacity={k(t, s5 + 0.4, s5 + 0.56) * (1 - k(t, s6 - 0.04, s6 + 0.1))}>
            <rect x={14 * BOK - 12} y={LY * BOK - 12} width={BOK + 24} height={7 * BOK + 24} rx={24} fill="#FFFFFF" stroke={TUSZ} strokeWidth={12} />
            {Array.from({ length: 7 }, (_, n) => <Kom key={n} i={14} j={LY + n} kol={WOLNE} />)}
            {Array.from({ length: 7 }, (_, n) => <Kom key={n} i={14} j={LY + n} kol={ZOLTE} s={clamp01(zaj - (6 - n))} />)}
          </g>
        </SVG>
      )
    },
  })
  B.napis('mniejsze logo', LO - 0.04, ZD - 0.08, { x: 840, y: 996, rozm: 56 })
  B.napis('mniej zdjęć', ZD - 0.02, CZ - 0.14, { x: 840, y: 996, rozm: 56 })
  B.napis('mniej czcionek', CZ - 0.06, s6 - 0.04, { x: 840, y: 996, rozm: 56 })
  B.napis('pamięć', T(5, 'odchudź') + 0.1, s6 - 0.04, { x: 1740, y: 20, rozm: 50 })
  B.dz('wysun', s5 + 0.14, 0.6)
  ;[LO, ZD, CZ].forEach((a) => { B.dz('dotyk', a, 0.9); B.dz('guziki', a + 0.12, 0.5) })

  // ═════ 6. Stare pliki w drukarce: grafiki, czcionki, wzory etykiet znikają z pól ═════
  const US = [T(6, 'grafiki') + 0.12, T(6, 'czcionki') + 0.1, T(6, 'wzory') + 0.16]
  const s7 = S(7)
  const k6: Kl[] = [
    kl(s6, K.przod, { az: -10, el: 11, dm: 1.62, cel: [0, YG * 0.78, 0] }),
    kl(US[0], K.przod, { az: -7, el: 11, dm: 1.52, cel: [0, YG * 0.78, 0] }),
    kl(s7 + 0.5, K.przod, { az: 3, el: 11, dm: 1.44, cel: [0, YG * 0.76, 0] }),
  ]
  const kd6 = (t: number) => lot(t, k6, { dryf: 0 })
  const grupa = (i: number, j: number) => (i < 4 && j >= 1 && j < 8 ? 0 : i >= 12 && j >= 1 && j < 8 ? 2 : i >= 5 && i < 11 && j < 3 ? 1 : -1)
  const znika = (t: number, i: number, j: number) => {
    const g = grupa(i, j)
    if (g < 0) return 0
    const s = US[g] + (g === 0 ? 0.05 * (3 - i) + 0.03 * j : g === 2 ? 0.05 * (i - 12) + 0.03 * j : 0.06 * Math.abs(i - 7.5) + 0.03 * (2 - j))
    return 1 - k(t, s, s + 0.2, IN)
  }
  const ik = (t: number, g: number) => 1 - k(t, US[g] - 0.02, US[g] + 0.2, IN)
  B.ujecie({
    od: s6,
    doo: s7 + 0.6,
    sc: zmiana(s6, 0.5, PROJ),
    poza: (d, t) => {
      const c = kd6(t)
      stan(d, H, 'pamiec', t, { faza: FL })
      zam(d)
      pola(d, c, {
        spod: wolne,
        wierzch: (i, j) => { const s = znika(t, i, j); return s > 0 ? { kol: zolte(i, j), s } : null },
        ikony: [
          { typ: 'grafika', x: 240, y: 440, w: 300, s: ik(t, 0) }, { typ: 't:grafiki', x: 240, y: 700, w: 420, s: ik(t, 0) },
          { typ: 'czcionka', x: 800, y: 190, w: 230, s: ik(t, 1) }, { typ: 't:czcionki', x: 1090, y: 196, w: 420, s: ik(t, 1) },
          { typ: 'wzor', x: 1680, y: 440, w: 300, s: ik(t, 2) }, { typ: 't:wzory etykiet', x: 1680, y: 700, w: 400, s: ik(t, 2) },
        ],
      })
      return { kadr: c, ust: jasne(c) }
    },
  })
  B.napis('stare pliki usunięte', T(6, 'już') - 0.06, s7 - 0.02)
  dzwZmiany(s6)
  US.forEach((a) => { B.dz('dotyk', a, 0.9); B.dz('guziki', a + 0.08, 0.6); B.dz('szum', a, 0.3) })

  // ═════ 7. Wyłączenie i włączenie: pamięć robocza pusta ═════
  const WY = T(7, 'wyłącz') + 0.1
  const PU = WY + 0.62
  const WL = T(7, 'jeszcze') + 0.02
  const L7 = T(7, 'opróżnia') - 0.32
  const OPR = T(7, 'opróżnia') + 0.12
  const s8 = S(8)
  const PAN = (u: number): V3 => [lerp(K.panel.cel[0], H.GUZ.moc[0], u), K.panel.cel[1], K.panel.cel[2]]
  const k7: Kl[] = [
    kl(s7, K.panel, { az: -10, dm: 1.06 }),
    kl(WY, K.panel, { az: -8, dm: 0.92, cel: PAN(0.4) }),
    kl(L7 + 0.6, K.panel, { az: -4, dm: 0.84, cel: PAN(0.5) }),
  ]
  const kd7 = (t: number) => lot(t, k7, { dryf: 0 })
  const p7: Poza = (d, t) => {
    const c = kd7(t)
    if (t < WL + 0.1) stan(d, H, 'pamiec', t, { faza: FL, moc: 1 - k(t, PU - 0.1, PU + 0.14, IO) })
    else stan(d, H, 'gotowa', t, { z: 'zgaszona', x: k(t, WL + 0.3, WL + 0.42) })
    zam(d)
    d.wcisnij('moc', k(t, WY - 0.08, WY) * (1 - k(t, PU, PU + 0.1)) + wcis(t, WL))
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: s7, doo: L7 + 0.6, sc: zmiana(s7, 0.5, [960, 700]), poza: p7 })
  B.R.push({ i: 'moc', od: WY, doo: PU, poza: p7 }, { i: 'moc', od: WL - 0.04, doo: WL + 0.24, poza: p7 })
  B.napis('wyłącz', WY - 0.06, T(7, 'włącz') - 0.1, { y: H.z620 ? 80 : 950 })
  B.napis('włącz jeszcze raz', T(7, 'włącz') - 0.04, L7 + 0.06, { y: H.z620 ? 80 : 950 })
  const k7b: Kl[] = [
    kl(L7, K.przod, { az: -8, el: 11, dm: 1.5, cel: [0, YG * 0.74, 0] }),
    kl(s8 + 0.6, K.przod, { az: -3, el: 11, dm: 1.42, cel: [0, YG * 0.74, 0] }),
  ]
  const kd7b = (t: number) => lot(t, k7b, { dryf: 0 })
  const SR7: P2 = [960, 640]
  B.ujecie({
    od: L7,
    doo: s8 + 0.7,
    sc: zmiana(L7, 0.46, () => naEkran(kd7(L7), H.GUZ.moc) as P2),
    poza: (d, t) => {
      const c = kd7b(t)
      stan(d, H, 'gotowa', t)
      zam(d)
      pola(d, c, { spod: wolne, wierzch: (i, j) => { const s = OPR + fala(SR7, i, j, 0.62); return { kol: los(i, j) > 0.5 ? ZAJ : '#BBC8D0', s: 1 - k(t, s, s + 0.22, IN) } } })
      return { kadr: c, ust: jasne(c) }
    },
  })
  B.napis('pusta pamięć robocza', T(7, 'pamięć') - 0.06, s8 + 0.02)
  dzwZmiany(s7)
  B.dz('klik', WY, 1)
  B.dz('przelacznik', PU, 0.7)
  B.dz('klik', WL, 1)
  B.dz('lampka', WL + 0.34, 0.8)
  dzwZmiany(L7)
  B.dz('powietrze', OPR, 0.6)
  B.dz('guziki', OPR + 0.2, 0.6)

  // ═════ 8. Etykieta jeszcze raz: mieści się w pamięci, komunikat zniknął; zielone zalanie i GOTOWE ═════
  const LAD = T(8, 'etykietę') + 0.16 // obraz etykiety siada na wolnych polach
  const DRK = T(8, 'jeszcze') - 0.02
  const L8 = T(8, 'komunikat') - 0.36
  const MOC = T(8, 'gotowe')
  const F8 = MOC - 0.44
  const s9 = S(9)
  const k8: Kl[] = [
    kl(s8, K.przod, { az: -14, el: 12, dm: 1.34, cel: [-8, YG * 0.66, 0] }),
    kl(LAD, K.przod, { az: -12, el: 12, dm: 1.26, cel: [-8, YG * 0.62, 0] }),
    kl(L8 + 0.6, K.przod, { az: -8, el: 12, dm: 1.2, cel: [-8, YG * 0.6, 0] }),
  ]
  const kd8 = (t: number) => lot(t, k8, { dryf: 0 })
  const DO: [number, number, number, number] = [1, 2, 4, 3] // cztery na trzy pola
  B.ujecie({
    od: s8,
    doo: L8 + 0.6,
    sc: zmiana(s8, 0.5, [300, 540]),
    poza: (d, t) => {
      const c = kd8(t)
      stan(d, H, 'gotowa', t)
      const p = (SKOK - 0.4) * k(t, DRK, DRK + 0.72, (x) => x)
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      pola(d, c, { spod: wolne, wierzch: (i, j) => (i >= DO[0] && i < DO[0] + DO[2] && j >= DO[1] && j < DO[1] + DO[3] ? { kol: ZAJ, s: k(t, LAD + 0.03 * (i - DO[0]), LAD + 0.2 + 0.03 * (i - DO[0]), SPR) } : null) })
      return { kadr: c, ust: jasne(c) }
    },
  })
  B.N.push({
    od: s8 + 0.1,
    doo: L8 + 0.4,
    el: (t) => {
      const u = k(t, LAD - 0.42, LAD, IOQ)
      const [w, h] = [DO[2] * BOK - 40, DO[3] * BOK - 40]
      const [x, y] = [lerp(-w - 60, DO[0] * BOK + 20, u), DO[1] * BOK + 20 - 26 * Math.max(0, drga(t, LAD, 6, 8)) * 0.4]
      const s = 1 - k(t, L8 + 0.02, L8 + 0.24, IN)
      return s <= 0.01 ? null : (
        <SVG>
          <g transform={`translate(${x + w / 2} ${y + h / 2}) scale(${s}) translate(${-w / 2} ${-h / 2})`}>
            <rect width={w} height={h} rx={22} fill="#FFFFFF" stroke={TUSZ} strokeWidth={10} />
            <text x={36} y={92} fontFamily={FONT} fontSize={72} fontWeight={800} letterSpacing="-0.03em" fill={TUSZ}>A12-04</text>
            <Kod x={38} y={128} w={w - 76} h={118} />
            <rect x={38} y={272} width={220} height={22} rx={5} fill={TUSZ} />
          </g>
        </SVG>
      )
    },
  })
  B.napis('wyślij etykietę jeszcze raz', T(8, 'wyślij') + 0.02, L8 + 0.04)
  const k8b: Kl[] = [
    kl(L8, K.panel, { az: -10, dm: 0.84, cel: [K.panel.cel[0], K.panel.cel[1], K.panel.cel[2] - 0.6] }),
    kl(F8, K.panel, { az: -7, dm: 0.76, cel: [K.panel.cel[0], K.panel.cel[1], K.panel.cel[2] - 0.6] }),
    kl(F8 + 0.5, K.panel, { az: -6, dm: 0.74, cel: [K.panel.cel[0], K.panel.cel[1], K.panel.cel[2] - 0.6] }),
  ]
  const kd8b = (t: number) => lot(t, k8b, { dryf: 0 })
  const p8b: Poza = (d, t) => { const c = kd8b(t); stan(d, H, 'gotowa', t); zam(d); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L8, doo: F8 + 0.6, sc: zmiana(L8, 0.46, () => naEkran(kd8(L8), H.EKR.sr) as P2), poza: p8b })
  B.napis('komunikat zniknął', T(8, 'komunikat') + 0.04, F8 + 0.16, { y: 40 })
  const k8c: Kl[] = [
    kl(F8, K.przod, { az: 2, el: 12, dm: 1.3, cel: [0, YG * 1.1, 0] }),
    kl(MOC + 0.14, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(s9 + 0.6, K.przod, { az: -5, el: 8, dm: 1.38, cel: [0, YG * 0.7, 0] }),
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.3, k8c, { dryf: 0 }), szer: 0.72 })
  B.ujecie({
    od: F8,
    doo: s9 + 0.6,
    sc: zmiana(F8, 0.5, () => naEkran(kd8b(F8), H.LED) as P2),
    poza: (d, t) => {
      const c = lot(t, k8c, { dryf: 0 })
      stan(d, H, 'gotowa', t)
      const p = SKOK - 0.4 + SKOK * k(t, MOC + 0.02, s9 + 0.1, (x) => x)
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      pola(d, c, { wierzch: (i, j) => ({ kol: los(i, j) > 0.5 ? '#1AA351' : '#189E4D' }) })
      w8(d, c, oknoSlowa(t, MOC + 0.02, s9 + 1), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.02, MOC + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  dzwZmiany(s8)
  B.dz('szum', LAD - 0.3, 0.4)
  B.dz('klik', LAD, 1)
  B.dz('druk', DRK, 0.5, { dl: 0.72 })
  dzwZmiany(L8)
  B.dz('uderzenie', MOC, 1)
  B.dz('lampka', F8, 0.8)
  B.dz('druk', MOC + 0.02, 0.4, { dl: s9 - MOC })

  // ═════ 9. Komunikat wraca przy prostej etykiecie: płyta główna, serwis ═════
  const WR = T(9, 'wraca') - 0.02
  const PRE = T(9, 'prostej') - 0.08
  const L9 = T(9, 'uszkodzona') - 0.24
  const PG = T(9, 'płyta') - 0.02
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    kl(s9, K.ekran, { ...EK, az: -8, dm: (EK.dm ?? 1) * 1.16 }),
    kl(WR + 0.2, K.ekran, { ...EK, dm: (EK.dm ?? 1) * 1.04 }),
    kl(L9 + 0.6, K.ekran, { ...EK, dm: EK.dm }),
  ]
  const kd9 = (t: number) => lot(t, k9, { dryf: 0 })
  B.ujecie({ od: s9, doo: L9 + 0.6, sc: zmiana(s9, 0.5, [960, 540]), poza: (d, t) => { const c = kd9(t); stan(d, H, 'pamiec', t, { z: 'gotowa', x: k(t, WR - 0.03, WR + 0.03), faza: WR }); return { kadr: c, ust: jasne(c) } } })
  B.napis('komunikat wraca', WR, PRE - 0.02, { x: 560, y: 940 })
  B.N.push({
    od: PRE,
    doo: L9 + 0.3,
    el: (t) => {
      const u = k(t, PRE, PRE + 0.34, SPR)
      const w = k(t, L9 - 0.02, L9 + 0.24, IN)
      return (
        <SVG>
          <g transform={`translate(1450 ${810 + 700 * (1 - u) + 700 * w}) rotate(-4)`}>
            <rect x={-330} y={-190} width={660} height={380} rx={34} fill="#FFFFFF" stroke={TUSZ} strokeWidth={12} />
            <text x={0} y={54} textAnchor="middle" fontFamily={FONT} fontSize={168} fontWeight={800} letterSpacing="-0.04em" fill={TUSZ}>TEST</text>
          </g>
        </SVG>
      )
    },
  })
  B.napis('nawet przy prostej etykiecie', PRE + 0.06, L9 + 0.02, { x: 560, y: 940 })
  const k9b: Kl[] = [
    kl(L9, K.calosc, { az: -36, el: 16, dm: 1.16 }),
    kl(zgl + 0.4, K.calosc, { az: -31, el: 16, dm: 1.08 }),
  ]
  const PLYTA: V3 = [-H.X, YG * 0.38, H.t ? -3 : -1.6]
  const p9: Poza = (d, t) => { const c = lot(t, k9b, { dryf: 0 }); stan(d, H, 'pamiec', t, { faza: WR }); zam(d); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L9, doo: zgl + 0.4, sc: zmiana(L9, 0.5, () => naEkran(kd9(L9), H.EKR.sr) as P2), poza: p9 })
  // przekrój z pól na boku drukarki: płyta główna
  B.N.push({
    od: PG - 0.1,
    doo: zgl + 0.2,
    poza: p9,
    el: (t, c) => {
      const [x, y] = naEkran(c, PLYTA)
      const wy = 1 - k(t, zgl - 0.16, zgl + 0.14, IN)
      const s = (i: number) => k(t, PG - 0.08 + 0.04 * i, PG + 0.14 + 0.04 * i, SPR) * wy
      const b = 60
      return (
        <SVG>
          <g transform={`translate(${x - 1.5 * b} ${y - 1.5 * b})`}>
            {Array.from({ length: 9 }, (_, n) => { const [i, j] = [n % 3, Math.floor(n / 3)]; const q = (b + 1) * s(i + j); return q > 1 && <rect key={n} x={(i + 0.5) * b - q / 2} y={(j + 0.5) * b - q / 2} width={q} height={q} fill={CZERW} /> })}
            <g opacity={s(4)} transform={`scale(${b / 76})`} stroke="#FFFFFF" strokeWidth={8} fill="none" strokeLinecap="round">
              <rect x={72} y={72} width={84} height={84} rx={8} fill="#FFFFFF" />
              {[86, 114, 142].map((q) => <path key={q} d={`M${q} 58V26M${q} 170V202M58 ${q}H26M170 ${q}H202`} />)}
            </g>
          </g>
        </SVG>
      )
    },
  })
  B.napis('płyta główna', PG + 0.06, zgl - 0.1)
  dzwZmiany(s9)
  B.dz('lampka', WR, 0.8)
  B.dz('wysun', PRE, 0.6)
  dzwZmiany(L9)
  B.dz('uderzenie', PG + 0.06, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PLYTA })
  return q
}

const OKNA620 = ['rozmiar-zd620']
const OKNA621 = ['rozmiar-zd621']
export const Zd620dBrakPamieci = utworzFilm('ZD620d', film, OKNA620)
export const Zd620tBrakPamieci = utworzFilm('ZD620t', film, OKNA620)
export const Zd621dBrakPamieci = utworzFilm('ZD621d', film, OKNA621)
export const Zd621tBrakPamieci = utworzFilm('ZD621t', film, OKNA621)
