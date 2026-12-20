import React from 'react'
import { naEkran, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, k, lerp } from '../hc100/wspolne'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { wysun } from './Docisk'
import { CZERW, IOQ, bieg, jasno, lot, type Kl } from './Film'
import { ET_X, SKOK, SZER, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, haslo, miesz, nawlekanie, oknoSlowa, przesunTasme, scenaKoncowa, startPrzyciskiem, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// Z drukarki ZT111 wychodzą puste etykiety: test bez komputera, próba paznokciem, taśma barwiąca, głowica.
// Motyw: biel. Puste etykiety zalewają kadr; każda rzecz, która się wydarza, zostawia w bieli czarny ślad.
// Sceny zmienia etykieta przejeżdżająca w dół przez cały kadr: najpierw pusta, potem coraz bardziej zadrukowana.

const BIEL = '#FFFFFF'
const CZERN = '#101417'
const skoki = (t: number, A: number[], dl = 0.3) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)

// ───────────────────────── etykieta przez cały kadr ─────────────────────────

const ARK = 1180 // wysokość etykiety razem z przerwą nad i pod nią
const ARK_DL = 0.62
type Slad = 'nic' | 'tekst' | 'rysa' | 'tasma' | 'druk'
/** co jest na etykiecie, która przejeżdża przez kadr (1920 × 1080) */
const tresc = (s: Slad): React.ReactNode => {
  if (s === 'tekst')
    return [0.62, 0.84, 0.5, 0.76, 0.58, 0.88, 0.44, 0.7].map((w, i) => <rect key={i} x={170} y={110 + i * 112} width={1580 * w} height={50} rx={6} fill={CZERN} />)
  if (s === 'rysa') return <path d="M300 800C620 690 760 560 980 500S1440 330 1640 210" fill="none" stroke={CZERN} strokeWidth={26} strokeLinecap="round" />
  if (s === 'tasma') return <rect x={0} y={250} width={1920} height={560} fill={CZERN} />
  if (s === 'druk')
    return (
      <>
        <text x={150} y={290} fontSize={230} fontWeight={760} letterSpacing="-0.02em" fill={CZERN}>PALETA 0417</text>
        {[3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 4, 2, 1, 1, 3, 1, 2].reduce<{ x: number; r: React.ReactNode[] }>((o, w, i) => {
          if (i % 2 === 0) o.r.push(<rect key={i} x={o.x} y={430} width={w * 30} height={480} fill={CZERN} />)
          return { x: o.x + w * 30, r: o.r }
        }, { x: 150, r: [] }).r}
      </>
    )
  return null
}
/** nowa scena wyłania się zza etykiety jadącej z góry na dół; kadr jest cały zakryty ok. połowy przejazdu */
const etykieta = (B: Budowa, a: number, poza: Poza, slad: Slad, g = 0.55) => {
  const doly = (t: number) => (1080 + ARK) * k(t, a, a + ARK_DL, IO) // dolna krawędź jadącej etykiety
  const sc: Ujecie['sc'] = (t) => {
    const y = doly(t) - ARK
    return y >= 1080 - 0.5 ? null : y <= 0 ? 'M0 0Z' : `M0 0H1920V${(y + 30).toFixed(1)}H0Z`
  }
  B.ujecie({ od: a, sc, poza })
  B.N.push({
    od: a,
    doo: a + ARK_DL,
    el: (t) => (
      <div style={{ position: 'absolute', left: 0, top: doly(t) - ARK, width: 1920, height: ARK, background: '#F3E3BC' }}>
        <div style={{ position: 'absolute', left: 14, right: 14, top: 26, bottom: 26, background: BIEL, borderRadius: 34 }} />
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 50 }}>{tresc(slad)}</svg>
      </div>
    ),
  })
  B.dz('druk', a, g, { dl: ARK_DL - 0.12 })
}

// ───────────────────────── etykieta z testu ─────────────────────────

