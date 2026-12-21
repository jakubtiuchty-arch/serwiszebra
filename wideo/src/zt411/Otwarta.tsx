import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import type { StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, GL_OS, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { NAW_KAT, ZIEL, ZOLTE, cien, haslo, odlec, oknoSlowa, panel, przesunTasme, rozlozNa, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, zamknij, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'

// „Head Open” na ZT411 i ZT421 (port filmu ZT231): głowica nie jest zamknięta.
// Motyw: szczelina. Dopóki głowica jest otwarta, obraz jest rozcięty wzdłuż linii, na której głowica spotyka się z wałkiem.
// Przez tę szczelinę wchodzi kolor błędu i każda następna scena; obraz zatrzaskuje się razem z dźwignią (szara, z żółtym uchwytem, po prawej stronie głowicy).
// ZT421 różni się tylko szerokością (H.W = 6,7 cm więcej z prawej): kadry ogólne odsuwają się o F, zbliżenia dźwigni przesuwają się o W.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Head Open', l: ['Printhead is open.', 'Close the printhead.'], kol: 'r' }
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
/** zmięta etykieta leżąca na wałku pod głowicą (szerokość jak podkład danej wersji); początek układu na jej środku */
const pogieta = (d: Drukarka) => {
  let m = ETYK.get(d)
  if (!m) {
    const g = new THREE.PlaneGeometry(d.SZ * 0.92, 4.2, 60, 36)
    let z = 41
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    const fa = Array.from({ length: 7 }, (_, i) => ({ a: los() * Math.PI, f: 0.2 + 0.15 * i, p: los(), h: 0.42 / (1 + 0.75 * i) }))
    const P = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) {
      const [x, y] = [P.getX(i), P.getY(i)]
      let h = 0
      for (const q of fa) h += q.h * Math.abs(((((x * Math.cos(q.a) + y * Math.sin(q.a)) * q.f + q.p) % 1) + 1) % 1 * 2 - 1)
      P.setXYZ(i, x * 0.93 + 0.1 * Math.sin(y * 2.1), y * 0.9 + 0.1 * Math.sin(x * 1.7), h - 0.5 + 0.01 * x * x * Math.sin(y))
    }
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    // nadruk: kod kreskowy i kilka wierszy (model nie udostępnia tekstur etykiet)
    const kp = document.createElement('canvas')
    kp.width = 512
    kp.height = 384
    const c = kp.getContext('2d')!
    c.fillStyle = '#F7F5EF'
    c.fillRect(0, 0, 512, 384)
    c.fillStyle = '#1A1A1A'
    let x = 60
    while (x < 452) {
      const w = 3 + Math.floor(los() * 3) * 3
      c.fillRect(x, 60, w, 150)
      x += w + 3 + Math.floor(los() * 3) * 3
    }
    for (const [y, w] of [[250, 300], [290, 380], [330, 220]]) c.fillRect(60, y, w, 18)
    const tx = new THREE.CanvasTexture(kp)
    tx.colorSpace = THREE.SRGBColorSpace
    m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide, flatShading: true }))
    m.castShadow = m.receiveShadow = true
    d.g.add(m)
    ETYK.set(d, m)
    const s = m
    d.poZeruj.push(() => (s.visible = false))
  }
  m.visible = true
  return m
}

// ───────────────────────── schemat czujnika ─────────────────────────

