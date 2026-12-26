import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { clamp01, k, lerp } from '../hc100/wspolne'
import { lerp3 } from '../zt231/Film'
import { Kabel } from '../zt231/dodatki'
import type { StanPC } from '../zt231/opcje'
import type { DrukarkaFilm } from './film'
import { MON_POZ, naMonitorze, type Ekran } from '../zd220/okna'
import { odl, swiatlo, type Sprzet } from './Zestaw'

// Kable do filmów „nie widzi USB” i „brak sieci” (ZD620/ZD621): przewód z wtyczkami na obu końcach i światło sygnału biegnące po nim,
// mały komputer z gniazdami USB, rozgałęziacz. Wtyczki przy drukarce mają te same wymiary co d.usb i d.lan w film.ts.
// Kabel, komputer i sygnał są umowne; drukarka zostaje nietknięta.

export { MON_POZ, naMonitorze }

export type Imp = {
  /** czoło sygnału: cm od wtyczki przy drukarce */
  s: number
  kol: string
  moc?: number
  /** długość smugi za czołem (cm) */
  ogon?: number
  /** biegnie od komputera (albo routera) do drukarki */
  wstecz?: boolean
}

/** rurka światła na kablu: krople ze smugą, przezroczyste poza nimi */
class Swiatlo {
  g = new THREE.Group()
  private w: { m: THREE.Mesh; r: number; a: number }[] = []
  constructor(private n = 260, private sc = 12) {
    const L = (n + 1) * (sc + 1)
    const I: number[] = []
    for (let i = 0; i < n; i++) for (let j = 0; j < sc; j++) { const a = i * (sc + 1) + j; const b = a + sc + 1; I.push(a, a + 1, b, a + 1, b + 1, b) }
    for (const [r, a, ro] of [[0.3, 0.2, 5], [0.05, 1, 6]]) {
      const q = new THREE.BufferGeometry()
      q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L * 3), 3))
      q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(L * 4), 4))
      q.setIndex(I)
      const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }))
      m.frustumCulled = false
      m.renderOrder = ro
      this.g.add(m)
      this.w.push({ m, r, a })
    }
    this.g.visible = false
  }
  ustaw(kr: THREE.CatmullRomCurve3, r0: number, L: number, imp: Imp[], sk = 1) {
    this.g.visible = imp.length > 0
    if (!imp.length) return
    const K = imp.map((q) => ({ ...q, c: new THREE.Color(q.kol), o: q.ogon ?? 7, m: q.moc ?? 1 }))
    const bialy = new THREE.Color('#FFFFFF')
    const pk = kr.getSpacedPoints(this.n)
    const [t, a, b] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    const kol = new THREE.Color()
    for (let i = 0; i <= this.n; i++) {
      t.copy(pk[Math.min(this.n, i + 1)]).sub(pk[Math.max(0, i - 1)]).normalize()
      if (!i) a.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0)
      a.addScaledVector(t, -a.dot(t)).normalize()
      b.crossVectors(t, a)
      const l = (i / this.n) * L
      let [al, gr] = [0, 0]
      for (const q of K) {
        const x = q.wstecz ? l - q.s : q.s - l // ile cm za czołem
        const w = q.m * (x < 0 ? k(x, -0.9, 0) : (1 - clamp01(x / q.o)) ** 1.6)
        if (w <= 0) continue
        const kropla = q.m * Math.exp(-(((x - 0.5) / 0.95) ** 2))
        if (w > al) kol.copy(q.c).lerp(bialy, 0.5 * kropla)
        al = Math.max(al, w)
        gr = Math.max(gr, kropla)
      }
      for (const { m, r, a: moc } of this.w) {
        const P = m.geometry.attributes.position as THREE.BufferAttribute
        const C = m.geometry.attributes.color as THREE.BufferAttribute
        const R = r0 + r * (r > 0.1 ? sk : 1) + gr * (0.2 + r * 0.9) * sk
        for (let j = 0; j <= this.sc; j++) {
          const f = (j / this.sc) * Math.PI * 2
          const [c, s] = [Math.cos(f), Math.sin(f)]
          const q = i * (this.sc + 1) + j
          P.setXYZ(q, pk[i].x + (a.x * c + b.x * s) * R, pk[i].y + (a.y * c + b.y * s) * R, pk[i].z + (a.z * c + b.z * s) * R)
          C.setXYZW(q, kol.r, kol.g, kol.b, al * moc)
        }
      }
    }
    for (const { m } of this.w) m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true
  }
}

