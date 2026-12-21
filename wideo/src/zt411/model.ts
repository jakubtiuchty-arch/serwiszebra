import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Blona, DZIALKA, ZM, ZM_P, ZM_SKOS, boczna, czolo, plotno, prostokat, tekstura, walec, wygladz, zaokr, zmarszczka } from '../zt231/model'
import { Kabel } from '../zt231/dodatki'
import { Dodatki } from './dodatki'
import { EK_H, EK_W, klucz, rysujEkran, type StanEkranu } from './ekrany'
import { IKONY, ikona, type Ikona } from './ikony'

// Model Zebry ZT411 w centymetrach: x w prawo, y w górę, z do przodu (wyjście etykiet). Bryła 274 × 325 × 500 mm,
// zarys boku i tor etykiet z przekroju „Media Path” w instrukcji ZT411/ZT421, front i kolory ze zdjęć producenta (zt411_1..3).
// Czujnik etykiet jest ruchomy: żółty suwak z tyłu dolnej belki (rysunek „Adjust the Media Sensor”).

export const ZIELONY = '#2ECF5B'
export const CZERWONY = '#FF2A1F'
export const ZOLTY = '#FFC400'
const X0 = -13.7
const X1 = 13.7
const XK = -3.65 // prawa krawędź kolumny z panelem
const XD = -3.55 // lewa krawędź drzwi
export const SCIANA = -3.95
const YT = 32.4
const YS = 17.45 // szew między górną i dolną częścią drzwi
const Z1 = 19.8
const Z0 = -17.8
export const ROLKA = { y: 18.6, z: -12.9, r: 10, rd: 3.9 }
export const SZER = 5.6 // podkład; etykieta ma 52 mm, więc czujnik ustawiony dalej mija ją
export const ET_X = -1.6
export const SKOK = 5.4 // etykieta 51 mm + przerwa 3 mm
export const CZUJ = { y: 14.1, z: 9.0, kat: 0.235, t: 0.55 } // początek układu belek na torze; wiązka tuż przed górną belką
/** ekran: środek szyby, szerokość i wysokość obrazu w cm */
export const EKR = { x: -8.63, y: 22.75, w: 5.55, h: (5.55 * EK_H) / EK_W }
const gladko = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const sufit = (x: number, m = 0.07) => m * Math.log(1 + Math.exp(Math.max(-30, Math.min(30, x / m))))

/** krzywa przez punkty bez przestrzeleń (pochodne harmoniczne) */
const profil = (p: [number, number][]) => {
  const n = p.length
  const h = p.slice(1).map((b, i) => b[0] - p[i][0])
  const D = p.slice(1).map((b, i) => (b[1] - p[i][1]) / h[i])
  const m = p.map((_, i) => {
    if (i === 0) return D[0]
    if (i === n - 1) return D[n - 2]
    if (D[i - 1] * D[i] <= 0) return 0
    const a = 2 * h[i] + h[i - 1]
    const b = h[i] + 2 * h[i - 1]
    return (a + b) / (a / D[i - 1] + b / D[i])
  })
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1] + m[0] * (x - p[0][0])
    if (x >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (x - p[n - 1][0])
    let i = 0
    while (x > p[i + 1][0]) i++
    const t = (x - p[i][0]) / h[i]
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h[i] * m[i + 1]
  }
}
/** przód kolumny i drzwi: nos na wysokości 13 cm, nad nim prosta płaszczyzna z ekranem */
const POCH = (24.85 - 23.2) / (28.6 - 16.9)
const naPlaszcz = (y: number) => 24.85 - POCH * (y - 16.9)
export const zP = profil([[1.3, 22.6], [4, 22.62], [5.6, 22.7], [8, 23.05], [9.6, 23.6], [11, 24.4], [12.2, 24.9], [13.4, 25.1], [15, 25.04], [16.9, 24.85], [18, naPlaszcz(18)], [23, naPlaszcz(23)], [27.5, naPlaszcz(27.5)], [28.6, 23.2], [30.5, 22.75], [32.4, 21.9]])
const zT = profil([[1.3, -19.2], [3.2, -19.5], [6, -21], [9, -23], [12, -24.7], [13.5, -25.1], [17.4, -24.9], [17.5, -24.4], [20, -24.2], [24, -23.2], [28, -21.2], [31, -19.2], [32.4, -18.2]])
/** kąt pochylenia ekranu od pionu */
export const EKR_KAT = Math.atan(POCH)
export const EKR_Z = zP(EKR.y) + 0.17
/** punkt na ekranie (układ rysunku EK_W × EK_H) w przestrzeni */
export const naEkranie = (u: number, v: number): [number, number, number] => {
  const a = (u / EK_W - 0.5) * EKR.w
  const b = (0.5 - v / EK_H) * EKR.h
  return [EKR.x + a, EKR.y + b * Math.cos(EKR_KAT), EKR_Z - b * Math.sin(EKR_KAT)]
}

// ───────────────────────── tor etykiet ─────────────────────────

const styczna = (c: [number, number], r: number, p: [number, number], zn: number) => Math.atan2(p[1] - c[1], p[0] - c[0]) + zn * Math.acos(r / Math.hypot(p[0] - c[0], p[1] - c[1]))
const naKole = (c: [number, number], r: number, a: number): [number, number] => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]
const dlugosci = (P: [number, number][]) => {
  const S = [0]
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  return S
}
const naLamanej = (P: [number, number][], S: number[], s: number): [number, number] => {
  let a = 0
  let b = S.length - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (S[m] <= s) a = m
    else b = m
  }
  const f = (s - S[a]) / (S[b] - S[a] || 1)
  return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]
}
const R0: [number, number] = [ROLKA.z, ROLKA.y]
const KAT0 = styczna(R0, ROLKA.r, [0.55, 13.3], 1)
const KON: [number, number] = [20.75, 16.8] // krawędź odrywania
const TOR = (() => {
  const P = zaokr([[...naKole(R0, ROLKA.r, KAT0)], [0.55, 13.3, 2], [4.4, 13.2, 1.6], [9.4, 14.2, 2.4], [18.4, 16.74, 1], [19.5, 16.83, 0.4], [...KON]] as [number, number, number?][], 16)
  const S = dlugosci(P)
  return { P, S, L: S[S.length - 1] }
})()
export const DROGA = TOR.L
const wTorze = (s: number): [number, number] => {
  const u = s + TOR.L
  return u <= 0 ? naKole(R0, ROLKA.r, KAT0 - u / ROLKA.r) : naLamanej(TOR.P, TOR.S, u)
}
/** wylot: najpierw prosto, potem ugięcie pod własnym ciężarem */
const zwis = (kat0: number, k1: number, k2: number) => {
  const D = 0.1
  let [z, y] = KON
  const tab: [number, number][] = [[z, y]]
  for (let i = 0; i < 420; i++) {
    const u = (i + 0.5) * D
    const a = Math.max(-1.5, kat0 - k1 * u - k2 * u * u)
    z += Math.cos(a) * D
    y += Math.sin(a) * D
    tab.push([z, y])
  }
  return (u: number): [number, number] => {
    const f = Math.max(0, u) / D
    const i = Math.min(tab.length - 2, Math.floor(f))
    return [tab[i][0] + (tab[i + 1][0] - tab[i][0]) * (f - i), tab[i][1] + (tab[i + 1][1] - tab[i][1]) * (f - i)]
  }
}
const ZWISY = new Map<string, ReturnType<typeof zwis>>()
export const tor = (s: number, ugiecie = 1): [number, number] => {
  if (s <= 0) return wTorze(s)
  const kl = ugiecie.toFixed(3)
  let z = ZWISY.get(kl)
  if (!z) ZWISY.set(kl, (z = zwis(0.02, 0.075 * ugiecie, 0.0062 * ugiecie)))
  return z(s)
}
/** położenie wiązki na torze (s < 0) */
export const S_CZUJ = (() => {
  const zc = CZUJ.z + CZUJ.t * Math.cos(CZUJ.kat)
  let b = 0
  let m = 99
  for (let s = -TOR.L + 4; s < 0; s += 0.01) {
    const d = Math.abs(wTorze(s)[0] - zc)
    if (d < m) {
      m = d
      b = s
    }
  }
  return b
})()

// ───────────────────────── taśma etykiet ─────────────────────────

export type Rodzaj = 'puste' | 'druk' | 'adres' | 'otwor' | 'gotowe' | 'kod' | 'ciagle'
const SK = 200 // px na cm
const PAPIER = '#FBFBF8'
const PODKLAD = '#E7D9B4'
const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 49; i++) {
    x = (x * 31 + 17) % 101
    w.push(1 + (x % 4))
  }
  return w
})()
const kod = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const j = w / KRESKI.reduce((a, b) => a + b, 0)
  KRESKI.forEach((k, i) => {
    if (i % 2 === 0) c.fillRect(x, y, k * j, h)
    x += k * j
  })
}
/** okienko w etykiecie: środek od wewnętrznej krawędzi taśmy i pół wysokości/szerokości */
export const OTWOR = { x: 2.8, w: 0.42, h: 0.2 }
const rysujTasme = (c: CanvasRenderingContext2D, r: Rodzaj, wierzch: boolean, szer = SZER) => {
  const W = szer * SK
  const H = SKOK * SK
  const g = 0.15 * SK
  if (r === 'otwor') {
    // zawieszki z kartonu bez podkładu: perforacja i otwór w połowie przerwy
    c.fillStyle = wierzch ? PAPIER : '#EFECE2'
    c.fillRect(0, 0, W, H)
    c.strokeStyle = 'rgba(60,60,60,.35)'
    c.lineWidth = 3
    c.setLineDash([16, 12])
    for (const y of [0, H]) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(W, y)
      c.stroke()
    }
    c.setLineDash([])
    c.globalCompositeOperation = 'destination-out'
    for (const y of [0, H]) {
      c.beginPath()
      c.roundRect((OTWOR.x - OTWOR.w) * SK, y - OTWOR.h * SK, 2 * OTWOR.w * SK, 2 * OTWOR.h * SK, OTWOR.h * SK)
      c.fill()
    }
    c.globalCompositeOperation = 'source-over'
    return
  } else if (r === 'ciagle') {
    // papier ciągły: bez podkładu i bez przerw
    c.fillStyle = wierzch ? PAPIER : '#F1EFE8'
    c.fillRect(0, 0, W, H)
    return
  } else {
    c.fillStyle = PODKLAD
    c.fillRect(0, 0, W, H)
    if (!wierzch) {
      c.fillStyle = 'rgba(150,120,60,.10)'
      for (let i = 0; i < 5; i++) c.fillRect(0, ((i + 0.5) / 5) * H, W, 3)
      return
    }
    const m = 0.2 * SK
    c.save()
    c.shadowColor = 'rgba(70,50,10,.45)'
    c.shadowBlur = 6
    c.fillStyle = PAPIER
    c.beginPath()
    c.roundRect(m, g, W - 2 * m, H - 2 * g, 0.16 * SK)
    c.fill()
    c.restore()
  }
  if (r === 'puste') return
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  const f = (w: number, s: number) => `${w} ${s * SK}px InterHC, Inter, Arial, sans-serif`
  const x = 0.55 * SK
  const sz = W - 2 * x
  if (r === 'druk') {
    c.font = f(800, 0.62)
    c.fillText('A12-04', x, 1.1 * SK)
    c.font = f(550, 0.3)
    c.fillText('Magazyn 2  ·  regał 12', x, 1.62 * SK)
    c.fillRect(x, 1.92 * SK, sz, 0.045 * SK)
    kod(c, x, 2.25 * SK, sz, 1.75 * SK)
    c.font = f(550, 0.32)
    c.textAlign = 'center'
    c.fillText('0411 2231 0098', W / 2, 4.5 * SK)
    c.textAlign = 'left'
  }
  if (r === 'kod') {
    // etykieta z samym kodem kreskowym i numerem pod spodem
    kod(c, x, 0.75 * SK, sz, 3.0 * SK)
    c.font = f(600, 0.36)
    c.textAlign = 'center'
    c.fillText('5 901234 123457', W / 2, 4.45 * SK)
    c.textAlign = 'left'
  }
  if (r === 'adres') {
    c.textAlign = 'center'
    c.font = f(800, 0.68)
    c.fillText('serwis-zebry.pl', W / 2, 1.75 * SK, sz)
    kod(c, x, 2.3 * SK, sz, 1.9 * SK)
    c.textAlign = 'left'
  }
}

