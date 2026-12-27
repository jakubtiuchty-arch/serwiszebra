import * as THREE from 'three'
import type { V3 } from '../hc100/silnik'
import { clamp01, k } from '../hc100/wspolne'
import { Blona, zaokr, zmarszczka } from '../zt231/model'
import { GILZA_T, LIN_T, torTasmy, trzpien, type Tor } from './etykiety'
import { SZER_T, type DrukarkaFilm, type OpcjeTasmy } from './film'

// Taśma barwiąca z bliska, do filmów „brak taśmy” i „taśma się marszczy” (tylko „t”): gilzy z dwoma wycięciami na każdym końcu
// (instrukcja Zebry, „Loading Zebra Transfer Roll Ribbon”, szczegóły a i c), żeberka lewych trzpieni, które w nie wchodzą,
// prawy trzpień na sprężynie, srebrny koniec taśmy nawinięty na rolkę, pasek kleju na początku nowej taśmy i rolki pochylone przy zakładaniu.
// Wszystko siedzi na wózku razem z taśmą; zeruj() chowa dodatki i przywraca zwykłą taśmę z modelu.

export type Szpula = 'gora' | 'dol'
/** promień otworu gilzy, koniec gilzy (cm od osi drukarki), głębokość i szerokość wycięcia */
export const OTW = 0.72
export const KON_G = SZER_T / 2 + 0.35
export const WYC = { gl: 0.52, sz: 0.27 }

/** gładki odcinek taśmy barwiącej (bez fałd): drobny krok wzdłuż toru, więc na gilzie i na krawędzi głowicy nie widać załamań */
const KROK = 0.07
class Pas {
  g: THREE.Mesh<THREE.BufferGeometry, THREE.Material>
  constructor(mat: THREE.Material, private n = 640) {
    const geo = new THREE.BufferGeometry()
    for (const a of ['position', 'normal']) geo.setAttribute(a, new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage))
    geo.setIndex(Array.from({ length: n }, (_, i) => [i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3]).flat())
    this.g = new THREE.Mesh(geo, mat)
    this.g.castShadow = true
    this.g.frustumCulled = false
    this.g.visible = false
  }
  ustaw(s0: number, s1: number, pkt: (s: number) => [number, number], h?: (s: number) => number) {
    this.g.visible = s1 - s0 > 0.02
    if (!this.g.visible) return
    const { position: P, normal: N } = this.g.geometry.attributes as Record<string, THREE.BufferAttribute>
    const W = Math.min(this.n, Math.max(1, Math.ceil((s1 - s0) / KROK)))
    this.g.geometry.setDrawRange(0, W * 6)
    for (let i = 0; i <= W; i++) {
      const s = s0 + ((s1 - s0) * i) / W
      const [z, y] = pkt(s)
      const [za, ya] = pkt(s - 0.03)
      const [zb, yb] = pkt(s + 0.03)
      const d = Math.hypot(zb - za, yb - ya) || 1
      const [ny, nz] = [(zb - za) / d, -(yb - ya) / d]
      const u = h ? h(s) : 0
      for (const j of [0, 1]) {
        P.setXYZ(i * 2 + j, (j - 0.5) * SZER_T, y + ny * u, z + nz * u)
        N.setXYZ(i * 2 + j, 0, ny, nz)
      }
    }
    P.needsUpdate = N.needsUpdate = true
  }
}

type Czesci = {
  /** gilzy z wycięciami na rolkach: dobre i wytarte */
  dobra: Record<Szpula, THREE.Group>
  wytarta: Record<Szpula, THREE.Group>
  zebra: THREE.Mesh[]
  /** taśma na torze: czarna i srebrna; odcinek nawinięty na górną rolkę; pasek kleju */
  czarna: Pas
  srebrna: Pas
  /** pomarszczona: gęstsza siatka niż w modelu, żeby brzeg wstęgi był gładki także z bliska */
  fale: Blona
  ogon: Pas
  klej: Pas
}
const PAM = new WeakMap<DrukarkaFilm, Czesci>()

/** tor taśmy z modelu, ale po wierzchu wałka prowadzącego nad głowicą (r 3,4 mm; w modelu zaokrąglenie toru ścina wałek i widać go przez taśmę) */
const torWalka = (d: DrukarkaFilm, rz: number, rn: number): Tor => {
  const T = torTasmy(d.b, rz, rn)
  const [cz, cy] = [d.b.Z(LIN_T[d.odm][0] + 1.4), (LIN_T[d.odm][1] + 5.4) / 10]
  // na rolkach taśma leży odrobinę nad ich powierzchnią (0,15 mm), inaczej obie powierzchnie przenikają się i na styku widać postrzępione kreski
  const okr: [number, number, number][] = [[cz, cy, 0.358], [...trzpien(d.b, 'dol'), rz + 0.015], [...trzpien(d.b, 'gora'), rn + 0.015]]
  return {
    ...T,
    p: (s) => {
      let [z, y] = T.p(s)
      for (const [a, b, R] of okr) {
        const r = Math.hypot(z - a, y - b)
        if (r < R && r > 0.01) [z, y] = [a + ((z - a) * R) / r, b + ((y - b) * R) / r]
      }
      return [z, y]
    },
  }
}

