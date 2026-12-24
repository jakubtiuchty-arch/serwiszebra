import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { plotno, tekstura } from '../zt231/model'

// Rzeczy z filmu porównawczego ZD220/ZD230, na które nakleja się etykiety: paczka, belka regału i laptop, oraz same etykiety.
// Wymiary w cm. Dane na etykietach są przykładowe.

const F = (c: CanvasRenderingContext2D, w: number, px: number) => (c.font = `${w} ${px}px InterHC, Inter, Arial, sans-serif`)
/** kod kreskowy o stałym układzie kresek; ziarno zmienia układ */
const kod = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ziarno: number, n = 60) => {
  let l = ziarno
  const los = () => (l = (l * 16807) % 2147483647) / 2147483647
  const K = Array.from({ length: n * 2 - 1 }, () => 1 + Math.floor(los() * 3))
  const j = w / K.reduce((a, b) => a + b, 0)
  K.forEach((v, i) => {
    if (i % 2 === 0) c.fillRect(x, y, v * j, h)
    x += v * j
  })
}
const etykieta = (w: number, h: number, r: number, rys: (c: CanvasRenderingContext2D, W: number, H: number, u: number) => void) => {
  const u = 100 // px na cm
  const k = plotno(w * u, h * u)
  const c = k.getContext('2d')!
  c.beginPath()
  c.roundRect(0, 0, w * u, h * u, r * u)
  c.fillStyle = '#FDFDFB'
  c.fill()
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  rys(c, w * u, h * u, u)
  // mipmapy i filtr anizotropowy: drobny tekst z daleka zostaje gładki
  const t = tekstura(k)
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.anisotropy = 16
  t.needsUpdate = true
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.62, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  m.castShadow = false
  m.receiveShadow = true
  return m
}

export class Rekwizyty {
  g = new THREE.Group()
  /** paczka 32 × 20 × 24 (środek podstawy w początku układu, przód ku +z) */
  paczka = new THREE.Group()
  /** drugi, mniejszy karton: towar */
  towar = new THREE.Group()
  regal = new THREE.Group()
  laptop = new THREE.Group()
  /** środek pokrywy laptopa i jej pochylenie */
  readonly POKR: { p: V3; rx: number }
  /** etykieta kurierska 10 × 15 i trzy etykiety z taśmą barwiącą */
  kurier: THREE.Mesh
  eTowar: THREE.Mesh
  eRegal: THREE.Mesh
  eSprzet: THREE.Mesh
  /** gumka do ścierania 5 × 1,3 × 2,1 (spód w początku układu) */
  gumka = new THREE.Group()

