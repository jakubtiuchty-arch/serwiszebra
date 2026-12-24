import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, OUT, TLO, clamp01, drga, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { CZERW, IOQ, Napis, PlanszaKoncowa, SPR, bieg, glosnoscMuzyki, jasno, lerp3, lot, type Dane, type Dzw, type Kl, type Slowa, type Zt231Props } from '../zt231/Film'
import { Podpis, type Znak } from '../zt231/Kreski'
import { GILZA_T, LIN_T, ROLKA_R, osRolki, torEtykiet, torTasmy, trzpien, type Tor } from './etykiety'
import { SKOK, SZER, type DrukarkaFilm, type OpcjeEtykiet, type OpcjeTasmy, type Rodzaj } from './film'
import { CZERWONY, PAN, ZIELONY, ZOLTY, type Wersja } from './model'
import { OPIS, bryla, poGorze, type Bryla, type P2 } from './skorupa'
import { RW, WN, WOZ } from './wnetrze'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Wspólny zestaw dla serii „jedna usterka = jeden film” na ZD220d, ZD220t, ZD230d i ZD230t (na wzór zestawu ZT610): jedna dioda STATUS
// i dwa przyciski na klapie, kamera, wielkie słowa, powtarzalne czynności (klapa, rolka, taśma, czyszczenie, cięcie) i komponent filmu.
// Plik tematu zawiera tylko choreografię: (B: Budowa) => { zgl, ad, li }. Ta sama choreografia działa dla wszystkich wersji:
// miejsca i kadry bierze z B.H, różnice „t” (taśma barwiąca, wózek) sprawdza przez B.H.t, a ZD230 przez B.H.z230.

export const ZOLTE = '#F5B400'
export const ZIEL = '#15994A'
export type St = 'r' | 'y' | 'g' | null
export const SWIECI: Record<'r' | 'y' | 'g', string> = { r: CZERWONY, y: ZOLTY, g: ZIELONY }
export const KADR_KOL: Record<'r' | 'y' | 'g', string> = { r: CZERW, y: ZOLTE, g: ZIEL }
export type Guzik = 'moc' | 'feed'
type Kam = Omit<Kl, 't'>

export type Sprzet = {
  w: Wersja
  typ: 'd' | 't'
  /** drukarka z taśmą barwiącą */
  t: boolean
  z230: boolean
  /** mnożnik odległości kamery: „t” jest większa */
  F: number
  /** połowa szerokości, wysokość, środek bryły (cm) */
  X: number
  YG: number
  SR: V3
  LED: V3
  GUZ: Record<Guzik, V3>
  /** obrys przycisku na klapie, do ramki przytrzymania */
  OBRYS: Record<Guzik, V3[]>
  /** środek wylotu etykiet i wierzch wałka */
  WYL: V3
  WALEK: V3
  /** okienko ruchomego czujnika na pulpicie */
  CZUJ: V3
  ROLKA: V3
  /** środek linii grzejnej przy otwartej klapie */
  GLOW: V3
  /** żółty zatrzask: −1 lewy, 1 prawy (klapa zamknięta) */
  ZATRZ: (zn: -1 | 1) => V3
  /** punkt klapy z zamkniętej drukarki po otwarciu na x (0..1) */
  naKlapie: (p: V3, x?: number) => V3
  /** punkt wózka („t”, podany dla otwartej drukarki) przy klapie otwartej na x */
  naWozku: (p: V3, x?: number) => V3
  /** trzpienie taśmy przy otwartej klapie („t”): dolny podający, górny odbiorczy */
  TRZP: { dol: V3; gora: V3 }
  /** gniazda z tyłu (świat) i środek szczeliny obcinaka */
  ZL: Record<'usb' | 'lan' | 'zas', V3>
  OBC: V3
  /** gotowe ustawienia kamery (bez czasu): K.calosc, K.otwarta, K.panel… */
  K: Record<'calosc' | 'calosc2' | 'przod' | 'otwarta' | 'panel' | 'dioda' | 'glowica' | 'pulpit' | 'walek' | 'czujnik' | 'rolka' | 'wylot' | 'tyl' | 'zlacza' | 'tasma' | 'obcinak', Kam>
}
const BRYLY: Partial<Record<'d' | 't', Bryla>> = {}
export const bry = (typ: 'd' | 't') => (BRYLY[typ] ??= bryla(typ))
export const sprzet = (w: Wersja): Sprzet => {
  const typ = w.endsWith('t') ? 't' : 'd'
  const t = typ === 't'
  const b = bry(typ)
  const { Z } = b
  const top = poGorze(b)
  const P = PAN[typ]
  const N = WN[typ]
  const na = (x: number, zr: number, h = 0.04): V3 => {
    const q = top.s(top.sZr(zr))
    return [x / 10, q.p[1] + q.n[1] * h, q.p[0] + q.n[0] * h]
  }
  const obr = (o: V3, p: V3, a: number): V3 => {
    const [y, z] = [p[1] - o[1], p[2] - o[2]]
    return [p[0], o[1] + y * Math.cos(a) - z * Math.sin(a), o[2] + y * Math.sin(a) + z * Math.cos(a)]
  }
  const zaw = OPIS[typ].zaw
  const oz: V3 = [0, zaw.o[1] / 10, Z(zaw.o[0])]
  const ow: V3 = [0, WOZ.o[1] / 10, Z(WOZ.o[0])]
  const naKlapie = (p: V3, x = 1) => obr(oz, p, (-zaw.kat * x * Math.PI) / 180)
  const naWozku = (p: V3, x = 1) => obr(ow, p, (WOZ.kat * (1 - x) * Math.PI) / 180)
  const [mx, mz, mr] = P.moc
  const [[f0, f1], [g0, g1]] = P.feed
  const feedP: V3[] = []
  const rr = 1.3
  for (const [cx, cz, a0] of [[f1 - rr, g1 - rr, 0], [f0 + rr, g1 - rr, 90], [f0 + rr, g0 + rr, 180], [f1 - rr, g0 + rr, 270]] as V3[]) for (let i = 0; i <= 8; i++) { const a = ((a0 + (i * 90) / 8) * Math.PI) / 180; feedP.push(na(cx + rr * Math.cos(a), cz + rr * Math.sin(a))) }
  const mocP: V3[] = Array.from({ length: 48 }, (_, i) => na(mx + mr * Math.cos((i / 48) * 2 * Math.PI), mz + mr * Math.sin((i / 48) * 2 * Math.PI)))
  const [rz, ry] = osRolki(b, typ)
  const glow: V3 = t ? [0, LIN_T[1] / 10, Z(LIN_T[0])] : naKlapie([0, (N.wal[1] + RW + 0.35) / 10, Z(N.wal[0] + 1)])
  const szs = (N.szcz.zr[0] + N.szcz.zr[1]) / 2
  const zt = Z((t ? 262.5 : 214) + 0.9)
  const tr = (i: 'dol' | 'gora'): V3 => (t ? [0, trzpien(b, i)[1], trzpien(b, i)[0]] : [0, 0, 0])
  const F = t ? 1.17 : 1
  const YG = t ? 19.1 : 15.1
  const LED = na(P.led[0], P.led[1])
  const pan = na((P.x[0] + P.x[1]) / 2, (P.zr[0] + P.zr[1]) / 2)
  const WYL: V3 = t ? [0, 6.95, Z(18.5)] : [0, 7.55, Z(3)]
  const WALEK: V3 = [0, (N.wal[1] + RW) / 10, Z(N.wal[0])]
  const CZUJ: V3 = [N.czuj / 10, b.S(szs) / 10 - 0.05, Z(szs)]
  const OBC: V3 = t ? [0, 5.75, Z(-6.6)] : [0, 6.75, Z(-13.2)]
  const ZL = { usb: [6.2, 1.58, zt], lan: [4.4, 1.67, zt], zas: [-0.84, 1.63, zt] } as Sprzet['ZL']
  const kam = (az: number, el: number, d: number, cel: V3, fov = 26): Kam => ({ az, el, d, cel, fov })
  return {
    w, typ, t, z230: w.startsWith('ZD230'), F, YG, X: t ? 10.1 : 8.9, SR: [0, YG / 2, 0],
    LED,
    GUZ: { moc: na(mx, mz), feed: na((f0 + f1) / 2, (g0 + g1) / 2) },
    OBRYS: { moc: mocP, feed: feedP },
    WYL, WALEK, CZUJ, OBC, ZL,
    ROLKA: [0, ry, rz],
    GLOW: glow,
    ZATRZ: (zn) => (t ? [zn * 9.9, 9.6, Z(58)] : [zn * 8.9, 9.0, Z(45)]),
    naKlapie, naWozku,
    TRZP: { dol: tr('dol'), gora: tr('gora') },
    K: {
      calosc: kam(-30, 20, 58 * F, [0, YG * 0.44, 0]),
      calosc2: kam(32, 24, 58 * F, [0, YG * 0.44, 0]),
      przod: kam(-10, 14, 56 * F, [0, YG * 0.44, 2]),
      otwarta: t ? kam(-38, 24, 112, [0, 15.4, -2], 24) : kam(-34, 30, 96, [0, 13.2, -1.5], 25),
      panel: kam(-8, 58, t ? 28 : 26, [pan[0], pan[1], pan[2]]),
      dioda: kam(-12, 50, 13, [LED[0] + 0.6, LED[1], LED[2]]),
      glowica: t ? kam(-14, 5, 32, [0, glow[1] - 1, glow[2]]) : kam(-16, 10, 31, [0, glow[1] - 1.8, glow[2]]),
      pulpit: kam(-26, 40, 38 * F, [0, 7.4, t ? 6 : 5]),
      walek: kam(-14, 34, 24 * F, [0, WALEK[1], WALEK[2] - 0.6]),
      czujnik: kam(-20, 44, 18, [CZUJ[0], CZUJ[1], CZUJ[2]]),
      rolka: kam(-34, 32, 50 * F, [0, 8.6, -1]),
      wylot: kam(-24, 24, 34 * F, [0, 6.2, WYL[2] + 2.5]),
      tyl: kam(152, 18, 58 * F, [0, YG * 0.44, 0]),
      zlacza: kam(160, 14, 26, [2.6, 2.8, zt]),
      tasma: t ? kam(-30, 9, 50, [0, 24.6, -7]) : kam(-34, 30, 96, [0, 13.2, -1.5], 25),
      obcinak: kam(-16, 8, 32 * F, [0, OBC[1] - 0.8, OBC[2]]),
    },
  }
}
/** klucz kamery z gotowego ustawienia; o = zmiany, dm = mnożnik odległości */
export const kl = (t: number, q: Kam, o: Partial<Kam> & { dm?: number } = {}): Kl => {
  const { dm = 1, ...r } = o
  const z = { ...q, ...r }
  return { t, ...z, d: z.d * dm }
}

