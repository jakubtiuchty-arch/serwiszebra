import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import type { Bryla, P2, V3 } from './skorupa'
import { QR } from './qr'

// Wnętrze ZD220/ZD230: rama klapy z głowicą (d), wózek taśmy barwiącej (t), pulpit z wałkiem i czujnikiem, komora rolki, uchwyty
// rolki i tył ze złączami. Wymiary w milimetrach rysunku (zr od czoła, y nad blatem, x od osi): z rysunku otwartej drukarki,
// a położenie w poprzek ze zdjęć producenta po dopasowaniu kamery.

/** stałe części wspólnych: oś wałka [zr, y], promień; oś piasty uchwytów; oś wózka taśmy i jego kąt otwarcia */
export const WN = {
  d: { wal: [20.6, 70.6] as P2, walX: [-57, 57] as P2, zebX: -66.7, piasta: [140.6, 90.1] as P2, szcz: { zr: [39.6, 44.6] as P2, x: [-63, 15] as P2 }, czuj: 2.5, pul: [28.5, 60] as P2, hw: 81.2, wanna: { o: [140.6, 82.4] as P2, r: 68.5 }, prow: 43 },
  t: { wal: [34.5, 71] as P2, walX: [-55, 54] as P2, zebX: -74, piasta: [193.2, 94.5] as P2, szcz: { zr: [63.4, 68.6] as P2, x: [-72, 12] as P2 }, czuj: 0.5, pul: [42.5, 98] as P2, hw: 92, wanna: { o: [193.2, 86.8] as P2, r: 68.5 }, prow: 17 },
}
export const RW = 6.4
export const WOZ = { o: [209.4, 104.6] as P2, kat: 83.4 }
/** trzpienie w układzie otwartego wózka: górny odbiorczy i dolny podający */
export const TRZP = { gora: [234.9, 280.8] as P2, dol: [220.1, 224.4] as P2 }

export type Mat = { obud: THREE.Material; czarny: THREE.Material; zolty: THREE.Material }
export type Wnetrze = {
  prowL: THREE.Group
  prowP: THREE.Group
  czujnik: THREE.Group
  wal: THREE.Group
  wozek: THREE.Group | null
  trzpienie: THREE.Group[]
  pas: THREE.Object3D
  glowicaM: THREE.MeshStandardMaterial[]
  /** czarne tło szczeliny wylotowej w klapie */
  tlo: THREE.Mesh[]
}

