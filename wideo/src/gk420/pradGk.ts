import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Kadr, V3 } from '../hc100/silnik'
import { clamp01, lerp } from '../hc100/wspolne'
import { lerp3 } from '../zt231/Film'
import { Kabel } from '../zt231/dodatki'
import { prostokat } from '../zt231/model'
import type { DrukarkaFilm } from './film'

// Droga prądu do filmu „nie włącza się” (GK420/GC420): jasna linia w kablu i po wierzchu zasilacza, listwa zasilająca i zasilacz z diodą.
// Linia i listwa są umowne; drukarka zostaje nietknięta. Kształty te same co w serii ZD620/ZD621 (zasilacz z rysunku Zebry „Attaching Power”).

// ───────────────────────── zasilacz ─────────────────────────
// Układ własny: x od strony drukarki (−) do strony sieci (+), podstawa na y = 0. Dioda na wierzchu przy kablu drukarki.

const D = 14.2
const S = 6.2
const W = 3.7
/** środek wejść nad blatem (cm) */
const YW = 1.85
/** dioda na wierzchu */
const LX = -4.9

export type Zasil = {
  poz: V3
  obrY?: number
  /** wielkość (inny, słabszy zasilacz jest mniejszy) */
  sk?: number
  /** zielona dioda 0..1 */
  led?: number
  /** kabel sieciowy: x = wsunięcie wtyczki 0..1, sr = punkty po drodze, kon = wtyczka do ściany (bolce ku −z obróconego układu); null = bez kabla */
  siec?: { x: number; sr: V3[]; kon?: { poz: V3; obrY?: number } } | null
  /** kabel do drukarki, gdy nie rysuje go d.zasilanie: punkty od końca kabla do zasilacza (kabelDoZas) */
  dc?: V3[]
}
const os = (o: Zasil, v: V3): V3 => {
  const { poz, obrY = 0, sk = 1 } = o
  const [c, s] = [Math.cos(obrY), Math.sin(obrY)]
  return [poz[0] + sk * (v[0] * c + v[2] * s), poz[1] + sk * v[1], poz[2] + sk * (-v[0] * s + v[2] * c)]
}
/** miejsca zasilacza w świecie: dioda, wyjście kabla do drukarki, gniazdo kabla sieciowego, środek wierzchu, bok od strony kamery (+z), środek bryły */
export const mZas = (o: Zasil) => ({ led: os(o, [LX, W, 0]), dc: os(o, [-D / 2, YW, 0]), ac: os(o, [D / 2, YW, 0]), wierzch: os(o, [0, W, 0]), bok: os(o, [-1, W * 0.26, S / 2]), sr: os(o, [0, W / 2, 0]) })
/** ogon kabla dla d.zasilanie(x, ogon): od drukarki przez punkty sr do zasilacza */
export const kabelDoZas = (o: Zasil, sr: V3[] = []): V3[] => [...sr, os(o, [-D / 2 - 6, 0.9, 0]), os(o, [-D / 2 - 2.6, YW - 0.1, 0]), os(o, [-D / 2 - 0.9, YW, 0])]
/** ile cm wtyczka sieciowa jest wysunięta przy x = 0 */
export const WYS_C13 = 6

