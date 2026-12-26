import React from 'react'
import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { SPR } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import type { Rodzaj as RodzajB, Wstega } from '../zt610/model'
import { LIN_T } from './etykiety'
import { SZER, type DrukarkaFilm, type OpcjeEtykiet, type Rodzaj } from './film'
import { RW, WN, WOZ } from '../zd220/wnetrze'

// Zbliżenia do filmów „puste etykiety” i „blady wydruk” (ZD620/ZD621): drukarka bez klapy, sama głowica nad etykietą, blask ciepła na linii druku,
// etykiety i rysy na płasko, odliczana minuta. Głowica to te same siatki co w modelu; zeruj() przywraca zwykły wygląd.

type Czesci = { glow: THREE.Group; zar: THREE.Mesh; rysy: { m: THREE.Mesh; mt: THREE.MeshBasicMaterial; n: number }[]; schowane: THREE.Object3D[] }
const PAM = new WeakMap<DrukarkaFilm, Czesci>()

/** siatki głowicy w modelu: płytka z linią grzejną i kostki, które ją trzymają */
const czesciGlowicy = (d: DrukarkaFilm): THREE.Object3D[] => {
  const r = d.typ === 't' ? d.w.wozek!.children[0] : d.klapaW
  const i = r.children.findIndex((m) => (m as THREE.Mesh).material === d.w.glowicaM[0])
  return r.children.slice(i, i + (d.typ === 't' ? 6 : 30))
}
/** linia grzejna w układzie rodzica głowicy (klapa „d”, wózek „t”) */
const linia = (d: DrukarkaFilm): V3 => (d.typ === 't' ? [0, LIN_T[1] / 10, d.b.Z(LIN_T[0])] : [0, (WN.d.wal[1] + RW + 0.35) / 10, d.b.Z(WN.d.wal[0])])

