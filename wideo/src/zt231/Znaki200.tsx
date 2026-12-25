import React, { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, bieg, czerwono, jasno, lot, type Kl } from './Film'
import { BLEDY, GORA200, GOTOWA, INK, KL, PAUZA, RDY, kadry200, mieszR, miejsceSlowa, naPanelu, piksele, poz, prostokat, type Rogi } from './Zestaw200'
import { zlacza } from './dodatki'
import { LCD_H, LCD_W, rysujLcd, type StanLcd } from './lcd200'
import { tekstura, type Drukarka } from './model'
import { EKRAN230, PAR200 } from './obudowa200'
import { zeSlowa, type Uklad } from './piksele'
import { ZIEL, ZOLTE, cien, haslo, oknoSlowa, panel, poWlaczeniu200, scenaKoncowa, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Brakuje znaków na ekranie (ZT230).
// Motyw: litery z ubytkami. Wielkie słowa i ekran są z pikseli; z liter wypadają kawałki, a po każdym kroku widać, czy wróciły.
// Kontrast zmienia tylko zaczernienie, ubytki zostają. Kolory diod niosą całe słowa: gdy ekran gubi litery, stan pokazują diody.
// W ostatniej scenie treść ekranu się zmienia, a dziury stoją zawsze w tym samym miejscu: uszkodzony jest wyświetlacz.

const BIEL = '#FFFFFF'

// ───────────────────────── ekran z ubytkami ─────────────────────────

/** ubytek na wyświetlaczu: prostokąt w jednostkach rysunku ekranu (508 × 314) */
export type Ubytek = [number, number, number, number]
const raz = <T,>(M: Map<string, T>, kl: string, f: () => T): T => {
  if (!M.has(kl)) M.set(kl, f())
  return M.get(kl) as T
}
const OBR = new Map<string, HTMLCanvasElement>()
const SKE = 3 // piksele płótna na jednostkę rysunku
/** rysunek ekranu w dowolnym stanie (także HOME MENU i logo) z dziurami w podanych miejscach */
export const ekranZ = (s: StanLcd, U: Ubytek[]): HTMLCanvasElement =>
  raz(OBR, `${JSON.stringify(s)}|${U.join(';')}`, () => {
    const o = rysujLcd(s, SKE)
    const p = raz(OBR, 'pusty', () => rysujLcd({ a: ' ', b: ' ', lewy: ' ' }, SKE))
    const c = o.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, 0)
    for (const [x0, y0, x1, y1] of U) {
      const [x, y, w, h] = [Math.round(x0 * SKE), Math.round(y0 * SKE), Math.round((x1 - x0) * SKE), Math.round((y1 - y0) * SKE)]
      c.drawImage(p, x, y, w, h, x, y, w, h)
    }
    return o
  })
type Wlasny = { m: THREE.Mesh; T: Map<HTMLCanvasElement, THREE.Texture> }
const EKR3 = new WeakMap<Drukarka, Wlasny>()
/** własny obraz na wyświetlaczu modelu: płaska płytka tuż nad ekranem drukarki */
export const naEkranie3 = (d: Drukarka, o: HTMLCanvasElement, zywy = false) => {
  let q = EKR3.get(d)
  if (!q) {
    const [X, Y] = [EKRAN230.x, EKRAN230.y]
    const z = PAR200.ZT230.zGora
    const ym = (Y[0] + Y[1]) / 2
    const m = new THREE.Mesh(new THREE.PlaneGeometry(X[1] - X[0], Y[1] - Y[0]), new THREE.MeshBasicMaterial({ toneMapped: false }))
    m.position.set((X[0] + X[1]) / 2, ym, z(ym) + 0.062)
    m.rotation.x = -Math.atan2(z(Y[0]) - z(Y[1]), Y[1] - Y[0])
    d.czesci.kolumna.add(m)
    d.poZeruj.push(() => (m.visible = false))
    EKR3.set(d, (q = { m, T: new Map() }))
  }
  const mt = q.m.material as THREE.MeshBasicMaterial
  let t = q.T.get(o)
  if (!t) q.T.set(o, (t = tekstura(o)))
  if (zywy) t.needsUpdate = true
  if (!mt.map) mt.needsUpdate = true
  mt.map = t
  q.m.visible = true
}
const [PW, PH] = [640, (640 * LCD_H) / LCD_W]
/** płytka z ekranem: rys(c) rysuje w jednostkach ekranu (508 × 314); p = rogi na obrazie, ram = czarna ramka 0..1 */
export const Plytka: React.FC<{ rys: (c: CanvasRenderingContext2D) => void; p: Rogi; ram?: number; kryc?: number }> = ({ rys, p: [a, b, c, d], ram = 1, kryc = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const q = ref.current?.getContext('2d')
    if (!q) return
    q.setTransform(1, 0, 0, 1, 0, 0)
    q.clearRect(0, 0, q.canvas.width, q.canvas.height)
    q.setTransform(SKE, 0, 0, SKE, 6, 6)
    q.beginPath()
    q.rect(0, 0, LCD_W, LCD_H)
    q.save()
    q.clip()
    rys(q)
    q.restore()
  })
  // przekształcenie płytki w dowolny czworokąt
  const [dx1, dy1, dx2, dy2] = [b[0] - c[0], b[1] - c[1], d[0] - c[0], d[1] - c[1]]
  const [sx, sy] = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]]
  const m = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / m
  const h = (dx1 * sy - sx * dy1) / m
  const M = [(b[0] - a[0] + g * b[0]) / PW, (b[1] - a[1] + g * b[1]) / PW, 0, g / PW, (d[0] - a[0] + h * d[0]) / PH, (d[1] - a[1] + h * d[1]) / PH, 0, h / PH, 0, 0, 1, 0, a[0], a[1], 0, 1]
  const r = ram < 0.03 ? 0 : 22 * ram
  const [W, He] = [LCD_W * SKE, LCD_H * SKE]
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformOrigin: '0 0', transform: `matrix3d(${M.map((v) => v.toFixed(9)).join(',')})`, opacity: kryc }}>
      {r > 0 && <div style={{ position: 'absolute', left: -r, top: -r, width: PW + 2 * r, height: PH + 2 * r, background: '#0D0E0F', borderRadius: r * 0.9, boxShadow: `0 ${22 * ram}px ${50 * ram}px rgba(19,32,43,${0.34 * ram})` }} />}
      <canvas ref={ref} width={W + 12} height={He + 12} style={{ position: 'absolute', left: (-6 * PW) / W, top: (-6 * PH) / He, width: PW * (1 + 12 / W), height: PH * (1 + 12 / He) }} />
    </div>
  )
}
export type Obok = { a: number; b: number; rys: (c: CanvasRenderingContext2D, t: number) => void; skad: (t: number) => Kadr; x: number; y: number; w: number; powrot?: (t: number) => Kadr; /** dodatkowe przesunięcie w px */ dx?: (t: number) => number; dy?: (t: number) => number; /** zmiana wielkości płytki (1 = w) */ skala?: (t: number) => number; wDl?: number; bezWejscia?: boolean }
/** kołysanie płytki w pionie (px), wspólne dla ekranu i wszystkiego, co na nim leży */
export const kolysz = (t: number) => 5 * Math.sin(t * 1.3)
/** ekran drukarki jako płytka: wychodzi z panelu, stoi w x, y, w, wraca na panel (powrot) albo zjeżdża w lewo */
export const ekranObok = (B: Budowa, q: Obok) => {
  const { a, b, rys, skad, x, y, w, powrot, dx = () => 0, dy = () => 0, skala = () => 1, wDl = 0.5, bezWejscia } = q
  B.N.push({
    od: a,
    doo: b + (powrot ? 0.2 : 0),
    el: (t) => {
      const we = bezWejscia ? 1 : k(t, a, a + 0.54, IOQ)
      const wy = k(t, b - wDl, b, powrot ? IO : IN)
      const stoi = prostokat(x + dx(t) - (powrot ? 0 : (w + x + 90) * wy), y + dy(t) + kolysz(t), w * skala(t))
      const p = powrot && wy > 0 ? mieszR(stoi, naPanelu(powrot(t)), wy) : we < 1 ? mieszR(naPanelu(skad(t)), stoi, we) : stoi
      return <Plytka rys={(c) => rys(c, t)} p={p} ram={powrot && wy > 0 ? 1 - wy : we} kryc={powrot ? 1 - k(t, b + 0.02, b + 0.18, (v) => v) : 1} />
    },
  })
  if (!bezWejscia) B.dz('wysun', a + 0.16, 0.7)
  if (wDl > 0.01) B.dz('wysun', b - 0.26, 0.5)
}

