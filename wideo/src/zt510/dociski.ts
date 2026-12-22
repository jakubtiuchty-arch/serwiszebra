import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { lerp } from '../hc100/wspolne'
import { boczna, plotno, prostokat, tekstura, walec, wygladz, zaokr } from '../zt231/model'
import { GL_OS, PRET, SCIANA, type Drukarka } from './model'

// ───────────── przełączniki docisku według rysunków z instrukcji (s. 143–145) i zdjęcia mechanizmu ─────────────
// Uproszczone przełączniki z model.ts są schowane, w ich miejscu stoją te (cała seria: Zasoby.tsx woła dociski(d) po każdym zeruj):
// kwadratowy pręt, na nim strzemię w kształcie U, w strzemieniu pod prętem nakrętka blokująca przesuw, niżej gwintowany trzpień
// z dwiema radełkowanymi nakrętkami (dolna = regulacja, górna = kontra), sprężyna i stopka na głowicy.
// Wszystko siedzi w grupie dźwigni, więc obraca się z nią tak jak pręt modelu.

/** środek przełącznika w poprzek toru (cm): wewnętrzny przy ściance, zewnętrzny */
export const KX: [number, number] = [1.4, 6.5]
const XM = 10.3 // prawy koniec mechanizmu (jak w model.ts)
/** wysokości względem osi pręta (cm) */
const STOPA = -5.25 // wierzch stopki
export const DN0 = -2.6 // spód dolnej nakrętki przy zwykłym docisku
export const GR = 0.28 // grubość nakrętki
export const SK_V = 0.55 // o ile cm schodzi dolna nakrętka na 1 jednostkę docisku
const RN = 0.86
/** obrót nakrętki na 1 cm drogi: gwint prawy, w dół = zgodnie z ruchem wskazówek zegara patrząc z góry */
const OBR = (2 * Math.PI) / 0.4

type Prze = { g: THREE.Group; dolna: THREE.Group; gorna: THREE.Group; blok: THREE.Group; spr: THREE.BufferAttribute; cy: Float32Array; oy: Float32Array }
type Wlasne = { pretT: THREE.Object3D[]; zesp: THREE.Group; p: Prze[]; stare: THREE.Object3D[]; rysy: THREE.MeshStandardMaterial; rysyG: THREE.Group }
/** ustawienie jednego przełącznika: x (cm), v = docisk (0 zwykły, 1 mocniejszy), kon = o ile cm górna nakrętka stoi nad dolną, luz 0..1 nakrętki w strzemieniu */
export type UstP = { x?: number; v?: number; kon?: number; luz?: number }

const WLASNE = new WeakMap<Drukarka, Wlasne>()
const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D) => {
  const s = new THREE.Mesh(g, m)
  s.castShadow = s.receiveShadow = true
  r.add(s)
  return s
}
const toczone = (p: [number, number][], seg = 64, kat = 0.5) => wygladz(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), kat)

