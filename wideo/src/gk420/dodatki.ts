import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { PC, oknoPC, type StanPC } from '../zt231/opcje'
import { prostokat } from '../zt231/model'
import type { DrukarkaFilm as Drukarka } from './film'
import { Okna, type Ekran } from '../zd220/okna'

// Rzeczy spoza drukarki, potrzebne w kilku filmach serii ZT411/ZT421 (te same co w serii ZT231, zt231/dodatki.ts i opcje.ts):
// gniazdko w ścianie z wtyczką, router z drugą wtyczką RJ45, monitor z oknem ustawień sterownika i wstęgi o dowolnym kształcie.
// Kable z tyłu drukarki rysuje model (d.zasilanie, d.lan, d.usb); tu są tylko ich drugie końce. Tworzone tylko w modelu serii.

export type { StanPC }
/** koniec kabla zasilania: poz = czoło wtyczki sieciowej, obrY = obrót wokół pionu (0 = bolce ku −z), obrX = pochylenie */
export type KoniecZas = { poz: V3; obrY?: number; obrX?: number }
/** koniec kabla sieciowego: poz = środek gniazda w routerze, obrY = obrót wokół pionu, wys = wysunięcie wtyczki (cm) */
export type KoniecLan = { poz: V3; obrY?: number; wys?: number }

export class Dodatki {
  /** wtyczka do ściany (bolce patrzą w −z) i gniazdko z bolcem, jak w Polsce */
  wtykSc = new THREE.Group()
  gniazdko = new THREE.Group()
  /** druga wtyczka RJ45 (w routerze) */
  wtykRJ2 = new THREE.Group()
  router = new THREE.Group()
  diodyRoutera: THREE.MeshBasicMaterial[] = []
  monitor = new THREE.Group()
  private ekranPC: THREE.MeshBasicMaterial
  private okna = new Map<string, THREE.Texture>()
  /** prawdziwe okna programów (okna.ts) */
  private oknaPC = new Okna()
  private pulpit?: THREE.Texture
  /** wstęgi o dowolnym kształcie (podkład, pasek koloru na etykiecie): patrz wstega() */
  wstegi: THREE.Mesh[] = []

