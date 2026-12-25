import React, { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { FONT, IN, OUT, TUSZ, clamp01, impuls, k } from '../hc100/wspolne'
import { DRUK, warstwa } from '../zd220/okna'
import { bieg, jasno, lot, type Kl } from './Film'
import { ekranObok, ekranZ, kolysz, naEkranie3 } from './Znaki200'
import { GORA200, GOTOWA, INK, KL, LCD_TLO, RDY, kadry200, poz } from './Zestaw200'
import { LCD_H, LCD_W, ikonaLcd, type StanLcd } from './lcd200'
import { plotno, tekstura, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, haslo, panel, scenaKoncowa, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Obcy język na ekranie (ZT230).
// Motyw: słowa, które się przerzucają jak na tablicy odjazdów. Klapkami zmienia się ekran drukarki (wiersz po wierszu),
// wielkie słowo za drukarką, lista języków, projekt etykiety i całe kadry.
// Tekstów ekranu w obcych językach nie znamy z pewnego źródła, więc zamiast nich stoją nieczytelne pola; prawdziwe są układ i ikony.

const BIEL = '#FFFFFF'
const SKE = 3 // piksele płótna ekranu na jednostkę rysunku (jak w ekranZ)

// ───────────────────────── klapka ─────────────────────────

/** źródło ściany klapki: obraz, lewy górny róg w jednostkach rysunku, piksele na jednostkę */
type Sciana = { o: HTMLCanvasElement; x: number; y: number; s: number }
/** Klapka w polu x, y, w, h: górna połowa A opada na zawias w połowie wysokości i pokazuje B (u 0..1). przez = tło przezroczyste. */
const klapka = (c: CanvasRenderingContext2D, A: Sciana, B: Sciana, [x, y, w, h]: number[], u: number, cn = 0.3, przez = false) => {
  const m = y + h / 2
  const pol = (z: Sciana, gora: boolean, sk: number) => {
    const hh = (h / 2) * sk
    if (hh > 0.05) c.drawImage(z.o, z.x * z.s, (z.y + (gora ? 0 : h / 2)) * z.s, w * z.s, (h / 2) * z.s, x, gora ? m - hh : m, w, hh)
  }
  const q = Math.cos(Math.PI * clamp01(u))
  if (przez) c.clearRect(x, y, w, h)
  pol(u >= 1 ? B : u <= 0 ? A : B, true, 1)
  pol(u >= 1 ? B : A, false, 1)
  if (u <= 0 || u >= 1) return
  const hh = (h / 2) * Math.abs(q)
  if (przez) c.clearRect(x, q > 0 ? m - hh : m, w, hh)
  if (q > 0) pol(A, true, q)
  else pol(B, false, -q)
  c.fillStyle = `rgba(16,24,30,${(cn * Math.sin(Math.PI * u)).toFixed(3)})`
  c.fillRect(x, q > 0 ? m - hh : m, w, hh)
}
/** ciąg klapek A → pośrednie → B; v 0..1 */
const ciag = (c: CanvasRenderingContext2D, F: Sciana[], pole: number[], v: number, cn?: number, przez?: boolean) => {
  const n = F.length - 1
  const w = clamp01(v) * n
  const i = Math.min(n - 1, Math.floor(w))
  const u = w - i
  klapka(c, F[i], F[i + 1], pole, u >= 1 ? 1 : u ** 1.5, cn, przez)
}
const los = (i: number, j: number) => {
  const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// ───────────────────────── ekran drukarki ─────────────────────────

const OBC = new Map<string, HTMLCanvasElement>()
/** ekran w obcym języku: w miejscu słów nieczytelne pola, reszta (ikony, strzałki, numer oprogramowania, nazwa języka) prawdziwa */
const obcy = (s: StanLcd) => {
  const kl = JSON.stringify(s)
  let o = OBC.get(kl)
  if (o) return o
  const z = ekranZ(s, [])
  o = plotno(z.width, z.height)
  const c = o.getContext('2d')!
  c.drawImage(z, 0, 0)
  c.scale(SKE, SKE)
  const p = ekranZ({ a: ' ', b: ' ', lewy: ' ' }, [])
  const pola = (tx: string, w: number, y: number, h: number, kol: string) =>
    [...tx].forEach((l, i, L) => {
      if (l === ' ') return
      c.fillStyle = kol
      c.fillRect(LCD_W / 2 + (i - L.length / 2) * w + w * 0.1, y, w * 0.8, h)
    })
  const czysc = (y: number, h: number) => c.drawImage(p, 0, y * SKE, LCD_W * SKE, h * SKE, 0, y, LCD_W, h)
  if (s.menu !== undefined) {
    czysc(14, 36)
    pola('HOME MENU', 18, 24, 15, INK)
    c.fillStyle = INK
    c.fillRect(200, 250, 108, 42)
    czysc(249, 0.01)
    const w = 9 * 18 + 18
    c.drawImage(p, 120 * SKE, 246 * SKE, 268 * SKE, 50 * SKE, 120, 246, 268, 50)
    c.fillStyle = INK
    c.fillRect(LCD_W / 2 - w / 2, 250, w, 42)
    pola('XXXXXXXX', 18, 262, 18, LCD_TLO)
  } else {
    czysc(60, 44)
    pola(s.a ?? 'PRINTER READY', 24.6, 69, 24, INK)
  }
  OBC.set(kl, o)
  return o
}

// pola klapek na ekranie: 21 kolumn po 24 jednostki; rzędy z zawiasem na środku wierszy tekstu
const KOL = 21
const RZ: [number, number][] = [[12, 38], [50, 10], [60, 44], [104, 42], [146, 42], [188, 48], [236, 68]]
type Rozn = { inne: boolean[]; tusz: number[][] }
const ROZN = new Map<HTMLCanvasElement, Map<HTMLCanvasElement, Rozn>>()
const roznica = (A: HTMLCanvasElement, B: HTMLCanvasElement): Rozn => {
  let m = ROZN.get(A)
  if (!m) ROZN.set(A, (m = new Map()))
  let r = m.get(B)
  if (r) return r
  const [a, b] = [A, B].map((o) => o.getContext('2d')!.getImageData(0, 0, o.width, o.height).data)
  const inne: boolean[] = []
  const tusz: number[][] = RZ.map(() => [])
  RZ.forEach(([y, h], j) => {
    for (let i = 0; i < KOL; i++) {
      let [n, cz] = [0, 0]
      for (let Y = y * SKE; Y < (y + h) * SKE; Y += 2)
        for (let X = (2 + i * 24) * SKE; X < (26 + i * 24) * SKE; X += 2) {
          const q = (Y * A.width + X) * 4
          if (Math.abs(a[q] - b[q]) > 40) n++
          if (b[q] < 100) cz++
        }
      inne.push(n > 3)
      if (cz > 60) tusz[j].push(i)
    }
  })
  m.set(B, (r = { inne, tusz }))
  return r
}
/** zmiana ekranu: chwila, nowy obraz, liczba przerzutów na polu */
type Zmiana = { t: number; o: () => HTMLCanvasElement; n?: number }
const DLK = 0.15 // jeden przerzut
const KONCZ = 0.16 + 0.12 // rozrzut startów: wiersz po wierszu, od lewej
const dlZm = (z: Zmiana) => (z.n ?? 2) * DLK + KONCZ
/** ekran w chwili t: pola, które się różnią, przerzucają się klapkami, wiersz po wierszu */
const rysuj = (Z: Zmiana[], drga: (t: number) => number = () => 0) => (c: CanvasRenderingContext2D, t: number) => {
  let i = 0
  while (i + 1 < Z.length && t >= Z[i + 1].t) i++
  const z = Z[i]
  const B = z.o()
  c.drawImage(B, 0, 0, LCD_W, LCD_H)
  const dr = drga(t)
  if (dr > 0.002) {
    // klapki tylko drgają: ekran nie reaguje
    const { tusz } = roznica(B, B)
    RZ.forEach(([y, h], j) => tusz[j].forEach((q) => klapka(c, { o: B, x: 2 + q * 24, y, s: SKE }, { o: B, x: 2 + q * 24, y, s: SKE }, [2 + q * 24, y, 24, h], dr * (0.6 + 0.4 * los(q, j)), 0.5)))
    return
  }
  if (!i || t >= z.t + dlZm(z)) return
  const A = Z[i - 1].o()
  const { inne, tusz } = roznica(A, B)
  const n = z.n ?? 2
  const rzedy = RZ.map((_, j) => j).filter((j) => inne.slice(j * KOL, (j + 1) * KOL).some(Boolean))
  RZ.forEach(([y, h], j) => {
    for (let q = 0; q < KOL; q++) {
      if (!inne[j * KOL + q]) continue
      const x = 2 + q * 24
      const s = z.t + (0.16 * rzedy.indexOf(j)) / Math.max(1, rzedy.length - 1) + (0.12 * q) / KOL
      const posr = Array.from({ length: n - 1 }, (_, e): Sciana => ({ o: B, x: 2 + 24 * (tusz[j].length ? tusz[j][(q * 5 + e * 3 + 2) % tusz[j].length] : q), y, s: SKE }))
      ciag(c, [{ o: A, x, y, s: SKE }, ...posr, { o: B, x, y, s: SKE }], [x, y, 24, h], (t - s) / (n * DLK), 0.42)
    }
  })
}
const ZYWE = new WeakMap<Drukarka, HTMLCanvasElement>()
/** to samo na wyświetlaczu modelu */
const naModelu = (d: Drukarka, t: number, rys: (c: CanvasRenderingContext2D, t: number) => void) => {
  let o = ZYWE.get(d)
  if (!o) ZYWE.set(d, (o = plotno(LCD_W * SKE, LCD_H * SKE)))
  const c = o.getContext('2d')!
  c.setTransform(SKE, 0, 0, SKE, 0, 0)
  rys(c, t)
  naEkranie3(d, o, true)
}

// ───────────────────────── wielkie słowo z klapek ─────────────────────────

const WPX = 280 // piksele na wysokość wersalików
const TWA = new Map<string, HTMLCanvasElement>()
const twarz = (d: Drukarka, tx: string, kol: string, W: number, He: number) => {
  const kl = `${tx}|${kol}|${W}`
  let o = TWA.get(kl)
  if (o) return o
  o = plotno(W, He)
  if (tx) {
    const m = d.haslo(tx, [0, 0, 0], 1, 0, kol, 0)
    const im = (m.material as THREE.MeshBasicMaterial).map!.image as HTMLCanvasElement
    const c = o.getContext('2d')!
    const [w, h] = [m.scale.x * WPX, m.scale.y * WPX]
    c.imageSmoothingQuality = 'high'
    c.drawImage(im, W / 2 - w / 2, He / 2 - m.position.y * WPX - h / 2, w, h)
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = kol
    c.fillRect(0, 0, W, He)
  }
  TWA.set(kl, o)
  return o
}
type Plansza = { m: THREE.Mesh; o: HTMLCanvasElement; tex: THREE.Texture }
const PLA = new WeakMap<Drukarka, Map<number, Plansza>>()
const [DLS, PRZ] = [0.12, 0.016] // czas jednej klapki i opóźnienie kolejnego pasa
/** czy pas q płótna ma w sobie kawałek litery */
const maTusz = (o: HTMLCanvasElement, q: number, pas: number) => {
  const kl = `${q}|${pas}`
  let m = TUSZE.get(o)
  if (!m) TUSZE.set(o, (m = new Map()))
  if (!m.has(kl)) {
    const D = o.getContext('2d')!.getImageData(q * pas, 0, pas, o.height).data
    let jest = false
    for (let i = 3; i < D.length && !jest; i += 28) jest = D[i] > 60
    m.set(kl, jest)
  }
  return m.get(kl) as boolean
}
const TUSZE = new WeakMap<HTMLCanvasElement, Map<string, boolean>>()
/** Wielkie słowo zza drukarki, które przerzuca się na następne: W = [chwila, słowo]; najszersze słowo wyznacza wielkość (wz). */
const tablica = (d: Drukarka, t: number, wz: ReturnType<typeof haslo>, W: [number, string, number?][], kol: string) => {
  const m = wz.miejsce(d)
  let i = 0
  while (i + 1 < W.length && t >= W[i + 1][0]) i++
  const [a, tx, n = 2] = W[i]
  const PAS = Math.round(WPX * 0.52)
  const N = Math.ceil((m.w / m.h + 0.5) / 0.52)
  const dl = n * DLS + PRZ * N
  if (!i || t >= a + dl) {
    if (tx) d.haslo(tx, m.poz, m.h, m.a, kol, 1)
    return
  }
  let M = PLA.get(d)
  if (!M) PLA.set(d, (M = new Map()))
  const [w, h] = [N * PAS, Math.round(WPX * 0.86) * 2]
  let p = M.get(w)
  if (!p) {
    const o = plotno(w, h)
    const tex = tekstura(o)
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }))
    me.renderOrder = -2
    d.g.add(me)
    d.poZeruj.push(() => (me.visible = false))
    M.set(w, (p = { m: me, o, tex }))
  }
  const [A, B] = [twarz(d, W[i - 1][1], kol, w, h), twarz(d, tx, kol, w, h)]
  const c = p.o.getContext('2d')!
  c.clearRect(0, 0, w, h)
  // przerzucają się tylko pola, na których stoi stare albo nowe słowo
  const zB = Array.from({ length: N }, (_, q) => q).filter((q) => maTusz(tx ? B : A, q, PAS))
  for (let q = 0; q < N; q++) {
    const x = q * PAS
    if (!maTusz(A, q, PAS) && !maTusz(B, q, PAS)) continue
    const posr = Array.from({ length: n - 1 }, (_, e): Sciana => ({ o: tx ? B : A, x: zB[(q * 3 + e * 2 + 1) % zB.length] * PAS, y: 0, s: 1 }))
    ciag(c, [{ o: A, x, y: 0, s: 1 }, ...posr, { o: B, x, y: 0, s: 1 }], [x, 0, PAS, h], (t - a - PRZ * q) / (n * DLS), 0.2, true)
  }
  p.tex.needsUpdate = true
  p.m.visible = true
  p.m.position.set(...m.poz)
  p.m.scale.set((w / WPX) * m.h, (h / WPX) * m.h, 1)
  p.m.rotation.set(0, m.a, 0)
}