type Schemat = {
  /** droga sygnału od czujnika do ekranu 0..1 (zatrzymuje się w połowie: drukarka go nie dostaje) */
  syg: number
  /** przerwa w drodze sygnału (krzyżyk) 0..1 */
  stop: number
  /** krzyżyk na czujniku 0..1 */
  zly: number
  /** drganie ekranu z komunikatem */
  stan: number
  kryc: number
}
type Uklad = { x: number; y: number; s: number }
/** Schemat bez wymyślonych części: czujnik głowicy wysyła drukarce „zamknięte”, ale sygnał nie dochodzi i ekran dalej pokazuje „Head Open”. */
const Rysunek: React.FC<{ q: Schemat; u: Uklad }> = ({ q, u }) => {
  const s = u.s / 100
  const X = (v: number) => u.x + v * s
  const Y = (v: number) => u.y + v * s
  const D = `M${X(90)} ${Y(0)}H${X(330)}V${Y(-150)}H${X(400)}`
  const pol = 0.5
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: q.kryc, fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* droga sygnału: zielony „zamknięte” urywa się w połowie */}
          <path d={D} fill="none" stroke={TUSZ} strokeOpacity={0.22} strokeWidth={10 * s} />
          <path d={D} pathLength={1} fill="none" stroke={ZIEL} strokeWidth={10 * s} strokeDasharray={`${Math.min(q.syg, pol)} 2`} opacity={q.syg > 0.005 ? 1 : 0} />
          {q.stop > 0.01 && (
            <g transform={`translate(${X(270)} ${Y(0)}) scale(${q.stop})`}>
              <path d={`M${-34 * s} ${-34 * s}L${34 * s} ${34 * s}M${34 * s} ${-34 * s}L${-34 * s} ${34 * s}`} stroke="#FFFFFF" strokeWidth={30 * s} fill="none" />
              <path d={`M${-34 * s} ${-34 * s}L${34 * s} ${34 * s}M${34 * s} ${-34 * s}L${-34 * s} ${34 * s}`} stroke={CZERW} strokeWidth={18 * s} fill="none" />
            </g>
          )}
          {/* czujnik: prosta skrzynka z wiązką */}
          <rect x={X(-90)} y={Y(-70)} width={180 * s} height={140 * s} rx={22 * s} fill={q.zly > 0.5 ? '#AEB8BF' : '#FFFFFF'} stroke={TUSZ} strokeWidth={9 * s} />
          <circle cx={X(-30)} cy={Y(0)} r={16 * s} fill={q.zly > 0.5 ? TUSZ : ZIEL} />
          {[30, 52, 74].map((r) => (
            <path key={r} d={`M${X(-30 + r * 0.7)} ${Y(-r * 0.7)}A${r * s} ${r * s} 0 0 1 ${X(-30 + r * 0.7)} ${Y(r * 0.7)}`} fill="none" stroke={TUSZ} strokeWidth={8 * s} opacity={q.zly > 0.5 ? 0.3 : 1} />
          ))}
          {q.zly > 0.01 && (
            <g transform={`translate(${X(0)} ${Y(0)}) scale(${q.zly})`}>
              <path d={`M${-52 * s} ${-52 * s}L${52 * s} ${52 * s}M${52 * s} ${-52 * s}L${-52 * s} ${52 * s}`} stroke={CZERW} strokeWidth={24 * s} fill="none" />
            </g>
          )}
        </g>
      </svg>
      {/* ekran drukarki: dalej „Head Open” */}
      <div
        style={{
          position: 'absolute',
          left: X(400),
          top: Y(-150),
          transform: `translate(0,-50%) rotate(${(2.5 * q.stan).toFixed(2)}deg)`,
          width: 280 * s,
          height: 360 * s,
          borderRadius: 26 * s,
          background: '#16181B',
          padding: 14 * s,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ width: '100%', height: '100%', borderRadius: 12 * s, background: CZERW, color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 * s }}>
          <div style={{ fontSize: 40 * s, fontWeight: 760, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>Head Open</div>
          <div style={{ fontSize: 22 * s, fontWeight: 600, textAlign: 'center', lineHeight: 1.2 }}>
            Printhead is open.
            <br />
            Close the printhead.
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: X(470), top: Y(42), fontSize: 40 * s, fontWeight: 650, color: TUSZ }}>schemat</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

