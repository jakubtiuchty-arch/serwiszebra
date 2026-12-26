import * as THREE from 'three'
import { plotno, tekstura } from '../zt231/model'
import type { P2, V3 } from './skorupa'

// Panele ZD620 i ZD621 na górze klapy. Układ każdego odczytany ze zdjęć producenta po dopasowaniu kamery i z grafiki panelu ZD620.
// x = mm od osi, v = mm wzdłuż skosu klapy od dolnej krawędzi panelu (d: zr 22,75; t: zr 45,1).

export type Uklad = 'standard' | 'lcd' | 'dotyk'
export const IKONY = ['status', 'pause', 'data', 'supplies', 'network'] as const
export type Ikona = (typeof IKONY)[number]
export const REF = { d: 22.75, t: 45.1 }

type C = CanvasRenderingContext2D
type Znak = 'moc' | 'pauza' | 'feed' | 'x' | 'gora' | 'dol' | 'lewo' | 'prawo' | 'ok' | 'kreska'
export type Klaw = { id: string; ob: P2[]; o: P2; znak: Znak; sz: number }

// ── kształty klawiszy (obrys przeciwnie do ruchu wskazówek zegara)
const lukP = (o: P2, r: P2, a0: number, a1: number, n = 10): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [o[0] + r[0] * Math.cos(a), o[1] + r[1] * Math.sin(a)] })
const prost = (x0: number, x1: number, v0: number, v1: number, r: [number, number, number, number]): P2[] => {
  // promienie: prawa góra, lewa góra, lewy dół, prawy dół
  const [a, b, c, d] = r
  return [...lukP([x1 - a, v1 - a], [a, a], 0, 90), ...lukP([x0 + b, v1 - b], [b, b], 90, 180), ...lukP([x0 + c, v0 + c], [c, c], 180, 270), ...lukP([x1 - d, v0 + d], [d, d], 270, 360)]
}
const trojka = (Q: [P2, P2, P2], v0: number, v1: number): Klaw[] => {
  const R = (v1 - v0) / 2 - 0.05
  const [a, b, c] = Q
  const v = (v0 + v1) / 2
  return [
    { id: 'pauza', ob: prost(a[0], a[1], v0, v1, [1, R, R, 1]), o: [a[0] + (a[1] - a[0]) * 0.53, v], znak: 'pauza', sz: 4.6 },
    { id: 'feed', ob: prost(b[0], b[1], v0, v1, [1, 1, 1, 1]), o: [(b[0] + b[1]) / 2, v], znak: 'feed', sz: 4.6 },
    { id: 'anuluj', ob: prost(c[0], c[1], v0, v1, [R, 1, 1, R]), o: [c[0] + (c[1] - c[0]) * 0.47, v], znak: 'x', sz: 4.6 },
  ]
}
const kolo = (id: string, x: number, v: number, r: number, znak: Znak, sz: number): Klaw => ({ id, ob: lukP([x, v], [r, r], 0, 360, 40).slice(0, 40), o: [x, v], znak, sz })

export type Panel = {
  /** folia: ciemna tabliczka albo tylko nadruk na obudowie */
  folia: { x: P2; v: P2; r: number } | null
  /** zakres płótna */
  pole: { x: P2; v: P2 }
  klaw: Klaw[]
  ikony: { x: number[]; v: number; s: number }
  pasek: { x: P2; v: P2; r: number } | null
  ekran: { x: P2; v: P2 } | null
  nfc: { x: P2; v: P2; plytka: boolean }
  zebra: { x: P2; v: P2; model: P2 } | null
}

