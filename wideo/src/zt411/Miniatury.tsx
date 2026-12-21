import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { lerp } from '../hc100/wspolne'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { CZERWONY, ET_X, GL_OS, KAL_W, KAL_X, POKR_X, SKOK, ZLACZA, Wstega, tor, type Drukarka, type Wersja } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'
import { przesunTasme, samaGlowica, tylkoPustka, wBok } from './Zestaw'

// Podkłady do miniatur YouTube serii ZT411/ZT421: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje pusta na napis. Wzór: zt231/Miniatury.tsx.
// Części, których model nie ma w zwykłym zestawie (klej na ostrzu, żar paska, etykieta nawinięta na wałek, własne nadruki),
// są tu odtworzone tak samo jak w plikach tematów (Gilotyna, Goraco, Zaciecie, CoDruga, Kody, Linie), bez zmian w tych plikach.

const orb = (cel: V3, d: number, az: number, el: number, fov = 24): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const swiatlo = (cel: V3, r: number, klucz: V3 = [12, 40, 34], sila = 1.7) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: sila, niebo: 0.85, otoczenie: 0.6 })

/** sam mechanizm: bez obudowy, ścianki, rolki etykiet i taśmy barwiącej */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = false
  for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
}
/** mechanizm na ściance komory */
const naSciance = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.rolka.visible = d.wieszak.visible = false
}

// ───────────────────────── żar paska grzejnego (jak w Goraco.tsx) ─────────────────────────

