import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { WN } from '../zd220/wnetrze'
import { LIN_T } from './etykiety'
import type { DrukarkaFilm } from './film'
import { Blysk } from './kableNakladki'
import { samBlat } from './zblizenie'
import type { Poza } from './Zasoby'
import { WOZ } from '../zd220/wnetrze'
import { ZIEL, ZOLTE, Zakaz, bry, haslo, kl, miesz, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'

// Po wymianie głowicy drukarka świeci na czerwono: trzy czerwone (głowica nieoryginalna) albo miga sama pierwsza (nieznana rozdzielczość).
// Motyw: odczyt. Pionowa listwa przejeżdża przez kadr i czyta głowicę: na obcej głowicy drukarka ją odpycha, przy złym styku listwa zacina się
// w połowie i cofa, po wciśnięciu wtyczek dochodzi do końca. Ta sama listwa zmienia sceny, a zalania rosną z diody w obie strony.
// Tył głowicy, dwie wtyczki i przewody zbudowane według zdjęć z instrukcji ZD620/ZD420 („Replacing the Printhead”), uproszczone.

type P2 = [number, number]
/** ujęcie bez czasu: dopisywane do kl() */
type Kam = Partial<Omit<Kl, 't'>> & { dm?: number }
const NIC = 'M0 0Z'
const SVG: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>

// ───────────────────────── głowica w drukarce: obrót prawego końca ─────────────────────────

const czesci = (d: DrukarkaFilm): THREE.Object3D[] => {
  const r = d.typ === 't' ? d.w.wozek!.children[0] : d.klapaW
  const i = r.children.findIndex((m) => (m as THREE.Mesh).material === d.w.glowicaM[0])
  return r.children.slice(i, i + (d.typ === 't' ? 6 : 30))
}
const RW = 6.4
/** lewy i prawy koniec głowicy w układzie klapy „d” (zamkniętej) albo wózka „t” */
const KONCE = (typ: 'd' | 't'): [V3, V3] => {
  const { Z } = bry(typ)
  if (typ === 't') return [[-6.5, LIN_T[1] / 10 - 0.35, Z(LIN_T[0] + 3)], [6.2, LIN_T[1] / 10 - 0.35, Z(LIN_T[0] - 0.4)]]
  const y = (WN.d.wal[1] + RW + 0.35) / 10
  return [[-6.0, y + 0.35, Z(24)], [6.0, y, Z(24)]]
}
/** obrót o kąt a (prawy koniec wychodzi z drukarki) i ugięcie u w cm (w głąb) */
const przeloz = (typ: 'd' | 't', p: V3, a: number, u: number): V3 => {
  const [o] = KONCE(typ)
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const q: V3 = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]
  return typ === 't' ? [o[0] + q[0] * c - q[2] * s, p[1], o[2] + q[0] * s + q[2] * c - u] : [o[0] + q[0] * c + q[1] * s, o[1] - q[0] * s + q[1] * c + u, p[2]]
}
type Dom = { m: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion }
const DOMY = new WeakMap<DrukarkaFilm, Dom[]>()
const domy = (d: DrukarkaFilm): Dom[] => {
  let L = DOMY.get(d)
  if (!L) {
    L = czesci(d).map((m) => ({ m, p: m.position.clone(), q: m.quaternion.clone() }))
    const zap = L
    DOMY.set(d, zap)
    d.poZeruj.push(() => zap.forEach(({ m, p, q }) => { m.position.copy(p); m.quaternion.copy(q); m.visible = true }))
  }
  return L
}
/** ustawia głowicę w drukarce; null = nie ma jej w gnieździe */
const wGniezdzie = (d: DrukarkaFilm, a: number | null, u = 0) => {
  const L = domy(d)
  const ob = new THREE.Quaternion().setFromAxisAngle(d.typ === 't' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1), -(a ?? 0))
  for (const { m, p, q } of L) {
    m.visible = a !== null
    m.position.set(...przeloz(d.typ, [p.x, p.y, p.z], a ?? 0, u))
    m.quaternion.copy(q).premultiply(ob)
  }
}

// ───────────────────────── głowica wyjęta: od strony linii grzejnej i od tyłu z wtyczkami ─────────────────────────

const PRZOD = new WeakMap<DrukarkaFilm, THREE.Group[]>()
/** głowica nr i wyjęta z drukarki, linią grzejną do góry i płytką do kamery; p = środek linii grzejnej */
const przod = (d: DrukarkaFilm, i: number, p: V3, o: { ry?: number; rz?: number; rx?: number } = {}) => {
  let L = PRZOD.get(d)
  if (!L) {
    const { Z } = d.b
    const S: V3 = d.typ === 't' ? [0, LIN_T[1] / 10, Z(LIN_T[0])] : [0, (WN.d.wal[1] + RW + 0.35) / 10, Z(WN.d.wal[0])]
    L = [0, 1].map(() => {
      const g = new THREE.Group()
      const ob = new THREE.Group()
      const sr = new THREE.Group()
      sr.position.set(-S[0], -S[1], -S[2])
      for (const q of domy(d)) { const m = q.m.clone(); m.position.copy(q.p); m.quaternion.copy(q.q); m.visible = true; sr.add(m) }
      ob.rotation.x = (d.typ === 't' ? (WOZ.kat * Math.PI) / 180 : 0) - Math.PI / 2
      ob.add(sr)
      g.add(ob)
      g.visible = false
      d.g.add(g)
      return g
    })
    const zap = L
    PRZOD.set(d, zap)
    d.poZeruj.push(() => zap.forEach((g) => (g.visible = false)))
  }
  const g = L[i]
  g.visible = true
  g.position.set(...p)
  g.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')
}

