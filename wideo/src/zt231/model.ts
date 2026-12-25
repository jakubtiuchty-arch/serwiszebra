import * as THREE from 'three'
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EK_H, EK_W, klucz, rysujEkran, type StanEkranu } from './ekrany'

// ZT111 to ta sama drukarka w środku i w wymiarach (279 × 239 × 432 mm), ale w czarnej obudowie i bez ekranu: wersja 'ZT111'
// ma inny panel (pięć diod i trzy przyciski u góry), jasną krawędź nad frontem i dwa krótkie zawiasy na wierzchu (zt111_1..3).
// Model Zebry ZT231 w centymetrach: x w prawo, y w górę, z do przodu (wyjście etykiet). Wymiary 279 × 241 × 432 mm z instrukcji,
// tor etykiet z przekroju „Media Path” (ZT231/ZT211/ZT111), wygląd ze zdjęć producenta w sklepie (zt231_1..3).

import type { Dodatki } from './dodatki'
import type { Opcje } from './opcje'
import { rysujLcd, type StanLcd } from './lcd200'
import { obudowa200 } from './obudowa200'

export const X0 = -12.05
export const X1 = 12.05
export const SCIANA = -4.6 // wewnętrzna ścianka komory etykiet
export const ROLKA = { y: 13.8, z: -9.8, r: 10.1, rd: 4.15 }
export const SZER = 10.4 // podkład; etykieta 100 mm
export const ET_X = -3.35 // wewnętrzna krawędź dosuniętej taśmy (tył szczeliny czujnika)
export const SKOK = 5.4 // etykieta 51 mm + przerwa 3 mm
export const CZUJ = { y: 10.34, z: 7.5, kat: 0.217, x: -2.2 } // wiązka 11 mm od wewnętrznej krawędzi
export const PASEK_X = -7.5 // na lewo od tej linii tył drukarki to płaski pasek ze złączami
export const TYL_PASKA = -20.2 // płaszczyzna paska ze złączami
export const CZERWONY = '#FF2A1F'
export const ZIELONY = '#2ECF5B'
/** pokrętła docisku: [wewnętrzne przy ściance, zewnętrzne przy dźwigni] */
export const POKR: { x: number; y: number; z: number }[] = [
  { x: -1.6, y: 16.15, z: 16.9 },
  { x: 5.6, y: 16.15, z: 16.9 },
]
/** obrót pokrętła na jedną działkę skali (skala 1–4 wokół pokrętła to grafika, nie nadruk) */
const lerpL = (a: number, b: number, x: number) => a + (b - a) * x
export const DZIALKA = (44 * Math.PI) / 180

export const zP = (y: number) => 21.6 - 1.25 * ((y - 13) / 13.2) ** 2 // wypukły przód
export const zT = (y: number) => -21.6 + 1.3 * ((y - 14) / 13) ** 2 // tył
const gladko = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// ───────────────────────── geometria pomocnicza ─────────────────────────

export const wygladz = (g0: THREE.BufferGeometry, kat = 0.5) => {
  const g = g0.index ? g0.toNonIndexed() : g0
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  return toCreasedNormals(mergeVertices(g, 1e-4), kat)
}
type Cz = { x: [number, number]; y: [number, number]; r: [number, number, number, number]; z: (x: number, y: number) => number; tyl: number; nx?: number; ny?: number; zn?: 1 | -1; kat?: number }
/** Wypukła skorupa od przodu: powierzchnia z(x, y) z zaokrąglonymi krawędziami (lewa, prawa, dół, góra), boki idą do płaszczyzny „tyl”. */
export const czolo = ({ x, y, r, z, tyl, nx = 8, ny = 24, zn = 1, kat = 0.42 }: Cz) => {
  const os = (a: number, b: number, ra: number, rb: number, n: number) => {
    const w: { c: number; o: number; e: number; R: number }[] = []
    const K = 8
    w.push({ c: a + ra, o: -1, e: 1, R: ra })
    for (let i = K; i >= 0; i--) w.push({ c: a + ra, o: -Math.sin((Math.PI / 2) * (i / K)), e: 0, R: ra })
    for (let i = 1; i < n; i++) w.push({ c: a + ra + ((b - rb - a - ra) * i) / n, o: 0, e: 0, R: 0.001 })
    for (let i = 0; i <= K; i++) w.push({ c: b - rb, o: Math.sin((Math.PI / 2) * (i / K)), e: 0, R: rb })
    w.push({ c: b - rb, o: 1, e: 1, R: rb })
    return w
  }
  const U = os(x[0], x[1], r[0], r[1], nx)
  const V = os(y[0], y[1], r[2], r[3], ny)
  const P: number[] = []
  for (const u of U)
    for (const v of V) {
      const L = Math.hypot(u.o, v.o)
      const s = L > 1 ? 1 / L : 1
      const l = Math.min(1, L)
      const X = u.c + u.o * u.R * s
      const Y = v.c + v.o * v.R * s
      const Rm = L > 0 ? (u.R * u.o * u.o + v.R * v.o * v.o) / (L * L) : 0
      const Z = u.e || v.e ? tyl : z(X, Y) - zn * Rm * (1 - Math.sqrt(Math.max(0, 1 - l * l)))
      P.push(X, Y, Z)
    }
  const I: number[] = []
  const n = V.length
  for (let i = 0; i < U.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j
      const b = a + 1
      const c = a + n
      const d = c + 1
      if (zn > 0) I.push(a, c, b, b, c, d)
      else I.push(a, b, c, b, d, c)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setIndex(I)
  return wygladz(g, kat)
}
/** Bryła z zarysu bocznego (punkty [z, y]) wyciągnięta wzdłuż x. */
export const boczna = (pts: [number, number][], x0: number, x1: number, faza = 0.08, dziury: [number, number][][] = [], kat = 0.35) => {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)))
  for (const d of dziury) s.holes.push(new THREE.Path(d.map(([z, y]) => new THREE.Vector2(-z, y))))
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0 - 2 * faza, bevelEnabled: faza > 0, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 3, curveSegments: 16 })
  g.translate(0, 0, faza)
  g.rotateY(Math.PI / 2)
  g.translate(x0, 0, 0)
  return wygladz(g, kat)
}
/** zaokrąglony prostokąt jako lista punktów (z, y) */
export const prostokat = (z0: number, y0: number, z1: number, y1: number, r: number, n = 8): [number, number][] => {
  const w: [number, number][] = []
  for (const [cz, cy, a] of [
    [z1 - r, y1 - r, 0],
    [z0 + r, y1 - r, 1],
    [z0 + r, y0 + r, 2],
    [z1 - r, y0 + r, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const f = (Math.PI / 2) * (a + i / n)
      w.push([cz + r * Math.cos(f), cy + r * Math.sin(f)])
    }
  return w
}
/** wielokąt z zaokrąglonymi rogami */
export const zaokr = (pts: [number, number, number?][], n = 8): [number, number][] => {
  const w: [number, number][] = []
  pts.forEach(([z, y, r = 0], i) => {
    if (!r) return void w.push([z, y])
    const a = pts[(i - 1 + pts.length) % pts.length]
    const b = pts[(i + 1) % pts.length]
    const da = Math.hypot(a[0] - z, a[1] - y)
    const db = Math.hypot(b[0] - z, b[1] - y)
    const ra = Math.min(r, da / 2)
    const rb = Math.min(r, db / 2)
    const p = [z + ((a[0] - z) * ra) / da, y + ((a[1] - y) * ra) / da]
    const q = [z + ((b[0] - z) * rb) / db, y + ((b[1] - y) * rb) / db]
    for (let k = 0; k <= n; k++) {
      const t = k / n
      const u = 1 - t
      w.push([u * u * p[0] + 2 * u * t * z + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]])
    }
  })
  return w
}
export const walec = (r: number, x0: number, x1: number, y: number, z: number, seg = 48, faza = 0.06) => {
  const L = x1 - x0
  const p = [
    [0, 0],
    [r - faza, 0],
    [r, faza],
    [r, L - faza],
    [r - faza, L],
    [0, L],
  ].map(([a, b]) => new THREE.Vector2(a, b))
  const g = wygladz(new THREE.LatheGeometry(p, seg), 0.5)
  g.rotateZ(-Math.PI / 2)
  g.translate(x0, y, z)
  return g
}
export const plotno = (w: number, h: number) => {
  const k = document.createElement('canvas')
  k.width = w
  k.height = h
  return k
}
export const tekstura = (k: HTMLCanvasElement, powt = false) => {
  const t = new THREE.CanvasTexture(k)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  if (powt) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

// ───────────────────────── tor etykiet ─────────────────────────

/** s = długość wzdłuż toru: 0 = krawędź odrywania, ujemne = w głąb drukarki, −DROGA = zejście z rolki */
const TOR = (() => {
  const w = zaokr([[0.18, 15.38], [1.05, 9.42, 0.75], [3.3, 9.42, 1.6], [15.9, 12.2, 2], [17.1, 12.33, 1], [18.95, 12.42]], 14)
  const P: [number, number][] = []
  const S = [0]
  w.forEach((p, i) => {
    if (i) S.push(S[i - 1] + Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]))
    P.push(p)
  })
  return { P, S, L: S[S.length - 1] }
})()
export const DROGA = TOR.L
const wTorze = (s: number): [number, number] => {
  const u = s + TOR.L
  if (u <= 0) {
    // na rolce: zejście pod kątem 9° nad poziomem, dalej wstecz po obwodzie
    const a = 0.157 - u / ROLKA.r
    return [ROLKA.z + ROLKA.r * Math.cos(a), ROLKA.y + ROLKA.r * Math.sin(a)]
  }
  let i = 1
  while (i < TOR.S.length - 1 && TOR.S[i] < u) i++
  const f = (u - TOR.S[i - 1]) / (TOR.S[i] - TOR.S[i - 1])
  const a = TOR.P[i - 1]
  const b = TOR.P[i]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
}
/** wylot: etykieta najpierw idzie prosto, potem ugina się pod własnym ciężarem */
const zwis = (kat0: number, k1: number, k2: number) => {
  const D = 0.1
  let z = 18.95
  let y = 12.42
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
    const g = f - i
    return [tab[i][0] + (tab[i + 1][0] - tab[i][0]) * g, tab[i][1] + (tab[i + 1][1] - tab[i][1]) * g]
  }
}
const ZWISY = new Map<string, ReturnType<typeof zwis>>()
export const tor = (s: number, ugiecie = 1): [number, number] => {
  if (s <= 0) return wTorze(s)
  const kl = ugiecie.toFixed(3)
  let z = ZWISY.get(kl)
  if (!z) ZWISY.set(kl, (z = zwis(0.05, 0.052 * ugiecie, 0.0034 * ugiecie)))
  return z(s)
}
export const S_CZUJ = (() => {
  // położenie wiązki na torze
  let b = 0
  let m = 99
  for (let s = -TOR.L; s < 0; s += 0.02) {
    const d = Math.abs(wTorze(s)[0] - CZUJ.z)
    if (d < m && s > -TOR.L + 6) {
      m = d
      b = s
    }
  }
  return b
})()

// ───────────────────────── etykiety ─────────────────────────

