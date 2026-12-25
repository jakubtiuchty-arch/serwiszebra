import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { CZERW, SPR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { dodane, kod } from './Kody'
import { ET_X, SKOK, SZER, tor, type Drukarka } from './model'
import { GORA200, GOTOWA, KL, RDY, menu200, poz } from './Zestaw200'
import { ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, miesz, oknoSlowa, panel, poWlaczeniu200, samaGlowica, scenaKoncowa, startPrzyciskiem, trzymaj, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: kody się nie skanują (druk za ciemny, za jasny, brak pustego miejsca wokół kodu).
// Motyw: wiązka skanera. Czerwona linia przejeżdża przez kadr i przez kod: przy złym kodzie staje i drży, przy dobrym przechodzi na wylot,
// a pod kodem pojawia się odczytany numer. Sceny zmieniają się kreskami kodu, które się poszerzają, zlewają i zwężają.

const CZERN = '#101316'
const JASNE = '#F3F5F6'
const LASER = '#E3211B'
/** pasek grzejny podniesionej głowicy (świat) */
const PAS: V3 = [2.7, 16.48, 16.14]
const NUMER = '0417 2231 0098'

// ───────────────────────── wzór kresek (ten sam co na etykietach) ─────────────────────────

const KOD_W = 8.5
const KOD_D = -1.3
const KOD_G = 0.6
const KRESKI = (() => {
  const w: number[] = []
  let x = 11
  for (let i = 0; i < 67; i++) w.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  return w
})()
const MOD = KRESKI.reduce((a, b) => a + b, 0)
const POCZ = KRESKI.map((_, i) => KRESKI.slice(0, i).reduce((a, b) => a + b, 0) / MOD)
/** 34 kreski: lewy i prawy brzeg w ułamku szerokości kodu oraz pole, które kreska zajmuje, gdy wszystkie się zleją */
const PASKI = Array.from({ length: 34 }, (_, i) => {
  const l = POCZ[2 * i]
  const p = l + KRESKI[2 * i] / MOD
  return { l, p, a: i ? (POCZ[2 * i - 1] + l) / 2 : 0, b: i < 33 ? p + KRESKI[2 * i + 1] / MOD / 2 : 1 }
})

// ───────────────────────── kamera przed etykietą ─────────────────────────

/** skala etykiety w ujęciach z bliska */
const SKALA = 12
/** kamera w układzie etykiety (cm): pol 90 = patrzy na wprost, mniej = pochylona */
type Km = { t: number; x: number; y: number; z: number; pol: number; skr?: number; fov?: number }
const wKodzie = (t: number, K: Km[]): Kadr => {
  const os = (f: (q: Km) => number) => {
    if (t <= K[0].t) return f(K[0])
    const n = K.length
    if (t >= K[n - 1].t) return f(K[n - 1])
    const i = K.findIndex((q) => q.t > t) - 1
    const v = (a: number) => (a <= 0 || a >= n - 1 ? 0 : (f(K[a + 1]) - f(K[a - 1])) / (K[a + 1].t - K[a - 1].t))
    const h = K[i + 1].t - K[i].t
    const x = (t - K[i].t) / h
    const [a, b] = [f(K[i]), f(K[i + 1])]
    const g = (b - a) / h
    const og = (s: number) => (g === 0 || s * g <= 0 ? 0 : Math.sign(s) * Math.min(Math.abs(s), 3 * Math.abs(g)))
    const [va, vb] = [og(v(i)), og(v(i + 1))]
    return (2 * x ** 3 - 3 * x ** 2 + 1) * a + (x ** 3 - 2 * x ** 2 + x) * h * va + (3 * x ** 2 - 2 * x ** 3) * b + (x ** 3 - x ** 2) * h * vb
  }
  const [p, s] = [(os((q) => q.pol) * Math.PI) / 180, (os((q) => q.skr ?? 0) * Math.PI) / 180]
  const z = Math.exp(os((q) => Math.log(q.z)))
  const c: V3 = [os((q) => q.x) * SKALA, 60 + os((q) => q.y) * SKALA, z * SKALA]
  const D = Math.max(6, Math.min(z * SKALA, 300))
  const f: V3 = [Math.sin(s) * Math.cos(p), Math.cos(s) * Math.cos(p), -Math.sin(p)]
  return { poz: c, cel: [c[0] + f[0] * D, c[1] + f[1] * D, c[2] + f[2] * D], gora: [Math.sin(s) * Math.sin(p), Math.cos(s) * Math.sin(p), Math.cos(p)], fov: os((q) => q.fov ?? 28), blisko: Math.max(0.15, z * SKALA * 0.08) }
}
const swiatlo = (c: Kadr, tlo: string, p: Partial<Ustawienia> = {}) => jasno({ tlo, podloga: false, klucz: [-20, 26, 40], cienCel: c.cel, cienR: 26, ...p })
type Stan = Parameters<typeof kod>[2]
const duzy = (d: Drukarka, s: Stan) => {
  tylkoPustka(d)
  kod(d, 0, { sk: SKALA, ...s })
}
/** pole gora w haslo(), gdy w kadrze jest tylko etykieta: dół liter w wierszu y (px) kadru c */
const wierszSlowa = (c: Kadr, y: number) => {
  const D = c.poz[2] + 32
  const h = D * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (1 - y / 540) - 1.1
  return c.poz[1] + (h * (c.poz[2] + (h > 0 ? -20 : 20))) / D
}
/** punkt etykiety w świecie (cm etykiety, środek w 0, 0) */
const naEt = (x: number, y: number, dol = 0): V3 => [x * SKALA, 60 + dol + y * SKALA, 0]

// ───────────────────────── nakładki ─────────────────────────

const SVG: React.FC<React.PropsWithChildren<{ o?: number }>> = ({ children, o = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
    {children}
  </svg>
)
/** wiązka skanera: czerwona linia przez cały kadr; y = null, gdy jest poza kadrem */
const wiazka = (B: Budowa, od: number, doo: number, y: (t: number, c: Kadr) => number | null, o: { poza?: Poza; x?: (t: number, c: Kadr) => [number, number] } = {}) =>
  B.N.push({
    od,
    doo,
    poza: o.poza,
    el: (t, c) => {
      const v = y(t, c)
      if (v === null || v < -20 || v > 1100) return null
      const [a, b] = o.x?.(t, c) ?? [-10, 1930]
      return b - a < 1 ? null : (
        <SVG>
          <line x1={a} x2={b} y1={v} y2={v} stroke={LASER} strokeWidth={9} />
        </SVG>
      )
    },
  })
/** drżenie zatrzymanej wiązki (px) */
const drzy = (t: number, a: number) => (t < a ? 0 : 5 * Math.sin((t - a) * 46) * (0.55 + 0.45 * Math.sin((t - a) * 9)))

/** odczytany numer na białej płytce, cyfry wskakują grupami */
const Odczyt: React.FC<{ t: number; od: number; doo: number; x: number; y: number; sk?: number }> = ({ t, od, doo, x, y, sk = 1 }) => {
  const we = k(t, od, od + 0.24, SPR)
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${sk * lerp(0.7, 1, we)})`, opacity: k(t, od, od + 0.08) * (1 - k(t, doo - 0.14, doo)), background: '#FFFFFF', color: TUSZ, borderRadius: 18, borderLeft: `18px solid ${ZIEL}`, padding: '10px 30px 13px 26px', fontSize: 58, fontWeight: 700, letterSpacing: '0.01em', lineHeight: 1.1, whiteSpace: 'pre', fontVariantNumeric: 'tabular-nums' }}>
      {NUMER.split('').map((z, i) => (
        <span key={i} style={{ opacity: t > od + 0.04 + i * 0.016 ? 1 : 0 }}>{z}</span>
      ))}
    </div>
  )
}

// ───────────────────────── przejścia kreskami ─────────────────────────

/**
 * Kreski kodu przebiegają przez kadr: każda się poszerza, zlewa z sąsiednimi i zwęża, a za nią widać nową scenę.
 * Przed kreskami biegnie wiązka skanera. kier = 1 z lewej na prawą, −1 odwrotnie. Zwraca pole sc nowego ujęcia.
 */
const kodem = (B: Budowa, a: number, o: { dl?: number; kier?: 1 | -1; yl?: number } = {}) => {
  const { dl = 0.62, kier = 1, yl = 540 } = o
  const R = 0.17 // poszerzanie i zwężanie jednej kreski
  const H = 0.03 // tyle pole zostaje pełne
  const szczyt = (i: number) => a + R + H + (dl - 2 * R - 2 * H) * (kier > 0 ? i / 33 : 1 - i / 33)
  B.N.push({
    od: a - 0.02,
    doo: a + dl + 0.1,
    el: (t) => {
      let s = ''
      PASKI.forEach((q, i) => {
        const z = szczyt(i)
        const e = k(t, z - H - R, z - H, Easing.in(Easing.quad)) * (1 - k(t, z + H, z + H + R, Easing.out(Easing.quad)))
        if (e < 0.02) return
        const m = (q.a + q.b) / 2
        const [l, p] = [lerp(m, q.a, e) * 1920 - 0.8 * e, lerp(m, q.b, e) * 1920 + 0.8 * e]
        s += `M${l.toFixed(1)} 0H${p.toFixed(1)}V1080H${l.toFixed(1)}Z`
      })
      const f = lerp(-200, 2500, k(t, a - 0.02, a + dl * 0.82, (v) => v))
      const [x0, x1] = [Math.max(-10, f - 900), Math.min(1930, f)]
      return (
        <SVG>
          <path d={s} fill={CZERN} />
          {x1 > x0 && <line x1={kier > 0 ? x0 : 1920 - x1} x2={kier > 0 ? x1 : 1920 - x0} y1={yl} y2={yl} stroke={LASER} strokeWidth={9} />}
        </SVG>
      )
    },
  })
  B.dz('szum', a + 0.24, 0.5)
  return (t: number) => {
    const n = PASKI.filter((_, i) => t >= szczyt(i)).length
    if (n === 34) return null
    if (!n) return 'M0 0Z'
    const x = 1920 * (kier > 0 ? PASKI[n - 1].b : PASKI[34 - n].a)
    return kier > 0 ? `M0 0H${x.toFixed(1)}V1080H0Z` : `M${x.toFixed(1)} 0H1920V1080H${x.toFixed(1)}Z`
  }
}
/** kreski kodu z etykiety (0) rozrastają się na cały kadr (1); kadr = kamera etykiety, grub i szer jak w kod() */
const zEtykiety = (c: Kadr, u: number, o: { grub?: number; szer?: number } = {}) => {
  const { grub = 0, szer = KOD_W } = o
  let s = ''
  PASKI.forEach((q, i) => {
    const op = 0.3 * Math.abs(i - 16.5) / 16.5
    const e = k(u, op, 0.7 + op, IO)
    const [xl, y0] = naEkran(c, naEt((q.l - 0.5) * szer - grub, KOD_G + grub / 2))
    const [xp, y1] = naEkran(c, naEt((q.p - 0.5) * szer + grub, KOD_D - grub / 2))
    const [l, p] = [lerp(xl, q.a * 1920 - 0.8, e), lerp(xp, q.b * 1920 + 0.8, e)]
    s += `M${l.toFixed(1)} ${lerp(y0, 0, e).toFixed(1)}H${p.toFixed(1)}V${lerp(y1, 1080, e).toFixed(1)}H${l.toFixed(1)}Z`
  })
  return (
    <SVG>
      <path d={s} fill={miesz('#3A3A3A', CZERN, u * 2.4)} />
    </SVG>
  )
}
/** nowe ujęcie rozlewa się w górę i w dół od wiązki skanera (y w px) */
const odWiazki = (a: number, dl: number, y: (t: number) => number) => (t: number) => {
  const x = k(t, a, a + dl, Easing.in(Easing.poly(2.2)))
  if (x >= 1) return null
  const [m, h] = [y(t), 5 + 1080 * x]
  return `M0 ${(m - h).toFixed(1)}H1920V${(m + h).toFixed(1)}H0Z`
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const lcd = (d: Drukarka) => Z230 && d.lcd(RDY)

  // ═════ 1. Nazwa modelu; wiązka wjeżdża od dołu, staje na kodzie i drży; z wiązki czerwone zalanie, NIE CZYTA ═════
  const PD = 2 * SKOK + 5.35 // pierwsza etykieta wystaje cała
  const UG = 0.7
  /** punkt na środku szerokości kodu etykiety, która wystaje z drukarki; q = cm od jej przedniego brzegu */
  const naDruku = (q: number, ug = UG): V3 => {
    const [z, y] = tor(PD - 2 * SKOK - q, ug)
    return [ET_X + 5.2, y, z]
  }
  const STOI = 1.45 // tu wiązka staje: parę milimetrów w głąb kodu
  const HIT = 0.62
  const RED = T(1, 'zebra') - 0.1
  const HIT2 = RED - 0.16
  const SZ = { az: 4, el: 5, d: 106, cel: [0, 22.6, 0] as V3, fov: 28 }
  const BL = { az: 1, el: 30, d: 25, cel: [1.9, 10.7, 21] as V3, fov: 28 }
  const k1: Kl[] = [
    { t: 0, ...SZ, az: 11, d: 109 },
    { t: 0.95, ...SZ, az: 7 },
    { t: RED - 0.25, ...BL },
    { t: RED + 0.06, ...BL, d: 24 },
    { t: RED + 0.62, ...SZ },
    { t: s2 + 0.5, ...SZ, az: -4, d: 103 },
  ]
  const K1 = (t: number) => lot(t, k1)
  const w0 = haslo({ tx: H.w, ref: lot(0.6, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const w1 = haslo({ tx: 'NIE CZYTA', ref: lot(RED + 1.1, k1, { dryf: 0 }), gora: GORA200, szer: 0.78 })
  const y1 = (t: number, c: Kadr) => {
    const na = naEkran(c, naDruku(STOI))[1]
    if (t < HIT) return lerp(1100, na, k(t, 0.02, HIT, Easing.in(Easing.quad)))
    // cofa się i próbuje drugi raz
    const cof = 190 * k(t, RED - 0.62, RED - 0.4, OUT) * (1 - k(t, RED - 0.4, HIT2, IN))
    return na + cof + (cof > 1 ? 0 : drzy(t, t < HIT2 - 0.1 ? HIT : HIT2))
  }
  const poza1 = (czerw: boolean): Poza => (d, t) => {
    const c = K1(t)
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: PD, wystaje: 5.35, druk: 'druk', ugiecie: UG })
    if (czerw) {
      dodane(d).las.value.set(2 * SKOK + STOI + 0.07 * Math.sin((t - RED) * 40), 0.05, 0.3, SZER - 0.3)
      w1(d, c, oknoSlowa(t, RED + 0.56, s2 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, RED + 0.56, RED + 0.8, OUT)) })
    } else w0(d, c, 1 - k(t, 0.98, 1.1), TUSZ)
    return { kadr: c, ust: czerw ? zalane(CZERW, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  wiazka(B, 0, RED + 0.02, y1)
  B.ujecie({ od: RED, doo: s2 + 0.8, sc: odWiazki(RED, 0.36, (t) => y1(RED, K1(t))), poza: poza1(true) })
  B.dz('szum', 0.3, 0.6)
  B.dz('klik', HIT, 0.9)
  B.dz('prad', HIT + 0.12, 0.3)
  B.dz('szum', 1.36, 0.4)
  B.dz('klik', HIT2, 0.8)
  B.dz('uderzenie', RED + 0.56, 1)

  // ═════ 2. Za ciemno: kreski grube, litery zalane; kreski kodu rozlewają się na cały kadr, ZA CIEMNO ═════
  const gru = T(2, 'grube')
  const lit = T(2, 'litery')
  const zal = T(2, 'zalane')
  const CIE = T(2, 'druk') - 0.16 // kreski zaczynają zalewać kadr
  const CIE1 = CIE + 0.44
  const K2: Km[] = [
    { t: s2 - 0.1, x: 0.5, y: 0.25, z: 14.6, pol: 80, skr: -3 },
    { t: s2 + 0.9, x: 0, y: -0.1, z: 12.4, pol: 88 },
    { t: T(2, 'bliska') + 0.5, x: -2.35, y: 0.04, z: 4.7, pol: 86, skr: 2 },
    { t: gru + 0.4, x: -2.2, y: 0.12, z: 4.3, pol: 89, skr: 1 },
    { t: lit + 0.24, x: -2.4, y: 1.3, z: 4.6, pol: 87 },
    { t: CIE - 0.16, x: -2.3, y: 1.34, z: 4.5, pol: 87 },
    { t: CIE + 0.34, x: 0, y: -0.2, z: 9.4, pol: 90 },
    { t: CIE1 + 0.2, x: 0, y: -0.2, z: 9.2, pol: 90 },
  ]
  const G2 = (t: number) => 0.006 + 0.017 * k(t, gru - 0.1, gru + 0.4, IO)
  const wH2 = s2 + 0.86
  const l2 = (t: number) => (t < wH2 ? lerp(4.4, KOD_G - 0.16, k(t, s2 + 0.42, wH2, Easing.in(Easing.quad))) : KOD_G - 0.16)
  const poza2: Poza = (d, t) => {
    duzy(d, { grub: G2(t), grubT: 0.01 + 0.085 * k(t, lit + 0.02, zal + 0.3, IO) })
    const c = wKodzie(t, K2)
    return { kadr: c, ust: swiatlo(c, TLO, { cienR: 34 }) }
  }
  B.ujecie({ od: s2 - 0.06, sc: kodem(B, s2 - 0.06), poza: poza2 })
  wiazka(B, s2 + 0.42, gru - 0.18, (t, c) => naEkran(c, naEt(0, l2(t)))[1] + drzy(t, wH2) - 900 * k(t, gru - 0.52, gru - 0.2, IN), { poza: poza2 })
  B.napis('grube kreski', gru - 0.06, lit - 0.1)
  B.napis('zalane litery', zal - 0.1, CIE - 0.04)
  B.dz('klik', wH2, 0.8)
  B.dz('szum', T(2, 'bliska') + 0.2, 0.4)
  B.dz('prasa', gru + 0.16, 0.8)
  B.dz('prasa', zal + 0.12, 0.8)
  // zalanie czernią: te same kreski, które są na etykiecie, sięgają brzegów kadru
  B.N.push({ od: CIE, doo: CIE1 + 0.12, poza: poza2, el: (t, c) => <div style={{ opacity: 1 - k(t, CIE1 + 0.04, CIE1 + 0.12) }}>{zEtykiety(c, k(t, CIE, CIE1, (v) => v), { grub: G2(t) })}</div> })
  B.dz('szum', CIE + 0.2, 0.6)

  /** wielkie słowo nad etykietą, na której wiązka staje i niczego nie odczytuje */
  const nadEt = (a: number, b: number): Km[] => [
    { t: a, x: 0, y: 1.86, z: 16.4, pol: 90 },
    { t: b, x: 0, y: 1.74, z: 17.6, pol: 90 },
  ]
  const KC = nadEt(CIE1, s3 + 0.4)
  const refC = wKodzie(CIE1 + 0.7, KC)
  const wC = haslo({ tx: 'ZA CIEMNO', ref: refC, szer: 0.76, maxH: 60, gora: wierszSlowa(refC, 400) })
  const wjC = (t: number) => -46 * (1 - k(t, CIE1 - 0.02, CIE1 + 0.42, OUT))
  const HC = CIE1 + 0.72
  B.ujecie({
    od: CIE1,
    poza: (d, t) => {
      duzy(d, { grub: 0.026, grubT: 0.05, poz: [0, 60 + wjC(t), 0] })
      const c = wKodzie(t, KC)
      wC(d, c, oknoSlowa(t, CIE1 + 0.12, s3 - 0.1), '#FFFFFF', { dy: -5 * (1 - k(t, CIE1 + 0.12, CIE1 + 0.38, OUT)) })
      return { kadr: c, ust: swiatlo(c, CZERN, { cienR: 70 }) }
    },
  })
  wiazka(B, CIE1 + 0.36, s3 - 0.02, (t, c) => (t < HC ? lerp(1100, naEkran(c, naEt(0, KOD_D + 0.2))[1], k(t, CIE1 + 0.36, HC, Easing.in(Easing.quad))) : naEkran(c, naEt(0, KOD_D + 0.2))[1] + drzy(t, HC)))
  B.dz('uderzenie', CIE1 + 0.12, 1)
  B.dz('klik', HC, 0.8)

  // ═════ 3. Za jasno: z czerni zostają cienkie, poszarpane kreski z dziurami; ZA JASNO ═════
  const pos = T(3, 'poszarpane')
  const dzi = T(3, 'dziury')
  const JAS = T(3, 'druk') - 0.1
  const K3: Km[] = [
    { t: s3 - 0.1, x: -1.2, y: -0.35, z: 6.6, pol: 90 },
    { t: s3 + 0.5, x: -1.4, y: -0.35, z: 5.9, pol: 88 },
    { t: pos + 0.3, x: -2.7, y: 0.08, z: 3.5, pol: 87, skr: 3 },
    { t: dzi + 0.2, x: -1.2, y: 0.1, z: 2.75, pol: 87, skr: -2 },
    { t: JAS - 0.04, x: -0.6, y: 0.1, z: 2.75, pol: 88, skr: -2 },
    ...nadEt(JAS + 0.44, s4 + 0.6),
  ]
  const refJ = wKodzie(JAS + 1, K3)
  const wJ = haslo({ tx: 'ZA JASNO', ref: refJ, szer: 0.72, maxH: 60, gora: wierszSlowa(refJ, 400) })
  const poza3: Poza = (d, t) => {
    duzy(d, { grub: -0.006, moc: 0.78 - 0.2 * k(t, pos - 0.3, pos + 0.2, IO) - 0.1 * k(t, dzi - 0.1, dzi + 0.3, IO) })
    const c = wKodzie(t, K3)
    wJ(d, c, oknoSlowa(t, JAS + 0.4, s4 - 0.08), TUSZ, { dy: -5 * (1 - k(t, JAS + 0.4, JAS + 0.64, OUT)) })
    return { kadr: c, ust: swiatlo(c, JASNE, { cienR: 60 }) }
  }
  B.ujecie({ od: s3, poza: poza3 })
  B.N.push({ od: s3 - 0.05, doo: s3 + 0.66, poza: poza3, el: (t, c) => <div style={{ opacity: k(t, s3 - 0.05, s3 - 0.02) * (1 - k(t, s3 + 0.46, s3 + 0.64)) }}>{zEtykiety(c, 1 - k(t, s3, s3 + 0.46, (v) => v), { grub: -0.006 })}</div> })
  const HJ = JAS + 0.98
  wiazka(B, dzi - 0.3, JAS + 0.02, (t, c) => {
    // wiązka zjeżdża po kreskach i staje na dziurach
    const y = lerp(KOD_G + 1.2, -0.12, k(t, dzi - 0.3, dzi + 0.14, Easing.in(Easing.quad)))
    return naEkran(c, naEt(0, y))[1] + drzy(t, dzi + 0.14)
  }, { poza: poza3 })
  wiazka(B, JAS, JAS + 0.3, (t, c) => naEkran(c, naEt(0, -0.12))[1] + 900 * k(t, JAS, JAS + 0.24, IN), { poza: poza3 })
  wiazka(B, JAS + 0.62, s4 + 0.1, (t, c) => (t < HJ ? lerp(1100, naEkran(c, naEt(0, KOD_D + 0.2))[1], k(t, JAS + 0.62, HJ, Easing.in(Easing.quad))) : naEkran(c, naEt(0, KOD_D + 0.2))[1] + drzy(t, HJ)), { poza: poza3 })
  B.napis('poszarpane kreski', pos - 0.06, dzi - 0.14)
  B.napis('dziury w druku', dzi - 0.04, JAS - 0.04)
  B.dz('szum', s3 + 0.14, 0.6)
  B.dz('marszcz', pos, 0.7)
  B.dz('klik', dzi + 0.14, 0.7)
  B.dz('uderzenie', JAS + 0.4, 1)
  B.dz('klik', HJ, 0.7)

  // ═════ 4. Drukarka sama znajdzie ustawienie: od etykiety do panelu, wyłączenie, FEED, włączenie ═════
  const PRZ = T(4, 'wyłącz') - 0.34
  const wyl = T(4, 'wyłącz') + 0.14
  const hold = T(4, 'przytrzymaj') + 0.12
  const wl = T(4, 'włącz') - 0.06
  const pusc = wl + 2.02 // przycisk puszcza się, gdy gaśnie pierwsza dioda
  const KP = s5 + 0.02 // koniec podziału kadru
  const [L0, G0] = [H.LED(0), H.GUZ(0)]
  const celP: V3 = [-8.05, (L0[1] + G0[1]) / 2 - 0.1, (L0[2] + G0[2]) / 2]
  const DK = Math.max(L0[1] - G0[1] + 3.4, (8.4 * 1080) / 960) / (2 * Math.tan((14 * Math.PI) / 180))
  const WYP = 10.7
  const k4: Kl[] = [
    { t: s4 - 0.1, az: 20, el: 26, d: 27, cel: [1.9, 10.4, 21.4], fov: 28 },
    { t: s4 + 0.34, az: 17, el: 22, d: 30, cel: [1.8, 10.8, 20.8], fov: 28 },
    { t: T(4, 'ustawienie') + 0.3, az: 5, el: 7, d: 84, cel: [-0.6, 18.4, 6], fov: 28 },
    { t: T(4, 'sama') - 0.1, az: 0, el: 7, d: 79, cel: [-1.4, 18.4, 7], fov: 28 },
    { t: PRZ, az: -14, el: 6, d: DK * 1.16, cel: celP, fov: 28 },
  ]
  const poza4: Poza = (d, t) => {
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: 2 * SKOK + WYP - 0.05, wystaje: WYP, druk: 'druk', ugiecie: 0.85 })
    d.wydruk.gestosc({ od: -1e6, l: 0.42, p: 0.42 })
    const c = lot(t, k4)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: s4 - 0.06, sc: kodem(B, s4 - 0.06), poza: poza4 })
  B.napis('najlepsze ustawienie', T(4, 'ustawienie') + 0.08, T(4, 'sama') + 0.14)
  startPrzyciskiem(B, { a: PRZ, b: KP, wyl, hold, wl, pusc, guz: [1] })
  // etykieta z sąsiedniej sceny dalej wisi pod panelem
  const dodajEt = (u: { poza: Poza }) => {
    const p0 = u.poza
    u.poza = (d, t) => {
      d.etykiety({ posuw: 2 * SKOK + WYP - 0.05, wystaje: WYP, druk: 'druk', ugiecie: 0.85 })
      d.wydruk.gestosc({ od: -1e6, l: 0.42, p: 0.42 })
      return p0(d, t)
    }
  }
  dodajEt(B.U[B.U.length - 2])
  B.napis('wyłącz', wyl - 0.16, hold - 0.18)
  B.napis('przytrzymaj FEED', hold - 0.06, wl - 0.14)
  B.napis('włącz', wl - 0.02, KP - 0.02)

  // ═════ 5. Drukarka wypuszcza serię etykiet od jasnych do ciemnych; wiązka sprawdza kody; najlepsza etykieta ═════
  const RZ = T(5, 'od') - 0.02
  const zes = T(5, 'zeskanuj')
  const wyb = T(5, 'wybierz')
  const k5: Kl[] = [
    { t: KP, az: 5, el: 5, d: DK * 1.03, cel: celP, fov: 28 },
    { t: pusc + 0.02, az: 5, el: 5, d: DK * 1.03, cel: celP, fov: 28 },
    { t: pusc + 0.56, az: 14, el: 20, d: 42, cel: [1.4, 11.4, 20.5], fov: 28 },
    { t: RZ + 0.7, az: 11, el: 24, d: 36, cel: [1.6, 10.4, 21.6], fov: 28 },
  ]
  const PUS = pusc + 0.08
  const poza5: Poza = (d, t) => {
    panel(d, poWlaczeniu200(t - wl))
    ekranPoWlaczeniu(d, t - wl)
    d.wcisnij(1, trzymaj(t, hold, pusc))
    const p = bieg(t, PUS, RZ + 0.7, 27)
    const P0 = 2 * SKOK + WYP - 0.05
    d.etykiety({ posuw: P0 + p, wystaje: Math.min(14.2, WYP + p), druk: 'druk', ugiecie: 0.85 })
    const g = (i: number, m: number) => ({ od: P0 + 1.75 + i * SKOK - ((P0 + 1.75) % SKOK), l: m, p: m })
    d.wydruk.gestosc({ od: -1e6, l: 0.42, p: 0.42 }, g(1, 0.3), g(2, 0.5), g(3, 0.72), g(4, 1))
    const c = lot(t, k5)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: KP, poza: poza5 })
  // ramka przycisku FEED idzie za kamerą także po wyjściu z podzielonego kadru
  for (const r of B.R) {
    if (r.i !== 1 || r.od !== hold) continue
    const p0 = r.poza
    r.poza = (d, t) => (t < KP && p0 ? p0 : poza5)(d, t)
  }
  B.podpis('trzymaj, aż zgaśnie dioda', [L0[0], L0[1] + 0.1, L0[2]], KP + 0.06, pusc - 0.08, Z230 ? -365 : 560, Z230 ? 120 : -150)
  B.dz('druk', PUS, 0.6, { dl: RZ + 0.3 - PUS })

  const POP = ['−3', '−2', '−1', '0', '+1', '+2', '+3']
  const ST: Stan[] = [{ moc: 0.36 }, { moc: 0.46 }, { moc: 0.58 }, { moc: 0.72 }, { moc: 0.88 }, {}, { grub: 0.026, grubT: 0.05 }]
  const DOB = 5
  const SKR = 2.5
  const xR = (i: number) => (i - 3) * 28
  const plu = T(6, 'plus')
  const X2 = xR(DOB)
  /** środek napisu „+2” na wybranej etykiecie (świat) po podejściu do kamery */
  const W2 = 1.24 * SKR
  const PL2: V3 = [X2 + 3.72 * W2, 60 + 1.66 * W2, 24]
  const k5r: Kl[] = [
    { t: RZ - 0.1, az: 7, el: 1, d: 60, cel: [xR(0) + 6, 60, 0], fov: 28, dy: 0.03 },
    { t: RZ + 0.3, az: 6, el: 1, d: 62, cel: [xR(0) + 18, 60, 0], fov: 28, dy: 0.03 },
    { t: zes - 0.34, az: 2, el: 0, d: 78, cel: [xR(4), 60, 0], fov: 28, dy: 0.04 },
    { t: zes + 0.06, az: 0, el: 0, d: 104, cel: [X2, 60, 0], fov: 28, dy: 0.02 },
    { t: wyb, az: 0, el: 0, d: 102, cel: [X2, 60, 0], fov: 28, dy: 0.02 },
    { t: wyb + 0.75, az: 5, el: 1, d: 60, cel: [X2, 60, 24], fov: 28, dy: 0.07 },
    { t: T(6, 'etykiecie'), az: 2, el: 1, d: 57, cel: [X2, 60, 24], fov: 28, dy: 0.07 },
    { t: T(6, 'poprawka') + 0.3, az: -5, el: 2, d: 45, cel: [X2 + 5.6, 61.6, 24], fov: 28, dy: 0.06 },
    { t: plu + 0.2, az: -9, el: 2, d: 36, cel: [X2 + 8.2, 63, 24], fov: 28, dy: 0.06 },
    { t: s7 - 2, az: -11, el: 2, d: 34, cel: [X2 + 8.4, 63, 24], fov: 28, dy: 0.06 },
  ]
  const PM = T(6, 'tyle') - 0.24 // przejście do ustawień
  const SKAN = [0, 1, 2].map((i) => zes + 0.1 + i * 0.14) // +1, +2, +3
  const wW = (t: number) => k(t, wyb - 0.04, wyb + 0.5, Easing.bezier(0.3, 0, 0.15, 1))
  const lasR = (t: number, n: number) => {
    const a = SKAN[n]
    if (t < a) return null
    if (n === 2) return t > wyb - 0.04 ? null : lerp(2.4, KOD_G - 0.3, k(t, a, a + 0.2, IN) * (1 - k(t, wyb - 0.24, wyb - 0.04, IN))) + 0.05 * Math.sin((t - a) * 44) * k(t, a + 0.2, a + 0.24)
    const y = lerp(2.4, -2.5, k(t, a, a + 0.34, IO))
    return t > a + 0.34 ? null : y
  }
  const poza5r: Poza = (d, t) => {
    tylkoPustka(d)
    const w = wW(t)
    for (let i = 0; i < 7; i++) {
      const ja = i === DOB
      const x = xR(i) + (ja ? 0 : (i < DOB ? -1 : 1) * 78 * k(t, wyb - 0.04, wyb + 0.6, IO))
      kod(d, i, { ...ST[i], tx: ['Darkness', POP[i]], sk: ja ? lerp(SKR, W2, w) : SKR, poz: [x, 60, ja ? 24 * w : 0], las: i >= 4 ? lasR(t, i - 4) : null })
    }
    const c = lot(t, k5r)
    return { kadr: c, ust: jasno({ podloga: false, klucz: [-20, 26, 44], cienCel: [c.cel[0], 60, 0], cienR: 70 }) }
  }
  B.ujecie({ od: RZ, sc: kodem(B, RZ, { dl: 0.56 }), poza: poza5r })
  B.napis('od jasnych do ciemnych', Math.max(T(5, 'jasnych') + 0.04, RZ + 0.5), zes - 0.06)
  B.napis('wybierz najlepszą', wyb - 0.06, s6 + 0.1)
  for (const n of [0, 1])
    B.N.push({ od: SKAN[n] + 0.24, doo: wyb + 0.1 - 0.06 * (1 - n), poza: poza5r, el: (t, c) => {
      const [x, y] = naEkran(c, [xR(4 + n), 60 - 2.55 * SKR, 0])
      return <Odczyt t={t} od={SKAN[n] + 0.24} doo={wyb + 0.1 - 0.06 * (1 - n)} x={x} y={y + 74} sk={0.84} />
    } })
  B.dz('skaner', SKAN[0] + 0.24, 0.5)
  B.dz('skaner', SKAN[1] + 0.24, 0.5)
  B.dz('klik', SKAN[2] + 0.2, 0.7)
  B.dz('wysun', wyb + 0.12, 0.7)

  // ═════ 6. Poprawka +2 z etykiety: o tyle rośnie zaczernienie w sterowniku (ZT220) albo na ekranie (ZT230) ═════
  B.podpis('poprawka', [PL2[0], PL2[1] + 1.8, 24], T(6, 'poprawka') - 0.06, PM - 0.02, -330, -110)
  const r2 = (dx: number, dy: number): V3 => [PL2[0] + dx, PL2[1] + dy, 24]
  B.N.push({ od: plu - 0.06, doo: PM + 0.1, poza: poza5r, el: (t, c) => <Obwod t={t} od={plu - 0.06} doo={PM + 0.1} kadr={c} P={[r2(-2.7, 1.75), r2(2.7, 1.75), r2(2.7, -1.75), r2(-2.7, -1.75)]} kol={ZOLTE} ods={6} /> })
  B.dz('szum', T(6, 'poprawka') - 0.1, 0.4)
  B.dz('klik', plu + 0.02, 0.8)
  const zac = T(6, 'zaczernienie')
  if (Z230) {
    menu200(B, {
      a: PM + 0.38, // ekran wychodzi z panelu dopiero, gdy kreski odsłonią panel
      b: s7 + 0.04,
      doo: s7 + 0.8,
      sc: kodem(B, PM),
      kroki: [
        { t: Math.max(T(6, 'zmień') + 0.04, PM + 0.68), kl: KL.lewy, lcd: { menu: 0 } },
        { t: zac + 0.26, kl: KL.ok, lcd: poz('DARKNESS', '15.0') },
        { t: T(6, 'ustawieniach') + 0.1, kl: KL.wGore, lcd: poz('DARKNESS', '16.0') },
        { t: T(6, 'ustawieniach') + 0.5, kl: KL.wGore, lcd: poz('DARKNESS', '17.0') },
      ],
    })
    B.U[B.U.length - 1].od = PM
    B.napis('zaczernienie o 2 wyżej', T(6, 'ustawieniach') - 0.02, s7 - 0.1, { x: 496, y: 130 })
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const DC = [zac + 0.36, zac + 0.78]
    const kM: Kl[] = [
      M.kam(PM - 0.1, 760, 66, { az: 8 }),
      M.kam(PM + 0.95, 700, 39, { az: 3 }),
      M.kam(s7 + 0.4, 700, 34, { az: -3 }),
    ]
    const pozaM: Poza = (d, t) => {
      const n = DC.filter((a) => t >= a).length
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: [warstwa('druk-zt220', DRUK), ...(n ? [warstwa(n === 1 ? 'druk-z16' : 'druk-z17', DRUK)] : [])] })
      const c = lot(t, kM, { dryf: 0.4 })
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: PM, sc: kodem(B, PM), poza: pozaM })
    const PZ = M.srodek(DRUK, DRUK.zacz)
    B.N.push({ od: zac - 0.06, doo: s7, poza: pozaM, el: (t, c) => <Obwod t={t} od={zac - 0.06} doo={s7} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    B.N.push({ od: PM + 0.5, doo: s7, poza: pozaM, el: (t, c) => <Kursor t={t} od={PM + 0.5} doo={s7} kadr={c} p={lerp3([PZ[0] + 9, PZ[1] - 7, PZ[2]], [PZ[0] + 3.7, PZ[1] - 0.1, PZ[2]], k(t, PM + 0.54, DC[0] - 0.08, IO))} klik={DC} /> })
    B.napis('zaczernienie o 2 wyżej', DC[0] - 0.1, s7 - 0.1)
    for (const a of DC) B.dz('klik', a, 0.8)
  }

  // ═════ 7. Puste miejsce wokół kodu: kod odsuwa się od brzegów etykiety ═════
  const pus = T(7, 'puste')
  const pon = T(7, 'ponad')
  const kaz = T(7, 'każdej')
  const K7: Km[] = [
    { t: s7 - 0.1, x: -2.2, y: -0.3, z: 8.6, pol: 80, skr: 4 },
    { t: pus - 0.1, x: -1.7, y: -0.1, z: 8.4, pol: 82, skr: 3 },
    { t: pus + 0.75, x: 0, y: 0.3, z: 15.8, pol: 89 },
    { t: s8 + 0.7, x: 0, y: 0.3, z: 15.2, pol: 90 },
  ]
  const szer7 = (t: number) => lerp(9.9, KOD_W, k(t, pus - 0.06, pus + 0.46, Easing.bezier(0.3, 0, 0.15, 1)))
  const H7 = s7 + 0.6
  const MOC = s8 + 0.5
  const P8 = s8 + 0.02 // wiązka wchodzi na dobry kod
  const las8 = (t: number) => lerp(3.4, KOD_D - 0.35, k(t, P8, MOC, Easing.bezier(0.4, 0, 0.7, 0.9)))
  const poza7: Poza = (d, t) => {
    duzy(d, { szer: szer7(t), pola: k(t, pus + 0.16, pus + 0.6, OUT) })
    const c = wKodzie(t, K7)
    return { kadr: c, ust: swiatlo(c, TLO, { cienR: 70 }) }
  }
  B.ujecie({ od: s7 - 0.06, sc: kodem(B, s7 - 0.06), poza: poza7 })
  wiazka(B, s7 + 0.24, pus + 0.4, (t, c) => naEkran(c, naEt(0, lerp(3.2, KOD_G - 0.16, k(t, s7 + 0.24, H7, Easing.in(Easing.quad)))))[1] + drzy(t, H7) - 1000 * k(t, pus - 0.02, pus + 0.36, IN), { poza: poza7 })
  const bok7 = (zn: number): V3 => naEt((zn * (KOD_W + 10)) / 4, -0.55)
  B.napis('puste miejsce', pus + 0.3, s8 - 0.08)
  B.podpis('ponad 3 mm', bok7(-1), pon - 0.04, s8 - 0.06, 40, 362)
  B.podpis('ponad 3 mm', bok7(1), kaz - 0.04, s8 - 0.06, -40, 362)
  B.dz('klik', H7, 0.7)
  B.dz('wysun', pus + 0.12, 0.8)
  B.dz('klik', pon, 0.6)
  B.dz('klik', kaz, 0.6)

  // ═════ 8. Wiązka przechodzi na wylot: odczytany numer, zielone zalanie, GOTOWE ═════
  const y8 = (t: number) => naEkran(wKodzie(t, K7), naEt(0, las8(t)))[1]
  wiazka(B, P8, MOC + 0.02, (t) => y8(t), { poza: poza7 })
  const k8: Kl[] = [
    { t: MOC - 0.1, ...SZ, az: 9, d: 98 },
    { t: MOC + 0.5, ...SZ, az: 5, d: 106 },
    { t: s9 + 0.6, ...SZ, az: -2, d: 103 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(MOC + 1, k8, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const PRN = MOC + 0.75
  const SK8 = MOC + 0.24
  const poza8: Poza = (d, t) => {
    const c = lot(t, k8)
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: PD, wystaje: 5.35, druk: 'druk', ugiecie: UG })
    const q = lerp(5, 0.3, k(t, SK8, SK8 + 0.36, IO))
    dodane(d).las.value.set(2 * SKOK + q, t > SK8 && t < SK8 + 0.36 ? 0.06 : 0, 0.3, SZER - 0.3)
    w8(d, c, oknoSlowa(t, MOC + 0.36, s9 - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.36, MOC + 0.6, OUT)) })
    return { kadr: c, ust: zalane(ZIEL, cien(c)) }
  }
  B.ujecie({ od: MOC, sc: odWiazki(MOC, 0.34, y8), poza: poza8 })
  B.N.push({ od: PRN - 0.06, doo: s9 - 0.06, poza: poza8, el: (t, c) => {
    const [x, y] = naEkran(c, naDruku(-0.2))
    return <Odczyt t={t} od={PRN - 0.06} doo={s9 - 0.06} x={x} y={y + 66} />
  } })
  B.dz('szum', P8 + 0.2, 0.5)
  B.dz('skaner', MOC - 0.08, 0.7)
  B.dz('uderzenie', MOC + 0.36, 0.9)
  B.dz('skaner', PRN - 0.06, 0.4)

  // ═════ 9. Kod dalej nieczytelny: przerwy w druku w tych samych miejscach, zużyta głowica; serwis ═════
  const glo = T(9, 'głowica')
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  const K9: Km[] = [
    { t: s9 - 0.1, x: 0, y: -0.7, z: 11, pol: 82, skr: 3 },
    { t: s9 + 0.8, x: 0.2, y: -1.4, z: 8.4, pol: 86, skr: 1 },
    { t: glo + 0.4, x: 0.2, y: -1.4, z: 7.9, pol: 85, skr: -1 },
  ]
  const H9 = [s9 + 0.66, T(9, 'nie') + 0.18]
  const poza9: Poza = (d, t) => {
    duzy(d, { braki: 1 })
    const c = wKodzie(t, K9)
    return { kadr: c, ust: swiatlo(c, TLO, { cienR: 60 }) }
  }
  B.ujecie({ od: s9 - 0.06, sc: kodem(B, s9 - 0.06), poza: poza9 })
  wiazka(B, s9 + 0.3, glo + 0.3, (t, c) => {
    const na = naEkran(c, naEt(0, KOD_G - 0.2))[1]
    if (t < H9[0]) return lerp(-20, na, k(t, s9 + 0.3, H9[0], Easing.in(Easing.quad)))
    const cof = -170 * k(t, H9[1] - 0.44, H9[1] - 0.24, OUT) * (1 - k(t, H9[1] - 0.22, H9[1], IN))
    return na + cof + (cof < -1 ? 0 : drzy(t, t < H9[1] - 0.1 ? H9[0] : H9[1])) - 1000 * k(t, glo - 0.36, glo - 0.12, IN)
  }, { poza: poza9 })
  const PRZERWA: V3 = naEt(1.18, -1.05)
  B.podpis('przerwy w druku', PRZERWA, T(9, 'nie') - 0.02, glo - 0.12, 400, 285)
  B.dz('klik', H9[0], 0.8)
  B.dz('klik', H9[1], 0.8)
  const kG: Kl[] = [
    { t: glo - 0.2, az: 24, el: -21, d: 31, cel: [2.6, 16.9, 15.8], fov: 28, dy: 0.06 },
    { t: glo + 0.7, az: 8, el: -25, d: 24, cel: [2.6, 16.8, 16], fov: 28, dy: 0.06 },
    { t: q.zgl + 0.5, az: 1, el: -26, d: 22.5, cel: [2.6, 16.6, 16], fov: 28, dy: 0.06 },
  ]
  B.ujecie({
    od: glo - 0.14,
    sc: kodem(B, glo - 0.14),
    poza: (d, t) => {
      samaGlowica(d)
      return { kadr: lot(t, kG), ust: jasno({ podloga: false, cienR: 12, cienCel: PAS, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
    },
  })
  B.napis('głowica może być zużyta', glo + 0.42, q.zgl - 0.1)
  scenaKoncowa(B, { ...q, p: PAS })
  return q
}

export const Zt220KodySieNieSkanuja = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z16', 'druk-z17'])
export const Zt230KodySieNieSkanuja = utworzFilm('ZT230', film)
