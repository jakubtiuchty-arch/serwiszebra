import React, { useLayoutEffect, useRef } from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, k, lerp } from '../hc100/wspolne'
import { IOQ, jasno, lot, type Kl } from './Film'
import { LCD_H, LCD_W, rysujLcd, type StanLcd } from './lcd200'
import { CZERWONY, ET_X, SKOK, SZER, S_CZUJ, ZIELONY, tor, type Drukarka } from './model'
import { EKRAN230, PAR200 } from './obudowa200'
import { Piksele, mozaika, zeSlowa } from './piksele'
import { bl, cien, haslo, otwarta, panel, przesunTasme, wBok, wcis, type Budowa, type Sprzet, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Dodatek do Zestaw.tsx dla serii ZT220 / ZT230: stany diod i ekranu przy każdym błędzie, ekran ZT230 jako płytka 2D,
// okienko z panelem ZT220, menu ZT230, przejścia w kwadratach i kalibracja obu modeli.
// Motyw ekranu i pikseli jest tylko w filmach o ZT230; w filmach o ZT220 (nie ma ekranu) bohaterem są diody.

/** wierzch drukarki do pola gora w haslo() */
export const GORA200 = 28.5
export const INK = '#1B2119'
export const LCD_TLO = '#BBC4B3'
export const RDY: StanLcd = {}
export const PUSTO: StanLcd = { a: ' ', b: ' ' }
export const PUSTA_RAMKA: StanLcd = { ramka: ['', ''] }
export const KAL = 'MEDIA/RIBBON CAL'
export const PODK: StanLcd = { a: KAL, ramka: ['LOAD BACKING', 'REMOVE RIBBON'] }
export const LICZY: StanLcd = { a: KAL, ramka: ['CALIBRATING', 'PLEASE WAIT'] }
export const ZALOZ: StanLcd = { a: KAL, ramka: ['RELOAD ALL', 'CONTINUE'] }
export const GOTOWA: St[] = ['g', null, null, null, null]
export const PAUZA: St[] = ['g', 'y', null, null, null]
export const CIEMNA: St[] = [null, null, null, null, null]

/** numery klawiszy do d.wcisnij, H.GUZ i B.R: PAUSE, FEED, CANCEL w obu modelach; reszta tylko w ZT230 */
export const KL = { pause: 0, feed: 1, cancel: 2, prawy: 3, lewy: 4, wPrawo: 5, wDol: 6, wGore: 7, wLewo: 8, ok: 9 } as const

const mig = (t: number, c: St): St => (bl(t) > 0.5 ? c : null)
/** diody i ekran ZT230 przy każdym błędzie (tabela z instrukcji Zebry); diody mogą migać, więc zależą od czasu */
export const BLEDY: Record<'etykiety' | 'tasma' | 'bezTasmy' | 'otwarta' | 'gilotyna' | 'goraca' | 'termistor' | 'zimna' | 'obca' | 'rozdzielczosc' | 'pamiec' | 'zasilanie', { st: (t: number) => St[]; lcd: StanLcd }> = {
  etykiety: { st: () => ['r', null, null, 'r', null], lcd: { ramka: ['MEDIA OUT', 'LOAD MEDIA'] } },
  tasma: { st: (t) => ['r', null, null, mig(t, 'r'), null], lcd: { ramka: ['ALERT', 'RIBBON OUT'] } },
  bezTasmy: { st: (t) => ['y', null, null, mig(t, 'y'), null], lcd: { ramka: ['WARNING', 'RIBBON IN'] } },
  otwarta: { st: () => ['r', 'y', null, null, null], lcd: { ramka: ['HEAD OPEN', 'CLOSE HEAD'] } },
  gilotyna: { st: () => ['r', 'y', null, null, null], lcd: { ramka: ['CUT ERROR', ' '] } },
  goraca: { st: () => ['y', null, null, null, null], lcd: { ramka: ['PRINT HEAD OVERTEMP', 'PRINTING HALTED'] } },
  termistor: { st: () => ['y', null, null, null, null], lcd: { ramka: ['THERMISTOR', 'REPLACE PRINTHEAD'] } },
  zimna: { st: (t) => [mig(t, 'y'), null, null, null, null], lcd: { ramka: ['HEAD COLD', 'PRINTING HALTED'] } },
  obca: { st: () => ['r', 'r', 'r', null, null], lcd: { ramka: ['PH NOT AUTHENTICATED', 'REPLACE PRINT HEAD'] } },
  rozdzielczosc: { st: (t) => [mig(t, 'r'), null, null, null, null], lcd: { ramka: [' ', ' '] } },
  pamiec: { st: () => ['r', null, null, null, null], lcd: { ramka: ['OUT OF MEMORY', 'STORING GRAPHIC'] } },
  zasilanie: { st: () => ['r', null, null, null, null], lcd: { ramka: ['ERROR CONDITION', 'POWER SUPPLY'] } },
}

/** kadry panelu: PAN = środek panelu od diod po przyciski (z odległości DP widać go w całości), PB = ten sam panel z lewej i miejsce na napis z prawej, ED = ekran z diodami (w ZT220 same diody) */
export const kadry200 = (H: Sprzet) => {
  const [L, G, E] = [H.LED(0), H.GUZ(0), H.EKR]
  const PAN: V3 = [-8.05, (L[1] + G[1]) / 2 - 0.1, (L[2] + G[2]) / 2]
  const DP = (L[1] - G[1] + 3.1) / (2 * Math.tan((14 * Math.PI) / 180))
  const Z220 = H.w === 'ZT220'
  const DIODY: V3 = [H.LED(2)[0], H.LED(2)[1], H.LED(2)[2]]
  return { PAN, DP, PB: [PAN[0] + 0.2 * DP, PAN[1], PAN[2]] as V3, ED: (Z220 ? DIODY : [E[0], E[1] + 0.62, E[2]]) as V3, DIODY, Z220 }
}

// ───────────────────────── piksele, przejścia ─────────────────────────

const PIX = new WeakMap<Drukarka, Piksele>()
/** kostki ekranu ZT230: .lec(t, zLcd(stan), miejsceSlowa(d, w, 'MEDIA OUT'), …) i .sypnij(…) – przykłady w EtykietyLcd.tsx */
export const piksele = (d: Drukarka) => {
  let p = PIX.get(d)
  if (!p) PIX.set(d, (p = new Piksele(d)))
  return p
}
/** układ kostek wielkiego słowa w = haslo({ tx, … }) */
export const miejsceSlowa = (d: Drukarka, w: ReturnType<typeof haslo>, tx: string) => {
  const m = w.miejsce(d)
  return zeSlowa(d, tx, m.poz, m.h, m.a)
}
/** pole sc ujęcia: nowa scena wchodzi kwadratami od punktu p (liczonego w poprzednim kadrze) między a i a + dl */
export const polami = (a: number, p: V3, kadr: (t: number) => Kadr, dl = 0.46) => (t: number) => {
  if (t >= a + dl) return null
  const [x, y] = naEkran(kadr(t), p)
  return mozaika(Math.max(-200, Math.min(2120, x)), Math.max(-200, Math.min(1280, y)), k(t, a, a + dl, (v) => v))
}
export const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}

