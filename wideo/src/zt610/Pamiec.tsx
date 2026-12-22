import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { EK_H, EK_W, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, naEkranie, naPanelu, type Drukarka, type Wersja } from './model'
import { M, ZIEL, cien, haslo, oknoSlowa, panel, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// „Out of Memory” na ZT610 i ZT620: etykieta nie mieści się w pamięci drukarki.
// Motyw: „za szerokie, żeby się zmieścić”. Pamięć to otwarta skrzynka obok drukarki, a etykieta to klocek, który ma do niej wpaść.
// Pole druku szerokie na całą głowicę uderza w brzegi skrzynki i zostaje na wierzchu; po wpisaniu Label Width na szerokość etykiety
// wpada na dno i zostaje zapas. Potem dochodzą grafika i czcionka (najpierw za duże), a dane wysłane „na kartę” spadają na podłogę,
// bo tej karty nie ma. Skrzynka, klocki i kreskowana karta są umowne (nie są częścią drukarki), bez liczb o wielkości pamięci.
// Szerokość w punktach przy 203 dpi (8 punktów na milimetr): ZT610 głowica 104 mm = 832, etykieta 50 mm = 400;
// ZT620 głowica 168 mm = 1344, etykieta 80 mm = 640.

/** komunikat Zebry: „XXX not stored. Out of memory.” */
const kom = (co: string): StanEkranu => ({ e: 'alert', tyt: 'Out of Memory', l: [`${co} not stored.`, 'Out of memory.'], kol: 'r' })
const GRAF = kom('Graphic')
const FORM = kom('Format')
const CZC = kom('Font')
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }

const LISTA_DRUK: [string, 0 | 1, string?][] = [['Print Quality', 0], ['Label Position', 0], ['Sensors', 0], ['Print Station', 0]]
const LISTA_JAK = (szer: number): [string, 0 | 1, string?][] => [
  ['Print Quality', 0],
  ['Darkness', 1, '20.0'],
  ['Print Speed', 1, '6.0'],
  ['Print Type', 1, 'Thermal Transfer'],
  ['Label Type', 1, 'Gap/Notch'],
  ['Label Length', 1, '400'],
  ['Label Width (Dots)', 1, String(szer)],
  ['Label Position', 0],
]

// ───────────────────────── skrzynka (pamięć) i klocki ─────────────────────────

/**
 * etyk = szerokość etykiety w filmie (cm), glow = cała głowica (104 i 168 mm), skb = ile razy klocki przy skrzynce są większe niż etykieta
 * w drukarce, sx = środek skrzynki (stoi na podłodze na prawo od drukarki), sd = skala za dużej grafiki i czcionki
 */
const PAR = {
  ZT610: { etyk: 5, glow: 10.4, skb: 2, sx: 40, sd: 2 },
  ZT620: { etyk: 8, glow: 16.8, skb: 1.6, sx: 50, sd: 2.2 },
} satisfies Record<Wersja, { etyk: number; glow: number; skb: number; sx: number; sd: number }>
const WYS = 5 // wysokość etykiety
const GR = 0.8 // grubość klocka
const SZ = 8
const WN = 15.4 // światło skrzynki
const SC = 1.4 // grubość ścianki
const DNO = 3.8
const RANT = 24 // wysokość brzegu

type Kloc = 'grafika' | 'format' | 'czcionka' | 'dane'
const KW = 6.6 // klocek: szerokość i wysokość (skala 1)
const KH = 5.4
type Moje = { skrz: THREE.Group; pole: THREE.Group; prawa: THREE.Group; pasy: THREE.Texture; kl: Record<Kloc, THREE.Group>; karta: THREE.Group }
const MOJE = new WeakMap<Drukarka, Moje>()
const PX = 150

