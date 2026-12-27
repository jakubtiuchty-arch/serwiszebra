import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { Fala, Svg, chwilaModelu, kolo, wPunkt } from './zegar'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, Zakaz, ciag, haslo, kl, led, miesz, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'

// Dioda miga na przemian na zielono i czerwono: w pamięci FLASH brakuje oprogramowania (GK420d, GK420t, GC420d, GC420t).
// Motyw: karta o dwóch stronach. Zielona i czerwona dioda to dwie strony tej samej karty, a to samo miganie ma dwa znaczenia:
// brak oprogramowania albo tryb wgrywania. Kadr obraca się jak karta wokół diody i pokazuje drugą stronę; w scenach z przyciskiem
// i włącznikiem obracają się dwie połowy kadru. Obok stoi schemat układu pamięci: raz pusty, raz z programem, który się wgrywa.
// Fakty (instrukcje GK420/GC420, Status Light Descriptions 8 i Feed Button Modes, Power OFF Mode): na przemian zielony i czerwony = pamięć FLASH
// niezaprogramowana, serwis; przycisk wysuwu trzymany przy włączaniu: szybkie czerwone miganie, potem powolne czerwono-zielone = czeka na nowe
// oprogramowanie; w czasie wgrywania nie wyłączać.

const OBR = 0.52
const IN2 = (x: number) => x * x
const OUT2 = (x: number) => 1 - (1 - x) * (1 - x)
/** kąt karty w stopniach: wchodzi w chwili a (od krawędzi), schodzi w chwili b (do krawędzi); 0 = na wprost */
const kat = (t: number, a: number | null, b: number | null) => {
  if (a !== null && t < a + OBR) return -90 * (1 - k(t, a + OBR / 2, a + OBR, OUT2))
  if (b !== null && t >= b) return 90 * k(t, b, b + OBR / 2, IN2)
  return 0
}
/** wygląd obracanej karty; sr = oś obrotu w px (domyślnie środek kadru) */
const karta = (a: number | null, b: number | null, zn = 1, sr = 960, cien = true): NonNullable<Ujecie['styl']> => (t) => {
  const g = kat(t, a, b)
  if (Math.abs(g) < 0.01) return null
  return { transform: `perspective(2700px) scale(${(1 - 0.1 * Math.sin((Math.abs(g) * Math.PI) / 180)).toFixed(4)}) rotateY(${(zn * g).toFixed(2)}deg)`, transformOrigin: `${sr}px 540px`, ...(cien ? { boxShadow: '0 30px 90px rgba(19,32,43,.38)' } : {}) }
}
/** nakładka, która obraca się razem z kartą */
const NaKarcie: React.FC<{ t: number; a: number | null; b: number | null; zn?: number; sr?: number; children: React.ReactNode }> = ({ t, a, b, zn = 1, sr = 960, children }) => (
  <div style={{ position: 'absolute', inset: 0, ...(karta(a, b, zn, sr, false)(t) ?? {}) }}>{children}</div>
)

