import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { SPR, bieg, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { Kabel } from '../zt231/dodatki'
import { prostokat } from '../zt231/model'
import { X0, ZLACZA, Z_TYLU, type Drukarka } from './model'
import { ZIEL, cien, ekranPoWlaczeniu, haslo, miesz, oknoSlowa, panel, poWlaczeniu, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Drukarka ZT610/ZT620 się nie włącza: czarny ekran (port filmu ZT411 „nie włącza się”).
// Motyw: prąd to jedna żółta linia w ciemnym świecie. Biegnie w kablu, staje tam, gdzie coś ją przerywa, a gdy dojdzie do drukarki, robi się jasno.
// Na ZT610 gniazdo zasilania jest pod przełącznikiem, więc linia wychodzi z gniazda w górę i czeka pod przełącznikiem.
// Nic nie mruga: linia gaśnie, bo jej ogon dobiega do głowy albo robi się coraz cieńsza; zmiana dnia w noc zawsze kołem.
// ZT620 różni się tylko szerokością (H.W): kadry ogólne odsuwają się o F, środek przesuwa się o W/2.

const PRAD = '#FFC81E'
const ZNAK = '#F9C916' // żółty znaków ostrzegawczych
const W = ZLACZA.wlacznik
const Z = ZLACZA.zasilanie
/** gniazdko w ścianie obok drukarki i kierunek, w który patrzy */
const SC: V3 = [-49, 15, -22]
const SC_Y = 2.6
const N: V3 = [Math.sin(SC_Y), 0, Math.cos(SC_Y)]
const odSc = (l: number): V3 => [SC[0] + N[0] * l, SC[1], SC[2] + N[2] * l]
const WSUN = -1.4 // czoło wtyczki względem lica gniazdka, gdy jest wciśnięta do końca
const LAMPA: V3 = [-73, 0, -33]
const ZAROWKA: V3 = [LAMPA[0], 13.8, LAMPA[2]]
const LISTWA: V3 = [-30, 0, -48]
/** tył wtyczki w drukarce (z), gdy wysunięta o druk cm: tak samo liczy model (wtyczka 2,6 cm, wsunięta 3 mm za płytę) */
const TYL_WT = (druk: number) => Z_TYLU - 0.3 - druk - 2.6
/** dół ramki przełącznika i miejsce tuż pod nią, w którym linia czeka */
const POD_PRZ = W[1] - 1.27
const CZEKA = POD_PRZ - 0.85

// ───────────────────────── linia prądu ─────────────────────────

const dl = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const miara = new WeakMap<V3[], number[]>()
const dlugosci = (P: V3[]) => {
  let L = miara.get(P)
  if (!L) {
    L = [0]
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dl(P[i - 1], P[i]))
    miara.set(P, L)
  }
  return L
}
/** punkt trasy w miejscu u (0 = gniazdko, 1 = koniec) */
const na = (P: V3[], u: number): V3 => {
  const L = dlugosci(P)
  const s = clamp01(u) * L[L.length - 1]
  let i = 1
  while (i < L.length - 1 && L[i] < s) i++
  return lerp3(P[i - 1], P[i], (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]))
}
const krzywaKabla = (p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => new THREE.Vector3(...x)), false, 'centripetal', 0.5).getSpacedPoints(150).map((v) => [v.x, v.y, v.z] as V3)

/** Cienka nić o stałej grubości na ekranie. Rysowana bliżej kamery niż kabel i wtyczka, więc widać ją jak żyłę w środku. */
class Nic {
  m: THREE.Mesh
  kula: THREE.Mesh
  private geo = new THREE.BufferGeometry()
  private ile = 240
  private s = 8
  private mat: THREE.MeshBasicMaterial
  constructor(d: Drukarka) {
    const { ile, s } = this
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ile + 1) * (s + 1) * 3), 3))
    const I: number[] = []
    for (let i = 0; i < ile; i++)
      for (let j = 0; j < s; j++) {
        const a = i * (s + 1) + j
        I.push(a, a + 1, a + s + 1, a + 1, a + s + 2, a + s + 1)
      }
    this.geo.setIndex(I)
    const mat = new THREE.MeshBasicMaterial({ color: PRAD, toneMapped: false, side: THREE.DoubleSide })
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.xyz *= 1. - 4. / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;')
    }
    this.mat = mat
    this.m = new THREE.Mesh(this.geo, mat)
    this.kula = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat)
    this.m.frustumCulled = this.kula.frustumCulled = false
    d.g.add(this.m, this.kula)
    this.ukryj()
  }
  ukryj() {
    this.m.visible = this.kula.visible = false
  }
  ustaw(P: V3[], u0: number, u1: number, c: Kadr, o: { glowa?: number; px?: number; gas?: number; przez?: boolean } = {}) {
    const { glowa = 1, px = 4.6, gas = 1, przez = false } = o
    if (u1 - u0 < 1e-4 || gas <= 0.01) return
    this.mat.depthTest = !przez
    this.m.renderOrder = this.kula.renderOrder = przez ? 9 : 0
    const { ile, s } = this
    const f = new THREE.Vector3(c.cel[0] - c.poz[0], c.cel[1] - c.poz[1], c.cel[2] - c.poz[2]).normalize()
    const naPx = (2 * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080
    const gr = (p: V3) => gas * Math.max(0.08, px * naPx * Math.max(2, (p[0] - c.poz[0]) * f.x + (p[1] - c.poz[1]) * f.y + (p[2] - c.poz[2]) * f.z))
    const Q = Array.from({ length: ile + 1 }, (_, i) => na(P, lerp(u0, u1, i / ile)))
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
    const g = Q[ile]
    this.kula.visible = glowa > 0
    this.kula.position.set(...g)
    this.kula.scale.setScalar(gr(g) * (1 + 1.2 * glowa))
  }
}

// ───────────────────────── rzeczy spoza drukarki: druga wtyczka, lampka, listwa ─────────────────────────

