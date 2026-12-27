import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { PASEK_X, TYL_PASKA, X0, boczna, plotno, prostokat, tekstura, walec, zaokr, type Drukarka, type Wersja } from './model'
import { PASEK200, PAR200 } from './obudowa200'

// Części dołożone do serii „jedna usterka = jeden film”: tył drukarki ze złączami, kable, gniazdko, lampka, listwa, router.
// Pasek złącz wg rysunku Zebry „Connect the Printer to Power” (ZT231, ZT211 i ZT111 mają ten sam).

export const TYL_Z = TYL_PASKA
const SX = (X0 + PASEK_X) / 2 // środek paska
type Zlacza = Record<'sieciowe' | 'szeregowe' | 'usb' | 'wlacznik' | 'zasilanie', V3>
/** środki złącz w świecie (x, y, z); kabel wchodzi z kierunku −z */
export const ZL: Zlacza = {
  sieciowe: [SX - 0.3, 16.1, TYL_Z],
  szeregowe: [SX, 13.15, TYL_Z],
  usb: [SX, 10.35, TYL_Z],
  wlacznik: [SX, 7.45, TYL_Z],
  zasilanie: [SX, 3.75, TYL_Z],
}
/** ZT220 i ZT230 mają szeroki pasek z blachy, cofnięty względem tylnej pokrywy (położenia ze zdjęć tyłu) */
const zlacza200 = (w: 'ZT220' | 'ZT230'): Zlacza => {
  const z = PAR200[w].ZL + 0.25
  return { sieciowe: [-8.0, 22.1, z - 0.15], szeregowe: [-7.7, 12.9, z], usb: [-7.4, 10.15, z], wlacznik: [-9.8, 12.9, z], zasilanie: [-7.7, 5.4, z] }
}
const Z200 = { ZT220: zlacza200('ZT220'), ZT230: zlacza200('ZT230') }
/** złącza danego modelu */
export const zlacza = (w: Wersja): Zlacza => (w === 'ZT220' || w === 'ZT230' ? Z200[w] : ZL)

/** Kabel: rura wzdłuż krzywej przez podane punkty; kształt można zmieniać co klatkę bez tworzenia nowej siatki. */
export class Kabel {
  m: THREE.Mesh
  private geo = new THREE.BufferGeometry()
  constructor(private r: number, mat: THREE.Material, private n = 90, private s = 12) {
    const L = (n + 1) * (s + 1)
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L * 3), 3))
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(L * 3), 3))
    const I: number[] = []
    for (let i = 0; i < n; i++)
      for (let j = 0; j < s; j++) {
        const a = i * (s + 1) + j
        const b = a + s + 1
        I.push(a, a + 1, b, a + 1, b + 1, b)
      }
    this.geo.setIndex(I)
    this.m = new THREE.Mesh(this.geo, mat)
    this.m.castShadow = this.m.receiveShadow = true
    this.m.frustumCulled = false
  }
  ustaw(pts: V3[], napr = 0.5) {
    const k = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal', napr)
    if (this.n > 200) k.arcLengthDivisions = 2 * this.n // długi kabel z bliska: bez widocznych załamań
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const pk = k.getSpacedPoints(this.n)
    const t = new THREE.Vector3()
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    for (let i = 0; i <= this.n; i++) {
      t.copy(pk[Math.min(this.n, i + 1)]).sub(pk[Math.max(0, i - 1)]).normalize()
      if (!i) a.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0)
      a.addScaledVector(t, -a.dot(t)).normalize() // rama przenoszona wzdłuż krzywej, bez skręcania
      b.crossVectors(t, a)
      for (let j = 0; j <= this.s; j++) {
        const f = (j / this.s) * Math.PI * 2
        const c = Math.cos(f)
        const d = Math.sin(f)
        const nx = a.x * c + b.x * d
        const ny = a.y * c + b.y * d
        const nz = a.z * c + b.z * d
        const q = i * (this.s + 1) + j
        P.setXYZ(q, pk[i].x + nx * this.r, pk[i].y + ny * this.r, pk[i].z + nz * this.r)
        N.setXYZ(q, nx, ny, nz)
      }
    }
    P.needsUpdate = N.needsUpdate = true
    this.m.visible = true
    return k
  }
}