// ───────────────────────── ekran ZT230 jako płytka 2D ─────────────────────────

type Pkt = [number, number]
export type Rogi = [Pkt, Pkt, Pkt, Pkt] // lewy górny, prawy górny, prawy dolny, lewy dolny
const [PW, PH] = [640, (640 * LCD_H) / LCD_W]
export const prostokat = (x: number, y: number, w: number): Rogi => [[x, y], [x + w, y], [x + w, y + (w * LCD_H) / LCD_W], [x, y + (w * LCD_H) / LCD_W]]
/** przekształcenie płytki PW × PH w dowolny czworokąt (perspektywa) */
const naRogi = ([a, b, c, d]: Rogi) => {
  const [dx1, dy1, dx2, dy2] = [b[0] - c[0], b[1] - c[1], d[0] - c[0], d[1] - c[1]]
  const [sx, sy] = [a[0] - b[0] + c[0] - d[0], a[1] - b[1] + c[1] - d[1]]
  const m = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / m
  const h = (dx1 * sy - sx * dy1) / m
  const w = [(b[0] - a[0] + g * b[0]) / PW, (b[1] - a[1] + g * b[1]) / PW, 0, g / PW, (d[0] - a[0] + h * d[0]) / PH, (d[1] - a[1] + h * d[1]) / PH, 0, h / PH, 0, 0, 1, 0, a[0], a[1], 0, 1]
  return `matrix3d(${w.map((v) => v.toFixed(9)).join(',')})`
}
const MARG = 6 // px płótna
/** płytka z ekranem ZT230 w czterech rogach p; stary → s zmienia się polami, gdy u idzie 0 → 1; ram = czarna ramka 0..1 */
export const Lcd: React.FC<{ s: StanLcd; p: Rogi; stary?: StanLcd; u?: number; ram?: number; kryc?: number }> = ({ s, p, stary, u = 1, ram = 1, kryc = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    // przezroczysty margines wygładza krawędzie płytki, gdy stoi pod kątem
    const [W, He] = [1524, 942]
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.translate(MARG, MARG)
    c.drawImage(rysujLcd(stary && u < 1 ? stary : s, 3), 0, 0, W, He)
    if (stary && u < 1) {
      // nowy komunikat wchodzi polami, jak odświeżany ekran
      const im = rysujLcd(s, 3)
      const [N, M] = [24, 15]
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) if ((i / N) * 0.75 + (((i * 7 + j * 13) % 10) / 10) * 0.25 < u) c.drawImage(im, (i * im.width) / N, (j * im.height) / M, im.width / N, im.height / M, (i * W) / N, (j * He) / M, W / N, He / M)
    }
  })
  const b = ram < 0.03 ? 0 : 22 * ram
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformOrigin: '0 0', transform: naRogi(p), opacity: kryc }}>
      {b > 0 && <div style={{ position: 'absolute', left: -b, top: -b, width: PW + 2 * b, height: PH + 2 * b, background: '#0D0E0F', borderRadius: b * 0.9, boxShadow: `0 ${22 * ram}px ${50 * ram}px rgba(19,32,43,${0.34 * ram})` }} />}
      <canvas ref={ref} width={1524 + 2 * MARG} height={942 + 2 * MARG} style={{ position: 'absolute', left: (-MARG * PW) / 1524, top: (-MARG * PH) / 942, width: PW * (1 + (2 * MARG) / 1524), height: PH * (1 + (2 * MARG) / 942) }} />
    </div>
  )
}
/** rogi wyświetlacza drukarki na ekranie filmu */
export const naPanelu = (c: Kadr): Rogi => {
  const [x0, x1] = EKRAN230.x
  const [y0, y1] = EKRAN230.y
  const z = PAR200.ZT230.zGora
  return [naEkran(c, [x0, y1, z(y1) + 0.06]), naEkran(c, [x1, y1, z(y1) + 0.06]), naEkran(c, [x1, y0, z(y0) + 0.06]), naEkran(c, [x0, y0, z(y0) + 0.06])]
}
export const mieszR = (a: Rogi, b: Rogi, x: number) => a.map((q, i) => [lerp(q[0], b[i][0], x), lerp(q[1], b[i][1], x)]) as Rogi

