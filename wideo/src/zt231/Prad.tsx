import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { SPR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { Kabel, ZL } from './dodatki'
import { SCIANA, type Drukarka } from './model'
import { ZIEL, cien, ekranPoWlaczeniu, haslo, miesz, oknoSlowa, panel, poWlaczeniu, rozlozNa, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// Drukarka się nie włącza (ZT231: czarny ekran, ZT111: żadna dioda nie świeci).
// Motyw: prąd to jedna żółta linia w ciemnym świecie. Biegnie w kablu, staje tam, gdzie coś ją przerywa, a gdy dojdzie do drukarki, robi się jasno.

const PRAD = '#FFC81E'
const ZNAK = '#F9C916' // żółty znaków ostrzegawczych
const W = ZL.wlacznik
const Z = ZL.zasilanie
/** gniazdko w ścianie obok drukarki i kierunek, w który patrzy */
const SC: V3 = [-46, 13, -14]
const SC_Y = 2.6
const N: V3 = [Math.sin(SC_Y), 0, Math.cos(SC_Y)]
const odSc = (l: number): V3 => [SC[0] + N[0] * l, SC[1], SC[2] + N[2] * l]
const WSUN = -1.4 // czoło wtyczki względem lica gniazdka, gdy jest wciśnięta do końca
const LAMPA: V3 = [-70, 0, -25]
const ZAROWKA: V3 = [LAMPA[0], 13.8, LAMPA[2]]
const LISTWA: V3 = [-27, 0, -40]

// ───────────────────────── linia prądu ─────────────────────────

const dl = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const miara = new WeakMap<V3[], number[]>()
const dlugosci = (P: V3[]) => {
  let L = miara.get(P)
  if (!L) {
    L = [0]
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dl(P[i - 1], P[i]))
    miara.set(P, L)
  }
  return L
}
/** punkt trasy w miejscu u (0 = gniazdko, 1 = koniec) */
const na = (P: V3[], u: number): V3 => {
  const L = dlugosci(P)
  const s = clamp01(u) * L[L.length - 1]
  let i = 1
  while (i < L.length - 1 && L[i] < s) i++
  return lerp3(P[i - 1], P[i], (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]))
}
const krzywaKabla = (p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => new THREE.Vector3(...x)), false, 'centripetal', 0.5).getSpacedPoints(150).map((v) => [v.x, v.y, v.z] as V3)

/** Cienka nić o stałej grubości na ekranie. Rysowana bliżej kamery niż kabel i wtyczka, więc widać ją jak żyłę w środku. */
class Nic {
  m: THREE.Mesh
  kula: THREE.Mesh
  private geo = new THREE.BufferGeometry()
  private ile = 240
  private s = 8
  constructor(d: Drukarka) {
    const { ile, s } = this
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ile + 1) * (s + 1) * 3), 3))
    const I: number[] = []
    for (let i = 0; i < ile; i++)
      for (let j = 0; j < s; j++) {
        const a = i * (s + 1) + j
        I.push(a, a + 1, a + s + 1, a + 1, a + s + 2, a + s + 1)
      }
    this.geo.setIndex(I)
    const mat = new THREE.MeshBasicMaterial({ color: PRAD, toneMapped: false, side: THREE.DoubleSide })
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.xyz *= 1. - 4. / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;')
    }
    this.m = new THREE.Mesh(this.geo, mat)
    this.kula = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat)
    this.m.frustumCulled = this.kula.frustumCulled = false
    d.g.add(this.m, this.kula)
    this.ukryj()
  }
  ukryj() {
    this.m.visible = this.kula.visible = false
  }
  ustaw(P: V3[], u0: number, u1: number, c: Kadr, o: { glowa?: number; px?: number } = {}) {
    if (u1 - u0 < 1e-4) return
    const { glowa = 1, px = 4.6 } = o
    const { ile, s } = this
    const f = new THREE.Vector3(c.cel[0] - c.poz[0], c.cel[1] - c.poz[1], c.cel[2] - c.poz[2]).normalize()
    const naPx = (2 * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080
    const gr = (p: V3) => Math.max(0.08, px * naPx * Math.max(2, (p[0] - c.poz[0]) * f.x + (p[1] - c.poz[1]) * f.y + (p[2] - c.poz[2]) * f.z))
    const Q = Array.from({ length: ile + 1 }, (_, i) => na(P, lerp(u0, u1, i / ile)))
    const B = this.geo.attributes.position as THREE.BufferAttribute
    const t = new THREE.Vector3()
    const a = new THREE.Vector3(0.31, 0.9, 0.3)
    const b = new THREE.Vector3()
    Q.forEach((p, i) => {
      const x = Q[Math.max(0, i - 1)]
      const y = Q[Math.min(ile, i + 1)]
      t.set(y[0] - x[0], y[1] - x[1], y[2] - x[2]).normalize()
      a.addScaledVector(t, -a.dot(t))
      if (a.lengthSq() < 1e-6) a.set(t.y, t.z, t.x).addScaledVector(t, -(t.y * t.x + t.z * t.y + t.x * t.z))
      a.normalize()
      b.crossVectors(t, a)
      const r = gr(p)
      for (let j = 0; j <= s; j++) {
        const q = (j / s) * Math.PI * 2
        const [cq, sq] = [Math.cos(q) * r, Math.sin(q) * r]
        B.setXYZ(i * (s + 1) + j, p[0] + a.x * cq + b.x * sq, p[1] + a.y * cq + b.y * sq, p[2] + a.z * cq + b.z * sq)
      }
    })
    B.needsUpdate = true
    this.m.visible = true
    const g = Q[ile]
    this.kula.visible = glowa > 0
    this.kula.position.set(...g)
    this.kula.scale.setScalar(gr(g) * (1 + 1.2 * glowa))
  }
}

// ───────────────────────── kable i wtyczki ─────────────────────────