/** odcinek druku: od którego centymetra taśmy obowiązuje i jak mocny jest druk po lewej i prawej (0..1) */
export type Gestosc = { od: number; l: number; p: number }
const ODC = 5
export type Teks = (r: Rodzaj, szer: number) => [THREE.Texture, THREE.Texture]
export class Wstega {
  g = new THREE.Group()
  private geo = new THREE.BufferGeometry()
  private matG: THREE.MeshStandardMaterial
  private matD: THREE.MeshStandardMaterial
  private gest = { value: Array.from({ length: ODC }, () => new THREE.Vector3(-1e6, 1, 1)) }
  private kr = { value: new THREE.Vector4(0, 0, 0, 1) } // moc trzech kresek po zmarszczkach, mnożnik grubości
  private krZ = { value: new THREE.Vector2(-1e6, 1e6) }
  private mart = { value: new THREE.Vector4(-1, -1, -1, -1) } // białe linie po martwych punktach głowicy (cm od brzegu)
  private martG = { value: 0.03 }
  private sz = { value: SZER }
  constructor(private teks: Teks, private NS = 180, private NX = 6, druk = false) {
    const n = (NS + 1) * (NX + 1)
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    this.geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
    const I: number[] = []
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NX; j++) {
        const a = i * (NX + 1) + j
        I.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2)
      }
    this.geo.setIndex(I)
    const [g0, d0] = teks('puste', SZER)
    this.matG = new THREE.MeshStandardMaterial({ map: g0, roughness: 0.62, side: THREE.FrontSide, alphaTest: 0.5 })
    this.matD = new THREE.MeshStandardMaterial({ map: d0, roughness: 0.6, side: THREE.BackSide, alphaTest: 0.5 })
    // druk w filmach serii: gęstość po lewej i prawej, białe linie po martwych punktach, kreski po zmarszczkach taśmy barwiącej
    if (druk)
      this.matG.onBeforeCompile = (sh) => {
        sh.uniforms.uGest = this.gest
        sh.uniforms.uKr = this.kr
        sh.uniforms.uKrZ = this.krZ
        sh.uniforms.uMart = this.mart
        sh.uniforms.uMartG = this.martG
        sh.uniforms.uSz = this.sz
        sh.fragmentShader = sh.fragmentShader
          .replace(
            'void main() {',
            `uniform vec3 uGest[${ODC}]; uniform vec4 uKr; uniform vec2 uKrZ; uniform vec4 uMart; uniform float uMartG; uniform float uSz;
          float szum(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
          void main() {`
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
          { float q = vMapUv.y * ${SKOK.toFixed(3)};
            float xc = vMapUv.x * uSz;
            float lum0 = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
            float tusz0 = 1. - smoothstep(.02, .42, lum0);
            vec2 lp = vec2(1.);
            for (int i = 0; i < ${ODC}; i++) lp = mix(lp, uGest[i].yz, smoothstep(uGest[i].x - .12, uGest[i].x + .12, q));
            float d = mix(lp.x, lp.y, lp.x < lp.y ? smoothstep(.16, .72, vMapUv.x) : smoothstep(.28, .84, vMapUv.x));
            if (d < .999) {
              float zr = szum(vec2(xc * 60., q * 60.));
              float m = clamp(d + (zr - .5) * .5 * d * (1. - d) * 2., 0., 1.);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .96, .93), tusz0 * (1. - m));
            }
            // martwy punkt głowicy: w tym miejscu nic się nie drukuje, przez cały druk biegnie biała linia
            float mb = 0.;
            for (int i = 0; i < 4; i++) { float e = abs(xc - uMart[i]); float pf = fwidth(xc) * .7; mb = max(mb, uMart[i] < -.5 ? 0. : min(1., uMartG / pf) * (1. - smoothstep(uMartG, uMartG + pf, e))); }
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.97, .97, .95), mb * tusz0);
            if (uKr.x + uKr.y + uKr.z > .003) {
              float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
              float u = xc - ${ZM_SKOS.toFixed(3)} * q;
              float kre = 0.;
              ${ZM.map(([c, , , g], i) => `{ float e = abs(mod(u - ${c.toFixed(3)} + ${(ZM_P / 2).toFixed(3)}, ${ZM_P.toFixed(3)}) - ${(ZM_P / 2).toFixed(3)});
                float gr = ${g.toFixed(4)} * uKr.w * (.7 + .5 * sin(q * 1.7 + ${i}.)); float pf = fwidth(u) * .7;
                kre = max(kre, uKr.${'xyz'[i]} * min(1., gr / pf) * (1. - smoothstep(gr, gr + pf, e))); }`).join('\n              ')}
              kre *= smoothstep(uKrZ.x - .02, uKrZ.x + .02, q) * (1. - smoothstep(uKrZ.y - .02, uKrZ.y + .02, q));
              float tusz = 1. - smoothstep(.05, .5, lum);
              float bialy = smoothstep(.78, .9, lum);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .93, .91), kre * tusz);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .21, .23), .8 * kre * bialy);
            } }`
          )
      }
    for (const m of [this.matG, this.matD]) {
      const s = new THREE.Mesh(this.geo, m)
      s.castShadow = s.receiveShadow = true
      s.frustumCulled = false
      this.g.add(s)
    }
    this.g.visible = false
  }
  barwa(k: number, e = 0) {
    for (const m of [this.matG, this.matD]) {
      m.color.setScalar(k)
      m.emissive.setScalar(e)
      m.emissiveMap = e > 0 ? m.map : null
    }
  }
  /** bez argumentów = pełny, równy druk (tylko taśmy z drukiem serii) */
  gestosc(...o: Gestosc[]) {
    for (let i = 0; i < ODC; i++) {
      const g = o[i]
      if (g) this.gest.value[i].set(g.od, g.l, g.p)
      else this.gest.value[i].set(i ? 1e6 : -1e6, 1, 1)
    }
  }
  /** białe linie po martwych punktach głowicy: położenia w cm od brzegu etykiety (najwyżej 4), pół szerokości linii w cm */
  martwe(x: number[] = [], pol = 0.03) {
    for (let i = 0; i < 4; i++) this.mart.value.setComponent(i, x[i] ?? -1)
    this.martG.value = pol
  }
  /** kreski po zmarszczkach taśmy barwiącej: moc każdej z trzech 0..1, mnożnik grubości, odcinek taśmy (cm) */
  kreski(moc: number | [number, number, number] = 0, grub = 1, od = -1e6, doo = 1e6) {
    const m = typeof moc === 'number' ? [moc, moc, moc] : moc
    this.kr.value.set(m[0], m[1], m[2], grub)
    this.krZ.value.set(od, doo)
  }
  /** s0..s1 = odcinek toru, posuw = ile cm taśmy już przeszło, szer = szerokość podkładu (cm) */
  ustaw(s0: number, s1: number, pkt: (s: number) => [number, number], x0: number | ((s: number) => number), posuw: number, r: Rodzaj = 'puste', szer = SZER) {
    this.g.visible = s1 - s0 > 0.02
    if (!this.g.visible) return
    const [tg, td] = this.teks(r, szer)
    if (this.matG.map !== tg) {
      this.matG.map = tg
      this.matD.map = td
    }
    this.sz.value = szer
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const U = this.geo.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i <= this.NS; i++) {
      const s = s0 + ((s1 - s0) * i) / this.NS
      const [z, y] = pkt(s)
      const [za, ya] = pkt(s - 0.03)
      const [zb, yb] = pkt(s + 0.03)
      const d = Math.hypot(zb - za, yb - ya) || 1
      const xx = typeof x0 === 'number' ? x0 : x0(s)
      for (let j = 0; j <= this.NX; j++) {
        const f = j / this.NX
        const k = i * (this.NX + 1) + j
        P.setXYZ(k, xx + f * szer, y, z)
        N.setXYZ(k, 0, (zb - za) / d, -(yb - ya) / d)
        U.setXY(k, f, (posuw - s) / SKOK)
      }
    }
    P.needsUpdate = U.needsUpdate = N.needsUpdate = true
  }
}

// ───────────────────────── taśma barwiąca ─────────────────────────

export const TRZ_T: [number, number] = [1.6, 26.1] // rolka, [z, y]
export const TRZ_P: [number, number] = [10.8, 26.1] // nawijanie
export const KAL_X = -2.3
const KAL_SZER = 7
const RZ = 3.1
const RN = 3.15
const TORK = (() => {
  const p1: [number, number] = [9.0, 16.05]
  const g: [number, number] = [20.4, 26.2]
  const aZ = styczna(TRZ_T, RZ, p1, -1)
  const aN = styczna(TRZ_P, RN, g, 1)
  const P = zaokr([[...naKole(TRZ_T, RZ, aZ)], [...p1, 0.9], [11.5, 15.75, 0.9], [18.6, 16.95, 0.7], [20.6, 17.0, 0.4], [21.5, 18.7, 0.8], [21.3, 24.6, 1.5], [...g, 1.6], [...naKole(TRZ_P, RN, aN)]] as [number, number, number?][], 12)
  const S = dlugosci(P)
  const L = S[S.length - 1]
  return { L, p: (s: number): [number, number] => (s <= 0 ? naKole(TRZ_T, RZ, aZ + s / RZ) : s >= L ? naKole(TRZ_P, RN + 0.01, aN + (s - L) / RN) : naLamanej(P, S, s)) }
})()

/** pusta gilza na trzpieniu nawijającym (promień zewnętrzny) i gilza w rolce taśmy */
export const GILZA = 2.95
export const GILZA_R = 1.55
/** oś obrotu głowicy [z, y] */
const OS_GL: [number, number] = [10.1, 16.8]
export type TorK = { L: number; druk: number; p: (s: number) => [number, number] }
const TORY = new Map<string, TorK>()
/**
 * Tor taśmy barwiącej (seria): rz = promień rolki, rn = promień nawiniętej, kat = uniesienie głowicy (rad, jak w podnies).
 * Z rolki z tyłu pod głowicę, przed nią w górę, przed belką docisku i nad nią do żółtego trzpienia nawijającego.
 * s = 0 zejście z rolki, L = wejście na gilzę.
 */
export const torKalki = (rz: number, rn: number, kat = 0): TorK => {
  const kl = `${rz.toFixed(3)}|${rn.toFixed(3)}|${kat.toFixed(4)}`
  const w0 = TORY.get(kl)
  if (w0) return w0
  const obr = ([z, y]: [number, number]): [number, number] => {
    const a = z - OS_GL[0]
    const b = y - OS_GL[1]
    return [OS_GL[0] + a * Math.cos(kat) - b * Math.sin(kat), OS_GL[1] + b * Math.cos(kat) + a * Math.sin(kat)]
  }
  const p1: [number, number] = [9.0, 16.05]
  const g: [number, number] = [20.4, 26.2]
  const aZ = styczna(TRZ_T, rz, p1, -1)
  const aN = styczna(TRZ_P, rn, g, 1)
  const P = zaokr([naKole(TRZ_T, rz, aZ), [...p1, 0.9], [...obr([11.5, 15.75]), 0.9], [...obr([18.6, 16.95]), 0.7], [...obr([20.6, 17.0]), 0.4], [...obr([21.5, 18.7]), 0.8], [21.3, 24.6, 1.5], [...g, 1.6], naKole(TRZ_P, rn, aN)] as [number, number, number?][], 12)
  const S = dlugosci(P)
  const L = S[S.length - 1]
  // linia druku: punkt toru pod paskiem grzejnym (z ≈ 19.3)
  const zd = obr([19.3, 16.95])[0]
  let druk = 0
  P.forEach((q, i) => Math.abs(q[0] - zd) + (q[1] > 19 ? 99 : 0) < Math.abs(P[druk][0] - zd) + (P[druk][1] > 19 ? 99 : 0) && (druk = i))
  const t: TorK = {
    L,
    druk: S[druk],
    p: (s) => (s <= 0 ? naKole(TRZ_T, rz, aZ + s / rz) : s >= L ? naKole(TRZ_P, rn + 0.012 * ((s - L) / (2 * Math.PI * rn)), aN + (s - L) / rn) : naLamanej(P, S, s)),
  }
  if (TORY.size > 400) TORY.clear()
  TORY.set(kl, t)
  return t
}

/** płyta złączy z tyłu (po stronie kolumny): płaszczyzna z i środki złączy [x, y, z] */
export const Z_TYLU = (() => {
  let m = 0
  for (let y = 12.6; y <= 19.4; y += 0.2) m = Math.min(m, zT(y))
  return m - 0.25
})()
export const ZLACZA: Record<'wlacznik' | 'zasilanie' | 'lan' | 'usb' | 'szeregowe' | 'antena', [number, number, number]> = {
  wlacznik: [-11.2, 14.3, Z_TYLU],
  zasilanie: [-11.2, 17.6, Z_TYLU],
  lan: [-8.1, 17.85, Z_TYLU],
  usb: [-8.1, 15.5, Z_TYLU],
  szeregowe: [-6.0, 16.6, Z_TYLU],
  antena: [-5.4, 19.0, Z_TYLU - 0.5],
}
export const YT_DR = YT // wysokość drukarki (cm)
export const X_DR: [number, number] = [X0, X1] // boki ZT411 (ZT421: prawy bok + 6,7)

// ───────────────────────── model ─────────────────────────

export type Wersja = 'ZT411' | 'ZT421'
/** poszerzenie komory ZT421 względem ZT411 (cm): 336 − 269 mm */
export const POSZ: Record<Wersja, number> = { ZT411: 0, ZT421: 6.7 }
/** domyślna szerokość podkładu etykiet (cm): ZT411 etykieta 52 mm, ZT421 etykieta 100 mm */
export const SZER_W: Record<Wersja, number> = { ZT411: SZER, ZT421: 10.6 }
/** szerokość taśmy barwiącej (cm), zawsze szersza od etykiet */
export const KAL_W: Record<Wersja, number> = { ZT411: KAL_SZER, ZT421: 11.6 }
/** pokrętła docisku: x wewnętrznego (1) i zewnętrznego (2) */
export const POKR_X: Record<Wersja, [number, number]> = { ZT411: [0.6, 7.0], ZT421: [2.5, 12.0] }

export type Obrazy = { zebra: HTMLImageElement }
export type Czesc = 'kolumna' | 'lewa' | 'drzwi' | 'przod' | 'spod' | 'tyl' | 'sciana'
export const GL_OS: [number, number] = [10.1, 16.8] // oś głowicy [z, y]
export const BAR: [number, number] = [19.3, 24.1]

export class Drukarka {
  g = new THREE.Group()
  czesci: Record<Czesc, THREE.Group>
  mech = new THREE.Group()
  glowica = new THREE.Group()
  belka = new THREE.Group() // belka docisku nad głowicą (stoi w miejscu, obraca się dźwignia)
  dzwignia = new THREE.Group()
  czujnik = new THREE.Group() // obie belki
  belkaG = new THREE.Group() // górna belka (odsuwana, żeby pokazać światło)
  ruchome = new THREE.Group() // to, co jedzie z suwakiem
  napinacz = new THREE.Group()
  prowadnica = new THREE.Group()
  rolka = new THREE.Group()
  wieszak = new THREE.Group()
  trzpienie = new THREE.Group()
  kalka = new THREE.Group() // taśma barwiąca: rolka, gilza, folia (wysuwa się w bok)
  tasma: Wstega
  tasma2: Wstega
  blona = new Blona(260, 40)
  przyciski: THREE.Mesh[] = []
  ekran: THREE.Mesh
  ekMat: THREE.MeshBasicMaterial
  private szkloM: THREE.MeshPhysicalMaterial
  private oknoM!: THREE.MeshPhysicalMaterial
  private drzwiDol = new THREE.Group()
  private diody = {} as Record<Ikona, THREE.MeshBasicMaterial>
  private swDiody: Partial<Record<Ikona, THREE.PointLight>> = {}
  rolkaK = new THREE.Group()
  private gilzaK = new THREE.Group()
  /** gilza na trzpieniu nawijającym (ta sama grupa co w zwykłym modelu) */
  get gilza() {
    return this.gilzaK
  }
  /** poszerzenie komory (0 w ZT411) */
  readonly W: number
  /** domyślna szerokość podkładu i taśmy barwiącej (cm) */
  readonly SZ: number
  readonly KS: number
  readonly z421: boolean
  private ekrTeks = new Map<string, THREE.CanvasTexture>()
  private sw!: { slup: THREE.Mesh; mS: THREE.MeshBasicMaterial; plama: THREE.Mesh; mP: THREE.MeshBasicMaterial; poswiata: THREE.Mesh; mO: THREE.MeshBasicMaterial; nad: THREE.MeshBasicMaterial; swiatlo: THREE.PointLight }
  poZeruj: (() => void)[] = []
  planszeEk: THREE.Mesh[] = [] // ekrany wyjęte z drukarki
  private walecStary: THREE.Mesh[] = []
  private ogranicznik: THREE.Mesh[] = []
  // ── części serii (tylko gdy seria = true)
  /** zadrukowana część taśmy etykiet (za linią druku) i dodatkowe pasy */
  wydruk!: Wstega
  tasmy: Wstega[] = []
  walek = new THREE.Group() // wałek dociskowy, początek układu na jego osi w połowie długości
  pokretla: THREE.Group[] = [] // docisk głowicy: wewnętrzne (1), zewnętrzne (2)
  patyczek = new THREE.Group() // czubek z waty = początek układu
  gilotyna = new THREE.Group() // moduł obcinarki przed wałkiem
  zlacza = new THREE.Group() // tył: płyta ze złączami
  kabelGlowicy = new THREE.Group()
  /** środek wałka [x, y, z] */
  WALEK: [number, number, number] = [0, 16.0, 19.35]
  private skale: { g: THREE.Group; n: { m: THREE.Mesh; v: number; b: number }[]; wsk: THREE.Mesh }[] = []
  private zwoje: THREE.Group[] = []
  private osad: THREE.Mesh[] = []
  private brudW?: { m: THREE.Mesh; t: THREE.Texture; a: number; b: number }
  private czern?: THREE.Texture
  private sr: Record<string, THREE.Object3D> = {}
  private kable: Record<string, Kabel> = {}
  /** seria: gniazdko w ścianie, router, monitor, wstęgi (zt411/dodatki.ts); w modelu bez serii nie istnieje */
  dod!: Dodatki
  private hasla = new Map<string, { m: THREE.Mesh; w: number; h: number; dy: number; szer: number }>() // wielkie słowa za drukarką

  /**
   * obrazy = logo; wersja = ZT411 albo ZT421 (komora szersza o 6,7 cm); seria = części i zachowania filmów serii
   * (bez tego model jest dokładnie taki jak w zaakceptowanym filmie Media Out).
   */
  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'ZT411', readonly seria = false) {
    const W = (this.W = POSZ[wersja])
    this.SZ = SZER_W[wersja]
    this.KS = KAL_W[wersja]
    this.z421 = wersja === 'ZT421'
    const XW = X1 + W
    const [KX0, KX1] = POKR_X[wersja]
    const plast = (kolor: string, r = 0.5, cc = 0.1) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: cc, clearcoatRoughness: 0.5, side: THREE.DoubleSide })
    const jasny = plast('#C3C7C8', 0.46, 0.2)
    const grafit = plast('#34373B', 0.6, 0.08)
    const czarnyPolysk = new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.3, envMapIntensity: 0.55, side: THREE.DoubleSide })
    const czarny = plast('#131416', 0.5, 0.15)
    const sczern = plast('#2C2F33', 0.7, 0)
    const ramaM = plast('#2F3236', 0.55, 0.08)
    const szaryM = plast('#6E7378', 0.5, 0.12)
    const jasnySz = plast('#AEB3B7', 0.5, 0.12)
    const zloty = plast('#F5BE1E', 0.42, 0.3)
    const bursztyn = plast('#E08A12', 0.4, 0.35)
    const guma = new THREE.MeshStandardMaterial({ color: '#1B1C1E', roughness: 0.78 })
    const metal = new THREE.MeshStandardMaterial({ color: '#F1F4F5', metalness: 0.9, roughness: 0.24, envMapIntensity: 2.1 })
    const stal = new THREE.MeshStandardMaterial({ color: '#B4BABF', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5 })
    const siatka = (g: THREE.BufferGeometry, m: THREE.Material, rodzic: THREE.Object3D, cien = true) => {
      const s = new THREE.Mesh(g, m)
      s.castShadow = cien
      s.receiveShadow = true
      rodzic.add(s)
      return s
    }
    const gr = () => {
      const g = new THREE.Group()
      this.g.add(g)
      return g
    }
    this.czesci = { kolumna: gr(), lewa: gr(), drzwi: gr(), przod: gr(), spod: gr(), tyl: gr(), sciana: gr() }
    const { kolumna, lewa, drzwi, przod, spod, tyl, sciana } = this.czesci
    const R = 0.9

    // ── kolumna
    siatka(czolo({ x: [X0, XK], y: [1.3, YT], r: [R, 0.1, 0.25, 0.8], z: (_x, y) => zP(y), tyl: Z1, nx: 20, ny: 130, kat: 1 }), grafit, kolumna)
    const naK = (y: number, h: number) => zP(y) + h
    // czarna, błyszcząca tafla panelu
    siatka(czolo({ x: [-12.7, -4.5], y: [11.75, 30.55], r: [0.28, 0.28, 0.28, 0.28], z: (_x, y) => naK(y, 0.1), tyl: 21, nx: 10, ny: 90, kat: 1 }), czarnyPolysk, kolumna)
    // ramka ekranu: cienki wypukły brzeg
    const ram = (x0: number, x1: number, y0: number, y1: number) => siatka(czolo({ x: [x0, x1], y: [y0, y1], r: [0.05, 0.05, 0.05, 0.05], z: (_x, y) => naK(y, 0.2), tyl: 21, nx: 3, ny: 12 }), czarny, kolumna)
    const ey0 = EKR.y - EKR.h / 2 - 0.16
    const ey1 = EKR.y + EKR.h / 2 + 0.16
    const ex0 = EKR.x - EKR.w / 2 - 0.16
    const ex1 = EKR.x + EKR.w / 2 + 0.16
    ram(ex0 - 0.14, ex1 + 0.14, ey0 - 0.14, ey0)
    ram(ex0 - 0.14, ex1 + 0.14, ey1, ey1 + 0.14)
    ram(ex0 - 0.14, ex0, ey0, ey1)
    ram(ex1, ex1 + 0.14, ey0, ey1)
    this.ekMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
    // silnik ściska światła powyżej 0,78; obraz ekranu jest już gotowym kadrem, więc dostaje odwrotność tej krzywej
    this.ekMat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 q = diffuseColor.rgb; float n = min(max(q.r, max(q.g, q.b)), .955);
          if (n > .78) { float d = .22; float p = d * d / (1. - n) - d + .78; diffuseColor.rgb = q * (p / max(q.r, max(q.g, q.b))); } }`)
    }
    this.ekran = new THREE.Mesh(new THREE.PlaneGeometry(EKR.w, EKR.h), this.ekMat)
    this.ekran.position.set(EKR.x, EKR.y, EKR_Z)
    this.ekran.rotation.x = -EKR_KAT
    kolumna.add(this.ekran)
    this.szkloM = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.12, transparent: true, opacity: 0.06, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 0.6, depthWrite: false })
    const szklo = new THREE.Mesh(new THREE.PlaneGeometry(EKR.w + 0.3, EKR.h + 0.3), this.szkloM)
    szklo.position.set(EKR.x, EKR.y, EKR_Z + 0.02)
    szklo.rotation.x = -EKR_KAT
    kolumna.add(szklo)
    // nadruki na wypukłym przodzie
    const nadruk = (x0: number, x1: number, y0: number, y1: number, h: number, rys: (c: CanvasRenderingContext2D, w: number, hh: number) => void, mat?: THREE.Material, sk = 200, rodzic: THREE.Object3D = kolumna) => {
      const k = plotno(Math.round((x1 - x0) * sk), Math.round((y1 - y0) * sk))
      const c = k.getContext('2d')!
      c.scale(sk, sk)
      rys(c, x1 - x0, y1 - y0)
      const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 14)
      const p = g.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) + (y0 + y1) / 2
        p.setXYZ(i, p.getX(i) + (x0 + x1) / 2, y, zP(y) + h)
      }
      g.computeVertexNormals()
      const m = (mat as THREE.MeshStandardMaterial) ?? new THREE.MeshStandardMaterial({ roughness: 0.55 })
      m.map = tekstura(k)
      m.transparent = true
      m.polygonOffset = true
      m.polygonOffsetFactor = -2
      m.depthWrite = false
      const s = new THREE.Mesh(g, m)
      s.receiveShadow = true
      rodzic.add(s)
      return s
    }
    const IX = [-11.7, -10.2, -8.65, -7.1, -5.6]
    const IY = 29.4
    const T = (w: number, s: number) => `${w} ${s}px InterHC, Inter, Arial, sans-serif`
    nadruk(-12.6, -4.6, 28.5, 30.2, 0.115, (c) => {
      c.fillStyle = '#C9CCCE'
      c.textAlign = 'center'
      c.font = T(600, 0.235)
      IKONY.forEach((n, i) => c.fillText(n.toUpperCase(), IX[i] + 12.6, 1.38))
      IKONY.forEach((n, i) => ikona(c, n, IX[i] + 12.6, 0.8, 0.5, '#26282B'))
    })
    IKONY.forEach((n, i) => {
      this.diody[n] = new THREE.MeshBasicMaterial({ color: '#000', opacity: 0, toneMapped: false })
      nadruk(IX[i] - 0.45, IX[i] + 0.45, IY - 0.45, IY + 0.45, 0.13, (c) => ikona(c, n, 0.45, 0.45, 0.52, '#FFFFFF'), this.diody[n], 320).renderOrder = 2
    })
    for (const [n, i] of [['status', 0], ['supplies', 3], ['pause', 1]] as [Ikona, number][]) {
      const s = new THREE.PointLight('#fff', 0, 4, 2)
      s.position.set(IX[i], IY, zP(IY) + 0.7)
      kolumna.add(s)
      this.swDiody[n] = s
    }
    // trzy jasnoszare przyciski z ciemnymi symbolami
    const PRZ = [-11.26, -8.58, -5.9]
    const PY = 15.2
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group()
      const b = siatka(new RoundedBoxGeometry(2.05, 1.2, 0.5, 4, 0.14), plast('#D3D6D7', 0.42, 0.25), g)
      const k = plotno(410, 240)
      const c = k.getContext('2d')!
      c.scale(200, 200)
      c.translate(1.025, 0.6)
      c.fillStyle = c.strokeStyle = '#2A2C2F'
      if (i === 0) {
        c.beginPath()
        c.roundRect(-0.24, -0.27, 0.17, 0.54, 0.03)
        c.roundRect(0.07, -0.27, 0.17, 0.54, 0.03)
        c.fill()
      }
      if (i === 1) {
        // rolka i etykiety
        c.lineWidth = 0.11
        c.beginPath()
        c.arc(-0.24, 0, 0.19, 0, 7)
        c.stroke()
        c.beginPath()
        c.arc(-0.24, 0, 0.06, 0, 7)
        c.fill()
        c.fillRect(0.02, -0.05, 0.22, 0.1)
        c.beginPath()
        c.moveTo(0.22, -0.17)
        c.lineTo(0.46, 0)
        c.lineTo(0.22, 0.17)
        c.fill()
        for (const y of [-0.24, 0.24]) {
          c.beginPath()
          c.arc(0.13, y, 0.085, 0, 7)
          c.fill()
        }
      }
      if (i === 2) {
        c.lineWidth = 0.15
        c.beginPath()
        c.moveTo(-0.2, -0.22)
        c.lineTo(0.2, 0.22)
        c.moveTo(0.2, -0.22)
        c.lineTo(-0.2, 0.22)
        c.stroke()
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.2), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false }))
      m.position.z = 0.256
      g.add(m)
      g.position.set(PRZ[i], PY, zP(PY) + 0.06)
      g.rotation.x = -Math.atan((zP(PY - 0.5) - zP(PY + 0.5)) / 1)
      g.userData.z = g.position.z
      kolumna.add(g)
      b.castShadow = false
      this.przyciski.push(g as unknown as THREE.Mesh)
    }
    const logoZebry = plotno(446, 112)
    {
      const q = logoZebry.getContext('2d')!
      q.drawImage(obrazy.zebra, 283, 90, 446, 112, 0, 0, 446, 112)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#E3E5E6'
      q.fillRect(0, 0, 446, 112)
    }
    nadruk(-12.6, -4.6, 12.05, 14.4, 0.115, (c) => {
      c.fillStyle = '#D9DBDC'
      c.textAlign = 'center'
      c.font = T(550, 0.3)
      ;['PAUSE', 'FEED', 'CANCEL'].forEach((n, i) => c.fillText(n, PRZ[i] + 12.6, 0.5))
      c.drawImage(logoZebry, 2.1, 1.22, 2.25, 0.565)
      c.textAlign = 'left'
      c.font = T(600, 0.4)
      c.fillText(wersja, 4.5, 1.55)
    }, undefined, 260)
    // klapka USB i znak NFC
    siatka(czolo({ x: [-10.15, -6.95], y: [4.1, 7.9], r: [0.12, 0.12, 0.12, 0.12], z: (_x, y) => naK(y, 0.05), tyl: 21, nx: 4, ny: 14 }), plast('#26282B', 0.55, 0.1), kolumna)
    nadruk(-10.15, -6.95, 4.1, 7.9, 0.07, (c) => {
      c.strokeStyle = c.fillStyle = '#4B4F54'
      c.lineWidth = 0.08
      c.beginPath()
      c.moveTo(0.85, 1.75)
      c.lineTo(2.25, 1.75)
      c.moveTo(1.2, 1.75)
      c.lineTo(1.5, 1.4)
      c.lineTo(1.8, 1.4)
      c.moveTo(1.4, 1.75)
      c.lineTo(1.7, 2.1)
      c.lineTo(1.95, 2.1)
      c.stroke()
      c.beginPath()
      c.arc(0.85, 1.75, 0.15, 0, 7)
      c.arc(1.86, 1.4, 0.1, 0, 7)
      c.rect(1.9, 2.0, 0.2, 0.2)
      c.moveTo(2.2, 1.6)
      c.lineTo(2.5, 1.75)
      c.lineTo(2.2, 1.9)
      c.fill()
      c.fillStyle = '#0C0D0E'
      c.beginPath()
      c.roundRect(0.85, 3.42, 1.5, 0.34, 0.08)
      c.fill()
    })
    {
      const k = plotno(200, 260)
      const c = k.getContext('2d')!
      c.strokeStyle = '#8B9095'
      c.lineWidth = 11
      c.strokeRect(96, 22, 78, 116)
      for (const r of [40, 66, 92]) {
        c.beginPath()
        c.arc(150, 130, r, Math.PI * 0.62, Math.PI * 0.95)
        c.stroke()
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false }))
      m.rotation.y = -Math.PI / 2
      m.position.set(X0 - 0.012, 13.3, 22.3)
      kolumna.add(m)
    }

    // ── blacha: bok z połową wierzchu
    const arkusz = (zn: 1 | -1, xs: number, yd: number, z0 = Z0 + 0.03, z1 = Z1 - 0.03, xb = X1) => {
      const s = new THREE.Shape()
      const g = 0.16
      s.moveTo(xb, yd)
      s.lineTo(xb, YT - R)
      s.absarc(xb - R, YT - R, R, 0, Math.PI / 2, false)
      s.lineTo(xs, YT)
      s.lineTo(xs, YT - g)
      s.lineTo(xb - R, YT - g)
      s.absarc(xb - R, YT - R, R - g, Math.PI / 2, 0, true)
      s.lineTo(xb - g, yd)
      const e = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 })
      e.translate(0, 0, z0)
      if (zn < 0) {
        e.scale(-1, 1, 1)
        const p = e.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < p.count; i += 3) {
          const v = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]
          p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2))
          p.setXYZ(i + 2, v[0], v[1], v[2])
        }
      }
      return wygladz(e, 0.4)
    }
    siatka(arkusz(-1, 3.65, 1.3), jasny, lewa)
    for (const z of [15.4, 1.4, -14.6]) siatka(walec(0.36, -0.14, 0.06, 0, 0, 20, 0.05), stal, lewa).position.set(X0 - 0.06, 3.3, z)
    const zawiasy = (rodzic: THREE.Object3D) => {
      for (const [a, b] of [[11.2, 15.2], [-13.2, -9.2]]) {
        const g = new THREE.CylinderGeometry(0.3, 0.3, b - a, 32)
        g.rotateX(Math.PI / 2)
        siatka(g, stal, rodzic).position.set(-3.6, YT + 0.04, (a + b) / 2)
        for (const x of [-4.55, -2.65]) siatka(new RoundedBoxGeometry(1.5, 0.1, b - a, 2, 0.04), jasny, rodzic).position.set(x, YT + 0.04, (a + b) / 2)
      }
    }
    zawiasy(lewa)

    // ── drzwi: obrót wokół zawiasu na wierzchu, dolna część składa się
    const ZAW = new THREE.Vector3(-3.6, YT + 0.05, 0)
    drzwi.userData.zaw = ZAW
    const dr = new THREE.Group()
    dr.position.copy(ZAW).multiplyScalar(-1)
    drzwi.add(dr)
    siatka(arkusz(1, XD, YT - R, undefined, undefined, XW), jasny, dr)
    const okno = prostokat(-14.3, 19.7, 16.9, 29.5, 1.7)
    siatka(boczna([[Z0 + 0.03, YS + 0.05], [Z1 - 0.03, YS + 0.05], [Z1 - 0.03, YT - R], [Z0 + 0.03, YT - R]], XW - 0.16, XW, 0, [okno]), jasny, dr)
    siatka(boczna(prostokat(-14.75, 19.25, 17.35, 29.95, 2.1), XW - 0.08, XW + 0.1, 0.05, [prostokat(-13.8, 20.2, 16.4, 29.0, 1.35)]), czarny, dr, false)
    this.oknoM = new THREE.MeshPhysicalMaterial({ color: '#3C4348', roughness: 0.05, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide })
    const szyba = new THREE.Mesh(boczna(okno, XW - 0.06, XW, 0), this.oknoM)
    dr.add(szyba)
    // przód drzwi ze skosem nad wylotem i osobnym pionowym pasem przy boku
    const YC = 22.6
    siatka(czolo({ x: [XD, 12.24 + W], y: [19.75, YT], r: [0.1, 0.06, 0.12, 0.8], z: (x, y) => zP(y) - 0.78 * sufit(YC - y - 1.6 * gladko(9.4 + W, 12.0 + W, x) ** 2), tyl: Z1, nx: 60, ny: 90, kat: 1 }), grafit, dr)
    siatka(czolo({ x: [12.31 + W, XW], y: [YS + 0.05, YT], r: [0.06, R, 0.06, 0.8], z: (_x, y) => zP(y), tyl: Z1, ny: 60, kat: 1 }), grafit, dr)
    // emblemat
    {
      const zz = zP(27.1)
      const ob = Math.atan((zP(26) - zP(28)) / 2)
      const g = new THREE.Group()
      g.position.set(4.35 + W / 2, 27.1, zz)
      g.rotation.x = -ob
      dr.add(g)
      siatka(new RoundedBoxGeometry(2.55, 2.5, 0.12, 4, 0.3), new THREE.MeshStandardMaterial({ color: '#0E0F11', roughness: 0.62, envMapIntensity: 0.4 }), g)
      const k = plotno(382, 432)
      const q = k.getContext('2d')!
      q.drawImage(obrazy.zebra, 72, 44, 191, 216, 0, 0, 382, 432)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#C9CDD0'
      q.fillRect(0, 0, 382, 432)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.83), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.5, depthWrite: false }))
      m.position.z = 0.068
      g.add(m)
    }
    siatka(czolo({ x: [XD, XW], y: [YS + 0.05, YT - 0.03], r: [0.05, R, 0.1, R], z: (_x, y) => zT(y), tyl: Z0, zn: -1, ny: 40 }), grafit, dr)
    // dolna część drzwi
    this.drzwiDol.position.set(XW - 0.05, YS, 0)
    dr.add(this.drzwiDol)
    const dd = new THREE.Group()
    dd.position.set(-XW + 0.05, -YS, 0)
    this.drzwiDol.add(dd)
    const trapez = zaokr([[-11.2, 1.1], [11.2, 1.1], [8.6, 4.0, 0.7], [-8.6, 4.0, 0.7]])
    siatka(boczna([[Z0 + 0.03, 1.3], [-11.4, 1.3], ...trapez.filter(([, y]) => y > 1.4).reverse(), [11.4, 1.3], [Z1 - 0.03, 1.3], [Z1 - 0.03, YS - 0.05], [Z0 + 0.03, YS - 0.05]], XW - 0.18, XW, 0), jasny, dd)
    siatka(boczna([[-11.6, 1.35], [11.6, 1.35], [9, 4.4], [-9, 4.4]], XW - 0.7, XW - 0.5, 0), czarny, dd)
    siatka(czolo({ x: [12.31 + W, XW], y: [1.3, YS - 0.05], r: [0.06, R, 0.25, 0.06], z: (_x, y) => zP(y), tyl: Z1, ny: 60, kat: 1 }), grafit, dd)
    siatka(czolo({ x: [XD, XW], y: [1.3, YS - 0.05], r: [0.05, R, 0.4, 0.1], z: (_x, y) => zT(y), tyl: Z0, zn: -1, ny: 40 }), grafit, tyl)

    // ── dolny przód z rynną dla etykiety
    const zA = profil([[1.3, 22.6], [4, 22.62], [5.6, 22.7], [8.3, 23.12], [8.6, 23.15], [9.6, 22.75], [11, 22.2], [12.4, 21.75], [14, 21.42], [15.5, 21.2]])
    siatka(czolo({ x: [XD, 12.24 + W], y: [1.3, 15.5], r: [0.1, 0.1, 0.25, 0.12], z: (_x, y) => zA(y), tyl: 18.6, nx: 10, ny: 90, kat: 0.35 }), grafit, przod)
    for (const x of [-1.9, 10.6 + W]) {
      const pts: THREE.Vector3[] = []
      for (let j = 0; j <= 12; j++) {
        const y = 9.6 + (j / 12) * 4.4
        pts.push(new THREE.Vector3(x, y, zA(y) - 0.005))
      }
      siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.06, 8), czarny, przod, false)
    }

    // ── spód, nóżki, tył lewej połowy
    siatka(boczna([[Z0, 1.15], [Z1, 1.15], [Z1, 1.55], [Z0, 1.55]], X0 + 0.2, XW - 0.3, 0), jasny, spod)
    for (const x of [-11, 11 + W]) for (const z of [17.2, -16.4]) siatka(new THREE.CylinderGeometry(1.0, 0.95, 1.2, 32), guma, spod).position.set(x, 0.6, z)
    siatka(czolo({ x: [X0, XD - 0.05], y: [1.3, YT - 0.03], r: [R, 0.05, 0.4, R], z: (_x, y) => zT(y), tyl: Z0, zn: -1, ny: 60 }), grafit, tyl)

    // ── ścianka komory
    siatka(boczna([[-18.6, 1.5], [20.7, 1.5], [20.7, 31.4], [19.6, 32], [-17.8, 32], [-18.6, 31]], SCIANA - 0.16, SCIANA, 0), sczern, sciana)
    for (const [z, y] of [[19.9, 27], [15, 26.1], [8.7, 29.8], [8.7, 22.6], [4.3, 26.1], [0.2, 28.5], [0.2, 23.7], [-1.2, 21.1], [16.8, 14.7], [14.8, 12.8], [-1.2, 3.9]]) {
      siatka(walec(0.42, SCIANA, SCIANA + 0.16, y, z, 24, 0.04), stal, sciana)
      siatka(walec(0.2, SCIANA + 0.1, SCIANA + 0.26, y, z, 6, 0.02), ramaM, sciana)
    }
    for (const z of [13.2, -11.2]) siatka(new RoundedBoxGeometry(0.2, 3, 5, 2, 0.06), stal, sciana).position.set(SCIANA + 0.1, 30.2, z)
    // podłużny zderzak nad czujnikiem
    siatka(boczna(prostokat(5.6, 18.0, 9.0, 19.5, 0.74), SCIANA, SCIANA + 1.4, 0.2), ramaM, sciana)

    // ── mechanizm stały
    this.g.add(this.mech)
    const M = this.mech
    this.walecStary = [siatka(walec(0.75, -2.0, 10.4 + W, 16.0, 19.35), guma, M), siatka(walec(0.26, -3.9, 11.4 + W, 16.0, 19.35, 24), stal, M)]
    siatka(boczna(zaokr([[20.35, 14.9], [20.9, 15.6, 0.1], [20.85, 16.72, 0.12], [20.3, 16.78, 0.1], [20.2, 15.6]]), -2.3, 10.6 + W, 0.04), metal, M)
    // rama z łożyskiem po stronie drzwi i słupek
    siatka(boczna(zaokr([[20.5, 11.8, 0.3], [20.5, 17.3, 0.5], [18.1, 17.3, 0.5], [18.1, 11.8, 0.3]]), 11.0 + W, 11.9 + W, 0.12), jasnySz, M)
    siatka(walec(0.62, 11.85 + W, 12.05 + W, 16.0, 19.3, 32, 0.05), stal, M)
    siatka(walec(0.3, 11.85 + W, 12.0 + W, 13.7, 19.3, 24, 0.04), stal, M)
    siatka(boczna(zaokr([[20.1, 1.6], [20.1, 11.9], [18.5, 11.9], [18.5, 1.6]]), 11.1 + W, 11.5 + W, 0.06), ramaM, M)
    siatka(boczna(zaokr([[20.2, 15.2, 0.2], [20.2, 17.4, 0.3], [18.4, 17.4, 0.3], [18.4, 15.2, 0.2]]), -3.5, -2.35, 0.1), jasnySz, M)
    // rynna pod etykietami między czujnikiem i wałkiem
    siatka(boczna(zaokr([[18.0, 16.05, 0.2], [12.2, 14.35, 0.2], [12.2, 13.9, 0.1], [15.6, 12.4, 0.4], [18.2, 12.4, 0.2]]), SCIANA, 9.8 + W, 0.08), ramaM, M)
    for (let i = 0; i < 7 + Math.round(W / 1.9); i++) siatka(boczna([[17.8, 16.06], [12.6, 14.54], [12.6, 14.44], [17.8, 15.96]], -2.9 + i * 1.9, -2.74 + i * 1.9, 0), szaryM, M)

    // ── belka docisku: stoi w miejscu, obraca się dźwignia
    this.g.add(this.belka)
    const D = this.belka
    siatka(walec(1.15, SCIANA, 10.1 + W, BAR[1], BAR[0], 48, 0.2), szaryM, D)
    siatka(walec(1.32, 10.1 + W, 11.9 + W, BAR[1], BAR[0], 48, 0.22), ramaM, D)
    for (const x of [KX0, KX1]) siatka(new THREE.CylinderGeometry(0.85, 1.0, 1.6, 40), szaryM, D).position.set(x, 22.6, 19.3)
    siatka(new RoundedBoxGeometry(W ? 7.5 : 4.4, 3.4, 0.25, 2, 0.06), ramaM, D).position.set(W ? (KX0 + KX1) / 2 : 3.8, 21.6, 18.6)
    this.dzwignia.position.set(0, BAR[1], BAR[0])
    D.add(this.dzwignia)
    siatka(boczna(zaokr([[0.95, 0.2], [0.9, -1.6, 0.6], [0.35, -2.7, 0.5], [0.75, -3.9, 0.4], [-0.35, -4.25, 0.5], [-0.95, -3.0, 0.8], [-1.0, 0.2]]), 10.35 + W, 11.65 + W, 0.14), ramaM, this.dzwignia)
    siatka(boczna(zaokr([[1.04, -1.15, 0.1], [0.5, -2.7, 0.5], [0.94, -3.85, 0.1], [0.6, -3.95, 0.1], [0.2, -2.7, 0.5], [0.72, -1.2, 0.1]]), 10.45 + W, 11.55 + W, 0.04), zloty, this.dzwignia)
    siatka(walec(0.28, 11.6 + W, 11.75 + W, -1.5, -0.2, 24, 0.04), stal, this.dzwignia)

    // ── głowica z pokrętłami docisku (obrót wokół tylnej osi)
    this.glowica.position.set(0, GL_OS[1], GL_OS[0])
    this.g.add(this.glowica)
    const gl = new THREE.Group()
    gl.position.set(0, -GL_OS[1], -GL_OS[0])
    this.glowica.add(gl)
    siatka(boczna(zaokr([[20.2, 17.35, 0.2], [20.2, 18.2, 0.2], [9.3, 18.35, 0.3], [9.0, 16.3, 0.4], [10.4, 16.0, 0.4], [12.4, 16.75, 0.4]]), -3.4, 10.6 + W, 0.1), ramaM, gl)
    siatka(boczna(zaokr([[14.2, 18.3], [14.2, 19.4, 0.3], [11.4, 19.4, 0.3], [11.4, 18.3]]), W ? KX0 + 0.6 : 1.2, W ? KX1 - 0.6 : 6.4, 0.08), szaryM, gl)
    siatka(walec(0.5, 10.55 + W, 10.8 + W, GL_OS[1], GL_OS[0], 24, 0.04), stal, gl)
    siatka(walec(0.24, 10.7 + W, 10.9 + W, GL_OS[1], GL_OS[0], 6, 0.03), ramaM, gl)
    siatka(boczna(zaokr([[20.35, 17.05, 0.1], [19.4, 16.93, 0.1], [16.6, 17.1, 0.1], [16.6, 17.5], [20.35, 17.5]]), -2.2, 10.4 + W, 0.05), stal, gl)
    siatka(boczna([[20.2, 17.0], [19.3, 16.9], [18.2, 17.02], [18.2, 17.06], [19.3, 16.94], [20.2, 17.04]], -2.1, 10.3 + W, 0), new THREE.MeshPhysicalMaterial({ color: '#7A4A20', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), gl)
    // szeroka, błyszcząca listwa z przodu, taka jak na zdjęciach
    siatka(boczna(zaokr([[20.35, 17.0, 0.1], [20.85, 16.98, 0.1], [21.15, 18.75, 0.12], [20.55, 18.95, 0.12]]), -2.6, 10.9 + W, 0.05), metal, gl)
    for (const x of [-2.75, 10.8 + W]) siatka(walec(0.34, x, x + 0.3, 18.3, 20.8, 6, 0.05), stal, gl)
    siatka(boczna(zaokr([[19.2, 18.9, 0.1], [19.6, 18.9, 0.1], [19.6, 19.5, 0.1], [19.2, 19.5, 0.1]]), -1.6, 9.8 + W, 0.04), stal, gl)
    const toczone = (p: [number, number][], seg = 64) => wygladz(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), 0.5)
    const pokr: THREE.Mesh[][] = []
    for (const x of [KX0, KX1]) {
      siatka(toczone([[0, 18.2], [1.12, 18.2], [1.12, 19.8], [0, 19.8]]), jasnySz, gl).position.set(x, 0, 19.0)
      const zl = [siatka(toczone([[1.1, 19.4], [1.4, 19.4], [1.42, 19.5], [1.38, 19.66], [1.2, 19.72], [1.1, 21.5], [0.9, 21.55], [0, 21.55]]), zloty, gl)]
      zl[0].position.set(x, 0, 19.0)
      for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.3
        const z = siatka(new RoundedBoxGeometry(0.14, 0.45 + 0.1 * (i % 3), 0.2, 2, 0.05), zloty, gl)
        z.position.set(x + 1.24 * Math.sin(a), 19.95, 19.0 + 1.24 * Math.cos(a))
        z.rotation.y = a
        zl.push(z)
      }
      pokr.push(zl)
    }

    // ── czujnik etykiet: układ belki (z wzdłuż toru, y prostopadle do taśmy)
    this.g.add(this.czujnik)
    const C = this.czujnik
    const czM = plast('#3A3E44', 0.48, 0.18)
    const czJ = plast('#565B62', 0.48, 0.18)
    const XP = 10.6 + W
    siatka(boczna(zaokr([[1.75, -0.3, 0.12], [1.72, -4.0, 0.15], [-1.5, -4.35, 0.15], [-2.6, -2.2, 0.1], [-2.75, -0.3, 0.12]]), SCIANA, XP, 0.08), czM, C)
    // żeberka na tylnej krawędzi, po których wjeżdżają etykiety
    for (let i = 0; i < 16 + Math.round(W / 0.82); i++) siatka(new THREE.TorusGeometry(0.32, 0.09, 10, 20, Math.PI), czJ, C).position.set(-3.1 + i * 0.82, -0.5, -2.62)
    siatka(boczna(prostokat(-2.95, -1.0, -2.6, -0.55, 0.08), SCIANA, XP - 0.2, 0.04), czJ, C)
    siatka(boczna(zaokr([[1.9, 0.75, 0.2], [1.9, -4.15, 0.2], [-1.6, -4.5, 0.2], [-2.85, -2.2, 0.2], [-2.9, -0.35, 0.2], [1.0, -0.35], [1.1, 0.75, 0.2]]), XP - 0.02, XP + 0.42, 0.1), czJ, C)
    // tylna ścianka ze szczeliną suwaka: między (−2.6, −2.2) i (−1.5, −4.35)
    {
      const a = Math.atan2(-4.35 + 2.2, -1.5 + 2.6)
      const w = new THREE.Group()
      w.position.set(0, -3.28, -2.05)
      // oś z grupy wychodzi ze ścianki do tyłu i w dół
      w.rotation.x = Math.PI - (Math.PI / 2 + a)
      C.add(w)
      w.rotation.set(0, 0, 0)
      const n = new THREE.Vector3(0, Math.cos(a) * -1, Math.sin(a)).normalize()
      w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
      siatka(new RoundedBoxGeometry(12.6 + W, 0.95, 0.06, 2, 0.02), czJ, w, false).position.set(3.6 + W / 2, 0, 0.02)
      siatka(new RoundedBoxGeometry(12.0 + W, 0.6, 0.08, 2, 0.02), new THREE.MeshStandardMaterial({ color: '#0D0E10', roughness: 0.8 }), w, false).position.set(3.6 + W / 2, 0, 0.03)
      for (const x of [-3.1, 10.15 + W]) {
        siatka(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24).rotateX(Math.PI / 2), stal, w).position.set(x, 0, 0.08)
        siatka(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 6).rotateX(Math.PI / 2), ramaM, w).position.set(x, 0, 0.08)
      }
      const s = new THREE.Group()
      w.add(s)
      siatka(new RoundedBoxGeometry(1.75, 1.15, 0.75, 4, 0.14), zloty, s).position.set(0, 0, 0.42)
      for (let i = -2; i <= 2; i++) siatka(new RoundedBoxGeometry(0.12, 0.85, 0.12, 2, 0.04), zloty, s).position.set(i * 0.27, 0, 0.82)
      siatka(new RoundedBoxGeometry(0.9, 0.5, 0.4, 2, 0.1), zloty, s).position.set(-1.1, 0.12, 0.2)
      this.poZeruj.push(() => (s.position.x = this.ruchome.position.x))
      this.suwakG = s
    }
    // górna belka z wargą nad wiązką
    C.add(this.belkaG)
    siatka(boczna(zaokr([[-0.14, 0.42, 0.1], [-2.7, 0.42, 0.2], [-2.75, 1.6, 0.3], [-1.95, 3.1, 0.6], [-0.6, 3.1, 0.5], [-0.14, 2.5, 0.3]]), SCIANA, XP - 0.5, 0.08), czM, this.belkaG)
    siatka(boczna(prostokat(-2.0, 1.2, -0.6, 2.6, 0.4), XP - 0.55, XP - 0.3, 0.06), czJ, this.belkaG)
    siatka(walec(0.34, XP - 0.35, XP - 0.2, 1.9, -1.3, 24, 0.04), stal, this.belkaG)
    // światło: nadajnik w dolnej belce, odbiornik w wardze górnej
    const R2 = this.ruchome
    C.add(R2)
    const soczewka = (y: number, rodzic: THREE.Object3D) => {
      siatka(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 48), czarny, rodzic).position.set(0, y, CZUJ.t)
      const m = new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false })
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.06, 48), m)
      s.position.set(0, y, CZUJ.t)
      rodzic.add(s)
      return m
    }
    const nad = soczewka(-0.3, R2)
    // promień gaśnie ku górze
    const grad = plotno(4, 256)
    {
      const c = grad.getContext('2d')!
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, 'rgba(255,255,255,0)')
      g.addColorStop(0.55, 'rgba(255,255,255,.42)')
      g.addColorStop(1, 'rgba(255,255,255,.95)')
      c.fillStyle = g
      c.fillRect(0, 0, 4, 256)
    }
    const mS = new THREE.MeshBasicMaterial({ map: tekstura(grad), color: ZIELONY, transparent: true, depthWrite: false, toneMapped: false })
    const slup = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 1, 48, 1, true), mS)
    const rad = plotno(256, 256)
    {
      const c = rad.getContext('2d')!
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(0.35, 'rgba(255,255,255,.62)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
    }
    const plaska = (mat: THREE.Material, g: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(g, mat)
      m.rotation.x = -Math.PI / 2
      m.renderOrder = 3
      R2.add(m)
      return m
    }
    const mP = new THREE.MeshBasicMaterial({ color: ZIELONY, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })
    const mO = new THREE.MeshBasicMaterial({ map: tekstura(rad), color: ZIELONY, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 })
    const plama = plaska(mP, new THREE.CircleGeometry(0.29, 48))
    const poswiata = plaska(mO, new THREE.CircleGeometry(0.8, 48))
    const swiatlo = new THREE.PointLight('#fff', 0, 7, 2)
    R2.add(slup, swiatlo)
    this.sw = { slup, mS, plama, mP, poswiata, mO, nad, swiatlo }

    // ── napinacz (dancer): żebrowany wałek i wygięta blaszka
    this.g.add(this.napinacz)
    {
      const N = this.napinacz
      siatka(walec(0.62, SCIANA, 10.2 + W, 14.75, 5.8, 32), szaryM, N)
      for (let i = 0; i < 17 + Math.round(W / 0.8); i++) siatka(walec(0.78, -3.2 + i * 0.8, -2.8 + i * 0.8, 14.75, 5.8, 32, 0.1), czJ, N)
      siatka(boczna(prostokat(4.6, 13.75, 7.0, 15.9, 0.6), 10.2 + W, 10.75 + W, 0.12), ramaM, N)
      siatka(walec(0.62, 10.7 + W, 10.9 + W, 14.75, 5.8, 32, 0.06), stal, N)
      const g: [number, number][] = [[5.0, 15.35], [3.2, 15.15], [1.6, 15.2], [0.5, 15.75], [0.05, 16.6]]
      const kr = new THREE.CatmullRomCurve3(g.map(([z, y]) => new THREE.Vector3(0, y, z)))
      const pk = kr.getPoints(28)
      siatka(boczna([...pk.map((p) => [p.z, p.y] as [number, number]), ...pk.slice().reverse().map((p) => [p.z + 0.02, p.y + 0.16] as [number, number])], SCIANA + 0.2, 9.6 + W, 0, [], 0.6), ramaM, N)
    }

    // ── prowadnica przy brzegu etykiet (x = położenie krawędzi)
    this.g.add(this.prowadnica)
    {
      const P = new THREE.Group()
      P.position.set(0, CZUJ.y, CZUJ.z)
      P.rotation.x = -CZUJ.kat
      this.prowadnica.add(P)
      siatka(boczna(zaokr([[2.25, 0.9, 0.3], [3.3, 0.55, 0.3], [3.1, -3.4, 0.2], [2.0, -3.5, 0.2]]), 0.02, 0.32, 0.06), szaryM, P)
      siatka(boczna(zaokr([[2.0, -3.0, 0.15], [3.2, -3.0, 0.15], [3.2, -4.3, 0.2], [2.0, -4.3, 0.2]]), -0.35, 0.75, 0.1), ramaM, P)
      siatka(new RoundedBoxGeometry(0.95, 0.95, 0.24, 3, 0.1), zloty, P).position.set(0.2, -3.65, 3.24)
    }

    // ── wieszak, rolka etykiet
    this.g.add(this.wieszak)
    {
      const W = this.wieszak
      siatka(boczna(prostokat(-16.6, 4.2, -9.2, 29.2, 0.3), SCIANA, SCIANA + 0.35, 0.08), szaryM, W)
      siatka(boczna(prostokat(-13.6, 6, -12.2, 28, 0.6), SCIANA + 0.3, SCIANA + 0.42, 0.03), czarny, W)
      siatka(boczna(zaokr([[-14.6, 20.9, 0.2], [-14.6, 22.1, 0.4], [-11.2, 22.1, 0.4], [-11.2, 20.9, 0.2], [-12.0, 19.2, 0.3], [-13.8, 19.2, 0.3]]), SCIANA + 0.3, 11.2 + this.W, 0.1), ramaM, W)
      siatka(new RoundedBoxGeometry(11.5 + this.W, 0.1, 0.55, 2, 0.04), czarny, W).position.set(4.2 + this.W / 2, 22.14, -12.9)
      // ogranicznik rolki przesuwa się z szerokością etykiet
      this.ogranicznik = [siatka(new THREE.CylinderGeometry(0.78, 0.82, 3.5, 40), ramaM, W), siatka(new THREE.CylinderGeometry(0.62, 0.78, 0.25, 40), szaryM, W)]
      this.ogranicznik[0].position.set(ET_X + this.SZ + 0.95, 23.85, -12.9)
      this.ogranicznik[1].position.set(ET_X + this.SZ + 0.95, 25.7, -12.9)
    }
    const teks = Object.fromEntries(
      (['puste', 'druk', 'adres', 'otwor', 'gotowe'] as Rodzaj[]).map((r) => [
        r,
        [true, false].map((w) => {
          const k = plotno(Math.round(SZER * SK), Math.round(SKOK * SK))
          rysujTasme(k.getContext('2d')!, r, w)
          return tekstura(k, true)
        }),
      ])
    ) as unknown as Record<Rodzaj, [THREE.Texture, THREE.Texture]>
    // tekstury dla innych szerokości i rodzajów powstają, gdy są pierwszy raz potrzebne
    const teksSz = new Map<string, [THREE.Texture, THREE.Texture]>()
    const teksDla: Teks = (r, szer) => {
      if (szer === SZER && teks[r]) return teks[r]
      const kl = `${r}|${szer.toFixed(2)}`
      let t = teksSz.get(kl)
      if (!t) {
        t = [true, false].map((w) => {
          const k = plotno(Math.round(szer * SK), Math.round(SKOK * SK))
          rysujTasme(k.getContext('2d')!, r, w, szer)
          return tekstura(k, true)
        }) as unknown as [THREE.Texture, THREE.Texture]
        teksSz.set(kl, t)
      }
      return t
    }
    this.rolka.position.set(0, ROLKA.y, ROLKA.z)
    this.g.add(this.rolka)
    {
      const g = new THREE.CylinderGeometry(ROLKA.r, ROLKA.r, this.SZ, 160, 1, true)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i) * 12)
      g.rotateZ(-Math.PI / 2)
      g.translate(ET_X + this.SZ / 2, 0, 0)
      siatka(g, new THREE.MeshStandardMaterial({ map: teksDla('puste', this.SZ)[0], roughness: 0.62 }), this.rolka)
      const k = plotno(1400, 1400)
      const c = k.getContext('2d')!
      c.fillStyle = '#F3F1EA'
      c.fillRect(0, 0, 1400, 1400)
      let l = 3
      const los = () => (l = (l * 16807) % 2147483647) / 2147483647
      for (let r = 260; r < 700; r += 2.2) {
        const j = los()
        c.strokeStyle = `rgba(120,100,60,${0.05 + 0.16 * j})`
        c.lineWidth = 1 + j * 0.9
        c.beginPath()
        c.arc(700 + (j - 0.5) * 1.2, 700, r, 0, 7)
        c.stroke()
      }
      const mb = new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.72, side: THREE.DoubleSide })
      const rd = new THREE.MeshStandardMaterial({ color: '#A67C50', roughness: 0.85, side: THREE.DoubleSide })
      for (const x of [ET_X, ET_X + this.SZ]) {
        const p = siatka(new THREE.RingGeometry(ROLKA.rd, ROLKA.r, 160, 1), mb, this.rolka)
        p.rotation.y = Math.PI / 2
        p.position.x = x
        const q = siatka(new THREE.RingGeometry(ROLKA.rd - 0.32, ROLKA.rd, 96, 1), rd, this.rolka)
        q.rotation.y = Math.PI / 2
        q.position.x = x
      }
      const w = new THREE.CylinderGeometry(ROLKA.rd - 0.32, ROLKA.rd - 0.32, this.SZ, 96, 1, true)
      w.rotateZ(-Math.PI / 2)
      siatka(w, rd, this.rolka).position.x = ET_X + this.SZ / 2
    }

    // ── trzpienie taśmy barwiącej
    this.g.add(this.trzpienie)
    {
      const Tz = this.trzpienie
      siatka(walec(3.6, SCIANA, SCIANA + 0.5, TRZ_P[1], TRZ_P[0], 72, 0.12), szaryM, Tz)
      siatka(walec(2.55, SCIANA + 0.4, 6.6 + W, TRZ_P[1], TRZ_P[0], 64, 0.1), ramaM, Tz)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2
        for (const x of W ? [-1.6, 3.6, 3.6 + W] : [-1.6, 3.6]) {
          const m = siatka(new RoundedBoxGeometry(1.1, 0.12, 0.8, 2, 0.04), czarny, Tz)
          m.position.set(x, TRZ_P[1] + 2.53 * Math.sin(a), TRZ_P[0] + 2.53 * Math.cos(a))
          m.rotation.x = -a + Math.PI / 2
        }
      }
      // bursztynowe pokrętło z dwoma okienkami
      const zar = new THREE.Shape()
      const n = 16
      for (let i = 0; i < n * 4; i++) {
        const a = (i / (n * 4)) * Math.PI * 2
        const r = i % 4 < 3 ? 3.0 : 2.86
        i ? zar.lineTo(r * Math.cos(a), r * Math.sin(a)) : zar.moveTo(r * Math.cos(a), r * Math.sin(a))
      }
      zar.closePath()
      for (const zn of [1, -1]) {
        const d = new THREE.Path()
        ;[[-0.5, 1.35], [0.5, 1.35], [0.78, 2.2], [-0.78, 2.2]].forEach(([a, b], i) => (i ? d.lineTo(a, b * zn) : d.moveTo(a, b * zn)))
        zar.holes.push(d)
      }
      const g = new THREE.ExtrudeGeometry(zar, { depth: 2.5, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelOffset: -0.1, bevelSegments: 3, curveSegments: 24 })
      g.rotateY(Math.PI / 2)
      siatka(wygladz(g, 0.5), bursztyn, Tz).position.set(6.4 + W, TRZ_P[1], TRZ_P[0])
      siatka(walec(0.95, 8.95 + W, 9.2 + W, TRZ_P[1], TRZ_P[0], 48, 0.08), bursztyn, Tz)
      siatka(walec(0.45, 9.1 + W, 9.3 + W, TRZ_P[1], TRZ_P[0], 6, 0.04), stal, Tz)
      siatka(boczna(zaokr([[4.0, 26.1, 1.2], [1.6, 28.5, 0.9], [-0.8, 26.1, 1.2], [1.6, 23.7, 0.9]]), SCIANA, SCIANA + 0.4, 0.1), szaryM, Tz)
      siatka(walec(1.25, SCIANA + 0.3, 7.4 + W, TRZ_T[1], TRZ_T[0], 48, 0.1), czarny, Tz)
      for (const x of [0.2, 3.6 + W]) siatka(walec(1.34, x, x + 0.3, TRZ_T[1], TRZ_T[0], 48, 0.06), ramaM, Tz)
      siatka(walec(0.5, 7.35 + W, 7.5 + W, TRZ_T[1], TRZ_T[0], 24, 0.05), szaryM, Tz)
    }
    // ── taśma barwiąca
    this.g.add(this.kalka)
    {
      const kr = plotno(1024, 1024)
      const c = kr.getContext('2d')!
      c.fillStyle = '#1B1C1F'
      c.fillRect(0, 0, 1024, 1024)
      let l = 5
      const los = () => (l = (l * 16807) % 2147483647) / 2147483647
      for (let r = 180; r < 512; r += 1.6) {
        c.strokeStyle = `rgba(${los() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + 0.1 * los()})`
        c.lineWidth = 1 + los()
        c.beginPath()
        c.arc(512, 512, r, 0, Math.PI * 2)
        c.stroke()
      }
      const bokM = new THREE.MeshPhysicalMaterial({ map: tekstura(kr), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      const zwM = new THREE.MeshPhysicalMaterial({ color: '#0C0D0F', roughness: 0.3, clearcoat: 0.75, clearcoatRoughness: 0.14, envMapIntensity: 1.5 })
      const tekt = new THREE.MeshStandardMaterial({ color: '#B58A5A', roughness: 0.86, side: THREE.DoubleSide })
      for (const [gr, [z, y], r, rd] of [[this.rolkaK, TRZ_T, RZ, 1.55], [this.gilzaK, TRZ_P, RN, 2.85]] as [THREE.Group, [number, number], number, number][]) {
        gr.position.set(KAL_X, y, z)
        this.kalka.add(gr)
        const cyl = new THREE.CylinderGeometry(r, r, this.KS - 0.06, 128, 1, true)
        cyl.rotateZ(-Math.PI / 2)
        siatka(cyl, zwM, gr).position.x = this.KS / 2
        const tu = new THREE.CylinderGeometry(rd - 0.2, rd - 0.2, this.KS + 0.1, 96, 1, true)
        tu.rotateZ(-Math.PI / 2)
        siatka(tu, tekt, gr).position.x = this.KS / 2
        for (const x of [0.03, this.KS - 0.03]) {
          const p = siatka(new THREE.RingGeometry(rd, r, 128, 1), bokM, gr)
          p.rotation.y = Math.PI / 2
          p.position.x = x
          const q = siatka(new THREE.RingGeometry(rd - 0.2, rd, 96, 1), tekt, gr)
          q.rotation.y = Math.PI / 2
          q.position.x = x
        }
      }
      this.kalka.add(this.blona.g)
      this.blona.ustaw(-1, TORK.L + 2, TORK.p, KAL_X, this.KS)
    }

    this.tasma = new Wstega(teksDla, 240, 6, seria)
    this.tasma2 = new Wstega(teksDla, 240)
    this.g.add(this.tasma.g, this.tasma2.g)
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(12, (12 * EK_H) / EK_W), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide }))
      m.castShadow = true
      this.planszeEk.push(m)
      this.g.add(m)
    }
    if (seria) {
      // ════════ części serii „jedna usterka = jeden film” (ZT411 i ZT421) ════════
      this.dod = new Dodatki(this)
      this.wydruk = new Wstega(teksDla, 160, 6, true)
      this.g.add(this.wydruk.g)
      for (let i = 0; i < 3; i++) {
        const t = new Wstega(teksDla, 160, 6, true)
        this.tasmy.push(t)
        this.g.add(t.g)
      }
      // siódma plansza ekranu (lot przez menu używa siedmiu)
      {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(12, (12 * EK_H) / EK_W), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide }))
        m.castShadow = true
        this.planszeEk.push(m)
        this.g.add(m)
      }
      const czk = plotno(4, 4)
      czk.getContext('2d')!.fillRect(0, 0, 4, 4)
      this.czern = tekstura(czk)

      // ── wałek dociskowy: obraca się, może być brudny (klej z etykiet)
      const XW0 = -2.0
      const XW1 = 10.4 + W
      this.WALEK = [(XW0 + XW1) / 2, 16.0, 19.35]
      M.remove(...this.walecStary)
      M.add(this.walek)
      {
        const Wg = new THREE.Group()
        Wg.position.set(-this.WALEK[0], -this.WALEK[1], -this.WALEK[2])
        this.walek.add(Wg)
        siatka(walec(0.75, XW0, XW1, 16.0, 19.35), guma, Wg)
        siatka(walec(0.26, -3.9, 11.4 + W, 16.0, 19.35, 24), stal, Wg)
        // sześciokątna końcówka po stronie drzwi: po niej widać, że wałek się kręci
        siatka(walec(0.55, XW1 + 0.02, XW1 + 0.4, 16.0, 19.35, 6, 0.06), ramaM, Wg)
        // klej z etykiet: plamy na gumie, od x do prawego końca
        const k = plotno(512, 2048)
        const c = k.getContext('2d')!
        let l = 17
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < 700; i++) {
          const x = los() * 512
          const y = los() * 2048
          const rr = 6 + 26 * los() ** 2
          const gr = c.createRadialGradient(x, y, 0, x, y, rr)
          const a = 0.3 + 0.5 * los()
          gr.addColorStop(0, `rgba(205,196,170,${a})`)
          gr.addColorStop(1, 'rgba(205,196,170,0)')
          c.fillStyle = gr
          c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
        }
        const t = tekstura(k, true)
        const g = new THREE.CylinderGeometry(0.762, 0.762, 1, 96, 1, true)
        g.rotateZ(-Math.PI / 2)
        g.translate(0.5, 0, 0)
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, depthWrite: false }))
        m.position.set(0, 16.0, 19.35)
        m.renderOrder = 1
        Wg.add(m)
        this.brudW = { m, t, a: XW0, b: XW1 }
      }

      // ── pokrętła docisku: złote części dawnych pokręteł obracają się wokół pionowej osi, skala 1–4 unosi się obok
      ;[KX0, KX1].forEach((x, i) => {
        const p = new THREE.Group()
        p.position.set(x, 0, 19.0)
        gl.add(p)
        for (const m of pokr[i]) {
          m.position.x -= x
          m.position.z -= 19.0
          p.add(m)
        }
        this.pokretla.push(p)
        const sk = new THREE.Group()
        sk.position.set(x, 20.3, 19.0)
        gl.add(sk)
        const n: { m: THREE.Mesh; v: number; b: number }[] = []
        for (let v = 1; v <= 4; v += 0.5) {
          const cal = v % 1 === 0
          const kk = plotno(512, 320)
          const c = kk.getContext('2d')!
          c.fillStyle = '#FFFFFF'
          c.textAlign = 'center'
          c.font = `${cal ? 800 : 700} ${cal ? 290 : 200}px InterHC, Inter, Arial, sans-serif`
          c.letterSpacing = '-8px'
          c.fillText(String(v).replace('.', ','), 252, cal ? 262 : 230)
          const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: tekstura(kk), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }))
          m.renderOrder = 3
          sk.add(m)
          n.push({ m, v, b: cal ? 1 : 1.16 })
        }
        const tr = new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0, 0.34)])
        const wsk = new THREE.Mesh(new THREE.ShapeGeometry(tr), new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }))
        wsk.renderOrder = 3
        sk.add(wsk)
        this.skale.push({ g: sk, n, wsk })
      })

      // ── osad na brązowym pasku grzejnym (dwie ścianki paska), od x do prawego końca
      {
        const k = plotno(2480, 220)
        const cb = k.getContext('2d')!
        let l = 11
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < 900; i++) {
          const r = 4 + 34 * los() ** 2
          const x = los() * 2480
          const y = 110 + (los() + los() - 1) * 88
          const g = cb.createRadialGradient(x, y, 0, x, y, r)
          const a = 0.16 + 0.4 * los()
          g.addColorStop(0, `rgba(16,15,15,${a})`)
          g.addColorStop(1, 'rgba(16,15,15,0)')
          cb.fillStyle = g
          cb.save()
          cb.translate(x, y)
          cb.scale(2.2, 1)
          cb.translate(-x, -y)
          cb.fillRect(x - r, y - r, 2 * r, 2 * r)
          cb.restore()
        }
        const tb = tekstura(k)
        for (const [z0, y0, z1, y1, v0, v1] of [
          [20.2, 17.0, 19.3, 16.9, 0, 0.5],
          [19.3, 16.9, 18.2, 17.02, 0.5, 1],
        ]) {
          const go = new THREE.BufferGeometry()
          const e = 0.018
          const X3 = [-2.0, -2.0, 10.2 + W]
          go.setAttribute('position', new THREE.Float32BufferAttribute([...X3.flatMap((x) => [x, y0 - e, z0]), ...X3.flatMap((x) => [x, y1 - e, z1])], 3))
          go.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 0, v0, 1, v0, 0, v1, 0, v1, 1, v1], 2))
          go.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 1, 0, 1, 1].flatMap((a) => [1, 1, 1, a]), 4))
          go.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5])
          go.computeVertexNormals()
          const o = siatka(go, new THREE.MeshStandardMaterial({ map: tb, transparent: true, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false }), gl, false)
          o.renderOrder = 1
          this.osad.push(o)
        }
      }

      // ── patyczek do czyszczenia: wata w początku układu, trzonek w dół i do przodu
      this.g.add(this.patyczek)
      {
        const w = siatka(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 }), this.patyczek)
        w.scale.set(0.36, 0.36, 0.95)
        const t = siatka(new THREE.CylinderGeometry(0.11, 0.11, 13, 20), new THREE.MeshStandardMaterial({ color: '#F4F1E8', roughness: 0.6 }), this.patyczek)
        t.rotation.x = Math.PI / 2
        t.position.z = 7.2
      }

      // ── gilotyna: obudowa przed wałkiem ze szczeliną na etykiety, osłona na śrubie, nóż w kształcie V
      this.g.add(this.gilotyna)
      {
        const G = this.gilotyna
        const x0 = -3.3
        const x1 = 12.0 + W
        const obud = plast('#1E2023', 0.55, 0.1)
        // boki i dno obudowy
        for (const [a, b] of [[x0, x0 + 0.5], [x1 - 0.5, x1]]) siatka(boczna(zaokr([[20.95, 15.65, 0.1], [23.9, 15.65, 0.3], [23.9, 19.45, 0.3], [20.95, 19.45, 0.1]]), a, b, 0.06), obud, G)
        siatka(boczna(zaokr([[20.95, 15.65, 0.1], [23.9, 15.65, 0.2], [23.9, 16.35, 0.1], [20.95, 16.35, 0.1]]), x0, x1, 0.06), obud, G)
        siatka(boczna(zaokr([[20.95, 18.8, 0.1], [23.9, 18.8, 0.2], [23.9, 19.45, 0.1], [20.95, 19.45, 0.1]]), x0, x1, 0.06), obud, G)
        // nóż: stała dolna listwa i ruchome ostrze w kształcie V
        siatka(boczna([[21.5, 16.35], [23.2, 16.35], [23.2, 16.62], [21.5, 16.5]], x0 + 0.5, x1 - 0.5, 0.02), stal, G)
        const noz = new THREE.Group()
        G.add(noz)
        {
          const sh = new THREE.Shape()
          const xm = (x0 + x1) / 2
          sh.moveTo(x0 + 0.6, 1.4)
          sh.lineTo(x0 + 0.6, 0.35)
          sh.lineTo(xm, 0)
          sh.lineTo(x1 - 0.6, 0.35)
          sh.lineTo(x1 - 0.6, 1.4)
          sh.closePath()
          const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false })
          g.rotateX(0)
          const m = siatka(g, metal, noz)
          m.position.set(0, 0, 0)
          noz.position.set(0, 17.15, 22.3)
        }
        this.sr.noz = noz
        // osłona: płyta z przodu ze szczeliną, przykręcona radełkowaną śrubą
        const os = new THREE.Group()
        G.add(os)
        siatka(boczna([[23.9, 17.15], [24.15, 17.15], [24.15, 19.45], [23.9, 19.45]], x0, x1, 0.05), obud, os)
        siatka(boczna([[23.9, 15.65], [24.15, 15.65], [24.15, 16.75], [23.9, 16.75]], x0, x1, 0.05), obud, os)
        siatka(walec(0.55, x1 - 2.2, x1 - 2.2 + 0.01, 0, 0, 24, 0), stal, os).visible = false
        const sr = siatka(new THREE.CylinderGeometry(0.42, 0.42, 0.45, 24), stal, os)
        sr.rotation.x = Math.PI / 2
        sr.position.set(x1 - 1.6, 18.3, 24.35)
        this.sr.oslona = os
      }

      // ── kabel głowicy: wtyczka na wierzchu głowicy, wiązka do ścianki
      gl.add(this.kabelGlowicy)
      {
        const K = this.kabelGlowicy
        const xw = 3.2 + W / 2
        siatka(new RoundedBoxGeometry(3.4, 0.5, 1.1, 2, 0.08), plast('#EDEDE6', 0.6, 0), gl).position.set(xw, 18.55, 12.4)
        const wt = new THREE.Group()
        K.add(wt)
        siatka(new RoundedBoxGeometry(3.2, 0.55, 0.95, 2, 0.1), czarny, wt).position.set(xw, 19.05, 12.4)
        this.sr.wtykGl = wt
        const kab = new Kabel(0.22, plast('#2A2C30', 0.6, 0), 60, 10)
        wt.add(kab.m)
        this.kable.glowica = kab
        this.sr.wtykGlX = new THREE.Object3D()
        this.sr.wtykGlX.position.set(xw, 19.3, 12.4)
      }

      // ── tył: płyta ze złączami po stronie kolumny (rysunków w instrukcji nie ma, więc prosto)
      this.czesci.tyl.add(this.zlacza)
      {
        const Z = this.zlacza
        const ya = 12.6
        const yb = 19.4
        let zm = 0
        for (let y = ya; y <= yb; y += 0.2) zm = Math.min(zm, zT(y))
        const zp = zm - 0.25
        const pts: [number, number][] = [[zp, ya], [zp, yb]]
        for (let y = yb; y >= ya - 1e-6; y -= 0.4) pts.push([zT(y) + 0.2, y])
        siatka(boczna(pts, -12.9, -4.7, 0.08), grafit, Z)
        const pl = (x: number, y: number) => new THREE.Vector3(x, y, zp - 0.005)
        const ramka = (x: number, y: number, w: number, h: number, kol = czarny) => {
          const m = siatka(new RoundedBoxGeometry(w, h, 0.3, 2, 0.05), kol, Z)
          m.position.copy(pl(x, y))
          return m
        }
        // włącznik kołyskowy | / O
        ramka(-11.2, 14.3, 1.7, 2.5)
        const wl = new THREE.Group()
        wl.position.copy(pl(-11.2, 14.3)).add(new THREE.Vector3(0, 0, -0.16))
        Z.add(wl)
        {
          const k = plotno(140, 220)
          const c = k.getContext('2d')!
          c.fillStyle = '#161719'
          c.fillRect(0, 0, 140, 220)
          c.fillStyle = '#F2F2F2'
          c.fillRect(64, 26, 12, 64)
          c.lineWidth = 11
          c.strokeStyle = '#F2F2F2'
          c.beginPath()
          c.arc(70, 160, 30, 0, 7)
          c.stroke()
          const b = siatka(new RoundedBoxGeometry(1.25, 2.05, 0.4, 2, 0.08), czarny, wl)
          b.position.z = -0.12
          const f = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.05), new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.5 }))
          f.position.z = -0.325
          f.rotation.y = Math.PI
          wl.add(f)
        }
        this.sr.wlacznik = wl
        // gniazdo zasilania IEC
        ramka(-11.2, 17.6, 2.2, 1.8)
        siatka(new RoundedBoxGeometry(1.7, 1.25, 0.32, 2, 0.12), plast('#08090A', 0.7, 0), Z).position.copy(pl(-11.2, 17.6)).add(new THREE.Vector3(0, 0, -0.03))
        // Ethernet, USB, port szeregowy
        ramka(-8.1, 17.9, 1.6, 1.4, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(1.2, 0.95, 0.34, 1, 0.03), plast('#0A0A0B', 0.8, 0), Z).position.copy(pl(-8.1, 17.85)).add(new THREE.Vector3(0, 0, -0.03))
        ramka(-8.1, 15.5, 1.25, 1.15, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(0.85, 0.75, 0.34, 1, 0.03), plast('#2B5DAA', 0.6, 0), Z).position.copy(pl(-8.1, 15.5)).add(new THREE.Vector3(0, 0, -0.03))
        ramka(-6.0, 16.6, 1.05, 2.9, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(0.62, 2.1, 0.36, 2, 0.15), plast('#0A0A0B', 0.8, 0), Z).position.copy(pl(-6.0, 16.6)).add(new THREE.Vector3(0, 0, -0.03))
        // diody przy złączu sieciowym
        for (const [dx, kol] of [[-0.45, '#2CC84B'], [0.45, '#F2A81D']] as [number, string][]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshBasicMaterial({ color: kol, toneMapped: false }))
          m.position.copy(pl(-8.1 + dx, 18.42)).add(new THREE.Vector3(0, 0, -0.16))
          m.rotation.y = Math.PI
          Z.add(m)
          this.sr[`lan${dx < 0 ? 'Z' : 'Y'}`] = m
        }
        // antena Wi-Fi (opcja): przegub na płycie, pręt do góry
        const an = new THREE.Group()
        an.position.copy(pl(-5.4, 19.0)).add(new THREE.Vector3(0, 0, -0.5))
        Z.add(an)
        siatka(walec(0.38, -0.5, 0.5, 0, 0, 24, 0.05), czarny, an).rotation.y = Math.PI / 2
        const pr = siatka(new THREE.CylinderGeometry(0.42, 0.5, 9.5, 32), czarny, an)
        pr.position.y = 4.9
        this.sr.antena = an
        // wtyczki z kablami
        const wtyk = (nazwa: string, w: number, h: number, dl: number, kol: THREE.Material) => {
          const g = new THREE.Group()
          Z.add(g)
          siatka(new RoundedBoxGeometry(w, h, dl, 3, 0.15), kol, g).position.z = -dl / 2
          const kb = new Kabel(nazwa === 'zas' ? 0.42 : 0.3, kol, 90, 12)
          Z.add(kb.m)
          this.sr[nazwa] = g
          this.kable[nazwa] = kb
        }
        wtyk('zas', 2.0, 1.55, 2.6, plast('#141517', 0.55, 0.05))
        wtyk('lan', 1.15, 0.9, 2.2, plast('#3C86D6', 0.45, 0.1))
        wtyk('usb', 0.85, 0.75, 2.0, plast('#141517', 0.55, 0.05))
      }

      // ── taśma barwiąca o zmiennej grubości: rolka i gilza z nawiniętymi zwojami (skala = promień)
      {
        const zwM = new THREE.MeshPhysicalMaterial({ color: '#0C0D0F', roughness: 0.3, clearcoat: 0.75, clearcoatRoughness: 0.14, envMapIntensity: 1.5 })
        const kr = plotno(1024, 1024)
        const c = kr.getContext('2d')!
        c.fillStyle = '#1B1C1F'
        c.fillRect(0, 0, 1024, 1024)
        let l = 5
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let rr = 150; rr < 512; rr += 1.6) {
          c.strokeStyle = `rgba(${los() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + 0.1 * los()})`
          c.lineWidth = 1 + los()
          c.beginPath()
          c.arc(512, 512, rr, 0, Math.PI * 2)
          c.stroke()
        }
        const bokM = new THREE.MeshPhysicalMaterial({ map: tekstura(kr), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
        const tekt = new THREE.MeshStandardMaterial({ color: '#B58A5A', roughness: 0.86, side: THREE.DoubleSide })
        for (const [gr, rd, wew] of [[this.rolkaK, GILZA_R, 0.3], [this.gilzaK, GILZA, 0.86]] as [THREE.Group, number, number][]) {
          gr.clear()
          const tu = new THREE.CylinderGeometry(rd, rd, this.KS + 0.1, 96, 1, true)
          tu.rotateZ(-Math.PI / 2)
          siatka(tu, tekt, gr).position.x = this.KS / 2
          for (const x of [-0.05, this.KS + 0.05]) {
            const q = siatka(new THREE.RingGeometry(rd - 0.3, rd, 96, 1), tekt, gr)
            q.rotation.y = Math.PI / 2
            q.position.x = x
          }
          const zw = new THREE.Group()
          gr.add(zw)
          const cyl = new THREE.CylinderGeometry(1, 1, this.KS - 0.06, 128, 1, true)
          cyl.rotateZ(-Math.PI / 2)
          siatka(cyl, zwM, zw).position.x = this.KS / 2
          for (const x of [0.03, this.KS - 0.03]) {
            const pp = siatka(new THREE.RingGeometry(wew, 1, 128, 1), bokM, zw)
            pp.rotation.y = Math.PI / 2
            pp.position.x = x
          }
          this.zwoje.push(zw)
        }
      }
    }
    this.zeruj()
  }
  private suwakG!: THREE.Group

  ekranTeks(s: StanEkranu) {
    const kl = klucz(s)
    let t = this.ekrTeks.get(kl)
    if (!t) {
      const k = plotno(EK_W * 4, EK_H * 4)
      const c = k.getContext('2d')!
      c.scale(4, 4)
      rysujEkran(c, s)
      t = tekstura(k)
      this.ekrTeks.set(kl, t)
    }
    return t
  }
  /** po podmianie obrazów na ekranach (zanurzenia) trzeba narysować je od nowa */
  wyczyscEkrany() {
    this.ekrTeks.forEach((t) => t.dispose())
    this.ekrTeks.clear()
  }
  private ruchEkr?: { t: THREE.CanvasTexture; c: CanvasRenderingContext2D; kl: string }
  /** ekran: stan albo null = wygaszony; moc = jasność (seria) */
  pokaz(s: StanEkranu | null, moc = 1) {
    if (s === null) {
      if (this.czern) this.ekMat.map = this.czern
      return
    }
    if (this.seria) this.ekMat.color.setScalar(moc)
    if (s.e !== 'przejscie' && s.e !== 'zaslona' && !(s.e === 'druk' && s.sensory && s.sensory < 1)) {
      this.ekMat.map = this.ekranTeks(s)
      return
    }
    // przejście między stronami: jedno płótno rysowane na bieżąco
    if (!this.ruchEkr) {
      const k = plotno(EK_W * 3, EK_H * 3)
      this.ruchEkr = { t: tekstura(k), c: k.getContext('2d')!, kl: '' }
      this.ruchEkr.c.scale(3, 3)
    }
    const kw = (x: number) => Math.round(x * 160) / 160
    const o: StanEkranu = s.e === 'druk' ? { ...s, sensory: kw(s.sensory ?? 0) } : { ...s, p: kw(s.p) }
    const kl = klucz(o)
    if (this.ruchEkr.kl !== kl) {
      this.ruchEkr.kl = kl
      rysujEkran(this.ruchEkr.c, o)
      this.ruchEkr.t.needsUpdate = true
    }
    this.ekMat.map = this.ruchEkr.t
  }
  /** odbicie szyby: 1 = normalne, 0 = brak (kamera wlatuje w ekran) */
  szklo(x: number) {
    this.szkloM.opacity = 0.06 * x
    this.szkloM.clearcoat = 0.4 * x
  }
  /** przyciemnienie okna w pokrywie: 1 = normalne, 0 = kamera właśnie przez nie przelatuje */
  okno(x: number) {
    this.oknoM.opacity = 0.3 * x
    this.oknoM.clearcoat = x
  }
  dioda(n: Ikona, kolor: string, moc: number) {
    this.diody[n].opacity = moc
    this.diody[n].color.set(kolor)
    const s = this.swDiody[n]
    if (s) {
      s.color.set(kolor)
      s.intensity = 1.8 * moc
    }
  }
  wcisnij(i: number, x: number) {
    this.przyciski[i].position.z = this.przyciski[i].userData.z - 0.2 * x
  }
  otworz(x: number) {
    this.czesci.drzwi.rotation.z = Math.PI * 0.985 * x
    this.drzwiDol.rotation.z = (-Math.PI / 2) * gladko(0.2, 0.9, x)
  }
  /** dźwignia 0..1 i głowica 0..1 */
  podnies(dz: number, gl: number) {
    this.dzwignia.rotation.x = 1.15 * dz
    this.glowica.rotation.x = -0.16 * gl
  }
  /** położenie czujnika w poprzek toru (cm) */
  czujnikX(x: number) {
    this.ruchome.position.x = x
    this.suwakG.position.x = x
  }
  /** światło czujnika: moc 0..1; zaslon 1 = zatrzymuje je etykieta (od spodu), 0 = przechodzi do góry */
  swiatlo(moc: number, zaslon = 0, naTasmie = false, kolor = ZIELONY) {
    const w = this.sw
    const dol = -0.28
    const gora = 1.5
    const top = gora + (-0.02 - gora) * zaslon
    w.slup.visible = moc > 0.01
    w.slup.scale.y = top - dol
    w.slup.position.set(0, (top + dol) / 2, CZUJ.t)
    w.mS.color.set(kolor)
    w.mS.opacity = 0.8 * moc
    w.plama.visible = naTasmie && moc > 0.01 && zaslon < 0.99
    w.plama.position.set(0, 0.03, CZUJ.t)
    // jaśniejsza od białego papieru, inaczej wychodzi szara
    w.mP.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.3).multiplyScalar(2.6)
    w.mP.opacity = moc * (1 - zaslon)
    // etykieta lekko prześwituje
    w.poswiata.visible = moc > 0.01 && zaslon > 0.01
    w.poswiata.position.set(0, 0.075, CZUJ.t)
    w.mO.color.set(kolor)
    w.mO.opacity = 0.95 * moc * zaslon
    w.nad.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.4).multiplyScalar(0.12 + 0.88 * moc)
    w.swiatlo.color.set(kolor)
    w.swiatlo.intensity = 2.6 * moc * (1 - 0.8 * zaslon)
    w.swiatlo.position.set(0, zaslon > 0.5 ? -0.15 : 0.25, CZUJ.t)
  }
  /** czy wiązka na pozycji x trafia teraz w etykietę (0 = przerwa lub obok, 1 = etykieta) przy danym posuwie */
  zasloniete(x: number, posuw: number, r: Rodzaj = 'puste', szer = SZER) {
    const u = x - ET_X
    if (u < -0.1 || u > szer + 0.1) return 0
    const q = (((posuw - S_CZUJ) % SKOK) + SKOK) % SKOK
    const d = Math.min(q, SKOK - q) // odległość od środka przerwy
    if (r === 'otwor') return Math.abs(u - OTWOR.x) < OTWOR.w ? gladko(OTWOR.h - 0.06, OTWOR.h + 0.1, d) : 1
    return Math.max(gladko(0.05, 0.22, d) * gladko(0.12, 0.3, u) * gladko(szer - 0.12, szer - 0.3, u), 0)
  }
  /** czy wiązka na pozycji x ma nad sobą taśmę */
  naTasmie(x: number, szer = SZER) {
    return x > ET_X && x < ET_X + szer
  }
  /** taśma etykiet od rolki do wylotu; zmiana = miejsce na torze, za którym (w stronę rolki) idzie drugi rodzaj */
  etykiety(o: { posuw?: number; wystaje?: number; ugiecie?: number; druk?: Rodzaj; druk2?: Rodzaj; zmiana?: number; bok?: number; od?: number; bokS?: (s: number) => number; szer?: number; pusta?: Rodzaj } = {}) {
    if (this.seria) return this.etykietySerii(o)
    const { posuw = 0, wystaje = 7.5, ugiecie = 1, druk = 'druk', druk2 = 'otwor', zmiana, bok = 0, od = -DROGA - 0.6 } = o
    const p = (s: number) => tor(s, ugiecie)
    const GL = -1.4 // linia druku: za nią etykieta jest zadrukowana
    if (zmiana === undefined) {
      this.tasma.ustaw(od, Math.min(GL, wystaje), p, ET_X + bok, posuw, 'puste')
      this.tasma2.ustaw(GL, wystaje, p, ET_X + bok, posuw, druk)
    } else {
      this.tasma.ustaw(od, zmiana, p, ET_X + bok, posuw, druk2)
      this.tasma2.ustaw(zmiana, wystaje, p, ET_X + bok, posuw, 'puste')
    }
    this.rolka.position.x = bok
    this.rolka.rotation.x = posuw / ROLKA.r
  }
  /**
   * seria: etykiety na całym torze. Do linii druku (s = −1,4) taśma pusta (pusta), za nią wydruk (druk).
   * posuw, wystaje = ile cm wychodzi za krawędź odrywania, bok = przesunięcie w bok (cm), bokS(s) = przesunięcie zależne od miejsca,
   * szer = szerokość podkładu (domyślnie dla wersji), ugiecie = zwis wylotu
   */
  private etykietySerii(o: { posuw?: number; wystaje?: number; ugiecie?: number; druk?: Rodzaj; bok?: number; od?: number; bokS?: (s: number) => number; szer?: number; pusta?: Rodzaj }) {
    const { posuw = 0, wystaje = 0.4, ugiecie = 1, druk = 'druk', bok = 0, od = -DROGA - 0.6, bokS, szer = this.SZ, pusta = 'puste' } = o
    const p = (s: number) => tor(s, ugiecie)
    const x = bokS ? (s: number) => ET_X + bok + bokS(s) : ET_X + bok
    const GL = -1.4
    this.tasma.ustaw(od, Math.min(GL, wystaje), p, x, posuw, pusta, szer)
    this.wydruk.ustaw(GL, Math.max(GL, wystaje), p, x, posuw, druk, szer)
    this.tasma2.g.visible = false
    const sk = szer / this.SZ
    this.rolka.position.x = bok + ET_X * (1 - sk)
    this.rolka.scale.x = sk
    this.rolka.rotation.x = posuw / ROLKA.r
    this.prowadnica.position.x = ET_X + szer + bok
    for (const m of this.ogranicznik) m.position.x = ET_X + szer + bok + 0.95
  }
  /** rozsunięcie obudowy na części (1 = pełne); obroty zostają (drzwi mogą być otwarte) */
  rozloz(f: (c: Czesc) => number) {
    const K: Record<Czesc, [number, number, number]> = {
      kolumna: [-10, 0, 28],
      lewa: [-34, 0, 0],
      drzwi: [34, 10, 0],
      przod: [3, -3, 25],
      spod: [0, -17, 0],
      tyl: [-7, 0, -32],
      sciana: [-17, 0, 0],
    }
    for (const c of Object.keys(K) as Czesc[]) {
      const e = f(c)
      const g = this.czesci[c]
      const z = g.userData.zaw as THREE.Vector3 | undefined
      g.position.set((z?.x ?? 0) + K[c][0] * e, (z?.y ?? 0) + K[c][1] * e, (z?.z ?? 0) + K[c][2] * e)
      g.visible = e < 4
    }
  }
  obudowa(widac: boolean) {
    for (const c of Object.keys(this.czesci) as Czesc[]) this.czesci[c].visible = widac
  }
  /** ekran i wyjęty z drukarki: środek, obrót, skala (1 = 12 cm szerokości), krycie */
  plansza(i: number, s: StanEkranu, poz: [number, number, number], rot: [number, number, number], skala = 1, kryc = 1) {
    const m = this.planszeEk[i]
    const mt = m.material as THREE.MeshBasicMaterial
    m.visible = kryc > 0.003
    mt.map = this.ekranTeks(s)
    mt.opacity = kryc
    m.position.set(...poz)
    m.rotation.set(...rot)
    m.scale.setScalar(skala)
  }
  private noweHaslo(tx: string) {
    const R = 800
    const M = 70
    const ustaw = (c: CanvasRenderingContext2D) => {
      c.fillStyle = '#FFFFFF'
      c.textAlign = 'left'
      c.textBaseline = 'alphabetic'
      c.font = `800 ${R}px InterHC, Inter, Arial, sans-serif`
      c.letterSpacing = '-20px'
    }
    const c0 = plotno(8, 8).getContext('2d')!
    ustaw(c0)
    // litery stawiane po kolei z kerningiem czcionki; para o zbyt małym świetle dostaje poprawkę
    const ODSTEP: Record<string, number> = this.seria
      ? { GŁ: 40, ŁO: 8, ŁA: 10, ÓW: 14, WN: 10, '11': 26, '31': 10, '41': 10, T1: 10, TO: 12, OP: 8, RO: 8, CO: 6, DR: 6, OU: 6 }
      : { '41': 10, '11': 26, OU: 6 }
    const szer = (x: string) => c0.measureText(x).width
    let dod = 0
    const L = [...tx].map((l, i) => {
      if (i) dod += ODSTEP[tx[i - 1] + l] ?? 0
      return { l, x: szer(tx.slice(0, i + 1)) - szer(l) + dod }
    })
    const m0 = c0.measureText(tx)
    const pier = c0.measureText(tx[0]).actualBoundingBoxLeft
    const ost = L[L.length - 1]
    const cap = c0.measureText('H').actualBoundingBoxAscent
    const gora = Math.ceil(m0.actualBoundingBoxAscent) + M
    const ink = pier + ost.x + c0.measureText(ost.l).actualBoundingBoxRight
    const k = plotno(Math.ceil(ink) + 2 * M, gora + Math.ceil(Math.max(0, m0.actualBoundingBoxDescent)) + M)
    const c = k.getContext('2d')!
    ustaw(c)
    for (const { l, x } of L) c.fillText(l, M + pier + x, gora)
    for (const [x, y, w, h] of [[0, 0, k.width, 2], [0, k.height - 2, k.width, 2], [0, 0, 2, k.height], [k.width - 2, 0, 2, k.height]])
      if (c.getImageData(x, y, w, h).data.some((v, i) => i % 4 === 3 && v > 0)) throw new Error(`Napis „${tx}” wychodzi poza płótno`)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, toneMapped: false, depthWrite: false }))
    m.renderOrder = -2
    this.g.add(m)
    // w jednostkach wysokości wersalików: wymiary płótna i przesunięcie środka wersalików względem środka płótna
    const q = { m, w: k.width / cap, h: k.height / cap, dy: (gora - cap / 2 - k.height / 2) / cap, szer: ink / cap }
    this.hasla.set(tx, q)
    return q
  }
  /** szerokość hasła w wysokościach wersalików */
  szerHasla(tx: string) {
    return (this.hasla.get(tx) ?? this.noweHaslo(tx)).szer
  }
  /** wielkie słowo: poz = środek wersalików, h = ich wysokość w cm, obrY = obrót do kamery */
  haslo(tx: string, poz: [number, number, number], h: number, obrY: number, kolor: string, kryc = 1) {
    const q = this.hasla.get(tx) ?? this.noweHaslo(tx)
    const mt = q.m.material as THREE.MeshBasicMaterial
    q.m.visible = kryc > 0.003
    q.m.position.set(poz[0], poz[1] + q.dy * h, poz[2])
    q.m.scale.set(q.w * h, q.h * h, 1)
    q.m.rotation.set(0, obrY, 0)
    mt.color.set(kolor)
    mt.opacity = kryc
    return q.m
  }
  /** odsłonięcie czujnika: głowica, belka i trzpienie odjeżdżają w górę poza kadr (0..1) */
  odslon(x: number) {
    const y = 46 * x
    this.belka.position.y = this.kalka.position.y = this.trzpienie.position.y = y
    this.glowica.position.y = GL_OS[1] + y
    for (const g of [this.belka, this.kalka, this.trzpienie, this.glowica]) g.visible = g.visible && x < 0.995
  }
  /** wysunięcie taśmy barwiącej w bok (cm); znika dopiero daleko poza kadrem */
  wysunTasme(x: number) {
    this.kalka.position.x = x
    this.kalka.visible = x < 60
  }
  // ───────────── seria ─────────────

  /** pokrętła docisku: ustawienie wewnętrznego (1) i zewnętrznego (2) na skali 1–4 */
  docisk(wewn: number, zewn: number) {
    ;[wewn, zewn].forEach((v, i) => {
      const p = this.pokretla[i]
      if (!p) return
      p.rotation.y = (v - 2) * DZIALKA
      p.userData.v = v
    })
  }
  /** cyfry skali wokół pokrętła i: kryc 0..1, az = kierunek, z którego patrzy kamera (stopnie), kolor, wielkość */
  skala(i: number, kryc: number, az = 0, kolor = '#13202B', wielk = 1) {
    const s = this.skale[i]
    if (!s) return
    s.g.visible = kryc > 0.003
    if (!s.g.visible) return
    const v0 = (this.pokretla[i].userData.v as number) ?? 2
    const a0 = (az * Math.PI) / 180
    for (const { m, v, b } of s.n) {
      const a0v = (v0 - v) * DZIALKA
      const a = a0v + Math.sign(a0v) * 0.3 * (1 - Math.exp(-((a0v / 0.22) ** 2)))
      const R = 2.35 + 0.55 * Math.exp(-((a / 0.2) ** 2))
      const w = b * wielk * (0.95 + 1.15 * Math.exp(-((a / 0.2) ** 2)))
      m.position.set(R * Math.sin(a0 + a), 0, R * Math.cos(a0 + a))
      m.rotation.y = a0 + a
      m.scale.setScalar(w)
      const mt = m.material as THREE.MeshBasicMaterial
      mt.color.set(kolor)
      const bl = Math.exp(-((a0v / 0.26) ** 2)) // 1 = bieżące ustawienie
      mt.opacity = kryc * Math.max(0, Math.min(1, 1.9 - Math.abs(a) / 0.75)) * (v % 1 ? bl : 0.5 + 0.5 * bl)
      m.visible = mt.opacity > 0.01
    }
    s.wsk.position.set(2.95 * Math.sin(a0), -1.35 * wielk, 2.95 * Math.cos(a0))
    s.wsk.rotation.y = a0
    s.wsk.scale.setScalar(wielk)
    const mw = s.wsk.material as THREE.MeshBasicMaterial
    mw.opacity = kryc
    mw.color.set(kolor)
  }
  /** osad na pasku grzejnym głowicy na prawo od x (cm); null = czysto */
  brud(x: number | null) {
    const A = -2.0
    const B = 10.2 + this.W
    const u = (v: number) => Math.max(0, Math.min(1, (v - A) / (B - A)))
    const U = x === null ? [1, 1] : [u(x), u(x + 0.7)]
    for (const o of this.osad) {
      o.visible = U[0] < 0.995
      const uv = o.geometry.getAttribute('uv')
      const pz = o.geometry.getAttribute('position')
      for (const i of [0, 1, 3, 4]) {
        uv.setX(i, U[i % 3])
        pz.setX(i, A + (B - A) * U[i % 3])
      }
      uv.needsUpdate = pz.needsUpdate = true
    }
  }
  /** klej na wałku dociskowym na prawo od x (cm); null = czysty */
  brudnyWalek(x: number | null) {
    const b = this.brudW
    if (!b) return
    const xa = x === null ? b.b : Math.max(b.a, Math.min(b.b, x))
    b.m.visible = b.b - xa > 0.02
    const L = b.b - b.a
    b.m.position.x = xa
    b.m.scale.x = b.b - xa
    b.t.repeat.set(1, (b.b - xa) / L)
    b.t.offset.set(0, (xa - b.a) / L)
  }
  /**
   * taśma barwiąca: rz/rn = promień rolki i nawiniętej taśmy, do = jak daleko przeciągnięta (cm toru, domyślnie cała),
   * posuw = ile cm już przeszło, zm(s) = siła marszczenia, kat = uniesienie głowicy (jak w podnies: 0,16 = otwarta),
   * xz/xn = wysunięcie rolki i gilzy z trzpieni, szer = szerokość taśmy; null = bez taśmy
   */
  barwiaca(o: { rz?: number; rn?: number; od?: number; do?: number; posuw?: number; zm?: number | ((s: number, t: TorK) => number); kat?: number; xz?: number; xn?: number; szer?: number; rolka?: boolean; gilza?: boolean; folia?: boolean; zwis?: (x: number, s: number) => number } | null) {
    this.rolkaK.visible = this.gilzaK.visible = this.blona.g.visible = false
    if (!o) return
    const { rz = 3.6, rn = GILZA + 0.12, posuw = 0, zm = 0, kat = 0, xz = 0, xn = 0, szer = this.KS, rolka = true, gilza = true, folia = true, zwis } = o
    const T = torKalki(rz, rn, kat)
    const kon = o.do ?? T.L + 2
    const sk = szer / this.KS
    this.rolkaK.visible = rolka
    this.gilzaK.visible = gilza
    this.rolkaK.position.set(KAL_X + xz, TRZ_T[1], TRZ_T[0])
    this.gilzaK.position.set(KAL_X + xn, TRZ_P[1], TRZ_P[0])
    this.rolkaK.scale.x = this.gilzaK.scale.x = sk
    this.rolkaK.rotation.x = -posuw / rz
    this.gilzaK.rotation.x = -posuw / rn
    this.zwoje[0].scale.set(1, rz, rz)
    this.zwoje[1].scale.set(1, rn, rn)
    this.zwoje[1].visible = rn > GILZA + 0.02 && kon > T.L
    if (!folia) return
    const f = typeof zm === 'function' ? (s: number) => zm(s, T) : () => zm
    const ile = (s: number) => f(s) * (0.12 + 0.88 * gladko(0, 2.5, s) * (1 - gladko(T.L - 3, T.L - 0.3, s))) * (1 - 0.9 * Math.exp(-(((s - T.druk) / 0.9) ** 2)))
    const jest = zwis || typeof zm === 'function' || zm > 0.002
    this.blona.ustaw(o.od ?? -1, Math.min(kon, T.L + 2), T.p, KAL_X + (xz && !gilza ? xz : 0), szer, jest ? (x, s) => -ile(s) * zmarszczka(x, posuw - s + T.druk) + (zwis ? zwis(x, s) : 0) : undefined)
  }
  /** włącznik z tyłu: 0 = O (wyłączony), 1 = | (włączony) */
  wlacznik(x: number) {
    const w = this.sr.wlacznik
    if (w) w.rotation.x = 0.2 - 0.4 * x
  }
  /** wtyczka wsunięta w złącze z tyłu (0 = daleko, 1 = w gnieździe); kabel schodzi na podłogę i odchodzi do tyłu */
  private wtyczka(nazwa: string, x: number, poz: [number, number], widac: boolean, ogon?: [number, number, number][]) {
    const g = this.sr[nazwa]
    const kb = this.kable[nazwa]
    if (!g || !kb) return
    g.visible = kb.m.visible = widac
    if (!widac) return
    const ya = 12.6
    const yb = 19.4
    let zm = 0
    for (let y = ya; y <= yb; y += 0.2) zm = Math.min(zm, zT(y))
    const z = zm - 0.25 - 0.3 - 7 * (1 - x)
    g.position.set(poz[0], poz[1], z)
    const dl = nazwa === 'zas' ? 2.6 : nazwa === 'lan' ? 2.2 : 2.0
    const z1 = z - dl
    if (ogon?.length) return void kb.ustaw([[poz[0], poz[1], z1 + 0.05], [poz[0], poz[1], z1 - 1.5], [poz[0], poz[1] - 0.4, z1 - 4], ...ogon], 0.5)
    kb.ustaw([[poz[0], poz[1], z1 + 0.05], [poz[0], poz[1], z1 - 1.5], [poz[0] - 0.4, poz[1] - 3, z1 - 4], [poz[0] - 1, 0.7, z1 - 9], [poz[0] - 2, 0.45, z1 - 30], [poz[0] - 3, 0.45, z1 - 80]], 0.5)
  }
  /**
   * kabel zasilania, sieciowy i USB z tyłu: x = 0..1 wsunięcia; null = bez kabla. Kabel schodzi na podłogę i odchodzi do tyłu,
   * chyba że podano ogon = dalsze punkty kabla (świat, cm; drugi koniec np. w gniazdku: d.dod.zasilanie, w routerze: d.dod.lan)
   */
  zasilanie(x: number | null, ogon?: [number, number, number][]) {
    this.wtyczka('zas', x ?? 0, [-11.2, 17.6], x !== null, ogon)
  }
  lan(x: number | null, diody = false, ogon?: [number, number, number][]) {
    this.wtyczka('lan', x ?? 0, [-8.1, 17.85], x !== null, ogon)
    for (const n of ['lanZ', 'lanY']) if (this.sr[n]) this.sr[n].visible = diody
  }
  usb(x: number | null, ogon?: [number, number, number][]) {
    this.wtyczka('usb', x ?? 0, [-8.1, 15.5], x !== null, ogon)
  }
  /** antena Wi-Fi (opcja): 0 = brak, 1 = zamocowana i podniesiona */
  antena(x: number) {
    const a = this.sr.antena
    if (!a) return
    a.visible = x > 0.003
    a.rotation.x = (1 - x) * 1.4
    a.scale.setScalar(Math.max(0.001, Math.min(1, x * 3)))
  }
  /** gilotyna: widac = moduł zamocowany, oslona 0 = przykręcona, 1 = zdjęta (odjeżdża do przodu), noz 0 = otwarty, 1 = cięcie */
  gilotynaUstaw(o: { widac?: boolean; oslona?: number; noz?: number } = {}) {
    const { widac = true, oslona = 0, noz = 0 } = o
    this.gilotyna.visible = widac
    if (this.sr.oslona) {
      this.sr.oslona.position.set(0, 3 * oslona, 14 * oslona)
      this.sr.oslona.visible = oslona < 0.999
    }
    if (this.sr.noz) this.sr.noz.position.y = 17.15 - 0.8 * noz
  }
  /** kabel głowicy: 1 = wtyczka w gnieździe, 0 = wyjęta (podniesiona) */
  kabelGl(x: number) {
    const w = this.sr.wtykGl
    const kb = this.kable.glowica
    if (!w || !kb) return
    w.position.y = 2.2 * (1 - x)
    const xw = 3.2 + this.W / 2
    kb.ustaw([[xw, 19.3, 12.0], [xw, 19.9, 11.2], [xw - 2, 21.2, 8.5], [SCIANA + 3, 22.5, 6], [SCIANA + 0.4, 22.8, 5.2]], 0.5)
  }
  /** domyślny stan części serii (po zwykłym zerowaniu) */
  private zerujSerie() {
    this.dod.zeruj()
    this.tasma2.g.visible = false
    this.wydruk.barwa(1)
    this.wydruk.gestosc()
    this.wydruk.martwe()
    for (const t of [this.wydruk, ...this.tasmy]) t.kreski(0)
    this.tasmy.forEach((t) => {
      t.g.visible = false
      t.g.position.set(0, 0, 0)
      t.g.rotation.set(0, 0, 0)
      t.barwa(1)
    })
    this.etykiety()
    this.walek.position.set(...this.WALEK)
    this.walek.rotation.set(0, 0, 0)
    this.walek.visible = true
    this.docisk(2, 2)
    this.skala(0, 0)
    this.skala(1, 0)
    this.pokretla.forEach((x) => x.scale.setScalar(1))
    this.brud(null)
    this.brudnyWalek(null)
    this.patyczek.visible = false
    this.barwiaca(null)
    this.blona.g.position.set(0, 0, 0)
    this.rolkaK.rotation.set(0, 0, 0)
    this.gilzaK.rotation.set(0, 0, 0)
    this.gilotynaUstaw({ widac: false })
    this.wlacznik(1)
    this.zasilanie(null)
    this.lan(null)
    this.usb(null)
    this.antena(0)
    this.kabelGlowicy.visible = false
    this.kabelGl(1)
    this.zlacza.visible = true
    this.czujnikX(ET_X + 1.6)
    this.ekMat.color.setScalar(1)
    this.dioda('status', ZIELONY, 1)
    this.pokaz({ e: 'home', stan: 'idle' })
  }
  zeruj() {
    this.g.position.set(0, 0, 0)
    this.g.rotation.set(0, 0, 0)
    this.g.visible = true
    for (const c of Object.keys(this.czesci) as Czesc[]) {
      const g = this.czesci[c]
      const z = g.userData.zaw as THREE.Vector3 | undefined
      g.visible = true
      g.rotation.set(0, 0, 0)
      g.position.set(z?.x ?? 0, z?.y ?? 0, z?.z ?? 0)
    }
    for (const g of [this.mech, this.belka, this.glowica, this.czujnik, this.belkaG, this.ruchome, this.napinacz, this.prowadnica, this.rolka, this.wieszak, this.trzpienie, this.kalka]) g.visible = true
    for (const g of [this.mech, this.belka, this.napinacz, this.wieszak, this.trzpienie, this.kalka, this.belkaG]) g.position.set(0, 0, 0)
    this.glowica.position.set(0, GL_OS[1], GL_OS[0])
    this.czujnik.position.set(0, CZUJ.y, CZUJ.z)
    this.czujnik.rotation.set(-CZUJ.kat, 0, 0)
    this.prowadnica.position.set(ET_X + this.SZ, 0, 0)
    this.rolka.position.set(0, ROLKA.y, ROLKA.z)
    this.otworz(0)
    this.podnies(0, 0)
    this.wysunTasme(0)
    this.czujnikX(7.2)
    this.swiatlo(0)
    this.tasma.barwa(1)
    this.tasma2.barwa(1)
    this.etykiety()
    this.przyciski.forEach((b) => (b.position.z = b.userData.z))
    for (const n of IKONY) this.dioda(n, '#000', 0)
    this.szklo(1)
    this.okno(1)
    this.hasla.forEach((n) => (n.m.visible = false))
    this.planszeEk.forEach((n) => (n.visible = false))
    if (this.seria) this.zerujSerie()
    this.poZeruj.forEach((f) => f())
  }
}
