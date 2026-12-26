import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { CZERWONY, ZIELONY } from './model'
import { ROZMIAR, monitorOkien, warstwa } from './okna'
import { pasek, samDruk, type Rzad } from './pasDruku'
import { ZIEL, ZOLTE, czujnikNa, czyscWalek, haslo, kl, nazwaNaStart, miesz, nadCzujnikiem, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, stan, swiatlo, trzymaj, uniesTasme, utworzFilm, wBok, zalane, zamknijKlape, znaczniki, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Wydruk przesuwa się i wchodzi na następną etykietę (ZD620d, ZD620t, ZD621d, ZD621t).
// Motyw: ramka stoi na etykiecie, a druk z etykiety na etykietę ucieka z niej coraz dalej. Tak samo zmieniają się sceny: cały kadr
// przesuwa się o jedną „etykietę” z paskiem podkładu między obrazami. Na końcu druk wskakuje w ramkę i już z niej nie wychodzi.
// Kolejność według instrukcji Zebry: rolka i prowadnice, ruchomy czujnik, wałek, kalibracja (PAUSE i CANCEL razem przez 2 sekundy),
// rozmiar etykiety w sterowniku (prawdziwe okno ZDesignera).

/** z etykiety na etykietę druk ucieka coraz dalej (cm); pusta na końcu, żeby druk nie zachodził na początek cyklu */
const UCIEKA: Rzad[] = [0, 0.8, 1.7, 2.7, 3.2, 3.6, null]

// ───────────────────────── ramka etykiety i przesuwany kadr ─────────────────────────

const d1 = (v: number) => v.toFixed(1)
/** obrys etykiety z przodem w s1 i tyłem w s0 (cm od wylotu), m = odsunięcie ramki na zewnątrz (cm) */
const obrysEt = (H: Sprzet, s0: number, s1: number, m = 0, tor?: Parameters<typeof pktTasmy>[4]): V3[] => {
  const L: V3[] = []
  const X = SZER / 2 - 0.2 + m
  const N = 16
  for (let i = 0; i <= N; i++) L.push(pktTasmy(H, lerp(s0 - m, s1 + m, i / N), -X, 0.03, tor))
  for (let i = N; i >= 0; i--) L.push(pktTasmy(H, lerp(s0 - m, s1 + m, i / N), X, 0.03, tor))
  return L
}
/** ramka wokół etykiety: rysuje się od rogu, na końcu gaśnie; kol(t) = kolor */
const Ramka: React.FC<{ P: V3[]; t: number; od: number; doo: number; kadr: Kadr; kol: string; gr?: number; dl?: number }> = ({ P, t, od, doo, kadr, kol, gr = 13, dl = 0.4 }) => {
  if (t < od || t > doo + 0.14) return null
  const dr = `M${P.map((p) => naEkran(kadr, p).map(d1).join(' ')).join('L')}Z`
  const u = k(t, od, od + dl, IO)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo, doo + 0.12, IN) }}>
      <path d={dr} pathLength={1} fill="none" stroke="#FFFFFF" strokeWidth={gr + 8} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
      <path d={dr} pathLength={1} fill="none" stroke={kol} strokeWidth={gr} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
    </svg>
  )
}
const PRZ_DL = 0.46
const PAS = 46 // wysokość paska podkładu między kadrami (px)
/** o ile px przesunął się stary kadr w górę (bez przelotu: pod nowym kadrem nie ma nic, co mogłoby się odsłonić) */
const przesun = (t: number, a: number) => (1080 + PAS) * k(t, a, a + PRZ_DL, IOQ)
/**
 * Zmiana sceny ruchem motywu: stary kadr odjeżdża w górę, nowy wjeżdża od dołu, między nimi pasek podkładu, jak przerwa między etykietami.
 * Stara scena musi mieć styl: wyjazd(a), nowa: wjazd(a).
 */
const wyjazd = (a: number): Ujecie['styl'] => (t) => (t < a ? null : { transform: `translateY(${d1(-przesun(t, a))}px)` })
const wjazd = (a: number): Ujecie['styl'] => (t) => (t >= a + PRZ_DL ? null : { transform: `translateY(${d1(1080 + PAS - przesun(t, a))}px)` })
const pasPodkladu = (B: Budowa, a: number, poza: Ujecie['poza']) => {
  B.N.push({ od: a, doo: a + PRZ_DL, poza, el: (t) => <div style={{ position: 'absolute', left: 0, top: 1080 - przesun(t, a), width: 1920, height: PAS, background: '#E7D9B4', boxShadow: 'inset 0 5px 8px rgba(70,50,10,.18), inset 0 -5px 8px rgba(70,50,10,.18)' }} /> })
  B.dz('wysun', a + 0.16, 0.6)
}
/** kolejne wysunięcia o jedną etykietę zaczynające się w chwilach A (cm) */
const skoki = (t: number, A: number[], dl = 0.4) => A.reduce((s, a) => s + SKOK * k(t, a, a + dl, (x) => (x < 0.2 ? (x * x) / 0.32 : x > 0.8 ? 1 - ((1 - x) * (1 - x)) / 0.32 : 0.125 + ((x - 0.2) * 0.75) / 0.6)), 0)