export class Dodatki {
  /** pasek złącz (zawsze widoczny, jedzie razem z tylną częścią obudowy) */
  pasek = new THREE.Group()
  /** kołyska włącznika: 1 = włączona (wciśnięta kreska), 0 = wyłączona (wciśnięte kółko) */
  private klawisz = new THREE.Group()
  /** wtyczka kabla zasilania w drukarce; początek układu w gnieździe, kabel wychodzi w −z */
  wtykC13 = new THREE.Group()
  kabelZas: Kabel
  /** wtyczka sieciowa do gniazdka w ścianie; bolce patrzą w −z */
  wtykSc = new THREE.Group()
  gniazdko = new THREE.Group()
  listwa = new THREE.Group()
  kabelListwy: Kabel
  lampka = new THREE.Group()
  private zarowka: THREE.MeshStandardMaterial
  swLampki = new THREE.PointLight('#FFE2AE', 0, 60, 1.6)
  wtykRJ = new THREE.Group()
  wtykRJ2 = new THREE.Group()
  kabelSieci: Kabel
  wtykUSB = new THREE.Group()
  kabelUSB: Kabel
  router = new THREE.Group()
  diodyRoutera: THREE.MeshBasicMaterial[] = []
  diodyZlacza: THREE.MeshBasicMaterial[] = []
  /** położenia złącz tego modelu */
  readonly zl: Zlacza

  constructor(private d: Drukarka) {
    this.zl = zlacza(d.wersja)
    const M = d.mat
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      r.add(s)
      return s
    }
    const ramka = (w: number, h: number, r: number): [number, number][] => prostokat(-w / 2, -h / 2, w / 2, h / 2, r)
    /** płytka o zarysie [x, y] i grubości gr, licem do +z */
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
    const plast = new THREE.MeshPhysicalMaterial({ color: '#1B1D20', roughness: 0.5, clearcoat: 0.15 })
    const kablowy = new THREE.MeshStandardMaterial({ color: '#17191C', roughness: 0.55 })
    const biel = new THREE.MeshPhysicalMaterial({ color: '#F3F5F6', roughness: 0.35, clearcoat: 0.3 })
    const szary = new THREE.MeshStandardMaterial({ color: '#9AA3A9', roughness: 0.6 })
    const niebieski = new THREE.MeshStandardMaterial({ color: '#1E6FB5', roughness: 0.5 })
    const zlote = new THREE.MeshStandardMaterial({ color: '#D9A93C', roughness: 0.3, metalness: 0.9 })