/** historia ekranu: kolejne stany od chwil t; lcdZ(H, t) daje [teraz, poprzednio, chwila zmiany] */
export type Historia = [number, StanLcd][]
export const lcdZ = (h: Historia, t: number): [StanLcd, StanLcd, number] => {
  let i = 0
  while (i + 1 < h.length && t >= h[i + 1][0]) i++
  return [h[i][1], h[Math.max(0, i - 1)][1], i ? h[i][0] : -9]
}
/**
 * Ekran ZT230 wychodzi z panelu (od a), stoi obok drukarki i wraca dokładnie na swoje miejsce (do b; bez powrotu, gdy powrot = false: zjeżdża w lewo).
 * poza = poza ujęcia, w którym stoi (z jej kadru liczone jest wyjście i powrót), skad = kadr ujęcia, z którego wychodzi, jeśli inny.
 */
export const lcdObok = (B: Budowa, q: { a: number; b: number; h: Historia; poza: Poza; skad?: (t: number) => Kadr; x?: number; y?: number; w?: number; powrot?: boolean; wDl?: number }) => {
  const { a, b, h, poza, skad, x = 84, y = 172, w = 640, powrot = true, wDl = 0.62 } = q
  B.N.push({
    od: a,
    doo: b + (powrot ? 0.26 : 0),
    poza,
    el: (t, c) => {
      const we = k(t, a, a + 0.56, IOQ)
      const wy = k(t, b - wDl, b, powrot ? IO : IN)
      const stoi = prostokat(x - (powrot ? 0 : (w + x + 80) * wy), y + 5 * Math.sin(t * 1.3), w)
      const p = powrot && wy > 0 ? mieszR(stoi, naPanelu(c), wy) : mieszR(naPanelu(skad ? skad(t) : c), stoi, we)
      const [s, st, c0] = lcdZ(h, t)
      return <Lcd s={s} stary={st} u={k(t, c0, c0 + 0.22, (v) => v)} p={p} ram={powrot && wy > 0 ? 1 - wy : we} kryc={powrot ? 1 - k(t, b + 0.02, b + 0.24, (v) => v) : 1} />
    },
  })
  B.dz('wysun', a + 0.16, 0.7)
  B.dz('wysun', b - 0.3, 0.5)
}
/** obraz jak na ekranie ZT230 (dwa tony): raz na film dodać <FiltrLcd/> do B.N na czas sceny i dać ujęciu styl: () => ({ filter: 'url(#lcd230)' }) */
export const FiltrLcd = () => (
  <svg width={0} height={0} style={{ position: 'absolute' }}>
    <filter id="lcd230" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" />
      <feComponentTransfer>
        <feFuncR type="table" tableValues=".106 .106 .2 .5 .72 .765" />
        <feFuncG type="table" tableValues=".129 .129 .23 .54 .755 .796" />
        <feFuncB type="table" tableValues=".098 .098 .19 .47 .69 .733" />
      </feComponentTransfer>
    </filter>
  </svg>
)

