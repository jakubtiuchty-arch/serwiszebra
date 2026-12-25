import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, SZARY, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, otworz, warstwa } from '../zd220/okna'
import { IOQ, SPR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { KAL_SZER, KAL_X, SKOK, SZER, TRZ_P, TRZ_T, torKalki, type Drukarka } from './model'
import { Budowa, ZIEL, ZOLTE, cien, haslo, miesz, odl, oknoSlowa, otwarta, panel, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, zamknij, type Koniec, type St, type Ujecie } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, KL, PAUZA, RDY, kadry200, lcdObok, menu200, poz } from './Zestaw200'
import type { StanLcd } from './lcd200'
import type { Poza } from './Zasoby'

// ZT220 / ZT230: taśma założona, a drukarka ma ustawiony druk bez taśmy.
// Motyw: przełącznik. Kadr dzieli pionowa granica: z lewej drukarka i etykieta „z taśmą”, z prawej „bez taśmy”.
// Granica przesuwa się jak przełącznik; próba paznokciem rozstrzyga, która połowa zajmuje cały ekran.

type Sc = NonNullable<Ujecie['sc']>
type X = (t: number) => number
const PELNY = 2400 // granica za prawym brzegiem razem z podpisami
const PUSTY = -480 // granica za lewym brzegiem
const lewa = (x: X): Sc => (t) => (x(t) >= 1920 ? null : x(t) <= 0 ? 'M0 0Z' : `M0 0H${x(t).toFixed(1)}V1080H0Z`)
const prawa = (x: X): Sc => (t) => (x(t) <= 0 ? null : x(t) >= 1920 ? 'M0 0Z' : `M${x(t).toFixed(1)} 0H1920V1080H${x(t).toFixed(1)}Z`)
/** kolor rusza z diody: pionowa szczelina otwiera się na boki jak rozsuwane drzwi */
const zDiody = (a: number, p: V3, kadr: (t: number) => Kadr, dl = 0.52): Sc => (t) => {
  if (t >= a + dl) return null
  const [x, y] = naEkran(kadr(t), p)
  const v = k(t, a, a + dl * 0.34, OUT)
  const u = k(t, a + dl * 0.2, a + dl, IO)
  const [x0, x1] = [lerp(x - 14, -2, u), lerp(x + 14, 1922, u)]
  const [y0, y1] = [lerp(y - 14, 0, v), lerp(y + 14, 1080, v)]
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}H${x1.toFixed(1)}V${y1.toFixed(1)}H${x0.toFixed(1)}Z`
}
const mieszK = (a: Kadr, b: Kadr, x: number): Kadr => ({ ...b, poz: lerp3(a.poz, b.poz, x), cel: lerp3(a.cel, b.cel, x), fov: lerp(a.fov ?? 28, b.fov ?? 28, x) })

const PLYTKA: React.CSSProperties = { position: 'absolute', whiteSpace: 'pre', fontSize: 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.15, color: TUSZ, background: '#FFFFFF', borderRadius: 18, padding: '10px 30px 14px' }
const SZP = new Map<string, number>()
/** szerokość płytki z podpisem w px */
const szerPlytki = (tx: string) => {
  let w = SZP.get(tx)
  if (w === undefined) {
    const c = document.createElement('canvas').getContext('2d')!
    c.font = `650 62px ${FONT}`
    c.letterSpacing = '-1.364px'
    SZP.set(tx, (w = c.measureText(tx).width + 60))
  }
  return w
}
/** krycie podpisu jadącego z granicą f: jest tylko wtedy, gdy cały mieści się w kadrze; wchodzi po tej chwili i gaśnie przed nią (0,13 s) */
const widac = (f: X, t: number, miesci: (x: number) => boolean) => {
  if (!miesci(f(t))) return 0
  const N = 26
  for (let i = 1; i <= N; i++) if (!miesci(f(t + (0.13 * i) / N)) || !miesci(f(t - (0.13 * i) / N))) return (i - 1) / N
  return 1
}
const MARG = 24 // odstęp podpisu od brzegu kadru, px
/** granica z uchwytem przełącznika; podpisy obu połówek jadą razem z nią (f = położenie granicy w czasie) */
const Granica: React.FC<{ f: X; t: number; l?: string; p?: string; y?: number; uchwyt?: boolean }> = ({ f, t, l, p, y = 80, uchwyt }) => {
  const x = f(t)
  const ods = uchwyt && y > 800 ? 104 : 34 // przy uchwycie podpisy stoją dalej od granicy
  const kL = l ? widac(f, t, (g) => g - ods - szerPlytki(l) >= MARG && g - ods <= 1920 - MARG) : 0
  const kP = p ? widac(f, t, (g) => g + ods >= MARG && g + ods + szerPlytki(p) <= 1920 - MARG) : 0
  return (
  <>
    <div style={{ position: 'absolute', left: x - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF', boxShadow: '0 0 30px rgba(19,32,43,.34)' }} />
    {kL > 0 && <div style={{ ...PLYTKA, top: y, right: 1920 - x + ods, opacity: kL }}>{l}</div>}
    {kP > 0 && <div style={{ ...PLYTKA, top: y, left: x + ods, opacity: kP }}>{p}</div>}
    {uchwyt && (
      <svg width={176} height={96} viewBox="-88 -48 176 96" style={{ position: 'absolute', left: x - 88, top: 940, overflow: 'visible' }}>
        <rect x={-80} y={-42} width={160} height={84} rx={42} fill={TUSZ} stroke="#FFFFFF" strokeWidth={8} />
        <path d="M-26 -17L-48 0L-26 17M26 -17L48 0L26 17" fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )}
  </>
  )
}

// ───────────────────────── próba paznokciem ─────────────────────────

const Y = 60
const PUSTKA = { podloga: false, klucz: [-14, 100, 30] as V3, cienCel: [0, Y, 0] as V3, cienR: 20 }
const ROWEK = '#D3D8DB'
const KRESKA = '#15171A'
/** ślad paznokcia przez całą etykietę, przez obie połówki kadru */
const RYSA: V3[] = Array.from({ length: 61 }, (_, i): V3 => {
  const u = i / 60
  return [lerp(-4.1, 4.1, u) + 0, Y + 0.02, lerp(0.95, -0.85, u) + 0.2 * Math.sin(u * 4.2) + 0.012 * Math.sin(u * 31)]
})
/** kolejne odcinki kadru [od x, do x, barwa śladu] */
const rysa = (c: Kadr, ile: number, pola: [number, number, string][], gr: number, id: string) => {
  if (ile <= 0.01) return null
  const n = Math.max(2, Math.round(ile * 60) + 1)
  const P = RYSA.slice(0, n).map((p) => naEkran(c, p))
  // ślad zwęża się na końcach: dwie krawędzie zamiast kreski stałej grubości
  const bok = (z: number) => P.map(([x, y], i) => {
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = (gr / 2) * Math.min(1, 0.25 + i / 5, 0.25 + (P.length - 1 - i) / 4) * (0.94 + 0.06 * Math.sin(i * 1.1))
    return `${(x - (z * w * (b[1] - a[1])) / l).toFixed(1)} ${(y + (z * w * (b[0] - a[0])) / l).toFixed(1)}`
  })
  const D = `M${[...bok(1), ...bok(-1).reverse()].join('L')}Z`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      {pola.map(([a, b, kol], i) => b - a > 0.5 && (
        <g key={i}>
          <clipPath id={`${id}${i}`}><rect x={a} y={0} width={b - a} height={1080} /></clipPath>
          <path d={D} fill={kol} clipPath={`url(#${id}${i})`} />
        </g>
      ))}
    </svg>
  )
}

