import * as THREE from 'three'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { bryla, OPIS, poGorze, type Bryla, type P2, type V3 } from './skorupa'
import { wnetrze, WOZ, type Wnetrze } from './wnetrze'

// Model drukarek biurkowych Zebra ZD220 i ZD230 w wersji termicznej („d”) i z taśmą barwiącą („t”), w centymetrach:
// x w prawo, y w górę, z do przodu. Bryła w skorupa.ts pochodzi z rysunków wymiarowych Zebry, kolory i detale ze zdjęć producenta.
// ZD220 i ZD230 mają tę samą obudowę; różni je nadruk na panelu, złącze Ethernet z tyłu i obcinak (tylko ZD230).

export type Wersja = 'ZD220d' | 'ZD220t' | 'ZD230d' | 'ZD230t'
export type Obrazy = { zebra: HTMLImageElement }
const GLOWA = [71, 45, 194, 214]
const NAPIS = [283, 90, 446, 112]
export const ZIELONY = '#B4E838'
export const CZERWONY = '#FF2A1F'
export const ZOLTY = '#FFB01F'

/** panel na klapie: x [mm od osi], zr [mm od czoła], przyciski i dioda jak na widoku z góry */
export const PAN = {
  d: { x: [-36.2, 36.5] as P2, zr: [41.8, 74.8] as P2, moc: [-23.6, 62.2, 5.1] as V3, led: [9.3, 56.6, 2.3] as V3, feed: [[15.0, 28.1], [51.9, 61.8]] as [P2, P2], zebra: [[-7.3, 13.4], [43.9, 49.3]] as [P2, P2], kol: '#3F4A52' },
  t: { x: [-36.2, 37.3] as P2, zr: [50, 86.4] as P2, moc: [-23.5, 73.6, 5.1] as V3, led: [9.6, 67.4, 2.3] as V3, feed: [[14.9, 28.1], [62.4, 72.8]] as [P2, P2], zebra: [[-7.4, 11.8], [53, 57.8]] as [P2, P2], kol: '#04060A' },
}
/** rowki na klapie: x [mm od osi], zr od–do */
const ROW = { d: { x: [-35.5, -11.7, 12.2, 36], zr: [80.8, 214], w: 1.25 }, t: { x: [-35, -11.4, 12, 35.6], zr: [91, 258], w: 1.4 } }

const ziarno = (() => {
  let k: HTMLCanvasElement | null = null
  return () => {
    if (k) return k
    k = plotno(512, 512)
    const c = k.getContext('2d')!
    const d = c.createImageData(512, 512)
    let s = 7
    const los = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const A = Float32Array.from({ length: 512 * 512 }, los)
    const w = (x: number, y: number) => A[((y + 512) % 512) * 512 + ((x + 512) % 512)]
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        let v = 0
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v += w(x + i, y + j) * (i || j ? 0.09 : 0.28)
        const o = (y * 512 + x) * 4
        d.data[o] = d.data[o + 1] = d.data[o + 2] = 128 + (v - 0.5) * 150
        d.data[o + 3] = 255
      }
    c.putImageData(d, 0, 0)
    return k
  }
})()

export type Czesc = 'klapa' | 'baza' | 'cokol'