type Bryly = { g: THREE.Group; led: THREE.MeshBasicMaterial; wt: THREE.Group; kab: Kabel; kdc: Kabel }
const PAMZ = new WeakMap<DrukarkaFilm, Bryly[]>()
const nowy = (d: DrukarkaFilm): Bryly => {
  const g = new THREE.Group()
  const wt = new THREE.Group()
  const obud = new THREE.MeshPhysicalMaterial({ color: '#3A3E42', roughness: 0.58, clearcoat: 0.12, clearcoatRoughness: 0.5 })
  const gora = new THREE.MeshPhysicalMaterial({ color: '#42464B', roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.5 })
  const guma = new THREE.MeshStandardMaterial({ color: '#17191C', roughness: 0.6 })
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const stal = new THREE.MeshStandardMaterial({ color: '#B8BEC2', roughness: 0.3, metalness: 0.85 })
  const dodaj = (q: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0], cien = true) => {
    const s = new THREE.Mesh(q, m)
    s.position.set(...p)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  dodaj(new RoundedBoxGeometry(D, W / 2, S, 4, 0.13), obud, g, [0, W / 4, 0])
  dodaj(new RoundedBoxGeometry(D, W / 2 - 0.02, S, 4, 0.13), gora, g, [0, (3 * W) / 4 + 0.01, 0])
  dodaj(new THREE.BoxGeometry(D - 0.12, 0.5, S - 0.12), obud, g, [0, W / 2, 0], false)
  // wyjście kabla do drukarki
  dodaj(new THREE.CylinderGeometry(0.3, 0.46, 1.1, 24).rotateZ(Math.PI / 2), guma, g, [-D / 2 - 0.5, YW, 0])
  // gniazdo kabla sieciowego: rama i ciemne wnętrze z trzema stykami
  dodaj(new RoundedBoxGeometry(0.16, 2.3, 3.1, 2, 0.06), guma, g, [D / 2, YW, 0], false)
  dodaj(new THREE.BoxGeometry(0.06, 1.75, 2.5), czern, g, [D / 2 + 0.07, YW, 0], false)
  for (const [y, z] of [[0.3, 0], [-0.25, 0.7], [-0.25, -0.7]]) dodaj(new THREE.BoxGeometry(0.1, 0.4, 0.2), stal, g, [D / 2 + 0.1, YW + y, z], false)
  // dioda na wierzchu
  const led = new THREE.MeshBasicMaterial({ color: '#59626A', toneMapped: false })
  dodaj(new RoundedBoxGeometry(0.42, 0.08, 1.1, 2, 0.04), led, g, [LX, W + 0.01, 0], false)
  // wtyczka kabla sieciowego przy zasilaczu: początek układu na czole, +x w stronę kabla
  dodaj(new RoundedBoxGeometry(2.6, 1.6, 2.35, 3, 0.16), guma, wt, [0.3, 0, 0])
  dodaj(new RoundedBoxGeometry(1.7, 1.95, 2.8, 3, 0.24), guma, wt, [2.2, 0, 0])
  dodaj(new THREE.CylinderGeometry(0.36, 0.52, 1.3, 20).rotateZ(-Math.PI / 2), guma, wt, [3.6, 0, 0])
  const kab = new Kabel(0.33, guma, 170, 14)
  const kdc = new Kabel(0.24, guma, 130, 12)
  d.g.add(g, wt, kab.m, kdc.m)
  return { g, led, wt, kab, kdc }
}
const SZARA = new THREE.Color('#59626A')
const ZIELONA = new THREE.Color('#2CE05A')
/** zasilacz nr i (0..1); wołać w każdej klatce poza(), zeruj() go chowa */
export const zasilacz = (d: DrukarkaFilm, i: number, o: Zasil) => {
  let q = PAMZ.get(d)
  if (!q) {
    const n = [nowy(d), nowy(d)]
    const schowaj = () => n.forEach((b) => { b.g.visible = b.wt.visible = b.kab.m.visible = b.kdc.m.visible = false })
    schowaj()
    d.poZeruj.push(schowaj)
    PAMZ.set(d, (q = n))
  }
  const { g, led, wt, kab, kdc } = q[i]
  const { poz, obrY = 0, sk = 1, siec } = o
  g.visible = true
  g.position.set(...poz)
  g.rotation.y = obrY
  g.scale.setScalar(sk)
  led.color.copy(SZARA).lerp(ZIELONA, o.led ?? 0)
  wt.visible = kab.m.visible = !!siec
  kdc.m.visible = !!o.dc
  if (o.dc) kdc.ustaw(kabelDoZas(o, o.dc), 0.5)
  if (!siec) return
  const w = D / 2 + WYS_C13 * (1 - siec.x)
  wt.position.set(...os(o, [w, YW, 0]))
  wt.rotation.y = obrY
  wt.scale.setScalar(sk)
  const P: V3[] = [os(o, [w + 3.9, YW, 0]), os(o, [w + 5.2, YW - 0.15, 0]), ...siec.sr]
  if (siec.kon) {
    const { poz: p, obrY: a = 0 } = siec.kon
    d.dod.wtykSc.visible = true
    d.dod.wtykSc.position.set(...p)
    d.dod.wtykSc.rotation.set(0, a, 0)
    for (const l of [8, 3.3]) P.push([p[0] + Math.sin(a) * l, p[1], p[2] + Math.cos(a) * l])
  }
  kab.ustaw(P, 0.5)
}