// ───────────────────────── ubytki na ekranie i w wielkim słowie ─────────────────────────

const los = (i: number, j: number) => {
  const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453
  return x - Math.floor(x)
}
/** dziury: całe litery i ich fragmenty (na PRINTER READY i numerze oprogramowania), w innych treściach te same miejsca */
const Z1 = 24.6
const zn = (i: number, n: number) => LCD_W / 2 + (i - n / 2) * Z1 // lewy brzeg znaku i w wierszu n znaków
const LITERY: Ubytek[] = [[zn(3, 13), 60, zn(4, 13), 102], [zn(8, 13), 60, zn(9, 13), 102], [zn(2, 10), 146, zn(3, 10), 188]]
const KAWALKI: Ubytek[] = [[zn(5, 13), 82, zn(7, 13), 102], [zn(10, 13), 60, zn(12, 13), 78], [zn(6, 10), 146, zn(8, 10), 166], [zn(9, 10), 168, zn(10, 10), 188]]
const DZIURY = [...LITERY, ...KAWALKI]
const KP = 3 // bok piksela ekranu w jednostkach rysunku
const PKT = new Map<string, [number, number][]>()
/** ciemne piksele ekranu s w prostokącie u (bez u: na całym ekranie) */
const ciemne = (s: StanLcd, u: Ubytek = [6, 6, LCD_W - 6, LCD_H - 6]) =>
  raz(PKT, `${JSON.stringify(s)}|${u}`, () => {
    const o = ekranZ(s, [])
    const D = o.getContext('2d')!.getImageData(0, 0, o.width, o.height).data
    const P: [number, number][] = []
    for (let x = Math.ceil(u[0] / KP) * KP; x + KP <= u[2] + 1; x += KP)
      for (let y = Math.ceil(u[1] / KP) * KP; y + KP <= u[3] + 1; y += KP) if (D[(Math.floor((y + KP / 2) * SKE) * o.width + Math.floor((x + KP / 2) * SKE)) * 4] < 100) P.push([x, y])
    return P
  })
/** piksele z ubytku spadają od a (kier 1) albo wracają na miejsce do a + 0,45 (kier −1) */
const leca = (c: CanvasRenderingContext2D, t: number, P: [number, number][], a: number, kier: 1 | -1, dl = 0.18) => {
  c.fillStyle = INK
  P.forEach(([x, y], i) => {
    const o = dl * los(i, 1)
    const u = kier > 0 ? t - a - o : a + 0.27 + o - t // ile sekund od oderwania / do lądowania
    if (kier > 0 ? u < 0 : u < 0) {
      if (t >= a) c.fillRect(x, y, KP + 0.2, KP + 0.2)
      return
    }
    const Y = y + 40 * (los(i, 3) - 0.6) * u + 900 * u * u
    if (Y > LCD_H) return
    c.fillRect(x + 60 * (los(i, 2) - 0.5) * u, Y, KP + 0.2, KP + 0.2)
  })
}
type Dziura = { u: Ubytek; a: number; b?: number } // wypada w a, wraca w b (kończy lot w b + 0,45)
/** ekran s z dziurami, z których sypią się piksele */
const rysDziury = (c: CanvasRenderingContext2D, t: number, s: StanLcd, D: Dziura[]) => {
  const O = D.filter((d) => t >= d.a && t < (d.b ?? 1e9) + 0.46)
  c.drawImage(ekranZ(s, O.map((d) => d.u)), 0, 0, LCD_W, LCD_H)
  for (const d of O) {
    if (t < d.a + 1) leca(c, t, ciemne(s, d.u), d.a, 1)
    if (d.b !== undefined && t > d.b - 0.4) leca(c, t, ciemne(s, d.u), d.b, -1)
  }
}
/** ostatnia zmiana stanu f w ciągu dl sekund: poprzedni stan i postęp u 0..1 (u = 1: nic się nie zmienia) */
export const swiezo = <T,>(f: (t: number) => T, t: number, dl = 0.2): { st: T; u: number } => {
  const [teraz, n] = [JSON.stringify(f(t)), 24]
  let i = 1
  while (i <= n && JSON.stringify(f(t - (dl * i) / n)) === teraz) i++
  if (i > n) return { st: f(t), u: 1 }
  let [a, b] = [t - (dl * i) / n, t - (dl * (i - 1)) / n]
  const st = f(a)
  for (let q = 0; q < 10; q++) {
    const m = (a + b) / 2
    if (JSON.stringify(f(m)) === teraz) b = m
    else a = m
  }
  return { st, u: clamp01((t - b) / dl) }
}
/** nowa treść wchodzi na ekran polami, jak przy odświeżaniu */
const odswiez = (c: CanvasRenderingContext2D, u: number, stary: () => void, nowy: () => void) => {
  if (u >= 1) return nowy()
  stary()
  const [N, M] = [24, 15]
  c.save()
  c.beginPath()
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) if ((i / N) * 0.75 + (((i * 7 + j * 13) % 10) / 10) * 0.25 < u) c.rect((i * LCD_W) / N, (j * LCD_H) / M, LCD_W / N + 0.2, LCD_H / M + 0.2)
  c.clip()
  nowy()
  c.restore()
}
/** ekran z dziurami U, którego treść f zmienia się w czasie */
const trescZ = (f: (t: number) => StanLcd, U: Ubytek[]) => (c: CanvasRenderingContext2D, t: number) => {
  const { st, u } = swiezo(f, t)
  odswiez(c, u, () => c.drawImage(ekranZ(st, U), 0, 0, LCD_W, LCD_H), () => c.drawImage(ekranZ(f(t), U), 0, 0, LCD_W, LCD_H))
}
/** które ubytki są otwarte w chwili t (na ekran modelu) */
const otwarte = (t: number, D: Dziura[]) => D.filter((d) => t >= d.a && t < (d.b ?? 1e9) + 0.3).map((d) => d.u)