// ───────────────────────── przejście i tablice ─────────────────────────

/** Przejście: kadr dzieli się na klapki, które opadają rząd po rzędzie i odsłaniają następną scenę. */
const [NK, NR] = [8, 4]
const klapy = (B: Budowa, a: number, dl = 0.5): Ujecie['sc'] => {
  const [w, h] = [1920 / NK, 1080 / NR]
  const U = (t: number, i: number, j: number) => k((t - a) / dl, 0.1 * j + 0.03 * i, 0.1 * j + 0.03 * i + 0.48, (v) => v ** 1.4)
  B.N.push({
    od: a,
    doo: a + dl,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {Array.from({ length: NK * NR }, (_, q) => {
          const [i, j] = [q % NK, Math.floor(q / NK)]
          const u = U(t, i, j)
          if (u <= 0 || u >= 1) return null
          const [x, y] = [i * w, j * h]
          const m = y + h / 2
          const c = (h / 2) * Math.cos(Math.PI * u)
          const s = Math.sin(Math.PI * u)
          return (
            <g key={q}>
              <rect x={x} y={c > 0 ? m - c : m} width={w} height={Math.abs(c)} fill="#101820" opacity={0.34 * s} />
              <line x1={x} x2={x + w} y1={m - c} y2={m - c} stroke="#101820" strokeWidth={4} opacity={0.5 * s} />
            </g>
          )
        })}
      </svg>
    ),
  })
  B.dz('kaseta', a + 0.3 * dl, 0.4)
  B.dz('marszcz', a + 0.5 * dl, 0.45)
  B.dz('klik', a + 0.86 * dl, 0.6)
  return (t) => {
    if (t >= a + dl) return null
    let s = ''
    for (let i = 0; i < NK; i++)
      for (let j = 0; j < NR; j++) {
        const u = U(t, i, j)
        if (u > 0) s += `M${i * w} ${j * h}h${w}v${((h / 2) * (1 - Math.cos(Math.PI * u))).toFixed(1)}h${-w}Z`
      }
    return s || 'M0 0Z'
  }
}

