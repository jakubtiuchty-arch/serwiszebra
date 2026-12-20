import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { wysun } from './Docisk'
import { CZERW, IOQ, SPR, czerwono, jasno, lot, type Kl } from './Film'
import { ET_X, POKR, SKOK, SZER, tor, type Drukarka } from './model'
import { SPOD, ZIEL, cien, czyscGlowice, haslo, oknoSlowa, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// ZT111: druk blady z jednej strony.
// Motyw: dwie strony kadru. Lewa połowa obrazu to lewa strona etykiety, prawa to prawa. Przy obu brzegach stoją złote słupy:
// wysokość słupa to nacisk z tej strony, potem pozycja pokrętła. Równe słupy łączy na końcu linia od brzegu do brzegu.

const ZLOTO = '#F2B21B'
const SLUP = 216 // szerokość słupa przy brzegu kadru
/** wierzch słupa dla pozycji pokrętła v (1–4), px od góry */
const wierzch = (v: number) => 1080 - (130 + 200 * v)
const BLADE = { od: -1e6, l: 0.08, p: 1 }
const BLADE_P = { od: -1e6, l: 1, p: 0.03 }
const wPunkt = (c: Kadr, x: number, y: number): Kadr => ({ ...wBok(c, (x - 960) / 1920), dy: (c.dy ?? 0) + (y - 540) / 1080 })

type Slup = { v: number; kol?: string; napis?: string | null; pod?: string; kr?: number }
/** złoty słup przy lewym (0) albo prawym (1) brzegu kadru */
const Slupek: React.FC<{ i: 0 | 1; s: Slup }> = ({ i, s: { v, kol = ZLOTO, napis, pod, kr = 1 } }) => {
  const y = wierzch(v)
  return (
    <div style={{ position: 'absolute', left: i ? 1920 - SLUP : 0, top: y, width: SLUP, height: 1100 - y, background: kol }}>
      {napis && <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 150, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.03em', color: TUSZ, opacity: kr }}>{napis}</div>}
      {pod && <div style={{ position: 'absolute', left: 0, right: 0, top: 190, textAlign: 'center', fontSize: 32, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em', color: TUSZ }}>{pod}</div>}
    </div>
  )
}
/** linia od słupa do jego pokrętła */
const Nitka: React.FC<{ a: [number, number]; b: [number, number]; u: number }> = ({ a, b, u }) => (
  <g>
    <line x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], u)} y2={lerp(a[1], b[1], u)} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
    <line x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], u)} y2={lerp(a[1], b[1], u)} stroke={TUSZ} strokeWidth={5} strokeLinecap="round" />
    {u > 0.98 && <circle cx={b[0]} cy={b[1]} r={9} fill={TUSZ} stroke="#FFFFFF" strokeWidth={4} />}
  </g>
)
const Svg: React.FC<{ children: React.ReactNode; op?: number }> = ({ children, op = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>
    {children}
  </svg>
)
const POL = [`M0 0H960V1080H0Z`, `M960 0H1920V1080H960Z`]
const srodek = (x = 960, w = 10) => <div style={{ position: 'absolute', left: x - w / 2, top: 0, width: w, height: 1080, background: '#FFFFFF' }} />

const blado = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)

  // ═════ 1. Jedna etykieta, dwie połowy kadru: z lewej blada, z prawej czarna; kadr się rozsuwa, za nim drukarka ═════
  const bld = T(1, 'blado')
  const str = T(1, 'strony')
  const s2 = S(2)
  const ROZ = 1.14
  const k0: Kl[] = [
    { t: 0, az: -7, el: 60, d: 24, cel: [0, 10, 0], fov: 30 },
    { t: ROZ + 0.5, az: 0, el: 66, d: 18.6, cel: [0, 10, 0.4], fov: 30 },
  ]
  const k1: Kl[] = [
    { t: ROZ - 0.2, az: -26, el: 9, d: 84, cel: [0, 17, 2], fov: 28 },
    { t: 1.8, az: -14, el: 6, d: 100, cel: [0, 20, 0], fov: 28 },
    { t: bld, az: -7, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: str + 0.12, az: -1, el: 5, d: 104, cel: [0, 23.2, 0], fov: 28 },
    { t: str + 0.72, az: 4, el: 34, d: 34, cel: [1.9, 10.4, 20.4], fov: 28 },
    { t: s2 + 0.3, az: 6, el: 37, d: 30, cel: [1.9, 10.2, 20.8], fov: 28 },
  ]
  const s1 = haslo({ tx: 'BLADO', ref: lot(bld + 0.4, k1, { dryf: 0 }), szer: 0.62 })
  const ZAL = bld - 0.36
  const P1 = 2 * SKOK
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const p = wysun(t, ROZ + 0.1, bld + 0.1, P1)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'druk', ugiecie: 0.86 - 0.1 * drga(t, bld + 0.1, 5, 6) })
    d.wydruk.gestosc(BLADE)
    s1(d, c, oknoSlowa(t, bld + 0.02, str + 0.16), '#FFFFFF', { dy: -0.9 * (1 - k(t, bld + 0.02, bld + 0.3, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: ZAL, krag: { p: [-2.4, 11.4, 21.4], dl: 0.38 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  for (const i of [0, 1] as const) {
    B.ujecie({
      od: 0,
      doo: ROZ + 0.42,
      sc: () => POL[i],
      styl: (t) => ({ transform: `translateX(${((i ? 962 : -962) * k(t, ROZ, ROZ + 0.42, Easing4)).toFixed(1)}px)` }),
      poza: (d, t) => {
        tylkoPustka(d)
        d.tasmy[0].ustaw(-13, 13, (s) => [s, 10], -5.2, 3 + 15 * t - 3.4 * t * t, 'druk')
        d.tasmy[0].gestosc(BLADE)
        d.tasmy[0].g.visible = true
        return { kadr: lot(t, k0), ust: jasno({ podloga: false, cienR: 14, cienCel: [0, 10, 0] }) }
      },
    })
  }
  B.N.push({ od: 0.3, doo: ROZ, el: (t) => <div style={{ position: 'absolute', left: 955, top: 0, width: 10, height: 1080 * k(t, 0.3, 0.72, IO), background: ZLOTO }} /> })
  B.dz('napiecie', 0.3, 0.4)
  B.podpis('blado', (t) => [-1.6, 10.9 + 0 * t, 21.6], str + 0.5, s2 - 0.14, -330, -250)
  B.podpis('wyraźnie', [5.9, 10.9, 21.6], str + 0.62, s2 - 0.14, 360, -250)
  B.dz('druk', 0, 0.5, { dl: 1.1 })
  B.dz('wysun', ROZ + 0.16, 0.6)
  B.dz('druk', ROZ + 0.2, 0.4, { dl: 0.95 })
  B.dz('lampka', ZAL, 0.8)
  B.dz('uderzenie', bld + 0.04, 1)
  B.dz('szum', str + 0.4, 0.4)

  // ═════ 2. Głowica jak huśtawka: prawa strona naciska mocniej, lewa słabiej; słupy przy brzegach i cały kadr się przechylają ═════
  const doc = T(2, 'dociska')
  const nie = T(2, 'nierówno')
  const moc = T(2, 'mocniej')
  const slab = T(2, 'słabiej')
  const s3 = S(3)
  const prz = (t: number) => 5.2 * k(t, nie - 0.04, nie + 0.36, SPR) + 1.6 * impuls(t, moc - 0.04, 0.4)
  const k2: Kl[] = [
    { t: s2 - 0.1, az: -8, el: 24, d: 52, cel: [2, 13, 16], fov: 28 },
    { t: doc, az: -3, el: 12, d: 42, cel: [2, 14, 17], fov: 28 },
    { t: moc, az: 5, el: 12, d: 37, cel: [2.6, 13.8, 17], fov: 28 },
    { t: slab, az: -3, el: 13, d: 36, cel: [1.6, 13.8, 17], fov: 28 },
    { t: s3 + 0.2, az: 2, el: 12, d: 39, cel: [1.9, 14, 17], fov: 28 },
  ]
  B.ujecie({
    od: s2,
    krag: { p: [-1.6, 10.9, 21.6], dl: 0.38 },
    poza: (d, t) => {
      d.obudowa(false)
      d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.prowadnica.visible = false
      const g = 4.4 * k(t, s2 + 0.1, s2 + 0.8, IO) * (1 - k(t, doc - 0.22, doc, IN))
      d.glowica.position.y += g + 0.1 * drga(t, doc, 8, 9)
      d.glowica.rotation.z = -0.034 * k(t, nie - 0.04, nie + 0.36, SPR) - 0.008 * impuls(t, moc - 0.04, 0.4)
      const p = P1 + wysun(t, doc + 0.1, s3 + 0.2, 3 * SKOK)
      d.etykiety({ posuw: p, wystaje: 2.4 + p - P1, druk: 'druk', ugiecie: 0.7, od: -9 })
      d.rolka.visible = false
      d.wydruk.gestosc(BLADE)
      const c = lot(t, k2)
      return { kadr: { ...c, gora: pochyl(c, prz(t)) }, ust: jasno({ podloga: false, cienR: 16, cienCel: [2, 13, 17] }) }
    },
  })
  const v2 = (i: number) => (t: number) => {
    const we = k(t, doc - 0.04, doc + 0.24, SPR)
    const b = lerp(-0.9, 2, we)
    const n = k(t, nie - 0.04, nie + 0.4, SPR)
    const w = k(t, s3 - 0.16, s3 + 0.14, IN)
    const x = i ? b + 1.7 * n + 0.22 * impuls(t, moc - 0.04, 0.4) : b - 1.1 * n - 0.4 * k(t, slab - 0.04, slab + 0.3, OUT)
    return lerp(x, -0.9, w)
  }
  B.N.push({ od: doc - 0.06, doo: s3 + 0.16, el: (t) => ([0, 1] as const).map((i) => <Slupek key={i} i={i} s={{ v: v2(i)(t) }} />) })
  B.napis('mocniej', moc - 0.04, s3 - 0.16, { x: 1490, y: 150, rozm: 66 })
  B.napis('słabiej', slab - 0.04, s3 - 0.16, { x: 400, y: 850, rozm: 66 })
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('prasa', doc, 1)
  B.dz('uderzenie', doc + 0.02, 0.6)
  B.dz('napiecie', nie + 0.04, 0.6)
  B.dz('klik', moc, 0.6)
  B.dz('klik', slab, 0.4)

  // ═════ 3. Pokrywa i dwa żółte pokrętła; kadr dzieli się na stronę ścianki i stronę dźwigni ═════
  const otw = T(3, 'otwórz')
  const dwo = T(3, 'dwoma')
  const zol = T(3, 'żółtymi')
  const wew = T(3, 'wewnętrzne')
  const zew = T(3, 'zewnętrzne')
  const s4 = S(4)
  const KUR = s4 - 0.06 // połowy rozsuwają się na boki
  const k3: Kl[] = [
    { t: s3 - 0.1, az: 30, el: 9, d: 96, cel: [1, 16, 0], fov: 27 },
    { t: otw + 0.4, az: 38, el: 12, d: 116, cel: [0, 20.6, 0], fov: 27 },
    { t: dwo, az: 24, el: 13, d: 62, cel: [2, 17, 12], fov: 27 },
    { t: zol + 0.2, az: 12, el: 14, d: 37, cel: [2, 16, 16], fov: 27 },
    { t: wew - 0.1, az: 8, el: 13, d: 34, cel: [2, 16, 16.6], fov: 27 },
    { t: zew + 0.3, az: 14, el: 13, d: 33, cel: [3.4, 16, 16.6], fov: 27 },
  ]
  const kW: Kl[] = [
    { t: wew - 0.1, az: 36, el: 11, d: 26, cel: [-1.7, 16.3, 17], fov: 27 },
    { t: wew + 0.5, az: 27, el: 11, d: 18, cel: [-1.9, 16.3, 17], fov: 27 },
    { t: s4 + 0.4, az: 16, el: 12, d: 16.5, cel: [-1.9, 16.3, 17], fov: 27 },
  ]
  const kZ: Kl[] = [
    { t: zew - 0.1, az: 24, el: 12, d: 27, cel: [6, 16.3, 17], fov: 27 },
    { t: zew + 0.5, az: 36, el: 12, d: 20, cel: [6.6, 16.3, 17], fov: 27 },
    { t: s4 + 0.4, az: 46, el: 13, d: 18.5, cel: [6.8, 16.3, 17], fov: 27 },
  ]
  const OBW = wew + 0.62
  const OBZ = zew + 0.56
  const pok3 = (d: Drukarka, t: number) => {
    const ob = k(t, zol, zol + 0.36, IO) - k(t, zol + 0.5, zol + 0.86, IO)
    d.docisk(2 + ob + k(t, OBW - 0.34, OBW, IO), 2 + ob + k(t, OBZ - 0.34, OBZ, IO))
    for (const p of d.pokretla) p.scale.setScalar(1 + 0.12 * impuls(t, zol, 0.36))
  }
  const wnetrze3 = (d: Drukarka, t: number) => {
    d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
    d.etykiety({ posuw: 10.6, wystaje: 2.4, druk: 'druk', ugiecie: 0.75 })
    d.wydruk.gestosc(BLADE)
    pok3(d, t)
  }
  B.ujecie({
    od: s3,
    krag: { p: [2, 15.4, 18], dl: 0.38 },
    poza: (d, t) => {
      wnetrze3(d, t)
      const c = lot(t, k3)
      return { kadr: wPunkt(c, lerp(960, 1440, k(t, wew - 0.1, wew + 0.4, IO)), 540), ust: jasno(cien(c)) }
    },
  })
  // pierścienie wskazują oba pokrętła, zanim kadr się podzieli
  B.N.push({
    od: dwo,
    doo: wew + 0.06,
    el: (t, c) => (
      <Svg op={1 - k(t, wew - 0.12, wew + 0.04)}>
        {POKR.map((p, i) => {
          const [x, y] = naEkran(c, [p.x, p.y, p.z])
          const u = k(t, zol + 0.06 + 0.1 * i, zol + 0.36 + 0.1 * i, SPR)
          return u > 0 && <circle key={i} cx={x} cy={y} r={128 * u} fill="none" stroke={TUSZ} strokeWidth={10} />
        })}
      </Svg>
    ),
  })
  const szt = (t: number) => k(t, KUR, KUR + 0.44, Easing4)
  ;([[wew, kW, 480], [zew, kZ, 1440]] as const).forEach(([od, kl, sx], i) => {
    B.ujecie({
      od: od - 0.08,
      sc: () => POL[i],
      doo: KUR + 0.44,
      styl: (t) => ({ transform: `translateX(${((i ? 1 : -1) * 962 * (1 - k(t, od - 0.08, od + 0.34, OUT) + szt(t))).toFixed(1)}px)` }),
      poza: (d, t) => {
        wnetrze3(d, t)
        const c = lot(t, kl)
        return { kadr: wPunkt(c, sx, 560), ust: jasno({ tlo: i ? '#E9DFC2' : '#DCE3E6', cienR: 14, cienCel: [2, 15, 16], cien: 0.2 }) }
      },
    })
  })
  B.N.push({ od: wew - 0.08, doo: KUR, el: (t) => srodek(lerp(-10, 960, k(t, wew - 0.08, wew + 0.34, OUT))) })
  B.napis('żółte pokrętła', zol - 0.04, wew - 0.2)
  B.napis('wewnętrzne: przy ściance', wew + 0.1, KUR - 0.02, { x: 480, rozm: 54 })
  B.napis('zewnętrzne: przy dźwigni', zew + 0.1, KUR - 0.02, { x: 1440, rozm: 54 })
  B.dz('szum', s3, 0.4)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('pokretlo', zol + 0.36, 0.9)
  B.dz('wysun', wew, 0.5)
  B.dz('pokretlo', OBW, 0.9)
  B.dz('wysun', zew, 0.5)
  B.dz('pokretlo', OBZ, 0.9)

  // ═════ 4–5. Szerokość etykiet: miarka na etykiecie, pozycje pokręteł jako dwa słupy ═════
  const dz9 = T(4, 'dziewięć')
  const wie = T(4, 'więcej')
  const oba = T(4, 'oba')
  const dwa = T(4, 'dwa')
  const s5 = S(5)
  const wez = T(5, 'węższe')
  const wyz = T(5, 'wyżej')
  const niz = T(5, 'niżej')
  const piec = T(5, 'pięciu')
  const trz = T(5, 'trzy')
  const jed = T(5, 'jeden')
  const s6 = S(6)
  const k4: Kl[] = [
    { t: KUR - 0.1, az: -10, el: 40, d: 46, cel: [1.9, 12, 19], fov: 28 },
    { t: dz9, az: -4, el: 34, d: 34, cel: [1.9, 12.4, 19.4], fov: 28 },
    { t: oba, az: 3, el: 25, d: 33, cel: [1.9, 13.8, 18.6], fov: 28 },
    { t: s5, az: 5, el: 23, d: 32, cel: [1.9, 14, 18.6], fov: 28 },
    { t: wyz, az: -3, el: 26, d: 33, cel: [1.9, 13.6, 18.8], fov: 28 },
    { t: piec, az: -5, el: 29, d: 33, cel: [1.9, 13.2, 19], fov: 28 },
    { t: trz, az: 2, el: 24, d: 31.5, cel: [1.9, 14, 18.6], fov: 28 },
    { t: s6 + 0.2, az: 4, el: 24, d: 31, cel: [1.9, 14, 18.6], fov: 28 },
  ]
  const szer = (t: number) => {
    let w = SZER
    w = lerp(w, 9, k(t, dz9 - 0.05, dz9 + 0.4, IOQ))
    w = lerp(w, SZER, k(t, wie - 0.06, wie + 0.4, IOQ))
    w = lerp(w, 7.6, k(t, wez - 0.05, wez + 0.6, IOQ))
    return lerp(w, 5, k(t, piec - 0.1, piec + 0.4, IOQ))
  }
  const OB = 0.34
  const vW = (t: number) => [[1, oba, 2], [2, wyz, 2.5], [2.5, trz - 0.1, 3]].reduce((v, [, a, b]) => lerp(v, b, k(t, a, a + OB, IO)), 1)
  const vZ = (t: number) => [[3, oba + 0.1, 2], [2, niz, 1.5], [1.5, jed - 0.1, 1]].reduce((v, [, a, b]) => lerp(v, b, k(t, a, a + OB, IO)), 3)
  const PO = tor(4.9, 0.6)
  B.ujecie({
    od: KUR - 0.02,
    poza: (d, t) => {
      d.obudowa(false)
      d.kalka.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 4.2, wystaje: 4.6, druk: 'puste', szer: szer(t), ugiecie: 0.6 })
      d.docisk(vW(t), vZ(t))
      return { kadr: lot(t, k4, { dryf: 0.6 }), ust: jasno({ podloga: false, cienR: 15, cienCel: [1, 14, 15] }) }
    },
  })
  // połówki ze sceny 3 mają rozsunąć się nad tym ujęciem
  const polowy = B.U.splice(B.U.length - 3, 2)
  B.U.push(...polowy)
  const SL0 = KUR + 0.3
  const wjazd = (t: number, v: number) => lerp(-0.9, v, k(t, SL0, SL0 + 0.36, SPR))
  const cyf = (t: number, a: number, b: number) => k(t, a, a + 0.08) * (1 - k(t, b - 0.08, b))
  B.N.push({
    od: SL0,
    doo: s6 + 0.2,
    el: (t, c) => {
      const wy = k(t, s6 - 0.14, s6 + 0.16, IN)
      const a = { v: lerp(wjazd(t, vW(t)), -0.9, wy), napis: t < wez ? '2' : '3', kr: t < wez ? cyf(t, oba + 0.14, wez) : cyf(t, trz + 0.04, 99), pod: 'wewnętrzne' }
      const b = { v: lerp(wjazd(t, vZ(t)), -0.9, wy), napis: t < wez ? '2' : '1', kr: t < wez ? cyf(t, oba + 0.24, wez) : cyf(t, jed + 0.04, 99), pod: 'zewnętrzne' }
      const u = k(t, oba - 0.3, oba, IO)
      const zn = 1 - k(t, s6 - 0.2, s6 - 0.08)
      // miarka szerokości pod brzegiem etykiety
      const [L, P] = [ET_X, ET_X + szer(t)].map((x) => naEkran(c, [x, PO[1], PO[0]]))
      const m = k(t, T(4, 'szerokości') - 0.1, T(4, 'szerokości') + 0.3, OUT)
      const y = Math.max(L[1], P[1]) + 34
      const sx = (L[0] + P[0]) / 2
      const pol = ((P[0] - L[0]) / 2) * m
      const opis = t < piec - 0.1 ? (t > dz9 - 0.06 && t < wez + 0.1 ? (t < wie - 0.04 ? '9 cm' : '9 cm i więcej') : null) : '5 cm'
      const strz = (x: number, a0: number, gora: boolean) => {
        const q = k(t, a0 - 0.04, a0 + 0.2, SPR) * (1 - k(t, trz - 0.3, trz - 0.16))
        const yy = wierzch(gora ? vW(t) : vZ(t)) + 92
        const h = gora ? -1 : 1
        return q > 0 && <path d={`M${x} ${yy - 44 * h * -1 * -1}v${88 * h}m-40 ${-40 * h}l40 ${40 * h}l40 ${-40 * h}`} fill="none" stroke={TUSZ} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={q} />
      }
      return (
        <>
          {m > 0 && (
            <Svg op={zn}>
              <path d={`M${sx - pol} ${y - 20}V${y + 20}M${sx - pol} ${y}H${sx + pol}M${sx + pol} ${y - 20}V${y + 20}`} stroke={TUSZ} strokeWidth={8} strokeLinecap="round" fill="none" />
            </Svg>
          )}
          {opis && <div style={{ position: 'absolute', left: sx, top: y + 30, transform: 'translateX(-50%)', fontSize: 70, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1, color: TUSZ, whiteSpace: 'pre', opacity: zn }}>{opis}</div>}
          <Slupek i={0} s={a} />
          <Slupek i={1} s={b} />
          <Svg op={zn}>
            {u > 0 && <Nitka a={[SLUP, wierzch(a.v) + 70]} b={naEkran(c, [POKR[0].x - 0.6, POKR[0].y + 0.2, POKR[0].z + 0.9])} u={u} />}
            {u > 0 && <Nitka a={[1920 - SLUP, wierzch(b.v) + 70]} b={naEkran(c, [POKR[1].x + 0.6, POKR[1].y + 0.2, POKR[1].z + 0.9])} u={u} />}
            {strz(SLUP / 2, wyz, true)}
            {strz(1920 - SLUP / 2, niz, false)}
          </Svg>
        </>
      )
    },
  })
  B.napis('oba na 2', dwa - 0.06, s5 - 0.02)
  B.napis('węższe etykiety', wez - 0.06, wyz + 0.5)
  B.napis('wewnętrzne 3, zewnętrzne 1', trz - 0.06, s6 - 0.1)
  B.dz('wysun', KUR + 0.14, 0.5)
  B.dz('nasun', SL0 + 0.2, 0.4)
  B.dz('wysun', dz9 + 0.2, 0.4)
  B.dz('wysun', wie + 0.2, 0.4)
  B.dz('pokretlo', oba + OB, 1)
  B.dz('klik', oba + 0.1 + OB, 0.6)
  B.dz('wysun', wez + 0.26, 0.5)
  B.dz('pokretlo', wyz + OB, 0.9)
  B.dz('pokretlo', niz + OB, 0.9)
  B.dz('wysun', piec + 0.16, 0.5)
  B.dz('pokretlo', trz - 0.1 + OB, 1)
  B.dz('pokretlo', jed - 0.1 + OB, 1)

  // ═════ 6. Wydruk próbny: lewa połowa kadru dla bladej lewej, prawa dla bladej prawej ═════
  const wyd = T(6, 'wydrukuj')
  const lew = T(6, 'blado')
  const prk = T(6, 'przekręć')
  const jdn = T(6, 'jedną')
  const prw = T(6, 'blado', 2)
  const ze6 = T(6, 'zewnętrzne')
  const s7 = S(7)
  const OKW = jdn + 0.3
  const OKZ = ze6 + 0.36
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -34, el: 11, d: 92, cel: [0, 15.6, 2], fov: 28 },
    { t: wyd, az: -24, el: 12, d: 84, cel: [0, 15.2, 4], fov: 28 },
    { t: lew, az: -6, el: 24, d: 52, cel: [1.4, 12.6, 16], fov: 28 },
    { t: prw + 0.3, az: 4, el: 24, d: 46, cel: [1.8, 12.4, 17], fov: 28 },
  ]
  B.ujecie({
    od: s6 - 0.04,
    krag: { p: [2, 12, 22], dl: 0.4 },
    poza: (d, t) => {
      const p = wysun(t, wyd - 0.06, T(6, 'etykietę') + 0.5, 2 * SKOK)
      d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'druk', ugiecie: 0.86 - 0.1 * drga(t, T(6, 'etykietę') + 0.5, 5, 6) })
      d.wydruk.gestosc({ od: -1e6, l: 0.75, p: 0.75 })
      const c = lot(t, k6)
      return { kadr: wPunkt(c, lerp(960, 1420, k(t, lew - 0.1, lew + 0.36, IO)), 540), ust: jasno(cien(c)) }
    },
  })
  const DR = [OKW + 0.04, OKZ + 0.02] // od kiedy wychodzi poprawiona etykieta
  const DRK = [prw + 0.1, s7 - 0.04]
  const k6h = (a: number, b: number, zn: number): Kl[] => [
    { t: a - 0.1, az: 12 * zn, el: 46, d: 37, cel: [1.85, 11.4, 20], fov: 28 },
    { t: (a + b) / 2, az: 5 * zn, el: 36, d: 35, cel: [1.85, 13, 19.2], fov: 28 },
    { t: b, az: 2 * zn, el: 40, d: 35.5, cel: [1.85, 12.2, 19.6], fov: 28 },
  ]
  const K6 = [k6h(lew, prw + 0.4, -1), k6h(prw, s7, 1)]
  const KON6 = s7 + 0.02
  ;([lew, prw] as const).forEach((od, i) => {
    const sx = i ? 1332 : 588
    B.ujecie({
      od: od - 0.1,
      doo: KON6 + 0.42,
      sc: () => POL[i],
      styl: (t) => ({ transform: `translateX(${((i ? 1 : -1) * 962 * (1 - k(t, od - 0.1, od + 0.3, OUT) + k(t, KON6, KON6 + 0.42, Easing4))).toFixed(1)}px)` }),
      poza: (d, t) => {
        d.obudowa(false)
        d.kalka.visible = d.wieszak.visible = false
        const p = 2 * SKOK + wysun(t, DR[i], DRK[i], SKOK)
        d.etykiety({ posuw: p, wystaje: p - 2 * SKOK + 5.2, druk: 'druk', ugiecie: 0.5 })
        d.wydruk.gestosc(i ? BLADE_P : BLADE, { od: 2 * SKOK + 0.35, l: 1, p: 1 })
        const o = 0.5 * k(t, (i ? OKZ : OKW) - 0.36, i ? OKZ : OKW, IO) // skala 1–4 co pół: jedna pozycja = 0,5
        d.docisk(i ? 2 : 2 + o, i ? 2 + o : 2)
        const c = lot(t, K6[i])
        return { kadr: wPunkt(c, sx, 560), ust: jasno({ tlo: i ? '#E9DFC2' : '#DCE3E6', podloga: false, cienR: 15, cienCel: [2, 13, 18] }) }
      },
    })
  })
  B.N.push({ od: lew - 0.1, doo: KON6, el: (t) => srodek(lerp(-10, 960, k(t, lew - 0.1, lew + 0.3, OUT))) })
  // słupy: po tej stronie, po której blednie, słup jest niski i rośnie o jedną pozycję
  const v6 = (t: number, i: number) => {
    const a = i ? prw : lew
    const ok = i ? OKZ : OKW
    const we = k(t, a, a + 0.36, SPR)
    return lerp(-0.9, 2 + k(t, ok - 0.36, ok, IO), we)
  }
  B.napis('blado po lewej', lew + 0.02, prk - 0.06, { x: 588, rozm: 54 })
  B.napis('wewnętrzne o pozycję wyżej', prk + 0.1, prw + 0.3, { x: 588, rozm: 44 })
  B.napis('blado po prawej', prw + 0.02, ze6 - 0.1, { x: 1332, rozm: 54 })
  B.napis('zewnętrzne o pozycję wyżej', ze6 + 0.02, KON6 - 0.06, { x: 1332, rozm: 44 })
  B.dz('szum', s6, 0.4)
  B.dz('druk', wyd - 0.06, 0.45, { dl: 0.9 })
  B.dz('wysun', lew, 0.5)
  B.dz('pokretlo', OKW, 1)
  B.dz('druk', DR[0], 0.4, { dl: DRK[0] - DR[0] })
  B.dz('wysun', prw, 0.5)
  B.dz('pokretlo', OKZ, 1)
  B.dz('druk', DR[1], 0.4, { dl: DRK[1] - DR[1] })

  // ═════ 7. Na zapas: oba słupy rosną ponad kadr, czerwienieją i zaciskają obraz jak prasa; w szczelinie zużyty pasek głowicy ═════
  const dok = T(7, 'dokręcaj')
  const zap = T(7, 'zapas')
  const zby = T(7, 'zbyt')
  const szy = T(7, 'szybciej')
  const zuz = T(7, 'zużywa')
  const s8 = S(8)
  const SCI = T(7, 'docisk') - 0.06 // słupy stykają się na środku
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 10, el: 18, d: 46, cel: [1.9, 14.6, 17], fov: 28 },
    { t: zap, az: 2, el: 13, d: 34, cel: [1.9, 15, 17], fov: 28 },
    { t: SCI, az: -3, el: 12, d: 30, cel: [1.9, 15, 17], fov: 28 },
  ]
  B.ujecie({
    od: s7 - 0.02,
    doo: SCI + 0.04,
    poza: (d, t) => {
      d.obudowa(false)
      d.kalka.visible = d.wieszak.visible = d.rolka.visible = false
      const o = k(t, dok - 0.04, zap + 0.26, (x) => x)
      const u = k(t, zap, zap + 0.26, IN)
      d.glowica.position.y += -0.16 * u - 0.1 * drga(t, zap + 0.26, 9, 8)
      d.docisk(2 + 2 * o, 2 + 2 * o)
      d.etykiety({ posuw: 10.6, wystaje: 3, druk: 'puste', ugiecie: 0.6 })
      d.rolka.visible = false
      return { kadr: lot(t, k7), ust: jasno({ podloga: false, cienR: 13, cienCel: [2, 15, 16] }) }
    },
  })
  const polowy6 = B.U.splice(B.U.length - 3, 2)
  B.U.push(...polowy6)
  const k7b: Kl[] = [
    { t: SCI - 0.1, ...SPOD, az: 4, d: 22, cel: [2.4, 15.6, 16.4] },
    { t: zuz, ...SPOD, az: 12, d: 15, cel: [2.4, 15.9, 16.4] },
    { t: s8 + 0.2, ...SPOD, az: 16, d: 13.4, cel: [2.4, 16, 16.4] },
  ]
  B.ujecie({
    od: SCI,
    poza: (d, t) => {
      samaGlowica(d)
      d.docisk(4, 4)
      d.zuzycie(k(t, szy - 0.1, T(7, 'głowicę') + 0.1, (x) => x))
      d.glowica.position.x = t > szy && t < T(7, 'głowicę') + 0.2 ? 0.05 * Math.sin(t * 95) : 0
      return { kadr: lot(t, k7b), ust: jasno({ podloga: false, cienR: 12, cienCel: [2, 15, 15], klucz: [10, 20, 46], kluczSila: 1.8 }) }
    },
  })
  const SZP = 430 // szerokość słupów w czasie, gdy ściskają obraz
  B.N.push({
    od: lew,
    doo: s8 + 0.5,
    el: (t) => {
      // pozycja pokrętła → ponad kadr → zacisk → powrót do równych słupów sceny 8
      const gora = k(t, dok - 0.04, zap + 0.26, Easing3)
      const cz = k(t, zap - 0.1, zap + 0.2)
      const zac = k(t, zby, SCI, IN) - (1 - SZP / 960) * k(t, SCI + 0.1, SCI + 0.5, IO)
      const wr = k(t, s8 - 0.04, s8 + 0.42, IO)
      return ([0, 1] as const).map((i) => {
        if (i && t < prw) return null
        const v = lerp(lerp(v6(t, i), 5, gora), 2, wr)
        const w = lerp(lerp(SLUP, 962, zac), SLUP, wr)
        const kol = cz <= 0 ? ZLOTO : wr > 0.5 ? ZLOTO : CZERW
        const ok = i ? OKZ : OKW
        const n = cyf(t, ok - 0.2, dok + 0.1)
        return (
          <div key={i} style={{ position: 'absolute', left: i ? 1920 - w : 0, top: wierzch(v), width: w, height: 1100 - wierzch(v), background: kol }}>
            {n > 0 && (
              <svg width={110} height={130} viewBox="0 0 110 130" style={{ position: 'absolute', left: '50%', marginLeft: -55, top: 34, opacity: n }}>
                <path d="M55 122V16M14 56L55 15L96 56" fill="none" stroke={TUSZ} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        )
      })
    },
  })
  B.napis('za mocno', zap - 0.02, SCI - 0.12)
  B.napis('zużywa głowicę', zuz - 0.06, s8 - 0.2)
  B.dz('wysun', KON6 + 0.14, 0.4)
  B.dz('pokretlo', dok + 0.3, 0.9)
  B.dz('napiecie', zap + 0.1, 0.8)
  B.dz('prasa', SCI, 1)
  B.dz('uderzenie', SCI, 0.8)
  B.dz('szum', SCI + 0.3, 0.4)
  B.dz('oderwij', szy + 0.2, 0.5)
  B.dz('oderwij', zuz + 0.2, 0.4)

  // ═════ 8. Równe słupy, linia od brzegu do brzegu; z linii kadr zalewa się zielenią ═════
  const brz = T(8, 'od')
  const br2 = T(8, 'brzegu', 2)
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const ZIE = got - 0.42
  const dal = T(9, 'dalej')
  const wyc = T(9, 'wyczyść')
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 14, el: 34, d: 42, cel: [1.9, 12, 18.6], fov: 28 },
    { t: brz, az: 3, el: 44, d: 30, cel: [1.9, 10.6, 21], fov: 28 },
    { t: br2 + 0.1, az: -1, el: 44, d: 29, cel: [1.9, 10.5, 21], fov: 28 },
    { t: got - 0.02, az: 7, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: s9 + 0.06, az: 0, el: 5, d: 103, cel: [0, 23.2, 0], fov: 28 },
    { t: dal + 0.3, az: -4, el: 34, d: 40, cel: [1.9, 11, 20], fov: 28 },
    { t: wyc + 0.3, az: -8, el: 38, d: 32, cel: [1.2, 10.6, 20.6], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k8, { dryf: 0 }), szer: 0.74 })
  const P8 = wysun
  const p8 = (d: Drukarka, t: number): Kadr => {
    const p = P8(t, s8 + 0.1, T(8, 'równy') + 0.3, 2 * SKOK) + P8(t, dal - 0.2, dal + 0.5, 2 * SKOK)
    const w = p > 2 * SKOK ? p - 2 * SKOK + (2 * SKOK - 0.2) : p - 0.2
    d.etykiety({ posuw: p, wystaje: Math.min(w, 2 * SKOK + 3), druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, { od: 2 * SKOK + 0.35, ...{ l: 0.1, p: 1 } })
    const c = lot(t, k8)
    s8w(d, c, oknoSlowa(t, got - 0.02, s9 + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.02, got + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: s8, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  const YL = wierzch(2)
  B.ujecie({
    od: ZIE,
    sc: (t) => {
      const x = k(t, ZIE, ZIE + 0.36, IO)
      return x >= 1 ? null : `M0 ${(YL - (YL + 10) * x).toFixed(1)}H1920V${(YL + 14 + (1080 - YL) * x).toFixed(1)}H0Z`
    },
    poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } },
  })
  B.N.push({
    od: s8 + 0.5,
    doo: ZIE + 0.36,
    el: (t) => {
      const u = k(t, brz - 0.02, br2 + 0.14, IO)
      const z = k(t, ZIE - 0.1, ZIE + 0.02)
      const kol = z > 0.5 ? ZIEL : ZLOTO
      const kr = 1 - k(t, ZIE + 0.22, ZIE + 0.34)
      return (
        <div style={{ opacity: kr }}>
          <Slupek i={0} s={{ v: 2, kol }} />
          <Slupek i={1} s={{ v: 2, kol }} />
          <div style={{ position: 'absolute', left: SLUP - 2, top: YL, width: (1924 - 2 * SLUP) * u, height: 16, background: kol }} />
        </div>
      )
    },
  })
  B.napis('od brzegu do brzegu', brz - 0.04, ZIE - 0.02)
  B.dz('wysun', s8 + 0.16, 0.5)
  B.dz('druk', s8 + 0.1, 0.45, { dl: T(8, 'równy') + 0.2 - s8 })
  B.dz('napiecie', brz + 0.3, 0.6)
  B.dz('klik', br2 + 0.14, 0.9)
  B.dz('uderzenie', got, 1)

  // ═════ 9. Dalej blado: czyszczenie głowicy, potem serwis ═════
  const zgl = T(9, 'zgłoś')
  B.ujecie({ od: s9 + 0.14, krag: { p: [-2, 11.4, 20], dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  const CA = wyc + 0.16
  const CB = T(9, 'to') + 0.14
  const k9: Kl[] = [
    { t: wyc - 0.14, ...SPOD, az: -14, d: 27 },
    { t: CA, ...SPOD, az: -10, el: -22, d: 18, cel: [-1.6, 15.5, 16.4] },
    { t: CB, ...SPOD, az: 16, el: -22, d: 18, cel: [5.4, 15.5, 16.4] },
    { t: zgl + 0.2, ...SPOD, az: 8, el: -24, d: 25, cel: [2.6, 15.4, 16.4] },
  ]
  B.ujecie({
    od: wyc - 0.14,
    krag: { p: [-1.6, 11, 21.4], dl: 0.38 },
    poza: (d, t) => {
      samaGlowica(d)
      czyscGlowice(d, t, CA, CB)
      return { kadr: lot(t, k9), ust: zalane(ZLOTO, { podloga: false, cienR: 11, cienCel: [2, 15, 16], klucz: [8, 18, 46] }) }
    },
  })
  B.napis('dalej blado', dal + 0.16, wyc - 0.2)
  B.napis('zimna głowica, alkohol izopropylowy', wyc + 0.04, zgl - 0.16, { rozm: 56 })
  B.dz('druk', dal - 0.2, 0.4, { dl: 0.7 })
  B.dz('szum', wyc, 0.4)
  B.dz('wysun', CA + 0.2, 0.5)
  B.dz('wysun', CA + 0.7, 0.4)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.6, 15.6, 16.4] })
  return q
}

const Easing4 = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2)
const Easing3 = (x: number) => x * x * (3 - 2 * x)
/** pochylenie kadru o kat stopni wokół osi patrzenia */
const pochyl = (c: Kadr, kat: number): V3 => {
  const f = [c.cel[0] - c.poz[0], c.cel[2] - c.poz[2]]
  const n = Math.hypot(f[0], f[1])
  const a = (kat * Math.PI) / 180
  return [(-f[1] / n) * Math.sin(a), Math.cos(a), (f[0] / n) * Math.sin(a)]
}

export const Zt111BladoZJednejStrony = utworzFilm('ZT111', blado)
