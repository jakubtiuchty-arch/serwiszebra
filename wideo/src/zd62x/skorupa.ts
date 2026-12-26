import { Zbior, type P2, type V3 } from '../zd220/skorupa'
export type { P2, V3 }

// Obudowy ZD620 i ZD621 z wektorowych rysunków wymiarowych Zebry (ZD421/ZD621 User Guide, rozdział „Dimensions”): wersja „d”
// (220,8 × 177 × 151 mm) i „t” (266,7 × 202,3 × 192,4 mm). ZD620 i ZD621 mają tę samą obudowę, różnią się panelem.
// Milimetry rysunku: zr = odległość od czoła w widoku z boku, y = wysokość nad blatem, x = odległość od osi.
// Model jest w centymetrach: x w prawo, y w górę, z do przodu.

/** pętla przedniej krawędzi (prawa połowa): prosta od szwu w górę [x, y, zr], potem ćwierć elipsy do końca górnego brzegu k */
export type Petla = { p: V3[]; k: V3 }
/** przekrój góry klapy: o = brzeg płaskiej góry, i = krawędź ściany bocznej [zr, y], xo = pół szerokości góry, luk = 1 narożnik okrągły, 0 płaska ścinka */
export type Stacja = { o: P2; i: P2; xo: number; luk: number; ostro?: boolean }

const gl = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** łamana [argument, wartość] → wartość */
export const tab = (T: P2[]) => (y: number) => {
  if (y <= T[0][0]) return T[0][1]
  for (let k = 1; k < T.length; k++) if (y <= T[k][0]) return T[k - 1][1] + ((T[k][1] - T[k - 1][1]) * (y - T[k - 1][0])) / (T[k][0] - T[k - 1][0])
  return T[T.length - 1][1]
}
const D_G = tab([[74, 86.5], [85, 86.1], [100, 84.9], [108, 84], [119, 82.2], [131.7, 79.5], [142, 76.6], [152, 73.5]])
const D_P = tab([[74.9, 86.4], [84, 85.8], [95, 84.7], [106, 82.8], [119, 80.4]])
const T_G = tab([[74, 99.9], [104, 100], [132, 98.5], [157, 96.7], [170.7, 95.6], [185, 93.6]])
const T_P = tab([[76.3, 99.9], [87, 99.3], [157.2, 94.9], [175, 93.6]])

export type Opis = {
  zc: number
  /** dolna krawędź klapy: y = sz[0] + sz[1]·(zr − sz[2]) */
  sz: V3
  zaw: { o: P2; r: number; rb: number; kat: number; x: V3 }
  /** brzeg ciemnego czoła, początek srebrnej obwódki, ostra krawędź z bokiem i górą */
  czolo: Petla
  wew?: Petla
  srebro: Petla
  grzbiet: Petla
  st: Stacja[]
  /** od tego przekroju przebieg jest gładką krzywą */
  gladko: number
  /** ciemna rama okna: przednia krawędź zr, promień rogów; okno: zr od–do, pół szerokości, promienie rogów */
  rama: { zr: number; r: number; w: number }
  okno: { zr: P2; x: number; r: P2 }
  bokK: (y: number, zr: number) => number
  bokB: (y: number) => number
  /** podstawa: obrys zewnętrzny i wewnętrzna krawędź boku, pół szerokości ciemnego czoła i tyłu */
  baza: [P2, P2][]
  xd: (y: number) => number
  cokol: { zr: P2; y: P2; x: number }
  szcz: { x: number; y: number; dol: number }
  tyl: P2
}

