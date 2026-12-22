import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { KAFEL, LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { ET_X, GL_OS, SKOK, SZER_W, type Drukarka, type Wersja } from './model'
import { M, NAW_KAT, R_EK, R_LISTA, ZIEL, cien, haslo, lotMenu, oknoSlowa, panel, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type Plansza, type St } from './Zestaw'

// Kody się nie skanują: druk za ciemny, za jasny, nieostry albo bez pustego miejsca wokół kodu (ZT610 i ZT620).
// Motyw: wnętrze kodu kreskowego. Kamera lata między kreskami jak między ścianami, w ważnych chwilach przebiega po nich
// czerwona linia skanera, a nowe sceny odsłaniają się kreskami, które grubieją, aż się zleją.
// Przez cały film to ta sama etykieta: w dłoni, w drukarce i na pasie obok ekranu dotykowego.

const CZERN = '#101316'
const JASNE = '#F3F5F6'
const PODKLAD = '#E7D9B4'
const PAPIER = '#FBFBF8'
const ZOLTA = '#F5B400'
const OK: St[] = ['g', null, null, null, null]
const DOM: StanEkranu = { e: 'home', stan: 'idle' }

// ───────────────────────── wzór etykiety ─────────────────────────
// Jednostka u: 1 cm na ZT610 i 1,2 cm na szerszej etykiecie ZT620. Kod i napisy są tam większe w tej samej proporcji (nie rozciągnięte),
// a dłuższy kod ma więcej kresek. Środek etykiety w (0, 0); kreski to osobne bryły, więc są ostre z każdej odległości.

type Wzor = {
  /** ile cm ma jednostka */
  J: number
  SZ: number
  ET: [number, number]
  POD: [number, number]
  KOD_W: number
  KOD_D: number
  KOD_G: number
  /** linia dużych napisów i numeru pod kodem, od góry etykiety */
  L1: number
  L2: number
  KRESKI: number[]
  MODULOW: number
  POCZ: number[]
  /** środek najszerszej przerwy najbliżej środka kodu: tędy lata kamera */
  PRZERWA: number
  /** ile razy etykieta jest szersza (w jednostkach) niż na ZT610 */
  Q: number
  /** 3,2 mm w jednostkach */
  MM32: number
  /** białe linie po spalonych punktach: przez litery, numer i kreski */
  LINIE: [number, number, number, number]
}
const WZORY = new Map<Wersja, Wzor>()
const wzor = (w: Wersja): Wzor => {
  const j = WZORY.get(w)
  if (j) return j
  const z = w === 'ZT620'
  const J = z ? 1.2 : 1
  const SZ = SZER_W[w]
  const ET: [number, number] = [(SZ - 0.4) / J, (SKOK - 0.3) / J]
  const KOD_W = ET[0] - 1.3
  const cel = z ? KOD_W / (8.5 / 167) : 0
  const KRESKI: number[] = []
  let x = 11
  while (KRESKI.length < 67 || (z && KRESKI.reduce((a, b) => a + b, 0) < cel) || KRESKI.length % 2 === 0) KRESKI.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const MODULOW = KRESKI.reduce((a, b) => a + b, 0)
  const POCZ = KRESKI.map((_, i) => KRESKI.slice(0, i).reduce((a, b) => a + b, 0) / MODULOW)
  const s = KRESKI.map((n, i) => ({ i, n, x: (POCZ[i] + n / MODULOW / 2 - 0.5) * KOD_W })).filter((q) => q.i % 2 === 1 && q.n === 4)
  const PRZERWA = s.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0].x
  const g = ET[1] / 2
  const n: Wzor = { J, SZ, ET, POD: [SZ / J, SKOK / J], KOD_W, KOD_D: g - (z ? 3.2 : 3.85), KOD_G: g - (z ? 1.58 : 1.95), L1: z ? 1.06 : 1.22, L2: z ? 3.86 : 4.5, KRESKI, MODULOW, POCZ, PRZERWA, Q: ET[0] / 9.8, MM32: 0.32 / J, LINIE: [-ET[0] / 2 + 1.97, -ET[0] / 2 + 3.86, 0.36, ET[0] / 2 - 2.08] }
  WZORY.set(w, n)
  return n
}
const LEWY = 'A12-04'
const PRAWY = 'R12'
const NUMER = '0411 2231 0098'
/** napisy etykiety: rys(tekst, x, y) dostaje współrzędne płótna, sk = piksele na jednostkę, dx i dy = lewy górny róg etykiety */
const pisz = (c: CanvasRenderingContext2D, z: Wzor, sk: number, dx: number, dy: number, rys: (tx: string, x: number, y: number) => void) => {
  const f = (w: number, s: number) => `${w} ${s * sk}px InterHC, Inter, Arial, sans-serif`
  c.font = f(750, 0.95)
  c.textAlign = 'left'
  rys(LEWY, dx + 0.6 * sk, dy + z.L1 * sk)
  c.textAlign = 'right'
  rys(PRAWY, dx + (z.ET[0] - 0.6) * sk, dy + z.L1 * sk)
  c.font = f(600, 0.42)
  c.textAlign = 'center'
  rys(NUMER, dx + (z.ET[0] / 2) * sk, dy + z.L2 * sk)
  c.textAlign = 'left'
}

type Stan = {
  poz?: V3
  sk?: number
  /** o ile jednostek druk rozlał się poza kreskę: 0 dobrze, 0,02 za ciemno, 0,11 wszystko zlane */
  grub?: number
  grubT?: number
  /** ile czerni zostało: 1 = pełna, 0,4 = strzępy i dziury */
  moc?: number
  /** wysokość kresek nad papierem */
  wys?: number
  /** linia skanera: wysokość na etykiecie; brak = zgaszona */
  las?: number | null
  lasX?: [number, number]
  /** szerokość kodu */
  szer?: number
  /** białe kolumny po spalonych punktach głowicy (0..1) */
  braki?: number
  /** zielony pas pustego miejsca dookoła kodu: szerokość w jednostkach */
  pas?: number
}
type Etykieta = { g: THREE.Group; u: Record<string, THREE.IUniform>; kreski: THREE.InstancedMesh; zielen: THREE.Mesh; biel: THREE.Mesh }

/** napisy etykiety jako mapa odległości od liter: próg w shaderze pogrubia je aż do zalania, a brzeg zostaje ostry */
const ROZLEW = 0.12
const napisy = (z: Wzor) => {
  const SK = 220
  const kn = plotno(z.ET[0] * SK, z.ET[1] * SK)
  const c = kn.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, kn.width, kn.height)
  c.lineJoin = 'round'
  for (let i = 40; i >= 1; i--) {
    c.lineWidth = 2 * (i / 40) * ROZLEW * SK
    c.strokeStyle = `rgb(${Array(3).fill(Math.round(255 * 0.85 * (1 - i / 41))).join()})`
    pisz(c, z, SK, 0, 0, (tx, x, y) => c.strokeText(tx, x, y))
  }
  c.fillStyle = '#FFF'
  pisz(c, z, SK, 0, 0, (tx, x, y) => c.fillText(tx, x, y))
  const t = tekstura(kn)
  t.colorSpace = THREE.NoColorSpace
  return t
}

