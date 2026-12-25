import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, LEWE, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, jasno, lerp3, lot, type Kl } from './Film'
import { Kabel, zlacza } from './dodatki'
import { pasek } from './Goraco'
import { LCD_H, LCD_W, rysujLcd, type StanLcd } from './lcd200'
import { plotno, tekstura, type Drukarka } from './model'
import { DOM, glowice, kabel, naGl, postaw, wycinek, type Stan } from './Nieoryginalna200'
import { EKRAN230, PAR200 } from './obudowa200'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, cien, haslo, miesz, otwarta, panel, poWlaczeniu200, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, RDY, bezObudowy, kadry200 } from './Zestaw200'

// ZT230: ekran pokazuje na zmianę THERMISTOR / REPLACE PRINTHEAD i HEAD COLD / PRINTING HALTED, STATUS świeci na żółto.
// Motyw: karta z awersem i rewersem. Komunikaty na ekranie zmieniają się przez obrót karty, a tak samo przewraca się cały kadr:
// prawa połowa składa się na lewą i odsłania następną scenę. Strony z panelem są żółte, strony z głowicą jasne.
// Po naprawie karta obraca się ostatni raz, na PRINTER READY.

const TERM = BLEDY.termistor.lcd
const ZIMNA = BLEDY.zimna.lcd
const ZLE = BLEDY.termistor.st(0)
const LOGO: StanLcd = { logo: true }
const SZARE = '#CBD5DA' // druga strona rozkładówki

// ═════════════════════════ karta 3D: awers i rewers ═════════════════════════

type Lico = { kl: string; pr: number; rys: () => HTMLCanvasElement }
/** null = zgaszony ekran */
const lico = (s: StanLcd | null): Lico => ({ kl: 'lcd' + JSON.stringify(s), pr: LCD_H / LCD_W, rys: () => (s ? rysujLcd(s, 3) : zgaszony()) })
const zgaszony = () => {
  const K = plotno(300, Math.round((300 * LCD_H) / LCD_W))
  const c = K.getContext('2d')!
  c.fillStyle = '#93A09E'
  c.fillRect(0, 0, K.width, K.height)
  return K
}
/** ciemna karta z jednym wielkim znakiem (kreska zamiast cyfry, °C) */
const znak = (tx: string): Lico => ({
  kl: 'zn' + tx,
  pr: 1.42,
  rys: () => {
    const K = plotno(500, 710)
    const c = K.getContext('2d')!
    c.fillStyle = '#FFFFFF'
    c.fillRect(0, 0, 500, 710)
    c.fillStyle = TUSZ
    if (tx === '–') c.fillRect(120, 325, 260, 60)
    else {
      c.font = `800 ${tx.length > 1 ? 330 : 560}px InterHC, Inter, Arial, sans-serif`
      c.textAlign = 'center'
      c.letterSpacing = '-8px'
      c.fillText(tx, 250, tx.length > 1 ? 474 : 556)
    }
    return K
  },
})
/** karta rozdzielczości: wielka liczba i jeden milimetr głowicy z 8 albo 12 punktami; bez liczby = rewers */
const rozdz = (dpi: 203 | 300 | 0): Lico => ({
  kl: 'dpi' + dpi,
  pr: 0.74,
  rys: () => {
    const [W, Hh] = [1200, 888]
    const K = plotno(W, Hh)
    const c = K.getContext('2d')!
    c.fillStyle = dpi ? '#FFFFFF' : TUSZ
    c.fillRect(0, 0, W, Hh)
    if (!dpi) return K
    c.fillStyle = TUSZ
    c.textAlign = 'center'
    c.letterSpacing = '-12px'
    c.font = '800 292px InterHC, Inter, Arial, sans-serif'
    c.fillText(`${dpi} dpi`, W / 2, 356)
    const n = dpi === 203 ? 8 : 12
    const [x0, sz] = [110, W - 220]
    const p = sz / n
    for (let i = 0; i < n; i++) {
      c.beginPath()
      c.roundRect(x0 + p * i + p * 0.09, 486 + (110 - p * 0.82) / 2, p * 0.82, p * 0.82, 10)
      c.fill()
    }
    c.fillRect(x0, 690, sz, 8)
    c.fillRect(x0, 664, 8, 60)
    c.fillRect(x0 + sz - 8, 664, 8, 60)
    c.letterSpacing = '-2px'
    c.font = '700 84px InterHC, Inter, Arial, sans-serif'
    c.fillText('1 milimetr', W / 2, 812)
    return K
  },
})