const lcd = (W: number, H: number): Panel => {
  const X = (p: number) => ((p - 606) / 1090) * W
  const V = (p: number) => ((653 - p) / 633) * H
  const k = (P: P2[]): P2[] => P.map(([a, b]) => [X(a), V(b)] as P2)
  const s = W / 1090
  const pl = (id: string, P: P2[], o: P2, znak: Znak): Klaw => ({ id, ob: k(P), o: [X(o[0]), V(o[1])], znak, sz: 40 * s })
  const kr = (P: [number, number, number][], n = 6): P2[] => {
    // łamana z zaokrąglonymi rogami
    const w: P2[] = []
    P.forEach(([x, y, r], i) => {
      const a = P[(i - 1 + P.length) % P.length]
      const b = P[(i + 1) % P.length]
      const [da, db] = [Math.hypot(a[0] - x, a[1] - y), Math.hypot(b[0] - x, b[1] - y)]
      const [ra, rb] = [Math.min(r, da / 2), Math.min(r, db / 2)]
      const p: P2 = [x + ((a[0] - x) * ra) / da, y + ((a[1] - y) * ra) / da]
      const q: P2 = [x + ((b[0] - x) * rb) / db, y + ((b[1] - y) * rb) / db]
      for (let j = 0; j <= n; j++) { const t = j / n; const u = 1 - t; w.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]]) }
    })
    return w
  }
  const odw = (P: P2[], os: number, y: boolean): P2[] => P.map(([a, b]) => (y ? [a, 2 * os - b] : [2 * os - a, b]) as P2).reverse()
  // krzyżak: cztery płatki wokół ✓
  const [cx, cy] = [914, 238]
  const gora = kr([[828, 114, 14], [870, 98, 60], [914, 94, 40], [958, 98, 60], [1000, 114, 14], [979, 191, 9], [946, 179, 40], [914, 176, 40], [882, 179, 40], [849, 191, 9]]).reverse()
  const lewo = kr([[818, 116, 10], [756, 152, 22], [740, 238, 90], [756, 324, 22], [818, 360, 10], [838, 292, 60], [843, 238, 60], [838, 184, 60]])
  const ok = kr([[853, 199, 6], [883, 187, 40], [914, 184, 30], [945, 187, 40], [976, 199, 6], [976, 277, 6], [945, 289, 40], [914, 292, 30], [883, 289, 40], [853, 277, 6]]).reverse()
  const [b0, b1] = [V(490), V(402)]
  const dol = (id: string, a: number, b: number): Klaw => ({ id, ob: prost(X(a), X(b), V(518), V(464), [3, 3, 3, 3].map(() => (V(464) - V(518)) / 2 - 0.05) as [number, number, number, number]), o: [X((a + b) / 2), V(491)], znak: 'kreska', sz: 82 * s })
  return {
    folia: { x: [-W / 2, W / 2], v: [0, H], r: 5.4 },
    pole: { x: [-W / 2 - 1, W / 2 + 1], v: [-1, H + 1] },
    klaw: [
      kolo('moc', X(157), V(152), 46 * s, 'moc', 40 * s),
      dol('lewyDolny', 249, 395), dol('prawyDolny', 504, 653),
      pl('gora', gora, [cx, 138], 'gora'), pl('dol', odw(gora, cy, true), [cx, 340], 'dol'),
      pl('lewo', lewo, [795, cy], 'lewo'), pl('prawo', odw(lewo, cx, false), [2 * cx - 795, cy], 'prawo'), pl('ok', ok, [cx, cy], 'ok'),
      ...trojka([[X(723), X(839)], [X(854), X(973)], [X(987), X(1103)]], b0, b1),
    ],
    ikony: { x: [273, 361, 448, 539, 626].map(X), v: V(80), s: 41 * s },
    pasek: null,
    ekran: { x: [X(243), X(664)], v: [V(444), V(128)] },
    nfc: { x: [X(91), X(179)], v: [V(620), V(531)], plytka: true },
    zebra: { x: [X(723), X(948)], v: [V(620), V(563)], model: [X(963), X(1105)] },
  }
}

