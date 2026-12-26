import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { SKOK, type DrukarkaFilm } from './film'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, bry, haslo, kl, miesz, nazwaNaStart, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type Stan } from './Zestaw'

// Pauza: drukarka nie drukuje, druga dioda świeci na żółto.
// Motyw: dwie pionowe kreski znaku pauzy. Zjeżdżają się i w tej samej klatce staje wszystko (kamera, etykiety, kolejka wydruków),
// rozjeżdżają się i ruch rusza dalej. Te same kreski są oknami na zbliżenia (dioda, przyciski), ramą wielkich słów, zgniatają kasowane
// wydruki i dociskają oba rogi pokrywy. Znak wyrasta z ikony pauzy w rzędzie diod. Kreski stoją obok wielkich słów, nigdy na literach.
// Instrukcja ZD621/ZD620: „PAUSE Indicator”, „PAUSE Button”, „CANCEL Button”, „Cover Open/Printhead Open”.

type F = (t: number) => number
type Pr = [number, number, number, number] // x0, y0, x1, y1
const NIC = 'M0 0Z'
const f1 = (x: number) => x.toFixed(1)
const sciezka = (P: Pr[]) => P.filter(([a, b, c, d]) => c - a > 0.5 && d - b > 0.5).map(([a, b, c, d]) => `M${f1(a)} ${f1(b)}H${f1(c)}V${f1(d)}H${f1(a)}Z`).join('') || NIC
const mieszP = (a: Pr, b: Pr, u: number): Pr => [0, 1, 2, 3].map((i) => lerp(a[i], b[i], u)) as Pr
/** znak pauzy: środek i wysokość; kreski 0,3 wysokości, przerwa 0,2 */
const znak = (x: number, y: number, h: number): [Pr, Pr] => [[x - 0.4 * h, y - h / 2, x - 0.1 * h, y + h / 2], [x + 0.1 * h, y - h / 2, x + 0.4 * h, y + h / 2]]
/** kolor zalewa kadr: z diody wyrastają dwie kreski, dochodzą do krawędzi i zamykają przerwę; h = wysokość ikony w px */
const zalew = (a: number, dl: number, kadr: (t: number) => Kadr, p: V3, h: number) => (t: number) => {
  if (t <= a) return NIC
  if (t >= a + dl) return null
  const [px, py] = naEkran(kadr(t), p)
  const [L, P] = znak(px, Math.max(-60, Math.min(1140, py)), h)
  const x = (L[2] + P[0]) / 2
  const v = k(t, a, a + dl * 0.46, OUT)
  const u = k(t, a + dl * 0.14, a + dl * 0.9, IO)
  const g = lerp(x - L[2], 34, v) * (1 - k(t, a + dl * 0.62, a + dl, IO))
  return sciezka([[lerp(L[0], -30, u), lerp(L[1], -30, v), x - g, lerp(L[3], 1110, v)], [x + g, lerp(P[1], -30, v), lerp(P[2], 1950, u), lerp(P[3], 1110, v)]])
}
/** odwrotnie: kolor spływa z kadru i chowa się za dwoma oknami */
const splyw = (a: number, dl: number, L: Pr, P: Pr) => (t: number) => {
  if (t <= a) return null
  if (t >= a + dl) return NIC
  const u = k(t, a, a + dl, IO)
  const m = (L[2] + P[0]) / 2
  return sciezka([mieszP([-30, -30, m + 3, 1110], L, u), mieszP([m - 3, -30, 1950, 1110], P, u)]) // zakładka, żeby na styku nie było kreski
}

// ───────────────────────── wydruki czekające w środku (schemat na pokrywie) ─────────────────────────

/** g = połowa odstępu między kreskami, h = wysokość kresek, f = ile przejechała kolejka (cm schematu); kasuj = zgniatanie najniższej karty 0..1 */
type Kolejka = { g: number; h: number; f: number; w?: number; karty?: boolean; kasuj?: number; ktora?: number }
const KARTA = 3.7 // karta 3,2 cm + odstęp
const KR = 0.95 // szerokość kreski
const KOD = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1]
const Karta: React.FC<{ x: number; y: number; s: number; n: number; w: number; iks: number }> = ({ x, y, s, n, w, iks }) => {
  let q = -2.6
  return w < 0.02 ? null : (
    <g transform={`translate(${f1(x)} ${f1(y)}) scale(${(s * w).toFixed(4)} ${s.toFixed(4)})`}>
      <rect x={-3.1} y={-1.6} width={6.2} height={3.2} rx={0.16} fill="#FBFBF8" />
      <text x={-2.7} y={-0.62} fontSize={0.92} fontWeight={750} fill={TUSZ}>{`A12-${String(5 + n).padStart(2, '0')}`}</text>
      {KOD.map((b, i) => {
        const gr = b * 0.094
        const e = <rect key={i} x={q} y={-0.26} width={gr} height={1.44} fill={TUSZ} />
        q += gr + 0.09 * (1 + ((i * 5) % 3) * 0.32)
        return e
      })}
      {iks > 0 && <path d={`M-1.05 -1.05L${lerp(-1.05, 1.05, Math.min(1, iks * 2))} ${lerp(-1.05, 1.05, Math.min(1, iks * 2))}${iks > 0.5 ? `M1.05 -1.05L${lerp(1.05, -1.05, iks * 2 - 1)} ${lerp(-1.05, 1.05, iks * 2 - 1)}` : ''}`} stroke={CZERW} strokeWidth={0.52} strokeLinecap="round" fill="none" />}
    </g>
  )
}

// ───────────────────────── film ─────────────────────────