const glsl = (J: number) => `
  uniform float uMoc; uniform float uBraki; uniform vec4 uLin; uniform vec4 uLas; uniform float uProg; uniform sampler2D uTx;
  varying vec3 vE; varying float vBrz; varying float vBok;
  float los(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float chm(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(los(i), los(i + vec2(1, 0)), f.x), mix(los(i + vec2(0, 1)), los(i + vec2(1, 1)), f.x), f.y); }
  // punkty druku co 1/8 mm: przy słabym druku wypadają całe plamy i brzegi kresek
  void druk(){
    vec2 c = floor(vE.xy * ${(80 * J).toFixed(1)});
    if (uMoc < .995) {
      float b = .5 * chm(c * vec2(.16, .09)) + .28 * chm(c * .42 + 7.) + .22 * los(c);
      if (b + .2 * smoothstep(.02, .0, vBrz) * (1. - uMoc) > .3 + uMoc * .62) discard;
    }
    if (uBraki > 0.) for (int i = 0; i < 4; i++) if (abs(vE.x - uLin[i]) < .05 * uBraki) discard;
  }`
const etykieta = (z: Wzor, tx: THREE.Texture): Etykieta => {
  const u: Record<string, THREE.IUniform> = { uMoc: { value: 1 }, uBraki: { value: 0 }, uLin: { value: new THREE.Vector4(...z.LINIE) }, uLas: { value: new THREE.Vector4(0, 0, -9, 9) }, uProg: { value: 0.925 }, uTx: { value: tx } }
  const mat = (kolor: string, rodzaj: 'papier' | 'kreski' | 'napis') => {
    const druk = rodzaj !== 'papier'
    // druk jest naprawdę czarny: bez odbić otoczenia; ściany kresek (lot między nimi) trochę jaśniejsze, żeby było widać bryłę
    const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: druk ? 1 : 0.8, envMapIntensity: druk ? 0.12 : 1 })
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vE; varying float vBrz; varying float vBok; varying vec2 vTx;\nvoid main() {').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTx = uv; vBok = 1. - abs(normal.z);
        #ifdef USE_INSTANCING
          vE = (instanceMatrix * vec4(position, 1.)).xyz; vBrz = (.5 - abs(position.x)) * length(instanceMatrix[0].xyz);
        #else
          vE = position; vBrz = 1.;
        #endif`
      )
      const pocz = rodzaj === 'papier' ? '' : rodzaj === 'kreski' ? 'druk();' : 'if (texture2D(uTx, vTx).r < uProg) discard; druk();'
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', `varying vec2 vTx;${glsl(z.J)}\nvoid main() {\n${pocz}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${rodzaj === 'kreski' ? 'diffuseColor.rgb += vec3(.021, .025, .03) * step(.5, vBok);' : ''}`)
        .replace(
          '#include <opaque_fragment>',
          `${druk ? 'outgoingLight *= mix(.28, .75, vBok);' : ''}
          if (uLas.y > 0.) {
            float p = fwidth(vE.y); float h = max(uLas.y, p * 2.2);
            float l = (1. - smoothstep(h, h + p, abs(vE.y - uLas.x))) * step(uLas.z, vE.x) * step(vE.x, uLas.w);
            outgoingLight = mix(outgoingLight, ${druk ? 'vec3(.4, .004, .003)' : 'vec3(.92, .012, .008)'}, l);
          }
          #include <opaque_fragment>`
        )
    }
    m.customProgramCacheKey = () => `kody610-${rodzaj}-${z.J}`
    return m
  }
  const g = new THREE.Group()
  const zaok = (w: number, h: number, r: number) => {
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -h / 2)
    s.lineTo(w / 2 - r, -h / 2).absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false)
    s.lineTo(w / 2, h / 2 - r).absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false)
    s.lineTo(-w / 2 + r, h / 2).absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false)
    s.lineTo(-w / 2, -h / 2 + r).absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, 1.5 * Math.PI, false)
    return new THREE.ShapeGeometry(s, 10)
  }
  const dodaj = <T extends THREE.Mesh>(m: T, zz: number) => {
    m.position.z = zz
    m.receiveShadow = true
    m.frustumCulled = false
    g.add(m)
    return m
  }
  dodaj(new THREE.Mesh(new THREE.PlaneGeometry(...z.POD), new THREE.MeshStandardMaterial({ color: PODKLAD, roughness: 0.6 })), -0.02)
  dodaj(new THREE.Mesh(zaok(z.ET[0], z.ET[1], 0.16 / z.J), mat(PAPIER, 'papier')), 0)
  dodaj(new THREE.Mesh(new THREE.PlaneGeometry(...z.ET), mat('#030304', 'napis')), 0.006)
  const kreski = dodaj(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), mat('#030304', 'kreski'), (z.KRESKI.length + 1) / 2), 0)
  // puste miejsce: zielony prostokąt większy od kodu i biały wielkości kodu na nim
  const zielen = dodaj(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#7FCB97', toneMapped: false })), 0.002)
  const biel = dodaj(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(PAPIER, 'papier')), 0.004)
  return { g, u, kreski, zielen, biel }
}

// ───────────────────────── ta sama etykieta w drukarce ─────────────────────────

/** nadruk na wstędze przy danym rozlaniu druku (jeden krok taśmy, powtarzany) */
const NADRUKI = new Map<string, THREE.Texture>()
const nadruk = (z: Wzor, grub: number) => {
  const kl = `${z.J}|${grub}`
  let x = NADRUKI.get(kl)
  if (!x) {
    const SK = 170
    const u = SK * z.J
    const kn = plotno(z.SZ * SK, SKOK * SK)
    const c = kn.getContext('2d')!
    c.fillStyle = PODKLAD
    c.fillRect(0, 0, kn.width, kn.height)
    c.fillStyle = PAPIER
    c.beginPath()
    c.roundRect(0.2 * SK, 0.15 * SK, z.ET[0] * u, z.ET[1] * u, 0.16 * SK)
    c.fill()
    c.fillStyle = c.strokeStyle = '#0B0C0E'
    c.lineJoin = 'round'
    c.lineWidth = 2 * grub * 1.6 * u
    const [x0, y0] = [0.2 * SK + (z.ET[0] / 2) * u, 0.15 * SK + (z.ET[1] / 2) * u]
    for (let j = 0; j < z.KRESKI.length; j += 2) c.fillRect(x0 + ((z.POCZ[j] - 0.5) * z.KOD_W - grub) * u, y0 - z.KOD_G * u, ((z.KRESKI[j] / z.MODULOW) * z.KOD_W + 2 * grub) * u, (z.KOD_G - z.KOD_D) * u)
    pisz(c, z, u, 0.2 * SK, 0.15 * SK, (tx, a, b) => {
      if (grub > 0) c.strokeText(tx, a, b)
      c.fillText(tx, a, b)
    })
    x = tekstura(kn, true)
    NADRUKI.set(kl, x)
  }
  return x
}

