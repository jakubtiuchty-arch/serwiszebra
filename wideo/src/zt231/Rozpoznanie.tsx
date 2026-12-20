import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import type { StanEkranu } from './ekrany'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { ZL } from './dodatki'
import type { Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, bl, cien, ekranPoWlaczeniu, haslo, odlec, oknoSlowa, panel, poWlaczeniu, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Head Identification Failed” (ZT231) i czerwone diody (ZT111): drukarka nie rozpoznaje głowicy.
// Motyw: okazanie. Głowica wyjeżdża z drukarki, staje w pustej przestrzeni i obraca się, a pionowa linia odczytu przesuwa się po niej.
// Nieznana głowica jest za linią ciemną sylwetką; znana zachowuje swój materiał. Ta sama linia dzieli kadr, gdy trzeba coś porównać.

const alert = (tyt: string, l: string[], kol: 'r' | 'y'): StanEkranu => ({ e: 'alert', tyt, l, kol })
const ALERT = alert('Head Identification Failed', ['Printhead is not a Zebra', 'Certified Product.', 'Replace the Printhead'], 'r')
const ZIMNA = alert('Head Under Temp', ['Printhead is too cold.', 'All printing is halted.'], 'y')
const TERMISTOR = alert('Head Thermistor Fault', ['Faulty thermistor detected.', 'Replace the printhead.'], 'r')

// ───────────────────────── głowica na okazaniu ─────────────────────────

/** oś obrotu głowicy w drukarce i środek zespołu względem tej osi */
const OS = new THREE.Vector3(0, 12.75, 8.6)
const SRODEK = new THREE.Vector3(2.4, 3.4, 5.6)
const DOM: V3 = [2.4, 16.15, 14.2]
/** miejsce okazania */
const EX: V3 = [0, 15, 4]
type Stan = { poz: V3; ry?: number; rx?: number }
const kw = (s: Stan) => new THREE.Quaternion().setFromEuler(new THREE.Euler(s.rx ?? 0, s.ry ?? 0, 0, 'YXZ'))
/** ustawia sam zespół głowicy: środek w poz, obrót ry (wokół pionu) i rx (przechył) */
export const postaw = (d: Drukarka, s: Stan) => {
  const q = kw(s)
  d.glowica.quaternion.copy(q)
  d.glowica.position.set(...s.poz).sub(SRODEK.clone().applyQuaternion(q))
}
/** punkt głowicy podany tak, jak leży w drukarce (x, y, z), przeliczony na miejsce okazania */
const naGl = (s: Stan, p: V3): V3 => new THREE.Vector3(...p).sub(OS).sub(SRODEK).applyQuaternion(kw(s)).add(new THREE.Vector3(...s.poz)).toArray() as V3

const MAT = new WeakMap<Drukarka, { m: THREE.Mesh; mat: THREE.Material | THREE.Material[] }[]>()
const CIEMNA = new THREE.MeshStandardMaterial({ color: '#262D33', roughness: 0.82, side: THREE.DoubleSide })
/** nieznana głowica: cały zespół z jednego ciemnego materiału */
const sylwetka = (d: Drukarka) => {
  let l = MAT.get(d)
  if (!l) {
    l = []
    d.glowica.traverse((m) => m instanceof THREE.Mesh && !m.material.transparent && l!.push({ m, mat: m.material }))
    MAT.set(d, l)
    const s = l
    d.poZeruj.push(() => s.forEach((x) => (x.m.material = x.mat)))
  }
  l.forEach((x) => (x.m.material = CIEMNA))
}
/** wszystko oprócz głowicy i obudowy odjeżdża z kadru (0..1) */
const precz = (d: Drukarka, x: number) => {
  const u = 80 * x * x
  for (const g of [d.mech, d.czujnik, d.prowadnica]) g.position.y -= u
  for (const g of [d.rolka, d.wieszak, d.kalka]) g.position.z -= 1.5 * u
  for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = x < 0.99
}

// ───────────────────────── nakładki ─────────────────────────

type F = (t: number) => number
/** pionowa linia odczytu na ekranie */
const Linia: React.FC<{ x: number; kryc?: number }> = ({ x, kryc = 1 }) =>
  x < -20 || x > 1940 || kryc <= 0.01 ? null : (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      <path d={`M${x} 0V1080`} stroke="#FFFFFF" strokeWidth={16} />
      <path d={`M${x} 0V1080`} stroke={TUSZ} strokeWidth={6} />
      <path d={`M${x - 24} 0H${x + 24}L${x} 34ZM${x - 24} 1080H${x + 24}L${x} 1046Z`} fill={TUSZ} stroke="#FFFFFF" strokeWidth={5} strokeLinejoin="round" />
    </svg>
  )
const Plytka: React.FC<{ x: number; y: number; we: number; tlo?: string; kol?: string; rozm?: number; children: React.ReactNode }> = ({ x, y, we, tlo = '#FFFFFF', kol = TUSZ, rozm = 56, children }) =>
  we <= 0.01 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: clamp01(we * 3), background: tlo, color: kol, borderRadius: 18, padding: '10px 30px 14px', fontSize: rozm, fontWeight: 700, letterSpacing: '-0.022em', whiteSpace: 'nowrap', fontFamily: FONT }}>{children}</div>
  )