export const PRAD = '#FFC81E'
/** czoło wtyczki sieciowej względem lica gniazdka, gdy jest wciśnięta do końca */
export const WSUN = -1.4

// ───────────────────────── trasy ─────────────────────────

const dl = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const plus = (a: V3, b: V3, m = 1): V3 => [a[0] + b[0] * m, a[1] + b[1] * m, a[2] + b[2] * m]
const miara = new WeakMap<V3[], number[]>()
export const dlugosci = (P: V3[]) => {
  let L = miara.get(P)
  if (!L) {
    L = [0]
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dl(P[i - 1], P[i]))
    miara.set(P, L)
  }
  return L
}
/** punkt trasy w miejscu u (0 = początek, 1 = koniec) */
export const naTrasie = (P: V3[], u: number): V3 => {
  const L = dlugosci(P)
  const s = clamp01(u) * L[L.length - 1]
  let i = 1
  while (i < L.length - 1 && L[i] < s) i++
  return lerp3(P[i - 1], P[i], (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]))
}
/** ta sama krzywa, którą rysuje Kabel */
const krzywa = (p: V3[], n = 150): V3[] => new THREE.CatmullRomCurve3(p.map((x) => new THREE.Vector3(...x)), false, 'centripetal', 0.5).getSpacedPoints(n).map((v) => [v.x, v.y, v.z])

/** wtyczka sieciowa: czoło i kierunek (bolce ku −z obróconego układu) */
export type Wt = { poz: V3; obrY: number; obrX: number }
/** punkt na osi wtyczki, l cm za czołem */
export const osWt = (q: Wt, l: number): V3 => {
  const v = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(q.obrX, q.obrY, 0, 'YXZ'))
  return plus(q.poz, [v.x, v.y, v.z], l)
}
/** gniazdko w ścianie: środek lica i obrót; wys = ile cm wtyczka jest wysunięta */
export type Gn = { p: V3; y: number }
export const wGniazdku = (g: Gn, wys: number): Wt => ({ poz: [g.p[0] + Math.sin(g.y) * (WSUN + wys), g.p[1], g.p[2] + Math.cos(g.y) * (WSUN + wys)], obrY: g.y, obrX: 0 })
/** stawia wtyczkę sieciową i oddaje dwa ostatnie punkty kabla (do siec.sr zasilacza) */
export const stawWtyke = (d: DrukarkaFilm, q: Wt): V3[] => {
  const w = d.dod.wtykSc
  w.visible = true
  w.position.set(...q.poz)
  w.rotation.set(q.obrX, q.obrY, 0, 'YXZ')
  return [osWt(q, 8), osWt(q, 3.3)]
}
/** droga prądu w kablu sieciowym: od wtyczki do zasilacza (o.siec.x = 1) */
export const trasaSieci = (o: Zasil, sr: V3[], q: Wt): V3[] => {
  const { ac, dc } = mZas(o)
  const L = dl(ac, dc)
  const v: V3 = [(ac[0] - dc[0]) / L, 0, (ac[2] - dc[2]) / L]
  return [osWt(q, -0.2), ...krzywa([plus(ac, v, 3.9), plus(plus(ac, v, 5.2), [0, -0.15, 0]), ...sr, osWt(q, 8), osWt(q, 3.3)]).reverse(), ac]
}
/** przez zasilacz: po wierzchu, przez diodę */
export const trasaZas = (o: Zasil): V3[] => {
  const { ac, dc, wierzch, led } = mZas(o)
  const y = wierzch[1] + 0.12
  return [[ac[0], y, ac[2]], [wierzch[0], y, wierzch[2]], [led[0], y, led[2]], [dc[0], y, dc[2]]]
}
/** droga prądu w kablu zasilacza do wtyczki drukarki; gn = gniazdo, x = wsunięcie, ogon = kabelDoZas(…) */
export const trasaDruk = (gn: V3, x: number, ogon: V3[], odsun = 7): V3[] => {
  const [px, py, pz] = gn
  const z1 = pz - 0.05 - odsun * (1 - x) - 2.2
  return [...krzywa([[px, py, z1 + 0.05], [px, py, z1 - 1.2], [px, py - 0.2, z1 - 3], ...ogon]).reverse(), [px, py, z1 + 2.6]]
}

// ───────────────────────── linia prądu ─────────────────────────

