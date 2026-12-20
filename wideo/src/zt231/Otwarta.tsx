import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from './Docisk'
import type { StanEkranu } from './ekrany'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import type { Drukarka } from './model'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, cien, haslo, odlec, oknoSlowa, panel, przesunTasme, rozlozNa, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, zamknij, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'

// „Head Open” (ZT231) i czerwony STATUS z żółtą PAUSE (ZT111): głowica nie jest zamknięta.
// Motyw: szczelina. Dopóki głowica jest otwarta, obraz jest rozcięty wzdłuż linii, na której głowica spotyka się z wałkiem.
// Przez tę szczelinę wchodzi kolor błędu i każda następna scena; obraz zatrzaskuje się razem z dźwignią.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Head Open', l: ['Printhead is open.', 'Close the printhead.'], kol: 'r' }
/** tu głowica dociska wałek: przez ten punkt biegnie pęknięcie */
const LINIA: V3 = [2.7, 12.5, 19]
/** jaka część szczeliny idzie w górę (górna połowa rusza się mniej, bo stoi na niej wielkie słowo) */
const UP = 0.4

// ───────────────────────── rozcięty obraz ─────────────────────────

type F = (t: number) => number
/** szerokość, przy której obie połowy są już poza kadrem */
const pelna = (c: number) => Math.max(c / UP, (1080 - c) / (1 - UP)) + 8

/** Scena rozcięta poziomo na wysokości c(t): połowy rozsunięte o g(t) px. Z pasem (wg, wd) widać tylko tyle px od linii w górę i w dół. */
const polowy = (q: { od: number; doo: number; poza: Poza; g: F; c: F; wg?: F; wd?: F }): Ujecie[] => {
  const { od, doo, poza, g, c, wg, wd } = q
  const cala = (t: number) => !wg && !wd && g(t) <= 0.5
  return [
    {
      od, doo, poza,
      sc: (t) => {
        if (cala(t)) return null
        const y = c(t)
        const h = wg ? wg(t) : y
        return h < 1 || UP * g(t) >= y ? 'M0 0Z' : `M0 ${Math.max(0, y - h).toFixed(1)}H1920V${y.toFixed(1)}H0Z`
      },
      styl: (t) => (cala(t) ? null : { transform: `translateY(${(-UP * g(t)).toFixed(2)}px)` }),
    },
    {
      od, doo, poza,
      sc: (t) => {
        const y = c(t)
        const h = wd ? wd(t) : 1080 - y
        return cala(t) || h < 1 || (1 - UP) * g(t) >= 1080 - y ? 'M0 0Z' : `M0 ${y.toFixed(1)}H1920V${Math.min(1080, y + h).toFixed(1)}H0Z`
      },
      styl: (t) => (cala(t) ? null : { transform: `translateY(${((1 - UP) * g(t)).toFixed(2)}px)` }),
    },
  ]
}
/** to samo dla nakładki 2D */
const rozciete = (el: React.ReactNode, g: number, c: number) =>
  g <= 0.5 ? (
    el
  ) : (
    <>
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 ${1080 - c}px 0)`, transform: `translateY(${-UP * g}px)` }}>{el}</div>
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(${c}px 0 0 0)`, transform: `translateY(${(1 - UP) * g}px)` }}>{el}</div>
    </>
  )

// ───────────────────────── pogięta etykieta ─────────────────────────

const ETYK = new WeakMap<Drukarka, THREE.Mesh>()
/** zmięta etykieta leżąca na torze; początek układu na jej środku */
const pogieta = (d: Drukarka) => {
  let m = ETYK.get(d)
  if (!m) {
    const g = new THREE.PlaneGeometry(9.8, 5.1, 70, 40)
    let z = 41
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    const fa = Array.from({ length: 7 }, (_, i) => ({ a: los() * Math.PI, f: 0.16 + 0.13 * i, p: los(), h: 0.62 / (1 + 0.75 * i) }))
    const P = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) {
      const [x, y] = [P.getX(i), P.getY(i)]
      let h = 0
      for (const q of fa) h += q.h * Math.abs(((((x * Math.cos(q.a) + y * Math.sin(q.a)) * q.f + q.p) % 1) + 1) % 1 * 2 - 1)
      P.setXYZ(i, x * 0.93 + 0.12 * Math.sin(y * 2.1), y * 0.9 + 0.1 * Math.sin(x * 1.7), h - 0.75 + 0.012 * x * x * Math.sin(y))
    }
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: d.teks.druk, roughness: 0.8, side: THREE.DoubleSide, flatShading: true }))
    m.castShadow = m.receiveShadow = true
    d.g.add(m)
    ETYK.set(d, m)
    const s = m
    d.poZeruj.push(() => (s.visible = false))
  }
  m.visible = true
  return m
}

// ───────────────────────── schemat zaczepu i czujnika ─────────────────────────

