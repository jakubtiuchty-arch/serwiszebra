import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Blysk, Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { CZERW, IOQ, PR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { Blona, KAL_X, SCIANA, torKalki, type Drukarka } from './model'
import { Budowa, NAW_KAT, ZIEL, ZOLTE, azK, bl, cien, haslo, nawlekanie, panel, przesunTasme, scenaKoncowa, trzymaj, utworzFilm, wcis, zalane, zamknij, type Koniec, type St } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, KL, PODK, RDY, bezObudowy, kadry200, kalibracja200, menu200, poz } from './Zestaw200'
import type { Poza } from './Zasoby'

// ZT220 (miga dioda SUPPLIES) i ZT230 (RIBBON OUT): drukarka nie widzi taśmy barwiącej, chociaż taśma jest w środku.
// Motyw: czarna taśma. Rolka toczy się za drukarką i rozwija pas, na którym stoją wielkie słowa; ten sam pas przeciągnięty
// przez kadr zmienia sceny. W środku filmu widz nawleka prawdziwą taśmę przy samej ściance. Na końcu cały czarny pas nawija się
// na gilzę i odsłania zieleń, a zwinięta rolka przetacza się i zostawia po sobie słowo GOTOWE.

const BIEL = '#FFFFFF'
const PUSTO = 'M0 0Z'
/** źle założona taśma: tyle cm brakuje jej do ścianki, przy której patrzy czujnik */
const LUKA = 2.6

// ───────────────────────── taśma za drukarką: pas, rolka, słowo ─────────────────────────

type Miejsce = { poz: V3; h: number; a: number }
type Wstega = {
  M: Miejsce
  /** szerokość taśmy w cm (w pionie) i jej przesunięcie w górę względem środka liter */
  sz?: number
  dy?: number
  /** rozwinięty odcinek [od, do] w cm od środka słowa (w prawo dodatnie) */
  pas?: [number, number]
  rolka?: { s: number; r: number }
  /** słowo widoczne na odcinku [od, do] */
  slowo?: { tx: string; od?: number; doo?: number; kryc?: number }
}
type Czesci = { pas: Blona; pg: THREE.Group; r: THREE.Group; bok: THREE.Mesh; czapy: THREE.Mesh[]; gil: THREE.Mesh; konce: THREE.Mesh[]; sl: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }
const WSTEGI = new WeakMap<Drukarka, Czesci>()
const GILZA = 1.7
const GILZA_RN = 1.62 // promień prawie pustej gilzy w drukarce
const czesci = (d: Drukarka): Czesci => {
  const j = WSTEGI.get(d)
  if (j) return j
  const pas = new Blona(280, 6)
  pas.g.castShadow = false
  Object.assign(pas.mat, { roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.3, envMapIntensity: 0.5, specularIntensity: 0.45 }) // ciemniejsza niż taśma w drukarce, żeby litery stały na czerni
  pas.mat.color.set('#050607')
  const pg = new THREE.Group()
  pg.add(pas.g)
  const czarny = new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.14, envMapIntensity: 1.9 })
  const boczny = new THREE.MeshStandardMaterial({ color: '#17181B', roughness: 0.7, side: THREE.DoubleSide })
  const tektura = new THREE.MeshStandardMaterial({ color: '#B98B5E', roughness: 0.85, side: THREE.DoubleSide })
  const r = new THREE.Group()
  const bok = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), czarny)
  const czapy = [1, -1].map(() => new THREE.Mesh(new THREE.CircleGeometry(1, 96), boczny))
  const gil = new THREE.Mesh(new THREE.CylinderGeometry(GILZA, GILZA, 1, 64, 1, true), tektura)
  const konce = [1, -1].map(() => new THREE.Mesh(new THREE.RingGeometry(GILZA * 0.74, GILZA, 64), tektura))
  const dziura = new THREE.MeshBasicMaterial({ color: '#0A0B0C' })
  for (const c of konce) c.add(new THREE.Mesh(new THREE.CircleGeometry(GILZA * 0.74, 48), dziura))
  r.add(bok, gil, ...czapy, ...konce)
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }))
  sl.renderOrder = -1
  d.g.add(pg, r, sl)
  const n: Czesci = { pas, pg, r, bok, czapy, gil, konce, sl }
  const zeruj = () => { pas.g.visible = r.visible = sl.visible = false }
  zeruj()
  d.poZeruj.push(zeruj)
  WSTEGI.set(d, n)
  return n
}
/** rysuje taśmę stojącą za drukarką, zwróconą do kamery; wywołać przed zwykłym słowem haslo() o tej samej treści */
const wstega = (d: Drukarka, o: Wstega) => {
  const q = czesci(d)
  const { M, sz = M.h * 1.36, dy = 0, pas, rolka, slowo } = o
  const u = new THREE.Vector3(Math.cos(M.a), 0, -Math.sin(M.a))
  const n = new THREE.Vector3(Math.sin(M.a), 0, Math.cos(M.a))
  const P = new THREE.Vector3(M.poz[0], M.poz[1] + dy, M.poz[2])
  if (pas && pas[1] - pas[0] > 0.1) {
    q.pg.position.copy(P).addScaledVector(n, 0.4)
    q.pg.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), n, u))
    q.pas.ustaw(pas[0], pas[1], (s) => [s, 0.16 * Math.sin(s * 0.21 + 0.6) + 0.07 * Math.sin(s * 0.53)], -sz / 2, sz)
  }
  if (rolka) {
    q.r.visible = true
    q.r.position.copy(P).addScaledVector(u, rolka.s).addScaledVector(n, 0.4 + rolka.r)
    q.r.rotation.set(0, M.a + rolka.s / rolka.r, 0)
    q.bok.scale.set(rolka.r, sz, rolka.r)
    q.gil.scale.set(1, sz + 0.7, 1)
    q.czapy.forEach((c, i) => {
      const z = i ? -1 : 1
      c.position.set(0, (z * sz) / 2, 0)
      c.rotation.set((-z * Math.PI) / 2, 0, 0)
      c.scale.setScalar(rolka.r)
    })
    q.konce.forEach((c, i) => {
      const z = i ? -1 : 1
      c.position.set(0, z * (sz / 2 + 0.35), 0)
      c.rotation.set((-z * Math.PI) / 2, 0, 0)
    })
  }
  if (slowo) {
    const m = d.haslo(slowo.tx, M.poz, M.h, M.a, BIEL, 1)
    m.visible = false
    const W = m.scale.x
    const [a, b] = [clamp01((slowo.od ?? -1e9) / W + 0.5), clamp01((slowo.doo ?? 1e9) / W + 0.5)]
    const kr = slowo.kryc ?? 1
    q.sl.visible = b - a > 0.001 && kr > 0.003
    if (q.sl.visible) {
      q.sl.material.map = (m.material as THREE.MeshBasicMaterial).map
      q.sl.material.opacity = kr
      q.sl.position.copy(m.position).addScaledVector(n, 0.8).addScaledVector(u, ((a + b) / 2 - 0.5) * W)
      q.sl.scale.set((b - a) * W, m.scale.y, 1)
      q.sl.rotation.set(0, M.a, 0)
      const uv = q.sl.geometry.attributes.uv as THREE.BufferAttribute
      ;[a, b, a, b].forEach((v, i) => uv.setX(i, v))
      uv.needsUpdate = true
    }
  }
}
type Barw = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
/** środek odcinka taśmy, który przy podniesionej głowicy leży na jej przedniej listwie */
const naListwie = (T: ReturnType<typeof torKalki>, kat: number) => {
  const y = 13.9 + 9.9 * Math.sin(kat)
  let s = T.druk + 1.5
  while (s < T.L && T.p(s)[1] < y) s += 0.1
  return s
}
/** taśma bez fałd; przy podniesionej głowicy folia napina się na przedniej listwie i przechodzi przed nią (bez tego listwa przebija folię) */
const barw = (d: Drukarka, o: Barw = {}) => {
  const kat = o.kat ?? 0
  const T = torKalki(o.rz ?? 3.5, o.rn ?? GILZA_RN, kat, d.wersja)
  const s0 = naListwie(T, kat)
  const w = 0.62 * k(kat, 0.02, 0.2, (v) => v)
  const zw = o.zwis
  Object.getPrototypeOf(d).barwiaca.call(d, { ...o, zm: 0, zwis: w > 0.003 || zw ? (x: number, s: number) => (zw ? zw(x, s) : 0) - w * Math.exp(-(((s - s0) / 1.9) ** 2)) : undefined })
}
const nawijanie = (d: Drukarka, f: () => void) => {
  d.barwiaca = (o) => barw(d, o ?? {})
  f()
  delete (d as Partial<Drukarka>).barwiaca
}
const DAL = 78 // tu rolka jest już poza kadrem (kamera ok. 106 cm od drukarki)
type Zwoj = { a: number; b: number; za?: number; zb?: number }
/** słowo na taśmie: między a i b rolka toczy się w prawo i rozwija pas, między za i zb druga rolka nawija go z powrotem */
const naTasmie = (d: Drukarka, t: number, w: ReturnType<typeof haslo>, tx: string, z: Zwoj) => {
  const { a, b, za = 1e9, zb = 1e9 } = z
  if (t <= a || t >= zb) return
  const M = w.miejsce(d)
  const [sz, dy] = /[ŚĆŃÓŹ]/.test(tx) ? [M.h * 1.66, M.h * 0.15] : [M.h * 1.36, 0] // kreska nad literą też stoi na taśmie
  if (t < za) {
    const x = k(t, a, b, TOCZ)
    const s = lerp(-DAL, DAL, x)
    wstega(d, { M, sz, dy, pas: [-DAL, s], rolka: x < 1 ? { s, r: lerp(4.8, 2.9, x) } : undefined, slowo: { tx, doo: s } })
  } else {
    const x = k(t, za, zb, TOCZ)
    const s = lerp(-DAL, DAL, x)
    wstega(d, { M, sz, dy, pas: [s, DAL], rolka: { s, r: lerp(2.9, 4.8, x) }, slowo: { tx, od: s } })
  }
}
const TOCZ = Easing.bezier(0.42, 0.1, 0.58, 0.9)