const wlasne = (d: Drukarka): Wlasne => {
  const jest = WLASNE.get(d)
  if (jest) return jest
  const chrom = new THREE.MeshStandardMaterial({ color: '#E9EDEF', metalness: 0.92, roughness: 0.2, envMapIntensity: 2.0 })
  const stal = new THREE.MeshStandardMaterial({ color: '#B4BABF', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5 })
  const nierdz = new THREE.MeshStandardMaterial({ color: '#CDD2D5', metalness: 0.86, roughness: 0.26, envMapIntensity: 1.6 })
  const ciemna = new THREE.MeshStandardMaterial({ color: '#3A3E42', roughness: 0.5, metalness: 0.3 })
  const DW = d.dzwignia.children[0]
  const stare = DW.children.filter((c) => c instanceof THREE.Mesh || d.pokretla.includes(c as THREE.Group))
  const zesp = new THREE.Group()
  zesp.position.set(0, PRET[1], PRET[0])
  DW.add(zesp)
  // kwadratowy pręt z okrągłą końcówką w ściance
  const KP = 0.42
  siatka(boczna(prostokat(-KP, -KP, KP, KP, 0.07, 4), SCIANA + 0.55, XM + 0.45, 0.03), nierdz, zesp)
  siatka(walec(0.34, SCIANA, SCIANA + 0.62, 0, 0, 32, 0.04), stal, zesp)
  siatka(walec(0.62, SCIANA + 0.02, SCIANA + 0.12, 0, 0, 40, 0.03), stal, zesp)

  /** radełkowana nakrętka: spód w y = 0, oś pionowa */
  const nakretka = (r: number, h: number) => {
    const g = new THREE.Group()
    const sh = new THREE.Shape()
    const n = 64
    for (let i = 0; i < 2 * n; i++) {
      const a = (i / (2 * n)) * Math.PI * 2
      const q = i % 2 ? r - 0.045 : r
      if (i) sh.lineTo(q * Math.cos(a), q * Math.sin(a))
      else sh.moveTo(q * Math.cos(a), q * Math.sin(a))
    }
    const ge = new THREE.ExtrudeGeometry(sh, { depth: h - 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelOffset: -0.035, bevelSegments: 2 })
    ge.rotateX(-Math.PI / 2)
    ge.translate(0, 0.035, 0)
    siatka(wygladz(ge, 0.35), chrom, g)
    // rowek na wierzchu i na boku (linia na rysunku s. 144): po nim widać obrót
    siatka(new THREE.BoxGeometry(0.07, 0.012, r - 0.4), ciemna, g).position.set(0, h + 0.001, 0.4 + (r - 0.4) / 2 - 0.02)
    siatka(new THREE.BoxGeometry(0.07, h - 0.05, 0.03), ciemna, g).position.set(0, h / 2, r - 0.008)
    return g
  }
  const p = KX.map((x): Prze => {
    const g = new THREE.Group()
    g.position.x = x
    zesp.add(g)
    // strzemię U: dwa policzki z kwadratowym oknem na pręt, połączone dołem
    const pol = 1.08
    const gb = 0.15
    const ob = zaokr([[-0.92, -1.42, 0.12], [0.92, -1.42, 0.12], [0.92, 0.86, 0.42], [-0.92, 0.86, 0.42]], 8)
    const okno = prostokat(-0.47, -0.47, 0.47, 0.47, 0.08, 4).reverse()
    for (const a of [-pol, pol - gb]) siatka(boczna(ob, a, a + gb, 0.035, [okno]), chrom, g)
    siatka(new RoundedBoxGeometry(2 * pol, 0.15, 1.84, 3, 0.06), chrom, g).position.y = -1.345
    // nakrętka blokująca przesuw: pod prętem, wewnątrz strzemienia
    const blok = nakretka(0.7, 0.34)
    g.add(blok)
    // gwintowany trzpień, niżej gładki, stopka na głowicy
    const zyg: [number, number][] = [[0, -3.95]]
    for (let y = -3.95; y < -0.75; y += 0.055) zyg.push([Math.round((y + 3.95) / 0.055) % 2 ? 0.36 : 0.31, y])
    zyg.push([0.3, -0.72], [0, -0.72])
    siatka(toczone(zyg, 40, 0.2), stal, g)
    siatka(toczone([[0, STOPA - 0.4], [0.2, STOPA - 0.4], [0.2, -3.9], [0, -3.9]], 32), stal, g)
    siatka(toczone([[0, STOPA - 0.75], [0.66, STOPA - 0.75], [0.66, STOPA - 0.05], [0.61, STOPA], [0.24, STOPA], [0.2, STOPA - 0.05]], 48), ciemna, g)
    const dolna = nakretka(RN, GR)
    const gorna = nakretka(RN, GR)
    g.add(dolna, gorna)
    // sprężyna: pierwszy i ostatni zwój leżą płasko; wysokość środka drutu liczona osobno, żeby ściśnięcie nie spłaszczało drutu
    const N = 420
    const ZW = 7
    const f = (u: number) => {
      const z = u * ZW
      return z < 0.8 ? 0.02 * z : z > ZW - 0.8 ? 1 - 0.02 * (ZW - z) : lerp(0.016, 0.984, (z - 0.8) / (ZW - 1.6))
    }
    const kr = new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3())
    kr.getPoint = (u, o = new THREE.Vector3()) => {
      const a = u * ZW * Math.PI * 2
      return o.set(0.52 * Math.cos(a), STOPA + 0.07 + f(u) * (DN0 - STOPA - 0.14), 0.52 * Math.sin(a))
    }
    kr.getPointAt = kr.getPoint
    kr.getTangentAt = kr.getTangent = (u, o = new THREE.Vector3()) => {
      const e = 1e-4
      return o.copy(kr.getPoint(Math.min(1, u + e))).sub(kr.getPoint(Math.max(0, u - e))).normalize()
    }
    const geo = new THREE.TubeGeometry(kr, N, 0.065, 10)
    const spr = geo.getAttribute('position') as THREE.BufferAttribute
    const cy = new Float32Array(spr.count)
    const oy = new Float32Array(spr.count)
    for (let i = 0; i < spr.count; i++) {
      const u = Math.floor(i / 11) / N
      cy[i] = f(u)
      oy[i] = spr.getY(i) - (STOPA + 0.07 + f(u) * (DN0 - STOPA - 0.14))
    }
    const m = siatka(geo, chrom, g)
    m.frustumCulled = false
    return { g, dolna, gorna, blok, spr, cy, oy }
  })

  // przetarcia na brązowym pasku grzejnym głowicy: jasne rysy w kierunku przesuwu etykiet
  const kk = plotno(2480, 220)
  const c = kk.getContext('2d')!
  let z = 11
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 420; i++) {
    const x = los() * 2480
    const sr = 110 + (los() - 0.5) * 70
    const L = 20 + 120 * los() ** 2
    c.strokeStyle = `rgba(${228 + 20 * los()},${214 + 20 * los()},${190 + 30 * los()},${0.25 + 0.7 * los()})`
    c.lineWidth = 1 + 5 * los() ** 3
    c.beginPath()
    c.moveTo(x, sr - L / 2)
    c.lineTo(x + (los() - 0.5) * 8, sr + L / 2)
    c.stroke()
  }
  const rysy = new THREE.MeshStandardMaterial({ map: tekstura(kk), transparent: true, opacity: 0, roughness: 0.7, side: THREE.DoubleSide, depthWrite: false })
  const rysyG = new THREE.Group()
  rysyG.position.set(0, -GL_OS[1], -GL_OS[0])
  d.glowica.add(rysyG)
  for (const [z0, y0, z1, y1, v0, v1] of [
    [19.8, 28.74, 19.0, 28.65, 0, 0.5],
    [19.0, 28.65, 18.1, 28.7, 0.5, 1],
  ]) {
    const geo = new THREE.BufferGeometry()
    const e = 0.02
    const [xa, xb] = [SCIANA + 0.7, XM - 0.5]
    geo.setAttribute('position', new THREE.Float32BufferAttribute([xa, y0 - e, z0, xb, y0 - e, z0, xa, y1 - e, z1, xb, y1 - e, z1], 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
    geo.setIndex([0, 2, 1, 1, 2, 3])
    geo.computeVertexNormals()
    const m = new THREE.Mesh(geo, rysy)
    m.renderOrder = 1
    rysyG.add(m)
  }
  // chromowany prowadnik taśmy pod tylną krawędzią głowicy (z ok. 8,6)
  const pretT = d.glowica.children[0].children.filter((o) => {
    const g = (o as THREE.Mesh).geometry
    if (!g) return false
    g.computeBoundingBox()
    const c = g.boundingBox!.getCenter(new THREE.Vector3())
    return Math.abs(c.z - 8.6) < 0.1 && Math.abs(c.y - 28.35) < 0.15
  })
  const w: Wlasne = { pretT, zesp, p, stare, rysy, rysyG }
  zesp.visible = rysyG.visible = false
  WLASNE.set(d, w)
  d.poZeruj.push(() => {
    zesp.visible = rysyG.visible = false
    for (const o of [...stare, ...pretT]) o.visible = true
    d.glowica.rotation.y = d.glowica.rotation.z = 0
    d.glowica.position.x = 0
    d.prowadnica.children[2].rotation.z = 0
  })
  return w
}

/** wysokość spodu dolnej nakrętki (świat, cm) przy docisku v i opuszczonej dźwigni */
export const yNakr = (v = 0) => PRET[1] + DN0 - SK_V * v
/** własne przełączniki docisku w miejscu tych z modelu: [wewnętrzny, zewnętrzny] */
export const dociski = (d: Drukarka, a: UstP = {}, b: UstP = {}) => {
  const w = wlasne(d)
  w.zesp.visible = true
  for (const o of w.stare) o.visible = false
  ;[a, b].forEach(({ x, v = 0, kon = 0, luz = 0 }, i) => {
    const q = w.p[i]
    q.g.position.x = x ?? KX[i]
    const yd = DN0 - SK_V * v
    q.dolna.position.y = yd
    q.dolna.rotation.y = 0.5 + SK_V * v * -OBR
    const yg = yd + GR + 0.015 + kon
    q.gorna.position.y = yg
    q.gorna.rotation.y = 0.5 + (SK_V * v - kon) * -OBR
    q.blok.position.y = -0.77 - 0.22 * luz
    q.blok.rotation.y = 0.9 - 2.4 * luz
    for (let j = 0; j < q.cy.length; j++) q.spr.setY(j, STOPA + 0.07 + q.cy[j] * (yd - STOPA - 0.14) + q.oy[j])
    q.spr.needsUpdate = true
  })
}
/** przetarcia paska grzejnego 0..1 (sama głowica od spodu, bez prowadnika taśmy, który wisiałby osobno) */
export const zuzycie = (d: Drukarka, x: number) => {
  const w = wlasne(d)
  for (const o of w.pretT) o.visible = false
  w.rysyG.visible = x > 0.003
  w.rysy.opacity = x
}