const SR: V3 = [0, 14, 0] // środek głowicy na pustym tle
const XW = 4.15 // wtyczki: ± od środka
const YG0 = 1.1 // górny brzeg głowicy nad środkiem
const PLY: V3 = [0, 25.6, -2.2] // płyta główna (plansza)
type Tyl = { g: THREE.Group; wt: THREE.Group[]; mW: THREE.MeshPhysicalMaterial; mC: THREE.MeshPhysicalMaterial; mP: THREE.MeshBasicMaterial[] }
const TYL = new WeakMap<DrukarkaFilm, Tyl>()
const mat = (color: string, roughness = 0.5, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.2, clearcoatRoughness: 0.35, ...o })
/** tył głowicy z dwiema wtyczkami; wt = [lewa, prawa]: ile cm wtyczka wystaje i przechył; cz = [głowica, przewody, płyta] 0..1 na czerwono */
const tyl = (d: DrukarkaFilm, o: { p?: V3; ry?: number; rx?: number; wt?: [P2, P2]; cz?: V3; plyta?: boolean } = {}) => {
  let T = TYL.get(d)
  if (!T) {
    const g = new THREE.Group()
    const dod = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3, r: THREE.Object3D = g) => {
      const s = new THREE.Mesh(geo, m)
      s.castShadow = s.receiveShadow = true
      s.position.set(...p)
      r.add(s)
      return s
    }
    const mC = mat('#34393F', 0.42)
    const ciem = mat('#1B1E22', 0.5)
    const stal = mat('#C9CED2', 0.28, { metalness: 0.9 })
    const zlote = mat('#E0A53C', 0.3, { metalness: 0.8 })
    // korpus, dolna listwa z linią grzejną, uszy, wycięcie pośrodku
    dod(new RoundedBoxGeometry(12.9, 2.0, 1.1, 4, 0.12), mC, [0, 0, 0])
    dod(new RoundedBoxGeometry(12.5, 0.42, 0.72, 3, 0.05), stal, [0, -1.12, -0.05])
    for (const x of [-6.65, 6.65]) dod(new RoundedBoxGeometry(0.4, 1.3, 0.8, 3, 0.08), ciem, [x, -0.1, 0])
    dod(new RoundedBoxGeometry(0.62, 1.2, 0.3, 3, 0.06), ciem, [0, 0.2, 0.46])
    dod(new RoundedBoxGeometry(5.0, 0.16, 0.2, 2, 0.04), mC, [0, 0.62, 0.6])
    for (const x of [-1.9, 1.9]) {
      const s = dod(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 36), stal, [x, -0.12, 0.6])
      s.rotation.x = Math.PI / 2
      for (const r of [0, Math.PI / 2]) dod(new THREE.BoxGeometry(0.5, 0.09, 0.02), ciem, [x, -0.12, 0.685]).rotation.z = r + 0.5
    }
    // gniazda: czarna wnęka i złote styki
    for (const x of [-XW, XW]) {
      dod(new RoundedBoxGeometry(3.05, 0.5, 0.78, 3, 0.05), ciem, [x, 0.9, 0.06])
      for (let i = 0; i < 12; i++) dod(new THREE.BoxGeometry(0.09, 0.42, 0.09), zlote, [x - 1.21 + i * 0.22, 1.24, 0.06])
    }
    const mB = mat('#8C5426', 0.5)
    const mB2 = mat('#6E3F1B', 0.52)
    const mW = mat('#23272B', 0.5)
    const wt = [-1, 1].map((zn) => {
      const q = new THREE.Group()
      // wtyczka: brązowa kostka z kluczem, przewody zbiegają się i idą do góry
      dod(new RoundedBoxGeometry(2.8, 0.86, 0.62, 3, 0.06), mB, [0, 0.43, 0], q)
      dod(new RoundedBoxGeometry(0.34, 0.62, 0.14, 2, 0.03), mB2, [-zn * 0.9, 0.36, 0.34], q)
      dod(new RoundedBoxGeometry(2.8, 0.1, 0.66, 2, 0.03), mB2, [0, 0.8, 0], q)
      for (let i = 0; i < 9; i++) {
        const x = -1.12 + i * 0.28
        const [f, h] = [0.16 * Math.sin(i * 2.4), 0.16 * Math.cos(i * 1.9)]
        const P: V3[] = [[x, 0.8, 0], [x * 0.96, 1.5, h * 0.5], [x * 0.52 + f, 3.3, -0.3 + h], [x * 0.34 - f * 0.4 - zn * 0.35, 5.6, -1 - h], [x * 0.42 - zn * 0.75, 8.2, -1.8], [x * 0.5 - zn * 0.9, 11, -2.2]]
        dod(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), 60, 0.105, 10), mW, [0, 0, 0], q)
      }
      g.add(q)
      return q
    })
    // płyta główna: nie pokazujemy prawdziwej, tylko planszę, do której dochodzą przewody
    const mP = [TUSZ, CZERW].map((kol, i) => {
      const kan = plotno(1500, 440)
      const c = kan.getContext('2d')!
      c.fillStyle = '#FFFFFF'
      c.strokeStyle = kol
      c.lineWidth = 22
      c.beginPath()
      c.roundRect(14, 14, 1472, 412, 64)
      c.fill()
      c.stroke()
      c.fillStyle = kol
      c.textAlign = 'center'
      c.font = `800 200px ${FONT}`
      c.letterSpacing = '-6px'
      c.fillText('płyta główna', 750, 288)
      const m = new THREE.MeshBasicMaterial({ map: tekstura(kan), transparent: true, toneMapped: false })
      const s = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 3.87), m)
      s.position.set(PLY[0] - SR[0], PLY[1] - SR[1] + 1.2, PLY[2] + 0.3 + 0.02 * i)
      s.renderOrder = 5 + i
      g.add(s)
      return m
    })
    d.g.add(g)
    T = { g, wt, mW, mC, mP }
    TYL.set(d, T)
    d.poZeruj.push(() => void (g.visible = false))
  }
  const { p = SR, ry = 0, rx = 0, wt = [[0, 0], [0, 0]], cz = [0, 0, 0], plyta = false } = o
  T.g.visible = true
  T.g.position.set(...p)
  T.g.rotation.set(rx, ry, 0, 'YXZ')
  T.wt.forEach((q, i) => {
    q.position.set((i ? 1 : -1) * XW, YG0 - 0.42 + wt[i][0], 0.06)
    q.rotation.z = wt[i][1]
  })
  T.mC.color.set(miesz('#34393F', '#C8201A', cz[0]))
  T.mW.color.set(miesz('#23272B', '#D3201C', cz[1]))
  T.mP.forEach((m, i) => { m.visible = plyta; m.opacity = i ? cz[2] : 1 })
}
/** punkt na tyle głowicy w świecie (bez obrotu) */
const naTyle = (x: number, y: number, z = 0.6): V3 => [SR[0] + x, SR[1] + y, SR[2] + z]

// ───────────────────────── wałek czarny i szary ─────────────────────────

const WALY = new WeakMap<DrukarkaFilm, { m: THREE.Mesh; cz: THREE.Material; sz: THREE.Material }>()
const walek = (d: DrukarkaFilm, szary: boolean) => {
  let W = WALY.get(d)
  if (!W) {
    let m: THREE.Mesh | null = null
    d.w.wal.traverse((q) => {
      const x = q as THREE.Mesh
      const c = (x.material as THREE.MeshPhysicalMaterial | undefined)?.color
      if (x.isMesh && c && c.getHexString() === '0c0d0e' && !m) m = x
    })
    if (!m) throw new Error('NieRozpoznajeGlowicy: nie ma gumy wałka w modelu')
    const cz = (m as THREE.Mesh).material as THREE.Material
    const sz = (cz as THREE.MeshPhysicalMaterial).clone()
    sz.color.set('#737C82')
    W = { m, cz, sz }
    const q = W
    WALY.set(d, q)
    d.poZeruj.push(() => void (q.m.material = q.cz))
  }
  W.m.material = szary ? W.sz : W.cz
}

// ───────────────────────── nakładki ─────────────────────────