const ZAR = new WeakMap<Drukarka, { zar: THREE.ShaderMaterial; g: THREE.Group }>()
const zar = (d: Drukarka, q: number) => {
  let z = ZAR.get(d)
  if (!z) {
    const m = new THREE.ShaderMaterial({
      uniforms: { q: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float q; varying vec2 vU;
        void main(){ float h = q * 1.3 - abs(vU.y - .5) * 1.5; float p = fwidth(h) + .004;
          vec3 c = vec3(.19, .026, .008);
          c = mix(c, vec3(.5, .05, .012), smoothstep(.38 - p, .38 + p, h));
          c = mix(c, vec3(.86, .2, .014), smoothstep(.62 - p, .62 + p, h));
          c = mix(c, vec3(1., .54, .04), smoothstep(.9 - p, .9 + p, h));
          gl_FragColor = vec4(c, smoothstep(.14 - p, .14 + p, h)); }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    })
    const g = new THREE.Group()
    g.position.set(0, -GL_OS[1], -GL_OS[0])
    for (const [z0, y0, z1, y1, v0, v1] of [[20.2, 17.0, 19.3, 16.9, 0, 0.5], [19.3, 16.9, 18.2, 17.02, 0.5, 1]]) {
      const geo = new THREE.BufferGeometry()
      const e = 0.03
      geo.setAttribute('position', new THREE.Float32BufferAttribute([-2.1, y0 - e, z0, 10.3 + d.W, y0 - e, z0, -2.1, y1 - e, z1, 10.3 + d.W, y1 - e, z1], 3))
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
      geo.setIndex([0, 2, 1, 1, 2, 3])
      const s = new THREE.Mesh(geo, m)
      s.renderOrder = 3
      g.add(s)
    }
    d.glowica.add(g)
    g.visible = false
    d.poZeruj.push(() => (g.visible = false))
    z = { zar: m, g }
    ZAR.set(d, z)
  }
  z.g.visible = q > 0.05
  z.zar.uniforms.q.value = q
}

// ───────────────────────── klej na ostrzu gilotyny (jak w Gilotyna.tsx) ─────────────────────────

const geoNoza = (W: number) => {
  const x0 = -3.3
  const x1 = 12.0 + W
  const XL = x0 + 0.6
  const XP = x1 - 0.6
  const XS = (x0 + x1) / 2
  return { XL, XP, kr: (x: number) => (0.35 * Math.abs(x - XS)) / (XS - XL) }
}
const KLEJ = new WeakMap<Drukarka, THREE.Mesh>()
const klej = (d: Drukarka) => {
  let m = KLEJ.get(d)
  if (!m) {
    const G = geoNoza(d.W)
    const noz = d.gilotyna.children.filter((c) => (c as THREE.Group).isGroup)[0] as THREE.Group
    const N_WAR = 140
    const N_PRZ = 14
    const g = new THREE.BufferGeometry()
    const P: number[] = []
    const UV: number[] = []
    const I: number[] = []
    for (let i = 0; i <= N_WAR; i++) {
      const x = lerp(G.XL, G.XP, i / N_WAR)
      for (let j = 0; j <= N_PRZ; j++) {
        const q = j / N_PRZ
        P.push(x, G.kr(x) + 0.04 + 0.62 * q, 0.128 + 0.05 * Math.sin(Math.PI * q))
        UV.push(i / N_WAR, q)
      }
      if (i < N_WAR)
        for (let j = 0; j < N_PRZ; j++) {
          const a = i * (N_PRZ + 1) + j
          const b = a + N_PRZ + 1
          I.push(a, b, a + 1, a + 1, b, b + 1)
        }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2))
    g.setIndex(I)
    g.computeVertexNormals()
    const kk = plotno(2048, 128)
    const c = kk.getContext('2d')!
    let l = 29
    const los = () => (l = (l * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 230; i++) {
      const x = (Math.floor(los() * 9) + 0.5 + 0.55 * (los() - 0.5)) * (2048 / 9)
      const y = 128 * (0.12 + 0.62 * los() ** 1.8)
      const r = 6 + 26 * los() ** 2
      const gr = c.createRadialGradient(x, y, 0, x, y, r)
      const a = 0.3 + 0.45 * los()
      gr.addColorStop(0, `rgba(176,146,92,${a})`)
      gr.addColorStop(0.65, `rgba(176,146,92,${a * 0.55})`)
      gr.addColorStop(1, 'rgba(176,146,92,0)')
      c.fillStyle = gr
      c.save()
      c.translate(x, y)
      c.scale(2.4, 1)
      c.translate(-x, -y)
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
      c.restore()
    }
    m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tekstura(kk), transparent: true, roughness: 0.75, depthWrite: false }))
    m.renderOrder = 2
    noz.add(m)
    const s = m
    d.poZeruj.push(() => (s.visible = false))
    KLEJ.set(d, m)
  }
  m.visible = true
}

const OSL = new WeakMap<Drukarka, THREE.Group>()
/** zdejmuje osłonę gilotyny (druga grupa modułu), żeby było widać ostrze */
const bezOslony = (d: Drukarka) => {
  let o = OSL.get(d)
  if (!o) {
    o = d.gilotyna.children.filter((c) => (c as THREE.Group).isGroup)[1] as THREE.Group
    OSL.set(d, o)
    const q = o
    d.poZeruj.push(() => (q.visible = true))
  }
  o.visible = false
}

// ───────────────────────── etykieta nawinięta na wałek (jak w Zaciecie.tsx) ─────────────────────────

