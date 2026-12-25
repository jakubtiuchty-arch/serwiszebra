import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { Kabel, zlacza } from './dodatki'
import { plotno, tekstura, wygladz, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, tylkoPustka, bl, cien, haslo, miesz, oknoSlowa, panel, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import { GORA200, GOTOWA, PUSTO, RDY, bezObudowy, kadry200 } from './Zestaw200'
import { DOM, GNIAZDO, Plytka, TRZPIEN, glowice, kabel, krzywa, miedzy, naGl, postaw, wycinek, type Stan } from './Nieoryginalna200'

// ZT220 i ZT230: drukarka nie rozpoznaje głowicy (STATUS miga na czerwono, w ZT230 na ekranie nie ma komunikatu).
// Motyw: połączenie jako krótkie odcinki. Migająca dioda wysyła przerywaną linię, kablem głowicy biegną odcinki danych.
// Przy złym styku urywają się na wtyczce, pół minuty bez prądu to 30 odcinków, a po wciśnięciu wtyczki dane dobiegają do końca głowicy
// i linia z diody STATUS robi się ciągła (świeci, nie miga).

// ═════════════════════════ odcinki danych na kablu ═════════════════════════

type Pula = { odc: Kabel[]; mOdc: THREE.MeshBasicMaterial[]; zyl: Kabel[]; mZyl: THREE.MeshBasicMaterial[]; il: [number, number] }
const PULE = new WeakMap<Drukarka, Pula>()
const pula = (d: Drukarka) => {
  let p = PULE.get(d)
  if (!p) {
    const root = d.g.parent ?? d.g
    const rob = (n: number, r: number, seg: number, s: number) => {
      const m = Array.from({ length: n }, () => new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }))
      const q = m.map((x) => {
        const o = new Kabel(r, x, seg, s)
        o.m.castShadow = o.m.receiveShadow = false
        o.m.visible = false
        root.add(o.m)
        return o
      })
      return [q, m] as const
    }
    const [odc, mOdc] = rob(56, 0.326, 12, 14)
    const [zyl, mZyl] = rob(72, 0.115, 8, 8)
    p = { odc, mOdc, zyl, mZyl, il: [0, 0] }
    PULE.set(d, p)
    const s = p
    d.poZeruj.push(() => {
      for (const x of [...s.odc, ...s.zyl]) x.m.visible = false
      s.il = [0, 0]
    })
  }
  return p
}
/** gdzie odcinki się kończą: 'wtyk' = urywają się na wtyczce, 'glowa' = biegną przez głowicę do linii druku, liczba = tyle cm od wtyczki */
type Meta = 'wtyk' | 'glowa' | number
type Bieg = {
  /** droga przebyta przez odcinki (cm); rośnie w czasie */ s: number
  /** kolejne stany połączenia: od jakiej drogi s, dokąd biegną odcinki i jaki mają kolor przy końcu; odcinek, który już dobiegł albo minął przerwę, zostaje przy starym stanie */
  etapy: { od?: number; kon: Meta; kolK: string }[]
  /** 0 = zasilanie, 1 = dane */ wiazka?: 0 | 1
  kol?: string
  /** długość odcinków 0..1 (wyrastają zamiast się pojawiać) */ dl?: number
}
const DL = 1.25 // długość odcinka
const SK = 2.5 // co ile następny
/** odcinki danych biegną z drukarki wiązką, rozchodzą się na przewody wtyczki i (gdy styk jest dobry) dalej do linii druku */
const dane = (d: Drukarka, s: Stan, C: THREE.CatmullRomCurve3[] & { zyly: V3[][] }, b: Bieg) => {
  const p = pula(d)
  const { wiazka = 1, kol = '#FFFFFF', dl = 1 } = b
  if (dl <= 0.01) return
  const c = C[wiazka]
  const L = c.getLength()
  const Z = C.zyly.slice(8 * wiazka, 8 * wiazka + 8).map(krzywa)
  const LZ = 2.0
  const G = Array.from({ length: 8 }, (_, i) => {
    const px = -2.1 + (8 * wiazka + i) * 0.28
    const X = lerp(-5.7, 5.7, i / 7)
    return krzywa(([[px, 0.86, -0.4], [px, 0.57, -0.3], [lerp(px, X, 0.42), 0.55, 0.2], [lerp(px, X, 0.9), 0.55, 1.1], [X, 0.55, 1.96]] as V3[]).map((q) => naGl(s, q)))
  })
  const LG = 4
  const gdzie = (m: Meta) => (m === 'glowa' ? -LZ - LG : m === 'wtyk' ? -LZ : m)
  for (let n = Math.ceil((b.s - L - LZ - LG - DL) / SK); ; n++) {
    // czoło odcinka: odległość od końca wiązki przy wtyczce (ujemna = już na przewodach wtyczki albo na głowicy)
    const w = b.s - n * SK
    if (w <= 0) break
    let { kon, kolK } = b.etapy[0]
    const wczoraj = { kon, x: 1 } // poprzednie miejsce przerwy: kolor przechodzi płynnie
    for (const e of b.etapy.slice(1)) {
      if (b.s < (e.od ?? 0)) break
      const czolo = L - ((e.od ?? 0) - n * SK) // gdzie był ten odcinek, gdy stan się zmienił
      if (czolo <= gdzie(kon) || czolo < gdzie(e.kon)) continue
      kolK = miesz(kolK, e.kolK, (b.s - (e.od ?? 0)) / 2)
      wczoraj.kon = kon
      wczoraj.x = clamp01((b.s - (e.od ?? 0)) / 2)
      kon = e.kon
    }
    const dno = gdzie(kon)
    const [q0, q1] = [Math.max(dno, L - w), Math.min(L, L - w + DL * dl)]
    if (q1 - q0 < 0.05) continue
    const blisko = (m: Meta) => 1 - clamp01(((typeof m === 'number' ? q0 - m : q0) - 0.6) / 3.6)
    const kk = miesz(kol, kolK, lerp(blisko(wczoraj.kon), blisko(kon), wczoraj.x))
    if (q1 > 0.04 && p.il[0] < p.odc.length) {
      const o = p.odc[p.il[0]]
      p.mOdc[p.il[0]++].color.set(kk)
      o.ustaw(wycinek(c, Math.max(0, q0) / L, q1 / L, 6))
      o.m.visible = true
    }
    if (q0 < -0.04 && q0 > -LZ - 0.01 || (q1 < 0 && q1 > -LZ))
      Z.forEach((z) => {
        const [a, e] = [clamp01(1 + Math.max(q0, -LZ) / LZ), clamp01(1 + Math.min(0, q1) / LZ)]
        if (e - a < 0.02 || p.il[1] >= p.zyl.length) return
        const o = p.zyl[p.il[1]]
        p.mZyl[p.il[1]++].color.set(kk)
        o.ustaw(wycinek(z, a, e, 4))
        o.m.visible = true
      })
    if (q0 < -LZ - 0.04)
      G.forEach((g) => {
        const [a, e] = [clamp01((-Math.min(-LZ, q1) - LZ) / LG), clamp01((-q0 - LZ) / LG)]
        if (e - a < 0.02 || p.il[1] >= p.zyl.length) return
        const o = p.zyl[p.il[1]]
        p.mZyl[p.il[1]++].color.set(kolK)
        o.ustaw(wycinek(g, a, e, 5))
        o.m.visible = true
      })
  }
}