/** ślad paznokcia po skosie etykiety, w cm od jej środka: [x, z] */
const slad = (u: number): [number, number] => [lerp(-3.4, 3.5, u), lerp(1.35, -1.2, u) + 0.3 * Math.sin(u * Math.PI) + 0.012 * Math.sin(u * 37)]
const ODC = 120
const nowaRysa = (): Czesci['rysy'][number] => {
  const P: number[] = []
  const I: number[] = []
  for (let i = 0; i <= ODC; i++) {
    const u = i / ODC
    const [x, z] = slad(u)
    const [a, b] = [slad(Math.max(0, u - 0.01)), slad(Math.min(1, u + 0.01))]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = 0.1 * Math.min(1, 0.25 + i / 9, 0.08 + (ODC - i) / 46) * (0.95 + 0.05 * Math.sin(i * 1.9))
    for (const s of [1, -1]) P.push(x + (s * w * (b[1] - a[1])) / l, 0, z - (s * w * (b[0] - a[0])) / l)
    if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setIndex(I)
  const mt = new THREE.MeshBasicMaterial({ color: '#101417', side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  const m = new THREE.Mesh(g, mt)
  m.renderOrder = 2
  m.frustumCulled = false
  return { m, mt, n: I.length }
}
const czesci = (d: DrukarkaFilm): Czesci => {
  const jest = PAM.get(d)
  if (jest) return jest
  // głowica: początek układu na środku linii grzejnej, liniałem w dół
  const glow = new THREE.Group()
  const sr = new THREE.Group()
  const L = linia(d)
  sr.position.set(-L[0], -L[1], -L[2])
  for (const m of czesciGlowicy(d)) sr.add(m.clone())
  const ob = new THREE.Group()
  ob.rotation.x = d.typ === 't' ? (WOZ.kat * Math.PI) / 180 : 0
  ob.add(sr)
  glow.add(ob)
  // blask ciepła: pas światła na etykiecie, najjaśniejszy na linii druku
  const c0 = plotno(64, 256)
  const c = c0.getContext('2d')!
  const gr = c.createLinearGradient(0, 0, 0, 256)
  for (const [x, a] of [[0, 0], [0.3, 0.16], [0.44, 0.62], [0.5, 1], [0.56, 0.62], [0.7, 0.16], [1, 0]]) gr.addColorStop(x, `rgba(255,${Math.round(96 + 90 * a)},${Math.round(30 + 70 * a * a)},${a})`)
  c.fillStyle = gr
  c.fillRect(0, 0, 64, 256)
  c.globalCompositeOperation = 'destination-in'
  const gb = c.createLinearGradient(0, 0, 64, 0)
  for (const [x, a] of [[0, 0], [0.06, 1], [0.94, 1], [1, 0]]) gb.addColorStop(x, `rgba(0,0,0,${a})`)
  c.fillStyle = gb
  c.fillRect(0, 0, 64, 256)
  const zar = new THREE.Mesh(new THREE.PlaneGeometry(SZER + 0.4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tekstura(c0), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }))
  zar.renderOrder = 5
  const rysy = [nowaRysa(), nowaRysa(), nowaRysa(), nowaRysa()]
  const q: Czesci = { glow, zar, rysy, schowane: [] }
  for (const m of [glow, zar, ...rysy.map((r) => r.m)]) {
    m.visible = false
    d.g.add(m)
  }
  d.poZeruj.push(() => {
    glow.visible = zar.visible = false
    rysy.forEach(({ m }) => (m.visible = false))
    q.schowane.forEach((m) => (m.visible = true))
    q.schowane = []
  })
  PAM.set(d, q)
  return q
}

/** sam blat: bez drukarki, rolki i taśmy (tylko pod pełnym przejściem) */
export const samBlat = (d: DrukarkaFilm) => {
  d.klapa.visible = d.baza.visible = false
  if (d.w.wozek) d.w.wozek.visible = false
  d.etykiety(null)
  d.barwiaca(null)
}
/** drukarka bez klapy: widać rolkę, wałek i głowicę („t”: cały wózek z taśmą barwiącą); wołać przy d.otworz(0) i pod pełnym przejściem */
export const bezKlapy = (d: DrukarkaFilm) => {
  const q = czesci(d)
  const hid = (m: THREE.Object3D) => {
    if (!m.visible) return
    m.visible = false
    q.schowane.push(m)
  }
  if (d.typ === 't') return hid(d.klapaW)
  const zost = new Set(czesciGlowicy(d))
  d.klapaW.children.forEach((m) => zost.has(m) || hid(m))
}
/** sama głowica: p = środek linii grzejnej, liniałem w dół; rx, rz = pochylenie (rad) */
export const samaGlowica = (d: DrukarkaFilm, p: V3, o: { rx?: number; rz?: number; ry?: number } = {}) => {
  const { glow } = czesci(d)
  glow.visible = true
  glow.position.set(...p)
  glow.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)
}
/** blask ciepła na etykiecie wzdłuż linii druku: p = środek linii, moc 0..1, sz = jak szeroko się rozchodzi (cm), rx = pochylenie etykiety */
export const blask = (d: DrukarkaFilm, p: V3, moc: number, sz = 1.6, rx = 0) => {
  const { zar } = czesci(d)
  zar.visible = moc > 0.004
  zar.position.set(...p)
  zar.rotation.x = rx
  zar.scale.set(1, 1, sz)
  ;(zar.material as THREE.MeshBasicMaterial).opacity = Math.min(1, moc)
}
/** obraca siatkę wokół osi przez punkt piw (rx wokół x, rz wokół z), potem przesuwa o v; p0 = położenie siatki przed obrotem */
export const wokol = (m: THREE.Object3D, piw: V3, o: { rx?: number; ry?: number; rz?: number; v?: V3; p0?: V3 }) => {
  const { rx = 0, ry = 0, rz = 0, v = [0, 0, 0], p0 = [0, 0, 0] } = o
  m.rotation.set(rx, ry, rz)
  const q = new THREE.Vector3(p0[0] - piw[0], p0[1] - piw[1], p0[2] - piw[2]).applyEuler(m.rotation)
  m.position.set(piw[0] + q.x + v[0], piw[1] + q.y + v[1], piw[2] + q.z + v[2])
  return m
}
/** rysa paznokciem nr i (0..3): p = środek etykiety, ile = jaka część już jest (0..1), kol = barwa śladu */
export const rysa = (d: DrukarkaFilm, i: number, p: V3, ile: number, kol: string) => {
  const { m, mt, n } = czesci(d).rysy[i]
  m.visible = ile > 0.01
  m.position.set(...p)
  m.rotation.set(0, 0, 0)
  m.geometry.setDrawRange(0, 6 * Math.round((n / 6) * Math.min(1, ile)))
  mt.color.set(kol)
  return m
}
/** koniec rysy w cm od środka etykiety (do podpisów): u = 0..1 wzdłuż śladu */
export const pktRysy = (p: V3, u: number): V3 => [p[0] + slad(u)[0], p[1], p[2] + slad(u)[1]]

/**
 * jak d.etykiety, ale druk zaczyna się od miejsca q0 taśmy (cm, liczone jak posuw); wcześniejsze etykiety są zupełnie puste.
 * Linia grzejna drukuje w chwili posuw = q0 + d.tor.druk; i = numer wolnej wstęgi (0..3)
 */
export const drukOd = (d: DrukarkaFilm, q0: number, o: OpcjeEtykiet & { posuw: number; wystaje: number; druk: Rodzaj }, i = 3) => {
  d.etykiety(o)
  const T = d.tor
  const g = Math.max(T.druk, Math.min(o.wystaje, o.posuw - q0))
  d.wydruk.ustaw(T.druk, g, T.p, -SZER / 2, o.posuw, o.druk as RodzajB, SZER)
  d.tasmy[i].ustaw(g, o.wystaje, T.p, -SZER / 2, o.posuw, 'puste', SZER)
}

/** jak drukOd, ale od miejsca q1 na taśmie drukarka drukuje już coś innego (druk1): na blacie leżą kolejno pusta końcówka, druk i druk1 */
export const drukPotem = (d: DrukarkaFilm, q0: number, q1: number, o: OpcjeEtykiet & { posuw: number; wystaje: number; druk: Rodzaj }, druk1: Rodzaj) => {
  drukOd(d, q0, o)
  const T = d.tor
  const g0 = Math.max(T.druk, Math.min(o.wystaje, o.posuw - q0))
  const g1 = Math.max(T.druk, Math.min(o.wystaje, o.posuw - q1))
  if (g1 <= T.druk + 0.005) return
  d.wydruk.ustaw(T.druk, g1, T.p, -SZER / 2, o.posuw, druk1 as RodzajB, SZER)
  if (g0 > g1 + 0.005) d.tasmy[2].ustaw(g1, g0, T.p, -SZER / 2, o.posuw, o.druk as RodzajB, SZER)
}

/** zamienia strony wstęgi: na wierzchu podkład, pod spodem etykiety (wołać po d.etykiety; następne ustawienie cofa zamianę) */
export const naOdwrot = (w: Wstega) => {
  const q = w as unknown as Record<'matG' | 'matD', { map: THREE.Texture | null }>
  ;[q.matG.map, q.matD.map] = [q.matD.map, q.matG.map]
}

/** odliczana minuta: tarcza z napisem „1 min” obiega raz od a do b */
export const Minuta: React.FC<{ t: number; od: number; a: number; b: number; doo: number; x?: number; y?: number; r?: number; kol?: string }> = ({ t, od, a, b, doo, x = 960, y = 560, r = 150, kol = '#15994A' }) => {
  const u = k(t, a, b, (v) => v)
  const R = r - 24
  const kat = 2 * Math.PI * u
  const we = k(t, od, od + 0.26, SPR)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.75, 1, we)})`}>
        <circle r={r + 14} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 10px 22px rgba(19,32,43,.2))' }} />
        <circle r={R} fill="none" stroke="#D5DDE1" strokeWidth={22} />
        <circle r={R} fill="none" stroke={kol} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={`${u} 1.2`} transform="rotate(-90)" opacity={u > 0.002 ? 1 : 0} />
        <circle cx={R * Math.sin(kat)} cy={-R * Math.cos(kat)} r={17 * k(t, od + 0.1, od + 0.3, OUT)} fill={TUSZ} />
        <text textAnchor="middle" y={26} fontSize={r * 0.5} fontWeight={760} letterSpacing="-0.03em" fill={TUSZ} fontFamily="InterHC, Inter, Arial, sans-serif">1 min</text>
      </g>
    </svg>
  )
}