/** linia wymiarowa między dwoma punktami 3D z płytką */
const Wymiar: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; a: V3; b: V3; tx: string; dx: number; dy: number; kol?: string }> = ({ t, od, doo, kadr, a, b, tx, dx, dy, kol = TUSZ }) => {
  if (t < od || t > doo + 0.14) return null
  const u = k(t, od, od + 0.32, OUT)
  const [A, C] = [naEkran(kadr, a), naEkran(kadr, b)]
  const m = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2]
  const [p, q] = [A, C].map((z) => [lerp(m[0], z[0], u), lerp(m[1], z[1], u)])
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
  const [nx, ny] = [(-(q[1] - p[1]) / l) * 20, ((q[0] - p[0]) / l) * 20]
  const dr = `M${d1(p[0])} ${d1(p[1])}L${d1(q[0])} ${d1(q[1])}` + [p, q].map((z) => `M${d1(z[0] - nx)} ${d1(z[1] - ny)}L${d1(z[0] + nx)} ${d1(z[1] + ny)}`).join('')
  const w = k(t, od + 0.1, od + 0.32, SPR)
  return (
    <div style={{ opacity: k(t, od, od + 0.08) * (1 - k(t, doo, doo + 0.12, IN)) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={18} strokeLinecap="round" />
        <path d={dr} fill="none" stroke={kol} strokeWidth={10} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', left: m[0] + dx, top: m[1] + dy, transform: `translate(-50%,-50%) scale(${lerp(0.82, 1, w)})`, opacity: clamp01(w * 3), background: '#FFFFFF', color: TUSZ, borderRadius: 16, padding: '7px 24px 11px', fontSize: 58, fontWeight: 650, letterSpacing: '-0.022em', whiteSpace: 'nowrap' }}>{tx}</div>
    </div>
  )
}
/** dwie strzałki z boków w stronę rolki; zakaz = chwila, w której przekreśla je czerwona kreska */
const Sciskanie: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; l: V3; p: V3; zakaz: number }> = ({ t, od, doo, kadr, l, p, zakaz }) => {
  if (t < od || t > doo) return null
  const [L, P] = [naEkran(kadr, l), naEkran(kadr, p)]
  const u = k(t, od, od + 0.24, OUT)
  const n = 14 * Math.sin((t - od) * 11) ** 2
  const z = k(t, zakaz, zakaz + 0.16, OUT)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo)) }}>
      {[[L, 1], [P, -1]].map(([q, zn], i) => {
        const [x, y] = q as number[]
        const s = zn as number
        const c = x - s * (30 + 70 * (1 - u) - n)
        const dr = `M${c - s * 150} ${y}H${c}M${c - s * 48} ${y - 46}L${c} ${y}L${c - s * 48} ${y + 46}`
        return (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={dr} stroke="#FFFFFF" strokeWidth={34} />
            <path d={dr} stroke={TUSZ} strokeWidth={20} />
            {z > 0 && <path d={`M${c - s * 80 - 62} ${y - 62}L${c - s * 80 - 62 + 124 * z} ${y - 62 + 124 * z}`} stroke={CZERW} strokeWidth={22} />}
          </g>
        )
      })}
    </svg>
  )
}

// ───────────────────────── film ─────────────────────────

