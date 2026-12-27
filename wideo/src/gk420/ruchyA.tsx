import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, k } from '../hc100/wspolne'
import { CZERW } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { ZOLTE, bry, uniesTasme, type Sprzet } from './Zestaw'

// Małe nakładki wspólne dla tematów BrakEtykiet, OtwartaGlowica, CoDrugaEtykieta i PrzesunietyWydruk.

const d1 = (v: number) => v.toFixed(1)

/** strzałka w dół dociskająca róg pokrywy: spada, w chwili a = kliknięcie rozchodzi się żółty pierścień */
export const Docisk: React.FC<{ t: number; a: number; doo: number; kadr: Kadr; p: V3 }> = ({ t, a, doo, kadr, p }) => {
  if (t < a - 0.4 || t > doo) return null
  const [x, y0] = naEkran(kadr, p)
  const y = y0 - 20 - 96 * (1 - k(t, a - 0.36, a, IN)) - 26 * k(t, a + 0.02, a + 0.3, OUT)
  const r = k(t, a, a + 0.5, OUT)
  const dr = `M${d1(x)} ${d1(y - 150)}V${d1(y)}M${d1(x - 46)} ${d1(y - 48)}L${d1(x)} ${d1(y)}L${d1(x + 46)} ${d1(y - 48)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, a - 0.4, a - 0.26) * (1 - k(t, doo - 0.16, doo)) }}>
      {t > a && r < 1 && <circle cx={x} cy={y0} r={20 + 90 * r} fill="none" stroke={ZOLTE} strokeWidth={14 * (1 - r)} />}
      <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dr} fill="none" stroke={TUSZ} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** strzałki w lewo i w prawo od czujnika, w chwili zakaz przekreślone na czerwono: czujnika się nie przesuwa. l, p = punkty 3D po obu stronach */
export const NieRuszaj: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; l: V3; p: V3; zakaz: number; dl?: number }> = ({ t, od, doo, kadr, l, p, zakaz, dl = 150 }) => {
  if (t < od || t > doo) return null
  const [L, P] = [naEkran(kadr, l), naEkran(kadr, p)]
  const [ux, uy] = (() => { const m = Math.hypot(P[0] - L[0], P[1] - L[1]) || 1; return [(P[0] - L[0]) / m, (P[1] - L[1]) / m] })()
  const u = k(t, od, od + 0.28, OUT)
  const n = 12 * Math.sin((t - od) * 5) * (1 - k(t, zakaz, zakaz + 0.1))
  const z = k(t, zakaz, zakaz + 0.18, IO)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo)) }}>
      {([[L, -1], [P, 1]] as [number[], number][]).map(([q, s], i) => {
        const at = (a: number, b: number) => [q[0] + s * a * ux - b * uy, q[1] + s * a * uy + b * ux]
        const f = (v: number[]) => `${d1(v[0])} ${d1(v[1])}`
        const kon = dl * u + n * s
        const dr = `M${f(at(0, 0))}L${f(at(kon, 0))}M${f(at(kon - 44, -42))}L${f(at(kon, 0))}L${f(at(kon - 44, 42))}`
        const c = at(kon * 0.45, 0)
        return (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={dr} stroke="#FFFFFF" strokeWidth={32} />
            <path d={dr} stroke={TUSZ} strokeWidth={18} />
            {z > 0 && <path d={`M${d1(c[0] - 58)} ${d1(c[1] - 58)}L${d1(c[0] - 58 + 116 * z)} ${d1(c[1] - 58 + 116 * z)}`} stroke={CZERW} strokeWidth={20} />}
          </g>
        )
      })}
    </svg>
  )
}

// ───────── GC420t: blokada, która podpiera otwartą pokrywę (z obroną: dopóki model jej nie ma, nic się nie dzieje) ─────────

/** miejsce blokady; w pozostałych wersjach i w modelu bez blokady undefined */
export const miejsceBlokady = (H: Sprzet): V3 | undefined => (H as Sprzet & { BLOK?: V3 }).BLOK
/** u = 0 podpiera pokrywę, 1 = wciśnięta */
export const blokada = (d: DrukarkaFilm, u: number) => (d as DrukarkaFilm & { blokada?: (u: number) => void }).blokada?.(u)
/** strzałka w dół, która w chwili a naciska blokadę */
export const NacisnijBlokade: React.FC<{ t: number; a: number; doo: number; kadr: Kadr; p: V3 }> = ({ t, a, doo, kadr, p }) => <Docisk t={t} a={a} doo={doo} kadr={kadr} p={p} />

// ───────── podniesione etykiety: pod spodem widać czujnik; kąt i początek osobno dla każdej obudowy ─────────
const UNIES: Record<Sprzet['odm'], [number, number, number]> = { gkd: [24, 0.6, 5], gkt: [28, 0.3, 3.7], gcd: [33, 0, 3.2], gct: [35, 0, 3] }
export const uniesEt = (H: Sprzet, x: number) => {
  const [kat, so, dl] = UNIES[H.odm]
  return uniesTasme(x, kat, { so, dl })
}
/** zbliżenie diody, w którym cały panel z nazwą modelu mieści się w kadrze */
export const kamDioda = (H: Sprzet) => ({ ...H.K.dioda, d: 16.5, cel: [H.K.panel.cel[0] * 0.75 + H.LED[0] * 0.25, H.LED[1], H.LED[2]] as V3 })
/** dalszy ciąg kabla z tyłu: po blacie skręca za drukarką, mija jej prawy bok i wychodzi poza kadr, więc w żadnym ujęciu nie widać urwanego końca */
export const kabelWBok = (H: Sprzet, n: 'zas' | 'usb'): V3[] => {
  const [x, , z] = H.ZL[n]
  const P: V3[] = n === 'usb' ? [[1.4, 0.7, -7.4], [5, 0.3, -8.6], [10, 0.3, -6.5], [15, 0.3, -1], [24, 0.3, 10], [45, 0.3, 32], [105, 0.3, 132]] : [[0.3, 0.6, -8.4], [2.8, 0.3, -11.4], [9, 0.3, -12], [17, 0.3, -8], [23, 0.3, -1.5], [33, 0.3, 9], [54, 0.3, 32], [114, 0.3, 132]]
  const zn = H.gk ? 1 : -1 // GC420: włącznik i zasilanie po drugiej stronie, więc kable skręcają w lustrzanym odbiciu
  return P.map(([a, b, c]) => [x + zn * a, b, z + c])
}

// ───────── GC420: zielone pokrętło rozstawu prowadnic z przodu po prawej (miejsce z wnetrze-gc.ts: zr, y, promień w mm) ─────────
const POKR = { gcd: [46.6, 77, 10], gct: [63, 79, 10.4] } as const
const POKR_X = 6.8
const TARCZE = new WeakMap<DrukarkaFilm, { m: THREE.Mesh; p: THREE.Vector3 }[]>()
/** środek tarczy pokrętła; w GK420 undefined */
export const miejscePokretla = (H: Sprzet): V3 | undefined => (H.odm === 'gcd' || H.odm === 'gct' ? [POKR_X, (POKR[H.odm][1] + 4) / 10, bry(H.odm).Z(POKR[H.odm][0])] : undefined)
/** o ile rozsunąć prowadnice (cm na stronę): w GC420 za prawą prowadnicą stoi zielone pokrętło, więc przy szerokich etykietach zostaje 3 mm */
export const rozstaw = (H: Sprzet, cm: number) => (H.gk ? cm : Math.min(cm, 0.3))
/** obrót pokrętła w stopniach (0 = jak w modelu) */
export const pokretlo = (d: DrukarkaFilm, stopnie: number) => {
  if (d.odm !== 'gcd' && d.odm !== 'gct') return
  const [zr, y, r] = POKR[d.odm]
  const os = new THREE.Vector3(0, y / 10, d.b.Z(zr))
  let L = TARCZE.get(d)
  if (!L) {
    L = []
    d.baza.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || m.parent !== d.baza && m.parent?.parent !== d.baza) return
      m.geometry.computeBoundingBox()
      const B = m.geometry.boundingBox!
      const s = B.getCenter(new THREE.Vector3()).add(m.position)
      const w = B.getSize(new THREE.Vector3())
      if (Math.hypot(s.y - os.y, s.z - os.z) < 0.08 && s.x > 6.3 && s.x < 7.5 && w.x < 1 && w.y <= (2 * r) / 10 + 0.2) L!.push({ m, p: m.position.clone() })
    })
    TARCZE.set(d, L)
    const M = L
    d.poZeruj.push(() => M.forEach(({ m, p }) => { m.rotation.set(0, 0, 0); m.position.copy(p) }))
  }
  const a = (stopnie * Math.PI) / 180
  for (const { m, p } of L) {
    m.rotation.set(a, 0, 0)
    m.position.copy(p).sub(os).applyAxisAngle(new THREE.Vector3(1, 0, 0), a).add(os)
  }
}
/** łuk ze strzałką wokół pokrętła: ruch w chwilach a..b. Do przodu = prowadnice się zamykają (instrukcja GC420t: „Close the media guides by turning the knob to the front”) */
export const Obrot: React.FC<{ t: number; a: number; b: number; kadr: Kadr; H: Sprzet }> = ({ t, a, b, kadr, H }) => {
  const c = miejscePokretla(H)
  if (!c || t < a - 0.2 || t > b + 0.35) return null
  const R = 1.75
  const n = 26
  const u = k(t, a - 0.1, a + 0.35, OUT)
  const P = Array.from({ length: n + 1 }, (_, i) => { const f = ((117 - 112 * u * (i / n)) * Math.PI) / 180; return naEkran(kadr, [c[0] + 1.15, c[1] - 0.4 + R * Math.sin(f), c[2] + R * Math.cos(f)]) })
  const [e, g] = [P[n], P[n - 3]]
  const f = Math.atan2(e[1] - g[1], e[0] - g[0])
  const gr = (q: number) => `${d1(e[0] + 56 * Math.cos(f + q))} ${d1(e[1] + 56 * Math.sin(f + q))}`
  const dr = `M${P.map((q) => `${d1(q[0])} ${d1(q[1])}`).join('L')}M${gr(2.4)}L${d1(e[0])} ${d1(e[1])}L${gr(-2.4)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, a - 0.2, a) * (1 - k(t, b + 0.15, b + 0.35)) }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dr} fill="none" stroke={TUSZ} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
