import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { SPR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { CIEMNA, GORA200, RDY, kadry200 } from './Zestaw200'
import { Kabel, zlacza } from './dodatki'
import type { Drukarka } from './model'
import { ZIEL, azK, cien, ekranPoWlaczeniu, haslo, oknoSlowa, panel, scenaKoncowa, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// Drukarka się nie włącza (ZT220: żadna dioda nie świeci, ZT230: pusty ekran).
// Motyw: droga prądu. Jedna jasna linia płynie zawsze z lewej do prawej: gniazdko → wtyczka → kabel → gniazdo zasilania → wyłącznik → diody.
// Gdzie linia się urywa, tam film staje i sprawdza ten element. Obudowa przepuszcza linię na wylot (umowny rysunek, nie wygląd wnętrza),
// więc na końcu widać, jak dochodzi do panelu i zapala diody.

const PRAD = '#FFC81E'
/** brak prądu: kadr gaśnie razem z panelem */
const NOC = '#33414E'
const BRAK = '#B9C4CC' // rysunek tam, gdzie prąd nie płynie

// Z przodu gniazdko stoi z lewej strony drukarki, w kadrach od tyłu też z lewej (czyli po drugiej stronie), żeby prąd zawsze płynął w prawo.
type Gn = { p: V3; y: number }
const PRZOD: Gn = { p: [-56, 15, -30], y: 0.5 }
const TYLNE: Gn = { p: [44, 14, -38], y: (-140 * Math.PI) / 180 }
const WSUN = -1.4 // czoło wtyczki względem lica gniazdka, gdy jest wciśnięta do końca
const LAMPA: V3 = [16, 0, -52]
const ZAROWKA: V3 = [LAMPA[0], 13.8, LAMPA[2]]
const LISTWA: V3 = [21, 0, -52]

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
/** punkt trasy w miejscu u (0 = początek, 1 = koniec) */
const na = (P: V3[], u: number): V3 => {
  const L = dlugosci(P)
  const s = clamp01(u) * L[L.length - 1]
  let i = 1
  while (i < L.length - 1 && L[i] < s) i++
  return lerp3(P[i - 1], P[i], (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]))
}
const krzywaKabla = (p: V3[]) => new THREE.CatmullRomCurve3(p.map((x) => new THREE.Vector3(...x)), false, 'centripetal', 0.5).getSpacedPoints(150).map((v) => [v.x, v.y, v.z] as V3)

/** Nić o stałej grubości na ekranie. Zwykła: jak żyła w środku kabla (rysowana tuż przed nim). Na wylot: widać ją przez obudowę. */
class Nic {
  m: THREE.Mesh
  kula: THREE.Mesh
  private geo = new THREE.BufferGeometry()
  private ile = 240
  private s = 8
  constructor(d: Drukarka, naWylot: boolean) {
    const { ile, s } = this
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ile + 1) * (s + 1) * 3), 3))
    const I: number[] = []
    for (let i = 0; i < ile; i++)
      for (let j = 0; j < s; j++) {
        const a = i * (s + 1) + j
        I.push(a, a + 1, a + s + 1, a + 1, a + s + 2, a + s + 1)
      }
    this.geo.setIndex(I)
    const mat = new THREE.MeshBasicMaterial({ color: PRAD, toneMapped: false, side: THREE.DoubleSide, depthTest: !naWylot, transparent: naWylot })
    if (!naWylot)
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.xyz *= 1. - 3. / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;')
      }
    this.m = new THREE.Mesh(this.geo, mat)
    this.kula = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat)
    this.m.frustumCulled = this.kula.frustumCulled = false
    if (naWylot) this.m.renderOrder = this.kula.renderOrder = 20
    d.g.add(this.m, this.kula)
    this.ukryj()
  }
  ukryj() {
    this.m.visible = this.kula.visible = false
  }
  ustaw(P: V3[], u0: number, u1: number, c: Kadr, o: { glowa?: number; px?: number } = {}) {
    if (u1 - u0 < 1e-4) return
    const { glowa = 1, px = 5 } = o
    const { ile, s } = this
    const f = new THREE.Vector3(c.cel[0] - c.poz[0], c.cel[1] - c.poz[1], c.cel[2] - c.poz[2]).normalize()
    const naPx = (2 * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080
    const gr = (p: V3) => Math.max(0.05, px * naPx * Math.max(2, (p[0] - c.poz[0]) * f.x + (p[1] - c.poz[1]) * f.y + (p[2] - c.poz[2]) * f.z))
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
    this.kula.scale.setScalar(gr(g) * (1 + 1.3 * glowa))
  }
}

// ───────────────────────── kable i wtyczki ─────────────────────────