type Wlasne = { nic: Nic; wtyk2: THREE.Group; kabelL: Kabel; lampka: THREE.Group; swiec: (x: number) => void; listwa: THREE.Group; kabelListwy: Kabel }
const wlasne = new WeakMap<Drukarka, Wlasne>()
/** Rzeczy dołożone tylko na potrzeby tego filmu (nie ma ich w dodatkach serii): te same kształty co w seriach ZT231 i ZT411. */
const moje = (d: Drukarka): Wlasne => {
  let w = wlasne.get(d)
  if (w) return w
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const plyta = (pts: [number, number][], gr: number, mat: THREE.Material, rodzic: THREE.Object3D, o: { dziury?: [number, number][][]; faza?: number; z?: number } = {}) => {
    const { dziury = [], faza = 0.04, z = 0 } = o
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
    for (const q of dziury) s.holes.push(new THREE.Path(q.map(([x, y]) => new THREE.Vector2(x, y))))
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, gr - faza), bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 2, curveSegments: 12 })
    const m = siatka(g, mat, rodzic)
    m.position.z = z
    return m
  }
  const przes = (pts: [number, number][], x: number, y: number): [number, number][] => pts.map(([a, b]) => [a + x, b + y])
  const kolo = (r: number, n = 24): [number, number][] => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)])
  const ramka = (w: number, h: number, r: number): [number, number][] => prostokat(-w / 2, -h / 2, w / 2, h / 2, r)
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const kablowy = new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.55 })
  const biel = new THREE.MeshPhysicalMaterial({ color: '#F3F5F6', roughness: 0.35, clearcoat: 0.3 })
  const stal = new THREE.MeshStandardMaterial({ color: '#B8BEC2', roughness: 0.3, metalness: 0.85 })
  const szary = new THREE.MeshStandardMaterial({ color: '#9AA3A9', roughness: 0.6 })
  const grafit = new THREE.MeshPhysicalMaterial({ color: '#2A2D31', roughness: 0.45, clearcoat: 0.2 })

  // ── lampka
  const lampka = new THREE.Group()
  const zarowka = new THREE.MeshStandardMaterial({ color: '#FFF3DA', emissive: '#FFC564', emissiveIntensity: 0, roughness: 0.5 })
  const swLampki = new THREE.PointLight('#FFE2AE', 0, 60, 1.6)
  const lp = (pts: [number, number][], m: THREE.Material) => siatka(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 56), m, lampka)
  lp([[0, 0], [3.6, 0], [3.7, 0.14], [3.5, 0.5], [0.7, 0.9], [0.4, 1.4], [0.36, 12.4], [0, 12.4]], grafit)
  const kl = lp([[5.2, 10.6], [3.2, 18.2], [3.1, 18.2], [5.08, 10.6]], zarowka)
  ;(kl.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
  siatka(new THREE.SphereGeometry(1.5, 28, 20), zarowka, lampka, false).position.y = 13.8
  swLampki.position.y = 13.6
  lampka.add(swLampki)
  const swiec = (x: number) => {
    zarowka.emissiveIntensity = 1.5 * x
    swLampki.intensity = 900 * x
  }

  // ── listwa zasilająca: trzy gniazda i podświetlany wyłącznik
  const listwa = new THREE.Group()
  const kor = new THREE.Group()
  listwa.add(kor)
  plyta(ramka(26, 5.6, 1.1), 3.2, biel, kor, { faza: 0.3, dziury: [-8.6, -2.7, 3.2].map((x) => przes(kolo(2.12, 40), x, 0).reverse()) })
  const dnoM = new THREE.MeshPhysicalMaterial({ color: '#E7EAEC', roughness: 0.4, side: THREE.BackSide })
  for (const x of [-8.6, -2.7, 3.2]) {
    const c = siatka(new THREE.CylinderGeometry(2.14, 2.14, 1.5, 48, 1, true), dnoM, kor, false)
    c.rotation.x = Math.PI / 2
    c.position.set(x, 0, 2.45)
    siatka(new THREE.CircleGeometry(2.14, 40), biel, kor, false).position.set(x, 0, 1.7)
    for (const q of [-0.95, 0.95]) siatka(new THREE.CircleGeometry(0.29, 24), czern, kor, false).position.set(x + q, 0, 1.71)
    const b = siatka(new THREE.CapsuleGeometry(0.23, 1.0, 6, 18), stal, kor)
    b.rotation.x = Math.PI / 2
    b.position.set(x, 1.35, 2.2)
  }
  siatka(new RoundedBoxGeometry(1.5, 2.6, 0.5, 4, 0.12), new THREE.MeshPhysicalMaterial({ color: '#D3201A', roughness: 0.3, clearcoat: 0.6 }), kor).position.set(9.2, 0, 3.2)
  kor.rotation.x = -Math.PI / 2 // leży na podłodze gniazdami do góry
  const kabelListwy = new Kabel(0.36, szary, 90)

  const wtyk2 = d.dod.wtykSc.clone()
  const kabelL = new Kabel(0.26, kablowy, 90)
  const nic = new Nic(d)
  d.g.add(wtyk2, kabelL.m, lampka, listwa, kabelListwy.m)
  w = { nic, wtyk2, kabelL, lampka, swiec, listwa, kabelListwy }
  const n = w
  const zeruj = () => {
    n.nic.ukryj()
    for (const g of [n.wtyk2, n.kabelL.m, n.lampka, n.listwa, n.kabelListwy.m]) {
      g.visible = false
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
    }
    n.swiec(0)
  }
  zeruj()
  d.poZeruj.push(zeruj)
  wlasne.set(d, w)
  return w
}

// ───────────────────────── kable i wtyczki ─────────────────────────

type Konc = { poz: V3; obrY: number; obrX: number }
const wScianie = (wys: number): Konc => ({ poz: odSc(WSUN + wys), obrY: SC_Y, obrX: 0 })
const W_LISTWIE: Konc = { poz: [LISTWA[0] + 3.2, 1.75, LISTWA[2]], obrY: 0, obrX: -Math.PI / 2 }
const osK = (q: Konc) => {
  const v = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(q.obrX, q.obrY, 0, 'YXZ'))
  return (l: number): V3 => [q.poz[0] + v.x * l, q.poz[1] + v.y * l, q.poz[2] + v.z * l]
}
/** kabel za wtyczką: gniazdo jest nisko, więc kabel od razu schodzi na podłogę */
const ZJAZD = (druk: number): V3[] => [[-7.2, 2.9, -34 - druk], [-9.6, 0.7, -38.5 - druk]]
const podloga = (druk: number): V3[] => [...ZJAZD(druk), [-27, 0.4, -50 - 0.4 * druk], [-39, 0.8, -46]]
const podListwe = (druk: number): V3[] => [...ZJAZD(druk), [-19, 0.5, -55 - druk], [-26, 5, -55]]

/**
 * Trasa prądu od gniazdka do drukarki, te same punkty co w kablu modelu. Wtyczka wciśnięta do końca (druk = 0) przedłuża trasę
 * przez gniazdo drukarki w górę, aż pod przełącznik.
 */
const trasy = new Map<string, V3[]>()
const trasa = (druk: number, kon: Konc, sr: V3[], klucz: string) => {
  let P = trasy.get(klucz)
  if (!P) {
    const q = osK(kon)
    const z1 = TYL_WT(druk)
    const c = krzywaKabla([[Z[0], Z[1], z1 + 0.05], [Z[0], Z[1], z1 - 1.5], [Z[0], Z[1] - 0.4, z1 - 4], ...sr, q(8), q(3.3)]).reverse()
    P = [q(-0.2), ...c, [Z[0], Z[1], Z_TYLU - 0.3 - druk]]
    if (druk < 0.05) P.push([Z[0], Z[1] + 0.35, Z_TYLU + 0.3], [W[0], CZEKA, Z_TYLU + 0.3], [W[0], POD_PRZ, Z_TYLU + 0.3])
    if (trasy.size > 400) trasy.clear()
    trasy.set(klucz, P)
  }
  return P
}
/** kabel bez gniazdka w kadrze: po podłodze daleko do tyłu */
const DALEKO: Konc = { poz: [-64, 0.6, -140], obrY: 0, obrX: 0 }
const PO_PODLODZE: V3[] = [...ZJAZD(0), [Z[0] - 6, 0.4, Z[2] - 34], [Z[0] - 16, 0.4, Z[2] - 60]]
/** wtyczka w drukarce: druk = ile cm wysunięta (model: 0..1 na 7 cm) */
const wepnij = (d: Drukarka, druk: number, kon: Konc, sr: V3[]) => d.dod.zasilanie(1 - druk / 7, kon, sr)
/** od frontu kabel leży schowany za drukarką (w = 1), przy obrocie kamery odsłania się w lewo (w = 0) */
const kabelWTle = (d: Drukarka, w: number) => {
  wepnij(d, 0, { ...DALEKO, poz: [lerp(-64, -7, w), 0.6, lerp(-140, -98, w)] }, w > 0 ? [...ZJAZD(0), [lerp(Z[0] - 6, -7, w), 0.4, Z[2] - 34], [lerp(Z[0] - 16, -7, w), 0.4, Z[2] - 48 - 12 * (1 - w)]] : PO_PODLODZE)
  d.dod.wtykSc.visible = false
}
/** widok z boku: kabel wychodzi w lewo za brzeg kadru */
const W_BOK: Konc = { poz: [-190, 0.6, -150], obrY: 0.9, obrX: 0 }
const Z_DALEKA = trasa(0, DALEKO, PO_PODLODZE, 'z daleka')
const PROSTO = trasa(0, wScianie(0), podloga(0), 'prosto')
/** gdzie na trasie jest punkt o numerze i, licząc od końca */
const odKonca = (P: V3[], i: number) => {
  const L = dlugosci(P)
  return L[L.length - 1 - i] / L[L.length - 1]
}
const U_WTYK = odKonca(PROSTO, 4) // przed samą wtyczką w drukarce
const U_CZOLO = odKonca(PROSTO, 3) // czoło wtyczki
const U_POD = odKonca(PROSTO, 1) // przerwa pod przełącznikiem
const U_POD_D = odKonca(Z_DALEKA, 1)

