import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { wysun } from './Docisk'
import { IOQ, PR as PRAWE, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { LISTA_SIEC, type StanEkranu } from './ekrany'
import { Kabel, TYL_Z, ZL } from './dodatki'
import { ET_X, SKOK, plotno, tekstura, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, azK, cien, haslo, miesz, oknoSlowa, panel, scenaKoncowa, startPrzyciskiem, trzymaj, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Drukarka bez sieci: adres 0.0.0.0 (ZT231 na ekranie, ZT111 na wydruku).
// Motyw: licznik z bębnami. Cztery bębny to cztery człony adresu; kręcą się, szarpią i stają na zerach, dopóki drukarka nie dostanie adresu.

// ───────────────────────── licznik z bębnami ─────────────────────────

const OKNO = 12.4 // szerokość okienka
const PRZ = 3.2 // miejsce na kropkę
const RAM = 2.2
const WO = 8.6 // wysokość okienka
const PR = 7 // promień bębna
/** 0 z przodu, 1 z tyłu drukarki: światło przechodzi razem z kamerą, więc bok obudowy nie zmienia jasności w jednej klatce */
const zaTyl = (c: Kadr) => k(c.poz[2], 24, -24)
const SCI = PR * 1.2566 // łuk na jedną liczbę (72°): sąsiednie liczby są schowane za ramką
const PX = 64
export const szerLicznika = (n: number) => n * OKNO + (n - 1) * PRZ + 2 * RAM
export const WYS_L = WO + 2 * RAM

/** Mechaniczny licznik: ciemna ramka z okienkami, w każdym biały bęben z liczbami. Środek układu = środek lica. */
export class Licznik {
  g = new THREE.Group()
  private tx: THREE.Texture[] = []
  constructor(d: Drukarka, public L: string[][]) {
    const n = L.length
    const W = szerLicznika(n)
    const x = (i: number) => -W / 2 + RAM + OKNO / 2 + i * (OKNO + PRZ)
    const obrys = (w: number, h: number, r: number, cx: number, P: THREE.Path) => {
      P.moveTo(cx - w / 2 + r, -h / 2)
      P.lineTo(cx + w / 2 - r, -h / 2).quadraticCurveTo(cx + w / 2, -h / 2, cx + w / 2, -h / 2 + r)
      P.lineTo(cx + w / 2, h / 2 - r).quadraticCurveTo(cx + w / 2, h / 2, cx + w / 2 - r, h / 2)
      P.lineTo(cx - w / 2 + r, h / 2).quadraticCurveTo(cx - w / 2, h / 2, cx - w / 2, h / 2 - r)
      P.lineTo(cx - w / 2, -h / 2 + r).quadraticCurveTo(cx - w / 2, -h / 2, cx - w / 2 + r, -h / 2)
      return P
    }
    const S = obrys(W, WYS_L, 1.5, 0, new THREE.Shape()) as THREE.Shape
    for (let i = 0; i < n; i++) S.holes.push(obrys(OKNO, WO, 0.5, x(i), new THREE.Path()))
    const ram = new THREE.MeshPhysicalMaterial({ color: '#1B2733', roughness: 0.5, clearcoat: 0.25 })
    const siatka = (geo: THREE.BufferGeometry, m: THREE.Material) => {
      const s = new THREE.Mesh(geo, m)
      s.castShadow = s.receiveShadow = true
      this.g.add(s)
      return s
    }
    const geo = new THREE.ExtrudeGeometry(S, { depth: 3.6, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelOffset: -0.16, bevelSegments: 3, curveSegments: 14 })
    siatka(geo, ram).position.z = -3.76
    siatka(new THREE.BoxGeometry(W - 0.6, WYS_L - 0.6, 0.6), ram).position.z = -4
    const biale = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 })
    for (let i = 0; i < n - 1; i++) {
      const s = siatka(new THREE.CylinderGeometry(0.78, 0.78, 0.2, 40), biale)
      s.rotation.x = Math.PI / 2
      s.position.set(x(i) + (OKNO + PRZ) / 2, -2.7 + 0.78, 0.06)
    }
    L.forEach((l, i) => {
      const N = l.length
      const H = Math.round(SCI * PX)
      const kn = plotno(Math.round(OKNO * PX), H * N)
      const c = kn.getContext('2d')!
      c.fillStyle = '#F6F8F9'
      c.fillRect(0, 0, kn.width, kn.height)
      c.fillStyle = TUSZ
      c.textAlign = 'center'
      c.textBaseline = 'alphabetic'
      c.font = `800 ${(5.4 / 0.727) * PX}px InterHC, Inter, Arial, sans-serif`
      c.letterSpacing = `${-0.12 * PX}px`
      l.forEach((s, j) => {
        const y = H * (N - j - 0.5)
        if (s === '–') return c.fillRect(kn.width / 2 - 1.9 * PX, y - 0.42 * PX, 3.8 * PX, 0.84 * PX)
        if (s === '•') return c.beginPath(), c.arc(kn.width / 2, y, 1.5 * PX, 0, 7), c.fill()
        // trzy cyfry są trochę ściśnięte, żeby zostawał margines od brzegu okienka
        const sx = Math.min(1, (10.2 * PX) / c.measureText(s).width)
        c.save()
        c.translate(kn.width / 2 - 0.06 * PX, y + 2.7 * PX)
        c.scale(sx, 1)
        c.fillText(s, 0, 0)
        c.restore()
      })
      const t = tekstura(kn, true)
      this.tx.push(t)
      const A = 0.74 // pół łuku widocznego w okienku
      const M = 40
      const P: number[] = []
      const U: number[] = []
      const No: number[] = []
      const I: number[] = []
      for (let q = 0; q <= M; q++) {
        const a = lerp(-A, A, q / M)
        for (const e of [0, 1]) {
          P.push((e - 0.5) * OKNO, PR * Math.sin(a), PR * Math.cos(a) - PR - 0.35)
          No.push(0, Math.sin(a), Math.cos(a))
          U.push(e, (0.5 + (a * PR) / SCI) / N)
        }
        if (q < M) I.push(2 * q, 2 * q + 1, 2 * q + 2, 2 * q + 1, 2 * q + 3, 2 * q + 2)
      }
      const b = new THREE.BufferGeometry()
      b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
      b.setAttribute('normal', new THREE.Float32BufferAttribute(No, 3))
      b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
      b.setIndex(I)
      const m = siatka(b, new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 }))
      m.castShadow = false
      m.position.x = x(i)
    })
    this.g.visible = false
    d.g.add(this.g)
    d.poZeruj.push(() => {
      this.g.visible = false
      this.g.rotation.set(0, 0, 0)
    })
  }
  /** p = co stoi w okienkach: numer liczby na bębnie, ułamek = bęben w ruchu */
  /** czy licznik rzuca cień (ustaw() zawsze go przywraca) */
  cienie(jest: boolean) {
    this.g.traverse((x) => {
      x.userData.cien ??= x.castShadow
      x.castShadow = jest && x.userData.cien
    })
  }

  ustaw(m: Miejsce, p: number[]) {
    this.cienie(true)
    this.g.visible = true
    this.g.position.set(...m.poz)
    this.g.rotation.set(0, m.a, 0)
    this.g.scale.setScalar(m.sk)
    p.forEach((v, i) => (this.tx[i].offset.y = (((v / this.L[i].length) % 1) + 1) % 1))
  }
}
export type Miejsce = { poz: V3; sk: number; a: number }
/** miejsce nad drukarką i za nią dla rzeczy o proporcji prop (szerokość do wysokości), całej w kadrze ref (tak samo liczy haslo) */
export const miejsceNad = (c: Kadr, prop: number, o: { gl?: number; szer?: number; maxH?: number; gora?: number } = {}): { poz: V3; h: number; a: number } => {
  const { gl = 30, szer = 0.82, maxH = 15, gora = 27.6 } = o
  const a = azK(c)
  const f: V3 = [-Math.sin(a), 0, -Math.cos(a)]
  const bok: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const gl0 = (p: V3) => (p[0] - c.poz[0]) * f[0] + (p[2] - c.poz[2]) * f[2]
  const D = gl0([f[0] * gl, 0, f[2] * gl])
  const el = Math.atan2(c.poz[1] - c.cel[1], Math.hypot(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2]))
  const pol = ((c.fov ?? 28) * Math.PI) / 360
  const yG = c.poz[1] + D * Math.tan(pol - el)
  const yD = c.poz[1] - D * Math.tan(pol + el)
  let linia = yD
  for (const x of [-12, 12]) for (const z of [-20, 20]) linia = Math.max(linia, c.poz[1] + ((gora - c.poz[1]) * D) / gl0([x, 0, z]))
  const dol = linia + 1.4
  const gorny = yG - 0.05 * (yG - yD)
  const szK = 2 * (D / Math.cos(el)) * Math.tan(pol) * (16 / 9)
  const h = Math.min(maxH, gorny - dol, (szer * szK) / prop)
  const bokC = c.cel[0] * bok[0] + c.cel[2] * bok[2]
  return { poz: [f[0] * gl + bok[0] * bokC, dol + h / 2 + 0.35 * (gorny - dol - h), f[2] * gl + bok[2] * bokC], h, a }
}
const nad = (c: Kadr, n = 4): Miejsce => {
  const { poz, h, a } = miejsceNad(c, szerLicznika(n) / WYS_L)
  return { poz, sk: h / WYS_L, a }
}
/** punkt na licu licznika: x, y w jego własnych centymetrach, z = przed licem */
const naLicu = (m: Miejsce, x: number, y = 0, z = 0): V3 => [m.poz[0] + m.sk * (x * Math.cos(m.a) + z * Math.sin(m.a)), m.poz[1] + m.sk * y, m.poz[2] + m.sk * (-x * Math.sin(m.a) + z * Math.cos(m.a))]