type Miejsce = { p: THREE.Vector3; q: THREE.Quaternion; w: number }
type KartaM = { g: THREE.Group; prz: THREE.Mesh; tyl: THREE.Mesh; ram: Map<number, THREE.Mesh>; ramM: THREE.Material }
const KARTY = new WeakMap<Drukarka, { K: KartaM[]; tex: Map<string, THREE.Texture> }>()
const talia = (d: Drukarka) => {
  let q = KARTY.get(d)
  if (!q) {
    const root = d.g.parent ?? d.g
    const ramM = new THREE.MeshStandardMaterial({ color: '#0D0E0F', roughness: 0.6 })
    const K = Array.from({ length: 6 }, () => {
      const g = new THREE.Group()
      const mk = (obr: number) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }))
        m.rotation.y = obr
        g.add(m)
        return m
      }
      root.add(g)
      return { g, prz: mk(0), tyl: mk(Math.PI), ram: new Map<number, THREE.Mesh>(), ramM }
    })
    q = { K, tex: new Map() }
    KARTY.set(d, q)
    const s = q
    d.poZeruj.push(() => {
      for (const x of s.K) {
        x.g.visible = false
        for (const r of x.ram.values()) r.visible = false
      }
    })
  }
  return q
}
const OSY = new THREE.Vector3(0, 1, 0)
/** karta nr i: m = miejsce, kat = obrót wokół pionowej osi (0 = awers do kamery, π = rewers), ram = grubość czarnej ramki (0..1), wysk = wyskok do przodu przy obrocie */
const karta = (d: Drukarka, i: number, m: Miejsce, kat: number, awers: Lico, rewers: Lico, ram = 1, wysk = 0) => {
  const T = talia(d)
  const x = T.K[i]
  const obr = kat % (2 * Math.PI)
  x.g.visible = true
  const bok = Math.abs(Math.sin(obr))
  x.g.position.copy(m.p).add(new THREE.Vector3(0, 0, 1).applyQuaternion(m.q).multiplyScalar(wysk * bok * m.w * 0.52))
  x.g.quaternion.copy(m.q).multiply(new THREE.Quaternion().setFromAxisAngle(OSY, obr))
  x.g.scale.setScalar(m.w)
  const gr = ram > 0.02 ? 0.013 : 0.001
  ;([[x.prz, awers, 1], [x.tyl, rewers, -1]] as const).forEach(([s, l, z]) => {
    let t = T.tex.get(l.kl)
    if (!t) T.tex.set(l.kl, (t = tekstura(l.rys())))
    const mt = s.material as THREE.MeshBasicMaterial
    if (mt.map !== t) {
      mt.map = t
      mt.needsUpdate = true
    }
    mt.color.setScalar(1 - 0.34 * bok)
    s.scale.set(1, l.pr, 1)
    s.position.z = z * gr
  })
  if (ram > 0.02) {
    const pr = awers.pr
    let r = x.ram.get(pr)
    if (!r) {
      r = new THREE.Mesh(new RoundedBoxGeometry(1.07, pr + 0.07, 0.022, 4, 0.03), x.ramM)
      r.castShadow = true
      x.g.add(r)
      x.ram.set(pr, r)
    }
    r.visible = true
    r.scale.set(lerp(0.93, 1, ram), lerp(0.9, 1, ram), 1)
  }
}
/** osie kadru */
const osie = (c: Kadr) => {
  const f = new THREE.Vector3(...c.cel).sub(new THREE.Vector3(...c.poz)).normalize()
  const r = f.clone().cross(OSY).normalize()
  return { f, r, u: r.clone().cross(f) }
}
/** miejsce w przestrzeni, które w kadrze c wypada w punkcie (sx, sy) px i ma szerokość szer px; odl = odległość od kamery */
const wKadrze = (c: Kadr, sx: number, sy: number, szer: number, odl: number): Miejsce => {
  const { f, r, u } = osie(c)
  const s = (Math.tan(((c.fov ?? 28) * Math.PI) / 360) * odl) / 540
  const p = new THREE.Vector3(...c.poz).addScaledVector(f, odl).addScaledVector(r, (sx - 960) * s).addScaledVector(u, (540 - sy) * s)
  return { p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.clone().negate())), w: szer * s }
}
/** wyświetlacz ZT230 w panelu */
const NA_LCD: Miejsce = (() => {
  const [x0, x1] = EKRAN230.x
  const [y0, y1] = EKRAN230.y
  const z = PAR200.ZT230.zGora
  const u = new THREE.Vector3(0, y1 - y0, z(y1) - z(y0)).normalize()
  const r = new THREE.Vector3(1, 0, 0)
  const n = r.clone().cross(u)
  return { p: new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z(y0) + z(y1)) / 2).addScaledVector(n, 0.06), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, n)), w: x1 - x0 }
})()
const mieszM = (a: Miejsce, b: Miejsce, x: number): Miejsce => ({ p: a.p.clone().lerp(b.p, x), q: a.q.clone().slerp(b.q, x), w: lerp(a.w, b.w, x) })

/** historia ekranu: w chwili t karta zaczyna się obracać i po DLO pokazuje następny komunikat */
type Dzieje = [number, StanLcd | null][]
const DLO = 0.4
const obrot = (h: Dzieje, t: number) => {
  let i = 0
  let kat = 0
  for (let j = 1; j < h.length; j++) {
    kat += Math.PI * k(t, h[j][0], h[j][0] + DLO, IOQ)
    if (t >= h[j][0]) i = j
  }
  const [te, po] = [h[i][1], h[Math.max(0, i - 1)][1]]
  return { kat, awers: lico(i % 2 ? po : te), rewers: lico(i % 2 ? te : po) }
}
/** ekran w panelu jako karta (zawsze zamiast zwykłego wyświetlacza, żeby zmiana była obrotem) */
const wPanelu = (d: Drukarka, h: Dzieje, t: number) => {
  const o = obrot(h, t)
  d.lcd(null)
  karta(d, 0, NA_LCD, o.kat, o.awers, o.rewers, 0, 1)
}
/** ta sama karta w powiększeniu: x 0..1 = droga z panelu na miejsce w kadrze */
const duza = (d: Drukarka, c: Kadr, h: Dzieje, t: number, x: number, gdzie: [number, number, number, number]) => {
  if (x <= 0.001) return
  const o = obrot(h, t)
  karta(d, 1, mieszM(NA_LCD, wKadrze(c, ...gdzie), x), o.kat, o.awers, o.rewers, x)
}
/** wielkie słowo, które obraca się na miejsce jak karta (x 0 → 1) */
const slowoKarta = (d: Drukarka, tx: string, m: { p: THREE.Vector3; q: THREE.Quaternion; h: number }, kol: string, x: number) => {
  if (x <= 0.02) return
  const s = d.haslo(tx, m.p.toArray() as V3, m.h, 0, kol, 1)
  s.quaternion.copy(m.q).multiply(new THREE.Quaternion().setFromAxisAngle(OSY, (-Math.PI / 2) * (1 - x)))
}

// ═════════════════════════ przewracanie kadru ═════════════════════════