/** miejsce wtyczki na dalekim końcu: p = lico gniazda, os = kierunek na zewnątrz gniazda (tam idzie kabel), wys = ile cm wtyczka wystaje */
export type Kon = { p: V3; os: V3; wys?: number }
export type Ulozenie = {
  /** ile cm wtyczka przy drukarce wystaje z gniazda (0 = wciśnięta do końca) */
  druk: number
  /** o ile cm ta wtyczka leży niżej niż gniazdo (odłączona, na biurku) */
  spad?: number
  kon: Kon
  /** punkty, przez które kabel idzie po drodze */
  sr: V3[]
  /** kabel nie zaczyna się w drukarce, tylko w tych punktach (np. za monitorem); wtyczka drukarki jest wtedy schowana */
  start?: V3[]
  /** cały kabel przesunięty (np. uniesiony nad scenę) */
  up?: V3
}
const plast = (color: string, roughness = 0.5) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.1, clearcoatRoughness: 0.3 })
const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0], cien = true) => {
  const s = new THREE.Mesh(g, m)
  s.castShadow = cien
  s.receiveShadow = true
  s.position.set(...p)
  r.add(s)
  return s
}
const stal = () => new THREE.MeshPhysicalMaterial({ color: '#C5CACE', metalness: 0.9, roughness: 0.3 })

export class Przewod {
  /** wtyczka przy drukarce i wtyczka na drugim końcu */
  a = new THREE.Group()
  b = new THREE.Group()
  kab: Kabel
  sw = new Swiatlo()
  L = 1
  kr!: THREE.CatmullRomCurve3
  private r = 0.24
  constructor(private d: DrukarkaFilm, private typ: 'usb' | 'lan', kolor: string) {
    const mat = plast(kolor, typ === 'usb' ? 0.5 : 0.45)
    if (typ === 'usb') {
      siatka(new RoundedBoxGeometry(1.25, 1.15, 2.4, 3, 0.15), mat, this.a, [0, 0, -1.2])
      siatka(new RoundedBoxGeometry(0.8, 0.72, 0.9, 2, 0.06), stal(), this.a, [0, 0, 0.4])
      // USB-A: metalowy język w gnieździe, dalej osłonka; +z = w stronę kabla
      siatka(new RoundedBoxGeometry(1.2, 0.46, 1.5, 3, 0.05), stal(), this.b, [0, 0, -0.45])
      const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
      for (const x of [-0.28, 0.28]) siatka(new THREE.BoxGeometry(0.2, 0.48, 0.22), czern, this.b, [x, 0, -0.62], false)
      siatka(new RoundedBoxGeometry(1.65, 0.95, 2.8, 4, 0.24), mat, this.b, [0, 0, 1.5])
      siatka(new THREE.CylinderGeometry(0.28, 0.42, 1.0, 20).rotateX(Math.PI / 2), mat, this.b, [0, 0, 3.2])
    } else {
      siatka(new RoundedBoxGeometry(1.12, 0.86, 1.6, 3, 0.15), mat, this.a, [0, 0, -0.8])
      siatka(new RoundedBoxGeometry(1.0, 0.74, 1.0, 2, 0.05), plast('#CFE0F2', 0.25), this.a, [0, 0, 0.4])
      const w = d.dod.wtykRJ2.clone()
      w.visible = true
      w.traverse((x) => {
        const s = x as THREE.Mesh
        const c = (s.material as THREE.MeshStandardMaterial | undefined)?.color
        if (s.isMesh && c && !(s.material as THREE.Material).transparent && c.b > c.r + 0.15) s.material = mat
      })
      this.b.add(w)
    }
    this.kab = new Kabel(this.r, mat, 150, 14)
    d.g.add(this.a, this.b, this.kab.m, this.sw.g)
    this.schowaj()
    d.poZeruj.push(() => this.schowaj())
  }
  schowaj() {
    this.a.visible = this.b.visible = this.kab.m.visible = this.sw.g.visible = false
  }
  /** układa kabel od gniazda drukarki do kon; zwraca jego długość (cm) */
  ustaw(q: Ulozenie) {
    const { druk, spad = 0, kon, sr, start, up = [0, 0, 0] } = q
    const [px, py0, pz] = this.d.zlacza[this.typ]
    const py = py0 - spad
    const z = pz - 0.12 - druk
    const z1 = z - (this.typ === 'usb' ? 2.4 : 1.6)
    const os = new THREE.Vector3(...kon.os).normalize()
    const w = kon.wys ?? 0
    const K = (l: number): V3 => [kon.p[0] + os.x * (w + l), kon.p[1] + os.y * (w + l), kon.p[2] + os.z * (w + l)]
    const g = (v: V3): V3 => [v[0] + up[0], v[1] + up[1], v[2] + up[2]]
    const l0 = this.typ === 'usb' ? 3.5 : 3.1
    const P = ([...(start ?? [[px, py, z1 + 0.05], [px, py, z1 - 1.2]]), ...sr, K(l0 + 3), K(l0 + 1.2), K(l0)] as V3[]).map(g)
    this.a.visible = !start
    this.b.visible = true
    this.a.position.set(...g([px, py, z]))
    this.b.position.set(...g(K(0)))
    // +z wtyczki idzie w stronę kabla, jej szersza strona leży poziomo
    this.b.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), os.clone().negate(), new THREE.Vector3(0, 1, 0)))
    this.kab.ustaw(P, 0.5)
    this.kr = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5)
    this.L = this.kr.getLength()
    return this.L
  }
  /** światło sygnału na ułożonym kablu; sk = grubość poświaty (większa w szerokich planach) */
  sygnal(imp: Imp[], sk = 1) {
    this.sw.ustaw(this.kr, this.r, this.L, imp.filter((q) => (q.moc ?? 1) > 0.01), sk)
  }
  /** punkt na kablu: s = cm od wtyczki przy drukarce */
  naKablu(s: number): V3 {
    const p = this.kr.getPointAt(clamp01(s / this.L))
    return [p.x, p.y, p.z]
  }
}

