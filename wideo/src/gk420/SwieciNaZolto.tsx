import React from 'react'
import { naEkran, type Kadr } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { SPR, lot, type Kl } from '../zt231/Film'
import type { DrukarkaFilm } from './film'
import { zarGlowicy } from './zarGlowicy'
import { Fala, Licznik, Svg, Zegar, chwilaModelu, kolo, pelne, wPunkt } from './zegar'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, Zakaz, haslo, kl, led, miesz, nazwaNaStart, oknoSlowa, scenaKoncowa, swiatlo, utworzFilm, wBok, zalane, type Budowa, type Koniec } from './Zestaw'

// Świeci na żółto i nie drukuje (GK420d, GK420t, GC420d, GC420t).
// Motyw: pierścień czasu wokół diody. Żółte światło jest w porządku tylko tak długo, jak pierścień się domyka: dziesięć sekund po włączeniu,
// potem dioda ma być zielona. Ten sam pierścień z pięcioma polami odmierza pięć minut stygnięcia, a na końcu zamyka się na zielono (GOTOWE)
// albo zostaje żółty (serwis). Dioda jest cały czas widoczna w okrągłym oknie, także wtedy, gdy kamera stoi z tyłu przy włączniku.
// Fakty (instrukcje GK420/GC420, Status Light Descriptions 2): żółta ciągła = błąd testu startowego, błąd pamięci albo głowica musi ostygnąć;
// ok. 10 s po włączeniu to normalne; wyłączyć i włączyć, potem co najmniej 5 minut wyłączona; dalej żółta = serwis.

const [WX, WY, WR] = [1370, 560, 286]
const RR = WR + 14
type Stan = 'y' | 'g' | null