  constructor(private d: Drukarka) {
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      r.add(s)
      return s
    }
    const ramka = (w: number, h: number, r: number): [number, number][] => prostokat(-w / 2, -h / 2, w / 2, h / 2, r)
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
    const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
    const kablowy = new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.55 })
    const biel = new THREE.MeshPhysicalMaterial({ color: '#F3F5F6', roughness: 0.35, clearcoat: 0.3 })
    const stal = new THREE.MeshStandardMaterial({ color: '#B8BEC2', roughness: 0.3, metalness: 0.85 })
    const niebieski = new THREE.MeshPhysicalMaterial({ color: '#3C86D6', roughness: 0.45, clearcoat: 0.1 })
    const zlote = new THREE.MeshStandardMaterial({ color: '#D9A93C', roughness: 0.3, metalness: 0.9 })

    // ── wtyczka do ściany i gniazdko z bolcem
    const s1 = siatka(new THREE.LatheGeometry([[0, 0], [1.78, 0], [1.9, 0.12], [1.9, 1.1], [2.02, 1.25], [2.02, 2.3], [1.7, 2.9], [0.8, 3.3], [0.55, 3.5], [0, 3.5]].map(([a, b]) => new THREE.Vector2(a, b)), 48), kablowy, this.wtykSc)
    s1.rotation.x = Math.PI / 2
    for (const x of [-0.95, 0.95]) {
      const b = siatka(new THREE.CapsuleGeometry(0.235, 1.6, 6, 18), stal, this.wtykSc)
      b.rotation.x = Math.PI / 2
      b.position.set(x, 0, -0.85)
    }
    plyta(ramka(8.2, 8.2, 0.5), 0.9, biel, this.gniazdko, { dziury: [kolo(2.12, 48).reverse()], faza: 0.14, z: -0.9 })
    const dno = siatka(new THREE.CylinderGeometry(2.14, 2.14, 1.5, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: '#E7EAEC', roughness: 0.4, side: THREE.BackSide }), this.gniazdko, false)
    dno.rotation.x = Math.PI / 2
    dno.position.z = -0.75
    siatka(new THREE.CircleGeometry(2.14, 48), biel, this.gniazdko, false).position.z = -1.5
    for (const x of [-0.95, 0.95]) siatka(new THREE.CircleGeometry(0.29, 24), czern, this.gniazdko, false).position.set(x, 0, -1.49)
    const bolec = siatka(new THREE.CapsuleGeometry(0.23, 1.0, 6, 18), stal, this.gniazdko)
    bolec.rotation.x = Math.PI / 2
    bolec.position.set(0, 1.35, -1.0)

    // ── wtyczka RJ45 w routerze (przezroczysta, z niebieską osłonką jak kabel z tyłu drukarki)
    {
      const q = new THREE.Group()
      const prz = new THREE.MeshPhysicalMaterial({ color: '#DDE6EA', roughness: 0.15, transparent: true, opacity: 0.75, clearcoat: 1 })
      siatka(new RoundedBoxGeometry(1.08, 1.2, 2.1, 3, 0.07), prz, q).position.z = 0.1
      for (let i = 0; i < 8; i++) siatka(new THREE.BoxGeometry(0.05, 0.06, 0.7), zlote, q, false).position.set(-0.52, -0.4 + i * 0.115, -0.55)
      const jez = siatka(new THREE.BoxGeometry(0.06, 0.62, 1.7), prz, q)
      jez.position.set(0.72, 0, 0.5)
      jez.rotation.y = 0.16
      siatka(new RoundedBoxGeometry(1.25, 1.36, 1.5, 3, 0.2), niebieski, q).position.z = 1.8
      const og = siatka(new THREE.CylinderGeometry(0.36, 0.5, 0.9, 20), niebieski, q)
      og.rotation.x = Math.PI / 2
      og.position.z = 2.9
      this.wtykRJ2.add(q)
    }

    // ── router: gniazda i diody z przodu, dwie antenki
    siatka(new RoundedBoxGeometry(19, 3.6, 12, 5, 0.6), biel, this.router).position.set(0, 2.1, 0)
    const lico = new THREE.Group()
    lico.position.set(0, 2.1, 6.02)
    this.router.add(lico)
    for (let i = 0; i < 4; i++) {
      const cx = -5.6 + i * 2.7
      plyta(przes(ramka(2.0, 1.75, 0.08), cx, 0), 0.16, stal, lico, { dziury: [przes(ramka(1.25, 1.42, 0.05), cx + 0.2, 0).reverse()] })
      plyta(przes(ramka(1.25, 1.42, 0.04), cx + 0.2, 0), 0.01, czern, lico, { faza: 0, z: 0.02 })
      for (let j = 0; j < 8; j++) siatka(new THREE.BoxGeometry(0.34, 0.055, 0.03), zlote, lico, false).position.set(cx - 0.22, -0.46 + j * 0.131, 0.05)
    }
    for (let i = 0; i < 4; i++) {
      const m = new THREE.MeshBasicMaterial({ color: '#B9C3C9', toneMapped: false })
      this.diodyRoutera.push(m)
      siatka(new THREE.CircleGeometry(0.17, 20), m, lico, false).position.set(4.9 + i * 0.95, 0, 0.02)
    }
    for (const x of [-7.6, 7.6]) {
      const a = siatka(new THREE.CapsuleGeometry(0.42, 9.5, 6, 20), biel, this.router)
      a.position.set(x * 1.06, 8.6, -5.4)
      a.rotation.z = -x * 0.018
    }

    // ── monitor: początek układu na blacie, ekran w stronę +z
    {
      const A = this.monitor
      const ram = new THREE.MeshPhysicalMaterial({ color: '#1C1F22', roughness: 0.45, clearcoat: 0.2 })
      siatka(new RoundedBoxGeometry(PC.w + 1.4, PC.h + 1.4, 1.5, 4, 0.5), ram, A).position.set(0, 11 + PC.h / 2, 0)
      this.ekranPC = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
      const e = new THREE.Mesh(new THREE.PlaneGeometry(PC.w, PC.h), this.ekranPC)
      e.position.set(0, 11 + PC.h / 2, 0.77)
      A.add(e, this.oknaPC.g)
      siatka(new RoundedBoxGeometry(4.2, 14, 1.2, 3, 0.3), ram, A).position.set(0, 7.2, -1.3)
      siatka(new RoundedBoxGeometry(20, 0.8, 13, 3, 0.35), ram, A).position.set(0, 0.4, -0.5)
    }

    // ── wstęgi
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BufferGeometry()
      const n = 160
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3))
      const I: number[] = []
      for (let j = 0; j < n - 1; j++) I.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2)
      g.setIndex(I)
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.75, side: THREE.DoubleSide }))
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      this.wstegi.push(m)
    }

    for (const g of this.ukryte()) d.g.add(g)
  }
  private ukryte(): THREE.Object3D[] {
    return [this.wtykSc, this.gniazdko, this.wtykRJ2, this.router, this.monitor, ...this.wstegi]
  }
  /** wywołuje model przy każdym zerowaniu */
  zeruj() {
    for (const g of this.ukryte()) {
      g.visible = false
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
      g.scale.setScalar(1)
    }
    this.ledRouter(0)
  }
  /** gniazdko w ścianie: poz = środek lica, obrY = obrót wokół pionu (0 = patrzy w +z) */
  sciana(poz: V3, obrY = 0) {
    this.gniazdko.visible = true
    this.gniazdko.position.set(...poz)
    this.gniazdko.rotation.y = obrY
  }
  /**
   * kabel zasilania od drukarki do wtyczki sieciowej: x = wsunięcie wtyczki w drukarkę (0..1, jak d.zasilanie),
   * kon = gdzie stoi wtyczka sieciowa, srodek = punkty, przez które kabel idzie po drodze (np. po podłodze)
   */
  zasilanie(x: number, kon: KoniecZas, srodek: V3[] = []) {
    this.wtykSc.visible = true
    this.wtykSc.position.set(...kon.poz)
    this.wtykSc.rotation.set(kon.obrX ?? 0, kon.obrY ?? 0, 0, 'YXZ')
    const v = new THREE.Vector3(0, 0, 1).applyEuler(this.wtykSc.rotation)
    const q = (l: number): V3 => [kon.poz[0] + v.x * l, kon.poz[1] + v.y * l, kon.poz[2] + v.z * l]
    this.d.zasilanie(x, [...srodek, q(8), q(3.3)])
  }
  /** kabel sieciowy od drukarki do routera: x = wsunięcie w drukarkę (0..1), diody = diody przy gnieździe drukarki, kon = gniazdo w routerze */
  lan(x: number, diody: boolean, kon: KoniecLan, srodek: V3[] = []) {
    const oy = kon.obrY ?? 0
    const v: V3 = [Math.sin(oy), 0, Math.cos(oy)]
    const w = kon.wys ?? 0
    const q = (l: number): V3 => [kon.poz[0] + v[0] * l, kon.poz[1], kon.poz[2] + v[2] * l]
    this.wtykRJ2.visible = true
    this.wtykRJ2.position.set(...q(w))
    this.wtykRJ2.rotation.y = oy
    this.d.lan(x, diody, [...srodek, q(w + 7), q(w + 3.2)])
  }
  /** diody routera: 0 = żadna, 1 = wszystkie cztery zielone (zapalają się po kolei) */
  ledRouter(x: number) {
    this.diodyRoutera.forEach((m, i) => m.color.set(x > i / 4 + 0.01 ? '#1FB457' : '#B9C3C9'))
  }
  /** router stojący w miejscu poz (środek podstawy), obrócony o obrY; gniazdo nr i (0..3) jest w gniazdoRoutera(i) */
  pokazRouter(poz: V3, obrY = 0, led = 0) {
    this.router.visible = true
    this.router.position.set(...poz)
    this.router.rotation.y = obrY
    this.ledRouter(led)
  }
  /** środek gniazda nr i routera w świecie (do lan(…, { poz })) */
  gniazdoRoutera(i: number): V3 {
    const p = new THREE.Vector3(-5.6 + i * 2.7 + 0.2, 2.1, 6.1).applyEuler(this.router.rotation).add(this.router.position)
    return [p.x, p.y, p.z]
  }
  /** wstęga nr i (0..3) wzdłuż łamanej [z, y] w cm, od x0 do x0 + szer; punkty są równo rozkładane wzdłuż długości */
  wstega(i: number, pts: [number, number][], x0: number, szer: number, kolor = '#FFFFFF') {
    const m = this.wstegi[i]
    m.visible = pts.length > 1
    if (!m.visible) return m
    ;(m.material as THREE.MeshStandardMaterial).color.set(kolor)
    const P = m.geometry.attributes.position as THREE.BufferAttribute
    const n = P.count / 2
    const D = [0]
    for (let j = 1; j < pts.length; j++) D.push(D[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]))
    const L = D[D.length - 1]
    for (let q = 0, j = 0; q < n; q++) {
      const s = (q / (n - 1)) * L
      while (j < pts.length - 2 && D[j + 1] < s) j++
      const f = (s - D[j]) / Math.max(1e-6, D[j + 1] - D[j])
      const z = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f
      const y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f
      P.setXYZ(2 * q, x0, y, z)
      P.setXYZ(2 * q + 1, x0 + szer, y, z)
    }
    P.needsUpdate = true
    m.geometry.computeVertexNormals()
    return m
  }
  /** gładki pulpit pod prawdziwymi oknami */
  private tloPulpitu() {
    const k = document.createElement('canvas')
    k.width = 920
    k.height = 540
    const c = k.getContext('2d')!
    const g = c.createLinearGradient(0, 0, 920, 540)
    g.addColorStop(0, '#DCE6EB')
    g.addColorStop(1, '#AFC3CE')
    c.fillStyle = g
    c.fillRect(0, 0, 920, 540)
    const t = new THREE.CanvasTexture(k)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  /** monitor stojący w miejscu poz, obrócony o obrY: prawdziwe okna programów (Ekran) albo rysowane okno ustawień (StanPC, jak w serii ZT231) */
  pokazMonitor(poz: V3, obrY: number, s: StanPC | Ekran) {
    this.monitor.visible = true
    this.monitor.position.set(...poz)
    this.monitor.rotation.y = obrY
    if ('warstwy' in s) {
      this.oknaPC.ustaw(s.warstwy)
      this.pulpit ??= this.tloPulpitu()
      if (this.ekranPC.map !== this.pulpit) {
        this.ekranPC.map = this.pulpit
        this.ekranPC.needsUpdate = true
      }
      return
    }
    this.oknaPC.ustaw([])
    const kl = JSON.stringify(s)
    let t = this.okna.get(kl)
    if (!t) {
      if (this.okna.size > 40) {
        this.okna.forEach((x) => x.dispose())
        this.okna.clear()
      }
      t = oknoPC(s)
      this.okna.set(kl, t)
    }
    this.ekranPC.map = t
    this.ekranPC.needsUpdate = true
  }
}
