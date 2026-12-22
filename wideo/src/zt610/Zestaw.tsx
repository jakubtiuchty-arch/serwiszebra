import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { Dz, FONT, IN, IO, LEWE, OUT, TLO, TUSZ, clamp01, drga, k, lerp, type Linia, type Tf } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, KOL, Napis, PlanszaKoncowa, SPR, bieg, glosnoscMuzyki, jasno, lerp3, lot, type Dane, type Dzw, type Kl, type Slowa, type Zt231Props } from '../zt231/Film'
import { Podpis, type Znak } from '../zt231/Kreski'
import { EK_H, Y_LISTA, Y_WYBOR, type StanEkranu } from './ekrany'
import type { Ikona } from '../zt411/ikony'
import { CZERWONY, CZUJ, DZW_KAT, EKR, EKR_Z, naPanelu, GILZA, GL_KAT, IX, IY, KLAWISZE, POSZ, WN, X_DR, YT_DR, Z1, ZIELONY, ZLACZA, torKalki, type Drukarka, type Rodzaj, type Wersja } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Wspólny zestaw dla serii „jedna usterka = jeden film” na ZT610 i ZT620 (port zestawu ZT510 i menu dotykowego ZT411): panel z diodami,
// kamera, wielkie słowa, powtarzalne czynności (głowica, nawlekanie taśmy, czyszczenie, menu na ekranie dotykowym) i komponent filmu.
// Plik tematu zawiera tylko choreografię: (B: Budowa) => { zgl, ad, li }. Różnice ZT620: B.H.z620 i B.H.W (poszerzenie komory w cm).
// Cały mechanizm (tor, głowica, czujniki, taśma) siedzi w grupie d.srodek przesuniętej o WN: punkt z modelu zamień na świat przez M(x, y, z).

export const ZOLTE = '#F5B400'
export const ZIEL = '#15994A'
export type St = 'r' | 'y' | 'g' | null
export const SWIECI: Record<string, string> = { r: CZERWONY, y: '#FFC21A', g: ZIELONY }
export const KADR_KOL: Record<string, string> = { r: CZERW, y: ZOLTE, g: ZIEL }
export const NAZ: Ikona[] = ['status', 'pause', 'data', 'supplies', 'network']
/** punkt mechanizmu (współrzędne z model.ts: CZUJ, WAL, GL_OS, tor etykiet, taśma) w świecie: do kamer, podpisów i kół */
export const M = (x: number, y: number, z: number): V3 => [x, y + WN.y, z + WN.z]
/** wiązka czujnika taśmy barwiącej (okienko na obudowie przy ściance), w świecie */
export const CZ: V3 = M(CZUJ.x, CZUJ.y, CZUJ.z)

/**
 * położenie diod, przycisków i ekranu; W = poszerzenie komory (ZT620), XP = prawy bok drukarki, SR = środek bryły.
 * GUZ(i): 0 PAUSE, 1 FEED, 2 CANCEL; pol(i) = pół szerokości i wysokości ramki
 */
export type Sprzet = { w: Wersja; z620: boolean; W: number; XP: number; SR: V3; LED: (i: number) => V3; LEDbok: V3; GUZ: (i: number) => V3; pol: (i: number) => [number, number]; EKR: V3 }
export const sprzet = (w: Wersja): Sprzet => {
  const W = POSZ[w]
  return {
    w,
    z620: w === 'ZT620',
    W,
    XP: X_DR[1] + W,
    SR: [W / 2, 20, 0],
    LED: (i) => naPanelu(IX[i], IY, Z1 + 0.2),
    LEDbok: naPanelu(IX[0] - 0.62, IY, Z1 + 0.2),
    GUZ: (i) => naPanelu(KLAWISZE[i][0], KLAWISZE[i][1], Z1 + 0.55),
    pol: (i) => [KLAWISZE[i][2] / 2 + 0.16, KLAWISZE[i][3] / 2 + 0.16],
    EKR: naPanelu(EKR.x, EKR.y, EKR_Z),
  }
}

/** pięć diod panelu: STATUS, PAUSE, DATA, SUPPLIES, NETWORK */
export const panel = (d: Drukarka, st: St[]) => NAZ.forEach((n, i) => d.dioda(n, st[i] ? SWIECI[st[i]!] : '#000', st[i] ? 1 : 0))
/** rytm migającej diody: pół sekundy światła od każdej pełnej sekundy (0..1) */
export const bl = (t: number, faza = 0) => {
  const f = (((t - faza) % 1) + 1) % 1
  return Math.min(k(f, 0, 0.05), 1 - k(f, 0.5, 0.56))
}
/** krótkie naciśnięcie przycisku w chwili a / przytrzymanie od a do b (0..1 do d.wcisnij) */
export const wcis = (t: number, a: number) => k(t, a - 0.06, a + 0.03, IN) * (1 - k(t, a + 0.12, a + 0.26, OUT))
export const trzymaj = (t: number, a: number, b: number) => k(t, a - 0.06, a + 0.04, IN) * (1 - k(t, b + 0.02, b + 0.16, OUT))

