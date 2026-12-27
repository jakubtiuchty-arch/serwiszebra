import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { zaokr } from '../zt231/model'
import { GILZA_T, ROLKA_R, naKole, osRolki, stycznaDo, torTasmy, type Tor } from './etykiety'
import { SKOK, SZER, SZER_T, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { DRUK, monitorOkien, warstwa, type Ekran } from './okna'
import type { Odm, P2 } from './odm'
import { Grupy, ZIEL, ZOLTE, bl, blyskG, bry, czyscGlowice, haslo, kl, led, nazwaNaStart, nawlekanie, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'
import { WN } from './wnetrze'
import { Minuta, bezKlapy, blask, drukOd, drukPotem, naOdwrot, pktRysy, rysa, samBlat, samaGlowica, wokol } from './zblizenie'

// Etykiety wychodzą z drukarki całkiem puste (GK420d, GK420t, GC420d, GC420t). Dioda świeci na zielono, drukarka nie zgłasza błędu.
// Motyw: biała etykieta, na której w końcu coś się pojawia. „d”: ciepło głowicy ciemni samą etykietę, paznokieć zostawia czarną rysę;
// „t”: czarna farba przechodzi z taśmy na etykietę, paznokieć odbija ją na kartce. Na końcu na etykiecie jest wydruk testowy.
// Sceny 1, 8, 9 i 10 są wspólne, od 2 do 7 to dwie różne historie.

const Y = 0.3 // wysokość rzeczy leżących na blacie
const CZERN = '#101417'
const ROWEK = '#D3D8DA' // paznokieć bez śladu: tylko wgłębienie
const FARBA = '#0E0F12' // matowa strona taśmy barwiącej z farbą
const GRZBIET = '#4A5058' // druga strona taśmy
const skoki = (t: number, A: number[], dl = 0.46) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)

/** jedna etykieta na podkładzie leżąca na blacie, środek w x */
const naBlacie = (d: DrukarkaFilm, i: number, x: number, z = 0) => d.tasmy[i].ustaw(-SKOK / 2 - 0.2, SKOK / 2 + 0.2, (s) => [s + z, Y], x - SZER / 2, SKOK / 2, 'puste')

// ───────────────────────── rolka założona odwrotnie („d”) ─────────────────────────

/** ta sama rolka obrócona tyłem do przodu: taśma schodzi z niej od spodu, więc na pulpicie leży podkładem do góry */
const ODWR = (() => {
  type Q = { P: P2[]; S: number[]; sA: number; Lc: number; th: number; C: P2; s0: number }
  const pam = new Map<Odm, Q>()
  return (T: Tor, odm: Odm): Q => {
    const jest = pam.get(odm)
    if (jest) return jest
    const b = bry(odm)
    const C = osRolki(b)
    // przednia krawędź wanny na rolkę: tam taśma schodząca od spodu rolki wchodzi na pulpit
    const w = WN[odm].wanna
    const zr = w.o[0] - Math.sqrt(Math.max(0, w.r ** 2 - (w.o[1] - b.S(w.o[0] - w.r)) ** 2)) - 1.5
    const R = ROLKA_R[odm]
    const N = WN[odm]
    // GC: garb pulpitu z wypustkami (0,85 mm); taśma kładzie się na nim zaraz za krawędzią, ponad milimetr nad blachą
    const rog: P2 = 'rog' in N ? [b.Z(N.rog[0]), N.rog[1] / 10 + 0.06] : [b.Z(zr), b.S(zr) / 10 + 0.14]
    const zA = 'rog' in N ? rog[0] + 0.8 : 6.6
    let sA = -T.L
    while (T.p(sA)[0] < zA) sA += 0.02
    const a = T.p(sA)
    const th = [1, -1].map((zn) => stycznaDo(C, R, rog, zn)).sort((x, y) => Math.sin(x) - Math.sin(y))[0]
    const P = zaokr([[...naKole(C, R, th)], [rog[0], rog[1], 'rog' in N ? 0.5 : 0.8], [...a]] as [number, number, number?][], 14) as P2[]
    const S = [0]
    for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    const Lc = S[S.length - 1]
    const q: Q = { P, S, sA, Lc, th, C, s0: sA - Lc }
    pam.set(odm, q)
    return q
  }
})()
const torOdwr = (odm: Odm) => (s: number, T: Tor): P2 => {
  const { P, S, sA, th, C, s0 } = ODWR(T, odm)
  if (s >= sA) return T.p(s)
  if (s <= s0) return naKole(C, ROLKA_R[odm], th + (s - s0) / ROLKA_R[odm])
  let i = 1
  while (i < S.length - 1 && S[i] < s - s0) i++
  const f = (s - s0 - S[i - 1]) / (S[i] - S[i - 1] || 1)
  return [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]
}
/** etykiety z rolki założonej odwrotnie; kon = ile taśmy wystaje z drukarki, faza = miejsce przerwy między etykietami */
const odwrotnie = (d: DrukarkaFilm, kon: number, faza: number) => {
  d.etykiety({ posuw: faza + kon, wystaje: kon, druk: 'puste', tor: torOdwr(d.odm) })
  naOdwrot(d.tasma)
  naOdwrot(d.wydruk)
}
/** rolka w powietrzu: obrót ob (1 = odwrotnie, 0 = dobrze), przesunięcie v; koniec taśmy zwisa 2,6 cm */
const wPowietrzu = (d: DrukarkaFilm, ob: number, v: V3, faza: number) => {
  d.etykiety(null)
  const T = d.tor
  const kon = -T.L + 2.6
  d.etykiety({ posuw: faza + kon, wystaje: kon, druk: 'puste' })
  const { th, C } = ODWR(T, d.odm)
  const [z, y] = T.p(-T.L)
  let fi = Math.PI - Math.atan2(y - C[1], z - C[0]) - th
  while (fi > Math.PI) fi -= 2 * Math.PI
  const piw: V3 = [0, C[1], C[0]]
  const o = { rx: fi * ob, ry: Math.PI * ob, v }
  for (const g of [d.tasma.g, d.wydruk.g]) wokol(g, piw, o)
  d.rolka.position.set(v[0], C[1] + v[1], C[0] + v[2])
  d.rolka.rotation.set(o.rx, o.ry, 0)
}

// ───────────────────────── taśma barwiąca z bliska („t”) ─────────────────────────

/** kształt taśmy przy głowicy: z tyłu schodzi z góry, pod linią grzejną leży na etykiecie, zaraz za nią idzie w górę */
const WYGIETA = (() => {
  const P = zaokr([[-9.5, 7.6], [-1.7, 0.42, 1.2], [0.42, 0, 0.35], [1.9, 9.6]], 10) as P2[]
  const S = [0]
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  const L = S[S.length - 1]
  return Array.from({ length: 61 }, (_, j): P2 => {
    const s = (j / 60) * L
    let i = 1
    while (i < S.length - 1 && S[i] < s) i++
    const f = (s - S[i - 1]) / (S[i] - S[i - 1])
    return [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]
  })
})()
/**
 * Pas taśmy barwiącej: strona z farbą (czarna, matowa) i grzbiet (szary). y = wysokość pod linią grzejną, wyg = 0 płaska … 1 wygięta przy głowicy,
 * obr = obrót wokół osi taśmy (0 = farbą do góry, π = farbą do etykiety).
 */
const pasTasmy = (d: DrukarkaFilm, y: number, wyg: number, obr: number) => {
  const zn = obr > Math.PI / 2 ? -1 : 1
  const pts = (h: number): P2[] => {
    const Q = WYGIETA.map(([z, q], j): P2 => [lerp(-8 + (16 * j) / 60, z, wyg), y + zn * wyg * q])
    return Q.map(([z, q], j) => {
      const [a, b] = [Q[Math.max(0, j - 1)], Q[Math.min(Q.length - 1, j + 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [z - (h * (b[1] - a[1])) / l, q + (h * (b[0] - a[0])) / l]
    })
  }
  const piw: V3 = [0, y, 0]
  wokol(d.dod.wstega(0, pts(0.022), -SZER_T / 2, SZER_T, FARBA), piw, { rz: obr })
  wokol(d.dod.wstega(1, pts(-0.022), -SZER_T / 2, SZER_T, GRZBIET), piw, { rz: obr })
}

// ───────────────────────── sceny 2–7: GK420d i GC420d ─────────────────────────

const termiczna = (B: Budowa) => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8] = [2, 3, 4, 5, 6, 7, 8].map((n) => B.S(n))

  // ═════ 2. Drukarka bez klapy: głowica grzeje, etykieta sama ciemnieje ═════
  const grz = T(2, 'grzeje')
  const cie = T(2, 'ciemnieje')
  const ter = T(2, 'termicznych')
  const V2 = 2.3
  const R0 = s2 + 0.2
  const DR = grz + 0.25 // od tej chwili za głowicą zostaje druk
  const k2: Kl[] = [
    kl(s2, K.wylot, { az: -34, el: 30, d: 44, cel: [0, 8.6, 6.4] }),
    kl(grz, K.wylot, { az: -26, el: 22, d: 28, cel: [0, 8.2, 10] }),
    kl(cie + 0.3, K.wylot, { az: -18, el: 27, d: 25, cel: [0, 7.8, 11] }),
    kl(s3 + 0.1, K.wylot, { az: -10, el: 36, d: 27, cel: [0, 6.9, 12] }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: pktTasmy(H, 4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      bezKlapy(d)
      const p = bieg(t, R0, s3 + 0.5, V2)
      const P = 3 * SKOK - 1.709 + p - bieg(DR, R0, s3 + 0.5, V2)
      drukOd(d, 3 * SKOK, { posuw: P, wystaje: Math.min(11.5, 0.6 + p), druk: 'druk' })
      const zar = k(t, grz - 0.1, grz + 0.25) * (0.86 + 0.14 * Math.sin(t * 11))
      d.zar(0.7 * zar)
      const dr = k(t, DR + 0.1, cie + 0.3) // gdy widać już druk, blask cofa się pod głowicę
      blask(d, [0, H.WALEK[1] + 0.04, H.WALEK[2] + lerp(0.95, 0.7, dr)], zar * lerp(1, 0.45, dr), lerp(3.8, 2, dr), 0.08)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('głowica', [2.4, H.WALEK[1] + 0.9, H.WALEK[2] - 0.4], T(2, 'drukarka'), grz - 0.12, H.gk ? 330 : 450, H.gk ? -190 : -100) // GC420d: głowica wyżej w kadrze, podpis w bok od napisu
  B.napis('druk ciepłem, bez farby', T(2, 'nie') - 0.05, T(2, 'a') - 0.15)
  B.napis('etykieta sama ciemnieje', T(2, 'a') - 0.02, T(2, 'potrzebuje') - 0.12)
  B.napis('potrzebne etykiety termiczne', T(2, 'potrzebuje') - 0.02, s3 - 0.08)
  B.dz('druk', R0, 0.4, { dl: s3 - R0 })
  B.dz('prad', grz + 0.1, 0.45)
  void ter

  // ═════ 3 i 4. Etykieta na blacie: rysa paznokciem, obok etykieta bez śladu ═════
  const szy = T(3, 'szybko')
  const zar = T(3, 'zarysuj')
  const paz = T(3, 'paznokciem')
  const cza = T(4, 'czarny')
  const nie = T(4, 'nie')
  const zal = T(4, 'załóż')
  const X2 = 17
  const O1: V3 = [0, Y + 0.012, 0]
  const O2: V3 = [X2, Y + 0.012, 0]
  const k3: Kl[] = [
    { t: s3, az: -24, el: 46, d: 27, cel: [0, 0, 0.2], fov: 28 },
    { t: szy, az: -14, el: 56, d: 21, cel: [0, 0.2, -0.2], fov: 28 },
    { t: paz + 0.1, az: -6, el: 62, d: 18.5, cel: [0, 0.2, -0.3], fov: 28 },
    { t: cza + 0.2, az: -2, el: 60, d: 21, cel: [0, 0.2, -0.6], fov: 28 },
    { t: nie - 0.15, az: 2, el: 58, d: 22, cel: [0.4, 0.2, -0.6], fov: 28 },
    { t: nie + 0.45, az: 6, el: 56, d: 23, cel: [X2, 0.2, -0.6], fov: 28 },
    { t: s5 + 0.1, az: 10, el: 52, d: 25, cel: [X2, 0.2, -0.6], fov: 28 },
  ]
  const R = [zar - 0.02, zar + 0.46]
  const Rb = [nie + 0.3, nie + 0.66]
  const WY = zal + 0.05
  const Rc = [T(4, 'termiczne') + 0.1, T(4, 'termiczne') + 0.46]
  B.ujecie({
    od: s3,
    krag: { p: pktTasmy(H, 6), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3, { dryf: 0.5 })
      samBlat(d)
      naBlacie(d, 0, 0)
      rysa(d, 0, O1, k(t, R[0], R[1], IOQ), CZERN)
      // druga etykieta nie jest termiczna; potem odjeżdża, a na jej miejsce wsuwa się termiczna
      const w = k(t, WY, WY + 0.42, IN)
      const n = 1 - k(t, WY + 0.22, WY + 0.72, OUT)
      if (w < 1 && t > cza) {
        naBlacie(d, 1, X2)
        d.tasmy[1].g.position.set(26 * w, 0, 0)
        rysa(d, 1, [O2[0] + 26 * w, O2[1], 0], k(t, Rb[0], Rb[1], IOQ), ROWEK)
      }
      if (t > WY + 0.2) {
        naBlacie(d, 2, X2)
        d.tasmy[2].g.position.set(0, 0, 20 * n)
        rysa(d, 2, O2, k(t, Rc[0], Rc[1], IOQ), CZERN)
      }
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('test paznokciem', T(3, 'test') - 0.05, szy - 0.1)
  B.napis('zarysuj szybko i mocno', szy - 0.02, s4 - 0.06)
  B.podpis('czarny ślad: etykieta dobra', pktRysy(O1, 0.66), cza - 0.05, nie - 0.2, 60, 300, { tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('brak śladu', pktRysy(O2, 0.66), T(4, 'śladu') - 0.02, WY - 0.12, 60, 300, { tlo: CZERW, kol: '#FFFFFF' })
  B.napis('załóż etykiety termiczne', zal - 0.02, s5 - 0.08)
  B.dz('marszcz', R[0] + 0.1, 0.9)
  B.dz('klik', cza, 0.7)
  B.dz('szum', nie, 0.35)
  B.dz('marszcz', Rb[0] + 0.08, 0.7)
  B.dz('wysun', WY + 0.1, 0.6)
  B.dz('nasun', WY + 0.6, 0.6)
  B.dz('marszcz', Rc[0] + 0.08, 0.7)

  // ═════ 5. Wydruk dalej pusty: okrągłe okno pokazuje rolkę odwrotnie, potem klapa w górę ═════
  const wyd = T(5, 'wydruk')
  const rol = T(5, 'rolka')
  const otw = T(5, 'otwórz')
  const FAZA = 1.6
  const k5: Kl[] = [
    kl(s5, K.wylot, { az: -24, el: 30, dm: 0.8, cel: [0, 5.2, H.WYL[2] + 2] }),
    kl(T(5, 'pusty'), K.wylot, { az: -28, el: 27, dm: 0.96, cel: [0, 6, H.WYL[2]] }),
    kl(rol + 0.1, K.calosc, { az: -36, el: 33, dm: 0.82, cel: [0, 7.6, 0.6] }),
    kl(otw - 0.05, K.calosc, { az: -37, el: 34, dm: 0.79, cel: [0, 7.8, 0] }),
    kl(otw + 0.85, K.otwarta, { az: -36, el: 36, dm: 0.94, cel: [0, 11.6, 0] }),
    kl(s6 + 0.1, K.otwarta, { az: -34, el: 38, dm: 0.84, cel: [0, 10.6, 1.4] }),
  ]
  const kon5 = (t: number) => Math.min(11.5, 6.4 + skoki(t, [s5 + 0.15, wyd - 0.05]))
  const p5 = (klapa: boolean) => (d: DrukarkaFilm, t: number) => {
    const c = lot(t, k5)
    led(d, t < otw + 0.1 ? 'g' : 'r', t < otw + 0.1 ? 1 : bl(t))
    if (klapa) otworzKlape(d, t, otw + 0.05, otw + 0.85)
    else d.klapa.visible = false // bez głowicy: liczy się tylko to, jak leży rolka
    odwrotnie(d, kon5(t), FAZA + 6.4 + skoki(t, [s5 + 0.15, wyd - 0.05]) - kon5(t))
    return { kadr: c, ust: swiatlo(c) }
  }
  B.ujecie({ od: s5, krag: { p: O2, dl: 0.36 }, poza: p5(true) })
  const okno = (t: number): [number, number, number] => {
    const [x, y] = naEkran(lot(t, k5), [0, 8.6, 1.4])
    return [x, y, 330 * k(t, rol - 0.05, rol + 0.4, OUT) * (1 - k(t, otw - 0.24, otw + 0.02, IN))]
  }
  B.ujecie({
    od: rol - 0.05,
    doo: otw + 0.03,
    poza: p5(false),
    sc: (t) => {
      const [x, y, r] = okno(t)
      return r < 1 ? 'M0 0Z' : `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`
    },
  })
  B.N.push({ od: rol - 0.05, doo: otw + 0.03, el: (t) => { const [x, y, r] = okno(t); return r < 1 ? null : <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><circle cx={x} cy={y} r={r} fill="none" stroke="#FFFFFF" strokeWidth={12} /></svg> } })
  B.napis('ślad jest, wydruk pusty', T(5, 'ślad') - 0.02, rol - 0.12)
  B.napis('rolka może leżeć odwrotnie', rol - 0.02, otw - 0.1)
  B.napis('otwórz pokrywę', otw - 0.02, s6 - 0.08)
  B.dz('druk', s5 + 0.15, 0.4, { dl: 0.44 })
  B.dz('druk', wyd - 0.05, 0.4, { dl: 0.44 })
  B.dz('szum', rol, 0.4)
  B.dz('klik', otw, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)

  // ═════ 6. Podkład na wierzchu; rolka w górę, obrót, z powrotem stroną do druku do głowicy ═════
  const obr = T(6, 'obróć')
  const zak = T(6, 'załóż')
  // GC420d: pokrywa z głowicą sięga wyżej w kadrze, więc drukarka jest odrobinę dalej i niżej, pod napisem
  const [WYZ, NIZ] = H.gk ? [1, 0] : [1.07, 1]
  const k6: Kl[] = [
    kl(s6, K.pulpit, { az: -30, el: 46, dm: 0.92, cel: [0, 8.4, 4] }),
    kl(T(6, 'górze'), K.pulpit, { az: -24, el: 42, dm: 0.82, cel: [0, 8.2, 5] }),
    kl(T(6, 'od') + 0.3, K.otwarta, { az: -28, el: 20, dm: 0.94 * WYZ, cel: [0, 18.6 + 1.9 * NIZ, -1] }),
    kl(obr + 0.9, K.otwarta, { az: -26, el: 21, dm: 0.92 * WYZ, cel: [0, 18.4 + 1.9 * NIZ, 0] }),
    kl(zak + 0.6, K.otwarta, { az: -24, el: 32, dm: 0.74, cel: [0, 13.4, 2] }),
    kl(s7 + 0.1, K.otwarta, { az: -20, el: 38, dm: 0.6, cel: [0, 11.6, 3.4] }),
  ]
  const A6 = obr - 0.32 // koniec taśmy cofa się na rolkę
  const UN = obr - 0.02
  const SI = zak + 0.42 // rolka siada
  const KO = [SI + 0.06, s7 - 0.12]
  const wGorze = (t: number) => k(t, UN, UN + 0.52, IOQ) * (1 - k(t, SI - 0.5, SI, IOQ))
  B.ujecie({
    od: s6,
    krag: { p: [0, 8.2, 5], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      led(d, 'r', bl(t))
      const T0 = d.tor
      const s0 = ODWR(T0, d.odm).s0
      const roz = k(t, UN - 0.35, UN + 0.02, IOQ) * (1 - k(t, SI + 0.02, SI + 0.3, IOQ))
      if (t < UN) {
        const kon = lerp(0.9, s0 + 2.6, k(t, A6, UN, IOQ))
        odwrotnie(d, kon, FAZA)
      } else if (t < SI) {
        const g = wGorze(t)
        wPowietrzu(d, 1 - k(t, UN + 0.26, SI - 0.3, IO), [0, 14.5 * g, 6.5 * g], FAZA)
        d.cienRolki(1 - k(g, 0.02, 0.5, (q) => q))
      } else {
        const kon = lerp(-T0.L + 2.6, 0.9, k(t, KO[0], KO[1], IOQ))
        d.etykiety({ posuw: FAZA + kon, wystaje: kon, druk: 'puste' })
      }
      d.prowadnice(SZER / 2 + 0.03 + 2.1 * roz)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const wierzch = pktTasmy(H, -3.4, 2.6, 0.01)
  B.podpis('podkład na wierzchu', wierzch, T(6, 'strona') - 0.05, T(6, 'od') - 0.1, 250, -270, { tlo: CZERW, kol: '#FFFFFF' })
  B.podpis('głowica', [3.4, H.GLOW[1], H.GLOW[2]], T(6, 'głowicy') - 0.1, obr - 0.1, 400, 70)
  B.napis('strona do druku od strony głowicy', T(6, 'od') - 0.04, obr - 0.12)
  B.napis('obróć rolkę', obr - 0.02, zak - 0.08)
  B.podpis('strona do druku', pktTasmy(H, -4.4, 2.2, 0.01), T(6, 'nowa') + 0.12, s7 - 0.04, 330, -210, { tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('dotyk', T(6, 'strona'), 0.5)
  B.dz('wysun', A6 + 0.05, 0.6)
  B.dz('szum', UN + 0.2, 0.5)
  B.dz('kaseta', SI, 0.8)
  B.dz('wysun', KO[0] + 0.1, 0.6)

  // ═════ 7. Patyczek na głowicy od środka na zewnątrz, minuta przerwy ═════
  const pat = T(7, 'patyczkiem')
  const odc = T(7, 'odczekaj')
  const A7 = pat - 0.15
  const M7 = T(7, 'środka') + 0.12
  const B7 = odc - 0.08
  const k7: Kl[] = [
    kl(s7, K.glowica, { az: -24, el: 14, dm: 1.16 }),
    kl(A7, K.glowica, { az: -14, el: 8, dm: 0.96 }),
    kl(M7, K.glowica, { az: -8, el: 6, dm: 0.9 }),
    kl(B7, K.glowica, { az: -16, el: 7, dm: 0.92 }),
    kl(s8 + 0.1, K.glowica, { az: -20, el: 9, dm: 1.02 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.otworz(1)
      d.etykiety({ posuw: 0.2, wystaje: 0.9, druk: 'puste' })
      czyscGlowice(d, H, t, A7, M7, B7)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  czyszczenie(B, 7, A7, M7, B7, odc, s8)
}

/** napisy i dźwięki czyszczenia głowicy z minutą przerwy */
export const czyszczenie = (B: Budowa, n: number, a: number, m: number, b: number, odc: number, kon: number) => {
  B.napis('patyczek z alkoholem', a - 0.1, B.T(n, 'od') - 0.1)
  B.napis('od środka na zewnątrz', B.T(n, 'od') - 0.04, odc - 0.1)
  B.napis('odczekaj minutę', odc - 0.02, kon - 0.08)
  B.N.push({ od: odc + 0.1, doo: kon + 0.02, el: (t) => <Minuta t={t} od={odc + 0.1} a={odc + 0.2} b={kon - 0.12} doo={kon + 0.02} x={1480} y={760} r={140} /> })
  B.dz('dotyk', a, 0.5)
  B.dz('nasun', a + 0.4, 0.4)
  B.dz('nasun', m + 0.4, 0.4)
  B.dz('szum', b + 0.1, 0.3)
  B.dz('licznik', odc + 0.3, 0.4)
}

// ───────────────────────── sceny 2–7: GK420t i GC420t ─────────────────────────

const zTasma = (B: Budowa) => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8] = [2, 3, 4, 5, 6, 7, 8].map((n) => B.S(n))
  const TB = torTasmy(bry(H.odm), 1.95, GILZA_T + 0.14)
  /** punkt taśmy barwiącej przy zamkniętym wózku: s = cm od rolki */
  const naKalce = (s: number, x: number): V3 => { const [z, y] = TB.p(s); return H.naWozku([x, y, z], 0) }

  // ═════ 2. Drukarka bez klapy: taśma barwiąca idzie pod głowicą i zostawia farbę na etykiecie ═════
  const tas = T(2, 'taśmy')
  const far = T(2, 'farba')
  const eti = T(2, 'etykietę')
  const V2 = 2.5
  const R0 = s2 + 0.2
  const DR = far + 0.02
  const k2: Kl[] = [
    kl(s2, K.calosc, { az: -36, el: 24, d: 54, cel: [0, 9.6, 4] }),
    kl(tas + 0.2, K.calosc, { az: -30, el: 21, d: 42, cel: [0, 10.4, 6] }),
    kl(far, K.wylot, { az: -24, el: 23, d: 33, cel: [0, 8, 10.6] }),
    kl(s3 + 0.1, K.wylot, { az: -16, el: 30, d: 29, cel: [0, 6.2, 12.4] }),
  ]
  B.ujecie({
    od: s2,
    krag: { p: pktTasmy(H, 4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      bezKlapy(d)
      const p = bieg(t, R0, s3 + 0.5, V2)
      const P = 3 * SKOK - 1.754 + p - bieg(DR, R0, s3 + 0.5, V2)
      d.barwiaca({ posuw: P })
      drukOd(d, 3 * SKOK, { posuw: P, wystaje: Math.min(11.5, 0.6 + p), druk: 'druk' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('taśma barwiąca', naKalce(TB.druk + 3.6, 3), tas - 0.05, far - 0.12, H.gk ? 420 : 250, H.gk ? -170 : -230)
  B.napis('farba przechodzi na etykietę', far - 0.03, s3 - 0.08)
  B.dz('druk', R0, 0.4, { dl: s3 - R0 })
  B.dz('dotyk', tas, 0.6)
  void eti

  // ═════ 3. Klapa w górę: taśma się skończyła; nowa rolka na trzpień podający, pusta gilza na odbiorczy ═════
  const otw = T(3, 'otwórz')
  const sko = T(3, 'skończyła')
  const now = T(3, 'nowa')
  // GK420t: nowa rolka na dół, pusta gilza na górę; GC420t odwrotnie (TRZP.dol = zawsze trzpień podający)
  const GORNY = !H.gk
  const dol = T(3, GORNY ? 'górę' : 'dół') // nowa rolka
  const gor = T(3, GORNY ? 'dół' : 'górę') // pusta gilza
  const ZM = now - 0.42
  const kT: Kl = kl(now, K.tasma, { az: -28, el: 11, dm: 1.02 })
  const k3: Kl[] = [
    kl(s3, K.calosc, { az: -26, el: 18, dm: 1.0 }),
    kl(otw + 0.1, K.calosc, { az: -30, el: 19, dm: 0.98 }),
    kl(otw + 0.95, K.otwarta, { az: -34, el: 18, dm: 0.8, cel: [0, 18.6, -3] }),
    { ...kT, t: ZM + 0.2 },
    kl(dol + 0.1, K.tasma, { az: -26, el: 10, dm: 0.98 }),
    kl(gor + 0.1, K.tasma, { az: -30, el: 9, dm: 0.92, cel: [0, 25.4, -7.4] }),
    kl(s4 + 0.1, K.tasma, { az: -34, el: 7, dm: 0.86, cel: [0, 25.6, -6.6] }),
  ]
  B.ujecie({
    od: s3,
    krag: { p: pktTasmy(H, 5), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      led(d, t < otw + 0.1 ? 'g' : 'r', t < otw + 0.1 ? 1 : bl(t))
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      // koniec taśmy schodzi z gilzy podającej i nawija się na odbiorczą
      const o = lerp(-0.6, TB.L + 1.5, k(t, T(3, 'taśma') - 0.05, sko + 0.3, IO))
      d.barwiaca({ rz: GILZA_T, rn: 1.92, od: o, posuw: o, folia: o < TB.L + 1.2 })
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const N = nawlekanie({ rol: dol + 0.06, gil: gor + 0.02, pas: gor + 0.08, gora: s4 - 0.24, n1: s4 - 0.3, n2: s4 })
  B.ujecie({
    od: ZM,
    krag: { p: H.TRZP.dol, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.otworz(1)
      led(d, 'r', bl(t))
      N(d, t)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('otwórz pokrywę', otw - 0.05, T(3, 'taśma') - 0.12)
  B.napis('koniec taśmy barwiącej', T(3, 'taśma') - 0.02, now - 0.12)
  B.podpis(GORNY ? 'nowa rolka na górę' : 'nowa rolka na dół', [3.2, H.TRZP.dol[1], H.TRZP.dol[2] + 1.9], dol - 0.16, T(3, 'pusta') + 0.3, 380, GORNY ? -190 : 190)
  B.podpis(GORNY ? 'pusta gilza na dół' : 'pusta gilza na górę', [5.56, H.TRZP.gora[1] + 0.2, H.TRZP.gora[2] + 0.95], gor - 0.16, s4 - 0.06, GORNY ? 210 : 400, GORNY ? 270 : -200)
  B.dz('klik', otw, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)
  B.dz('wysun', T(3, 'taśma') + 0.1, 0.5)
  B.dz('szum', ZM + 0.1, 0.4)
  B.dz('kaseta', dol + 0.06, 0.8)
  B.dz('klik', gor + 0.02, 0.9)
  B.dz('nasun', gor + 0.4, 0.5)

  // ═════ 4. Sama głowica, taśma i etykieta: farba po złej stronie, obrót taśmy, na etykiecie zostaje druk ═════
  const lez = T(4, 'leżeć')
  const odw = T(4, 'odwrotnie')
  const f4 = T(4, 'farba')
  const dot = T(4, 'dotykać')
  const et4 = T(4, 'etykiety')
  const RO = [lez - 0.2, odw + 0.12] // warstwy rozsuwają się
  const OB = [f4 + 0.02, dot + 0.12] // taśma obraca się farbą w dół
  const ZS = [dot + 0.12, et4 + 0.12] // i schodzi się z etykietą
  const k4: Kl[] = [
    { t: s4, az: -40, el: 20, d: 40, cel: [0, 3, 2], fov: 28 },
    { t: lez - 0.3, az: -34, el: 17, d: 38, cel: [0, 3.4, 2], fov: 28 },
    { t: odw + 0.1, az: -30, el: 13, d: 48, cel: [0, 8, 1], fov: 28 },
    { t: OB[1], az: -26, el: 12, d: 48, cel: [0, 8, 1], fov: 28 },
    { t: ZS[1] + 0.2, az: -24, el: 22, d: 38, cel: [0, 3, 2.6], fov: 28 },
    { t: s5 + 0.1, az: -14, el: 34, d: 33, cel: [0, 1.2, 4.6], fov: 28 },
  ]
  const e4 = (t: number) => k(t, RO[0], RO[1], IOQ) * (1 - k(t, ZS[0], ZS[1], IOQ))
  const V4 = 4.4
  B.ujecie({
    od: s4,
    krag: { p: H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4, { dryf: 0.6 })
      samBlat(d)
      const e = e4(t)
      const P = 12 + bieg(t, s4 + 0.1, RO[0] - 0.05, V4) + bieg(t, ZS[1] + 0.04, s5 + 0.5, V4)
      const q0 = 12 + bieg(ZS[0], s4 + 0.1, RO[0] - 0.05, V4)
      const m0 = Math.ceil(q0 / SKOK) * SKOK - q0 // druk zaczyna się od początku etykiety
      const g = P - q0 // dokąd sięga druk, licząc od linii grzejnej
      const pas = (i: number, a: number, b: number, r: 'puste' | 'druk') => d.tasmy[i].ustaw(a, b, (s) => [s, Y], -SZER / 2, P + m0, r)
      pas(0, -13, 0, 'puste')
      pas(1, 0, g, 'druk')
      pas(2, g, 12, 'puste')
      pasTasmy(d, Y + 0.05 + 6.2 * e, 1 - k(e, 0.05, 0.75, IO), Math.PI * k(t, OB[0], OB[1], IOQ))
      samaGlowica(d, [0, Y + 0.12 + 12.6 * e, 0])
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const srT = (x: number, z: number, h = 0) => (t: number): V3 => [x, Y + 0.05 + 6.2 * e4(t) + h, z]
  B.podpis('głowica', (t) => [2.6, Y + 1 + 12.6 * e4(t), 0.2], RO[1] - 0.2, f4 - 0.06, 430, 40)
  B.podpis('farba', srT(3.4, 4.6, 0.03), odw - 0.02, f4 - 0.06, 400, 20, { tlo: CZERW, kol: '#FFFFFF' })
  B.napis('taśma jest, druku nie ma', T(4, 'taśma') - 0.02, T(4, 'może') - 0.1)
  B.napis('taśma założona odwrotnie', T(4, 'może') - 0.02, f4 - 0.08)
  B.napis('farba od strony etykiety', f4 - 0.02, s5 - 0.08)
  B.dz('druk', s4 + 0.1, 0.4, { dl: RO[0] - s4 - 0.15 })
  B.dz('szum', RO[0] + 0.2, 0.5)
  B.dz('marszcz', OB[0] + 0.2, 0.6)
  B.dz('prasa', ZS[1], 0.7)
  B.dz('druk', ZS[1] + 0.04, 0.4, { dl: s5 - ZS[1] })

  // ═════ 5. Test na kartce: rysa na taśmie, pod spodem czarny ślad ═════
  const pol = T(5, 'połóż')
  const kar = T(5, 'kartce')
  const zar = T(5, 'zarysuj')
  const sld = T(5, 'ślad')
  const str = T(5, 'strona')
  const O5: V3 = [0, 0, 0.1]
  const LA = kar + 0.06 // taśma leży
  const R5 = [zar + 0.02, T(5, 'paznokciem') + 0.06]
  const POD = [R5[1] + 0.28, sld + 0.2]
  const k5: Kl[] = [
    { t: s5, az: -26, el: 44, d: 44, cel: [0.6, 0, 0.6], fov: 28 },
    { t: LA, az: -18, el: 48, d: 34, cel: [0, 0.2, 0.2], fov: 28 },
    { t: R5[1], az: -10, el: 54, d: 25, cel: [0, 0.2, 0], fov: 28 },
    { t: POD[1] + 0.1, az: -8, el: 40, d: 33, cel: [0, 2, -0.6], fov: 28 },
    { t: s6 + 0.1, az: -2, el: 36, d: 34, cel: [0, 2.2, -0.6], fov: 28 },
  ]
  const PIW: V3 = [0, Y, -3.6]
  B.ujecie({
    od: s5,
    krag: { p: [0, Y, 5], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5, { dryf: 0.5 })
      samBlat(d)
      d.dod.wstega(2, [[-7.4, Y - 0.02], [7.4, Y - 0.02]], -10.5, 21, '#FFFFFF')
      rysa(d, 0, [O5[0], Y - 0.005, O5[2]], k(t, R5[0], R5[1], IOQ), CZERN)
      if (t > pol - 0.12) {
        const w = 1 - k(t, pol - 0.12, LA, Easing.bezier(0.2, 0, 0.2, 1))
        const o = { rx: -1.92 * k(t, POD[0], POD[1], IOQ), rz: -0.55 * w, v: [34 * w, 11 * w + 0.5 * Math.sin(Math.PI * Math.min(1, w * 1.6)), 5 * w] as V3 }
        const pas = (h: number): P2[] => Array.from({ length: 21 }, (_, j) => [-3.6 + (7.2 * j) / 20, Y + h])
        wokol(d.dod.wstega(0, pas(0.012), -SZER_T / 2, SZER_T, FARBA), PIW, o)
        wokol(d.dod.wstega(1, pas(0.034), -SZER_T / 2, SZER_T, GRZBIET), PIW, o)
        const ile = k(t, R5[0], R5[1], IOQ)
        wokol(rysa(d, 1, O5, ile, '#C9CED2'), PIW, { ...o, p0: [O5[0], Y + 0.044, O5[2]] })
        wokol(rysa(d, 2, O5, ile, '#7F858C'), PIW, { ...o, p0: [O5[0], Y + 0.002, O5[2]] })
      }
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('test na kartce', T(5, 'test') - 0.05, zar - 0.1)
  B.napis('zarysuj taśmę paznokciem', zar - 0.02, sld - 0.1)
  B.podpis('czarny ślad na kartce', pktRysy([O5[0], Y, O5[2]], 0.5), sld + 0.12, s6 - 0.06, -380, 280)
  B.podpis('strona z farbą', [3, 4.6, -5.0], str - 0.02, s6 - 0.06, 470, -120)
  B.dz('szum', pol, 0.4)
  B.dz('nasun', LA, 0.6)
  B.dz('marszcz', R5[0] + 0.1, 0.9)
  B.dz('wysun', POD[0] + 0.1, 0.5)
  B.dz('klik', sld + 0.1, 0.7)

  // ═════ 6. Sterownik w komputerze: druk termotransferowy ═════
  const ste = T(6, 'sterownik')
  const dru = T(6, 'druk')
  const trm = T(6, 'termotransferowy')
  const MON: V3 = [42, 0, -10]
  const M6 = monitorOkien(MON, -0.06)
  const TRYB = M6.srodek(DRUK, DRUK.tryb)
  /** okno sterownika; lata = pole „Printing mode” w innym stanie niż w pliku (Thermal transfer) */
  const okno = (lata?: string): Ekran => ({ warstwy: [warstwa(H.gk ? 'druk-gk420t' : 'druk-gc420t', DRUK), ...(lata ? [warstwa(lata, DRUK)] : [])] })
  const blat = { cienCel: [22, 10, 0] as V3, cienR: 50 }
  const k6: Kl[] = [
    { t: s6, az: -16, el: 12, d: 150, cel: [20, 16, -4], fov: 26 },
    { t: ste + 0.3, az: -10, el: 8, d: 112, cel: [36, 22, -8], fov: 26 },
    M6.kam(T(6, 'z'), 920, 62, { az: -6 }),
    M6.kam(dru + 0.05, 960, 38, { az: -4 }),
    M6.kam(s7 + 0.1, 960, 34, { az: -2 }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: [0, Y, 0], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      d.barwiaca({})
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      d.dod.pokazMonitor(MON, -0.06, okno(t < dru - 0.12 ? 'druk-termiczny' : t < trm + 0.1 ? 'druk-termiczny-a' : 'druk-transfer-a'))
      return { kadr: c, ust: swiatlo(c, blat) }
    },
  })
  B.napis('sterownik w komputerze', ste - 0.05, T(6, 'z') - 0.12, { y: 44 })
  B.napis('z taśmą: druk termotransferowy', T(6, 'z') - 0.02, s7 - 0.08, { y: 44 })
  B.N.push({ od: T(6, 'z') + 0.1, doo: s7 - 0.02, el: (t, c) => <Kursor t={t} od={T(6, 'z') + 0.1} doo={s7 - 0.02} kadr={c} p={lerp3([TRYB[0] + 9, TRYB[1] - 8, TRYB[2]], [TRYB[0] + 3.9, TRYB[1] - 0.1, TRYB[2]], k(t, T(6, 'z') + 0.16, dru - 0.2, IO))} klik={[dru - 0.12, trm + 0.1]} /> })
  B.N.push({ od: dru, doo: s7 - 0.02, el: (t, c) => <Obwod t={t} od={dru} doo={s7 - 0.02} kadr={c} P={M6.rogi(DRUK, DRUK.tryb)} kol={ZOLTE} ods={7} /> })
  B.dz('szum', s6 + 0.1, 0.35)
  B.dz('klik', dru - 0.12, 0.7)
  B.dz('klik', trm + 0.1, 0.9)

  // ═════ 7. Etykiety termiczne: bez taśmy i druk termiczny ═════
  const ter = T(7, 'termiczne')
  const wyj = T(7, 'wyjmij')
  const wyb = T(7, 'wybierz')
  const tny = T(7, 'termiczny')
  const k7: Kl[] = [
    kl(s7, K.otwarta, { az: -30, el: 30, dm: 0.72, cel: [0, 13, 0] }),
    kl(ter + 0.2, K.otwarta, { az: -26, el: 28, dm: 0.7, cel: [0, 14, -1] }),
    kl(wyj + 0.1, K.otwarta, { az: -20, el: 17, dm: 0.84, cel: [0, 21.6, -4] }),
    kl(wyb - 0.1, K.otwarta, { az: -12, el: 12, dm: 0.96, cel: [8, 21.8, -4] }),
    M6.kam(tny - 0.02, 960, 39, { az: -4 }),
    M6.kam(s8 + 0.1, 960, 34.5, { az: -2 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: TRYB, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.otworz(1)
      d.etykiety({ posuw: 0.2, wystaje: 0.8, druk: 'puste' })
      const g = k(t, wyj + 0.12, wyj + 0.92, Easing.bezier(0.5, 0, 0.8, 0.5))
      d.barwiaca(g < 1 ? {} : null)
      d.kalka.position.set(-7 * g, 20 * g, 34 * g)
      d.dod.pokazMonitor(MON, -0.06, okno(t < tny + 0.12 ? 'druk-transfer-a' : 'druk-termiczny-a'))
      return { kadr: c, ust: swiatlo(c, blat) }
    },
  })
  B.podpis('etykiety termiczne', [1.6, H.ROLKA[1] + 5, H.ROLKA[2] + 2.6], T(7, 'etykiety') - 0.05, wyj - 0.1, 430, -170)
  B.napis('wyjmij taśmę barwiącą', wyj - 0.02, wyb - 0.08)
  B.napis('druk termiczny', wyb - 0.0, s8 - 0.08, { y: 44 })
  B.N.push({ od: tny - 0.1, doo: s8 - 0.02, el: (t, c) => <Obwod t={t} od={tny - 0.1} doo={s8 - 0.02} kadr={c} P={M6.rogi(DRUK, DRUK.tryb)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: tny - 0.16, doo: s8 - 0.02, el: (t, c) => <Kursor t={t} od={tny - 0.16} doo={s8 - 0.02} kadr={c} p={lerp3([TRYB[0] + 6, TRYB[1] - 4, TRYB[2]], [TRYB[0] + 3.9, TRYB[1] - 0.1, TRYB[2]], k(t, tny - 0.14, tny + 0.06, IO))} klik={[tny + 0.12]} /> })
  B.dz('klik', wyj + 0.1, 0.6)
  B.dz('wysun', wyj + 0.35, 0.7)
  B.dz('szum', wyb, 0.35)
  B.dz('klik', tny + 0.12, 0.9)
}

// ───────────────────────── cały film ─────────────────────────

const puste = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s8, s9, s10] = [2, 8, 9, 10].map((n) => B.S(n))
  const na = (s: number, x = 0) => pktTasmy(H, s, x, 0.02)

  // ═════ 1. Z drukarki wychodzą puste etykiety; czerwień zalewa kadr z pustej etykiety ═════
  const cal = T(1, 'całkiem')
  const ZAL = T(1, 'wysuwa') + 0.06
  const R1 = [0.1, 0.72, 1.34, 1.96, 2.58, 3.2, 3.82, 4.44, 5.06, 5.68].filter((a) => a < s2 - 0.3)
  const nz = nazwaNaStart(B, ZAL, { N: Math.min(1.5, ZAL - 1.1) })
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.6, K.wylot, { az: -30, el: 36, dm: 0.6, cel: na(4.4) }),
    kl(ZAL - 0.4, K.wylot, { az: -26, el: 30, dm: 0.76, cel: na(4.4) }),
    kl(ZAL + 0.12, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.68, 0] }),
    kl(cal - 0.06, K.przod, { el: 9, dm: 1.38, cel: [0, H.YG * 0.68, 0] }),
    kl(cal + 0.72, K.wylot, { az: -14, el: 36, dm: 0.66, cel: na(4.6) }),
    kl(s2 + 0.3, K.wylot, { az: -10, el: 38, dm: 0.6, cel: na(4.6) }),
  ]
  const s1 = haslo({ tx: 'PUSTE ETYKIETY', ref: lot(cal - 0.3, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'g')
    const p = skoki(t, R1)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: 0.3 + p, wystaje: Math.min(11.5, 0.6 + p), druk: 'puste' })
    nz.rys(d, c, t)
    s1(d, c, oknoSlowa(t, ZAL + 0.27, cal + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.27, ZAL + 0.53, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: na(5), dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  for (const a of R1) B.dz('druk', a, a < ZAL ? 0.45 : 0.3, { dl: 0.44 })
  B.dz('uderzenie', ZAL + 0.27, 1)
  B.dz('szum', cal, 0.4)

  if (H.t) zTasma(B)
  else termiczna(B)

  // ═════ 8. Klapa w dół, przycisk ze strzałką do pierwszego mignięcia, wychodzi wydruk testowy ═════
  const zam = T(8, 'zamknij')
  const wyt = T(8, 'wydrukuj')
  const trz = T(8, 'przytrzymaj')
  const raz = T(8, 'pierwszym')
  const pus = T(8, 'mignięciu') + 0.1
  const ZAT = zam + 0.68
  const pan = (h = 0.6): V3 => [K.panel.cel[0], K.panel.cel[1] + h, K.panel.cel[2]]
  const k8: Kl[] = [
    kl(s8, K.otwarta, { dm: 0.98 }),
    kl(ZAT, K.calosc, { dm: 1.02 }),
    kl(wyt + 0.2, K.calosc, { az: -24, el: 26, dm: 0.96 }),
    kl(trz + 0.1, K.panel, { dm: 0.98, cel: pan() }),
    kl(raz, K.panel, { dm: 0.9, cel: pan() }),
    kl(pus + 0.14, K.panel, { dm: 0.88, cel: pan() }),
    kl(s9 + 0.2, K.wylot, { az: -16, el: 40, dm: 0.72, cel: na(4.4) }),
  ]
  const P8 = (t: number) => bieg(t, pus + 0.24, s9 + 0.36, 11)
  /** p = ile cm wyszło od puszczenia przycisku: najpierw pusta końcówka, za nią wydruk testowy */
  const raport = (d: DrukarkaFilm, p: number) => {
    d.barwiaca(null) // scena 7 „t” kończy się bez taśmy barwiącej
    drukOd(d, SKOK, { posuw: SKOK + d.tor.druk + p, wystaje: Math.min(11.5, 0.6 + p), druk: 'raport' })
  }
  B.ujecie({
    od: s8,
    krag: { p: H.t ? [42, 25, -10] : H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      if (t < zam) d.otworz(1)
      else zamknijKlape(d, t, zam, ZAT)
      d.blokada(k(t, zam - 0.16, zam + 0.02)) // GC420t: dźwignia podpierająca pokrywę
      d.wcisnij('feed', trzymaj(t, trz, pus))
      led(d, 'g', t < ZAT ? 0 : t < trz ? k(t, ZAT, ZAT + 0.08) : t < pus + 0.1 ? blyskG(t, [[raz]]) : k(t, pus + 0.1, pus + 0.2))
      raport(d, P8(t))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('wydrukuj test', wyt - 0.05, trz - 0.12)
  B.napis('puść po pierwszym mignięciu', trz - 0.02, pus + 0.2)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: trz + 0.3, doo: pus + 0.2, el: (t) => <Grupy t={t} od={trz + 0.3} doo={pus + 0.2} G={[[raz]]} cel={0} kon={pus} /> })
  B.dz('pokrywa', zam + 0.2, 0.6)
  B.dz('uderzenie', ZAT, 0.9)
  B.dz('klik', trz, 0.8)
  B.dz('lampka', raz, 0.8)
  B.dz('klik', pus, 0.7)
  B.dz('druk', pus + 0.2, 0.45, { dl: s9 + 0.16 - pus })

  // ═════ 9. Na etykiecie są napisy: zielone zalanie z etykiety i GOTOWE ═════
  const MOC = s9 + 0.5
  const kP = P8(s9 + 1)
  const WYD = [MOC + 0.06, MOC + 0.52, MOC + 0.98]
  const k9: Kl[] = [
    kl(s9 - 0.1, K.wylot, { az: -16, el: 42, dm: 0.68, cel: na(5) }),
    kl(MOC - 0.2, K.wylot, { az: -12, el: 42, dm: 0.66, cel: na(5) }),
    kl(MOC + 0.26, K.przod, { el: 9, dm: 1.44, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 + 0.3, K.przod, { az: -5, el: 8, dm: 1.38, cel: [0, H.YG * 0.7, 0] }),
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    led(d, 'g')
    // po raporcie wychodzą zwykłe etykiety z kodem: z daleka od razu widać, że drukarka znów drukuje
    const p = P8(t) + skoki(t, WYD)
    d.barwiaca(null)
    const pos = (x: number) => SKOK + d.tor.druk + x
    drukPotem(d, SKOK, Math.ceil(pos(kP) / SKOK) * SKOK, { posuw: pos(p), wystaje: Math.min(11.5, 0.6 + p), druk: 'raport' }, 'druk')
    s9w(d, c, oknoSlowa(t, MOC - 0.06, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.06, MOC + 0.16, OUT)) })
    return c
  }
  B.ujecie({ od: MOC - 0.36, krag: { p: na(5), dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.dz('uderzenie', MOC, 1)
  for (const a of WYD) B.dz('druk', a, 0.3, { dl: 0.44 })

  // ═════ 10. Test też pusty: głowica albo elektronika; plansza serwisu ═════
  const zgl = T(10, 'zgłoś')
  const R10 = [s10 + 0.2, s10 + 0.9]
  const k10: Kl[] = [
    kl(s10 - 0.1, K.przod, { az: -5, el: 9, dm: 1.36, cel: [0, H.YG * 0.68, 0] }),
    kl(T(10, 'pusty') + 0.1, K.wylot, { az: -18, el: 36, dm: 0.74, cel: na(4.4) }),
    kl(T(10, 'głowica'), K.wylot, { az: -14, el: 38, dm: 0.7, cel: na(4.4) }),
    kl(zgl + 0.1, K.wylot, { az: -22, el: 28, dm: 1.0, cel: [0, 6.4, H.WYL[2]] }),
  ]
  B.ujecie({
    od: s10,
    krag: { p: na(4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k10)
      led(d, 'g')
      const p = 11 + skoki(t, R10)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 11.5, druk: 'puste' })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('test też pusty', T(10, 'też') - 0.05, T(10, 'nie') - 0.12)
  B.napis('głowica albo elektronika', T(10, 'nie') + 0.1, zgl - 0.12)
  for (const a of R10) B.dz('druk', a, 0.45, { dl: 0.44 })
  B.dz('uderzenie', s10 + 0.12, 0.8)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: na(3) })
  return q
}

const OKNA_T = ['druk-termiczny', 'druk-termiczny-a', 'druk-transfer-a']
export const Gk420dPusteEtykiety = utworzFilm('GK420d', puste)
export const Gk420tPusteEtykiety = utworzFilm('GK420t', puste, ['druk-gk420t', ...OKNA_T])
export const Gc420dPusteEtykiety = utworzFilm('GC420d', puste)
export const Gc420tPusteEtykiety = utworzFilm('GC420t', puste, ['druk-gc420t', ...OKNA_T])