// ═════════════════════════ zatrzask głowicy ═════════════════════════
// Z instrukcji serwisowej serii ZT200: płytka z dwoma otworami na trzpienie (szeroki z tyłu, wąski z przodu) i uchwytem;
// przesunięta do przodu zwalnia głowicę, przesunięta do tyłu ją blokuje.

const ZATRZ = new WeakMap<Drukarka, THREE.Group>()
const zatrzask = (d: Drukarka, s: Stan, wys: number, przod: number) => {
  let g = ZATRZ.get(d)
  if (!g) {
    g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: '#AEB5BA', metalness: 0.8, roughness: 0.42, envMapIntensity: 1.5 })
    const dod = (geo: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geo, mat)
      m.castShadow = m.receiveShadow = true
      g!.add(m)
      return m
    }
    for (const x of [-1, 1]) {
      // palec z otworem w kształcie dziurki od klucza (współrzędne x, −z)
      const sh = new THREE.Shape()
      const [a, b] = [x * TRZPIEN[0] - 0.66, x * TRZPIEN[0] + 0.66]
      sh.moveTo(a, -1.5)
      sh.lineTo(b, -1.5)
      sh.lineTo(b, 2.3)
      sh.lineTo(a, 2.3)
      sh.closePath()
      const h = new THREE.Path()
      const cx = x * TRZPIEN[0]
      const zw = -TRZPIEN[2] // wąski otwór stoi na trzpieniu, gdy zatrzask jest zablokowany
      h.absarc(cx, zw + 0.9, 0.47, -0.95, Math.PI + 0.95, false)
      h.absarc(cx, zw, 0.27, Math.PI, Math.PI * 2, false)
      h.closePath()
      sh.holes.push(h)
      const e = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 24 })
      e.rotateX(-Math.PI / 2)
      e.translate(0, 0.84, 0)
      dod(wygladz(e, 0.3))
      dod(new RoundedBoxGeometry(1.32, 1.5, 0.12, 2, 0.04)).position.set(cx, 1.6, -2.3)
    }
    dod(new RoundedBoxGeometry(7.52, 0.12, 1.3, 2, 0.04)).position.set(0, 2.32, -2.9)
    dod(new RoundedBoxGeometry(3.0, 0.7, 0.14, 2, 0.05)).position.set(0, 2.66, -3.5)
    ;(d.g.parent ?? d.g).add(g)
    ZATRZ.set(d, g)
    const q = g
    d.poZeruj.push(() => void (q.visible = false))
  }
  g.visible = true
  g.position.set(...naGl(s, [0, wys, przod]))
  g.quaternion.setFromEuler(new THREE.Euler(s.rx ?? 0, s.ry ?? 0, 0, 'YXZ'))
}

// płyta główna: prawdziwego wyglądu nie pokazujemy, tylko prosta plansza na końcu kabla (cz 0..1 = na czerwono)
const PLYTY = new WeakMap<Drukarka, { g: THREE.Group; m: THREE.MeshBasicMaterial[] }>()
const plytaGlowna = (d: Drukarka, poz: V3, obr: number, cz: number) => {
  let p = PLYTY.get(d)
  if (!p) {
    const g = new THREE.Group()
    const m = [TUSZ, CZERW].map((kol, i) => {
      const kan = plotno(1000, 900)
      const c = kan.getContext('2d')!
      c.fillStyle = '#FFFFFF'
      c.strokeStyle = kol
      c.lineWidth = 20
      c.beginPath()
      c.roundRect(12, 12, 976, 876, 74)
      c.fill()
      c.stroke()
      c.fillStyle = kol
      c.textAlign = 'center'
      c.font = '800 176px InterHC, Inter, Arial, sans-serif'
      c.letterSpacing = '-5px'
      c.fillText('płyta', 500, 420)
      c.fillText('główna', 500, 610)
      const mt = new THREE.MeshBasicMaterial({ map: tekstura(kan), transparent: true, toneMapped: false })
      const s = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 6.66), mt)
      s.position.set(3.7, 0, 0.02 * i)
      s.renderOrder = 5 + i
      g.add(s)
      return mt
    })
    ;(d.g.parent ?? d.g).add(g)
    p = { g, m }
    PLYTY.set(d, p)
    d.poZeruj.push(() => void (g.visible = false))
  }
  p.g.visible = true
  p.g.position.set(...poz)
  p.g.rotation.set(0, obr, 0)
  p.m[1].opacity = cz
}

// ═════════════════════════ plansze ═════════════════════════

const V = 430 // px/s: tak szybko odcinki odjeżdżają od diody
/**
 * Linia z diody STATUS: każde mignięcie to jeden odcinek, który odjeżdża w lewo (x, y = dioda na ekranie, faza = początek mignięcia).
 * od = pierwsze mignięcie, doo = ostatnie.
 */
const Slad: React.FC<{ t: number; x: number; y: number; h: number; faza: number; od?: number; doo?: number; kol: string }> = ({ t, x, y, h, faza, od = -1e3, doo = 1e3, kol }) => {
  const o: React.ReactNode[] = []
  for (let n = Math.floor(t - faza); n > t - faza - 6; n--) {
    const a = faza + n
    if (a < od - 0.01 || a > doo) continue
    const p = x - h * 1.1 - V * (t - a)
    const e = x - h * 1.1 - V * Math.max(0, t - a - 0.53)
    if (e < 0 || e - p < 2) continue
    o.push(<div key={n} style={{ position: 'absolute', left: p, top: y - h / 2, width: e - p, height: h, borderRadius: h / 2, background: kol }} />)
  }
  return <>{o}</>
}
/** linia ciągła: dioda świeci i nie miga */
const Ciagla: React.FC<{ t: number; x: number; y: number; h: number; od: number; doo: number; kol: string }> = ({ t, x, y, h, od, doo, kol }) => {
  const p = Math.max(-40, x - h * 1.1 - 1500 * (t - od))
  const e = x - h * 1.1 - 2600 * Math.max(0, t - doo)
  return t < od || e - p < 2 ? null : <div style={{ position: 'absolute', left: p, top: y - h / 2, width: e - p, height: h, borderRadius: h / 2, background: kol }} />
}