export const OPIS: Record<'d' | 't', Opis> = {
  d: {
    zc: 114.5,
    sz: [74.1, 0.0349, 6.9],
    zaw: { o: [211.6, 80.6], r: 12.2, rb: 11.3, kat: 97, x: [88.8, 66.4, 86] },
    czolo: { p: [[81, 74.1, 6.9], [80.8, 76.2, 6.75], [79.4, 91, 5.7], [78.6, 96.6, 5.3]], k: [67.3, 107.8, 4.55] },
    srebro: { p: [[83.3, 74.1, 7.6], [83.05, 76.2, 7.4], [81.5, 91, 6.3], [80.9, 96.9, 5.9]], k: [67.8, 109.7, 5.1] },
    grzbiet: { p: [[86.4, 74.8, 22.3], [86.1, 80, 21.9], [85, 93, 20.9], [82.8, 106, 19.9]], k: [68.9, 118.9, 19.2] },
    st: [
      { o: [19.2, 118.9], i: [19.9, 106], xo: 68.9, luk: 1 },
      { o: [84.8, 144.6], i: [94.8, 138.8], xo: 65, luk: 1, ostro: true },
      { o: [99.5, 148], i: [95.3, 138.9], xo: 67.6, luk: 0.55 },
      { o: [112, 148.9], i: [96, 139], xo: 70, luk: 0.25 },
      { o: [123.9, 149.5], i: [97, 139.1], xo: 71, luk: 0.12 },
      { o: [150.8, 150.4], i: [151.2, 140.8], xo: 71.6, luk: 0.1 },
      { o: [158.4, 150], i: [157, 140.6], xo: 71.7, luk: 0.1 },
      { o: [164.7, 148.9], i: [162, 140.1], xo: 71.8, luk: 0.1 },
      { o: [177.2, 145.3], i: [170.3, 138], xo: 72, luk: 0.1 },
      { o: [190.5, 138.2], i: [180, 133.8], xo: 72.4, luk: 0.1 },
      { o: [198.7, 131.3], i: [188.8, 127.6], xo: 72.8, luk: 0.1 },
      { o: [207.3, 121.2], i: [196.4, 119.4], xo: 73.4, luk: 0.1 },
      { o: [212.5, 111.8], i: [201.6, 111.2], xo: 74, luk: 0.1 },
      { o: [216.1, 101.9], i: [205.6, 100.9], xo: 74.6, luk: 0.1 },
      { o: [218, 91.6], i: [207.9, 92.5], xo: 75.2, luk: 0.1 },
    ],
    gladko: 5,
    rama: { zr: 106, r: 9, w: 69.6 },
    okno: { zr: [116.4, 210], x: 58.4, r: [4, 9] },
    bokK: (y, zr) => D_P(y) + (D_G(y) - D_P(y)) * gl(24, 90, zr),
    bokB: tab([[4, 81.6], [18.6, 84.7], [28, 85.5], [40, 86.4], [52, 86.9], [64, 87], [74, 86.6]]),
    baza: [
      [[7, 73.1], [22.3, 73.7]], [[7.3, 69.6], [22.6, 70.2]], [[8, 59], [23.5, 60]], [[9.2, 45], [24.6, 45]], [[10.1, 33], [25.4, 33]], [[10.6, 27.5], [25.8, 28.5]], [[11.2, 22.6], [26.8, 24.4]], [[12.6, 18.2], [28, 22.1]],
      [[14.6, 14.6], [29.3, 20.7]], [[17.3, 11.4], [30.6, 19.9]], [[20.3, 8.6], [32, 19.3]], [[24, 6.4], [33.2, 19]], [[27.8, 4.9], [34.2, 18.9]], [[31.4, 3.9], [35, 18.8]], [[35.4, 3.6], [36, 18.7]],
      [[90, 3.5], [90, 18.6]], [[140, 3.5], [140, 18.6]], [[190, 3.5], [189.6, 18.7]], [[194.4, 3.9], [191.5, 18.8]], [[198.6, 5], [193, 19.2]], [[202.4, 6.7], [194.4, 19.9]], [[205.9, 9.2], [195.8, 21.1]],
      [[209, 12.2], [197, 22.5]], [[211.5, 15.8], [198, 24.4]], [[214.1, 21.8], [198.8, 27.6]], [[214.8, 33], [199.6, 37]], [[216.5, 51], [201.4, 55]], [[217.1, 57], [201.9, 60.6]], [[218.2, 69.6], [202.9, 71.2]],
    ],
    xd: tab([[4, 79.7], [7.6, 79.9], [23, 80.5], [33, 81.2], [53, 82], [73.4, 81.5]]),
    cokol: { zr: [20.6, 215.2], y: [0.5, 33], x: 78.2 },
    szcz: { x: 58, y: 76.2, dol: 69.6 },
    tyl: [57, 69.6],
  },
  t: {
    zc: 133,
    sz: [74.1, 0.1542, 18],
    zaw: { o: [253.4, 109.6], r: 12.9, rb: 11.9, kat: 107, x: [100.6, 62, 97] },
    czolo: { p: [[91.1, 74.1, 18], [91, 79, 17.6], [90.7, 80.6, 16.9], [85.5, 103.6, 5.7], [85.1, 106.4, 4.7], [84.7, 112, 4.2], [82.4, 153, 0.9]], k: [62.4, 173.2, -0.4] },
    wew: { p: [[77.3, 74.1, 18], [77.1, 79, 17.6], [77, 80.6, 16.9], [76.1, 103.6, 5.7], [75.9, 106.4, 4.7], [75.8, 112, 4.2], [74.4, 152.9, 0.9]], k: [63, 163.8, 0.2] },
    srebro: { p: [[93.7, 74.1, 18.8], [93.6, 79, 18.4], [93.2, 80.9, 17.6], [87.8, 104, 6.4], [87.4, 106.9, 5.4], [87, 112, 4.9], [84.6, 153.6, 1.7]], k: [62.6, 174.7, 0.4] },
    grzbiet: { p: [[99.9, 76.4, 33.1], [99.7, 80.4, 32.9], [99.6, 82.4, 32.8], [98.2, 104.6, 31.5], [98, 107.4, 31.3], [97.7, 112.4, 31], [94.9, 157.2, 28.6]], k: [67, 183.5, 27.4] },
    st: [
      { o: [27.4, 183.5], i: [28.6, 157.2], xo: 67, luk: 1 },
      { o: [130.1, 192.5], i: [182.7, 170.7], xo: 67.4, luk: 1, ostro: true },
      { o: [140, 192], i: [182.8, 170.7], xo: 70.5, luk: 0.6 },
      { o: [150, 191], i: [182.9, 170.7], xo: 74.4, luk: 0.25 },
      { o: [165, 187.9], i: [183.1, 170.7], xo: 77.6, luk: 0.08 },
      { o: [184, 183.3], i: [183.4, 170.6], xo: 78.6, luk: 0.05 },
      { o: [203.6, 178.7], i: [186, 169.4], xo: 79, luk: 0.05 },
      { o: [217.2, 174], i: [198.6, 164.4], xo: 79.2, luk: 0.05 },
      { o: [227.6, 168.7], i: [210.2, 159.7], xo: 79.4, luk: 0.05 },
      { o: [236.6, 162], i: [220, 154.5], xo: 79.6, luk: 0.05 },
      { o: [244.5, 154.4], i: [228.8, 148], xo: 79.8, luk: 0.05 },
      { o: [251.6, 145.4], i: [235.9, 140.6], xo: 80, luk: 0.05 },
      { o: [257.6, 135.5], i: [241.9, 132.2], xo: 80.4, luk: 0.05 },
      { o: [262.4, 123], i: [247, 121.6], xo: 81, luk: 0.05 },
    ],
    gladko: 5,
    rama: { zr: 151, r: 17, w: 77.6 },
    okno: { zr: [161, 248], x: 67.5, r: [12, 9] },
    bokK: (y, zr) => T_P(y) + (T_G(y) - T_P(y)) * gl(33, 130, zr),
    bokB: tab([[4, 84.7], [26.2, 96.3], [44, 97.7], [60, 98.9], [75, 99.9], [100, 100.2]]),
    baza: [
      [[18.2, 73.1], [33.4, 75.7]], [[18.9, 64], [33.8, 66.6]], [[19.2, 60], [34, 62.6]], [[20.2, 47], [34.7, 50]], [[20.8, 40.6], [35.1, 43.9]], [[21.3, 35.3], [35.6, 40.4]], [[22.3, 31], [36.5, 37.3]], [[23.7, 27.6], [37.9, 35]], [[26.7, 22], [40, 32.4]],
      [[30, 17.6], [42.4, 30.5]], [[33.2, 14.2], [44.5, 29.2]], [[37, 11.2], [46.8, 28.1]], [[41.4, 8.4], [49, 27.3]], [[45.8, 6.3], [51, 26.9]], [[52.9, 4.3], [53, 26.6]], [[60.4, 3.6], [55, 26.4]],
      [[120, 3.5], [120, 26.1]], [[170, 3.5], [170, 25.9]], [[218.6, 3.6], [224.2, 25.7]], [[226.2, 4.4], [228.4, 26.1]], [[233.2, 6.4], [231.8, 26.9]], [[239.8, 9.7], [235, 28.5]], [[245.8, 14.3], [237.9, 30.5]],
      [[250.9, 19.9], [240.4, 33.1]], [[254.8, 26.5], [242.3, 36]], [[257.4, 33.4], [243.8, 39.4]], [[258.4, 38.4], [244.6, 42.7]], [[260.4, 52], [246.2, 56]], [[262.6, 69], [248, 72.4]], [[264.1, 81.2], [249.4, 84]], [[265.3, 92], [250.6, 95.6]],
    ],
    xd: tab([[4, 82.4], [23.5, 87.2], [40.6, 89.6], [73, 91.1]]),
    cokol: { zr: [32, 262], y: [1.6, 40], x: 77.2 },
    szcz: { x: 61.6, y: 64, dol: 64 },
    tyl: [68.6, 81.6],
  },
}