// ───────────────────────── dioda i przyciski ─────────────────────────

/** dioda STATUS: r czerwona, y żółta, g zielona, null = zgaszona; moc 0..1 */
export const led = (d: DrukarkaFilm, st: St, moc = 1) => d.dioda(st ? SWIECI[st] : ZIELONY, st ? moc : 0)
/** rytm migającej diody: pół sekundy światła od każdej pełnej sekundy (0..1) */
export const bl = (t: number, faza = 0) => {
  const f = (((t - faza) % 1) + 1) % 1
  return Math.min(k(f, 0, 0.05), 1 - k(f, 0.5, 0.56))
}
/** powtarzany ciąg błysków, np. ['r', 'r', 'g'] = awaria; jeden błysk co pół sekundy, na końcu pauza; zwraca kolor i jasność */
export const ciag = (t: number, faza: number, L: Exclude<St, null>[], pauza = 1): [St, number] => {
  const okr = L.length * 0.5 + pauza * 0.5
  const f = (((t - faza) % okr) + okr) % okr
  const i = Math.floor(f / 0.5)
  if (i >= L.length) return [null, 0]
  const x = f - i * 0.5
  return [L[i], Math.min(k(x, 0, 0.04), 1 - k(x, 0.3, 0.35))]
}
/** krótkie naciśnięcie przycisku w chwili a / przytrzymanie od a do b (0..1 do d.wcisnij) */
export const wcis = (t: number, a: number) => k(t, a - 0.06, a + 0.03, IN) * (1 - k(t, a + 0.12, a + 0.26, OUT))
export const trzymaj = (t: number, a: number, b: number) => k(t, a - 0.06, a + 0.04, IN) * (1 - k(t, b + 0.02, b + 0.16, OUT))

// ───────────────────────── kadr i światło ─────────────────────────