const R0 = 0.79
const P4 = 0.055 / (4 * Math.PI)
const dlZw = (a: number) => R0 * a + P4 * a * a
const katZw = (s: number) => (-R0 + Math.sqrt(R0 * R0 + 4 * P4 * s)) / (2 * P4)
const SCHODZI = -0.5
const ZWOJE = 5 * Math.PI
const nawinieta = (d: Drukarka, w: number, szer: number) => {
  const [, WY, WZ] = d.WALEK
  const L = dlZw(w)
  const r1 = R0 + 2 * P4 * w
  const [cz, cy] = [WZ + r1 * Math.sin(SCHODZI), WY + r1 * Math.cos(SCHODZI)]
  const pkt = (s: number): [number, number] => {
    if (s < L) {
      const a = katZw(Math.max(-0.5, s))
      const kat = SCHODZI - w + a
      const r = R0 + 2 * P4 * a
      return [WZ + r * Math.sin(kat), WY + r * Math.cos(kat)]
    }
    const u = s - L
    return [cz + u * Math.cos(SCHODZI), cy - u * Math.sin(SCHODZI) - 0.018 * u * u]
  }
  d.walek.rotation.x = SCHODZI + ZWOJE - w
  d.tasmy[0].ustaw(0, dlZw(ZWOJE) + 1.5, pkt, ET_X, 2.2, 'druk', szer)
}
const RAMA = new WeakMap<Drukarka, THREE.Object3D[]>()
/** chowa ramę z łożyskiem po stronie drzwi, żeby z boku było widać wałek i etykietę */
const bezRamy = (d: Drukarka) => {
  let r = RAMA.get(d)
  if (!r) {
    r = d.mech.children.filter((m) => {
      if (!(m instanceof THREE.Mesh)) return false
      m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!
      return b.min.x > 10.95 + d.W && b.max.x < 12.1 + d.W && b.max.z > 18
    })
    RAMA.set(d, r)
    const s = r
    d.poZeruj.push(() => s.forEach((m) => (m.visible = true)))
  }
  r.forEach((m) => (m.visible = false))
}

// ───────────────────────── własne nadruki na etykietach (jak w CoDruga.tsx i Linie.tsx) ─────────────────────────

