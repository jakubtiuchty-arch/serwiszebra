import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { DRUK, monitorOkien, otworz, warstwa } from '../zd220/okna'
import { Kursor, Obwod, Strzalka } from '../zd220/kableNakladki'
import { CZERW, jasno, lerp3, lot, type Kl } from './Film'
import type { StanLcd } from './lcd200'
import { CZERWONY, ET_X, PODKLAD, SKOK, SZER, WALEK, tor, type Drukarka } from './model'
import { GORA200, GOTOWA, KL, Lcd, PODK, RDY, bezObudowy, kadry200, menu200, poz, prostokat } from './Zestaw200'
import { CZ, ZIEL, ZOLTE, bl, cien, czyscWalek, haslo, miesz, oknoSlowa, otwarta, panel, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, zamknij, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Etykiety odrywają się w złym miejscu (ZT220 i ZT230): listwa stoi, a przerwa między etykietami nie trafia na nią.
// Motyw: linia oderwania. Ząbkowana jak listwa, papierowa, zawsze w miejscu listwy w kadrze. Kadr rozrywa się wzdłuż niej:
// w usterce krzywo, od lewej do prawej, przez środek wydruku; im bliżej przerwy trafia, tym równiej; po naprawie obie połowy
// rozchodzą się prosto. Na drukarce ta sama linia leży na listwie: czerwona na wydruku, zielona w przerwie.

const W = 1920
const HH = 1080
const LIS_Y = 12.45
const LIS_Z = 19.02
/** środek krawędzi odrywania */
const KRAW: V3 = [ET_X + SZER / 2, LIS_Y, LIS_Z]
/** ile brakuje do przerwy na początku filmu (cm) i ile cm przesuwa jeden punkt ustawienia (203 dpi) */
const BRAK = -1.125
const PUNKT = 0.0125
type P2 = [number, number]

const stan = (d: Drukarka, st: St[], lcd: StanLcd = RDY) => {
  panel(d, st)
  if (d.wersja === 'ZT230') d.lcd(lcd)
}
const tri = (x: number) => Math.abs((((x % 1) + 1) % 1) - 0.5) * 2 - 0.5
/** poszarpany brzeg papieru: drobne ząbki listwy, a przy złym oderwaniu (zle = 1) jeszcze nierówny, falujący przebieg; -0,5..0,5 */
const nierowno = (x: number, sd: number) => 0.55 * tri(1.7 * x + sd) + 0.3 * tri(4.3 * x + 1.7 * sd) + 0.15 * tri(11.9 * x + 2.3 * sd)

// ───────────────────────── oderwane kawałki etykiet ─────────────────────────

type Brzeg = (x: number) => number
/** brzeg po oderwaniu w cm wzdłuż taśmy (x w cm od lewej krawędzi) */
const brzegCm = (zle: number, sd: number): Brzeg => (x) => 0.085 * tri(x / 0.42) + zle * 0.52 * nierowno(x / SZER, sd)
const [NX, NS] = [100, 44]
/** kawałek taśmy z etykietami od s = a do s = b z poszarpanymi brzegami; pod nadrukiem wystają białe włókna papieru */
class Kawalek {
  g = new THREE.Group()
  private sr = new THREE.Group()
  private geo = [new THREE.BufferGeometry(), new THREE.BufferGeometry()]
  constructor(d: Drukarka) {
    const I: number[] = []
    for (let i = 0; i < NS; i++)
      for (let j = 0; j < NX; j++) {
        const a = i * (NX + 1) + j
        I.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2)
      }
    for (const g of this.geo) {
      for (const [n, w] of [['position', 3], ['normal', 3], ['uv', 2]] as const) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array((NS + 1) * (NX + 1) * w), w))
      g.setIndex(I)
    }
    const M = [
      new THREE.MeshStandardMaterial({ map: d.teks.druk, roughness: 0.62, side: THREE.FrontSide }),
      new THREE.MeshStandardMaterial({ color: '#FBFAF5', roughness: 0.9, side: THREE.FrontSide }),
      new THREE.MeshStandardMaterial({ color: PODKLAD, roughness: 0.6, side: THREE.BackSide }),
    ]
    M.forEach((m, i) => {
      const s = new THREE.Mesh(this.geo[Math.min(i, 1)], m)
      s.castShadow = s.receiveShadow = true
      s.frustumCulled = false
      this.sr.add(s)
    })
    this.g.add(this.sr)
    this.g.visible = false
  }
  /** os = punkt, wokół którego kawałek się obraca */
  ustaw(a: number, b: number, bA: Brzeg | null, bB: Brzeg | null, posuw: number, ug: number, os: V3 = [0, 0, 0]) {
    this.g.visible = b - a > 0.05
    if (!this.g.visible) return
    this.sr.position.set(-os[0], -os[1], -os[2])
    this.g.position.set(...os)
    this.g.rotation.set(0, 0, 0)
    this.geo.forEach((geo, w) => {
      const [P, N, U] = ['position', 'normal', 'uv'].map((n) => geo.attributes[n] as THREE.BufferAttribute)
      for (let j = 0; j <= NX; j++) {
        const x = (SZER * j) / NX
        const wl = w ? 0.07 + 0.09 * (nierowno(x / 2.1, 0.7) + 0.5) : 0
        const s0 = a + (bA ? bA(x) - wl * 0.4 : 0)
        const s1 = b + (bB ? bB(x) + wl : 0)
        for (let i = 0; i <= NS; i++) {
          const s = lerp(s0, s1, i / NS)
          const [z, y] = tor(s, ug)
          const [za, ya] = tor(s - 0.03, ug)
          const [zb, yb] = tor(s + 0.03, ug)
          const h = Math.hypot(zb - za, yb - ya) || 1
          const [nz, ny] = [-(yb - ya) / h, (zb - za) / h]
          const n = i * (NX + 1) + j
          const o = w ? -0.012 : 0.004
          P.setXYZ(n, ET_X + x, y + ny * o, z + nz * o)
          N.setXYZ(n, 0, ny, nz)
          U.setXY(n, j / NX, (posuw - s) / SKOK)
        }
      }
      P.needsUpdate = N.needsUpdate = U.needsUpdate = true
    })
  }
}
type Wlasne = { czolo: Kawalek; lec: Kawalek[]; plamy: THREE.Mesh[] }
const WL = new WeakMap<Drukarka, Wlasne>()
const wlasne = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const czolo = new Kawalek(d)
  const lec = [new Kawalek(d), new Kawalek(d), new Kawalek(d)]
  ;[czolo, ...lec].forEach((q) => d.g.add(q.g))
  // klej na listwie odrywania
  const klej = new THREE.MeshPhysicalMaterial({ color: '#B08F4E', roughness: 0.18, clearcoat: 1 })
  let z = 23
  const los = () => (z = (z * 16807) % 2147483647) / 2147483647
  los()
  const plamy = Array.from({ length: 14 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), klej)
    m.userData.x = -3.2 + (i / 13) * 11.2
    m.scale.set(0.2 + 0.28 * los(), 0.05, 0.08 + 0.07 * los())
    m.position.set(m.userData.x, 12.34, 18.72 + 0.16 * los())
    m.receiveShadow = true
    d.g.add(m)
    return m
  })
  const w = { czolo, lec, plamy }
  const ukryj = () => {
    for (const q of [czolo, ...lec]) q.g.visible = false
    for (const m of plamy) m.visible = false
  }
  ukryj()
  d.poZeruj.push(ukryj)
  WL.set(d, w)
  return w
}
/** oderwanie: chwila, posuw taśmy w tej chwili (0 modulo SKOK = przerwa na listwie), zle = 1 krzywo przez wydruk, 0 równo; v = tempo odlotu kawałka */
type Zryw = { t: number; P: number; zle: number; v?: number }
const OS: V3 = [ET_X + SZER, LIS_Y, LIS_Z]
/** taśma wysunięta o P(t) i kolejne oderwania; od = posuw przy oderwaniu sprzed początku sceny; kier = dokąd odlatuje kawałek (cm) */
const odrywane = (d: Drukarka, t: number, P: number, od: number, Z: Zryw[], o: { zle0?: number; kier?: V3; ug?: number } = {}) => {
  const { zle0 = 1, kier = [-34, -12, 14], ug = 0.66 } = o
  const w = wlasne(d)
  const H: Zryw[] = [{ t: -9, P: od, zle: zle0 }, ...Z]
  const n = H.reduce((m, z, i) => (t >= z.t ? i : m), 0)
  const br = (i: number) => brzegCm(H[i].zle, 0.31 + i * 0.37)
  d.etykiety({ posuw: P, wystaje: -0.7, druk: 'druk', ugiecie: ug })
  w.czolo.ustaw(-0.75, P - H[n].P, null, br(n), P, ug)
  for (let i = 1; i <= n; i++) {
    const u = (t - H[i].t) * (H[i].v ?? 1)
    if (u > 0.95) continue
    const q = w.lec[i % 3]
    q.ustaw(0, H[i].P - H[i - 1].P, br(i), br(i - 1), H[i].P, ug, OS)
    // krzywo: rozdarcie idzie od lewej, kawałek wisi jeszcze na prawym rogu; równo: puszcza na całej szerokości naraz
    const kr = H[i].zle
    const f = k(u, 0.2 * kr, 0.72 + 0.12 * kr, IN)
    q.g.rotation.set(0.25 * f, kr * 0.42 * k(u, 0, 0.26, OUT) + 0.3 * kr * f, -0.35 * kr * f)
    q.g.position.set(OS[0] + kier[0] * f, OS[1] + kier[1] * f, OS[2] + (kr < 0.5 ? 0.5 * k(u, 0, 0.12, OUT) : 0) + kier[2] * f)
  }
}

