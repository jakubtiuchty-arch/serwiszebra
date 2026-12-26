import * as THREE from 'three'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { Zbior } from '../zd220/skorupa'
import { wnetrze, WOZ, type Wnetrze } from '../zd220/wnetrze'
import { bryla, OPIS, poGorze, type Bryla, type P2, type V3 } from './skorupa'
import { DOT, LCD, rysujDotyk, rysujWysw, type StanDotyku, type StanWysw } from './ekrany'
import { IKONY, ikonaStanu, klawisz3d, nadruk, PANELE, plotnoPanelu, REF, type Ikona, type Panel, type Uklad } from './panele'
import { tyl, type Tyl } from './tyl'

// Model drukarek biurkowych Zebra ZD620 i ZD621 w wersji termicznej („d”) i z taśmą barwiącą („t”), w centymetrach: x w prawo,
// y w górę, z do przodu. Bryła w skorupa.ts z rysunków wymiarowych Zebry, kolory, panele i detale ze zdjęć producenta.
// Podstawa, zawias i wnętrze są takie same jak w ZD220/ZD230, inna jest klapa z oknem, panel i złącza z tyłu.

export type Wersja = 'ZD620d' | 'ZD620t' | 'ZD621d' | 'ZD621t'
export type Obrazy = { zebra: HTMLImageElement }
export type { Uklad }
const GLOWA = [71, 45, 194, 214]
export const ZIELONY = '#7FE01F'
export const CZERWONY = '#FF2A1F'
export const ZOLTY = '#FFB01F'