// ───────────────────────── pas taśmy przeciągnięty przez kadr ─────────────────────────

type Kier = 'P' | 'L' | 'G' | 'D'
let nr = 0
/** nowa scena wchodzi za czarnym pasem, który przejeżdża przez cały kadr (P w prawo, L w lewo, G w górę, D w dół); zwraca pole sc ujęcia */
const pasem = (B: Budowa, a: number, kier: Kier, dl = 0.6) => {
  const poziom = kier === 'P' || kier === 'L'
  const [F, C] = poziom ? [1920, 1080] : [1080, 1920]
  const DLUG = F * 1.05
  const LUK = poziom ? 54 : 70
  const id = `tasma${nr++}`
  const pkt = (s: number, c: number) => (kier === 'P' ? [s, c] : kier === 'L' ? [1920 - s, c] : kier === 'D' ? [c, s] : [c, 1080 - s]).map((v) => v.toFixed(1)).join(' ')
  const czolo = (t: number) => lerp(-LUK, F + DLUG + LUK, k(t, a, a + dl, Easing.bezier(0.4, 0.12, 0.6, 0.88)))
  const brzeg = (s: number) => `${pkt(s, -2)}Q${pkt(s + LUK, C / 2)} ${pkt(s, C + 2)}`
  const [g0, g1] = [pkt(0, 0).split(' '), pkt(F, 0).split(' ')]
  B.N.push({
    od: a,
    doo: a + dl,
    el: (t) => {
      const e = czolo(t)
      const o = e - DLUG
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={g0[0]} y1={g0[1]} x2={g1[0]} y2={g1[1]}>
              {([[0, '#0C0D0F'], [0.12, '#1B1D20'], [0.2, '#3B3F44'], [0.27, '#17191C'], [0.46, '#0B0C0E'], [0.62, '#141619'], [0.72, '#2C3034'], [0.8, '#101114'], [1, '#0B0C0E']] as [number, string][]).map(([x, c]) => <stop key={x} offset={x} stopColor={c} />)}
            </linearGradient>
          </defs>
          <path d={`M${brzeg(o)}L${pkt(e, C + 2)}Q${pkt(e + LUK, C / 2)} ${pkt(e, -2)}Z`} fill={`url(#${id})`} />
          {[o, e].map((s, i) => <path key={i} d={`M${brzeg(s)}`} fill="none" stroke="#565B61" strokeWidth={5} />)}
        </svg>
      )
    },
  })
  B.dz('marszcz', a + dl * 0.3, 0.55)
  B.dz('szum', a + dl * 0.45, 0.45)
  return (t: number) => {
    if (t <= a) return PUSTO
    if (t >= a + dl) return null
    const o = czolo(t) - DLUG
    return o + LUK < 0 ? PUSTO : `M${brzeg(o)}L${pkt(-300, C + 2)}L${pkt(-300, -2)}Z`
  }
}