// ───────────────────────── linia oderwania ─────────────────────────

/** ząbkowana linia na listwie drukarki; rysuje się od lewej od chwili od */
const Linia: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; kol: string; drg?: number }> = ({ t, od, doo, kadr, kol, drg = 0 }) => {
  const [a, b] = [naEkran(kadr, [-4.0, LIS_Y, LIS_Z]), naEkran(kadr, [9.0, LIS_Y, LIS_Z])]
  const L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]
  const n = Math.round(L / 13)
  const u = k(t, od, od + 0.32, IO)
  const pt = Array.from({ length: Math.max(2, Math.floor(n * u) + 1) }, (_, i) => {
    const s = (L * i) / n
    const h = (i % 2 ? 8 : -8) + drg
    return `${(a[0] + e[0] * s - e[1] * h).toFixed(1)} ${(a[1] + e[1] * s + e[0] * h).toFixed(1)}`
  }).join('L')
  return (
    <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.06) * (1 - k(t, doo - 0.14, doo)) }}>
      {[['#FFFFFF', 17], [kol, 9]].map(([c, w]) => <path key={w} d={`M${pt}`} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinejoin="round" strokeLinecap="round" />)}
    </svg>
  )
}
/** jak daleko od listwy stoi najbliższa przerwa (cm) */
const doPrzerwy = (P: number) => { const q = ((P % SKOK) + SKOK) % SKOK; return Math.min(q, SKOK - q) }
/** czerwona na wydruku, zielona w przerwie */
const kolLinii = (P: number) => miesz(ZIEL, CZERW, k(doPrzerwy(P), 0.1, 0.26))

type Prosta = [number, number] // wysokość na środku kadru, nachylenie
/** prosta w kadrze, w której leży listwa */
const naListwie = (c: Kadr): Prosta => {
  const [a, b] = [naEkran(c, [ET_X, LIS_Y, LIS_Z]), naEkran(c, [ET_X + SZER, LIS_Y, LIS_Z])]
  const n = Math.max(-0.16, Math.min(0.16, (b[1] - a[1]) / (b[0] - a[0] || 1)))
  const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  return [Math.max(140, Math.min(940, y + n * (960 - x))), n]
}
/**
 * Kadr rozrywa się wzdłuż linii i odsłania nową scenę. Wywołać zaraz po dodaniu nowej sceny.
 * zle = 1: rozdarcie idzie od lewej, dolna połowa wisi na prawym brzegu i odpada; zle = 0: obie połowy rozchodzą się prosto i równo.
 */
