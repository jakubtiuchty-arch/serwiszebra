import { Easing } from 'remotion'
import * as THREE from 'three'
import type { Kadr, Ustawienia, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { plotno, tekstura } from '../zt231/model'
import { CZERW, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { SKOK, SZER_W, type Drukarka } from './model'
import { R_EK, R_LISTA, SPOD, ZIEL, cien, haslo, lotMenu, oknoSlowa, panel, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type Plansza, type St } from './Zestaw'

// Kody się nie skanują: druk za ciemny, za jasny, nieostry albo bez pustego miejsca wokół kodu (ZT411 i ZT421, port filmu ZT231).
// Motyw: wnętrze kodu kreskowego. Kamera lata między kreskami jak między ścianami, w ważnych chwilach przebiega po nich
// czerwona linia skanera, a nowe sceny odsłaniają się kreskami, które grubieją, aż się zleją.

const CZERN = '#101316'
const JASNE = '#F3F5F6'
const PODKLAD = '#E7D9B4'
const OK: St[] = ['g', null, null, null, null]
const DOM: StanEkranu = { e: 'home', stan: 'idle' }

// ───────────────────────── etykieta z kodem ─────────────────────────
// Wymiary w cm, środek etykiety w (0, 0). Kreski to osobne bryły, więc są ostre z każdej odległości.

const ET: [number, number] = [10, 5.1]
/** kod na etykiecie: szerokość, dół, góra */
const KOD_W = 8.5
const KOD_D = -1.3
const KOD_G = 0.6
const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 67; i++) w.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  return w
})()
const MODULOW = KRESKI.reduce((a, b) => a + b, 0)
/** początek i-tej kreski (albo przerwy) w ułamku szerokości kodu */
const POCZ = KRESKI.map((_, i) => KRESKI.slice(0, i).reduce((a, b) => a + b, 0) / MODULOW)
/** środek najszerszej przerwy najbliżej środka kodu: tędy lata kamera */
const PRZERWA = (() => {
  const s = KRESKI.map((w, i) => ({ i, w, x: (POCZ[i] + w / MODULOW / 2 - 0.5) * KOD_W })).filter((q) => q.i % 2 === 1 && q.w === 4)
  return s.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0].x
})()

type Stan = {
  poz?: V3
  sk?: number
  /** o ile cm druk rozlał się poza kreskę: 0 dobrze, 0,02 za ciemno, 0,11 wszystko zlane */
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
  /** zielone pola wolnego miejsca po bokach kodu (0..1) */
  pola?: number
  tx?: [string, string]
}
type Etykieta = { g: THREE.Group; u: Record<string, THREE.IUniform>; kreski: THREE.InstancedMesh; napis: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>; pola: THREE.Mesh[] }

/** napisy etykiety jako mapa odległości od liter: próg w shaderze pogrubia je aż do zalania, a brzeg zostaje ostry */
const NAPISY = new Map<string, THREE.Texture>()
const ROZLEW = 0.12
const napisy = ([lewy, prawy]: [string, string]) => {
  const kl = `${lewy}|${prawy}`
  const j = NAPISY.get(kl)
  if (j) return j
  const SK = 220
  const kn = plotno(ET[0] * SK, ET[1] * SK)
  const c = kn.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, kn.width, kn.height)
  c.lineJoin = 'round'
  const f = (w: number, s: number) => `${w} ${s * SK}px InterHC, Inter, Arial, sans-serif`
  const pisz = (rys: (tx: string, x: number, y: number) => void) => {
    c.font = f(750, 0.95)
    c.textAlign = 'left'
    rys(lewy, 0.6 * SK, 1.22 * SK)
    c.textAlign = 'right'
    rys(prawy, (ET[0] - 0.6) * SK, 1.22 * SK)
    c.font = f(600, 0.42)
    c.textAlign = 'center'
    rys('0411 2231 0098', (ET[0] / 2) * SK, 4.5 * SK)
  }
  for (let i = 40; i >= 1; i--) {
    c.lineWidth = 2 * (i / 40) * ROZLEW * SK
    c.strokeStyle = `rgb(${Array(3).fill(Math.round(255 * 0.85 * (1 - i / 41))).join()})`
    pisz((tx, x, y) => c.strokeText(tx, x, y))
  }
  c.fillStyle = '#FFF'
  pisz((tx, x, y) => c.fillText(tx, x, y))
  const t = tekstura(kn)
  t.colorSpace = THREE.NoColorSpace
  NAPISY.set(kl, t)
  return t
}

