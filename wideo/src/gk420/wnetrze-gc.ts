import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import type { Bryla, P2, V3 } from './skorupa-gc'

// Wnętrze GC420: klapa z głowicą (d), wózek taśmy barwiącej z głowicą (t), pulpit z żebrami, szarymi prowadnicami i czujnikiem, wałek,
// zielone pokrętło rozstawu po prawej, uchwyty rolki na słupkach, blokada pokrywy (t). Wymiary w mm rysunku (zr od czoła, y nad blatem,
// x od osi): z widoków bocznych otwartej drukarki i rysunku „Printer Features” z instrukcji GC420t i GC420d.

/** wierzch pulpitu [zr, y] od wałka do krawędzi komory rolki */
export const PULP: Record<'d' | 't', P2[]> = {
  d: [[22.8, 85.4], [28, 84.9], [34, 85.4], [40, 86.9], [46, 88.7], [51, 89.6], [56, 89.6], [61, 88.4], [66, 85.2], [70, 80.4], [72.5, 74]],
  t: [[23.4, 79.4], [30, 78.4], [38, 78.5], [46, 79.9], [54, 82.6], [61, 86], [67.6, 89.2], [74, 90.7], [80, 89.9], [85.4, 86.6], [89.2, 81], [91.2, 74]],
}
export const pulpit = (typ: 'd' | 't', zr: number) => {
  const P = PULP[typ]
  if (zr <= P[0][0]) return P[0][1]
  for (let i = 1; i < P.length; i++) if (zr <= P[i][0]) return P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * (zr - P[i - 1][0])) / (P[i][0] - P[i - 1][0])
  return P[P.length - 1][1]
}
/** stałe części wspólnych: oś wałka [zr, y]; oś uchwytów rolki; okienko czujnika na pulpicie (czujY = jego wysokość); rog = tylna krawędź garbu, po której wchodzi taśma z rolki założonej odwrotnie */
export const WN = {
  d: { wal: [14.6, 83.4] as P2, walX: [-56.5, 56.5] as P2, zebX: -63.5, piasta: [131, 100.3] as P2, szcz: { zr: [52, 56.4] as P2, x: [-56, 56] as P2 }, czuj: 2.5, czujY: 89.7, wanna: { o: [131, 100] as P2, r: 60 }, rog: [61, 90.4] as P2 },
  t: { wal: [15, 77.5] as P2, walX: [-55.5, 55.5] as P2, zebX: -63.5, piasta: [150.6, 101.7] as P2, szcz: { zr: [74.4, 78.8] as P2, x: [-56, 56] as P2 }, czuj: 2.5, czujY: 90.6, wanna: { o: [150.6, 101] as P2, r: 62 }, rog: [81, 92.8] as P2 },
}
/** prowadnice etykiet na pulpicie: zr od–do */
export const PROW = { d: [40.4, 50] as P2, t: [57.4, 67.2] as P2 }
export const RW = 6.4
/** linia grzejna głowicy t przy otwartej klapie (płytka stoi pionowo, przodem do widza) i przy zamkniętej (nad wałkiem) */
export const LIN_OTW: P2 = [128, 241]
export const LIN_ZAM: P2 = [15, 77.5 + RW + 0.2]
/**
 * Obrót linii grzejnej między klapą otwartą a zamkniętą (płytka pionowa → płytka czołem w dół). Z tego kąta i osi korzysta warstwa filmowa
 * dla punktów przy głowicy; sam wózek zjeżdża z klapą prawie bez obrotu (zob. niżej), jak w prawdziwej drukarce.
 */
export const WOZ = (() => {
  const kat = 84.6
  const [c, s] = [Math.cos((kat * Math.PI) / 180), Math.sin((kat * Math.PI) / 180)]
  // punkt otwarty = o + R(zamknięty − o)
  const r: P2 = [LIN_ZAM[0] * c + LIN_ZAM[1] * s, -LIN_ZAM[0] * s + LIN_ZAM[1] * c]
  const d: P2 = [LIN_OTW[0] - r[0], LIN_OTW[1] - r[1]]
  const w = (1 - c) ** 2 + s * s
  return { o: [(d[0] * (1 - c) + d[1] * s) / w, (d[1] * (1 - c) - d[0] * s) / w] as P2, kat }
})()
/** trzpienie przy otwartej klapie: gora = odbiorczy (w GC420t fizycznie niżej, z przodu), dol = podający (wyżej, w głębi) */
export const TRZP = { gora: [147.2, 267.1] as P2, dol: [180.4, 272.3] as P2 }
/** blokada pokrywy (t): miejsce, w które się naciska, przy otwartej klapie [x, zr, y] */
export const BLOK: V3 = [74.5, 194, 121]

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
  /** siatki samej głowicy (płytka z linią grzejną i jej uchwyt): dzieci klapaW („d”) albo wozek.children[0] („t”) */
  glowica: THREE.Object3D[]
  /** czarne tło szczeliny wylotowej w klapie */
  tlo: THREE.Mesh[]
}