// ───────────────────────── okienko z panelem (ZT220) ─────────────────────────

/**
 * Prostokątne okienko z prawdziwym panelem drukarki obok głównej sceny: wjeżdża z lewej w chwili a, zjeżdża w b.
 * st = diody, guz = przyciski [numer, od, do] wciśnięte w tym czasie (z żółtą ramką). Zwraca pozę panelu (np. do podpisów: { poza }).
 */
export const panelObok = (B: Budowa, q: { a: number; b: number; st: (t: number) => St[]; guz?: [number, number, number][]; lcd?: (t: number) => StanLcd; x?: number; y?: number; w?: number; h?: number; az?: number }) => {
  const { a, b, st, guz = [], lcd, x = 84, y = 172, w = 640, h = 400, az = -5 } = q
  const { PAN, DP } = kadry200(B.H)
  // cały panel (ok. 7,2 cm w poziomie, w pionie od diod po przyciski) mieści się w okienku
  const D = DP * (1080 / h) * Math.max(1, (7.2 * h) / w / (2 * DP * Math.tan((14 * Math.PI) / 180)))
  const wys = 2 * D * Math.tan((14 * Math.PI) / 180) // cm na 1080 px w płaszczyźnie panelu
  const cel: V3 = [PAN[0], PAN[1] - 0.32 + ((y + h / 2 - 540) / 1080) * wys, PAN[2]]
  const poza: Poza = (d, t) => {
    panel(d, st(t))
    if (lcd) d.lcd(lcd(t))
    for (const [i, od, doo] of guz) d.wcisnij(i, k(t, od - 0.06, od + 0.04, IN) * (1 - k(t, doo + 0.02, doo + 0.16, OUT)))
    const c = wBok(lot(t, [{ t: a, az: az - 4, el: 5, d: D * 1.04, cel, fov: 28 }, { t: b, az: az + 5, el: 5, d: D, cel, fov: 28 }], { dryf: 0.4 }), (x + w / 2 - 960) / 1920)
    return { kadr: c, ust: jasno(cien({ ...c })) }
  }
  const dx = (t: number) => -(x + w + 60) * (1 - k(t, a, a + 0.5, OUT) + k(t, b - 0.36, b, IN))
  B.ujecie({ od: a, doo: b, poza, styl: (t) => ({ clipPath: `inset(${y}px ${1920 - x - w}px ${1080 - y - h}px ${x}px round 26px)`, transform: `translateX(${dx(t).toFixed(2)}px)` }) })
  B.N.push({ od: a, doo: b, poza, el: (t) => <div style={{ position: 'absolute', left: x - 9, top: y - 9, width: w, height: h, boxSizing: 'content-box', border: '9px solid #0D0E0F', borderRadius: 34, transform: `translateX(${dx(t).toFixed(2)}px)`, boxShadow: '0 22px 50px rgba(19,32,43,.3)' }} /> })
  for (const [i, od, doo] of guz) {
    B.R.push({ i, od, doo: Math.max(doo, od + 0.14), poza })
    B.dz('dotyk', od, 1)
    B.dz('klik', od + 0.02, 0.8)
  }
  B.dz('wysun', a + 0.16, 0.6)
  return { poza }
}