/** nożyczki jadące wzdłuż linii cięcia (schemat) */
const Nozyczki: React.FC<{ x: number; y: number; kat: number; roz: number }> = ({ x, y, kat, roz }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${kat.toFixed(2)})`}>
      {[1, -1].map((z) => (
        <g key={z} transform={`rotate(${(z * roz).toFixed(2)}) scale(1 ${z})`}>
          <path d="M112 0L4 -17L-60 16L-52 34L6 8Z" fill={TUSZ} stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
          <circle cx={-84} cy={44} r={28} fill="none" stroke="#FFFFFF" strokeWidth={25} />
          <circle cx={-84} cy={44} r={28} fill="none" stroke={TUSZ} strokeWidth={13} />
        </g>
      ))}
      <circle r={6} cx={2} fill="#FFFFFF" />
    </g>
  </svg>
)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const Z230 = H.w === 'ZT230'
  const { PAN, DP, PB, ED } = kadry200(H)
  const WARN = BLEDY.bezTasmy
  const OTW = BLEDY.otwarta
  const stan = (d: Drukarka, st: St[], lcd: StanLcd) => {
    panel(d, st)
    if (Z230) d.lcd(lcd)
  }
  const ostrz = (d: Drukarka, t: number) => stan(d, WARN.st(t), WARN.lcd)
  const [RZ, RN] = [2.95, 2.25]
  const bezPokrywy = (d: Drukarka) => { d.czesci.drzwi.visible = false }
  /** linia granicy przy zwykłym przejściu, bez uchwytu i podpisów */
  const przejscie = (x: X, a: number, b: number) => B.N.push({ od: a - 0.05, doo: b + 0.05, el: (t) => (x(t) > -40 && x(t) < 1960 ? <Granica f={x} t={t} /> : null) })
  const zPrawej = (a: number, dl = 0.44): X => (t) => lerp(1960, -40, k(t, a, a + dl, IO))
  const zLewej = (a: number, dl = 0.44): X => (t) => lerp(-40, 1960, k(t, a, a + dl, IO))

  // środek między diodą, która świeci, a diodą, która miga
  const [L0, L3] = [LED(0), LED(3)]
  const DM: V3 = Z230 ? ED : [(L0[0] + L3[0]) / 2, (L0[1] + L3[1]) / 2, (L0[2] + L3[2]) / 2]

  // ═════ 1–3. Drukarka → żółte światło z diody → dwie diody → taśma w środku, ustawiony druk bez taśmy → drukuje dalej ═════
  const [s2, s3] = [S(2), S(3)]
  const FL = 1.5
  const DIO = Z230 ? T(1, 'żółto') : T(1, 'żółta')
  const PO1 = Z230 ? T(1, 'pokazuje') - 0.06 : T(1, 'druga') - 0.22 // granica staje pośrodku
  const ale = T(2, 'ale')
  const dal = T(3, 'drukować')
  const spr = T(3, 'sprawdź')
  const PO2 = ale - 0.06
  const WY2 = dal - 0.5 // połówki się rozchodzą, prawdziwa drukarka zajmuje cały kadr
  const ET = spr + 0.42 // etykieta sama
  const x1: X = (t) => (t < s2 - 0.3 ? lerp(PELNY, 960, k(t, PO1, PO1 + 0.5, IO)) : lerp(960, PELNY, k(t, s2 - 0.18, s2 + 0.34, IO)))
  const x2: X = (t) => (t < WY2 - 0.1 ? lerp(PELNY, 960, k(t, PO2, PO2 + 0.54, IO)) : lerp(960, PELNY, k(t, WY2, WY2 + 0.6, IO)))
  const DB = Z230 ? 13.4 : 11
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 116, cel: [0, 21.6, 0], fov: 28 },
    { t: 1.3, az: -7, el: 5, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: FL + 0.5, az: -5, el: 5, d: 95, cel: [-1, 22.2, 2], fov: 28 },
    { t: DIO - 0.1, az: -3, el: 4, d: DB * 1.06, cel: DM, fov: 28 },
    { t: s2 - 0.1, az: 2, el: 4, d: DB, cel: DM, fov: 28 },
    { t: s2 + 0.86, az: 40, el: 8, d: 110, cel: [0, 21.2, 0], fov: 28 },
    { t: ale, az: 42, el: 8, d: 116, cel: [0, 21.4, 0], fov: 28 },
    { t: ale + 0.6, az: 42.5, el: 8, d: 125, cel: [0, 21.8, 0], fov: 28 },
    { t: WY2 + 0.1, az: 44, el: 8, d: 126, cel: [0, 21.8, 0], fov: 28 },
    { t: dal + 0.5, az: 32, el: 15, d: 60, cel: [2, 13, 15], fov: 28 },
    { t: ET + 0.5, az: 25, el: 17, d: 50, cel: [2.2, 11.8, 18], fov: 28 },
  ]
  const REF2 = lot(T(2, 'taśmy'), k1, { dryf: 0 })
  const w0 = haslo({ tx: H.w, ref: lot(0.8, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const wZ = haslo({ tx: 'Z TAŚMĄ', ref: REF2, gora: GORA200, szer: 0.4, maxH: 7.15 })
  const wB = haslo({ tx: 'BEZ TAŚMY', ref: REF2, gora: GORA200, szer: 0.4, maxH: 7.15 })
  const DR = [dal - 0.1, spr + 0.36]
  const srodek = (t: number, znak: number) => {
    // przy podziale każda połówka pokazuje całą drukarkę
    const x = t < s2 + 0.5 ? (Z230 ? x1(t) : 1e4) : x2(t)
    return (0.25 * znak + 0.012) * clamp01((1920 - x) / 960)
  }
  const wDruku = (d: Drukarka, t: number, tasma: boolean) => {
    const c = wBok(lot(t, k1), srodek(t, tasma ? -1 : 1))
    if (t < FL) stan(d, GOTOWA, RDY)
    else ostrz(d, t)
    if (t > s2 - 0.5) bezPokrywy(d)
    const p = bieg(t, DR[0], DR[1], 9.5)
    if (tasma) d.barwiaca({ rz: RZ, rn: RN, posuw: p })
    d.etykiety({ posuw: 1 + p, wystaje: 1 + p, druk: 'druk', ugiecie: 0.7 })
    return c
  }
  /** wielkie słowo stoi dalej niż drukarka: dosunięte tak, żeby było na środku swojej połówki */
  const wPol = (w: ReturnType<typeof haslo>, tx: string, d: Drukarka, t: number, znak: number, kryc: number) => {
    if (kryc <= 0.003) return
    const m = w.miejsce(d)
    const [c0, c1] = [lot(t, k1), wBok(lot(t, k1), srodek(t, znak))]
    const [sx, sz] = [c1.poz[0] - c0.poz[0], c1.poz[2] - c0.poz[2]]
    const u = 32 / odl(c0)
    d.haslo(tx, [m.poz[0] - sx * u, m.poz[1], m.poz[2] - sz * u], m.h, m.a, TUSZ, kryc)
  }
  B.ujecie({ od: 0, doo: FL + 0.6, poza: (d, t) => { const c = wDruku(d, t, true); w0(d, c, 1, TUSZ); return { kadr: c, ust: jasno(cien(c)) } } })
  const p1: Poza = (d, t) => {
    const c = wDruku(d, t, true)
    w0(d, c, 1 - k(t, FL + 0.56, FL + 0.72), TUSZ)
    wPol(wZ, 'Z TAŚMĄ', d, t, -1, oknoSlowa(t, PO2 + 0.56, WY2 - 0.06))
    return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
  }
  B.ujecie({ od: FL, sc: zDiody(FL, L0, (t) => lot(t, k1)), poza: p1 })
  // prawa połowa: dioda, która miga (ZT220) / miejsce na ekran drukarki (ZT230)
  B.ujecie({
    od: PO1 - 0.02, doo: s2 + 0.4, sc: prawa(x1),
    poza: (d, t) => {
      const c = lot(t, k1)
      if (Z230) { tylkoPustka(d); return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) } }
      ostrz(d, t)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.N.push({ od: PO1, doo: s2 + 0.4, el: (t) => <Granica f={x1} t={t} uchwyt {...(Z230 ? { l: 'żółte diody', p: 'komunikat' } : { l: 'świeci', p: 'miga' })} /> })
  if (Z230) lcdObok(B, { a: PO1 + 0.02, b: s2 + 0.16, h: [[-9, WARN.lcd]], poza: p1, x: 1070, y: 300, w: 740, wDl: 0.4 })
  // prawa połowa: tak drukarka ma ustawiony druk
  B.ujecie({
    od: PO2 - 0.02, doo: WY2 + 0.66, sc: prawa(x2),
    poza: (d, t) => {
      const c = wDruku(d, t, false)
      wPol(wB, 'BEZ TAŚMY', d, t, 1, oknoSlowa(t, T(2, 'bez') - 0.06, WY2 - 0.06))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.podpis('taśma barwiąca', [7.6, TRZ_T[1] + 1.4, TRZ_T[0] + 1.2], T(2, 'taśma') + 0.22, ale - 0.02, 330, -250, { poza: p1 })
  B.N.push({ od: PO2, doo: WY2 + 0.66, el: (t) => <Granica f={x2} t={t} uchwyt y={940} l="w środku" p="w ustawieniach" /> })
  B.napis('drukuje dalej', dal + 0.02, ET - 0.02)
  B.dz('szum', 0.05, 0.4)
  B.dz('lampka', FL, 0.9)
  B.dz('uderzenie', FL + 0.16, 1)
  B.dz('wysun', DIO - 0.5, 0.5)
  B.dz('przelacznik', PO1 + 0.46, 0.9)
  B.dz('wysun', s2 + 0.2, 0.7)
  B.dz('klik', T(2, 'taśma') + 0.24, 0.4)
  B.dz('przelacznik', PO2 + 0.5, 1)
  B.dz('uderzenie', T(2, 'bez') - 0.02, 0.6)
  B.dz('wysun', WY2 + 0.3, 0.6)
  B.dz('druk', DR[0], 0.5, { dl: DR[1] - DR[0] })

  // ═════ 3b–4. Próba paznokciem: jeden ślad przez obie połówki; ciemnieje tylko na etykiecie termicznej ═════
  const [s4, s5] = [S(4), S(5)]
  const RY = [T(3, 'zarysuj') + 0.02, T(3, 'jedną') + 0.5]
  const PO3 = T(3, 'paznokciem') + 0.36
  const cie = T(4, 'ciemna')
  const WY3 = T(4, 'to') - 0.12
  const BT = T(4, 'taśma') - 0.36 // z powrotem drukarka
  const xE = zPrawej(ET)
  const x3: X = (t) => (t < cie + 0.4 ? lerp(PUSTY, 960, k(t, PO3, PO3 + 0.6, IO)) : lerp(960, PUSTY, k(t, WY3, WY3 + 0.62, IO)))
  const xB = zPrawej(BT)
  const kE: Kl[] = [
    { t: ET - 0.1, az: -28, el: 42, d: 25, cel: [0, Y, 0], fov: 30 },
    { t: RY[0], az: -14, el: 54, d: 18, cel: [0, Y, 0], fov: 30 },
    { t: PO3 + 0.6, az: -5, el: 61, d: 15.6, cel: [0, Y, 0], fov: 30 },
    { t: WY3, az: 0, el: 63, d: 14.8, cel: [0, Y, 0], fov: 30 },
    { t: BT + 0.4, az: 8, el: 58, d: 15.6, cel: [0, Y, 0], fov: 30 },
  ]
  /** sama etykieta w pustej przestrzeni */
  const sama = (K: Kl[], tlo?: string, reszta?: (d: Drukarka, t: number) => void): Poza => (d, t) => {
    tylkoPustka(d)
    d.tasmy[0].ustaw(-SKOK / 2 - 0.15, SKOK / 2 + 0.15, (s) => [s, Y], -SZER / 2, SKOK / 2, 'puste')
    reszta?.(d, t)
    return { kadr: lot(t, K, { dryf: 0.4 }), ust: jasno({ ...PUSTKA, ...(tlo ? { tlo } : {}) }) }
  }
  const TLO_Z = '#A9BAC4' // tło połówki „z taśmą”
  B.ujecie({ od: ET - 0.02, sc: prawa(xE), poza: sama(kE) })
  przejscie(xE, ET, ET + 0.44)
  B.ujecie({ od: PO3 - 0.02, doo: WY3 + 0.66, sc: lewa(x3), poza: sama(kE, TLO_Z) })
  B.N.push({
    od: RY[0], doo: BT + 0.46, poza: sama(kE),
    el: (t, c) => {
      const [g, kon] = [Math.max(0, Math.min(1920, x3(t))), Math.max(0, Math.min(1920, xB(t)))]
      return rysa(c, k(t, RY[0], RY[1], IOQ), [[0, Math.min(g, kon), ROWEK], [g, kon, miesz(ROWEK, KRESKA, k(t, cie - 0.12, cie + 0.16))]], 26, 'ra')
    },
  })
  B.N.push({ od: PO3, doo: WY3 + 0.66, el: (t) => <Granica f={x3} t={t} uchwyt l="z taśmą" p="bez taśmy" /> })
  B.napis('próba paznokciem', RY[0] - 0.1, PO3 + 0.16)
  B.podpis('ciemna kreska', RYSA[49], cie + 0.04, WY3 + 0.62, 60, 300, { poza: sama(kE) })
  B.napis('etykiety termiczne', T(4, 'etykiety') + 0.02, BT + 0.02)
  B.dz('wysun', ET + 0.2, 0.6)
  B.dz('marszcz', RY[0] + 0.1, 1)
  B.dz('przelacznik', PO3 + 0.56, 0.8)
  B.dz('klik', cie, 1)
  B.dz('przelacznik', WY3 + 0.5, 1)
  B.dz('wysun', BT + 0.2, 0.6)

  // ═════ 4b–6. BEZ TAŚMY: pokrywa, głowica, cięcie taśmy, obie rolki z trzpieni, dźwignia ═════
  const s7 = S(7)
  const [otw, pod, prz, zsu, obi] = [T(5, 'otwórz'), T(5, 'podnieś'), T(5, 'przetnij'), T(5, 'zsuń'), T(5, 'rolki')]
  const opu = T(6, 'opuść')
  const ZAB = T(6, 'zablokuje') + 0.12
  const PAU = T(6, 'pauzę') + 0.06
  const PS = PAU - 0.96
  const TO = torKalki(RZ, RN, 0.5, H.w)
  const CI = TO.L - 6.4 // miejsce cięcia: przed trzpieniem nawijającym
  const CT = [prz + 0.02, T(5, 'taśmę') + 0.16]
  const CP = TO.p(CI)
  const k4: Kl[] = [
    { t: BT - 0.1, az: -26, el: 7, d: 114, cel: [0, 21.6, 0], fov: 28 },
    { t: s5 - 0.05, az: -12, el: 6, d: 106, cel: [0, 21.9, 0], fov: 28 },
    { t: otw + 0.6, az: 22, el: 13, d: 126, cel: [-2, 23, 0], fov: 28 },
    { t: pod + 0.12, az: 46, el: 14, d: 80, cel: [1, 18.4, 7], fov: 28 },
    { t: pod + 0.62, az: 48, el: 15, d: 52, cel: [1.6, 18, 10], fov: 28 },
    { t: CT[0], az: 26, el: 17, d: 38, cel: [2.2, 20.2, 14], fov: 28 },
    { t: CT[1] + 0.14, az: 28, el: 17, d: 36, cel: [2.2, 20.2, 14], fov: 28 },
    { t: obi, az: 50, el: 13, d: 62, cel: [5, 18.4, 8], fov: 28 },
    { t: opu - 0.1, az: 56, el: 11, d: 54, cel: [3.6, 17, 10], fov: 28 },
    { t: ZAB, az: 62, el: 8, d: 40, cel: [3.4, 15.8, 13], fov: 28 },
    { t: PS + 0.5, az: 64, el: 8, d: 39, cel: [3.4, 15.8, 13], fov: 28 },
  ]
  const w4 = haslo({ tx: 'BEZ TAŚMY', ref: lot(BT + 1.1, k4, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    if (t < pod + 0.3) ostrz(d, t)
    else if (t < ZAB) stan(d, OTW.st(t), OTW.lcd)
    else stan(d, PAUZA, RDY)
    w4(d, c, oknoSlowa(t, BT + 0.5, s5 - 0.02), TUSZ)
    d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
    d.etykiety({ posuw: 1.6, wystaje: 1.6, druk: 'druk', ugiecie: 0.8 })
    if (t > opu - 0.02) {
      zamknij(d, t, opu, ZAB)
      return { kadr: c, ust: jasno(cien(c)) }
    }
    const gl = k(t, pod + 0.34, pod + 0.62, SPR) + 0.024 * drga(t, pod + 0.6, 7, 8)
    d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.02, pod + 0.36, IO)
    d.glowica.rotation.x = -0.5 * gl
    if (t < CT[0]) d.barwiaca({ rz: RZ, rn: RN, kat: 0.5 * gl })
    else {
      // przecięta taśma: oba końce opadają, potem obie rolki zjeżdżają z trzpieni
      const [r1, r2] = [k(t, zsu + 0.02, zsu + 0.92, IN), k(t, zsu + 0.3, zsu + 1.2, IN)]
      d.barwiaca({ rz: RZ, rn: RN, kat: 0.5, folia: false })
      d.rolkaK.position.x += 60 * r1
      d.gilza.position.x += 60 * r2
      d.rolkaK.visible = r1 < 1
      d.gilza.visible = r2 < 1
      const op = k(t, CT[1] - 0.06, CT[1] + 0.3, SPR)
      const sz = 0.05 * k(t, CT[1] - 0.08, CT[1])
      d.blona.ustaw(-1, CI - sz, (s) => { const [z, y] = TO.p(s); const f = clamp01((s - CI + 4) / 4); return [z + 0.5 * op * f * f, y - 1.5 * op * f * f] }, KAL_X, KAL_SZER)
      d.arkusz.ustaw(CI + sz, TO.L + 2, (s) => { const [z, y] = TO.p(s); const f = clamp01((TO.L - 0.4 - s) / (TO.L - 0.4 - CI)); return [z - 0.7 * op * f * f, y - 0.9 * op * f * f] }, KAL_X, KAL_SZER)
      d.blona.g.position.x = 60 * r1
      d.arkusz.g.position.x = 60 * r2
      d.blona.g.visible = r1 < 1
      d.arkusz.g.visible = r2 < 1
    }
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: BT - 0.02, sc: prawa(xB), poza: p4 })
  przejscie(xB, BT, BT + 0.44)
  // linia cięcia w poprzek taśmy
  B.N.push({
    od: CT[0] - 0.24, doo: CT[1] + 0.26, poza: p4,
    el: (t, c) => {
      const [a, b] = [naEkran(c, [KAL_X - 0.3, CP[1] + 0.05, CP[0]]), naEkran(c, [KAL_X + KAL_SZER + 0.5, CP[1] + 0.05, CP[0]])]
      const u = k(t, CT[0], CT[1], IO)
      const kat = (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI
      const wj = 1 - k(t, CT[0] - 0.24, CT[0], OUT)
      const [x, y] = [lerp(b[0], a[0], u) + 260 * wj, lerp(b[1], a[1], u) - 60 * wj]
      const kr = k(t, CT[0] - 0.24, CT[0] - 0.1) * (1 - k(t, CT[1] + 0.06, CT[1] + 0.24))
      return (
        <div style={{ opacity: kr }}>
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <line x1={x} y1={y} x2={a[0]} y2={a[1]} stroke="#FFFFFF" strokeWidth={7} strokeDasharray="22 16" strokeLinecap="round" />
            {u > 0.01 && <line x1={b[0]} y1={b[1]} x2={x + 30 * Math.cos((kat * Math.PI) / 180)} y2={y + 30 * Math.sin((kat * Math.PI) / 180)} stroke="#C9D0D4" strokeWidth={6} />}
          </svg>
          <Nozyczki x={x} y={y} kat={kat} roz={4 + 15 * Math.abs(Math.cos((t - CT[0]) * 15))} />
        </div>
      )
    },
  })
  B.napis('przetnij taśmę', prz - 0.02, zsu - 0.12)
  B.napis('zsuń obie rolki', zsu + 0.04, opu - 0.16)
  B.podpis('trzpień', [7.9, TRZ_P[1], TRZ_P[0]], zsu + 1.24, opu - 0.12, 330, -150, { poza: p4 })
  B.napis('dźwignia w dół', opu + 0.02, PS - 0.02)
  B.dz('uderzenie', BT + 0.56, 0.7)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('dzwignia', pod + 0.36, 0.9)
  B.dz('ciecie', CT[0] + 0.14, 0.8)
  B.dz('oderwij', CT[1] + 0.1, 0.6)
  B.dz('kaseta', zsu + 0.6, 0.7)
  B.dz('wysun', zsu + 1.0, 0.6)
  B.dz('dzwignia', ZAB, 1)

  // panel: pauza kończy czynność, zostaje sam zielony STATUS
  const xP = zPrawej(PS)
  const DG6 = Z230 ? DP * 0.98 : DP * 1.3
  const P6: V3 = Z230 ? PB : [PAN[0] + 0.13 * DG6, PAN[1] - 0.2, PAN[2]]
  const kP: Kl[] = [
    { t: PS - 0.1, az: -9, el: 6, d: DG6 * 1.12, cel: P6, fov: 28 },
    { t: PAU, az: -2, el: 5, d: DG6, cel: P6, fov: 28 },
    { t: s7 + 0.3, az: 3, el: 5, d: DG6 * 0.98, cel: P6, fov: 28 },
  ]
  const pP: Poza = (d, t) => {
    const c = lot(t, kP, { dryf: 0.5 })
    stan(d, t < PAU + 0.06 ? PAUZA : GOTOWA, RDY)
    d.wcisnij(KL.pause, wcis(t, PAU))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: PS - 0.02, sc: prawa(xP), poza: pP })
  przejscie(xP, PS, PS + 0.44)
  B.R.push({ i: KL.pause, od: PAU - 0.1, doo: PAU + 0.12, poza: pP })
  B.napis('przycisk pauzy', T(6, 'naciśnij') + 0.02, s7 - 0.14, { x: 1370 })
  B.dz('wysun', PS + 0.2, 0.5)
  B.dz('dotyk', PAU, 1)
  B.dz('klik', PAU + 0.02, 0.8)
  B.dz('lampka', PAU + 0.08, 0.5)

  // ═════ 7. Nie ma kreski: granica wraca, wygrywa połowa „z taśmą” ═════
  const s8 = S(8)
  const L7 = s7 - 0.16
  const PO7 = T(7, 'nie') - 0.02
  const WY7 = T(7, 'kreski') + 0.36
  const ZT = T(7, 'potrzebują') + 0.02
  const xL = zLewej(L7, 0.4)
  const x7: X = (t) => (t < WY7 - 0.02 ? lerp(PUSTY, 960, k(t, PO7, PO7 + 0.52, IO)) : lerp(960, PELNY, k(t, WY7, WY7 + 0.62, IO)))
  const xZ = zLewej(ZT)
  const kF: Kl[] = [
    { t: L7, az: 16, el: 54, d: 17.6, cel: [0, Y, 0], fov: 30 },
    { t: PO7 + 0.5, az: 6, el: 60, d: 15.2, cel: [0, Y, 0], fov: 30 },
    { t: ZT + 0.4, az: -5, el: 62, d: 14.8, cel: [0, Y, 0], fov: 30 },
  ]
  B.ujecie({ od: L7 - 0.02, sc: lewa(xL), poza: sama(kF) })
  przejscie(xL, L7, L7 + 0.4)
  B.ujecie({ od: PO7, sc: lewa(x7), poza: sama(kF, TLO_Z) })
  B.N.push({
    od: L7, doo: ZT + 0.46, poza: sama(kF),
    el: (t, c) => {
      const obc = (x: number) => Math.max(0, Math.min(1920, x))
      const [g, kon, od] = [obc(x7(t)), obc(xL(t)), obc(xZ(t))]
      return rysa(c, 1, [[od, Math.max(od, g), ROWEK], [Math.max(g, od), kon, KRESKA]], 26, 'rb')
    },
  })
  B.N.push({ od: PO7, doo: WY7 + 0.66, el: (t) => <Granica f={x7} t={t} uchwyt l="z taśmą" p="bez taśmy" /> })
  B.podpis('nie ma kreski', RYSA[14], PO7 + 0.5, ZT - 0.06, 40, 300, { poza: sama(kF) })
  B.dz('wysun', L7 + 0.2, 0.5)
  B.dz('przelacznik', PO7 + 0.48, 0.8)
  B.dz('przelacznik', WY7 + 0.5, 1)
  B.dz('wysun', ZT + 0.2, 0.6)

  // drukarka z taśmą, potem ustawienie: komputer (ZT220) albo menu na ekranie (ZT230)
  const zmi = T(7, 'zmień')
  const MON: V3 = [86, 0, -8]
  const M = monitorOkien(MON, -0.04)
  const PDR = Z230 ? 0 : T(8, 'wybierz') + 0.06
  const WYB = Z230 ? 0 : T(8, 'termotransferowy') + 0.06
  const s9 = S(9)
  const k7: Kl[] = [
    { t: ZT - 0.1, az: 37, el: 9, d: 120, cel: [0, 21.6, 0], fov: 28 },
    { t: zmi + 0.02, az: 43, el: 8, d: 114, cel: [0, 21.6, 0], fov: 28 },
    ...(Z230
      ? [{ t: s8, az: 46, el: 8, d: 104, cel: [0, 21, 0] as V3, fov: 28 }]
      : [
          { t: lerp(zmi, s8, 0.55), az: 20, el: 8, d: 122, cel: [40, 22, -2] as V3, fov: 27 },
          M.kam(s8 + 0.36, 930, 66, { az: -7 }),
          M.kam(PDR + 0.1, 960, 39, { az: -4 }),
          M.kam(s9 + 0.3, 960, 33.5, { az: -1 }),
        ]),
  ]
  const w7 = haslo({ tx: 'Z TAŚMĄ', ref: lot(ZT + 1.2, k7, { dryf: 0 }), gora: GORA200 + 1.6, szer: 0.7 })
  const OKN = Z230 ? 0 : T(8, 'komputerze') + 0.12
  const p7: Poza = (d, t) => {
    const c = lot(t, k7)
    ostrz(d, t)
    bezPokrywy(d)
    d.barwiaca({ rz: RZ, rn: RN })
    d.etykiety({ posuw: 1.6, wystaje: 1.6, druk: 'druk', ugiecie: 0.8 })
    w7(d, c, oknoSlowa(t, ZT + 0.48, zmi - 0.02), TUSZ)
    if (!Z230) {
      const o = otworz(t, OKN)
      const pole = t < PDR ? 'druk-termiczny' : t < WYB ? 'druk-termiczny-a' : 'druk-transfer-a'
      d.op.pokazMonitor(MON, -0.04, { warstwy: t < OKN ? [] : [warstwa('druk-zt220', DRUK, o), warstwa(pole, DRUK, o)] })
    }
    return { kadr: c, ust: jasno(t < zmi + 0.1 ? cien(c) : { cienCel: [lerp(0, 24, k(t, zmi, s8)), 11, 0], cienR: 44 }) }
  }
  B.ujecie({ od: ZT - 0.02, sc: lewa(xZ), poza: p7 })
  przejscie(xZ, ZT, ZT + 0.44)
  B.dz('uderzenie', ZT + 0.54, 0.7)

  const MOC = s9 + 0.5
  let kPrzed: (t: number) => Kadr
  if (Z230) {
    const [men, ust, rod, dru] = [T(8, 'przycisk') + 0.04, T(8, 'ustawienia') + 0.1, T(8, 'rodzaj'), T(8, 'druk') + 0.04]
    const MA = zmi + 0.16
    const m = menu200(B, {
      a: MA + 0.3, b: s9 - 0.02, start: WARN.lcd, sc: prawa(zPrawej(MA)), st: ['y', null, null, null, null],
      kroki: [
        { t: men, kl: KL.lewy, lcd: { menu: 0 } },
        { t: ust, kl: KL.ok, lcd: poz('DARKNESS', '10.0') },
        { t: rod - 0.44, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6') },
        { t: rod - 0.12, kl: KL.wPrawo, lcd: poz('MEDIA TYPE', 'GAP/NOTCH') },
        { t: rod + 0.2, kl: KL.wPrawo, lcd: poz('PRINT METHOD', 'DIRECT THERMAL') },
        { t: dru, kl: KL.wGore, lcd: poz('PRINT METHOD', 'THERMAL TRANS') },
      ],
    })
    // ostrzeżenie trwa także w menu, więc druga dioda dalej miga
    const u = B.U[B.U.length - 1]
    u.od = MA - 0.02 // panel wjeżdża pierwszy, ekran wychodzi z niego dopiero, gdy go widać
    const pm = u.poza
    u.poza = (d, t) => { const r = pm(d, t); panel(d, WARN.st(t)); return r }
    przejscie(zPrawej(MA), MA, MA + 0.44)
    kPrzed = m.kadr
    const POD = { x: 496, y: 128 }
    B.napis('lewy przycisk', men - 0.5, T(8, 'wejdź') - 0.12, POD)
    B.napis('ustawienia', ust - 0.14, rod - 0.3, POD)
    B.napis('rodzaj druku', rod + 0.02, dru - 0.18, POD)
    B.napis('druk z taśmą', dru - 0.02, s9 - 0.5, POD)
  } else {
    const TRYB = M.srodek(DRUK, DRUK.tryb)
    B.N.push({ od: OKN + 0.4, doo: s9, poza: p7, el: (t, c) => <Kursor t={t} od={OKN + 0.4} doo={s9} kadr={c} p={lerp3([TRYB[0] + 9, TRYB[1] - 8, TRYB[2]], [TRYB[0] + 3.9, TRYB[1] - 0.1, TRYB[2]], k(t, OKN + 0.44, PDR - 0.06, IO))} klik={[PDR, WYB]} /> })
    B.N.push({ od: PDR + 0.04, doo: s9 - 0.2, poza: p7, el: (t, c) => <Obwod t={t} od={PDR + 0.04} doo={s9 - 0.2} kadr={c} P={M.rogi(DRUK, DRUK.tryb)} kol={ZOLTE} ods={7} /> })
    B.napis('ustawienia sterownika', T(8, 'ustawienia') - 0.02, PDR - 0.1, { y: 44 })
    B.napis('druk termotransferowy', T(8, 'druk') - 0.02, T(8, 'czyli') - 0.14, { y: 44 })
    B.napis('czyli z taśmą', T(8, 'czyli') - 0.02, s9 - 0.2, { y: 44 })
    B.dz('szum', zmi + 0.3, 0.4)
    B.dz('wysun', OKN + 0.06, 0.6)
    B.dz('klik', PDR, 0.7)
    B.dz('klik', WYB, 1)
    // panel z żółtymi diodami, zanim ustawienie zadziała
    const xK = zPrawej(s9 - 0.22)
    const kK: Kl[] = [
      { t: s9 - 0.3, az: -8, el: 4, d: 16, cel: DM, fov: 28 },
      { t: MOC + 0.2, az: -2, el: 4, d: 13, cel: DM, fov: 28 },
    ]
    kPrzed = (t) => lot(t, kK, { dryf: 0.5 })
    B.ujecie({ od: s9 - 0.24, sc: prawa(xK), poza: (d, t) => { const c = kPrzed(t); ostrz(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
    przejscie(xK, s9 - 0.22, s9 + 0.22)
    B.dz('wysun', s9, 0.5)
  }

  // ═════ 9–10. Zielony STATUS, GOTOWE; dioda dalej miga: czujnik taśmy; plansza serwisu ═════
  const s10 = S(10)
  const got = T(9, 'gotowe')
  const SZ = Z230 ? got - 0.8 : MOC + 0.36 // kamera odjeżdża od panelu
  const ALA = Z230 ? T(10, 'komunikat') - 0.1 : T(10, 'żółta') + 0.02
  const PO9 = T(10, 'czujnik') - 0.24
  const [zgl, ad, li] = [T(10, 'zgłoś'), T(10, 'serwis'), T(10, 'link')]
  const DG = Z230 ? 13.6 : 12.6
  const k9: Kl[] = [
    { t: MOC, az: -2, el: 4, d: DG, cel: DM, fov: 28 },
    { t: SZ, az: 1, el: 4, d: DG * 0.96, cel: DM, fov: 28 },
    { t: got - 0.1, az: 13, el: 6, d: 105, cel: [0, 21.8, 0], fov: 28 },
    { t: s10 - 0.02, az: 16, el: 6, d: 103, cel: [0, 21.8, 0], fov: 28 },
    { t: ALA + 0.66, az: 2, el: 4, d: DG * 1.02, cel: DM, fov: 28 },
    { t: PO9 + 0.5, az: 0, el: 4, d: Z230 ? DG : 15.4, cel: DM, fov: 28 },
    { t: zgl + 0.4, az: -4, el: 4, d: Z230 ? DG : 14.8, cel: DM, fov: 28 },
  ]
  const x9: X = (t) => (t < zgl - 0.7 ? lerp(-740, 960, k(t, PO9, PO9 + 0.56, IO)) : lerp(960, -740, k(t, zgl - 0.66, zgl - 0.16, IO)))
  const w9 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k9, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  const D9 = [got - 0.24, got + 0.62]
  const kadr9 = (t: number) => wBok(t < MOC + 1.15 ? mieszK(kPrzed(t), lot(t, k9), k(t, MOC + 0.5, MOC + 1.15, IO)) : lot(t, k9), 0.25 * clamp01(x9(t) / 960))
  const p9 = (d: Drukarka, t: number) => {
    const c = kadr9(t)
    if (t < ALA) stan(d, GOTOWA, RDY)
    else ostrz(d, t)
    const p = bieg(t, D9[0], D9[1], 12)
    d.etykiety({ posuw: 1 + p, wystaje: 1 + p, druk: 'druk', ugiecie: 0.7 })
    w9(d, c, oknoSlowa(t, got - 0.04, s10 - 0.02), '#FFFFFF')
    return c
  }
  B.ujecie({ od: MOC, sc: zDiody(MOC, L0, (t) => kPrzed(t)), poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  const pA: Poza = (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
  B.ujecie({ od: ALA, sc: zDiody(ALA, Z230 ? L0 : L3, kadr9), poza: pA })
  // z lewej wnętrze bez taśmy, z prawej dioda, która dalej miga
  const kW: Kl[] = [
    { t: PO9 - 0.1, az: 40, el: 10, d: 128, cel: [-1.2, 16.2, 0], fov: 28 },
    { t: zgl + 0.4, az: 47, el: 10, d: 118, cel: [-1.2, 16.2, 0], fov: 28 },
  ]
  B.ujecie({
    od: PO9 - 0.02, doo: zgl, sc: lewa(x9),
    poza: (d, t) => {
      const c = wBok(lot(t, kW), -0.25)
      ostrz(d, t)
      bezPokrywy(d)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.N.push({ od: PO9, doo: zgl - 0.12, el: (t) => <Granica f={x9} t={t} l="taśmy nie ma" p={Z230 ? 'komunikat zostaje' : 'dioda miga'} /> })
  B.napis('czujnik taśmy może być uszkodzony', T(10, 'czujnik') + 0.1, zgl - 0.34, { y: 910 })
  if (Z230) B.napis('drukarka gotowa', T(9, 'printer') - 0.04, SZ + 0.24)
  B.dz('uderzenie', MOC + 0.16, 1)
  B.dz('lampka', MOC, 0.9)
  B.dz('wysun', SZ + 0.4, 0.5)
  B.dz('uderzenie', got + 0.02, 0.8)
  B.dz('druk', D9[0], 0.5, { dl: D9[1] - D9[0] })
  B.dz('lampka', ALA, 0.9)
  B.dz('uderzenie', ALA + 0.16, 0.7)
  B.dz('przelacznik', PO9 + 0.5, 0.8)
  scenaKoncowa(B, { zgl, ad, li, p: Z230 ? L0 : L3 })
  return { zgl, ad, li }
}

export const Zt220TasmaWTrybieBezTasmy = utworzFilm('ZT220', film, ['druk-zt220', 'druk-termiczny', 'druk-termiczny-a', 'druk-transfer-a'])
export const Zt230TasmaWTrybieBezTasmy = utworzFilm('ZT230', film)