/** kawałek wielkiego słowa: prostokąt w ułamkach szerokości i wysokości słowa; wypada w a */
type Kawal = { r: [number, number, number, number]; a: number }
const WIER = 13
class Zaslona {
  m: THREE.InstancedMesh
  private n = 0
  constructor(d: Drukarka) {
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false }), 900)
    this.m.frustumCulled = false
    this.m.renderOrder = -1
    d.g.add(this.m)
    d.poZeruj.push(() => {
      this.m.visible = false
      this.n = 0
    })
    this.m.visible = false
  }
  dodaj(P: V3[], bok: number, a: number, kol: string) {
    const M = new THREE.Matrix4()
    const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0))
    const S = new THREE.Vector3(bok, bok, 1)
    for (const p of P) if (this.n < 900) this.m.setMatrixAt(this.n++, M.compose(new THREE.Vector3(p[0] + 0.12 * Math.sin(a), p[1], p[2] + 0.12 * Math.cos(a)), Q, S))
    ;(this.m.material as THREE.MeshBasicMaterial).color.set(kol)
    this.m.count = this.n
    this.m.visible = this.n > 0
    this.m.instanceMatrix.needsUpdate = true
  }
}
const ZAS = new WeakMap<Drukarka, Zaslona>()
const pasy = new Map<string, { pole: V3[]; tusz: Uklad }>()
/** z wielkiego słowa wypadają kawałki: w ich miejscu widać tło, a kostki spadają za drukarkę */
const ubytki = (d: Drukarka, t: number, w: ReturnType<typeof haslo>, tx: string, K: Kawal[], kol: string, tlo: string) => {
  const m = w.miejsce(d)
  const kom = m.h / WIER
  K.forEach((q, nr) => {
    if (t < q.a) return
    const { pole, tusz } = raz(pasy, `${tx}|${m.h.toFixed(3)}|${m.poz.map((v) => v.toFixed(2))}|${nr}|${q.r}`, () => {
      const U = zeSlowa(d, tx, m.poz, m.h, m.a, WIER)
      const [ca, sa] = [Math.cos(m.a), Math.sin(m.a)]
      // współrzędne w płaszczyźnie słowa, w komórkach od lewego dolnego rogu
      const wsp = (p: V3): [number, number] => [((p[0] - m.poz[0]) * ca - (p[2] - m.poz[2]) * sa + m.w / 2) / kom, (p[1] - m.poz[1] + m.h / 2) / kom]
      const [x0, x1, y0, y1] = [q.r[0] * (m.w / kom), q.r[1] * (m.w / kom), q.r[2] * WIER, q.r[3] * WIER]
      const nalezy = ([x, y]: [number, number]) => {
        // postrzępiony brzeg z całych pikseli
        const [i, j] = [Math.floor(x), Math.floor(y)]
        const z = 1.0 * los(i + 31 * nr, j)
        return x > x0 + (x < x0 + 1 ? z : 0) && x < x1 - (x > x1 - 1 ? z : 0) && y > y0 + (y < y0 + 1 ? z : 0) && y < y1 - (y > y1 - 1 ? z : 0)
      }
      const p0 = U.p[0]
      const [fx, fy] = wsp(p0)
      const [ox, oy] = [fx - Math.floor(fx), fy - Math.floor(fy)] // przesunięcie siatki słowa
      const pole: V3[] = []
      for (let i = Math.floor(x0) - 1; i <= Math.ceil(x1) + 1; i++)
        for (let j = Math.floor(y0) - 1; j <= Math.ceil(y1) + 1; j++) {
          const v: [number, number] = [i + ox, j + oy]
          if (!nalezy(v)) continue
          const [X, Y] = [v[0] * kom - m.w / 2, v[1] * kom - m.h / 2]
          pole.push([m.poz[0] + X * ca, m.poz[1] + Y, m.poz[2] - X * sa])
        }
      return { pole, tusz: { ...U, p: U.p.filter((p) => nalezy(wsp(p))).map((p): V3 => [p[0] + 0.5 * sa, p[1], p[2] + 0.5 * ca]) } }
    })
    let z = ZAS.get(d)
    if (!z) ZAS.set(d, (z = new Zaslona(d)))
    z.dodaj(pole, kom * 1.03, m.a, tlo)
    if (t < q.a + 1.6) piksele(d).sypnij(t, tusz, { a: q.a, kolor: kol, dl: 0.16, v: 10, g: 95, bok: kom * 1.0 })
  })
}

/** Przejście: z kadru wypadają pola, jak piksele z litery; za nimi jest następna scena. */
const NP = [16, 9]
const wypada = (B: Budowa, a: number, dl = 0.5): Ujecie['sc'] => {
  B.dz('kaseta', a + 0.35 * dl, 0.45)
  B.dz('klik', a + 0.8 * dl, 0.6)
  const K = 120
  return (t) => {
    if (t >= a + dl) return null
    let s = ''
    for (let i = 0; i < NP[0]; i++)
      for (let j = 0; j < NP[1]; j++) {
        const o = 0.62 * (0.75 * los(i * 7 + 3, j * 5 + 1) + 0.25 * (j / NP[1]))
        const u = k((t - a) / dl, o, o + 0.38, IN)
        if (u > 0) s += `M${i * K} ${j * K}h${K}v${(K * u).toFixed(1)}h${-K}Z`
      }
    return s || 'M0 0Z'
  }
}