/**
 * Krople sygnału jadące jedna za drugą: pierwsza rusza w chwili od, kolejne co dt (ostatnia przed doo), v = cm/s.
 * zKomp = od komputera do drukarki (inaczej od drukarki). umiera = ile cm przed celem gasną.
 */
export type Strumien = { od: number; doo?: number; dt: number; v: number; kol: string; zKomp?: boolean; ogon?: number; moc?: number; ile?: number }
export const strumien = (t: number, L: number, q: Strumien): Imp[] => {
  const { od, doo = 1e9, dt, v, kol, zKomp = true, ogon = 7, moc = 1, ile = 1e9 } = q
  const W: Imp[] = []
  const i0 = Math.max(0, Math.ceil((t - od - (L + ogon) / v) / dt))
  for (let i = i0; i < ile && od + i * dt <= Math.min(t, doo - 0.001); i++) {
    const x = v * (t - od - i * dt)
    W.push({ s: zKomp ? L - x : x, kol, wstecz: zKomp, ogon, moc })
  }
  return W
}

// ───────────────────────── komputer i rozgałęziacz ─────────────────────────

/** mały komputer z dwoma gniazdami USB-A na lewym boku; początek układu: środek podstawy */
const PC_W = 16
const PC_H = 4.4
const PC_D = 17
/** środek gniazda USB w układzie komputera: 0 = z kablem, 1 = puste */
const PC_GN: V3[] = [[-PC_W / 2, 2.5, -2.4], [-PC_W / 2, 2.5, 1.4]]
type Osprzet = { pc: THREE.Group; hub: THREE.Group; ogonek: Kabel; wtykHuba: THREE.Group }
const OSPRZET = new WeakMap<DrukarkaFilm, Osprzet>()
const osprzet = (d: DrukarkaFilm): Osprzet => {
  const jest = OSPRZET.get(d)
  if (jest) return jest
  const st = stal()
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const bialy = new THREE.MeshPhysicalMaterial({ color: '#EEF1F3', roughness: 0.4, clearcoat: 0.2 })
  const pc = new THREE.Group()
  siatka(new RoundedBoxGeometry(PC_W, PC_H, PC_D, 5, 0.7), new THREE.MeshPhysicalMaterial({ color: '#7F8A93', roughness: 0.42, metalness: 0.15, clearcoat: 0.25 }), pc, [0, 0.25 + PC_H / 2, 0])
  siatka(new RoundedBoxGeometry(PC_W - 2.2, 0.5, PC_D - 2.2, 2, 0.1), czern, pc, [0, 0.25, 0])
  for (const [x, y, z] of PC_GN) {
    siatka(new RoundedBoxGeometry(0.14, 0.76, 1.54, 2, 0.05), st, pc, [x, y, z], false)
    siatka(new THREE.BoxGeometry(0.04, 0.54, 1.3), czern, pc, [x - 0.06, y, z], false)
    siatka(new THREE.BoxGeometry(0.04, 0.17, 1.04), bialy, pc, [x - 0.075, y + 0.1, z], false)
  }
  // włącznik i lampka z przodu
  siatka(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 32).rotateX(Math.PI / 2), st, pc, [6.2, 2.5, PC_D / 2], false)
  siatka(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), pc, [4.9, 2.5, PC_D / 2 + 0.03], false)
  const hub = new THREE.Group() // początek układu: środek; kabel główny wchodzi od −z
  siatka(new RoundedBoxGeometry(3.8, 1.7, 8.6, 4, 0.35), bialy, hub)
  for (let i = 0; i < 3; i++) {
    siatka(new RoundedBoxGeometry(1.5, 0.1, 0.76, 2, 0.04), st, hub, [0, 0.83, -2.5 + i * 2.5], false)
    siatka(new THREE.BoxGeometry(1.24, 0.02, 0.5), czern, hub, [0, 0.89, -2.5 + i * 2.5], false)
  }
  siatka(new RoundedBoxGeometry(1.54, 0.76, 0.14, 2, 0.05), st, hub, [0, 0, -4.3], false)
  siatka(new THREE.BoxGeometry(1.3, 0.54, 0.04), czern, hub, [0, 0, -4.37], false)
  const mb = plast('#E4E8EB', 0.45)
  const ogonek = new Kabel(0.24, mb, 60, 12)
  const wtykHuba = new THREE.Group()
  siatka(new RoundedBoxGeometry(1.2, 0.46, 1.5, 3, 0.05), st, wtykHuba, [0, 0, -0.45])
  siatka(new RoundedBoxGeometry(1.65, 0.95, 2.8, 4, 0.24), mb, wtykHuba, [0, 0, 1.5])
  d.g.add(pc, hub, ogonek.m, wtykHuba)
  const o = { pc, hub, ogonek, wtykHuba }
  const schowaj = () => { for (const x of [pc, hub, ogonek.m, wtykHuba]) x.visible = false }
  schowaj()
  d.poZeruj.push(schowaj)
  OSPRZET.set(d, o)
  return o
}
/** stanowisko z komputerem po prawej stronie drukarki (kabel USB idzie do niego nad kablem zasilania: srUSB) */
export const PC_POZ: V3 = [33, 0, 3]
/** gniazdo USB komputera nr i: lico i kierunek na zewnątrz */
export const gniazdoPC = (i = 0, wys = 0): Kon => ({ p: [PC_POZ[0] + PC_GN[i][0] - 0.07, PC_POZ[1] + PC_GN[i][1], PC_POZ[2] + PC_GN[i][2]], os: [-1, 0, 0], wys })
/** monitor i mały komputer na biurku */
export const stanowisko = (d: DrukarkaFilm, s: StanPC | Ekran, monitor = true) => {
  const { pc } = osprzet(d)
  pc.visible = true
  pc.position.set(...PC_POZ)
  if (monitor) d.dod.pokazMonitor(MON_POZ, 0, s)
}
/** rozgałęziacz: p = środek; ogonek idzie do gniazda komputera kon; up = uniesienie całości */
export const HUB: V3 = [17.4, 0.9, -10]
export const rozgaleziacz = (d: DrukarkaFilm, kon: Kon, up: V3 = [0, 0, 0]) => {
  const { hub, ogonek, wtykHuba } = osprzet(d)
  const g = (v: V3): V3 => [v[0] + up[0], v[1] + up[1], v[2] + up[2]]
  hub.visible = wtykHuba.visible = true
  hub.position.set(...g(HUB))
  const os = new THREE.Vector3(...kon.os)
  const w = kon.wys ?? 0
  const K = (l: number): V3 => [kon.p[0] + os.x * (w + l), kon.p[1] + os.y * (w + l), kon.p[2] + os.z * (w + l)]
  wtykHuba.position.set(...g(K(0)))
  wtykHuba.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), os.clone().negate(), new THREE.Vector3(0, 1, 0)))
  ogonek.ustaw([[HUB[0], HUB[1], HUB[2] + 4.2], [HUB[0], HUB[1] + 0.1, HUB[2] + 6], K(4.6), K(3.4), K(2.7)].map((v) => g(v as V3)))
}
/** gniazdo rozgałęziacza, w którym siedzi główny kabel */
export const gniazdoHuba = (wys = 0): Kon => ({ p: [HUB[0], HUB[1], HUB[2] - 4.4], os: [0, 0, -1], wys })
/** wtyczka wędruje między dwoma miejscami łukiem o wysokości luk */
export const miedzy = (a: Kon, b: Kon, x: number, luk = 0): Kon => {
  const [oa, ob] = [new THREE.Vector3(...a.os), new THREE.Vector3(...b.os)]
  const os = oa.lerp(ob, x).normalize()
  const p = lerp3(a.p, b.p, x)
  return { p: [p[0], p[1] + luk * Math.sin(Math.PI * x), p[2]], os: [os.x, os.y, os.z], wys: lerp(a.wys ?? 0, b.wys ?? 0, x) }
}

