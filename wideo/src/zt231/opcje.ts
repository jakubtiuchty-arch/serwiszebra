import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { V3 } from '../hc100/silnik'
import { Okna, type Ekran } from '../zd220/okna'
import { Kabel } from './dodatki'
import { ET_X, SCIANA, SZER, WALEK, boczna, plotno, prostokat, tekstura, tor, walec, zaokr, type Drukarka } from './model'

// Opcje i części pokazywane tylko w niektórych filmach serii: gilotyna i moduł odklejania (wg rysunków z instrukcji Zebry),
// etykieta RFID z chipem, kabel głowicy, antena Wi-Fi i zwykły monitor z oknem ustawień sterownika.

/** okno na monitorze: tytuł i wiersze [nazwa, wartość]; traf = podświetlony wiersz, znak = ikona po lewej (tak / uwaga) */
export type StanPC = { tyt: string; w: [string, string?][]; traf?: number; znak?: 'ok' | 'zle' | null }
export const PC = { w: 46, h: 27 } // wymiary ekranu monitora w cm

export class Opcje {
  // ── gilotyna
  gilotyna = new THREE.Group()
  /** osłona ostrza i śruba radełkowana: początek układu w miejscu zamocowania */
  oslona = new THREE.Group()
  sruba = new THREE.Group()
  noz = new THREE.Group()
  klejNoza: THREE.Mesh[] = []
  olej: THREE.MeshPhysicalMaterial
  // ── moduł odklejania
  odklejanie = new THREE.Group()
  /** klapka z wałkiem: obrót wokół dolnej osi, 0 = zamknięta, 1 = otwarta (obrót ustawia klapka()) */
  private klapa = new THREE.Group()
  walekOdkl = new THREE.Group()
  // ── RFID
  chipy: THREE.Mesh[] = []
  antena = new THREE.Group()
  fale: THREE.Mesh[] = []
  // ── reszta
  kabelGlowicy: Kabel
  wtykGl = new THREE.Group()
  antenaWifi = new THREE.Group()
  monitor = new THREE.Group()
  private ekranPC: THREE.MeshBasicMaterial
  private okna = new Map<string, THREE.Texture>()
  /** prawdziwe okna programów (zd220/okna.ts) */
  private oknaPC = new Okna()
  private pulpit?: THREE.Texture
  /** wstęgi o dowolnym kształcie (podkład zawijany w dół, etykieta na wałku): patrz wstega() */
  wstegi: THREE.Mesh[] = []
  /** klej na wałku dociskowym: patrz brudnyWalek() */
  klejWalka: THREE.Mesh[] = []