const PXCM = 120
const PAPIER = '#FBFBF8'
const PODKLAD = '#E7D9B4'
const GL = -1.4
const kreskiKodu = (n: number) => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < n; i++) w.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  return w
}
const KR49 = kreskiKodu(49)
const kod = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const j = w / KR49.reduce((a, b) => a + b, 0)
  KR49.forEach((q, i) => {
    if (i % 2 === 0) c.fillRect(x, y, q * j, h)
    x += q * j
  })
}
const nadrukCoDruga = (c: CanvasRenderingContext2D, s: number, W: number) => {
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  const f = (w: number, r: number) => `${w} ${r * s}px InterHC, Inter, Arial, sans-serif`
  const x = 0.55 * s
  const sz = W - 2 * x
  c.font = f(800, 0.62)
  c.fillText('A12-04', x, 1.1 * s)
  c.font = f(550, 0.3)
  c.fillText('Magazyn 2  ·  regał 12', x, 1.62 * s)
  c.fillRect(x, 1.92 * s, sz, 0.045 * s)
  kod(c, x, 2.25 * s, sz, 1.75 * s)
  c.font = f(550, 0.32)
  c.textAlign = 'center'
  c.fillText('0411 2231 0098', W / 2, 4.5 * s)
  c.textAlign = 'left'
}
/** taśma, na której co druga etykieta jest pusta */
const CO_DRUGA = new WeakMap<Drukarka, Wstega>()
const tasmaCoDruga = (d: Drukarka): Wstega => {
  const jest = CO_DRUGA.get(d)
  if (jest) return jest
  const R: (number | null)[] = [0, null]
  const W = Math.round(d.SZ * PXCM)
  const H = SKOK * PXCM
  const q = plotno(W, H * R.length)
  const c = q.getContext('2d')!
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, W, H * R.length)
  R.forEach((_, i) => {
    c.save()
    c.shadowColor = 'rgba(70,50,10,.45)'
    c.shadowBlur = 4
    c.fillStyle = PAPIER
    c.beginPath()
    c.roundRect(0.2 * PXCM, i * H + 0.15 * PXCM, W - 0.4 * PXCM, H - 0.3 * PXCM, 0.16 * PXCM)
    c.fill()
    c.restore()
  })
  for (let i = -1; i <= R.length; i++) {
    const v = R[(i + R.length) % R.length]
    if (v === null) continue
    c.save()
    c.translate(0, (R.length - 1 - i) * H - v * PXCM)
    nadrukCoDruga(c, PXCM, W)
    c.restore()
  }
  const gora = tekstura(q, true)
  gora.repeat.set(1, 1 / R.length)
  const p = plotno(W, H)
  const cp = p.getContext('2d')!
  cp.fillStyle = PODKLAD
  cp.fillRect(0, 0, W, H)
  const spod = tekstura(p, true)
  const t = new Wstega(() => [gora, spod], 160, 6)
  d.g.add(t.g)
  d.poZeruj.push(() => (t.g.visible = false))
  CO_DRUGA.set(d, t)
  return t
}
/** etykieta z czarnym pasem i belką: biała linia jest na niej widoczna od razu */
const LINIE = new WeakMap<Drukarka, THREE.Texture>()
const etykietaLinie = (d: Drukarka) => {
  const jest = LINIE.get(d)
  if (jest) return jest
  const szer = d.SZ
  const SK = 150
  const [W, HH] = [szer * SK, SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = PAPIER
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  c.fillStyle = '#15171A'
  const L = m + 0.35 * SK
  const R = W - L
  c.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
  c.fillStyle = PAPIER
  const czc = (f: number) => `800 ${f}px InterHC, Inter, Arial, sans-serif`
  c.font = czc(100)
  const wolne = R - L - 0.56 * SK - 0.45 * SK
  const f = Math.min(0.78 * SK, (100 * wolne) / (c.measureText('PALETA 0417').width + c.measureText('A12').width))
  const yb = 1.175 * SK + 0.36 * f
  c.font = czc(f)
  c.fillText('PALETA 0417', L + 0.28 * SK, yb)
  c.textAlign = 'right'
  c.fillText('A12', R - 0.28 * SK, yb)
  c.fillStyle = '#15171A'
  const KR = kreskiKodu(szer > 8 ? 127 : 67)
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) c.fillRect(u, 2.2 * SK, g * j, 1.85 * SK)
    u += g * j
  })
  c.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  const t = tekstura(kn, true)
  LINIE.set(d, t)
  return t
}
/** etykieta RFID z samym nadrukiem VOID (drukarka nie zapisała chipa), jak w zt231/Rfid.tsx */
const VOIDT = new WeakMap<Drukarka, THREE.Texture>()
const etykietaVoid = (d: Drukarka) => {
  const jest = VOIDT.get(d)
  if (jest) return jest
  const SK = 150
  const [W, HH] = [d.SZ * SK, SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = PODKLAD
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = PAPIER
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  c.fillStyle = '#15171A'
  c.textAlign = 'center'
  c.font = '800 100px InterHC, Inter, Arial, sans-serif'
  const f = Math.min(0.62 * HH, (100 * 0.7 * (W - 2 * m)) / c.measureText('VOID').width)
  c.font = `800 ${f}px InterHC, Inter, Arial, sans-serif`
  const mm = c.measureText('VOID')
  c.fillText('VOID', W / 2, HH / 2 + (mm.actualBoundingBoxAscent - mm.actualBoundingBoxDescent) / 2)
  const t = tekstura(kn, true)
  VOIDT.set(d, t)
  return t
}
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}

// ───────────────────────── pojedyncza etykieta z kodem (jak w Kody.tsx) ─────────────────────────