type Wlasne = { nic: Nic; wtyk2: THREE.Group; kabelL: Kabel }
const wlasne = new WeakMap<Drukarka, Wlasne>()
/** rzeczy dołożone do modelu tylko na potrzeby tego filmu: nić prądu, druga wtyczka i kabel lampki */
const moje = (d: Drukarka): Wlasne => {
  let w = wlasne.get(d)
  if (!w) {
    const wtyk2 = d.dod.wtykSc.clone()
    const kabelL = new Kabel(0.26, d.dod.kabelZas.m.material as THREE.Material, 90)
    const nic = new Nic(d)
    d.g.add(wtyk2, kabelL.m)
    w = { nic, wtyk2, kabelL }
    const n = w
    const zeruj = () => {
      n.nic.ukryj()
      n.wtyk2.visible = n.kabelL.m.visible = false
      n.wtyk2.position.set(0, 0, 0)
      n.wtyk2.rotation.set(0, 0, 0)
    }
    zeruj()
    d.poZeruj.push(zeruj)
    wlasne.set(d, w)
  }
  return w
}

type Konc = { poz: V3; obrY: number; obrX: number }
const wScianie = (wys: number): Konc => ({ poz: odSc(WSUN + wys), obrY: SC_Y, obrX: 0 })
const W_LISTWIE: Konc = { poz: [LISTWA[0] + 3.2, 1.75, LISTWA[2]], obrY: 0, obrX: -Math.PI / 2 }
const osK = (q: Konc) => {
  const v = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(q.obrX, q.obrY, 0, 'YXZ'))
  return (l: number): V3 => [q.poz[0] + v.x * l, q.poz[1] + v.y * l, q.poz[2] + v.z * l]
}
const podloga = (druk: number): V3[] => [[-13, 0.5, -40 - druk], [-26, 0.4, -46 - 0.4 * druk], [-37, 0.8, -41]]
const podListwe = (druk: number): V3[] => [[-11, 0.5, -38 - druk], [-17, 0.5, -48 - druk], [-23, 5, -47]]

/**
 * Trasa prądu od gniazdka do drukarki, te same punkty co w kablu. Wtyczka wciśnięta do końca (druk = 0) przedłuża trasę
 * przez gniazdo drukarki aż do przełącznika.
 */
const trasy = new Map<string, V3[]>()
const trasa = (druk: number, kon: Konc, sr: V3[], klucz: string) => {
  let P = trasy.get(klucz)
  if (!P) {
    const q = osK(kon)
    const c = krzywaKabla([[Z[0], Z[1], Z[2] - druk - 3.5], [Z[0], Z[1] - 0.2, Z[2] - druk - 7.5], ...sr, q(8), q(3.3)]).reverse()
    P = [q(-0.2), ...c, [Z[0], Z[1], Z[2] - druk]]
    if (druk < 0.05) P.push([Z[0], Z[1] + 0.35, Z[2] + 0.3], [W[0], 5.4, W[2] + 0.3], [W[0], 6.25, W[2] + 0.3])
    trasy.set(klucz, P)
  }
  return P
}
/** kabel bez gniazdka w kadrze: po podłodze daleko do tyłu */
const DALEKO: Konc = { poz: [-62, 0.6, -132], obrY: 0, obrX: 0 }
const PO_PODLODZE: V3[] = [[Z[0] - 1, 0.6, Z[2] - 18], [Z[0] - 6, 0.4, Z[2] - 34], [Z[0] - 16, 0.4, Z[2] - 60]]
/** od frontu kabel leży schowany za drukarką (w = 1), przy obrocie kamery odsłania się w lewo (w = 0) */
const kabelWTle = (d: Drukarka, w: number) => {
  wepnij(d, 0, { ...DALEKO, poz: [lerp(-62, -12, w), 0.6, lerp(-132, -90, w)] }, w > 0 ? [PO_PODLODZE[0], [lerp(Z[0] - 6, -12, w), 0.4, Z[2] - 34], [lerp(Z[0] - 16, -12, w), 0.4, Z[2] - 48 - 12 * (1 - w)]] : PO_PODLODZE)
  d.dod.wtykSc.visible = false
}
/** rozłożona drukarka niczego nie zasłania, więc tu kabel wychodzi w lewo za brzeg kadru */
const W_BOK: Konc = { poz: [-190, 0.6, -150], obrY: 0.9, obrX: 0 }
const Z_DALEKA = trasa(0, DALEKO, PO_PODLODZE, 'z daleka')
const PROSTO = trasa(0, wScianie(0), podloga(0), 'prosto')
/** gdzie na trasie jest punkt o numerze i, licząc od końca */
const odKonca = (P: V3[], i: number) => {
  const L = dlugosci(P)
  return L[L.length - 1 - i] / L[L.length - 1]
}
const U_WTYK = odKonca(PROSTO, 4) // przed samą wtyczką w drukarce
const U_POD = odKonca(PROSTO, 1) // przerwa pod przełącznikiem
const U_POD_D = odKonca(Z_DALEKA, 1)

const wepnij = (d: Drukarka, druk: number, kon: Konc, sr: V3[]) => d.dod.zasilanie(druk, kon, sr)
const drugaWtyczka = (d: Drukarka, wys: number, odjazd: V3 = [0, 0, 0]) => {
  const { wtyk2 } = moje(d)
  const q = wScianie(wys)
  q.poz = [q.poz[0] + odjazd[0], q.poz[1] + odjazd[1], q.poz[2] + odjazd[2]]
  wtyk2.visible = true
  wtyk2.position.set(...q.poz)
  wtyk2.rotation.set(0, q.obrY, 0, 'YXZ')
  return osK(q)
}

// ───────────────────────── światło ─────────────────────────

const TYL: V3 = [-30, 40, -36]
/** j = 0 ciemno, 1 = dzień */
const swiat = (c: Kadr, j: number, p: Partial<Ustawienia> = {}): Ustawienia =>
  jasno({ ...cien(c), tlo: miesz('#151C24', TLO, j), kluczSila: lerp(0.5, 1.7, j), niebo: lerp(0.34, 1.5, j), otoczenie: lerp(0.3, 0.5, j), podloga: j > 0.5, ...p })
/** linia albo żarówka tuż przed zgaśnięciem: kilka mrugnięć */
const mrug = (t: number, a: number, ile = 0.34) => (t < a ? 1 : t > a + ile ? 0 : Math.floor((t - a) * 17) % 2 ? 1 : 0.12)
/** punkt 3D, który w kadrze c leży w miejscu (x, y) px */
const zEkranu = (c: Kadr, x: number, y: number, gl: number): V3 => {
  const kam = new THREE.PerspectiveCamera(c.fov ?? 28, 16 / 9, 1, 400)
  kam.position.set(...c.poz)
  kam.up.set(...(c.gora ?? [0, 1, 0]))
  kam.lookAt(new THREE.Vector3(...c.cel))
  kam.updateMatrixWorld()
  const v = new THREE.Vector3((x / 1920) * 2 - 1, 1 - 2 * (y / 1080 - (c.dy ?? 0)), 0.5).unproject(kam).sub(kam.position).normalize()
  return [c.poz[0] + v.x * gl, c.poz[1] + v.y * gl, c.poz[2] + v.z * gl]
}

