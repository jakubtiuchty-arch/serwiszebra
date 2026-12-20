import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, ciemno, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { CZERWONY, CZUJ, DROGA, ET_X, SZER, ZIELONY, type Drukarka } from './model'
import { Budowa, CZ, SWIECI, ZIEL, cien, haslo, kalibracja111, odlec, oknoSlowa, panel, scenaKoncowa, trzymaj, utworzFilm, wBok, wcis, zalane, type Koniec, type St } from './Zestaw'

// ZT111: drukarka nie widzi etykiet, chociaż rolka jest w środku.
// Motyw: oko drukarki. Drukarka widzi tylko tyle, ile mieści się w okrągłym polu z wiązką czujnika. Okrąg zaciska się na czujniku,
// potem stoi w rogu kadru i na bieżąco pokazuje, czy etykieta weszła w wiązkę. Alarm to dwa czerwone koła, po jednym z każdej diody.

const kolo = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
const PUSTO = 'M0 0Z'
type Okrag = { x: number; y: number; r: number }
const mieszO = (a: Okrag, b: Okrag, x: number): Okrag => ({ x: lerp(a.x, b.x, x), y: lerp(a.y, b.y, x), r: lerp(a.r, b.r, x) })
/** obraz przesunięty tak, żeby środek kadru wypadł w punkcie (x, y) ekranu */
const wPunkt = (c: Kadr, x: number, y: number): Kadr => ({ ...wBok(c, (x - 960) / 1920), dy: (c.dy ?? 0) + (y - 540) / 1080 })
const Obrecz: React.FC<{ o: Okrag; kol?: string; gr?: number }> = ({ o, kol = '#FFFFFF', gr = 12 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    <circle cx={o.x} cy={o.y} r={Math.max(0, o.r)} fill="none" stroke={kol} strokeWidth={gr} />
  </svg>
)

const BOK = 2.1 // źle włożone: 2 cm od ścianki, wiązka idzie obok
const PELNY = 1250 // promień, przy którym okrąg zasłania cały kadr
const BLAD: St[] = ['r', null, null, 'r', null]
const GOTOWA: St[] = ['g', null, null, null, null]

/** mechanizm bez obudowy, sama ścianka z tyłu */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}