/** bęben obraca się od p0 (chwila a) do p1 i staje w chwili b: szybko w środku, na końcu lekko odbija */
export const krec = (t: number, a: number, b: number, p0: number, p1: number) => (t <= a ? p0 : t >= b ? p1 - 0.07 * drga(t, b, 7, 9) : p0 + (p1 - p0) * Easing.bezier(0.3, 0.02, 0.5, 1)(clamp01((t - a) / (b - a))))
/** szarpnięcie: bęben rusza do następnej liczby, ale nie daje rady i wraca */
export const szarp = (t: number, A: number[]) => A.reduce((s, a) => s + 0.36 * k(t, a, a + 0.12, OUT) * (1 - k(t, a + 0.13, a + 0.24, IN)) - 0.035 * drga(t, a + 0.24, 8, 10), 0)

/** bębny adresu: [zero, kreska = brak adresu, człon gotowego adresu, reszta tylko miga w ruchu] */
const ADRES = ['192', '168', '0', '13']
const BEBNY = [
  ['0', '–', '192', '47', '210', '8', '133', '76'],
  ['0', '–', '168', '95', '12', '241', '60', '187'],
  ['0', '–', '0', '34', '172', '5', '118', '229'],
  ['0', '–', '13', '201', '66', '149', '27', '90'],
]
const N = 8
const ZERO = 0
const KRESKA = 1
const CEL = 2
type Moje = { adres: Licznik; cyfra: Licznik; wt: [THREE.Group, THREE.Group]; kab: Kabel }
const MOJE = new WeakMap<Drukarka, Moje>()
const moje = (d: Drukarka): Moje => {
  let m = MOJE.get(d)
  if (m) return m
  // drugi kabel sieciowy, żeby „inny kabel” było widać: te same wtyczki, szara osłona
  const szary = new THREE.MeshStandardMaterial({ color: '#5F6B75', roughness: 0.5 })
  const nieb = d.dod.kabelSieci.m.material
  const wt = [d.dod.wtykRJ, d.dod.wtykRJ2].map((w) => {
    const q = w.clone()
    q.traverse((x) => {
      const s = x as THREE.Mesh
      if (s.isMesh && s.material === nieb) s.material = szary
    })
    q.visible = false
    d.g.add(q)
    return q
  }) as [THREE.Group, THREE.Group]
  const kab = new Kabel(0.3, szary, 110)
  d.g.add(kab.m)
  const schowaj = () => {
    kab.m.visible = wt[0].visible = wt[1].visible = false
  }
  schowaj()
  d.poZeruj.push(schowaj)
  m = { adres: new Licznik(d, BEBNY), cyfra: new Licznik(d, [['0', '1', '2', '3', '4', '5', '–']]), wt, kab }
  MOJE.set(d, m)
  return m
}

// ───────────────────────── kłódka: tryb chroniony ─────────────────────────

const KOLKA = 5
/** Kłódka z polem hasła (umowny znak, nie ekran drukarki). Kropki wpadają od `ha`, po ostatniej pałąk się otwiera. */
export const Klodka: React.FC<{ t: number; od: number; ha: number; otw: number; doo: number; x: number; y: number; szarpane?: number[] }> = ({ t, od, ha, otw, doo, x, y, szarpane = [] }) => {
  const we = k(t, od, od + 0.3, SPR)
  const wy = k(t, doo - 0.2, doo, IN)
  const o = k(t, otw, otw + 0.2, SPR)
  const dr = szarpane.reduce((s, a) => s + 9 * drga(t, a, 9, 9), 0) + 5 * drga(t, otw, 8, 8)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 3) * (1 - wy) }}>
      <g transform={`translate(${x + dr} ${y - 40 * wy}) scale(${lerp(0.8, 1, we)})`}>
        <g transform={`translate(0 ${-64 * o})`}>
          <path d="M-118 -40V-150A118 118 0 0 1 118 -150V-40" fill="none" stroke="#8C98A3" strokeWidth={50} />
          <path d="M-118 -40V-150A118 118 0 0 1 118 -150V-40" fill="none" stroke="#B7C1C9" strokeWidth={18} transform="translate(-6 -4)" />
        </g>
        {/* po otwarciu prawe ramię pałąka wychodzi z korpusu, lewe zostaje */}
        <path d="M-143 -90H-93V0H-143Z" fill="#8C98A3" />
        <rect x={-230} y={-70} width={460} height={330} rx={44} fill={TUSZ} />
        <rect x={-180} y={34} width={360} height={122} rx={22} fill="#FFFFFF" />
        {Array.from({ length: KOLKA }, (_, i) => {
          const a = lerp(ha, otw - 0.16, i / (KOLKA - 1))
          const w = k(t, a, a + 0.14, SPR)
          return <circle key={i} cx={-124 + i * 62} cy={95} r={19 * w} fill={TUSZ} />
        })}
        {t < ha && (t * 2) % 1 < 0.55 && <rect x={-148} y={62} width={7} height={66} fill={TUSZ} />}
      </g>
    </svg>
  )
}
/** kłódka wpada w chwili od, hasło wypełnia się od ha, pałąk otwiera się w chwili otw */
export const trybChroniony = (B: Budowa, q: { od: number; ha: number; otw: number; doo: number; x: number; y: number; szarpane?: number[] }) => {
  B.N.push({ od: q.od, doo: q.doo, el: (t) => <Klodka t={t} {...q} /> })
  B.dz('uderzenie', q.od + 0.1, 0.9)
  for (const a of q.szarpane ?? []) B.dz('klik', a, 0.6)
  for (let i = 0; i < KOLKA; i++) B.dz('dotyk', lerp(q.ha, q.otw - 0.16, i / (KOLKA - 1)), 0.7)
  B.dz('kaseta', q.otw, 0.9)
}

