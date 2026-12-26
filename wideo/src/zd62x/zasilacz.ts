import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { Kabel } from '../zt231/dodatki'
import type { DrukarkaFilm } from './film'

// Zasilacz ZD620/ZD621 z rysunku Zebry („Attaching the Printer to Power”): ciemne pudełko, z jednej strony na stałe kabel do drukarki,
// z drugiej gniazdo na kabel sieciowy, na wierzchu przy kablu drukarki zielona dioda. Układ własny: x od strony drukarki (−) do strony
// sieci (+), podstawa na y = 0. Używają go „blady wydruk” i „nie włącza się”.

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
const PAM = new WeakMap<DrukarkaFilm, Bryly[]>()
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
  let q = PAM.get(d)
  if (!q) {
    const n = [nowy(d), nowy(d)]
    const schowaj = () => n.forEach((b) => { b.g.visible = b.wt.visible = b.kab.m.visible = b.kdc.m.visible = false })
    schowaj()
    d.poZeruj.push(schowaj)
    PAM.set(d, (q = n))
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