const pauza = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, YG } = H
  const PAU = H.LEDY.pause
  const LS: V3 = [(H.LED[0] + PAU[0]) / 2, PAU[1], PAU[2]]
  const Z = bry(H.typ).Z
  /** druk do posuwu p; wystaje najwyżej MAX cm, bo dalej taśma leżałaby na blacie */
  const MAX = 10.6
  const druk = (d: DrukarkaFilm, p: number) => d.etykiety({ posuw: p, wystaje: Math.min(MAX, p), druk: 'druk' })
  const pusta = (d: DrukarkaFilm, p: number) => d.etykiety({ posuw: p, wystaje: p, druk: 'puste' })
  /** pierwsza etykieta jest pusta (po przycisku wysuwu), za nią idzie druk */
  const pustaIDruk = (d: DrukarkaFilm, p: number) => {
    const g = Math.min(MAX, p - SKOK)
    d.etykiety({ posuw: p, wystaje: g, druk: 'druk' })
    if (p - SKOK < MAX) { d.odciete(0, g, Math.min(MAX, p), { posuw: p, druk: 'puste' }); d.tasmy[0].g.visible = true }
  }
  const tlo = (kol: string | null, c: Kadr) => (kol ? zalane(kol, c) : swiatlo(c))
  /** biały brzeg okien */
  const ramka = (od: number, doo: number, pr: (t: number) => Pr) =>
    B.N.push({ od, doo, el: (t) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><path d={sciezka([pr(t)])} fill="none" stroke="#FFFFFF" strokeWidth={14} strokeLinejoin="round" /></svg> })
  /** pierwsze chwile zalania: kreski są jednolite, dopiero szerokie odsłaniają nowe ujęcie */
  const jednolite = (a: number, dl: number, sc: (t: number) => string | null, kol: string) =>
    B.N.push({ od: a, doo: a + dl * 0.62, el: (t) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, a + dl * 0.3, a + dl * 0.6) }}><path d={sc(t) ?? NIC} fill={kol} /></svg> })
  /** okno-kreska: zbliżenie w prostokącie; obraz jedzie razem z oknem */
  const okno = (od: number, doo: number, pr: (t: number) => Pr, kam: (t: number) => Kadr, rys: (d: DrukarkaFilm, t: number) => void): Poza => {
    const poza: Poza = (d, t) => {
      rys(d, t)
      const [a, b, c1, d1] = pr(t)
      const c = wBok(kam(t), ((a + c1) / 2 - 960) / 1920)
      return { kadr: { ...c, dy: ((b + d1) / 2 - 540) / 1080 }, ust: tlo(null, c) }
    }
    B.ujecie({ od, doo, poza, sc: (t) => sciezka([pr(t)]) })
    ramka(od, doo, pr)
    return poza
  }
  /** dwie kreski: przesunięcie g od środka, szerokość w, na całą wysokość */
  const kresek = (g: number, w: number, y0 = 36, y1 = 1044): Pr[] => [[960 - g - w, y0, 960 - g, y1], [960 + g, y0, 960 + g + w, y1]]

  // kolejka wydruków na przodzie drukarki; maska = okna, które ją zasłaniają
  const KOL: V3 = H.t ? [0, 13.1, Z(4)] : [0, 11.5, Z(4)]
  const SK = H.t ? 0.94 : 0.68
  const HK = H.t ? 9.9 : 9.9 // wysokość okienka w cm schematu
  const kolejka = (od: number, doo: number, poza: Poza, q: (t: number) => Kolejka, maska: (t: number) => Pr[] | string = () => []) =>
    B.N.push({
      od,
      doo,
      poza,
      el: (t, c) => {
        const { g, h, f, w = 1, karty = true, kasuj = 0, ktora = 0 } = q(t)
        if (h < 0.05) return null
        const [x, y] = naEkran(c, KOL)
        const s = ((naEkran(c, [KOL[0] + 3, KOL[1], KOL[2]])[0] - x) / 3) * SK
        const id = `kol${Math.round(od * 100)}`
        const G = Math.max(0, g)
        const okna = maska(t)
        const n0 = Math.max(0, Math.floor((f - h / 2 - 2) / KARTA))
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <defs>
              <clipPath id={`${id}m`}><path clipRule="evenodd" d={`M0 0H1920V1080H0Z${okna.length ? (typeof okna === 'string' ? okna : sciezka(okna)).replace(NIC, '') : ''}`} /></clipPath>
              <clipPath id={id}><rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} /></clipPath>
            </defs>
            <g clipPath={`url(#${id}m)`}>
              {G > 0.01 && <rect x={x - G * s} y={y - (h / 2) * s} width={2 * G * s} height={h * s} fill="#0D1116" />}
              {karty && G > 0.01 && (
                <g clipPath={`url(#${id})`}>
                  {Array.from({ length: 6 }, (_, i) => n0 + i).map((n) => {
                    const yy = f - n * KARTA - h / 2 - 1.75
                    return yy > h / 2 + 2 ? null : <Karta key={n} x={x} y={y + yy * s} s={s} n={n} w={w * (n === ktora ? 1 - k(kasuj, 0.6, 1, IN) : 1)} iks={n === ktora ? Math.min(1, kasuj / 0.45) : 0} />
                  })}
                </g>
              )}
              {[-1, 1].map((z) => <rect key={z} x={x + (z < 0 ? -G - KR : G) * s} y={y - (h / 2) * s} width={KR * s} height={h * s} fill={ZOLTE} />)}
            </g>
          </svg>
        )
      },
    })

  // ═════ 1. Drukuje, kreski zjeżdżają się i wszystko staje; druga dioda; żółte zalanie ═════
  const Z1 = T(1, 'nie') - 0.02
  const DR = Z1 + 0.72 // stąd kamera rusza do diody
  const DI = T(1, 'dioda') - 0.1
  const FL = T(1, 'żółto') - 0.02
  const s2 = S(2)
  const nz = nazwaNaStart(B, T(1, 'druga') - 0.1)
  const W1 = SKOK // drukarka kończy zaczętą etykietę i staje (instrukcja: „finishes printing the current label before it pauses”)
  const Pstop = kl(Z1, K.przod, { az: -4, el: 12, dm: 1.16, cel: [0, YG * 0.52, 2] })
  const k1a: Kl[] = [...nz.kad, Pstop, { ...Pstop, t: Z1 + 0.5, az: -2.5, d: Pstop.d * 0.95 }]
  const st1 = lot(Z1, k1a, { dryf: 0 })
  /** rząd diod niżej w kadrze: podpis stoi nad nim */
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.75 : 0.6)]
  const k1b: Kl[] = [
    { ...Pstop, t: DR },
    kl(DI + 0.12, K.diody, { dm: H.z620 ? 1.16 : 0.94, cel: DIO }),
    kl(FL + 0.5, K.diody, { dm: H.z620 ? 1.06 : 0.84, cel: DIO }),
  ]
  const kd1 = (t: number): Kadr => (t < Z1 ? lot(t, k1a, { dryf: 0 }) : t < DR ? st1 : lot(t, k1b, { dryf: 0 }))
  const p1 = (d: DrukarkaFilm, t: number) => {
    stan(d, H, t < Z1 ? 'gotowa' : 'pauza', t)
    druk(d, t < Z1 ? lerp(0.6, W1, k(t, 0.02, Z1, (x) => x)) : W1)
    return kd1(t)
  }
  // kreski od brzegów kadru do środka, zderzenie, odskok na szerokość znaku
  const polG = (t: number) => (t < Z1 ? lerp(1010, 0, k(t, Z1 - 0.46, Z1, IN)) : 104 * k(t, Z1, Z1 + 0.24, SPR) + 1100 * k(t, DR - 0.02, DR + 0.3, IN))
  B.ujecie({ od: 0, doo: FL + 0.6, poza: (d, t) => { const c = p1(d, t); nz.rys(d, c, t); return { kadr: c, ust: tlo(null, c) } } })
  B.ujecie({ od: Z1 - 0.46, doo: DR + 0.32, sc: (t) => sciezka(kresek(polG(t), 330)), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: tlo(ZOLTE, c) } } })
  B.podpis('druga dioda', PAU, DI - 0.04, FL + 0.12, -170, -240)
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.1, 0.45, { dl: Z1 - 0.1 })
  B.dz('szum', nz.N + 0.2, 0.4)
  B.dz('wysun', Z1 - 0.3, 0.6)
  B.dz('uderzenie', Z1, 1)
  B.dz('klik', Z1 + 0.02, 0.9)
  B.dz('szum', DR + 0.3, 0.5)
  B.dz('lampka', DI + 0.06, 0.9)
  B.dz('uderzenie', FL + 0.2, 1)

  // ═════ 2. PAUZA między dwiema kreskami; wydruki stoją w środku; etykieta w połowie ═════
  const PA = T(2, 'drukarka') + 0.02
  const WD = T(2, 'wydruki')
  const CZE = T(2, 'czekają') + 0.06
  const ALE = T(2, 'ale') - 0.1
  const s3 = S(3)
  const s4 = S(4)
  const PW = WD - 0.2 // słowo schodzi
  const RU = T(3, 'rusza') - 0.2 // kreski się rozjeżdżają
  const GA = T(3, 'gaśnie') - 0.14 // dioda pauzy gaśnie
  const KWE = { az: -2, el: 6, dm: 0.96, cel: [0, YG * 0.55, 2] as V3 }
  const k2: Kl[] = [
    kl(FL - 0.1, K.przod, { az: 4, el: 16, dm: 1.25, cel: [0, YG * 2.1, 0] }),
    kl(PA - 0.02, K.przod, { az: -7, el: 9, dm: 1.4, cel: [0, YG * 0.7, 0] }),
    kl(PW + 0.05, K.przod, { az: -3, el: 8, dm: 1.35, cel: [0, YG * 0.69, 0] }),
    kl(CZE - 0.02, K.przod, { ...KWE }),
    kl(ALE - 0.02, K.przod, { ...KWE, az: 1, dm: 0.93 }),
    kl(ALE + 0.55, K.wylot, { az: -12, el: 19, dm: 1.0, cel: [0, H.WYL[1] + 0.4, H.WYL[2] + 2.4] }),
    kl(s3 - 0.1, K.wylot, { az: -15, el: 20, dm: 0.95, cel: [0, H.WYL[1] + 0.3, H.WYL[2] + 2.4] }),
    kl(s3 + 0.62, K.przod, { ...KWE, dm: 1.04, cel: [0, YG * 0.5, 2] }),
    kl(RU, K.przod, { ...KWE, az: 1, dm: 1.0, cel: [0, YG * 0.5, 2] }),
    kl(s4 + 0.4, K.przod, { ...KWE, az: 6, el: 12, dm: 0.92, cel: [0, YG * 0.44, 3] }),
  ]
  const kd2 = (t: number) => lot(t, k2, { dryf: 0 })
  const dr2 = (t: number) => bieg(t, RU, s4 + 2, 7.6) // ile cm wyszło po naciśnięciu
  const p2 = (kol: string | null, slowo = false): Poza => (d, t) => {
    const c = kd2(t)
    stan(d, H, t > GA ? 'gotowa' : 'pauza', t)
    druk(d, W1 + dr2(t))
    if (slowo) w2(d, c, 1, TUSZ)
    return { kadr: c, ust: tlo(kol, c) }
  }
  const w2 = haslo({ tx: 'PAUZA', ref: lot(PA + 0.7, k2, { dryf: 0 }), szer: 0.52 })
  const [p2b, p2z] = [p2(null), p2(ZOLTE)]
  const OL: Pr = [130, 210, 660, 1010]
  const OP: Pr = [1260, 210, 1790, 1010]
  const O1 = s3 - 0.12
  const O2 = s3 + 0.26
  const zewn = (t: number) => 1000 * (1 - k(t, O1, O2, IN)) + 26 * Math.abs(drga(t, O2, 4, 9)) + 1300 * k(t, RU - 0.04, RU + 0.36, IN)
  const oL = (t: number): Pr => [OL[0] - zewn(t), OL[1], OL[2] - zewn(t), OL[3]]
  const oP = (t: number): Pr => [OP[0] + zewn(t), OP[1], OP[2] + zewn(t), OP[3]]
  const IKPX = (H.z620 ? 0.36 : 0.32) * (1080 / (0.4617 * K.diody.d * (H.z620 ? 1.08 : 0.86))) // wysokość ikony pauzy w zbliżeniu diod (px)
  B.ujecie({ od: GA, doo: s4 + 0.6, poza: p2b })
  {
    const [zal, spl] = [zalew(FL, 0.48, kd1, PAU, IKPX), splyw(GA + 0.02, 0.52, OL, OP)]
    jednolite(FL, 0.48, zal, ZOLTE)
    B.ujecie({ od: FL, doo: GA + 0.6, sc: (t) => (t < GA ? zal(t) : spl(t)), poza: p2z })
  }
  // słowo odsłania się między rozjeżdżającymi się kreskami i tak samo się chowa
  const slW = (t: number) => (t < PW ? 640 * k(t, PA, PA + 0.34, OUT) : 640 * (1 - k(t, PW, PW + 0.24, IN)))
  const kr2 = (t: number): Pr[] => {
    const g = slW(t)
    const w = 88 * k(t, PA - 0.02, PA + 0.1) * (1 - k(t, PW + 0.18, PW + 0.26))
    return [[960 - g - w, 74, 960 - g, 392], [960 + g, 74, 960 + g + w, 392]]
  }
  B.ujecie({ od: PA, doo: PW + 0.26, sc: (t) => sciezka([[960 - slW(t), -10, 960 + slW(t), 1090]]), poza: p2(ZOLTE, true) })
  B.ujecie({ od: PA - 0.02, doo: PW + 0.26, sc: (t) => sciezka(kr2(t)), poza: p2(TUSZ) })
  kolejka(PW + 0.02, s4 + 0.4, (d, t) => (t < GA ? p2z(d, t) : p2b(d, t)), (t) => {
    const we = k(t, PW + 0.2, PW + 0.4, OUT)
    const otw = 3.9 * k(t, PW + 0.3, WD + 0.28, OUT)
    const stoi = k(t, CZE - 0.12, CZE, IN) * (1 - k(t, RU, RU + 0.14, OUT))
    const f = 4.5 + 9 * Math.max(0, Math.min(t, CZE) - (PW + 0.3)) + dr2(t) / (SKOK / KARTA)
    return { g: otw - 0.72 * stoi * (otw / 3.9), h: HK * we, f }
  }, (t) => (t >= ZW ? (zalD(t) ?? 'M0 0H1920V1080H0Z') : t > O1 && t < RU + 0.4 ? [oL(t), oP(t)] : []))
  B.napis('wydruki czekają w środku', CZE - 0.1, ALE - 0.02, { y: 46, rozm: 60 })
  B.napis('nic nie wychodzi', T(2, 'nic') + 0.04, O1 - 0.02, { x: 1620, y: 900, rozm: 58 })
  B.dz('szum', s2 + 0.1, 0.4)
  B.dz('uderzenie', PA + 0.12, 0.9)
  B.dz('wysun', PW + 0.1, 0.5)
  B.dz('wysun', PW + 0.36, 0.5)
  B.dz('uderzenie', CZE, 0.8)
  B.dz('klik', CZE + 0.02, 0.7)
  B.dz('szum', ALE + 0.2, 0.35)

  // ═════ 3. Dwa okna-kreski: druga dioda i przycisk pauzy; dioda gaśnie, kreski się rozjeżdżają ═════
  const N3 = T(3, 'pauzy') + 0.12
  const wci3 = (t: number) => trzymaj(t, N3, GA - 0.12)
  const DLG = H.z620 ? 8.6 : 8.2
  /** okno na diody: stan i druga dioda; okno na przycisk */
  const kDi = (t: number, dm = 1, az = -5): Kl => kl(t, K.dioda, { az, el: K.diody.el, d: DLG * dm, cel: LS })
  const kGu = (t: number, g: V3, dm = 1, az = 4): Kl => kl(t, K.guziki, { az, d: 8.4 * dm, cel: [g[0], g[1], g[2] - (H.z620 ? 0.24 : 0)] })
  const kamD = [kDi(O1, 1.08, -9), kDi(O2, 1.0), kDi(RU + 0.4, 0.94, -1)]
  const kamG = [kGu(O1, H.GUZ.pauza, 1.08, 9), kGu(O2, H.GUZ.pauza, 1.0, 6), kGu(RU + 0.4, H.GUZ.pauza, 0.94, 0)]
  const st3 = (d: DrukarkaFilm, t: number) => { stan(d, H, t < GA ? 'pauza' : 'gotowa', t); d.wcisnij('pauza', wci3(t)) }
  okno(O1, RU + 0.4, oL, (t) => lot(t, kamD, { dryf: 0 }), st3)
  const pG3 = okno(O1, RU + 0.4, oP, (t) => lot(t, kamG, { dryf: 0 }), st3)
  B.R.push({ i: 'pauza', od: N3, doo: GA - 0.12, poza: pG3 })
  B.napis('druga dioda', O2 + 0.02, RU - 0.06, { x: (OL[0] + OL[2]) / 2, y: 104, rozm: 54 })
  B.napis('przycisk pauzy', T(3, 'przycisk') - 0.06, RU - 0.06, { x: (OP[0] + OP[2]) / 2, y: 104, rozm: 54 })
  B.dz('uderzenie', O2, 1)
  B.dz('dotyk', N3, 1)
  B.dz('klik', N3 + 0.02, 0.8)
  B.dz('lampka', GA, 0.8)
  B.dz('szum', GA + 0.2, 0.4)
  B.dz('wysun', RU + 0.1, 0.8)
  B.dz('druk', RU + 0.02, 0.5, { dl: s4 - RU + 0.2 })

  // ═════ 4. Obok świeci czerwona: pokrywa otwarta; kreski dociskają oba rogi, zatrzaski klikają ═════
  const OB = T(4, 'świeci') - 0.1
  const CZ = T(4, 'czerwona') - 0.12
  const RZ = T(4, 'wtedy') - 0.16
  const SL = T(4, 'otwarta') - 0.1
  const DOC = T(4, 'dociśnij')
  const OBA = T(4, 'oba')
  const DOT = T(4, 'rogi') - 0.06 // kreski stają na rogach
  const KLK = T(4, 'klikną') + 0.08
  const s5 = S(5)
  const s6 = S(6)
  const s7 = S(7)
  const ZW = s4 - 0.06
  const k4a: Kl[] = [
    kl(ZW, K.diody, { az: -9, dm: H.z620 ? 1.4 : 1.16, cel: DIO }),
    kl(OB, K.diody, { dm: H.z620 ? 1.16 : 0.94, cel: DIO }),
    kl(RZ + 0.5, K.diody, { dm: H.z620 ? 1.04 : 0.82, cel: DIO }),
  ]
  const kd4a = (t: number) => lot(t, k4a, { dryf: 0 })
  const zalD = zalew(ZW, 0.42, kd2, PAU, 30)
  jednolite(ZW, 0.42, zalD, ZOLTE)
  B.ujecie({ od: ZW, doo: RZ + 0.6, sc: zalD, poza: (d, t) => { const c = kd4a(t); stan(d, H, 'otwarta', t, { z: 'pauza', x: k(t, CZ, CZ + 0.08) }); druk(d, W1); return { kadr: c, ust: tlo(null, c) } } })
  B.podpis('czerwona', H.LED, CZ + 0.04, RZ + 0.12, H.z620 ? -40 : -120, -240)
  B.podpis('żółta', PAU, OB + 0.1, RZ + 0.12, H.z620 ? 190 : 250, -240)
  // jedno ujęcie: czerwona drukarka z uchyloną pokrywą → wielkie słowo → docisk → stare wydruki → kasowanie
  const UCH = H.t ? 0.05 : 0.06
  const NACH = { az: 0, el: 27, dm: 0.96, cel: [0, YG * 0.66, 2] as V3 }
  const KW5 = { az: 0, el: 7, dm: 0.98, cel: [0, YG * 0.55, 2] as V3 }
  const ST = T(5, 'starych') - 0.14
  const ZOL5 = T(5, 'czasie') - 0.04
  const PRA1 = T(5, 'przytrzymaj') + 0.04
  const HO = T(5, 'przycisk') + 0.1
  const PU = HO + 2
  const KASU = T(5, 'skasujesz') + 0.14
  const k4: Kl[] = [
    kl(RZ - 0.1, K.przod, { az: -34, el: 22, dm: 1.0, cel: [0, YG * 0.6, 1] }),
    kl(SL, K.przod, { az: -8, el: 9, dm: 1.44, cel: [0, YG * 0.74, 0] }),
    kl(DOC - 0.1, K.przod, { az: -4, el: 9, dm: 1.4, cel: [0, YG * 0.74, 0] }),
    kl(OBA + 0.1, K.przod, NACH),
    kl(KLK, K.przod, { ...NACH, dm: 0.9 }),
    kl(T(4, 'zatrzaski') + 0.1, K.przod, { ...NACH, el: 22, dm: 0.92, cel: [0, YG * 0.6, 2] }),
    kl(s5 - 0.1, K.przod, { ...NACH, el: 20, dm: 0.96, cel: [0, YG * 0.58, 2] }),
    kl(ST + 0.3, K.przod, KW5),
    kl(HO, K.przod, { ...KW5, az: 2, dm: 0.96 }),
    kl(PU, K.przod, { ...KW5, az: -2, dm: 0.92 }),
    kl(s7 + 0.4, K.przod, { ...KW5, az: 2, dm: 0.9 }),
  ]
  const wPr0: Pr = [1310, 210, 1830, 1010]
  const wPr = (t: number): Pr => { const x = 640 * (1 - k(t, PRA1, PRA1 + 0.34, OUT)) + 680 * k(t, s7 - 0.24, s7 + 0.06, IN); return [wPr0[0] + x, wPr0[1], wPr0[2] + x, wPr0[3]] }
  const pra = (t: number) => k(t, PRA1, PRA1 + 0.34, IOQ)
  const kd4 = (t: number) => wBok(lot(t, k4, { dryf: 0 }), -0.13 * pra(t))
  const st4 = (t: number): Stan => (t < KLK + 0.03 ? 'otwarta' : t < ZOL5 - 0.04 ? 'gotowa' : 'pauza')
  const w4 = haslo({ tx: 'POKRYWA OTWARTA', ref: lot(DOC - 0.1, k4, { dryf: 0 }), szer: 0.84, gora: YG + (H.t ? 2.6 : 2.4) })
  const slW4 = (t: number) => 940 * k(t, SL, SL + 0.32, OUT) * (1 - k(t, DOC - 0.2, DOC + 0.04, IN))
  const p4 = (kol: string | null, slowo = false): Poza => (d, t) => {
    const c = kd4(t)
    stan(d, H, st4(t), t)
    pusta(d, 0.6)
    // pokrywa ugina się pod kreskami i siada w chwili kliknięcia
    const u = t < KLK ? 1 - 0.3 * k(t, DOT, DOT + 0.14, OUT) - 0.3 * k(t, DOT + 0.14, KLK - 0.09, IO) - 0.4 * k(t, KLK - 0.08, KLK, IN) : 0
    d.otworz(Math.max(0, UCH * u + 0.004 * Math.abs(drga(t, KLK, 11, 12))))
    d.zatrzaskPociagnij(0.7 * k(t, KLK - 0.14, KLK - 0.05) * (1 - k(t, KLK - 0.02, KLK + 0.04)))
    d.wcisnij('anuluj', wciA(t))
    if (slowo) w4(d, c, 1, '#FFFFFF')
    return { kadr: c, ust: tlo(kol, c) }
  }
  const N6 = T(6, 'naciśnięcie') + 0.06
  const wciA = (t: number) => (t < s6 ? trzymaj(t, HO, PU) : wcis(t, N6))
  const [p4b, p4r, p4z] = [p4(null), p4(CZERW), p4(ZOLTE)]
  B.ujecie({ od: KLK, doo: s7 + 0.6, poza: p4b })
  /** kreska nad rogiem pokrywy: środek w poziomie (px), dół = punkt na pokrywie */
  const ROG = (zn: -1 | 1): V3 => (H.t ? [zn * 6.6, 18.2, Z(26)] : [zn * 6.4, 11.9, Z(20)])
  const SZT = 92 // szerokość kreski-tłoka (px)
  const tlok = (t: number, zn: -1 | 1): Pr => {
    const [x, y] = naEkran(kd4(t), ROG(zn))
    const we = k(t, DOC + 0.02, DOC + 0.42, OUT)
    const zj = k(t, OBA + 0.08, DOT, IOQ)
    const wy = k(t, KLK + 0.5, KLK + 0.86, IN)
    const dol = lerp(-20, y - 190, we) + 176 * zj + 3 * Math.sin(t * 40) * k(t, DOT, DOT + 0.08) * (1 - k(t, KLK - 0.02, KLK)) - 900 * wy
    return [x - SZT / 2, dol - 420, x + SZT / 2, dol]
  }
  {
    const zal = zalew(RZ, 0.46, kd4a, H.LED, IKPX)
    jednolite(RZ, 0.46, zal, CZERW)
    B.ujecie({ od: RZ, doo: KLK + 0.56, poza: p4r, sc: (t) => {
      if (t < KLK + 0.04) return zal(t)
      const [a, b] = [tlok(t, -1), tlok(t, 1)]
      return splyw(KLK + 0.04, 0.5, [a[0], -30, a[2], 60], [b[0], -30, b[2], 60])(t)
    } })
  }
  B.ujecie({ od: SL, doo: DOC + 0.06, sc: (t) => sciezka([[960 - slW4(t), -10, 960 + slW4(t), 1090]]), poza: p4(CZERW, true) })
  B.N.push({
    od: DOC,
    doo: KLK + 0.9,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {([-1, 1] as const).map((zn) => {
          const [a, b, c1, e] = tlok(t, zn)
          const ok = k(t, KLK, KLK + 0.1)
          const [zx, zy] = naEkran(c, H.ZATRZ(zn))
          return (
            <React.Fragment key={zn}>
              <rect x={a} y={b} width={c1 - a} height={e - b} rx={14} fill={miesz(ZOLTE, ZIEL, ok)} stroke="#FFFFFF" strokeWidth={9} />
              {t > KLK && [0, 0.12].map((o) => { const u = k(t, KLK + o, KLK + o + 0.6, OUT); return <circle key={o} cx={zx} cy={zy} r={lerp(24, 130, u)} fill="none" stroke={ZIEL} strokeWidth={16 * (1 - u)} opacity={t < KLK + o ? 0 : 1 - u} /> })}
            </React.Fragment>
          )
        })}
      </svg>
    ),
  })
  B.napis('dociśnij oba rogi', OBA - 0.02, KLK - 0.1, { rozm: 54 })
  B.napis('zatrzaski klikają', T(4, 'zatrzaski') - 0.14, s5 - 0.04)
  B.dz('szum', ZW + 0.1, 0.5)
  B.dz('lampka', OB, 0.6)
  B.dz('lampka', CZ, 1)
  B.dz('uderzenie', RZ + 0.2, 1)
  B.dz('uderzenie', SL + 0.12, 0.8)
  B.dz('wysun', DOC + 0.1, 0.6)
  B.dz('uderzenie', DOT, 0.6)
  B.dz('prasa', DOT + 0.1, 0.5)
  B.dz('klik', KLK, 1)
  B.dz('klik', KLK + 0.03, 0.9)
  B.dz('uderzenie', KLK, 0.6)
  B.dz('wysun', KLK + 0.6, 0.4)

  // ═════ 5. Stare wydruki: żółta pauza, przycisk anulowania dwie sekundy, kreski zgniatają kolejkę ═════
  const PAU7 = T(7, 'pauzę') + 0.12
  B.ujecie({ od: ZOL5, doo: s7 + 0.6, poza: p4z, sc: zalew(ZOL5, 0.5, kd4, PAU, 26) })
  const kamC: Kl[] = [kGu(PRA1, H.GUZ.anuluj, 1.1, 9), kGu(HO, H.GUZ.anuluj, 1.0, 6), kGu(PU, H.GUZ.anuluj, 0.92, 1), kGu(s6 + 0.3, H.GUZ.anuluj, 0.98, 3), kGu(s7 + 0.4, H.GUZ.anuluj, 0.92, -1)]
  const pC = okno(PRA1, s7 + 0.08, wPr, (t) => lot(t, kamC, { dryf: 0 }), (d, t) => { stan(d, H, st4(t), t); d.wcisnij('anuluj', wciA(t)) })
  kolejka(ST, KASU + 0.6, p4b, (t) => {
    const we = k(t, ST, ST + 0.22, OUT)
    const zg = k(t, KASU - 0.16, KASU + 0.02, IN)
    return { g: 3.2 * k(t, ST + 0.14, ST + 0.46, OUT) * (1 - zg), h: HK * we * (1 - k(t, KASU + 0.34, KASU + 0.58, IN)), f: HK, w: 1 - zg, karty: t < KASU + 0.02 }
  }, (t) => (t > PRA1 ? [wPr(t)] : []))
  B.R.push({ i: 'anuluj', od: HO, doo: PU, poza: pC })
  const X5 = (wPr0[0] + wPr0[2]) / 2
  B.napis('stare wydruki', T(5, 'starych') - 0.02, ZOL5 - 0.06, { y: 46 })
  B.napis('anulowanie', HO - 0.1, T(5, 'dwie') - 0.12, { x: X5, y: 104, rozm: 54 })
  B.napis('2 sekundy', T(5, 'dwie') - 0.04, PU + 0.02, { x: X5, y: 104, rozm: 54 })
  B.napis('wszystkie skasowane', KASU + 0.08, s6 - 0.12, { x: 710, y: 46 })
  B.dz('wysun', ST + 0.2, 0.5)
  B.dz('lampka', ZOL5, 0.9)
  B.dz('uderzenie', ZOL5 + 0.2, 0.7)
  B.dz('wysun', PRA1 + 0.14, 0.5)
  B.dz('dotyk', HO, 1)
  B.dz('klik', HO + 0.02, 0.7)
  B.dz('uderzenie', KASU, 1)
  B.dz('marszcz', KASU - 0.02, 0.6)

  // ═════ 6. Krótkie naciśnięcie: znika tylko najniższa karta, reszta zsuwa się o jedno miejsce ═════
  const ST6 = s6 + 0.04
  const KA6 = T(6, 'kasuje') + 0.02
  const ZS6 = T(6, 'następny') - 0.04
  kolejka(ST6, s7 + 0.44, p4z, (t) => ({
    g: 3.2 * k(t, ST6 + 0.12, ST6 + 0.4, OUT),
    h: HK * k(t, ST6, ST6 + 0.2, OUT),
    f: HK + KARTA * k(t, ZS6, ZS6 + 0.36, IOQ),
    kasuj: k(t, KA6, KA6 + 0.5, (x) => x),
  }), (t) => [wPr(t), ...(t > s7 - 0.04 ? [zas7(t)] : [])])
  B.napis('krótkie naciśnięcie', T(6, 'krótkie') - 0.04, KA6 - 0.1, { x: 710, y: 46 })
  B.napis('tylko następny wydruk', T(6, 'tylko') - 0.02, s7 - 0.1, { x: 710, y: 46 })
  B.dz('wysun', ST6 + 0.2, 0.5)
  B.dz('dotyk', N6, 1)
  B.dz('klik', N6 + 0.02, 0.8)
  B.dz('marszcz', KA6 + 0.4, 0.6)
  B.dz('klik', ZS6 + 0.3, 0.7)

  // ═════ 7. Dwa okna: pauza, potem wysuw; wychodzi jedna pusta etykieta ═════
  const FEE = T(7, 'wysuwu') + 0.1
  const ROZ = T(7, 'powinna') - 0.12
  const WYJ = ROZ + 0.22
  const s8 = S(8)
  const s9 = S(9)
  const MOC = s8 + 0.6
  const ZI = MOC - 0.36
  const LE1 = T(7, 'naciśnij') - 0.12
  const PR1 = T(7, 'potem') - 0.16
  const Z7 = s7 + 0.02
  const zas7 = (t: number): Pr => { const u = k(t, Z7, Z7 + 0.42, IOQ); const [x] = naEkran(kd4(t), PAU); return [lerp(x, -30, u), -30, lerp(x, 1950, u), 1110] }
  const k7: Kl[] = [
    kl(Z7, K.przod, { az: 12, el: 34, dm: 1.0, cel: [0, YG * 0.6, 1] }),
    kl(LE1 + 0.3, K.przod, { az: 0, el: 20, dm: 1.0, cel: [0, YG * 0.5, 2] }),
    kl(ROZ, K.przod, { az: -4, el: 18, dm: 0.96, cel: [0, YG * 0.48, 2] }),
    kl(T(7, 'jedna'), K.wylot, { az: -20, el: 25, dm: 1.0, cel: [0, H.WYL[1] - 0.6, H.WYL[2] + 2.6] }),
    kl(s8 - 0.34, K.wylot, { az: -16, el: 24, dm: 0.95, cel: [0, H.WYL[1] - 0.6, H.WYL[2] + 2.8] }),
    kl(ZI + 0.12, K.przod, { az: -9, el: 24, dm: 0.98, cel: [0, YG * 0.56, 2] }),
    kl(MOC + 0.12, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(s9 - 0.1, K.przod, { az: -4, el: 8, dm: 1.38, cel: [0, YG * 0.7, 0] }),
    kl(s9 + 0.5, K.przod, { az: -5, el: 13, dm: 1.16, cel: [0, YG * 0.52, 2] }),
    kl(T(9, 'włącza') + 1.2, K.przod, { az: 3, el: 14, dm: 1.0, cel: [0, YG * 0.5, 2] }),
  ]
  const Z9 = T(9, 'włącza') + 0.2 // pauza sama się włącza: kreski zderzają się i wszystko staje
  const LT9 = T(9, 'panel') - 0.42
  const k9: Kl[] = [
    kl(LT9, K.przod, { az: 0, el: 0, dm: 1, cel: [0, 0, 0] }), // podmieniany niżej na stopklatkę
    kl(T(9, 'panel') + 0.1, K.panel, { az: -14, el: 56, dm: H.z620 ? 1.9 : 1.75, cel: [0, YG * 0.8, 1.5] }),
    kl(T(9, 'elektronika') + 0.2, K.calosc, { az: -44, el: 26, dm: 1.12, cel: [0, YG * 0.56, 0] }),
    kl(T(9, 'zgłoś') + 0.2, K.calosc, { az: -50, el: 24, dm: 1.08, cel: [0, YG * 0.56, 0] }),
  ]
  {
    // stopklatka z lotu 7 w chwili zderzenia: te same wartości, które ma kamera
    const c = lot(Z9, k7, { dryf: 0 })
    const [x, y, z] = [c.poz[0] - c.cel[0], c.poz[1] - c.cel[1], c.poz[2] - c.cel[2]]
    k9[0] = { t: LT9, az: (Math.atan2(x, z) * 180) / Math.PI, el: (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI, d: Math.hypot(x, y, z), cel: c.cel, fov: c.fov }
  }
  const kd7 = (t: number) => (t < Z9 ? lot(t, k7, { dryf: 0 }) : lot(Math.max(t, LT9), k9, { dryf: 0 }))
  const DRK = T(8, 'drukuj') - 0.04
  const wys7 = (t: number) => 0.6 + SKOK * k(t, WYJ, WYJ + 1.05, IO) + bieg(t, DRK, Z9, (2 * SKOK) / (Z9 - DRK - 0.0135))
  const st7 = (t: number): Stan => (t < PAU7 + 0.06 || t >= Z9 ? 'pauza' : 'gotowa')
  const p7 = (kol: string | null, slowo?: (d: DrukarkaFilm, c: Kadr) => void): Poza => (d, t) => {
    const c = kd7(t)
    stan(d, H, st7(t), t)
    if (t < DRK) pusta(d, wys7(t))
    else pustaIDruk(d, wys7(t))
    d.wcisnij('pauza', wcis(t, PAU7))
    d.wcisnij('feed', wcis(t, FEE))
    slowo?.(d, c)
    return { kadr: c, ust: tlo(kol, c) }
  }
  const [p7b, p7z, p7g] = [p7(null), p7(ZOLTE), p7(ZIEL)]
  const OL7: Pr = [90, 210, 610, 1010]
  const OP7: Pr = [1310, 210, 1830, 1010]
  const wy7 = (t: number) => 760 * k(t, ROZ, ROZ + 0.34, IN)
  const wL7 = (t: number): Pr => { const x = -640 * (1 - k(t, LE1, LE1 + 0.34, OUT)) - wy7(t); return [OL7[0] + x, OL7[1], OL7[2] + x, OL7[3]] }
  const wP7 = (t: number): Pr => { const x = 640 * (1 - k(t, PR1, PR1 + 0.34, OUT)) + wy7(t); return [OP7[0] + x, OP7[1], OP7[2] + x, OP7[3]] }
  B.ujecie({ od: PAU7, poza: p7b })
  B.ujecie({ od: Z7, doo: PAU7 + 0.6, poza: p7z, sc: (t) => (t < PAU7 + 0.06 ? (t < Z7 + 0.42 ? sciezka([zas7(t)]) : null) : splyw(PAU7 + 0.06, 0.46, OL7, [1930, 210, 1990, 1010])(t)) })
  const kam7L = [kGu(LE1, H.GUZ.pauza, 1.1, 9), kGu(LE1 + 0.4, H.GUZ.pauza, 1.0, 6), kGu(ROZ + 0.4, H.GUZ.pauza, 0.92, 0)]
  const kam7P = [kGu(PR1, H.GUZ.feed, 1.1, 9), kGu(PR1 + 0.4, H.GUZ.feed, 1.0, 6), kGu(ROZ + 0.4, H.GUZ.feed, 0.94, 1)]
  const st7o = (d: DrukarkaFilm, t: number) => { stan(d, H, st7(t), t); d.wcisnij('pauza', wcis(t, PAU7)); d.wcisnij('feed', wcis(t, FEE)) }
  const pL7 = okno(LE1, ROZ + 0.36, wL7, (t) => lot(t, kam7L, { dryf: 0 }), st7o)
  const pP7 = okno(PR1, ROZ + 0.36, wP7, (t) => lot(t, kam7P, { dryf: 0 }), st7o)
  B.R.push({ i: 'pauza', od: PAU7 - 0.04, doo: PAU7 + 0.22, poza: pL7 })
  B.R.push({ i: 'feed', od: FEE - 0.04, doo: FEE + 0.22, poza: pP7 })
  B.napis('pauza', LE1 + 0.2, ROZ - 0.04, { x: (OL7[0] + OL7[2]) / 2, y: 104, rozm: 54 })
  B.napis('wysuw', T(7, 'przycisk') - 0.1, ROZ - 0.04, { x: (OP7[0] + OP7[2]) / 2, y: 104, rozm: 54 })
  B.napis('jedna pusta etykieta', T(7, 'jedna') - 0.04, s8 - 0.12, { y: 930, rozm: 56 })
  B.dz('szum', Z7 + 0.1, 0.4)
  B.dz('wysun', LE1 + 0.14, 0.5)
  B.dz('dotyk', PAU7, 1)
  B.dz('klik', PAU7 + 0.02, 0.8)
  B.dz('lampka', PAU7 + 0.08, 0.7)
  B.dz('wysun', PR1 + 0.14, 0.5)
  B.dz('dotyk', FEE, 1)
  B.dz('klik', FEE + 0.02, 0.8)
  B.dz('wysun', ROZ + 0.14, 0.6)
  B.dz('druk', WYJ, 0.45, { dl: 1.05 })
  B.dz('klik', WYJ + 1.05, 0.6)

  // ═════ 8. Sama zielona dioda: zielone zalanie, GOTOWE; druk idzie dalej ═════
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(s9 - 0.3, k7, { dryf: 0 }), szer: 0.72 })
  const slW8 = (t: number) => 960 * k(t, MOC, MOC + 0.34, OUT) * (1 - k(t, s9 - 0.26, s9 - 0.02, IN))
  const KON8 = s9 - 0.04
  jednolite(ZI, 0.4, zalew(ZI, 0.4, kd7, H.LED, 26), ZIEL)
  B.ujecie({ od: ZI, doo: KON8 + 0.46, poza: p7g, sc: (t) => (t < KON8 ? zalew(ZI, 0.4, kd7, H.LED, 26)(t) : splyw(KON8, 0.44, [-60, 36, -20, 1044], [1940, 36, 1980, 1044])(t)) })
  B.ujecie({ od: MOC, doo: s9, poza: p7(ZIEL, (d, c) => w8(d, c, 1, '#FFFFFF')), sc: (t) => sciezka([[960 - slW8(t), -10, 960 + slW8(t), 1090]]) })
  B.ujecie({ od: MOC, doo: MOC + 0.36, poza: p7('#FFFFFF'), sc: (t) => sciezka([[960 - slW8(t) - 60, -10, 960 - slW8(t), 1090], [960 + slW8(t), -10, 960 + slW8(t) + 60, 1090]]) })
  // okno-kreska z rzędem diod: świeci tylko pierwsza, na zielono
  const O8 = T(8, 'sama') - 0.06
  const W8: Pr = H.z620 ? [90, 470, 610, 1000] : [90, 490, 610, 910] // ZD621: bez kawałka ekranu u dołu okna
  const w8o = (t: number): Pr => { const x = -640 * (1 - k(t, O8, O8 + 0.32, OUT)) - 700 * k(t, DRK - 0.02, DRK + 0.28, IN); return [W8[0] + x, W8[1], W8[2] + x, W8[3]] }
  const DD: V3 = [H.LED[0] + 0.62, H.LED[1], H.LED[2]]
  okno(O8, DRK + 0.3, w8o, (t) => lot(t, [kl(O8, K.diody, { d: DLG * (H.z620 ? 1.6 : 1.24), cel: DD, az: -8 }), kl(DRK + 0.3, K.diody, { d: DLG * (H.z620 ? 1.4 : 1.16), cel: DD, az: -2 })], { dryf: 0 }), (d, t) => stan(d, H, 'gotowa', t))
  B.napis('sama zielona', O8 + 0.2, DRK - 0.06, { x: (W8[0] + W8[2]) / 2, y: W8[1] + 50, rozm: 50 })
  B.dz('lampka', ZI, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('wysun', O8 + 0.12, 0.4)
  B.dz('druk', DRK, 0.5, { dl: Z9 - DRK })

  // ═════ 9. Pauza włącza się sama: kreski zderzają się bez naciśnięcia; panel, elektronika; plansza serwisu ═════
  const zgl = T(9, 'zgłoś')
  const polG9 = (t: number) => (t < Z9 ? lerp(1010, 0, k(t, Z9 - 0.46, Z9, IN)) : 104 * k(t, Z9, Z9 + 0.24, SPR) + 1100 * k(t, LT9 - 0.02, LT9 + 0.3, IN))
  B.ujecie({ od: Z9 - 0.46, doo: LT9 + 0.32, sc: (t) => sciezka(kresek(polG9(t), 330)), poza: p7z })
  B.napis('pauza bez naciśnięcia', Z9 + 0.08, LT9 + 0.1)
  B.podpis('panel', H.z620 ? H.GUZ.prawo : H.GUZ.feed, T(9, 'panel') - 0.02, T(9, 'mogą') - 0.1, 330, -150)
  B.podpis('elektronika', [-H.X, 3.6, -5], T(9, 'elektronika') + 0.06, zgl - 0.14, -200, 230)
  B.napis('możliwe uszkodzenie', T(9, 'mogą') - 0.02, zgl - 0.14)
  B.dz('wysun', Z9 - 0.3, 0.6)
  B.dz('uderzenie', Z9, 1)
  B.dz('klik', Z9 + 0.02, 0.9)
  B.dz('lampka', Z9 + 0.06, 0.8)
  B.dz('szum', LT9 + 0.2, 0.4)
  B.dz('klik', T(9, 'panel'), 0.5)
  B.dz('klik', T(9, 'elektronika') + 0.08, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PAU })
  return q
}

export const Zd620dPauza = utworzFilm('ZD620d', pauza)
export const Zd620tPauza = utworzFilm('ZD620t', pauza)
export const Zd621dPauza = utworzFilm('ZD621d', pauza)
export const Zd621tPauza = utworzFilm('ZD621t', pauza)