/** znak ostrzegawczy: napięcie elektryczne (ISO 7010 W012); linia prądu rysuje obrys, potem znak się wypełnia */
const Znak: React.FC<{ t: number; a: number; b: number; doo: number; skad: [number, number] }> = ({ t, a, b, doo, skad }) => {
  const rys = k(t, a, b, IO)
  const x0 = skad[0] - 590
  const y0 = skad[1] - 560
  const doj = Math.hypot(372 - x0, 298 - y0)
  const bok = 2 * Math.hypot(372, 643) + 744
  const ogon = doj * k(t, lerp(a, b, 0.45), b, IO)
  const peln = k(t, b, b + 0.2, SPR)
  const pulap = 1 - 0.035 * drga(t, b, 5, 7)
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(590 560) scale(${pulap * (1 - k(t, doo - 0.18, doo, IN))})`}>
        <g opacity={clamp01(peln * 1.6)} transform={`scale(${lerp(0.94, 1, peln)})`}>
          <path d="M0 -345L372 298H-372Z" fill={ZNAK} stroke={ZNAK} strokeWidth={64} strokeLinejoin="round" />
          <path d="M0 -296L329 273H-329Z" fill={ZNAK} stroke="#0B0B0B" strokeWidth={42} strokeLinejoin="round" />
          <path transform="translate(-2 62) scale(0.8)" d="M62 -142L-76 78L4 60L-38 172L-66 160L-40 236L34 178L2 176L78 8L-6 28L96 -142Z" fill="#0B0B0B" />
        </g>
        <path d={`M${x0} ${y0}L372 298L0 -345L-372 298H372`} fill="none" stroke={PRAD} strokeWidth={lerp(16, 64, k(t, b - 0.04, b + 0.1))} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${Math.max(0.1, rys * (doj + bok) - ogon)} 9999`} strokeDashoffset={-ogon} opacity={rys > 0 ? 1 - clamp01(peln * 1.6) : 0} />
      </g>
    </svg>
  )
}

