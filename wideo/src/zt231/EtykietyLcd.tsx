import React, { useLayoutEffect, useRef } from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, bieg, czerwono, jasno, lot, type Kl } from './Film'
import { LCD_H, LCD_W, rysujLcd, type StanLcd } from './lcd200'
import { CZERWONY, CZUJ, DROGA, ET_X, SKOK, SZER, S_CZUJ, ZIELONY, tor, type Drukarka } from './model'
import { EKRAN230, PAR200 } from './obudowa200'
import { Piksele, mozaika, zLcd, zeSlowa } from './piksele'
import { Budowa, CZ, ZIEL, bl, cien, haslo, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, trzymaj, utworzFilm, wBok, wcis, zalane, zamknij, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT230: komunikat „Media Out”, chociaż etykiety są w środku.
// Motyw: jednobarwny ekran drukarki. Komunikat rozpada się na piksele wyświetlacza, a te układają się w wielkie słowo za drukarką:
// MEDIA OUT → BRAK ETYKIET → GOTOWE. Sceny zmieniają się kwadratami jak odświeżany ekran, a w czasie kalibracji
// ekran wychodzi z panelu, staje obok drukarki i mówi, co teraz zrobić.

const GORA = 28.5 // wierzch ZT230
const RDY: StanLcd = {}
const BRAK: StanLcd = { ramka: ['MEDIA OUT', 'LOAD MEDIA'] }
const PUSTO: StanLcd = { a: ' ', b: ' ' }
const PUSTY: StanLcd = { ramka: ['', ''] }
const KAL = 'MEDIA/RIBBON CAL'
const PODK: StanLcd = { a: KAL, ramka: ['LOAD BACKING', 'REMOVE RIBBON'] }
const LICZY: StanLcd = { a: KAL, ramka: ['CALIBRATING', 'PLEASE WAIT'] }
const ZALOZ: StanLcd = { a: KAL, ramka: ['RELOAD ALL', 'CONTINUE'] }
const BLAD: St[] = ['r', null, null, 'r', null]
const GOTOWA: St[] = ['g', null, null, null, null]
const BIEL = '#FFFFFF'
const INK = '#1B2119'
const KR = ET_X + SZER

const PIX = new WeakMap<Drukarka, Piksele>()
const piksele = (d: Drukarka) => {
  let p = PIX.get(d)
  if (!p) PIX.set(d, (p = new Piksele(d)))
  return p
}
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}

// ───────────────────────── ekran jako płytka 2D ─────────────────────────