const GLSL = `
  uniform float uMoc; uniform float uBraki; uniform vec4 uLas; uniform float uProg; uniform sampler2D uTx;
  varying vec3 vE; varying float vBrz;
  float los(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float chm(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(los(i), los(i + vec2(1, 0)), f.x), mix(los(i + vec2(0, 1)), los(i + vec2(1, 1)), f.x), f.y); }
  // punkty druku co 1/8 mm: przy słabym druku wypadają całe plamy i brzegi kresek
  void druk(){
    vec2 c = floor(vE.xy * 80.);
    if (uMoc < .995) {
      float b = .5 * chm(c * vec2(.16, .09)) + .28 * chm(c * .42 + 7.) + .22 * los(c);
      if (b + .2 * smoothstep(.02, .0, vBrz) * (1. - uMoc) > .3 + uMoc * .62) discard;
    }
    if (uBraki > 0.) for (int i = 0; i < 4; i++) { float x = i == 0 ? -2.62 : i == 1 ? -.71 : i == 2 ? 1.18 : 3.05; if (abs(vE.x - x) < .085 * uBraki) discard; }
  }`
const etykieta = (): Etykieta => {
  const u: Record<string, THREE.IUniform> = { uMoc: { value: 1 }, uBraki: { value: 0 }, uLas: { value: new THREE.Vector4(0, 0, -9, 9) }, uProg: { value: 0.925 }, uTx: { value: null } }
  const mat = (kolor: string, rodzaj: 'papier' | 'kreski' | 'napis') => {
    const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: rodzaj === 'papier' ? 0.8 : 0.75, envMapIntensity: rodzaj === 'papier' ? 1 : 0.45 })
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vE; varying float vBrz; varying vec2 vTx;\nvoid main() {').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTx = uv;
        #ifdef USE_INSTANCING
          vE = (instanceMatrix * vec4(position, 1.)).xyz; vBrz = (.5 - abs(position.x)) * length(instanceMatrix[0].xyz);
        #else
          vE = position; vBrz = 1.;
        #endif`
      )
      const pocz = rodzaj === 'papier' ? '' : rodzaj === 'kreski' ? 'druk();' : 'if (texture2D(uTx, vTx).r < uProg) discard; druk();'
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', `varying vec2 vTx;${GLSL}\nvoid main() {\n${pocz}`)
        .replace(
          '#include <opaque_fragment>',
          `if (uLas.y > 0.) {
            float p = fwidth(vE.y); float h = max(uLas.y, p * 2.2);
            float l = (1. - smoothstep(h, h + p, abs(vE.y - uLas.x))) * step(uLas.z, vE.x) * step(vE.x, uLas.w);
            outgoingLight = mix(outgoingLight, ${rodzaj === 'papier' ? 'vec3(.92, .012, .008)' : 'vec3(.36, .004, .003)'}, l);
          }
          #include <opaque_fragment>`
        )
    }
    m.customProgramCacheKey = () => `kody411-${rodzaj}`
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
  const dodaj = <T extends THREE.Mesh>(m: T, z: number) => {
    m.position.z = z
    m.receiveShadow = true
    m.frustumCulled = false
    g.add(m)
    return m
  }
  // podkład: pas o krok etykiet wyższy niż etykieta i o 3 mm szerszy z każdej strony
  dodaj(new THREE.Mesh(new THREE.PlaneGeometry(ET[0] + 0.6, SKOK), new THREE.MeshStandardMaterial({ color: PODKLAD, roughness: 0.6 })), -0.02)
  dodaj(new THREE.Mesh(zaok(ET[0], ET[1], 0.16), mat('#FBFBF8', 'papier')), 0)
  const napis = dodaj(new THREE.Mesh(new THREE.PlaneGeometry(...ET), mat('#08090A', 'napis')), 0.006)
  const kreski = dodaj(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), mat('#08090A', 'kreski'), 34), 0)
  const pola = [-1, 1].map(() => dodaj(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#8FD3A4', toneMapped: false })), 0.004))
  return { g, u, kreski, napis, pola }
}

type Dodane = { et: Etykieta[]; las: { value: THREE.Vector4 } }
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  const et = Array.from({ length: 9 }, etykieta)
  for (const e of et) d.g.add(e.g)
  // linia skanera na etykiecie, która wystaje z drukarki: x = centymetr taśmy, y = pół grubości, z–w = odcinek w poprzek (cm od brzegu podkładu)
  const las = { value: new THREE.Vector4(0, 0, 0.5, 5) }
  const m = (d.wydruk as unknown as { matG: THREE.MeshStandardMaterial }).matG
  const przed = m.onBeforeCompile
  m.onBeforeCompile = (sh, r) => {
    przed.call(m, sh, r)
    sh.uniforms.uSkan = las
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uSkan;\nvoid main() {').replace(
      '#include <opaque_fragment>',
      `if (uSkan.y > 0.) {
        float sq = vMapUv.y * ${SKOK.toFixed(3)}; float sx = vMapUv.x * uSz; float sp = fwidth(sq); float sh = max(uSkan.y, sp * 1.6);
        float sl = (1. - smoothstep(sh, sh + sp, abs(sq - uSkan.x))) * step(uSkan.z, sx) * step(sx, uSkan.w);
        outgoingLight = mix(outgoingLight, mix(vec3(.36, .004, .003), vec3(.92, .012, .008), smoothstep(.1, .5, diffuseColor.r)), sl);
      }
      #include <opaque_fragment>`
    )
  }
  m.customProgramCacheKey = () => 'skaner-na-etykiecie-zt411'
  m.needsUpdate = true
  const n: Dodane = { et, las }
  const zeruj = () => {
    for (const e of et) e.g.visible = false
    las.value.y = 0
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}
const M4 = new THREE.Matrix4()
/** ustawia i-tą etykietę */
const kod = (d: Drukarka, i: number, s: Stan) => {
  const { poz = [0, 60, 0], sk = 1, grub = 0, grubT = grub * 1.5, moc = 1, wys = 0.008, las = null, lasX = [-4.75, 4.75], szer = KOD_W, braki = 0, pola = 0, tx = ['A12-04', 'R12'] } = s
  const e = dodane(d).et[i]
  e.g.visible = true
  e.g.position.set(...poz)
  e.g.scale.setScalar(sk)
  e.u.uMoc.value = moc
  e.u.uBraki.value = braki
  e.u.uTx.value = napisy(tx)
  e.u.uProg.value = grubT > 0.001 ? 0.85 * (1 - Math.min(0.98, grubT / ROZLEW)) : 0.925
  e.u.uLas.value.set(las ?? 0, las === null ? 0 : 0.035, ...lasX)
  for (let j = 0; j < 34; j++) {
    const w = KRESKI[2 * j] / MODULOW
    M4.makeScale(w * szer + 2 * grub, KOD_G - KOD_D + grub, wys)
    e.kreski.setMatrixAt(j, M4.setPosition((POCZ[2 * j] + w / 2 - 0.5) * szer, (KOD_G + KOD_D) / 2, 0))
  }
  e.kreski.instanceMatrix.needsUpdate = true
  e.kreski.castShadow = wys > 0.05
  e.pola.forEach((m, n) => {
    const z = n ? 1 : -1
    const ile = (ET[0] - szer) / 2
    m.visible = pola > 0.01
    m.scale.set(ile * pola, KOD_G - KOD_D, 1)
    m.position.x = z * (szer / 2 + (ile * pola) / 2)
    m.position.y = (KOD_G + KOD_D) / 2
  })
}

// ───────────────────────── kamera w kodzie ─────────────────────────

/** skala etykiety w ujęciach z bliska: najszersza przerwa ma wtedy 2,4 cm, więc mieści się w niej kamera */
const SKALA = 12
/** kamera w układzie etykiety (cm): pol 0 = patrzy wzdłuż kresek, tuż nad papierem; pol 90 = patrzy na etykietę z góry */
type Km = { t: number; x: number; y: number; z: number; pol: number; skr?: number; fov?: number }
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
/** parametr `gora` hasła: dół liter w wierszu y (px) kadru c, gdy drukarki nie ma w kadrze (kamera patrzy prosto) */
const wierszSlowa = (c: Kadr, y: number) => {
  const D = c.poz[2] + 36
  const h = D * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (1 - y / 540) - 1.1
  return c.poz[1] + (h * (c.poz[2] + (h > 0 ? -25 : 25))) / D
}

// ───────────────────────── przejścia ─────────────────────────

/** nowa scena odsłania się kreskami, które grubieją, aż zleją się w cały kadr */
const kreskami = (a: number, dl = 0.36) => (t: number) => {
  if (t >= a + dl) return null
  const N = 23
  const suma = KRESKI.slice(0, N).reduce((x, y) => x + y, 0)
  let x = 0
  let s = ''
  for (let i = 0; i < N; i++) {
    const w = (KRESKI[i] / suma) * 1920
    const o = 0.42 * dl * (((i * 7) % N) / N)
    const q = k(t, a + o, a + o + 0.56 * dl, Easing.bezier(0.45, 0, 0.9, 0.8)) * (w + 2)
    if (q > 0.6) s += `M${(x + w / 2 - q / 2).toFixed(1)} 0h${q.toFixed(1)}V1080h${(-q).toFixed(1)}Z`
    x += w
  }
  return s || 'M0 0Z'
}
/** linia skanera przebiega od y0 do y1 między a i b, poza tym jest zgaszona */
const przebieg = (t: number, a: number, b: number, y0 = KOD_G - 0.1, y1 = KOD_D + 0.12) => (t < a || t > b ? null : lerp(y0, y1, k(t, a, b, IO)))

const kody = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const F = H.z421 ? 1.12 : 1
  const SZ = SZER_W[H.w]
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const szum = (a: number) => B.dz('szum', a + 0.14, 0.5)
  /** środek etykiet w poprzek drukarki i pasek grzejny głowicy widziany od spodu */
  const XE = -1.6 + SZ / 2
  const PAS: V3 = [SPOD.cel[0] + W / 2, SPOD.cel[1], SPOD.cel[2]]

  // ═════ 1. Lot między kreskami, linia skanera; z góry widać kod; etykieta w drukarce; NIE CZYTA ═════
  const DR = T(1, 'zebra') - 0.12
  const CZ = T(1, 'zt') + 0.14
  const K1: Km[] = [
    { t: -0.3, x: PRZERWA, y: -1.95, z: 0.5, pol: 20, fov: 62 },
    { t: 0.35, x: PRZERWA, y: -1.4, z: 0.2, pol: 10, fov: 62 },
    { t: 0.8, x: PRZERWA, y: -0.95, z: 0.26, pol: 16, fov: 60 },
    { t: 1.1, x: PRZERWA, y: -0.8, z: 1.6, pol: 56, fov: 44 },
    { t: 1.55, x: 0, y: -0.15, z: 11.8, pol: 89, fov: 28 },
    { t: DR, x: 0, y: -0.15, z: 12.6, pol: 90, fov: 28 },
    { t: DR + 0.4, x: 0, y: -0.1, z: 12.2, pol: 90, fov: 28 },
  ]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      duzy(d, { wys: lerp(0.24, 0.008, k(t, 0.95, 1.5, IO)), grub: 0.006, las: przebieg(t, 0.12, 0.92) ?? przebieg(t, 1.3, DR + 0.3) })
      const c = wKodzie(t, K1)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 18 }) }
    },
  })
  B.dz('prad', 0.2, 0.35)
  B.dz('szum', 1.2, 0.5)
  const PD = 2 * SKOK + 4.6 // pierwsza etykieta wystaje cała
  /** środek kodu n-tej etykiety na taśmie (cm taśmy) */
  const kodQ = (n: number) => n * SKOK + 2.27
  const k1: Kl[] = [
    { t: DR - 0.05, az: 16, el: 40, d: 21 * F, cel: [XE, 14.6, 22.6], fov: 28 },
    { t: CZ, az: 9, el: 14, d: 62 * F, cel: [XE + 0.6, 16, 12], fov: 28 },
    { t: CZ + 0.34, az: 4, el: 5, d: 112 * F, cel: [W / 2, 23.4, 0], fov: 28 },
    { t: s2 + 0.3, az: -1, el: 5, d: 109 * F, cel: [W / 2, 23.4, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'NIE CZYTA', ref: lot(CZ + 0.6, k1, { dryf: 0 }), szer: 0.78 })
  const p1 = (czerw: boolean) => (d: Drukarka, t: number) => {
    panel(d, OK)
    d.pokaz(DOM)
    d.etykiety({ posuw: PD, wystaje: 4.6, druk: 'druk', ugiecie: 0.7 })
    const q = lerp(0.6, -0.6, 0.5 - 0.5 * Math.cos((t - DR) * 7))
    dodane(d).las.value.set(kodQ(2) + q, t > DR + 0.1 ? 0.035 : 0, 0.4, SZ - 0.4)
    const c = lot(t, k1)
    if (czerw) s1(d, c, oknoSlowa(t, CZ + 0.32, s2 - 0.05), '#FFFFFF', { dy: -0.9 * (1 - k(t, CZ + 0.32, CZ + 0.58, OUT)) })
    return { kadr: c, ust: czerw ? zalane(CZERW, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: DR - 0.05, sc: kreskami(DR - 0.05, 0.3), poza: p1(false) })
  B.ujecie({ od: CZ, sc: kreskami(CZ, 0.3), poza: p1(true) })
  szum(DR - 0.05)
  B.dz('uderzenie', CZ + 0.32, 1)

  // ═════ 2. Za ciemno: kreski puchną, aż zamkną przejście; litery się zalewają ═════
  const gru = T(2, 'grube')
  const lit = T(2, 'litery')
  const zal = T(2, 'zalane')
  const cie = T(2, 'druk') - 0.06
  const bli = T(2, 'bliska')
  const K2: Km[] = [
    { t: s2 - 0.1, x: 0, y: -0.1, z: 12.8, pol: 90, fov: 28 },
    { t: s2 + 0.4, x: 0, y: -0.2, z: 11.6, pol: 88, fov: 28 },
    { t: bli + 0.25, x: PRZERWA, y: -1.2, z: 0.9, pol: 42, fov: 50 },
    { t: gru - 0.2, x: PRZERWA, y: -1.15, z: 0.17, pol: 9, fov: 62 },
    { t: lit + 0.2, x: PRZERWA, y: -0.55, z: 0.16, pol: 7, fov: 62 },
  ]
  B.ujecie({
    od: s2 - 0.04,
    sc: kreskami(s2 - 0.04),
    poza: (d, t) => {
      const g = lerp(0.004, 0.02, k(t, bli, gru - 0.2, IO)) + 0.066 * k(t, gru - 0.06, lit - 0.04, IN)
      duzy(d, { wys: lerp(0.008, 0.26, k(t, bli - 0.15, bli + 0.4, IO)), grub: g })
      const c = wKodzie(t, K2)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 18 }) }
    },
  })
  B.napis('grube kreski', gru - 0.06, lit - 0.14)
  szum(s2 - 0.04)
  B.dz('szum', bli + 0.1, 0.5)
  B.dz('prasa', gru + 0.2, 0.8)
  const KL: Km[] = [
    { t: lit - 0.2, x: -2.9, y: 1.1, z: 3.6, pol: 72, fov: 28 },
    { t: cie + 0.3, x: -1.9, y: 1.4, z: 4.2, pol: 80, fov: 28 },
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

  /** wielkie słowo nad etykietą, po której przebiega linia skanera i nic nie odczytuje */
  const slowo = (a: number, b: number, tx: string, tlo: string, kol: string, stan: (t: number) => Stan) => {
    const K: Km[] = [
      { t: a, x: 0, y: 1.85, z: 16.6, pol: 90 },
      { t: b, x: 0, y: 1.75, z: 17.6, pol: 90 },
    ]
    const ref = wKodzie(lerp(a, b, 0.5), K)
    const h = haslo({ tx, ref, szer: 0.74, maxH: 60, gora: wierszSlowa(ref, 392) })
    B.ujecie({
      od: a,
      sc: kreskami(a, 0.28),
      poza: (d, t) => {
        duzy(d, { las: przebieg(t, a + 0.5, b - 0.15), ...stan(t) })
        const c = wKodzie(t, K)
        h(d, c, oknoSlowa(t, a + 0.3, b - 0.02), kol, { dy: -5 * (1 - k(t, a + 0.3, a + 0.56, OUT)) })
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
  const KOS = T(4, 'menu') - 0.14
  const K3: Km[] = [
    { t: s3 - 0.1, x: -3.4, y: -1.5, z: 1.1, pol: 52, skr: 8, fov: 34 },
    { t: pos + 0.3, x: -1.8, y: -1.6, z: 1.25, pol: 50, skr: 2, fov: 34 },
    { t: jas + 0.3, x: 0.4, y: -1.4, z: 0.95, pol: 56, skr: -6, fov: 34 },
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
  slowo(jas, KOS, 'ZA JASNO', JASNE, TUSZ, (t) => ({ moc: lerp(0.5, 0.42, k(t, jas, KOS)) }))

  /** taśma moich etykiet: i-ta stoi i kroków nad pierwszą; p = ile kroków już zjechało */
  const tasma = (d: Drukarka, x: number, y: number, sk: number, p: number, stan: (i: number) => Stan) => {
    for (let j = 0; j < 8; j++) {
      const i = Math.floor(p) - 3 + j
      kod(d, j, { poz: [x, y + (i - p) * SKOK * sk, 0], sk, ...stan(i) })
    }
  }
  const naEkranie = (c: Kadr): Kadr => {
    const b = wBok(c, -0.16)
    return { ...b, poz: b.poz.map((v, i) => b.cel[i] + (v - b.cel[i]) * 1.1) as V3, dy: 0.085 }
  }
  const obok = (stan: (d: Drukarka, t: number) => void, sc: (t: number) => string | null) => {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.sc = sc
    u.poza = (d, t) => {
      const r = p0(d, t)
      stan(d, t)
      return { kadr: naEkranie(r.kadr), ust: r.ust }
    }
  }
  const X_OBOK = 23
  /** środek ekranu w kadrze: napisy stoją nad ekranem, nie nad etykietami */
  const NAD = 690
  const nadEkranem = () => void (B.L[B.L.length - 1].x = NAD)
  const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.1)
  const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length

  // ═════ 4–5. Menu › Print › Print Quality › Darkness; liczba krokami w dół, po każdym kroku wychodzi nowa etykieta ═════
  const men = T(4, 'menu')
  const pri = T(4, 'druk')
  const jak = T(4, 'jakość')
  const dar = T(4, 'zaczernienie')
  const zmi = T(4, 'zmieniaj')
  const wyd = T(4, 'wydrukuj')
  const naj = T(5, 'najniższą')
  const cza = T(5, 'czarne') - 0.2
  const KK = [zmi, zmi + 0.62, wyd - 0.2, wyd + 0.5, naj, naj + 0.34, naj + 0.68, T(5, 'której') + 0.08]
  const V = [26, 24, 22, 20, 18, 16, 14, 12, 14]
  // jak wygląda druk przy danej wartości
  const druk = (v: number): Stan => ({ grub: v > 14 ? 0.0028 * (v - 14) : 0, grubT: v > 14 ? 0.0045 * (v - 14) : 0, moc: v < 14 ? 0.5 : 1 })
  const MENU = KOS
  const P: Plansza[] = [
    { od: MENU, e: { e: 'home', stan: 'idle' }, tr: men + 0.06, traf: true, r: R_EK(790) },
    { od: men + 0.34, e: { e: 'druk' }, tr: jak, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
    { od: jak + 0.28, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '26.0' }) }, tr: dar, traf: 1, r: R_LISTA(1) },
    { od: dar + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: V[ktory(t, KK)], min: 0, max: 30, d: 1, traf: nac(t, KK) ? (t > KK[7] - 0.1 ? 1 : -1) : undefined }) },
  ]
  lotMenu(B, P, cza + 0.4)
  obok((d, t) => {
    const p = KK.reduce((s, a) => s + k(t, a + 0.1, a + 0.36, IO), 0)
    tasma(d, X_OBOK, 60, 1.75, p, (i) => druk(V[Math.max(0, Math.min(8, i))]))
  }, kreskami(MENU, 0.3))
  szum(MENU)
  B.sciezka([['Menu', MENU + 0.1], ['Print', pri - 0.06], ['Print Quality', jak - 0.06], ['Darkness', dar - 0.06]], zmi - 0.2)
  nadEkranem()
  B.napis('po trochu', T(4, 'po') - 0.1, T(4, 'po', 2) - 0.14, { x: NAD })
  B.napis('po każdej zmianie etykieta', T(4, 'po', 2) - 0.04, s5 - 0.06, { x: NAD })
  B.napis('najniższa liczba', naj - 0.06, cza - 0.06, { x: NAD })
  for (const a of KK) {
    B.dz('klik', a, 0.6)
    B.dz('wysun', a + 0.22, 0.35)
  }
  const K5: Km[] = [
    { t: cza - 0.1, x: PRZERWA, y: -1.75, z: 0.5, pol: 22, fov: 58 },
    { t: cza + 0.5, x: PRZERWA, y: -1.35, z: 0.2, pol: 10, fov: 62 },
    { t: s6 - 0.45, x: PRZERWA, y: -0.95, z: 0.7, pol: 32, fov: 54 },
    { t: s6 + 0.3, x: PRZERWA, y: -0.7, z: 2.2, pol: 62, fov: 44 },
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
    { t: s6 - 0.1, x: -1.2, y: -2.6, z: 6.4, pol: 66, skr: 10, fov: 30 },
    { t: zwo, x: -0.4, y: -2.4, z: 7.2, pol: 68, skr: 4, fov: 30 },
    { t: PS + 0.4, x: 0.6, y: -1.2, z: 8.4, pol: 76, skr: -4, fov: 30 },
  ]
  B.ujecie({
    od: s6 - 0.04,
    sc: kreskami(s6 - 0.04),
    poza: (d, t) => {
      tylkoPustka(d)
      const ostre = k(t, zwo + 0.2, zwo + 0.9, IO)
      tasma(d, 0, 60, SKALA, droga(t) + 3, () => ({ moc: lerp(0.62, 1, ostre) }))
      const c = wKodzie(t, K6)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 60 }) }
    },
  })
  B.napis('nieostry druk', T(6, 'nieostro') - 0.1, zwo - 0.14)
  B.napis('wolniejszy druk', zwo - 0.02, PS - 0.08)
  szum(s6 - 0.04)
  B.dz('druk', s6, 0.5, { dl: zwo + 0.4 - s6 })
  B.dz('prasa', zwo + 0.5, 0.5)
  const VK = [0, 1, 2].map((i) => spi + 0.5 + i * 0.22)
  const PV = [6, 5, 4, 3]
  lotMenu(
    B,
    [
      { od: PS, e: { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '14.0' }) }, tr: spi, traf: 2, r: R_LISTA(2) },
      { od: spi + 0.24, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: PV[ktory(t, VK)], min: 2, max: 6, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
    ],
    s7 + 0.4
  )
  obok((d, t) => tasma(d, X_OBOK, 60, 1.75, 0.45 * (t - PS) + 0.9 * (1 - Math.exp(-(t - PS) / 0.6)), () => ({})), kreskami(PS, 0.3))
  szum(PS)
  B.sciezka([['Print Quality', PS + 0.1], ['Print Speed', spi - 0.1]], s7 - 0.1)
  nadEkranem()
  for (const a of VK) B.dz('klik', a, 0.6)

  // ═════ 7. Puste miejsce po bokach kodu ═════
  const pus = T(7, 'puste')
  const pon = T(7, 'ponad')
  const kaz = T(7, 'każdej')
  const K7: Km[] = [
    { t: s7 - 0.1, x: -2.6, y: -0.6, z: 7.6, pol: 78, skr: 6 },
    { t: pus + 0.3, x: -0.5, y: 0.35, z: 12.6, pol: 88, skr: 1 },
    { t: pon, x: 0, y: 0.45, z: 13.2, pol: 90 },
    { t: s8 + 0.3, x: 0, y: 0.42, z: 12.8, pol: 90 },
  ]
  const szer7 = (t: number) => lerp(9.86, KOD_W, k(t, pus - 0.06, pus + 0.4, Easing.bezier(0.3, 0, 0.15, 1)))
  const ZI = T(8, 'pika') + 0.14
  B.ujecie({
    od: s7 - 0.04,
    sc: kreskami(s7 - 0.04),
    poza: (d, t) => {
      const sc8 = T(8, 'skaner') - 0.14
      duzy(d, { szer: szer7(t) + 0.04 * drga(t, pus + 0.36, 6, 6), pola: k(t, pus + 0.1, pus + 0.55, OUT) * (1 - k(t, s8 - 0.2, s8 + 0.05, IO)), las: przebieg(t, s7 + 0.16, pus - 0.12) ?? przebieg(t, sc8, ZI + 0.4), lasX: t < pus ? [-5, 5] : undefined })
      const c = wKodzie(t, K7)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 70 }) }
    },
  })
  const bokKodu = (zn: number): V3 => [((zn * (KOD_W + ET[0])) / 4) * SKALA, 60 - 0.7 * SKALA, 0]
  B.napis('puste miejsce', pus - 0.02, pon - 0.12)
  B.podpis('ponad 3 mm', bokKodu(-1), pon - 0.04, s8 - 0.1, 240, 220)
  B.podpis('ponad 3 mm', bokKodu(1), kaz - 0.04, s8 - 0.1, -240, 220)
  szum(s7 - 0.04)
  B.dz('prad', s7 + 0.3, 0.3)
  B.dz('wysun', pus + 0.1, 0.8)
  B.dz('klik', pus + 0.4, 0.7)

  // ═════ 8. Pisk skanera, zieleń, GOTOWE ═════
  const PIK = T(8, 'pika') + 0.04
  const k8: Kl[] = [
    { t: ZI - 0.1, az: 12, el: 8, d: 92 * F, cel: [W / 2, 20, 4], fov: 28 },
    { t: ZI + 0.36, az: 5, el: 5, d: 112 * F, cel: [W / 2, 23.4, 0], fov: 28 },
    { t: s9 + 0.3, az: 1, el: 5, d: 109 * F, cel: [W / 2, 23.4, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(ZI + 0.6, k8, { dryf: 0 }), szer: 0.74 })
  B.ujecie({
    od: ZI,
    sc: kreskami(ZI, 0.28),
    poza: (d, t) => {
      panel(d, OK)
      d.pokaz(DOM)
      const p = bieg(t, ZI, s9, 11)
      d.etykiety({ posuw: PD + p, wystaje: Math.min(14, 4.6 + p), druk: 'druk', ugiecie: 0.8 })
      const c = lot(t, k8)
      s8w(d, c, oknoSlowa(t, ZI + 0.3, s9 - 0.03), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI + 0.3, ZI + 0.54, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.dz('skaner', PIK, 0.65)
  B.dz('uderzenie', ZI + 0.3, 0.9)
  B.dz('druk', ZI + 0.1, 0.35, { dl: s9 - ZI - 0.2 })

  // ═════ 9. Kod dalej się nie skanuje: białe przerwy w druku, zużyta głowica ═════
  const glo = T(9, 'głowica')
  const zgl = T(9, 'zgłoś')
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  const K9: Km[] = [
    { t: s9 - 0.1, x: 0.6, y: -0.9, z: 7.2, pol: 74, skr: 5 },
    { t: glo + 0.3, x: -0.5, y: -0.6, z: 8.6, pol: 82, skr: -3 },
  ]
  B.ujecie({
    od: s9 - 0.05,
    sc: kreskami(s9 - 0.05),
    poza: (d, t) => {
      duzy(d, { braki: 1, moc: 0.8, las: przebieg(t, s9 + 0.28, s9 + 0.78) ?? przebieg(t, s9 + 0.9, s9 + 1.4) })
      const c = wKodzie(t, K9)
      return { kadr: c, ust: swiatlo(c, TLO, { cienR: 60 }) }
    },
  })
  szum(s9 - 0.05)
  B.dz('prad', s9 + 0.4, 0.3)
  B.dz('prad', s9 + 1.0, 0.3)
  const kG: Kl[] = [
    { t: glo - 0.2, az: SPOD.az + 8, el: SPOD.el + 2, d: 30 * F, cel: PAS, fov: 28 },
    { t: zgl + 0.3, az: SPOD.az - 10, el: SPOD.el - 2, d: 22 * F, cel: PAS, fov: 28 },
  ]
  B.ujecie({
    od: glo - 0.14,
    sc: kreskami(glo - 0.14),
    poza: (d, t) => {
      samaGlowica(d)
      return { kadr: lot(t, kG), ust: jasno({ podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
    },
  })
  B.napis('głowica może być zużyta', glo + 0.1, zgl - 0.14)
  szum(glo - 0.14)
  scenaKoncowa(B, { ...q, p: PAS })
  return q
}

export const Zt411KodySieNieSkanuja = utworzFilm('ZT411', kody)
export const Zt421KodySieNieSkanuja = utworzFilm('ZT421', kody)