const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 67; i++) {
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
export const PODKLAD = '#E7D9B4'
const PAPIER = '#FBFBF8'
export type Rodzaj = 'puste' | 'druk' | 'kod' | 'adres' | 'ciagle' | 'spod' | 'spodZnak'
const SK = 150 // px na cm
/** jedna powtórka taśmy: szerokość SZER, długość SKOK; dół płótna = krawędź, która wychodzi pierwsza */
const rysujTasme = (c: CanvasRenderingContext2D, r: Rodzaj) => {
  const W = SZER * SK
  const H = SKOK * SK
  c.fillStyle = r === 'ciagle' ? PAPIER : PODKLAD
  c.fillRect(0, 0, W, H)
  if (r === 'ciagle') return
  if (r === 'spod' || r === 'spodZnak') {
    c.fillStyle = 'rgba(150,120,60,.10)'
    for (let i = 0; i < 5; i++) c.fillRect(0, ((i + 0.5) / 5) * H, W, 3)
    if (r === 'spodZnak') {
      c.fillStyle = '#121212'
      c.fillRect(0, H * 0.5 - 0.35 * SK, W, 0.7 * SK)
    }
    return
  }
  const m = 0.2 * SK
  const g = 0.15 * SK // połowa przerwy na górze i na dole
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = PAPIER
  c.beginPath()
  c.roundRect(m, g, W - 2 * m, H - 2 * g, 0.16 * SK)
  c.fill()
  c.restore()
  if (r === 'puste') return
  c.fillStyle = '#15171A'
  c.textBaseline = 'alphabetic'
  const f = (w: number, s: number) => `${w} ${s * SK}px InterHC, Inter, Arial, sans-serif`
  if (r === 'kod') {
    kod(c, m + 0.6 * SK, 0.75 * SK, W - 2 * m - 1.2 * SK, 3.9 * SK)
  } else if (r === 'druk') {
    c.font = f(750, 0.92)
    c.fillText('PALETA 0417', m + 0.45 * SK, 1.32 * SK)
    c.font = f(500, 0.42)
    c.fillText('Magazyn A  ·  regał 12', m + 0.48 * SK, 1.96 * SK)
    c.font = f(750, 1.0)
    c.textAlign = 'right'
    c.fillText('A12', W - m - 0.45 * SK, 1.36 * SK)
    c.textAlign = 'left'
    c.fillRect(m + 0.45 * SK, 2.24 * SK, W - 2 * m - 0.9 * SK, 0.05 * SK)
    kod(c, m + 0.75 * SK, 2.56 * SK, W - 2 * m - 1.5 * SK, 1.72 * SK)
    c.font = f(500, 0.38)
    c.textAlign = 'center'
    c.fillText('0417 2231 0098', W / 2, 4.76 * SK)
    c.textAlign = 'left'
  } else {
    c.textAlign = 'center'
    c.font = f(800, 1.28)
    c.fillText('serwis-zebry.pl', W / 2, 2.1 * SK)
    kod(c, m + 0.75 * SK, 2.75 * SK, W - 2 * m - 1.5 * SK, 1.7 * SK)
    c.textAlign = 'left'
  }
}

// ───────────────────────── taśma barwiąca ─────────────────────────

/** zmarszczki biegną skosem: x − ZM_SKOS·q = stała (q = centymetr taśmy); powtarzają się co ZM_P */
export const ZM_SKOS = 0.5
export const ZM_P = 7.3
/** [położenie, szerokość fałdy, wysokość fałdy, pół grubości kreski na etykiecie] w cm */
export const ZM: [number, number, number, number][] = [
  [0.9, 0.27, 0.27, 0.03],
  [2.7, 0.19, 0.15, 0.018],
  [5.3, 0.33, 0.33, 0.036],
]
export const zmarszczka = (x: number, q: number) => {
  const u = x - ZM_SKOS * q
  let h = 0.09 * Math.sin(u * 1.9 + 0.6) + 0.05 * Math.sin(u * 3.1 - q * 0.35)
  for (const [c, w, a] of ZM) {
    const e = ((((u - c + ZM_P / 2) % ZM_P) + ZM_P) % ZM_P) - ZM_P / 2
    h += a * (Math.exp(-((e / w) ** 2)) - 0.42 * Math.exp(-(((e - 2.1 * w) / (1.5 * w)) ** 2)))
  }
  return h
}
export const WALEK: [number, number, number] = [2.7, 11.53, 17.1]
export const KAL_X = -3.3 // brzeg taśmy barwiącej przy kołnierzu trzpienia
export const KAL_SZER = 10.9 // szersza od etykiet
export const TRZ_T: [number, number] = [4.24, 21.1] // trzpień tylny: pełna rolka, [z, y]
export const TRZ_P: [number, number] = [11.1, 20.7] // trzpień przedni: nawijanie
const GILZA = 1.5
const GL_OS: [number, number] = [8.6, 12.75]
export type TorK = { L: number; druk: number; p: (s: number) => [number, number] }
const TORY = new Map<string, TorK>()
/** przednia część toru między głowicą a trzpieniem: w ZT220 i ZT230 drzwi schodzą niżej i głębiej, więc taśma idzie tuż przy osłonie głowicy */
const PRZOD_KALKI = {
  ZT231: { rg: [19.0, 21.85], dol: 19.5, li: [[19.62, 14.5, 0.7]] },
  ZT230: { rg: [19.3, 21.85], dol: 19.0, li: [[18.97, 14.6, 0.5]] },
  ZT220: { rg: [19.2, 21.85], dol: 19.0, li: [[18.95, 14.5, 0.12], [18.48, 14.98, 0.3]] },
} as const
/** tor taśmy barwiącej: rz = promień rolki, rn = promień nawiniętej, kat = uniesienie głowicy (rad). s = 0 zejście z rolki, L = wejście na gilzę */
export const torKalki = (rz: number, rn: number, kat = 0, wersja: Wersja = 'ZT231'): TorK => {
  const w = wersja === 'ZT220' || wersja === 'ZT230' ? wersja : 'ZT231'
  const kl = `${rz.toFixed(3)}|${rn.toFixed(3)}|${kat.toFixed(4)}|${w}`
  const w0 = TORY.get(kl)
  if (w0) return w0
  const obr = ([z, y]: [number, number]): [number, number] => {
    const a = z - GL_OS[0]
    const b = y - GL_OS[1]
    return [GL_OS[0] + a * Math.cos(kat) - b * Math.sin(kat), GL_OS[1] + b * Math.cos(kat) + a * Math.sin(kat)]
  }
  const styczna = (c: [number, number], r: number, p: [number, number], zn: number) => {
    const d = Math.hypot(p[0] - c[0], p[1] - c[1])
    return Math.atan2(p[1] - c[1], p[0] - c[0]) + zn * Math.acos(r / d)
  }
  const p1: [number, number] = [7.2, 12.62]
  const F = PRZOD_KALKI[w]
  const rg = obr([F.rg[0], F.rg[1]])
  const li = F.li.map(([z, y, r]): [number, number, number] => [...obr([z, y]), r]) // przed błyszczącą listwą głowicy
  const aZ = styczna(TRZ_T, rz, p1, -1)
  const aN = styczna(TRZ_P, rn, rg, 1)
  const naK = (c: [number, number], r: number, a: number): [number, number] => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]
  const P = zaokr([naK(TRZ_T, rz, aZ), [...p1, 0.8], [9.5, 12.14, 0.8], [17.0, 12.39, 0.6], [F.dol, (w === 'ZT231' ? 12.8 : 12.62) + 2 * kat, 0.55], ...li, [...rg, 1.7], naK(TRZ_P, rn, aN)], 12)
  const S = [0]
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const L = S[S.length - 1]
  let druk = 0
  P.forEach((q, i) => Math.abs(q[0] - 17) + (q[1] > 14 ? 99 : 0) < Math.abs(P[druk][0] - 17) + (P[druk][1] > 14 ? 99 : 0) && (druk = i))
  const t: TorK = {
    L,
    druk: S[druk],
    p: (s) => {
      if (s <= 0) return naK(TRZ_T, rz, aZ + s / rz)
      if (s >= L) return naK(TRZ_P, rn + 0.012 * ((s - L) / (2 * Math.PI * rn)), aN + (s - L) / rn)
      let a = 0
      let b = S.length - 1
      while (b - a > 1) {
        const m = (a + b) >> 1
        if (S[m] <= s) a = m
        else b = m
      }
      const f = (s - S[a]) / (S[b] - S[a] || 1)
      return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]
    },
  }
  if (TORY.size > 400) TORY.clear()
  TORY.set(kl, t)
  return t
}
/** czarna, błyszcząca folia taśmy barwiącej; h = odkształcenie w górę (cm) dla x w cm od brzegu i s wzdłuż toru */
export class Blona {
  g: THREE.Mesh
  mat = new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.36, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.14, side: THREE.DoubleSide, envMapIntensity: 1.5 })
  private geo = new THREE.BufferGeometry()
  private H: Float32Array
  constructor(private NS = 300, private NX = 72) {
    const n = (NS + 1) * (NX + 1)
    this.H = new Float32Array(n)
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    this.geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const I: number[] = []
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NX; j++) {
        const a = i * (NX + 1) + j
        I.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2)
      }
    this.geo.setIndex(I)
    this.g = new THREE.Mesh(this.geo, this.mat)
    this.g.castShadow = true // własny cień na fałdach dawał ząbki; na czerni i tak go nie widać
    this.g.frustumCulled = false
    this.g.visible = false
  }
  ustaw(s0: number, s1: number, pkt: (s: number) => [number, number], x0: number, szer: number, h?: (x: number, s: number) => number, bok?: (s: number) => number) {
    this.g.visible = s1 - s0 > 0.02
    if (!this.g.visible) return
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const { NS, NX, H } = this
    const M = NX + 1
    const dx = szer / NX
    // przekątne trójkątów biegną dokładnie wzdłuż fałd (skos ZM_SKOS), dzięki temu grzbiety są gładkie
    const ds = Math.max(dx / ZM_SKOS, (s1 - s0) / NS)
    const W = Math.min(NS, Math.ceil((s1 - s0) / ds - 1e-6))
    const gdzie = (i: number) => Math.min(s1, s0 + ds * i)
    this.geo.setDrawRange(0, W * NX * 6)
    if (h) for (let i = 0; i <= W; i++) for (let j = 0; j <= NX; j++) H[i * M + j] = h(j * dx, gdzie(i))
    for (let i = 0; i <= W; i++) {
      const s = gdzie(i)
      const [z, y] = pkt(s)
      const [za, ya] = pkt(s - 0.03)
      const [zb, yb] = pkt(s + 0.03)
      const d = Math.hypot(zb - za, yb - ya) || 1
      const nz = -(yb - ya) / d
      const ny = (zb - za) / d
      const b = bok ? bok(s) : 0
      const ia = Math.max(0, i - 1) * M
      const ib = Math.min(W, i + 1) * M
      const di = gdzie(Math.min(W, i + 1)) - gdzie(Math.max(0, i - 1)) || 1
      for (let j = 0; j <= NX; j++) {
        const k = i * M + j
        if (!h) {
          P.setXYZ(k, x0 + b + j * dx, y, z)
          N.setXYZ(k, 0, ny, nz)
          continue
        }
        const u = H[k]
        P.setXYZ(k, x0 + b + j * dx, y + ny * u, z + nz * u)
        // normalna wprost z nachylenia fałdy (gładkie odbicia niezależnie od siatki)
        const ja = Math.max(0, j - 1)
        const jb = Math.min(NX, j + 1)
        const hx = (H[i * M + jb] - H[i * M + ja]) / ((jb - ja) * dx)
        const hs = (H[ib + j] - H[ia + j]) / di
        const l = 1 / Math.sqrt(1 + hx * hx + hs * hs)
        N.setXYZ(k, -hx * l, (ny + hs * nz) * l, (nz - hs * ny) * l)
      }
    }
    P.needsUpdate = N.needsUpdate = true
  }
}

/** odcinek druku: od którego centymetra taśmy obowiązuje i jak mocny jest druk po lewej i prawej (0..1) */
export type Gestosc = { od: number; l: number; p: number }
const ODC = 5
export class Tasma {
  g = new THREE.Group()
  private gest = { value: Array.from({ length: ODC }, () => new THREE.Vector3(-1e6, 1, 1)) }
  private kr = { value: new THREE.Vector4(0, 0, 0, 1) } // moc trzech kresek, mnożnik grubości
  private krZ = { value: new THREE.Vector2(-1e6, 1e6) } // na jakim odcinku taśmy widać kreski
  private geo = new THREE.BufferGeometry()
  private matG: THREE.MeshStandardMaterial
  private matD: THREE.MeshStandardMaterial
  constructor(private teks: Record<Rodzaj, THREE.Texture>, private NS = 130, private NX = 8) {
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
    this.matG = new THREE.MeshStandardMaterial({ map: teks.puste, roughness: 0.62, side: THREE.FrontSide })
    this.matG.onBeforeCompile = (sh) => {
      sh.uniforms.uGest = this.gest
      sh.uniforms.uKr = this.kr
      sh.uniforms.uKrZ = this.krZ
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', `uniform vec3 uGest[${ODC}]; uniform vec4 uKr; uniform vec2 uKrZ;
          float szum(vec2 p){ return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
          void main() {`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float q = vMapUv.y * ${SKOK.toFixed(3)};
            vec2 lp = vec2(1.);
            for (int i = 0; i < ${ODC}; i++) lp = mix(lp, uGest[i].yz, smoothstep(uGest[i].x - .12, uGest[i].x + .12, q));
            float d = mix(lp.x, lp.y, lp.x < lp.y ? smoothstep(.16, .72, vMapUv.x) : smoothstep(.28, .84, vMapUv.x));
            if (d < .999) {
              float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
              float tusz = 1. - smoothstep(.02, .42, lum);
              float zr = szum(vec2(vMapUv.x * ${(SZER * 60).toFixed(1)}, q * 60.));
              float m = clamp(d + (zr - .5) * .5 * d * (1. - d) * 2., 0., 1.);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .96, .93), tusz * (1. - m));
            }
            // ślad po zmarszczkach taśmy barwiącej: na czerni jasna kreska, na bieli szara
            if (uKr.x + uKr.y + uKr.z > .003) {
              float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
              float u = vMapUv.x * ${SZER.toFixed(2)} - ${ZM_SKOS.toFixed(3)} * q;
              float kre = 0.;
              ${ZM.map(([c, , , g], i) => `{ float e = abs(mod(u - ${c.toFixed(3)} + ${(ZM_P / 2).toFixed(3)}, ${ZM_P.toFixed(3)}) - ${(ZM_P / 2).toFixed(3)});
                float gr = ${g.toFixed(4)} * uKr.w * (.7 + .5 * sin(q * 1.7 + ${i}.)); float pf = fwidth(u) * .7;
                kre = max(kre, uKr.${'xyz'[i]} * min(1., gr / pf) * (1. - smoothstep(gr, gr + pf, e))); }`).join('\n              ')}
              kre *= smoothstep(uKrZ.x - .02, uKrZ.x + .02, q) * (1. - smoothstep(uKrZ.y - .02, uKrZ.y + .02, q));
              float tusz = 1. - smoothstep(.05, .5, lum);
              float bialy = smoothstep(.78, .9, lum);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .93, .91), kre * tusz);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .21, .23), .8 * kre * bialy);
            } }`)
    }
    this.matD = new THREE.MeshStandardMaterial({ map: teks.spod, roughness: 0.6, side: THREE.BackSide })
    for (const m of [this.matG, this.matD]) {
      const s = new THREE.Mesh(this.geo, m)
      s.castShadow = s.receiveShadow = true
      s.frustumCulled = false
      this.g.add(s)
    }
    this.g.visible = false
  }
  /** bez argumentów = pełny, równy druk */
  gestosc(...o: Gestosc[]) {
    for (let i = 0; i < ODC; i++) {
      const g = o[i]
      if (g) this.gest.value[i].set(g.od, g.l, g.p)
      else this.gest.value[i].set(i ? 1e6 : -1e6, 1, 1)
    }
  }
  /** kreski po zmarszczkach: moc każdej z trzech 0..1, mnożnik grubości, odcinek taśmy (cm) */
  kreski(moc: number | [number, number, number] = 0, grub = 1, od = -1e6, doo = 1e6) {
    const m = typeof moc === 'number' ? [moc, moc, moc] : moc
    this.kr.value.set(m[0], m[1], m[2], grub)
    this.krZ.value.set(od, doo)
  }
  barwa(k: number, e = 0) {
    for (const m of [this.matG, this.matD]) {
      m.color.setScalar(k)
      m.emissive.setScalar(e)
      m.emissiveMap = e > 0 ? m.map : null
    }
  }
  /** s0..s1 = odcinek toru, pkt = kształt, x0 = lewa krawędź, posuw = ile cm taśmy już przeszło, fala = wybrzuszenie w górę (x 0..1, s) */
  ustaw(s0: number, s1: number, pkt: (s: number) => [number, number], x0f: number | ((s: number) => number), posuw: number, gora: Rodzaj = 'puste', o: { szer?: number; fala?: (x: number, s: number) => number; spod?: Rodzaj; skret?: (s: number) => number } = {}) {
    this.g.visible = s1 - s0 > 0.02
    if (!this.g.visible) return
    const { szer = SZER, fala, spod = 'spod', skret } = o
    if (this.matG.map !== this.teks[gora]) this.matG.map = this.teks[gora]
    if (this.matD.map !== this.teks[spod]) this.matD.map = this.teks[spod]
    const P = this.geo.attributes.position as THREE.BufferAttribute
    const N = this.geo.attributes.normal as THREE.BufferAttribute
    const U = this.geo.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i <= this.NS; i++) {
      const s = s0 + ((s1 - s0) * i) / this.NS
      const [z, y] = pkt(s)
      const [za, ya] = pkt(s - 0.03)
      const [zb, yb] = pkt(s + 0.03)
      const d = Math.hypot(zb - za, yb - ya) || 1
      const nz = -(yb - ya) / d
      const ny = (zb - za) / d
      const q = skret ? skret(s) : 0
      const x0 = typeof x0f === 'number' ? x0f : x0f(s)
      for (let j = 0; j <= this.NX; j++) {
        const f = j / this.NX
        const k = i * (this.NX + 1) + j
        const h = fala ? fala(f, s) : 0
        if (skret) {
          const w = (f - 0.5) * szer
          P.setXYZ(k, x0 + szer / 2 + w * Math.cos(q), y + ny * (h + w * Math.sin(q)), z + nz * (h + w * Math.sin(q)))
          N.setXYZ(k, -Math.sin(q), ny * Math.cos(q), nz * Math.cos(q))
        } else {
          P.setXYZ(k, x0 + f * szer, y + ny * h, z + nz * h)
          N.setXYZ(k, 0, ny, nz)
        }
        U.setXY(k, f, (posuw - s) / SKOK)
      }
    }
    P.needsUpdate = U.needsUpdate = N.needsUpdate = true
    if (fala) this.geo.computeVertexNormals()
  }
}

// ───────────────────────── model ─────────────────────────

export type Obrazy = { zebra: HTMLImageElement; zebraDawna?: HTMLImageElement }
export type Wersja = 'ZT231' | 'ZT111' | 'ZT230' | 'ZT220'
export type Czesc = 'kolumna' | 'lewa' | 'drzwi' | 'przod' | 'spod' | 'tyl' | 'sciana'
const IKONY = ['status', 'pause', 'data', 'supplies', 'network'] as const
export type Ikona = (typeof IKONY)[number]