const LEW = 'M0 0H960V1080H0Z'
const PRA = 'M960 0H1920V1080H960Z'
const DLK = 0.56
/** rozkładówka: lewa i prawa strona (ta sama poza = jeden kadr na całość); zal = kolor zalewa kadr z punktu p */
type Rozkl = { od: number; L: Poza; P?: Poza; dl?: number; zal?: { od: number; p: V3; poza: Poza } }
const kartkuj = (B: Budowa, R: Rozkl[]) => {
  const swiatlo = (x: number) => ({ filter: `brightness(${x.toFixed(3)})` })
  R.forEach((r, i) => {
    const pocz = i ? r.od + (r.dl ?? DLK) : 0
    const nast = R[i + 1]
    const kon = nast?.od
    const [L, P] = [r.L, r.P ?? r.L]
    const [Lk, Pk] = r.zal ? [r.zal.poza, r.zal.poza] : [L, P]
    if (L === P) B.ujecie({ od: pocz, doo: kon, poza: L })
    else {
      B.ujecie({ od: pocz, doo: kon, poza: L, sc: () => LEW })
      B.ujecie({ od: pocz, doo: kon, poza: P, sc: () => PRA })
    }
    if (r.zal) B.ujecie({ od: r.zal.od, doo: kon, krag: { p: r.zal.p, dl: 0.44 }, poza: r.zal.poza })
    if (!nast) return
    // prawa połowa składa się na lewą
    const [a, b] = [nast.od, nast.od + (nast.dl ?? DLK)]
    const m = (a + b) / 2
    const u = (t: number) => k(t, a, b, IO)
    const [Ln, Pn] = [nast.L, nast.P ?? nast.L]
    B.ujecie({ od: a, doo: b, poza: Lk, sc: () => LEW, styl: (t) => swiatlo(1 - 0.3 * k(u(t), 0.5, 1, (v) => v)) })
    B.ujecie({ od: a, doo: b, poza: Pn, sc: () => PRA, styl: (t) => swiatlo(0.72 + 0.28 * k(u(t), 0, 0.6, (v) => v)) })
    const obr = (kat: number, j: number) => ({ transform: `perspective(2600px) rotateY(${kat.toFixed(2)}deg)`, transformOrigin: '50% 50%', ...swiatlo(j) })
    B.ujecie({ od: a, doo: m, poza: Pk, sc: () => PRA, styl: (t) => obr(-180 * u(t), 1 - 0.5 * u(t)) })
    B.ujecie({ od: m, doo: b, poza: Ln, sc: () => LEW, styl: (t) => obr(180 * (1 - u(t)), 0.75 + 0.25 * k(u(t), 0.5, 1, (v) => v)) })
    B.dz('szum', a + 0.24, 0.5)
    B.dz('klik', b - 0.03, 0.55)
  })
}

// ═════════════════════════ części ═════════════════════════

/** drugi kawałek uszkodzonego przewodu */
const PRZERWA = new WeakMap<Drukarka, Kabel[]>()
const ciagDalszy = (d: Drukarka) => {
  let q = PRZERWA.get(d)
  if (!q) {
    const m = new THREE.MeshPhysicalMaterial({ color: '#17181A', roughness: 0.55, clearcoat: 0.25 })
    q = [new Kabel(0.3, m, 50, 14), new Kabel(0.3, m, 50, 14)]
    for (const x of q) (d.g.parent ?? d.g).add(x.m)
    PRZERWA.set(d, q)
    const l = q
    d.poZeruj.push(() => l.forEach((x) => void (x.m.visible = false)))
    l.forEach((x) => void (x.m.visible = false))
  }
  return q
}

