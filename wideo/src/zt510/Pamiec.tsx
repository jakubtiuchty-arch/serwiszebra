import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { EK_H, EK_W, POZ_Y, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, naEkranie, naPanelu, type Drukarka } from './model'
import { ZIEL, cien, haslo, oknoSlowa, panel, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// OUT OF MEMORY na ZT510: etykieta nie mieści się w pamięci drukarki.
// Motyw: „za szerokie, żeby się zmieścić”. Pamięć to otwarta skrzynka obok drukarki, a etykieta to klocek, który ma do niej wpaść.
// Pole druku szerokie na całą głowicę uderza w brzegi skrzynki i zostaje na wierzchu; po zmianie PRINT WIDTH na szerokość etykiety
// wpada na dno i zostaje zapas. Potem dochodzą grafika i czcionka (najpierw za duże), a dane wysłane „na kartę” spadają na podłogę,
// bo tej karty nie ma. Skrzynka, klocki i kreskowana karta są umowne (nie są częścią drukarki), bez liczb o wielkości pamięci.
// Etykieta w filmie ma 50 mm: przy 203 dpi to 400 punktów (8 punktów na milimetr); PRINT WIDTH podaje się w punktach (s. 97).

const kom = (l2: string): StanEkranu => ({ e: 'kom', l: ['OUT OF MEMORY', l2] })
const GRAF = kom('STORING GRAPHIC')
const FORM = kom('STORING FORMAT')
const CZC = kom('PRINTING FONT')
const GOTOWA: StanEkranu = { e: 'gotowa' }

// ───────────────────────── skrzynka (pamięć) i klocki ─────────────────────────

const ETYK = 5 // szerokość etykiety w filmie (cm)
const GLOW = 10.4 // cała głowica (4 cale)
const WYS = 5 // wysokość etykiety
const GR = 0.8 // grubość klocka
/** skrzynka stoi na podłodze na prawo od drukarki */
const SX = 40
const SZ = 8
const WN = 15.4 // światło skrzynki
const SC = 1.4 // grubość ścianki
const DNO = 3.8
const RANT = 24 // wysokość brzegu
const SKB = 2 // klocki przy skrzynce są dwa razy większe niż etykieta w drukarce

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

/** pole druku: x, y = środek dolnej krawędzi, szer = szerokość w skali drukarki (5 = etykieta, 10,4 = cała głowica) */
const ustawPole = (d: Drukarka, q: { x: number; y: number; z: number; sk?: number; szer: number; kat?: number; rx?: number }) => {
  const { pole, prawa, pasy } = moje(d)
  const { x, y, z, sk = SKB, szer, kat = 0, rx = 0 } = q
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
  skrz.position.x = SX + drg
}
/** spadanie od y0 (chwila a) do y1 (uderzenie w chwili b) z krótkim odbiciem */
const spad = (t: number, a: number, b: number, y0: number, y1: number, odb = 1.2) => (t < b ? lerp(y0, y1, clamp01((t - a) / (b - a)) ** 2) : y1 + odb * Math.abs(Math.sin((t - b) * 11)) * Math.exp(-(t - b) * 7.5))
/** drgnięcie skrzynki po uderzeniach */
const wstrzas = (t: number, A: number[], o = 0.5) => A.reduce((s, a) => s + o * drga(t, a, 9, 8), 0)

/** światło obejmuje drukarkę i skrzynkę */
const razem = (c: Kadr) => {
  const q = cien(c)
  return { ...q, cienR: Math.max(q.cienR!, 58), cienCel: [18, 14, 2] as V3 }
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
const Ramka: React.FC<{ kadr: Kadr; a: V3; b: V3; kol: string; zap?: number; moc?: number; sk?: number }> = ({ kadr, a, b, kol, zap = 8, moc = 1, sk = 1 }) => {
  const [x0, y0] = naEkran(kadr, a)
  const [x1, y1] = naEkran(kadr, b)
  const w = (Math.abs(x1 - x0) + 2 * zap) * sk
  const h = (Math.abs(y1 - y0) + 2 * zap) * sk
  const [x, y] = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: moc }}>
      <rect x={x} y={y} width={w} height={h} rx={16} fill="none" stroke="#FFFFFF" strokeWidth={16} />
      <rect x={x} y={y} width={w} height={h} rx={16} fill="none" stroke={kol} strokeWidth={9} />
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const pamiec = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const CEL_EKR = (dx = 0, dy = 0): V3 => naPanelu(EKR.x + dx, EKR.y + dy, EKR_Z)
  /** drukarka z lewej, skrzynka z prawej */
  const OBA = (t: number, az: number, d = 117, x = 15): Kl => ({ t, az, el: 6, d, cel: [x, 24.5, 0], fov: 28 })
  /** dioda STATUS: zielona = drukarka gotowa (s. 181); przy OUT OF MEMORY instrukcja nie podaje diod, więc nic nie pokazujemy */
  const status = (d: Drukarka, gotowa: boolean) => panel(d, [gotowa ? 'g' : null, null, null, null, null])
  const etyk = (d: Drukarka, wystaje: number, posuw = 0) => {
    d.barwiaca({ posuw })
    d.etykiety({ szer: ETYK, wystaje, posuw, druk: 'druk', ugiecie: 0.8 })
  }

  // ═════ 1. Pole druku wylatuje z drukarki i nie mieści się w skrzynce: dwa uderzenia, potem komunikat ═════
  const BUM1 = 0.95
  const BUM2 = 1.95
  const kmk = T(1, 'komunikat')
  const ALARM = T(1, 'out') - 0.12
  const s2 = S(2)
  const POZA = s2 + 0.24
  const k1: Kl[] = [
    { t: 0, az: 26, el: 15, d: 62, cel: [13, 27, 14], fov: 28 },
    { t: BUM1 - 0.1, az: 8, el: 9, d: 98, cel: [22, 21.5, 6], fov: 28 },
    { t: BUM2 - 0.05, az: 2, el: 8, d: 92, cel: [23, 21.5, 6], fov: 28 },
    { t: kmk + 0.12, az: -8, el: 4, d: 25, cel: CEL_EKR(1.2, -0.7), fov: 28 },
    { t: ALARM - 0.12, az: -4, el: 3, d: 21, cel: CEL_EKR(0.6, -0.8), fov: 28 },
    OBA(ALARM + 0.32, 7, 118),
    OBA(POZA + 0.02, 1, 115),
    { t: T(2, 'zabrakło') + 0.1, az: 4, el: 8, d: 94, cel: [25, 19.5, 6], fov: 28 },
    { t: T(2, 'pamięci') + 0.42, az: 9, el: 9, d: 86, cel: [28.5, 18.6, 6], fov: 28 },
    { t: T(2, 'wiersz') + 0.05, az: -4, el: 4, d: 26, cel: CEL_EKR(3.2, -0.6), fov: 28 },
    { t: T(2, 'mówi') + 0.2, az: 2, el: 3, d: 20, cel: CEL_EKR(3.2, -0.7), fov: 28 },
    { t: S(3) + 0.3, az: 6, el: 3, d: 18.6, cel: CEL_EKR(3.2, -0.7), fov: 28 },
  ]
  const sl1 = haslo({ tx: 'OUT OF MEMORY', ref: lot(4.1, k1, { dryf: 0 }), szer: 0.84 })
  const gra = T(2, 'grafiki')
  const forT = T(2, 'formatu')
  const cz = T(2, 'czcionki')
  const zab = T(2, 'zabrakło')
  const pam = T(2, 'pamięci')
  const PRO2 = [zab + 0.08, pam + 0.06]
  /** lot pola z wylotu nad skrzynkę i dwa uderzenia w jej brzegi */
  const lotPola = (t: number) => {
    const x = k(t, -0.25, BUM1 - 0.22, IOQ)
    const w = GLOW * SKB
    if (t < BUM1 - 0.22) return { x: lerp(ET_X + 5.2, SX, x), y: lerp(23, 29, x) + 3.5 * Math.sin(Math.PI * x), z: lerp(27, SZ, x), sk: lerp(1, SKB, x), kat: -0.16 * Math.sin(Math.PI * x), w }
    const y1 = spad(t, BUM1 - 0.22, BUM1, 29, RANT, 1.4)
    const pod = 6 * k(t, BUM1 + 0.42, BUM2 - 0.24, OUT) // drugie podejście z większej wysokości
    const y = t < BUM1 + 0.42 ? y1 : t < BUM2 - 0.24 ? RANT + pod : spad(t, BUM2 - 0.24, BUM2, RANT + 6, RANT, 1.6)
    const proby = PRO2.reduce((s, a) => s + 2.4 * impuls(t, a, 0.24), 0)
    return { x: SX, y: y + proby, z: SZ, sk: SKB, kat: 0.06 * drga(t, BUM1, 5, 7) - 0.08 * drga(t, BUM2, 5, 6) + PRO2.reduce((s, a) => s + 0.04 * drga(t, a + 0.24, 6, 8), 0), w }
  }
  const NAP = [ALARM - 9, forT - 0.03, cz - 0.03]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1, { ped: true })
    etyk(d, 0.6)
    status(d, t < kmk)
    d.pokaz(t < kmk ? GOTOWA : t < NAP[1] ? GRAF : t < NAP[2] ? FORM : CZC)
    skrzynka(d, wstrzas(t, [BUM1, BUM2], 0.6) + wstrzas(t, PRO2.map((a) => a + 0.24), 0.35))
    ustawPole(d, { ...lotPola(t), szer: GLOW })
    // klocki przy ekranie: kolejny spada z góry i spycha poprzedni w dół (jak drugi wiersz ekranu: grafika, format, czcionka)
    const [ex, ey, ez] = naPanelu(EKR.x + 7.55, EKR.y - 2.8, EKR_Z)
    ;(['grafika', 'format', 'czcionka'] as Kloc[]).forEach((n, i) => {
      const A = [gra - 0.03, forT - 0.03, cz - 0.03]
      const we = k(t, A[i] - 0.2, A[i], IN)
      const wy = i < 2 ? k(t, A[i + 1] - 0.06, A[i + 1] + 0.26, IN) : 0
      if (we <= 0 || wy >= 1) return
      ustawKloc(d, n, ex, lerp(ey + 9, ey, we) - 11 * wy + 0.3 * Math.abs(drga(t, A[i], 4, 9)), ez + 2.4 - 0.5 * wy, 0.72, 0.05 * drga(t, A[i], 5, 8))
    })
    sl1(d, c, oknoSlowa(t, ALARM + 0.34, POZA), '#FFFFFF', { dy: -0.9 * (1 - k(t, ALARM + 0.34, ALARM + 0.6, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(razem(c)) } } })
  B.ujecie({ od: ALARM, krag: { p: H.EKR, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(razem(c)) } } })
  B.ujecie({ od: POZA - 0.06, krag: { p: [SX, RANT + 4, SZ + 2], dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(razem(c)) } } })
  B.napis('nie mieści się', BUM2 - 0.02, kmk - 0.1)
  B.dz('oderwij', 0.12, 0.6)
  B.dz('uderzenie', BUM1, 1)
  B.dz('kaseta', BUM1, 0.6)
  B.dz('uderzenie', BUM2, 1)
  B.dz('kaseta', BUM2, 0.8)
  B.dz('szum', 2.35, 0.45)
  B.dz('lampka', kmk + 0.02, 0.8)
  B.dz('uderzenie', ALARM + 0.34, 1)

  // ═════ 2. Skrzynka = pamięć; drugi wiersz ekranu mówi, czego brakło ═════
  B.podpis('pole druku', [SX - GLOW * SKB * 0.5 + 0.5, RANT + 8.6, SZ + 1], POZA + 0.2, pam + 0.5, -330, -130)
  /** pół szerokości drugiego wiersza na ekranie (px rysunku 480 × 240): znaki stałej szerokości */
  const pol2 = (t: number) => lerp(lerp(197, 185, k(t, forT - 0.06, forT + 0.06)), 172, k(t, cz - 0.06, cz + 0.06))
  const wie = T(2, 'wiersz')
  B.N.push({ od: wie, doo: S(3) + 0.1, el: (t, kadr) => <Ramka kadr={kadr} a={naEkranie(240 - pol2(t), 90)} b={naEkranie(240 + pol2(t), 130)} kol={TUSZ} zap={5} moc={k(t, wie, wie + 0.12)} sk={lerp(1.2, 1, k(t, wie, wie + 0.2, OUT)) + [gra, forT, cz].reduce((s, a) => s + 0.05 * impuls(t, a - 0.05, 0.26), 0)} /> })
  const cze = T(2, 'czego')
  B.podpis('drugi wiersz', naEkranie(443, 110), wie + 0.02, cze - 0.1, 400, 190)
  B.podpis('co się nie zmieściło', naEkranie(443, 110), cze - 0.04, gra - 0.32, 440, 190)
  const NAZ: [string, number, number][] = [['grafika', gra, forT - 0.16], ['format', forT, cz - 0.16], ['czcionka', cz, S(3) - 0.02]]
  for (const [tx, a, b] of NAZ) B.napis(tx, a + 0.02, b, { x: 1525, y: 850 })
  B.dz('szum', POZA, 0.4)
  for (const a of PRO2) B.dz('kaseta', a + 0.24, 0.6)
  B.dz('klik', pam + 0.02, 0.4)
  B.dz('szum', T(2, 'drugi') - 0.1, 0.45)
  B.dz('klik', wie + 0.04, 0.6)
  for (const a of [gra, forT, cz]) {
    B.dz('uderzenie', a - 0.03, 0.55)
    B.dz('klik', a, 0.6)
  }

  // ═════ 3. Mocne wejście 11,5 s: pole druku na całą głowicę, etykieta zajmuje połowę ═════
  const s3 = S(3)
  const sze = T(3, 'szerokość')
  const obe = T(3, 'obejmuje')
  const glo = T(3, 'głowicę')
  const wej = T(3, 'wejdź')
  const k3: Kl[] = [
    { t: s3 - 0.05, az: 30, el: 20, d: 62, cel: [5, 27, 18], fov: 28 },
    { t: sze + 0.1, az: 12, el: 24, d: 36, cel: [4.4, 26.2, 24], fov: 28 },
    { t: glo, az: 3, el: 24, d: 32, cel: [4.4, 26.3, 24.5], fov: 28 },
    { t: wej + 0.2, az: -4, el: 24, d: 30.5, cel: [4.4, 26.3, 24.5], fov: 28 },
  ]
  // pole leży ukośnie pod głowicą, przodem do kamery: lewy brzeg przy ściance, jak etykieta w drukarce
  const KAT3 = -0.72
  const wysP = (t: number) => k(t, s3 + 0.12, s3 + 0.72, OUT)
