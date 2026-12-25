import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, jasno, krzywa, lot, type Kl } from './Film'
import { pasek } from './Goraco'
import { ET_X, SKOK, SZER, TRZ_T, plotno, tekstura, type Drukarka } from './model'
import { BLEDY, GORA200, GOTOWA, RDY, bezObudowy, kadry200 } from './Zestaw200'
import { zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import { Budowa, ZIEL, ZOLTE, cien, haslo, oknoSlowa, panel, przesunTasme, samaGlowica, scenaKoncowa, utworzFilm, wBok, zalane, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: głowica za zimna (STATUS miga na żółto, ZT230: HEAD COLD / PRINTING HALTED).
// Motyw: linijka temperatury. Drukarka stoi na długiej poziomej skali i razem z kamerą jedzie wzdłuż niej: z ciepłego w zimno,
// potem do 5 °C (z taśmą barwiącą) i do 0 °C (bez taśmy), a w scenie 6 daleko na ciepłą stronę. Niebieski odcinek skali = za zimno.
// Przejścia między ujęciami też są poziome: pionowa krawędź przejeżdża przez kadr w stronę zimna.

const ZGAS: St[] = [null, null, null, null, null]
const COLD: StanLcd = BLEDY.zimna.lcd

// ───────────────────────── linijka ─────────────────────────

const JED = 6 // cm na 1 °C
const ZF = 30 // przednia ściana linijki
const ZT = -34
const WYS = 16
const CIEPLO = 40 // koniec zakresu pracy
const [T0, T1] = [-20, 72]
const ZIMNO = ['#86C1E8', '#A5D2EF']
const BIALE = ['#FBFBF8', '#EFF3F4']
const GORACY = ['#EFB000', '#F6C63B']

type Strefa = { przod: THREE.Mesh; gora: THREE.Mesh }
type Linijka = { g: THREE.Group; strefy: Strefa[]; wsk: THREE.Group }
const LINIJKI = new WeakMap<Drukarka, Linijka>()
const kolor = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })
const liczba = (tx: string) => {
  const R = 220
  const c = plotno(8, 8).getContext('2d')!
  const pismo = `800 ${R}px InterHC, Inter, Arial, sans-serif`
  c.font = pismo
  const w = Math.ceil(c.measureText(tx).width) + 40
  const p = plotno(w, 300)
  const q = p.getContext('2d')!
  q.font = pismo
  q.fillStyle = TUSZ
  q.fillText(tx, 20, 230)
  const sk = 4.3 / q.measureText('5').actualBoundingBoxAscent // wysokość cyfr 4,3 cm
  return { mat: new THREE.MeshBasicMaterial({ map: tekstura(p), transparent: true, toneMapped: false }), w: w * sk, h: 300 * sk, baz: 230 * sk, lewy: 20 * sk }
}
const linijka = (d: Drukarka) => {
  let L = LINIJKI.get(d)
  if (L) return L
  const g = new THREE.Group()
  const strefy = [ZIMNO, BIALE, GORACY].map(([a, b]): Strefa => {
    const przod = new THREE.Mesh(new THREE.PlaneGeometry(1, WYS), kolor(a))
    przod.position.set(0, -0.04 - WYS / 2, ZF)
    const gora = new THREE.Mesh(new THREE.PlaneGeometry(1, ZF - ZT), kolor(b))
    gora.rotation.x = -Math.PI / 2
    gora.position.set(0, -0.04, (ZF + ZT) / 2)
    g.add(przod, gora)
    return { przod, gora }
  })
  const kr = kolor(TUSZ)
  for (let v = T0; v <= T1; v++) {
    const dl = v % 5 === 0
    const m = new THREE.Mesh(new THREE.PlaneGeometry(dl ? 0.46 : 0.26, dl ? 7.9 : 2.1), kr)
    m.position.set(v * JED, -0.04 - (dl ? 7.9 : 2.1) / 2, ZF + 0.02)
    g.add(m)
    if (!dl || v < -10 || v > CIEPLO) continue
    const n = liczba(`${v} °C`.replace('-', '−'))
    const p = new THREE.Mesh(new THREE.PlaneGeometry(n.w, n.h), n.mat)
    p.position.set(v * JED + 0.95 - n.lewy + n.w / 2, -7.85 + n.h / 2 - (n.h - n.baz), ZF + 0.03)
    p.renderOrder = -1 // przed przezroczystą podłogą, która łapie cień
    g.add(p)
  }
  // wskaźnik pod drukarką: kreska na wierzchu linijki i trójkąt na przedniej ścianie
  const wsk = new THREE.Group()
  const lin = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 11), kr)
  lin.rotation.x = -Math.PI / 2
  lin.position.set(0, -0.02, ZF - 5.5)
  const tr = new THREE.Shape()
  tr.moveTo(-2.1, 0)
  tr.lineTo(2.1, 0)
  tr.lineTo(0, -3.2)
  tr.closePath()
  const troj = new THREE.Mesh(new THREE.ShapeGeometry(tr), kr)
  troj.position.set(0, -0.03, ZF + 0.06)
  wsk.add(lin, troj)
  for (const o of [g, wsk]) {
    o.visible = false
    d.g.add(o)
  }
  d.poZeruj.push(() => (g.visible = wsk.visible = false))
  L = { g, strefy, wsk }
  LINIJKI.set(d, L)
  return L
}
/** drukarka stoi na linijce w temperaturze T; niebieski odcinek kończy się w prog */
const stoiNa = (d: Drukarka, T: number, prog: number) => {
  const { g, strefy, wsk } = linijka(d)
  g.visible = wsk.visible = true
  g.position.set(-T * JED, -d.g.position.y, 0)
  wsk.position.y = -d.g.position.y
  const gran = [-60, prog, CIEPLO, 120]
  strefy.forEach((s, i) => {
    const [a, b] = [gran[i] * JED, gran[i + 1] * JED]
    for (const m of [s.przod, s.gora]) {
      m.position.x = (a + b) / 2
      m.scale.x = b - a
    }
  })
}