/** połowa zakończenia gilzy (między wycięciami) w płaszczyźnie [z, y]; zn = 1 górna, −1 dolna */
const polowa = (zn: 1 | -1, zuz: boolean) => {
  const R = GILZA_T
  const r = OTW
  const w = WYC.sz / 2 + (zuz ? 0.12 : 0)
  const [a1, a0] = [Math.asin(w / R), Math.asin(w / r)]
  const P: [number, number, number?][] = []
  const n = 40
  const rog = zuz ? 0.3 : 0.015
  for (let i = 0; i <= n; i++) {
    const a = a1 + ((Math.PI - 2 * a1) * i) / n
    // wytarte krawędzie są poszarpane, więc obrys lekko faluje przy wycięciu
    const q = R - (zuz ? 0.07 * Math.exp(-((Math.min(i, n - i) / 4) ** 2)) : 0)
    P.push([q * Math.cos(a), zn * q * Math.sin(a), i === 0 || i === n ? rog : 0])
  }
  for (let i = n; i >= 0; i--) {
    const a = a0 + ((Math.PI - 2 * a0) * i) / n
    P.push([r * Math.cos(a), zn * r * Math.sin(a), i === 0 || i === n ? rog * 0.6 : 0])
  }
  return zaokr(P, 8)
}
const gilza = (mat: THREE.Material, zuz: boolean) => {
  const G = new THREE.Group()
  const siatka = (g: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(g, mat)
    m.castShadow = m.receiveShadow = true
    G.add(m)
    return m
  }
  const x0 = KON_G - WYC.gl
  for (const r of [GILZA_T, OTW]) siatka(new THREE.CylinderGeometry(r, r, 2 * x0, 96, 1, true).rotateZ(-Math.PI / 2))
  for (const s of [-1, 1]) {
    const q = siatka(new THREE.RingGeometry(OTW, GILZA_T, 96, 1))
    q.rotation.y = Math.PI / 2
    q.position.x = s * x0
    for (const zn of [1, -1] as const) {
      const S = new THREE.Shape(polowa(zn, zuz && s < 0).map(([z, y]) => new THREE.Vector2(z, y)))
      const f = zuz && s < 0 ? 0.07 : 0.012
      const g = new THREE.ExtrudeGeometry(S, { depth: WYC.gl - f, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: 3, curveSegments: 8 })
      // wyciąganie w +z, potem obrót: czoło patrzy na zewnątrz, a kształt [z, y] zostaje
      g.rotateY(Math.PI / 2)
      const m = siatka(g)
      if (s > 0) {
        m.position.x = x0
        m.scale.z = -1
      } else {
        m.position.x = -x0
        m.scale.set(-1, 1, -1)
      }
    }
  }
  return G
}

const czesci = (d: DrukarkaFilm): Czesci => {
  const w = PAM.get(d)
  if (w) return w
  const rol: Record<Szpula, THREE.Group> = { gora: d.gilzaT, dol: d.rolkaT }
  const mat = new THREE.MeshStandardMaterial({ color: '#B8895A', roughness: 0.86, side: THREE.DoubleSide })
  const zrob = (zuz: boolean) => {
    const q = { gora: gilza(mat, zuz), dol: gilza(mat, zuz) }
    rol.gora.add(q.gora)
    rol.dol.add(q.dol)
    return q
  }
  const [dobra, wytarta] = [zrob(false), zrob(true)]
  // żeberka lewych trzpieni: wchodzą w wycięcia, dlatego koło napędza rolkę bez poślizgu
  const zebra = d.w.trzpienie.flatMap((t) =>
    [-1, 1].map((s) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.17, 0.4), (t.children[6] as THREE.Mesh).material as THREE.Material)
      m.position.set(-5.56, 0, s * 0.72)
      m.castShadow = m.receiveShadow = true
      t.add(m)
      return m
    })
  )
  const [czarna, srebrna] = [new Pas(d.blona.mat), new Pas(d.srebrna.mat)]
  const ogon = new Pas(d.srebrna.mat)
  const klej = new Pas(new THREE.MeshStandardMaterial({ color: '#F2E3B3', roughness: 0.6, side: THREE.DoubleSide }))
  const fale = new Blona(220, 120)
  fale.g.material = d.blona.mat
  d.kalka.add(czarna.g, srebrna.g, fale.g, ogon.g, klej.g)
  // boki nawiniętej taśmy zaczynają się na gilzie, nie w jej otworze (każda rolka ma własną siatkę, bo promień zmienia się w trakcie)
  for (const g of Object.values(rol)) for (const m of g.children[4].children.slice(1) as THREE.Mesh[]) m.geometry = m.geometry.clone()
  const c: Czesci = { dobra, wytarta, zebra, czarna, srebrna, fale, ogon, klej }
  PAM.set(d, c)
  const wroc = () => {
    for (const i of ['gora', 'dol'] as Szpula[]) {
      rol[i].children.slice(0, 4).forEach((m) => (m.visible = true))
      dobra[i].visible = wytarta[i].visible = false
      rol[i].rotation.set(0, 0, 0, 'XYZ')
    }
    zebra.forEach((m) => (m.visible = false))
    czarna.g.visible = srebrna.g.visible = fale.g.visible = ogon.g.visible = klej.g.visible = false
    ogon.g.position.set(0, 0, 0)
    ogon.g.rotation.set(0, 0, 0)
    d.kalka.position.set(0, 0, 0)
    d.w.trzpienie.forEach((t) => {
      t.children[8].position.x = 0
      t.children[9].position.x = 0
      t.children[9].scale.x = 1
    })
  }
  d.poZeruj.push(wroc)
  // bez wroc(): dodatki powstają w środku pozy, więc nie wolno ruszyć tego, co już ustawione
  for (const q of [...Object.values(dobra), ...Object.values(wytarta), ...zebra]) q.visible = false
  return c
}