const ET: [number, number] = [10, 5.1]
const KOD_W = 8.5
const KOD_D = -1.3
const KOD_G = 0.6
const KR67 = kreskiKodu(67)
const MODULOW = KR67.reduce((a, b) => a + b, 0)
const POCZ = KR67.map((_, i) => KR67.slice(0, i).reduce((a, b) => a + b, 0) / MODULOW)
const ROZLEW = 0.12
let NAPISY: THREE.Texture | null = null
const napisy = () => {
  if (NAPISY) return NAPISY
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
    rys('A12-04', 0.6 * SK, 1.22 * SK)
    c.textAlign = 'right'
    rys('R12', (ET[0] - 0.6) * SK, 1.22 * SK)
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
  NAPISY = t
  return t
}
const GLSL = `
  uniform float uMoc; uniform float uBraki; uniform vec4 uLas; uniform float uProg; uniform sampler2D uTx;
  varying vec3 vE; varying float vBrz;
  float los(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float chm(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(los(i), los(i + vec2(1, 0)), f.x), mix(los(i + vec2(0, 1)), los(i + vec2(1, 1)), f.x), f.y); }
  void druk(){
    vec2 c = floor(vE.xy * 80.);
    if (uMoc < .995) {
      float b = .5 * chm(c * vec2(.16, .09)) + .28 * chm(c * .42 + 7.) + .22 * los(c);
      if (b + .2 * smoothstep(.02, .0, vBrz) * (1. - uMoc) > .3 + uMoc * .62) discard;
    }
    if (uBraki > 0.) for (int i = 0; i < 4; i++) { float x = i == 0 ? -2.62 : i == 1 ? -.71 : i == 2 ? 1.18 : 3.05; if (abs(vE.x - x) < .085 * uBraki) discard; }
  }`
type Etykieta = { g: THREE.Group; u: Record<string, THREE.IUniform>; kreski: THREE.InstancedMesh }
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
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec2 vTx;${GLSL}\nvoid main() {\n${pocz}`).replace(
        '#include <opaque_fragment>',
        `if (uLas.y > 0.) {
            float p = fwidth(vE.y); float h = max(uLas.y, p * 2.2);
            float l = (1. - smoothstep(h, h + p, abs(vE.y - uLas.x))) * step(uLas.z, vE.x) * step(vE.x, uLas.w);
            outgoingLight = mix(outgoingLight, ${rodzaj === 'papier' ? 'vec3(.92, .012, .008)' : 'vec3(.36, .004, .003)'}, l);
          }
          #include <opaque_fragment>`
      )
    }
    m.customProgramCacheKey = () => `min411-kody-${rodzaj}`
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
  dodaj(new THREE.Mesh(new THREE.PlaneGeometry(ET[0] + 0.6, SKOK), new THREE.MeshStandardMaterial({ color: PODKLAD, roughness: 0.6 })), -0.02)
  dodaj(new THREE.Mesh(zaok(ET[0], ET[1], 0.16), mat('#FBFBF8', 'papier')), 0)
  dodaj(new THREE.Mesh(new THREE.PlaneGeometry(...ET), mat('#08090A', 'napis')), 0.006)
  const kreski = dodaj(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), mat('#08090A', 'kreski'), 34), 0)
  return { g, u, kreski }
}
const KODY = new WeakMap<Drukarka, Etykieta>()
const M4 = new THREE.Matrix4()
type StanKodu = { poz: V3; rot: V3; grub?: number; moc?: number; las?: number | null; braki?: number }
const etykietaZKodem = (d: Drukarka, s: StanKodu) => {
  let e = KODY.get(d)
  if (!e) {
    e = etykieta()
    d.g.add(e.g)
    const q = e
    d.poZeruj.push(() => (q.g.visible = false))
    KODY.set(d, e)
  }
  const { grub = 0, moc = 1, las = null, braki = 0 } = s
  const grubT = grub * 1.5
  e.g.visible = true
  e.g.position.set(...s.poz)
  e.g.rotation.set(...s.rot)
  e.u.uMoc.value = moc
  e.u.uBraki.value = braki
  e.u.uTx.value = napisy()
  e.u.uProg.value = grubT > 0.001 ? 0.85 * (1 - Math.min(0.98, grubT / ROZLEW)) : 0.925
  e.u.uLas.value.set(las ?? 0, las === null ? 0 : 0.035, -4.75, 4.75)
  for (let j = 0; j < 34; j++) {
    const w = KR67[2 * j] / MODULOW
    M4.makeScale(w * KOD_W + 2 * grub, KOD_G - KOD_D + grub, 0.008)
    e.kreski.setMatrixAt(j, M4.setPosition((POCZ[2 * j] + w / 2 - 0.5) * KOD_W, (KOD_G + KOD_D) / 2, 0))
  }
  e.kreski.instanceMatrix.needsUpdate = true
}