const drugaWtyczka = (d: Drukarka, wys: number, odjazd: V3 = [0, 0, 0]) => {
  const { wtyk2 } = moje(d)
  const q = wScianie(wys)
  q.poz = [q.poz[0] + odjazd[0], q.poz[1] + odjazd[1], q.poz[2] + odjazd[2]]
  wtyk2.visible = true
  wtyk2.position.set(...q.poz)
  wtyk2.rotation.set(0, q.obrY, 0, 'YXZ')
  return osK(q)
}

// ───────────────────────── światło ─────────────────────────

const TYL: V3 = [-30, 46, -44]
const PRZOD: V3 = [20, 40, 26]
/** j = 0 ciemno, 1 = dzień */
const swiat = (c: Kadr, j: number, p: Partial<Ustawienia> = {}): Ustawienia =>
  jasno({ ...cien(c), tlo: miesz('#151C24', TLO, j), kluczSila: lerp(0.5, 1.7, j), niebo: lerp(0.34, 1.5, j), otoczenie: lerp(0.3, 0.5, j), podloga: j > 0.5, ...p })
/** punkt 3D, który w kadrze c leży w miejscu (x, y) px */
const zEkranu = (c: Kadr, x: number, y: number, gl: number): V3 => {
  const kam = new THREE.PerspectiveCamera(c.fov ?? 28, 16 / 9, 1, 400)
  kam.position.set(...c.poz)
  kam.up.set(...(c.gora ?? [0, 1, 0]))
  kam.lookAt(new THREE.Vector3(...c.cel))
  kam.updateMatrixWorld()
  const v = new THREE.Vector3((x / 1920) * 2 - 1, 1 - 2 * (y / 1080 - (c.dy ?? 0)), 0.5).unproject(kam).sub(kam.position).normalize()
  return [c.poz[0] + v.x * gl, c.poz[1] + v.y * gl, c.poz[2] + v.z * gl]
}

/** znak ostrzegawczy: napięcie elektryczne (ISO 7010 W012); linia prądu rysuje obrys, potem znak się wypełnia */
const Znak: React.FC<{ t: number; a: number; b: number; doo: number; skad: [number, number] }> = ({ t, a, b, doo, skad }) => {
  const rys = k(t, a, b, IO)
  const x0 = skad[0] - 590
  const y0 = skad[1] - 560
  const doj = Math.hypot(372 - x0, 298 - y0)
  const bok = 2 * Math.hypot(372, 643) + 744
  const ogon = doj * k(t, lerp(a, b, 0.45), b, IO)
  const peln = k(t, b, b + 0.2, SPR)
  const pulap = 1 - 0.035 * drga(t, b, 5, 7)
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(590 560) scale(${pulap * (1 - k(t, doo - 0.18, doo, IN))})`}>
        <g opacity={clamp01(peln * 1.6)} transform={`scale(${lerp(0.94, 1, peln)})`}>
          <path d="M0 -345L372 298H-372Z" fill={ZNAK} stroke={ZNAK} strokeWidth={64} strokeLinejoin="round" />
          <path d="M0 -296L329 273H-329Z" fill={ZNAK} stroke="#0B0B0B" strokeWidth={42} strokeLinejoin="round" />
          <path transform="translate(-2 62) scale(0.8)" d="M62 -142L-76 78L4 60L-38 172L-66 160L-40 236L34 178L2 176L78 8L-6 28L96 -142Z" fill="#0B0B0B" />
        </g>
        <path d={`M${x0} ${y0}L372 298L0 -345L-372 298H372`} fill="none" stroke={PRAD} strokeWidth={lerp(16, 64, k(t, b - 0.04, b + 0.1))} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${Math.max(0.1, rys * (doj + bok) - ogon)} 9999`} strokeDashoffset={-ogon} opacity={rys > 0 ? 1 - clamp01(peln * 1.6) : 0} />
      </g>
    </svg>
  )
}

/** umowne znaki miejsc, w których prąd może się urwać (schemat, a nie wygląd części) */
const PIKT = {
  wtyczka: <path d="M-11 -42V-22M11 -42V-22M-24 -22H24V-4A24 24 0 0 1 -24 -4ZM0 20V44" />,
  blyskawica: <path d="M10 -44L-24 8H-2L-10 44L24 -10H2Z" />,
  uklad: <path d="M-24 -24H24V24H-24ZM-12 -24V-40M0 -24V-40M12 -24V-40M-12 24V40M0 24V40M12 24V40M-24 -12H-40M-24 0H-40M-24 12H-40M24 -12H40M24 0H40M24 12H40" />,
}
/** pole schematu: wjeżdża przygaszone w chwili od, świeci od akt do zgas (wtedy stoi obok podpis), chowa się przed doo */
const Pole: React.FC<{ t: number; od: number; akt: number; zgas: number; doo: number; xy: [number, number]; co: keyof typeof PIKT; tx: string; gdzie: 'pod' | 'nad' | 'obok' }> = ({ t, od, akt, zgas, doo, xy, co, tx, gdzie }) => {
  const we = k(t, od, od + 0.3, SPR) * (1 - k(t, doo - 0.18, doo, IN))
  const on = k(t, akt - 0.04, akt + 0.12) * (1 - k(t, zgas, zgas + 0.2))
  const pul = 1 + 0.07 * k(t, akt - 0.04, akt + 0.14, SPR) * (1 - k(t, zgas, zgas + 0.2))
  return (
    <div style={{ position: 'absolute', left: xy[0], top: xy[1] }}>
      <svg width={148} height={148} viewBox="-74 -74 148 148" style={{ position: 'absolute', left: -74, top: -74, transform: `scale(${we * pul})` }}>
        <rect x={-62} y={-62} width={124} height={124} rx={20} fill="#10171F" stroke={miesz('#7F8C98', PRAD, on)} strokeWidth={6} />
        <g fill="none" stroke={miesz('#9AA6B1', '#FFFFFF', on)} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">{PIKT[co]}</g>
      </svg>
      <div style={{ position: 'absolute', left: gdzie === 'obok' ? 92 : 0, top: { pod: 126, nad: -126, obok: 0 }[gdzie], transform: `translate(${gdzie === 'obok' ? 0 : -50}%, -50%) scale(${lerp(0.9, 1, on)})`, whiteSpace: 'nowrap', background: '#FFFFFF', color: TUSZ, borderRadius: 14, padding: '10px 26px 12px', fontWeight: 700, fontSize: 52, lineHeight: 1.15, letterSpacing: '-0.02em', opacity: on * (1 - k(t, doo - 0.18, doo)) }}>{tx}</div>
    </div>
  )
}

/** okrągły podgląd tyłu drukarki: obręcz, po której przebiega prąd (p = 0..1) */
const OKO = { x: 1400, y: 580, r: 372 }
const kolko = (r: number) => (r < 2 ? 'M0 0Z' : `M${OKO.x - r} ${OKO.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`)
const Obrecz: React.FC<{ r: number; p: number }> = ({ r, p }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0 }}>
    <g fill="none" transform={`translate(${OKO.x} ${OKO.y}) rotate(90)`}>
      <circle r={r} stroke="#FFFFFF" strokeWidth={12} />
      {p > 0.001 && <circle r={r} stroke={PRAD} strokeWidth={12} strokeDasharray={`${2 * Math.PI * r * p} 9999`} />}
    </g>
  </svg>
)