  constructor() {
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0]) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = s.receiveShadow = true
      s.position.set(...p)
      r.add(s)
      return s
    }
    // ── karton: drobne prążki tektury, taśma pakowa na szwie
    const kt = plotno(1024, 1024)
    {
      const c = kt.getContext('2d')!
      c.fillStyle = '#C79B69'
      c.fillRect(0, 0, 1024, 1024)
      let l = 9
      const los = () => (l = (l * 16807) % 2147483647) / 2147483647
      // gładki papier pakowy: drobne włókna w różnych kierunkach, bez słojów
      for (let i = 0; i < 5200; i++) {
        const [x, y, d, w] = [los() * 1024, los() * 1024, 3 + 9 * los(), los() * Math.PI]
        c.strokeStyle = `rgba(${los() > 0.45 ? '92,60,28' : '255,236,208'},${0.05 + 0.09 * los()})`
        c.lineWidth = 0.8 + 0.7 * los()
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + d * Math.cos(w), y + d * Math.sin(w))
        c.stroke()
      }
    }
    const tek = new THREE.MeshStandardMaterial({ map: tekstura(kt), roughness: 0.92 })
    const tasma = new THREE.MeshPhysicalMaterial({ color: '#E2C08C', roughness: 0.28, clearcoat: 0.5, transparent: true, opacity: 0.82 })
    const szew = new THREE.MeshStandardMaterial({ color: '#6B4A28', roughness: 1 })
    const karton = (r: THREE.Group, w: number, h: number, d: number) => {
      siatka(new RoundedBoxGeometry(w, h, d, 3, 0.22), tek, r, [0, h / 2, 0])
      siatka(new THREE.BoxGeometry(w - 0.3, 0.03, 0.12), szew, r, [0, h + 0.002, 0])
      siatka(new THREE.BoxGeometry(w + 0.05, 0.03, 5), tasma, r, [0, h + 0.012, 0])
      for (const s of [-1, 1]) siatka(new THREE.BoxGeometry(0.03, 5.5, 5), tasma, r, [s * (w / 2 + 0.012), h - 2.75, 0])
    }
    karton(this.paczka, 32, 20, 24)
    karton(this.towar, 28, 19, 21)
    // ── regał: dwa słupy, belka z przodu, półka i karton na niej
    {
      const bel = new THREE.MeshPhysicalMaterial({ color: '#E8741F', roughness: 0.42, clearcoat: 0.25 })
      const slup = new THREE.MeshPhysicalMaterial({ color: '#2B5C9A', roughness: 0.42, clearcoat: 0.25 })
      const otw = new THREE.MeshStandardMaterial({ color: '#10243F', roughness: 0.9 })
      const R = this.regal
      for (const s of [-1, 1]) {
        siatka(new RoundedBoxGeometry(4.6, 34, 4.6, 2, 0.25), slup, R, [s * 15.4, 17, 0])
        for (let i = 0; i < 6; i++) siatka(new RoundedBoxGeometry(1.1, 2.4, 0.1, 2, 0.05), otw, R, [s * 15.4, 3.4 + i * 5.4, 2.3])
      }
      siatka(new RoundedBoxGeometry(26.4, 8.4, 3.4, 2, 0.3), bel, R, [0, 9.4, 0.9])
      siatka(new RoundedBoxGeometry(26.2, 1, 17, 2, 0.2), new THREE.MeshStandardMaterial({ color: '#AEB7BD', roughness: 0.5, metalness: 0.4 }), R, [0, 13.5, -7.4])
      const g = new THREE.Group()
      karton(g, 21, 14, 14)
      g.position.set(0, 14, -8)
      R.add(g)
    }
    // ── laptop widziany od strony pokrywy
    {
      const alu = new THREE.MeshPhysicalMaterial({ color: '#4B535B', roughness: 0.42, metalness: 0.45, clearcoat: 0.2 })
      const czar = new THREE.MeshStandardMaterial({ color: '#1A1C1F', roughness: 0.6 })
      const L = this.laptop
      siatka(new RoundedBoxGeometry(32, 1.5, 21, 4, 0.55), alu, L, [0, 0.95, -10.5])
      const osie = new THREE.Group()
      osie.position.set(0, 1.6, 0)
      const rx = -0.2
      osie.rotation.x = rx
      L.add(osie)
      siatka(new RoundedBoxGeometry(32, 21, 0.75, 4, 0.34), alu, osie, [0, 10.6, 0])
      siatka(new THREE.BoxGeometry(30.4, 19, 0.02), czar, osie, [0, 10.7, -0.39])
      this.POKR = { p: [0, 1.6 + 10.6 * Math.cos(rx) - 0.385 * Math.sin(rx), 10.6 * Math.sin(rx) + 0.385 * Math.cos(rx)], rx }
    }

    {
      siatka(new RoundedBoxGeometry(3.1, 1.35, 2.2, 5, 0.3), new THREE.MeshStandardMaterial({ color: '#E2574C', roughness: 0.85 }), this.gumka, [-1.0, 0.68, 0])
      siatka(new RoundedBoxGeometry(2.6, 1.37, 2.22, 5, 0.3), new THREE.MeshStandardMaterial({ color: '#2F5FA8', roughness: 0.85 }), this.gumka, [1.4, 0.68, 0])
    }
    // ── etykiety
    this.kurier = etykieta(10, 15, 0.2, (c, W, H, u) => {
      const m = 0.55 * u
      c.lineWidth = 5
      c.strokeStyle = '#15171A'
      const lin = (y: number) => c.fillRect(m, y, W - 2 * m, 5)
      F(c, 800, 0.72 * u)
      c.fillText('PRZESYŁKA', m, 1.25 * u)
      F(c, 600, 0.36 * u)
      c.textAlign = 'right'
      c.fillText('1 / 1   ·   3,2 kg', W - m, 1.22 * u)
      c.textAlign = 'left'
      lin(1.65 * u)
      F(c, 600, 0.32 * u)
      c.fillText('NADAWCA', m, 2.25 * u)
      F(c, 550, 0.4 * u)
      c.fillText('Magazyn Przykładowy, Wrocław', m, 2.8 * u)
      lin(3.2 * u)
      F(c, 600, 0.32 * u)
      c.fillText('ODBIORCA', m, 3.8 * u)
      F(c, 800, 0.62 * u)
      c.fillText('Firma Przykładowa', m, 4.6 * u)
      F(c, 600, 0.52 * u)
      c.fillText('ul. Przykładowa 12', m, 5.35 * u)
      F(c, 800, 0.66 * u)
      c.fillText('00-001 Warszawa', m, 6.2 * u)
      lin(6.65 * u)
      F(c, 800, 1.5 * u)
      c.fillText('WAW 12', m, 8.35 * u)
      lin(8.85 * u)
      kod(c, m, 9.3 * u, W - 2 * m, 4 * u, 77, 62)
      F(c, 600, 0.42 * u)
      c.textAlign = 'center'
      c.fillText('0041 2231 0098 7755 21', W / 2, H - 0.75 * u)
    })
    this.eTowar = etykieta(11, 7, 0.25, (c, W, H, u) => {
      const m = 0.6 * u
      F(c, 800, 0.85 * u)
      c.fillText('Śruby M8 × 40', m, 1.45 * u)
      F(c, 600, 0.46 * u)
      c.fillText('200 szt.  ·  stal nierdzewna', m, 2.2 * u)
      kod(c, m, 2.75 * u, W - 2 * m, 2.75 * u, 31, 44)
      F(c, 600, 0.5 * u)
      c.textAlign = 'center'
      c.fillText('5 901234 123457', W / 2, H - 0.62 * u)
    })
    this.eRegal = etykieta(16, 6, 0.25, (c, W, H, u) => {
      F(c, 800, 2.3 * u)
      c.fillText('A12-04', 0.6 * u, 2.65 * u)
      kod(c, 0.7 * u, 3.4 * u, W - 1.4 * u, H - 4.05 * u, 53, 44)
    })
    this.eSprzet = etykieta(12, 6.4, 0.3, (c, W, H, u) => {
      const m = 0.6 * u
      F(c, 600, 0.6 * u)
      c.fillText('Środek trwały', m, 1.25 * u)
      F(c, 800, 1.15 * u)
      c.fillText('Nr 00417', m, 2.6 * u)
      kod(c, m, 3.15 * u, W - 2 * m, H - 3.8 * u, 19, 40)
    })
    this.g.add(this.paczka, this.towar, this.regal, this.laptop, this.gumka, this.kurier, this.eTowar, this.eRegal, this.eSprzet)
    this.zeruj()
  }
  zeruj() {
    for (const o of this.g.children) {
      o.visible = false
      o.position.set(0, 0, 0)
      o.rotation.set(0, 0, 0)
      o.scale.setScalar(1)
    }
  }
}