const kodPaskowy = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const p: number[] = []
  let q = 11
  for (let i = 0; i < 49; i++) {
    q = (q * 31 + 17) % 101
    p.push(1 + (q % 4))
  }
  const j = w / p.reduce((a, b) => a + b, 0)
  p.forEach((v, i) => {
    if (i % 2 === 0) c.fillRect(x, y, v * j, h)
    x += v * j
  })
}
const moje = (d: Drukarka): Moje => {
  let m = MOJE.get(d)
  if (m) return m
  const { etyk: ETYK, glow: GLOW, sx: SX } = PAR[d.wersja]
  const papier = new THREE.MeshPhysicalMaterial({ color: '#FBFBF9', roughness: 0.5, clearcoat: 0.15 })
  const ciemny = new THREE.MeshPhysicalMaterial({ color: '#1B2733', roughness: 0.5, clearcoat: 0.25 })
  const tylny = new THREE.MeshStandardMaterial({ color: '#33465A', roughness: 0.75 })
  const siatka = (g: THREE.BufferGeometry, mt: THREE.Material, r: THREE.Object3D) => {
    const s = new THREE.Mesh(g, mt)
    s.castShadow = s.receiveShadow = true
    r.add(s)
    return s
  }
  /** nadruk na licu klocka: środek (x, y), rozmiar w cm */
  const lico = (r: THREE.Object3D, x: number, y: number, w: number, h: number, rys: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const kn = plotno(Math.round(w * PX), Math.round(h * PX))
    const c = kn.getContext('2d')!
    rys(c, kn.width, kn.height)
    const t = tekstura(kn)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55 }))
    p.position.set(x, y, GR / 2 + 0.012)
    p.receiveShadow = true
    r.add(p)
    return t
  }
  const f = (c: CanvasRenderingContext2D, w: number, cm: number) => (c.font = `${w} ${cm * PX}px InterHC, Inter, Arial, sans-serif`)

  // ── skrzynka: cokół z napisem, dwie ścianki, tylna płyta; otwarta od góry i od przodu
  const skrz = new THREE.Group()
  const W = WN + 2 * SC
  const gl = 7.4
  siatka(new RoundedBoxGeometry(W, DNO, gl, 4, 0.35), ciemny, skrz).position.set(0, DNO / 2, 0)
  for (const s of [-1, 1]) siatka(new RoundedBoxGeometry(SC, RANT, gl, 4, 0.35), ciemny, skrz).position.set(s * (WN / 2 + SC / 2), RANT / 2, 0)
  siatka(new RoundedBoxGeometry(W - 0.6, RANT - 0.7, 0.9, 3, 0.3), tylny, skrz).position.set(0, (RANT - 0.7) / 2, -gl / 2 + 0.5)
  {
    const kn = plotno(W * 60, DNO * 60)
    const c = kn.getContext('2d')!
    c.fillStyle = '#FFFFFF'
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    c.font = `800 ${2.35 * 60}px InterHC, Inter, Arial, sans-serif`
    c.letterSpacing = `${0.16 * 60}px`
    c.fillText('PAMIĘĆ', (W * 60) / 2, (DNO * 60) / 2 + 0.92 * 60)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(W, DNO), new THREE.MeshBasicMaterial({ map: tekstura(kn), transparent: true, toneMapped: false }))
    p.position.set(0, DNO / 2, gl / 2 + 0.02)
    skrz.add(p)
  }
  skrz.position.set(SX, 0, SZ)

  // ── pole druku: z lewej etykieta z nadrukiem, z prawej puste miejsce w żółte pasy (szerokość zmienia się płynnie)
  const pole = new THREE.Group()
  siatka(new RoundedBoxGeometry(ETYK, WYS, GR, 3, 0.12), papier, pole).position.set(ETYK / 2, WYS / 2, 0)
  lico(pole, ETYK / 2, WYS / 2, ETYK, WYS, (c, w) => {
    c.fillStyle = '#15171A'
    c.textBaseline = 'alphabetic'
    f(c, 800, 0.8)
    c.fillText('A12-04', 0.42 * PX, 1.15 * PX)
    f(c, 550, 0.33)
    c.fillText('Magazyn 2  ·  regał 12', 0.42 * PX, 1.72 * PX)
    c.fillRect(0.42 * PX, 1.98 * PX, w - 0.84 * PX, 0.05 * PX)
    kodPaskowy(c, 0.42 * PX, 2.3 * PX, w - 0.84 * PX, 1.65 * PX)
    f(c, 550, 0.34)
    c.textAlign = 'center'
    c.fillText('0411 2231 0098', w / 2, 4.5 * PX)
  })
  const prawa = new THREE.Group()
  prawa.position.set(ETYK, 0, 0)
  const pusty = new THREE.MeshPhysicalMaterial({ color: '#FFE9A8', roughness: 0.5, clearcoat: 0.15 })
  siatka(new THREE.BoxGeometry(1, WYS - 0.04, GR - 0.04), pusty, prawa).position.set(0.5, WYS / 2, 0)
  const PAS = GLOW - ETYK
  const pasy = lico(prawa, 0.5, WYS / 2, 1, WYS - 0.04, () => {})
  {
    // pasy narysowane na płótnie o pełnej szerokości pustego pola; przy zwężaniu przycina je powtarzanie tekstury
    const kn = plotno(Math.round(PAS * PX), Math.round(WYS * PX))
    const c = kn.getContext('2d')!
    c.fillStyle = '#FFE9A8'
    c.fillRect(0, 0, kn.width, kn.height)
    c.strokeStyle = '#F5B400'
    c.lineWidth = 0.34 * PX
    for (let x = -kn.height; x < kn.width + kn.height; x += 1.0 * PX) {
      c.beginPath()
      c.moveTo(x, kn.height + 20)
      c.lineTo(x + kn.height + 40, -20)
      c.stroke()
    }
    pasy.image = kn
    pasy.needsUpdate = true
  }
  pole.add(prawa)

  // ── klocki: grafika, format (układ etykiety), czcionka, dane; początek układu w środku dolnej krawędzi
  const kloc = (rys: (c: CanvasRenderingContext2D, W: number, H: number) => void) => {
    const g = new THREE.Group()
    siatka(new RoundedBoxGeometry(KW, KH, GR, 3, 0.14), papier, g).position.set(0, KH / 2, 0)
    lico(g, 0, KH / 2, KW, KH, rys)
    return g
  }
  const kl: Record<Kloc, THREE.Group> = {
    grafika: kloc((c, w, h) => {
      const m = 0.55 * PX
      c.save()
      c.beginPath()
      c.roundRect(m, m, w - 2 * m, h - 2 * m, 0.25 * PX)
      c.clip()
      c.fillStyle = '#BFD6EA'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#F5B400'
      c.beginPath()
      c.arc(w * 0.72, h * 0.33, 0.55 * PX, 0, 7)
      c.fill()
      c.fillStyle = '#3A5F7D'
      c.beginPath()
      c.moveTo(0, h)
      c.lineTo(w * 0.36, h * 0.34)
      c.lineTo(w * 0.72, h)
      c.fill()
      c.fillStyle = '#20303C'
      c.beginPath()
      c.moveTo(w * 0.4, h)
      c.lineTo(w * 0.7, h * 0.52)
      c.lineTo(w * 1.02, h)
      c.fill()
      c.restore()
      c.lineWidth = 0.1 * PX
      c.strokeStyle = TUSZ
      c.beginPath()
      c.roundRect(m, m, w - 2 * m, h - 2 * m, 0.25 * PX)
      c.stroke()
    }),
    format: kloc((c, w, h) => {
      c.fillStyle = c.strokeStyle = TUSZ
      c.lineWidth = 0.09 * PX
      const m = 0.55 * PX
      c.beginPath()
      c.roundRect(m, m, w - 2 * m, h - 2 * m, 0.25 * PX)
      c.stroke()
      c.strokeRect(1.0 * PX, 1.0 * PX, 1.5 * PX, 1.5 * PX)
      c.beginPath()
      c.moveTo(1.0 * PX, 1.0 * PX)
      c.lineTo(2.5 * PX, 2.5 * PX)
      c.moveTo(2.5 * PX, 1.0 * PX)
      c.lineTo(1.0 * PX, 2.5 * PX)
      c.stroke()
      c.fillRect(2.95 * PX, 1.05 * PX, 2.6 * PX, 0.28 * PX)
      c.fillRect(2.95 * PX, 1.62 * PX, 2.0 * PX, 0.2 * PX)
      c.fillRect(2.95 * PX, 2.12 * PX, 2.3 * PX, 0.2 * PX)
      kodPaskowy(c, 1.0 * PX, 2.95 * PX, w - 2.0 * PX, 1.4 * PX)
    }),
    czcionka: kloc((c, w, h) => {
      c.fillStyle = TUSZ
      c.textAlign = 'center'
      c.textBaseline = 'alphabetic'
      f(c, 800, 4.1)
      c.fillText('Aa', w / 2, h / 2 + 1.42 * PX)
    }),
    dane: kloc((c, w, h) => {
      // plik: kartka z zagiętym rogiem i wierszami
      c.strokeStyle = c.fillStyle = TUSZ
      c.lineWidth = 0.12 * PX
      c.lineJoin = 'round'
      const [a, b, g, e] = [w / 2 - 1.55 * PX, h / 2 - 2.0 * PX, w / 2 + 1.55 * PX, h / 2 + 2.0 * PX]
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(g - 0.95 * PX, b)
      c.lineTo(g, b + 0.95 * PX)
      c.lineTo(g, e)
      c.lineTo(a, e)
      c.closePath()
      c.moveTo(g - 0.95 * PX, b)
      c.lineTo(g - 0.95 * PX, b + 0.95 * PX)
      c.lineTo(g, b + 0.95 * PX)
      c.stroke()
      for (let i = 0; i < 4; i++) c.fillRect(a + 0.45 * PX, b + (1.35 + 0.58 * i) * PX, (i === 3 ? 1.3 : 2.2) * PX, 0.2 * PX)
    }),
  }

  // ── karta, której nie ma: sam kreskowany obrys (ścięty róg jak w karcie pamięci)
  const karta = new THREE.Group()
  {
    const [w, h, r] = [KARTA_W, KARTA_H, 4]
    const P: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, h - r], [w / 2 - r, h], [-w / 2, h], [-w / 2, 0]]
    const kr = new THREE.MeshBasicMaterial({ color: '#5F6F7C', toneMapped: false })
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]]
      const L = Math.hypot(b[0] - a[0], b[1] - a[1])
      const n = Math.max(2, Math.round(L / 2.5))
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n
        const s = new THREE.Mesh(new RoundedBoxGeometry((L / n) * 0.58, 0.42, 0.42, 2, 0.15), kr)
        s.position.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 0.25, 0)
        s.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0])
        karta.add(s)
      }
    }
  }
  d.g.add(skrz, pole, karta, ...Object.values(kl))
  const schowaj = () => {
    for (const g of [skrz, pole, karta, ...Object.values(kl)]) {
      g.visible = false
      g.rotation.set(0, 0, 0)
      g.scale.setScalar(1)
    }
    skrz.position.set(SX, 0, SZ)
  }
  schowaj()
  d.poZeruj.push(schowaj)
  m = { skrz, pole, prawa, pasy, kl, karta }
  MOJE.set(d, m)
  return m
}
const KARTA_W = 16
const KARTA_H = 21
const KX = -38 // karta stoi na lewo od drukarki