type Pkt = [number, number]
type Rogi = [Pkt, Pkt, Pkt, Pkt] // lewy górny, prawy górny, prawy dolny, lewy dolny
const [PW, PH] = [640, (640 * LCD_H) / LCD_W]
const prostokat = (x: number, y: number, w: number): Rogi => [[x, y], [x + w, y], [x + w, y + (w * LCD_H) / LCD_W], [x, y + (w * LCD_H) / LCD_W]]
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
const Lcd: React.FC<{ s: StanLcd; p: Rogi; stary?: StanLcd; u?: number; ram?: number; kryc?: number }> = ({ s, p, stary, u = 1, ram = 1, kryc = 1 }) => {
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
      {b > 0 && <div style={{ position: 'absolute', left: -b, top: -b, width: PW + 2 * b, height: PH + 2 * b, background: '#0D0E0F', borderRadius: b * 0.9, boxShadow: ram > 0 ? `0 ${22 * ram}px ${50 * ram}px rgba(19,32,43,${0.34 * ram})` : undefined }} />}
      <canvas ref={ref} width={1524 + 2 * MARG} height={942 + 2 * MARG} style={{ position: 'absolute', left: (-MARG * PW) / 1524, top: (-MARG * PH) / 942, width: PW * (1 + (2 * MARG) / 1524), height: PH * (1 + (2 * MARG) / 942) }} />
    </div>
  )
}
/** rogi wyświetlacza drukarki na ekranie */
const naPanelu = (c: Kadr): Rogi => {
  const [x0, x1] = EKRAN230.x
  const [y0, y1] = EKRAN230.y
  const z = PAR200.ZT230.zGora
  return [naEkran(c, [x0, y1, z(y1) + 0.06]), naEkran(c, [x1, y1, z(y1) + 0.06]), naEkran(c, [x1, y0, z(y0) + 0.06]), naEkran(c, [x0, y0, z(y0) + 0.06])]
}
const mieszR = (a: Rogi, b: Rogi, x: number) => a.map((q, i) => [lerp(q[0], b[i][0], x), lerp(q[1], b[i][1], x)]) as Rogi

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, EKR } = H
  const G0 = H.GUZ(0)
  const L0 = LED(0)
  const PAN: V3 = [-8.05, (L0[1] + G0[1]) / 2 - 0.1, (EKR[2] + G0[2]) / 2]
  const ED: V3 = [EKR[0], EKR[1] + 0.62, EKR[2]] // ekran razem z diodami nad nim
  /** odległość, z której widać panel od diod po przyciski */
  const DP = (L0[1] - G0[1] + 3.1) / (2 * Math.tan((14 * Math.PI) / 180))
  /** panel z lewej, miejsce na napis z prawej */
  const PB: V3 = [PAN[0] + 0.2 * DP, PAN[1], PAN[2]]
  /** przejście w kwadratach od punktu p (liczonego w poprzednim kadrze) między a i a + dl */
  const polami = (a: number, p: V3, kadr: (t: number) => Kadr, dl = 0.46) => (t: number) => {
    if (t >= a + dl) return null
    const [x, y] = naEkran(kadr(t), p)
    return mozaika(Math.max(-200, Math.min(2120, x)), Math.max(-200, Math.min(1280, y)), k(t, a, a + dl, (v) => v))
  }

  // ═════ 1–2. ZT230 → czerwień → ekran → MEDIA OUT z pikseli → etykiety są w środku → BRAK ETYKIET ═════
  const s2 = S(2)
  const kom = T(1, 'media')
  const cho = T(1, 'chociaż')
  const ety = T(1, 'etykiety')
  const FL = 1.95 // czerwień rusza z diody
  const A1 = kom + 0.12
  const B1 = A1 + 0.94
  const A2 = T(2, 'znaczy') - 0.16
  const B2 = A2 + 0.78
  const nw = T(2, 'nie')
  const W0 = nw - 0.16 // świat widziany przez drukarkę
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 116, cel: [0, 21.6, 0], fov: 28 },
    { t: 1.75, az: -6, el: 5, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: FL + 0.4, az: -5, el: 5, d: 92, cel: [-1.4, 22.2, 3], fov: 28 },
    { t: 3.3, az: -7, el: 4, d: 10.8, cel: ED, fov: 28 },
    { t: A1 + 0.1, az: 2, el: 3, d: 9.8, cel: ED, fov: 28 },
    { t: B1 - 0.14, az: 35, el: 8, d: 111, cel: [-0.6, 21.6, 0], fov: 28 },
    { t: 6.2, az: 37, el: 8, d: 110, cel: [0, 21.6, 0], fov: 28 },
    { t: B2 + 0.6, az: 42, el: 8, d: 107, cel: [0, 21.6, 0], fov: 28 },
    { t: s2 + 4, az: 43, el: 8, d: 108, cel: [0, 21.6, 0], fov: 28 },
  ]
  const REF = lot(6.6, k1, { dryf: 0 })
  const w0 = haslo({ tx: 'ZT230', ref: lot(1, k1, { dryf: 0 }), gora: GORA, szer: 0.72 })
  const w1 = haslo({ tx: 'MEDIA OUT', ref: REF, gora: GORA, szer: 0.84 })
  const w2 = haslo({ tx: 'BRAK ETYKIET', ref: REF, gora: GORA, szer: 0.84 })
  const uklad = (d: Drukarka, w: typeof w0, tx: string) => {
    const m = w.miejsce(d)
    return zeSlowa(d, tx, m.poz, m.h, m.a)
  }
  const p1 = (d: Drukarka, t: number, czer: boolean): Kadr => {
    const c = lot(t, k1)
    const [m1, m2] = [uklad(d, w1, 'MEDIA OUT'), uklad(d, w2, 'BRAK ETYKIET')]
    panel(d, t < FL ? GOTOWA : BLAD)
    d.lcd(t < FL ? RDY : t > A1 && t < B1 ? PUSTY : BRAK)
    d.etykiety({ posuw: 11.4, wystaje: 1.6, bok: 2.1, druk: 'puste', ugiecie: 0.8 })
    // klapa odjeżdża i odsłania pełną rolkę
    const dr = k(t, cho - 0.06, cho + 0.62, IN)
    d.czesci.drzwi.position.x += 70 * dr
    d.czesci.drzwi.position.y -= 4 * dr
    d.czesci.drzwi.visible = dr < 1
    w0(d, c, t < FL + 0.7 ? 1 : 0, czer ? BIEL : TUSZ)
    w1(d, c, k(t, B1 - 0.06, B1 + 0.06, (v) => v) * (1 - k(t, A2, A2 + 0.04, (v) => v)), BIEL)
    w2(d, c, k(t, B2 - 0.06, B2 + 0.06, (v) => v), BIEL)
    if (t > A1 && t < B1 + 0.1) piksele(d).lec(t, zLcd(BRAK), m1, { a: A1, b: B1, k0: INK, k1: BIEL })
    if (t > A2 - 0.02 && t < B2 + 0.1)
      piksele(d).lec(Math.max(t, A2), m1, m2, { a: A2, b: B2, k0: BIEL, k1: BIEL, luk: (z, u, i) => { const h = 3 + 9 * (((i * 37) % 100) / 100); const s = [Math.sin(m1.a), Math.cos(m1.a)]; return [[z[0] + h * 0.7 * s[0], z[1] + h * 0.5, z[2] + h * 0.7 * s[1]], [u[0] + h * 0.7 * s[0], u[1] + h * 0.5, u[2] + h * 0.7 * s[1]]] } })
    return c
  }
  B.ujecie({ od: 0, doo: FL + 0.5, poza: (d, t) => { const c = p1(d, t, false); return { kadr: c, ust: jasno(cien(c)) } } })
  const pC: Poza = (d, t) => { const c = p1(d, t, true); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: FL, sc: polami(FL, LED(0), (t) => lot(t, k1), 0.5), poza: pC })
  B.podpis('etykiety są w środku', [8, 21.5, -9.8], ety + 0.16, A2 - 0.14, 300, -40, { poza: pC })
  B.dz('szum', 0.05, 0.4)
  B.dz('uderzenie', FL + 0.06, 1)
  B.dz('lampka', FL, 0.9)
  B.dz('wysun', FL + 0.9, 0.5)
  B.dz('klik', 3.3, 0.5)
  B.dz('licznik', A1 + 0.1, 0.5)
  B.dz('uderzenie', B1, 0.9)
  B.dz('wysun', cho + 0.3, 0.6)
  B.dz('klik', ety, 0.4)
  B.dz('licznik', A2 + 0.1, 0.5)
  B.dz('uderzenie', B2, 0.9)

  // ═════ 2b. Świat oczami drukarki: obraz jak na jej ekranie, rolki nie ma, liczy się tylko czujnik ═════
  const s3 = S(3)
  const co = T(2, 'co')
  const prz = T(2, 'przechodzi')
  const ten = T(2, 'ten')
  const k2: Kl[] = [
    { t: W0, az: 43, el: 8, d: 106, cel: [0, 20.6, 0], fov: 28 },
    { t: W0 + 0.5, az: 45, el: 9, d: 92, cel: [0.4, 16.4, -0.6], fov: 28 },
    { t: T(2, 'widzi', 2) + 0.02, az: 54, el: 11, d: 74, cel: [1.4, 14.4, -0.6], fov: 28 },
    { t: co + 0.1, az: 46, el: 21, d: 21, cel: [-0.4, 10.9, 6.8], fov: 29 },
    { t: ten, az: 37, el: 23, d: 15, cel: [-1.0, 10.6, 7.4], fov: 30 },
    { t: s3 + 0.4, az: 30, el: 23, d: 13.4, cel: [-1.2, 10.5, 7.5], fov: 30 },
  ]
  const WJ = prz + 0.5 // etykieta w wiązce
  const p2: Poza = (d, t) => {
    d.czesci.drzwi.visible = false
    panel(d, BLAD)
    d.lcd(BRAK)
    d.rolka.visible = d.kalka.visible = d.prowadnica.visible = false
    const g = k(t, T(2, 'widzi', 2) + 0.02, co + 0.06, IN)
    d.glowica.position.y += 40 * g
    d.glowica.visible = g < 0.98
    const x = k(t, prz - 0.1, WJ, IOQ)
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: 15 * (1 - x), druk: 'puste', od: -9 + S_CZUJ + 3 })
    d.rolka.visible = false
    d.tasma.g.visible = d.wydruk.g.visible = x > 0
    const c = lot(t, k2)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: '#E8E8E8', cien: 0.3 }) }
  }
  B.N.push({
    od: W0 - 0.1,
    doo: s3 + 0.6,
    el: () => (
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
    ),
  })
  B.ujecie({ od: W0, doo: s3 + 0.5, sc: polami(W0, [6, 13.8, -9.8], (t) => lot(t, k2), 0.5), styl: () => ({ filter: 'url(#lcd230)' }), poza: p2 })
  // sama wiązka czujnika zostaje w kolorze
  B.N.push({
    od: co - 0.1,
    doo: s3 + 0.02,
    poza: p2,
    el: (t, c) => {
      const jest = t > WJ - 0.04
      const kr = k(t, co - 0.1, co + 0.2)
      const g = naEkran(c, [CZ[0], CZ[1] + 0.33, CZ[2]])
      const d = naEkran(c, [CZ[0], CZ[1] - (jest ? 0.0 : 0.32), CZ[2]])
      const kol = jest ? ZIELONY : CZERWONY
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kr }}>
          <line x1={g[0]} y1={g[1]} x2={d[0]} y2={d[1]} stroke={kol} strokeWidth={14} strokeLinecap="round" />
          <circle cx={d[0]} cy={d[1]} r={lerp(26, 40, k(t, WJ - 0.04, WJ + 0.12, SPR))} fill="none" stroke={kol} strokeWidth={9} />
        </svg>
      )
    },
  })
  B.napis('rolki nie widzi', T(2, 'rolki') - 0.3, T(2, 'widzi', 2) + 0.04)
  B.podpis('czujnik etykiet', CZ, ten - 0.02, s3 - 0.1, 470, -290, { poza: p2 })
  B.dz('licznik', W0 + 0.12, 0.4)
  B.dz('szum', T(2, 'widzi', 2) + 0.2, 0.5)
  B.dz('nasun', WJ - 0.24, 0.6)
  B.dz('lampka', WJ, 0.8)

  // ═════ 3–4. Pokrywa, głowica, etykiety w szczelinę, prowadnica ═════
  const s4 = S(4)
  const s5 = S(5)
  const otw = T(3, 'otwórz')
  const pod = T(3, 'podnieś')
  const wsu = T(4, 'wsuń')
  const szc = T(4, 'szczelinę')
  const sam = T(4, 'samego')
  const KONC = T(4, 'końca') + 0.06
  const dos = T(4, 'dosuń')
  const pro = T(4, 'prowadnicę')
  const DOT = T(4, 'dotykała') + 0.06
  const odst = (t: number) => lerp(lerp(34, 2.4, k(t, dos - 0.14, pro + 0.2, OUT)), 0, k(t, T(4, 'tylko') - 0.06, DOT, IO))
  const k4: Kl[] = [
    { t: s3 - 0.05, az: -22, el: 9, d: 112, cel: [0, 18, 0], fov: 28 },
    { t: otw + 0.62, az: 20, el: 13, d: 128, cel: [-2, 23, 0], fov: 28 },
    { t: pod + 0.1, az: 48, el: 15, d: 76, cel: [1, 17.6, 8], fov: 28 },
    { t: T(3, 'głowicę') + 0.4, az: 60, el: 14, d: 50, cel: [0.8, 15.4, 11], fov: 28 },
    { t: T(3, 'gorąca'), az: 54, el: 12, d: 45, cel: [0.8, 15.2, 12], fov: 28 },
    { t: wsu + 0.2, az: 42, el: 25, d: 44, cel: [2.4, 12.6, 9.6], fov: 28 },
    { t: sam, az: 33, el: 24, d: 23, cel: [0.2, 10.9, 8.2], fov: 28 },
    { t: KONC + 0.1, az: 30, el: 25, d: 18.5, cel: [-0.6, 10.7, 7.9], fov: 28 },
    { t: dos + 0.2, az: 12, el: 44, d: 40, cel: [1.6, 11.6, 10], fov: 28 },
    { t: DOT, az: 20, el: 38, d: 30, cel: [3.4, 11.4, 10.4], fov: 28 },
    { t: s5 + 0.4, az: 24, el: 36, d: 28, cel: [3.6, 11.4, 10.4], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    panel(d, BLAD)
    d.lcd(BRAK)
    d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
    const gl = k(t, pod + 0.34, pod + 0.62, SPR) + 0.024 * drga(t, pod + 0.6, 7, 8)
    d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.02, pod + 0.36, IO)
    d.glowica.rotation.x = -0.5 * gl
    d.barwiaca({ kat: 0.5 * gl })
    const wy = k(t, wsu - 0.34, wsu + 0.16, IO)
    const we = k(t, wsu + 0.24, szc + 0.24, IO) * 0.87 + 0.13 * k(t, sam - 0.12, KONC, IN)
    const b = 2.1 + 8.4 * wy * (1 - we) - 2.1 * we
    const r = lerp(2.1, 0, we)
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: r, bokS: (s) => (b - r) * k(s, -DROGA + 1, -DROGA + 7), druk: 'puste', podnies: 1.6 * k(t, wsu - 0.34, wsu, OUT) * (1 - k(t, szc + 0.16, szc + 0.56)) })
    const jest = k(t, KONC - 0.06, KONC + 0.03)
    d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, 1, jest, 1, 0)
    // żeby było widać szczelinę, głowica i taśma barwiąca odjeżdżają w górę
    const u = k(t, wsu - 0.62, wsu + 0.12, IN)
    d.glowica.position.y += 46 * u
    d.kalka.position.y += 46 * u
    d.blona.g.position.y += 46 * u
    d.rolkaK.position.y += 46 * u
    d.gilza.position.y += 46 * u
    if (u >= 1) {
      d.glowica.visible = d.kalka.visible = d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = false
    }
    d.prowadnica.visible = t > dos - 0.14 || t < wsu + 0.1
    d.prowadnica.position.x = KR + (t < sam ? 2.4 + 50 * k(t, wsu - 0.5, wsu + 0.08, IN) : odst(t)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s3 - 0.02, sc: polami(s3 - 0.02, CZ, (t) => lot(t, k2), 0.5), poza: p4 })
  B.napis('głowica może być gorąca', T(3, 'może') - 0.2, wsu - 0.1)
  B.napis('w szczelinę czujnika', szc - 0.2, sam - 0.18)
  B.napis('do samego końca', sam - 0.1, dos - 0.16)
  B.podpis('prowadnica', (t) => [KR + odst(t) + 0.3, 12, 11.4], pro + 0.1, T(4, 'tylko') - 0.06, 200, -280)
  B.napis('tylko dotyka', DOT - 0.06, s5 - 0.02)
  B.dz('licznik', s3 + 0.1, 0.35)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('dzwignia', pod + 0.36, 0.9)
  B.dz('wysun', wsu - 0.2, 0.4)
  B.dz('nasun', szc, 0.7)
  B.dz('klik', KONC, 1)
  B.dz('lampka', KONC + 0.04, 0.7)
  B.dz('szum', dos, 0.4)
  B.dz('nasun', pro + 0.2, 0.5)
  B.dz('klik', DOT, 0.9)

  // ═════ 5. Kurz w czujniku ═════
  const s6 = S(6)
  const kur = T(5, 'kurz')
  const wyd = T(5, 'wydmuchaj')
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 24, el: 22, d: 16, cel: [-1.3, 10.6, 7.5], fov: 30 },
    { t: kur, az: 50, el: 15, d: 8.8, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd - 0.05, az: 60, el: 13, d: 7.9, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd + 0.8, az: 66, el: 15, d: 10.4, cel: [-1.3, 10.45, 7.5], fov: 30 },
    { t: s6 + 0.4, az: 52, el: 19, d: 12, cel: [-1.1, 10.5, 7.5], fov: 30 },
  ]
  const WROT = T(5, 'powietrzem') + 0.2
  B.ujecie({
    od: s5 - 0.02,
    doo: s6 + 0.5,
    sc: polami(s5 - 0.02, CZ, (t) => lot(t, k4), 0.46),
    poza: (d, t) => {
      d.obudowa(false)
      d.glowica.visible = d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.mech.visible = d.prowadnica.visible = false
      const b = k(t, wyd + 0.02, wyd + 0.72, (x) => x)
      d.ustawKurz(t < wyd + 0.8 ? 0.4 + 0.6 * k(t, s5, kur, (x) => x) : 0, t, b)
      const e = k(t, WROT - 0.4, WROT, IOQ)
      d.etykiety({ posuw: 11.4, wystaje: -6, bok: 9 * (1 - e), druk: 'puste' })
      d.wydruk.g.visible = d.rolka.visible = false
      d.tasma.g.visible = e > 0
      const jest = t > WROT - 0.05 ? 1 : 0
      d.swiatlo(jest ? ZIELONY : CZERWONY, lerp(0.35, 1, k(t, wyd + 0.1, wyd + 0.5)), jest)
      const r = k(t, wyd - 0.4, wyd - 0.04, OUT) - k(t, wyd + 0.72, wyd + 1.0, IN)
      d.rurka.visible = r > 0.001
      d.rurka.position.set(lerp(9, 0.5, r), CZUJ.y + 0.06, CZUJ.z + 0.35)
      d.rurka.rotation.set(0, -0.2, 0.05)
      const c = lot(t, k5)
      return { kadr: c, ust: { tlo: INK, podloga: false, cien: 0.4, cienR: 9, cienCel: [0, 10.4, 7.5], kluczSila: 1.6, klucz: [10, 34, 30], niebo: 0.62, otoczenie: 0.34 } }
    },
  })
  B.podpis('kurz w czujniku', [-2.1, 10.2, 7.7], kur - 0.06, wyd - 0.14, 430, -270)
  B.napis('sprężone powietrze', T(5, 'sprężonym') - 0.06, s6 - 0.04)
  B.dz('szum', s5 + 0.1, 0.5)
  B.dz('powietrze', wyd + 0.03, 0.9)
  B.dz('wysun', WROT - 0.2, 0.5)
  B.dz('lampka', WROT, 0.7)

  // ═════ 6–7. Głowica w dół, PAUSE, komunikat osypuje się z ekranu, druk; potem komunikat wraca ═════
  const Z1 = T(6, 'głowicę') + 0.34
  const N1 = T(6, 'pauzy') + 0.12
  const ZNI = N1 + 0.2
  const dru = T(6, 'drukuj')
  const s7 = S(7)
  const R7 = s7 + 0.4 // równo z ciszą w muzyce (34 s)
  const skl = T(7, 'skalibruj')
  const HOLD = T(7, 'pauzy') + 0.3
  const PUSC = HOLD + 2
  const A7 = R7 + 0.02
  const B7 = A7 + 0.72
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 58, el: 15, d: 48, cel: [2, 14.8, 10], fov: 30 },
    { t: Z1 - 0.04, az: 48, el: 13, d: 38, cel: [2.6, 14.8, 12], fov: 30 },
    { t: N1 - 0.2, az: -8, el: 5, d: DP, cel: PB, fov: 28 },
    { t: dru - 0.05, az: 2, el: 4, d: DP * 0.94, cel: PB, fov: 28 },
    { t: dru + 0.75, az: 16, el: 7, d: 104, cel: [0, 20.6, 0], fov: 28 },
    { t: B7, az: 5, el: 5, d: 108, cel: [0, 22.6, 0], fov: 28 },
    { t: skl + 0.3, az: 1, el: 5, d: 104, cel: [0, 22.6, 0], fov: 28 },
    { t: HOLD - 0.1, az: -6, el: 5, d: DP, cel: PB, fov: 28 },
    { t: PUSC + 0.4, az: 4, el: 4, d: DP * 0.94, cel: PB, fov: 28 },
  ]
  const w7 = haslo({ tx: 'MEDIA OUT', ref: lot(B7 + 0.2, k6, { dryf: 0 }), gora: GORA, szer: 0.84 })
  const J7 = skl + 0.42 // wraca jasne tło
  const lcd7 = (t: number): StanLcd => (t < ZNI ? BRAK : t < ZNI + 0.5 ? PUSTO : t < R7 ? RDY : t < PUSC ? BRAK : PODK)
  const p6 = (d: Drukarka, t: number, czer: boolean): Kadr => {
    const c = lot(t, k6)
    const m7 = uklad(d, w7, 'MEDIA OUT')
    panel(d, t < N1 + 0.2 ? BLAD : t < R7 ? GOTOWA : t < PUSC ? BLAD : t < PUSC + 0.24 ? ['y', 'y', null, 'y', null] : [null, 'y', null, null, null])
    d.lcd(lcd7(t))
    const op = zamknij(d, t, s6 + 0.12, Z1)
    d.barwiaca({ kat: 0.5 * op })
    d.otworz(1 - k(t, Z1 + 0.06, Z1 + 0.6, IOQ))
    d.wcisnij(0, Math.max(wcis(t, N1), trzymaj(t, HOLD, PUSC)))
    d.wcisnij(2, trzymaj(t, HOLD, PUSC))
    const p = bieg(t, dru + 0.1, s7 + 0.1, 13)
    d.etykiety({ posuw: 11.4 + p, wystaje: Math.min(14, -0.2 + p), druk: t > dru ? 'druk' : 'puste', ugiecie: 0.85 })
    if (t > ZNI && t < dru + 0.4) piksele(d).sypnij(t, zLcd(BRAK), { a: ZNI, kolor: INK, sk: 0.5, dl: 0.34 })
    if (czer) {
      w7(d, c, k(t, B7 - 0.06, B7 + 0.06, (v) => v), BIEL)
      if (t < B7 + 0.1) piksele(d).lec(t, zLcd(BRAK), m7, { a: A7, b: B7, k0: INK, k1: BIEL })
    }
    return c
  }
  const p6j: Poza = (d, t) => { const c = p6(d, t, false); return { kadr: c, ust: jasno(cien(c)) } }
  B.ujecie({ od: s6 - 0.02, doo: R7 + 0.5, sc: polami(s6 - 0.02, CZ, (t) => lot(t, k5), 0.46), poza: p6j })
  B.ujecie({ od: R7, doo: J7 + 0.5, sc: polami(R7, LED(0), (t) => lot(t, k6), 0.4), poza: (d, t) => { const c = p6(d, t, true); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.ujecie({ od: J7, doo: PUSC + 0.8, sc: polami(J7, LED(0), (t) => lot(t, k6), 0.46), poza: p6j })
  B.R.push({ i: 0, od: N1 - 0.08, doo: N1 + 0.12 }, { i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  B.napis('PAUSE', N1 - 0.34, dru - 0.1, { x: 1400, y: 500, rozm: 100 })
  B.napis('PAUSE + CANCEL', T(7, 'pauzy') - 0.1, PUSC + 0.02, { x: 1400, y: 486, rozm: 84 })
  B.napis('2 sekundy', T(7, 'dwie') - 0.08, PUSC + 0.02, { x: 1400, y: 640, rozm: 84 })
  B.dz('dzwignia', Z1, 0.9)
  B.dz('pokrywa', Z1 + 0.5, 0.6)
  B.dz('dotyk', N1, 1)
  B.dz('klik', N1 + 0.02, 0.8)
  B.dz('licznik', ZNI + 0.1, 0.5)
  B.dz('szum', dru + 0.3, 0.4)
  B.dz('druk', dru + 0.1, 0.45, { dl: s7 - dru })
  B.dz('lampka', R7, 1)
  B.dz('uderzenie', B7, 0.9)
  B.dz('szum', J7 + 0.2, 0.4)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.5)
  B.dz('klik', PUSC, 0.7)

  // ═════ 8–9. Kalibracja: ekran stoi obok i mówi, co zrobić ═════
  const s8 = S(8)
  const s9 = S(9)
  const s10 = S(10)
  const E8 = PUSC + 0.12 // ekran wychodzi z panelu
  const zde = T(8, 'zdejmij')
  const PD = T(8, 'podkład') + 0.12 // sam podkład w czujniku
  const wyj = T(8, 'wyjmij')
  const ZB = T(8, 'głowicę') + 0.3
  const N8 = T(8, 'pauzę') + 0.1
  const K9 = s9 + 0.1 // skończyła mierzyć
  const O9 = s9 + 0.06
  const ETK = T(9, 'etykietę') + 0.3
  const zal = T(9, 'załóż')
  const ZC = T(9, 'głowicę') + 0.3
  const N9 = T(9, 'pauzę') + 0.1
  const lcd8 = (t: number): [StanLcd, StanLcd, number] => (t < N8 + 0.1 ? [PODK, PODK, -9] : t < K9 ? [LICZY, PODK, N8 + 0.1] : t < N9 + 0.1 ? [ZALOZ, LICZY, K9] : [RDY, ZALOZ, N9 + 0.1])
  const CEL = { x: 84, y: 172, w: 640 }
  const A10 = 55.62
  const B10 = A10 + 0.82
  const ZG = 55.98 // zieleń równo z mocnym wejściem muzyki
  const SEN = { az: 34, el: 23, d: 19, cel: [-0.3, 10.9, 7.9] as V3, fov: 30 }
  const CAL = { az: 46, el: 14, d: 44, cel: [3.4, 14.6, 11] as V3, fov: 30 }
  const GUZ = { az: -5, el: 4, d: 20, cel: [G0[0] + 1.2, G0[1] + 1.4, G0[2]] as V3, fov: 28 }
  const k8: Kl[] = [
    { t: E8, az: 18, el: 14, d: 58, cel: [2, 13, 15], fov: 30 },
    { t: zde + 0.5, az: 25, el: 15, d: 50, cel: [2.4, 11.6, 18], fov: 30 },
    { t: T(8, 'wsuń') - 0.05, az: 30, el: 16, d: 48, cel: [2.4, 11.8, 17], fov: 30 },
    { t: PD, ...SEN },
    { t: PD + 0.2, ...SEN, az: 35 },
    { t: wyj + 0.06, ...CAL, az: 50, d: 54, cel: [4, 15.8, 9] },
    { t: wyj + 0.9, ...CAL, az: 52, d: 56, cel: [4, 15.8, 9] },
    { t: ZB, ...CAL, d: 42 },
    { t: N8 - 0.12, ...GUZ },
    { t: s9 - 0.1, ...GUZ, d: 19 },
    { t: O9 + 0.7, ...SEN, d: 24 },
    { t: ETK, ...SEN },
    { t: zal + 0.6, ...CAL, az: 50, d: 54, cel: [4, 15.8, 9] },
    { t: ZC, ...CAL, d: 42 },
    { t: N9 - 0.12, ...GUZ },
    { t: s10 - 0.12, ...GUZ, d: 19 },
    { t: s10 + 0.62, az: -4, el: 4, d: 10.6, cel: ED, fov: 28 },
    { t: A10 + 0.1, az: 3, el: 3, d: 9.8, cel: ED, fov: 28 },
    { t: B10, az: 14, el: 6, d: 104, cel: [0, 21.8, 0], fov: 28 },
    { t: S(11) + 0.9, az: 4, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: S(11) + 2.6, az: -6, el: 5, d: 100, cel: [0, 22.4, 0], fov: 28 },
  ]
  const dal = T(11, 'dalej')
  const A11 = dal + 0.06
  const B11 = A11 + 0.62
  const w10 = haslo({ tx: 'GOTOWE', ref: lot(B10 + 0.6, k8, { dryf: 0 }), gora: GORA, szer: 0.7 })
  const w11 = haslo({ tx: 'MEDIA OUT', ref: lot(B11 + 0.1, k8, { dryf: 0 }), gora: GORA, szer: 0.84 })
  const bokK = (t: number) => 0.2 * k(t, E8, E8 + 0.5, IO) * (1 - k(t, s10 - 0.12, s10 + 0.6, IO))
  const KON8 = 3 * SKOK // wystają trzy etykiety
  const COF = 3.4 - S_CZUJ // o tyle cofa się podkład: etykiety zaczynają się dopiero za czujnikiem
  const ODK = [zde + 0.34, zde + 0.62, zde + 0.9]
  const st8 = (t: number): St[] => {
    if (t < N8 + 0.1) return [null, bl(t) > 0.5 ? 'y' : null, null, null, null]
    if (t < K9) return [null, null, null, bl(t) > 0.5 ? 'y' : null, null]
    if (t < N9 + 0.1) return [null, bl(t) > 0.5 ? 'y' : null, null, null, null]
    return GOTOWA
  }
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = wBok(lot(t, k8), bokK(t))
    const [m10, m11] = [uklad(d, w10, 'GOTOWE'), uklad(d, w11, 'MEDIA OUT')]
    panel(d, t > A11 ? BLAD : st8(t))
    d.lcd(t > A10 && t < B10 ? PUSTO : t > A11 ? BRAK : lcd8(t)[0])
    d.wcisnij(0, Math.max(wcis(t, N8), wcis(t, N9)))
    // głowica: podniesiona, w dół, znowu w górę i w dół
    const z = (a: number) => k(t, a - 0.3, a, IN)
    const op = Math.max(1 - z(ZB), k(t, O9, O9 + 0.34, OUT) * (1 - z(ZC)))
    otwarta(d, op)
    d.otworz(t < ZC ? 1 : 1 - k(t, ZC + 0.06, ZC + 0.6, IOQ))
    d.barwiaca({ kat: 0.5 * op })
    const tas = k(t, wyj + 0.02, wyj + 0.8, IN) * (1 - k(t, zal - 0.1, zal + 0.62, OUT))
    // na czas zbliżenia na czujnik głowica z taśmą odjeżdżają w górę i wracają
    const gora = k(t, T(8, 'wsuń') - 0.3, T(8, 'wsuń') + 0.3, IN) * (1 - k(t, PD + 0.22, wyj + 0.04, OUT))
    przesunTasme(d, 62 * tas)
    for (const g of [d.rolkaK, d.gilza, d.glowica]) g.position.y += 46 * gora
    d.blona.g.position.y += 46 * gora
    d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = tas < 0.995 && gora < 0.995
    d.glowica.visible = gora < 0.995
    if (t < N9 + 0.4) {
      const wyc = k(t, E8 - 0.1, zde + 0.2, IO) // wyciągnięcie taśmy z przodu
      const cof = k(t, T(8, 'wsuń') - 0.1, PD, IO)
      const etk = k(t, ETK - 0.5, ETK, IO)
      const P = lerp(1.4, KON8, wyc) - COF * cof + 9 * etk
      const zdj = t < ODK[0] ? 0 : t < ODK[1] ? 1 : t < ODK[2] ? 2 : 3 // ile etykiet już odklejonych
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
    } else {
      const p = bieg(t, ZG + 0.1, A11 + 0.1, 13)
      d.etykiety({ posuw: p, wystaje: Math.min(14, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    }
    w10(d, c, k(t, B10 - 0.06, B10 + 0.06, (v) => v) * (1 - k(t, A11, A11 + 0.04, (v) => v)), BIEL)
    w11(d, c, k(t, B11 - 0.06, B11 + 0.06, (v) => v), BIEL)
    if (t > A10 && t < B10 + 0.1) piksele(d).lec(t, zLcd(RDY), m10, { a: A10, b: B10, k0: INK, k1: BIEL })
    if (t > A11 - 0.02 && t < B11 + 0.1)
      piksele(d).lec(Math.max(t, A11), m10, m11, { a: A11, b: B11, k0: BIEL, k1: BIEL, luk: (q, u, i) => { const h = 3 + 8 * (((i * 37) % 100) / 100); return [[q[0], q[1] + h * 0.4, q[2] + h], [u[0], u[1] + h * 0.4, u[2] + h]] } })
    return c
  }
  /** odklejone etykiety odlatują w prawo i w górę */
  const lecaEtykiety = (d: Drukarka, t: number) => {
    ODK.forEach((a, n) => {
      if (t < a || t > a + 0.75) return
      const et = d.tasmy[n === 0 ? 1 : n === 1 ? 2 : 1]
      if (n === 2 && t < ODK[0] + 0.6) return
      const s0 = KON8 - (n + 1) * SKOK + 0.15
      const u = k(t, a, a + 0.6, IN)
      const zw = k(t, a, a + 0.3, OUT)
      et.ustaw(s0, s0 + SKOK - 0.3, (s) => { const [zz, y] = tor(s, 0.66); const f = (s - s0) / SKOK; return [zz - 0.5 * zw * f * f, y + 0.03 + 2.6 * zw * f * f] }, ET_X + 0.2, 0, 'ciagle', { szer: SZER - 0.4, spod: 'ciagle' })
      et.g.visible = u < 1
      et.g.position.set(46 * u, 14 * u, 6 * u)
      et.g.rotation.z = -0.5 * u
    })
  }
  const p8j: Poza = (d, t) => { const c = p8(d, t); lecaEtykiety(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  B.ujecie({ od: E8, sc: polami(E8, EKR, (t) => lot(t, k6), 0.46), poza: p8j })
  B.ujecie({ od: ZG, sc: polami(ZG, EKR, (t) => lot(t, k8), 0.5), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: A11, sc: polami(A11, LED(0), (t) => lot(t, k8), 0.44), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  // ekran obok drukarki; na końcu wraca dokładnie na swoje miejsce w panelu
  const WR = s10 + 0.62
  B.N.push({
    od: E8,
    doo: WR + 0.26,
    poza: p8j,
    el: (t, c) => {
      const we = k(t, E8, E8 + 0.56, IOQ)
      const wy = k(t, s10 - 0.08, WR, IO)
      const stoi = prostokat(CEL.x, CEL.y + 5 * Math.sin(t * 1.3), CEL.w)
      const p = wy > 0 ? mieszR(stoi, naPanelu(c), wy) : mieszR(naPanelu(lot(t, k6)), stoi, we)
      const [s, st, a] = lcd8(t)
      return <Lcd s={s} stary={st} u={k(t, a, a + 0.22, (v) => v)} p={p} ram={wy > 0 ? 1 - wy : we} kryc={1 - k(t, WR + 0.02, WR + 0.24, (v) => v)} />
    },
  })
  const POD = { x: CEL.x + CEL.w / 2, y: CEL.y + (CEL.w * LCD_H) / LCD_W + 66, rozm: 50 }
  B.napis('odklej kilka etykiet', zde - 0.04, T(8, 'wsuń') - 0.1, POD)
  B.napis('sam podkład w czujniku', T(8, 'wsuń') + 0.02, wyj - 0.1, POD)
  B.napis('bez taśmy barwiącej', wyj - 0.02, T(8, 'zamknij') - 0.06, POD)
  B.napis('głowica w dół', T(8, 'zamknij') + 0.04, N8 - 0.3, POD)
  B.napis('PAUSE', N8 - 0.2, K9 - 0.16, POD)
  B.napis('etykieta w czujniku', K9 + 0.08, zal - 0.14, POD)
  B.napis('taśma z powrotem', zal - 0.04, T(9, 'zamknij') - 0.06, POD)
  B.napis('głowica w dół', T(9, 'zamknij') + 0.04, T(9, 'jeszcze') - 0.02, POD)
  B.napis('jeszcze raz PAUSE', T(9, 'jeszcze') + 0.1, s10 - 0.12, POD)
  B.R.push({ i: 0, od: N8 - 0.08, doo: N8 + 0.12 }, { i: 0, od: N9 - 0.08, doo: N9 + 0.12 })
  B.dz('wysun', E8 + 0.16, 0.7)
  for (const a of ODK) B.dz('oderwij', a + 0.16, 0.7)
  B.dz('nasun', PD - 0.2, 0.6)
  B.dz('klik', PD, 0.7)
  B.dz('wysun', wyj + 0.4, 0.6)
  B.dz('dzwignia', ZB, 0.9)
  for (const n of [N8, N9]) {
    B.dz('dotyk', n, 1)
    B.dz('klik', n + 0.02, 0.8)
  }
  B.dz('klik', K9, 0.6)
  B.dz('dzwignia', O9 + 0.1, 0.5)
  B.dz('nasun', ETK - 0.2, 0.6)
  B.dz('klik', ETK, 0.8)
  B.dz('kaseta', zal + 0.6, 0.6)
  B.dz('dzwignia', ZC, 0.9)
  B.dz('pokrywa', ZC + 0.5, 0.5)
  B.dz('wysun', s10 + 0.3, 0.5)
  B.dz('licznik', A10 + 0.1, 0.5)
  B.dz('lampka', ZG, 1)
  B.dz('uderzenie', B10, 1)
  B.dz('druk', ZG + 0.1, 0.4, { dl: A11 - ZG })

  // ═════ 11. Komunikat wraca: czujnik do sprawdzenia ═════
  const czu = T(11, 'czujnik')
  const moz = T(11, 'może')
  const zgl = T(11, 'zgłoś')
  const UNIES = 3.6
  const X11 = czu - 0.1
  const k11: Kl[] = [
    { t: X11, az: 60, el: 12, d: 30, cel: [0.6, 11.6, 8.6], fov: 30 },
    { t: X11 + 0.7, az: 42, el: 16, d: 18.5, cel: [-0.2, 12, 7.6], fov: 30 },
    { t: zgl + 0.3, az: 26, el: 17, d: 17, cel: [0, 13, 7.6], fov: 30 },
  ]
  const uni = (t: number) => UNIES * k(t, moz - 0.1, T(11, 'uszkodzony') + 0.1, IO)
  B.ujecie({
    od: X11,
    sc: polami(X11, [2, 14, 8], (t) => lot(t, k8), 0.44),
    poza: (d, t) => {
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.prowadnica.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 11.4, wystaje: 3, druk: 'puste' })
      d.rolka.visible = false
      d.czujnik.position.y += uni(t) + 0.05 * Math.sin(t * 2.2)
      d.swiatlo(CZERWONY, 0)
      const c = lot(t, k11)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cien: 0.2 }) }
    },
  })
  B.podpis('czujnik do sprawdzenia', (t) => [-0.4, CZUJ.y + 0.7 + uni(t), CZUJ.z + 0.3], moz + 0.2, zgl - 0.12, 420, -210)
  B.dz('lampka', A11, 1)
  B.dz('licznik', A11 + 0.1, 0.4)
  B.dz('uderzenie', B11, 0.8)
  B.dz('szum', X11 + 0.1, 0.5)
  B.dz('wysun', moz + 0.2, 0.6)
  const q = { zgl, ad: T(11, 'serwis'), li: T(11, 'link') }
  const SRO: V3 = [CZ[0], CZ[1] + UNIES, CZ[2]]
  scenaKoncowa(B, { ...q, p: SRO })
  // także do ekranu końcowego przechodzimy kwadratami
  const ost = B.U[B.U.length - 1]
  ost.krag = undefined
  ost.sc = polami(ost.od, SRO, (t) => lot(t, k11), 0.5)
  return q
}

export const Zt230BrakEtykiet = utworzFilm('ZT230', film)
