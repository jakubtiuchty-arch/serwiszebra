import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Blona, DZIALKA, ZM, ZM_P, ZM_SKOS, boczna, czolo, plotno, prostokat, tekstura, walec, wygladz, zaokr, zmarszczka } from '../zt231/model'
import { Kabel } from '../zt231/dodatki'
import { IKONY, ikona, type Ikona } from '../zt411/ikony'
import { bryla, czoloP } from './bryly'
import { Dodatki } from './dodatki'
import { EK_H, EK_W, klucz, rysujEkran, type StanEkranu } from './ekrany'

// Model Zebry ZT610 i ZT620 w centymetrach: x w prawo, y w górę, z do przodu (wyjście etykiet). ZT610 268,2 × 395,7 × 505,0 mm,
// ZT620 341,5 × 395,7 × 505,0 mm (dane techniczne w User Guide wersji z ekranem dotykowym). Obudowa zwymiarowana ze zdjęć producenta:
// trzy kamery dopasowane razem z profilem przodu (błąd ok. 2 piksele na 1200). ZT620 to ta sama kolumna i 7,3 cm więcej w prawo.
// Wałek, listwa odrywania i głowica leżą tam, gdzie w ZT510 (triangulacja ze zdjęć), więc mechanizm jest wspólny.

export const ZIELONY = '#2ECF5B'
export const CZERWONY = '#FF2A1F'
export const ZOLTY = '#FFC400'
export const X0 = -13.41
export const X1 = 13.41 // ZT610; w ZT620 prawy bok jest o W dalej
const X1_0 = X1
export const XK = -3.91 // prawa krawędź kolumny z panelem
export const XD = -3.49 // lewa krawędź ciemnych drzwi (między nimi czarna szczelina)
export const XW = 12.18 // prawa krawędź ciemnych drzwi = lewa krawędź srebrnego boku
export const SCIANA = -3.2 // ścianka komory (firewall)
export const YT = 39.85
export const YB = 1.68 // spód obudowy (niżej nóżki; na zdjęciach prawie ich nie widać)
export const ZS = 21.57 // styk lewej blachy z przednią ramką
export const Z0 = -24.38
/** rolka etykiet na wieszaku z tyłu komory */
/** środek (mechanizm, tor, trzpienie) liczony jest we własnym układzie i wstawiany do obudowy z tym przesunięciem [y, z] */
export const WN = { y: 0.4, z: -0.7 }
export const ROLKA = { y: 23.4, z: -13.9, r: 8.0, rd: 3.9 }
export const SZER = 10.2 // podkład 4 cale (zdj3)
export const ET_X = -1.15 // lewa krawędź etykiet (zdj3: etykieta 4" od x = −1,15 do 9,0 cm)
export const SKOK = 5.4 // etykieta 51 mm + przerwa 3 mm
/** czujnik taśmy barwiącej: okienko na wierzchu obudowy przy ściance (y = wierzch, z = środek); wiązka idzie w górę do taśmy */
export const CZUJ = { y: 27.27, z: 6.12, kat: 0, t: 0, x: ET_X + 0.75 }
/** blok czujników prostopadły do toru: punkt toru [z, y] w środku bloku i nachylenie toru */
export const CZ_O = { z: 6.75, y: 25.07, a: 0.279 }
/** ekran dotykowy: środek, szerokość i wysokość obrazu w cm */
export const EKR = { x: -8.41, y: 24.74, w: 5.53, h: (5.53 * EK_H) / EK_W }
const gladko = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/**
 * Profil przodu [z, y] zmierzony ze zdjęć: u góry skos, niżej „dziób” wysunięty do przodu, pod nim cofnięcie. Kolumna ma pod dziobem jedną
 * płaszczyznę odchyloną o 3,6° (panel), drzwi i prawy bok prawie pion, a potem załamanie przy dolnym panelu.
 */
type Pr = [number, number, number?][]
const KOL: Pr = [[22.8, YT, 0.14], [23.6, 39.19, 0.16], [24.69, 34.87, 0.3], [22.918, 32.69, 0.22], [24.565, 6.805, 0.35], [23.19, 1.8, 0.12], [22.9, YB]]
const DRZ: Pr = [[22.8, YT, 0.14], [23.6, 39.19, 0.16], [24.69, 34.87, 0.3], [22.918, 32.08, 0.22], [22.9, 15.52], [22.99, 9.92, 0.35], [24.905, 6.95, 0.35], [23.64, 2.06, 0.12], [23.4, YB]]
const poProfilu = (P: Pr) => (y: number) => {
  for (let i = 0; i < P.length - 1; i++) if (y <= P[i][1] && y >= P[i + 1][1]) return P[i][0] + ((P[i + 1][0] - P[i][0]) * (P[i][1] - y)) / (P[i][1] - P[i + 1][1])
  return y > P[0][1] ? P[0][0] : P[P.length - 1][0]
}
/** przód kolumny z(y) i przód drzwi, dolnego panelu oraz prawego boku z(y) */
export const zF = poProfilu(KOL)
export const zD = poProfilu(DRZ)
export const zP = zF
/** płaszczyzna panelu: oś pochylenia = dolne załamanie kolumny; w układzie panelu przód kolumny leży na z = Z1 */
export const PAN_Y = 6.805
export const Z1 = 24.565
export const PAN_KAT = Math.atan((24.565 - 22.918) / (32.69 - 6.805))
/** głębokość gniazda, w którym siedzi panel, i wierzch panelu względem przodu kolumny */
const GN = 0.24
const PW = -0.13
/** punkt podany w układzie panelu (y wzdłuż wysokości, z względem Z1) po pochyleniu */
export const naPanelu = (x: number, y: number, z: number): [number, number, number] => {
  const dy = y - PAN_Y
  const dz = z - Z1
  const c = Math.cos(PAN_KAT)
  const s = Math.sin(PAN_KAT)
  return [x, PAN_Y + dy * c + dz * s, Z1 - dy * s + dz * c]
}
export const EKR_KAT = PAN_KAT
export const EKR_Z = Z1 + PW + 0.06
/** punkt na ekranie (układ rysunku EK_W × EK_H) w przestrzeni */
export const naEkranie = (u: number, v: number): [number, number, number] => naPanelu(EKR.x + (u / EK_W - 0.5) * EKR.w, EKR.y + (0.5 - v / EK_H) * EKR.h, EKR_Z)

// ───────────────────────── tor etykiet ─────────────────────────