export const PANELE: Record<'d' | 't', Record<Uklad, Panel>> = {
  d: {
    standard: {
      folia: { x: [-64, 64], v: [0, 67.8], r: 4.6 },
      pole: { x: [-65, 65], v: [-1, 68.8] },
      klaw: [kolo('moc', -50.1, 51.5, 5.7, 'moc', 4.4), ...trojka([[-6.2, 10.2], [15.3, 33.8], [38.9, 55.3]], 22.6, 35)],
      ikony: { x: [-3.5, 10.6, 24.8, 38.9, 52.9], v: 52.2, s: 4.7 },
      pasek: null,
      ekran: null,
      nfc: { x: [-59.6, -49], v: [3.2, 14], plytka: true },
      zebra: { x: [9.6, 36.8], v: [3.6, 10.6], model: [38.7, 54] },
    },
    lcd: lcd(128, 67.8),
    dotyk: {
      folia: null,
      pole: { x: [-70, 70], v: [-2.6, 69] },
      klaw: [
        kolo('moc', -61, 49.8, 5.5, 'moc', 4.4),
        { id: 'pauza', ob: prost(56.8, 67.2, 39.1, 49, [1.6, 1.6, 1.6, 1.6]), o: [62, 44.1], znak: 'pauza', sz: 4.4 },
        { id: 'feed', ob: prost(56.8, 67.2, 25, 34.9, [1.6, 1.6, 1.6, 1.6]), o: [62, 30], znak: 'feed', sz: 3.9 },
        { id: 'anuluj', ob: prost(56.8, 67.2, 10.6, 20.5, [1.6, 1.6, 1.6, 1.6]), o: [62, 15.6], znak: 'x', sz: 4.8 },
      ],
      ikony: { x: [-16.6, -7.8, 0.9, 9.4, 17.8], v: 63.2, s: 4.5 },
      pasek: { x: [-24, 24], v: [58.9, 67.6], r: 2.6 },
      ekran: { x: [-49.2, 49.2], v: [-0.6, 54.9] },
      nfc: { x: [-64.4, -53], v: [1, 14.6], plytka: false },
      zebra: null,
    },
  },
  t: {
    standard: {
      folia: { x: [-65.5, 65.5], v: [0, 75.6], r: 4.6 },
      pole: { x: [-66.5, 66.5], v: [-1, 76.6] },
      klaw: [kolo('moc', -50.2, 59.6, 6.4, 'moc', 5), ...trojka([[-9, 11.6], [14.1, 34.1], [36.7, 57.1]], 28.2, 43.4)],
      ikony: { x: [-3.8, 10.4, 24.5, 38.4, 52.9], v: 60.2, s: 4.9 },
      pasek: null,
      ekran: null,
      nfc: { x: [-64, -51.8], v: [1.6, 17.6], plytka: false },
      zebra: { x: [12.9, 39.6], v: [6.3, 13.3], model: [42, 57.2] },
    },
    lcd: lcd(131, 75.6),
    dotyk: {
      folia: null,
      pole: { x: [-68, 70], v: [-13, 85] },
      klaw: [
        kolo('moc', -60.6, 66.7, 5.4, 'moc', 4.4),
        { id: 'pauza', ob: prost(56.2, 66.6, 55.7, 65.6, [1.6, 1.6, 1.6, 1.6]), o: [61.4, 60.7], znak: 'pauza', sz: 4.4 },
        { id: 'feed', ob: prost(56.2, 66.6, 40.6, 50.5, [1.6, 1.6, 1.6, 1.6]), o: [61.4, 45.6], znak: 'feed', sz: 3.9 },
        { id: 'anuluj', ob: prost(56.2, 66.6, 25.6, 35.5, [1.6, 1.6, 1.6, 1.6]), o: [61.4, 30.6], znak: 'x', sz: 4.8 },
      ],
      ikony: { x: [-16.6, -7.9, 0.7, 9.1, 17.7], v: 79, s: 4.5 },
      pasek: { x: [-24.4, 24.4], v: [75, 83.6], r: 2.6 },
      ekran: { x: [-49, 49], v: [14.8, 70] },
      nfc: { x: [-61.8, -49.4], v: [-11.4, 3.6], plytka: false },
      zebra: { x: [5.6, 31.4], v: [5, 11.8], model: [35, 49.6] },
    },
  },
}