// ───────────────────────── nakładki ─────────────────────────

/** żółte ramki wokół ubytków na płytce ekranu */
const Ramki: React.FC<{ U: Ubytek[]; x: number; y: number; w: number; u: (i: number) => number; kryc: number }> = ({ U, x, y, w, u, kryc }) => {
  const s = w / LCD_W
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      {U.map(([a, b, c, d], i) => {
        const v = u(i)
        if (v <= 0.01) return null
        const z = lerp(26, 5, v)
        return <rect key={i} x={x + a * s - z} y={y + b * s - z} width={(c - a) * s + 2 * z} height={(d - b) * s + 2 * z} rx={8} fill="none" stroke={ZOLTE} strokeWidth={9} opacity={clamp01(v * 3)} />
      })}
    </svg>
  )
}
/** skala kontrastu od 3 do 15: trzynaście pól pod ekranem */
const Skala: React.FC<{ v: number; x: number; y: number; w: number; u: number; wy: number }> = ({ v, x, y, w, u, wy }) => {
  const N = 13
  const r = 8
  const b = (w - (N - 1) * r) / N
  return (
    <div style={{ position: 'absolute', left: x, top: y + 60 * (1 - u) + 40 * wy, width: w, opacity: clamp01(u * 2) * (1 - wy), fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: -20, top: -18, width: w + 40, height: b + 96, background: BIEL, borderRadius: 20, boxShadow: '0 14px 36px rgba(19,32,43,.2)' }} />
      {Array.from({ length: N }, (_, i) => (
        <React.Fragment key={i}>
          <div style={{ position: 'absolute', left: i * (b + r), top: 0, width: b, height: b, background: '#D5DDE2' }} />
          <div style={{ position: 'absolute', left: i * (b + r), top: 0, width: b, height: b, background: INK, transform: `scale(${clamp01(v - 2 - i)})` }} />
        </React.Fragment>
      ))}
      {[3, 15].map((n) => <div key={n} style={{ position: 'absolute', left: (n - 3) * (b + r), top: b + 12, width: b, textAlign: 'center', fontSize: 46, fontWeight: 750, lineHeight: 1, color: TUSZ }}>{n}</div>)}
    </div>
  )
}
/** trzydzieści sekund jako trzydzieści pól: wypadają po kolei */
const Sekundy: React.FC<{ t: number; a: number; b: number; x: number; y: number; wy: number }> = ({ t, a, b, x, y, wy }) => {
  const [K, R] = [64, 10]
  const we = k(t, a - 0.34, a - 0.04, SPR)
  const zost = 30 - Math.floor(30 * clamp01((t - a) / (b - a)))
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: clamp01(we * 3) * (1 - wy), transform: `scale(${lerp(0.8, 1, we)})`, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: -34, top: -34, width: 10 * (K + R) - R + 68, height: 3 * (K + R) + 170, background: BIEL, borderRadius: 26, boxShadow: '0 18px 46px rgba(19,32,43,.26)' }} />
      {/* pola spadają za dolną część tabliczki, więc liczba jest zawsze odsłonięta */}
      <div style={{ position: 'absolute', left: 0, top: -34, width: 10 * (K + R) - R, height: 34 + 3 * (K + R), overflow: 'hidden' }}>
      {Array.from({ length: 30 }, (_, i) => {
        const o = a + ((b - a) * (29 - i)) / 30 // od końca
        const v = Math.max(0, t - o)
        const Y = 1500 * v * v
        if (Y > 3 * (K + R)) return null
        return <div key={i} style={{ position: 'absolute', left: (i % 10) * (K + R), top: 34 + Math.floor(i / 10) * (K + R) + Y, width: K, height: K, background: INK }} />
      })}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 3 * (K + R) + 8, width: 10 * (K + R) - R, textAlign: 'center', fontSize: 96, fontWeight: 800, lineHeight: 1, color: TUSZ, letterSpacing: '-0.02em' }}>{zost} s</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const { DP, DIODY } = kadry200(H)
  const [s2, s3, s4, s5, s6, s7, s8] = [2, 3, 4, 5, 6, 7, 8].map(S)

  // ───── chwile ─────
  const li = T(1, 'liter')
  const fra = T(1, 'fragmentów')
  const X2 = s2 - 0.1
  const kon3 = T(3, 'kontrast')
  const [od3, do15] = [T(3, 'trzech'), T(3, 'piętnastu')]
  const X4 = s4 - 0.08
  const WYL = T(4, 'wyłącz') + 0.3
  const X4B = T(4, 'wyłącz') - 0.34
  const WL = T(4, 'włącz') + 0.12
  const X5 = s5 - 0.1
  const ZIE = T(6, 'zielony') - 0.06
  const ZOL = T(6, 'żółta') - 0.06
  const CZE = T(6, 'czerwony') - 0.06
  const MOC = s7 + 0.5
  const got = T(7, 'gotowe')
  const X8 = s8 - 0.06
  const miej = T(8, 'miejscu')
  const wys = T(8, 'uszkodzony')
  const WYM = T(8, 'trzeba') - 0.02
  const zgl = T(8, 'zgłoś')

  // ───── ubytki na ekranie: wypadają w scenie 1, wracają w scenie 7, w scenie 8 znowu są ─────
  const D1: Dziura[] = [...LITERY.map((u, i): Dziura => ({ u, a: [li - 0.3, li - 0.04, li + 0.2][i] })), ...KAWALKI.map((u, i): Dziura => ({ u, a: [fra - 0.22, fra, fra + 0.16, fra + 0.32][i] }))]
  const D7: Dziura[] = DZIURY.map((u, i) => ({ u, a: 0, b: MOC + 0.08 + 0.06 * i }))

  // ───── stan ─────
  const DR = [T(5, 'drukować') - 0.1, T(5, 'dalej') + 0.5]
  const druk = (d: Drukarka, p: number, kawalek = 5.7) => d.etykiety({ posuw: p, wystaje: -0.2 + Math.min(p, kawalek), druk: 'druk', ugiecie: 0.6 })
  const kabel = (d: Drukarka) => {
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
  }

  // ═════ 1. Wielka nazwa gubi kawałki, potem to samo dzieje się na ekranie: całe litery i fragmenty ═════
  const K1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 112, cel: [0, 21.8, 0], fov: 28 },
    { t: 1.5, az: -11, el: 6, d: 105, cel: [0, 22, 0], fov: 28 },
    { t: s2 + 0.4, az: -3, el: 6, d: 99, cel: [0, 22.2, 0], fov: 28 },
  ]
  const kam1 = (t: number) => lot(t, K1, { dryf: 0.4 })
  const w1 = haslo({ tx: H.w, ref: lot(2.4, K1, { dryf: 0 }), gora: GORA200, szer: 0.62 })
  const KW: Kawal[] = [
    { r: [-0.06, 0.066, -0.16, 0.34], a: 0.55 },
    { r: [0.235, 0.385, -0.16, 0.36], a: 0.85 },
    { r: [0.5, 0.6, 0.62, 1.18], a: 1.12 },
    { r: [0.69, 0.803, -0.16, 0.36], a: li - 0.24 },
    { r: [0.9, 1.06, 0.5, 1.18], a: li + 0.1 },
    { r: [0.352, 0.41, 0.66, 1.18], a: fra - 0.04 },
  ]
  const p1: Poza = (d, t) => {
    const c = kam1(t)
    panel(d, GOTOWA)
    naEkranie3(d, ekranZ(RDY, otwarte(t, D1)))
    kabel(d)
    druk(d, 0)
    const ust = jasno(cien(c))
    ubytki(d, t, w1, H.w, KW, TUSZ, ust.tlo) // najpierw: pierwszy pomiar słowa chowa jego siatkę
    w1(d, c, 1, TUSZ)
    return { kadr: c, ust }
  }
  B.ujecie({ od: 0, poza: p1 })
  const P1 = { x: 84, y: 480, w: 540 }
  ekranObok(B, { a: 1.3, b: X2 + 0.42, rys: (c, t) => rysDziury(c, t, RDY, D1), skad: kam1, ...P1 })
  B.napis('brakuje liter', li - 0.2, T(1, 'albo') + 0.06, { x: P1.x + P1.w / 2, y: P1.y + 412, rozm: 54 })
  B.napis('brakuje fragmentów', T(1, 'ich') - 0.02, X2, { x: P1.x + P1.w / 2, y: P1.y + 412, rozm: 54 })
  for (const q of KW) B.dz('klik', q.a + 0.04, 0.7)
  for (const a of [0.55, 0.85, 1.12]) B.dz('kaseta', a + 0.5, 0.35)
  for (const q of D1) B.dz('klik', q.a + 0.05, 0.6)

  // ═════ 2–3. Menu narzędzi: kontrast zmienia zaczernienie, ale dziury zostają ═════
  const K2: Kl[] = [
    { t: X2, az: -9, el: 5, d: DP * 1.04, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: s3, az: 0, el: 5, d: DP * 0.98, cel: [-8.05, 19.1, 21.4], fov: 28 },
    { t: s4 + 0.4, az: 7, el: 5, d: DP, cel: [-8.05, 19.1, 21.4], fov: 28 },
  ]
  const kam2 = (t: number) => wBok(lot(t, K2, { dryf: 0.5 }), 0.23)
  const nar = T(2, 'narzędzia')
  const DOL = [od3 - 0.5, od3 + 0.06] // 13 → 3
  const GOR = [do15 - 0.3, do15 + 0.24] // 3 → 15
  const kontrast = (t: number) => {
    const st = T(3, 'strzałkami')
    if (t < st) return 13
    if (t < DOL[0]) return t < st + 0.2 ? 14 : t < st + 0.4 ? 13 : 13
    if (t < GOR[0]) return Math.round(lerp(13, 3, clamp01((t - DOL[0]) / (DOL[1] - DOL[0]))))
    return Math.round(lerp(3, 15, clamp01((t - GOR[0]) / (GOR[1] - GOR[0]))))
  }
  const blady = (v: number) => Math.round(clamp01((12 - v) / 9) * 82) / 100
  const KR: { t: number; kl: number; lcd: StanLcd }[] = [
    { t: T(2, 'lewy') + 0.16, kl: KL.lewy, lcd: { menu: 0 } },
    { t: T(2, 'wejdź') + 0.02, kl: KL.wPrawo, lcd: { menu: 1 } },
    { t: nar + 0.34, kl: KL.ok, lcd: { a: 'PRINT INFORMATION', b: 'SETTINGS', strzalki: true } },
    { t: kon3 - 0.02, kl: KL.wPrawo, lcd: poz('LCD CONTRAST', '13') },
  ]
  const lcd2 = (t: number): StanLcd => {
    if (t >= T(3, 'strzałkami')) {
      const v = kontrast(t)
      const b = blady(v)
      return { ...poz('LCD CONTRAST', String(v)), ...(b ? { blady: b } : {}) }
    }
    let s: StanLcd = RDY
    for (const z of KR) if (t >= z.t + 0.07) s = z.lcd
    return s
  }
  const st3 = T(3, 'strzałkami')
  const TRZ: [number, number, number][] = [[KL.wGore, st3 - 0.02, st3 + 0.1], [KL.wDol, st3 + 0.2, st3 + 0.32], [KL.wDol, DOL[0], DOL[1]], [KL.wGore, GOR[0], GOR[1]]]
  const p2: Poza = (d, t) => {
    panel(d, GOTOWA)
    naEkranie3(d, ekranZ(lcd2(t), DZIURY))
    kabel(d)
    druk(d, 0)
    for (const z of KR) if (Math.abs(t - z.t) < 0.5) d.wcisnij(z.kl, wcis(t, z.t))
    for (const [i, a, b] of TRZ) if (t > a - 0.1 && t < b + 0.2) d.wcisnij(i, k(t, a - 0.06, a + 0.04, IN) * (1 - k(t, b + 0.02, b + 0.14, OUT)))
    const c = kam2(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X2, sc: wypada(B, X2), poza: p2 })
  const [MX, MY, MW] = [96, 216, 800]
  ekranObok(B, { a: X2 + 0.46, b: X4 + 0.02, rys: (c, t) => (t > st3 - 0.05 ? c.drawImage(ekranZ(lcd2(t), DZIURY), 0, 0, LCD_W, LCD_H) : trescZ(lcd2, DZIURY)(c, t)), skad: kam2, x: MX, y: MY, w: MW, wDl: 0.44 })
  for (const z of KR) {
    B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.12, poza: p2 })
    B.dz('dotyk', z.t, 0.9)
    B.dz('klik', z.t + 0.02, 0.6)
  }
  for (const [i, a, b] of TRZ) {
    B.R.push({ i, od: a - 0.04, doo: b, poza: p2 })
    B.dz('dotyk', a, 0.8)
  }
  B.dz('licznik', DOL[0] + 0.2, 0.6)
  B.dz('licznik', GOR[0] + 0.2, 0.7)
  const NAD = { x: MX + MW / 2, y: MY - 136, rozm: 56 }
  B.napis('narzędzia', nar - 0.04, s3 - 0.02, NAD)
  B.napis('kontrast ekranu', kon3 + 0.06, X4 - 0.1, NAD)
  B.N.push({ od: T(3, 'zmieniasz') - 0.1, doo: X4 + 0.1, el: (t) => <Skala v={kontrast(t)} x={MX + 20} y={MY + 582} w={MW - 40} u={k(t, T(3, 'zmieniasz') - 0.1, T(3, 'zmieniasz') + 0.26, OUT)} wy={k(t, X4 - 0.26, X4 - 0.04, IN)} /> })

  // ═════ 4. Dziury zostały; wyłączenie: z ekranu spadają wszystkie piksele, pół minuty, włączenie ═════
  const K4: Kl[] = [
    { t: X4, az: 14, el: 7, d: 92, cel: [0, 17.6, 0], fov: 28 },
    { t: X4B + 0.4, az: 7, el: 6, d: 82, cel: [0, 17.8, 0], fov: 28 },
  ]
  const kam4 = (t: number) => wBok(lot(t, K4, { dryf: 0.5 }), 0.22)
  const p4: Poza = (d, t) => {
    panel(d, GOTOWA)
    naEkranie3(d, ekranZ(RDY, DZIURY))
    kabel(d)
    druk(d, 0)
    const c = kam4(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X4, sc: wypada(B, X4, 0.44), poza: p4 })
  const [QX, QY, QW] = [96, 250, 800]
  const okr = (t: number) => (t < WYL ? 'praca' : t < WL + 0.35 ? 'ciemny' : t < WL + 0.95 ? 'logo' : 'praca')
  const rys4 = (c: CanvasRenderingContext2D, t: number) => {
    const o = okr(t)
    if (o === 'ciemny') {
      c.drawImage(ekranZ({ a: ' ', b: ' ', lewy: ' ' }, [[0, 0, LCD_W, LCD_H]]), 0, 0, LCD_W, LCD_H)
      c.fillStyle = '#BBC4B3'
      c.fillRect(0, 0, LCD_W, LCD_H)
      c.fillStyle = `rgba(18,24,18,${0.42 * k(t, WYL, WYL + 0.3)})`
      c.fillRect(0, 0, LCD_W, LCD_H)
      leca(c, t, ciemne(RDY).filter(([x, y]) => !DZIURY.some((u) => x >= u[0] - 1 && x < u[2] && y >= u[1] - 1 && y < u[3])), WYL, 1, 0.26)
      return
    }
    const { st, u } = swiezo(okr, t)
    const ob = (q: string) => () => {
      if (q !== 'ciemny') return void c.drawImage(ekranZ(q === 'logo' ? { logo: true } : RDY, DZIURY), 0, 0, LCD_W, LCD_H)
      c.fillStyle = '#737C6D'
      c.fillRect(0, 0, LCD_W, LCD_H)
    }
    odswiez(c, t < WYL ? 1 : u, ob(st), ob(o))
  }
  ekranObok(B, { a: X4 + 0.16, b: X5 + 0.02, rys: rys4, skad: kam4, x: QX, y: QY, w: QW, wDl: 0.44 })
  const nie = T(4, 'niepełne')
  B.N.push({ od: T(4, 'litery'), doo: X4B + 0.2, el: (t) => <Ramki U={DZIURY} x={QX} y={QY + kolysz(t)} w={QW} u={(i) => k(t, T(4, 'dalej') - 0.02 + i * 0.06, T(4, 'dalej') + 0.18 + i * 0.06, OUT)} kryc={1 - k(t, X4B, X4B + 0.18)} /> })
  B.napis('litery dalej niepełne', T(4, 'litery') + 0.02, X4B - 0.02, { x: QX + QW / 2, y: QY - 136, rozm: 56 })
  DZIURY.forEach((_, i) => B.dz('klik', T(4, 'dalej') + i * 0.06, 0.35))
  const WZ = zlacza(H.w).wlacznik
  const K4B: Kl[] = [
    { t: X4B, az: -146, el: 10, d: 34, cel: [WZ[0], WZ[1], WZ[2]], fov: 28 },
    { t: WYL, az: -155, el: 8, d: 25, cel: [WZ[0], WZ[1], WZ[2]], fov: 28 },
    { t: WL, az: -160, el: 7, d: 22, cel: [WZ[0], WZ[1], WZ[2]], fov: 28 },
    { t: s5 + 0.4, az: -165, el: 7, d: 23, cel: [WZ[0], WZ[1], WZ[2]], fov: 28 },
  ]
  const p4B: Poza = (d, t) => {
    const on = 1 - k(t, WYL - 0.03, WYL + 0.03, (x) => x) + k(t, WL - 0.03, WL + 0.03, (x) => x)
    d.dod.wlacznik(on)
    kabel(d)
    const c = wBok(lot(t, K4B, { dryf: 0.5 }), 0.24)
    return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 14, cienCel: WZ }) }
  }
  B.ujecie({ od: X4B, sc: wypada(B, X4B, 0.44), poza: p4B })
  const min = T(4, 'pół')
  B.napis('wyłącz', T(4, 'wyłącz') + 0.04, T(4, 'poczekaj') - 0.1, { x: QX + QW / 2, y: QY - 136, rozm: 56 })
  B.napis('włącz', WL - 0.12, X5 - 0.02, { x: QX + QW / 2, y: QY - 136, rozm: 56 })
  B.N.push({ od: T(4, 'poczekaj') - 0.1, doo: WL + 0.1, el: (t) => <Sekundy t={t} a={min - 0.12} b={T(4, 'włącz') - 0.12} x={QX + QW / 2 - 365} y={QY + 90} wy={k(t, T(4, 'włącz') - 0.08, WL)} /> })
  B.dz('przelacznik', WYL, 1)
  B.dz('kaseta', WYL + 0.34, 0.6)
  B.dz('licznik', min + 0.2, 0.7)
  B.dz('przelacznik', WL, 1)
  B.dz('prad', WL + 0.1, 0.35)

  // ═════ 5. Drukarka drukuje dalej; stan pokazują diody ═════
  const DB: V3 = [DIODY[0], DIODY[1] - 0.5, DIODY[2]]
  const K5: Kl[] = [
    { t: X5, az: -15, el: 8, d: 100, cel: [0, 16.6, 2], fov: 28 },
    { t: T(5, 'dalej') + 0.3, az: -8, el: 7, d: 88, cel: [0, 16.4, 3], fov: 28 },
    { t: T(5, 'diody') - 0.16, az: -5, el: 5, d: 15.5, cel: DB, fov: 28 },
    { t: ZIE + 0.1, az: -2, el: 5, d: 14.6, cel: DB, fov: 28 },
    { t: ZIE + 0.72, az: -9, el: 6, d: 106, cel: [0, 21.8, 0], fov: 28 },
    { t: ZOL - 0.1, az: -4, el: 6, d: 103, cel: [0, 21.9, 0], fov: 28 },
    { t: CZE - 0.1, az: 5, el: 6, d: 102, cel: [0, 21.9, 0], fov: 28 },
    { t: MOC + 0.1, az: 11, el: 6, d: 103, cel: [-4, 21.9, 0], fov: 28 },
    { t: s8 + 0.4, az: 16, el: 6, d: 101, cel: [-6, 22, 0], fov: 28 },
  ]
  const kam5 = (t: number) => lot(t, K5, { dryf: 0.4 })
  const ref5 = (t: number) => lot(t, K5, { dryf: 0 })
  const [gt, pa, bl0] = [T(6, 'gotowa'), T(6, 'pauza'), T(6, 'błąd')]
  const L1 = [ZIE + 0.5, gt + 0.04] // piksele z diody w słowo
  const L2 = [ZOL + 0.3, Math.max(pa, ZOL + 0.8)]
  const L3 = [CZE + 0.36, bl0 - 0.06]
  const L4 = [MOC + 0.1, got - 0.02]
  const wGot = haslo({ tx: 'GOTOWA', ref: ref5(gt + 0.4), gora: GORA200, szer: 0.62 })
  const wPau = haslo({ tx: 'PAUZA', ref: ref5(pa + 0.6), gora: GORA200, szer: 0.6 })
  const wBla = haslo({ tx: 'BŁĄD', ref: ref5(bl0 + 0.3), gora: GORA200 + 4.6, szer: 0.5 })
  const wKon = haslo({ tx: 'GOTOWE', ref: ref5(got + 0.2), gora: GORA200, szer: 0.62 })
  /** kostki startują z diody i układają się w słowo */
  const zDiody = (i: number, n: number): Uklad => ({ p: Array.from({ length: n }, (_, j): V3 => [LED(i)[0] + 0.5 * (los(j, 1) - 0.5), LED(i)[1] + 0.2 * (los(j, 2) - 0.5), LED(i)[2] + 0.2]), bok: 0.09, a: 0 })
  const nad = (z: V3, u: V3, i: number): [V3, V3] => [[z[0] + 9 * (los(i, 2) - 0.5), z[1] + 8 + 8 * los(i, 3), z[2] + 10 + 8 * los(i, 4)], [u[0] + 8 * (los(i, 5) - 0.5), u[1] + 8 + 6 * los(i, 6), u[2] + 16]]
  const obok = (m: Uklad) => (z: V3, u: V3, i: number): [V3, V3] => { const h = 3 + 9 * los(i, 7); const s = [Math.sin(m.a), Math.cos(m.a)]; return [[z[0] + h * 0.7 * s[0], z[1] + h * 0.5, z[2] + h * 0.7 * s[1]], [u[0] + h * 0.7 * s[0], u[1] + h * 0.5, u[2] + h * 0.7 * s[1]]] }
  const stoi = (t: number, a: number, b: number) => k(t, a - 0.05, a + 0.05, (v) => v) * (1 - k(t, b, b + 0.04, (v) => v))
  type Kol = 'j' | 'g' | 'y' | 'r'
  const st6 = (t: number): St[] => (t < ZOL ? GOTOWA : t < CZE ? PAUZA : t < MOC ? ['r', null, null, null, null] : GOTOWA)
  const posuw = (t: number) => {
    // drukuje w scenie 5 i przy zielonym STATUS, przy pauzie etykieta staje w połowie
    if (t < ZIE + 0.7) return bieg(t, DR[0], DR[1] + 0.3, 9)
    return 9 * bieg(1e3, 0, 1, 1) * 0 + bieg(1e3, DR[0], DR[1] + 0.3, 9) + bieg(t, ZIE + 0.8, ZOL + 0.04, 6)
  }
  const LCD6 = (t: number) => (t >= CZE && t < MOC ? BLEDY.pamiec.lcd : RDY)
  const p5 = (kol: Kol): Poza => (d, t) => {
    const c = kam5(t)
    panel(d, st6(t))
    naEkranie3(d, ekranZ(LCD6(t), t < MOC ? DZIURY : otwarte(t, D7)))
    kabel(d)
    const p = posuw(t)
    d.etykiety({ posuw: p, wystaje: -0.2 + Math.min(p, 9.2), druk: 'druk', ugiecie: 0.62 })
    const px = piksele(d)
    if (kol === 'g' && t < ZOL + 0.7) {
      const m = miejsceSlowa(d, wGot, 'GOTOWA')
      if (t > L1[0] && t < L1[1] + 0.06) px.lec(t, zDiody(0, 60), m, { a: L1[0], b: L1[1], k0: '#BFF3CF', k1: BIEL, luk: nad })
      wGot(d, c, stoi(t, L1[1], ZOL + 0.6), BIEL)
    }
    if (kol === 'y') {
      const [m0, m1] = [miejsceSlowa(d, wGot, 'GOTOWA'), miejsceSlowa(d, wPau, 'PAUZA')]
      if (t >= L2[0] && t < L2[1] + 0.06) px.lec(t, m0, m1, { a: L2[0], b: L2[1], k0: BIEL, k1: TUSZ, luk: obok(m0) })
      wGot(d, c, t < L2[0] ? 1 : 0, BIEL)
      wPau(d, c, stoi(t, L2[1], CZE + 0.6), TUSZ)
    }
    if (kol === 'r') {
      const [m0, m1] = [miejsceSlowa(d, wPau, 'PAUZA'), miejsceSlowa(d, wBla, 'BŁĄD')]
      if (t >= L3[0] && t < L3[1] + 0.06) px.lec(t, m0, m1, { a: L3[0], b: L3[1], k0: TUSZ, k1: BIEL, luk: obok(m0) })
      wPau(d, c, t < L3[0] ? 1 : 0, TUSZ)
      wBla(d, c, stoi(t, L3[1], MOC + 0.6), BIEL)
    }
    if (kol === 'g' && t >= MOC - 0.02) {
      const [m0, m1] = [miejsceSlowa(d, wBla, 'BŁĄD'), miejsceSlowa(d, wKon, 'GOTOWE')]
      if (t >= L4[0] && t < L4[1] + 0.06) px.lec(t, m0, m1, { a: L4[0], b: L4[1], k0: BIEL, k1: BIEL, luk: obok(m0) })
      wBla(d, c, t < L4[0] ? 1 : 0, BIEL)
      wKon(d, c, stoi(t, L4[1], 1e3), BIEL)
    }
    return { kadr: c, ust: kol === 'j' ? jasno(cien(c)) : kol === 'r' ? czerwono(cien(c)) : zalane(kol === 'g' ? ZIEL : ZOLTE, cien(c)) }
  }
  B.ujecie({ od: X5, sc: wypada(B, X5), poza: p5('j') })
  B.napis('drukowanie działa dalej', T(5, 'możesz') - 0.02, T(5, 'co') - 0.12)
  B.napis('stan pokazują diody', T(5, 'ważne') - 0.02, ZIE - 0.04)
  B.dz('druk', DR[0], 0.5, { dl: DR[1] + 0.3 - DR[0] })
  B.dz('wysun', T(5, 'pokażą') + 0.1, 0.5)

  // ═════ 6. Zielony STATUS, żółta PAUSE, czerwony STATUS: kolor z diody zalewa kadr, słowa układają się z pikseli ═════
  B.ujecie({ od: ZIE, doo: ZOL + 0.5, krag: { p: LED(0), dl: 0.5 }, poza: p5('g') })
  B.ujecie({ od: ZOL, doo: CZE + 0.5, krag: { p: LED(1), dl: 0.42 }, poza: p5('y') })
  B.ujecie({ od: CZE, doo: MOC + 0.5, krag: { p: LED(0), dl: 0.42 }, poza: p5('r') })
  const PD = { dx: -300, dy: 210 }
  B.podpis('zielony STATUS', LED(0), ZIE + 0.74, ZOL - 0.06, PD.dx, PD.dy)
  B.podpis('żółta PAUSE', LED(1), ZOL + 0.44, CZE - 0.06, PD.dx, PD.dy)
  B.podpis('czerwony STATUS', LED(0), CZE + 0.44, MOC - 0.1, PD.dx, PD.dy)
  B.napis('druk zatrzymany', T(6, 'druk') - 0.02, CZE - 0.06, { x: 1560, y: 900 })
  for (const [a, b] of [[ZIE, L1], [ZOL, L2], [CZE, L3], [MOC, L4]] as [number, number[]][]) {
    B.dz('lampka', a, 1)
    B.dz('uderzenie', a + 0.06, 0.9)
    B.dz('licznik', b[0] + 0.2, 0.4)
    B.dz('uderzenie', b[1], 0.9)
  }
  B.dz('druk', ZIE + 0.8, 0.4, { dl: ZOL + 0.04 - ZIE - 0.8 })
  B.dz('klik', ZOL + 0.04, 0.7)

  // ═════ 7. Piksele wracają na miejsca, wszystkie litery są całe ═════
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.42 }, poza: p5('g') })
  const P7 = { x: 70, y: 480, w: 520 }
  ekranObok(B, { a: MOC - 0.22, b: X8 + 0.4, rys: (c, t) => (t < MOC ? c.drawImage(ekranZ(LCD6(t), DZIURY), 0, 0, LCD_W, LCD_H) : rysDziury(c, t, RDY, D7)), skad: kam5, ...P7, wDl: 0.4 })
  B.napis('wszystkie litery całe', T(7, 'litery') + 0.1, X8, { x: P7.x + P7.w / 2, y: P7.y + 399, rozm: 50 })
  D7.forEach((q) => B.dz('klik', q.b! + 0.38, 0.5))

  // ═════ 8. Treść się zmienia, dziury stoją w miejscu: wyświetlacz do wymiany ═════
  const K8: Kl[] = [
    { t: X8, az: -14, el: 6, d: 92, cel: [0, 17.6, 0], fov: 28 },
    { t: wys, az: -8, el: 5, d: 66, cel: [-3, 19, 4], fov: 28 },
    { t: zgl + 0.4, az: -4, el: 5, d: 46, cel: [-6, 21, 10], fov: 28 },
  ]
  const kam8 = (t: number) => wBok(lot(t, K8, { dryf: 0.5 }), 0.24)
  const zaw = T(8, 'zawsze')
  const TRE: [number, StanLcd][] = [[X8, RDY], [zaw - 0.12, { menu: 0 }], [T(8, 'tym') + 0.02, poz('LCD CONTRAST', '13')], [miej + 0.06, RDY]]
  const tresc = (t: number) => TRE.reduce((s, q) => (t >= q[0] ? q[1] : s), RDY)
  const STA = WYM - 0.26 // stary wyświetlacz spada
  const NOW = WYM - 0.08 // nowy wjeżdża z prawej
  const WRA = zgl - 0.06
  const p8: Poza = (d, t) => {
    panel(d, GOTOWA)
    naEkranie3(d, ekranZ(tresc(t), t < WRA - 0.02 ? DZIURY : []))
    kabel(d)
    druk(d, 0)
    const c = kam8(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: X8, sc: wypada(B, X8), poza: p8 })
  const [RX, RY, RW] = [96, 250, 800]
  ekranObok(B, { a: X8 + 0.2, b: STA + 0.5, rys: trescZ(tresc, DZIURY), skad: kam8, x: RX, y: RY, w: RW, dy: (t) => 980 * k(t, STA, STA + 0.4, IN), wDl: 0.001 })
  ekranObok(B, { a: NOW, b: WRA, rys: (c) => c.drawImage(ekranZ(RDY, []), 0, 0, LCD_W, LCD_H), skad: kam8, powrot: kam8, x: RX, y: RY, w: RW, bezWejscia: true, dx: (t) => -1000 * (1 - k(t, NOW, NOW + 0.36, OUT)), wDl: 0.4 })
  B.N.push({ od: zaw - 0.4, doo: STA + 0.1, el: (t) => <Ramki U={DZIURY} x={RX} y={RY + kolysz(t)} w={RW} u={(i) => k(t, zaw - 0.36 + i * 0.04, zaw - 0.14 + i * 0.04, OUT)} kryc={(1 - k(t, STA - 0.14, STA - 0.02)) * (0.75 + 0.25 * impuls(t, miej, 0.4))} /> })
  const NA8 = { x: RX + RW / 2, y: RY - 136, rozm: 56 }
  B.napis('zawsze w tym samym miejscu', zaw - 0.04, wys - 0.14, NA8)
  B.napis('uszkodzony wyświetlacz', wys - 0.02, STA - 0.02, NA8)
  B.napis('wyświetlacz do wymiany', STA + 0.12, zgl - 0.06, NA8)
  TRE.slice(1).forEach(([a]) => B.dz('klik', a, 0.7))
  B.dz('uderzenie', STA + 0.4, 0.7)
  B.dz('wysun', NOW + 0.14, 0.7)
  B.dz('klik', WRA, 0.8)
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

export const Zt230BrakujeZnakow = utworzFilm('ZT230', film)