/** jeden milimetr paska grzejnego: n punktów, zapalają się, gdy mija je linia odczytu (u 0..1) */
const Pasek: React.FC<{ y: number; n: number; u: number; tx: string; we: number }> = ({ y, n, u, tx, we }) => {
  const [X0, W, HH] = [560, 1200, 170]
  const p = W / n
  return (
    <div style={{ opacity: clamp01(we * 2) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={X0 - 60} y={y - HH / 2} width={lerp(0, W + 120, we)} height={HH} rx={14} fill="#7A4A20" />
        {Array.from({ length: n }, (_, i) => {
          const a = k(u * n - i, 0.4, 1.1, OUT)
          const r = p * 0.4
          return <rect key={i} x={X0 + (i + 0.5) * p - r} y={y - 42} width={2 * r} height={84} rx={6} fill={a > 0 ? '#FFD9A0' : '#5D3715'} transform={`translate(0 ${(-10 * Math.sin(Math.PI * a)).toFixed(1)})`} opacity={we > 0.985 ? 1 : 0} />
        })}
        <path d={`M${X0} ${y - HH / 2 - 52}V${y - HH / 2 - 16}M${X0} ${y - HH / 2 - 34}H${X0 + W}M${X0 + W} ${y - HH / 2 - 52}V${y - HH / 2 - 16}`} stroke={TUSZ} strokeWidth={6} fill="none" opacity={we > 0.95 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: X0 + W / 2, top: y - HH / 2 - 78, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 46, fontWeight: 700, color: TUSZ, opacity: we > 0.95 ? 1 : 0 }}>1 mm</div>
      <div style={{ position: 'absolute', left: X0 + W / 2, top: y + HH / 2 + 40, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 46, fontWeight: 650, color: TUSZ, opacity: k(u, 0.9, 1) }}>{n} punktów</div>
      <Plytka x={270} y={y} we={we} rozm={64}>
        {tx}
      </Plytka>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H
  const dobrze: St[] = ['g', null, null, null, null]
  const ZLE3: St[] = ['r', 'r', 'r', null, null]
  // w ZT111 nie ma osobnej sceny o kodzie na ekranie, więc numery kolejnych scen są przesunięte
  const N = { dpi: 5, kab: 6, kon: z ? 7 : 8 }

  /** okazanie: kadr z głowicą w stanie st(t); linia odczytu lin(t) dzieli go na część lewą (za linią) i prawą */
  type Okaz = { od: number; doo?: number; kam: (t: number) => Kadr; st: (t: number, lewa: boolean) => Stan; lewa: 's' | 'm'; prawa: 's' | 'm'; lin?: F; linOd?: number; linDo?: number; tlo?: (t: number) => string | null; krag?: Parameters<Budowa['ujecie']>[0]['krag']; reszta?: (d: Drukarka, t: number, c: Kadr) => void }
  const okaz = (o: Okaz) => {
    const poza = (lewa: boolean): Poza => (d, t) => {
      samaGlowica(d, 0)
      postaw(d, o.st(t, lewa))
      if ((lewa ? o.lewa : o.prawa) === 's') sylwetka(d)
      const c = o.kam(t)
      o.reszta?.(d, t, c)
      const kol = o.tlo?.(t)
      const p = { ...cien(c), podloga: false }
      return { kadr: c, ust: kol ? zalane(kol, p) : jasno(p) }
    }
    const P = poza(false)
    B.ujecie({ od: o.od, doo: o.doo, krag: o.krag, poza: P })
    if (o.lin) {
      const lin = o.lin
      const [a, b] = [o.linOd ?? o.od, o.linDo ?? o.doo]
      B.ujecie({ od: a, doo: b, poza: poza(true), sc: (t) => (lin(t) < 1 ? 'M0 0Z' : `M0 0H${Math.min(1920, lin(t)).toFixed(1)}V1080H0Z`) })
      B.N.push({ od: a, doo: b ?? 1e9, poza: P, el: (t) => <Linia x={lin(t)} /> })
    }
    return P
  }

  // ═════ 1. Drukarka rozpada się na części, zostaje głowica; linia odczytu jej nie rozpoznaje ═════
  const SK1 = 1.22
  const SK2 = 2.12
  const wyjazd = (t: number) => k(t, 0.34, 1.16, IOQ)
  const ZAL = z ? T(1, 'czerwono') : T(1, 'failed') - 0.36
  const W1 = ZAL + 0.27
  const s2 = S(2)
  const W2 = z ? s2 + 0.44 : s2 + 0.18
  const BOK = z ? 0 : 1
  const KOMU = z ? 2.3 : T(1, 'head') - 0.1
  const naBok = (t: number) => BOK * k(t, KOMU - 0.16, KOMU + 0.3, IOQ) * (1 - k(t, ZAL + 0.02, ZAL + 0.4, IOQ))
  const st1 = (t: number): Stan => {
    const w = wyjazd(t)
    return { poz: lerp3(lerp3(DOM, EX, w), [10.5, 14.6, 4], naBok(t)), ry: lerp(0, -0.42, w) - 0.5 * k(t, 1.1, 2.3, IO) + 1.15 * k(t, 2.2, 4.2, IO), rx: -0.1 * w }
  }
  const K1: Kl[] = [
    { t: 0, az: 30, el: 9, d: 92, cel: [0, 14, 1], fov: 28 },
    { t: 0.5, az: 22, el: 8, d: 88, cel: [0, 14.4, 1], fov: 28 },
    { t: 1.2, az: 4, el: 5, d: 47, cel: [0, 15.2, 4], fov: 28 },
    { t: 2.2, az: 0, el: 4, d: 42, cel: [0, 15.2, 4], fov: 28 },
    { t: ZAL - 0.1, az: 0, el: 4, d: z ? 42 : 47, cel: [0, 15.4, 4], fov: 28 },
    { t: ZAL + 0.24, az: 0, el: 4, d: 66, cel: [0, 22.6, 3], fov: 28 },
    { t: W2 + 0.3, az: 4, el: 4, d: 64, cel: [0, 22.6, 3], fov: 28 },
  ]
  const s1w = haslo({ tx: 'NIEZNANA', ref: lot((W1 + W2) / 2, K1, { dryf: 0 }), szer: 0.82, maxH: 11, gora: 22.4 })
  const p1 = (stan: 's' | 'm', cz = false): Poza => (d, t) => {
    const c = lot(t, K1, { dryf: 0.5 })
    const w = wyjazd(t)
    panel(d, dobrze)
    odlec(d, k(t, 0.12, 1.14, (v) => v))
    d.etykiety({ wystaje: -99 })
    precz(d, k(t, 0.3, 1.1, (v) => v))
    if (w > 0) postaw(d, st1(t))
    if (stan === 's') sylwetka(d)
    if (!z) {
      const we = k(t, KOMU - 0.06, KOMU + 0.36, OUT)
      // ekran zjeżdża z kadru, zanim wejdzie wielkie słowo
      const zj = k(t, ZAL, ZAL + 0.26, IN)
      d.plansza(0, ALERT, [-9.5 - 16 * (1 - we), 15.2 - 34 * zj, 3], [0, 0.16 + 0.5 * (1 - we), 0], 0.8, clamp01(we * 3) * (zj < 1 ? 1 : 0))
    }
    if (cz) s1w(d, c, oknoSlowa(t, W1, W2), '#FFFFFF', { dy: -0.6 * (1 - k(t, W1, W1 + 0.26, OUT)) })
    const p = { ...cien(c), podloga: w < 0.5 }
    return { kadr: c, ust: cz ? czerwono(p) : jasno(p) }
  }
  const lin1 = (t: number) => lerp(-10, 1930, k(t, SK1, SK2, (v) => v))
  B.ujecie({ od: 0, poza: p1('m') })
  B.ujecie({ od: SK1, doo: SK2, poza: p1('s'), sc: (t) => `M0 0H${Math.max(0, lin1(t)).toFixed(1)}V1080H0Z` })
  B.ujecie({ od: SK2, poza: p1('s') })
  B.N.push({ od: SK1, doo: SK2, poza: p1('m'), el: (t) => <Linia x={lin1(t)} /> })
  B.dz('uderzenie', 0.16, 0.6)
  B.dz('szum', 0.5, 0.6)
  B.dz('skaner', SK1 + 0.05, 0.35)
  if (z) {
    // zbliżenie na panel: STATUS miga na czerwono
    const Kp: Kl[] = [
      { t: KOMU, az: -20, el: 6, d: 27, cel: [-8.4, 24.2, 20.5], fov: 27 },
      { t: ZAL, az: -8, el: 4, d: 14, cel: [-9.3, 25, 20.5], fov: 27 },
      { t: ZAL + 0.5, az: -6, el: 4, d: 13.4, cel: [-9.4, 25, 20.5], fov: 27 },
    ]
    B.ujecie({
      od: KOMU,
      doo: ZAL + 0.5,
      krag: { p: EX, dl: 0.38 },
      poza: (d, t) => {
        d.etykiety({ wystaje: -0.2 })
        d.dioda('status', '#FF2A1F', bl(t, ZAL - 0.02))
        const c = lot(t, Kp)
        return { kadr: c, ust: jasno(cien(c)) }
      },
    })
    B.podpis('STATUS miga', LED(0), T(1, 'miga') - 0.06, ZAL - 0.17, -420, -210, {})
    B.dz('lampka', T(1, 'status') - 0.2, 0.7)
  } else B.dz('wysun', KOMU + 0.1, 0.7)
  B.ujecie({ od: ZAL, krag: { p: z ? LED(0) : [-9.5, 15.2, 3], dl: 0.4 }, poza: p1('s', true) })
  B.dz('lampka', ZAL, 0.9)
  B.dz('uderzenie', W1 + 0.06, 1)

  // ═════ 2. Sylwetka i znak zapytania, linia jeździ tam i z powrotem ═════
  const s3 = S(3)
  const WYL = T(3, 'wyłącz') + 0.24
  const POC = T(3, 'poczekaj')
  const WLA = T(3, 'włącz') + 0.2
  const A2 = W2 - 0.02
  const LK = z ? T(2, 'jaka') - 0.12 : T(2, 'to') - 0.1 // koniec odczytu
  const SKL = z ? T(2, 'środku') + 0.04 : s3 - 0.62 // głowica wraca do drukarki, drukarka się składa
  const st2 = (t: number): Stan => {
    const w = k(t, SKL, SKL + 0.5, IOQ)
    return { poz: lerp3([-8.5, 14.8, 4], DOM, w), ry: lerp(0.35 + 0.7 * Math.sin((t - A2) * 0.9), 0, w), rx: -0.1 * (1 - w) }
  }
  const lin2 = (t: number) => 560 + 420 * Math.sin((t - A2 - 0.4) * 3.4 - 1.4)
  const Wl = ZL.wlacznik
  const NAP = WLA + (z ? 0.74 : 0.72) // kamera znowu z przodu
  const s4 = S(4)
  const K2: Kl[] = [
    { t: A2, az: 5, el: 4, d: 48, cel: [0, 15.6, 4], fov: 28 },
    { t: SKL - 0.1, az: -4, el: 4, d: 44, cel: [0, 15.6, 4], fov: 28 },
    { t: SKL + 0.34, az: -42, el: 8, d: 104, cel: [0, 14, 0], fov: 28 },
    { t: WYL - 0.1, az: -148, el: 8, d: 27, cel: [Wl[0], Wl[1], Wl[2]], fov: 28 },
    { t: POC + 0.3, az: -157, el: 7, d: 19, cel: [Wl[0], Wl[1], Wl[2]], fov: 28 },
    { t: WLA + 0.08, az: -161, el: 6, d: 17, cel: [Wl[0], Wl[1], Wl[2]], fov: 28 },
    { t: (WLA + NAP) / 2 + 0.06, az: -88, el: 8, d: 66, cel: [-8, 13, 0], fov: 28 },
    { t: NAP, az: -22, el: 6, d: z ? 26 : 44, cel: [-8.3, z ? 24 : 19.6, 20.8], fov: 28 },
    { t: s4 + 0.7, az: -7, el: 5, d: z ? 20 : 37, cel: [-8.3, z ? 24.2 : 19.6, 20.8], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    const w = k(t, SKL - 0.1, SKL + 0.62, (v) => v)
    odlec(d, 1 - w)
    d.etykiety({ wystaje: w < 0.9 ? -99 : -0.2 })
    precz(d, 1 - k(t, SKL, SKL + 0.5, (v) => v))
    if (t < SKL + 0.5) {
      postaw(d, st2(t))
      sylwetka(d)
    }
    const st: St[] = t < WYL ? (z ? [bl(t) > 0.5 ? 'r' : null, null, null, null, null] : ZLE3) : t < WLA ? [null, null, null, null, null] : poWlaczeniu(t - WLA)
    panel(d, st)
    if (t < WYL) d.pokaz(ALERT)
    else ekranPoWlaczeniu(d, t - WLA)
    d.dod.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v) + k(t, WLA - 0.03, WLA + 0.03, (v) => v))
    if (t > SKL + 0.2) d.dod.zasilanie(0, null)
    // znak zapytania stoi obok sylwetki i znika, zanim drukarka się złoży
    const q = k(t, A2 + 0.32, A2 + 0.52) * (1 - k(t, SKL - 0.22, SKL - 0.1))
    if (q > 0) d.haslo('?', [12.5, 15.4 + 0.5 * Math.sin(t * 2.2), 0], 12.5, 0.06 * Math.sin(t * 1.7), CZERW, q)
    const c0 = lot(t, K2, { dryf: 0.5 })
    const c = wBok(c0, -0.24 * k(t, SKL + 0.3, WYL - 0.1, IOQ) * (1 - k(t, WLA + 0.1, NAP - 0.1, IOQ)))
    const tyl = k(t, SKL + 0.2, WYL - 0.2) * (1 - k(t, WLA + 0.1, NAP - 0.1))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: t > SKL + 0.3, klucz: lerp3(PR, [-18, 34, -46], tyl) }) }
  }
  B.ujecie({ od: A2, krag: { p: EX, dl: 0.42 }, poza: p2 })
  B.N.push({ od: A2 + 0.36, doo: LK, poza: p2, el: (t) => <Linia x={lin2(t)} kryc={k(t, A2 + 0.36, A2 + 0.5) * (1 - k(t, LK - 0.16, LK))} /> })
  if (z) B.podpis('jaka to głowica?', (t) => naGl(st2(t), [3, 13, 18.4]), T(2, 'jaka') - 0.06, SKL - 0.24, 40, 270, { poza: p2 })
  else B.podpis('to nie jest część Zebry', (t) => naGl(st2(t), [3, 13, 18.4]), T(2, 'to') - 0.04, SKL - 0.24, 120, 270, { poza: p2, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('szum', A2 + 0.1, 0.45)
  for (let i = 0; A2 + 0.8 + i * 0.92 < LK - 0.1; i++) B.dz('skaner', A2 + 0.8 + i * 0.92, 0.22)
  B.dz('szum', SKL + 0.1, 0.5)
  B.dz('uderzenie', SKL + 0.5, 0.7)

  // ═════ 3. Wyłączyć, pół minuty, włączyć ═════
  B.N.push({
    od: POC - 0.1,
    doo: WLA + 0.14,
    poza: p2,
    el: (t) => {
      const n = Math.round(30 * (1 - k(t, POC + 0.1, WLA - 0.04, (v) => v)))
      return (
        <div style={{ position: 'absolute', left: 960, top: 220, width: 800, height: 720, borderRadius: 40, background: '#FFFFFF', transform: `scale(${lerp(0.8, 1, k(t, POC - 0.1, POC + 0.16, OUT))})`, opacity: k(t, POC - 0.1, POC) * (1 - k(t, WLA, WLA + 0.12)), display: 'flex', alignItems: 'baseline', justifyContent: 'center', paddingTop: 50, boxSizing: 'border-box', fontFamily: FONT, fontSize: 450, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: TUSZ, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          {n}
          <span style={{ fontSize: 170, letterSpacing: 0, marginLeft: 34 }}>s</span>
        </div>
      )
    },
  })
  B.napis('pół minuty bez prądu', T(3, 'pół') - 0.04, WLA - 0.02, { x: 1360, y: 820 })
  B.dz('przelacznik', WYL, 1)
  for (let i = 0; i < 5; i++) B.dz('licznik', POC + 0.14 + i * ((WLA - POC - 0.2) / 5), 0.3)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.1, 0.4)
  B.dz('szum', WLA + 0.4, 0.5)
  B.dz('lampka', NAP, 0.6)

  // ═════ 4. Głowica nieoryginalna → oryginalna ═════
  const s5 = S(N.dpi)
  let WEJ: number // oryginalna głowica staje na miejscu
  let ZNA: number // i zostaje podpisana
  const KE: Kl[] = []
  if (z) {
    const cz3 = T(4, 'czerwono')
    const imiona = [T(4, 'status'), T(4, 'pauza'), T(4, 'dane')]
    const wte = T(4, 'wtedy')
    const A4 = s4 + 0.12
    WEJ = T(5, 'potrzebna') + 0.3
    ZNA = T(5, 'głowica') - 0.02
    KE.push(
      { t: A4, az: -3, el: 2, d: 76, cel: [0, 19, 0], fov: 28 },
      { t: wte, az: 3, el: 2, d: 70, cel: [0, 19, 0], fov: 28 },
      { t: s5, az: 0, el: 3, d: 66, cel: [0, 19, 1], fov: 28 },
      { t: WEJ, az: 0, el: 4, d: 46, cel: [0, 15.2, 4], fov: 28 }
    )
    okaz({
      od: A4,
      kam: (t) => lot(t, KE, { dryf: 0.4 }),
      krag: { p: LED(1), dl: 0.42 },
      lewa: 's',
      prawa: 's',
      st: (t) => ({ poz: [-50 * k(t, s5 - 0.02, s5 + 0.34, IN), lerp(-14, 13.6, k(t, wte - 0.06, wte + 0.46, OUT)), 4], ry: 0.5 - 0.5 * (t - wte), rx: -0.1 }),
      reszta: (d, t) => {
        // trzy wielkie koła: najpierw szare, na „czerwono” zapalają się naraz, potem każde po kolei na swoje imię
        const gora = k(t, wte - 0.1, wte + 0.4, IO)
        const wy = k(t, s5 - 0.1, s5 + 0.12, IN)
        for (let i = 0; i < 3; i++) {
          const we = k(t, A4 + 0.1 + i * 0.07, A4 + 0.44 + i * 0.07, OUT)
          const im = k(t, imiona[i] - 0.05, imiona[i] + 0.08, OUT) * (1 - k(t, imiona[i] + 0.12, imiona[i] + 0.42))
          const r = lerp(6.6, 3.5, gora) * we * (1 + 0.16 * im) * (1 - wy)
          const ogien = t > cz3 - 0.04
          d.kolo(i, [(i - 1) * lerp(19, 12, gora), lerp(20.6, 30, gora), -2], Math.max(0.011, r), 0, { kolor: ogien ? CZERW : '#C0CAD0', ik: ogien ? '#FFFFFF' : '#8B98A1', nazwa: TUSZ, nzKr: k(t, imiona[i] - 0.05, imiona[i] + 0.08), rn: lerp(6.6, 3.5, gora), kryc: we > 0.01 && wy < 0.99 ? 1 : 0 })
        }
      },
    })
    B.podpis('nieoryginalna', (t) => [2 + 0.2 * Math.sin(t), 12, 10], T(4, 'nie') - 0.04, s5 - 0.12, 480, 60, { tlo: CZERW, kol: '#FFFFFF' })
    B.dz('wysun', A4 + 0.2, 0.5)
    B.dz('uderzenie', cz3, 0.8)
    for (const a of imiona) B.dz('lampka', a, 0.8)
    B.dz('szum', wte + 0.1, 0.5)
  } else {
    const wra = T(4, 'wraca') - 0.04
    const spr = T(4, 'sprawdź') + 0.06
    const wym = T(4, 'wymieniał')
    WEJ = T(4, 'potrzebna') + 0.42
    ZNA = T(4, 'oryginalna') - 0.02
    const Kw: Kl[] = [
      { t: wra, az: -9, el: 5, d: 37, cel: [-8.3, 19.6, 20.8], fov: 28 },
      { t: wra + 0.3, az: -6, el: 5, d: 34, cel: [-8.3, 20.4, 20.8], fov: 28 },
      { t: spr + 0.5, az: -2, el: 5, d: 32, cel: [-8.3, 20.4, 20.8], fov: 28 },
    ]
    B.ujecie({
      od: wra,
      doo: spr + 0.5,
      krag: { p: H.EKR, dl: 0.36 },
      poza: (d, t) => {
        panel(d, ZLE3)
        d.pokaz(ALERT)
        d.etykiety({ wystaje: -0.2 })
        const c = lot(t, Kw)
        return { kadr: c, ust: czerwono(cien(c)) }
      },
    })
    B.dz('lampka', wra, 0.9)
    B.dz('uderzenie', wra + 0.06, 0.9)
    KE.push({ t: spr, az: 0, el: 4, d: 50, cel: [0, 15.2, 4], fov: 28 }, { t: wym + 0.4, az: -5, el: 4, d: 45, cel: [0, 15.2, 4], fov: 28 }, { t: WEJ, az: 0, el: 4, d: 46, cel: [0, 15.2, 4], fov: 28 })
    // nieznana: linia sprawdza ją jeszcze raz i głowica odjeżdża
    okaz({
      od: spr,
      kam: (t) => lot(t, KE, { dryf: 0.4 }),
      krag: { p: [-8.3, 20.4, 21], dl: 0.42 },
      lewa: 's',
      prawa: 's',
      lin: (t) => lerp(1930, -10, k(t, T(4, 'ktoś') - 0.16, wym + 0.04, IO)),
      linOd: spr + 0.46,
      linDo: wym + 0.06,
      st: (t) => ({ poz: [-27 * k(t, wym + 0.3, WEJ - 0.4, IN), 14.8, 4], ry: 0.7 - 0.55 * (t - spr), rx: -0.1 }),
    })
    B.podpis('wymieniona?', (t) => [2 + 0.2 * Math.sin(t), 12.6, 10], wym - 0.04, T(4, 'głowicę') + 0.2, 480, 150, {})
    B.dz('szum', spr + 0.1, 0.45)
    B.dz('skaner', T(4, 'ktoś'), 0.35)
    B.dz('szum', WEJ - 0.4, 0.5)
  }
  // oryginalna wjeżdża z drugiej strony; linia odczytu przechodzi i nic nie ciemnieje
  const D203 = T(N.dpi, 'dwieście') - 0.04
  const D300 = T(N.dpi, 'trzysta') - 0.04
  const WEZ = T(N.dpi, 'weź') - 0.12
  const s6 = S(N.kab)
  const A5 = WEJ - 0.42
  const DOL = z ? T(5, 'wersji') - 0.26 : s5 - 0.12 // spojrzenie od spodu na pasek grzejny
  const SCH = D203 - 0.34
  const stO = (t: number): Stan => ({ poz: [27 * (1 - k(t, A5, WEJ + 0.12, OUT)), 14.8, 4], ry: lerp(0.75 - 0.5 * (t - A5), 0, k(t, DOL, SCH + 0.1, IO)), rx: lerp(-0.1, -1.25, k(t, DOL, SCH + 0.1, IO)) })
  const PAS: V3 = [2.6, 12.5, 17]
  KE.push({ t: DOL, az: 0, el: 4, d: 43, cel: [0, 15.2, 4], fov: 28 }, { t: SCH + 0.12, az: 0, el: 2, d: 15, cel: naGl(stO(SCH + 0.1), PAS), fov: 28 }, { t: SCH + 0.5, az: 0, el: 2, d: 9, cel: naGl(stO(SCH + 0.1), PAS), fov: 28 })
  const LO = z ? 0.55 : 0.8 // czas przejazdu linii odczytu
  const pO = okaz({ od: A5, doo: SCH + 0.5, kam: (t) => lot(t, KE, { dryf: 0.4 }), st: stO, lewa: 'm', prawa: 'm', lin: (t) => lerp(-10, 1930, k(t, ZNA, ZNA + LO, (v) => v)), linOd: ZNA, linDo: ZNA + LO })
  B.podpis(z ? 'głowica Zebry' : 'oryginalna głowica Zebry', (t) => naGl(stO(t), [2.4, 12.9, 18.6]), ZNA + 0.78 * LO, DOL + (z ? 0.12 : 0.02), 80, 270, { poza: pO, tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('uderzenie', WEJ, 0.7)
  B.dz('skaner', ZNA + 0.06, 0.35)
  B.dz('lampka', ZNA + 0.4, 0.8)
  B.dz('szum', DOL + 0.3, 0.45)

  // ═════ 5. 203 i 300 dpi: milimetr paska, potem porównanie starej i nowej ═════
  const pusto: Poza = (d, t) => {
    tylkoPustka(d)
    return { kadr: lot(t, [{ t: 0, az: 0, el: 0, d: 40, cel: [0, 60, 0] }]), ust: jasno({ podloga: false }) }
  }
  B.ujecie({ od: SCH, krag: { p: naGl(stO(SCH + 0.1), PAS), dl: 0.36 }, poza: pusto })
  const licz = (t: number, a: number) => k(t, a + 0.06, a + 0.72, (v) => v)
  B.N.push({
    od: SCH + 0.2,
    doo: WEZ + 0.02,
    poza: pusto,
    el: (t) => (
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - k(t, WEZ - 0.12, WEZ) }}>
        <Pasek y={310} n={8} u={licz(t, D203)} tx="203 dpi" we={k(t, SCH + 0.2, SCH + 0.44, OUT)} />
        <Pasek y={740} n={12} u={licz(t, D300)} tx="300 dpi" we={k(t, D300 - 0.2, D300 + 0.04, OUT)} />
        {[[D203, 310], [D300, 740]].map(([a, y]) => {
          const u = licz(t, a)
          const x = 560 + 1200 * u
          return u > 0 && u < 1 ? (
            <svg key={y} width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d={`M${x} ${y - 112}V${y + 112}`} stroke="#FFFFFF" strokeWidth={16} />
              <path d={`M${x} ${y - 112}V${y + 112}`} stroke={TUSZ} strokeWidth={6} />
            </svg>
          ) : null
        })}
        <div style={{ position: 'absolute', left: 270, top: 525, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 44, fontWeight: 650, color: TUSZ }}>schemat</div>
      </div>
    ),
  })
  for (const a of [D203, D300]) B.dz('skaner', a + 0.1, 0.3)
  const JAK = T(N.dpi, 'jaka') - 0.04
  const K5: Kl[] = [
    { t: WEZ, az: 0, el: 5, d: 60, cel: [0, 14.6, 4], fov: 28 },
    { t: s6 + 0.3, az: 0, el: 5, d: 56, cel: [0, 14.6, 4], fov: 28 },
  ]
  const lin5 = (t: number) => lerp(1930, 960, k(t, WEZ - 0.02, WEZ + 0.42, IOQ))
  const p5 = okaz({ od: WEZ, kam: (t) => lot(t, K5, { dryf: 0.2 }), lewa: 'm', prawa: 'm', lin: lin5, linDo: s6 + 0.3, st: (t, lewa) => ({ poz: [lewa ? lerp(-42, -12.6, k(t, WEZ - 0.02, WEZ + 0.44, OUT)) : 12.6, 16, 4], ry: 0.5 - 0.75 * (t - WEZ), rx: -0.12 }) })
  B.N.push({
    od: WEZ + 0.2,
    doo: s6 + 0.3,
    poza: p5,
    el: (t) => {
      const v = t < JAK ? '203 dpi' : '300 dpi'
      const sk = 1 + 0.08 * k(t, JAK, JAK + 0.08) * (1 - k(t, JAK + 0.08, JAK + 0.3))
      const wy = 1 - k(t, s6 - 0.06, s6 + 0.04)
      return (
        <div style={{ position: 'absolute', inset: 0, opacity: wy }}>
          <Plytka x={480} y={880} we={k(t, WEZ + 0.22, WEZ + 0.46, OUT) * sk} rozm={64}>{`była: ${v}`}</Plytka>
          <Plytka x={1440} y={880} we={k(t, WEZ + 0.34, WEZ + 0.58, OUT) * sk} rozm={64}>{`nowa: ${v}`}</Plytka>
        </div>
      )
    },
  })
  B.napis('taka sama jak była', T(N.dpi, 'taką') + 0.02, s6 + 0.02)
  B.dz('wysun', WEZ + 0.16, 0.6)
  B.dz('klik', JAK, 0.7)

  // ═════ 6. Kabel głowicy: luźny wtyk, uszkodzony kabel ═════
  const ory = T(N.kab, 'oryginalna')
  const win = T(N.kab, 'winny')
  const luz = T(N.kab, 'luźny')
  const usz = T(N.kab, 'uszkodzony')
  const WSK = usz - 0.12 // wtyk wskakuje na miejsce
  const s7 = S(7)
  const K6: Kl[] = [
    { t: s6 - 0.1, az: 52, el: 30, d: 46, cel: [2, 15, 11], fov: 34 },
    { t: ory + 0.2, az: 40, el: 44, d: 36, cel: [1.4, 14.6, 10], fov: 34 },
    { t: win + 0.3, az: 34, el: 56, d: 28, cel: [0.6, 14.6, 7.4], fov: 34 },
    { t: luz, az: 28, el: 58, d: 17, cel: [1.2, 14.2, 6.8], fov: 34 },
    { t: usz, az: 24, el: 58, d: 16, cel: [0.9, 14.4, 6.6], fov: 34 },
    { t: s7 + 0.3, az: 18, el: 56, d: 20, cel: [0.4, 14.6, 6.8], fov: 34 },
  ]
  const wys6 = (t: number) => (t > WSK ? 0.12 * Math.abs(drga(t, WSK, 8, 10)) : 1.0 * k(t, win, win + 0.4, IO) + 0.16 * Math.sin(t * 19) * k(t, luz - 0.1, luz + 0.1))
  const luz6 = (t: number) => 0.8 * k(t, win, win + 0.4) * (1 - k(t, WSK - 0.1, WSK))
  const naKablu = (t: number): V3 => [1.2, 15.4 - luz6(t), 4.8]
  const wtyk = (t: number): V3 => [2.4, 14.05, 7.4 - wys6(t)]
  const p6: Poza = (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica]) g.visible = false
    d.etykiety({ wystaje: -99 })
    d.op.kabelGl(wys6(t), luz6(t))
    const c = lot(t, K6)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: s6 - 0.1, krag: { p: [12.6, 16, 4], dl: 0.42 }, poza: p6 })
  B.podpis('oryginalna', [4.5, 18.9, 16.8], ory - 0.06, win - 0.2, 620, 130, { poza: p6, tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('kabel głowicy', naKablu, T(N.kab, 'kabel') - 0.06, luz - 0.16, 420, -230, { poza: p6 })
  B.podpis('luźny wtyk', wtyk, luz - 0.04, WSK - 0.06, 460, 170, { poza: p6 })
  const PEK: V3 = [1.2, 15.4, 4.8]
  const KU = z ? s7 - 0.06 : T(6, 'head') - 0.3
  B.podpis('uszkodzony kabel', PEK, usz + 0.08, KU, 520, -150, { poza: p6, tlo: CZERW, kol: '#FFFFFF' })
  B.N.push({
    od: usz + 0.02,
    doo: KU + 0.14,
    poza: p6,
    el: (t, c) => {
      const [x, y] = naEkran(c, PEK)
      const r = 52 * k(t, usz + 0.02, usz + 0.2, OUT)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, KU, KU + 0.14) }} strokeLinecap="round">
          <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke="#FFFFFF" strokeWidth={32} />
          <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke={CZERW} strokeWidth={20} />
        </svg>
      )
    },
  })
  B.dz('szum', s6 + 0.06, 0.45)
  B.dz('wysun', win + 0.2, 0.5)
  B.dz('guziki', luz + 0.1, 0.4)
  B.dz('wtyczka', WSK, 1)
  B.dz('uderzenie', usz + 0.1, 0.5)

  if (!z) {
    // dwa komunikaty od uszkodzonego kabla: linia odczytu dzieli kadr na żółty i czerwony
    const H1 = T(6, 'head') - 0.2
    const H2 = T(6, 'head', 2) - 0.08
    const Km: Kl[] = [
      { t: H1, az: 0, el: 1, d: 42, cel: [0, 60, 0], fov: 28 },
      { t: s7 + 0.3, az: 0, el: 1, d: 39, cel: [0, 60, 0], fov: 28 },
    ]
    const lin6 = (t: number) => lerp(1930, 960, k(t, H2 - 0.12, H2 + 0.22, IOQ))
    const ekr = (e: StanEkranu, kol: string, x: (t: number) => number): Poza => (d, t) => {
      tylkoPustka(d)
      d.plansza(0, e, [x(t), 60, 0], [0, 0.06 * Math.sin(t * 1.3), 0], 0.86)
      return { kadr: lot(t, Km, { dryf: 0.3 }), ust: jasno({ tlo: kol, podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
    }
    const bok = 9.2
    B.ujecie({ od: H1, krag: { p: PEK, dl: 0.4 }, poza: ekr(ZIMNA, ZOLTE, (t) => -bok * k(t, H2 - 0.12, H2 + 0.22, IOQ)) })
    const pT = ekr(TERMISTOR, CZERW, (t) => lerp(22, bok, k(t, H2 - 0.12, H2 + 0.22, IOQ)))
    B.ujecie({ od: H2 - 0.12, poza: pT, doo: s7 + 0.36, sc: (t) => `M${lin6(t).toFixed(1)} 0H1920V1080H${lin6(t).toFixed(1)}Z` })
    B.N.push({ od: H2 - 0.12, doo: s7 - 0.1, poza: pT, el: (t) => <Linia x={lin6(t)} /> })
    B.dz('lampka', H1, 0.9)
    B.dz('uderzenie', H2 + 0.18, 0.8)

    // ═════ 7. Bez komunikatu, STATUS miga na czerwono ═════
    const A7 = s7 - 0.1
    const sta = T(7, 'status')
    const CZ7 = T(7, 'czerwono') - 0.04
    const K7: Kl[] = [
      { t: A7, az: -18, el: 6, d: 46, cel: [-7, 19.4, 20.8], fov: 27 },
      { t: T(7, 'komunikatu') + 0.2, az: -10, el: 5, d: 35, cel: [-5.4, 20, 20.8], fov: 27 },
      { t: sta + 0.16, az: -6, el: 4, d: 15, cel: [-9, 25, 20.5], fov: 27 },
      { t: CZ7 + 0.5, az: -3, el: 4, d: 13.6, cel: [-9.1, 25, 20.5], fov: 27 },
    ]
    const p7: Poza = (d, t) => {
      d.dioda('status', '#FF2A1F', bl(t, T(7, 'miga') - 0.5))
      d.pokaz({ e: 'home', stan: 'idle' })
      d.etykiety({ wystaje: -0.2 })
      const c = lot(t, K7)
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od: A7, doo: CZ7 + 0.5, krag: { p: [0, 60, 0], dl: 0.42 }, poza: p7 })
    B.podpis('brak komunikatu', [-7.4, 20.4, 21.2], T(7, 'nie') - 0.02, sta - 0.3, 520, -170, { poza: p7 })
    B.podpis('STATUS miga', LED(0), sta - 0.02, CZ7 - 0.06, -400, -190, { poza: p7 })
    B.dz('szum', A7 + 0.1, 0.45)
    B.dz('lampka', T(7, 'miga'), 0.7)
    B.dz('lampka', CZ7, 0.9)
    B.dz('uderzenie', CZ7 + 0.08, 0.8)
    const s8 = S(8)
    const K7b: Kl[] = [
      { t: CZ7, az: 6, el: 4, d: 52, cel: [0, 15.4, 4], fov: 28 },
      { t: s8 + 0.4, az: -5, el: 4, d: 44, cel: [0, 15.4, 4], fov: 28 },
    ]
    const st7 = (t: number): Stan => ({ poz: [-8.5, 14.8, 4], ry: 0.6 - 0.45 * (t - CZ7), rx: -0.1 })
    const p7b = okaz({
      od: CZ7,
      kam: (t) => lot(t, K7b, { dryf: 0.4 }),
      krag: { p: LED(0), dl: 0.4 },
      lewa: 's',
      prawa: 's',
      tlo: () => CZERW,
      st: st7,
      reszta: (d, t) => d.haslo('?', [12.5, 15.4 + 0.5 * Math.sin(t * 2.2), 0], 12.5, 0.06 * Math.sin(t * 1.7), '#FFFFFF', k(t, CZ7 + 0.36, CZ7 + 0.56) * (1 - k(t, s8 - 0.2, s8 - 0.08))),
    })
    B.N.push({ od: T(7, 'drukarka') - 0.1, doo: T(7, 'jaka') - 0.1, poza: p7b, el: (t) => <Linia x={560 + 420 * Math.sin((t - T(7, 'drukarka')) * 3.4 - 1.5)} kryc={k(t, T(7, 'drukarka') - 0.1, T(7, 'drukarka') + 0.06) * (1 - k(t, T(7, 'jaka') - 0.26, T(7, 'jaka') - 0.1))} /> })
    B.podpis('jaka to głowica?', (t) => naGl(st7(t), [3, 13, 18.4]), T(7, 'jaka') - 0.06, s8 - 0.2, 60, 280, { poza: p7b })
    for (let i = 0; i < 2; i++) B.dz('skaner', T(7, 'drukarka') + 0.3 + i * 0.92, 0.22)
  }

  // ═════ Końcówka: głowica i kabel jadą do serwisu ═════
  const A8 = S(N.kon) - 0.06
  const zgl = T(N.kon, 'zgłoś')
  const kab = T(N.kon, 'kabel')
  const wyn = T(N.kon, 'wymienisz')
  const K8: Kl[] = [
    { t: A8, az: 56, el: 34, d: 48, cel: [1.6, 15.4, 10], fov: 30 },
    { t: wyn, az: 46, el: 48, d: 42, cel: [1, 14.6, 9], fov: 30 },
    { t: zgl + 0.5, az: 30, el: 38, d: 60, cel: [0.8, 14.6, 9], fov: 30 },
  ]
  const p8: Poza = (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica, d.mech, d.czujnik]) g.visible = false
    d.etykiety({ wystaje: -99 })
    d.op.kabelGl(1.4 * k(t, kab, kab + 0.4, IO), k(t, kab, kab + 0.4, IO))
    const c = lot(t, K8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: lerp3(PR, LEWE, k(t, A8, wyn)) }) }
  }
  B.ujecie({ od: A8, krag: { p: z ? PEK : [-8.5, 14.8, 4], dl: 0.42 }, poza: p8 })
  B.podpis('głowica', [4.5, 18.9, 16.8], T(N.kon, 'głowicę') - 0.02, wyn + 0.3, 560, 210, { poza: p8 })
  B.podpis('kabel', (t) => [1.2, 15.4 - k(t, kab, kab + 0.4, IO), 4.8], kab - 0.04, wyn + 0.3, 420, -150, { poza: p8 })
  B.napis('wymiana w serwisie', T(N.kon, 'serwisie') - 0.12, zgl - 0.1)
  B.dz('szum', A8 + 0.1, 0.45)
  B.dz('wtyczka', kab + 0.1, 0.6)

  const q = { zgl, ad: T(N.kon, 'serwis'), li: T(N.kon, 'link') }
  scenaKoncowa(B, { ...q, p: [2.6, 15.6, 14] })
  return q
}

export const Zt231NieRozpoznajeGlowicy = utworzFilm('ZT231', film)
export const Zt111NieRozpoznajeGlowicy = utworzFilm('ZT111', film)