const szer3 = (t: number) => lerp(ETYK, GLOW, k(t, sze - 0.04, sze + 0.56, IOQ))
  const poleP = (t: number) => ({ y: lerp(27.4, 23.7, wysP(t)), z: lerp(19.4, 27.6, wysP(t)) })
  B.ujecie({
    od: s3 - 0.02,
    krag: { p: naPanelu(EKR.x + 8, EKR.y - 1, EKR_Z + 2), dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      etyk(d, -0.2)
      status(d, false)
      d.pokaz(GRAF)
      const s = szer3(t)
      ustawPole(d, { x: ET_X + s / 2, ...poleP(t), sk: 1, szer: s, rx: KAT3 })
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  /** punkt na dolnej (albo górnej) krawędzi pola; u = cm od lewego brzegu */
  const brzeg = (t: number, u: number, v: number): V3 => {
    const { y, z } = poleP(t)
    return [ET_X + u, y + v * Math.cos(KAT3), z + v * Math.sin(KAT3) + 0.5]
  }
  B.N.push({ od: sze - 0.05, doo: wej + 0.02, el: (t, kadr) => <Wymiar kadr={kadr} a={brzeg(t, 0, -0.7)} b={brzeg(t, szer3(t), -0.7)} tx="szerokość druku" we={k(t, sze - 0.05, sze + 0.12, OUT)} wy={k(t, wej - 0.12, wej + 0.02)} /> })
  // ten sam wymiar na głowicy; pionowe linie łączą końce obu wymiarów
  const G3: [V3, V3] = [[ET_X, 29.4, 21.4], [ET_X + GLOW, 29.4, 21.4]]
  const cal = T(3, 'całą')
  B.N.push({
    od: obe,
    doo: wej + 0.02,
    el: (t, kadr) => {
      const w = k(t, obe, obe + 0.34, OUT)
      const P = [[brzeg(t, 0, -0.7), G3[0]], [brzeg(t, GLOW, -0.7), G3[1]]].map(([a, b]) => [naEkran(kadr, a), naEkran(kadr, b)])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, wej - 0.12, wej + 0.02) }}>
          {P.map(([a, b], i) => (
            <line key={i} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], w)} y2={lerp(a[1], b[1], w)} stroke="#FFFFFF" strokeWidth={6} strokeDasharray="4 16" strokeLinecap="round" />
          ))}
        </svg>
      )
    },
  })
  B.N.push({ od: cal - 0.04, doo: wej + 0.02, el: (t, kadr) => <Wymiar kadr={kadr} a={G3[0]} b={G3[1]} tx="cała głowica" we={k(t, cal - 0.04, cal + 0.3, OUT)} wy={k(t, wej - 0.12, wej + 0.02)} dol={false} /> })
  B.dz('szum', s3, 0.6)
  B.dz('wysun', s3 + 0.4, 0.6)
  B.dz('nasun', sze + 0.4, 0.7)
  B.dz('klik', obe + 0.1, 0.5)
  B.dz('uderzenie', cal + 0.24, 0.5)

  // ═════ 3b. SETTINGS › PRINT WIDTH: 832 → 400, pole zwęża się razem z liczbą i wpada do skrzynki ═════
  const ust = T(3, 'ustawienia')
  const usw = T(3, 'ustaw')
  const nas = T(3, 'na')
  const ety = T(3, 'etykiety')
  const BUM3 = ety + 0.62
  const s4 = S(4)
  const XL = 6 // środek dużego ekranu
  const YL = 22
  const SL = 2.35
  const naPl = (u: number, v: number): V3 => [XL + (u / EK_W - 0.5) * 12 * SL, YL + (0.5 - v / EK_H) * 6 * SL, 14.1]
  const od3 = wej - 0.04
  const k3b: Kl[] = [
    { t: od3 - 0.05, az: -12, el: 5, d: 96, cel: [21, 19, 4], fov: 28 },
    { t: usw, az: -5, el: 5, d: 91, cel: [21.6, 19, 4], fov: 28 },
    { t: nas + 0.1, az: 1, el: 5, d: 88, cel: [21.8, 19, 4], fov: 28 },
    { t: BUM3 + 0.3, az: 5, el: 6, d: 88, cel: [22, 18.6, 4], fov: 28 },
  ]
  const KRP = 12
  const [za, zb] = [nas + 0.06, ety + 0.12]
  const uz = (t: number) => k(t, za, zb, IO)
  /** wartość PRINT WIDTH w punktach: 832 (cała głowica przy 203 dpi) → 400 (50 mm), skokami jak przy trzymanej strzałce */
  const punkty = (t: number) => String(832 - 36 * Math.round(KRP * uz(t)))
  const OBR = usw - 0.02 // obrót dużego ekranu: menu → pozycja
  const ekr3 = (d: Drukarka, t: number) => {
    const o = k(t, OBR - 0.16, OBR + 0.16, IO)
    const e: StanEkranu = o < 0.5 ? { e: 'menu', wyb: 0, traf: t > ust && t < ust + 0.34 } : { e: 'pozycja', naz: 'PRINT WIDTH', war: punkty(t), traf: t > zb && t < zb + 0.5 }
    d.plansza(o < 0.5 ? 0 : 1, e, [XL, YL, 14], [o < 0.5 ? -Math.PI * o : Math.PI * (1 - o), 0, 0], SL)
  }
  const LEWY = SX - (GLOW * SKB) / 2 // lewy brzeg pola leżącego na skrzynce
  const pole3 = (t: number) => {
    const s = lerp(GLOW, ETYK, uz(t))
    const lewy = lerp(LEWY, SX - WN / 2 + 1.2, k(t, za + 0.1, BUM3 - 0.24, IO))
    const y = spad(t, BUM3 - 0.24, BUM3, RANT, DNO, 1.5)
    return { x: lewy + (s * SKB) / 2, y, z: SZ, szer: s, kat: 0.05 * drga(t, BUM3, 5, 8) }
  }
  B.ujecie({
    od: od3,
    krag: { p: [8, 26, 24], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3b)
      tylkoPustka(d)
      ekr3(d, t)
      skrzynka(d, wstrzas(t, [BUM3], 0.45))
      ustawPole(d, pole3(t))
      return { kadr: c, ust: jasno({ ...razem(c), cienCel: [20, 12, 4] }) }
    },
  })
  B.sciezka([['SETTINGS', ust], ['PRINT WIDTH', usw + 0.02]], BUM3 + 0.1)
  B.N.push({
    od: za,
    doo: zb + 0.1,
    el: (t, kadr) => <Ramka kadr={kadr} a={naPl(13, POZ_Y - 17)} b={naPl(47, POZ_Y + 17)} kol={TUSZ} zap={6} moc={k(t, za, za + 0.06) * (1 - k(t, zb - 0.02, zb + 0.1))} />,
  })
  B.podpis('puste miejsce', (t) => { const q = pole3(t); return [q.x + 3.4 * SKB, RANT + 6.2, SZ + 1] }, od3 + 0.42, nas - 0.12, -20, -165)
  B.napis('szerokość etykiety w punktach', nas - 0.02, zb - 0.02, { x: 590, y: 860, rozm: 54 })
  B.napis('50 mm = 400 punktów (203 dpi)', zb + 0.04, BUM3 + 0.24, { x: 590, y: 860, rozm: 54 })
  B.dz('szum', od3, 0.4)
  B.dz('klik', ust, 0.8)
  B.dz('wysun', OBR, 0.6)
  for (let i = 0; i < 6; i++) B.dz('klik', lerp(za + 0.1, zb - 0.05, i / 5), 0.35)
  B.dz('klik', zb, 0.8)
  B.dz('uderzenie', BUM3, 1)
  B.dz('kaseta', BUM3, 0.7)

  // ═════ 4. Projekt etykiety: za duża grafika i czcionka wystają ponad brzeg; po odchudzeniu zostaje zapas ═════
  const pro = T(4, 'projekt')
  const gr4 = T(4, 'grafik')
  const cz4 = T(4, 'czcionek')
  const od4 = BUM3 + 0.3
  const s5 = S(5)
  const k4: Kl[] = [
    { t: od4 - 0.05, az: -18, el: 7, d: 112, cel: [16, 22.5, 2], fov: 28 },
    { t: pro + 0.4, az: -12, el: 7, d: 106, cel: [18, 22.5, 3], fov: 28 },
    { t: gr4, az: -5, el: 7, d: 96, cel: [21, 21.5, 4], fov: 28 },
    { t: s5 + 0.3, az: 0, el: 7, d: 88, cel: [23, 20.5, 4], fov: 28 },
  ]
  const SD = 2 // duży klocek (jak pole druku), mały = połowa
  const SM = 1.02
  const SMD = 0.72 // dane
  const Y1 = DNO + WYS * SKB // wierzch etykiety w skrzynce
  const UG = pro + 0.06
  const UF = T(4, 'etykiety') + 0.24
  const MG = [gr4 - 0.2, gr4 + 0.1] as const
  const MF = [cz4 - 0.2, cz4 + 0.08] as const
  const XG = SX - WN / 2 + 0.35 + (KW * SM) / 2
  const XF = SX + WN / 2 - 0.35 - (KW * SM) / 2
  /** zawartość skrzynki po uderzeniu etykiety: grafika i czcionka */
  const zawartosc = (d: Drukarka, t: number) => {
    ustawPole(d, { x: SX - WN / 2 + 1.2 + ETYK, y: DNO, z: SZ, szer: ETYK })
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
      return { kadr: c, ust: jasno(razem(c)) }
    },
  })
  B.napis('projekt etykiety', pro - 0.04, T(4, 'mniej') - 0.1)
  B.napis('mniejsze grafiki', gr4 - 0.16, cz4 - 0.2)
  B.napis('mniejsze czcionki', cz4 - 0.06, s5 + 0.04)
  B.N.push({ od: MF[1] + 0.12, doo: s5 + 0.12, el: (t, kadr) => { const a = MF[1] + 0.12; const x = SX - WN / 2 - 3.6; return <WymiarV kadr={kadr} a={[x, Y1 + KH * SM + 0.2, SZ + 3]} b={[x, RANT, SZ + 3]} tx="zapas" we={k(t, a, a + 0.26, OUT)} wy={k(t, s5 - 0.02, s5 + 0.12)} /> } })
  B.dz('szum', od4, 0.4)
  B.dz('uderzenie', UG, 0.8)
  B.dz('kaseta', UG, 0.4)
  B.dz('uderzenie', UF, 0.8)
  B.dz('wysun', gr4 - 0.12, 0.6)
  B.dz('wysun', cz4 - 0.12, 0.6)
  B.dz('kaseta', MF[1] + 0.1, 0.6)

  // ═════ 5. Dane wysłane na kartę, której nie ma: przelatują przez kreski i spadają na podłogę; potem trafiają do pamięci drukarki ═════
  const dan = T(5, 'danych')
  const nma = T(5, 'nie', 2)
  const nak = T(5, 'na')
  const kar = T(5, 'karcie')
  const PODL = nma + 0.3 // uderzenie w podłogę
  const PODN = kar - 0.02
  const DOL = kar + 0.72 // dane wpadają do skrzynki
  const s6 = S(6)
  const k5: Kl[] = [
    { t: s5 - 0.05, az: -22, el: 8, d: 112, cel: [-14, 22, 2], fov: 28 },
    { t: dan, az: -14, el: 8, d: 100, cel: [-20, 21, 4], fov: 28 },
    { t: PODL + 0.1, az: -8, el: 8, d: 90, cel: [-22, 19, 5], fov: 28 },
    { t: PODN - 0.05, az: -3, el: 8, d: 94, cel: [-18, 20, 4], fov: 28 },
    { t: DOL + 0.1, az: 4, el: 7, d: 128, cel: [2, 25, 0], fov: 28 },
    { t: s6 + 0.3, az: 5, el: 7, d: 127, cel: [3, 25, 0], fov: 28 },
  ]
  const ZK = 9
  const WL = T(5, 'program') - 0.15 // dane z programu wlatują nad kartę
  const KRAWEDZ = DNO + WYS * SKB + KH * SM // tu, na grafice i czcionce, kładą się dane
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
    ustawPole(d, { x: SX - WN / 2 + 1.2 + ETYK, y: DNO, z: SZ, szer: ETYK })
    ustawKloc(d, 'grafika', XG, Y1, SZ, SM)
    ustawKloc(d, 'czcionka', XF, Y1, SZ + 0.05, SM)
  }
  B.ujecie({
    od: s5 + 0.08,
    krag: { p: [SX, 14, SZ], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k5)
      etyk(d, 0.6)
      status(d, false)
      d.pokaz(GRAF)
      const { karta } = moje(d)
      karta.visible = true
      karta.position.set(KX, 0, ZK)
      const wst = 1.4 * impuls(t, T(5, 'pamięci'), 0.36) + 1.4 * impuls(t, nak, 0.34)
      karta.scale.set(1 + 0.03 * wst, 1 + 0.03 * wst, 1)
      skrzynka(d, wstrzas(t, [DOL], 0.4))
      pelna(d)
      daneP(d, t)
      const q = cien(c)
      return { kadr: c, ust: jasno({ ...q, klucz: lerp3([-26, 48, 36], [26, 44, 30], k(t, PODN - 0.2, DOL)), cienR: Math.max(q.cienR!, 66), cienCel: lerp3([-18, 12, 2], [2, 12, 2], k(t, PODN, DOL)) }) }
    },
  })
  B.podpis('dane z programu', [KX - 4.6, 31.5, ZK + 1], T(5, 'zapisuje') - 0.02, PODL - 0.5, -120, -185)
  B.podpis('tej pamięci nie ma', [KX + KARTA_W / 2 - 1, KARTA_H - 3.6, ZK], nma - 0.04, nak - 0.12, 330, -260)
  B.podpis('np. karta', [KX + KARTA_W / 2 - 1, KARTA_H - 3.6, ZK], nak - 0.04, PODN + 0.16, 330, -260)
  B.dz('szum', s5, 0.4)
  B.dz('wysun', WL + 0.2, 0.5)
  B.dz('klik', T(5, 'pamięci') + 0.1, 0.4)
  B.dz('powietrze', PODL - 0.3, 0.5)
  B.dz('uderzenie', PODL, 0.8)
  B.dz('klik', PODL + 0.34, 0.6)
  B.dz('wysun', PODN + 0.1, 0.7)
  B.dz('kaseta', DOL, 0.9)

  // ═════ 6. Mocne wejście 28,0 s: GOTOWE, drukarka drukuje; potem ekran bez komunikatu ═════
  const DRUK = T(6, 'wyślij') + 0.06
  const kom6 = T(6, 'komunikat')
  const got = T(6, 'gotowe')
  const s7 = S(7)
  const SLK = kom6 - 0.02 // koniec wielkiego słowa
  const k6: Kl[] = [
    OBA(s6 - 0.1, 8, 119),
    OBA(SLK + 0.02, 1, 114),
    { t: T(6, 'zniknął') + 0.14, az: -5, el: 4, d: 23, cel: CEL_EKR(1.4, -0.4), fov: 28 },
    { t: got - 0.12, az: -2, el: 4, d: 21, cel: CEL_EKR(1.4, -0.4), fov: 28 },
    { t: got + 0.42, az: 16, el: 13, d: 62, cel: [2, 26, 16], fov: 28 },
    { t: s7 + 0.3, az: 20, el: 13, d: 58, cel: [2.4, 25.6, 16], fov: 28 },
  ]
  const sl6 = haslo({ tx: 'GOTOWE', ref: lot(29.2, k6, { dryf: 0 }), szer: 0.74 })
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6)
    status(d, true)
    d.pokaz(GOTOWA)
    const p = bieg(t, DRUK, DRUK + 0.92, 11.5) + bieg(t, got + 0.06, got + 0.5, 11.5)
    etyk(d, Math.min(13, 0.6 + p), p)
    skrzynka(d)
    pelna(d)
    ustawKloc(d, 'dane', SX - 3.2, KRAWEDZ, SZ, SMD)
    sl6(d, c, oknoSlowa(t, s6 + 0.31, SLK), '#FFFFFF', { dy: -0.9 * (1 - k(t, s6 + 0.31, s6 + 0.55, OUT)) })
    return c
  }
  B.ujecie({ od: s6, krag: { p: [SX, 16, SZ], dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, razem(c)) } } })
  B.napis('komunikat zniknął', T(6, 'zniknął') - 0.02, got - 0.1, { x: 1520, y: 110, rozm: 58 })
  B.napis('gotowe', got - 0.02, s7 - 0.08)
  B.dz('uderzenie', s6 + 0.31, 1)
  B.dz('druk', DRUK, 0.4, { dl: 0.92 })
  B.dz('szum', SLK, 0.4)
  B.dz('lampka', T(6, 'zniknął'), 0.7)
  B.dz('druk', got + 0.06, 0.35, { dl: 0.44 })

  // ═════ 7. Komunikat wraca: czerwono, zgłoszenie do serwisu ═════
  const zgl = T(7, 'zgłoś')
  const wra = T(7, 'wraca')
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 14, el: 6, d: 44, cel: CEL_EKR(2, -1.6), fov: 27 },
    { t: wra, az: 5, el: 4, d: 25, cel: CEL_EKR(0.8, -1), fov: 27 },
    { t: zgl + 0.2, az: -2, el: 4, d: 20, cel: CEL_EKR(0.5, -0.8), fov: 27 },
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.EKR, dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k7)
      etyk(d, 0.6)
      status(d, false)
      d.pokaz(GRAF)
      return { kadr: c, ust: czerwono({ ...cien(c), kluczSila: 1.9, niebo: 1.5, otoczenie: 0.5 }) }
    },
  })
  B.dz('lampka', s7 + 0.04, 0.9)
  B.dz('uderzenie', s7 + 0.22, 0.8)
  const q = { zgl, ad: T(7, 'serwis'), li: T(7, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR, F: 1.15, przes: [-3.4, 5, 0] })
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

export const Zt510OutOfMemory = utworzFilm('ZT510', pamiec)