/** Nić o stałej grubości na ekranie. Zwykła: rysowana tuż przed kablem; na wylot: widać ją przez obudowę. */
class Nic {
  m: THREE.Mesh
  kula: THREE.Mesh
  private geo = new THREE.BufferGeometry()
  private ile = 240
  private s = 8
  constructor(d: DrukarkaFilm, naWylot: boolean) {
    const { ile, s } = this
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ile + 1) * (s + 1) * 3), 3))
    const I: number[] = []
    for (let i = 0; i < ile; i++)
      for (let j = 0; j < s; j++) {
        const a = i * (s + 1) + j
        I.push(a, a + 1, a + s + 1, a + 1, a + s + 2, a + s + 1)
      }
    this.geo.setIndex(I)
    const mat = new THREE.MeshBasicMaterial({ color: PRAD, toneMapped: false, side: THREE.DoubleSide, depthTest: !naWylot, transparent: naWylot })
    if (!naWylot)
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.xyz *= 1. - 1.6 / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;')
      }
    this.m = new THREE.Mesh(this.geo, mat)
    this.kula = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat)
    this.m.frustumCulled = this.kula.frustumCulled = false
    if (naWylot) this.m.renderOrder = this.kula.renderOrder = 20
    d.g.add(this.m, this.kula)
    this.ukryj()
  }
  ukryj() {
    this.m.visible = this.kula.visible = false
  }
  ustaw(P: V3[], u0: number, u1: number, c: Kadr, glowa: number, px: number) {
    if (u1 - u0 < 1e-3) return
    const { ile, s } = this
    const f = new THREE.Vector3(c.cel[0] - c.poz[0], c.cel[1] - c.poz[1], c.cel[2] - c.poz[2]).normalize()
    const naPx = (2 * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080
    const gr = (p: V3) => Math.max(0.03, px * naPx * Math.max(2, (p[0] - c.poz[0]) * f.x + (p[1] - c.poz[1]) * f.y + (p[2] - c.poz[2]) * f.z))
    const Q = Array.from({ length: ile + 1 }, (_, i) => naTrasie(P, lerp(u0, u1, i / ile)))
    const B = this.geo.attributes.position as THREE.BufferAttribute
    const t = new THREE.Vector3()
    const a = new THREE.Vector3(0.31, 0.9, 0.3)
    const b = new THREE.Vector3()
    Q.forEach((p, i) => {
      const x = Q[Math.max(0, i - 1)]
      const y = Q[Math.min(ile, i + 1)]
      t.set(y[0] - x[0], y[1] - x[1], y[2] - x[2]).normalize()
      a.addScaledVector(t, -a.dot(t))
      if (a.lengthSq() < 1e-6) a.set(t.y, t.z, t.x).addScaledVector(t, -(t.y * t.x + t.z * t.y + t.x * t.z))
      a.normalize()
      b.crossVectors(t, a)
      const r = gr(p)
      for (let j = 0; j <= s; j++) {
        const q = (j / s) * Math.PI * 2
        const [cq, sq] = [Math.cos(q) * r, Math.sin(q) * r]
        B.setXYZ(i * (s + 1) + j, p[0] + a.x * cq + b.x * sq, p[1] + a.y * cq + b.y * sq, p[2] + a.z * cq + b.z * sq)
      }
    })
    B.needsUpdate = true
    this.m.visible = true
    this.kula.visible = glowa > 0
    this.kula.position.set(...Q[ile])
    this.kula.scale.setScalar(gr(Q[ile]) * (1 + 1.4 * glowa))
  }
}

// ───────────────────────── rzeczy dołożone do modelu ─────────────────────────