// ───────────────────────── przejścia i tabliczki ─────────────────────────

/** krawędź przejeżdża kadr od prawej do lewej */
const jedzie = (a: number, dl: number) => (t: number) => lerp(1975, -55, k(t, a, a + dl, IOQ))
const zaKrawedzia = (x: (t: number) => number) => (t: number) => {
  const q = x(t)
  return q <= -50 ? null : q >= 1970 ? 'M0 0Z' : `M${q.toFixed(1)} 0H1920V1080H${q.toFixed(1)}Z`
}
const przedKrawedzia = (x: (t: number) => number) => (t: number) => {
  const q = x(t)
  return q >= 1970 ? null : q <= 0 ? 'M0 0Z' : `M0 0H${q.toFixed(1)}V1080H0Z`
}
const krawedz = (B: Budowa, a: number, x: (t: number) => number, dl: number) =>
  B.N.push({ od: a, doo: a + dl + 0.05, el: (t) => <div style={{ position: 'absolute', left: x(t) - 6, top: 0, width: 12, height: 1080, background: '#FFFFFF' }} /> })

/** ciemna tabliczka na szpilce, stoi na przedniej krawędzi linijki */
const Tabliczka: React.FC<{ tx: string; c: Kadr; x: number; o: number; rozm?: number }> = ({ tx, c, x, o, rozm = 46 }) => {
  if (o <= 0.003) return null
  const [px, py] = naEkran(c, [x, 0, ZF])
  return (
    <div style={{ position: 'absolute', left: px, top: py, opacity: o }}>
      <svg width={60} height={60} viewBox="-30 -60 60 60" style={{ position: 'absolute', left: -30, top: -60, overflow: 'visible' }}>
        <path d="M-18 -44L0 0L18 -44Z" fill={TUSZ} />
      </svg>
      <div style={{ position: 'absolute', left: 0, top: -42, transform: 'translate(-50%, -100%)', background: TUSZ, color: '#FFFFFF', borderRadius: 14, padding: '0 24px', fontSize: rozm, lineHeight: `${rozm * 1.6}px`, fontWeight: 700, whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>{tx}</div>
    </div>
  )
}

/** droga etykiet (cm) przy prędkości zmieniającej się liniowo między klatkami [chwila, cm/s] */
const droga = (V: [number, number][]) => (t: number) => {
  let s = 0
  for (let i = 0; i < V.length - 1; i++) {
    const [a, va] = V[i]
    const [b, vb] = V[i + 1]
    if (t <= a) break
    const u = Math.min(t, b) - a
    s += va * u + ((vb - va) * u * u) / (2 * (b - a))
  }
  const [a, v] = V[V.length - 1]
  return s + (t > a ? v * (t - a) : 0)
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { ED } = kadry200(H)
  const L0 = H.LED(0)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)

  // ═════ chwile ═════
  const ZIM = 2 // wjazd w niebieski odcinek = pierwszy błysk diody
  const ZAL = Z230 ? T(1, 'miga') + 0.02 : T(1, 'miga') - 0.06 // żółty z diody, w połowie błysku
  const zbl = Z230 ? T(1, 'pokazuje') + 0.1 : T(1, 'żółto') - 0.24 // zbliżenie na ekran / diody
  const glo2 = T(2, 'głowica')
  const zaz = T(2, 'zimna') - 0.14
  const najcz = T(2, 'najczęściej')
  const dru3 = T(3, 'drukuj')
  const glo3 = T(3, 'głowica')
  const nag = T(3, 'nagrzeje')
  const prac = T(3, 'pracy')
  const blysk4 = Math.ceil(s4 - 0.12) // pierwszy błysk po powrocie do zimna
  const prz = T(4, 'przenieś')
  const DOJ = prz + 1.12 // drukarka staje na 5 °C
  const tas = T(4, 'taśmą')
  const pie = T(4, 'pięciu')
  const bez = T(5, 'bez')
  const ety = T(5, 'etykietach')
  const wys = T(5, 'wystarczy')
  const ZERO = T(5, 'zero') + 0.02
  const cie6 = T(6, 'ciepło')
  const mig6 = Math.round(T(6, Z230 ? 'komunikat' : 'dioda'))
  const MOC = s8 + 0.5
  const glo9 = T(9, 'głowica')
  const ele = T(9, 'elektronika')
  const zgl = T(9, 'zgłoś')
  const mig9 = Math.round(T(9, Z230 ? 'komunikat' : 'dioda'))

  // ═════ gdzie na skali stoi drukarka (°C) ═════
  const [ZI, CI] = [1, 24]
  const klT: [number, number][] = [[-0.6, 25], [0, 20.6], [1.2, 11.2], [ZIM, 5], [2.7, 1.9], [3.1, ZI], [prz + 0.1, ZI], [DOJ, 5], [wys + 0.02, 5], [ZERO, 0], [s6 + 0.08, 0], [cie6 + 0.44, CI]]
  const TT = (t: number) => krzywa(klT.map((x) => x[0]), klT.map((x) => x[1]), t, false)
  /** drukarka wyprzedza kamerę w stronę, w którą jedzie */
  const wyp = (t: number) => (t < 4 ? 0 : 0.13 * Math.tanh((TT(t + 0.1) - TT(t - 0.1)) / 0.2 / 7))
  const PROG = (t: number) => 5 - 5 * k(t, wys - 0.3, wys + 0.2, IO)

  // ═════ kamera ═════
  const SZE: Omit<Kl, 't'> = { az: -8, el: 6, d: 138, cel: [0, 13.0, 0], fov: 28 }
  const PAN: Omit<Kl, 't'> = { az: -3, el: 4, d: Z230 ? 10.4 : 12.4, cel: ED, fov: 28 }
  const WYJ = 0.7
  const klK: Kl[] = [
    { t: 0, ...SZE, az: -15 },
    { t: ZIM, ...SZE, az: -9 },
    { t: zbl, ...SZE, az: -5, d: 134 },
    { t: zbl + 0.56, ...PAN, az: -8, d: PAN.d * 1.1 },
    { t: glo2 - 0.24, ...PAN, az: 1 },
    { t: zaz - 0.02, ...SZE, az: 5 },
    { t: najcz + 0.1, ...SZE, az: 8, d: 134 },
    { t: najcz + 0.86, az: 13, el: 9, d: 74, cel: [1.5, 3.4, 18], fov: 28 },
    { t: s3 + 0.02, az: 7, el: 9, d: 68, cel: [1.5, 3.2, 18], fov: 28 },
    { t: glo3 - 0.02, ...SZE, az: -4, d: 132 },
    { t: prac + 0.4, ...SZE, az: -9, d: 128 },
    { t: s4 + 0.42, ...PAN, az: -7, d: PAN.d * 1.08 },
    { t: prz - 0.1, ...PAN, az: 0 },
    { t: prz + WYJ - 0.16, ...SZE, az: 5 },
    { t: DOJ + 0.12, ...SZE, az: 7, d: 132 },
    { t: tas + 0.34, az: 39, el: 17, d: 64, cel: [1.6, 15.6, 5], fov: 28 },
    { t: T(4, 'potrzebuje') + 0.05, az: 34, el: 16, d: 60, cel: [1.6, 15.6, 5], fov: 28 },
    { t: pie - 0.1, ...SZE, az: 9 },
    { t: s5 + 0.02, ...SZE, az: 4, d: 134 },
    { t: bez + 0.5, az: 32, el: 13, d: 80, cel: [2, 14, 2], fov: 28 },
    { t: wys - 0.2, az: 26, el: 12, d: 74, cel: [2, 13.6, 0], fov: 28 },
    { t: ZERO + 0.14, ...SZE, az: 3 },
    { t: s6 + 0.06, ...SZE, az: -2, d: 134 },
    { t: cie6 + 0.4, ...SZE, az: -8, d: 132 },
  ]
  const zdj6 = Z230 ? T(6, 'komunikat') - 0.24 : T(6, 'miga') - 0.24 // zbliżenie na mrugającą diodę w cieple
  const zas = Z230 ? 0 : T(6, 'zasilacz')
  const ply = Z230 ? 0 : T(6, 'płyta')
  const wyl = Z230 ? 0 : T(6, 'wyłącz')
  const TYL = Z230 ? 0 : wyl - 0.16 // wejście ujęcia z wyłącznikiem
  const POWR = Z230 ? 0 : T(6, 'daj') - 0.1 // powrót na skalę
  const KAB = Z230 ? T(6, 'bywa') - 0.12 : 0 // wejście ujęcia z kablem
  /** kamera odjeżdża od drukarki w stronę gorącego końca skali (cm) */
  const ODJ = (t: number) => (Z230 ? 0 : (45.4 - CI) * JED * k(t, zas - 0.24, zas + 0.62, IO) * (1 - k(t, POWR + 0.2, s7 - 0.18, IO)))
  if (Z230) klK.push({ t: zdj6 + 0.5, ...PAN, az: -8, d: PAN.d * 1.1 }, { t: KAB + 0.5, ...PAN, az: 1 })
  else
    klK.push(
      { t: zdj6, ...SZE, az: -8, d: 130 },
      { t: zdj6 + 0.44, az: -8, el: 5, d: 24, cel: [ED[0] + 1.6, ED[1] - 1.4, ED[2]], fov: 28 },
      { t: zas - 0.32, az: -2, el: 5, d: 22, cel: [ED[0] + 1.6, ED[1] - 1.4, ED[2]], fov: 28 },
      { t: zas + 0.4, az: 4, el: 10, d: 100, cel: [0, 5, 6], fov: 28 },
      { t: TYL + 0.4, az: -3, el: 10, d: 94, cel: [0, 5, 6], fov: 28 },
      { t: POWR, az: -6, el: 9, d: 100, cel: [0, 6, 6], fov: 28 },
      { t: s7 + 0.1, ...SZE, az: -10, d: 128 },
    )
  klK.push(
    { t: s8 - 0.3, ...PAN, az: -9, d: PAN.d * 1.16 },
    { t: MOC - 0.02, ...PAN, az: -3 },
    { t: MOC + 0.72, ...SZE, az: 9 },
    { t: s9 + 0.02, ...SZE, az: 3, d: 134 },
    { t: mig9 + 0.16, ...PAN, az: -6, d: PAN.d * 1.08 },
    { t: glo9 - 0.24, ...PAN, az: 1 },
    { t: glo9 + 0.4, az: 36, el: 14, d: 62, cel: [2.4, 14.6, 10], fov: 28 },
    { t: zgl + 0.4, az: 28, el: 13, d: 54, cel: [2.4, 14.4, 10], fov: 28 },
  )
  /** drukarka z lewej, gdy tabliczki stoją po jej prawej stronie */
  const lewo = (t: number) => -0.26 * k(t, glo3 - 0.55, glo3 + 0.1, IO) * (1 - k(t, s4 - 0.16, s4 + 0.34, IO)) - (Z230 ? 0 : 0.15 * k(t, POWR + 0.3, s7 - 0.14, IO) * (t < s7 + 1 ? 1 : 0))
  const K = (t: number) => {
    const c = wBok(lot(t, klK), wyp(t) + lewo(t))
    const x = ODJ(t)
    return x ? { ...c, poz: [c.poz[0] + x, c.poz[1], c.poz[2]] as V3, cel: [c.cel[0] + x, c.cel[1], c.cel[2]] as V3 } : c
  }
  const ref = (t: number) => lot(t, klK, { dryf: 0 })

  // ═════ stan drukarki ═════
  const GL = (t: number) => lerp(ZI, 10.4, k(t, glo3 - 0.04, prac + 0.1, IO)) * (1 - k(t, s4 - 0.36, s4 + 0.16, IO)) + ZI * k(t, s4 - 0.36, s4 + 0.16, IO)
  const zie3 = (() => {
    for (let t = glo3; t < prac + 0.2; t += 0.01) if (GL(t) >= 5) return t
    return prac
  })()
  const miga = (t: number) => (t >= ZIM && t < zie3) || (t >= s4 && t < DOJ + 0.02) || (t >= mig6 && t < s8 - 0.2) || t >= mig9
  const zgas = (t: number) => !Z230 && t > wyl + 0.3 && t < s8 - 0.2
  const E = droga([[0, 11], [ZIM - 0.02, 11], [ZIM + 0.06, 0], [dru3, 0], [dru3 + 0.15, 17], [s4 - 0.3, 17], [s4 - 0.1, 0], [DOJ + 0.1, 0], [DOJ + 0.3, 9], [s5 + 0.2, 9], [s5 + 0.4, 0], [wys, 0], [wys + 0.2, 9], [mig6 - 0.1, 9], [mig6, 0], [MOC + 0.55, 0], [MOC + 0.65, 12], [mig9 - 0.05, 12], [mig9, 0]])
  const drz = (t: number) => k(t, tas - 0.62, tas - 0.02, IN) * (1 - k(t, s6 + 0.08, cie6 + 0.36, OUT)) + k(t, glo9 - 0.12, glo9 + 0.42, IN)
  const wNAME = haslo({ tx: H.w, ref: ref(ZIM), gora: GORA200 + 1.1, szer: 0.6 })
  const wZIM = haslo({ tx: 'ZA ZIMNA', ref: ref(zaz + 0.2), gora: GORA200 + 1.1, szer: 0.72 })
  const w5 = haslo({ tx: 'OD 5 °C', ref: ref(pie + 0.3), gora: GORA200 + 1.1, szer: 0.72 })
  const w0 = haslo({ tx: 'OD 0 °C', ref: ref(ZERO + 0.4), gora: GORA200 + 1.1, szer: 0.72 })
  const wGOT = haslo({ tx: 'GOTOWE', ref: ref(MOC + 1.2), gora: GORA200 + 1.1, szer: 0.72 })
  const wej = (t: number, a: number) => ({ dy: -0.9 * (1 - k(t, a, a + 0.28, OUT)) })
  const POD = (t: number) => 2.4 * k(t, prz + 0.02, prz + 0.3, OUT) * (1 - k(t, DOJ - 0.16, DOJ, IN))

  const poza = (tryb: 'j' | 'z' | 'g'): Poza => (d, t) => {
    const c = K(t)
    const m = miga(t)
    panel(d, zgas(t) ? ZGAS : m ? BLEDY.zimna.st(t) : GOTOWA)
    if (Z230) d.lcd(m ? COLD : RDY)
    d.etykiety({ posuw: 24.5 * SKOK + E(t), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.8 })
    const dr = drz(t)
    d.czesci.drzwi.position.x += 86 * dr
    d.czesci.drzwi.position.y -= 3 * dr
    d.czesci.drzwi.visible = dr < 0.999
    // taśma barwiąca: do sceny 5 na trzpieniach, potem zjeżdża w bok
    const zj = k(t, bez - 0.08, bez + 0.74, IN)
    if (dr > 0 && t > 5 && t < s9 && zj < 1) {
      d.barwiaca({ rz: 3.4, rn: 1.9, posuw: 0.8 * E(t) })
      przesunTasme(d, 84 * zj)
    }
    d.g.position.y = POD(t) + 0.16 * Math.abs(drga(t, DOJ, 5, 8))
    stoiNa(d, TT(t), PROG(t))
    c.cel[1] += 0.2 * drga(t, DOJ, 6, 8)
    if (tryb !== 'g') wNAME(d, c, 1 - k(t, zbl - 0.02, zbl + 0.12), TUSZ)
    if (tryb === 'z') wZIM(d, c, oknoSlowa(t, zaz, najcz + 0.02), TUSZ, wej(t, zaz))
    if (tryb === 'j') {
      w5(d, c, oknoSlowa(t, pie - 0.04, s5 + 0.04), TUSZ, wej(t, pie - 0.04))
      w0(d, c, oknoSlowa(t, ZERO + 0.1, s6 + 0.1), TUSZ, wej(t, ZERO + 0.1))
    }
    if (tryb === 'g') wGOT(d, c, oknoSlowa(t, MOC + 0.68, s9 - 0.02), '#FFFFFF', wej(t, MOC + 0.68))
    return { kadr: c, ust: tryb === 'z' ? zalane(ZOLTE, cien(c)) : tryb === 'g' ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  const kolo = (a: number, t: number) => {
    const [cx, cy] = naEkran(K(t), L0)
    const r = 2300 * IOQ(clamp01((t - a) / 0.42)) + 2
    return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
  }

  // ═════ 1–6. Jedno ujęcie wzdłuż skali ═════
  B.ujecie({ od: 0, poza: poza('j') })
  const cofa = jedzie(najcz + 0.02, 0.5)
  B.ujecie({ od: ZAL, doo: najcz + 0.6, poza: poza('z'), sc: (t) => (t < ZAL + 0.42 ? kolo(ZAL, t) : przedKrawedzia(cofa)(t)) })
  B.dz('szum', 0.1, 0.5)
  B.dz('druk', 0, 0.35, { dl: ZIM })
  B.dz('licznik', 0.2, 0.5)
  B.dz('uderzenie', ZIM, 0.9)
  for (let i = ZIM; i < zie3; i++) B.dz('lampka', i + 0.02, i === ZIM ? 0.9 : 0.45)
  B.dz('uderzenie', ZAL + 0.1, 0.9)
  B.dz('szum', zbl + 0.1, 0.45)
  if (Z230) B.napis('zimna głowica', T(1, 'cold') + 0.08, glo2 - 0.2, { y: 64 })
  else B.podpis('STATUS miga na żółto', L0, zbl + 0.34, glo2 - 0.18, 460, -250)
  B.dz('uderzenie', zaz + 0.04, 0.9)
  B.dz('szum', najcz + 0.1, 0.45)
  B.napis('za chłodno', T(2, 'pomieszczeniu') - 0.02, s3 + 0.02, { x: 268, y: 214, rozm: 68 })

  // ── 3: głowica grzeje się w czasie druku, jej tabliczka wyjeżdża z niebieskiego odcinka
  B.napis('drukowanie nagrzewa głowicę', nag - 0.04, s4 - 0.12)
  B.N.push({
    od: glo3 - 0.1,
    doo: s4 + 0.2,
    el: (t, c) => <Tabliczka tx="głowica" c={c} x={(GL(t) - TT(t)) * JED} o={k(t, glo3 - 0.08, glo3 + 0.06) * (1 - k(t, s4 + 0.02, s4 + 0.14))} />,
  })
  B.dz('druk', dru3, 0.5, { dl: s4 - dru3 - 0.2 })
  B.dz('szum', dru3 + 0.3, 0.4)
  B.dz('licznik', nag, 0.4)
  B.dz('lampka', zie3, 0.8)
  B.dz('szum', s4 - 0.1, 0.4)

  // ── 4: dalej miga → przenoszenie do 5 °C, z taśmą barwiącą
  if (Z230) B.napis('komunikat zostaje', T(4, 'zostaje') - 0.1, prz - 0.06, { y: 64 })
  else B.podpis('STATUS dalej miga', L0, s4 + 0.4, prz - 0.08, 460, -250)
  for (let i = blysk4; i < DOJ; i++) B.dz('lampka', i + 0.02, 0.45)
  B.napis('cieplejsze miejsce', T(4, 'cieplejsze') - 0.1, tas - 0.2)
  B.dz('powietrze', prz + 0.16, 0.5)
  B.dz('licznik', prz + 0.3, 0.4)
  B.dz('uderzenie', DOJ, 1)
  B.dz('lampka', DOJ + 0.04, 0.7)
  B.dz('wysun', tas - 0.3, 0.6)
  B.podpis('taśma barwiąca', [2.4, TRZ_T[1] + 1.6, TRZ_T[0] + 2.4], tas + 0.12, T(4, 'najmniej') + 0.02, 380, -200)
  B.dz('klik', tas + 0.14, 0.6)
  B.dz('szum', pie - 0.3, 0.4)
  B.dz('uderzenie', pie, 0.9)

  // ── 5: taśma zjeżdża, granica zimna i drukarka cofają się na 0 °C
  B.dz('nasun', bez + 0.3, 0.7)
  B.podpis('etykiety termiczne', [ET_X + SZER, 19.4, -7.4], ety - 0.06, wys + 0.06, 380, -190)
  B.dz('klik', ety, 0.6)
  B.dz('licznik', wys, 0.4)
  B.dz('klik', ZERO, 1)
  B.dz('uderzenie', ZERO + 0.2, 0.9)

  // ── 6: w cieple dalej miga
  B.dz('powietrze', s6 + 0.4, 0.6)
  B.dz('pokrywa', cie6 + 0.34, 0.6)
  B.dz('licznik', s6 + 0.1, 0.4)
  B.napis('w pomieszczeniu jest ciepło', cie6 - 0.12, zdj6 + 0.02)
  B.dz('szum', zdj6 + 0.2, 0.4)
  for (let i = mig6; i < (Z230 ? KAB : TYL); i++) B.dz('lampka', i + 0.02, 0.6)

  if (Z230) {
    // kabel głowicy i czujnik temperatury
    B.napis('komunikat zostaje', T(6, 'zostaje') - 0.1, KAB + 0.04, { y: 64 })
    const kab = T(6, 'kabel')
    const czu = T(6, 'czujnik')
    const k6: Kl[] = [
      { t: KAB, az: 20, el: 50, d: 40, cel: [1.4, 14.8, 7], fov: 32 },
      { t: kab + 0.1, az: 30, el: 47, d: 31, cel: [0.8, 14.8, 7.6], fov: 32 },
      { t: czu - 0.34, az: 34, el: 44, d: 31, cel: [0.8, 14.8, 8], fov: 32 },
      { t: czu + 0.12, az: 42, el: 20, d: 36, cel: [1.6, 15.4, 12], fov: 32 },
      { t: s7 + 0.2, az: 50, el: 16, d: 33, cel: [1.6, 15.2, 12.6], fov: 32 },
    ]
    const luz = (t: number) => 0.8 * k(t, kab - 0.02, kab + 0.38, IO) * (1 - k(t, czu - 0.4, czu, IO))
    const poza6: Poza = (d, t) => {
      bezObudowy(d)
      for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica]) g.visible = false
      d.etykiety({ wystaje: -99 })
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.op.kabelGl((0.9 / 0.8) * luz(t), luz(t))
      const c = lot(t, k6)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    }
    const x6 = jedzie(KAB, 0.44)
    B.ujecie({ od: KAB, doo: s7 + 0.6, poza: poza6, sc: zaKrawedzia(x6) })
    krawedz(B, KAB, x6, 0.44)
    B.podpis('kabel głowicy', (t) => [1.2, 15.4 - luz(t), 4.8], kab - 0.1, T(6, 'albo') + 0.02, 430, -150, { poza: poza6 })
    B.podpis('czujnik temperatury w głowicy', [3.9, 13.0, 17.6], czu - 0.06, s7 - 0.24, 330, -250, { poza: poza6 })
    B.dz('szum', KAB + 0.14, 0.45)
    B.dz('wtyczka', kab + 0.16, 0.7)
    B.dz('klik', czu, 0.6)
  } else {
    // zasilacz i płyta główna: tabliczki jadą na gorący koniec skali, po wyłączeniu wracają do drukarki
    B.podpis('STATUS miga', L0, zdj6 + 0.36, zas - 0.3, 520, -210)
    const xT = jedzie(TYL, 0.42)
    const xP = jedzie(POWR, 0.42)
    const x7 = jedzie(s7 - 0.1, 0.44)
    // tabliczka zostaje po tej stronie krawędzi, po której widać linijkę
    const obok = (t: number) => (t < POWR ? `inset(0 ${Math.max(0, 1920 - xT(t)).toFixed(1)}px 0 0)` : `inset(0 ${Math.max(0, 1920 - x7(t)).toFixed(1)}px 0 ${Math.max(0, xP(t)).toFixed(1)}px)`)
    const tab = (tx: string, a: number, skad: number, cel: number, kon: number) => {
      const p = (t: number) => lerp(skad, cel, k(t, a, a + 0.62, IO)) + (kon - cel) * k(t, POWR + 0.3, s7 - 0.12, IO)
      B.N.push({
        od: a,
        doo: s7 + 0.4,
        el: (t, c) =>
          (t > TYL + 0.42 && t < POWR) || t > s7 + 0.34 ? null : (
            <div style={{ position: 'absolute', inset: 0, clipPath: obok(t) }}>
              <Tabliczka tx={tx} c={t < s7 - 0.1 ? c : K(t)} x={(p(t) - TT(t)) * JED} rozm={62} o={k(t, a + 0.02, a + 0.16)} />
            </div>
          ),
      })
    }
    tab('zasilacz', zas - 0.14, CI, 42.6, CI + 3.1)
    tab('płyta główna', ply - 0.32, 54, 47.4, CI + 6.4)
    B.dz('wysun', zas + 0.2, 0.7)
    B.dz('uderzenie', zas + 0.46, 0.6)
    B.dz('wysun', ply, 0.7)
    B.dz('uderzenie', ply + 0.28, 0.6)
    B.napis('możliwe przegrzanie', zas + 0.36, TYL + 0.06)
    // wyłącznik z tyłu
    const W = zlacza(H.w).wlacznik
    const kT: Kl[] = [
      { t: TYL, az: -142, el: 10, d: 34, cel: W, fov: 28 },
      { t: wyl + 0.3, az: -156, el: 7, d: 21, cel: W, fov: 28 },
      { t: POWR + 0.5, az: -164, el: 6, d: 19, cel: W, fov: 28 },
    ]
    const pozaT: Poza = (d, t) => {
      d.dod.wlacznik(1 - k(t, wyl + 0.27, wyl + 0.33, (x) => x))
      d.dod.zasilanie(0, null)
      return { kadr: lot(t, kT), ust: jasno({ klucz: [-18, 34, -46], cienR: 12, cienCel: W }) }
    }
    B.podpis('wyłącznik', [W[0], W[1] + 1.15, W[2]], wyl + 0.1, POWR + 0.02, 380, -230, { poza: pozaT })
    B.ujecie({
      od: TYL,
      doo: POWR + 0.42,
      poza: pozaT,
      sc: (t) => (t < POWR ? zaKrawedzia(xT)(t) : przedKrawedzia(xP)(t)),
    })
    krawedz(B, TYL, xT, 0.42)
    krawedz(B, POWR, xP, 0.42)
    B.dz('szum', TYL + 0.14, 0.45)
    B.dz('przelacznik', wyl + 0.3, 1)
    B.dz('szum', POWR + 0.14, 0.45)
    B.napis('wyłączona drukarka stygnie', T(6, 'jej') + 0.1, s7 - 0.02)
    B.dz('licznik', POWR + 0.5, 0.4)
  }

  // ═════ 7. Głowica od spodu, od prawej wjeżdża żółty: może być gorąca ═════
  const WE7 = s7 - 0.1
  const moz = T(7, 'może')
  const gor = T(7, 'gorąca')
  const grz = T(7, Z230 ? 'mimo' : 'ona')
  const PAS: V3 = [2.7, 16.48, 16.14]
  const k7: Kl[] = [
    { t: WE7, az: -24, el: -20, d: 30, cel: [3.2, 17.1, 15.8], fov: 28 },
    { t: grz, az: -12, el: -25, d: 24, cel: [2.6, 16.8, 16], fov: 28 },
    { t: gor, az: 9, el: -27, d: 19.5, cel: [2.6, 16.6, 16], fov: 28 },
    { t: s8 + 0.3, az: 15, el: -27, d: 18.6, cel: [2.6, 16.6, 16], fov: 28 },
  ]
  const poza7 = (kol: boolean): Poza => (d, t) => {
    samaGlowica(d)
    pasek(d, k(t, grz - 0.1, gor + 0.1, IO))
    return { kadr: lot(t, k7), ust: { ...(kol ? zalane(ZOLTE) : jasno()), podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 } }
  }
  const x7 = jedzie(WE7, 0.44)
  const zol7 = (t: number) => lerp(1975, -55, k(t, moz - 0.12, gor + 0.14, IO))
  const WY8 = s8 - 0.12
  B.ujecie({ od: WE7, doo: WY8 + 0.5, poza: poza7(false), sc: zaKrawedzia(x7) })
  B.ujecie({ od: moz - 0.14, doo: WY8 + 0.5, poza: poza7(true), sc: zaKrawedzia(zol7) })
  krawedz(B, WE7, x7, 0.44)
  B.napis('nie dotykaj głowicy', T(7, 'dotykaj') - 0.06, moz - 0.16)
  B.napis('może być bardzo gorąca', moz - 0.08, WY8 + 0.06)
  B.dz('szum', WE7 + 0.14, 0.45)
  B.dz('syk', grz + 0.1, 0.35)
  B.dz('szum', moz + 0.2, 0.4)
  B.dz('uderzenie', gor, 0.7)

  // ═════ 8. STATUS świeci na zielono; GOTOWE ═════
  const x8 = jedzie(WY8, 0.42)
  const x9 = jedzie(s9 - 0.02, 0.46)
  B.ujecie({ od: WY8, poza: poza('j'), sc: zaKrawedzia(x8) })
  krawedz(B, WY8, x8, 0.42)
  B.ujecie({ od: MOC, doo: s9 + 0.5, poza: poza('g'), sc: (t) => (t < MOC + 0.42 ? kolo(MOC, t) : przedKrawedzia(x9)(t)) })
  B.dz('szum', WY8 + 0.14, 0.45)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.7, 1)
  B.dz('druk', MOC + 0.55, 0.35, { dl: s9 - MOC - 0.6 })

  // ═════ 9. Znowu miga: głowica albo elektronika ═════
  B.dz('szum', s9 + 0.1, 0.4)
  for (let i = mig9; i < glo9; i++) B.dz('lampka', i + 0.02, 0.8)
  if (Z230) B.napis('komunikat wraca', T(9, 'wraca') - 0.1, glo9 - 0.2, { y: 64 })
  else B.podpis('STATUS znowu miga', L0, T(9, 'znowu') + 0.02, glo9 - 0.2, 460, -250)
  B.dz('wysun', glo9 + 0.16, 0.6)
  B.podpis('głowica', [3.9, 13.0, 17.6], glo9 + 0.2, zgl - 0.24, 400, 60)
  B.napis('głowica albo elektronika do naprawy', ele - 0.06, zgl - 0.22)
  B.dz('klik', glo9 + 0.24, 0.6)
  B.dz('uderzenie', ele, 0.5)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [3.9, 13.0, 17.6] })
  return q
}

export const Zt220ZimnaGlowica = utworzFilm('ZT220', film)
export const Zt230ZimnaGlowica = utworzFilm('ZT230', film)