/** liczba w kole nad diodą */
const Cyfra: React.FC<{ t: number; a: number; doo: number; x: number; y: number; n: number }> = ({ t, a, doo, x, y, n }) => {
  const we = k(t, a, a + 0.26, SPR)
  return we <= 0.01 ? null : (
    <div style={{ position: 'absolute', left: x - 74, top: y - 74, width: 148, height: 148, borderRadius: 74, background: CZERW, color: '#FFFFFF', border: '8px solid #FFFFFF', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontSize: 92, fontWeight: 800, transform: `scale(${lerp(0.4, 1, we) * (1 - k(t, doo - 0.2, doo, IN))})`, opacity: clamp01(we * 4) }}>{n}</div>
  )
}
/** jeden milimetr linii grzejnej: n punktów; płytka z przerywanym brzegiem = nieznane, z pełnym = odczytane */
const Punkty: React.FC<{ x: number; y: number; n: number; tx: string; we: number; wy: number; kol: string; pelny?: boolean; t: number; a: number }> = ({ x, y, n, tx, we, wy, kol, pelny, t, a }) => {
  if (we <= 0.01 || wy >= 0.99) return null
  const [w, h] = [780, 250]
  const p = 700 / n
  const s = p * 0.76
  return (
    <SVG>
      <g transform={`translate(${x} ${y + 420 * wy}) scale(${lerp(0.8, 1, we)})`} opacity={clamp01(we * 4)}>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={34} fill="#FFFFFF" stroke={kol} strokeWidth={9} strokeDasharray={pelny ? undefined : '30 19'} />
        <text x={0} y={-22} textAnchor="middle" fontFamily={FONT} fontSize={92} fontWeight={800} letterSpacing="-0.03em" fill={TUSZ}>{tx}</text>
        {Array.from({ length: n }, (_, i) => {
          const u = k(t, a + 0.1 + (i * 0.3) / n, a + 0.28 + (i * 0.3) / n, SPR)
          return u > 0.01 && <rect key={i} x={-350 + p * (i + 0.5) - (s * u) / 2} y={62 - (s * u) / 2} width={s * u} height={s * u} rx={7} fill={kol} />
        })}
      </g>
    </SVG>
  )
}
/** wyładowanie między wtyczką a gniazdem: płaski łamany kształt */
const Iskra: React.FC<{ x: number; y: number; t: number; a: number; doo: number; sk?: number }> = ({ x, y, t, a, doo, sk = 1 }) => {
  const u = k(t, a, a + 0.12, OUT) * (1 - k(t, doo - 0.22, doo, IN))
  if (u <= 0.01) return null
  const f = Math.floor((t - a) * 14) % 3
  const s = sk * u * [1, 1.14, 0.94][f]
  return (
    <SVG>
      <path transform={`translate(${x} ${y}) rotate(${[0, 16, -13][f]}) scale(${s})`} d="M-18 -190L70 -190L22 -58L104 -58L-46 190L-8 22L-92 22Z" fill={ZOLTE} stroke="#FFFFFF" strokeWidth={14} strokeLinejoin="round" />
    </SVG>
  )
}
/** strzałka na ekranie z a do b (grot w b) */
const Pcha: React.FC<{ a: P2; b: P2; w?: number; kol?: string; o?: number }> = ({ a, b, w = 54, kol = ZOLTE, o = 1 }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (o <= 0.01 || L < 6) return null
  const [ux, uy] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]
  const g = Math.min(L * 0.6, w * 1.2)
  const P = ([[0, -0.5], [L - g, -0.5], [L - g, -1.15], [L, 0], [L - g, 1.15], [L - g, 0.5], [0, 0.5]] as P2[]).map(([l, s]) => `${(a[0] + ux * l - uy * s * w).toFixed(1)} ${(a[1] + uy * l + ux * s * w).toFixed(1)}`)
  return <SVG o={o}><path d={`M${P.join('L')}Z`} fill={kol} stroke="#FFFFFF" strokeWidth={10} strokeLinejoin="round" style={{ paintOrder: 'stroke' }} /></SVG>
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, YG } = H
  const [, PRA] = KONCE(H.typ)
  /** koniec głowicy w świecie przy otwartej pokrywie */
  const swiatGl = (p: V3, a = 0, u = 0): V3 => { const q = przeloz(H.typ, p, a, u); return H.t ? q : H.naKlapie(q) }
  const jasne = (c: Kadr) => swiatlo(c)
  /** pusta scena: bez drukarki i bez podłogi */
  const pusta = (c: Kadr, kol = TLO) => ({ ...(kol === TLO ? swiatlo(c) : zalane(kol, c)), podloga: false, klucz: LEWE })
  /** drukarka otwarta, bez etykiet i taśmy (przy wymianie głowicy wyjmuje się jedno i drugie) */
  const oprozniona = (d: DrukarkaFilm) => { d.etykiety(null); d.barwiaca(null) }
  /** zamknięta z nową rolką: dopiero na końcu; wcześniej szczelina pusta, żeby brzeg etykiety nie znikał przy otwieraniu */
  const zam = (d: DrukarkaFilm) => d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })

  /** listwa odczytu przejeżdża przez kadr od lewej i odsłania następną scenę */
  const listwa = (a: number, dl = 0.42, kol = TUSZ) => {
    const x = (t: number) => lerp(-40, 1960, k(t, a, a + dl, IO))
    B.N.push({ od: a, doo: a + dl, el: (t) => <div style={{ position: 'absolute', left: x(t) - 15, top: 0, width: 30, height: 1080, background: kol }} /> })
    B.dz('szum', a + 0.02, 0.45)
    return (t: number) => (t <= a ? NIC : t >= a + dl ? null : `M-10 -10H${x(t).toFixed(1)}V1090H-10Z`)
  }
  /** zalanie: z diody rośnie kreska na wysokość kadru i rozchodzi się w obie strony */
  const zDiody = (a: number, dl: number, kadr: (t: number) => Kadr, p: V3, kol: string) => {
    const sc = (t: number) => {
      if (t <= a) return NIC
      if (t >= a + dl) return null
      const [px, py0] = naEkran(kadr(a), p)
      const py = Math.max(0, Math.min(1080, py0))
      const v = k(t, a, a + dl * 0.4, OUT)
      const u = k(t, a + dl * 0.16, a + dl, IO)
      const [x0, x1] = [lerp(px - 17, -30, u), lerp(px + 17, 1950, u)]
      return `M${x0.toFixed(1)} ${lerp(py - 17, -20, v).toFixed(1)}H${x1.toFixed(1)}V${lerp(py + 17, 1100, v).toFixed(1)}H${x0.toFixed(1)}Z`
    }
    B.N.push({ od: a, doo: a + dl * 0.7, el: (t) => <SVG o={1 - k(t, a + dl * 0.36, a + dl * 0.68)}><path d={sc(t) ?? NIC} fill={kol} /></SVG> })
    return sc
  }
  /** rząd diod niżej w kadrze, napis stoi u góry */
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.95 : 0.75)]
  const DM = H.z620 ? 1.24 : 1.0

  // ═════ 1. Nowa głowica wskakuje na miejsce, pokrywa opada, pierwsza dioda świeci na czerwono; czerwone zalanie ═════
  const nz = nazwaNaStart(B, T(1, 'świeci') - 0.2)
  const OTW = nz.N + 0.12
  const WSK = T(1, 'głowicy') + 0.12 // głowica zaskakuje
  const L1 = T(1, 'świeci') - 0.12
  const FL = T(1, 'czerwono') - 0.02
  const s2 = S(2)
  const KG: Kam = H.t ? { az: -16, el: 10, dm: 1.36 } : { az: -14, dm: 1.3 }
  const k1: Kl[] = [
    ...nz.kad,
    kl(OTW + 0.62, K.otwarta, H.t ? { az: -26, dm: 0.98 } : { az: -26, dm: 1.18, cel: [K.otwarta.cel[0], K.otwarta.cel[1] + 3, K.otwarta.cel[2]] }), // klapa z głowicą pod napisem
    kl(WSK - 0.3, K.glowica, { ...KG }),
    kl(L1 + 0.5, K.glowica, { ...KG, az: (KG.az ?? 0) + 5, dm: (KG.dm ?? 1) * 0.94 }),
  ]
  B.ujecie({
    od: 0,
    doo: L1 + 0.5,
    poza: (d, t) => {
      const c = lot(t, k1, { dryf: 0 })
      stan(d, H, 'zgaszona', t)
      oprozniona(d)
      otworzKlape(d, t, OTW, OTW + 0.66)
      wGniezdzie(d, 0.34 * (1 - k(t, WSK - 0.34, WSK, IN)))
      nz.rys(d, c, t)
      return { kadr: c, ust: jasne(c) }
    },
  })
  const k1d: Kl[] = [
    kl(L1, K.diody, { az: -9, dm: DM * 1.18, cel: DIO }),
    kl(FL, K.diody, { dm: DM * 1.02, cel: DIO }),
    kl(FL + 0.6, K.diody, { dm: DM * 0.96, cel: DIO }),
  ]
  const kd1 = (t: number) => lot(t, k1d, { dryf: 0 })
  B.ujecie({ od: L1, doo: FL + 0.6, sc: listwa(L1), poza: (d, t) => { const c = kd1(t); stan(d, H, 'obca', t, { z: 'zgaszona', x: k(t, FL - 0.06, FL) }); oprozniona(d); return { kadr: c, ust: jasne(c) } } })
  const k1c: Kl[] = [
    kl(FL, K.przod, { az: 4, el: 15, dm: 1.2, cel: [0, YG * 1.9, 0] }),
    kl(FL + 0.86, K.przod, { az: -8, el: 13, dm: 1.02, cel: [0, YG * 0.52, 2] }),
    kl(s2 + 0.4, K.przod, { az: -5, el: 13, dm: 0.97, cel: [0, YG * 0.52, 2] }),
  ]
  B.ujecie({ od: FL, doo: s2 + 0.5, sc: zDiody(FL, 0.5, kd1, H.LED, CZERW), poza: (d, t) => { const c = lot(t, k1c, { dryf: 0 }); stan(d, H, 'obca', t); oprozniona(d); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('nowa głowica', T(1, 'wymianie') + 0.02, L1 + 0.04, { y: 930 })
  B.napis('drukarka nie drukuje', T(1, 'nie') - 0.02, s2 + 0.06)
  B.dz('pokrywa', OTW + 0.1, 0.7)
  B.dz('szum', OTW + 0.3, 0.4)
  B.dz('klik', WSK, 1)
  B.dz('lampka', FL - 0.02, 1)
  B.dz('uderzenie', FL + 0.16, 1)

  // ═════ 2. Trzy czerwone: 1, 2, 3; głowica nieoryginalna, drukarka ją odpycha ═════
  const C = [T(2, 'świecą') + 0.02, T(2, 'trzy') - 0.02, T(2, 'czerwone') + 0.1]
  const F2 = T(2, 'głowica') - 0.08
  const NIE2 = T(2, 'nie') - 0.02
  const KL2 = T(2, 'drukarka') - 0.16
  const ODB = T(2, 'nie', 2) + 0.02 // głowica odbija się od gniazda
  const s3 = S(3)
  const k2: Kl[] = [
    kl(s2, K.diody, { az: -9, dm: DM * 1.14, cel: DIO }),
    kl(C[0], K.diody, { dm: DM * 1.0, cel: DIO }),
    kl(F2 + 0.5, K.diody, { dm: DM * 0.92, cel: DIO }),
  ]
  const kd2 = (t: number) => lot(t, k2, { dryf: 0 })
  const p2: Poza = (d, t) => { const c = kd2(t); stan(d, H, 'obca', t); oprozniona(d); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: s2, doo: F2 + 0.6, sc: listwa(s2, 0.42, '#FFFFFF'), poza: p2 })
  B.N.push({
    od: C[0] - 0.02,
    doo: F2 + 0.3,
    poza: p2,
    el: (t, c) => (
      <>
        {([H.LEDY.status, H.LEDY.pause, H.LEDY.data] as V3[]).map((p, i) => { const [x, y] = naEkran(c, p); return <Cyfra key={i} t={t} a={C[i]} doo={F2 + 0.24} x={x} y={y - 225} n={i + 1} /> })}
      </>
    ),
  })
  B.napis('trzy czerwone', C[2] + 0.06, F2 + 0.02)
  const KO: Kam = H.t ? { az: -22, el: 15, d: 92, cel: [2.4, 16.6, 2] } : { az: -22, el: 18, d: 78, cel: [2.4, 14.4, 2] }
  const k2c: Kl[] = [
    kl(F2, K.przod, { az: 4, el: 15, dm: 1.2, cel: [0, YG * 1.9, 0] }),
    kl(NIE2, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(KL2 - 0.02, K.przod, { az: -6, el: 9, dm: 1.4, cel: [0, YG * 0.7, 0] }),
    kl(ODB - 0.1, K.otwarta, KO),
    kl(s3 + 0.5, K.otwarta, { ...KO, az: -18, d: (KO.d ?? 90) * 0.95 }),
  ]
  const w2 = haslo({ tx: 'NIEORYGINALNA GŁOWICA', ref: lot((NIE2 + KL2) / 2, k2c, { dryf: 0 }), szer: 0.82 })
  /** droga obcej głowicy: z prawej do gniazda, odbicie i odlot */
  const GN: V3 = [0.2, H.GLOW[1] - (H.t ? 0.2 : 0.4), H.GLOW[2] + 1.6]
  const obca = (t: number): { p: V3; ry: number; rz: number } => {
    const u = k(t, ODB - 0.62, ODB, IN)
    const w = k(t, ODB, ODB + 0.5, OUT)
    const START: V3 = [30, GN[1] + 9, GN[2] + 13]
    const KON: V3 = [H.t ? 13.4 : 12.6, GN[1] - 4.6, GN[2] + 9]
    const p = t < ODB ? ([0, 1, 2].map((i) => lerp(START[i], GN[i], u)) as V3) : ([0, 1, 2].map((i) => lerp(GN[i], KON[i], w)) as V3)
    return { p, ry: t < ODB ? 0.5 * (1 - u) : 0.24 * w, rz: t < ODB ? -0.3 * (1 - u) : -0.36 * w + 0.03 * drga(t, ODB, 6, 4) }
  }
  B.ujecie({
    od: F2,
    doo: s3 + 0.5,
    sc: zDiody(F2, 0.48, kd2, H.LED, CZERW),
    poza: (d, t) => {
      const c = lot(t, k2c, { dryf: 0 })
      stan(d, H, 'obca', t)
      oprozniona(d)
      otworzKlape(d, t, KL2, KL2 + 0.5)
      if (t > KL2 - 0.02) wGniezdzie(d, null)
      if (t > ODB - 0.62) { const q = obca(t); przod(d, 0, q.p, q) }
      w2(d, c, oknoSlowa(t, NIE2 - 0.02, KL2 - 0.02), '#FFFFFF')
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.N.push({ od: ODB, doo: ODB + 0.5, el: (t, c) => <Blysk t={t} a={ODB} kadr={c} p={GN} kol="#FFFFFF" r={330} dl={0.46} /> })
  B.napis('głowica nie pasuje', ODB + 0.02, s3 + 0.06, { y: 930 })
  C.forEach((a) => B.dz('dotyk', a, 1))
  B.dz('lampka', C[0], 0.6)
  B.dz('uderzenie', F2 + 0.16, 1)
  B.dz('uderzenie', NIE2 + 0.08, 0.8)
  B.dz('pokrywa', KL2 + 0.1, 0.7)
  B.dz('wysun', ODB - 0.4, 0.6)
  B.dz('uderzenie', ODB, 1)
  B.dz('klik', ODB + 0.02, 0.8)

  // ═════ 3. Miga tylko pierwsza: listwa odczytu zacina się w połowie głowicy; 203 czy 300 dpi ═════
  const O3 = T(3, 'drukarka') - 0.1 // listwa odsłania głowicę
  const P3 = [T(3, 'może') + 0.02, T(3, 'jaką') + 0.04] // dwie próby odczytu
  const D203 = T(3, 'dwieście') - 0.04
  const D300 = T(3, 'trzysta') - 0.04
  const s4 = S(4)
  const FAZA = T(3, 'miga') - 0.02
  const k3a: Kl[] = [
    kl(s3, K.diody, { az: -8, dm: DM * 1.1, cel: DIO }),
    kl(O3 + 0.5, K.diody, { dm: DM * 0.94, cel: DIO }),
  ]
  B.ujecie({ od: s3, doo: O3 + 0.5, sc: listwa(s3, 0.42, '#FFFFFF'), poza: (d, t) => { const c = lot(t, k3a, { dryf: 0 }); stan(d, H, 'rozdzielczosc', t, { faza: FAZA }); oprozniona(d); return { kadr: c, ust: jasne(c) } } })
  B.napis('miga tylko pierwsza', T(3, 'tylko') - 0.06, O3 + 0.06)
  const G3: V3 = [0, 15, 0]
  const k3b: Kl[] = [
    { t: O3, az: -9, el: 3, d: 29, cel: [0, G3[1] - 2.7, 0], fov: 26 },
    { t: D203, az: 0, el: 3, d: 27, cel: [0, G3[1] - 2.7, 0], fov: 26 },
    { t: s4 + 0.5, az: 5, el: 3, d: 26, cel: [0, G3[1] - 2.6, 0], fov: 26 },
  ]
  const kd3 = (t: number) => lot(t, k3b, { dryf: 0 })
  const p3: Poza = (d, t) => { const c = kd3(t); samBlat(d); przod(d, 0, G3, { ry: 0.02 * Math.sin(t) }); return { kadr: c, ust: pusta(c) } }
  B.ujecie({ od: O3, doo: s4 + 0.5, sc: listwa(O3), poza: p3 })
  /** listwa czyta głowicę: rusza od lewego końca, w połowie szarpie i wraca; ok = dochodzi do końca */
  const Czyta: React.FC<{ t: number; a: number; c: Kadr; y: V3; ok?: boolean; h?: number }> = ({ t, a, c, y, ok, h = 250 }) => {
    const [x0, yy] = naEkran(c, [-6.9, y[1], y[2]])
    const [x1] = naEkran(c, [6.9, y[1], y[2]])
    const u = ok ? k(t, a, a + 0.62, IO) : t < a + 0.3 ? 0.46 * k(t, a, a + 0.24, OUT) + 0.012 * Math.sin(t * 90) * k(t, a + 0.18, a + 0.22) : 0.46 * (1 - k(t, a + 0.34, a + 0.6, IN))
    const o = k(t, a - 0.12, a - 0.02) * (1 - k(t, a + (ok ? 0.7 : 0.62), a + (ok ? 0.84 : 0.74)))
    if (o <= 0.01) return null
    const x = lerp(x0, x1, u)
    const kol = ok ? ZIEL : t > a + 0.18 ? CZERW : TUSZ
    return (
      <SVG o={o}>
        <rect x={x0} y={yy - h / 2 + 50} width={Math.max(0, x - x0)} height={h} fill={kol} opacity={0.2} />
        <rect x={x - 11} y={yy - h / 2 + 20} width={22} height={h + 60} rx={11} fill={kol} />
      </SVG>
    )
  }
  const YL: V3 = [0, G3[1] - (H.t ? 0.75 : 1.1), 0]
  B.N.push({ od: P3[0] - 0.14, doo: P3[1] + 0.8, poza: p3, el: (t, c) => <>{P3.map((a) => <Czyta key={a} t={t} a={a} c={c} y={YL} />)}</> })
  B.N.push({
    od: D203 - 0.02,
    doo: s4 + 0.4,
    el: (t) => {
      const wy = k(t, s4 - 0.2, s4 + 0.12, IN)
      return (
        <>
          <Punkty x={530} y={800} n={8} tx="203 dpi" we={k(t, D203, D203 + 0.28, SPR)} wy={wy} kol="#7C878E" t={t} a={D203} />
          <Punkty x={1390} y={800} n={12} tx="300 dpi" we={k(t, D300, D300 + 0.28, SPR)} wy={wy} kol="#7C878E" t={t} a={D300} />
        </>
      )
    },
  })
  B.napis('głowica bez odczytu', P3[0] + 0.3, s4 - 0.08)
  B.dz('lampka', FAZA, 0.8)
  P3.forEach((a) => { B.dz('skaner', a, 0.5); B.dz('uderzenie', a + 0.24, 0.6) })
  B.dz('klik', D203 + 0.04, 0.8)
  B.dz('klik', D300 + 0.04, 0.8)

  // ═════ 4. Przycisk zasilania przez pięć sekund, kabel z gniazda, pokrywa w górę ═════
  const HO = T(4, 'przycisk') - 0.02
  const PU = T(4, 'sekund') + 0.32
  const L4 = T(4, 'potem') - 0.04
  const WYJ = T(4, 'kabel') - 0.02
  const L4b = T(4, 'otwórz') - 0.3
  const KL4 = T(4, 'otwórz') + 0.06
  const s5 = S(5)
  const k4: Kl[] = [
    kl(s4, K.panel, { az: -10, dm: 1.06 }),
    kl(HO, K.panel, { az: -8, dm: 0.92, cel: [lerp(K.panel.cel[0], H.GUZ.moc[0], 0.4), K.panel.cel[1], K.panel.cel[2]] }),
    kl(L4 + 0.5, K.panel, { az: -4, dm: 0.8, cel: [lerp(K.panel.cel[0], H.GUZ.moc[0], 0.55), K.panel.cel[1], K.panel.cel[2]] }),
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4, { dryf: 0 })
    stan(d, H, 'rozdzielczosc', t, { faza: FAZA, z: 'rozdzielczosc', moc: 1 - k(t, PU - 0.04, PU + 0.24, IO) })
    oprozniona(d)
    d.wcisnij('moc', trzymaj(t, HO, PU))
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: s4, doo: L4 + 0.5, sc: listwa(s4), poza: p4 })
  B.R.push({ i: 'moc', od: HO, doo: PU, poza: p4 })
  B.napis('przytrzymaj 5 sekund', T(4, 'przytrzymaj') + 0.02, PU + 0.12, { y: H.z620 ? 80 : 950 })
  const ZL = H.ZL.zas
  const k4b: Kl[] = [
    kl(L4, K.zlacza, { az: -200, el: 20, d: 38, cel: [ZL[0] + 1.6, 3.4, ZL[2] - 2.2] }),
    kl(WYJ, K.zlacza, { az: -206, el: 18, d: 33, cel: [ZL[0] + 1.4, 3.1, ZL[2] - 3.2] }),
    kl(L4b + 0.5, K.zlacza, { az: -210, el: 17, d: 31, cel: [ZL[0] + 1.3, 3.0, ZL[2] - 3.6] }),
  ]
  B.ujecie({ od: L4, doo: L4b + 0.5, sc: listwa(L4), poza: (d, t) => { const c = lot(t, k4b, { dryf: 0 }); stan(d, H, 'zgaszona', t); oprozniona(d); d.zasilanie(1 - 0.85 * k(t, WYJ, WYJ + 0.42, IOQ)); return { kadr: c, ust: jasne(c) } } })
  B.napis('wyjmij kabel zasilania', T(4, 'wyjmij') - 0.02, L4b + 0.06)
  const C4: V3 = [K.otwarta.cel[0], K.otwarta.cel[1] + 3, K.otwarta.cel[2]]
  const k4c: Kl[] = [
    kl(L4b, K.otwarta, { az: -44, dm: 1.24, cel: C4 }),
    kl(KL4 + 0.5, K.otwarta, { az: -34, dm: 1.18, cel: C4 }),
    kl(s5 + 0.5, K.otwarta, { az: -28, dm: 1.12, cel: C4 }),
  ]
  B.ujecie({ od: L4b, doo: s5 + 0.5, sc: listwa(L4b), poza: (d, t) => { const c = lot(t, k4c, { dryf: 0 }); stan(d, H, 'zgaszona', t); oprozniona(d); otworzKlape(d, t, KL4, KL4 + 0.6); return { kadr: c, ust: jasne(c) } } })
  B.napis('otwórz pokrywę', T(4, 'otwórz') + 0.04, s5 - 0.02)
  B.dz('dotyk', HO, 1)
  for (let i = 1; i < 5; i++) B.dz('licznik', lerp(HO, PU, i / 5), 0.4)
  B.dz('przelacznik', PU, 0.8)
  B.dz('wtyczka', WYJ + 0.1, 1)
  B.dz('klik', KL4 - 0.04, 0.6)
  B.dz('pokrywa', KL4 + 0.14, 0.7)

  // ═════ 5. Tył głowicy: dwie wtyczki, prosto i do samego końca ═════
  const DW = [T(5, 'dwie') - 0.02, T(5, 'wtyczki') - 0.02]
  const WP = T(5, 'wciśnięta') + 0.02 // prawa wchodzi od razu dobrze
  const PRO = T(5, 'prosto') - 0.04 // lewa się prostuje
  const KON = T(5, 'końca') + 0.08 // lewa wciśnięta do końca
  const s6 = S(6)
  const s7 = S(7)
  const WY = 2.5 // tyle nad gniazdem wisi odłączona wtyczka
  const wtP = (t: number): P2 => [t < s6 ? lerp(WY + 0.25, 0, k(t, WP - 0.5, WP, IOQ)) : 0, 0.05 * (1 - k(t, WP - 0.5, WP - 0.2))]
  const wtL = (t: number): P2 => {
    const u = 0.82 * k(t, WP - 0.2, WP + 0.16, IOQ) // krzywo i nie do końca
    const w = k(t, KON - 0.3, KON, IN)
    return [lerp(lerp(WY, 0.62, u / 0.82), 0, w), lerp(0.02, 0.17, u / 0.82) * (1 - k(t, PRO, PRO + 0.26, IOQ))]
  }
  const k5: Kl[] = [
    { t: s5, az: -13, el: 6, d: 34, cel: [0, SR[1] + 1.4, 0], fov: 26 },
    { t: DW[0], az: -6, el: 7, d: 30, cel: [0, SR[1] + 1.1, 0], fov: 26 },
    { t: WP + 0.1, az: 4, el: 8, d: 28, cel: [0, SR[1] + 1.0, 0], fov: 26 },
    { t: PRO + 0.3, az: -8, el: 8, d: 21, cel: [-2.7, SR[1] + 1.0, 0], fov: 26 },
    { t: s6 + 0.5, az: -3, el: 8, d: 19.5, cel: [-2.9, SR[1] + 1.0, 0], fov: 26 },
  ]
  const p5: Poza = (d, t) => {
    const c = lot(t, k5, { dryf: 0 })
    samBlat(d)
    const we = 1 - k(t, s5 - 0.02, s5 + 0.44, OUT)
    tyl(d, { p: [SR[0], SR[1] - 2.2 * we, 0], wt: [wtL(t), wtP(t)] })
    return { kadr: c, ust: pusta(c) }
  }
  B.ujecie({ od: s5, doo: s6 + 0.5, sc: listwa(s5), poza: p5 })
  B.podpis('głowica', naTyle(0.2, -0.5, 0.6), T(5, 'głowicę') + 0.12, DW[0] - 0.02, 230, 230)
  B.N.push({ od: DW[0], doo: DW[1] + 0.5, poza: p5, el: (t, c) => <>{[-1, 1].map((zn, i) => <Blysk key={zn} t={t} a={DW[i]} kadr={c} p={naTyle(zn * XW, YG0 + WY + 0.1, 0.3)} kol={TUSZ} r={210} dl={0.44} />)}</> })
  B.napis('dwie wtyczki', DW[0], WP - 0.3)
  // szpara pod krzywą wtyczką: czerwona, zielenieje, gdy wtyczka siądzie
  B.N.push({
    od: WP + 0.1,
    doo: KON + 0.55,
    poza: p5,
    el: (t, c) => {
      const [y] = wtL(t)
      const [x0, y0] = naEkran(c, naTyle(-XW - 1.72, YG0 + 0.02, 0.4))
      const [x1, y1] = naEkran(c, naTyle(-XW + 1.72, YG0 + 0.02 + y, 0.4))
      const ok = k(t, KON - 0.02, KON + 0.06)
      const kol = miesz(CZERW, ZIEL, ok)
      const o = k(t, WP + 0.12, WP + 0.28) * (1 - k(t, KON + 0.34, KON + 0.52))
      return (
        <SVG o={o}>
          {[x0, x1].map((x, i) => <path key={i} d={`M${x} ${y0 + 5}V${Math.min(y0 - 5, y1 - 5)}M${x - 17} ${y0 + 5}h34M${x - 17} ${Math.min(y0 - 5, y1 - 5)}h34`} stroke={kol} strokeWidth={10} strokeLinecap="round" fill="none" />)}
        </SVG>
      )
    },
  })
  B.N.push({ od: KON, doo: KON + 0.5, poza: p5, el: (t, c) => <Blysk t={t} a={KON} kadr={c} p={naTyle(-XW, YG0 + 0.3, 0.4)} kol={ZIEL} r={330} dl={0.46} /> })
  B.napis('prosto', PRO, T(5, 'samego') - 0.16)
  B.napis('do samego końca', T(5, 'samego') - 0.08, s6 - 0.02)
  B.dz('dotyk', DW[0], 0.7)
  B.dz('dotyk', DW[1], 0.7)
  B.dz('klik', WP, 1)
  B.dz('uderzenie', WP + 0.12, 0.4)
  B.dz('wysun', PRO + 0.06, 0.4)
  B.dz('klik', KON, 1)
  B.dz('wtyczka', KON - 0.02, 0.7)

  // ═════ 6. Wtyczka przy włączonej drukarce: zwarcie ═════
  const ZB = T(6, 'przy') - 0.1
  const ZW = T(6, 'zwarcie') + 0.02 // wtyczka dotyka styków
  const Wl = T(6, 'włączonej') - 0.12
  const wt6 = (t: number): P2 => [WY - (WY - 0.75) * k(t, ZB, ZW, IOQ) + 1.5 * k(t, ZW, ZW + 0.3, OUT) + 0.05 * drga(t, ZW, 9, 5), 0.06 + 0.06 * k(t, ZW, ZW + 0.2)]
  const k6: Kl[] = [
    { t: s6, az: 12, el: 7, d: 27, cel: [1.2, SR[1] + 1.6, 0], fov: 26 },
    { t: ZW - 0.1, az: 4, el: 7, d: 24, cel: [1.4, SR[1] + 1.5, 0], fov: 26 },
    { t: ZW + 0.42, az: 0, el: 2, d: 38, cel: [0, SR[1] - 1.5, 0], fov: 26 },
    { t: s7 + 0.5, az: -4, el: 2, d: 36, cel: [0, SR[1] - 1.5, 0], fov: 26 },
  ]
  const kd6 = (t: number) => lot(t, k6, { dryf: 0 })
  const p6 = (kol: string): Poza => (d, t) => {
    const c = kd6(t)
    samBlat(d)
    tyl(d, { wt: [[0, 0], wt6(t)], cz: [0.85 * k(t, T(6, 'głowicę') - 0.1, T(6, 'głowicę') + 0.12), 0, 0] })
    if (kol !== TLO) d.haslo('ZWARCIE', [0, SR[1] - 4.7, 0], 3.5, 0, '#FFFFFF', oknoSlowa(t, ZW + 0.22, s7 + 1))
    return { kadr: c, ust: pusta(c, kol) }
  }
  B.ujecie({ od: s6, doo: ZW + 0.6, sc: listwa(s6), poza: p6(TLO) })
  // okienko z panelem: drukarka włączona
  const [ox, oy, or] = [790, 268, 186]
  const okr = (t: number) => or * k(t, Wl, Wl + 0.28, SPR) * (1 - k(t, ZW + 0.02, ZW + 0.2, IN))
  B.ujecie({
    od: Wl,
    doo: ZW + 0.22,
    sc: (t) => { const r = okr(t); return r < 1 ? NIC : `M${ox - r} ${oy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` },
    poza: (d, t) => {
      const c = lot(t, [kl(Wl, K.dioda, { dm: 1.9, cel: H.LED }), kl(ZW + 0.2, K.dioda, { dm: 1.7, cel: H.LED })], { dryf: 0 })
      stan(d, H, 'gotowa', t)
      return { kadr: { ...wBok(c, (ox - 960) / 1920), dy: (oy - 540) / 1080 }, ust: jasne(c) }
    },
  })
  B.N.push({ od: Wl, doo: ZW + 0.22, el: (t) => <SVG><circle cx={ox} cy={oy} r={okr(t) + 5} fill="none" stroke="#FFFFFF" strokeWidth={14} /></SVG> })
  B.napis('włączona drukarka', Wl + 0.1, ZW - 0.02, { x: ox, y: 478, rozm: 50 })
  B.N.push({ od: T(6, 'nie') + 0.04, doo: ZW - 0.04, poza: p6(TLO), el: (t, c) => <Zakaz t={t} od={T(6, 'nie') + 0.06} doo={ZW - 0.06} kadr={c} p={naTyle(XW, YG0 + 1.4, 0.3)} r={H.t ? 200 : 200} /> })
  B.ujecie({ od: ZW, doo: s7 + 0.5, poza: p6(CZERW), sc: zDiody(ZW, 0.44, kd6, naTyle(XW, YG0 + 0.6, 0.3), CZERW) })
  B.N.push({ od: ZW, doo: s7 - 0.3, poza: p6(CZERW), el: (t, c) => { const [x, y] = naEkran(c, naTyle(XW, YG0 + 1.0, 0.3)); return <Iskra x={x} y={y} t={t} a={ZW} doo={s7 - 0.4} sk={0.72} /> } })
  B.napis('może uszkodzić głowicę', T(6, 'może') + 0.14, s7 + 0.02, { y: 940 })
  B.dz('uderzenie', T(6, 'nie') + 0.1, 0.6)
  B.dz('klik', Wl + 0.04, 0.6)
  B.dz('wysun', ZB + 0.2, 0.5)
  B.dz('prad', ZW, 1)
  B.dz('uderzenie', ZW + 0.04, 1)
  B.dz('uderzenie', ZW + 0.34, 0.7)

  // ═════ 7. Głowica w drukarce: prawa strona, zatrzask, ugina się i nie wypada ═════
  const PCH = T(7, 'prawą') - 0.04
  const DOJ = T(7, 'złapie') - 0.1
  const ZAT = T(7, 'zatrzask') + 0.04
  const UG = T(7, 'lekko') + 0.02
  const WYP = T(7, 'nie') + 0.02
  const s8 = S(8)
  const kat7 = (t: number) => 0.34 * (1 - 0.86 * k(t, PCH + 0.1, DOJ, IOQ) - 0.14 * k(t, ZAT - 0.1, ZAT, IN)) + 0.02 * Math.max(0, Math.sin((t - WYP) * 16)) * k(t, WYP, WYP + 0.06) * (1 - k(t, WYP + 0.5, WYP + 0.62))
  const ug7 = (t: number) => (t < ZAT ? 0 : 0.3 * Math.sin(Math.PI * k(t, UG, UG + 0.42, IO)) + 0.3 * Math.sin(Math.PI * k(t, UG + 0.46, UG + 0.9, IO)))
  const K7: Kam = H.t ? { az: 10, el: 12, dm: 1.24, cel: [1.4, K.glowica.cel[1], K.glowica.cel[2]] } : { az: 10, dm: 1.2, cel: [1.4, K.glowica.cel[1], K.glowica.cel[2]] }
  const k7: Kl[] = [
    kl(s7, K.glowica, { ...K7, az: 20, dm: 1.36 }),
    kl(PCH + 0.1, K.glowica, K7),
    kl(ZAT, K.glowica, { ...K7, az: 14, dm: 1.02, cel: [2.4, K.glowica.cel[1], K.glowica.cel[2]] }),
    kl(UG, K.glowica, { ...K7, az: 12, dm: 1.0, cel: [2.2, K.glowica.cel[1], K.glowica.cel[2]] }),
    kl(s8 + 0.5, K.glowica, { ...K7, az: 4, dm: 1.06, cel: [1.2, K.glowica.cel[1], K.glowica.cel[2]] }),
  ]
  const p7: Poza = (d, t) => {
    const c = lot(t, k7, { dryf: 0 })
    stan(d, H, 'zgaszona', t)
    oprozniona(d)
    d.otworz(1)
    wGniezdzie(d, kat7(t), ug7(t))
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: s7, doo: s8 + 0.5, sc: listwa(s7, 0.42, '#FFFFFF'), poza: p7 })
  B.N.push({
    od: PCH - 0.1,
    doo: s8,
    poza: p7,
    el: (t, c) => {
      const p = swiatGl(PRA, kat7(t), ug7(t))
      const q = naEkran(c, p) as P2
      const [zx, zy] = naEkran(c, swiatGl(PRA))
      const n = naEkran(c, swiatGl(H.t ? [PRA[0], PRA[1], PRA[2] + 3.4] : [PRA[0], PRA[1] - 3.4, PRA[2]])) as P2 // skąd naciska strzałka
      const odj = 0.35 * (1 - k(t, PCH - 0.08, PCH + 0.24, OUT)) + 0.5 * k(t, ZAT + 0.24, ZAT + 0.5, IN)
      const [dx, dy] = [n[0] - zx, n[1] - zy]
      const L = Math.max(1, Math.hypot(dx, dy))
      const [ex, ey] = L > 40 ? [dx / L, dy / L] : [0.5, 0.86]
      const dl = 230
      const [b0, b1] = [q[0] + ex * (18 + 260 * odj), q[1] + ey * (18 + 260 * odj)]
      return (
        <>
          <Pcha a={[b0 + ex * dl, b1 + ey * dl]} b={[b0, b1]} o={k(t, PCH - 0.08, PCH + 0.06) * (1 - k(t, ZAT + 0.3, ZAT + 0.5))} />
          {t > UG - 0.05 && t < WYP && <Pcha a={[q[0] - 420 + ex * 170, q[1] + ey * 170]} b={[q[0] - 420 + ex * (24 - 60 * ug7(t)), q[1] + ey * (24 - 60 * ug7(t))]} w={44} o={k(t, UG - 0.04, UG + 0.08) * (1 - k(t, WYP - 0.2, WYP - 0.04))} />}
        </>
      )
    },
  })
  B.N.push({ od: ZAT, doo: ZAT + 0.5, poza: p7, el: (t, c) => <Blysk t={t} a={ZAT} kadr={c} p={swiatGl(PRA)} kol={ZIEL} r={300} dl={0.48} /> })
  B.napis('dociśnij prawą stronę', T(7, 'dociśnij'), DOJ - 0.02)
  B.napis('zatrzask trzyma głowicę', ZAT - 0.06, UG - 0.1)
  B.napis('lekko się ugina', UG, WYP - 0.1)
  B.napis('nie wypada', WYP, s8 - 0.04)
  B.dz('wysun', PCH, 0.5)
  B.dz('prasa', DOJ - 0.2, 0.4)
  B.dz('klik', ZAT, 1)
  B.dz('uderzenie', ZAT + 0.02, 0.6)
  B.dz('dotyk', UG + 0.2, 0.6)
  B.dz('dotyk', UG + 0.66, 0.6)
  B.dz('guziki', WYP + 0.06, 0.5)

  // ═════ 8. Stara i nowa głowica: tyle samo dpi; wałek czarny 203, szary 300 ═════
  const NOW = T(8, 'nowa') - 0.02
  const TYL8 = T(8, 'tyle') - 0.02
  const DPI = T(8, 'depei') - 0.06
  const STA = T(8, 'stara') - 0.1
  const L8 = T(8, 'podpowie') - 0.16
  const CZA = T(8, 'czarny') - 0.02
  const SZA = T(8, 'szary') - 0.04
  const s9 = S(9)
  const GH: V3[] = [[0, 18.0, 0], [0, 13.6, 0]] // stara u góry, nowa niżej
  const wj = (t: number, a: number) => 1 - k(t, a, a + 0.42, OUT)
  const k8: Kl[] = [
    { t: s8, az: -7, el: 3, d: 36, cel: [2.5, 15.3, 0], fov: 26 },
    { t: L8 + 0.5, az: 3, el: 3, d: 33.5, cel: [2.5, 15.3, 0], fov: 26 },
  ]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8, { dryf: 0 })
    samBlat(d)
    przod(d, 0, [-26 * wj(t, STA - 0.4) + GH[0][0], GH[0][1], 0])
    przod(d, 1, GH[1])
    return { kadr: c, ust: pusta(c) }
  }
  B.ujecie({ od: s8, doo: L8 + 0.5, sc: listwa(s8), poza: p8 })
  const DP: React.FC<{ x: number; y: number; we: number; kol: string }> = ({ x, y, we, kol }) =>
    we <= 0.01 ? null : <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.6, 1, we)})`, opacity: clamp01(we * 4), background: kol, color: '#FFFFFF', borderRadius: 26, padding: '12px 38px 16px', fontFamily: FONT, fontSize: 84, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'pre' }}>203 dpi</div>
  /** plakietki dpi schodzą, zanim listwa odsłoni wałek */
  const zej = (t: number) => 1 - k(t, L8 - 0.1, L8 + 0.1, IN)
  B.N.push({
    od: TYL8 - 0.14,
    doo: L8 + 0.45,
    poza: p8,
    el: (t, c) => {
      const W = GH.map((p) => naEkran(c, [9.9, p[1] - (H.t ? 0.75 : 1.1), 0]))
      return (
        <>
          <Czyta t={t} a={TYL8 - 0.1} c={c} y={[0, GH[1][1] - (H.t ? 0.75 : 1.1), 0]} ok h={180} />
          <Czyta t={t} a={STA + 0.06} c={c} y={[0, GH[0][1] - (H.t ? 0.75 : 1.1), 0]} ok h={180} />
          <DP x={W[1][0]} y={W[1][1]} we={k(t, DPI, DPI + 0.28, SPR) * zej(t)} kol={ZIEL} />
          <DP x={W[0][0]} y={W[0][1]} we={k(t, STA + 0.44, STA + 0.72, SPR) * zej(t)} kol={ZIEL} />
        </>
      )
    },
  })
  B.podpis('nowa głowica', [-5.2, GH[1][1] - 2.0, 0], NOW + 0.1, L8 + 0.04, 60, 150)
  B.podpis('stara głowica', [-5.2, GH[0][1] - 0.2, 0], STA + 0.1, L8 + 0.04, 60, -120)
  const KW: Kam = { az: 0, dm: 1.08 }
  const k8b: Kl[] = [
    kl(L8, K.walek, { ...KW, az: -10, dm: 1.24 }),
    kl(CZA, K.walek, KW),
    kl(s9 + 0.5, K.walek, { ...KW, az: 5, dm: 1.0 }),
  ]
  const kd8 = (t: number) => lot(t, k8b, { dryf: 0 })
  const p8b = (szary: boolean): Poza => (d, t) => {
    const c = kd8(t)
    stan(d, H, 'zgaszona', t)
    oprozniona(d)
    d.otworz(1)
    walek(d, szary)
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: L8, doo: s9 + 0.5, sc: listwa(L8), poza: p8b(false) })
  const xs = (t: number) => lerp(1960, naEkran(kd8(t), H.WALEK)[0], k(t, SZA - 0.34, SZA + 0.1, IO))
  B.ujecie({ od: SZA - 0.34, doo: s9 + 0.5, sc: (t) => `M${xs(t).toFixed(1)} -10H1930V1090H${xs(t).toFixed(1)}Z`, poza: p8b(true) })
  B.N.push({ od: SZA - 0.34, doo: s9 + 0.42, el: (t) => { const u = k(t, s9 - 0.02, s9 + 0.4, IO); return <div style={{ position: 'absolute', left: xs(t) - 8, top: 1080 * u, width: 16, height: 1080, background: '#FFFFFF' }} /> } })
  B.podpis('czarny: 203 dpi', [-3.4, H.WALEK[1], H.WALEK[2]], CZA, s9 + 0.04, -130, -260)
  B.podpis('szary: 300 dpi', [3.4, H.WALEK[1], H.WALEK[2]], SZA + 0.04, s9 + 0.04, 130, -260)
  B.dz('skaner', TYL8 - 0.1, 0.5)
  B.dz('klik', DPI + 0.04, 0.8)
  B.dz('wysun', STA - 0.3, 0.5)
  B.dz('skaner', STA + 0.06, 0.5)
  B.dz('klik', STA + 0.48, 0.8)
  B.dz('dotyk', CZA, 0.7)
  B.dz('szum', SZA - 0.3, 0.4)
  B.dz('dotyk', SZA + 0.06, 0.7)

  // ═════ 9. Pokrywa, kabel, przycisk; zielone zalanie i GOTOWE ═════
  const ZAM = T(9, 'pokrywę') + 0.22
  const L9 = T(9, 'podłącz') - 0.2
  const WPI = T(9, 'kabel') + 0.18
  const L9b = T(9, 'włącz') - 0.16
  const NAC = T(9, 'drukarkę') + 0.02
  const MOC = T(9, 'zielono')
  const s10 = S(10)
  const k9: Kl[] = [
    kl(s9, K.otwarta, { az: -30, dm: 0.94 }),
    kl(ZAM, K.calosc, { az: -28, el: 18, dm: 1.0 }),
    kl(L9 + 0.5, K.calosc, { az: -26, el: 17, dm: 0.96 }),
  ]
  B.ujecie({ od: s9, doo: L9 + 0.5, sc: listwa(s9), poza: (d, t) => { const c = lot(t, k9, { dryf: 0 }); stan(d, H, 'zgaszona', t); zam(d); zamknijKlape(d, t, s9 + 0.18, ZAM); return { kadr: c, ust: jasne(c) } } })
  const k9b: Kl[] = [
    kl(L9, K.zlacza, { az: -206, el: 18, d: 35, cel: [ZL[0] + 1.4, 3.1, ZL[2] - 3.0] }),
    kl(L9b + 0.5, K.zlacza, { az: -200, el: 17, d: 31, cel: [ZL[0] + 1.2, 3.0, ZL[2] - 2.2] }),
  ]
  B.ujecie({ od: L9, doo: L9b + 0.5, sc: listwa(L9), poza: (d, t) => { const c = lot(t, k9b, { dryf: 0 }); stan(d, H, 'zgaszona', t); zam(d); d.zasilanie(0.15 + 0.85 * k(t, WPI - 0.36, WPI, IN)); return { kadr: c, ust: jasne(c) } } })
  const k9c: Kl[] = [
    { ...kl(L9b, K.panel, { az: -10, dm: 1.04 }), dy: H.t && !H.z620 ? 0.06 : 0 }, // ZD621t: podpis nad paskiem diod
    { ...kl(NAC + 0.2, K.panel, { az: -7, dm: 0.92, cel: [lerp(K.panel.cel[0], H.GUZ.moc[0], 0.4), K.panel.cel[1], K.panel.cel[2]] }), dy: H.t && !H.z620 ? 0.06 : 0 },
    { ...kl(MOC + 0.3, K.panel, { az: -5, dm: 0.88, cel: [lerp(K.panel.cel[0], H.LED[0], 0.4), K.panel.cel[1], K.panel.cel[2]] }), dy: H.t && !H.z620 ? 0.06 : 0 },
  ]
  const kd9 = (t: number) => lot(t, k9c, { dryf: 0 })
  const ZAP = MOC - 0.46
  const p9: Poza = (d, t) => {
    const c = kd9(t)
    stan(d, H, 'gotowa', t, { z: 'zgaszona', x: k(t, ZAP, ZAP + 0.08) })
    zam(d)
    d.wcisnij('moc', wcis(t, NAC))
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: L9b, doo: MOC + 0.2, sc: listwa(L9b), poza: p9 })
  B.R.push({ i: 'moc', od: NAC - 0.04, doo: NAC + 0.22, poza: p9 })
  B.napis('zamknij pokrywę', T(9, 'zamknij') + 0.02, L9 + 0.04)
  B.napis('podłącz kabel', T(9, 'podłącz') + 0.02, L9b + 0.04)
  B.napis('włącz drukarkę', T(9, 'włącz') + 0.02, NAC + 0.5)
  const F9 = MOC - 0.36
  const k9g: Kl[] = [
    kl(F9, K.przod, { az: 4, el: 15, dm: 1.2, cel: [0, YG * 1.9, 0] }),
    kl(MOC + 0.12, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(s10 + 0.5, K.przod, { az: -5, el: 8, dm: 1.38, cel: [0, YG * 0.7, 0] }),
  ]
  const w9 = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.3, k9g, { dryf: 0 }), szer: 0.72 })
  B.ujecie({
    od: F9,
    doo: s10 + 0.5,
    sc: zDiody(F9, 0.42, kd9, H.LED, ZIEL),
    poza: (d, t) => {
      const c = lot(t, k9g, { dryf: 0 })
      stan(d, H, 'gotowa', t)
      const p = 5.4 * k(t, T(9, 'gotowe') - 0.1, T(9, 'gotowe') + 0.72, (x) => x)
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      w9(d, c, oknoSlowa(t, MOC + 0.02, s10 + 1), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.02, MOC + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('pokrywa', s9 + 0.2, 0.6)
  B.dz('klik', ZAM, 1)
  B.dz('wtyczka', WPI, 1)
  B.dz('klik', NAC, 0.9)
  B.dz('dotyk', NAC, 0.8)
  B.dz('lampka', ZAP, 1)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', T(9, 'gotowe') - 0.1, 0.45, { dl: 0.8 })

  // ═════ 10. Dalej czerwono: głowica, jej kabel albo płyta główna ═════
  const L10 = T(10, 'uszkodzona') - 0.2
  const zgl = T(10, 'zgłoś')
  const GL = T(10, 'głowica') - 0.02
  const KA = T(10, 'kabel') - 0.02
  const PL = T(10, 'płyta') - 0.02
  const k10: Kl[] = [
    kl(s10, K.diody, { az: -9, dm: DM * 1.12, cel: DIO }),
    kl(L10 + 0.5, K.diody, { dm: DM * 0.96, cel: DIO }),
  ]
  const F10 = T(10, 'czerwono') - 0.04
  B.ujecie({ od: s10, doo: L10 + 0.5, sc: listwa(s10, 0.42, '#FFFFFF'), poza: (d, t) => { const c = lot(t, k10, { dryf: 0 }); stan(d, H, 'rozdzielczosc', t, { faza: F10 }); zam(d); return { kadr: c, ust: jasne(c) } } })
  B.napis('dalej czerwono', T(10, 'dalej') + 0.02, L10 + 0.06)
  const k10b: Kl[] = [
    { t: L10, az: -9, el: 3, d: 52, cel: [0, SR[1] + 5.2, 0], fov: 26 },
    { t: GL, az: -5, el: 3, d: 51, cel: [0, SR[1] + 5.3, 0], fov: 26 },
    { t: PL, az: 2, el: 3, d: 52, cel: [0, SR[1] + 5.4, 0], fov: 26 },
    { t: zgl + 0.4, az: 5, el: 3, d: 50, cel: [0, SR[1] + 5.4, 0], fov: 26 },
  ]
  const p10: Poza = (d, t) => {
    const c = lot(t, k10b, { dryf: 0 })
    samBlat(d)
    tyl(d, { cz: [k(t, GL, GL + 0.14), k(t, KA, KA + 0.14), k(t, PL, PL + 0.14)], plyta: true })
    return { kadr: c, ust: pusta(c) }
  }
  B.ujecie({ od: L10, doo: zgl + 0.4, sc: listwa(L10), poza: p10 })
  B.podpis('głowica', naTyle(5.4, -0.2, 0.6), GL, zgl - 0.12, 250, 120)
  B.podpis('kabel głowicy', naTyle(XW - 0.6, 5.2, -0.8), KA, zgl - 0.12, 300, 20)
  B.dz('lampka', F10, 0.9)
  B.dz('uderzenie', GL + 0.02, 0.7)
  B.dz('uderzenie', KA + 0.02, 0.7)
  B.dz('uderzenie', PL + 0.02, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: naTyle(0, 4, 0) })
  return q
}

export const Zd620dNieRozpoznajeGlowicy = utworzFilm('ZD620d', film)
export const Zd620tNieRozpoznajeGlowicy = utworzFilm('ZD620t', film)
export const Zd621dNieRozpoznajeGlowicy = utworzFilm('ZD621d', film)
export const Zd621tNieRozpoznajeGlowicy = utworzFilm('ZD621t', film)