// ───────────────────────── film ─────────────────────────

const prad = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, EKR } = H
  const F = H.z620 ? 1.13 : 1
  const XS = H.W / 2 // środek bryły w poprzek
  const NOC = '#171F28'
  const ZMIERZCH = '#333E49'
  const CIEMNE: St[] = [null, null, null, null, null]

  // ═════ 1–4. Jedno ujęcie: za linią prądu do ciemnej drukarki, na tył, wtyczki, gniazdko z lampką ═════
  const STOP = 1.22 // linia dobiega do wtyczki i staje
  const CIEM = T(1, 'nie') - 0.1
  const KCIEM = T(1, 'ekran') - 0.08
  const s2 = S(2)
  const pra = T(2, 'prądu')
  const prz = T(2, 'przełącznik')
  const KRE = T(2, 'kreska') + 0.1
  const KOLK = T(2, 'kółko') + 0.06
  const s3 = S(3)
  const wyl = T(3, 'wyłącz')
  const wyj = T(3, 'wyjmij')
  const W1 = wyj + 0.12 // wtyczka wychodzi z drukarki
  const W2 = T(3, 'obu') + 0.02 // i z gniazdka
  const pot = T(3, 'potem')
  const kon = T(3, 'końca')
  const D1 = T(3, 'drukarkę', 2) + 0.16 // wbita w drukarkę
  const poz = T(3, 'później')
  const D2 = T(3, 'gniazdko') + 0.14 // i w gniazdko
  const s4 = S(4)
  const sam = T(4, 'samo')
  const pod = T(4, 'podłącz')
  const L1 = T(4, 'coś') - 0.02 // wtyczka lampki w gniazdku
  const SWIEC = T(4, 'działa') + 0.02 // lampka zapala się
  const s5 = S(5)
  /** gniazdko znika z planu, gdy kamera widzi tylko ekran, a wraca, gdy widzi tylko przełącznik */
  const BEZ = T(1, 'czarny') + 0.24
  const ZNOW = KOLK + 0.5

  // głowa linii: na tej trasie jedzie kamera otwarcia
  const u1 = (t: number) => lerp(0.2, U_WTYK, k(t, -0.5, STOP, (v) => v ** 1.15))
  const g = (t: number) => na(PROSTO, u1(t))
  const wyz = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]]
  const SZER: Kl = { t: 0, az: -164, el: 13, d: 116, cel: [-26 + XS, 15, -30], fov: 28 }
  const kA: Kl[] = [
    { t: 0, az: 190, el: 15, d: 24, cel: wyz(g(0), 2), fov: 34 },
    { t: 0.6, az: 176, el: 13, d: 28, cel: wyz(g(0.6), 3), fov: 34 },
    { t: STOP, az: 150, el: 11, d: 30, cel: [-9, 7.6, -28], fov: 32 },
    { t: STOP + 0.2, az: 139, el: 11, d: 38, cel: [-8, 11, -25], fov: 31 },
    { t: CIEM + 0.02, az: 13, el: 5, d: 123 * F, cel: [XS, 25.2, 0], fov: 28 },
    { t: KCIEM, az: 5, el: 5, d: 118 * F, cel: [XS, 25.2, 0], fov: 28 },
    { t: T(1, 'jest') + 0.1, az: -10, el: 6, d: 38, cel: [EKR[0] + 0.4, EKR[1] - 0.4, EKR[2] - 3], fov: 27 },
    { t: T(1, 'czarny') + 0.2, az: 2, el: 4, d: 31, cel: [EKR[0], EKR[1] + 2.4, EKR[2]], fov: 27 },
    { t: s2 + 0.05, az: -5, el: 4, d: 29, cel: [EKR[0], EKR[1] + 2.2, EKR[2]], fov: 27 },
    { t: pra - 0.1, az: -34, el: 9, d: 104 * F, cel: [-5 + XS, 19, 0], fov: 28 },
    { t: lerp(pra, T(2, 'tyłu'), 0.55), az: -90, el: 14, d: 112, cel: [-8, 17, -8], fov: 28 },
    { t: T(2, 'tyłu') + 0.12, az: -142, el: 15, d: 98, cel: [-10, 16, -20], fov: 28 },
    { t: prz + 0.06, az: -182, el: 9, d: 30, cel: [-9.4, 8.6, -25.4], fov: 28 },
    { t: KRE - 0.06, az: -190, el: 4, d: 23, cel: [-12.4, 7.6, -25.2], fov: 28 },
    { t: KOLK, az: -193, el: 4, d: 22.5, cel: [-12.4, 7.6, -25.2], fov: 28 },
    { t: s3 - 0.12, az: -196, el: 4, d: 22.5, cel: [-12.2, 7.6, -25.2], fov: 28 },
    { ...SZER, t: wyj - 0.06 },
    { ...SZER, t: pot - 0.1, az: -160, d: 110 },
    { t: kon - 0.2, az: -146, el: 9, d: 28, cel: [-9.6, 7.2, -29.5], fov: 28 },
    { t: D1, az: -141, el: 8, d: 25, cel: [-9.4, 7.4, -28.6], fov: 28 },
    { t: poz, az: -146, el: 9, d: 34, cel: [-13, 8, -33], fov: 28 },
    { t: D2 - 0.06, az: -158, el: 9, d: 38, cel: [SC[0] + 2.4, SC[1] - 0.8, SC[2] - 4], fov: 28 },
    { t: s4, az: -164, el: 9, d: 38, cel: [SC[0] + 2.2, SC[1] - 0.8, SC[2] - 3.6], fov: 28 },
    { t: sam + 0.2, az: -198, el: 5, d: 26, cel: [SC[0] + 0.4, SC[1] + 0.7, SC[2] - 0.6], fov: 28 },
    { t: pod, az: -203, el: 5, d: 26, cel: [SC[0] + 0.4, SC[1] + 0.6, SC[2] - 0.8], fov: 28 },
    { t: L1, az: -186, el: 8, d: 40, cel: [SC[0] - 2.4, SC[1] - 1.4, SC[2] - 3], fov: 28 },
    { t: SWIEC, az: -178, el: 9, d: 76, cel: [SC[0] - 13, SC[1] - 2.4, SC[2] - 6], fov: 28 },
    { t: T(4, 'lampkę'), az: -172, el: 8, d: 66, cel: [SC[0] - 16, SC[1] - 2, SC[2] - 7], fov: 28 },
    { t: s5 + 0.3, az: -167, el: 8, d: 62, cel: [SC[0] - 17, SC[1] - 2, SC[2] - 7], fov: 28 },
  ]
  const ciemne = haslo({ tx: 'CIEMNO', ref: lot(CIEM + 0.5, kA, { dryf: 0 }), szer: 0.76 })
  const druk = (t: number) => {
    if (t < W1 - 0.05) return 0
    if (t < pot + 0.1) return 10 * k(t, W1 - 0.05, W1 + 0.5, OUT)
    if (t < D1 - 0.16) return lerp(10, 1.5, k(t, pot + 0.1, kon, IO)) + 0.12 * drga(t, kon, 6, 8)
    return 1.5 * (1 - k(t, D1 - 0.16, D1, IN))
  }
  const wys = (t: number) => {
    if (t < s4 + 0.1) return 11 * k(t, W2 - 0.05, W2 + 0.5, OUT) * (1 - k(t, poz + 0.08, D2, IN))
    return 46 * k(t, s4 + 0.1, s4 + 0.95, IN)
  }
  const KL1: V3 = [-55, 0.5, -44]
  const KL2: V3 = [-64, 0.4, -45]
  const KL3: V3 = [LAMPA[0] + 2.5, 0.5, LAMPA[2] - 3.5]
  const trasaLampki = ((): V3[] => {
    const q = osK(wScianie(0))
    const c = krzywaKabla([q(3.3), q(8), KL1, KL2, KL3])
    return [q(-0.2), ...c, [LAMPA[0], 1, LAMPA[2]], [LAMPA[0], 6, LAMPA[2]], ZAROWKA]
  })()
  const pA = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kA)
    const { nic, kabelL, lampka, swiec } = moje(d)
    panel(d, CIEMNE)
    d.pokaz(null, 0)
    d.etykiety({ wystaje: -0.2 })
    const wl = k(t, KRE - 0.03, KRE + 0.03, (v) => v) * (1 - k(t, KOLK - 0.03, KOLK + 0.03, (v) => v))
    d.wlacznik(t < BEZ ? 1 : wl)
    const daleko = t > BEZ && t < ZNOW
    if (!daleko) d.dod.sciana(SC, SC_Y)
    const a = druk(t)
    const b = wys(t)
    if (daleko) kabelWTle(d, 1 - k(t, pra - 0.25, pra + 0.25))
    else if (t < s4 + 1) wepnij(d, a, wScianie(b), b > 12 ? [...ZJAZD(a), [-28, 0.4, -58], [-39, 2, -62]] : podloga(a))
    // prąd: dobiega do wtyczki i gaśnie (ogon dogania głowę); potem czeka pod przełącznikiem; cofa się, gdy wychodzą wtyczki
    if (t < STOP + 0.5) {
      const u = u1(t) - 0.012 * Math.abs(drga(t, STOP, 7, 6))
      const og = k(t, STOP + 0.04, STOP + 0.42, IO)
      nic.ustaw(PROSTO, lerp(Math.max(0, u - 0.42), u - 0.002, og), u, c, { gas: 1 - k(t, STOP + 0.34, STOP + 0.48) })
    } else if (t > pra - 0.3 && t < W1 - 0.05) {
      const P = daleko ? Z_DALEKA : PROSTO
      const gd = daleko ? U_POD_D : U_POD
      const styk = t < KOLK ? k(t, KRE, KRE + 0.08) : 1 - k(t, KOLK, KOLK + 0.1)
      const doKad = lerp(lerp(lerp(0, gd, k(t, pra - 0.3, T(2, 'drukarki') + 0.25, IO)), 1, styk), U_CZOLO, k(t, W1 - 0.3, W1 - 0.06, IO))
      nic.ustaw(P, 0, doKad, c, { glowa: 1 - styk })
    } else if (t >= W1 - 0.05 && t < W2 + 0.16) {
      const P = trasa(a, wScianie(b), podloga(a), `w${a.toFixed(2)}/${b.toFixed(2)}`)
      nic.ustaw(P, 0, 1, c, { gas: 1 - k(t, W2 - 0.08, W2 + 0.12) })
    } else if (t > D2 && t < s4 + 0.2) nic.ustaw(PROSTO, 0, U_POD * k(t, D2 + 0.02, D2 + 0.75, IO), c, { gas: 1 - k(t, s4 - 0.08, s4 + 0.12) })
    // lampka
    if (t > sam) {
      lampka.visible = true
      lampka.position.set(...LAMPA)
      const w2 = 24 * (1 - k(t, pod - 0.05, L1, IN))
      const q = drugaWtyczka(d, w2)
      kabelL.ustaw([q(3.3), q(8), lerp3(KL1, q(16), 0.5 * clamp01(w2 / 24)), KL2, KL3])
      if (t > L1) nic.ustaw(trasaLampki, 0, k(t, L1 + 0.04, SWIEC, (v) => lerp(v, v * v, 0.5)), c, { glowa: 1 - k(t, SWIEC - 0.06, SWIEC + 0.02) })
      swiec(k(t, SWIEC - 0.02, SWIEC + 0.16))
    }
    ciemne(d, c, oknoSlowa(t, CIEM, KCIEM), PRAD, { dy: -0.8 * (1 - k(t, CIEM, CIEM + 0.26, OUT)) })
    return c
  }
  /** klucz świeci od strony, z której patrzy kamera: z przodu i z tyłu drukarki widać kształt */
  const mrok = (c: Kadr, t: number) => {
    const j = k(t, s3, wyj)
    const x = clamp01(0.5 - (c.poz[2] - c.cel[2]) / 60) // 0 = kamera z przodu, 1 = z tyłu
    return swiat(c, lerp(0.14, 0.3, j), { tlo: miesz(NOC, ZMIERZCH, j), klucz: lerp3(PRZOD, TYL, x) })
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: mrok(c, t) } } })
  // kreska: od przełącznika robi się jasno; kółko: gaśnie
  const LIT: V3 = [-19.6, 8.9, Z_TYLU + 1.6]
  const znak = (tx: 'I' | 'O') => (d: Drukarka, t: number, a: number, b: number, kol: string) => {
    const az = (-191.5 * Math.PI) / 180
    d.haslo(tx, [LIT[0], LIT[1] - 0.5 * (1 - k(t, a, a + 0.26, OUT)), LIT[2]], 5.4, az, kol, oknoSlowa(t, a, b))
  }
  const zI = znak('I')
  const zO = znak('O')
  B.ujecie({ od: KRE, krag: { p: W, dl: 0.36 }, poza: (d, t) => { const c = pA(d, t); zI(d, t, KRE + 0.26, KOLK + 0.1, TUSZ); return { kadr: c, ust: swiat(c, 1, { klucz: TYL, podloga: false }) } } })
  B.ujecie({ od: KOLK, krag: { p: W, dl: 0.36 }, poza: (d, t) => { const c = pA(d, t); zO(d, t, KOLK + 0.26, s3 - 0.1, '#FFFFFF'); return { kadr: c, ust: mrok(c, t) } } })
  B.napis('czarny ekran', T(1, 'czarny') - 0.04, s2 - 0.04)
  B.podpis('przełącznik', W, prz + 0.02, KRE - 0.34, 420, 130)
  B.napis('włączona', T(2, 'włączona') - 0.04, KOLK - 0.06, { x: 1482, y: 850 })
  B.napis('wyłączona', T(2, 'wyłączona') - 0.04, s3 - 0.1, { x: 1482, y: 850 })
  B.napis('najpierw wyłącz', wyl - 0.02, wyj - 0.04)
  B.napis('wyjmij z obu stron', wyj, pot - 0.12)
  B.napis('wciśnij do końca', T(3, 'wciśnij') - 0.02, T(3, 'najpierw') - 0.12)
  B.napis('najpierw drukarka', T(3, 'najpierw') - 0.02, poz - 0.1)
  B.napis('potem gniazdko', poz, s4 - 0.06)
  B.napis('samo gniazdko', sam - 0.04, pod - 0.1)
  B.napis('coś, co na pewno działa', L1 - 0.02, T(4, 'przykład') - 0.1)
  B.napis('na przykład lampka', T(4, 'przykład') - 0.02, s5 - 0.08)

  B.dz('prad', 0.5, 0.6)
  B.dz('szum', 0.3, 0.35)
  B.dz('uderzenie', STOP, 0.9)
  B.dz('lampka', STOP + 0.4, 0.7)
  B.dz('szum', CIEM - 0.35, 0.5)
  B.dz('uderzenie', CIEM + 0.05, 0.9)
  B.dz('szum', T(1, 'jest'), 0.35)
  B.dz('szum', s2 + 0.5, 0.45)
  B.dz('prad', pra + 0.2, 0.4)
  B.dz('szum', prz - 0.2, 0.4)
  B.dz('przelacznik', KRE, 1)
  B.dz('uderzenie', KRE + 0.2, 0.7)
  B.dz('przelacznik', KOLK, 1)
  B.dz('uderzenie', KOLK + 0.2, 0.55)
  B.dz('szum', s3 + 0.1, 0.4)
  B.dz('wysun', W1, 0.8)
  B.dz('lampka', W2, 0.6)
  B.dz('wysun', W2, 0.8)
  B.dz('szum', pot + 0.3, 0.35)
  B.dz('klik', kon - 0.04, 0.45)
  B.dz('wtyczka', D1, 1)
  B.dz('uderzenie', D1, 0.5)
  B.dz('szum', poz + 0.1, 0.4)
  B.dz('wtyczka', D2, 1)
  B.dz('uderzenie', D2, 0.5)
  B.dz('prad', D2 + 0.2, 0.35)
  B.dz('wysun', s4 + 0.22, 0.8)
  B.dz('wtyczka', L1, 1)
  B.dz('prad', L1 + 0.4, 0.4)
  B.dz('lampka', SWIEC, 1)
  B.dz('uderzenie', SWIEC + 0.1, 0.6)

  // od lampki robi się jasno
  B.ujecie({ od: SWIEC, krag: { p: ZAROWKA, dl: 0.5 }, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: swiat(c, 1, { tlo: '#FBE7B4', klucz: TYL, kluczSila: 1.1, niebo: 1.15, otoczenie: 0.45, podloga: false }) } } })

  // ═════ 5–6a. Listwa przerywa drogę; kabel idzie prosto do ściany i prąd dobiega do przełącznika ═════
  const lis = T(5, 'listwę')
  const omi = T(5, 'omiń')
  const pros = T(5, 'prosto')
  const DS = T(5, 'ściany') + 0.14 // wtyczka w ścianie
  const WL = T(6, 'drukarkę') + 0.16 // przełącznik na kreskę
  const DOB = WL - 0.26 // linia czeka pod przełącznikiem
  const k5: Kl[] = [
    { t: s5 - 0.1, az: -150, el: 15, d: 98, cel: [-33, 10, -40], fov: 28 },
    { t: lis + 0.3, az: -158, el: 17, d: 80, cel: [-33, 8, -42], fov: 28 },
    { t: omi - 0.05, az: -164, el: 18, d: 74, cel: [-32.5, 7.8, -43], fov: 28 },
    { t: pros, az: -164, el: 14, d: 98, cel: [-30, 12, -32], fov: 28 },
    { t: DS - 0.04, az: -160, el: 12, d: 92, cel: [-31, 12, -30], fov: 28 },
    { t: lerp(DS, DOB, 0.5), az: -168, el: 12, d: 68, cel: [-22, 10, -34], fov: 28 },
    { t: DOB, az: -186, el: 6, d: 29, cel: [-9.6, 8, -26.4], fov: 28 },
    { t: WL + 0.3, az: -191, el: 5, d: 23, cel: [-8.6, 8, -25.8], fov: 28 },
  ]
  const trasaListwy = ((): V3[] => {
    const q = osK(wScianie(0))
    const c = krzywaKabla([q(3.3), q(8), [-51, 0.6, -41], [-49, 0.6, -48], [LISTWA[0] - 13, 1.6, LISTWA[2]]])
    return [q(-0.2), ...c, [LISTWA[0] - 7, 1.6, LISTWA[2]], [LISTWA[0] - 3.4, 1.6, LISTWA[2]]]
  })()
  const SL = omi + 0.16 // listwa rusza
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    const { nic, listwa, kabelListwy } = moje(d)
    panel(d, CIEMNE)
    d.pokaz(null, 0)
    d.wlacznik(k(t, WL - 0.03, WL + 0.03, (v) => v))
    d.dod.sciana(SC, SC_Y)
    const gora = k(t, omi - 0.02, omi + 0.3, OUT)
    const lec = k(t, pros - 0.75, DS - 0.16, IO)
    const wbij = k(t, DS - 0.16, DS, IN)
    const A = W_LISTWIE
    const cel = wScianie(5)
    const q: Konc =
      lec <= 0
        ? { ...A, poz: [A.poz[0], A.poz[1] + 9 * gora, A.poz[2]] }
        : { poz: wbij > 0 ? wScianie(5 * (1 - wbij)).poz : lerp3(wyz(A.poz, 9 + 5 * Math.sin(Math.PI * lec)), cel.poz, lec), obrY: SC_Y * lec, obrX: A.obrX * (1 - lec) }
    const sr = podListwe(0).map((p, i) => lerp3(p, podloga(0)[i], lec))
    wepnij(d, 0, q, sr)
    // listwa z własną wtyczką odjeżdża w bok
    const x = k(t, SL, SL + 0.8, IN)
    if (x < 1) {
      listwa.visible = true
      const dy = 0.16 * drga(t, lis + 0.36, 8, 8)
      listwa.position.set(LISTWA[0] - 92 * x, LISTWA[1] + Math.abs(dy), LISTWA[2] - 8 * x)
      const r = drugaWtyczka(d, 8 * k(t, SL - 0.1, SL + 0.2, OUT), [-92 * x, -8 * x, -8 * x])
      kabelListwy.ustaw([r(3.3), r(8), [-51 - 92 * x, 0.6, -41 - 8 * x], [-49 - 92 * x, 0.6, -48 - 8 * x], [LISTWA[0] - 13 - 92 * x, 1.6, LISTWA[2] - 8 * x]])
      if (t < SL) {
        const u = k(t, s5 + 0.1, lis + 0.36, IO) - 0.02 * Math.abs(drga(t, lis + 0.36, 7, 6))
        // w listwie linia próbuje przejść dalej i za każdym razem się cofa
        const cof = t < lis + 0.5 ? 0 : 0.05 * (1 - Math.cos((t - lis - 0.5) * 9))
        nic.ustaw(trasaListwy, 0, u * (1 - cof), c, { gas: 1 - k(t, omi - 0.08, omi + 0.1) })
      }
    }
    if (t > DS) nic.ustaw(PROSTO, 0, lerp(U_POD * k(t, DS + 0.02, DOB, IO), 1, k(t, WL, WL + 0.16)), c)
    return c
  }
  B.ujecie({ od: s5 - 0.04, krag: { p: ZAROWKA, dl: 0.42 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiat(c, 0.3, { tlo: ZMIERZCH, klucz: TYL }) } } })
  B.podpis('listwa', [LISTWA[0] + 2.8, 1.3, LISTWA[2] - 2.7], lis + 0.1, omi - 0.34, -40, 190)
  B.napis('bez listwy', omi - 0.02, pros - 0.36)
  B.napis('prosto do ściany', pros - 0.04, S(6) + 0.1)
  B.dz('lampka', s5, 0.8)
  B.dz('prad', lis - 0.1, 0.4)
  B.dz('prasa', lis + 0.36, 0.8)
  B.dz('wysun', omi + 0.02, 0.7)
  B.dz('szum', SL + 0.5, 0.6)
  B.dz('wtyczka', DS, 1)
  B.dz('uderzenie', DS, 0.6)
  B.dz('prad', lerp(DS, DOB, 0.6), 0.6)
  B.dz('przelacznik', WL, 1)
  B.dz('uderzenie', WL + 0.2, 1)

  // ═════ 6b. Światło zalewa kadr: diody 2 s na żółto, STATUS na zielono i ekran startowy, ekran główny, GOTOWE ═════
  const DIO = WL + 0.3
  const DWIE = DIO + 2 // zostaje sam zielony STATUS, rusza ekran startowy
  const ZIE = Math.max(T(6, 'gotowe') + 0.08, DWIE + 0.62)
  const GOT = ZIE + 0.24
  const s7 = S(7)
  const GAS = s7 + 0.12 // znowu ciemno
  const PAN = LED(2) // środek rzędu diod
  const k6: Kl[] = [
    { t: WL - 0.05, az: -26, el: 7, d: 19, cel: [PAN[0] - 0.4, PAN[1] - 0.6, PAN[2]], fov: 27 },
    { t: T(6, 'diody'), az: -6, el: 5, d: 17, cel: [PAN[0], PAN[1] - 0.8, PAN[2]], fov: 27 },
    { t: DWIE - 0.1, az: 3, el: 4, d: 32, cel: [EKR[0], EKR[1] + 1, EKR[2]], fov: 27 },
    { t: ZIE - 0.04, az: 6, el: 5, d: 38, cel: [EKR[0] + 0.6, EKR[1] + 0.6, EKR[2] - 2], fov: 27 },
    { t: GOT + 0.08, az: 9, el: 5, d: 122 * F, cel: [XS, 25.2, 0], fov: 28 },
    { t: GAS + 0.1, az: 4, el: 5, d: 118 * F, cel: [XS, 25.2, 0], fov: 28 },
  ]
  const gotowe = haslo({ tx: 'GOTOWE', ref: lot(GOT + 0.4, k6, { dryf: 0 }), szer: 0.74 })
  /** ekran od chwili, w której zostaje sam STATUS (a), do ekranu głównego (b) */
  const start = (d: Drukarka, t: number, a: number, b: number) => ekranPoWlaczeniu(d, t < a ? 0 : t >= b ? 9 : 0.4 + (2 * (t - a)) / (b - a) - 1e-3)
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6)
    panel(d, t < DIO ? CIEMNE : poWlaczeniu(t - DIO + (t < DWIE ? 0.12 * (1 - (t - DIO) / 2) : 0)))
    start(d, t, DWIE, ZIE)
    const p = bieg(t, GOT, GAS - 0.1, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(12, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    gotowe(d, c, oknoSlowa(t, GOT, GAS - 0.02), '#FFFFFF', { dy: -0.8 * (1 - k(t, GOT, GOT + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: WL, krag: { p: W, dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZIE, krag: { p: LED(0), dl: 0.38 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.dz('lampka', DIO, 1)
  B.dz('dotyk', DWIE, 0.8)
  B.dz('uderzenie', GOT + 0.02, 0.9)
  B.dz('druk', GOT, 0.4, { dl: GAS - GOT - 0.1 })

  // ═════ 7. Świecą wszystkie diody, ekran pusty: w podglądzie z tyłu przełącznik na kółko i na kreskę, drukarka wraca do pracy ═════
  const pus = T(7, 'ekran')
  const OKN = T(7, 'wyłącz') - 0.36 // otwiera się podgląd tyłu
  const O7 = T(7, 'wyłącz') + 0.2
  const I7 = T(7, 'włącz') + 0.06
  const ZOK = I7 + 1.0 // podgląd się zamyka
  const DZ = I7 + 1.84 // znowu działa
  const NIC = T(8, 'nic') - 0.02
  const k7: Kl[] = [
    { ...k6[k6.length - 1], t: GAS },
    { t: T(7, 'diody') - 0.1, az: -7, el: 5, d: 25, cel: [PAN[0] + 5, PAN[1] - 1.6, EKR[2]], fov: 27 },
    { t: OKN - 0.1, az: 3, el: 4, d: 31, cel: [EKR[0] + 6, EKR[1] + 2, EKR[2]], fov: 27 },
    { t: OKN + 0.36, az: -10, el: 5, d: 60, cel: [EKR[0] + 13.4, EKR[1] - 0.4, EKR[2] - 4], fov: 27 },
    { t: ZOK - 0.1, az: -6, el: 5, d: 56, cel: [EKR[0] + 12.4, EKR[1] - 0.2, EKR[2] - 4], fov: 27 },
    { t: DZ, az: 5, el: 5, d: 121 * F, cel: [XS, 24, 0], fov: 28 },
    { t: NIC + 0.1, az: 1, el: 5, d: 118 * F, cel: [XS, 24, 0], fov: 28 },
  ]
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    panel(d, t < O7 ? ['g', 'y', 'y', 'y', 'y'] : t < I7 + 0.12 ? CIEMNE : t < DZ - 0.44 ? ['g', 'y', 'y', 'y', 'y'] : ['g', null, null, null, null])
    start(d, t, DZ - 0.44, DZ)
    const p = bieg(t, DZ, NIC - 0.04, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(12, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    return c
  }
  B.ujecie({ od: GAS, krag: { p: EKR, dl: 0.4 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiat(c, 0.2, { tlo: miesz(NOC, ZMIERZCH, k(t, GAS + 0.4, OKN)), klucz: PRZOD }) } } })
  B.ujecie({ od: DZ, krag: { p: LED(0), dl: 0.42 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  // podgląd tyłu
  const rOk = (t: number) => OKO.r * k(t, OKN, OKN + 0.34, OUT) * (1 - k(t, ZOK - 0.26, ZOK, IN))
  const prad7 = (t: number) => (t < I7 ? 1 - k(t, O7, O7 + 0.24, IO) : k(t, I7, I7 + 0.3, IO))
  const pTyl = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, [
      { t: OKN, az: -186, el: 7, d: 25, cel: [-2.0, 7.9, -25.4], fov: 28 },
      { t: ZOK, az: -190, el: 6, d: 22.5, cel: [-2.4, 7.9, -25.4], fov: 28 },
    ])
    d.wlacznik(t < I7 - 0.03 ? 1 - k(t, O7 - 0.03, O7 + 0.03, (v) => v) : k(t, I7 - 0.03, I7 + 0.03, (v) => v))
    kabelWTle(d, 0)
    const x = t < I7 ? 1 - k(t, O7, O7 + 0.1) : k(t, I7, I7 + 0.08)
    moje(d).nic.ustaw(Z_DALEKA, 0, lerp(U_POD_D, 1, x), c, { glowa: 1 - x })
    return c
  }
  B.ujecie({ od: OKN, doo: ZOK, sc: (t) => kolko(rOk(t)), poza: (d, t) => { const c = pTyl(d, t); return { kadr: c, ust: swiat(c, 0.62, { tlo: '#55626E', klucz: TYL, podloga: false }) } } })
  B.N.push({ od: OKN + 0.02, doo: ZOK - 0.01, el: (t) => <Obrecz r={rOk(t)} p={prad7(t)} /> })
  // podpisy obok panelu, po prawej: rząd diod z nazwami zostaje cały czas odsłonięty
  B.napis('świecą wszystkie diody', T(7, 'świecą') + 0.24, pus - 0.12, { x: 1420, y: 480 })
  B.napis('pusty ekran', pus, OKN - 0.02, { x: 1420, y: 480 })
  B.napis('wyłącz', T(7, 'wyłącz') - 0.04, T(7, 'włącz') - 0.12, { x: OKO.x })
  B.napis('włącz jeszcze raz', T(7, 'włącz') - 0.02, ZOK - 0.2, { x: OKO.x })
  B.napis('znowu działa', DZ + 0.2, NIC - 0.02)
  B.dz('prasa', GAS + 0.06, 0.8)
  B.dz('szum', GAS + 0.6, 0.4)
  B.dz('napiecie', T(7, 'diody'), 0.5)
  B.dz('szum', OKN + 0.1, 0.4)
  B.dz('przelacznik', O7, 1)
  B.dz('lampka', O7 + 0.06, 0.5)
  B.dz('przelacznik', I7, 1)
  B.dz('lampka', I7 + 0.14, 0.9)
  B.dz('prad', I7 + 0.2, 0.4)
  B.dz('dotyk', DZ - 0.42, 0.7)
  B.dz('uderzenie', DZ + 0.1, 0.8)
  B.dz('druk', DZ, 0.35, { dl: NIC - DZ - 0.06 })

  // ═════ 8. Znowu ciemno: schemat trzech miejsc w środku, w których droga prądu może się urwać (obudowa zostaje zamknięta) ═════
  const kab = T(8, 'kabel')
  const zas = T(8, 'zasilacz')
  const ply = T(8, 'płyta')
  const OTW = T(9, 'nie') - 0.02 // osłona się odchyla
  const ZAT = T(9, 'otwieraj') + 0.2 // i zatrzaskuje
  const zgl = T(9, 'zgłoś')
  const SX = X0 - 0.4
  const k8: Kl[] = [
    { ...k7[k7.length - 1], t: NIC },
    { t: lerp(NIC, T(8, 'poluzować'), 0.5), az: -46, el: 8, d: 124 * F, cel: [-4 + XS * 0.6, 21, -1], fov: 28 },
    { t: T(8, 'poluzować') + 0.1, az: -84, el: 6, d: 108, cel: [-10, 20.6, -3], fov: 28 },
    { t: zas, az: -88, el: 5, d: 104, cel: [-10, 20.4, -4], fov: 28 },
    { t: S(9) - 0.1, az: -93, el: 5, d: 102, cel: [-10, 20.4, -4], fov: 28 },
    { t: ZAT, az: -46, el: 8, d: 150 * F, cel: [-23 + XS, 19, -20], fov: 28 },
    { t: zgl, az: -41, el: 7, d: 146 * F, cel: [-23.5 + XS, 19, -20], fov: 28 },
  ]
  // umowna droga prądu narysowana na lewym boku: gniazdo → zasilacz → płyta główna → kabel panelu; przed każdym polem linia się urywa
  const PRZED = trasa(1, W_BOK, PO_PODLODZE, 'w bok').slice(0, -1)
  const POLA: { zas: V3; ply: V3; pan: V3 } = { zas: [SX, 11, -14], ply: [SX, 24.5, -7], pan: [SX, 24.5, 9] }
  const SRODEK: V3[] = [
    [Z[0], Z[1], Z_TYLU + 0.4],
    [Z[0] - 2, Z[1], Z_TYLU + 1.6],
    [SX, Z[1], Z_TYLU + 3.4],
    [SX, Z[1], -14.8],
    [SX, Z[1] + 0.8, -14],
    [SX, POLA.zas[1] - 3.3, -14],
    [SX, POLA.zas[1], -14],
    [SX, 23.7, -14],
    [SX, 24.5, -13.2],
    [SX, 24.5, -10.6],
    [SX, 24.5, 5.4],
  ]
  const P8 = [...PRZED, ...SRODEK]
  const L8 = dlugosci(P8)
  const u8 = (i: number) => L8[PRZED.length + i] / L8[L8.length - 1]
  const U8 = { we: u8(0) - 0.12, zas: u8(5), ply: u8(9), pan: 1 }
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    panel(d, CIEMNE)
    d.pokaz(null, 0)
    d.etykiety({ wystaje: -0.2 })
    // „nie otwieraj”: lewa osłona odchyla się i od razu wraca na miejsce
    const lz = d.czesci.lewa.userData.zaw as THREE.Vector3 | undefined
    d.czesci.lewa.position.x = (lz?.x ?? 0) - 8 * k(t, OTW, OTW + 0.24, OUT) * (1 - k(t, ZAT - 0.13, ZAT, IN))
    const { nic } = moje(d)
    kabelWTle(d, 1 - k(t, NIC + 0.1, NIC + 0.6))
    if (t > NIC + 0.6) wepnij(d, 0, { ...W_BOK, poz: lerp3(DALEKO.poz, W_BOK.poz, k(t, NIC + 0.6, NIC + 1.0, IO)), obrY: 0.9 * k(t, NIC + 0.6, NIC + 1.0, IO) }, PO_PODLODZE)
    // linia dochodzi do miejsca, o którym mowa, i tam się urywa; potem cofa się do następnego
    const we = T(8, 'mógł')
    if (t > we - 0.1 && t < OTW + 0.2) {
      let u = lerp(U8.we, U8.pan, k(t, we - 0.1, kab + 0.1, IO))
      u = lerp(u, U8.zas, k(t, zas - 0.42, zas + 0.06, IO))
      u = lerp(u, U8.ply, k(t, ply - 0.3, ply + 0.08, IO))
      nic.ustaw(P8, U8.we * k(t, OTW - 0.1, OTW + 0.16), u, c, { przez: true, glowa: 0.75 + 0.25 * Math.sin((t - kab) * 7), gas: k(t, we - 0.1, we + 0.06) * (1 - k(t, OTW, OTW + 0.18)) })
    }
    return c
  }
  B.ujecie({ od: NIC, krag: { p: EKR, dl: 0.42 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiat(c, 0.34, { tlo: ZMIERZCH, klucz: [-34, 40, 22], podloga: false, cienR: 34, cienCel: [-6, 14, 0] }) } } })
  const PKT: [string, V3, keyof typeof PIKT, number, number, 'pod' | 'nad' | 'obok'][] = [
    ['kabel panelu', POLA.pan, 'wtyczka', kab - 0.02, zas - 0.3, 'pod'],
    ['zasilacz', POLA.zas, 'blyskawica', zas - 0.02, ply - 0.2, 'obok'],
    ['płyta główna', POLA.ply, 'uklad', ply - 0.02, OTW + 0.4, 'nad'],
  ]
  const KSZT = T(8, 'poluzować') - 0.02
  PKT.forEach(([tx, p, co, a, zgas, gdzie], i) => {
    const od = KSZT + [0.24, 0, 0.12][i]
    B.N.push({ od, doo: OTW + 0.12, el: (t, c) => { const [x, y] = naEkran(c, p); return <Pole t={t} od={od} akt={a} zgas={zgas} doo={OTW + 0.12} xy={[x, y]} co={co} tx={tx} gdzie={gdzie} /> } })
    B.dz('prasa', a + 0.1, 0.6)
  })
  B.napis('schemat', KSZT, OTW - 0.04)
  B.dz('szum', NIC + 0.3, 0.5)
  B.dz('prad', T(8, 'mógł'), 0.4)
  B.dz('klik', KSZT + 0.1, 0.4)

  // ═════ 9. Osłona się zatrzaskuje, linia rysuje znak ostrzegawczy ═════
  const wys9 = T(9, 'wysokie')
  B.N.push({ od: ZAT, doo: zgl, el: (t, c) => <Znak t={t} a={ZAT + 0.1} b={T(9, 'bo') + 0.1} doo={zgl - 0.02} skad={naEkran(c, Z)} /> })
  B.napis('nie otwieraj', T(9, 'nie') + 0.02, T(9, 'bo') + 0.1)
  B.napis('wysokie napięcie', wys9 - 0.02, zgl - 0.14)
  B.dz('wysun', OTW + 0.06, 0.5)
  B.dz('kaseta', ZAT, 0.7)
  B.dz('uderzenie', ZAT, 1)
  B.dz('prad', ZAT + 0.4, 0.5)
  B.dz('uderzenie', T(9, 'bo') + 0.12, 0.9)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: zEkranu(lot(zgl - 0.1, k8), 590, 560, 60) })
  return q
}

export const Zt610NieWlaczaSie = utworzFilm('ZT610', prad)
export const Zt620NieWlaczaSie = utworzFilm('ZT620', prad)