export const azK = (c: Kadr) => Math.atan2(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2])
export const odl = (c: Kadr) => Math.hypot(c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2])
export const miesz = (a: string, b: string, x: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(x)).getHexString()}`
/** światło z zaakceptowanych kadrów modelu (22.12); cień skupiony tam, gdzie patrzy kamera; z tyłu klucz przechodzi na tył */
export const cien = (c: Kadr): Partial<Ustawienia> => {
  const x = k(odl(c), 18, 60, (v) => v)
  const tyl = Math.cos(azK(c)) < -0.2
  return { klucz: tyl ? [18, 44, -16] : [-14, 48, 4], kluczSila: 2.3, niebo: 0.8, otoczenie: 0.8, cienR: lerp(9, 26, x), cienCel: lerp3(c.cel, [0, 8, 0], x) }
}
/** jasne tło; p = zmiany */
export const swiatlo = (c: Kadr, p: Partial<Ustawienia> = {}): Ustawienia => jasno({ ...cien(c), ...p })
/** pełne tło w kolorze kadru */
export const zalane = (kol: string, c: Kadr, p: Partial<Ustawienia> = {}): Ustawienia => jasno({ ...cien(c), tlo: kol, cien: 0.46, ...p })
/** przesuwa obraz w prawo (x > 0) o część szerokości kadru, bez zmiany perspektywy */
export const wBok = (c: Kadr, x: number): Kadr => {
  const a = azK(c)
  const s = -x * 2 * odl(c) * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (16 / 9)
  const v: V3 = [s * Math.cos(a), 0, -s * Math.sin(a)]
  return { ...c, poz: [c.poz[0] + v[0], c.poz[1], c.poz[2] + v[2]], cel: [c.cel[0] + v[0], c.cel[1], c.cel[2] + v[2]] }
}

// ───────────────────────── wielkie słowo za drukarką ─────────────────────────

export type Haslo = { tx: string; ref: Kadr; gl?: number; maxH?: number; szer?: number; gora?: number }
/**
 * Wielkie słowo za drukarką. Wielkość i miejsce liczy z kadru ref: słowo stoi nad wierzchem drukarki, w całości w kadrze, na środku.
 * W innych kadrach (ruch kamery) samo znika, zanim dotknie brzegu obrazu. Wejście i wyjście podaje kryc (0..1).
 * gora = wysokość wierzchu drukarki (domyślnie zamknięta klapa; otwarta sięga ok. 27 cm dla „d” i 33 cm dla „t”).
 */
export const haslo = (q: Haslo) => {
  let u: { poz: V3; h: number; a: number; w: number } | null = null
  const licz = (d: DrukarkaFilm) => {
    const H = d.typ === 't' ? { X: 10.1, YG: 19.1, Z: 13.3 } : { X: 8.9, YG: 15.1, Z: 11.2 }
    const { ref: c, gl = 20, maxH = 11, szer = 0.86, gora = H.YG } = q
    const a = azK(c)
    const f: V3 = [-Math.sin(a), 0, -Math.cos(a)] // od kamery w głąb
    const bok: V3 = [Math.cos(a), 0, -Math.sin(a)]
    const gl0 = (p: V3) => (p[0] - c.poz[0]) * f[0] + (p[2] - c.poz[2]) * f[2]
    const D = gl0([f[0] * gl, 0, f[2] * gl])
    const el = Math.atan2(c.poz[1] - c.cel[1], Math.hypot(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2]))
    const pol = ((c.fov ?? 28) * Math.PI) / 360
    const yGora = c.poz[1] + D * Math.tan(pol - el) // górny brzeg kadru w płaszczyźnie słowa
    const yDol = c.poz[1] - D * Math.tan(pol + el)
    const przesl = (c.dy ?? 0) * (yGora - yDol)
    let linia = -1e9 // dokąd sięga wierzch drukarki widziany z kamery
    for (const x of [-H.X, H.X]) for (const z of [-H.Z, H.Z * 0.4]) linia = Math.max(linia, c.poz[1] + ((gora - c.poz[1]) * D) / gl0([x, 0, z]))
    const dol = Math.max(linia, yDol) + 0.5
    const gorny = yGora + przesl - 0.055 * (yGora - yDol)
    const szK = 2 * (D / Math.cos(el)) * Math.tan(pol) * (16 / 9)
    const r = d.szerHasla(q.tx)
    const h = Math.min(maxH, gorny - dol, (szer * szK) / r)
    if (h < 2.2) throw new Error(`Hasło „${q.tx}” nie mieści się nad drukarką (zostało ${(gorny - dol).toFixed(1)} cm)`)
    const bokC = c.cel[0] * bok[0] + c.cel[2] * bok[2]
    return { poz: [f[0] * gl + bok[0] * bokC, dol + h / 2 + 0.3 * (gorny - dol - h), f[2] * gl + bok[2] * bokC] as V3, h, a, w: r * h }
  }
  return (d: DrukarkaFilm, c: Kadr, kryc: number, kol: string, o: { dy?: number; sk?: number } = {}) => {
    u ??= licz(d)
    if (kryc <= 0.003) return
    const { dy = 0, sk = 1 } = o
    const h = u.h * sk
    const [ux, uz] = [Math.cos(u.a) * (u.w / 2) * sk, -Math.sin(u.a) * (u.w / 2) * sk]
    let m = 1
    for (const s of [-1, 1])
      for (const v of [-1, 1]) {
        const [x, y] = naEkran(c, [u.poz[0] + s * ux, u.poz[1] + dy + (v * h) / 2, u.poz[2] + s * uz])
        m = Math.min(m, x / 1920, 1 - x / 1920, y / 1080, 1 - y / 1080)
      }
    d.haslo(q.tx, [u.poz[0], u.poz[1] + dy, u.poz[2]], h, u.a, kol, kryc * k(m, 0.012, 0.03, (x) => x))
  }
}
/** słowo widoczne od a do b: wchodzi w 0,14 s, wychodzi w 0,12 s */
export const oknoSlowa = (t: number, a: number, b: number) => k(t, a, a + 0.14) * (1 - k(t, b - 0.12, b))

/**
 * Początek każdego filmu (Jakub 22.12): wielka nazwa modelu nad całą drukarką od pierwszej klatki.
 * kad = klucze kamery na początek lotu, rys = rysuje nazwę (w poza() pierwszego ujęcia), N = chwila, w której kamera wlatuje w pierwszy szczegół.
 * doo = do kiedy płytka z nazwą stoi u góry, gdy widać już szczegół (zwykle chwila zalania kolorem); null = bez płytki
 */
export const nazwaNaStart = (B: Budowa, doo: number | null, o: { N?: number; gora?: number; d?: number } = {}) => {
  const { H } = B
  const { N = Math.max(1.35, B.T(1, 'zd') + 0.5), gora, d = 84 } = o
  const kad: Kl[] = [
    { t: 0, az: -10, el: 10, d: d * H.F, cel: [0, H.YG * 0.86, 0], fov: 26 },
    { t: N, az: -6, el: 9, d: (d - 5) * H.F, cel: [0, H.YG * 0.85, 0], fov: 26 },
  ]
  const sl = haslo({ tx: H.w, ref: lot(N, kad, { dryf: 0 }), szer: 0.8, maxH: 17, gora })
  const rys = (dr: DrukarkaFilm, c: Kadr, t: number) => { if (t < N + 0.3) sl(dr, c, 1 - k(t, N + 0.06, N + 0.26), '#13202B', { sk: lerp(0.94, 1, k(t, 0, 0.16, OUT)) }) }
  if (doo !== null) B.napis(`Zebra ${H.w}`, N + 0.36, doo)
  B.dz('uderzenie', 0.06, 0.8)
  return { N, kad, rys }
}

// ───────────────────────── stałe ruchy drukarki ─────────────────────────

/** klapa otwiera się od a do b (zatrzaski najpierw pociągnięte do siebie); zwraca 0..1 */
export const otworzKlape = (d: DrukarkaFilm, t: number, a: number, b: number) => {
  d.zatrzaskPociagnij(k(t, a - 0.14, a, OUT) * (1 - k(t, a + 0.2, a + 0.4)))
  const x = k(t, a, b, Easing.bezier(0.45, 0, 0.25, 1))
  d.otworz(x + 0.012 * drga(t, b, 5, 7))
  return x
}
/** klapa opada od a i zatrzaskuje się dokładnie w chwili b; zwraca otwarcie 0..1 */
export const zamknijKlape = (d: DrukarkaFilm, t: number, a: number, b: number) => {
  const x = 1 - 0.965 * k(t, a, b - 0.1, IOQ) - 0.035 * k(t, b - 0.08, b, IN)
  d.otworz(Math.max(0, x + 0.004 * Math.abs(drga(t, b, 11, 12))))
  d.zatrzaskPociagnij(0.6 * k(t, b - 0.1, b - 0.02) * (1 - k(t, b, b + 0.05)))
  return x
}
/** przesuwa rolkę razem z taśmą etykiet o wektor (wywołać po d.etykiety) */
export const przesunRolke = (d: DrukarkaFilm, v: V3) => {
  d.rolka.position.add(new THREE.Vector3(...v))
  d.tasma.g.position.set(...v)
  d.wydruk.g.position.set(...v)
}
/** etykiety: długość toru od wylotu do rolki o promieniu R (cm) */
export const dlTor = (typ: 'd' | 't', R = ROLKA_R[typ]) => torEtykiet(bry(typ), typ, R, false, 1).L
/**
 * Wkładanie rolki przy otwartej klapie: uchwyty rozsuwają się (a − 0,35), rolka wjeżdża z góry spoza kadru i siada (b), uchwyty dosuwają się do niej,
 * od c do e koniec taśmy idzie przez pulpit i wałek do wylotu. Przed a rolki nie ma. etyk = opcje etykiet (rodzaj druku itp.).
 */
export type Wkladanie = { a: number; b: number; c: number; e: number; wystaje?: number; R?: number; z?: V3 }
export const wlozRolke = (d: DrukarkaFilm, t: number, K: Wkladanie, etyk: OpcjeEtykiet = {}) => {
  const { a, b, c, e, wystaje = 1.4, R = ROLKA_R[d.typ], z = [-2, 47, 16] } = K
  const roz = k(t, a - 0.35, a + 0.05, IOQ) * (1 - k(t, b + 0.02, b + 0.32, IOQ))
  d.prowadnice(SZER / 2 + 0.03 + 2.1 * roz)
  if (t < a) return d.etykiety(null)
  const L = dlTor(d.typ, R)
  const cz = lerp(-L + 2.6, wystaje, k(t, c, e, IOQ))
  d.etykiety({ druk: 'puste', ...etyk, R, wystaje: cz, posuw: (etyk.posuw ?? 0) + cz - wystaje })
  const x = 1 - k(t, a, b, Easing.bezier(0.2, 0, 0.2, 1))
  const pion = 1 - k(t, a + 0.12 * (b - a), b, Easing.bezier(0.45, 0, 0.55, 1))
  przesunRolke(d, [z[0] * x, z[1] * pion + 0.12 * Math.abs(drga(t, b, 6, 9)), z[2] * x])
  d.cienRolki(1 - k(pion, 0.02, 0.5, (q) => q))
}
/** Wyjmowanie rolki: od a do b unosi się i wyjeżdża do przodu nad klapą podstawy; po b nie ma etykiet */
export const wyjmijRolke = (d: DrukarkaFilm, t: number, a: number, b: number, etyk: OpcjeEtykiet = {}, z: V3 = [-3, 47, 20]) => {
  d.prowadnice(SZER / 2 + 0.03 + 2.1 * k(t, a - 0.25, a, IOQ) * (1 - k(t, b, b + 0.3, IOQ)))
  if (t >= b) return d.etykiety(null)
  const L = dlTor(d.typ, etyk.R ?? ROLKA_R[d.typ])
  const w0 = etyk.wystaje ?? 1.4
  d.etykiety({ ...etyk, wystaje: lerp(w0, -L + 2.6, k(t, a - 0.45, a + 0.1, IOQ)) })
  const x = k(t, a, b, Easing.bezier(0.6, 0, 0.8, 0.4))
  const y = k(t, a, lerp(a, b, 0.75), IOQ)
  przesunRolke(d, [z[0] * x, z[1] * y, z[2] * x])
  d.cienRolki(1 - k(y, 0.02, 0.5, (q) => q))
}

/**
 * Zakładanie taśmy barwiącej („t”, klapa otwarta), wg instrukcji Zebry: pusta gilza na górny trzpień (gil = klik), rolka na dolny (rol = klik),
 * od pas do gora taśma idzie z rolki pod głowicą na gilzę, od n1 do n2 pokrętło ją napina. Chwile w sekundach.
 */
export type Nawlekanie = { gil: number; rol: number; pas: number; gora: number; n1: number; n2: number; rz?: number }
export const nawlekanie = (K: Nawlekanie) => {
  const rz = K.rz ?? 1.95
  return (d: DrukarkaFilm, t: number, o: OpcjeTasmy = {}) => {
    if (!d.w.wozek) return
    const T = torTasmy(d.b, rz, GILZA_T + 0.03)
    // koniec taśmy: wolniej pod głowicą, szybciej na prostych; wygładzone średnią
    const Z: [number, number][] = [[K.pas, 0.01], [lerp(K.pas, K.gora, 0.5), T.druk + 0.2], [K.gora, T.L + 2.6]]
    const surowe = (x: number) => (x <= Z[0][0] ? Z[0][1] : x >= Z[2][0] ? Z[2][1] : x < Z[1][0] ? lerp(Z[0][1], Z[1][1], (x - Z[0][0]) / (Z[1][0] - Z[0][0])) : lerp(Z[1][1], Z[2][1], (x - Z[1][0]) / (Z[2][0] - Z[1][0])))
    const cz = [-3, -2, -1, 0, 1, 2, 3].reduce((s, i) => s + surowe(t + i * 0.04), 0) / 7
    const nw = k(t, K.n1, K.n2, IO)
    // każda rolka wjeżdża spoza kadru z prawej (start 1,05 s przed kliknięciem), siada prawą stroną na trzpieniu ze sprężyną i wskakuje w lewy
    const wj = (b: number): V3 => {
      const x = 1 - k(t, b - 1.05, b - 0.34, Easing.bezier(0.2, 0, 0.3, 1))
      const g = 1 - k(t, b - 0.62, b - 0.12, Easing.bezier(0.35, 0, 0.25, 1))
      return [34 * x + 0.55 * (1 - k(t, b - 0.09, b, IN)), 1.5 * x + 2 * g, 18 * g]
    }
    d.barwiaca({
      rz,
      rn: GILZA_T + 0.03 + 0.1 * nw,
      do: cz,
      posuw: Math.max(0, cz * 0.9) + 4 * nw,
      gilza: t > K.gil - 1.05,
      rolka: t > K.rol - 1.05,
      folia: t > K.pas,
      zwis: nw < 1 && cz > T.druk ? (_, s) => -0.32 * (1 - nw) * k(cz, T.druk, T.L) * Math.max(0, Math.sin((s / T.L) * Math.PI * 2)) ** 2 * (s < T.druk * 0.9 ? 1 : 0) : undefined,
      pz: wj(K.rol),
      pn: wj(K.gil),
      ...o,
    })
    return T
  }
}

/**
 * Patyczek czyści linię grzejną otwartej głowicy od środka na zewnątrz (instrukcja Zebry): od a do m w prawo, od m do b w lewo.
 * Za patyczkiem jest czysto. Zwraca położenie patyczka (cm od osi).
 */
export const czyscGlowice = (d: DrukarkaFilm, H: Sprzet, t: number, a: number, m: number, b: number) => {
  const E = Easing.bezier(0.45, 0.05, 0.55, 0.95)
  const W = 6
  const prz = Math.min(0.28, (b - m) * 0.25)
  const p = lerp(0, W, k(t, a, m - prz, E))
  const l = lerp(0, -W, k(t, m, b, E))
  d.brud(p, l)
  const x = t < m - prz ? p : lerp(p, l, t < m ? k(t, m - prz, m, IO) : 1)
  const od = 0.9 * Math.sin(Math.PI * clamp01((t - m + prz) / prz))
  const wj = 1 - k(t, a - 0.45, a, OUT) + k(t, b, b + 0.45, IN) // wjeżdża spoza kadru z prawej od dołu i tam wraca
  const dr = 0.05 * Math.sin(t * 31) * k(t, a, a + 0.2) * (1 - k(t, b - 0.1, b))
  d.patyczek.visible = t > a - 0.45 && t < b + 0.45
  d.patyczek.position.set(x + 20 * wj, H.GLOW[1] - (H.t ? 0.12 : 0) + dr - 0.25 * od - 15 * wj, H.GLOW[2] + (H.t ? 0.62 : 0.68) + od + 6 * wj ** 0.7)
  d.patyczek.rotation.set(0.42, 0.5, 0, 'YXZ') // trzonek do przodu, w prawo i w dół, nie zasłania głowicy
  return x
}
/**
 * Patyczek czyści wałek dociskowy od lewej do prawej między a i b, wałek się przy tym obraca; klej znika za patyczkiem.
 * Klapa otwarta, etykiety wyjęte (d.etykiety(null)).
 */
export const czyscWalek = (d: DrukarkaFilm, H: Sprzet, t: number, a: number, b: number) => {
  const x = lerp(-5.6, 5.8, k(t, a, b, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  d.brudnyWalek(t < a ? -9 : x)
  d.w.wal.rotation.x += 2.6 * Math.max(0, Math.min(t, b) - a)
  const pr = k(t, a, a + 0.25) * (1 - k(t, b - 0.15, b))
  const od = 0.34 + 0.05 * Math.sin(t * 31) * pr
  const wj = 1 - k(t, a - 0.45, a, OUT) + k(t, b, b + 0.45, IN) // wjeżdża spoza kadru z prawej od góry i tam wraca
  d.patyczek.visible = t > a - 0.45 && t < b + 0.45
  d.patyczek.position.set(x + 0.18 * Math.sin(t * 22) * pr + 20 * wj, H.WALEK[1] + od * 0.92 + 15 * wj ** 0.7, H.WALEK[2] + 0.1 + od * 0.4 + 6 * wj)
  d.patyczek.rotation.set(-0.72, 0.6, 0, 'YXZ') // trzonek do przodu, w prawo i w górę
  return x
}
/** suchy patyczek przeciera okienko czujnika na pulpicie od a do b; klapa otwarta, taśma etykiet uniesiona albo wyjęta */
export const czyscCzujnik = (d: DrukarkaFilm, H: Sprzet, t: number, a: number, b: number, x = H.CZUJ[0]) => {
  const pr = k(t, a, a + 0.2) * (1 - k(t, b - 0.15, b))
  const wj = 1 - k(t, a - 0.45, a, OUT) + k(t, b, b + 0.45, IN)
  d.patyczek.visible = t > a - 0.45 && t < b + 0.45
  d.patyczek.position.set(x + 0.42 * Math.sin((t - a) * 13) * pr + 18 * wj, H.CZUJ[1] + 0.42 + 5 * wj, H.CZUJ[2] + 0.05 + 0.1 * Math.sin((t - a) * 7) * pr + 10 * wj)
  d.patyczek.rotation.set(-0.62, 0.62, 0, 'YXZ')
}

// ───────────────────────── etykiety z bliska: podkład, znacznik, czujnik ─────────────────────────

/**
 * Wolny koniec etykiet uniesiony nad pulpit: x = 0 leży na pulpicie, 1 = uniesiony pod kątem kat (stopnie nad poziom).
 * Do d.etykiety({ …, tor: uniesTasme(x) }). Taśma odgina się tuż za zejściem z rolki, długość się nie zmienia.
 */
const TABLICE = new Map<string, P2[]>()
export const uniesTasme = (x: number, kat = 24, o: { so?: number; dl?: number } = {}) => (s: number, T: Tor): P2 => {
  const { so = 0.6, dl = 5 } = o
  const s0 = -T.L + so
  if (x <= 0.001 || s <= s0) return T.p(s)
  const kl = `${x.toFixed(4)}|${kat}|${so}|${dl}|${T.L.toFixed(3)}|${T.druk.toFixed(3)}`
  let P = TABLICE.get(kl)
  if (!P) {
    if (TABLICE.size > 300) TABLICE.clear()
    let [z, y] = T.p(s0)
    P = [[z, y]]
    for (let i = 0; i < 700; i++) {
      const u = (i + 0.5) * 0.05
      const [a, b] = [T.p(s0 + u - 0.02), T.p(s0 + u + 0.02)]
      const g = clamp01(u / dl)
      const f = lerp(Math.atan2(b[1] - a[1], b[0] - a[0]), (kat * Math.PI) / 180, x * g * g * (3 - 2 * g))
      z += Math.cos(f) * 0.05
      y += Math.sin(f) * 0.05
      P.push([z, y])
    }
    TABLICE.set(kl, P)
  }
  const f = (s - s0) / 0.05
  const i = Math.min(P.length - 2, Math.floor(f))
  return [P[i][0] + (P[i + 1][0] - P[i][0]) * (f - i), P[i][1] + (P[i + 1][1] - P[i][1]) * (f - i)]
}
type TorFn = (s: number, T: Tor) => P2
const pktToru = (T: Tor, s: number, x: number, h: number, tor: TorFn): V3 => {
  const [a, b, c] = [tor(s, T), tor(s - 0.03, T), tor(s + 0.03, T)]
  const l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
  return [x, a[1] + (h * (c[0] - b[0])) / l, a[0] - (h * (c[1] - b[1])) / l]
}
/** punkt taśmy w świecie: s = cm od wylotu, x = cm od osi, h = nad taśmą; ten sam tor co w d.etykiety (wołać po d.etykiety) */
export const naTasmie = (d: DrukarkaFilm, s: number, x = 0, h = 0, tor: TorFn = (q, T) => T.p(q)): V3 => pktToru(d.tor, s, x, h, tor)
/** to samo bez drukarki, np. do podpisów: s = cm od wylotu, x = cm od osi */
export const pktTasmy = (H: Sprzet, s: number, x = 0, h = 0, tor: TorFn = (q, T) => T.p(q), R = ROLKA_R[H.typ]): V3 => pktToru(torEtykiet(bry(H.typ), H.typ, R, false, 1), s, x, h, tor)
/** miejsce taśmy nad okienkiem czujnika: s = cm od wylotu, h = wysokość nad okienkiem (np. do d.promien) */
export const nadCzujnikiem = (H: Sprzet, tor: TorFn = (q, T) => T.p(q)): { s: number; h: number } => {
  const T = torEtykiet(bry(H.typ), H.typ, ROLKA_R[H.typ], false, 1)
  let naj = { s: 0, h: 0 }
  let m = 1e9
  for (let s = -T.L; s <= 1; s += 0.05) {
    const [z, y] = tor(s, T)
    if (Math.abs(z - H.CZUJ[2]) < m) [m, naj] = [Math.abs(z - H.CZUJ[2]), { s, h: y - H.CZUJ[1] - 0.12 }]
  }
  return naj
}
const pasek = (d: DrukarkaFilm, i: number, s0: number, s1: number, x0: number, szer: number, h: number, kol: string, tor?: (s: number, T: Tor) => P2) => {
  if (s1 - s0 < 0.02) return
  const P: [number, number][] = Array.from({ length: 41 }, (_, j) => { const q = naTasmie(d, lerp(s0, s1, j / 40), 0, h, tor); return [q[2], q[1]] })
  d.dod.wstega(i, P, x0, szer, kol)
}
/**
 * Etykieta nr n (0 = pierwsza od posuwu) zdjęta z podkładu: zostaje goły podkład. Etykieta n leży na torze od posuw − 5,4·(n+1) do posuw − 5,4·n.
 * Wołać po d.etykiety z tym samym posuwem, wystaje i torem; i = numer wstęgi (0..3).
 */
export const bezEtykiety = (d: DrukarkaFilm, i: number, n: number, posuw: number, wystaje: number, tor?: (s: number, T: Tor) => P2) =>
  pasek(d, i, posuw - SKOK * (n + 1) + 0.1, Math.min(wystaje, posuw - SKOK * n - 0.1), -SZER / 2 + 0.12, SZER - 0.24, 0.016, '#E7D9B4', tor)
/** czarne znaczniki na spodzie podkładu w przerwach między etykietami: x = środek (cm od osi); numery wstęg od i0 */
export const znaczniki = (d: DrukarkaFilm, i0: number, ile: number, posuw: number, wystaje: number, x: number, tor?: (s: number, T: Tor) => P2) => {
  const n0 = Math.ceil((posuw - wystaje) / SKOK)
  for (let j = 0; j < ile; j++) {
    const s = posuw - SKOK * (n0 + j)
    if (s > -d.tor.L + 0.6) pasek(d, i0 + j, s - 0.24, Math.min(wystaje, s + 0.24), x - 0.75, 1.5, -0.016, '#15171A', tor)
  }
}
/** ustawia żółty czujnik w poprzek pulpitu (cm od osi) i zwraca jego okienko w świecie */
export const czujnikNa = (d: DrukarkaFilm, H: Sprzet, x: number): V3 => {
  d.w.czujnik.position.x = x
  return [x, H.CZUJ[1] + 0.12, H.CZUJ[2]]
}

/** obcinak ZD230: nóż opada i wraca, cięcie dokładnie w chwili a (0..1 do d.obetnij) */
export const tnie = (t: number, a: number) => k(t, a - 0.07, a, IN) * (1 - k(t, a + 0.06, a + 0.2, OUT))

// ───────────────────────── budowa filmu ─────────────────────────

export type Ujecie = {
  od: number
  doo?: number
  poza: Poza
  /** nowa scena otwiera się kołem z punktu p (punkt liczony w kadrze sceny pod spodem) */
  krag?: { p: V3 | ((t: number) => V3); dl: number; przed?: number }
  /** wycinek kadru jako ścieżka SVG w px (1920 × 1080); null = scena zajmuje cały kadr i zasłania resztę */
  sc?: (t: number) => string | null
  /** dodatkowy wygląd warstwy (przesunięcie, obrót); null = zwykła warstwa na cały kadr */
  styl?: (t: number) => React.CSSProperties | null
}
export type ZnakP = Znak & { poza?: Poza }
export type Ramka = { i: Guzik; od: number; doo: number; poza?: Poza }
/** dowolna nakładka 2D; kadr = kamera sceny na wierzchu (albo sceny z pola poza) */
export type Nakladka = { od: number; doo: number; el: (t: number, kadr: Kadr) => React.ReactNode; poza?: Poza }
export type Koniec = { zgl: number; ad: number; li: number }

export class Budowa {
  U: Ujecie[] = []
  L: Linia[] = []
  A: ZnakP[] = []
  R: Ramka[] = []
  N: Nakladka[] = []
  D: Dzw[] = []
  constructor(public T: Tf, public dane: Dane, public H: Sprzet) {}
  /** początek sceny n (liczone od 1) */
  S(n: number) {
    return this.dane.sceny[n - 1].od
  }
  dz(p: string, t: number, g: number, o: Partial<Dzw> = {}) {
    this.D.push({ p, t, g, ...o })
  }
  ujecie(u: Ujecie) {
    this.U.push(u)
  }
  /** napis na białej płytce u góry kadru (x = środek, domyślnie 960) */
  napis(tx: string, od: number, doo: number, o: { x?: number; y?: number; rozm?: number; plytka?: boolean; bialy?: boolean } = {}) {
    const { plytka = true, bialy, x, y = 80, rozm = 62 } = o
    this.L.push({ od, doo, x, y, rozm, halo: plytka ? TLO : undefined, b: bialy ? 1 : undefined, grupy: [{ tx, od }] })
  }
  /** podpis z linią do punktu 3D; dx, dy = gdzie stoi płytka względem punktu (px) */
  podpis(tx: string, p: ZnakP['p'], od: number, doo: number, dx: number, dy: number, o: Partial<ZnakP> = {}) {
    this.A.push({ od, doo, p, tx, dx, dy, ...o })
  }
}

/** Ostatnia scena: z prawej drukarka drukuje etykietę z adresem, nad nią adres serwisu; lewa połowa pusta. Otwiera się kołem z punktu p (w kadrze sceny pod spodem). */
export const scenaKoncowa = (B: Budowa, q: Koniec & { p: V3; dl?: number; st?: St; druk?: Rodzaj; obcinak?: boolean; reszta?: (d: DrukarkaFilm, t: number) => void }) => {
  const { zgl, ad, li } = q
  const { H } = B
  const { F, YG } = H
  // etykieta z prawej kończy się równo z logo Zebry
  const [px, pz] = H.t ? [-15, -12.3] : [-12.3, -11.1]
  const kZ: Kl[] = [
    kl(zgl - 0.14, H.K.przod, { az: -2, el: 10, dm: 0.92 }),
    // drukarka pod napisem, przy prawej krawędzi: lewa połowa zostaje pusta na miniatury z ekranu końcowego YouTube
    { t: ad + 0.05, az: -22, el: 13, d: 96 * F, cel: [px * F, YG * 0.44 - 0.4, pz * F], fov: 26 },
    { t: li + 0.9, az: -24, el: 13, d: 96 * F, cel: [(px + 0.2) * F, YG * 0.44 - 0.4, (pz - 0.8) * F], fov: 26 },
  ]
  const kon = B.dane.koniec
  B.ujecie({
    od: zgl - 0.12,
    krag: { p: q.p, dl: q.dl ?? 0.44 },
    poza: (d, t) => {
      led(d, q.st === undefined ? 'g' : q.st)
      if (q.obcinak) d.obetnij(true)
      const p = bieg(t, ad - 0.1, ad + 0.95, 11.6)
      d.etykiety({ posuw: p, wystaje: 0.1 + Math.min(p, 11.5), druk: q.druk ?? 'adres' })
      q.reszta?.(d, t)
      const c = lot(t, kZ, { dryf: 1 - k(t, kon - 5.5, kon - 4.1) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.dz('szum', zgl, 0.4)
  B.dz('druk', ad - 0.1, 0.4, { dl: 1.05 })
}

// ───────────────────────── dźwięk ─────────────────────────

/** moment uderzenia w plikach dźwiękowych i katalog, z którego pochodzą (domyślnie opaski-efekty/) */
export const ATAK: Record<string, number> = { klik: 0.1, wysun: 0.13, pokrywa: 0.23, szum: 0.24, druk: 0, oderwij: 0.39, kaseta: 0.48, uderzenie: 0.25, dzwignia: 0.19, dotyk: 0.02, powietrze: 0.1, prasa: 0.06, pokretlo: 0.29, marszcz: 0.2, napiecie: 0.19, nasun: 0.4, lampka: 0.03, guziki: 0.04, przelacznik: 0.1, wtyczka: 0.37, ciecie: 0.2, syk: 0.16, licznik: 0.24, prad: 0.22, skaner: 0.02 }
export const ZRODLO: Record<string, string> = {
  uderzenie: 'zt231-media-out/efekty/',
  dotyk: 'zt231-media-out/efekty/',
  dzwignia: 'zt231-media-out/efekty/',
  powietrze: 'zt231-media-out/efekty/',
  prasa: 'zt231-docisk/efekty/',
  pokretlo: 'zt231-docisk/efekty/',
  marszcz: 'zt231-kreski/efekty/',
  napiecie: 'zt231-kreski/efekty/',
  nasun: 'zt231-kreski/efekty/',
  lampka: 'zt111-dioda/efekty/',
  guziki: 'zt111-dioda/efekty/',
  // mocny klik przełącznika, wtyczka do gniazda, cięcie gilotyny, syk stygnącej głowicy, bębny licznika, rosnący prąd, pisk skanera
  przelacznik: 'zt-efekty/',
  wtyczka: 'zt-efekty/',
  ciecie: 'zt-efekty/',
  syk: 'zt-efekty/',
  licznik: 'zt-efekty/',
  prad: 'zt-efekty/',
  skaner: 'zt-efekty/',
}

// ───────────────────────── nakładki ─────────────────────────

/** ramka wokół przycisku na klapie: wypełnia się przez czas przytrzymania */
const Obrys: React.FC<{ z: Ramka; t: number; kadr: Kadr; H: Sprzet }> = ({ z: { i, od, doo }, t, kadr, H }) => {
  const [cx, cy] = naEkran(kadr, H.GUZ[i])
  const sk = lerp(1.3, 1.14, k(t, od - 0.1, od + 0.16, OUT)) * (1 + 0.1 * k(t, doo, doo + 0.26, OUT))
  const P = H.OBRYS[i].map((p) => {
    const [x, y] = naEkran(kadr, p)
    return [cx + (x - cx) * sk, cy + (y - cy) * sk]
  })
  // start u góry obrazu, zgodnie z ruchem wskazówek zegara
  let s = P.reduce((m, p, j) => (p[1] < P[m][1] ? j : m), 0)
  const pole = P.reduce((a, p, j) => { const q = P[(j + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0)
  const L = pole > 0 ? P : [...P].reverse()
  if (pole <= 0) s = P.length - 1 - s
  const K = [...L.slice(s), ...L.slice(0, s)]
  const dr = `M${K.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`
  const u = clamp01((t - od) / (doo - od))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od - 0.1, od + 0.02) * (1 - k(t, doo + 0.08, doo + 0.28)) }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={13} strokeLinejoin="round" />
      <path d={dr} pathLength={1} fill="none" stroke={ZOLTE} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
    </svg>
  )
}

/**
 * Wzór błysków diody na białej płytce: kropki zapalają się w tych samych chwilach co dioda (ciag z tą samą fazą).
 * Do nakładki: B.N.push({ od, doo, el: (t) => <Wzor t={t} od={od} doo={doo} L={['r', 'r', 'g']} faza={f} /> })
 */
export const Wzor: React.FC<{ t: number; od: number; doo: number; L: Exclude<St, null>[]; faza: number; pauza?: number; y?: number; r?: number }> = ({ t, od, doo, L, faza, pauza = 1, y = 90, r = 46 }) => {
  const we = k(t, od, od + 0.24, SPR)
  const okr = L.length * 0.5 + pauza * 0.5
  const f = (((t - faza) % okr) + okr) % okr
  return (
    <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) scale(${lerp(0.8, 1, we)})`, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.14, doo)), display: 'flex', gap: r * 0.72, padding: `${r * 0.62}px ${r * 0.9}px`, background: TLO, borderRadius: r * 2, boxShadow: '0 10px 34px rgba(19,32,43,.16)' }}>
      {L.map((s, i) => {
        const x = f - i * 0.5
        const m = x < 0 || x > 0.5 ? 0 : Math.min(k(x, 0, 0.04), 1 - k(x, 0.3, 0.35))
        return <div key={i} style={{ width: 2 * r, height: 2 * r, borderRadius: r, background: miesz(miesz(KADR_KOL[s], '#FFFFFF', 0.72), KADR_KOL[s], m), boxShadow: `0 0 ${(38 * m).toFixed(1)}px ${KADR_KOL[s]}` }} />
      })}
    </div>
  )
}