/** wydruk konfiguracji: wartość z lewej, nazwa ustawienia z prawej; nazwy i kolejność z tabeli „Configuration Report Listing” w instrukcji serwisowej ZD421/ZD621 (ten sam system co w ZT111) */
const TEST: [string, string][][] = [
  [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['TRANSMISSIVE', 'SENSOR SELECT'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['832', 'PRINT WIDTH'], ['1230', 'LABEL LENGTH']],
  [['39.0IN 989MM', 'MAXIMUM LENGTH'], ['CONNECTED', 'USB COMM.'], ['NORMAL MODE', 'COMMUNICATIONS'], ['<~> 7EH', 'CONTROL CHAR'], ['<^> 5EH', 'COMMAND CHAR'], ['<,> 2CH', 'DELIM./CHAR'], ['ZPL II', 'ZPL MODE'], ['NO MOTION', 'MEDIA POWER UP'], ['FEED', 'HEAD CLOSE']],
]
const ustawienia = (n: number): Nadruk => (c, s) => {
  c.fillStyle = '#15171A'
  c.font = `600 ${0.4 * s}px Menlo, Consolas, monospace`
  TEST[n].forEach(([w, u], i) => {
    const y = (0.82 + i * 0.51) * s
    c.textAlign = 'left'
    c.fillText(w, 0.7 * s, y)
    c.fillText(u, 5.2 * s, y)
  })
}
const pasekTestu = (d: Drukarka, posuw: number, wystaje: number, ug: number) => {
  d.etykiety({ posuw, wystaje, druk: 'puste', ugiecie: ug })
  d.wydruk.g.visible = false
  wlasnaTasma(d, 'test', () => [ustawienia(0), ustawienia(1)]).ustaw(-1.75, Math.max(-1.75, wystaje), (s) => tor(s, ug), ET_X, posuw, 'druk')
}

// ───────────────────────── rysa ─────────────────────────

const Y = 60
const PUSTKA = { podloga: false, klucz: [-14, 100, 30] as V3, cienCel: [0, Y, 0] as V3, cienR: 20 }
/** ślad paznokcia po skosie etykiety, w cm */
const RYSA: V3[] = Array.from({ length: 41 }, (_, i): V3 => {
  const u = i / 40
  return [lerp(-3.5, 3.6, u) + 0.02 * Math.sin(u * 23), Y + 0.02, lerp(1.35, -1.25, u) + 0.14 * Math.sin(u * 4.2) + 0.035 * Math.sin(u * 41)]
})
/** rysa rysowana od 0 do ile; kol = barwa śladu */
const rysa = (c: Parameters<typeof naEkran>[0], ile: number, kol: string, gr: number) => {
  if (ile <= 0.01) return null
  const n = Math.max(2, Math.round(ile * 40) + 1)
  const P = RYSA.slice(0, n).map((p) => naEkran(c, p))
  // ślad zwęża się na końcach: dwie krawędzie zamiast kreski stałej grubości
  const bok = (z: number) => P.map(([x, y], i) => {
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = (gr / 2) * Math.min(1, 0.25 + i / 5, 0.25 + (P.length - 1 - i) / 4) * (0.86 + 0.14 * Math.sin(i * 1.9))
    return `${(x - (z * w * (b[1] - a[1])) / l).toFixed(1)} ${(y + (z * w * (b[0] - a[0])) / l).toFixed(1)}`
  })
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
      <path d={`M${[...bok(1), ...bok(-1).reverse()].join('L')}Z`} fill={kol} />
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const puste = (B: Budowa): Koniec => {
  const { T } = B
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))

  // ═════ 1. Puste etykiety, aż cały kadr jest biały; PUSTE ciemnieje ═════
  const wsz = T(1, 'wszystkie')
  const pus = T(1, 'puste')
  const ZAL = wsz - 0.78 // pusta etykieta zakrywa cały kadr, za nią wszystko jest białe
  const R1 = [0.12, 0.62, 1.12, 1.62, 2.12, 2.62, 3.12]
  const k1: Kl[] = [
    { t: 0, az: -36, el: 34, d: 14, cel: [1.4, 9.4, 23.8], fov: 34 },
    { t: 1, az: -22, el: 46, d: 19, cel: [1.7, 9.6, 23.6], fov: 34 },
    { t: 1.7, az: -15, el: 26, d: 46, cel: [1, 12.8, 18], fov: 30 },
    { t: ZAL + 0.1, az: -8, el: 6, d: 105, cel: [0, 22.4, 0], fov: 28 },
    { t: s2 + 0.3, az: -3, el: 6, d: 103, cel: [0, 22.4, 0], fov: 28 },
  ]
  const KON1 = s2 + 0.2
  const slowo1 = haslo({ tx: 'PUSTE', ref: lot(pus, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (biel: boolean): Poza => (d, t) => {
    d.etykiety({ posuw: 2 * SKOK + 1.2 + skoki(t, R1), wystaje: 13.4, druk: 'puste', ugiecie: 0.66 })
    const c = lot(t, k1)
    if (biel) slowo1(d, c, oknoSlowa(t, wsz - 0.08, KON1 - 0.01), miesz('#CFD6DA', CZERN, k(t, pus - 0.3, pus - 0.02)))
    return { kadr: c, ust: biel ? zalane(BIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: p1(false) })
  etykieta(B, ZAL, p1(true), 'nic', 0.7)
  for (const a of R1) B.dz('druk', a, 0.3, { dl: 0.28 })
  B.dz('prasa', pus - 0.04, 0.8)

  // ═════ 2. Test bez komputera: komputer odjeżdża, potem CANCEL i włącznik ═════
  const bez = T(2, 'bez')
  const wyl = T(2, 'wyłącz') + 0.2
  const hold = T(2, 'anulowania') - 0.02
  const wl = T(2, 'włącz') + 0.06
  const pusc = T(2, 'dioda') + 0.2
  const A2 = wyl - 0.5
  const PROJ = { tyt: 'Wydruk', w: [['Drukarka', 'Zebra ZT111'], ['Etykiety', '7 szt.']] as [string, string?][] }
  const k2: Kl[] = [
    { t: KON1, az: 14, el: 8, d: 138, cel: [-22, 17, -8], fov: 28 },
    { t: bez, az: 10, el: 8, d: 130, cel: [-20, 17, -8], fov: 28 },
    { t: bez + 0.75, az: -4, el: 7, d: 76, cel: [-2, 15, 6], fov: 28 },
    { t: A2 + 0.5, az: -8, el: 7, d: 58, cel: [-4, 17, 10], fov: 28 },
  ]
  etykieta(B, KON1, (d, t) => {
    const x = k(t, bez - 0.06, bez + 0.66, IN)
    if (x < 1) d.op.pokazMonitor([-46 - 110 * x, 0, -4 - 20 * x], 0.3, PROJ)
    d.etykiety({ posuw: 9, wystaje: -0.2, druk: 'puste' })
    const c = lot(t, k2)
    return { kadr: c, ust: jasno({ ...cien(c), cienR: 70 }) }
  }, 'nic')
  B.napis('test bez komputera', T(2, 'test') - 0.04, A2 - 0.14)
  B.dz('wysun', bez + 0.2, 0.5)
  startPrzyciskiem(B, { a: A2, b: s3 - 0.1, wyl, hold, wl, pusc, guz: [2] })
  B.napis('wyłącz', wyl - 0.2, hold - 0.2, { x: 480, rozm: 54 })
  B.napis('włącz', wl - 0.16, wl + 0.9, { x: 480, rozm: 54 })
  B.napis('przytrzymaj CANCEL', hold - 0.46, T(2, 'puść') - 0.16, { x: 1440, rozm: 54 })
  B.napis('puść, gdy zgaśnie', T(2, 'puść') - 0.04, s3 - 0.16, { x: 1440, rozm: 54 })
  B.dz('lampka', wl + 2, 0.8)
  B.dz('klik', pusc + 0.06, 0.6)

  // ═════ 3. Etykieta pełna tekstu: drukarka sprawna, błąd jest w komputerze ═════
  const pel = T(3, 'pełna')
  const spr = T(3, 'sprawna')
  const szu = T(3, 'szukaj')
  const R3 = [s3 + 0.1, s3 + 0.5]
  const k3: Kl[] = [
    { t: s3 - 0.2, az: -24, el: 34, d: 26, cel: [1.6, 11, 21], fov: 32 },
    { t: pel, az: -10, el: 54, d: 17.5, cel: [0.4, 9.8, 23], fov: 32 },
    { t: T(3, 'drukarka'), az: -5, el: 52, d: 18.5, cel: [0.4, 9.9, 22.8], fov: 32 },
    { t: spr + 0.2, az: -12, el: 14, d: 72, cel: [0, 14, 10], fov: 30 },
    { t: szu + 0.55, az: 12, el: 7, d: 78, cel: [-38, 18.5, -4], fov: 28 },
    { t: s4 + 0.4, az: 16, el: 6, d: 64, cel: [-42, 20, -4], fov: 28 },
  ]
  const okno = (t: number) => ({ tyt: 'Szukaj błędu tutaj', w: [['Komputer'], ['Sterownik'], ['Projekt etykiety']] as [string, string?][], traf: t < T(3, 'sterowniku') - 0.08 ? 0 : t < T(3, 'projekcie') - 0.08 ? 1 : 2 })
  const p3: Poza = (d, t) => {
    const p = skoki(t, R3, 0.36)
    pasekTestu(d, p + 0.001, -0.2 + p, 0.6)
    if (t > szu - 0.5) d.op.pokazMonitor([lerp(-120, -46, k(t, szu - 0.3, szu + 0.4, OUT)), 0, -4], 0.3, okno(t))
    const c = lot(t, k3)
    return { kadr: c, ust: jasno({ ...cien(c), ...(t > szu - 0.5 ? { cienR: 80 } : {}) }) }
  }
  etykieta(B, s3 - 0.3, p3, 'nic')
  B.ujecie({ od: spr - 0.14, doo: szu + 0.1, krag: { p: [1.85, 10.5, 22], dl: 0.36 }, poza: (d, t) => ({ kadr: p3(d, t).kadr, ust: zalane(ZIEL, cien(lot(t, k3))) }) })
  B.ujecie({ od: szu - 0.12, krag: { p: [-12, 14, 0], dl: 0.36 }, poza: p3 })
  B.napis('pełna tekstu', pel - 0.04, T(3, 'jest') - 0.24, { x: 225 })
  B.napis('drukarka sprawna', T(3, 'jest') - 0.02, szu - 0.16)
  for (const a of R3) B.dz('druk', a, 0.5, { dl: 0.36 })
  B.dz('uderzenie', spr, 0.8)
  B.dz('szum', szu, 0.4)
  B.dz('klik', T(3, 'sterowniku'), 0.7)
  B.dz('klik', T(3, 'projekcie'), 0.7)

  // ═════ 4. Test też pusty. Rysa paznokciem ═════
  const pst = T(4, 'pusty')
  const spw = T(4, 'sprawdź')
  const bar = T(4, 'barwiącej')
  const zad = T(4, 'zadrap')
  const R4 = [s4 + 0.1, s4 + 0.5]
  const k4: Kl[] = [
    { t: s4 - 0.2, az: -22, el: 34, d: 26, cel: [1.6, 11, 21], fov: 32 },
    { t: pst, az: -8, el: 52, d: 18, cel: [1.9, 9.8, 23], fov: 32 },
    { t: spw, az: -4, el: 54, d: 17, cel: [1.9, 9.8, 23], fov: 32 },
  ]
  etykieta(B, s4 - 0.3, (d, t) => {
    const p = skoki(t, R4, 0.36)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: 0.6 })
    const c = lot(t, k4)
    return { kadr: c, ust: zalane(CZERW, cien(c)) }
  }, 'tekst')
  B.napis('test też pusty', T(4, 'też') - 0.04, spw - 0.16)
  for (const a of R4) B.dz('druk', a, 0.5, { dl: 0.36 })
  // taśma barwiąca wjeżdża na miejsce
  const TAS = T(4, 'taśmy')
  const k4b: Kl[] = [
    { t: spw - 0.1, az: 34, el: 12, d: 60, cel: [1.6, 17, 8], fov: 28 },
    { t: TAS, az: 46, el: 13, d: 50, cel: [2.4, 17, 9], fov: 28 },
    { t: zad, az: 56, el: 12, d: 45, cel: [2.6, 17, 10], fov: 28 },
  ]
  etykieta(B, spw - 0.16, (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.etykiety({ posuw: 9, wystaje: 3.6, druk: 'puste' })
    d.barwiaca(t > TAS - 0.5 ? {} : null)
    // pyta, czy taśma jest potrzebna: miga dwa razy, zanim zostanie
    if (t > TAS - 0.5 && t < bar) przesunTasme(d, 40 * (1 - k(t, TAS - 0.5, TAS + 0.24, OUT)))
    const c = lot(t, k4b)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }, 'nic')
  B.podpis('taśma barwiąca', [5.6, 24.4, 7.4], TAS + 0.22, zad - 0.34, 330, -60)
  B.dz('nasun', TAS, 0.7)

  // etykieta leży sama; rysa jaśniutka, po chwili ciemnieje
  const R = [zad + 0.12, T(4, 'paznokciem') + 0.5]
  const cie = T(5, 'ciemna')
  const ter = T(5, 'termiczna')
  const dk5 = T(5, 'drukuje')
  const k4c: Kl[] = [
    { t: zad - 0.2, az: -26, el: 44, d: 23, cel: [0, Y, 0], fov: 30 },
    { t: R[1], az: -14, el: 56, d: 16.5, cel: [0, Y, 0], fov: 30 },
    { t: cie + 0.5, az: -6, el: 62, d: 13.6, cel: [0, Y, 0], fov: 30 },
    { t: dk5, az: 2, el: 60, d: 15, cel: [0, Y, 0], fov: 30 },
  ]
  const sama = (K: Kl[], tlo?: string): Poza => (d, t) => {
    tylkoPustka(d)
    d.tasmy[0].ustaw(-SKOK / 2 - 0.15, SKOK / 2 + 0.15, (s) => [s, Y], -SZER / 2, SKOK / 2, 'puste')
    const c = lot(t, K, { dryf: 0.4 })
    return { kadr: c, ust: tlo ? zalane(tlo, PUSTKA) : jasno(PUSTKA) }
  }
  const ROWEK = '#D9DCDD'
  etykieta(B, zad - 0.28, sama(k4c), 'nic')
  B.ujecie({ od: ter - 0.2, krag: { p: [0, Y, 0], dl: 0.4 }, poza: sama(k4c, ZOLTE) })
  B.N.push({ od: R[0], doo: dk5 - 0.4 + ARK_DL / 2, poza: sama(k4c), el: (t, c) => rysa(c, k(t, R[0], R[1], IOQ), miesz(ROWEK, CZERN, k(t, cie - 0.1, cie + 0.16)), 24) })
  B.napis('zadrap paznokciem', zad + 0.2, s5 - 0.14)
  B.napis('ciemna kreska', cie - 0.04, T(5, 'etykieta') - 0.16)
  B.napis('etykieta termiczna', T(5, 'etykieta') - 0.04, dk5 - 0.34)
  B.dz('marszcz', R[0] + 0.1, 0.9)
  B.dz('klik', cie, 1)
  B.dz('szum', ter - 0.1, 0.4)

  // ═════ 5b. Termiczna drukuje bez taśmy ═════
  const bz5 = T(5, 'bez')
  const R5 = [dk5 + 0.34, dk5 + 0.68, dk5 + 1.02, dk5 + 1.36]
  const k5: Kl[] = [
    { t: dk5 - 0.4, az: 40, el: 18, d: 54, cel: [2.4, 15.4, 12], fov: 28 },
    { t: bz5 + 0.2, az: 32, el: 22, d: 46, cel: [2.4, 14.6, 14], fov: 28 },
    { t: s6 + 0.3, az: 24, el: 26, d: 42, cel: [2.2, 13.6, 16], fov: 28 },
  ]
  etykieta(B, dk5 - 0.4, (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    const x = k(t, dk5 - 0.12, dk5 + 0.36, IN)
    d.barwiaca(x < 1 ? {} : null)
    if (x > 0 && x < 1) przesunTasme(d, 44 * x)
    const p = skoki(t, R5)
    d.etykiety({ posuw: 2 * SKOK + p, wystaje: Math.min(1 + p, 13.4), druk: 'druk', ugiecie: 0.6 })
    const c = lot(t, k5)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }, 'rysa')
  B.napis('drukuje bez taśmy', dk5 + 0.06, s6 - 0.14)
  for (const a of R5) B.dz('druk', a, 0.4, { dl: 0.28 })
  B.dz('wysun', dk5 + 0.1, 0.5)

  // ═════ 6. Nie ma kreski: potrzebna taśma, barwiącą stroną do etykiety ═════
  const zal = T(6, 'załóż')
  const bst = T(6, 'barwiąca')
  const dot = T(6, 'dotykać')
  const eti = T(6, 'etykiety')
  const k6: Kl[] = [
    { t: s6 - 0.3, az: 20, el: 46, d: 20, cel: [0, Y, 0], fov: 30 },
    { t: zal, az: 10, el: 58, d: 15, cel: [0, Y, 0], fov: 30 },
  ]
  etykieta(B, s6 - 0.08, sama(k6), 'nic')
  B.N.push({ od: s6 + 0.4, doo: zal - 0.16 + ARK_DL / 2, poza: sama(k6), el: (t, c) => rysa(c, k(t, s6 + 0.42, s6 + 0.8, IOQ), ROWEK, 24) })
  B.napis('nie ma kreski', T(6, 'ma') + 0.06, zal - 0.14)
  B.dz('marszcz', s6 + 0.44, 0.8)

  const pce = T(7, 'przeciągnij')
  const pod = T(7, 'pod')
  const naw = T(7, 'nawiń')
  const opu = T(7, 'opuść')
  const zab = T(7, 'zablokuje') + 0.12
  const K = { rol: zal + 0.16, gil: zal + 0.34, sci: bst + 0.1, pce, pod: pod + 0.06, gora: T(7, 'głowicą') + 0.4, naw: naw + 0.22, obr: T(7, 'gilzę') + 0.04, nap: opu - 0.04, opu, zab }
  const zakladanie = nawlekanie(K)
  const k7: Kl[] = [
    { t: zal - 0.2, az: 34, el: 13, d: 62, cel: [4, 18.4, 8], fov: 28 },
    { t: bst + 0.2, az: 28, el: 14, d: 48, cel: [3, 18.8, 9], fov: 28 },
    { t: s7 - 0.1, az: 36, el: 12, d: 38, cel: [2.4, 18.4, 8.6], fov: 28 },
    { t: pod + 0.1, az: 62, el: 5, d: 32, cel: [2.6, 15, 10.5], fov: 28 },
    { t: naw, az: 38, el: 10, d: 31, cel: [2.2, 17, 14], fov: 28 },
    { t: opu - 0.1, az: 30, el: 11, d: 27, cel: [2.4, 19.4, 14], fov: 28 },
    { t: zab - 0.05, az: 56, el: 8, d: 36, cel: [3.4, 15.4, 14], fov: 28 },
    { t: s8 + 0.3, az: 52, el: 9, d: 37, cel: [3.2, 15.4, 14], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.etykiety({ posuw: 9, wystaje: 2.4, druk: 'puste' })
    zakladanie(d, t)
    const c = lot(t, k7)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  etykieta(B, zal - 0.16, p7, 'nic')
  B.napis('załóż taśmę', zal + 0.2, bst - 0.2)
  B.dz('nasun', K.rol + 0.24, 0.7)
  B.dz('nasun', K.gil + 0.24, 0.7)

  // przekrój: taśma nad etykietą, czarna strona w dół; dotyka i zostawia czarny ślad
  const DOT = dot + 0.2
  const ODR = eti + 0.16
  const k6b: Kl[] = [
    { t: bst - 0.2, az: 62, el: 9, d: 24, cel: [0, Y + 1.5, 0], fov: 28 },
    { t: DOT, az: 52, el: 12, d: 20, cel: [0, Y + 0.9, 0], fov: 28 },
    { t: s7 + 0.3, az: 40, el: 32, d: 20, cel: [0, Y + 0.6, 0], fov: 28 },
  ]
  const nadEt = (t: number) => 3 - 2.96 * k(t, T(6, 'musi') + 0.08, DOT, IOQ) + 3.4 * k(t, ODR, ODR + 0.5, IO)
  const taLuk = (t: number, gr: number): [number, number][] => Array.from({ length: 25 }, (_, i) => {
    const z = lerp(-7, 7, i / 24)
    return [z, Y + gr + nadEt(t) + 0.055 * Math.max(0, Math.abs(z) - 1.6) ** 2]
  })
  etykieta(B, bst - 0.22, (d, t) => {
    tylkoPustka(d)
    d.tasmy[0].ustaw(-SKOK * 1.5, SKOK * 1.5, (s) => [s, Y], -SZER / 2, SKOK / 2, 'puste')
    const sl = k(t, DOT - 0.04, DOT + 0.08)
    // ślad dokładnie tam, gdzie taśma dotknęła etykiety
    if (sl > 0) d.op.wstega(0, [[-1.55, Y + 0.02], [1.55, Y + 0.02]], -3.9, 7.8, CZERN)
    d.op.wstega(1, taLuk(t, 0.04), -4.6, 9.2, '#0B0D0F')
    d.op.wstega(2, taLuk(t, 0.13), -4.6, 9.2, '#79838B')
    const c = lot(t, k6b)
    return { kadr: c, ust: jasno(PUSTKA) }
  }, 'tasma')
  B.podpis('barwiąca strona', (t) => { const [z, y] = taLuk(t, 0.02)[22]; return [4.5, y, z] }, bst + 0.16, T(6, 'musi') + 0.06, 250, 210)
  B.napis('dotyka etykiety', dot - 0.04, s7 - 0.3)
  B.dz('prasa', DOT, 0.9)
  B.dz('oderwij', ODR + 0.2, 0.6)

  // ═════ 7. Nawlekanie ═════
  etykieta(B, s7 - 0.22, p7, 'tasma')
  B.napis('pod głowicą', pod - 0.04, naw - 0.16)
  B.napis('na gilzę', T(7, 'na') - 0.06, opu - 0.14)
  B.napis('opuść dźwignię', opu - 0.02, zab - 0.2)
  B.napis('zablokowana', zab - 0.04, s8 - 0.3)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod + 0.2, 0.5)
  B.dz('pokretlo', K.obr, 0.5)
  B.dz('napiecie', K.nap, 0.9)
  B.dz('dzwignia', zab, 1)
  B.dz('uderzenie', zab, 0.6)

  // ═════ 8. Tekst na etykiecie. GOTOWE ═════
  const got = T(8, 'gotowe')
  const GR = got - 0.44
  const KON8 = s9 + 0.12
  const R8 = [s8, s8 + 0.36, s8 + 0.72, s8 + 1.08, s8 + 1.44, s8 + 1.8, s8 + 2.16]
  const k8: Kl[] = [
    { t: s8 - 0.2, az: -24, el: 40, d: 19, cel: [1.8, 10.4, 22.6], fov: 32 },
    { t: T(8, 'etykiecie'), az: -10, el: 42, d: 25, cel: [1.7, 10.6, 22.4], fov: 32 },
    { t: GR + 0.28, az: -4, el: 6, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: KON8 + 0.3, az: 1, el: 6, d: 103, cel: [0, 22.4, 0], fov: 28 },
  ]
  const slowo8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.2, k8, { dryf: 0 }), szer: 0.76 })
  const p8 = (z: boolean): Poza => (d, t) => {
    const p = skoki(t, R8, 0.28)
    d.etykiety({ posuw: 3 * SKOK + p, wystaje: Math.min(13.4, 2 + p), druk: 'druk', ugiecie: 0.66 })
    const c = lot(t, k8)
    if (z) slowo8(d, c, oknoSlowa(t, GR + 0.3, KON8 - 0.01), BIEL)
    return { kadr: c, ust: z ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  etykieta(B, s8 - 0.26, p8(false), 'druk')
  B.ujecie({ od: GR, krag: { p: [1.85, 10, 24], dl: 0.36 }, poza: p8(true) })
  B.napis('tekst na etykiecie', T(8, 'tekst') + 0.06, GR - 0.16)
  for (const a of R8) B.dz('druk', a, 0.4, { dl: 0.28 })
  B.dz('uderzenie', GR + 0.3, 1)

  // ═════ 9. Dalej pusto: głowica albo jej kabel ═════
  const glo = T(9, 'głowica')
  const kab = T(9, 'kabel')
  const mog = T(9, 'mogą')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: KON8, az: 34, el: 18, d: 46, cel: [2, 14.6, 14], fov: 28 },
    { t: glo + 0.1, az: 30, el: 22, d: 34, cel: [2, 15.2, 14], fov: 28 },
    { t: kab, az: 40, el: 52, d: 34, cel: [1.2, 15, 9], fov: 28 },
    { t: zgl + 0.4, az: 46, el: 56, d: 31, cel: [0.8, 15, 8.6], fov: 28 },
  ]
  etykieta(B, KON8, (d, t) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.kalka.visible = d.rolka.visible = d.wieszak.visible = false
    const p = bieg(t, KON8 + 0.1, glo, 5)
    d.etykiety({ posuw: 9 + p, wystaje: 2 + p, druk: 'puste' })
    d.tasma.g.visible = false
    d.op.kabelGl(1.1 * k(t, mog, mog + 0.3, OUT), 1 * k(t, mog, mog + 0.3, OUT))
    const c = lot(t, k9)
    return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false }) }
  }, 'nic')
  B.podpis('głowica', [5, 14.25, 18.75], glo - 0.02, T(9, 'jej') - 0.04, 300, 190)
  B.podpis('kabel głowicy', (t) => [1.2, 15.4 - k(t, mog, mog + 0.3, OUT), 4.8], kab - 0.02, zgl - 0.24, 360, -190)
  B.dz('klik', glo, 0.8)
  B.dz('klik', kab, 0.8)
  B.dz('wtyczka', mog + 0.1, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [1.2, 15.4, 4.8] })
  return q
}

export const Zt111PusteEtykiety = utworzFilm('ZT111', puste)