type Ukl = {
  t: number
  x: number
  y: number
  sk: number
  /** ile programu jest w pamięci, 0..1 */
  p: number
  /** kolor obwódki pustych pól */
  pusto: string
  /** siła wykrzyknika (brak programu) i strzałki (czeka na program) */
  brak?: number
  czeka?: number
  gotowe?: number
}
/** schemat układu pamięci: 5 × 4 pola, pole zapełnione = kawałek programu */
const Uklad: React.FC<Ukl> = ({ t, x, y, sk, p, pusto, brak = 0, czeka = 0, gotowe = 0 }) => {
  if (sk <= 0.01) return null
  const [K, R, P] = [5, 4, 74]
  const st = 13 * Math.abs(Math.sin(t * 4.2))
  return (
    <g transform={`translate(${x} ${y}) scale(${sk.toFixed(4)})`}>
      <rect x={-262} y={-236} width={544} height={496} rx={36} fill="#13202B" opacity={0.13} />
      <rect x={-272} y={-250} width={544} height={496} rx={36} fill="#FFFFFF" />
      <g stroke={TUSZ} strokeWidth={13} strokeLinecap="round">{[-140, -84, -28, 28, 84, 140].map((v) => <path key={v} d={`M${v} -180V-206M${v} 180V206`} />)}</g>
      <rect x={-214} y={-184} width={428} height={368} rx={24} fill={TUSZ} />
      {Array.from({ length: K * R }, (_, i) => {
        const [c, r] = [i % K, Math.floor(i / K)]
        const f = k(clamp01(p * K * R - i), 0, 1, OUT)
        const [a, b] = [(c - (K - 1) / 2) * (P + 8), (r - (R - 1) / 2) * (P + 8)]
        return (
          <g key={i} transform={`translate(${a} ${b})`}>
            <rect x={-P / 2 + 5} y={-P / 2 + 5} width={P - 10} height={P - 10} rx={9} fill="none" stroke={pusto} strokeWidth={5} strokeDasharray="12 9" opacity={(1 - f) * 0.9} />
            {f > 0.01 && <rect x={(-P / 2) * f} y={(-P / 2) * f} width={P * f} height={P * f} rx={11} fill={miesz('#7F97A6', ZIEL, gotowe)} />}
          </g>
        )
      })}
      {brak > 0.01 && (
        <g transform={`scale(${brak.toFixed(4)})`}>
          <circle r={84} fill={CZERW} stroke="#FFFFFF" strokeWidth={14} />
          <path d="M0 -40V8M0 36V36.6" stroke="#FFFFFF" strokeWidth={19} strokeLinecap="round" />
        </g>
      )}
      {czeka > 0.01 && (
        <g transform={`translate(0 ${st.toFixed(2)}) scale(${czeka.toFixed(4)})`}>
          <circle r={84} fill={ZOLTE} stroke="#FFFFFF" strokeWidth={14} />
          <path d="M0 -40V26M-28 2L0 30L28 2" fill="none" stroke={TUSZ} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {gotowe > 0.01 && (
        <g transform={`scale(${gotowe.toFixed(4)})`}>
          <circle r={84} fill={ZIEL} stroke="#FFFFFF" strokeWidth={14} />
          <path d="M-36 2L-10 28L38 -24" fill="none" stroke="#FFFFFF" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  )
}

type Paczka = { g: THREE.Group; poz: V3; kat: number }
const PACZKI = new WeakMap<DrukarkaFilm, Paczka>()
const [PX, PY, PZ] = [9, 5, 7]
const widac = (o: THREE.Object3D | null): boolean => !o || (o.visible && widac(o.parent))
/** małe pudełko odłożone na klapę: leży na niej pochyło, a przednią krawędzią naciska przycisk wysuwu; pochylenie liczone raz, z prawdziwej powierzchni */
const paczka = (d: DrukarkaFilm, f: V3, yMax: number): Paczka => {
  let p = PACZKI.get(d)
  if (!p) {
    d.g.updateMatrixWorld(true)
    const r = new THREE.Raycaster()
    const wys = (x: number, zz: number) => {
      r.set(new THREE.Vector3(x, yMax + 2, zz), new THREE.Vector3(0, -1, 0))
      return r.intersectObject(d.g, true).find((h) => (h.object as THREE.Mesh).isMesh && widac(h.object))?.point.y ?? -99
    }
    const y0 = Math.max(f[1], wys(f[0], f[2])) + 0.05
    let kat = 0.05
    for (const x of [f[0] - 5, f[0] - 2.5, f[0]]) for (let i = 2; i <= 13; i++) kat = Math.max(kat, Math.atan2(wys(x, f[2] - i * 0.5) + 0.02 - y0, i * 0.5))
    const l = PZ / 2 - 1.2 // przednia krawędź wystaje za środek przycisku o 1,2 cm
    const g = new THREE.Group()
    const m = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, zz = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(0, y, zz); q.castShadow = q.receiveShadow = true; g.add(q) }
    m(new RoundedBoxGeometry(PX, PY, PZ, 3, 0.14), new THREE.MeshStandardMaterial({ color: '#C39A66', roughness: 0.92 }), PY / 2)
    m(new THREE.BoxGeometry(PX + 0.04, 0.03, 1.8), new THREE.MeshPhysicalMaterial({ color: '#E2C08C', roughness: 0.3, clearcoat: 0.5 }), PY + 0.01)
    m(new THREE.BoxGeometry(PX - 0.1, 0.03, 0.07), new THREE.MeshStandardMaterial({ color: '#6B4A28', roughness: 1 }), PY + 0.02)
    g.visible = false
    d.g.add(g)
    d.poZeruj.push(() => { g.visible = false })
    p = { g, kat, poz: [f[0] - 2.6, y0 + l * Math.sin(kat), f[2] - l * Math.cos(kat)] }
    PACZKI.set(d, p)
  }
  p.g.visible = true
  return p
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const slowo = { el: 9, cel: [0, YG * 0.69, 0] as [number, number, number] }
  const dio = (t: number, dm: number, az = -12, el = 50): Kl => kl(t, K.dioda, { az, el, dm, cel: H.LED })
  const tyl = (t: number, az: number, dm: number, el = 15): Kl => kl(t, K.wlacznik, { az, el, dm })
  const pusta = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  }
  const GR = ['g', 'r'] as ('g' | 'r')[]
  const mig = (d: DrukarkaFilm, t: number, faza: number) => led(d, ...ciag(t, faza, GR, 0))
  const obrot = (a: number) => { B.dz('szum', a + 0.1, 0.45); B.dz('klik', a + OBR - 0.04, 0.35) }

  // ═════ 1. Nazwa modelu, zjazd do diody; na „zielono” i „czerwono” kadr pokazuje dwie strony tej samej karty ═════
  const nz = nazwaNaStart(B, null, { N: Math.max(1.35, chwilaModelu(B) + 0.6) })
  const ZIE = T(1, 'zielono')
  const O1 = T(1, 'czerwono') - OBR / 2 - 0.05 // karta staje bokiem tuż przed słowem „czerwono”
  const F1 = ZIE - 4
  const k1: Kl[] = [...nz.kad, dio(T(1, 'miga') - 0.05, 1.45), dio(ZIE, 1.2, -9), dio(s2 + 0.3, 1.08, -6)]
  const p1 = (d: DrukarkaFilm, t: number, st: 'g' | 'r' | null): Kadr => {
    const c = lot(t, k1)
    pusta(d)
    if (st) led(d, st)
    else mig(d, t, F1)
    nz.rys(d, c, t)
    return c
  }
  B.ujecie({ od: 0, doo: O1 + OBR / 2, styl: karta(null, O1), poza: (d, t) => { const c = p1(d, t, t < ZIE - 0.02 ? null : 'g'); return { kadr: c, ust: swiatlo(c) } } })
  const O2 = s2 - 0.3
  B.ujecie({ od: O1 + OBR / 2, doo: O2 + OBR / 2, styl: karta(O1, O2), poza: (d, t) => { const c = p1(d, t, 'r'); return { kadr: c, ust: swiatlo(c) } } })
  B.napis('na zielono', ZIE - 0.02, O1 + 0.06)
  B.napis('na czerwono', O1 + OBR - 0.1, O2 + 0.06)
  B.N.push({ od: ZIE, doo: O1 + 0.1, el: (t) => <Fala t={t} a={ZIE} x={960} y={540} r0={12} r1={330} kol={ZIEL} dl={0.5} /> })
  B.N.push({ od: O1 + OBR, doo: O1 + OBR + 0.6, el: (t) => <Fala t={t} a={O1 + OBR} x={960} y={540} r0={12} r1={330} kol={CZERW} dl={0.5} /> })
  B.dz('szum', nz.N + 0.1, 0.4)
  B.dz('lampka', ZIE, 0.9)
  obrot(O1)
  B.dz('lampka', O1 + OBR - 0.04, 0.9)

  // ═════ 2. Druga strona: drukarka i schemat pustej pamięci; na „oprogramowania” czerwień z wykrzyknika, BRAK PROGRAMU ═════
  const F2 = s2 - 4
  const [UX, UY] = [1376, 560]
  const BRA = T(2, 'brakuje') - 0.08
  const ZAL = Math.max(BRA + 0.42, T(2, 'oprogramowania') - 0.1)
  const BEZ = T(2, 'bez')
  const SLO = ZAL + 0.28
  const O3 = Math.max(SLO + 1.05, T(2, 'nie') - 0.16)
  const lewa = (t: number, a: Kl[], x = 510, y = 560) => wPunkt(lot(t, a), x, y)
  const cz = (t: number, az: number, el: number, dm: number): Kl => kl(t, K.calosc, { az, el, dm, cel: [0, YG * 0.5, 0] })
  B.ujecie({
    od: O2 + OBR / 2,
    doo: ZAL + 0.5,
    styl: karta(O2, null),
    poza: (d, t) => {
      const c = lewa(t, [cz(O2, -34, 24, 1.42), cz(ZAL + 0.4, -20, 27, 1.28)])
      pusta(d)
      mig(d, t, F2)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: O2 + OBR / 2, doo: ZAL + 0.34, el: (t) => <NaKarcie t={t} a={O2} b={null}><Svg><Uklad t={t} x={UX} y={UY} sk={k(t, O2 + OBR / 2, O2 + OBR + 0.2, OUT) * (1 - k(t, ZAL + 0.02, ZAL + 0.24, IO))} p={0} pusto="#6E8494" brak={k(t, BRA, BRA + 0.3, SPR)} /></Svg></NaKarcie> })
  const k2: Kl[] = [kl(ZAL, K.przod, { ...slowo, dm: 1.44 }), kl(O3 + OBR, K.przod, { ...slowo, az: -13, dm: 1.4 })]
  const w2 = haslo({ tx: 'BRAK PROGRAMU', ref: lot((SLO + O3) / 2, k2, { dryf: 0 }), szer: 0.8 })
  B.ujecie({
    od: ZAL,
    doo: O3 + OBR / 2,
    sc: (t) => (t > ZAL + 0.42 ? null : kolo(UX, UY, 1560 * k(t, ZAL, ZAL + 0.42, IO))),
    styl: karta(null, O3),
    poza: (d, t) => {
      const c = lot(t, k2)
      pusta(d)
      mig(d, t, F2)
      w2(d, c, oknoSlowa(t, SLO, O3 + 0.6), '#FFFFFF', { dy: -0.9 * (1 - k(t, SLO, SLO + 0.24, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  // na odwrocie czerwonej karty: drukarka stoi, etykiety nie ma, zostaje pusty obrys w miejscu wydruku
  const NIC = Math.max(T(2, 'nie') + 0.1, O3 + OBR - 0.02)
  const O4 = s3 - 0.3
  const p2c: Poza = (d, t) => {
    const c = lot(t, [kl(O3, K.wylot, { az: -28, el: 26, dm: H.t ? 1.42 : 1.34, cel: [0, YG * 0.42, H.WYL[2] - 1] }), kl(O4 + OBR, K.wylot, { az: -16, el: 27, dm: H.t ? 1.28 : 1.2, cel: [0, YG * 0.42, H.WYL[2] - 1] })])
    pusta(d)
    mig(d, t, F2)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: O3 + OBR / 2, doo: O4 + OBR / 2, styl: karta(O3, O4), poza: p2c })
  B.N.push({
    od: NIC,
    doo: O4 + OBR / 2,
    poza: p2c,
    el: (t, c) => {
      const v = k(t, NIC, NIC + 0.45, IO)
      const wy = k(t, T(2, 'jednej') - 0.05, T(2, 'jednej') + 0.2, SPR)
      const pkt = (x: number, s: number) => naEkran(c, [x, H.WYL[1] - 0.1 - 0.62 * s, H.WYL[2] + 0.35 + 0.78 * s])
      const P = [pkt(-5, 0.2), pkt(5, 0.2), pkt(5, 0.2 + 5 * v), pkt(-5, 0.2 + 5 * v)]
      const [sx, sy] = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]
      return (
        <NaKarcie t={t} a={null} b={O4}>
          <Svg>
            <path d={`M${P.map((q) => q.map((z) => z.toFixed(1)).join(' ')).join('L')}Z`} fill="rgba(255,255,255,.35)" stroke={CZERW} strokeWidth={8} strokeDasharray="26 18" strokeLinejoin="round" />
            {wy > 0.01 && <g transform={`translate(${sx} ${sy}) scale(${wy})`}><circle r={54} fill={CZERW} stroke="#FFFFFF" strokeWidth={9} /><path d="M-20 -20L20 20M20 -20L-20 20" stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" /></g>}
          </Svg>
        </NaKarcie>
      )
    },
  })
  B.napis('pamięć drukarki', T(2, 'pamięci') - 0.05, ZAL + 0.02, { x: UX })
  B.napis('bez oprogramowania nie drukuje', Math.max(O3 + OBR - 0.1, BEZ + 0.2), O4 + 0.06)
  obrot(O2)
  B.dz('dotyk', BRA + 0.1, 0.8)
  B.dz('uderzenie', ZAL + 0.14, 0.8)
  B.dz('uderzenie', SLO + 0.06, 1)
  obrot(O3)
  B.dz('uderzenie', T(2, 'jednej') + 0.02, 0.5)
  obrot(O4)

  // ═════ 3. Jeden wyjątek: ta sama dioda, a po drugiej stronie karty pamięć czeka na nowy program ═════
  const F3 = s3 - 4
  const O5 = T(3, 'drukarka') - 0.1
  const O6 = s4 - 0.3
  const p3a: Poza = (d, t) => { const c = lot(t, [dio(O4, 1.5, -14), dio(O5 + OBR, 1.2, -8)]); pusta(d); mig(d, t, F3); return { kadr: c, ust: swiatlo(c) } }
  B.ujecie({ od: O4 + OBR / 2, doo: O5 + OBR / 2, styl: karta(O4, O5), poza: p3a })
  const bly = (od: number, doo: number, faza: number) => { const o: [number, number][] = []; for (let i = Math.floor((od - faza) / 0.5); faza + i * 0.5 < doo; i++) { const a = faza + i * 0.5; if (a >= od) o.push([a, ((i % 2) + 2) % 2]) } return o }
  B.N.push({ od: O4 + OBR, doo: O5, el: (t) => <>{bly(O4 + OBR, O5 - 0.2, F3).map(([a, i]) => <Fala key={a} t={t} a={a} x={960} y={540} r0={12} r1={330} kol={i ? CZERW : ZIEL} dl={0.46} />)}</> })
  const CZE = T(3, 'czeka') - 0.06
  B.ujecie({
    od: O5 + OBR / 2,
    doo: O6 + OBR / 2,
    styl: karta(O5, O6),
    poza: (d, t) => {
      const c = lewa(t, [cz(O5, -18, 24, 1.4), cz(O6 + OBR, -32, 27, 1.26)])
      pusta(d)
      mig(d, t, F3)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: O5 + OBR / 2, doo: O6 + OBR / 2, el: (t) => <NaKarcie t={t} a={O5} b={O6}><Svg><Uklad t={t} x={UX} y={UY} sk={k(t, O5 + OBR / 2, O5 + OBR + 0.2, OUT)} p={0} pusto={miesz('#6E8494', ZOLTE, k(t, CZE, CZE + 0.2))} czeka={k(t, CZE, CZE + 0.3, SPR)} /></Svg></NaKarcie> })
  B.napis('jeden wyjątek', T(3, 'jeden') - 0.04, O5 + 0.02)
  B.napis('czeka na nowe oprogramowanie', CZE, O6 + 0.06, { x: UX })
  obrot(O5)
  B.dz('dotyk', CZE + 0.1, 0.8)
  obrot(O6)

  // ═════ 4. Dwie połowy kadru: z lewej trzymany przycisk wysuwu, z prawej włącznik; razem włączają tryb wgrywania ═════
  const PRZ = T(4, 'trzymać') - 0.05
  const WLA = T(4, 'włączaniu') + 0.12
  const O7 = s5 - 0.3
  const lew = () => 'M0 0H960V1080H0Z'
  const praw = () => 'M960 0H1920V1080H960Z'
  const szybko = (t: number) => { const f = (((t - WLA - 0.16) % 0.16) + 0.16) % 0.16; return f < 0.09 ? 1 : 0 }
  B.ujecie({
    od: O6 + OBR / 2,
    doo: O7 + OBR / 2,
    sc: lew,
    styl: karta(O6, O7, 1, 480),
    poza: (d, t) => {
      const c = wPunkt(lot(t, [kl(O6, K.panel, { az: -18, dm: 0.98, cel: H.GUZ.feed }), kl(O7 + OBR, K.panel, { az: -8, dm: 0.84, cel: H.GUZ.feed })]), 480, 560)
      pusta(d)
      d.wcisnij('feed', trzymaj(t, PRZ, O7 + 1))
      if (t > WLA + 0.16) led(d, t < WLA + 0.72 ? 'r' : ciag(t, WLA + 0.72, GR, 0)[0], t < WLA + 0.72 ? szybko(t) : ciag(t, WLA + 0.72, GR, 0)[1])
      else led(d, null)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const p4b: Poza = (d, t) => {
    const c = wPunkt(lot(t, [tyl(O6, 146, 1.3, 20), tyl(WLA, 159, 1.05), tyl(O7 + OBR, 163, 1.0)]), 1440, 560)
    pusta(d)
    d.zasilanie(1)
    d.wlacznik(k(t, WLA - 0.05, WLA + 0.03))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: O6 + OBR / 2 + 0.08, doo: O7 + OBR / 2, sc: praw, styl: karta(O6 + 0.08, O7, 1, 1440), poza: p4b })
  /** biała kreska między połowami */
  const Szew: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => <Svg op={k(t, a, a + 0.14) * (1 - k(t, b, b + 0.12))}><rect x={955} y={0} width={10} height={1080} fill="#FFFFFF" /></Svg>
  B.N.push({ od: O6 + OBR, doo: O7 + 0.12, el: (t) => <Szew t={t} a={O6 + OBR} b={O7} /> })
  B.napis('tryb wgrywania oprogramowania', Math.max(O6 + OBR - 0.06, T(4, 'tryb') - 0.04), PRZ - 0.08)
  B.napis('przycisk wysuwu trzymany', PRZ, O7 + 0.02, { x: 480 })
  B.napis('włączanie drukarki', WLA - 0.3, O7 + 0.02, { x: 1440 })
  B.dz('klik', PRZ, 1)
  B.dz('przelacznik', WLA, 1)
  B.dz('lampka', WLA + 0.16, 0.6)
  obrot(O7)

  // ═════ 5. Wyłącznik, a po drugiej stronie karty pudełko, które naciskało przycisk ═════
  const WYL = T(5, 'przełącznikiem') + 0.1
  const O8 = T(5, 'sprawdź') - 0.36
  const O9 = s6 - 0.3
  B.ujecie({
    od: O7 + OBR / 2,
    doo: O8 + OBR / 2,
    styl: karta(O7, O8),
    poza: (d, t) => {
      const c = lot(t, [tyl(O7, 142, 1.5, 24), tyl(WYL, 158, 1.05), tyl(O8 + OBR, 164, 0.98)])
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(1 - k(t, WYL - 0.05, WYL + 0.03))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const ZDE = T(5, 'nic') - 0.05
  const p5b: Poza = (d, t) => {
    const c = lot(t, [kl(O8, K.calosc, { az: -28, el: 34, dm: 0.96, cel: [0, YG * 0.9, H.GUZ.feed[2] - 3] }), kl(ZDE + 0.5, K.panel, { az: -16, el: 50, dm: 1.12, cel: H.GUZ.feed }), kl(O9 + OBR, K.panel, { az: -8, dm: 0.92, cel: H.GUZ.feed })])
    pusta(d)
    led(d, null)
    const u = k(t, ZDE, ZDE + 0.62, IN)
    if (u < 1) {
      const { g, poz, kat } = paczka(d, H.GUZ.feed, YG)
      g.position.set(poz[0] + 30 * u, poz[1] + 3.4 * Math.sin((Math.PI / 2) * k(t, ZDE, ZDE + 0.32, OUT)), poz[2])
      g.rotation.set(kat * (1 - k(t, ZDE, ZDE + 0.4)), 0.1 * k(t, ZDE, ZDE + 0.1) + 0.5 * u, 0, 'YXZ')
    }
    d.wcisnij('feed', 1 - k(t, ZDE + 0.02, ZDE + 0.14))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: O8 + OBR / 2, doo: O9 + OBR / 2, styl: karta(O8, O9), poza: p5b })
  B.R.push({ i: 'feed', od: ZDE + 0.5, doo: O9 - 0.02, poza: p5b })
  B.napis('wyłącz drukarkę', T(5, 'wyłącz') + 0.02, O8 + 0.06)
  B.napis('nic nie może naciskać przycisku', ZDE - 0.1, O9 + 0.06)
  B.dz('przelacznik', WYL, 1)
  obrot(O8)
  B.dz('powietrze', ZDE + 0.1, 0.6)
  B.dz('klik', ZDE + 0.12, 0.5)
  obrot(O9)

  // ═════ 6. Dwie połowy: z lewej włącznik, z prawej dioda; prawa karta odwraca się na żółtą i na zieloną ═════
  const WL6 = T(6, 'włącz') + 0.16
  const NIE6 = T(6, 'nie') - 0.05
  const DIO = T(6, 'dioda') - 0.32
  const OY = T(6, 'żółto') - OBR / 2 - 0.04
  const OZ = T(6, 'zielono') - OBR / 2 - 0.04
  const ZI7 = s7 + 0.6
  B.ujecie({
    od: O9 + OBR / 2,
    doo: ZI7 + 0.5,
    sc: lew,
    styl: karta(O9, null, 1, 480),
    poza: (d, t) => {
      const c = wPunkt(lot(t, [tyl(O9, 150, 1.25, 19), tyl(WL6, 159, 1.05), tyl(ZI7 + 0.4, 167, 0.95)]), 480, 560)
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(k(t, WL6 - 0.05, WL6 + 0.03))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const p6b: Poza = (d, t) => {
    const c = wPunkt(lot(t, [kl(O9, K.panel, { az: -16, dm: 0.94, cel: H.GUZ.feed }), kl(DIO, K.panel, { az: -10, dm: 0.86, cel: H.GUZ.feed })]), 1440, 560)
    pusta(d)
    led(d, 'y', k(t, WL6 + 0.12, WL6 + 0.2))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: O9 + OBR / 2 + 0.08, doo: DIO + OBR / 2, sc: praw, styl: karta(O9 + 0.08, DIO, 1, 1440), poza: p6b })
  // przed słowem „żółto” zbliżenie diody jeszcze bez koloru w napisie, potem żółta i zielona strona karty
  const strona = (a: number, b: number | null, st: 'y' | 'g', doo: number) => B.ujecie({
    od: a + OBR / 2,
    doo,
    sc: praw,
    styl: karta(a, b, 1, 1440),
    poza: (d, t) => {
      const c = wPunkt(lot(t, [dio(a, 1.3, -14), dio(a + 2.4, 1.02, -6)]), 1440, 540)
      pusta(d)
      led(d, st)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const maY = OY > DIO + OBR + 0.12
  strona(DIO, OZ, 'y', OZ + OBR / 2)
  strona(OZ, null, 'g', ZI7 + 0.5)
  B.N.push({ od: NIE6, doo: DIO - 0.02, poza: p6b, el: (t, c) => <Zakaz t={t} od={NIE6} doo={DIO - 0.02} kadr={c} p={H.GUZ.feed} r={170} /> })
  B.N.push({ od: O9 + OBR, doo: ZI7 + 0.1, el: (t) => <Szew t={t} a={O9 + OBR} b={ZI7} /> })
  B.napis('włącz drukarkę', T(6, 'włącz') - 0.02, DIO + 0.06, { x: 480 })
  B.napis('nie dotykaj przycisku', NIE6 + 0.04, DIO + 0.06, { x: 1440 })
  B.napis('najpierw żółta', maY ? T(6, 'żółto') - 0.1 : DIO + OBR, OZ + 0.06, { x: 1440 })
  B.napis('po chwili zielona', T(6, 'zielono') - 0.02, ZI7 + 0.04, { x: 1440 })
  B.N.push({ od: T(6, 'żółto') - 0.1, doo: OZ, el: (t) => <Fala t={t} a={T(6, 'żółto') - 0.1} x={1440} y={540} r0={12} r1={300} kol={ZOLTE} dl={0.5} /> })
  B.N.push({ od: OZ + OBR, doo: ZI7 + 0.1, el: (t) => <Fala t={t} a={OZ + OBR} x={1440} y={540} r0={12} r1={300} kol={ZIEL} dl={0.5} /> })
  B.dz('przelacznik', WL6, 1)
  B.dz('uderzenie', NIE6 + 0.3, 0.5)
  obrot(DIO)
  B.dz('lampka', T(6, 'żółto') - 0.1, 0.8)
  obrot(OZ)
  B.dz('lampka', OZ + OBR, 0.9)

  // ═════ 7. Zielone zalanie z diody, GOTOWE i etykieta na próbę ═════
  const DR7 = T(7, 'wydrukuj') + 0.05
  const O10 = s8 - 0.3
  const k7: Kl[] = [
    kl(ZI7 - 0.1, K.przod, { ...slowo, el: 10, dm: 1.46 }),
    kl(DR7, K.przod, { ...slowo, el: 10, az: -12, dm: 1.41 }),
    kl(O10 + OBR, K.przod, { ...slowo, el: 10, az: -15, dm: 1.37 }),
  ]
  const w7 = haslo({ tx: 'GOTOWE', ref: lot(DR7, k7, { dryf: 0 }), szer: 0.72 })
  B.ujecie({
    od: ZI7,
    doo: O10 + OBR / 2,
    sc: (t) => (t > ZI7 + 0.4 ? null : kolo(1440, 540, 1580 * k(t, ZI7, ZI7 + 0.4, IO))),
    styl: karta(null, O10),
    poza: (d, t) => {
      const c = lot(t, k7)
      const p = 5.4 * k(t, DR7, DR7 + 0.8, (x) => x)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      led(d, 'g')
      w7(d, c, oknoSlowa(t, ZI7 + 0.26, O10 + 0.6), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI7 + 0.26, ZI7 + 0.5, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('uderzenie', ZI7 + 0.26, 1)
  B.dz('druk', DR7, 0.45, { dl: 0.8 })
  obrot(O10)

  // ═════ 8. Wgrywanie: program wypełnia układ pole po polu, włącznika nie wolno wtedy ruszyć ═════
  const WG = Math.max(O10 + OBR + 0.1, T(8, 'nowe') - 0.1)
  const NW8 = T(8, 'wyłączaj') - 0.12
  const SK8 = T(8, 'skończy') + 0.1
  const O11 = s9 - 0.3
  const p8: Poza = (d, t) => {
    const c = lewa(t, [tyl(O10, 146, 1.6, 22), tyl(NW8, 157, 1.2), tyl(O11 + OBR, 163, 1.08)], 480, 560)
    pusta(d)
    d.zasilanie(1)
    d.usb(1)
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: O10 + OBR / 2, doo: O11 + OBR / 2, styl: karta(O10, O11), poza: p8 })
  B.N.push({ od: NW8, doo: O11, poza: p8, el: (t, c) => <Zakaz t={t} od={NW8} doo={O11} kadr={c} p={H.ZL.wlacznik} r={180} /> })
  B.N.push({ od: O10 + OBR / 2, doo: O11 + OBR / 2, el: (t) => <NaKarcie t={t} a={O10} b={O11}><Svg><Uklad t={t} x={UX} y={UY} sk={k(t, O10 + OBR / 2, O10 + OBR + 0.2, OUT)} p={k(t, WG, SK8, (x) => x)} pusto="#6E8494" gotowe={k(t, SK8, SK8 + 0.24, SPR)} /></Svg></NaKarcie> })
  B.napis('wgrywanie oprogramowania', T(8, 'wgrywasz'), O11 + 0.06, { x: UX })
  B.napis('nie wyłączaj drukarki', NW8, O11 - 0.02, { x: 480 })
  for (let i = 1; i < 20; i += 3) B.dz('dotyk', lerp(WG, SK8, i / 20), 0.4)
  B.dz('uderzenie', NW8 + 0.3, 0.6)
  B.dz('lampka', SK8 + 0.04, 0.8)
  obrot(O11)

  // ═════ 9. Miganie wróciło: karta zielona, karta czerwona, czerwone zalanie i DO SERWISU ═════
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  const F9 = T(9, 'zielono') - 4
  const ZA9 = T(9, 'pamięć') - 0.12
  const W9 = Math.max(ZA9 + 0.3, T(9, 'trzeba') - 0.05)
  const O12 = T(9, 'czerwono') - OBR / 2 - 0.02
  const k9: Kl[] = [dio(O11, 1.5, -14), dio(O12, 1.25, -9), dio(ZA9, 1.12, -7), kl(ZA9 + 0.5, K.przod, { ...slowo, dm: 1.44 }), kl(q.zgl + 0.4, K.przod, { ...slowo, az: -13, dm: 1.4 })]
  const w9 = haslo({ tx: 'DO SERWISU', ref: lot((W9 + q.zgl) / 2, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number, st: 'g' | 'r' | null): Kadr => {
    const c = lot(t, k9)
    pusta(d)
    if (st) led(d, st)
    else mig(d, t, F9)
    w9(d, c, oknoSlowa(t, W9, q.zgl - 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, W9, W9 + 0.24, OUT)) })
    return c
  }
  B.ujecie({ od: O11 + OBR / 2, doo: O12 + OBR / 2, styl: karta(O11, O12), poza: (d, t) => { const c = p9(d, t, t < T(9, 'zielono') - 0.05 ? null : 'g'); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: O12 + OBR / 2, styl: karta(O12, null), poza: (d, t) => { const c = p9(d, t, 'r'); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZA9, sc: (t) => (t > ZA9 + 0.4 ? null : kolo(960, 540, 1110 * k(t, ZA9, ZA9 + 0.4, IO))), poza: (d, t) => { const c = p9(d, t, t < ZA9 + 0.5 ? 'r' : null); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('dalej miga', T(9, 'dalej') + 0.02, O12 + 0.06)
  obrot(O12)
  B.dz('lampka', T(9, 'zielono'), 0.8)
  B.dz('uderzenie', ZA9 + 0.12, 0.8)
  B.dz('uderzenie', W9 + 0.06, 1)
  scenaKoncowa(B, { ...q, p: H.LED, reszta: (d) => d.barwiaca({}) })
  return q
}

export const Gk420dPamiecFlash = utworzFilm('GK420d', film)
export const Gk420tPamiecFlash = utworzFilm('GK420t', film)
export const Gc420dPamiecFlash = utworzFilm('GC420d', film)
export const Gc420tPamiecFlash = utworzFilm('GC420t', film)