/** linia druku na najniższej krawędzi brązowego paska przy otwartej głowicy [y, z] (układ mechanizmu) */
const [RY, RZ] = (() => {
  const [y, z, a] = [28.628 - GL_OS[1], 19.0 - GL_OS[0], -NAW_KAT]
  return [GL_OS[1] + y * Math.cos(a) - z * Math.sin(a), GL_OS[0] + y * Math.sin(a) + z * Math.cos(a)]
})()
/** starty pasek grzejny: jasne rysy wzdłuż biegu etykiet na obu ściankach paska (układ głowicy, jak osad w modelu) */
const starcie = (W: number) => {
  const [X0, X1] = [-2.48, 10.08 + W]
  const P: [number, number][] = [[19.78, 28.715], [19.0, 28.625], [18.12, 28.675]]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([z, y]) => [X0, y - GL_OS[1], z - GL_OS[0], X1, y - GL_OS[1], z - GL_OS[0]]), 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.5, 1, 0.5, 0, 1, 1, 1], 2))
  g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5])
  g.computeVertexNormals()
  const kn = plotno(2400, 340)
  const c = kn.getContext('2d')!
  let l = 57
  const los = () => (l = (l * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 240; i++) {
    const x = 2400 * (0.08 + 0.84 * los())
    const h = 60 + 230 * los()
    const y = 170 - h / 2 + 40 * (los() - 0.5)
    const q = c.createLinearGradient(0, y, 0, y + h)
    q.addColorStop(0, 'rgba(232,214,190,0)')
    q.addColorStop(0.5, `rgba(232,214,190,${0.12 + 0.5 * los()})`)
    q.addColorStop(1, 'rgba(232,214,190,0)')
    c.fillStyle = q
    c.fillRect(x, y, 2 + 9 * los() ** 2, h)
  }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tekstura(kn), transparent: true, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false }))
  m.renderOrder = 2
  return m
}

type Dodane = { et: Etykieta[]; las: { value: THREE.Vector4 }; mat: THREE.MeshStandardMaterial; rysy: THREE.Mesh; luzne: THREE.Object3D[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const z = wzor(d.wersja)
  const tx = napisy(z)
  const et = Array.from({ length: 9 }, () => etykieta(z, tx))
  for (const e of et) d.g.add(e.g)
  // linia skanera na etykiecie, która wystaje z drukarki: x = centymetr taśmy, y = pół grubości, z–w = odcinek w poprzek (cm od brzegu podkładu)
  const las = { value: new THREE.Vector4(0, 0, 0.5, 5) }
  const mat = (d.wydruk as unknown as { matG: THREE.MeshStandardMaterial }).matG
  const przed = mat.onBeforeCompile
  mat.onBeforeCompile = (sh, r) => {
    przed.call(mat, sh, r)
    sh.uniforms.uSkan = las
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uSkan;\nvoid main() {').replace(
      '#include <opaque_fragment>',
      `if (uSkan.y > 0.) {
        float sq = vMapUv.y * ${SKOK.toFixed(3)}; float sx = vMapUv.x * uSz; float sp = fwidth(sq); float sh = max(uSkan.y, sp * 1.6);
        float sl = (1. - smoothstep(sh, sh + sp, abs(sq - uSkan.x))) * step(uSkan.z, sx) * step(sx, uSkan.w);
        outgoingLight = mix(outgoingLight, mix(vec3(.4, .004, .003), vec3(.92, .012, .008), smoothstep(.1, .5, diffuseColor.r)), sl);
      }
      #include <opaque_fragment>`
    )
  }
  mat.customProgramCacheKey = () => 'skaner-na-etykiecie-zt610'
  mat.needsUpdate = true
  const rysy = starcie(d.W)
  d.glowica.add(rysy)
  // prowadnik taśmy i oś na końcu głowicy trzymają się bocznej płyty: przy samej głowicy wisiałyby w powietrzu
  const luzne: THREE.Object3D[] = []
  for (const g of d.glowica.children)
    for (const o of g.children) {
      const q = o as THREE.Mesh
      if (!q.isMesh) continue
      q.geometry.computeBoundingBox()
      if (q.geometry.boundingBox!.max.z + q.position.z < 9.9) luzne.push(o)
    }
  const n: Dodane = { et, las, mat, rysy, luzne }
  const zeruj = () => {
    for (const e of et) e.g.visible = false
    las.value.y = 0
    rysy.visible = false
    for (const o of luzne) o.visible = true
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
/** etykiety w drukarce z nadrukiem tego filmu */
const wDrukarce = (d: Drukarka, posuw: number, wystaje: number, grub: number, ugiecie = 0.8) => {
  d.barwiaca({ posuw })
  d.etykiety({ posuw, wystaje, druk: 'druk', ugiecie })
  dodane(d).mat.map = nadruk(wzor(d.wersja), grub)
}
const M4 = new THREE.Matrix4()
/** ustawia i-tą etykietę */
const kod = (d: Drukarka, i: number, s: Stan) => {
  const z = wzor(d.wersja)
  const { poz = [0, 60, 0], sk = 1, grub = 0, grubT = grub * 1.5, moc = 1, wys = 0.008, las = null, lasX = [-z.KOD_W / 2 - 0.45, z.KOD_W / 2 + 0.45], szer = z.KOD_W, braki = 0, pas = 0 } = s
  const e = dodane(d).et[i]
  e.g.visible = true
  e.g.position.set(...poz)
  e.g.scale.setScalar(sk)
  e.u.uMoc.value = moc
  e.u.uBraki.value = braki
  e.u.uProg.value = grubT > 0.001 ? 0.85 * (1 - Math.min(0.98, grubT / ROZLEW)) : 0.925
  e.u.uLas.value.set(las ?? 0, las === null ? 0 : 0.035, ...lasX)
  const [h, y] = [z.KOD_G - z.KOD_D, (z.KOD_G + z.KOD_D) / 2]
  for (let j = 0; j < e.kreski.count; j++) {
    const w = z.KRESKI[2 * j] / z.MODULOW
    M4.makeScale(w * szer + 2 * grub, h + grub, wys)
    e.kreski.setMatrixAt(j, M4.setPosition((z.POCZ[2 * j] + w / 2 - 0.5) * szer, y, 0))
  }
  e.kreski.instanceMatrix.needsUpdate = true
  e.kreski.castShadow = wys > 0.05
  e.zielen.visible = e.biel.visible = pas > 0.002
  e.zielen.scale.set(szer + 2 * pas, h + 2 * pas, 1)
  e.biel.scale.set(szer, h, 1)
  e.zielen.position.y = e.biel.position.y = y
}

// ───────────────────────── kamera w kodzie ─────────────────────────

/** kamera w układzie etykiety (jednostki): pol 0 = patrzy wzdłuż kresek, tuż nad papierem; pol 90 = patrzy na etykietę z góry */
type Km = { t: number; x: number; y: number; z: number; pol: number; skr?: number; fov?: number }
/** skala etykiety w ujęciach z bliska: najszersza przerwa ma wtedy 2,4 cm, więc mieści się w niej kamera */
const SKALA = 12
const wKodzie = (t: number, K: Km[]): Kadr => {
  const os = (f: (q: Km) => number) => {
    if (t <= K[0].t) return f(K[0])
    const n = K.length
    if (t >= K[n - 1].t) return f(K[n - 1])
    const i = K.findIndex((q) => q.t > t) - 1
    const v = (a: number) => (a <= 0 || a >= n - 1 ? 0 : (f(K[a + 1]) - f(K[a - 1])) / (K[a + 1].t - K[a - 1].t))
    const h = K[i + 1].t - K[i].t
    const x = (t - K[i].t) / h
    const [a, b] = [f(K[i]), f(K[i + 1])]
    // styczna nie większa niż trzy nachylenia: bez przestrzelenia
    const g = (b - a) / h
    const og = (s: number) => (g === 0 || s * g <= 0 ? 0 : Math.sign(s) * Math.min(Math.abs(s), 3 * Math.abs(g)))
    const [va, vb] = [og(v(i)), og(v(i + 1))]
    return (2 * x ** 3 - 3 * x ** 2 + 1) * a + (x ** 3 - 2 * x ** 2 + x) * h * va + (3 * x ** 2 - 2 * x ** 3) * b + (x ** 3 - x ** 2) * h * vb
  }
  const [p, s] = [(os((q) => q.pol) * Math.PI) / 180, (os((q) => q.skr ?? 0) * Math.PI) / 180]
  const z = Math.exp(os((q) => Math.log(q.z)))
  const poz: V3 = [os((q) => q.x) * SKALA, 60 + os((q) => q.y) * SKALA, z * SKALA]
  const D = Math.max(6, Math.min(z * SKALA, 300))
  const f: V3 = [Math.sin(s) * Math.cos(p), Math.cos(s) * Math.cos(p), -Math.sin(p)]
  return { poz, cel: [poz[0] + f[0] * D, poz[1] + f[1] * D, poz[2] + f[2] * D], gora: [Math.sin(s) * Math.sin(p), Math.cos(s) * Math.sin(p), Math.cos(p)], fov: os((q) => q.fov ?? 28), blisko: Math.max(0.15, z * SKALA * 0.08) }
}
const swiatlo = (c: Kadr, tlo: string, p: Partial<Ustawienia> = {}) => jasno({ tlo, podloga: false, klucz: [-20, 26, 40], cienCel: c.cel, cienR: 26, ...p })
const duzy = (d: Drukarka, s: Stan) => {
  tylkoPustka(d)
  kod(d, 0, { sk: SKALA, ...s })
}
/** punkt etykiety z ujęć z bliska w świecie */
const naEt = (x: number, y: number): V3 => [x * SKALA, 60 + y * SKALA, 0]
/** parametr `gora` hasła: dół liter w wierszu y (px) kadru c, gdy drukarki nie ma w kadrze (kamera patrzy prosto) */
const wierszSlowa = (c: Kadr, y: number) => {
  const D = c.poz[2] + 36
  const h = D * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (1 - y / 540) - 1.1
  return c.poz[1] + (h * (c.poz[2] + (h > 0 ? -25 : 25))) / D
}

// ───────────────────────── przejścia ─────────────────────────

/** nowa scena odsłania się kreskami, które grubieją, aż zleją się w cały kadr */
const PASKI = (() => {
  const w = wzor('ZT610').KRESKI.slice(0, 23)
  const s = w.reduce((a, b) => a + b, 0)
  return w.map((n) => (n / s) * 1920)
})()
const kreskami = (a: number, dl = 0.36) => (t: number) => {
  if (t >= a + dl) return null
  const N = PASKI.length
  let x = 0
  let s = ''
  PASKI.forEach((w, i) => {
    const o = 0.42 * dl * (((i * 7) % N) / N)
    const q = k(t, a + o, a + o + 0.56 * dl, Easing.bezier(0.45, 0, 0.9, 0.8)) * (w + 2)
    if (q > 0.6) s += `M${(x + w / 2 - q / 2).toFixed(1)} 0h${q.toFixed(1)}V1080h${(-q).toFixed(1)}Z`
    x += w
  })
  return s || 'M0 0Z'
}

/** wycinek dla nakładki 2D: to, czego kreski przejścia (start w chwili a) jeszcze nie zasłoniły */
const pozaKreskami = (t: number, a: number) => {
  if (t < a) return undefined
  const s = kreskami(a)(t)
  return s === null ? 'inset(0 100% 0 0)' : `path(evenodd, '${s === 'M0 0Z' ? '' : s}M0 0H1920V1080H0Z')`
}

// ───────────────────────── miarka ─────────────────────────

/** miarka 10 mm: zero dokładnie na krawędzi kodu w punkcie (x, y) etykiety, podziałka na zewnątrz w stronę (kx, ky); wsun i ile (zielony odcinek 3,2 mm) 0..1 */
const Miarka: React.FC<{ c: Kadr; J: number; x: number; y: number; kx: number; ky: number; wsun: number; ile: number }> = ({ c, J, x, y, kx, ky, wsun, ile }) => {
  if (wsun <= 0.001) return null
  const mm = 0.1 / J
  const cof = 60 * (1 - wsun)
  const [ox, oy] = naEkran(c, naEt(x + kx * cof * mm, y + ky * cof * mm))
  const [ex, ey] = naEkran(c, naEt(x + kx * (cof + 1) * mm, y + ky * (cof + 1) * mm))
  const s = Math.hypot(ex - ox, ey - oy) // px na milimetr
  const pion = Math.abs(ky) > 0.5
  const zn = pion ? -ky : kx
  const [DL, H] = [10.7, 6.6]
  const lewy = (a: number, b: number) => Math.min(zn * a, zn * b)
  return (
    <g transform={`translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s.toFixed(4)})${pion ? ' rotate(90)' : ''}`}>
      <rect x={lewy(0, DL)} y={-H / 2} width={DL} height={H} rx={0.35} fill={ZOLTA} />
      <rect x={lewy(0, 3.2 * ile)} y={-H / 2} width={3.2 * ile} height={3.1} fill={ZIEL} />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={zn * i - 0.07 + (i ? 0 : zn * 0.07)} y={-H / 2} width={0.14} height={i % 5 === 0 ? 3.1 : 2.2} fill={i > 0 && i < 3.2 * ile ? '#FFFFFF' : TUSZ} />
      ))}
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <text key={i} x={zn * i} y={1.55} textAnchor="middle" fontFamily={FONT} fontWeight={i === 3 ? 850 : 650} fontSize={i === 3 ? 1.45 : 1.15} fill={i === 3 ? '#0B6B33' : TUSZ}>
          {i}
        </text>
      ))}
      <text x={zn * 8.9} y={3.0} textAnchor="middle" fontFamily={FONT} fontWeight={650} fontSize={1.15} fill={TUSZ}>
        mm
      </text>
    </g>
  )
}