/** równomierne punkty łamanej na odcinkach między węzłami, gęściej przy końcach */
const ODC = [0, 0.05, 0.18, 0.4, 0.6, 0.82, 0.95]
const NL = 16 // podział narożnika
const NG = 4 // podział połowy górnej krawędzi
/** punkty pętli w mm: od szwu w górę, narożnik, środek górnego brzegu */
const petla = (q: Petla): V3[] => {
  const w: V3[] = []
  const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i + 1 < q.p.length; i++) for (const t of ODC) w.push(mix(q.p[i], q.p[i + 1], t))
  const m = q.p[q.p.length - 1]
  for (let i = 0; i <= NL; i++) {
    const a = ((i / NL) * Math.PI) / 2
    w.push([q.k[0] + (m[0] - q.k[0]) * Math.cos(a), m[1] + (q.k[1] - m[1]) * Math.sin(a), m[2] + (q.k[2] - m[2]) * Math.sin(a)])
  }
  for (let i = 1; i <= NG; i++) w.push([q.k[0] * (1 - i / NG), q.k[1], q.k[2]])
  return w
}
const prosta = (q: Petla) => (q.p.length - 1) * ODC.length

/** zagęszcza przekroje: odcinki proste (z krótkim brzegiem przy ostrych krawędziach), dalej krzywa Catmulla-Roma */
const gesto = (S: Stacja[], od: number, krok: number): Stacja[] => {
  const v = S.map((s) => [...s.o, ...s.i, s.xo, s.luk])
  const daj = (z: number[]): Stacja => ({ o: [z[0], z[1]], i: [z[2], z[3]], xo: z[4], luk: z[5] })
  const w: Stacja[] = []
  for (let k = 0; k + 1 < v.length; k++) {
    const L = Math.max(Math.hypot(v[k + 1][0] - v[k][0], v[k + 1][1] - v[k][1]), Math.hypot(v[k + 1][2] - v[k][2], v[k + 1][3] - v[k][3]))
    const n = Math.max(2, Math.ceil(L / krok))
    const T = Array.from({ length: n }, (_, i) => i / n)
    if (S[k].ostro || k === 0) T.splice(1, 0, 0.5 / L)
    if (S[k + 1].ostro) T.push(1 - 0.5 / L)
    for (const t of T) {
      if (k < od) w.push(daj(v[k].map((a, j) => a + (v[k + 1][j] - a) * t)))
      else {
        const [a, b, c, d] = [v[Math.max(od, k - 1)], v[k], v[k + 1], v[Math.min(v.length - 1, k + 2)]]
        const [s, q] = [t * t, t * t * t]
        w.push(daj(b.map((_, j) => (2 * q - 3 * s + 1) * b[j] + ((q - 2 * s + t) * (c[j] - a[j])) / 2 + (-2 * q + 3 * s) * c[j] + ((q - s) * (d[j] - b[j])) / 2)))
      }
    }
  }
  w.push(S[S.length - 1])
  return w
}