/**
 * Grupy błysków diody przy przytrzymanym przycisku ze strzałką: G = chwile błysków w kolejnych grupach, np. [[41.7], [42.3, 42.6]].
 * Kropki zapalają się razem z diodą (blyskG); grupa cel (od 0) dostaje zielony pierścień w chwili kon = puszczenie przycisku.
 */
export const blyskG = (t: number, G: number[][]) => Math.max(0, ...G.flat().map((a) => Math.min(k(t, a, a + 0.04), 1 - k(t, a + 0.16, a + 0.22))))
export const Grupy: React.FC<{ t: number; od: number; doo: number; G: number[][]; cel: number; kon: number; y?: number; r?: number; kol?: string }> = ({ t, od, doo, G, cel, kon, y = 196, r = 34, kol = ZIEL }) => (
  <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) scale(${lerp(0.85, 1, k(t, od, od + 0.24, SPR))})`, opacity: k(t, od, od + 0.12) * (1 - k(t, doo - 0.14, doo)), display: 'flex', gap: r * 1.1 }}>
    {G.map((g, i) => {
      const w = i === cel ? k(t, kon, kon + 0.2, OUT) : 0
      return (
        <div key={i} style={{ display: 'flex', gap: r * 0.7, padding: `${r * 0.8}px ${r * 1.1}px`, background: TLO, borderRadius: r * 3, boxShadow: `0 10px 34px rgba(19,32,43,.16), 0 0 0 ${(9 * w).toFixed(1)}px ${ZIEL}` }}>
          {g.map((a, j) => {
            const m = k(t, a, a + 0.05)
            return <div key={j} style={{ width: 2 * r, height: 2 * r, borderRadius: r, background: miesz('#C3CED5', kol, m), boxShadow: `0 0 ${(34 * m * (1 - k(t, a + 0.1, a + 0.5))).toFixed(1)}px ${kol}` }} />
          })}
        </div>
      )
    })}
  </div>
)
/** znak zakazu wokół punktu 3D (np. przycisku, którego nie wolno naciskać): B.N.push({ od, doo, el: (t, c) => <Zakaz … kadr={c} /> }) */
export const Zakaz: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; r?: number }> = ({ t, od, doo, kadr, p, r = 120 }) => {
  const [x, y] = naEkran(kadr, p)
  const u = k(t, od, od + 0.3, OUT)
  const l = k(t, od + 0.16, od + 0.36, OUT)
  const q = r * Math.SQRT1_2
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.16, doo) }}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={CZERW} strokeWidth={20} pathLength={1} strokeDasharray={`${u} 1.2`} transform={`rotate(-90 ${x} ${y})`} />
      <line x1={x - q} y1={y - q} x2={x - q + 2 * q * l} y2={y - q + 2 * q * l} stroke={CZERW} strokeWidth={l > 0 ? 20 : 0} strokeLinecap="butt" />
    </svg>
  )
}

// ───────────────────────── komponent ─────────────────────────

/** efekty cichną pod lektorem tak jak muzyka, żeby każde słowo było wyraźne */
const glosnoscEfektow = (t: number, dane: Dane) => {
  let g = 1
  for (const s of dane.sceny) g = Math.min(g, lerp(1, 0.55, Math.min(k(t, s.tekstOd - 0.12, s.tekstOd), 1 - k(t, s.tekstDo, s.tekstDo + 0.2))))
  return g
}

/** Składa film z choreografii. Warstwy: ostatnia scena na liście U leży na wierzchu. */
/** okna = pliki prawdziwych okien programów pokazywanych w filmie (okna.ts) */
export const utworzFilm = (wersja: Wersja, film: (B: Budowa) => Koniec, okna: string[] = []): React.FC<Zt231Props> => {
  const H = sprzet(wersja)
  return ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
    const frame = useCurrentFrame()
    const { fps, width: w, height: h } = useVideoConfig()
    const plan = useZasoby(wersja, true, okna.join(','))
    const t = frame / fps
    const { B, kon } = useMemo(() => {
      const T: Tf = (scena, slowo, n = 1) => {
        const l = (slowa as Slowa).sceny[scena - 1].filter((x) => x.s === slowo)
        if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
        return l[n - 1].t
      }
      const b = new Budowa(T, dane, H)
      const kon = film(b)
      // napisy w tym samym miejscu nigdy nie nachodzą na siebie: poprzedni schodzi przed wejściem następnego
      for (const a of b.L) for (const n of b.L) if (n !== a && n.od > a.od && (n.x ?? 960) === (a.x ?? 960) && Math.abs((n.y ?? 88) - (a.y ?? 88)) < 70) a.doo = Math.min(a.doo, n.od - 0.16)
      return { B: b, kon }
    }, [dane, slowa, katalog])
    const dzwiek = (
      <>
        <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
        <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
        {B.D.map((d, j) => {
          if (ATAK[d.p] === undefined) throw new Error(`${katalog}: nieznany dźwięk „${d.p}”`)
          return <Dz key={j} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat={ZRODLO[d.p] ?? 'opaski-efekty/'} g={d.g} fps={fps} dl={d.dl} tempo={d.tempo} gl={(x) => glosnoscEfektow(x, dane)} />
        })}
      </>
    )
    if (tylkoDzwiek) return <AbsoluteFill>{dzwiek}</AbsoluteFill>

    // warstwy od góry: schodzimy w dół, dopóki wierzchnia scena nie zasłania całego kadru
    const start = (u: Ujecie) => u.od - (u.krag?.przed ?? 0)
    const zywe = B.U.map((u, nr) => ({ u, nr })).filter(({ u }) => t >= start(u) && t < (u.doo ?? Infinity))
    const czesc = (u: Ujecie, w = t) => (u.sc?.(w) ?? null) !== null || (u.styl?.(w) ?? null) !== null
    const warstwy: { u: Ujecie; st?: React.CSSProperties; nr: number }[] = []
    for (let j = zywe.length - 1; j >= 0; j--) {
      const { u, nr } = zywe[j]
      if (czesc(u)) {
        const sc = u.sc?.(t) ?? null
        if (sc !== 'M0 0Z') warstwy.unshift({ u, st: { ...(sc ? { clipPath: `path('${sc}')` } : {}), ...(u.styl?.(t) ?? {}) }, nr })
        continue
      }
      const x = u.krag ? clamp01((t - start(u)) / u.krag.dl) : 1
      const pod = x < 1 && plan ? zywe.slice(0, j).reverse().find((z) => !czesc(z.u)) : undefined
      if (pod) {
        plan!.d.zeruj()
        const p = u.krag!.p
        const [cx, cy] = naEkran(pod.u.poza(plan!.d, t).kadr, typeof p === 'function' ? p(t) : p, w, h)
        const R = Math.max(...[0, w].flatMap((a) => [0, h].map((b) => Math.hypot(a - cx, b - cy))))
        warstwy.unshift({ u, st: { clipPath: `circle(${(R * 1.02 * Easing.inOut(Easing.poly(2.4))(x) + 2).toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)` }, nr })
        continue
      }
      warstwy.unshift({ u, nr })
      break
    }
    const pam = new Map<Poza, Kadr>()
    const kadrZ = (p?: Poza, od = -Infinity, doo = Infinity): Kadr | null => {
      // podpis, który znika tuż po wejściu nowej sceny, zostaje przy kamerze starej (inaczej przeskakuje w inne miejsce)
      const nowa = [...warstwy].reverse().find((z) => !czesc(z.u))?.u
      const przed = nowa && od < start(nowa) && doo - start(nowa) < 0.4 ? start(nowa) - 0.01 : null
      const stara = przed === null ? undefined : [...B.U].reverse().find((u) => przed >= start(u) && przed < (u.doo ?? Infinity) && !czesc(u, przed))
      const q = p ?? (stara ?? nowa)?.poza
      if (!plan || !q) return null
      if (!pam.has(q)) {
        plan.d.zeruj()
        pam.set(q, q(plan.d, t).kadr)
      }
      return pam.get(q)!
    }
    return (
      <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
        {plan && warstwy.map(({ u, st, nr }) => <Plotno key={nr} plan={plan} t={t} poza={u.poza} probki={probki} skala={skala} w={w} h={h} style={st} />)}
        {B.N.filter((n) => t >= n.od && t < n.doo).map((n, j) => {
          const c = kadrZ(n.poza, n.od, n.doo)
          return c && <React.Fragment key={`n${j}${n.od}`}>{n.el(t, c)}</React.Fragment>
        })}
        {B.R.filter((r) => t > r.od - 0.12 && t < r.doo + 0.3).map((r) => {
          const c = kadrZ(r.poza, r.od, r.doo)
          return c && <Obrys key={`r${r.i}${r.od}`} z={r} t={t} kadr={c} H={H} />
        })}
        {B.A.filter((z) => t >= z.od && t <= z.doo + 0.16).map((z) => {
          const c = kadrZ(z.poza, z.od, z.doo)
          return c && <Podpis key={`a${z.tx}${z.od}`} z={z} t={t} kadr={c} />
        })}
        {B.L.map((l, j) => (
          <div key={`l${j}`} style={{ position: 'absolute', left: (l.x ?? 960) - 960, top: 0 }}>
            <Napis l={l} t={t} />
          </div>
        ))}
        {t > kon.zgl && <PlanszaKoncowa t={t} ad={kon.ad} li={kon.li} />}
        {dzwiek}
      </AbsoluteFill>
    )
  }
}