type Pkt = [number, number, number?]
/** odwrotność Z: z modelu (cm) na odległość od czoła (mm) */
const OPISzc = (Z: (zr: number) => number, z: number) => (Z(0) - z) * 10
export const wnetrze = (b: Bryla, typ: 'd' | 't', K: THREE.Group, B: THREE.Group, G: THREE.Group, m: Mat, eth: boolean, nazwa: string, opc: { okno?: { zr: P2; x: number }; bezZlaczy?: boolean; /** t: o ile mm szersza połowa szczeliny wylotowej */ sx?: number; /** t: false = język klapy buduje model */ jezyk?: false; /** o ile mm niżej pod szew sięga czarny pas za szczeliną podziału */ pasDol?: number } = {}): Wnetrze => {
  const sx = opc.sx ?? 0
  const pd = opc.pasDol ?? 0
  const N = WN[typ]
  const { Z, S, O } = b
  const siatka = (g: THREE.BufferGeometry, mt: THREE.Material | THREE.Material[], r: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, mt)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const mat = (color: string, roughness = 0.5, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...o })
  const pol = mat('#17191C', typ === 'd' ? 0.22 : 0.44, { clearcoat: typ === 'd' ? 0.9 : 0.18, clearcoatRoughness: typ === 'd' ? 0.16 : 0.3 }) // gładkie tworzywo wewnątrz
  const rama = mat('#1F2327', 0.34, { clearcoat: 0.55, clearcoatRoughness: 0.2 })
  const zebM = mat('#2E3339', 0.22, { clearcoat: 1, clearcoatRoughness: 0.1 })
  const ciem = mat('#15171A', 0.45, { clearcoat: 0.2, clearcoatRoughness: 0.4 })
  const guma = mat('#0C0D0E', 0.86, { specularIntensity: 0.35 })
  const stal = mat('#C9CDD1', 0.28, { metalness: 0.95 })
  const zol = mat('#F2A300', 0.32, { clearcoat: 0.7, clearcoatRoughness: 0.18 })
  const czern = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })

  /** wycisk profilu [zr, y, promień] między x0 i x1 (mm) */
  const pl = (P: Pkt[], x0: number, x1: number, mt: THREE.Material, r: THREE.Object3D, faza = 0.4, dz: Pkt[][] = [], kat = 0.35) => {
    const k = (Q: Pkt[]) => zaokr(Q.map(([a, y, p]) => [Z(a), y / 10, (p ?? 0) / 10] as [number, number, number]), 7)
    return siatka(boczna(k(P), x0 / 10, x1 / 10, faza / 10, dz.map(k), kat), mt, r)
  }
  const kostka = (x0: number, x1: number, zr0: number, zr1: number, y0: number, y1: number, mt: THREE.Material, r: THREE.Object3D, faza = 0.4) => pl([[zr0, y0], [zr1, y0], [zr1, y1], [zr0, y1]], x0, x1, mt, r, faza)
  const wal = (rr: number, x0: number, x1: number, zr: number, y: number, mt: THREE.Material, r: THREE.Object3D, seg = 40, faza = 0.4) => siatka(walec(rr / 10, x0 / 10, x1 / 10, y / 10, Z(zr), seg, faza / 10), mt, r)
  /** płyta w płaszczyźnie podziału: obrys i dziury w [x, zr, promień]; dy = odległość od szwu, gr = grubość w stronę dy */
  const wSzwie = (P: Pkt[], dz: Pkt[][], dy: number, gr: number, mt: THREE.Material, r: THREE.Object3D) => {
    const s = new THREE.Shape(zaokr(P, 6).map(([x, z]) => new THREE.Vector2(x, z)))
    for (const d of dz) s.holes.push(new THREE.Path(zaokr(d, 6).map(([x, z]) => new THREE.Vector2(x, z))))
    const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 4 }).toNonIndexed()
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) / 10, (S(p.getY(i)) + dy + gr * p.getZ(i)) / 10, Z(p.getY(i)))
    g.deleteAttribute('normal')
    const w = toCreasedNormals(g, 0.4)
    return siatka(gr < 0 ? odwroc(w) : w, mt, r)
  }
  const odwroc = (g: THREE.BufferGeometry) => {
    const q = g.index ? g.toNonIndexed() : g
    for (const n of Object.keys(q.attributes)) {
      const a = q.attributes[n] as THREE.BufferAttribute
      const k = a.itemSize
      const t = a.array as Float32Array
      for (let i = 0; i < a.count; i += 3) for (let j = 0; j < k; j++) [t[(i + 1) * k + j], t[(i + 2) * k + j]] = [t[(i + 2) * k + j], t[(i + 1) * k + j]]
      if (n === 'normal') for (let i = 0; i < t.length; i++) t[i] = -t[i]
    }
    return q
  }
  /** wnęka: ściany o profilu P (łamana otwarta) na szerokość x0…x1 i dwa boki */
  const wneka = (P: P2[], x0: number, x1: number, mt: THREE.Material, r: THREE.Object3D, boki = true, wGore = false, kat = 0.5) => {
    const p: number[] = []
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, c] = [P[i], P[i + 1]]
      const A: V3 = [x0 / 10, a[1] / 10, Z(a[0])]
      const D: V3 = [x1 / 10, a[1] / 10, Z(a[0])]
      const E: V3 = [x0 / 10, c[1] / 10, Z(c[0])]
      const F: V3 = [x1 / 10, c[1] / 10, Z(c[0])]
      p.push(...A, ...E, ...F, ...A, ...F, ...D)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    const w = toCreasedNormals(g, kat)
    siatka(wGore ? odwroc(w) : w, mt, r)
    if (boki)
      for (const x of [x0, x1]) {
        const s = new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, y]) => new THREE.Vector2(-Z(a), y / 10))))
        s.rotateY(Math.PI / 2)
        s.translate(x / 10, 0, 0)
        siatka(x === x1 ? odwroc(s) : s, mt, r)
      }
  }
  const luk = (o: P2, r: number, a0: number, a1: number, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)] })
  /** napis lub rysunek na płaszczyźnie: środek, szerokość, wysokość w mm, obrót */
  const tabl = (k: HTMLCanvasElement, w: number, h: number, mt?: Partial<THREE.MeshPhysicalMaterialParameters>) => new THREE.Mesh(new THREE.PlaneGeometry(w / 10, h / 10), new THREE.MeshPhysicalMaterial({ map: tekstura(k), roughness: 0.55, side: THREE.DoubleSide, ...mt }))

  // ───────── głowica: srebrna krawędź z linią grzejną, ceramika z miedzianym wzorem, ciemna linia i złącza na końcach
  const glowicaM: THREE.MeshStandardMaterial[] = []
  const tlo: THREE.Mesh[] = []
  /** rysunek w układzie: x od lewej (mm), w dół od krawędzi z linią grzejną; szer × wys w mm */
  const rysGlow = (szer: number, wys: number) => {
    const q = 12
    const k = plotno(szer * q, wys * q)
    const c = k.getContext('2d')!
    c.scale(q, q)
    const krotka = wys < 12 // t: dolną część płytki zakrywa osłona
    const [a0, a1, a2, a3] = krotka ? [1.6, 4.2, 5.3, 6.8] : [6.4, 10.8, 11.8, 14]
    c.fillStyle = '#EAE6DB'
    c.fillRect(0, 0, szer, wys)
    // szklana krawędź: jasna linia, dalej szarofioletowe szkliwo
    const gr = c.createLinearGradient(0, 0, 0, a0)
    gr.addColorStop(0, '#D8DDE2')
    gr.addColorStop(krotka ? 0.45 : 0.12, '#F6F8F9')
    gr.addColorStop(krotka ? 0.6 : 0.2, '#6F747C')
    gr.addColorStop(1, '#9A9CA5')
    c.fillStyle = gr
    c.fillRect(0, 0, szer, a0)
    c.fillStyle = '#6B4A2C' // linia elementów grzejnych
    c.fillRect(7, a0 - 0.2, szer - 14, 0.42)
    // miedziane ścieżki z jasnymi klinami przerw
    c.fillStyle = krotka ? '#D9C096' : '#D9A877'
    c.fillRect(5, a0 + 0.22, szer - 10, a1 - a0)
    c.strokeStyle = 'rgba(120,72,34,.35)'
    c.lineWidth = 0.1
    for (let x = 5.6; x < szer - 5; x += 0.8) { c.beginPath(); c.moveTo(x, a0 + 0.3); c.lineTo(x - 0.5, a1); c.stroke() }
    c.fillStyle = '#F1EDE3'
    const nw = krotka ? 16 : 13
    for (let i = 0; i < nw; i++) {
      const x = 9 + (i * (szer - 18)) / (nw - 1)
      c.beginPath()
      c.moveTo(x - 1.9, a1 + 0.3)
      c.lineTo(x + 1.3, a0 + 0.5)
      c.lineTo(x + 1.5, a1 + 0.3)
      c.fill()
    }
    c.fillStyle = '#23262A' // zalewa układów sterujących
    c.beginPath()
    c.roundRect(krotka ? 6 : 8.5, a2, szer - (krotka ? 12 : 17), a3 - a2, (a3 - a2) / 2)
    c.fill()
    c.fillStyle = 'rgba(255,255,255,.2)'
    c.fillRect(10, a2 + 0.35, szer - 20, 0.35)
    if (!krotka) {
      c.fillStyle = '#A9A69C'
      for (let x = 1.4; x < 24; x += 1.15) for (const x1 of [x, szer - x]) c.fillRect(x1 - 0.25, wys - 3.4, 0.5, 3.4)
    }
    return k
  }
  const plytaGlow = (szer: number, wys: number) => {
    const gm = new THREE.MeshPhysicalMaterial({ map: tekstura(rysGlow(szer, wys)), roughness: 0.28, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.15, side: THREE.DoubleSide, emissive: new THREE.Color('#FF4A12'), emissiveIntensity: 0 })
    glowicaM.push(gm)
    return new THREE.Mesh(new THREE.PlaneGeometry(szer / 10, wys / 10), gm)
  }

  // ───────── klapa od spodu
  if (typ === 'd') {
    const h = 57
    const [px0, px1] = [-63, 62.5] // kieszeń głowicy
    wSzwie(
      [[-80.4, 8.4], [-84.6, 23.2], [-84.6, 200], [-83, 206], [83, 206], [84.6, 200], [84.6, 23.2], [80.4, 8.4], [h, 8.4], [h, 9.4], [px1, 9.4], [px1, 39, 1], [28, 39, 1], [28, 31.8, 1], [-34, 31.8, 1], [-34, 39, 1], [px0, 39, 1], [px0, 9.4], [-h, 9.4], [-h, 8.4]],
      [[[-70.9, 53, 2], [-70.9, 198, 3], [70.4, 198, 3], [70.4, 53, 2]], [[-73.5, 12, 1], [-73.5, 27, 1], [-67.2, 27, 1], [-67.2, 12, 1]], [[67.2, 12, 1], [67.2, 27, 1], [73.5, 27, 1], [73.5, 12, 1]]],
      0.35, 1.6, rama, K)
    // listwa między głowicą a komorą: dwa załamania
    for (const [a, w, hh] of [[42.2, 88, 0.7], [46.4, 141, 0.5], [51.8, 141, 0.7]] as V3[]) wSzwie([[-w / 2, a - 0.5], [-w / 2, a + 0.5], [w / 2, a + 0.5], [w / 2, a - 0.5]], [], 0.35, -hh, rama, K)
    // czarna kieszeń i gniazda, tło szczeliny wylotowej
    {
      const q = siatka(new THREE.PlaneGeometry(11.7, 0.52), czern, K, false)
      q.position.set(0, 7.59, Z(8.1))
      tlo.push(q)
    }
    wneka([[10, 74.6], [10, 97], [40, 97], [40, 75.6]], px0, px1, czern, K)
    for (const x of [-73.8, 66.9]) wneka([[11.5, 74.8], [11.5, 88], [27.4, 88], [27.4, 75.2]], x, x + 6.9, czern, K)
    // komora rolki w klapie
    const gd: P2[] = []
    b.go.forEach((q, i) => {
      const [p0, p1] = [b.go[Math.max(0, i - 1)].o, b.go[Math.min(b.go.length - 1, i + 1)].o]
      const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1])
      const pk: P2 = [q.o[0] + ((p1[1] - p0[1]) / l) * 3.6, q.o[1] - ((p1[0] - p0[0]) / l) * 3.6]
      if (pk[0] > 54 && pk[1] > 100) gd.push(pk)
    })
    const kom: P2[] = [[53, S(53) + 1], [53, gd[0][1] - 2], ...gd, [203, 96], [198, S(198) + 1]]
    if (!opc.okno) wneka(kom, -70.9, 70.4, pol, K)
    else {
      // okno w klapie: sufit komory ma otwór, zostają pasy po bokach
      const { zr: [o0, o1], x: ox } = opc.okno
      const i0 = kom.findIndex((q, i) => i > 1 && q[0] >= o0)
      const i1 = kom.findIndex((q, i) => i > i0 && q[0] >= o1)
      wneka(kom.slice(0, i0 + 1), -70.9, 70.4, pol, K, false)
      wneka(kom.slice(i1), -70.9, 70.4, pol, K, false)
      for (const [a, c] of [[-70.9, -ox], [ox, 70.4]]) wneka(kom.slice(i0, i1 + 1), a, c, pol, K, false)
      for (const x of [-70.9, 70.4]) {
        const s = new THREE.ShapeGeometry(new THREE.Shape(kom.map(([a, y]) => new THREE.Vector2(-Z(a), y / 10))))
        s.rotateY(Math.PI / 2)
        s.translate(x / 10, 0, 0)
        siatka(x > 0 ? odwroc(s) : s, pol, K)
      }
    }
    // głowica: płyta 2 mm w głębi, linia grzejna dokładnie nad osią wałka
    const y0 = N.wal[1] + RW + 0.35
    const g = plytaGlow(119, 21)
    g.position.set(-0.15, y0 / 10, Z(N.wal[0] - 6.4 + 10.5))
    g.rotation.set(Math.PI / 2, 0, 0)
    K.add(g)
    kostka(-59.6, 59.3, 14.3, 35, y0 + 0.1, y0 + 8, mat('#3C4147', 0.4, { metalness: 0.6 }), K, 0.3)
    // złącza z pinami na końcach
    for (const x of [-58.5, 33.5]) {
      kostka(x, x + 24.5, 35.6, 38.8, y0 - 0.2, y0 + 6, mat('#B5651F', 0.5), K, 0.3)
      for (let i = 0; i < 13; i++) kostka(x + 1 + i * 1.8, x + 1.9 + i * 1.8, 34.8, 38.9, y0 - 0.8, y0 + 0.5, mat('#E08A34', 0.4), K, 0.1)
    }
    // górny czujnik przerwy w środku listwy
    for (const [r, mt, d] of [[2.7, ciem, 0.25], [1.5, czern, 0.45]] as [number, THREE.Material, number][]) {
      const c = siatka(new THREE.CircleGeometry(r / 10, 28), mt, K, false)
      c.position.set(0.25, (S(41) + 0.35 - d) / 10, Z(41))
      c.rotation.x = Math.PI / 2
    }
    for (const [x, zr] of [[-79.5, 30], [77, 30], [-78.4, 176], [76.2, 176]]) {
      const c = siatka(new THREE.CircleGeometry(0.3, 28), czern, K, false)
      c.position.set(x / 10, (S(zr) + 0.2) / 10, Z(zr))
      c.rotation.x = Math.PI / 2
    }
    // haki zatrzasku skierowane w dół
    for (const x of [-79.4, 76.4]) pl([[34.4, S(36) + 2], [34.4, 66.5], [32.2, 65.4], [34.6, 60.4], [38, 59.6], [40.2, 63], [40.2, S(40) + 2]], x - 1.7, x + 1.7, mat('#4B5056', 0.45), K, 0.3)
  } else {
    const wk = b.K.geometria(1.75)
    wk.clearGroups()
    // powłoka wewnętrzna: ta sama bryła, 3–4 mm w głąb
    const p = wk.attributes.position as THREE.BufferAttribute
    const [cy, cz] = [9.2, Z(140)]
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.958, cy + (p.getY(i) - cy) * (p.getY(i) > cy ? 0.955 : 1), cz + (p.getZ(i) - cz) * 0.968)
    siatka(wk, pol, K)
    // krawędź klapy
    const X = 97
    wSzwie([[-91.2, 20], [-96.8, 34.4], [-X, 246], [X, 246], [96.8, 34.4], [91.2, 20]], [[[-87.4, 23.8], [-93, 37], [-93, 240], [93, 240], [93, 37], [87.4, 23.8]]], 0.3, 1.4, mat('#1F2327', 0.62, { specularIntensity: 0.5 }), K)
    // język klapy zasłania wycięcie w podstawie
    if (opc.jezyk !== false) pl([[19.55, 74.2], [20.2, 65], [22.6, 65.2], [23.4, 75]], -56.6 - sx, 56.6 + sx, m.obud, K, 0.4)
    {
      const q = siatka(new THREE.PlaneGeometry(11.7 + sx / 5, 1.2), czern, K, false)
      q.position.set(0, 6.78, Z(23.8))
      const q2 = siatka(new THREE.PlaneGeometry(11.72 + sx / 5, 0.22), czern, K, false)
      q2.position.set(0, 6.38, Z(20.55))
      tlo.push(q, q2)
      for (const x of [-5.76 - sx / 10, 5.76 + sx / 10]) {
        const s = siatka(new THREE.PlaneGeometry(0.2, 1.1), czern, K, false)
        s.position.set(x, 6.85, Z(20.5))
        tlo.push(s)
      }
    }
    // wewnętrzne końce zatrzasków
    for (const zn of [-1, 1] as const) {
      kostka(zn > 0 ? 86.4 : -92.8, zn > 0 ? 92.8 : -86.4, 58, 66, 86, 97, zol, K, 0.6)
      kostka(zn > 0 ? 89 : -92.8, zn > 0 ? 92.8 : -89, 49, 53, 85, 93, zol, K, 0.6)
    }
  }

  // ───────── czarny pas za szczeliną podziału: szczelina jest ciemna, a nie podświetlona ramą
  const pas = new THREE.Group()
  B.add(pas)
  {
    const [f0, i0, t0, xf, xb] = typ === 'd' ? [7.6, 23, 206, 80.9, 85.3] : [20.4, 34.6, 247, 90.7, 96.2]
    const obr = (d: number): Pkt[] => [[-xf + d, f0 + d], [-xb + d, i0 + d * 0.6], [-xb + d, t0], [xb - d, t0], [xb - d, i0 + d * 0.6], [xf - d, f0 + d]]
    if (typ === 'd') wSzwie(obr(0), [obr(0.9)], -2.6 - pd, 3.7 + pd, czern, pas)
    else wSzwie([...obr(0), [59 + sx, f0], [59 + sx, f0 + 0.9], ...obr(0.9).reverse(), [-59 - sx, f0 + 0.9], [-59 - sx, f0]], [], -2.6 - pd, 3.7 + pd, czern, pas)
  }

  // ───────── podstawa: rama, pulpit, wałek
  const hw = N.hw
  const [p0, p1] = N.pul
  const [wz, wy] = N.wal
  const zF = typ === 'd' ? 8.4 : 21
  const zi = typ === 'd' ? 22.8 : 34.6
  const xF = typ === 'd' ? 80.4 : 90.2
  const xB = typ === 'd' ? 84.6 : 95.6
  const zT = typ === 'd' ? 205 : 247
  const zD = typ === 'd' ? 0 : 1
  const [s0, s1] = N.szcz.zr
  const [sx0, sx1] = N.szcz.x
  const trX: P2 = typ === 'd' ? [-74, 63] : [-84, 62]
  const ob: Pkt[] = [[-xF, zF], [-xB, zi], [-xB, zT], [xB, zT], [xB, zi], [xF, zF]]
  if (zD) ob.push([58.6 + sx, zF], [58.6 + sx, wz - 8], [-58.6 - sx, wz - 8], [-58.6 - sx, zF])
  const dP = -2.4 // pulpit leży poniżej krawędzi
  const tyl0 = typ === 'd' ? 203 : 244
  wSzwie(ob, [[[-hw, typ === 'd' ? 27 : 32, 1], [-hw, tyl0, 3], [hw, tyl0, 3], [hw, typ === 'd' ? 27 : 32, 1]], ...(typ === 'd' ? [[[trX[0], 11.2, 1], [trX[0], 26.6], [trX[1], 26.6], [trX[1], 11.2, 1]] as Pkt[]] : [])], -0.9, -1.6, rama, B)
  // pulpit z wycięciem na czujnik
  wSzwie([[-hw, zF + 5], [-hw, p1], [hw, p1], [hw, zF + 5]], [[[sx0, s0], [sx0, s1], [sx1 + 11, s1], [sx1 + 11, s0]], [[trX[0], zF + (zD ? 6 : 4)], [trX[0], p0], [trX[1], p0], [trX[1], zF + (zD ? 6 : 4)]]], dP, -1.5, rama, B)
  wneka([[s0 - 0.4, S(s0) + dP - 0.6], [s0 - 0.4, 60], [s1 + 0.4, 60], [s1 + 0.4, S(s1) + dP - 0.6]], sx0 - 0.4, sx1 + 11.4, czern, B)
  wneka([[zF + 3.6, S(zF) + dP], [zF + 5, 58], [p0 + 0.5, 58], [p0 + 0.5, S(p0) + dP - 0.6]], trX[0] - 0.5, trX[1] + 0.5, ciem, B, true, true)
  // żeberka prowadzące
  const zeb = (a: number, c: number, od: number, doo: number, krok: number) => {
    for (let x = od; x <= doo + 0.01; x += krok) pl([[a, S(a) + dP - 0.3], [a + 1.2, S(a) + dP + 0.75, 1], [c - 1.2, S(c) + dP + 0.75, 1], [c, S(c) + dP - 0.3]], x - 0.55, x + 0.55, rama, B, 0.22)
  }
  if (typ === 'd') {
    for (let x = -61; x <= 63; x += 8.8) {
      if (Math.abs(x) < 56) pl([[p0 + 0.6, S(p0) + dP - 0.3], [p0 + 1.4, S(p0) + dP + 1.1, 1.2], [s0 - 2, S(s0) + dP + 1.1, 1.2], [s0 - 1, S(s0) + dP - 0.3]], x - 1, x + 1, zebM, B, 0.8)
      const yk = S(p1) + dP
      pl([[s1 + 2.4, S(s1) + dP - 0.4], [s1 + 3.4, S(s1) + dP + 1.1, 1], [p1 + 2, yk + 0.9, 3], [p1 + 8.8, yk - 2.2, 4], [p1 + 13, yk - 7.4], [p1 + 11.6, yk - 8], [p1 + 7, yk - 4], [p1, yk - 1.4]], x - 1, x + 1, zebM, B, 0.8)
    }
  } else {
    zeb(p0 + 5, s0 - 0.8, -57, 58, 9.6)
    zeb(s1 + 3.4, p1 - 2.4, -57, 58, 9.6)
  }
  pl([[s1 + 0.6, S(s1) + dP - 0.2], [s1 + 0.6, S(s1) + dP + 0.9, 0.3], [s1 + 1.7, S(s1) + dP + 0.9, 0.3], [s1 + 1.9, S(s1) + dP - 0.2]], sx0, typ === 'd' ? 66 : 62, rama, B, 0.2)
  // wałek z osią i zębatką
  const walG = new THREE.Group()
  walG.position.set(0, wy / 10, Z(wz))
  B.add(walG)
  const w0 = (r: number, x0: number, x1: number, mt: THREE.Material, seg = 56) => siatka(walec(r / 10, x0 / 10, x1 / 10, 0, 0, seg, 0.03), mt, walG)
  w0(RW, N.walX[0], N.walX[1], guma)
  w0(2.6, N.zebX - 4, N.walX[1] + 6, stal, 32)
  {
    const s = new THREE.Shape()
    const n = 26
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2
      const r = [0.9, 1.05, 1.05, 0.9][i % 4]
      if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a))
      else s.moveTo(r, 0)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 })
    g.rotateY(Math.PI / 2)
    g.translate((N.zebX - 3) / 10, 0, 0)
    siatka(wygladz(g, 0.4), mat('#3A3E43', 0.45), walG)
    w0(6.6, N.zebX + 2.5, N.zebX + 4.6, mat('#3A3E43', 0.45))
  }
  // uchwyty wałka
  if (typ === 'd') {
    for (const [x0, x1] of [[-61.6, -57.6], [57.8, 61.8]]) pl([[10.1, 71], [11.6, 82.9, 0.6], [14.3, 82.9, 1], [15.6, 80, 1], [17.2, 71]], x0, x1, mat('#4A4F55', 0.42), B, 0.4)
    for (const x of [-78.4, 75.6]) kostka(x - 3, x + 3.4, 33.6, 39, 60, S(36) + dP + 0.3, czern, B, 0.1)
    for (const [x, d] of [[-69, 1], [66.5, -1]] as P2[]) pl([[27.5, S(28) - 2], [27.5, S(28) - 0.6, 0.4], [34, S(34) - 0.6, 0.6], [36, S(36) - 2]], x - 3 * d - 2.2, x - 3 * d + 2.2, mat('#4A4F55', 0.42), B, 0.4)
    // szczeliny krawędzi odrywania na przedniej listwie
    for (const x of [-46, -37, -28, 27.5, 36.5, 45.5]) {
      const q = siatka(new THREE.PlaneGeometry(0.52, 0.09), czern, B, false)
      q.position.set(x / 10, (S(8.6) - 0.84) / 10, Z(8.7))
      q.rotation.x = -Math.PI / 2
    }
  } else {
    // skośna warga pod wylotem, obejmy osi i prowadnice haków wózka
    pl([[21, 62.6], [21, 63.6], [27.6, 70.6, 1], [28.8, 70.2], [28, 60]], -58.4 - sx, 58.4 + sx, rama, B, 0.2)
    for (const [x0, x1] of [[-60.2, -56], [55, 59.2]]) pl([[24.6, 66], [25.6, 74, 2], [31, 79.4, 3], [37, 79.4, 3], [41.5, 74, 2], [42.4, 66]], x0, x1, ciem, B, 0.5)
    for (const zn of [-1, 1] as const) {
      const X = (a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
      pl([[33, 70], [33, 84, 1.4], [46, 86, 1.4], [46, 71]], ...X(83.4, 91.4), ciem, B, 0.6, [[[36, 74], [36, 81], [42.6, 82], [42.6, 75]]])
      kostka(...X(64, 90), 36, 40, 68, S(38) - 1.4, rama, B, 0.4)
    }
    for (const x of [-52, 52]) for (const zr of [56, 90]) pl([[zr - 2.6, S(zr) + dP - 0.3], [zr - 2.6, S(zr) + dP + 0.8, 0.3], [zr + 2.6, S(zr + 2) + dP + 0.8, 0.3], [zr + 2.6, S(zr) + dP - 0.3]], x - 1.2, x + 1.2, rama, B, 0.3)
  }
  // ruchomy czujnik: żółty suwak z okienkiem
  const czujnik = new THREE.Group()
  czujnik.position.x = N.czuj / 10
  B.add(czujnik)
  {
    const y = S(s0) + dP
    pl([[s0 - 2.6, y - 1], [s0 - 2.6, y + 1.1, 0.5], [s1 + 2.4, y + 1.3, 0.5], [s1 + 2.4, y - 1]], -11, 11, zol, czujnik, 0.4)
    const k = plotno(128, 128)
    const c = k.getContext('2d')!
    c.fillStyle = '#6E6250'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#14110C'
    c.fillRect(14, 14, 100, 100)
    c.fillStyle = '#C9B79A'
    c.fillRect(30, 40, 30, 48)
    c.fillStyle = '#3B2F22'
    c.fillRect(68, 40, 30, 48)
    const q = tabl(k, 4.4, 4.4, { roughness: 0.2, clearcoat: 0.8 })
    q.position.set(0.05, (y + 1.36) / 10, Z((s0 + s1) / 2 - 0.1))
    q.rotation.x = -Math.PI / 2 + 0.03
    czujnik.add(q)
  }

  // ───────── komora rolki
  {
    const { o, r } = N.wanna
    const yp = S(p1) + dP
    const a0 = 180 + (Math.asin((o[1] - (typ === 'd' ? 60 : 62)) / r) * 180) / Math.PI
    const L = luk(o, r, a0, 352)
    const tylY = typ === 'd' ? S(203) - 1 : S(244) - 1
    const zej: P2[] = typ === 'd' ? [[p1 - 0.5, yp], [p1 + 2, yp - 0.3], [p1 + 5, yp - 1.2], [p1 + 8, yp - 3], [p1 + 11, yp - 6], [p1 + 13.8, yp - 10]] : [[p1 - 0.5, yp], [p1 + 3, yp - 0.6], [p1 + 8, yp - 3], [p1 + 15, yp - 7.6], [p1 + 23, yp - 14.4]]
    const P: P2[] = [...zej, ...L]
    if (typ === 'd') P.push([206.6, 80], [203, tylY])
    else P.push([259, 82], [256, 92], [244, tylY])
    const [o0, o1] = O.tyl
    const przy = (Q: P2[], y: number): P2[] => {
      const w: P2[] = []
      Q.forEach((p, i) => {
        const e = Q[i - 1]
        if (e && p[0] > o[0] && e[1] < y && p[1] > y) w.push([e[0] + ((p[0] - e[0]) * (y - e[1])) / (p[1] - e[1]), y])
        w.push(p)
      })
      return w
    }
    const Pt = przy(przy(P, o0), o1)
    const i0 = Pt.findIndex((p) => p[0] > o[0] && Math.abs(p[1] - o0) < 1e-6)
    const i1 = Pt.findIndex((p) => p[0] > o[0] && Math.abs(p[1] - o1) < 1e-6)
    wneka(Pt.slice(0, i0 + 1), -hw, hw, pol, B, false, true)
    wneka(Pt.slice(i1), -hw, hw, pol, B, false, true)
    for (const [a, c] of [[-hw, -O.szcz.x], [O.szcz.x, hw]]) wneka(Pt.slice(i0, i1 + 1), a, c, pol, B, false, true)
    for (const x of [-hw, hw]) {
      const s = new THREE.ShapeGeometry(new THREE.Shape(Pt.map(([a, y]) => new THREE.Vector2(-Z(a), y / 10))))
      s.rotateY(Math.PI / 2)
      s.translate(x / 10, 0, 0)
      siatka(x > 0 ? odwroc(s) : s, pol, B)
    }
    // boki do krawędzi
    for (const x of [-hw, hw]) {
      const s = new THREE.ShapeGeometry(new THREE.Shape([[p1, yp - 0.1], [tyl0, S(tyl0) - 1.2], [tyl0 - (typ === 'd' ? 3 : 6), 66], [p1 + 3, yp - 3]].map(([a, y]) => new THREE.Vector2(-Z(a), y / 10))))
      s.rotateY(Math.PI / 2)
      s.translate(x / 10, 0, 0)
      siatka(x > 0 ? odwroc(s) : s, pol, B)
    }
    // naklejka z kodem QR na dnie
    const k = plotno(1344, 774) // 112 × 64,5 mm, 12 px/mm
    const c = k.getContext('2d')!
    c.fillStyle = '#F1F2F2'
    c.fillRect(0, 0, 1344, 774)
    // schemat zakładania etykiet: szare płaszczyzny i cienkie linie jak na naklejce
    const wiel = (P: P2[], f: string, l = '#6B7278', d = 3) => { c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = l; c.lineWidth = d; c.stroke() }
    wiel([[300, 40], [520, 10], [470, 96], [262, 190]], '#4C4541')
    wiel([[262, 190], [470, 96], [560, 130], [300, 330]], '#D9DCDE')
    wiel([[640, 250], [880, 300], [920, 470], [700, 360]], '#5A5350')
    wiel([[700, 360], [920, 470], [860, 640], [560, 600]], '#ECEEEF', '#8B9196', 4)
    c.strokeStyle = '#6B7278'
    c.lineWidth = 5
    c.fillStyle = '#FBFBFB'
    c.beginPath()
    c.ellipse(170, 440, 118, 176, 0.35, 0, 7)
    c.fill()
    c.stroke()
    for (const [r0, f] of [[0.62, '#E3E6E8'], [0.3, '#4C5257'], [0.16, '#FBFBFB']] as [number, string][]) {
      c.beginPath()
      c.ellipse(170, 440, 118 * r0, 176 * r0, 0.35, 0, 7)
      c.fillStyle = f
      c.fill()
      c.stroke()
    }
    c.beginPath()
    c.moveTo(258, 300)
    c.bezierCurveTo(400, 210, 520, 230, 660, 262)
    c.moveTo(280, 560)
    c.bezierCurveTo(420, 470, 520, 480, 640, 590)
    c.stroke()
    // kod i napis pomocy
    c.fillStyle = '#17191C'
    const n = QR.length
    const q = 354 / n
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (QR[i][j] === '#') c.fillRect(Math.round(924 + j * q), Math.round(66 + i * q), Math.ceil(q), Math.ceil(q))
    c.beginPath()
    c.arc(1118, 590, 86, 0, 7)
    c.fill()
    c.fillStyle = '#F1F2F2'
    c.font = '700 132px InterHC, Inter, Arial'
    c.textAlign = 'center'
    c.fillText('?', 1118, 637)
    c.fillStyle = '#17191C'
    c.textAlign = 'left'
    c.font = '700 50px InterHC, Inter, Arial'
    c.fillText('Scan for Help', 980, 726)
    c.font = '500 27px InterHC, Inter, Arial'
    c.fillText(`www.zebra.com/${nazwa.toLowerCase()}-info`, 980, 760)
    const T = tekstura(k)
    const nx = 2
    const na = 24
    const p: number[] = []
    const u: number[] = []
    const I: number[] = []
    const [x0, x1] = typ === 'd' ? [-52, 60] : [-62, 50]
    const [b0, b1] = [337.2, 283]
    for (let i = 0; i <= na; i++)
      for (let j = 0; j <= nx; j++) {
        const a = ((b0 + ((b1 - b0) * i) / na) * Math.PI) / 180
        p.push((x0 + ((x1 - x0) * j) / nx) / 10, (o[1] + (r - 0.25) * Math.sin(a)) / 10, Z(o[0] + (r - 0.25) * Math.cos(a)))
        u.push(j / nx, 1 - i / na)
      }
    for (let i = 0; i < na; i++) for (let j = 0; j < nx; j++) { const a = i * (nx + 1) + j; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
    g.setIndex(I)
    g.computeVertexNormals()
    siatka(g, new THREE.MeshPhysicalMaterial({ map: T, roughness: 0.5, side: THREE.DoubleSide }), B, false)
  }

  // ───────── uchwyty rolki z prowadnicami (żółte), ścianka przy rolce ma x = 0, reszta idzie na zewnątrz
  const uchwyt = (zn: 1 | -1) => {
    const g = new THREE.Group()
    const [hz, hy] = N.piasta
    const [dz, dy] = [hz - 140.6, hy - 90.1]
    const P = (Q: Pkt[]): Pkt[] => Q.map(([a, y, r]) => [a + dz, y + dy, r])
    const X = (a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
    const gor = (r: number, a0: number, a1: number): Pkt[] => luk([140.6, 90.1], r, a0, a1, 18).map(([a, y]) => [a, y])
    const zew: Pkt[] = [[152, 12.5, 4], [156.3, 82], ...gor(15.8, 0, 165), [121, 78, 6], [117, 65, 8], [108, 63.5, 5], [80, 71.2, 3], [74.5, 74, 1.5], [68.6, 67, 1], [66, 57.5, 5], [98, 27, 16], [112, 12.5, 8]]
    const wew: Pkt[] = [[149.2, 15.5, 3], [153.6, 82], ...gor(13.2, 0, 165), [123.4, 77, 5], [119.5, 62.5, 8], [108, 60.7, 5], [79, 68.4, 3], [72, 60.5, 3], [100, 30, 14], [113, 15.5, 6]]
    const elip = (o: P2, a: number, c: number, kat: number, n = 40): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const [u, v] = [a * Math.cos(t), c * Math.sin(t)]; return [o[0] + u * Math.cos(kat) - v * Math.sin(kat), o[1] + u * Math.sin(kat) + v * Math.cos(kat)] })
    const mo: P2 = [104, 48.5]
    pl(P(zew), ...X(0, 2.2), zol, g, 0.5, [P(elip(mo, 15.5, 11.5, -0.7))])
    {
      // misa: gładkie wgłębienie w kolanku
      const p: number[] = []
      const I: number[] = []
      const [nr, na] = [12, 40]
      for (let i = 0; i <= nr; i++) {
        const q = i / nr
        elip(mo, 16 * q + 0.001, 12 * q + 0.001, -0.7, na).forEach(([a, y]) => p.push((zn * (0.25 + 7.2 * (1 - q ** 2.4))) / 10, (y + dy) / 10, Z(a + dz)))
      }
      for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const [a, c] = [i * na + j, i * na + ((j + 1) % na)]; I.push(a, a + na, c, c, a + na, c + na) }
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      q.setIndex(I)
      q.computeVertexNormals()
      siatka(q, zol, g)
    }
    pl(P(zew), ...X(1.8, 11.5), zol, g, 0.5, [P(wew)])
    // żebra w środku uchwytu
    const zebro = (a: P2, c: P2, d = 1.5) => {
      const l = Math.hypot(c[0] - a[0], c[1] - a[1])
      const [nx, ny] = [(-(c[1] - a[1]) / l) * (d / 2), ((c[0] - a[0]) / l) * (d / 2)]
      pl(P([[a[0] + nx, a[1] + ny], [c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny], [a[0] - nx, a[1] - ny]]), ...X(1.8, 9.6), zol, g, 0.2)
    }
    zebro([132, 100], [153, 72])
    zebro([151, 99], [121, 66])
    zebro([153, 70], [118, 42])
    zebro([120, 62], [151, 36])
    zebro([151, 34], [120, 16])
    wal(6.2, ...X(1.8, 10), hz, hy, zol, g)
    wal(3, ...X(9.6, 10.3), hz, hy, mat('#B87A00', 0.5), g, 24, 0.2)
    // piasta wchodząca w gilzę rolki
    const st = siatka(new THREE.LatheGeometry([[0, 7], [3.4, 7], [4.4, 6.2], [5.6, 0.6], [7.6, 0]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10)), 40), zol, g)
    st.rotation.z = (zn * Math.PI) / 2
    st.position.set(0, hy / 10, Z(hz))
    // prowadnica przy pulpicie: rama z nakładką, w lewej czarny ogranicznik
    pl(P([[58.4, 59.4, 1.4], [55.8, 80.6, 2.4], [56.6, 83.4, 2], [60.4, 85.2, 2.4], [77.4, 76.2, 1.4], [79.6, 71, 1.4], [70, 58.6, 2]]), ...X(-1.4, 12), zol, g, 0.5, [P([[61.2, 62, 1], [59.4, 78.4, 1.6], [61.8, 80.6, 1.6], [73.6, 74, 1.2], [74.4, 71.4, 1], [67.4, 61.6, 1.4]])])
    if (zn < 0) {
      kostka(...X(2, 9), 62.4 + dz, 70 + dz, 62 + dy, 74 + dy, mat('#2A2D31', 0.6), g, 0.8)
      for (let i = 0; i < 5; i++) kostka(...X(8.6, 9.6), 63 + i * 1.5 + dz, 63.7 + i * 1.5 + dz, 63 + dy, 73.4 + dy, mat('#3A3E43', 0.6), g, 0.15)
    }
    B.add(g)
    return g
  }
  const prowL = uchwyt(-1)
  const prowP = uchwyt(1)

  // ───────── wózek taśmy barwiącej (t); dane w układzie rysunku otwartej drukarki, obrót wokół osi wózka
  let wozek: THREE.Group | null = null
  const trzpienie: THREE.Group[] = []
  if (typ === 't') {
    wozek = new THREE.Group()
    wozek.position.set(0, WOZ.o[1] / 10, Z(WOZ.o[0]))
    G.add(wozek)
    const w = new THREE.Group()
    w.position.set(0, -WOZ.o[1] / 10, -Z(WOZ.o[0]))
    wozek.add(w)
    const r = (a: number, c: number, p?: number): Pkt => [253 + (a - 1545) / 3.53, 110 - (c - 806) / 3.53, p]
    const rr = (a: number, c: number): P2 => [253 + (a - 1545) / 3.53, 110 - (c - 806) / 3.53]
    const sciana: Pkt[] = [r(1219, 178, 1), r(1236, 164, 1), r(1340, 119, 3), r(1482, 103), r(1530, 112, 14), r(1572, 160, 14), r(1580, 200, 8), r(1562, 290, 6), r(1538, 455, 6), r(1552, 656, 1), r(1470, 660, 6), r(1438, 692, 4), r(1450, 712), r(1452, 786), r(1428, 850, 9), r(1391, 862, 10), r(1356, 846, 9), r(1356, 700, 10), r(1346, 632, 16), r(1318, 565, 12), r(1231, 450, 6), r(1230, 270, 1)]
    const czsc = mat('#15181B', 0.36, { clearcoat: 0.3, clearcoatRoughness: 0.3 })
    const szar = mat('#23272C', 0.42, { clearcoat: 0.25, clearcoatRoughness: 0.35 })
    pl(sciana, 70, 73, czsc, w, 0.4)
    pl(sciana, -75.5, -72.5, czsc, w, 0.4)
    // obramowanie ścian
    const wsk = (P: Pkt[], d: number): Pkt[] => {
      return P.map(([a, y, p], i) => {
        const q0 = P[(i - 1 + P.length) % P.length]
        const q1 = P[(i + 1) % P.length]
        const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1
        return [a - ((q1[1] - q0[1]) / l) * -d, y + ((q1[0] - q0[0]) / l) * -d, p] as Pkt
      })
    }
    const dz = wsk(sciana, 2)
    pl(sciana, 72.6, 77, szar, w, 0.4, [dz])
    pl(sciana, -79.5, -75, szar, w, 0.4, [dz])
    // słupki podstawy, w których siedzi oś wózka
    for (const [x0, x1] of [[-91.6, -86.4], [78, 91.6]]) pl([[198, 40], [198.4, 104.6], ...luk(WOZ.o, 11, 180, 0, 12).map(([a, y]) => [a, y] as Pkt), [221, 40]], x0, x1, ciem, B, 0.8)
    // oś obrotu
    for (const [x0, x1] of [[-86, -72], [70, 86]]) wal(9.6, x0, x1, WOZ.o[0], WOZ.o[1], szar, w, 48, 0.8)
    for (const [x0, x1] of [[86, 87]]) wal(4.4, x0, x1, WOZ.o[0], WOZ.o[1], stal, w, 32, 0.3)
    // głowica: linia grzejna trafia na szczyt wałka po zamknięciu
    const kat = (WOZ.kat * Math.PI) / 180
    const v: P2 = [N.wal[0] - WOZ.o[0], N.wal[1] + RW + 0.2 - WOZ.o[1]]
    const lin: P2 = [WOZ.o[0] + v[0] * Math.cos(kat) + v[1] * Math.sin(kat), WOZ.o[1] - v[0] * Math.sin(kat) + v[1] * Math.cos(kat)]
    // poprzeczki: belka nad głowicą, wałek prowadzący, belka za płytą, belka na dole
    kostka(-72.6, 70.2, lin[0] + 6, lin[0] + 14, lin[1] + 1, lin[1] + 8.6, czsc, w, 1)
    wal(3.4, -64, 62, lin[0] + 1.4, lin[1] + 5.4, mat('#3C4147', 0.3, { clearcoat: 0.5 }), w)
    wal(2.2, -68, 66, lin[0] + 1.4, lin[1] + 5.4, stal, w, 28)
    wal(2.6, -72.6, 70.2, ...rr(1294, 323), czsc, w)
    kostka(-72.6, 70.2, rr(1294, 0)[0] - 3.4, rr(1294, 0)[0] + 9, rr(0, 323)[1] + 0.6, rr(0, 323)[1] + 2.4, czsc, w, 0.4)
    wal(3, -72.6, 70.2, ...rr(1537, 326), stal, w, 24)
    const g = plytaGlow(124, 8.4)
    g.position.set(-0.2, (lin[1] + 1.35 - 4.2) / 10, Z(lin[0]))
    w.add(g)
    kostka(-64, 60.2, lin[0] + 0.15, lin[0] + 6, lin[1] - 8, lin[1] + 1.35, mat('#777D83', 0.35, { metalness: 0.85 }), w, 0.2)
    kostka(-66, 62.4, lin[0] + 5.6, lin[0] + 19, lin[1] - 11, lin[1] + 4, szar, w, 0.6)
    pl([[lin[0] - 0.9, lin[1] - 6.9, 0.4], [lin[0] + 2.6, lin[1] - 16.6, 0.8], [lin[0] + 12, lin[1] - 17.4, 0.8], [lin[0] + 12, lin[1] - 7]], -64.6, 60.8, szar, w, 0.5)
    for (const x of [-66.6, 61.6]) kostka(x, x + 1.8, lin[0] - 0.6, lin[0] + 8, lin[1] - 13, lin[1] + 4, szar, w, 0.3)
    // dno wózka: półka z progiem i pionowym żebrem pośrodku
    pl([r(1312, 540), r(1370, 580), r(1440, 618), r(1545, 646), r(1549, 630), r(1450, 604), r(1380, 566), r(1322, 526)], -72.6, 70.2, szar, w, 0.3)
    pl([r(1300, 545), r(1306, 470, 2), r(1316, 470, 2), r(1328, 552)], -2, 1, szar, w, 0.3)
    kostka(-72.6, 70.2, 226, 232, 143, 158, ciem, w, 0.6)
    // ciemny przewód głowicy wzdłuż krawędzi lewego ramienia
    {
      const D: P2[] = [[1216, 196], [1214, 300], [1216, 452], [1262, 512], [1308, 572], [1334, 634], [1344, 700], [1346, 790], [1352, 858]].map(([a, c]) => rr(a, c))
      const kr = new THREE.CatmullRomCurve3(D.map(([a, y]) => new THREE.Vector3(Z(a), y / 10, 0)), false, 'centripetal').getPoints(60)
      const bok2 = (d: number): Pkt[] => kr.map((p, i) => {
        const [e, f] = [kr[Math.max(0, i - 1)], kr[Math.min(60, i + 1)]]
        const l = Math.hypot(f.x - e.x, f.y - e.y)
        return [OPISzc(Z, p.x + ((f.y - e.y) / l) * d), (p.y - ((f.x - e.x) / l) * d) * 10]
      })
      pl([...bok2(0.07), ...bok2(-0.07).reverse()], -79.4, -72.8, mat('#2B2622', 0.62), w, 0.3, [], 0.8)
    }
    // trzpienie: po lewej koła napędzane, po prawej talerzyki na sprężynach
    for (const [i, [tz, ty]] of [TRZP.gora, TRZP.dol].entries()) {
      const t = new THREE.Group()
      t.position.set(0, ty / 10, Z(tz))
      w.add(t)
      trzpienie.push(t)
      const wt = (r0: number, x0: number, x1: number, mt: THREE.Material, seg = 48, f = 0.05) => siatka(walec(r0 / 10, x0 / 10, x1 / 10, 0, 0, seg, f), mt, t)
      const R = i ? 26 : 27
      // koło z żebrowanym obrzeżem
      const s = new THREE.Shape()
      const n = i ? 60 : 72
      for (let j = 0; j <= n * 2; j++) {
        const a = (j / (n * 2)) * Math.PI * 2
        const q = (R - (j % 2 ? 0.7 : 0)) / 10
        if (j) s.lineTo(q * Math.cos(a), q * Math.sin(a))
        else s.moveTo(q, 0)
      }
      const kg = new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 2 })
      kg.rotateY(Math.PI / 2)
      kg.translate(-7.15, 0, 0)
      siatka(wygladz(kg, 0.35), zol, t)
      wt(R - 9, -65, -62.2, zol)
      wt(12.4, -62.4, -57.4, zol)
      for (let j = 0; j < 3; j++) {
        const z = siatka(new THREE.BoxGeometry(0.42, 0.2, 0.26), zol, t)
        const a = (j * Math.PI * 2) / 3
        z.position.set(-5.95, 1.27 * Math.cos(a), 1.27 * Math.sin(a))
        z.rotation.x = -a
      }
      wt(6, -57.6, -54, ciem, 32)
      wt(2, -54.2, -53, stal, 20, 0.03)
      // prawy trzpień
      const pr = [[0, 40.4], [2.6, 40.8], [4.6, 42.6], [6.4, 45.6], [6.7, 47.8], [11.4, 48.6], [12.5, 49.6], [12.7, 55.6], [19, 56], [19.4, 56.7], [19, 57.4], [9.4, 57.8], [9.2, 66.5], [0, 66.8]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10))
      const lg = wygladz(new THREE.LatheGeometry(pr, 56), 0.5)
      lg.rotateZ(-Math.PI / 2)
      siatka(lg, zol, t)
      const sprez = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, j) => { const u = j / 89; const a = u * Math.PI * 2 * 3.4; return new THREE.Vector3(5.8 + u * 1.2, 1.24 * Math.cos(a), 1.24 * Math.sin(a)) }))
      siatka(new THREE.TubeGeometry(sprez, 160, 0.05, 8), stal, t)
      // okrągłe gniazdo w prawej ścianie
      wal(16.4, 72.8, 77.2, tz, ty, czsc, w, 56, 0.6)
      wal(9.6, 77, 77.5, tz, ty, zol, w, 40, 0.2)
      kostka(77.2, 78, tz - 1.3, tz + 1.3, ty - 8.6, ty + 8.6, mat('#B87A00', 0.5), w, 0.2)
    }
    // napęd po lewej: osłony kół, sprzęgło z dźwignią, silnik z zębatką
    const [G1, D1] = [TRZP.gora, TRZP.dol]
    wal(25, -84.5, -79, G1[0], G1[1], szar, w, 64, 0.8)
    wal(14.4, -87.4, -84, G1[0], G1[1], szar, w, 56, 0.8)
    wal(23, -84.5, -79, D1[0], D1[1], szar, w, 64, 0.8)
    wal(13, -87.4, -84, D1[0], D1[1], szar, w, 56, 0.8)
    pl([[G1[0] - 25, G1[1]], [G1[0] + 25, G1[1]], [D1[0] + 23, D1[1]], [D1[0] - 23, D1[1]]].map(([a, y]) => [a, y] as Pkt), -83.5, -79, szar, w, 0.5)
    const [sz, sy] = rr(1354, 236)
    pl([...luk([sz, sy], 13.6, 40, 250, 16).map(([a, y]) => [a, y] as Pkt), r(1296, 290, 2), r(1246, 236, 3), r(1242, 216, 3), r(1294, 202, 3)], -88.6, -83, szar, w, 0.8)
    kostka(-84, -79, sz - 8, sz + 8, sy - 8, sy + 8, szar, w, 0.8)
    pl([...luk(rr(1304, 374), 15.5, 20, 200, 16).map(([a, y]) => [a, y] as Pkt), r(1254, 446, 3), r(1292, 486, 4), r(1354, 450, 4)], -90, -79, szar, w, 1.2)
    {
      const c = rr(1262, 336)
      for (let i = 0; i < 12; i++) kostka(-84, -80, c[0] - 9, c[0] - 7.4, c[1] + 12 - i * 2.3, c[1] + 13.1 - i * 2.3, czsc, w, 0.2)
      wal(5.4, -90, -80, c[0] - 3, c[1] - 26, stal, w, 32, 0.4)
    }
    for (const [a, c, x] of [[1481, 203, -87.4], [1429, 402, -87.4], [1354, 236, -88.6], [1500, 312, -79.5], [1455, 330, -83.5], [1262, 258, -88.6]] as V3[]) {
      const [z, y] = rr(a, c)
      wal(2.5, x - 1.6, x + 0.5, z, y, stal, w, 24, 0.4)
      wal(1.1, x - 1.75, x - 1.5, z, y, czern, w, 6, 0.02)
    }
    for (const [a, c, x] of [[1294, 323, 77], [1537, 326, 77], [1500, 571, 84], [1354, 236, 84]] as V3[]) {
      const [z, y] = rr(a, c)
      wal(2.5, x - 0.4, x + 1.6, z, y, stal, w, 24, 0.4)
    }
    // dźwignia docisku na prawej ścianie i ramię przy zawiasie
    pl([...luk([sz, sy], 12.6, 40, 250, 16).map(([a, y]) => [a, y] as Pkt), r(1292, 292, 2), r(1246, 236, 3), r(1290, 204, 3)], 77, 84, szar, w, 0.8)
    for (const [x0, x1] of [[77, 84], [-86, -79]]) pl([r(1486, 552, 3), r(1510, 545, 3), r(1574, 588, 1), r(1566, 634, 1), r(1486, 592, 4)], x0, x1, ciem, w, 0.6)
    // haki u góry
    for (const [x0, x1] of [[-80, -74], [71, 77]]) pl([r(1222, 172, 0.5), r(1214, 184, 0.5), r(1206, 240, 0.5), r(1222, 246, 0.5), r(1234, 200, 0.5)], x0, x1, szar, w, 0.4)
  }

  // ───────── tył: szczelina na etykiety składane, USB, Ethernet i zasilanie
  {
    const zt = (typ === 'd' ? 214 : 262.5) + 0.6
    const blaszka = (x0: number, x1: number, y0: number, y1: number, mt: THREE.Material, d = 0) => {
      const q = siatka(new THREE.PlaneGeometry((x1 - x0) / 10, (y1 - y0) / 10), mt, B, false)
      q.position.set((x0 + x1) / 20, (y0 + y1) / 20, Z(zt + d))
      q.rotation.y = Math.PI
      return q
    }
    const metal = mat('#BFC4C8', 0.3, { metalness: 0.9 })
    // tunel szczeliny między tylną ścianą a komorą
    const [y0, y1] = typ === 'd' ? [57.5, 69.4] : [69, 81.2]
    const X = O.szcz.x
    const dl = typ === 'd' ? [205, 217.6] : [256, 263.6]
    const tun = new THREE.MeshBasicMaterial({ color: '#0D0E10', side: THREE.DoubleSide })
    for (const y of [y0, y1]) wneka([[dl[0], y], [dl[1], y]], -X, X, tun, B, false)
    for (const x of [-X, X]) kostka(x - 0.3, x + 0.3, dl[0], dl[1], y0, y1, tun, B, 0.05)
    // od tyłu szczelina jest ciemna, od przodu (otwarta klapa) prześwituje przez nią tło jak na zdjęciu
    const zas = siatka(new THREE.PlaneGeometry((2 * X) / 10, (y1 - y0) / 10), new THREE.MeshBasicMaterial({ color: '#060708' }), B, false)
    zas.position.set(0, (y0 + y1) / 20, Z(dl[0] + 1))
    zas.rotation.y = Math.PI
    if (!opc.bezZlaczy) {
    // USB typu B
    blaszka(56.6, 67.4, 10.6, 21, metal, 0.1)
    kostka(56.6, 67.4, zt - 6, zt + 0.35, 10.6, 21, metal, B, 0.4)
    blaszka(57.4, 66.6, 11.5, 20.1, czern, 0.42)
    kostka(59.4, 64.6, zt - 4, zt + 0.7, 14.6, 17.6, mat('#D9DCDE', 0.4), B, 0.2)
    if (eth) {
      // RJ45: ciemne gniazdo w metalowej ramce, dwie diody i styki
      kostka(37.6, 50.4, zt - 8, zt + 0.35, 11.6, 22.2, mat('#6E7478', 0.35, { metalness: 0.8 }), B, 0.4)
      blaszka(38.6, 49.4, 12.6, 20.8, czern, 0.42)
      for (let i = 0; i < 8; i++) blaszka(40.6 + i * 0.95, 41 + i * 0.95, 17.4, 20.6, mat('#C99A3A', 0.35, { metalness: 0.8 }), 0.46)
      blaszka(41.6, 46.4, 11.9, 13.2, czern, 0.47)
    }
    // zasilanie
    kostka(-14.4, -2.4, zt - 6, zt + 0.3, 10, 22.4, ciem, B, 0.5)
    const q = siatka(new THREE.CircleGeometry(0.33, 36), czern, B, false)
    q.position.set(-0.84, 1.63, Z(zt + 0.36))
    q.rotation.y = Math.PI
    const os = siatka(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 20), stal, B, false)
    os.rotation.x = Math.PI / 2
    os.position.set(-0.84, 1.63, Z(zt - 0.6))
    os.position.z = Z(zt + 0.6)
    // symbole nad gniazdami
    const k = plotno(1024, 128)
    const c = k.getContext('2d')!
    c.strokeStyle = c.fillStyle = 'rgba(8,9,10,.75)'
    c.lineWidth = 5
    const L = (x: number) => ((70 - x) / 86) * 1024 // widok od tyłu: +x po lewej
    const usb = (x: number) => { c.beginPath(); c.moveTo(x - 46, 66); c.lineTo(x + 40, 66); c.moveTo(x - 20, 66); c.lineTo(x + 4, 38); c.lineTo(x + 22, 38); c.moveTo(x - 6, 66); c.lineTo(x + 12, 94); c.lineTo(x + 28, 94); c.stroke(); c.beginPath(); c.arc(x - 50, 66, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 40, 54); c.lineTo(x + 60, 66); c.lineTo(x + 40, 78); c.fill() }
    usb(L(62))
    if (eth) { const x = L(44); for (const d of [-16, 16]) c.strokeRect(x + d - 9, 30, 18, 18); c.beginPath(); c.moveTo(x - 40, 66); c.lineTo(x + 40, 66); c.stroke(); c.strokeRect(x - 9, 82, 18, 18) }
    { const x = L(-8.4); for (const d of [-44, 0, 44]) { c.beginPath(); c.arc(x + d, 66, 14, 0.6, 5.7); c.stroke() } }
    const n = tabl(k, 86, 10.75, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
    n.position.set(2.7, 2.72, Z(zt + 0.12))
    n.rotation.y = Math.PI
    B.add(n)
    }
  }

  tlo.forEach((q) => (q.userData.y = q.position.y))
  return { prowL, prowP, czujnik, wal: walG, wozek, trzpienie, glowicaM, pas, tlo }
}