/** punkt przekroju: a = 0 krawędź boku, a = 1 brzeg płaskiej góry */
const przekroj = (s: Stacja, a: number, xi: number): V3 => {
  const f = (a * Math.PI) / 2
  const h = s.luk * Math.sin(f) + (1 - s.luk) * a
  const x = s.luk * Math.cos(f) + (1 - s.luk) * (1 - a)
  return [s.xo + (xi - s.xo) * x, s.i[1] + (s.o[1] - s.i[1]) * h, s.i[0] + (s.o[0] - s.i[0]) * h]
}

/** materiały płatów: srebrna obudowa, ciemne czoło, ciemna rama okna */
export const M = { SREBRO: 0, CZOLO: 1, RAMA: 2 }

export type Bryla = ReturnType<typeof bryla>
export const bryla = (w: 'd' | 't') => {
  const O = OPIS[w]
  const Z = (zr: number) => (O.zc - zr) / 10
  const S = (zr: number) => O.sz[0] + O.sz[1] * (zr - O.sz[2])
  const cm = (p: V3): V3 => [p[0] / 10, p[1] / 10, Z(p[2])]
  const lustro = (p: V3): V3 => [-p[0], p[1], p[2]]
  const dwa = (Q: Zbior, P: V3[][], odwr = false, pomin?: (i: number, j: number) => boolean) => {
    Q.plat(P, odwr, undefined, pomin)
    Q.plat(P.map((r) => r.map(lustro)), !odwr, undefined, pomin)
  }
  const bok = (Q: Zbior, obrys: P2[], x: (y: number, zr: number) => number) => {
    const c: P2 = [obrys.reduce((a, p) => a + p[0], 0) / obrys.length, obrys.reduce((a, p) => a + p[1], 0) / obrys.length]
    const w3 = [1, 0.992, 0.97, 0.92, 0.84, 0.72, 0.58, 0.42, 0.24, 0].map((f) => [...obrys, obrys[0]].map((p): V3 => { const [zr, y] = [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]; return cm([x(y, zr), y, zr]) }))
    dwa(Q, w3, true)
  }

  // ── klapa: czoło
  const K = new Zbior()
  const [L0, L1, L2] = [petla(O.czolo), petla(O.srebro), petla(O.grzbiet)]
  const np = prosta(O.czolo)
  for (const p of L2.slice(0, np + 1)) p[0] = O.bokK(p[1], p[2])
  const s = O.szcz.x
  const kol = (x: number) => { const b = [0.3, 0.72, 0.92, 1].map((f) => s + (x - s) * f); return [...[...b].reverse().map((v) => -v), -s, -s / 2, 0, s / 2, s, ...b] }
  const wierszeC = L0.slice(0, np + NL + 1).map((p) => kol(p[0]).map((x) => cm([x, p[1], p[2]])))
  K.mat(M.CZOLO).plat(wierszeC, false, undefined, (i, j) => w === 'd' && j >= 4 && j <= 7 && L0[i + 1][1] <= O.szcz.y + 0.01)
  // szczelina między ciemnym czołem a srebrną obwódką
  const miedzy = (f: number, d: number) => L0.map((p, i): V3 => cm([p[0] + (L1[i][0] - p[0]) * f, p[1] + (L1[i][1] - p[1]) * f, p[2] + (L1[i][2] - p[2]) * f + d]))
  dwa(K.mat(M.CZOLO), [miedzy(0, 0), miedzy(0.2, 0.12), miedzy(0.32, 0.5), miedzy(0.36, 2)])
  dwa(K.mat(M.SREBRO), [miedzy(0.44, 2), miedzy(0.48, 0.6), miedzy(0.6, 0.16), miedzy(0.8, 0.02), miedzy(1, 0)])
  // obwódka: od srebrnego brzegu do ostrej krawędzi
  dwa(K, [0, 0.03, 0.1, 0.25, 0.5, 0.75, 0.9, 0.97, 1].map((t) => L1.map((p, i): V3 => cm([p[0] + (L2[i][0] - p[0]) * t, p[1] + (L2[i][1] - p[1]) * t, p[2] + (L2[i][2] - p[2]) * t]))))

  // ── klapa: góra i tył
  const go = gesto(O.st, O.gladko, 3)
  const sg: number[] = []
  go.forEach((q, k) => sg.push(k ? sg[k - 1] + Math.hypot(q.o[0] - go[k - 1].o[0], q.o[1] - go[k - 1].o[1]) / 10 : 0))
  const naroze = go.map((q) => Array.from({ length: NL + 1 }, (_, i) => cm(przekroj(q, i / NL, O.bokK(q.i[1], q.i[0])))))
  dwa(K, naroze)
  // płaska część góry: srebrna blacha kończy się pod ramą okna
  const konB = O.rama.zr + (O.okno.zr[0] - O.rama.zr) * 0.85
  const gb = go.filter((q) => q.o[0] < konB - 0.5)
  const nast = go[gb.length]
  const ost = gb[gb.length - 1]
  const u = (konB - ost.o[0]) / (nast.o[0] - ost.o[0])
  gb.push({ ...ost, o: [konB, ost.o[1] + (nast.o[1] - ost.o[1]) * u], xo: ost.xo + (nast.xo - ost.xo) * u })
  const NX = 8
  K.plat(gb.map((q) => Array.from({ length: 2 * NX + 1 }, (_, j) => cm([(q.xo * (j - NX)) / NX, q.o[1], q.o[0]]))))

  // ściana boczna klapy: krawędź przednia, brzeg góry, łuk pod kołpakiem zawiasu, szew
  const kon = go[go.length - 1].i
  const [oz, oy] = O.zaw.o
  const rz = O.zaw.r + 0.9
  const a0 = Math.atan2(kon[1] - oy, kon[0] - oz)
  const zs = oz - rz + 0.35
  const lukZ: P2[] = Array.from({ length: 8 }, (_, i) => { const a = a0 + ((Math.PI - a0) * (i + 1)) / 9; const r = Math.hypot(kon[0] - oz, kon[1] - oy); const q = r + ((rz - r) * (i + 1)) / 9; return [oz + q * Math.cos(a), oy + q * Math.sin(a)] })
  const pocz: P2 = [L2[0][2], L2[0][1]]
  const szwK: P2[] = Array.from({ length: 26 }, (_, k) => { const zr = zs + (pocz[0] - zs) * (k / 26); return [zr, S(zr)] })
  bok(K, [...L2.slice(0, np + 1).map((p): P2 => [p[2], p[1]]), ...go.slice(1).map((q) => q.i), ...lukZ, ...szwK], O.bokK)
  // dolny brzeg srebrnej obwódki domyka szczelinę podziału
  // ── podstawa
  const B = new Zbior()
  const nb = O.baza.length
  const wb = O.baza.map(([o, i]) => ({ o, i, xd: O.xd(o[1]), xi: O.bokB(i[1]) }))
  const zas = (k: number) => wb[k].o[0]
  B.mat(M.CZOLO).plat(wb.map((q) => kol(q.xd).map((x) => cm([x, q.o[1], q.o[0]]))), true, undefined, (i, j) =>
    j >= 4 && j <= 7 && ((zas(i) < 60 && wb[i + 1].o[1] >= O.szcz.dol - 0.01) || (zas(i) > 200 && wb[i].o[1] >= O.tyl[0] - 0.01 && wb[i + 1].o[1] <= O.tyl[1] + 0.01)))
  // normalna obrysu na zewnątrz (zr, y) do wpuszczenia szczeliny w głąb
  const nor = wb.map((_, k) => { const [a, c] = [wb[Math.max(0, k - 1)].o, wb[Math.min(nb - 1, k + 1)].o]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(a[1] - c[1]) / l, -(c[0] - a[0]) / l] as P2 })
  const rowek = (dx: number, d: number) => wb.map((q, k) => cm([q.xd + dx, q.o[1] - nor[k][1] * d, q.o[0] - nor[k][0] * d]))
  const kolumny = (R: V3[][]) => R[0].map((_, i) => R.map((r) => r[i]))
  dwa(B, kolumny([rowek(0, 0), rowek(0.45, 0.15), rowek(0.7, 0.6), rowek(0.8, 2)]), true)
  const xs = w === 'd' ? 1.7 : 2
  dwa(B.mat(M.SREBRO), kolumny([rowek(xs - 0.75, 2), rowek(xs - 0.65, 0.6), rowek(xs - 0.4, 0.15), rowek(xs, 0)]), true)
  const pasB = wb.map((q) => [0, 0.04, 0.12, 0.26, 0.42, 0.6, 0.78, 0.91, 1].map((t) => {
    const a = (t * Math.PI) / 2
    const [h1, h2] = [0.3 * (1 - Math.cos(a)) + 0.7 * t, 0.3 * Math.sin(a) + 0.7 * t]
    return cm([q.xd + xs + (q.xi - q.xd - xs) * h2, q.o[1] + (q.i[1] - q.o[1]) * h1, q.o[0] + (q.i[0] - q.o[0]) * h1])
  }))
  dwa(B, pasB, true)
  const kb = wb[nb - 1].i
  const rd = O.zaw.r + 0.9
  const b0 = Math.atan2(kb[1] - oy, kb[0] - oz)
  const lukB: P2[] = Array.from({ length: 5 }, (_, i) => { const a = b0 + ((-Math.PI - b0) * (i + 1)) / 6; const r0 = Math.hypot(kb[0] - oz, kb[1] - oy); const r = r0 + ((rd - r0) * (i + 1)) / 6; return [oz + r * Math.cos(a), oy + r * Math.sin(a)] })
  const szwB: P2[] = Array.from({ length: 26 }, (_, k) => { const zr = zs + (wb[0].i[0] - zs) * (k / 26); return [zr, S(zr) - 1.1] })
  bok(B, [...wb.map((q) => q.i), ...lukB, ...szwB], (y) => O.bokB(y))
  return { O, Z, S, K, B, go, sg, L0, L1, L2, wew: O.wew ? petla(O.wew) : null, np, wb, cm }
}