/** pole druku: x, y = środek dolnej krawędzi, szer = szerokość w skali drukarki (od etykiety do całej głowicy) */
const ustawPole = (d: Drukarka, q: { x: number; y: number; z: number; sk?: number; szer: number; kat?: number; rx?: number }) => {
  const { pole, prawa, pasy } = moje(d)
  const { etyk: ETYK, glow: GLOW, skb } = PAR[d.wersja]
  const { x, y, z, sk = skb, szer, kat = 0, rx = 0 } = q
  const p = Math.max(0, szer - ETYK)
  pole.visible = true
  pole.scale.setScalar(sk)
  pole.rotation.set(rx, 0, kat)
  pole.position.set(x - (Math.cos(kat) * szer * sk) / 2, y - (Math.sin(kat) * szer * sk) / 2, z)
  prawa.visible = p > 0.02
  prawa.scale.x = Math.max(0.01, p)
  pasy.repeat.set(p / (GLOW - ETYK), 1)
}
const ustawKloc = (d: Drukarka, n: Kloc, x: number, y: number, z: number, sk: number, kat = 0) => {
  const g = moje(d).kl[n]
  g.visible = true
  g.position.set(x, y, z)
  g.scale.setScalar(sk)
  g.rotation.set(0, 0, kat)
  return g
}
const skrzynka = (d: Drukarka, drg = 0) => {
  const { skrz } = moje(d)
  skrz.visible = true
  skrz.position.x = PAR[d.wersja].sx + drg
}
/** spadanie od y0 (chwila a) do y1 (uderzenie w chwili b) z krótkim odbiciem */
const spad = (t: number, a: number, b: number, y0: number, y1: number, odb = 1.2) => (t < b ? lerp(y0, y1, clamp01((t - a) / (b - a)) ** 2) : y1 + odb * Math.abs(Math.sin((t - b) * 11)) * Math.exp(-(t - b) * 7.5))
/** drgnięcie skrzynki po uderzeniach */
const wstrzas = (t: number, A: number[], o = 0.5) => A.reduce((s, a) => s + o * drga(t, a, 9, 8), 0)

/** światło obejmuje drukarkę i skrzynkę */
const razem = (c: Kadr, W = 0) => {
  const q = cien(c)
  return { ...q, cienR: Math.max(q.cienR!, 58 + 0.9 * W), cienCel: [18 + 0.6 * W, 14, 2] as V3 }
}

// ───────────────────────── znaki 2D ─────────────────────────

