import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, lot, type Kl } from '../zt231/Film'
import { zaokr } from '../zt231/model'
import { GILZA_T, torEtykiet, torTasmy } from './etykiety'
import { SZER, SZER_T, type DrukarkaFilm } from './film'
import { KON_G, WYC, pochyl, samaTasma, sprezyna, tasma, trzpienie, wyciecia } from './gilza'
import { Kolem, LukStrzalka, Miarka, Pomocnicza, Przekroj, Strzala, Svg, Wymiar, naBarwiacej, type P2 } from './gilzaNakladki'
import { lukNawijania, rama, zaGilze } from './tasmaRama'
import { ZIEL, ZOLTE, bry, haslo, kl, led, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, utworzFilm, wcis, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'

// Taśma barwiąca się marszczy, na etykietach ukośne kreski (GK420t, GC420t).
// Motyw: ta sama wstęga taśmy barwiącej, na początku w ukośnych fałdach. Każdy krok ją prostuje, a kreski na wydruku znikają razem z fałdami.
// Instrukcje GK420t i GC420t: „Loading Transfer Ribbon”, „Ribbon Overview” (wycięcia w gilzie, stare gilzy z wycięciami tylko z jednej strony są
// za duże i blokują rolkę odbiorczą, taśma szersza niż etykiety, prawa strona, potem lewa, pokrętło do tyłu, przycisk wysuwu prostuje taśmę po co najmniej 10 cm).

const RZ = 1.6
const RN = 1.5

// ───────────────────────── stara gilza: wycięcia tylko z lewej, większa średnica ─────────────────────────

/** promień zewnętrzny i otworu; nowe gilzy mają 0,98 i 0,72 cm */
const [STG, STO] = [1.26, 1.0]
const STARE = new WeakMap<DrukarkaFilm, THREE.Group>()
/** gilza starszego typu, środek w początku układu, oś wzdłuż x; po każdej klatce znika */
const staraGilza = (d: DrukarkaFilm): THREE.Group => {
  const j = STARE.get(d)
  if (j) return j
  const G = new THREE.Group()
  const mat = new THREE.MeshStandardMaterial({ color: '#9C7A55', roughness: 0.9, side: THREE.DoubleSide })
  const dodaj = (g: THREE.BufferGeometry, x = 0) => {
    const m = new THREE.Mesh(g, mat)
    m.castShadow = m.receiveShadow = true
    m.position.x = x
    G.add(m)
    return m
  }
  const x0 = -KON_G + WYC.gl // dotąd sięgają wycięcia
  for (const R of [STG, STO]) dodaj(new THREE.CylinderGeometry(R, R, KON_G - x0, 96, 1, true).rotateZ(-Math.PI / 2), (KON_G + x0) / 2)
  for (const x of [x0, KON_G]) dodaj(new THREE.RingGeometry(STO, STG, 96, 1).rotateY(Math.PI / 2), x)
  const w = WYC.sz / 2
  for (const zn of [1, -1]) {
    const [a1, a0] = [Math.asin(w / STG), Math.asin(w / STO)]
    const P: P2[] = []
    for (let i = 0; i <= 40; i++) { const a = a1 + ((Math.PI - 2 * a1) * i) / 40; P.push([STG * Math.cos(a), zn * STG * Math.sin(a)]) }
    for (let i = 40; i >= 0; i--) { const a = a0 + ((Math.PI - 2 * a0) * i) / 40; P.push([STO * Math.cos(a), zn * STO * Math.sin(a)]) }
    const f = 0.012
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y))), { depth: WYC.gl - f, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: 2, curveSegments: 8 })
    const m = dodaj(g.rotateY(Math.PI / 2), x0)
    m.scale.set(-1, 1, -1)
  }
  G.visible = false
  d.g.add(G)
  d.poZeruj.push(() => { G.visible = false; G.rotation.set(0, 0, 0) })
  STARE.set(d, G)
  return G
}

/** o ile cm posuw taśmy wyprzedza posuw etykiet, żeby fałda i kreska spotykały się w linii grzejnej */
const FAZA = 2.354