  constructor(private d: Drukarka) {
    const M = d.mat
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      r.add(s)
      return s
    }
    /** płyta o zarysie [x, y], od z do z + gr */
    const plyta = (pts: [number, number][], z: number, gr: number, mat: THREE.Material, r: THREE.Object3D, dziury: [number, number][][] = [], faza = 0.03) => {
      const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
      for (const q of dziury) s.holes.push(new THREE.Path(q.map(([x, y]) => new THREE.Vector2(x, y))))
      const m = siatka(new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, gr - 2 * faza), bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 2, curveSegments: 12 }), mat, r)
      m.position.z = z + faza
      return m
    }
    const czern = new THREE.MeshStandardMaterial({ color: '#08090A', roughness: 0.85 })
    const zlota = M.zloty

    // ═════ gilotyna ═════
    {
      const G = this.gilotyna
      const [XL, XP] = [-4.6, 9.75]
      // tylna płyta ze szczeliną i grzebieniem za ostrzem
      const zab: [number, number][][] = Array.from({ length: 23 }, (_, i) => prostokat(-3.4 + i * 0.55, 12.95, -3.4 + i * 0.55 + 0.13, 13.45, 0.05, 3))
      const otw = [-3.2, 2.55, 8.4].map((x) => prostokat(x - 0.16, 13.95, x + 0.16, 14.27, 0.159, 6))
      plyta(prostokat(XL, 1.6, XP, 14.6, 0.12), 19.12, 0.22, M.stal, G, [prostokat(-3.9, 11.95, 9.1, 12.7, 0.08), ...zab, ...otw])
      plyta(prostokat(-3.9, 12.6, 9.1, 13.8, 0.05), 19.06, 0.04, czern, G, [], 0)
      // korpus: wypukły przód, u góry łukowaty zjazd etykiet
      const PROF: [number, number, number?][] = [[19.36, 1.7], [22.55, 1.7, 0.25], [22.95, 4.4, 1], [22.8, 9.7, 1.2], [21.4, 11.35, 1.6], [19.95, 11.75, 0.2], [19.36, 11.75]]
      siatka(boczna(zaokr(PROF), XL + 0.3, XP - 0.3, 0.06), M.grafit, G)
      const BOK: [number, number, number?][] = [[19.34, 1.6], [22.65, 1.6, 0.3], [23.06, 4.4, 1], [22.92, 9.8, 1.3], [21.6, 11.75, 1.4], [20.0, 12.95, 0.5], [19.34, 12.95, 0.1]]
      for (const x of [XL, XP - 0.36]) siatka(boczna(zaokr(BOK), x, x + 0.36, 0.08), M.grafit, G)
      // siedem żeberek na zjeździe
      const zeb = (z: number) => 11.75 - 0.2 * Math.max(0, z - 20) ** 1.2 - 0.26 * Math.max(0, z - 21.2) ** 2.1
      for (let i = 0; i < 7; i++) {
        const x = -2.7 + i * 1.75
        const pts = Array.from({ length: 12 }, (_, j) => new THREE.Vector3(x + 0.12 * Math.sin((j / 11) * Math.PI), zeb(20.3 + j * 0.185) - 0.03, 20.3 + j * 0.185))
        siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.075, 8), czern, G, false)
      }
      // podłużna szczelina z przodu, łączenie niżej
      plyta(prostokat(-3.4, 8.35, 8.5, 8.85, 0.24), 22.6, 0.36, M.szaryM, G)
      plyta(prostokat(-3.2, 8.48, 8.3, 8.72, 0.115), 22.93, 0.05, czern, G, [], 0.01)
      siatka(boczna([[22.96, 4.72], [22.99, 4.72], [22.99, 4.66], [22.96, 4.66]], XL + 0.1, XP - 0.1, 0), czern, G, false)
      // śruba boczna
      siatka(walec(0.42, XP - 0.02, XP + 0.5, 7.6, 20.4, 20, 0.06), M.stal, G)
      siatka(walec(0.2, XP + 0.48, XP + 0.75, 7.6, 20.4, 16, 0.04), M.stal, G)
      // silnik z tyłu, z obejmą i pokrętłem do wysuwania ostrza
      const oz = (r: number, z0: number, z1: number, mat: THREE.Material) => {
        const g = new THREE.CylinderGeometry(r, r, z1 - z0, 40)
        g.rotateX(Math.PI / 2)
        g.translate(6.2, 5.2, (z0 + z1) / 2)
        return siatka(g, mat, G)
      }
      oz(1.25, 15.9, 19.1, M.szaryM)
      oz(1.32, 16.7, 17.2, M.jasny)
      oz(0.38, 14.9, 15.9, M.czarny)
      // ostrze: dolna krawędź prosta, górna w kształcie V
      G.add(this.noz)
      const nozMat = new THREE.MeshPhysicalMaterial({ color: '#C9CED2', metalness: 0.95, roughness: 0.22, clearcoat: 0.5 })
      plyta([[-3.95, 9.2], [9.15, 9.2], [9.15, 11.8], [2.6, 10.75], [-3.95, 11.8]], 19.4, 0.07, nozMat, this.noz, [], 0.012)
      // ścięta krawędź tnąca
      const kr = new THREE.MeshPhysicalMaterial({ color: '#F2F5F7', metalness: 0.9, roughness: 0.12 })
      for (const [x0, y0, x1, y1] of [[-3.95, 11.8, 2.6, 10.75], [2.6, 10.75, 9.15, 11.8]]) plyta([[x0, y0], [x1, y1], [x1, y1 - 0.16], [x0, y0 - 0.16]], 19.462, 0.02, kr, this.noz, [], 0)
      this.olej = new THREE.MeshPhysicalMaterial({ color: '#E9C46A', transparent: true, opacity: 0, roughness: 0.05, clearcoat: 1, depthWrite: false })
      plyta([[-3.95, 11.8], [2.6, 10.75], [9.15, 11.8], [9.15, 11.35], [2.6, 10.3], [-3.95, 11.35]], 19.484, 0.006, this.olej, this.noz, [], 0).castShadow = false
      // klej: nieregularne plamy na obu ostrzach
      const klej = new THREE.MeshPhysicalMaterial({ color: '#8C7A55', roughness: 0.35, clearcoat: 0.6, transparent: true, opacity: 0.92 })
      let z = 5
      const los = () => (z = (z * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 16; i++) {
        const x = -3.4 + (i / 15) * 12
        const yk = 10.75 + (1.05 * Math.abs(x - 2.6)) / 6.55
        const n = 14
        const r = 0.1 + 0.16 * los()
        const pts: [number, number][] = Array.from({ length: n }, (_, j) => {
          const a = (j / n) * Math.PI * 2
          const q = r * (0.7 + 0.6 * los())
          return [x + 1.7 * q * Math.cos(a), yk - 0.2 - 0.25 * los() + q * Math.sin(a)]
        })
        const m = plyta(pts, 19.48, 0.03, klej, this.noz, [], 0.008)
        m.castShadow = false
        m.userData.x = x
        this.klejNoza.push(m)
      }
      // osłona ostrza z uchem na śrubę i śruba radełkowana
      G.add(this.oslona, this.sruba)
      const OS = this.oslona
      siatka(boczna(zaokr([[19.36, 14.2], [19.5, 14.2], [19.62, 13.35, 0.2], [20.55, 12.75, 0.05], [20.5, 12.62, 0.05], [19.5, 13.2, 0.2], [19.36, 13.6]]), XL + 0.42, XP - 0.42, 0.03), M.ramaM, OS)
      siatka(boczna([[19.36, 13.6], [20.5, 12.68], [20.5, 11.9], [19.9, 11.9], [19.36, 12.3]], XL + 0.42, XL + 0.56, 0.02), M.ramaM, OS)
      plyta(prostokat(1.95, 13.5, 3.15, 14.45, 0.1), 19.5, 0.12, M.ramaM, OS)
      const ksz = new THREE.Shape()
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2
        const r = 0.4 + 0.035 * Math.sign(Math.sin(a * 14))
        if (i) ksz.lineTo(r * Math.cos(a), r * Math.sin(a))
        else ksz.moveTo(r, 0)
      }
      const gg = new THREE.ExtrudeGeometry(ksz, { depth: 0.75, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 })
      siatka(gg, M.czarny, this.sruba).position.z = 0.35
      const trz = new THREE.CylinderGeometry(0.16, 0.16, 1.1, 20)
      trz.rotateX(Math.PI / 2)
      siatka(trz, M.stal, this.sruba).position.z = -0.1
      d.g.add(G)
    }

    // ═════ moduł odklejania ═════
    {
      const O = this.odklejanie
      O.add(this.klapa)
      const K = new THREE.Group()
      K.position.set(0, -OSK[1], -OSK[0])
      this.klapa.position.set(0, OSK[1], OSK[0])
      this.klapa.add(K)
      const ciem = M.ramaM
      // nieruchome uchwyty po bokach
      for (const x of [-4.55, 9.3]) siatka(boczna(zaokr([[18.7, 5.9, 0.2], [20.2, 5.9, 0.3], [20.5, 8.2, 0.4], [19.5, 9.3, 0.4], [18.7, 9.3]]), x, x + 0.18, 0.03), M.stal, O)
      // policzki klapki, rynna i listwa
      for (const x of [-4.3, 9.05]) siatka(boczna(zaokr([[19.2, 6.8, 0.4], [21.5, 8.0, 0.5], [21.9, 9.8, 0.6], [21.1, 11.3, 0.4], [19.55, 11.2, 0.3], [19.1, 9.0, 0.3]]), x, x + 0.2, 0.04), ciem, K)
      siatka(boczna(zaokr([[19.5, 7.1], [21.6, 7.9, 0.5], [22.05, 9.1, 0.3], [21.9, 9.15], [21.45, 8.15, 0.5], [19.5, 7.4]]), -4.2, 9.15, 0.04), ciem, K)
      siatka(boczna(zaokr([[20.9, 11.35, 0.05], [21.75, 10.95, 0.05], [21.7, 10.8, 0.05], [20.85, 11.15, 0.05]]), -4.45, 9.4, 0.03), M.szaryM, K)
      // karbowany wałek z przodu
      const kar = new THREE.Group()
      K.add(kar)
      siatka(walec(0.78, -4.05, 9.0, 9.75, 20.75, 40), M.szaryM, kar)
      for (let i = 0; i < 44; i++) siatka(walec(0.94, -3.95 + i * 0.295, -3.95 + i * 0.295 + 0.17, 9.75, 20.75, 32, 0.05), ciem, kar, false)
      // gładki wałek dociskający podkład i cienki wałek ze sprężyną
      K.add(this.walekOdkl)
      this.walekOdkl.position.set(0, 10.05, 19.55)
      const W = new THREE.Group()
      W.position.set(0, -10.05, -19.55)
      this.walekOdkl.add(W)
      siatka(walec(0.52, -4.0, 9.0, 10.05, 19.55, 40), M.guma, W)
      siatka(walec(0.2, -4.4, 9.35, 10.05, 19.55, 16), M.stal, W)
      siatka(walec(0.2, -4.2, 9.2, 11.0, 20.35, 16), M.stal, K)
      for (let i = 0; i < 52; i++) siatka(walec(0.28, -3.9 + i * 0.248, -3.9 + i * 0.248 + 0.12, 11.0, 20.35, 18, 0.03), M.stal, K, false)
      // dźwignia zwalniająca: blacha z otworami i żółta końcówka
      siatka(boczna(zaokr([[20.5, 9.6, 0.2], [21.6, 9.6, 0.2], [21.5, 14.0], [20.7, 14.0]]), 9.28, 9.42, 0.02, [prostokat(20.95, 11.5, 21.25, 11.8, 0.14), prostokat(20.95, 12.6, 21.25, 12.9, 0.14)]), M.szaryM, K)
      siatka(boczna(zaokr([[20.35, 13.5, 0.25], [21.0, 13.35, 0.2], [22.1, 13.6, 0.3], [22.05, 14.9, 0.35], [20.4, 14.9, 0.35]]), 8.6, 10.0, 0.12), zlota, K)
      d.g.add(O)
    }

    // ═════ RFID ═════
    {
      const k = plotno(1000, 520)
      const c = k.getContext('2d')!
      c.strokeStyle = '#B8733A'
      c.lineWidth = 13
      c.lineJoin = 'round'
      // antena dipolowa: meandry po obu stronach pętli z chipem
      const ram = (zn: number) => {
        c.beginPath()
        c.moveTo(500 + zn * 46, 250)
        let x = 500 + zn * 100
        c.lineTo(x, 250)
        for (let i = 0; i < 5; i++) {
          c.lineTo(x, i % 2 ? 360 : 150)
          x += zn * 56
          c.lineTo(x, i % 2 ? 360 : 150)
        }
        c.lineTo(x, 255)
        c.lineTo(500 + zn * 462, 255)
        c.stroke()
        c.fillStyle = '#B8733A'
        c.fillRect(Math.min(500 + zn * 400, 500 + zn * 470), 160, 70, 190)
      }
      ram(1)
      ram(-1)
      c.beginPath()
      c.roundRect(430, 250, 140, 110, 20)
      c.stroke()
      c.fillStyle = '#14171A'
      c.fillRect(472, 222, 56, 56)
      c.fillStyle = '#F5B400'
      c.fillRect(484, 234, 32, 32)
      const t = tekstura(k)
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 4.8), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
        m.renderOrder = 6
        this.chipy.push(m)
        d.g.add(m)
      }
      // antena w drukarce: płytka pod torem etykiet, tuż za wałkiem
      const A = this.antena
      siatka(boczna(zaokr([[16.1, 11.32, 0.05], [13.2, 10.7, 0.05], [13.2, 10.5, 0.05], [16.1, 11.12, 0.05]]), -2.9, 5.6, 0.02), new THREE.MeshStandardMaterial({ color: '#1F5A43', roughness: 0.5 }), A)
      const zl = new THREE.MeshStandardMaterial({ color: '#C98A4B', metalness: 0.7, roughness: 0.35 })
      const po = (x: number, z: number): THREE.Vector3 => new THREE.Vector3(x, 10.74 + ((z - 13.2) * 0.62) / 2.9, z)
      const sl = [po(-2.4, 13.6), po(-2.4, 15.7), po(5.1, 15.7), po(5.1, 13.9), po(-1.8, 13.9), po(-1.8, 15.2), po(4.5, 15.2), po(4.5, 14.4), po(0, 14.4)]
      const cp = new THREE.CurvePath<THREE.Vector3>()
      for (let i = 0; i < sl.length - 1; i++) cp.add(new THREE.LineCurve3(sl[i], sl[i + 1]))
      siatka(new THREE.TubeGeometry(cp, 260, 0.055, 8), zl, A)
      d.g.add(A)
      for (let i = 0; i < 4; i++) {
        const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 90), new THREE.MeshBasicMaterial({ color: '#1E86C8', transparent: true, depthWrite: false, toneMapped: false }))
        m.renderOrder = 7
        this.fale.push(m)
        d.g.add(m)
      }
    }

    // ═════ kabel głowicy: płaski wtyk przy tylnej krawędzi głowicy i wiązka do ścianki ═════
    const kablowy = new THREE.MeshStandardMaterial({ color: '#1D2023', roughness: 0.55 })
    this.kabelGlowicy = new Kabel(0.3, kablowy, 80)
    {
      const W = this.wtykGl // początek układu: środek gniazda w głowicy; kabel wychodzi w −z
      const b = siatka(new RoundedBoxGeometry(2.6, 0.5, 0.9, 3, 0.08), new THREE.MeshPhysicalMaterial({ color: '#E9ECEE', roughness: 0.4, clearcoat: 0.3 }), W)
      b.position.z = -0.45
      const styk = new THREE.MeshStandardMaterial({ color: '#D9B25A', metalness: 0.8, roughness: 0.3 })
      for (let i = 0; i < 9; i++) siatka(new THREE.BoxGeometry(0.11, 0.3, 0.3), styk, W, false).position.set(-1.04 + i * 0.26, 0, 0.08)
      const o = siatka(new THREE.CylinderGeometry(0.34, 0.5, 0.6, 20), kablowy, W)
      o.rotation.x = -Math.PI / 2
      o.position.z = -1.1
    }

    // ═════ antena Wi-Fi: czarny pręt na przegubie, nakręcany na złącze ═════
    {
      const A = this.antenaWifi // początek układu w złączu, oś złącza w −z, pręt w górę
      const cyl = (r0: number, r1: number, h: number, m: THREE.Material, y: number, os: 'y' | 'z' = 'y') => {
        const s = siatka(new THREE.CylinderGeometry(r0, r1, h, 32), m, A)
        if (os === 'z') {
          s.rotation.x = -Math.PI / 2
          s.position.z = -y
        } else s.position.set(0, y, -1.55)
        return s
      }
      cyl(0.42, 0.42, 0.7, M.stal, 0.35, 'z')
      cyl(0.46, 0.46, 0.9, M.czarny, 1.15, 'z')
      cyl(0.36, 0.48, 9.2, M.czarny, 4.7)
      const k = siatka(new THREE.SphereGeometry(0.5, 24, 16), M.czarny, A)
      k.position.z = -1.55
    }

    // ═════ monitor ═════
    {
      const A = this.monitor // początek układu na blacie, ekran w stronę +z
      const ram = new THREE.MeshPhysicalMaterial({ color: '#1C1F22', roughness: 0.45, clearcoat: 0.2 })
      siatka(new RoundedBoxGeometry(PC.w + 1.4, PC.h + 1.4, 1.5, 4, 0.5), ram, A).position.set(0, 11 + PC.h / 2, 0)
      this.ekranPC = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
      const e = new THREE.Mesh(new THREE.PlaneGeometry(PC.w, PC.h), this.ekranPC)
      e.position.set(0, 11 + PC.h / 2, 0.77)
      A.add(e)
      siatka(new RoundedBoxGeometry(4.2, 14, 1.2, 3, 0.3), ram, A).position.set(0, 7.2, -1.3)
      siatka(new RoundedBoxGeometry(20, 0.8, 13, 3, 0.35), ram, A).position.set(0, 0.4, -0.5)
    }
    for (const g of [this.kabelGlowicy.m, this.wtykGl, this.antenaWifi, this.monitor]) d.g.add(g)

    // ═════ wstęgi i klej na wałku ═════
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BufferGeometry()
      const n = 160
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3))
      const I: number[] = []
      for (let j = 0; j < n - 1; j++) I.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2)
      g.setIndex(I)
      const m = siatka(g, new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.75, side: THREE.DoubleSide }), d.g)
      m.frustumCulled = false
      this.wstegi.push(m)
    }
    {
      const klej = new THREE.MeshPhysicalMaterial({ color: '#A8946A', roughness: 0.3, clearcoat: 0.8 })
      let z = 17
      const los = () => (z = (z * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 34; i++) {
        const x = -3.3 + (i / 33) * 12
        const a = los() * Math.PI * 2
        const m = siatka(new THREE.SphereGeometry(1, 14, 10), klej, d.walek, false)
        m.scale.set(0.14 + 0.3 * los(), 0.035, 0.08 + 0.13 * los())
        m.position.set(x - WALEK[0], 0.745 * Math.cos(a), 0.745 * Math.sin(a))
        m.rotation.x = a
        m.userData.x = x
        this.klejWalka.push(m)
      }
    }
    d.poZeruj.push(() => this.zeruj())
    this.zeruj()
  }

  zeruj() {
    for (const g of [this.gilotyna, this.odklejanie, this.antena, this.kabelGlowicy.m, this.wtykGl, this.antenaWifi, this.monitor, ...this.chipy, ...this.fale, ...this.wstegi, ...this.klejWalka]) g.visible = false
    this.gilotyna.position.set(0, 0, 0)
    this.odklejanie.position.set(0, 0, 0)
    this.oslona.position.set(0, 0, 0)
    this.oslona.rotation.set(0, 0, 0)
    this.sruba.position.set(2.55, 13.95, 19.6)
    this.sruba.rotation.set(0, 0, 0)
    this.noz.position.set(0, 0, 0)
    this.olej.opacity = 0
    this.klejNoza.forEach((m) => (m.visible = false))
    this.klapa.rotation.x = 0
    this.walekOdkl.rotation.x = 0
    this.monitor.position.set(0, 0, 0)
    this.monitor.rotation.set(0, 0, 0)
    this.antenaWifi.position.set(0, 0, 0)
    this.antenaWifi.rotation.set(0, 0, 0)
    this.wtykGl.rotation.set(0, 0, 0)
  }

  /**
   * Gilotyna zamiast przedniej osłony. noz 0 = schowany, 1 = w górze (przecina tor etykiet); srubaCm = o ile wykręcona,
   * oslonaCm = o ile osłona wysunięta w górę; klej = od którego x (cm) zostały plamy (null = czysto); olej 0..1
   */
  pokazGilotyne(o: { noz?: number; srubaCm?: number; oslonaCm?: number; klej?: number | null; olej?: number } = {}) {
    const { noz = 0, srubaCm = 0, oslonaCm = 0, klej = null, olej = 0 } = o
    this.gilotyna.visible = true
    this.d.czesci.przod.visible = false
    this.noz.position.y = 1.75 * noz
    this.sruba.position.z = 19.6 + srubaCm
    this.sruba.rotation.z = srubaCm * 9
    this.oslona.position.y = oslonaCm
    this.oslona.visible = oslonaCm < 60
    this.olej.opacity = 0.42 * olej
    this.klejNoza.forEach((m) => (m.visible = klej !== null && m.userData.x > klej))
  }
  /** moduł odklejania: klapka 0 = zamknięta, 1 = otwarta (opada do przodu); obr = obrót gładkiego wałka w radianach */
  pokazOdklejanie(klapka = 0, obr = 0) {
    this.odklejanie.visible = true
    this.klapa.rotation.x = 1.75 * klapka
    this.walekOdkl.rotation.x = obr
  }
  /** chip z anteną na etykiecie: środek, obroty jak w three.js, krycie */
  chip(i: number, poz: V3, rot: V3, kryc = 1, skala = 1) {
    const m = this.chipy[i]
    m.visible = kryc > 0.003
    m.position.set(...poz)
    m.rotation.set(...rot)
    m.scale.setScalar(skala)
    ;(m.material as THREE.MeshBasicMaterial).opacity = kryc
  }
  /** chip leżący na etykiecie w miejscu s toru (0 = krawędź odrywania, dodatnie = poza drukarką); ugiecie jak w d.etykiety; widać go przez wszystko */
  chipNaTorze(i: number, s: number, ugiecie = 1, kryc = 1) {
    const [z, y] = tor(s, ugiecie)
    const [z0, y0] = tor(s - 0.4, ugiecie)
    const [z1, y1] = tor(s + 0.4, ugiecie)
    this.chip(i, [ET_X + SZER / 2, y + 0.06, z], [-Math.PI / 2 - Math.atan2(y1 - y0, z1 - z0), 0, 0], kryc)
    ;(this.chipy[i].material as THREE.MeshBasicMaterial).depthTest = false
  }
  /** rozchodzące się kręgi fal radiowych wokół punktu; t = czas, n = ile okręgów, R = największy promień */
  falowanie(poz: V3, rot: V3, t: number, R: number, kolor: string, kryc = 1, n = 4) {
    this.fale.forEach((m, i) => {
      const f = (((t * 0.8 + i / n) % 1) + 1) % 1
      m.visible = i < n && kryc > 0.003
      m.position.set(...poz)
      m.rotation.set(...rot)
      m.scale.set(0.2 + R * f, 0.2 + R * f, 1 + 2 * f)
      const mt = m.material as THREE.MeshBasicMaterial
      mt.color.set(kolor)
      mt.opacity = kryc * Math.sin(Math.PI * Math.min(1, f * 1.02)) * 0.9
    })
  }
  /** kabel głowicy od jej tylnej krawędzi do ścianki; wysun = o ile cm wtyk wyszedł z gniazda */
  kabelGl(wysun = 0, luz = 0) {
    const g = this.d.glowica
    const p = g.localToWorld(new THREE.Vector3(2.4, 1.1, -0.9 - wysun))
    this.d.g.worldToLocal(p)
    this.wtykGl.visible = true
    this.wtykGl.position.copy(p)
    this.wtykGl.rotation.x = g.rotation.x
    const k = new THREE.Vector3(0, 0, -1.4).applyEuler(this.wtykGl.rotation).add(p)
    const dal = new THREE.Vector3(0, 0, -2.6).applyEuler(this.wtykGl.rotation).add(p)
    this.kabelGlowicy.ustaw([k.toArray() as V3, dal.toArray() as V3, [1.2, 15.4 - luz, 4.8], [-2.2, 16.4 - 0.6 * luz, 4.4], [SCIANA - 0.4, 16.6, 4.4]])
  }
  /** klej na wałku dociskowym: zostaje tam, gdzie x jest większe od podanego (null = czysto); plamy kręcą się razem z d.walek */
  brudnyWalek(x: number | null) {
    this.klejWalka.forEach((m) => (m.visible = x !== null && m.userData.x > x))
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
    const k = plotno(920, 540)
    const c = k.getContext('2d')!
    const g = c.createLinearGradient(0, 0, 920, 540)
    g.addColorStop(0, '#DCE6EB')
    g.addColorStop(1, '#AFC3CE')
    c.fillStyle = g
    c.fillRect(0, 0, 920, 540)
    return tekstura(k)
  }
  /** monitor stojący w miejscu poz, obrócony o obrY: prawdziwe okna programów (Ekran) albo rysowane okno ustawień (StanPC) */
  pokazMonitor(poz: V3, obrY: number, s: StanPC | Ekran) {
    this.monitor.visible = true
    this.monitor.position.set(...poz)
    this.monitor.rotation.y = obrY
    if ('warstwy' in s) {
      if (!this.oknaPC.g.parent) this.monitor.add(this.oknaPC.g)
      this.oknaPC.ustaw(s.warstwy)
      this.pulpit ??= this.tloPulpitu()
      if (this.ekranPC.map !== this.pulpit) {
        this.ekranPC.map = this.pulpit
        this.ekranPC.needsUpdate = true
      }
      return
    }
    if (this.oknaPC.g.parent) this.oknaPC.ustaw([])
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
/** oś klapki modułu odklejania [z, y] */
const OSK: [number, number] = [19.5, 7.6]

/** tor podkładu w trybie odklejania, od krawędzi odrywania (s = 0): w dół za klapkę i do przodu */
export const TOR_PODKLADU: [number, number][] = zaokr([[18.4, 12.32], [19.14, 12.26, 0.12], [19.02, 10.4, 1.2], [18.85, 8.2, 1.5], [18.95, 5.9, 1.6], [20.6, 4.6, 1.6], [24.5, 3.6]], 10)

/** zwykłe okno z listą ustawień na jasnym pulpicie; bez naśladowania konkretnego programu */
export const oknoPC = (s: StanPC) => {
  const k = plotno(1840, 1080)
  const c = k.getContext('2d')!
  const F = (w: number, r: number) => `${w} ${r}px InterHC, Inter, Arial, sans-serif`
  c.fillStyle = '#C9D6DC'
  c.fillRect(0, 0, 1840, 1080)
  c.shadowColor = 'rgba(20,35,45,.35)'
  c.shadowBlur = 60
  c.shadowOffsetY = 18
  c.fillStyle = '#FFFFFF'
  c.beginPath()
  c.roundRect(120, 90, 1600, 900, 26)
  c.fill()
  c.shadowColor = 'transparent'
  c.fillStyle = '#E7EDF0'
  c.beginPath()
  c.roundRect(120, 90, 1600, 128, [26, 26, 0, 0])
  c.fill()
  c.fillStyle = '#13202B'
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  c.font = F(700, 58)
  c.fillText(s.tyt, 178, 156)
  c.strokeStyle = '#6B7780'
  c.lineWidth = 7
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(1640, 136)
  c.lineTo(1676, 172)
  c.moveTo(1676, 136)
  c.lineTo(1640, 172)
  c.stroke()
  const h = Math.min(170, 720 / s.w.length)
  s.w.forEach(([n, v], i) => {
    const y = 258 + i * h
    const tr = s.traf === i
    c.fillStyle = tr ? '#FFD84D' : i % 2 ? '#FFFFFF' : '#F4F7F8'
    c.beginPath()
    c.roundRect(160, y, 1520, h - 14, 16)
    c.fill()
    let x = 204
    const my = y + (h - 14) / 2
    if (i === 0 && s.znak) {
      c.fillStyle = s.znak === 'ok' ? '#15994A' : '#F5B400'
      c.beginPath()
      if (s.znak === 'ok') c.arc(x + 34, my, 36, 0, 7)
      else {
        c.moveTo(x + 34, my - 40)
        c.lineTo(x + 78, my + 34)
        c.lineTo(x - 10, my + 34)
        c.closePath()
      }
      c.fill()
      c.strokeStyle = s.znak === 'ok' ? '#FFFFFF' : '#13202B'
      c.lineWidth = 9
      c.beginPath()
      if (s.znak === 'ok') {
        c.moveTo(x + 18, my + 2)
        c.lineTo(x + 30, my + 14)
        c.lineTo(x + 52, my - 14)
      } else {
        c.moveTo(x + 34, my - 14)
        c.lineTo(x + 34, my + 8)
        c.moveTo(x + 34, my + 23)
        c.lineTo(x + 34, my + 23.5)
      }
      c.stroke()
      x += 108
    }
    c.fillStyle = '#13202B'
    c.font = F(600, 56)
    c.fillText(n, x, my + 2)
    if (v !== undefined) {
      c.textAlign = 'right'
      c.font = F(750, 60)
      c.fillText(v, 1636, my + 2)
      c.textAlign = 'left'
    }
  })
  return tekstura(k)
}
