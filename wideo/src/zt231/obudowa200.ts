import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { SCIANA, X0, X1, boczna, plotno, prostokat, tekstura, walec, wygladz, zaokr, type Czesc, type Ikona, type Obrazy } from './model'
import { PANEL200 } from './panel200'

// Obudowa ZT220 i ZT230 (środek jest ten sam co w ZT231). Wymiary w centymetrach odczytane z siedmiu zdjęć naraz
// (wspólne dopasowanie kamer: zdjęcia producenta od przodu z lewej i z prawej, z góry, z boku), kształty panelu
// z rysunków w instrukcji Zebry (panel200.ts). Podstawa na wysokości 0,9 (nóżki mają 9 mm).

export type W200 = 'ZT220' | 'ZT230'
type P2 = [number, number]

const gladko = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k))
  return b + (a - b) * h - k * h * (1 - h)
}
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
/** krzywa przez punkty [argument, wartość] (rosnący argument) bez przestrzeleń, poza końcami przedłużona prosto */
const krzywa = (p: P2[]) => {
  const n = p.length
  const h = p.slice(1).map((q, i) => q[0] - p[i][0])
  const s = p.slice(1).map((q, i) => (q[1] - p[i][1]) / h[i])
  const m = p.map((_, i) => {
    if (!i) return s[0]
    if (i === n - 1) return s[n - 2]
    if (s[i - 1] * s[i] <= 0) return 0
    const a = 2 * h[i] + h[i - 1]
    const b = h[i] + 2 * h[i - 1]
    return (a + b) / (a / s[i - 1] + b / s[i])
  })
  return (x: number) => {
    if (x <= p[0][0]) return p[0][1] + m[0] * (x - p[0][0])
    if (x >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (x - p[n - 1][0])
    let i = 0
    while (x > p[i + 1][0]) i++
    const t = (x - p[i][0]) / h[i]
    const u = 1 - t
    return p[i][1] * (1 + 2 * t) * u * u + m[i] * h[i] * t * u * u + p[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h[i] * t * t * u
  }
}
/** gładka łamana [z, y] przez punkty (Catmull–Rom), gęsto próbkowana */
const sciezka = (p: P2[], n = 90): P2[] => new THREE.CatmullRomCurve3(p.map(([z, y]) => new THREE.Vector3(z, y, 0)), false, 'centripetal').getSpacedPoints(n).map((v) => [v.x, v.y])

type Rog = P2[] // przekrój zaokrąglonej krawędzi: [odległość od boku, głębokość pod licem], od lica w głąb
type Par = {
  gora: number // wierzch
  R: number // zaokrąglenie krawędzi między bokiem a wierzchem
  YS: number // linia podziału boku na drzwi i klapkę
  XS: number // prawa ścianka kolumny z panelem przy szwie (do przodu lekko się zwęża)
  XP: number // prawa krawędź dolnego przodu
  yc: number // załamanie kolumny pod panelem
  zGora: (y: number) => number // przód nad załamaniem (kolumna i drzwi)
  zDol: (y: number) => number // kolumna pod załamaniem
  rog: Rog // naroża przodu przy bokach drukarki
  ZL: number // tylna krawędź lewego boku
  ZM: number // tylna krawędź blachy drzwi (ZT230) albo początek łuku tyłu (ZT220)
  tyl: P2[] // zarys tyłu od wierzchu w dół
  yt: number // załamanie tyłu
  zebra: { x: P2; y: P2 } // ramka z głową zebry
  panel: { x: P2; s: P2 } // lewy i prawy brzeg folii; [rząd rysunku, wysokość na drukarce]
}
// Przód policzony z par zdjęć (z lewej i z prawej): każdy punkt z obu naraz, zgodność ok. 0,2 mm.
export const PAR200: Record<W200, Par> = {
  ZT220: {
    gora: 27.8,
    R: 0.9,
    YS: 14.8,
    XS: -4.66,
    XP: 10.47,
    yc: 18.87,
    zGora: (y) => 21.351 - 0.2013 * (y - 20) - 0.00433 * (y - 20) ** 2,
    zDol: krzywa([[0.9, 20.15], [3.3, 20.16], [5.24, 20.16], [7.2, 20.18], [9.15, 20.24], [11.4, 20.36], [12.6, 20.44], [13.78, 20.52], [14.71, 20.64], [15.65, 20.81], [16.73, 21.04], [17.65, 21.26], [18.87, 21.573]]),
    rog: [[1.15, 0], [0.85, 0.035], [0.65, 0.09], [0.53, 0.19], [0.475, 0.32], [0.455, 0.55], [0.44, 0.95], [0.41, 1.4], [0.37, 1.8]],
    ZL: -12.07,
    ZM: -11.6,
    tyl: [[-11.6, 27.8], [-13.6, 27.55], [-15.9, 26.3], [-18.2, 24.4], [-19.75, 22.0], [-20.75, 18.8], [-21.4, 14.8], [-21.5, 10.75], [-20.25, 7.3], [-19.6, 3.4], [-19.4, 0.9]],
    yt: 10.75,
    zebra: { x: [1.78, 4.16], y: [21.68, 24.06] },
    panel: { x: [-11.03, -4.93], s: [122.9, 23.085] },
  },
  ZT230: {
    gora: 28.3,
    R: 0.7,
    YS: 15.0,
    XS: -4.69,
    XP: 10.72,
    yc: 11.15,
    zGora: (y) => 21.214 - 0.124 * (y - 20) - 0.00431 * (y - 20) ** 2,
    zDol: krzywa([[0.9, 20.13], [2.35, 20.16], [3.55, 20.24], [5.37, 20.49], [7.2, 20.81], [8.6, 21.17], [9.93, 21.6], [11.15, 21.98]]),
    rog: [[1.0, 0], [0.7, 0.035], [0.5, 0.1], [0.39, 0.2], [0.35, 0.32], [0.33, 0.5], [0.31, 0.9], [0.28, 1.3], [0.25, 1.65], [0.2, 1.95]],
    ZL: -13.3,
    ZM: -13.6,
    tyl: [[-13.6, 28.3], [-15.2, 28.15], [-16.9, 27.55], [-18.9, 25.2], [-20.3, 22.1], [-21.3, 19], [-21.85, 16.9], [-21.95, 14.9], [-21.75, 11.1], [-19.95, 6.7], [-19.6, 3], [-19.5, 0.9]],
    yt: 11.1,
    zebra: { x: [1.75, 4.15], y: [22.13, 24.53] },
    panel: { x: [-11.08, -5.03], s: [272.45, 18.04] },
  },
}
export const PASEK200 = -4.75 // na lewo od tej linii tył to płaski pasek ze złączami

/** panel: położenie punktu rysunku z instrukcji na drukarce (folia leży na wypukłym przodzie, więc wysokość liczona po łuku) */
const SVG_BOX: Record<W200, [number, number, number, number]> = { ZT220: [0.6, 35.8, 166.6, 230.7], ZT230: [45.7, 32.6, 208.7, 447.1] }
const LUK = {} as Record<W200, P2[]>
const luk200 = (w: W200): P2[] => {
  if (LUK[w]) return LUK[w]
  const { panel, zGora } = PAR200[w]
  const sk = (SVG_BOX[w][2] - SVG_BOX[w][0]) / (panel.x[1] - panel.x[0])
  const [s0, y0] = panel.s
  const d = 0.05
  const w2: P2[] = [[s0, y0]]
  for (const zn of [1, -1])
    for (let y = y0, sy = s0, i = 0; i < 220; i++) {
      sy -= zn * sk * Math.hypot(d, zGora(y + zn * d) - zGora(y))
      y += zn * d
      w2.push([sy, y])
    }
  return (LUK[w] = w2.sort((a, b) => a[0] - b[0]))
}
const wTabeli = (t: P2[], x: number, a: 0 | 1) => {
  const zn = Math.sign(t[t.length - 1][a] - t[0][a])
  let i = 0
  while (i < t.length - 2 && zn * (x - t[i + 1][a]) > 0) i++
  const f = (x - t[i][a]) / (t[i + 1][a] - t[i][a])
  return t[i][1 - a] + f * (t[i + 1][1 - a] - t[i][1 - a])
}
const yRys = (w: W200, sy: number) => wTabeli(luk200(w), sy, 0)
const syRys = (w: W200, y: number) => wTabeli(luk200(w), y, 1)
export const zRys = (w: W200, sx: number, sy: number): P2 => {
  const [a, , c] = SVG_BOX[w]
  const { x } = PAR200[w].panel
  return [x[0] + ((sx - a) / (c - a)) * (x[1] - x[0]), yRys(w, sy)]
}
/** środki ikon diod i przycisków PAUSE, FEED, CANCEL na rysunku */
const LED_SVG: Record<W200, P2[]> = {
  ZT220: [[25.8, 55], [54.4, 55], [83.3, 55], [112.3, 54.7], [141.5, 55]],
  ZT230: [[69.6, 49.5], [98.2, 49.5], [127.1, 49.5], [156.1, 49.2], [185.3, 49.5]],
}
export const LED200 = (w: W200): P2[] => LED_SVG[w].map(([x, y]) => zRys(w, x, y))
/** środek i połowa rozmiaru (cm) przycisków PAUSE, FEED, CANCEL, od lewej */
export const GUZ200 = (w: W200) => miejscaKlawiszy(w, PANEL200[w].klawisze).sort((a, b) => a.s[0] - b.s[0])
/** klawisze menu ZT230: prawy wybór, lewy wybór, w prawo, w dół, w górę, w lewo, OK (numery 3–9 w d.wcisnij i H.GUZ) */
export const KLAW230 = () => miejscaKlawiszy('ZT230', PANEL200.ZT230.strzalki)
const miejscaKlawiszy = (w: W200, l: string[]): { s: P2; pol: P2 }[] =>
  l
    .map((d) => {
      const pt = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0].toShapes()[0].getSpacedPoints(120).map((v) => zRys(w, v.x, v.y))
      const [xs, ys] = [pt.map((q) => q[0]), pt.map((q) => q[1])]
      const [a, b, c, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      return { s: [(a + b) / 2, (c + e) / 2] as P2, pol: [(b - a) / 2, (e - c) / 2] as P2 }
    })
/** matryca wyświetlacza ZT230 (cm) */
export const EKRAN230 = { x: [-10.58, -5.55] as P2, y: [22.12, 25.12] as P2 }

type Skorupa = {
  x: [number | ((y: number) => number), number | ((y: number) => number)] // krawędzie lica
  y: P2
  rl: number | Rog
  rp: number | Rog
  rd: number | Rog
  rg: number | Rog
  z: (x: number, y: number) => number
  ciecie?: (x: number, y: number) => number // druga powierzchnia: bryła zostaje pod obiema, linia przecięcia jest ostra
  tyl: number // płaszczyzna szwu
  tylDol?: number // dokąd sięga spód
  tylL?: number // dokąd sięga lewa ścianka
  sx?: [number?, number?] // boki przy szwie, gdy inne niż krawędzie lica
  Rt?: number // zaokrąglenie rogu przy szwie (jak w arkuszu blachy)
  nx?: number
  ry?: number[] // rzędy siatki (wysokości)
}
/** równy podział odcinka */
const rowno = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
/** rzędy ze zagęszczeniem przy ostrych załamaniach */
const rzedy = (a: number, b: number, krok: number, zal: number[] = []) => {
  const w = rowno(a, b, Math.max(2, Math.round((b - a) / krok))).filter((y) => zal.every((q) => Math.abs(y - q) > 0.05))
  for (const q of zal) w.push(q - 0.022, q, q + 0.022)
  return w.sort((p, q) => p - q)
}
/** przednia część obudowy: powierzchnia z(x, y) z zaokrąglonymi krawędziami o dowolnym przekroju; siatka idzie po linii przecięcia z „cięciem” */
const skorupa = ({ x, y, rl, rp, rd, rg, z, ciecie, tyl, tylDol = tyl, tylL = tyl, sx = [], Rt, nx = 24, ry }: Skorupa) => {
  const f = (q: number | ((y: number) => number)) => (typeof q === 'number' ? () => q : q)
  const xL = f(x[0])
  const xP = f(x[1])
  type R = { off: number; w: number[]; d: number[] }
  const N = 48
  const rog = (r: number | Rog): R => {
    const p: Rog = typeof r === 'number' ? rowno(0, 1, 10).map((t) => [r * (1 - Math.sin((t * Math.PI) / 2)), r * (1 - Math.cos((t * Math.PI) / 2))]) : r
    const k = typeof r === 'number' ? new THREE.CurvePath<THREE.Vector3>() : null
    const pk = k ? p.map(([a, b]) => new THREE.Vector3(a, b, 0)) : new THREE.CatmullRomCurve3(p.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal').getSpacedPoints(N)
    const G = k ? new THREE.CatmullRomCurve3(pk).getSpacedPoints(N) : pk
    return { off: p[0][0], w: G.map((q) => p[0][0] - q.x), d: G.map((q) => Math.max(0, q.y)) }
  }
  const ma = (r: R, t: number, k: 'w' | 'd') => {
    const q = Math.min(N - 1e-6, Math.max(0, t * N))
    const i = Math.floor(q)
    return r[k][i] + (r[k][i + 1] - r[k][i]) * (q - i)
  }
  const [L, Pr, D, G] = [rl, rp, rd, rg].map(rog)
  const MC = 0.78 // do tej części obwodu idzie przekrój naroża, dalej prosta ścianka do szwu
  type Os = { s: -1 | 0 | 1; m: number; f: number }
  const punkt = (us: number, um: number, uf: number, v: Os): { P: [number, number, number]; c: number } => {
    const Yc = v.s < 0 ? y[0] + D.off : v.s > 0 ? y[1] - G.off : v.f
    const xa = xL(Yc)
    const xb = xP(Yc)
    const Xc = us < 0 ? xa + L.off : us > 0 ? xb - Pr.off : xa + L.off + (xb - xa - L.off - Pr.off) * uf
    const l = Math.hypot(um, v.m)
    const ct = l ? um / l : 0
    const st = l ? v.m / l : 0
    const m = Math.min(1, l)
    const U = us < 0 ? L : Pr
    const W = v.s < 0 ? D : G
    const tl = ct * ct * (us < 0 ? tylL : tyl) + st * st * (v.s < 0 ? tylDol : tyl) || tyl
    const wg = (t: number): [number, number, number] => {
      const X = Xc + us * ct * ma(U, t, 'w')
      const Y = Yc + v.s * st * ma(W, t, 'w')
      return [X, Y, z(X, Y) - ct * ct * ma(U, t, 'd') - st * st * ma(W, t, 'd')]
    }
    const gl = (t: number) => ct * ct * ma(U, t, 'd') + st * st * ma(W, t, 'd')
    let T = Math.min(1, m / MC)
    if (l) {
      const d = 0.8 * (z(Xc, Yc) - tl) // naroże musi zmieścić się przed szwem
      if (gl(1) > d) {
        let a = 0
        let b = 1
        for (let i = 0; i < 18; i++) gl((a + b) / 2) > d ? (b = (a + b) / 2) : (a = (a + b) / 2)
        T *= a
      }
    }
    const B = wg(T)
    if (l) {
      // dalej ścianka do szwu: przy narożu o zmierzonym przekroju schodzi się z nim gładko, przy zwykłym promieniu jest prosta
      const zf = B[2] + gl(T)
      const q = Math.max(0, (m - MC) / (1 - MC))
      const h = (zf - B[2] + (B[2] - tl) * q) / (zf - tl)
      B[2] += (tl - B[2]) * q
      const sL = sx[0] ?? xa
      const sP = sx[1] ?? xb
      let SX = us < 0 ? sL : us > 0 ? sP : B[0]
      let SY = v.s < 0 ? y[0] : v.s > 0 ? y[1] : B[1]
      if (um && v.m) {
        const r1 = Rt && v.s > 0 ? Rt : U.off
        const r2 = Rt && v.s > 0 ? Rt : W.off
        SX = us < 0 ? sL + r1 - ct * r1 : sP - r1 + ct * r1
        SY = v.s < 0 ? y[0] + r2 - st * r2 : y[1] - r2 + st * r2
      }
      const g2 = ct * ct * (typeof (us < 0 ? rl : rp) === 'number' ? 0 : 1)
      const f2 = g2 * h * h + (1 - g2) * q
      B[0] += (SX - B[0]) * f2
      B[1] += (SY - B[1]) * f2
    }
    const c = ciecie && m < 0.999 ? ciecie(B[0], B[1]) : 1e3
    return { P: B, c }
  }
  const V: Os[] = []
  const prob = [0.06, 0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.72, MC, 1]
  for (const m of [...prob].reverse()) V.push({ s: -1, m, f: 0 })
  const ya = y[0] + D.off
  const yb = y[1] - G.off
  for (const q of (ry ?? rowno(ya, yb, 24)).filter((q) => q > ya + 0.01 && q < yb - 0.01)) V.push({ s: 0, m: 0, f: q })
  V.splice(prob.length, 0, { s: 0, m: 0, f: ya })
  V.push({ s: 0, m: 0, f: yb })
  for (const m of prob) V.push({ s: 1, m, f: 0 })
  // próbki naroża: część przed linią cięcia i część za nią
  const N1 = 9
  const N2 = 26
  const bok = (us: -1 | 1, v: Os) => {
    let ms = 0
    if (ciecie) {
      const nad = (m: number) => {
        const { P, c } = punkt(us, m, 0, v)
        return P[2] > c
      }
      if (nad(0.0005)) {
        let a = 0.0005
        for (let m = 0.02; m < 0.999 && nad(m); m += 0.02) a = m
        let b = Math.min(0.999, a + 0.02)
        for (let i = 0; i < 16; i++) nad((a + b) / 2) ? (a = (a + b) / 2) : (b = (a + b) / 2)
        ms = a
      }
    }
    const w: number[] = []
    const e = 0.012
    if (ms > 3 * e) for (let i = 0; i < N1; i++) w.push(((ms - e) * (i + 1)) / N1)
    else for (let i = 0; i < N1; i++) w.push((Math.max(0.0008, ms) * (i + 1)) / N1)
    const m0 = Math.max(ms, 0.001)
    w.push(ms > 3 * e ? ms : m0, m0 + e)
    for (let i = 1; i <= N2; i++) w.push(m0 + e + (1 - m0 - e) * (i / N2))
    return w
  }
  const pkt: number[] = []
  let szer = 0
  for (const v of V) {
    const a = [...bok(-1, v)].reverse().map((m) => punkt(-1, m, 0, v))
    const b = rowno(0, 1, nx).map((q) => punkt(0, 0, q, v))
    const c = bok(1, v).map((m) => punkt(1, m, 0, v))
    const rz = [...a, ...b, ...c]
    szer = rz.length
    for (const { P, c: k } of rz) pkt.push(P[0], P[1], Math.min(P[2], k))
  }
  const I: number[] = []
  for (let j = 0; j < V.length - 1; j++)
    for (let i = 0; i < szer - 1; i++) {
      const a = j * szer + i
      I.push(a, a + 1, a + szer, a + 1, a + szer + 1, a + szer)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pkt, 3))
  g.setIndex(I)
  return wygladz(g, 0.6)
}

/** Powłoka: zarys [z, y] przeciągnięty wzdłuż x, na końcach zaokrąglony w stronę boku. Zwraca też zarys boku (cofnięty o promień). */
const tunel = (sc: P2[], x0: number, x1: number, r0: number, r1: number) => {
  const N = sc.map((_, i) => {
    const a = sc[Math.max(0, i - 1)]
    const b = sc[Math.min(sc.length - 1, i + 1)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d] as P2 // na zewnątrz: [z, y]
  })
  const K = 12
  const prz: P2[] = [] // [x, cofnięcie]
  if (r0 > 0) for (let i = 0; i < K; i++) prz.push([x0 + r0 * (1 - Math.cos((Math.PI / 2) * (i / K))), r0 * (1 - Math.sin((Math.PI / 2) * (i / K)))])
  for (let i = 0; i <= 10; i++) prz.push([x0 + r0 + ((x1 - r1 - x0 - r0) * i) / 10, 0])
  if (r1 > 0) for (let i = 1; i <= K; i++) prz.push([x1 - r1 * (1 - Math.sin((Math.PI / 2) * (i / K))), r1 * (1 - Math.cos((Math.PI / 2) * (i / K)))])
  const P: number[] = []
  sc.forEach(([z, y], i) => prz.forEach(([x, c]) => P.push(x, y - N[i][1] * c, z - N[i][0] * c)))
  const I: number[] = []
  const n = prz.length
  for (let i = 0; i < sc.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j
      I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setIndex(I)
  const bok = (r: number): P2[] => sc.map(([z, y], i) => [z - N[i][0] * r, y - N[i][1] * r])
  return { g: wygladz(g, 0.6), bok }
}

export type Wynik200 = { ekran: THREE.Mesh | null; diody: Record<Ikona, THREE.MeshBasicMaterial>; sw: [Ikona, THREE.PointLight][]; przyciski: THREE.Mesh[]; ZAW: THREE.Vector3 }
export const obudowa200 = (o: {
  w: W200
  obrazy: Obrazy
  czesci: Record<Czesc, THREE.Group>
  drzwiDol: THREE.Group
  ekMat: THREE.MeshBasicMaterial
  logoZebry: HTMLCanvasElement
  mat: { jasny: THREE.Material; grafit: THREE.Material; panel: THREE.Material; czarny: THREE.Material; szaryM: THREE.Material; stal: THREE.Material; metal: THREE.Material; guma: THREE.Material; blacha: THREE.Material }
}): Wynik200 => {
  const { w, czesci, drzwiDol, ekMat, mat } = o
  const { kolumna, lewa, drzwi, przod, spod, tyl, sciana } = czesci
  const { jasny, grafit, panel, czarny, szaryM, stal, metal, guma, blacha } = mat
  const p = PAR200[w]
  const z230 = w === 'ZT230'
  const Z1 = 18.7
  const DOL = 0.9
  const H = p.gora
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, rodzic: THREE.Object3D, cien = true) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = cien
    s.receiveShadow = true
    rodzic.add(s)
    return s
  }

  const yDrzwi = z230 ? 15.12 : 14.92 // dolna krawędź drzwi z przodu

  // ── kolumna z panelem: nad załamaniem wypukły przód, pod nim lico cofnięte; z lewej zostaje „ramię”, które schodzi łukiem w dół
  const zPod = (y: number) => (y > p.yc ? p.zGora(y) : Math.min(p.zGora(y), p.zDol(y) + (z230 ? 1.95 : 1 + 0.8 * gladko(12, 6, y))))
  /** krawędź ścianki, która zwęża się ku przodowi */
  const zwez = (x: number, zf: (y: number) => number) => (y: number) => x - 0.107 * (Math.min(p.zGora(y), zf(y)) - Z1)
  siatka(skorupa({ x: [X0, zwez(p.XS, (y) => (y > p.yc ? 99 : p.zDol(y)))], sx: [X0, p.XS], y: [DOL, H], rl: p.rog, rp: 0.09, rd: 0.1, rg: 0.95, z: (_x, y) => zPod(y), ciecie: (_x, y) => p.zDol(y), tyl: Z1, Rt: p.R, nx: 4, ry: [...rzedy(1.02, p.yc + 1.2, 0.075, [p.yc]), ...rzedy(p.yc + 1.35, H - 0.95, 0.35)] }), grafit, kolumna)

  // dwa otwory w prawej ściance kolumny, widoczne w wylocie etykiet
  for (const [y, z, sz, wy] of z230 ? [[15.04, 19.37, 0.3, 0.58], [11.87, 19.4, 0.31, 0.34]] : [[14.5, 19.32, 0.3, 0.58], [11.45, 19.47, 0.31, 0.34]]) {
    const m = siatka(new THREE.CircleGeometry(1, 32), czarny, kolumna, false)
    m.scale.set(sz, wy, 1)
    m.rotation.y = Math.PI / 2 - 0.107
    m.position.set(p.XS - 0.107 * (z - Z1) + 0.012, y, z)
  }

  // czarna wkładka za szczeliną między kolumną a drzwiami i dolnym przodem
  for (const [a, b] of [[DOL + 0.15, 11.2], [yDrzwi + 0.25, H - 0.12]] as P2[]) siatka(new THREE.BoxGeometry(0.62, b - a, 0.1), czarny, kolumna, false).position.set(-4.5, (a + b) / 2, 18.3)

  // ── drzwi: pod załamaniem skos w głąb, z prawej policzek przechodzący w listwę klapki
  const ZAW = new THREE.Vector3(0, H + 0.05, 0)
  drzwi.position.copy(ZAW)
  const dr = new THREE.Group()
  dr.position.copy(ZAW).multiplyScalar(-1)
  drzwi.add(dr)
  const yz = z230 ? 19.45 : 19.03 // załamanie drzwi
  const yz2 = 17.93 // ZT220: drugie załamanie, początek wnęki
  const zDr = z230 ? (_x: number, y: number) => p.zGora(y) : (x: number, y: number) => p.zGora(y) - 0.06 - 0.08 * Math.max(0, x - 10.3)
  const skos1 = z230 ? krzywa([[15.1, 19.05], [16.3, 19.52], [17.42, 20.0], [17.81, 20.2], [18.32, 20.52], [18.79, 20.86], [19.45, 21.281]]) : krzywa([[14.9, 18.62], [15.6, 19.0], [16.4, 19.64], [17.93, 21.13], [19.4, 22.7]])
  const skos = (x: number, y: number) => skos1(y) - (z230 ? 0.08 * Math.max(0, x - 10.5) : 0)
  const listwaZ = z230
    ? krzywa([[0.9, 20.13], [2, 20.14], [3.5, 20.19], [4.63, 20.3], [5.74, 20.46], [6.87, 20.66], [7.35, 20.76], [7.56, 20.78], [7.75, 20.71], [7.98, 20.57], [8.3, 20.42], [8.6, 20.375], [9.04, 20.36], [10.9, 20.35], [13.3, 20.33], [14.3, 20.28], [15, 20.22], [15.3, 20.17], [15.85, 20.11], [16.64, 20.03], [17.2, 20.02], [18.4, 20.02]])
    : krzywa([[0.9, 20.22], [3.68, 20.16], [6.12, 20.08], [8.57, 20.06], [10.18, 20.1], [12.63, 20.25], [13.35, 20.29], [13.74, 20.34], [14.67, 20.42], [15.48, 20.49], [16.06, 20.57], [16.63, 20.7], [17.02, 20.8], [17.4, 20.9], [17.93, 21.03], [18.37, 21.16], [19.03, 21.387], [19.6, 21.6]])
  /** lico listwy i policzka: ku prawej lekko się cofa */
  const lico = z230
    ? (x: number, y: number) => listwaZ(y) - (0.03 + 0.14 * gladko(7.6, 15, y)) * (x - 10.95)
    : (x: number, y: number) => listwaZ(y) + 0.1 - 0.18 * Math.max(0, x - 10.44)
  const cDrzwi = z230 ? skos : (x: number, y: number) => Math.min(lico(x, y), skos(x, y))
  siatka(skorupa({ x: [zwez(z230 ? -4.42 : -4.35, (y) => cDrzwi(0, y)), X1], sx: [z230 ? -4.42 : -4.35, X1], y: [yDrzwi, H], rl: 0.09, rp: p.rog, rd: 0.07, rg: 0.95, z: zDr, ciecie: cDrzwi, tyl: Z1, tylDol: 17.7, tylL: 17.7, Rt: p.R, nx: 10, ry: [...rzedy(yDrzwi + 0.1, 20.4, 0.06, z230 ? [yz] : [yz, yz2]), ...rzedy(20.55, H - 0.95, 0.3)] }), grafit, dr)
  {
    // policzek: przedłużenie listwy klapki na drzwiach
    const kr = z230 ? 10.93 : krzywa([[14.9, 11.03], [15.5, 11.03], [16.06, 11.03], [16.63, 11.01], [17.02, 10.96], [17.4, 10.85], [17.74, 10.62], [17.93, 10.36], [18.1, 10.0]])
    const wch = z230 ? 17.95 : 18.02
    siatka(skorupa({ x: [kr, X1], sx: [z230 ? 10.55 : 10.8, X1], y: [yDrzwi, wch], rl: 0.035, rp: p.rog, rd: 0.07, rg: 0.01, z: zDr, ciecie: z230 ? (x, y) => smax(skos(x, y) - 0.012, lico(x, y), 0.16) : (x, y) => lico(x, y) + 0.004, tyl: Z1, tylL: 17.7, nx: 6, ry: rzedy(yDrzwi + 0.1, wch, 0.05) }), grafit, dr)
  }

  // wierzch i boki
  const arkusz = (zn: 1 | -1, xs: number, yd: number, z0: number, z1: number) => {
    const s = new THREE.Shape()
    const { R } = p
    const g = 0.16
    s.moveTo(X1, yd)
    s.lineTo(X1, H - R)
    s.absarc(X1 - R, H - R, R, 0, Math.PI / 2, false)
    s.lineTo(xs, H)
    s.lineTo(xs, H - g)
    s.lineTo(X1 - R, H - g)
    s.absarc(X1 - R, H - R, R - g, Math.PI / 2, 0, true)
    s.lineTo(X1 - g, yd)
    const e = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 })
    e.translate(0, 0, z0)
    if (zn < 0) {
      e.scale(-1, 1, 1)
      const q = e.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < q.count; i += 3) {
        const v = [q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)]
        q.setXYZ(i + 1, q.getX(i + 2), q.getY(i + 2), q.getZ(i + 2))
        q.setXYZ(i + 2, v[0], v[1], v[2])
      }
    }
    return wygladz(e, 0.4)
  }
  siatka(arkusz(-1, 0.03, DOL, p.ZL, Z1 - 0.03), jasny, lewa)
  if (!z230) siatka(new THREE.BoxGeometry(0.02, 0.05, Z1 - p.ZL - 0.06), czarny, lewa, false).position.set(X0 - 0.004, 26.56, (p.ZL + Z1) / 2)
  for (const [z, y] of z230 ? [[-11.7, 1.73], [2.42, 1.73], [16.64, 1.73]] : [[-10.16, 1.77], [3.45, 1.77], [16.97, 1.77]]) {
    const s = siatka(walec(0.3, -0.12, 0.06, 0, 0, 20, 0.04), stal, lewa)
    s.position.set(X0 - 0.05, y, z)
    siatka(new THREE.BoxGeometry(0.02, 0.09, 0.4), czarny, lewa, false).position.set(X0 - 0.175, y, z)
  }

  // zawinięty brzeg lewego boku i wierzchu, w nim siedzi pasek złącz
  {
    const R = p.R
    const f = new THREE.Shape()
    f.moveTo(X0 + 0.02, DOL)
    f.lineTo(X0 + 0.02, H - R)
    f.absarc(X0 + R, H - R, R - 0.02, Math.PI, Math.PI / 2, true)
    f.lineTo(PASEK200 + 0.1, H - 0.02)
    f.lineTo(PASEK200 + 0.1, H - 0.92)
    f.lineTo(X0 + 0.92, H - 0.92)
    f.lineTo(X0 + 0.92, DOL)
    const e = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false, curveSegments: 14 })
    e.translate(0, 0, p.ZL)
    siatka(wygladz(e, 0.4), jasny, lewa)
    // ukośne łączenie blachy w narożniku
    const l = siatka(new THREE.BoxGeometry(1.0, 0.035, 0.02), czarny, lewa, false)
    l.position.set(X0 + 0.58, H - 0.58, p.ZL - 0.004)
    l.rotation.z = -Math.PI / 4
  }

  // ── tył: zarys schodzi łukiem z wierzchu, pod linią podziału wchodzi do środka
  const T = sciezka(p.tyl, 160)
  const odc = (ya: number, yb: number): P2[] => {
    const w2: P2[] = []
    for (let i = 0; i < T.length; i++) {
      const [z, y] = T[i]
      if (y <= ya + 1e-6 && y >= yb - 1e-6) w2.push([z, y])
      const n = T[i + 1]
      if (n) for (const g of [ya, yb]) if ((y - g) * (n[1] - g) < 0) w2.push([z + ((n[0] - z) * (g - y)) / (n[1] - y), g])
    }
    return w2.sort((a, b) => b[1] - a[1] || b[0] - a[0])
  }
  const RT = 0.95
  /** powłoka tyłu z prawym bokiem dochodzącym do płaszczyzny z = zp */
  const YG = p.YS + 0.06
  const YD = p.YS - 0.06
  const oknoZ: P2[] = z230
    ? zaokr([[14.2, 25.75, 1.2], [16.0, 24.7, 0.9], [15.75, 18.2, 1.3], [14.3, 16.75, 1.1], [8.2, 16.8, 1.6], [2.4, 18.2, 2.5], [-3.6, 19.6, 3], [-11.0, 20.0, 1.0], [-11.1, 25.1, 1.0]] as [number, number, number][])
    : []
  /** ten sam zarys pomniejszony (d > 0) albo powiększony */
  const odsun = (q: P2[], d: number): P2[] => {
    let pole = 0
    q.forEach(([a, b], i) => {
      const [c, e] = q[(i + 1) % q.length]
      pole += a * e - c * b
    })
    const zn = pole > 0 ? 1 : -1
    return q.map(([a, b], i) => {
      const u = q[(i - 1 + q.length) % q.length]
      const v = q[(i + 1) % q.length]
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      return [a - (zn * d * (v[1] - u[1])) / l, b + (zn * d * (v[0] - u[0])) / l]
    })
  }
  // ZT220: obrys samej szyby; otwór w wyprasce jest większy o pochyłą ramę
  const szybaZ: P2[] = sciezka([[14.0, 17.6], [14.72, 17.78], [14.6, 18.3], [13.0, 19.2], [9.6, 20.5], [2.5, 22.35], [-3.7, 23.75], [-10.35, 24.4], [-13.9, 24.2], [-16.6, 22.4], [-17.9, 19.2], [-17.95, 17.8], [-17.5, 17.4], [-10, 17.44], [0, 17.49], [9, 17.56]], 150).slice(0, -1)
  const oknoS = z230 ? oknoZ : odsun(szybaZ, -0.7)
  if (z230) {
    siatka(arkusz(1, 0.05, H - p.R, p.ZM + 0.02, Z1 - 0.03), jasny, dr)
    siatka(boczna([[p.ZM + 0.02, YG], [Z1 - 0.03, YG], [Z1 - 0.03, H - p.R], [p.ZM + 0.02, H - p.R]], X1 - 0.16, X1, 0, [oknoS]), jasny, dr)
    const gor = tunel(odc(H, YG), 0.05, X1, 0, RT)
    siatka(gor.g, grafit, dr)
    siatka(boczna([...gor.bok(RT), [p.ZM - 0.02, YG], [p.ZM - 0.02, H - RT]], X1 - 0.16, X1 - 0.001, 0), grafit, dr)
  } else {
    // ZT220: wierzch, bok i tył drzwi to jedna wypraska z jednym zaokrągleniem dookoła
    const cala: P2[] = [...Array.from({ length: 24 }, (_, i): P2 => [Z1 - 0.03 - ((Z1 - 0.03 - p.ZM) * i) / 24, H]), ...odc(H, YG)]
    const gor = tunel(cala, 0.05, X1, 0, p.R)
    siatka(gor.g, jasny, dr)
    siatka(boczna([...gor.bok(p.R), [Z1 - 0.03, YG]], X1 - 0.16, X1 - 0.001, 0, [oknoS]), jasny, dr)
  }
  // okno: ramka i przyciemniona szyba
  {
    const szkloM = new THREE.MeshPhysicalMaterial({ color: z230 ? '#1B1E20' : '#0B0D0E', roughness: 0.05, transparent: true, opacity: z230 ? 0.45 : 0.55, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide })
    if (z230) {
      const ram = new THREE.MeshPhysicalMaterial({ color: '#AEB3B6', roughness: 0.2, transparent: true, opacity: 0.6, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide })
      siatka(boczna(odsun(oknoS, -0.12), X1 - 0.06, X1 + 0.12, 0.06, [odsun(oknoS, 0.4)]), ram, dr, false)
      const s = new THREE.Mesh(boczna(odsun(oknoS, 0.36), X1 - 0.04, X1 + 0.02, 0), szkloM)
      dr.add(s)
    } else {
      // wokół szyby pochyła, wpuszczona rama; przy samej szybie cienka jasna krawędź
      const pas = (a: P2[], xa: number, b: P2[], xb: number, m: THREE.Material) => {
        const P: number[] = []
        const I: number[] = []
        a.forEach(([z, y], i) => {
          P.push(xa, y, z, xb, b[i][1], b[i][0])
          const n = ((i + 1) % a.length) * 2
          I.push(2 * i, 2 * i + 1, n, 2 * i + 1, n + 1, n)
        })
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
        g.setIndex(I)
        siatka(wygladz(g, 0.7), m, dr, false)
      }
      const z0 = odsun(szybaZ, -0.7)
      const z1 = odsun(szybaZ, -0.52)
      const z2 = odsun(szybaZ, -0.06)
      pas(z0, X1 - 0.002, z1, X1 - 0.09, jasny)
      pas(z1, X1 - 0.09, z2, X1 - 0.24, jasny)
      pas(z2, X1 - 0.2, odsun(szybaZ, 0.03), X1 - 0.22, szaryM)
      dr.add(new THREE.Mesh(boczna(odsun(szybaZ, -0.05), X1 - 0.3, X1 - 0.24, 0), szkloM))
    }
  }
  // głowa zebry w ramce: biały nadruk
  {
    const [xa, xb] = p.zebra.x
    const [ya, yb] = p.zebra.y
    const k = plotno(600, 600)
    const q = k.getContext('2d')!
    if (o.obrazy.zebraDawna) q.drawImage(o.obrazy.zebraDawna, 0, 0, 600, 600)
    q.globalCompositeOperation = 'source-in'
    q.fillStyle = '#D0D3D4'
    q.fillRect(0, 0, 600, 600)
    q.globalCompositeOperation = 'source-over'
    q.strokeStyle = '#D0D3D4'
    q.lineWidth = 28.5
    q.beginPath()
    q.roundRect(14.5, 14.5, 571, 571, 84)
    q.stroke()
    const g = new THREE.PlaneGeometry(xb - xa, yb - ya, 1, 10)
    const a = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i) + (ya + yb) / 2
      a.setXYZ(i, a.getX(i) + (xa + xb) / 2, y, zDr(0, y) + 0.015)
    }
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
    m.receiveShadow = true
    dr.add(m)
  }
  // szczelina między połówkami obudowy: pod nią czarna wkładka, żeby nie prześwitywało
  /** zarys cofnięty w głąb obudowy o d */
  const wglab = (q: P2[], d: number): P2[] =>
    q.map(([z, y], i) => {
      const a = q[Math.max(0, i - 1)]
      const b = q[Math.min(q.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [z - (d * (b[1] - a[1])) / l, y + (d * (b[0] - a[0])) / l]
    })
  siatka(new THREE.BoxGeometry(0.7, 0.05, Z1 - p.tyl[0][0]), czarny, lewa, false).position.set(0, H - 0.24, (Z1 + p.tyl[0][0]) / 2)
  siatka(tunel(wglab(odc(H, p.YS), 0.24), -0.4, 0.35, 0, 0).g, czarny, tyl, false)
  siatka(tunel(wglab(odc(p.YS - 1.1, DOL), 0.3), 10.2, 11.5, 0, 0).g, czarny, tyl, false)
  // wkładka pod szwem między bokiem drzwi a ich przodem
  siatka(boczna([[18.3, YG + 0.1], [19.0, YG + 0.1], [19.0, H - p.R], [18.3, H - p.R]], X1 - 0.55, X1 - 0.42, 0), czarny, dr, false)
  // zawiasy na wierzchu
  for (const [a, b] of z230 ? [[9.8, 15.3], [-11.6, -6.2]] : [[11.0, 16.1], [-10.4, -5.3]]) {
    const zw = (r: number, za: number, zb: number, m: THREE.Material, y = H + 0.02) => {
      const g = new THREE.CylinderGeometry(r, r, zb - za, 36)
      g.rotateX(Math.PI / 2)
      siatka(g, m, lewa).position.set(0, y, (za + zb) / 2)
    }
    if (z230) zw(0.2, a, b, jasny)
    else {
      zw(0.36, a, b, jasny, H + 0.06)
      for (const z of [a + 0.75, b - 0.75]) zw(0.375, z - 0.03, z + 0.03, czarny, H + 0.06)
      siatka(new RoundedBoxGeometry(1.5, 0.2, b - a - 1.6, 2, 0.08), jasny, lewa).position.set(0, H + 0.06, (a + b) / 2)
    }
  }

  // ── dolna klapka z boku: przetłoczenie w kształcie łuku, listwa z przodu i pasek z tyłu
  drzwiDol.position.set(X1 - 0.05, p.YS, 0)
  dr.add(drzwiDol)
  const dd = new THREE.Group()
  dd.position.set(-X1 + 0.05, -p.YS, 0)
  drzwiDol.add(dd)
  {
    /** odległość w dół od krzywej y = f(z), mierzona prostopadle */
    const pod = (f: (z: number) => number, z: number, y: number) => (f(z) - y) / Math.hypot(1, (f(z + 0.05) - f(z - 0.05)) / 0.1)
    const luk = krzywa([[-20.9, 10.7], [-12.7, 10.4], [-4.1, 9.3], [2.7, 7.7], [7.1, 5.3], [10.4, 2.6], [12.0, 0.9], [13, -0.4]])
    const garb = z230 ? krzywa([[-7.4, -1.2], [-6.9, 0.7], [-5.7, 2.4], [-4, 3.7], [-2.1, 4.1], [0.6, 3.9], [4.6, 2.8], [9.0, 1.1], [12, -0.2]]) : krzywa([[-6.9, -1], [-6.3, 0.9], [-5.2, 3.0], [-3.2, 4.2], [-0.3, 4.5], [3.2, 3.8], [6.2, 2.5], [8.9, 0.8], [10.5, -0.5]])
    const wyp = (z: number, y: number) => {
      const g = pod(garb, z, y)
      if (z230) return 0.42 * gladko(0, 0.7 + 2.0 * gladko(-3, 5, z), g)
      // na łuku powierzchnia ostro się załamuje i lekko wybrzusza, więc łapie światło od góry
      const d = z < 13 ? Math.max(0, pod(luk, z, y)) : 0
      return 0.2 * d * Math.max(0, 1 - d / 9.8) + 0.23 * Math.max(0, Math.min(3, g))
    }
    const tl = tunel(odc(YD, DOL), z230 ? 10.95 : 10.95, X1, 0.05, z230 ? RT : p.R)
    siatka(tl.g, z230 ? grafit : jasny, dd)
    const brz = tl.bok(z230 ? RT : p.R)
    if (z230) siatka(boczna([...brz, [p.ZM - 0.02, DOL], [p.ZM - 0.02, YD]], X1 - 0.16, X1 - 0.001, 0), grafit, dd)
    const zt = krzywa([...brz].sort((a, b) => a[1] - b[1]).filter((q, i, t) => !i || q[1] - t[i - 1][1] > 1e-3).map(([z, y]): P2 => [y, z]))
    const NZ = z230 ? 190 : 300
    const NY = z230 ? 96 : 150
    const P: number[] = []
    for (let i = 0; i <= NZ; i++)
      for (let j = 0; j <= NY; j++) {
        const y = DOL + ((YD - DOL) * j) / NY
        const za = z230 ? p.ZM + 0.02 : zt(y)
        const z = za + ((Z1 - 0.03 - za) * i) / NZ
        P.push(X1 + wyp(z, y), y, z)
      }
    const I: number[] = []
    for (let i = 0; i < NZ; i++)
      for (let j = 0; j < NY; j++) {
        const a = i * (NY + 1) + j
        I.push(a, a + 1, a + NY + 1, a + 1, a + NY + 2, a + NY + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setIndex(I)
    siatka(wygladz(g, 1), jasny, dd)
    siatka(boczna([[-12.4, DOL + 0.1], [Z1 - 0.3, DOL + 0.1], [Z1 - 0.3, YD - 0.1], [-12.4, YD - 0.1]], X1 - 0.62, X1 - 0.45, 0), jasny, dd)
    siatka(skorupa({ x: [10.95, X1], sx: [10.88, X1], y: [DOL, YD], rl: 0.04, rp: p.rog, rd: 0.1, rg: 0.05, z: (_x, y) => Math.min(p.zGora(y), lico(10.95, y) + (z230 ? 1.75 : 1.35)), ciecie: (x, y) => lico(x, y), tyl: Z1, nx: 5, ry: rzedy(DOL + 0.1, YD - 0.05, 0.12, z230 ? [7.56] : []) }), grafit, dd)
    // przy wylocie etykiet wnętrze boku jest czarne
  siatka(boczna([[14.2, 9.5], [18.35, 9.5], [18.35, YD - 0.12], [14.2, YD - 0.12]], X1 - 0.68, X1 - 0.6, 0), czarny, dd, false)
  siatka(boczna([[-20.7, p.YS - 0.5], [18.4, p.YS - 0.5], [18.4, p.YS + 0.4], [-20.7, p.YS + 0.4]], X1 - 0.45, X1 - 0.22, 0), czarny, dd)
    siatka(tunel(wglab(odc(p.YS + 0.4, p.YS - 0.5), 0.3), 10.95, X1, 0, RT).g, czarny, dd, false)
  }

  // ── dolny przód: pochyła część z żeberkami, załamanie i cofająca się ścianka
  const zNis = z230 ? krzywa([[0.9, 20.05], [2, 20.06], [2.8, 20.1], [4.25, 20.21], [5.38, 20.38], [6.5, 20.58], [7.56, 20.73], [8.5, 20.86]]) : krzywa([[0.9, 20.23], [3.7, 20.22], [6.71, 20.215], [8, 20.21]])
  const zSk = z230 ? (y: number) => 20.73 - 0.43 * (y - 7.56) : (y: number) => 20.215 - 0.245 * (y - 6.71)
  const yGp = z230 ? 11.62 : 11.33
  const zA = (y: number) => Math.min(zNis(y), zSk(y))
  siatka(skorupa({ x: [zwez(-4.3, zA), p.XP], sx: [-4.3, p.XP - 0.08], y: [DOL, yGp], rl: 0.08, rp: 0.1, rd: 0.1, rg: 0.14, z: (_x, y) => zA(y), tyl: 18.0, nx: 6, ry: rzedy(DOL + 0.1, yGp - 0.14, 0.2, [z230 ? 7.56 : 6.71]) }), grafit, przod)
  for (let i = 0; i < 7; i++) {
    // żeberko: wąska, wypukła łuska, najwyższa w połowie, na końcach schodzi do zera
    const y0 = z230 ? 7.96 : 7.12
    const y1 = z230 ? 10.98 : 10.65
    const x = (z230 ? -3.1 : -3.32) + i * (z230 ? 2.073 : 2.08)
    const P: number[] = []
    const I: number[] = []
    const n = 30
    const m = 8
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= m; b++) {
        const t = a / n
        const y = y0 + (y1 - y0) * t
        const s = Math.sin(Math.PI * t) ** 0.5
        const u = (b / m) * 2 - 1
        P.push(x + 0.02 + 0.095 * u * (0.35 + 0.65 * s), y, zA(y) - 0.012 + 0.13 * s * Math.sqrt(Math.max(0, 1 - u * u)))
        if (a < n && b < m) {
          const q = a * (m + 1) + b
          I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1)
        }
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setIndex(I)
    siatka(wygladz(g, 1), grafit, przod)
  }

  // ── nieruchoma część tyłu: lewy kawałek łuku, szczelina na etykiety ze składanki i ścianka pod nią
  {
    const YW = p.YS - 1.15 // dolna krawędź szczeliny
    const a = tunel(odc(H, p.YS), PASEK200, -0.03, 0.4, 0)
    siatka(a.g, grafit, tyl)
    siatka(boczna([...a.bok(0.4), [p.ZL + 0.3, p.YS], [p.ZL + 0.3, H - 0.4]], PASEK200, PASEK200 + 0.12, 0), grafit, tyl)
    const b = tunel(odc(p.YS, YW), PASEK200, -3.5, 0.4, 0)
    siatka(b.g, grafit, tyl)
    const YK = YW - 2.9 // próg: niżej ścianka jest cofnięta
    const c = tunel(odc(YW, YK), PASEK200, 10.88, 0.4, 0.05)
    siatka(c.g, grafit, tyl)
    const dl = wglab(odc(YK, DOL), 0.2)
    const c2 = tunel(dl, PASEK200, 10.88, 0.4, 0.05)
    siatka(c2.g, grafit, tyl)
    const pr = odc(YK, YK - 0.02)[0][0]
    siatka(new THREE.BoxGeometry(10.88 - PASEK200 - 0.5, 0.02, 0.5), grafit, tyl).position.set((10.88 + PASEK200) / 2, YK, pr + 0.25)
    siatka(boczna([...b.bok(0.4), ...c.bok(0.4), ...c2.bok(0.4), [p.ZL + 0.3, DOL], [p.ZL + 0.3, p.YS]], PASEK200, PASEK200 + 0.12, 0), grafit, tyl)
    const zw = odc(YW, YW - 0.02)[0][0]
    siatka(new THREE.BoxGeometry(14.4, 0.12, 1.6), grafit, tyl).position.set(3.7, YW - 0.05, zw + 0.8)
    siatka(new THREE.BoxGeometry(14.4, 1.5, 0.1), czarny, tyl, false).position.set(3.7, p.YS - 0.6, zw + 1.6)
  }

  // ── spód i nóżki
  siatka(boczna([[p.ZL, DOL - 0.05], [18.0, DOL - 0.05], [18.0, DOL + 0.22], [p.ZL, DOL + 0.22]], X0 + 0.2, X1 - 0.35, 0), jasny, spod)
  siatka(boczna([[-19.45, DOL - 0.02], [18.0, DOL - 0.02], [18.0, DOL + 0.3], [-19.45, DOL + 0.3]], SCIANA, X1 - 0.7, 0), z230 ? grafit : jasny, spod)
  for (const x of z230 ? [-10.6, 10.6] : [-10.1, 10.1])
    for (const z of z230 ? [15.55, -10.98] : [15.67, -10.1]) siatka(new THREE.CylinderGeometry(1.0, 0.92, 0.92, 36), guma, spod).position.set(x, 0.46, z)

  // ── ścianka komory z błyszczącej blachy, przy wylocie stalowy kątownik i dwa otwory w boku kolumny
  siatka(boczna([[p.ZL + 0.4, DOL + 0.2], [18.15, DOL + 0.2], [18.15, H - 0.3], [p.ZL + 0.4, H - 0.3]], SCIANA - 0.16, SCIANA, 0), blacha, sciana)
  siatka(boczna(zaokr([[19.0, 11.4], [19.0, 15.3, 0.2], [17.2, 15.3, 0.2], [17.2, 11.4]]), SCIANA + 0.02, SCIANA + 0.14, 0.02), stal, sciana)

  // ── panel
  const zPan = p.zGora
  const px = p.panel.x
  const py: P2 = [yRys(w, SVG_BOX[w][3]), yRys(w, SVG_BOX[w][1])]
  /** przezroczysta warstwa nad powierzchnią przodu; rysowanie we współrzędnych rysunku Zebry */
  const warstwa = (q: [number, number, number, number], h: number, rys: (c: CanvasRenderingContext2D) => void, m: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, rodzic: THREE.Object3D, sk = 210) => {
    const [xa, xb, ya, yb] = q
    const k = plotno(Math.round((xb - xa) * sk), Math.round((yb - ya) * sk))
    const c = k.getContext('2d')!
    const [bx, , cx] = SVG_BOX[w]
    const s1 = syRys(w, yb)
    const s0 = syRys(w, ya)
    const ax = ((px[1] - px[0]) / (cx - bx)) * sk
    const ay = k.height / (s0 - s1)
    c.setTransform(ax, 0, 0, ay, (px[0] - xa) * sk - bx * ax, -s1 * ay)
    rys(c)
    const g = new THREE.PlaneGeometry(xb - xa, yb - ya, 1, Math.max(2, Math.round((yb - ya) * 2)))
    const a = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < a.count; i++) {
      const y = yRys(w, s0 + (s1 - s0) * (a.getY(i) / (yb - ya) + 0.5))
      a.setXYZ(i, a.getX(i) + (xa + xb) / 2, y, zPan(y) + h)
    }
    g.computeVertexNormals()
    m.map = tekstura(k)
    m.transparent = true
    m.depthWrite = false
    m.polygonOffset = true
    m.polygonOffsetFactor = -2
    const s = new THREE.Mesh(g, m)
    s.receiveShadow = true
    rodzic.add(s)
    return s
  }
  const K = PANEL200[w]
  const d2 = (l: string[]) => l.map((d) => new Path2D(d))
  const caly: [number, number, number, number] = [px[0] - 0.05, px[1] + 0.05, py[0] - 0.05, py[1] + 0.05]
  const JASNY = '#D6D9DA'
  // okno wyświetlacza (ZT230) na zdjęciu kończy się wyżej niż na rysunku
  const OKNO = { x: [-10.7, -5.38] as P2, y: [21.85, 25.33] as P2 }
  const ML = EKRAN230
  const [bx, by] = SVG_BOX[w]
  const skX = (SVG_BOX[w][2] - bx) / (px[1] - px[0])
  const naRys = (x: number, y: number): P2 => [bx + (x - px[0]) * skX, syRys(w, y)]
  warstwa(caly, 0.02, (c) => {
    // ciemniejsza folia panelu z cienką krawędzią
    const [a, b, e, f] = SVG_BOX[w]
    c.beginPath()
    c.roundRect(a + 0.6, b + 0.6, e - a - 1.2, f - b - 1.2, 9)
    c.fillStyle = z230 ? '#151618' : '#1B1C1E'
    c.fill()
    c.strokeStyle = 'rgba(0,0,0,.75)'
    c.lineWidth = 1.1
    c.stroke()
    c.fillStyle = JASNY
    d2(K.nazwyDiod).forEach((d) => c.fill(d))
    d2(K.podpisy).forEach((d) => c.fill(d))
    // białe pole wokół trzech głównych przycisków, w nim ciemne szczeliny
    d2(K.ramka).forEach((d) => {
      c.fillStyle = '#ECEEEE'
      c.fill(d)
    })
    for (const d of d2(K.klawisze)) {
      c.fillStyle = c.strokeStyle = '#060607'
      c.lineWidth = 0.8
      c.fill(d)
      c.stroke(d)
    }
    for (const d of d2(K.strzalki)) {
      c.fillStyle = '#060607'
      c.strokeStyle = '#D9DCDD'
      c.lineWidth = 2.6
      c.stroke(d)
      c.fill(d)
    }
    if (z230) {
      const [a1, b1] = naRys(OKNO.x[0], OKNO.y[1])
      const [a2, b2] = naRys(OKNO.x[1], OKNO.y[0])
      c.fillStyle = '#0B0C0D'
      c.beginPath()
      c.roundRect(a1, b1, a2 - a1, b2 - b1, 3)
      c.fill()
      // nad samą matrycą folia ma otwór
      const [a3, b3] = naRys(ML.x[0], ML.y[1])
      const [a4, b4] = naRys(ML.x[1], ML.y[0])
      c.clearRect(a3, b3, a4 - a3, b4 - b3)
    }
    // znak ZEBRA i nazwa modelu
    const W = SVG_BOX[w][2] - bx
    const T0 = SVG_BOX[w][3] - by
    const lx = bx + W * (z230 ? 0.185 : 0.19)
    const ly = by + T0 * (z230 ? 0.917 : 0.806)
    const lw = W * (z230 ? 0.392 : 0.402)
    const lh = T0 * (z230 ? 0.0335 : 0.0775)
    c.drawImage(o.logoZebry, 6, 0, 434, 112, lx, ly - lh * 0.03, lw, lh * 1.06)
    c.save()
    c.translate(bx + W * (z230 ? 0.605 : 0.61), ly + lh * (z230 ? 0.62 : 0.6))
    c.fillStyle = JASNY
    c.font = `400 ${z230 ? 11.6 : 12.6}px InterHC, Inter, Arial, sans-serif`
    c.fillText(w, 0, 0, W * 0.21)
    c.restore()
  }, new THREE.MeshStandardMaterial({ roughness: 0.62, envMapIntensity: 0.55 }), kolumna, z230 ? 200 : 260)

  // klawisze: lekko wypukłe, kształt z rysunku, na wierzchu znak
  const przyciski: THREE.Mesh[] = []
  const lad = new SVGLoader()
  const klM = new THREE.MeshPhysicalMaterial({ color: '#111214', roughness: 0.5, clearcoat: 0.1, clearcoatRoughness: 0.4, specularIntensity: 0.55, envMapIntensity: 0.5, side: THREE.DoubleSide })
  const klawisz = (d: string) => {
    const sh = lad.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0].toShapes()[0]
    const pt = sh.getSpacedPoints(120).map((v) => zRys(w, v.x, v.y))
    const xs = pt.map((q) => q[0])
    const ys = pt.map((q) => q[1])
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    // kopułka: pierścienie coraz mniejszych zarysów
    const P: number[] = []
    const I: number[] = []
    const n = pt.length
    const war: [number, number][] = [[1, -0.05], [0.992, 0.05], [0.965, 0.085], [0.9, 0.1], [0.6, 0.112], [0.3, 0.118]]
    war.forEach(([s, h], r) =>
      pt.forEach(([x, y], i) => {
        const X = (x - cx) * s
        const Y = (y - cy) * s
        P.push(X, Y, zPan(cy + Y) - zPan(cy) + h)
        if (r < war.length - 1) {
          const a = r * n + i
          const b = r * n + ((i + 1) % n)
          I.push(a, b, a + n, b, b + n, a + n)
        }
      })
    )
    P.push(0, 0, 0.12)
    for (let i = 0; i < n; i++) I.push((war.length - 1) * n + i, (war.length - 1) * n + ((i + 1) % n), war.length * n)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setIndex(I)
    const m = siatka(wygladz(g, 0.9), klM, kolumna)
    m.position.set(cx, cy, zPan(cy))
    m.userData.z = m.position.z
    m.userData.skok = 0.055 // głębiej kopułka chowałaby się pod nadrukiem panelu
    // znak na klawiszu
    const pol: [number, number, number, number] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const zn = warstwa(pol, 0.135, (c) => {
      c.fillStyle = JASNY
      d2(K.znaki).forEach((e) => c.fill(e))
    }, new THREE.MeshStandardMaterial({ roughness: 0.55 }), m, 260)
    zn.position.set(-cx, -cy, -zPan(cy))
    przyciski.push(m)
    return m
  }
  // kolejność jak w pozostałych modelach: PAUSE, FEED, CANCEL (na rysunku ZT230 są od prawej)
  const lewyX = (d: string) => parseFloat(d.slice(1))
  ;[...K.klawisze].sort((a, b) => lewyX(a) - lewyX(b)).forEach(klawisz)
  przyciski.sort((a, b) => a.position.x - b.position.x)
  K.strzalki.forEach(klawisz)

  // wyświetlacz: cofnięta matryca pod czarną ramką
  let ekran: THREE.Mesh | null = null
  if (z230) {
    const ym = (ML.y[0] + ML.y[1]) / 2
    const kat = -Math.atan2(zPan(ML.y[0]) - zPan(ML.y[1]), ML.y[1] - ML.y[0])
    ekran = new THREE.Mesh(new THREE.PlaneGeometry(ML.x[1] - ML.x[0], ML.y[1] - ML.y[0]), ekMat)
    ekran.position.set((ML.x[0] + ML.x[1]) / 2, ym, zPan(ym) + 0.045)
    ekran.rotation.x = kat
    kolumna.add(ekran)
    // ramka: cztery listwy, od środka skośne
    const zR = (a: P2, b: P2) => siatka(skorupa({ x: a, y: b, rl: 0.05, rp: 0.05, rd: 0.05, rg: 0.05, z: (_x, y) => zPan(y) + 0.11, tyl: 19.8, nx: 2, ry: rowno(b[0], b[1], 8) }), panel, kolumna)
    zR([OKNO.x[0], ML.x[0] + 0.03], OKNO.y)
    zR([ML.x[1] - 0.03, OKNO.x[1]], OKNO.y)
    zR(OKNO.x, [ML.y[1] - 0.03, OKNO.y[1]])
    zR(OKNO.x, [OKNO.y[0], ML.y[0] + 0.03])
    const szklo = new THREE.Mesh(new THREE.PlaneGeometry(ML.x[1] - ML.x[0], ML.y[1] - ML.y[0]), new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.15, transparent: true, opacity: 0.07, clearcoat: 1, clearcoatRoughness: 0.1, depthWrite: false }))
    szklo.position.copy(ekran.position).add(new THREE.Vector3(0, 0, 0.03))
    szklo.rotation.copy(ekran.rotation)
    kolumna.add(szklo)
  }

  // diody: ikony z rysunku, widać je dopiero, gdy świecą
  const diody = {} as Record<Ikona, THREE.MeshBasicMaterial>
  const sw: [Ikona, THREE.PointLight][] = []
  const led = LED200(w)
  ;(['status', 'pause', 'data', 'supplies', 'network'] as Ikona[]).forEach((n, i) => {
    const m = new THREE.MeshBasicMaterial({ color: '#000', opacity: 0, toneMapped: false })
    const [x, y] = led[i]
    warstwa([x - 0.4, x + 0.4, y - 0.36, y + 0.36], 0.035, (c) => {
      c.fillStyle = '#FFFFFF'
      d2(K.diody[n]).forEach((d) => c.fill(d, 'evenodd'))
    }, m, kolumna, 460).renderOrder = 2
    diody[n] = m
    if (n === 'status' || n === 'supplies' || n === 'pause') {
      const s = new THREE.PointLight('#fff', 0, 5, 2)
      s.position.set(x, y, zPan(y) + 0.8)
      kolumna.add(s)
      sw.push([n, s])
    }
  })
  void metal
  void prostokat
  return { ekran, diody, sw, przyciski, ZAW }
}