const przesuniety = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const CX = H.CZUJ[0]
  /** miejsce na wysuniętej taśmie, s cm za wylotem */
  const pas = (s: number, x = 0): V3 => pktTasmy(H, s, x, 0)
  /** ramka etykiety nr n przy posuwie p */
  const ramkaEt = (p: number, n: number, m = 0.12) => obrysEt(H, p - SKOK * (n + 1) + 0.15, p - SKOK * n - 0.15, m)

  // ═════ 1. Druk ucieka z ramki; czerwone zalanie i PRZESUNIĘTY WYDRUK; potem druk na następnej etykiecie ═════
  const nas = T(1, 'następną')
  const nz = nazwaNaStart(B, null)
  const ZAL = Math.max(T(1, 'wydruk') - 0.05, nz.N + 1.62)
  const R1 = [nz.N + 0.4, nz.N + 0.82, nz.N + 1.24] // trzecia etykieta stoi, zanim ruszy czerwone tło
  const P1 = (t: number) => 2 * SKOK + skoki(t, R1)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.45, K.wylot, { az: -22, el: 47, dm: 0.92, cel: pas(6.6) }),
    kl(ZAL - 0.05, K.wylot, { az: -11, el: 50, dm: 0.84, cel: pas(7) }),
    kl(ZAL + 0.42, K.przod, { az: -6, el: 14, dm: 1.56, cel: [0, H.YG * 0.67, 4] }),
    kl(nas - 0.1, K.przod, { az: -2, el: 13, dm: 1.52, cel: [0, H.YG * 0.67, 4] }),
    kl(nas + 0.36, K.wylot, { az: 14, el: 46, dm: 1.06, cel: pas(5.6, -0.8) }),
    kl(s2 + 0.3, K.wylot, { az: 20, el: 50, dm: 0.96, cel: pas(5.6, -0.8) }),
  ]
  const s1w = haslo({ tx: 'PRZESUNIĘTY WYDRUK', ref: lot(nas - 0.5, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    stan(d, H, 'gotowa', t)
    d.barwiaca({ posuw: P1(t) })
    pasek(d, UCIEKA, { posuw: P1(t), wystaje: P1(t) })
    nz.rys(d, c, t)
    s1w(d, c, oknoSlowa(t, ZAL + 0.38, nas - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.38, ZAL + 0.62, OUT)) })
    return c
  }
  B.ujecie({ od: 0, doo: s3, styl: wyjazd(s2 - 0.2), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, doo: s3, krag: { p: pas(2.7), dl: 0.38 }, styl: wyjazd(s2 - 0.2), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  // ramka stoi w miejscu, etykiety zatrzymują się w niej jedna po drugiej, a druk na każdej jest coraz dalej
  const RAM = ramkaEt(2 * SKOK, 0)
  B.N.push({ od: nz.N + 0.28, doo: ZAL + 0.12, el: (t, c) => <Ramka P={RAM} t={t} od={nz.N + 0.28} doo={ZAL - 0.06} kadr={c} kol={miesz(ZIEL, CZERW, k(t, R1[0] + 0.16, R1[0] + 0.4))} /> })
  for (const a of R1) B.dz('druk', a, 0.4, { dl: 0.36 })
  B.dz('uderzenie', ZAL + 0.4, 1)
  B.N.push({ od: nas + 0.14, doo: s2 - 0.18, el: (t, c) => <Ramka P={RAM} t={t} od={nas + 0.14} doo={s2 - 0.34} kadr={c} kol={TUSZ} /> })
  B.napis('druk na następnej etykiecie', nas + 0.16, s2 - 0.26)
  B.dz('klik', nas + 0.16, 0.7)

  // ═════ 2. Trzy miejsca na otwartej drukarce: rolka, czujnik, wałek ═════
  const win = T(2, 'winna')
  const rol = T(2, 'rolka')
  const czu = T(2, 'czujnik')
  const wal = T(2, 'wałek')
  const unies = (x: number) => uniesTasme(x, H.t ? 19 : 24, H.t ? { so: 1.6, dl: 6 } : {})
  const NC = nadCzujnikiem(H, unies(1))
  const k2: Kl[] = [
    kl(s2 - 0.2, K.przod, { az: 22, el: 18, dm: 1.0 }),
    kl(win + 0.7, K.otwarta, { az: 30, el: 26, dm: 0.96 }),
    kl(rol - 0.35, K.otwarta, { az: 26, el: 30, dm: 0.82, cel: [0, H.ROLKA[1] + 2.6, 1] }),
    kl(rol + 0.3, K.rolka, { az: 22, el: 32, dm: 0.84, cel: [0, H.ROLKA[1] + 0.6, 0.5] }),
    kl(czu + 0.25, K.pulpit, { az: 12, el: 34, dm: 0.84, cel: [0, H.CZUJ[1] + 1.2, H.CZUJ[2]] }),
    kl(wal + 0.1, K.walek, { az: 2, el: 36, dm: 1.02 }),
    kl(s3 + 0.3, K.walek, { az: -4, el: 37, dm: 0.94 }),
  ]
  const p2 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k2)
    d.barwiaca({})
    otworzKlape(d, t, win + 0.05, win + 0.85)
    stan(d, H, 'otwarta', t, { z: 'gotowa', x: k(t, win + 0.08, win + 0.18) })
    const u = k(t, rol + 0.2, czu + 0.05, IO)
    d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste', tor: u > 0.001 ? unies(u) : undefined })
    const o = czujnikNa(d, H, CX)
    d.promien(o, NC.h * u, CZERWONY, k(t, czu - 0.1, czu + 0.1))
    d.w.wal.rotation.x += 2.4 * Math.max(0, t - wal + 0.1)
    return c
  }
  B.ujecie({ od: s2 - 0.2, doo: s4, styl: (t) => (t < s2 + 1 ? wjazd(s2 - 0.2)!(t) : wyjazd(s3 - 0.16)!(t)), poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, s2 - 0.2, (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.podpis('rolka', [H.X * 0.1, H.ROLKA[1] + 5.6, H.ROLKA[2] + 1.2], rol - 0.06, czu - 0.1, 330, -90)
  B.podpis('czujnik', [CX, H.CZUJ[1] + 0.1, H.CZUJ[2]], czu - 0.02, wal - 0.2, -330, 170)
  B.podpis('wałek', [1.6, H.WALEK[1] - 0.12, H.WALEK[2] + 0.45], wal - 0.04, s3 - 0.32, 260, 190)
  B.dz('pokrywa', win + 0.15, 0.7)
  B.dz('klik', rol, 0.8)
  B.dz('klik', czu, 0.8)
  B.dz('klik', wal, 0.8)

  // ═════ 3. Prowadnice do rolki, bez ściskania ═════
  const otw3 = T(3, 'otwórz')
  const dos = T(3, 'dosuń')
  const drol = T(3, 'rolki')
  const ale = T(3, 'ale')
  const nie = T(3, 'nie')
  const sci = T(3, 'ściskaj')
  const k3: Kl[] = [
    kl(s3 - 0.2, K.przod, { az: -20, el: 20, dm: 0.98 }),
    kl(otw3 + 0.55, K.otwarta, { az: -24, el: 30, dm: 0.94 }),
    kl(dos, K.rolka, { az: -10, el: 46, dm: 0.96, cel: [0, H.ROLKA[1] + 0.8, 1.5] }),
    kl(drol, K.rolka, { az: 0, el: 52, dm: 0.86, cel: [0, H.ROLKA[1] + 0.6, 1.5] }),
    kl(s4 + 0.3, K.rolka, { az: 6, el: 54, dm: 0.8, cel: [0, H.ROLKA[1] + 0.6, 1.5] }),
  ]
  const p3 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k3)
    d.barwiaca({})
    otworzKlape(d, t, otw3 + 0.02, otw3 + 0.78)
    stan(d, H, 'otwarta', t, { z: 'gotowa', x: k(t, otw3 + 0.05, otw3 + 0.15) })
    // luźna rolka stoi krzywo z boku i razem z prowadnicami wraca na środek
    const x = k(t, dos + 0.05, drol + 0.12, IOQ)
    d.prowadnice(SZER / 2 + 0.03 + 1.5 * (1 - x))
    d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste', bok: (H.t ? 0.3 : 0.6) * (1 - k(x, 0.25, 1, (q) => q)) })
    return c
  }
  const A3 = s3 - 0.16
  B.ujecie({ od: A3, doo: s5, styl: (t) => (t < s3 + 1 ? wjazd(A3)!(t) : wyjazd(s4 - 0.2)!(t)), poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A3, (d, t) => { const c = p3(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('prowadnice do rolki', dos - 0.04, ale - 0.12)
  B.napis('nie ściskaj rolki', nie - 0.1, s4 - 0.3)
  B.N.push({ od: ale, doo: s4 - 0.24, el: (t, c) => <Sciskanie t={t} od={ale} doo={s4 - 0.24} kadr={c} l={[-SZER / 2 - 1.2, H.ROLKA[1] + 1, H.ROLKA[2] + 1]} p={[SZER / 2 + 1.2, H.ROLKA[1] + 1, H.ROLKA[2] + 1]} zakaz={sci - 0.05} /> })
  B.dz('pokrywa', otw3 + 0.12, 0.7)
  B.dz('nasun', dos + 0.12, 0.8)
  B.dz('klik', drol + 0.12, 0.9)
  B.dz('dotyk', ale + 0.1, 0.5)
  B.dz('uderzenie', sci, 0.5)

  // ═════ 4. Czujnik: po lewej etykiety z przerwami (na środku), po prawej czarny znacznik (pod nim) ═════
  const ust = T(4, 'ustaw')
  const prw = T(4, 'przerwach')
  const srd = T(4, 'środku')
  const cza = T(4, 'czarnym')
  const dok = T(4, 'dokładnie')
  const pod = T(4, 'pod')
  const X0 = H.t ? -4.6 : -4.0
  const XZ = 2.6
  const DZ = T(4, 'przy', 2) - 0.12 // prawa połowa wjeżdża od dołu jak następna etykieta
  const A4 = s4 - 0.2
  const U4 = unies(1)
  const U4b = uniesTasme(1, H.t ? 25 : 31, H.t ? { so: 1.6, dl: 6 } : {})
  const NCb = nadCzujnikiem(H, U4b)
  const pol = (t: number) => k(t, DZ, DZ + 0.5, IOQ)
  const k4: Kl[] = [
    kl(A4, K.pulpit, { az: -34, el: 30, dm: 0.98, cel: [0, H.CZUJ[1] + 1, H.CZUJ[2]] }),
    kl(ust + 0.5, K.czujnik, { az: -24, el: 27, d: 24, cel: [X0 + 1.8, H.CZUJ[1] + 0.8, H.CZUJ[2]] }),
    kl(prw, K.czujnik, { az: -18, el: 26, d: 25, cel: [-1.6, H.CZUJ[1] + 0.9, H.CZUJ[2]] }),
    kl(srd + 0.1, K.czujnik, { az: -12, el: 26, d: 25, cel: [CX - 0.2, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
    kl(s5 + 0.3, K.czujnik, { az: -8, el: 25, d: 29, cel: [CX, H.CZUJ[1] + 1.2, H.CZUJ[2]] }),
  ]
  const p4 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = wBok(lot(t, k4), -0.25 * pol(t))
    d.otworz(1)
    d.barwiaca({})
    stan(d, H, 'otwarta', t)
    const u = k(t, A4 + 0.3, ust + 0.4, IO)
    d.etykiety({ posuw: NC.s + 2 * SKOK - 2.2 + 2.2 * k(t, srd + 0.1, srd + 0.5, IO), wystaje: 0.4, druk: 'puste', tor: unies(u) })
    const o = czujnikNa(d, H, lerp(X0, CX, k(t, prw - 0.1, srd + 0.08, IO)))
    d.promien(o, NC.h * u, miesz(CZERWONY, ZIELONY, k(t, srd - 0.02, srd + 0.14)), k(t, ust + 0.3, ust + 0.6))
    return c
  }
  B.ujecie({ od: A4, doo: s6, styl: (t) => (t < s4 + 1 ? wjazd(A4)!(t) : wyjazd(s5 - 0.2)!(t)), poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A4, (d, t) => { const c = p4(d, t); return { kadr: c, ust: swiatlo(c) } })
  const k4b: Kl[] = [
    kl(DZ, K.czujnik, { az: 2, el: H.t ? 7 : 14, d: 34, cel: [0.6, H.CZUJ[1] + 2.4, H.CZUJ[2]] }),
    kl(dok, K.czujnik, { az: 10, el: H.t ? 7 : 14, d: 30, cel: [1.0, H.CZUJ[1] + 1.7, H.CZUJ[2]] }),
    kl(s5 + 0.3, K.czujnik, { az: 14, el: H.t ? 8 : 15, d: 27, cel: [1.6, H.CZUJ[1] + 1.5, H.CZUJ[2]] }),
  ]
  B.ujecie({
    od: DZ,
    doo: s5 + 0.4,
    sc: () => 'M969 0H1920V1080H969Z',
    styl: (t) => ({ transform: `translateY(${d1((1080 + PAS) * (1 - pol(t)) - (t > s5 - 0.2 ? przesun(t, s5 - 0.2) : 0))}px)` }),
    poza: (d, t) => {
      const c = wBok(lot(t, k4b), 0.25)
      d.otworz(1)
      d.barwiaca({})
      stan(d, H, 'otwarta', t)
      const P = NCb.s + SKOK
      d.etykiety({ posuw: P, wystaje: 0.5, druk: 'puste', tor: U4b })
      znaczniki(d, 0, 3, P, 0.5, XZ, U4b)
      const o = czujnikNa(d, H, lerp(CX, XZ, k(t, dok - 0.25, pod, IO)))
      d.promien(o, NCb.h, miesz(CZERWONY, ZIELONY, k(t, pod - 0.05, pod + 0.12)), 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  // pionowy pasek podkładu między połówkami
  B.N.push({ od: DZ, doo: s5 + 0.3, poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: swiatlo(c) } }, el: (t) => <div style={{ position: 'absolute', left: 951, top: 1080 * (1 - pol(t)) - (t > s5 - 0.2 ? przesun(t, s5 - 0.2) : 0), width: 18, height: 1080, background: '#E7D9B4' }} /> })
  B.napis('przerwy: na środku', prw - 0.06, DZ - 0.02)
  B.napis('przerwy: na środku', DZ + 0.42, s5 - 0.3, { x: 480, rozm: 54 })
  B.napis('znacznik: pod nim', cza + 0.1, s5 - 0.3, { x: 1440, rozm: 54 })
  B.dz('lampka', ust + 0.4, 0.6)
  B.dz('nasun', prw + 0.05, 0.7)
  B.dz('klik', srd + 0.05, 0.9)
  B.dz('wysun', DZ + 0.2, 0.6)
  B.dz('nasun', dok, 0.7)
  B.dz('klik', pod, 0.9)

  // ═════ 5. Patyczek na wałku; brudny się ślizga, wydruk ściśnięty ═════
  const wyc = T(5, 'wyczyść')
  const alk = T(5, 'alkoholem')
  const bru = T(5, 'brudny')
  const sli = T(5, 'ślizga')
  const wy5 = T(5, 'wydruk')
  const scn = T(5, 'ściśnięty')
  const A5 = s5 - 0.2
  const CZA = wyc + 0.42
  const CZB = bru - 0.3
  const k5: Kl[] = [
    kl(A5, K.walek, { az: -22, el: 30, dm: 1.16 }),
    kl(CZA, K.walek, { az: -14, el: 34, dm: 0.98, cel: [-0.6, H.WALEK[1], H.WALEK[2] - 0.4] }),
    kl(bru + 0.3, K.walek, { az: 4, el: 37, dm: 0.9, cel: [0.8, H.WALEK[1], H.WALEK[2] - 0.4] }),
  ]
  const p5 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k5)
    d.otworz(1)
    d.barwiaca({})
    stan(d, H, 'otwarta', t)
    d.etykiety(null)
    czyscWalek(d, H, t, CZA, CZB)
    return c
  }
  const A5b = bru - 0.16
  B.ujecie({ od: A5, doo: s6, styl: (t) => (t < s5 + 1 ? wjazd(A5)!(t) : wyjazd(A5b)!(t)), poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A5, (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('patyczek z alkoholem', T(5, 'patyczkiem') - 0.06, A5b - 0.1, { y: 940 })
  B.dz('dotyk', CZA, 0.5)
  B.dz('nasun', CZA + 0.2, 0.5)
  B.dz('dotyk', alk, 0.4)
  // taśma rusza szarpnięciami, a druk w ramce kurczy się do połowy wysokości etykiety
  const SZ5 = [bru + 0.02, bru + 0.34, sli + 0.04, sli + 0.4]
  const P5 = (t: number) => 2 * SKOK - 2.2 + SZ5.reduce((s, a) => s + 0.55 * k(t, a, a + 0.12, OUT), 0)
  const k5b: Kl[] = [
    kl(A5b, K.wylot, { az: -26, el: 44, dm: 1.0, cel: pas(3.2, -1.1) }),
    kl(wy5, K.wylot, { az: -14, el: 54, dm: 0.94, cel: pas(4.2) }),
    kl(s6 + 0.3, K.wylot, { az: -8, el: 58, dm: 0.88, cel: pas(4.5) }),
  ]
  const p5b = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k5b)
    stan(d, H, 'gotowa', t)
    const p = P5(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: p, druk: 'puste' })
    const sk = lerp(1, 0.5, k(t, scn - 0.2, scn + 0.25, IOQ))
    ;[0, 1].forEach((n) => samDruk(d, n, { n, posuw: p, wystaje: p, skala: sk, przes: 0.1 * (1 - sk) }))
    return c
  }
  B.ujecie({ od: A5b, doo: s7, styl: (t) => (t < bru + 0.6 ? wjazd(A5b)!(t) : wyjazd(s6 - 0.2)!(t)), poza: (d, t) => { const c = p5b(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  pasPodkladu(B, A5b, (d, t) => { const c = p5b(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } })
  B.napis('brudny wałek się ślizga', bru + 0.22, wy5 - 0.2, { x: 820 })
  B.napis('wydruk ściśnięty', wy5 - 0.05, s6 - 0.3, { x: 820 })
  B.N.push({ od: wy5 - 0.1, doo: s6 - 0.18, el: (t, c) => <Ramka P={ramkaEt(P5(t), 0)} t={t} od={wy5 - 0.1} doo={s6 - 0.34} kadr={c} kol={CZERW} dl={0.34} /> })
  for (const a of SZ5) B.dz('marszcz', a, 0.4)
  B.dz('prasa', scn, 0.8)

  // ═════ 6. Klapa w dół i kalibracja: puste etykiety stają w ramce ═════
  const zam = T(6, 'zamknij')
  const ska = T(6, 'skalibruj')
  const trz = T(6, 'przytrzymaj')
  const pau = T(6, 'pauzy')
  const anu = T(6, 'anulowania')
  const TRZ = pau - 0.12
  const pus = TRZ + 2
  const GZ: V3 = [K.guziki.cel[0], K.guziki.cel[1], K.guziki.cel[2] + (H.z620 ? 0.9 : -0.7)] // przyciski niżej: u góry stoi napis
  const A6 = s6 - 0.2
  const ZAT = zam + 0.86
  const k6: Kl[] = [
    kl(A6, K.otwarta, { az: 34, el: 26, dm: 1.0 }),
    kl(ZAT, K.przod, { az: 24, el: 22, dm: 0.98 }),
    kl(ska + 0.5, K.przod, { az: 14, el: 34, dm: 0.84, cel: [0, H.YG * 0.62, 1] }),
    { ...kl(trz + 0.4, K.guziki, { az: 6, dm: (H.z620 ? 1.3 : 1.32) * (H.z620 && H.t ? 1.09 : 1), cel: GZ }), dy: H.z620 ? 0.045 : 0 }, // ZD620: podpis nad rzędem diod
    { ...kl(pus - 0.06, K.guziki, { az: 0, dm: (H.z620 ? 1.21 : 1.17) * (H.z620 && H.t ? 1.09 : 1), cel: GZ }), dy: H.z620 ? 0.055 : 0 },
    kl(s7 + 0.3, K.przod, { az: -20, el: 28, dm: 0.9, cel: [0, H.YG * 0.4, 4] }),
  ]
  const P6 = (t: number) => bieg(t, pus + 0.12, s7 + 0.4, 13)
  const p6 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k6)
    d.barwiaca({ posuw: P6(t) })
    if (t < zam) d.otworz(1)
    else zamknijKlape(d, t, zam, ZAT)
    if (t < ZAT) stan(d, H, 'otwarta', t)
    else stan(d, H, 'gotowa', t, { z: 'otwarta', x: k(t, ZAT, ZAT + 0.1) })
    const w = trzymaj(t, TRZ, pus)
    d.wcisnij('pauza', w)
    d.wcisnij('anuluj', w)
    d.etykiety({ posuw: 0.2 + P6(t), wystaje: 0.4 + P6(t), druk: 'puste' })
    return c
  }
  const A7 = s7 - 0.16
  B.ujecie({ od: A6, doo: s8, styl: (t) => (t < s6 + 1 ? wjazd(A6)!(t) : wyjazd(A7)!(t)), poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A6, (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('kalibracja', ska - 0.04, trz - 0.14)
  B.podpis('pauza', H.GUZ.pauza, pau - 0.06, pus + 0.05, H.z620 ? -330 : 330, H.z620 ? 175 : -20)
  B.podpis('anulowanie', H.GUZ.anuluj, anu - 0.06, pus + 0.05, 330, H.z620 ? 60 : 20)
  B.napis('oba razem przez 2 sekundy', T(6, 'przez') - 0.05, pus + 0.2)
  B.R.push({ i: 'pauza', od: TRZ, doo: pus }, { i: 'anuluj', od: TRZ, doo: pus })
  B.dz('pokrywa', zam + 0.25, 0.6)
  B.dz('uderzenie', ZAT, 0.8)
  B.dz('szum', trz, 0.35)
  B.dz('klik', TRZ, 0.9)
  B.dz('klik', TRZ + 0.05, 0.6)
  B.dz('klik', pus, 0.7)
  B.dz('druk', pus + 0.14, 0.4, { dl: s7 - pus - 0.2 })

  // ═════ 7. Rozmiar w sterowniku taki jak na taśmie ═════
  const roz = T(7, 'rozmiar')
  const ma = T(7, 'ma')
  const tak = T(7, 'taki')
  const rl7 = T(7, 'rolce')
  const MON: V3 = [90, 0, 0] // daleko od drukarki, żeby nie wchodziła w kadr
  const M7 = monitorOkien(MON, 0.04)
  const WYS = M7.srodek(ROZMIAR, ROZMIAR.wys)
  const POP = T(7, 'sterowniku') + 0.04 // wysokość etykiety zmienia się z 10 cm na 5 cm
  const POLA = [ROZMIAR.szer[0], ROZMIAR.szer[1], ROZMIAR.wys[2], ROZMIAR.wys[3]] as const
  const P7 = 3 * SKOK - 2.4
  const k7: Kl[] = [
    M7.kam(A7, 930, 72, { az: 7 }),
    M7.kam(roz + 0.45, 900, 47, { az: 5 }),
    M7.kam(POP - 0.1, 880, 41, { az: 4 }),
    M7.kam(ma + 0.1, 880, 40, { az: 2 }),
  ]
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    d.barwiaca({})
    stan(d, H, 'gotowa', t)
    d.dod.pokazMonitor(MON, 0.04, { warstwy: [warstwa(H.z620 ? 'rozmiar-zd620' : 'rozmiar-zd621', ROZMIAR), ...(t < POP ? [] : [warstwa('rozmiar-5', ROZMIAR)])] })
    return c
  }
  const A7b = ma - 0.2
  B.ujecie({ od: A7, doo: s8, styl: (t) => (t < s7 + 1 ? wjazd(A7)!(t) : wyjazd(A7b)!(t)), poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c, { cienR: 46, cienCel: [MON[0], 10, 0] }) } } })
  pasPodkladu(B, A7, (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('rozmiar etykiety w sterowniku', roz - 0.05, A7b - 0.08, { y: 44 })
  B.N.push({ od: roz + 0.3, doo: A7b, el: (t, c) => <Obwod t={t} od={roz + 0.3} doo={A7b} kadr={c} P={M7.rogi(ROZMIAR, POLA)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: roz + 0.36, doo: A7b, el: (t, c) => <Kursor t={t} od={roz + 0.36} doo={A7b} kadr={c} p={lerp3([WYS[0] + 10, WYS[1] - 9, WYS[2]], [WYS[0] + 1.9, WYS[1] - 0.35, WYS[2]], k(t, roz + 0.4, POP - 0.1, IO))} klik={[POP]} /> })
  B.dz('dotyk', roz + 0.3, 0.6)
  B.dz('klik', POP, 0.7)

  // ═════ 8. Druk wskakuje w ramkę i zostaje; GOTOWE pół sekundy po starcie sceny ═════
  const MOC = s8 + 0.5
  const WSK = MOC - 0.3 // druk wskakuje w ramkę, z niej rusza zielone zalanie
  const R8 = [MOC + 0.12, MOC + 0.62, MOC + 1.12]
  const P8 = (t: number) => P7 + skoki(t, R8, 0.42)
  const k8: Kl[] = [
    kl(A7b, K.wylot, { az: 18, el: 48, dm: 1.06, cel: pas(6) }),
    kl(rl7, K.wylot, { az: 8, el: 56, dm: 0.84, cel: pas(5.4, 0.6) }),
    kl(MOC - 0.28, K.wylot, { az: 2, el: 56, dm: 0.82, cel: pas(5.4, 0.3) }),
    kl(MOC + 0.14, K.przod, { az: 6, el: 14, dm: 1.54, cel: [0, H.YG * 0.68, 4] }),
    kl(s9 + 0.3, K.przod, { az: 2, el: 13, dm: 1.49, cel: [0, H.YG * 0.68, 4] }),
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k8, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k8)
    stan(d, H, 'gotowa', t)
    const p = P8(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(p, 4 * SKOK), druk: t > R8[0] ? 'druk' : 'puste' })
    // przesunięty druk czeka za ramką, potem jednym ruchem trafia na swoje miejsce
    const x = 2.1 * (1 - k(t, WSK - 0.2, WSK, (q) => q * q * q)) - 0.16 * Math.sin(Math.PI * k(t, WSK, WSK + 0.16, (q) => q))
    const w = k(t, s8 - 0.3, s8 - 0.05, IO)
    if (t <= R8[0]) [0, 1, 2].forEach((n) => samDruk(d, n, { n, posuw: p, wystaje: lerp(-6, p, w), przes: x }))
    s8w(d, c, oknoSlowa(t, MOC + 0.06, s9 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.06, MOC + 0.28, OUT)) })
    return c
  }
  B.ujecie({ od: A7b, doo: s9 + 1, styl: wjazd(A7b), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A7b, (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.ujecie({ od: WSK, doo: s9 + 1, krag: { p: pas(P7 - 1.5 * SKOK), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.N.push({ od: ma + 0.24, doo: MOC + 0.1, el: (t, c) => <Ramka P={ramkaEt(P7, 1)} t={t} od={ma + 0.24} doo={MOC - 0.06} kadr={c} kol={miesz(TUSZ, ZIEL, k(t, WSK - 0.02, WSK + 0.06))} dl={0.4} /> })
  const naT = (s: number, x: number): V3 => pktTasmy(H, s, x, 0.03)
  const [e0, e1] = [P7 - 2 * SKOK + 0.15, P7 - SKOK - 0.15]
  B.N.push({ od: tak, doo: s8 - 0.1, el: (t, c) => <Wymiar t={t} od={tak} doo={s8 - 0.26} kadr={c} a={naT(e1 + 0.75, -SZER / 2 + 0.2)} b={naT(e1 + 0.75, SZER / 2 - 0.2)} tx="10 cm" dx={0} dy={78} /> })
  B.N.push({ od: tak + 0.24, doo: s8 - 0.1, el: (t, c) => <Wymiar t={t} od={tak + 0.24} doo={s8 - 0.26} kadr={c} a={naT(e0, SZER / 2 + 0.7)} b={naT(e1, SZER / 2 + 0.7)} tx="5 cm" dx={150} dy={0} /> })
  B.napis('taki sam jak na rolce', tak - 0.05, s8 - 0.2)
  B.dz('klik', tak + 0.06, 0.6)
  B.dz('klik', tak + 0.3, 0.6)
  B.dz('druk', s8 - 0.3, 0.4, { dl: 0.26 })
  B.dz('przelacznik', WSK, 1)
  B.dz('uderzenie', MOC, 1)
  for (const a of R8) B.dz('druk', a, 0.4, { dl: 0.38 })

  // ═════ 9. Dalej się przesuwa: zużyty wałek w ramce ═════
  const wa9 = T(9, 'wałek')
  const zuz = T(9, 'zużyty')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    kl(s9, K.otwarta, { dm: 0.86 }),
    kl(wa9, K.walek, { az: -20, el: 34, dm: 1.06 }),
    kl(zgl + 0.4, K.walek, { az: -10, el: 37, dm: 0.9 }),
  ]
  B.ujecie({
    od: s9,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k9)
      d.otworz(1)
      d.barwiaca({})
      stan(d, H, 'otwarta', t)
      d.etykiety(null)
      d.w.wal.rotation.x += 2.2 * (t - s9)
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.podpis('wałek', [1.2, H.WALEK[1] - 0.12, H.WALEK[2] + 0.45], wa9 - 0.04, zgl - 0.2, 280, 200)
  B.napis('może być zużyty', T(9, 'może') - 0.04, zgl - 0.16, { y: 940 })
  B.dz('uderzenie', s9 + 0.1, 0.6)
  B.dz('klik', wa9, 0.7)
  B.dz('prasa', zuz, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.WALEK })
  return q
}

export const Zd620dPrzesunietyWydruk = utworzFilm('ZD620d', przesuniety, ['rozmiar-zd620', 'rozmiar-5'])
export const Zd620tPrzesunietyWydruk = utworzFilm('ZD620t', przesuniety, ['rozmiar-zd620', 'rozmiar-5'])
export const Zd621dPrzesunietyWydruk = utworzFilm('ZD621d', przesuniety, ['rozmiar-zd621', 'rozmiar-5'])
export const Zd621tPrzesunietyWydruk = utworzFilm('ZD621t', przesuniety, ['rozmiar-zd621', 'rozmiar-5'])