// ───────────────────────── menu ZT230 ─────────────────────────

/** jeden krok: w chwili t naciśnięty klawisz kl (KL.lewy, KL.wDol, KL.ok …), ekran zmienia się w lcd */
export type KrokMenu = { t: number; kl: number; lcd: StanLcd }
/** ekran pozycji menu: nazwa i wartość ze strzałkami ▼▲ */
export const poz = (a: string, b: string): StanLcd => ({ a, b, strzalki: true })
/**
 * Menu ZT230: z prawej panel z klawiszami (naciskane po kolei, z ramką), z lewej duży ekran, który wychodzi z panelu i wraca.
 * Pierwszy krok to zwykle KL.lewy → { menu: 0 }. Zwraca pozę panelu.
 */
export const menu200 = (B: Budowa, q: { a: number; b: number; start?: StanLcd; kroki: KrokMenu[]; st?: St[]; sc?: Ujecie['sc']; krag?: Ujecie['krag']; doo?: number; skad?: (t: number) => Kadr; powrot?: boolean; x?: number; w?: number; opoz?: number }) => {
  const { a, b, start = RDY, kroki, st = GOTOWA, powrot = true, x = 96, w = 800 } = q
  const { DP } = kadry200(B.H)
  const h: Historia = [[-9, start], ...kroki.map((z): [number, StanLcd] => [z.t + 0.08, z.lcd])]
  const cel: V3 = [-8.05, 19.1, 21.4]
  const K: Kl[] = [
    { t: a, az: -9, el: 5, d: DP * 1.02, cel, fov: 28 },
    { t: lerp(a, b, 0.5), az: 0, el: 5, d: DP * 0.97, cel, fov: 28 },
    { t: b, az: 7, el: 5, d: DP * 1.0, cel, fov: 28 },
  ]
  const poza: Poza = (d, t) => {
    panel(d, st)
    d.lcd(lcdZ(h, t)[0])
    for (const z of kroki) if (Math.abs(t - z.t) < 0.5) d.wcisnij(z.kl, wcis(t, z.t))
    const c = wBok(lot(t, K, { dryf: 0.5 }), 0.23)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: a, doo: q.doo, sc: q.sc, krag: q.krag, poza })
  lcdObok(B, { a: a + 0.06 + (q.opoz ?? 0), b, h, poza, x, y: 270, w, powrot }) // opoz: ekran wychodzi, gdy przejście odsłoni panel
  for (const z of kroki) {
    B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.12, poza })
    B.dz('dotyk', z.t, 0.9)
    B.dz('klik', z.t + 0.02, 0.6)
  }
  return { poza, kadr: (t: number) => wBok(lot(t, K, { dryf: 0.5 }), 0.23) }
}

