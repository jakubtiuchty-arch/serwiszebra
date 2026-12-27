import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { Zbior, type Bryla, type P2, type V3 } from './skorupa-gk'

// Wnętrze GK420d i GK420t: klapa od spodu z głowicą (d) albo wózek taśmy barwiącej z głowicą (t), pulpit z wałkiem i czujnikiem,
// komora rolki i turkusowe prowadnice z uchwytami. Wymiary w milimetrach rysunku (zr od czoła, y nad blatem, x od osi):
// z rysunku otwartej drukarki w instrukcji, układ części z rysunków „Printer Features”.

/** stałe części wspólnych: oś wałka [zr, y]; oś piasty uchwytów; szczelina czujnika w pulpicie; koniec pulpitu; wanna na rolkę */
export const WN = {
  d: { wal: [12.6, 72.6] as P2, walX: [-56.6, 56.6] as P2, zebX: -66.7, piasta: [133.5, 92.5] as P2, szcz: { zr: [27, 32] as P2, x: [-9, 13] as P2 }, czuj: 2.5, pul: [20.5, 50] as P2, hw: 81.2, wanna: { o: [133.5, 86.8] as P2, r: 57.4 }, prow: 43 },
  t: { wal: [42, 84.2] as P2, walX: [-55, 55] as P2, zebX: -64, piasta: [169.5, 104.3] as P2, szcz: { zr: [70, 75] as P2, x: [-9, 11] as P2 }, czuj: 0.5, pul: [50.5, 98] as P2, hw: 91, wanna: { o: [169.5, 98.6] as P2, r: 60.2 }, prow: 43 },
}
export const RW = 5.8
/** wózek taśmy ma własną oś obrotu w głębi podstawy */
export const WOZ = { o: [209, 100.5] as P2, kat: 90 }
/** trzpienie w układzie otwartego wózka: górny odbiorczy i dolny podający */
export const TRZP = { gora: [247, 259.5] as P2, dol: [224.4, 220.7] as P2 }

export type Mat = { obud: THREE.Material; czarny: THREE.Material; zolty: THREE.Material; lustro: THREE.Material }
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
  /** tło szczeliny wylotowej w klapie (tu puste: cień w szczelinie robi zewn-gk) */
  tlo: THREE.Mesh[]
}

