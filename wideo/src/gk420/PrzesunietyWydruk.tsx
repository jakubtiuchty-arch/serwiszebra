import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { CZERWONY, ZIELONY } from './model'
import { NieRuszaj, Obrot, blokada, miejscePokretla, pokretlo, rozstaw, uniesEt } from './ruchyA'
import { ROZMIAR, monitorOkien, warstwa } from './okna'
import { pasek, samDruk, type Rzad } from './pasDruku'
import { Grupy, ZIEL, ZOLTE, bl, blyskG, czujnikNa, czyscCzujnik, czyscWalek, haslo, kl, led, nazwaNaStart, miesz, nadCzujnikiem, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, zamknijKlape, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Wydruk przesuwa się i wchodzi na następną etykietę (GK420d, GK420t, GC420d, GC420t).
// Motyw: ramka stoi na etykiecie, a druk z etykiety na etykietę ucieka z niej coraz dalej. Tak samo zmieniają się sceny: cały kadr
// przesuwa się o jedną „etykietę” z paskiem podkładu między obrazami. Na końcu druk wskakuje w ramkę i już z niej nie wychodzi.
// Kolejność według instrukcji Zebry: rolka i prowadnice, kurz na czujnikach (zamocowanych na stałe), wałek, kalibracja, rozmiar etykiety w sterowniku.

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
  const prz = T(1, 'przesuwa')
  const wch = T(1, 'następną') - 0.06 // do tej chwili stoi wielkie słowo, potem najazd na następną etykietę
  const nas = wch + 0.52
  const ZAL = prz - 0.12
  const nz = nazwaNaStart(B, null, { N: Math.min(1.4, ZAL - 1.95) })
  const R1 = [nz.N + 0.5, nz.N + 0.93, nz.N + 1.36] // trzecia etykieta stoi, zanim ruszy czerwone tło
  const P1 = (t: number) => 2 * SKOK + skoki(t, R1)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.wylot, { az: -22, el: 47, dm: 0.92, cel: pas(6.6) }),
    kl(ZAL - 0.05, K.wylot, { az: -11, el: 50, dm: 0.84, cel: pas(7) }),
    kl(ZAL + 0.42, K.przod, { az: -6, el: 14, dm: 1.56, cel: [0, H.YG * 0.67, 4] }),
    kl(wch - 0.02, K.przod, { az: -2, el: 13, dm: 1.52, cel: [0, H.YG * 0.67, 4] }),
    kl(nas - 0.02, K.wylot, { az: 14, el: 46, dm: 1.06, cel: pas(5.6, -0.8) }),
    kl(s2 + 0.3, K.wylot, { az: 20, el: 50, dm: 0.96, cel: pas(5.6, -0.8) }),
  ]
  const s1w = haslo({ tx: 'PRZESUNIĘTY WYDRUK', ref: lot(wch - 0.4, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'g')
    d.barwiaca({ posuw: P1(t) })
    pasek(d, UCIEKA, { posuw: P1(t), wystaje: P1(t) })
    nz.rys(d, c, t)
    s1w(d, c, oknoSlowa(t, ZAL + 0.3, wch + 0.12), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.3, ZAL + 0.56, OUT)) })
    return c
  }
  B.ujecie({ od: 0, doo: s3, styl: wyjazd(s2 - 0.2), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, doo: s3, krag: { p: pas(2.7), dl: 0.38 }, styl: wyjazd(s2 - 0.2), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  // ramka stoi w miejscu, etykiety zatrzymują się w niej jedna po drugiej, a druk na każdej jest coraz dalej
  const RAM = ramkaEt(2 * SKOK, 0)
  B.N.push({ od: nz.N + 0.28, doo: ZAL + 0.12, el: (t, c) => <Ramka P={RAM} t={t} od={nz.N + 0.28} doo={ZAL - 0.06} kadr={c} kol={miesz(ZIEL, CZERW, k(t, R1[0] + 0.16, R1[0] + 0.4))} /> })
  for (const a of R1) B.dz('druk', a, 0.4, { dl: 0.36 })
  B.dz('uderzenie', ZAL + 0.4, 1)
  B.N.push({ od: nas - 0.1, doo: s2 - 0.18, el: (t, c) => <Ramka P={RAM} t={t} od={nas - 0.1} doo={s2 - 0.34} kadr={c} kol={TUSZ} /> })
  B.napis('druk na następnej etykiecie', wch + 0.16, s2 - 0.26)
  B.dz('klik', nas, 0.7)

  // ═════ 2. Trzy miejsca na otwartej drukarce: rolka, kalibracja (czujnik mierzy etykiety), wałek ═════
  const win = T(2, 'winna')
  const rol = T(2, 'rolka')
  const czu = T(2, 'kalibracja')
  const wal = T(2, 'wałek')
  const unies = (x: number) => uniesEt(H, x)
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
    led(d, 'r', t < win + 0.12 ? 0 : bl(t, win + 0.12))
    if (t < win + 0.12) led(d, 'g')
    const u = k(t, rol + 0.2, czu + 0.05, IO)
    d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste', tor: u > 0.001 ? unies(u) : undefined })
    const o = czujnikNa(d, H, CX)
    d.promien(o, NC.h * u, CZERWONY, k(t, czu - 0.1, czu + 0.1))
    d.w.wal.rotation.x += 2.4 * Math.max(0, t - wal + 0.1)
    return c
  }
  B.ujecie({ od: s2 - 0.2, doo: s4, styl: (t) => (t < s2 + 1 ? wjazd(s2 - 0.2)!(t) : wyjazd(s3 - 0.16)!(t)), poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, s2 - 0.2, (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.podpis('rolka', [H.X * 0.1, H.ROLKA[1] + 5.6, H.ROLKA[2] + 1.2], rol - 0.3, czu - 0.12, 400, 150)
  B.podpis('kalibracja', [CX, H.CZUJ[1] + 0.1, H.CZUJ[2]], czu - 0.02, wal - 0.2, -330, 170)
  B.podpis('wałek', [1.6, H.WALEK[1] - 0.12, H.WALEK[2] + 0.45], wal - 0.04, s3 - 0.32, 260, 190)
  B.dz('pokrywa', win + 0.15, 0.7)
  B.dz('klik', rol, 0.8)
  B.dz('klik', czu, 0.8)
  B.dz('klik', wal, 0.8)

  // ═════ 3. Etykiety pod obie prowadnice; GK420: wychodzą prosto z przodu, GC420: pokrętło, prowadnice tylko dotykają etykiet ═════
  const otw3 = T(3, 'otwórz')
  const lez = T(3, 'leżeć')
  const pr3 = T(3, 'prowadnicami')
  const ost = H.gk ? T(3, 'wychodzić') : T(3, 'ustaw')
  const DOS: [number, number] = H.gk ? [pr3 - 0.35, pr3 + 0.4] : [T(3, 'pokrętłem') - 0.05, T(3, 'dotykały') + 0.15]
  const k3: Kl[] = [
    kl(s3 - 0.2, K.przod, { az: -20, el: 20, dm: 0.98 }),
    kl(otw3 + 0.55, K.otwarta, { az: -24, el: 30, dm: 0.94 }),
    kl(lez, K.rolka, { az: -16, el: 42, dm: 0.96, cel: [0, H.ROLKA[1] + 0.8, 1.5] }),
    kl(pr3, K.pulpit, { az: -14, el: 50, dm: 1.06, cel: [0, H.WALEK[1] + 0.4, H.WALEK[2] - 4] }),
    ...(H.gk
      ? [kl(ost + 0.3, K.pulpit, { az: -10, el: 46, dm: 1.04, cel: [0, H.WALEK[1], H.WALEK[2] - 2] }), kl(s4 + 0.3, K.wylot, { az: -8, el: 48, dm: 1.02, cel: [0, H.WALEK[1] - 0.4, H.WALEK[2] - 0.4] })]
      : [kl(T(3, 'pokrętłem') - 0.1, K.pulpit, { az: 30, el: 44, dm: 0.62, cel: [4.4, H.WALEK[1] - 0.2, H.WALEK[2] - 2.8] }), kl(T(3, 'żeby') - 0.05, K.pulpit, { az: 26, el: 46, dm: 0.6, cel: [4.2, H.WALEK[1] - 0.2, H.WALEK[2] - 2.8] }), kl(s4 + 0.3, K.pulpit, { az: 8, el: 52, dm: 0.88, cel: [0.6, H.WALEK[1] + 0.2, H.WALEK[2] - 2.6] })]),
  ]
  const wy3 = (t: number) => (H.gk ? 2.2 * k(t, ost + 0.05, T(3, 'przodu'), IO) : 0)
  const p3 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k3)
    d.barwiaca({})
    otworzKlape(d, t, otw3 + 0.02, otw3 + 0.78)
    if (t < otw3 + 0.1) led(d, 'g')
    else led(d, 'r', bl(t, otw3 + 0.1))
    // luźna rolka stoi z boku i razem z prowadnicami wraca na środek; taśma kładzie się pod prowadnice
    const x = k(t, DOS[0], DOS[1], IOQ)
    d.prowadnice(SZER / 2 + 0.03 + rozstaw(H, 1.5) * (1 - x))
    pokretlo(d, 150 * x)
    const u = H.gk ? 0 : k(t, otw3 + 0.4, otw3 + 0.9, IO) * (1 - k(t, lez, pr3, IO))
    d.etykiety({ posuw: 0.2 + wy3(t), wystaje: 0.4 + wy3(t), druk: 'puste', bok: (H.gk ? (H.t ? 0.3 : 0.6) : 0.2) * (1 - k(x, 0.25, 1, (q) => q)), tor: u > 0.001 ? unies(u) : undefined })
    return c
  }
  const A3 = s3 - 0.16
  const A4 = s4 - 0.2
  B.ujecie({ od: A3, doo: s5, styl: (t) => (t < s3 + 1 ? wjazd(A3)!(t) : wyjazd(A4)!(t)), poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A3, (d, t) => { const c = p3(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('etykiety pod obiema prowadnicami', T(3, 'pod') - 0.06, ost - 0.12)
  B.dz('pokrywa', otw3 + 0.12, 0.7)
  B.dz('nasun', DOS[0] + 0.15, 0.7)
  B.dz('klik', DOS[1], 0.9)
  if (H.gk) {
    B.napis('prosto z przodu drukarki', T(3, 'prosto') - 0.3, A4 - 0.1)
    B.dz('wysun', ost + 0.2, 0.7)
  } else {
    B.napis('prowadnice tylko dotykają etykiet', T(3, 'żeby') - 0.04, A4 - 0.1)
    const PO = miejscePokretla(H)
    if (PO) {
      B.podpis('pokrętło', PO, T(3, 'pokrętłem') - 0.2, T(3, 'żeby') - 0.1, -330, 210)
      B.N.push({ od: DOS[0] - 0.2, doo: DOS[1] + 0.35, el: (t, c) => <Obrot t={t} a={DOS[0]} b={DOS[1]} kadr={c} H={H} /> })
    }
    B.dz('pokretlo', T(3, 'pokrętłem') + 0.1, 0.7)
  }

  // ═════ 4. Czujnik zamocowany na stałe: strzałki przekreślone, suchy patyczek, światło zmienia się na zielone ═════
  const cz4 = T(4, 'czujniki')
  const sta = T(4, 'zamocowane')
  const zet = T(4, 'zetrzyj')
  const su4 = T(4, 'suchym')
  const PA = zet + 0.25
  const PB = s5 - 0.6
  const [CY, CZ] = [H.CZUJ[1], H.CZUJ[2]]
  const k4: Kl[] = [
    kl(A4, K.pulpit, { az: -32, el: 30, dm: 0.96, cel: [0, CY + 1, CZ] }),
    kl(cz4 + 0.4, K.czujnik, { az: -24, el: 27, d: 24, cel: [CX, CY + 0.9, CZ] }),
    kl(zet, K.czujnik, { az: -16, el: 27, d: 21, cel: [CX, CY + 0.8, CZ] }),
    kl(PA + 0.4, K.czujnik, { az: -14, el: 24, d: 19, cel: [CX, CY + 0.8, CZ] }),
    kl(s5 + 0.3, K.czujnik, { az: -8, el: 23, d: 20.5, cel: [CX, CY + 0.9, CZ] }),
  ]
  const p4 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k4)
    d.otworz(1)
    d.barwiaca({})
    led(d, 'r', bl(t))
    const u = k(t, A4 + 0.2, cz4 + 0.5, IO)
    d.etykiety({ posuw: 0.2, wystaje: 0.4, druk: 'puste', tor: unies(u) })
    const zg = k(t, PA - 0.35, PA - 0.1) // światło gaśnie pod patyczkiem i wraca zielone
    const zi = k(t, PB + 0.04, PB + 0.22)
    d.promien(czujnikNa(d, H, CX), NC.h * u, zi > 0 ? ZIELONY : CZERWONY, zi > 0 ? zi : k(t, cz4 + 0.2, cz4 + 0.5) * (1 - zg))
    czyscCzujnik(d, H, t, PA, PB, CX)
    return c
  }
  B.ujecie({ od: A4, doo: s6, styl: (t) => (t < s4 + 1 ? wjazd(A4)!(t) : wyjazd(s5 - 0.2)!(t)), poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A4, (d, t) => { const c = p4(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('czujniki zamocowane na stałe', sta - 0.05, zet - 0.12)
  B.N.push({ od: sta, doo: zet - 0.06, el: (t, c) => <NieRuszaj t={t} od={sta} doo={zet - 0.06} kadr={c} l={[CX - 1.7, CY + 0.15, CZ]} p={[CX + 1.7, CY + 0.15, CZ]} zakaz={T(4, 'stałe') - 0.05} /> })
  B.napis('tylko kurz, suchy patyczek', zet - 0.02, s5 - 0.3)
  B.dz('lampka', cz4 + 0.3, 0.6)
  B.dz('nasun', sta + 0.1, 0.5)
  B.dz('uderzenie', T(4, 'stałe') + 0.02, 0.45)
  B.dz('dotyk', PA, 0.5)
  B.dz('dotyk', su4, 0.4)
  B.dz('lampka', PB + 0.12, 0.9)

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
    led(d, 'r', bl(t))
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
    led(d, 'g')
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
  const raz = T(6, 'raz')
  const dwa = T(6, 'dwa')
  const pus = T(6, 'puść')
  const A6 = s6 - 0.2
  const ZAT = zam + 0.86
  const G = [[raz], [dwa + 0.05, dwa + 0.42]]
  const k6: Kl[] = [
    kl(A6, K.otwarta, { az: 34, el: 26, dm: 1.0 }),
    kl(ZAT, K.przod, { az: 24, el: 22, dm: 0.98 }),
    kl(ska + 0.5, K.przod, { az: 14, el: 34, dm: 0.84, cel: [0, H.YG * 0.62, 1] }),
    kl(trz, K.panel, { az: 2, el: 56, dm: 1.02, cel: [K.panel.cel[0], K.panel.cel[1] + 0.6, K.panel.cel[2]] }),
    kl(raz, K.panel, { az: -8, el: 52, dm: 0.92, cel: [K.panel.cel[0] + 0.1, K.panel.cel[1] + 0.9, K.panel.cel[2]] }),
    kl(pus, K.panel, { az: -14, el: 48, dm: 0.88, cel: [K.panel.cel[0] + 0.1, K.panel.cel[1] + 0.9, K.panel.cel[2]] }),
    kl(s7 + 0.3, K.przod, { az: -20, el: 28, dm: 0.9, cel: [0, H.YG * 0.4, 4] }),
  ]
  const P6 = (t: number) => bieg(t, pus + 0.12, s7 + 0.4, 13)
  const p6 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k6)
    d.barwiaca({ posuw: P6(t) })
    if (t < zam) d.otworz(1)
    else {
      blokada(d, 1)
      zamknijKlape(d, t, zam, ZAT)
    }
    if (t < ZAT) led(d, 'r', bl(t))
    else led(d, 'g', t < trz ? k(t, ZAT, ZAT + 0.08) : t < pus + 0.1 ? blyskG(t, G) : k(t, pus + 0.1, pus + 0.2))
    d.wcisnij('feed', trzymaj(t, trz, pus))
    d.etykiety({ posuw: 0.2 + P6(t), wystaje: 0.4 + P6(t), druk: 'puste' })
    return c
  }
  const A7 = s7 - 0.16
  B.ujecie({ od: A6, doo: s8, styl: (t) => (t < s6 + 1 ? wjazd(A6)!(t) : wyjazd(A7)!(t)), poza: (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A6, (d, t) => { const c = p6(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('kalibracja', ska - 0.04, trz - 0.14)
  B.napis('przytrzymaj do dwóch mignięć', trz - 0.02, pus + 0.34)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: trz + 0.4, doo: pus + 0.4, el: (t) => <Grupy t={t} od={trz + 0.4} doo={pus + 0.4} G={G} cel={1} kon={pus} /> })
  B.dz('pokrywa', zam + 0.25, 0.6)
  B.dz('uderzenie', ZAT, 0.8)
  B.dz('klik', trz, 0.8)
  for (const a of G.flat()) B.dz('lampka', a, 0.7)
  B.dz('klik', pus, 0.7)
  B.dz('druk', pus + 0.14, 0.4, { dl: s7 - pus - 0.2 })

  // ═════ 7. Rozmiar w sterowniku taki jak na taśmie ═════
  const roz = T(7, 'rozmiar')
  const ma = T(7, 'ma')
  const tak = T(7, 'taki')
  const rl7 = T(7, 'rolce')
  const MON: V3 = [90, 0, 0] // daleko od drukarki, żeby nie wchodziła w kadr
  const OKNO = { GK420d: 'rozmiar-gk420d', GK420t: 'rozmiar-gk420t', GC420d: 'rozmiar-gc420d', GC420t: 'rozmiar-gc420t' }[H.w]
  const M7 = monitorOkien(MON, 0.04)
  const WYS = M7.srodek(ROZMIAR, ROZMIAR.wys)
  const POP = T(7, 'sterowniku') + 0.3 // wysokość etykiety zmienia się z 10 cm na 5 cm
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
    d.dod.pokazMonitor(MON, 0.04, { warstwy: [warstwa(OKNO, ROZMIAR), ...(t < POP ? [] : [warstwa('rozmiar-5', ROZMIAR)])] })
    return c
  }
  const A7b = ma - 0.2
  B.ujecie({ od: A7, doo: s8, styl: (t) => (t < s7 + 1 ? wjazd(A7)!(t) : wyjazd(A7b)!(t)), poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c, { cienR: 46, cienCel: [MON[0], 10, 0] }) } } })
  pasPodkladu(B, A7, (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.napis('rozmiar etykiety w sterowniku', roz - 0.05, A7b - 0.08, { y: 44 })
  B.N.push({ od: roz + 0.3, doo: A7b, el: (t, c) => <Obwod t={t} od={roz + 0.3} doo={A7b} kadr={c} P={M7.rogi(ROZMIAR, POLA)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: roz + 0.36, doo: A7b, el: (t, c) => <Kursor t={t} od={roz + 0.36} doo={A7b} kadr={c} p={lerp3([WYS[0] + 10, WYS[1] - 9, WYS[2]], [WYS[0] + 1.9, WYS[1] - 0.35, WYS[2]], k(t, roz + 0.44, POP - 0.14, IO))} klik={[POP]} /> })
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
    led(d, 'g')
    const p = P8(t)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(p, 4 * SKOK), druk: t > R8[0] ? 'druk' : 'puste' })
    // przesunięty druk czeka za ramką, potem jednym ruchem trafia na swoje miejsce
    const x = 2.1 * (1 - k(t, WSK - 0.2, WSK, (q) => q * q * q)) - 0.16 * Math.sin(Math.PI * k(t, WSK, WSK + 0.16, (q) => q))
    const w = k(t, s8 - 0.3, s8 - 0.05, IO)
    if (t <= R8[0]) [0, 1, 2].forEach((n) => samDruk(d, n, { n, posuw: p, wystaje: lerp(-6, p, w), przes: x }))
    s8w(d, c, oknoSlowa(t, MOC - 0.04, s9 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.04, MOC + 0.18, OUT)) })
    return c
  }
  B.ujecie({ od: A7b, doo: s9 + 1, styl: wjazd(A7b), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  pasPodkladu(B, A7b, (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } })
  B.ujecie({ od: WSK, doo: s9 + 1, krag: { p: pas(P7 - 1.5 * SKOK), dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.N.push({ od: ma + 0.24, doo: MOC + 0.1, el: (t, c) => <Ramka P={ramkaEt(P7, 1)} t={t} od={ma + 0.24} doo={MOC - 0.06} kadr={c} kol={miesz(TUSZ, ZIEL, k(t, WSK - 0.02, WSK + 0.06))} dl={0.4} /> })
  const naT = (s: number, x: number): V3 => pktTasmy(H, s, x, 0.03)
  const [e0, e1] = [P7 - 2 * SKOK + 0.15, P7 - SKOK - 0.15]
  B.N.push({ od: tak, doo: s8 - 0.1, el: (t, c) => <Wymiar t={t} od={tak} doo={s8 - 0.26} kadr={c} a={naT(e1 + 0.75, -SZER / 2 + 0.2)} b={naT(e1 + 0.75, SZER / 2 - 0.2)} tx="100 mm" dx={0} dy={78} /> })
  B.N.push({ od: tak + 0.24, doo: s8 - 0.1, el: (t, c) => <Wymiar t={t} od={tak + 0.24} doo={s8 - 0.26} kadr={c} a={naT(e0, SZER / 2 + 0.7)} b={naT(e1, SZER / 2 + 0.7)} tx="50 mm" dx={150} dy={0} /> })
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
      led(d, 'r', bl(t, s9))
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
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420dPrzesunietyWydruk = utworzFilm('GK420d', przesuniety, ['rozmiar-gk420d', 'rozmiar-5'])
export const Gk420tPrzesunietyWydruk = utworzFilm('GK420t', przesuniety, ['rozmiar-gk420t', 'rozmiar-5'])
export const Gc420dPrzesunietyWydruk = utworzFilm('GC420d', przesuniety, ['rozmiar-gc420d', 'rozmiar-5'])
export const Gc420tPrzesunietyWydruk = utworzFilm('GC420t', przesuniety, ['rozmiar-gc420t', 'rozmiar-5'])