// ───────────────────────── kalibracja ─────────────────────────

/** chwile kalibracji ręcznej (po puszczeniu PAUSE i CANCEL) */
export type Kal200 = {
  a: number // początek sceny
  zde: number // odklejanie etykiet z wyciągniętego kawałka
  wsu: number // sam podkład cofa się w stronę czujnika
  pd: number // podkład w czujniku
  wyj: number // taśma barwiąca odjeżdża na bok
  zb: number // głowica zamknięta
  n1: number // PAUSE
  kon: number // drukarka zmierzyła podkład; głowica się podnosi
  etk: number // etykieta w czujniku
  zal: number // taśma wraca na miejsce
  zc: number // głowica zamknięta
  n2: number // PAUSE
  b: number // koniec
}
export const stKalibracji = (K: Kal200) => (t: number): St[] =>
  t < K.n1 + 0.1 ? [null, mig(t, 'y'), null, null, null] : t < K.kon ? [null, null, null, mig(t, 'y'), null] : t < K.n2 + 0.1 ? [null, mig(t, 'y'), null, null, null] : GOTOWA
export const lcdKalibracji = (K: Kal200): Historia => [[-9, PODK], [K.n1 + 0.1, LICZY], [K.kon, ZALOZ], [K.n2 + 0.1, RDY]]
/**
 * Kalibracja ręczna obu modeli: z prawej drukarka (odklejone etykiety odlatują, sam podkład w czujnik, taśma na bok i z powrotem, głowica),
 * z lewej ekran (ZT230) albo okienko z panelem (ZT220). sc / krag = przejście z poprzedniej sceny, skad = jej kadr (ZT230: stamtąd wychodzi ekran).
 * napisy = krótkie podpisy pod ekranem / okienkiem [tekst, od, do]. kam pozwala podmienić klatki kamery.
 */
