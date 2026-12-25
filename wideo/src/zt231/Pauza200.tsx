import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, SPR, bieg, jasno, lot, type Kl } from './Film'
import { CZERWONY, ET_X, SKOK, S_CZUJ, ZIELONY, tor, type Drukarka } from './model'
import { PAR200 } from './obudowa200'
import { BLEDY, GORA200, GOTOWA, KL, PAUZA, RDY, bezObudowy, kadry200 } from './Zestaw200'
import type { StanLcd } from './lcd200'
import { Budowa, ZIEL, ZOLTE, cien, haslo, panel, scenaKoncowa, trzymaj, utworzFilm, wBok, wcis, zalane, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: drukarka nie drukuje, PAUSE świeci na żółto.
// Motyw: dwie pionowe kreski znaku pauzy. Zjeżdżają się i w tej samej klatce staje wszystko (kamera, etykiety, kolejka wydruków),
// rozjeżdżają się i ruch rusza dalej. Te same kreski są oknami na zbliżenia (dioda, przycisk) i ramą wielkich słów; znak kurczy się
// do diody PAUSE i z niej wyrasta. Kreski stoją obok wielkich słów, nigdy na literach.

type F = (t: number) => number
type Pr = [number, number, number, number] // x0, y0, x1, y1
const NIC = 'M0 0Z'
const f1 = (x: number) => x.toFixed(1)
const sciezka = (P: Pr[]) => P.filter(([a, b, c, d]) => c - a > 0.5 && d - b > 0.5).map(([a, b, c, d]) => `M${f1(a)} ${f1(b)}H${f1(c)}V${f1(d)}H${f1(a)}Z`).join('') || NIC
/** cały kadr bez prostokąta (kierunek odwrotny = dziura) */
const pozaP = ([a, b, c, d]: Pr) => `M-20 -20H1940V1100H-20Z` + (c - a > 0.5 && d - b > 0.5 ? `M${f1(a)} ${f1(b)}V${f1(d)}H${f1(c)}V${f1(b)}Z` : '')
const mieszP = (a: Pr, b: Pr, u: number, v = u): Pr => [lerp(a[0], b[0], u), lerp(a[1], b[1], v), lerp(a[2], b[2], u), lerp(a[3], b[3], v)]
/** znak pauzy: środek i wysokość; kreski 0,3 wysokości, przerwa 0,2 */
const znak = (x: number, y: number, h: number): [Pr, Pr] => [[x - 0.4 * h, y - h / 2, x - 0.1 * h, y + h / 2], [x + 0.1 * h, y - h / 2, x + 0.4 * h, y + h / 2]]
/** znak pauzy leżący dokładnie na ikonie PAUSE (albo na innej diodzie) w danym kadrze; cm = wysokość ikony */
const naDiodzie = (c: Kadr, p: V3, cm = 0.46) => {
  const [x, y] = naEkran(c, p)
  const [, y1] = naEkran(c, [p[0], p[1] + cm, p[2]])
  return znak(x, y, Math.abs(y1 - y))
}
/** kolor zalewa kadr: z diody wyrastają dwie kreski, dochodzą do krawędzi i zamykają przerwę */
const zalew = (a: number, dl: number, kadr: (t: number) => Kadr, p: V3) => (t: number) => {
  if (t <= a) return NIC
  if (t >= a + dl) return null
  const [L, P] = naDiodzie(kadr(t), p)
  const x = (L[2] + P[0]) / 2
  const v = k(t, a, a + dl * 0.46, OUT)
  const u = k(t, a + dl * 0.14, a + dl * 0.9, IO)
  const g = lerp(x - L[2], 34, v) * (1 - k(t, a + dl * 0.62, a + dl, IO))
  return sciezka([[lerp(L[0], -30, u), lerp(L[1], -30, v), x - g, lerp(L[3], 1110, v)], [x + g, lerp(P[1], -30, v), lerp(P[2], 1950, u), lerp(P[3], 1110, v)]])
}
/** odwrotnie: kolor spływa z kadru i chowa się za dwoma oknami */
const splyw = (a: number, dl: number, [L, P]: [Pr, Pr]) => (t: number) => {
  if (t <= a) return null
  if (t >= a + dl) return NIC
  const u = k(t, a, a + dl, IO)
  const m = (L[2] + P[0]) / 2
  return sciezka([mieszP([-30, -30, m, 1110], L, u), mieszP([m, -30, 1950, 1110], P, u)])
}

// ───────────────────────── wydruki czekające w środku (schemat na pokrywie) ─────────────────────────

/** g = połowa odstępu między kreskami (cm), h = wysokość kresek (cm), f = ile cm przejechała kolejka, w = szerokość kart 0..1 */
type Kolejka = { g: number; h: number; f: number; w?: number; karty?: boolean }
const KARTA = 3.7 // karta 3,2 cm + odstęp
const KR = 1.05 // szerokość kreski (cm)
const Karta: React.FC<{ x: number; y: number; s: number; n: number; w: number }> = ({ x, y, s, n, w }) => (
  <g transform={`translate(${f1(x)} ${f1(y)}) scale(${(s * w).toFixed(4)} ${s.toFixed(4)})`}>
    <rect x={-3.1} y={-1.6} width={6.2} height={3.2} rx={0.14} fill="#FBFBF8" />
    <text x={-2.75} y={-0.72} fontSize={0.8} fontWeight={750} fill={TUSZ}>{`PALETA 0${418 + n}`}</text>
    {[3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1].reduce<{ x: number; l: React.ReactNode[] }>((o, b, i) => {
      const gr = b * 0.094
      o.l.push(<rect key={i} x={o.x} y={-0.36} width={gr} height={1.5} fill={TUSZ} />)
      o.x += gr + 0.09 * (1 + ((i * 5) % 3) * 0.32)
      return o
    }, { x: -2.6, l: [] }).l}
  </g>
)

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, GUZ } = H
  const Z230 = H.w === 'ZT230'
  const { DP } = kadry200(H)
  const OTW = BLEDY.otwarta
  const L0 = LED(0)
  const L1 = LED(1)
  const LS: V3 = [(L0[0] + L1[0]) / 2, L0[1], L0[2]]
  const stan = (d: Drukarka, st: St[], lcd: StanLcd = RDY) => {
    panel(d, st)
    if (Z230) d.lcd(lcd)
  }
  const UG = 0.72
  const zadrukowana = (d: Drukarka, p: number) => d.etykiety({ posuw: p + 2 * SKOK, wystaje: p, druk: 'druk', ugiecie: UG })
  const czysta = (d: Drukarka, p: number) => d.etykiety({ posuw: p + 2 * SKOK, wystaje: p, druk: 'puste', ugiecie: UG })
  /** pierwsza etykieta jest pusta (po FEED), za nią idzie druk */
  const pustaIDruk = (d: Drukarka, p: number) => {
    d.etykiety({ posuw: p + 2 * SKOK, wystaje: p - SKOK, druk: 'druk', ugiecie: UG })
    d.tasmy[0].ustaw(p - SKOK, p, (s) => tor(s, UG), ET_X, p + 2 * SKOK, 'puste')
    d.tasmy[0].g.visible = true
  }
  const tlo = (kol: string | null, c: Kadr) => (kol ? zalane(kol, cien(c)) : jasno(cien(c)))
  /** biały brzeg okien: bez niego ciemny panel zlewa się z ciemną drukarką pod spodem */
  const ramka = (od: number, doo: number, pr: (t: number) => Pr[], gr: (t: number) => number = () => 14) =>
    B.N.push({ od, doo, el: (t) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><path d={sciezka(pr(t))} fill="none" stroke="#FFFFFF" strokeWidth={gr(t)} strokeLinejoin="round" /></svg> })
  /** okno-kreska: zbliżenie w prostokącie, który może się przesuwać i rosnąć; obraz jedzie razem z oknem */
  const okno = (od: number, doo: number, pr: (t: number) => Pr, kam: (t: number) => Kadr, rys: (d: Drukarka, t: number) => void, kol: string | null = null): Poza => {
    const poza: Poza = (d, t) => {
      rys(d, t)
      const [a, , b] = pr(t)
      const c = wBok(kam(t), ((a + b) / 2 - 960) / 1920)
      return { kadr: c, ust: tlo(kol, c) }
    }
    B.ujecie({ od, doo, poza, sc: (t) => sciezka([pr(t)]) })
    ramka(od, doo, (t) => [pr(t)])
    return poza
  }

  // kolejka wydruków na pokrywie: jedna nakładka, stan w funkcji czasu; maska = prostokąty, które ją zasłaniają
  const ZP = PAR200[H.w as 'ZT220' | 'ZT230'].zGora(21)
  const KOL: V3 = [3.35, 21.3, ZP]
  const kolejka = (od: number, doo: number, poza: Poza, q: (t: number) => Kolejka, maska: (t: number) => Pr[] = () => []) =>
    B.N.push({
      od,
      doo,
      poza,
      el: (t, c) => {
        const { g, h, f, w = 1, karty = true } = q(t)
        if (h < 0.05) return null
        const [x, y] = naEkran(c, KOL)
        const s = (naEkran(c, [KOL[0] + 3, KOL[1], KOL[2]])[0] - x) / 3
        const id = `kol${Math.round(od * 100)}`
        const G = Math.max(0, g)
        const okna = maska(t)
        const n0 = Math.floor((f - h / 2 - 2) / KARTA)
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <defs>
              <clipPath id={`${id}m`}><path clipRule="evenodd" d={`M0 0H1920V1080H0Z${okna.length ? sciezka(okna).replace(NIC, '') : ''}`} /></clipPath>
              <clipPath id={id}><rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} /></clipPath>
            </defs>
            <g clipPath={`url(#${id}m)`}>
              {G > 0.01 && <rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} fill="#0D1116" />}
              {karty && G > 0.01 && (
                <g clipPath={`url(#${id})`}>
                  {Array.from({ length: 7 }, (_, i) => n0 + i).filter((n) => n >= 0).map((n) => {
                    const yy = f - n * KARTA - h / 2 - 1.7
                    return yy > h / 2 + 2 ? null : <Karta key={n} x={x} y={y + yy * s} s={s} n={n} w={w} />
                  })}
                </g>
              )}
              {[-1, 1].map((z) => <rect key={z} x={x + (z < 0 ? -G - KR : G) * s} y={y - (h / 2) * s} width={KR * s} height={h * s} fill={ZOLTE} />)}
            </g>
          </svg>
        )
      },
    })

  // ═════ 1. Drukuje, kreski zjeżdżają się i wszystko staje; znak na diodzie PAUSE; żółte zalanie ═════
  const Z1 = T(1, 'nie') - 0.02
  const FL = T(1, 'żółto') - 0.08
  const s2 = S(2)
  const DR = Z1 + 0.86 // stąd kamera rusza do diody
  const WID = { el: 6, d: 108, cel: [0, 21.8, 0] as V3, fov: 28 }
  const k1a: Kl[] = [{ t: 0, az: 30, ...WID }, { t: 2 * Z1, az: 6, ...WID }]
  const st1 = lot(Z1, k1a, { dryf: 0, ped: true })
  const az1 = 30 - 0.625 * 24
  // ZT230: kadr nad ekranem, bo instrukcja nie podaje komunikatu dla pauzy
  const DD = Z230 ? 7.6 : 11.4
  const DIO: Omit<Kl, 't'> = { az: 3, el: 3, d: DD, cel: [L1[0] + (Z230 ? 0.8 : 0.5), L1[1] + (Z230 ? 1 : 0.7), L1[2]], fov: 28 }
  const k1b: Kl[] = [
    { t: DR, az: az1, ...WID },
    { t: DR + 0.6, ...DIO, az: -4, d: DD * 1.12 },
    { t: FL + 0.1, ...DIO },
    { t: s2 - 0.36, ...DIO, az: 5, d: DD * 0.98 },
    { t: T(2, 'drukarka') + 0.06, az: -9, ...WID, d: 106 },
    { t: 6.9, az: -4, ...WID, d: 102 },
  ]
  const kd1 = (t: number): Kadr => (t < Z1 ? lot(t, k1a, { dryf: 0, ped: true }) : t < DR ? st1 : lot(t, k1b, { dryf: 0 }))
  const w1 = haslo({ tx: H.w, ref: lot(0.9, k1a, { dryf: 0, ped: true }), gora: GORA200, szer: 0.72 })
  const W1 = 13.3 // tyle etykiet wystaje, gdy drukarka staje: ostatnia w połowie
  const p1 = (d: Drukarka, t: number) => {
    stan(d, t < Z1 ? GOTOWA : PAUZA)
    const v = (W1 - 2.4) / (Z1 - 0.05)
    zadrukowana(d, t < Z1 ? 2.4 + v * Math.max(0, t - 0.05) : W1)
    d.barwiaca({ posuw: 9 * Math.min(t, Z1) })
    return kd1(t)
  }
  // kreski od brzegów kadru do środka, zderzenie, odskok na szerokość znaku
  const polG = (t: number) => (t < Z1 ? lerp(1010, 0, k(t, Z1 - 0.52, Z1, IN)) : 100 * k(t, Z1, Z1 + 0.24, SPR) + 1100 * k(t, DR - 0.02, DR + 0.34, IN))
  const kresek = (g: number, w = 292): [Pr, Pr] => [[960 - g - w, 36, 960 - g, 1044], [960 + g, 36, 960 + g + w, 1044]]
  B.ujecie({ od: 0, doo: s2 + 1.9, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: tlo(null, c) } } })
  B.ujecie({ od: 0, doo: Z1, sc: (t) => (t < Z1 - 0.52 ? null : sciezka([[960 - polG(t) - 10, -10, 960 + polG(t) + 10, 1090]])), poza: (d, t) => { const c = p1(d, t); w1(d, c, 1, TUSZ); return { kadr: c, ust: tlo(null, c) } } })
  const p1z: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: tlo(ZOLTE, c) } }
  B.ujecie({ od: Z1 - 0.52, doo: DR + 0.36, sc: (t) => sciezka(kresek(polG(t))), poza: p1z })
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.1, 0.45, { dl: Z1 - 0.1 })
  B.dz('wysun', Z1 - 0.3, 0.6)
  B.dz('uderzenie', Z1, 1)
  B.dz('klik', Z1 + 0.02, 0.9)
  B.dz('lampka', Z1 + 0.06, 0.6)
  B.dz('wysun', DR + 0.16, 0.6)
  B.dz('lampka', FL, 1)
  B.dz('uderzenie', FL + 0.2, 0.9)

  // ═════ 2. PAUZA między dwiema kreskami; wydruki stoją w środku; etykieta w połowie ═════
  const PA = T(2, 'drukarka') + 0.02
  const WD = T(2, 'wydruki')
  const CZE = T(2, 'czekają') + 0.06
  const ALE = T(2, 'ale') - 0.1
  const s3 = S(3)
  const w2 = haslo({ tx: 'PAUZA', ref: lot(PA + 0.7, k1b, { dryf: 0 }), gora: GORA200, szer: 0.52 })
  const PW = WD - 0.2 // słowo schodzi
  const slW = (t: number) => (t < PW ? 640 * k(t, PA, PA + 0.34, OUT) : 640 * (1 - k(t, PW, PW + 0.24, IN)))
  B.ujecie({ od: FL, doo: PW + 0.26, sc: zalew(FL, 0.5, kd1, L1), poza: p1z })
  // słowo odsłania się między rozjeżdżającymi się kreskami i tak samo się chowa
  const kr2 = (t: number): [Pr, Pr] => {
    const g = slW(t)
    const w = 88 * k(t, PA - 0.02, PA + 0.1) * (1 - k(t, PW + 0.18, PW + 0.26))
    return [[960 - g - w, 74, 960 - g, 392], [960 + g, 74, 960 + g + w, 392]]
  }
  B.ujecie({ od: PA, doo: PW + 0.26, sc: (t) => sciezka([[960 - slW(t), -10, 960 + slW(t), 1090]]), poza: (d, t) => { const c = p1(d, t); w2(d, c, 1, TUSZ); return { kadr: c, ust: tlo(ZOLTE, c) } } })
  B.ujecie({ od: PA - 0.02, doo: PW + 0.26, sc: (t) => sciezka(kr2(t)), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: tlo(TUSZ, c) } } })
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('uderzenie', PA + 0.12, 0.9)
  B.dz('wysun', PW + 0.1, 0.5)

  // zbliżenie na pokrywę: ujęcie ciągnie się aż do sceny 4
  const RU = T(3, 'rusza') - 0.2 // kreski się rozjeżdżają
  const k2: Kl[] = [
    { t: PW + 0.1, az: -4, el: 6, d: 92, cel: [1, 19.6, 6], fov: 28 },
    { t: CZE, az: 0, el: 5, d: 58, cel: [3.3, 18.6, 14], fov: 28 },
    { t: ALE - 0.02, az: 2, el: 5, d: 56, cel: [3.3, 18.4, 14], fov: 28 },
    { t: ALE + 0.52, az: -7, el: 9, d: 44, cel: [2.9, 13.6, 18], fov: 28 },
    { t: s3 + 0.1, az: -10, el: 9, d: 42, cel: [2.9, 13.4, 18], fov: 28 },
    { t: s3 + 0.7, az: 0, el: 6, d: 58, cel: [3.3, 17.4, 14], fov: 28 },
    { t: RU, az: 0, el: 6, d: 58, cel: [3.3, 17.4, 14], fov: 28 },
    { t: S(4) + 0.3, az: 5, el: 7, d: 60, cel: [3.3, 17.6, 14], fov: 28 },
  ]
  const GA = T(3, 'gaśnie') - 0.16 // dioda PAUSE gaśnie
  const SAM = T(4, 'sama') + 0.1 // kreski same wracają i dzielą kadr
  const kd2 = (t: number) => lot(Math.min(t, SAM), k2, { dryf: 0 })
  const dr2 = (t: number) => bieg(t, RU, SAM, 8.5) // ile cm wyszło po naciśnięciu
  const p2 = (kol: string | null): Poza => (d, t) => {
    const c = kd2(t)
    stan(d, t > GA && t < SAM ? GOTOWA : PAUZA)
    const p = dr2(t)
    d.etykiety({ posuw: W1 + 2 * SKOK + p, wystaje: W1 + Math.min(9, p), druk: 'druk', ugiecie: UG })
    d.barwiaca({ posuw: 9 * Z1 + p })
    return { kadr: c, ust: tlo(kol, c) }
  }
  const p2b = p2(null)
  const p2z = p2(ZOLTE)
  B.ujecie({ od: PW + 0.26, doo: S(5) + 0.6, poza: p2b })
  // przejście ze sceny z hasłem: żółte tło zostaje, kamera jedzie dalej
  const X2 = PW + 0.26
  // okna sceny 3
  const OL: Pr = [240, 90, 780, 990]
  const OP: Pr = [1140, 90, 1680, 990]
  const O1 = s3 - 0.12
  const O2 = s3 + 0.26
  const zewn = (t: number) => 1000 * (1 - k(t, O1, O2, IN)) + 26 * Math.abs(drga(t, O2, 4, 9)) + 1300 * k(t, RU - 0.04, RU + 0.36, IN)
  const oL = (t: number): Pr => [OL[0] - zewn(t), OL[1], OL[2] - zewn(t), OL[3]]
  const oP = (t: number): Pr => [OP[0] + zewn(t), OP[1], OP[2] + zewn(t), OP[3]]
  B.ujecie({ od: X2, doo: GA + 0.6, sc: splyw(GA + 0.02, 0.52, [OL, OP]), poza: p2z })

  // ═════ 4. Trzy kolumny ═════ (stałe potrzebne masce kolejki)
  const K1 = T(4, 'otwarciu')
  const K2 = T(4, 'kalibracji')
  const K3 = T(4, 'teście')
  const s5 = S(5)
  const KX = 46 // połowa kreski dzielącej kadr
  const dziel = (t: number) => lerp(1100, 320, k(t, SAM - 0.34, SAM, IN)) + 14 * drga(t, SAM, 5, 10)
  const SR = K2 - 0.36 // środkowa kolumna zmienia się na czujnik
  const srodek = (t: number): Pr => [640 + KX, lerp(1090, -10, k(t, SR, SR + 0.34, IOQ)), 1280 - KX, 1090]
  kolejka(PW + 0.02, s5 + 0.2, (d, t) => (t < X2 ? { ...p1z(d, t) } : p2b(d, t)), (t) => {
    const we = k(t, PW + 0.2, PW + 0.4, OUT)
    const otw = 4.05 * k(t, PW + 0.34, WD + 0.3, OUT)
    const stoi = k(t, CZE - 0.12, CZE, IN) * (1 - k(t, RU, RU + 0.14, OUT)) + k(t, SAM - 0.1, SAM, IN)
    const f = 5.4 + 9 * Math.max(0, Math.min(t, CZE) - (PW + 0.3)) + dr2(t)
    return { g: otw - 0.86 * stoi * (otw / 4.05), h: 11.4 * we, f }
  }, (t) => [...(t > O1 && t < RU + 0.4 ? [oL(t), oP(t)] : []), ...(t > SAM - 0.4 ? [[-20, -20, 960 - dziel(t) + KX, 1100], [960 + dziel(t) - KX, -20, 1940, 1100]] as Pr[] : []), ...(t > SR ? [srodek(t)] : [])])
  B.napis('wydruki czekają w środku', CZE - 0.1, ALE - 0.02, { y: 46, rozm: 60 })
  B.napis('nic nie wychodzi', T(2, 'nic') + 0.04, O1 + 0.04, { y: 46, rozm: 60 })
  B.dz('wysun', PW + 0.36, 0.5)
  B.dz('uderzenie', CZE, 0.8)
  B.dz('klik', CZE + 0.02, 0.7)
  B.dz('szum', ALE + 0.2, 0.35)

  // ═════ 3. Dwa okna-kreski: dioda i przycisk; dioda gaśnie, kreski się rozjeżdżają ═════
  const N3 = T(3, 'pauzy') + 0.12 // PAUSE wciśnięty
  const CD: V3 = [LS[0], LS[1] + (Z230 ? 0.95 : 0.7), LS[2]]
  const kamD: Kl[] = [
    { t: O1, az: -10, el: 3, d: 9.4, cel: CD, fov: 28 },
    { t: O2, az: -5, el: 3, d: 8.8, cel: CD, fov: 28 },
    { t: RU + 0.4, az: 3, el: 3, d: 8.3, cel: CD, fov: 28 },
  ]
  // w ZT220 podpisy są niżej pod przyciskami: kadr schodzi, żeby okno ich nie ucięło
  const wOknie = (i: number): V3 => { const g = GUZ(i); return [g[0], g[1] - (Z230 ? 0 : 0.42), g[2]] }
  const G0 = wOknie(KL.pause)
  const kamG: Kl[] = [
    { t: O1, az: 10, el: 5, d: 9.6, cel: G0, fov: 28 },
    { t: O2, az: 6, el: 5, d: 8.8, cel: G0, fov: 28 },
    { t: RU + 0.4, az: -4, el: 5, d: 8.2, cel: G0, fov: 28 },
  ]
  const wci3 = (t: number) => trzymaj(t, N3, GA - 0.12)
  okno(O1, RU + 0.4, oL, (t) => lot(t, kamD, { dryf: 0 }), (d, t) => { stan(d, t < GA ? PAUZA : GOTOWA); d.wcisnij(0, wci3(t)) })
  const pG3 = okno(O1, RU + 0.4, oP, (t) => lot(t, kamG, { dryf: 0 }), (d, t) => { stan(d, t < GA ? PAUZA : GOTOWA); d.wcisnij(0, wci3(t)) })
  B.R.push({ i: KL.pause, od: N3, doo: GA - 0.12, poza: pG3 })
  B.napis('dioda PAUSE', O2 + 0.02, RU - 0.06, { x: 510, y: 176, rozm: 56 })
  B.napis('przycisk PAUSE', T(3, 'przycisk') - 0.06, RU - 0.06, { x: 1410, y: 176, rozm: 56 })
  B.dz('uderzenie', O2, 1)
  B.dz('dotyk', N3, 1)
  B.dz('klik', N3 + 0.02, 0.8)
  B.dz('lampka', GA, 0.8)
  B.dz('szum', GA + 0.2, 0.4)
  B.dz('wysun', RU + 0.1, 0.8)
  B.dz('druk', RU + 0.02, 0.5, { dl: SAM - RU })

  // ═════ 4. Pauza włącza się sama: kreski wracają i dzielą kadr na trzy ═════
  const kolumna = (x: number, od: number, pr: (t: number) => Pr, kam: Kl[], stop: number, rys: (d: Drukarka, t: number) => void) => {
    const poza: Poza = (d, t) => {
      rys(d, t)
      const c = wBok(lot(Math.min(t, stop), kam, { dryf: 0 }), (x - 960) / 1920)
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od, doo: s5 + 0.4, poza, sc: (t) => sciezka([pr(t)]) })
  }
  // głowica: otwiera się i zostaje w górze
  const GS = K1 + 0.62
  kolumna(297, SAM - 0.36, (t) => [-10, -10, 960 - dziel(t), 1090], [
    { t: SAM, az: 34, el: 11, d: 56, cel: [2.2, 16.4, 11], fov: 28 },
    { t: K1, az: 38, el: 11, d: 54, cel: [2.2, 16.4, 11], fov: 28 },
    { t: GS + 0.5, az: 47, el: 12, d: 51, cel: [2.2, 16.6, 11], fov: 28 },
  ], GS, (d, t) => {
    const o = k(t, K1 - 0.04, GS, OUT)
    stan(d, t < K1 + 0.06 ? GOTOWA : OTW.st(0), t < K1 + 0.06 ? RDY : OTW.lcd)
    d.otworz(1)
    d.glowica.rotation.x = -0.46 * o
    d.dzwignia.rotation.x = 1.35 * k(t, K1 - 0.12, K1 + 0.4, OUT)
    d.barwiaca({ kat: 0.46 * o })
    zadrukowana(d, 1.2)
  })
  // czujnik: pasek jedzie i staje przerwą w wiązce
  const CS = K2 + 0.62
  kolumna(960, SR, srodek, [
    { t: SR, az: 44, el: 24, d: 24, cel: [0.4, 10.8, 7.9], fov: 30 },
    { t: CS + 0.6, az: 30, el: 22, d: 19, cel: [0, 10.9, 7.9], fov: 30 },
  ], CS, (d, t) => {
    bezObudowy(d)
    d.glowica.visible = d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = false
    const kon = S_CZUJ + 4 * SKOK - 0.15 // przerwa w wiązce
    const p = kon - 11 * (1 - k(t, SR, CS, OUT))
    d.etykiety({ posuw: p, wystaje: 1.2, druk: 'puste', ugiecie: UG })
    const faza = (((p - S_CZUJ) % SKOK) + SKOK) % SKOK
    const wPrz = faza > SKOK - 0.32 || faza < 0.02
    d.swiatlo(wPrz ? CZERWONY : ZIELONY, 1, wPrz ? 0 : 1, 1, 0)
  })
  // test wydruku: etykieta wychodzi i staje
  const TS = K3 + 0.72
  kolumna(1623, SAM - 0.36, (t) => [960 + dziel(t), -10, 1930, 1090], [
    { t: SAM, az: -18, el: 12, d: 50, cel: [2.2, 12.6, 18], fov: 28 },
    { t: K3, az: -12, el: 13, d: 47, cel: [2.2, 12.2, 18], fov: 28 },
    { t: TS + 0.5, az: -4, el: 14, d: 42, cel: [2.2, 11.4, 18.6], fov: 28 },
  ], TS, (d, t) => {
    stan(d, t < TS ? GOTOWA : PAUZA)
    const p = 0.6 + 2 * SKOK * k(t, K3 - 0.12, TS, IO)
    d.etykiety({ posuw: p + 2 * SKOK, wystaje: p, druk: 'kod', ugiecie: UG })
  })
  // kreski dzielące: od razu pełne, na końcu zjeżdżają się na diodę PAUSE w scenie 5
  const SC = s5 - 0.16
  const SD = s5 + 0.36
  const k5: Kl[] = [
    { t: SC, az: 0, el: 3, d: 13.4, cel: L1, fov: 28 },
    { t: SD, az: 0, el: 3, d: 13, cel: L1, fov: 28 },
    { t: T(5, 'gaśnie') + 0.42, az: 6, el: 4, d: 12.2, cel: [L1[0] + 0.4, L1[1] - 0.5, L1[2]], fov: 28 },
    { t: T(5, 'pokrywę') + 0.3, az: 24, el: 11, d: 84, cel: [0.6, 18.6, 6], fov: 28 },
    { t: T(5, 'dźwignię') - 0.1, az: 38, el: 11, d: 50, cel: [1, 17, 11], fov: 28 },
    { t: T(5, 'końca') - 0.1, az: 44, el: 9, d: 41, cel: [1.6, 16.4, 12], fov: 28 },
    { t: T(5, 'końca') + 0.3, az: 41, el: 9, d: 45, cel: [1.4, 16.8, 11], fov: 28 },
    { t: S(6) + 0.5, az: -2, el: 5, d: 62, cel: [3.3, 18.8, 14], fov: 28 },
    { t: T(6, 'czasie') + 0.1, az: 2, el: 5, d: 64, cel: [1.6, 19.6, 13], fov: 28 },
    { t: T(6, 'przytrzymaj'), az: 3, el: 5, d: 66, cel: [1.6, 19.6, 13], fov: 28 },
    { t: T(6, 'anulowania') + 0.2, az: 0, el: 5, d: 60, cel: [3.3, 18.8, 14], fov: 28 },
    { t: S(7) - 0.4, az: -3, el: 5, d: 58, cel: [3.3, 18.6, 14], fov: 28 },
    { t: S(7) + 0.5, az: -3, el: 6, d: 74, cel: [0, 18.4, 14], fov: 28 },
    { t: T(7, 'wysuwu') + 0.1, az: 3, el: 6, d: 72, cel: [0, 18.4, 14], fov: 28 },
    { t: T(7, 'wyjść') + 0.1, az: -14, el: 13, d: 42, cel: [2.4, 12.6, 18.4], fov: 28 },
    { t: T(7, 'etykieta') + 0.4, az: -8, el: 14, d: 38, cel: [2.4, 12, 18.8], fov: 28 },
  ]
  // kadr odsuwa się w bok, gdy obok stoi okno
  const LEW1 = T(5, 'dociśnij') - 0.04
  const LEW2 = T(5, 'końca') + 0.52
  const PRA1 = T(6, 'przytrzymaj') + 0.1
  const s7 = S(7)
  const ROZ = T(7, 'powinna') - 0.24
  const lew5 = (t: number) => k(t, LEW1, LEW1 + 0.34, IOQ) * (1 - k(t, LEW2, LEW2 + 0.3, IOQ))
  const pra6 = (t: number) => k(t, PRA1, PRA1 + 0.34, IOQ) * (1 - k(t, s7 + 0.02, s7 + 0.4, IOQ))
  const ZAT = T(5, 'końca') + 0.04 // dźwignia zatrzaśnięta
  const kd5 = (t: number) => {
    const c0 = wBok(lot(t, k5, { dryf: 0.3 * k(t, SD, SD + 1) }), 0.115 * lew5(t) - 0.125 * pra6(t))
    const ws = 0.22 * drga(t, ZAT, 9, 9)
    return { ...c0, poz: [c0.poz[0], c0.poz[1] + ws, c0.poz[2]] as V3, cel: [c0.cel[0], c0.cel[1] + ws, c0.cel[2]] as V3 }
  }
  const rogi = (t: number): [Pr, Pr] => {
    const g = dziel(t)
    const A: [Pr, Pr] = [[960 - g - KX, -10, 960 - g + KX, 1090], [960 + g - KX, -10, 960 + g + KX, 1090]]
    if (t < SC) return A
    const D = naDiodzie(kd5(t), L1)
    const u = k(t, SC, SD, IOQ)
    return [mieszP(A[0], D[0], u), mieszP(A[1], D[1], u)]
  }
  B.N.push({
    od: SAM - 0.36,
    doo: SD + 0.12,
    el: (t) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, SD, SD + 0.12) }}>
        <path d={sciezka(rogi(t))} fill={ZOLTE} />
      </svg>
    ),
  })
  B.napis('otwarta głowica', K1 - 0.04, SC - 0.12, { x: 297, y: 900, rozm: 46 })
  B.napis('kalibracja', K2 - 0.04, SC - 0.12, { x: 960, y: 900, rozm: 46 })
  B.napis('test wydruku', K3 - 0.04, SC - 0.12, { x: 1623, y: 900, rozm: 46 })
  B.dz('wysun', SAM - 0.16, 0.6)
  B.dz('uderzenie', SAM, 1)
  B.dz('lampka', SAM + 0.04, 0.5)
  B.dz('dzwignia', K1 + 0.06, 0.9)
  B.dz('klik', GS, 0.6)
  B.dz('szum', SR + 0.1, 0.35)
  B.dz('klik', CS - 0.14, 0.7)
  B.dz('druk', K3 - 0.08, 0.4, { dl: TS - K3 })
  B.dz('klik', TS, 0.7)

  // ═════ 5. Dioda nie gaśnie: pokrywa, dźwignia do samego końca ═════
  const POK = T(5, 'otwórz') - 0.02
  const PRO = T(5, 'nie') + 0.02 // próba: PAUSE naciśnięty, dioda świeci dalej
  const ZAM = T(5, 'końca') + 0.34 // pokrywa wraca
  const KASU = T(6, 'wszystkie') - 0.02
  const PAU7 = T(7, 'pauzę') + 0.1
  const FEE = T(7, 'wysuwu') + 0.06
  const WYJ = T(7, 'wyjść') - 0.3
  /** jak daleko dźwignia od końca: 1 = niedociśnięta, 0 = zatrzaśnięta */
  const lew = (t: number) => (t < ZAT - 0.08 ? lerp(1, 0.3, 0.7 * k(t, T(5, 'dociśnij') + 0.2, T(5, 'głowicy'), IO) + 0.3 * k(t, T(5, 'do'), ZAT - 0.14, IO)) : 0.3 * (1 - k(t, ZAT - 0.08, ZAT, IN)))
  const st5 = (t: number): St[] => (t < ZAT + 0.04 ? OTW.st(0) : t < PAU7 + 0.06 ? PAUZA : GOTOWA)
  const wys7 = (t: number) => 0.6 + SKOK * k(t, WYJ, T(7, 'pusta') + 0.02, IO)
  const p5 = (kol: string | null): Poza => (d, t) => {
    const c = kd5(t)
    stan(d, st5(t), t < ZAT + 0.04 ? OTW.lcd : RDY)
    d.otworz(k(t, POK, POK + 0.7, IOQ) * (1 - k(t, ZAM, ZAM + 0.66, IOQ)) + 0.012 * drga(t, POK + 0.7, 5, 7) * (t < ZAM ? 1 : 0))
    const x = lew(t)
    d.dzwignia.rotation.x = 0.62 * x + 0.03 * drga(t, ZAT, 11, 10)
    d.glowica.rotation.x = -0.12 * x + 0.006 * drga(t, ZAT, 11, 12)
    d.barwiaca({ kat: 0.12 * x })
    czysta(d, wys7(t))
    if (t < PRO + 0.4) d.wcisnij(0, wcis(t, PRO))
    if (t > PAU7 - 0.3) { d.wcisnij(0, wcis(t, PAU7)); d.wcisnij(1, wcis(t, FEE)) }
    return { kadr: c, ust: tlo(kol, c) }
  }
  const p5b = p5(null)
  const p5z = p5(ZOLTE)
  B.ujecie({
    od: SC,
    doo: S(8) + 0.2,
    poza: p5b,
    // boczne okna nie znikają naraz: nowy kadr rozchodzi się od kresek do krawędzi
    sc: (t) => {
      if (t >= SD) return null
      const [L, P] = rogi(t)
      const u = k(t, SC, SC + 0.32, IOQ)
      if (u >= 1) return pozaP([L[2], L[1], P[0], L[3]])
      return sciezka([[lerp(L[0], -10, u), -10, L[2], 1090], [P[0], -10, lerp(P[2], 1930, u), 1090], [L[2], -10, P[0], L[1]], [L[2], L[3], P[0], 1090]])
    },
  })
  if (!Z230) B.dz('dotyk', PRO, 0.9)
  B.napis('dioda PAUSE nie gaśnie', T(5, 'nie') - 0.02, POK + 0.1)
  B.dz('uderzenie', SD - 0.06, 0.8)
  B.dz('pokrywa', POK + 0.3, 0.7)
  // okno-kreska z diodami: widać chwilę, w której drukarka przestaje zgłaszać otwartą głowicę
  const CS5: V3 = [LS[0], LS[1] + (Z230 ? 1.3 : 1.1), LS[2]]
  const kamS: Kl[] = [
    { t: LEW1, az: -6, el: 3, d: 11, cel: CS5, fov: 28 },
    { t: LEW2 + 0.3, az: 4, el: 3, d: 10.4, cel: CS5, fov: 28 },
  ]
  const oS = (t: number): Pr => { const x = lerp(-470, 90, k(t, LEW1, LEW1 + 0.34, OUT) - k(t, LEW2, LEW2 + 0.26, IN)); return [x, 90, x + 440, 990] }
  okno(LEW1, LEW2 + 0.28, oS, (t) => lot(t, kamS, { dryf: 0 }), (d, t) => stan(d, st5(t), t < ZAT + 0.04 ? OTW.lcd : RDY))
  B.napis('do samego końca', T(5, 'do') - 0.04, ZAT + 0.46, { x: 1240 })
  B.dz('wysun', LEW1 + 0.14, 0.5)
  B.dz('dzwignia', T(5, 'dźwignię') + 0.1, 0.6)
  B.dz('dzwignia', ZAT, 1)
  B.dz('uderzenie', ZAT, 1)
  B.dz('lampka', ZAT + 0.06, 0.6)
  B.dz('pokrywa', ZAM + 0.5, 0.7)

  // ═════ 6. Stare wydruki: żółta pauza, CANCEL dwie sekundy, kreski miażdżą kolejkę ═════
  const ST = T(6, 'starych') - 0.12
  const ZOL6 = T(6, 'pauzy') - 0.06
  const HO = T(6, 'anulowania') - 0.06
  const PU = HO + 2
  const kon6 = KASU + 0.12
  const zal6 = zalew(ZOL6, 0.5, kd5, L1)
  B.ujecie({ od: ZOL6, doo: PAU7 + 0.7, poza: p5z, sc: (t) => (t < PAU7 + 0.06 ? zal6(t) : splyw(PAU7 + 0.06, 0.5, [OL7, OP7])(t)) })
  const OL7: Pr = [90, 90, 530, 990]
  const OP7: Pr = [1390, 90, 1830, 990]
  const wPr = (t: number): Pr => { const x = 560 * (1 - k(t, PRA1, PRA1 + 0.34, OUT)) + 700 * k(t, ROZ, ROZ + 0.34, IN); return [OP7[0] + x, 90, OP7[2] + x, 990] }
  const wLe = (t: number): Pr => { const x = -640 * (1 - k(t, s7 + 0.02, s7 + 0.36, OUT)) - 700 * k(t, ROZ, ROZ + 0.34, IN); return [OL7[0] + x, 90, OL7[2] + x, 990] }
  kolejka(ST, kon6 + 0.6, p5b, (t) => {
    const we = k(t, ST, ST + 0.22, OUT)
    const zg = k(t, KASU - 0.16, KASU + 0.02, IN)
    return { g: 3.2 * k(t, ST + 0.14, ST + 0.46, OUT) * (1 - zg), h: 11.4 * we * (1 - k(t, KASU + 0.34, KASU + 0.6, IN)), f: 15, w: 1 - zg, karty: t < KASU + 0.02 }
  }, (t) => (t > PRA1 ? [wPr(t)] : []))
  const Gc = wOknie(KL.cancel)
  const Gf = wOknie(KL.feed)
  const kamC: Kl[] = [
    { t: PRA1, az: 8, el: 5, d: 9.6, cel: Gc, fov: 28 },
    { t: HO, az: 4, el: 5, d: 8.8, cel: Gc, fov: 28 },
    { t: PU, az: -2, el: 5, d: 8.2, cel: Gc, fov: 28 },
    { t: s7 + 0.1, az: -3, el: 5, d: 8.4, cel: Gc, fov: 28 },
    { t: s7 + 0.6, az: 0, el: 5, d: 8.8, cel: Gf, fov: 28 },
    { t: ROZ + 0.34, az: -4, el: 5, d: 8.2, cel: Gf, fov: 28 },
  ]
  const pC = okno(PRA1, ROZ + 0.36, wPr, (t) => lot(t, kamC, { dryf: 0 }), (d, t) => { stan(d, st5(t)); d.wcisnij(2, trzymaj(t, HO, PU)); d.wcisnij(1, wcis(t, FEE)); d.wcisnij(0, wcis(t, PAU7)) })
  B.R.push({ i: KL.cancel, od: HO, doo: PU, poza: pC })
  B.napis('stare wydruki', T(6, 'starych') - 0.02, ZOL6 - 0.1, { y: 46 })
  B.napis('CANCEL', T(6, 'przycisk') - 0.06, T(6, 'dwie') - 0.12, { x: 1610, y: 176, rozm: 60 })
  B.napis('2 sekundy', T(6, 'dwie') - 0.02, PU + 0.1, { x: 1610, y: 176, rozm: 60 })
  B.napis('wszystkie skasowane', KASU + 0.06, s7 - 0.06, { x: 720, y: 46 })
  B.dz('wysun', ST + 0.2, 0.5)
  B.dz('lampka', ZOL6, 0.9)
  B.dz('uderzenie', ZOL6 + 0.22, 0.7)
  B.dz('wysun', PRA1 + 0.14, 0.5)
  B.dz('dotyk', HO, 1)
  B.dz('klik', HO + 0.02, 0.8)
  B.dz('klik', HO + 1, 0.35)
  B.dz('klik', PU, 0.6)
  B.dz('uderzenie', KASU + 0.02, 1)
  B.dz('prasa', KASU + 0.02, 0.8)

  // ═════ 7. PAUSE, potem FEED: wychodzi jedna pusta etykieta ═════
  const kamP: Kl[] = [
    { t: s7, az: 8, el: 5, d: 9.6, cel: G0, fov: 28 },
    { t: PAU7, az: 3, el: 5, d: 8.6, cel: G0, fov: 28 },
    { t: ROZ + 0.34, az: -3, el: 5, d: 8.2, cel: G0, fov: 28 },
  ]
  const pP = okno(s7 + 0.02, ROZ + 0.36, wLe, (t) => lot(t, kamP, { dryf: 0 }), (d, t) => { stan(d, st5(t)); d.wcisnij(0, wcis(t, PAU7)) })
  B.R.push({ i: KL.pause, od: PAU7 - 0.12, doo: PAU7 + 0.06, poza: pP })
  B.R.push({ i: KL.feed, od: FEE - 0.12, doo: FEE + 0.06, poza: pC })
  B.napis('PAUSE', T(7, 'naciśnij') + 0.02, ROZ - 0.02, { x: 310, y: 176, rozm: 60 })
  B.napis('FEED', T(7, 'potem') + 0.02, ROZ - 0.02, { x: 1610, y: 176, rozm: 60 })
  B.napis('jedna pusta etykieta', T(7, 'jedna') - 0.04, S(8) - 0.44)
  B.dz('wysun', s7 + 0.16, 0.6)
  B.dz('dotyk', PAU7, 1)
  B.dz('klik', PAU7 + 0.02, 0.8)
  B.dz('lampka', PAU7 + 0.08, 0.6)
  B.dz('dotyk', FEE, 1)
  B.dz('klik', FEE + 0.02, 0.8)
  B.dz('wysun', ROZ + 0.1, 0.7)
  B.dz('druk', WYJ + 0.04, 0.5, { dl: T(7, 'pusta') - WYJ })
  B.dz('klik', T(7, 'pusta') + 0.04, 0.7)

  // ═════ 8. Zielone kreski z diody STATUS, GOTOWE ═════
  const s8 = S(8)
  const MOC = s8 + 0.5
  const GOT = T(8, 'gotowe') - 0.1
  const Z9 = T(9, 'włącza') + 0.06 // kreski same się zjeżdżają
  const X8 = s8 - 0.3
  const DL8 = Z230 ? 15 : 13.4
  const C8: V3 = [LED(2)[0] + (Z230 ? 0.1 : 0), LED(2)[1] + (Z230 ? 0.3 : 0.7), LED(2)[2]]
  const K8: Kl[] = [
    { t: X8, az: -8, el: 13, d: 40, cel: [-3, 17, 18.8], fov: 28 },
    { t: X8 + 0.44, az: -6, el: 4, d: DL8, cel: C8, fov: 28 },
    ...(Z230 ? [{ t: MOC + 0.5, az: -3, el: 4, d: DL8 * 0.96, cel: C8, fov: 28 }, { t: T(8, 'printer') + 0.1, az: 3, el: 3, d: 9.6, cel: [H.EKR[0], H.EKR[1] + 0.7, H.EKR[2]] as V3, fov: 28 }, { t: GOT - 0.44, az: 5, el: 3, d: 9.2, cel: [H.EKR[0], H.EKR[1] + 0.7, H.EKR[2]] as V3, fov: 28 }] : [{ t: GOT - 0.44, az: 5, el: 4, d: DL8 * 0.92, cel: C8, fov: 28 }]),
    { t: GOT + 0.04, az: 13, ...WID, d: 108 },
    { t: 2 * Z9 - GOT, az: -3, ...WID, d: 102 },
  ]
  const WYP = Z9 + 0.98 // po pauzie kamera rusza do panelu
  const c9 = lot(Z9, K8, { dryf: 0 })
  const az9 = (Math.atan2(c9.poz[0] - c9.cel[0], c9.poz[2] - c9.cel[2]) * 180) / Math.PI
  const d9 = Math.hypot(c9.poz[0] - c9.cel[0], c9.poz[1] - c9.cel[1], c9.poz[2] - c9.cel[2])
  const pan = T(9, 'panel')
  const ele = T(9, 'elektronika')
  const zgl = T(9, 'zgłoś')
  const K9: Kl[] = [
    { t: WYP, az: az9, el: 6, d: d9, cel: [0, 21.8, 0], fov: 28 },
    { t: pan + 0.06, az: -14, el: 6, d: Z230 ? DP * 1.9 : 34, cel: [-3.6, Z230 ? 20 : 21.4, 14], fov: 28 },
    { t: ele - 0.12, az: -24, el: 7, d: Z230 ? DP * 2 : 36, cel: [-4, Z230 ? 20 : 21.4, 13], fov: 28 },
    { t: ele + 0.46, az: -58, el: 9, d: 74, cel: [-6, 17.6, 2], fov: 28 },
    { t: zgl + 0.4, az: -64, el: 9, d: 70, cel: [-6, 17.6, 1], fov: 28 },
  ]
  const kd8 = (t: number) => (t < Z9 ? lot(t, K8, { dryf: 0 }) : t < WYP ? c9 : lot(t, K9, { dryf: 0 }))
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(lerp(GOT, Z9, 0.55), K8, { dryf: 0 }), gora: GORA200, szer: 0.78 })
  const DRU = GOT + 0.2
  const p8 = (d: Drukarka, t: number) => {
    const c = kd8(t)
    stan(d, t < Z9 ? GOTOWA : PAUZA)
    const p = 6 + (t < DRU ? 0 : ((13.2 - 6) * (Math.min(t, Z9) - DRU)) / (Z9 - DRU))
    d.barwiaca({ posuw: p })
    pustaIDruk(d, p)
    return c
  }
  const p8j: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: tlo(null, c) } }
  const p8g: Poza = (d, t) => { const c = p8(d, t); return { kadr: c, ust: tlo(ZIEL, c) } }
  // z etykiety na panel: nowe ujęcie otwiera się dwoma oknami
  const naKadr = (a: number, dl: number, x = 960) => {
    ramka(a, a + dl, (t) => dwa(a, dl, x, t), (t) => 14 * (1 - k(t, a + dl * 0.7, a + dl)))
    return (t: number) => (t >= a + dl ? null : sciezka(dwa(a, dl, x, t)))
  }
  const dwa = (a: number, dl: number, x: number, t: number): [Pr, Pr] => {
    const [L, P] = znak(x, 540, 760)
    const v = k(t, a, a + dl * 0.42, OUT)
    const u = k(t, a + dl * 0.4, a + dl, IO)
    const n: [Pr, Pr] = [[L[0], lerp(540, L[1], v), L[2], lerp(540, L[3], v)], [P[0], lerp(540, P[1], v), P[2], lerp(540, P[3], v)]]
    return [mieszP(n[0], [-30, -30, x, 1110], u), mieszP(n[1], [x, -30, 1950, 1110], u)]
  }
  B.ujecie({ od: X8, sc: naKadr(X8, 0.44), poza: p8j })
  const g9 = (t: number) => (t < Z9 ? lerp(1010, 0, k(t, Z9 - 0.5, Z9, IN)) : 100 * k(t, Z9, Z9 + 0.24, SPR) + 1100 * k(t, WYP - 0.02, WYP + 0.32, IN))
  const zie8 = zalew(MOC, 0.5, kd8, L0)
  B.ujecie({ od: MOC, doo: Z9, poza: p8g, sc: (t) => (t < Z9 - 0.5 ? zie8(t) : sciezka([[960 - g9(t) - 10, -10, 960 + g9(t) + 10, 1090]])) })
  // GOTOWE odsłaniają dwie białe kreski
  const slG = (t: number) => 1080 * k(t, GOT, GOT + 0.42, IO)
  B.ujecie({ od: GOT, doo: Z9, sc: (t) => (t < Z9 - 0.5 ? (t > GOT + 0.42 ? null : sciezka([[960 - slG(t), -10, 960 + slG(t), 1090]])) : sciezka([[960 - g9(t) - 10, -10, 960 + g9(t) + 10, 1090]])), poza: (d, t) => { const c = p8(d, t); w8(d, c, 1, '#FFFFFF'); return { kadr: c, ust: tlo(ZIEL, c) } } })
  B.ujecie({ od: GOT, doo: GOT + 0.44, sc: (t) => { const g = slG(t); return sciezka([[960 - g - 90, 40, 960 - g, 1040], [960 + g, 40, 960 + g + 90, 1040]]) }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: tlo('#FFFFFF', c) } } })
  if (!Z230) B.napis('tylko zielony STATUS', T(8, 'tylko') - 0.04, GOT - 0.3, { y: 900 })
  B.dz('szum', X8 + 0.1, 0.4)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.2, 0.9)
  if (Z230) B.dz('dotyk', T(8, 'printer'), 0.5)
  B.dz('uderzenie', GOT + 0.1, 1)
  B.dz('druk', DRU, 0.4, { dl: Z9 - DRU })

  // ═════ 9. Pauza sama, bez powodu: panel albo elektronika ═════
  B.ujecie({ od: Z9 - 0.5, doo: WYP + 0.34, sc: (t) => sciezka(kresek(g9(t))), poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: tlo(ZOLTE, c) } } })
  const [G1, L4] = [GUZ(1), LED(4)]
  B.podpis('panel', [L4[0] + 0.5, (L4[1] + G1[1]) / 2, L4[2]], pan - 0.04, ele - 0.14, 300, -150, { poza: p8j, rozm: 64 })
  B.podpis('elektronika', [-11.6, 17, -3], ele + 0.12, zgl - 0.24, -300, -330, { poza: p8j, rozm: 64 })
  B.napis('możliwe uszkodzenie', T(9, 'mogą') - 0.04, zgl - 0.2, { y: 930 })
  B.dz('wysun', Z9 - 0.28, 0.6)
  B.dz('uderzenie', Z9, 1)
  B.dz('klik', Z9 + 0.02, 0.9)
  B.dz('lampka', Z9 + 0.06, 0.8)
  B.dz('wysun', WYP + 0.14, 0.6)
  B.dz('szum', ele + 0.1, 0.4)

  const ad = T(9, 'serwis')
  const li = T(9, 'link')
  scenaKoncowa(B, { zgl, ad, li, p: L1 })
  const ost = B.U[B.U.length - 1]
  ost.krag = undefined
  ost.sc = naKadr(ost.od, 0.5)
  return { zgl, ad, li }
}

export const Zt220Pauza = utworzFilm('ZT220', film)
export const Zt230Pauza = utworzFilm('ZT230', film)