// ───────────────────────── sama głowica na okazaniu (jak w Rozpoznanie.tsx) ─────────────────────────

const OBROT = new WeakSet<Drukarka>()
const postawGlowice = (d: Drukarka, poz: V3, rx: number, ry: number) => {
  if (!OBROT.has(d)) {
    OBROT.add(d)
    d.poZeruj.push(() => d.glowica.rotation.set(0, 0, 0))
  }
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'))
  d.glowica.quaternion.copy(q)
  d.glowica.position.set(...poz).sub(new THREE.Vector3(3.6 + d.W / 2, 1.4, 4.9).applyQuaternion(q))
}

// ───────────────────────── tematy ─────────────────────────

/** środek komory w poprzek: ZT421 jest szerszy o d.W */
const sr = (d: Drukarka) => ET_X + d.SZ / 2
const TYL = (cel: V3) => swiatlo(cel, 12, [-26, 36, -44])

const T: Record<string, Poza> = {
  // taśma barwiąca odsunięta od ścianki: czujnik jej nie widzi
  'ribbon-out': (d) => {
    naSciance(d)
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
    d.barwiaca({ posuw: 8 })
    przesunTasme(d, 2.6)
    const xc = KAL_X + 2.6 + KAL_W[d.wersja] / 2
    return { kadr: wBok(orb([xc - 2.5, 21, 9], d.z421 ? 58 : 50, 22, 18), 0.2), ust: swiatlo([xc, 21, 8], 14, [26, 44, 26]) }
  },
  // czujnik etykiet: czerwona wiązka świeci obok etykiet
  'media-out': (d) => {
    bezObudowy(d)
    d.odslon(1)
    d.belkaG.visible = d.napinacz.visible = false
    d.etykiety({ posuw: 11.4, wystaje: 3, druk: 'puste' })
    const x = ET_X + d.SZ + 1.9
    d.czujnikX(x)
    d.swiatlo(1, 0, false, CZERWONY)
    return { kadr: wBok(orb([x - 2.4, 14.4, 9.6], 13, 172, 40, 28), 0.3), ust: swiatlo([x - 1, 14, 9.4], 10, [-6, 44, -20]) }
  },
  // głowica niedomknięta: szczelina nad wałkiem i uniesiona dźwignia
  'head-open': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 10.6, wystaje: 1.3, druk: 'kod', ugiecie: 0.75, od: -9 })
    d.podnies(0.55, 1)
    return { kadr: wBok(orb([5.5 + d.W, 19, 17], d.z421 ? 44 : 39, 40, 8), 0.26), ust: swiatlo([4 + d.W, 18, 16], 14, [20, 40, 30]) }
  },
  // z tyłu: włącznik na O i wysunięta wtyczka zasilania
  'nie-wlacza-sie': (d) => {
    d.wlacznik(0)
    const [x, , z] = ZLACZA.wlacznik
    d.zasilanie(0.85, [[x - 3, 11, z - 4], [x - 10, 1, z - 6], [x - 40, 0.5, z - 10]])
    const cel: V3 = [x - 0.5, 15.8, z - 2.5]
    return { kadr: wBok(orb(cel, d.z421 ? 27 : 25, d.z421 ? -146 : -150, d.z421 ? 14 : 12, 26), 0.3), ust: TYL(cel) }
  },
  // etykieta nawinięta na wałek pod podniesioną głowicą
  'nie-podaje-etykiet': (d) => {
    bezObudowy(d)
    d.podnies(1, 1)
    d.tasma.g.visible = d.wydruk.g.visible = false
    bezRamy(d)
    nawinieta(d, ZWOJE, d.SZ)
    const x = ET_X + d.SZ
    return { kadr: wBok(orb([x - 1, 16.6, 19.4], d.z421 ? 20 : 16, 52, 16), 0.27), ust: swiatlo([x - 2, 16.5, 19], 12, [18, 40, 40]) }
  },
  // rozgrzany pasek grzejny, widok od spodu
  'head-over-temp': (d) => {
    samaGlowica(d)
    zar(d, 1)
    const x = 4.1 + d.W / 2
    return { kadr: wBok(orb([x - 1.5, 17.6, 17], d.z421 ? 32 : 27, 12, -27), 0.22), ust: ciemno({ tlo: TLO, cienR: 10, cienCel: [x, 17.6, 17], klucz: [14, 2, 46], kluczSila: 1.1, niebo: 0.8, otoczenie: 0.6 }) }
  },
  // sama głowica obrócona spodem do widza
  'nie-rozpoznaje-glowicy': (d) => {
    samaGlowica(d, 0)
    postawGlowice(d, [0, 60, 0], -0.75, -0.55)
    return { kadr: wBok(orb([0, 60, 0], d.z421 ? 40 : 33, 0, 0), 0.235), ust: ciemno({ tlo: TLO, cienR: 12, cienCel: [0, 60, 0], klucz: [12, 94, 40], kluczSila: 1.7, niebo: 0.9, otoczenie: 0.7 }) }
  },
  // ostrze gilotyny opuszczone, z klejem z etykiet
  'cutter-error': (d) => {
    bezObudowy(d)
    d.etykiety({ wystaje: -2.2, od: -9 })
    d.gilotynaUstaw({ noz: 0.6 })
    bezOslony(d)
    klej(d)
    const x = 4.3 + d.W / 2
    return { kadr: wBok(orb([x + 1.5, 17, 22.4], d.z421 ? 23 : 19, 34, 5, 30), 0.2), ust: swiatlo([x, 16, 21], 12, [8, 40, 46]) }
  },
  // pojedyncza etykieta z nieczytelnym kodem i czerwoną linią skanera
  'kody-sie-nie-skanuja': (d) => {
    tylkoPustka(d)
    if (d.z421) etykietaZKodem(d, { poz: [0, 60, 0], rot: [-0.5, 0.42, -0.08], grub: 0.05, las: -0.35 })
    else etykietaZKodem(d, { poz: [0, 60, 0], rot: [-0.62, -0.34, 0.1], moc: 0.52, braki: 1, las: -0.35 })
    return { kadr: wBok(orb([0, 60, 0], d.z421 ? 25 : 27, 0, 0), d.z421 ? 0.24 : 0.22), ust: ciemno({ tlo: TLO, cienR: 14, cienCel: [0, 60, 0], klucz: [-10, 84, 40], kluczSila: 1.7, niebo: 0.8, otoczenie: 0.55 }) }
  },
  // etykiety z białą linią wychodzą spod głowicy
  'biale-linie': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 2 * SKOK + 10.6, wystaje: 13, ugiecie: 0.6, od: -9 })
    nadruk(d.wydruk, etykietaLinie(d))
    d.wydruk.martwe([d.W ? 6 : 4], 0.06)
    const x = sr(d)
    return { kadr: wBok(orb([x, 12, 22], d.z421 ? 35 : 31, 14, 34), 0.25), ust: swiatlo([x, 12, 21], 15, [10, 44, 40]) }
  },
  // etykiety wychodzą ukosem i odsłaniają wałek
  'etykiety-uciekaja-na-bok': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 2 * SKOK + 9, wystaje: 13, druk: 'druk', ugiecie: 0.62, od: -9, bokS: (s) => 1.5 + 0.2 * Math.max(-4, s) })
    const x = sr(d) + 2
    return { kadr: wBok(orb([x, 12, 21], d.z421 ? 39 : 35, -10, 34), 0.24), ust: swiatlo([x, 12, 20], 15, [8, 44, 42]) }
  },
  // pas etykiet: co druga pusta
  'drukuje-co-druga-etykiete': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'puste', ugiecie: 0.66 })
    d.wydruk.g.visible = false
    tasmaCoDruga(d).ustaw(GL, 13.4, (s) => tor(s, 0.66), ET_X, 2 * SKOK + 1.2, 'puste', d.SZ)
    const x = sr(d)
    return { kadr: wBok(orb([x - 1, 10.5, 23.5], d.z421 ? 42 : 37, -16, 34), 0.19), ust: swiatlo([x, 12, 21], 16, [10, 44, 44]) }
  },
  // z tyłu: kabel sieciowy wysunięty z gniazda Ethernet
  'brak-sieci': (d) => {
    const [x, y, z] = ZLACZA.lan
    d.lan(0.85, false, [[x - 3, 11, z - 4], [x - 10, 1, z - 6], [x - 40, 0.5, z - 10]])
    const cel: V3 = [x - 0.6, y - 0.8, z - 2.2]
    return { kadr: wBok(orb(cel, d.z421 ? 19 : 21, d.z421 ? -140 : -150, d.z421 ? 16 : 10, 26), 0.3), ust: TYL(cel) }
  },
  // z tyłu: antena Wi-Fi
  'wifi': (d) => {
    d.antena(1)
    const [x, , z] = ZLACZA.antena
    const cel: V3 = [x, 23.8, z - 1]
    return { kadr: wBok(orb(cel, d.z421 ? 31 : 29, d.z421 ? -150 : -135, d.z421 ? 12 : 6, 26), 0.17), ust: TYL(cel) }
  },
  // docisk głowicy: dwa żółte pokrętła i etykieta blada z jednej strony
  'docisk': (d) => {
    d.obudowa(false)
    for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
    d.docisk(2, 2)
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
    d.wydruk.gestosc({ od: -1e6, l: 0.06, p: 1 })
    const [a, b] = POKR_X[d.wersja]
    const x = (a + b) / 2
    return { kadr: wBok(orb([x, 18, 19], d.z421 ? 44 : 39, 12, 18), 0.2), ust: swiatlo([x, 16, 19], 15, [12, 40, 34]) }
  },
  // pomarszczona taśma barwiąca i etykieta z ukośnymi kreskami
  'kreski': (d) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
    d.wydruk.kreski(1, 3.6)
    d.barwiaca({ posuw: 8, zm: 1 })
    const x = sr(d)
    return { kadr: wBok(orb([x, 16, 19], d.z421 ? 31 : 27, 12, 30), 0.22), ust: swiatlo([x, 15, 19], 15) }
  },
  // RFID: etykiety z nadrukiem VOID wychodzą spod głowicy (jak miniatura ZT231R)
  'rfid-void': (d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 2 * SKOK + 10.6, wystaje: 2 * SKOK + 3, ugiecie: 0.5, od: -9 })
    nadruk(d.wydruk, etykietaVoid(d))
    const x = sr(d)
    return { kadr: wBok(orb([x + (d.z421 ? 1.4 : 0.3), 14.2, 22.5], d.z421 ? 30.5 : 22, 10, 26), 0.25), ust: swiatlo([x, 14, 21], 15, [10, 44, 40]) }
  },
}

const zSerii = (w: string): Record<string, Poza> => Object.fromEntries(Object.entries(T).map(([n, p]) => [`${w}-${n}`, p]))
export const MIN411: Record<string, Poza> = zSerii('zt411')
export const MIN421: Record<string, Poza> = zSerii('zt421')

export const Miniatury: React.FC<{ wersja: Wersja; probki: number; skala: number }> = ({ wersja, probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby(wersja, true)
  const K = Object.values(wersja === 'ZT421' ? MIN421 : MIN411)
  return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}