    // ── pasek złącz: bryła boku z tyłu + płaska blacha
    const T = d.czesci.tyl
    T.add(this.pasek)
    // ── części paska złącz; układ lica: +x na prawo, gdy patrzymy od tyłu
    const L = new THREE.Group()
    L.rotation.y = Math.PI
    this.pasek.add(L)
    const wkret = (x: number, y: number, r = 0.22) => {
      const w = siatka(walec(r, 0, 0.14, 0, 0, 20, 0.05), M.stal, L)
      w.rotation.y = -Math.PI / 2
      w.position.set(x, y, 0)
      const kr = siatka(new THREE.BoxGeometry(r * 1.2, r * 0.28, 0.02), czern, L, false)
      kr.position.set(x, y, 0.141)
      const kr2 = siatka(new THREE.BoxGeometry(r * 0.28, r * 1.2, 0.02), czern, L, false)
      kr2.position.set(x, y, 0.141)
    }
    // gniazdo sieciowe: metalowa osłona, z lewej dwie diody, z prawej otwór
    const gnz = (cx: number, cy: number, rodzic: THREE.Object3D) => {
      plyta(przes(ramka(2.0, 1.75, 0.08), cx, cy), 0.16, M.stal, rodzic, { dziury: [przes(ramka(1.25, 1.42, 0.05), cx + 0.2, cy).reverse()] })
      plyta(przes(ramka(1.25, 1.42, 0.04), cx + 0.2, cy), 0.01, czern, rodzic, { faza: 0, z: 0.02 })
      for (let i = 0; i < 8; i++) siatka(new THREE.BoxGeometry(0.34, 0.055, 0.03), zlote, rodzic, false).position.set(cx - 0.22, cy - 0.46 + i * 0.131, 0.05)
    }
    // złącze szeregowe DB9 (pionowo)
    const db9 = (x0: number, y0: number) => {
      plyta(przes(zaokr([[-0.62, 1.05, 0.3], [-0.62, -1.05, 0.3], [0.62, -0.88, 0.3], [0.62, 0.88, 0.3]] as [number, number, number][]), x0, y0), 0.5, M.stal, L)
      plyta(przes(zaokr([[-0.46, 0.88, 0.24], [-0.46, -0.88, 0.24], [0.46, -0.74, 0.24], [0.46, 0.74, 0.24]] as [number, number, number][]), x0, y0), 0.03, czern, L, { z: 0.49, faza: 0 })
      for (let i = 0; i < 9; i++) siatka(new THREE.CircleGeometry(0.075, 12), szary, L, false).position.set(x0 + (i < 5 ? -0.2 : 0.2), y0 + (i < 5 ? (i - 2) * 0.3 : (i - 6.5) * 0.3), 0.526)
      for (const s of [-1, 1]) {
        const n = siatka(new THREE.CylinderGeometry(0.3, 0.3, 0.42, 6), M.stal, L)
        n.rotation.x = Math.PI / 2
        n.position.set(x0, y0 + s * 1.5, 0.21)
        siatka(new THREE.CircleGeometry(0.13, 16), czern, L, false).position.set(x0, y0 + s * 1.5, 0.425)
      }
    }
    // gniazdo USB typu B
    const usbB = (x0: number, y0: number, wn: THREE.Material = biel) => {
      plyta(przes(ramka(1.22, 1.36, 0.08), x0, y0), 0.14, M.stal, L, { dziury: [przes(zaokr([[-0.42, 0.5, 0.04], [-0.42, -0.5, 0.04], [0.22, -0.5, 0.04], [0.42, -0.3, 0.04], [0.42, 0.3, 0.04], [0.22, 0.5, 0.04]] as [number, number, number][]), x0, y0).reverse()] })
      plyta(przes(ramka(0.9, 1.04, 0.04), x0, y0), 0.01, czern, L, { faza: 0, z: 0.02 })
      siatka(new THREE.BoxGeometry(0.34, 0.56, 0.1), wn, L, false).position.set(x0 - 0.02, y0, 0.07)
    }
    const zn = (y: number, rys: (c: CanvasRenderingContext2D) => void, kat: number) => {
      const pl = plotno(128, 128)
      const c = pl.getContext('2d')!
      c.strokeStyle = c.fillStyle = '#FFFFFF'
      c.lineWidth = 13
      rys(c)
      const m = siatka(new THREE.PlaneGeometry(0.78, 0.78), new THREE.MeshStandardMaterial({ map: tekstura(pl), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), this.klawisz, false)
      m.position.set(0, y, 0.135)
      m.rotation.x = kat
    }
    if (d.wersja === 'ZT220' || d.wersja === 'ZT230') {
      // ── ZT220 i ZT230: blacha na całą szerokość lewej połowy, u góry miejsce na kartę sieciową
      const z = this.zl
      const TZ = z.usb[2]
      const OX = -8
      const lx = (x: number) => OX - x
      L.position.set(OX, 0, TZ)
      const bl = new THREE.MeshStandardMaterial({ color: '#D2CDC3', metalness: 0.68, roughness: 0.42, envMapIntensity: 1.15 })
      const x0 = lx(PASEK200 - 0.02)
      const x1 = lx(X0 + 0.75)
      plyta([[x0, 0.95], [x1, 0.95], [x1, PAR200[d.wersja].gora - 0.5], [x0, PAR200[d.wersja].gora - 0.5]], 0.3, bl, L, { faza: 0, z: -0.3 })
      // dziurkowane kolumny po obu stronach karty
      const wen = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 14), czern, 5 * 24)
      const mx = new THREE.Matrix4()
      let nr = 0
      ;[-5.05, -5.55, -6.05, -10.6, -11.05].forEach((x, c) => {
        for (let i = 0; i < 24; i++) wen.setMatrixAt(nr++, mx.makeTranslation(lx(x), 17.55 + i * 0.4 + (c % 2) * 0.2, 0.012))
      })
      L.add(wen)
      // karta: płytka z zagiętymi bokami, dwa wkręty, gniazdo i etykieta z adresem
      plyta(prostokat(lx(-6.4), 17.4, lx(-10.3), 27.1, 0.1), 0.08, bl, L, { z: 0.02, faza: 0.02 })
      for (const x of [-6.42, -10.28]) siatka(new RoundedBoxGeometry(0.08, 9.7, 0.62, 2, 0.03), bl, L).position.set(lx(x), 22.25, 0.3)
      wkret(lx(-8.3), 26.55, 0.27)
      wkret(lx(-8.05), 17.95, 0.27)
      const zar = new THREE.MeshStandardMaterial({ color: '#6E6A62', metalness: 0.6, roughness: 0.6 })
      for (const y of [25.4, 23.75, 20.6, 19.0])
        for (const s of [-0.42, 0.42]) {
          const e = siatka(new THREE.RingGeometry(0.2, 0.235, 24, 1, 0.5, 5), zar, L, false)
          e.position.set(lx(-8.3) + s, y, 0.104)
        }
      const kr = new THREE.Group()
      kr.position.z = 0.1
      L.add(kr)
      gnz(lx(z.sieciowe[0]) - 0.2, z.sieciowe[1], kr)
      for (const i of [0, 1]) {
        const m = new THREE.MeshBasicMaterial({ color: '#20302A', toneMapped: false })
        this.diodyZlacza.push(m)
        siatka(new THREE.PlaneGeometry(0.2, 0.3), m, kr, false).position.set(lx(z.sieciowe[0]) - 1.06, z.sieciowe[1] + (i ? -0.5 : 0.5), 0.17)
      }
      const nalepka = (x: number, y: number, sz: number, wy: number, rys: (c: CanvasRenderingContext2D) => void, h: number) => {
        const k = plotno(Math.round(sz * 130), Math.round(wy * 130))
        const c = k.getContext('2d')!
        c.scale(130, 130)
        c.fillStyle = '#F4F4F1'
        c.beginPath()
        c.roundRect(0, 0, sz, wy, 0.12)
        c.fill()
        c.fillStyle = '#17181A'
        rys(c)
        siatka(new THREE.PlaneGeometry(sz, wy), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.55 }), L, false).position.set(x, y, h)
      }
      const kreski = (c: CanvasRenderingContext2D, x: number, y: number, sz: number, wy: number, pion = false) => {
        let r = 7
        for (let q = 0; q < sz; ) {
          r = (r * 16807) % 2147483647
          const a = 0.016 * (1 + (r % 3))
          pion ? c.fillRect(x, y + q, wy, a) : c.fillRect(x + q, y, a, wy)
          q += a + 0.016 * (1 + ((r >> 4) % 3))
        }
      }
      nalepka(lx(-9.35), 22.1, 0.62, 2.7, (c) => kreski(c, 0.1, 0.2, 2.3, 0.26, true), 0.106)
      nalepka(lx(-7.55), 8.65, 4.9, 1.2, (c) => {
        kreski(c, 0.4, 0.16, 3.7, 0.56)
        c.font = '600 0.27px InterHC, Inter, Arial, sans-serif'
        c.fillText(`Part Number  ${d.wersja === 'ZT220' ? 'ZT22042' : 'ZT23042'}-T0E200FZ`, 0.4, 1.03, 4.1)
      }, 0.008)
      siatka(new THREE.BoxGeometry(x1 - x0, 0.045, 0.02), czern, L, false).position.set((x0 + x1) / 2, 7.75, 0)
      db9(lx(z.szeregowe[0]), z.szeregowe[1])
      usbB(lx(z.usb[0]), z.usb[1], czern)
      // biały zaczep z wkrętem obok USB
      plyta(prostokat(lx(-8.85), 9.6, lx(-10.6), 10.6, 0.18), 0.06, new THREE.MeshPhysicalMaterial({ color: '#E9E6DA', roughness: 0.35, transparent: true, opacity: 0.85 }), L, { faza: 0.02 })
      wkret(lx(-9.8), 10.1, 0.26)
      // włącznik kołyskowy: kreska u góry, znak czuwania na dole
      const wx = lx(z.wlacznik[0])
      const wy = z.wlacznik[1]
      plyta(przes(ramka(1.5, 2.1, 0.1), wx, wy), 0.14, plast, L, { dziury: [przes(ramka(1.14, 1.68, 0.05), wx, wy).reverse()] })
      plyta(przes(ramka(1.16, 1.7, 0.03), wx, wy), 0.01, czern, L, { faza: 0, z: 0.01 })
      siatka(boczna([[-0.4, -0.8], [0.05, -0.8], [0.17, 0], [0.05, 0.8], [-0.4, 0.8]], -0.55, 0.55, 0.05), plast, this.klawisz)
      zn(0.4, (c) => c.fillRect(58, 30, 12, 68), -0.146)
      zn(-0.4, (c) => {
        c.lineWidth = 11
        c.beginPath()
        c.arc(64, 68, 27, -Math.PI / 2 + 0.55, 1.5 * Math.PI - 0.55)
        c.stroke()
        c.fillRect(58.5, 28, 11, 36)
      }, 0.146)
      this.klawisz.position.set(wx, wy, 0.12)
      L.add(this.klawisz)
      // gniazdo zasilania
      const px = lx(z.zasilanie[0])
      const py = z.zasilanie[1]
      plyta(przes(zaokr([[-1.08, 1.45, 0.3], [-1.08, -1.45, 0.3], [0.62, -1.45, 0.3], [1.08, -1.0, 0.3], [1.08, 1.0, 0.3], [0.62, 1.45, 0.3]] as [number, number, number][]), px, py), 0.16, plast, L, {
        dziury: [przes(zaokr([[-0.86, 1.26, 0.1], [-0.86, -1.26, 0.1], [0.5, -1.26, 0.12], [0.86, -0.9, 0.12], [0.86, 0.9, 0.12], [0.5, 1.26, 0.12]] as [number, number, number][]), px, py).reverse()],
      })
      plyta(przes(ramka(1.8, 2.6, 0.1), px, py), 0.01, czern, L, { faza: 0, z: 0.01 })
      for (const [x, y] of [[-0.28, 0.72], [-0.28, -0.72], [0.22, 0]]) siatka(new THREE.BoxGeometry(0.42, 0.16, 0.1), M.stal, L, false).position.set(px + x, py + y, 0.06)
      // wygięty uchwyt blachy przy zasilaniu
      siatka(new THREE.BoxGeometry(0.1, 3.4, 0.02), czern, L, false).position.set(lx(-9.62), 5.4, 0.006)
      siatka(new RoundedBoxGeometry(0.42, 3.4, 0.24, 4, 0.11), bl, L).position.set(lx(-9.95), 5.4, 0.08)
    } else {
      siatka(boczna([[TYL_Z, 1.35], [-12.3, 1.35], [-12.3, 27.2], [TYL_Z, 27.2]], X0 + 0.17, PASEK_X + 0.2, 0.02), M.jasny, this.pasek)
      L.position.set(SX, 0, TYL_Z)
      // otwory wentylacyjne po obu stronach zaślepki: dwie kolumny na przemian
      const wen = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 6), czern, 2 * 2 * 19)
      const mx = new THREE.Matrix4()
      let nr = 0
      for (const s of [-1, 1])
        for (let c = 0; c < 2; c++)
          for (let i = 0; i < 19; i++) mx.makeScale(1, 1.25, 1).setPosition(s * (1.62 + c * 0.32), 17.95 + i * 0.44 + c * 0.22, 0.012), wen.setMatrixAt(nr++, mx)
      L.add(wen)
      // zaślepka miejsca na dodatkową kartę
      plyta(zaokr([[-1.3, 26.6, 0.2], [1.3, 26.6, 0.2], [1.3, 18.3, 0.2], [0.75, 17.75, 0.2], [-0.75, 17.75, 0.2], [-1.3, 18.3, 0.2]].reverse() as [number, number, number][]), 0.1, M.grafit, L)
      for (const y of [25.8, 18.75]) {
        plyta(przes(ramka(0.62, 0.62, 0.08), 0, y), 0.04, M.szaryM, L, { z: 0.1, dziury: [przes(ramka(0.44, 0.44, 0.05), 0, y).reverse()] })
        plyta(przes(ramka(0.44, 0.44, 0.05), 0, y), 0.01, czern, L, { z: 0.1, faza: 0 })
      }
      gnz(0.3, 16.1, L)
      for (const i of [0, 1]) {
        const m = new THREE.MeshBasicMaterial({ color: '#20302A', toneMapped: false })
        this.diodyZlacza.push(m)
        const s = siatka(new THREE.PlaneGeometry(0.2, 0.3), m, L, false)
        s.position.set(-0.56, 16.1 + (i ? -0.5 : 0.5), 0.17)
      }
      db9(0, 13.15)
      usbB(0, 10.35)
      // włącznik kołyskowy: u góry kreska (włączona), na dole kółko (wyłączona)
      plyta(przes(ramka(1.62, 2.6, 0.14), 0, 7.45), 0.16, plast, L, { dziury: [przes(ramka(1.22, 2.14, 0.06), 0, 7.45).reverse()] })
      plyta(przes(ramka(1.24, 2.16, 0.04), 0, 7.45), 0.01, czern, L, { faza: 0, z: 0.01 })
      const kol = siatka(boczna([[-0.45, -1.02], [0.05, -1.02], [0.2, 0], [0.05, 1.02], [-0.45, 1.02]], -0.58, 0.58, 0.05), plast, this.klawisz)
      kol.position.z = 0
      zn(0.52, (c) => c.fillRect(57, 22, 14, 84), -0.146)
      zn(-0.52, (c) => (c.beginPath(), c.ellipse(64, 64, 26, 38, 0, 0, 7), c.stroke()), 0.146)
      this.klawisz.position.set(0, 7.45, 0.12)
      L.add(this.klawisz)
      wkret(-0.95, 5.85, 0.2)
      // gniazdo zasilania z uchwytami na wkręty
      plyta(przes(zaokr([[-1.15, 1.75, 0.5], [-1.15, -1.75, 0.5], [1.15, -1.75, 0.5], [1.15, 1.75, 0.5]] as [number, number, number][]), 0, 3.75), 0.14, plast, L, {
        dziury: [przes(zaokr([[-0.86, 1.28, 0.1], [-0.86, -1.28, 0.1], [0.5, -1.28, 0.12], [0.86, -0.92, 0.12], [0.86, 0.92, 0.12], [0.5, 1.28, 0.12]] as [number, number, number][]), 0, 3.75).reverse()],
      })
      plyta(przes(ramka(1.8, 2.6, 0.1), 0, 3.75), 0.01, czern, L, { faza: 0, z: 0.01 })
      for (const [x, y] of [[-0.28, 0.72], [-0.28, -0.72], [0.22, 0]]) siatka(new THREE.BoxGeometry(0.42, 0.16, 0.1), M.stal, L, false).position.set(x, 3.75 + y, 0.06)
      wkret(1.62, 3.75, 0.2)
      wkret(-1.62, 3.75, 0.2)
    }

    // ── wtyczka C13 z kablem
    const w = new THREE.Group()
    w.rotation.y = Math.PI // dalej +z = od drukarki
    plyta(zaokr([[-0.78, 1.2, 0.1], [-0.78, -1.2, 0.1], [0.45, -1.2, 0.12], [0.78, -0.86, 0.12], [0.78, 0.86, 0.12], [0.45, 1.2, 0.12]] as [number, number, number][]), 1.6, kablowy, w, { z: -0.9, faza: 0.05 })
    siatka(new RoundedBoxGeometry(2.0, 2.8, 1.9, 4, 0.3), kablowy, w).position.z = 1.35
    for (let i = 0; i < 5; i++) siatka(new THREE.CylinderGeometry(0.52 - i * 0.05, 0.52 - i * 0.05, 0.2, 24), kablowy, w).position.z = 2.45 + i * 0.27
    for (const c of w.children.slice(-5)) c.rotation.x = Math.PI / 2
    this.wtykC13.add(w)
    this.kabelZas = new Kabel(0.36, kablowy, 110)

    // ── wtyczka do ściany i gniazdko z bolcem (takie jak w Polsce)
    const s1 = siatka(new THREE.LatheGeometry([[0, 0], [1.78, 0], [1.9, 0.12], [1.9, 1.1], [2.02, 1.25], [2.02, 2.3], [1.7, 2.9], [0.8, 3.3], [0.55, 3.5], [0, 3.5]].map(([a, b]) => new THREE.Vector2(a, b)), 48), kablowy, this.wtykSc)
    s1.rotation.x = Math.PI / 2
    for (const x of [-0.95, 0.95]) {
      const b = siatka(new THREE.CapsuleGeometry(0.235, 1.6, 6, 18), M.stal, this.wtykSc)
      b.rotation.x = Math.PI / 2
      b.position.set(x, 0, -0.85)
    }
    plyta(ramka(8.2, 8.2, 0.5), 0.9, biel, this.gniazdko, { dziury: [kolo(2.12, 48).reverse()], faza: 0.14, z: -0.9 })
    const dno = siatka(new THREE.CylinderGeometry(2.14, 2.14, 1.5, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: '#E7EAEC', roughness: 0.4, side: THREE.BackSide }), this.gniazdko, false)
    dno.rotation.x = Math.PI / 2
    dno.position.z = -0.75
    siatka(new THREE.CircleGeometry(2.14, 48), biel, this.gniazdko, false).position.z = -1.5
    for (const x of [-0.95, 0.95]) siatka(new THREE.CircleGeometry(0.29, 24), czern, this.gniazdko, false).position.set(x, 0, -1.49)
    const bolec = siatka(new THREE.CapsuleGeometry(0.23, 1.0, 6, 18), M.stal, this.gniazdko)
    bolec.rotation.x = Math.PI / 2
    bolec.position.set(0, 1.35, -1.0)

    // ── listwa zasilająca: trzy gniazda i podświetlany wyłącznik
    const kor = new THREE.Group()
    this.listwa.add(kor)
    plyta(ramka(26, 5.6, 1.1), 3.2, biel, kor, { faza: 0.3, dziury: [-8.6, -2.7, 3.2].map((x) => przes(kolo(2.12, 40), x, 0).reverse()) })
    for (const x of [-8.6, -2.7, 3.2]) {
      const c = dno.clone()
      c.position.set(x, 0, 2.45)
      const e = siatka(new THREE.CircleGeometry(2.14, 40), biel, kor, false)
      e.position.set(x, 0, 1.7)
      kor.add(c)
      for (const q of [-0.95, 0.95]) siatka(new THREE.CircleGeometry(0.29, 24), czern, kor, false).position.set(x + q, 0, 1.71)
      const bb = bolec.clone()
      bb.position.set(x, 1.35, 2.2)
      kor.add(bb)
    }
    siatka(new RoundedBoxGeometry(1.5, 2.6, 0.5, 4, 0.12), new THREE.MeshPhysicalMaterial({ color: '#D3201A', roughness: 0.3, clearcoat: 0.6 }), kor).position.set(9.2, 0, 3.2)
    kor.rotation.x = -Math.PI / 2 // leży na podłodze gniazdami do góry
    this.kabelListwy = new Kabel(0.36, szary, 90)

    // ── lampka
    this.zarowka = new THREE.MeshStandardMaterial({ color: '#FFF3DA', emissive: '#FFC564', emissiveIntensity: 0, roughness: 0.5 })
    const lp = (pts: [number, number][], m: THREE.Material) => siatka(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 56), m, this.lampka)
    lp([[0, 0], [3.6, 0], [3.7, 0.14], [3.5, 0.5], [0.7, 0.9], [0.4, 1.4], [0.36, 12.4], [0, 12.4]], M.grafit)
    const kl = lp([[5.2, 10.6], [3.2, 18.2], [3.1, 18.2], [5.08, 10.6]], this.zarowka)
    ;(kl.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide
    siatka(new THREE.SphereGeometry(1.5, 28, 20), this.zarowka, this.lampka, false).position.y = 13.8
    this.swLampki.position.y = 13.6
    this.lampka.add(this.swLampki)

    // ── wtyczka sieciowa RJ45 i kabel, USB typu B
    const rj = (g: THREE.Group) => {
      const q = new THREE.Group()
      const prz = new THREE.MeshPhysicalMaterial({ color: '#DDE6EA', roughness: 0.15, transparent: true, opacity: 0.75, clearcoat: 1 })
      siatka(new RoundedBoxGeometry(1.08, 1.2, 2.1, 3, 0.07), prz, q).position.z = 0.1
      for (let i = 0; i < 8; i++) siatka(new THREE.BoxGeometry(0.05, 0.06, 0.7), zlote, q, false).position.set(-0.52, -0.4 + i * 0.115, -0.55)
      const jez = siatka(new THREE.BoxGeometry(0.06, 0.62, 1.7), prz, q)
      jez.position.set(0.72, 0, 0.5)
      jez.rotation.y = 0.16
      siatka(new RoundedBoxGeometry(1.25, 1.36, 1.5, 3, 0.2), niebieski, q).position.z = 1.8
      siatka(new THREE.CylinderGeometry(0.36, 0.5, 0.9, 20), niebieski, q).position.z = 2.9
      q.children[q.children.length - 1].rotation.x = Math.PI / 2
      g.add(q)
      return q
    }
    rj(this.wtykRJ).rotation.y = Math.PI
    rj(this.wtykRJ2)
    this.kabelSieci = new Kabel(0.3, niebieski, 110)
    const ub = new THREE.Group()
    ub.rotation.y = Math.PI
    siatka(new RoundedBoxGeometry(0.8, 0.95, 1.5, 3, 0.07), M.stal, ub).position.z = -0.1
    siatka(new RoundedBoxGeometry(1.35, 1.5, 2.6, 4, 0.28), kablowy, ub).position.z = 1.8
    const ka = siatka(new THREE.CylinderGeometry(0.28, 0.42, 1.0, 20), kablowy, ub)
    ka.rotation.x = Math.PI / 2
    ka.position.z = 3.5
    this.wtykUSB.add(ub)
    this.kabelUSB = new Kabel(0.26, kablowy, 110)

    // ── router: gniazda i diody z przodu, dwie antenki
    siatka(new RoundedBoxGeometry(19, 3.6, 12, 5, 0.6), biel, this.router).position.set(0, 2.1, 0)
    const lico = new THREE.Group()
    lico.position.set(0, 2.1, 6.02)
    this.router.add(lico)
    for (let i = 0; i < 4; i++) gnz(-5.6 + i * 2.7, 0, lico)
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

    for (const g of this.ukryte()) d.g.add(g)
    d.poZeruj.push(() => this.zeruj())
    d.poZeruj.push(() => {
      d.blona.mat.transparent = false
      d.blona.mat.opacity = 1
      d.blona.g.castShadow = true
    })
    this.zeruj()
  }
  private ukryte() {
    return [this.wtykC13, this.kabelZas.m, this.wtykSc, this.gniazdko, this.listwa, this.kabelListwy.m, this.lampka, this.wtykRJ, this.wtykRJ2, this.kabelSieci.m, this.wtykUSB, this.kabelUSB.m, this.router]
  }
  zeruj() {
    for (const g of this.ukryte()) {
      g.visible = false
      g.position.set(0, 0, 0)
      g.rotation.set(0, 0, 0)
      g.scale.setScalar(1)
    }
    this.wlacznik(1)
    this.swiecLampka(0)
    this.lan(null)
    this.ledRouter(0)
  }
  /** 1 = włączona (wciśnięta górna połowa z kreską), 0 = wyłączona (wciśnięta dolna z kółkiem) */
  wlacznik(x: number) {
    this.klawisz.rotation.x = 0.2 - 0.4 * x
  }
  swiecLampka(x: number) {
    this.zarowka.emissiveIntensity = 1.5 * x
    this.swLampki.intensity = 900 * x
  }
  /** diody przy gnieździe sieciowym w drukarce */
  lan(kol: string | null) {
    this.diodyZlacza.forEach((m) => m.color.set(kol ?? '#20302A'))
  }
  ledRouter(x: number) {
    this.diodyRoutera.forEach((m, i) => m.color.set(x > i / 4 + 0.01 ? '#1FB457' : '#B9C3C9'))
  }
  /**
   * Kabel zasilania. druk = ile cm wtyczka jest wysunięta z drukarki (0 = wciśnięta do końca), koniec = gdzie i jak stoi wtyczka
   * sieciowa (poz = czoło wtyczki, kier = w którą stronę patrzą bolce, jako obrót wokół pionu: 0 = ku −z).
   */
  zasilanie(druk: number, koniec: { poz: V3; obrY?: number; obrX?: number } | null, srodek: V3[] = []) {
    const [x, y, z] = this.zl.zasilanie
    this.wtykC13.visible = true
    this.wtykC13.position.set(x, y, z - druk)
    const a: V3 = [x, y, z - druk - 3.5]
    const b: V3 = [x, y - 0.2, z - druk - 7.5]
    if (!koniec) return this.kabelZas.ustaw([a, b, [x - 1, 0.6, z - druk - 18], [x - 6, 0.4, z - druk - 34], [x - 16, 0.4, z - 60]])
    this.wtykSc.visible = true
    this.wtykSc.position.set(...koniec.poz)
    this.wtykSc.rotation.set(koniec.obrX ?? 0, koniec.obrY ?? 0, 0, 'YXZ')
    const v = new THREE.Vector3(0, 0, 1).applyEuler(this.wtykSc.rotation)
    const q = (l: number): V3 => [koniec.poz[0] + v.x * l, koniec.poz[1] + v.y * l, koniec.poz[2] + v.z * l]
    return this.kabelZas.ustaw([a, b, ...srodek, q(8), q(3.3)])
  }
  /** gniazdko w ścianie: poz = środek lica, obrY = obrót wokół pionu (0 = patrzy w +z) */
  sciana(poz: V3, obrY = 0) {
    this.gniazdko.visible = true
    this.gniazdko.position.set(...poz)
    this.gniazdko.rotation.y = obrY
  }
  /** kabel sieciowy: druk = wysunięcie z drukarki, kon = środek gniazda w routerze i wysunięcie */
  siec(druk: number, kon: { poz: V3; obrY?: number; wys?: number } | null, srodek: V3[] = []) {
    const [x, y, z] = this.zl.sieciowe
    this.wtykRJ.visible = true
    this.wtykRJ.position.set(x, y, z - druk)
    const a: V3 = [x, y, z - druk - 3.2]
    const b: V3 = [x, y - 0.3, z - druk - 7]
    if (!kon) return this.kabelSieci.ustaw([a, b, [x - 1.5, 5, z - druk - 16], [x - 8, 0.4, z - druk - 28], [x - 24, 0.4, z - 46]])
    this.wtykRJ2.visible = true
    const oy = kon.obrY ?? 0
    const v: V3 = [Math.sin(oy), 0, Math.cos(oy)]
    const w = kon.wys ?? 0
    const q = (l: number): V3 => [kon.poz[0] + v[0] * l, kon.poz[1], kon.poz[2] + v[2] * l]
    this.wtykRJ2.position.set(...q(w))
    this.wtykRJ2.rotation.y = oy
    return this.kabelSieci.ustaw([a, b, ...srodek, q(w + 7), q(w + 3.2)])
  }
  usb(druk: number, dalej?: V3[]) {
    const [x, y, z] = this.zl.usb
    this.wtykUSB.visible = true
    this.wtykUSB.position.set(x, y, z - druk)
    return this.kabelUSB.ustaw([[x, y, z - druk - 3.8], [x, y - 0.3, z - druk - 8], ...(dalej ?? ([[x - 1.5, 2.5, z - druk - 18], [x - 8, 0.35, z - druk - 30], [x - 24, 0.35, z - 48]] as V3[]))])
  }
}