/** jeden milimetr głowicy w powiększeniu: 8 albo 12 punktów; drukarka nie wie, ile ich ma zapalić */
const Lupa: React.FC<{ t: number; a: number; z: number; precz: number; cel: [number, number] }> = ({ t, a, z, precz, cel }) => {
  const we = k(t, a, a + 0.34, OUT)
  const wy = k(t, precz, precz + 0.4, IN)
  if (we <= 0 || wy >= 1) return null
  const [x0, y0, w, h] = [240, 560, 1440, 440]
  const dy = 620 * (1 - we) + 640 * wy
  const rz: [number, number, string][] = [[8, 672, '203 dpi'], [12, 838, '300 dpi']]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      {/* od milimetra na głowicy do powiększenia */}
      <path d={`M${cel[0] - 9} ${cel[1]}L${x0 + 26} ${y0 + dy + 6}M${cel[0] + 9} ${cel[1]}L${x0 + w - 26} ${y0 + dy + 6}`} stroke={TUSZ} strokeWidth={4} fill="none" />
      <rect x={cel[0] - 11} y={cel[1] - 13} width={22} height={26} rx={4} fill="none" stroke={TUSZ} strokeWidth={5} />
      <g transform={`translate(0 ${dy})`}>
        <rect x={x0} y={y0} width={w} height={h} rx={34} fill="#FFFFFF" />
        {rz.map(([n, y, tx], r) => {
          const p = 1040 / n
          const s = Math.min(p * 0.82, 112)
          return (
            <g key={n}>
              <text x={x0 + 44} y={y + 20} fontFamily={FONT} fontSize={60} fontWeight={800} letterSpacing="-0.02em" fill={TUSZ}>{tx}</text>
              {Array.from({ length: n }, (_, i) => {
                const u = k(t, z + 0.18 * r + (i * 0.42) / n, z + 0.18 * r + (i * 0.42) / n + 0.2, SPR)
                const c = x0 + 340 + p * (i + 0.5)
                return u > 0.01 && <rect key={i} x={c - (s * u) / 2} y={y - (s * u) / 2} width={s * u} height={s * u} rx={8} fill="#E3E8EA" stroke={TUSZ} strokeWidth={5} />
              })}
            </g>
          )
        })}
        <path d={`M${x0 + 340} 936V960M${x0 + 1380} 936V960M${x0 + 340} 948H${x0 + 1380}`} stroke={TUSZ} strokeWidth={5} fill="none" />
        <rect x={x0 + 730} y={918} width={260} height={56} fill="#FFFFFF" />
        <text x={x0 + 860} y={962} textAnchor="middle" fontFamily={FONT} fontSize={44} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>1 milimetr</text>
      </g>
    </svg>
  )
}

/** 30 odcinków wokół wyłącznika: każdy to jedna sekunda bez prądu */
const Pierscien: React.FC<{ x: number; y: number; r: number; we: number; ile: number; odl: number }> = ({ x, y, r, we, ile, odl }) => {
  if (we <= 0.01 || odl >= 1) return null
  const R = r * lerp(0.6, 1, we) * (1 + 4.2 * odl)
  const g = r * 0.2 * (1 + 2.4 * odl)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <circle cx={x} cy={y} r={R} fill="none" stroke="#FFFFFF" strokeWidth={g * 1.9 * Math.min(1, we * 1.4)} />
      {Array.from({ length: 30 }, (_, i) => {
        const a = ((i + 0.5) / 30) * 2 * Math.PI - Math.PI / 2
        const p = clamp01(ile - i)
        const [c, s] = [Math.cos(a), Math.sin(a)]
        const pol = g * 0.55 * Math.min(1, we * 1.4)
        return (
          <g key={i} strokeLinecap="round">
            <path d={`M${x + (R - pol) * c} ${y + (R - pol) * s}L${x + (R + pol) * c} ${y + (R + pol) * s}`} stroke="#D3D9DC" strokeWidth={g * 0.3} />
            {p > 0.02 && <path d={`M${x + (R - pol) * c} ${y + (R - pol) * s}L${x + (R - pol + 2 * pol * p) * c} ${y + (R - pol + 2 * pol * p) * s}`} stroke={TUSZ} strokeWidth={g * 0.3} />}
          </g>
        )
      })}
    </svg>
  )
}

/** kółko w kadrze jako obszar warstwy */
const kolo = (x: number, y: number, r: number) => (r <= 1 ? 'M0 0Z' : r > 1120 ? null : `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`)