/** taśma jak w d.barwiaca, ale z drobnym krokiem: gładka albo pomarszczona (zm liczbą 0..1, te same fałdy co w modelu); zwis tylko wzdłuż toru */
export const tasma = (d: DrukarkaFilm, o: OpcjeTasmy | null) => {
  d.barwiaca(o && { ...o, folia: false })
  if (!o || o.folia === false) return
  const { rz = 1.95, rn = GILZA_T + 0.14, zwis } = o
  const { czarna, srebrna, fale } = czesci(d)
  const T = torWalka(d, rz, rn)
  const zm = typeof o.zm === 'number' ? o.zm : 0
  const [a, s1] = [o.od ?? -1, Math.min(o.do ?? T.L + 3, T.L + 3)]
  const c = o.srebro === undefined ? a : Math.max(a, Math.min(s1, o.srebro))
  const h = zwis && ((s: number) => zwis(0, s) * clamp01(s * 4))
  if (zm > 0.002) {
    // jak w film.ts: fałdy odstają od głowicy ku przodowi i gasną przy obu rolkach
    const ile = (s: number) => zm * k(s, 0, 1.2, (x) => x * x * (3 - 2 * x)) * (1 - k(s, T.L - 2, T.L - 0.2, (x) => x * x * (3 - 2 * x)))
    const falda = (v: number) => Math.log(1 + Math.exp(14 * (0.5 * v + 0.03))) / 14
    fale.ustaw(a, s1, T.p, -SZER_T / 2, SZER_T, (x, s) => -ile(s) * falda(zmarszczka(x, (o.posuw ?? 0) - s + T.druk)))
    return
  }
  srebrna.ustaw(a, c, T.p, h)
  czarna.ustaw(c, s1, T.p, h)
}

/** gilzy z wycięciami zamiast gładkich (wołać w każdej klatce, przed albo po d.barwiaca); zuz = ta gilza ma wytarte wycięcia z lewej */
export const wyciecia = (d: DrukarkaFilm, zuz: Szpula | 'obie' | null = null) => {
  const c = czesci(d)
  for (const [i, g] of [['gora', d.gilzaT], ['dol', d.rolkaT]] as [Szpula, THREE.Group][]) {
    g.children.slice(0, 4).forEach((m) => (m.visible = false))
    const z = zuz === i || zuz === 'obie'
    const zw = g.children[4]
    if (zw.visible) {
      const r = (0.96 * GILZA_T) / zw.scale.y
      for (const m of zw.children.slice(1) as THREE.Mesh[]) {
        const { position: P, uv: U } = m.geometry.attributes as Record<string, THREE.BufferAttribute>
        if (Math.abs(Math.hypot(P.getX(0), P.getY(0)) - r) < 1e-4) continue
        for (let j = 0; j <= 128; j++) {
          const a = Math.atan2(P.getY(j), P.getX(j))
          P.setXY(j, r * Math.cos(a), r * Math.sin(a))
          U.setXY(j, (r * Math.cos(a) + 1) / 2, (r * Math.sin(a) + 1) / 2)
        }
        P.needsUpdate = U.needsUpdate = true
      }
    }
    c.dobra[i].visible = !z
    c.wytarta[i].visible = z
  }
  c.zebra.forEach((m) => (m.visible = true))
}
/** koła trzpieni obracają się razem z rolkami (po d.barwiaca); o = osobny kąt (rad) dla trzpienia, który się ślizga albo stoi */
export const trzpienie = (d: DrukarkaFilm, o: Partial<Record<Szpula, number>> = {}) => {
  d.w.trzpienie[0].rotation.x = o.gora ?? d.gilzaT.rotation.x
  d.w.trzpienie[1].rotation.x = o.dol ?? d.rolkaT.rotation.x
}
/** prawy trzpień na sprężynie wciśnięty w prawo o x cm (0..0,55) */
export const sprezyna = (d: DrukarkaFilm, i: Szpula, x: number) => {
  czesci(d)
  const t = d.w.trzpienie[i === 'gora' ? 0 : 1]
  const s = (1.2 - x) / 1.2
  t.children[8].position.x = x
  t.children[9].scale.x = s
  t.children[9].position.x = 7 * (1 - s)
}
/**
 * Rolka pochylona przy zakładaniu (po d.barwiaca): obr = obrót wokół własnej osi, y, z = pochylenie całej rolki (rad) wokół prawego końca gilzy,
 * p = położenie prawego końca względem miejsca na trzpieniu (cm).
 */
