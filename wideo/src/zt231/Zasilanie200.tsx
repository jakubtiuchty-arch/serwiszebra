import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { STRONA, monitorOkien } from '../zd220/okna'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { zlacza } from './dodatki'
import type { Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, cien, haslo, oknoSlowa, panel, poWlaczeniu200, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import { BLEDY, CIEMNA, GORA200, GOTOWA, RDY, kadry200 } from './Zestaw200'

// ZT230: ERROR CONDITION / POWER SUPPLY, czyli błąd zasilania.
// Motyw: poziom napięcia. Pięć szerokich słupków przez cały kadr: czerwone skaczą nierówno, po wyłączeniu opadają do zera,
// po podłączeniu stają równo. Nowe sceny wchodzą na ich fali. Każdy słupek to jedna z części zasilanych z zasilacza;
// na końcu wszystkie stoją na jednym poziomie.

const N = 5
const SK = 1920 / N
const SPOK = '#8FA2AF' // napięcie jest, bez błędu
const CZESCI = ['głowica', 'silnik', 'ekran', 'czujniki', 'płyta główna']

// ═════════════════════════ poziom ═════════════════════════

type Wys = number[] // wysokości słupków w px od dołu kadru
const los = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
/** nierówne napięcie: każdy słupek skacze we własnym rytmie (−1..1) */
const skok = (t: number, i: number) => {
  const u = t / 0.36 + i * 0.37
  const n = Math.floor(u)
  const v = (j: number) => 2 * los(j * 7.3 + i * 17.1) - 1
  return lerp(v(n - 1), v(n), k(u - n, 0, 0.5, IO))
}
const slupki = (f: (i: number) => number): Wys => Array.from({ length: N }, (_, i) => f(i))
/** fala od słupka src: postęp każdego słupka 0..1 */
const fala = (t: number, a: number, src = 0, o: { dl?: number; co?: number; e?: (x: number) => number } = {}) => slupki((i) => k(t, a + Math.abs(i - src) * (o.co ?? 0.055), a + Math.abs(i - src) * (o.co ?? 0.055) + (o.dl ?? 0.42), o.e ?? IOQ))
const pod = (h: Wys) => (h.every((x) => x >= 1080) ? null : h.every((x) => x <= 0) ? 'M0 0Z' : 'M0 1080' + h.map((x, i) => `V${(1080 - Math.max(0, x)).toFixed(1)}H${(i + 1) * SK}`).join('') + 'V1080Z')
const nad = (h: Wys) => (h.every((x) => x <= 0) ? null : h.every((x) => x >= 1080) ? 'M0 0Z' : 'M0 0' + h.map((x, i) => `V${(1080 - Math.min(1080, x)).toFixed(1)}H${(i + 1) * SK}`).join('') + 'V0Z')
/** nowa scena wchodzi od dołu na rosnących słupkach */
const wGore = (a: number, src = 0, o?: Parameters<typeof fala>[3]) => (t: number) => pod(fala(t, a, src, o).map((x) => 1080 * x))
/** słupki opadają i odsłaniają nową scenę */
const wDol = (a: number, src = 0, o?: Parameters<typeof fala>[3]) => (t: number) => nad(fala(t, a, src, o).map((x) => 1080 * (1 - x)))

/** kreska na wierzchu każdego słupka */
const Czola: React.FC<{ h: Wys; kol: string }> = ({ h, kol }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    {h.map((x, i) => x > 1 && x < 1086 && <rect key={i} x={i * SK} y={1080 - x - 7} width={SK} height={14} fill={kol} />)}
  </svg>
)
/** słupki stojące przed obrazem; tx = napisy u góry słupków */
const Slupki: React.FC<{ h: Wys; kol: string; czolo?: string; tx?: string[]; kryc?: (i: number) => number; rozm?: number }> = ({ h, kol, czolo = TUSZ, tx, kryc, rozm = 54 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    {h.map((x, i) =>
      x <= 0.5 ? null : (
        <g key={i}>
          <rect x={i * SK} y={1080 - x} width={SK} height={x + 2} fill={kol} />
          {x < 1086 && <rect x={i * SK} y={1080 - x - 7} width={SK} height={14} fill={czolo} />}
          {tx && (
            <text x={(i + 0.5) * SK} y={1080 - x + 30 + rozm * 0.92} textAnchor="middle" fontFamily={FONT} fontSize={rozm} fontWeight={750} letterSpacing="-0.02em" fill="#FFFFFF" opacity={kryc ? kryc(i) : 1}>
              {tx[i]}
            </text>
          )}
        </g>
      )
    )}
  </svg>
)

// ═════════════════════════ gniazdko, wtyczka, listwa, klocki ═════════════════════════

const TYLNE: { p: V3; y: number } = { p: [44, 14, -38], y: (-140 * Math.PI) / 180 }
const LISTWA: V3 = [21, 0, -52]
type Konc = { poz: V3; obrY: number; obrX: number }
/** wtyczka przy gniazdku w ścianie, wysunięta o wys cm */
const przy = (wys: number): Konc => ({ poz: [TYLNE.p[0] + Math.sin(TYLNE.y) * (wys - 1.4), TYLNE.p[1], TYLNE.p[2] + Math.cos(TYLNE.y) * (wys - 1.4)], obrY: TYLNE.y + 2 * Math.PI, obrX: 0 })
const wListwie = (wys: number): Konc => ({ poz: [LISTWA[0] - 3.2, 1.75 + wys, LISTWA[2]], obrY: Math.PI, obrX: -Math.PI / 2 })
const mieszK = (a: Konc, b: Konc, x: number, luk = 0): Konc => {
  const p = lerp3(a.poz, b.poz, x)
  return { poz: [p[0], p[1] + luk * Math.sin(Math.PI * x), p[2]], obrY: lerp(a.obrY, b.obrY, x), obrX: lerp(a.obrX, b.obrX, x) }
}
const osK = (q: Konc) => {
  const v = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(q.obrX, q.obrY, 0, 'YXZ'))
  return (l: number): V3 => [q.poz[0] + v.x * l, q.poz[1] + v.y * l, q.poz[2] + v.z * l]
}

const KLOCKI = new WeakMap<Drukarka, THREE.Mesh[]>()
/** klocki 1 × 1 × 1 z podstawą w zerze: poziom opada, gdy maleje ich wysokość */
const klocek = (d: Drukarka, i: number, x: number, z: number, w: number, h: number, g: number) => {
  let q = KLOCKI.get(d)
  if (!q) {
    const m = new THREE.MeshStandardMaterial({ color: '#AEBCC5', roughness: 0.9 })
    q = Array.from({ length: 4 }, () => {
      const s = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.02).translate(0, 0.5, 0), m)
      s.castShadow = s.receiveShadow = true
      s.visible = false
      ;(d.g.parent ?? d.g).add(s)
      return s
    })
    KLOCKI.set(d, q)
    const l = q
    d.poZeruj.push(() => l.forEach((s) => void (s.visible = false)))
  }
  if (h < 0.05) return
  q[i].visible = true
  q[i].position.set(x, 0, z)
  q[i].scale.set(w, h, g)
}