type Pkt = [number, number, number?]
export const wnetrze = (b: Bryla, typ: 'd' | 't', K: THREE.Group, B: THREE.Group, G: THREE.Group, m: Mat, nazwa: string): Wnetrze => {
  void nazwa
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
  const pol = mat('#22262B', 0.46, { clearcoat: 0.15, clearcoatRoughness: 0.35 }) // gładkie tworzywo wewnątrz
  const rama = mat('#2B3036', 0.42, { clearcoat: 0.2, clearcoatRoughness: 0.3 })
  const jasny = mat('#4A5058', 0.42, { clearcoat: 0.2, clearcoatRoughness: 0.3 })
  const ciem = mat('#15171A', 0.45, { clearcoat: 0.2, clearcoatRoughness: 0.4 })
  const guma = mat('#0C0D0E', 0.86, { specularIntensity: 0.35 })
  const stal = mat('#C9CDD1', 0.28, { metalness: 0.95 })
  const zol = m.zolty // u Zebry w tej serii: turkus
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

  // ───────── klapa od spodu: powłoka wewnętrzna 2,6 mm pod zewnętrzną, płaska krawędź i okno od środka
  /** obrys szwu wsunięty o d mm do środka: [x, zr] dla x ≥ 0, od środka czoła do zawiasu */
  const obrys = (s: V3[], d: number): P2[] => s.map((p, i): P2 => {
    const [q0, q1] = [s[Math.max(0, i - 1)], s[Math.min(s.length - 1, i + 1)]]
    const [tx, tz] = [q1[0] - q0[0], q1[2] - q0[2]]
    const l = Math.hypot(tx, tz) || 1
    return [p[0] - (tz / l) * d, p[2] + (tx / l) * d]
  })
  /** płaska listwa wzdłuż szwu między obrysem i linią x = hw (albo drugim obrysem) */
  const listwa = (s: V3[], d0: number, wewn: (p: P2, i: number) => P2, dy: number, od: number, doo: number, mt: THREE.Material, r: THREE.Object3D, xmin = -1) => {
    const A = obrys(s, d0)
    const idx = A.map((_, i) => i).filter((i) => A[i][1] >= od && A[i][1] <= doo && A[i][0] >= xmin)
    for (const zn of [1, -1]) {
      const T = new Zbior()
      const zew = idx.map((i): V3 => [(zn * A[i][0]) / 10, (S(A[i][1]) + dy) / 10, Z(A[i][1])])
      const wew = idx.map((i): V3 => { const q = wewn(A[i], i); return [(zn * q[0]) / 10, (S(q[1]) + dy) / 10, Z(q[1])] })
      T.plat([zew, wew])
      siatka(T.geometria(0), mt, r)
    }
  }
  const { k: kl } = b
  const nf = b.NF
  {
    const T = new Zbior()
    const gr = 2.7
    const rz: [V3[], number, number][] = [[kl.s, gr, 0], [kl.A1, gr, 0.6], [kl.B1, gr, 1.4], [kl.B2, gr, 2.2], [kl.C1, gr, 2.4], [kl.C2, gr, 2.6]]
    const W = rz.map(([r, d, dy]) => obrys(r, d).map(([x, zr], i): V3 => [x, r[i][1] - dy, zr]))
    const spod = typ === 'd' ? O.szcz.y[1] : 0
    const cm = (p: V3): V3 => [p[0] / 10, Math.max(p[1], p[0] < O.szcz.x ? spod : 0) / 10, Z(p[2])]
    for (const zn of [1, -1]) T.plat(W.map((r) => r.map(([x, y, z]) => cm([Math.max(0, x), y, z])).map(([x, y, z]): V3 => [zn * x, y, z])))
    // sufit
    const g = W[5].slice(nf)
    const dz = 40
    T.plat(g.map(([x, y, zr]) => Array.from({ length: 9 }, (_, i): V3 => [((i / 4 - 1) * x) / 10, y / 10, Z(zr)])))
    void dz
    siatka(T.geometria(0.6), pol, K)
    // okno od środka: ciemna, błyszcząca tafla w ramce
    const od = typ === 'd' ? 56 : 84
    const doo = typ === 'd' ? 196 : 238
    const gg = g.filter((p) => p[2] > od && p[2] < doo)
    const xo = typ === 'd' ? 62 : 68
    const O1 = new Zbior()
    O1.plat(gg.map(([, y, zr]) => [-xo, -xo / 2, 0, xo / 2, xo].map((x): V3 => [x / 10, (y - 0.5) / 10, Z(zr + (zr > 150 ? -0.5 : 0))])))
    siatka(O1.geometria(0.8), m.lustro, K)
    for (const zn of [-1, 1]) {
      const R1 = new Zbior()
      R1.plat([[xo - 0.4, 0], [xo - 0.4, -2.4], [xo + 2, -2.4], [xo + 2, 0]].map(([x, d]) => gg.map(([, y, zr]): V3 => [(zn * x) / 10, (y - 0.3 + d) / 10, Z(zr + (zr > 150 ? d * 0.8 : 0))])))
      siatka(R1.geometria(0.6), rama, K)
    }
  }
  // zakładka za bocznym szwem: zasłania wnętrze widziane z boku przez szparę
  if (typ === 'd') {
    const P = obrys(kl.s, 1.6).filter(([, zr]) => zr > 46 && zr < 170)
    for (const zn of [1, -1]) {
      const T = new Zbior()
      T.plat([-0.55, 3.2].map((dy) => P.map(([x, zr]): V3 => [(zn * x) / 10, (S(zr) + dy) / 10, Z(zr)])))
      siatka(T.geometria(0), new THREE.MeshBasicMaterial({ color: '#0A0B0D', side: THREE.DoubleSide }), K)
    }
  }
  // krawędź klapy
  listwa(kl.s, 0.2, (p, i) => obrys(kl.s, i > nf + 6 ? 6.4 : 3)[i], 0.2, typ === 'd' ? 2 : 0, 400, rama, K)
  if (typ === 'd') {
    // czoło klapy od spodu: płyta wokół głowicy z naklejkami, wkrętami i kieszeniami
    const A = obrys(kl.s, 0.6)
    const pr = A.filter(([x, zr]) => x > 58 && zr < 44)
    const pol2: Pkt[] = [[59.4, 3.4], ...pr.map(([x, zr]): Pkt => [x, zr]), [pr[pr.length - 1][0] - 0.2, 46.5], [59.4, 46.5]]
    const kwad = (x: number, z: number, w: number, h: number): Pkt[] => [[x - w / 2, z - h / 2, 0.4], [x - w / 2, z + h / 2, 0.4], [x + w / 2, z + h / 2, 0.4], [x + w / 2, z - h / 2, 0.4]]
    for (const zn of [-1, 1]) {
      const q = (P: Pkt[]): Pkt[] => P.map(([x, z, r]) => [zn * x, z, r])
      wSzwie(q(pol2), [q(kwad(63.4, 12.6, 4.4, 12)), q(kwad(70.4, 20.6, 4.6, 2.6)), q(kwad(64.6, 40.6, 2.6, 6))], 0.35, 1.6, jasny, K)
      for (const [x, z, w, h] of [[63.4, 12.6, 5, 12.6], [70.4, 20.6, 5.2, 3.2], [64.6, 40.6, 3.2, 6.6]]) kostka(zn * x - w / 2, zn * x + w / 2, z - h / 2, z + h / 2, S(z) + 3, S(z) + 4, czern, K, 0.05)
      // wkręty
      for (const [x, zr] of [[72.6, 14], [79.6, 55]]) {
        const y = S(zr) + 0.3
        const c = siatka(walec(0.27, -0.06, 0.06, 0, 0, 28, 0.03), stal, K)
        c.rotation.z = Math.PI / 2
        c.position.set((zn * x) / 10, y / 10, Z(zr))
        for (const o of [0, Math.PI / 2]) {
          const r = siatka(new THREE.PlaneGeometry(0.32, 0.07), czern, K, false)
          r.position.set((zn * x) / 10, (y - 0.66) / 10, Z(zr))
          r.rotation.set(Math.PI / 2, 0, o)
        }
      }
      // naklejka ostrzegawcza „gorąca powierzchnia”
      const nk = plotno(160, 140)
      const c = nk.getContext('2d')!
      c.fillStyle = '#F2C200'
      c.strokeStyle = '#111'
      c.lineWidth = 9
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(80, 10)
      c.lineTo(150, 130)
      c.lineTo(10, 130)
      c.closePath()
      c.fill()
      c.stroke()
      c.lineWidth = 6
      for (const x of [62, 80, 98]) { c.beginPath(); c.moveTo(x, 104); c.bezierCurveTo(x - 12, 90, x + 12, 78, x, 60); c.stroke() }
      c.beginPath(); c.moveTo(48, 114); c.lineTo(112, 114); c.stroke()
      const nn = tabl(nk, 8, 7, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
      nn.position.set((zn * 68.6) / 10, (S(30) + 0.22) / 10, Z(30))
      nn.rotation.set(Math.PI / 2, 0, 0)
      nn.scale.y = -1
      K.add(nn)
    }
    // kieszeń głowicy i listwa z górnym czujnikiem przerwy
    wneka([[4.4, 76.6], [4.4, 95], [33, 95], [33, 78]], -59.4, 59.4, czern, K)
    pl([[32.6, 77.2, 0.6], [32.6, 84], [47.6, 86], [49.6, 79.4, 1.2], [46.6, 77.4, 1]], -59.4, 59.4, jasny, K, 0.3)
    pl([[47, 78, 0.6], [47, 80], [54.6, 82.6], [54.6, 79.8, 0.8]], -66, 66, rama, K, 0.3)
    for (const zn of [-1, 1]) kostka(zn * 48 - 9, zn * 48 + 9, 28.4, 33.4, 77.4, 82, rama, K, 0.6)
    // głowica: płyta 2 mm w głębi, linia grzejna dokładnie nad osią wałka
    const y0 = N.wal[1] + RW + 0.35
    const g = plytaGlow(119, 21)
    g.position.set(-0.15, y0 / 10, Z(N.wal[0] - 6.4 + 10.5))
    g.rotation.set(Math.PI / 2, 0, 0)
    K.add(g)
    kostka(-59.6, 59.3, 6.4, 27, y0 + 0.1, y0 + 8, mat('#3C4147', 0.4, { metalness: 0.6 }), K, 0.3)
    // złącza z pinami na końcach
    for (const x of [-58.5, 33.5]) {
      kostka(x, x + 24.5, 27.6, 30.8, y0 - 0.2, y0 + 6, mat('#B5651F', 0.5), K, 0.3)
      for (let i = 0; i < 13; i++) kostka(x + 1 + i * 1.8, x + 1.9 + i * 1.8, 26.8, 30.9, y0 - 0.8, y0 + 0.5, mat('#E08A34', 0.4), K, 0.1)
    }
    // górny czujnik przerwy w środku listwy
    kostka(-1.6, 7.6, 34.6, 42.2, 76.5, 78, ciem, K, 0.5)
    for (const [x, r] of [[1, 1.5], [5, 1.1]]) {
      const c = siatka(new THREE.CircleGeometry(r / 10, 28), mat('#5A1A16', 0.15, { clearcoat: 1 }), K, false)
      c.position.set(x / 10, 7.644, Z(38.4))
      c.rotation.x = Math.PI / 2
    }
    // haki zatrzasku skierowane w dół
    for (const x of [-76.5, 76.5]) pl([[37.4, S(39) + 2], [37.4, 68.6], [35.6, 67.4], [37.6, 63.4], [41, 62.6], [43.2, 66], [43.2, S(43) + 2]], x - 2, x + 2, jasny, K, 0.3)
  } else {
    // belki i gniazda zatrzasków wewnątrz klapy
    pl([[15, 137, 1], [15, 140], [30, 150], [32, 147, 1]], -72, 72, rama, K, 0.5)
    for (const zn of [-1, 1]) {
      kostka(zn * 89 - 4, zn * 89 + 4, 34, 50, 90, 112, rama, K, 1)
      kostka(zn * 87 - 5, zn * 87 + 5, 38, 46, 96, 104, zol, K, 1)
    }
  }
  const pas = new THREE.Group()
  B.add(pas)

  // ───────── podstawa: krawędź, pulpit, wałek
  const { p: ps } = b
  const hw = N.hw
  const [p0, p1] = N.pul
  const [wz, wy] = N.wal
  const [s0, s1] = N.szcz.zr
  const [sx0, sx1] = N.szcz.x
  const dP = typ === 'd' ? -0.7 : 0.4 // pulpit względem szwu
  const tyl0 = typ === 'd' ? 190.4 : 229.5
  const trP = typ === 'd' ? 62.4 : 66
  // grubość krawędzi: jasna listwa wzdłuż szwu, od pulpitu do zawiasu
  listwa(ps.s, 0.15, (q) => [Math.min(hw, q[0] - 2.4), q[1]], -0.5, typ === 'd' ? 44 : 60, 400, jasny, B)
  listwa(ps.s, 0.15, (_, i) => obrys(ps.s, 2.6)[i], -0.5, typ === 'd' ? 2 : 0, typ === 'd' ? 46 : 62, jasny, B, 57.6) // środek zostaje wolny: tędy wychodzą etykiety
  const Ob = obrys(ps.s, 1.4)
  if (typ === 'd') {
    const pr = Ob.filter(([x, zr]) => x > trP + 0.3 && zr < p1)
    const dzS: Pkt[] = [[sx0, s0], [sx0, s1], [sx1, s1], [sx1, s0]]
    const kw = (x: number): Pkt[] => [[x - 3.4, 31], [x - 3.4, 38], [x + 3.4, 38], [x + 3.4, 31]]
    wSzwie([[trP, p0], [trP, 3.2], ...pr.map(([x, zr]): Pkt => [x, zr]), [hw, p1], [-hw, p1], ...pr.slice().reverse().map(([x, zr]): Pkt => [-x, zr]), [-trP, 3.2], [-trP, p0]], [dzS, kw(73), kw(-73)], dP, -1.5, rama, B)
    for (const x of [-73, 73]) { kostka(x - 4, x + 4, 30, 39, S(35) - 6, S(35) - 5, czern, B, 0.05); kostka(x - 1.2, x + 1.2, 33, 36, S(35) - 5, S(35) - 1.4, jasny, B, 0.3) }
  } else {
    const pr = Ob.filter(([x, zr]) => x > trP + 0.3 && zr < p1)
    wSzwie([[trP, p0], [trP, 3.4], ...pr.map(([x, zr]): Pkt => [x, zr]), [hw, p1], [-hw, p1], ...pr.slice().reverse().map(([x, zr]): Pkt => [-x, zr]), [-trP, 3.4], [-trP, p0]], [[[sx0, s0], [sx0, s1], [sx1, s1], [sx1, s0]]], dP, -1.5, rama, B)
  }
  wneka([[s0 - 0.4, S(s0) + dP - 0.6], [s0 - 0.4, S(s0) - 8], [s1 + 0.4, S(s0) - 8], [s1 + 0.4, S(s1) + dP - 0.6]], sx0 - 0.4, sx1 + 0.4, czern, B)
  wneka([[typ === 'd' ? 2.4 : 3, typ === 'd' ? S(3) + dP : 73.2], [typ === 'd' ? 2.6 : 3.4, 58], [p0 + 0.5, 58], [p0 + 0.5, S(p0) + dP - 0.6]], -trP - 0.2, trP + 0.2, ciem, B, true, true)
  if (typ === 'd') for (const x of [-63.3, 63.3]) kostka(x - 6.5, x + 6.5, 4.6, 5.6, 58, 73, czern, B, 0.05) // nic nie prześwituje przez szew obok wylotu
  // listwy prowadzące papier
  if (typ === 'd') {
    for (let x = -51.75; x <= 52; x += 11.5) {
      pl([[p0 - 1.4, S(p0) + dP - 1], [p0 - 0.6, S(p0) + dP + 1.7, 1.2], [25.6, S(25) + dP + 1.7, 1], [26.4, S(26) + dP - 0.3]], x - 1.1, x + 1.1, jasny, B, 0.6)
      pl([[33.4, S(33) + dP - 0.4], [34, S(34) + dP + 1.4, 1], [37.8, S(38) + dP + 1.4, 1], [38.6, S(38) + dP - 0.4]], x + 4.6, x + 7, jasny, B, 0.6)
      pl([[42.4, S(42) + dP - 0.4], [43, S(43) + dP + 1.4, 1], [p1 + 0.4, S(p1) + dP + 0.9, 2], [p1 + 6.8, S(p1) + dP - 1.6, 3], [p1 + 11, S(p1) - 6], [p1 + 8, S(p1) - 6], [p1, S(p1) + dP - 1.2]], x - 1.1, x + 1.1, jasny, B, 0.6)
    }
    pl([[p0 - 0.9, S(p0) + dP - 1.6], [p0 - 0.9, S(p0) + dP + 0.7, 0.4], [p0 + 1.2, S(p0) + dP + 0.7, 0.4], [p0 + 1.4, S(p0) + dP - 1]], -60, 60, jasny, B, 0.3)
  } else {
    // ukośne wypusty w trzech rzędach
    for (const [r, zr] of [[0, 55], [1, 63.6], [2, 80], [3, 89]]) for (let x = -52; x <= 54; x += 9.6) {
      const g = new Zbior()
      const [a, c] = [x + (r % 2) * 3.2, x + (r % 2) * 3.2 - 2.6]
      const R = (zz: number, xx: number, h: number, w: number): V3[] => [-w, -w * 0.5, w * 0.5, w].map((d, i): V3 => [(xx + d) / 10, (S(zz) + dP + (i % 3 ? h : -0.2)) / 10, Z(zz)])
      g.plat([R(zr - 0.4, a, -0.2, 0.6), R(zr + 0.4, a - 0.2, 1.15, 0.8), R(zr + 6, c + 0.2, 1.15, 0.8), R(zr + 6.8, c, -0.2, 0.6)])
      siatka(g.geometria(0.5), jasny, B)
    }
    // pochyła listwa odrywania z ząbkami między wałkiem a wylotem
    const dol: P2 = [2.2, 73.6]
    const gor: P2 = [34.6, 83.6]
    pl([dol, gor, [35, 82], [3, 71.8]] as Pkt[], -60.5, 60.5, rama, B, 0.2)
    const a = Math.atan2(gor[1] - dol[1], gor[0] - dol[0])
    const zab = plotno(1210, 110)
    const c = zab.getContext('2d')!
    c.fillStyle = 'rgba(6,7,9,.85)'
    for (let x = 14; x < 1190; x += 36) { c.beginPath(); c.moveTo(x, 104); c.lineTo(x + 15, 104); c.lineTo(x + 31, 8); c.lineTo(x + 16, 8); c.fill() }
    const t = tabl(zab, 121, 11, { transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })
    t.position.set(0, (dol[1] + Math.sin(a) * 6.4 + 0.1) / 10, Z(dol[0] + Math.cos(a) * 6.4))
    t.rotation.x = -Math.PI / 2 + a
    B.add(t)
    // wysokie narożniki podstawy: osłona napędu po lewej, czujnik otwartej głowicy po prawej
    for (const zn of [-1, 1]) {
      const h = zn < 0 ? 0 : -3.4
      const [xa, xb] = zn < 0 ? [-88.4, -69] : [69, 88.4]
      pl([[13.4, 78], [13.6, 96.4 + h, 1.6], [49, 96.5 + h, 7], [55, 93 + h, 4], [60.5, 82]], xa, xb, jasny, B, 1.6)
      const ok = tabl(plotno(4, 4), 12, 7, { color: '#0A0B0D' })
      ok.position.set((xa + xb) / 20, (96.55 + h) / 10, Z(27))
      ok.rotation.x = -Math.PI / 2
      B.add(ok)
      kostka((xa + xb) / 2 - 2, (xa + xb) / 2 + 2, 25, 29, 94.6 + h, 96.7 + h, zn < 0 ? rama : zol, B, 0.4)
    }
  }
  pl([[s1 + 0.6, S(s1) + dP - 0.2], [s1 + 0.6, S(s1) + dP + 0.7, 0.3], [s1 + 1.5, S(s1) + dP + 0.7, 0.3], [s1 + 1.7, S(s1) + dP - 0.2]], sx0, sx1, jasny, B, 0.2)
  // wałek z osią i zębatką
  const walG = new THREE.Group()
  walG.position.set(0, wy / 10, Z(wz))
  B.add(walG)
  const w0 = (r: number, x0: number, x1: number, mt: THREE.Material, seg = 56) => siatka(walec(r / 10, x0 / 10, x1 / 10, 0, 0, seg, 0.03), mt, walG)
  w0(RW, N.walX[0], N.walX[1], guma, 72)
  w0(2.6, N.zebX - 1, N.walX[1] + (typ === 'd' ? 8 : 9), stal, 32)
  {
    const s = new THREE.Shape()
    const n = 26
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * Math.PI * 2
      const r = [0.56, 0.68, 0.68, 0.56][i % 4]
      if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a))
      else s.moveTo(r, 0)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 })
    g.rotateY(Math.PI / 2)
    g.translate((N.zebX - (typ === 'd' ? 2 : 0.5)) / 10, 0, 0)
    siatka(wygladz(g, 0.4), mat('#3A3E43', 0.45), walG)
    w0(4.6, N.walX[1] + 1.2, N.walX[1] + 3.4, jasny, 40)
    w0(4.6, N.walX[0] - 3.4, N.walX[0] - 1.2, jasny, 40)
  }
  // uchwyty wałka
  if (typ === 'd') {
    for (const [x0, x1] of [[-62, -58.2], [58.2, 62]]) {
      pl([[2.8, 70], [3.5, 84.4, 0.6], [6.6, 84.4, 0.8], [7.9, 83.2, 0.8], [9.2, 77.4, 1], [9.4, 70]], x0, x1, jasny, B, 0.4)
      pl([[8, 70], [8.6, 75.6, 1], [16, 75.4, 1], [18.6, 73, 1], [18.6, 70]], x0, x1, rama, B, 0.4)
    }
  } else {
    for (const [x0, x1] of [[-62, -57.8], [57.8, 62]]) {
      pl([[35.4, 76], [35.4, 87.4, 1], [38, 91.4, 1.6], [46, 91.4, 2], [48.9, 86, 1], [48.9, 78]], x0, x1, rama, B, 0.5)
      pl([[36.4, 88], [36.8, 94.4, 0.6], [41, 94.4, 0.6], [41, 88]], x0 + 0.6, x1 - 0.6, jasny, B, 0.3)
    }
  }
  // dolny czujnik znacznika: czarna kostka z dwoma okienkami
  const czujnik = new THREE.Group()
  czujnik.position.x = N.czuj / 10
  B.add(czujnik)
  {
    const y = S(s0) + dP
    pl([[s0 + 0.2, y - 2], [s0 + 0.2, y + 0.7, 0.4], [s1 - 0.2, y + 0.9, 0.4], [s1 - 0.2, y - 2]], -5.6, 5.6, ciem, czujnik, 0.3)
    const k = plotno(256, 128)
    const c = k.getContext('2d')!
    c.fillStyle = '#1A1C1F'
    c.fillRect(0, 0, 256, 128)
    for (const [x, f] of [[26, '#5B2220'], [138, '#2B3440']] as [number, string][]) {
      c.fillStyle = '#050506'
      c.fillRect(x - 6, 20, 104, 88)
      c.fillStyle = f
      c.fillRect(x + 6, 32, 80, 64)
      c.fillStyle = 'rgba(255,255,255,.25)'
      c.fillRect(x + 14, 38, 26, 14)
    }
    const q = tabl(k, 8, 4, { roughness: 0.15, clearcoat: 0.9 })
    q.position.set(0, (y + 0.95) / 10, Z((s0 + s1) / 2))
    q.rotation.x = -Math.PI / 2 + 0.05
    czujnik.add(q)
  }

  // ───────── komora rolki
  {
    const { o, r } = N.wanna
    const yp = S(p1) + dP
    const a0 = 180 + (Math.asin((o[1] - (typ === 'd' ? 56 : 60)) / r) * 180) / Math.PI
    const L = luk(o, r, a0, 352)
    const tylY = S(tyl0) - 1
    const zej: P2[] = typ === 'd' ? [[p1 - 0.5, yp], [p1 + 2, yp - 0.3], [p1 + 5, yp - 1.2], [p1 + 8, yp - 3], [p1 + 11, yp - 6], [p1 + 13.8, yp - 10]] : [[p1 - 0.5, yp], [p1 + 3, yp - 0.6], [p1 + 8, yp - 3], [p1 + 15, yp - 7.6], [p1 + 23, yp - 14.4]]
    const P: P2[] = [...zej, ...L]
    P.push([tyl0 + 1, tylY - 5], [tyl0, tylY])
    wneka(P, -hw, hw, pol, B, false, true)
    // ściany boczne: pas od krawędzi podstawy do dna wanny
    const Q = P.filter((q, i) => P.slice(0, i).every((p) => p[0] < q[0] - 0.05))
    for (const x of [-hw, hw]) {
      const T = new Zbior()
      const rz = (f: (q: P2) => number): V3[] => Q.map((q) => [x / 10, f(q) / 10, Z(q[0])])
      T.plat([rz((q) => Math.max(q[1], S(q[0]) - 0.6)), rz((q) => q[1])])
      siatka(T.geometria(0.2), pol, B)
    }
  }

  // ───────── turkusowe prowadnice z uchwytami rolki; ścianka przy rolce ma x = 0, reszta idzie na zewnątrz
  const uchwyt = (zn: 1 | -1) => {
    const g = new THREE.Group()
    const [hz, hy] = N.piasta
    const X = (a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
    const elip = (o: P2, a: number, c: number, kat: number, n = 40): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const [u, v] = [a * Math.cos(t), c * Math.sin(t)]; return [o[0] + u * Math.cos(kat) - v * Math.sin(kat), o[1] + u * Math.sin(kat) + v * Math.cos(kat)] })
    // obrys ramienia z rysunku bocznego otwartej drukarki, dół schodzi do wanny
    const zew: Pkt[] = typ === 'd'
      ? [[48.2, 79.4, 1], [48.2, 82.4, 0.8], [54.6, 86, 0.8], [55.6, 85.6, 0.4], [55.6, 81.8, 1], [59, 82.8], [122, 101.8, 6], [131, 103.4, 7], [139.6, 100.4, 7], [145.6, 92.4, 7], [147, 84], [145.4, 70], [138, 50, 9], [122, 38, 14], [104, 38.6, 14], [90, 50, 12], [80, 65, 8], [66, 73, 5], [57, 76.4, 1], [52, 80.6, 0.6], [51.4, 79.8, 0.4]]
      : [[113, 90.4, 1], [135, 105.5, 3], [154.6, 118, 4], [158.4, 119, 3], [162, 118.2, 4], [174, 113.4, 6], [180.4, 105, 6], [182, 96], [179, 78], [170, 58, 10], [152, 46, 14], [134, 48, 14], [122, 60, 12], [112, 76, 8]]
    const srod: P2 = typ === 'd' ? [112, 78] : [150, 84]
    // obrys wewnętrzny: przesunięty o grubość ścianki obrzeża
    const wew: Pkt[] = zew.map(([a, y, r], i) => {
      const [q0, q1] = [zew[(i - 1 + zew.length) % zew.length], zew[(i + 1) % zew.length]]
      const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1
      const n: P2 = [(q1[1] - q0[1]) / l, -(q1[0] - q0[0]) / l]
      const s = (srod[0] - a) * n[0] + (srod[1] - y) * n[1] > 0 ? 1 : -1
      return [a + n[0] * 2.4 * s, y + n[1] * 2.4 * s, r ? Math.max(0.2, r - 1.6) : r]
    })
    // haczyk na czole (d) ma być pełny, więc obrys wewnętrzny zaczyna się za nim
    const wewn: Pkt[] = typ === 'd' ? [[60, 80.4, 1], ...wew.slice(6, 17), [66, 76, 3]] : wew
    const mo: P2 = typ === 'd' ? [104, 60] : [138, 72]
    const [mr, mk]: [P2, number] = typ === 'd' ? [[14.5, 13], 0.3] : [[15, 13.4], 0.5]
    pl(zew, ...X(0, 2.2), zol, g, 0.5, [elip(mo, mr[0], mr[1], mk)])
    {
      // misa: gładkie wgłębienie w kolanku
      const p: number[] = []
      const I: number[] = []
      const [nr, na] = [12, 40]
      for (let i = 0; i <= nr; i++) {
        const q = i / nr
        elip(mo, (mr[0] + 0.5) * q + 0.001, (mr[1] + 0.5) * q + 0.001, mk, na).forEach(([a, y]) => p.push((zn * (0.25 + 7.2 * (1 - q ** 2.4))) / 10, y / 10, Z(a)))
      }
      for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const [a, c] = [i * na + j, i * na + ((j + 1) % na)]; I.push(a, a + na, c, c, a + na, c + na) }
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      q.setIndex(I)
      q.computeVertexNormals()
      siatka(q, zol, g)
    }
    pl(zew, ...X(1.8, 11), zol, g, 0.6, [wewn])
    const zebro = (a: P2, c: P2, d = 1.4) => {
      const l = Math.hypot(c[0] - a[0], c[1] - a[1])
      const [nx, ny] = [(-(c[1] - a[1]) / l) * (d / 2), ((c[0] - a[0]) / l) * (d / 2)]
      pl([[a[0] + nx, a[1] + ny], [c[0] + nx, c[1] + ny], [c[0] - nx, c[1] - ny], [a[0] - nx, a[1] - ny]], ...X(1.8, 9), zol, g, 0.2)
    }
    if (typ === 'd') {
      for (const [a, c] of [[[82, 87], [79, 68]], [[104, 93], [96, 75]], [[104, 88], [130, 88]], [[118, 74], [144, 74]], [[122, 72], [118, 42]]] as [P2, P2][]) zebro(a, c)
    } else {
      for (const [a, c] of [[[158.4, 117], [158.4, 92]], [[142, 106], [152, 92]], [[166, 101], [158, 92]], [[158, 92], [180, 92]], [[152, 84], [150, 50]], [[152, 80], [176, 74]]] as [P2, P2][]) zebro(a, c)
    }
    wal(5.4, ...X(1.8, 9.6), hz, hy, zol, g)
    wal(3, ...X(9.2, 10), hz, hy, mat('#2E6674', 0.5), g, 24, 0.2)
    // piasta wchodząca w gilzę rolki
    const st = siatka(new THREE.LatheGeometry([[0, 7], [3.4, 7], [4.4, 6.2], [5.6, 0.6], [7.6, 0]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10)), 40), zol, g)
    st.rotation.z = (zn * Math.PI) / 2
    st.position.set(0, hy / 10, Z(hz))
    if (typ === 't') {
      // niska prowadnica na końcu pulpitu i pokrętło ogranicznika
      pl([[88, 85.6], [88, 93.6, 1.4], [104, 95.4, 2], [116, 91, 3], [116, 84]], ...X(0, 3), zol, g, 0.5)
      pl([[88, 85.6], [88, 93.6, 1.4], [92, 94.2, 1], [92, 85.6]], ...X(0, 13), zol, g, 0.5)
      if (zn > 0) for (let i = 0; i < 9; i++) kostka(4 + i, 4.6 + i, 95, 103, 86, 90.6, ciem, g, 0.15)
      if (zn > 0) kostka(3.6, 13, 95.4, 102.6, 85.6, 90, jasny, g, 0.3)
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
    const czsc = mat('#1C1F23', 0.42, { clearcoat: 0.25, clearcoatRoughness: 0.35 })
    const szar = mat('#33383F', 0.44, { clearcoat: 0.2, clearcoatRoughness: 0.35 })
    // ściany boczne: górna płyta z trzpieniami i dolna, szersza, z łukiem u góry
    const gorna: Pkt[] = [[197.4, 280.2, 1], [236, 279.8, 6], [252.6, 273.6, 3], [250.4, 224], [246, 222], [225, 237], [205, 232], [194.6, 226]]
    const dolna: Pkt[] = [[194.7, 226], [201, 231], [209, 234.8], [218, 237.2], [228, 237.6], [235, 235.6], [241, 230.8], [246, 225.4], [249.8, 222], [240, 130], [228, 110, 5], [221, 92], [189, 92], [191.4, 101], [195.4, 112], [199, 126], [201.2, 140], [202.1, 154], [201.3, 166], [199, 179], [196.4, 189], [194.3, 200], [194, 210]]
    const obw = (P: Pkt[], d: number): Pkt[] => P.map(([a, y, r], i) => {
      const [q0, q1] = [P[(i - 1 + P.length) % P.length], P[(i + 1) % P.length]]
      const l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1
      return [a + ((q1[1] - q0[1]) / l) * d, y - ((q1[0] - q0[0]) / l) * d, r]
    })
    for (const zn of [1, -1]) {
      const X = (a: number, c: number): P2 => (zn > 0 ? [a, c] : [-c, -a])
      pl(gorna, ...X(74.4, 77), szar, w, 0.4)
      pl(gorna, ...X(76.6, 80), szar, w, 0.5, [obw(gorna, 2.6)])
      pl(dolna, ...X(77.4, 80), szar, w, 0.4)
      pl(dolna, ...X(79.6, 83.6), szar, w, 0.5, [obw(dolna, 2.2)])
      // wkręty i otwór w ścianie
      for (const [zr, y, x] of [[214.2, 273, 77.2], [228.5, 262.5, 77.2], [201.4, 198, 80.2], [242.7, 168, 80.2], [198.6, 104, 80.2]] as V3[]) {
        wal(3.1, ...X(x - 0.4, x + 0.5), zr, y, ciem, w, 28, 0.2)
        wal(2.5, ...X(x + 0.3, x + 0.9), zr, y, stal, w, 28, 0.2)
      }
      wal(3.8, ...X(79.8, 80.6), 227, 184, ciem, w, 36, 0.2)
      wal(2, ...X(80.2, 80.8), 227, 184, czern, w, 28, 0.05)
    }
    // oś obrotu
    wal(4.6, -88, 88, WOZ.o[0], WOZ.o[1], szar, w, 48, 0.6)
    // głowica: linia grzejna trafia na szczyt wałka po zamknięciu
    const kat = (WOZ.kat * Math.PI) / 180
    const v: P2 = [N.wal[0] - WOZ.o[0], N.wal[1] + RW + 0.2 - WOZ.o[1]]
    const lin: P2 = [WOZ.o[0] + v[0] * Math.cos(kat) + v[1] * Math.sin(kat), WOZ.o[1] - v[0] * Math.sin(kat) + v[1] * Math.cos(kat)]
    // góra: żebrowana kratka prowadząca taśmę, poprzeczka z tyłu
    pl([[lin[0] + 1, lin[1] + 4.2, 0.6], [lin[0] + 2.6, lin[1] + 9.6, 1.6], [lin[0] + 8, lin[1] + 10.6, 1.4], [lin[0] + 24, lin[1] + 9.6, 1.4], [lin[0] + 24, lin[1] + 7.4], [lin[0] + 8, lin[1] + 7.6], [lin[0] + 6, lin[1] + 4.2]], -74.4, 74.4, czsc, w, 0.4)
    for (let x = -60; x <= 60.1; x += 10) {
      const zr = lin[0]
      pl([[zr + 1.7, lin[1] + 5, 0.3], [zr + 2.4, lin[1] + 10.3, 1.4], [zr + 8, lin[1] + 11.3, 1.2], [zr + 23, lin[1] + 10.3, 0.6], [zr + 23, lin[1] + 9]], x - 1, x + 1, szar, w, 0.4)
    }
    const g = plytaGlow(124, 8.4)
    g.position.set(-0.02, (lin[1] + 1.35 - 4.2) / 10, Z(lin[0]))
    w.add(g)
    kostka(-62, 62, lin[0] + 0.15, lin[0] + 6, lin[1] - 8, lin[1] + 1.35, mat('#777D83', 0.35, { metalness: 0.85 }), w, 0.2)
    kostka(-66, 66, lin[0] + 5.6, lin[0] + 19, lin[1] - 11, lin[1] + 4, szar, w, 0.6)
    // gładka osłona pod głowicą, po niej idzie taśma
    pl([[lin[0] + 0.9, lin[1] - 7.4, 0.4], [lin[0] + 1.8, lin[1] - 31, 1], [lin[0] + 6, lin[1] - 33, 1.4], [lin[0] + 9, lin[1] - 31, 1], [lin[0] + 9, lin[1] - 7]], -64.6, 64.6, jasny, w, 0.5)
    for (const x of [-66.8, 65]) kostka(x, x + 1.8, lin[0] - 0.8, lin[0] + 8, lin[1] - 32, lin[1] + 4, szar, w, 0.3)
    for (const x of [-73, 67.4]) { kostka(x, x + 5.6, lin[0] + 2, lin[0] + 10, lin[1] - 30, lin[1] + 3, czsc, w, 0.6); wal(1.8, x, x + 5.8, lin[0] + 3, lin[1] - 24, stal, w, 24, 0.3) }
    // dolna belka z górnym czujnikiem przerwy (przed szpulą podającą), półka na etykiety i zaokrąglona osłona nad osią
    pl([[196.4, 208, 1], [196.6, 200, 1.4], [204, 194, 3], [214, 194], [214, 196.4], [205, 196.8, 3], [199.4, 202, 1], [199.4, 208, 0.6]], -77.4, 77.4, szar, w, 0.4)
    kostka(-3.4, 6.4, 195.6, 199, 200.6, 207.4, ciem, w, 0.5)
    for (const [x, r] of [[-0.8, 1.5], [3.4, 1.1]]) {
      const c = siatka(new THREE.CircleGeometry(r / 10, 28), mat('#5A1A16', 0.15, { clearcoat: 1 }), w, false)
      c.position.set(x / 10, 20.4, Z(195.52))
    }
    pl([[213, 194.2], [246.6, 197], [246.6, 199], [213, 196.4]], -77.4, 77.4, czsc, w, 0.3)
    pl([[244.6, 199], [246.8, 199], [240, 130], [237.6, 130]], -77.4, 77.4, czsc, w, 0.3)
    pl([[238, 131], [226, 118, 4], [222, 104], [224, 104], [228, 117, 4], [239.6, 129.6]], -77.4, 77.4, czsc, w, 0.3)
    wal(11, -30, 77, 226, 121, szar, w, 56, 1)
    // trzpienie: po lewej koła napędzane, po prawej talerzyki na sprężynach
    for (const [i, [tz, ty]] of [TRZP.gora, TRZP.dol].entries()) {
      const t = new THREE.Group()
      t.position.set(0, ty / 10, Z(tz))
      w.add(t)
      trzpienie.push(t)
      const wt = (r0: number, x0: number, x1: number, mt: THREE.Material, seg = 48, f = 0.05) => siatka(walec(r0 / 10, x0 / 10, x1 / 10, 0, 0, seg, f), mt, t)
      const R = i ? 17.4 : 18.6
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
      wt(R - 5, -65, -62.2, zol)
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
      wal(i ? 6.4 : 7.6, 76.6, 81.6, tz, ty, szar, w, 48, 0.6)
      wal(4.6, 81, 82.1, tz, ty, zol, w, 40, 0.3)
      wal(3.6, 81.9, 82.3, tz, ty, ciem, w, 32, 0.1)
    }
    // napęd po lewej: zębatki na zewnątrz ściany i koło z przodu
    const kolo = (zr: number, y: number, r: number, n: number, x0: number, x1: number, mt: THREE.Material) => {
      const s = new THREE.Shape()
      for (let i = 0; i < n * 4; i++) {
        const a = (i / (n * 4)) * Math.PI * 2
        const q = [r - 1.3, r, r, r - 1.3][i % 4] / 10
        if (i) s.lineTo(q * Math.cos(a), q * Math.sin(a))
        else s.moveTo(q, 0)
      }
      const kg = new THREE.ExtrudeGeometry(s, { depth: (x1 - x0) / 10, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 })
      kg.rotateY(Math.PI / 2)
      kg.translate(x0 / 10, y / 10, Z(zr))
      siatka(wygladz(kg, 0.4), mt, w)
    }
    kolo(190.6, 235.2, 8.6, 26, -90, -84.4, ciem)
    wal(5.8, -91, -83.4, 190.6, 235.2, szar, w, 40, 0.4)
    wal(2.6, -92, -74, 190.6, 235.2, stal, w, 28, 0.3)
    pl([[190, 209.4], [195, 206], [199, 240], [192.6, 241, 3], [189.6, 230]], -83.6, -80, szar, w, 0.5)
    kolo(TRZP.gora[0], TRZP.gora[1], 13, 34, -86, -81, ciem)
    kolo(226, 243, 9, 26, -86, -81, ciem)
    kolo(TRZP.dol[0], TRZP.dol[1], 12, 32, -87, -84, ciem)
  }

  const rodzicGl = typ === 't' ? wozek!.children[0] : K
  const iGl = rodzicGl.children.findIndex((q) => (q as THREE.Mesh).material === glowicaM[0])
  const glowica = rodzicGl.children.slice(iGl, iGl + (typ === 't' ? 2 : 30))
  return { prowL, prowP, czujnik, wal: walG, wozek, trzpienie, glowicaM, glowica, pas, tlo }
}