// ── rysunki: jednostka = mm, y w dół
/** pięć ikon stanu ZD620/ZD621 (środek x, y, wielkość s) */
export const ikonaStanu = (c: C, n: Ikona, x: number, y: number, s: number, kol: string) => {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = c.strokeStyle = kol
  c.lineCap = 'butt'
  c.lineJoin = 'miter'
  if (n === 'status') {
    c.lineWidth = 0.09
    c.strokeRect(-0.455, -0.455, 0.91, 0.91)
    c.beginPath(); c.moveTo(0, -0.34); c.lineTo(0.34, 0); c.lineTo(0, 0.34); c.lineTo(-0.34, 0); c.fill()
  }
  if (n === 'pause') for (const d of [-0.28, 0.1]) c.fillRect(d, -0.42, 0.18, 0.84)
  if (n === 'data') {
    c.lineWidth = 0.11
    c.beginPath(); c.moveTo(-0.16, -0.3); c.lineTo(-0.42, -0.3); c.lineTo(-0.52, -0.2); c.lineTo(-0.52, 0.36); c.lineTo(0.52, 0.36); c.lineTo(0.52, -0.3); c.lineTo(0.28, -0.3); c.stroke()
    c.fillRect(0, -0.5, 0.13, 0.4)
    c.beginPath(); c.moveTo(-0.16, -0.14); c.lineTo(0.29, -0.14); c.lineTo(0.065, 0.16); c.fill()
  }
  if (n === 'supplies') {
    c.lineWidth = 0.22
    c.beginPath(); c.arc(-0.24, 0.06, 0.27, 0, 7); c.stroke()
    c.lineWidth = 0.09
    c.beginPath(); c.moveTo(-0.04, 0.01); c.lineTo(0.62, 0.01); c.stroke()
  }
  if (n === 'network') {
    c.fillRect(-0.17, -0.54, 0.34, 0.32)
    c.fillRect(-0.54, 0.16, 0.34, 0.32)
    c.fillRect(0.2, 0.16, 0.34, 0.32)
    c.fillRect(-0.03, -0.3, 0.06, 0.3)
    c.fillRect(-0.54, -0.03, 1.08, 0.07)
    c.fillRect(-0.4, 0, 0.06, 0.2)
    c.fillRect(0.34, 0, 0.06, 0.2)
  }
  c.restore()
}
const znak = (c: C, k: Klaw, x: number, y: number, kol: string) => {
  const s = k.sz
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = c.strokeStyle = kol
  c.lineCap = 'butt'
  if (k.znak === 'moc') { c.lineWidth = 0.14; c.beginPath(); c.arc(0, 0.05, 0.44, -Math.PI / 2 + 0.6, 1.5 * Math.PI - 0.6); c.stroke(); c.beginPath(); c.moveTo(0, -0.52); c.lineTo(0, 0.04); c.stroke() }
  if (k.znak === 'pauza') for (const d of [-0.3, 0.12]) c.fillRect(d, -0.44, 0.18, 0.88)
  if (k.znak === 'x') { c.lineWidth = 0.19; c.beginPath(); c.moveTo(-0.45, -0.38); c.lineTo(0.45, 0.38); c.moveTo(0.45, -0.38); c.lineTo(-0.45, 0.38); c.stroke() }
  if (k.znak === 'feed') {
    c.lineWidth = 0.26
    c.beginPath(); c.arc(-0.52, 0, 0.29, 0, 7); c.stroke()
    c.lineWidth = 0.13
    c.beginPath(); c.moveTo(-0.3, 0); c.lineTo(0.72, 0); c.stroke()
    for (const d of [-0.32, 0.32]) { c.beginPath(); c.arc(0.27, d, 0.16, 0, 7); c.fill() }
    c.beginPath(); c.moveTo(0.58, -0.3); c.lineTo(0.96, 0); c.lineTo(0.58, 0.3); c.lineTo(0.58, 0.14); c.lineTo(0.72, 0); c.lineTo(0.58, -0.14); c.fill()
  }
  const t = (a: number) => { c.rotate(a); c.beginPath(); c.moveTo(0, -0.36); c.lineTo(0.52, 0.34); c.lineTo(-0.52, 0.34); c.fill() }
  if (k.znak === 'gora') t(0)
  if (k.znak === 'prawo') t(Math.PI / 2)
  if (k.znak === 'dol') t(Math.PI)
  if (k.znak === 'lewo') t(-Math.PI / 2)
  if (k.znak === 'ok') { c.lineWidth = 0.17; c.beginPath(); c.moveTo(-0.66, 0.08); c.lineTo(-0.28, 0.42); c.lineTo(0.68, -0.52); c.stroke() }
  if (k.znak === 'kreska') { c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.46, 0); c.lineTo(0.46, 0); c.stroke() }
  c.restore()
}
/** „Print Touch”: fale i tablet; pole x0…x1 × y0…y1 */
const nfc = (c: C, x0: number, y0: number, w: number, h: number, kol: string, gr = 0.42) => {
  const s = Math.min(w / 11.4, h / 12.6)
  c.save()
  c.translate(x0 + w / 2 - 5.7 * s, y0 + h / 2 - 6.3 * s)
  c.scale(s, s)
  c.strokeStyle = c.fillStyle = kol
  c.lineWidth = gr / s
  c.lineCap = 'round'
  c.lineJoin = 'miter'
  c.strokeRect(5.5, 5.2, 4.9, 6.6)
  c.beginPath(); c.arc(5.1, 4.7, 0.55, 0, 7); c.fill()
  for (const r of [1.9, 3.3, 4.7]) { c.beginPath(); c.arc(5.3, 5.2, r, Math.PI * 1.02, Math.PI * 1.46); c.stroke() }
  c.restore()
}
const NAPIS = [283, 90, 446, 112]
/** słowo ZEBRA z logo w wybranym kolorze */
export const slowoZebra = (img: HTMLImageElement, kol: string) => {
  const zn = plotno(NAPIS[2] * 2, NAPIS[3] * 2)
  const q = zn.getContext('2d')!
  q.drawImage(img, NAPIS[0], NAPIS[1], NAPIS[2], NAPIS[3], 0, 0, zn.width, zn.height)
  q.globalCompositeOperation = 'source-in'
  q.fillStyle = kol
  q.fillRect(0, 0, zn.width, zn.height)
  return zn
}
/** napis „ZEBRA ZD621” w polu [x0, y0] wysokości h mm; szer = szerokość słowa ZEBRA, m = początek i koniec nazwy modelu */
export const nadruk = (c: C, img: HTMLImageElement, x: P2, y0: number, h: number, m: P2, model: string, kol: string) => {
  const zh = Math.min(h, ((x[1] - x[0]) * NAPIS[3]) / NAPIS[2])
  c.drawImage(slowoZebra(img, kol), x[0], y0 + (h - zh) / 2, x[1] - x[0], zh)
  c.fillStyle = kol
  c.textAlign = 'left'
  c.textBaseline = 'alphabetic'
  const lt = c as unknown as { letterSpacing: string }
  lt.letterSpacing = '0px'
  c.font = '330 10px InterHC, Inter, Arial, sans-serif'
  const w = c.measureText(model).width / 10
  const r = (zh * 0.62) / 0.727 // wysokość cyfr = 0,62 wysokości słowa ZEBRA
  const sz = (m[1] - m[0]) / (w * r)
  c.save()
  c.translate(m[0], y0 + (h - zh) / 2 + zh * 0.64)
  c.scale(sz, 1)
  c.font = `330 ${r}px InterHC, Inter, Arial, sans-serif`
  c.fillText(model, 0, 0)
  c.restore()
}