// ───────────────────────── ekrany na wielkim bębnie ─────────────────────────

/** ekrany menu leżą na obwodzie wielkiego bębna; kolejny wchodzi od góry, gdy bęben przeskakuje o jedno miejsce */
export type Sciana = { od: number; e: StanEkranu | ((t: number) => StanEkranu) }
const RB = 16 // przy tym promieniu i kroku sąsiednie ekrany nie przecinają bieżącego
const KROK = 1.3
export const bebenEkranow = (d: Drukarka, t: number, P: Sciana[], x: number, Y: number) => {
  tylkoPustka(d)
  let m = WALEC.get(d)
  if (!m) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(RB - 0.12, RB - 0.12, 8.6, 90), new THREE.MeshPhysicalMaterial({ color: '#1B2733', roughness: 0.55, clearcoat: 0.2 }))
    b.geometry.rotateZ(Math.PI / 2)
    b.receiveShadow = true
    b.visible = false
    d.g.add(b)
    const q = b
    d.poZeruj.push(() => (q.visible = false))
    WALEC.set(d, (m = b))
  }
  const p = P.slice(1).reduce((s, q) => s + k(t, q.od - 0.04, q.od + 0.34, IOQ) + 0.012 * drga(t, q.od + 0.34, 7, 9), 0)
  m.visible = true
  m.position.set(x, Y, -RB)
  m.rotation.x = p * KROK
  P.forEach((q, i) => {
    const a = (i - p) * KROK
    if (Math.abs(a) > 1.27) return // w spoczynku widać sam bieżący ekran i bęben
    d.plansza(i % 7, typeof q.e === 'function' ? q.e(t) : q.e, [x, Y + RB * Math.sin(a), RB * Math.cos(a) - RB], [-a, 0, 0], 1.15)
  })
}
const WALEC = new WeakMap<Drukarka, THREE.Mesh>()

// ───────────────────────── router i kable ─────────────────────────

const RT: V3 = [-47, 0, -27]
const RT_Y = 2.72
const naRouterze = (x: number, y: number, z: number): V3 => [RT[0] + x * Math.cos(RT_Y) + z * Math.sin(RT_Y), y, RT[2] - x * Math.sin(RT_Y) + z * Math.cos(RT_Y)]
const PORT = (i: number): V3 => naRouterze(-5.4 + 2.7 * i, 2.1, 6.1)
const DROGA_K = (druk: number): V3[] => [[-12, 3.4, TYL_Z - 15 - druk], [-19, 0.5, TYL_Z - 24], [-33, 0.45, TYL_Z - 30]]
/** szary kabel ułożony tak samo jak niebieski z dodatków; up = uniesiony nad scenę */
const drugiKabel = (d: Drukarka, druk: number, port: V3, wys: number, up: number) => {
  const { wt, kab } = moje(d)
  const [x, y, z] = ZL.sieciowe
  const v: V3 = [Math.sin(RT_Y), 0, Math.cos(RT_Y)]
  const q = (l: number): V3 => [port[0] + v[0] * l, port[1] + up, port[2] + v[2] * l]
  wt[0].visible = wt[1].visible = true
  wt[0].position.set(x, y + up, z - druk)
  wt[1].position.set(...q(wys))
  wt[1].rotation.set(0, RT_Y, 0)
  kab.ustaw([[x, y + up, z - druk - 3.2], [x, y - 0.3 + up, z - druk - 7], ...DROGA_K(druk).map(([a, b, c]) => [a, b + up, c] as V3), q(wys + 7), q(wys + 3.2)])
}

/** etykiety z wydruku konfiguracji: na pierwszej same wiersze, na drugiej adres */
const WYDRUK = (): (Nadruk | null)[] => {
  const tlo: Nadruk = (c, s) => {
    c.fillStyle = '#15171A'
    c.font = `800 ${0.5 * s}px InterHC, Inter, Arial, sans-serif`
  }
  return [
    (c, s) => {
      tlo(c, s)
      const D = [4.2, 6.6, 5.1, 7.4, 3.8, 6, 5.5]
      D.forEach((w, i) => c.fillRect(0.7 * s, (0.62 + i * 0.62) * s, w * s, 0.24 * s))
    },
    (c, s) => {
      tlo(c, s)
      c.textAlign = 'center'
      c.font = `700 ${0.72 * s}px InterHC, Inter, Arial, sans-serif`
      c.fillText('IP ADDRESS', 5.2 * s, 1.75 * s)
      c.font = `800 ${1.9 * s}px InterHC, Inter, Arial, sans-serif`
      c.fillText('0.0.0.0', 5.2 * s, 3.85 * s)
      c.textAlign = 'left'
    },
  ]
}

// ───────────────────────── film ─────────────────────────