/** górna powierzchnia klapy (środek): punkt i normalna po długości obrysu od ostrej krawędzi */
export const poGorze = (b: Bryla) => {
  const { go, sg, Z } = b
  const n = go.length
  const nr = (i: number): P2 => {
    const [q, r] = [go[Math.max(0, i - 1)].o, go[Math.min(n - 1, i + 1)].o]
    const d = Math.hypot(r[0] - q[0], r[1] - q[1])
    return [(r[1] - q[1]) / d, (r[0] - q[0]) / d] // [z, y]
  }
  const wPunkcie = (k: number, u: number): { p: P2; n: P2; xo: number } => {
    const [a, c, n0, n1] = [go[k], go[k + 1], nr(k), nr(k + 1)]
    const m: P2 = [n0[0] + (n1[0] - n0[0]) * u, n0[1] + (n1[1] - n0[1]) * u]
    const l = Math.hypot(...m)
    return { p: [Z(a.o[0] + (c.o[0] - a.o[0]) * u), (a.o[1] + (c.o[1] - a.o[1]) * u) / 10], n: [m[0] / l, m[1] / l], xo: a.xo + (c.xo - a.xo) * u }
  }
  const s = (v: number) => {
    let k = 0
    while (k < n - 2 && sg[k + 1] < v) k++
    return wPunkcie(k, (v - sg[k]) / (sg[k + 1] - sg[k]))
  }
  const sZr = (zr: number) => {
    let k = 0
    while (k < n - 2 && go[k + 1].o[0] < zr) k++
    return sg[k] + ((sg[k + 1] - sg[k]) * (zr - go[k].o[0])) / (go[k + 1].o[0] - go[k].o[0])
  }
  return { s, sZr, zr: (zr: number) => s(sZr(zr)), koniec: sg[n - 1] }
}