/** linia wymiarowa między dwoma punktami 3D z podpisem na płytce; we = jak daleko się rozwinęła */
const Wymiar: React.FC<{ kadr: Kadr; a: V3; b: V3; tx: string; we: number; wy: number; kol?: string; dol?: boolean }> = ({ kadr, a, b, tx, we, wy, kol = TUSZ, dol = true }) => {
  const [x0, y0] = naEkran(kadr, a)
  const [x1e, y1e] = naEkran(kadr, b)
  const [x1, y1] = [lerp(x0, x1e, we), lerp(y0, y1e, we)]
  const [sx, sy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const L = (kolr: string, gr: number) => (
    <g stroke={kolr} strokeWidth={gr} strokeLinecap="round">
      <line x1={x0} y1={y0} x2={x1} y2={y1} />
      <line x1={x0} y1={y0 - 20} x2={x0} y2={y0 + 20} />
      <line x1={x1} y1={y1 - 20} x2={x1} y2={y1 + 20} />
    </g>
  )
  return (
    <div style={{ opacity: clamp01(we * 5) * (1 - wy), fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {L('#FFFFFF', 15)}
        {L(kol, 7)}
      </svg>
      <div style={{ position: 'absolute', left: sx, top: sy + (dol ? 62 : -62), transform: 'translate(-50%,-50%)', background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '8px 26px 12px', fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre', opacity: k(we, 0.35, 0.7, (x) => x) }}>{tx}</div>
    </div>
  )
}
/** ramka wokół prostokąta między dwoma punktami 3D */
const Ramka: React.FC<{ kadr: Kadr; a: V3; b: V3; kol: string; zap?: number; moc?: number; sk?: number; gr?: number }> = ({ kadr, a, b, kol, zap = 8, moc = 1, sk = 1, gr = 9 }) => {
  const [x0, y0] = naEkran(kadr, a)
  const [x1, y1] = naEkran(kadr, b)
  const w = (Math.abs(x1 - x0) + 2 * zap) * sk
  const h = (Math.abs(y1 - y0) + 2 * zap) * sk
  const [x, y] = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: moc }}>
      <rect x={x} y={y} width={w} height={h} rx={16} fill="none" stroke="#FFFFFF" strokeWidth={gr + (gr > 7 ? 7 : 4)} />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="none" stroke={kol} strokeWidth={gr} />
    </svg>
  )
}

/** ślad dotknięcia na szkle: kółko, które się rozchodzi */
const Dotyk: React.FC<{ kadr: Kadr; p: V3; x: number; kol?: string }> = ({ kadr, p, x, kol = TUSZ }) => {
  const [cx, cy] = naEkran(kadr, p)
  const r = lerp(14, 52, k(x, 0, 1, OUT))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(x, 0, 0.1) * (1 - k(x, 0.55, 1)) }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFFFFF" strokeWidth={15} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={kol} strokeWidth={7} />
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const pamiec = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W } = H
  const S = (n: number) => B.S(n)
  const { etyk: ETYK, glow: GLOW, skb: SKB, sx: SX, sd: SD } = PAR[H.w]
  const F = H.z620 ? 1.13 : 1
  /** ile razy dalej stoi kamera, gdy w kadrze są drukarka i skrzynka; o ile przesunięty jest środek tej pary */
  const F2 = H.z620 ? 1.17 : 1
  const DX = SX - 40
  const CEL_EKR = (dx = 0, dy = 0): V3 => naPanelu(EKR.x + dx, EKR.y + dy, EKR_Z)
  /** drukarka z lewej, skrzynka z prawej */
  const OBA = (t: number, az: number, d = 117, x = 15): Kl => ({ t, az, el: 6, d: d * F2, cel: [x + 0.55 * DX, 24.5, 0], fov: 28 })
  /** dioda STATUS: zielona = drukarka gotowa; przy Out of Memory instrukcja nie podaje diod, więc nic nie pokazujemy */
  const status = (d: Drukarka, gotowa: boolean) => panel(d, [gotowa ? 'g' : null, null, null, null, null])
  const etyk = (d: Drukarka, wystaje: number, posuw = 0) => {
    d.barwiaca({ posuw })
    d.etykiety({ szer: ETYK, wystaje, posuw, druk: 'druk', ugiecie: 0.8 })
  }
  const swiatlo = (c: Kadr) => razem(c, W)
  const PUNKTY = GLOW * 80 // 8 punktów na milimetr
  const CEL_P = String(ETYK * 80)

  // ═════ 1. Pole druku wylatuje z drukarki i nie mieści się w skrzynce: dwa uderzenia, potem komunikat ═════
  const BUM1 = 0.95
  const BUM2 = 1.95
  const kmk = T(1, 'komunikat')
  const ALARM = T(1, 'out') - 0.12
  const s2 = S(2)
  const POZA = s2 + 0.24
  const ekw = T(2, 'ekran')
  const gra = T(2, 'grafiki')
  const forT = T(2, 'formatu')
  const cz = T(2, 'czcionki')
  const k1: Kl[] = [
    { t: 0, az: 26, el: 15, d: 62 * F, cel: [13 + 0.5 * DX, 27, 14], fov: 28 },
    { t: BUM1 - 0.1, az: 8, el: 9, d: 102 * F2, cel: [22 + 0.8 * DX, 20.8, 6], fov: 28 },
    { t: BUM2 - 0.05, az: 2, el: 8, d: 97 * F2, cel: [23 + 0.8 * DX, 20.6, 6], fov: 28 },
    { t: kmk + 0.12, az: -8, el: 4, d: 30, cel: CEL_EKR(1.2, 0.6), fov: 28 },
    { t: ALARM - 0.12, az: -4, el: 3, d: 25, cel: CEL_EKR(0.6, 0.9), fov: 28 },
    OBA(ALARM + 0.32, 7, 119),
    OBA(POZA + 0.02, 1, 116),
    { t: T(2, 'zabrakło') + 0.1, az: 4, el: 8, d: 98 * F2, cel: [25 + 0.9 * DX, 19.2, 6], fov: 28 },
    { t: T(2, 'pamięci') + 0.42, az: 9, el: 9, d: 93 * F2, cel: [28.5 + DX, 18.4, 6], fov: 28 },
    { t: ekw + 0.12, az: -4, el: 4, d: 26, cel: CEL_EKR(3.0, 1.6), fov: 28 },
    { t: gra - 0.3, az: 2, el: 3, d: 20.5, cel: CEL_EKR(3.2, 1.5), fov: 28 },
    { t: S(3) + 0.3, az: 6, el: 3, d: 19.4, cel: CEL_EKR(3.2, 1.5), fov: 28 },
  ]
  const sl1 = haslo({ tx: 'OUT OF MEMORY', ref: lot(4.1, k1, { dryf: 0 }), szer: 0.84 })
  const zab = T(2, 'zabrakło')
  const pam = T(2, 'pamięci')
  const PRO2 = [zab + 0.08, pam + 0.06]
  /** lot pola z wylotu nad skrzynkę i dwa uderzenia w jej brzegi */
  const lotPola = (t: number) => {
    const x = k(t, -0.25, BUM1 - 0.22, IOQ)
    if (t < BUM1 - 0.22) return { x: lerp(ET_X + GLOW / 2, SX, x), y: lerp(23, 29, x) + 3.5 * Math.sin(Math.PI * x), z: lerp(27, SZ, x) + 13 * Math.sin(Math.PI * x), sk: lerp(1, SKB, x), kat: -0.16 * Math.sin(Math.PI * x) }
    const y1 = spad(t, BUM1 - 0.22, BUM1, 29, RANT, 1.4)
    const pod = 6 * k(t, BUM1 + 0.42, BUM2 - 0.24, OUT) // drugie podejście z większej wysokości
    const y = t < BUM1 + 0.42 ? y1 : t < BUM2 - 0.24 ? RANT + pod : spad(t, BUM2 - 0.24, BUM2, RANT + 6, RANT, 1.6)
    const proby = PRO2.reduce((s, a) => s + 2.4 * impuls(t, a, 0.24), 0)
    return { x: SX, y: y + proby, z: SZ, sk: SKB, kat: 0.06 * drga(t, BUM1, 5, 7) - 0.08 * drga(t, BUM2, 5, 6) + PRO2.reduce((s, a) => s + 0.04 * drga(t, a + 0.24, 6, 8), 0) }
  }
  const A2 = [gra - 0.03, forT - 0.03, cz - 0.03]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1, { ped: true })
    etyk(d, 0.6)
    status(d, t < kmk)
    d.pokaz(t < kmk ? GOTOWA : t < A2[1] ? GRAF : t < A2[2] ? FORM : CZC)
    skrzynka(d, wstrzas(t, [BUM1, BUM2], 0.6) + wstrzas(t, PRO2.map((a) => a + 0.24), 0.35))
    ustawPole(d, { ...lotPola(t), szer: GLOW })
    // klocki przy ekranie: kolejny spada z góry i spycha poprzedni w dół (tak jak na ekranie zmienia się wiersz: grafika, format, czcionka)
    const [ex, ey, ez] = naPanelu(EKR.x + 7.0, EKR.y - 0.7, EKR_Z)
    ;(['grafika', 'format', 'czcionka'] as Kloc[]).forEach((n, i) => {
      const we = k(t, A2[i] - 0.2, A2[i], IN)
      const wy = i < 2 ? k(t, A2[i + 1] - 0.06, A2[i + 1] + 0.26, IN) : 0
      if (we <= 0 || wy >= 1) return
      ustawKloc(d, n, ex, lerp(ey + 9, ey, we) - 11 * wy + 0.3 * Math.abs(drga(t, A2[i], 4, 9)), ez + 2.4 - 0.5 * wy, 0.72, 0.05 * drga(t, A2[i], 5, 8))
    })
    sl1(d, c, oknoSlowa(t, ALARM + 0.34, POZA), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.34, ALARM + 0.6, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(swiatlo(c)) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(swiatlo(c)) } } })
  B.ujecie({ od: POZA - 0.06, krag: { p: [SX, RANT + 4, SZ + 2], dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(swiatlo(c)) } } })
  B.napis('nie mieści się', BUM2 - 0.02, kmk - 0.1)
  B.dz('oderwij', 0.12, 0.6)
  B.dz('uderzenie', BUM1, 1)
  B.dz('kaseta', BUM1, 0.6)
  B.dz('uderzenie', BUM2, 1)
  B.dz('kaseta', BUM2, 0.8)
  B.dz('szum', 2.35, 0.45)
  B.dz('lampka', kmk + 0.02, 0.8)
  B.dz('uderzenie', ALARM + 0.34, 1)

  // ═════ 2. Skrzynka = pamięć; ekran mówi, czego drukarka nie zapisała ═════
  B.podpis('pole druku', [SX - GLOW * SKB * 0.5 + 0.5, RANT + 0.86 * WYS * SKB, SZ + 1], POZA + 0.2, pam + 0.34, -330, -90)
  const wie = T(2, 'mówi') - 0.04
  const cze = T(2, 'czego')
  B.N.push({ od: wie, doo: S(3) + 0.1, el: (t, kadr) => <Ramka kadr={kadr} a={naEkranie(40, 281)} b={naEkranie(440, 324)} kol={TUSZ} zap={0} gr={6} moc={k(t, wie, wie + 0.12)} sk={lerp(1.2, 1, k(t, wie, wie + 0.2, OUT)) + [gra, forT, cz].reduce((s, a) => s + 0.03 * impuls(t, a - 0.05, 0.26), 0)} /> })
  B.podpis('co się nie zapisało', naEkranie(448, 302), cze - 0.04, gra - 0.3, 520, 150)
  const NAZ: [string, number, number][] = [['grafika', gra, forT - 0.12], ['format', forT + 0.18, cz - 0.12], ['czcionka', cz + 0.18, S(3) - 0.02]]
  for (const [tx, a, b] of NAZ) B.napis(tx, a + 0.02, b, { x: 1400, y: 870 })
  B.dz('szum', POZA, 0.4)
  for (const a of PRO2) B.dz('kaseta', a + 0.24, 0.6)
  B.dz('klik', pam + 0.02, 0.4)
  B.dz('szum', ekw - 0.15, 0.45)
  B.dz('klik', wie + 0.04, 0.6)
  for (const a of [gra, forT, cz]) {
    B.dz('uderzenie', a - 0.03, 0.55)
    B.dz('klik', a, 0.6)
  }

  // ═════ 3. Mocne wejście 10,5 s: pole druku na całą głowicę; potem leci nad skrzynkę i puste miejsce nie wpuszcza go do środka ═════
  const s3 = S(3)
  const sze = T(3, 'szerokość')
  const obe = T(3, 'obejmuje')
  const cal = T(3, 'całą')
  const zaj = T(3, 'zajmuje')
  const nap = T(3, 'na')
  const s4 = S(4)
  const LOT3 = zaj - 0.06
  const BUM0 = T(3, 'pamięć') + 0.16
  const xc = ET_X + GLOW / 2
  const FP = H.z620 ? 1.42 : 1 // bliski kadr na pole: ZT620 ma pole 1,6 raza szersze
  const k3: Kl[] = [
    { t: s3 - 0.05, az: 30, el: 20, d: 62 * FP, cel: [xc, 27, 18], fov: 28 },
    { t: sze + 0.1, az: 12, el: 22, d: 38 * FP, cel: [xc, 26.4, 23], fov: 28 },
    { t: cal + 0.26, az: 3, el: 22, d: 34 * FP, cel: [xc, 26.5, 23.5], fov: 28 },
    { t: LOT3 - 0.02, az: 0, el: 21, d: 34 * FP, cel: [xc, 26.6, 23.5], fov: 28 },
    { t: BUM0 + 0.06, az: -6, el: 8, d: 103 * F2, cel: [22 + 0.85 * DX, 20.6, 5], fov: 28 },
    { t: s4 + 0.35, az: 2, el: 7, d: 92 * F2, cel: [26.6 + DX, 20.2, 6], fov: 28 },
  ]
  // pole leży ukośnie pod głowicą, przodem do kamery: lewy brzeg przy ściance, jak etykieta w drukarce
  const KAT3 = -0.72
  const wysP = (t: number) => k(t, s3 + 0.12, s3 + 0.72, OUT)
  const szer3 = (t: number) => lerp(ETYK, GLOW, k(t, sze - 0.04, sze + 0.56, IOQ))
  const poleP = (t: number) => ({ y: lerp(27.4, 23.9, wysP(t)), z: lerp(18.8, 27.2, wysP(t)) })
  B.ujecie({
    od: s3 - 0.02,
    krag: { p: naPanelu(EKR.x + 7.5, EKR.y + 1, EKR_Z + 2), dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      etyk(d, -0.2)
      status(d, false)
      d.pokaz(GRAF)
      skrzynka(d, wstrzas(t, [BUM0], 0.6))
      const s = szer3(t)
      if (t < LOT3) ustawPole(d, { x: ET_X + s / 2, ...poleP(t), sk: 1, szer: s, rx: KAT3 })
      else {
        const e = k(t, LOT3, BUM0 - 0.16, IO)
        const { y, z } = poleP(t)
        const yy = t < BUM0 - 0.16 ? lerp(y, RANT + 3.2, e) + 5 * Math.sin(Math.PI * e) : spad(t, BUM0 - 0.16, BUM0, RANT + 3.2, RANT, 1.4)
        ustawPole(d, { x: lerp(xc, SX, e), y: yy, z: lerp(z, SZ, e) + 6 * Math.sin(Math.PI * e), sk: lerp(1, SKB, e), szer: GLOW, rx: KAT3 * (1 - k(e, 0, 0.7, OUT)), kat: -0.1 * Math.sin(Math.PI * e) + 0.06 * drga(t, BUM0, 5, 7) })
      }
      return { kadr: c, ust: jasno(swiatlo(c)) } // jedno światło w całym ujęciu: cień nie może przeskoczyć, gdy pole odlatuje
    },
  })
  /** punkt na dolnej (albo górnej) krawędzi pola; u = cm od lewego brzegu */
  const brzeg = (t: number, u: number, v: number): V3 => {
    const { y, z } = poleP(t)
    return [ET_X + u, y + v * Math.cos(KAT3), z + v * Math.sin(KAT3) + 0.5]
  }
  const KW3 = LOT3 - 0.02 // wymiary schodzą, zanim pole odleci
  B.N.push({ od: sze - 0.05, doo: KW3, el: (t, kadr) => <Wymiar kadr={kadr} a={brzeg(t, 0, -0.7)} b={brzeg(t, szer3(t), -0.7)} tx="szerokość druku" we={k(t, sze - 0.05, sze + 0.12, OUT)} wy={k(t, KW3 - 0.12, KW3)} /> })
  // ten sam wymiar na głowicy; pionowe linie łączą końce obu wymiarów
  const G3: [V3, V3] = [M(ET_X, 29.6, 21.4), M(ET_X + GLOW, 29.6, 21.4)]
  B.N.push({
    od: obe,
    doo: KW3,
    el: (t, kadr) => {
      const w = k(t, obe, obe + 0.34, OUT)
      const Q = [[brzeg(t, 0, -0.7), G3[0]], [brzeg(t, GLOW, -0.7), G3[1]]].map(([a, b]) => [naEkran(kadr, a), naEkran(kadr, b)])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, KW3 - 0.12, KW3) }}>
          {Q.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], w)} y2={lerp(a[1], b[1], w)} stroke="#FFFFFF" strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
          ))}
        </svg>
      )
    },
  })
  B.N.push({ od: cal - 0.04, doo: KW3, el: (t, kadr) => <Wymiar kadr={kadr} a={G3[0]} b={G3[1]} tx="cała głowica" we={k(t, cal - 0.04, cal + 0.3, OUT)} wy={k(t, KW3 - 0.12, KW3)} dol={false} /> })
  B.podpis('puste miejsce', [SX - (GLOW * SKB) / 2 + ((GLOW + ETYK) / 2) * SKB, RANT + 0.6 * WYS * SKB, SZ + 1], nap - 0.04, s4 - 0.04, -20, -250)
  B.dz('szum', s3, 0.6)
  B.dz('wysun', s3 + 0.4, 0.6)
  B.dz('nasun', sze + 0.4, 0.7)
  B.dz('klik', obe + 0.1, 0.5)
  B.dz('uderzenie', cal + 0.24, 0.5)
  B.dz('oderwij', LOT3 + 0.06, 0.5)
  B.dz('uderzenie', BUM0, 0.9)
  B.dz('kaseta', BUM0, 0.7)

  // ═════ 4. Print › Print Quality › Label Width: na klawiaturze szerokość etykiety, pole zwęża się i wpada do skrzynki ═════
  const dru = T(4, 'druk')
  const JAK = T(4, 'jakość') + 0.1
  const lab = T(4, 'szerokość')
  const LAB = lab + 0.16
  const wpi = T(4, 'wpisz')
  const OKEJ = T(4, 'swojej') + 0.02
  const TK = CEL_P.split('').map((_, i) => lerp(wpi + 0.1, OKEJ - 0.3, i / (CEL_P.length - 1)))
  const BUM3 = OKEJ + 0.74
  const s5 = S(5)
  const SL = 1.72 // duży ekran 20,6 × 36,4 cm
  const XL = H.z620 ? 6 : 4
  const YL = 19.6
  const naPl = (u: number, v: number): V3 => [XL + (u / EK_W - 0.5) * 12 * SL, YL + ((0.5 - v / EK_H) * 12 * SL * EK_H) / EK_W, 14.1]
  const od3 = s4 - 0.04
  const FW = 1.075
  const cx4 = (XL - 10.3 + SX + (GLOW * SKB) / 2) / 2
  const k3b: Kl[] = [
    { t: od3 - 0.05, az: -9, el: 4, d: 93 * FW, cel: [cx4 - 0.6, 20.6, 4], fov: 28 },
    { t: JAK, az: -5, el: 4, d: 90 * FW, cel: [cx4, 20.6, 4], fov: 28 },
    { t: wpi + 0.1, az: 0, el: 4, d: 88 * FW, cel: [cx4, 20.6, 4], fov: 28 },
    { t: BUM3 + 0.3, az: 4, el: 5, d: 88 * FW, cel: [cx4 + 0.4, 20.4, 4], fov: 28 },
  ]
  const [za, zb] = [OKEJ + 0.08, OKEJ + 0.5]
  const uz = (t: number) => k(t, za, zb, IO)
  const OBR = LAB + 0.3 // obrót dużego ekranu: lista → klawiatura
  const ekr3 = (d: Drukarka, t: number) => {
    const o = k(t, OBR - 0.18, OBR + 0.18, IO)
    const n = TK.filter((a) => t >= a).length
    const e: StanEkranu =
      o < 0.5
        ? t < JAK + 0.24
          ? { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_DRUK, traf: t >= JAK ? 0 : undefined }
          : { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAK(PUNKTY), traf: t >= LAB ? 6 : undefined }
        : { e: 'adres', nag: 'Print', nazwa: 'Label Width (Dots)', v: n ? CEL_P.slice(0, n) : String(PUNKTY), traf: t >= OKEJ && t < OKEJ + 0.4 ? '✓' : n && t < TK[n - 1] + 0.16 ? CEL_P[n - 1] : undefined }
    d.plansza(o < 0.5 ? 0 : 1, e, [XL, YL, 14], [0, o < 0.5 ? Math.PI * o : -Math.PI * (1 - o), 0], SL)
  }
  const LEWY = SX - (GLOW * SKB) / 2 // lewy brzeg pola leżącego na skrzynce
  const LEWY_E = SX - WN / 2 + 1.2 // lewy brzeg etykiety w skrzynce
  const pole3 = (t: number) => {
    const s = lerp(GLOW, ETYK, uz(t))
    const lewy = lerp(LEWY, LEWY_E, k(t, za + 0.04, BUM3 - 0.2, IO))
    const y = spad(t, BUM3 - 0.24, BUM3, RANT, DNO, 1.5)
    return { x: lewy + (s * SKB) / 2, y, z: SZ, szer: s, kat: 0.05 * drga(t, BUM3, 5, 8) }
  }
  B.ujecie({
    od: od3,
    krag: { p: [SX, RANT + 0.5 * WYS * SKB, SZ + 1], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k3b)
      tylkoPustka(d)
      ekr3(d, t)
      skrzynka(d, wstrzas(t, [BUM3], 0.45))
      ustawPole(d, pole3(t))
      return { kadr: c, ust: jasno({ ...swiatlo(c), cienCel: [20 + 0.6 * DX, 12, 4] }) }
    },
  })
  {
    // ścieżka stoi nad dużym ekranem, z lewej: po prawej są podpisy przy skrzynce
    const cz4: [string, number][] = [['Print', dru - 0.02], ['Print Quality', JAK - 0.06], ['Label Width', lab]]
    B.L.push({ od: cz4[0][1], doo: BUM3 + 0.1, x: 560, y: 22, rozm: 46, czl: true, grupy: cz4.map(([tx, od], i) => ({ tx: i ? `  ›  ${tx}` : tx, od })) })
  }
  const dot = (a: number, p: V3) => {
    B.N.push({ od: a, doo: a + 0.42, el: (t, kadr) => <Dotyk kadr={kadr} p={p} x={(t - a) / 0.42} /> })
    B.dz('dotyk', a, 0.9)
  }
  const klaw = (z: string): V3 => { const i = '123456789.0✓'.indexOf(z); return naPl(36 + (i % 3) * 138 + 66, 284 + Math.floor(i / 3) * 134 + 64) }
  dot(JAK, naPl(330, 158 + 38))
  dot(LAB, naPl(360, 158 + 6 * 78 + 38))
  TK.forEach((a, i) => dot(a, klaw(CEL_P[i])))
  dot(OKEJ, klaw('✓'))
  B.napis(`${PUNKTY} punkty = cała głowica`, OBR + 0.12, wpi - 0.02, { x: 1420, y: 80, rozm: 48 })
  B.napis('szerokość etykiety w punktach', wpi + 0.02, OKEJ - 0.02, { x: 1420, y: 80, rozm: 48 })
  B.napis(`${ETYK * 10} mm = ${CEL_P} punktów (203 dpi)`, OKEJ + 0.06, BUM3 + 0.24, { x: 1420, y: 80, rozm: 48 })
  B.dz('szum', od3, 0.4)
  B.dz('klik', JAK + 0.24, 0.4)
  B.dz('wysun', OBR, 0.6)
  B.dz('nasun', zb - 0.1, 0.6)
  B.dz('uderzenie', BUM3, 1)
  B.dz('kaseta', BUM3, 0.7)

  // ═════ 5. Projekt etykiety: za duża grafika i czcionka wystają ponad brzeg; po odchudzeniu zostaje zapas ═════
  const pro = T(5, 'projekt')
  const gr4 = T(5, 'grafik')
  const cz4 = T(5, 'czcionek')
  const od4 = BUM3 + 0.3
  const s6 = S(6)
  const k4: Kl[] = [
    { t: od4 - 0.05, az: -18, el: 7, d: 112 * F2, cel: [16 + 0.6 * DX, 22.5, 2], fov: 28 },
    { t: pro + 0.4, az: -12, el: 7, d: 106 * F2, cel: [18 + 0.65 * DX, 22.5, 3], fov: 28 },
    { t: gr4, az: -5, el: 7, d: 96 * F2, cel: [21 + 0.75 * DX, 21.5, 4], fov: 28 },
    { t: s6 + 0.3, az: 0, el: 7, d: 90 * F2, cel: [23 + 0.85 * DX, 19.8, 4], fov: 28 },
  ]
  const SM = 1.02 // mały klocek = połowa dużego
  const SMD = 0.72 // dane
  const Y1 = DNO + WYS * SKB // wierzch etykiety w skrzynce
  const UG = pro + 0.06
  const UF = T(5, 'etykiety') + 0.24
  const MG = [gr4 - 0.2, gr4 + 0.1] as const
  const MF = [cz4 - 0.2, cz4 + 0.08] as const
  const XG = SX - WN / 2 + 0.35 + (KW * SM) / 2
  const XF = SX + WN / 2 - 0.35 - (KW * SM) / 2
  const XE = LEWY_E + (ETYK * SKB) / 2
  /** zawartość skrzynki po uderzeniu etykiety: grafika i czcionka */
  const zawartosc = (d: Drukarka, t: number) => {
    ustawPole(d, { x: XE, y: DNO, z: SZ, szer: ETYK })
    const g = k(t, MG[0], MG[1], IO)
    const f = k(t, MF[0], MF[1], IO)
    const sg = lerp(SD, SM, g)
    if (t > UG - 0.5) ustawKloc(d, 'grafika', lerp(SX, XG, g), spad(t, UG - 0.34, UG, 56, Y1, 1.2), SZ, sg, 0.03 * drga(t, UG, 5, 8))
    if (t > UF - 0.5) {
      const naG = Y1 + KH * sg // stoi na grafice, dopóki sama nie zmaleje i nie zsunie się obok
      const y = t < MF[0] ? spad(t, UF - 0.34, UF, 66, naG, 1.2) : lerp(naG, Y1, k(t, MF[0] + 0.12, MF[1] + 0.1, IN))
      ustawKloc(d, 'czcionka', lerp(SX, XF, f), y + 0.5 * Math.abs(drga(t, MF[1] + 0.1, 4, 9)), SZ + 0.05, lerp(SD, SM, f), 0.03 * drga(t, UF, 5, 8))
    }
  }
  const UD4 = [UG, UF, MF[1] + 0.1]
  B.ujecie({
    od: od4,
    krag: { p: [SX, 14, SZ], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4)
      etyk(d, 0.6)
      status(d, false)
      d.pokaz(GRAF)
      skrzynka(d, wstrzas(t, UD4, 0.4))
      zawartosc(d, t)
      return { kadr: c, ust: jasno(swiatlo(c)) }
    },
  })
  // podpisy stoją między drukarką a skrzynką, nie na drukarce
  B.napis('projekt etykiety', pro - 0.04, T(5, 'mniej') - 0.1, { x: 1190 })
  B.napis('mniejsze grafiki', gr4 - 0.16, cz4 - 0.2, { x: 1190 })
  B.napis('mniejsze czcionki', cz4 - 0.06, s6 + 0.04, { x: 1190 })
  B.N.push({ od: MF[1] + 0.12, doo: s6 + 0.12, el: (t, kadr) => { const a = MF[1] + 0.12; const x = SX - WN / 2 - 3.6; return <WymiarV kadr={kadr} a={[x, Y1 + KH * SM + 0.2, SZ + 3]} b={[x, RANT, SZ + 3]} tx="zapas" we={k(t, a, a + 0.26, OUT)} wy={k(t, s6 - 0.02, s6 + 0.12)} /> } })
  B.dz('szum', od4, 0.4)
  B.dz('uderzenie', UG, 0.8)
  B.dz('kaseta', UG, 0.4)
  B.dz('uderzenie', UF, 0.8)
  B.dz('wysun', gr4 - 0.12, 0.6)
  B.dz('wysun', cz4 - 0.12, 0.6)
  B.dz('kaseta', MF[1] + 0.1, 0.6)

  // ═════ 6. Dane wysłane na kartę, której nie ma: przelatują przez kreski i spadają na podłogę; potem trafiają do pamięci drukarki ═════
  const s7 = S(7)
  const dan = T(6, 'danych')
  const nma = T(6, 'nie', 2)
  const nak = T(6, 'na')
  const kar = T(6, 'karcie')
  const PODL = nma + 0.3 // uderzenie w podłogę
  const PODN = kar - 0.1
  const DOL = Math.min(kar + 0.72, s7 - 0.14) // dane wpadają do skrzynki
  const k5: Kl[] = [
    { t: s6 - 0.05, az: -22, el: 8, d: 112 * F, cel: [-14, 22, 2], fov: 28 },
    { t: dan, az: -14, el: 8, d: 100, cel: [-20, 21, 4], fov: 28 },
    { t: PODL + 0.1, az: -8, el: 8, d: 90, cel: [-22, 19, 5], fov: 28 },
    { t: PODN - 0.05, az: -3, el: 8, d: 94, cel: [-18, 20, 4], fov: 28 },
    { t: DOL + 0.1, az: 4, el: 7, d: 128 * F2, cel: [2 + 0.6 * DX, 25, 0], fov: 28 },
    { t: s7 + 0.3, az: 5, el: 7, d: 127 * F2, cel: [3 + 0.6 * DX, 25, 0], fov: 28 },
  ]
  const ZK = 9
  const WL = T(6, 'program') - 0.15 // dane z programu wlatują nad kartę
  const KRAWEDZ = Y1 + KH * SM // tu, na grafice i czcionce, kładą się dane
  const daneP = (d: Drukarka, t: number) => {
    const g = moje(d).kl.dane
    if (t < WL - 0.02) return
    if (t < PODN) {
      // wlatuje z lewej z góry, zwalnia nad kartą, spada przez jej kreskowany obrys i kładzie się na podłodze
      const w = k(t, WL, WL + 0.75, OUT)
      const opad = t < PODL ? clamp01((t - (PODL - 0.52)) / 0.52) ** 2 : 1
      const leg = k(t, PODL + 0.02, PODL + 0.34, IN)
      const y = lerp(lerp(44, 25.5, w), 0.1, opad) + (t > PODL ? 0.8 * Math.abs(drga(t, PODL, 3, 9)) : 0.35 * Math.sin(t * 5))
      ustawKloc(d, 'dane', lerp(KX - 26, KX, w), y, ZK, 1.7, 0.12 * (1 - w))
      g.rotation.x = -1.5 * leg // przewraca się na plecy, nadrukiem do góry
      if (leg > 0) g.position.y = Math.max(0.1, y) + 0.7 * leg
      return
    }
    const x = clamp01((t - PODN) / (DOL - 0.2 - PODN))
    const e = k(x, 0, 1, IO)
    const sk = lerp(1.7, SMD, e)
    const y = t < DOL - 0.2 ? lerp(0.8, 34, e) + 10 * Math.sin(Math.PI * e) : spad(t, DOL - 0.2, DOL, 34, KRAWEDZ, 0.6)
    ustawKloc(d, 'dane', lerp(KX, SX - 3.2, e), y, lerp(ZK, SZ, e) + 27 * Math.sin(Math.PI * e), sk) // łuk przed drukarką, nie przez nią
    g.rotation.x = -1.5 * (1 - k(x, 0, 0.45, OUT))
  }
  const pelna = (d: Drukarka) => {
    ustawPole(d, { x: XE, y: DNO, z: SZ, szer: ETYK })
    ustawKloc(d, 'grafika', XG, Y1, SZ, SM)
    ustawKloc(d, 'czcionka', XF, Y1, SZ + 0.05, SM)
  }
  B.ujecie({
    od: s6 + 0.08,
    krag: { p: [SX, 14, SZ], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5)
      etyk(d, 0.6)
      status(d, false)
      d.pokaz(GRAF)
      const { karta } = moje(d)
      karta.visible = true
      karta.position.set(KX, 0, ZK)
      const wst = 1.4 * impuls(t, T(6, 'pamięci'), 0.36) + 1.4 * impuls(t, nak, 0.34)
      karta.scale.set(1 + 0.03 * wst, 1 + 0.03 * wst, 1)
      skrzynka(d, wstrzas(t, [DOL], 0.4))
      pelna(d)
      daneP(d, t)
      const q = cien(c)
      return { kadr: c, ust: jasno({ ...q, klucz: lerp3([-26, 48, 36], [26, 44, 30], k(t, PODN - 0.2, DOL)), cienR: Math.max(q.cienR!, 66 + W), cienCel: lerp3([-18, 12, 2], [2 + 0.5 * DX, 12, 2], k(t, PODN, DOL)) }) }
    },
  })
  B.podpis('dane z programu', [KX - 4.6, 31.5, ZK + 1], T(6, 'zapisuje') - 0.02, PODL - 0.5, -120, -185)
  B.podpis('tej pamięci nie ma', [KX + KARTA_W / 2 - 1, KARTA_H - 3.6, ZK], nma - 0.04, nak - 0.12, 230, -270)
  B.podpis('np. karta', [KX + KARTA_W / 2 - 1, KARTA_H - 3.6, ZK], nak - 0.04, PODN + 0.16, 230, -270)
  B.dz('szum', s6, 0.4)
  B.dz('wysun', WL + 0.2, 0.5)
  B.dz('klik', T(6, 'pamięci') + 0.1, 0.4)
  B.dz('powietrze', PODL - 0.3, 0.5)
  B.dz('uderzenie', PODL, 0.8)
  B.dz('klik', PODL + 0.34, 0.6)
  B.dz('wysun', PODN + 0.1, 0.7)
  B.dz('kaseta', DOL, 0.9)

  // ═════ 7. GOTOWE na starcie sceny, drukarka drukuje; potem ekran bez komunikatu ═════
  const DRUK = T(7, 'wyślij') + 0.06
  const kom6 = T(7, 'komunikat')
  const got = T(7, 'gotowe')
  const s8 = S(8)
  const SLK = kom6 - 0.02 // koniec wielkiego słowa
  const k6: Kl[] = [
    OBA(s7 - 0.1, 8, 120),
    OBA(SLK + 0.02, 1, 115),
    { t: T(7, 'zniknął') + 0.14, az: -5, el: 4, d: 30, cel: CEL_EKR(1.4, 0.2), fov: 28 },
    { t: got - 0.12, az: -2, el: 4, d: 27, cel: CEL_EKR(1.4, 0.3), fov: 28 },
    { t: got + 0.42, az: 16, el: 13, d: 64 * F, cel: [2 + 0.5 * W, 26, 16], fov: 28 },
    { t: s8 + 0.3, az: 20, el: 13, d: 60 * F, cel: [2.4 + 0.5 * W, 25.6, 16], fov: 28 },
  ]
  const sl6 = haslo({ tx: 'GOTOWE', ref: lot(s7 + 1.2, k6, { dryf: 0 }), szer: 0.74 })
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6)
    status(d, true)
    d.pokaz(GOTOWA)
    const p = bieg(t, DRUK, DRUK + 0.92, 11.5) + bieg(t, got + 0.06, got + 0.5, 11.5)
    etyk(d, Math.min(13, 0.6 + p), p)
    skrzynka(d)
    pelna(d)
    ustawKloc(d, 'dane', SX - 3.2, KRAWEDZ, SZ, SMD)
    sl6(d, c, oknoSlowa(t, s7 + 0.31, SLK), '#FFFFFF', { dy: -0.9 * (1 - k(t, s7 + 0.31, s7 + 0.55, OUT)) })
    return c
  }
  B.ujecie({ od: s7, krag: { p: [SX, 16, SZ], dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, swiatlo(c)) } } })
  B.napis('komunikat zniknął', T(7, 'zniknął') - 0.02, got - 0.1, { x: 1520, y: 110, rozm: 58 })
  B.napis('gotowe', got + 0.1, s8 - 0.08, { x: 1700, y: 300 })
  B.dz('uderzenie', s7 + 0.31, 1)
  B.dz('druk', DRUK, 0.4, { dl: 0.92 })
  B.dz('szum', SLK, 0.4)
  B.dz('lampka', T(7, 'zniknął'), 0.7)
  B.dz('druk', got + 0.06, 0.35, { dl: 0.44 })

  // ═════ 8. Komunikat wraca: czerwono, zgłoszenie do serwisu ═════
  const zgl = T(8, 'zgłoś')
  const wra = T(8, 'wraca')
  const k7: Kl[] = [
    { t: s8 - 0.1, az: 14, el: 6, d: 52, cel: CEL_EKR(2, -0.6), fov: 27 },
    { t: wra, az: 5, el: 4, d: 31, cel: CEL_EKR(0.8, 0.4), fov: 27 },
    { t: zgl + 0.2, az: -2, el: 4, d: 25, cel: CEL_EKR(0.5, 0.9), fov: 27 },
  ]
  B.ujecie({
    od: s8,
    krag: { p: H.EKR, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7)
      etyk(d, 0.6)
      status(d, false)
      d.pokaz(GRAF)
      return { kadr: c, ust: czerwono({ ...cien(c), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) }
    },
  })
  B.dz('lampka', s8 + 0.04, 0.9)
  B.dz('uderzenie', s8 + 0.22, 0.8)
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