const styczna = (c: [number, number], r: number, p: [number, number], zn: number) => Math.atan2(p[1] - c[1], p[0] - c[0]) + zn * Math.acos(Math.min(1, r / Math.hypot(p[0] - c[0], p[1] - c[1])))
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
/** rolki w komorze [z, y] i promienie: napinacz (dancer), rolka prowadząca, wałek dociskowy */
export const R_NAP = { z: -1.01, y: 24.37, r: 0.85 }
export const R_PROW = { z: 3.57, y: 25.09, r: 0.93 }
/** rolka, pod którą taśma barwiąca schodzi z trzpienia podającego */
export const R_SCH = { z: -0.38, y: 29.56, r: 0.62 }
/** punkt bloku czujników: u = wzdłuż toru, n = w poprzek (w górę) → [z, y] */
export const naCzujniku = (u: number, n: number): [number, number] => [CZ_O.z + u * Math.cos(CZ_O.a) - n * Math.sin(CZ_O.a), CZ_O.y + u * Math.sin(CZ_O.a) + n * Math.cos(CZ_O.a)]
const R0: [number, number] = [ROLKA.z, ROLKA.y]
const KON: [number, number] = [19.95, 28.4] // krawędź odrywania tuż za wałkiem
/** tor od rolki do krawędzi: dolny (poprawny) albo górny (etykiety nad rolkami i czujnikami: fałszywy RIBBON OUT) */
const budujTor = (pkt: [number, number, number?][]) => {
  const p0 = pkt[0] as [number, number]
  // etykiety schodzą z góry rolki do przodu i w dół pod napinacz (schemat „Loading the Media”, s. 48)
  const kat0 = styczna(R0, ROLKA.r, p0, 1)
  const P = zaokr([[...naKole(R0, ROLKA.r, kat0)], ...pkt, [...KON]] as [number, number, number?][], 16)
  const S = dlugosci(P)
  return { P, S, L: S[S.length - 1], kat0 }
}
const TOR = budujTor([[-0.95, 23.44, 1.0], [3.35, 24.1, 1.0], [18.2, 28.36, 0.8], [19.0, 28.57, 0.45]])
const TOR_G = budujTor([[-1.4, 25.35, 0.8], [3.4, 26.15, 0.8], [...naCzujniku(-1.4, 2.42), 0.6], [...naCzujniku(1.4, 2.42), 0.6], [11.5, 27.85, 0.9], [18.2, 28.4, 0.8], [19.0, 28.57, 0.45]])
export const DROGA = TOR.L
const wTorze = (s: number, T = TOR): [number, number] => {
  const u = s + T.L
  return u <= 0 ? naKole(R0, ROLKA.r, T.kat0 - u / ROLKA.r) : naLamanej(T.P, T.S, u)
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
/** punkt toru etykiet: s = cm od krawędzi odrywania (ujemne w głąb), gora = 0 tor dolny, 1 tor górny (płynne przejście) */
export const tor = (s: number, ugiecie = 1, gora = 0): [number, number] => {
  if (s <= 0) {
    if (gora <= 0) return wTorze(s)
    const a = wTorze(s)
    const b = wTorze(s, TOR_G)
    return [a[0] + (b[0] - a[0]) * gora, a[1] + (b[1] - a[1]) * gora]
  }
  const kl = ugiecie.toFixed(3)
  let z = ZWISY.get(kl)
  if (!z) ZWISY.set(kl, (z = zwis(-0.05, 0.075 * ugiecie, 0.0062 * ugiecie)))
  return z(s)
}
/** miejsce toru (s < 0) pod czujnikiem taśmy: dolnym torem etykiety idą pod nim, górnym leżą na okienku */
export const S_CZUJ = (() => {
  let b = 0
  let m = 99
  for (let s = -TOR.L + 4; s < 0; s += 0.01) {
    const d = Math.abs(wTorze(s)[0] - CZUJ.z)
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
export const rysujTasme = (c: CanvasRenderingContext2D, r: Rodzaj, wierzch: boolean, szer = SZER) => {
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

/** trzpień podający (rolka taśmy, z tyłu) i nawijający (z przodu, z pokrętłem RELEASE), [z, y] — rysunek s. 45 */
export const TRZ_T: [number, number] = [-4.45, 34.27]
export const TRZ_P: [number, number] = [4.54, 34.27]
/** górna rolka taśmy nad wylotem, [z, y] i promień */
export const R_GORNA = { z: 19.84, y: 38.3, r: 0.55 }
export const KAL_X = ET_X + 0.03
const KAL_SZER = 10.6
/** trzpień nawijający bez gilzy (promień listew), gilza w rolce taśmy */
export const GILZA = 2.2
export const GILZA_R = 1.45
/** oś obrotu głowicy [z, y] */
const OS_GL: [number, number] = [9.2, 30.0]
/** prowadnik taśmy pod tylną krawędzią głowicy (rusza się z głowicą) */
const PROW_T = { z: 8.6, y: 28.35, r: 0.35 }
export type TorK = { L: number; druk: number; p: (s: number) => [number, number] }
const TORY = new Map<string, TorK>()
/** kąt na kole c (promień r) w punkcie styczności z prostą do p; dol = punkt po spodniej stronie koła */
const stycznaDol = (c: [number, number], r: number, p: [number, number]) => {
  const a = styczna(c, r, p, 1)
  const b = styczna(c, r, p, -1)
  return Math.sin(a) < Math.sin(b) ? a : b
}
/**
 * Tor taśmy barwiącej: rz = promień rolki, rn = promień nawiniętej, kat = uniesienie głowicy (rad, jak w podnies).
 * Z dołu rolki na tylnym trzpieniu do przodu, pod prowadnikiem i pod głowicą, przed nią w górę, przez górną rolkę
 * i ukośnie w dół pod trzpień nawijający („over the upper ribbon roller and then under the ribbon take-up spindle”, s. 77).
 * s = 0 zejście z rolki, L = wejście na trzpień nawijający.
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
  const p1 = obr([PROW_T.z, PROW_T.y - PROW_T.r - 0.02])
  const p0: [number, number] = [R_SCH.z + 0.1, R_SCH.y - R_SCH.r - 0.02]
  const g = obr([R_GORNA.z - R_GORNA.r * 0.35, R_GORNA.y + R_GORNA.r * 0.98])
  const aZ = stycznaDol(TRZ_T, rz, p0)
  const aN = stycznaDol(TRZ_P, rn, g)
  const P = zaokr(
    [
      naKole(TRZ_T, rz, aZ),
      [...p0, 0.8],
      [...p1, 0.5],
      [...obr([18.9, 28.64]), 0.3],
      [...obr([19.85, 28.76]), 0.3],
      [...obr([20.25, 29.7]), 0.4],
      [...obr([R_GORNA.z + R_GORNA.r + 0.02, R_GORNA.y - 0.1]), 0.3],
      [...obr([R_GORNA.z + R_GORNA.r * 0.72, R_GORNA.y + R_GORNA.r * 0.76]), 0.3],
      g,
      naKole(TRZ_P, rn, aN),
    ] as [number, number, number?][],
    12
  )
  const S = dlugosci(P)
  const L = S[S.length - 1]
  // linia druku: punkt toru pod paskiem grzejnym (z ≈ 19)
  const zd = obr([19.0, 28.64])[0]
  let druk = 0
  P.forEach((q, i) => Math.abs(q[0] - zd) + (q[1] > 31 ? 99 : 0) < Math.abs(P[druk][0] - zd) + (P[druk][1] > 31 ? 99 : 0) && (druk = i))
  // kierunek nawijania na kołach: zgodny z biegiem taśmy w punkcie styczności
  const zgodnie = (c: [number, number], a: number, kier: [number, number]) => (-Math.sin(a) * kier[0] + Math.cos(a) * kier[1] > 0 ? 1 : -1)
  const pT = naKole(TRZ_T, rz, aZ)
  const pN = naKole(TRZ_P, rn, aN)
  const sT = zgodnie(TRZ_T, aZ, [p0[0] - pT[0], p0[1] - pT[1]])
  const sN = zgodnie(TRZ_P, aN, [pN[0] - g[0], pN[1] - g[1]])
  const t: TorK = {
    L,
    druk: S[druk],
    p: (s) => (s <= 0 ? naKole(TRZ_T, rz, aZ + (sT * s) / rz) : s >= L ? naKole(TRZ_P, rn + 0.012 * ((s - L) / (2 * Math.PI * rn)), aN + (sN * (s - L)) / rn) : naLamanej(P, S, s)),
  }
  if (TORY.size > 400) TORY.clear()
  TORY.set(kl, t)
  return t
}
const TORK = torKalki(3.6, GILZA + 0.15)

/** płyta złączy z tyłu kolumny (rysunki s. 29–30): pasek złączy u góry, włącznik i gniazdo zasilania nisko */
export const Z_TYLU = Z0 - 0.02
export const ZLACZA: Record<'wlacznik' | 'zasilanie' | 'lan' | 'usb' | 'szeregowe' | 'antena', [number, number, number]> = {
  wlacznik: [-6.6, 9.2, Z_TYLU],
  zasilanie: [-6.6, 5.4, Z_TYLU],
  lan: [-6.6, 27.6, Z_TYLU],
  usb: [-6.6, 30.6, Z_TYLU],
  szeregowe: [-6.6, 23.6, Z_TYLU],
  antena: [-6.6, 35.2, Z_TYLU - 0.5],
}
export const YT_DR = YT // wysokość drukarki (cm)
export const X_DR: [number, number] = [X0, X1]

// ───────────────────────── model ─────────────────────────

export type Wersja = 'ZT610' | 'ZT620'
/** poszerzenie ZT620 względem ZT610 (cm): 341,45 − 268,2 mm, całe po prawej stronie kolumny */
export const POSZ: Record<Wersja, number> = { ZT610: 0, ZT620: 7.325 }
/** domyślna szerokość podkładu etykiet (cm): 4 cale i 6 cali z zapasem */
export const SZER_W: Record<Wersja, number> = { ZT610: SZER, ZT620: 16.8 }
/** szerokość taśmy barwiącej (cm), zawsze szersza od etykiet */
export const KAL_W: Record<Wersja, number> = { ZT610: KAL_SZER, ZT620: 17.2 }
/** przełączniki docisku głowicy: x wewnętrznego (1, przy ściance) i zewnętrznego (2) */
export const POKR_X: Record<Wersja, [number, number]> = { ZT610: [1.4, 6.5], ZT620: [1.4, 12.8] }
/** kwadratowy pręt przełączników docisku [z, y]; dźwignia siedzi na jego końcu i obraca go razem z przełącznikami (s. 140, 145) */
export const PRET: [number, number] = [18.1, 36.8]

export type Obrazy = { zebra: HTMLImageElement }
/** głowa zebry na obrazku logo [x, y, szer, wys] */
const GLOWA = [71, 45, 194, 214]
export type Czesc = 'kolumna' | 'lewa' | 'drzwi' | 'przod' | 'spod' | 'tyl' | 'sciana'
export const GL_OS: [number, number] = OS_GL // oś głowicy [z, y]
/** oś dźwigni otwierania głowicy [z, y] = oś pręta przełączników */
export const DZW_OS: [number, number] = [18.27, 35.9]
/** środek wałka dociskowego [z, y] i promień */
export const WAL = { z: 19.0, y: 27.7, r: 0.85 }
/**
 * gilotyna (opcja, rysunki instrukcji s. 161–167): x = obudowa, xp = blacha modułu, y = spód, załamanie i tylna krawędź pochyłego wierzchu,
 * z = tył, przód przy załamaniu i przód na dole, zn = przednia ściana ostrza, xs = środek litery V, pol = połowa szerokości ostrza,
 * v = głębokość litery V, dol = środek ostrza opuszczonego, skok = droga ostrza, tn = górna krawędź tnąca, sr = śruba osłony [x, y]
 */
export const GIL = { x: [-3.15, 11.85], xp: [-2.6, 10.9], y: [15.9, 26.35, 27.95], z: [21.55, 24.65, 25.7], zn: 21.27, xs: 4.15, pol: 6.5, v: 0.85, dol: 27.5, skok: 1.0, tn: 29.05, sr: [4.15, 29.95] }
export const GIL_W: Record<Wersja, typeof GIL> = {
  ZT610: GIL,
  ZT620: { ...GIL, x: [GIL.x[0], GIL.x[1] + 7.325], xp: [GIL.xp[0], GIL.xp[1] + 7.325], xs: GIL.xs + 3.6625, pol: GIL.pol + 3.6625, sr: [GIL.sr[0] + 3.6625, GIL.sr[1]] },
}
/** wysokość krawędzi ostrza w miejscu x (noz 0 = opuszczone, 1 = cięcie); ostrze idzie z dołu do góry, najpierw tną końce, na końcu środek */
export const ostrzeY = (x: number, noz: number, w: Wersja = 'ZT610') => GIL.dol + GIL.skok * noz + (GIL.v * Math.abs(x - GIL_W[w].xs)) / GIL_W[w].pol

/** pełne otwarcie drzwi (rad): tak jak na rysunku „Raise the media door” (s. 74) bok drzwi staje prawie pionowo */
const OTW = Math.PI * 0.6
/** pełny obrót dźwigni (rad, rysunek s. 140: ok. 55°) i uniesienie głowicy (rad) przy podnies(1, 1) */
export const DZW_KAT = 1.0
export const GL_KAT = 0.15
/** przyciski: 0 PAUSE, 1 FEED, 2 CANCEL — [x, y, szer, wys] */
export const KLAWISZE: [number, number, number, number][] = [
  [-11.31, 16.52, 2.1, 1.18],
  [-8.67, 16.52, 2.1, 1.18],
  [-5.99, 16.52, 2.1, 1.18],
]
/** środki ikon diod (x) i ich wysokość: rząd nad ekranem */
export const IX = [-11.65, -10.13, -8.58, -7.07, -5.6]
export const IY = 30.76
export class Drukarka {
  g = new THREE.Group()
  czesci: Record<Czesc, THREE.Group>
  /** cały środek drukarki, przesunięty względem obudowy o WN */
  srodek = new THREE.Group()
  mech = new THREE.Group()
  /** boczna płyta podstawy (noga z osłoną i pokrętłem prowadnicy): zasłania tor etykiet z prawej strony */
  plyta = new THREE.Group()
  /** boczna płyta zespołu głowicy z dźwignią (unosi się razem z głowicą) */
  plytaG = new THREE.Group()
  /** przełączniki docisku na belce z podziałką */
  przel = new THREE.Group()
  glowica = new THREE.Group()
  belka = new THREE.Group() // belka z podziałką, przełączniki docisku, górna rolka taśmy (część zespołu głowicy)
  dzwignia = new THREE.Group()
  czujnik = new THREE.Group() // górny czujnik etykiet i czujnik taśmy
  belkaG = new THREE.Group() // (pusta, zgodność z serią ZT411)
  ruchome = new THREE.Group() // wiązka czujnika taśmy
  napinacz = new THREE.Group()
  prowadnica = new THREE.Group()
  /** żółte pokrętło prowadnicy etykiet (rotation.x) */
  pokrP = new THREE.Group()
  rolka = new THREE.Group()
  wieszak = new THREE.Group()
  trzpienie = new THREE.Group()
  kalka = new THREE.Group() // taśma barwiąca: rolka, nawinięta taśma, folia (wysuwa się w bok)
  tasma: Wstega
  tasma2: Wstega
  blona = new Blona(260, 40)
  private blonaU: Record<string, { value: unknown }> = {}
  przyciski: THREE.Mesh[] = []
  ekran: THREE.Mesh
  ekMat: THREE.MeshBasicMaterial
  private szkloM: THREE.MeshPhysicalMaterial
  private diody = {} as Record<Ikona, THREE.MeshBasicMaterial>
  private swDiody: Partial<Record<Ikona, THREE.PointLight>> = {}
  rolkaK = new THREE.Group()
  private gilzaK = new THREE.Group()
  /** taśma nawinięta na trzpieniu nawijającym */
  get gilza() {
    return this.gilzaK
  }
  readonly W: number
  private oknoM!: THREE.MeshPhysicalMaterial
  /** domyślna szerokość podkładu i taśmy barwiącej (cm) */
  readonly SZ: number
  readonly KS: number
  readonly z421 = false
  private ekrTeks = new Map<string, THREE.CanvasTexture>()
  private sw!: { slup: THREE.Mesh; mS: THREE.MeshBasicMaterial; plama: THREE.Mesh; mP: THREE.MeshBasicMaterial; poswiata: THREE.Mesh; mO: THREE.MeshBasicMaterial; nad: THREE.MeshBasicMaterial; swiatlo: THREE.PointLight }
  poZeruj: (() => void)[] = []
  planszeEk: THREE.Mesh[] = [] // ekrany wyjęte z drukarki
  private walecStary: THREE.Mesh[] = []
  // ── części serii (tylko gdy seria = true)
  wydruk!: Wstega
  tasmy: Wstega[] = []
  walek = new THREE.Group() // wałek dociskowy, początek układu na jego osi w połowie długości
  pokretla: THREE.Group[] = [] // przełączniki docisku: wewnętrzny (1), zewnętrzny (2) — obraca się radełkowana nakrętka
  patyczek = new THREE.Group() // czubek z waty = początek układu
  gilotyna = new THREE.Group() // moduł obcinarki przed wałkiem
  /** ruchome części gilotyny: ostrze (y), osłona, śruba osłony z podkładką */
  gil = { noz: new THREE.Group(), oslona: new THREE.Group(), sruba: new THREE.Group() }
  private odrywanie = new THREE.Group() // pochyła płyta odrywania pod wylotem
  zlacza = new THREE.Group() // tył: płyta ze złączami
  kabelGlowicy = new THREE.Group()
  /** środek wałka [x, y, z] */
  WALEK: [number, number, number] = [3.4, WAL.y, WAL.z]
  private skale: { g: THREE.Group; n: { m: THREE.Mesh; v: number; b: number }[]; wsk: THREE.Mesh }[] = []
  private zwoje: THREE.Group[] = []
  private osad: THREE.Mesh[] = []
  private brudW?: { m: THREE.Mesh; t: THREE.Texture; a: number; b: number }
  private czern?: THREE.Texture
  private sr: Record<string, THREE.Object3D> = {}
  private kable: Record<string, Kabel> = {}
  /** seria: gniazdko w ścianie, router, monitor, wstęgi (zt610/dodatki.ts); w modelu bez serii nie istnieje */
  dod!: Dodatki
  private hasla = new Map<string, { m: THREE.Mesh; w: number; h: number; dy: number; szer: number }>() // wielkie słowa za drukarką

  /** obrazy = logo; seria = części i zachowania filmów serii „jedna usterka = jeden film” */
  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'ZT610', readonly seria = false) {
    const W = (this.W = POSZ[wersja])
    const X1 = X1_0 + W
    const GIL = GIL_W[wersja]
    const XB = XW + W // prawa krawędź ciemnych drzwi, dolnego panelu i podstawy
    this.SZ = SZER_W[wersja]
    this.KS = KAL_W[wersja]
    const [KX0, KX1] = POKR_X[wersja]
    const plast = (kolor: string, r = 0.5, cc = 0.1) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: cc, clearcoatRoughness: 0.5, side: THREE.DoubleSide })
    // obudowa: srebrny metalizowany lakier (zdj1–3): jaśniejszy w świetle, ciemniejszy w cieniu, z lekkim połyskiem
    const srebro = (kolor: string, met = 0.42, r = 0.4) => new THREE.MeshPhysicalMaterial({ color: kolor, metalness: met, roughness: r, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 1.25, side: THREE.DoubleSide })
    const jasny = srebro('#C9CCCD', 0.3, 0.42)
    const jasnyP = srebro('#CFD2D3', 0.28, 0.4)
    const bokM = srebro('#AEB2B4', 0.42, 0.42)
    const panelM = new THREE.MeshPhysicalMaterial({ color: '#33383C', roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.5, side: THREE.DoubleSide })
    // ciemny grafit drzwi, dolnego panelu i pochyłej płyty: drobna struktura, półmat
    const grafitO = new THREE.MeshPhysicalMaterial({ color: '#131922', roughness: 0.6, clearcoat: 0.16, clearcoatRoughness: 0.5, envMapIntensity: 0.75, side: THREE.DoubleSide })
    const czarny = plast('#131416', 0.5, 0.15)
    const sczern = plast('#2A2D31', 0.7, 0)
    const ramaM = plast('#2F3236', 0.55, 0.08)
    const szaryM = plast('#6E7378', 0.5, 0.12)
    const jasnySz = plast('#AEB3B7', 0.45, 0.15)
    const blachaM = new THREE.MeshStandardMaterial({ color: '#9A9FA3', metalness: 0.55, roughness: 0.42, envMapIntensity: 1.2, side: THREE.DoubleSide })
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
    /** wierzchołki leżące na płaszczyźnie z = z0 (tył skorupy, przód wyciągnięcia) przesuwa na z = f(y) */
    const profiluj = (g: THREE.BufferGeometry, z0: number, f: (y: number) => number) => {
      const p = g.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - z0) < 1e-3) p.setZ(i, f(p.getY(i)))
      p.needsUpdate = true
      g.computeBoundingBox()
      g.computeBoundingSphere()
      return g
    }

    /** profil przodu jako ścieżka od góry z tyłu (z = zt) do spodu z tyłu */
    const sciezka = (P: Pr, zt: number, y1 = 99): [number, number][] => {
      const q = P.filter((p) => p[1] <= y1 + 1e-6)
      const w = zaokr([[zt, y1 < 99 ? y1 : YT], ...(y1 < 99 ? [[poProfilu(P)(y1), y1, 0.22] as [number, number, number]] : []), ...q.filter((p) => Math.abs(p[1] - y1) > 1e-6), [zt, YB]] as [number, number, number?][], 6)
      return w
    }
    // ── kolumna: srebrna przednia ramka na całą wysokość; panel siedzi w płytkim gnieździe
    const PX: [number, number] = [-12.7, -4.55]
    const PY: [number, number] = [13.13, 31.98]
    siatka(czoloP(sciezka(KOL, ZS), X0, XK, ZS, 0.34, 0.12, { x: [PX[0] - 0.14, PX[1] + 0.14], y: [PY[0] - 0.14, PY[1] + 0.14], r: [0.78, 0.3], gl: GN, faza: 0.2 }), jasnyP, kolumna)
    // panel (wkładka, ekran, klawisze, nadruki) jako całość pochylony o PAN_KAT wokół dolnego załamania; w środku układ płaskiego panelu
    const panO = new THREE.Group()
    panO.position.set(0, PAN_Y, Z1)
    panO.rotation.x = -PAN_KAT
    kolumna.add(panO)
    const pan = new THREE.Group()
    pan.position.set(0, -PAN_Y, -Z1)
    panO.add(pan)
    const zRamki = (w: [number, number], h: [number, number], r: [number, number, number, number], dz?: THREE.Path) => {
      const [tl, tr, br, bl] = r
      const s = new THREE.Shape()
      s.moveTo(w[0] + bl, h[0])
      s.lineTo(w[1] - br, h[0])
      s.absarc(w[1] - br, h[0] + br, br, -Math.PI / 2, 0, false)
      s.lineTo(w[1], h[1] - tr)
      s.absarc(w[1] - tr, h[1] - tr, tr, 0, Math.PI / 2, false)
      s.lineTo(w[0] + tl, h[1])
      s.absarc(w[0] + tl, h[1] - tl, tl, Math.PI / 2, Math.PI, false)
      s.lineTo(w[0], h[0] + bl)
      s.absarc(w[0] + bl, h[0] + bl, bl, Math.PI, 1.5 * Math.PI, false)
      if (dz) s.holes.push(dz)
      return s
    }
    const wytlocz = (s: THREE.Shape, gl: number, sk: number) => wygladz(new THREE.ExtrudeGeometry(s, { depth: gl - sk, bevelEnabled: true, bevelThickness: sk, bevelSize: sk, bevelOffset: -sk, bevelSegments: 4, curveSegments: 16 }), 0.6)
    siatka(wytlocz(zRamki(PX, PY, [0.66, 0.66, 0.2, 0.2]), 0.3, 0.06), panelM, pan).position.z = Z1 + PW - 0.3
    // jasna ramka ekranu: cienka, lekko wystająca
    {
      const w = EKR.w / 2
      const h = EKR.h / 2
      const p = new THREE.Path()
      p.moveTo(EKR.x - w - 0.02, EKR.y - h - 0.02)
      p.lineTo(EKR.x - w - 0.02, EKR.y + h + 0.02)
      p.lineTo(EKR.x + w + 0.02, EKR.y + h + 0.02)
      p.lineTo(EKR.x + w + 0.02, EKR.y - h - 0.02)
      p.closePath()
      siatka(wytlocz(zRamki([-11.42, -5.4], [EKR.y - h - 0.27, EKR.y + h + 0.27], [0.08, 0.08, 0.08, 0.08], p), 0.16, 0.05), plast('#C6CACB', 0.4, 0.3), pan).position.z = Z1 + PW
    }
    this.ekMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
    // silnik ściska światła powyżej 0,78; obraz ekranu jest już gotowym kadrem, więc dostaje odwrotność tej krzywej
    this.ekMat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 q = diffuseColor.rgb; float n = min(max(q.r, max(q.g, q.b)), .955);
          if (n > .78) { float d = .22; float p = d * d / (1. - n) - d + .78; diffuseColor.rgb = q * (p / max(q.r, max(q.g, q.b))); } }`)
    }
    this.ekran = new THREE.Mesh(new THREE.PlaneGeometry(EKR.w, EKR.h), this.ekMat)
    this.ekran.position.set(EKR.x, EKR.y, EKR_Z)
    pan.add(this.ekran)
    this.szkloM = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.12, transparent: true, opacity: 0.06, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 0.6, depthWrite: false })
    const szklo = new THREE.Mesh(new THREE.PlaneGeometry(EKR.w, EKR.h), this.szkloM)
    szklo.position.set(EKR.x, EKR.y, EKR_Z + 0.015)
    pan.add(szklo)
    // nadruki na płaskim przodzie
    const nadruk = (x0: number, x1: number, y0: number, y1: number, h: number, rys: (c: CanvasRenderingContext2D, w: number, hh: number) => void, mat?: THREE.Material, sk = 200, rodzic: THREE.Object3D = pan) => {
      const k = plotno(Math.round((x1 - x0) * sk), Math.round((y1 - y0) * sk))
      const c = k.getContext('2d')!
      c.scale(sk, sk)
      rys(c, x1 - x0, y1 - y0)
      const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0)
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, Z1 + h)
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
    const T = (w: number, s: number) => `${w} ${s}px InterHC, Inter, Arial, sans-serif`
    // rząd ikon z podpisami nad ekranem: zgaszone ikony niewidoczne (dead front), pod nimi drobne jasne podpisy
    nadruk(PX[0] + 0.1, PX[1] - 0.1, 30.05, 31.4, PW + 0.005, (c) => {
      c.fillStyle = '#C3C7C9'
      c.textAlign = 'center'
      c.font = T(600, 0.29)
      IKONY.forEach((n, i) => c.fillText(n.toUpperCase(), IX[i] - PX[0] - 0.1, 31.4 - 30.12, [0.86, 0.76, 0.62, 1.12, 1.14][i]))
      IKONY.forEach((n, i) => ikona(c, n, IX[i] - PX[0] - 0.1, 31.4 - IY, 0.42, '#3B4044'))
    }, undefined, 260)
    IKONY.forEach((n, i) => {
      this.diody[n] = new THREE.MeshBasicMaterial({ color: '#000', opacity: 0, toneMapped: false })
      nadruk(IX[i] - 0.35, IX[i] + 0.35, IY - 0.35, IY + 0.35, PW + 0.02, (c) => ikona(c, n, 0.35, 0.35, 0.42, '#FFFFFF'), this.diody[n], 420).renderOrder = 2
    })
    for (const [n, i] of [['status', 0], ['supplies', 3], ['pause', 1]] as [Ikona, number][]) {
      const s = new THREE.PointLight('#fff', 0, 3, 2)
      s.position.set(IX[i], IY, Z1 + 0.6)
      pan.add(s)
      this.swDiody[n] = s
    }
    // trzy jasne klawisze z ciemnymi znakami: PAUSE, FEED, CANCEL
    const klawiszM = new THREE.MeshPhysicalMaterial({ color: '#C2C6C7', roughness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
    const znak = (i: number, c: CanvasRenderingContext2D) => {
      c.fillStyle = c.strokeStyle = '#26292C'
      if (i === 0) for (const x of [-0.25, 0.07]) c.fillRect(x, -0.28, 0.18, 0.56)
      if (i === 1) {
        // posuw: rolka i krzyż strzałek z kropek (jak na klawiszu FEED)
        c.lineWidth = 0.14
        c.beginPath()
        c.arc(-0.26, 0.04, 0.2, 0, 7)
        c.stroke()
        for (const [x, y] of [[0.2, -0.13], [0.33, 0], [0.2, 0.13], [0.07, 0], [0.46, 0]] as const) {
          c.save()
          c.translate(x, y - 0.03)
          c.rotate(Math.PI / 4)
          c.fillRect(-0.075, -0.075, 0.15, 0.15)
          c.restore()
        }
      }
      if (i === 2) {
        c.lineWidth = 0.17
        c.lineCap = 'butt'
        c.beginPath()
        c.moveTo(-0.25, -0.23)
        c.lineTo(0.25, 0.23)
        c.moveTo(0.25, -0.23)
        c.lineTo(-0.25, 0.23)
        c.stroke()
      }
    }
    KLAWISZE.forEach(([x, y, w, h], i) => {
      // ciemna szczelina wokół klawisza
      siatka(wytlocz(zRamki([x - w / 2 - 0.06, x + w / 2 + 0.06], [y - h / 2 - 0.06, y + h / 2 + 0.06], [0.12, 0.12, 0.12, 0.12]), 0.02, 0.005), plast('#0E0F10', 0.9, 0), pan, false).position.z = Z1 + PW - 0.005
      const g = new THREE.Group()
      siatka(wytlocz(zRamki([-w / 2, w / 2], [-h / 2, h / 2], [0.09, 0.09, 0.09, 0.09]), 0.3, 0.06), klawiszM, g)
      const k = plotno(Math.round(w * 240), Math.round(h * 240))
      const c = k.getContext('2d')!
      c.scale(240, 240)
      c.translate(w / 2, h / 2)
      znak(i, c)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false }))
      m.position.z = 0.305
      g.add(m)
      g.position.set(x, y, Z1 + PW - 0.1)
      g.userData.z = g.position.z
      pan.add(g)
      this.przyciski.push(g as unknown as THREE.Mesh)
    })
    const logoZebry = plotno(446, 112)
    {
      const q = logoZebry.getContext('2d')!
      q.drawImage(obrazy.zebra, 283, 90, 446, 112, 0, 0, 446, 112)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#D9DCDD'
      q.fillRect(0, 0, 446, 112)
    }
    nadruk(PX[0] + 0.1, PX[1] - 0.1, 13.3, 15.8, PW + 0.005, (c) => {
      const u = (x: number) => x - PX[0] - 0.1
      const v = (y: number) => 15.8 - y
      c.fillStyle = '#C3C7C9'
      c.textAlign = 'center'
      c.font = T(600, 0.36)
      ;['PAUSE', 'FEED', 'CANCEL'].forEach((n, i) => c.fillText(n, u(KLAWISZE[i][0]), v(15.2), [0.98, 0.76, 1.16][i]))
      c.drawImage(logoZebry, u(-10.6), v(14.31), 2.4, 0.6)
      c.textAlign = 'left'
      c.fillStyle = '#D9DCDD'
      c.font = T(700, 0.42)
      c.fillText(wersja, u(-8.12), v(13.93), 1.42)
    }, undefined, 260)
    // zaślepka portu USB pod panelem
    {
      const zs = 0.02
      const wn = new THREE.Path()
      wn.moveTo(-9.44, 7.24)
      const u = zRamki([-10.43, -6.88], [7.24, 11.95], [0.34, 0.34, 0.2, 0.2])
      siatka(wytlocz(zRamki([-10.47, -6.84], [7.2, 11.99], [0.36, 0.36, 0.22, 0.22]), 0.03, 0.01), plast('#0C0D0E', 0.95, 0), pan, false).position.z = Z1 - 0.01
      siatka(wytlocz(u, 0.12, 0.05), panelM, pan).position.z = Z1 - 0.02
      siatka(wytlocz(zRamki([-9.44, -7.96], [7.24, 7.66], [0.1, 0.1, 0.02, 0.02]), 0.02, 0.005), plast('#060707', 0.95, 0), pan, false).position.z = Z1 + 0.09
      nadruk(-9.7, -7.6, 8.9, 10.4, 0.115, (c, w, h) => {
        // znak USB: trójząb
        c.translate(w / 2, h / 2)
        c.strokeStyle = c.fillStyle = '#0B0C0D'
        c.lineWidth = 0.085
        c.lineJoin = 'round'
        c.beginPath()
        c.moveTo(-0.72, 0)
        c.lineTo(0.72, 0)
        c.moveTo(-0.42, 0)
        c.lineTo(-0.16, -0.32)
        c.lineTo(0.16, -0.32)
        c.moveTo(-0.16, 0)
        c.lineTo(0.1, 0.32)
        c.lineTo(0.36, 0.32)
        c.stroke()
        c.beginPath()
        c.arc(-0.76, 0, 0.13, 0, 7)
        c.arc(0.2, -0.32, 0.09, 0, 7)
        c.fill()
        c.fillRect(0.3, 0.23, 0.18, 0.18)
        c.beginPath()
        c.moveTo(0.68, -0.13)
        c.lineTo(0.92, 0)
        c.lineTo(0.68, 0.13)
        c.fill()
      }, undefined, 240, pan)
      void zs
      void wn
    }
    // znak NFC na boku ramki
    {
      const k = plotno(360, 300)
      const c = k.getContext('2d')!
      c.strokeStyle = '#6E7478'
      c.lineWidth = 9
      c.beginPath()
      c.roundRect(170, 90, 150, 82, 8)
      c.stroke()
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.arc(215, 190, 45 + i * 38, Math.PI * 0.82, Math.PI * 1.1)
        c.stroke()
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.5), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
      m.rotation.y = -Math.PI / 2
      m.position.set(X0 - 0.004, 13.3, 22.75)
      kolumna.add(m)
    }
    // wkręty na lewym boku przy spodzie
    for (const zw of [17.6, -1.81, -21.33]) {
      siatka(walec(0.4, -0.12, 0.02, 0, 0, 32, 0.09), stal, kolumna).position.set(X0, 2.93, zw)
      siatka(walec(0.17, -0.135, -0.1, 0, 0, 6, 0), plast('#1C1E20', 0.8, 0), kolumna, false).position.set(X0, 2.93, zw)
    }

    // czarna szczelina między kolumną a drzwiami, na całej wysokości przodu i na wierzchu
    const szczM = plast('#08090A', 0.9, 0)
    {
      const q = zaokr([[Z0 + 0.6, YT - 0.25], [22.4, YT - 0.25], ...KOL.slice(1).map(([z, y]) => [z - 0.55, Math.min(y, YT - 0.4)] as [number, number]), [20, YB + 0.1], [20, YT - 1.6], [Z0 + 0.6, YT - 1.6]] as [number, number, number?][])
      siatka(bryla(q, XK - 0.02, XD + 0.05, 0.01, 0.01), szczM, kolumna, false)
    }
    // ── lewa blacha z wierzchem nad kolumną (cienka szczelina na styku z przednią ramką)
    {
      const g = 0.16
      const RL = 0.22
      const s = new THREE.Shape()
      s.moveTo(X0, YB)
      s.lineTo(X0, YT - RL)
      s.absarc(X0 + RL, YT - RL, RL, Math.PI, Math.PI / 2, true)
      s.lineTo(XK, YT)
      s.lineTo(XK, YT - g)
      s.lineTo(X0 + RL, YT - g)
      s.lineTo(X0 + g, YT - RL)
      s.lineTo(X0 + g, YB)
      const e = new THREE.ExtrudeGeometry(s, { depth: ZS - 0.12 - Z0 - 0.3, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 14 })
      e.translate(0, 0, Z0 + 0.3)
      siatka(wygladz(e, 0.4), jasny, lewa)
      siatka(new THREE.BoxGeometry(XK - X0 - 0.12, YT - YB - 0.1, 0.12), plast('#0D0E0F', 0.95, 0), lewa, false).position.set((X0 + XK) / 2, (YB + YT) / 2 - 0.05, ZS - 0.12)
    }
    // zawiasy drzwi na wierzchu, na styku kolumny i drzwi: ciemny pręt z pięciu ogniw
    const zawM = plast('#2B2E31', 0.5, 0.2)
    const ZAWX = XD + 0.5
    for (const z of [-17.95, 12.45]) {
      for (let i = 0; i < 5; i++) {
        const c = siatka(new THREE.CylinderGeometry(0.27, 0.27, 0.98, 24).rotateX(Math.PI / 2), zawM, lewa)
        c.position.set(ZAWX - 0.45, YT + 0.1, z + (i - 2) * 1.04)
      }
      siatka(new RoundedBoxGeometry(0.75, 0.12, 5.2, 2, 0.05), zawM, lewa).position.set(ZAWX - 0.15, YT + 0.02, z)
      // dolne skrzydło na listwie ścianki, dwa wkręty
      siatka(boczna(zaokr([[z - 2.2, YT - 2.0, 0.3], [z + 2.2, YT - 2.0, 0.3], [z + 2.2, YT - 0.35, 0.05], [z - 2.2, YT - 0.35, 0.05]]), SCIANA + 0.12, SCIANA + 0.2, 0.02), jasnySz, lewa)
      for (const dz of [-1.45, 1.45]) {
        siatka(walec(0.24, SCIANA + 0.2, SCIANA + 0.3, YT - 1.45, z + dz, 24, 0.04), stal, lewa)
        siatka(walec(0.1, SCIANA + 0.29, SCIANA + 0.31, YT - 1.45, z + dz, 6, 0), ramaM, lewa, false)
      }
    }

    // ── drzwi komory: ciemny wierzch i dziób z logo, srebrny prawy bok z oknem; obrót wokół zawiasu na wierzchu
    const ZAW = new THREE.Vector3(ZAWX - 0.45, YT + 0.1, 0)
    drzwi.userData.zaw = ZAW
    const dr = new THREE.Group()
    dr.position.copy(ZAW).multiplyScalar(-1)
    drzwi.add(dr)
    // dziób z załamaniami; od spodu cienka listwa cofnięta do środka
    siatka(bryla(zaokr([[21.6, YT], ...DRZ.slice(0, 3), [22.918, 32.08, 0.25], [22.1, 31.95, 0.1], [21.6, 32.3]] as [number, number, number?][], 6), XD, XB - 0.05, 0.1, 0.05), grafitO, dr)
    siatka(bryla(zaokr([[Z0, YT, 0.2], [21.62, YT], [21.62, YT - 0.22], [Z0 + 0.22, YT - 0.22], [Z0 + 0.22, YB + 0.2], [Z0, YB + 0.2]] as [number, number, number?][], 6), XD, XB + 0.12, 0.08, 0.05), grafitO, dr)
    // głowa zebry na dziobie: jasny znak z ciemnym obrysem
    {
      const [zg, yg] = [zD(38.4), 38.4]
      const [zd, yd] = [zD(35.7), 35.7]
      const d = Math.hypot(zd - zg, yd - yg)
      const k = plotno(560, 600)
      const c = k.getContext('2d')!
      const zn = plotno(560, 600)
      const q = zn.getContext('2d')!
      const im = obrazy.zebra
      q.drawImage(im, GLOWA[0], GLOWA[1], GLOWA[2], GLOWA[3], 20, 20, 520, 560)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#0C0D0E'
      q.fillRect(0, 0, 560, 600)
      for (let a = 0; a < 16; a++) c.drawImage(zn, 10 * Math.cos((a / 8) * Math.PI), 10 * Math.sin((a / 8) * Math.PI))
      q.fillStyle = '#E4E6E7'
      q.fillRect(0, 0, 560, 600)
      c.drawImage(zn, 0, 0)
      const w = 2.52 * (560 / 520)
      const h = d * (600 / 560)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: tekstura(k), transparent: true, roughness: 0.4, metalness: 0.2, clearcoat: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
      m.position.set(4.32 + W / 2, (yg + yd) / 2, (zg + zd) / 2 + 0.012)
      m.rotation.x = -Math.atan2(zd - zg, yg - yd)
      m.receiveShadow = true
      dr.add(m)
    }
    // srebrny prawy bok: jedna gruba osłona z profilem przodu, rowkiem w miejscu dolnego załamania, oknem i uchwytem u dołu
    const OKNO = zaokr([[14.88, 36.96, 0.3], [-18.32, 36.91, 0.3], [-20.4, 33.48, 0.3], [-20.55, 20.48, 0.3], [-19.07, 17.27, 0.3], [15.01, 17.14, 0.3], [16.83, 20.58, 0.3], [16.6, 33.27, 0.3]], 6)
    const SZYBA = zaokr([[14.2, 34.78, 0.4], [-17.6, 34.75, 0.4], [-19.2, 32.4, 0.4], [-19.3, 21.6, 0.4], [-18.0, 19.35, 0.4], [14.3, 19.28, 0.4], [15.6, 21.6, 0.4], [15.45, 32.2, 0.4]], 6)
    const YR = 15.3 // rowek na boku
    {
      const P = zaokr([[Z0, YT, 0.3], ...DRZ.slice(0, 4), [22.9, YR + 0.1, 0.05], [22.78, YR, 0.03], [22.9, YR - 0.1, 0.05], ...DRZ.slice(5), [9.1, YB, 0.1], [7.65, 4.83, 0.25], [-10.62, 4.68, 0.25], [-12.39, YB, 0.1], [Z0, YB, 0.2]] as [number, number, number?][], 6)
      siatka(bryla(P, XB + 0.03, X1, 0.12, 0.36, [OKNO], [SZYBA]), bokM, dr)
      // rowek na płaskim boku
      siatka(new THREE.BoxGeometry(0.02, 0.05, 22.5 - Z0 - 0.35), plast('#3A3D40', 0.9, 0), dr, false).position.set(X1 - 0.006, YR, (22.5 + Z0 + 0.35) / 2)
      siatka(new THREE.BoxGeometry(0.02, 0.05, 22.5 - Z0 - 0.35), srebro('#E6E9EA', 0.2, 0.3), dr, false).position.set(X1 - 0.004, YR - 0.06, (22.5 + Z0 + 0.35) / 2)
      // uchwyt: ciemne wnętrze wycięcia i żółty pas
      siatka(boczna(zaokr([[8.6, YB + 0.1, 0.1], [7.4, 5.0, 0.2], [-10.4, 4.9, 0.2], [-11.9, YB + 0.1, 0.1]]), XB + 0.05, X1 - 0.75, 0.03), plast('#141517', 0.7, 0.1), dr, false)
      siatka(boczna(zaokr([[8.1, YB + 0.25, 0.1], [7.75, 2.75, 0.12], [-10.95, 2.6, 0.12], [-11.5, YB + 0.25, 0.1]]), X1 - 0.95, X1 - 0.5, 0.05), plast('#E8C400', 0.45, 0.2), dr, false)
      // ciemna wykładzina wnętrza boku z tym samym oknem
      const w = [YB + 0.3, 6.95, 9.92, 15.5, 32.0, 34.87, YT - 0.3]
      siatka(boczna([...w.map((y) => [zD(y) - 0.3, y] as [number, number]), [Z0 + 0.3, YT - 0.3], [Z0 + 0.3, YB + 0.3]], XB - 0.04, XB + 0.05, 0.01, [SZYBA]), grafitO, dr)
    }
    // okno: czarna błyszcząca rama i przydymiona szyba wtłoczona do środka jak taca
    {
      const ramaO = new THREE.MeshPhysicalMaterial({ color: '#0B0C0D', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9, side: THREE.DoubleSide })
      const wieksze = zaokr([[15.1, 37.2, 0.3], [-18.5, 37.2, 0.3], [-20.7, 33.6, 0.3], [-20.8, 20.4, 0.3], [-19.2, 16.95, 0.3], [15.2, 16.85, 0.3], [17.1, 20.5, 0.3], [16.85, 33.4, 0.3]], 6)
      siatka(boczna(wieksze, X1 - 0.34, X1 - 0.06, 0, [SZYBA]), ramaO, dr)
      this.oknoM = new THREE.MeshPhysicalMaterial({ color: '#22272A', roughness: 0.05, transparent: true, opacity: 0.38, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide })
      const DNO = zaokr([[12.9, 32.2, 0.5], [-16.6, 32.2, 0.5], [-17.9, 30.8, 0.4], [-18.0, 22.8, 0.4], [-17.0, 21.1, 0.4], [13.0, 21.0, 0.5], [14.1, 22.8, 0.4], [14.0, 30.7, 0.4]], 6)
      const taca = new THREE.Mesh(boczna(DNO, X1 - 1.3, X1 - 1.24, 0), this.oknoM)
      dr.add(taca)
      const p: number[] = []
      const I: number[] = []
      const n = SZYBA.length
      for (let i = 0; i < n; i++) p.push(X1 - 0.2, SZYBA[i][1], SZYBA[i][0], X1 - 1.27, DNO[i][1], DNO[i][0])
      for (let i = 0; i < n; i++) {
        const a = 2 * i
        const b = 2 * ((i + 1) % n)
        I.push(a, b, a + 1, a + 1, b, b + 1)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
      g.setIndex(I)
      dr.add(new THREE.Mesh(wygladz(g, 0.3), this.oknoM))
    }

    // ── stały dolny panel z pionowymi żeberkami i gładka pochyła płyta pod wylotem
    siatka(czoloP(sciezka(DRZ, 20.6, 14.88), XD - 0.07, XB - 0.16, 20.6, 0.1, 0.1), grafitO, przod)
    {
      const [x0, dx, n] = W ? [-2.45, 2.572, 9] : [-2.43, 2.207, 7]
      const z0 = (y: number) => zD(y)
      const zeb = zaokr([[z0(14.21) - 0.05, 14.21], [z0(13.9) + 0.17, 13.95, 0.12], [z0(11) + 0.17, 11.0, 0.12], [z0(10.74) - 0.05, 10.74]] as [number, number, number?][])
      for (let k = 0; k < n; k++) siatka(boczna(zeb, x0 + k * dx - 0.1, x0 + k * dx + 0.1, 0.06), grafitO, przod)
    }
    {
      przod.add(this.odrywanie) // osobna grupa: moduł gilotyny wchodzi w miejsce tej płyty
      const A: [number, number] = [18.9, 26.0]
      const B: [number, number] = [23.0, 15.75]
      const L = Math.hypot(A[0] - B[0], A[1] - B[1])
      const [dz, dy] = [(A[0] - B[0]) / L, (A[1] - B[1]) / L]
      const [xa, xb, xc] = [XD - 0.1, 10.85 + W, XB - 0.28]
      const vc = L - 1.05
      const s = new THREE.Shape()
      s.moveTo(xa, 0)
      s.lineTo(xc, 0)
      s.lineTo(xc, vc - 0.12)
      s.quadraticCurveTo(xc, vc, xc - 0.12, vc)
      s.lineTo(xb, vc)
      s.lineTo(xb, L)
      s.lineTo(xa, L)
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelOffset: -0.07, bevelSegments: 4 })
      const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, dy, dz), new THREE.Vector3(0, -dz, dy))
      M.setPosition(0, B[1] + dz * 0.12, B[0] - dy * 0.12)
      siatka(wygladz(g, 0.5).applyMatrix4(M), grafitO, this.odrywanie)
      // listwa nad płytą: dwie krawędzie, między nimi czarna wnęka, na końcach klocki
      {
        const xl = 10.8 + W
        siatka(boczna(zaokr([[18.55, 25.9, 0.05], [19.2, 25.9, 0.08], [19.25, 26.1, 0.05], [18.55, 26.12, 0.05]]), xa, xl, 0.03), grafitO, this.odrywanie)
        siatka(boczna(zaokr([[18.55, 26.72, 0.05], [19.12, 26.72, 0.05], [19.12, 26.88, 0.05], [18.55, 26.88, 0.05]]), xa, xl, 0.03), grafitO, this.odrywanie)
        siatka(boczna([[18.45, 25.9], [18.72, 25.9], [18.72, 26.86], [18.45, 26.86]], xa, xl, 0), plast('#090A0B', 0.9, 0), this.odrywanie)
        for (const [p, q] of [[xa, -1.1], [9.6 + W, xl]]) siatka(boczna(zaokr([[18.6, 26.0, 0.03], [19.1, 26.0, 0.08], [19.06, 26.8, 0.05], [18.6, 26.8, 0.03]]), p, q, 0.05), grafitO, this.odrywanie)
      }
      // ciemne tło w szczelinie między płytą a dolnym panelem
      siatka(boczna([[21.95, 14.2], [22.05, 14.2], [22.05, 16.2], [21.95, 16.2]], XB - 1.2, XB - 0.08, 0), plast('#0C0D0E', 0.95, 0), przod, false)
      siatka(boczna([[20.9, 14.0], [21.7, 14.0], [21.7, 16.0], [20.9, 16.0]], XD - 0.05, XB - 0.35, 0), plast('#0C0D0E', 0.95, 0), przod, false)
      // zawinięty dolny brzeg płyty
      siatka(boczna(zaokr([[B[0] + 0.02, B[1] + 0.3, 0.05], [B[0] + 0.2, B[1] + 0.02, 0.12], [B[0] + 0.08, B[1] - 0.18, 0.1], [B[0] - 0.7, B[1] - 0.12, 0.05], [B[0] - 0.6, B[1] + 0.3, 0.05]]), xa, xc, 0.05), grafitO, this.odrywanie)
    }

    const leb = (x0: number, y: number, z: number, r: number, rodzic: THREE.Object3D, zn = 1, mat: THREE.Material = stal) => {
      const h = 0.45 * r
      const [a, b] = zn > 0 ? [x0, x0 + h] : [x0 - h, x0]
      siatka(walec(r, a, b, y, z, 24, 0.08 * r), mat, rodzic)
      const c = zn > 0 ? b : a
      siatka(walec(r * 0.42, c - 0.02, c + 0.015, y, z, 6, 0.004), ramaM, rodzic, false)
    }
    // ── spód, nóżki, tył
    siatka(boczna([[Z0 + 0.4, YB], [22.6, YB], [22.6, YB + 0.3], [Z0 + 0.4, YB + 0.3]], X0 + 0.2, XB - 0.1, 0), jasny, spod)
    {
      // dno komory, wywinięty prawy brzeg, z tyłu po prawej niska ścianka, z przodu boczna osłona dolnego panelu
      const YF = 3.0
      const zs: [number, number] = [-7.4, -6.2]
      for (const [za, zb] of [[Z0 + 0.5, zs[0]], [zs[1], 21.4]]) siatka(boczna([[za, YF - 0.12], [zb, YF - 0.12], [zb, YF], [za, YF]], XK, XB - 0.2, 0.02), jasnyP, spod)
      siatka(boczna([[zs[0], YF - 0.12], [zs[1], YF - 0.12], [zs[1], YF], [zs[0], YF]], XK, SCIANA + 0.6, 0.02), jasnyP, spod)
      siatka(boczna([[Z0 + 0.5, YB + 0.3], [21.4, YB + 0.3], [21.4, YF + 0.55], [Z0 + 0.5, YF + 0.55]], XB - 0.3, XB - 0.16, 0.03), jasny, spod)
      siatka(boczna([[Z0 + 0.42, YB + 0.3], [Z0 + 0.56, YB + 0.3], [Z0 + 0.56, YF + 0.6], [Z0 + 0.42, YF + 0.6]], XK, XB - 0.2, 0.02), jasny, spod)
      for (const z of [-20.6, 14.8]) leb(XB - 1.0, YF, z, 0.22, spod, 1, stal)
      const tylS: [number, number] = [-19.6, Z0 + 0.6]
      siatka(boczna(zaokr([[tylS[0], YF, 0.05], [tylS[1], YF, 0.05], [tylS[1], 14.4, 0.15], [tylS[0], 14.4, 0.15]]), XB - 1.02, XB - 0.88, 0.03), jasny, spod)
      siatka(boczna(zaokr([[tylS[0], 14.26, 0.05], [tylS[1], 14.26, 0.05], [tylS[1], 14.4, 0.05], [tylS[0], 14.4, 0.05]]), XB - 2.1, XB - 0.95, 0.03), jasny, spod)
      leb(XB - 0.88, 4.3, -23.2, 0.22, spod, 1, stal)
      // boczna osłona pod pochyłą płytą (blacha)
      siatka(boczna(zaokr([[21.2, YF, 0.05], [21.2, 14.7, 0.1], [22.3, 15.2, 0.2], [20.9, 18.6, 0.3], [18.4, 18.0, 0.2], [18.4, YF, 0.05]]), XB - 0.62, XB - 0.48, 0.03), jasnyP, przod)
      for (const [z, y, m] of [[21.2, 17.0, '#B79A55'], [19.2, 16.6, ''], [19.2, 5.0, '']] as [number, number, string][]) leb(XB - 0.48, y, z, 0.26, przod, 1, m ? new THREE.MeshStandardMaterial({ color: m, metalness: 0.85, roughness: 0.3 }) : stal)
    }
    for (const x of [-10.6, XB - 2.4]) for (const z of [16.0, -21.4]) siatka(new THREE.CylinderGeometry(1.0, 0.95, YB, 32), guma, spod).position.set(x, YB / 2, z)
    siatka(czolo({ x: [X0, XK], y: [YB, YT], r: [0.22, 0.05, 0.2, 0.22], z: () => Z0, tyl: Z0 + 0.4, zn: -1, ny: 20 }), jasny, tyl)
    // czarna uszczelka w szczelinie między tyłem kolumny a drzwiami
    siatka(boczna([[Z0 + 0.12, YB + 0.1], [Z0 + 0.3, YB + 0.1], [Z0 + 0.3, YT - 0.15], [Z0 + 0.12, YT - 0.15]], XK - 0.02, XD + 0.03, 0), plast('#0C0D0E', 0.95, 0), tyl, false)

    // ── materiały mechanizmu (jak w ZT411: czarny z połyskiem, szczotkowane aluminium, chrom, guma)
    const czarnyPolysk = new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.3, envMapIntensity: 0.55, side: THREE.DoubleSide })
    const grafit = plast('#34373B', 0.55, 0.1)
    const aluM = new THREE.MeshPhysicalMaterial({ color: '#C4C9CD', metalness: 0.78, roughness: 0.36, envMapIntensity: 1.35, clearcoat: 0.2, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
    const chrom = new THREE.MeshStandardMaterial({ color: '#E9EDEF', metalness: 0.92, roughness: 0.2, envMapIntensity: 2.0 })
    const kolo = (z: number, y: number, r: number, n = 32): [number, number][] => Array.from({ length: n }, (_, i) => [z + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)] as [number, number])
    /** łeb śruby z gniazdem sześciokątnym na płaszczyźnie x = x0, wystaje w stronę zn */

    const toczone = (p: [number, number][], seg = 64) => wygladz(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), 0.5)
    // ── ścianka komory: czarna satynowa blacha (zdjęcia weber-marking, schemat s. 48) z białymi nadrukami toru taśmy,
    // pierścieniami wokół trzpieni, tabliczkami znamionowymi, jasnym pierścieniem w dole i sześciokątnymi łbami śrub
    const scianaM = new THREE.MeshPhysicalMaterial({ color: '#0C0D0F', roughness: 0.46, clearcoat: 0.28, clearcoatRoughness: 0.38, envMapIntensity: 0.9, side: THREE.DoubleSide })
    const SZ0 = Z0 + 0.7
    const SZ1 = 20.75 // przednia krawędź czarnej ścianki ok. 3 cm za przodem (zdj2, otwarta1, zdjęcie z boku); przed nią jasny bok kolumny
    const SY1 = YT - 0.35
    siatka(boczna(zaokr([[SZ0, YB + 0.3, 0.2], [SZ1, YB + 0.3, 0.2], [SZ1, SY1, 0.2], [SZ0, SY1, 0.2]]), XK + 0.02, SCIANA, 0.04), scianaM, sciana)
    // jasna listwa ramy przy kolumnie i górna listwa z zawiasami
    {
      const ys = [12, 15, 18, 22, 27, 32, 34.8, 37, YT - 0.5]
      siatka(boczna([[SZ1 - 0.05, 12], ...ys.map((y) => [zF(y) - 0.9, y] as [number, number]), [SZ1 - 0.05, YT - 0.5]], XK - 0.02, XK + 0.08, 0), jasny, sciana)
    }
    siatka(boczna(zaokr([[SZ0, YT - 1.05, 0.1], [SZ1, YT - 1.05, 0.1], [SZ1, YT - 0.35, 0.05], [SZ0, YT - 0.35, 0.05]]), XK, SCIANA + 0.12, 0.03), jasny, sciana)
    {
      // nadruki: canvas 50 px/cm na płaszczyźnie ścianki (lewa krawędź obrazu = przód)
      const PX = 50
      const W = Math.round((SZ1 - SZ0) * PX)
      const H = Math.round((SY1 - YB - 0.3) * PX)
      const k = plotno(W, H)
      const c = k.getContext('2d')!
      const u = (z: number) => (SZ1 - z) * PX
      const v = (y: number) => (SY1 - y) * PX
      const strzalka = (P: [number, number][], kol: string, gr: number, kres?: [number, number]) => {
        c.strokeStyle = c.fillStyle = kol
        c.lineWidth = gr * PX
        c.lineCap = 'butt'
        c.lineJoin = 'round'
        if (kres) c.setLineDash([kres[0] * PX, kres[1] * PX])
        c.beginPath()
        P.forEach(([z, y], i) => (i ? c.lineTo(u(z), v(y)) : c.moveTo(u(z), v(y))))
        c.stroke()
        c.setLineDash([])
        const [za, ya] = P[P.length - 2]
        const [zb, yb] = P[P.length - 1]
        const a = Math.atan2(v(yb) - v(ya), u(zb) - u(za))
        const L = 0.85 * PX
        const S = 0.36 * PX
        c.beginPath()
        c.moveTo(u(zb) + Math.cos(a) * 0.25 * PX, v(yb) + Math.sin(a) * 0.25 * PX)
        c.lineTo(u(zb) - Math.cos(a) * L + Math.sin(a) * S, v(yb) - Math.sin(a) * L - Math.cos(a) * S)
        c.lineTo(u(zb) - Math.cos(a) * L * 0.72, v(yb) - Math.sin(a) * L * 0.72)
        c.lineTo(u(zb) - Math.cos(a) * L - Math.sin(a) * S, v(yb) - Math.sin(a) * L + Math.cos(a) * S)
        c.closePath()
        c.fill()
      }
      // punkt rysunku instrukcji [px, py] (skala 20,58 px/cm, trzpień nawijający w 537,170) → ścianka [z, y]
      const rp = (x: number, y: number): [number, number] => [4.54 - (x - 537) / 20.58 + WN.z, 34.27 - (y - 170) / 20.58 + WN.y]
      const gladka = (P: [number, number][]) => {
        const g: [number, number][] = []
        for (let i = 0; i < P.length - 1; i++) {
          const p0 = P[Math.max(0, i - 1)]
          const p1 = P[i]
          const p2 = P[i + 1]
          const p3 = P[Math.min(P.length - 1, i + 2)]
          for (let t = 0; t < 1; t += 0.05) {
            const t2 = t * t
            const t3 = t2 * t
            const f = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3)
            g.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
          }
        }
        g.push(P[P.length - 1])
        return g
      }
      // tor etykiet: przerywany łuk nad rolką i strzałka do napinacza
      strzalka(gladka([[1090, 246], [1055, 220], [1000, 202], [945, 195], [880, 205], [820, 237], [775, 277], [735, 325], [692, 360]].map(([x, y]) => rp(x, y))), '#C9CDD1', 0.14, [0.5, 0.36])
      // tor taśmy barwiącej: krótkie strzałki przy trzpieniu nawijającym i przed głowicą
      strzalka([rp(376, 163), rp(420, 185)], '#C9CDD1', 0.12)
      strzalka([rp(336, 292), rp(256, 236)], '#C9CDD1', 0.12, [0.5, 0.36])
      // tabliczki znamionowe
      const tab = (z0: number, z1: number, y0: number, y1: number, model: boolean) => {
        const x = u(z0)
        const y = v(y1)
        const w = (z0 - z1) * PX
        const h = (y1 - y0) * PX
        c.fillStyle = '#EDEEEC'
        c.beginPath()
        c.roundRect(x, y, w, h, 0.2 * PX)
        c.fill()
        const lg = obrazy.zebra
        const lw = 0.55 * PX
        if (lg.width) c.drawImage(lg, x + 0.3 * PX, y + 0.3 * PX, lw, (lw * lg.height) / lg.width)
        c.fillStyle = '#1A1B1D'
        c.font = `800 ${0.5 * PX}px InterHC, Inter, Arial, sans-serif`
        c.fillText('ZEBRA', x + 0.95 * PX, y + 0.75 * PX)
        if (model) {
          c.font = `700 ${0.42 * PX}px InterHC, Inter, Arial, sans-serif`
          c.fillText(wersja + '™', x + 0.45 * w, y + 1.35 * PX)
        }
        c.font = `500 ${0.16 * PX}px InterHC, Inter, Arial, sans-serif`
        c.fillStyle = '#3A3C40'
        let l = model ? 7 : 3
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < (model ? 7 : 2); i++) c.fillRect(x + 0.3 * PX, y + (1.15 + i * 0.34) * PX, (0.9 + los() * 1.6) * PX, 0.1 * PX)
        // kod kreskowy
        let bx = x + (model ? 0.3 : 2.0) * PX
        const by = y + (model ? 3.6 : 1.15) * PX
        while (bx < x + w - 0.4 * PX && bx < x + (model ? 2.6 : 7.4) * PX) {
          const g = 0.02 + 0.05 * los()
          c.fillRect(bx, by, g * PX, (model ? 0.5 : 0.32) * PX)
          bx += (g + 0.03 + 0.05 * los()) * PX
        }
        if (model) {
          c.fillRect(x + w - 1.0 * PX, y + 1.25 * PX, 0.65 * PX, 0.65 * PX)
          c.fillStyle = '#EDEEEC'
          for (let i = 0; i < 26; i++) c.fillRect(x + w - (0.95 - (i % 5) * 0.12) * PX, y + (1.3 + Math.floor(i / 5) * 0.11) * PX, 0.07 * PX, 0.07 * PX)
          c.fillStyle = '#3A3C40'
          for (let i = 0; i < 6; i++) c.fillRect(x + 3.2 * PX, y + (2.2 + i * 0.3) * PX, (1.2 + los()) * PX, 0.09 * PX)
        }
        for (let i = 0; i < 4; i++) c.fillRect(x + w * 0.22, y + (h / PX - 3.6 + i * 0.3) * PX, w * (0.56 - 0.1 * (i % 2)), 0.08 * PX)
      }
      tab(-6.75, -14.75, 4.5, 15.5, false)
      tab(-14.95, -22.95, 4.65, 15.65, true)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(SZ1 - SZ0, SY1 - YB - 0.3), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }))
      m.rotation.y = Math.PI / 2
      m.position.set(SCIANA + 0.012, (SY1 + YB + 0.3) / 2, (SZ0 + SZ1) / 2)
      m.receiveShadow = true
      sciana.add(m)
    }
    // pierścienie wokół trzpieni taśmy (wytłoczenia w blasze)
    const pierscien = (z: number, y: number, r: number, w: number, mat: THREE.Material) => {
      const g = new THREE.RingGeometry(r - w, r, 96, 1)
      const m = siatka(g, mat, sciana, false)
      m.rotation.y = Math.PI / 2
      m.position.set(SCIANA + 0.02, y, z)
      return m
    }
    const szaryRing = plast('#3B3F45', 0.45, 0.2)
    void szaryRing
    for (const q of [prostokat(19.55, 34.8, 20.95, 35.4, 0.05), prostokat(20.0, 34.1, 20.5, 34.85, 0.2)]) siatka(boczna(q, SCIANA - 0.02, SCIANA + 0.02, 0), plast('#26292C', 0.7, 0), sciana, false)
    // sześciokątne łby śrub (jasne) i okrągłe łby
    for (const [z, y] of [[-3.92, 38.7], [-2.04, 31.0], [-0.45, 26.65], [9.87, 35.5], [7.38, 29.6], [-5.23, 4.1], [6.0, 4.1], [16.2, 12.4]]) {
      siatka(walec(0.34, SCIANA, SCIANA + 0.2, y, z, 6, 0.04), stal, sciana)
    }
    // otwory przy przedniej krawędzi
    for (const [z, y, r] of [[19.0, 10.9, 0.45], [19.3, 12.5, 0.2]] as [number, number, number][]) siatka(walec(r, SCIANA - 0.05, SCIANA + 0.015, y, z, 24, 0), plast('#020203', 0.95, 0), sciana, false)

    // ── mechanizm stały
    this.srodek.position.set(0, WN.y, WN.z)
    this.g.add(this.srodek)
    const SR = this.srodek
    SR.add(this.mech)
    const M = this.mech
    const walM = new THREE.MeshStandardMaterial({ color: '#CDD0D1', roughness: 0.62 })
    const XM = 10.3 + W // prawy koniec wałków
    this.walecStary = [siatka(walec(WAL.r, -2.0, 9.0 + W, WAL.y, WAL.z), walM, M), siatka(walec(0.3, SCIANA, XM + 0.6, WAL.y, WAL.z, 24), stal, M)]
    // jasna listwa odrywania przed wałkiem (zdj1, zdj3), po bokach wałka czarne gniazda
    siatka(boczna(zaokr([[19.9, 27.74, 0.05], [20.35, 27.74, 0.05], [20.42, 28.2, 0.08], [20.25, 28.34, 0.06], [19.98, 28.34, 0.06]]), SCIANA + 0.02, XM + 0.58, 0.04), new THREE.MeshPhysicalMaterial({ color: '#D2D5D6', metalness: 0.45, roughness: 0.4, envMapIntensity: 1.2, side: THREE.DoubleSide }), M)
    // czarne tło pod wałkiem: w szczelinie wylotu nie widać wnętrza komory (zdj1, zdj3)
    siatka(boczna([[17.35, 23.4], [17.5, 23.4], [17.5, 27.55], [17.35, 27.55]], SCIANA, XM + 0.3, 0), plast('#060707', 0.95, 0), M, false)
    for (const [xa, xb] of [[SCIANA, -2.08], [9.32 + W, XM + 0.3]]) siatka(boczna(zaokr([[17.6, 26.5, 0.1], [19.85, 26.5, 0.1], [19.85, 28.2, 0.1], [17.6, 28.2, 0.3]]), xa, xb, 0.04), czarny, M)
    const nierdz = new THREE.MeshStandardMaterial({ color: '#D3D8DB', metalness: 0.88, roughness: 0.22, envMapIntensity: 1.7, side: THREE.DoubleSide })
    const zlotyM = new THREE.MeshPhysicalMaterial({ color: '#D9A312', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
    // boczna płyta podstawy: zwężająca się noga, na niej osłona, gniazdo wałka i żółte pokrętło prowadnicy
    M.add(this.plyta)
    const XP0 = XM + 0.3
    const XP1 = XM + 0.56
    const plytaM = new THREE.MeshPhysicalMaterial({ color: '#17191B', roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 1.0, side: THREE.DoubleSide })
    const oslonaM = new THREE.MeshPhysicalMaterial({ color: '#24272A', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
    siatka(boczna(zaokr([[20.3, 28.1, 0.4], [20.3, 27.0, 0.6], [18.03, 16.15, 0.1], [13.34, 16.15, 0.1], [10.4, 20.3, 1.6], [9.75, 22.3, 0.4], [9.45, 23.6, 0.15], [17.0, 25.75, 0.3], [18.0, 27.9, 0.4]]), XP0, XP1, 0.05), plytaM, this.plyta)
    siatka(boczna(zaokr([[17.75, 28.0, 0.1], [17.61, 25.85, 0.25], [11.12, 24.13, 0.1], [10.72, 25.95, 0.1]]), XP0 + 0.02, XP1 + 0.55, 0.08), oslonaM, this.plyta)
    for (const [z, y] of [[16.5, 25.38], [12.45, 24.25]]) leb(XP1 + 0.02, y, z, 0.42, this.plyta, 1, chrom)
    siatka(boczna(zaokr([[19.4, 29.1, 0.3], [18.37, 29.1, 0.3], [17.61, 28.65, 0.25], [17.82, 26.47, 0.3], [18.35, 25.92, 0.3], [18.85, 26.04, 0.3], [19.75, 27.33, 0.3], [19.8, 28.5, 0.3]]), XP1 - 0.01, XP1 + 0.5, 0.05), oslonaM, this.plyta)
    siatka(walec(0.66, XP1 + 0.45, XP1 + 0.56, WAL.y, WAL.z, 40, 0.03), oslonaM, this.plyta)
    siatka(walec(0.46, XP1 + 0.5, XP1 + 0.72, WAL.y, WAL.z, 40, 0.04), chrom, this.plyta)
    siatka(walec(0.33, XP1 + 0.7, XP1 + 0.74, WAL.y, WAL.z, 32, 0.01), stal, this.plyta)
    leb(XP1 + 0.5, 26.45, 18.4, 0.3, this.plyta, 1, chrom)
    leb(XP1, 27.35, 20.0, 0.24, this.plyta, 1, chrom)
    // gniazdo pokrętła prowadnicy i samo pokrętło z żebrami
    siatka(boczna(zaokr([[10.68, 25.9, 0.1], [11.08, 24.13, 0.1], [9.33, 23.5, 0.1], [8.78, 26.5, 0.15], [10.05, 26.95, 0.15]]), XP0 - 0.5, XP1 + 0.3, 0.05), czarny, this.plyta)
    {
      const s = new THREE.Shape()
      const n = 12
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2
        for (const [da, r] of [[0.06, 0.72], [0.12, 0.84], [0.36, 0.84], [0.42, 0.72]]) {
          const a = a0 + da
          i || da > 0.06 ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r * Math.cos(a), r * Math.sin(a))
        }
      }
      s.closePath()
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 3 })
      g.rotateY(Math.PI / 2)
      this.pokrP.position.set(XP1 + 0.32, 24.98, 9.91)
      siatka(wygladz(g, 0.5), zlotyM, this.pokrP)
      siatka(walec(0.5, 0.6, 0.76, 0, 0, 40, 0.08), zlotyM, this.pokrP)
      siatka(walec(0.2, 0.7, 0.82, 0, 0, 24, 0.03), chrom, this.pokrP)
      this.plyta.add(this.pokrP)
    }
    // żebrowana półka pod torem etykiet między głowicą a czujnikiem, śruba prowadząca prowadnicy
    {
      const y = (z: number) => 28.36 - (18.2 - z) * 0.287 - 0.14
      siatka(boczna([[10.9, y(10.9)], [17.75, y(17.75)], [17.75, y(17.75) - 0.35], [10.9, y(10.9) - 0.35]], SCIANA, XP0, 0.03), oslonaM, M)
      for (let z = 11.6; z < 17.5; z += 0.85) siatka(boczna([[z, y(z) + 0.05], [z + 0.28, y(z + 0.28) + 0.05], [z + 0.28, y(z + 0.28) - 0.1], [z, y(z) - 0.1]], SCIANA + 0.4, XP0 - 0.4, 0.02), plytaM, M)
      siatka(walec(0.2, SCIANA, XP0 - 0.4, 24.98, 9.91, 24, 0.03), stal, M)
      siatka(boczna(zaokr([[9.0, 25.3, 0.1], [10.75, 25.85, 0.1], [10.95, 24.4, 0.1], [9.3, 23.8, 0.1]]), SCIANA, SCIANA + 0.5, 0.03), czarny, M)
    }
    // rolka, pod którą schodzi taśma barwiąca: cienka rura z czarnym pierścieniem na końcu
    siatka(walec(R_SCH.r, SCIANA + 0.1, XM - 0.35, R_SCH.y, R_SCH.z, 48, 0.06), aluM, M)
    siatka(walec(0.92, XM - 0.4, XM - 0.1, R_SCH.y, R_SCH.z, 48, 0.06), czarnyPolysk, M)
    siatka(walec(0.86, XM - 0.12, XM - 0.06, R_SCH.y, R_SCH.z, 48, 0.02), nierdz, M)
    siatka(walec(0.5, XM - 0.1, XM + 0.18, R_SCH.y, R_SCH.z, 40, 0.06), chrom, M)

    // ── czujniki: górny czujnik etykiet (belka nad torem ze szczeliną i suwakiem) i czujnik taśmy przy ściance
    SR.add(this.czujnik)
    const C = this.czujnik
    const czM = plast('#2E3236', 0.45, 0.2)
    const pc = (...P: [number, number, number?][]): [number, number, number?][] => P.map(([u, n, r]) => [...naCzujniku(u, n), r] as [number, number, number?])
    // płyta mocująca na ściance, górna i dolna część czujnika (etykiety przechodzą między nimi), na końcach kaptury ze śrubą
    siatka(boczna(zaokr([[6.16, 28.97, 0.5], [7.3, 28.47, 0.4], [7.81, 27.61, 0.4], [9.1, 23.0, 0.2], [8.02, 21.45, 0.5], [6.52, 22.1, 0.4], [5.36, 26.32, 0.3]]), SCIANA, SCIANA + 0.12, 0.03), oslonaM, C)
    siatka(boczna(zaokr(pc([-1.3, 0.17, 0.12], [1.3, 0.17, 0.12], [1.3, 2.28, 0.2], [-1.3, 2.28, 0.2])), SCIANA, XM - 0.05, 0.08), czM, C)
    siatka(boczna(zaokr(pc([-1.3, -0.16, 0.12], [1.3, -0.16, 0.12], [1.3, -1.9, 0.3], [-1.3, -1.9, 0.3])), SCIANA, XM - 0.05, 0.08), czM, C)
    siatka(boczna(pc([-0.35, 2.27], [0.35, 2.27], [0.35, 2.3], [-0.35, 2.3]) as [number, number][], SCIANA + 2.4, XM - 0.8, 0), plast('#0A0B0C', 0.8, 0), C, false)
    for (const zn of [1, -1]) {
      siatka(boczna(zaokr(pc([-1.36, 0.14 * zn, 0.1], [1.36, 0.14 * zn, 0.1], [1.36, 1.7 * zn, 0.2], [0.75, 2.2 * zn, 0.2], [-1.36, 2.2 * zn, 0.25])), XM - 0.1, XM + 0.42, 0.06), czarnyPolysk, C)
      const [zs, ys] = naCzujniku(0.15, 1.05 * zn)
      siatka(walec(0.42, XM + 0.38, XM + 0.62, ys, zs, 40, 0.05), chrom, C)
      siatka(walec(0.26, XM + 0.6, XM + 0.86, ys, zs, 6, 0.04), stal, C)
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= 60; i++) pts.push(new THREE.Vector3(XM + 0.42 + (i / 60) * 0.32, ys + 0.36 * Math.sin((i / 60) * 6 * Math.PI), zs + 0.36 * Math.cos((i / 60) * 6 * Math.PI)))
      siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.045, 8), chrom, C)
    }
    // żółte kółko przesuwu czujnika przezroczystości, wystaje spod dolnego kaptura
    {
      const [zk, yk] = naCzujniku(0.1, -1.72)
      siatka(walec(0.95, XM - 0.12, XM + 0.2, yk, zk, 48, 0.08), zlotyM, C)
      siatka(walec(0.62, XM + 0.12, XM + 0.24, yk, zk, 40, 0.03), czarny, C)
    }
    // wiązka czujnika taśmy: okienko na wierzchu obudowy, światło w górę do taśmy
    const R2 = this.ruchome
    R2.rotation.x = -CZ_O.a // okienko leży na skośnym wierzchu bloku
    C.add(R2)
    const soczewka = (rodzic: THREE.Object3D) => {
      siatka(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 48), czarny, rodzic).position.set(0, 0.0, 0)
      const m = new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false })
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 48), m)
      rodzic.add(s)
      return m
    }
    const nad = soczewka(R2)
    const grad = plotno(4, 256)
    {
      const c = grad.getContext('2d')!
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, 'rgba(255,255,255,.55)')
      g.addColorStop(1, 'rgba(255,255,255,.95)')
      c.fillStyle = g
      c.fillRect(0, 0, 4, 256)
    }
    const mS = new THREE.MeshBasicMaterial({ map: tekstura(grad), color: ZIELONY, transparent: true, depthWrite: false, toneMapped: false })
    const slup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 1, 48, 1, true), mS)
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
    const plama = plaska(mP, new THREE.CircleGeometry(0.3, 48))
    const poswiata = plaska(mO, new THREE.CircleGeometry(0.85, 48))
    const swiatlo = new THREE.PointLight('#fff', 0, 7, 2)
    R2.add(slup, swiatlo)
    this.sw = { slup, mS, plama, mP, poswiata, mO, nad, swiatlo }

    // ── napinacz (dancer): dwie rolki spięte płaską blachą i łącznikiem
    SR.add(this.napinacz)
    {
      const N = this.napinacz
      // dwie rolki, między nimi płaska blacha; na zewnątrz łącznik z dwiema śrubami
      for (const [R, k] of [[R_PROW, 1.12], [R_NAP, 0.95]] as [typeof R_NAP, number][]) {
        siatka(walec(R.r, SCIANA + 0.25, XM + 0.1, R.y, R.z, 56, 0.08), aluM, N)
        siatka(walec(0.3, SCIANA, SCIANA + 0.3, R.y, R.z, 24, 0.03), stal, N)
        siatka(walec(k, XM + 0.12, XM + 0.42, R.y, R.z, 56, 0.08), czarnyPolysk, N)
        leb(XM + 0.42, R.y, R.z, 0.4, N, 1, chrom)
      }
      siatka(boczna(zaokr([[3.75, 26.0, 0.1], [3.4, 24.1, 0.1], [-0.9, 23.5, 0.1], [-1.1, 25.2, 0.1], [2.2, 25.55, 0.2]]), XM + 0.12, XM + 0.36, 0.05), czarnyPolysk, N)
      siatka(boczna(zaokr([[2.5, 25.6, 0.08], [-0.1, 25.25, 0.08], [0.02, 24.35, 0.05], [2.62, 24.7, 0.05]]), SCIANA + 0.3, XM + 0.05, 0.05), nierdz, N)
    }

    // ── zewnętrzna prowadnica etykiet (x = krawędź etykiet)
    SR.add(this.prowadnica)
    {
      const P = this.prowadnica
      // żółta łapka z żebrami, jeździ po śrubie obracanej pokrętłem; wewnętrzna ścianka = krawędź etykiet
      const y = (z: number) => 28.36 - (18.2 - z) * 0.287
      siatka(boczna(zaokr([[9.15, y(9.15) - 0.75, 0.1], [10.75, y(10.75) - 0.75, 0.1], [10.7, y(10.7) + 0.95, 0.25], [9.6, y(9.6) + 0.95, 0.5], [9.05, y(9.05) + 0.25, 0.15]]), 0.02, 0.2, 0.04), zlotyM, P)
      siatka(boczna(zaokr([[9.15, y(9.15) - 0.75, 0.1], [10.75, y(10.75) - 0.75, 0.1], [10.75, y(10.75) - 0.3, 0.1], [9.15, y(9.15) - 0.3, 0.1]]), 0.02, 1.1, 0.04), zlotyM, P)
      siatka(boczna(zaokr([[9.6, y(9.6) - 0.35, 0.05], [9.78, y(9.78) - 0.35, 0.05], [9.78, y(9.78) + 0.7, 0.05], [9.6, y(9.6) + 0.7, 0.05]]), 0.1, 0.75, 0.03), zlotyM, P)
      siatka(boczna(zaokr([[10.35, y(10.35) - 0.35, 0.05], [10.53, y(10.53) - 0.35, 0.05], [10.53, y(10.53) + 0.7, 0.05], [10.35, y(10.35) + 0.7, 0.05]]), 0.1, 0.75, 0.03), zlotyM, P)
    }

    // ── wieszak rolki etykiet (rysunek „media-loading-roll-media”, zdjęcie przez okno): gruby trzpień na trójkątnej płycie, rolka siedzi na nim współśrodkowo
    SR.add(this.wieszak)
    {
      const Wg = this.wieszak
      const [zw, yw] = [ROLKA.z, ROLKA.y]
      const XK2 = 11.75 + W // koniec trzpienia (zdj. ZT600: tuż za szybą drzwi)
      // trójkątna płyta na ściance z zaokrąglonymi narożami i dwoma otworami
      siatka(boczna(zaokr([[zw + 4.6, yw + 8.0, 2.2], [zw + 4.6, yw - 8.0, 2.2], [zw - 9.6, yw, 2.4]], 14), SCIANA, SCIANA + 0.16, 0.04, [kolo(zw + 2.2, yw + 4.9, 1.35).reverse(), kolo(zw + 2.2, yw - 4.9, 1.35).reverse()]), jasnySz, Wg)
      for (const [dz, dy] of [[-5.6, 0], [3.3, 2.6], [3.3, -2.6]]) leb(SCIANA + 0.16, yw + dy, zw + dz, 0.3, Wg, 1, chrom)
      // trzpień: rura z otwartym końcem, w środku nakrętka na osi
      const rura = new THREE.MeshPhysicalMaterial({ color: '#8E959A', metalness: 0.78, roughness: 0.32, envMapIntensity: 1.3, clearcoat: 0.3, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      const prof: [number, number][] = [[0, 0.16], [2.9, 0.16], [2.9, 0.6], [2.42, 0.7], [2.42, XK2 - SCIANA - 0.06], [2.36, XK2 - SCIANA], [2.24, XK2 - SCIANA], [2.18, XK2 - SCIANA - 0.06], [2.18, XK2 - SCIANA - 0.8], [0, XK2 - SCIANA - 0.8]]
      const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 96)
      g.rotateZ(-Math.PI / 2)
      siatka(wygladz(g, 0.5), rura, Wg).position.set(SCIANA, yw, zw)
      siatka(walec(1.45, XK2 - 0.85, XK2 - 0.55, yw, zw, 56, 0.08), oslonaM, Wg)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2
        siatka(new THREE.BoxGeometry(0.75, 0.12, 0.3), oslonaM, Wg, false).position.set(XK2 - 0.42, yw + 2.16 * Math.sin(a), zw + 2.16 * Math.cos(a))
      }
      siatka(walec(1.05, XK2 - 0.6, XK2 - 0.1, yw, zw, 6, 0.08), stal, Wg)
      siatka(walec(0.5, XK2 - 0.12, XK2 + 0.2, yw, zw, 32, 0.06), chrom, Wg)
      // trzy sprężyste blachy, które trzymają gilzę 76 mm
      for (const a0 of [0.55, 0.55 + (Math.PI * 2) / 3, 0.55 + (Math.PI * 4) / 3]) {
        const pk: [number, number][] = []
        for (let i = 0; i <= 14; i++) {
          const u = i / 14
          const a = a0 + 0.95 * u
          const r = 2.44 + (ROLKA.rd - 0.36 - 2.44) * Math.sin(Math.min(1, u * 1.35) * Math.PI / 2)
          pk.push([zw + r * Math.cos(a), yw + r * Math.sin(a)])
        }
        const wsp = pk.map(([z, y]) => [zw + (z - zw) * 0.975, yw + (y - yw) * 0.975] as [number, number]).reverse()
        siatka(boczna([...pk, ...wsp], SCIANA + 1.0, 6.2 + W, 0.01), nierdz, Wg)
      }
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
    SR.add(this.rolka)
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

    // ── głowica (obrót wokół tylnej osi): czarny korpus, pod nim głowica drukująca jak na zdjęciu producenta —
    // srebrna płyta radiatora z uszami, czarna osłona elektroniki, zielona ceramika z brązowym paskiem grzejnym
    this.glowica.position.set(0, GL_OS[1], GL_OS[0])
    SR.add(this.glowica)
    const gl = new THREE.Group()
    gl.position.set(0, -GL_OS[1], -GL_OS[0])
    this.glowica.add(gl)
    const korpusGl = new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.72, envMapIntensity: 0.35, side: THREE.DoubleSide })
    const XG0 = SCIANA + 0.3
    const XG1 = XM - 0.1
    siatka(boczna(zaokr([[19.9, 29.62, 0.08], [19.9, 31.1, 0.3], [15.0, 31.3, 0.5], [11.4, 31.45, 0.6], [9.3, 31.1, 0.6], [8.5, 30.2, 0.45], [8.9, 29.35, 0.35], [10.2, 29.1, 0.35], [16.2, 29.62, 0.1]]), XG0, XG1, 0.14), korpusGl, gl)
    // przednia srebrna płyta (widoczna w wylocie, zdj1–3) i jej wkręty
    const polerM = new THREE.MeshPhysicalMaterial({ color: '#DADDDE', metalness: 0.25, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4, side: THREE.DoubleSide })
    for (const [x, y] of [[-2.55, 30.35], [9.4 + W, 30.35]]) {
      siatka(new THREE.CylinderGeometry(0.28, 0.32, 0.16, 28).rotateX(Math.PI / 2), chrom, gl).position.set(x, y, 20.2)
      siatka(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 6).rotateX(Math.PI / 2), ramaM, gl, false).position.set(x, y, 20.29)
    }
    // osłona głowicy (zdj2): płaska blacha z uszami po bokach, środek niższy, wkręty w uszach; wierzch głowicy ciemny
    {
      const x0 = SCIANA + 0.12
      const x1 = 10.0 + W
      const s = new THREE.Shape(zaokr([[x0, 29.13, 0.12], [x0 + 0.85, 29.13, 0.04], [x0 + 0.85, 28.64, 0.04], [x1 - 0.85, 28.64, 0.04], [x1 - 0.85, 29.13, 0.04], [x1, 29.13, 0.12], [x1, 31.5, 0.2], [x0, 31.5, 0.2]], 6).map(([a, b]) => new THREE.Vector2(a, b)))
      const g = wygladz(new THREE.ExtrudeGeometry(s, { depth: 0.15, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 2, curveSegments: 8 }), 0.5)
      siatka(g, polerM, gl).position.z = 19.97
    }
    siatka(boczna([[12.0, 31.36], [19.95, 31.36], [19.95, 31.52], [12.0, 31.6]], XG0 + 0.1, XG1 - 0.1, 0.03), korpusGl, gl)
    // naklejka ostrzegawcza na wierzchu osłony
    {
      const k = plotno(256, 128)
      const c = k.getContext('2d')!
      c.fillStyle = '#F4F4F0'
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#F2C200'
      c.beginPath()
      c.moveTo(34, 18)
      c.lineTo(62, 70)
      c.lineTo(6, 70)
      c.closePath()
      c.fill()
      c.fillStyle = '#222'
      for (let i = 0; i < 6; i++) c.fillRect(80, 16 + i * 17, 150 - (i % 3) * 22, 6)
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.6 }))
      m.rotation.x = -Math.PI / 2
      m.rotation.z = Math.PI / 2
      m.position.set(XG1 - 2.6, 31.62, 16.2)
      gl.add(m)
    }
    // głowica drukująca: radiator z uszami po bokach (przykręcony do korpusu)
    siatka(boczna(zaokr([[16.1, 29.24, 0.05], [20.05, 29.24, 0.05], [20.15, 29.36, 0.05], [20.15, 29.62], [16.1, 29.62]]), XG0 + 0.1, XG1 - 0.1, 0.03), aluM, gl)
    for (const x of [XG0 + 0.1, XG1 - 1.25]) {
      siatka(boczna(zaokr([[14.9, 29.3, 0.25], [16.3, 29.3], [16.3, 29.48], [14.9, 29.48, 0.25]]), x, x + 1.15, 0.02), aluM, gl)
      const s = siatka(walec(0.24, -0.08, 0.08, 0, 0, 6, 0.02), stal, gl)
      s.rotation.z = Math.PI / 2
      s.position.set(x + 0.58, 29.26, 15.5)
    }
    // czarna osłona elektroniki i zielona ceramika z paskiem grzejnym od spodu
    siatka(boczna(zaokr([[16.35, 28.92, 0.12], [18.1, 28.92, 0.05], [18.1, 29.25], [16.35, 29.25]]), XG0 + 0.5, XG1 - 0.5, 0.04), czarny, gl)
    siatka(boczna([[18.05, 28.77], [19.0, 28.72], [19.9, 28.81], [20.02, 28.98], [20.02, 29.25], [18.05, 29.25]], XG0 + 0.3, XG1 - 0.3, 0.03), new THREE.MeshPhysicalMaterial({ color: '#16654A', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, side: THREE.DoubleSide }), gl)
    siatka(boczna([[19.8, 28.74], [19.0, 28.65], [18.1, 28.7], [18.1, 28.73], [19.0, 28.68], [19.8, 28.77]], SCIANA + 0.7, XM - 0.5, 0), new THREE.MeshPhysicalMaterial({ color: '#7A4A20', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), gl)
    // prowadnik taśmy pod tylną krawędzią, oś obrotu
    siatka(walec(PROW_T.r, SCIANA + 0.3, XM - 0.1, PROW_T.y, PROW_T.z, 32, 0.05), chrom, gl)
    siatka(walec(0.45, XM - 0.1, XM + 0.3, GL_OS[1], GL_OS[0], 32, 0.05), stal, gl)

    // ── belka z podziałką w milimetrach, na niej przełączniki docisku; nad nią rolka taśmy, z boku trójkątna płyta z dźwignią.
    // Cały zespół unosi się razem z głowicą (rysunki „printhead-assembly-open”, „toggle-reposition”), sama dźwignia dodatkowo się obraca.
    gl.add(this.belka)
    const D = this.belka
    const DW = this.przel
    D.add(DW)
    const nierdzP = new THREE.MeshPhysicalMaterial({ color: '#C5CACD', metalness: 0.62, roughness: 0.34, clearcoat: 0.2, envMapIntensity: 1.4, side: THREE.DoubleSide })
    siatka(boczna(zaokr([[PRET[0] - 0.6, PRET[1] - 0.05, 0.08], [PRET[0] + 1.0, PRET[1] - 0.05, 0.08], [PRET[0] + 1.0, PRET[1] + 1.05, 0.08], [PRET[0] - 0.6, PRET[1] + 1.05, 0.08]]), SCIANA + 0.1, XP0, 0.03), nierdzP, D)
    siatka(walec(R_GORNA.r, SCIANA + 0.1, XP0, R_GORNA.y, R_GORNA.z, 56, 0.08), aluM, D)
    {
      // podziałka: 0 w linii wewnętrznej krawędzi etykiet
      const [xa, xb] = [SCIANA + 0.3, XP0 - 0.15]
      const k = plotno(Math.round((xb - xa) * 150), 150)
      const c = k.getContext('2d')!
      c.scale(150, 150)
      c.fillStyle = '#1C1E20'
      c.textAlign = 'center'
      c.font = '600 0.4px InterHC, Inter, Arial, sans-serif'
      const do_ = Math.round(this.SZ + 0.8)
      for (let i = 0; i <= 2 * do_; i++) {
        const x = ET_X + i / 2 - xa
        if (x > xb - xa - (W ? 1 : 0.3)) break // ostatnia liczba nie może wejść pod boczną płytę
        c.fillRect(x - 0.015, i % 2 ? 0.72 : 0.55, 0.03, i % 2 ? 0.28 : 0.45)
        if (i % 2 === 0) c.fillText(String(i * 5), x, 0.44, 0.75)
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, 1), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
      m.position.set((xa + xb) / 2, PRET[1] + 0.5, PRET[0] + 1.006)
      D.add(m)
    }
    {
      const A: [number, number][] = [[18.35, 37.72], [13.0, 34.0], [9.15, 31.3], [8.55, 30.3]]
      siatka(boczna(zaokr([...A.map(([z, y], i) => [z, y, i === 1 || i === 2 ? 0.4 : 0.02] as [number, number, number]), ...A.slice().reverse().map(([z, y], i) => [z + 0.07, y - 0.12, i === 1 || i === 2 ? 0.4 : 0.02] as [number, number, number])]), SCIANA + 0.15, XP0, 0.02), oslonaM, D)
      const kat = Math.atan2(34.0 - 31.3, 13.0 - 9.15)
      for (const u of [0.3, 0.52, 0.74]) {
        const x = SCIANA + 0.15 + u * (XP0 - SCIANA - 0.15)
        const m = siatka(new THREE.CylinderGeometry(0.5, 0.44, 0.05, 40), plytaM, D, false)
        m.scale.set(1.25, 1, 0.62)
        m.rotation.x = -kat
        m.position.set(x, 32.65 + 0.03, 11.08)
        const n = siatka(new THREE.TorusGeometry(0.5, 0.04, 10, 48), nierdz, D, false)
        n.scale.set(1.25, 0.62, 1)
        n.rotation.x = Math.PI / 2 - kat
        n.position.set(x, 32.65 + 0.055, 11.08 + 0.01)
      }
      siatka(new THREE.SphereGeometry(0.4, 24, 12), oslonaM, D, false).position.set((SCIANA + XP0) / 2, 37.0, 17.3)
    }
    // boczna płyta zespołu głowicy: z przodu wysoka, z tyłu zwężona do osi obrotu
    gl.add(this.plytaG)
    siatka(boczna(zaokr([[20.42, 38.9, 0.75], [19.2, 33.95, 0.9], [13.97, 29.4, 0.8], [11.3, 28.2, 0.8], [8.75, 28.45, 0.6], [8.2, 30.85, 0.5], [17.4, 37.1, 0.6], [19.0, 38.75, 0.7]], 8), XP0, XP1, 0.05), plytaM, this.plytaG)
    for (const [z, y] of [[19.75, 38.15], [18.55, 37.3], [19.55, 36.7], [9.3, 30.35], [11.0, 30.2]]) leb(XP1, y, z, 0.36, this.plytaG, 1, chrom)
    siatka(walec(0.42, XP1 - 0.02, XP1 + 0.22, 29.15, 11.0, 40, 0.06), chrom, this.plytaG)
    siatka(walec(0.33, XP1 - 0.02, XP1 + 0.12, 29.0, 12.3, 32, 0.04), stal, this.plytaG)
    siatka(walec(0.16, XP1 - 0.02, XP1 + 0.05, 29.2, 9.3, 20, 0.02), stal, this.plytaG)
    const pokr: THREE.Mesh[][] = []
    const PB = PRET[1]
    const YG = 31.2 // wierzch głowicy pod przełącznikami
    const radelko = (r: number, y0: number, y1: number, ile: number, mat: THREE.Material, zl: THREE.Mesh[], x: number) => {
      const n = siatka(toczone([[0, y0], [r - 0.05, y0], [r, y0 + 0.04], [r, y1 - 0.04], [r - 0.05, y1], [0, y1]]), mat, DW)
      n.position.set(x, 0, PRET[0])
      zl.push(n)
      for (let i = 0; i < ile; i++) {
        const a = (i / ile) * Math.PI * 2
        const z = siatka(new RoundedBoxGeometry(0.06, y1 - y0 - 0.08, 0.08, 1, 0.02), mat, DW, false)
        z.position.set(x + (r + 0.012) * Math.sin(a), (y0 + y1) / 2, PRET[0] + (r + 0.012) * Math.cos(a))
        z.rotation.y = a
        zl.push(z)
      }
    }
    for (const x of [KX0, KX1]) {
      // chromowane jarzmo Π obejmujące pręt, na nim poziome radełkowane pokrętło
      siatka(new RoundedBoxGeometry(1.7, 0.12, 1.55, 2, 0.04), chrom, DW).position.set(x, PB + 0.36, PRET[0])
      for (const dz of [-0.75, 0.75]) siatka(new RoundedBoxGeometry(1.7, 1.05, 0.1, 2, 0.03), chrom, DW).position.set(x, PB - 0.12, PRET[0] + dz)
      siatka(new RoundedBoxGeometry(1.2, 0.1, 1.55, 2, 0.03), chrom, DW).position.set(x, PB - 0.62, PRET[0])
      const zl: THREE.Mesh[] = []
      radelko(0.66, PB + 0.42, PB + 0.66, 30, chrom, zl, x)
      // gwintowany trzpień do wierzchu głowicy
      siatka(toczone([[0, YG], [0.17, YG], [0.17, PB + 0.42], [0, PB + 0.42]], 24), stal, DW).position.set(x, 0, PRET[0])
      for (let y = YG + 1.9; y < PB - 0.7; y += 0.09) siatka(toczone([[0.165, y], [0.2, y + 0.03], [0.165, y + 0.06]], 20), stal, DW, false).position.set(x, 0, PRET[0])
      // radełkowana nakrętka regulacji z podkładką
      radelko(0.6, PB - 1.62, PB - 1.3, 28, chrom, zl, x)
      siatka(toczone([[0.18, PB - 1.74], [0.72, PB - 1.74], [0.72, PB - 1.66], [0.18, PB - 1.66]]), stal, DW).position.set(x, 0, PRET[0])
      pokr.push(zl)
      // sprężyna śrubowa do stopki na głowicy
      const pts: THREE.Vector3[] = []
      const N = 240
      const y0 = YG + 0.25
      const y1 = PB - 1.76
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2 * 6.5
        pts.push(new THREE.Vector3(x + 0.42 * Math.cos(a), y0 + (i / N) * (y1 - y0), PRET[0] + 0.42 * Math.sin(a)))
      }
      siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.055, 10), chrom, DW)
      siatka(toczone([[0, YG], [0.55, YG], [0.55, YG + 0.22], [0, YG + 0.22]]), stal, DW).position.set(x, 0, PRET[0])
    }
    // dźwignia: grafitowa, z okrągłą piastą i złotym paskiem na całej długości, żebrowany koniec; zamknięta zwisa pionowo
    {
      this.dzwignia.position.set(XP1, DZW_OS[1], DZW_OS[0])
      this.plytaG.add(this.dzwignia)
      const L = this.dzwignia
      const dzwM = new THREE.MeshPhysicalMaterial({ color: '#34383B', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
      siatka(walec(0.8, -0.02, 0.25, 0, 0, 40, 0.03), czarny, L)
      const KON_Y = -5.2
      const obrys: [number, number, number?][] = [[-0.79, KON_Y - 0.79, 0.76], [0.79, KON_Y - 0.79, 0.76], [0.79, -1.75, 0.7]]
      for (let i = 0; i <= 26; i++) {
        const a = -0.62 + (i / 26) * (Math.PI + 1.24)
        obrys.push([1.17 * Math.cos(a), 1.17 * Math.sin(a)])
      }
      obrys.push([-0.79, -1.75, 0.7])
      siatka(boczna(zaokr(obrys, 10), 0.2, 1.0, 0.16), dzwM, L)
      const stadion = (r: number, y0: number, y1: number) => {
        const p: [number, number][] = []
        for (let i = 0; i <= 14; i++) p.push([r * Math.cos((i / 14) * Math.PI), y0 + r * Math.sin((i / 14) * Math.PI)])
        for (let i = 0; i <= 14; i++) p.push([r * Math.cos(Math.PI + (i / 14) * Math.PI), y1 + r * Math.sin(Math.PI + (i / 14) * Math.PI)])
        return p
      }
      siatka(boczna(stadion(0.36, 0, KON_Y), 0.98, 1.03, 0.01), czarny, L)
      siatka(boczna(stadion(0.22, 0, KON_Y), 0.98, 1.09, 0.03), zlotyM, L)
      for (let i = 0; i < 5; i++) for (const zn of [-1, 1]) siatka(new RoundedBoxGeometry(0.7, 0.13, 0.34, 2, 0.05), dzwM, L).position.set(0.62, -3.75 - i * 0.3, zn * 0.76)
    }

    // ── trzpienie taśmy barwiącej (zdjęcia z boku i głowicy): nawijający z przodu — duży bęben ze szczotkowanego aluminium
    // z klipsem i czarnym pokrętłem RELEASE; podający z tyłu — srebrna piasta stożkowa, trzpień z płaskimi sprężynami i chromowaną końcówką
    SR.add(this.trzpienie)
    {
      const Tz = this.trzpienie
      const [zp, yp] = [TRZ_P[0], TRZ_P[1]]
      const bebenM = new THREE.MeshPhysicalMaterial({ color: '#C9CED1', metalness: 0.82, roughness: 0.3, envMapIntensity: 1.5, clearcoat: 0.15, clearcoatRoughness: 0.35 })
      siatka(walec(3.43, SCIANA, SCIANA + 0.35, yp, zp, 96, 0.1), jasnySz, Tz)
      siatka(walec(GILZA - 0.04, SCIANA + 0.35, 9.4 + W, yp, zp, 96, 0.12), bebenM, Tz)
      // otwór i klips z drutu na bębnie
      siatka(walec(0.28, -0.1, 0.02, 0, 0, 24, 0), plast('#050506', 0.9, 0), Tz, false).rotation.z = Math.PI / 2
      Tz.children[Tz.children.length - 1].position.set(6.2 + W, yp + GILZA - 0.02, zp)
      {
        const pts = [[1.2, 0.2], [1.2, 0.75], [5.6 + W, 0.75], [5.6 + W, 0.2]].map(([x, a]) => new THREE.Vector3(x, yp + (GILZA + 0.08) * Math.cos(a), zp - (GILZA + 0.08) * Math.sin(a)))
        siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 80, 0.07, 8), chrom, Tz)
      }
      // pokrętło: czarny wieniec z żebrami, płaskie czoło z ikoną i napisem RELEASE
      const wien = new THREE.Shape()
      const n = 14
      for (let i = 0; i < n * 8; i++) {
        const a = (i / (n * 8)) * Math.PI * 2
        const r = [2.36, 2.36, 2.36, 2.36, 2.3, 2.12, 2.12, 2.3][i % 8]
        i ? wien.lineTo(r * Math.cos(a), r * Math.sin(a)) : wien.moveTo(r * Math.cos(a), r * Math.sin(a))
      }
      wien.closePath()
      const pokM = new THREE.MeshPhysicalMaterial({ color: '#141517', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 })
      const g = new THREE.ExtrudeGeometry(wien, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelOffset: -0.14, bevelSegments: 3, curveSegments: 12 })
      g.rotateY(Math.PI / 2)
      siatka(wygladz(g, 0.5), pokM, Tz).position.set(9.4 + W, yp, zp)
      {
        const k = plotno(1024, 1024)
        const c = k.getContext('2d')!
        const C = 512
        const sk = 512 / 2.1
        // czoło pokrętła: złoty pierścień, w środku ciemny otwór bębna
        c.fillStyle = '#141517'
        c.fillRect(0, 0, 1024, 1024)
        c.fillStyle = '#D9A312'
        c.beginPath()
        c.arc(C, C, 2.0 * sk, 0, 7)
        c.fill()
        c.fillStyle = '#1B1D1F'
        c.beginPath()
        c.arc(C, C, 1.62 * sk, 0, 7)
        c.fill()
        const og = c.createRadialGradient(C, C, 0.4 * sk, C, C, 1.42 * sk)
        og.addColorStop(0, '#0A0B0C')
        og.addColorStop(0.8, '#1E2124')
        og.addColorStop(1, '#5C6266')
        c.fillStyle = og
        c.beginPath()
        c.arc(C, C, 1.42 * sk, 0, 7)
        c.fill()
        const m = new THREE.Mesh(new THREE.CircleGeometry(2.1, 96), new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.45 }))
        m.rotation.y = Math.PI / 2
        m.position.set(9.4 + W + 1.5 + 0.17, yp, zp)
        Tz.add(m)
      }
      // trzpień podający: piasta stożkowa przy ściance, trzpień, płaskie sprężyny, chromowana końcówka z otworem
      const [zt, yt] = [TRZ_T[0], TRZ_T[1]]
      siatka(walec(3.78, SCIANA, SCIANA + 0.35, yt, zt, 96, 0.1), jasnySz, Tz)
      siatka(walec(1.25, SCIANA + 0.3, 9.2 + W, yt, zt, 64, 0.08), aluM, Tz)
      for (const x of [2.6, 6.2, 9.0].map((x) => (x > 3 ? x + W * ((x - 2.6) / 6.4) : x))) siatka(walec(1.33, x, x + 0.3, yt, zt, 64, 0.05), stal, Tz)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.9
        for (const [xa, xb] of [[SCIANA + 0.8, 2.4], [3.1, 6.0 + W * 0.56]]) {
          const m = siatka(new RoundedBoxGeometry(xb - xa, 0.1, 0.95, 2, 0.04), nierdz, Tz)
          m.position.set((xa + xb) / 2, yt + 1.28 * Math.sin(a), zt + 1.28 * Math.cos(a))
          m.rotation.x = -a + Math.PI / 2
        }
      }
      siatka(walec(0.92, 9.9 + W, 10.35 + W, yt, zt, 6, 0.08), chrom, Tz)
      siatka(walec(0.5, 10.3 + W, 10.85 + W, yt, zt, 32, 0.08), stal, Tz)
      siatka(walec(1.12, 9.2 + W, 9.92 + W, yt, zt, 64, 0.1), stal, Tz)
    }
    // ── taśma barwiąca: rolka na trzpieniu podającym i taśma nawinięta na trzpieniu nawijającym (skala zwojów = promień)
    SR.add(this.kalka)
    {
      const zwM = new THREE.MeshPhysicalMaterial({ color: '#0C0D0F', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 1.5 })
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
      for (const [gr, [z, y], rd, wew, gilza] of [[this.rolkaK, TRZ_T, GILZA_R, 0.3, true], [this.gilzaK, TRZ_P, GILZA, 0.86, false]] as [THREE.Group, [number, number], number, number, boolean][]) {
        gr.position.set(KAL_X, y, z)
        this.kalka.add(gr)
        if (gilza) {
          const tu = new THREE.CylinderGeometry(rd, rd, this.KS + 0.1, 96, 1, true)
          tu.rotateZ(-Math.PI / 2)
          siatka(tu, tekt, gr).position.x = this.KS / 2
          for (const x of [-0.05, this.KS + 0.05]) {
            const q = siatka(new THREE.RingGeometry(rd - 0.3, rd, 96, 1), tekt, gr)
            q.rotation.y = Math.PI / 2
            q.position.x = x
          }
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
      this.kalka.add(this.blona.g)
      // zużyta taśma (za linią druku) ma negatyw wydruku: tusz przeszedł na etykiety, w tych miejscach folia jest jaśniejsza.
      // Wzór przesuwa się z taśmą: v = (s − posuw) / SKOK; przed linią druku folia jest jednolicie czarna.
      {
        const PX = 100
        const k = plotno(Math.round(KAL_SZER * PX), Math.round(SKOK * PX))
        const c = k.getContext('2d')!
        c.fillStyle = '#000'
        c.fillRect(0, 0, k.width, k.height)
        c.save()
        c.translate(k.width, 0)
        c.scale(-1, 1) // tusz widziany od strony folii: lustrzane odbicie etykiety
        const x0 = (ET_X - KAL_X + 0.35) * PX
        c.fillStyle = '#fff'
        let l = 11
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        c.font = `800 ${0.9 * PX}px InterHC, Inter, Arial, sans-serif`
        c.fillText('A12-04', x0, 1.25 * PX)
        c.font = `600 ${0.36 * PX}px InterHC, Inter, Arial, sans-serif`
        c.fillText('Magazyn 2 · regał 12', x0, 1.8 * PX)
        for (let i = 0; i < 4; i++) c.fillRect(x0, (2.2 + i * 0.32) * PX, (2.2 + 2.4 * los()) * PX, 0.13 * PX)
        let bx = x0
        while (bx < x0 + 8.6 * PX) {
          const g = (0.03 + 0.06 * los()) * PX
          c.fillRect(bx, 3.75 * PX, g, 1.05 * PX)
          bx += g + (0.03 + 0.06 * los()) * PX
        }
        c.fillRect(x0 + 6.4 * PX, 0.45 * PX, 2.2 * PX, 2.2 * PX)
        c.fillStyle = '#000'
        for (let i = 0; i < 49; i++) if (los() > 0.45) c.fillRect(x0 + (6.5 + (i % 7) * 0.29) * PX, (0.55 + Math.floor(i / 7) * 0.29) * PX, 0.27 * PX, 0.27 * PX)
        c.restore()
        const duch = tekstura(k)
        duch.wrapS = duch.wrapT = THREE.RepeatWrapping
        duch.colorSpace = THREE.NoColorSpace
        const geo = this.blona.g.geometry
        const n = geo.attributes.position.count
        geo.setAttribute('uvK', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
        const m = this.blona.mat
        // półmat: przy gładszej folii pojedyncze światło nieba potrafi wybielić całą taśmę naraz
        m.roughness = 0.42
        m.clearcoat = 0.45
        m.clearcoatRoughness = 0.34
        this.blonaU = { sDruk: { value: 1e6 }, posuwK: { value: 0 }, skok: { value: SKOK }, duch: { value: duch } }
        const U = this.blonaU
        m.customProgramCacheKey = () => 'blonaZT610'
        m.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, U)
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvK;\nvarying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = uvK;')
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vK;\nuniform float sDruk;\nuniform float posuwK;\nuniform float skok;\nuniform sampler2D duch;')
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
              float zuzyta = smoothstep(sDruk - 0.05, sDruk + 0.35, vK.y);
              float tusz = texture2D(duch, vec2(vK.x, (vK.y - posuwK) / skok)).r * zuzyta;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.026, 0.027, 0.03), tusz * 0.85);`,
            )
        }
      }
    }

    this.tasma = new Wstega(teksDla, 240, 6, seria)
    this.tasma2 = new Wstega(teksDla, 240)
    SR.add(this.tasma.g, this.tasma2.g)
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
      SR.add(this.wydruk.g)
      for (let i = 0; i < 3; i++) {
        const t = new Wstega(teksDla, 160, 6, true)
        this.tasmy.push(t)
        SR.add(t.g)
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
      const XW1 = 9.0 + W
      this.WALEK = [(XW0 + XW1) / 2, WAL.y, WAL.z]
      M.remove(...this.walecStary)
      M.add(this.walek)
      {
        const Wg = new THREE.Group()
        Wg.position.set(-this.WALEK[0], -this.WALEK[1], -this.WALEK[2])
        this.walek.add(Wg)
        siatka(walec(WAL.r, XW0, XW1, WAL.y, WAL.z), walM, Wg)
        siatka(walec(0.3, SCIANA, XM + 0.4, WAL.y, WAL.z, 24), stal, Wg)
        siatka(walec(0.55, XW1 + 0.02, XW1 + 0.3, WAL.y, WAL.z, 6, 0.06), ramaM, Wg)
        const k = plotno(512, 2048)
        const c = k.getContext('2d')!
        let l = 17
        const los = () => (l = (l * 16807) % 2147483647) / 2147483647
        for (let i = 0; i < 700; i++) {
          const x = los() * 512
          const y = los() * 2048
          const rr = 6 + 26 * los() ** 2
          const gg = c.createRadialGradient(x, y, 0, x, y, rr)
          const a = 0.3 + 0.5 * los()
          gg.addColorStop(0, `rgba(205,196,170,${a})`)
          gg.addColorStop(1, 'rgba(205,196,170,0)')
          c.fillStyle = gg
          c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr)
        }
        const t = tekstura(k, true)
        const g = new THREE.CylinderGeometry(WAL.r + 0.012, WAL.r + 0.012, 1, 96, 1, true)
        g.rotateZ(-Math.PI / 2)
        g.translate(0.5, 0, 0)
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, depthWrite: false }))
        m.position.set(0, WAL.y, WAL.z)
        m.renderOrder = 1
        Wg.add(m)
        this.brudW = { m, t, a: XW0, b: XW1 }
      }

      // ── przełączniki docisku: radełkowane nakrętki obracają się wokół pionowej osi, skala 1–4 unosi się obok
      ;[KX0, KX1].forEach((x, i) => {
        const p = new THREE.Group()
        p.position.set(x, 0, PRET[0])
        DW.add(p)
        for (const m of pokr[i]) {
          m.position.x -= x
          m.position.z -= PRET[0]
          p.add(m)
        }
        this.pokretla.push(p)
        const sk = new THREE.Group()
        sk.position.set(x, PRET[1] - 0.2, PRET[0])
        D.add(sk)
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
          [19.8, 28.74, 19.0, 28.65, 0, 0.5],
          [19.0, 28.65, 18.1, 28.7, 0.5, 1],
        ]) {
          const go = new THREE.BufferGeometry()
          const e = 0.018
          const X3 = [SCIANA + 0.7, SCIANA + 0.7, XM - 0.5]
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
      SR.add(this.patyczek)
      {
        const w = siatka(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 }), this.patyczek)
        w.scale.set(0.36, 0.36, 0.95)
        const t = siatka(new THREE.CylinderGeometry(0.11, 0.11, 13, 20), new THREE.MeshStandardMaterial({ color: '#F4F1E8', roughness: 0.6 }), this.patyczek)
        t.rotation.x = Math.PI / 2
        t.position.z = 7.2
      }

      // ── gilotyna (opcja), wg rysunków instrukcji s. 161–167: moduł wisi w miejscu płyty odrywania. Obudowa z pochyłym wierzchem
      // i pionowymi żebrami, za nią blacha ze szczeliną na etykiety (jej górny brzeg = górna krawędź tnąca) i ostrze w kształcie płytkiego V,
      // które jedzie z dołu do góry; na wierzchu osobna osłona na jednej śrubie radełkowanej z podkładką
      SR.add(this.gilotyna)
      {
        const G = this.gilotyna
        const [cx0, cx1] = GIL.x
        const [px0, px1] = GIL.xp
        const [yb, yg, yt] = GIL.y
        const [zt, zg, zb] = GIL.z
        const obud = new THREE.MeshPhysicalMaterial({ color: '#33373B', roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 1.1, side: THREE.DoubleSide })
        const blacha = new THREE.MeshPhysicalMaterial({ color: '#A7ADB1', metalness: 0.6, roughness: 0.4, envMapIntensity: 1.2, side: THREE.DoubleSide })
        const oslM = new THREE.MeshPhysicalMaterial({ color: '#6A7076', metalness: 0.5, roughness: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 1.2, side: THREE.DoubleSide })
        const ciemne = plast('#0E0F11', 0.85, 0)
        const prost = (x0: number, y0: number, x1: number, y1: number, r: number) => zaokr([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]], 6)
        /** blacha w płaszczyźnie xy: zarys, otwory, tył z0, grubość gr */
        const arkuszXY = (p: [number, number][], dziury: [number, number][][], z0: number, gr: number, faza = 0.012, kat = 0.2) => {
          const s = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, b)))
          for (const d of dziury) s.holes.push(new THREE.Path(d.map(([a, b]) => new THREE.Vector2(a, b))))
          const g = new THREE.ExtrudeGeometry(s, { depth: gr - 2 * faza, bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 2 })
          g.translate(0, 0, z0 + faza)
          return wygladz(g, kat)
        }
        const kolko = (x: number, y: number, r: number, n = 28): [number, number][] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2)] as [number, number])
        const kl = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, rodzic: THREE.Object3D, r = 0.02) => {
          const m = siatka(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, r), mat, rodzic)
          m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
          return m
        }
        /** wałek wzdłuż osi z */
        const wz = (r: number, x: number, y: number, z0: number, z1: number, mat: THREE.Material, rodzic: THREE.Object3D, seg = 40) => {
          const m = siatka(new THREE.CylinderGeometry(r, r, z1 - z0, seg).rotateX(Math.PI / 2), mat, rodzic)
          m.position.set(x, y, (z0 + z1) / 2)
          return m
        }

        // ── obudowa: przód lekko pochylony, u góry łagodne załamanie i pochyły wierzch, po którym zjeżdżają etykiety
        const zO = (y: number) => {
          const a = zb + ((zg - zb) * (y - yb)) / (yg - yb)
          const b = zg + ((zt - zg) * (y - yg)) / (yt - yg)
          return 0.5 * (a + b - Math.sqrt((a - b) * (a - b) + 0.3))
        }
        // szczelina w przodzie (wchodzi w nią zaczep podstawki na etykiety, s. 162): środek od sx0 do sx1, promień sr0
        const [sx0, sx1, sy, sr0] = [cx0 + 1.8, cx1 - 4.1, yg - 1.75, 0.5]
        const obudD = obud.clone()
        obudD.onBeforeCompile = (sh) => {
          sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vPo;\nvoid main() {\n vPo = position;')
          sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vPo;\nvoid main() {\n if (vPo.z > ${(zg - 0.6).toFixed(2)} && distance(vPo.xy, vec2(clamp(vPo.x, ${sx0.toFixed(3)}, ${sx1.toFixed(3)}), ${sy.toFixed(3)})) < ${sr0.toFixed(3)}) discard;`)
        }
        siatka(czolo({ x: [cx0, cx1], y: [yb, yt], r: [0.32, 0.32, 0.16, 0.06], z: (_x, y) => zO(y), tyl: zt - 0.03, nx: 14, ny: 120, kat: 0.5 }), obudD, G)
        {
          const st = (r: number, n = 14): [number, number][] => [
            ...Array.from({ length: n + 1 }, (_, i) => [sx1 + r * Math.cos(-Math.PI / 2 + (i / n) * Math.PI), r * Math.sin(-Math.PI / 2 + (i / n) * Math.PI)] as [number, number]),
            ...Array.from({ length: n + 1 }, (_, i) => [sx0 + r * Math.cos(Math.PI / 2 + (i / n) * Math.PI), r * Math.sin(Math.PI / 2 + (i / n) * Math.PI)] as [number, number]),
          ]
          const g = new THREE.Group()
          g.position.set(0, sy, zO(sy))
          g.rotation.x = Math.atan((zg - zb) / (yg - yb))
          G.add(g)
          siatka(arkuszXY(st(sr0 + 0.22), [st(sr0 - 0.12)], -0.75, 0.74, 0.07, 0.5), obud, g)
          siatka(arkuszXY(st(sr0), [], -0.8, 0.06, 0), ciemne, g, false)
          for (let x = sx0 - 0.2; x < sx1 + 0.3; x += 0.48) siatka(new THREE.BoxGeometry(0.06, 0.8, 0.22), obud, g, false).position.set(x, 0, -0.64)
        }
        // żebra: 7 głównych (6 przerwanych szczeliną) przechodzi przez załamanie na wierzch, między nimi 6 krótkich na samym wierzchu
        const zebro = (x: number, y0: number, y1: number) => {
          const N = 46
          const P = Array.from({ length: N + 1 }, (_, i) => {
            const y = y0 + ((y1 - y0) * i) / N
            const n = Math.hypot(1, (zO(y + 0.01) - zO(y - 0.01)) / 0.02)
            return { z: zO(y), y, nz: 1 / n, ny: -(zO(y + 0.01) - zO(y - 0.01)) / 0.02 / n }
          })
          const dl = [0]
          for (let i = 1; i <= N; i++) dl.push(dl[i - 1] + Math.hypot(P[i].z - P[i - 1].z, P[i].y - P[i - 1].y))
          const h = (i: number) => 0.13 * Math.min(1, Math.sqrt(Math.min(dl[i], dl[N] - dl[i]) / 0.22))
          const poly = [...P.map((p, i) => [p.z + h(i) * p.nz, p.y + h(i) * p.ny] as [number, number]), ...[...P].reverse().map((p) => [p.z - 0.06 * p.nz, p.y - 0.06 * p.ny] as [number, number])]
          siatka(boczna(poly, x - 0.1, x + 0.1, 0.045), obud, G)
        }
        const NZ = W ? 9 : 6 // odstępy między żebrami: ZT620 ma obudowę szerszą o W
        const DZ = (12.24 + W) / NZ
        for (let k = 0; k <= NZ; k++) {
          const x = sx0 - 0.5 + DZ * k
          if (k < NZ) {
            zebro(x, yb + 0.4, sy - sr0 - 0.22)
            zebro(x, sy + sr0 + 0.22, yt - 0.12)
            zebro(x + DZ / 2, yg + 0.12, yt - 0.12)
          } else zebro(x, yb + 0.4, yt - 0.12)
        }

        // ── blacha modułu ze szczeliną na etykiety; nad i pod torem etykiet grzebień prowadnicy
        const ZP = 21.0
        siatka(arkuszXY(prost(px0, 20.9, px1, 30.5, 0.12), [prost(px0 + 0.5, 28.0, px1 - 0.5, GIL.tn, 0.05), kolko(GIL.sr[0], GIL.sr[1], 0.13)], ZP, 0.12), blacha, G)
        kl(px0, px0 + 0.12, 27.3, 30.5, ZP, ZP + 0.6, blacha, G)
        kl(px1 - 0.12, px1, 27.3, 30.5, ZP, ZP + 0.6, blacha, G)
        for (const x of [px0 + 2.2, px1 - 2.25]) {
          wz(0.33, x, 30.03, ZP + 0.1, ZP + 0.17, stal, G)
          for (const q of [0, 1]) siatka(new THREE.BoxGeometry(q ? 0.08 : 0.3, q ? 0.3 : 0.08, 0.02), ciemne, G, false).position.set(x, 30.03, ZP + 0.175)
        }
        {
          const grz = (y0: number, y1: number, ky: number, dol: boolean) => {
            const p: [number, number][] = dol ? [[px0 + 0.3, y0]] : [[px0 + 0.3, y1]]
            for (let x = px0 + 0.75; x < px1 - 0.8; x += 0.27) p.push([x, dol ? ky : ky], [x, dol ? y1 : y0], [x + 0.09, dol ? y1 : y0], [x + 0.09, ky])
            p.push(dol ? [px1 - 0.3, y0] : [px1 - 0.3, y1])
            return p
          }
          siatka(arkuszXY(grz(27.4, 28.2, 28.0, true), [], 20.9, 0.08, 0), ciemne, G)
          siatka(arkuszXY(grz(28.8, 29.3, 28.98, false), [], 20.9, 0.08, 0), ciemne, G)
        }
        // wspornik po lewej: nóżka stoi na wierzchu obudowy, na półce dwa otwory
        kl(px0 + 0.14, px0 + 0.26, 27.2, 29.12, 21.5, 22.15, blacha, G)
        kl(px0 + 0.14, px0 + 2.0, 29.02, 29.12, 21.5, 22.15, blacha, G)
        for (const x of [px0 + 0.6, px0 + 1.55]) {
          const m = siatka(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 24), ciemne, G, false)
          m.position.set(x, 29.122, 21.84)
        }

        // ── ostrze: płytkie V (końce wyżej niż środek), krawędź tnąca u góry; początek układu na krawędzi w środku
        const noz = this.gil.noz
        G.add(noz)
        {
          const [a, b] = [GIL.xs - GIL.pol, GIL.xs + GIL.pol]
          const klinga = new THREE.MeshPhysicalMaterial({ color: '#8F999F', metalness: 0.62, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 1.3, side: THREE.DoubleSide })
          siatka(arkuszXY([[a, -2.4], [b, -2.4], [b, GIL.v], [GIL.xs, 0], [a, GIL.v]], [], GIL.zn - 0.1, 0.1, 0.008), klinga, noz).name = 'klinga'
          // szlif: jaśniejszy pasek wzdłuż krawędzi
          const w = 0.17
          siatka(arkuszXY([[a, GIL.v - w], [GIL.xs, -w], [b, GIL.v - w], [b, GIL.v - 0.004], [GIL.xs, -0.004], [a, GIL.v - 0.004]], [], GIL.zn - 0.002, 0.012, 0), metal, noz, false)
        }

        // ── osłona (s. 163): tylna blacha z okienkiem na etykiety i dolnym fartuchem zasłaniającym ostrze, pochyły daszek z przodu,
        // wycięcie z języczkiem na śrubę, po bokach uszy obejmujące blachę modułu
        const os = this.gil.oslona
        G.add(os)
        {
          const [a, b] = [px0 + 0.32, px1 - 0.3]
          const [sx, syy] = GIL.sr
          siatka(arkuszXY(zaokr([[a, 30.62], [a, 28.0], [a + 0.75, 28.0, 0.08], [a + 0.75, 27.3, 0.08], [b - 0.9, 27.3, 0.08], [b - 0.9, 28.0, 0.08], [b, 28.0], [b, 30.62]], 5), [prost(a + 0.5, 28.17, b - 0.45, 29.02, 0.14), kolko(sx, syy, 0.17)], 21.36, 0.08), oslM, os)
          kl(a, b, 30.55, 30.63, 21.36, 21.66, oslM, os)
          const [dy, dz] = [1.4, 0.58]
          const L = Math.hypot(dy, dz)
          const dasz = siatka(arkuszXY(zaokr([[a, 0, 0.05], [b - 0.36, 0, 0.45], [b, L, 0.02], [a, L, 0.02]], 8), [zaokr([[sx - 0.62, L - 1.12, 0.12], [sx + 0.62, L - 1.12, 0.12], [sx + 0.76, L - 0.04, 0.04], [sx - 0.76, L - 0.04, 0.04]], 6)], -0.04, 0.08), oslM, os)
          dasz.rotation.x = -Math.asin(dz / L)
          dasz.position.set(0, 30.59 - dy, 21.62 + dz)
          // zagięty do tyłu dolny brzeg daszka
          kl(a + 0.05, b - 0.75, 29.15, 29.22, 22.0, 22.22, oslM, os)
          siatka(arkuszXY(zaokr([[sx - 0.56, 30.56], [sx - 0.56, 29.95, 0.1], [sx, 29.5, 0.3], [sx + 0.56, 29.95, 0.1], [sx + 0.56, 30.56]], 6), [kolko(sx, syy, 0.17)], 21.44, 0.07), oslM, os)
          for (const [u0, u1, w0, w1] of [[a - 0.46, a - 0.38, a - 0.46, a + 0.08], [b + 0.36, b + 0.44, b - 0.08, b + 0.44]]) {
            kl(u0, u1, 27.95, 30.25, 21.1, 21.74, oslM, os)
            kl(w0, w1, 27.95, 30.25, 21.66, 21.74, oslM, os)
          }
          for (const x of [a, b - 0.08]) kl(x, x + 0.08, 28.0, 30.25, 21.38, 21.72, oslM, os)
        }

        // ── śruba radełkowana z podkładką; początek układu w osi, z = 0 przy dokręconej
        const sru = this.gil.sruba
        G.add(sru)
        {
          sru.position.set(GIL.sr[0], GIL.sr[1], 0)
          wz(0.14, 0, 0, 20.75, 21.6, stal, sru)
          for (let i = 0; i < 6; i++) wz(0.16, 0, 0, 20.8 + 0.1 * i, 20.85 + 0.1 * i, stal, sru, 24)
          wz(0.33, 0, 0, 21.52, 21.6, metal, sru)
          wz(0.25, 0, 0, 21.6, 22.1, plast('#26282B', 0.5, 0.2), sru)
          const gal = Array.from({ length: 180 }, (_, i) => {
            const f = (i / 180) * Math.PI * 2
            const r = 0.47 + 0.07 * Math.tanh(1.5 * (Math.cos(9 * f) + 0.75))
            return [r * Math.cos(f), r * Math.sin(f)] as [number, number]
          })
          siatka(arkuszXY(gal, [], 22.1, 1.35, 0.05, 0.4), plast('#26282B', 0.5, 0.25), sru)
          wz(0.11, 0, 0, 23.4, 23.46, stal, sru, 24)
        }

        // ── tył modułu: przekładnia i silnik z pokrętłem (s. 164–165), z prawej wspornik ze śrubą mocującą moduł do drukarki
        const [mx, my] = [7.9 + W, 22.0]
        wz(1.95, mx, my, 16.4, 20.6, blacha, G, 56)
        wz(1.75, mx, my, 15.2, 16.4, szaryM, G, 56)
        wz(2.05, mx - 0.2, my + 0.3, 20.3, ZP, szaryM, G, 56)
        wz(2.0, mx - 2.6, my + 0.9, 20.3, ZP, szaryM, G, 56)
        wz(0.18, mx, my, 14.3, 15.2, stal, G)
        wz(0.48, mx, my, 13.6, 14.5, czarny, G, 14)
        siatka(boczna(prostokat(17.9, 23.95, 21.08, 25.5, 0.1), 11.36 + W, 11.46 + W, 0.02, [kolo(18.5, 24.75, 0.16)]), blacha, G)
        kl(px1 - 0.05, 11.46 + W, 23.95, 25.5, ZP, ZP + 0.1, blacha, G)
        siatka(walec(0.45, 11.44 + W, 11.62 + W, 24.75, 19.7, 32, 0.05), chrom, G)
        siatka(walec(0.2, 11.6 + W, 11.68 + W, 24.75, 19.7, 6, 0.02), ramaM, G, false)
      }

      // ── kabel głowicy: wtyczka na wierzchu głowicy, wiązka do ścianki
      gl.add(this.kabelGlowicy)
      {
        const K = this.kabelGlowicy
        const xw = 3.2
        siatka(new RoundedBoxGeometry(3.4, 0.5, 1.1, 2, 0.08), plast('#EDEDE6', 0.6, 0), gl).position.set(xw, 31.6, 12.0)
        const wt = new THREE.Group()
        K.add(wt)
        siatka(new RoundedBoxGeometry(3.2, 0.55, 0.95, 2, 0.1), czarny, wt).position.set(xw, 32.1, 12.0)
        this.sr.wtykGl = wt
        const kab = new Kabel(0.22, plast('#2A2C30', 0.6, 0), 60, 10)
        wt.add(kab.m)
        this.kable.glowica = kab
      }

      // ── tył: pasek złączy w kolumnie (rysunki s. 29–30): u góry złącza danych, nisko włącznik i gniazdo zasilania
      this.czesci.tyl.add(this.zlacza)
      {
        const Z = this.zlacza
        const zp = Z_TYLU
        siatka(boczna(prostokat(zp, 3.0, zp + 0.2, 37.0, 0.1), -8.3, -4.9, 0.05), plast('#B5B9BB', 0.5, 0.15), Z)
        const pl = (x: number, y: number) => new THREE.Vector3(x, y, zp - 0.005)
        const ramka = (x: number, y: number, w: number, h: number, kol = czarny) => {
          const m = siatka(new RoundedBoxGeometry(w, h, 0.3, 2, 0.05), kol, Z)
          m.position.copy(pl(x, y))
          return m
        }
        const [wx, wy] = ZLACZA.wlacznik
        ramka(wx, wy, 1.7, 2.5)
        const wl = new THREE.Group()
        wl.position.copy(pl(wx, wy)).add(new THREE.Vector3(0, 0, -0.16))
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
        const [zx, zy] = ZLACZA.zasilanie
        ramka(zx, zy, 2.2, 1.8)
        siatka(new RoundedBoxGeometry(1.7, 1.25, 0.32, 2, 0.12), plast('#08090A', 0.7, 0), Z).position.copy(pl(zx, zy)).add(new THREE.Vector3(0, 0, -0.03))
        const [lx, ly] = ZLACZA.lan
        const [ux, uy] = ZLACZA.usb
        const [sx, sy] = ZLACZA.szeregowe
        ramka(lx, ly, 1.6, 1.4, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(1.2, 0.95, 0.34, 1, 0.03), plast('#0A0A0B', 0.8, 0), Z).position.copy(pl(lx, ly)).add(new THREE.Vector3(0, 0, -0.03))
        ramka(ux, uy, 1.25, 1.15, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(0.85, 0.75, 0.34, 1, 0.03), plast('#2B5DAA', 0.6, 0), Z).position.copy(pl(ux, uy)).add(new THREE.Vector3(0, 0, -0.03))
        ramka(sx, sy, 1.05, 2.9, plast('#BFC3C6', 0.4, 0.2))
        siatka(new RoundedBoxGeometry(0.62, 2.1, 0.36, 2, 0.15), plast('#0A0A0B', 0.8, 0), Z).position.copy(pl(sx, sy)).add(new THREE.Vector3(0, 0, -0.03))
        for (const [dx, kol] of [[-0.45, '#2CC84B'], [0.45, '#F2A81D']] as [number, string][]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshBasicMaterial({ color: kol, toneMapped: false }))
          m.position.copy(pl(lx + dx, ly + 0.57)).add(new THREE.Vector3(0, 0, -0.16))
          m.rotation.y = Math.PI
          Z.add(m)
          this.sr[`lan${dx < 0 ? 'Z' : 'Y'}`] = m
        }
        const an = new THREE.Group()
        an.position.copy(pl(ZLACZA.antena[0], ZLACZA.antena[1])).add(new THREE.Vector3(0, 0, -0.5))
        Z.add(an)
        siatka(walec(0.38, -0.5, 0.5, 0, 0, 24, 0.05), czarny, an).rotation.y = Math.PI / 2
        const pr = siatka(new THREE.CylinderGeometry(0.42, 0.5, 9.5, 32), czarny, an)
        pr.position.y = 4.9
        this.sr.antena = an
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
    }
    this.zeruj()
  }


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
  /** ekran: stan albo null = wygaszony; moc = jasność podświetlenia (seria) */
  pokaz(s: StanEkranu | null, moc = 1) {
    if (s === null) {
      if (this.czern) this.ekMat.map = this.czern
      else this.ekMat.color.setScalar(0.08)
      return
    }
    this.ekMat.color.setScalar(moc)
    this.ekMat.map = this.ekranTeks(s)
  }
  /** odbicie szyby: 1 = normalne, 0 = brak (kamera wlatuje w ekran) */
  szklo(x: number) {
    this.szkloM.opacity = 0.06 * x
    this.szkloM.clearcoat = 0.4 * x
  }
  /** przyciemnienie okna w drzwiach: 1 = normalne, 0 = kamera właśnie przez nie przelatuje */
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
  /** drzwi: 0 zamknięte, 1 podniesione jak na rysunku s. 74 */
  otworz(x: number) {
    this.czesci.drzwi.rotation.z = OTW * x
  }
  /** obie boczne płyty (podstawy i głowicy z dźwignią): schowane odsłaniają tor etykiet z boku */
  plyty(widac: boolean) {
    this.plyta.visible = this.plytaG.visible = widac
  }
  /** dźwignia 0..1 (1 = obrócona w górę, głowica zwolniona) i głowica 0..1 */
  podnies(dz: number, gl: number) {
    this.dzwignia.rotation.x = DZW_KAT * dz
    this.glowica.rotation.x = -GL_KAT * gl
  }
  /** położenie wiązki czujnika taśmy w poprzek toru (cm) */
  czujnikX(x: number) {
    this.ruchome.position.set(x, CZUJ.y, CZUJ.z)
  }
  /**
   * światło czujnika taśmy: moc 0..1; zaslon 1 = etykiety leżą na okienku i zatrzymują je tuż nad nim, 0 = idzie w górę do taśmy;
   * naTasmie = jasna plamka na spodzie taśmy barwiącej
   */
  swiatlo(moc: number, zaslon = 0, naTasmie = false, kolor = ZIELONY) {
    const w = this.sw
    const dol = 0.02
    const gora = this.doTasmy
    const top = gora + (0.12 - gora) * zaslon
    w.slup.visible = moc > 0.01
    w.slup.scale.y = Math.max(0.01, top - dol)
    w.slup.position.set(0, (top + dol) / 2, 0)
    w.mS.color.set(kolor)
    w.mS.opacity = 0.8 * moc
    w.plama.visible = naTasmie && moc > 0.01 && zaslon < 0.99
    w.plama.position.set(0, gora - 0.02, 0)
    w.mP.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.3).multiplyScalar(2.6)
    w.mP.opacity = moc * (1 - zaslon)
    w.poswiata.visible = moc > 0.01 && zaslon > 0.01
    w.poswiata.position.set(0, 0.13, 0)
    w.mO.color.set(kolor)
    w.mO.opacity = 0.95 * moc * zaslon
    w.nad.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.4).multiplyScalar(0.12 + 0.88 * moc)
    w.swiatlo.color.set(kolor)
    w.swiatlo.intensity = 2.6 * moc * (1 - 0.8 * zaslon)
    w.swiatlo.position.set(0, zaslon > 0.5 ? 0.3 : 0.6, 0)
  }
  /** odległość od okienka czujnika do taśmy barwiącej nad nim (cm) */
  private doTasmy = (() => {
    const T = torKalki(3.6, GILZA + 0.15)
    let y = CZUJ.y + 1.4
    for (let s = 0; s < T.druk; s += 0.02) {
      const [z, yy] = T.p(s)
      if (Math.abs(z - CZUJ.z) < 0.03) {
        y = yy
        break
      }
    }
    return y - CZUJ.y
  })()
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
  /**
   * taśma etykiet od rolki do wylotu; zmiana = miejsce na torze, za którym (w stronę rolki) idzie drugi rodzaj;
   * gora = 0 etykiety pod rolkami i czujnikami (dobrze), 1 = nad nimi (źle: zasłaniają czujnik taśmy), płynnie
   */
  etykiety(o: { posuw?: number; wystaje?: number; ugiecie?: number; druk?: Rodzaj; druk2?: Rodzaj; zmiana?: number; bok?: number; od?: number; bokS?: (s: number) => number; szer?: number; pusta?: Rodzaj; gora?: number } = {}) {
    if (this.seria) return this.etykietySerii(o)
    const { posuw = 0, wystaje = 7.5, ugiecie = 1, druk = 'druk', druk2 = 'otwor', zmiana, bok = 0, od = -DROGA - 0.6, gora = 0 } = o
    const p = (s: number) => tor(s, ugiecie, gora)
    const GL = -1.4 // linia druku: za nią etykieta jest zadrukowana
    if (zmiana === undefined) {
      this.tasma.ustaw(od, Math.min(GL, wystaje), p, ET_X + bok, posuw, 'puste', this.SZ)
      this.tasma2.ustaw(GL, wystaje, p, ET_X + bok, posuw, druk, this.SZ)
    } else {
      this.tasma.ustaw(od, zmiana, p, ET_X + bok, posuw, druk2, this.SZ)
      this.tasma2.ustaw(zmiana, wystaje, p, ET_X + bok, posuw, 'puste', this.SZ)
    }
    this.rolka.position.x = bok
    this.rolka.rotation.x = posuw / ROLKA.r
  }
  /**
   * seria: etykiety na całym torze. Do linii druku (s = −1,4) taśma pusta (pusta), za nią wydruk (druk).
   * posuw, wystaje = ile cm wychodzi za krawędź odrywania, bok = przesunięcie w bok (cm), bokS(s) = przesunięcie zależne od miejsca,
   * szer = szerokość podkładu (domyślnie dla wersji), ugiecie = zwis wylotu, gora = tor górny (0..1)
   */
  private etykietySerii(o: { posuw?: number; wystaje?: number; ugiecie?: number; druk?: Rodzaj; bok?: number; od?: number; bokS?: (s: number) => number; szer?: number; pusta?: Rodzaj; gora?: number }) {
    const { posuw = 0, wystaje = 0.4, ugiecie = 1, druk = 'druk', bok = 0, od = -DROGA - 0.6, bokS, szer = this.SZ, pusta = 'puste', gora = 0 } = o
    const p = (s: number) => tor(s, ugiecie, gora)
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
  }
  /** rozsunięcie obudowy na części (1 = pełne); obroty zostają (drzwi mogą być otwarte) */
  rozloz(f: (c: Czesc) => number) {
    const K: Record<Czesc, [number, number, number]> = {
      kolumna: [-10, 0, 30],
      lewa: [-34, 0, 0],
      drzwi: [34, 12, 0],
      przod: [3, -3, 27],
      spod: [0, -17, 0],
      tyl: [-7, 0, -34],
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
  /** odsłonięcie czujników: głowica, pręt docisku i trzpienie odjeżdżają w górę poza kadr (0..1) */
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
    const A = SCIANA + 0.7
    const B = 10.1 + this.W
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
    {
      // współrzędne wzoru zużytej taśmy (u w poprzek, s wzdłuż toru) — ta sama siatka wierszy co w Blona.ustaw
      const s0 = o.od ?? -1
      const s1 = Math.min(kon, T.L + 2)
      const NS = 260
      const NX = 40
      const ds = Math.max(szer / NX / ZM_SKOS, (s1 - s0) / NS)
      const W = Math.min(NS, Math.ceil((s1 - s0) / ds - 1e-6))
      const A = this.blona.g.geometry.attributes.uvK as THREE.BufferAttribute
      for (let i = 0; i <= W; i++) {
        const s = Math.min(s1, s0 + ds * i)
        for (let j = 0; j <= NX; j++) A.setXY(i * (NX + 1) + j, ((j / NX) * szer) / KAL_SZER, s)
      }
      A.needsUpdate = true
      this.blonaU.sDruk.value = T.druk
      this.blonaU.posuwK.value = posuw
    }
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
    const z = Z_TYLU - 0.3 - 7 * (1 - x)
    g.position.set(poz[0], poz[1], z)
    const dl = nazwa === 'zas' ? 2.6 : nazwa === 'lan' ? 2.2 : 2.0
    const z1 = z - dl
    if (ogon?.length) return void kb.ustaw([[poz[0], poz[1], z1 + 0.05], [poz[0], poz[1], z1 - 1.5], [poz[0], poz[1] - 0.4, z1 - 4], ...ogon], 0.5)
    kb.ustaw([[poz[0], poz[1], z1 + 0.05], [poz[0], poz[1], z1 - 1.5], [poz[0] - 0.4, Math.max(0.7, poz[1] - 3), z1 - 4], [poz[0] - 1, 0.7, z1 - 9], [poz[0] - 2, 0.45, z1 - 30], [poz[0] - 3, 0.45, z1 - 80]], 0.5)
  }
  /**
   * kabel zasilania, sieciowy i USB z tyłu: x = 0..1 wsunięcia; null = bez kabla. Kabel schodzi na podłogę i odchodzi do tyłu,
   * chyba że podano ogon = dalsze punkty kabla (świat, cm; drugi koniec np. w gniazdku: d.dod.zasilanie, w routerze: d.dod.lan)
   */
  zasilanie(x: number | null, ogon?: [number, number, number][]) {
    this.wtyczka('zas', x ?? 0, [ZLACZA.zasilanie[0], ZLACZA.zasilanie[1]], x !== null, ogon)
  }
  lan(x: number | null, diody = false, ogon?: [number, number, number][]) {
    this.wtyczka('lan', x ?? 0, [ZLACZA.lan[0], ZLACZA.lan[1]], x !== null, ogon)
    for (const n of ['lanZ', 'lanY']) if (this.sr[n]) this.sr[n].visible = diody
  }
  usb(x: number | null, ogon?: [number, number, number][]) {
    this.wtyczka('usb', x ?? 0, [ZLACZA.usb[0], ZLACZA.usb[1]], x !== null, ogon)
  }
  /** antena Wi-Fi (opcja): 0 = brak, 1 = zamocowana i podniesiona */
  antena(x: number) {
    const a = this.sr.antena
    if (!a) return
    a.visible = x > 0.003
    a.rotation.x = (1 - x) * 1.4
    a.scale.setScalar(Math.max(0.001, Math.min(1, x * 3)))
  }
  /**
   * gilotyna: widac = moduł zamocowany (wtedy bez płyty odrywania), oslona 0 = na miejscu, 1 = zdjęta do góry (s. 163),
   * sruba = o ile cm śruba osłony wysunięta do przodu (0 = dokręcona, do 0,9 cm się wykręca; bez osłony domyślnie zdjęta), noz 0 = ostrze opuszczone, 1 = cięcie
   */
  gilotynaUstaw(o: { widac?: boolean; oslona?: number; sruba?: number; noz?: number } = {}) {
    const { widac = true, oslona = 0, sruba = oslona > 0.001 ? 99 : 0, noz = 0 } = o
    const { noz: n, oslona: os, sruba: sr } = this.gil
    this.gilotyna.visible = widac
    this.odrywanie.visible = !widac
    os.position.set(0, 16 * oslona, 0)
    os.visible = oslona < 0.999
    const [srx, sry] = GIL_W[this.wersja].sr
    sr.position.set(srx, sry, sruba)
    sr.rotation.z = 22 * Math.min(0.9, sruba)
    sr.visible = sruba < 40
    n.position.y = GIL.dol + GIL.skok * noz
  }
  /** kabel głowicy: 1 = wtyczka w gnieździe, 0 = wyjęta (podniesiona) */
  kabelGl(x: number) {
    const w = this.sr.wtykGl
    const kb = this.kable.glowica
    if (!w || !kb) return
    w.position.y = 2.2 * (1 - x)
    const xw = 3.2
    kb.ustaw([[xw, 32.75, 11.6], [xw, 33.3, 10.8], [xw - 2, 34.4, 8.2], [SCIANA + 3, 35.6, 6.4], [SCIANA + 0.4, 35.9, 5.8]], 0.5)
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
    this.czujnikX(CZUJ.x)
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
    for (const g of [this.mech, this.belka, this.napinacz, this.wieszak, this.trzpienie, this.kalka, this.belkaG, this.czujnik]) g.position.set(0, 0, 0)
    this.czujnik.rotation.set(0, 0, 0)
    this.plyty(true)
    this.plyta.position.set(0, 0, 0)
    this.plytaG.position.set(0, 0, 0)
    this.glowica.position.set(0, GL_OS[1], GL_OS[0])
    this.prowadnica.position.set(ET_X + this.SZ, 0, 0)
    this.rolka.position.set(0, ROLKA.y, ROLKA.z)
    this.rolka.scale.set(1, 1, 1)
    this.otworz(0)
    this.podnies(0, 0)
    this.wysunTasme(0)
    this.czujnikX(CZUJ.x)
    this.swiatlo(0)
    this.tasma.barwa(1)
    this.tasma2.barwa(1)
    this.etykiety()
    this.przyciski.forEach((b) => (b.position.z = b.userData.z))
    for (const n of IKONY) this.dioda(n, '#000', 0)
    this.szklo(1)
    this.hasla.forEach((n) => (n.m.visible = false))
    this.planszeEk.forEach((n) => (n.visible = false))
    if (this.seria) this.zerujSerie()
    else {
      this.barwiaca({})
      this.pokaz({ e: 'home', stan: 'idle' })
    }
    this.poZeruj.forEach((f) => f())
  }
}