type Rzeczy = { kab: Nic[]; wew: Nic[]; listwa: THREE.Group; kabL: Kabel }
const PAM = new WeakMap<DrukarkaFilm, Rzeczy>()
const moje = (d: DrukarkaFilm): Rzeczy => {
  const jest = PAM.get(d)
  if (jest) return jest
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0], cien = true) => {
    const s = new THREE.Mesh(g, m)
    s.position.set(...p)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const biel = new THREE.MeshPhysicalMaterial({ color: '#F3F5F6', roughness: 0.35, clearcoat: 0.3 })
  const wnetrze = new THREE.MeshPhysicalMaterial({ color: '#E7EAEC', roughness: 0.4, side: THREE.BackSide })
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const stal = new THREE.MeshStandardMaterial({ color: '#B8BEC2', roughness: 0.3, metalness: 0.85 })
  const kabel = new THREE.MeshStandardMaterial({ color: '#C9CED1', roughness: 0.55 })
  // listwa: trzy gniazda i czerwony wyłącznik, leży gniazdami do góry (układ jak w serii ZT231)
  const listwa = new THREE.Group()
  const kor = new THREE.Group()
  listwa.add(kor)
  const otw = (x: number) => new THREE.Path(Array.from({ length: 40 }, (_, i) => new THREE.Vector2(x + 2.12 * Math.cos((-i / 40) * 2 * Math.PI), 2.12 * Math.sin((-i / 40) * 2 * Math.PI))))
  const s = new THREE.Shape(prostokat(-13, -2.8, 13, 2.8, 1.1).map(([x, y]) => new THREE.Vector2(x, y)))
  for (const x of GN_LISTWY) s.holes.push(otw(x))
  siatka(new THREE.ExtrudeGeometry(s, { depth: 2.9, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 2, curveSegments: 12 }), biel, kor)
  for (const x of GN_LISTWY) {
    siatka(new THREE.CylinderGeometry(2.14, 2.14, 1.5, 48, 1, true).rotateX(Math.PI / 2), wnetrze, kor, [x, 0, 2.45], false)
    siatka(new THREE.CircleGeometry(2.14, 40), biel, kor, [x, 0, 1.7], false)
    for (const q of [-0.95, 0.95]) siatka(new THREE.CircleGeometry(0.29, 24), czern, kor, [x + q, 0, 1.71], false)
    siatka(new THREE.CapsuleGeometry(0.23, 1.0, 6, 18).rotateX(Math.PI / 2), stal, kor, [x, 1.35, 2.2])
  }
  siatka(new RoundedBoxGeometry(1.5, 2.6, 0.5, 4, 0.12), new THREE.MeshPhysicalMaterial({ color: '#D3201A', roughness: 0.3, clearcoat: 0.6 }), kor, [9.2, 0, 3.2])
  kor.rotation.x = -Math.PI / 2
  const w: Rzeczy = {
    kab: [new Nic(d, false), new Nic(d, false)],
    wew: [new Nic(d, true), new Nic(d, true)],
    listwa,
    kabL: new Kabel(0.36, kabel, 90),
  }
  d.g.add(listwa, w.kabL.m)
  const zeruj = () => {
    for (const n of [...w.kab, ...w.wew]) n.ukryj()
    listwa.visible = w.kabL.m.visible = false
  }
  zeruj()
  d.poZeruj.push(zeruj)
  PAM.set(d, w)
  return w
}
/** gniazda listwy wzdłuż jej osi (cm od środka) */
export const GN_LISTWY = [-8.6, -2.7, 3.2]

/** linia prądu nr i na trasie P od u0 do u1; wylot = widać ją przez obudowę; glowa = kropla na końcu 0..1 */
export const nic = (d: DrukarkaFilm, i: 0 | 1, P: V3[], u0: number, u1: number, c: Kadr, o: { glowa?: number; px?: number; wylot?: boolean } = {}) => {
  const { glowa = 1, px = 5, wylot } = o
  moje(d)[wylot ? 'wew' : 'kab'][i].ustaw(P, clamp01(u0), clamp01(u1), c, glowa, px)
}
/** listwa na blacie; kab = punkty jej własnego kabla od lewego końca */
export const listwa = (d: DrukarkaFilm, poz: V3, obrY: number, kab: V3[]) => {
  const m = moje(d)
  m.listwa.visible = true
  m.listwa.position.set(...poz)
  m.listwa.rotation.y = obrY
  const v: V3 = [-Math.cos(obrY), 0, Math.sin(obrY)]
  m.kabL.ustaw([plus(plus(poz, v, 12.6), [0, 1.5, 0]), plus(plus(poz, v, 15), [0, 1.3, 0]), ...kab], 0.5)
}
/** wtyczka w listwie leżącej w poz: gniazdo nr i, wys = wysunięcie */
export const wListwie = (poz: V3, obrY: number, i: number, wys = 0): Wt => ({ poz: [poz[0] + Math.cos(obrY) * GN_LISTWY[i], 1.75 + wys, poz[2] - Math.sin(obrY) * GN_LISTWY[i]], obrY: Math.PI, obrX: -Math.PI / 2 })