export class Drukarka {
  g = new THREE.Group()
  czesci: Record<Czesc, THREE.Group>
  drzwiDol = new THREE.Group() // dolna klapka na zawiasie
  glowica = new THREE.Group()
  dzwignia = new THREE.Group()
  czujnik = new THREE.Group()
  prowadnica = new THREE.Group()
  rolka = new THREE.Group()
  wieszak = new THREE.Group()
  kalka = new THREE.Group()
  blona: Blona // taśma barwiąca na torze
  arkusz: Blona // luźny odcinek taśmy do zbliżeń
  rolkaK = new THREE.Group() // pełna rolka taśmy barwiącej
  gilza = new THREE.Group() // pusta gilza i to, co się na nią nawinęło
  private zwoje: THREE.Group[] = []
  koncowki: THREE.Group[] = [] // wysuwane końcówki trzpieni: tylny, przedni
  /** płyty za ścianką; widoczne tylko razem z obudową */
  elektronika = new THREE.Group()
  mech = new THREE.Group() // rama, wałek, listwa, napinacz
  napinacz = new THREE.Group()
  walek = new THREE.Group() // gumowy wałek dociskowy, początek układu w połowie jego długości
  przyciski: THREE.Mesh[] = []
  tasma: Tasma // pusta, do głowicy
  wydruk: Tasma // za głowicą
  tasmy: Tasma[] = [] // cztery wstęgi do pokazania rodzajów etykiet
  rurka = new THREE.Group()
  pokretla: THREE.Group[] = [] // docisk głowicy: wewnętrzne, zewnętrzne
  patyczek = new THREE.Group() // czubek z waty = początek układu
  private skale: { g: THREE.Group; n: { m: THREE.Mesh; v: number; b: number }[]; wsk: THREE.Mesh }[] = []
  private slupki: THREE.InstancedMesh
  private rysy: THREE.MeshStandardMaterial
  private osad: THREE.Mesh[] = []
  private glinaMat: { m: THREE.MeshStandardMaterial; k: THREE.Color; r: number }[] = []
  napis: THREE.Mesh[] = [] // wielkie słowa stojące za drukarką
  private hasla = new Map<string, { m: THREE.Mesh; w: number; h: number; dy: number; szer: number }>() // słowa o dowolnej treści
  poZeruj: (() => void)[] = [] // co jeszcze wyzerować przed klatką (dodatki)
  op!: Opcje // gilotyna, odklejanie, RFID, monitor (opcje.ts)
  dod!: Dodatki // tył ze złączami, kable, gniazdko, router (dodatki.ts)
  /** materiały obudowy dla części dokładanych w dodatki.ts */
  mat!: Record<'jasny' | 'grafit' | 'panel' | 'czarny' | 'sczern' | 'ramaM' | 'szaryM' | 'zloty', THREE.MeshPhysicalMaterial> & Record<'guma' | 'metal' | 'stal', THREE.MeshStandardMaterial>
  planszeEk: THREE.Mesh[] = [] // ekrany wyjęte z drukarki
  kola: { g: THREE.Group; tlo: THREE.MeshBasicMaterial; ik: THREE.MeshBasicMaterial; nz: THREE.MeshBasicMaterial; nm: THREE.Mesh }[] = [] // pięć diod panelu jako wielkie koła za drukarką
  ekran!: THREE.Mesh
  private ekMat!: THREE.MeshBasicMaterial
  private diody = {} as Record<Ikona, THREE.MeshBasicMaterial>
  private swDiody: Partial<Record<Ikona, THREE.PointLight>> = {}
  private ekrTeks = new Map<string, THREE.CanvasTexture>()
  private wiazka: { rdzen: THREE.Mesh; otoka: THREE.Mesh; mR: THREE.MeshBasicMaterial; mO: THREE.MeshBasicMaterial; odb: THREE.MeshBasicMaterial; nad: THREE.MeshBasicMaterial; plama: THREE.Mesh; mP: THREE.MeshBasicMaterial; sw: THREE.PointLight }
  private kurz: THREE.InstancedMesh
  private ziarna: { p: THREE.Vector3; r: THREE.Euler; s: THREE.Vector3; f: number; osiadly: boolean }[] = []
  private rolkaMat: THREE.MeshStandardMaterial[] = []
  private pas = { value: 1 } // ZT111: jasny pas nad frontem
  readonly biale: THREE.MeshPhysicalMaterial
  readonly teks: Record<Rodzaj, THREE.CanvasTexture>

  /** oś zawiasu drzwi */
  private zaw = new THREE.Vector3(0.05, 27.45, 0)