/** pionowy wymiar z podpisem po lewej: ile miejsca zostało */
const WymiarV: React.FC<{ kadr: Kadr; a: V3; b: V3; tx: string; we: number; wy: number }> = ({ kadr, a, b, tx, we, wy }) => {
  const [x0, y0] = naEkran(kadr, a)
  const [, y1e] = naEkran(kadr, b)
  const y1 = lerp(y0, y1e, we)
  const L = (kol: string, gr: number) => (
    <g stroke={kol} strokeWidth={gr} strokeLinecap="round">
      <line x1={x0} y1={y0} x2={x0} y2={y1} />
      <line x1={x0 - 20} y1={y0} x2={x0 + 20} y2={y0} />
      <line x1={x0 - 20} y1={y1} x2={x0 + 20} y2={y1} />
    </g>
  )
  return (
    <div style={{ opacity: clamp01(we * 5) * (1 - wy), fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {L('#FFFFFF', 15)}
        {L(TUSZ, 7)}
      </svg>
      <div style={{ position: 'absolute', left: x0 - 44, top: (y0 + y1) / 2, transform: 'translate(-100%,-50%)', background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '8px 26px 12px', fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre', opacity: k(we, 0.35, 0.7, (x) => x) }}>{tx}</div>
    </div>
  )
}

export const Zt610OutOfMemory = utworzFilm('ZT610', pamiec)
export const Zt620OutOfMemory = utworzFilm('ZT620', pamiec)
