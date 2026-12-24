import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import type { Wstega } from '../zt610/model'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { ROLKA_R } from './etykiety'
import { SKOK, SZER, SZER_T, type DrukarkaFilm, type Rodzaj } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa, type Ekran } from './okna'
import { czyszczenie } from './PusteEtykiety'
import type { P2 } from './skorupa'
import { ZIEL, ZOLTE, bl, czyscGlowice, haslo, kl, led, nazwaNaStart, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, utworzFilm, wlozRolke, wyjmijRolke, zalane, type Budowa, type Koniec } from './Zestaw'
import { samBlat } from './zblizenie'
import { zarGlowicy } from './zarGlowicy'

// monitor ze sterownikiem (sceny 5 i 6)
const MON_B: V3 = [36, 0, -14]
const MB = monitorOkien(MON_B, -0.08)

// Blady wydruk (ZD220d, ZD220t, ZD230d, ZD230t): drukarka drukuje, ale kodu prawie nie widać.
// Motyw: ten sam kod kreskowy ciemnieje ze sceny na scenę. Gęstość druku (liniowo; poniżej 0,6 jasne światło zjada kod do białego): 0,66 (start) → 0,71 (po czyszczeniu
// głowicy) → 0,93 (cztery kroki zaczernienia) → 0,97 (mniejsza prędkość) → pełna czerń. Miernikiem jest etykieta i skala pięciu próbek w rogu (sceny 5 i 8).

const G0 = 0.66
/** gęstość kolejnych etykiet w scenie 5: po czyszczeniu, cztery kroki zaczernienia, mniejsza prędkość */
const G5 = [0.71, 0.77, 0.83, 0.88, 0.93, 0.97]
const FARBA = '#0E0F12'
const GRZBIET = '#4A5058'
const Y = 0.3
const F = 'InterHC, Inter, Arial, sans-serif'
const skoki = (t: number, A: number[], dl = 0.46) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)
const rowno = (w: Wstega, g: number) => w.gestosc({ od: -1e6, l: g, p: g })

/**
 * kolejne etykiety o różnej gęstości: G[0] = etykiety sprzed zmiany, G[n] = n-ta wydrukowana później; p = ile cm wydrukowano (0 = głowica stoi
 * na początku etykiety), wystaje = ile taśmy jest przed krawędzią odrywania
 */
const stopnie = (d: DrukarkaFilm, G: number[], p: number, wystaje: number, druk: Rodzaj = 'kod') => {
  const M = 4 // tyle etykiet wyszło wcześniej
  d.etykiety({ posuw: M * SKOK + d.tor.druk + p, wystaje, druk })
  const n = Math.min(G.length - 1, Math.floor(p / SKOK - 1e-6) + 1)
  const a = Math.max(0, n - 4)
  d.wydruk.gestosc(...Array.from({ length: n - a + 1 }, (_, j) => ({ od: j ? (M + a + j - 1) * SKOK : -1e6, l: G[a + j], p: G[a + j] })))
}
/** jedna etykieta na podkładzie leżąca na blacie, środek w (x, z) */
const naBlacie = (d: DrukarkaFilm, i: number, x: number, z: number, g: number, druk: Rodzaj = 'kod') => {
  const w = d.tasmy[i]
  w.ustaw(-SKOK / 2 - 0.2, SKOK / 2 + 0.2, (s) => [s + z, Y], x - SZER / 2, SKOK / 2, druk as Parameters<Wstega['ustaw']>[5], SZER)
  rowno(w, g)
}

// ───────────────────────── stos pięciu rolek ─────────────────────────

const STOSY = new WeakMap<DrukarkaFilm, THREE.Group[]>()
/** pięć kopii rolki z modelu, osią pionowo; po użyciu chowa je zeruj() */
const stos = (d: DrukarkaFilm) => {
  let q = STOSY.get(d)
  if (q) return q
  d.etykiety({ druk: 'puste' })
  // zewnętrzny zwój: sześć etykiet na podkładzie dookoła rolki
  const kn = plotno(2100, 612)
  const c = kn.getContext('2d')!
  c.fillStyle = '#EFDDB4'
  c.fillRect(0, 0, 2100, 612)
  c.fillStyle = '#FBFBF8'
  for (let i = 0; i < 6; i++) {
    c.beginPath()
    c.roundRect(i * 350 + 9, 12, 332, 588, 14)
    c.fill()
  }
  const R = ROLKA_R[d.typ]
  const zwoj = new THREE.CylinderGeometry(R + 0.015, R + 0.015, SZER, 96, 1, true)
  const mz = new THREE.MeshStandardMaterial({ map: tekstura(kn), roughness: 0.62 })
  q = Array.from({ length: 5 }, () => {
    const g = new THREE.Group()
    const r = d.rolka.clone(true)
    r.visible = true
    r.position.set(0, 0, 0)
    r.rotation.set(0, 0, Math.PI / 2)
    const z = new THREE.Mesh(zwoj, mz)
    z.castShadow = z.receiveShadow = true
    g.add(r, z)
    g.visible = false
    d.g.add(g)
    return g
  })
  const S = q
  d.poZeruj.push(() => S.forEach((g) => (g.visible = false)))
  STOSY.set(d, q)
  return q
}