const PX = 24
/** płótno panelu: folia, nadruki, klawisze ze znakami; reszta przezroczysta */
export const plotnoPanelu = (P: Panel, typ: 'd' | 't', model: string, img: HTMLImageElement, uklad: Uklad) => {
  const { x: [x0, x1], v: [v0, v1] } = P.pole
  const k = plotno(Math.round((x1 - x0) * PX), Math.round((v1 - v0) * PX))
  const c = k.getContext('2d')!
  c.scale(PX, PX)
  const X = (x: number) => x - x0
  const Y = (v: number) => v1 - v
  const szary = '#565C5F' // nadruk na srebrnej obudowie
  const bialy = '#EDEFEF'
  const kolF = '#282D30'
  if (P.folia) {
    const f = P.folia
    c.fillStyle = '#12171A'
    c.beginPath(); c.roundRect(X(f.x[0]), Y(f.v[1]), f.x[1] - f.x[0], f.v[1] - f.v[0], f.r); c.fill()
    c.fillStyle = kolF
    c.beginPath(); c.roundRect(X(f.x[0]) + 0.22, Y(f.v[1]) + 0.22, f.x[1] - f.x[0] - 0.44, f.v[1] - f.v[0] - 0.44, f.r - 0.2); c.fill()
  }
  if (P.pasek) {
    const f = P.pasek
    c.fillStyle = typ === 't' ? '#15181A' : '#3F4548'
    c.beginPath(); c.roundRect(X(f.x[0]), Y(f.v[1]), f.x[1] - f.x[0], f.v[1] - f.v[0], f.r); c.fill()
    c.fillStyle = typ === 't' ? '#212426' : '#4A5154'
    c.beginPath(); c.roundRect(X(f.x[0]) + 0.25, Y(f.v[1]) + 0.25, f.x[1] - f.x[0] - 0.5, f.v[1] - f.v[0] - 0.5, f.r - 0.2); c.fill()
  }
  IKONY.forEach((n, i) => ikonaStanu(c, n, X(P.ikony.x[i]), Y(P.ikony.v), P.ikony.s, P.folia ? '#0D1113' : typ === 't' ? '#08090A' : '#262B2E'))
  {
    const f = P.nfc
    const [w, h] = [f.x[1] - f.x[0], f.v[1] - f.v[0]]
    if (f.plytka) {
      c.fillStyle = bialy
      c.beginPath(); c.roundRect(X(f.x[0]), Y(f.v[1]), w, h, 1.9); c.fill()
      nfc(c, X(f.x[0]) + 0.7, Y(f.v[1]) + 0.7, w - 1.4, h - 1.4, '#33393D', 0.44)
    } else nfc(c, X(f.x[0]), Y(f.v[1]), w, h, P.folia ? bialy : szary, 0.62)
  }
  if (P.zebra) nadruk(c, img, P.zebra.x.map(X) as P2, Y(P.zebra.v[1]), P.zebra.v[1] - P.zebra.v[0], P.zebra.model.map(X) as P2, model, P.folia ? bialy : szary)
  for (const q of P.klaw) {
    // cień pod klawiszem i jego biała płytka ze znakiem
    const sc = () => { c.beginPath(); q.ob.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b)))); c.closePath() }
    c.save()
    c.shadowColor = 'rgba(0,0,0,.55)'
    c.shadowBlur = 1.1 * PX
    c.shadowOffsetY = 0.35 * PX
    c.fillStyle = '#A4A8A9'
    sc()
    c.fill()
    c.restore()
    c.strokeStyle = '#A4A8A9'
    c.lineWidth = 0.7
    sc()
    c.stroke()
    c.fillStyle = uklad === 'dotyk' ? '#B4B8B9' : '#C6C9C9'
    sc()
    c.fill()
    znak(c, q, X(q.o[0]), Y(q.o[1]), '#23282B')
  }
  void typ
  return k
}