// ───────────────────────── światło i rzuty ─────────────────────────

/** to samo światło co swiatlo(), tylko obszar cieni sięga też komputera obok drukarki (sr = środek szerokiego planu) */
export const cienSzer = (c: Kadr, sr: V3 = [28, 8, -4], R = 60): Partial<Ustawienia> => {
  const x = k(odl(c), 18, 70, (v) => v)
  return { cienR: lerp(10, R, x), cienCel: lerp3(c.cel, sr, x) }
}
export const swiatloSz = (c: Kadr, p: Partial<Ustawienia> = {}, sr?: V3, R?: number) => swiatlo(c, { ...cienSzer(c, sr, R), ...p })
/**
 * Kabel zasilania wpięty na stałe. W ZD62x gniazdo zasilania jest skrajne od strony komputera (x = 7), a kable USB i sieciowy odchodzą
 * w prawo, więc zasilanie schodzi na blat, przechodzi pod kablem sygnałowym (nadZas) i odchodzi w lewo, za kadr.
 */
export const zasWLewo = (H: Sprzet): V3[] => {
  const z = H.ZL.zas[2]
  return [[6.8, 0.3, z - 9], [5.2, 0.24, z - 12.8], [-1, 0.24, z - 15.6], [-14, 0.24, z - 17.4], [-36, 0.24, z - 20], [-90, 0.24, z - 30]]
}
/** początek drogi kabla USB („usb”) albo sieciowego („lan”): z gniazda do tyłu i łukiem w prawo nad kablem zasilania; w = o ile cm wtyczka jest odsunięta */
export const nadZas = (H: Sprzet, typ: 'usb' | 'lan', w = 0): V3[] => {
  const [x, , z] = H.ZL[typ]
  // im dalej odsunięta wtyczka, tym dalej za nią łuk; nad zasilaniem (y 0,24–0,3, grubość 0,48) zostaje luz
  return typ === 'usb'
    ? [[x + 0.55, 1.2, z - 7.2 - w], [x + 3.2, 1.02, z - 10.6 - w * 0.9], [x + 6.6, 0.6, z - 10.8 - w * 0.8]]
    : [[x + 0.6, 1.2, z - 6.4 - w], [x + 4.4, 1.02, z - 10.4 - w * 0.85], [x + 8.2, 0.6, z - 11 - w * 0.75]]
}
/** cała droga kabla USB od drukarki do gniazda komputera (PC_POZ) */
export const srUSB = (H: Sprzet, w = 0): V3[] => [...nadZas(H, 'usb', w), [13.8, 0.32, H.ZL.usb[2] - 8 - w * 0.5], [15, 0.3, -11.5], [14.2, 0.42, PC_POZ[2] + PC_GN[0][2] - 5.4], [15.4, 0.8, PC_POZ[2] + PC_GN[0][2] - 1.6]]
/** droga kabla USB od drukarki do rozgałęziacza (HUB): dochodzi do niego od tyłu */
export const srHUB = (H: Sprzet, w = 0): V3[] => [...nadZas(H, 'usb', w), [14.2, 0.4, Math.min(H.ZL.usb[2] - 11.4 - w * 0.6, -23)]]
/** gładka linia przez punkty (n odcinków) */
export const gladko = (P: V3[], n = 40): V3[] => new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5).getSpacedPoints(n).map((p) => [p.x, p.y, p.z])
/** punkt 3D w pikselach kadru */
export const px = (c: Kadr, p: V3) => naEkran(c, p)