/** mechanizm bez obudowy: przez szparę pod głowicą widać światło */
const mechanizm = (d: Drukarka, o: { sciana?: boolean; posuw?: number; wystaje?: number } = {}) => {
  const { sciana = false, posuw = 10.6, wystaje = 1.6 } = o
  d.obudowa(false)
  d.czesci.sciana.visible = sciana
  d.etykiety({ posuw, wystaje, druk: 'druk', ugiecie: 0.75, od: -9 })
  d.rolka.visible = d.wieszak.visible = false
}
/** punkt przyczepiony do głowicy uniesionej o kąt kat (rad, jak w d.podnies: 0,16 = otwarta) */
const naGl = (p: V3, kat: number): V3 => {
  const dy = p[1] - GL_OS[1]
  const dz = p[2] - GL_OS[0]
  const a = -kat
  return [p[0], GL_OS[1] + dy * Math.cos(a) - dz * Math.sin(a), GL_OS[0] + dy * Math.sin(a) + dz * Math.cos(a)]
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  const F = H.z421 ? 1.12 : 1
  /** środek wałka w poprzek; tu głowica dociska etykietę */
  const XL = 4.2 + W / 2
  /** linia między głowicą a wałkiem (przód paska grzejnego): przez ten punkt biegnie pęknięcie */
  const LINIA: V3 = [XL, 16.95, 20.5]
  /** dźwignia: szary korpus z żółtym uchwytem, po prawej stronie głowicy */
  const DZW: V3 = [11 + W, 20.9, 19.9]
  const EK: V3 = [EKR.x, EKR.y, EKR_Z]
  // kolejność warstw: wyższe z leży na wierzchu
  const WR: { z: number; u: Ujecie }[] = []
  const war = (zz: number, ...u: Ujecie[]) => u.forEach((x) => WR.push({ z: zz, u: x }))
  /** wysokość pęknięcia na ekranie: idzie za punktem p w kadrze K */
  const liniaZ = (K: Kl[], p: V3 | ((t: number) => V3) = LINIA, o: { dryf?: number } = {}): F => (t) => Math.max(150, Math.min(960, naEkran(lot(t, K, o), typeof p === 'function' ? p(t) : p)[1]))
  /** wypełnienie szczeliny kolorem; pod górnym brzegiem cień */
  const szpara = (od: number, doo: number, g: F, c: F, kolor: (t: number) => string | null) =>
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
            {a && <div style={{ position: 'absolute', left: 0, width: 1920, top: y - 0.5, height: G + 1, background: a }} />}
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

  // ═════ 1. Szpara między głowicą a wałkiem, dźwignia zatrzaskuje, obudowa się składa; obraz pęka ═════
  const ZAT = 1.02
  const ZAM = T(1, 'pokazuje') - 0.12
  const PEK = T(1, 'head') - 0.14
  const s2 = S(2)
  const brk = T(2, 'głowica') // w tej chwili widać głowicę z boku
  const K1: Kl[] = [
    { t: 0, az: -7, el: 1.5, d: 12, cel: [XL - 2.4, 17.5, 19.6], fov: 34 },
    { t: 0.55, az: 2, el: 2, d: 14, cel: [XL - 1.8, 17.7, 19.6], fov: 34 },
    { t: ZAT, az: 24, el: 5, d: 23, cel: [XL - 0.4, 19, 18], fov: 32 },
    { t: ZAT + 0.2, az: 27, el: 5.5, d: 27, cel: [XL - 0.4, 19.6, 17], fov: 31 },
    { t: ZAM, az: -14, el: 5, d: 108 * F, cel: [W / 2, 21.5, 1], fov: 28 },
    { t: PEK + 0.1, az: -9, el: 5, d: 118 * F, cel: [W / 2, 25, 0], fov: 28 },
    { t: T(1, 'głowica') + 0.1, az: -2, el: 5, d: 115 * F, cel: [W / 2, 25, 0], fov: 28 },
    { t: s2, az: 4, el: 5, d: 106 * F, cel: [W / 2, 25, 0], fov: 28 },
  ]
  const c1 = liniaZ(K1)
  const s1 = haslo({ tx: 'HEAD OPEN', ref: lot(PEK + 0.6, K1, { dryf: 0 }), szer: 0.8, maxH: 15 })
  const KS = T(1, 'głowica') - 0.02 // słowo schodzi, zanim obraz się rozsunie
  const p1 = (kolor: 'j' | 'r'): Poza => (d, t) => {
    const c = lot(t, K1)
    const we = k(t, ZAT + 0.06, ZAM + 0.04, (v) => v)
    odlec(d, 1 - we)
    if (we <= 0) d.czesci.sciana.visible = true
    zamknij(d, t, 0.16, ZAT, NAW_KAT)
    d.etykiety({ posuw: 10.6, wystaje: 1.2, druk: 'druk', ugiecie: 0.8, od: we < 1 ? -9 : undefined })
    // na początku bez taśmy: widać światło w szparze; rolka i taśma wjeżdżają z prawej, spoza kadru
    if (we <= 0.2) d.rolka.visible = d.wieszak.visible = false
    const zR = 70 * (1 - k(we, 0.2, 0.86, OUT))
    d.rolka.position.x += zR
    d.wieszak.position.x += zR
    d.barwiaca(we > 0.3 ? {} : null)
    if (we > 0.3) przesunTasme(d, 64 * (1 - k(we, 0.3, 0.98, OUT)))
    const bl = t > PEK
    panel(d, bl ? zle : dobrze)
    d.pokaz(bl ? ALERT : { e: 'home', stan: 'idle' })
    if (kolor === 'r') s1(d, c, oknoSlowa(t, PEK + 0.27, KS), '#FFFFFF', { dy: -0.8 * (1 - k(t, PEK + 0.27, PEK + 0.55, OUT)) })
    const p: Partial<Ustawienia> = { ...cien(c), klucz: lerp3(LEWE, PR, k(t, 0.5, 1.7)) }
    return { kadr: c, ust: kolor === 'r' ? czerwono(p) : jasno({ ...p, podloga: t > 1.4 }) }
  }
  const zalew = (t: number, a: number) => 1080 * k(t, a, a + 0.24, Easing2)
  const g1: F = (t) => {
    if (t < PEK) return 0
    const baza = 58 * k(t, PEK, PEK + 0.12, OUT) + 26 * drga(t, PEK, 5, 6) + 0.6 * drz(t)
    const okno = 820 * k(t, KS, KS + 0.42, IOQ)
    const kon = s2 - 0.34
    return Math.max(1, baza + okno) + pelna(540) * 1.9 * k(t, kon, kon + 0.34, IN)
  }
  const kon1 = s2 + 0.02
  war(98, { od: 0, doo: PEK, poza: p1('j') })
  war(98, ...polowy({ od: PEK, doo: PEK + 0.26, poza: p1('j'), g: g1, c: c1 }))
  war(99, ...polowy({ od: PEK, doo: kon1, poza: p1('r'), g: g1, c: c1, wg: (t) => zalew(t, PEK), wd: (t) => zalew(t, PEK) }))
  szpara(PEK, KS, g1, c1, () => '#7A0F0B')
  B.dz('szum', 0.2, 0.4)
  B.dz('dzwignia', ZAT, 1)
  B.dz('uderzenie', ZAT, 0.5)
  B.dz('szum', ZAT + 0.5, 0.45)
  B.dz('uderzenie', ZAM, 0.9)
  B.dz('lampka', PEK, 0.9)
  B.dz('uderzenie', PEK + 0.06, 1)

  // okno w szczelinie: dźwignia jest opuszczona, głowica wygląda na zamkniętą
  const Ko: Kl[] = [
    { t: KS - 0.1, az: 58, el: 8, d: 62 * F, cel: [5 + W, 20, 12], fov: 28 },
    { t: KS + 0.5, az: 48, el: 8, d: 46, cel: [6 + W, 19.5, 14], fov: 28 },
    { t: s2, az: 40, el: 7, d: 34, cel: [7 + W, 19, 16], fov: 28 },
    { t: s2 + 0.3, az: 38, el: 7, d: 33, cel: [7 + W, 19, 16], fov: 28 },
  ]
  const doOkna: F = (t) => (c1(t) + 0.1 * g1(t)) / 1080 - 0.5 // środek okna jest niżej niż środek kadru
  const kamO = (t: number): Kadr => ({ ...lot(t, Ko), dy: clamp01(doOkna(t)) * (1 - k(t, s2 - 0.34, s2, IN)) })
  war(90, { od: KS, doo: s2 + 0.3, poza: (d, t) => { mechanizm(d, { sciana: true }); d.barwiaca({}); const c = kamO(t); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } } })
  B.podpis('zamknięta', [8.4 + W, 18.6, 21], T(1, 'zamknięta') - 0.08, s2 - 0.2, 400, -60, { poza: (_, t) => ({ kadr: kamO(t), ust: jasno() }) })
  B.dz('wysun', KS + 0.12, 0.6)
  B.dz('dotyk', T(1, 'zamknięta'), 0.6)

  // ═════ 2. Komunikat: połowy zderzają się, ale nie domykają ═════
  const Ka: Kl[] = [
    { t: s2, az: 9, el: 1, d: 47, cel: [0, 60, 0], fov: 28, dy: 0.02 },
    { t: brk + 0.3, az: -6, el: 1, d: 52, cel: [0, 60, 0], fov: 28, dy: 0.02 },
  ]
  const ca = liniaZ(Ka, [0, 60.45, 0.4])
  const ZD = s2 + 0.16
  const ga: F = (t) => pelna(540) * 1.1 * (1 - k(t, s2 - 0.14, ZD, IN)) + (t > ZD ? 34 + 40 * Math.abs(drga(t, ZD, 2.6, 5)) + drz(t) : 34) + pelna(540) * 1.2 * k(t, brk - 0.16, brk + 0.3, IN)
  const pozaA: Poza = (d, t) => {
    tylkoPustka(d)
    d.plansza(0, ALERT, [0, 60, 0], [0, 0, 0], 1.15)
    return { kadr: lot(t, Ka, { dryf: 0.5 }), ust: jasno({ tlo: CZERW, podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
  }
  war(95, ...polowy({ od: s2 - 0.14, doo: brk + 0.3, poza: pozaA, g: ga, c: ca }))
  szpara(ZD - 0.04, brk - 0.1, ga, ca, () => '#7A0F0B')
  B.dz('uderzenie', ZD, 1)
  B.dz('dotyk', T(2, 'komunikat') + 0.1, 0.6)

  // ═════ 2b. Głowica uniesiona o kilka milimetrów: próbuje się zamknąć i odskakuje ═════
  const otw = T(2, 'otwarta')
  const pr1 = T(2, 'zamknie') + 0.12
  const pr2 = T(2, 'końca') + 0.14
  const sto = T(2, 'drukarka') + 0.02
  const R3 = sto + 1.46 // STOI widać w całości 0,9 s, dopiero potem obraz się rozsuwa
  const K2: Kl[] = [
    { t: brk - 0.2, az: 52, el: 1, d: 17, cel: [XL + 2, 17.6, 19.6], fov: 28 },
    { t: otw + 0.1, az: 46, el: 2, d: 22, cel: [XL + 2, 18, 19.2], fov: 28 },
    { t: pr2, az: 40, el: 5, d: 37, cel: [XL + 2, 19.5, 17], fov: 28 },
    { t: sto + 0.1, az: 38, el: 7, d: 72 * F, cel: [2 + W, 22.5, 8], fov: 28 },
    { t: R3 + 0.3, az: 36, el: 7, d: 71 * F, cel: [2 + W, 22.5, 8], fov: 28 },
  ]
  /** 1 = głowica uniesiona o kilka milimetrów, 0,14 = prawie przy wałku */
  const uch: F = (t) => {
    const proba = (a: number) => k(t, a - 0.34, a, IN) * (1 - k(t, a + 0.02, a + 0.16, OUT))
    return 1 - 0.86 * Math.max(proba(pr1), proba(pr2)) + 0.16 * (drga(t, pr1 + 0.1, 6, 7) + drga(t, pr2 + 0.1, 6, 7))
  }
  const UCH = 0.06
  const c2 = liniaZ(K2, [XL + 2, 16.95, 20.5])
  const g2: F = (t) => k(t, brk + 0.22, brk + 0.5, OUT) * Math.max(4, 64 * uch(t) + 0.5 * drz(t)) + pelna(c2(t)) * k(t, R3 - 0.2, R3 + 0.26, IN)
  const s2w = haslo({ tx: 'STOI', ref: lot(sto + 0.5, K2, { dryf: 0 }), szer: 0.6, gl: 30, maxH: 11 })
  war(
    80,
    ...polowy({
      od: brk - 0.2,
      doo: R3 + 0.28,
      g: g2,
      c: c2,
      poza: (d, t) => {
        const c = lot(t, K2)
        const ka = UCH * uch(t)
        mechanizm(d, { sciana: t > otw - 0.1 })
        d.czesci.sciana.position.x = -70 * (1 - k(t, otw - 0.1, otw + 0.9, OUT)) // ścianka dosuwa się z boku
        d.barwiaca({ kat: ka })
        d.glowica.rotation.x = -ka
        d.dzwignia.rotation.x = 0.36 * uch(t)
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
    { t: R3 - 0.2, az: 22, el: 9, d: 118 * F, cel: [1 + W / 2, 19.5, 0], fov: 28 },
    { t: Math.max(pok + 0.15, R3 + 0.24), az: 34, el: 11, d: 100 * F, cel: [2 + W / 2, 21, 2], fov: 28 },
    { t: pod, az: 50, el: 10, d: 48 * F, cel: [6 + W, 20.5, 13], fov: 28 },
    { t: dzw + 0.2, az: 56, el: 7, d: 36, cel: [7.5 + W, 20.5, 16], fov: 28 },
    { t: gor, az: 38, el: 1, d: 27, cel: [XL + 1.5, 18.2, 18], fov: 28 },
    { t: s4 + 0.3, az: 22, el: -3, d: 16, cel: [XL, 17.6, 18.8], fov: 30 },
  ]
  const op3: F = (t) => k(t, pod + 0.3, dzw + 0.34, IO)
  const kat3 = (t: number) => NAW_KAT * op3(t) + UCH * (1 - op3(t))
  const c3 = liniaZ(K3, [XL + 1, 16.95, 20.5])
  const g3: F = (t) => 24 + 0.5 * drz(t) + 110 * op3(t) + 9 * drga(t, dzw + 0.34, 4, 6) + pelna(c3(t)) * k(t, s4 - 0.16, s4 + 0.34, IN)
  const p3: Poza = (d, t) => {
    const c = lot(t, K3)
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(k(t, Math.max(pok - 0.2, R3 - 0.06), pod + 0.2, IOQ))
    d.dzwignia.rotation.x = 0.36 + (1.15 - 0.36) * k(t, pod + 0.04, dzw + 0.1, IO)
    d.glowica.rotation.x = -kat3(t)
    d.etykiety({ posuw: 10.6, wystaje: 1.6, druk: 'druk', ugiecie: 0.75 })
    d.barwiaca({ kat: kat3(t), zm: 0.55 })
    return { kadr: c, ust: jasno({ ...cien(c) }) }
  }
  war(70, ...polowy({ od: R3 - 0.2, doo: s4 + 0.36, poza: p3, g: g3, c: c3 }))
  szpara(R3 - 0.1, s4 - 0.14, g3, c3, (t) => (t > uwa - 0.04 && t < s4 ? ZOLTE : CZERW))
  B.podpis('uwaga, gorąca', (t) => naGl([7.6 + W, 17.6, 20.6], kat3(t)), uwa - 0.04, s4 - 0.3, 200, -120, { poza: naPol((t) => lot(t, K3), g3, true), tlo: ZOLTE })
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
  const ETC: V3 = [ET_X + (H.z421 ? 10.6 : 5.6) / 2, 17.3, 19.1] // środek pogiętej etykiety
  const K4: Kl[] = [
    { t: s4 - 0.16, az: 22, el: -2, d: 14, cel: [XL - 0.5, 17.6, 19.2], fov: 34 },
    { t: T(4, 'nic') + 0.1, az: 6, el: 5, d: 15, cel: [XL - 1, 17.5, 19.4], fov: 34 },
    { t: wyj, az: 12, el: 13, d: 18, cel: [XL - 1, 17.8, 19.4], fov: 34 },
    { t: wyj + 0.7, az: 7, el: 12, d: 22, cel: [XL - 0.6, 19.2, 19], fov: 33 },
    { t: wyg + 0.2, az: 14, el: 10, d: 26, cel: [XL, 21.5, 17], fov: 32 },
    { t: s5 - 0.1, az: 28, el: 9, d: 32, cel: [XL + 1, 21.5, 15.5], fov: 30 },
    { t: opu + 0.1, az: 52, el: 8, d: 40, cel: [6 + W, 20.5, 15], fov: 28 },
    { t: konc, az: 58, el: 7, d: 32, cel: [7.5 + W, 20.5, 16.5], fov: 28 },
    { t: ZAB - 0.06, az: 56, el: 7, d: 56 * F, cel: [4 + W, 22, 10], fov: 28 },
    { t: ZAB + 0.1, az: 52, el: 7, d: 70 * F, cel: [3 + W, 23, 7], fov: 28 },
    { t: R6 + 0.2, az: 48, el: 7, d: 69 * F, cel: [3 + W, 23, 7], fov: 28 },
  ]
  // docisk do końca: najpierw głowica siada na wałku, potem dźwignia dochodzi z oporem i zaskakuje
  const op4: F = (t) => (t < opu ? 1 : t < ZAB - 0.09 ? lerp(1, 0.2, k(t, opu, moc + 0.2, IO)) - 0.1 * k(t, moc + 0.4, konc + 0.2, IO) : 0.1 * (1 - k(t, ZAB - 0.09, ZAB, IN)))
  const c4 = liniaZ(K4, [XL + 1, 16.95, 20.5])
  const g4: F = (t) => (t >= ZAB ? 0 : k(t, s5 - 0.1, s5 + 0.2, OUT) * Math.max(12, 170 * op4(t) + 0.45 * drz(t)))
  const s5w = haslo({ tx: 'KLIK', ref: lot(ZAB + 0.45, K4, { dryf: 0 }), szer: 0.6, gl: 30, maxH: 11 })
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
        d.glowica.rotation.x = -NAW_KAT * gl + 0.006 * drga(t, ZAB, 11, 12)
        d.dzwignia.rotation.x = 1.15 * o + 0.03 * drga(t, ZAB, 11, 10)
        // zmarszczki znikają od góry w dół, za ręcznym wygładzeniem
        const fr = lerp(-4, 32, k(t, wyg, tas + 0.5, IO))
        d.barwiaca({ kat: NAW_KAT * gl, zm: t < wyg ? 1 : fr > 31 ? 0 : (s, q) => 1 - k(fr - (q.L - s), 0, 4) })
        if (t < wyj + 0.75) {
          const m = pogieta(d)
          const u = k(t, wyj - 0.04, wyj + 0.62, Easing2)
          m.position.set(ETC[0] - 9 * u * u, ETC[1] + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 1.5 * u * u, ETC[2] + 15 * u)
          m.rotation.set(0.5 * u, 0.12 - 0.9 * u, 0.7 * u)
        }
        s5w(d, kadr, oknoSlowa(t, ZAB + 0.04, R6 - 0.14), ZIEL)
        return { kadr, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
  )
  szpara(s5 - 0.1, ZAB, g4, c4, () => CZERW)
  B.podpis('pogięta etykieta', [ETC[0], ETC[1], ETC[2] + 0.4], T(4, 'nic') - 0.06, wyj - 0.1, 120, 230, { poza: (_, t) => ({ kadr: lot(t, K4), ust: jasno() }) })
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
  const ZNI = T(6, 'zniknął')
  const pau = T(6, 'pauzę')
  const dru = T(6, 'drukuj')
  const s7 = S(7)
  const zni = T(7, 'znika')
  const OBE = T(7, 'drukarka') - 0.15 // tu obraz rozsuwa się na schemat
  const K6: Kl[] = [
    { t: R6 - 0.2, az: -22, el: 6, d: 40, cel: [EKR.x + 0.4, 24.5, EKR_Z], fov: 27 },
    { t: ZNI, az: -12, el: 5, d: 37, cel: [EKR.x + 0.4, 24.3, EKR_Z], fov: 27 },
    { t: pau, az: -5, el: 5, d: 46, cel: [EKR.x + 1.2, 20.5, EKR_Z + 1], fov: 27 },
    { t: dru + 0.06, az: 11, el: 5, d: 118 * F, cel: [W / 2, 24.5, 0], fov: 28 },
    { t: s7 - 0.06, az: 4, el: 5, d: 114 * F, cel: [W / 2, 24.5, 0], fov: 28 },
    { t: s7 + 0.4, az: -5, el: 5, d: 100 * F, cel: [-1 + W / 2, 23.5, 2], fov: 28 },
    { t: zni, az: -12, el: 5, d: 36, cel: [EKR.x + 0.4, 23.5, EKR_Z], fov: 27 },
    { t: OBE + 0.4, az: -6, el: 4, d: 34, cel: [EKR.x + 0.4, 23.5, EKR_Z], fov: 27 },
  ]
  const c6: F = liniaZ(K6, (t) => lerp3(LINIA, EK, k(t, s7 + 0.3, zni, IO)))
  const s6w = haslo({ tx: 'DRUKUJE', ref: lot(s7 - 0.4, K6, { dryf: 0 }), szer: 0.74, maxH: 15 })
  const p6 = (kolor: 'j' | 'g' | 'r'): Poza => (d, t) => {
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
    return { kadr: c, ust: kolor === 'j' ? jasno(q) : kolor === 'g' ? zalane(ZIEL, q) : czerwono(q) }
  }
  const ZS = R6 + 0.14
  const g6: F = (t) => pelna(540) * 1.1 * (1 - k(t, R6 - 0.14, ZS, IN))
  war(65, ...polowy({ od: R6 - 0.14, doo: ZNI + 0.5, poza: p6('j'), g: g6, c: () => 540 }))
  war(66, { od: ZNI, doo: s7 + 0.3, krag: { p: LED(0), dl: 0.42 }, poza: p6('g') })
  const g7: F = (t) => 54 * k(t, s7, s7 + 0.12, OUT) + 24 * drga(t, s7, 5, 6) + 0.5 * drz(t) * k(t, s7, s7 + 0.1) + pelna(540) * 1.9 * k(t, OBE - 0.2, OBE + 0.32, IN)
  const zal7 = (t: number) => zalew(t, s7)
  war(67, ...polowy({ od: s7, doo: s7 + 0.3, poza: p6('g'), g: g7, c: c6 }))
  war(68, ...polowy({ od: s7, doo: OBE + 0.32, poza: p6('r'), g: g7, c: c6, wg: zal7, wd: zal7 }))
  szpara(s7, OBE - 0.18, g7, c6, () => '#7A0F0B')
  B.podpis('PAUSE', H.GUZ(0), pau - 0.3, pau + 0.32, -380, -60, { poza: p6('j') })
  B.dz('uderzenie', ZS, 0.6)
  B.dz('lampka', ZNI + 0.02, 1)
  B.dz('guziki', pau, 1)
  B.dz('uderzenie', dru + 0.08, 0.8)
  B.dz('druk', dru, 0.4, { dl: s7 - dru - 0.06 })
  B.dz('lampka', s7 + 0.02, 0.9)
  B.dz('uderzenie', s7 + 0.08, 1)

  // ═════ 7. Głowica zamknięta, a ekran dalej „Head Open”: zamek (dźwignia) albo czujnik ═════
  const ZMK = T(7, 'zamkniętej') - 0.2 // dźwignia w dół, głowica na wałku
  const glw = T(7, 'głowicy')
  const zam = T(7, 'zamek')
  const czu = T(7, 'czujnik')
  const nap = T(8, 'naprawa')
  const zgl = T(8, 'zgłoś')
  const K7: Kl[] = [
    { t: OBE - 0.2, az: 30, el: 12, d: 54 * F, cel: [5 + W, 19.8, 16], fov: 28 },
    { t: ZMK, az: 36, el: 10, d: 46 * F, cel: [6 + W, 19.5, 17], fov: 28 },
    { t: zam - 0.1, az: 40, el: 10, d: 44 * F, cel: [6.5 + W, 19.6, 17.4], fov: 28 },
    { t: zam + 0.4, az: 46, el: 9, d: 36 * F, cel: [9 + W, 20.3, 18.4], fov: 28 },
    { t: czu, az: 44, el: 9, d: 38 * F, cel: [8.6 + W, 20.1, 18.2], fov: 28 },
    { t: nap + 0.3, az: 40, el: 9, d: 42 * F, cel: [7.6 + W, 19.9, 17.8], fov: 28 },
  ]
  const kam7 = (t: number) => wBok(lot(t, K7), -0.2)
  const ukl = (t: number): Uklad => ({ x: lerp(1170, 1150, k(t, OBE, czu)), y: lerp(480, 500, k(t, OBE, czu)), s: 100 })
  const c7: F = liniaZ(K7, [XL, 16.95, 20.5])
  /** dźwignia: 1 = uniesiona, 0 = opuszczona; przy „zamek” podskakuje (zamek nie trzyma) */
  const otw7: F = (t) => 1 - k(t, ZMK - 0.5, ZMK - 0.06, IO) + 0.12 * Math.max(0, drga(t, zam + 0.06, 3, 4))
  const g7b: F = (t) => lerp(40, 30, k(t, ZMK - 0.06, ZMK, IN)) + 14 * Math.abs(drga(t, glw, 3, 5)) + 0.35 * drz(t) + pelna(c7(t)) * k(t, nap - 0.22, nap + 0.3, IN)
  war(
    50,
    ...polowy({
      od: OBE - 0.2,
      doo: nap + 0.3,
      g: g7b,
      c: c7,
      poza: (d, t) => {
        mechanizm(d)
        // sama głowica z dźwignią: taśma barwiąca i trzpienie nie biorą udziału w tej scenie
        d.trzpienie.visible = false
        const o = clamp01(otw7(t))
        d.glowica.rotation.x = -NAW_KAT * k(o, 0.06, 1, (v) => v)
        d.dzwignia.rotation.x = 1.15 * otw7(t) + 0.03 * drga(t, ZMK, 11, 10)
        const c = kam7(t)
        return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
      },
    })
  )
  szpara(OBE + 0.1, nap - 0.1, g7b, c7, () => CZERW)
  B.N.push({
    od: OBE - 0.1,
    doo: nap + 0.3,
    poza: PUSTA,
    el: (t) =>
      rozciete(
        <Rysunek u={ukl(t)} q={{ syg: k(t, ZMK + 0.1, glw - 0.05, (v) => v), stop: k(t, glw - 0.12, glw + 0.1, OUT), zly: k(t, czu - 0.02, czu + 0.2, OUT), stan: drga(t, glw, 3, 6) + drga(t, czu + 0.1, 3, 6), kryc: k(t, OBE + 0.05, OBE + 0.3) }} />,
        g7b(t),
        c7(t)
      ),
  })
  B.podpis('zamknięta', [5.6 + W, 18.6, 21], T(7, 'zamkniętej') - 0.04, zam - 0.3, -60, -230, { poza: naPol(kam7, g7b, true) })
  B.podpis('zamek', DZW, zam - 0.04, nap - 0.3, -230, -290, { poza: naPol(kam7, g7b, true), tlo: ZOLTE })
  const plytka = (tx: string, px: (t: number) => [number, number], dx: number, dy: number, od: number, doo: number) =>
    B.N.push({
      od, doo: doo + 0.14,
      poza: PUSTA,
      el: (t) => {
        const we = k(t, od, od + 0.24, OUT)
        const [x0, y0p] = px(t)
        const G = g7b(t)
        const prz = (y: number) => y + (y < c7(t) ? -UP * G : (1 - UP) * G)
        const [X, Y] = [x0 + dx, prz(y0p + dy)]
        const y0 = prz(y0p)
        return (
          <div style={{ opacity: 1 - k(t, doo, doo + 0.14, IN), fontFamily: FONT }}>
            <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
              <line x1={x0} y1={y0} x2={lerp(x0, X, we)} y2={lerp(y0, Y, we)} stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
              <line x1={x0} y1={y0} x2={lerp(x0, X, we)} y2={lerp(y0, Y, we)} stroke={TUSZ} strokeWidth={4} strokeLinecap="round" />
              <circle cx={x0} cy={y0} r={9 * we} fill={TUSZ} />
            </svg>
            <div style={{ position: 'absolute', left: X, top: Y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: k(t, od + 0.02, od + 0.12), background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
          </div>
        )
      },
    })
  plytka('czujnik', (t) => [ukl(t).x, ukl(t).y - 70], -40, -110, czu - 0.04, nap - 0.24)
  B.dz('szum', OBE + 0.06, 0.5)
  B.dz('dzwignia', ZMK, 0.9)
  B.dz('prasa', ZMK + 0.04, 0.5)
  B.dz('dotyk', glw, 0.6)
  B.dz('lampka', glw + 0.02, 0.8)
  B.dz('dzwignia', zam + 0.08, 0.6)
  B.dz('uderzenie', czu + 0.02, 0.7)

  // ═════ 8. Naprawa: drukarka rozłożona na części składa się do planszy serwisu ═════
  const K8: Kl[] = [
    { t: nap - 0.24, az: 30, el: 12, d: 160 * F, cel: [W / 2, 16, 2], fov: 27 },
    { t: nap + 0.45, az: 20, el: 11, d: 154 * F, cel: [W / 2, 17, 2], fov: 27 },
    { t: zgl - 0.1, az: -2, el: 6, d: 76 * F, cel: [-4 + W / 2, 15, 6], fov: 27 },
    { t: zgl + 0.5, az: -2, el: 6, d: 76 * F, cel: [-4 + W / 2, 15, 6], fov: 27 },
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

  WR.sort((a, b) => a.z - b.z).forEach((x) => B.ujecie(x.u))
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}
const Easing2 = (x: number) => x * x * (3 - 2 * x)

export const Zt411HeadOpen = utworzFilm('ZT411', film)
export const Zt421HeadOpen = utworzFilm('ZT421', film)