/** schemat pamięci: układ z polami, w chwili a jedno pole robi się żółte z wykrzyknikiem */
const Uklad: React.FC<{ t: number; od: number; doo: number; a: number; x: number; y: number }> = ({ t, od, doo, a, x, y }) => {
  const r = WR * k(t, od, od + 0.34, SPR) * (1 - k(t, doo - 0.24, doo, IN))
  if (r < 2) return null
  const z = k(t, a, a + 0.2, OUT)
  const ud = 1 + 0.05 * drga(t, a + 0.05, 5, 6)
  return (
    <Svg>
      <g transform={`translate(${x} ${y}) scale(${(r / WR).toFixed(4)})`}>
        <circle r={WR + 26} fill="#FFFFFF" />
        <g stroke={TUSZ} strokeWidth={12} strokeLinecap="round">
          {[-102, -51, 0, 51, 102].map((v) => <path key={v} d={`M${v} -152V-184M${v} 152V184M-152 ${v}H-184M152 ${v}H184`} fill="none" />)}
        </g>
        <rect x={-152} y={-152} width={304} height={304} rx={26} fill={TUSZ} />
        {Array.from({ length: 16 }, (_, i) => {
          const [c, w] = [i % 4, Math.floor(i / 4)]
          const zly = i === 6
          return <rect key={i} x={-124 + c * 64} y={-124 + w * 64} width={56} height={56} rx={9} fill={zly ? miesz('#5D7080', ZOLTE, z) : '#5D7080'} />
        })}
        {z > 0.01 && (
          <g transform={`translate(32 -32) scale(${(lerp(0.4, 1.5, z) * ud).toFixed(3)})`}>
            <rect x={-34} y={-34} width={68} height={68} rx={12} fill={ZOLTE} stroke="#FFFFFF" strokeWidth={7} />
            <path d="M0 -19V4M0 18V18.5" stroke={TUSZ} strokeWidth={10} strokeLinecap="round" />
          </g>
        )}
      </g>
    </Svg>
  )
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K, YG } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const slowo = { el: 9, cel: [0, YG * 0.69, 0] as [number, number, number] }
  /** dioda dokładnie na środku kadru */
  const dio = (t: number, dm: number, az = -12, el = 50): Kl => kl(t, K.dioda, { az, el, dm, cel: H.LED })
  const pusta = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  }
  /** okno z diodą: środek (x, y) i promień; rośnie od od, na pełny kadr w chwili ros (null = nie rośnie), znika przed doo */
  const okno = (q: { od: number; ros: number | null; doo?: number; kam: (t: number) => Kadr; stan: (d: DrukarkaFilm, t: number, c: Kadr) => void }) => {
    const u = (t: number) => (q.ros === null ? 0 : k(t, q.ros, q.ros + 0.46, IO))
    const xy = (t: number): [number, number] => [lerp(WX, 960, u(t)), WY]
    const r = (t: number) => WR * k(t, q.od, q.od + 0.34, SPR) * (q.doo === undefined ? 1 : 1 - k(t, q.doo - 0.26, q.doo, IN))
    const poza: Poza = (d, t) => {
      const [x, y] = xy(t)
      const c = wPunkt(q.kam(t), x, y)
      q.stan(d, t, c)
      return { kadr: c, ust: swiatlo(c) }
    }
    B.ujecie({
      od: q.od,
      doo: q.doo,
      poza,
      sc: (t) => {
        const v = u(t)
        if (v >= 0.999) return null
        const [x, y] = xy(t)
        return kolo(x, y, lerp(r(t), pelne(x, y), v))
      },
    })
    return { poza, xy, r }
  }

  // ═════ 1. Nazwa modelu, zjazd do żółtej diody; żółte zalanie z diody i NIE DRUKUJE ═════
  const nz = nazwaNaStart(B, null, { N: Math.max(1.35, chwilaModelu(B) + 0.6) })
  const swi = T(1, 'świeci')
  const ZAL = T(1, 'żółto') - 0.02
  const NIE = Math.max(ZAL + 0.3, T(1, 'nie') - 0.06)
  const k1: Kl[] = [
    ...nz.kad,
    dio(swi - 0.05, 1.5),
    dio(ZAL - 0.02, 1.15, -10),
    kl(ZAL + 0.46, K.przod, { ...slowo, dm: 1.44 }),
    kl(s2 + 0.4, K.przod, { ...slowo, az: -3, dm: 1.4 }),
  ]
  const w1 = haslo({ tx: 'NIE DRUKUJE', ref: lot((NIE + s2) / 2, k1, { dryf: 0 }), szer: 0.76 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    pusta(d)
    led(d, 'y')
    nz.rys(d, c, t)
    w1(d, c, oknoSlowa(t, NIE, s2 - 0.04), TUSZ, { dy: -0.9 * (1 - k(t, NIE, NIE + 0.24, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.dz('szum', nz.N + 0.1, 0.4)
  B.dz('lampka', swi, 0.7)
  B.dz('uderzenie', ZAL + 0.12, 0.8)
  B.dz('uderzenie', NIE + 0.06, 1)

  // ═════ 2. Tył: włącznik na „włączeniu”; w okrągłym oknie zapala się żółta dioda, pierścień odmierza dziesięć sekund ═════
  const WL = T(2, 'włączeniu') + 0.02
  const PRZ = T(2, 'przez')
  const ROS = T(2, 'sprawdza') - 0.3
  const ZIE = T(3, 'zieloną') - 0.04
  const u2 = (t: number) => k(t, PRZ, ZIE, (x) => x)
  const tyl = (t: number, az: number, dm: number, el = 15): Kl => kl(t, K.wlacznik, { az, el, dm })
  const k2: Kl[] = [tyl(s2 - 0.1, 146, 1.7, 22), tyl(WL - 0.02, 158, 1.12), tyl(PRZ, 162, 1.06), tyl(ROS + 0.5, 165, 1.0)]
  B.ujecie({
    od: s2 - 0.06,
    krag: { p: H.LED, dl: 0.38 },
    poza: (d, t) => {
      const c = wBok(lot(t, k2), -0.21)
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(k(t, WL - 0.05, WL + 0.03))
      led(d, 'y', k(t, WL + 0.12, WL + 0.2))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  // 3: okno rośnie do pełnego kadru; dioda robi się zielona; z prawej wsuwa się ten sam widok z diodą, która została żółta
  const ZOS = T(3, 'została') - 0.12
  const ZNA = T(3, 'znalazła') - 0.12
  const w2 = okno({
    od: s2 + 0.18,
    ros: ROS,
    kam: (t) => lot(t, [dio(s2, 1.5), dio(PRZ, 1.42), dio(ZIE, 1.2, -8), dio(ZOS, 1.24, -8), dio(ZOS + 0.4, 1.4, -8), dio(s4, 1.36, -7)]),
    stan: (d, t) => {
      pusta(d)
      if (t < ZIE) led(d, 'y', k(t, WL + 0.12, WL + 0.2))
      else led(d, 'g')
    },
  })
  /** przesunięcie w lewo, gdy z prawej wsuwa się druga połowa kadru */
  const X3 = (t: number) => lerp(1930, 960, k(t, ZOS, ZOS + 0.4, IO))
  const lewy = (t: number) => lerp(0, -480, k(t, ZOS, ZOS + 0.4, IO))
  // ta sama scena co w oknie, przesuwana w lewo razem z krawędzią
  B.ujecie({ od: ZOS, doo: ZNA + 0.6, poza: (d, t) => { const q = w2.poza(d, t); const c = wPunkt(q.kadr, 960 + lewy(t), 540); return { kadr: c, ust: swiatlo(c) } } })
  const kP: Kl[] = [dio(ZOS, 1.5, -14), dio(s4, 1.3, -10)]
  B.ujecie({
    od: ZOS,
    doo: ZNA + 0.6,
    sc: (t) => `M${X3(t).toFixed(1)} 0H1920V1080H${X3(t).toFixed(1)}Z`,
    poza: (d, t) => {
      const c = wPunkt(lot(t, kP), X3(t) + 480, WY)
      pusta(d)
      led(d, 'y')
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({
    od: s2 + 0.18,
    doo: ZNA + 0.3,
    poza: w2.poza,
    el: (t) => {
      const [x, y] = w2.xy(t)
      const g = k(t, ZIE, ZIE + 0.12)
      return (
        <>
          <Zegar x={x + lewy(t)} y={y} r={RR * k(t, s2 + 0.18, s2 + 0.52, SPR)} n={10} u={u2(t)} kol={miesz(ZOLTE, ZIEL, g)} op={1 - k(t, ZNA + 0.1, ZNA + 0.28)} />
          <Fala t={t} a={ZIE} x={x + lewy(t)} y={y} r0={RR} r1={RR + 170} kol={ZIEL} />
          {t < ZIE + 0.4 && <Licznik t={t} od={PRZ} doo={ZOS} x={x} y={966} n={Math.min(10, 1 + Math.floor(u2(t) * 10))} jedn="s" rozm={96} />}
          {t > ZOS && <Zegar x={X3(t) + 480} y={WY} r={RR} n={10} u={1} kol={ZOLTE} op={1 - k(t, ZNA + 0.1, ZNA + 0.28)} />}
          {t > ZOS && <div style={{ position: 'absolute', left: X3(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF', opacity: 1 - k(t, ZNA, ZNA + 0.2) }} />}
        </>
      )
    },
  })
  B.napis('normalne po włączeniu', T(2, 'normalne') - 0.06, PRZ - 0.06)
  B.napis('około dziesięciu sekund', T(2, 'około'), ROS + 0.02)
  B.napis('drukarka sprawdza samą siebie', T(2, 'sprawdza'), s3 + 0.2)
  B.napis('zielona: gotowa', ZIE, ZOS + 0.02)
  B.napis('gotowa', ZOS + 0.36, ZNA - 0.02, { x: 480, y: 910 })
  B.napis('została żółta', ZOS + 0.36, ZNA - 0.02, { x: 1440, y: 910 })
  B.dz('szum', s2, 0.4)
  B.dz('przelacznik', WL, 1)
  B.dz('lampka', WL + 0.14, 0.7)
  for (let i = 1; i < 10; i++) B.dz('dotyk', lerp(PRZ, ZIE, i / 10), 0.32)
  B.dz('szum', ROS + 0.1, 0.35)
  B.dz('lampka', ZIE, 1)
  B.dz('wysun', ZOS + 0.1, 0.5)

  // ═════ 3b–4. Żółty kolor wychodzi z prawej diody, BŁĄD; potem dwa powody w dwóch oknach po bokach drukarki ═════
  const BL = Math.max(T(3, 'błąd') - 0.08, ZNA + 0.34)
  const PAM = T(4, 'pamięci')
  const BL4 = T(4, 'błąd')
  const GOR = T(4, 'gorąca')
  const ODJ = T(4, 'powodem') + 0.1
  const [LX, PX, OY] = [370, 1550, 500]
  const k4: Kl[] = [
    kl(ZNA, K.przod, { ...slowo, dm: 1.44 }),
    kl(ODJ, K.przod, { ...slowo, az: -7, dm: 1.4 }),
    kl(BL4 + 0.1, K.przod, { az: -6, el: 13, dm: 2.05, cel: [0, YG * 0.54, 0] }),
    kl(s5 + 0.3, K.przod, { az: 4, el: 14, dm: 1.95, cel: [0, YG * 0.54, 0] }),
  ]
  const w4 = haslo({ tx: 'BŁĄD', ref: lot((BL + ODJ) / 2, k4, { dryf: 0 }), szer: 0.6, gora: YG + 3.4 }) // ogonek „Ą” nad drukarką
  B.ujecie({
    od: ZNA,
    sc: (t) => (t > ZNA + 0.4 ? null : kolo(X3(t) + 480, WY, 1620 * k(t, ZNA, ZNA + 0.4, IO))),
    poza: (d, t) => {
      const c = lot(t, k4)
      pusta(d)
      led(d, 'y')
      w4(d, c, oknoSlowa(t, BL, ODJ + 0.14), TUSZ, { dy: -0.9 * (1 - k(t, BL, BL + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  const GO = T(4, 'albo')
  const kH: Kl[] = [kl(GO - 0.1, K.glowica, { az: -20, dm: 1.24 }), kl(s5 + 0.2, K.glowica, { az: -8, dm: 1.02 })]
  const rH = (t: number) => WR * k(t, GO, GO + 0.34, SPR) * (1 - k(t, s5 - 0.24, s5, IN))
  B.ujecie({
    od: GO,
    doo: s5 + 0.02,
    sc: (t) => kolo(PX, OY, rH(t)),
    poza: (d, t) => {
      const c = wPunkt(lot(t, kH), PX, OY)
      pusta(d)
      led(d, 'y')
      d.otworz(1)
      zarGlowicy(d, 1.05 * k(t, GO + 0.2, GOR + 0.4) * (1 + 0.04 * Math.sin(t * 8)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.N.push({ od: BL4 - 0.1, doo: s5 + 0.02, el: (t) => <Uklad t={t} od={BL4 - 0.1} doo={s5} a={PAM} x={LX} y={OY} /> })
  B.N.push({ od: GO, doo: s5 + 0.02, el: (t) => <Svg><circle cx={PX} cy={OY} r={rH(t) + 8} fill="none" stroke="#FFFFFF" strokeWidth={rH(t) > 6 ? 36 : 0} /></Svg> })
  B.napis('błąd pamięci', PAM - 0.16, s5 - 0.16, { x: LX, y: 868 })
  B.napis('za gorąca głowica', GOR - 0.16, s5 - 0.16, { x: PX - 14, y: 868 })
  B.dz('uderzenie', ZNA + 0.16, 0.7)
  B.dz('uderzenie', BL + 0.06, 1)
  B.dz('szum', BL4 - 0.2, 0.4)
  B.dz('dotyk', PAM + 0.02, 0.8)
  B.dz('wysun', GO + 0.05, 0.4)
  B.dz('syk', GOR, 0.4)

  // ═════ 5. Włącznik: wyłącz i włącz; pierścień opada do zera i biegnie od nowa; drugie podejście kończy się wydrukiem ═════
  const WY5 = T(5, 'przełącznikiem') + 0.12
  const WL5 = T(5, 'włącz') + 0.06
  const POT = T(5, 'potem')
  const PON = T(5, 'ponów')
  const k5: Kl[] = [tyl(s5 - 0.1, 142, 1.8, 26), tyl(WY5 - 0.1, 159, 1.08), tyl(WL5, 163, 1.0), tyl(POT + 0.6, 166, 0.96)]
  const stan5 = (d: DrukarkaFilm, t: number) => {
    if (t < WY5 + 0.05) led(d, 'y')
    else if (t < POT) led(d, 'y', k(t, WL5 + 0.12, WL5 + 0.2))
    else led(d, 'g')
  }
  B.ujecie({
    od: s5 - 0.06,
    krag: { p: H.LED, dl: 0.4 },
    poza: (d, t) => {
      const c = wBok(lot(t, k5), -0.21)
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(1 - k(t, WY5 - 0.05, WY5 + 0.03) + k(t, WL5 - 0.05, WL5 + 0.03))
      stan5(d, t)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const DR5 = PON + 0.1
  const w5 = okno({
    od: s5 + 0.24,
    ros: POT + 0.06,
    kam: (t) => lot(t, [dio(s5, 1.5), dio(POT, 1.32), dio(POT + 0.2, 1.36), kl(DR5 + 0.15, K.wylot, { az: -22, el: 26, dm: H.t ? 1.34 : 1.26, cel: [0, YG * 0.5, H.WYL[2] - 1] }), kl(s6 + 0.3, K.wylot, { az: -16, el: 25, dm: H.t ? 1.28 : 1.2, cel: [0, YG * 0.5, H.WYL[2] - 1] })]),
    stan: (d, t) => {
      const p = 5.4 * k(t, DR5, DR5 + 0.62, (x) => x)
      d.barwiaca({ posuw: p })
      d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
      stan5(d, t)
    },
  })
  B.N.push({
    od: s5 + 0.24,
    doo: POT + 0.6,
    poza: w5.poza,
    el: (t) => {
      const [x, y] = w5.xy(t)
      const u = t < WL5 ? 1 - k(t, WY5 + 0.04, WY5 + 0.42, IO) : k(t, WL5 + 0.14, POT - 0.02, (v) => v)
      const g = k(t, POT - 0.02, POT + 0.08)
      return (
        <>
          <Zegar x={x} y={y} r={lerp(RR * k(t, s5 + 0.24, s5 + 0.58, SPR), 1300, k(t, POT + 0.1, POT + 0.52, IN))} n={10} u={u} kol={miesz(ZOLTE, ZIEL, g)} />
        </>
      )
    },
  })
  B.napis('wyłącz drukarkę', T(5, 'wyłącz') + 0.06, WL5 - 0.14)
  B.napis('włącz jeszcze raz', WL5, POT - 0.04)
  B.napis('ponów wydruk', PON - 0.04, s6 - 0.06)
  B.dz('szum', s5, 0.4)
  B.dz('przelacznik', WY5, 1)
  B.dz('przelacznik', WL5, 1)
  B.dz('lampka', WL5 + 0.14, 0.6)
  B.dz('licznik', WL5 + 0.4, 0.3)
  B.dz('lampka', POT, 0.9)
  B.dz('druk', DR5, 0.45, { dl: 0.62 })

  // ═════ 6. Dioda dalej żółta, pierścień jest pełny; jeden lot nad drukarką do włącznika; drugie okno: gorąca głowica, pięć pól = pięć minut ═════
  const ZO6 = T(6, 'żółto')
  const WY6 = T(6, 'ją') + 0.1
  const CO = T(6, 'co')
  const ROS7 = s7 - 0.12
  const P8 = Math.max(T(7, 'poparzyć') + 0.22, s8 - 0.8) // koniec sceny z głowicą, znowu tył drukarki
  const MIN: [number, number] = [T(6, 'pięć'), P8 - 0.12]
  const k6: Kl[] = [
    dio(s6 - 0.1, 1.3),
    dio(ZO6 + 0.12, 1.12, -9),
    kl(ZO6 + 0.52, K.przod, { az: 74, el: 40, dm: 1.0 }),
    tyl(WY6 - 0.06, 158, 1.12, 17),
    tyl(CO + 0.2, 162, 1.06),
    tyl(s7 + 0.4, 166, 0.98),
  ]
  B.ujecie({
    od: s6 - 0.06,
    krag: { p: H.LED, dl: 0.36 },
    poza: (d, t) => {
      const c = wBok(lot(t, k6), -0.21 * k(t, ZO6 + 0.3, WY6 - 0.06, IO))
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(1 - k(t, WY6 - 0.05, WY6 + 0.03))
      led(d, t < WY6 + 0.05 ? 'y' : null)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const zar = (t: number) => 1.05 * (1 - 0.92 * k(t, MIN[0], MIN[1], (x) => x ** 1.2))
  const w6 = okno({
    od: CO - 0.1,
    ros: ROS7,
    kam: (t) => lot(t, [kl(CO - 0.2, K.glowica, { az: -22, dm: 1.2 }), kl(s7 - 0.1, K.glowica, { az: -14, dm: 1.02 }), kl(P8 + 0.4, K.glowica, { az: 2, dm: 0.92 })]),
    stan: (d, t) => {
      pusta(d)
      led(d, null)
      d.otworz(1)
      zarGlowicy(d, zar(t))
    },
  })
  const v6 = (t: number) => k(t, ROS7, ROS7 + 0.46, IO)
  const zeg6 = (t: number): [number, number, number] => [lerp(WX, 1660, v6(t)), lerp(WY, 262, v6(t)), lerp(RR, 140, v6(t)) * k(t, CO - 0.1, CO + 0.24, SPR)]
  B.N.push({ od: s6 + 0.02, doo: ZO6 + 0.4, el: (t) => <Zegar x={960} y={WY} r={lerp(RR * lerp(1.25, 1, k(t, s6 + 0.02, s6 + 0.36, OUT)), RR * 1.5, k(t, ZO6 + 0.1, ZO6 + 0.38, IN))} n={10} u={1} kol={ZOLTE} op={k(t, s6 + 0.02, s6 + 0.18) * (1 - k(t, ZO6 + 0.12, ZO6 + 0.36))} /> })
  B.N.push({
    od: CO - 0.1,
    doo: P8 + 0.02,
    poza: w6.poza,
    el: (t) => {
      const [x, y, r] = zeg6(t)
      const u = k(t, MIN[0], MIN[1], (z) => z)
      const op = 1 - k(t, P8 - 0.14, P8)
      return (
        <>
          <Zegar x={x} y={y} r={r} n={5} u={u} kol={ZOLTE} op={op} gr={lerp(26, 22, v6(t))} />
          <Licznik t={t} od={MIN[0]} doo={P8} x={x} y={lerp(966, 500, v6(t))} n={Math.min(5, 1 + Math.floor(u * 5))} jedn="min" rozm={lerp(96, 82, v6(t))} />
        </>
      )
    },
  })
  B.napis('dalej świeci na żółto', T(6, 'świeci') - 0.04, ZO6 + 0.3)
  B.napis('wyłącz drukarkę', WY6 - 0.12, CO + 0.02)
  B.napis('co najmniej pięć minut', CO + 0.1, T(6, 'żeby') - 0.04)
  B.napis('głowica musi ostygnąć', T(6, 'głowica') - 0.06, s7 - 0.02)
  B.dz('szum', s6, 0.35)
  B.dz('uderzenie', s6 + 0.2, 0.5)
  B.dz('szum', ZO6 + 0.4, 0.5)
  B.dz('przelacznik', WY6, 1)
  B.dz('wysun', CO, 0.4)
  B.dz('syk', CO + 0.2, 0.35)
  for (let i = 1; i < 5; i++) B.dz('dotyk', lerp(MIN[0], MIN[1], i / 5), 0.5)

  // ═════ 7. Okno z głowicą na cały kadr: nie dotykać ═════
  const DOT = T(7, 'dotykaj') - 0.1
  B.N.push({ od: DOT, doo: P8 - 0.02, poza: w6.poza, el: (t, c) => <Zakaz t={t} od={DOT} doo={P8 - 0.02} kadr={c} p={[H.GLOW[0], H.GLOW[1] - 0.1, H.GLOW[2]]} r={200} /> })
  B.napis('nie dotykaj głowicy', T(7, 'nie'), T(7, 'bo') - 0.06)
  B.napis('głowica może poparzyć', T(7, 'bo') + 0.06, P8 - 0.04)
  B.dz('szum', ROS7, 0.3)
  B.dz('uderzenie', DOT + 0.3, 0.7)

  // ═════ 8. Włącznik na przełomie scen, pierścień biegnie ostatni raz i zamyka się na zielono; zalanie i GOTOWE pół sekundy po starcie sceny ═════
  const WL8 = Math.max(P8 + 0.42, s8 - 0.22)
  const ZI8 = s8 + 0.62
  const DR8 = T(8, 'drukuj') - 0.05
  const k8: Kl[] = [tyl(P8 - 0.1, 150, 1.3, 20), tyl(WL8, 160, 1.04), tyl(ZI8 + 0.5, 164, 0.98)]
  B.ujecie({
    od: P8,
    krag: { p: H.GLOW, dl: 0.34 },
    poza: (d, t) => {
      const c = wBok(lot(t, k8), -0.21)
      pusta(d)
      d.zasilanie(1)
      d.wlacznik(k(t, WL8 - 0.05, WL8 + 0.03))
      led(d, 'y', k(t, WL8 + 0.08, WL8 + 0.14))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const w8 = okno({
    od: P8 + 0.14,
    ros: null,
    doo: ZI8 + 0.8,
    kam: (t) => lot(t, [dio(P8, 1.5), dio(ZI8 + 0.4, 1.3, -10)]),
    stan: (d, t) => {
      pusta(d)
      if (t < ZI8 - 0.1) led(d, 'y', k(t, WL8 + 0.08, WL8 + 0.14))
      else led(d, 'g')
    },
  })
  B.N.push({
    od: P8 + 0.14,
    doo: ZI8 + 0.12,
    poza: w8.poza,
    el: (t) => <Zegar x={WX} y={WY} r={RR * k(t, P8 + 0.14, P8 + 0.48, SPR)} n={10} u={k(t, WL8 + 0.1, ZI8 - 0.12, (v) => v)} kol={miesz(ZOLTE, ZIEL, k(t, ZI8 - 0.12, ZI8 - 0.02))} op={1 - k(t, ZI8 + 0.02, ZI8 + 0.12)} />,
  })
  const k8g: Kl[] = [
    kl(ZI8 - 0.1, K.przod, { ...slowo, el: 10, dm: 1.46 }),
    kl(DR8, K.przod, { ...slowo, el: 10, az: -3, dm: 1.41 }),
    kl(s9 + 0.4, K.przod, { ...slowo, el: 10, az: -5, dm: 1.37 }),
  ]
  const w8g = haslo({ tx: 'GOTOWE', ref: lot(DR8, k8g, { dryf: 0 }), szer: 0.72 })
  const p8g: Poza = (d, t) => {
    const c = lot(t, k8g)
    const p = 5.4 * k(t, DR8, DR8 + 0.7, (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    led(d, 'g')
    w8g(d, c, oknoSlowa(t, ZI8 + 0.26, s9 - 0.06), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZI8 + 0.26, ZI8 + 0.5, OUT)) })
    return { kadr: c, ust: zalane(ZIEL, c) }
  }
  B.ujecie({ od: ZI8, sc: (t) => (t > ZI8 + 0.4 ? null : kolo(WX, WY, 1520 * k(t, ZI8, ZI8 + 0.4, IO))), poza: p8g })
  // na słowo „zielono” z diody rozchodzi się pierścień: to ta dioda
  const PU8 = T(8, 'zielono') - 0.05
  B.N.push({ od: PU8, doo: PU8 + 0.7, poza: p8g, el: (t, c) => { const [x, y] = naEkran(c, H.LED); return <Fala t={t} a={PU8} x={x} y={y} r0={14} r1={150} kol="#FFFFFF" dl={0.65} /> } })
  B.napis('włącz drukarkę', WL8 - 0.3, ZI8 + 0.04)
  B.dz('szum', P8, 0.35)
  B.dz('przelacznik', WL8, 1)
  B.dz('lampka', WL8 + 0.1, 0.6)
  B.dz('licznik', WL8 + 0.2, 0.3)
  B.dz('uderzenie', ZI8 + 0.26, 1)
  B.dz('lampka', PU8, 0.8)
  B.dz('druk', DR8, 0.45, { dl: 0.7 })

  // ═════ 9. Pierścień pełny, a dioda dalej żółta: żółte zalanie, DO NAPRAWY ═════
  const ZO9 = T(9, 'żółta') - 0.04
  const NAP = T(9, 'wymaga') - 0.06
  const q = { zgl: T(9, 'zgłoś'), ad: T(9, 'serwis'), li: T(9, 'link') }
  const k9: Kl[] = [
    dio(s9 - 0.1, 1.45),
    dio(ZO9, 1.2, -9),
    kl(ZO9 + 0.5, K.przod, { ...slowo, dm: 1.44 }),
    kl(q.zgl + 0.4, K.przod, { ...slowo, az: -3, dm: 1.4 }),
  ]
  const w9 = haslo({ tx: 'DO NAPRAWY', ref: lot((NAP + q.zgl) / 2, k9, { dryf: 0 }), szer: 0.76 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    pusta(d)
    led(d, 'y')
    w9(d, c, oknoSlowa(t, Math.max(NAP, ZO9 + 0.44), q.zgl - 0.1), TUSZ, { dy: -0.9 * (1 - k(t, NAP, NAP + 0.24, OUT)) })
    return c
  }
  B.ujecie({ od: s9 - 0.06, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: ZO9, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.N.push({ od: s9 + 0.04, doo: ZO9 + 0.2, el: (t) => <Zegar x={960} y={540} r={RR * lerp(1.2, 1, k(t, s9 + 0.04, s9 + 0.36, OUT))} n={10} u={k(t, s9 + 0.1, ZO9 - 0.1, (v) => v)} kol={ZOLTE} op={k(t, s9 + 0.04, s9 + 0.16) * (1 - k(t, ZO9, ZO9 + 0.16))} tor={miesz(TLO, '#8FA0AB', 0.6)} /> })
  B.dz('szum', s9, 0.35)
  B.dz('licznik', s9 + 0.3, 0.3)
  B.dz('uderzenie', ZO9 + 0.12, 0.8)
  B.dz('uderzenie', NAP + 0.06, 1)
  scenaKoncowa(B, { ...q, p: H.LED, reszta: (d) => d.barwiaca({}) })
  return q
}

export const Gk420dSwieciNaZolto = utworzFilm('GK420d', film)
export const Gk420tSwieciNaZolto = utworzFilm('GK420t', film)
export const Gc420dSwieciNaZolto = utworzFilm('GC420d', film)
export const Gc420tSwieciNaZolto = utworzFilm('GC420t', film)