type Schemat = {
  /** 1 = dźwignia odchylona, 0 = opuszczona */
  otw: number
  /** sekundy od pęknięcia zaczepu (ujemne = cały) */
  pek: number
  /** czujnik: 1 = działa, 0 = martwy */
  czuj: number
  /** droga sygnału do drukarki 0..1 */
  syg: number
  zamk: boolean
  stan: number
  kryc: number
}
type Uklad = { x: number; y: number; s: number }
/** rysunek z boku, patrząc od strony dźwigni (przód drukarki z lewej) */
const Rysunek: React.FC<{ q: Schemat; u: Uklad }> = ({ q, u: SC }) => {
  const { s } = SC
  const p = (x: number, y: number) => `${(x * s).toFixed(1)} ${(-y * s).toFixed(1)}`
  const kat = -1.35 * q.otw * (180 / Math.PI)
  const pk = q.pek > 0
  const u = Math.max(0, q.pek)
  // haczyk wchodzi w widełki i przerywa wiązkę
  const wSrodku = q.otw < 0.06 && !(q.pek > 0.05)
  const wiazka = q.czuj > 0.5 && !wSrodku
  const kol = q.zamk ? ZIEL : CZERW
  const D = `M${p(3.35, 3.1)}H${(4.2 * s).toFixed(1)}V${(-5.3 * s).toFixed(1)}`
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: q.kryc, fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g transform={`translate(${SC.x} ${SC.y})`} strokeLinejoin="round" strokeLinecap="round">
          {/* droga sygnału do drukarki */}
          <path d={D} fill="none" stroke={TUSZ} strokeOpacity={0.22} strokeWidth={10} />
          <path d={D} pathLength={1} fill="none" stroke={kol} strokeWidth={10} strokeDasharray={`${q.syg} 2`} opacity={q.syg > 0.005 ? 1 : 0} />
          {/* czujnik widełkowy */}
          <path d={`M${p(0.95, 4.55)}L${p(3.35, 4.55)}L${p(3.35, 1.65)}L${p(0.95, 1.65)}L${p(0.95, 2.25)}L${p(2.6, 2.25)}L${p(2.6, 3.95)}L${p(0.95, 3.95)}Z`} fill={q.czuj > 0.5 ? '#FFFFFF' : '#AEB8BF'} stroke={TUSZ} strokeWidth={9} />
          <line x1={1.6 * s} x2={1.6 * s} y1={-3.86 * s} y2={-2.34 * s} stroke={CZERW} strokeWidth={11} opacity={wiazka ? 1 : 0} />
          {/* dźwignia z zaczepem */}
          <g transform={`rotate(${kat.toFixed(2)})`}>
            <path d={`M${p(-0.95, 0.2)}L${p(-0.9, -1.6)}C${p(-0.8, -2.1)} ${p(-0.35, -2.3)} ${p(-0.35, -2.75)}C${p(-0.35, -3.2)} ${p(-0.8, -3.5)} ${p(-0.75, -3.95)}C${p(-0.5, -4.3)} ${p(0.2, -4.4)} ${p(0.4, -4.2)}C${p(0.75, -3.7)} ${p(0.95, -3.4)} ${p(1, -2.7)}L${p(1, 0.2)}Z`} fill="#FFFFFF" stroke={TUSZ} strokeWidth={9} />
            <path d={`M${p(-0.72, -1.35)}C${p(-0.6, -2)} ${p(-0.05, -2.3)} ${p(-0.05, -2.75)}C${p(-0.05, -3.2)} ${p(-0.5, -3.5)} ${p(-0.48, -3.85)}`} fill="none" stroke={ZOLTE} strokeWidth={26} />
            <path d={`M${p(-0.3, 0.6)}L${p(-0.3, pk ? 2.45 : 3.4)}${pk ? `L${p(-0.12, 2.2)}L${p(0.05, 2.6)}L${p(0.3, 2.3)}` : `L${p(1.95, 3.4)}L${p(1.95, 2.8)}L${p(0.3, 2.8)}`}L${p(0.3, 0.6)}Z`} fill={ZOLTE} stroke={TUSZ} strokeWidth={9} />
            <circle r={1.02 * s} fill="#FFFFFF" stroke={TUSZ} strokeWidth={9} />
            <circle r={0.22 * s} fill={TUSZ} />
          </g>
          {pk && u < 1.2 && (
            <g transform={`translate(${(-60 * u).toFixed(1)} ${(1500 * u * u - 150 * u).toFixed(1)}) rotate(${(-150 * u).toFixed(1)} 0 ${-3 * s})`}>
              <path d={`M${p(-0.3, 2.5)}L${p(-0.3, 3.4)}L${p(1.95, 3.4)}L${p(1.95, 2.8)}L${p(0.3, 2.8)}L${p(0.3, 2.35)}L${p(0.05, 2.65)}L${p(-0.12, 2.25)}Z`} fill={ZOLTE} stroke={TUSZ} strokeWidth={9} />
            </g>
          )}
          {q.czuj < 0.5 && <path d={`M${p(2.2, 3.75)}L${p(3.75, 2.45)}M${p(3.75, 3.75)}L${p(2.2, 2.45)}`} stroke={CZERW} strokeWidth={22} fill="none" />}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: SC.x + 3.2 * s, top: SC.y + 2.5 * s, fontSize: 46, fontWeight: 650, color: TUSZ }}>schemat</div>
      <div style={{ position: 'absolute', left: SC.x + 4.2 * s, top: SC.y - 5.3 * s - 50, transform: `translate(-50%,-50%) scale(${(1 + 0.14 * q.stan).toFixed(3)})`, background: kol, color: '#FFFFFF', borderRadius: 18, padding: '10px 30px 14px', fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{q.zamk ? 'zamknięte' : 'otwarte'}</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

/** mechanizm bez obudowy i bez ścianki: przez szparę pod głowicą widać światło */
const mechanizm = (d: Drukarka, o: { sciana?: boolean; posuw?: number; wystaje?: number } = {}) => {
  const { sciana = false, posuw = 10.6, wystaje = 1.6 } = o
  d.obudowa(false)
  d.czesci.sciana.visible = sciana
  d.etykiety({ posuw, wystaje, druk: 'druk', ugiecie: 0.75, od: -9 })
  d.rolka.visible = d.wieszak.visible = false
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED } = H
  // kolejność warstw: wyższe z leży na wierzchu
  const W: { z: number; u: Ujecie }[] = []
  const war = (zz: number, ...u: Ujecie[]) => u.forEach((x) => W.push({ z: zz, u: x }))
  /** wysokość pęknięcia na ekranie: idzie za punktem p w kadrze K */
  const liniaZ = (K: Kl[], p: V3 | ((t: number) => V3) = LINIA, o: { dryf?: number } = {}): F => (t) => Math.max(150, Math.min(960, naEkran(lot(t, K, o), typeof p === 'function' ? p(t) : p)[1]))
  /** wypełnienie szczeliny: kolor u góry i (ZT111) drugi u dołu; pod górnym brzegiem cień */
  const szpara = (od: number, doo: number, g: F, c: F, kolor: (t: number) => string | null, kolor2?: (t: number) => string) =>
    B.N.push({
      od, doo,
      poza: PUSTA,
      el: (t) => {
        const G = g(t)
        const y = c(t) - UP * G
        const a = kolor(t)
        if (G <= 0.5) return null
        const ci = Math.min(22, G * 0.3)
        return (
          <>
            {a && <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 0.5, height: G + 1, background: kolor2 ? `linear-gradient(${a} 50%, ${kolor2(t)} 50%)` : a }} />}
            <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 0.5, height: ci, background: 'linear-gradient(rgba(0,0,0,.34), rgba(0,0,0,0))' }} />
          </>
        )
      },
    })
  const PUSTA: Poza = () => ({ kadr: { poz: [0, 0, 100], cel: [0, 0, 0] }, ust: jasno() })
  /** kadr do podpisów na rozsuniętej połowie */
  const naPol = (kam: (t: number) => Kadr, g: F, gora: boolean): Poza => (_, t) => {
    const c = kam(t)
    return { kadr: { ...c, dy: (c.dy ?? 0) + ((gora ? -UP : 1 - UP) * g(t)) / 1080 }, ust: jasno() }
  }
  /** drżenie szczeliny: nigdy nie stoi */
  const drz = (t: number) => 5 * Math.sin(t * 7.3) + 3 * Math.sin(t * 12.7 + 1) + 2 * Math.sin(t * 23.1)

  const zle: St[] = ['r', 'y', null, null, null]
  const dobrze: St[] = ['g', null, null, null, null]

  // ═════ 1. Szpara między głowicą a wałkiem, zatrzask, obudowa; obraz pęka ═════
  const ZAT = 1.02
  const ZAM = z ? T(1, 'świeci') + 0.05 : T(1, 'pokazuje') - 0.12
  const PEK = z ? T(1, 'czerwono') - 0.08 : T(1, 'hed') - 0.14
  const PEK2 = z ? T(1, 'żółto') - 0.06 : PEK
  const s2 = S(2)
  const brk = T(2, 'głowica') // w tej chwili widać głowicę z boku
  const LEDY: V3 = [-8.4, 24.12, 20.8]
  const K1: Kl[] = [
    { t: 0, az: -7, el: 1.5, d: 12, cel: [1.6, 13.3, 17.6], fov: 34 },
    { t: 0.55, az: 2, el: 2, d: 14, cel: [2.2, 13.5, 17.6], fov: 34 },
    { t: ZAT, az: 24, el: 5, d: 23, cel: [3.6, 14.8, 16], fov: 32 },
    { t: ZAT + 0.2, az: 27, el: 5.5, d: 27, cel: [3.6, 15.4, 15], fov: 31 },
    { t: ZAM, az: z ? 14 : -14, el: 5, d: 94, cel: [0, 20.6, 1], fov: 28 },
    { t: PEK + 0.1, az: z ? 8 : -9, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
    ...(z
      ? [
          { t: s2 - 0.08, az: 1, el: 5, d: 99, cel: [0, 22.4, 0] as V3, fov: 28 },
          { t: T(2, 'status') - 0.1, az: -15, el: 5, d: 17, cel: [-8.7, 24.6, 20.5] as V3, fov: 27 },
          { t: T(2, 'pauza'), az: -6, el: 4, d: 15.4, cel: [-8.9, 24.6, 20.5] as V3, fov: 27 },
          { t: brk + 0.3, az: 0, el: 4, d: 15.8, cel: [-8.8, 24.6, 20.5] as V3, fov: 27 },
        ]
      : [
          { t: T(1, 'głowica') + 0.1, az: -2, el: 5, d: 99, cel: [0, 22.4, 0] as V3, fov: 28 },
          { t: s2, az: 4, el: 5, d: 92, cel: [0, 22.4, 0] as V3, fov: 28 },
        ]),
  ]
  // w ZT111 pęknięcie przechodzi z linii głowicy na panel, między diody a przyciski
  const naPanel = (t: number) => k(t, s2 - 0.1, T(2, 'status') - 0.1, IO)
  const c1 = liniaZ(K1, (t) => (z ? lerp3(LINIA, LEDY, naPanel(t)) : LINIA))
  const s1 = haslo({ tx: z ? 'OTWARTA' : 'HEAD OPEN', ref: lot(PEK + 0.6, K1, { dryf: 0 }), szer: 0.8, maxH: 15 })
  const KS = z ? s2 - 0.12 : T(1, 'głowica') - 0.02 // słowo schodzi, zanim obraz się rozsunie
  const p1 = (kolor: 'j' | 'r' | 'y'): Poza => (d, t) => {
    const c = lot(t, K1)
    const we = k(t, ZAT + 0.06, ZAM + 0.04, (v) => v)
    odlec(d, 1 - we)
    zamknij(d, t, 0.16, ZAT, 0.34)
    d.etykiety({ posuw: 10.6, wystaje: 1.2, druk: 'druk', ugiecie: 0.8, od: we < 1 ? -9 : undefined })
    // na początku bez taśmy: widać światło w szparze; rolka i taśma wjeżdżają z prawej, spoza kadru
    if (we <= 0.2) d.rolka.visible = d.wieszak.visible = false
    const zR = 70 * (1 - k(we, 0.2, 0.86, OUT))
    d.rolka.position.x += zR
    d.wieszak.position.x += zR
    d.barwiaca(we > 0.3 ? {} : null)
    if (we > 0.3) przesunTasme(d, 64 * (1 - k(we, 0.3, 0.98, OUT)))
    const bl = t > PEK
    panel(d, bl ? [z && kolor === 'j' ? 'g' : 'r', !z || t > PEK2 ? 'y' : null, null, null, null] : dobrze)
    d.pokaz(bl ? ALERT : { e: 'home', stan: 'idle' })
    if (kolor === 'r') s1(d, c, oknoSlowa(t, PEK + 0.27, KS), '#FFFFFF', { dy: -0.8 * (1 - k(t, PEK + 0.27, PEK + 0.55, OUT)) })
    const p: Partial<Ustawienia> = { ...cien(c), klucz: lerp3(LEWE, PR, k(t, 0.5, 1.7)) }
    return { kadr: c, ust: kolor === 'r' ? czerwono(p) : kolor === 'y' ? zalane(ZOLTE, p) : jasno({ ...p, podloga: t > 1.4 }) }
  }
  const zalew = (t: number, a: number) => 1080 * k(t, a, a + 0.24, Easing2)
  const g1: F = (t) => {
    if (t < PEK) return 0
    const baza = 58 * k(t, PEK, PEK + 0.12, OUT) + 26 * drga(t, PEK, 5, 6) + 0.6 * drz(t)
    const okno = z ? 0 : 820 * k(t, KS, KS + 0.42, IOQ)
    const kon = z ? brk - 0.16 : s2 - 0.34
    return Math.max(1, baza + okno) + pelna(540) * 1.9 * k(t, kon, kon + (z ? 0.5 : 0.34), IN)
  }
  const kon1 = z ? brk + 0.3 : s2 + 0.02
  war(98, { od: 0, doo: PEK, poza: p1('j') })
  war(98, ...polowy({ od: PEK, doo: PEK2 + 0.26, poza: p1('j'), g: g1, c: c1 }))
  war(99, ...polowy({ od: PEK, doo: kon1, poza: p1('r'), g: g1, c: c1, wg: (t) => zalew(t, PEK), wd: z ? () => 0 : (t) => zalew(t, PEK) }))
  if (z) war(99, ...polowy({ od: PEK2, doo: kon1, poza: p1('y'), g: g1, c: c1, wg: () => 0, wd: (t) => zalew(t, PEK2) }))
  szpara(PEK, z ? brk - 0.16 : KS, g1, c1, () => (z ? TLO : '#7A0F0B'))
  B.dz('szum', 0.2, 0.4)
  B.dz('dzwignia', ZAT, 1)
  B.dz('uderzenie', ZAT, 0.5)
  B.dz('szum', ZAT + 0.5, 0.45)
  B.dz('uderzenie', ZAM, 0.9)
  B.dz('lampka', PEK, 0.9)
  B.dz('uderzenie', PEK + 0.06, 1)
  if (z) {
    B.dz('lampka', PEK2, 0.9)
    B.dz('uderzenie', PEK2 + 0.06, 0.7)
    // ═════ 2 (ZT111). Dwie diody ═════
    const kam = (t: number) => lot(t, K1)
    B.podpis('STATUS', LED(0), T(2, 'status') - 0.04, brk - 0.24, -60, -250, { poza: naPol(kam, g1, true) })
    B.podpis('PAUSE', LED(1), T(2, 'pauza') - 0.04, brk - 0.24, 380, -210, { poza: naPol(kam, g1, true), tlo: ZOLTE })
    B.dz('szum', s2 + 0.1, 0.45)
    B.dz('dotyk', T(2, 'status'), 0.8)
    B.dz('dotyk', T(2, 'pauza'), 0.8)
  } else {
    // okno w szczelinie: dźwignia jest opuszczona, głowica wygląda na zamkniętą
    const Ko: Kl[] = [
      { t: KS - 0.1, az: 62, el: 8, d: 62, cel: [4, 17.6, 12], fov: 28 },
      { t: KS + 0.5, az: 48, el: 8, d: 46, cel: [4.6, 16.6, 14], fov: 28 },
      { t: s2, az: 38, el: 7, d: 33, cel: [5.4, 16.6, 15], fov: 28 },
      { t: s2 + 0.3, az: 36, el: 7, d: 32, cel: [5.4, 16.6, 15], fov: 28 },
    ]
    const doOkna: F = (t) => (c1(t) + 0.1 * g1(t)) / 1080 - 0.5 // środek okna jest niżej niż środek kadru
    const kam = (t: number): Kadr => ({ ...lot(t, Ko), dy: clamp01(doOkna(t)) * (1 - k(t, s2 - 0.34, s2, IN)) })
    war(90, { od: KS, doo: s2 + 0.3, poza: (d, t) => { mechanizm(d, { sciana: true }); d.barwiaca({}); const c = kam(t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } } })
    B.podpis('zamknięta', [8.8, 17.4, 18], T(1, 'zamknięta') - 0.08, s2 - 0.36, 400, -60, { poza: (_, t) => ({ kadr: kam(t), ust: jasno() }) })
    B.dz('wysun', KS + 0.12, 0.6)
    B.dz('dotyk', T(1, 'zamknięta'), 0.6)

    // ═════ 2 (ZT231). Komunikat: połowy zderzają się, ale nie domykają ═════
    const Ka: Kl[] = [
      { t: s2, az: 9, el: 1, d: 47, cel: [0, 60, 0], fov: 28, dy: 0.02 },
      { t: brk + 0.3, az: -6, el: 1, d: 52, cel: [0, 60, 0], fov: 28, dy: 0.02 },
    ]
    const ca = liniaZ(Ka, [0, 60.45, 0.4])
    const ZD = s2 + 0.16
    const ga: F = (t) => pelna(540) * 1.1 * (1 - k(t, s2 - 0.14, ZD, IN)) + (t > ZD ? 34 + 40 * Math.abs(drga(t, ZD, 2.6, 5)) + drz(t) : 34) + pelna(540) * 1.2 * k(t, brk - 0.16, brk + 0.3, IN)
    const poza: Poza = (d, t) => {
      tylkoPustka(d)
      d.plansza(0, ALERT, [0, 60, 0], [0, 0, 0], 1.15)
      return { kadr: lot(t, Ka, { dryf: 0.5 }), ust: jasno({ tlo: CZERW, podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
    }
    war(95, ...polowy({ od: s2 - 0.14, doo: brk + 0.3, poza, g: ga, c: ca }))
    szpara(ZD - 0.04, brk - 0.1, ga, ca, () => '#7A0F0B')
    B.dz('uderzenie', ZD, 1)
    B.dz('dotyk', T(2, 'komunikat') + 0.1, 0.6)
  }

  // ═════ 2b. Głowica uniesiona o kilka milimetrów: próbuje się zamknąć i odskakuje ═════
  const otw = T(2, 'otwarta')
  const pr1 = T(2, 'zamknie') + 0.12
  const pr2 = T(2, 'końca') + 0.14
  const sto = T(2, 'drukarka') + 0.02
  const R3 = sto + 1.46 // STOI widać w całości 0,9 s, dopiero potem obraz się rozsuwa
  const K2: Kl[] = [
    { t: brk - 0.2, az: 88, el: 1, d: 17, cel: [5, 13.4, 16.4], fov: 28 },
    { t: otw + 0.1, az: 80, el: 2, d: 22, cel: [5, 14.4, 15.4], fov: 28 },
    { t: pr2, az: 62, el: 5, d: 37, cel: [4.4, 15.6, 13.6], fov: 28 },
    { t: sto + 0.1, az: 46, el: 7, d: 66, cel: [2.6, 22.2, 8], fov: 28 },
    { t: R3 + 0.3, az: 42, el: 7, d: 65.4, cel: [2.6, 22.2, 8], fov: 28 },
  ]
  const uch: F = (t) => {
    const proba = (a: number) => k(t, a - 0.34, a, IN) * (1 - k(t, a + 0.02, a + 0.16, OUT))
    return 1 - 0.86 * Math.max(proba(pr1), proba(pr2)) + 0.16 * (drga(t, pr1 + 0.1, 6, 7) + drga(t, pr2 + 0.1, 6, 7))
  }
  const c2 = liniaZ(K2, [5, 12.5, 18])
  const g2: F = (t) => k(t, brk + 0.22, brk + 0.5, OUT) * Math.max(4, 64 * uch(t) + 0.5 * drz(t)) + pelna(c2(t)) * k(t, R3 - 0.2, R3 + 0.26, IN)
  const s2w = haslo({ tx: 'STOI', ref: lot(sto + 0.5, K2, { dryf: 0 }), szer: 0.6, gl: 26, maxH: 9 })
  war(
    80,
    ...polowy({
      od: brk - 0.2,
      doo: R3 + 0.28,
      g: g2,
      c: c2,
      poza: (d, t) => {
        const c = lot(t, K2)
        const ka = 0.07 * uch(t)
        mechanizm(d, { sciana: t > otw - 0.1 })
        d.czesci.sciana.position.x = -70 * (1 - k(t, otw - 0.1, otw + 0.9, OUT)) // ścianka dosuwa się z tyłu
        d.barwiaca({ kat: ka })
        d.glowica.rotation.x = -ka
        d.dzwignia.rotation.x = 0.34 * uch(t)
        s2w(d, c, oknoSlowa(t, sto + 0.04, R3 - 0.2), CZERW)
        return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
  )
  szpara(brk + 0.2, R3 - 0.1, g2, c2, () => CZERW)
  B.napis('głowica niedomknięta', otw - 0.1, sto - 0.12)
  B.dz('szum', brk + 0.04, 0.45)
  B.dz('prasa', brk + 0.3, 0.5)
  for (const p of [pr1, pr2]) {
    B.dz('dzwignia', p, 0.75)
    B.dz('prasa', p + 0.1, 0.45)
  }
  B.dz('uderzenie', sto + 0.06, 0.8)

  // ═════ 3. Pokrywa, dźwignia, głowica w górę: szczelina rośnie razem z nią ═════
  const pok = T(3, 'pokrywę')
  const pod = T(3, 'podnieś')
  const dzw = T(3, 'dźwignią')
  const uwa = T(3, 'uważaj')
  const gor = T(3, 'gorąca')
  const s4 = S(4)
  const K3: Kl[] = [
    { t: R3 - 0.2, az: z ? 30 : 22, el: 9, d: 112, cel: [1, 17, 0], fov: 28 },
    { t: Math.max(pok + 0.15, R3 + 0.24), az: z ? 44 : 36, el: 11, d: 98, cel: [2, 18.4, 2], fov: 28 },
    { t: pod, az: 58, el: 9, d: 44, cel: [4.8, 16.8, 12], fov: 28 },
    { t: dzw + 0.2, az: 64, el: 5, d: 35, cel: [4.6, 15.8, 14], fov: 28 },
    { t: gor, az: 46, el: -1, d: 26, cel: [3.4, 14.6, 15.6], fov: 28 },
    { t: s4 + 0.3, az: 26, el: -6, d: 15, cel: [2.4, 13.9, 16], fov: 30 },
  ]
  const op3: F = (t) => k(t, pod + 0.3, dzw + 0.34, IO)
  const c3 = liniaZ(K3, [4, 12.8, 18])
  const g3: F = (t) => 24 + 0.5 * drz(t) + 110 * op3(t) + 9 * drga(t, dzw + 0.34, 4, 6) + pelna(c3(t)) * k(t, s4 - 0.16, s4 + 0.34, IN)
  const p3: Poza = (d, t) => {
    const c = lot(t, K3)
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(k(t, Math.max(pok - 0.2, R3 - 0.06), pod + 0.2, IOQ))
    const o = op3(t)
    d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.04, dzw + 0.1, IO)
    d.glowica.rotation.x = -0.5 * o - 0.07 * (1 - o)
    d.etykiety({ posuw: 10.6, wystaje: 1.6, druk: 'druk', ugiecie: 0.75 })
    d.barwiaca({ kat: 0.5 * o + 0.07 * (1 - o), zm: 0.55 })
    return { kadr: c, ust: jasno({ ...cien(c) }) }
  }
  war(70, ...polowy({ od: R3 - 0.2, doo: s4 + 0.36, poza: p3, g: g3, c: c3 }))
  szpara(R3 - 0.1, s4 - 0.14, g3, c3, (t) => (t > uwa - 0.04 && t < s4 ? ZOLTE : CZERW))
  B.podpis('uwaga, gorąca', (t) => [8.2, 12.9 + 3.6 * op3(t), 17.6], uwa - 0.04, s4 - 0.3, 200, -120, { poza: naPol((t) => lot(t, K3), g3, true), tlo: ZOLTE })
  B.dz('szum', R3 + 0.04, 0.45)
  B.dz('pokrywa', pok + 0.1, 0.6)
  B.dz('dzwignia', dzw - 0.02, 0.8)
  B.dz('wysun', dzw + 0.14, 0.45)
  B.dz('syk', uwa + 0.06, 0.5)

  // ═════ 4–5. Pod głowicą, potem dźwignia do końca: jedno ujęcie ═════
  const wyj = T(4, 'wyjmij')
  const wyg = T(4, 'wygładź')
  const tas = T(4, 'taśmę')
  const s5 = S(5)
  const opu = T(5, 'opuść')
  const moc = T(5, 'mocno')
  const konc = T(5, 'końca')
  const ZAB = T(5, 'zablokować') + 0.1
  const R6 = ZAB + 1.38 // KLIK zostaje w swoim kadrze, choć lektor zaczyna już następne zdanie
  const K4: Kl[] = [
    { t: s4 - 0.16, az: 24, el: -3, d: 13, cel: [2.4, 13.6, 16.6], fov: 34 },
    { t: T(4, 'nic') + 0.1, az: 6, el: 5, d: 14.5, cel: [1.6, 13.4, 17], fov: 34 },
    { t: wyj, az: 13, el: 13, d: 18, cel: [1.4, 13.8, 17.4], fov: 34 },
    { t: wyj + 0.7, az: 7, el: 12, d: 22, cel: [1.6, 15.6, 17.6], fov: 33 },
    { t: wyg + 0.2, az: 14, el: 10, d: 24, cel: [2, 18, 17.4], fov: 32 },
    { t: s5 - 0.1, az: 30, el: 9, d: 30, cel: [3.2, 17.6, 15.6], fov: 30 },
    { t: opu + 0.1, az: 62, el: 7, d: 42, cel: [4.6, 17, 13], fov: 28 },
    { t: konc, az: 70, el: 6, d: 33, cel: [5.4, 16.2, 14.4], fov: 28 },
    { t: ZAB - 0.06, az: 66, el: 6, d: 54, cel: [3.6, 19.8, 9], fov: 28 },
    { t: ZAB + 0.1, az: 62, el: 6.5, d: 66, cel: [3, 22, 7], fov: 28 },
    { t: R6 + 0.2, az: 57, el: 6.5, d: 64.6, cel: [3, 22, 7], fov: 28 },
  ]
  // docisk do końca: najpierw głowica siada na wałku, potem dźwignia dochodzi z oporem i zaskakuje
  const op4: F = (t) => (t < opu ? 1 : t < ZAB - 0.09 ? lerp(1, 0.2, k(t, opu, moc + 0.2, IO)) - 0.1 * k(t, moc + 0.4, konc + 0.2, IO) : 0.1 * (1 - k(t, ZAB - 0.09, ZAB, IN)))
  const c4 = liniaZ(K4, [5, 12.6, 18])
  const g4: F = (t) => (t >= ZAB ? 0 : k(t, s5 - 0.1, s5 + 0.2, OUT) * Math.max(12, 170 * op4(t) + 0.45 * drz(t)))
  const s5w = haslo({ tx: 'KLIK', ref: lot(ZAB + 0.45, K4, { dryf: 0 }), szer: 0.6, gl: 26, maxH: 9 })
  war(
    60,
    ...polowy({
      od: s4 - 0.16,
      doo: R6 + 0.26,
      g: g4,
      c: c4,
      poza: (d, t) => {
        const c = lot(t, K4)
        // zatrzask wstrząsa kadrem
        const ws = 0.26 * drga(t, ZAB, 9, 9)
        const kadr = { ...c, poz: [c.poz[0], c.poz[1] + ws, c.poz[2]] as V3, cel: [c.cel[0], c.cel[1] + ws, c.cel[2]] as V3 }
        mechanizm(d, { sciana: true, wystaje: lerp(-1.9, 1.6, k(t, wyg, s5)), posuw: 10.6 + lerp(0, 3.5, k(t, wyg, s5)) })
        const o = op4(t)
        const gl = t < ZAB - 0.09 ? k(o, 0.1, 1, (v) => v) * 0.94 + 0.06 : (0.06 * o) / 0.1
        d.glowica.rotation.x = -0.5 * gl + 0.008 * drga(t, ZAB, 11, 12)
        d.dzwignia.rotation.x = 1.35 * o + 0.03 * drga(t, ZAB, 11, 10)
        // zmarszczki znikają od góry w dół, za ręcznym wygładzeniem
        const fr = lerp(-4, 32, k(t, wyg, tas + 0.5, IO))
        d.barwiaca({ kat: 0.5 * gl, zm: t < wyg ? 1 : fr > 31 ? 0 : (s, q) => 1 - k(fr - (q.L - s), 0, 4) })
        if (t < wyj + 0.75) {
          const m = pogieta(d)
          const u = k(t, wyj - 0.04, wyj + 0.62, Easing2)
          m.position.set(1.9 - 9 * u * u, 13.15 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 1.5 * u * u, 17 + 15 * u)
          m.rotation.set(0.5 * u, 0.12 - 0.9 * u, 0.7 * u)
        }
        s5w(d, kadr, oknoSlowa(t, ZAB + 0.04, R6 - 0.14), ZIEL)
        return { kadr, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
  )
  szpara(s5 - 0.1, ZAB, g4, c4, () => CZERW)
  B.podpis('pogięta etykieta', [2.7, 13.05, 19.2], T(4, 'nic') - 0.06, wyj - 0.1, 120, 230, { poza: (_, t) => ({ kadr: lot(t, K4), ust: jasno() }) })
  B.napis('taśma bez zmarszczek', tas - 0.1, s5 + 0.2)
  B.napis('do samego końca', T(5, 'do') - 0.04, ZAB - 0.26)
  B.dz('szum', s4 + 0.1, 0.5)
  B.dz('marszcz', wyj + 0.12, 0.8)
  B.dz('oderwij', wyj + 0.2, 0.4)
  B.dz('napiecie', tas + 0.2, 0.7)
  B.dz('prasa', s5 + 0.02, 0.5)
  B.dz('wysun', opu + 0.3, 0.45)
  B.dz('dzwignia', moc + 0.2, 0.6)
  B.dz('dzwignia', ZAB, 1)
  B.dz('uderzenie', ZAB, 1)

  // ═════ 6. Zielono, PAUSE, etykiety ruszają ═════
  const ZNI = z ? T(6, 'zielony') - 0.06 : T(6, 'zniknął')
  const pau = T(6, 'pauzę')
  const dru = T(6, 'drukuj')
  const s7 = S(7)
  const obe = T(7, 'obejrzyj')
  const K6: Kl[] = [
    { t: R6 - 0.2, az: -24, el: 6, d: z ? 15 : 30, cel: z ? [-9, 25, 20.5] : [-8.3, 21, 20.8], fov: 27 },
    { t: ZNI, az: -12, el: 5, d: z ? 14 : 27, cel: z ? [-9, 24.8, 20.5] : [-8.3, 20.6, 20.8], fov: 27 },
    { t: pau, az: -5, el: 5, d: z ? 17 : 38, cel: z ? [-8.6, 23.8, 20.6] : [-7, 16.8, 20.8], fov: 27 },
    { t: dru + 0.06, az: 11, el: 5, d: 102, cel: [0, 22.2, 0], fov: 28 },
    { t: s7 - 0.06, az: 4, el: 5, d: 98, cel: [0, 22.2, 0], fov: 28 },
    { t: s7 + 0.4, az: -5, el: 5, d: 86, cel: [-1, 21.4, 2], fov: 28 },
    { t: T(7, z ? 'świecą' : 'ołpen'), az: -12, el: 5, d: z ? 17 : 30, cel: z ? [-8.7, 24.6, 20.5] : [-8.2, 20.6, 20.8], fov: 27 },
    { t: obe + 0.4, az: -6, el: 4, d: z ? 16 : 28, cel: z ? [-8.7, 24.6, 20.5] : [-8.2, 20.6, 20.8], fov: 27 },
  ]
  const c6: F = liniaZ(K6, (t) => lerp3(LINIA, z ? LEDY : [-8.3, 19.45, 21.3], k(t, s7 + 0.3, T(7, z ? 'świecą' : 'ołpen'), IO)))
  const s6w = haslo({ tx: 'DRUKUJE', ref: lot(s7 - 0.4, K6, { dryf: 0 }), szer: 0.74, maxH: 15 })
  const p6 = (kolor: 'j' | 'g' | 'r' | 'y'): Poza => (d, t) => {
    const c = lot(t, K6)
    const blad = t >= s7
    const ok = t >= ZNI
    panel(d, blad ? zle : ok ? (t < pau + 0.04 ? ['g', 'y', null, null, null] : dobrze) : zle)
    d.pokaz(blad || !ok ? ALERT : { e: 'home', stan: 'idle' })
    d.wcisnij(0, wcis(t, pau))
    const p = wysun(t, dru - 0.02, s7 - 0.04, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(14, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
    if (kolor === 'g') s6w(d, c, oknoSlowa(t, dru + 0.04, s7 - 0.02), '#FFFFFF', { dy: -0.8 * (1 - k(t, dru + 0.04, dru + 0.3, OUT)) })
    const q = cien(c)
    return { kadr: c, ust: kolor === 'j' ? jasno(q) : kolor === 'g' ? zalane(ZIEL, q) : kolor === 'r' ? czerwono(q) : zalane(ZOLTE, q) }
  }
  const ZS = R6 + 0.14
  const g6: F = (t) => pelna(540) * 1.1 * (1 - k(t, R6 - 0.14, ZS, IN))
  war(65, ...polowy({ od: R6 - 0.14, doo: ZNI + 0.5, poza: p6('j'), g: g6, c: () => 540 }))
  war(66, { od: ZNI, doo: s7 + 0.3, krag: { p: LED(0), dl: 0.42 }, poza: p6('g') })
  const g7: F = (t) => 54 * k(t, s7, s7 + 0.12, OUT) + 24 * drga(t, s7, 5, 6) + 0.5 * drz(t) * k(t, s7, s7 + 0.1) + pelna(540) * 1.9 * k(t, obe - 0.2, obe + 0.32, IN)
  const zal7 = (t: number) => zalew(t, s7)
  war(67, ...polowy({ od: s7, doo: s7 + 0.3, poza: p6('g'), g: g7, c: c6 }))
  war(68, ...polowy({ od: s7, doo: obe + 0.32, poza: p6('r'), g: g7, c: c6, wg: zal7, wd: z ? () => 0 : zal7 }))
  if (z) war(68, ...polowy({ od: s7, doo: obe + 0.32, poza: p6('y'), g: g7, c: c6, wg: () => 0, wd: zal7 }))
  szpara(s7, obe - 0.18, g7, c6, () => (z ? TLO : '#7A0F0B'))
  B.podpis('PAUSE', H.GUZ(0), pau - 0.3, pau + 0.32, z ? -420 : -380, z ? 90 : -60, { poza: p6('j') })
  B.dz('uderzenie', ZS, 0.6)
  B.dz('lampka', ZNI + 0.02, 1)
  B.dz('guziki', pau, 1)
  B.dz('uderzenie', dru + 0.08, 0.8)
  B.dz('druk', dru, 0.4, { dl: s7 - dru - 0.06 })
  B.dz('lampka', s7 + 0.02, 0.9)
  B.dz('uderzenie', s7 + 0.08, 1)

  // ═════ 7–8. Zaczep na dźwigni i czujnik: dźwignia w 3D, obok schemat; obraz domyka się dopiero, gdy drukarka usłyszy „zamknięte” ═════
  const zac = T(7, 'zaczep')
  const WCZ = T(7, 'czujnik') + 0.16
  const mow = T(7, 'mówi')
  const ZMK = T(7, 'zamknięte') + 0.06
  const PKN = T(8, 'pęknięty') + 0.06
  const alb = T(8, 'albo')
  const NDZ = T(8, 'nie') + 0.04
  const nap = T(8, 'naprawa')
  const zgl = T(8, 'zgłoś')
  const K7: Kl[] = [
    { t: obe - 0.2, az: 74, el: 4, d: 30, cel: [5, 17, 15], fov: 28 },
    { t: zac + 0.3, az: 80, el: 4, d: 25, cel: [6, 17.4, 16], fov: 28 },
    { t: WCZ, az: 86, el: 3, d: 23.5, cel: [6, 17.2, 16], fov: 28 },
    { t: S(8), az: 82, el: 4, d: 25, cel: [6, 17.2, 16], fov: 28 },
    { t: alb, az: 88, el: 3, d: 23.5, cel: [6, 17.2, 16], fov: 28 },
    { t: nap + 0.3, az: 92, el: 3, d: 25, cel: [6, 17.2, 16], fov: 28 },
  ]
  // po „zamknięte” kamera podjeżdża do samego zaczepu: rysunek rośnie, dźwignia w 3D odjeżdża w lewo
  const zbl: F = (t) => k(t, ZMK + 0.35, PKN - 0.1, IO)
  const kam7 = (t: number) => wBok(lot(t, K7), -0.25 * k(t, obe + 0.1, zac + 0.2, IOQ) - 0.5 * zbl(t))
  const ukl = (t: number): Uklad => ({ x: lerp(1430, 1130, zbl(t)), y: lerp(620, 690, zbl(t)), s: lerp(66, 92, zbl(t)) })
  const c7: F = () => 700
  const otw7: F = (t) => 1 - 0.94 * k(t, T(7, 'on') - 0.1, WCZ - 0.06, IO) - 0.06 * k(t, WCZ - 0.06, WCZ, IN)
  const g7b: F = (t) => {
    const a = t < ZMK ? lerp(34, 14, k(t, WCZ - 0.08, WCZ, IN)) + 0.35 * drz(t) : t < PKN ? 0 : 40 * k(t, PKN, PKN + 0.1, OUT) + 30 * drga(t, PKN, 5, 6) + 0.4 * drz(t)
    return a + pelna(700) * k(t, nap - 0.22, nap + 0.3, IN)
  }
  war(
    50,
    ...polowy({
      od: obe - 0.2,
      doo: nap + 0.3,
      g: g7b,
      c: c7,
      poza: (d, t) => {
        samaGlowica(d, -0.22 * k(otw7(t), 0.06, 1))
        d.dzwignia.rotation.x = 1.35 * otw7(t) + 0.03 * drga(t, WCZ, 11, 10)
        const c = kam7(t)
        return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
  )
  szpara(obe + 0.1, ZMK, g7b, c7, () => CZERW)
  szpara(PKN, nap - 0.1, g7b, c7, () => CZERW)
  B.N.push({
    od: zac - 0.2,
    doo: nap + 0.3,
    poza: PUSTA,
    el: (t) => {
      const drugi = t > NDZ // druga możliwość: zaczep cały, a czujnik martwy
      const zamk = t >= ZMK && t < PKN + 0.1
      return rozciete(
        <Rysunek u={ukl(t)} q={{ otw: otw7(t), pek: drugi ? -1 : t - PKN, czuj: t > NDZ ? 0 : 1, syg: zamk ? 1 : t < ZMK ? k(t, mow - 0.1, ZMK - 0.04, (v) => v) : 0, zamk, stan: drga(t, ZMK, 3, 6) + drga(t, PKN + 0.1, 3, 6), kryc: k(t, zac - 0.2, zac + 0.06) }} />,
        g7b(t),
        c7(t)
      )
    },
  })
  const P2 = (x: number, y: number) => (t: number): [number, number] => {
    const u = ukl(t)
    return [u.x + x * u.s, u.y - y * u.s]
  }
  const plytka = (tx: string, p: (t: number) => [number, number], dx: number, dy: number, od: number, doo: number) =>
    B.N.push({
      od, doo: doo + 0.14,
      poza: PUSTA,
      el: (t) => {
        const we = k(t, od, od + 0.24, OUT)
        const [px, py] = p(t)
        const G = g7b(t)
        const prz = (y: number) => y + (y < c7(t) ? -UP * G : (1 - UP) * G)
        const [X, Y] = [px + dx, prz(py + dy)]
        const y0 = prz(py)
        return (
          <div style={{ opacity: 1 - k(t, doo, doo + 0.14, IN), fontFamily: FONT }}>
            <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
              <line x1={px} y1={y0} x2={lerp(px, X, we)} y2={lerp(y0, Y, we)} stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
              <line x1={px} y1={y0} x2={lerp(px, X, we)} y2={lerp(y0, Y, we)} stroke={TUSZ} strokeWidth={4} strokeLinecap="round" />
              <circle cx={px} cy={y0} r={9 * we} fill={TUSZ} />
            </svg>
            <div style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: k(t, od + 0.02, od + 0.12), background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
          </div>
        )
      },
    })
  // położenie haczyka, gdy dźwignia jest odchylona (obrót o 1,35 rad)
  const hak = (x: number, y: number): [number, number] => [x * Math.cos(1.35) - y * Math.sin(1.35), x * Math.sin(1.35) + y * Math.cos(1.35)]
  plytka('zaczep', P2(...hak(0.6, 3.1)), -90, -190, zac + 0.06, T(7, 'on') - 0.12)
  plytka('czujnik', P2(2.9, 1.95), 80, 130, WCZ - 0.2, ZMK + 0.5)
  plytka('zaczep pęknięty', P2(0, 2.5), -420, -190, PKN + 0.02, NDZ - 0.24)
  plytka('czujnik nie działa', P2(1.9, 4.5), -600, -60, NDZ - 0.04, nap - 0.24)
  B.dz('szum', obe + 0.06, 0.5)
  B.dz('wysun', T(7, 'on') + 0.1, 0.45)
  B.dz('dzwignia', WCZ, 0.9)
  B.dz('lampka', ZMK, 1)
  B.dz('uderzenie', ZMK + 0.02, 0.8)
  B.dz('ciecie', PKN, 0.6)
  B.dz('uderzenie', PKN + 0.06, 0.9)
  B.dz('lampka', NDZ, 0.7)

  // ═════ 8b. Naprawa: drukarka rozłożona na części składa się do planszy serwisu ═════
  const K8: Kl[] = [
    { t: nap - 0.24, az: 30, el: 12, d: 150, cel: [0, 14, 2], fov: 27 },
    { t: nap + 0.45, az: 20, el: 11, d: 144, cel: [0, 15, 2], fov: 27 },
    { t: zgl - 0.1, az: 0, el: 6, d: 80, cel: [-3, 13.4, 5], fov: 27 },
    { t: zgl + 0.5, az: -4, el: 6, d: 78, cel: [-4, 13.4, 5], fov: 27 },
  ]
  war(40, {
    od: nap - 0.24,
    poza: (d, t) => {
      panel(d, zle)
      d.pokaz(ALERT)
      rozlozNa(d, t, nap - 1.4, zgl - 0.16, 0.86)
      d.etykiety({ posuw: 10.6, wystaje: 0.4, druk: 'druk' })
      d.barwiaca({})
      const c = lot(t, K8)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.napis('naprawa w serwisie', nap + 0.36, zgl - 0.2)
  B.dz('szum', nap + 0.06, 0.5)
  B.dz('uderzenie', zgl - 0.2, 0.8)

  W.sort((a, b) => a.z - b.z).forEach((x) => B.ujecie(x.u))
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: z ? LED(0) : H.EKR })
  return q
}
const Easing2 = (x: number) => x * x * (3 - 2 * x)

export const Zt231HeadOpen = utworzFilm('ZT231', film)
export const Zt111GlowicaOtwarta = utworzFilm('ZT111', film)