const rozerwij = (B: Budowa, t: number, stara: Poza, linia: () => Prosta, o: { zle?: number; dl?: number; sd?: number; g?: number } = {}) => {
  const { zle = 1, dl: DL = 0.66, sd = t, g = 0.9 } = o
  let pam: Prosta | null = null
  const L = () => (pam ??= linia())
  const zab = (x: number) => 17 * tri(x / 26) + zle * 92 * nierowno(x / 1500, sd)
  const y = (x: number) => L()[0] + L()[1] * (x - 960) + zab(x)
  const E = (): P2[] => Array.from({ length: 156 }, (_, i): P2 => [-60 + i * 13, y(-60 + i * 13)])
  const ruch = (tt: number, gora: boolean) => {
    const u = clamp01((tt - t) / DL)
    const s = gora ? 1 : -1
    const kat = s * zle * (gora ? 1.6 * k(u, 0, 0.5, OUT) + 3 * k(u, 0.42, 1, IN) : 5.4 * k(u, 0, 0.52, OUT) + 9 * k(u, 0.42, 1, IN))
    const start = lerp(0.12, gora ? 0.46 : 0.36, zle)
    const dy = -s * ((1 - zle) * 16 * k(u, 0, 0.14, OUT) + (gora ? L()[0] + 330 : HH - L()[0] + 380) * k(u, start, 1, IN))
    return { kat, dy, H: [W + 40, y(W + 40)] as P2 }
  }
  const przen = (q: ReturnType<typeof ruch>) => ([px, py]: P2): P2 => {
    const a = (q.kat * Math.PI) / 180
    const [dx, dy] = [px - q.H[0], py - q.H[1]]
    return [q.H[0] + dx * Math.cos(a) - dy * Math.sin(a), q.H[1] + dx * Math.sin(a) + dy * Math.cos(a) + q.dy]
  }
  const p = (V: P2[]) => V.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join('L')
  for (const gora of [true, false]) {
    B.ujecie({
      od: t,
      doo: t + DL,
      poza: stara,
      sc: () => (gora ? `M-60 -400L${p(E())}L${W + 60} -400Z` : `M-60 ${HH + 400}L${p(E())}L${W + 60} ${HH + 400}Z`),
      styl: (tt) => { const q = ruch(tt, gora); return { transformOrigin: `${q.H[0]}px ${q.H[1].toFixed(1)}px`, transform: `translateY(${q.dy.toFixed(2)}px) rotate(${q.kat.toFixed(3)}deg)` } },
    })
  }
  const id = `r${t.toFixed(2).replace('.', '')}`
  B.N.push({
    od: t,
    doo: t + DL,
    el: (tt) => {
      const e = E()
      const [a, b] = [przen(ruch(tt, true)), przen(ruch(tt, false))]
      const [ea, eb] = [e.map(a), e.map(b)]
      const otw = Math.max(...ea.map((q, i) => eb[i][1] - q[1]))
      const f = clamp01(otw / 36)
      // włókna: z jednej strony dłuższe, z drugiej krótsze, na zmianę
      const wl = (x: number, s: number) => f * (5 + (8 + 20 * zle) * Math.max(0, 0.45 + s * 1.5 * nierowno(x / 420, sd + 0.4)))
      const [wa, wb] = [e.map(([x, yy]): P2 => a([x, yy + wl(x, 1)])), e.map(([x, yy]): P2 => b([x, yy - wl(x, -1)]))]
      return (
        <svg width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <clipPath id={id}><path d={`M${p(ea)}L${p([...eb].reverse())}Z`} /></clipPath>
            <filter id={`${id}f`} x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="15" /></filter>
          </defs>
          <g clipPath={`url(#${id})`}>
            <path d={`M${p(wa.map(([x, yy]): P2 => [x + 6, yy + 14]))}`} fill="none" stroke="#0B1218" strokeOpacity="0.5" strokeWidth="44" filter={`url(#${id}f)`} />
            <path d={`M${p(wb.map(([x, yy]): P2 => [x + 6, yy - 4]))}`} fill="none" stroke="#0B1218" strokeOpacity="0.36" strokeWidth="34" filter={`url(#${id}f)`} />
          </g>
          {[[ea, wa], [eb, wb]].map(([m, n], i) => (
            <g key={i}>
              <path d={`M${p(m)}L${p([...n].reverse())}Z`} fill="#FBFAF5" stroke="#FBFAF5" strokeWidth="2" strokeLinejoin="round" />
              <path d={`M${p(n)}`} fill="none" stroke="#C9C2AF" strokeOpacity={0.8 * f} strokeWidth="2.5" strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      )
    },
  })
  B.dz('oderwij', t + DL * 0.34, g)
}

/** płytka z ustawieniem obok drukarki: w ZT230 prawdziwy ekran TEAR OFF, w ZT220 (nie ma ekranu) sama liczba; wjeżdża z lewej w a, zjeżdża w b */
const Ustawienie: React.FC<{ t: number; a: number; b: number; v: number; ekran: boolean }> = ({ t, a, b, v, ekran }) => {
  // płytka rośnie w miejscu: wsuwana z boku byłaby przez chwilę ucięta brzegiem kadru
  const u = k(t, a, a + 0.26, OUT) * (1 - k(t, b - 0.2, b, IN))
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: HH, opacity: Math.min(1, u * 2.4), transform: `translateY(${(1 - u) * 46}px) scale(${0.86 + 0.14 * u})`, transformOrigin: '384px 785px' }}>
      {ekran ? (
        <Lcd s={poz('TEAR OFF', String(v))} p={prostokat(84, 600, 600)} />
      ) : (
        <div style={{ position: 'absolute', left: 84, top: 620, width: 600, height: 330, boxSizing: 'border-box', background: '#FFFFFF', borderRadius: 30, padding: '30px 44px', color: TUSZ, boxShadow: '0 22px 50px rgba(19,32,43,.3)' }}>
          <div style={{ fontSize: 52, fontWeight: 650, letterSpacing: '-0.022em', whiteSpace: 'pre' }}>pozycja odrywania</div>
          <div style={{ fontSize: 184, fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{v}</div>
        </div>
      )}
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)
  const Z230 = B.H.w === 'ZT230'
  const ujecie = (u: Ujecie) => { B.ujecie(u); return u }
  /** suma kolejnych przesunięć taśmy [od, do, ile cm] */
  const posuw = (P0: number, R: [number, number, number, ((x: number) => number)?][]) => (t: number) => R.reduce((s, [a, b, ile, e]) => s + ile * k(t, a, b, e ?? IO), P0)

  // ═════ 1. Etykieta wychodzi i odrywa się w połowie napisu ═════
  const s2 = S(2)
  const c2 = s2 - 0.12
  const ZA = T(1, 'odrywają') - 0.02
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 114, cel: [0, 21.6, 0], fov: 28 },
    { t: ZA, az: -8, el: 5, d: 103, cel: [0, 22, 0], fov: 28 },
    { t: c2 + 0.7, az: 2, el: 5, d: 99, cel: [0, 22, 0], fov: 28 },
  ]
  const B1 = 6 * SKOK + BRAK
  const w0 = haslo({ tx: B.H.w, ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const w1 = haslo({ tx: 'ZŁE MIEJSCE', ref: lot(ZA + 1, k1, { dryf: 0 }), gora: GORA200, szer: 0.82 })
  const r1a = ZA - 1.75
  const P1 = posuw(B1, [[r1a - 1.1, r1a - 0.42, SKOK], [r1a + 0.4, r1a + 1.1, SKOK], [ZA + 0.62, ZA + 1.36, SKOK]])
  const Z1: Zryw[] = [{ t: r1a, P: B1 + SKOK, zle: 1 }, { t: ZA, P: B1 + 2 * SKOK, zle: 1 }]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    stan(d, GOTOWA)
    odrywane(d, t, P1(t), B1, Z1)
    w0(d, c, 1 - k(t, ZA - 0.14, ZA - 0.02), TUSZ)
    w1(d, c, oknoSlowa(t, ZA + 0.36, c2 - 0.02), TUSZ)
    return c
  }
  ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  const p1z: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  ujecie({ od: ZA, krag: { p: KRAW, dl: 0.34 }, poza: p1z })
  for (const a of [r1a - 1.1, r1a + 0.4, ZA + 0.62]) B.dz('druk', a, 0.4, { dl: 0.7 })
  B.dz('oderwij', r1a + 0.1, 0.9)
  B.dz('oderwij', ZA + 0.08, 1)
  B.dz('uderzenie', ZA + 0.18, 0.95)

  // ═════ 2–3a. Listwa stoi, przerwa ma stanąć dokładnie na niej; potem miejsce zatrzymania się zmienia ═════
  const prz = T(2, 'przerwa')
  const sta = T(2, 'stanąć')
  const dok = T(2, 'dokładnie')
  const nli = T(2, 'listwie')
  const lis3 = T(3, 'listwy')
  const nie3 = T(3, 'przesuwasz')
  const zmi = T(3, 'zmieniasz')
  const zat = T(3, 'zatrzymuje')
  const et3 = T(3, 'etykieta')
  const c3 = Z230 ? T(3, 'naciśnij') - 0.18 : T(3, 'sterowniku') - 0.3
  const k2: Kl[] = [
    { t: c2, az: -30, el: 20, d: 38, cel: [1.4, 11.6, 19], fov: 28 },
    { t: prz + 0.3, az: -18, el: 25, d: 27, cel: [2.2, 11.7, 19.4], fov: 28 },
    { t: dok, az: -8, el: 27, d: 22, cel: [2.4, 11.9, 19.4], fov: 28 },
    { t: lis3 + 0.3, az: 8, el: 25, d: 24, cel: [2.6, 11.8, 19.4], fov: 28 },
    { t: zmi, az: 18, el: 24, d: 25, cel: [2.6, 11.6, 19.6], fov: 28 },
    { t: c3 + 0.8, az: 34, el: 21, d: 27, cel: [2.6, 11.5, 19.8], fov: 28 },
  ]
  const B2 = 6 * SKOK + BRAK
  const P2f = posuw(B2, [
    [c2 + 0.2, prz + 0.5, SKOK - 1.4],
    [prz + 0.4, dok, 1.4 - BRAK, OUT],
    [zmi - 0.04, zmi + 0.5, -1.7],
    [zmi + 0.62, zat - 0.12, 3.3],
    [zat + 0.02, et3 + 0.1, -1.6 + BRAK],
  ])
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    stan(d, GOTOWA)
    odrywane(d, t, P2f(t), B2, [])
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c2, poza: p2 })
  rozerwij(B, c2, p1z, () => naListwie(lot(c2, k1)), { zle: 1, sd: 0.2 })
  B.N.push({ od: dok - 0.12, doo: c3 + 0.02, el: (t, c) => <Linia t={t} od={dok - 0.12} doo={c3 + 0.02} kadr={c} kol={kolLinii(P2f(t))} /> })
  B.podpis('przerwa', (t) => { const [z, y] = tor(Math.max(0.4, P2f(t) - 6 * SKOK), 0.66); return [ET_X + SZER - 0.3, y, z] }, prz, dok - 0.1, 140, 100)
  B.napis('dokładnie na listwie', dok + 0.02, lis3 - 0.16)
  B.podpis('listwa stoi w miejscu', [8.4, LIS_Y - 0.1, LIS_Z], lis3, zmi - 0.1, -90, 210)
  B.napis('zmieniasz miejsce zatrzymania', zmi, c3 - 0.06)
  B.dz('druk', c2 + 0.2, 0.4, { dl: dok - c2 - 0.3 })
  B.dz('klik', dok, 0.9)
  B.dz('uderzenie', nli, 0.4)
  B.dz('nasun', zmi + 0.2, 0.5)
  B.dz('nasun', zmi + 0.9, 0.5)
  B.dz('klik', et3 + 0.1, 0.8)

  // ═════ 3b. Pozycja odrywania: sterownik na komputerze (ZT220) albo menu na ekranie (ZT230) ═════
  const s4 = S(4)
  const c4 = s4 - 0.12
  let p3: Poza
  if (Z230) {
    const lew = T(3, 'lewy') + 0.24
    const ust = T(3, 'ustawienia') - 0.1
    const pr = T(3, 'znajdź') - 0.02
    const KR = 0.17
    const m = menu200(B, {
      a: c3,
      b: c4 + 0.02,
      opoz: 0.54, // rozdarcie musi najpierw odsłonić panel
      kroki: [
        { t: lew, kl: KL.lewy, lcd: { menu: 0 } },
        { t: ust, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
        ...[poz('PRINT SPEED', '6.0'), poz('MEDIA TYPE', 'GAP/NOTCH'), poz('PRINT METHOD', 'DIRECT THERMAL'), poz('TEAR OFF', '0')].map((lcd, i) => ({ t: pr + i * KR, kl: KL.wPrawo, lcd })),
      ],
    })
    const u = B.U[B.U.length - 1]
    const pm = u.poza
    // w wylocie stoi ta sama etykieta co przed chwilą
    u.poza = (d, t) => { const r = pm(d, t); odrywane(d, t, P2f(99), B2, []); return r }
    p3 = u.poza
    void m
    const POD = { x: 496, y: 128 }
    B.napis('lewy przycisk', lew + 0.1, T(3, 'wejdź') - 0.12, POD)
    B.napis('ustawienia', T(3, 'wejdź') + 0.02, pr - 0.12, POD)
    B.napis('pozycja odrywania', T(3, 'pozycję'), c4 - 0.14, POD)
  } else {
    const ste = T(3, 'sterowniku')
    const kom = T(3, 'komputerze')
    const zna = T(3, 'znajdź')
    const M = monitorOkien([-46, 0, -4], 0.3)
    const OKN = ste - 0.02
    const LISTA = (i: number) => [18, 162 + i * 112.4, 523, 268 + i * 112.4] as const // kolejne pozycje menu z lewej
    const k3: Kl[] = [
      { t: c3, az: 16, el: 9, d: 104, cel: [-10, 18, 2], fov: 28 },
      M.kam(ste + 0.42, 920, 84),
      M.kam(zna, 740, 52, { az: 3 }),
      M.kam(c4 + 0.7, 700, 44, { az: 7 }),
    ]
    p3 = (d, t) => {
      stan(d, GOTOWA)
      odrywane(d, t, P2f(99), B2, [])
      d.op.pokazMonitor([-46, 0, -4], 0.3, { warstwy: t < OKN ? [] : [warstwa('druk-zt220', DRUK, otworz(t, OKN))] })
      const c = lot(t, k3, { dryf: 0.6 })
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-40, 11, 0], cienR: 44 }) }
    }
    ujecie({ od: c3, poza: p3 })
    // ramka przechodzi po pozycjach menu: szukanie ustawienia
    const kon = T(3, 'odrywania') + 0.3
    const RZ = (t: number) => Math.min(6, Math.floor(((t - zna) / (kon - zna)) * 7))
    const cel = (t: number): V3 => { const i = lerp(1.2, 6, k(t, zna - 0.3, kon, (x) => x)); const a = M.srodek(DRUK, LISTA(Math.floor(i))); const b = M.srodek(DRUK, LISTA(Math.min(6, Math.floor(i) + 1))); const q = lerp3(a, b, i % 1); return [q[0] + 3.4, q[1] - 0.2, q[2]] }
    B.N.push({ od: zna - 0.02, doo: c4, el: (t, c) => <Obwod t={t} od={zna - 0.02} doo={c4 - 0.02} kadr={c} P={M.rogi(DRUK, t < kon ? LISTA(Math.max(0, RZ(t))) : [18, 162, 523, 268 + 6 * 112.4])} kol={ZOLTE} ods={5} /> })
    B.N.push({ od: kom, doo: c4, el: (t, c) => <Kursor t={t} od={kom} doo={c4 - 0.02} kadr={c} p={cel(t)} /> })
    B.napis('sterownik na komputerze', ste + 0.02, zna - 0.12, { y: 54 })
    B.napis('pozycja odrywania', T(3, 'pozycję'), c4 - 0.04, { y: 54 })
    B.dz('wysun', c3 + 0.7, 0.4)
    B.dz('wysun', OKN + 0.08, 0.6)
    for (let i = 0; i < 7; i++) B.dz('dotyk', zna + ((kon - zna) * i) / 7, 0.5)
  }
  rozerwij(B, c3, p2, () => naListwie(lot(c3, k2)), { zle: 1, sd: 0.7 })

  // ═════ 4–5. Większa liczba wysuwa, mniejsza cofa; potem małe kroki i próbne etykiety, aż linia trafi w przerwę ═════
  const wie = T(4, 'większa')
  const dal = T(4, 'dalej')
  const mni = T(4, 'mniejsza')
  const sro = T(4, 'środka')
  const zmp = T(5, 'zmieniaj')
  const kaz = T(5, 'każdej')
  const wyd = T(5, 'wydrukuj')
  const ety = T(5, 'etykietę')
  const s6 = S(6)
  const c6 = s6 - 0.12
  // skoki liczby po 10: [chwila, zmiana]
  const TIK: [number, number][] = [
    ...Array.from({ length: 9 }, (_, i): [number, number] => [lerp(wie + 0.12, dal + 0.2, i / 8), 10]),
    ...Array.from({ length: 9 }, (_, i): [number, number] => [lerp(mni + 0.02, sro + 0.1, i / 8), -10]),
    ...[zmp, kaz - 0.04, wyd + 0.08].flatMap((a) => [0, 1, 2].map((i): [number, number] => [a + i * 0.09, 10])),
  ]
  const liczba = (t: number) => TIK.reduce((s, [a, q]) => s + (t >= a ? q : 0), 0)
  const B4 = 6 * SKOK + BRAK
  // w scenie 4 etykieta idzie za liczbą, w scenie 5 nowe ustawienie widać dopiero na następnej wydrukowanej etykiecie
  const F5: [number, number][] = [[zmp + 0.34, zmp + 0.78], [kaz + 0.24, kaz + 0.62], [wyd + 0.32, ety + 0.2]]
  const Z5: Zryw[] = [{ t: kaz - 0.24, P: B4 + SKOK + 30 * PUNKT, zle: 0.8 }, { t: wyd - 0.02, P: B4 + 2 * SKOK + 60 * PUNKT, zle: 0.5 }]
  const P4 = (t: number) =>
    B4 + 10 * PUNKT * TIK.slice(0, 18).reduce((s, [a, q]) => s + Math.sign(q) * k(t, a, a + 0.14, OUT), 0) + F5.reduce((s, [a, b]) => s + (SKOK + 30 * PUNKT) * k(t, a, b, IO), 0)
  const k4: Kl[] = [
    { t: c4, az: 50, el: 17, d: 34, cel: [2.6, 11.4, 19.8], fov: 28 },
    { t: dal, az: 42, el: 19, d: 28, cel: [2.6, 11.4, 20], fov: 28 },
    { t: sro, az: 30, el: 22, d: 28, cel: [2.6, 11.5, 19.8], fov: 28 },
    { t: kaz, az: 12, el: 24, d: 30, cel: [2.5, 11.3, 19.8], fov: 28 },
    { t: c6 + 0.7, az: -4, el: 25, d: 27, cel: [2.4, 11.6, 19.6], fov: 28 },
  ]
  const kadr4 = (t: number) => wBok(lot(t, k4), 0.19)
  const p4: Poza = (d, t) => {
    const c = kadr4(t)
    stan(d, GOTOWA, Z230 ? poz('TEAR OFF', String(liczba(t))) : RDY)
    odrywane(d, t, P4(t), B4 - SKOK, Z5, { kier: [30, -10, 16] })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c4, poza: p4 })
  rozerwij(B, c4, p3, () => [600, -0.03], { zle: 0.85, sd: 1.3 })
  B.N.push({ od: c4 + 0.64, doo: c6 + 0.02, el: (t, c) => <Linia t={t} od={c4 + 0.64} doo={c6 + 0.02} kadr={c} kol={kolLinii(P4(t))} /> })
  B.N.push({ od: c4 + 0.48, doo: c6, el: (t) => <Ustawienie t={t} a={c4 + 0.48} b={c6 - 0.02} v={liczba(t)} ekran={Z230} /> })
  const strz = (od: number, doo: number, na: boolean) =>
    B.N.push({ od, doo, el: (t, c) => { const [a, b] = [naEkran(c, [8.4, 13.1, 19.4]) as P2, naEkran(c, [8.4, 12.9, 24.6]) as P2]; return <Strzalka t={t} od={od} doo={doo} a={na ? a : b} b={na ? b : a} luk={24} /> } })
  strz(T(4, 'wysuwa') - 0.06, mni - 0.12, true)
  strz(T(4, 'cofa') - 0.06, zmp - 0.3, false)
  B.napis('większa liczba wysuwa etykietę', wie, mni - 0.12)
  B.napis('mniejsza cofa ją do środka', mni + 0.02, zmp - 0.2)
  B.napis('zmieniaj po trochu', zmp - 0.04, kaz - 0.14)
  B.napis('po zmianie wydrukuj etykietę', kaz, c6 - 0.06)
  TIK.forEach(([a], i) => i % 2 === 0 && B.dz('dotyk', a, 0.6))
  F5.forEach(([a, b]) => B.dz('druk', a, 0.4, { dl: b - a }))
  Z5.forEach((z) => B.dz('oderwij', z.t + 0.1, 0.8))
  B.dz('klik', ety + 0.2, 1)

  // ═════ 6a. Za każdym razem staje gdzie indziej ═════
  const za6 = T(6, 'za')
  const sta6 = T(6, 'staje')
  const ind = T(6, 'indziej')
  const ska = T(6, 'skalibruj')
  const c6b = ska - 0.04
  const B6 = 6 * SKOK
  // miejsca kolejnych zatrzymań względem przerwy
  const R6 = [1.55, -1.4, 1.1]
  const Q6 = R6.map((r, i) => B6 + (i + 1) * SKOK + r)
  const F6: [number, number][] = [[c6 + 0.2, za6 + 0.3], [sta6 - 0.12, sta6 + 0.3], [ind + 0.08, ind + 0.4]]
  const P6 = (t: number) => F6.reduce((s, [a, b], i) => s + (Q6[i] - (i ? Q6[i - 1] : B6)) * k(t, a, b, IO), B6)
  const Z6: Zryw[] = [{ t: sta6 - 0.24, P: Q6[0], zle: 1 }, { t: ind - 0.17, P: Q6[1], zle: 1, v: 1.9 }]
  const k6: Kl[] = [
    { t: c6, az: -34, el: 22, d: 34, cel: [2, 11.2, 19.6], fov: 28 },
    { t: sta6, az: -20, el: 24, d: 29, cel: [2, 11.3, 19.6], fov: 28 },
    { t: c6b + 0.7, az: 2, el: 25, d: 27, cel: [2.2, 11.4, 19.6], fov: 28 },
  ]
  const drz = (t: number) => F6.reduce((s, [, b]) => s + (t > b ? 7 * drga(t, b, 11, 12) : 0), 0)
  const p6: Poza = (d, t) => {
    const c = lot(t, k6)
    stan(d, GOTOWA)
    odrywane(d, t, P6(t), B6, Z6, { zle0: 0 })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c6, poza: p6 })
  rozerwij(B, c6, p4, () => naListwie(kadr4(c6)), { zle: 0.12, sd: 2.1, dl: 0.56 })
  B.N.push({ od: c6 + 0.5, doo: c6b + 0.02, el: (t, c) => <Linia t={t} od={c6 + 0.5} doo={c6b + 0.02} kadr={c} kol={kolLinii(P6(t))} drg={drz(t)} /> })
  B.napis('za każdym razem inne miejsce', za6, c6b - 0.06)
  F6.forEach(([a, b]) => { B.dz('druk', a, 0.4, { dl: b - a }); B.dz('klik', b, 0.9) })
  Z6.forEach((z) => B.dz('oderwij', z.t + 0.1, 0.9))

  // ═════ 6b. PAUSE i CANCEL przez dwie sekundy ═════
  const pau = T(6, 'pauzy')
  const dwi = T(6, 'dwie')
  const s7 = S(7)
  const c7 = s7 - 0.12
  const [H1, H2] = [pau - 0.2, pau + 1.8]
  const { PAN, DP } = kadry200(B.H)
  const [DO, DY] = Z230 ? [1, -0.3] : [1.2, -0.95] // w ZT220 panel jest niski: cały napis ZEBRA ZT220 zostaje w kadrze
  const k6b: Kl[] = [
    { t: c6b, az: -20, el: 8, d: 78, cel: [-3, 18.5, 12], fov: 28 },
    { t: ska + 0.9, az: -10, el: 6, d: DP * 1.5 * DO, cel: [PAN[0] + 1.2, PAN[1] + DY, PAN[2]], fov: 28 },
    { t: H1, az: -4, el: 5, d: DP * 1.3 * DO, cel: [PAN[0] + 0.5, PAN[1] + DY, PAN[2]], fov: 28 },
    { t: c7 + 0.7, az: 6, el: 5, d: DP * 1.24 * DO, cel: [PAN[0] + 0.2, PAN[1] + DY, PAN[2]], fov: 28 },
  ]
  const mig = (t: number): St => (bl(t - H2) > 0.5 ? 'y' : null)
  const p6b: Poza = (d, t) => {
    const c = lot(t, k6b)
    // po puszczeniu STATUS i SUPPLIES raz błyskają na żółto, potem miga PAUSE
    const st: St[] = t < H2 + 0.06 ? GOTOWA : t < H2 + 0.38 ? ['y', null, null, 'y', null] : [null, mig(t), null, null, null]
    stan(d, st, t < H2 + 0.06 ? RDY : PODK)
    for (const i of [KL.pause, KL.cancel]) d.wcisnij(i, trzymaj(t, H1, H2))
    odrywane(d, t, Q6[2], Q6[1], [])
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c6b, poza: p6b })
  rozerwij(B, c6b, p6, () => naListwie(lot(c6b, k6)), { zle: 1, sd: 2.9 })
  for (const i of [KL.pause, KL.cancel]) B.R.push({ i, od: H1, doo: H2 })
  const OBOK = Z230 ? { x: 380, y: 430 } : {} // w ZT230 u góry kadru stoją podpisy diod
  B.napis('skalibruj drukarkę', Z230 ? ska + 0.44 : ska, H1 - 0.2, OBOK) // w ZT230 podpis stoi niżej, więc wchodzi po rozdarciu kadru
  B.napis('PAUSE i CANCEL', H1 - 0.02, dwi - 0.1, OBOK)
  B.napis('przez 2 sekundy', dwi, c7 - 0.06, OBOK)
  B.dz('guziki', H1, 1)
  B.dz('klik', H2 + 0.05, 0.8)
  B.dz('lampka', H2 + 0.1, 0.7)

  // ═════ 7. Głowica w górę, wałek, potem klej z listwy ═════
  const wal = T(7, 'wałek')
  const bru = T(7, 'brudny')
  const kle = T(7, 'klej')
  const zet = T(7, 'zetrzyj')
  const alk = T(7, 'patyczkiem')
  const s8 = S(8)
  const MOC = s8 + 0.5
  const c8 = MOC - 0.08
  const [CA, CB] = [wal - 0.12, kle + 0.02]
  const [LA, LB] = [zet - 0.02, s8 - 0.2]
  const k7: Kl[] = [
    { t: c7, az: 42, el: 16, d: 56, cel: [2.6, 14.4, 12], fov: 28 },
    { t: wal - 0.2, az: 34, el: 26, d: 33, cel: [2.6, 12.6, 16.4], fov: 28 },
    { t: bru + 0.3, az: 28, el: 34, d: 24, cel: [2.8, 12, 17.2], fov: 28 },
    { t: kle, az: 14, el: 30, d: 21, cel: [3, 12, 18.2], fov: 28 },
    { t: zet + 0.5, az: 2, el: 26, d: 17, cel: [2.6, 12.1, 18.7], fov: 28 },
    { t: LB, az: -10, el: 24, d: 19, cel: [2.6, 12.1, 18.6], fov: 28 },
    { t: c8 + 0.6, az: -18, el: 20, d: 34, cel: [2.4, 12.6, 17], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    d.otworz(1)
    otwarta(d, k(t, c7 + 0.1, c7 + 0.46, IO))
    if (t > LB + 0.2) zamknij(d, t, LB + 0.24, LB + 0.62)
    stan(d, t < c7 + 0.3 ? [null, mig(t), null, null, null] : ['r', 'y', null, null, null], t < c7 + 0.3 ? PODK : { ramka: ['HEAD OPEN', 'CLOSE HEAD'] })
    const w = wlasne(d)
    // taśma cofa się na rolkę i odsłania wałek
    const cof = 22 * k(t, c7 + 0.42, wal - 0.02, IO)
    const Pz = Q6[2] - cof
    if (cof < 3) odrywane(d, t, Pz, Q6[1], [])
    else d.etykiety({ posuw: Pz, wystaje: Q6[2] - Q6[1] - cof, druk: 'druk', ugiecie: 0.66 })
    if (t < (CB + LA) / 2 + 0.2) czyscWalek(d, t, CA, CB)
    else {
      d.op.brudnyWalek(null)
      d.walek.rotation.x += 2.6 * (CB - CA)
    }
    const x = lerp(-3.7, 8.8, k(t, LA, LB, (v) => 0.5 - 0.5 * Math.cos(Math.PI * v)))
    w.plamy.forEach((m) => (m.visible = m.userData.x > (t < LA ? -9 : x)))
    if (t >= (CB + LA) / 2 + 0.2) {
      const od = 9 * (1 - k(t, LA - 0.32, LA, OUT)) + 9 * k(t, LB, LB + 0.32, IN)
      d.patyczek.visible = od < 8.9
      d.patyczek.position.set(x + 0.35 * od, 12.58 + 0.75 * od, 18.85 + 0.04 * Math.sin(t * 22) + 0.55 * od)
      d.patyczek.rotation.set(-2.56, 0, 0.85)
    }
    const c = lot(t, k7)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  ujecie({ od: c7, poza: p7 })
  rozerwij(B, c7, p6b, () => [Math.min(900, naEkran(lot(c7, k6b), B.H.GUZ(0))[1] + 190), 0.02], { zle: 0.7, sd: 3.4 })
  B.napis('wałek dociskowy', wal, bru - 0.08)
  B.napis('brudny wałek się ślizga', bru, kle - 0.1)
  B.podpis('klej na listwie', [6.2, 12.36, 18.8], kle, T(7, 'patyczkiem') - 0.1, 110, 190)
  B.napis('patyczek z alkoholem', alk, s8 - 0.14)
  B.dz('dzwignia', c7 + 0.2, 0.9)
  B.dz('wysun', c7 + 0.6, 0.5)
  for (const x of [0.05, 0.65, 1.2]) B.dz('wysun', CA + x, 0.3)
  for (const x of [0.05, 0.6, 1.15]) B.dz('wysun', LA + x, 0.3)
  B.dz('dzwignia', LB + 0.6, 0.9)

  // ═════ 8. Kadr rozchodzi się równo i odsłania zieleń; etykieta odrywa się w przerwie ═════
  const row = T(8, 'równo')
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const c9 = s9 + 0.04
  const B8 = 6 * SKOK
  const k8: Kl[] = [
    { t: c8, az: -26, el: 12, d: 78, cel: [0.6, 15.4, 8], fov: 28 },
    { t: row - 0.3, az: -13, el: 23, d: 29, cel: [2.2, 11.5, 19.8], fov: 28 },
    { t: row + 0.2, az: -10, el: 24, d: 26, cel: [2.2, 11.5, 19.8], fov: 28 },
    { t: got - 0.66, az: -7, el: 22, d: 28, cel: [2.2, 11.6, 19.6], fov: 28 },
    { t: got - 0.04, az: 6, el: 6, d: 106, cel: [0, 21.8, 0], fov: 28 },
    { t: c9 + 0.6, az: 12, el: 5, d: 102, cel: [0, 21.8, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k8, { dryf: 0 }), gora: GORA200, szer: 0.76 })
  const F8: [number, number][] = [[c8 + 0.06, row - 0.34], [row + 0.5, got - 0.06], [got + 0.62, c9 + 0.1]]
  const P8 = (t: number) => F8.reduce((s, [a, b]) => s + SKOK * k(t, a, b, IO), B8)
  const Z8: Zryw[] = [{ t: row + 0.02, P: B8 + SKOK, zle: 0 }, { t: got + 0.36, P: B8 + 2 * SKOK, zle: 0 }]
  const p8: Poza = (d, t) => {
    const c = lot(t, k8)
    stan(d, GOTOWA)
    odrywane(d, t, P8(t), B8, Z8, { zle0: 0, kier: [0, -15, 24] })
    w8(d, c, oknoSlowa(t, got - 0.02, c9), '#FFFFFF')
    return { kadr: c, ust: zalane(ZIEL, cien(c)) }
  }
  ujecie({ od: c8, poza: p8 })
  rozerwij(B, c8, p7, () => [540, 0], { zle: 0, sd: 4, dl: 0.5, g: 1 })
  B.N.push({ od: row - 0.4, doo: got - 0.5, el: (t, c) => <Linia t={t} od={row - 0.4} doo={got - 0.5} kadr={c} kol="#FFFFFF" /> })
  B.napis('równo na przerwie', row + 0.02, got - 0.46)
  B.dz('uderzenie', MOC + 0.1, 1)
  B.dz('lampka', MOC, 0.6)
  F8.forEach(([a, b]) => B.dz('druk', a, 0.35, { dl: b - a }))
  Z8.forEach((z) => B.dz('oderwij', z.t + 0.08, 0.8))
  B.dz('uderzenie', got, 0.8)

  // ═════ 9a. Dalej nie trafia: wałek albo czujnik ═════
  const wa9 = T(9, 'wałek')
  const cz9 = T(9, 'czujnik')
  const zuz = T(9, 'zużyty')
  const zgl = T(9, 'zgłoś')
  const KON = zgl - 0.12
  const B9 = 6 * SKOK
  const P9 = posuw(B9, [[c9 + 0.12, c9 + 0.66, SKOK + 1.6], [wa9 - 0.05, wa9 + 0.5, SKOK - 3.6], [cz9, cz9 + 0.6, SKOK + 1.2]])
  const Z9: Zryw[] = [{ t: T(9, 'trafia') + 0.2, P: B9 + SKOK + 1.6, zle: 1 }]
  const k9: Kl[] = [
    { t: c9, az: 18, el: 22, d: 36, cel: [2.4, 11.6, 18.6], fov: 28 },
    { t: wa9 - 0.3, az: 30, el: 20, d: 30, cel: [2.6, 11.6, 18], fov: 28 },
    { t: wa9 + 0.3, az: 48, el: 13, d: 30, cel: [3, 11.6, 16], fov: 28 },
    { t: cz9 + 0.2, az: 38, el: 24, d: 25, cel: [0.6, 11, 9.4], fov: 28 },
    { t: zgl + 0.6, az: 30, el: 25, d: 22, cel: [0.4, 11, 9.2], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    const c = lot(t, k9)
    bezObudowy(d)
    stan(d, GOTOWA)
    odrywane(d, t, P9(t), B9, Z9, { zle0: 0 })
    d.walek.rotation.x = P9(t) / 0.85
    // głowica odjeżdża w górę i odsłania czujnik pod etykietami
    const gora = k(t, wa9 + 0.42, cz9 + 0.06, IN)
    d.glowica.position.y += 46 * gora
    d.glowica.visible = gora < 0.995
    d.swiatlo(CZERWONY, k(t, cz9 - 0.1, cz9 + 0.2), 1, 1, 0)
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  }
  ujecie({ od: c9, poza: p9 })
  rozerwij(B, c9, p8, () => naListwie(lot(c9, k8)), { zle: 1, sd: 5.2 })
  B.N.push({ od: c9 + 0.62, doo: wa9 - 0.1, el: (t, c) => <Linia t={t} od={c9 + 0.62} doo={wa9 - 0.1} kadr={c} kol={kolLinii(P9(t))} /> })
  B.podpis('wałek', [8.95, WALEK[1], WALEK[2]], wa9, cz9 - 0.12, 150, 200)
  B.podpis('czujnik', CZ, cz9 + 0.02, KON - 0.08, -300, -170)
  B.napis('mogą być zużyte', zuz - 0.02, KON - 0.05)
  B.dz('druk', c9 + 0.12, 0.4, { dl: 0.5 })
  B.dz('oderwij', T(9, 'trafia') + 0.3, 0.9)
  B.dz('druk', wa9, 0.3, { dl: 0.5 })
  B.dz('klik', cz9, 0.5)

  // ═════ 9b. Zgłoszenie ═════
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: KRAW })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  rozerwij(B, KON, p9, () => [560, 0], { zle: 0, sd: 6, dl: 0.54, g: 1 })
  return q
}

export const Zt220OdrywaWZlymMiejscu = utworzFilm('ZT220', film, ['druk-zt220'])
export const Zt230OdrywaWZlymMiejscu = utworzFilm('ZT230', film)