/** wypukły klawisz: obrys na powierzchni, zaokrąglony brzeg, płaski wierzch; uv = to samo płótno co folia */
export const klawisz3d = (ob: P2[], h: number, na: (x: number, v: number, h: number) => V3, uv: (x: number, v: number) => P2) => {
  const o: P2 = [ob.reduce((a, p) => a + p[0], 0) / ob.length, ob.reduce((a, p) => a + p[1], 0) / ob.length]
  const n = ob.length
  // odsunięcie do środka wzdłuż normalnych obrysu
  const nor = ob.map((_, i): P2 => { const [a, b] = [ob[(i - 1 + n) % n], ob[(i + 1) % n]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
  const pole = ob.reduce((s, p, i) => { const q = ob[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  const zn = pole > 0 ? 1 : -1
  const p: number[] = []
  const u: number[] = []
  const I: number[] = []
  const kr: [number, number][] = [[0, -0.3], [0, 0.45], [0.12, 0.74], [0.34, 0.93], [0.7, 1]]
  for (const [d, f] of kr) ob.forEach(([x, v], i) => { const q: P2 = [x + nor[i][0] * d * zn, v + nor[i][1] * d * zn]; p.push(...na(q[0], q[1], h * f)); u.push(...uv(q[0], q[1])) })
  for (let r = 0; r + 1 < kr.length; r++) for (let i = 0; i < n; i++) { const [a, b] = [r * n + i, r * n + ((i + 1) % n)]; if (zn > 0) I.push(a, b, b + n, a, b + n, a + n); else I.push(a, b + n, b, a, a + n, b + n) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2))
  g.setIndex(I)
  g.computeVertexNormals()
  // wierzch osobno, z równą normalną
  const s = new THREE.ShapeGeometry(new THREE.Shape(ob.map(([x, v], i) => new THREE.Vector2(x + nor[i][0] * 0.7 * zn, v + nor[i][1] * 0.7 * zn))))
  const sp = s.attributes.position as THREE.BufferAttribute
  const su = s.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < sp.count; i++) { const [x, v] = [sp.getX(i), sp.getY(i)]; su.setXY(i, ...uv(x, v)); sp.setXYZ(i, ...na(x, v, h)) }
  s.computeVertexNormals()
  return { brzeg: g, wierzch: s, o }
}
export { tekstura }