// ═════════════════════════ film ═════════════════════════

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const Z230 = H.w === 'ZT230'
  const S = (n: number) => B.S(n)
  const { ED, PAN, DP } = kadry200(H)
  const LED = H.LED
  const DB = Z230 ? 13.2 : 12.4
  const lcd = (d: Drukarka, s: Parameters<Drukarka['lcd']>[0]) => Z230 && d.lcd(s)
  /** STATUS miga na czerwono; faza = chwila, w której się zapala */
  const miga = (t: number, faza: number): St[] => [bl(t, faza) > 0.5 ? 'r' : null, null, null, null, null]
  const Y = 15 // wysokość, na której stoi głowica wyjęta z drukarki
  const pustka = (d: Drukarka) => void (d.g.visible = false)
  const wolna = (c: ReturnType<typeof lot>) => ({ ...cien(c), podloga: false, klucz: LEWE })

  // ═════ 1–2. Migająca dioda wysyła odcinki; obudowa odjeżdża, głowica wysuwa się na kablu: dane urywają się na wtyczce ═════
  const FL = T(1, 'czerwono') - 0.02
  const dio = T(1, 'dioda')
  const s3 = S(3)
  const ODL = S(2) - 0.42 // obudowa odjeżdża
  const gl2 = T(2, 'głowicę')
  const W2 = T(2, 'odczytać') - 0.1
  const WYS = T(2, 'jaką') - 0.16 // głowica wysuwa się na kablu
  const k1: Kl[] = [
    { t: 0, az: -20, el: 6, d: 118, cel: [0, 21.6, 0], fov: 28 },
    { t: dio - 0.2, az: -8, el: 5, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: dio + 0.62, az: -10, el: 4, d: DB * 1.12, cel: ED, fov: 28 },
    { t: FL + 0.5, az: -3, el: 4, d: DB, cel: ED, fov: 28 },
    { t: ODL + 0.5, az: 20, el: 7, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: gl2 - 0.06, az: 26, el: 7, d: 104, cel: [0, 21.6, 0], fov: 28 },
    { t: gl2 + 0.66, az: 6, el: 7, d: 44, cel: [2.2, 13.4, 28], fov: 28 },
    { t: s3 + 0.5, az: 0, el: 7, d: 39, cel: [2.4, 13.4, 28], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const w2 = haslo({ tx: 'NIEZNANA', ref: lot((W2 + gl2) / 2, k1, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  const P2: Stan = { poz: [3, 14.6, 30], ry: Math.PI + 0.46, rx: -0.66 }
  const LUZ = { wys: 0.5, skos: 0.21 } // wtyczka przekrzywiona: po stronie danych styki odstają
  const st2 = (t: number): Stan => {
    const u = k(t, WYS, gl2 + 0.5, IOQ)
    const s = miedzy({ poz: DOM, ry: 0, rx: 0 }, P2, u)
    return { ...s, poz: [s.poz[0], s.poz[1] - 1.4 * Math.sin(Math.PI * u), lerp(DOM[2], P2.poz[2], k(u, 0, 0.7, OUT))], ry: P2.ry! * k(u, 0.3, 1, IO) }
  }
  const droga2 = (t: number, s: Stan): V3[] => {
    const u = k(t, WYS, gl2 + 0.5, IOQ)
    const A: V3[] = [[1.3, 13.7, 11.8], [0.4, 14.1, 10.6], [-0.8, 14.6, 9.4], [-1.9, 15.3, 8], [-2.8, 16, 6.6], [-4.4, 16.6, 4.4]]
    const E: V3[] = [naGl(s, [1.0, 1.0, -4.0]), naGl(s, [3.6, 1.1, -5.4]), naGl(s, [7.6, 1.2, -4.6]), [-8.5, 16.4, 26], [-9.5, 17, 15], [-4.4, 16.6, 4.4]]
    return A.map((p, i) => lerp3(p, E[i], u))
  }
  const p1 = (czer: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    const st = miga(t, FL)
    panel(d, st)
    lcd(d, PUSTO)
    d.etykiety({ wystaje: 0.6, druk: 'puste' })
    if (czer) {
      const x = k(t, ODL, ODL + 0.85, (v) => v)
      if (x >= 1) bezObudowy(d)
      else if (x > 0) d.rozloz((q) => (q === 'sciana' ? 0 : 4.2 * k(x, 0, 1, Easing.in(Easing.quad))))
      if (x > 0 && x < 1) d.czesci.tyl.position.x += 130 * k(x, 0, 1, Easing.in(Easing.quad)) // tył obudowy też wyjeżdża poza kadr
      if (x > 0) {
        const s = st2(t)
        postaw(d, 0, s)
        const C = kabel(d, 0, s, droga2(t, s), { ...LUZ, bok: [0.05, 0.36, 0.1], opaski: [0.04, 0.2, 0.4] })
        dane(d, s, C, { s: 15 * t, etapy: [{ kon: 'wtyk', kolK: '#FFFFFF' }], dl: k(t, WYS + 0.1, WYS + 0.4) }) // na czerwonym tle czerwony koniec wyglądałby jak dziura w kablu
      }
    }
    if (!czer) w1(d, c, 1, TUSZ)
    const u2 = czer ? oknoSlowa(t, W2, gl2 - 0.04) : 0
    if (u2 > 0.003) w2(d, c, u2, '#FFFFFF')
    return { kadr: c, ust: (czer ? czerwono : jasno)(cien(c)) }
  }
  B.ujecie({ od: 0, doo: FL + 0.55, poza: p1(false) })
  const pC = p1(true)
  B.ujecie({ od: FL, krag: { p: LED(0), dl: 0.44 }, poza: pC })
  const naDiodzie = (c: ReturnType<typeof lot>) => {
    const [a, b] = [naEkran(c, LED(0)), naEkran(c, LED(1))]
    return { x: a[0], y: a[1], h: Math.max(14, Math.min(24, 0.2 * Math.hypot(b[0] - a[0], b[1] - a[1]))) }
  }
  B.N.push({ od: 0, doo: FL + 0.5, poza: pC, el: (t, c) => <Slad t={t} {...naDiodzie(c)} faza={FL} doo={FL - 0.5} kol={CZERW} /> })
  B.N.push({ od: FL, doo: ODL + 0.4, poza: pC, el: (t, c) => <Slad t={t} {...naDiodzie(c)} faza={FL} od={FL} doo={ODL - 0.3} kol="#FFFFFF" /> })
  B.podpis('STATUS', LED(0), T(1, 'status') - 0.06, FL + 0.18, Z230 ? 430 : 300, Z230 ? -120 : -230, { poza: pC })
  B.napis('miga na czerwono', FL + 0.24, ODL + 0.02)
  B.podpis('głowica', (t) => naGl(st2(t), [-5.4, 0.3, 0.6]), gl2 + 0.36, s3 - 0.16, 170, -270, { poza: pC })
  B.podpis('urwany sygnał', (t) => naGl(st2(t), [1.4, 0.9, -1.4]), T(2, 'odczytać') + 2.5, s3 - 0.16, -250, 250, { poza: pC })
  const trz2 = T(2, 'trzysta')
  const dw2 = T(2, 'dwieście')
  /** wartość, której drukarka nie zna: płytka z przerywanym brzegiem */
  const Nieznana: React.FC<{ x: number; y: number; we: number; wy: number; children: React.ReactNode }> = ({ x, y, we, wy, children }) =>
    we <= 0.01 || wy >= 0.99 ? null : (
      <div style={{ position: 'absolute', left: x, top: y + 260 * wy, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: clamp01(we * 3), background: '#FFFFFF', color: TUSZ, border: `7px dashed ${TUSZ}`, borderRadius: 26, padding: '10px 40px 16px', fontSize: 92, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'nowrap', fontFamily: FONT }}>{children}</div>
    )
  B.N.push({
    od: dw2 - 0.1,
    doo: s3 + 0.3,
    poza: pC,
    el: (t) => {
      const wy = k(t, s3 - 0.26, s3 + 0.04, IN)
      return (
        <>
          <Nieznana x={1170} y={930} we={k(t, dw2 - 0.04, dw2 + 0.22, SPR)} wy={wy}>203 dpi</Nieznana>
          <Nieznana x={1652} y={930} we={k(t, trz2 - 0.04, trz2 + 0.22, SPR)} wy={wy}>300 dpi</Nieznana>
        </>
      )
    },
  })
  B.dz('szum', 0.05, 0.4)
  for (const a of [1, 2, 3]) if (FL - a > 0.05) B.dz('licznik', FL - a, 0.35)
  B.dz('lampka', FL, 1)
  B.dz('uderzenie', FL + 0.06, 1)
  B.dz('szum', ODL + 0.05, 0.7)
  B.dz('uderzenie', W2 + 0.04, 0.9)
  B.dz('wysun', WYS + 0.1, 0.8)
  B.dz('klik', dw2, 0.6)
  B.dz('klik', trz2, 0.6)

  // ═════ 3. Jeden milimetr głowicy: 8 czy 12 punktów; bez odczytu nic się nie drukuje ═════
  const s4 = S(4)
  const ile = T(3, 'ile')
  const zap = T(3, 'zapalić')
  const nied = T(3, 'nie', 2)
  const O3 = s3 - 0.02
  const st3 = (t: number): Stan => ({ poz: [0, Y, 0], ry: Math.PI - 0.2 + 0.12 * Math.sin((t - s3) * 0.8), rx: 1.12 })
  const k3: Kl[] = [
    { t: O3, az: 0, el: 3, d: 27, cel: [0, Y - 0.6, 0], fov: 28 },
    { t: ile - 0.2, az: 0, el: 3, d: 32, cel: [0, Y - 2.8, 0], fov: 28 },
    { t: nied - 0.1, az: 2, el: 3, d: 31.5, cel: [0, Y - 2.8, 0], fov: 28 },
    { t: nied + 0.4, az: 3, el: 3, d: 27, cel: [0, Y - 0.4, 0], fov: 28 },
    { t: s4 + 0.4, az: 7, el: 3, d: 25, cel: [0, Y - 0.4, 0], fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    const c = lot(t, k3)
    pustka(d)
    postaw(d, 0, st3(t))
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  B.ujecie({ od: O3, krag: { p: naGl(P2, GNIAZDO), dl: 0.46 }, poza: p3 })
  const PRE = nied - 0.16
  B.N.push({
    od: ile - 0.6,
    doo: PRE + 0.42,
    poza: p3,
    el: (t, c) => {
      const cel = naEkran(c, naGl(st3(t), [0, -0.05, 1.45])) as [number, number]
      return (
        <>
          {/* odcinki danych dochodzą do powiększenia i urywają się na jego brzegu */}
          {[0, 1, 2].map((i) => {
            const u = 900 * (t - zap + 0.2 - i * 0.26)
            const [a, b] = [Math.min(224, u), Math.min(224, u - 130)]
            return a - b > 2 && a > 0 && <div key={i} style={{ position: 'absolute', left: b, top: 757, width: a - b, height: 26, borderRadius: 13, background: CZERW }} />
          })}
          <Lupa t={t} a={ile - 0.5} z={ile - 0.1} precz={PRE} cel={cel} />
        </>
      )
    },
  })
  B.napis('liczba punktów nieznana', T(3, 'wie') - 0.04, nied - 0.14)
  B.napis('drukarka nie drukuje', nied + 0.02, s4 - 0.1)
  B.dz('uderzenie', O3 + 0.06, 0.5)
  B.dz('wysun', ile - 0.4, 0.6)
  B.dz('marszcz', ile, 0.35)
  B.dz('licznik', zap + 0.05, 0.5)
  B.dz('licznik', zap + 0.31, 0.5)
  B.dz('licznik', zap + 0.57, 0.5)
  B.dz('szum', PRE + 0.1, 0.5)

  // ═════ 4. Wyłączyć, pół minuty, włączyć: 30 odcinków wokół wyłącznika ═════
  const s5 = S(5)
  const O4 = s4 - 0.04
  const WYL = T(4, 'drukarkę') + 0.14
  const CZEK = WYL + 0.2
  const WLA = T(4, 'włącz') - 0.04
  const POWR = WLA + 2.02 // STATUS znów miga
  const W = zlacza(H.w).wlacznik
  const Wg: V3 = [W[0], W[1] + 0.45, W[2]] // miejsce na napis nad pierścieniem
  const kW: Kl[] = [
    { t: O4, az: -146, el: 9, d: 30, cel: W, fov: 28 },
    { t: CZEK, az: -156, el: 7, d: 20.5, cel: Wg, fov: 28 },
    { t: WLA + 0.6, az: -162, el: 6, d: 19.5, cel: Wg, fov: 28 },
  ]
  const p4a: Poza = (d, t) => {
    d.dod.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v) + k(t, WLA - 0.03, WLA + 0.03, (v) => v))
    d.dod.zasilanie(0, null)
    const c = lot(t, kW)
    return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: W }) }
  }
  const st4 = (t: number): St[] => {
    const dt = t - WLA
    return dt < 0.12 ? [null, null, null, null, null] : dt < 1.5 ? ['g', 'y', 'y', 'y', 'y'] : dt < 1.7 ? [null, 'y', 'y', 'y', 'y'] : t < POWR ? [null, null, null, null, null] : miga(t, POWR)
  }
  const O5 = T(5, 'głowicę') - 0.08
  const k4: Kl[] = [
    { t: WLA + 0.1, az: -16, el: 5, d: DP * 1.16, cel: PAN, fov: 28 },
    { t: WLA + 1.2, az: -8, el: 4, d: DP * 0.96, cel: PAN, fov: 28 },
    { t: POWR, az: -4, el: 4, d: DB * 1.06, cel: ED, fov: 28 },
    { t: O5 + 0.5, az: 3, el: 4, d: DB * 0.96, cel: ED, fov: 28 },
  ]
  const p4 = (czer: boolean): Poza => (d, t) => {
    panel(d, st4(t))
    lcd(d, t < WLA + 0.3 ? null : czer ? PUSTO : { logo: true })
    d.etykiety({ wystaje: 0.6, druk: 'puste' })
    const c = lot(t, k4)
    return { kadr: c, ust: (czer ? czerwono : jasno)(cien(c)) }
  }
  B.ujecie({ od: O4, krag: { p: naGl(st3(O4), [0, 0, 0]), dl: 0.46 }, poza: p4a })
  const OTW = WLA + 0.16
  B.ujecie({ od: OTW, sc: (t) => kolo(960, 540, 1300 * k(t, OTW, OTW + 0.5, IOQ)), poza: p4(false) })
  const p4c = p4(true)
  B.ujecie({ od: POWR, krag: { p: LED(0), dl: 0.44 }, poza: p4c })
  B.N.push({
    od: CZEK - 0.2,
    doo: OTW + 0.6,
    poza: p4a,
    el: (t, c) => {
      const [x, y] = naEkran(c, W)
      const ileS = 30 * k(t, CZEK, WLA - 0.06, (v) => v)
      const odl = k(t, OTW - 0.06, OTW + 0.44, IOQ)
      const we = k(t, CZEK - 0.2, CZEK + 0.06, SPR)
      return (
        <>
          <Pierscien x={x} y={y} r={318} we={we} ile={ileS} odl={odl} />
          <Plytka x={x + 610} y={y} we={k(t, CZEK - 0.1, CZEK + 0.16, SPR)} wy={k(t, WLA + 0.06, WLA + 0.2)} rozm={150}>
            <span style={{ fontWeight: 800, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>{Math.round(30 - ileS)} s</span>
          </Plytka>
        </>
      )
    },
  })
  B.napis('pół minuty bez prądu', T(4, 'poczekaj') - 0.06, WLA - 0.02)
  B.N.push({ od: POWR, doo: O5 + 0.5, poza: p4c, el: (t, c) => (t > O5 + 0.02 ? null : <Slad t={t} {...naDiodzie(c)} faza={POWR} od={POWR} kol="#FFFFFF" />) })
  B.napis('STATUS dalej miga', T(5, 'miga') - 0.06, O5 - 0.1)
  B.dz('uderzenie', O4 + 0.06, 0.4)
  B.dz('przelacznik', WYL, 1)
  for (let i = 0; i < 4; i++) B.dz('licznik', CZEK + 0.06 + i * ((WLA - CZEK) / 4), 0.35)
  B.dz('przelacznik', WLA, 1)
  B.dz('szum', OTW + 0.1, 0.5)
  B.dz('prad', WLA + 0.2, 0.4)
  B.dz('lampka', POWR, 1)
  B.dz('uderzenie', POWR + 0.06, 0.8)

  // ═════ 5–6. Zatrzask puszcza głowicę; jedna wtyczka, dwie wiązki: zasilanie i dane; luźny styk urywa dane; zwarcie ═════
  const s6 = S(6)
  const s7 = S(7)
  const zas = T(5, 'zasilanie')
  const dan = T(5, 'dane')
  const luz = T(5, 'luźna')
  const ZWOL = O5 + 0.62 // zatrzask do przodu
  const DZWI = ZWOL + 0.3 // i w górę, poza kadr
  const WYP = s6 + 0.06 // wtyczka wypięta
  const ZW = T(6, 'zwarcie') - 0.02
  const DR5: V3[] = [[-1.0, 1.0, -4.0], [-3.6, 1.1, -5.6], [-7.4, 1.0, -5.2], [-11, 1.4, -3.4], [-16, 2, -1.6], [-28, 3, 0]]
  const st5 = (t: number): Stan => ({ poz: [-2.4, Y, 0], ry: Math.PI - 0.44 - 0.08 * Math.sin((t - O5) * 0.7), rx: -0.72 })
  const PODL = ZW - 0.62 // wtyczka zbliża się do gniazda
  const wys5 = (t: number) => {
    const lu = k(t, luz - 0.16, luz + 0.1, OUT)
    const wy = k(t, WYP, WYP + 0.4, IOQ)
    const po = k(t, PODL, ZW, IN)
    return { wys: LUZ.wys * lu * (1 - wy) + 4.4 * wy * (1 - po) + 0.1 * po, skos: LUZ.skos * lu * (1 - wy) }
  }
  const droga5 = (s: Stan, w: number) => DR5.map((p) => naGl(s, [p[0], p[1], p[2] - Math.max(0, w - LUZ.wys)]))
  const k5: Kl[] = [
    { t: O5, az: 8, el: 7, d: 42, cel: [0, Y + 0.6, 0], fov: 28 },
    { t: DZWI + 0.1, az: 5, el: 7, d: 38, cel: [0.4, Y + 0.6, 0], fov: 28 },
    { t: zas - 0.1, az: 0, el: 7, d: 32, cel: [1, Y - 0.6, 1], fov: 28 },
    { t: luz - 0.3, az: 2, el: 7, d: 30, cel: [1, Y - 0.6, 1], fov: 28 },
    { t: luz + 0.2, az: 4, el: 8, d: 25, cel: [-0.6, Y - 0.6, 1], fov: 28 },
    { t: WYP + 0.4, az: 2, el: 7, d: 37, cel: [0, Y - 0.5, 1], fov: 28 },
    { t: ZW - 0.1, az: 0, el: 7, d: 36, cel: [0, Y - 0.2, 1], fov: 28 },
    { t: ZW + 0.5, az: -1, el: 7, d: 37.5, cel: [0, Y + 2.4, 1], fov: 28 },
    { t: s7 + 0.5, az: -4, el: 7, d: 36.5, cel: [0, Y + 2.4, 1], fov: 28 },
  ]
  const zlw = T(6, 'może') + 0.02
  const w6 = haslo({ tx: 'ZWARCIE', ref: lot((ZW + s7) / 2 + 0.2, k5, { dryf: 0 }), gora: Y + 4.0, szer: 0.66, gl: 12 })
  const p5 = (zol: boolean): Poza => (d, t) => {
    const c = lot(t, k5)
    tylkoPustka(d)
    const s = st5(t)
    postaw(d, 0, s)
    const { wys, skos } = wys5(t)
    const C = kabel(d, 0, s, droga5(s, wys), { wys, skos, bok: [0.05, 0.36, 0.1], opaski: [0.05, 0.24, 0.5] })
    if (t < DZWI + 0.7) zatrzask(d, s, 16 * k(t, DZWI, DZWI + 0.62, IN), 0.9 * k(t, ZWOL, ZWOL + 0.16, IO))
    // styk po stronie danych puszcza: odcinki, które minęły wtyczkę, biegną dalej, następne urywają się na niej
    const zolt = k(t, WYP + 0.1, WYP + 0.5) // drukarka jest włączona: obie wiązki są pod napięciem
    const nap = zol ? 1 - k(t, ZW + 0.02, ZW + 0.2) : 1
    dane(d, s, C, { s: 11 * t, etapy: [{ kon: 'glowa', kolK: ZIEL }, { od: 11 * (luz - 0.08), kon: 'wtyk', kolK: miesz(CZERW, ZOLTE, zolt) }], kol: miesz('#FFFFFF', ZOLTE, zolt), dl: nap })
    dane(d, s, C, { s: 11 * t, etapy: [{ kon: 'wtyk', kolK: ZOLTE }], kol: ZOLTE, wiazka: 0, dl: zolt * nap })
    const u6 = zol ? oknoSlowa(t, zlw, s7 - 0.04) : 0
    if (u6 > 0.003) w6(d, c, u6, TUSZ)
    return { kadr: c, ust: zol ? zalane(ZOLTE, wolna(c)) : jasno(wolna(c)) }
  }
  const p5n = p5(false)
  B.ujecie({ od: O5, krag: { p: LED(0), dl: 0.46 }, poza: p5n })
  const p5z = p5(true)
  B.ujecie({ od: ZW, krag: { p: naGl(st5(ZW), GNIAZDO), dl: 0.44 }, poza: p5z })
  const naWiazce = (n: 0 | 1, u: number) => (t: number): V3 => {
    const s = st5(t)
    const z = n ? 1 : -1
    return krzywa(droga5(s, wys5(t).wys).map((q) => [q[0] + 0.05 * z, q[1] + 0.36 * z, q[2] + 0.1 * z] as V3)).getPointAt(u).toArray() as V3
  }
  B.podpis('zatrzask głowicy', (t) => naGl(st5(t), [0, 2.7, -3.5 + 0.9 * k(t, ZWOL, ZWOL + 0.16, IO)]), O5 + 0.3, DZWI + 0.02, -300, 270, { poza: p5n })
  B.napis('kabel głowicy', T(5, 'kabel') - 0.06, luz - 0.3)
  B.podpis('zasilanie', naWiazce(0, 0.27), zas - 0.05, luz - 0.3, -60, 210, { poza: p5n })
  B.podpis('dane', naWiazce(1, 0.4), dan - 0.05, luz - 0.3, 120, -260, { poza: p5n })
  B.podpis('luźna wtyczka', (t) => naGl(st5(t), [1.6, 0.95, -1.3]), luz + 0.04, s6 - 0.06, -330, 250, { poza: p5n, tlo: CZERW, kol: '#FFFFFF' })
  B.napis('nie przy włączonej drukarce', T(6, 'wpinaj') + 0.04, ZW - 0.06)
  B.podpis('uszkodzona głowica', (t) => naGl(st5(t), [4.6, 0.2, -1.6]), T(6, 'uszkodzić') + 0.12, s7 - 0.12, -40, 270, { poza: p5z })
  B.dz('uderzenie', O5 + 0.06, 0.5)
  B.dz('klik', ZWOL + 0.14, 1)
  B.dz('szum', DZWI + 0.2, 0.6)
  B.dz('klik', zas, 0.6)
  B.dz('klik', dan, 0.6)
  B.dz('wtyczka', luz - 0.02, 0.6)
  B.dz('wysun', WYP + 0.1, 0.7)
  B.dz('napiecie', PODL, 0.5)
  B.dz('prad', ZW, 1)
  B.dz('uderzenie', ZW + 0.05, 1)
  B.dz('uderzenie', zlw + 0.04, 0.8)

  // ═════ 7. Wymiana głowicy: oryginalna i w tej samej wersji; wtyczka wchodzi do końca, dane dobiegają do linii druku ═════
  const s8 = S(8)
  const wym = T(7, 'wymieniał')
  const ory = T(7, 'oryginalna')
  const tej = T(7, 'tej')
  const wer = T(7, 'wersji')
  const MOC = s8 + 0.5
  const O8 = MOC - 0.4
  const OBR = wer + 0.34 // nowa głowica staje na środku, tyłem do kamery
  const WPI = OBR + 0.66 // wtyczka siedzi
  const XG = 8.7
  const FOTO = (x: number, ry: number): Stan => ({ poz: [x, Y, 0], ry: Math.PI + ry, rx: 1.12 })
  const st7s = (t: number): Stan => {
    const s = FOTO(-XG * k(t, wym - 0.1, wym + 0.5, IOQ) - 26 * k(t, OBR - 0.04, OBR + 0.4, IN), -0.28)
    s.ry! += 0.1 * Math.sin((t - s7) * 0.9)
    return s
  }
  const st7n = (t: number): Stan => {
    const a = FOTO(lerp(30, XG, k(t, wym, wym + 0.6, OUT)), 0.28)
    a.ry! += 0.1 * Math.sin((t - wym) * 0.9)
    return miedzy(a, { poz: [-2.4, Y, 0], ry: Math.PI - 0.44, rx: -0.72 }, k(t, OBR, OBR + 0.5, IOQ))
  }
  const k7: Kl[] = [
    { t: s7, az: 0, el: 3, d: 30, cel: [0, Y - 0.8, 0], fov: 28 },
    { t: wym + 0.5, az: 0, el: 3, d: 42, cel: [0, Y - 1.6, 0], fov: 28 },
    { t: OBR - 0.02, az: 2, el: 3, d: 40, cel: [0, Y - 1.6, 0], fov: 28 },
    { t: WPI, az: 0, el: 6, d: 31, cel: [0, Y - 0.4, 1], fov: 28 },
    { t: O8 + 0.5, az: 2, el: 6, d: 29, cel: [-0.6, Y - 0.4, 1], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    const c = lot(t, k7)
    pustka(d)
    if (t < OBR + 0.4) postaw(d, 0, st7s(t))
    const s = st7n(t)
    postaw(d, 1, s)
    if (t > OBR) {
      const w = 15 * (1 - k(t, OBR + 0.02, WPI, Easing.bezier(0.25, 0.1, 0.5, 1)))
      const e: Stan = { poz: [-2.4, Y, 0], ry: Math.PI - 0.44, rx: -0.72 }
      const C = kabel(d, 1, e, DR5.map((p) => naGl(e, [p[0], p[1], p[2] - w])), { wys: w, bok: [0.05, 0.36, 0.1], opaski: [0.05, 0.24, 0.5] })
      // wtyczka jedzie własnym torem, a głowica dopiero obraca się na swoje miejsce
      const mac = (q: Stan) => new THREE.Matrix4().compose(new THREE.Vector3(...q.poz), new THREE.Quaternion().setFromEuler(new THREE.Euler(q.rx ?? 0, q.ry ?? 0, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))
      const { wtyk } = glowice(d).gl[1]
      mac(s).invert().multiply(mac(e)).multiply(new THREE.Matrix4().makeTranslation(...wtyk.position.toArray())).decompose(wtyk.position, wtyk.quaternion, wtyk.scale)
      // odcinki są już na kablu; po wciśnięciu wtyczki pierwszy z nich biegnie do końca
      dane(d, e, C, { s: 24 * t, etapy: [{ kon: 'wtyk', kolK: '#FFFFFF' }, { od: 24 * WPI, kon: 'glowa', kolK: ZIEL }] })
    }
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  B.ujecie({ od: s7 - 0.02, krag: { p: naGl(st5(s7), [0, 0, 0]), dl: 0.46 }, poza: p7 })
  B.N.push({
    od: wym,
    doo: OBR + 0.3,
    poza: p7,
    el: (t, c) => {
      const [a, b] = [st7s(t), st7n(t)].map((s) => naEkran(c, s.poz))
      const wy = k(t, OBR - 0.16, OBR + 0.02, IN)
      const [x0, x1] = [a[0] + 200, b[0] - 200]
      const s = 1150 * (t - tej + 0.06)
      return (
        <>
          <Plytka x={a[0]} y={a[1] + 180} we={k(t, wym + 0.3, wym + 0.56, SPR)} wy={wy}>poprzednia</Plytka>
          <Plytka x={b[0]} y={b[1] + 180} we={k(t, wym + 0.5, wym + 0.76, SPR)} wy={wy}>nowa</Plytka>
          {t < OBR - 0.1 &&
            Array.from({ length: 12 }, (_, i) => {
              const p = Math.min(x1, x0 + s - i * 92)
              const q = Math.max(x0, x0 + s - i * 92 - 50)
              return p - q > 3 && q < x1 && <div key={i} style={{ position: 'absolute', left: q, top: 853, width: p - q, height: 22, borderRadius: 11, background: ZIEL }} />
            })}
          <Plytka x={a[0]} y={864} we={k(t, tej - 0.12, tej + 0.14, SPR)} wy={wy} rozm={84}>203 dpi</Plytka>
          <Plytka x={b[0]} y={864} we={k(t, wer - 0.02, wer + 0.24, SPR)} wy={wy} rozm={84}>203 dpi</Plytka>
        </>
      )
    },
  })
  B.podpis('oryginalna głowica Zebry', (t) => naGl(st7n(t), [0, -0.3, -1.6]), ory - 0.05, OBR - 0.16, 0, -240, { poza: p7, tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('uderzenie', s7 + 0.04, 0.4)
  B.dz('wysun', wym + 0.15, 0.8)
  B.dz('klik', ory, 0.6)
  B.dz('licznik', tej, 0.5)
  B.dz('klik', wer, 0.7)
  B.dz('szum', OBR + 0.1, 0.5)
  B.dz('wtyczka', WPI, 1)

  // ═════ 8. STATUS świeci na zielono i nie miga: linia z diody jest ciągła; GOTOWE ═════
  const s9 = S(9)
  const got = T(8, 'gotowe')
  const ODJ = T(8, 'miga') + 0.06
  const WG = Math.max(ODJ + 0.5, got - 0.12)
  const L9 = s9 + 0.3 // dioda znów miga
  const USZ = T(9, 'uszkodzony') - 0.08
  const k8: Kl[] = [
    { t: O8, az: -14, el: 5, d: DB * 1.6, cel: ED, fov: 28 },
    { t: MOC + 0.3, az: -8, el: 4, d: DB * 1.06, cel: ED, fov: 28 },
    { t: ODJ, az: 0, el: 4, d: DB, cel: ED, fov: 28 },
    { t: WG, az: 20, el: 7, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: s9, az: 25, el: 7, d: 105, cel: [0, 21.6, 0], fov: 28 },
    { t: L9 + 0.1, az: 20, el: 6, d: 92, cel: [-1.5, 21, 0], fov: 28 },
    { t: USZ, az: -4, el: 4, d: DB * 1.2, cel: ED, fov: 28 },
    { t: USZ + 0.6, az: -2, el: 4, d: DB * 1.14, cel: ED, fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot((WG + s9) / 2, k8, { dryf: 0 }), gora: GORA200, szer: 0.7 })
  const p8 = (kol: string | null): Poza => (d, t) => {
    const c = lot(t, k8)
    panel(d, kol === ZIEL ? GOTOWA : kol ? miga(t, L9) : miga(t, MOC - 0.9))
    lcd(d, kol === ZIEL ? RDY : PUSTO)
    const p = bieg(t, ODJ, L9, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(14, 0.6 + p), druk: p > 0 ? 'druk' : 'puste', ugiecie: 0.85 })
    const u8 = kol === ZIEL ? oknoSlowa(t, WG, s9 + 0.14) : 0
    if (u8 > 0.003) w8(d, c, u8, '#FFFFFF')
    return { kadr: c, ust: kol ? (kol === CZERW ? czerwono(cien(c)) : zalane(kol, cien(c))) : jasno(cien(c)) }
  }
  const pG = p8(ZIEL)
  const pR = p8(CZERW)
  B.ujecie({ od: O8, krag: { p: naGl(st7n(O8), [0, 0.5, 0]), dl: 0.4 }, poza: p8(null) })
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.44 }, poza: pG })
  B.ujecie({ od: L9, krag: { p: LED(0), dl: 0.44 }, poza: pR })
  B.N.push({ od: MOC, doo: L9 + 0.4, poza: pG, el: (t, c) => <Ciagla t={t} {...naDiodzie(c)} od={MOC + 0.04} doo={L9 - 0.02} kol="#FFFFFF" /> })
  B.N.push({ od: L9, doo: USZ + 0.3, poza: pR, el: (t, c) => (t > USZ + 0.02 ? null : <Slad t={t} {...naDiodzie(c)} faza={L9} od={L9} kol="#FFFFFF" />) })
  B.napis('zielony STATUS świeci, nie miga', T(8, 'zielono') - 0.06, ODJ + 0.02)
  B.dz('uderzenie', O8 + 0.05, 0.4)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('uderzenie', WG + 0.04, 0.9)
  B.dz('druk', ODJ, 0.4, { dl: L9 - ODJ })

  // ═════ 9. Dalej miga: kabel, głowica albo płyta główna; serwis ═════
  const kb = T(9, 'kabel')
  const gl9 = T(9, 'głowica')
  const pl = T(9, 'płyta')
  const zgl = T(9, 'zgłoś')
  const st9 = (t: number): Stan => ({ poz: [-5.4, Y, 0], ry: Math.PI - 0.44 - 0.06 * Math.sin((t - USZ) * 0.8), rx: -0.72 })
  const DR9: V3[] = [[-1.0, 1.0, -4.0], [-3.4, 1.0, -5.4], [-6.6, 0.9, -5.4], [-10, 1.2, -4.4], [-13, 1.6, -3.4], [-16.6, 1.9, -2.4]]
  const k9: Kl[] = [
    { t: USZ, az: 3, el: 7, d: 44, cel: [3.6, Y - 0.6, 1], fov: 28 },
    { t: zgl + 0.5, az: -2, el: 7, d: 41.5, cel: [3.6, Y - 0.6, 1], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    const c = lot(t, k9)
    pustka(d)
    const s = st9(t)
    postaw(d, 0, s)
    const C = kabel(d, 0, s, DR9.map((p) => naGl(s, p)), { bok: [0.05, 0.36, 0.1], opaski: [0.06, 0.3, 0.6] })
    // miejsce, w którym dane się urywają: w kablu, na głowicy, zaraz za płytą główną
    const q = naGl(s, DR9[5])
    plytaGlowna(d, [q[0] - 0.4, q[1], q[2] + 0.9], 0, k(t, pl - 0.04, pl + 0.2))
    dane(d, s, C, { s: 10 * t, etapy: [{ kon: 7.4, kolK: CZERW }, { od: 10 * (gl9 - 0.35), kon: 'wtyk', kolK: CZERW }, { od: 10 * (pl - 0.2), kon: 13.2, kolK: CZERW }] })
    return { kadr: c, ust: jasno(wolna(c)) }
  }
  B.ujecie({ od: USZ, krag: { p: LED(0), dl: 0.46 }, poza: p9 })
  const naK9 = (t: number): V3 => krzywa(DR9.map((p) => { const q = naGl(st9(t), p); return [q[0] + 0.05, q[1] + 0.36, q[2] + 0.1] as V3 })).getPointAt(0.42).toArray() as V3
  B.podpis('kabel', naK9, kb - 0.05, zgl - 0.14, 40, 230, { poza: p9, tlo: CZERW, kol: '#FFFFFF' })
  B.podpis('głowica', (t) => naGl(st9(t), [1.6, 0.3, 1.0]), gl9 - 0.05, zgl - 0.14, -60, -190, { poza: p9, tlo: CZERW, kol: '#FFFFFF' })
  B.napis('sprawdzenie w serwisie', T(9, 'główna') + 0.1, zgl - 0.12)
  B.dz('lampka', L9, 1)
  B.dz('uderzenie', L9 + 0.06, 0.9)
  B.dz('uderzenie', USZ + 0.06, 0.4)
  B.dz('klik', kb, 0.7)
  B.dz('klik', gl9, 0.7)
  B.dz('klik', pl, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: naGl(st9(zgl), [0, 0, 0]) })
  return q
}

export const Zt220NieRozpoznajeGlowicy = utworzFilm('ZT220', film)
export const Zt230NieRozpoznajeGlowicy = utworzFilm('ZT230', film)