type Wlasne = { kab: Nic; wew: Nic; wtyk2: THREE.Group; kabelL: Kabel; mat: THREE.MeshPhysicalMaterial }
const WL = new WeakMap<Drukarka, Wlasne>()
/** rzeczy dołożone do modelu tylko na potrzeby tego filmu: linia w kablu i w drukarce, druga wtyczka, kabel lampki */
const moje = (d: Drukarka): Wlasne => {
  const jest = WL.get(d)
  if (jest) return jest
  const mat = d.dod.kabelZas.m.material as THREE.MeshPhysicalMaterial
  const kolor = mat.color.clone()
  // lampka i listwa mają własny kabel: zmiana koloru kabla drukarki ich nie rusza
  const matL = mat.clone()
  const wtyk2 = d.dod.wtykSc.clone()
  wtyk2.traverse((o) => { if (o instanceof THREE.Mesh && o.material === mat) o.material = matL })
  const w: Wlasne = { kab: new Nic(d, false), wew: new Nic(d, true), wtyk2, kabelL: new Kabel(0.26, matL, 90), mat }
  d.g.add(wtyk2, w.kabelL.m)
  const zeruj = () => {
    w.kab.ukryj()
    w.wew.ukryj()
    wtyk2.visible = w.kabelL.m.visible = false
    mat.color.copy(kolor)
  }
  zeruj()
  d.poZeruj.push(zeruj)
  WL.set(d, w)
  return w
}
type Konc = { poz: V3; obrY: number; obrX: number }
/** wtyczka przy gniazdku g, wysunięta o wys cm */
const przy = (g: Gn, wys: number): Konc => ({ poz: [g.p[0] + Math.sin(g.y) * (WSUN + wys), g.p[1], g.p[2] + Math.cos(g.y) * (WSUN + wys)], obrY: g.y, obrX: 0 })
const W_LISTWIE: Konc = { poz: [LISTWA[0] - 3.2, 1.75, LISTWA[2]], obrY: Math.PI, obrX: -Math.PI / 2 }
/** punkty na osi wtyczki (l cm za jej czołem) */
const osK = (q: Konc) => {
  const v = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(q.obrX, q.obrY, 0, 'YXZ'))
  return (l: number): V3 => [q.poz[0] + v.x * l, q.poz[1] + v.y * l, q.poz[2] + v.z * l]
}
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const Z230 = H.w === 'ZT230'
  const { ED } = kadry200(H)
  const ZL = zlacza(H.w)
  const [W, Z] = [ZL.wlacznik, ZL.zasilanie]
  const L0 = LED(0)
  const L4 = LED(4)

  // ───── trasy: kabel (od gniazdka do gniazda zasilania) i droga w drukarce ─────
  const sPrzod: V3[] = [[Z[0] - 5, 0.5, Z[2] - 22], [-27, 0.4, -38], [-42, 0.4, -26], [-50, 1.4, -17]]
  const sTyl = (druk: number): V3[] => [[Z[0] + 3, 0.5, Z[2] - 26 - druk], [8, 0.4, -48 - 0.5 * druk], [24, 0.6, -54]]
  const sListwa: V3[] = [[Z[0] + 1, 0.5, Z[2] - 24], [4, 0.5, -48], [13, 6, -58]]
  /** kabel z wtyczką drukarki wysuniętą o druk; ods = przesunięcie całego kabla */
  const kabel = (d: Drukarka, druk: number, q: Konc, sr: V3[], ods: V3 = [0, 0, 0]) => {
    const { dod } = d
    const p = plus([Z[0], Z[1], Z[2] - druk], ods)
    const w = osK({ ...q, poz: plus(q.poz, ods) })
    dod.wtykC13.visible = dod.wtykSc.visible = true
    dod.wtykC13.position.set(...p)
    dod.wtykSc.position.set(...w(0))
    dod.wtykSc.rotation.set(q.obrX, q.obrY, 0, 'YXZ')
    dod.kabelZas.ustaw([plus(p, [0, 0, -3.5]), plus(p, [0, -0.2, -7.5]), ...sr.map((x) => plus(x, ods)), w(8), w(3.3)])
  }
  const trasy = new Map<string, V3[]>()
  const trasa = (klucz: string, druk: number, q: Konc, sr: V3[]) => {
    let P = trasy.get(klucz)
    if (!P) {
      const w = osK(q)
      P = [w(-0.2), ...krzywaKabla([[Z[0], Z[1], Z[2] - druk - 3.5], [Z[0], Z[1] - 0.2, Z[2] - druk - 7.5], ...sr, w(8), w(3.3)]).reverse(), [Z[0], Z[1], Z[2] - druk - 0.1]]
      if (trasy.size > 40) trasy.clear()
      trasy.set(klucz, P)
    }
    return P
  }
  const DO_PRZODU = trasa('przod', 0, przy(PRZOD, 0), sPrzod)
  const DO_TYLU = trasa('tyl', 0, przy(TYLNE, 0), sTyl(0))
  // od gniazda zasilania do wyłącznika (po tylnej ściance) i dalej przez środek do diod
  const PZ = 0.35
  const DO_WYL: V3[] = [[Z[0], Z[1], Z[2] + PZ], [Z[0], Z[1] + 1.9, Z[2] + PZ], [W[0], Z[1] + 3.1, Z[2] + PZ], [W[0], W[1] - 1.5, W[2] + PZ]]
  const ZA_WYL: V3[] = [[W[0], W[1] - 1.5, W[2] + PZ], [W[0], W[1], W[2] + PZ], [W[0], W[1], W[2] + 3], [W[0], W[1] + 1, W[2] + 4], [W[0], L0[1] - 1, W[2] + 4], [W[0], L0[1], W[2] + 5], [W[0], L0[1], L0[2] - 2.4], [L0[0], L0[1], L0[2]], [L4[0], L4[1], L4[2]]]
  const WNETRZE = [...DO_WYL, ...ZA_WYL.slice(1)]
  const uWyl = dlugosci(DO_WYL)[3] / dlugosci(WNETRZE)[WNETRZE.length - 1]
  const LK = (P: V3[]) => dlugosci(P)[P.length - 1]
  const SRO = (dlugosci(WNETRZE)[4] / LK(WNETRZE) - uWyl) / (1 - uWyl) // środek klawisza wyłącznika
  /** cała droga: x od 0 (gniazdko) do 1 (wyłącznik), potem do 2 (ostatnia dioda); od = skąd linia jest widoczna */
  const linia = (d: Drukarka, c: Kadr, P: V3[], x: number, o: { glowa?: number; od?: number } = {}) => {
    const { kab, wew } = moje(d)
    const { glowa = 1, od = 0 } = o
    const uz = LK(P) / (LK(P) + LK(DO_WYL)) // gdzie na odcinku 0..1 jest gniazdo zasilania
    if (od < uz) kab.ustaw(P, od / uz, clamp01(x / uz), c, { glowa: x < uz ? glowa : 0 })
    if (x > uz) wew.ustaw(WNETRZE, od > 1 ? uWyl : 0, x <= 1 ? uWyl * ((x - uz) / (1 - uz)) : lerp(uWyl, 1, x - 1), c, { glowa })
  }
  /** koniec linii drży tam, gdzie coś ją przerywa */
  const drzy = (t: number) => (Math.sin(t * 23) > 0.2 ? 0.006 : 0)

  const wylaczona = (d: Drukarka) => {
    panel(d, CIEMNA)
    if (Z230) d.lcd(null)
  }
  const N = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: zalane(NOC, cien(c)) } }
  const J = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: jasno(cien(c)) } }

  const PANB = Z230 ? 12.4 : 10.4

  // ═════ 1. Linia biegnie z gniazdka do drukarki, dochodzi do wyłącznika i gaśnie; kadr gaśnie razem z nią ═════
  const s2 = S(2)
  const STOP = 1.3
  const GAS1 = T(1, 'nie') + 0.02
  const DIO1 = T(1, Z230 ? 'ekran' : 'żadna')
  const W1K = Z230 ? DIO1 - 0.02 : DIO1 - 0.24
  const kA: Kl[] = [
    { t: 0, az: -30, el: 8, d: 152, cel: [-17, 19.6, -5], fov: 28 },
    { t: STOP, az: -37, el: 8, d: 140, cel: [-15, 19.4, -5], fov: 28 },
    { t: GAS1, az: -38, el: 8, d: 138, cel: [-14.6, 19.4, -5], fov: 28 },
    { t: GAS1 + 0.44, az: -8, el: 5, d: 109, cel: [0, 22.4, 0], fov: 28 },
    { t: W1K, az: -5, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: W1K + 0.46, az: -9, el: 5, d: PANB * 1.12, cel: ED, fov: 28 },
    { t: s2 + 0.1, az: 4, el: 4, d: PANB, cel: ED, fov: 28 },
  ]
  const nazwa = haslo({ tx: H.w, ref: lot(0.9, kA, { dryf: 0 }), gora: GORA200, szer: 0.5 })
  const symptom = haslo({ tx: 'NIE WŁĄCZA SIĘ', ref: lot((GAS1 + 0.4 + W1K) / 2, kA, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const pA = (d: Drukarka, t: number, ciemno: boolean): Kadr => {
    const c = lot(t, kA)
    wylaczona(d)
    d.dod.wlacznik(0)
    if (t < W1K + 0.4) {
      d.dod.sciana(PRZOD.p, PRZOD.y)
      kabel(d, 0, przy(PRZOD, 0), sPrzod)
    }
    if (!ciemno) {
      nazwa(d, c, 1, '#16222D')
      const x = k(t, -0.35, STOP, (v) => v ** 1.1)
      if (t < STOP + 0.5) linia(d, c, DO_PRZODU, x - (t > STOP ? drzy(t) : 0) - 0.012 * Math.abs(drga(t, STOP, 7, 6)))
      else linia(d, c, DO_PRZODU, 1, { od: k(t, STOP + 0.5, GAS1 + 0.06, IN) })
    } else symptom(d, c, oknoSlowa(t, GAS1 + 0.3, W1K + 0.06), '#FFFFFF', { dy: -0.8 * (1 - k(t, GAS1 + 0.3, GAS1 + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: J((d, t) => pA(d, t, false)) })
  B.dz('prad', 0.45, 0.55)
  B.dz('szum', 0.2, 0.35)
  B.dz('uderzenie', STOP, 0.8)
  B.dz('lampka', GAS1, 0.8)
  B.dz('prasa', GAS1 + 0.06, 0.8)
  B.dz('uderzenie', GAS1 + 0.34, 0.8)
  B.dz('szum', W1K + 0.2, 0.45)
  if (Z230) B.napis('pusty ekran', T(1, 'pusty') - 0.04, s2 + 0.02)
  else B.napis('żadna dioda nie świeci', T(1, 'żadna') + 0.1, s2 + 0.02)

  // ═════ 2–3. Jedno ujęcie dookoła na tył: linia czeka pod wyłącznikiem; rysuje kreskę i kółko; kabel wychodzi z obu stron ═════
  const pra = T(2, 'prądu')
  const tyl = T(2, 'tyłu')
  const prz = T(2, 'przełącznik')
  const KRE = T(2, 'kreska') + 0.12
  const KOL = T(2, 'kółko') + 0.08
  const s3 = S(3)
  const s4 = S(4)
  const wyj = T(3, 'wyjmij')
  const W1 = wyj + 0.14 // wtyczka wychodzi z drukarki
  const W2 = T(3, 'obu') + 0.06 // i z gniazdka
  const pot = T(3, 'potem')
  const kon = T(3, 'końca')
  const naj = T(3, 'najpierw')
  const D1 = T(3, 'drukarkę', 2) + 0.2 // wbita w drukarkę
  const poz = T(3, 'później')
  const D2 = T(3, 'gniazdko') + 0.16 // i w gniazdko
  const POD = s3 + 0.02 // kadr dzieli się na dwa
  // granica połówek: z lewej gniazdko, z prawej drukarka; szersza jest ta, o której mowa
  const X = (t: number) => {
    if (t < naj) return 960 * k(t, POD, POD + 0.5, IO)
    if (t < poz) return lerp(960, 700, k(t, naj - 0.02, naj + 0.4, IO))
    if (t < D2 + 0.2) return lerp(700, 1260, k(t, poz - 0.02, poz + 0.4, IO))
    return lerp(1260, 1940, k(t, s4 - 0.14, s4 + 0.36, IO))
  }
  const SRW: V3 = [W[0], W[1], W[2]]
  const DOL: V3 = [Z[0] - 0.4, Z[1] + 0.4, Z[2] - 3.4]
  const kT: Kl[] = [
    { t: s2 - 0.05, az: 4, el: 4, d: PANB, cel: ED, fov: 28 },
    { t: pra, az: -48, el: 9, d: 84, cel: [-3, 15, 2], fov: 28 },
    { t: lerp(pra, tyl, 0.6), az: -104, el: 12, d: 92, cel: [-6, 11, -9], fov: 28 },
    { t: tyl + 0.3, az: -156, el: 12, d: 78, cel: [2, 9, -24], fov: 28 },
    { t: prz + 0.1, az: -172, el: 6, d: 30, cel: [-9, (W[1] + Z[1]) / 2 + 0.4, W[2]], fov: 28 },
    { t: KRE - 0.08, az: -176, el: 4, d: 19, cel: SRW, fov: 28 },
    { t: s3, az: -180, el: 4, d: 18, cel: SRW, fov: 28 },
    { t: POD + 0.6, az: -170, el: 7, d: 26, cel: lerp3(SRW, DOL, 0.55), fov: 28 },
    { t: W1 + 0.4, az: -150, el: 10, d: 34, cel: plus(DOL, [0, 0.4, -1.6]), fov: 28 },
    { t: pot, az: -148, el: 10, d: 34, cel: plus(DOL, [0, 0.4, -1.6]), fov: 28 },
    { t: D1 - 0.05, az: -142, el: 9, d: 22, cel: plus(DOL, [0, 0, 1.2]), fov: 28 },
    { t: poz + 0.3, az: -144, el: 9, d: 24, cel: plus(DOL, [0, 1.4, 0.8]), fov: 28 },
    { t: s4 + 0.5, az: -150, el: 9, d: 26, cel: plus(DOL, [0, 2, 0.8]), fov: 28 },
  ]
  const druk = (t: number) => {
    if (t < W1 - 0.05) return 0
    if (t < pot + 0.1) return 8 * k(t, W1 - 0.05, W1 + 0.5, OUT)
    if (t < D1 - 0.16) return lerp(8, 1.7, k(t, pot + 0.1, kon, IO)) + 0.12 * drga(t, kon, 6, 8)
    return 1.7 * (1 - k(t, D1 - 0.16, D1, IN))
  }
  const wys = (t: number) => {
    if (t < s4 + 0.3) return 8 * k(t, W2 - 0.05, W2 + 0.5, OUT) * (1 - k(t, poz + 0.1, D2, IN))
    return 44 * k(t, s4 + 0.3, s4 + 1, IN)
  }
  /** stan kabla i linii w scenach 3–4, wspólny dla obu połówek kadru */
  const kable = (d: Drukarka, t: number, c: Kadr) => {
    const [a, b] = [druk(t), wys(t)]
    d.dod.sciana(TYLNE.p, TYLNE.y)
    if (b < 43) kabel(d, a, przy(TYLNE, b), sTyl(a))
    if (t < W2 - 0.05) {
      if (a < 0.05) linia(d, c, DO_TYLU, 1 - drzy(t))
      else {
        const P = trasa(`t${a.toFixed(2)}`, a, przy(TYLNE, 0), sTyl(a))
        moje(d).kab.ustaw(P, 0, 1 - drzy(t), c)
      }
    } else if (t < W2 + 0.3) {
      // wtyczka wychodzi z gniazdka: reszta prądu ucieka z kabla
      const P = trasa(`w${a.toFixed(2)}-${b.toFixed(2)}`, a, przy(TYLNE, b), sTyl(a))
      moje(d).kab.ustaw(P, k(t, W2 - 0.05, W2 + 0.3, IN), 1, c)
    } else if (t > D2 && t < s4 + 0.4) linia(d, c, DO_TYLU, k(t, D2 + 0.02, D2 + 0.62, IO) - (t > D2 + 0.62 ? drzy(t) : 0), { od: k(t, s4 + 0.1, s4 + 0.38, IN) })
  }
  const pT = (d: Drukarka, t: number): Kadr => {
    let c = lot(t, kT)
    // miejsce na rysowany znak z lewej, potem środek prawej połówki
    c = wBok(c, lerp(0.17 * k(t, prz + 0.4, KRE - 0.05, IO), X(t) / 3840, k(t, POD, POD + 0.5, IO)))
    wylaczona(d)
    d.dod.wlacznik(t < KRE - 0.03 ? 0 : t < KOL ? k(t, KRE - 0.03, KRE + 0.03, (v) => v) : 1 - k(t, KOL - 0.03, KOL + 0.03, (v) => v))
    if (t < s2 + 0.4) return c
    if (t < W1 - 0.06) {
      kabel(d, 0, przy(TYLNE, 0), sTyl(0))
      if (t > tyl - 0.1) d.dod.sciana(TYLNE.p, TYLNE.y)
      const x = lerp(0.35, 1, k(t, pra + 0.1, prz + 0.12, IO))
      const przez = t < KOL ? k(t, KRE, KRE + 0.16) : 1 - k(t, KOL, KOL + 0.1)
      if (t > pra + 0.1) linia(d, c, DO_TYLU, przez > 0 ? 1 + SRO * przez : x - (t > prz + 0.12 ? drzy(t) : 0), { glowa: przez > 0 ? 0 : 1 })
    } else kable(d, t, c)
    return c
  }
  B.ujecie({ od: s2 - 0.04, poza: N(pT) })
  // ciemność z diody leży nad sceną 1, a scena 2 zaczyna się tym samym kadrem panelu
  B.U.splice(1, 0, { od: GAS1, doo: s2 - 0.03, krag: { p: L0, dl: 0.36 }, poza: N((d, t) => pA(d, t, true)) })

  /** znak rysowany linią wychodzącą z wyłącznika: kreska (prąd płynie dalej) i kółko (droga zamknięta) */
  const ZN: [number, number] = [520, 560]
  B.N.push({
    od: KRE - 0.02,
    doo: s3 + 0.14,
    poza: N(pT),
    el: (t, c) => {
      const [wx, wy] = naEkran(c, [W[0], W[1], W[2] - 0.2])
      const zj = k(t, s3 - 0.14, s3 + 0.12, IN)
      const a = k(t, KRE, KRE + 0.2, IO)
      const b = k(t, KRE + 0.16, KRE + 0.46, IO)
      const wyk = k(t, KOL, KOL + 0.16, IN)
      const zwin = k(t, KRE + 0.5, KRE + 0.76, IO) // linia dopływa do kreski i zostaje sam znak
      const O = k(t, KOL + 0.12, KOL + 0.56, IO)
      const st = 1 + 0.05 * drga(t, KRE + 0.46, 5, 8)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - zj }}>
          {t < KOL + 0.16 && (
            <g fill="none" stroke={PRAD} strokeLinecap="round">
              {zwin < 1 && <path d={`M${wx - 80} ${wy}L${ZN[0]} ${wy}`} pathLength={1} strokeWidth={10} strokeDasharray={`${Math.max(0.001, a - zwin)} 2`} strokeDashoffset={-zwin} />}
              {b > 0 && <path d={`M${ZN[0]} ${wy - 210 * b * st * (1 - wyk)}V${wy + 210 * b * st * (1 - wyk)}`} strokeWidth={76 * (1 - wyk) * Math.min(1, b * 1.6)} strokeLinecap="butt" />}
            </g>
          )}
          {/* ten sam znak co na klawiszu: kółko przerwane u góry i kreska w przerwie */}
          {O > 0 && (
            <g fill="none" stroke={BRAK} strokeWidth={64}>
              <path d={`M${ZN[0] + 172 * Math.sin(0.55)} ${wy + 20 - 172 * Math.cos(0.55)}A172 172 0 1 1 ${ZN[0] - 172 * Math.sin(0.55)} ${wy + 20 - 172 * Math.cos(0.55)}`} pathLength={1} strokeDasharray={`${O} 2`} />
              {O > 0.72 && <path d={`M${ZN[0]} ${wy - 235}V${wy - 235 + 230 * k(O, 0.72, 1, OUT)}`} />}
            </g>
          )}
        </svg>
      )
    },
  })
  B.podpis('przełącznik', [W[0] + 0.5, W[1] + 1.15, W[2]], prz + 0.12, KRE - 0.24, -520, -150, { poza: N(pT) })
  B.napis('włączona', T(2, 'włączona') - 0.04, KOL - 0.08, { x: ZN[0], y: 920 })
  B.napis('wyłączona', T(2, 'wyłączona') - 0.04, s3 - 0.06, { x: ZN[0], y: 920 })
  B.dz('szum', s2 + 0.4, 0.45)
  B.dz('prad', pra + 0.2, 0.45)
  B.dz('klik', prz + 0.14, 0.5)
  B.dz('przelacznik', KRE, 1)
  B.dz('prad', KRE + 0.1, 0.35)
  B.dz('uderzenie', KRE + 0.42, 0.7)
  B.dz('przelacznik', KOL, 1)
  B.dz('lampka', KOL + 0.06, 0.6)
  B.dz('uderzenie', KOL + 0.5, 0.5)

  // ═════ 3. Lewa połówka: gniazdko; w scenie 4 zajmuje cały kadr ═════
  const s5 = S(5)
  const sam = T(4, 'samo')
  const pod = T(4, 'podłącz')
  const L1 = T(4, 'coś') - 0.02 // wtyczka lampki w gniazdku
  const SWI = T(4, 'działa') + 0.02 // lampka świeci
  const GP = TYLNE.p
  const SRG: V3 = [GP[0] - 1.6, GP[1] - 0.6, GP[2] - 2.4]
  const kG: Kl[] = [
    { t: s3, az: -168, el: 8, d: 36, cel: SRG, fov: 28 },
    { t: W2 + 0.4, az: -176, el: 9, d: 37, cel: plus(SRG, [-1.6, 0, -2]), fov: 28 },
    { t: kon, az: -172, el: 9, d: 36, cel: plus(SRG, [-1.4, 0, -1.6]), fov: 28 },
    { t: D2, az: -164, el: 8, d: 28, cel: plus(SRG, [0, 1.6, 0]), fov: 28 },
    { t: s4, az: -160, el: 7, d: 29, cel: plus(SRG, [0, 1.6, 0]), fov: 28 },
    { t: sam + 0.24, az: -146, el: 5, d: 27, cel: plus(GP, [-0.4, 0, -0.4]), fov: 28 },
    { t: pod, az: -150, el: 6, d: 30, cel: plus(GP, [-0.8, -0.2, -0.8]), fov: 28 },
    { t: L1 + 0.04, az: -160, el: 8, d: 52, cel: [34, 11, -42], fov: 28 },
    { t: SWI, az: -168, el: 9, d: 84, cel: [24, 11, -40], fov: 28 },
    { t: s5 + 0.5, az: -172, el: 8, d: 78, cel: [21, 11.4, -40], fov: 28 },
  ]
  const trasaLampki = ((): V3[] => {
    const w = osK(przy(TYLNE, 0))
    return [w(-0.2), ...krzywaKabla([w(3.3), w(8), [33, 0.5, -55], [25, 0.4, -58], [18.6, 0.5, -55]]), [LAMPA[0], 1, LAMPA[2]], [LAMPA[0], 6, LAMPA[2]], ZAROWKA]
  })()
  const pG = (d: Drukarka, t: number): Kadr => {
    let c = lot(t, kG)
    c = wBok(c, (X(t) / 3840 - 0.5) * (1 - k(t, s4 - 0.14, s4 + 0.36, IO)))
    wylaczona(d)
    d.dod.wlacznik(0)
    kable(d, t, c)
    if (t > sam) {
      const { dod } = d
      const { wtyk2, kabelL, kab } = moje(d)
      const w2 = 26 * (1 - k(t, pod - 0.1, L1, IN))
      const q = przy(TYLNE, w2)
      wtyk2.visible = true
      wtyk2.position.set(...q.poz)
      wtyk2.rotation.set(0, q.obrY, 0, 'YXZ')
      const w = osK(q)
      dod.lampka.visible = true
      dod.lampka.position.set(...LAMPA)
      kabelL.ustaw([w(3.3), w(8), lerp3([33, 0.5, -55], w(16), 0.5 * clamp01(w2 / 26)), [25, 0.4, -58], [18.6, 0.5, -55]])
      if (t > L1) kab.ustaw(trasaLampki, 0, k(t, L1 + 0.04, SWI, (v) => lerp(v, v * v, 0.5)), c, { glowa: t < SWI ? 1 : 0 })
      dod.swiecLampka(t < SWI ? 0 : 1)
    }
    return c
  }
  B.ujecie({ od: POD, sc: (t) => (X(t) >= 1930 ? null : `M0 0H${Math.max(0, X(t)).toFixed(1)}V1080H0Z`), poza: N(pG) })
  B.N.push({ od: POD, doo: s4 + 0.4, el: (t) => <div style={{ position: 'absolute', left: X(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF', opacity: X(t) > 4 ? 1 : 0 }} /> })
  B.napis('najpierw wyłącz', Math.max(T(3, 'wyłącz') - 0.02, POD + 0.4), wyj - 0.08)
  B.napis('wyjmij z obu stron', wyj - 0.02, pot - 0.14)
  B.napis('wciśnij do końca', T(3, 'wciśnij') - 0.04, naj - 0.12)
  B.napis('najpierw drukarka', naj, poz - 0.22, { x: 1310 })
  B.napis('potem gniazdko', poz, s4 - 0.08, { x: 630 })
  B.dz('wysun', POD + 0.2, 0.6)
  B.dz('wysun', W1, 0.8)
  B.dz('wysun', W2, 0.8)
  B.dz('lampka', W2 + 0.1, 0.5)
  B.dz('szum', pot + 0.3, 0.35)
  B.dz('klik', kon - 0.04, 0.45)
  B.dz('szum', naj + 0.1, 0.3)
  B.dz('wtyczka', D1, 1)
  B.dz('uderzenie', D1, 0.5)
  B.dz('szum', poz + 0.1, 0.35)
  B.dz('wtyczka', D2, 1)
  B.dz('uderzenie', D2, 0.5)
  B.dz('prad', D2 + 0.25, 0.4)

  // ═════ 4. Samo gniazdko: lampka; gdy zaświeci, robi się jasno ═════
  B.napis('samo gniazdko', sam - 0.04, pod - 0.12)
  B.napis('coś, co na pewno działa', L1 - 0.02, T(4, 'przykład') - 0.12)
  B.napis('na przykład lampka', T(4, 'przykład') - 0.02, s5 - 0.02)
  B.dz('wysun', s4 + 0.4, 0.8)
  B.dz('szum', s4 + 0.1, 0.4)
  B.dz('wtyczka', L1, 1)
  B.dz('prad', L1 + 0.4, 0.4)
  B.dz('lampka', SWI, 1)
  B.dz('uderzenie', SWI + 0.1, 0.6)
  B.ujecie({ od: SWI, krag: { p: ZAROWKA, dl: 0.5 }, poza: J(pG) })

  // ═════ 5. Listwa przerywa drogę; kabel prosto do ściany; inny kabel ═════
  const lis = T(5, 'listwę')
  const prze = T(5, 'przedłużacz')
  const omi = T(5, 'omiń')
  const pro = T(5, 'prosto')
  const DS = T(5, 'ściany') + 0.16
  const inn = T(5, 'innego')
  const s6 = S(6)
  const MOC = s6 + 0.5 // wyłącznik na kreskę
  const K0 = T(5, 'spróbuj') + 0.16 // stary kabel wychodzi
  const K1 = inn - 0.08 // wjeżdża inny
  const K2 = T(5, 'kabla') + 0.12 // wciśnięty z obu stron
  const PRZER = lis + 0.36 // linia staje w listwie
  const k5: Kl[] = [
    { t: s5 - 0.1, az: -164, el: 14, d: 92, cel: [18, 8, -32], fov: 28 },
    { t: PRZER, az: -168, el: 17, d: 74, cel: [20, 6, -40], fov: 28 },
    { t: omi - 0.05, az: -172, el: 18, d: 70, cel: [19, 6, -40], fov: 28 },
    { t: pro, az: -168, el: 14, d: 92, cel: [16, 9, -30], fov: 28 },
    { t: DS, az: -164, el: 13, d: 90, cel: [17, 9.4, -30], fov: 28 },
    { t: K1, az: -166, el: 14, d: 94, cel: [16, 9, -31], fov: 28 },
    { t: K2 + 0.1, az: -168, el: 13, d: 88, cel: [15, 9, -30], fov: 28 },
    { t: MOC - 0.16, az: -174, el: 6, d: 27, cel: [-9, W[1] - 1.2, W[2]], fov: 28 },
    { t: MOC + 0.5, az: -178, el: 5, d: 22, cel: SRW, fov: 28 },
  ]
  const trasaListwy = ((): V3[] => {
    const w = osK(przy(TYLNE, 0))
    return [w(-0.2), ...krzywaKabla([w(3.3), w(8), [38, 0.6, -56], [LISTWA[0] + 13, 1.6, LISTWA[2]]])]
  })()
  // w listwie linia świeci na wylot i staje, zanim dojdzie do wtyczki drukarki
  const WL_W: V3[] = [[LISTWA[0] + 13, 1.6, LISTWA[2]], [LISTWA[0] - 3.2, 1.6, LISTWA[2]]]
  const KU: V3 = [-34, 0, -92] // w tę stronę kable wyjeżdżają z kadru, po podłodze do widza
  const p5 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k5)
    const { kab, wew, wtyk2, mat } = moje(d)
    const o = d.dod
    wylaczona(d)
    o.wlacznik(k(t, MOC - 0.03, MOC + 0.03, (v) => v))
    o.sciana(TYLNE.p, TYLNE.y)
    // wtyczka drukarki: z listwy łukiem do ściany; potem zamiana kabla na inny
    const gora = k(t, omi - 0.02, omi + 0.3, OUT)
    const lec = k(t, pro - 0.75, DS - 0.16, IO)
    const wbij = k(t, DS - 0.16, DS, IN)
    const A = W_LISTWIE
    const cel = przy(TYLNE, 5)
    const wy = k(t, K0, K0 + 0.2, OUT)
    const precz = k(t, K0 + 0.14, K1 + 0.02, IN)
    if (t < K1 + 0.02) {
      let q: Konc
      if (wy > 0) q = przy(TYLNE, 5 * wy)
      else if (lec <= 0) q = { ...A, poz: plus(A.poz, [0, 9 * gora, 0]) }
      else {
        // najkrótszy obrót od pionu do ściany
        const dY = Math.atan2(Math.sin(TYLNE.y - A.obrY), Math.cos(TYLNE.y - A.obrY))
        q = { poz: wbij > 0 ? przy(TYLNE, 5 * (1 - wbij)).poz : lerp3(plus(A.poz, [0, 9 + 5 * Math.sin(Math.PI * lec), 0]), cel.poz, lec), obrY: A.obrY + dY * lec, obrX: A.obrX * (1 - lec) }
      }
      const sr = sListwa.map((p, i) => lerp3(p, sTyl(5 * wy)[i], Math.max(lec, wy)))
      kabel(d, 5 * wy, q, sr, [KU[0] * precz, 0, KU[2] * precz])
    } else {
      const we = 1 - k(t, K1 + 0.02, K2 - 0.12, OUT)
      const ws = 5 * (1 - k(t, K2 - 0.12, K2, IN))
      mat.color.set('#C3CAD0')
      kabel(d, ws, przy(TYLNE, ws), sTyl(ws), [KU[0] * we, 0, KU[2] * we])
    }
    // listwa z własną wtyczką odjeżdża do widza
    const x = k(t, omi + 0.14, omi + 0.95, IN)
    if (x < 1) {
      const [ox, oz] = [-10 * x, -84 * x]
      o.listwa.visible = true
      o.listwa.position.set(LISTWA[0] + ox, LISTWA[1] + Math.abs(0.16 * drga(t, PRZER, 8, 8)), LISTWA[2] + oz)
      o.listwa.rotation.y = Math.PI
      const q = przy(TYLNE, 8 * k(t, omi + 0.02, omi + 0.34, OUT))
      q.poz = plus(q.poz, [ox, -10 * x, oz])
      wtyk2.visible = true
      wtyk2.position.set(...q.poz)
      wtyk2.rotation.set(0, q.obrY, 0, 'YXZ')
      const w = osK(q)
      o.kabelListwy.ustaw([w(3.3), w(8), [38 + ox, 0.6, -56 + oz], [LISTWA[0] + 13 + ox, 1.6, LISTWA[2] + oz]])
      if (t < omi + 0.04) {
        // w listwie linia próbuje przejść dalej i za każdym razem staje
        const u = k(t, s5 + 0.08, PRZER, (v) => v)
        kab.ustaw(trasaListwy, 0, k(u, 0, 0.72), c, { glowa: u < 0.72 ? 1 : 0 })
        const e = k(u, 0.72, 1) * 0.74 - 0.05 * Math.abs(drga(t, PRZER, 7, 6)) - (t > PRZER + 0.4 ? 0.09 * Math.abs(Math.sin((t - PRZER - 0.4) * 9)) : 0)
        if (u > 0.72) wew.ustaw(WL_W, 0, Math.max(0.01, e), c)
      }
    }
    if (t > DS && t < K0) linia(d, c, DO_TYLU, k(t, DS + 0.02, K0 - 0.05, IO))
    if (t > K2) {
      const f = k(t, MOC, MOC + 0.2)
      linia(d, c, DO_TYLU, f > 0 ? 1 + SRO * f : k(t, K2 + 0.02, MOC - 0.2, IO) - (t > MOC - 0.2 ? drzy(t) : 0), { glowa: f > 0 ? 0 : 1 })
    }
    return c
  }
  B.ujecie({ od: s5 - 0.04, krag: { p: ZAROWKA, dl: 0.4 }, poza: J(p5) })
  B.ujecie({ od: PRZER, krag: { p: [LISTWA[0], 2, LISTWA[2]], dl: 0.4 }, poza: N(p5) })
  B.napis('listwa albo przedłużacz', prze - 0.04, omi - 0.14)
  B.napis('bez listwy', omi - 0.02, pro - 0.3)
  B.napis('prosto do ściany', pro - 0.04, K0 - 0.04)
  B.napis('inny kabel', inn - 0.04, s6 + 0.16)
  B.dz('lampka', s5, 0.7)
  B.dz('prad', lis - 0.1, 0.4)
  B.dz('prasa', PRZER, 0.9)
  B.dz('wysun', omi + 0.06, 0.7)
  B.dz('szum', omi + 0.5, 0.5)
  B.dz('wtyczka', DS, 1)
  B.dz('uderzenie', DS, 0.6)
  B.dz('wysun', K0 + 0.04, 0.8)
  B.dz('szum', K1 + 0.1, 0.4)
  B.dz('wtyczka', K2, 1)
  B.dz('prad', K2 + 0.2, 0.5)

  // ═════ 6. Wyłącznik na kreskę: światło, linia przebiega przez drukarkę do diod; dwie sekundy ciszy; zielony STATUS i GOTOWE ═════
  const s7 = S(7)
  const DIO = Z230 ? T(6, 'zapalają') : T(6, 'diody') + 0.02
  const ZIE = Z230 ? T(6, 'ekran') + 0.48 : T(6, 'zielony')
  // wszystkie diody naraz (STATUS na zielono, reszta na żółto), po chwili zostaje sam zielony STATUS: tak mówi tabela diod Zebry
  const SAM = Z230 ? T(6, 'ekran') + 0.12 : T(6, 'sekundach') + 0.12
  const diody = (t: number): St[] => (t < DIO ? [null, null, null, null, null] : t < SAM ? ['g', 'y', 'y', 'y', 'y'] : ['g', null, null, null, null])
  const GOT = ZIE + 0.44
  const GAS = T(7, 'dalej') + 0.02
  const PRZEZ = DIO - 0.02 // linia dochodzi do diod
  const EDP: V3 = Z230 ? plus(ED, [0, 0.55, 0]) : ED // podpis nad diodami ma swoje miejsce
  const k6: Kl[] = [
    { t: MOC - 0.05, az: -177, el: 5.4, d: 23, cel: SRW, fov: 28 },
    { t: MOC + 0.12, az: -168, el: 6, d: 27, cel: SRW, fov: 28 },
    { t: lerp(MOC, DIO, 0.62), az: -82, el: 8, d: 84, cel: [-6, 15, 1], fov: 28 },
    { t: DIO + 0.1, az: -14, el: 5, d: PANB * 1.3, cel: EDP, fov: 28 },
    { t: ZIE + 0.02, az: 4, el: 4, d: PANB, cel: EDP, fov: 28 },
    { t: ZIE + 0.5, az: 9, el: 5, d: 108, cel: [0, 22.4, 0], fov: 28 },
    { t: GAS + 0.4, az: 2, el: 5, d: 103, cel: [0, 22.4, 0], fov: 28 },
  ]
  const gotowe = haslo({ tx: 'GOTOWE', ref: lot((GOT + GAS) / 2, k6, { dryf: 0 }), gora: GORA200, szer: 0.82 })
  const p6 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k6)
    panel(d, diody(t))
    // ekran rusza dopiero wtedy, gdy mówi o nim lektor: najpierw logo, przy zielonym STATUSIE gotowość
    if (Z230) t < T(6, 'chwili') - 0.04 ? d.lcd(null) : ekranPoWlaczeniu(d, t < ZIE ? 1 : 3)
    d.dod.wlacznik(1)
    if (t < DIO + 0.3) {
      moje(d).mat.color.set('#C3CAD0')
      kabel(d, 0, przy(TYLNE, 0), sTyl(0))
      // linia dochodzi do rzędu diod i oddaje im światło
      linia(d, c, DO_TYLU, 1 + k(t, MOC - 0.02, PRZEZ, (v) => v), { od: 2 * k(t, PRZEZ, PRZEZ + 0.26, IN), glowa: t < PRZEZ ? 1 : 0 })
    }
    const p = bieg(t, GOT, GAS - 0.06, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(12, 0.2 + p), druk: 'druk', ugiecie: 0.85 })
    gotowe(d, c, oknoSlowa(t, GOT, GAS + 0.02), '#FFFFFF', { dy: -0.8 * (1 - k(t, GOT, GOT + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: MOC, krag: { p: W, dl: 0.36 }, poza: J(p6) })
  B.ujecie({ od: ZIE, krag: { p: L0, dl: 0.32 }, poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.dz('przelacznik', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('prad', MOC + 0.3, 0.6)
  B.dz('lampka', DIO, 1)
  if (Z230) {
    B.napis('diody się zapalają', DIO + 0.08, T(6, 'chwili') - 0.12)
    B.napis('po chwili ekran', T(6, 'chwili') - 0.02, ZIE - 0.04)
    B.dz('dotyk', DIO + 0.2, 0.6)
  } else {
    B.napis('diody na żółto', T(6, 'żółto') - 0.06, T(6, 'po') - 0.06)
    B.napis('po 2 sekundach tylko STATUS', T(6, 'po') + 0.04, ZIE - 0.04)
  }
  B.dz('lampka', ZIE, 1)
  B.dz('uderzenie', ZIE + 0.06, 1)
  B.dz('uderzenie', GOT + 0.02, 0.8)
  B.dz('druk', GOT, 0.4, { dl: GAS - GOT - 0.1 })

  // ═════ 7. Dalej nic: linia wchodzi do drukarki i urywa się w środku, przy zasilaczu albo przy płycie głównej ═════
  const nic7 = T(7, 'nic')
  const zas = T(7, 'zasilacz')
  const ply = T(7, 'płyta')
  const s8 = S(8)
  const otw = T(8, 'otwieraj')
  const zgl = T(8, 'zgłoś')
  const ZNA7 = T(8, 'bo')
  const k7: Kl[] = [
    { t: GAS, az: 2, el: 5, d: 103, cel: [0, 22.4, 0], fov: 28 },
    { t: GAS + 0.36, az: -14, el: 6, d: 108, cel: [-1, 18, 0], fov: 28 },
    { t: nic7 + 0.62, az: -70, el: 8, d: 104, cel: [-6, 14.6, -4], fov: 28 },
    { t: zas, az: -78, el: 7, d: 90, cel: [-8, 14.4, -2.4], fov: 28 },
    { t: ply + 0.3, az: -84, el: 7, d: 84, cel: [-8, 14.6, -0.6], fov: 28 },
    { t: s8, az: -83.5, el: 7, d: 82, cel: [-8, 14.8, 0], fov: 28 },
    { t: ZNA7, az: -82, el: 7, d: 83, cel: [-8, 16.6, 0], fov: 28 },
    { t: zgl + 0.4, az: -77, el: 7, d: 88, cel: [-8, 16.4, 0], fov: 28 },
  ]
  // umowna droga na boku drukarki: wyłącznik → zasilacz → płyta główna; prostokąty to schemat, nie wygląd części
  const SX = -12.2
  const ZAS = { y: 8.6, z: -2.2, w: 8, h: 6.4 }
  const PLY = { y: 17.2, z: 9, w: 9, h: 7.4 }
  const DROGA: V3[] = [...DO_WYL, [W[0], W[1], W[2] + PZ], [W[0], W[1], W[2] + 2], [W[0], W[1] - 0.6, W[2] + 2.8], [SX, ZAS.y + 0.6, W[2] + 2.8], [SX, ZAS.y, W[2] + 3.4], [SX, ZAS.y, ZAS.z], [SX, ZAS.y, PLY.z - 0.8], [SX, ZAS.y + 0.8, PLY.z], [SX, PLY.y, PLY.z]]
  const D7 = dlugosci(DROGA)
  const u7 = (i: number, cof = 0) => (D7[i] - cof) / D7[D7.length - 1]
  const U7 = { zas: u7(9, ZAS.w / 2 + 0.7), ply: u7(12, PLY.h / 2 + 0.7) }
  const sBok: V3[] = [[Z[0] - 0.4, 0.6, Z[2] - 20], [Z[0], 0.4, Z[2] - 50], [Z[0], 0.4, -120]]
  const BOK: Konc = { poz: [Z[0], 0.4, -190], obrY: Math.PI, obrX: 0 }
  const DO_BOKU = trasa('bok', 0, BOK, sBok)
  const ZNIKA = otw - 0.1
  const p7 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k7)
    wylaczona(d)
    d.dod.wlacznik(1)
    d.etykiety({ wystaje: 0.2 + Math.min(12, bieg(GAS, GOT, GAS - 0.06, 12)), posuw: bieg(GAS, GOT, GAS - 0.06, 12), druk: 'druk', ugiecie: 0.85 })
    kabel(d, 0, BOK, sBok)
    d.dod.wtykSc.visible = false
    const { kab, wew } = moje(d)
    if (t > nic7 && t < ZNIKA + 0.4) {
      const wej = k(t, nic7, nic7 + 0.5, IO)
      const od = k(t, ZNIKA, ZNIKA + 0.36, IN)
      kab.ustaw(DO_BOKU, lerp(0.5, 1, od), lerp(0.5, 1, wej), c, { glowa: wej < 1 ? 1 : 0 })
      const u = t < ply - 0.1 ? U7.zas * k(t, nic7 + 0.48, zas - 0.02, IO) : lerp(U7.zas, U7.ply, k(t, ply - 0.1, ply + 0.3, IO))
      const stoi = (t > zas - 0.02 && t < ply - 0.1) || t > ply + 0.3
      if (u > 0) wew.ustaw(DROGA, u * od, u - (stoi ? 2.5 * drzy(t) : 0), c)
    }
    return c
  }
  B.ujecie({ od: GAS, krag: { p: L0, dl: 0.34 }, poza: N(p7) })
  const czesc = (q: typeof ZAS, a: number) =>
    B.N.push({
      od: a,
      doo: ZNIKA + 0.3,
      poza: N(p7),
      el: (t, c) => {
        const P = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([i, j]) => naEkran(c, [SX, q.y + (j * q.h) / 2, q.z + (i * q.w) / 2]))
        const r = k(t, a, a + 0.34, IO)
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, ZNIKA, ZNIKA + 0.24) }}>
            <path d={`M${P.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} pathLength={1} fill="#FFFFFF" fillOpacity={0.1 * r} stroke="#FFFFFF" strokeWidth={7} strokeLinejoin="round" strokeDasharray={`${r} 2`} />
          </svg>
        )
      },
    })
  czesc(ZAS, zas - 0.3)
  czesc(PLY, ply - 0.2)
  B.podpis('zasilacz', [SX, ZAS.y - ZAS.h / 2 + 0.6, ZAS.z - 1], zas - 0.04, ZNIKA, -360, 190, { poza: N(p7) })
  B.podpis('płyta główna', [SX, PLY.y + PLY.h / 2 - 0.6, PLY.z + 1], ply - 0.04, ZNIKA, 330, -210, { poza: N(p7) })
  B.napis('dalej nic', nic7 - 0.04, zas - 0.4)
  B.dz('lampka', GAS, 1)
  B.dz('prasa', GAS + 0.06, 0.8)
  B.dz('szum', GAS + 0.4, 0.4)
  B.dz('prad', nic7 + 0.3, 0.4)
  B.dz('prasa', zas, 0.6)
  B.dz('prasa', ply + 0.3, 0.6)

  // ═════ 8. Linia rysuje na boku drukarki znak ostrzegawczy: wysokie napięcie ═════
  const RYS = otw + 0.12
  const ZNA = T(8, 'bo') + 0.06
  const wysN = T(8, 'wysokie')
  B.N.push({
    od: RYS,
    doo: zgl + 0.1,
    poza: N(p7),
    el: (t, c) => {
      const [x, y] = naEkran(c, [SX, 13.8, 1.4])
      const rys = k(t, RYS, ZNA, IO)
      const peln = k(t, ZNA, ZNA + 0.2, SPR)
      const s = 0.62 * (1 - 0.035 * drga(t, ZNA, 5, 7))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={`translate(${x} ${y}) scale(${s})`}>
            <g opacity={clamp01(peln * 1.6)} transform={`scale(${lerp(0.94, 1, peln)})`}>
              <path d="M0 -345L372 298H-372Z" fill="#F9C916" stroke="#F9C916" strokeWidth={64} strokeLinejoin="round" />
              <path d="M0 -296L329 273H-329Z" fill="#F9C916" stroke="#0B0B0B" strokeWidth={42} strokeLinejoin="round" />
              <path transform="translate(-2 62) scale(0.8)" d="M62 -142L-76 78L4 60L-38 172L-66 160L-40 236L34 178L2 176L78 8L-6 28L96 -142Z" fill="#0B0B0B" />
            </g>
            <path d="M-372 298L0 -345L372 298Z" pathLength={1} fill="none" stroke={PRAD} strokeWidth={lerp(20, 64, k(t, ZNA - 0.06, ZNA + 0.08))} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${Math.max(0.001, rys)} 2`} opacity={1 - clamp01(peln * 1.6)} />
          </g>
        </svg>
      )
    },
  })
  B.napis('nie otwieraj elektroniki', otw + 0.1, wysN - 0.14)
  B.napis('wysokie napięcie', wysN - 0.02, zgl - 0.12)
  B.dz('prad', RYS + 0.3, 0.5)
  B.dz('uderzenie', ZNA + 0.04, 0.9)
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: [SX, 13.8, 1.4], reszta: (d) => { if (Z230) d.lcd(RDY) } })
  return q
}

export const Zt220NieWlaczaSie = utworzFilm('ZT220', film)
export const Zt230NieWlaczaSie = utworzFilm('ZT230', film)