/** zasilacz na boku drukarki (umowny rysunek, bo prawdziwego wyglądu nie pokazujemy): płytka z pięcioma słupkami */
const SX = -12.2
const ZAS = { y: 10, z: -4, w: 16, h: 12.6 }
const Zasilacz: React.FC<{ c: Kadr; dz?: number; we?: number; h: (i: number) => number; kol: string; uwaga?: number }> = ({ c, dz = 0, we = 1, h, kol, uwaga = 0 }) => {
  if (we <= 0.01) return null
  const P = (u: number, v: number) => naEkran(c, [SX, ZAS.y + v * ZAS.h * 0.5 * we, ZAS.z + dz + u * ZAS.w * 0.5 * we])
  const wiel = (q: [number, number][]) => q.map(([u, v]) => P(u, v).map((x) => x.toFixed(1)).join(',')).join(' ')
  const [cx, cy] = P(0, 0)
  const s = Math.abs(P(0, 1)[1] - P(0, -1)[1]) / 1100
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <polygon points={wiel([[-1, 1], [1, 1], [1, -1], [-1, -1]])} fill="#FFFFFF" stroke={TUSZ} strokeWidth={12} strokeLinejoin="round" />
      {Array.from({ length: N }, (_, i) => {
        const u = -0.72 + i * 0.3
        return <polygon key={i} points={wiel([[u, -0.72 + 1.4 * h(i)], [u + 0.24, -0.72 + 1.4 * h(i)], [u + 0.24, -0.78], [u, -0.78]])} fill={kol} opacity={1 - uwaga} />
      })}
      {uwaga > 0.02 && (
        <g transform={`translate(${cx} ${cy + 60 * s}) scale(${s * uwaga})`}>
          <path d="M0 -345L372 298H-372Z" fill="#F9C916" stroke="#F9C916" strokeWidth={64} strokeLinejoin="round" />
          <path d="M0 -296L329 273H-329Z" fill="none" stroke="#0B0B0B" strokeWidth={42} strokeLinejoin="round" />
          <path d="M62 -142L-76 78L4 60L-38 172L-66 160L-40 236L34 178L2 176L78 8L-6 28L96 -142Z" fill="#0B0B0B" transform="translate(-2 62) scale(.8)" />
        </g>
      )}
    </svg>
  )
}

