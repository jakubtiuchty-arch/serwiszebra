import React from 'react'
import type { V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, impuls, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, czerwono, jasno, lot, type Kl } from '../zt231/Film'
import { wysun } from '../zt231/Docisk'
import { Easing } from 'remotion'
import { ET_X, KAL_X, POKR_X, SKOK, tor, type Drukarka } from './model'
import { LISTA_JAKOSC, WIERSZ, type StanEkranu } from './ekrany'
import { NAW_KAT, R_EK, R_LISTA, ZIEL, ZOLTE, cien, haslo, lotMenu, nawlekanie, odlec, oknoSlowa, otwarta, przesunTasme, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// „Cienkie, ukośne kreski na etykietach” na ZT411 i ZT421 (port filmu ZT231): marszczy się taśma barwiąca.
// Motyw: te same ukośne kreski, które psują etykietę, tną cały kadr. Przy usterce kadr pęka wzdłuż nich i kawałki się
// rozjeżdżają, każda nowa scena wchodzi pasami pod tym samym kątem, a na „Taśma jest gładka” kawałki zjeżdżają się w całość.
// ZT421 jest szersza (taśma 11,6 cm, etykieta 10,6 cm): kadry ogólne odsuwają się o F.

// ───────────────────────── cięcie kadru ukośnymi kreskami (ekran 1920 × 1080) ─────────────────────────

// kierunek kreski na ekranie: 63,4°, POP = w poprzek kresek
const KIER = [0.4472, -0.8944]
const POP = [0.8944, 0.4472]
const UM = 1104
const VM = 916
const pkt = (u: number, v: number) => [960 + u * POP[0] + v * KIER[0], 540 + u * POP[1] + v * KIER[1]]
const pas = (u0: number, u1: number, v0 = -VM, v1 = VM) => [pkt(u0, v0), pkt(u1, v0), pkt(u1, v1), pkt(u0, v1)]
const sciezka = (w: number[][][]) => (w.length ? w.map((p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('') : 'M0 0Z')
/** nowa scena wchodzi kreskami: najpierw cienkie linie przecinają kadr, potem każda rozszerza się do sąsiadów */
const kreskami = (srodki: number[], o: { opoz?: number; gr?: number } = {}) => {
  const { opoz = 0.22, gr = 3 } = o
  const c = [...srodki].sort((a, b) => a - b)
  const g = [-UM, ...c.slice(1).map((x, i) => (x + c[i]) / 2), UM]
  return (x: number) =>
    c.flatMap((s, i) => {
      const y = clamp01((x - (opoz * ((i * 2) % c.length)) / c.length) / (1 - opoz))
      if (y <= 0) return []
      const a = OUT(clamp01(y / 0.42))
      const b = Easing.inOut(Easing.poly(3))(clamp01((y - 0.3) / 0.7))
      const [v0, v1] = i % 2 ? [lerp(VM, -VM, a), VM] : [-VM, lerp(-VM, VM, a)]
      return [pas(lerp(s - gr, g[i] - 1, b), lerp(s + gr, g[i + 1] + 1, b), v0, v1)]
    })
}
/** wycinek warstwy: scena wchodzi kreskami od chwili a, po dl zajmuje cały kadr */
const wejscie = (a: number, srodki: number[], dl = 0.42, o: { opoz?: number } = {}) => {
  const f = kreskami(srodki, o)
  return (t: number) => {
    const x = clamp01((t - a) / dl)
    return x >= 1 ? null : sciezka(f(x))
  }
}
/**
 * Kadr rozcięty wzdłuż kresek: każdy pas to osobna warstwa tej samej sceny, przesunięta wzdłuż kresek o prz(t)[j] px
 * i lekko powiększona (zb), żeby przesunięty pas nie odsłaniał pustego brzegu. Linie cięcia w kolorze kol.
 */
const kawalki = (B: Budowa, poza: Poza, od: number, doo: number, gr: number[], prz: (t: number) => number[], o: { zb?: (t: number) => number; lin?: (t: number) => number; kol?: string } = {}) => {
  const zb = o.zb ?? (() => 0)
  const g = [-UM - 700, ...gr, UM + 700]
  for (let j = 0; j < g.length - 1; j++) {
    const ksz = sciezka([pas(g[j] - 0.6, g[j + 1] + 0.6, -VM - 1600, VM + 1600)])
    B.ujecie({
      od,
      doo,
      poza,
      sc: () => ksz,
      styl: (t) => {
        const s = prz(t)[j] ?? 0
        return { transform: `translate(${(s * KIER[0]).toFixed(1)}px, ${(s * KIER[1]).toFixed(1)}px) scale(${(1 + zb(t)).toFixed(4)})` }
      },
    })
  }
  if (!o.lin) return
  const lin = o.lin
  B.N.push({
    od,
    doo,
    poza,
    el: (t) => {
      const w = lin(t)
      if (w <= 0.05) return null
      const m = 1 + zb(t)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {gr.map((u) => {
            const p = pas(m * u - w / 2, m * u + w / 2).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
            return <path key={u} d={`M${p.join('L')}Z`} fill={o.kol ?? '#FFFFFF'} />
          })}
        </svg>
      )
    },
  })
}

/** scena 9 chowa części mechanizmu i przekrzywia głowicę: po każdej klatce wszystko wraca */
const ZAPIS = new WeakMap<Drukarka, Map<object, boolean>>()
const przygotuj = (d: Drukarka) => {
  if (ZAPIS.has(d)) return
  const m = new Map<object, boolean>(d.mech.children.map((c) => [c, c.visible]))
  ZAPIS.set(d, m)
  d.poZeruj.push(() => {
    for (const c of d.mech.children) c.visible = m.get(c) ?? true
    d.glowica.rotation.y = d.glowica.rotation.z = 0
  })
}

const kreski = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { W, z421 } = H
  const F = z421 ? 1.12 : 1
  const SZ = z421 ? 10.6 : 5.6
  const KS = z421 ? 11.6 : 7
  /** środek etykiet i taśmy barwiącej w poprzek, pokrętła docisku */
  const XE = ET_X + SZ / 2
  const XC = KAL_X + KS / 2
  const KX = POKR_X[H.w]
  const XK = (KX[0] + KX[1]) / 2
  /** pionowy odcinek taśmy przed głowicą: tu widać zmarszczki */
  const PION: V3 = [XC, 21.6, 21.45]
  const naEt = (s: number, x: number, ug = 1): V3 => {
    const [z, y] = tor(s, ug)
    return [ET_X + x, y, z]
  }
  const azDo = (c: { poz: V3 }, i: number) => (Math.atan2(c.poz[0] - KX[i], c.poz[2] - 19.0) * 180) / Math.PI

  // ═════ 1. Etykieta wychodzi, na „cienkie, ukośne kreski” pojawiają się trzy kreski; kadr pęka wzdłuż nich ═════
  const STOP = 0.55
  const zos = T(1, 'zostawia')
  const cie = T(1, 'cienkie')
  const uko = T(1, 'ukośne')
  const kre = T(1, 'kreski')
  const S2E = T(2, 'to') + 0.04 // druga scena wchodzi pasami
  const PEK = kre + 0.24
  const P1 = 2 * SKOK
  const k1: Kl[] = [
    { t: 0, az: -10, el: 57, d: 13.5 * F, cel: [XE + 0.4, 15.4, 23.6], fov: 44, prz: 7 },
    { t: STOP, az: 3, el: 47, d: 16 * F, cel: [XE, 15.6, 23.4], fov: 42, prz: 2 },
    { t: STOP + 0.16, az: 6, el: 42, d: 19.5 * F, cel: [XE, 16.2, 22.6], fov: 40, prz: 1 },
    { t: 1.25, az: 34, el: 8, d: 104 * F, cel: [W / 2, 21.5, 2], fov: 28 },
    { t: zos - 0.12, az: 18, el: 8, d: 108 * F, cel: [W / 2, 23, 2], fov: 28 },
    { t: cie - 0.08, az: 4, el: 48, d: 17 * F, cel: [XE, 15.8, 23.8], fov: 36 },
    { t: S2E + 0.5, az: -2, el: 56, d: 14.5 * F, cel: [XE, 15.4, 24.2], fov: 36 },
  ]
  const p1: Poza = (d, t) => {
    const p = wysun(t, -0.3, STOP - 0.05, P1) + wysun(t, zos - 0.06, cie - 0.12, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: lerp(0.5, 0.95, k(t, STOP - 0.05, STOP + 0.5, OUT)) - 0.14 * drga(t, STOP, 5, 6) - 0.1 * drga(t, cie - 0.12, 5, 6) })
    d.wydruk.kreski([k(t, cie - 0.02, cie + 0.12, OUT), k(t, uko - 0.02, uko + 0.12, OUT), k(t, kre - 0.04, kre + 0.1, OUT)], 1.25)
    const c = lot(t, k1, { ped: true })
    return { kadr: c, ust: jasno({ ...cien(c), cien: 0.3 }) }
  }
  B.ujecie({ od: 0, doo: PEK + 0.01, poza: p1 })
  // na „kreski” kadr pęka: pasy zsuwają się wzdłuż kresek, linie cięcia żółte (ostrzeżenie)
  const x1 = (t: number) => k(t, PEK, PEK + 0.32, SPR)
  kawalki(B, p1, PEK, S2E + 0.5, [-420, 40, 500], (t) => [-66, 48, -36, 70].map((v) => v * x1(t)), { zb: (t) => 0.12 * x1(t), lin: (t) => 7 * Math.min(1, x1(t) * 2), kol: ZOLTE })
  B.L.push({ od: cie - 0.02, doo: PEK + 0.3, y: 70, rozm: 76, halo: TLO, grupy: [{ tx: 'cienkie, ', od: cie }, { tx: 'ukośne ', od: uko }, { tx: 'kreski', od: kre }] })
  B.dz('druk', 0.0, 0.5, { dl: 0.55 })
  B.dz('klik', STOP, 0.75)
  B.dz('szum', 0.95, 0.45)
  B.dz('druk', zos - 0.06, 0.45, { dl: cie - zos - 0.06 })
  B.dz('klik', cie, 0.45)
  B.dz('klik', uko, 0.45)
  B.dz('klik', kre, 0.5)
  B.dz('marszcz', PEK + 0.04, 0.9)

  // ═════ 2. Taśma przed głowicą marszczy się, kamera schodzi po niej na etykietę: fałdy zostają jako kreski ═════
  const mar = T(2, 'marszczy')
  const zmz = T(2, 'zmarszczka')
  const odb = T(2, 'odbija')
  const ety2 = T(2, 'etykiecie')
  const s3 = S(3)
  const k2: Kl[] = [
    { t: S2E, az: -16, el: 2, d: 30 * F, cel: [XC, 20.6, 21], fov: 30 },
    { t: mar + 0.4, az: -6, el: 4, d: 25 * F, cel: [XC, 21.4, 21.2], fov: 30 },
    { t: zmz + 0.2, az: 4, el: 7, d: 21 * F, cel: [XC, 21.4, 21.4], fov: 30 },
    { t: odb + 0.2, az: 8, el: 26, d: 24 * F, cel: [XE, 17.6, 22.4], fov: 30 },
    { t: ety2 + 0.3, az: 4, el: 40, d: 22 * F, cel: [XE, 15.9, 23.4], fov: 30 },
    { t: s3 + 0.3, az: 0, el: 44, d: 22 * F, cel: [XE, 15.6, 23.6], fov: 30 },
  ]
  const ODB = odb - 0.06 // od tej chwili zmarszczki zostawiają kreski na etykiecie
  const p2: Poza = (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    const p = 9 * (t - S2E)
    d.etykiety({ posuw: 20 + p, wystaje: Math.min(2.6 + 0.8 * p, 13), druk: 'kod', ugiecie: 0.8, od: -9 })
    d.wydruk.kreski(k(t, ODB, ODB + 0.5), 1.2)
    d.barwiaca({ posuw: p, zm: 0.06 + 0.94 * k(t, mar - 0.1, mar + 0.62, IO) })
    const c = lot(t, k2)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 15 * F, cienCel: [XC, 18, 19] }) }
  }
  B.ujecie({ od: S2E, doo: s3 + 0.5, sc: wejscie(S2E, [-640, -200, 260, 700]), poza: p2 })
  B.podpis('zmarszczka', [XC + 0.6, 22.4, 21.45], zmz - 0.02, odb - 0.1, -360, -190)
  B.podpis('kreska', naEt(2.6, SZ * 0.5, 0.8), odb + 0.3, s3 - 0.12, 330, -150)
  B.dz('szum', S2E + 0.02, 0.5)
  B.dz('marszcz', mar + 0.1, 1)
  B.dz('marszcz', T(2, 'taśma') + 0.1, 0.6)
  B.dz('druk', S2E + 0.1, 0.35, { dl: s3 - S2E - 0.2 })
  B.dz('klik', zmz, 0.4)
  B.dz('klik', odb + 0.3, 0.5)

  // ═════ 3–4. Jedno ujęcie: pokrywa, obudowa odlatuje, stara taśma zjeżdża, nowa rolka i gilza, nawlekanie do napięcia ═════
  const otw = T(3, 'otwórz')
  const zal = T(3, 'załóż')
  const rol = T(3, 'rolkę')
  const gil = T(3, 'gilzę')
  const kon = T(3, 'końca')
  const s4 = S(4)
  const pce = T(4, 'przeciągnij')
  const pod = T(4, 'pod')
  const glo = T(4, 'głowicą')
  const naw = T(4, 'nawiń')
  const gil4 = T(4, 'gilzę')
  const kil = T(4, 'kilka')
  const gla = T(4, 'gładka')
  const nap = T(4, 'napięta')
  const s5 = S(5)
  const OPU = nap + 0.2
  const ZAB = Math.min(nap + 0.75, s5 - 0.3)
  const nawl = nawlekanie({ rol, gil, sci: kon, pce, pod: pod + 0.1, gora: naw - 0.05, naw: gil4, obr: kil - 0.1, nap, opu: OPU, zab: ZAB })
  const ZDJ = zal + 0.3 // stara, pomarszczona taśma zjeżdża z trzpieni
  const KZD = rol - 0.17
  const k3: Kl[] = [
    { t: s3 - 0.1, az: 30, el: 8, d: 100 * F, cel: [W / 2, 18, 0], fov: 28 },
    { t: otw + 0.4, az: 46, el: 12, d: 96 * F, cel: [W / 2, 20, 2], fov: 28 },
    { t: zal, az: 52, el: 12, d: 64 * F, cel: [XC + 1.4, 21, 8], fov: 28 },
    { t: rol + 0.1, az: 48, el: 12, d: 56 * F, cel: [XC + 2, 22, 8], fov: 28 },
    { t: gil + 0.1, az: 40, el: 14, d: 56 * F, cel: [XC + 2.4, 22.6, 9], fov: 28 },
    { t: kon + 0.1, az: 17, el: 16, d: 46 * F, cel: [XC - 0.4, 22.8, 11], fov: 28 },
    { t: pce, az: 34, el: 12, d: 42 * F, cel: [XC, 22, 9], fov: 28 },
    { t: pod + 0.1, az: 62, el: 5, d: 36 * F, cel: [XC + 1, 17.6, 12.5], fov: 28 },
    { t: glo + 0.3, az: 42, el: 9, d: 36 * F, cel: [XC, 18.6, 17], fov: 28 },
    { t: gil4 + 0.3, az: 24, el: 12, d: 31 * F, cel: [XC, 23.6, 15], fov: 28 },
    { t: kil + 0.2, az: 30, el: 11, d: 30 * F, cel: [XC, 23.2, 15], fov: 28 },
    { t: gla + 0.1, az: 8, el: 6, d: 26 * F, cel: [XC, 21.4, 19.6], fov: 28 },
    { t: nap + 0.2, az: 4, el: 6, d: 26 * F, cel: [XC, 21.2, 19.8], fov: 28 },
    { t: ZAB + 0.1, az: 18, el: 8, d: 33 * F, cel: [XC + 1, 20, 17], fov: 28 },
    { t: s5 + 0.3, az: 22, el: 8, d: 34 * F, cel: [XC + 1, 20, 17], fov: 28 },
  ]
  const p34: Poza = (d, t) => {
    const c = lot(t, k3)
    d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
    odlec(d, k(t, otw + 0.5, zal + 0.4, (v) => v))
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'kod', ugiecie: 0.75 })
    d.wydruk.kreski(1, 1.2)
    if (t < rol - 0.16) {
      const o = k(t, zal - 0.1, zal + 0.35, IO)
      otwarta(d, o)
      d.barwiaca({ kat: NAW_KAT * o, zm: 0.7 })
      przesunTasme(d, 46 * k(t, ZDJ, KZD, IN))
    } else nawl(d, t)
    return { kadr: c, ust: jasno({ ...cien(c), cien: 0.32 }) }
  }
  B.ujecie({ od: s3 - 0.1, doo: s5 + 0.5, sc: wejscie(s3 - 0.1, [-820, -360, 160, 700]), poza: p34 })
  B.podpis('rolka', [XC + KS * 0.3, 29.6, 1.6], rol + 0.4, T(3, 'do') - 0.24, 250, -130)
  B.podpis('pusta gilza', [XC + KS * 0.3, 27.9, 10.8], gil + 0.36, T(3, 'do') - 0.24, 330, 190)
  B.napis('do samego końca', T(3, 'do') - 0.1, s4 + 0.05)
  B.napis('kilka obrotów', kil - 0.05, gla - 0.14)
  B.napis('gładka i napięta', gla - 0.04, s5 - 0.12)
  B.dz('szum', s3 - 0.06, 0.45)
  B.dz('pokrywa', otw + 0.12, 0.7)
  B.dz('szum', otw + 0.6, 0.4)
  B.dz('dzwignia', zal + 0.2, 0.6)
  B.dz('wysun', ZDJ + 0.24, 0.6)
  B.dz('marszcz', ZDJ + 0.3, 0.4)
  B.dz('nasun', rol + 0.24, 0.6)
  B.dz('nasun', gil + 0.24, 0.6)
  B.dz('uderzenie', kon + 0.1, 0.8)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod + 0.2, 0.5)
  B.dz('wysun', naw + 0.3, 0.4)
  for (let i = 0; i < 4; i++) B.dz('wysun', kil + i * 0.4, 0.38 - 0.04 * i)
  B.dz('napiecie', nap, 1)
  B.dz('dzwignia', ZAB, 1)
  B.dz('uderzenie', ZAB, 0.5)

  // ═════ 5. Print Quality: Darkness niżej, potem Print Speed niżej; obok wstęga etykiet: kreski schodzą z nowych ═════
  const tem = T(5, 'temperatura')
  const dru5 = T(5, 'druku')
  const naj = T(5, 'najniższą')
  const wyr = T(5, 'wyraźny')
  const zwo = T(5, 'zwolnij')
  const drk = T(5, 'drukowanie')
  const s6 = S(6)
  const D = [20, 18, 16, 14, 12]
  const DK = [0, 1, 2, 3].map((i) => naj + 0.04 + i * 0.22)
  const PLUS = wyr - 0.02 // jedno oczko w górę: najniższa, przy której druk jest wyraźny
  const VS = [6, 5, 4]
  const VK = [drk - 0.04, drk + 0.22]
  const ktory = (t: number, K: number[]) => K.filter((a) => t >= a).length
  const nac = (t: number, K: number[]) => K.some((a) => t >= a - 0.02 && t < a + 0.1)
  const ciem = (t: number) => (t >= PLUS ? 14 : D[ktory(t, DK)])
  const lista: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC() }
  const lista2: StanEkranu = { e: 'lista', karta: 2, nag: 'Print', poz: LISTA_JAKOSC({ ciemnosc: '14.0' }) }
  const M5 = s5 - 0.06
  lotMenu(
    B,
    [
      { od: M5 + 0.04, e: { e: 'druk' }, tr: tem, traf: 0, r: R_EK(WIERSZ(0)[1] + 38) },
      { od: tem + 0.3, e: lista, tr: dru5 + 0.1, traf: 1, r: R_LISTA(1) },
      { od: dru5 + 0.36, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Darkness', v: ciem(t), min: 0, max: 30, d: 1, traf: t >= PLUS - 0.02 && t < PLUS + 0.12 ? 1 : nac(t, DK) ? -1 : undefined }) },
      { od: zwo - 0.3, e: lista2, tr: zwo, traf: 2, r: R_LISTA(2) },
      { od: zwo + 0.26, e: (t) => ({ e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: VS[ktory(t, VK)], min: 2, max: 6, d: 1, traf: nac(t, VK) ? -1 : undefined }) },
    ],
    s6 + 0.5
  )
  {
    const u = B.U[B.U.length - 1]
    const p0 = u.poza
    u.sc = wejscie(u.od, [-700, -240, 220, 680])
    u.doo = s6 + 0.5
    /** wstęga etykiet obok ekranu: zwalnia razem z Print Speed; od chwili TK nowe etykiety są już bez kresek */
    const v0 = 9
    const v1 = 4.5
    const TK = VK[1] + 0.1
    const drg = (t: number) => {
      const a = VK[0]
      const u2 = Math.max(0, Math.min(0.5, t - a))
      return v0 * (Math.min(t, a) - M5) + (v0 * u2 - ((v0 - v1) * u2 * u2) / 1) + v1 * Math.max(0, t - a - 0.5)
    }
    u.poza = (d, t) => {
      const r = p0(d, t)
      const s = d.tasmy[0]
      const posuw = 30 + drg(t)
      s.ustaw(0, 40, (q) => [0, 74 - q], 17, posuw, 'kod')
      s.kreski(1, 1.2, -1e6, 30 + drg(TK))
      const blady = 30 + drg(DK[3])
      const wyrazny = 30 + drg(PLUS)
      s.gestosc({ od: -1e6, l: 1, p: 1 }, { od: blady, l: 0.38, p: 0.38 }, { od: wyrazny, l: 1, p: 1 })
      const c = wBok(r.kadr, -0.15)
      const o = c.poz.map((v, i) => c.cel[i] + (v - c.cel[i]) * 1.42) as V3
      return { kadr: { ...c, poz: o, dy: 0.07 }, ust: r.ust }
    }
  }
  B.sciezka([['Menu', M5 + 0.12], ['Print', tem - 0.1], ['Print Quality', tem + 0.2], ['Darkness', dru5 + 0.3]], naj - 0.12)
  B.napis('najniższa, przy której druk jest wyraźny', naj - 0.06, zwo - 0.32, { rozm: 54 })
  B.sciezka([['Print Quality', zwo - 0.26], ['Print Speed', zwo + 0.2]], drk - 0.1)
  B.napis('wolniejszy druk', drk - 0.04, s6 - 0.1)
  B.dz('szum', M5 + 0.06, 0.45)
  B.dz('dotyk', tem, 0.6)
  B.dz('dotyk', dru5 + 0.1, 0.6)
  for (const a of [...DK, PLUS, ...VK]) B.dz('klik', a, 0.5)
  B.dz('dotyk', zwo, 0.6)
  B.dz('druk', M5 + 0.1, 0.3, { dl: s6 - M5 - 0.2 })

  // ═════ 6. Docisk: oba pokrętła schodzą do ustawienia, przy którym druk jest równy ═════
  const zmn = T(6, 'zmniejsz')
  const najn = T(6, 'najniższego')
  const dru6 = T(6, 'druk')
  const row = T(6, 'równy')
  const s7 = S(7)
  const ST = z421 ? [3, 2] : [3, 1]
  const pokr = (t: number) => {
    const a = k(t, zmn, zmn + 0.32, IO)
    const b = k(t, najn - 0.06, najn + 0.28, IO)
    return [lerp(lerp(4, 3.5, a), ST[0], b), lerp(lerp(3.5, 2.5, a), ST[1], b)]
  }
  const k6: Kl[] = [
    { t: s6 - 0.06, az: 34, el: 24, d: 40 * F, cel: [XK, 19.6, 19.4], fov: 28 },
    { t: zmn, az: 22, el: 28, d: 33 * F, cel: [XK, 19.8, 19.4], fov: 28 },
    { t: najn + 0.5, az: 14, el: 30, d: 32 * F, cel: [XK, 19.6, 19.6], fov: 28 },
    { t: dru6, az: 8, el: 34, d: 31 * F, cel: [XE, 16.6, 21.8], fov: 28 },
    { t: s7 + 0.4, az: 2, el: 38, d: 30 * F, cel: [XE, 16.2, 22.2], fov: 28 },
  ]
  const p6: Poza = (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    // taśma barwiąca zasłania wewnętrzne pokrętło: w tej scenie jej nie ma (scena wchodzi pasami z menu)
    d.kalka.visible = false
    const [a, b] = pokr(t)
    d.docisk(a, b)
    const p = 6 * (t - s6)
    d.etykiety({ posuw: 20 + p, wystaje: Math.min(3 + p, 10), druk: 'kod', ugiecie: 0.75 })
    const c = lot(t, k6)
    const sk = k(t, s6 + 0.2, s6 + 0.5, OUT) * (1 - k(t, dru6 + 0.1, dru6 + 0.4))
    d.skala(0, sk, azDo(c, 0), TUSZ, 1.1 + 0.25 * impuls(t, najn + 0.2, 0.4))
    d.skala(1, sk, azDo(c, 1), TUSZ, 1.1 + 0.25 * impuls(t, najn + 0.2, 0.4))
    return { kadr: c, ust: jasno({ podloga: false, cienR: 15 * F, cienCel: [XK, 18, 18] }) }
  }
  B.ujecie({ od: s6 - 0.06, doo: s7 + 0.5, sc: wejscie(s6 - 0.06, [-760, -260, 300, 800]), poza: p6 })
  B.napis('docisk jak najniższy', zmn - 0.04, dru6 - 0.1)
  B.napis('druk równy', row - 0.06, s7 - 0.1)
  B.dz('szum', s6, 0.45)
  B.dz('pokretlo', zmn + 0.3, 0.9)
  B.dz('pokretlo', najn + 0.26, 0.9)
  B.dz('druk', dru6 - 0.2, 0.4, { dl: 0.8 })

  // ═════ 7. Etykiety jeżdżą na boki; prowadnica dosuwa się, aż tylko dotyka krawędzi ═════
  const jez = T(7, 'jeździć')
  const dos = T(7, 'dosuń')
  const pro = T(7, 'prowadnicę')
  const kra = T(7, 'krawędzi')
  const s8 = S(8)
  const DOT = kra + 0.06
  const PX = ET_X + SZ // krawędź etykiet, przy której stoi prowadnica
  const k7: Kl[] = [
    { t: s7 - 0.1, az: 40, el: 40, d: 46 * F, cel: [XE, 12.6, 11], fov: 28 },
    { t: jez, az: 16, el: 52, d: 38 * F, cel: [XE, 12.4, 12.5], fov: 28 },
    { t: dos, az: 22, el: 46, d: 34 * F, cel: [XE + SZ * 0.2, 12.4, 12], fov: 28 },
    { t: DOT, az: 40, el: 30, d: 21 * F, cel: [PX, 14.2, 11.8], fov: 28 },
    { t: s8 + 0.3, az: 34, el: 32, d: 22 * F, cel: [PX - 0.4, 14.2, 11.8], fov: 28 },
  ]
  const odsuw = (t: number) => lerp(3.6, 0, k(t, pro - 0.1, DOT, IO)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
  const p7: Poza = (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    // głowica, belka i taśma barwiąca odjeżdżają w górę poza kadr, żeby było widać prowadnicę pod nimi
    const gora = 34 * k(t, s7 - 0.1, s7 + 0.45, IN)
    for (const g of [d.glowica, d.belka, d.kalka, d.trzpienie, d.napinacz]) {
      g.position.y += gora
      g.visible = t < s7 + 0.45
    }
    const uspok = 1 - k(t, DOT - 0.3, DOT, IO)
    const bok = (s: number) => uspok * (0.95 + 1.15 * Math.sin((t - s7) * 6.28 + s * 0.11))
    d.etykiety({ posuw: 14 * (t - s7), wystaje: 5, druk: 'puste', ugiecie: 0.7, bokS: bok })
    d.prowadnica.position.x = PX + odsuw(t)
    const c = lot(t, k7)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 18 * F, cienCel: [XE, 11, 11] }) }
  }
  B.ujecie({ od: s7 - 0.1, doo: s8 + 0.6, sc: wejscie(s7 - 0.1, [-880, -440, 60, 520, 900]), poza: p7 })
  B.podpis('prowadnica', (t) => [PX + 0.17 + odsuw(t), 15.2, 11.55], pro + 0.06, kra - 0.2, -300, -200)
  B.napis('tylko dotyka krawędzi', kra - 0.06, s8 - 0.3) // znika, zanim pasy kadru 8 ruszą (S8A)
  B.dz('szum', s7, 0.45)
  B.dz('wysun', jez, 0.35)
  B.dz('wysun', jez + 0.5, 0.35)
  B.dz('wysun', pro, 0.45)
  B.dz('nasun', DOT, 0.7)
  B.dz('klik', DOT, 0.8)

  // ═════ 8. Kadr zjeżdża się w całość: gładka taśma, czysta etykieta, zielone koło i „GOTOWE” ═════
  const gl8 = T(8, 'gładka')
  const ety8 = T(8, 'etykieta')
  const czy = T(8, 'czysta')
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const S8A = s8 - 0.1 // pasy zjeżdżają się od tej chwili
  const ZLOZ = S8A + 0.55
  const GF = got - 0.28 // zielone koło startuje tuż przed „Gotowe”
  const G0 = GF + 0.32 // słowo dopiero, gdy zielone zalało cały kadr
  const dal = T(9, 'dalej')
  const G1 = s9 - 0.1
  const k8: Kl[] = [
    { t: S8A, az: -10, el: 4, d: 25 * F, cel: [XC, 21.4, 21.2], fov: 30 },
    { t: gl8 + 0.2, az: 4, el: 6, d: 22 * F, cel: [XC, 21.6, 21.3], fov: 30 },
    { t: ety8 + 0.2, az: 6, el: 30, d: 22 * F, cel: [XE, 16.8, 22.6], fov: 30 },
    { t: czy + 0.2, az: 4, el: 42, d: 20 * F, cel: [XE, 15.6, 23.4], fov: 30 },
    { t: s9, az: 2, el: 44, d: 19.5 * F, cel: [XE, 15.5, 23.5], fov: 30 },
  ]
  const p8: Poza = (d, t) => {
    d.obudowa(false)
    d.rolka.visible = d.wieszak.visible = false
    const p = 9 * (t - S8A)
    d.etykiety({ posuw: 20 + p, wystaje: Math.min(2.6 + 0.8 * p, 12), druk: 'kod', ugiecie: 0.8, od: -9 })
    d.barwiaca({ posuw: p })
    const c = lot(t, k8)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 15 * F, cienCel: [XC, 18, 19] }) }
  }
  // pasy tej samej sceny nadjeżdżają z obu stron wzdłuż kresek i zamykają kadr
  const zj = (t: number) => 1 - k(t, S8A, ZLOZ, Easing.bezier(0.2, 0.7, 0.3, 1))
  kawalki(B, p8, S8A, ZLOZ + 0.02, [-560, -100, 360, 800], (t) => [1500, -1500, 1500, -1500, 1500].map((v) => v * zj(t)), { lin: (t) => 6 * k(t, S8A, S8A + 0.1) * (1 - k(t, ZLOZ - 0.04, ZLOZ + 0.02)) })
  B.ujecie({ od: ZLOZ, doo: s9 + 0.5, poza: p8 })
  // zielony kadr z czystej etykiety: cała drukarka, za nią słowo
  const kG: Kl[] = [
    { t: GF, az: 16, el: 7, d: 110 * F, cel: [W / 2, 25, 2], fov: 28 },
    { t: G1 + 0.4, az: 9, el: 7, d: 114 * F, cel: [W / 2, 25.6, 2], fov: 28 },
  ]
  const sG = haslo({ tx: 'GOTOWE', ref: lot(G0 + 0.3, kG, { dryf: 0 }), szer: 0.7 })
  const pG = (d: Drukarka, t: number) => {
    const p = 2 * SKOK + wysun(t, GF - 0.1, GF + 0.4, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.9 })
    return lot(t, kG)
  }
  B.ujecie({
    od: GF,
    doo: G1 + 0.5,
    krag: { p: naEt(1.4, SZ / 2, 0.8), dl: 0.3 },
    poza: (d, t) => {
      const c = pG(d, t)
      sG(d, c, oknoSlowa(t, G0, G1), '#FFFFFF', { dy: -0.9 * (1 - k(t, G0, G0 + 0.28, OUT)) })
      return { kadr: c, ust: zalane(ZIEL, cien(c)) }
    },
  })
  B.podpis('taśma gładka', [XC + 0.6, 22.4, 21.45], gl8 - 0.04, ety8 - 0.1, -330, -180)
  B.podpis('etykieta czysta', naEt(2.6, SZ * 0.5, 0.8), czy - 0.04, GF - 0.1, 320, -150)
  B.dz('szum', S8A, 0.5)
  B.dz('nasun', ZLOZ - 0.04, 0.9)
  B.dz('uderzenie', ZLOZ, 0.6)
  B.dz('druk', ZLOZ, 0.35, { dl: GF - ZLOZ })
  B.dz('lampka', GF + 0.02, 0.9)
  B.dz('uderzenie', G0 + 0.02, 1)

  // ═════ 9. Dalej się marszczy: kadr znowu pęka; głowica i wałek rozjeżdżają się i stoją krzywo ═════
  const mar9 = T(9, 'marszczy')
  const glo9 = T(9, 'głowica')
  const wal = T(9, 'wałek')
  const zle = T(9, 'źle')
  const zgl = T(9, 'zgłoś')
  // po zielonym: zbliżenie wylotu wchodzi pasami, wychodzi następna etykieta i na „marszczy” ma znowu kreski
  const kJ: Kl[] = [
    { t: G1, az: -8, el: 50, d: 16 * F, cel: [XE, 15.0, 24.0], fov: 38 },
    { t: glo9 + 0.4, az: 4, el: 56, d: 14.5 * F, cel: [XE, 14.6, 24.4], fov: 38 },
  ]
  const pJ: Poza = (d, t) => {
    const p = 3 * SKOK + wysun(t, dal - 0.1, dal + 0.4, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'kod', ugiecie: 0.9 - 0.1 * drga(t, dal + 0.4, 5, 6) })
    d.wydruk.kreski([k(t, mar9 - 0.06, mar9 + 0.06, OUT), k(t, mar9 + 0.04, mar9 + 0.16, OUT), 0], 1.3, 3 * SKOK + 1.6)
    const c = lot(t, kJ)
    return { kadr: c, ust: jasno({ ...cien(c), cien: 0.3 }) }
  }
  B.ujecie({ od: G1, doo: mar9 + 0.36, sc: wejscie(G1, [-600, 0, 600], 0.4), poza: pJ })
  const x9 = (t: number) => k(t, mar9 + 0.26, mar9 + 0.58, SPR)
  kawalki(B, pJ, mar9 + 0.26, glo9 + 0.4, [-520, -80, 380], (t) => [70, -84, 52, -96].map((v) => v * x9(t)), { zb: (t) => 0.12 * x9(t), lin: (t) => 6 * Math.min(1, x9(t) * 2), kol: ZOLTE })
  const G9 = glo9 - 0.02
  const XM = (-2 + 10.3 + W) / 2
  const k9: Kl[] = [
    { t: G9 - 0.1, az: -26, el: 18, d: 44 * F, cel: [XM, 17.4, 18], fov: 28 },
    { t: T(9, 'albo'), az: -12, el: 14, d: 34 * F, cel: [XM, 17.6, 19], fov: 28 },
    { t: zle, az: 2, el: 14, d: 33 * F, cel: [XM, 17.8, 19.4], fov: 28 },
    { t: zgl + 0.1, az: 10, el: 15, d: 32 * F, cel: [XM, 17.8, 19.4], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    przygotuj(d)
    tylkoPustka(d)
    d.mech.visible = d.glowica.visible = true
    // z mechanizmu zostają dwie części: głowica u góry i wałek pod nią
    for (const c of d.mech.children) c.visible = c === d.walek
    const r = k(t, G9 - 0.1, G9 + 0.4, OUT)
    const kr = k(t, zle - 0.06, zle + 0.3, SPR)
    const dr = 0.012 * Math.sin(t * 40) * impuls(t, zle - 0.04, 0.5)
    d.glowica.position.y += lerp(0, 2.6, r) + 0.12 * Math.sin(t * 1.7)
    d.glowica.rotation.set(0, 0.04 * kr, 0.06 * kr + dr)
    d.walek.position.y -= lerp(0, 3.0, r) + 0.1 * Math.sin(t * 1.5 + 1)
    d.walek.rotation.set(0, -0.05 * kr, -0.07 * kr - dr)
    // na wałku etykieta: to, co przeszło pod głowicą od „źle”, ma kreski
    const pe = 7 * (t - G9)
    const yE = d.walek.position.y + 0.77
    const s = d.tasmy[0]
    s.ustaw(-9, 1.6, (q) => [19.35 + q, yE], ET_X, pe, 'kod', SZ)
    s.kreski(1, 2, 7 * (zle - 0.05 - G9) + 1.2)
    // etykieta leży na wałku, więc przekrzywia się razem z nim (obrót wokół osi wałka)
    const P = d.walek.position
    s.g.rotation.copy(d.walek.rotation)
    s.g.position.copy(P).sub(P.clone().applyEuler(d.walek.rotation))
    const c = lot(t, k9)
    return { kadr: c, ust: jasno({ podloga: false, cienR: 16 * F, cienCel: [XM, 16, 19] }) }
  }
  B.ujecie({ od: G9, doo: zle + 0.5, sc: wejscie(G9, [-760, -520, -80, 380, 780]), poza: p9 })
  // „źle zamontowane”: czerwone koło z miejsca styku
  const STYK: V3 = [XM, 16.8, 19.35]
  B.ujecie({ od: zle - 0.08, krag: { p: STYK, dl: 0.34 }, poza: (d, t) => ({ ...p9(d, t), ust: czerwono({ podloga: false, cienR: 16 * F, cienCel: [XM, 16, 19] }) }) })
  B.podpis('głowica', [XM - 3, 20.4, 18.6], G9 + 0.44, zgl - 0.2, -250, -150, { poza: p9 })
  B.podpis('wałek dociskowy', [ET_X + SZ + 2, 13.0, 20.05], Math.max(wal + 0.04, G9 + 0.5), zgl - 0.2, 250, 110, { poza: p9 })
  B.dz('druk', dal - 0.1, 0.4, { dl: 0.5 })
  B.dz('klik', mar9, 0.5)
  B.dz('marszcz', mar9 + 0.28, 1)
  B.dz('szum', G9, 0.6)
  B.dz('uderzenie', G9 + 0.02, 0.6)
  B.dz('klik', glo9, 0.4)
  B.dz('klik', wal, 0.4)
  B.dz('lampka', zle - 0.06, 0.8)
  B.dz('prasa', zle, 0.7)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: STYK })
  return q
}

export const Zt411Kreski = utworzFilm('ZT411', kreski)
export const Zt421Kreski = utworzFilm('ZT421', kreski)