/** czujnik temperatury w powiększeniu: termometr, którego wskazanie skacze */
const Czujnik: React.FC<{ x: number; y: number; r: number; t: number }> = ({ x, y, r, t }) => {
  if (r < 2) return null
  // wskazanie przeskakuje między końcami skali co 0,34 s
  const n = Math.floor(t / 0.34)
  const w = (j: number) => [0.12, 0.9, 0.34, 1, 0.2, 0.7][((j % 6) + 6) % 6]
  const p = lerp(w(n - 1), w(n), k(t, n * 0.34, n * 0.34 + 0.16, IO))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) scale(${r / 150})`}>
        <circle r={150} fill="#FFFFFF" stroke={TUSZ} strokeWidth={9} />
        <path d="M-24 -78a24 24 0 0 1 48 0V24a46 46 0 1 1 -48 0Z" fill="#FFFFFF" stroke={TUSZ} strokeWidth={10} strokeLinejoin="round" />
        <circle cy={62} r={29} fill={ZOLTE} />
        <path d={`M0 62V${lerp(34, -74, p)}`} stroke={ZOLTE} strokeWidth={22} strokeLinecap="round" />
        <path d="M44 -70H70M44 -36H60M44 -2H70" stroke={TUSZ} strokeWidth={8} strokeLinecap="round" />
      </g>
    </svg>
  )
}

// ═════════════════════════ film ═════════════════════════

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { ED, PAN, DP } = kadry200(H)
  const LED = H.LED
  const Y = 15 // wysokość, na której stoi głowica wyjęta z drukarki
  const wolna = (c: Kadr) => ({ ...cien(c), podloga: false, klucz: LEWE })
  const etyk = (d: Drukarka) => d.etykiety({ wystaje: 0.6, druk: 'puste' })

  // ═════ 1. ZT230; kadr przewraca się na panel; STATUS zalewa go żółtym; ekran wychodzi z panelu ═════
  const FL = T(1, 'żółto') - 0.02
  const kom1 = T(1, 'komunikat')
  const O1 = 1.68
  const k0: Kl[] = [
    { t: 0, az: -31, el: 7, d: 122, cel: [0, 21.6, 0], fov: 28 },
    { t: 1.1, az: -15, el: 6, d: 107, cel: [0, 21.8, 0], fov: 28 },
    { t: O1 + DLK, az: -9, el: 5, d: 104, cel: [0, 22, 0], fov: 28 },
  ]
  const w0 = haslo({ tx: H.w, ref: lot(1.2, k0, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const p0: Poza = (d, t) => {
    const c = lot(t, k0)
    panel(d, ZLE)
    d.lcd(TERM)
    etyk(d)
    w0(d, c, 1, TUSZ)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const O2 = B.dane.sceny[1].tekstOd - 0.5 // głowica
  const DUZ: [number, number, number, number] = [690, 590, 940, 30] // gdzie stoi powiększony ekran
  const k1: Kl[] = [
    { t: O1, az: -17, el: 5, d: 15.4, cel: ED, fov: 28 },
    { t: FL + 0.3, az: -8, el: 4, d: 13.2, cel: ED, fov: 28 },
    { t: kom1 - 0.1, az: -5, el: 4, d: 13, cel: ED, fov: 28 },
    { t: kom1 + 0.6, az: -13, el: 5, d: DP * 1.75, cel: [PAN[0], PAN[1] + 0.6, PAN[2]], fov: 28 },
    { t: O2 + DLK, az: -7, el: 5, d: DP * 1.66, cel: [PAN[0], PAN[1] + 0.6, PAN[2]], fov: 28 },
  ]
  const h1: Dzieje = [[-9, TERM]]
  const wych1 = (t: number) => k(t, kom1 - 0.06, kom1 + 0.62, IOQ)
  const kam1 = (t: number) => wBok(lot(t, k1, { dryf: 0.5 }), 0.27 * k(t, kom1 - 0.1, kom1 + 0.6, IOQ))
  const p1 = (z: boolean): Poza => (d, t) => {
    const c = kam1(t)
    panel(d, ZLE)
    etyk(d)
    wPanelu(d, h1, t)
    if (z) duza(d, c, h1, t, wych1(t), DUZ)
    return { kadr: c, ust: z ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  const p1z = p1(true)
  B.napis('świeci na żółto', FL + 0.24, kom1 - 0.14, { x: 1180 })
  B.napis('komunikat na ekranie', kom1 + 0.3, O2 - 0.02, { x: 690 })
  B.dz('szum', 0.25, 0.5)
  B.dz('lampka', FL, 1)
  B.dz('uderzenie', FL + 0.08, 1)
  B.dz('wysun', kom1 + 0.1, 0.8)
  B.dz('klik', kom1 + 0.6, 0.6)

  // ═════ 2. Temperatura głowicy: karty z wynikiem obracają się i ciągle pokazują kreskę; drugi komunikat na ekranie ═════
  const zna = T(2, 'zna')
  const O3 = T(2, 'dlatego') - 0.32
  const st2 = (t: number): Stan => ({ poz: [-4.7, Y, 0], ry: Math.PI - 0.3 + 0.16 * Math.sin((t - O2) * 0.9), rx: 1.02 })
  const k2: Kl[] = [
    { t: O2, az: -5, el: 3, d: 34, cel: [0, Y, 0], fov: 28 },
    { t: O3 + DLK, az: 4, el: 3, d: 28.5, cel: [0, Y, 0], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    tylkoPustka(d)
    const s = st2(t)
    postaw(d, 0, s)
    ;[0, 1, 2].forEach((i) => {
      const m = wKadrze(c, [1330, 1532, 1734][i], 560, 180, 22)
      if (i === 2) return karta(d, 4, m, 0, znak('°C'), znak('°C'))
      const kat = [0, 1, 2, 3].reduce((q, j) => q + Math.PI * k(t, zna - 0.3 + j * 0.42 + i * 0.13, zna + 0.06 + j * 0.42 + i * 0.13, IOQ), 0)
      karta(d, 2 + i, m, kat, znak('–'), znak('–'))
    })
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  B.napis('nieznana temperatura głowicy', zna - 0.06, O3 - 0.04)
  for (let j = 0; j < 4; j++) B.dz('licznik', zna - 0.06 + j * 0.42, 0.35)

  const zmi = T(2, 'zmianę')
  const hea = T(2, 'head')
  const O4 = T(3, 'nie') - 0.5 // „nie dotykaj”
  const h3: Dzieje = [[-9, TERM], [zmi - 0.26, ZIMNA], [T(2, 'też') - 0.02, TERM], [hea - 0.3, ZIMNA]]
  const k3: Kl[] = [
    { t: O3, az: -10, el: 5, d: DP * 1.72, cel: [PAN[0], PAN[1] + 0.6, PAN[2]], fov: 28 },
    { t: O4 + DLK, az: 3, el: 4, d: DP * 1.52, cel: [PAN[0], PAN[1] + 0.6, PAN[2]], fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const c = wBok(lot(t, k3, { dryf: 0.5 }), 0.27)
    panel(d, ZLE)
    etyk(d)
    wPanelu(d, h3, t)
    duza(d, c, h3, t, 1, DUZ)
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  }
  B.napis('dwa komunikaty na zmianę', T(2, 'na') - 0.06, O4 - 0.02, { x: 690 })
  for (const [a] of h3.slice(1)) {
    B.dz('szum', a + 0.16, 0.45)
    B.dz('klik', a + DLO - 0.02, 0.8)
  }

  // ═════ 3. Otwarta drukarka z głowicą; ZIMNA na ekranie, MOŻE PARZYĆ po drugiej stronie karty ═════
  const O5 = T(3, 'ekran') - 0.22
  const O6 = T(3, 'a') - 0.18
  const O7 = T(4, 'wyłącz') - 0.52
  const k4: Kl[] = [
    { t: O4, az: 33, el: 14, d: 62, cel: [1.6, 15.6, 9], fov: 28 },
    { t: O5 + DLK, az: 24, el: 11, d: 46, cel: [1.8, 14.4, 12], fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    bezObudowy(d)
    panel(d, ZLE)
    otwarta(d, 1)
    d.etykiety({ wystaje: 0.6, druk: 'puste' })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.napis('nie dotykaj głowicy', T(3, 'nie') - 0.02, O5 + 0.02)
  B.podpis('głowica', [6.4, 15.4, 14.6], T(3, 'głowicy') - 0.04, O5 - 0.06, 330, -150, { poza: p4 })

  const k5: Kl[] = [
    { t: O5, az: -17, el: 6, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: O6 + DLK, az: -9, el: 6, d: 103, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w5 = haslo({ tx: 'ZIMNA', ref: lot((O5 + O6) / 2 + 0.3, k5, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  const W5 = O5 + DLK - 0.12
  const pion = (a: number) => new THREE.Quaternion().setFromAxisAngle(OSY, a)
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    panel(d, ZLE)
    d.lcd(ZIMNA)
    etyk(d)
    const m = w5.miejsce(d)
    slowoKarta(d, 'ZIMNA', { p: new THREE.Vector3(...m.poz), q: pion(m.a), h: m.h }, TUSZ, k(t, W5, W5 + 0.24, OUT))
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  }
  B.dz('uderzenie', W5 + 0.14, 0.8)

  const goracy = (c: Kadr, tlo = ZOLTE) => ({ ...zalane(tlo), podloga: false, cienR: 12, cienCel: [2.7, 16.48, 16.14] as V3, klucz: [8, 18, 46] as V3, niebo: 1.2, otoczenie: 0.55 })
  const k6: Kl[] = [
    { t: O6, az: 22, el: -18, d: 44, cel: [2.6, 21.4, 16], fov: 28 },
    { t: O6 + DLK + 0.2, az: 9, el: -20, d: 38, cel: [2.6, 21.4, 16], fov: 28 },
    { t: O7 + DLK, az: 1, el: -20, d: 36, cel: [2.6, 21.4, 16], fov: 28 },
  ]
  const W6 = T(3, 'może') - 0.1
  const ref6 = lot((W6 + O7) / 2, k6, { dryf: 0 })
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    samaGlowica(d)
    pasek(d, 1)
    const m = wKadrze(ref6, 960, 190, 100, 60)
    const r = d.szerHasla('MOŻE PARZYĆ')
    slowoKarta(d, 'MOŻE PARZYĆ', { p: m.p, q: m.q, h: (m.w * 16.2) / r }, TUSZ, k(t, W6, W6 + 0.24, OUT))
    return { kadr: c, ust: goracy(c) }
  }
  B.dz('uderzenie', W6 + 0.14, 0.9)
  B.dz('syk', T(3, 'parzyć'), 0.4)

  // ═════ 4. Rozkładówka: wyłącznik i stygnąca głowica; druga strona: ten sam wyłącznik i panel, który wstaje ═════
  const WYL = T(4, 'drukarkę') + 0.1
  const ost = T(4, 'ostygnąć')
  const O8 = T(4, 'potem') - 0.24
  const WLA = T(4, 'włącz') + 0.06
  const O9 = T(5, 'komunikat') - 0.42
  const W = zlacza(H.w).wlacznik
  const kW: Kl[] = [
    { t: O7, az: -146, el: 9, d: 32, cel: W, fov: 28 },
    { t: WYL, az: -156, el: 7, d: 23, cel: W, fov: 28 },
    { t: WLA, az: -161, el: 6, d: 21, cel: W, fov: 28 },
    { t: O9 + DLK, az: -163, el: 6, d: 20, cel: W, fov: 28 },
  ]
  const p7L: Poza = (d, t) => {
    d.dod.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v) + k(t, WLA - 0.03, WLA + 0.03, (v) => v))
    d.dod.zasilanie(0, null)
    return { kadr: wBok(lot(t, kW), -0.25), ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: W }) }
  }
  const k7: Kl[] = [
    { t: O7, az: 10, el: -22, d: 46, cel: [2.6, 16.9, 16], fov: 28 },
    { t: O8 + DLK, az: -4, el: -22, d: 41, cel: [2.6, 16.9, 16], fov: 28 },
  ]
  const p7P: Poza = (d, t) => {
    const c = wBok(lot(t, k7), 0.25)
    const x = k(t, WYL + 0.3, ost + 0.5, (v) => v)
    samaGlowica(d)
    pasek(d, 1 - x)
    return { kadr: c, ust: goracy(c, miesz(ZOLTE, SZARE, x)) }
  }
  const h8: Dzieje = [[-9, null], [WLA + 0.16, LOGO]]
  const k8: Kl[] = [
    { t: O8, az: 10, el: 5, d: DP * 1.62, cel: [PAN[0] + 0.5, PAN[1], PAN[2]], fov: 28 },
    { t: O9 + DLK, az: 3, el: 5, d: DP * 1.5, cel: [PAN[0] + 0.5, PAN[1], PAN[2]], fov: 28 },
  ]
  const p8P: Poza = (d, t) => {
    const c = wBok(lot(t, k8), 0.25)
    const dt = t - WLA
    panel(d, poWlaczeniu200(dt))
    etyk(d)
    if (dt > 0.16) wPanelu(d, h8, t)
    else d.lcd(null)
    return { kadr: c, ust: jasno({ ...cien(c), tlo: SZARE }) }
  }
  B.napis('wyłącz drukarkę', T(4, 'wyłącz') - 0.02, O8 + 0.06, { x: 480 })
  B.napis('głowica stygnie', T(4, 'ostygnąć') - 0.3, O8 - 0.02, { x: 1440 })
  B.napis('włącz jeszcze raz', T(4, 'włącz') - 0.04, O9 + 0.04, { x: 480 })
  B.dz('przelacznik', WYL, 1)
  B.dz('syk', ost, 0.5)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.2, 0.4)

  // ═════ 5. Komunikat wraca: karta na ekranie obraca się z powrotem; kabel głowicy; luźny albo uszkodzony ═════
  const POWR = T(5, 'wraca') - 0.2
  const FL5 = POWR + DLO - 0.06
  const O10 = T(5, 'winny') - 0.12
  const O11 = T(5, 'luźny') - 0.36
  const h9: Dzieje = [[-9, LOGO], [POWR, TERM]]
  const k9: Kl[] = [
    { t: O9, az: -10, el: 5, d: 17, cel: ED, fov: 28 },
    { t: FL5, az: -4, el: 4, d: 14, cel: ED, fov: 28 },
    { t: O10 + DLK, az: 3, el: 4, d: 13.2, cel: ED, fov: 28 },
  ]
  const p9 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k9)
    panel(d, z ? ZLE : poWlaczeniu200(Math.min(1.95, t - WLA)))
    etyk(d)
    wPanelu(d, h9, t)
    return { kadr: c, ust: z ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.dz('klik', POWR + DLO - 0.02, 0.8)
  B.dz('lampka', FL5, 1)
  B.dz('uderzenie', FL5 + 0.06, 0.8)

  const DR10: V3[] = [[1.3, 13.7, 11.8], [0.4, 14.1, 10.6], [-0.8, 14.6, 9.4], [-1.9, 15.3, 8], [-2.8, 16, 6.6], [-4.4, 16.6, 4.4], [-6.2, 17, 2.9]]
  const k10: Kl[] = [
    { t: O10, az: 170, el: 40, d: 40, cel: [0, 14.8, 10], fov: 28 },
    { t: T(5, 'który'), az: 120, el: 34, d: 36, cel: [0, 14.8, 10], fov: 28 },
    { t: O11 + DLK, az: 80, el: 30, d: 36, cel: [0, 14.8, 10], fov: 28 },
  ]
  const p10: Poza = (d, t) => {
    const c = lot(t, k10)
    bezObudowy(d)
    for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica]) g.visible = false
    d.tasma.g.visible = d.wydruk.g.visible = false
    const s: Stan = { poz: DOM }
    postaw(d, 0, s)
    kabel(d, 0, s, DR10, { bok: [0.05, 0.36, 0.1], opaski: [0.04, 0.2, 0.4] })
    return { kadr: c, ust: jasno({ ...cien(c), cienR: 16, cienCel: [0, 13, 10] }) }
  }
  B.podpis('kabel głowicy', [-1.3, 15.2, 8.9], T(5, 'kabel') - 0.04, O11 - 0.04, -420, -230, { poza: p10 })
  B.podpis('głowica', [5.6, 13.0, 16.4], T(5, 'głowicę') - 0.02, O11 - 0.04, 330, 110, { poza: p10 })
  B.dz('klik', T(5, 'kabel'), 0.5)
  B.dz('klik', T(5, 'głowicę'), 0.5)

  const DR11: V3[] = [[-1.0, 1.0, -4.0], [-3.6, 1.1, -5.6], [-7.4, 1.0, -5.2], [-11, 1.4, -3.4], [-16, 2, -1.6], [-28, 3, 0]]
  const O12 = T(6, 'mógł') - 0.52
  const luz = T(5, 'luźny')
  const usz = T(5, 'uszkodzony')
  const s11 = (t: number): Stan => ({ poz: [0, Y, 0], ry: Math.PI - 0.5 - 0.05 * Math.sin((t - O11) * 1.1), rx: -0.8 })
  const OPK = { bok: [0.05, 0.36, 0.1] as V3, opaski: [0.05, 0.24, 0.5] }
  /** wtyczka kołysze się w gnieździe: raz odstaje jedna strona, raz druga */
  const chwiej = (t: number) => {
    const u = k(t, luz - 0.1, luz + 0.16, OUT)
    return { wys: u * (0.42 + 0.16 * Math.sin((t - luz) * 7)), skos: u * 0.19 * Math.cos((t - luz) * 5.2) }
  }
  const cel11 = naGl(s11(O11 + 1), [0.3, 0.9, -1.9])
  const p11L: Poza = (d, t) => {
    const c = wBok(lot(t, [{ t: O11, az: 7, el: 9, d: 27, cel: cel11, fov: 28 }, { t: O12 + DLK, az: -5, el: 8, d: 23, cel: cel11, fov: 28 }]), -0.25)
    tylkoPustka(d)
    const s = s11(t)
    postaw(d, 0, s)
    kabel(d, 0, s, DR11.map((p) => naGl(s, p)), { ...OPK, ...chwiej(t) })
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  const U0 = 0.27
  const p11P: Poza = (d, t) => {
    tylkoPustka(d)
    const s = s11(O11)
    postaw(d, 0, s)
    const C = kabel(d, 0, s, DR11.map((p) => naGl(s, p)), OPK)
    const x = glowice(d).gl[0]
    const r = k(t, usz - 0.14, usz + 0.1, OUT) * (1 + 0.12 * drga(t, usz + 0.1, 5, 6))
    // izolacja pęka, w przerwie widać miedź
    C.forEach((q, n) => {
      const pol = r * (n ? 0.034 : 0.012)
      if (pol < 0.002) return
      x.wiazki[n].ustaw(wycinek(q, 0, U0 - pol, 14))
      const dal = ciagDalszy(d)[n]
      dal.ustaw(wycinek(q, U0 + pol, 1, 16))
      dal.m.visible = true
      x.rdzenie[n].ustaw(wycinek(q, U0 - pol - 0.01, U0 + pol + 0.01, 6))
      x.rdzenie[n].m.visible = true
    })
    const cel = lerp3(C[0].getPointAt(U0).toArray() as V3, C[1].getPointAt(U0).toArray() as V3, 0.6)
    const c = wBok(lot(t, [{ t: O11, az: -4, el: 9, d: 24, cel, fov: 28 }, { t: usz + 0.2, az: 2, el: 8, d: 17, cel, fov: 28 }, { t: O12 + DLK, az: 6, el: 8, d: 15.6, cel, fov: 28 }]), 0.25)
    return { kadr: c, ust: jasno({ ...wolna(c), tlo: SZARE }) }
  }
  B.napis('luźny kabel', luz - 0.04, O12 - 0.02, { x: 480 })
  B.napis('uszkodzony kabel', usz - 0.04, O12 - 0.02, { x: 1440 })
  B.dz('wtyczka', luz, 0.7)
  B.dz('napiecie', usz - 0.1, 0.5)
  B.dz('oderwij', usz + 0.06, 0.6)

  // ═════ 6. Czujnik temperatury jest częścią głowicy; stara i nowa głowica jak awers i rewers ═════
  const czu = T(6, 'czujnik')
  const czs = T(6, 'częścią')
  const wym = T(6, 'wymienia')
  const cal = T(6, 'całą')
  const O13 = T(7, 'potrzebna') - 0.5
  const KAR: [number, number] = [wym - 0.06, cal + 0.1] // obrót: stara do tyłu, nowa do przodu
  const R12 = 9
  const s12 = (t: number, n: 0 | 1): Stan => {
    const f = Math.PI * (k(t, ...KAR, IOQ) + n)
    const prec = n ? 0 : 34 * k(t, KAR[1] - 0.12, KAR[1] + 0.36, IN)
    return { poz: [R12 * Math.sin(f), Y - 0.6 - prec, R12 * Math.cos(f) - R12], ry: Math.PI - 0.24 + f + 0.1 * Math.sin((t - O12) * 0.9), rx: 1.05 }
  }
  const k12: Kl[] = [
    { t: O12, az: -6, el: 3, d: 27, cel: [0.6, Y, 0], fov: 28 },
    { t: czu + 0.3, az: 2, el: 3, d: 23.5, cel: [-0.4, Y + 0.4, 0], fov: 28 },
    { t: KAR[0], az: 3, el: 3, d: 24, cel: [-0.2, Y + 0.3, 0], fov: 28 },
    { t: KAR[1], az: 0, el: 3, d: 29, cel: [0, Y, 0], fov: 28 },
    { t: O13 + DLK, az: -3, el: 3, d: 27.5, cel: [0, Y, 0], fov: 28 },
  ]
  const p12: Poza = (d, t) => {
    const c = lot(t, k12)
    tylkoPustka(d)
    if (t < KAR[1] + 0.36) postaw(d, 0, s12(t, 0))
    if (t > KAR[0]) postaw(d, 1, s12(t, 1))
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  const cz12 = (t: number): V3 => naGl(s12(t, 0), [2.6, -0.06, 0.8])
  const SCH = [czs - 0.1, czs + 0.36] // kółko z termometrem wraca do głowicy
  B.N.push({
    od: czu - 0.1,
    doo: KAR[0] + 0.3,
    poza: p12,
    el: (t, c) => {
      const [x, y] = naEkran(c, cz12(t))
      const we = k(t, czu - 0.08, czu + 0.24, SPR)
      const sch = k(t, SCH[0], SCH[1], IOQ)
      const [X, Yy] = [lerp(x, 520, we * (1 - sch)), lerp(y, 300, we * (1 - sch))]
      const znika = 1 - k(t, KAR[0] - 0.06, KAR[0] + 0.1)
      return (
        <div style={{ opacity: znika }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={`M${x} ${y}L${X} ${Yy}`} stroke="#FFFFFF" strokeWidth={12} strokeLinecap="round" />
            <path d={`M${x} ${y}L${X} ${Yy}`} stroke={TUSZ} strokeWidth={6} strokeLinecap="round" />
          </svg>
          <Czujnik x={X} y={Yy} r={lerp(6, 170, we) * lerp(1, 0.2, sch)} t={t} />
        </div>
      )
    },
  })
  B.napis('czujnik temperatury', czu - 0.04, czs - 0.16, { x: 1140, y: 200 })
  B.napis('część głowicy', czs - 0.02, KAR[0] - 0.02)
  B.napis('wymiana całej głowicy', wym + 0.02, O13 - 0.02)
  B.dz('klik', czu, 0.6)
  B.dz('licznik', czu + 0.4, 0.35)
  B.dz('wysun', SCH[0] + 0.1, 0.5)
  B.dz('dotyk', SCH[1], 0.8)
  B.dz('szum', KAR[0] + 0.2, 0.6)
  B.dz('klik', KAR[1], 0.8)

  // ═════ 7. ORYGINALNA; dwie wersje jak dwie karty: 203 i 300 dpi ═════
  const ory = T(7, 'oryginalna')
  const O14 = T(7, 'dwieście') - 0.5
  const O15 = T(8, 'po') - 0.46
  const k13: Kl[] = [
    { t: O13, az: -12, el: 4, d: 34, cel: [0, Y + 1.6, 0], fov: 28 },
    { t: ory, az: -3, el: 4, d: 29, cel: [0, Y + 1.7, 0], fov: 28 },
    { t: O14 + DLK, az: 5, el: 4, d: 28, cel: [0, Y + 1.7, 0], fov: 28 },
  ]
  const ref13 = lot((ory + O14) / 2, k13, { dryf: 0 })
  const W13 = ory - 0.12
  const p13: Poza = (d, t) => {
    const c = lot(t, k13)
    tylkoPustka(d)
    postaw(d, 1, { poz: [0, Y - 0.6, 0], ry: Math.PI - 0.3 + 0.55 * k(t, O13, O14 + DLK, (v) => v), rx: lerp(1.05, 0.86, k(t, O13, O14 + DLK, IO)) })
    const m = wKadrze(ref13, 960, 300, 100, 40)
    const r = d.szerHasla('ORYGINALNA')
    slowoKarta(d, 'ORYGINALNA', { p: m.p, q: m.q, h: (m.w * 15.6) / r }, TUSZ, k(t, W13, W13 + 0.24, OUT))
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  B.napis('głowica Zebry w tej samej wersji', T(7, 'tej') - 0.1, O14 + 0.06, { y: 900 })
  B.dz('uderzenie', W13 + 0.14, 0.8)
  B.dz('klik', T(7, 'tej'), 0.5)

  const trz = T(7, 'trzysta')
  const p14 = (n: 0 | 1): Poza => (d, t) => {
    const c = wBok(lot(t, [{ t: O14, az: n ? 6 : -6, el: 3, d: 37, cel: [0, Y - 3, 0], fov: 28 }, { t: O15 + DLK, az: 0, el: 3, d: 34, cel: [0, Y - 3, 0], fov: 28 }]), n ? 0.25 : -0.25)
    tylkoPustka(d)
    postaw(d, n, { poz: [0, Y + 2.7, 0], ry: Math.PI + (n ? 0.2 : -0.2) + 0.08 * Math.sin((t - O14) * 1.1), rx: 1.05 })
    const a = n ? trz - 0.16 : T(7, 'dwieście') - 0.16
    karta(d, 2 + n, wKadrze(c, n ? 1440 : 480, 716, 690, 28), Math.PI * (1 - k(t, a, a + 0.44, IOQ)), rozdz(n ? 300 : 203), rozdz(0))
    return { kadr: c, ust: n ? jasno({ ...wolna(c), tlo: SZARE }) : jasno(wolna(c)) }
  }
  B.dz('klik', T(7, 'dwieście') + 0.24, 0.9)
  B.dz('klik', trz + 0.24, 0.9)

  // ═════ 8. Po naprawie: karta na ekranie obraca się na PRINTER READY, świeci tylko zielony STATUS ═════
  const MOC = T(8, 'printer') + 0.06
  const WL2 = MOC - 2.7 // włączona: wszystkie diody, na końcu sam STATUS
  const tyl = T(8, 'tylko')
  const O16 = T(9, 'kabel') - 0.46
  const h15: Dzieje = [[-9, LOGO], [MOC - 0.32, RDY]]
  const WR = MOC + 0.62 // wielkie słowo
  const ZJA = tyl + 0.12 // kamera zjeżdża na diody
  const k15: Kl[] = [
    { t: O15, az: -30, el: 7, d: 74, cel: [-2, 18.6, 8], fov: 28 },
    { t: MOC - 0.5, az: -9, el: 4, d: 15, cel: ED, fov: 28 },
    { t: MOC + 0.12, az: -6, el: 4, d: 14, cel: ED, fov: 28 },
    { t: WR, az: 13, el: 6, d: 107, cel: [0, 21.6, 0], fov: 28 },
    { t: ZJA, az: 17, el: 6, d: 104, cel: [0, 21.6, 0], fov: 28 },
    { t: ZJA + 0.62, az: -3, el: 4, d: 13.6, cel: ED, fov: 28 },
    { t: O16 + DLK, az: 4, el: 4, d: 12.8, cel: ED, fov: 28 },
  ]
  const w15 = haslo({ tx: 'PRINTER READY', ref: lot((WR + ZJA) / 2, k15, { dryf: 0 }), gora: GORA200, szer: 0.88 })
  const p15 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k15)
    panel(d, z ? GOTOWA : poWlaczeniu200(t - WL2))
    etyk(d)
    wPanelu(d, h15, t)
    if (z) {
      const m = w15.miejsce(d)
      const x = k(t, WR - 0.05, WR + 0.24, OUT) * (1 - k(t, ZJA - 0.12, ZJA + 0.1, IN))
      slowoKarta(d, 'PRINTER READY', { p: new THREE.Vector3(...m.poz), q: pion(m.a), h: m.h }, '#FFFFFF', x)
    }
    return { kadr: c, ust: z ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  const p15z = p15(true)
  B.napis('po naprawie', T(8, 'po') - 0.02, MOC - 0.4)
  B.napis('świeci tylko zielony STATUS', ZJA + 0.36, O16 - 0.02)
  B.dz('szum', O15 + 0.6, 0.4)
  B.dz('lampka', MOC, 1)
  B.dz('klik', MOC - 0.32 + DLO, 0.8)
  B.dz('uderzenie', MOC + 0.1, 1)
  B.dz('szum', MOC + 0.4, 0.5)
  B.dz('uderzenie', WR, 0.7)
  B.dz('szum', ZJA + 0.3, 0.5)
  B.dz('lampka', T(8, 'zielony'), 0.6)

  // ═════ 9. Kabel i głowica obok siebie, wymiana w serwisie; ostatnia kartka: serwis-zebry.pl ═════
  const zgl = T(9, 'zgłoś')
  const gl9 = T(9, 'głowicę')
  const s16: Stan = { poz: [0, Y, 0], ry: Math.PI - 0.5, rx: -0.8 }
  const p16L: Poza = (d, t) => {
    tylkoPustka(d)
    postaw(d, 0, s16)
    const w = 2.6 * (1 - k(t, O16 + 0.3, T(9, 'kabel') + 0.4, IOQ))
    kabel(d, 0, s16, DR11.map((p) => naGl(s16, [p[0], p[1], p[2] - w])), { ...OPK, wys: w })
    const cel = naGl(s16, [-1.2, 0.9, -2.6])
    const c = wBok(lot(t, [{ t: O16, az: 6, el: 9, d: 34, cel, fov: 28 }, { t: zgl + 0.5, az: -4, el: 8, d: 30, cel, fov: 28 }]), -0.25)
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  const p16P: Poza = (d, t) => {
    tylkoPustka(d)
    postaw(d, 1, { poz: [0, Y, 0], ry: Math.PI - 1.2 + 1.15 * k(t, O16 + 0.2, gl9 + 0.4, OUT) + 0.1 * (t - O16), rx: 1.05 })
    const c = wBok(lot(t, [{ t: O16, az: -4, el: 3, d: 42, cel: [0, Y, 0], fov: 28 }, { t: zgl + 0.5, az: 4, el: 3, d: 37, cel: [0, Y, 0], fov: 28 }]), 0.25)
    return { kadr: c, ust: jasno({ ...wolna(c), tlo: SZARE }) }
  }
  B.napis('kabel', T(9, 'kabel') - 0.04, zgl - 0.24, { x: 480, y: 890 })
  B.napis('głowica', gl9 - 0.04, zgl - 0.24, { x: 1440, y: 890 })
  B.napis('wymiana w serwisie', T(9, 'serwisie') - 0.1, zgl - 0.24)
  B.dz('wtyczka', T(9, 'kabel') + 0.36, 0.7)
  B.dz('klik', gl9, 0.6)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: LED(0), reszta: (d) => d.lcd(RDY) })
  const pK = B.U.pop()!.poza

  kartkuj(B, [
    { od: 0, L: p0 },
    { od: O1, L: p1(false), zal: { od: FL, p: LED(0), poza: p1z } },
    { od: O2, L: p2 },
    { od: O3, L: p3 },
    { od: O4, L: p4 },
    { od: O5, L: p5 },
    { od: O6, L: p6 },
    { od: O7, L: p7L, P: p7P },
    { od: O8, L: p7L, P: p8P },
    { od: O9, L: p9(false), zal: { od: FL5, p: LED(0), poza: p9(true) } },
    { od: O10, L: p10 },
    { od: O11, L: p11L, P: p11P },
    { od: O12, L: p12 },
    { od: O13, L: p13 },
    { od: O14, L: p14(0), P: p14(1) },
    { od: O15, L: p15(false), zal: { od: MOC, p: LED(0), poza: p15z } },
    { od: O16, L: p16L, P: p16P },
    { od: zgl - 0.2, L: pK },
  ])
  return q
}

export const Zt230CzujnikTemperaturyGlowicy = utworzFilm('ZT230', film)
