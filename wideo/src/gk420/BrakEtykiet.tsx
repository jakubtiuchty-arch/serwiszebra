import type { Kadr, V3 } from '../hc100/silnik'
import { IN, IO, OUT, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { CZERWONY, ZIELONY } from './model'
import { Docisk, NacisnijBlokade, NieRuszaj, Obrot, blokada, kabelWBok, kamDioda, miejsceBlokady, miejscePokretla, pokretlo, rozstaw, uniesEt } from './ruchyA'
import { Grupy, ZIEL, Zakaz, bezEtykiety, bl, blyskG, czujnikNa, czyscCzujnik, haslo, kl, led, nazwaNaStart, nadCzujnikiem, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wcis, zalane, type Budowa, type Koniec } from './Zestaw'

// Brak etykiet, chociaż rolka jest w środku (GK420d, GK420t, GC420d, GC420t).
// Motyw: słup światła z czujnika pod etykietami. Czerwony, gdy drukarka nie widzi etykiet; po przetarciu czujnika zielony.
// Dioda według instrukcji Zebry: brak etykiet = miga na czerwono. Czujniki są zamocowane na stałe (nie ma suwaka).
// Kalibracja: przycisk wysuwu do drugiej grupy mignięć (jedno, potem dwa).

const brak = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const [CX, CY, CZ] = H.CZUJ
  const gct = !H.gk && H.t // GC420t: pokrywę podpiera blokada
  // taśma uniesiona nad czujnik: w „t” droga od rolki jest dłuższa, więc odgina się dalej i łagodniej
  const KD = kamDioda(H)
  const unies = (x: number) => uniesEt(H, x)
  const wys = (x: number) => nadCzujnikiem(H, unies(x)).h

  // ═════ 1. Od diody do całej drukarki: miga na czerwono, a rolka jest w środku ═════
  const ZAL = T(1, 'miga') - 0.2
  const ety = T(1, 'etykiety')
  const s2 = S(2)
  const nz = nazwaNaStart(B, ZAL, { N: Math.min(1.45, ZAL - 0.9) })
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, KD, { dm: 0.95 }),
    kl(ZAL - 0.3, KD, { dm: 1.0 }),
    kl(ZAL + 0.12, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.68, 0] }),
    kl(ety - 0.1, K.przod, { el: 9, dm: 1.38, cel: [0, H.YG * 0.68, 0] }),
    kl(ety + 0.75, K.otwarta, { dm: 1.12 }),
    kl(s2 + 0.3, K.otwarta, { dm: 0.98 }),
  ]
  const s1 = haslo({ tx: 'BRAK ETYKIET', ref: lot(ety - 0.4, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'r', bl(t))
    d.barwiaca({})
    otworzKlape(d, t, ety - 0.05, ety + 0.75)
    d.etykiety({ wystaje: 0.5, druk: 'puste' })
    nz.rys(d, c, t)
    s1(d, c, oknoSlowa(t, ZAL + 0.18, ety + 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.18, ZAL + 0.44, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.podpis('etykiety są w środku', [H.X * 0.3, H.ROLKA[1] + 5.2, H.ROLKA[2] + 1], T(1, 'są') - 0.05, s2 - 0.06, 330, -150)
  B.dz('szum', nz.N, 0.4)
  B.dz('lampka', 2.0, 0.7)
  B.dz('uderzenie', ZAL + 0.16, 1)
  B.dz('klik', ety - 0.08, 0.6)
  B.dz('pokrywa', ety + 0.1, 0.7)

  // ═════ 2. Czujnik świeci pod etykiety i ich nie widzi: winny podkład albo czujnik ═════
  const wid = T(2, 'widzi')
  const pod = T(2, 'podkład')
  const czu = T(2, 'czujnik')
  const s3 = S(3)
  const k2: Kl[] = [
    kl(s2, K.pulpit, { az: -34, el: 32, dm: 1.02 }),
    kl(wid + 0.2, K.pulpit, { az: -30, el: 24, dm: 0.82, cel: [CX, CY + 1.2, CZ] }),
    kl(s3, K.czujnik, { az: -26, el: 20, d: 24, cel: [CX, CY + 1.0, CZ + 0.4] }),
  ]
  const lac = (t: number) => k(t, s2 + 0.2, s2 + 0.95, IO)
  B.ujecie({
    od: s2,
    krag: { p: H.ROLKA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k2)
      d.otworz(1)
      d.barwiaca({})
      led(d, 'r', bl(t))
      d.etykiety({ wystaje: 0.5, druk: 'puste', tor: unies(lac(t)) })
      d.promien(czujnikNa(d, H, CX), wys(1), CZERWONY, k(t, s2 + 0.7, s2 + 1.0) * (0.72 + 0.28 * Math.sin(t * 9)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka nie widzi etykiet', T(2, 'ich') - 0.1, pod - 0.3)
  B.podpis('podkład', pktTasmy(H, nadCzujnikiem(H, unies(1)).s + 1, 3, 0, unies(1)), pod - 0.05, s3 - 0.08, 230, -50)
  B.podpis('czujnik', [CX, CY + 0.1, CZ], czu - 0.05, s3 - 0.08, -300, 130)
  B.dz('szum', s2, 0.4)
  B.dz('wysun', s2 + 0.3, 0.5)
  B.dz('lampka', s2 + 0.8, 0.8)

  // ═════ 3. Włącznik z tyłu przekreślony; przelot do przodu, dwa zatrzaski, pokrywa w górę ═════
  const wyl = T(3, 'wyłączaj')
  const str = T(3, 'stracisz')
  const poc = T(3, 'pociągnij')
  const zat = T(3, 'zatrzaski')
  const otw = T(3, 'otwórz')
  const s4 = S(4)
  const PRZ = poc - 0.75 // start przelotu z tyłu do przodu
  // kamera od strony włącznika (GC420: po przeciwnej stronie niż w GK420): wtyczka zasilania obok go nie zasłania; do przodu lecimy tą samą stroną
  const A = (a: number) => (H.gk ? a : 360 - a)
  const k3: Kl[] = [
    kl(s3, K.wlacznik, { d: 26, az: A(192), el: 22, dm: 1.5 }),
    kl(wyl + 0.1, K.wlacznik, { d: 26, az: A(202), el: 18, dm: 1.0 }),
    kl(PRZ, K.wlacznik, { d: 26, az: A(208), el: 18, dm: 0.92 }),
    kl(lerp(PRZ, poc + 0.55, 0.5), K.calosc, { az: A(276), el: 22, dm: 1.06 }),
    kl(poc + 0.55, K.przod, { az: A(356), el: 17, dm: 0.98 }),
    kl(otw, K.przod, { az: A(363), el: 15, dm: 0.93 }),
    kl(s4 + 0.1, K.otwarta, { az: K.otwarta.az + (H.gk ? 360 : 0), dm: 1.0 }),
  ]
  B.ujecie({
    od: s3,
    krag: { p: [CX, CY, CZ], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      led(d, 'r', bl(t))
      d.barwiaca({})
      d.zasilanie(1, kabelWBok(H, 'zas'))
      d.usb(1, kabelWBok(H, 'usb'))
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      d.zatrzaskPociagnij(k(t, zat - 0.1, zat + 0.15, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', T(3, 'nie') - 0.05, str - 0.16)
  B.napis('zaczęty wydruk przepadnie', str - 0.02, PRZ + 0.1)
  B.N.push({ od: wyl - 0.1, doo: PRZ, el: (t, c) => <Zakaz t={t} od={wyl - 0.08} doo={PRZ} kadr={c} p={H.ZL.wlacznik} r={150} /> })
  B.podpis('zatrzask', H.ZATRZ(-1), zat - 0.1, otw - 0.05, -210, 150)
  B.podpis('zatrzask', H.ZATRZ(1), zat, otw - 0.05, 210, 150)
  B.napis('otwórz pokrywę', otw - 0.05, s4 - 0.1)
  B.dz('dotyk', wyl, 0.7)
  B.dz('szum', PRZ + 0.35, 0.45)
  B.dz('klik', zat, 0.8)
  B.dz('klik', zat + 0.08, 0.6)
  B.dz('pokrywa', otw + 0.15, 0.8)

  // ═════ 4. Brakująca etykieta na podkładzie: przeciągnij dalej, aż następna przykryje wałek ═════
  const nie = T(4, 'nie')
  const prz = T(4, 'przeciągnij')
  const nas = T(4, 'przykryje')
  const s5 = S(5)
  const P0 = -0.5
  const k4: Kl[] = [
    kl(s4, K.pulpit, { az: -28, el: 44, dm: 0.96 }),
    kl(nie + 0.2, K.pulpit, { az: -22, el: 46, dm: 0.78, cel: [0, H.WALEK[1], H.WALEK[2] - 1] }),
    kl(prz, K.pulpit, { az: -24, el: 42, dm: 0.8, cel: [0, H.WALEK[1] - 0.2, H.WALEK[2] - 0.4] }),
    kl(s5, K.pulpit, { az: -34, el: 36, dm: 0.9, cel: [0, H.WALEK[1] - 0.4, H.WALEK[2] + 0.6] }),
  ]
  const gol = [0.6, H.WALEK[1] + 0.35, H.WALEK[2] - 0.6] as V3
  B.ujecie({
    od: s4,
    krag: { p: H.WALEK, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4)
      d.otworz(1)
      d.barwiaca({})
      led(d, 'r', bl(t))
      const p = SKOK * k(t, prz + 0.1, nas + 0.15, IO)
      d.etykiety({ posuw: P0 + p, wystaje: 0.3 + p, druk: 'puste' })
      bezEtykiety(d, 0, 0, P0 + p, 0.3 + p)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('brakuje etykiety', gol, nie - 0.05, prz - 0.12, 330, -190)
  B.napis('przeciągnij podkład dalej', prz - 0.05, s5 - 0.1)
  B.podpis('etykieta na wałku', [-2.6, H.WALEK[1] + 0.35, H.WALEK[2] - 0.4], nas + 0.1, s5 - 0.08, -290, -150)
  B.dz('dotyk', nie, 0.6)
  B.dz('wysun', prz + 0.15, 0.8)
  B.dz('klik', nas + 0.15, 0.6)

  // ═════ 5. Czujnik zamocowany na stałe; suchy patyczek; światło zmienia się na zielone ═════
  const cz5 = T(5, 'czujniki')
  const sta = T(5, 'zamocowane')
  const ust5 = T(5, 'ustawiać')
  const prt = T(5, 'przetrzyj')
  const s6 = S(6)
  const PA = prt + 0.3
  const PB = s6 - 0.62
  const k5: Kl[] = [
    kl(s5, K.pulpit, { az: -30, el: 30, dm: 0.92 }),
    kl(cz5 + 0.4, K.czujnik, { az: -24, el: 27, d: 24, cel: [CX, CY + 0.9, CZ] }),
    kl(ust5, K.czujnik, { az: -14, el: 28, d: 22, cel: [CX, CY + 0.7, CZ] }),
    kl(PA + 0.1, K.czujnik, { az: -16, el: 24, d: 19, cel: [CX, CY + 0.8, CZ] }),
    kl(s6 + 0.1, K.czujnik, { az: -22, el: 21, d: 21, cel: [CX, CY + 1.0, CZ] }),
  ]
  B.ujecie({
    od: s5,
    krag: { p: H.CZUJ, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      d.barwiaca({})
      led(d, 'r', bl(t))
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: unies(k(t, s5 + 0.1, s5 + 0.9, IO)) })
      const o = czujnikNa(d, H, CX)
      const zg = k(t, PA - 0.35, PA - 0.1) // światło gaśnie pod patyczkiem i wraca zielone
      const zi = k(t, PB + 0.12, PB + 0.34)
      d.promien(o, wys(1), zi > 0 ? ZIELONY : CZERWONY, zi > 0 ? zi : k(t, s5 + 0.9, s5 + 1.2) * (1 - zg) * (0.72 + 0.28 * Math.sin(t * 9)))
      czyscCzujnik(d, H, t, PA, PB, CX)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czujnik', [CX, CY + 0.1, CZ], cz5 - 0.05, sta - 0.1, 280, 150)
  B.napis('czujniki zamocowane na stałe', sta - 0.05, prt - 0.16)
  B.N.push({ od: sta + 0.1, doo: prt - 0.1, el: (t, c) => <NieRuszaj t={t} od={sta + 0.1} doo={prt - 0.1} kadr={c} l={[CX - 1.7, CY + 0.15, CZ]} p={[CX + 1.7, CY + 0.15, CZ]} zakaz={T(5, 'nie') + 0.02} /> })
  B.napis('suchy patyczek', prt - 0.02, s6 - 0.1)
  B.dz('szum', s5, 0.35)
  B.dz('dotyk', cz5, 0.6)
  B.dz('nasun', sta + 0.2, 0.5)
  B.dz('uderzenie', T(5, 'nie') + 0.08, 0.45)
  B.dz('dotyk', PA, 0.5)
  B.dz('dotyk', lerp(PA, PB, 0.55), 0.4)
  B.dz('lampka', PB + 0.2, 0.9)

  // ═════ 6. Etykiety pod obie prowadnice; GC420: pokrętło, GK420: płasko i wystają z przodu ═════
  const wsu = T(6, 'wsuń')
  const pr6 = T(6, 'prowadnice')
  const s7 = S(7)
  const DOS: [number, number] = H.gk ? [pr6 - 0.1, pr6 + 0.45] : [T(6, 'dosuń'), T(6, 'tylko') + 0.1]
  const k6: Kl[] = [
    kl(s6, K.rolka, { az: -30, el: 34, dm: 0.96 }),
    kl(pr6, K.pulpit, { az: -20, el: 50, dm: 1.1, cel: [0, H.WALEK[1] + 0.4, H.WALEK[2] - 4] }),
    ...(H.gk
      ? [kl(T(6, 'płasko'), K.pulpit, { az: -34, el: 30, dm: 1.0, cel: [0, H.WALEK[1] + 0.2, H.WALEK[2] - 3] }), kl(s7 + 0.1, K.pulpit, { az: -40, el: 27, dm: 0.96, cel: [0, H.WALEK[1] - 0.4, H.WALEK[2] - 0.6] })]
      : [kl(T(6, 'pokrętłem') - 0.15, K.pulpit, { az: 30, el: 44, dm: 0.62, cel: [4.4, H.WALEK[1] - 0.2, H.WALEK[2] - 2.8] }), kl(T(6, 'żeby') - 0.1, K.pulpit, { az: 26, el: 46, dm: 0.6, cel: [4.2, H.WALEK[1] - 0.2, H.WALEK[2] - 2.8] }), kl(s7 + 0.1, K.pulpit, { az: 8, el: 52, dm: 0.88, cel: [0.6, H.WALEK[1] + 0.2, H.WALEK[2] - 2.6] })]),
  ]
  const wy6 = (t: number) => (H.gk ? 2 * k(t, T(6, 'wystawać') - 0.1, T(6, 'przodu'), IO) : 0)
  B.ujecie({
    od: s6,
    krag: { p: [CX, CY, CZ], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      d.barwiaca({})
      led(d, 'r', bl(t))
      const ds = k(t, DOS[0], DOS[1], IOQ)
      d.prowadnice(SZER / 2 + 0.03 + rozstaw(H, 1.5) * (1 - ds))
      pokretlo(d, 150 * ds)
      const p = wy6(t)
      d.etykiety({ posuw: 0.2 + p, wystaje: 0.5 + p, druk: 'puste', tor: unies(1 - k(t, wsu + 0.05, pr6 - 0.15, IO)) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('etykiety pod obie prowadnice', T(6, 'pod') - 0.06, (H.gk ? T(6, 'mają') : T(6, 'potem')) - 0.12)
  B.dz('nasun', wsu + 0.3, 0.6)
  B.dz('klik', DOS[1], 0.8)
  if (H.gk) {
    B.napis('leżą płasko', T(6, 'płasko') - 0.1, T(6, 'wystawać') - 0.14)
    B.podpis('wystają z przodu', pktTasmy(H, 2.0, 1.6, 0.02), T(6, 'wystawać') + 0.45, s7 - 0.08, 330, 40)
    B.dz('wysun', T(6, 'wystawać') + 0.05, 0.7)
  } else {
    B.napis('prowadnice tylko dotykają etykiet', T(6, 'żeby') - 0.04, s7 - 0.1)
    const PO = miejscePokretla(H)
    if (PO) {
      B.podpis('pokrętło', PO, T(6, 'pokrętłem') - 0.25, T(6, 'żeby') - 0.12, -330, 210)
      B.N.push({ od: DOS[0] - 0.2, doo: DOS[1] + 0.35, el: (t, c) => <Obrot t={t} a={DOS[0]} b={DOS[1]} kadr={c} H={H} /> })
    }
    B.dz('pokretlo', T(6, 'pokrętłem'), 0.7)
  }

  // ═════ 7. Pokrywa w dół, dwa kliknięcia, jedno naciśnięcie przycisku ═════
  const zam = gct ? T(7, 'opuść') : T(7, 'zamknij')
  const doc = T(7, 'dociśnij')
  const kli = T(7, 'kliknie')
  const nac = T(7, 'naciśnij', gct ? 2 : 1)
  const prs = T(7, 'przycisk') - 0.05
  const s8 = S(8)
  const NA = Math.max(kli + 0.55, prs)
  const ZE = Math.max(zam + 0.6, Math.min(zam + 0.95, doc))
  // GC420t: najpierw naciśnięcie blokady, która podpiera pokrywę
  const BLOK = gct ? miejsceBlokady(H) : undefined
  const BL = gct ? T(7, 'blokadę') + 0.1 : 0
  const k7: Kl[] = [
    kl(s7, K.otwarta, { az: 30, el: 25, dm: 1.0 }),
    ...(BLOK ? [{ t: BL - 0.05, az: 52, el: 30, d: 44, cel: BLOK, fov: 26 }, { t: BL + 0.8, az: 46, el: 29, d: 42, cel: BLOK, fov: 26 }] : [kl(zam, K.otwarta, { az: 24, el: 25, dm: 0.96 })]),
    kl(ZE + 0.1, K.przod, { az: 12, el: 20, dm: 1.04, cel: [0, H.YG * 0.62, 2] }),
    kl(kli, K.przod, { az: 4, el: 21, dm: 0.96, cel: [0, H.YG * 0.62, 2] }),
    kl(NA, K.przod, { az: -8, el: 40, dm: 0.74, cel: [0, H.YG * 0.66, 3] }),
    kl(s8 + 0.2, K.przod, { az: -14, el: 38, dm: 0.78, cel: [0, H.YG * 0.6, 4] }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: H.WALEK, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.barwiaca({})
      if (gct) blokada(d, k(t, BL - 0.1, BL + 0.12, IO))
      const x = 1 - 0.975 * k(t, zam, ZE, IOQ)
      d.otworz(t < zam ? 1 : Math.max(0, x - 0.025 * k(t, kli - 0.07, kli, IN)))
      d.zatrzaskPociagnij(0.5 * k(t, kli - 0.09, kli - 0.02) * (1 - k(t, kli, kli + 0.05)))
      d.wcisnij('feed', wcis(t, NA))
      if (t < NA + 0.12) led(d, 'r', bl(t))
      else led(d, 'g', k(t, NA + 0.12, NA + 0.2))
      const p = SKOK * k(t, NA + 0.12, NA + 0.62, IO)
      d.etykiety({ posuw: 0.2 + wy6(1e3) + p, wystaje: 0.5 + wy6(1e3) + p, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const ROG = (zn: -1 | 1): V3 => { const [x, , z] = H.ZATRZ(zn); return [x * 0.86, H.YG * 0.66, z - 0.4] }
  for (const zn of [-1, 1] as const) B.N.push({ od: kli - 0.4, doo: nac - 0.05, el: (t, c) => <Docisk t={t} a={kli} doo={nac - 0.05} kadr={c} p={ROG(zn)} /> })
  if (BLOK) {
    B.podpis('blokada', BLOK, BL - 0.2, zam - 0.02, 260, -170)
    B.N.push({ od: BL - 0.4, doo: BL + 0.9, el: (t, c) => <NacisnijBlokade t={t} a={BL} doo={BL + 0.9} kadr={c} p={BLOK} /> })
    B.dz('klik', BL, 0.9)
  }
  B.napis('dociśnij, aż kliknie', doc - 0.05, nac - 0.12)
  B.napis('jedno naciśnięcie', nac - 0.02, s8 - 0.1)
  B.dz('pokrywa', ZE - 0.3, 0.6)
  B.dz('przelacznik', kli, 1)
  B.dz('klik', NA, 0.8)
  B.dz('druk', NA + 0.12, 0.4, { dl: 0.5 })

  // ═════ 8. Kalibracja: przycisk wysuwu do dwóch błysków ═════
  const zmi = T(8, 'zmierzyć')
  const trz = T(8, 'przytrzymaj')
  const raz = T(8, 'raz')
  const dwa = T(8, 'dwa')
  const pus = T(8, 'puść')
  const s9 = S(9)
  const G = [[raz], [dwa + 0.05, dwa + 0.42]]
  const PC: V3 = [K.panel.cel[0], K.panel.cel[1] + 0.6, K.panel.cel[2]]
  const k8: Kl[] = [
    kl(s8, KD, { az: -20, dm: 1.15 }),
    kl(zmi - 0.2, KD, { az: -14, dm: 1.4 }),
    kl(trz, K.panel, { dm: 0.98, cel: PC }),
    kl(raz, K.panel, { dm: 0.9, cel: PC }),
    kl(pus, K.panel, { dm: 0.86, cel: PC }),
    kl(s9 + 0.2, K.przod, { az: -14, el: 22, dm: 0.86 }),
  ]
  B.ujecie({
    od: s8,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      d.barwiaca({})
      d.wcisnij('feed', trzymaj(t, trz, pus))
      if (t < trz) led(d, 'r', bl(t, s8))
      else led(d, 'g', t < pus + 0.1 ? blyskG(t, G) : k(t, pus + 0.1, pus + 0.2))
      const p = bieg(t, pus + 0.2, s9 + 0.4, 9)
      d.etykiety({ posuw: 0.2 + p, wystaje: 0.5 + p, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka mierzy etykiety', zmi - 0.1, trz - 0.12)
  B.napis('przytrzymaj do dwóch mignięć', trz - 0.02, pus + 0.42)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: raz - 0.45, doo: pus + 0.46, el: (t) => <Grupy t={t} od={raz - 0.45} doo={pus + 0.46} G={G} cel={1} kon={pus} /> })
  B.dz('lampka', s8 + 0.1, 0.7)
  B.dz('klik', trz, 0.8)
  for (const a of G.flat()) B.dz('lampka', a, 0.7)
  B.dz('klik', pus, 0.7)
  B.dz('druk', pus + 0.2, 0.35, { dl: s9 + 0.2 - pus })

  // ═════ 9. Zielona dioda: zalanie i GOTOWE pół sekundy po starcie sceny (mocne wejście muzyki) ═════
  const MOC = s9 + 0.5
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const k9: Kl[] = [
    kl(s9 - 0.1, KD, { dm: 0.7 }),
    kl(MOC - 0.16, KD, { dm: 0.95 }),
    kl(MOC + 0.26, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 - 0.12, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 + 0.3, K.panel, { el: 46, dm: 1.0 }),
    kl(zgl + 0.1, K.panel, { az: -2, el: 42, dm: 0.92 }),
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    if (t > s10 + 0.02) led(d, 'r', bl(t, s10))
    else led(d, 'g')
    const p = bieg(t, MOC + 0.1, s10 - 0.2, 10)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.4 + p), druk: 'druk' })
    s9w(d, c, oknoSlowa(t, MOC - 0.02, s10 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s9, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.ujecie({ od: s10, krag: { p: H.LED, dl: 0.32 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('czujnik może być uszkodzony', T(10, 'czujnik') - 0.05, zgl - 0.12)
  B.dz('lampka', s9 + 0.05, 0.8)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s10 - MOC - 0.3 })
  B.dz('lampka', s10 + 0.04, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}


export const Gk420dBrakEtykiet = utworzFilm('GK420d', brak)
export const Gk420tBrakEtykiet = utworzFilm('GK420t', brak)
export const Gc420dBrakEtykiet = utworzFilm('GC420d', brak)
export const Gc420tBrakEtykiet = utworzFilm('GC420t', brak)
