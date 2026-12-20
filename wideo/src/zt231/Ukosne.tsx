import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { azDo, wysun } from './Docisk'
import { CZERW, IOQ, SPR, czerwono, jasno, lot, type Kl } from './Film'
import { ET_X, KAL_SZER, SKOK, SZER, TRZ_P, TRZ_T, WALEK, ZM, ZM_P, ZM_SKOS, zmarszczka, type Drukarka } from './model'
import { cien, haslo, NAW_KAT, nawlekanie, oknoSlowa, otwarta, przesunTasme, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, ZIEL, ZOLTE, type Budowa, type Koniec } from './Zestaw'

// ZT111: ukośne kreski na etykietach, czyli marszczy się taśma barwiąca.
// Motyw: skos fałdy. Nowa scena wchodzi ukośnymi pasami, które otwierają się falą od lewej, a tam, gdzie dwie rzeczy mają być
// ustawione tak samo, kadr dzieli jedna ukośna linia. Folia odbija się na etykiecie jak stempel: najpierw z fałdami, na końcu gładka.

// ───────────────────────── skos: ten sam kąt co fałda oglądana z góry ─────────────────────────

const KIER = [0.4472, -0.8944]
const POP = [0.8944, 0.4472]
const UM = 1110
const VM = 930
const pkt = (u: number, v: number) => `${(960 + u * POP[0] + v * KIER[0]).toFixed(1)} ${(540 + u * POP[1] + v * KIER[1]).toFixed(1)}`
const wstega = (a: number, b: number) => `M${pkt(a, -VM)}L${pkt(b, -VM)}L${pkt(b, VM)}L${pkt(a, VM)}Z`
const PUSTO = 'M0 0Z'
/** nowa scena wchodzi ukośnymi pasami: każdy otwiera się od lewej krawędzi, fala idzie przez kadr; null = cały kadr zajęty */
const zaluzja = (t: number, od: number, dl = 0.46, n = 7) => {
  const x = clamp01((t - od) / dl)
  if (x <= 0) return PUSTO
  if (x >= 1) return null
  const w = (2 * UM) / n
  let s = ''
  for (let i = 0; i < n; i++) {
    const y = IO(clamp01((x - 0.5 * (i / (n - 1))) / 0.5))
    if (y > 0) s += wstega(-UM + i * w - 0.6, -UM + (i + y) * w + 0.6)
  }
  return s || PUSTO
}
/** ukośna biała linia podziału w położeniu u */
const Linia: React.FC<{ u: number; w?: number }> = ({ u, w = 12 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <path d={wstega(u - w / 2, u + w / 2)} fill="#FFFFFF" />
  </svg>
)
const wPunkt = (c: Kadr, x: number, y: number): Kadr => ({ ...wBok(c, (x - 960) / 1920), dy: (c.dy ?? 0) + (y - 540) / 1080 })

// ───────────────────────── stempel: folia nad etykietą w pustej przestrzeni ─────────────────────────

const ARK = -5.45 // lewy brzeg folii
const Q0 = 4.2 // położenie fałd: trzy kreski na widocznej etykiecie
/** x fałdy i na wysokości s, najbliżej x0 */
const faldaX = (i: number, s: number, x0: number) => {
  const b = ZM[i][0] + ZM_SKOS * (Q0 - s)
  return b + Math.round((x0 - b) / ZM_P) * ZM_P
}

const bezMechu = new WeakMap<Drukarka, boolean>()
/** z mechanizmu zostaje tylko wałek dociskowy; przed każdą klatką widoczność wraca */
const samWalek = (d: Drukarka) => {
  if (!bezMechu.has(d)) {
    const stan = d.mech.children.map((c) => c.visible)
    d.poZeruj.push(() => d.mech.children.forEach((c, i) => (c.visible = stan[i] ?? true)))
    bezMechu.set(d, true)
  }
  for (const c of d.mech.children) c.visible = c === d.walek
}

const ukosne = (B: Budowa): Koniec => {
  const { T } = B
  const S = (n: number) => B.S(n)
  const otworz = (od: number, poza: (d: Drukarka, t: number) => { kadr: Kadr; ust: ReturnType<typeof jasno> }, dl?: number, doo?: number) =>
    B.ujecie({ od, doo, sc: (t) => zaluzja(t, od, dl), poza })

  // ═════ 1. Lot nad wychodzącą etykietą, trzy kreski biegną z drukarki na widza ═════
  const zos = T(1, 'zostawia')
  const cie = T(1, 'cienkie')
  const uko = T(1, 'ukośne')
  const s2 = S(2)
  const ZAL = cie - 0.4
  const k1: Kl[] = [
    { t: 0, az: 9, el: 15, d: 15, cel: [2.4, 12.2, 37], fov: 40, prz: -6 },
    { t: 0.7, az: 2, el: 22, d: 17, cel: [2, 12, 29], fov: 40, prz: -2 },
    { t: 1.5, az: -22, el: 15, d: 62, cel: [1, 14.6, 14], fov: 30 },
    { t: zos, az: -20, el: 9, d: 92, cel: [0.4, 18, 4], fov: 28 },
    { t: cie, az: -8, el: 5, d: 110, cel: [0, 23.2, 0], fov: 28 },
    { t: T(1, 'kreski') + 0.4, az: -3, el: 5, d: 107, cel: [0, 23.2, 0], fov: 28 },
    { t: s2 - 0.1, az: 4, el: 44, d: 34, cel: [1.9, 12, 25], fov: 28 },
    { t: s2 + 0.4, az: 6, el: 52, d: 26, cel: [1.9, 12, 26], fov: 28 },
  ]
  const s1 = haslo({ tx: 'UKOŚNE KRESKI', ref: lot(uko + 0.1, k1, { dryf: 0 }), szer: 0.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    const p = 24 + 15 * t - (t > 1 ? 3.2 * Math.min(1.6, t - 1) ** 2 : 0)
    d.etykiety({ posuw: p, wystaje: 22, druk: 'druk', ugiecie: 0.1 })
    d.wydruk.kreski(1, 1.6)
    s1(d, c, oknoSlowa(t, cie + 0.02, T(1, 'kreski') + 0.36), '#FFFFFF', { dy: -0.9 * (1 - k(t, cie + 0.02, cie + 0.3, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno({ ...cien(c), cien: 0.3 }) } } })
  B.ujecie({ od: ZAL, sc: (t) => zaluzja(t, ZAL, 0.4), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.dz('druk', 0, 0.5, { dl: 1.3 })
  B.dz('szum', 1.1, 0.5)
  B.dz('marszcz', ZAL + 0.16, 0.7)
  B.dz('uderzenie', cie + 0.04, 1)
  B.dz('klik', uko, 0.4)

  // ═════ 2. Folia marszczy się i odbija na etykiecie jak stempel ═════
  const mar = T(2, 'marszczy')
  const zmz = T(2, 'zmarszczka')
  const odb = T(2, 'odbija')
  const ety = T(2, 'etykiecie')
  const s3 = S(3)
  const STEMP = odb + 0.16
  const UNOS = ety - 0.16
  /** stempel: zm = siła fałd, y = wysokość folii nad etykietą; ślad = czy etykieta jest już zadrukowana */
  const stempel = (d: Drukarka, y: number, zm: number, po: 'puste' | 'kod', kreski: number) => {
    tylkoPustka(d)
    d.tasmy[0].ustaw(-13, 13, (s) => [s, 10], -5.2, Q0, po)
    d.tasmy[0].kreski(kreski, 1.25)
    d.tasmy[0].g.visible = true
    const odst = clamp01(y / 0.6)
    d.arkusz.ustaw(-16, 16, (s) => [s, 10.06 + y + 0.1 * Math.sin(s * 0.3 + 1) * odst], ARK, KAL_SZER, (x, s) => 0.04 + zm * 1.15 * zmarszczka(x - 0.25, Q0 - s) * lerp(0.25, 1, odst))
  }
  const k2: Kl[] = [
    { t: s2 - 0.1, az: -26, el: 26, d: 25, cel: [0, 14.2, 0], fov: 32 },
    { t: mar + 0.5, az: 8, el: 30, d: 23, cel: [0, 14, 0], fov: 32 },
    { t: zmz, az: 16, el: 24, d: 22, cel: [0, 13, 0.4], fov: 32 },
    { t: STEMP, az: 10, el: 34, d: 23, cel: [0, 11, 0.4], fov: 32 },
    { t: ety + 0.3, az: 2, el: 52, d: 21, cel: [0, 10.4, 0.4], fov: 32 },
    { t: s3 + 0.5, az: -6, el: 58, d: 19, cel: [0, 10, 0.4], fov: 32 },
  ]
  const wys2 = (t: number) => lerp(5.2, 4.2, k(t, mar, zmz)) * (1 - k(t, STEMP - 0.34, STEMP, IN)) + 22 * k(t, UNOS, UNOS + 0.62, IN)
  otworz(s2, (d, t) => {
    stempel(d, wys2(t), k(t, mar - 0.06, mar + 0.8, IO), t < STEMP ? 'puste' : 'kod', t < STEMP ? 0 : 1)
    return { kadr: lot(t, k2), ust: zalane(ZOLTE, { podloga: false, cienR: 16, cienCel: [0, 10, 0], klucz: [lerp(-26, 20, k(t, s2, STEMP)), 34, 24] }) }
  })
  B.napis('marszczy się taśma', mar - 0.02, zmz - 0.16)
  B.podpis('zmarszczka', (t) => [faldaX(2, 3, 2.4) + ARK + 0.25, 10.4 + wys2(t) + 0.35, 3], zmz - 0.02, STEMP - 0.1, 420, 250)
  B.podpis('kreska', [faldaX(2, 3, 2.4) - 5.2, 10.05, 3], ety + 0.14, s3 - 0.1, 470, 130)
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('marszcz', mar + 0.14, 1)
  B.dz('klik', zmz, 0.4)
  B.dz('prasa', STEMP, 1)
  B.dz('uderzenie', STEMP, 0.6)
  B.dz('oderwij', UNOS + 0.16, 0.6)

  // ═════ 3–4. Taśma od nowa: rolki nadlatują zza kamery, folia idzie profilem pod głowicą, potem napina się na wprost widza ═════
  const otw = T(3, 'otwórz')
  const tas = T(3, 'taśmę')
  const rol = T(3, 'rolkę')
  const gil = T(3, 'gilzę')
  const kon = T(3, 'końca') + 0.1
  const pce = T(4, 'przeciągnij')
  const pod = T(4, 'pod')
  const naw = T(4, 'nawiń')
  const kil = T(4, 'kilka')
  const gla = T(4, 'gładka')
  const nap = T(4, 'napięta')
  const s4 = S(4)
  const s5 = S(5)
  const k3a: Kl[] = [
    { t: s3 - 0.1, az: 24, el: 9, d: 92, cel: [1, 16, 0], fov: 28 },
    { t: otw + 0.4, az: 40, el: 13, d: 116, cel: [0, 20.4, 0], fov: 28 },
    { t: tas + 0.1, az: 66, el: 12, d: 78, cel: [2, 19.4, 5], fov: 28 },
    { t: rol, az: 76, el: 10, d: 60, cel: [2, 19.6, 7], fov: 28 },
  ]
  const ZDJ = tas + 0.05 // stara taśma schodzi z trzpieni
  otworz(s3, (d, t) => {
    d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
    d.etykiety({ posuw: 10.6, wystaje: 2.4, druk: 'kod', ugiecie: 0.75 })
    d.wydruk.kreski(1, 1.2)
    const gl = k(t, ZDJ - 0.56, ZDJ - 0.08, IO) // głowica w górę, dopiero wtedy taśma schodzi z trzpieni razem z rolkami
    otwarta(d, 0.72 * gl)
    const w = k(t, ZDJ, ZDJ + 0.5, IN)
    if (w < 1) {
      d.barwiaca({ rz: 3.0, rn: 2.2, posuw: 8, zm: 1, kat: NAW_KAT * gl })
      przesunTasme(d, 60 * w)
    }
    const c = lot(t, k3a)
    return { kadr: c, ust: jasno(cien(c)) }
  })
  const OPU = nap + 0.2
  const ruch = nawlekanie({ rol, gil, sci: kon, pce, pod: pod + 0.1, gora: pod + 0.7, naw: naw + 0.5, obr: kil - 0.06, nap: nap - 0.02, opu: OPU, zab: s5 - 0.16 })
  const PRZE = rol - 0.24
  const k3: Kl[] = [
    { t: PRZE - 0.1, az: 80, el: 9, d: 58, cel: [2, 19.6, 7], fov: 28 },
    { t: gil + 0.1, az: 73, el: 10, d: 56, cel: [3, 19.6, 7], fov: 28 },
    { t: T(3, 'trzpienie') + 0.1, az: 34, el: 16, d: 46, cel: [2, 19.4, 9], fov: 28 },
    { t: kon, az: 17, el: 18, d: 37, cel: [0.6, 19.6, 10], fov: 28 },
    { t: s4 + 0.1, az: 46, el: 11, d: 43, cel: [2, 17.4, 10], fov: 28 },
    { t: pod, az: 86, el: 3, d: 41, cel: [3, 16.6, 11], fov: 28 },
    { t: naw + 0.2, az: 89, el: 3, d: 38, cel: [3, 17.2, 11.6], fov: 28 },
    { t: kil, az: 52, el: 8, d: 35, cel: [2.4, 18, 14], fov: 28 },
    { t: kil + 0.7, az: 10, el: 5, d: 26, cel: [2.1, 18.2, 17.6], fov: 28 },
    { t: nap, az: 0, el: 3, d: 23, cel: [2.1, 18.2, 18], fov: 28 },
    { t: s5 + 0.3, az: -8, el: 4, d: 27, cel: [2.1, 17.6, 18], fov: 28 },
  ]
  otworz(
    PRZE,
    (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.rolka.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
      d.rolka.visible = false
      ruch(d, t)
      const c = lot(t, k3)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
    0.4
  )
  B.podpis('rolka', [8.2, 23.6, 4.2], rol + 0.42, T(3, 'trzpienie') - 0.06, -260, -190)
  B.podpis('pusta gilza', [8.2, 19.4, 11.1], gil + 0.4, T(3, 'trzpienie') + 0.16, -330, 270)
  B.napis('do samego końca', T(3, 'do') - 0.04, s4 - 0.02)
  B.napis('głowica może być gorąca', pod - 0.06, naw + 0.1)
  B.napis('na gilzę', T(4, 'gilzę') - 0.2, kil - 0.1)
  B.napis('kilka obrotów', kil - 0.02, gla - 0.16)
  B.napis('gładka i napięta', gla - 0.02, s5 - 0.02)
  B.dz('szum', s3 + 0.1, 0.4)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('dzwignia', ZDJ - 0.24, 0.6)
  B.dz('wysun', ZDJ + 0.26, 0.6)
  B.dz('nasun', rol + 0.24, 0.6)
  B.dz('nasun', gil + 0.24, 0.6)
  B.dz('uderzenie', kon, 0.9)
  B.dz('klik', kon, 0.6)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod + 0.3, 0.5)
  B.dz('wysun', naw + 0.3, 0.4)
  for (let i = 0; i < 4; i++) B.dz('wysun', kil + 0.2 + i * 0.4, 0.36)
  B.dz('napiecie', nap, 1)
  B.dz('dzwignia', s5 - 0.16, 0.9)

  // ═════ 5. Dwa trzpienie, jeden kadr przecięty skosem: z lewej tylny, z prawej przedni; końcówki zawsze ruszają się razem ═════
  const obu = T(5, 'obu')
  const kli = T(5, 'klikną')
  const was = T(5, 'wąska')
  const obi = T(5, 'obie')
  const zaw = T(5, 'zawsze')
  const sam = T(5, 'samo')
  const s6 = S(6)
  const KL = kli + 0.06
  const WC = obi + 0.1
  const wysK = (t: number) =>
    0.76 * k(t, T(5, 'wyciągnij') - 0.04, kli - 0.14, IO) + 0.24 * k(t, KL - 0.12, KL, IN) + 0.05 * drga(t, KL, 9, 10) - k(t, WC - 0.24, WC, IN) + k(t, zaw - 0.02, zaw + 0.2, IN) - k(t, sam - 0.06, sam + 0.14, IN)
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 40, el: 13, d: 20, cel: [0, 0, 0], fov: 28 },
    { t: KL, az: 58, el: 9, d: 15.5, cel: [0, 0, 0], fov: 28 },
    { t: was + 0.3, az: 44, el: 15, d: 21, cel: [-1.6, 0, 0], fov: 28 },
    { t: WC, az: 54, el: 11, d: 17, cel: [-0.6, 0, 0], fov: 28 },
    { t: s6 + 0.5, az: 60, el: 10, d: 16, cel: [-0.6, 0, 0], fov: 28 },
  ]
  // linia podziału: wjeżdża z lewej, staje na środku, na „tak samo” kadr pokazuje już oba trzpienie razem
  const POL5 = [s5 - 0.04, s5 + 0.34]
  const ulin = (t: number) => lerp(UM, 0, k(t, POL5[0], POL5[1], OUT))
  ;[TRZ_T, TRZ_P].forEach(([z, y], i) => {
    const poza = (d: Drukarka, t: number) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.rolka.visible = d.wieszak.visible = d.glowica.visible = d.mech.visible = d.czujnik.visible = d.prowadnica.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      d.barwiaca({ rz: 3.3, rn: 1.9, szer: lerp(KAL_SZER, 5.6, k(t, was - 0.04, was + 0.44, IOQ)), folia: false })
      d.koncowka(0, wysK(t))
      d.koncowka(1, wysK(t))
      const r = lot(t, k5)
      const o: V3 = [8.4, y, z]
      const c: Kadr = { ...r, poz: [r.poz[0] + o[0], r.poz[1] + o[1], r.poz[2] + o[2]], cel: [r.cel[0] + o[0], r.cel[1] + o[1], r.cel[2] + o[2]] }
      return { kadr: wPunkt(c, i ? 1440 : 500, i ? 590 : 510), ust: jasno({ tlo: i ? '#D3DCE0' : TLO, podloga: false, cienR: 12, cienCel: [4, 20, 8], cien: 0.3 }) }
    }
    B.ujecie({ od: POL5[0], sc: (t) => (i ? wstega(ulin(t), UM + 20) : zaluzja(t, POL5[0], 0.36) ?? wstega(-UM - 20, UM + 20)), doo: s6 + 0.5, poza })
  })
  B.N.push({ od: POL5[0], doo: s6 + 0.2, el: (t) => <Linia u={ulin(t)} /> })
  B.napis('tylny trzpień', obu - 0.06, was - 0.1, { x: 640, y: 80, rozm: 54 })
  B.napis('przedni trzpień', obu + 0.08, was - 0.1, { x: 1560, y: 80, rozm: 54 })
  B.napis('wąska taśma: wciśnij obie', was + 0.1, zaw - 0.1, { y: 930, rozm: 58 })
  B.napis('zawsze obie tak samo', zaw, s6 - 0.02, { y: 930, rozm: 58 })
  B.dz('wysun', s5 + 0.16, 0.5)
  B.dz('wysun', T(5, 'końcówki'), 0.4)
  B.dz('klik', KL, 1)
  B.dz('prasa', KL, 0.35)
  B.dz('wysun', was + 0.2, 0.4)
  B.dz('klik', WC, 1)
  B.dz('klik', zaw + 0.2, 0.6)
  B.dz('klik', sam + 0.14, 0.8)

  // ═════ 6. Darkness w sterowniku: z lewej okno na komputerze, z prawej etykiety coraz mocniejsze ═════
  const tem = T(6, 'temperatura')
  const wyb = T(6, 'wybierz')
  const naj = T(6, 'najniższą')
  const kto = T(6, 'której')
  const wyr = T(6, 'wyraźny')
  const s7 = S(7)
  const PROBY: [number, string, number][] = [[naj + 0.06, '−2', 0.2], [kto + 0.02, '0', 0.52], [wyr - 0.1, '+2', 1]]
  const MON: V3 = [0, 0, -110]
  const k6m: Kl[] = [
    { t: s6 - 0.1, az: -16, el: 4, d: 92, cel: [0, 21.6, -110], fov: 28 },
    { t: tem + 0.3, az: -8, el: 2, d: 76, cel: [0, 22.4, -110], fov: 28 },
    { t: wyb, az: -5, el: 2, d: 84, cel: [-1, 21.4, -110], fov: 28 },
    { t: s7 + 0.3, az: 3, el: 2, d: 80, cel: [-1, 21.6, -110], fov: 28 },
  ]
  const U6 = 250 // podział przesunięty w prawo: okno ustawień potrzebuje więcej miejsca
  const we6 = (t: number) => lerp(UM, U6, k(t, wyb - 0.2, wyb + 0.22, OUT))
  otworz(s6, (d, t) => {
    tylkoPustka(d)
    const n = PROBY.filter(([a]) => t >= a).pop()
    d.op.pokazMonitor(MON, 0, {
      tyt: 'Ustawienia sterownika',
      w: [['Prędkość (Speed)', '2 cale/s'], ['Temperatura druku (Darkness)', n ? n[1] : '+5']],
      traf: t > tem - 0.06 && (t < wyb - 0.1 || PROBY.some(([a]) => t > a - 0.14 && t < a + 0.42)) ? 1 : undefined,
    })
    const c = lot(t, k6m)
    return { kadr: wPunkt(c, lerp(960, 640, k(t, wyb - 0.2, wyb + 0.22, IO)), 540), ust: jasno({ cienR: 40, cienCel: [0, 10, -105], klucz: [-24, 50, -50] }) }
  })
  const k6e: Kl[] = [
    { t: wyb - 0.2, az: -8, el: 40, d: 36, cel: [1.9, 12, 24], fov: 28 },
    { t: s7 + 0.3, az: 5, el: 46, d: 32, cel: [1.9, 12, 24.4], fov: 28 },
  ]
  B.ujecie({
    od: wyb - 0.2,
    doo: s7 + 0.5,
    sc: (t) => wstega(we6(t), UM + 20),
    poza: (d, t) => {
      // zapas 0,55 etykiety: tyle druku chowa się jeszcze pod głowicą, zanim widać go z przodu
      const p = PROBY.reduce((a, [c]) => a + wysun(t, c + 0.04, c + 0.4, SKOK), 2.55 * SKOK)
      d.etykiety({ posuw: p, wystaje: 2.55 * SKOK - 0.2, druk: 'druk', ugiecie: 0.22 })
      d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, ...PROBY.map(([, , m], i) => ({ od: SKOK * (2 + i), l: m, p: m })))
      return { kadr: wPunkt(lot(t, k6e), 1600, 560), ust: jasno({ tlo: '#D3DCE0', cienR: 20, cienCel: [2, 11, 22] }) }
    },
  })
  B.N.push({ od: wyb - 0.2, doo: s7 + 0.2, el: (t) => <Linia u={we6(t)} /> })
  B.napis('najniższa, przy której druk jest wyraźny', naj - 0.04, s7 - 0.04, { x: 730, y: 940, rozm: 50 })
  B.dz('szum', s6 + 0.1, 0.4)
  B.dz('dotyk', tem, 0.7)
  B.dz('wysun', wyb, 0.5)
  for (const [a] of PROBY) {
    B.dz('dotyk', a, 0.9)
    B.dz('druk', a + 0.04, 0.4, { dl: 0.36 })
  }

  // ═════ 7. Etykiety jeżdżą na boki razem z kadrem; prowadnica zatrzymuje je, docisk się wyrównuje ═════
  const jez = T(7, 'jeździć')
  const dos = T(7, 'dosuń')
  const pro = T(7, 'prowadnicę')
  const KRA = T(7, 'krawędzi') + 0.06
  const wyw = T(7, 'wyrównaj')
  const doc = T(7, 'docisk')
  const s8 = S(8)
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 0, el: 30, d: 44, cel: [1.9, 12, 20], fov: 28 },
    { t: jez, az: 4, el: 24, d: 37, cel: [1.9, 12.6, 18], fov: 28 },
    { t: dos, az: 34, el: 36, d: 42, cel: [3, 11.4, 12], fov: 28 },
    { t: pro + 0.3, az: 78, el: 32, d: 31, cel: [5.6, 11.2, 11.4], fov: 28 },
    { t: KRA, az: 82, el: 27, d: 26, cel: [5.6, 11.2, 11.4], fov: 28 },
    { t: wyw, az: 64, el: 22, d: 32, cel: [4.6, 12.6, 13], fov: 28 },
    { t: doc + 0.1, az: 8, el: 13, d: 32, cel: [2, 16, 17], fov: 28 },
    { t: s8 + 0.4, az: 0, el: 12, d: 29.5, cel: [2, 16.2, 17], fov: 28 },
  ]
  const kol = (t: number) => (1 - k(t, KRA - 0.3, KRA, IO)) * 1.25 * Math.sin((t - s7) * 7)
  otworz(s7, (d, t) => {
    d.obudowa(false)
    d.kalka.visible = d.wieszak.visible = false
    const u = k(t, dos - 0.4, dos + 0.1, IN) * (1 - k(t, wyw - 0.1, wyw + 0.36, OUT))
    d.glowica.position.y += 24 * u - 0.1 * drga(t, wyw + 0.36, 8, 8)
    d.glowica.visible = u < 0.99
    d.etykiety({ posuw: 14 * (t - s7), wystaje: 6, druk: 'puste', ugiecie: 0.5, bokS: (s) => kol(t - s * 0.012) })
    d.prowadnica.position.x = ET_X + SZER + lerp(4.4, 0, k(t, pro - 0.06, KRA, IO)) + 0.05 * Math.abs(drga(t, KRA, 8, 9))
    const o = k(t, doc - 0.1, doc + 0.3, IO)
    d.docisk(lerp(3, 2, o), lerp(1, 2, o))
    const c = lot(t, k7)
    for (const i of [0, 1]) d.skala(i, k(t, wyw + 0.36, wyw + 0.56), azDo(c, i), TUSZ, 1.2)
    // kadr kołysze się razem z etykietami, dopóki nic ich nie trzyma
    return { kadr: wBok(c, 0.06 * (kol(t) / 1.25) * (1 - k(t, dos - 0.2, dos + 0.2))), ust: jasno({ podloga: false, cienR: 18, cienCel: [2, 13, 15] }) }
  })
  B.napis('na boki', jez - 0.1, dos - 0.1)
  B.podpis('prowadnica do krawędzi', (t) => [ET_X + SZER + lerp(4.4, 0, k(t, pro - 0.06, KRA, IO)) + 0.3, 12, 11.4], pro + 0.14, wyw - 0.08, 330, -250)
  B.napis('równy docisk', doc - 0.04, s8 - 0.04)
  B.dz('szum', s7 + 0.1, 0.4)
  B.dz('wysun', jez - 0.2, 0.4)
  B.dz('wysun', jez + 0.26, 0.4)
  B.dz('nasun', KRA, 0.7)
  B.dz('klik', KRA, 0.9)
  B.dz('prasa', wyw + 0.36, 0.5)
  B.dz('pokretlo', doc + 0.3, 1)

  // ═════ 8. Ten sam stempel, tym razem gładki: czysta etykieta, zieleń ═════
  const tas8 = T(8, 'taśma')
  const gl8 = T(8, 'gładka')
  const et8 = T(8, 'etykieta')
  const czy = T(8, 'czysta')
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const ST8 = gl8 + 0.42
  const k8: Kl[] = [
    { t: s8 - 0.1, az: 22, el: 26, d: 26, cel: [0, 13.4, 0], fov: 32 },
    { t: gl8, az: 4, el: 32, d: 23, cel: [0, 12.6, 0], fov: 32 },
    { t: et8 + 0.2, az: -4, el: 50, d: 22, cel: [0, 10.6, 0.4], fov: 32 },
    { t: got + 0.3, az: -8, el: 60, d: 18, cel: [0, 10, 0.4], fov: 32 },
  ]
  otworz(
    s8,
    (d, t) => {
      stempel(d, 4.4 * (1 - k(t, ST8 - 0.34, ST8, IN)) + 22 * k(t, et8 - 0.12, et8 + 0.32, IN), 0, t < ST8 ? 'puste' : 'kod', 0)
      return { kadr: lot(t, k8), ust: jasno({ podloga: false, cienR: 16, cienCel: [0, 10, 0], klucz: [lerp(26, -20, k(t, s8, czy)), 34, 24] }) }
    },
    0.4
  )
  const GOT = got - 0.4
  const dal = T(9, 'marszczy')
  const k8b: Kl[] = [
    { t: GOT - 0.1, az: 20, el: 6, d: 98, cel: [0, 21.6, 1], fov: 28 },
    { t: got - 0.02, az: 9, el: 5, d: 107, cel: [0, 23.2, 0], fov: 28 },
    { t: s9 + 0.16, az: 2, el: 5, d: 103, cel: [0, 23.2, 0], fov: 28 },
    { t: dal + 0.4, az: -6, el: 26, d: 56, cel: [1.6, 14, 14], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.5, k8b, { dryf: 0 }), szer: 0.74 })
  const p8 = (d: Drukarka, t: number): Kadr => {
    const p = wysun(t, got - 0.2, got + 0.6, 2 * SKOK) + wysun(t, dal - 0.3, dal + 0.36, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.86 })
    d.wydruk.kreski(1, 1.6, 2 * SKOK + 0.5)
    const c = lot(t, k8b)
    s8w(d, c, oknoSlowa(t, got - 0.02, s9 + 0.12), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.02, got + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: GOT, krag: { p: [0, 10, 0.4], dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.napis('gładka taśma', tas8 - 0.02, ST8 - 0.1)
  B.napis('czysta etykieta', et8 + 0.02, GOT - 0.04)
  B.dz('szum', s8 + 0.1, 0.4)
  B.dz('prasa', ST8, 1)
  B.dz('oderwij', et8 + 0.1, 0.5)
  B.dz('napiecie', czy, 0.5)
  B.dz('uderzenie', got, 1)
  B.dz('druk', got - 0.2, 0.4, { dl: 0.8 })

  // ═════ 9. Dalej się marszczy: głowica i wałek powinny leżeć równolegle ═════
  const glo = T(9, 'głowica')
  const wal = T(9, 'wałek')
  const zle = T(9, 'źle')
  const zgl = T(9, 'zgłoś')
  const W9 = s9 + 0.14
  B.ujecie({ od: W9, sc: (t) => zaluzja(t, W9, 0.4), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  const k9: Kl[] = [
    { t: glo - 0.3, az: 24, el: 12, d: 50, cel: [2.4, 14.4, 16], fov: 28 },
    { t: wal, az: 6, el: 5, d: 38, cel: [2.4, 13.8, 17], fov: 28 },
    { t: zle, az: 0, el: 4, d: 36, cel: [2.4, 13.8, 17], fov: 28 },
    { t: zgl + 0.3, az: -5, el: 4, d: 35, cel: [2.4, 13.8, 17], fov: 28 },
  ]
  const krz = (t: number) => k(t, zle - 0.1, zle + 0.28, SPR)
  otworz(
    glo - 0.3,
    (d, t) => {
      d.obudowa(false)
      for (const g of [d.kalka, d.rolka, d.wieszak, d.czujnik, d.prowadnica]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      samWalek(d)
      const r = k(t, glo - 0.2, glo + 0.4, OUT)
      d.glowica.position.y += 1.5 * r
      d.walek.position.y -= 2.2 * r
      d.glowica.rotation.z = 0.07 * krz(t)
      d.walek.rotation.z = -0.055 * krz(t)
      return { kadr: lot(t, k9), ust: jasno({ podloga: false, cienR: 16, cienCel: [2, 14, 15] }) }
    },
    0.4
  )
  // dwie linie: przerywana pokazuje, jak części powinny leżeć, pełna jak leżą
  B.N.push({
    od: wal,
    doo: zgl,
    el: (t, c) => {
      const u = k(t, wal, wal + 0.4, OUT)
      const x = krz(t)
      const kr = 1 - k(t, zgl - 0.14, zgl)
      // linie biegną przez dolną krawędź głowicy i przez oś wałka, obrócone razem z nimi
      const L = (o: V3, sr: number, dol: number, kat: number) => {
        const p = (d: number, a: number) => {
          const e = sr - o[0] + d * u
          return naEkran(c, [o[0] + e * Math.cos(a) - dol * Math.sin(a), o[1] + e * Math.sin(a) + dol * Math.cos(a), o[2]])
        }
        const kr2 = (a: number) => [p(-10.5, a), p(10.5, a)].map(([X, Y]) => `${X.toFixed(1)} ${Y.toFixed(1)}`).join('L')
        return (
          <g key={o[1]}>
            <path d={`M${kr2(0)}`} stroke={TUSZ} strokeWidth={5} strokeDasharray="22 18" />
            <path d={`M${kr2(kat)}`} stroke={CZERW} strokeWidth={10} strokeLinecap="round" opacity={clamp01(x * 3)} />
          </g>
        )
      }
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kr }}>
          {L([0, 14.25, 18.6], 2.6, 0.1, 0.07 * x)}
          {L([WALEK[0], WALEK[1] - 2.2, 17.9], 2.7, 0, -0.055 * x)}
        </svg>
      )
    },
  })
  B.napis('głowica', glo - 0.04, zle - 0.1, { x: 420, y: 250, rozm: 56 })
  B.napis('wałek dociskowy', wal - 0.02, zle - 0.1, { x: 420, y: 930, rozm: 56 })
  B.napis('źle zamontowane', zle - 0.02, zgl - 0.14)
  B.dz('marszcz', W9 + 0.14, 0.9)
  B.dz('druk', dal - 0.3, 0.4, { dl: 0.6 })
  B.dz('szum', glo - 0.2, 0.4)
  B.dz('klik', wal, 0.5)
  B.dz('uderzenie', zle, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.4, 14, 18] })
  return q
}

export const Zt111UkosneKreski = utworzFilm('ZT111', ukosne)