const marszczenieTasmy = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K } = H
  const { dol, gora } = H.TRZP
  const { W, M, D, odGory } = rama(H)
  const b = bry(H.odm)
  const T0 = torTasmy(b, RZ, RN)
  const TE = torEtykiet(b, 5, 1)
  const barw = (d: DrukarkaFilm, p: number, zm: number, o: Parameters<DrukarkaFilm['barwiaca']>[0] = {}) => {
    tasma(d, { rz: RZ, rn: RN, posuw: p + FAZA, zm, ...o })
    wyciecia(d)
    trzpienie(d)
  }
  /** mechanizm bez klapy: widać taśmę od rolki do linii grzejnej i wychodzącą etykietę */
  const mechanizm = (d: DrukarkaFilm, p: number, zm: number, kreski: number, wystaje = 5.6, od = -1e6) => {
    d.klapa.visible = false
    barw(d, p, zm)
    d.etykiety({ posuw: p, wystaje, druk: 'druk' })
    d.wydruk.kreski(kreski, 1.9, od)
  }
  /** punkt taśmy (s cm toru, x od osi) przy opuszczonym wózku */
  const naDole = (s: number, x: number): V3 => H.naWozku(naBarwiacej(H, RZ, RN, s, x), 0)
  const LINIA: V3 = [0, TE.p(TE.druk)[1], TE.p(TE.druk)[0]]
  const DR = Easing.bezier(0.3, 0, 0.3, 1)

  // ═════ 1. Fałdy rosną na taśmie; drukarka bez klapy; czerwone zalanie i słowo; ukośne kreski na etykiecie ═════
  const nz = nazwaNaStart(B, T(1, 'marszczy') - 0.34, { N: 1.6 })
  const two = nz.N + 1.2
  const mar = T(1, 'marszczy')
  const ety = T(1, 'etykietach')
  const uko = T(1, 'ukośne')
  const ZAL = mar - 0.34
  const s2 = S(2)
  const V1 = 5.4
  const p1 = (t: number) => 40 + V1 * t
  const zm1 = (t: number) => lerp(0.35, 1, k(t, nz.N, two + 0.5, Easing.bezier(0.3, 0, 0.4, 1)))
  const k1a: Kl[] = [
    { t: nz.N - 0.05, az: 26, el: 5, d: D(13), cel: W(0.8, 26.2, -3.4), fov: 28 },
    { t: two + 0.4, az: 6, el: 12, d: D(25), cel: W(0, 25.6, -4.6), fov: 28 },
  ]
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, nz.kad)
      led(d, 'g')
      d.etykiety({ posuw: 30, wystaje: 2, druk: 'druk' })
      nz.rys(d, c, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.ujecie({
    od: nz.N,
    krag: { p: [0, H.YG * 0.72, 0], dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k1a)
      d.otworz(1)
      samaTasma(d)
      barw(d, p1(t), zm1(t))
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: W(0, 25, -6), cienR: 14 }) }
    },
  })
  const k1b: Kl[] = [
    { t: two, az: 30, el: 26, d: D(56), cel: M(0, 9.6, 2), fov: 27 },
    { t: ZAL + 0.4, az: 4, el: 15, d: D(38), cel: M(0, 9.2, 5), fov: 27 },
  ]
  B.ujecie({
    od: two,
    krag: { p: W(0, 25.6, -4.4), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1b)
      mechanizm(d, p1(t), zm1(t), 1)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const k1: Kl[] = [
    kl(ZAL, K.przod, { el: 10, dm: 1.42, cel: [0, H.YG * 0.69, 0] }),
    kl(ety + 0.12, K.przod, { az: -6, el: 9, dm: 1.37, cel: [0, H.YG * 0.69, 0] }),
    kl(uko - 0.02, K.wylot, { az: -16, el: 30, dm: 0.9 }),
    kl(s2 + 0.3, K.wylot, { az: -6, el: 34, dm: 0.74, cel: [0, H.WYL[1] - 1.35, H.WYL[2] + 2.4] }),
  ]
  const s1 = haslo({ tx: 'MARSZCZENIE TAŚMY', ref: lot(ety, k1, { dryf: 0 }), szer: 0.84 })
  const STOP1 = s2 - 0.5
  const pw = (t: number) => bieg(t, ZAL, STOP1, 6.4)
  const Q1 = 30 + pw(uko - 0.42) // od tego centymetra na wydruku są kreski
  B.ujecie({
    od: ZAL,
    krag: { p: LINIA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1)
      const p = 30 + pw(t)
      led(d, 'g')
      d.etykiety({ posuw: p, wystaje: Math.min(9.5, 2 + pw(t)), druk: 'druk' })
      d.wydruk.kreski(1, 1.9, Q1)
      s1(d, c, oknoSlowa(t, ZAL + 0.2, ety + 0.3), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.2, ZAL + 0.46, OUT)) })
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.napis('ukośne kreski', uko - 0.04, s2 - 0.04)
  B.dz('szum', nz.N, 0.4)
  B.dz('marszcz', nz.N + 0.4, 0.8)
  B.dz('szum', two + 0.05, 0.4)
  B.dz('druk', two + 0.2, 0.35, { dl: ZAL - two - 0.1 })
  B.dz('uderzenie', ZAL + 0.2, 1)
  B.dz('druk', ZAL + 0.5, 0.35, { dl: STOP1 - ZAL - 0.5 })
  B.dz('szum', ety + 0.35, 0.4)

  // ═════ 2. Zbliżenie linii grzejnej: fałda przechodzi w jasną kreskę; przekrój: pod fałdą farba nie dotyka etykiety ═════
  const far = T(2, 'farba')
  const dot = T(2, 'dotyka')
  const zos = T(2, 'zostaje')
  const jas = T(2, 'jasny')
  const s3 = S(3)
  const PRZ = far - 0.14
  const k2: Kl[] = [
    { t: s2, az: -24, el: 34, d: D(27), cel: M(0.4, 9.4, 9), fov: 27 },
    { t: PRZ + 0.4, az: -12, el: 27, d: D(17), cel: M(1.2, 8.8, 9.8), fov: 27 },
  ]
  const p2 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k2)
    mechanizm(d, 60 + 4.2 * (t - s2), 1, 1, 6.5)
    return c
  }
  B.ujecie({ od: s2, krag: { p: [0.6, H.WYL[1] - 1.95, H.WYL[2] + 3.2], dl: 0.36 }, poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c, { cienR: 18 }) } } })
  const kPrz = kl(PRZ, K.przod, {})
  const KOL: V3 = M(1.6, 9.2, 10)
  B.ujecie({
    od: PRZ,
    krag: { p: KOL, dl: 0.36 },
    poza: (d) => {
      const c = lot(PRZ, [kPrz], { dryf: 0 })
      d.otworz(1)
      samaTasma(d)
      d.barwiaca(null)
      return { kadr: c, ust: swiatlo(c, { podloga: false }) }
    },
  })
  B.N.push({
    od: PRZ,
    doo: s3 + 0.4,
    poza: (d, t) => { const c = p2(d, t); return { kadr: c, ust: swiatlo(c) } },
    el: (t, c) => (
      <Kolem t={t} we={PRZ} a={naEkran(c, KOL) as P2} da={0.36} wy={s3} b={[960, 540]} db={0.36}>
        <Przekroj
          fa={lerp(0.12, 1, k(t, PRZ + 0.1, dot + 0.05, IOQ)) + 0.02 * drga(t, dot + 0.05, 5, 6)}
          luz={k(t, dot - 0.02, dot + 0.3, OUT) * (1 - k(t, zos - 0.2, zos))}
          zd={k(t, zos - 0.02, zos + 0.62, DR)}
          pod={k(t, jas - 0.05, jas + 0.3, OUT)}
          opis={k(t, PRZ + 0.3, PRZ + 0.55, OUT)}
          sk={lerp(0.96, 1.06, k(t, PRZ, s3 + 0.3, (x) => x))}
        />
      </Kolem>
    ),
  })
  B.napis('farba nie dotyka etykiety', dot - 0.06, zos - 0.04)
  B.dz('druk', s2 + 0.1, 0.35, { dl: PRZ - s2 })
  B.dz('szum', PRZ, 0.4)
  B.dz('marszcz', PRZ + 0.3, 0.7)
  B.dz('klik', dot, 0.6)
  B.dz('oderwij', zos + 0.1, 0.7)
  B.dz('klik', jas, 0.6)

  // ═════ 3. Klapa w górę, pokrętło z lewej do tyłu: fałdy znikają, taśma gładka i napięta ═════
  const otw = T(3, 'otwórz')
  const obr = T(3, 'obróć')
  const pok = T(3, 'pokrętło')
  const gla = T(3, 'gładka')
  const NAP = T(3, 'napięta') + 0.05
  const s4 = S(4)
  const k3: Kl[] = [
    kl(s3, K.przod, { az: -6, el: 15, dm: 1.0 }),
    kl(otw + 0.2, K.przod, { az: -2, el: 15, dm: 1.0, cel: [0, H.YG * 0.6, 1] }),
    // pokrętło nawijania: w GK420t na górnym trzpieniu w głębi (widać je z góry), w GC420t na zewnątrz lewej ścianki
    ...(H.gk
      ? [
          kl(obr - 0.02, K.tasma, { az: -10, el: 26, dm: 0.72, cel: W(0, 25.6, -6) }),
          kl(pok + 0.1, K.tasma, { az: 20, el: 44, dm: 0.6, cel: [-3.4, gora[1] - 1.1, gora[2] + 2.2] }),
          kl(gla - 0.1, K.tasma, { az: 16, el: 36, dm: 0.6, cel: W(-1.6, 26.2, -6.6) }),
        ]
      : [
          kl(obr - 0.02, K.tasma, { az: -20, el: 10, dm: 0.74, cel: W(0, 25.4, -5.5) }),
          kl(pok + 0.1, K.tasma, { az: -38, el: 16, dm: 0.62, cel: [-1.6, gora[1] + 0.2, gora[2] + 1.2] }),
          kl(gla - 0.1, K.tasma, { az: -30, el: 13, dm: 0.6, cel: [-1.0, gora[1], gora[2] + 0.8] }),
        ]),
    kl(s4 + 0.3, K.tasma, { az: 4, el: 11, dm: 0.62, cel: W(0, 25.8, -5) }),
  ]
  const kr3 = (t: number) => k(t, pok - 0.2, gla + 0.35, Easing.bezier(0.35, 0, 0.35, 1))
  B.ujecie({
    od: s3,
    krag: { p: kPrz.cel, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      otworzKlape(d, t, otw, otw + 0.75)
      led(d, 'g')
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      const n = kr3(t)
      const zm = 1 - k(n, 0.12, 0.97, (x) => x)
      const dr = t > NAP ? drga(t, NAP, 8, 7) : 0
      if (zm > 0.004 || t < pok) barw(d, 80 + 11 * n, zm)
      else {
        tasma(d, { rz: RZ, rn: RN, posuw: 91 + FAZA, zwis: Math.abs(dr) > 0.02 ? (_, s) => 0.1 * dr * Math.sin(Math.PI * clamp01(s / (T0.druk * 0.9))) : undefined })
        wyciecia(d)
        trzpienie(d)
      }
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('otwórz pokrywę', otw - 0.05, obr - 0.2)
  B.napis('pokrętło do tyłu', pok - 0.1, gla - 0.2, { x: 1240 })
  B.napis('gładka i napięta', gla - 0.05, s4 - 0.1)
  B.N.push({ od: obr, doo: gla + 0.2, el: (t, c) => <LukStrzalka kadr={c} P={lukNawijania(H)} u={k(t, pok - 0.2, pok + 0.4, IO)} o={1 - k(t, gla - 0.3, gla - 0.05)} /> })
  B.dz('pokrywa', otw + 0.1, 0.8)
  B.dz('szum', obr - 0.1, 0.35)
  B.dz('pokretlo', pok, 0.8)
  B.dz('pokretlo', pok + 0.75, 0.8)
  B.dz('marszcz', pok + 0.4, 0.4)
  B.dz('napiecie', NAP, 1)

  // ═════ 4. Fałdy wracają (żółte zalanie); taśma wychodzi z drukarki; wycięcia dobre i wytarte; wytarta gilza ślizga się na trzpieniu ═════
  const dal4 = T(4, 'marszczy')
  const wyj = T(4, 'wyjmij')
  const obe = T(4, 'obejrzyj')
  const wyc = T(4, 'wycięcia')
  const wyt = T(4, 'wytarte')
  const sli = T(4, 'ślizgają')
  const trz = T(4, 'trzpieniu')
  const s5 = S(5)
  const WYJ = wyj - 0.16
  const k4a: Kl[] = [
    { t: s4, az: -20, el: 24, d: D(46), cel: M(0, 9.4, 4), fov: 27 },
    { t: WYJ + 0.4, az: -8, el: 21, d: D(35), cel: M(0, 8.8, 6), fov: 27 },
  ]
  const p4 = (t: number) => 60 + 6 * (t - s4)
  B.ujecie({
    od: s4,
    krag: { p: W(0, 25.6, -4.6), dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k4a)
      const zm = 0.95 * k(t, s4 + 0.1, dal4 + 0.35, IO)
      mechanizm(d, p4(t), zm, 1, 6.4, p4(s4 + 0.35))
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const k4b: Kl[] = [
    kl(WYJ, K.tasma, { az: -16, el: 14, dm: 0.92, cel: W(0, 24.8, -5) }),
    kl(obe + 0.5, K.tasma, { az: -34, el: 12, dm: 0.92, cel: W(0, 25.4, -4) }),
  ]
  B.ujecie({
    od: WYJ,
    krag: { p: naDole(13, 0), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4b)
      d.otworz(1)
      led(d, 'g')
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      barw(d, 90, 0.5)
      trzpienie(d, { gora: 0, dol: 0 })
      // taśma jest już przed głowicą i dalej się wysuwa (rolki nie przechodzą przez belkę głowicy)
      const g = lerp(0.44, 1, k(t, WYJ, obe + 0.35, Easing.bezier(0.3, 0.1, 0.5, 1)))
      d.kalka.position.set(-5 * g, 3 * g, 25 * g)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  // dwie gilzy lewym końcem do kamery: dobra z lewej, wytarta z prawej
  const SR: V3 = [-KON_G, 25, -8]
  const AZ4 = -62
  const [px, pz] = [Math.cos((AZ4 * Math.PI) / 180), -Math.sin((AZ4 * Math.PI) / 180)] // kierunek „w prawo” na ekranie
  const G4 = 1.75
  const k4c: Kl[] = [
    { t: obe - 0.05, az: AZ4 - 8, el: 10, d: 16.5, cel: SR, fov: 28 },
    { t: wyt - 0.05, az: AZ4, el: 12, d: 13.2, cel: SR, fov: 28 },
    { t: sli + 0.3, az: AZ4 + 4, el: 13, d: 10.2, cel: [SR[0] + px * 1.0, SR[1], SR[2] + pz * 1.0], fov: 28 },
  ]
  const GIL = (i: 'gora' | 'dol'): V3 => { const zn = i === 'gora' ? -1 : 1; return [zn * px * G4, SR[1], SR[2] + zn * pz * G4] }
  const kat4 = (t: number, i: 'gora' | 'dol') => lerp(i === 'gora' ? -1.5 : -2.1, i === 'gora' ? -0.16 : -0.3, k(t, obe - 0.05, wyc + 0.5, OUT))
  const wciecie = (i: 'gora' | 'dol', t: number): V3 => { const [x, y, z] = GIL(i); const a = kat4(t, i); return [x - KON_G + 0.27, y - 0.97 * Math.sin(a), z + 0.97 * Math.cos(a)] }
  B.ujecie({
    od: obe - 0.05,
    krag: { p: W(0, 25.6, -3), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4c)
      d.otworz(1)
      samaTasma(d)
      d.barwiaca({ rz: GILZA_T, rn: GILZA_T, folia: false })
      wyciecia(d, 'dol')
      for (const i of ['gora', 'dol'] as const) {
        const [x, y, z] = GIL(i)
        const o = i === 'gora' ? gora : dol
        pochyl(d, i, [x, y - o[1], z - o[2]], { obr: kat4(t, i) })
      }
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: SR, cienR: 9 }) }
    },
  })
  B.podpis('dobre wycięcie', (t) => wciecie('gora', t), wyc + 0.1, sli - 0.2, -330, 250)
  B.podpis('wytarte', (t) => wciecie('dol', t), wyt - 0.05, sli + 0.02, 330, 250)
  // wytarta gilza na trzpieniu, który jest z przodu (GK420t: podający, GC420t: odbiorczy): koło się kręci, gilza stoi i tylko podskakuje
  const ZP = odGory ? 'gora' : 'dol'
  const OP = odGory ? gora : dol
  const k4d: Kl[] = [
    { t: sli - 0.02, az: 40, el: odGory ? 18 : 12, d: 17, cel: [-5.0, OP[1], OP[2]], fov: 28 },
    { t: s5 + 0.3, az: 28, el: odGory ? 16 : 10, d: 13, cel: [-5.2, OP[1], OP[2]], fov: 28 },
  ]
  const obK = (t: number) => -2.7 * (t - sli)
  B.ujecie({
    od: sli - 0.02,
    krag: { p: (t) => wciecie('dol', t), dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k4d)
      d.otworz(1)
      led(d, 'g')
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      d.barwiaca(odGory ? { rz: 1.95, rn: GILZA_T, folia: false, posuw: 0 } : { rz: GILZA_T, rn: RN, folia: false, posuw: 0 })
      wyciecia(d, ZP)
      const f = ((-obK(t) % Math.PI) + Math.PI) % Math.PI // co pół obrotu żeberko mija wycięcie
      const skok = Math.exp(-(((f - 0.35) / 0.22) ** 2))
      pochyl(d, ZP, [0.42 - 0.2 * skok, 0, 0], { obr: -0.35 - 0.16 * Math.sin(Math.PI * clamp01(f / 0.7)) })
      sprezyna(d, ZP, 0.42 - 0.2 * skok)
      trzpienie(d, odGory ? { gora: obK(t), dol: -0.4 } : { gora: -0.4, dol: obK(t) })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('trzpień', [-6.55, OP[1] + 0.8, OP[2] + 1.0], trz - 0.3, s5 - 0.1, -330, -90)
  B.napis('wytarte wycięcia się ślizgają', sli + 0.12, s5 - 0.12)
  B.dz('szum', s4, 0.4)
  B.dz('druk', s4 + 0.3, 0.35, { dl: WYJ - s4 - 0.3 })
  B.dz('marszcz', dal4, 0.7)
  B.dz('kaseta', wyj + 0.1, 0.7)
  B.dz('klik', wyc + 0.15, 0.6)
  B.dz('klik', wyt, 0.6)
  B.dz('szum', sli, 0.35)
  for (const i of [0, 1, 2]) if (sli + 0.13 + (i * Math.PI) / 2.7 < s5 - 0.1) B.dz('pokretlo', sli + 0.13 + (i * Math.PI) / 2.7, 0.5)

  // ═════ 5. Dobra gilza ma wycięcia z obu stron; starsza tylko z jednej i jest grubsza; na trzpieniu odbiorczym blokuje nawijanie ═════
  const wyc5 = T(5, 'wycięcia')
  const obu = T(5, 'obu')
  const star = T(5, 'starsze')
  const jed = T(5, 'jednej')
  const duz = T(5, 'duże')
  const blo = T(5, 'blokują')
  const s6 = S(6)
  const [Y5, Z5] = [25, -8]
  const YO = [Y5 + 1.75, Y5 - 1.75] // dobra gilza nad starszą
  const BLK = blo - 0.16
  const k5: Kl[] = [
    { t: s5, az: -30, el: 9, d: 27, cel: [0, YO[0] - 0.7, Z5], fov: 28 },
    { t: obu + 0.2, az: -12, el: 7, d: 25.5, cel: [0, YO[0] - 0.9, Z5], fov: 28 },
    { t: star + 0.2, az: 2, el: 6, d: 26, cel: [0, Y5 - 0.1, Z5], fov: 28 },
    { t: jed + 0.12, az: -6, el: 5, d: 25, cel: [0, Y5 - 0.1, Z5], fov: 28 },
    { t: duz, az: -76, el: 3, d: 17.5, cel: [-KON_G + 0.6, Y5 + 0.35, Z5], fov: 28 },
    { t: BLK + 0.4, az: -82, el: 2, d: 16.5, cel: [-KON_G + 0.3, Y5 + 0.35, Z5], fov: 28 },
  ]
  const we5 = (t: number) => 1 - k(t, star - 0.14, star + 0.42, OUT)
  B.ujecie({
    od: s5,
    krag: { p: [-5.2, dol[1], dol[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.otworz(1)
      samaTasma(d)
      d.barwiaca({ rz: GILZA_T, rn: GILZA_T, folia: false, rolka: false })
      wyciecia(d)
      const w = 1 - k(t, s5, s5 + 0.62, OUT)
      pochyl(d, 'gora', [0, YO[0] - gora[1], Z5 - gora[2]], { obr: -1.5 * w })
      const G = staraGilza(d)
      G.visible = we5(t) < 1
      G.position.set(-24 * we5(t), YO[1], Z5)
      G.rotation.x = -2.2 * we5(t)
      return { kadr: c, ust: swiatlo(c, { podloga: false, cienCel: [0, Y5, Z5], cienR: 14 }) }
    },
  })
  const kon5 = (i: 0 | 1, s: 1 | -1): V3 => [s * (KON_G - 0.26), YO[i], Z5 + (i ? STG : GILZA_T)]
  B.podpis('wycięcie', kon5(0, -1), wyc5 + 0.1, star - 0.1, -150, -250, { tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('wycięcie', kon5(0, 1), obu - 0.1, star - 0.1, 150, -250, { tlo: ZIEL, kol: '#FFFFFF' })
  B.napis('wycięcia z obu stron', obu - 0.05, star - 0.06)
  B.podpis('brak wycięcia', kon5(1, 1), T(5, 'tylko') + 0.05, jed + 0.36, 90, 230, { tlo: CZERW, kol: '#FFFFFF' })
  B.napis('starsze: wycięcie z jednej strony', star + 0.1, duz - 0.34)
  // średnica dobrej gilzy przeniesiona w dół: starsza wystaje poza linie
  const brz = (c: Kadr, i: 0 | 1, R: number): [P2, P2] => [-1, 1].map((s) => naEkran(c, [-KON_G, YO[i], Z5 + s * R]) as P2) as [P2, P2]
  B.N.push({
    od: duz - 0.3,
    doo: BLK + 0.02,
    el: (t, c) => {
      const [a, e] = brz(c, 0, GILZA_T)
      const [f, g] = brz(c, 1, STG)
      const [a2, e2] = brz(c, 1, GILZA_T)
      const u = k(t, duz - 0.2, duz + 0.14, IO)
      return (
        <Svg o={1 - k(t, BLK - 0.14, BLK)}>
          <Pomocnicza a={a} b={a2} u={u} kol={ZIEL} />
          <Pomocnicza a={e} b={e2} u={u} kol={ZIEL} />
          <Wymiar a={a} b={e} u={k(t, duz - 0.28, duz, OUT)} kol={ZIEL} gr={11} />
          <Wymiar a={f} b={g} u={k(t, duz + 0.02, duz + 0.3, OUT)} kol={CZERW} gr={11} />
        </Svg>
      )
    },
  })
  B.napis('za duża średnica', duz - 0.24, BLK - 0.02)
  // starsza gilza na trzpieniu odbiorczym: wisi krzywo, rusza z trzpieniem, zacina się i dalej już tylko drży
  const STAJE = BLK + 0.72
  const k5b: Kl[] = [
    { t: BLK, az: 44, el: 27, d: D(20), cel: [-3.4, gora[1] + 0.3, gora[2]], fov: 28 },
    { t: s6 + 0.3, az: 36, el: 24, d: D(16.5), cel: [-3.8, gora[1] + 0.3, gora[2]], fov: 28 },
  ]
  B.ujecie({
    od: BLK,
    krag: { p: [-KON_G, YO[1], Z5], dl: 0.34 },
    poza: (d, t) => {
      const c = lot(t, k5b)
      d.otworz(1)
      led(d, 'g')
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      const pr = clamp01((t - BLK + 0.2) / (STAJE - BLK + 0.2))
      const p = 2.6 * (1 - (1 - pr) ** 1.6)
      const drz = t > STAJE ? 0.05 * drga(t, STAJE, 3.2, 11) : 0
      d.barwiaca({ rz: 1.95, folia: false, gilza: false })
      wyciecia(d)
      const ob = -p / STG + drz
      const G = staraGilza(d)
      G.visible = true
      // za duży otwór: gilza wisi na trzpieniu niecentrycznie
      G.position.set(0.1, gora[1] - 0.24 + 0.05 * Math.sin(2 * ob), gora[2])
      G.rotation.x = ob
      trzpienie(d, { gora: ob })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: BLK + 0.2, doo: s6 + 0.3, el: (t, c) => <LukStrzalka kadr={c} P={lukNawijania(H)} u={0.42 * k(t, BLK + 0.2, STAJE, OUT)} o={1 - k(t, s6 - 0.14, s6)} /> })
  B.podpis('za duża gilza', H.gk ? [-2.4, gora[1] + 0.95, gora[2] + 0.35] : [-3.6, gora[1] + 0.6, gora[2] + 0.75], STAJE - 0.02, s6 - 0.08, 330, 250, { tlo: CZERW, kol: '#FFFFFF' })
  B.napis('nawijanie zablokowane', T(5, 'nawijanie') + 0.04, s6 - 0.08)
  B.dz('szum', s5, 0.4)
  B.dz('klik', wyc5 + 0.12, 0.6)
  B.dz('klik', obu - 0.08, 0.6)
  B.dz('nasun', star, 0.5)
  B.dz('klik', T(5, 'tylko') + 0.05, 0.6)
  B.dz('szum', duz - 0.3, 0.35)
  B.dz('klik', duz + 0.05, 0.7)
  B.dz('pokretlo', BLK + 0.15, 0.7)
  B.dz('uderzenie', STAJE, 0.6)

  // ═════ 6. Taśma szersza niż etykiety (wymiary na modelu); zakładanie prosto: prawa strona, potem lewa ═════
  const tas = T(6, 'taśma')
  const sze = T(6, 'szersza')
  const ety6 = T(6, 'etykiety')
  const zal = T(6, 'załóż')
  const pra = T(6, 'prawa')
  const lew = T(6, 'potem')
  const WS = T(6, 'lewa') + 0.32
  const s7 = S(7)
  // długa ogniskowa: taśma i etykiety są prawie w tej samej odległości, więc widać prawdziwą różnicę szerokości
  const k6a: Kl[] = [
    { t: s6, az: 8, el: 30, d: D(122), cel: M(0, 9.4, 6), fov: 10 },
    { t: sze, az: 0, el: 26, d: D(92), cel: M(0, 8.3, 8), fov: 10 },
    { t: zal + 0.3, az: 0, el: 25, d: D(72), cel: M(1.6, 7.9, 8.4), fov: 10 },
  ]
  const WYS6 = 5.0
  const SE = TE.druk + 1.9 // wymiar etykiet tuż za linią druku
  const naEt = (s: number, x: number): V3 => { const [z, y] = TE.p(s); return [x, y + 0.03, z] }
  B.ujecie({
    od: s6,
    krag: { p: [0, gora[1], gora[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6a)
      d.klapa.visible = false
      tasma(d, { rz: 1.95, rn: 1.12, posuw: 20 })
      wyciecia(d)
      trzpienie(d)
      d.etykiety({ posuw: 60, wystaje: WYS6, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const S6 = torTasmy(b, 1.95, 1.12).druk + 1.1
  const na6 = (x: number): V3 => H.naWozku(naBarwiacej(H, 1.95, 1.12, S6, x), 0)
  B.N.push({
    od: s6,
    doo: zal + 0.1,
    el: (t, c) => {
      const e = (p: V3) => naEkran(c, p) as P2
      const [a, f] = [e(na6(-SZER_T / 2)), e(na6(SZER_T / 2))]
      const [g, h] = [e(naEt(SE, -SZER / 2)), e(naEt(SE, SZER / 2))]
      const y = (g[1] + h[1]) / 2 + 150
      const u = k(t, sze + 0.1, sze + 0.5, IO)
      return (
        <Svg o={1 - k(t, zal - 0.3, zal - 0.12)}>
          <Pomocnicza a={a} b={[a[0], y]} u={u} kol={ZIEL} />
          <Pomocnicza a={f} b={[f[0], y]} u={u} kol={ZIEL} />
          <Wymiar a={a} b={f} u={k(t, tas + 0.05, tas + 0.4, OUT)} kol={ZIEL} gr={12} />
          <Wymiar a={g} b={h} u={k(t, ety6 - 0.12, ety6 + 0.2, OUT)} kol={TUSZ} gr={12} />
        </Svg>
      )
    },
  })
  B.podpis('taśma', na6(2.6), tas + 0.15, zal - 0.3, 420, -170)
  B.podpis('etykiety', naEt(SE, 2.6), ety6 - 0.05, zal - 0.3, 420, 190)
  B.napis('taśma szersza niż etykiety', sze - 0.05, zal - 0.3)
  const s6b = zal - 0.2
  const k6b: Kl[] = [
    ...(odGory
      ? [
          kl(s6b, K.tasma, { az: -10, el: 14, dm: 1.06, cel: W(0, 27.0, -5) }),
          kl(pra - 0.1, K.tasma, { az: -18, el: 18, dm: 0.74, cel: [1.4, dol[1] + 1.5, dol[2] + 1.7] }),
          kl(lew + 0.05, K.tasma, { az: -6, el: 18, dm: 0.7, cel: [-0.8, dol[1] + 1.2, dol[2] + 1.7] }),
          kl(s7 + 0.3, K.tasma, { az: 2, el: 17, dm: 0.62, cel: [-1.4, dol[1] + 0.4, dol[2] + 1.7] }),
        ]
      : [
          kl(s6b, K.tasma, { az: -6, el: 7, dm: 0.94, cel: W(0, 23.8, -5) }),
          kl(pra - 0.1, K.tasma, { az: -16, el: 4, dm: 0.7, cel: W(1.6, 22.8, -6.6) }),
          kl(lew + 0.05, K.tasma, { az: -4, el: 5, dm: 0.7, cel: W(-0.4, 22.8, -7) }),
          kl(s7 + 0.3, K.tasma, { az: 4, el: 8, dm: 0.62, cel: W(-1.6, 22.8, -7) }),
        ]),
  ]
  const KATL = -0.34
  B.ujecie({
    od: s6b,
    krag: { p: LINIA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k6b)
      d.otworz(1)
      led(d, 'g')
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      const we = k(t, s6b + 0.05, pra - 0.15, Easing.bezier(0.2, 0, 0.25, 1))
      const na = k(t, pra - 0.2, pra + 0.14, IOQ)
      const leL = k(t, lew - 0.12, WS - 0.16, IOQ)
      const x = 0.55 * k(t, pra + 0.14, pra + 0.36, IO) * (1 - k(t, WS - 0.09, WS, IN))
      const ob = KATL + 1.1 * (1 - k(t, lew - 0.1, WS - 0.06, IO))
      d.barwiaca({ rz: 1.95, rn: GILZA_T, folia: false })
      wyciecia(d)
      const zg = zaGilze(we, na, leL, x)
      if (odGory) pochyl(d, 'dol', zg.p, { obr: ob, y: zg.y, z: zg.z })
      else pochyl(d, 'dol', [lerp(26, -1.6, we) * (1 - na) + x, lerp(-7, -1.4, we) * (1 - na), lerp(24, 6.4, we) * (1 - na)], { obr: ob, y: 0.5 * (1 - leL) * lerp(0.6, 1, we), z: 0.3 * (1 - leL) })
      sprezyna(d, 'dol', x)
      trzpienie(d, { gora: KATL, dol: KATL })
      d.gilzaT.rotation.x = KATL
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('najpierw prawa strona', pra - 0.24, lew - 0.06)
  B.napis('potem lewa', lew + 0.08, s7 - 0.08)
  B.dz('szum', s6, 0.35)
  B.dz('klik', tas + 0.2, 0.5)
  B.dz('klik', ety6 + 0.05, 0.5)
  B.dz('szum', s6b + 0.3, 0.4)
  B.dz('klik', pra + 0.2, 0.8)
  B.dz('nasun', lew + 0.15, 0.5)
  B.dz('uderzenie', WS, 0.6)
  B.dz('klik', WS, 1)

  // ═════ 7. Klapa w dół, trzy naciśnięcia przycisku wysuwu; dziesięć centymetrów etykiet i fałd coraz mniej ═════
  /** naciśnięcia przycisku; po ostatnim widać mechanizm */
  const NAC = [0, 1, 2].map((i) => T(7, 'przycisk') - 0.12 + 0.3 * i)
  const NACI = NAC[2]
  const pow = T(7, 'po')
  const wyp = T(7, 'wyprostuje')
  const s8 = S(8)
  const ZAT = T(7, 'pokrywę') + 0.08
  const k7: Kl[] = [
    kl(s7, K.przod, { az: 4, el: 13, dm: 1.16, cel: [0, H.YG * 0.62, 0] }),
    kl(ZAT + 0.1, K.przod, { az: -4, el: 16, dm: 1.02, cel: [0, H.YG * 0.52, 1] }),
    kl(NAC[0] - 0.16, K.panel, { dm: 0.96 }),
    kl(NACI + 0.4, K.panel, { dm: 0.86 }),
  ]
  B.ujecie({
    od: s7,
    krag: { p: [-5.2, dol[1], dol[2]], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k7)
      zamknijKlape(d, t, s7 + 0.02, ZAT)
      tasma(d, { rz: 1.95, rn: 1.12, posuw: 20 })
      wyciecia(d)
      led(d, 'g')
      d.wcisnij('feed', Math.max(...NAC.map((a) => wcis(t, a))))
      d.etykiety({ posuw: 60, wystaje: 0.6, druk: 'puste' })
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('kilka razy przycisk wysuwu', T(7, 'naciśnij') - 0.05, NACI + 0.3)
  // taśma etykiet kładzie się przed drukarką: tor z wylotu na stół
  const [ze, ye] = TE.p(0)
  const [zf, yf] = TE.p(1.4)
  const LAM = zaokr([[ze, ye], [zf, yf], [zf + 3.4, 0.06, 3.2], [zf + 34, 0.06]], 16)
  const DL = LAM.reduce<number[]>((q, p, i) => (i ? [...q, q[i - 1] + Math.hypot(p[0] - LAM[i - 1][0], p[1] - LAM[i - 1][1])] : [0]), [])
  const naStol = (s: number): [number, number] => {
    let i = 1
    while (i < DL.length - 1 && DL[i] < s) i++
    const u = (s - DL[i - 1]) / (DL[i] - DL[i - 1] || 1)
    return [lerp(LAM[i - 1][0], LAM[i][0], u), lerp(LAM[i - 1][1], LAM[i][1], u)]
  }
  const RUS = NACI + 0.42
  const KON = wyp + 0.36
  // trzy naciśnięcia, trzy kroki posuwu
  const KRO = [0, 1, 2].map((i) => lerp(RUS, KON, i / 3))
  const cm = (t: number) => KRO.reduce((q, a) => q + (10 / 3) * k(t, a, a + (0.82 * (KON - RUS)) / 3, Easing.bezier(0.4, 0, 0.45, 1)), 0)
  const k7b: Kl[] = [
    { t: NACI + 0.1, az: -16, el: 20, d: D(38), cel: M(1.4, 9.6, 5), fov: 27 },
    { t: pow + 0.3, az: -20, el: 25, d: D(42), cel: M(2.8, 8.4, 7), fov: 27 },
    { t: KON, az: -24, el: 30, d: D(46), cel: M(3.8, 7.6, 8.6), fov: 27 },
    { t: s8 + 0.4, az: -22, el: 28, d: D(44), cel: M(3.6, 7.8, 8.2), fov: 27 },
  ]
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7b)
    const p = cm(t)
    d.klapa.visible = false
    const zm = 0.95 * (1 - k(p, 1.5, 9.7, (x) => x))
    if (zm > 0.004) barw(d, 60 + p, zm)
    else {
      tasma(d, { rz: RZ, rn: RN, posuw: 60 + p + FAZA })
      wyciecia(d)
      trzpienie(d)
    }
    d.etykiety({ posuw: 60 + p, wystaje: 0.6 + p, druk: 'puste', tor: (s, T2) => (s <= 0 ? T2.p(s) : naStol(s)) })
    return c
  }
  B.ujecie({ od: NACI + 0.1, krag: { p: H.GUZ.feed, dl: 0.4 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c, { cienR: 32 }) } } })
  B.N.push({ od: NACI + 0.3, doo: s8 + 0.3, el: (t) => <Miarka c={cm(t)} doo={10} o={k(t, NACI + 0.42, NACI + 0.62) * (1 - k(t, s8 - 0.1, s8 + 0.06))} /> })
  B.napis('taśma się prostuje', wyp - 0.4, s8 - 0.08)
  B.dz('pokrywa', s7 + 0.2, 0.6)
  B.dz('uderzenie', ZAT, 0.7)
  for (const a of NAC) B.dz('klik', a, 0.9)
  for (const a of KRO) B.dz('druk', a, 0.45, { dl: (0.82 * (KON - RUS)) / 3 })
  B.dz('licznik', KON - 0.02, 0.5)
  B.dz('napiecie', wyp + 0.1, 0.5)

  // ═════ 8. Zielone zalanie, GOTOWE; z drukarki wychodzi czysta etykieta ═════
  const s9 = S(9)
  const MOC = s8 + 0.5
  const k8: Kl[] = [
    kl(MOC - 0.4, K.przod, { az: -10, el: 12, dm: 1.3, cel: [0, H.YG * 0.62, 0] }),
    kl(MOC + 0.1, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 - 0.35, K.przod, { az: -5, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
    kl(s9 + 0.3, K.wylot, { az: -12, el: 24, dm: 1.0 }),
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.6, k8, { dryf: 0 }), szer: 0.74 })
  B.ujecie({
    od: MOC - 0.4,
    krag: { p: M(0, 12, 3), dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k8)
      led(d, 'g')
      const p = bieg(t, MOC - 0.1, s9 - 0.05, 7)
      d.etykiety({ posuw: p, wystaje: Math.min(11, 1.4 + p), druk: 'druk' })
      s8w(d, c, oknoSlowa(t, MOC - 0.08, s9 - 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, c) }
    },
  })
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.3, 0.4, { dl: s9 - MOC - 0.4 })

  // ═════ 9. Fałdy wracają: głowica dociska nierówno; plansza serwisu ═════
  const dal9 = T(9, 'marszczy')
  const glo = T(9, 'głowica')
  const doc = T(9, 'dociskać')
  const nie = T(9, 'nierówno')
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { t: s9, az: 24, el: 22, d: D(44), cel: M(0, 9.4, 4.6), fov: 27 },
    { t: glo + 0.2, az: 2, el: 14, d: D(36), cel: M(0, 9.6, 5), fov: 27 },
    { t: zgl + 0.3, az: -4, el: 13, d: D(33), cel: M(0, 9.6, 5.4), fov: 27 },
  ]
  const p9 = (t: number) => 90 + bieg(t, s9 - 1, glo + 0.1, 6)
  B.ujecie({
    od: s9 - 0.02,
    krag: { p: [0, H.WYL[1] - 0.75, H.WYL[2] + 1.6], dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k9)
      mechanizm(d, p9(t), 0.95 * k(t, s9 - 0.02, dal9 + 0.3, IO), 1, 6.4, p9(s9 + 0.2))
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const strz = (x: number, dl: number): [V3, V3] => [[x, LINIA[1] + 1.1 + dl, LINIA[2] + 1.0], [x, LINIA[1] + 1.0, LINIA[2] + 0.9]]
  B.N.push({
    od: glo,
    doo: zgl + 0.03,
    el: (t, c) => {
      const e = (p: V3) => naEkran(c, p) as P2
      const [a, f] = strz(-4.1, 5.4)
      const [g, h] = strz(4.1, 2.3)
      const puls = 1 + 0.05 * Math.sin((t - doc) * 9) * k(t, doc + 0.3, doc + 0.6)
      return (
        <Svg o={1 - k(t, zgl - 0.12, zgl + 0.02)}>
          <Strzala a={e([a[0], lerp(f[1], a[1], puls), a[2]])} b={e(f)} u={k(t, doc - 0.1, doc + 0.24, OUT)} kol={CZERW} gr={40} />
          <Strzala a={e(g)} b={e(h)} u={k(t, nie - 0.12, nie + 0.2, OUT)} kol={CZERW} gr={22} />
        </Svg>
      )
    },
  })
  B.podpis('głowica', [5.6, LINIA[1] + 0.5, LINIA[2] + 0.2], glo, doc - 0.1, 330, -160)
  B.napis('nierówny docisk głowicy', doc - 0.1, zgl - 0.1)
  B.dz('szum', s9, 0.4)
  B.dz('druk', s9 + 0.2, 0.35, { dl: glo - s9 - 0.1 })
  B.dz('marszcz', dal9, 0.7)
  B.dz('prasa', doc + 0.05, 0.8)
  B.dz('prasa', nie + 0.02, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: LINIA })
  return q
}

export const Gk420tMarszczenieTasmy = utworzFilm('GK420t', marszczenieTasmy)
export const Gc420tMarszczenieTasmy = utworzFilm('GC420t', marszczenieTasmy)