export const pochyl = (d: DrukarkaFilm, i: Szpula, p: V3, o: { obr?: number; y?: number; z?: number } = {}) => {
  const g = i === 'gora' ? d.gilzaT : d.rolkaT
  const [z0, y0] = trzpien(d.b, i)
  g.rotation.set(o.obr ?? g.rotation.x, o.y ?? 0, o.z ?? 0, 'ZYX')
  const k = new THREE.Vector3(KON_G, 0, 0).applyEuler(new THREE.Euler(0, o.y ?? 0, o.z ?? 0, 'ZYX'))
  g.position.set(p[0] + KON_G - k.x, y0 + p[1] - k.y, z0 + p[2] - k.z)
  if (i !== 'gora') return
  // taśma nawinięta na górną rolkę idzie razem z nią
  const { ogon } = czesci(d)
  const e = new THREE.Euler(0, o.y ?? 0, o.z ?? 0, 'ZYX')
  ogon.g.rotation.copy(e)
  ogon.g.position.copy(g.position).sub(new THREE.Vector3(0, y0, z0).applyEuler(e))
}
/** taśma nawinięta na górną rolkę: od s0 do s1 cm toru (L = wejście na rolkę), najwyżej jeden obrót; czarna zamiast srebrnej; rolkę razem z nią przesuwa pochyl(d, 'gora', …) */
export const owin = (d: DrukarkaFilm, rz: number, rn: number, s0: number, s1: number, czarna = false) => {
  const { ogon } = czesci(d)
  const T = torTasmy(d.b, rz, rn)
  const [zg, yg] = trzpien(d.b, 'gora')
  const a = Math.max(T.L, s0)
  const b = Math.min(s1, a + 2 * Math.PI * rn * 1.02)
  if (b - a < 0.02) return void (ogon.g.visible = false)
  ogon.g.material = czarna ? d.blona.mat : d.srebrna.mat
  const f = (rn + 0.012) / rn
  ogon.ustaw(a, b, (s) => {
    const [z, y] = T.p(s)
    return [zg + (z - zg) * f, yg + (y - yg) * f]
  })
}
/** pasek z klejem na początku nowej taśmy: tuż przed jej końcem cz (cm toru, jak w d.barwiaca) */
export const pasekKleju = (d: DrukarkaFilm, rz: number, rn: number, cz: number, dl = 0.75) => {
  const { klej } = czesci(d)
  const T = torWalka(d, rz, rn)
  // po pełnym obrocie górnej gilzy pasek wchodzi pod taśmę
  klej.ustaw(cz - 0.02, Math.min(cz + dl, T.L + 2 * Math.PI * rn), T.p, () => 0.008)
}
/** zostają same rolki i taśma: drukarka i etykiety schowane (przywraca je zeruj) */
export const samaTasma = (d: DrukarkaFilm) => {
  czesci(d)
  let u = UKRYTE.get(d)
  if (!u) {
    const l: THREE.Object3D[] = []
    UKRYTE.set(d, (u = l))
    d.poZeruj.push(() => l.splice(0).forEach((m) => (m.visible = true)))
  }
  d.etykiety(null)
  const chowaj = (r: THREE.Object3D, bez: THREE.Object3D) => {
    for (const m of r.children) {
      if (m === bez || !m.visible) continue
      m.visible = false
      u!.push(m)
    }
  }
  chowaj(d.g, d.w.wozek!)
  chowaj(d.w.wozek!.children[0], d.kalka)
}
const UKRYTE = new WeakMap<DrukarkaFilm, THREE.Object3D[]>()