type Styl = { t: string; k: string; f?: string; lewo?: boolean }
type Rzad = { x: number; y: number | ((t: number) => number); w: number; h: number; ev: [number, string, Styl][]; roz: number }
const TWR = new Map<string, HTMLCanvasElement>()
const twarzR = (tx: string, s: Styl, w: number, h: number, roz: number) => {
  const kl = `${tx}|${s.t}|${s.k}|${s.f}|${w}|${h}`
  let o = TWR.get(kl)
  if (o) return o
  o = plotno(w * 2, h * 2)
  const c = o.getContext('2d')!
  c.scale(2, 2)
  c.fillStyle = s.t
  c.fillRect(0, 0, w, h)
  c.fillStyle = s.k
  c.font = s.f ?? `700 ${roz}px ${FONT}`
  c.textAlign = s.lewo ? 'left' : 'center'
  c.fillText(tx, s.lewo ? 26 : w / 2, h / 2 + roz * 0.36)
  TWR.set(kl, o)
  return o
}
/** tablica z rzędami, których treść przerzuca się klapkami */
const Rzedy: React.FC<{ R: Rzad[]; t: number; x: number; y: number; w: number; h: number; tlo: string; linia: string }> = ({ R, t, x, y, w, h, tlo, linia }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.setTransform(2, 0, 0, 2, 0, 0)
    c.clearRect(0, 0, w, h)
    c.fillStyle = tlo
    c.beginPath()
    c.roundRect(0, 0, w, h, 24)
    c.fill()
    for (const r of R) {
      let i = 0
      while (i + 1 < r.ev.length && t >= r.ev[i + 1][0]) i++
      const Y = typeof r.y === 'number' ? r.y : r.y(t)
      const n = Math.max(3, Math.round(r.w / 90))
      const pw = r.w / n
      const [A, B] = [r.ev[Math.max(0, i - 1)], r.ev[i]].map((e) => twarzR(e[1], e[2], r.w, r.h, r.roz))
      for (let q = 0; q < n; q++) {
        c.save()
        c.translate(r.x, Y)
        klapka(c, { o: A, x: q * pw, y: 0, s: 2 }, { o: B, x: q * pw, y: 0, s: 2 }, [q * pw, 0, pw, r.h], i ? k(t, r.ev[i][0] + 0.02 * q, r.ev[i][0] + 0.02 * q + 0.2, (v) => v ** 1.5) : 1, 0.35)
        c.restore()
      }
      // zawias widać tylko w czasie przerzutu; w spoczynku słowa stoją bez kreski
      const zaw = i ? k(t, r.ev[i][0], r.ev[i][0] + 0.06) * (1 - k(t, r.ev[i][0] + 0.02 * n + 0.14, r.ev[i][0] + 0.02 * n + 0.24)) : 0
      c.globalAlpha = zaw
      c.fillStyle = linia
      c.fillRect(r.x, Y + r.h / 2 - 1, r.w, 2)
      c.globalAlpha = 1
    }
  })
  return <canvas ref={ref} width={w * 2} height={h * 2} style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 24, boxShadow: '0 22px 50px rgba(19,32,43,.3)' }} />
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const { DP } = kadry200(H)
  const [s2, s3, s5, s6, s7, s8, s9, s10] = [2, 3, 5, 6, 7, 8, 9, 10].map(S)

  // ───── ekrany ─────
  const PL = () => ekranZ(RDY, [])
  const oRdy = () => obcy(RDY)
  const oMenu = (i: number) => () => obcy({ menu: i })
  const oJez = (v: string) => () => obcy(poz('LANGUAGE', v))

  const kabel = (d: Drukarka) => {
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
  }
  const druk = (d: Drukarka, p: number, kr = 5.7) => d.etykiety({ posuw: p, wystaje: -0.2 + Math.min(p, kr), druk: 'druk', ugiecie: 0.6 })
  /** szelest i trafienie klapek przy zmianie ekranu */
  const brzek = (a: number, g = 0.6) => {
    B.dz('marszcz', a + 0.1, 0.4 * g)
    B.dz('klik', a + 0.38, g)
  }

  // ═════ 1. ZT230: przez wielką nazwę przechodzi fala klapek; ekran i słowo przerzucają się na obcy język ═════
  const X2 = s2 - 0.1
  const OBCY = T(1, 'w') - 0.12
  const K1: Kl[] = [
    { t: 0, az: 18, el: 6, d: 112, cel: [0, 21.8, 0], fov: 28 },
    { t: 1.4, az: 12, el: 6, d: 105, cel: [0, 22, 0], fov: 28 },
    { t: s2 + 0.4, az: 3, el: 6, d: 99, cel: [0, 22.2, 0], fov: 28 },
  ]
  const kam1 = (t: number) => lot(t, K1, { dryf: 0.4 })
  const wz1 = haslo({ tx: 'DEUTSCH', ref: lot(2.6, K1, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const W1: [number, string, number?][] = [[-9, H.w], [0.42, H.w, 1], [OBCY, 'DEUTSCH'], [T(1, 'nie') + 0.1, 'SUOMI']]
  const Z1: Zmiana[] = [{ t: -9, o: PL }, { t: OBCY + 0.04, o: oRdy, n: 3 }]
  const p1: Poza = (d, t) => {
    const c = kam1(t)
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z1))
    kabel(d)
    druk(d, 0)
    tablica(d, t, wz1, W1, TUSZ)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: p1 })
  const P1 = { x: 56, y: 500, w: 470 }
  ekranObok(B, { a: 1.0, b: X2 + 0.42, rys: rysuj(Z1), skad: kam1, ...P1 })
  B.napis('obcy język', T(1, 'języku') - 0.04, X2 - 0.02, { x: P1.x + P1.w / 2, y: P1.y + 356, rozm: 54 })
  for (const [a] of W1.slice(1)) {
    B.dz('marszcz', a + 0.12, 0.6)
    B.dz('klik', a + 0.3, 0.6)
    B.dz('uderzenie', a + 0.5, 0.6)
  }

  // ═════ 2. Język zmienił ktoś w menu albo program z komputera ═════
  const X2B = T(2, 'albo') - 0.16
  const X3 = s3 - 0.08
  const NAD = { x: 96 + 400, y: 216 - 136, rozm: 56 }
  const EKP = { x: 96, y: 216, w: 800 }
  const K2: Kl[] = [
    { t: X2, az: -9, el: 5, d: DP * 1.04, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: X2B + 0.5, az: 0, el: 5, d: DP * 0.98, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam2 = (t: number) => wBok(lot(t, K2, { dryf: 0.5 }), 0.23)
  const zm = T(2, 'zmienił')
  const Z2: Zmiana[] = [{ t: -9, o: () => ekranZ(poz('LANGUAGE', 'ENGLISH'), []) }, { t: zm + 0.02, o: oJez('DEUTSCH'), n: 4 }]
  const p2: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z2))
    kabel(d)
    druk(d, 0)
    d.wcisnij(KL.wGore, wcis(t, zm - 0.06) + wcis(t, zm + 0.2))
    const c = kam2(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X2, sc: klapy(B, X2), poza: p2 })
  ekranObok(B, { a: X2 + 0.36, b: X2B + 0.4, rys: rysuj(Z2), skad: kam2, ...EKP, wDl: 0.42 })
  B.R.push({ i: KL.wGore, od: zm - 0.14, doo: zm + 0.32, poza: p2 })
  B.napis('zmiana w menu', T(2, 'język') - 0.02, X2B + 0.02, NAD)
  B.dz('dotyk', zm - 0.06, 0.9)
  B.dz('dotyk', zm + 0.2, 0.8)
  brzek(zm + 0.02, 0.8)

  const MON: V3 = [-47, 0, 8]
  const MA = 0.3
  const pro = T(2, 'program')
  const DR2 = pro + 0.24
  const K2B: Kl[] = [
    { t: X2B, az: 10, el: 8, d: 142, cel: [-25, 21, 0], fov: 28 },
    { t: s3 + 0.5, az: 3, el: 7, d: 128, cel: [-23, 20.6, 0], fov: 28 },
  ]
  const kam2B = (t: number) => lot(t, K2B, { dryf: 0.4 })
  const Z2B: Zmiana[] = [{ t: -9, o: PL }, { t: T(2, 'komputera') - 0.06, o: oRdy, n: 3 }]
  const p2B: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z2B))
    kabel(d)
    druk(d, bieg(t, DR2, DR2 + 0.7, 5.7))
    d.op.pokazMonitor(MON, MA, { warstwy: [warstwa('druk-zt230', DRUK)] })
    const c = kam2B(t)
    return { kadr: c, ust: jasno({ cienR: 76, cienCel: [-22, 10, 0] }) }
  }
  B.ujecie({ od: X2B, sc: klapy(B, X2B), poza: p2B })
  ekranObok(B, { a: X2B + 0.42, b: X3 + 0.02, rys: rysuj(Z2B), skad: kam2B, powrot: kam2B, x: 1290, y: 70, w: 540, wDl: 0.4 })
  B.napis('program z komputera', pro - 0.04, X3 - 0.06, { x: 620, y: 70 })
  B.dz('druk', DR2, 0.5, { dl: 0.7 })
  brzek(T(2, 'komputera') - 0.06, 0.8)

  // ═════ 3–5. Lewy przycisk, menu z ikonami, ikona języka, OK, przewijanie nazw ═════
  const X5B = T(5, 'każdy') - 0.3
  const lew = T(3, 'lewy') + 0.16
  const dol = T(4, 'przejdź') + 0.06
  const okej = T(4, 'okej') + 0.06
  const PRZ: [number, number, string][] = [[KL.wGore, T(5, 'górę') + 0.02, 'ITALIANO'], [KL.wGore, T(5, 'górę') + 0.42, 'NORSK'], [KL.wDol, T(5, 'przewijaj') + 0.06, 'ITALIANO'], [KL.wDol, T(5, 'języki') - 0.08, 'DEUTSCH']]
  const Z3: Zmiana[] = [
    { t: -9, o: oRdy },
    { t: lew + 0.06, o: oMenu(0), n: 2 },
    { t: dol + 0.06, o: oMenu(3), n: 1 },
    { t: okej + 0.06, o: oJez('DEUTSCH'), n: 2 },
    ...PRZ.map(([, t, v]): Zmiana => ({ t: t + 0.05, o: oJez(v), n: 1 })),
  ]
  const KR: [number, number][] = [[KL.lewy, lew], [KL.wDol, dol], [KL.ok, okej], ...PRZ.map(([i, t]): [number, number] => [i, t])]
  const K3: Kl[] = [
    { t: X3, az: 9, el: 5, d: DP * 1.05, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: S(4), az: 1, el: 5, d: DP * 0.98, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: s5 + 0.4, az: -5, el: 5, d: DP * 0.96, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: X5B + 0.5, az: -10, el: 5, d: DP, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam3 = (t: number) => wBok(lot(t, K3, { dryf: 0.5 }), 0.23)
  const p3: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z3))
    kabel(d)
    druk(d, 0)
    const w = new Map<number, number>()
    for (const [i, a] of KR) if (Math.abs(t - a) < 0.5) w.set(i, (w.get(i) ?? 0) + wcis(t, a))
    w.forEach((v, i) => d.wcisnij(i, Math.min(1, v)))
    const c = kam3(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X3, sc: klapy(B, X3), poza: p3 })
  ekranObok(B, { a: X3 + 0.36, b: X5B + 0.4, rys: rysuj(Z3), skad: kam3, ...EKP, wDl: 0.42 })
  for (const [i, a] of KR) {
    B.R.push({ i, od: a - 0.08, doo: a + 0.12, poza: p3 })
    B.dz('dotyk', a, 0.9)
  }
  for (const z of Z3.slice(1)) brzek(z.t, 0.55)
  B.napis('lewy przycisk', T(3, 'lewy') - 0.04, T(3, 'otworzy') - 0.1, NAD)
  B.napis('menu z ikonami', T(3, 'menu') - 0.04, S(4) + 0.1, NAD)
  B.napis('ikona języka', T(4, 'ikonę') - 0.02, okej - 0.02, NAD)
  B.napis('lista języków', T(5, 'przewijaj') - 0.04, X5B - 0.02, NAD)
  /** ramki wokół ikon na płytce: przelot przez całe menu, potem sama ikona języka */
  const sP = EKP.w / LCD_W
  const men = T(3, 'ikonami') - 0.24
  const iko = T(4, 'ikonę')
  B.N.push({
    od: men,
    doo: okej,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = men + 0.1 * i
          const u = i === 3 && t > iko - 0.1 ? k(t, iko - 0.08, iko + 0.16, OUT) : k(t, a, a + 0.14, OUT) * (1 - k(t, a + 0.24, a + 0.42))
          if (u <= 0.01) return null
          const wy = i === 3 && t > iko ? 1 - k(t, okej - 0.14, okej - 0.02) : 1
          const [x, y] = ikonaLcd(i)
          const r = (44 + 14 * (1 - u)) * sP
          return <rect key={i} x={EKP.x + x * sP - r} y={EKP.y + y * sP - r + kolysz(t)} width={2 * r} height={2 * r} rx={16} fill="none" stroke={ZOLTE} strokeWidth={10} opacity={u * wy} />
        })}
      </svg>
    ),
  })
  for (let i = 0; i < 6; i++) B.dz('klik', men + 0.1 * i, 0.4)
  B.dz('klik', iko, 0.7)

  // ═════ 5b. Wielkie słowo: nazwy języków po swojemu ═════
  const zna = T(5, 'łatwo')
  const W5: [number, string][] = [[-9, 'NORSK'], [T(5, 'zapisany') - 0.04, 'SVENSKA'], [T(5, 'więc') - 0.1, 'NEDERLANDS'], [T(5, 'znajdziesz') + 0.32, 'ENGLISH']]
  const X6 = s6 - 0.12
  const K5: Kl[] = [
    { t: X5B, az: -16, el: 6, d: 108, cel: [0, 21.8, 0], fov: 28 },
    { t: zna, az: -7, el: 6, d: 103, cel: [0, 22, 0], fov: 28 },
    { t: s6 + 0.5, az: 2, el: 6, d: 99, cel: [0, 22.1, 0], fov: 28 },
  ]
  const wz5 = haslo({ tx: 'NEDERLANDS', ref: lot(21.4, K5, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const p5: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj([{ t: -9, o: oJez('DEUTSCH') }]))
    kabel(d)
    druk(d, 0)
    const c = lot(t, K5, { dryf: 0.4 })
    tablica(d, t, wz5, W5, TUSZ)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X5B, sc: klapy(B, X5B), poza: p5 })
  B.napis('nazwy w oryginale', T(5, 'zapisany') - 0.04, zna - 0.1, { x: 358, y: 900, rozm: 56 })
  B.napis('wybierz znany język', T(5, 'ten') - 0.06, X6 + 0.02, { x: 358, y: 900, rozm: 56 })
  for (const [a] of W5.slice(1)) {
    B.dz('marszcz', a + 0.12, 0.6)
    B.dz('klik', a + 0.3, 0.6)
    B.dz('uderzenie', a + 0.52, 0.6)
  }

  // ═════ 6. Lista języków: polskiego nie ma, najwygodniejszy angielski ═════
  const X7 = s7 - 0.12
  const NAZ = ['angielski', 'hiszpański', 'francuski', 'niemiecki', 'włoski', 'norweski', 'portugalski', 'szwedzki', 'duński', 'hiszpański 2', 'holenderski', 'fiński']
  const C1: Styl = { t: '#22313D', k: BIEL }
  const C0: Styl = { t: '#22313D', k: '#4C5C69' }
  const CZ: Styl = { t: ZOLTE, k: TUSZ }
  const naj = T(6, 'najwygodniejszy') - 0.04
  const ang = T(6, 'angielski') - 0.04
  const pol = T(6, 'polskiego')
  const [RW, RH] = [500, 92]
  const RZE: Rzad[] = NAZ.map((n, i) => ({
    x: 26 + Math.floor(i / 6) * (RW + 20),
    y: 26 + (i % 6) * (RH + 14),
    w: RW,
    h: RH,
    roz: 48,
    ev: [[-9, '', C1], [X6 + 0.3 + 0.045 * (i % 6) + 0.1 * Math.floor(i / 6), n, C1], ...(i ? [[naj + 0.03 * (i % 6), n, C0] as [number, string, Styl]] : [[ang, n, CZ] as [number, string, Styl]])],
  }))
  RZE.push({ x: 26, y: 26 + 6 * (RH + 14), w: 2 * RW + 20, h: RH, roz: 48, ev: [[-9, '', C1], [pol + 0.02, 'polski', C1], [T(6, 'ma') - 0.04, '', C1]] })
  const K6: Kl[] = [
    { t: X6, az: -20, el: 7, d: 132, cel: [0, 15.4, 0], fov: 28 },
    { t: s7 + 0.4, az: -8, el: 6, d: 120, cel: [0, 15, 0], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj([{ t: -9, o: oJez('DEUTSCH') }]))
    kabel(d)
    druk(d, 0)
    const c = wBok(lot(t, K6, { dryf: 0.4 }), 0.3)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X6, sc: klapy(B, X6), poza: p6 })
  const [TX, TY] = [76, 190]
  B.N.push({
    od: X6 + 0.06,
    doo: X7 + 0.42,
    el: (t) => {
      const we = 1 - k(t, X6 + 0.06, X6 + 0.44, OUT)
      const wy = k(t, X7 + 0.02, X7 + 0.42, IN)
      return <Rzedy R={RZE} t={t} x={TX - 1250 * we - 1250 * wy} y={TY} w={2 * RW + 72} h={7 * (RH + 14) + 38} tlo="#101A22" linia="rgba(10,16,22,.75)" />
    },
  })
  const NT = { x: TX + RW + 36, y: 62 }
  B.napis('polskiego nie ma na liście', pol + 0.02, naj - 0.1, NT)
  B.napis('najwygodniejszy: angielski', naj + 0.1, X7 - 0.02, NT)
  B.dz('wysun', X6 + 0.2, 0.6)
  for (let i = 0; i < 6; i++) B.dz('klik', X6 + 0.46 + 0.045 * i, 0.4)
  B.dz('marszcz', X6 + 0.5, 0.6)
  B.dz('klik', pol + 0.2, 0.6)
  B.dz('uderzenie', T(6, 'ma') + 0.14, 0.6)
  B.dz('marszcz', naj + 0.1, 0.5)
  B.dz('uderzenie', ang + 0.18, 0.8)

  // ═════ 7. Wybór zapisany od razu; lewy przycisk wraca na ekran główny ═════
  const X8 = s8 - 0.12
  const wyb = T(7, 'drukarka') - 0.02
  const lwA = T(7, 'lewym') + 0.24
  const lwB = T(7, 'wrócisz') + 0.36
  const Z7: Zmiana[] = [
    { t: -9, o: oJez('DEUTSCH') },
    { t: wyb + 0.05, o: () => ekranZ(poz('LANGUAGE', 'ENGLISH'), []), n: 4 },
    { t: lwA + 0.06, o: () => ekranZ({ menu: 3 }, []), n: 2 },
    { t: lwB + 0.06, o: PL, n: 2 },
  ]
  const KR7: [number, number][] = [[KL.wDol, wyb], [KL.lewy, lwA], [KL.lewy, lwB]]
  const K7: Kl[] = [
    { t: X7, az: -10, el: 5, d: DP * 1.04, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: lwA, az: -1, el: 5, d: DP * 0.97, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: s8 + 0.5, az: 8, el: 5, d: DP, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam7 = (t: number) => wBok(lot(t, K7, { dryf: 0.5 }), 0.23)
  const p7: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z7))
    kabel(d)
    druk(d, 0)
    for (const i of [KL.wDol, KL.lewy]) d.wcisnij(i, Math.min(1, KR7.filter((q) => q[0] === i).reduce((s, q) => s + wcis(t, q[1]), 0)))
    const c = kam7(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X7, sc: klapy(B, X7), poza: p7 })
  ekranObok(B, { a: X7 + 0.36, b: X8 + 0.4, rys: rysuj(Z7), skad: kam7, ...EKP, wDl: 0.42 })
  for (const [i, a] of KR7) {
    B.R.push({ i, od: a - 0.08, doo: a + 0.12, poza: p7 })
    B.dz('dotyk', a, 0.9)
  }
  for (const z of Z7.slice(1)) brzek(z.t, 0.7)
  B.napis('zapis od razu', T(7, 'zapisze') + 0.1, T(7, 'lewym') - 0.1, NAD)
  B.napis('lewy przycisk', T(7, 'lewym') + 0.02, T(7, 'na') - 0.08, NAD)
  B.napis('ekran główny', T(7, 'ekran') - 0.02, X8 - 0.02, NAD)

  // ═════ 8. PRINTER READY: zieleń z diody, GOTOWE z klapek ═════
  const MOC = s8 + 0.5
  const got = T(8, 'gotowe')
  const pri = T(8, 'printer')
  const X9 = s9 - 0.1
  const K8: Kl[] = [
    { t: X8, az: -17, el: 6, d: 108, cel: [0, 21.8, 0], fov: 28 },
    { t: pri, az: -10, el: 6, d: 104, cel: [0, 21.9, 0], fov: 28 },
    { t: s9 + 0.5, az: 0, el: 6, d: 100, cel: [0, 22, 0], fov: 28 },
  ]
  const kam8 = (t: number) => lot(t, K8, { dryf: 0.4 })
  const wz8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, K8, { dryf: 0 }), gora: GORA200, szer: 0.64 })
  const p8 = (ziel: boolean): Poza => (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj([{ t: -9, o: PL }]))
    kabel(d)
    druk(d, 0)
    const c = kam8(t)
    if (ziel) tablica(d, t, wz8, [[-9, ''], [got - 0.36, 'GOTOWE']], BIEL)
    return { kadr: c, ust: ziel ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: X8, sc: klapy(B, X8), poza: p8(false) })
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.42 }, poza: p8(true) })
  const P8 = { x: 76, y: 480, w: 540 }
  ekranObok(B, { a: T(8, 'ekranie') - 0.1, b: X9 + 0.4, rys: rysuj([{ t: -9, o: PL }]), skad: kam8, ...P8, wDl: 0.42 })
  B.N.push({
    od: pri - 0.06,
    doo: X9,
    el: (t) => {
      const s = P8.w / LCD_W
      const u = k(t, pri - 0.06, pri + 0.2, OUT)
      const z = 16 + 26 * (1 - u)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: u * (1 - k(t, X9 - 0.2, X9 - 0.04)) }}>
          <rect x={P8.x + 92 * s - z} y={P8.y + 64 * s - z + kolysz(t)} width={324 * s + 2 * z} height={32 * s + 2 * z} rx={14} fill="none" stroke={ZIEL} strokeWidth={9} />
        </svg>
      )
    },
  })
  B.napis('drukarka gotowa', T(8, 'ready') + 0.1, X9 - 0.02, { x: P8.x + P8.w / 2, y: P8.y + 412, rozm: 54 })
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('klik', pri + 0.04, 0.8)
  B.dz('marszcz', got - 0.24, 0.6)
  B.dz('uderzenie', got + 0.12, 0.9)

  // ═════ 9. Język zmienia się po wydruku: komenda ^KL w projekcie etykiety ═════
  const X10 = s10 - 0.12
  const wyd = [T(9, 'zmienia') - 0.36, T(9, 'wydruku') - 0.02]
  const kmd = T(9, 'komendę')
  const usu = T(9, 'zmiany') + 0.02
  const Z9: Zmiana[] = [{ t: -9, o: PL }, { t: T(9, 'każdym') + 0.02, o: oRdy, n: 3 }, { t: usu + 0.44, o: PL, n: 3 }]
  const K9: Kl[] = [
    { t: X9, az: -18, el: 9, d: 104, cel: [0, 16.4, 2], fov: 28 },
    { t: T(9, 'usuń'), az: -10, el: 8, d: 96, cel: [0, 16.2, 2], fov: 28 },
    { t: s10 + 0.5, az: -2, el: 8, d: 94, cel: [0, 16.2, 2], fov: 28 },
  ]
  const kam9 = (t: number) => wBok(lot(t, K9, { dryf: 0.4 }), 0.24)
  const p9: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, rysuj(Z9))
    kabel(d)
    druk(d, bieg(t, wyd[0], wyd[0] + 0.62, 5.7) + bieg(t, wyd[1], wyd[1] + 0.62, 5.7), 11)
    const c = kam9(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X9, sc: klapy(B, X9), poza: p9 })
  const PR = T(9, 'usuń') - 0.12 // ekran ustępuje miejsca projektowi
  ekranObok(B, { a: X9 + 0.34, b: X10 + 0.4, rys: rysuj(Z9), skad: kam9, x: 96, y: 250, w: 760, wDl: 0.42, dx: (t) => -60 * k(t, PR, PR + 0.4, OUT), dy: (t) => -196 * k(t, PR, PR + 0.4, OUT), skala: (t) => 1 - 0.38 * k(t, PR, PR + 0.4, OUT) })
  const mono = (r: number) => `600 ${r}px Menlo, monospace`
  const L0: Styl = { t: BIEL, k: '#6B7C88', f: mono(42), lewo: true }
  const L1: Styl = { t: BIEL, k: TUSZ, f: mono(42), lewo: true }
  const LZ: Styl = { t: ZOLTE, k: TUSZ, f: `700 42px Menlo, monospace`, lewo: true }
  const [WW, WH] = [760, 68]
  const zsun = (t: number) => (WH + 8) * k(t, usu + 0.26, usu + 0.56, OUT)
  const kart = (i: number, tx: string): Rzad => ({ x: 22, y: i < 2 ? 22 + i * (WH + 8) : (t) => 22 + i * (WH + 8) - zsun(t), w: WW, h: WH, roz: 42, ev: i === 1 ? [[-9, tx, L1], [kmd - 0.02, tx, LZ], [usu, '', L0]] : [[-9, tx, L0]] })
  // kolejność ma znaczenie: skasowany wiersz rysuje się pierwszy, następne wjeżdżają na jego miejsce
  const KAR = [kart(1, '^KL4'), kart(0, '^XA'), kart(2, '^FO40,40^A0N,60,60'), kart(3, '^FDMAGAZYN^FS'), kart(4, '^XZ')]
  B.N.push({
    od: PR + 0.1,
    doo: X10 + 0.42,
    el: (t) => <Rzedy R={KAR} t={t} x={60 - 1000 * (1 - k(t, PR + 0.1, PR + 0.5, OUT)) - 1000 * k(t, X10, X10 + 0.4, IN)} y={530 + kolysz(t)} w={WW + 44} h={5 * (WH + 8) + 36} tlo={BIEL} linia="rgba(19,32,43,.06)" />,
  })
  B.napis('język zmienia się po wydruku', T(9, 'zmienia') - 0.04, PR - 0.06, { x: 96 + 380, y: 250 - 136, rozm: 54 })
  B.napis('projekt etykiety', T(9, 'projektu') - 0.04, kmd - 0.12, { x: 460, y: 424, rozm: 50 })
  B.napis('usuń ^KL', kmd + 0.02, X10 - 0.02, { x: 1010, y: 640, rozm: 50 })
  for (const a of wyd) B.dz('druk', a, 0.5, { dl: 0.62 })
  brzek(Z9[1].t, 0.8)
  brzek(Z9[2].t, 0.8)
  B.dz('wysun', PR + 0.3, 0.6)
  B.dz('klik', kmd + 0.16, 0.8)
  B.dz('marszcz', usu + 0.1, 0.6)
  B.dz('uderzenie', usu + 0.5, 0.6)

  // ═════ 10. Ekran nie reaguje na przyciski: klapki tylko drgają ═════
  const zgl = T(10, 'zgłoś')
  const NAC: [number, number][] = [[KL.lewy, T(10, 'nie') - 0.02], [KL.ok, T(10, 'reaguje') + 0.16], [KL.wDol, T(10, 'przyciski') + 0.02], [KL.wGore, T(10, 'przyciski') + 0.4]]
  const Z10 = rysuj([{ t: -9, o: oRdy }], (t) => NAC.reduce((s, [, a]) => s + 0.2 * impuls(t, a + 0.06, 0.26), 0))
  const K10: Kl[] = [
    { t: X10, az: 9, el: 5, d: DP * 1.04, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: zgl + 0.4, az: 0, el: 5, d: DP * 0.98, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam10 = (t: number) => wBok(lot(t, K10, { dryf: 0.5 }), 0.23)
  const p10: Poza = (d, t) => {
    panel(d, GOTOWA)
    naModelu(d, t, Z10)
    kabel(d)
    druk(d, 0)
    for (const [i, a] of NAC) if (Math.abs(t - a) < 0.5) d.wcisnij(i, wcis(t, a))
    const c = kam10(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X10, sc: klapy(B, X10), poza: p10 })
  ekranObok(B, { a: X10 + 0.2, b: zgl + 0.08, rys: Z10, skad: kam10, ...EKP, wDl: 0.4 })
  for (const [i, a] of NAC) {
    B.R.push({ i, od: a - 0.08, doo: a + 0.12, poza: p10 })
    B.dz('dotyk', a, 0.9)
  }
  B.napis('ekran nie reaguje', T(10, 'nie') - 0.02, zgl - 0.04, NAD)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

export const Zt230ObcyJezyk = utworzFilm('ZT230', film, ['druk-zt230'])