const siec = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H
  const NET = LED(4)
  const ciemneD: St[] = ['g', null, null, null, null]
  const dom: StanEkranu = { e: 'home', stan: 'idle' }
  const info = (ip: string): StanEkranu => ({ e: 'info', ip })
  // numery scen: ZT111 nie ma sceny o ekranie, za to ma reset przyciskami
  const nDio = z ? 2 : 3
  const nKab = z ? 3 : 4
  const nCze = z ? 4 : 5

  // ═════ 1. Bębny kręcą się i stają: same zera (ZT111: same kreski, brak sieci) ═════
  const s2 = S(2)
  const STOPY = z ? [1.42, 1.62, 1.82, 2.02] : [T(1, 'adresu') - 0.02, T(1, 'pokazuje') - 0.06, T(1, 'same') - 0.06, T(1, 'zera') + 0.04]
  const ALARM = z ? T(1, 'nie') - 0.16 : STOPY[3] + 0.04
  const k1: Kl[] = [
    { t: 0, az: 34, el: 2, d: 30, cel: [12, 38, -24], fov: 30 },
    { t: z ? 0.7 : 1.3, az: 22, el: 2, d: 44, cel: [3, 38, -26], fov: 30 },
    { t: z ? 1.7 : 2.9, az: 10, el: 4, d: 112, cel: [0, 24.6, 0], fov: 28 },
    { t: s2 - 0.2, az: 3, el: 5, d: 108, cel: [0, 24.6, 0], fov: 28 },
    ...(z ? [{ t: s2 + 0.5, az: -2, el: 5, d: 104, cel: [0, 24.6, 0] as V3, fov: 28 }] : [{ t: s2 + 0.5, az: -10, el: 5, d: 44, cel: [-6, 20.4, 18] as V3, fov: 28 }]),
  ]
  const ref1 = lot(z ? 1.8 : 3.4, k1, { dryf: 0 })
  const M1 = nad(ref1)
  const brak = haslo({ tx: 'BRAK SIECI', ref: lot(s2 - 0.5, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    panel(d, t > ALARM ? [z ? 'g' : 'g', null, null, null, null] : ciemneD)
    d.pokaz(z ? null : info('0.0.0.0'))
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    if (!z || t < ALARM + 0.5) moje(d).adres.ustaw(M1, STOPY.map((s, i) => krec(t, -2.2, s, -(4 + i) * N, z ? KRESKA : ZERO)))
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ cienR: 62, cienCel: [0, 22, -10] }) } } })
  const DO1 = z ? s2 + 0.02 : s2 + 0.1
  B.ujecie({
    od: ALARM,
    krag: { p: naLicu(M1, 23.4), dl: 0.36 },
    poza: (d, t) => {
      const c = p1(d, t)
      if (z) {
        moje(d).adres.g.visible = false
        brak(d, c, oknoSlowa(t, ALARM + 0.28, DO1), '#FFFFFF', { dy: -0.8 * (1 - k(t, ALARM + 0.28, ALARM + 0.52, OUT)) })
      }
      return { kadr: c, ust: czerwono({ cienR: 62, cienCel: [0, 22, -10] }) }
    },
  })
  if (!z) B.napis('brak sieci', T(1, 'nie') - 0.04, T(1, 'zamiast') + 0.1, { x: 285, y: 700 })
  B.dz('szum', 0.2, 0.5)
  for (const x of [0.25, 0.75, 1.25]) if (x < STOPY[0] - 0.25) B.dz('licznik', x, 0.5)
  STOPY.forEach((s, i) => {
    B.dz('licznik', s - 0.06, 0.7)
    B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.8)
  })
  if (z) B.dz('uderzenie', ALARM + 0.3, 1)

  // ═════ 2 (ZT231). Adres na ekranie, zakładka Printer Info ═════
  const sD = S(nDio)
  const netD = T(nDio, 'sieci')
  const gas = T(nDio, 'nie')
  const czu = T(nDio, 'nie', 2)
  const sK = S(nKab)
  const cyfraNad = (i: number): V3 => [LED(i)[0], LED(i)[1] + 2.9, LED(i)[2] - 1.6]
  const CYF = 0.2 // skala małego licznika nad diodami
  const licz = lerp(sD, netD, 0.28)
  const krokD = (netD + 0.1 - licz) / 5
  /** kadry panelu: od szerokiego do diody NETWORK */
  const doDiod: Kl[] = [
    { t: licz + 0.1, az: -14, el: 4, d: 17, cel: [-9.2, 26.4, 20.4], fov: 27 },
    { t: netD, az: 2, el: 3, d: 14.5, cel: [-7.3, 26.9, 20.4], fov: 27 },
    { t: gas + 0.2, az: 8, el: 3, d: 13.6, cel: [-6.8, 27.2, 20.4], fov: 27 },
    { t: czu, az: 14, el: 3, d: 13.8, cel: [-6.7, 27.2, 20.4], fov: 27 },
  ]
  // z panelu jednym lotem na tył drukarki, do gniazda sieciowego
  const wci = T(nKab, 'wciśnij')
  const KL1 = T(nKab, 'drukarki') + 0.16
  const KL2 = T(nKab, 'router') + 0.12
  const spr = T(nKab, 'spróbuj')
  const inK = T(nKab, 'kabla') + 0.12 // drugi kabel wbity z obu stron
  const inP = T(nKab, 'portu') + 0.06 // i przełożony do innego portu
  const sC = S(nCze)
  const naKablu = (u: number): V3 => {
    const P: V3[] = [[ZL.sieciowe[0], 16, TYL_Z - 5], ...DROGA_K(0), naRouterze(-5.4, 2.1, 13)]
    const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPointAt(clamp01(u))
    return [c.x, c.y + 1.5, c.z]
  }
  const doKabla: Kl[] = [
    { t: T(nDio, 'kabla') + 0.1, az: -60, el: 8, d: 62, cel: [-6, 18, 2], fov: 28 },
    { t: sK + 0.15, az: -138, el: 10, d: 52, cel: [-10, 14.5, -20], fov: 28 },
    { t: wci + 0.5, az: -160, el: 12, d: 84, cel: [-24, 10, -26], fov: 28 },
    { t: T(nKab, 'stron') + 0.1, az: -164, el: 12, d: 82, cel: [-24, 10, -26], fov: 28 },
    { t: KL1, az: -150, el: 8, d: 23, cel: [-9.8, 15.4, -22.4], fov: 28 },
    { t: lerp(KL1, KL2, 0.5), az: -168, el: 16, d: 42, cel: naKablu(0.55), fov: 30 },
    { t: KL2, az: -192, el: 14, d: 34, cel: naRouterze(-1, 2.6, 8), fov: 28 },
    { t: spr + 0.1, az: -188, el: 14, d: 42, cel: naRouterze(1, 4, 6), fov: 28 },
    { t: inK - 0.2, az: -164, el: 13, d: 88, cel: [-25, 10, -26], fov: 28 },
    { t: inK + 0.04, az: -166, el: 13, d: 84, cel: [-26, 9.6, -26], fov: 28 },
    { t: inP, az: -194, el: 12, d: 36, cel: naRouterze(-1, 5.4, 4), fov: 28 },
    { t: sC + 0.3, az: -198, el: 11, d: 34, cel: naRouterze(-1, 5.6, 4), fov: 28 },
  ]
  let k2: Kl[] = [...doDiod, ...doKabla]
  let TAP = 0
  let dodatek: ((d: Drukarka, t: number) => void) | undefined // mały licznik obok ekranu (tylko ZT231)
  if (!z) {
    const ekr = T(2, 'ekranie')
    TAP = T(2, 'informacjami') + 0.02
    const zer = T(2, 'same')
    const dos = T(2, 'dostała')
    k2 = [
      { t: s2 - 0.1, az: 22, el: 5, d: 58, cel: [-6, 20.4, 18], fov: 28 },
      { t: ekr, az: 8, el: 4, d: 30, cel: [-7.6, 19.4, 21], fov: 27 },
      { t: TAP, az: -2, el: 3, d: 18, cel: [-7.8, 21, 21.2], fov: 27 },
      { t: zer + 0.1, az: 8, el: 4, d: 19, cel: [-4.1, 20.6, 21.2], fov: 27 },
      { t: dos, az: 14, el: 4, d: 20, cel: [-4.1, 20.4, 21.2], fov: 27 },
      { t: sD - 0.1, az: 10, el: 4, d: 21, cel: [-4.6, 21, 21], fov: 27 },
      ...k2,
    ]
    const M2: Miejsce = { poz: [-0.55, 19.4, 22.6], sk: 0.112, a: 0.16 }
    B.napis('zakładka Printer Info', T(2, 'zakładce') - 0.04, zer - 0.1, { x: 1590, y: 300, rozm: 54 })
    B.napis('drukarka nie dostała adresu', T(2, 'drukarka') - 0.02, sD - 0.1, { x: 1430, y: 880, rozm: 58 })
    B.dz('dotyk', TAP, 1)
    B.dz('wysun', zer - 0.06, 0.6)
    const SZ = [dos - 0.06, dos + 0.28, dos + 0.62]
    for (const x of SZ) B.dz('licznik', x + 0.1, 0.5)
    const we = (t: number) => k(t, zer - 0.14, zer + 0.22, SPR) * (1 - k(t, sD - 0.12, sD + 0.12, IN))
    dodatek = (d, t) => {
      const w = we(t)
      if (w > 0.01) moje(d).adres.ustaw({ ...M2, sk: M2.sk * w }, BEBNY.map((_, i) => szarp(t - 0.03 * i, SZ)))
    }
    B.dz('szum', s2, 0.4)
  }
  const tloD = (t: number) => miesz(TLO, '#B9C4CC', k(t, gas - 0.06, gas + 0.2) * (1 - k(t, sK - 0.1, sK + 0.3)))
  const wys1 = (t: number) => 9 * k(t, T(nKab, 'kabel') - 0.1, T(nKab, 'kabel') + 0.3, OUT) * (1 - k(t, KL1 - 0.2, KL1, IN)) // luz przy drukarce
  const p2 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k2)
    const o = d.dod
    const zNowym = t > inK
    const led = t > KL2 && t < spr + 0.14
    panel(d, led || zNowym ? ['g', null, null, null, 'g'] : ciemneD)
    d.pokaz(t < TAP ? dom : info('0.0.0.0'))
    dodatek?.(d, t)
    // cyfra nad diodą: licznik idzie wzdłuż panelu i staje na piątej
    if (t > licz - 0.3 && t < sK) {
      const we = k(t, licz - 0.2, licz + 0.06, SPR) * (1 - k(t, sK - 0.5, sK - 0.24, IN))
      let p = 0
      for (let i = 1; i < 5; i++) p += k(t, licz + i * krokD - 0.07, licz + i * krokD + 0.09, IO)
      const i0 = Math.min(3, Math.floor(p))
      const brk = krec(t, czu - 0.1, czu + 0.3, 5, 6) - 5
      moje(d).cyfra.ustaw({ poz: lerp3(cyfraNad(i0), cyfraNad(i0 + 1), p - i0), sk: CYF * we, a: 0.04 }, [1 + p + brk])
    }
    if (t > sK - 0.4) {
      o.router.visible = true
      o.router.position.set(...RT)
      o.router.rotation.y = RT_Y
      const kon = (w: number, i = 0) => ({ poz: PORT(i), obrY: RT_Y, wys: w })
      if (t < spr + 0.9) {
        const a = wys1(t)
        const b = 8 * k(t, T(nKab, 'obu') - 0.1, T(nKab, 'stron') + 0.2, OUT) * (1 - k(t, KL2 - 0.18, KL2, IN))
        // niebieski wychodzi z obu stron i odjeżdża w górę
        const w = k(t, spr, spr + 0.3, OUT)
        const g = 60 * k(t, spr + 0.16, spr + 0.8, IN)
        o.siec(a + 7 * w, kon(b + 7 * w), DROGA_K(a + 7 * w))
        for (const x of [o.wtykRJ, o.wtykRJ2, o.kabelSieci.m]) x.position.y += g
      }
      if (t > spr + 0.1) {
        // szary spada z góry i wbija się w te same gniazda, potem zmienia port
        const g = 46 * (1 - k(t, spr + 0.12, inK - 0.2, OUT))
        const w = 7 * (1 - k(t, inK - 0.16, inK, IN))
        const a0 = inP - 0.52
        const ja = 6 * k(t, a0, a0 + 0.16, OUT) * (1 - k(t, inP - 0.12, inP, IN))
        const prt = lerp3(PORT(0), PORT(2), k(t, a0 + 0.08, inP - 0.1, IO))
        drugiKabel(d, w, prt, Math.max(w, ja), g)
      }
      const swi = t > KL2 && t < spr + 0.05 ? k(t, KL2, KL2 + 0.36, (v) => v) : t > inK && t < inP - 0.5 ? 1 : t > inP ? 1 : 0
      o.ledRouter(swi)
      o.lan(swi > 0.1 ? '#1FB457' : null)
      // numer portu nad routerem
      if (t > inK + 0.1) {
        const we = k(t, inK + 0.1, inK + 0.34, SPR)
        const u = k(t, inP - 0.44, inP - 0.04, IO)
        moje(d).cyfra.ustaw({ poz: naRouterze(lerp(-5.4, 0, u), 8.3, 6), sk: 0.36 * we, a: RT_Y }, [1 + 2 * u - 0.05 * drga(t, inP, 7, 9)])
      }
    }
    return c
  }
  const ustK = (c: Kadr, t: number) => jasno({ ...cien(c), tlo: tloD(t), klucz: lerp3(PRAWE, [-30, 46, -40], zaTyl(c)), cienR: lerp(cien(c).cienR!, 46, zaTyl(c)), cienCel: lerp3(cien(c).cienCel!, [-24, 6, -26], zaTyl(c)) })
  if (!z) B.ujecie({ od: s2 - 0.06, krag: { p: H.EKR, dl: 0.38 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: ustK(c, t) } } })
  else B.ujecie({ od: s2, krag: { p: NET, dl: 0.36 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: ustK(c, t) } } })
  B.podpis('NETWORK', NET, netD - 0.12, gas - 0.12, 420, 190)
  B.podpis('nie świeci', NET, gas - 0.04, czu - 0.1, 420, 190)
  B.napis('nie czuje kabla', czu - 0.02, sK - 0.12, { x: 1480, y: 860 })
  B.napis('z obu stron', T(nKab, 'obu') - 0.04, T(nKab, 'gniazdo') - 0.08)
  B.podpis('drukarka', ZL.sieciowe, KL1 - 0.34, KL1 + 0.14, 420, 230)
  B.podpis('router', naRouterze(5, 3.9, 2), KL2 - 0.14, spr + 0.02, -330, -230)
  B.napis('inny kabel', T(nKab, 'innego') - 0.04, T(nKab, 'innego', 2) - 0.1)
  B.napis('inny port', T(nKab, 'innego', 2) - 0.02, sC - 0.06)
  B.dz('szum', sD, 0.4)
  for (let i = 0; i < 5; i++) B.dz('klik', licz + i * krokD, i === 4 ? 0.8 : 0.45)
  B.dz('lampka', gas, 0.7)
  B.dz('licznik', czu + 0.2, 0.6)
  B.dz('szum', sK - 0.2, 0.5)
  B.dz('wysun', T(nKab, 'kabel'), 0.6)
  B.dz('wtyczka', KL1, 1)
  B.dz('klik', KL1 + 0.02, 0.8)
  B.dz('szum', lerp(KL1, KL2, 0.5), 0.4)
  B.dz('wtyczka', KL2, 1)
  B.dz('klik', KL2 + 0.02, 0.8)
  B.dz('wysun', spr + 0.08, 0.7)
  B.dz('wtyczka', inK, 1)
  B.dz('klik', inK, 0.7)
  B.dz('wysun', inP - 0.46, 0.5)
  B.dz('licznik', inP - 0.2, 0.6)
  B.dz('wtyczka', inP, 0.9)

  // ═════ NETWORK na czerwono: kabel jest, bębny szarpią, adresu nie ma ═════
  const czr = T(nCze, 'czerwono')
  const ZAL = T(nCze, 'świeci') - 0.04
  const kbl = T(nCze, 'kabel')
  const nod = T(nCze, 'nie')
  const DAL = z ? T(4, 'zresetuj') - 0.06 : T(5, 'wybierz') - 0.1
  const s5b = z ? S(5) : DAL
  const k5: Kl[] = [
    { t: sC - 0.1, az: 16, el: 4, d: 12, cel: [-6.6, 25.6, 20.5], fov: 27 },
    { t: ZAL + 0.1, az: 5, el: 4, d: 10, cel: [-6.3, 25.5, 20.5], fov: 27 },
    { t: czr + 0.1, az: 2, el: 4, d: 12, cel: [-6.6, 25.4, 20.5], fov: 27 },
    { t: kbl + 0.06, az: -7, el: 4, d: 110, cel: [0, 24.6, 0], fov: 28 },
    { t: nod + 0.5, az: -3, el: 4, d: 107, cel: [0, 24.6, 0], fov: 28 },
    { t: s5b + 0.3, az: 3, el: 5, d: 104, cel: [0, 24.6, 0], fov: 28 },
  ]
  const M5 = nad(lot(nod, k5, { dryf: 0 }))
  const zGory = (m: Miejsce, t: number, a: number, b: number): Miejsce => ({ ...m, poz: [m.poz[0], m.poz[1] + 60 * (1 - k(t, a, b, OUT)), m.poz[2]] })
  const SZ5 = [T(nCze, 'sieć') - 0.06, nod + 0.04, nod + 0.42]
  const RES = z ? T(4, 'zresetuj') + 0.1 : 1e9
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    panel(d, ['g', null, null, null, t > ZAL ? 'r' : null])
    d.pokaz(info('0.0.0.0'))
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    if (t > czr + 0.1) moje(d).adres.ustaw(zGory(M5, t, czr + 0.1, kbl + 0.08), BEBNY.map((_, i) => (t < RES ? szarp(t - 0.04 * i, SZ5) : krec(t, RES, RES + 0.62 + 0.12 * i, 0, N + KRESKA))))
    return c
  }
  B.ujecie({ od: sC - 0.02, krag: { p: naRouterze(0, 2.1, 6), dl: 0.36 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: jasno({ ...cien(c), tlo: '#B9C4CC' }) } } })
  B.ujecie({ od: ZAL, krag: { p: NET, dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); const r = k(t, kbl - 0.4, kbl); return { kadr: c, ust: czerwono({ cienR: lerp(cien(c).cienR!, 62, r), cienCel: lerp3(cien(c).cienCel!, [0, 22, -10], r) }) } } })
  B.napis('kabel jest', kbl - 0.02, T(nCze, 'ale') - 0.04, { x: 330, y: 700 })
  B.napis('sieć nie odpowiada', T(nCze, 'sieć') - 0.02, DAL - 0.02, { x: 1605, y: 700, rozm: 54 })
  B.dz('szum', sC, 0.4)
  B.dz('lampka', ZAL, 1)
  B.dz('uderzenie', ZAL + 0.26, 0.8)
  B.dz('szum', kbl - 0.3, 0.5)
  for (const x of SZ5) {
    B.dz('licznik', x + 0.08, 0.6)
    B.dz('prasa', x + 0.26, 0.5)
  }

  // ═════ Reset sieci i adres ═════
  const n7 = 7
  const s7 = S(n7)
  const s8 = S(8)
  const s9 = S(9)
  const YB = 60
  const naj = T(n7, 'najpierw')
  const has = T(n7, 'hasło')
  const KLO = T(n7, 'tryb') - 0.1
  if (z) {
    B.napis('reset sieci', T(4, 'zresetuj') - 0.02, S(5) - 0.02, { x: 1560, y: 700 })
    B.dz('licznik', RES + 0.3, 0.8)
    B.dz('uderzenie', RES + 0.98, 0.7)
    // ═════ ZT111 5. Włączenie z przytrzymanymi CANCEL i PAUSE; bęben liczy kroki ═════
    const wyl = T(5, 'wyłącz') + 0.1
    const hold = T(5, 'anulowania') - 0.06
    const wl = T(5, 'włącz') + 0.1
    const s6 = S(6)
    const b5 = s6 - 0.02
    startPrzyciskiem(B, { a: S(5) - 0.06, b: b5, wyl, hold, wl, pusc: b5 - 0.36, guz: [2, 0], przed: ['g', null, null, null, 'r'] })
    const g5 = B.U[B.U.length - 1] // lewa połowa kadru: tył z włącznikiem, obok pusta ścianka
    const pz = g5.poza
    g5.poza = (d, t) => {
      const r = pz(d, t)
      const we = k(t, wyl - 0.2, wyl + 0.04, SPR) * (1 - k(t, b5 - 0.4, b5 - 0.2, IN))
      if (we > 0.01) moje(d).cyfra.ustaw({ poz: [ZL.wlacznik[0] - 3.05, ZL.wlacznik[1] + 0.4, ZL.wlacznik[2] - 1.2], sk: 0.165 * we, a: (-157 * Math.PI) / 180 }, [1 + krec(t, hold - 0.3, hold, 0, 1) + krec(t, wl - 0.3, wl, 0, 1)])
      return r
    }
    B.napis('wyłącz', wyl - 0.06, hold - 0.5, { x: 1440 })
    B.napis('trzymaj CANCEL i PAUSE', T(5, 'przytrzymaj') - 0.02, wl - 0.22, { x: 1440, rozm: 56 })
    B.napis('włącz', wl - 0.08, b5 - 0.3, { x: 1440 })
    B.dz('licznik', hold - 0.06, 0.5)
    B.dz('licznik', wl - 0.06, 0.5)

    // ═════ ZT111 6. FEED i CANCEL przez dwie sekundy: dwie etykiety, na drugiej adres ═════
    const HOLD = T(6, 'przytrzymaj') + 0.1
    const PUSC = HOLD + 2
    const DR1 = PUSC + 0.06
    const DR2 = T(6, 'zobaczysz') + 0.22
    const k6: Kl[] = [
      { t: s6 - 0.1, az: 10, el: 5, d: 23, cel: [-5.2, 23.6, 20.6], fov: 27 },
      { t: HOLD, az: 4, el: 5, d: 21, cel: [-4.6, 22.8, 20.6], fov: 27 },
      { t: PUSC - 0.1, az: -3, el: 5, d: 20, cel: [-4.6, 22.7, 20.6], fov: 27 },
      { t: PUSC + 0.5, az: 4, el: 24, d: 40, cel: [1.5, 11, 22], fov: 28 },
      { t: DR2, az: 2, el: 38, d: 26, cel: [4.4, 9.8, 23], fov: 28 },
      { t: s7 + 0.12, az: 0, el: 40, d: 20, cel: [4.8, 10.2, 22.8], fov: 28 },
    ]
    const wyjechane = (t: number) => wysun(t, DR1, DR1 + 0.62, SKOK) + wysun(t, DR1 + 0.72, DR2, SKOK)
    const p6 = (d: Drukarka, t: number) => {
      const c = lot(t, k6)
      const tr = trzymaj(t, HOLD, PUSC)
      d.wcisnij(1, tr)
      d.wcisnij(2, tr)
      panel(d, ['g', null, t > DR1 && t < DR2 ? 'g' : null, null, 'r'])
      const p = wyjechane(t)
      const wy = -0.15 + p
      d.etykiety({ posuw: p, wystaje: wy, druk: 'puste', ugiecie: 0.62 })
      d.wydruk.g.visible = false
      wlasnaTasma(d, 'siec-ip', WYDRUK).ustaw(-1.75, Math.max(-1.75, wy), (s) => tor(s, 0.62), ET_X, p, 'druk')
      const we = k(t, HOLD - 0.26, HOLD, SPR) * (1 - k(t, PUSC + 0.1, PUSC + 0.3, IN))
      if (we > 0.01) moje(d).cyfra.ustaw({ poz: [-0.3, 21.9, 24], sk: 0.26 * we, a: 0 }, [krec(t, HOLD + 0.66, HOLD + 1, 0, 1) + krec(t, HOLD + 1.66, HOLD + 2, 0, 1)])
      return { kadr: c, ust: jasno({ ...cien(c), cienR: lerp(cien(c).cienR!, 22, k(t, PUSC, PUSC + 0.5)) }) }
    }
    B.ujecie({ od: s6 - 0.04, krag: { p: H.GUZ(1), dl: 0.36 }, poza: p6 })
    B.R.push({ i: 1, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
    B.napis('sprawdź adres', T(6, 'sprawdź') - 0.02, HOLD - 0.16, { x: 1440, y: 240 })
    B.napis('FEED + CANCEL, 2 sekundy', HOLD - 0.02, PUSC + 0.06, { x: 1440, y: 240, rozm: 56 })
    B.napis('druga etykieta', T(6, 'drugiej') - 0.04, T(6, 'adres', 2) - 0.12, { x: 1590, y: 540 })
    B.napis('adres IP', T(6, 'zobaczysz') + 0.18, s7 - 0.02, { x: 1590, y: 540 })
    B.dz('guziki', HOLD, 1)
    B.dz('licznik', HOLD + 0.95, 0.6)
    B.dz('licznik', HOLD + 1.95, 0.6)
    B.dz('druk', DR1, 0.5, { dl: 0.62 })
    B.dz('druk', DR1 + 0.72, 0.5, { dl: Math.max(0.3, DR2 - DR1 - 0.72) })
    B.dz('klik', DR2, 0.6)

    // ═════ ZT111 7. Same zera, potem tryb chroniony ═════
    const rou = T(7, 'router')
    const ndal = T(7, 'nie')
    const kA: Kl[] = [
      { t: s7 - 0.1, az: -12, el: 4, d: 112, cel: [0, 24.6, 0], fov: 28 },
      { t: ndal, az: -5, el: 4, d: 108, cel: [0, 24.6, 0], fov: 28 },
      { t: T(7, 'nowsze') - 0.1, az: 0, el: 5, d: 106, cel: [0, 24.6, 0], fov: 28 },
      { t: KLO, az: 14, el: 6, d: 98, cel: [16, 15.4, -4], fov: 28 },
      { t: s8 + 0.2, az: 24, el: 7, d: 92, cel: [15, 15, -6], fov: 28 },
    ]
    const M7 = nad(lot(ndal, kA, { dryf: 0 }))
    const ZERA = [0, 1, 2, 3].map((i) => T(7, 'same') + 0.06 + i * 0.11)
    const SZ7 = [ndal + 0.02, T(7, 'adresu') + 0.06]
    const NOW = T(7, 'nowsze')
    const p7 = (d: Drukarka, t: number): Kadr => {
      const c = lot(t, kA)
      panel(d, ['g', null, null, null, 'r'])
      d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
      const u = k(t, NOW - 0.1, NOW + 0.4, IN)
      if (u < 1) moje(d).adres.ustaw({ ...M7, poz: [M7.poz[0], M7.poz[1] + 46 * u, M7.poz[2]] }, ZERA.map((s, i) => krec(t, s7 - 1, s, -(2 + i) * N + KRESKA, ZERO) + szarp(t - 0.04 * i, SZ7)))
      return c
    }
    B.ujecie({ od: s7 - 0.06, krag: { p: [1.85, 9.4, 23.6], dl: 0.36 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: jasno({ cienR: 62, cienCel: [0, 22, -10] }) } } })
    B.ujecie({ od: KLO + 0.06, krag: { p: [34, 14, 0], dl: 0.42 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZOLTE, { cienR: 50, cienCel: [0, 12, -6] }) } } })
    B.napis('router nie dał adresu', rou - 0.02, NOW - 0.06, { x: 1600, y: 700, rozm: 52 })
    ZERA.forEach((s, i) => B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 0.9 : 0.6))
    B.dz('licznik', s7 + 0.2, 0.7)
    for (const x of SZ7) B.dz('licznik', x + 0.08, 0.6)
    B.dz('szum', NOW + 0.2, 0.5)
  } else {
    // ═════ ZT231 5b–7. Ekrany na wielkim bębnie; obok bębny adresu ═════
    const kon = T(5, 'połączenie')
    const nets = T(5, 'sieci', 2)
    const res = T(5, 'reset')
    const TAK = T(5, 'sieci', 3) + 0.26
    const s6 = S(6)
    const sta = T(6, 'stałego')
    const ust = T(6, 'ustaw')
    const pip = T(6, 'protokół')
    const per = T(6, 'stały') + 0.1
    const wpi = T(6, 'wpisz')
    const re2 = T(6, 'reset')
    const TAK2 = T(6, 'sieci', 2) + 0.3
    const ADR = '192.168.0.13'
    const p0 = wpi + 0.12
    const kr = (re2 - 0.42 - p0) / ADR.length
    const OP = ['All', 'Gleaning Only', 'RARP', 'BOOTP', 'DHCP', 'DHCP & BOOTP', 'Permanent']
    const tr = (t: number, a: number, i: number) => (t >= a && t < a + 0.36 ? i : undefined)
    const lista = (A: [number, number][]) => (t: number): StanEkranu => ({ e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_SIEC, traf: A.map(([a, i]) => tr(t, a, i)).find((x) => x !== undefined) })
    const wyb = (w: (t: number) => number, A: [number, number][]) => (t: number): StanEkranu => ({ e: 'wybor', karta: 1, nag: 'Connection', nazwa: 'Wired IP Protocol', op: OP, wyb: w(t), traf: A.map(([a, i]) => tr(t, a, i)).find((x) => x !== undefined) })
    // w trybie chronionym dotknięcia nic nie zmieniają
    const PROBY: [number, number][] = [[T(7, 'możesz'), 4], [T(7, 'nic') + 0.06, 2], [T(7, 'zmienić') + 0.1, 0]]
    const P: Sciana[] = [
      { od: 0, e: dom },
      { od: kon, e: lista([[nets, 0], [res, 1]]) },
      { od: res + 0.44, e: (t) => ({ e: 'reset', traf: tr(t, TAK, 1) as 1 | undefined }) },
      { od: s6 + 0.02, e: lista([[ust + 0.04, 7]]) },
      { od: pip, e: wyb((t) => (t < per ? 0 : 6), [[per, 6]]) },
      { od: wpi - 0.16, e: (t) => { const n = Math.max(0, Math.min(ADR.length, Math.floor((t - p0) / kr) + 1)); const w = (t - p0) / kr - n + 1; return { e: 'adres', nazwa: 'Wired IP Address', v: t < p0 ? '' : ADR.slice(0, n), traf: t > re2 - 0.36 && t < re2 - 0.1 ? '✓' : t >= p0 && n <= ADR.length && w < 0.7 && t < p0 + kr * ADR.length ? ADR[n - 1] : undefined } } },
      { od: re2 + 0.02, e: (t) => ({ e: 'reset', traf: tr(t, TAK2, 1) as 1 | undefined }) },
      { od: s7 - 0.12, e: wyb(() => 6, PROBY) },
    ]
    const XE = (t: number) => lerp(0, -15.5, k(t, s6 - 0.3, s6 + 0.4, IO))
    const kM: Kl[] = [
      { t: DAL, az: 9, el: 1, d: 63, cel: [0, YB + 1.4, 0], fov: 28 },
      { t: lerp(DAL, s6, 0.6), az: -5, el: 1, d: 60, cel: [0, YB + 1.4, 0], fov: 28 },
      { t: s6 + 0.5, az: -3, el: 1, d: 63, cel: [0, YB + 1.4, 0], fov: 28 },
      { t: re2, az: 4, el: 1, d: 61, cel: [0, YB + 1.4, 0], fov: 28 },
      { t: s7 + 0.4, az: -2, el: 1, d: 62, cel: [0, YB + 1.4, 0], fov: 28 },
      { t: s8 + 0.2, az: 4, el: 1, d: 60, cel: [0, YB + 1.4, 0], fov: 28 },
    ]
    // który człon adresu jest już wpisany do końca
    const CZL = ADRES.map((_, i) => p0 + kr * (ADRES.slice(0, i + 1).join('.').length - 0.4))
    const pM = (d: Drukarka, t: number) => {
      bebenEkranow(d, t, P, XE(t), YB)
      const we = k(t, s6 - 0.1, s6 + 0.5, OUT)
      const wy = k(t, KLO - 0.32, KLO + 0.02, IN)
      if (we > 0 && wy < 1) moje(d).adres.ustaw({ poz: [lerp(44, 7.4, we) + 40 * wy, YB + 1.2, 1], sk: 0.4, a: -0.04 }, CZL.map((s, i) => krec(t, s6 - 0.2, sta + 0.1 + i * 0.1, -N, KRESKA) + krec(t, s - 0.34, s + 0.02, 0, N + CEL - KRESKA) + szarp(t - 0.04 * i, PROBY.map(([a]) => a + 0.04))))
      return { kadr: lot(t, kM, { dryf: 0.5 }), ust: jasno({ podloga: false, klucz: [-14, 84, 44], cienCel: [0, YB, 0], cienR: 34 }) }
    }
    const pust = { podloga: false, klucz: [-14, 84, 44] as V3, cienCel: [0, YB, 0] as V3, cienR: 34 }
    B.ujecie({ od: DAL, krag: { p: H.EKR, dl: 0.38 }, poza: pM })
    B.ujecie({ od: KLO + 0.06, krag: { p: [10, YB, 0], dl: 0.42 }, poza: (d, t) => ({ kadr: pM(d, t).kadr, ust: zalane(ZOLTE, pust) }) })
    B.sciezka([['Connection', kon - 0.04], ['Networks', nets - 0.06], ['Reset Network', res - 0.06]], s6 - 0.1)
    B.napis('stały adres', sta - 0.04, ust - 0.06, { x: 1270 })
    B.napis('Wired IP Protocol: Permanent', pip - 0.02, wpi - 0.16, { x: 1270, rozm: 54 })
    B.napis('wpisz adres', wpi - 0.02, T(6, 'znowu') - 0.06, { x: 1270 })
    B.napis('jeszcze raz Reset Network', T(6, 'znowu'), s7 - 0.16, { x: 1270, rozm: 54 })
    B.napis('zmiany zablokowane', T(7, 'zmienić') - 0.06, KLO - 0.06, { x: 1270 })
    B.dz('szum', DAL + 0.06, 0.5)
    for (const q of P.slice(1)) {
      B.dz('wysun', q.od + 0.1, 0.4)
      B.dz('licznik', q.od + 0.3, 0.5)
    }
    for (const x of [nets, res, TAK, ust + 0.04, per, re2 - 0.36, TAK2, ...PROBY.map(([a]) => a)]) B.dz('dotyk', x, 0.9)
    for (const [a] of PROBY) B.dz('prasa', a + 0.3, 0.4)
    for (let i = 0; i < ADR.length; i += 1) B.dz('klik', p0 + i * kr, 0.28)
    CZL.forEach((s) => B.dz('licznik', s - 0.02, 0.6))
    B.dz('licznik', sta + 0.2, 0.6)
  }
  trybChroniony(B, { od: KLO, ha: naj + 0.1, otw: has + 0.2, doo: s8 + 0.04, x: z ? 1400 : 1330, y: 600, szarpane: [T(n7, 'chroniony') + 0.36] })
  B.napis('tryb chroniony', T(n7, 'tryb') - 0.02, naj - 0.1, { x: z ? 1400 : 1330, y: 150 })
  B.napis('najpierw hasło', naj - 0.02, s8 - 0.02, { x: z ? 1400 : 1330, y: 150 })

  // ═════ 8–9. Zielono: adres wchodzi na bębny; dalej same zera → karta sieciowa ═════
  const swi = T(8, 'świeci') - 0.02
  const adr = T(8, 'adres')
  const got = T(8, 'gotowe')
  const dal = T(9, 'dalej')
  const kar = T(9, 'karta')
  const zgl = T(9, 'zgłoś')
  const STOP8 = [adr - 0.3, adr - 0.06, adr + 0.18, adr + 0.42]
  const ZER9 = z ? [0, 1, 2, 3].map((i) => T(9, 'nic') + i * 0.1) : [T(9, 'same') - 0.06, T(9, 'same') + 0.08, T(9, 'zera') + 0.02, T(9, 'zera') + 0.16]
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 14, el: 4, d: 13, cel: [-6.7, 25.6, 20.5], fov: 27 },
    { t: swi + 0.3, az: 4, el: 4, d: 10.6, cel: [-6.4, 25.5, 20.5], fov: 27 },
    { t: STOP8[0] - 0.02, az: 9, el: 4, d: 110, cel: [0, 24.6, 0], fov: 28 },
    { t: got, az: 5, el: 5, d: 107, cel: [0, 24.6, 0], fov: 28 },
    { t: ZER9[3] + 0.1, az: -4, el: 5, d: 103, cel: [0, 24.6, 0], fov: 28 },
    { t: kar + 0.1, az: -90, el: 9, d: 70, cel: [-9, 16, -10], fov: 28 },
    { t: T(9, 'sieciowa') + 0.36, az: -148, el: 9, d: 30, cel: [-11.6, 15.6, -20.6], fov: 28 },
    { t: zgl + 0.3, az: -156, el: 8, d: 26, cel: [-11.8, 15.8, -20.6], fov: 28 },
  ]
  const M8 = nad(lot(got, k8, { dryf: 0 }))
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    const zle = t > ZER9[3]
    panel(d, ['g', null, null, null, t < swi ? null : zle ? null : 'g'])
    d.pokaz(info(t > STOP8[3] && t < ZER9[0] ? ADR8 : '0.0.0.0'))
    const p = bieg(t, got, got + 0.7, 13)
    d.etykiety({ posuw: p, wystaje: Math.min(10.4, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    if (t > swi + 0.3 && t < kar + 0.3) moje(d).adres.ustaw(zGory(M8, t, swi + 0.3, STOP8[0] - 0.04), STOP8.map((s, i) => krec(t, swi + 0.2, s, 0, 2 * N + CEL) + krec(t, ZER9[0] - 0.4 + 0.08 * i, ZER9[i], 0, N - CEL)))
    if (t > kar - 0.2) d.dod.siec(0, null)
    return c
  }
  const sz = { cienR: 62, cienCel: [0, 22, -10] as V3 }
  B.ujecie({ od: s8 - 0.04, krag: { p: z ? [34, 14, 0] : [10, YB, 0], dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: swi + 0.06, krag: { p: NET, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); const r = k(t, STOP8[0] - 0.5, STOP8[0]); return { kadr: c, ust: zalane(ZIEL, { cienR: lerp(cien(c).cienR!, 62, r), cienCel: lerp3(cien(c).cienCel!, sz.cienCel, r) }) } } })
  B.ujecie({ od: ZER9[3] + 0.02, krag: { p: naLicu(M8, 23.4), dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); moje(d).adres.cienie(false); const x = zaTyl(c); return { kadr: c, ust: czerwono({ klucz: lerp3(PRAWE, [-30, 40, -34], x), cienR: lerp(sz.cienR, 26, x), cienCel: lerp3(sz.cienCel, [-10, 14, -18], x) }) } } })
  B.napis('jest adres', adr - 0.02, got - 0.1, { x: 330, y: 700 })
  B.napis('gotowe', got - 0.02, dal - 0.04, { x: 1590, y: 700, rozm: 84 })
  B.podpis('karta sieciowa', ZL.sieciowe, T(9, 'sieciowa') + 0.12, zgl - 0.2, 470, -210)
  B.dz('lampka', swi, 1)
  B.dz('uderzenie', swi + 0.3, 0.7)
  B.dz('licznik', STOP8[0] - 0.4, 0.8)
  STOP8.forEach((s, i) => {
    B.dz('licznik', s - 0.04, 0.6)
    B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.8)
  })
  B.dz('druk', got, 0.4, { dl: 0.7 })
  B.dz('licznik', ZER9[0] - 0.1, 0.8)
  ZER9.forEach((s, i) => B.dz(i === 3 ? 'uderzenie' : 'klik', s, i === 3 ? 1 : 0.7))
  B.dz('szum', kar - 0.1, 0.5)
  B.dz('lampka', kar, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: ZL.sieciowe })
  return q
}
const ADR8 = ADRES.join('.')

export const Zt231BrakSieci = utworzFilm('ZT231', siec)
export const Zt111BrakSieci = utworzFilm('ZT111', siec)