// ───────────────────────── kadr ─────────────────────────

export const azK = (c: Kadr) => Math.atan2(c.poz[0] - c.cel[0], c.poz[2] - c.cel[2])
export const odl = (c: Kadr) => Math.hypot(c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2])
export const miesz = (a: string, b: string, x: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(x)).getHexString()}`
/** cień skupiony tam, gdzie patrzy kamera (im bliżej, tym ostrzejszy) */
export const cien = (c: Kadr): Partial<Ustawienia> => {
  const x = k(odl(c), 26, 96, (v) => v)
  // światło z kadrów zaakceptowanych 21.12 (WidokSerii): klucz z prawej góry, mocniejszy
  return { cienR: lerp(14, 46, x), cienCel: lerp3(c.cel, [0, 15, 0], x), klucz: [26, 44, 30], kluczSila: 1.9 }
}
/** przesuwa obraz w prawo (x > 0) o część szerokości kadru, bez zmiany perspektywy */
export const wBok = (c: Kadr, x: number): Kadr => {
  const a = azK(c)
  const s = -x * 2 * odl(c) * Math.tan(((c.fov ?? 28) * Math.PI) / 360) * (16 / 9)
  const v: V3 = [s * Math.cos(a), 0, -s * Math.sin(a)]
  return { ...c, poz: [c.poz[0] + v[0], c.poz[1], c.poz[2] + v[2]], cel: [c.cel[0] + v[0], c.cel[1], c.cel[2] + v[2]] }
}
/** pełne tło w kolorze kadru */
export const zalane = (kol: string, p: Partial<Ustawienia> = {}): Ustawienia => jasno({ tlo: kol, cien: 0.44, kluczSila: 1.9, ...p })

// ───────────────────────── wielkie słowo za drukarką ─────────────────────────

export type Haslo = { tx: string; ref: Kadr; gl?: number; maxH?: number; szer?: number; gora?: number }
/**
 * Wielkie słowo za drukarką. Wielkość i miejsce liczy z kadru ref: słowo stoi nad wierzchem drukarki, w całości w kadrze, na środku.
 * W innych kadrach (ruch kamery) samo znika, zanim dotknie brzegu obrazu. Wejście i wyjście podaje kryc (0..1).
 */
export const haslo = (q: Haslo) => {
  let u: { poz: V3; h: number; a: number; w: number } | null = null
  const licz = (d: Drukarka) => {
    const { ref: c, gl = 36, maxH = 19, szer = 0.86, gora = YT_DR } = q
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
    for (const x of [X_DR[0], X_DR[1] + d.W]) for (const z of [-25, 25]) linia = Math.max(linia, c.poz[1] + ((gora - c.poz[1]) * D) / gl0([x, 0, z]))
    const dol = Math.max(linia, yDol) + 1.1
    const gorny = yGora + przesl - 0.055 * (yGora - yDol)
    const szK = 2 * (D / Math.cos(el)) * Math.tan(pol) * (16 / 9)
    const r = d.szerHasla(q.tx)
    const h = Math.min(maxH, gorny - dol, (szer * szK) / r)
    if (h < 4) throw new Error(`Hasło „${q.tx}” nie mieści się nad drukarką (zostało ${(gorny - dol).toFixed(1)} cm)`)
    const bokC = c.cel[0] * bok[0] + c.cel[2] * bok[2]
    return { poz: [f[0] * gl + bok[0] * bokC, dol + h / 2 + 0.3 * (gorny - dol - h), f[2] * gl + bok[2] * bokC] as V3, h, a, w: r * h }
  }
  return (d: Drukarka, c: Kadr, kryc: number, kol: string, o: { dy?: number; sk?: number } = {}) => {
    u ??= licz(d)
    if (kryc <= 0.003) return
    const { dy = 0, sk = 1 } = o
    const h = u.h * sk
    // margines: jak blisko brzegu kadru są rogi słowa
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

// ───────────────────────── stałe ruchy drukarki ─────────────────────────

/** podniesiona głowica i dźwignia (x 0..1) */
/** rolka, gilza i folia odsunięte od ścianki o dx cm (wywołać po d.barwiaca) */
export const przesunTasme = (d: Drukarka, dx: number) => {
  d.rolkaK.position.x += dx
  d.gilza.position.x += dx
  d.blona.g.position.x = dx
}
/** kąt otwartej głowicy ZT610 (rad), tak jak w d.podnies(1, 1) */
export const NAW_KAT = GL_KAT
export const otwarta = (d: Drukarka, x: number) => d.podnies(x, x)
/** zamykanie: głowica opada od a, dźwignia wskakuje dokładnie w chwili b (z drganiem) */
export const zamknij = (d: Drukarka, t: number, a: number, b: number, kat = NAW_KAT) => {
  const gl = 1 - k(t, a, Math.min(b - 0.12, a + 0.52), IN)
  const dw = 1 - (0.8 * k(t, a + (b - a) * 0.35, b - 0.1, IO) + 0.2 * k(t, b - 0.08, b, IN))
  d.glowica.rotation.x = -kat * gl + 0.004 * drga(t, b, 11, 12)
  d.dzwignia.rotation.x = DZW_KAT * dw + 0.03 * drga(t, b, 11, 10)
  return gl
}
/** części obudowy odlatują poza kadr (x 0..1) albo wracają; po odlocie znikają */
export const odlec = (d: Drukarka, x: number) => {
  d.rozloz((c) => 4.2 * k(x, 0.04 * KOL.indexOf(c), 0.72 + 0.04 * KOL.indexOf(c), Easing.in(Easing.quad)))
  if (x >= 1) d.obudowa(false)
}
/** części rozsunięte od a (wiszą w powietrzu), z powrotem na miejscu w chwili b */
export const rozlozNa = (d: Drukarka, t: number, a: number, b: number, ile = 1) =>
  d.rozloz((c) => {
    const i = KOL.indexOf(c)
    return ile * k(t, a + 0.022 * i, a + 0.5 + 0.022 * i, OUT) * (1 - k(t, b - 0.5 + 0.02 * i, b - 0.12 + 0.02 * i, Easing.bezier(0.5, 0, 0.9, 0.6)))
  })
/** sama rolka etykiet z wieszakiem odjeżdża do tyłu (0..1) */
export const rolkaPrecz = (d: Drukarka, x: number) => {
  d.rolka.position.z -= 90 * x
  d.wieszak.position.z -= 90 * x
  d.rolka.visible = d.wieszak.visible = x < 1
}
/** ukrywa wszystko oprócz tego, co pokazuje scena w pustej przestrzeni (plansze, sama etykieta) */
export const tylkoPustka = (d: Drukarka) => {
  d.obudowa(false)
  for (const g of [d.mech, d.glowica, d.belka, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.trzpienie, d.napinacz, d.gilotyna, d.patyczek]) g.visible = false
  d.plyty(false)
  d.tasma.g.visible = d.wydruk.g.visible = false
}

/** Nawlekanie taśmy barwiącej: rolka i gilza na trzpienie, taśma pod głowicą i na gilzę, napięcie, zamknięcie głowicy. Chwile w sekundach. */
export type Nawlekanie = { rol: number; gil: number; sci: number; pce: number; pod: number; gora: number; naw: number; obr: number; nap: number; opu: number; zab: number }
export const nawlekanie = (K: Nawlekanie) => {
  const TO = torKalki(3.6, GILZA + 0.07, NAW_KAT)
  const Z: [number, number][] = [[K.pce - 0.1, -0.6], [K.pce + 0.14, 1.5], [K.pod - 0.06, TO.druk - 5.5], [K.pod + 0.3, TO.druk + 1.4], [K.gora, TO.L - 1.5], [K.naw + 0.16, TO.L + 7]]
  const surowe = (t: number) => {
    if (t <= Z[0][0]) return Z[0][1]
    for (let i = 0; i < Z.length - 1; i++) if (t < Z[i + 1][0]) return lerp(Z[i][1], Z[i + 1][1], (t - Z[i][0]) / (Z[i + 1][0] - Z[i][0]))
    return Z[Z.length - 1][1]
  }
  const czolo = (t: number) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((s, i) => s + surowe(t + i * 0.03), 0) / 9
  return (d: Drukarka, t: number) => {
    const zam = t > K.opu - 0.02
    const kat = zam ? zamknij(d, t, K.opu, K.zab, NAW_KAT) : 1
    if (!zam) {
      d.glowica.rotation.x = -NAW_KAT
      d.dzwignia.rotation.x = DZW_KAT
    }
    const cz = czolo(t)
    const nawij = wysun(t, K.obr, K.nap, 30)
    const drg = 0.26 * drga(t, K.nap, 8, 8)
    const pas = t > K.pce - 0.1
    d.barwiaca({
      rz: 3.6,
      rn: GILZA + 0.07 + 0.16 * k(t, K.obr, K.nap),
      kat: NAW_KAT * kat,
      do: pas ? Math.min(cz, TO.L + 2) : 0.01,
      od: -1,
      posuw: Math.max(0, cz * 0.9) + nawij,
      zm: pas ? 0.55 * k(t, K.pod, K.gora) * (1 - k(t, K.obr, K.nap, IO)) : 0,
      zwis: Math.abs(drg) > 0.004 ? (_, s) => drg * Math.max(0, Math.sin(((s - TO.druk - 1) / (TO.L - TO.druk - 2)) * Math.PI)) : undefined,
      folia: pas,
    })
    // obie rolki wjeżdżają z prawej i stają 2 cm przed ścianką; dobija je „do samej ścianki”
    const dobij = 2.2 * (1 - k(t, K.sci - 0.1, K.sci + 0.1, IN))
    const wj = (a: number) => lerp(34, dobij, k(t, a - 0.16, a + 0.44, Easing.bezier(0.2, 0, 0.25, 1)))
    d.rolkaK.position.x += wj(K.rol)
    d.gilza.position.x += wj(K.gil)
    d.rolkaK.visible = t > K.rol - 0.16
    d.gilza.visible = t > K.gil - 0.16
    d.rolkaK.rotation.x += 0.04 * (wj(K.rol) - dobij)
    return TO
  }
}

/** patyczek czyści brązowy pasek podniesionej głowicy od lewej do prawej między a i b; za nim zostaje czysto */
export const czyscGlowice = (d: Drukarka, t: number, a: number, b: number) => {
  const x = lerp(-3.6, 10.4 + d.W, k(t, a, b, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  d.brud(x)
  const sz = 0.3 + 0.12 * Math.sin(t * 34) * k(t, a, a + 0.2) * (1 - k(t, b - 0.1, b))
  d.patyczek.visible = t < b + 0.4
  // pasek przy otwartej głowicy leży na wysokości ok. 30,6 cm; patyczek dociska go od spodu, trzonek wychodzi do przodu nad wałkiem
  d.patyczek.position.set(x, 30.28 - sz - 3.2 * k(t, b, b + 0.34, IN) - 3 * (1 - k(t, a - 0.3, a, OUT)), 19.1)
  d.patyczek.rotation.set(-0.15, 0, -0.25)
  return x
}
/** kadr do czyszczenia głowicy od spodu (sama głowica); ZT620: kamera odsunięta i cel na środku szerszej głowicy */
export const SPOD = (H: Sprzet) => ({ az: 14, el: -24, d: H.z620 ? 32 : 24, cel: M(3.5 + H.W / 2, 30.6, 19.0), fov: 28 })
/** widok od spodu: zostaje sama podniesiona głowica (kat = obrót głowicy, ujemny = otwarta) */
export const samaGlowica = (d: Drukarka, kat = -NAW_KAT) => {
  d.obudowa(false)
  for (const g of [d.mech, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka, d.belka, d.trzpienie, d.napinacz, d.gilotyna]) g.visible = false
  d.plyty(false)
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.glowica.rotation.x = kat
}

/**
 * Patyczek czyści wałek dociskowy od lewej do prawej między a i b, wałek się przy tym obraca; klej znika za patyczkiem.
 * Głowica ma być podniesiona, a etykiety wyjęte (d.tasma.g i d.wydruk.g ukryte). Kadr: np. { az: 30, el: 34, d: 24, cel: [2.6, 12, 17] }.
 */
export const czyscWalek = (d: Drukarka, t: number, a: number, b: number) => {
  const x = lerp(-3.4, 10.6 + d.W, k(t, a, b, Easing.bezier(0.45, 0.05, 0.55, 0.95)))
  d.brudnyWalek(x)
  const pr = k(t, a, a + 0.25) * (1 - k(t, b - 0.15, b))
  d.walek.rotation.x += 2.6 * Math.max(0, Math.min(t, b) - a)
  const od = 1.05 + 0.05 * Math.sin(t * 31) * pr + 5 * (1 - k(t, a - 0.32, a, OUT)) + 5 * k(t, b, b + 0.34, IN)
  const [, wy, wz] = d.WALEK
  d.patyczek.visible = t > a - 0.32 && t < b + 0.36
  d.patyczek.position.set(x + 0.22 * Math.sin(t * 22) * pr, wy + od * Math.sin(0.95), wz + od * Math.cos(0.95))
  d.patyczek.rotation.set(-0.6, 0, 0.5) // trzonek w prawo, w górę i do przodu, pod uniesioną głowicą
  return x
}

/** diody po włączeniu zasilania (dt = sekundy od włączenia): STATUS zielony, pozostałe przez 2 s żółte */
export const poWlaczeniu = (dt: number): St[] => (dt < 0.12 ? [null, null, null, null, null] : dt < 2 ? ['g', 'y', 'y', 'y', 'y'] : ['g', null, null, null, null])
/** ekran po włączeniu: logo z nazwą modelu, potem ekran główny */
export const ekranPoWlaczeniu = (d: Drukarka, dt: number) => (dt < 0.35 ? d.pokaz(null, 0) : dt < 2.6 ? d.pokaz({ e: 'logo', p: clamp01((dt - 0.4) / 2), model: d.wersja }) : d.pokaz({ e: 'home', stan: 'idle' }))

/**
 * Włączanie z przytrzymanym przyciskiem. Kadr dzieli się na dwoje: z lewej przełącznik z tyłu drukarki, z prawej panel.
 * wyl = wyłączenie, hold = wciśnięcie przycisków guz (0 PAUSE, 1 FEED, 2 CANCEL), wl = włączenie, pusc = puszczenie.
 * przed = diody (i ekran) przed wyłączeniem. Podział trwa od a do b, potem z prawej połowy robi się cały kadr.
 */
export const startPrzyciskiem = (B: Budowa, q: { a: number; b: number; wyl: number; hold: number; wl: number; pusc: number; guz: number[]; przed?: St[]; krag?: Ujecie['krag'] }) => {
  const { a, b, wyl, hold, wl, pusc, guz, przed = ['g', null, null, null, null] } = q
  const W = ZLACZA.wlacznik
  const X = (t: number) => lerp(0, 960, k(t, a, a + 0.4) * (1 - k(t, b - 0.34, b, IOQ)))
  const kT: Kl[] = [
    { t: a, az: -150, el: 9, d: 32, cel: [W[0], W[1], W[2]], fov: 28 },
    { t: wyl, az: -158, el: 7, d: 22, cel: [W[0], W[1], W[2]], fov: 28 },
    { t: wl, az: -162, el: 6, d: 19, cel: [W[0], W[1], W[2]], fov: 28 },
    { t: b, az: -166, el: 6, d: 21, cel: [W[0], W[1], W[2]], fov: 28 },
  ]
  const kP: Kl[] = [
    { t: a, az: -14, el: 6, d: 66, cel: [-8.6, 24, 24.2], fov: 28 },
    { t: hold, az: -4, el: 5, d: 58, cel: [-8.6, 24, 24.2], fov: 28 },
    { t: b, az: 5, el: 5, d: 59, cel: [-8.6, 24, 24.2], fov: 28 },
  ]
  const gora: Poza = (d, t) => {
    const c = wBok(lot(t, kP), 0.25 * (X(t) / 960))
    const st = t < wyl ? przed : t < wl ? [null, null, null, null, null] : poWlaczeniu(t - wl)
    panel(d, st as St[])
    if (t >= wyl) ekranPoWlaczeniu(d, t - wl)
    for (const i of guz) d.wcisnij(i, trzymaj(t, hold, pusc))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: a, krag: q.krag, poza: gora })
  B.ujecie({
    od: a,
    doo: b,
    sc: (t) => (X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : 'M0 0Z'),
    poza: (d, t) => {
      d.wlacznik(1 - k(t, wyl - 0.03, wyl + 0.03, (x) => x) + k(t, wl - 0.03, wl + 0.03, (x) => x))
      d.zasilanie(1)
      const c = wBok(lot(t, kT), -0.25)
      return { kadr: c, ust: jasno({ klucz: [-18, 34, -46], cienR: 14, cienCel: W }) }
    },
  })
  B.N.push({ od: a, doo: b, el: (t) => <div style={{ position: 'absolute', left: X(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF' }} /> })
  for (const i of guz) B.R.push({ i, od: hold, doo: pusc, poza: gora })
  B.dz('wysun', a + 0.16, 0.5)
  B.dz('przelacznik', wyl, 0.9)
  B.dz('guziki', hold, 0.9)
  B.dz('przelacznik', wl, 1)
  B.dz('prad', wl + 0.1, 0.35)
  return { poza: gora }
}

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
export type Ramka = { i: number; od: number; doo: number; poza?: Poza }
export type Cyfry = { od: number; doo: number; do_: number; poza?: Poza }
/** dowolna nakładka 2D; kadr = kamera sceny na wierzchu (albo sceny z pola poza) */
export type Nakladka = { od: number; doo: number; el: (t: number, kadr: Kadr) => React.ReactNode; poza?: Poza }
export type Koniec = { zgl: number; ad: number; li: number }

export class Budowa {
  U: Ujecie[] = []
  L: Linia[] = []
  A: ZnakP[] = []
  C: Cyfry[] = []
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
  /** ścieżka w menu: kolejne człony dochodzą w swoich chwilach, każdy z kawałkiem białej płytki (ekran, który odlatuje, przechodzi pod nią) */
  sciezka(czl: [string, number][], doo: number, y = 34) {
    // kolejny człon czeka, aż odlatujący ekran zniknie spod płytki
    this.L.push({ od: czl[0][1], doo, y: y - 8, rozm: 50, czl: true, grupy: czl.map(([tx, od], i) => ({ tx: i ? `  ›  ${tx}` : tx, od: od + (i ? 0.14 : 0) })) })
  }
  /** podpis z linią do punktu 3D; dx, dy = gdzie stoi płytka względem punktu (px) */
  podpis(tx: string, p: ZnakP['p'], od: number, doo: number, dx: number, dy: number, o: Partial<ZnakP> = {}) {
    this.A.push({ od, doo, p, tx, dx, dy, ...o })
  }
}

/** kadr świata przeliczony na planszę ekranu (środek [0, Y, 0], szerokość 12 × 1,15): plansza leży na obrazie dokładnie tam, gdzie ekran drukarki */
const naPlansze = (c: Kadr, Y: number): Kadr => {
  const s = (12 * 1.15) / EKR.w
  const O = naPanelu(EKR.x, EKR.y, EKR_Z)
  const G = naPanelu(EKR.x, EKR.y + 1, EKR_Z)
  const ey: V3 = [0, G[1] - O[1], G[2] - O[2]]
  const ez: V3 = [0, -ey[2], ey[1]]
  const ob = (v: V3): V3 => [v[0], v[1] * ey[1] + v[2] * ey[2], v[1] * ez[1] + v[2] * ez[2]]
  const p = (v: V3): V3 => { const l = ob([v[0] - O[0], v[1] - O[1], v[2] - O[2]]); return [l[0] * s, Y + l[1] * s, l[2] * s] }
  return { ...c, poz: p(c.poz), cel: p(c.cel), gora: ob((c.gora ?? [0, 1, 0]) as V3), ...(c.ostrosc ? { ostrosc: p(c.ostrosc as V3) } : {}) }
}
/**
 * Lot przez ekrany menu: każdy ekran nadlatuje z głębi, w chwili tr świeci wybrana pozycja, potem kamera przelatuje przez nią.
 * r = wysokość wybranej pozycji względem środka ekranu (cm, przed skalą). Ekran może się zmieniać w czasie (funkcja).
 */
export type Plansza = { od: number; e: StanEkranu | ((t: number) => StanEkranu); tr?: number; traf?: number | true; r?: number }
export const lotMenu = (B: Budowa, P: Plansza[], doo: number, o: { tlo?: string; krag?: Ujecie['krag']; przed?: number; talia?: { od: number; kon: number } } = {}) => {
  const Y = 60
  const { przed = 0.02 } = o
  // koło otwiera się z ekranu drukarki: pierwsza plansza startuje dokładnie na tym ekranie (napisy się pokrywają) i dopiero potem odlatuje
  const pod = o.krag?.p === B.H.EKR ? B.U[B.U.length - 1] : undefined
  const o1 = P[0].od + 0.85 * (o.krag?.dl ?? 0)
  const o2 = Math.min(o1 + 0.75, Math.max(o1 + 0.3, (P[1]?.od ?? 1e9) + 0.1))
  B.ujecie({
    od: P[0].od - przed,
    krag: o.krag,
    poza: (d, t) => {
      let start: Kadr | null = null
      if (pod && t < o2) {
        start = naPlansze(pod.poza(d, t).kadr, Y)
        d.zeruj()
      }
      tylkoPustka(d)
      P.forEach((s, i) => {
        const nast = i < P.length - 1 ? P[i + 1].od : o.talia ? o.talia.od : 1e9
        if (t < s.od - (i ? 0 : 9) || t > nast + 0.22) return
        const we = i ? k(t, s.od, s.od + 0.34, OUT) : 1
        const wy = k(t, nast - 0.1, nast + 0.22, IN)
        const e0 = typeof s.e === 'function' ? s.e(t) : s.e
        const e = s.tr !== undefined && t >= s.tr && t < s.tr + 0.4 ? ({ ...e0, traf: s.traf } as StanEkranu) : e0
        d.plansza(i % 7, e, [0, Y - (s.r ?? 0) * 1.38 * wy, lerp(-46, 0, we) + 40 * wy], [0, 0.1 * (1 - we), 0], 1.15, (1 - k(wy, 0.1, 0.5)) * k(we, 0, 0.25))
      })
      // karty kroków kalibracji: talia przelatuje przed kamerą i staje na zielonym znaku
      if (o.talia && t > o.talia.od - 0.1) {
        const { od, kon } = o.talia
        const p = lerp(1, 15, k(t, od, kon, Easing.bezier(0.3, 0.05, 0.35, 1)))
        const we = k(t, od - 0.1, od + 0.22, OUT)
        const i0 = Math.max(1, Math.round(p) - 3)
        for (let j = 0; j < 7; j++) {
          const n = i0 + j
          if (n > 15) continue
          const u = n - p
          const a = Math.abs(u)
          const kryc = clamp01(3.3 - a) * k(we, 0, 0.3)
          if (kryc <= 0.003) continue
          // karty biorą plansze, których nie zajmuje odlatujący ekran; inaczej znikałby w jednej klatce
          d.plansza((j + P.length) % 7, n === 15 ? { e: 'koniec' } : { e: 'krok', n }, [u * 15.5 * (1 - 0.06 * a), Y, -9 * Math.min(1, a) - 4 * a + lerp(-40, 0, we)], [0, -0.55 * Math.max(-1, Math.min(1, u)), 0], 1.15, kryc)
        }
      }
      const K: Kl[] = [
        { t: P[0].od, az: 7, el: 1, d: 54, cel: [0, Y, 0], fov: 28, dy: 0.05 },
        { t: lerp(P[0].od, doo, 0.5), az: -4, el: 1, d: 56, cel: [0, Y, 0], fov: 28, dy: 0.05 },
        { t: doo, az: 1, el: 1, d: 53, cel: [0, Y, 0], fov: 28, dy: 0.05 },
      ]
      const c = lot(t, K, { dryf: 0.5 })
      if (start) {
        const q = k(t, o1, o2, IOQ)
        const g0 = start.gora ?? [0, 1, 0]
        const g1 = c.gora ?? [0, 1, 0]
        Object.assign(c, { poz: lerp3(start.poz, c.poz, q), cel: lerp3(start.cel, c.cel, q), fov: lerp(start.fov ?? 28, c.fov ?? 28, q), dy: lerp(start.dy ?? 0, c.dy ?? 0, q), gora: lerp3(g0 as V3, g1 as V3, q) })
      }
      return { kadr: c, ust: jasno({ tlo: o.tlo ?? TLO, podloga: false, klucz: [-14, 30, 44], cienCel: [0, Y, 0], cienR: 34 }) }
    },
  })
  if (o.talia) {
    for (let i = 0; i < 6; i++) B.dz('klik', o.talia.od + 0.2 + i * 0.2, 0.22)
    B.dz('klik', o.talia.kon - 0.04, 0.8)
  }
  for (const p of P) {
    if (p !== P[0]) B.dz('wysun', p.od + 0.1, 0.4)
    if (p.tr !== undefined) B.dz('dotyk', p.tr, 0.9)
  }
}
/** wysokości pozycji na ekranach (cm od środka ekranu, do pola r): wiersz listy, opcja wyboru, przyciski − i + */
/** pozycja r dla dowolnego wiersza ekranu (piksel v od góry, ekran 480 × 847) */
export const R_EK = (v: number) => 10.27 * (0.5 - v / EK_H)
export const R_LISTA = (i: number) => 10.27 * (0.5 - Y_LISTA(i) / EK_H)
export const R_WYBOR = (i: number) => 10.27 * (0.5 - Y_WYBOR(i) / EK_H)

/** Ostatnia scena: drukarka z lewej drukuje etykietę z adresem, z prawej plansza serwisu. Otwiera się kołem z punktu p (w kadrze sceny pod spodem). */
export const scenaKoncowa = (B: Budowa, q: Koniec & { p: V3; dl?: number; F?: number; przes?: V3; diody?: St[]; ekran?: StanEkranu; druk?: Rodzaj; reszta?: (d: Drukarka, t: number) => void }) => {
  const { zgl, ad, li } = q
  const { W } = B.H
  // F oddala kamerę (ZT620 jest szersza), przes przesuwa cel, żeby drukarka stała obok napisu i go nie zasłaniała
  const F = q.F ?? (B.H.z620 ? 1.3 : 1.17)
  const [px, py, pz] = q.przes ?? (B.H.z620 ? [-5.6, 6, 0] : [-3.4, 5, 0])
  const kZ: Kl[] = [
    { t: zgl - 0.14, az: -2, el: 6, d: 76 * F, cel: [-4 + W / 2, 15, 6], fov: 27 },
    { t: ad + 0.05, az: -19, el: 8, d: 140 * F, cel: [-19.4 + W / 2 + px, 18.0 + py, -8.5 + pz], fov: 27 },
    { t: li + 0.9, az: -21, el: 8, d: 140 * F, cel: [-19.6 + W / 2 + px, 18.0 + py, -9.4 + pz], fov: 27 },
  ]
  const kon = B.dane.koniec
  B.ujecie({
    od: zgl - 0.12,
    krag: { p: q.p, dl: q.dl ?? 0.44 },
    poza: (d, t) => {
      panel(d, q.diody ?? ['g', null, null, null, null])
      d.pokaz(q.ekran ?? { e: 'home', stan: 'idle' })
      const p = bieg(t, ad - 0.1, ad + 0.95, 13.5)
      d.etykiety({ posuw: p, wystaje: -0.15 + Math.min(p, 13.4), druk: q.druk ?? 'adres', ugiecie: 0.62 })
      q.reszta?.(d, t)
      return { kadr: lot(t, kZ, { dryf: 1 - k(t, kon - 5.5, kon - 4.1) }), ust: jasno({ klucz: LEWE }) }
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

/** cyfry pod kolejnymi diodami: 1, 2, 3… i na końcu duża */
const Licz: React.FC<{ z: Cyfry; t: number; kadr: Kadr; H: Sprzet }> = ({ z, t, kadr, H }) => (
  <>
    {Array.from({ length: z.do_ + 1 }, (_, i) => {
      const a = z.od + i * 0.09
      const ost = i === z.do_
      const [lx, ly, lz] = H.LED(i)
      const [x, y] = naEkran(kadr, [lx, ly - 0.73, lz])
      const we = k(t, a, a + 0.22, SPR)
      return (
        <div key={i} style={{ position: 'absolute', left: x, top: y, transformOrigin: '50% 0', transform: `translate(-50%,0) scale(${we})`, opacity: clamp01(we * 3) * (1 - k(t, z.doo - 0.14, z.doo)) * (ost ? 1 : 0.72), fontSize: ost ? 128 : 76, fontWeight: 750, lineHeight: 1, color: '#FFFFFF' }}>
          {i + 1}
        </div>
      )
    })}
  </>
)

/** ramka wokół przycisku: wypełnia się przez czas przytrzymania */
const Obrys: React.FC<{ z: Ramka; t: number; kadr: Kadr; H: Sprzet }> = ({ z: { i, od, doo }, t, kadr, H }) => {
  const [gx, gy, gz] = H.GUZ(i)
  const [cx, cy] = naEkran(kadr, [gx, gy, gz])
  const [x2] = naEkran(kadr, [gx + H.pol(i)[0], gy, gz])
  const [, y2] = naEkran(kadr, [gx, gy + H.pol(i)[1], gz])
  const sk = lerp(1.22, 1, k(t, od - 0.1, od + 0.16, OUT)) * (1 + 0.1 * k(t, doo, doo + 0.26, OUT))
  const a = Math.abs(x2 - cx) * sk
  const b = Math.abs(y2 - cy) * sk
  const r = b * 0.42
  const u = clamp01((t - od) / (doo - od))
  const dr = `M${cx} ${cy - b}H${cx + a - r}A${r} ${r} 0 0 1 ${cx + a} ${cy - b + r}V${cy + b - r}A${r} ${r} 0 0 1 ${cx + a - r} ${cy + b}H${cx - a + r}A${r} ${r} 0 0 1 ${cx - a} ${cy + b - r}V${cy - b + r}A${r} ${r} 0 0 1 ${cx - a + r} ${cy - b}Z`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od - 0.1, od + 0.02) * (1 - k(t, doo + 0.08, doo + 0.28)) }}>
      <path d={dr} fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={12} />
      <path d={dr} pathLength={1} fill="none" stroke={ZOLTE} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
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
export const utworzFilm = (wersja: Wersja, film: (B: Budowa) => Koniec): React.FC<Zt231Props> => {
  const H = sprzet(wersja)
  return ({ dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
    const frame = useCurrentFrame()
    const { fps, width: w, height: h } = useVideoConfig()
    const plan = useZasoby(wersja, true)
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
        {B.C.filter((z) => t >= z.od && t <= z.doo).map((z) => {
          const c = kadrZ(z.poza, z.od, z.doo)
          return c && <Licz key={`c${z.od}`} z={z} t={t} kadr={c} H={H} />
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
