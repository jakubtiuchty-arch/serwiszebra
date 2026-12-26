import * as THREE from 'three'
import { boczna, plotno, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { WOZ } from '../zd220/wnetrze'
import { Zbior } from '../zd220/skorupa'
import { linia, modul, petla, wytnij, type Pkt, type Slup } from './opcje-bryly'
import type { Drukarka, Wersja } from './model'
import { OPIS, tab, type P2, type V3 } from './skorupa'

// Opcje fabryczne ZD620/ZD621 z rysunków wymiarowych i ilustracji Zebry (ZD620/ZD420 User Guide, s. 26–30, 44–54, 68, 177–180
// i 266–286 oraz ZD421/ZD621 Service Manual, s. 24–25 i 150–153): obcinak, odklejak, podstawa z akumulatorem i płytka
// „media dancer”. Wymiary w mm rysunku: x od osi, y nad blatem, zr = odległość od czoła w głąb.

/** stan jednej diody akumulatora */
export type St4 = { kolor: string; moc: number }
export type Odklejak = {
  /** 0 zamknięte, 1 otwarte drzwiczki */
  otwarty?: number
  /** 0 zatrzask w spoczynku, 1 odciągnięty od drukarki */
  zatrzask?: number
}
export type Bateria = {
  /** [0] stan akumulatora (błyskawica), [1..3] kreski naładowania od dołu */
  diody?: [St4, St4, St4, St4]
  /** 0 akumulator wysunięty za podstawę, 1 wsunięty do końca (domyślnie 1) */
  wsuniecie?: number
}
type Typ = 'd' | 't'
const typOf = (w: Wersja): Typ => (w.endsWith('t') ? 't' : 'd')
const RAD = Math.PI / 180

/** wysokość podstawy z akumulatorem w cm: o tyle wyżej stoi drukarka */
export const WYS_PODSTAWY: Record<Typ, number> = { d: 5.2, t: 5.46 }

// ───────── obcinak
const OBC = {
  d: {
    ob: [[-76.5, 1.4, 4], [76.5, 1.4, 4], [79.5, 93, 14], [-79.5, 93, 14]] as Pkt[], gora: 108.5,
    cz: [[-27.8, 93], [-19.6, 1.4, 23], [60, 1.4]] as Pkt[], odst: 0.8,
    rama: [[-70, 58.8, 1.5], [70, 58.8, 1.5], [67.5, 76.2, 5], [-67.5, 76.2, 5]] as Pkt[], wew: [[-65.5, 66.4, 0.8], [65.5, 66.4, 0.8], [65, 73.4, 2.5], [-65, 73.4, 2.5]] as Pkt[],
    noz: -11.4, et: 71.4, dol: 37,
  },
  t: {
    ob: [[-82, 3.4, 4], [82, 3.4, 4], [86.5, 92, 14], [-86.5, 92, 14]] as Pkt[], gora: 95.3,
    cz: [[-19.3, 92], [-13.2, 3.4, 18], [70, 3.4]] as Pkt[], odst: 1.6,
    rama: [[-70, 50.6, 1.5], [70, 50.6, 1.5], [67.5, 68, 5], [-67.5, 68, 5]] as Pkt[], wew: [[-65.5, 58, 0.8], [65.5, 58, 0.8], [65, 65, 2.5], [-65, 65, 2.5]] as Pkt[],
    noz: -3.6, et: 63.6, dol: 52,
  },
}
// ───────── odklejak: drzwiczki w położeniu otwartym jak na rysunku, H = oś obrotu, kat = droga do zamknięcia
const ODK = {
  d: {
    ob: [[62.8, 1.4, 1], [75.5, 1.4, 4], [77.6, 66, 14], [62.8, 66, 1.4]] as Pkt[], gora: 69.4, cz: [[-10.8, 66], [-4.1, 1.4, 20], [60, 1.4]] as Pkt[], dol: 37,
    H: [3.7, 17.5] as P2, kat: 73.3, A: [-0.5, 8.6] as P2, C: [-46.9, 17.6] as P2, E: [-45, 36] as P2, os: [-32, 41.4] as P2,
    bok: [[-41, 41.6], [-37.6, 44.8], [-35, 47], [-31.6, 47.6], [-27, 46.4], [-15, 41], [-7, 35.8, 3], [-3.4, 24, 6], [-1, 10.4]] as Pkt[],
    plytka: [[13.2, 71.6], [8.2, 70.4], [8.2, 67.4], [11.4, 67.2]] as P2[],
    tyl: [[10.6, 68.6], [22.6, 61, 3], [24.2, 50, 10], [20.4, 33, 14], [11, 19, 8], [3, 8.6]] as Pkt[], gorna: 13.6, apron: 7.4,
  },
  t: {
    ob: [[62.8, 1.8, 1], [76.4, 1.8, 4], [78.7, 53.5, 14], [62.8, 53.5, 1.4]] as Pkt[], gora: 60.6, cz: [[2.6, 53.5], [17.3, 1.8, 18], [80, 1.8]] as Pkt[], dol: 50,
    H: [19.2, 14.8] as P2, kat: 59.7, A: [9.3, 12.1] as P2, C: [-22.6, 20] as P2, E: [-20.2, 40.8] as P2, os: [-8.8, 45.4] as P2,
    bok: [[-17.6, 44.6], [-13.4, 48.8], [-11, 50.9], [-7.6, 51.6], [-3.4, 50.4], [4, 46.6], [11, 41, 3], [13.6, 28, 6], [10.4, 13.4]] as Pkt[],
    plytka: [[27.2, 66.6], [20.2, 61.8], [20.2, 58.2], [24.6, 60.4]] as P2[],
    tyl: [[23.4, 60.6], [33.6, 61, 3], [38.8, 54.6, 4], [38.6, 41, 10], [32.6, 26, 12], [25, 15, 8], [18, 8.4]] as Pkt[], gorna: 36, apron: 7.4,
  },
}
/** punkt drzwiczek z położenia otwartego [zr, y] przy otwarciu k 0..1 */
const obrot = (typ: Typ, [zr, y]: P2, k: number): P2 => {
  const { H, kat } = ODK[typ]
  const a = kat * (1 - k) * RAD
  const [f, v] = [H[0] - zr, y - H[1]]
  return [H[0] - (f * Math.cos(a) - v * Math.sin(a)), H[1] + f * Math.sin(a) + v * Math.cos(a)]
}
/** punkt na ukośnej ściance drzwiczek (z żebrami): u 0 dolna krawędź … 1 górna, h mm nad powierzchnią */
const naSk = (typ: Typ, u: number, h: number): P2 => {
  const { C, E } = ODK[typ]
  const l = Math.hypot(E[0] - C[0], E[1] - C[1])
  const e: P2 = [(E[0] - C[0]) / l, (E[1] - C[1]) / l]
  return [C[0] + e[0] * l * u - e[1] * h, C[1] + e[1] * l * u + e[0] * h]
}
const U_CZUJ = { d: 0.8, t: 0.79 }

// ───────── podstawa z akumulatorem: y nad blatem, na którym stoi podstawa
const POD = {
  d: { zr: [3.8, 216.2], H: 52, h: [[0, 40.4], [12.6, 44.8], [20, 45.4], [32, 49.2], [192, 49.2]] as P2[], tyl: { od: 196.4, y: 35 }, wciecie: { zr: [70, 158], gl: 9.6 }, plyta: [27, 215.4], wieza: { zr: [216.9, 239], y: 82.6 } },
  t: { zr: [17.7, 265], H: 54.6, h: [[0, 41.8], [12.6, 48.3], [30.8, 51.7], [220, 51.7]] as P2[], tyl: { od: 244, y: 36 }, wciecie: { zr: [104, 211], gl: 11 }, plyta: [33, 263.6], wieza: { zr: [266, 288.6], y: 83 } },
}
const AKU = { x: [-9.4, 80.4] as P2, y: [3, 34.4] as P2, dl: 190, gniazdo: [29, 25] as P2, przycisk: [10.5, 25] as P2, wieza: [47, 85] as P2 }
const DIODY = { x: 64, blysk: 30.5, bat: [10.4, 21.6] as P2 }
const WYSUW = 21.5

type Czesc = { g: THREE.BufferGeometry; w: THREE.BufferGeometry; m: THREE.Mesh }

export class Opcje {
  /** cm, o ile drukarka stoi wyżej na podstawie z akumulatorem */
  readonly wysPodstawy: number
  readonly gObcinak = new THREE.Group()
  readonly gOdklejak = new THREE.Group()
  readonly gPodstawa = new THREE.Group()
  /** akumulator wysuwany do tyłu; przycisk kontrolny do wciśnięcia (przycisk.position.z) */
  readonly gAkumulator = new THREE.Group()
  przycisk = new THREE.Group()
  readonly gTancerz = new THREE.Group()
  private typ: Typ
  private noz = new THREE.Group()
  private drzwi = new THREE.Group()
  private zatrzask = new THREE.Group()
  private lampy: { m: THREE.MeshBasicMaterial[]; blask: THREE.MeshBasicMaterial }[] = []
  private wyciete: Czesc[] | null = null
  private zbudowane = { obcinak: false, odklejak: false, podstawa: false }
  private stal = new THREE.MeshPhysicalMaterial({ color: '#D3D8DC', metalness: 0.95, roughness: 0.22, clearcoat: 0.4, side: THREE.DoubleSide })
  private cynk = new THREE.MeshPhysicalMaterial({ color: '#C9C8C4', metalness: 0.25, roughness: 0.42, side: THREE.DoubleSide })
  private wnetrze = new THREE.MeshPhysicalMaterial({ color: '#1D1F21', roughness: 0.55, clearcoat: 0.12, clearcoatRoughness: 0.5, side: THREE.DoubleSide })
  private mrok = new THREE.MeshBasicMaterial({ color: '#050607', side: THREE.DoubleSide })

  constructor(private d: Drukarka) {
    this.typ = d.typ
    this.wysPodstawy = WYS_PODSTAWY[d.typ]
    d.g.add(this.gObcinak, this.gOdklejak, this.gPodstawa)
    this.budujTancerza()
    this.zeruj()
  }
  zeruj(): void {
    this.obcinak(false)
    this.odklejak(null)
    this.bateria(null)
    this.tancerz(0)
  }
  /** `noz`: 0 schowany, 1 opuszczony na etykietę */
  obcinak(widac: boolean, noz = 0): void {
    if (widac && !this.zbudowane.obcinak) this.budujObcinak()
    this.gObcinak.visible = widac
    this.noz.position.y = -0.58 * Math.max(0, Math.min(1, noz))
  }
  odklejak(o: Odklejak | null): void {
    if (o && !this.zbudowane.odklejak) this.budujOdklejak()
    this.gOdklejak.visible = !!o
    // standardowa osłona przodu ustępuje modułowi: wałek odsłonięty, pod nim wnęka drzwiczek
    this.wyciete?.forEach((c) => { c.m.geometry = o ? c.w : c.g })
    if (!o) return
    const { kat } = ODK[this.typ]
    this.drzwi.rotation.x = kat * RAD * (o.otwarty ?? 0)
    const z = 0.3 * (o.zatrzask ?? 0)
    this.zatrzask.position.set(0, -Math.sin(kat * RAD) * z, Math.cos(kat * RAD) * z)
  }
  bateria(o: Bateria | null): void {
    if (o && !this.zbudowane.podstawa) this.budujPodstawe()
    this.gPodstawa.visible = !!o
    if (!o) return
    const w = o.wsuniecie ?? 1
    this.gAkumulator.position.z = -WYSUW * (1 - w)
    // diody siedzą na czole akumulatora: w okienkach podstawy świecą dopiero po wsunięciu do końca
    const jest = Math.max(0, Math.min(1, (w - 0.96) / 0.04))
    this.lampy.forEach((l, i) => {
      const s = o.diody?.[i] ?? { kolor: '#000000', moc: 0 }
      const k = new THREE.Color(s.kolor)
      const moc = Math.max(0, Math.min(1, s.moc))
      l.m.forEach((m, j) => m.color.set('#3A3E41').lerp(k, j ? moc : moc * jest))
      l.blask.color.copy(k)
      l.blask.opacity = 0.75 * moc * jest
    })
  }
  /** wychylenie płytki „media dancer” 0..1: etykiety napięte dociskają ją do sprężyny */
  tancerz(x = 0): void {
    this.gTancerz.rotation.x = (this.typ === 'd' ? -4.6 : -6) * RAD * Math.max(0, Math.min(1, x))
  }

  // ───────────── budowa
  private siatka(g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, cien = true) {
    const s = new THREE.Mesh(g, m)
    s.castShadow = cien
    s.receiveShadow = true
    r.add(s)
    return s
  }
  /** wycisk profilu [zr, y, promień] między x0 a x1 (mm) */
  private pr(P: Pkt[], x0: number, x1: number, m: THREE.Material, r: THREE.Object3D, faza = 0.3) {
    const Z = this.d.b.Z
    return this.siatka(boczna(zaokr(P.map(([a, y, p]) => [Z(a), y / 10, (p ?? 0) / 10] as [number, number, number]), 7), x0 / 10, x1 / 10, faza / 10), m, r)
  }
  private kostka(x: P2, zr: P2, y: P2, m: THREE.Material, r: THREE.Object3D, faza = 0.3) {
    return this.pr([[zr[0], y[0]], [zr[1], y[0]], [zr[1], y[1]], [zr[0], y[1]]], x[0], x[1], m, r, faza)
  }
  private wal(r: number, x0: number, x1: number, [zr, y]: P2, m: THREE.Material, rodzic: THREE.Object3D, faza = 0.4) {
    return this.siatka(walec(r / 10, x0 / 10, x1 / 10, y / 10, this.d.b.Z(zr), 48, faza / 10), m, rodzic)
  }
  /** wałek wzdłuż osi z: środek [x, y], zr od–do */
  private kolek(r: number, x: number, y: number, zr: P2, m: THREE.Material, rodzic: THREE.Object3D, faza = 0.3) {
    const Z = this.d.b.Z
    const g = walec(r / 10, 0, (zr[1] - zr[0]) / 10, 0, 0, 44, faza / 10)
    g.rotateY(Math.PI / 2)
    g.translate(x / 10, y / 10, Z(zr[0]))
    return this.siatka(g, m, rodzic)
  }
  /** przednia krawędź drukarki [zr(y)] od dołu po klapę: tu styka się tylna krawędź modułu */
  private czoloDruk(odst: number) {
    const O = OPIS[this.typ]
    const B = O.baza.map(([o]): P2 => o).filter(([z, y], i, T) => i === 0 || (z < 70 && y < T[i - 1][1]))
    const K = O.czolo.p.map(([, y, z]): P2 => [z - odst, y])
    const k: P2 = [O.czolo.k[2] - odst, O.czolo.k[1]]
    return tab([...B.map(([z, y]): P2 => [y, z + 0.6]).reverse(), ...K.map(([z, y]): P2 => [y, z]), [k[1], k[0]] as P2])
  }

  private budujObcinak() {
    this.zbudowane.obcinak = true
    const { typ, d, gObcinak: G } = this
    const Z = d.b.Z
    const D = OBC[typ]
    const cz = linia(D.cz)
    const tylna = this.czoloDruk(D.odst)
    const [x0, x1] = [D.ob[1], D.ob[2]]
    const xg = x0[0] + ((x1[0] - x0[0]) * (D.gora - x0[1])) / (x1[1] - x0[1])
    const [ob, lejek] = modul(Z, {
      ob: D.ob, tyl: [D.ob[0], D.ob[1], [xg, D.gora, 14], [-xg, D.gora, 14]],
      cz, tz: (y) => Math.min(D.dol, tylna(y)), r: 1.8, row: 5, sc: 2.6,
      szcz: { rama: D.rama, wew: D.wew, gl: 11 },
    })
    this.siatka(ob, d.mat.ciemny, G)
    this.siatka(lejek!, this.wnetrze, G)
    this.kostka([-D.ob[1][0] + 6, D.ob[1][0] - 6], [14, D.dol], [0.9, D.ob[0][1] + 1], d.mat.ciemny, G)
    for (const x of [-52, 52]) this.kostka([x - 7, x + 7], [22, 36], [0, 2], d.mat.czarny, G, 0.5)
    // żebra pochylni w szczelinie
    const [yr, yw] = [D.rama[0][1], D.wew[0][1]]
    const zf = cz(yr)
    const zw = cz(yw) + 11
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * 8.7
      this.pr([[zf - 0.1, yr - 0.3], [zf - 0.1, yr + 0.5], [zf + 1.6, yr + 2.4], [zw + 1, yw + 0.7], [zw + 1, yw - 1.4]], x - 0.6, x + 0.6, this.wnetrze, G, 0.15)
    }
    // ciemny kanał za szczeliną: etykieta wychodzi z mroku, przed nim nóż i nieruchome dolne ostrze
    const zn = D.noz
    const K = new Zbior().mat(0)
    const wys = (P: Pkt[], a: number, dy = 0): V3[] => petla(P, 0, 4, 4).map(([x, y]) => [x / 10, (y + dy) / 10, Z(a)])
    K.plat([petla(D.wew, 0, 4, 4).map(([x, y]): V3 => [x / 10, y / 10, Z(cz(y) + 11)]), wys(D.wew, zn + 6)])
    this.siatka(K.geometria(0.4), this.mrok, G, false)
    const tlo = new THREE.Shape(petla(D.wew, 0, 4, 4).map(([x, y]) => new THREE.Vector2(x / 10, y / 10)))
    this.siatka(new THREE.ShapeGeometry(tlo).translate(0, 0, Z(zn + 5)), this.mrok, G, false)
    const X = D.wew[2][0] - 1
    this.pr([[zn, D.wew[2][1] + 7], [zn + 0.7, D.wew[2][1] + 7], [zn + 0.7, D.wew[2][1] - 0.4], [zn, D.wew[2][1] - 1.2]], -X, X, this.stal, this.noz, 0.06)
    G.add(this.noz)
    this.pr([[zn + 0.8, yw - 3], [zn + 1.5, yw - 3], [zn + 1.5, D.et - 3.4], [zn + 0.8, D.et - 3.9]], -X, X, this.stal, G, 0.06)
    // od środka: jasna blacha mechanizmu z zagięciem i czarne wkręty
    const zb = tylna(D.gora) - (typ === 'd' ? 11 : 8)
    const yb = D.et + (typ === 'd' ? 5.4 : 7)
    const yk = D.gora - (typ === 'd' ? 9.5 : 5)
    const X2 = D.ob[2][0] - 7
    const r1 = yb + (yk - yb) * 0.42
    const zd = tylna(yb) - 5.5
    this.pr([[zb, yk], [zb, r1 + 3, 1.5], [zd, r1, 1.5], [zd - 1, yb], [zd - 2, yb], [zd - 1.2, r1 - 0.6, 1.5], [zb - 1, r1 + 2.2, 1.5], [zb - 1, yk]], -X2, X2, this.cynk, G, 0.1)
    for (const x of [-X2 + 6, X2 - 6]) this.kolek(3, x, yk - (yk - r1) * 0.42, [zb - 0.5, zb + 2.4], d.mat.czarny, G, 1.2)
  }

  private budujOdklejak() {
    this.zbudowane.odklejak = true
    const { typ, d, gOdklejak: G } = this
    const Z = d.b.Z
    const D = ODK[typ]
    const cz = linia(D.cz)
    const tylna = this.czoloDruk(0.6)
    const { ciemny, zolty } = d.mat
    // policzki po bokach drzwiczek
    for (const s of [1, -1]) {
      const lu = (P: Pkt[]) => P.map(([x, y, r]) => [x * s, y, r] as Pkt)
      const T: Pkt[] = [D.ob[0], D.ob[1], [D.ob[2][0], D.gora, 14], [D.ob[3][0], D.gora, 1.4]]
      const [g] = modul(Z, { ob: lu(D.ob), tyl: lu(T), cz, tz: (y) => Math.min(D.dol, tylna(y) + 1), r: 1.3 })
      this.siatka(g, ciemny, G)
      // ściana wnęki od policzka do tylnej ściany
      const [a, c] = [D.tyl[0], D.tyl[D.tyl.length - 1]]
      const przod = Array.from({ length: 13 }, (_, i): P2 => { const y = c[1] + ((D.ob[2][1] - 1.6 - c[1]) * i) / 12; return [cz(y) + 1.8, y] })
      const sc = new THREE.Shape([...zaokr(D.tyl, 8), ...przod, [tylna(D.gora), D.gora - 0.8], [a[0], a[1]]].map(([z, y]) => new THREE.Vector2(-Z(z as number), (y as number) / 10)))
      this.siatka(new THREE.ShapeGeometry(sc).rotateY(Math.PI / 2).translate((s * 62.85) / 10, 0, 0), this.wnetrze, G)
    }
    // tylna ściana wnęki, płytka przy wałku ze stalową krawędzią odklejania, dolna listwa ze szczeliną na podkład
    {
      const T = zaokr(D.tyl, 10)
      const W = new Zbior().mat(0)
      W.plat(T.map(([z, y]): V3[] => [-62.9, -20, 20, 62.9].map((x): V3 => [x / 10, y / 10, Z(z)])))
      this.siatka(W.geometria(0.6), this.wnetrze, G)
      this.pr([...D.plytka.map(([z, y]) => [z, y] as Pkt)], -62.8, 62.8, ciemny, G, 0.2)
      const [e, f] = [D.plytka[1], D.plytka[2]]
      this.pr([[e[0] - 0.7, e[1] + 0.05, 0.4], [e[0] + 0.5, e[1] + 0.35], [f[0] + 0.5, f[1] + 0.6], [f[0] - 0.7, f[1] + 0.6]], -56.5, 62, this.stal, G, 0.05)
      const yy = [D.apron, 6, 4.8, 3.6, 2.6, D.ob[0][1] + 0.3]
      this.pr([...yy.map((y) => [cz(y) + 0.8, y] as Pkt), [D.dol, D.ob[0][1] + 0.3], [D.dol, 4.2], [cz(3.6) + 6, 5], [cz(D.apron) + 3, D.apron]], -62.8, 62.8, ciemny, G, 0.15)
    }
    // drzwiczki: geometria w położeniu otwartym z rysunku, obrót wokół osi H
    const [hz, hy] = [Z(D.H[0]), D.H[1] / 10]
    this.drzwi.position.set(0, hy, hz)
    G.add(this.drzwi)
    const w0 = new THREE.Group()
    w0.rotation.x = -D.kat * RAD
    this.drzwi.add(w0)
    const W = new THREE.Group()
    W.position.set(0, -hy, -hz)
    w0.add(W)
    const { A, C, E, os } = D
    const l = Math.hypot(C[0] - A[0], C[1] - A[1])
    const v: P2 = [(C[0] - A[0]) / l, (C[1] - A[1]) / l]
    const doA = (s: number, h: number): P2 => [C[0] - v[0] * s - v[1] * h, C[1] - v[1] * s + v[0] * h]
    // kątownik: ściana przednia i ukośna ściana z żebrami
    const gr = 2.4
    const naE = (h: number) => naSk(typ, 1, h)
    this.pr([[A[0], A[1]], [C[0], C[1], 1.2], [...naE(0), 0.8] as unknown as Pkt, [...naE(-gr)] as Pkt, [C[0] + gr + 0.2, C[1] + gr + 0.4, 0.8], [A[0], A[1] + gr]], -62.2, 62.2, ciemny, W, 0.25)
    for (const x of [-51.8, -41.2, -30.3, -19.2, -7, 7, 19.4, 30.5, 41.2, 52.2]) {
      const kr = Math.abs(x) < 10
      const [a, b, c2, e] = [naSk(typ, kr ? 0.58 : 0.02, 0.7), naSk(typ, 0.9, 0.7), naSk(typ, 0.93, -0.6), naSk(typ, kr ? 0.58 : 0, -0.6)]
      this.pr([[a[0], a[1], 0.4], b, c2, e], x - 0.6, x + 0.6, ciemny, W, 0.15)
      if (!kr) this.pr([[C[0] - 0.7, C[1] + 0.6], [C[0] - 0.1, C[1] - 0.8, 0.4], doA(3.4, 0), doA(3.4, -0.8), [C[0] + 1, C[1] + 1]], x - 0.6, x + 0.6, ciemny, W, 0.1)
    }
    // boki drzwiczek, wałek dociskowy na metalowej osi w białych tulejach
    const bok = zaokr([[...C, 1.4] as unknown as Pkt, [...E] as unknown as Pkt, ...D.bok, [A[0], A[1] + 1]], 6) as P2[]
    for (const s of [1, -1]) {
      this.pr(bok.map(([a, y]) => [a, y] as Pkt), Math.min(s * 58.4, s * 61.8), Math.max(s * 58.4, s * 61.8), ciemny, W, 0.3)
      this.wal(4.1, Math.min(s * 53.6, s * 58), Math.max(s * 53.6, s * 58), os, new THREE.MeshPhysicalMaterial({ color: '#DADCDC', roughness: 0.45 }), W)
    }
    this.wal(2.5, -58, 58, os, this.stal, W)
    this.wal(4.7, -42, 47.6, os, new THREE.MeshPhysicalMaterial({ color: '#8C98A1', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }), W, 0.5)
    // półka pod wałkiem
    const p1 = naSk(typ, 0.86, -gr)
    this.pr([[p1[0], p1[1]], [os[0] + 3, p1[1] - 0.6], [os[0] + 9, p1[1] - 6.6], [os[0] + 9, p1[1] - 8.4], [os[0] + 2.2, p1[1] - 2.6], [p1[0], p1[1] - 2]], -58.4, 58.4, this.wnetrze, W, 0.15)
    // czujnik pobrania etykiety: okienko w ukośnej ściance
    {
      const okno = (r: number, h: number, m: THREE.Material) => {
        const [a, b] = [U_CZUJ[typ] - r / Math.hypot(E[0] - C[0], E[1] - C[1]), U_CZUJ[typ] + r / Math.hypot(E[0] - C[0], E[1] - C[1])]
        this.pr([naSk(typ, a, h), naSk(typ, b, h), naSk(typ, b, -0.8), naSk(typ, a, -0.8)], -r, r, m, W, 0.1)
      }
      okno(3.2, 0.12, this.mrok)
      okno(2.7, 0.3, new THREE.MeshPhysicalMaterial({ color: '#8D969C', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }))
    }
    // złoty zatrzask na krawędzi drzwiczek: rama z wgłębieniem na palec i pięcioma rowkami
    {
      const q = this.zatrzask
      W.add(q)
      const L = 11.4 / Math.hypot(E[0] - C[0], E[1] - C[1])
      const h = 1.1
      const kr: Pkt = [C[0] - h * 1.05, C[1] - h * 1.05, 1.6]
      const pas = (u0: number, x0: number, x1: number) => this.pr([naSk(typ, u0, h), kr, doA(8.4, h), doA(8.4, -1), [C[0] + 1.4, C[1] + 1.4], naSk(typ, u0, -1)], x0, x1, zolty, q, 0.3)
      pas(L, -15.3, -11.6)
      pas(L, 11.6, 15.3)
      pas(L * 0.3, -11.7, 11.7)
      this.pr([naSk(typ, L, h), naSk(typ, L * 0.84, h), naSk(typ, L * 0.84, -1), naSk(typ, L, -1)], -11.7, 11.7, zolty, q, 0.2)
      const dno = new THREE.MeshPhysicalMaterial({ color: '#C98500', roughness: 0.5, side: THREE.DoubleSide })
      this.pr([naSk(typ, L * 0.9, 0.2), naSk(typ, L * 0.2, 0.2), naSk(typ, L * 0.2, -1), naSk(typ, L * 0.9, -1)], -12, 12, dno, q, 0.05)
      for (let i = -2; i <= 2; i++) this.pr([naSk(typ, L * 0.76, 0.26), naSk(typ, L * 0.38, 0.26), naSk(typ, L * 0.38, -0.6), naSk(typ, L * 0.76, -0.6)], i * 4 - 0.7, i * 4 + 0.7, new THREE.MeshPhysicalMaterial({ color: '#6E4900', roughness: 0.6, side: THREE.DoubleSide }), q, 0.05)
    }
    // osłona standardowa: wycięcie na wnękę
    const T = D.tyl
    const slupy: Slup[] = [
      { X: 62.9, P: [[-20, 58], [D.gorna, 58], [D.gorna, 80], [-20, 80]] },
      { X: 62.9, P: [[-20, T[0][1]], ...T.map(([a, y]): P2 => [a - 0.4, y]), [-20, T[T.length - 1][1]]] },
    ]
    this.wyciete = []
    d.g.updateMatrixWorld(true)
    const odw = d.baza.matrixWorld.clone().invert()
    d.baza.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || d.w.tlo.includes(m)) return
      for (let r: THREE.Object3D | null = m; r; r = r.parent) if (r === d.w.wal) return
      const M = odw.clone().multiply(m.matrixWorld)
      // łożyska i zaczepy przy końcach wałka zostają w całości
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      const bb = m.geometry.boundingBox!.clone().applyMatrix4(M)
      if (bb.max.x - bb.min.x < 2 && bb.max.z < Z(D.os[0] + 30)) return
      const w = wytnij(m.geometry, M, Z, slupy)
      if (w) this.wyciete!.push({ m, g: m.geometry, w })
    })
  }

  private budujPodstawe() {
    this.zbudowane.podstawa = true
    const { typ, d, gPodstawa: G } = this
    const Z = d.b.Z
    const { ciemny, czarny } = d.mat
    const P = POD[typ]
    const [z0, z1] = P.zr
    G.position.y = -P.H / 10
    const hT = tab(P.h)
    const wys = (zr: number) => { const s = zr - z0; const t = Math.max(0, Math.min(1, (zr - P.tyl.od) / (z1 - P.tyl.od))); return P.tyl.y + (hT(s) - P.tyl.y) * Math.sqrt(1 - t * t) }
    const XB = (y: number) => 86.8 - (y / 52) * 2.1
    const wc = (zr: number) => { const [a, b] = P.wciecie.zr; const u = (2 * (zr - a)) / (b - a) - 1; return Math.abs(u) >= 1 ? 0 : P.wciecie.gl * (1 - u * u) }
    const rG = (zr: number) => Math.max(1.5, 10 - ((zr - z0) / 48) * 8.5)
    /** prawa połowa przekroju od środka dołu do środka góry [x, y] */
    const pol = (zr: number, d0 = 0): P2[] => {
      const h = wys(zr) - d0
      const c = wc(zr)
      const w: P2[] = [[0, 0.9 + d0], [40, 0.9 + d0]]
      const rb = Math.max(0.3, 8 - d0)
      const xb = XB(8) - d0
      for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); w.push([xb - rb + rb * Math.sin(a), 0.9 + d0 + rb * (1 - Math.cos(a))]) }
      const X = (y: number) => XB(y) - d0
      if (d0) w.push([X(11), 11], [X(11), 11.2], [X(11), 11.5])
      else w.push([X(11), 10.95], [X(11) - 0.45, 11.2], [X(11), 11.45])
      const rg = Math.max(0.3, rG(zr) - d0)
      const m = Math.max(c, rg)
      for (let i = 1; i <= 5; i++) { const y = 11.45 + ((h - m - 11.45) * i) / 5; w.push([X(y), y]) }
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * (Math.PI / 2)
        w.push(c > rg ? [X(h) - c * Math.sin(a), h - c * Math.cos(a)] : [X(h) - rg * (1 - Math.cos(a)), h - rg * (1 - Math.sin(a))])
      }
      w.push([X(h) - m - (76 - 0) * 0.3, h], [0, h])
      return w
    }
    const pelny = (zr: number, d0 = 0): P2[] => { const p = pol(zr, d0); return [...p, ...[...p].reverse().slice(1, -1).map(([x, y]): P2 => [-x, y]), p[0]] }
    const poch = (y: number) => 0.057 * Math.min(y, 42)
    const na = (L: P2[], zr: number, waga: number): V3[] => L.map(([x, y]) => [x / 10, y / 10, Z(zr + poch(y) * waga)])
    const st: number[] = []
    for (let i = 0; i <= 14; i++) st.push(z0 + 1.2 + (47 * i) / 14)
    const [wa, wb] = P.wciecie.zr
    for (let i = 0; i <= 28; i++) st.push(wa - 0.6 + ((wb - wa + 1.2) * i) / 28)
    for (let i = 0; i <= 12; i++) st.push(P.tyl.od + (z1 - P.tyl.od) * Math.sin(((i / 12) * Math.PI) / 2))
    st.sort((a, b) => a - b)
    const Q = new Zbior().mat(0)
    const W: V3[][] = []
    const c0: P2 = [0, 22]
    const A = pelny(z0, 4.2)
    for (let i = 0; i <= 8; i++) W.push(na(A.map(([x, y]): P2 => [c0[0] + ((x - c0[0]) * i) / 8, c0[1] + ((y - c0[1]) * i) / 8]), z0, 1))
    for (const [q, g] of [[3.9, 0.45], [3.6, 0], [1.2, 0], [0.7, 0.1], [0.35, 0.35], [0.1, 0.7]] as P2[]) W.push(na(pelny(z0, q), z0 + g, 1))
    for (const s of st) W.push(na(pelny(s), s, Math.max(0, 1 - (s - z0 - 1.2) / 30)))
    Q.plat(W)
    this.siatka(Q.geometria(0.5), ciemny, G)
    // tył z otworem na akumulator
    const [ax, ay] = [AKU.x, AKU.y]
    const otw: Pkt[] = [[ax[0] - 0.6, ay[0] - 1.4, 1], [ax[1] + 0.6, ay[0] - 1.4, 1], [ax[1] + 0.6, ay[1] + 0.5, 4], [ax[0] - 0.6, ay[1] + 0.5, 9]]
    {
      const s = new THREE.Shape(pelny(z1).map(([x, y]) => new THREE.Vector2(x / 10, y / 10)))
      s.holes.push(new THREE.Path(petla(otw, 0, 3, 8).map(([x, y]) => new THREE.Vector2(x / 10, y / 10))))
      this.siatka(new THREE.ShapeGeometry(s, 8).translate(0, 0, Z(z1)), ciemny, G)
      const K = new Zbior().mat(0)
      K.plat([0, 1].map((i) => petla(otw, 0, 3, 8).map(([x, y]): V3 => [x / 10, y / 10, Z(z1 - i * 180)])))
      this.siatka(K.geometria(0.5), czarny, G)
      this.siatka(new THREE.ShapeGeometry(new THREE.Shape(petla(otw, 0, 3, 8).map(([x, y]) => new THREE.Vector2(x / 10, y / 10)))).translate(0, 0, Z(z1 - 179)), this.mrok, G, false)
      this.kolek(1.6, -20, 5.6, [z1 - 1, z1 + 0.25], czarny, G, 0.2)
    }
    // płyta, na której stoi drukarka: po bokach wcięta w miejscu uchwytów na palce
    {
      const [a, b] = P.plyta
      const X = (zr: number) => Math.min(80, XB(P.H) - wc(zr) - (wc(zr) > 0.01 ? 0.4 : 0))
      const B: P2[] = []
      for (let i = 0; i <= 90; i++) { const zr = a + ((b - a) * i) / 90; const r = 7; const e = Math.max(0, r - (zr - a)); B.push([X(zr) - (r - Math.sqrt(Math.max(0, r * r - e * e))), zr]) }
      const s = new THREE.Shape([...B, ...[...B].reverse().map(([x, z]): P2 => [-x, z])].map(([x, z]) => new THREE.Vector2(x / 10, Z(z))))
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 2 })
      g.rotateX(-Math.PI / 2)
      g.scale(1, 1, -1)
      g.translate(0, P.H / 10 - 0.69, 0)
      this.siatka(wygladz(g, 0.4), ciemny, G)
      for (const x of [-66, 66]) for (const zr of [OPIS[typ].cokol.zr[0] + 22, OPIS[typ].cokol.zr[1] - 14]) this.siatka(new THREE.CircleGeometry(0.75, 36).rotateX(-Math.PI / 2).translate(x / 10, P.H / 10 + 0.002, Z(zr)), this.wnetrze, G, false)
    }
    for (const x of [-62, 62]) for (const zr of [z0 + 22, z1 - 24]) this.kostka([x - 7, x + 7], [zr - 7, zr + 7], [0, 1.4], czarny, G, 0.4)

    // ── akumulator
    const B = this.gAkumulator
    G.add(B)
    {
      const o: Pkt[] = [[ax[0], ay[0], 1.5], [ax[1], ay[0], 1.5], [ax[1], ay[1], 4], [ax[0], ay[1], 8.6]]
      const [g] = modul(Z, { ob: o, cz: () => z1 + 0.05, tz: () => z1 - AKU.dl + 2, r: 0.8, odwr: true })
      this.siatka(g, ciemny, B)
      const [g2] = modul(Z, { ob: o, cz: () => z1 - AKU.dl, tz: () => z1 - AKU.dl + 2.2, r: 1.4 })
      this.siatka(g2, ciemny, B)
      this.kostka([25, 26], [z1 - AKU.dl + 20, z1 - 12], [ay[1] - 0.2, ay[1] + 0.06], this.mrok, B, 0.02)
      this.kostka([ax[0] - 0.05, ax[1]], [z1 - AKU.dl + 2, z1 + 0.07], [11, 11.35], this.mrok, B, 0.02)
      // gniazdo zasilania i biały przycisk kontrolny
      const [gx, gy] = AKU.gniazdo
      this.kostka([gx - 5.6, gx + 5.6], [z1 - 4, z1 + 0.35], [gy - 6.2, gy + 6.2], czarny, B, 0.2)
      this.siatka(new THREE.RingGeometry(0.17, 0.33, 40).rotateY(Math.PI).translate(gx / 10, gy / 10, Z(z1 + 0.4)), new THREE.MeshStandardMaterial({ color: '#2B2E31', roughness: 0.35 }), B, false)
      this.siatka(new THREE.CircleGeometry(0.17, 32).rotateY(Math.PI).translate(gx / 10, gy / 10, Z(z1 + 0.42)), this.mrok, B, false)
      this.kolek(0.9, gx, gy, [z1 - 1, z1 + 0.7], this.stal, B, 0.2)
      const [px, py] = AKU.przycisk
      this.kolek(5, px, py, [z1 - 1, z1 + 0.25], new THREE.MeshPhysicalMaterial({ color: '#7E8385', roughness: 0.5 }), B, 0.2)
      this.przycisk = new THREE.Group()
      B.add(this.przycisk)
      this.kolek(4.3, px, py, [z1 - 2, z1 + 1.3], new THREE.MeshPhysicalMaterial({ color: '#F4F5F4', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 }), this.przycisk, 0.7)
    }
    // wieża z wtykami zasilania i USB do gniazd drukarki
    {
      const [wx0, wx1] = AKU.wieza
      const [wz0, wz1] = P.wieza.zr
      const yg = P.wieza.y
      const ob = (d0: number, y1: number, r: number): Pkt[] => [[wx0 + d0, 0.8, 4], [wx1 - d0, 0.8, 4], [wx1 - d0, y1, r], [wx0 + d0, y1, r]]
      const [g] = modul(Z, { ob: ob(0, yg, 13), cz: (y) => wz1 - 1.6 - Math.max(0, (yg - 14 - y) / 60) * 5, tz: () => wz0, r: 2.6, odwr: true })
      this.siatka(g, ciemny, B)
      const [czapka] = modul(Z, { ob: [[wx0 + 0.02, yg - 14, 2.5], [wx1 - 0.02, yg - 14, 2.5], [wx1 - 0.02, yg, 13], [wx0 + 0.02, yg, 13]], cz: () => wz1, tz: () => wz1 - 8, r: 2.6, odwr: true })
      this.siatka(czapka, ciemny, B)
      const [prz] = modul(Z, { ob: ob(0, yg, 13), cz: () => wz0 - 0.1, tz: () => wz0 + 2, r: 1 })
      this.siatka(prz, ciemny, B)
      for (const x of [-10, 0, 10]) this.kolek(1.9, (wx0 + wx1) / 2 + x, yg - 7.6, [wz1 - 1, wz1 + 0.4], ciemny, B, 0.25)
      for (const x of [wx0 + 9.4, wx1 - 9.4]) this.kolek(1.7, x, 8.4, [wz1 - 12, wz1 - 6.15], this.mrok, B, 0.1)
      for (const zr of [wz0 + 4, wz0 + 9]) this.pr([[zr, 24, 1.4], [zr + 3.4, 24, 1.4], [zr + 3.4, 43, 1.4], [zr, 43, 1.4]], wx1 - 1, wx1 + 0.5, ciemny, B, 0.35)
      // wtyki w drukarkę
      const wt = (v0: number) => P.H + v0
      this.kostka([51.6, 57.6], [wz0 - 9, wz0], [wt(14.2) - 6, wt(14.2) + 6], this.stal, B, 0.3)
      this.kolek(2.7, 70, wt(13.6), [wz0 - 9, wz0], czarny, B, 0.4)
      this.kolek(1, 70, wt(13.6), [wz0 - 9.2, wz0 - 8.8], this.stal, B, 0.1)
    }
    this.budujDiody(z0, z1 - AKU.dl)
  }
  /** okienka na przodzie podstawy (błyskawica i bateria z trzema kreskami) oraz te same diody na czole akumulatora */
  private budujDiody(z0: number, zA: number) {
    const { d, gPodstawa: G, gAkumulator: B } = this
    const Z = d.b.Z
    const { x, blysk, bat } = DIODY
    const na = (y: number, h = 0.02) => Z(z0 + 0.057 * y) + h
    const plask = (P: P2[], m: THREE.Material, h: number, r: THREE.Object3D = G) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(([a, y]) => new THREE.Vector2(a / 10, y / 10))))
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, r === G ? na(p.getY(i) * 10, h) : Z(zA) + h)
      return this.siatka(g, m, r, false)
    }
    const swiatlo = () => new THREE.MeshBasicMaterial({ color: '#3A3E41', toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 })
    const szary = new THREE.MeshPhysicalMaterial({ color: '#A9AEB0', roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })
    const okno = new THREE.MeshPhysicalMaterial({ color: '#141618', roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 })
    const po = plotno(128, 128)
    const c = po.getContext('2d')!
    const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    gr.addColorStop(0, 'rgba(255,255,255,.55)')
    gr.addColorStop(0.45, 'rgba(255,255,255,.16)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = gr
    c.fillRect(0, 0, 128, 128)
    const pt = tekstura(po)
    const kw = (x0: number, x1: number, y0: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
    // obrys baterii: jasna ramka z biegunem u góry
    const [y0, y1] = bat
    plask(kw(x - 4.2, x + 4.2, y0, y1), szary, 0.006)
    plask(kw(x - 1.8, x + 1.8, y1, y1 + 1.5), szary, 0.006)
    plask(kw(x - 3.3, x + 3.3, y0 + 0.9, y1 - 0.9), okno, 0.01)
    const wn = y1 - y0 - 2.6
    const POLA: { P: P2[]; y: number; r: number }[] = [
      { P: ([[0.9, 3.6], [-2.3, -0.5], [-0.35, -0.5], [-0.9, -3.6], [2.3, 0.6], [0.35, 0.6]] as P2[]).map(([a, b]): P2 => [x + a * 1.1, blysk + b * 1.1]), y: blysk, r: 8 },
      ...[0, 1, 2].map((i) => { const a = y0 + 1.3 + (wn * i) / 3; return { P: kw(x - 2.9, x + 2.9, a + 0.2, a + wn / 3 - 0.2), y: a + wn / 6, r: 7 } }),
    ]
    this.lampy = POLA.map(({ P, y, r }, i) => {
      const [m, mA] = [swiatlo(), swiatlo()]
      plask(P, m, 0.014)
      const ya = [27, 11.8, 16.2, 20.6][i]
      const D = plask(kw(x - 1.5, x + 1.5, ya - 1.5, ya + 1.5), mA, 0.012, B)
      D.renderOrder = 1
      const blask = new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 })
      const b = this.siatka(new THREE.PlaneGeometry((2 * r) / 10, (2 * r) / 10), blask, G, false)
      b.position.set(x / 10, y / 10, na(y, 0.03))
      b.renderOrder = 2
      return { m: [m, mA], blask }
    })
    plask(kw(x - 3.2, x + 3.2, 8.4, 9.9), new THREE.MeshStandardMaterial({ color: '#F1F2F2', roughness: 0.5, side: THREE.DoubleSide }), 0.012, B)
  }

  private budujTancerza() {
    const { typ, d, gTancerz: T } = this
    const Z = d.b.Z
    const S = d.b.S
    const M = new THREE.MeshPhysicalMaterial({ color: '#2B2E30', roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
    if (typ === 'd') {
      // przednia ściana komory w klapie: płytka zawieszona przy suficie, dolna krawędź wygięta ku przodowi
      const [zs, yg, yd] = [58.6, 117, S(58.6) + 2.4]
      T.position.set(0, yg / 10, Z(zs))
      d.klapaW.add(T)
      const w = new THREE.Group()
      w.position.set(0, -yg / 10, -Z(zs))
      T.add(w)
      this.pr([[zs - 0.9, yg], [zs + 0.9, yg], [zs + 0.9, yd + 7, 6], [zs - 1.6, yd, 1], [zs - 3, yd + 0.6, 1], [zs - 0.9, yd + 7.6, 5]], -66.5, 66.2, M, w, 0.5)
      for (const x of [-62, 61.7]) this.kostka([x - 3.4, x + 3.4], [zs - 2, zs + 1.6], [yg - 5, yg + 2.4], M, w, 0.5)
      // szczeliny wokół płytki: ciemne tło ściany
      this.kostka([-68.6, 68.2], [53.1, 53.5], [yd - 1, yg + 4], this.mrok, d.klapaW, 0.02)
      return
    }
    // „t”: płytka w wózku taśmy, pod żółtym trzpieniem podającym (przy otwartym wózku widać jej tył przez okno klapy); profil podany
    // przy zamkniętym wózku, tuż nad etykietami schodzącymi z pełnej rolki, i przeliczony na układ otwartego wózka
    const a = WOZ.kat * RAD
    const otw = ([zr, y]: P2): P2 => { const [f, g] = [WOZ.o[0] - zr, y - WOZ.o[1]]; return [WOZ.o[0] - (f * Math.cos(a) - g * Math.sin(a)), WOZ.o[1] + f * Math.sin(a) + g * Math.cos(a)] }
    const w = new THREE.Group()
    w.position.set(0, -WOZ.o[1] / 10, -Z(WOZ.o[0]))
    d.w.wozek!.add(w)
    const os = otw([158, 144])
    T.position.set(0, os[1] / 10, Z(os[0]))
    w.add(T)
    const q = new THREE.Group()
    q.position.set(0, -os[1] / 10, -Z(os[0]))
    T.add(q)
    const pz = (P: Pkt[]) => P.map(([zr, y, r]) => [...otw([zr, y]), r ?? 0] as Pkt)
    this.pr(pz([[122.4, 108.6, 1], [118.6, 105, 2], [120.8, 102.2, 2], [134, 115.6, 20], [150, 132.8, 10], [159, 144, 1], [157.4, 145.6, 1], [148.4, 135, 10], [132.8, 118.4, 20]]), -68.4, 66, M, q, 0.4)
    // ucha zawieszenia
    for (const x of [-68.4, 62.6]) this.pr(pz([[152, 137], [159, 144.6], [156, 148.4], [149, 141]]), x, x + 3.4, M, q, 0.3)
  }
}

export type MiejscaOpcji = {
  /** obcinak: środek szczeliny na czole, linia noża na wysokości etykiety, górna krawędź modułu */
  szczelina: THREE.Vector3
  noz: THREE.Vector3
  obcinak: THREE.Vector3
  /** odklejak: krawędź odklejania, oś obrotu, środek zatrzasku i czujnika (zamknięte i otwarte), wałek dociskowy (otwarte) */
  krawedz: THREE.Vector3
  osDrzwi: THREE.Vector3
  zatrzask: THREE.Vector3
  zatrzaskOtw: THREE.Vector3
  czujnik: THREE.Vector3
  czujnikOtw: THREE.Vector3
  walekOtw: THREE.Vector3
  drzwi: THREE.Vector3
  drzwiOtw: THREE.Vector3
  wylotPodkladu: THREE.Vector3
  /** akumulator we współrzędnych drukarki (y ujemne = pod drukarką): przycisk, gniazdo, wieża z wtykami, diody */
  przycisk: THREE.Vector3
  gniazdo: THREE.Vector3
  wieza: THREE.Vector3
  dioda0: THREE.Vector3
  dioda1: THREE.Vector3
  dioda2: THREE.Vector3
  dioda3: THREE.Vector3
  bateriaIkona: THREE.Vector3
  /** płytka „media dancer”: d — środek przy zamkniętej klapie (współrzędne klapy), t — środek przy zamkniętym wózku */
  tancerz: THREE.Vector3
}
/** miejsca do kamer i podpisów, bez budowania drukarki; współrzędne d.g w cm */
export const miejscaOpcji = (wersja: Wersja): MiejscaOpcji => {
  const typ = typOf(wersja)
  const Zz = (zr: number) => (OPIS[typ].zc - zr) / 10
  const V = (x: number, y: number, zr: number) => new THREE.Vector3(x / 10, y / 10, Zz(zr))
  const O = OBC[typ]
  const D = ODK[typ]
  const P = POD[typ]
  const cz = linia(O.cz)
  const dr = (p: P2, k: number, x = 0) => { const [zr, y] = obrot(typ, p, k); return V(x, y, zr) }
  const ys = (O.wew[0][1] + O.wew[2][1]) / 2
  const [zt, wn] = [naSk(typ, 0.2, 1), naSk(typ, U_CZUJ[typ], 0.3)]
  const front = naSk(typ, 0.5, 0)
  const yb = (y: number) => y - P.H
  const wn3 = DIODY.bat[1] - DIODY.bat[0] - 2.6
  const kr = (i: number) => DIODY.bat[0] + 1.3 + (wn3 * (i + 0.5)) / 3
  const dio = (y: number) => V(DIODY.x, yb(y), P.zr[0] + 0.057 * y)
  return {
    szczelina: V(0, ys, cz(ys)), noz: V(0, O.et, O.noz), obcinak: V(0, O.gora - 6, (cz(O.ob[2][1]) + 4) / 2),
    krawedz: V(0, D.plytka[1][1], D.plytka[1][0]), osDrzwi: V(0, D.H[1], D.H[0]),
    zatrzask: dr(zt, 0), zatrzaskOtw: dr(zt, 1), czujnik: dr(wn, 0), czujnikOtw: dr(wn, 1), walekOtw: dr(D.os, 1), drzwi: dr(front, 0), drzwiOtw: dr(front, 1),
    wylotPodkladu: V(0, D.apron + 2.4, linia(D.cz)(D.apron + 2.4)),
    przycisk: V(AKU.przycisk[0], yb(AKU.przycisk[1]), P.zr[1] + 1.3), gniazdo: V(AKU.gniazdo[0], yb(AKU.gniazdo[1]), P.zr[1] + 0.4), wieza: V((AKU.wieza[0] + AKU.wieza[1]) / 2, yb(P.wieza.y - 18), P.wieza.zr[1]),
    dioda0: dio(DIODY.blysk), dioda1: dio(kr(0)), dioda2: dio(kr(1)), dioda3: dio(kr(2)), bateriaIkona: dio((DIODY.bat[0] + DIODY.bat[1]) / 2),
    tancerz: typ === 'd' ? V(0, 98, 58.6) : V(0, 120, 139),
  }
}

/**
 * Drogi etykiet i podkładu przy opcjach, [z, y] w cm, od wałka drukarki na zewnątrz (dalej można dać zwis jak w etykiety.ts):
 * obcinak = taśma przez szczelinę; etykieta = odklejona etykieta nad drzwiczkami; podklad = podkład przy zamkniętych drzwiczkach
 * (przez krawędź, między wałkami, za wałkiem dociskowym i wylotem pod drzwiczkami); podkladOtw = zakładanie przy otwartych.
 */
export const toryOpcji = (wersja: Wersja): Record<'obcinak' | 'etykieta' | 'podklad' | 'podkladOtw', P2[]> => {
  const typ = typOf(wersja)
  const T: Record<Typ, Record<'obcinak' | 'etykieta' | 'podklad' | 'podkladOtw', P2[]>> = {
    d: {
      obcinak: [[20.6, 77.4], [9, 75.4], [OBC.d.noz, 71.4], [-27, 68.6]],
      etykieta: [[20.6, 77.4], [16.9, 76.25], [8, 71], [-2, 69.4], [-12, 67.8], [-30, 65]],
      podklad: [[20.6, 77.4], [16.9, 76.25], [7.8, 70.7], [7.4, 69.6], [9.6, 67.8], [14, 65], [18.4, 64.3], [21.6, 61.6], [22, 56], [21.4, 46], [18, 33], [10, 19.5], [2, 12], [-4.6, 9.4], [-24, 4], [-44, 0.8]],
      podkladOtw: [[20.6, 77.4], [16.9, 76.25], [7.8, 70.7], [7, 68.4], [7.4, 50], [8, 32], [6.4, 18], [1.4, 10.4], [-3.4, 7.2], [-24, 3], [-44, 0.8]],
    },
    t: {
      obcinak: [[33.5, 77.3], [20, 69.6], [OBC.t.noz, 63.6], [-17.4, 60.2]],
      etykieta: [[33.5, 77.3], [28.84, 74.9], [20.2, 62.6], [12, 60], [2, 56.8], [-18, 50]],
      podklad: [[33.5, 77.3], [28.84, 74.9], [19.6, 62.2], [19.3, 60.4], [22, 59.4], [28, 60], [34, 60.2], [37.4, 56], [37.2, 44], [34, 32], [27, 19.4], [20, 12.4], [13.4, 9.6], [-6, 4], [-26, 0.8]],
      podkladOtw: [[33.5, 77.3], [28.84, 74.9], [19.6, 62.2], [19, 59.6], [20.6, 46], [22.6, 30], [21, 17], [17.4, 10.6], [13, 7.2], [-6, 3], [-26, 0.8]],
    },
  }
  const W = {} as Record<'obcinak' | 'etykieta' | 'podklad' | 'podkladOtw', P2[]>
  for (const k of Object.keys(T[typ]) as (keyof typeof W)[]) W[k] = T[typ][k].map(([zr, y]): P2 => [(OPIS[typ].zc - zr) / 10, y / 10])
  return W
}