/** piktogramy miejsc, w których prąd może się urwać; umowne znaki, a nie wygląd części */
const PIKT = {
  wtyczka: <path d="M-11 -42V-22M11 -42V-22M-24 -22H24V-4A24 24 0 0 1 -24 -4ZM0 20V44" />,
  blyskawica: <path d="M10 -44L-24 8H-2L-10 44L24 -10H2Z" />,
  uklad: <path d="M-24 -24H24V24H-24ZM-12 -24V-40M0 -24V-40M12 -24V-40M-12 24V40M0 24V40M12 24V40M-24 -12H-40M-24 0H-40M-24 12H-40M24 -12H40M24 0H40M24 12H40" />,
}
const Piktogram: React.FC<{ t: number; od: number; zgas: number; doo: number; xy: [number, number]; co: keyof typeof PIKT; tx: string; nad: boolean }> = ({ t, od, zgas, doo, xy, co, tx, nad }) => {
  const we = k(t, od, od + 0.26, SPR)
  const on = 1 - k(t, zgas, zgas + 0.16)
  const op = k(t, od, od + 0.12) * (1 - k(t, doo - 0.16, doo))
  return (
    <div style={{ position: 'absolute', left: xy[0], top: xy[1], opacity: op }}>
      <svg width={132} height={132} viewBox="-66 -66 132 132" style={{ position: 'absolute', left: -66, top: -66, transform: `scale(${lerp(0.7, 1, we)})` }}>
        <rect x={-62} y={-62} width={124} height={124} rx={20} fill="#10171F" stroke={miesz('#6E7B88', PRAD, on)} strokeWidth={6} />
        <g fill="none" stroke={miesz('#8B97A3', '#FFFFFF', on)} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round">{PIKT[co]}</g>
      </svg>
      <div style={{ position: 'absolute', left: 0, top: nad ? -128 : 128, transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap', background: '#FFFFFF', color: TUSZ, borderRadius: 14, padding: '10px 26px 12px', fontWeight: 700, fontSize: 52, lineHeight: 1.15, letterSpacing: '-0.02em', opacity: on * k(t, od + 0.08, od + 0.2) }}>{tx}</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const prad = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H
  // ciemna obudowa ZT111 potrzebuje jaśniejszej nocy, żeby było widać jej kształt
  const NOC = z ? '#26313D' : '#171F28'
  const ZMIERZCH = z ? '#414E5B' : '#333E49'

  // ═════ 1–4. Jedno ujęcie: za linią prądu do ciemnej drukarki, na tył, wtyczki, gniazdko z lampką ═════
  const STOP = 1.22 // linia dobiega do wtyczki i staje
  const CIEM = T(1, 'nie') - (z ? 0.02 : 0.1)
  const KCIEM = z ? T(1, 'nie', 2) + 0.1 : T(1, 'ekran') - 0.08
  const s2 = S(2)
  const pra = T(2, 'prądu')
  const prz = T(2, 'przełącznik')
  const KRE = T(2, 'kreska') + 0.1
  const KOLK = T(2, 'kółko') + 0.06
  const s3 = S(3)
  const wyl = T(3, 'wyłącz')
  const wyj = T(3, 'wyjmij')
  const W1 = wyj + 0.12 // wtyczka wychodzi z drukarki
  const W2 = T(3, 'obu') + 0.02 // i z gniazdka
  const pot = T(3, 'potem')
  const kon = T(3, 'końca')
  const D1 = T(3, 'drukarkę', 2) + 0.16 // wbita w drukarkę
  const poz = T(3, 'później')
  const D2 = T(3, 'gniazdko') + 0.14 // i w gniazdko
  const s4 = S(4)
  const sam = T(4, 'samo')
  const pod = T(4, 'podłącz')
  const L1 = T(4, 'coś') - 0.02 // wtyczka lampki w gniazdku
  const SWIEC = T(4, 'działa') + 0.02 // lampka zapala się
  const s5 = S(5)

  const ZAM1 = lerp(STOP + 0.2, CIEM + 0.02, 0.5)

  // głowa linii: na tej trasie jedzie kamera otwarcia
  const u1 = (t: number) => lerp(0.2, U_WTYK, k(t, -0.5, STOP, (v) => v ** 1.15))
  const g = (t: number) => na(PROSTO, u1(t))
  const wyz = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]]
  const EKR: V3 = [-8.33, 19.4, 21.2]
  const oczy: Kl[] = z
    ? [
        { t: T(1, 'świeci') + 0.12, az: -10, el: 7, d: 14, cel: [-10.4, 25.3, 20.5], fov: 27 },
        { t: T(1, 'dioda') + 0.1, az: 9, el: 5, d: 12, cel: [-6.6, 25.3, 20.5], fov: 27 },
        { t: s2 + 0.05, az: 4, el: 5, d: 17, cel: [-7.4, 24.8, 20.5], fov: 27 },
      ]
    : [
        { t: T(1, 'jest') + 0.1, az: -10, el: 6, d: 31, cel: [-8.2, 20.4, 21], fov: 27 },
        { t: T(1, 'czarny') + 0.2, az: 2, el: 4, d: 21, cel: EKR, fov: 27 },
        { t: s2 + 0.05, az: -5, el: 4, d: 15, cel: EKR, fov: 27 },
      ]
  const SZER: Kl = { t: 0, az: -164, el: 13, d: 92, cel: [-26, 9.5, -22], fov: 28 }
  const kA: Kl[] = [
    { t: 0, az: 190, el: 15, d: 22, cel: wyz(g(0), 2), fov: 34 },
    { t: 0.6, az: 176, el: 13, d: 26, cel: wyz(g(0.6), 3), fov: 34 },
    { t: STOP, az: 150, el: 11, d: 27, cel: [-10, 7.5, -22], fov: 32 },
    { t: STOP + 0.2, az: 139, el: 11, d: 33, cel: [-9, 9, -20], fov: 31 },
    { t: CIEM + 0.02, az: 13, el: 5, d: 106, cel: [0, 22.8, 0], fov: 28 },
    { t: KCIEM, az: 5, el: 5, d: 101, cel: [0, 22.8, 0], fov: 28 },
    ...oczy,
    { t: pra - 0.1, az: -34, el: 9, d: 78, cel: [-5, 13, 0], fov: 28 },
    { t: lerp(pra, T(2, 'tyłu'), 0.55), az: -90, el: 14, d: 84, cel: [-8, 11, -6], fov: 28 },
    { t: T(2, 'tyłu') + 0.12, az: -142, el: 15, d: 78, cel: [-12, 9, -18], fov: 28 },
    { t: prz + 0.06, az: -176, el: 9, d: 27, cel: [-10.6, 7, -20.4], fov: 28 },
    { t: KRE - 0.06, az: -190, el: 4, d: 17.5, cel: [-12.9, 6.4, -20.2], fov: 28 },
    { t: KOLK, az: -193, el: 4, d: 17, cel: [-12.9, 6.4, -20.2], fov: 28 },
    { t: s3 - 0.12, az: -196, el: 4, d: 17, cel: [-12.7, 6.4, -20.2], fov: 28 },
    { ...SZER, t: wyj - 0.06 },
    { ...SZER, t: pot - 0.1, az: -160, d: 88 },
    { t: kon - 0.2, az: -146, el: 9, d: 25, cel: [-10, 5.6, -23.5], fov: 28 },
    { t: D1, az: -141, el: 8, d: 22, cel: [-10, 5.8, -22.6], fov: 28 },
    { t: poz, az: -146, el: 9, d: 30, cel: [-13, 5, -27], fov: 28 },
    { t: D2 - 0.06, az: -158, el: 9, d: 36, cel: [-43.6, 12.2, -18], fov: 28 },
    { t: s4, az: -164, el: 9, d: 36, cel: [-43.8, 12.2, -17.6], fov: 28 },
    { t: sam + 0.2, az: -198, el: 5, d: 26, cel: [-45.6, 13.7, -14.6], fov: 28 },
    { t: pod, az: -203, el: 5, d: 26, cel: [-45.6, 13.6, -14.8], fov: 28 },
    { t: L1, az: -186, el: 8, d: 38, cel: [-48.4, 11.6, -17], fov: 28 },
    { t: SWIEC, az: -178, el: 9, d: 74, cel: [-59, 10.6, -20], fov: 28 },
    { t: T(4, 'lampkę'), az: -172, el: 8, d: 64, cel: [-62, 11, -21], fov: 28 },
    { t: s5 + 0.3, az: -167, el: 8, d: 60, cel: [-63, 11, -21], fov: 28 },
  ]
  const ciemne = haslo({ tx: 'CIEMNO', ref: lot(CIEM + 0.5, kA, { dryf: 0 }), szer: 0.76 })
  const zyje = (t: number) => (t < STOP + 0.06 ? 1 : mrug(t, STOP + 0.06))
  const druk = (t: number) => {
    if (t < W1 - 0.05) return 0
    if (t < pot + 0.1) return 10 * k(t, W1 - 0.05, W1 + 0.5, OUT)
    if (t < D1 - 0.16) return lerp(10, 1.5, k(t, pot + 0.1, kon, IO)) + 0.12 * drga(t, kon, 6, 8)
    return 1.5 * (1 - k(t, D1 - 0.16, D1, IN))
  }
  const wys = (t: number) => {
    if (t < s4 + 0.1) return 11 * k(t, W2 - 0.05, W2 + 0.5, OUT) * (1 - k(t, poz + 0.08, D2, IN))
    return 46 * k(t, s4 + 0.1, s4 + 0.95, IN)
  }
  const trasaLampki = ((): V3[] => {
    const q = osK(wScianie(0))
    const c = krzywaKabla([q(3.3), q(8), [-52, 0.5, -36], [-61, 0.4, -37], [-67.5, 0.5, -28.5]])
    return [q(-0.2), ...c, [LAMPA[0], 1, LAMPA[2]], [LAMPA[0], 6, LAMPA[2]], ZAROWKA]
  })()
  const pA = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kA)
    const { nic, kabelL } = moje(d)
    panel(d, [null, null, null, null, null])
    d.pokaz(null, 0)
    d.etykiety({ wystaje: -0.2 })
    const wl = k(t, KRE - 0.03, KRE + 0.03, (v) => v) * (1 - k(t, KOLK - 0.03, KOLK + 0.03, (v) => v))
    d.dod.wlacznik(t < s2 + 0.4 ? 1 : wl)
    // z przodu i z boku gniazdka nie widać: kabel biegnie wtedy do tyłu poza kadr (zamiana wypada, gdy zasłania ją drukarka albo zbliżenie)
    const daleko = t > ZAM1 && t < KOLK + 0.5
    if (!daleko) d.dod.sciana(SC, SC_Y)
    const a = druk(t)
    const b = wys(t)
    if (daleko) kabelWTle(d, 1 - k(t, pra - 0.25, pra + 0.25))
    else if (t < s4 + 1) wepnij(d, a, wScianie(b), b > 12 ? [[-13, 0.5, -40], [-26, 0.4, -50], [-36, 2, -54]] : podloga(a))
    // prąd: dobiega i gaśnie; potem czeka pod przełącznikiem; cofa się, gdy wychodzą wtyczki
    if (t < STOP + 0.4) {
      const y = zyje(t)
      const u = u1(t) - 0.012 * Math.abs(drga(t, STOP, 7, 6))
      if (y > 0.5) nic.ustaw(PROSTO, Math.max(0, u - 0.42), u, c)
    } else if (t > pra + 0.25 && t < W1 - 0.05) {
      const P = daleko ? Z_DALEKA : PROSTO
      const gd = daleko ? U_POD_D : U_POD
      const doKad = lerp(lerp(0.4, gd, k(t, pra + 0.1, T(2, 'drukarki') + 0.25, IO)), 1, t < KOLK ? k(t, KRE, KRE + 0.08) : 1 - k(t, KOLK, KOLK + 0.1))
      nic.ustaw(P, 0, doKad, c, { glowa: t > KRE && t < KOLK ? 0 : 1 })
    } else if (t >= W1 - 0.05 && t < W2 - 0.04) {
      const P = trasa(a, wScianie(0), podloga(a), `w${a.toFixed(2)}`)
      nic.ustaw(P, 0, 1, c)
    } else if (t > D2 && t < s4 + 0.12) nic.ustaw(PROSTO, 0, U_POD * k(t, D2 + 0.02, D2 + 0.75, IO), c)
    // lampka
    if (t > sam) {
      const o = d.dod
      o.lampka.visible = true
      o.lampka.position.set(...LAMPA)
      const w2 = 24 * (1 - k(t, pod - 0.05, L1, IN))
      const q = drugaWtyczka(d, w2)
      kabelL.ustaw([q(3.3), q(8), lerp3([-52, 0.5, -36], q(16), 0.5 * clamp01(w2 / 24)), [-61, 0.4, -37], [-67.5, 0.5, -28.5]])
      if (t > L1) nic.ustaw(trasaLampki, 0, k(t, L1 + 0.04, SWIEC, (v) => lerp(v, v * v, 0.5)), c, { glowa: t < SWIEC ? 1 : 0 })
      o.swiecLampka(t < SWIEC ? 0 : t < SWIEC + 0.2 ? mrug(t, SWIEC - 0.01, 0.2) : 1)
    }
    ciemne(d, c, oknoSlowa(t, CIEM, KCIEM) * (t < CIEM + 0.5 ? 1 : 0.25 + 0.75 * mrug(t, KCIEM - 0.26, 0.2)), PRAD, { dy: 0 })
    return c
  }
  /** klucz świeci od strony, z której patrzy kamera: z przodu i z tyłu drukarki widać kształt */
  const mrok = (c: Kadr, t: number) => { const j = k(t, s3, wyj); return swiat(c, lerp(z ? 0.2 : 0.1, 0.3, j), { tlo: miesz(NOC, ZMIERZCH, j), klucz: c.poz[2] < 0 ? TYL : [20, 40, 26] }) }
  B.ujecie({ od: 0, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: mrok(c, t) } } })
  // kreska: od przełącznika robi się jasno; kółko: gaśnie
  const znak = (tx: 'I' | 'O') => (d: Drukarka, t: number, a: number, b: number, kol: string) => {
    const az = (-191.5 * Math.PI) / 180
    d.haslo(tx, [-17.1, 6.5 - 0.5 * (1 - k(t, a, a + 0.26, OUT)), -18.5], 5.4, az, kol, oknoSlowa(t, a, b))
  }
  const zI = znak('I')
  const zO = znak('O')
  B.ujecie({ od: KRE, krag: { p: W, dl: 0.36 }, poza: (d, t) => { const c = pA(d, t); zI(d, t, KRE + 0.26, KOLK + 0.1, TUSZ); return { kadr: c, ust: swiat(c, 1, { klucz: TYL, podloga: false }) } } })
  B.ujecie({ od: KOLK, krag: { p: W, dl: 0.36 }, poza: (d, t) => { const c = pA(d, t); zO(d, t, KOLK + 0.26, s3 - 0.1, '#FFFFFF'); return { kadr: c, ust: mrok(c, t) } } })
  if (z) B.napis('żadna dioda nie świeci', T(1, 'żadna') - 0.04, s2 - 0.04)
  else B.napis('czarny ekran', T(1, 'czarny') - 0.04, s2 - 0.04)
  B.podpis('przełącznik', W, prz + 0.02, KRE - 0.2, 620, -190)
  B.napis('włączona', T(2, 'włączona') - 0.04, KOLK - 0.06, { x: 1440, y: 846 })
  B.napis('wyłączona', T(2, 'wyłączona') - 0.04, s3 - 0.1, { x: 1440, y: 846 })
  B.napis('najpierw wyłącz', wyl - 0.02, wyj - 0.04)
  B.napis('wyjmij z obu stron', wyj, pot - 0.12)
  B.napis('wciśnij do końca', T(3, 'wciśnij') - 0.02, T(3, 'najpierw') - 0.12)
  B.napis('najpierw drukarka', T(3, 'najpierw') - 0.02, poz - 0.1)
  B.napis('potem gniazdko', poz, s4 - 0.06)
  B.napis('samo gniazdko', sam - 0.04, pod - 0.1)
  B.napis('coś, co na pewno działa', L1 - 0.02, T(4, 'przykład') - 0.1)
  B.napis('na przykład lampka', T(4, 'przykład') - 0.02, s5 - 0.08)

  B.dz('prad', 0.5, 0.6)
  B.dz('szum', 0.3, 0.35)
  B.dz('uderzenie', STOP, 0.9)
  B.dz('lampka', STOP + 0.4, 0.7)
  B.dz('szum', CIEM - 0.35, 0.5)
  B.dz('uderzenie', CIEM + 0.05, 0.9)
  B.dz('lampka', KCIEM - 0.2, 0.8)
  B.dz('szum', T(1, z ? 'żadna' : 'jest'), 0.35)
  B.dz('szum', s2 + 0.5, 0.45)
  B.dz('prad', pra + 0.2, 0.4)
  B.dz('szum', prz - 0.2, 0.4)
  B.dz('przelacznik', KRE, 1)
  B.dz('uderzenie', KRE + 0.2, 0.7)
  B.dz('przelacznik', KOLK, 1)
  B.dz('uderzenie', KOLK + 0.2, 0.55)
  B.dz('szum', s3 + 0.1, 0.4)
  B.dz('wysun', W1, 0.8)
  B.dz('lampka', W2, 0.6)
  B.dz('wysun', W2, 0.8)
  B.dz('szum', pot + 0.3, 0.35)
  B.dz('klik', kon - 0.04, 0.45)
  B.dz('wtyczka', D1, 1)
  B.dz('uderzenie', D1, 0.5)
  B.dz('szum', poz + 0.1, 0.4)
  B.dz('wtyczka', D2, 1)
  B.dz('uderzenie', D2, 0.5)
  B.dz('prad', D2 + 0.2, 0.35)
  B.dz('wysun', s4 + 0.22, 0.8)
  B.dz('wtyczka', L1, 1)
  B.dz('prad', L1 + 0.4, 0.4)
  B.dz('lampka', SWIEC, 1)
  B.dz('uderzenie', SWIEC + 0.1, 0.6)

  // od lampki robi się jasno
  B.ujecie({ od: SWIEC, krag: { p: ZAROWKA, dl: 0.5 }, poza: (d, t) => { const c = pA(d, t); return { kadr: c, ust: swiat(c, 1, { tlo: '#FBE7B4', klucz: TYL, kluczSila: 1.1, niebo: 1.15, otoczenie: 0.45, podloga: false }) } } })

  // ═════ 5–6a. Listwa przerywa drogę; kabel idzie prosto do ściany i prąd dobiega do przełącznika ═════
  const lis = T(5, 'listwę')
  const omi = T(5, 'omiń')
  const pros = T(5, 'prosto')
  const DS = T(5, 'ściany') + 0.14 // wtyczka w ścianie
  const s6 = S(6)
  const WL = T(6, 'drukarkę') + 0.24 // przełącznik na kreskę
  const DOB = WL - 0.3 // linia czeka pod przełącznikiem
  const k5: Kl[] = [
    { t: s5 - 0.1, az: -150, el: 15, d: 84, cel: [-30, 6, -32], fov: 28 },
    { t: lis + 0.3, az: -158, el: 17, d: 70, cel: [-31, 5.6, -34], fov: 28 },
    { t: omi - 0.05, az: -164, el: 18, d: 64, cel: [-30.5, 5.4, -35], fov: 28 },
    { t: pros, az: -164, el: 14, d: 84, cel: [-28, 8, -24], fov: 28 },
    { t: DS - 0.04, az: -160, el: 12, d: 78, cel: [-30, 8.6, -22], fov: 28 },
    { t: lerp(DS, DOB, 0.5), az: -168, el: 12, d: 62, cel: [-24, 6, -30], fov: 28 },
    { t: DOB, az: -186, el: 6, d: 26, cel: [-11.2, 6.3, -21.5], fov: 28 },
    { t: WL + 0.3, az: -191, el: 5, d: 19, cel: [-10.4, 6.7, -20.4], fov: 28 },
  ]
  const trasaListwy = ((): V3[] => {
    const q = osK(wScianie(0))
    const c = krzywaKabla([q(3.3), q(8), [-48, 0.6, -33], [-46, 0.6, -40], [LISTWA[0] - 13, 1.6, LISTWA[2]]])
    return [q(-0.2), ...c, [LISTWA[0] - 7, 1.6, LISTWA[2]], [LISTWA[0] - 3.4, 1.6, LISTWA[2]]]
  })()
  const SL = omi + 0.16 // listwa rusza
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    const { nic } = moje(d)
    const o = d.dod
    panel(d, [null, null, null, null, null])
    d.pokaz(null, 0)
    o.wlacznik(k(t, WL - 0.03, WL + 0.03, (v) => v))
    o.sciana(SC, SC_Y)
    const gora = k(t, omi - 0.02, omi + 0.3, OUT)
    const lec = k(t, pros - 0.75, DS - 0.16, IO)
    const wbij = k(t, DS - 0.16, DS, IN)
    const A = W_LISTWIE
    const cel = wScianie(5)
    const q: Konc =
      lec <= 0
        ? { ...A, poz: [A.poz[0], A.poz[1] + 9 * gora, A.poz[2]] }
        : { poz: wbij > 0 ? wScianie(5 * (1 - wbij)).poz : lerp3(wyz(A.poz, 9 + 5 * Math.sin(Math.PI * lec)), cel.poz, lec), obrY: SC_Y * lec, obrX: A.obrX * (1 - lec) }
    const sr = podListwe(0).map((p, i) => lerp3(p, podloga(0)[i], lec))
    wepnij(d, 0, q, sr)
    // listwa z własną wtyczką odjeżdża w bok
    const x = k(t, SL, SL + 0.8, IN)
    if (x < 1) {
      o.listwa.visible = true
      const dy = 0.16 * drga(t, lis + 0.36, 8, 8)
      o.listwa.position.set(LISTWA[0] - 92 * x, LISTWA[1] + Math.abs(dy), LISTWA[2] - 8 * x)
      const r = drugaWtyczka(d, 8 * k(t, SL - 0.1, SL + 0.2, OUT), [-92 * x, -8 * x, -8 * x])
      o.kabelListwy.ustaw([r(3.3), r(8), [-48 - 92 * x, 0.6, -33 - 8 * x], [-46 - 92 * x, 0.6, -40 - 8 * x], [LISTWA[0] - 13 - 92 * x, 1.6, LISTWA[2] - 8 * x]])
      if (t < omi + 0.02) {
        const u = k(t, s5 + 0.1, lis + 0.36, IO) - 0.02 * Math.abs(drga(t, lis + 0.36, 7, 6))
        // w listwie linia próbuje przejść dalej i za każdym razem gaśnie
        const proba = t < lis + 0.42 ? 1 : (t * 2.1) % 1 < 0.62 ? 1 : 0.86
        nic.ustaw(trasaListwy, 0, u * proba, c)
      }
    }
    if (t > DS) nic.ustaw(PROSTO, 0, lerp(U_POD * k(t, DS + 0.02, DOB, IO), 1, k(t, WL, WL + 0.16)), c)
    return c
  }
  B.ujecie({ od: s5 - 0.04, krag: { p: ZAROWKA, dl: 0.42 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiat(c, 0.3, { tlo: ZMIERZCH, klucz: TYL }) } } })
  B.podpis('listwa', [LISTWA[0] + 2.8, 1.3, LISTWA[2] - 2.7], lis + 0.1, omi - 0.34, -40, 190)
  B.napis('bez listwy', omi - 0.02, pros - 0.36)
  B.napis('prosto do ściany', pros - 0.04, s6 + 0.1)
  B.dz('lampka', s5, 0.8)
  B.dz('prad', lis - 0.1, 0.4)
  B.dz('prasa', lis + 0.36, 0.8)
  B.dz('wysun', omi + 0.02, 0.7)
  B.dz('szum', SL + 0.5, 0.6)
  B.dz('wtyczka', DS, 1)
  B.dz('uderzenie', DS, 0.6)
  B.dz('prad', lerp(DS, DOB, 0.6), 0.6)
  B.dz('przelacznik', WL, 1)
  B.dz('uderzenie', WL + 0.2, 1)

  // ═════ 6b. Światło zalewa kadr: diody, ekran, GOTOWE ═════
  const DIO = z ? T(6, 'diody') + 0.02 : T(6, 'zapalają') + 0.06
  const ZIE = z ? T(6, 'zielony') + 0.04 : T(6, 'ekran') + 0.24
  const GOT = z ? T(6, 'gotowe') - 0.22 : ZIE + 0.3
  const s7 = S(7)
  const GAS = s7 + 0.08 // wszystko gaśnie
  const k6: Kl[] = z
    ? [
        { t: WL - 0.05, az: -26, el: 7, d: 15, cel: [-9.4, 25.2, 20.5], fov: 27 },
        { t: T(6, 'żółto'), az: -4, el: 5, d: 13, cel: [-8.3, 25.1, 20.5], fov: 27 },
        { t: ZIE, az: 4, el: 5, d: 11.5, cel: [-9.2, 25.2, 20.5], fov: 27 },
        { t: GOT - 0.02, az: 10, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
        { t: GAS + 0.1, az: 3, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
      ]
    : [
        { t: WL - 0.05, az: -26, el: 7, d: 15, cel: [-9.4, 25.2, 20.5], fov: 27 },
        { t: T(6, 'diody'), az: -6, el: 5, d: 13.5, cel: [-8.3, 25, 20.5], fov: 27 },
        { t: T(6, 'ekran') - 0.06, az: 4, el: 4, d: 29, cel: [-8.2, 20.6, 21], fov: 27 },
        { t: ZIE, az: 8, el: 5, d: 40, cel: [-7.4, 20.4, 18], fov: 27 },
        { t: GOT, az: 11, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
        { t: GAS + 0.1, az: 4, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
      ]
  const gotowe = haslo({ tx: 'GOTOWE', ref: lot(GOT + 0.4, k6, { dryf: 0 }), szer: 0.74 })
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6)
    const st: St[] = t < DIO ? [null, null, null, null, null] : poWlaczeniu(t - DIO + 0.12)
    panel(d, st)
    const e = T(6, z ? 'diody' : 'chwili')
    if (!z) ekranPoWlaczeniu(d, t < e ? 0 : 0.36 + (t - e) * (2.24 / (ZIE - e)))
    const p = bieg(t, GOT, GAS - 0.1, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(12, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    gotowe(d, c, oknoSlowa(t, GOT, GAS - 0.02), '#FFFFFF', { dy: -0.8 * (1 - k(t, GOT, GOT + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: WL, krag: { p: W, dl: 0.4 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZIE, krag: { p: LED(0), dl: 0.38 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  if (z) {
    B.L.push({ od: T(6, 'żółto') - 0.08, doo: DIO + 1.9, y: 80, rozm: 62, halo: TLO, grupy: [{ tx: (t) => (t < T(6, 'dwóch') ? 'na żółto: 1 sekunda' : 'na żółto: 2 sekundy'), od: T(6, 'żółto') - 0.08 }] })
  }
  B.dz('lampka', DIO, 1)
  if (z) B.dz('lampka', DIO + 1.88, 0.8)
  else B.dz('dotyk', T(6, 'chwili') + 0.04, 0.8)
  B.dz('uderzenie', GOT + 0.02, 0.9)
  B.dz('druk', GOT, 0.4, { dl: GAS - GOT - 0.1 })

  // ═════ 7. Znowu ciemno: trzy miejsca w środku, w których droga prądu może się urwać ═════
  const kab = T(7, 'kabel')
  const zas = T(7, 'zasilacz')
  const ply = T(7, 'płyta')
  const s8 = S(8)
  const ROZ = T(7, 'nic') + 0.1
  const ZAT = T(8, 'otwieraj') + 0.22 // obudowa się zatrzaskuje
  const zgl = T(8, 'zgłoś')
  const k7: Kl[] = [
    { t: GAS, az: 3, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
    { t: ROZ, az: -12, el: 7, d: 108, cel: [0, 17, 0], fov: 28 },
    { t: T(7, 'środku') + 0.2, az: -62, el: 11, d: 118, cel: [-8, 15, 0], fov: 28 },
    { t: kab, az: -72, el: 9, d: 84, cel: [-10, 15.4, 2], fov: 28 },
    { t: zas, az: -84, el: 8, d: 78, cel: [-10, 15.2, 0], fov: 28 },
    { t: s8 - 0.1, az: -92, el: 8, d: 76, cel: [-10, 15, -0.5], fov: 28 },
    { t: ZAT, az: -44, el: 8, d: 128, cel: [-19, 14.5, -16], fov: 28 },
    { t: zgl, az: -40, el: 7, d: 124, cel: [-19.5, 14.5, -16], fov: 28 },
  ]
  // umowna droga prądu po gołej ściance: gniazdo → zasilacz → płyta główna → kabel panelu; przed każdym znakiem linia się urywa
  const PRZED = trasa(1, W_BOK, PO_PODLODZE, 'w bok').slice(0, -1)
  const SX = SCIANA - 1
  const ZNAKI: { zas: V3; ply: V3; pan: V3 } = { zas: [SX, 20, -5], ply: [SX, 9.5, 3.5], pan: [SX, 19, 13] }
  const SRODEK: V3[] = [[-9.8, 3.75, -19.8], [-9.8, 4.4, -17.6], [-9.8, 5.2, -17], [-9.8, 19.2, -17], [-9.8, 20, -16.2], [-9.8, 20, -11.4], [SX, 20, -10.6], [SX, 20, -8.7], [SX, 20, 2.7], [SX, 19.2, 3.5], [SX, 13.2, 3.5], [SX, 9.5, 3.5], [SX, 9.5, 12.2], [SX, 10.3, 13], [SX, 15.3, 13]]
  const P7 = [...PRZED, ...SRODEK]
  const L7 = dlugosci(P7)
  const u7 = (i: number) => L7[PRZED.length + i] / L7[L7.length - 1]
  const U7 = { we: u7(0), zas: u7(7), ply: u7(10), pan: 1 }
  const DRG = 0.7 / L7[L7.length - 1] // koniec linii drga o 7 mm
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    panel(d, [null, null, null, null, null])
    d.pokaz(null, 0)
    d.etykiety({ wystaje: t < ROZ ? 12 : -0.2, druk: 'druk', ugiecie: 0.85 })
    rozlozNa(d, t, ROZ, ZAT, 1)
    // lewa osłona idzie w górę, żeby odsłonić ściankę; tył ze złączami i ścianka zostają przy kablu
    const e = -d.czesci.lewa.position.x / 30
    d.czesci.lewa.position.set(-6 * e, 37 * e, 0)
    d.czesci.tyl.position.set(0, 0, 0)
    d.czesci.sciana.position.set(0, 0, 0)
    d.elektronika.visible = false // prawdziwego wyglądu płyty i zasilacza nie znamy
    const { nic } = moje(d)
    wepnij(d, 0, W_BOK, PO_PODLODZE)
    // linia dochodzi do miejsca, o którym mowa, i tam się urywa
    let u = -1
    const odcinek = (a: number, do_: number) => {
      const y = k(t, a, a + 0.34, IO)
      return y < 1 ? lerp(U7.we, do_, y) : do_ - DRG * (Math.sin((t - a) * 23) > 0.2 ? 1 : 0)
    }
    if (t > ZAT - 0.4) u = -1
    else if (t > ply - 0.12) u = odcinek(ply - 0.12, U7.ply)
    else if (t > zas - 0.12) u = odcinek(zas - 0.12, U7.zas)
    else if (t > T(7, 'poluzować')) u = lerp(U7.we, U7.pan, k(t, T(7, 'poluzować'), kab, IO)) - (t > kab ? DRG * (Math.sin((t - kab) * 23) > 0.2 ? 1 : 0) : 0)
    if (u > 0) nic.ustaw(P7, 0, u, c)
    return c
  }
  B.ujecie({ od: GAS, poza: (d, t) => { const c = p7(d, t); const b = t < GAS + 0.26 ? 1 - mrug(t, GAS, 0.26) : 1; return { kadr: c, ust: swiat(c, lerp(0.7, 0.34, b), { tlo: miesz('#5E6B76', miesz(NOC, ZMIERZCH, k(t, ROZ, ROZ + 0.6)), b), klucz: [-34, 40, 22], podloga: false, cienR: 34, cienCel: [-6, 12, 0] }) } } })
  const PKT: [string, V3, keyof typeof PIKT, number, number, boolean][] = [
    ['kabel panelu', ZNAKI.pan, 'wtyczka', kab - 0.02, zas - 0.2, true],
    ['zasilacz', ZNAKI.zas, 'blyskawica', zas - 0.02, ply - 0.2, true],
    ['płyta główna', ZNAKI.ply, 'uklad', ply - 0.02, s8 + 0.02, false],
  ]
  for (const [tx, p, co, a, zgas, nad] of PKT) {
    B.N.push({ od: a, doo: ZAT - 0.3, el: (t, c) => <Piktogram t={t} od={a} zgas={zgas} doo={ZAT - 0.3} xy={naEkran(c, p)} co={co} tx={tx} nad={nad} /> })
    B.dz('prasa', a + 0.2, 0.6)
    B.dz('lampka', a + 0.05, 0.5)
  }
  B.dz('prad', GAS, 0.25)
  B.dz('lampka', GAS, 1)
  B.dz('prasa', GAS + 0.06, 0.8)
  B.dz('pokrywa', ROZ + 0.14, 0.7)
  B.dz('szum', ROZ + 0.5, 0.5)

  // ═════ 8. Obudowa się zatrzaskuje, linia rysuje znak ostrzegawczy ═════
  const wys8 = T(8, 'wysokie')
  B.N.push({ od: ZAT, doo: zgl, el: (t, c) => <Znak t={t} a={ZAT + 0.12} b={T(8, 'bo') + 0.1} doo={zgl - 0.02} skad={naEkran(c, Z)} /> })
  B.napis('wysokie napięcie', wys8 - 0.02, zgl - 0.14, { x: 1390 })
  B.dz('kaseta', ZAT, 0.7)
  B.dz('uderzenie', ZAT, 1)
  B.dz('prad', ZAT + 0.5, 0.5)
  B.dz('uderzenie', T(8, 'bo') + 0.12, 0.9)
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: zEkranu(lot(zgl - 0.1, k7), 590, 560, 60) })
  return q
}

export const Zt231NieWlaczaSie = utworzFilm('ZT231', prad)
export const Zt111NieWlaczaSie = utworzFilm('ZT111', prad)
