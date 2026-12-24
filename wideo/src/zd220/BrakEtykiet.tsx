import type { Kadr, V3 } from '../hc100/silnik'
import { IO, OUT, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lot, type Kl } from '../zt231/Film'
import { SZER, type DrukarkaFilm } from './film'
import { CZERWONY, ZIELONY } from './model'
import { Grupy, ZIEL, Zakaz, bezEtykiety, bl, blyskG, czujnikNa, czyscCzujnik, haslo, kl, led, nazwaNaStart, miesz, nadCzujnikiem, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, trzymaj, uniesTasme, utworzFilm, zalane, zamknijKlape, znaczniki, type Budowa, type Koniec } from './Zestaw'

// Brak etykiet, chociaż rolka jest w środku (ZD220d, ZD220t, ZD230d, ZD230t).
// Motyw: słup światła z małego żółtego czujnika pod etykietami. Trafia w goły podkład albo obok znacznika: czerwony; trafia dobrze: zielony.
// Dioda według instrukcji Zebry: brak etykiet = miga na czerwono; kalibracja: przycisk ze strzałką do drugiej grupy błysków (jeden, potem dwa).

const brak = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const CX = H.CZUJ[0] // czujnik na środku
  // taśma uniesiona nad czujnik: w „t” droga od rolki jest dłuższa, więc odgina się dalej i łagodniej
  const unies = (x: number, kat = H.t ? 19 : 24) => uniesTasme(x, kat, H.t ? { so: 1.6, dl: 6 } : {})
  const wys = (x: number, kat?: number) => nadCzujnikiem(H, unies(x, kat)).h

  // ═════ 1. Od diody do całej drukarki: miga na czerwono, a rolka jest w środku ═════
  const ZAL = T(1, 'miga') - 0.2
  const ety = T(1, 'etykiety')
  const s2 = S(2)
  const nz = nazwaNaStart(B, ZAL)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.dioda, { dm: 0.9 }),
    kl(ZAL - 0.35, K.dioda, { dm: 1.0 }),
    kl(ZAL + 0.1, K.przod, { el: 10, dm: 1.4, cel: [0, H.YG * 0.68, 0] }),
    kl(ety - 0.1, K.przod, { el: 9, dm: 1.36, cel: [0, H.YG * 0.68, 0] }),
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
    s1(d, c, oknoSlowa(t, ZAL + 0.16, ety + 0.12), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.16, ZAL + 0.42, OUT)) })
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
    kl(wid + 0.2, K.pulpit, { az: -30, el: 24, dm: 0.82, cel: [CX, H.CZUJ[1] + 1.2, H.CZUJ[2]] }),
    kl(s3, K.czujnik, { az: -26, el: 20, d: 24, cel: [CX, H.CZUJ[1] + 1.0, H.CZUJ[2] + 0.4] }),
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
      const u = unies(lac(t))
      d.etykiety({ wystaje: 0.5, druk: 'puste', tor: u })
      const o = czujnikNa(d, H, CX)
      d.promien(o, wys(1), CZERWONY, k(t, s2 + 0.7, s2 + 1.0) * (0.72 + 0.28 * Math.sin(t * 9)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka nie widzi etykiet', T(2, 'ich') - 0.1, pod - 0.3)
  B.podpis('podkład', pktTasmy(H, nadCzujnikiem(H, unies(1)).s + 1, 3, 0, unies(1)), pod - 0.05, s3 - 0.08, 250, -130)
  B.podpis('czujnik', [CX, H.CZUJ[1] + 0.1, H.CZUJ[2]], czu - 0.05, s3 - 0.08, -300, 130)
  B.dz('szum', s2, 0.4)
  B.dz('wysun', s2 + 0.3, 0.5)
  B.dz('lampka', s2 + 0.8, 0.8)

  // ═════ 3. Nie wyłączaj drukarki; dwa żółte zatrzaski, pokrywa w górę ═════
  const poc = T(3, 'pociągnij')
  const zat = T(3, 'zatrzaski')
  const otw = T(3, 'otwórz')
  const s4 = S(4)
  const k3: Kl[] = [
    kl(s3, K.panel, { dm: 0.86 }),
    kl(poc - 0.35, K.panel, { dm: 0.78 }),
    kl(poc + 0.45, K.przod, { az: -5, el: 16, dm: 0.96 }),
    kl(otw, K.przod, { az: 2, el: 15, dm: 0.92 }),
    kl(s4 + 0.1, K.otwarta, { dm: 1.0 }),
  ]
  B.ujecie({
    od: s3,
    krag: { p: [CX, H.CZUJ[1], H.CZUJ[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      led(d, 'r', bl(t))
      d.barwiaca({})
      otworzKlape(d, t, otw + 0.05, otw + 0.85)
      d.zatrzaskPociagnij(k(t, zat - 0.1, zat + 0.15, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
      d.etykiety({ wystaje: 0.5, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('nie wyłączaj drukarki', T(3, 'nie') - 0.05, poc - 0.15)
  B.N.push({ od: T(3, 'nie'), doo: poc - 0.05, el: (t, c) => <Zakaz t={t} od={T(3, 'nie') + 0.05} doo={poc - 0.06} kadr={c} p={H.GUZ.moc} r={112} /> })
  B.podpis('zatrzask', H.ZATRZ(-1), zat - 0.1, otw - 0.05, -210, 150)
  B.podpis('zatrzask', H.ZATRZ(1), zat, otw - 0.05, 210, 150)
  B.napis('otwórz pokrywę', otw - 0.05, s4 - 0.1)
  B.dz('dotyk', T(3, 'nie') + 0.1, 0.7)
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
      const p = 5.4 * k(t, prz + 0.1, nas + 0.15, IO)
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

  // ═════ 5. Mały żółty suwak pod etykietami: przy przerwach na środku ═════
  const mal = T(5, 'mały')
  const prw = T(5, 'przerwami')
  const srd = T(5, 'środku')
  const s6 = S(6)
  const X0 = H.t ? -4.6 : -4.0
  const k5: Kl[] = [
    kl(s5, K.pulpit, { az: -24, el: 30, dm: 0.9 }),
    kl(mal + 0.3, K.czujnik, { az: -20, el: 27, d: 19, cel: [X0 + 1.4, H.CZUJ[1] + 0.6, H.CZUJ[2]] }),
    kl(prw, K.czujnik, { az: -14, el: 28, d: 23, cel: [-1.2, H.CZUJ[1] + 0.8, H.CZUJ[2]] }),
    kl(s6, K.czujnik, { az: -8, el: 25, d: 22, cel: [CX - 0.2, H.CZUJ[1] + 0.9, H.CZUJ[2]] }),
  ]
  const suw = (t: number) => lerp(X0, CX, k(t, prw + 0.1, srd + 0.1, IO))
  B.ujecie({
    od: s5,
    krag: { p: H.CZUJ, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      d.barwiaca({})
      const x = suw(t)
      const u = unies(k(t, s5 + 0.1, s5 + 0.9, IO))
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: u })
      const o = czujnikNa(d, H, x)
      const z = k(t, srd - 0.05, srd + 0.15)
      d.promien(o, wys(1), miesz(CZERWONY, ZIELONY, z), k(t, s5 + 0.9, s5 + 1.2))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czujnik', [X0, H.CZUJ[1] + 0.1, H.CZUJ[2]], mal - 0.05, T(5, 'przy') + 0.1, 280, 150)
  B.napis('etykiety z przerwami: czujnik na środku', T(5, 'przy') - 0.05, s6 - 0.1)
  B.dz('szum', s5, 0.35)
  B.dz('dotyk', mal, 0.6)
  B.dz('nasun', prw + 0.15, 0.7)
  B.dz('klik', srd + 0.1, 0.8)

  // ═════ 6. Czarny znacznik: czujnik dokładnie pod nim ═════
  const cza = T(6, 'czarny')
  const ust = T(6, 'ustaw')
  const dok = T(6, 'pod')
  const s7 = S(7)
  const XZ = -2.7
  const U6 = unies(1, H.t ? 24 : 30)
  const NC = nadCzujnikiem(H, U6)
  const PZ = NC.s + 5.4 // znacznik stoi dokładnie nad czujnikiem
  const k6: Kl[] = [
    kl(s6, K.czujnik, { az: -4, el: 8, d: 32, cel: [-1, H.CZUJ[1] + 2.6, H.CZUJ[2]] }),
    kl(cza + 0.3, K.czujnik, { az: -12, el: 5, d: 27, cel: [-1.6, H.CZUJ[1] + 2.4, H.CZUJ[2]] }),
    kl(ust, K.czujnik, { az: -14, el: 6, d: 25, cel: [-1.4, H.CZUJ[1] + 2.0, H.CZUJ[2]] }),
    kl(s7, K.czujnik, { az: -18, el: 9, d: 22, cel: [XZ + 0.4, H.CZUJ[1] + 1.7, H.CZUJ[2]] }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: [CX, H.CZUJ[1], H.CZUJ[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6)
      d.otworz(1)
      d.barwiaca({})
      d.etykiety({ posuw: PZ, wystaje: 0.5, druk: 'puste', tor: U6 })
      znaczniki(d, 0, 3, PZ, 0.5, XZ, U6)
      const x = lerp(CX, XZ, k(t, ust + 0.1, dok + 0.1, IO))
      const o = czujnikNa(d, H, x)
      const z = k(t, dok, dok + 0.2)
      d.promien(o, NC.h, miesz(CZERWONY, ZIELONY, z), 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czarny znacznik', pktTasmy(H, NC.s, XZ, -0.03, U6), cza - 0.05, ust - 0.12, -270, -120)
  B.napis('czujnik pod znacznikiem', ust - 0.05, s7 - 0.1)
  B.dz('dotyk', cza, 0.6)
  B.dz('nasun', ust + 0.15, 0.7)
  B.dz('klik', dok + 0.1, 0.8)

  // ═════ 7. Suchy patyczek na czujniku, prowadnice do rolki, pokrywa ═════
  const suc = T(7, 'suchym')
  const dos = T(7, 'dosuń')
  const zam = T(7, 'zamknij')
  const s8 = S(8)
  const ZAT = zam + 0.72
  const k7: Kl[] = [
    kl(s7, K.czujnik, { az: -16, el: 20, d: 20, cel: [CX, H.CZUJ[1] + 0.9, H.CZUJ[2]] }),
    kl(dos - 0.35, K.czujnik, { az: -20, el: 22, d: 19, cel: [CX, H.CZUJ[1] + 0.8, H.CZUJ[2]] }),
    kl(dos + 0.35, K.rolka, { az: -24, el: 42, dm: 0.96 }),
    kl(zam - 0.1, K.rolka, { az: -30, el: 38, dm: 1.0 }),
    kl(zam + 0.5, K.calosc, { dm: 1.02 }),
    kl(s8 + 0.2, K.calosc, { dm: 0.96 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: [XZ, H.CZUJ[1], H.CZUJ[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.barwiaca({})
      if (t < zam) d.otworz(1)
      else zamknijKlape(d, t, zam, ZAT)
      const w = 1 - k(t, dos - 0.3, dos + 0.35, IO)
      d.etykiety({ posuw: 0.2, wystaje: 0.5, druk: 'puste', tor: unies(w) })
      d.prowadnice(SZER / 2 + 0.03 + 1.5 * (1 - k(t, dos + 0.2, T(7, 'rolki') + 0.15, IOQ)))
      czujnikNa(d, H, CX)
      czyscCzujnik(d, H, t, s7 + 0.45, dos - 0.4, CX)
      led(d, 'r', t < ZAT ? bl(t) : 0)
      if (t >= ZAT) led(d, 'g', k(t, ZAT, ZAT + 0.08))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('suchy patyczek', suc - 0.1, dos - 0.16)
  B.napis('prowadnice do rolki', dos - 0.02, zam - 0.12)
  B.dz('dotyk', s7 + 0.5, 0.5)
  B.dz('dotyk', s7 + 1.1, 0.4)
  B.dz('nasun', dos + 0.2, 0.7)
  B.dz('klik', T(7, 'rolki') + 0.15, 0.7)
  B.dz('pokrywa', zam + 0.2, 0.6)
  B.dz('uderzenie', ZAT, 0.9)

  // ═════ 8. Kalibracja: przycisk ze strzałką do dwóch błysków ═════
  const trz = T(8, 'przytrzymaj')
  const raz = T(8, 'raz')
  const dwa = T(8, 'dwa')
  const pus = T(8, 'puść')
  const s9 = S(9)
  const G = [[raz], [dwa + 0.05, dwa + 0.42]]
  const k8: Kl[] = [
    kl(s8, K.calosc, { az: -20, el: 30, dm: 0.92 }),
    kl(trz + 0.1, K.panel, { dm: 0.98, cel: [K.panel.cel[0], K.panel.cel[1] + 0.6, K.panel.cel[2]] }),
    kl(raz, K.panel, { dm: 0.9, cel: [K.panel.cel[0], K.panel.cel[1] + 0.6, K.panel.cel[2]] }),
    kl(pus, K.panel, { dm: 0.86, cel: [K.panel.cel[0], K.panel.cel[1] + 0.6, K.panel.cel[2]] }),
    kl(s9 + 0.2, K.przod, { az: -14, el: 22, dm: 0.86 }),
  ]
  B.ujecie({
    od: s8,
    krag: { p: H.GUZ.feed, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      d.barwiaca({})
      const w = trzymaj(t, trz, pus)
      d.wcisnij('feed', w)
      led(d, 'g', t < trz ? 1 : t < pus + 0.1 ? blyskG(t, G) : k(t, pus + 0.1, pus + 0.2))
      const p = bieg(t, pus + 0.2, s9 + 0.4, 9)
      d.etykiety({ posuw: 0.2 + p, wystaje: 0.5 + p, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('drukarka mierzy etykiety', T(8, 'zmierzyć') - 0.1, trz - 0.12)
  B.napis('przytrzymaj do dwóch błysków', trz - 0.02, pus + 0.42)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: raz - 0.45, doo: pus + 0.46, el: (t) => <Grupy t={t} od={raz - 0.45} doo={pus + 0.46} G={G} cel={1} kon={pus} /> })
  B.dz('klik', trz, 0.8)
  for (const a of G.flat()) B.dz('lampka', a, 0.7)
  B.dz('klik', pus, 0.7)
  B.dz('druk', pus + 0.2, 0.35, { dl: s9 + 0.2 - pus })

  // ═════ 9. Zielona dioda: zalanie i GOTOWE pół sekundy po starcie sceny (mocne wejście muzyki) ═════
  const MOC = s9 + 0.5
  const s10 = S(10)
  const zgl = T(10, 'zgłoś')
  const k9: Kl[] = [
    kl(s9 - 0.1, K.dioda, { dm: 0.7 }),
    kl(MOC - 0.16, K.dioda, { dm: 0.95 }),
    kl(MOC + 0.26, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 - 0.12, K.przod, { az: -4, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(s10 + 0.3, K.panel, { el: 46, dm: 1.0 }),
    kl(zgl + 0.1, K.panel, { az: -2, el: 42, dm: 0.92 }),
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    d.barwiaca({ posuw: 0 })
    if (t > s10 + 0.02) led(d, 'r', bl(t, s10))
    else led(d, 'g')
    const p = bieg(t, MOC + 0.1, s10 - 0.2, 10)
    d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.4 + p), druk: 'druk' })
    s9w(d, c, oknoSlowa(t, MOC - 0.08, s10 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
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

export const Zd220dBrakEtykiet = utworzFilm('ZD220d', brak)
export const Zd220tBrakEtykiet = utworzFilm('ZD220t', brak)
export const Zd230dBrakEtykiet = utworzFilm('ZD230d', brak)
export const Zd230tBrakEtykiet = utworzFilm('ZD230t', brak)