export const kalibracja200 = (B: Budowa, K: Kal200, q: { sc?: Ujecie['sc']; krag?: Ujecie['krag']; skad?: (t: number) => Kadr; napisy?: [string, number, number][]; doo?: number; kam?: (std: Kl[]) => Kl[]; reszta?: (d: Drukarka, t: number) => void } = {}) => {
  const Z230 = B.H.w === 'ZT230'
  const SEN = { az: 34, el: 23, d: 19, cel: [-0.3, 10.9, 7.9] as V3, fov: 30 }
  const CAL = { az: 46, el: 14, d: 44, cel: [3.4, 14.6, 11] as V3, fov: 30 }
  const DAL = { ...CAL, az: 50, d: 54, cel: [4, 15.8, 9] as V3 }
  // w ZT230 kamera podjeżdża do przycisku PAUSE, gdy jest na to czas (w ZT220 naciśnięcie widać w okienku)
  const G0 = B.H.GUZ(0)
  const GUZ = { az: -5, el: 4, d: 20, cel: [G0[0] + 1.2, G0[1] + 1.4, G0[2]] as V3, fov: 28 }
  const GN = (za: number, n: number, po: number) => Z230 && n - za >= 0.6 && po - n >= 0.6
  const std: Kl[] = [
    { t: K.a, az: 18, el: 14, d: 58, cel: [2, 13, 15], fov: 30 },
    { t: K.zde + 0.5, az: 25, el: 15, d: 50, cel: [2.4, 11.6, 18], fov: 30 },
    { t: K.wsu - 0.05, az: 30, el: 16, d: 48, cel: [2.4, 11.8, 17], fov: 30 },
    { t: K.pd, ...SEN },
    { t: K.pd + 0.2, ...SEN, az: 35 },
    { t: K.wyj + 0.1, ...DAL },
    { t: K.wyj + 0.9, ...DAL, az: 52, d: 56 },
    { t: K.zb, ...CAL, d: 42 },
    ...(GN(K.zb, K.n1, K.kon) ? [{ t: K.n1 - 0.12, ...GUZ }, { t: K.kon - 0.1, ...GUZ, d: 19 }] : [{ t: K.kon, ...CAL, az: 48, d: 43 }]),
    { t: K.kon + 0.7, ...SEN, d: 24 },
    { t: K.etk, ...SEN },
    { t: K.zal + 0.6, ...DAL },
    { t: K.zc, ...CAL, d: 42 },
    ...(GN(K.zc, K.n2, K.b) ? [{ t: K.n2 - 0.12, ...GUZ }, { t: K.b - 0.1, ...GUZ, d: 19 }] : []),
    { t: K.b, ...CAL, az: 49, d: 44 },
  ]
  // przy krótkich zdaniach klatki, które wypadłyby za blisko siebie, odpadają
  const kl = (q.kam ? q.kam(std) : std).filter((z, i, l) => l.slice(0, i).every((y) => z.t > y.t + 0.1))
  const KON = 3 * SKOK // wystają trzy etykiety
  const COF = 3.4 - S_CZUJ // o tyle cofa się podkład: etykiety zaczynają się dopiero za czujnikiem
  const kro = Math.min(0.28, (K.wsu - K.zde - 0.5) / 2.4)
  const ODK = [0, 1, 2].map((i) => K.zde + 0.34 + i * Math.max(0.14, kro))
  const kadr = (t: number) => wBok(lot(t, kl), 0.2 * k(t, K.a, K.a + 0.5, IO) * (q.sc || q.krag || K.a > 0.5 ? 1 : 0))
  const poza: Poza = (d, t) => {
    panel(d, stKalibracji(K)(t))
    if (Z230) d.lcd(lcdZ(lcdKalibracji(K), t)[0])
    d.wcisnij(0, Math.max(wcis(t, K.n1), wcis(t, K.n2)))
    const z = (a: number) => k(t, a - 0.3, a, IN)
    const op = Math.max(1 - z(K.zb), k(t, K.kon, K.kon + 0.34, OUT) * (1 - z(K.zc)))
    otwarta(d, op)
    d.otworz(1)
    d.barwiaca({ kat: 0.5 * op })
    const tas = k(t, K.wyj + 0.02, K.wyj + 0.8, IN) * (1 - k(t, K.zal - 0.1, K.zal + 0.62, OUT))
    // na czas zbliżenia na czujnik głowica z taśmą odjeżdżają w górę i wracają
    const gora = k(t, K.wsu - 0.3, K.wsu + 0.3, IN) * (1 - k(t, K.pd + 0.22, K.wyj + 0.04, OUT))
    przesunTasme(d, 62 * tas)
    for (const g of [d.rolkaK, d.gilza, d.glowica]) g.position.y += 46 * gora
    d.blona.g.position.y += 46 * gora
    d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = tas < 0.995 && gora < 0.995
    d.glowica.visible = gora < 0.995
    const wyc = k(t, K.a - 0.1, K.zde + 0.2, IO) // wyciągnięcie etykiet z przodu
    const cof = k(t, K.wsu - 0.1, K.pd, IO)
    const etk = k(t, K.etk - 0.5, K.etk, IO)
    const P = lerp(1.4, KON, wyc) - COF * cof + 9 * etk
    const zdj = ODK.filter((o) => t >= o).length // ile etykiet już odklejonych
    const gr = P - zdj * SKOK
    const wys = Math.max(P, -1.7)
    const ug = 0.66
    d.etykiety({ posuw: P, wystaje: Math.min(gr, wys), druk: 'puste', ugiecie: ug })
    if (gr < -1.7) d.wydruk.g.visible = false
    if (zdj) {
      d.tasmy[0].ustaw(gr, wys, (s) => tor(s, ug), ET_X, P, 'spod')
      d.tasmy[0].g.visible = true
    }
    const jest = S_CZUJ > gr ? 0 : 1
    d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest, 1, 0)
    // odklejone etykiety odlatują w prawo i w górę
    ODK.forEach((a, n) => {
      if (t < a || t > a + 0.62) return
      const et = d.tasmy[1 + n]
      if (!et) return
      const s0 = KON - (n + 1) * SKOK + 0.15
      const u = k(t, a, a + 0.6, IN)
      const zw = k(t, a, a + 0.3, OUT)
      et.ustaw(s0, s0 + SKOK - 0.3, (s) => { const [zz, y] = tor(s, 0.66); const f = (s - s0) / SKOK; return [zz - 0.5 * zw * f * f, y + 0.03 + 2.6 * zw * f * f] }, ET_X + 0.2, 0, 'ciagle', { szer: SZER - 0.4, spod: 'ciagle' })
      et.g.visible = u < 1
      et.g.position.set(46 * u, 14 * u, 6 * u)
      et.g.rotation.z = -0.5 * u
    })
    q.reszta?.(d, t)
    const c = kadr(t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: K.a, doo: q.doo, sc: q.sc, krag: q.krag, poza })
  const [px, py, pw] = [84, 172, 640]
  if (Z230) lcdObok(B, { a: K.a, b: K.b, h: lcdKalibracji(K), poza, skad: q.skad, x: px, y: py, w: pw, powrot: false })
  else panelObok(B, { a: K.a + 0.04, b: K.b, st: stKalibracji(K), guz: [[0, K.n1, K.n1 + 0.12], [0, K.n2, K.n2 + 0.12]], x: px, y: py, w: pw })
  const POD = { x: px + pw / 2, y: py + 400 + 66, rozm: 50 }
  for (const [tx, od, doo] of q.napisy ?? []) B.napis(tx, od, doo, POD)
  if (Z230)
    for (const n of [K.n1, K.n2]) {
      if (n === K.n1 ? GN(K.zb, n, K.kon) : GN(K.zc, n, K.b)) B.R.push({ i: 0, od: n - 0.08, doo: n + 0.12, poza })
      B.dz('dotyk', n, 1)
      B.dz('klik', n + 0.02, 0.8)
    }
  for (const a of ODK) B.dz('oderwij', a + 0.16, 0.7)
  B.dz('nasun', K.pd - 0.2, 0.6)
  B.dz('klik', K.pd, 0.7)
  B.dz('wysun', K.wyj + 0.4, 0.6)
  B.dz('dzwignia', K.zb, 0.9)
  B.dz('klik', K.kon, 0.6)
  B.dz('dzwignia', K.kon + 0.1, 0.5)
  B.dz('nasun', K.etk - 0.2, 0.6)
  B.dz('klik', K.etk, 0.8)
  B.dz('kaseta', K.zal + 0.6, 0.6)
  B.dz('dzwignia', K.zc, 0.9)
  return { poza, kadr }
}

/** ostatnia scena może wejść kwadratami zamiast kołem: wywołać po scenaKoncowa(B, …); p = punkt, kadr = kamera sceny pod spodem */
export const koniecPolami = (B: Budowa, p: V3, kadr: (t: number) => Kadr) => {
  const u = B.U[B.U.length - 1]
  u.krag = undefined
  u.sc = polami(u.od, p, kadr, 0.5)
}