export class Drukarka {
  g = new THREE.Group()
  /** klapa obraca się wokół zawiasu */
  klapa = new THREE.Group()
  baza = new THREE.Group()
  readonly typ: 'd' | 't'
  readonly b: Bryla
  diodaM: THREE.MeshBasicMaterial
  private poswiata: THREE.MeshBasicMaterial
  /** części klapy we współrzędnych zamkniętej drukarki */
  readonly klapaW = new THREE.Group()
  /** kawałek powierzchni góry klapy (x w cm, s = długość od dzioba w cm), uniesiony o h */
  naKlapie!: (x0: number, x1: number, zr0: number, zr1: number, h: number, ns?: number) => THREE.BufferGeometry
  mat!: { obud: THREE.Material; lustro: THREE.Material; czarny: THREE.Material; zolty: THREE.Material }
  protected logo: HTMLImageElement
  /** żółte klawisze po bokach klapy */
  readonly zatrzaski: THREE.Mesh[] = []
  readonly w: Wnetrze

  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'ZD220d', readonly seria = false) {
    this.typ = wersja.endsWith('t') ? 't' : 'd'
    const typ = this.typ
    this.logo = obrazy.zebra
    const b = (this.b = bryla(typ))
    const O = b.O
    const Z = b.Z
    const S = b.S
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], rodzic: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      rodzic.add(s)
      return s
    }
    const [hz, hy] = [Z(O.zaw.o[0]), O.zaw.o[1] / 10]
    this.klapa.position.set(0, hy, hz)
    this.klapaW.position.set(0, -hy, -hz)
    this.klapa.add(this.klapaW)
    this.g.add(this.baza, this.klapa)
    const K = this.klapaW
    const B = this.baza

    // ── materiały: grafitowe tworzywo z drobną fakturą
    const zi = new THREE.CanvasTexture(ziarno())
    zi.wrapS = zi.wrapT = THREE.RepeatWrapping
    zi.repeat.set(0.45, 0.45)
    zi.anisotropy = 8
    const grafit = (kolor = '#1B2129', r = 0.46, bump = 1.3) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: 0.22, clearcoatRoughness: 0.42, bumpMap: zi, bumpScale: bump, side: THREE.DoubleSide })
    const obud = grafit()
    const lustro = new THREE.MeshPhysicalMaterial({ color: '#1C2024', roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.22, side: THREE.DoubleSide })
    const czarny = new THREE.MeshStandardMaterial({ color: '#0B0C0E', roughness: 0.8, side: THREE.DoubleSide })
    const zolty = new THREE.MeshPhysicalMaterial({ color: '#F09000', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.25, specularIntensity: 0.5, side: THREE.DoubleSide })

    // góra klapy z rowkami: rowek w kolorze i w fakturze
    const top = poGorze(b)
    const R = ROW[typ]
    const PX = 110
    const [SW, SH] = [20.4, top.koniec]
    const kolor = plotno(Math.round(SW * PX), Math.round(SH * PX))
    const wyp = plotno(kolor.width, kolor.height)
    {
      const c = kolor.getContext('2d')!
      const w = wyp.getContext('2d')!
      c.fillStyle = '#FFFFFF'
      c.fillRect(0, 0, kolor.width, kolor.height)
      const pz = plotno(256, 256)
      pz.getContext('2d')!.drawImage(ziarno(), 0, 0, 512, 512, 0, 0, 256, 256)
      w.fillStyle = w.createPattern(pz, 'repeat')!
      w.fillRect(0, 0, wyp.width, wyp.height)
      const X = (x: number) => (SW / 2 + x / 10) * PX
      const Y = (zr: number) => kolor.height - top.sZr(zr) * PX
      const linia = (sc: (c: CanvasRenderingContext2D) => void, gr: number) => {
        for (const [k, ws] of [[c, [[gr + 0.5, 'rgba(0,0,0,.3)'], [gr, 'rgba(0,0,0,.9)'], [gr * 0.6, 'rgba(0,0,0,.85)']]], [w, [[gr + 0.5, '#5a5a5a'], [gr, '#202020'], [gr * 0.6, '#050505']]]] as [CanvasRenderingContext2D, [number, string][]][])
          for (const [g, kol] of ws) {
            k.strokeStyle = kol
            k.lineWidth = (g / 10) * PX
            k.lineCap = 'round'
            k.lineJoin = 'round'
            k.beginPath()
            sc(k)
            k.stroke()
          }
      }
      for (const x of R.x) linia((k) => { k.moveTo(X(x), Y(R.zr[0])); k.lineTo(X(x), Y(R.zr[1])) }, R.w)
      if (typ === 't') {
        // jedna linia w kształcie U obejmuje panel i wewnętrzne rowki
        const xl = (zr: number) => 57 + ((zr - 45) / 217) * 15
        linia((k) => {
          k.moveTo(X(-xl(262)), Y(262))
          k.lineTo(X(-xl(46)), Y(46))
          k.quadraticCurveTo(X(-56.4), Y(37.6), X(-49), Y(37.6))
          k.lineTo(X(49), Y(37.6))
          k.quadraticCurveTo(X(56.4), Y(37.6), X(xl(46)), Y(46))
          k.lineTo(X(xl(262)), Y(262))
        }, 0.8)
      }
    }
    const tk = tekstura(kolor)
    const tw = new THREE.CanvasTexture(wyp)
    tw.anisotropy = 8
    for (const t of [tk, tw]) {
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
      t.repeat.set(1 / SW, 1 / SH)
      t.offset.set(0.5, 0)
    }
    const gora = grafit()
    gora.map = tk
    gora.bumpMap = tw
    {
      // rowki nie odbijają światła: połysk gaśnie tam, gdzie kolor jest czarny
      const po = plotno(kolor.width / 2, kolor.height / 2)
      const c = po.getContext('2d')!
      c.drawImage(kolor, 0, 0, po.width, po.height)
      const d = c.getImageData(0, 0, po.width, po.height)
      for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = Math.max(20, d.data[i])
      const tp = new THREE.DataTexture(new Uint8Array(d.data.buffer), po.width, po.height)
      tp.flipY = true
      tp.wrapS = tp.wrapT = THREE.ClampToEdgeWrapping
      tp.minFilter = THREE.LinearMipmapLinearFilter
      tp.magFilter = THREE.LinearFilter
      tp.generateMipmaps = true
      tp.anisotropy = 8
      tp.repeat.set(1 / SW, 1 / SH)
      tp.offset.set(0.5, 0)
      tp.needsUpdate = true
      gora.specularIntensityMap = tp
      gora.clearcoatMap = tp
    }
    gora.bumpScale = 1.8

    const srK: V3 = [0, O.zaw.o[1] / 10 + 1.6, Z(typ === 'd' ? 120 : 140)]
    const srB: V3 = [0, 4.2, Z(typ === 'd' ? 112 : 140)]
    siatka(b.K.geometria(1.75, srK), [obud, typ === 'd' ? lustro : obud, gora], K)
    siatka(b.B.geometria(1.75, srB), [obud], B)

    // ── cokół i płaska płyta tyłu ze złączami
    {
      const c = O.cokol
      const pudlo = (zr0: number, zr1: number, y1: number, r: number) => {
        const s = new THREE.Shape(zaokr([[-c.x / 10, -Z(zr0), r], [c.x / 10, -Z(zr0), r], [c.x / 10, -Z(zr1), 0.5], [-c.x / 10, -Z(zr1), 0.5]], 8).map(([x, y]) => new THREE.Vector2(x, -y)))
        const g = new THREE.ExtrudeGeometry(s, { depth: (y1 - c.y[0]) / 10 - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 2, curveSegments: 10 })
        g.rotateX(-Math.PI / 2)
        g.scale(1, 1, -1)
        g.translate(0, c.y[0] / 10 + 0.05, 0)
        siatka(wygladz(g, 0.6), obud, B)
      }
      // pod komorą rolki cokół jest niski, wysoka jest tylko płyta tyłu (złącza) i ścianka z przodu
      pudlo(c.zr[0], c.zr[1], 12, 1)
      if (typ === 'd') pudlo(c.zr[1] - 22, c.zr[1], c.y[1], 0.05)
      else {
        // t: tył to jedna płaska, lekko pochylona płyta od podstawy pod zawias, z wyciętą szczeliną
        pudlo(c.zr[1] - 30, c.zr[1] - 1, 28, 0.05)
        const [y0, y1, zd, zg] = [c.y[0], 98.4, c.zr[1], 266.1]
        const X = c.x
        const s = new THREE.Shape(zaokr([[-X, y0, 2], [X, y0, 2], [X, y1, 1], [-X, y1, 1]], 6).map(([x, y]) => new THREE.Vector2(x / 10, y / 10)))
        const [s0, s1] = O.tyl
        s.holes.push(new THREE.Path(zaokr([[-O.szcz.x, s0, 2.4], [-O.szcz.x, s1, 2.4], [O.szcz.x, s1, 2.4], [O.szcz.x, s0, 2.4]], 6).map(([x, y]) => new THREE.Vector2(x / 10, y / 10))))
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 3, curveSegments: 10 })
        g.translate(0, 0, Z(zd) + 0.06)
        const p = g.attributes.position
        for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - ((zg - zd) / 10) * ((p.getY(i) * 10 - y0) / (y1 - y0)))
        siatka(wygladz(g, 0.6), obud, B)
        // boki klina między płytą a zaokrąglonym korpusem
        for (const zn of [-1, 1]) siatka(boczna([[Z(zd - 0.5), y0 / 10], [Z(zg - 0.7), 9.76], [Z(262), 9.76], [Z(258), 6], [Z(250), 3], [Z(232), y0 / 10]], Math.min(zn * X, zn * (X - 2)) / 10, Math.max(zn * X, zn * (X - 2)) / 10, 0.03), obud, B)
        const mrok = new THREE.MeshBasicMaterial({ color: '#0A0B0D', side: THREE.DoubleSide })
        const cien = siatka(new THREE.PlaneGeometry(18.2, 0.5), mrok, B, false)
        cien.position.set(0, 9.95, Z(262.4))
        const gz = siatka(new THREE.PlaneGeometry(2 * X / 10 - 0.02, 0.6), mrok, B, false)
        gz.rotation.x = -Math.PI / 2
        gz.position.set(0, 9.846, Z(263.05))
      }
      for (const x of [-6.6, 6.6]) for (const zr of [O.cokol.zr[0] + 22, O.cokol.zr[1] - 14]) siatka(walec(0.55, 0, 0.16, 0, 0).rotateZ(Math.PI / 2).translate(x, 0, Z(zr)), czarny, B)
    }

    // ── kołpaki i beczka zawiasu
    {
      const [xk, xw] = O.zaw.x
      const r = O.zaw.r / 10
      const ri = typ === 'd' ? 0.98 : 1.03
      const pr = [[0, xk - 0.6], [ri * 6, xk - 0.2], [ri * 10, xk - 0.9], [ri * 10 + 0.4, xk - 0.5], [r * 10 - 1.1, xk - 0.6], [r * 10 - 0.25, xk - 1.2], [r * 10, xk - 2.2], [r * 10, xw + 0.5], [r * 10 - 0.5, xw], [0, xw]].map(([a, x]) => new THREE.Vector2(a / 10, x / 10))
      for (const zn of [1, -1]) {
        const g = wygladz(new THREE.LatheGeometry(pr, 56), 0.5)
        g.rotateZ(-Math.PI / 2)
        if (zn < 0) g.rotateY(Math.PI)
        g.translate(0, hy, hz)
        siatka(g, obud, B)
      }
      siatka(walec(O.zaw.rb / 10, -xw / 10, xw / 10, hy, hz, 56, 0.02), obud, B)
      // ciemna szczelina między kołpakami klapy a beczką
      for (const zn of [-1, 1]) siatka(walec((O.zaw.rb + 0.7) / 10, (zn * xw - 0.55) / 10, (zn * xw + 0.55) / 10, hy, hz, 56, 0.01), czarny, B, false)
    }

    // ── zatrzaski: ciemne gniazdo i żółty klawisz ze skosem od przodu
    const zatrzask = (zn: 1 | -1) => {
      const L = typ === 'd'
        ? { gn: [[29.4, 80.4, 3], [28.8, 98.6, 3], [57.6, 100.3, 2.4], [60, 98, 1.5], [60.4, 82, 2.4], [57, 80.6, 2]], kl: { zr: [31.6, 59.4], dol: [[31.6, 82], [34, 81.4], [57.6, 81.8], [59.4, 83.4]], gora: [[31.6, 97.4], [34, 98.4], [57.6, 99.6], [59.4, 98.4]] }, pl: 41.6, x1: 89.3, sk: 6 }
        : { gn: [[42, 81.8, 3], [40.3, 100, 3], [42.6, 107.2, 3], [68.6, 107, 3.4], [76.2, 90, 3.4], [73.4, 85.8, 3]], kl: { zr: [43.4, 75], dol: [[43.4, 84.4], [45.6, 83.4], [72.4, 86.6], [75, 89.8]], gora: [[43.4, 104], [45.6, 105.9], [67, 105.8], [69, 104.6], [75, 91.6]] }, pl: 53.6, x1: 101.8, sk: 7 }
      const ks = (P: number[][]) => new THREE.Shape(zaokr(P.map(([a, y, r]) => [a, y, r] as [number, number, number]), 6).map(([a, y]) => new THREE.Vector2(a / 10, y / 10)))
      const naBok = (g: THREE.BufferGeometry, f: (zr: number, y: number, d: number) => number) => {
        const p = g.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < p.count; i++) {
          const zr = p.getX(i) * 10
          const y = p.getY(i) * 10
          p.setXYZ(i, (zn * f(zr, y, p.getZ(i) * 10)) / 10, y / 10, Z(zr))
        }
        return g
      }
      const gn = naBok(new THREE.ShapeGeometry(ks(L.gn), 8), (zr, y) => O.bokK(y, zr) + 0.45)
      siatka(gn, new THREE.MeshBasicMaterial({ color: '#08090A', side: THREE.DoubleSide }), K, false)
      // klawisz jako mapa wysokości nad ścianą klapy
      const KL = L.kl
      const odc = (P: number[][], y: number) => { for (let i = 1; i < P.length; i++) if (y <= P[i][0] || i === P.length - 1) { const [p, q] = [P[i - 1], P[i]]; return p[1] + ((q[1] - p[1]) * (y - p[0])) / (q[0] - p[0]) } return P[0][1] }
      const gl = (a: number, c: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (c - a))); return t * t * (3 - 2 * t) }
      const H = L.x1 - O.bokK(90, L.pl)
      const [NU, NV] = [64, 48]
      const p: number[] = []
      const I: number[] = []
      for (let i = 0; i <= NV; i++)
        for (let j = 0; j <= NU; j++) {
          const v = (1 - Math.cos((i / NV) * Math.PI)) / 2
          const yd = (z: number) => odc(KL.dol, z)
          const yg = (z: number) => odc(KL.gora, z)
          const u = j / NU
          // najpierw głębokość, potem wysokość między dolną a górną krawędzią dla tej głębokości
          const zr = KL.zr[0] + (KL.zr[1] - KL.zr[0]) * u
          const [y0, y1] = [yd(zr), yg(zr)]
          const y = y0 + (y1 - y0) * v
          const [dp, dt, dd, dg] = [zr - KL.zr[0], KL.zr[1] - zr, y - y0, y1 - y]
          const brz = Math.min(gl(0, 1.3, dp), gl(0, 1.3, dt), gl(0, 1.3, dd), gl(0, 1.3, dg)) // zaokrąglony brzeg
          const grz = L.pl - KL.zr[0]
          let h = H * (0.42 + 0.58 * Math.min(1, dp / grz)) // czoło klawisza wznosi się do grzbietu
          const rant = H * 0.38
          const dno = 0.85 + H * 0.08 * gl(0, 14, zr - L.pl)
          const zag = gl(0, 2.6, zr - L.pl)
          const przyR = 1 - Math.min(gl(1.5, 2.7, dt), gl(1.5, 2.7, dd), gl(1.5, 2.7, dg))
          h = h * (1 - zag) + Math.max(dno, rant * przyR) * zag
          h = Math.min(h, H * (0.26 + 0.74 * Math.min(1, dg / L.sk))) // górna ścinka
          h = h * brz - 2.4 * (1 - brz)
          p.push((zn * (O.bokK(y, zr) + h)) / 10, y / 10, Z(zr))
        }
      for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const a = i * (NU + 1) + j; if (zn > 0) I.push(a, a + 1, a + NU + 2, a, a + NU + 2, a + NU + 1); else I.push(a, a + NU + 2, a + 1, a, a + NU + 1, a + NU + 2) }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setIndex(I)
      g.computeVertexNormals()
      this.zatrzaski.push(siatka(g, zolty, K))
    }
    zatrzask(1)
    zatrzask(-1)

    // ── panel: cienka folia na górze klapy
    const lata = (x0: number, x1: number, s0: number, s1: number, h: number, ns = 24) => {
      const p: number[] = []
      const u: number[] = []
      const I: number[] = []
      for (let i = 0; i <= ns; i++)
        for (let j = 0; j <= 4; j++) {
          const q = top.s(s0 + ((s1 - s0) * i) / ns)
          p.push(x0 + ((x1 - x0) * j) / 4, q.p[1] + q.n[1] * h, q.p[0] + q.n[0] * h)
          u.push(j / 4, i / ns)
        }
      for (let i = 0; i < ns; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; I.push(a, a + 1, a + 5, a + 1, a + 6, a + 5) }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
      g.setIndex(I)
      g.computeVertexNormals()
      return g
    }
    this.naKlapie = (x0, x1, zr0, zr1, h, ns = 8) => lata(x0, x1, top.sZr(zr0), top.sZr(zr1), h, ns)
    this.mat = { obud, lustro, czarny, zolty }
    const P = PAN[typ]
    {
      const [x0, x1] = P.x.map((v) => v / 10)
      const [s0, s1] = P.zr.map((v) => top.sZr(v))
      const k = plotno(Math.round((x1 - x0) * 260), Math.round((s1 - s0) * 260))
      const c = k.getContext('2d')!
      c.scale(260, 260)
      const X = (x: number) => x / 10 - x0
      const Y = (zr: number) => s1 - top.sZr(zr)
      c.fillStyle = '#07080A'
      c.beginPath()
      c.roundRect(0.004, 0.004, x1 - x0 - 0.008, s1 - s0 - 0.008, 0.35)
      c.fill()
      c.fillStyle = P.kol
      c.beginPath()
      c.roundRect(0.065, 0.065, x1 - x0 - 0.13, s1 - s0 - 0.13, 0.29)
      c.fill()
      const bialy = '#E9EBEA'
      const znak = P.kol
      // włącznik
      const [mx, mz, mr] = P.moc
      c.fillStyle = bialy
      c.beginPath()
      c.arc(X(mx), Y(mz), mr / 10, 0, 7)
      c.fill()
      c.strokeStyle = znak
      c.lineCap = 'round'
      c.lineWidth = 0.072
      c.beginPath()
      c.arc(X(mx), Y(mz) + 0.02, 0.225, -Math.PI / 2 + 0.62, 1.5 * Math.PI - 0.62)
      c.stroke()
      c.beginPath()
      c.moveTo(X(mx), Y(mz) - 0.27)
      c.lineTo(X(mx), Y(mz) - 0.03)
      c.stroke()
      // FEED: rolka, przerwa i strzałka
      const [[fx0, fx1], [fz0, fz1]] = P.feed
      const [fx, fy, fw, fh] = [X(fx0), Y(fz1), (fx1 - fx0) / 10, Y(fz0) - Y(fz1)]
      c.fillStyle = bialy
      c.beginPath()
      c.roundRect(fx, fy, fw, fh, 0.13)
      c.fill()
      const cy = fy + fh / 2
      c.strokeStyle = znak
      c.fillStyle = znak
      c.lineCap = 'butt'
      c.lineWidth = 0.16
      c.beginPath()
      c.arc(fx + 0.37, cy, 0.15, 0, 7)
      c.stroke()
      c.lineWidth = 0.085
      c.beginPath()
      c.moveTo(fx + 0.5, cy)
      c.lineTo(fx + 0.98, cy)
      c.stroke()
      for (const dy of [-0.19, 0.19]) {
        c.beginPath()
        c.arc(fx + 0.74, cy + dy, 0.082, 0, 7)
        c.fill()
      }
      c.beginPath()
      c.moveTo(fx + 0.93, cy - 0.15)
      c.lineTo(fx + 1.15, cy)
      c.lineTo(fx + 0.93, cy + 0.15)
      c.fill()
      // ZEBRA i nazwa modelu
      const zn = plotno(NAPIS[2] * 2, NAPIS[3] * 2)
      const q = zn.getContext('2d')!
      q.drawImage(obrazy.zebra, NAPIS[0], NAPIS[1], NAPIS[2], NAPIS[3], 0, 0, zn.width, zn.height)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = bialy
      q.fillRect(0, 0, zn.width, zn.height)
      const [[zx0, zx1], [zz0, zz1]] = P.zebra
      c.drawImage(zn, X(zx0), Y(zz1), (zx1 - zx0) / 10, Y(zz0) - Y(zz1))
      c.fillStyle = bialy
      c.font = '430 0.31px InterHC, Inter, Arial, sans-serif'
      ;(c as unknown as { letterSpacing: string }).letterSpacing = '0.016px'
      c.fillText(wersja.slice(0, 5), X(zx1) + 0.12, Y(zz1) + 0.18)
      const m = new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, roughness: 0.4, specularIntensity: typ === 't' ? 0.45 : 0.8, clearcoat: typ === 't' ? 0.06 : 0.15, clearcoatRoughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      siatka(lata(x0, x1, s0, s1, 0.02), m, K, false)
      // dioda STATUS
      const kl = plotno(128, 128)
      const e = kl.getContext('2d')!
      const gr = e.createRadialGradient(64, 64, 8, 64, 64, 60)
      gr.addColorStop(0, 'rgba(255,255,255,1)')
      gr.addColorStop(0.62, 'rgba(235,235,235,1)')
      gr.addColorStop(0.92, 'rgba(215,215,215,1)')
      gr.addColorStop(1, 'rgba(170,170,170,0)')
      e.fillStyle = gr
      e.fillRect(0, 0, 128, 128)
      this.diodaM = new THREE.MeshBasicMaterial({ map: tekstura(kl), transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false })
      const [lx, lz, lr] = P.led
      const sl = top.sZr(lz)
      siatka(lata((lx - lr) / 10, (lx + lr) / 10, sl - lr / 10, sl + lr / 10, 0.035, 6), this.diodaM, K, false).renderOrder = 3
      const ps = top.s(sl)
      const po = plotno(128, 128)
      const pc = po.getContext('2d')!
      const pg = pc.createRadialGradient(64, 64, 10, 64, 64, 64)
      pg.addColorStop(0, 'rgba(255,255,255,.75)')
      pg.addColorStop(0.35, 'rgba(255,255,255,.25)')
      pg.addColorStop(1, 'rgba(255,255,255,0)')
      pc.fillStyle = pg
      pc.fillRect(0, 0, 128, 128)
      this.poswiata = new THREE.MeshBasicMaterial({ map: tekstura(po), transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
      const rp = lr * 3.2
      siatka(lata((lx - rp) / 10, (lx + rp) / 10, sl - rp / 10, sl + rp / 10, 0.03, 8), this.poswiata, K, false).renderOrder = 2
    }

    // ── czoło: głowa Zebry i cienkie linie podziału
    const naCzole = (x: number, y: number, h = 0.012): { p: V3; k: number } => {
      const cz = b.cz
      let i = 0
      while (i < cz.length - 2 && cz[i + 1].o[1] < y) i++
      const [a, c] = [cz[i].o, cz[i + 1].o]
      const u = (y - a[1]) / (c[1] - a[1])
      const kat = Math.atan2((a[0] - c[0]) / 10, (c[1] - a[1]) / 10)
      return { p: [x / 10, y / 10 - Math.sin(kat) * h, Z(a[0] + (c[0] - a[0]) * u) + Math.cos(kat) * h], k: kat }
    }
    /** ciemna linia podziału na powierzchni: punkty z normalnymi, szerokość w mm */
    const wstazka = (P: { p: V3; n: V3 }[], szer: number, m: THREE.Material, rodzic: THREE.Object3D) => {
      const p: number[] = []
      const I: number[] = []
      P.forEach((q, i) => {
        const a = new THREE.Vector3(...P[Math.max(0, i - 1)].p)
        const c = new THREE.Vector3(...P[Math.min(P.length - 1, i + 1)].p)
        const w = c.sub(a).cross(new THREE.Vector3(...q.n)).normalize().multiplyScalar(szer / 20)
        p.push(q.p[0] - w.x, q.p[1] - w.y, q.p[2] - w.z, q.p[0] + w.x, q.p[1] + w.y, q.p[2] + w.z)
        if (i) I.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setIndex(I)
      g.computeVertexNormals()
      const s = siatka(g, m, rodzic, false)
      s.renderOrder = 1
      return s
    }
    const linM = (moc: number) => new THREE.MeshBasicMaterial({ color: '#07080A', transparent: true, opacity: moc, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    const punkt = (x: number, y: number): { p: V3; n: V3 } => {
      const q = naCzole(x, y, 0.004)
      return { p: q.p, n: [0, -Math.sin(q.k), Math.cos(q.k)] }
    }
    /** ten sam punkt na czole podstawy (obrys dolny) */
    const punktB = (x: number, y: number): { p: V3; n: V3 } => {
      const R = b.ba
      let i = 0
      while (i < R.length - 2 && R[i + 1].o[1] > y) i++
      const [a, c] = [R[i].o, R[i + 1].o]
      const u = Math.max(0, Math.min(1, (y - a[1]) / (c[1] - a[1])))
      const d = Math.hypot(c[0] - a[0], c[1] - a[1])
      const n: V3 = [0, -(c[0] - a[0]) / d, (a[1] - c[1]) / d]
      return { p: [x / 10, y / 10 + n[1] * 0.004, Z(a[0] + (c[0] - a[0]) * u) + n[2] * 0.004], n }
    }
    const lukP = (x: number, yg: number, xg: number, yb: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [x - (x - xg) * (1 - Math.cos(a)), yb + (yg - yb) * Math.sin(a)] })
    if (typ === 'd') {
      // błyszcząca nakładka czoła: linia 1,4 mm od krawędzi
      const L: [number, number][] = [[80, 75], [79.8, 81], [79.6, 87.4], ...lukP(79.6, 95.5, 71, 87.4).slice(1)]
      wstazka([...L.map(([x, y]) => punkt(-x, y)), ...[...L].reverse().map(([x, y]) => punkt(x, y))], 0.32, linM(0.85), K)
      for (const x of [-57.4, 57.4]) wstazka(Array.from({ length: 12 }, (_, i) => punktB(x, 73.4 - i * 5.1)), 0.35, linM(0.22), B)
    } else {
      const L: [number, number][] = [[77.6, 74.4], [77.4, 78.4], [76.9, 91], [76, 104.5], [75.2, 125], [74.2, 151], ...lukP(74.2, 163, 63, 151).slice(1)]
      for (const [ds, sz, m] of [[0, 0.55, 0.8], [-1.5, 0.2, 0.3]]) {
        const Lg: [number, number][] = []
        L.forEach(([x, y], i) => { const e = L[i - 1]; if (e && i < 6) for (let j = 1; j < 8; j++) Lg.push([e[0] + ((x - e[0]) * j) / 8, e[1] + ((y - e[1]) * j) / 8]); Lg.push([x, y]) })
        const l = Lg.map(([x, y], i) => [x + (i > 40 ? -ds * 0.7 : -ds), y + (i > 40 ? -ds : 0)] as [number, number])
        wstazka([...l.map(([x, y]) => punkt(-x, y)), ...[...l].reverse().map(([x, y]) => punkt(x, y))], sz, linM(m), K)
      }
      for (const zn of [-1, 1]) wstazka(Array.from({ length: 30 }, (_, i) => { const y = 73.2 - i * 2.36; return punktB(zn * (79.6 - ((y - 4) / 69) * 2), y) }), 0.5, linM(0.75), B)
    }
    {
      const G = typ === 'd' ? { x: 67.9, y: 85.2, w: 13.6, h: 15 } : { x: 56.6, y: 146, w: 14.6, h: 16.1 }
      const k = plotno(582, 642)
      const q = k.getContext('2d')!
      q.drawImage(obrazy.zebra, GLOWA[0], GLOWA[1], GLOWA[2], GLOWA[3], 0, 0, 582, 642)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#EEF0F0'
      q.fillRect(0, 0, 582, 642)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(G.w / 10, G.h / 10), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
      const n = naCzole(G.x, G.y)
      m.position.set(...n.p)
      m.rotation.x = n.k
      m.receiveShadow = true
      K.add(m)
    }

    this.w = wnetrze(b, typ, K, B, this.g, { obud, czarny, zolty }, wersja.startsWith('ZD230'), wersja)
    this.zeruj()
    void S
  }

  /** dioda STATUS: kolor i moc 0–1 */
  dioda(kolor = ZIELONY, moc = 1) {
    const zg = new THREE.Color('#56605A')
    this.diodaM.color.copy(zg).lerp(new THREE.Color(kolor).multiplyScalar(1.25), moc)
    this.poswiata.color.set(kolor)
    this.poswiata.opacity = 0.55 * moc
  }
  /** 0 = zamknięta, 1 = otwarta do końca */
  otworz(k: number) {
    this.klapa.rotation.x = (-OPIS[this.typ].zaw.kat * k * Math.PI) / 180
    if (this.w) this.w.pas.position.y = -0.3 * Math.min(1, k * 20)
    if (this.w?.wozek) this.w.wozek.rotation.x = (WOZ.kat * (1 - k) * Math.PI) / 180
  }
  /** uchwyty rolki: odległość ścianki od osi w cm (połowa szerokości rolki) */
  prowadnice(w: number) {
    this.w.prowL.position.x = -w
    this.w.prowP.position.x = w
  }
  zeruj() {
    this.prowadnice(5.4)
    this.dioda(ZIELONY, 0)
    this.otworz(0)
  }
}