const etykiety = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  /** dwa koła rosnące jednocześnie z diod STATUS i SUPPLIES; x 0..1, null = cały kadr zakryty */
  const zDiod = (c: Kadr, x: number) => {
    if (x <= 0) return PUSTO
    if (x >= 1) return null
    const r = 1960 * Easing.inOut(Easing.poly(2.4))(x) + 2
    return [0, 3].map((i) => kolo(...naEkran(c, LED(i)), r)).join('')
  }

  // ═════ 1. Z oka czujnika na całą drukarkę; dwie diody zalewają kadr; rolka widoczna przez okrągły wycinek ═════
  const UC = 0.42 // etykiety uciekają z wiązki
  const nie = T(1, 'nie')
  const cho = T(1, 'chociaż')
  const rol = T(1, 'rolka')
  const AL = nie - 0.4
  const k0: Kl[] = [
    { t: 0, az: 46, el: 22, d: 13, cel: [-1.2, 10.5, 7.5], fov: 30, prz: -5 },
    { t: 1.2, az: 34, el: 23, d: 10.5, cel: [-1.5, 10.45, 7.5], fov: 30 },
  ]
  const k1: Kl[] = [
    { t: 0.3, az: 34, el: 10, d: 92, cel: [0, 17, 0], fov: 28 },
    { t: 1.2, az: 12, el: 6, d: 102, cel: [0, 21.6, 0], fov: 28 },
    { t: nie, az: 3, el: 5, d: 108, cel: [0, 23.2, 0], fov: 28 },
    { t: cho - 0.04, az: -3, el: 5, d: 104, cel: [0, 23.2, 0], fov: 28 },
    { t: rol + 0.16, az: 46, el: 11, d: 84, cel: [1, 15.4, -3], fov: 28 },
    { t: S(2) + 0.3, az: 54, el: 11, d: 78, cel: [1, 15, -4], fov: 28 },
  ]
  const s1 = haslo({ tx: 'BRAK ETYKIET', ref: lot(nie + 0.3, k1, { dryf: 0 }), szer: 0.82 })
  const zly = (d: Drukarka) => d.etykiety({ posuw: 11.4, wystaje: 1.6, bok: BOK, druk: 'puste', ugiecie: 0.8 })
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1)
    panel(d, t < AL ? GOTOWA : BLAD)
    zly(d)
    s1(d, c, oknoSlowa(t, nie - 0.02, cho + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, nie - 0.02, nie + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  // oko czujnika: etykiety pędzą przez wiązkę, zjeżdżają na bok i wiązka trafia w pustkę; potem okrąg chowa się w drukarce
  const OK0 = 0.56
  const OK1 = 1.12
  const oko0 = (t: number): Okrag => {
    const [x, y] = naEkran(lot(t, k1), CZ)
    const u = k(t, OK0, OK1, IO)
    return mieszO({ x: 960, y: 540, r: 1130 }, { x, y, r: 0 }, u)
  }
  B.ujecie({
    od: 0,
    doo: OK1,
    sc: (t) => (t < OK0 ? null : kolo(oko0(t).x, oko0(t).y, Math.max(0.1, oko0(t).r))),
    poza: (d, t) => {
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.prowadnica.visible = false
      const b = BOK * 1.5 * k(t, UC - 0.16, UC + 0.06, IN)
      d.etykiety({ posuw: 46 * t - 30 * Math.max(0, t - UC) ** 2, wystaje: 1.6, bok: b, druk: 'puste' })
      const jest = t < UC ? 1 : 0
      d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest)
      const o = oko0(t)
      return { kadr: wPunkt(lot(t, k0), o.x, o.y), ust: jasno({ cienR: 12, cienCel: [2, 11.5, 10], cien: 0 }) }
    },
  })
  B.N.push({ od: OK0, doo: OK1, el: (t) => <Obrecz o={oko0(t)} gr={14} /> })
  B.ujecie({ od: AL, sc: (t) => zDiod(lot(t, k1), k(t, AL, AL + 0.36, (v) => v)), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  // przez okrągły wycinek widać wnętrze zamkniętej drukarki: rolka jest
  const SR: V3 = [8, 13.8, -9.8]
  const wyc = (t: number): Okrag => {
    const [x, y] = naEkran(lot(t, k1), SR)
    return { x, y, r: 330 * k(t, rol - 0.14, rol + 0.22, SPR) }
  }
  B.ujecie({
    od: rol - 0.14,
    sc: (t) => (wyc(t).r < 2 ? PUSTO : kolo(wyc(t).x, wyc(t).y, wyc(t).r)),
    doo: S(2) + 0.36,
    poza: (d, t) => {
      const c = lot(t, k1)
      bezObudowy(d)
      zly(d)
      d.rolka.rotation.x += 0.12 * impulsik(t, T(1, 'jest'))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.N.push({ od: rol - 0.14, doo: S(2) - 0.04, el: (t) => <Obrecz o={wyc(t)} /> })
  B.podpis('rolka jest', [9.4, 19.4, -15], T(1, 'jest') - 0.08, S(2) - 0.22, 330, -200)
  B.dz('druk', 0, 0.5, { dl: 0.42 })
  B.dz('wysun', UC, 0.6)
  B.dz('lampka', UC + 0.08, 0.6)
  B.dz('szum', OK0 + 0.2, 0.5)
  B.dz('lampka', AL, 1)
  B.dz('uderzenie', nie, 1)
  B.dz('wysun', cho + 0.2, 0.4)
  B.dz('klik', rol, 0.7)

  // ═════ 2. Dwie diody w ciemności; świecą bez przerwy: dwie czerwone linie biegną w dół i schodzą się w jedną wiązkę ═════
  const s2 = S(2)
  const s3 = S(3)
  const dwo = T(2, 'dwóch')
  const DIO = T(2, 'czerwonych')
  const sta = T(2, 'pierwsza')
  const sap = T(2, 'czwarta')
  const swi = T(2, 'świecą')
  const k2: Kl[] = [
    { t: s2 - 0.1, az: -16, el: 8, d: 17, cel: [-8.4, 24.4, 20.5], fov: 27 },
    { t: dwo, az: -9, el: 6, d: 14.4, cel: [-8.4, 25.2, 20.5], fov: 27 },
    { t: sta, az: 8, el: 4, d: 10.6, cel: [-8.6, 25.3, 20.5], fov: 27 },
    { t: sap + 0.3, az: -2, el: 4, d: 11.2, cel: [-8.3, 25.2, 20.5], fov: 27 },
    { t: s3 - 0.36, az: 6, el: 4, d: 11.2, cel: [-8.4, 25.1, 20.5], fov: 27 },
    { t: s3 + 0.1, az: 6, el: 2, d: 12, cel: [-8.4, 23.6, 20.5], fov: 27 },
  ]
  const NOC = { tlo: '#2A0908', kluczSila: 0.6, niebo: 0.6, otoczenie: 0.3 }
  B.ujecie({
    od: s2,
    krag: { p: SR, dl: 0.36 },
    poza: (d, t) => {
      panel(d, BLAD)
      const c = lot(t, k2)
      return { kadr: c, ust: czerwono({ ...cien(c), ...NOC }) }
    },
  })
  const ZLEJ = s3 - 0.32
  B.N.push({
    od: dwo - 0.06,
    doo: s3 + 0.12,
    el: (t) => {
      const c = lot(t, k2)
      const [bx] = naEkran(lot(s3, k3), CZ)
      const m = k(t, ZLEJ, s3 - 0.04, IO)
      const zn = 1 - k(t, s3, s3 + 0.12)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: zn }}>
          {[0, 3].map((i, j) => {
            const [x, y] = naEkran(c, LED(i))
            const ob = k(t, j ? DIO - 0.06 : dwo - 0.06, (j ? DIO : dwo) + 0.22, SPR)
            const dl = k(t, swi - 0.04 + 0.06 * j, swi + 0.5 + 0.06 * j, IO)
            const X = lerp(x, bx, m)
            const r = 62 * ob * (1 - m)
            return (
              <g key={i}>
                {dl > 0 && <line x1={X} x2={X} y1={lerp(y, 0, m)} y2={lerp(y, 1090, dl)} stroke={CZERWONY} strokeWidth={lerp(16, 10, m)} />}
                {r > 1 && <circle cx={x} cy={y} r={r} fill="none" stroke="#FFFFFF" strokeWidth={9} />}
                {dl > 0 && m < 1 && <circle cx={X} cy={lerp(y, -20, m)} r={15} fill={SWIECI.r} />}
              </g>
            )
          })}
        </svg>
      )
    },
  })
  B.podpis('STATUS', [LED(0)[0], LED(0)[1] + 0.34, LED(0)[2]], sta - 0.04, swi + 0.5, 60, -230)
  B.podpis('SUPPLIES', [LED(3)[0], LED(3)[1] + 0.34, LED(3)[2]], sap - 0.04, swi + 0.5, 150, -230)
  B.napis('świecą bez przerwy', swi - 0.04, ZLEJ - 0.04, { x: 905, y: 820 })
  B.dz('szum', s2, 0.4)
  B.dz('lampka', dwo, 0.9)
  B.dz('lampka', DIO, 0.9)
  B.dz('klik', sta, 0.4)
  B.dz('klik', sap, 0.4)
  B.dz('prad', swi + 0.1, 0.4)
  B.dz('wysun', ZLEJ + 0.14, 0.5)

  // ═════ 3. Okrąg zaciska się na czujniku: rolka znika w ciemności ═════
  const nw = T(3, 'nie')
  const wid = T(3, 'widzi', 2)
  const ten = T(3, 'ten')
  const s4 = S(4)
  const s5 = S(5)
  const s6 = S(6)
  const k3: Kl[] = [
    { t: s3 - 0.1, az: 70, el: 9, d: 66, cel: [2, 13.4, -2], fov: 28 },
    { t: nw + 0.3, az: 64, el: 10, d: 62, cel: [2, 13.2, -1.6], fov: 28 },
    { t: wid, az: 58, el: 12, d: 54, cel: [1.6, 12.6, 0], fov: 28 },
    { t: T(3, 'przechodzi') + 0.1, az: 44, el: 22, d: 20, cel: [-1, 10.8, 6.6], fov: 29 },
    { t: ten + 0.1, az: 35, el: 23, d: 14, cel: [-1.5, 10.5, 7.4], fov: 30 },
    { t: s4 + 0.1, az: 28, el: 23, d: 12.4, cel: [-1.7, 10.45, 7.5], fov: 30 },
  ]
  const ROG: Okrag = { x: 318, y: 762, r: 236 }
  const DO_ROGU = s4 - 0.1
  /** okrąg „oka” od sceny 3 do początku 6 */
  const oko = (t: number): Okrag => {
    const [x, y] = naEkran(lot(Math.min(t, s4 + 0.1), k3), CZ)
    const r = lerp(lerp(1500, 96, k(t, nw - 0.02, nw + 0.46, IOQ)), 440, k(t, wid + 0.1, ten + 0.1, IO))
    return mieszO({ x, y, r }, ROG, k(t, DO_ROGU, DO_ROGU + 0.46, IO))
  }
  // włożenie etykiet: wspólne dla szerokiego ujęcia i dla oka w rogu
  const wsu = T(4, 'wsuń')
  const szc = T(4, 'szczelinę')
  const sam = T(4, 'samego')
  const KONC = T(4, 'końca') + 0.06
  const wloz = (d: Drukarka, t: number) => {
    const wy = k(t, wsu - 0.5, wsu + 0.06, IO)
    const we = k(t, wsu + 0.14, szc + 0.2, IO) * 0.72 + 0.28 * k(t, sam - 0.1, KONC, IN)
    const b = BOK + (10.5 - BOK) * wy * (1 - we) - BOK * we
    const r = lerp(BOK, 0, we)
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: r, bokS: (s) => (b - r) * k(s, -DROGA + 1, -DROGA + 7), druk: 'puste', podnies: 2.1 * k(t, wsu - 0.5, wsu - 0.15, OUT) * (1 - k(t, szc, szc + 0.3)) })
    const jest = k(t, KONC - 0.06, KONC + 0.03)
    d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, 1, jest)
    return jest
  }
  const p3 = (d: Drukarka, t: number): Kadr => {
    bezObudowy(d)
    const g = k(t, wid - 0.1, T(3, 'co') + 0.1, IO)
    d.glowica.position.y += 40 * g
    d.kalka.position.y += 34 * g
    d.glowica.visible = d.kalka.visible = g < 0.98
    d.prowadnica.visible = false
    zly(d)
    d.swiatlo(CZERWONY, 1, 0)
    return lot(t, k3)
  }
  // kadr otwiera się jak drzwi od czerwonej linii, która staje się wiązką czujnika
  const drzwi = (t: number) => {
    const x = k(t, s3, s3 + 0.34, IO)
    if (x <= 0) return PUSTO
    if (x >= 1) return null
    const [X] = naEkran(lot(t, k3), CZ)
    return `M${(X - 1600 * x).toFixed(1)} 0H${(X + 1700 * x).toFixed(1)}V1080H${(X - 1600 * x).toFixed(1)}Z`
  }
  B.ujecie({
    od: s3,
    sc: drzwi,
    poza: (d, t) => {
      const c = p3(d, t)
      d.przygasRolke(0.05)
      d.tasma.barwa(0.4)
      return { kadr: c, ust: ciemno({ cienR: 24, cienCel: [0, 11, 4], niebo: 0.34, otoczenie: 0.2, kluczSila: 0.6 }) }
    },
  })

  // ═════ 4–5. Szeroki plan z okiem w rogu: pokrywa, głowica, etykiety w szczelinę, prowadnica ═════
  const otw = T(4, 'otwórz')
  const pod = T(4, 'podnieś')
  const dos = T(5, 'dosuń')
  const pro = T(5, 'prowadnicę')
  const DOT = T(5, 'dotykać') + 0.04
  const KR = ET_X + SZER
  // odległość prowadnicy od krawędzi etykiet
  const odst = (t: number) => lerp(lerp(13, 2.6, k(t, dos - 0.1, pro + 0.3, IO)), 0, k(t, T(5, 'tylko') - 0.06, DOT, IO))
  const k4: Kl[] = [
    { t: s4 - 0.1, az: 34, el: 12, d: 112, cel: [0, 19, 0], fov: 28 },
    { t: otw + 0.5, az: 46, el: 15, d: 122, cel: [-2, 21.6, 0], fov: 28 },
    { t: pod, az: 58, el: 16, d: 72, cel: [1, 17.6, 8], fov: 28 },
    { t: T(4, 'głowicę') + 0.3, az: 62, el: 17, d: 52, cel: [0.6, 15.6, 11], fov: 28 },
    { t: wsu + 0.1, az: 60, el: 24, d: 48, cel: [1.4, 14, 9.6], fov: 28 },
    { t: sam, az: 50, el: 27, d: 42, cel: [0.6, 13.4, 10], fov: 28 },
    { t: s5 - 0.1, az: 44, el: 28, d: 40, cel: [0.4, 13.2, 10], fov: 28 },
    { t: dos + 0.3, az: 14, el: 66, d: 46, cel: [0.2, 11, 9.4], fov: 28 },
    { t: DOT, az: 4, el: 70, d: 35, cel: [1.6, 11, 9.8], fov: 28 },
    { t: s6 + 0.3, az: -2, el: 66, d: 34, cel: [1.8, 11, 9.8], fov: 28 },
  ]
  B.ujecie({
    od: DO_ROGU,
    poza: (d, t) => {
      const c = lot(t, k4)
      panel(d, t < KONC + 0.1 ? BLAD : GOTOWA)
      d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
      d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.02, pod + 0.36, IO)
      d.glowica.rotation.x = -0.5 * k(t, pod + 0.34, pod + 0.62, SPR) - 0.012 * drga(t, pod + 0.6, 7, 8)
      wloz(d, t)
      // do ujęcia z góry części obudowy i głowica odlatują
      const x = k(t, s5 - 0.05, s5 + 0.5, (v) => v)
      if (x > 0) {
        odlec(d, x)
        // otwarta pokrywa ucieka w górę, a nie w bok, żeby nie przeleciała przed kamerą; odlec zeruje jej obrót
        d.otworz(1)
        d.czesci.drzwi.position.set(0.05, 27.45 + 70 * k(t, s5 - 0.05, s5 + 0.4, IN), 0)
        const u = k(t, s5 - 0.05, s5 + 0.5, IN)
        d.glowica.position.y += 46 * u
        d.kalka.position.y += 46 * u
        d.glowica.visible = d.kalka.visible = u < 1
      }
      d.prowadnica.visible = t > s5 + 0.1 || t < wsu - 0.5
      d.prowadnica.position.x = KR + (t < s5 ? 2.4 : odst(t)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
      return { kadr: c, ust: jasno({ ...cien(c), podloga: x < 1 }) }
    },
  })
  // linia styku na krawędzi etykiet
  B.N.push({
    od: DOT,
    doo: s6 + 0.1,
    el: (t, c) => {
      const u = k(t, DOT, DOT + 0.3, OUT)
      const P = (z: number) => naEkran(c, [KR, 11.1, z])
      const [a, b] = [P(lerp(11, 4.5, u)), P(lerp(11, 16.5, u))]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, s6 - 0.06, s6 + 0.08) }}>
          <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ZIEL} strokeWidth={14} strokeLinecap="round" />
        </svg>
      )
    },
  })
  // samo oko
  const GRUBO = s6 - 0.06
  const kR: Kl[] = [
    { t: s4, az: 34, el: 23, d: 24, cel: [-1.3, 10.7, 7.5], fov: 30 },
    { t: s6 + 0.4, az: 26, el: 24, d: 22, cel: [-1.5, 10.6, 7.5], fov: 30 },
  ]
  B.ujecie({
    od: s3,
    doo: s6 + 0.3,
    sc: (t) => {
      if (t < s3 + 0.34) return drzwi(t)
      const o = oko(t)
      return kolo(o.x, o.y, o.r)
    },
    poza: (d, t) => {
      if (t < DO_ROGU) {
        const c = p3(d, t)
        return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cien: 0.2 }) }
      }
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.prowadnica.visible = false
      wloz(d, t)
      const u = k(t, DO_ROGU, DO_ROGU + 0.46, IO)
      const o = oko(t)
      const a = lot(t, k3)
      const b = wPunkt(lot(Math.max(t, s4), kR), ROG.x, ROG.y)
      const [ax, ay] = naEkran(a, CZ)
      const c = u >= 1 ? b : wPunkt(mieszK(a, lot(s4, kR), u), o.x + (960 - ax) * (1 - u), o.y + (540 - ay) * (1 - u))
      return { kadr: c, ust: jasno({ cienR: 12, cienCel: [2, 11.5, 10], cien: 0, podloga: false }) }
    },
  })
  B.N.push({
    od: nw,
    doo: GRUBO + 0.02,
    el: (t) => {
      const j = k(t, KONC - 0.04, KONC + 0.06)
      const o = oko(t)
      const ram = t < DO_ROGU + 0.1 ? '#FFFFFF' : TUSZ
      return <Obrecz o={{ ...o, r: o.r * (1 + 0.1 * impulsik(t, KONC)) }} kol={j > 0.5 ? ZIEL : ram} gr={lerp(12, 18, j)} />
    },
  })
  B.napis('rolki nie widzi', T(3, 'rolki') - 0.2, wid + 0.08, { x: 1330 })
  B.napis('tylko to, co przechodzi', T(3, 'tylko') + 0.1, ten - 0.04)
  B.podpis('czujnik etykiet', CZ, ten + 0.02, s4 - 0.16, 560, -300)
  B.napis('głowica może być gorąca', pod + 0.1, wsu - 0.1)
  B.napis('w szczelinę czujnika', szc - 0.3, sam - 0.18)
  B.napis('do samego końca', sam - 0.1, s5 - 0.06)
  B.podpis('prowadnica', (t) => [KR + odst(t) + 0.3, 12, 11.4], pro + 0.18, T(5, 'tylko') - 0.1, 220, -280)
  B.napis('tylko dotyka', DOT - 0.06, s6 - 0.12)
  B.dz('klik', s3, 0.6)
  B.dz('prasa', nw + 0.3, 0.8)
  B.dz('szum', wid + 0.2, 0.5)
  B.dz('klik', ten, 0.5)
  B.dz('wysun', DO_ROGU + 0.2, 0.5)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('dzwignia', pod + 0.36, 0.9)
  B.dz('wysun', wsu - 0.2, 0.4)
  B.dz('nasun', szc, 0.7)
  B.dz('klik', KONC, 1)
  B.dz('lampka', KONC + 0.04, 0.7)
  B.dz('szum', s5 + 0.2, 0.5)
  B.dz('nasun', pro + 0.2, 0.5)
  B.dz('klik', DOT, 0.9)

  // ═════ 6. Oko rośnie na cały kadr: w wiązce kurz ═════
  const kur = T(6, 'kurz')
  const wyd = T(6, 'wydmuchaj')
  const s7 = S(7)
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 26, el: 24, d: 19, cel: [-1.5, 10.5, 7.5], fov: 30 },
    { t: kur, az: 52, el: 15, d: 8.6, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd - 0.05, az: 62, el: 13, d: 7.8, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd + 0.7, az: 66, el: 15, d: 10.4, cel: [-1.3, 10.45, 7.5], fov: 30 },
    { t: s7 + 0.3, az: 50, el: 19, d: 12, cel: [-1.1, 10.5, 7.5], fov: 30 },
  ]
  const duze = (t: number) => k(t, GRUBO, GRUBO + 0.4, IO)
  const WROT = T(6, 'powietrzem') + 0.24 // etykieta wraca w czystą wiązkę
  B.ujecie({
    od: GRUBO,
    sc: (t) => {
      const u = duze(t)
      if (u >= 1) return null
      const o = mieszO(ROG, { x: 960, y: 540, r: PELNY }, u)
      return kolo(o.x, o.y, o.r)
    },
    poza: (d, t) => {
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.mech.visible = d.prowadnica.visible = false
      const b = k(t, wyd + 0.02, wyd + 0.62, (x) => x)
      d.ustawKurz(t < wyd + 0.7 ? k(t, GRUBO, kur, (x) => x) * 0.6 + 0.4 : 0, t, b)
      const e = k(t, WROT - 0.4, WROT, IOQ)
      d.etykiety({ posuw: 11.4, wystaje: -6, bok: 9 * (1 - e), druk: 'puste' })
      d.wydruk.g.visible = false
      d.rolka.visible = false
      d.tasma.g.visible = e > 0
      const jest = t > WROT - 0.05 ? 1 : 0
      d.swiatlo(jest ? ZIELONY : CZERWONY, lerp(0.3, 1, k(t, wyd + 0.1, wyd + 0.5)) * (1 + 0.12 * Math.sin(t * 23) * (1 - b)), jest)
      const r = k(t, wyd - 0.4, wyd - 0.04, OUT) - k(t, wyd + 0.62, wyd + 0.95, IN)
      d.rurka.visible = r > 0.001
      d.rurka.position.set(lerp(9, 0.5, r), CZUJ.y + 0.06, CZUJ.z + 0.35)
      d.rurka.rotation.set(0, -0.2, 0.05)
      const u = duze(t)
      const c = lot(t, k6)
      return { kadr: u < 1 ? wPunkt(c, lerp(ROG.x, 960, u), lerp(ROG.y, 540, u)) : c, ust: ciemno({ tlo: '#1D2226', cienR: 9, cienCel: [0, 10.4, 7.5], kluczSila: 1.6, klucz: [10, 34, 30], niebo: 0.62, otoczenie: 0.34 }) }
    },
  })
  B.napis('sprężone powietrze', T(6, 'sprężonym') - 0.06, s7 - 0.08)
  B.podpis('kurz w czujniku', [-2.1, 10.2, 7.7], kur - 0.06, wyd - 0.14, 430, -270)
  B.dz('szum', GRUBO + 0.1, 0.5)
  B.dz('powietrze', wyd + 0.03, 0.9)
  B.dz('wysun', WROT - 0.2, 0.5)
  B.dz('lampka', WROT, 0.7)

  // ═════ 7. Diody dalej świecą: PAUSE i CANCEL przez dwie sekundy ═════
  const skl = T(7, 'skalibruj')
  const HOLD = T(7, 'pauzy') + 0.3
  const PUSC = HOLD + 2
  const n3 = T(8, 'naciśnięcie') + 0.22
  const K8 = { a: PUSC + 0.12, b: S(9), pod: T(8, 'podkład'), z1: T(8, 'głowicę') + 0.2, n1: T(8, 'pauzę') + 0.06, o2: T(8, 'potem') - 0.1, etk: T(8, 'z') - 0.04, z2: T(8, 'z') + 0.38, n2: T(8, 'trzecie') - 0.12 }
  const SOCZ: Okrag = { x: 1520, y: 650, r: 270 } // oko z przyciskiem PAUSE
  const MALE0 = PUSC + 0.16
  const DUZE0 = n3 + 0.16
  const s9 = S(9)
  const s10 = S(10)
  const zie = T(9, 'zielony')
  const got = T(9, 'gotowe')
  const G0 = H.GUZ(0)
  const k7: Kl[] = [
    { t: s7 - 0.1, az: -20, el: 6, d: 14, cel: [-8.4, 25, 20.5], fov: 27 },
    { t: skl, az: -6, el: 5, d: 13.4, cel: [-8.4, 24.9, 20.5], fov: 27 },
    { t: T(7, 'przytrzymaj') + 0.3, az: 5, el: 6, d: 17.6, cel: [-8.45, 24, 20.6], fov: 27 },
    { t: PUSC, az: -3, el: 5, d: 16.4, cel: [-8.45, 23.8, 20.6], fov: 27 },
    { t: MALE0 + 0.46, az: -8, el: 6, d: 17, cel: G0, fov: 27 },
    { t: n3, az: 8, el: 5, d: 15.4, cel: G0, fov: 27 },
    { t: DUZE0 + 0.2, az: 8, el: 5, d: 26, cel: [-7.6, 22, 18], fov: 27 },
    { t: s9 - 0.1, az: 20, el: 7, d: 108, cel: [0, 19, 2], fov: 28 },
    { t: zie, az: 13, el: 6, d: 100, cel: [0, 20.6, 1], fov: 28 },
    { t: got, az: 7, el: 5, d: 106, cel: [0, 23.2, 0], fov: 28 },
    { t: s10 + 0.1, az: 0, el: 5, d: 102, cel: [0, 23.2, 0], fov: 28 },
    { t: s10 + 0.9, az: -8, el: 5, d: 88, cel: [-1, 22.4, 2], fov: 28 },
  ]
  const st7 = (t: number): St[] => {
    if (t < PUSC) return BLAD
    if (t < PUSC + 0.24) return ['y', 'y', null, null, null]
    if (t < n3) return [null, ((t * 2) % 1) < 0.5 ? 'y' : null, null, null, null]
    return t < s10 + 0.2 ? GOTOWA : BLAD
  }
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k7, { dryf: 0 }), szer: 0.74 })
  const mala = (t: number) => k(t, MALE0, MALE0 + 0.46, IO) * (1 - k(t, DUZE0, DUZE0 + 0.42, IO))
  const p7 = (d: Drukarka, t: number): Kadr => {
    const m = mala(t)
    panel(d, st7(t))
    const tr = trzymaj(t, HOLD, PUSC)
    d.wcisnij(0, Math.max(tr, wcis(t, K8.n1), wcis(t, K8.n2), wcis(t, n3)))
    d.wcisnij(2, tr)
    const p = bieg(t, n3 + 0.3, s10 - 0.2, 13)
    d.etykiety({ posuw: p, wystaje: Math.min(15.4, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    const c = lot(t, k7)
    s9w(d, c, oknoSlowa(t, got - 0.02, s10 + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.02, got + 0.26, OUT)) })
    // przycisk stoi nieco nad środkiem oka, żeby podpis PAUSE pod nim był cały
    return m > 0 ? wPunkt(c, lerp(960, SOCZ.x, m), lerp(540, SOCZ.y - 50, m)) : c
  }
  B.ujecie({ od: s7 + 0.34, doo: MALE0, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: jasno(cien(c)) } } })
  // czerwień wychodzi z obu diod i na „skalibruj” wraca do nich
  const czer = (t: number) => k(t, s7 - 0.04, s7 + 0.32, (v) => v) * (1 - k(t, skl, skl + 0.42, (v) => v))
  B.ujecie({ od: s7 - 0.04, doo: skl + 0.42, sc: (t) => zDiod(lot(t, k7), czer(t)), poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.R.push({ i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  B.napis('PAUSE + CANCEL, 2 sekundy', T(7, 'przytrzymaj') + 0.3, PUSC + 0.06)
  B.podpis('dalej czerwone', LED(3), T(7, 'dalej') - 0.04, skl - 0.1, 190, -215)
  B.dz('lampka', s7, 1)
  B.dz('szum', skl + 0.1, 0.45)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.5)
  B.dz('klik', PUSC, 0.7)

  // ═════ 8. Kalibracja: czujnik na całym kadrze, w oku przycisk PAUSE i licznik naciśnięć ═════
  const B2 = new Budowa(B.T, B.dane, B.H) // sam ruch z zestawu, bez dzielenia kadru na pół
  const kal = kalibracja111(B2, K8)
  B.ujecie({
    od: MALE0,
    doo: DUZE0 + 0.42,
    poza: (d, t) => {
      const r = kal.poza(d, t)
      return { kadr: wBok(r.kadr, 0.06), ust: r.ust }
    },
  })
  for (const x of B2.D) if (!(x.p === 'wysun' && x.t < K8.a + 0.2)) B.D.push(x)
  B.dz('wysun', MALE0 + 0.2, 0.5)
  B.dz('dotyk', n3, 1)
  B.dz('klik', n3 + 0.02, 0.8)
  const oko8 = (t: number) => mieszO({ x: 960, y: 540, r: PELNY }, SOCZ, mala(t))
  B.ujecie({
    od: MALE0,
    sc: (t) => {
      const o = oko8(t)
      return mala(t) <= 0 ? null : kolo(o.x, o.y, o.r)
    },
    poza: (d, t) => {
      const c = p7(d, t)
      return { kadr: c, ust: jasno(cien(lot(t, k7))) }
    },
  })
  const NAC = [K8.n1, K8.n2, n3]
  B.N.push({
    od: MALE0 + 0.1,
    doo: DUZE0 + 0.12,
    el: (t) => {
      const o = oko8(t)
      const kr = k(t, MALE0 + 0.4, MALE0 + 0.6) * (1 - k(t, DUZE0 - 0.02, DUZE0 + 0.1))
      const imp = NAC.reduce((a, n) => a + impulsik(t, n), 0)
      return (
        <>
          <Obrecz o={{ ...o, r: o.r * (1 + 0.04 * imp) }} kol={TUSZ} gr={12} />
          <div style={{ position: 'absolute', left: SOCZ.x, top: SOCZ.y + SOCZ.r + 26, transform: 'translateX(-50%)', display: 'flex', gap: 26, opacity: kr }}>
            {NAC.map((n, i) => {
              const j = k(t, n, n + 0.2, SPR)
              return (
                <div key={i} style={{ width: 84, height: 84, borderRadius: 42, boxSizing: 'border-box', border: `6px solid ${TUSZ}`, background: j > 0 ? TUSZ : TLO, color: j > 0 ? TLO : TUSZ, fontSize: 50, fontWeight: 750, lineHeight: '70px', textAlign: 'center', transform: `scale(${1 + 0.28 * impulsik(t, n)})` }}>
                  {i + 1}
                </div>
              )
            })}
          </div>
        </>
      )
    },
  })
  B.napis('PAUSE', MALE0 + 0.4, DUZE0 - 0.04, { x: SOCZ.x, y: SOCZ.y - SOCZ.r - 122, rozm: 56 })
  B.napis('sam podkład', T(8, 'sam') - 0.04, K8.z1 - 0.1, { x: 640 })
  B.napis('etykieta', K8.etk - 0.3, K8.n2 + 0.06, { x: 640 })
  B.napis('trzecie włącza druk', T(8, 'trzecie') + 0.1, DUZE0 + 0.02, { x: 640 })

  // ═════ 9. Zielony STATUS: gotowe ═════
  B.ujecie({ od: zie - 0.08, krag: { p: LED(0), dl: 0.4 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.podpis('zielony STATUS', LED(0), zie - 0.02, got - 0.14, -130, -290)
  B.dz('szum', DUZE0 + 0.1, 0.5)
  B.dz('druk', n3 + 0.3, 0.45, { dl: s10 - n3 - 0.5 })
  B.dz('lampka', zie, 1)
  B.dz('uderzenie', got, 1)

  // ═════ 10. Diody wracają: etykieta leży dobrze, a czujnik nie świeci ═════
  const czu = T(10, 'czujnik')
  const zgl = T(10, 'zgłoś')
  const W10 = T(10, 'diody') - 0.14
  B.ujecie({ od: W10, sc: (t) => zDiod(lot(t, k7), k(t, W10, W10 + 0.36, (v) => v)), poza: (d, t) => { const c = p7(d, t); panel(d, BLAD); return { kadr: c, ust: czerwono(cien(c)) } } })
  const k10: Kl[] = [
    { t: czu - 0.3, az: 60, el: 12, d: 30, cel: [0.6, 11.6, 8.6], fov: 30 },
    { t: czu + 0.5, az: 42, el: 16, d: 18.5, cel: [-0.2, 12, 7.6], fov: 30 },
    { t: zgl + 0.3, az: 26, el: 17, d: 17, cel: [0, 13, 7.6], fov: 30 },
  ]
  const UNIES = 3.6
  B.ujecie({
    od: czu - 0.24,
    krag: { p: LED(3), dl: 0.4 },
    poza: (d, t) => {
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.prowadnica.visible = d.rolka.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 11.4, wystaje: 3, druk: 'puste' })
      d.rolka.visible = false
      d.czujnik.position.y += UNIES * k(t, T(10, 'może') - 0.1, T(10, 'uszkodzony') + 0.1, IO) + 0.05 * Math.sin(t * 2.2)
      d.swiatlo(CZERWONY, 0)
      const c = lot(t, k10)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cien: 0.2 }) }
    },
  })
  B.podpis('czujnik do sprawdzenia', (t) => [-0.4, CZUJ.y + 0.7 + UNIES * k(t, T(10, 'może') - 0.1, T(10, 'uszkodzony') + 0.1, IO), CZUJ.z + 0.3], T(10, 'może') + 0.2, zgl - 0.12, 420, -210)
  B.dz('lampka', W10, 1)
  B.dz('uderzenie', W10 + 0.1, 0.7)
  B.dz('szum', czu - 0.1, 0.5)
  B.dz('wysun', T(10, 'może') + 0.2, 0.6)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: [CZ[0], CZ[1] + UNIES, CZ[2]] })
  return q
}

/** krótkie podbicie 0..1..0 od chwili a */
const impulsik = (t: number, a: number) => k(t, a - 0.03, a + 0.05, OUT) * (1 - k(t, a + 0.05, a + 0.34, IO))
const mieszK = (a: Kadr, b: Kadr, x: number): Kadr => ({ ...b, poz: lerp3(a.poz, b.poz, clamp01(x)), cel: lerp3(a.cel, b.cel, clamp01(x)), fov: lerp(a.fov ?? 28, b.fov ?? 28, clamp01(x)) })

export const Zt111NieWidziEtykiet = utworzFilm('ZT111', etykiety)