  constructor(obrazy: Obrazy, readonly wersja: Wersja = 'ZT231') {
    const z111 = wersja === 'ZT111'
    const z220 = wersja === 'ZT220'
    const z200 = z220 || wersja === 'ZT230' // starsza seria ZT200: własna obudowa (obudowa200.ts), ten sam środek
    const plast = (kolor: string, r = 0.5, cc = 0.1) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: r, clearcoat: cc, clearcoatRoughness: 0.5, side: THREE.DoubleSide })
    const jasny = plast(z111 ? '#1F2023' : z220 ? '#28292C' : z200 ? '#CBCCCD' : '#C6CAC9', z111 ? 0.55 : z220 ? 0.64 : 0.5, z111 ? 0.1 : z220 ? 0.05 : 0.18)
    this.biale = jasny
    const grafit = plast(z111 ? '#2D2E32' : z200 ? '#28292C' : '#3F4144', z200 ? 0.64 : 0.62, z200 ? 0.05 : 0.06)
    const panel = plast('#222427', 0.5, 0.1)
    const czarny = plast('#131416', 0.5, 0.15)
    const sczern = plast('#34373B', 0.7, 0)
    const ramaM = plast('#2F3236', 0.55, 0.08)
    const szaryM = plast('#6E7378', 0.5, 0.12)
    const zloty = plast('#F3B21A', 0.45, 0.25)
    const guma = new THREE.MeshStandardMaterial({ color: '#1B1C1E', roughness: 0.78 })
    this.glinaMat = [jasny, grafit, panel, czarny, sczern, ramaM, szaryM, guma].map((m) => ({ m, k: m.color.clone(), r: m.roughness }))
    const metal = new THREE.MeshStandardMaterial({ color: '#F1F4F5', metalness: 0.9, roughness: 0.22, envMapIntensity: 2.1 })
    const stal = new THREE.MeshStandardMaterial({ color: '#B4BABF', metalness: 0.85, roughness: 0.34, envMapIntensity: 1.5 })
    this.mat = { jasny, grafit, panel, czarny, sczern, ramaM, szaryM, zloty, guma, metal, stal }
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
    const Z0 = -12.5
    const Z1 = 18.7
    const R = 1.0
    // ZT111: zaokrąglona krawędź nad całym frontem jest jasnoszara (dwa pasy: wyżej ciemniejszy, niżej jaśniejszy),
    // na rogach zawija się w dół i gaśnie. Liczone w shaderze, żeby brzeg pasa był ostry.
    const front = (g: THREE.BufferGeometry, rodzic: THREE.Object3D) => {
      if (!z111) return siatka(g, grafit, rodzic)
      const m = grafit.clone()
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uPas = this.pas
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vMod;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMod = position;')
        sh.fragmentShader = sh.fragmentShader
          .replace('void main() {', 'varying vec3 vMod;\nuniform float uPas;\nvoid main() {')
          .replace('#include <map_fragment>', `#include <map_fragment>
            if (vMod.z > ${(Z1 + 0.3).toFixed(2)}) {
              vec2 q = vec2(max(max(0., -11.35 - vMod.x), .6 * max(0., vMod.x - 11.05)), max(0., vMod.y - 26.12));
              float r = length(q);
              float w = fwidth(r) + .004;
              float pas = smoothstep(.6 - w, .6 + w, r) * smoothstep(25.5, 26.5, vMod.y);
              float gora = smoothstep(.98 - w, .98 + w, r);
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.34, .35, .355), vec3(.17, .178, .19), gora), pas * uPas);
            }`)
      }
      this.glinaMat.push({ m, k: m.color.clone(), r: m.roughness })
      return siatka(g, m, rodzic)
    }

    // ── kolumna z panelem sterowania
    if (!z200) front(czolo({ x: [X0, -4.64], y: [1.3, 27.4], r: [z111 ? 0.55 : R, 0.12, 0.3, 0.75],
        // pod ekranem kieszeń (przód jest wypukły, a tafla płaska); jej brzegi chowają się pod ramką
        z: (x, y) => zP(y) - (z111 ? 0 : 0.4) * gladko(-11.5, -11.32, x) * gladko(-5.15, -5.33, x) * gladko(13.65, 13.9, y) * gladko(24.55, 24.3, y),
        tyl: Z1, nx: 70, ny: 120, kat: z111 ? 1 : 0.42 }), kolumna)
    const plytka = (y0: number, y1: number, h: number, mat: THREE.Material, x0 = -11.6, x1 = -5.05, r = 0.12) => siatka(czolo({ x: [x0, x1], y: [y0, y1], r: [r, r, r, r], z: (_x, y) => zP(y) + h, tyl: 18.8, ny: 14 }), mat, kolumna)
    this.ekMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
    if (!z111 && !z200) {
      plytka(24.95, 26.55, 0.16, panel)
      // ramka ekranu z czterech listew, w środku cofnięta tafla
      plytka(24.2, 24.75, 0.2, panel)
      plytka(13.35, 14.0, 0.2, panel)
      plytka(13.9, 24.35, 0.2, panel, -11.6, -11.28)
      plytka(13.9, 24.35, 0.2, panel, -5.37, -5.05)
      plytka(5.35, 13.1, 0.16, panel)
      const yA = 13.95
      const yB = 24.25
      const zA = zP(yA) + 0.02
      const zB = zP(yB) + 0.02
      const h = Math.hypot(yB - yA, zB - zA)
      const tafla = siatka(new THREE.PlaneGeometry(6.0, h), czarny, kolumna, false)
      tafla.position.set(-8.325, (yA + yB) / 2, (zA + zB) / 2)
      tafla.rotation.x = Math.atan2(zB - zA, yB - yA)
      this.ekran = new THREE.Mesh(new THREE.PlaneGeometry(5.82, 9.7), this.ekMat)
      this.ekran.position.copy(tafla.position).add(new THREE.Vector3(0, 0, 0.02))
      this.ekran.rotation.copy(tafla.rotation)
      kolumna.add(this.ekran)
      // szkło: tylko odbicie
      const szklo = new THREE.Mesh(new THREE.PlaneGeometry(6.0, h), new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.12, transparent: true, opacity: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false }))
      szklo.position.copy(tafla.position).add(new THREE.Vector3(0, 0, 0.05))
      szklo.rotation.copy(tafla.rotation)
      kolumna.add(szklo)
    }
    // nadruk na panelu
    const nadruk = (x0: number, x1: number, y0: number, y1: number, h: number, rys: (c: CanvasRenderingContext2D, w: number, hh: number) => void, mat?: THREE.Material, sk = 160) => {
      const k = plotno(Math.round((x1 - x0) * sk), Math.round((y1 - y0) * sk))
      const c = k.getContext('2d')!
      c.scale(sk, sk)
      rys(c, x1 - x0, y1 - y0)
      const t = tekstura(k)
      const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 14)
      const p = g.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) + (y0 + y1) / 2
        p.setXYZ(i, p.getX(i) + (x0 + x1) / 2, y, zP(y) + h)
      }
      g.computeVertexNormals()
      const m = (mat as THREE.MeshStandardMaterial) ?? new THREE.MeshStandardMaterial({ roughness: 0.55 })
      m.map = t
      m.transparent = true
      m.polygonOffset = true
      m.polygonOffsetFactor = -2
      m.depthWrite = false
      const s = new THREE.Mesh(g, m)
      s.receiveShadow = true
      kolumna.add(s)
      return s
    }
    const IX = z111 ? [-10.78, -9.58, -8.4, -7.23, -5.92] : [-10.81, -9.6, -8.42, -7.2, -5.82]
    const IY = z111 ? 25.63 : 25.93
    const ikona = (c: CanvasRenderingContext2D, n: Ikona, x: number, y: number, s: number, kol: string) => {
      c.save()
      c.translate(x, y)
      c.scale(s, s)
      c.fillStyle = c.strokeStyle = kol
      c.lineWidth = 0.09
      if (n === 'status') {
        c.beginPath()
        c.roundRect(-0.47, -0.47, 0.94, 0.94, 0.16)
        c.stroke()
        c.beginPath()
        c.moveTo(0, -0.34)
        c.lineTo(0.34, 0)
        c.lineTo(0, 0.34)
        c.lineTo(-0.34, 0)
        c.fill()
      }
      if (n === 'pause') {
        c.beginPath()
        c.roundRect(-0.42, -0.47, 0.29, 0.94, 0.05)
        c.roundRect(0.13, -0.47, 0.29, 0.94, 0.05)
        c.fill()
      }
      if (n === 'data') {
        c.beginPath()
        c.roundRect(-0.54, -0.3, 1.02, 0.76, 0.1)
        c.stroke()
        c.beginPath()
        c.moveTo(-0.54, -0.3)
        c.lineTo(-0.46, -0.45)
        c.lineTo(-0.12, -0.45)
        c.lineTo(-0.05, -0.3)
        c.stroke()
        c.beginPath()
        c.moveTo(-0.14, 0.22)
        c.lineTo(-0.14, -0.2)
        c.lineTo(0.0, -0.06)
        c.lineTo(0.38, -0.5)
        c.lineTo(0.54, -0.36)
        c.lineTo(0.14, 0.08)
        c.lineTo(0.28, 0.22)
        c.fill()
      }
      if (n === 'supplies') {
        c.beginPath()
        c.arc(-0.3, 0.14, 0.31, 0, 7)
        c.stroke()
        c.beginPath()
        c.arc(-0.3, 0.14, 0.14, 0, 7)
        c.fill()
        c.beginPath()
        c.moveTo(-0.42, -0.26)
        c.bezierCurveTo(-0.2, -0.62, 0.12, -0.56, 0.2, -0.28)
        c.bezierCurveTo(0.26, -0.06, 0.4, -0.04, 0.68, -0.06)
        c.lineTo(0.44, 0.46)
        c.lineTo(0.02, 0.46)
        c.bezierCurveTo(0.22, 0.1, 0.06, -0.3, -0.42, -0.26)
        c.fill()
        c.globalCompositeOperation = 'destination-out'
        c.lineWidth = 0.05
        for (const d of [0, 0.12, 0.24]) {
          c.beginPath()
          c.moveTo(0.22 + d, 0.4)
          c.lineTo(0.36 + d, 0.06)
          c.stroke()
        }
      }
      if (n === 'network') {
        c.beginPath()
        c.roundRect(-0.17, -0.5, 0.34, 0.34, 0.06)
        c.roundRect(-0.5, 0.14, 0.34, 0.34, 0.06)
        c.roundRect(0.16, 0.14, 0.34, 0.34, 0.06)
        c.rect(-0.04, -0.2, 0.08, 0.2)
        c.rect(-0.37, -0.02, 0.74, 0.08)
        c.rect(-0.37, -0.02, 0.08, 0.2)
        c.rect(0.29, -0.02, 0.08, 0.2)
        c.fill()
      }
      c.restore()
    }
    const logoZebry = plotno(446, 112)
    {
      const q = logoZebry.getContext('2d')!
      q.drawImage(obrazy.zebra, 283, 90, 446, 112, 0, 0, 446, 112)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = '#DFE2E3'
      q.fillRect(0, 0, 446, 112)
    }
    const PRZ = z111 ? [-10.48, -8.44, -6.42] : [-10.32, -8.32, -6.32]
    if (z111) {
      // ZT111: jedna ciemna nakładka z pięcioma diodami i trzema przyciskami; położenia zmierzone na zdjęciu frontu
      const px = (x: number) => x + 11.77
      const py = (y: number) => 26.45 - y
      nadruk(-11.77, -5.02, 18.88, 26.45, 0.055, (c) => {
        const T = '600 1px InterHC, Inter, Arial, sans-serif'
        const tlo = c.createLinearGradient(0, 0, 0, 7.57)
        tlo.addColorStop(0, '#08090A')
        tlo.addColorStop(1, '#0E0F11')
        c.fillStyle = tlo
        c.beginPath()
        c.roundRect(0.01, 0.01, 6.73, 7.55, 0.2)
        c.fill()
        const pole = c.createLinearGradient(0, py(23.77), 0, py(20.38))
        pole.addColorStop(0, '#1E2026')
        pole.addColorStop(1, '#252830')
        c.fillStyle = pole
        c.beginPath()
        c.roundRect(px(-11.49), py(23.77), 6.13, 3.39, 0.1)
        c.fill()
        c.textAlign = 'center'
        c.fillStyle = '#D3D5D6'
        const napis = (n: string, x: number, y: number, h: number, w: number) => {
          c.font = T.replace('1px', `${h}px`)
          c.fillText(n, px(x), py(y), w)
        }
        ;([['STATUS', 0.92], ['PAUSE', 0.78], ['DATA', 0.62], ['SUPPLIES', 1.14], ['NETWORK', 1.2]] as [string, number][]).forEach(([n, w], i) => napis(n, IX[i], 24.97, 0.29, w))
        // ciemne szczeliny wokół przycisków
        for (const x of PRZ) {
          c.fillStyle = '#050506'
          c.beginPath()
          c.roundRect(px(x) - 0.79, py(22.6) - 0.56, 1.58, 1.12, 0.2)
          c.fill()
        }
        c.fillStyle = c.strokeStyle = '#D9DBDC'
        napis('PAUSE', PRZ[0], 20.71, 0.355, 0.97)
        napis('FEED', PRZ[1], 20.71, 0.355, 0.77)
        napis('CANCEL', PRZ[2], 20.71, 0.355, 1.19)
        c.beginPath()
        c.roundRect(px(PRZ[0]) - 0.215, py(21.55) - 0.23, 0.16, 0.46, 0.03)
        c.roundRect(px(PRZ[0]) + 0.055, py(21.55) - 0.23, 0.16, 0.46, 0.03)
        c.fill()
        c.lineWidth = 0.12
        c.beginPath()
        c.moveTo(px(PRZ[2]) - 0.17, py(21.55) - 0.17)
        c.lineTo(px(PRZ[2]) + 0.17, py(21.55) + 0.17)
        c.moveTo(px(PRZ[2]) + 0.17, py(21.55) - 0.17)
        c.lineTo(px(PRZ[2]) - 0.17, py(21.55) + 0.17)
        c.stroke()
        // FEED: rolka, z której schodzi taśma, dwie rolki dociskowe i strzałka
        {
          const x = px(PRZ[1]) - 0.21
          const y = py(21.55)
          c.lineWidth = 0.1
          c.beginPath()
          c.arc(x, y, 0.155, 0, 7)
          c.stroke()
          c.lineWidth = 0.035
          for (let i = 0; i < 4; i++) {
            const a = (Math.PI / 2) * i
            c.beginPath()
            c.moveTo(x + 0.06 * Math.cos(a), y + 0.06 * Math.sin(a))
            c.lineTo(x + 0.12 * Math.cos(a), y + 0.12 * Math.sin(a))
            c.stroke()
          }
          c.lineWidth = 0.075
          c.beginPath()
          c.moveTo(x, y - 0.18)
          c.bezierCurveTo(x + 0.2, y - 0.19, x + 0.22, y - 0.01, x + 0.4, y)
          c.lineTo(x + 0.5, y)
          c.stroke()
          c.beginPath()
          c.moveTo(x + 0.47, y - 0.1)
          c.lineTo(x + 0.63, y)
          c.lineTo(x + 0.47, y + 0.1)
          c.fill()
          for (const d of [-0.165, 0.165]) {
            c.beginPath()
            c.arc(x + 0.38, y + d, 0.062, 0, 7)
            c.fill()
          }
        }
        c.drawImage(logoZebry, px(-10.19), py(19.92), 2.19, 0.55)
        c.textAlign = 'left'
        c.font = '500 0.42px InterHC, Inter, Arial, sans-serif'
        c.fillText('ZT111', px(-7.84), py(19.57), 1.16)
      }, new THREE.MeshStandardMaterial({ roughness: 0.72, envMapIntensity: 0.5 }), 400)
    } else if (!z200) {
      nadruk(-11.6, -5.05, 24.95, 26.55, 0.175, (c) => {
        c.fillStyle = '#C9CCCE'
        c.textAlign = 'center'
        c.font = '600 0.235px InterHC, Inter, Arial, sans-serif'
        ;['STATUS', 'PAUSE', 'DATA', 'SUPPLIES', 'NETWORK'].forEach((n, i) => c.fillText(n, IX[i] + 11.6, 1.32))
        IKONY.forEach((n, i) => ikona(c, n, IX[i] + 11.6, 0.62, 0.62, '#3A3D40'))
      })
      nadruk(-11.6, -5.05, 5.35, 13.1, 0.175, (c) => {
        c.fillStyle = '#46494D'
        c.beginPath()
        c.roundRect(0.22, 0.2, 6.11, 3.95, 0.16)
        c.fill()
        c.fillStyle = '#E4E6E7'
        c.textAlign = 'center'
        c.font = '600 0.36px InterHC, Inter, Arial, sans-serif'
        ;['PAUSE', 'FEED', 'CANCEL'].forEach((n, i) => c.fillText(n, 1.28 + i * 2.0, 3.62))
        ikona(c, 'pause', 1.28, 2.62, 0.52, '#E4E6E7')
        // podawanie: krążek i strzałka
        c.lineWidth = 0.1
        c.strokeStyle = '#E4E6E7'
        c.beginPath()
        c.arc(3.1, 2.62, 0.2, 0, 7)
        c.stroke()
        c.beginPath()
        c.moveTo(3.1, 2.4)
        c.lineTo(3.36, 2.4)
        c.moveTo(3.4, 2.62)
        c.lineTo(3.66, 2.62)
        c.stroke()
        c.beginPath()
        c.moveTo(3.6, 2.46)
        c.lineTo(3.8, 2.62)
        c.lineTo(3.6, 2.78)
        c.fill()
        c.lineWidth = 0.13
        c.beginPath()
        c.moveTo(5.1, 2.42)
        c.lineTo(5.46, 2.82)
        c.moveTo(5.46, 2.42)
        c.lineTo(5.1, 2.82)
        c.stroke()
        c.drawImage(logoZebry, 1.42, 5.82, 2.55, 0.64)
        c.textAlign = 'left'
        c.font = '500 0.52px InterHC, Inter, Arial, sans-serif'
        c.fillText('ZT231', 4.06, 6.2)
      })
    }
    if (z200) {
      const o = obudowa200({ w: wersja as 'ZT220' | 'ZT230', obrazy, czesci: this.czesci, drzwiDol: this.drzwiDol, ekMat: this.ekMat, logoZebry, mat: { jasny, grafit, panel, czarny, szaryM, stal, metal, guma, blacha: new THREE.MeshStandardMaterial({ color: '#C8CDD0', metalness: 0.78, roughness: 0.36, envMapIntensity: 1.25, side: THREE.DoubleSide }) } })
      if (o.ekran) this.ekran = o.ekran
      this.diody = o.diody
      for (const [n, sw] of o.sw) this.swDiody[n] = sw
      this.przyciski = o.przyciski
      this.zaw.copy(o.ZAW)
    } else {
      IKONY.forEach((n, i) => {
        this.diody[n] = new THREE.MeshBasicMaterial({ color: '#000', opacity: 0, toneMapped: false })
        nadruk(IX[i] - 0.5, IX[i] + 0.5, IY - 0.52, IY + 0.52, z111 ? 0.07 : 0.19, (c) => ikona(c, n, 0.5, 0.52, z111 ? 0.5 : 0.64, '#FFFFFF'), this.diody[n], z111 ? 420 : 160).renderOrder = 2 // nad szarym nadrukiem
      })
      for (const [n, i] of [['status', 0], ['supplies', 3], ['pause', 1]] as [Ikona, number][]) {
        const sw = new THREE.PointLight('#fff', 0, 5, 2)
        sw.position.set(IX[i], IY, zP(IY) + 0.8)
        kolumna.add(sw)
        this.swDiody[n] = sw
      }
      for (let i = 0; i < 3; i++) {
        const b = siatka(new RoundedBoxGeometry(1.42, z111 ? 0.96 : 1.02, 0.5, 4, 0.16), czarny, kolumna)
        const y = z111 ? 22.6 : 11.95
        b.position.set(PRZ[i], y, zP(y) + (z111 ? 0.04 : 0.2))
        b.userData.z = b.position.z
        this.przyciski.push(b)
      }

      // ── lewy bok z połową wierzchu (jeden arkusz blachy)
      const arkusz = (zn: 1 | -1, xs: number, yd: number, z0 = Z0 + 0.03, z1 = Z1 - 0.03) => {
        const s = new THREE.Shape()
        const X = X1
        const g = 0.16
        s.moveTo(X, yd)
        s.lineTo(X, 27.4 - R)
        s.absarc(X - R, 27.4 - R, R, 0, Math.PI / 2, false)
        s.lineTo(xs, 27.4)
        s.lineTo(xs, 27.4 - g)
        s.lineTo(X - R, 27.4 - g)
        s.absarc(X - R, 27.4 - R, R - g, Math.PI / 2, 0, true)
        s.lineTo(X - g, yd)
        const e = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 })
        e.translate(0, 0, z0)
        if (zn < 0) {
          e.scale(-1, 1, 1)
          const n = e.index ? e : e
          const p = n.attributes.position as THREE.BufferAttribute
          for (let i = 0; i < p.count; i += 3) {
            const v = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]
            p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2))
            p.setXYZ(i + 2, v[0], v[1], v[2])
          }
        }
        return wygladz(e, 0.4)
      }
      siatka(arkusz(-1, 0.0, 1.3), jasny, lewa)
      siatka(arkusz(-1, 0.12 - PASEK_X, 1.3, TYL_PASKA, Z0 + 0.03), jasny, lewa) // ten sam arkusz sięga paska ze złączami
      if (z111) siatka(new THREE.BoxGeometry(0.02, 0.05, Z1 - Z0 - 0.1), czarny, lewa, false).position.set(X0 - 0.004, 26.25, (Z0 + Z1) / 2)
      for (const z of [16.6, 6.2, -2.4, -10.8]) {
        const s = siatka(walec(0.34, -0.14, 0.06, 0, 0, 20, 0.04), stal, lewa)
        s.position.set(X0 - 0.06, 2.3, z)
      }

      // ── drzwi: górna część obraca się wokół zawiasu na wierzchu, dolna klapka składa się pod kątem prostym
      const ZAW = this.zaw
      drzwi.position.copy(ZAW)
      const dr = new THREE.Group()
      dr.position.copy(ZAW).multiplyScalar(-1)
      drzwi.add(dr)
      const YS = 14.0
      siatka(arkusz(1, 0.1, 27.4 - R), jasny, dr)
      const okno = prostokat(-8.9, 16.4, 15.4, 23.9, 1.3)
      siatka(boczna([[Z0 + 0.03, YS + 0.05], [Z1 - 0.03, YS + 0.05], [Z1 - 0.03, 27.4 - R], [Z0 + 0.03, 27.4 - R]], X1 - 0.16, X1, 0, [okno]), jasny, dr)
      const ramka = new THREE.MeshPhysicalMaterial({ color: '#B9C1C5', roughness: 0.18, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide })
      siatka(boczna(prostokat(-9.25, 16.05, 15.75, 24.25, 1.6), X1 - 0.06, X1 + 0.14, 0.06, [prostokat(-8.5, 16.8, 15.0, 23.5, 1.0)]), ramka, dr, false)
      const szyba = new THREE.Mesh(boczna(prostokat(-8.9, 16.4, 15.4, 23.9, 1.3), X1 - 0.05, X1 + 0.0, 0), new THREE.MeshPhysicalMaterial({ color: '#4A5156', roughness: 0.06, transparent: true, opacity: 0.4, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false, side: THREE.DoubleSide }))
      dr.add(szyba)
      // przód drzwi: płaszczyzna, pod nią skos w głąb nad wylotem etykiet
      const YC = z111 ? 18.96 : 18.7
      const zagl = (x: number, y: number) => {
        // skos kończy się przed prawym policzkiem; załamanie skręca tam łukiem w dół
        const d = YC - y - 0.9 * gladko(9.2, 10.5, x) ** 2
        const m = 0.07
        return 0.5 * m * Math.log(1 + Math.exp(Math.max(-30, Math.min(30, d / m)))) * gladko(10.65, 9.75, x)
      }
      front(czolo({ x: [-4.54, X1], y: [15.1, 27.4], r: [0.1, R, 0.1, 0.75], z: (x, y) => zP(y) - zagl(x, y), tyl: Z1, nx: 130, ny: 110, kat: 1 }), dr)
      siatka(czolo({ x: [10.95, X1], y: [YS + 0.05, 15.12], r: [0.05, R, 0.08, 0.001], z: (_x, y) => zP(y), tyl: Z1 }), grafit, dr)
      // wytłoczona głowa zebry: cienki relief z maski
      {
        const k = plotno(400, 452)
        const q = k.getContext('2d')!
        const rel = (dx: number, dy: number, kol: string) => {
          const t = plotno(191, 216)
          const z = t.getContext('2d')!
          z.drawImage(obrazy.zebra, 72, 44, 191, 216, 0, 0, 191, 216)
          z.globalCompositeOperation = 'source-in'
          z.fillStyle = kol
          z.fillRect(0, 0, 191, 216)
          q.drawImage(t, 8 + dx, 8 + dy, 382, 432)
        }
        rel(-3, -4, z111 ? '#4B4D53' : '#6D7176')
        rel(4, 5, z111 ? '#08080A' : '#25272A')
        rel(0, 0, z111 ? '#151618' : '#4B4E52')
        const m = new THREE.Mesh(new THREE.PlaneGeometry(z111 ? 1.95 : 1.75, z111 ? 2.2 : 1.98), new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
        m.position.set(3.3, 22.9, zP(22.9) + 0.02)
        m.rotation.x = -Math.atan2(zP(22) - zP(24), 2)
        m.receiveShadow = true
        dr.add(m)
      }
      siatka(czolo({ x: [0.1, X1], y: [YS + 0.05, 27.4], r: [0.05, R, 0.1, 1.1], z: (_x, y) => zT(y), tyl: Z0, zn: -1 }), grafit, dr)
      const zawiasy = (rodzic: THREE.Object3D) => {
        for (const [a, b] of [
          [10.9, 16.0],
          [-9.8, -4.7],
        ]) {
          const walek = (r: number, z0: number, z1: number, m: THREE.Material) => {
            const g = new THREE.CylinderGeometry(r, r, z1 - z0, 40)
            g.rotateX(Math.PI / 2)
            siatka(g, m, rodzic).position.set(0.05, z111 ? 27.5 : 27.46, (z0 + z1) / 2)
          }
          if (!z111) walek(0.2, a, b, jasny)
          else {
            // krótki, gruby zawias: ciemna tuleja, dwie stalowe obrączki i stalowe czoło
            walek(0.47, a, b, jasny)
            for (const z of [a + 1.05, b - 1.15]) walek(0.48, z, z + 0.1, stal)
            walek(0.44, b - 0.02, b + 0.03, stal)
          }
        }
      }
      zawiasy(lewa)
      // dolna klapka
      this.drzwiDol.position.set(X1 - 0.05, YS, 0)
      dr.add(this.drzwiDol)
      const dd = new THREE.Group()
      dd.position.set(-X1 + 0.05, -YS, 0)
      this.drzwiDol.add(dd)
      const trapez = zaokr([[-5.9, 1.1], [10.9, 1.1], [8.0, 4.2, 0.9], [-2.8, 4.2, 0.9]])
      siatka(boczna([[Z0 + 0.03, 1.3], [-6.1, 1.3], ...trapez.filter(([, y]) => y > 1.4).reverse(), [11.1, 1.3], [Z1 - 0.03, 1.3], [Z1 - 0.03, YS - 0.05], [Z0 + 0.03, YS - 0.05]], X1 - 0.18, X1, 0), jasny, dd)
      siatka(boczna([[-6.4, 1.35], [11.4, 1.35], [8.4, 4.6], [-3.2, 4.6]], X1 - 0.5, X1 - 0.34, 0), jasny, dd)
      siatka(czolo({ x: [9.98, X1], y: [1.3, YS - 0.05], r: [0.1, R, 0.3, 0.1], z: (_x, y) => zP(y), tyl: Z1 }), grafit, dd)
      siatka(boczna([[-19.5, YS - 0.5], [18.4, YS - 0.5], [18.4, YS + 0.5], [-19.5, YS + 0.5]], X1 - 0.5, X1 - 0.24, 0), czarny, dd)
      siatka(boczna(prostokat(17.6, YS - 0.5, 19.9, YS + 0.5, 0.1), 10.6, X1 - 0.5, 0.03), czarny, dd)
      siatka(czolo({ x: [0.1, X1], y: [1.3, YS - 0.05], r: [0.05, R, 0.4, 0.1], z: (_x, y) => zT(y), tyl: Z0, zn: -1 }), grafit, dd)

      // ── dolny przód z żebrami
      const zA = (y: number) => {
        if (y <= 6.7) return 21.15 - 0.85 * ((6.7 - y) / 5.4) ** 1.6
        const f = (y - 6.7) / 4.95
        return 21.15 - 2.15 * (1 - (1 - f) ** 1.75)
      }
      siatka(czolo({ x: [-4.55, 9.97], y: [1.3, 11.65], r: [0.1, 0.1, 0.3, 0.12], z: (_x, y) => zA(y), tyl: 18.2, ny: 62, kat: 0.3 }), grafit, przod)
      for (let i = 0; i < 7; i++) {
        const pts: THREE.Vector3[] = []
        for (let j = 0; j <= 14; j++) {
          const y = 7.25 + (j / 14) * 4.0
          pts.push(new THREE.Vector3(-3.35 + i * 1.98 + 0.3 * Math.sin((j / 14) * 1.5), y, zA(y) - 0.02))
        }
        siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.085, 8), grafit, przod)
      }

      // ── spód, nóżki, tył lewej połowy
      siatka(boczna([[Z0, 1.2], [Z1, 1.2], [Z1, 1.5], [Z0, 1.5]], X0 + 0.2, X1 - 0.3, 0), jasny, spod)
      for (const x of [-9.6, 9.6])
        for (const z of [15, -9.6]) {
          const n = siatka(new THREE.CylinderGeometry(1.15, 1.0, 1.25, 32), guma, spod)
          n.position.set(x, 0.62, z)
        }
      siatka(czolo({ x: [PASEK_X, 0.05], y: [1.3, 27.4], r: [0.3, 0.05, 0.4, 1.1], z: (_x, y) => zT(y), tyl: Z0, zn: -1 }), grafit, tyl)

      // ── ścianka komory, szyna zawiasów, elektronika za ścianką
      siatka(boczna([[-19.6, 1.5], [Z1, 1.5], [Z1, 27.1], [-19.6, 25.6]], SCIANA - 0.16, SCIANA, 0), sczern, sciana)
      siatka(boczna(zaokr([[18.3, 24.6, 0.3], [18.3, 26.9, 0.3], [-12, 26.9, 0.3], [-12, 24.6, 0.3]]), SCIANA, SCIANA + 0.5, 0.08), sczern, sciana)
      for (const z of [15.3, 13.6, 11.8, -5.6, -7.3, -9.1]) siatka(walec(0.52, SCIANA + 0.45, SCIANA + 0.66, 25.7, z, 24), stal, sciana)
      for (const [z, y] of [
        [-1.0, 22.2],
        [6.2, 6.5],
        [6.2, 4.0],
        [-1.8, 2.8],
        [11.2, 15.8],
      ])
        siatka(walec(0.3, SCIANA, SCIANA + 0.22, y, z, 6, 0.02), stal, sciana)
    }
    {
      sciana.add(this.elektronika)
      siatka(boczna([[-10, 4], [14, 4], [14, 18], [-10, 18]], -8.2, -8.0, 0), plast('#1F5A43', 0.5, 0.3), this.elektronika)
      for (const [z, y, a, b] of [
        [8, 13, 3.2, 3.2],
        [1, 8, 2.4, 1.6],
        [-5, 14, 2, 4],
      ])
        siatka(boczna(prostokat(z - a / 2, y - b / 2, z + a / 2, y + b / 2, 0.1), -8.6, -8.2, 0.04), czarny, this.elektronika)
      siatka(boczna(prostokat(-11, 19, 3, 25, 0.2), -9.6, -6, 0.1), stal, this.elektronika)
    }

    // ── mechanizm
    this.g.add(this.mech)
    const M = this.mech
    M.add(this.walek)
    this.walek.position.set(...WALEK)
    {
      const W = new THREE.Group()
      W.position.set(...WALEK).multiplyScalar(-1)
      this.walek.add(W)
      siatka(walec(0.75, -3.7, 9.1, 11.53, 17.1), guma, W)
      siatka(walec(0.28, -4.5, 10.0, 11.53, 17.1, 24), stal, W)
      siatka(walec(0.95, 9.45, 10.05, 11.53, 17.1, 6, 0.08), ramaM, W)
      siatka(walec(0.55, 9.95, 10.2, 11.53, 17.1, 32), stal, W)
    }
    // listwa odrywania: błyszczący profil przed wałkiem
    siatka(boczna(zaokr([[18.05, 11.55], [19.0, 11.45, 0.1], [19.08, 12.2, 0.12], [18.5, 12.3, 0.1]]), -3.75, 9.2, 0.05), metal, M)
    siatka(walec(0.16, -3.75, 9.2, 11.85, 19.04, 16, 0.02), metal, M)
    // boczna rama z łożyskiem
    siatka(boczna(zaokr([[18.6, 1.6], [18.6, 10.2, 0.3], [18.55, 12.4, 0.5], [17.9, 13.3, 0.4], [15.8, 13.1, 0.4], [15.7, 1.6]]), 9.2, 9.5, 0.07, [prostokat(16.2, 2.6, 18.1, 8.9, 0.3)]), ramaM, M)
    // dolny blok toru etykiet
    siatka(boczna(zaokr([[15.6, 11.75, 0.2], [8.75, 10.2, 0.2], [8.9, 8.9, 0.2], [12.3, 7.9, 0.2], [15.6, 8.5, 0.2]]), SCIANA, 8.6, 0.1), ramaM, M)
    for (let i = 0; i < 6; i++) siatka(boczna([[15.2, 11.78], [10.6, 10.76], [10.6, 10.7], [15.2, 11.7]], -2.6 + i * 2.0, -2.42 + i * 2.0, 0), szaryM, M)
    // wewnętrzna prowadnica nad taśmą
    siatka(boczna(zaokr([[14.4, 11.95], [14.2, 13.0, 0.2], [11.0, 12.3, 0.2], [11.0, 11.35]]), -4.5, -3.5, 0.06), szaryM, M)
    siatka(boczna([[14.2, 12.35], [11.2, 11.7], [11.2, 11.55], [14.2, 12.2]], -3.6, -2.75, 0.03), szaryM, M)
    // napinacz: drążek nad taśmą z ramieniem po prawej
    M.add(this.napinacz)
    siatka(walec(0.42, SCIANA, 8.9, 9.98, 1.75, 32), szaryM, this.napinacz)
    siatka(boczna(zaokr([[5.95, 11.75, 0.7], [5.95, 9.7, 0.7], [3.6, 9.55, 0.6], [0.75, 9.75, 0.35], [0.75, 10.35, 0.35]]), 8.7, 9.15, 0.12), szaryM, this.napinacz)
    siatka(walec(0.52, 9.0, 9.28, 10.72, 5.1, 32), ramaM, this.napinacz)
    siatka(walec(0.3, SCIANA, 9.0, 10.95, 5.1, 24), szaryM, this.napinacz)

    // ── zespół głowicy (obrót wokół tylnej osi)
    const OG = new THREE.Vector3(0, 12.75, 8.6)
    this.glowica.position.copy(OG)
    this.g.add(this.glowica)
    const gl = new THREE.Group()
    gl.position.copy(OG).multiplyScalar(-1)
    this.glowica.add(gl)
    siatka(boczna(zaokr([[17.6, 13.2, 0.2], [17.6, 14.05, 0.2], [9.8, 14.15, 0.2], [8.0, 14.0, 0.4], [7.6, 12.6, 0.5], [9.4, 12.2, 0.4], [11, 13.0, 0.3]]), -4.2, 8.9, 0.1), ramaM, gl)
    siatka(boczna(zaokr([[15.2, 14.05], [15.2, 14.6, 0.2], [10.6, 14.6, 0.2], [10.6, 14.05]]), -2.4, 7.4, 0.06), szaryM, gl)
    siatka(walec(0.42, 8.85, 9.1, 13.2, 8.7, 6, 0.04), stal, gl)
    siatka(walec(0.3, 8.85, 9.15, 13.2, 8.7, 24, 0.04), stal, gl)
    // głowica drukująca pod spodem i błyszcząca listwa z przodu
    siatka(boczna(zaokr([[18.2, 12.75, 0.1], [17.0, 12.46, 0.1], [14.6, 12.95, 0.1], [14.6, 13.3], [18.2, 13.3]]), -3.6, 9.0, 0.05), stal, gl)
    if (z200) {
      // ZT220 i ZT230: chromowana osłona z zaokrąglonymi rogami, po bokach śruby na klucz imbusowy, pod nią czarna listwa
      const os = new THREE.Group()
      os.position.set(2.77, 13.75, 18.72)
      os.rotation.x = -0.09
      gl.add(os)
      siatka(new RoundedBoxGeometry(13.2, 1.5, 0.3, 4, 0.12), metal, os)
      for (const x of [-6.27, 6.18]) {
        const k = siatka(walec(0.27, 0, 0.42, 0, 0, 28, 0.05), stal, os)
        k.rotation.y = -Math.PI / 2
        k.position.set(x, 0.04, 0.14)
        const i = siatka(new THREE.CircleGeometry(0.13, 6), czarny, os, false)
        i.position.set(x, 0.04, 0.565)
      }
      siatka(boczna(zaokr([[17.9, 12.72], [18.5, 12.62, 0.08], [18.62, 13.1], [17.9, 13.1]]), -3.6, 9.0, 0.03), czarny, gl)
    } else {
      siatka(boczna(zaokr([[17.9, 12.95, 0.1], [18.55, 12.85, 0.1], [18.95, 14.35, 0.12], [18.45, 14.6, 0.12]]), -4.1, 9.2, 0.05), metal, gl)
      for (const x of [-4.2, 9.1]) siatka(walec(0.36, x, x + 0.3, 14.1, 18.35, 6, 0.05), stal, gl)
    }
    // brązowy pasek grzejny od spodu i jego przetarcia
    siatka(boczna([[18.0, 12.69], [17.0, 12.435], [16.1, 12.62], [16.1, 12.66], [17.0, 12.475], [18.0, 12.73]], -3.5, 8.9, 0), new THREE.MeshPhysicalMaterial({ color: '#7A4A20', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide }), gl)
    {
      const k = plotno(2480, 220)
      const c = k.getContext('2d')!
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
      this.rysy = new THREE.MeshStandardMaterial({ map: tekstura(k), transparent: true, opacity: 0, roughness: 0.7, side: THREE.DoubleSide, depthWrite: false })
      // pasek jest lekko złamany w linii druku, więc przetarcia leżą na jego przedniej i tylnej połowie
      const b = plotno(2480, 220)
      const cb = b.getContext('2d')!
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
      const tb = tekstura(b)
      for (const [z0, y0, z1, y1, v0, v1] of [
        [18.0, 12.69, 17.0, 12.435, 0, 0.5],
        [17.0, 12.435, 16.1, 12.62, 0.5, 1],
      ]) {
        const g = new THREE.BufferGeometry()
        const e = 0.012
        g.setAttribute('position', new THREE.Float32BufferAttribute([-3.45, y0 - e, z0, 8.85, y0 - e, z0, -3.45, y1 - e, z1, 8.85, y1 - e, z1], 3))
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
        g.setIndex([0, 2, 1, 1, 2, 3])
        g.computeVertexNormals()
        const m = siatka(g, this.rysy, gl, false)
        m.renderOrder = 1
        // osad: trzy kolumny wierzchołków, pierwsza przezroczysta (miękki brzeg tuż za patyczkiem)
        const go = new THREE.BufferGeometry()
        const X3 = [-3.45, -3.45, 8.85]
        go.setAttribute('position', new THREE.Float32BufferAttribute([...X3.flatMap((x) => [x, y0 - e - 0.006, z0]), ...X3.flatMap((x) => [x, y1 - e - 0.006, z1])], 3))
        go.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 0, v0, 1, v0, 0, v1, 0, v1, 1, v1], 2))
        go.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 1, 0, 1, 1].flatMap((a) => [1, 1, 1, a]), 4))
        go.setIndex([0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5])
        go.computeVertexNormals()
        const o = siatka(go, new THREE.MeshStandardMaterial({ map: tb, transparent: true, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false }), gl, false)
        o.renderOrder = 1
        this.osad.push(o)
      }
    }
    // zespół docisku z rysunku „Toggle Assembly”: szare słupki, złote pokrętła z kołnierzem i żeberkami, blok z okienkami, drążek, dźwignia
    const BAR = 19.9
    const jasnySz = plast('#AEB3B7', 0.5, 0.12)
    this.glinaMat.push({ m: jasnySz, k: jasnySz.color.clone(), r: jasnySz.roughness })
    const toczone = (p: [number, number][], seg = 72) => wygladz(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), 0.5)
    for (const { x, y, z } of POKR) {
      // słupek z pionowymi prowadnicami
      siatka(toczone([[0, 14.1 - y], [1.16, 14.1 - y], [1.16, 0.1], [0, 0.1]]), jasnySz, gl).position.set(x, y, z)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.25
        siatka(new RoundedBoxGeometry(i % 2 ? 0.1 : 0.2, 0.55, 0.16, 2, 0.03), jasnySz, gl).position.set(x + 1.17 * Math.sin(a), y - 0.32, z + 1.17 * Math.cos(a))
      }
      // szary stożek pod drążkiem
      siatka(toczone([[0, 2.5], [1.08, 2.5], [1.0, 3.4], [0, 3.4]]), szaryM, gl).position.set(x, y, z)
      const p = new THREE.Group()
      p.position.set(x, y, z)
      gl.add(p)
      this.pokretla.push(p)
      siatka(toczone([[1.17, -0.06], [1.44, -0.06], [1.47, -0.03], [1.47, 0.05], [1.44, 0.08], [1.24, 0.1], [1.2, 0.18], [1.1, 2.5], [1.06, 2.54], [0.9, 2.54]]), zloty, p)
      for (let c = 0; c < 3; c++)
        for (let i = 0; i < 4; i++) {
          const h = [0.95, 0.76, 0.58, 0.4][i]
          const a = ((c * 120 - 66 + i * 13) * Math.PI) / 180
          const zb = siatka(new RoundedBoxGeometry(0.15, h, 0.24, 3, 0.06), zloty, p)
          zb.position.set(1.28 * Math.sin(a), 0.04 + h / 2, 1.28 * Math.cos(a))
          zb.rotation.y = a
        }
      // skala 1–4 unosząca się wokół pokrętła: grafika w przestrzeni, nie część drukarki
      const sk = new THREE.Group()
      sk.position.set(x, y + 0.55, z)
      gl.add(sk)
      const n: { m: THREE.Mesh; v: number; b: number }[] = []
      for (let v = 1; v <= 4; v += 0.5) {
        const cal = v % 1 === 0
        const k = plotno(512, 320)
        const c = k.getContext('2d')!
        c.fillStyle = '#FFFFFF'
        c.textAlign = 'center'
        c.font = `${cal ? 800 : 700} ${cal ? 290 : 200}px InterHC, Inter, Arial, sans-serif`
        c.letterSpacing = '-8px'
        c.fillText(String(v).replace('.', ','), 252, cal ? 262 : 230)
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }))
        m.renderOrder = 3
        sk.add(m)
        n.push({ m, v, b: cal ? 1 : 1.16 })
      }
      const tr = new THREE.Shape([new THREE.Vector2(-0.24, 0), new THREE.Vector2(0.24, 0), new THREE.Vector2(0, 0.34)])
      const wsk = new THREE.Mesh(new THREE.ShapeGeometry(tr), new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide }))
      wsk.renderOrder = 3
      sk.add(wsk)
      this.skale.push({ g: sk, n, wsk })
    }
    {
      // blok między pokrętłami: dwa okienka, owalny otwór, warga u dołu i dwie nogi
      const ks = new THREE.Shape()
      const pkt: [number, number][] = [[-0.62, 19.5], [4.6, 19.5], [4.6, 16.0], [3.5, 15.75], [0.9, 15.75], [-0.62, 16.1]]
      pkt.forEach(([x, y], i) => (i ? ks.lineTo(x, y) : ks.moveTo(x, y)))
      ks.closePath()
      for (const x of [0.15, 3.05]) {
        const d = new THREE.Path()
        d.moveTo(x, 17.9)
        d.lineTo(x, 18.55)
        d.lineTo(x + 0.68, 18.55)
        d.lineTo(x + 0.68, 17.9)
        ks.holes.push(d)
      }
      const ow = new THREE.Path()
      ow.absellipse(2.0, 16.6, 0.22, 0.4, 0, Math.PI * 2, true)
      ks.holes.push(ow)
      const g = new THREE.ExtrudeGeometry(ks, { depth: 1.35, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 3, curveSegments: 20 })
      g.translate(0, 0, 16.35)
      siatka(wygladz(g, 0.35), szaryM, gl)
      siatka(new RoundedBoxGeometry(5.0, 3.4, 0.2, 2, 0.05), ramaM, gl).position.set(2.0, 17.7, 16.7)
      siatka(new RoundedBoxGeometry(2.5, 0.5, 0.5, 3, 0.1), szaryM, gl).position.set(2.0, 15.85, 17.75)
      for (const [x, o] of [[0.1, 0.1], [4.0, -0.1]]) {
        const n = siatka(new RoundedBoxGeometry(0.75, 2.2, 1.0, 3, 0.1), szaryM, gl)
        n.position.set(x, 15.0, 16.9)
        n.rotation.z = o
      }
    }
    siatka(walec(1.13, -4.45, 7.9, BAR, 17.1, 48, 0.2), szaryM, gl)
    siatka(walec(0.1, -3.9, 7.2, BAR - 0.35, 17.1 + 1.06, 12, 0.04), ramaM, gl)
    for (const x of [-2.8, 4.4]) siatka(new RoundedBoxGeometry(0.8, 0.7, 1.0, 3, 0.15), szaryM, gl).position.set(x, BAR + 1.0, 16.7)
    siatka(walec(1.28, 7.9, 9.5, BAR, 17.1, 48, 0.22), ramaM, gl)
    this.dzwignia.position.set(0, BAR, 17.1)
    gl.add(this.dzwignia)
    siatka(boczna(zaokr([[0.95, 0.2], [0.9, -1.6, 0.6], [0.35, -2.7, 0.5], [0.75, -3.9, 0.4], [-0.35, -4.25, 0.5], [-0.95, -3.0, 0.8], [-1.0, 0.2]]), 8.0, 9.3, 0.14), ramaM, this.dzwignia)
    siatka(boczna(zaokr([[1.02, -1.15, 0.1], [0.5, -2.7, 0.5], [0.92, -3.85, 0.1], [0.62, -3.95, 0.1], [0.22, -2.7, 0.5], [0.72, -1.2, 0.1]]), 8.1, 9.2, 0.04), zloty, this.dzwignia)
    siatka(walec(0.28, 9.25, 9.4, -1.5, -0.2, 24, 0.04), stal, this.dzwignia)

    // ── czujnik etykiet: dwie belki w poprzek toru, szczelina otwarta z prawej, zamknięta przy ściance
    this.czujnik.position.set(0, CZUJ.y, CZUJ.z)
    this.czujnik.rotation.x = -CZUJ.kat
    this.g.add(this.czujnik)
    const C = this.czujnik
    const czM = plast('#3C4046', 0.48, 0.18)
    const czJ = plast('#575C63', 0.48, 0.18)
    const SZ = 0.36 // pół szczeliny
    const belka = (y0: number, y1: number, m: THREE.Material, z0 = -1.0, z1 = 1.0, xa = -4.5, xb = 8.3) => siatka(boczna(prostokat(z0, y0, z1, y1, 0.22), xa, xb, 0.1), m, C)
    belka(SZ, 2.05, czM)
    belka(-2.2, -SZ, czM)
    belka(-SZ - 0.3, SZ + 0.3, czM, -1.0, 1.0, -4.5, ET_X - 0.02)
    // lejek szczeliny i listwy
    for (const zn of [1, -1]) {
      siatka(boczna(prostokat(-1.06, zn * 0.62 - 0.1, 1.06, zn * 0.62 + 0.1, 0.06), -4.4, 8.36, 0.03), czJ, C)
      siatka(boczna(prostokat(-0.6, zn * 1.35 - 0.3, 0.6, zn * 1.35 + 0.3, 0.1), 8.2, 8.46, 0.05), czJ, C)
    }
    for (const [y, z] of [
      [1.7, 0.75],
      [1.7, -0.75],
      [-1.9, 0.75],
      [-1.9, -0.75],
    ])
      siatka(walec(0.17, 8.25, 8.36, y, z, 20, 0.02), stal, C)
    // nadajnik u góry, odbiornik na dole
    const pier = (y: number) => {
      const g = new THREE.CylinderGeometry(0.34, 0.34, 0.06, 40)
      const p = siatka(g, czarny, C)
      p.position.set(CZUJ.x, y, 0)
    }
    pier(SZ)
    pier(-SZ)
    const socz = (y: number) => {
      const m = new THREE.MeshBasicMaterial({ color: '#333', toneMapped: false })
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 32), m)
      s.position.set(CZUJ.x, y, 0)
      C.add(s)
      return m
    }
    const nad = socz(SZ - 0.0)
    const odb = socz(-SZ + 0.0)
    const mR = new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, opacity: 1, depthWrite: false, toneMapped: false })
    const mO = new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false })
    const rdzen = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 24, 1, true), mR)
    const otoka = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 32, 1, true), mO)
    const mP = new THREE.MeshBasicMaterial({ color: CZERWONY, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })
    const plama = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), mP)
    plama.rotation.x = -Math.PI / 2
    const sw = new THREE.PointLight('#fff', 0, 7, 2)
    sw.position.set(CZUJ.x, 0.05, 0)
    C.add(rdzen, otoka, plama, sw)
    this.wiazka = { rdzen, otoka, mR, mO, odb, nad, plama, mP, sw }
    // kurz
    {
      const g = new THREE.IcosahedronGeometry(1, 0)
      this.kurz = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#CFC8BA', roughness: 0.95 }), 520)
      this.kurz.frustumCulled = false
      let z = 7
      const los = () => (z = (z * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 520; i++) {
        const osiadly = i < 300
        const wlos = los() < 0.16
        const p = osiadly ? new THREE.Vector3(CZUJ.x + (los() - 0.5) * 4.2 * (0.35 + los()), -SZ + 0.03, (los() - 0.5) * 1.8) : new THREE.Vector3(CZUJ.x + (los() - 0.45) * 5, (los() - 0.5) * 0.66, (los() - 0.5) * 1.9)
        const r = 0.012 + 0.03 * los() ** 2
        this.ziarna.push({ p, r: new THREE.Euler(los() * 6, los() * 6, los() * 6), s: wlos ? new THREE.Vector3(0.14 + los() * 0.14, 0.007, 0.007) : new THREE.Vector3(r, r * (0.4 + los() * 0.6), r), f: los(), osiadly })
      }
      C.add(this.kurz)
    }

    // ── zewnętrzna prowadnica taśmy ze złotym pokrętłem (x = położenie krawędzi)
    this.g.add(this.prowadnica)
    {
      const P = this.prowadnica
      siatka(boczna(zaokr([[12.5, 11.15, 0.1], [12.6, 11.9, 0.25], [9.0, 12.0, 0.4], [8.72, 10.2, 0.25], [8.9, 9.3, 0.2], [10.0, 9.5, 0.2], [10.2, 10.45]]), 0, 0.34, 0.08), szaryM, P)
      siatka(boczna([[12.4, 11.24], [9.2, 10.53], [9.2, 10.4], [12.4, 11.1]], -1.3, 0.1, 0.03), szaryM, P)
      siatka(boczna(zaokr([[12.2, 10.9], [10.2, 10.4], [10.4, 9.4, 0.2], [12.2, 9.4, 0.2]]), -1.1, 0.1, 0.06), ramaM, P)
      const p = siatka(new THREE.CylinderGeometry(0.62, 0.56, 1.9, 24), zloty, P)
      p.position.set(-0.5, 8.45, 11.4)
      p.rotation.x = -0.2
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        const z = siatka(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8), zloty, P)
        z.position.set(-0.5 + 0.6 * Math.cos(a), 8.45 + 0.12 * Math.sin(a), 11.4 + 0.6 * Math.sin(a))
        z.rotation.x = -0.2
      }
    }

    // ── wieszak rolki i rolka
    this.g.add(this.wieszak)
    siatka(boczna(prostokat(-12.1, 7.4, -7.5, 22.8, 0.7), SCIANA, SCIANA + 1.0, 0.15), ramaM, this.wieszak)
    siatka(boczna(prostokat(-10.5, 8.0, -9.1, 22.2, 0.3), SCIANA + 0.95, SCIANA + 1.12, 0.05), czarny, this.wieszak)
    siatka(boczna(zaokr([[-11.3, 17.0, 0.2], [-11.3, 17.75, 0.3], [-8.3, 17.75, 0.3], [-8.3, 17.0, 0.2], [-9.1, 16.6], [-9.1, 15.9, 0.1], [-10.5, 15.9, 0.1], [-10.5, 16.6]]), SCIANA + 1.0, 9.6, 0.06), ramaM, this.wieszak)
    {
      const otw: [number, number][][] = []
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) otw.push(prostokat(-9.8 + s * 0.35 - 0.24, 18.7 + i * 1.08, -9.8 + s * 0.35 + 0.24, 19.55 + i * 1.08, 0.04, 2))
      siatka(boczna(prostokat(-10.6, 17.7, -9.0, 25.4, 0.15), 0, 0.5, 0.05, otw), zloty, this.wieszak).position.x = 7.25
      siatka(boczna(prostokat(-10.6, 17.7, -9.0, 25.4, 0.15), 0, 0.12, 0.02), zloty, this.wieszak).position.x = 7.1
      siatka(boczna(prostokat(-10.9, 17.3, -8.7, 18.5, 0.2), 7.1, 8.1, 0.08), zloty, this.wieszak)
    }
    this.rolka.position.set(0, ROLKA.y, ROLKA.z)
    this.g.add(this.rolka)
    this.teks = Object.fromEntries(
      (['puste', 'druk', 'kod', 'adres', 'ciagle', 'spod', 'spodZnak'] as Rodzaj[]).map((r) => {
        const k = plotno(Math.round(SZER * SK), Math.round(SKOK * SK))
        rysujTasme(k.getContext('2d')!, r)
        return [r, tekstura(k, true)]
      })
    ) as Record<Rodzaj, THREE.CanvasTexture>
    {
      const g = new THREE.CylinderGeometry(ROLKA.r, ROLKA.r, SZER, 160, 1, true)
      const uv = g.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i) * 12)
      g.rotateZ(-Math.PI / 2)
      g.translate(ET_X + SZER / 2, 0, 0)
      const m = new THREE.MeshStandardMaterial({ map: this.teks.puste, roughness: 0.62 })
      siatka(g, m, this.rolka)
      const k = plotno(1400, 1400)
      const c = k.getContext('2d')!
      c.fillStyle = '#F3F1EA'
      c.fillRect(0, 0, 1400, 1400)
      let z = 3
      for (let r = 280; r < 700; r += 2.4) {
        z = (z * 16807) % 2147483647
        const j = (z % 100) / 100
        c.strokeStyle = j > 0.7 ? `rgba(176,150,92,${0.06 + j * 0.12})` : `rgba(120,120,110,${0.03 + j * 0.07})`
        c.lineWidth = 1 + j * 0.9
        c.beginPath()
        c.arc(700 + (j - 0.5) * 1.2, 700, r, 0, 7)
        c.stroke()
      }
      const mb = new THREE.MeshStandardMaterial({ map: tekstura(k), roughness: 0.72, side: THREE.DoubleSide })
      for (const zn of [1, -1]) {
        const p = siatka(new THREE.RingGeometry(ROLKA.rd, ROLKA.r, 160, 1), mb, this.rolka)
        p.rotation.y = (zn * Math.PI) / 2
        p.position.x = ET_X + (zn > 0 ? SZER : 0)
      }
      const rd = new THREE.MeshStandardMaterial({ color: '#A67C50', roughness: 0.85, side: THREE.DoubleSide })
      for (const r of [ROLKA.rd, ROLKA.rd - 0.32]) {
        const w = new THREE.CylinderGeometry(r, r, SZER, 96, 1, true)
        w.rotateZ(-Math.PI / 2)
        siatka(w, rd, this.rolka).position.x = ET_X + SZER / 2
      }
      for (const x of [ET_X, ET_X + SZER]) {
        const p = siatka(new THREE.RingGeometry(ROLKA.rd - 0.32, ROLKA.rd, 96, 1), rd, this.rolka)
        p.rotation.y = Math.PI / 2
        p.position.x = x
      }
      this.rolkaMat = [m, mb, rd]
    }

    // ── trzpienie taśmy barwiącej: kołnierz przy ściance, żeberka, wysuwana końcówka
    this.g.add(this.kalka)
    siatka(boczna(zaokr([[13.2, 23.4, 0.8], [11.5, 23.6, 0.9], [9.4, 22.1, 0.9], [6.5, 23.2, 0.9], [2.6, 23.0, 0.9], [2.4, 19.4, 0.9], [6.8, 19.2, 0.9], [9.6, 19.0, 0.9], [12.0, 17.8, 0.8], [13.4, 18.4, 0.8]]), SCIANA, SCIANA + 0.35, 0.08), szaryM, this.kalka)
    const koncM = plast('#3A3E43', 0.5, 0.12)
    for (const [z, y] of [TRZ_T, TRZ_P]) {
      siatka(walec(1.62, SCIANA + 0.3, SCIANA + 1.3, y, z), ramaM, this.kalka)
      siatka(walec(1.1, SCIANA + 1.2, 7.1, y, z, 40, 0.12), ramaM, this.kalka)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4
        siatka(new RoundedBoxGeometry(7.4, 0.28, 0.5, 2, 0.08), szaryM, this.kalka).position.set(1.0, y + 1.1 * Math.sin(a), z + 1.1 * Math.cos(a))
      }
      const kon = new THREE.Group()
      kon.position.set(0, y, z)
      this.kalka.add(kon)
      this.koncowki.push(kon)
      {
        const zar = new THREE.Shape()
        const n = 22
        for (let i = 0; i < n * 4; i++) {
          const a = (i / (n * 4)) * Math.PI * 2
          const r = i % 4 < 2 ? 1.25 : 1.15
          i ? zar.lineTo(r * Math.cos(a), r * Math.sin(a)) : zar.moveTo(r * Math.cos(a), r * Math.sin(a))
        }
        zar.closePath()
        const ot = new THREE.Path()
        ot.absarc(0, 0, 0.92, 0, Math.PI * 2, true)
        zar.holes.push(ot)
        const g = new THREE.ExtrudeGeometry(zar, { depth: 2.5, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 2, curveSegments: 40 })
        g.rotateY(Math.PI / 2)
        g.translate(4.85, 0, 0)
        siatka(wygladz(g, 0.5), koncM, kon)
      }
      siatka(walec(0.9, 7.1, 7.3, y, z, 40, 0.05), new THREE.MeshStandardMaterial({ color: '#B07F57', metalness: 0.6, roughness: 0.4 }), this.kalka)
    }

    // ── taśma barwiąca: rolka, gilza, folia
    {
      const tekt = new THREE.MeshStandardMaterial({ color: '#B58A5A', roughness: 0.86, side: THREE.DoubleSide })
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
      for (const g of [this.rolkaK, this.gilza]) {
        this.g.add(g)
        const tuba = new THREE.LatheGeometry([[1.27, 0], [GILZA, 0], [GILZA, KAL_SZER], [1.27, KAL_SZER], [1.27, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 72)
        tuba.rotateZ(-Math.PI / 2)
        siatka(wygladz(tuba, 0.5), tekt, g)
        const zw = new THREE.Group()
        g.add(zw)
        this.zwoje.push(zw)
        const cyl = new THREE.CylinderGeometry(1, 1, KAL_SZER - 0.08, 128, 1, true)
        cyl.rotateZ(-Math.PI / 2)
        siatka(cyl, zwM, zw).position.x = KAL_SZER / 2
        for (const x of [0.04, KAL_SZER - 0.04]) {
          const p = new THREE.RingGeometry(g === this.gilza ? 0.77 : 0.36, 1, 128, 1)
          const m = siatka(p, bokM, zw)
          m.rotation.y = Math.PI / 2
          m.position.x = x
        }
      }
      this.blona = new Blona(260, 110)
      this.arkusz = new Blona(200, 130)
      this.g.add(this.blona.g, this.arkusz.g)
    }

    // ── taśma etykiet
    this.tasma = new Tasma(this.teks, 170)
    this.wydruk = new Tasma(this.teks, 120)
    this.g.add(this.tasma.g, this.wydruk.g)
    for (let i = 0; i < 4; i++) {
      const t = new Tasma(this.teks, 90)
      this.tasmy.push(t)
      this.g.add(t.g)
    }

    // ── rurka sprężonego powietrza (koniec = początek układu, oś wzdłuż +x)
    this.g.add(this.rurka)
    siatka(walec(0.17, 0, 9, 0, 0, 24, 0.02), plast('#E23B2E', 0.35, 0.5), this.rurka)
    siatka(walec(0.5, 8.6, 11, 0, 0, 32, 0.12), czarny, this.rurka)
    siatka(new RoundedBoxGeometry(3.2, 1.5, 1.5, 4, 0.3), czarny, this.rurka).position.set(12.4, 0, 0)

    // ── patyczek do czyszczenia: wata w początku układu, trzonek w dół i do przodu
    this.g.add(this.patyczek)
    {
      const w = siatka(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.95 }), this.patyczek)
      w.scale.set(0.36, 0.95, 0.36)
      const t = siatka(new THREE.CylinderGeometry(0.11, 0.11, 13, 20), new THREE.MeshStandardMaterial({ color: '#F4F1E8', roughness: 0.6 }), this.patyczek)
      t.position.y = -7.1
    }
    // ── słupki nacisku wzdłuż linii druku (grafika)
    this.slupki = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.06).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 }), 34)
    this.slupki.castShadow = this.slupki.receiveShadow = true
    this.slupki.frustumCulled = false
    this.g.add(this.slupki)

    // ── wielkie słowa i ekrany w przestrzeni
    // Płótno ma szerokość zmierzonego napisu plus margines: stała szerokość ucinała „1” w „ZT231”.
    const SLOWA: [string, number][] = [['ZT231', 900], ['MEDIA OUT', 800], ['BLADO', 900], ['RÓWNO', 800], ['KRESKI', 900], ['GŁADKO', 740], ['ZT111', 900], ['STOP', 900], ['GOTOWE', 740]]
    const MARG = 60
    const ODSTEP: Record<string, number> = { GŁ: 44, ŁA: 10, ÓW: 14, WN: 10, '31': 10, '11': 26, T1: 10, TO: 12, OP: 8 } // poprawki światła między literami
    for (const [s, rozm] of SLOWA) {
      const ustaw = (c: CanvasRenderingContext2D) => {
        c.fillStyle = '#FFFFFF'
        c.textAlign = 'left'
        c.textBaseline = 'alphabetic'
        c.font = `800 ${rozm}px InterHC, Inter, Arial, sans-serif`
        c.letterSpacing = '-28px'
      }
      const miara = plotno(8, 8).getContext('2d')!
      ustaw(miara)
      // położenie każdej litery: z kerningiem czcionki i poprawkami światła
      const szer = (x: string) => miara.measureText(x).width
      let dod = 0
      const litery = [...s].map((l, i) => {
        if (i) dod += ODSTEP[s[i - 1] + l] ?? 0
        return { l, x: szer(s.slice(0, i + 1)) - szer(l) + dod }
      })
      const pierwsza = miara.measureText(s[0]).actualBoundingBoxLeft
      const ost = litery[litery.length - 1]
      const k = plotno(Math.ceil(pierwsza + ost.x + miara.measureText(ost.l).actualBoundingBoxRight) + 2 * MARG, 900)
      const c = k.getContext('2d')!
      ustaw(c)
      if (s === 'BLADO') {
        // słowo samo jest wydrukowane blado z lewej strony
        const g = c.createLinearGradient(MARG, 0, k.width * 0.86, 0)
        ;[[0, 0.34], [0.3, 0.4], [0.62, 0.8], [0.8, 1], [1, 1]].forEach(([x, a]) => g.addColorStop(x, `rgba(255,255,255,${a})`))
        c.fillStyle = g
      }
      for (const { l, x } of litery) c.fillText(l, MARG + pierwsza + x, 780)
      // żadna litera nie może dotykać brzegu płótna
      for (const [x, y, w, h] of [[0, 0, k.width, 2], [0, k.height - 2, k.width, 2], [0, 0, 2, k.height], [k.width - 2, 0, 2, k.height]])
        if (c.getImageData(x, y, w, h).data.some((v, i) => i % 4 === 3 && v > 0)) throw new Error(`Napis „${s}” wychodzi poza płótno`)
      if (s === 'KRESKI') {
        // słowo jest pocięte takimi samymi kreskami jak etykieta
        c.globalCompositeOperation = 'destination-out'
        c.strokeStyle = '#000'
        for (const [x, w] of [[130, 15], [330, 8], [760, 18], [1010, 9], [1420, 14], [1600, 7], [1960, 18], [2320, 9], [2560, 15], [2900, 8], [3130, 16]]) {
          c.lineWidth = w
          c.beginPath()
          c.moveTo(x - 60, 900)
          c.lineTo(x + 390, 0)
          c.stroke()
        }
        c.globalCompositeOperation = 'source-over'
      }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, k.height / k.width), new THREE.MeshBasicMaterial({ map: tekstura(k), transparent: true, toneMapped: false, depthWrite: false }))
      m.renderOrder = -2
      this.napis.push(m)
      this.g.add(m)
    }
    // ── pięć diod panelu jako wielkie koła: te same ikony co na drukarce, pod spodem nazwa
    for (const n of IKONY) {
      const g = new THREE.Group()
      const mat = (map?: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false })
      const ki = plotno(768, 768)
      const c = ki.getContext('2d')!
      c.scale(768 / 1.6, 768 / 1.6)
      ikona(c, n, 0.8 - (n === 'supplies' ? 0.03 : 0), 0.8, 0.92, '#FFFFFF')
      const kn = plotno(1100, 240)
      const cn = kn.getContext('2d')!
      cn.fillStyle = '#FFFFFF'
      cn.textAlign = 'center'
      cn.textBaseline = 'alphabetic'
      cn.font = '700 170px InterHC, Inter, Arial, sans-serif'
      cn.letterSpacing = '4px'
      cn.fillText(n.toUpperCase(), 550, 182)
      const tlo = mat()
      const ik = mat(tekstura(ki))
      const nz = mat(tekstura(kn))
      const kolo = new THREE.Mesh(new THREE.CircleGeometry(1, 160), tlo)
      const mi = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), ik)
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(1100 / 240, 1), nz)
      kolo.renderOrder = -5
      mi.renderOrder = -4
      nm.renderOrder = -4
      g.add(kolo, mi, nm)
      this.kola.push({ g, tlo, ik, nz, nm })
      this.g.add(g)
    }
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(12, 20), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide }))
      m.castShadow = true
      this.planszeEk.push(m)
      this.g.add(m)
    }
    this.zeruj()
  }

  ekranTeks(s: StanEkranu) {
    const kl = klucz(s)
    let t = this.ekrTeks.get(kl)
    if (!t) {
      const k = plotno(EK_W * 2, EK_H * 2)
      const c = k.getContext('2d')!
      c.scale(2, 2)
      rysujEkran(c, s)
      t = tekstura(k)
      this.ekrTeks.set(kl, t)
    }
    return t
  }
  pokaz(s: StanEkranu | null, moc = 1) {
    if (this.wersja === 'ZT111' || this.wersja === 'ZT220') return // bez ekranu
    if (this.wersja === 'ZT230') return this.lcd(s ? {} : null)
    this.ekMat.map = s ? this.ekranTeks(s) : null
    this.ekMat.color.setScalar(s ? moc : 0.02)
    this.ekMat.needsUpdate = true
  }
  /** jednobarwny wyświetlacz ZT230: dwa wiersze tekstu (null = zgaszony) */
  lcd(s: StanLcd | null, moc = 1) {
    let t: THREE.CanvasTexture | undefined
    if (s) {
      const kl = 'lcd' + JSON.stringify(s)
      t = this.ekrTeks.get(kl)
      if (!t) {
        t = tekstura(rysujLcd(s))
        this.ekrTeks.set(kl, t)
      }
    }
    this.ekMat.map = t ?? null
    this.ekMat.color.setStyle(t ? '#FFFFFF' : '#7F918E').multiplyScalar(t ? moc : 1)
    this.ekMat.needsUpdate = true
  }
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
  dioda(n: Ikona, kolor: string, moc: number) {
    const m = this.diody[n]
    m.opacity = moc
    m.color.set(kolor)
    const sw = this.swDiody[n]
    if (sw) {
      sw.color.set(kolor)
      sw.intensity = 2.4 * moc
    }
  }
  /** wiązka czujnika: kolor, moc 0..1, zasłonięta = zatrzymuje się na etykiecie */
  swiatlo(kolor: string, moc: number, zaslon = 0, spot = 1, odblask = 1) {
    const w = this.wiazka
    const gora = 0.34
    const dol = -0.34 + (0.34 + 0.012) * Math.min(1, zaslon)
    for (const s of [w.rdzen, w.otoka]) {
      s.visible = moc > 0.01
      s.scale.y = gora - dol
      s.position.set(CZUJ.x, (gora + dol) / 2, 0)
    }
    w.mR.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.45)
    w.mO.color.set(kolor)
    w.mR.opacity = moc
    w.mO.opacity = 0.32 * moc
    w.plama.visible = moc > 0.01 && spot > 0
    w.plama.position.set(CZUJ.x, dol + 0.012, 0)
    w.mP.color.set(kolor)
    w.mP.opacity = 0.9 * moc * spot
    w.nad.color.set(kolor).lerp(new THREE.Color('#FFFFFF'), 0.5).multiplyScalar(0.12 + 0.88 * moc)
    w.odb.color.set(zaslon > 0.5 ? '#15171A' : kolor).multiplyScalar(zaslon > 0.5 ? 1 : 0.1 + 0.9 * moc)
    w.sw.color.set(kolor)
    w.sw.intensity = 3.2 * moc * odblask
    w.sw.position.y = zaslon > 0.5 ? 0.2 : -0.1
  }
  /** kurz w szczelinie: ile (0..1), t = czas unoszenia, dmuch = 0..1 podmuch od prawej, wSwietle = rozjaśnienie w wiązce */
  ustawKurz(ile: number, t: number, dmuch = 0) {
    this.kurz.visible = ile > 0
    if (!ile) return
    const M = new THREE.Matrix4()
    const Q = new THREE.Quaternion()
    const E = new THREE.Euler()
    const P = new THREE.Vector3()
    const S = new THREE.Vector3()
    const kol = new THREE.Color()
    this.ziarna.forEach((z, i) => {
      const op = z.f
      const d = Math.max(0, dmuch * 1.5 - op * 0.5)
      const a = t * (0.5 + op) + i
      P.copy(z.p)
      if (!z.osiadly) P.add(new THREE.Vector3(0.14 * Math.sin(a), 0.05 * Math.sin(a * 1.3 + 2), 0.14 * Math.cos(a * 0.8)))
      // podmuch: najpierw w głąb (w stronę ścianki), potem na boki, w stronę kamery i w górę
      const zn = (i % 7) / 7 - 0.35
      P.x += -1.2 * d * (1 - Math.min(1, d)) + 2.5 * d * d * zn
      P.z += (4 + 16 * op) * d * d * (z.p.z >= -0.3 ? 1 : -1)
      P.y += (z.osiadly ? Math.min(0.3, 3 * d) : 0) + 5 * d * d * ((i % 5) / 5 - 0.25)
      E.set(z.r.x + a * 0.6 + d * 9 * op, z.r.y + a * 0.4, z.r.z + d * 7)
      S.copy(z.s).multiplyScalar(i / this.ziarna.length < ile || z.osiadly ? Math.min(1, ile * 1.2) : 0)
      M.compose(P, Q.setFromEuler(E), S)
      this.kurz.setMatrixAt(i, M)
      const bl = Math.max(0, 1 - Math.hypot(P.x - CZUJ.x, P.z) / 0.34)
      kol.set('#CFC8BA').lerp(new THREE.Color('#FF6A58'), bl > 0 ? 0.75 : 0).multiplyScalar(1 + bl * 5)
      this.kurz.setColorAt(i, kol)
    })
    this.kurz.instanceMatrix.needsUpdate = true
    if (this.kurz.instanceColor) this.kurz.instanceColor.needsUpdate = true
  }
  /** ustawienie pokręteł docisku (skala 1–4) */
  docisk(wewn: number, zewn: number) {
    ;[wewn, zewn].forEach((v, i) => {
      this.pokretla[i].rotation.y = (v - 2) * DZIALKA
      this.pokretla[i].userData.v = v
    })
  }
  /** cyfry skali wokół pokrętła i: kryc 0..1, az = kierunek, z którego patrzy kamera (stopnie), kolor */
  skala(i: number, kryc: number, az = 0, kolor = '#13202B', wielk = 1) {
    const s = this.skale[i]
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
      mt.opacity = kryc * Math.max(0, Math.min(1, 1.9 - Math.abs(a) / 0.75)) * (v % 1 ? bl : lerpL(0.5, 1, bl))
      m.visible = mt.opacity > 0.01
    }
    s.wsk.position.set(2.95 * Math.sin(a0), -1.35 * wielk, 2.95 * Math.cos(a0))
    s.wsk.rotation.y = a0
    s.wsk.scale.setScalar(wielk)
    const mw = s.wsk.material as THREE.MeshBasicMaterial
    mw.opacity = kryc
    mw.color.set(kolor)
  }
  /** słupki nacisku: h(x) w cm dla x 0..1 w poprzek etykiety, dno słupków na wysokości y */
  nacisk(h: ((x: number) => number) | null, y = 12.5, kolor: (x: number, h: number) => string | THREE.Color = () => '#F3B21A', z = 17.1, szer = SZER) {
    this.slupki.visible = !!h
    if (!h) return
    const n = this.slupki.count
    const M = new THREE.Matrix4()
    const kr = (szer - 0.5) / n
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n
      const hh = Math.max(0.001, h(x))
      M.makeScale(kr * 0.68, hh, 0.55)
      M.setPosition(ET_X + 0.25 + kr * (i + 0.5), y, z)
      this.slupki.setMatrixAt(i, M)
      this.slupki.setColorAt(i, new THREE.Color(kolor(x, hh)))
    }
    this.slupki.instanceMatrix.needsUpdate = true
    if (this.slupki.instanceColor) this.slupki.instanceColor.needsUpdate = true
  }
  /** przetarcia paska grzejnego 0..1 */
  zuzycie(k: number) {
    this.rysy.opacity = k
    this.rysy.visible = k > 0.003
  }
  /** osad na pasku grzejnym na prawo od x (cm); null = czysto */
  brud(x: number | null) {
    const A = -3.45
    const B = 8.85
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
  /** cała drukarka szarzeje jak na rysunku z instrukcji, kolor zostaje tylko na złotych częściach */
  glina(k: number, kolor = '#C3C9CD') {
    const c = new THREE.Color(kolor)
    for (const g of this.glinaMat) g.m.color.copy(g.k).lerp(c, k)
  }
  przygasRolke(k: number) {
    const [m, mb, rd] = this.rolkaMat
    m.color.setScalar(k)
    mb.color.setScalar(k)
    rd.color.set('#A67C50').multiplyScalar(k)
  }
  /** etykiety na całym torze: posuw, ile wystaje z przodu, przesunięcie w bok (cm od ścianki), co wydrukowane */
  etykiety(o: { posuw?: number; wystaje?: number; bok?: number; bokS?: (s: number) => number; druk?: Rodzaj; ugiecie?: number; od?: number; podnies?: number; szer?: number; fala?: (x: number, s: number) => number; pusta?: Rodzaj } = {}) {
    const { pusta = 'puste', posuw = 0, wystaje = 1.2, bok = 0, druk = 'druk', ugiecie = 1, od = -DROGA - 2, fala, bokS, podnies = 0, szer = SZER } = o
    const x = bokS ? (s: number) => ET_X + bok + bokS(s) : ET_X + bok
    const gl = -1.75
    const p = (s: number): [number, number] => {
      const [z, y] = tor(s, ugiecie)
      return [z, y + podnies * gladko(-12, -6, s)]
    }
    this.tasma.ustaw(od, Math.min(gl, wystaje), p, x, posuw, pusta, { fala, szer })
    this.wydruk.ustaw(gl, Math.max(gl, wystaje), p, x, posuw, druk, { szer })
    this.rolka.position.x = bok + ET_X * (1 - szer / SZER)
    this.rolka.scale.x = szer / SZER
    if (szer !== SZER) this.prowadnica.position.x = ET_X + szer
    this.rolka.rotation.x = posuw / ROLKA.r
  }
  /** końcówka trzpienia: 0 = wciśnięta (wąska taśma), 1 = wysunięta (zwykłe napięcie); i: 0 tylny, 1 przedni */
  koncowka(i: number, x: number) {
    this.koncowki[i].position.x = 1.35 * x
  }
  /**
   * taśma barwiąca: rz/rn = promień rolki i nawiniętej taśmy, do = jak daleko przeciągnięta (cm toru, domyślnie cała),
   * posuw = ile cm już przeszło, zm(s) = siła marszczenia, kat = uniesienie głowicy, xz/xn = wysunięcie rolki i gilzy z trzpieni
   */
  barwiaca(o: { rz?: number; rn?: number; od?: number; do?: number; posuw?: number; zm?: number | ((s: number, t: TorK) => number); kat?: number; xz?: number; xn?: number; szer?: number; rolka?: boolean; gilza?: boolean; folia?: boolean; zwis?: (x: number, s: number) => number } | null) {
    this.rolkaK.visible = this.gilza.visible = this.blona.g.visible = false
    if (!o) return
    const { rz = 3.5, rn = GILZA + 0.12, posuw = 0, zm = 0, kat = 0, xz = 0, xn = 0, szer = KAL_SZER, rolka = true, gilza = true, folia = true, zwis } = o
    const T = torKalki(rz, rn, kat, this.wersja)
    const kon = o.do ?? T.L + 2
    const sk = szer / KAL_SZER
    this.rolkaK.visible = rolka
    this.gilza.visible = gilza
    this.rolkaK.position.set(KAL_X + xz, TRZ_T[1], TRZ_T[0])
    this.gilza.position.set(KAL_X + xn, TRZ_P[1], TRZ_P[0])
    this.rolkaK.scale.x = this.gilza.scale.x = sk
    this.rolkaK.rotation.x = -posuw / rz
    this.gilza.rotation.x = -posuw / rn
    this.zwoje[0].scale.set(1, rz, rz)
    this.zwoje[1].scale.set(1, rn, rn)
    this.zwoje[1].visible = rn > GILZA + 0.02 && kon > T.L
    if (!folia) return
    const f = typeof zm === 'function' ? (s: number) => zm(s, T) : () => zm
    const ile = (s: number) => f(s) * (0.12 + 0.88 * gladko(0, 2.5, s) * (1 - gladko(T.L - 3, T.L - 0.3, s))) * (1 - 0.9 * Math.exp(-(((s - T.druk) / 0.9) ** 2)))
    const jest = zwis || typeof zm === 'function' || zm > 0.002
    this.blona.ustaw(o.od ?? -1, Math.min(kon, T.L + 2), T.p, KAL_X + (xz && !gilza ? xz : 0), szer, jest ? (x, s) => -ile(s) * zmarszczka(x, posuw - s + T.druk) + (zwis ? zwis(x, s) : 0) : undefined)
  }
  otworz(x: number) {
    this.czesci.drzwi.rotation.z = Math.PI * 0.985 * x
    this.drzwiDol.rotation.z = (-Math.PI / 2) * gladko(0.25, 0.95, x)
  }
  /** rozsunięcie obudowy na części (1 = pełne) */
  rozloz(f: (c: Czesc) => number) {
    const K: Record<Czesc, [number, number, number, number, number, number]> = {
      kolumna: [-9, 0, 24, 0, 0, 0],
      lewa: [-30, 0, 0, 0, 0, 0],
      drzwi: [30, 9, 0, 0, 0, 0],
      przod: [3, -3, 22, 0, 0, 0],
      spod: [0, -15, 0, 0, 0, 0],
      tyl: [-6, 0, -28, 0, 0, 0],
      sciana: [-15, 0, 0, 0, 0, 0],
    }
    for (const c of Object.keys(K) as Czesc[]) {
      const e = f(c)
      const k = K[c]
      const g = this.czesci[c]
      const b = c === 'drzwi' ? this.zaw.toArray() : [0, 0, 0]
      g.position.set(b[0] + k[0] * e, b[1] + k[1] * e, b[2] + k[2] * e)
      g.rotation.set(k[3] * e, k[4] * e, k[5] * e)
      g.visible = e < 4
    }
  }
  obudowa(widac: boolean) {
    for (const c of Object.keys(this.czesci) as Czesc[]) this.czesci[c].visible = widac
    this.elektronika.visible = false // prawdziwego wyglądu płyty i zasilacza nie znamy, więc nigdy ich nie pokazujemy
  }
  zeruj() {
    this.g.position.set(0, 0, 0)
    this.g.rotation.set(0, 0, 0)
    this.g.visible = true
    this.obudowa(true)
    this.rozloz(() => 0)
    for (const g of [this.mech, this.glowica, this.czujnik, this.prowadnica, this.rolka, this.wieszak, this.kalka, this.napinacz]) g.visible = true
    this.mech.position.set(0, 0, 0)
    this.kalka.position.set(0, 0, 0)
    this.wieszak.position.set(0, 0, 0)
    this.glowica.position.set(0, 12.75, 8.6)
    this.glowica.rotation.set(0, 0, 0)
    this.dzwignia.rotation.x = 0
    this.czujnik.position.set(0, CZUJ.y, CZUJ.z)
    this.czujnik.rotation.set(-CZUJ.kat, 0, 0)
    this.prowadnica.position.set(ET_X + SZER, 0, 0)
    this.rolka.position.set(0, ROLKA.y, ROLKA.z)
    this.rolka.rotation.set(0, 0, 0)
    this.otworz(0)
    this.przygasRolke(1)
    this.tasma.barwa(1)
    this.wydruk.barwa(1)
    this.tasma.g.visible = this.wydruk.g.visible = false
    this.etykiety()
    this.tasmy.forEach((t) => {
      t.g.visible = false
      t.g.position.set(0, 0, 0)
      t.g.rotation.set(0, 0, 0)
    })
    this.przyciski.forEach((b) => (b.position.z = b.userData.z))
    for (const n of IKONY) this.dioda(n, '#000', 0)
    this.dioda('status', ZIELONY, 1)
    this.pokaz({ e: 'home', stan: 'idle' })
    this.swiatlo(CZERWONY, 0)
    this.ustawKurz(0, 0)
    this.rurka.visible = false
    this.patyczek.visible = false
    this.docisk(2, 2)
    this.skala(0, 0)
    this.skala(1, 0)
    this.nacisk(null)
    this.zuzycie(0)
    this.brud(null)
    this.glina(0)
    this.pokretla.forEach((x) => x.scale.setScalar(1))
    this.wydruk.gestosc()
    for (const t of [this.wydruk, ...this.tasmy]) t.kreski(0)
    this.walek.position.set(...WALEK)
    this.walek.rotation.set(0, 0, 0)
    this.arkusz.g.visible = false
    this.arkusz.g.position.set(0, 0, 0)
    this.arkusz.g.rotation.set(0, 0, 0)
    this.barwiaca(null)
    this.koncowka(0, 0)
    this.koncowka(1, 0)
    this.glowica.scale.setScalar(1)
    this.napis.forEach((n) => (n.visible = false))
    this.hasla.forEach((n) => (n.m.visible = false))
    this.kola.forEach((n) => (n.g.visible = false))
    this.blona.g.position.set(0, 0, 0)
    this.planszeEk.forEach((n) => (n.visible = false))
    this.poZeruj.forEach((f) => f())
  }
  /** wielkie koło nr i (dioda z panelu): środek, promień w cm, obrót do kamery, kolor koła i ikony, kolor nazwy pod spodem (null = bez nazwy) */
  kolo(i: number, poz: [number, number, number], r: number, obrY: number, o: { kolor: string; ik?: string; ikKr?: number; nazwa?: string | null; nzKr?: number; kryc?: number; rn?: number }) {
    const { kolor, ik = '#FFFFFF', ikKr = 1, nazwa = null, nzKr = 1, kryc = 1, rn = r } = o
    const q = this.kola[i]
    q.g.visible = kryc > 0.003 && r > 0.01
    q.g.position.set(...poz)
    q.g.rotation.set(0, obrY, 0)
    q.g.scale.setScalar(r)
    q.tlo.color.set(kolor)
    q.tlo.opacity = kryc
    q.ik.color.set(ik)
    q.ik.opacity = kryc * ikKr
    q.nm.visible = !!nazwa && nzKr > 0.003
    if (nazwa) q.nz.color.set(nazwa)
    q.nz.opacity = kryc * nzKr
    // nazwa ma stałą wielkość i odstęp, także gdy samo koło rośnie
    q.nm.scale.setScalar((0.46 * rn) / r)
    q.nm.position.y = (-1.42 * rn) / r
  }
  wcisnij(i: number, x: number) {
    this.przyciski[i].position.z = this.przyciski[i].userData.z - (this.przyciski[i].userData.skok ?? 0.26) * x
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
    const ODSTEP: Record<string, number> = { GŁ: 40, ŁO: 8, '11': 26, OP: 8, RO: 8, CO: 6, DR: 6 }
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
    m.visible = false // samo zmierzenie słowa (szerHasla) nie może go pokazać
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
  /** wielkie słowo o dowolnej treści: poz = środek wersalików, h = ich wysokość w cm, obrY = obrót do kamery */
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
  /** wielkie słowo stojące na podłodze, zwrócone do kamery */
  slowo(i: number, poz: [number, number, number], wys: number, obrY: number, kolor: string, kryc = 1) {
    const m = this.napis[i]
    const mt = m.material as THREE.MeshBasicMaterial
    const prop = (mt.map!.image as HTMLCanvasElement).width / (mt.map!.image as HTMLCanvasElement).height
    m.visible = kryc > 0.003
    m.position.set(...poz)
    m.scale.setScalar(wys * prop)
    m.rotation.set(0, obrY, 0)
    mt.color.set(kolor)
    mt.opacity = kryc
  }
}