// ───────────────────────── skala zaczernienia i schemat zasilacza ─────────────────────────

const KRESKI = [3, 2, 1, 1, 2, 3, 1, 2, 3, 1, 1, 2, 2, 1, 3, 2, 1, 1, 3]
/** próbki: ustawienie (15 → 19 jak w oknie sterownika w scenie 5), krycie farby, o ile kreski się rozlewają (px) */
const PROBKI: [number, number, number][] = [[15, 0.24, 0], [17, 0.55, 0], [19, 1, 0], [21, 1, 0.9], [23, 1, 2.2]]
/** skala zaczernienia: pięć próbek tego samego kodu od bladej do rozlanej; poz = miejsce ramki 0..4, ok = 0..1 ramka zmienia się na zieloną */
const Skala: React.FC<{ t: number; od: number; doo: number; x: number; y: number; poz: number; ok?: number; sk?: number }> = ({ t, od, doo, x, y, poz, ok = 0, sk = 1 }) => {
  const [W, H, G] = [118, 92, 18]
  const L = PROBKI.length * W + (PROBKI.length - 1) * G
  const we = k(t, od, od + 0.34, SPR)
  const suma = KRESKI.reduce((a, b) => a + b, 0)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.12) * (1 - k(t, doo - 0.14, doo)) }}>
      <g transform={`translate(${x} ${y + 34 * (1 - we)}) scale(${sk})`} fontFamily={F}>
        <rect x={-L / 2 - 34} y={-128} width={L + 68} height={262} rx={26} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 12px 26px rgba(19,32,43,.2))' }} />
        <text x={-L / 2} y={-76} fontSize={38} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>zaczernienie</text>
        {PROBKI.map(([n, g, r], i) => {
          const x0 = -L / 2 + i * (W + G)
          let q = x0 + 12
          const j = (W - 24) / suma
          return (
            <g key={n}>
              <rect x={x0} y={-46} width={W} height={H} rx={10} fill="#F1F4F5" />
              {KRESKI.map((w, m) => {
                const a = q
                q += w * j
                return m % 2 ? null : <rect key={m} x={a - r} y={-34} width={w * j + 2 * r} height={H - 24} fill="#0C0D0F" opacity={g} />
              })}
              <text x={x0 + W / 2} y={100} textAnchor="middle" fontSize={36} fontWeight={700} fill={TUSZ}>{n}</text>
            </g>
          )
        })}
        <rect x={-L / 2 + poz * (W + G) - 5} y={-51} width={W + 10} height={H + 10} rx={14} fill="none" stroke="#F5B400" strokeWidth={9} opacity={1 - ok} />
        <rect x={-L / 2 + poz * (W + G) - 5} y={-51} width={W + 10} height={H + 10} rx={14} fill="none" stroke={ZIEL} strokeWidth={11} opacity={ok} />
      </g>
    </svg>
  )
}

const Plakietka: React.FC<{ x: number; y: number; tx: string; kol: string; u: number; szer: number }> = ({ x, y, tx, kol, u, szer }) => (
  <g transform={`translate(${x} ${y}) scale(${lerp(0.8, 1, u)})`} opacity={Math.min(1, u * 1.6)}>
    <rect x={-szer / 2} y={-37} width={szer} height={74} rx={14} fill={kol} />
    <text textAnchor="middle" y={15} fontSize={44} fontWeight={700} letterSpacing="-0.02em" fill="#FFFFFF">{tx}</text>
  </g>
)
/** schemat zasilacza: pudełko z lampką, z prawej kabel do gniazdka; x, y = środek */
const Pudelko: React.FC<{ x: number; y: number; w: number; h: number; tx: string; led: number; kabel?: boolean }> = ({ x, y, w, h, tx, led: l, kabel = true }) => (
  <g transform={`translate(${x} ${y})`}>
    {kabel ? <path d={`M${w / 2 - 10} 0C${w / 2 + 120} 0 ${w / 2 + 130} 60 ${1960 - x} 66`} fill="none" stroke="#17191C" strokeWidth={17} strokeLinecap="round" /> : null}
    <rect x={-w / 2 - 14} y={-17} width={30} height={34} rx={6} fill="#17191C" />
    <rect x={w / 2 - 16} y={-17} width={30} height={34} rx={6} fill="#17191C" />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={22} fill="#2B3036" style={{ filter: 'drop-shadow(0 14px 18px rgba(19,32,43,.28))' }} />
    <rect x={-w / 2 + 16} y={-h / 2 + 16} width={w - 32} height={h - 32} rx={12} fill="none" stroke="#454C54" strokeWidth={4} />
    <text textAnchor="middle" y={14} fontSize={h * 0.24} fontWeight={700} letterSpacing="0.02em" fill="#F1F4F5">{tx}</text>
    <circle cx={w / 2 - 40} cy={-h / 2 + 40} r={11} fill={l > 0.5 ? '#2CE05A' : '#59626A'} />
  </g>
)