const kody = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const Z = wzor(H.w)
  const { J, SZ, Q, PRZERWA, KOD_W, KOD_D, KOD_G } = Z
  // ZT620 jest szersza: F = kadry całej drukarki, G = kadry całej głowicy; P = środek komory w poprzek
  const [F, G] = H.z620 ? [1.13, 1.42] : [1, 1]
  const P = W / 2
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const szum = (a: number) => B.dz('szum', a + 0.14, 0.5)
  /** wysokość na etykiecie liczona od dołu kodu tak jak na ZT610 */
  const D0 = KOD_D + 1.3
  const pol = (KOD_G + KOD_D) / 2
  /** linia skanera przebiega od góry do dołu kodu między a i b, poza tym jest zgaszona */
  const przebieg = (t: number, a: number, b: number) => (t < a || t > b ? null : lerp(KOD_G - 0.1, KOD_D + 0.12, k(t, a, b, IO)))
  const XE = ET_X + SZ / 2
  const PAS: V3 = M(3.6 + P, RY, RZ)

  // ═════ 1. Lot między kreskami, linia skanera; z góry widać kod; etykieta w drukarce; NIE CZYTA ═════
  const DR = T(1, 'zebra') - 0.12
  const CZ = T(1, 'zt') + 0.14
  const GR = 0.012 // rozlanie druku na etykiecie z początku filmu
  const K1: Km[] = [
    { t: -0.3, x: PRZERWA, y: D0 - 1.95, z: 0.5, pol: 20, fov: 62 },
    { t: 0.35, x: PRZERWA, y: D0 - 1.4, z: 0.2, pol: 10, fov: 62 },
    { t: 0.8, x: PRZERWA, y: D0 - 0.95, z: 0.26, pol: 16, fov: 60 },
    { t: 1.1, x: PRZERWA, y: D0 - 0.8, z: 1.6, pol: 56, fov: 44 },
    { t: 1.55, x: 0, y: -0.15, z: 11.9 * Q, pol: 89, fov: 28 },
    { t: DR, x: 0, y: -0.15, z: 12.8 * Q, pol: 90, fov: 28 },
    { t: DR + 0.4, x: 0, y: -0.1, z: 12.3 * Q, pol: 90, fov: 28 },
  ]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      duzy(d, { wys: lerp(0.24, 0.008, k(t, 0.95, 1.5, IO)), grub: GR, las: przebieg(t, 0.12, 0.92) ?? przebieg(t, 1.3, DR + 0.3) })
      const c = wKodzie(t, K1)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 18 }) }
    },
  })
  B.dz('prad', 0.2, 0.35)
  B.dz('szum', 1.2, 0.5)
  /** z drukarki wystaje cała etykieta; środek kodu n-tej etykiety na taśmie (cm taśmy) */
  const WYS = 5.6
  const PD = 2 * SKOK + WYS
  const kodQ = (n: number) => n * SKOK + SKOK / 2 + pol * J
  const k1: Kl[] = [
    { t: DR - 0.05, az: 14, el: 32, d: 24 * F, cel: [XE, 27.2, 21.8], fov: 28 },
    { t: CZ, az: 8, el: 12, d: 62 * F, cel: [XE - 0.6, 26.4, 14], fov: 28 },
    { t: CZ + 0.32, az: 4, el: 6, d: 116 * F, cel: [P, 24.9, 0], fov: 28 },
    { t: s2 + 0.3, az: -2, el: 6, d: 112 * F, cel: [P, 24.9, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'NIE CZYTA', ref: lot(CZ + 0.9, k1, { dryf: 0 }), szer: 0.76 })
  const p1 = (czerw: boolean) => (d: Drukarka, t: number) => {
    panel(d, OK)
    d.pokaz(DOM)
    wDrukarce(d, PD, WYS, GR, 0.7)
    const q = lerp(0.8, -0.8, 0.5 - 0.5 * Math.cos((t - DR) * 7))
    dodane(d).las.value.set(kodQ(2) + q, t > DR + 0.1 ? 0.035 : 0, 0.3, SZ - 0.3)
    const c = lot(t, k1)
    if (czerw) s1(d, c, oknoSlowa(t, CZ + 0.36, s2 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, CZ + 0.36, CZ + 0.62, OUT)) })
    return { kadr: c, ust: czerw ? zalane(CZERW, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: DR - 0.05, sc: kreskami(DR - 0.05, 0.3), poza: p1(false) })
  B.ujecie({ od: CZ, sc: kreskami(CZ, 0.3), poza: p1(true) })
  szum(DR - 0.05)
  B.dz('uderzenie', CZ + 0.36, 1)

  // ═════ 2. Za ciemno: kreski puchną, aż zamkną przejście; litery się zalewają ═════
  const gru = T(2, 'grube')
  const lit = T(2, 'litery')
  const zal = T(2, 'zalane')
  const cie = T(2, 'druk') - 0.06
  const bli = T(2, 'bliska')
  const K2: Km[] = [
    { t: s2 - 0.1, x: 0, y: -0.1, z: 12.8 * Q, pol: 90, fov: 28 },
    { t: s2 + 0.4, x: 0, y: -0.2, z: 11.6 * Q, pol: 88, fov: 28 },
    { t: bli + 0.3, x: PRZERWA, y: D0 - 1.3, z: 1.0, pol: 44, fov: 50 },
    { t: gru - 0.1, x: PRZERWA, y: D0 - 1.5, z: 0.62, pol: 32, fov: 58 },
    { t: lit + 0.2, x: PRZERWA, y: D0 - 1.2, z: 0.46, pol: 27, fov: 58 },
  ]
  B.ujecie({
    od: s2 - 0.04,
    sc: kreskami(s2 - 0.04),
    poza: (d, t) => {
      const g = lerp(GR, 0.02, k(t, bli, gru - 0.2, IO)) + 0.066 * k(t, gru - 0.06, lit - 0.04, IN)
      duzy(d, { wys: lerp(0.008, 0.26, k(t, bli - 0.15, bli + 0.4, IO)), grub: g })
      const c = wKodzie(t, K2)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 18 }) }
    },
  })
  B.napis('grube kreski', gru - 0.06, lit - 0.14)
  szum(s2 - 0.04)
  B.dz('szum', bli + 0.1, 0.5)
  B.dz('prasa', gru + 0.2, 0.8)
  /** środek napisu A12-04 na etykiecie */
  const [LX, LY] = [-Z.ET[0] / 2 + 2.2, Z.ET[1] / 2 - Z.L1]
  const KL: Km[] = [
    { t: lit - 0.2, x: LX - 0.2, y: LY - 1.05, z: 4.9, pol: 72, fov: 28 },
    { t: cie + 0.3, x: LX + 0.12, y: LY - 0.42, z: 5.1, pol: 80, fov: 28 },
  ]
  B.ujecie({
    od: lit - 0.12,
    sc: kreskami(lit - 0.12, 0.28),
    poza: (d, t) => {
      duzy(d, { grub: 0.026, grubT: 0.078 * k(t, lit + 0.05, zal + 0.4, IO) })
      const c = wKodzie(t, KL)
      return { kadr: c, ust: swiatlo(c, TLO) }
    },
  })
  B.napis('zalane litery', lit + 0.1, cie - 0.08)
  szum(lit - 0.12)
  B.dz('prasa', zal + 0.1, 0.8)

  /** wielkie słowo nad etykietą, po której przebiega linia skanera i nic nie odczytuje; oba słowa mają ten sam kadr, więc druk da się porównać */
  const [KY, KZ, RZAD] = H.z620 ? [2.36, 20.6, 520] : [1.63, 18.2, 380]
  const slowo = (a: number, b: number, tx: string, tlo: string, kol: string, stan: (t: number) => Stan) => {
    const K: Km[] = [
      { t: a, x: 0, y: KY, z: KZ, pol: 90 },
      { t: b, x: 0, y: KY - 0.1, z: KZ * 1.05, pol: 90 },
    ]
    const ref = wKodzie(lerp(a, b, 0.5), K)
    const h = haslo({ tx, ref, szer: 0.74, maxH: 60, gora: wierszSlowa(ref, RZAD) })
    B.ujecie({
      od: a,
      sc: kreskami(a, 0.28),
      poza: (d, t) => {
        duzy(d, { las: przebieg(t, a + 0.5, b - 0.15), ...stan(t) })
        const c = wKodzie(t, K)
        h(d, c, oknoSlowa(t, a + 0.3, b - 0.06), kol, { dy: -5 * (1 - k(t, a + 0.3, a + 0.56, OUT)) })
        return { kadr: c, ust: swiatlo(c, tlo, { cienR: 70 }) }
      },
    })
    B.dz('uderzenie', a + 0.3, 1)
    B.dz('prad', a + 0.6, 0.3)
  }
  slowo(cie, s3, 'ZA CIEMNO', CZERN, '#FFFFFF', (t) => ({ grub: lerp(0.018, 0.034, k(t, cie + 0.2, s3, IO)), grubT: 0.05 }))

  // ═════ 3. Za jasno: kreski się strzępią i dziurawią ═════
  const pos = T(3, 'poszarpane')
  const dzi = T(3, 'dziury')
  const jas = T(3, 'druk') - 0.06
  const K3: Km[] = [
    { t: s3 - 0.1, x: -3.4, y: D0 - 1.5, z: 1.1, pol: 52, skr: 8, fov: 34 },
    { t: pos + 0.3, x: -1.8, y: D0 - 1.6, z: 1.25, pol: 50, skr: 2, fov: 34 },
    { t: jas + 0.3, x: 0.4, y: D0 - 1.4, z: 0.95, pol: 56, skr: -6, fov: 34 },
  ]
  B.ujecie({
    od: s3 - 0.04,
    sc: kreskami(s3 - 0.04),
    poza: (d, t) => {
      duzy(d, { wys: 0.03, moc: 1 - 0.45 * k(t, pos - 0.34, pos + 0.16, IO) - 0.1 * k(t, dzi - 0.12, dzi + 0.3, IO) })
      const c = wKodzie(t, K3)
      return { kadr: c, ust: swiatlo(c, JASNE) }
    },
  })
  B.napis('poszarpane kreski', pos - 0.04, dzi - 0.2)
  B.napis('dziury w druku', dzi - 0.06, jas - 0.08)
  szum(s3 - 0.04)
  B.dz('marszcz', pos, 0.7)
  B.dz('marszcz', dzi, 0.7)
  slowo(jas, s4, 'ZA JASNO', JASNE, TUSZ, (t) => ({ moc: lerp(0.5, 0.42, k(t, jas, s4)) }))

  // ═════ 4. Czyste wejście: drukarka i jej ekran; Menu › Print › Print Quality › Darkness; po każdym kroku wychodzi nowa etykieta ═════
  const men = T(4, 'menu')
  const pri = T(4, 'druk')
  const jak = T(4, 'jakość')
  const dar = T(4, 'zaczernienie')
  const zmi = T(4, 'zmieniaj')
  const wyd = T(4, 'wydrukuj')
  const zos = T(5, 'zostaw')
  const naj = T(5, 'najniższą')
  const licz = T(5, 'liczbę')
  const cza = T(5, 'czarne') - 0.18
  /** jak wygląda druk przy danym zaczernieniu: od 16 w górę coraz grubszy, poniżej 16 dziurawy */
  const DOBRE = 16
  const druk = (v: number): Stan => ({ grub: v > DOBRE ? 0.0057 * (v - DOBRE) : 0, grubT: v > DOBRE ? 0.0085 * (v - DOBRE) : 0, moc: v < DOBRE ? 0.52 : 1 })
  const KK = [zmi, zmi + 0.62, T(4, 'każdej'), wyd + 0.12, zos - 0.14, naj, licz - 0.06, T(5, 'przy') + 0.02]
  const V = [22, 21, 20, 19, 18, 17, 16, 15, 16]
  const k4: Kl[] = [
    { t: s4 - 0.1, az: -16, el: 7, d: 60, cel: [-4.6, 24.8, 24], fov: 27 },
    { t: men - 0.02, az: 0, el: 3.6, d: 21, cel: H.EKR, fov: 27 },
  ]
  B.ujecie({
    od: s4,
    sc: kreskami(s4, 0.3),
    poza: (d, t) => {
      const c = lot(t, k4)
      panel(d, OK)
      d.pokaz(DOM)
      wDrukarce(d, PD, WYS, 0.032)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  szum(s4)

  /** ekran z lewej, pas etykiet z prawej: najnowsza etykieta wjeżdża od góry i stoi cała pod górnym brzegiem kadru */
  const NAD = 480
  const SKP = (H.z620 ? 1.38 : 2.3) * J // wielkość etykiet na pasie (cm na jednostkę)
  const KROK = Z.POD[1] * SKP
  const X_PAS = H.z620 ? 24.4 : 23.4
  const GORA = 76.6
  const pasek = (d: Drukarka, p: number, dx: number, stan: (i: number) => Stan) => {
    for (let j = 0; j < 7; j++) {
      const i = Math.floor(p) + 1 - j
      kod(d, j, { poz: [X_PAS + dx, GORA - KROK / 2 + (i - p) * KROK, 0], sk: SKP, ...stan(i) })
    }
  }
  const naBok = (c: Kadr): Kadr => {
    const b = wBok(c, -0.25)
    return { ...b, poz: b.poz.map((v, i) => b.cel[i] + (v - b.cel[i]) * 1.1) as V3, dy: 0.085 }
  }
  /** przesuwa ostatni lot menu na lewo i dostawia pas; q = 0 ekran jest jeszcze na drukarce, 1 = stoi z lewej */
  const obok = (stan: (d: Drukarka, t: number) => void, q: (t: number) => number) => {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.poza = (d, t) => {
      const r = p0(d, t)
      stan(d, t)
      const b = naBok(r.kadr)
      const x = q(t)
      return { kadr: x >= 1 ? b : { ...r.kadr, poz: lerp3(r.kadr.poz, b.poz, x), cel: lerp3(r.kadr.cel, b.cel, x), dy: lerp(r.kadr.dy ?? 0, b.dy ?? 0, x) }, ust: r.ust }
    }
  }
  const sciezka = (czl: [string, number][], doo: number) => B.L.push({ od: czl[0][1], doo, x: NAD, y: 28, rozm: 44, czl: true, grupy: czl.map(([tx, od], i) => ({ tx: i ? `  ›  ${tx}` : tx, od: od + (i ? 0.14 : 0) })) })
  const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.12)
  const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length

  const MENU = men - 0.1
  const Pl: Plansza[] = [
    { od: MENU, e: DOM, tr: men + 0.1, traf: true, r: R_EK(KAFEL[1] + 60) },
    { od: pri - 0.04, e: { e: 'druk' }, tr: jak, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
    { od: jak + 0.28, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '22.0' }) }, tr: dar, traf: 1, r: R_LISTA(1) },
    { od: dar + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: V[ktory(t, KK)], min: 0, max: 30, d: 1, traf: nac(t, KK) ? (t > KK[7] - 0.1 ? 1 : -1) : undefined }) },
  ]
  lotMenu(B, Pl, cza + 0.4, { krag: { p: H.EKR, dl: 0.34 } })
  // chwile, w których lotMenu odrywa ekran od drukarki
  const o1 = MENU + 0.85 * 0.34
  const o2 = Math.min(o1 + 0.75, Math.max(o1 + 0.3, Pl[1].od + 0.1))
  const krokiP = (t: number) => KK.reduce((s, a) => s + k(t, a + 0.08, a + 0.36, IO), 0)
  obok(
    (d, t) => pasek(d, krokiP(t), 60 * (1 - k(t, o1, o2 + 0.35, OUT)), (i) => druk(V[Math.max(0, Math.min(8, i))])),
    (t) => k(t, o1, o2 + 0.1, IOQ)
  )
  B.dz('nasun', o2 + 0.1, 0.5)
  sciezka([['Menu', men - 0.02], ['Print', pri - 0.06], ['Print Quality', jak - 0.06], ['Darkness', dar - 0.06]], zmi - 0.16)
  B.napis('po trochu', T(4, 'po') - 0.1, T(4, 'po', 2) - 0.14, { x: NAD, rozm: 54, y: 62 })
  B.napis('etykieta po każdej zmianie', T(4, 'po', 2) - 0.04, s5 - 0.06, { x: NAD, rozm: 54, y: 62 })
  B.napis('najniższa dobra liczba', naj - 0.06, cza - 0.06, { x: NAD, rozm: 54, y: 62 })
  for (const a of KK) {
    B.dz('klik', a, 0.7)
    B.dz('druk', a + 0.08, 0.35, { dl: 0.26 })
  }
  // zielona ramka na etykiecie z najniższą liczbą, przy której kreski są czarne i równe
  const RAM = KK[7] + 0.38
  B.N.push({
    od: RAM,
    doo: cza + 0.4,
    el: (t, c) => {
      const [a, b] = naEkran(c, [X_PAS - (SKP * Z.POD[0]) / 2, GORA, 0])
      const [e, f] = naEkran(c, [X_PAS + (SKP * Z.POD[0]) / 2, GORA - KROK, 0])
      const s = lerp(1.1, 1, k(t, RAM, RAM + 0.2, OUT))
      const [mx, my] = [(a + e) / 2, (b + f) / 2]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, clipPath: pozaKreskami(t, cza), opacity: k(t, RAM, RAM + 0.08) }}>
          <rect x={mx - ((e - a) / 2) * s} y={my - ((f - b) / 2) * s} width={(e - a) * s} height={(f - b) * s} rx={24} fill="none" stroke={ZIEL} strokeWidth={16} />
        </svg>
      )
    },
  })
  B.dz('lampka', RAM, 0.8)

  // ═════ 5. Między równymi, czarnymi kreskami ═════
  const K5: Km[] = [
    { t: cza - 0.1, x: PRZERWA, y: D0 - 1.75, z: 0.5, pol: 22, fov: 58 },
    { t: cza + 0.5, x: PRZERWA, y: D0 - 1.35, z: 0.2, pol: 10, fov: 62 },
    { t: s6 - 0.55, x: PRZERWA, y: D0 - 0.95, z: 0.7, pol: 32, fov: 54 },
    { t: s6 + 0.2, x: PRZERWA, y: D0 - 0.85, z: 2.4, pol: 64, fov: 44 },
  ]
  B.ujecie({
    od: cza,
    sc: kreskami(cza),
    poza: (d, t) => {
      duzy(d, { wys: 0.24 })
      const c = wKodzie(t, K5)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 18 }) }
    },
  })
  B.napis('czarne i równe', cza + 0.14, s6 - 0.1)
  szum(cza)
  B.dz('szum', cza + 0.7, 0.4)

  // ═════ 6. Nieostro, bo za szybko: etykiety zwalniają, druk robi się czysty; Print Speed ═════
  const zwo = T(6, 'zwolnij')
  const PS = T(6, 'prędkość') - 0.12
  const spi = T(6, 'druku')
  const droga = (t: number) => {
    const a = zwo + 0.1
    const u = Math.max(0, Math.min(0.7, t - a))
    return 4.4 * (Math.min(t, a) - s6) + 4.4 * u - ((4.4 - 0.5) * u * u) / 1.4 + 0.5 * Math.max(0, t - a - 0.7)
  }
  const K6: Km[] = [
    { t: s6 - 0.1, x: -1.2 * Q, y: -2.6, z: 6.4, pol: 66, skr: 10, fov: 30 },
    { t: zwo, x: -0.4 * Q, y: -2.4, z: 7.2, pol: 68, skr: 4, fov: 30 },
    { t: PS + 0.4, x: 0.6 * Q, y: -1.2, z: 8.4, pol: 76, skr: -4, fov: 30 },
  ]
  B.ujecie({
    od: s6 - 0.04,
    sc: kreskami(s6 - 0.04),
    poza: (d, t) => {
      tylkoPustka(d)
      const ostre = k(t, zwo + 0.2, zwo + 0.9, IO)
      const p = droga(t) + 3
      for (let j = 0; j < 8; j++) {
        const i = Math.floor(p) - 3 + j
        kod(d, j, { poz: [0, 60 + (i - p) * Z.POD[1] * SKALA, 0], sk: SKALA, moc: lerp(0.62, 1, ostre) })
      }
      const c = wKodzie(t, K6)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 60 }) }
    },
  })
  B.napis('nieostry druk', T(6, 'nieostro') - 0.1, zwo - 0.14)
  B.napis('wolniejszy druk', zwo - 0.02, PS - 0.08)
  szum(s6 - 0.04)
  B.dz('druk', s6, 0.5, { dl: zwo + 0.4 - s6 })
  B.dz('prasa', zwo + 0.5, 0.5)
  const VK = [0, 1, 2].map((i) => spi + 0.44 + i * 0.28)
  const PV = [6, 5, 4, 3]
  /** pas zwalnia po każdym kliknięciu, a kolejne etykiety są lepsze */
  const VP: [number, number][] = [[PS - 0.3, 2.6], [VK[0], 2.6], [VK[0] + 0.14, 1.9], [VK[1], 1.9], [VK[1] + 0.14, 1.2], [VK[2], 1.2], [VK[2] + 0.16, 0.55], [99, 0.55]]
  const PSP = (t: number) => {
    let s = 0
    for (let i = 0; i < VP.length - 1; i++) {
      const [[a, va], [b, vb]] = [VP[i], VP[i + 1]]
      if (t <= a) break
      const x = Math.min(t, b)
      s += ((va + lerp(va, vb, (x - a) / (b - a))) / 2) * (x - a)
    }
    return s
  }
  const RS = VK.map((a) => Math.ceil(PSP(a)))
  lotMenu(
    B,
    [
      { od: PS, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '16.0' }) }, tr: spi, traf: 2, r: R_LISTA(2) },
      { od: spi + 0.24, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: PV[ktory(t, VK)], min: 2, max: H.z620 ? 12 : 14, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
    ],
    s7 + 0.4
  )
  B.U[B.U.length - 1].sc = kreskami(PS, 0.3)
  obok((d, t) => pasek(d, PSP(t), 0, (i) => ({ moc: [0.62, 0.74, 0.86, 1][RS.filter((r) => i >= r).length] })), () => 1)
  szum(PS)
  sciezka([['Print Quality', PS + 0.1], ['Print Speed', spi - 0.1]], VK[0] + 0.1)
  B.napis('mniejsza liczba', VK[0] + 0.24, s7 - 0.1, { x: NAD, rozm: 54, y: 62 })
  for (const a of VK) B.dz('klik', a, 0.7)
  B.dz('druk', PS + 0.1, 0.3, { dl: s7 - PS - 0.3 })

  // ═════ 7. Puste miejsce dookoła kodu: zielony pas 3,2 mm i miarka przy krawędzi kodu ═════
  const pus = T(7, 'puste')
  const wok = T(7, 'wokół')
  const pon = T(7, 'ponad')
  const trz = T(7, 'trzy')
  const kaz = T(7, 'każdej')
  const LE = -KOD_W / 2
  const K7: Km[] = [
    { t: s7 - 0.1, x: -2.2 * Q, y: 0.1, z: 8.6 * Q, pol: 78, skr: 5 },
    { t: pus + 0.1, x: -0.4, y: 0.35, z: 12.7 * Q, pol: 89, skr: 0 },
    { t: pus + 0.3, x: 0, y: 0.35, z: 12.8 * Q, pol: 90, skr: 0 },
    { t: pon - 0.42, x: 0, y: 0.35, z: 12.6 * Q, pol: 90, skr: 0 },
    { t: pon + 0.12, x: LE - 0.36 / J, y: pol, z: 3.3 / J, pol: 90, skr: 0 },
    { t: kaz - 0.08, x: LE - 0.36 / J, y: pol, z: 3.1 / J, pol: 90, skr: 0 },
    { t: kaz + 0.45, x: 0, y: 0.38, z: 13 * Q, pol: 90, skr: 0 },
    { t: s8 + 0.5, x: 0, y: 0.38, z: 12.5 * Q, pol: 90, skr: 0 },
  ]
  const SZE = Z.ET[0] - 0.16 // kod prawie do krawędzi etykiety
  const szer7 = (t: number) => lerp(SZE, KOD_W, k(t, pus - 0.06, pus + 0.4, Easing.bezier(0.3, 0, 0.15, 1)))
  const PIK = T(8, 'pika') + 0.04
  const ZI = PIK + 0.12
  const sc8 = T(8, 'skaner') - 0.14
  B.ujecie({
    od: s7 - 0.04,
    sc: kreskami(s7 - 0.04),
    poza: (d, t) => {
      duzy(d, { szer: szer7(t) + 0.04 * drga(t, pus + 0.36, 6, 6), pas: Z.MM32 * k(t, wok - 0.2, wok + 0.3, OUT), las: przebieg(t, s7 + 0.16, pus - 0.12) ?? przebieg(t, sc8, PIK + (PIK - sc8) * 0.8) })
      const c = wKodzie(t, K7)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 70 }) }
    },
  })
  // miarki: najpierw przy lewej krawędzi, potem z każdej strony; zero stoi dokładnie na krawędzi kodu
  const MI: { x: number; y: number; kx: number; ky: number; a: number }[] = [
    { x: LE, y: pol, kx: -1, ky: 0, a: pon - 0.02 },
    { x: 0.7, y: KOD_G, kx: 0, ky: 1, a: kaz + 0.02 },
    { x: -LE, y: pol, kx: 1, ky: 0, a: kaz + 0.12 },
    { x: LE * 0.62, y: KOD_D, kx: 0, ky: -1, a: kaz + 0.22 },
  ]
  B.N.push({
    od: pon - 0.02,
    doo: s8 + 0.12,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {MI.map((m, i) => (
          <Miarka key={i} c={c} J={J} x={m.x} y={m.y} kx={m.kx} ky={m.ky} wsun={k(t, m.a, m.a + 0.3, Easing.bezier(0.2, 0, 0.2, 1)) * (1 - k(t, s8 - 0.22 + 0.02 * i, s8 + 0.08, IN))} ile={i ? k(t, m.a + 0.26, m.a + 0.42, OUT) : k(t, trz + 0.02, trz + 0.3, IO)} />
        ))}
      </svg>
    ),
  })
  B.napis('puste miejsce wokół kodu', pus - 0.02, pon - 0.44)
  B.napis('ponad 3 mm', pon + 0.06, kaz - 0.12, { x: 440, y: 110, rozm: 84 })
  B.napis('z każdej strony', kaz + 0.16, s8 - 0.1)
  szum(s7 - 0.04)
  B.dz('prad', s7 + 0.3, 0.3)
  B.dz('wysun', pus + 0.1, 0.8)
  B.dz('klik', pus + 0.4, 0.7)
  B.dz('szum', pon - 0.16, 0.35)
  MI.forEach((m, i) => B.dz('klik', m.a + 0.28, i ? 0.5 : 0.8))

  // ═════ 8. Linia skanera, pisk, zieleń, GOTOWE ═════
  const k8: Kl[] = [
    { t: ZI - 0.1, az: 12, el: 9, d: 96 * F, cel: [P, 23, 4], fov: 28 },
    { t: ZI + 0.34, az: 5, el: 6, d: 116 * F, cel: [P, 24.9, 0], fov: 28 },
    { t: s9 + 0.3, az: 0, el: 6, d: 112 * F, cel: [P, 24.9, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(ZI + 0.9, k8, { dryf: 0 }), szer: 0.72 })
  B.ujecie({
    od: ZI,
    sc: kreskami(ZI, 0.28),
    poza: (d, t) => {
      panel(d, OK)
      d.pokaz(DOM)
      const p = bieg(t, ZI, s9, 9)
      wDrukarce(d, PD + p, Math.min(13, WYS + p), 0)
      const c = lot(t, k8)
      s8w(d, c, oknoSlowa(t, ZI + 0.34, s9 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI + 0.34, ZI + 0.58, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.dz('skaner', PIK, 0.65)
  B.dz('uderzenie', ZI + 0.34, 0.9)
  B.dz('druk', ZI + 0.1, 0.35, { dl: s9 - ZI - 0.2 })

  // ═════ 9. Kod dalej się nie skanuje: białe przerwy w druku, zużyta głowica ═════
  const glo = T(9, 'głowica')
  const zgl = T(9, 'zgłoś')
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  const K9: Km[] = [
    { t: s9 - 0.1, x: -1.3 * Q, y: 0.1, z: 7.6 * Q, pol: 78, skr: 5 },
    { t: glo + 0.3, x: 0, y: 0.28, z: 13.4 * Q, pol: 89, skr: 0 },
  ]
  B.ujecie({
    od: s9 - 0.05,
    sc: kreskami(s9 - 0.05),
    poza: (d, t) => {
      duzy(d, { braki: 1, moc: 0.9, las: przebieg(t, s9 + 0.28, s9 + 0.82) ?? przebieg(t, s9 + 0.94, s9 + 1.5) })
      const c = wKodzie(t, K9)
      return { kadr: c, ust: swiatlo(c, CZERW, { cienR: 60 }) }
    },
  })
  B.napis('białe linie w druku', s9 + 0.5, glo - 0.2)
  szum(s9 - 0.05)
  B.dz('prad', s9 + 0.4, 0.3)
  B.dz('prad', s9 + 1.0, 0.3)
  const kG: Kl[] = [
    { t: glo - 0.2, az: 20, el: -24, d: 34 * G, cel: M(3.6 + P, 30.6, 18), fov: 28 },
    { t: glo + 0.9, az: 2, el: -33, d: 22 * G, cel: M(3.6 + P, 30.4, 18.4), fov: 28 },
    { t: zgl + 0.4, az: -8, el: -35, d: 19.5 * G, cel: M(3.6 + P, 30.3, 18.4), fov: 28 },
  ]
  B.ujecie({
    od: glo - 0.14,
    sc: kreskami(glo - 0.14),
    poza: (d, t) => {
      samaGlowica(d)
      const n = dodane(d)
      n.rysy.visible = true
      for (const o of n.luzne) o.visible = false
      const c = lot(t, kG)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [10 + P, 10, 46], cienR: 12 + P, cienCel: PAS, niebo: 1.5, otoczenie: 0.6 }) }
    },
  })
  B.napis('głowica może być zużyta', glo + 0.1, zgl - 0.14)
  szum(glo - 0.14)
  scenaKoncowa(B, { ...q, p: PAS })
  return q
}
export const Zt610KodySieNieSkanuja = utworzFilm('ZT610', kody)
export const Zt620KodySieNieSkanuja = utworzFilm('ZT620', kody)