const ziarno = (() => {
  let k: HTMLCanvasElement | null = null
  return () => {
    if (k) return k
    k = plotno(512, 512)
    const c = k.getContext('2d')!
    const d = c.createImageData(512, 512)
    let s = 11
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

export class Drukarka {
  g = new THREE.Group()
  /** klapa obraca się wokół zawiasu */
  klapa = new THREE.Group()
  baza = new THREE.Group()
  readonly typ: 'd' | 't'
  readonly b: Bryla
  readonly panel: Panel
  /** części klapy we współrzędnych zamkniętej drukarki */
  readonly klapaW = new THREE.Group()
  /** kawałek powierzchni góry klapy: x w cm, zr w mm, uniesiony o h */
  naKlapie!: (x0: number, x1: number, zr0: number, zr1: number, h: number, ns?: number) => THREE.BufferGeometry
  /** punkt panelu (x mm, v mm od dolnej krawędzi, h cm nad powierzchnią) we współrzędnych klapy */
  naPanelu!: (x: number, v: number, h?: number) => V3
  mat!: { srebro: THREE.Material; ciemny: THREE.Material; czarny: THREE.Material; zolty: THREE.Material; rama: THREE.Material }
  protected logo: HTMLImageElement
  /** żółte klawisze zatrzasków po bokach klapy */
  readonly zatrzaski: THREE.Mesh[] = []
  readonly w: Wnetrze
  readonly tyl: Tyl
  readonly klawisze: Record<string, THREE.Group> = {}
  private diodyM = {} as Record<Ikona, { ikona: THREE.MeshBasicMaterial; blask: THREE.MeshBasicMaterial }>
  protected ekranK: HTMLCanvasElement | null = null
  protected ekranT: THREE.CanvasTexture | null = null
  protected ekranM: THREE.MeshPhysicalMaterial | null = null
  protected ekranKl = ''
  szyba!: THREE.Mesh

  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'ZD621d', readonly uklad: Uklad = wersja.startsWith('ZD620') ? 'lcd' : 'dotyk', readonly seria = false) {
    this.typ = wersja.endsWith('t') ? 't' : 'd'
    const typ = this.typ
    this.logo = obrazy.zebra
    const b = (this.b = bryla(typ))
    const { O, Z } = b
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

    // ── materiały
    const zi = new THREE.CanvasTexture(ziarno())
    zi.wrapS = zi.wrapT = THREE.RepeatWrapping
    zi.repeat.set(0.5, 0.5)
    zi.anisotropy = 8
    const srebro = new THREE.MeshPhysicalMaterial({ color: '#86898A', roughness: 0.5, metalness: 0.12, clearcoat: 0.18, clearcoatRoughness: 0.5, bumpMap: zi, bumpScale: 0.7, side: THREE.DoubleSide })
    const ciemny = new THREE.MeshPhysicalMaterial({ color: '#343638', roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.45, bumpMap: zi, bumpScale: 1.0, side: THREE.DoubleSide })
    const rama = new THREE.MeshPhysicalMaterial({ color: '#17191B', roughness: 0.52, clearcoat: 0.15, clearcoatRoughness: 0.45, bumpMap: zi, bumpScale: 1.0, side: THREE.DoubleSide })
    const czarny = new THREE.MeshStandardMaterial({ color: '#0B0C0E', roughness: 0.8, side: THREE.DoubleSide })
    const zolty = new THREE.MeshPhysicalMaterial({ color: '#F0A000', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.25, specularIntensity: 0.5, side: THREE.DoubleSide })
    this.mat = { srebro, ciemny, czarny, zolty, rama }

    const top = poGorze(b)
    const srK: V3 = [0, O.zaw.o[1] / 10 + 1.6, Z(typ === 'd' ? 120 : 140)]
    const srB: V3 = [0, 4.2, Z(typ === 'd' ? 112 : 140)]
    // srebrne pasy po bokach ramy okna
    {
      const NS = 60
      const [s0, s1] = [top.sZr(O.rama.zr - 1), top.koniec]
      const w = Array.from({ length: NS + 1 }, (_, i) => { const q = top.s(s0 + ((s1 - s0) * i) / NS); return [(O.okno.x + 1.5) / 10, q.xo / 10].map((x): V3 => [x, q.p[1], q.p[0]]) })
      b.K.mat(0).plat(w)
      b.K.plat(w.map((r) => r.map(([x, y, z]): V3 => [-x, y, z])), true)
    }
    siatka(b.K.geometria(1.75, srK), [srebro, ciemny, rama], K)
    siatka(b.B.geometria(1.75, srB), [srebro, ciemny, rama], B)

    // ── rama okna i szyba
    {
      const na = (x: number, s: number, h: number): V3 => { const q = top.s(Math.max(0, Math.min(top.koniec, s))); return [x / 10, q.p[1] + q.n[1] * h, q.p[0] + q.n[0] * h] }
      const gl = (a: number, c: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (c - a))); return t * t * (3 - 2 * t) }
      const [NB, NC, NF] = [44, 10, 14]
      /** pętla: prawy bok od tyłu do przodu, róg, przód, róg, lewy bok, róg, tył, róg; [x mm, s cm] */
      const petla = (s0: number, s1: number, x: (s: number) => number, r0: number, r1: number): P2[] => {
        const w: P2[] = []
        const [a, c] = [r0 / 10, r1 / 10]
        for (let i = 0; i < NB; i++) { const s = s1 - c + ((s0 + a - s1 + c) * i) / NB; w.push([x(s), s]) }
        for (let i = 0; i < NC; i++) { const t = (i / NC) * (Math.PI / 2); w.push([x(s0 + a) - r0 * (1 - Math.cos(t)), s0 + a * (1 - Math.sin(t))]) }
        const xp = x(s0 + a) - r0
        for (let i = 0; i < NF; i++) w.push([xp - (2 * xp * i) / NF, s0])
        for (let i = 0; i < NC; i++) { const t = (i / NC) * (Math.PI / 2); w.push([-xp - r0 * Math.sin(t), s0 + a * (1 - Math.cos(t))]) }
        for (let i = 0; i < NB; i++) { const s = s0 + a + ((s1 - c - s0 - a) * i) / NB; w.push([-x(s), s]) }
        const xt = x(s1 - c) - r1
        for (let i = 0; i < NC; i++) { const t = (i / NC) * (Math.PI / 2); w.push([-xt - r1 * Math.cos(t), s1 - c * (1 - Math.sin(t))]) }
        for (let i = 0; i < NF; i++) w.push([-xt + (2 * xt * i) / NF, s1])
        for (let i = 0; i < NC; i++) { const t = (i / NC) * (Math.PI / 2); w.push([xt + r1 * Math.sin(t), s1 - c * (1 - Math.cos(t))]) }
        w.push(w[0])
        return w
      }
      const xr = (s: number) => { const q = top.s(s); const zr = O.zc - q.p[0] * 10; const m = q.xo; return Math.min(O.rama.w + (m - 1.2 - O.rama.w) * gl(O.rama.zr + 8, O.rama.zr + 46, zr), m - 0.8) }
      const zew = petla(top.sZr(O.rama.zr), top.koniec - 0.05, xr, O.rama.r, 0.02)
      const wew = petla(top.sZr(O.okno.zr[0]), top.sZr(O.okno.zr[1]), () => O.okno.x, O.okno.r[0], O.okno.r[1])
      const Q = new Zbior()
      const H = 0.03
      const wars = (f: number, h: number) => zew.map(([x, s], i) => na(x + (wew[i][0] - x) * f, s + (wew[i][1] - s) * f, h))
      Q.mat(0).plat([wars(-0.02, -0.03), wars(0, H - 0.02), wars(0.02, H), ...[0.15, 0.3, 0.5, 0.7, 0.85].map((f) => wars(f, H)), wars(0.97, H), wars(1, H - 0.015)], true)
      siatka(Q.geometria(1.75, srK), [rama], K)
      const R = new Zbior()
      R.mat(0).plat([wars(1, H - 0.015), wars(1.01, -0.05), wars(1.01, -0.36)], true)
      siatka(R.geometria(0.6), [new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide })], K)
      // szyba: lekko przydymione tworzywo tuż pod ramą
      const W = new Zbior()
      const [s0, s1] = O.okno.zr.map((v) => top.sZr(v))
      const [r0, r1] = O.okno.r.map((v) => v / 10)
      const NW = 48
      W.mat(0).plat(Array.from({ length: NW + 1 }, (_, i) => {
        const s = s0 + ((s1 - s0) * i) / NW
        const d0 = Math.max(0, r0 - (s - s0))
        const d1 = Math.max(0, r1 - (s1 - s))
        const x = O.okno.x - 10 * (r0 - Math.sqrt(Math.max(0, r0 * r0 - d0 * d0))) - 10 * (r1 - Math.sqrt(Math.max(0, r1 * r1 - d1 * d1)))
        return Array.from({ length: 9 }, (_, j) => na((x * (j - 4)) / 4, s, -0.05))
      }))
      const sz = (this.szyba = siatka(W.geometria(1.75, srK), new THREE.MeshPhysicalMaterial({ color: '#0E1012', roughness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.05, envMapIntensity: 0.35, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }), K, false))
      sz.renderOrder = 4
      ;(sz.material as THREE.MeshPhysicalMaterial).onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  { float sk = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); gl_FragColor.a = mix(gl_FragColor.a, 0.97, smoothstep(0.62, 0.97, sk)); }')
      }
    }

    // ── cokół i płaska płyta tyłu ze złączami
    {
      const c = O.cokol
      const pudlo = (zr0: number, zr1: number, y1: number, r: number) => {
        const s = new THREE.Shape(zaokr([[-c.x / 10, -Z(zr0), r], [c.x / 10, -Z(zr0), r], [c.x / 10, -Z(zr1), 0.5], [-c.x / 10, -Z(zr1), 0.5]], 8).map(([x, y]) => new THREE.Vector2(x, -y)))
        const g = new THREE.ExtrudeGeometry(s, { depth: (y1 - c.y[0]) / 10 - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 2, curveSegments: 10 })
        g.rotateX(-Math.PI / 2)
        g.scale(1, 1, -1)
        g.translate(0, c.y[0] / 10 + 0.05, 0)
        siatka(wygladz(g, 0.6), ciemny, B)
      }
      pudlo(c.zr[0], c.zr[1], 12, 1)
      if (typ === 'd') pudlo(c.zr[1] - 22, c.zr[1], c.y[1], 0.05)
      else {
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
        siatka(wygladz(g, 0.6), ciemny, B)
        for (const zn of [-1, 1]) siatka(boczna([[Z(zd - 0.5), y0 / 10], [Z(zg - 0.7), 9.76], [Z(262), 9.76], [Z(258), 6], [Z(250), 3], [Z(232), y0 / 10]], Math.min(zn * X, zn * (X - 2)) / 10, Math.max(zn * X, zn * (X - 2)) / 10, 0.03), ciemny, B)
        const mrok = new THREE.MeshBasicMaterial({ color: '#0A0B0D', side: THREE.DoubleSide })
        const cien = siatka(new THREE.PlaneGeometry(18.2, 0.5), mrok, B, false)
        cien.position.set(0, 9.95, Z(262.4))
        const gz = siatka(new THREE.PlaneGeometry((2 * X) / 10 - 0.02, 0.6), mrok, B, false)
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
        siatka(g, ciemny, B)
      }
      siatka(walec(O.zaw.rb / 10, -xw / 10, xw / 10, hy, hz, 56, 0.02), ciemny, B)
      for (const zn of [-1, 1]) siatka(walec((O.zaw.rb + 0.7) / 10, (zn * xw - 0.55) / 10, (zn * xw + 0.55) / 10, hy, hz, 56, 0.01), czarny, B, false)
    }

    // ── zatrzaski: ciemne gniazdo i żółty klawisz ze skosem od przodu
    const zatrzask = (zn: 1 | -1) => {
      const L = typ === 'd'
        ? { gn: [[29.8, 79.6, 2.4], [30, 96.2, 3], [57.6, 98, 2.4], [60.6, 97, 1.5], [60.4, 82.4, 2.4], [57, 81.2, 2]], kl: { zr: [30.6, 59.8], dol: [[30.6, 85.6], [31.1, 84], [32.2, 82.6], [34, 81.8], [57, 82], [58.8, 82.7], [59.8, 84.4]], gora: [[30.6, 92], [31.1, 93.8], [32.2, 95.4], [34.4, 96.6], [57.4, 97.7], [59, 97.2], [59.8, 96]] }, pl: 41.6, x1: 88.4, sk: 2.4 }
        : { gn: [[42.2, 80.6, 2.4], [42.2, 101, 3], [44.6, 106.2, 3], [68.8, 106.4, 3], [75.6, 91, 3], [73, 86, 3]], kl: { zr: [43, 75], dol: [[43, 88], [43.5, 86], [44.6, 84.6], [46.4, 84], [71.4, 86.9], [73.6, 88], [75, 90.4]], gora: [[43, 101], [43.6, 103.2], [45, 105], [47, 105.9], [66.4, 106], [68.4, 104.9], [75, 91.8]] }, pl: 53.6, x1: 100.6, sk: 2.6 }
      const ks = (P: number[][]) => new THREE.Shape(zaokr(P.map(([a, y, r]) => [a, y, r] as [number, number, number]), 6).map(([a, y]) => new THREE.Vector2(a / 10, y / 10)))
      const naBok = (g: THREE.BufferGeometry, f: (zr: number, y: number) => number) => {
        const p = g.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < p.count; i++) { const [zr, y] = [p.getX(i) * 10, p.getY(i) * 10]; p.setXYZ(i, (zn * f(zr, y)) / 10, y / 10, Z(zr)) }
        return g
      }
      siatka(naBok(new THREE.ShapeGeometry(ks(L.gn), 8), (zr, y) => O.bokK(y, zr) + 0.45), new THREE.MeshBasicMaterial({ color: '#1C1E20', side: THREE.DoubleSide }), K, false)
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
          const zr = KL.zr[0] + ((KL.zr[1] - KL.zr[0]) * j) / NU
          const [y0, y1] = [odc(KL.dol, zr), odc(KL.gora, zr)]
          const y = y0 + (y1 - y0) * v
          const [dp, dt, dd, dg] = [zr - KL.zr[0], KL.zr[1] - zr, y - y0, y1 - y]
          const brz = Math.min(gl(0, 1.3, dp), gl(0, 1.3, dt), gl(0, 1.3, dd), gl(0, 1.3, dg))
          // płaska płytka: od przodu stromy brzeg, u góry skos, ku tyłowi lekko opada
          let h = H * (1 - 0.3 * Math.min(1, dp / (KL.zr[1] - KL.zr[0])))
          h = Math.min(h, H * (0.3 + 0.7 * gl(0, 1, dg / L.sk)))
          h = h * brz + 0.2 * (1 - brz)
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

    // ── panel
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
    const s00 = top.sZr(REF[typ])
    const na = (x: number, v: number, h = 0): V3 => { const q = top.s(s00 + v / 10); return [x / 10, q.p[1] + q.n[1] * h, q.p[0] + q.n[0] * h] }
    this.naPanelu = na
    const P = (this.panel = PANELE[typ][this.uklad])
    {
      const { x: [x0, x1], v: [v0, v1] } = P.pole
      const k = plotnoPanelu(P, typ, wersja.slice(0, 5), obrazy.zebra, this.uklad)
      const t = tekstura(k)
      const folia = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.5, specularIntensity: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      const pl = (a: P2, v: P2, h: number, ns = 24) => lata(a[0] / 10, a[1] / 10, s00 + v[0] / 10, s00 + v[1] / 10, h, ns)
      siatka(pl([x0, x1], [v0, v1], 0.015, 40), folia, K, false).renderOrder = 1
      // klawisze
      const uv = (x: number, v: number): P2 => [(x - x0) / (x1 - x0), (v - v0) / (v1 - v0)]
      const wierzch = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      const brzeg = new THREE.MeshPhysicalMaterial({ color: this.uklad === 'dotyk' ? '#999E9F' : '#A9ADAE', roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      for (const q of P.klaw) {
        const { brzeg: bg, wierzch: wg } = klawisz3d(q.ob, this.uklad === 'dotyk' ? 0.13 : 0.07, na, uv)
        const g = new THREE.Group()
        siatka(bg, brzeg, g)
        siatka(wg, wierzch, g)
        K.add(g)
        this.klawisze[q.id] = g
      }
      // ikony stanu: świecąca kopia i poświata
      IKONY.forEach((n, i) => {
        const [x, v, r] = [P.ikony.x[i], P.ikony.v, P.ikony.s]
        const q = plotno(192, 192)
        const c = q.getContext('2d')!
        c.scale(192 / 1.6, 192 / 1.6)
        ikonaStanu(c, n, 0.8, 0.8, 1, '#FFFFFF')
        const m = new THREE.MeshBasicMaterial({ map: tekstura(q), transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
        siatka(pl([x - 0.8 * r, x + 0.8 * r], [v - 0.8 * r, v + 0.8 * r], 0.022, 4), m, K, false).renderOrder = 3
        const po = plotno(128, 128)
        const pc = po.getContext('2d')!
        const pg = pc.createRadialGradient(64, 64, 8, 64, 64, 64)
        pg.addColorStop(0, 'rgba(255,255,255,.6)')
        pg.addColorStop(0.4, 'rgba(255,255,255,.2)')
        pg.addColorStop(1, 'rgba(255,255,255,0)')
        pc.fillStyle = pg
        pc.fillRect(0, 0, 128, 128)
        const bl = new THREE.MeshBasicMaterial({ map: tekstura(po), transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
        siatka(pl([x - 1.5 * r, x + 1.5 * r], [v - 1.5 * r, v + 1.5 * r], 0.02, 4), bl, K, false).renderOrder = 2
        this.diodyM[n] = { ikona: m, blask: bl }
      })
      // ekran
      if (P.ekran) {
        const { x, v } = P.ekran
        const dot = this.uklad === 'dotyk'
        const { w, h } = dot ? DOT : LCD
        const SK = dot ? 4 : 3
        this.ekranK = plotno(w * SK, h * SK)
        this.ekranT = tekstura(this.ekranK)
        const m = (this.ekranM = new THREE.MeshPhysicalMaterial({ color: '#000000', emissive: '#FFFFFF', emissiveMap: this.ekranT, emissiveIntensity: 1, roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.55, specularIntensity: 0.25, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
        siatka(pl(x, v, 0.02), m, K, false)
        // ramka: srebrny kołnierz wokół ekranu dotykowego, cienka czarna obwódka wyświetlacza
        const R = new Zbior()
        const ob = (d: number, hh: number) => {
          const w3: V3[] = []
          const [a, c, e, f] = [x[0] - d, x[1] + d, v[0] - d, v[1] + d]
          const N = 16
          for (let i = 0; i < N; i++) w3.push(na(a + ((c - a) * i) / N, e, hh))
          for (let i = 0; i < N; i++) w3.push(na(c, e + ((f - e) * i) / N, hh))
          for (let i = 0; i < N; i++) w3.push(na(c - ((c - a) * i) / N, f, hh))
          for (let i = 0; i < N; i++) w3.push(na(a, f - ((f - e) * i) / N, hh))
          w3.push(w3[0])
          return w3
        }
        R.mat(0).plat(dot ? [ob(0, 0.02), ob(0.2, 0.05), ob(0.9, 0.058), ob(1.7, 0.04), ob(2.2, 0.01)] : [ob(0, 0.022), ob(0.35, 0.026), ob(0.7, 0.02)])
        siatka(R.geometria(0.5, srK), [dot ? srebro : new THREE.MeshPhysicalMaterial({ color: '#0C0E10', roughness: 0.3, clearcoat: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })], K, false)
      }
    }

    // ── punkty na przodzie klapy
    const nk = b.np + 16 // odcinki proste i narożnik
    const zPetli = (L: V3[]) => (y: number) => { let i = 0; while (i < nk - 2 && L[i + 1][1] < y) i++; const [a, c] = [L[i], L[i + 1]]; return { zr: a[2] + ((c[2] - a[2]) * (y - a[1])) / (c[1] - a[1]), dz: (c[2] - a[2]) / (c[1] - a[1]) } }
    const czolo = zPetli(b.L0)
    const naCzole = (x: number, y: number, h = 0.012): { p: V3; k: number } => {
      const q = czolo(y)
      const kat = Math.atan(-q.dz)
      return { p: [x / 10, y / 10 - Math.sin(kat) * h, Z(q.zr) + Math.cos(kat) * h], k: kat }
    }
    /** ciemna linia podziału na powierzchni: punkty z normalnymi, szerokość w mm */
    const wstazka = (T: { p: V3; n: V3 }[], szer: number, m: THREE.Material, rodzic: THREE.Object3D) => {
      const p: number[] = []
      const I: number[] = []
      T.forEach((q, i) => {
        const a = new THREE.Vector3(...T[Math.max(0, i - 1)].p)
        const c = new THREE.Vector3(...T[Math.min(T.length - 1, i + 1)].p)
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
    if (b.wew) {
      // t: rowek wewnątrz czoła, od szwu przez zaokrąglone rogi
      const L = b.wew
      const T = [...L.map(([x, y]) => [-x, y] as P2), ...[...L].reverse().slice(1).map(([x, y]) => [x, y] as P2)].map(([x, y]) => { const q = naCzole(x, y, 0.006); return { p: q.p, n: [0, -Math.sin(q.k), Math.cos(q.k)] as V3 } })
      wstazka(T, 1, linM(0.9), K)
      // język klapy nad szczeliną: płytka z okrągłymi rogami, tuż przed czołem podstawy; brzeg wycięcia łapie światło
      const X = O.szcz.x - 0.9
      const jz = new THREE.Shape(zaokr([[-X, 68.6, 3.4], [X, 68.6, 3.4], [X, 77, 0.3], [-X, 77, 0.3]], 8).map(([x, y]) => new THREE.Vector2(x / 10, y / 10)))
      const jg = new THREE.ExtrudeGeometry(jz, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 4, curveSegments: 10 })
      jg.translate(0, 0, Z(17.75) - 0.3)
      siatka(wygladz(jg, 0.7), ciemny, K)
      const W = O.szcz.x
      const zw = (y: number) => Z(18.2 + ((73.1 - y) * 0.7) / 9.1)
      const R = 4
      for (const zn of [-1, 1]) {
        const s = new THREE.Shape()
        s.moveTo((zn * W) / 10, O.szcz.y / 10)
        s.lineTo((zn * W) / 10, (O.szcz.y + R) / 10)
        for (let i = 1; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); s.lineTo((zn * (W - R + R * Math.cos(a))) / 10, (O.szcz.y + R - R * Math.sin(a)) / 10) }
        const g = new THREE.ShapeGeometry(s)
        g.translate(0, 0, zw(66) - 0.005)
        siatka(g, ciemny, B, false)
      }
      const luk = Array.from({ length: 13 }, (_, i) => (i / 12) * (Math.PI / 2))
      const P: P2[] = [[-W, 73], ...luk.map((a): P2 => [-(W - R + R * Math.cos(a)), 68 - R * Math.sin(a)]), ...[...luk].reverse().map((a): P2 => [W - R + R * Math.cos(a), 68 - R * Math.sin(a)]), [W, 73]]
      wstazka(P.map(([x, y]) => ({ p: [x / 10, y / 10, zw(y) + 0.008] as V3, n: [0, 0, 1] as V3 })), 0.6, new THREE.MeshPhysicalMaterial({ color: '#5E6265', roughness: 0.4, side: THREE.DoubleSide }), B)
    }
    {
      // podstawa: pionowe linie podziału między czołem a boczną listwą
      const wb = b.wb
      const xl = typ === 'd' ? 76.6 : 78.2
      const T = (zn: number) => wb.filter((q) => q.o[1] > (typ === 'd' ? 9 : 10) && q.o[0] < 60).map((q, i, A) => {
        const [a, c] = [A[Math.max(0, i - 1)].o, A[Math.min(A.length - 1, i + 1)].o]
        const l = Math.hypot(c[0] - a[0], c[1] - a[1])
        const n: V3 = [0, -(c[0] - a[0]) / l, (a[1] - c[1]) / l]
        return { p: [(zn * xl) / 10, q.o[1] / 10 + n[1] * 0.006, Z(q.o[0]) + n[2] * 0.006] as V3, n }
      })
      for (const zn of [-1, 1]) wstazka(T(zn), 0.45, linM(typ === 'd' ? 0.5 : 0.8), B)
    }
    {
      // głowa Zebry w zaokrąglonym kwadracie
      const G = typ === 'd' ? { x: [50.4, 67], y: [84.9, 101.6] } : { x: [48.3, 66], y: [138.9, 156.5] }
      const [w, h] = [G.x[1] - G.x[0], G.y[1] - G.y[0]]
      const k = plotno(720, Math.round((720 * h) / w))
      const c = k.getContext('2d')!
      const q = 720 / w
      c.scale(q, q)
      c.fillStyle = 'rgba(5,6,8,.92)'
      c.beginPath(); c.roundRect(0.05, 0.05, w - 0.1, h - 0.1, 2.7); c.fill()
      c.globalCompositeOperation = 'destination-out'
      c.beginPath(); c.roundRect(0.75, 0.75, w - 1.5, h - 1.5, 2.1); c.fill()
      c.globalCompositeOperation = 'source-over'
      c.fillStyle = '#34383C'
      c.beginPath(); c.roundRect(0.72, 0.72, w - 1.44, h - 1.44, 2.1); c.fill()
      const gz = plotno(582, 642)
      const e = gz.getContext('2d')!
      e.drawImage(obrazy.zebra, GLOWA[0], GLOWA[1], GLOWA[2], GLOWA[3], 0, 0, 582, 642)
      e.globalCompositeOperation = 'source-in'
      e.fillStyle = '#F2F4F4'
      e.fillRect(0, 0, 582, 642)
      const gh = h * 0.72
      const gw = (gh * GLOWA[2]) / GLOWA[3]
      c.drawImage(gz, (w - gw) / 2 + 0.2, (h - gh) / 2, gw, gh)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 10, h / 10), new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, roughness: 0.45, clearcoat: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
      const n = naCzole((G.x[0] + G.x[1]) / 2, (G.y[0] + G.y[1]) / 2)
      m.position.set(...n.p)
      m.rotation.x = n.k
      m.receiveShadow = true
      K.add(m)
    }
    if (typ === 'd' && this.uklad === 'dotyk') {
      // nazwa na skośnej obwódce między ekranem a czołem
      const [a, c]: P2[] = [[5.1, 109.7], [19.2, 118.9]]
      const kat = Math.atan2(c[1] - a[1], c[0] - a[0])
      const [w, h] = [48, 7.4]
      const k = plotno(w * 24, h * 24)
      const q = k.getContext('2d')!
      q.scale(24, 24)
      nadruk(q, obrazy.zebra, [0.4, 26.8], 0.5, 6.4, [29.4, 45], wersja.slice(0, 5), '#565C5F')
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 10, h / 10), new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
      const zr = 11.4
      const y = a[1] + (zr - a[0]) * Math.tan(kat)
      m.position.set(0.53 + w / 20, y / 10 + 0.012 * Math.cos(kat), Z(zr) + 0.012 * Math.sin(kat))
      m.rotation.x = -Math.PI / 2 + kat
      m.receiveShadow = true
      K.add(m)
    }

    const okno = typ === 'd' ? { zr: [O.okno.zr[0] - 1, O.okno.zr[1] - 2] as P2, x: O.okno.x + 0.6 } : undefined
    this.w = wnetrze(b as unknown as Parameters<typeof wnetrze>[0], typ, K, B, this.g, { obud: ciemny, czarny, zolty }, true, wersja, { okno, bezZlaczy: true, sx: typ === 't' ? 3.2 : 0, jezyk: false, pasDol: typ === 't' ? 6 : 0 })
    if (typ === 't') {
      // tło szczeliny pod językiem klapy: z przodu widać czerń, a nie listwę odrywania
      const q = siatka(new THREE.PlaneGeometry((2 * O.szcz.x - 1) / 10, 0.9), new THREE.MeshBasicMaterial({ color: '#08090A', side: THREE.DoubleSide }), K, false)
      q.position.set(0, 6.86, Z(20.6))
      q.userData.y = q.position.y
      this.w.tlo.push(q)
    }
    this.tyl = tyl(typ, Z, B, ciemny)
    this.zeruj()
  }

  /** diody stanu: kolor i moc 0–1 */
  dioda(n: Ikona, kolor = ZIELONY, moc = 1) {
    const q = this.diodyM[n]
    q.ikona.color.set(kolor)
    q.ikona.opacity = moc
    q.blask.color.set(kolor)
    q.blask.opacity = 0.4 * moc
  }
  zgasDiody() {
    for (const n of IKONY) this.dioda(n, ZIELONY, 0)
  }
  /** treść ekranu dotykowego (ZD621) albo wyświetlacza (ZD620); jasność 0–1 */
  ekran(s: StanDotyku | StanWysw, jasnosc = 0.8) {
    if (!this.ekranK || !this.ekranT || !this.ekranM) return
    this.ekranM.emissiveIntensity = jasnosc
    const kl = JSON.stringify(s)
    if (kl === this.ekranKl) return
    this.ekranKl = kl
    const c = this.ekranK.getContext('2d')!
    const { w } = this.uklad === 'dotyk' ? DOT : LCD
    const q = this.ekranK.width / w
    c.setTransform(q, 0, 0, q, 0, 0)
    c.clearRect(0, 0, 9999, 9999)
    if (this.uklad === 'dotyk') rysujDotyk(c, s as StanDotyku)
    else rysujWysw(c, s as StanWysw)
    if (this.uklad === 'dotyk') {
      // ekran leży w zagłębieniu: cień górnej i lewej krawędzi
      const { h } = DOT
      const g = c.createLinearGradient(0, 0, 0, 13)
      g.addColorStop(0, 'rgba(0,0,0,.75)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g
      c.fillRect(0, 0, w, 13)
      const g2 = c.createLinearGradient(0, 0, 8, 0)
      g2.addColorStop(0, 'rgba(0,0,0,.6)')
      g2.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g2
      c.fillRect(0, 0, 8, h)
    }
    this.ekranT.needsUpdate = true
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
    this.zgasDiody()
    this.tyl.diodyLan(0, 0)
    if (this.uklad === 'dotyk') this.ekran({ e: 'home' })
    if (this.uklad === 'lcd') this.ekran({ e: 'gotowa' })
    this.otworz(0)
  }
}