/** wolne miejsce obok drukarki: strzałka w obie strony */
const Odstep: React.FC<{ a: [number, number]; b: [number, number]; x: number; kryc: number }> = ({ a, b, x, kryc }) => {
  if (x <= 0.02 || kryc <= 0) return null
  const s = (a[0] + b[0]) / 2
  const [l, p] = [lerp(s, a[0], x), lerp(s, b[0], x)]
  const d = `M${l} ${a[1]}H${p}M${l + 26} ${a[1] - 26}L${l} ${a[1]}L${l + 26} ${a[1] + 26}M${p - 26} ${a[1] - 26}L${p} ${a[1]}L${p - 26} ${a[1] + 26}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      <path d={d} fill="none" stroke={TUSZ} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ═════════════════════════ film ═════════════════════════

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const E0 = kadry200(H).ED
  const ED: V3 = [E0[0], E0[1] + 0.45, E0[2]]
  const LED = H.LED
  const { wlacznik: W, zasilanie: Z } = zlacza(H.w)
  const ZLE = BLEDY.zasilanie.st(0)
  const ZLCD = BLEDY.zasilanie.lcd
  const etyk = (d: Drukarka) => d.etykiety({ wystaje: 0.6, druk: 'puste' })
  const zly = (d: Drukarka) => {
    panel(d, ZLE)
    d.lcd(ZLCD)
    etyk(d)
  }
  /** słupek, w którym stoi punkt p */
  const kol = (c: Kadr, p: V3) => Math.max(0, Math.min(N - 1, Math.floor(naEkran(c, p)[0] / SK)))
  const nakl = (od: number, doo: number, el: (t: number, c: Kadr) => React.ReactNode, poza?: Poza) => B.N.push({ od, doo, el, poza })

  // ═════ 1–2. Nierówny poziom u dołu kadru; na „pokazuje” rośnie od diody STATUS i zalewa wszystko; ekran; BŁĄD ZASILANIA ═════
  const SUR = T(1, 'pokazuje') - 0.04
  const err = T(1, 'error')
  const bla = T(2, 'błąd')
  const O2 = T(2, 'zasilacz') - 0.24
  const k1: Kl[] = [
    { t: 0, az: -27, el: 6, d: 126, cel: [0, 20.4, 0], fov: 28 },
    { t: 1.2, az: -14, el: 6, d: 111, cel: [0, 20.8, 0], fov: 28 },
    { t: SUR + 0.45, az: -8, el: 5, d: 104, cel: [0, 21.4, 0], fov: 28 },
    { t: err - 0.04, az: -12, el: 4, d: 14, cel: ED, fov: 28 },
    { t: T(1, 'power') - 0.1, az: -5, el: 4, d: 13, cel: ED, fov: 28 },
    { t: T(1, 'supply') + 0.6, az: 1, el: 4, d: 12.5, cel: ED, fov: 28 },
    { t: bla - 0.12, az: 21, el: 6, d: 110, cel: [0, 21.6, 0], fov: 28 },
    { t: O2 + 0.5, az: 27, el: 7, d: 105, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(1.3, k1, { dryf: 0 }), gora: GORA200, szer: 0.7 })
  const w2 = haslo({ tx: 'BŁĄD ZASILANIA', ref: lot((bla + O2) / 2, k1, { dryf: 0 }), gora: GORA200, szer: 0.88 })
  const src1 = kol(lot(SUR, k1), LED(0))
  const h1 = (t: number): Wys => {
    const f = fala(t, SUR, src1, { dl: 0.4, co: 0.05 })
    return slupki((i) => {
      const u = 1080 * (0.17 + 0.085 * skok(t, i)) * k(t, -0.4, 0.3, OUT)
      return lerp(u, 1090, f[i])
    })
  }
  const p1 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    zly(d)
    if (t < err) w1(d, c, 1, z ? '#FFFFFF' : TUSZ)
    const u = z ? oknoSlowa(t, bla - 0.06, O2 + 0.6) : 0
    if (u > 0.003) w2(d, c, u, '#FFFFFF', { dy: -0.9 * (1 - k(t, bla - 0.06, bla + 0.2, OUT)) })
    return { kadr: c, ust: (z ? czerwono : jasno)(cien(c)) }
  }
  const p1z = p1(true)
  B.ujecie({ od: 0, doo: SUR + 0.8, poza: p1(false) })
  B.ujecie({ od: 0, doo: O2 + 0.8, poza: p1z, sc: (t) => pod(h1(t)) })
  B.napis('komunikat na ekranie', T(1, 'komunikat') + 0.36, T(1, 'supply') + 0.62)
  B.dz('szum', 0.2, 0.4)
  B.dz('licznik', 0.5, 0.35)
  B.dz('licznik', 1.25, 0.35)
  B.dz('prad', SUR + 0.1, 0.8)
  B.dz('uderzenie', SUR + 0.42, 1)
  B.dz('lampka', SUR, 0.8)
  B.dz('klik', err, 0.5)
  B.dz('klik', T(1, 'power'), 0.5)
  B.dz('uderzenie', bla, 0.9)

  // ═════ 2b. Zasilacz w środku drukarki; pięć słupków: części, które dostają z niego prąd ═════
  const zas = T(2, 'zasilacz')
  const pra = T(2, 'prąd') - 0.08
  const k2: Kl[] = [
    { t: O2, az: -46, el: 9, d: 134, cel: [0, 9.4, -2], fov: 28 },
    { t: zas + 0.9, az: -58, el: 8, d: 108, cel: [-2, 10.4, -2], fov: 28 },
    { t: pra + 0.1, az: -61, el: 8, d: 106, cel: [-2, 10.2, -2], fov: 28 },
    { t: pra + 0.7, az: -64, el: 8, d: 116, cel: [-2, 7.2, -2], fov: 28 },
    { t: S(3) + 0.8, az: -68, el: 8, d: 113, cel: [-2, 7.2, -2], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    zly(d)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const src2 = 2
  B.ujecie({ od: O2, poza: p2, sc: wDol(O2, src2) })
  nakl(O2, O2 + 0.7, (t) => <Czola h={fala(t, O2, src2).map((x) => 1080 * (1 - x))} kol={TUSZ} />, p2)
  // ───── słupki przed obrazem: od części zasilanych po wyłączenie drukarki ─────
  const O3 = T(3, 'wyłącz') - 0.42 // słupki zakrywają kadr
  const ZAK = 0.34
  const WYL = T(3, 'drukarkę') + 0.12
  const POZ2 = [0.3, 0.235, 0.34, 0.255, 0.32]
  const h2 = (t: number): Wys =>
    slupki((i) => {
      const a = pra + 0.17 * i
      const niski = (t < O3 + ZAK ? POZ2[i] : 0.22) + 0.04 * skok(t, i) * k(t, a + 0.3, a + 0.6)
      const h = niski * k(t, a, a + 0.34, SPR)
      const pelny = k(t, O3 + 0.03 * i, O3 + 0.03 * i + ZAK - 0.12, IO) * (1 - k(t, O3 + ZAK + 0.04 * i, O3 + ZAK + 0.34 + 0.04 * i, IO))
      // wyłączona: poziom spada do zera
      return 1080 * (lerp(h, 1.02, pelny) * (1 - k(t, WYL + 0.03 * i, WYL + 0.03 * i + 0.3, IN)))
    })
  nakl(O2 + 0.4, S(3) + 0.1, (t, c) => <Zasilacz c={c} we={k(t, zas + 0.34, zas + 0.64, SPR)} h={(i) => 0.55 + 0.36 * skok(t, i)} kol={CZERW} />, p2)
  nakl(pra - 0.05, WYL + 0.5, (t) => <Slupki h={h2(t)} kol={CZERW} tx={CZESCI} kryc={(i) => k(t, pra + 0.17 * i + 0.1, pra + 0.17 * i + 0.24) * (1 - k(t, O3 - 0.12, O3 + 0.02))} />)
  B.napis('zasilacz w środku drukarki', zas + 0.4, pra - 0.02)
  B.napis('prąd dla wszystkich części', pra + 0.1, O3 + 0.02)
  B.dz('szum', O2 + 0.2, 0.6)
  B.dz('klik', zas + 0.4, 0.8)
  for (let i = 0; i < N; i++) B.dz('klik', pra + 0.17 * i + 0.16, 0.5)
  B.dz('szum', O3 + 0.2, 0.7)

  // ═════ 3. Wyłącznik i wtyczka; pięć słupków = pięć sekund; po podłączeniu poziom wraca ═════
  const WYJ = T(3, 'kabel') + 0.08
  const cze = T(3, 'poczekaj') - 0.02
  const WLO = T(3, 'powrotem') + 0.02 // wtyczka z powrotem w gniazdku
  const O4 = S(4) + 0.08
  const sTyl: V3[] = [[Z[0] + 3, 0.5, Z[2] - 26], [8, 0.4, -48], [24, 0.6, -54]]
  const kabelDo = (d: Drukarka, q: Konc, sr: V3[] = sTyl, druk = 0) => d.dod.zasilanie(druk, q, sr)
  const PK: V3 = [TYLNE.p[0] - 3, TYLNE.p[1] - 3.4, TYLNE.p[2] - 4]
  const k3: Kl[] = [
    { t: O3, az: -164, el: 7, d: 32, cel: [W[0], W[1] - 1, W[2]], fov: 28 },
    { t: WYL, az: -174, el: 5, d: 23, cel: [W[0], W[1] - 1, W[2]], fov: 28 },
    { t: WYL + 0.3, az: -174, el: 5, d: 23.5, cel: [W[0], W[1] - 1, W[2]], fov: 28 },
    { t: WYJ + 0.02, az: -150, el: 6, d: 42, cel: PK, fov: 28 },
    { t: cze + 0.3, az: -156, el: 6, d: 38, cel: PK, fov: 28 },
    { t: WLO, az: -148, el: 6, d: 36, cel: PK, fov: 28 },
    { t: O4 + 0.6, az: -143, el: 6, d: 34, cel: PK, fov: 28 },
  ]
  const wys3 = (t: number) => 8 * k(t, WYJ, WYJ + 0.4, OUT) * (1 - k(t, WLO - 0.46, WLO, IN))
  const p3: Poza = (d, t) => {
    const c = lot(t, k3)
    d.dod.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v))
    d.dod.sciana(TYLNE.p, TYLNE.y)
    if (t < WYL) panel(d, ZLE)
    else panel(d, CIEMNA)
    kabelDo(d, przy(wys3(t) + 0.12 * Math.abs(drga(t, WLO, 7, 9))))
    return { kadr: c, ust: jasno({ ...cien(c), klucz: [-18, 40, -40] }) }
  }
  B.ujecie({ od: O3 + ZAK, poza: p3 })
  const kon5 = T(3, 'podłącz') - 0.06
  const h5 = (t: number): Wys => slupki((i) => 1080 * 0.27 * k(t, cze + 0.19 * i, cze + 0.19 * i + 0.26, SPR) * (1 - k(t, kon5 + 0.025 * i, kon5 + 0.025 * i + 0.26, IN)))
  nakl(cze - 0.02, kon5 + 0.5, (t) => <Slupki h={h5(t)} kol={TUSZ} czolo="#FFFFFF" rozm={190} tx={['1', '2', '3', '4', '5']} />)
  const hN = (a: number, b: number, src: number, poz = 0.2) => (t: number): Wys => {
    const w = fala(t, a, src, { dl: 0.36, co: 0.05, e: OUT })
    return slupki((i) => 1080 * poz * w[i] * (1 - k(t, b + 0.02 * i, b + 0.02 * i + 0.22, IN)))
  }
  const hW3 = hN(WLO, O4 - 0.2, 2)
  nakl(WLO, O4 + 0.2, (t) => <Slupki h={hW3(t)} kol={SPOK} />)
  B.napis('wyłącz drukarkę', T(3, 'wyłącz') + 0.1, T(3, 'wyjmij') - 0.1)
  B.napis('wyjmij kabel z gniazdka', T(3, 'wyjmij') - 0.02, cze - 0.06)
  B.napis('pięć sekund', cze + 0.04, kon5 + 0.02)
  B.napis('podłącz z powrotem', kon5 + 0.1, O4 - 0.06)
  B.dz('przelacznik', WYL, 1)
  B.dz('szum', WYL + 0.2, 0.5)
  B.dz('wysun', WYJ + 0.08, 0.8)
  for (let i = 0; i < N; i++) B.dz('licznik', cze + 0.19 * i + 0.1, 0.5)
  B.dz('wtyczka', WLO, 1)
  B.dz('prad', WLO + 0.12, 0.5)

  // ═════ 4. Błąd wraca; z listwy prosto do ściany ═════
  const wra = T(4, 'wraca')
  const O5 = T(4, 'podłącz') - 0.2
  const inn = T(4, 'innego')
  const sci = T(4, 'ściany')
  const bez = T(4, 'bez')
  const PODN = inn - 0.14
  const DOSC = sci + 0.04 // wtyczka w ścianie
  const k4: Kl[] = [
    { t: O4, az: -17, el: 5, d: 19, cel: ED, fov: 28 },
    { t: O5 + 0.5, az: -6, el: 4, d: 14, cel: ED, fov: 28 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    zly(d)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  B.ujecie({ od: O4, doo: O5 + 0.8, poza: p4, sc: wGore(O4, 1) })
  nakl(O4, O4 + 0.7, (t) => <Czola h={fala(t, O4, 1).map((x) => 1090 * x)} kol={TUSZ} />, p4)
  const O6 = S(5) + 0.02
  const k5: Kl[] = [
    { t: O5, az: -158, el: 16, d: 104, cel: [15, 7, -31], fov: 28 },
    { t: PODN, az: -164, el: 14, d: 92, cel: [16, 7, -32], fov: 28 },
    { t: DOSC, az: -156, el: 12, d: 74, cel: [24, 8.6, -34], fov: 28 },
    { t: O6 + 0.5, az: -150, el: 12, d: 80, cel: [19, 7.6, -32], fov: 28 },
  ]
  const q5 = (t: number): Konc => {
    const x = k(t, PODN + 0.18, DOSC - 0.42, IOQ)
    if (x < 1) return mieszK(wListwie(7 * k(t, PODN, PODN + 0.3, OUT)), przy(9), x, 5)
    return przy(9 * (1 - k(t, DOSC - 0.42, DOSC, IN)) + 0.12 * Math.abs(drga(t, DOSC, 7, 9)))
  }
  const sr5 = (t: number): V3[] => {
    const x = k(t, PODN, DOSC, IO)
    const A: V3[] = [[Z[0] + 1, 0.5, Z[2] - 24], [4, 0.5, -48], [13, 6, -58]]
    return A.map((p, i) => lerp3(p, sTyl[i], x))
  }
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    panel(d, ZLE)
    d.dod.sciana(TYLNE.p, TYLNE.y)
    kabelDo(d, q5(t), sr5(t))
    // listwa odjeżdża do widza, z kabla zostaje tylko ten do ściany
    const x = k(t, bez - 0.02, bez + 0.66, IN)
    if (x < 1) {
      const [ox, oz] = [-34 * x, -80 * x]
      const o = d.dod
      o.listwa.visible = o.kabelListwy.m.visible = true
      o.listwa.position.set(LISTWA[0] + ox, LISTWA[1] + 0.1 * Math.abs(drga(t, PODN, 8, 8)), LISTWA[2] + oz)
      o.listwa.rotation.y = Math.PI
      o.kabelListwy.ustaw([[LISTWA[0] + 13 + ox, 1.6, LISTWA[2] + oz], [LISTWA[0] + 24 + ox, 0.5, LISTWA[2] - 8 + oz], [LISTWA[0] + 46 + ox, 0.5, LISTWA[2] - 20 + oz], [LISTWA[0] + 110 + ox, 0.5, LISTWA[2] - 30 + oz]])
    }
    return { kadr: c, ust: jasno({ ...cien(c), klucz: [-18, 46, -34], cienR: 44, cienCel: [16, 8, -30] }) }
  }
  B.ujecie({ od: O5, doo: O6 + 0.4, poza: p5, sc: wDol(O5, 2) })
  nakl(O5, O5 + 0.7, (t) => <Czola h={fala(t, O5, 2).map((x) => 1080 * (1 - x))} kol={TUSZ} />, p5)
  // w listwie poziom jest nierówny, po wyjęciu wtyczki spada, w ścianie staje równo
  const hZ = (t: number): Wys => slupki((i) => 1080 * (0.12 + 0.045 * skok(t, i)) * k(t, O5 + 0.3 + 0.03 * i, O5 + 0.6 + 0.03 * i, OUT) * (1 - k(t, PODN + 0.03 * i, PODN + 0.24 + 0.03 * i, IN)))
  nakl(O5 + 0.28, PODN + 0.5, (t) => <Slupki h={hZ(t)} kol={CZERW} />)

  // ═════ 5. Inny kabel: słupki zakrywają kadr, stary kabel wychodzi, wchodzi nowy ═════
  const STARY = T(5, 'spróbuj') - 0.04
  const NOWY = T(5, 'kabla') + 0.1
  const O7 = T(6, 'drukarka') - 0.4
  /** równy poziom: a = napięcie wraca, zakrycie kadru w chwili zk, spadek w chwili sp */
  const hR = (a: number, src: number, zk: number, sp: number, poz: number) => (t: number): Wys => {
    const w = fala(t, a, src, { dl: 0.36, co: 0.05, e: OUT })
    return slupki((i) => {
      const f = k(t, zk + 0.03 * i, zk + 0.03 * i + 0.24, IO) * (1 - k(t, zk + ZAK + 0.04 * i, zk + ZAK + 0.34 + 0.04 * i, IO))
      return 1080 * lerp(poz * w[i], 1.02, f) * (1 - k(t, sp + 0.03 * i, sp + 0.03 * i + 0.26, IN))
    })
  }
  const hW5 = hR(DOSC, 1, O6, STARY, 0.13)
  nakl(DOSC, STARY + 0.5, (t) => <Slupki h={hW5(t)} kol={SPOK} />)
  const k6: Kl[] = [
    { t: O6, az: -148, el: 13, d: 56, cel: [Z[0] + 1, Z[1] + 1.6, Z[2] - 5], fov: 28 },
    { t: NOWY, az: -158, el: 11, d: 43, cel: [Z[0] + 1, Z[1] + 1, Z[2] - 5], fov: 28 },
    { t: O7 + 0.5, az: -163, el: 11, d: 40, cel: [Z[0] + 1, Z[1] + 1, Z[2] - 5], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    panel(d, CIEMNA)
    const st = k(t, STARY, STARY + 0.42, IN)
    const no = k(t, STARY + 0.34, NOWY, OUT)
    // stary kabel wyjeżdża w prawo poza kadr, nowy (jaśniejszy) wjeżdża z tej samej strony
    const nowy = t > STARY + 0.42
    const w = nowy ? 46 * (1 - no) : 46 * st
    if (nowy) (d.dod.kabelZas.m.material as THREE.MeshPhysicalMaterial).color.set('#C3CAD0')
    kabelDo(d, przy(0), [[Z[0] + 3, 0.5, Z[2] - 26 - w], [8, 0.4, -50 - w], [24, 0.6, -56 - w]], w)
    return { kadr: c, ust: jasno({ ...cien(c), klucz: [-18, 40, -40] }) }
  }
  B.ujecie({ od: O6 + ZAK, doo: O7 + 0.7, poza: p6 })
  const hW6 = hN(NOWY, O7 - 0.1, 3, 0.13)
  nakl(NOWY, O7 + 0.3, (t) => <Slupki h={hW6(t)} kol={SPOK} />)
  B.napis('błąd wraca', wra - 0.06, O5 + 0.02)
  B.napis('inne gniazdko', inn - 0.04, T(4, 'prosto') - 0.14)
  B.napis('prosto do ściany', T(4, 'prosto') - 0.04, bez - 0.14)
  B.napis('bez listwy i przedłużacza', bez - 0.02, O6 + 0.02)
  B.napis('inny kabel zasilający', T(5, 'innego') - 0.04, O7 + 0.02)
  B.dz('prad', O4 + 0.1, 0.6)
  B.dz('uderzenie', O4 + 0.42, 0.9)
  B.dz('szum', O5 + 0.2, 0.5)
  B.dz('wysun', PODN + 0.08, 0.8)
  B.dz('wtyczka', DOSC, 1)
  B.dz('szum', bez + 0.3, 0.6)
  B.dz('szum', O6 + 0.2, 0.5)
  B.dz('wysun', STARY + 0.12, 0.7)
  B.dz('wtyczka', NOWY, 1)

  // ═════ 6. GORĄCA; klocki po bokach i pod drukarką opadają: wolne miejsce z każdej strony ═════
  const gor = T(6, 'gorąca')
  const zos = T(6, 'zostaw')
  const mie = T(6, 'wolne') - 0.06
  const nic = T(6, 'nic')
  const O8 = S(7) - 0.06
  const PODK = 5.4
  const LAD = T(6, 'nią') + 0.16 // drukarka staje na podłodze
  const k7: Kl[] = [
    { t: O7, az: -20, el: 7, d: 152, cel: [0, 23.4, 0], fov: 28 },
    { t: gor - 0.1, az: -13, el: 7, d: 141, cel: [0, 24.4, 0], fov: 28 },
    { t: zos + 0.4, az: -10, el: 7, d: 139, cel: [0, 24.4, 0], fov: 28 },
    { t: LAD, az: 8, el: 6, d: 122, cel: [0, 17, 0], fov: 28 },
    { t: O8 + 0.6, az: 13, el: 6, d: 118, cel: [0, 17, 0], fov: 28 },
  ]
  const w7 = haslo({ tx: 'GORĄCA', ref: lot((gor + zos) / 2, k7, { dryf: 0 }), gora: GORA200 + PODK, szer: 0.7 })
  const bok7 = (t: number, i: number) => 26 * (1 - k(t, mie + 0.24 * i, mie + 0.24 * i + 0.62, IOQ))
  const p7 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k7)
    zly(d)
    const y = PODK * (1 - k(t, LAD - 0.36, LAD, IN))
    d.g.position.y = y + 0.12 * Math.abs(drga(t, LAD, 6, 8))
    klocek(d, 0, 0, 0, 33, y, 52)
    klocek(d, 1, -25.6, -2, 16, bok7(t, 0), 40)
    klocek(d, 2, 25.6, -2, 16, bok7(t, 1), 40)
    const u = z ? oknoSlowa(t, gor - 0.08, zos + 0.5) : 0
    if (u > 0.003) w7(d, c, u, '#FFFFFF', { dy: -0.9 * (1 - k(t, gor - 0.08, gor + 0.18, OUT)) })
    return { kadr: c, ust: (z ? czerwono : jasno)(cien(c)) }
  }
  const p7z = p7(true)
  const p7j = p7(false)
  const O7b = zos - 0.06
  B.ujecie({ od: O7, doo: O7b + 0.8, poza: p7z, sc: wGore(O7, 3) })
  nakl(O7, O7 + 0.7, (t) => <Czola h={fala(t, O7, 3).map((x) => 1090 * x)} kol={TUSZ} />, p7z)
  B.ujecie({ od: O7b, doo: O8 + 0.7, poza: p7j, sc: wDol(O7b, 2, { dl: 0.36 }) })
  nakl(
    mie + 0.4,
    nic + 0.2,
    (t, c) => {
      const kr = 1 - k(t, nic - 0.1, nic + 0.1)
      return (
        <>
          {[-1, 1].map((s, i) => {
            const [a, b] = [naEkran(c, [s * 15, 12, 4]), naEkran(c, [s * 33, 12, 4])]
            const y = (a[1] + b[1]) / 2
            const [l, p] = s < 0 ? [b[0], a[0]] : [a[0], b[0]]
            return <Odstep key={s} a={[l, y]} b={[p, y]} x={k(t, mie + 0.24 * i + 0.5, mie + 0.24 * i + 0.8, OUT)} kryc={kr} />
          })}
        </>
      )
    },
    p7j
  )
  B.napis('wolne miejsce z każdej strony', mie + 0.02, nic - 0.14)
  B.napis('nic pod drukarką', nic, O8 + 0.02)
  B.dz('uderzenie', gor + 0.04, 0.9)
  B.dz('szum', O7 + 0.2, 0.5)
  B.dz('szum', O7b + 0.16, 0.4)
  B.dz('powietrze', mie + 0.3, 0.6)
  B.dz('powietrze', mie + 0.56, 0.6)
  B.dz('uderzenie', LAD, 1)

  // ═════ 7. Nowsze oprogramowanie: słupki napełniają się po kolei, potem strona z programem ═════
  const now = T(7, 'nowsze')
  const pro = T(7, 'program')
  const zna = T(7, 'znajdziesz')
  const zak = T(7, 'zakładce')
  const MOC = S(8) + 0.5
  const O9 = MOC - 0.72 // widok panelu
  const MON: V3 = [-47, 0, -6]
  const M = monitorOkien(MON, 0.12)
  // monitor trochę niżej w kadrze, żeby napis u góry nie dotykał ramki
  const nizej = (q: Kl): Kl => ({ ...q, cel: [q.cel[0], q.cel[1] + 1.3, q.cel[2]], fov: 27 })
  const k8: Kl[] = [
    { t: O8, az: -4, el: 7, d: 172, cel: [-21, 19, 0], fov: 28 },
    { t: pro - 0.2, az: 3, el: 6, d: 150, cel: [-23, 18.6, 0], fov: 28 },
    nizej(M.kam(zna - 0.02, 920, 72, { az: 5 })),
    nizej(M.kam(O9 + 0.5, 920, 64, { az: 9 })),
  ]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    zly(d)
    const y = -240 * k(t, T(7, 'stronie') - 0.1, zak + 0.5, IO)
    d.op.pokazMonitor(MON, 0.12, { warstwy: [{ img: 'strona-sterowniki', x: 0, y, w: STRONA.w }] })
    return { kadr: c, ust: jasno({ ...cien(c), cienR: 60, cienCel: [-22, 12, 0] }) }
  }
  B.ujecie({ od: O8 + ZAK, poza: p8 })
  const h8 = (t: number): Wys =>
    slupki((i) => {
      const f = k(t, O8 + 0.03 * i, O8 + 0.03 * i + 0.24, IO) * (1 - k(t, O8 + ZAK + 0.04 * i, O8 + ZAK + 0.34 + 0.04 * i, IO))
      const w = 0.12 * k(t, now + 0.2 * i, now + 0.2 * i + 0.3, SPR) * (1 - k(t, pro - 0.14 + 0.03 * i, pro + 0.14 + 0.03 * i, IN))
      return 1080 * Math.max(1.02 * f, w)
    })
  nakl(O8, pro + 0.4, (t) => <Slupki h={h8(t)} kol={SPOK} />)
  B.napis('nowsze oprogramowanie', now - 0.02, pro - 0.1)
  B.napis('program do wgrywania', pro + 0.04, zna - 0.1)
  B.napis('serwis-zebry.pl/sterowniki', zna + 0.1, O9 + 0.06)
  B.dz('szum', O8 + 0.2, 0.5)
  for (let i = 0; i < N; i++) B.dz('klik', now + 0.2 * i + 0.14, 0.4)
  B.dz('szum', pro + 0.3, 0.5)
  B.dz('szum', zak, 0.3)

  // ═════ 8. Zielone słupki rosną od diody STATUS: PRINTER READY; GOTOWE, wszystkie części na równym poziomie ═════
  const got = T(8, 'gotowe')
  const O10 = T(9, 'błąd') - 0.36 // błąd zostaje
  const WG = got - 0.1
  const k9: Kl[] = [
    { t: O9, az: -16, el: 5, d: 19, cel: ED, fov: 28 },
    { t: MOC + 0.4, az: -7, el: 4, d: 14, cel: ED, fov: 28 },
    { t: T(8, 'printer') + 0.1, az: 0, el: 4, d: 12.4, cel: ED, fov: 28 },
    { t: WG - 0.02, az: 15, el: 6, d: 122, cel: [0, 18.6, 0], fov: 28 },
    { t: O10 + 0.4, az: 21, el: 6, d: 118, cel: [0, 18.6, 0], fov: 28 },
    { t: O10 + 1.4, az: 24, el: 6, d: 114, cel: [0, 18.6, 0], fov: 28 },
  ]
  const w9 = haslo({ tx: 'GOTOWE', ref: lot((WG + O10) / 2, k9, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const p9 = (s: 'start' | 'ok' | 'zle'): Poza => (d, t) => {
    const c = lot(t, k9)
    if (s === 'zle') zly(d)
    else {
      panel(d, s === 'ok' ? GOTOWA : poWlaczeniu200(1))
      d.lcd(s === 'ok' ? RDY : { logo: true })
      const p = s === 'ok' ? bieg(t, WG - 0.1, O10, 12) : 0
      d.etykiety({ posuw: p, wystaje: 0.6 + Math.min(11, p), druk: p > 0 ? 'druk' : 'puste', ugiecie: 0.8 })
    }
    if (s === 'zle') d.etykiety({ posuw: bieg(O10, WG - 0.1, O10, 12), wystaje: 0.6 + Math.min(11, bieg(O10, WG - 0.1, O10, 12)), druk: 'druk', ugiecie: 0.8 })
    const u = s === 'ok' ? oknoSlowa(t, WG, O10 + 0.8) : 0
    if (u > 0.003) w9(d, c, u, '#FFFFFF', { dy: -0.9 * (1 - k(t, WG, WG + 0.26, OUT)) })
    return { kadr: c, ust: s === 'ok' ? zalane(ZIEL, cien(c)) : s === 'zle' ? czerwono(cien(c)) : jasno(cien(c)) }
  }
  const p9s = p9('start')
  B.ujecie({ od: O9, doo: MOC + 0.8, poza: p9s, sc: wDol(O9, 2, { dl: 0.4 }) })
  const p9g = p9('ok')
  const srcG = kol(lot(MOC, k9), LED(0))
  const OG = { dl: 0.46, co: 0.05 }
  B.ujecie({ od: MOC, doo: O10 + 0.9, poza: p9g, sc: wGore(MOC, srcG, OG) })
  nakl(O9, O9 + 0.6, (t) => <Czola h={fala(t, O9, 2, { dl: 0.4 }).map((x) => 1080 * (1 - x))} kol={TUSZ} />, p9s)
  const hG = (t: number): Wys => slupki((i) => 1080 * 0.125 * k(t, WG + 0.06 + 0.04 * i, WG + 0.36 + 0.04 * i, SPR) * (1 - k(t, O10 - 0.1, O10 + 0.12, IN)))
  nakl(WG, O10 + 0.3, (t) => <Slupki h={hG(t)} kol="#0C6B35" czolo="#FFFFFF" tx={CZESCI} rozm={50} />)
  B.napis('komunikat na ekranie', T(8, 'ekranie') + 0.1, T(8, 'ready') + 0.1)
  B.dz('szum', O9 + 0.2, 0.4)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.1, 1)
  B.dz('klik', T(8, 'printer'), 0.4)
  B.dz('uderzenie', WG + 0.04, 0.9)
  B.dz('druk', WG, 0.35, { dl: O10 - WG })

  // ═════ 9. Błąd zostaje: słupki znowu skaczą; zasilacz do wymiany, w środku wysokie napięcie; na końcu równy poziom ═════
  const zas9 = T(9, 'zasilacz')
  const wym = T(9, 'wymienić')
  const otw = T(9, 'otwieraj')
  const wyso = T(9, 'wysokie')
  const zgl = T(9, 'zgłoś')
  const O11 = zas9 - 0.2
  const p9b = p9('zle')
  const srcR = kol(lot(O10, k9), LED(0))
  // czerwone słupki rosną nierówno: wyprzedzają się i cofają, zanim zaleją kadr
  const h10 = (t: number): Wys => {
    const f = fala(t, O10, srcR, { dl: 0.5, co: 0.04, e: IO })
    return slupki((i) => (f[i] <= 0 ? 0 : 1090 * f[i] + 150 * skok(t, i) * Math.sin(Math.PI * f[i])))
  }
  B.ujecie({ od: O10, doo: O11 + 0.8, poza: p9b, sc: (t) => pod(h10(t)) })
  const k11: Kl[] = [
    { t: O11, az: -54, el: 8, d: 124, cel: [-2, 14, -2], fov: 28 },
    { t: wym, az: -66, el: 7, d: 104, cel: [-4, 14, -3], fov: 28 },
    { t: otw, az: -72, el: 7, d: 98, cel: [-4, 14.6, -3], fov: 28 },
    { t: wyso - 0.1, az: -74, el: 6, d: 104, cel: [-4, 21, -2], fov: 28 },
    { t: zgl + 0.5, az: -78, el: 6, d: 101, cel: [-4, 21, -2], fov: 28 },
  ]
  const w11 = haslo({ tx: 'WYSOKIE NAPIĘCIE', ref: lot((wyso + zgl) / 2, k11, { dryf: 0 }), gora: GORA200, szer: 0.9 })
  const O12 = T(9, 'bo') - 0.04 // czerwony poziom rośnie do pełna
  const p11 = (z: boolean): Poza => (d, t) => {
    const c = lot(t, k11)
    zly(d)
    const u = z ? oknoSlowa(t, wyso - 0.08, zgl + 0.6) : 0
    if (u > 0.003) w11(d, c, u, '#FFFFFF', { dy: -0.9 * (1 - k(t, wyso - 0.08, wyso + 0.18, OUT)) })
    return { kadr: c, ust: (z ? czerwono : jasno)(cien(c)) }
  }
  const p11j = p11(false)
  const p11z = p11(true)
  B.ujecie({ od: O11, doo: O12 + 0.8, poza: p11j, sc: wDol(O11, 1, { dl: 0.38 }) })
  nakl(O11, O11 + 0.6, (t) => <Czola h={fala(t, O11, 1, { dl: 0.38 }).map((x) => 1080 * (1 - x))} kol={TUSZ} />, p11j)
  B.ujecie({ od: O12, doo: zgl + 0.6, poza: p11z, sc: wGore(O12, 1, { dl: 0.4 }) })
  const STZ = wym - 0.16 // stary zasilacz wyjeżdża tyłem
  const KZ = zgl - 0.16
  nakl(
    O11 + 0.3,
    KZ + 0.4,
    (t, c) => {
      const st = k(t, STZ, STZ + 0.5, IN)
      const no = k(t, STZ + 0.36, STZ + 0.9, OUT)
      const kon = 1 - k(t, KZ - 0.16, KZ + 0.02, IN)
      return (
        <>
          {st < 1 && <Zasilacz c={c} dz={-74 * st} we={k(t, O11 + 0.36, O11 + 0.62, SPR)} h={(i) => 0.55 + 0.36 * skok(t, i)} kol={CZERW} />}
          {no > 0 && <Zasilacz c={c} dz={-74 * (1 - no)} we={kon} h={() => 0.7} kol={ZIEL} uwaga={k(t, O12 + 0.1, O12 + 0.4, SPR)} />}
        </>
      )
    },
    p11z
  )
  B.napis('błąd zostaje', T(9, 'zostaje') + 0.06, O11 + 0.02)
  B.napis('wymiana zasilacza', wym - 0.04, T(9, 'nie') - 0.12)
  B.napis('nie otwieraj zasilacza', T(9, 'nie') - 0.02, wyso - 0.2)
  B.dz('prad', O10 + 0.2, 0.8)
  B.dz('uderzenie', O10 + 0.54, 0.9)
  B.dz('szum', O11 + 0.16, 0.5)
  B.dz('klik', O11 + 0.44, 0.6)
  B.dz('szum', STZ + 0.3, 0.6)
  B.dz('kaseta', STZ + 0.88, 0.7)
  B.dz('prad', O12 + 0.1, 0.8)
  B.dz('uderzenie', wyso - 0.02, 1)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: LED(0), reszta: (d) => d.lcd(RDY) })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  const OK = { dl: 0.5, co: 0, e: IOQ }
  kon.sc = wGore(kon.od, 0, OK)
  nakl(kon.od, kon.od + 0.6, (t) => <Czola h={fala(t, kon.od, 0, OK).map((x) => 1090 * x)} kol={TUSZ} />, kon.poza)
  return q
}

export const Zt230BladZasilania = utworzFilm('ZT230', film, ['strona-sterowniki'])