type Pkt = [number, number, number?]
export const wnetrze = (b: Bryla, typ: 'd' | 't', K: THREE.Group, B: THREE.Group, G: THREE.Group, m: Mat, _eth: boolean, _nazwa: string): Wnetrze & { blokada: ((u: number) => void) | null } => {
  const N = WN[typ]
  const { Z, O } = b
  const S = O.szew
  const siatka = (g: THREE.BufferGeometry, mt: THREE.Material | THREE.Material[], r: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, mt)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  const mat = (color: string, roughness = 0.5, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, side: THREE.DoubleSide, ...o })
  const szar = m.obud // jasnoszare tworzywo wnętrza
  const jasn = mat('#B4B4AF', 0.5)
  const prow = mat('#74777A', 0.46, { clearcoat: 0.15, clearcoatRoughness: 0.4 }) // szare prowadnice etykiet
  const woz = mat('#8C8C88', 0.5, { clearcoat: 0.12, clearcoatRoughness: 0.4 })
  const wozC = mat('#6E6F6D', 0.48, { clearcoat: 0.12, clearcoatRoughness: 0.4 })
  const ciem = mat('#1B1D1F', 0.5, { clearcoat: 0.2, clearcoatRoughness: 0.4 })
  const guma = mat('#0D0E0F', 0.84, { specularIntensity: 0.38 })
  const stal = mat('#C9CDD1', 0.28, { metalness: 0.95 })
  const teal = m.zolty
  const czern = new THREE.MeshBasicMaterial({ color: '#0A0B0B', side: THREE.DoubleSide })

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

  /** boczny profil z punktów względem środka c */
  const od = (c: P2, P: Pkt[]): Pkt[] => P.map(([a, y, r]) => [c[0] + a, c[1] + y, r])
  const strona = (zn: 1 | -1, a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
  const krazek = (r: number, x: number, y: number, zr: number, mt: THREE.Material, rod: THREE.Object3D, kier: 'dol' | 'gora' | 'przod') => {
    const q = siatka(new THREE.CircleGeometry(r / 10, 32), mt, rod, false)
    q.position.set(x / 10, y / 10, Z(zr))
    q.rotation.x = kier === 'dol' ? Math.PI / 2 : kier === 'gora' ? -Math.PI / 2 : 0
    return q
  }
  /** zielony hak zatrzasku na klapie */
  const hak = (zn: 1 | -1, x: number, dol: number, gora: number) => {
    pl([[21, gora], [21, dol + 13], [20, dol + 9.4, 1], [15.6, dol + 5.6, 0.8], [16, dol + 3.2, 0.8], [23.5, dol, 1.6], [28, dol + 1.4, 2], [31, dol + 10, 3], [32, gora]], ...strona(zn, x, x + 5.4), teal, K, 0.5)
    pl([[22.6, gora], [22.6, dol + 14], [29.6, dol + 14], [29.6, gora]], ...strona(zn, x - 2.6, x + 0.2), teal, K, 0.3)
  }

  // ───────── czarne tło szczeliny wylotowej: tuż za czołem klapy
  {
    const [X, y0, y1] = typ === 'd' ? [58.3, 86.4, 91.2] : [55.3, 81.1, 85]
    const ym = (y0 + y1) / 2
    const n = 24
    const p: number[] = []
    const I: number[] = []
    for (let i = 0; i <= n; i++) {
      const x = -X + (2 * X * i) / n
      for (const y of [y0, y1]) { const q = b.naCzole(x, y, -1.7).p; p.push(q[0], q[1] - ym / 10, q[2]) }
      if (i) I.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(I)
    g.computeVertexNormals()
    const q = siatka(g, czern, K, false)
    q.position.y = ym / 10
    tlo.push(q)
  }

  // ───────── klapa od spodu
  let nG = 0
  const [HX, HD] = typ === 'd' ? [70.2, 79.6] : [70.6, 81.4]
  for (const zn of [1, -1] as const) hak(zn, HX, HD, typ === 'd' ? 110 : 126)
  if (typ === 'd') {
    const y0 = N.wal[1] + RW + 0.35
    // rama głowicy: listwa z przodu, boki, płytka z ostrzeżeniami i tylna ścianka
    kostka(-64, 64, 6.6, 8.1, y0 + 1.2, y0 + 15, szar, K, 0.3)
    for (const zn of [-1, 1] as const) {
      kostka(...strona(zn, 60.6, 66.4), 8, 42, y0 - 0.6, y0 + 17, szar, K, 0.6)
      kostka(...strona(zn, 66, 80), 17, 36, y0 + 11, y0 + 17, szar, K, 0.6)
      // ramiona docisku głowicy
      pl([[9.4, y0 + 9], [9.4, y0 + 1.4, 1], [14, y0 + 1.4, 1], [16, y0 + 5, 1.5], [24, y0 + 5, 1.5], [24, y0 + 9]], ...strona(zn, 59.7, 61.6), wozC, K, 0.3)
    }
    const g = plytaGlow(119, 21)
    g.position.set(-0.15, y0 / 10, Z(N.wal[0] - 6.4 + 10.5))
    g.rotation.set(Math.PI / 2, 0, 0)
    K.add(g)
    kostka(-59.6, 59.3, 8.4, 29.2, y0 + 0.1, y0 + 8, mat('#6C7278', 0.38, { metalness: 0.7 }), K, 0.3)
    for (const x of [-58.5, 33.5]) {
      kostka(x, x + 24.5, 29.4, 32.4, y0 + 0.2, y0 + 7, mat('#E6E4DC', 0.5), K, 0.3)
      for (let i = 0; i < 13; i++) kostka(x + 1 + i * 1.8, x + 1.9 + i * 1.8, 28.6, 32.5, y0 - 0.4, y0 + 0.9, mat('#C9A24A', 0.35, { metalness: 0.7 }), K, 0.1)
    }
    nG = 30
    pl([[29.2, y0 + 7.4], [29.2, y0 + 5], [32.8, y0 + 0.7, 0.8], [42, y0 + 0.7, 1.4], [44.6, y0 + 4, 1], [46.4, y0 + 24], [45, y0 + 24], [42.6, y0 + 7.4]], -60.8, 60.8, szar, K, 0.3)
    // strzałki, trójkąty ostrzegawcze
    const q = 16
    const k = plotno(112 * q, 8.6 * q)
    const c = k.getContext('2d')!
    c.scale(q, q)
    c.lineWidth = 0.34
    c.lineJoin = 'round'
    c.strokeStyle = c.fillStyle = '#2C2D2C'
    const strz = (x: number) => { c.beginPath(); for (const [i, [u, v]] of ([[-1, 7.6], [-1, 4], [-2.4, 4], [0, 1.2], [2.4, 4], [1, 4], [1, 7.6]] as P2[]).entries()) i ? c.lineTo(x + u, v) : c.moveTo(x + u, v); c.closePath(); c.stroke() }
    const troj = (x: number, zar: boolean) => {
      c.save()
      c.fillStyle = '#F0B51E'
      c.beginPath(); c.moveTo(x, 0.7); c.lineTo(x + 4.3, 8); c.lineTo(x - 4.3, 8); c.closePath(); c.fill(); c.lineWidth = 0.55; c.stroke()
      c.lineWidth = 0.42
      if (zar) for (const d of [-1.2, 0, 1.2]) { c.beginPath(); c.moveTo(x + d, 6.7); c.bezierCurveTo(x + d - 0.7, 5.9, x + d + 0.7, 5.1, x + d, 4.1); c.stroke() }
      else { c.beginPath(); c.moveTo(x - 1.9, 7); c.lineTo(x - 0.4, 5.2); c.lineTo(x + 0.8, 5.5); c.lineTo(x + 1.6, 6.8); c.moveTo(x - 0.2, 5.1); c.lineTo(x + 0.4, 3.4); c.stroke(); c.lineWidth = 0.5; c.beginPath(); c.moveTo(x - 2.1, 4.9); c.lineTo(x + 2.3, 7.4); c.stroke() }
      c.restore()
    }
    strz(56 - 24); troj(56 - 14, false); troj(56 + 14, true); strz(56 + 24)
    const n = tabl(k, 112, 8.6, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    n.position.set(0, (y0 + 0.62) / 10, Z(37.4))
    n.rotation.x = Math.PI / 2
    K.add(n)
    // nadajnik czujnika przerwy pośrodku, dwa zagłębienia
    krazek(1.9, 2.5, y0 + 0.6, 37.4, ciem, K, 'dol')
    krazek(1, 2.5, y0 + 0.5, 37.4, czern, K, 'dol')
  } else {
    for (const zn of [-1, 1] as const) kostka(...strona(zn, 66, 82), 18, 35, 122, 134, szar, K, 0.8)
  }

  // ───────── blokada pokrywy (t): zielona dźwignia przykręcona do klapy po prawej, przy otwartej klapie opiera się o gniazdo w podstawie
  let blokada: ((u: number) => void) | null = null
  if (typ === 't') {
    const KAT = (O.zaw.kat * Math.PI) / 180
    /** punkt przy otwartej klapie → układ zamkniętej klapy (mm) */
    const zam = ([zr, y, r]: Pkt): Pkt => {
      const [A, C] = [zr - O.zaw.o[0], y - O.zaw.o[1]]
      return [O.zaw.o[0] + A * Math.cos(KAT) - C * Math.sin(KAT), O.zaw.o[1] + A * Math.sin(KAT) + C * Math.cos(KAT), r]
    }
    const os = zam([206, 164])
    const dzw = new THREE.Group()
    dzw.position.set(7.45, os[1] / 10, Z(os[0]))
    K.add(dzw)
    const w = new THREE.Group()
    w.position.set(-7.45, -os[1] / 10, -Z(os[0]))
    dzw.add(w)
    // płytka mocująca ze śrubą (nieruchoma) i dźwignia
    pl(([[199, 178, 1], [221, 178, 1], [221, 158, 1], [203, 158, 1]] as Pkt[]).map(zam), 80, 82.5, teal, K, 0.4)
    pl(([[201, 172, 1], [214, 172, 2], [214, 160, 3], [203.5, 154, 6], [200.5, 132, 10], [199.6, 116, 2], [198, 106.4, 1.6], [190.4, 106.4, 1.6], [189.6, 118, 6], [191.6, 140, 12], [196, 160, 6]] as Pkt[]).map(zam), 72.4, 76.6, teal, w, 0.7)
    // żebro usztywniające i wyżłobienie na palec
    pl(([[196.4, 158], [201, 158], [198.4, 132, 8], [196.6, 112], [193, 112], [194, 132, 8]] as Pkt[]).map(zam), 70.9, 72.6, teal, w, 0.5)
    pl(([[203, 170, 1], [212, 170, 1], [212, 163, 1], [204.4, 163, 1]] as Pkt[]).map(zam), 76, 81, teal, K, 0.4)
    {
      const s = zam([216, 172])
      wal(2.4, 78.4, 80.2, s[0], s[1], stal, K, 28, 0.3)
      kostka(78.2, 78.5, s[0] - 1.6, s[0] + 1.6, s[1] - 0.35, s[1] + 0.35, czern, K, 0.05)
    }
    blokada = (u) => { dzw.rotation.z = -0.19 * u }
    // gniazdo w podstawie: kieszeń otwarta od góry i od tyłu, na wierzchu strzałka
    kostka(64, 69.4, 178, 204, 60, 104.6, szar, B, 0.6)
    kostka(79.4, 89.4, 178, 204, 60, 104.6, szar, B, 0.6)
    kostka(69, 79.8, 178, 186.4, 60, 104.6, szar, B, 0.6)
    kostka(69, 79.8, 186, 204, 60, 90, ciem, B, 0.2)
    const k = plotno(128, 96)
    const c = k.getContext('2d')!
    c.strokeStyle = '#3A3B3A'
    c.lineWidth = 7
    c.lineJoin = 'round'
    c.beginPath()
    for (const [i, [x, y]] of ([[12, 48], [56, 12], [56, 32], [116, 32], [116, 64], [56, 64], [56, 84]] as P2[]).entries()) i ? c.lineTo(x, y) : c.moveTo(x, y)
    c.closePath()
    c.stroke()
    const n = tabl(k, 8, 6, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    n.position.set(8.44, 10.47, Z(192))
    n.rotation.x = -Math.PI / 2
    B.add(n)
  }

  // ───────── ciemny pasek w szczelinie podziału należy do klapy (skorupa-gc.ts); tu tylko puste miejsce dla wspólnego kodu
  const pas = new THREE.Group()
  B.add(pas)

  // ───────── podstawa: pulpit, komora rolki
  const [wz, wy] = N.wal
  const zK = typ === 'd' ? 72.5 : 91.2 // początek komory
  const P0 = PULP[typ]
  const DNO = 30
  // środek pulpitu: garb z rowkiem na wałek
  pl([[13, DNO], [9.4, 42], [8, 52], [7, 64], [6.4, typ === 'd' ? 83.6 : 77.4], [wz - 7.4, typ === 'd' ? 83.6 : 77.4, 0.6], [wz - 7, wy - 6, 3], [wz + 6.8, wy - 6, 2], [P0[0][0], P0[0][1] - 1.2, 0.6], ...P0.slice(1, -1).map(([a, y]) => [a, y] as Pkt), [zK, P0[P0.length - 1][1]], [zK, DNO]], -58.4, 58.4, szar, B, 0.3, [], 0.5)
  // półka po bokach pulpitu: idzie równo pod linią podziału
  for (const zn of [-1, 1]) {
    const Q: Pkt[] = [[58 * zn, 9], [58 * zn, zK], [90.4 * zn, zK], [90.4 * zn, 26], [84 * zn, 9]]
    wSzwie(zn > 0 ? Q : [...Q].reverse(), [], typ === 'd' ? -3.4 : -4.2, -2.4, szar, B)
  }
  kostka(-90.5, 90.5, zK - 2.4, zK, DNO, S(zK) - (typ === 'd' ? 3.6 : 4.4), szar, B, 0.2)
  // dno i tylna krawędź komory
  {
    const o = b.petla.map((n) => { const [x, zr] = b.kontur(n, 32); return new THREE.Vector2((n.zn * x * (typ === 'd' ? 0.94 : 0.955)) / 10, O.zc / 10 - (O.zc + (zr - O.zc) * 0.955) / 10) })
    const g = new THREE.ShapeGeometry(new THREE.Shape(o.slice(0, -1)))
    g.rotateX(-Math.PI / 2)
    const q = siatka(g, szar, B)
    q.position.y = (DNO + 0.2) / 10
    q.scale.z = -1
  }
  // listwa z linią rowków na dnie, w której jeżdżą uchwyty
  for (const d of [0, 16]) kostka(-78, 78, N.piasta[0] - 38 + d, N.piasta[0] - 35.4 + d, DNO + 0.2, DNO + 0.7, ciem, B, 0.1)

  // żeberka pulpitu: krótkie zaokrąglone kreski w kolumnach
  {
    const M: THREE.Matrix4[] = []
    const Q = new THREE.Quaternion()
    const E = new THREE.Vector3(1, 0, 0)
    const [g0, g1] = PROW[typ]
    const [c0, c1] = N.szcz.zr
    for (let i = 0; i < 14; i++) {
      const x = -52 + i * 8
      let s = 0
      let p: P2 = [P0[0][0] + 1.6, pulpit(typ, P0[0][0] + 1.6)]
      for (let zr = p[0]; zr < zK - 3; zr += 0.1) {
        const y = pulpit(typ, zr)
        s += Math.hypot(zr - p[0], y - p[1])
        p = [zr, y]
        if (s < 4.3) continue
        s = 0
        const gm = (g0 + g1) / 2
        if (Math.abs(zr - gm) < 3.2 || (Math.abs(x - N.czuj) < 9.5 && zr > c0 - 2 && zr < c1 + 2)) continue
        const n = Math.atan2(pulpit(typ, zr + 0.5) - pulpit(typ, zr - 0.5), 1)
        M.push(new THREE.Matrix4().compose(new THREE.Vector3(x / 10, y / 10 + 0.01, Z(zr)), Q.setFromAxisAngle(E, n).clone(), new THREE.Vector3(0.085, 0.075, 0.15)))
      }
    }
    const q = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), jasn, M.length)
    M.forEach((v, i) => q.setMatrixAt(i, v))
    q.castShadow = q.receiveShadow = true
    B.add(q)
    // szczelina, w której suną prowadnice
    const gm = (g0 + g1) / 2
    const y = (d: number) => pulpit(typ, gm + d)
    pl([[gm - 1.5, y(-1.5) - 1.2], [gm - 1.5, y(-1.5) + 0.06], [gm + 1.5, y(1.5) + 0.06], [gm + 1.5, y(1.5) - 1.2]], -55, 55, ciem, B, 0.02)
    pl([[gm - 0.5, y(-0.5) - 1], [gm - 0.5, y(-0.5) + 0.16], [gm + 0.5, y(0.5) + 0.16], [gm + 0.5, y(0.5) - 1]], -54, 54, prow, B, 0.02)
  }

  // narożniki z gniazdami zatrzasków
  {
    const [z0, z1, yt] = typ === 'd' ? [8.8, 35, 88.4] : [9, 39.5, 90.5]
    const pol = S(50) - (typ === 'd' ? 2.6 : 3)
    for (const zn of [-1, 1] as const) {
      const X = (a: number, c: number) => strona(zn, a, c)
      const xz = typ === 'd' ? 88 : 81.6
      const [r0, r1] = [HX - 3.4, HX + 8]
      const prof = (y0: number, z = z1): Pkt[] => [[z0, y0], [z0, yt, 1.4], [z, yt, 2], [z + (typ === 'd' ? 3 : 12), pol, 2], [z + (typ === 'd' ? 3 : 12), y0]]
      pl(prof(60), ...X(60, r0), szar, B, 0.6)
      pl(prof(60), ...X(r1, xz), szar, B, 0.6)
      kostka(...X(r0 - 0.5, r1 + 0.5), z0, 13.6, 60, yt, szar, B, 0.4)
      pl([[33.4, 60], [33.4, yt, 0.4], [z1, yt, 2], [z1 + (typ === 'd' ? 3 : 12), pol, 2], [z1 + (typ === 'd' ? 3 : 12), 60]], ...X(r0 - 0.5, r1 + 0.5), szar, B, 0.4)
      kostka(...X(r0 - 0.5, r1 + 0.5), 13, 34, 60, 76, ciem, B, 0.1)
      kostka(...X(r0 - 0.2, r1 + 0.2), 13.6, 15.4, 60, 85.6, wozC, B, 0.2)
      // obejma osi wałka
      pl([[wz - 5.4, wy - 9], [wz - 5.4, wy + 1, 2], [wz - 2.4, wy + 4.6, 2], [wz + 2.4, wy + 4.6, 2], [wz + 5.4, wy + 1, 2], [wz + 5.4, wy - 9]], ...X(57.6, 60.4), wozC, B, 0.4)
    }
    // półka za pokrętłem i czujnik otwartej głowicy w prawej półce
    const zp = typ === 'd' ? 62 : 80
    pl([[zp - 7, 60], [zp - 7, pol + 0.4], [zp - 4, pol + 5.4, 1.4], [zK, pol + 6.4, 1.4], [zK, 60]], 62, 86, szar, B, 0.6)
    krazek(1.9, 75, pol + 5.62 + (typ === 'd' ? 0.35 : 0.36), zp + 1.6, czern, B, 'gora')
    // zielone pokrętło rozstawu prowadnic
    const [kz, ky, kr] = typ === 'd' ? [46.6, 77, 10] : [63, 79, 10.4]
    const s = new THREE.Shape()
    const n = 46
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2
      const r = (kr - [0.75, 0, 0, 0.75][i % 4]) / 10
      if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a))
      else s.moveTo(r * Math.cos(a), r * Math.sin(a))
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.52, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 2 })
    g.rotateY(Math.PI / 2)
    g.translate(6.55, ky / 10, Z(kz))
    siatka(wygladz(g, 0.4), teal, B)
    wal(kr - 2.6, 71, 72.4, kz, ky, teal, B, 48, 0.4)
    wal(3, 72, 73.4, kz, ky, teal, B, 32, 0.4)
    kostka(64, 74.4, kz - kr - 1, kz + kr + 1, 60, S(kz) - (typ === 'd' ? 3 : 3.8), ciem, B, 0.1)
  }

  // ───────── wałek z osią i zębatką po lewej
  const walG = new THREE.Group()
  walG.position.set(0, wy / 10, Z(wz))
  B.add(walG)
  const w0 = (r: number, x0: number, x1: number, mt: THREE.Material, seg = 56) => siatka(walec(r / 10, x0 / 10, x1 / 10, 0, 0, seg, 0.03), mt, walG)
  w0(RW, N.walX[0], N.walX[1], guma)
  w0(2.4, -64, 63, stal, 32)
  {
    const s = new THREE.Shape()
    const n = 24
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2
      const r = [0.6, 0.72, 0.72, 0.6][i % 4]
      if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a))
      else s.moveTo(r, 0)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 })
    g.rotateY(Math.PI / 2)
    g.translate(-6.55, 0, 0)
    siatka(wygladz(g, 0.4), ciem, walG)
  }

  // ───────── czujnik czarnego znacznika i przerwy: okienko w pulpicie
  const czujnik = new THREE.Group()
  czujnik.position.x = N.czuj / 10
  B.add(czujnik)
  {
    const [c0, c1] = N.szcz.zr
    const zm = (c0 + c1) / 2
    const nach = Math.atan2(pulpit(typ, zm + 1.5) - pulpit(typ, zm - 1.5), 3)
    const k = plotno(560, 220)
    const c = k.getContext('2d')!
    c.fillStyle = '#7F807D'
    c.beginPath(); c.roundRect(0, 0, 560, 220, 40); c.fill()
    c.fillStyle = '#121314'
    c.beginPath(); c.roundRect(22, 22, 516, 176, 26); c.fill()
    for (const [x, f] of [[150, '#3A2320'], [280, '#26303A'], [410, '#3A2320']] as [number, string][]) {
      const g = c.createRadialGradient(x - 14, 96, 4, x, 110, 58)
      g.addColorStop(0, '#9AA4AC')
      g.addColorStop(0.3, f)
      g.addColorStop(1, '#0B0C0D')
      c.fillStyle = g
      c.beginPath(); c.arc(x, 110, 54, 0, 7); c.fill()
    }
    const q = tabl(k, 14, 5.5, { roughness: 0.62, clearcoat: 0.12, transparent: true })
    q.position.set(0, (pulpit(typ, zm) + 0.14) / 10, Z(zm))
    q.rotation.x = -Math.PI / 2 + nach
    czujnik.add(q)
  }

  // ───────── zielone uchwyty rolki na słupkach i szare prowadnice: ścianka przy rolce ma x = 0, reszta idzie na zewnątrz
  const uchwyt = (zn: 1 | -1) => {
    const g = new THREE.Group()
    const c = N.piasta
    const X = (a: number, d: number) => strona(zn, a, d)
    const d0 = DNO + 0.4 - c[1] // podłoga względem osi
    // tarcza, pierścienie i piasta wchodząca w gilzę
    wal(20.3, ...X(0, 2.6), c[0], c[1], teal, g, 72, 0.6)
    wal(16.4, ...X(2.4, 5.6), c[0], c[1], teal, g, 64, 0.6)
    wal(14, ...X(5.4, 13), c[0], c[1], teal, g, 64, 1)
    wal(10.6, ...X(12.6, 13.2), c[0], c[1], mat('#1F6F67', 0.5), g, 48, 0.2)
    const st = siatka(new THREE.LatheGeometry([[0, 8.4], [9.4, 8.4], [11, 7.6], [11.9, 5.4], [11.9, 0]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10)), 56), teal, g)
    st.rotation.z = (zn * Math.PI) / 2
    st.position.set(0, c[1] / 10, Z(c[0]))
    wal(5.4, ...(zn > 0 ? [-8.6, -8.2] : [8.2, 8.6]) as P2, c[0], c[1], mat('#1F6F67', 0.5), g, 40, 0.1)
    // słupek: wygięty wspornik od tarczy do dna, z zewnątrz wybrany
    const slup: Pkt[] = [[-12, -7], [-19.5, -12, 6], [-23.4, -22, 8], [-26, -34, 4], [-29, -44, 6], [-33.6, d0 + 6, 2], [-36, d0, 0.6], [-14, d0, 0.6], [-15.4, -52, 6], [-11, -34, 10], [-6, -20, 6], [3, -13]]
    const wyb: Pkt[] = [[-17, -15.5, 3], [-20.6, -24, 5], [-25.4, -44, 5], [-29.6, d0 + 7, 2], [-19, d0 + 7, 2], [-18.6, -51, 5], [-14.4, -34, 8], [-10.6, -21, 4]]
    pl(od(c, slup), ...X(1.4, 4.4), teal, g, 0.5)
    pl(od(c, slup), ...X(4.2, 12.4), teal, g, 0.6, [od(c, wyb)])
    // zaczep dla palca w połowie wysokości
    pl(od(c, [[-24, -26], [-30, -29, 2], [-37, -26.4, 2], [-39.6, -20.6, 1.6], [-42, -22.4, 1.6], [-40, -31, 3], [-32, -36.4, 4], [-25, -36]]), ...X(3, 12), teal, g, 0.8)
    // stopka na dnie i śruba blokady rozstawu
    kostka(...X(-1, 17), c[0] - 41, c[0] - 11, DNO + 0.2, DNO + 3.4, teal, g, 0.7)
    {
      const s = siatka(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 28), stal, g)
      s.position.set((zn * 14.2) / 10, (DNO + 4) / 10, Z(c[0] - 26))
      const r = siatka(new THREE.BoxGeometry(0.42, 0.02, 0.07), czern, g, false)
      r.position.set((zn * 14.2) / 10, (DNO + 4.9) / 10, Z(c[0] - 26))
    }
    // szara prowadnica na pulpicie: zaokrąglona kostka z niższym stopniem od wałka
    const [g0, g1] = PROW[typ]
    const [y0, y1] = [pulpit(typ, g0), pulpit(typ, g1)]
    const yt = (typ === 'd' ? 98.6 : 99.4) - 0
    pl([[g0 - 0.4, y0 + 0.4], [g0 - 0.4, yt - 5.4, 1.4], [g0 + 2.4, yt - 0.8, 2.2], [g1 - 1.2, yt, 2.4], [g1, yt - 3, 1.4], [g1, y1 + 0.5]], ...X(0, 10.6), prow, g, 0.9)
    pl([[g0 - 3.6, pulpit(typ, g0 - 3.6) + 0.5], [g0 - 3.6, y0 + 5, 1.2], [g0, y0 + 6.2, 0.8], [g0, y0 + 0.5]], ...X(0, 5.4), prow, g, 0.5)
    pl([[g0 + 2, yt - 6.8, 0.6], [g1 - 2, yt - 6, 0.6], [g1 - 2, y1 + 3, 0.6], [g0 + 2, y0 + 3, 0.6]], ...X(10.2, 10.9), mat('#5E6164', 0.5), g, 0.1)
    B.add(g)
    return g
  }
  const prowL = uchwyt(-1)
  const prowP = uchwyt(1)

  // ───────── wózek taśmy barwiącej (t): dane w układzie otwartej drukarki
  let wozek: THREE.Group | null = null
  const trzpienie: THREE.Group[] = []
  if (typ === 't') {
    const wo = (wozek = new THREE.Group())
    wo.position.set(0, WOZ.o[1] / 10, Z(WOZ.o[0]))
    G.add(wo)
    const w = new THREE.Group()
    w.position.set(0, -WOZ.o[1] / 10, -Z(WOZ.o[0]))
    wo.add(w)
    const lin = LIN_OTW
    // głowica: płytka z linią grzejną, jej uchwyt i dolna warga, po której wchodzi taśma
    const g = plytaGlow(124, 8.4)
    g.position.set(-0.2, (lin[1] + 1.35 - 4.2) / 10, Z(lin[0]))
    w.add(g)
    kostka(-64, 60.2, lin[0] + 0.15, lin[0] + 6, lin[1] - 8, lin[1] + 1.35, mat('#777D83', 0.35, { metalness: 0.85 }), w, 0.2)
    kostka(-66, 62.4, lin[0] + 5.6, lin[0] + 17, lin[1] - 9, lin[1] + 3.4, wozC, w, 0.6)
    pl([[lin[0] - 0.9, lin[1] - 6.9, 0.4], [lin[0] - 0.4, lin[1] - 9.6, 1.4], [lin[0] + 3, lin[1] - 11, 1.2], [lin[0] + 15, lin[1] - 11, 1], [lin[0] + 15, lin[1] - 7]], -64.6, 60.8, wozC, w, 0.5)
    for (const x of [-66.6, 61.6]) kostka(x, x + 1.8, lin[0] - 0.6, lin[0] + 8, lin[1] - 10, lin[1] + 3.4, wozC, w, 0.3)
    nG = 6
    // ściany boczne ze zdwojonym rantem
    const sciana: Pkt[] = [[121.6, 239, 1.5], [125, 230.4, 2.5], [150, 227.4, 3], [182.8, 226.4, 4], [195.4, 238, 6], [198, 262, 10], [198.4, 288, 3], [194.7, 297.9, 1.5], [186, 296, 2], [163.6, 288.8, 4], [140, 284.6, 9], [126.4, 270, 10], [121.4, 254, 5]]
    const sr: P2 = [160, 261]
    const wsk = (P: Pkt[], d: number): Pkt[] => P.map(([a, y, p]) => { const l = Math.hypot(a - sr[0], y - sr[1]); return [a - ((a - sr[0]) / l) * d, y - ((y - sr[1]) / l) * d, p] })
    for (const [x0, x1, u0, u1] of [[70, 72.6, 72.4, 76], [-75.4, -72.8, -78.4, -75.2]]) {
      pl(sciana, x0, x1, woz, w, 0.5)
      pl(sciana, u0, u1, woz, w, 0.5, [wsk(sciana, 2.8)])
      pl([[186, 240, 2], [197, 233, 2], [238, 240], [238, 254], [192, 254, 2]], x0, x1, woz, w, 0.4)
    }
    // poprzeczki: płyta za głowicą, belka u góry, dno
    pl([[lin[0] + 9.4, lin[1] + 2.4], [lin[0] + 9.4, lin[1] + 8, 1], [lin[0] + 16, lin[1] + 3.8, 2], [lin[0] + 54, lin[1] - 7.4, 2], [lin[0] + 54, lin[1] - 10], [lin[0] + 15, lin[1] - 1]], -73, 70.4, woz, w, 0.4)
    wal(3.4, -64, 62, lin[0] + 1.4, lin[1] + 5.4, mat('#9A9C9C', 0.3, { clearcoat: 0.5 }), w)
    wal(2.2, -73, 70.4, lin[0] + 1.4, lin[1] + 5.4, stal, w, 28)
    wal(2.4, -73, 70.4, 151, 232.8, stal, w, 28)
    pl([[172, 291.6, 1], [172, 285, 1], [176, 283, 1], [193, 287, 1.6], [194, 295.4, 1.4], [190, 296, 1]], -73, 70.4, woz, w, 0.5)
    pl([[193, 240, 1], [196.4, 240, 1], [197.4, 262, 1], [194, 262, 1]], -73, 70.4, woz, w, 0.4)

    // trzpienie: po lewej tarcze z zębami na wycięcia gilzy, po prawej stożki na sprężynach. Kolejność dzieci jak w GK420 (korzysta z niej gilza.ts).
    for (const [i, [tz, ty]] of [TRZP.gora, TRZP.dol].entries()) {
      const t = new THREE.Group()
      t.position.set(0, ty / 10, Z(tz))
      w.add(t)
      trzpienie.push(t)
      const wt = (r0: number, x0: number, x1: number, mt: THREE.Material, seg = 48, f = 0.05) => siatka(walec(r0 / 10, x0 / 10, x1 / 10, 0, 0, seg, f), mt, t)
      const s = new THREE.Shape()
      if (i === 0) {
        // zielone koło zębate nawijania taśmy
        const n = 34
        for (let j = 0; j < n * 4; j++) {
          const a = (j / (n * 4)) * Math.PI * 2
          const q = [1.34, 1.5, 1.5, 1.34][j % 4]
          if (j) s.lineTo(q * Math.cos(a), q * Math.sin(a))
          else s.moveTo(q, 0)
        }
      } else {
        // tarcza z ośmioma szczelinami: czujnik ruchu taśmy
        const n = 8
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2
          const h = 0.1
          for (const [q, u] of [[0.98, a + h * 1.6], [1.75, a + h], [1.75, a + Math.PI / 8], [1.75, a + Math.PI / 4 - h], [0.98, a + Math.PI / 4 - h * 1.6]] as P2[]) {
            if (j || q !== 0.98 || u > a + 0.2) s.lineTo(q * Math.cos(u), q * Math.sin(u))
            else s.moveTo(q * Math.cos(u), q * Math.sin(u))
          }
        }
      }
      const kg = new THREE.ExtrudeGeometry(s, { depth: i ? 0.14 : 0.62, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelOffset: -0.04, bevelSegments: 2 })
      kg.rotateY(Math.PI / 2)
      kg.translate(i ? -8.5 : -8.7, 0, 0)
      siatka(wygladz(kg, 0.35), i ? jasn : teal, t)
      wt(16.6, -65, -62.2, jasn)
      wt(12.4, -62.4, -57.4, jasn)
      for (let j = 0; j < 3; j++) {
        const z = siatka(new THREE.BoxGeometry(0.42, 0.2, 0.26), jasn, t)
        const a = (j * Math.PI * 2) / 3
        z.position.set(-5.95, 1.27 * Math.cos(a), 1.27 * Math.sin(a))
        z.rotation.x = -a
      }
      wt(6, -57.6, -54, jasn, 32)
      wt(3, -87.6, -53, stal, 24, 0.03)
      // prawy trzpień: stożek wchodzący w gilzę
      const pr = [[0, 40.6], [1.4, 41], [5.8, 47.4], [8.9, 52], [9.5, 53.4], [9.7, 55.6], [15.6, 56], [16, 56.7], [15.6, 57.4], [8.6, 57.8], [8.4, 70.4], [0, 70.6]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10))
      const lg = wygladz(new THREE.LatheGeometry(pr, 56), 0.5)
      lg.rotateZ(-Math.PI / 2)
      siatka(lg, jasn, t)
      const sprez = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, j) => { const u = j / 89; const a = u * Math.PI * 2 * 3.4; return new THREE.Vector3(5.8 + u * 1.2, 1.12 * Math.cos(a), 1.12 * Math.sin(a)) }))
      siatka(new THREE.TubeGeometry(sprez, 160, 0.05, 8), stal, t)
      if (i === 0) wt(11.2, -88.2, -86.6, mat('#1F6F67', 0.5), 48)
      // gniazda w ścianach
      wal(13, 72.8, 77.6, tz, ty, woz, w, 56, 0.6)
      wal(9, 77.4, 78, tz, ty, wozC, w, 40, 0.2)
      wal(14.6, -80, -75, tz, ty, woz, w, 56, 0.6)
    }
    // małe koła napędu pod kołem nawijania
    const zeb = (r: number, n: number, zr: number, y: number, x: number) => {
      const s = new THREE.Shape()
      for (let j = 0; j < n * 4; j++) {
        const a = (j / (n * 4)) * Math.PI * 2
        const q = (r - [1.1, 0, 0, 1.1][j % 4]) / 10
        if (j) s.lineTo(q * Math.cos(a), q * Math.sin(a))
        else s.moveTo(q * Math.cos(a), q * Math.sin(a))
      }
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 })
      e.rotateY(Math.PI / 2)
      e.translate(x / 10, y / 10, Z(zr))
      siatka(wygladz(e, 0.4), jasn, w)
      wal(2.2, x - 1, x + 5.6, zr, y, stal, w, 24, 0.3)
    }
    zeb(8.4, 20, 163.4, 250.6, -84)
    zeb(7.2, 17, 170.8, 237.2, -84.4)
    zeb(8.6, 21, 157.6, 235.6, -81)
    for (const [zr, y] of [[133, 262], [186, 250], [188, 282], [152, 283]] as P2[]) { wal(2.3, 75.8, 77.2, zr, y, stal, w, 24, 0.3); wal(2.3, -79.6, -78.2, zr, y, stal, w, 24, 0.3) }

    // ── ruch wózka: przy zamykaniu zjeżdża z klapą po łuku wokół zawiasu, prawie bez obrotu (na rysunkach Zebry trzpienie mają to samo
    //    ustawienie przy otwartej i zamkniętej klapie). Wspólny kod obraca wózek o WOZ.kat·(1 − k), z tego kąta liczę położenie.
    const KAT = (WOZ.kat * Math.PI) / 180
    const zw = O.zaw.o
    const A = TRZP.gora
    const przes: P2 = [LIN_ZAM[0] - LIN_OTW[0], LIN_ZAM[1] - LIN_OTW[1]]
    const C: P2 = [A[0] + przes[0], A[1] + przes[1]]
    const bieg = (p: P2): P2 => [Math.hypot(p[0] - zw[0], p[1] - zw[1]), Math.atan2(p[1] - zw[1], zw[0] - p[0])]
    const [ro, rz] = [bieg(A), bieg(C)]
    const uK = { value: 1 }
    const obr = new THREE.Matrix4()
    let taliaGotowa = false
    const stan = () => Math.max(0, Math.min(1, 1 - wo.rotation.x / KAT))
    const talia = () => {
      // taśma barwiąca (dokłada ją film.ts): przy zamkniętej klapie jej odcinek pod głowicą kładzie się poziomo na wałku
      const kal = w.children.slice(nW).find((q) => (q as THREE.Group).isGroup && q.children.some((c) => (c as THREE.Mesh).isMesh && !c.frustumCulled))
      if (!kal) return
      for (const c of kal.children as THREE.Mesh[]) {
        const mt = c.material as THREE.Material & { userData: { gc?: boolean } }
        if (!c.isMesh || mt.userData.gc) continue
        mt.userData.gc = true
        const stary = mt.onBeforeCompile
        mt.onBeforeCompile = (sh, r) => {
          stary?.call(mt, sh, r)
          sh.uniforms.uK = uK
          sh.vertexShader = `uniform float uK;
vec2 zwin(vec2 p, vec2 q, float a) { vec2 r = q - p; float c = cos(a), s = sin(a); return vec2(r.x * c - r.y * s, r.x * s + r.y * c); }
float waga(vec2 r) { float d = length(r); return r.y > 0. ? (1. - smoothstep(.8, 2.1, r.y)) * smoothstep(-1.4, -.7, r.x) : 1. - smoothstep(1.3, 3., d); }
` + sh.vertexShader
            .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
{ vec2 L = vec2(${Z(lin[0]).toFixed(4)}, ${(lin[1] / 10).toFixed(4)}); vec2 r = position.zy - L; float a = ${KAT.toFixed(5)} * (1. - uK) * waga(r); objectNormal.zy = zwin(vec2(0.), objectNormal.zy, -a); }`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec2 L = vec2(${Z(lin[0]).toFixed(4)}, ${(lin[1] / 10).toFixed(4)}); float a = ${KAT.toFixed(5)} * (1. - uK) * waga(position.zy - L); transformed.zy = L + zwin(L, position.zy, -a); }`)
        }
        mt.customProgramCacheKey = () => 'gc420t-tasma'
        mt.needsUpdate = true
      }
      taliaGotowa = true
    }
    wo.updateMatrix = () => {
      const k = stan()
      uK.value = k
      if (!taliaGotowa || kalka(w) !== ileK) { talia(); ileK = kalka(w) }
      const [r, a] = [rz[0] + (ro[0] - rz[0]) * k, rz[1] + (ro[1] - rz[1]) * k]
      const T: P2 = [zw[0] - r * Math.cos(a), zw[1] + r * Math.sin(a)]
      wo.matrix.makeTranslation(0, (WOZ.o[1] + T[1] - A[1]) / 10, Z(WOZ.o[0]) - (T[0] - A[0]) / 10)
      wo.matrixWorldNeedsUpdate = true
    }
    let ileK = -1
    const kalka = (r: THREE.Object3D) => r.children.slice(nW).reduce((s, q) => s + 1 + q.children.length, 0)
    // głowica obraca się wokół linii grzejnej: pionowa przy otwartej, czołem w dół przy zamkniętej
    for (const q of w.children.slice(0, nG)) {
      q.updateMatrix = function (this: THREE.Object3D) {
        this.matrix.compose(this.position, this.quaternion, this.scale)
        const k = stan()
        if (k < 0.9999) {
          const [y, z] = [lin[1] / 10, Z(lin[0])]
          obr.makeTranslation(0, y, z).multiply(new THREE.Matrix4().makeRotationX(KAT * (1 - k))).multiply(new THREE.Matrix4().makeTranslation(0, -y, -z))
          this.matrix.premultiply(obr)
        }
        this.matrixWorldNeedsUpdate = true
      }
    }
    const nW = w.children.length
    void nW
  }

  tlo.forEach((q) => (q.userData.y = q.position.y))
  const rodzicGl = typ === 't' ? wozek!.children[0] : K
  const iGl = rodzicGl.children.findIndex((q) => (q as THREE.Mesh).material === glowicaM[0])
  const glowica = rodzicGl.children.slice(iGl, iGl + nG)
  return { prowL, prowP, czujnik, wal: walG, wozek, trzpienie, glowicaM, glowica, pas, tlo, blokada }
}