/** pasek wzdłuż ścianki, na którym patrzy czujnik: x, y w cm, tuż przed pionowym odcinkiem taśmy */
const strefa = (B: Budowa, od: number, doo: number, poza: Poza, x: [number, number], y: [number, number], kol: string, miga = false) =>
  B.N.push({
    od,
    doo,
    poza,
    el: (t, c) => {
      const we = k(t, od, od + 0.28, OUT)
      const p = [[x[0], y[0]], [x[1], y[0]], [x[1], lerp(y[0], y[1], we)], [x[0], lerp(y[0], y[1], we)]].map(([a, b]) => naEkran(c, [a, b, 19.3]).map((v) => v.toFixed(1)).join(' '))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: (miga ? lerp(0.5, 0.85, bl(t)) : 0.85) * (1 - k(t, doo - 0.16, doo)) }}>
          <path d={`M${p.join('L')}Z`} fill={kol} />
        </svg>
      )
    },
  })

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB: PB0, ED, DIODY } = kadry200(H)
  const PB: V3 = Z230 ? PB0 : [PB0[0] - 0.075 * DP, PB0[1], PB0[2]]
  const RO = BLEDY.tasma.lcd
  const mig = BLEDY.tasma.st
  const slowo = (tx: string, ref: Kadr, szer: number) => haslo({ tx, ref, gora: GORA200, szer })

  // ═════ 1. Rolka rozwija taśmę za nazwą modelu; SUPPLIES zaczyna migać; taśma jest w środku ═════
  const s2 = S(2)
  const AL = T(1, 'miga') - 0.12
  const FL = 3.04 // pierwsze pełne mignięcie na zbliżeniu
  const cho = T(1, 'chociaż')
  const tas = T(1, 'taśma')
  const jes = T(1, 'jest')
  const N1: Zwoj = { a: 0.24, b: 1.02, za: AL - 0.66, zb: AL - 0.1 }
  const RI: Zwoj = Z230 ? { a: T(1, 'ribbon') - 0.38, b: T(1, 'ribbon') + 0.34, za: cho - 0.12, zb: cho + 0.5 } : { a: 98, b: 99 }
  const k1: Kl[] = [
    { t: 0, az: 20, el: 6, d: 112, cel: [0, 21.8, 0], fov: 28 },
    { t: N1.za! + 0.3, az: 10, el: 5, d: 107, cel: [0, 22.2, 0], fov: 28 },
    { t: AL + 0.26, az: -8, el: 4, d: Z230 ? 13.4 : 11.6, cel: [ED[0], ED[1] - 0.1, ED[2]], fov: 28 },
    ...(Z230
      ? [
          { t: T(1, 'komunikat') - 0.05, az: 3, el: 3, d: 11.6, cel: [ED[0], ED[1] - 0.1, ED[2]] as V3, fov: 28 },
          { t: RI.a + 0.22, az: 14, el: 5, d: 107, cel: [0, 22.2, 0] as V3, fov: 28 },
          { t: cho + 0.2, az: 17, el: 5, d: 105, cel: [0, 22.2, 0] as V3, fov: 28 },
        ]
      : [{ t: FL + 0.42, az: 2, el: 3, d: 10.2, cel: [ED[0], ED[1] - 0.2, ED[2]] as V3, fov: 28 }]),
    { t: tas + (Z230 ? 0.5 : 0.42), az: 36, el: 12, d: 88, cel: [1.4, 19.4, 2], fov: 28 },
    { t: jes + 0.3, az: 45, el: 14, d: 60, cel: [2.6, 18.6, 5], fov: 28 },
    { t: s2 + 0.5, az: 50, el: 13, d: 55, cel: [2.6, 18.4, 6], fov: 28 },
  ]
  const kd1 = (t: number) => lot(t, k1)
  const w0 = slowo(H.w, lot(0.9, k1, { dryf: 0 }), 0.72)
  const wR = slowo('RIBBON OUT', lot(cho - 0.4, k1, { dryf: 0 }), 0.82)
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = kd1(t)
    panel(d, t < AL ? GOTOWA : mig(t))
    if (Z230) d.lcd(t < AL ? RDY : RO)
    d.otworz(k(t, cho + (Z230 ? 0.12 : -0.04), tas + 0.44, IOQ) + 0.012 * drga(t, tas + 0.44, 5, 7))
    const p = bieg(t, 0.1, AL - 0.2, 8)
    d.barwiaca({ posuw: p })
    przesunTasme(d, LUKA)
    d.etykiety({ posuw: 9 + p, wystaje: 0.6 + Math.min(p, 13), druk: 'druk', ugiecie: 0.8 })
    naTasmie(d, t, w0, H.w, N1)
    if (Z230) naTasmie(d, t, wR, 'RIBBON OUT', RI)
    w0(d, c, t < N1.b ? 1 : 0, TUSZ)
    return c
  }
  const p1c: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, doo: FL + 0.6, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: FL, doo: s2 + 0.7, krag: { p: LED(3), dl: 0.5 }, poza: p1c })
  const blysk = (a: number, i: number, kol: string, kd: (t: number) => Kadr, r = 190) => B.N.push({ od: a, doo: a + 0.6, el: (t) => <Blysk t={t} a={a} kadr={kd(t)} p={LED(i)} kol={kol} r={r} dl={0.58} /> })
  B.podpis('taśma jest w środku', [KAL_X + LUKA + 10.6, 23.6, 4.6], jes - 0.12, s2 - 0.14, 300, -190, { poza: p1c })
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.1, 0.4, { dl: AL - 0.3 })
  B.dz('marszcz', N1.a + 0.24, 0.5)
  B.dz('wysun', N1.za! + 0.24, 0.6)
  B.dz('lampka', AL, 0.9)
  B.dz('lampka', FL - 0.02, 1)
  B.dz('uderzenie', FL + 0.24, 1)
  if (Z230) {
    B.dz('dotyk', T(1, 'komunikat'), 0.5)
    B.dz('marszcz', RI.a + 0.2, 0.6)
    B.dz('uderzenie', RI.a + 0.44, 0.8)
    B.dz('wysun', RI.za! + 0.2, 0.5)
  }
  B.dz('pokrywa', cho + 0.36, 0.6)
  B.dz('klik', jes - 0.1, 0.4)

  // ═════ 2. Czwarta dioda (ZT230: komunikat) → BRAK TAŚMY na rozwiniętej taśmie ═════
  const brk = T(2, 'brak')
  const czu = T(2, 'czujnik')
  const nie = T(2, 'nie')
  const s3 = S(3)
  const BT: Zwoj = { a: brk - 0.36, b: brk + 0.36 }
  const X2 = czu + 0.02
  const k2: Kl[] = [
    { t: s2 - 0.2, az: -20, el: 6, d: Z230 ? 12.6 : 12.4, cel: [ED[0], ED[1] - 0.1, ED[2]], fov: 28 },
    ...(Z230
      ? [{ t: s2 + 0.42, az: -8, el: 4, d: 12, cel: [ED[0], ED[1] - 0.1, ED[2]] as V3, fov: 28 }]
      : [
          { t: T(2, 'czwarta') + 0.1, az: -5, el: 3, d: 9.6, cel: [DIODY[0], DIODY[1] - 0.35, DIODY[2]] as V3, fov: 28 },
          { t: T(2, 'to') - 0.2, az: 4, el: 3, d: 9.2, cel: [DIODY[0], DIODY[1] - 0.35, DIODY[2]] as V3, fov: 28 },
        ]),
    { t: brk, az: 12, el: 5, d: 107, cel: [0, 22.4, 0], fov: 28 },
    { t: X2 + 0.6, az: 18, el: 5, d: 104, cel: [0, 22.4, 0], fov: 28 },
  ]
  const w2 = slowo('BRAK TAŚMY', lot(brk + 0.6, k2, { dryf: 0 }), 0.84)
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    panel(d, mig(t))
    if (Z230) d.lcd(RO)
    d.barwiaca({})
    przesunTasme(d, LUKA)
    d.etykiety({ posuw: 9, wystaje: 0.6, druk: 'druk' })
    naTasmie(d, t, w2, 'BRAK TAŚMY', BT)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  B.ujecie({ od: s2 - 0.12, doo: X2 + 0.7, sc: pasem(B, s2 - 0.12, 'P'), poza: p2 })
  if (!Z230) {
    B.C.push({ od: T(2, 'czwarta') - 0.3, doo: T(2, 'to') - 0.16, do_: 3 })
    B.podpis('SUPPLIES', [LED(3)[0], LED(3)[1] + 0.3, LED(3)[2]], T(2, 'czwarta') + 0.06, T(2, 'to') - 0.16, 250, -230)
    blysk(7.0, 3, '#FF5A4A', (t) => lot(t, k2), 220)
    B.dz('lampka', 7.0, 0.9)
  }
  B.dz('marszcz', BT.a + 0.2, 0.6)
  B.dz('uderzenie', brk + 0.06, 1)

  // ═════ 2b. Czujnik patrzy przy ściance, a tam taśmy nie ma ═════
  const kB: Kl[] = [
    { t: X2 - 0.1, az: 34, el: 11, d: 58, cel: [1.6, 19, 7], fov: 28 },
    { t: X2 + 0.86, az: 19, el: 8, d: 29, cel: [-0.1, 17.9, 16.4], fov: 28 },
    { t: s3 + 0.4, az: 10, el: 7, d: 25, cel: [-0.5, 17.7, 17], fov: 28 },
  ]
  const pB: Poza = (d, t) => {
    const c = lot(t, kB)
    bezObudowy(d)
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
    d.rolka.visible = d.wieszak.visible = false
    d.barwiaca({})
    przesunTasme(d, LUKA)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: X2, doo: s3 + 0.6, sc: pasem(B, X2, 'L'), poza: pB })
  strefa(B, X2 + 0.62, s3 - 0.02, pB, [SCIANA + 0.1, KAL_X + LUKA - 0.06], [13.2, 21.4], CZERW, true)
  B.napis('czujnik jej nie widzi', X2 + 0.5, s3 - 0.24)
  B.podpis('przy ściance nie ma taśmy', [KAL_X + LUKA / 2 - 0.5, 15.6, 19.3], nie - 0.12, s3 - 0.24, -250, 260, { poza: pB })
  B.dz('lampka', X2 + 0.62, 0.8)
  B.dz('klik', nie - 0.06, 0.5)

  // ═════ 3–6. Jeden długi lot: pokrywa, głowica, nowa rolka i pusta gilza, nawlekanie przy ściance, dźwignia, PAUSE ═════
  const otw = T(3, 'otwórz')
  const pod3 = T(3, 'podnieś')
  const rol = T(4, 'rolkę')
  const gil = T(4, 'gilzę')
  const sci = T(4, 'ścianki')
  const pce = T(5, 'przeciągnij')
  const pod = T(5, 'pod')
  const tuz = T(5, 'tuż')
  const tyl = T(5, 'tylko')
  const s6 = S(6)
  const naw = T(6, 'nawiń')
  const kil = T(6, 'kilka')
  const opu = T(6, 'opuść')
  const zab = T(6, 'zablokuje') + 0.1
  const PA = T(6, 'pauzę') + 0.12
  const ZG = PA + 0.24
  const nawlecz = nawlekanie({ rol, gil, sci, pce, pod: pod + 0.1, gora: tuz + 0.1, naw: naw + 0.36, obr: kil - 0.1, nap: opu - 0.04, opu, zab }, H.w)
  const ZDJ = T(3, 'gorąca') + 0.24
  const KZD = rol - 0.2
  // ═════ 7. Powrót błędu, KALIBRACJA, PAUSE + CANCEL ═════
  const s8 = S(8)
  const F7 = S(7) + 0.27
  const skl = T(7, 'skalibruj')
  const HOLD = T(7, 'pauzy') + 0.26
  const PUSC = HOLD + 2
  const KA: Zwoj = { a: skl - 0.4, b: skl + 0.3, za: T(7, 'przytrzymaj') - 0.34, zb: T(7, 'przytrzymaj') + 0.2 }
  const k3: Kl[] = [
    { t: s3 - 0.3, az: 42, el: 11, d: 118, cel: [0, 20, 0], fov: 28 },
    { t: otw + 0.6, az: 38, el: 12, d: 124, cel: [0, 23.4, 0], fov: 28 },
    { t: pod3 + 0.16, az: 48, el: 14, d: 72, cel: [1.6, 18.2, 8], fov: 28 },
    { t: T(3, 'głowicę') + 0.4, az: 56, el: 12, d: 47, cel: [2.4, 17.4, 11], fov: 28 },
    { t: ZDJ + 0.1, az: 46, el: 13, d: 48, cel: [3, 18.4, 10], fov: 28 },
    { t: rol + 0.1, az: 40, el: 14, d: 54, cel: [4, 19, 9], fov: 28 },
    { t: gil + 0.2, az: 34, el: 15, d: 48, cel: [3.4, 19.2, 9.8], fov: 28 },
    { t: sci - 0.24, az: 17, el: 16, d: 38, cel: [1.4, 19.4, 11], fov: 28 },
    { t: sci + 0.3, az: 16, el: 16, d: 36, cel: [1.2, 19.4, 11], fov: 28 },
    { t: pce + 0.1, az: 36, el: 12, d: 38, cel: [2.4, 18.4, 8.6], fov: 28 },
    { t: pod + 0.14, az: 60, el: 7, d: 34, cel: [2.6, 15.4, 11], fov: 28 },
    { t: tuz, az: 38, el: 9, d: 31, cel: [1.8, 16.2, 15], fov: 28 },
    { t: tyl, az: 14, el: 9, d: 23, cel: [-0.7, 17, 17], fov: 28 },
    { t: s6 - 0.1, az: 9, el: 8, d: 20, cel: [-0.9, 17, 17.4], fov: 28 },
    { t: naw + 0.6, az: 26, el: 13, d: 29, cel: [2.2, 19.8, 13.6], fov: 28 },
    { t: opu - 0.1, az: 38, el: 11, d: 29, cel: [2.4, 19.2, 14], fov: 28 },
    { t: zab - 0.05, az: 56, el: 9, d: 40, cel: [3.4, 16, 13], fov: 28 },
    { t: zab + 0.2, az: 54, el: 9, d: 42, cel: [3.2, 16.2, 12.6], fov: 28 },
    { t: PA - 0.32, az: -8, el: 5, d: DP, cel: PB, fov: 28 },
    { t: F7 + 0.1, az: 1, el: 4, d: DP * 0.95, cel: PB, fov: 28 },
    { t: KA.a + 0.36, az: 10, el: 5, d: 107, cel: [0, 22.4, 0], fov: 28 },
    { t: KA.za! + 0.24, az: 4, el: 5, d: 105, cel: [0, 22.4, 0], fov: 28 },
    { t: HOLD - 0.1, az: -6, el: 5, d: DP, cel: PB, fov: 28 },
    { t: PUSC + 0.5, az: 3, el: 4, d: DP * 0.95, cel: PB, fov: 28 },
  ]
  const kd3 = (t: number) => lot(t, k3)
  const w7 = slowo('KALIBRACJA', lot(skl + 0.6, k3, { dryf: 0 }), 0.76)
  const p3 = (d: Drukarka, t: number): Kadr => {
    const c = kd3(t)
    const st: St[] = t < ZG ? mig(t) : t < F7 ? GOTOWA : t < PUSC ? mig(t) : t < PUSC + 0.24 ? ['y', 'y', null, 'y', null] : [null, 'y', null, null, null]
    panel(d, st)
    if (Z230) d.lcd(t < ZG ? RO : t < F7 ? RDY : t < PUSC ? RO : PODK)
    d.otworz(k(t, otw - 0.02, otw + 0.6, IOQ) * (1 - k(t, zab + 0.16, zab + 0.66, IOQ)) + 0.012 * drga(t, otw + 0.6, 5, 7) * (t < zab ? 1 : 0))
    d.wcisnij(0, Math.max(wcis(t, PA), trzymaj(t, HOLD, PUSC)))
    d.wcisnij(2, trzymaj(t, HOLD, PUSC))
    const pr = bieg(t, ZG + 0.12, F7 - 0.02, 13)
    d.etykiety({ posuw: 10.6 + pr, wystaje: 2.2 + pr, druk: pr > 0 ? 'druk' : 'puste', ugiecie: 0.75 })
    if (t < rol - 0.16) {
      // stara taśma, założona za daleko od ścianki, zjeżdża z trzpieni w całości
      const o = k(t, pod3 + 0.36, pod3 + 0.7, IO)
      d.dzwignia.rotation.x = 1.35 * k(t, pod3 + 0.04, pod3 + 0.4, IO)
      d.glowica.rotation.x = -NAW_KAT * o + 0.02 * drga(t, pod3 + 0.7, 7, 8)
      barw(d, { kat: NAW_KAT * o })
      przesunTasme(d, LUKA + 52 * k(t, ZDJ, KZD, IN))
    } else {
      nawijanie(d, () => nawlecz(d, t))
      if (pr > 0) d.barwiaca({ rz: 3.5, rn: 1.78, posuw: 40 + pr })
    }
    naTasmie(d, t, w7, 'KALIBRACJA', KA)
    return c
  }
  // przy nawlekaniu światło stoi z boku, żeby folia była czarna, a nie lśniła na biało
  const p3j: Poza = (d, t) => { const c = p3(d, t); return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(PR, [56, 40, 20], k(t, pce, tuz - 0.1, IO) * (1 - k(t, naw, kil, IO))) }) } }
  B.ujecie({ od: s3 - 0.22, doo: F7 + 0.6, sc: pasem(B, s3 - 0.22, 'G'), poza: p3j })
  B.napis('głowica może być gorąca', T(3, 'może') - 0.2, ZDJ + 0.28)
  B.podpis('rolka taśmy', [8.4, 24.2, 4.2], rol + 0.44, T(4, 'wsuń') - 0.1, 240, -150, { poza: p3j })
  B.podpis('pusta gilza', [9.4, 20, 12.2], gil + 0.34, T(4, 'do') - 0.5, 330, 200, { poza: p3j })
  B.napis('do samej ścianki', T(4, 'do') - 0.1, pce - 0.06)
  B.napis('pod głowicą', pod - 0.12, tuz - 0.1)
  B.napis('tuż przy ściance', tuz - 0.02, s6 - 0.04)
  strefa(B, tyl - 0.04, s6 - 0.06, p3j, [KAL_X + 0.02, KAL_X + 0.92], [13.2, 20.6], '#2BC765')
  B.podpis('tu patrzy czujnik', [KAL_X + 0.5, 15.2, 19.3], T(5, 'widzi') - 0.12, s6 - 0.06, 330, 250, { poza: p3j })
  B.napis('kilka obrotów', kil - 0.05, opu - 0.06)
  B.napis('dźwignia w dół', opu + 0.02, zab + 0.26)
  B.napis('PAUSE', PA - 0.34, F7 - 0.26, { x: 1540, y: 480, rozm: 96 })
  B.R.push({ i: 0, od: PA - 0.08, doo: PA + 0.12 }, { i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  blysk(ZG, 0, '#2BC765', kd3, 170)
  B.dz('pokrywa', otw + 0.16, 0.7)
  B.dz('dzwignia', pod3 + 0.4, 0.9)
  B.dz('wysun', ZDJ + 0.34, 0.6)
  B.dz('nasun', rol + 0.24, 0.6)
  B.dz('nasun', gil + 0.24, 0.6)
  B.dz('uderzenie', sci + 0.1, 0.8)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod + 0.2, 0.5)
  B.dz('lampka', tyl, 0.7)
  B.dz('klik', T(5, 'widzi') - 0.06, 0.5)
  B.dz('wysun', naw + 0.24, 0.4)
  B.dz('pokretlo', kil, 0.5)
  B.dz('napiecie', opu - 0.04, 0.9)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.6)
  B.dz('pokrywa', zab + 0.52, 0.6)
  B.dz('dotyk', PA, 1)
  B.dz('klik', PA + 0.02, 0.8)
  B.dz('lampka', ZG, 0.8)
  B.dz('druk', ZG + 0.12, 0.35, { dl: F7 - ZG - 0.12 })

  B.ujecie({ od: F7, doo: PUSC + 0.8, krag: { p: LED(3), dl: 0.46 }, poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.napis('PAUSE + CANCEL', T(7, 'pauzy') - 0.14, PUSC + 0.02, { x: 1540, y: 470, rozm: 66 })
  B.napis('2 sekundy', T(7, 'dwie') - 0.08, PUSC + 0.02, { x: 1540, y: 600, rozm: 66 })
  B.dz('lampka', F7, 1)
  B.dz('uderzenie', F7 + 0.22, 0.9)
  B.dz('marszcz', KA.a + 0.2, 0.6)
  B.dz('uderzenie', skl + 0.06, 0.7)
  B.dz('wysun', KA.za! + 0.2, 0.5)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.5)
  B.dz('klik', PUSC, 0.7)

  // ═════ 8. Kalibracja: podkład bez taśmy, etykieta z taśmą, za każdym razem głowica i PAUSE ═════
  const s9 = S(9)
  const K = {
    a: PUSC + 0.12,
    zde: T(8, 'najpierw') - 0.1,
    wsu: T(8, 'podkład') - 0.2,
    pd: T(8, 'czujniku') - 0.04,
    wyj: T(8, 'taśma'),
    zb: T(8, 'bok') + 0.1,
    n1: T(8, 'bok') + 0.26,
    kon: T(8, 'potem') - 0.0,
    etk: T(8, 'etykieta') + 0.54,
    zal: T(8, 'taśma', 2),
    zc: T(8, 'głowicę') + 0.26,
    n2: T(8, 'pauzę') + 0.1,
    b: s9 + 0.2,
  }
  kalibracja200(B, K, {
    sc: pasem(B, K.a, 'L', 0.52),
    skad: kd3,
    doo: s9 + 0.7,
    napisy: [
      ['sam podkład w czujniku', K.zde + 0.1, K.wyj - 0.1],
      ['taśma na bok', K.wyj - 0.02, K.zb - 0.08],
      ['głowica w dół, PAUSE', K.zb, K.kon + 0.2],
      ['etykieta w czujniku', K.kon + 0.28, K.zal - 0.04],
      ['taśma na miejscu', K.zal + 0.04, T(8, 'za') - 0.06],
      ['za każdym razem', T(8, 'za') + 0.02, T(8, 'zamknij') - 0.06],
      ['głowica w dół', T(8, 'zamknij') + 0.02, T(8, 'naciśnij') - 0.06],
      ['PAUSE', T(8, 'naciśnij') + 0.02, s9 - 0.06],
    ],
  })

  // ta sama taśma co przy nawlekaniu: napięta przed listwą podniesionej głowicy
  const kal = B.U.find((u) => u.od === K.a)!
  const pKal = kal.poza
  kal.poza = (d, t) => {
    let w!: ReturnType<Poza>
    nawijanie(d, () => { w = pKal(d, t) })
    return w
  }

  // ═════ 9. Etykiety termiczne: taśma zjeżdża z trzpieni, potem wybór druku termicznego ═════
  const s10 = S(10)
  const te = T(9, 'termiczne')
  const drk = T(9, 'drukują')
  const X9 = (Z230 ? T(9, 'ustawieniach') - 0.24 : T(9, 'sterowniku') - 0.16)
  const ZJ9 = te + 0.36
  const k9: Kl[] = [
    { t: s9 - 0.1, az: 48, el: 15, d: 66, cel: [2.6, 17.6, 4], fov: 28 },
    { t: te, az: 42, el: 14, d: 60, cel: [3, 17.6, 6], fov: 28 },
    { t: drk + 0.4, az: 34, el: 12, d: 56, cel: [2.4, 15.6, 9], fov: 28 },
    { t: X9 + 0.5, az: 28, el: 11, d: 54, cel: [2, 15, 10], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    const c = lot(t, k9)
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
    d.otworz(1)
    const z = k(t, ZJ9, ZJ9 + 0.62, IN)
    const op = zamknij(d, t, drk + 0.06, drk + 0.44, NAW_KAT)
    if (z < 1) {
      barw(d, { kat: NAW_KAT * op })
      przesunTasme(d, 54 * z)
    }
    const p = bieg(t, drk + 0.48, X9 + 0.7, 15)
    d.etykiety({ posuw: 10.6 + p, wystaje: 0.4 + p, druk: 'druk', ugiecie: 0.8 })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s9 - 0.06, doo: X9 + 0.7, sc: pasem(B, s9 - 0.06, 'D', 0.52), poza: p9 })
  B.podpis('etykiety termiczne', [7.05, 9, -13.6], T(9, 'etykiety') + 0.02, ZJ9 + 0.1, 90, 190, { poza: p9 })
  B.napis('druk bez taśmy', drk + 0.04, X9 - 0.02)
  B.dz('wysun', ZJ9 + 0.3, 0.7)
  B.dz('dzwignia', drk + 0.44, 0.8)
  B.dz('druk', drk + 0.48, 0.4, { dl: X9 - drk })

  const wyb = T(9, 'wybierz')
  const dru = T(9, 'druk')
  const ter = T(9, 'termiczny')
  const X10 = s10 - 0.14
  if (Z230) {
    const u = T(9, 'ustawieniach')
    const n = B.N.length
    menu200(B, {
      a: X9,
      b: X10 + 0.26, // okienko zjeżdża pod nadjeżdżający czarny pas
      sc: pasem(B, X9, 'L', 0.52),
      doo: s10 + 0.7,
      powrot: false,
      kroki: [
        { t: u + 0.36, kl: KL.lewy, lcd: { menu: 0 } },
        { t: u + 0.72, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
        { t: wyb - 0.06, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6') },
        { t: wyb + 0.2, kl: KL.wPrawo, lcd: poz('MEDIA TYPE', 'GAP/NOTCH') },
        { t: dru + 0.02, kl: KL.wPrawo, lcd: poz('PRINT METHOD', 'THERMAL TRANS') },
        { t: ter + 0.16, kl: KL.wDol, lcd: poz('PRINT METHOD', 'DIRECT THERMAL') },
      ],
    })
    // ekran wychodzi z panelu w poprzedniej scenie i jedzie nad czarnym pasem
    const { el } = B.N[n + 1]
    B.N[n + 1].el = (t) => el(t, lot(t, k9))
    B.napis('druk termiczny', ter + 0.2, X10 - 0.03, { x: 496, y: 876 })
    B.dz('lampka', ter + 0.24, 0.7)
  } else {
    const MON: V3 = [42, 0, -10]
    const M = monitorOkien(MON, -0.06)
    const TRYB = M.srodek(DRUK, DRUK.tryb)
    const [K1, K2] = [dru - 0.06, ter + 0.18]
    const kM: Kl[] = [
      { t: X9 - 0.1, az: -14, el: 11, d: 132, cel: [24, 18, -6], fov: 26 },
      M.kam(T(9, 'komputerze') + 0.1, 920, 64, { az: -7 }),
      M.kam(K1 - 0.08, 940, 40, { az: -5 }),
      M.kam(s10 + 0.4, 960, 35, { az: -2 }),
    ]
    const pM: Poza = (d, t) => {
      const c = lot(t, kM)
      panel(d, GOTOWA)
      d.otworz(1)
      d.etykiety({ posuw: 10.6, wystaje: 6, druk: 'druk', ugiecie: 0.8 })
      d.op.pokazMonitor(MON, -0.06, { warstwy: [warstwa('druk-zt220', DRUK), ...(t < K1 ? [] : [warstwa(t < K2 ? 'druk-transfer-a' : 'druk-termiczny-a', DRUK)])] })
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [22, 10, 0], cienR: 50 }) }
    }
    B.ujecie({ od: X9, doo: s10 + 0.7, sc: pasem(B, X9, 'L', 0.52), poza: pM })
    B.napis('sterownik w komputerze', X9 + 0.42, wyb - 0.1, { y: 44 })
    B.napis('druk termiczny', wyb - 0.02, X10 - 0.03, { y: 44 })
    const KU = T(9, 'komputerze') + 0.2
    B.N.push({ od: KU, doo: X10 + 0.2, poza: pM, el: (t, c) => <Kursor t={t} od={KU} doo={X10 + 0.2} kadr={c} p={lerp3([TRYB[0] + 9, TRYB[1] - 8, TRYB[2]], [TRYB[0] + 3.2, TRYB[1] - 0.1, TRYB[2]], k(t, KU + 0.06, K1 - 0.06, IO))} klik={[K1, K2]} /> })
    B.N.push({ od: K2, doo: X10 + 0.2, poza: pM, el: (t, c) => <Obwod t={t} od={K2} doo={X10 + 0.2} kadr={c} P={M.rogi(DRUK, DRUK.tryb)} kol={ZOLTE} ods={7} /> })
    B.dz('klik', K1, 0.8)
    B.dz('klik', K2, 0.9)
  }

  // ═════ 10. Czarny pas nawija się na gilzę i odsłania zieleń; zwinięta rolka zostawia GOTOWE ═════
  const MOC = s10 + 0.5
  const got = T(10, 'gotowe')
  const s11 = S(11)
  const A11 = T(11, Z230 ? 'komunikat' : 'dioda') + 0.05
  const ZIE = T(10, Z230 ? 'printer' : 'zielony')
  const k10: Kl[] = [
    { t: X10 - 0.1, az: -24, el: 7, d: 48, cel: [-5.4, 22.2, 16], fov: 28 },
    ...(Z230
      ? [
          { t: MOC + 0.5, az: -18, el: 6, d: 42, cel: [-5.8, 22.8, 17] as V3, fov: 28 },
          { t: ZIE - 0.04, az: -8, el: 4, d: 14.5, cel: [ED[0], ED[1] - 0.1, ED[2]] as V3, fov: 28 },
          { t: got - 0.72, az: -2, el: 3, d: 13, cel: [ED[0], ED[1] - 0.1, ED[2]] as V3, fov: 28 },
        ]
      : [
          { t: ZIE, az: -16, el: 6, d: 34, cel: [-6.6, 23, 18] as V3, fov: 28 },
          { t: T(10, 'status') + 0.12, az: -12, el: 5, d: 31, cel: [-6.8, 23.2, 18] as V3, fov: 28 },
        ]),
    { t: got - 0.12, az: 10, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: s11 + 0.2, az: 15, el: 6, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: A11 + 1, az: 24, el: 7, d: 102, cel: [0, 21.8, 0], fov: 28 },
  ]
  const kd10 = (t: number) => lot(t, k10)
  const w10 = slowo('GOTOWE', lot(got + 0.6, k10, { dryf: 0 }), 0.72)
  const aT = azK(lot(MOC + 0.2, k10, { dryf: 0 }))
  const TLO3: Miejsce = { poz: [-Math.sin(aT) * 40, 22, -Math.cos(aT) * 40], h: 10, a: aT }
  const p10 = (d: Drukarka, t: number, zle: boolean): Kadr => {
    const c = kd10(t)
    panel(d, zle ? mig(t) : GOTOWA)
    if (Z230) d.lcd(zle ? RO : RDY)
    const p = bieg(t, got - 0.3, A11 + 0.05, 12)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(14, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    if (!zle) {
      if (t < got - 0.6) {
        const x = k(t, MOC - 0.02, MOC + 0.66, Easing.bezier(0.3, 0.2, 0.62, 0.95))
        const s = lerp(47, -62, x)
        if (x < 1) wstega(d, { M: TLO3, sz: 130, pas: [-140, s], rolka: x > 0 ? { s, r: lerp(4.4, 8, x) } : undefined })
      } else {
        const x = k(t, got - 0.36, got + 0.34, TOCZ)
        const s = lerp(-DAL, DAL, x)
        if (x > 0) wstega(d, { M: w10.miejsce(d), rolka: x < 1 ? { s, r: 4.8 } : undefined, slowo: { tx: 'GOTOWE', doo: s, kryc: 1 - k(t, A11 - 0.14, A11 - 0.01) } })
      }
    }
    return c
  }
  B.ujecie({ od: X10, doo: A11 + 0.6, sc: pasem(B, X10, 'P', 0.56), poza: (d, t) => { const c = p10(d, t, false); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  if (Z230) B.dz('klik', ZIE, 0.5)
  else {
    blysk(T(10, 'zielony') - 0.02, 0, BIEL, kd10, 190)
    B.podpis('STATUS', [LED(0)[0], LED(0)[1] + 0.3, LED(0)[2]], T(10, 'zielony') - 0.04, got - 0.5, -250, -190)
  }
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.16, 1)
  B.dz('marszcz', MOC + 0.24, 0.6)
  B.dz('uderzenie', got + 0.04, 0.9)
  B.dz('druk', got - 0.3, 0.4, { dl: A11 - got + 0.2 })

  // ═════ 11. Błąd wraca; czujnik taśmy przy ściance; koniec ═════
  const cz11 = T(11, 'czujnik')
  const moz = T(11, 'może')
  const zgl = T(11, 'zgłoś')
  const X11 = cz11 - 0.3
  B.ujecie({ od: A11, doo: X11 + 0.7, krag: { p: LED(3), dl: 0.46 }, poza: (d, t) => { const c = p10(d, t, true); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.dz('lampka', A11, 1)
  B.dz('uderzenie', A11 + 0.24, 0.8)
  const kC: Kl[] = [
    { t: X11 - 0.1, az: 34, el: 11, d: 46, cel: [1.4, 17.6, 11], fov: 28 },
    { t: cz11 + 0.5, az: 16, el: 9, d: 25, cel: [-0.6, 16.4, 17], fov: 28 },
    { t: zgl + 0.4, az: 10, el: 8, d: 22, cel: [-0.8, 16.4, 17.2], fov: 28 },
  ]
  const pC: Poza = (d, t) => {
    const c = lot(t, kC)
    bezObudowy(d)
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
    d.rolka.visible = d.wieszak.visible = false
    d.barwiaca({})
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: X11, sc: pasem(B, X11, 'L', 0.52), poza: pC })
  strefa(B, cz11 + 0.24, zgl - 0.08, pC, [KAL_X + 0.02, KAL_X + 0.92], [13.2, 20.6], CZERW, true)
  B.podpis('czujnik taśmy do sprawdzenia', [KAL_X + 0.5, 15.2, 19.3], moz - 0.1, zgl - 0.12, 400, 260, { poza: pC })
  B.dz('lampka', cz11 + 0.24, 0.8)
  B.dz('klik', moz, 0.5)
  const q = { zgl, ad: T(11, 'serwis'), li: T(11, 'link') }
  scenaKoncowa(B, { ...q, p: [KAL_X + 0.5, 16, 19.3] })
  return q
}

export const Zt220BrakTasmy = utworzFilm('ZT220', film, ['druk-zt220', 'druk-transfer-a', 'druk-termiczny-a'])
export const Zt230BrakTasmy = utworzFilm('ZT230', film)