// ───────────────────────── cały film ─────────────────────────

const blady = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const na = (s: number, x = 0) => pktTasmy(H, s, x, 0.02)

  // ═════ 1. Wychodzą etykiety z ledwo widocznym kodem; żółte zalanie, BLADY WYDRUK ═════
  const led1 = T(1, 'ledwo')
  const ZAL = T(1, 'drukuje') + 0.1
  const R1 = [0.1, 0.72, 1.34, 1.96, 2.58, 3.2, 3.82, 4.44].filter((a) => a < led1)
  const nz = nazwaNaStart(B, ZAL)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.6, K.wylot, { az: -28, el: 38, dm: 0.66, cel: na(2.6) }),
    kl(ZAL - 0.4, K.wylot, { az: -24, el: 32, dm: 0.76, cel: na(3) }),
    kl(ZAL + 0.12, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.68, 0] }),
    kl(led1 - 0.08, K.przod, { el: 9, dm: 1.38, cel: [0, H.YG * 0.68, 0] }),
    kl(led1 + 0.62, K.wylot, { az: -12, el: 42, dm: 0.64, cel: na(2.7) }),
    kl(s2 + 0.3, K.wylot, { az: -8, el: 44, dm: 0.6, cel: na(2.5) }),
  ]
  const h1 = haslo({ tx: 'BLADY WYDRUK', ref: lot(led1 - 0.3, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'g')
    const p = skoki(t, R1)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: 0.3 + p, wystaje: Math.min(11.5, 3.4 + p), druk: 'kod' })
    rowno(d.wydruk, G0)
    nz.rys(d, c, t)
    h1(d, c, oknoSlowa(t, ZAL + 0.27, led1 + 0.08), TUSZ, { dy: -0.9 * (1 - k(t, ZAL + 0.27, ZAL + 0.53, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: na(5), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.napis('kod ledwo widoczny', led1 + 0.36, s2 - 0.06)
  for (const a of R1) B.dz('druk', a, a < ZAL ? 0.45 : 0.3, { dl: 0.44 })
  B.dz('uderzenie', ZAL + 0.27, 1)
  B.dz('szum', led1, 0.4)

  // ═════ 2 i 3. Klapa w górę, głowica żarzy się na czerwono, stygnie; patyczek od środka na zewnątrz i minuta przerwy ═════
  const otw = T(2, 'otwórz')
  const uwa = T(2, 'uważaj')
  const gor = T(2, 'gorąca')
  const A3 = T(3, 'z')
  const M3 = T(3, 'środka') + 0.15
  const B3 = T(3, 'potem') + 0.1
  const odc = T(3, 'odczekaj')
  const k2: Kl[] = [
    kl(s2, K.calosc, { az: -28, el: 22, dm: 1.0 }),
    kl(otw + 0.05, K.calosc, { az: -32, el: 22, dm: 0.95 }),
    kl(otw + 0.9, K.otwarta, { az: -32, el: 24, dm: 0.88 }),
    kl(uwa + 0.45, K.glowica, { az: -24, el: 12, dm: 1.2 }),
    kl(gor, K.glowica, { az: -18, el: 8, dm: 0.92 }),
    kl(A3, K.glowica, { az: -14, el: 8, dm: 0.96 }),
    kl(M3, K.glowica, { az: -8, el: 6, dm: 0.9 }),
    kl(B3, K.glowica, { az: -16, el: 7, dm: 0.92 }),
    kl(s4 + 0.1, K.glowica, { az: -20, el: 9, dm: 1.0 }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: na(5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      led(d, t < otw + 0.1 ? 'g' : 'r', t < otw + 0.1 ? 1 : bl(t))
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      // „t”: przed czyszczeniem taśma barwiąca wychodzi z drukarki i odsłania głowicę
      const g = k(t, otw + 0.85, uwa + 0.5, IN)
      d.barwiaca(g < 1 ? {} : null)
      if (H.t) d.kalka.position.set(-7 * g, 16 * g, 36 * g)
      d.etykiety({ posuw: 0.3 + 3.4, wystaje: 3.4, druk: 'kod' })
      rowno(d.wydruk, G0)
      czyscGlowice(d, H, t, A3, M3, B3)
      const z = k(t, otw + 0.5, uwa + 0.2) * (1 - k(t, gor + 0.42, A3 - 0.35, IO))
      const mig = z * (0.88 + 0.12 * Math.sin(t * 9))
      d.zar(0.3 * mig)
      zarGlowicy(d, mig, { aura: 0.8 })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('otwórz pokrywę', otw - 0.05, T(2, 'ale') - 0.02)
  B.podpis('gorąca głowica', [3.2, H.GLOW[1] - (H.t ? 0 : 0.1), H.GLOW[2]], T(2, 'głowica') - 0.05, gor + 0.62, 330, 250, { tlo: CZERW, kol: '#FFFFFF' })
  czyszczenie(B, 3, A3, M3, B3, odc, s4)
  B.dz('klik', otw, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)
  B.dz('prad', uwa, 0.5)
  if (H.t) B.dz('wysun', otw + 0.9, 0.5)

  // ═════ 4. Pięć rolek układa się w stos obok drukarki: 1, 2, 3, 4, 5 ═════
  const pie = T(4, 'pięć')
  const XS = H.t ? 25 : 23
  const R0 = ROLKA_R[H.typ]
  const LAD = (i: number) => pie - 0.52 + i * 0.25
  const k4: Kl[] = [
    { t: s4, az: -24, el: 15, d: 132, cel: [12, 22, 0], fov: 28 },
    { t: pie, az: -20, el: 13, d: 146, cel: [13, 29.4, 0], fov: 28 },
    { t: s5 + 0.1, az: -13, el: 11, d: 142, cel: [14, 29.8, 0], fov: 28 },
  ]
  const yS = (i: number) => (SZER + 0.06) * (i + 0.5)
  B.ujecie({
    od: s4,
    krag: { p: H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      led(d, 'g')
      stos(d).forEach((r, i) => {
        const a = LAD(i)
        r.visible = t > a - 0.34
        r.position.set(XS, yS(i) + 78 * (1 - k(t, a - 0.34, a, IN)) + 0.25 * Math.abs(drga(t, a, 5, 9)), 0)
        r.rotation.y = 0.32 + 0.38 * i
      })
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'kod' })
      return { kadr: c, ust: swiatlo(c, { cienCel: [14, 18, 0], cienR: 60 }) }
    },
  })
  B.N.push({
    od: s4, doo: s5 + 0.02,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, s5 - 0.1, s5 + 0.02) }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const u = k(t, LAD(i), LAD(i) + 0.22, SPR)
          if (u <= 0) return null
          const [x, y] = naEkran(c, [XS - R0 * 0.27, yS(i), R0 * 0.96])
          const zie = i === 4 ? k(t, LAD(4) + 0.18, LAD(4) + 0.3) : 0
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${u})`}>
              <circle r={46} fill={TUSZ} />
              <circle r={46} fill={ZIEL} opacity={zie} />
              <text textAnchor="middle" y={20} fontSize={56} fontWeight={760} fill="#FFFFFF" fontFamily={F}>{i + 1}</text>
            </g>
          )
        })}
      </svg>
    ),
  })
  B.napis('czyść głowicę co 5 rolek', T(4, 'czyść') + 0.1, s5 - 0.08)
  for (let i = 0; i < 5; i++) B.dz('kaseta', LAD(i), 0.4 + 0.08 * i)
  B.dz('klik', LAD(4) + 0.18, 0.6)

  // ═════ 5. Sterownik: zaczernienie po jednym kroku w górę, potem mniejsza prędkość; każda kolejna etykieta ciemniejsza ═════
  const zac = T(5, 'zaczernienie')
  const zmn = T(5, 'zmniejsz')
  const pre = T(5, 'prędkość')
  const KROK = [0, 1, 2, 3].map((i) => zac + 0.12 + i * 0.32)
  const PRED = pre + 0.3
  const KOD = H.z230 ? 'zd230' : 'zd220'
  const NAD = T(5, 'podnieś') // od tego słowa kamera stoi przed monitorem
  /** okno sterownika: zaczernienie 15 → 19, potem prędkość 4 → 3 cale na sekundę */
  const okno = (t: number): Ekran => {
    const n = KROK.filter((a) => t >= a).length
    const W = [warstwa(`druk-${KOD}`, DRUK)]
    if (!H.t) W.push(warstwa('druk-termiczny', DRUK))
    if (n) W.push(warstwa(n === 4 && t >= PRED ? 'druk-z19b' : `druk-z${15 + n}`, DRUK))
    if (t >= PRED) W.push(warstwa('druk-p3', DRUK))
    return { warstwy: W }
  }
  const yM = H.t ? 0.6 : 0
  const POLE = 960 // środek kadru: opisy pól i wartości
  const k5: Kl[] = [
    { t: s5, az: -22, el: 19, d: 132, cel: [18, 19.8 + yM, 0], fov: 28 },
    { t: T(5, 'sterowniku') - 0.2, az: -15, el: 15, d: 120, cel: [21.5, 21 + yM, 0], fov: 28 },
    MB.kam(NAD + 0.12, POLE, 37, { az: -5 }),
    MB.kam(zmn, POLE, 34.5, { az: -4 }),
    MB.kam(s6 + 0.1, POLE, 32.5, { az: -3 }),
  ]
  B.ujecie({
    od: s5,
    krag: { p: [XS, yS(2), R0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      led(d, 'g')
      const p = skoki(t, [...KROK, PRED], 0.29)
      d.barwiaca({ posuw: p })
      stopnie(d, G5, p, 11.5)
      d.dod.pokazMonitor(MON_B, -0.08, okno(t))
      return { kadr: c, ust: swiatlo(c, { cienCel: [20, 10, 0], cienR: 50 }) }
    },
  })
  const skok = (t: number) => KROK.reduce((s, a) => s + 0.5 * k(t, a, a + 0.16, OUT), 0)
  B.N.push({ od: T(5, 'podnieś') - 0.3, doo: s6 + 0.02, el: (t) => <Skala t={t} od={T(5, 'podnieś') - 0.3} doo={s6 + 0.02} x={1400} y={900} sk={0.94} poz={skok(t)} /> })
  const NL = { y: 44 } // nad monitorem
  B.napis('sterownik w komputerze', T(5, 'dalej') + 0.1, NAD - 0.14, NL)
  B.napis('zaczernienie w górę', NAD + 0.02, zmn - 0.1, NL)
  B.napis('prędkość w dół', zmn, s6 - 0.08, NL)
  const PZ5 = MB.srodek(DRUK, DRUK.zacz)
  const PP5 = MB.srodek(DRUK, DRUK.predk)
  B.N.push({ od: NAD + 0.1, doo: zmn + 0.04, el: (t, c) => <Obwod t={t} od={NAD + 0.1} doo={zmn + 0.04} kadr={c} P={MB.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: zmn + 0.06, doo: s6 + 0.02, el: (t, c) => <Obwod t={t} od={zmn + 0.06} doo={s6 + 0.02} kadr={c} P={MB.rogi(DRUK, DRUK.predk)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: NAD + 0.05, doo: s6 + 0.02, el: (t, c) => <Kursor t={t} od={NAD + 0.05} doo={s6 + 0.02} kadr={c} p={lerp3(lerp3([PZ5[0] + 7, PZ5[1] - 6, PZ5[2]], [PZ5[0] + 3.9, PZ5[1] - 0.1, PZ5[2]], k(t, NAD + 0.08, KROK[0] - 0.08, IO)), [PP5[0] + 3.9, PP5[1] - 0.1, PP5[2]], k(t, zmn - 0.1, PRED - 0.2, IO))} klik={[...KROK, PRED]} /> })
  B.dz('dotyk', T(5, 'podnieś') - 0.05, 0.5)
  for (const a of KROK) { B.dz('klik', a, 0.7); B.dz('druk', a, 0.35, { dl: 0.28 }) }
  B.dz('dotyk', zmn, 0.5)
  B.dz('klik', PRED, 0.8)
  B.dz('druk', PRED, 0.35, { dl: 0.28 })

  if (H.t) tasmaDoEtykiet(B)
  else noweEtykiety(B)

  // ═════ 7. Tył drukarki: kabel zasilania i schemat zasilacza; obok inny, za słaby ═════
  const ten = T(7, 'ten')
  const zdr = T(7, 'drukarką')
  const inn = T(7, 'inny')
  const sla = T(7, 'słaby')
  const KR = sla + 0.36
  const zt = H.ZL.zas[2]
  const PZ: V3 = [-19, 0.5, zt - 9]
  const k7: Kl[] = [
    kl(s7, K.tyl, { az: 148, el: 21, dm: 1.02, cel: [-7, 5.4, zt + 4] }),
    kl(T(7, 'zasilacz') + 0.2, K.tyl, { az: 158, el: 17, dm: 1.08, cel: [-13, 4.2, zt + 2] }),
    kl(inn, K.tyl, { az: 162, el: 16, dm: 1.05, cel: [-13.8, 2.6, zt + 2] }),
    kl(KR + 0.4, K.tyl, { az: 164, el: 16, dm: 1.02, cel: [-14.2, 2.4, zt + 2] }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.t ? [0, Y, 0] : [6.4, Y, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.zasilanie(1, [[H.ZL.zas[0] - 2.4, 0.5, zt - 7.6], [-9, 0.4, zt - 10.4], PZ, [PZ[0] - 4, 0.5, PZ[2] + 0.4]])
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'kod' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({
    od: s7, doo: KR + 0.45,
    poza: (d, t) => { void d; const c = lot(t, k7); return { kadr: c, ust: swiatlo(c) } },
    el: (t, c) => {
      const [x, y] = naEkran(c, PZ)
      const w = 1 - k(t, inn - 0.12, inn + 0.4, OUT)
      const x2 = x + 210 + 900 * w
      const ob = t > s7 + 1 ? 1 - k(t, KR - 0.05, KR + 0.08) : k(t, s7 + 0.12, s7 + 0.22)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: ob }} fontFamily={F}>
          <Pudelko x={x + 190} y={y} w={430} h={190} tx="ZASILACZ" led={1} />
          <Plakietka x={x + 190} y={y - 152} tx="był z drukarką" kol={ZIEL} u={k(t, T(7, 'który'), T(7, 'który') + 0.28, SPR)} szer={360} />
          {w < 1 ? (
            <>
              <Pudelko x={x2 - 20} y={y + 215} w={300} h={136} tx="INNY" led={0} />
              <Plakietka x={x2 - 326} y={y + 215} tx="za słaby" kol={CZERW} u={k(t, T(7, 'za') - 0.06, T(7, 'za') + 0.22, SPR)} szer={240} />
            </>
          ) : null}
        </svg>
      )
    },
  })
  B.napis('sprawdź zasilacz', T(7, 'obejrzyj') - 0.05, T(7, 'ma') - 0.1)
  B.napis('oryginalny zasilacz', T(7, 'ma') - 0.02, inn - 0.12)
  B.napis('inny może być za słaby', inn - 0.02, KR - 0.02)
  void ten
  void zdr
  B.dz('szum', s7 + 0.1, 0.4)
  B.dz('klik', T(7, 'który'), 0.7)
  B.dz('nasun', inn + 0.1, 0.6)
  B.dz('dotyk', T(7, 'za'), 0.7)

  // ═════ 8. Czarne kreski; zielone zalanie i GOTOWE; skala: najniższe zaczernienie z wyraźnym drukiem ═════
  const MOC = s8 + 0.5
  const zos = T(8, 'zostaw')
  const naj = T(8, 'najniższe')
  const wyr = T(8, 'wyraźny')
  const R8 = [KR - 0.1, KR + 0.42, MOC + 0.62, MOC + 1.26]
  const k8: Kl[] = [
    kl(KR - 0.05, K.wylot, { az: -18, el: 42, dm: 0.62, cel: na(5) }),
    kl(MOC - 0.24, K.wylot, { az: -14, el: 42, dm: 0.6, cel: na(5) }),
    kl(MOC + 0.24, K.przod, { el: 9, dm: 1.44, cel: [0, H.YG * 0.7, 0] }),
    kl(zos - 0.06, K.przod, { az: -8, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(naj + 0.35, K.wylot, { az: -14, el: 38, dm: 0.94, cel: [5.6, 5.4, H.WYL[2] + 2] }),
    kl(s9 + 0.3, K.wylot, { az: -10, el: 40, dm: 0.88, cel: [5.4, 5.2, H.WYL[2] + 2] }),
  ]
  const h8 = haslo({ tx: 'GOTOWE', ref: lot(zos - 0.4, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    led(d, 'g')
    const p = 11.5 + skoki(t, R8)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: 0.3 + p, wystaje: 11.5, druk: 'kod' })
    h8(d, c, oknoSlowa(t, MOC + 0.12, zos - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.12, MOC + 0.32, OUT)) })
    return c
  }
  B.ujecie({ od: KR, krag: { p: PZ, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: na(5), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  const SK8 = [T(8, 'zaczernienie') + 0.1, T(8, 'przy') + 0.12]
  B.N.push({ od: naj + 0.1, doo: s9 + 0.02, el: (t) => <Skala t={t} od={naj + 0.1} doo={s9 + 0.02} x={1480} y={560} poz={4 - k(t, SK8[0], SK8[0] + 0.24, OUT) - k(t, SK8[1], SK8[1] + 0.24, OUT)} ok={k(t, wyr - 0.05, wyr + 0.1)} /> })
  B.napis('najniższe zaczernienie z wyraźnym drukiem', naj + 0.05, s9 - 0.06)
  for (const a of R8) B.dz('druk', a, 0.4, { dl: 0.44 })
  B.dz('uderzenie', MOC, 1)
  B.dz('szum', zos, 0.35)
  for (const a of SK8) B.dz('klik', a, 0.7)
  B.dz('lampka', wyr, 0.7)

  // ═════ 9. Dalej blado: głowica zużyta, plansza serwisu ═════
  const glo = T(9, 'głowica')
  const zgl = T(9, 'zgłoś')
  const R9 = [s9 + 0.16, s9 + 0.74]
  const k9: Kl[] = [
    kl(s9 - 0.1, K.wylot, { az: -10, el: 42, dm: 0.8, cel: na(3) }),
    kl(glo + 0.2, K.wylot, { az: -14, el: 41, dm: 0.68, cel: na(2.6) }),
  ]
  B.ujecie({
    od: s9,
    krag: { p: na(4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      led(d, 'g')
      const p = 11 + skoki(t, R9)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 11.5, druk: 'kod' })
      rowno(d.wydruk, G0)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  const k9b: Kl[] = [
    kl(glo - 0.1, K.glowica, { az: -20, el: 10, dm: 1.02 }),
    kl(zgl + 0.4, K.glowica, { az: -10, el: 7, dm: 0.88 }),
  ]
  B.ujecie({
    od: glo - 0.08,
    krag: { p: na(5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9b)
      d.otworz(1)
      d.barwiaca(null)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'kod' })
      rowno(d.wydruk, G0)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('druk dalej blady', T(9, 'dalej') - 0.02, glo - 0.12)
  B.podpis('zużyta głowica', [2.8, H.GLOW[1], H.GLOW[2]], glo + 0.16, zgl - 0.1, 330, 270)
  for (const a of R9) B.dz('druk', a, 0.45, { dl: 0.44 })
  B.dz('uderzenie', s9 + 0.12, 0.8)
  B.dz('dotyk', glo + 0.2, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.GLOW })
  return q
}

// ───────────────────────── scena 6: „d” nowa rolka i porównanie, „t” taśma do papieru i do folii ─────────────────────────

const noweEtykiety = (B: Budowa) => {
  const { T, H } = B
  const { K } = H
  const [s6, s7] = [B.S(6), B.S(7)]
  const ety = T(6, 'etykiety')
  const zal = T(6, 'załóż')
  const por = T(6, 'i') - 0.04
  const WY = [ety + 0.3, zal + 0.02]
  const WL = { a: zal + 0.02, b: zal + 0.5, c: zal + 0.46, e: por - 0.04, wystaje: 2.4 }
  const k6: Kl[] = [
    kl(s6, K.otwarta, { az: -30, el: 36, dm: 0.72, cel: [0, 11, 1] }),
    kl(ety, K.otwarta, { az: -32, el: 32, dm: 0.8, cel: [0, 13, 0] }),
    kl(zal + 0.1, K.otwarta, { az: -30, el: 30, dm: 0.84, cel: [0, 14, 0] }),
    kl(por + 0.3, K.otwarta, { az: -26, el: 34, dm: 0.7, cel: [0, 11, 2] }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: MB.srodek(DRUK, DRUK.predk), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      led(d, 'r', bl(t))
      if (t < WY[1]) {
        wyjmijRolke(d, t, WY[0], WY[1], { posuw: 0.6 + 2.4, wystaje: 2.4, druk: 'kod', R: 4.3 })
        rowno(d.wydruk, 0.7)
      } else wlozRolke(d, t, WL)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const X = 6.1
  const k6b: Kl[] = [
    { t: por, az: -16, el: 50, d: 46, cel: [0, 0, 0.6], fov: 28 },
    { t: T(6, 'wydruk'), az: -6, el: 58, d: 36, cel: [0, 0, 0.8], fov: 28 },
    { t: s7 + 0.3, az: 2, el: 60, d: 34, cel: [0, 0, 0.8], fov: 28 },
  ]
  B.ujecie({
    od: por,
    krag: { p: H.ROLKA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6b, { dryf: 0.4 })
      samBlat(d)
      const w = 1 - k(t, por + 0.06, por + 0.5, OUT)
      naBlacie(d, 0, -X - 16 * w, 0, 0.7)
      naBlacie(d, 1, X + 16 * w, 0, 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('sprawdź etykiety', T(6, 'sprawdź') - 0.04, zal - 0.1)
  B.napis('załóż nową rolkę', zal - 0.02, por - 0.06)
  B.napis('porównaj wydruk', T(6, 'porównaj') - 0.05, s7 - 0.08)
  B.podpis('stara rolka', [-X, Y, 2.2], T(6, 'porównaj') + 0.16, s7 - 0.04, 0, 200)
  B.podpis('nowa rolka', [X, Y, 2.2], T(6, 'porównaj') + 0.34, s7 - 0.04, 0, 200, { tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('szum', s6 + 0.1, 0.35)
  B.dz('wysun', WY[0], 0.5)
  B.dz('kaseta', WL.b, 0.9)
  B.dz('wysun', WL.c + 0.05, 0.5)
  B.dz('nasun', por + 0.2, 0.6)
  B.dz('klik', T(6, 'porównaj') + 0.34, 0.6)
}

/** pas taśmy barwiącej na etykiecie: u = 0 leży cały, 1 = odklejony i odwinięty do góry (od przodu do tyłu) */
const odklejana = (d: DrukarkaFilm, i: number, x: number, u: number) => {
  const [Z0, Z1, R] = [-5.2, 1.3, 1.15] // z przodu wystaje kawałek etykiety
  const zp = lerp(Z1 + 0.4, Z0 - 40, u) // dotąd taśma jeszcze leży; na końcu taśma i jej cień są daleko za kadrem
  const L = Z1 - Z0
  const pts = (h: number): P2[] => Array.from({ length: 90 }, (_, j): P2 => {
    const s = (L * j) / 89 // od tyłu (Z0) do przodu
    const z = Z0 + s
    if (z <= zp) return [z, Y + 0.03 + h]
    const l = z - zp
    const a = Math.min(l / R, 2.3)
    const r = l - a * R
    const [cz, cy] = [zp + R * Math.sin(a), Y + 0.03 + R * (1 - Math.cos(a))]
    return [cz + r * Math.cos(a) - h * Math.sin(a), cy + r * Math.sin(a) + h * Math.cos(a)]
  })
  const w = SZER_T * 0.96
  d.dod.wstega(2 * i, pts(0), x - w / 2, w, FARBA)
  d.dod.wstega(2 * i + 1, pts(0.03), x - w / 2, w, GRZBIET)
}

const tasmaDoEtykiet = (B: Budowa) => {
  const { T, H } = B
  const { K } = H
  const [s6, s7] = [B.S(6), B.S(7)]
  const tas = T(6, 'taśmę')
  const mus = T(6, 'musi') - 0.08
  const pap = T(6, 'papieru')
  const fol = T(6, 'folii')
  const in2 = T(6, 'inna', 2)
  const k6: Kl[] = [
    kl(s6, K.otwarta, { az: -34, el: 22, dm: 0.84, cel: [0, 17, -2] }),
    kl(tas + 0.1, K.tasma, { az: -28, el: 10, dm: 1.02 }),
    kl(mus + 0.4, K.tasma, { az: -24, el: 9, dm: 0.92 }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: MB.srodek(DRUK, DRUK.predk), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      led(d, 'r', bl(t))
      d.barwiaca({ posuw: 1.6 * k(t, tas, mus + 0.4, (v) => v) })
      d.etykiety({ posuw: 0.6 + 2.4, wystaje: 2.4, druk: 'kod' })
      rowno(d.wydruk, 0.97)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const X = 6.3
  const OD1 = [T(6, 'farba') - 0.1, pap + 0.1]
  const OD2 = [in2 - 0.04, fol + 0.16]
  const k6b: Kl[] = [
    { t: mus, az: -24, el: 40, d: 47, cel: [0, 1.5, -0.6], fov: 28 },
    { t: OD1[0], az: -14, el: 42, d: 41, cel: [-0.4, 1.5, -0.6], fov: 28 },
    { t: in2, az: -4, el: 44, d: 39, cel: [0, 1.3, -0.3], fov: 28 },
    { t: s7 + 0.3, az: 6, el: 46, d: 37, cel: [0.2, 0.6, 0.2], fov: 28 },
  ]
  B.ujecie({
    od: mus,
    krag: { p: H.TRZP.dol, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6b, { dryf: 0.4 })
      samBlat(d)
      naBlacie(d, 0, -X, 0, 1)
      naBlacie(d, 1, X, 0, 1)
      odklejana(d, 0, -X, k(t, OD1[0], OD1[1] + 0.35, (v) => v * v))
      odklejana(d, 1, X, k(t, OD2[0], OD2[1] + 0.35, (v) => v * v))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('sprawdź taśmę barwiącą', T(6, 'sprawdź') - 0.04, mus - 0.04)
  B.podpis('taśma barwiąca', [3, H.TRZP.dol[1] + 0.5, H.TRZP.dol[2] + 1.9], tas + 0.12, mus - 0.02, 380, 190)
  B.napis('taśma dopasowana do etykiet', mus + 0.08, s7 - 0.08)
  B.podpis('taśma do papieru', [-X, Y + 0.1, -2.2], T(6, 'pasować') - 0.06, OD1[0] - 0.02, -60, -190)
  B.podpis('taśma do folii', [X, Y + 0.1, -2.2], T(6, 'pasować') + 0.14, OD2[0] - 0.02, 60, -190)
  for (const [tx, x, dx, a] of [['etykieta z papieru', -X, -40, pap - 0.06], ['etykieta z folii', X, 40, fol - 0.06]] as [string, number, number, number][]) {
    B.podpis(tx, [x, Y, 2.3], mus + 0.34, a, dx, 200)
    B.podpis(tx, [x, Y, 2.3], a, s7 - 0.04, dx, 200, { tlo: ZIEL, kol: '#FFFFFF' })
  }
  B.dz('szum', s6 + 0.1, 0.35)
  B.dz('dotyk', tas + 0.12, 0.6)
  B.dz('oderwij', OD1[0] + 0.2, 0.7)
  B.dz('oderwij', OD2[0] + 0.2, 0.7)
}

export const Zd220dBladyWydruk = utworzFilm('ZD220d', blady, ['druk-zd220', 'druk-termiczny', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19', 'druk-z19b', 'druk-p3'])
export const Zd220tBladyWydruk = utworzFilm('ZD220t', blady, ['druk-zd220', 'druk-termiczny', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19', 'druk-z19b', 'druk-p3'])
export const Zd230dBladyWydruk = utworzFilm('ZD230d', blady, ['druk-zd230', 'druk-termiczny', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19', 'druk-z19b', 'druk-p3'])
export const Zd230tBladyWydruk = utworzFilm('ZD230t', blady, ['druk-zd230', 'druk-termiczny', 'druk-z16', 'druk-z17', 'druk-z18', 'druk-z19', 'druk-z19b', 'druk-p3'])
