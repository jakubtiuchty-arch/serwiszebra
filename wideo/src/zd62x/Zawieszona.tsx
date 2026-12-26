import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { PLIK, monitorOkien, warstwa } from './okna'
import { samBlat } from './zblizenie'
import type { Poza } from './Zasoby'
import { ZIEL, ZOLTE, haslo, kl, miesz, nazwaNaStart, oknoSlowa, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wcis, zalane, type Budowa, type Koniec, type OpcjeStanu } from './Zestaw'

// Drukarka zawiesza się przy starcie: wszystkie pięć diod świeci i nie gaśnie.
// Motyw: pięć kropek. To rząd diod drukarki powiększony na cały kadr: kropki rosną z diod i zalewają obraz, zmieniają sceny, odliczają
// pięć sekund przycisku, pół minuty bez zasilania i wgrywanie oprogramowania. Prawidłowy start to zawsze to samo zdarzenie: cztery kropki
// gasną, a pierwsza zostaje zielona. W ostatniej próbie ta jedna zielona kropka rośnie na cały kadr.
// Kolejność według instrukcji ZD620/ZD420 („The printer locks up”): ustawienia fabryczne, oprogramowanie, serwis.

type P2 = [number, number]
const NIC = 'M0 0Z'
const SVG: React.FC<{ children: React.ReactNode; o?: number }> = ({ children, o = 1 }) => <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>
const krag = (x: number, y: number, r: number) => (r < 0.6 ? '' : `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`)
/** środki pięciu kropek, gdy wypełniają kadr */
const X5 = [192, 576, 960, 1344, 1728]
const RMAX = 590

/** zmiana sceny: pięć kropek rośnie z punktów P (domyślnie z rzędu pośrodku), jedna po drugiej */
const piec = (a: number, dl = 0.5, P?: () => P2[]) => {
  let q: P2[] | null = null
  return (t: number) => {
    if (t <= a) return NIC
    if (t >= a + dl) return null
    q ??= P ? P() : X5.map((x) => [x, 540] as P2)
    return q.map(([x, y], i) => {
      const s = a + i * 0.03
      const e = a + dl - (4 - i) * 0.012
      const u = k(t, s, e, IO)
      const w = k(t, s, s + (e - s) * 0.8, IO)
      return krag(lerp(x, X5[i], w), lerp(y, 540, w), lerp(7, RMAX + 40, u) * k(t, s, s + 0.06))
    }).join('') || NIC
  }
}
/** jedna kropka z punktu p rośnie na cały kadr */
const jedna = (a: number, dl: number, p: () => P2, r0 = 8) => {
  let q: P2 | null = null
  return (t: number) => {
    if (t <= a) return NIC
    if (t >= a + dl) return null
    q ??= p()
    const [x, y] = q
    const m = Math.max(...[[0, 0], [1920, 0], [0, 1080], [1920, 1080]].map(([u, v]) => Math.hypot(u - x, v - y)))
    return krag(x, y, lerp(r0, m + 10, k(t, a, a + dl, IO)))
  }
}

// ───────────────────────── rząd pięciu kropek na ekranie ─────────────────────────

const GAS = '#43505A'
const [HX, HR] = [140, 46]
const hudX = (i: number, n: number, x = 960) => x + (i - (n - 1) / 2) * HX
/** płytka z kropkami; kol(i) = kolor i jasność 0..1 */
const Rzad: React.FC<{ t: number; od: number; doo: number; y: number; x?: number; n?: number; kol: (i: number) => [string, number] }> = ({ t, od, doo, y, x = 960, n = 5, kol }) => {
  const we = k(t, od, od + 0.3, SPR)
  const wy = k(t, doo - 0.22, doo, IN)
  if (we <= 0.01 || wy >= 0.99) return null
  const w = n * HX + 44
  const dol = y > 540 ? 1 : -1
  return (
    <SVG>
      <g transform={`translate(0 ${dol * 260 * (1 - we + wy)})`}>
        <rect x={x - w / 2} y={y - 78} width={w} height={156} rx={78} fill={TUSZ} stroke="#FFFFFF" strokeWidth={8} />
        {Array.from({ length: n }, (_, i) => { const [c, m] = kol(i); return <circle key={i} cx={hudX(i, n, x)} cy={y} r={HR * lerp(0.86, 1, m)} fill={miesz(GAS, c, m)} /> })}
      </g>
    </SVG>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { K, YG } = H
  const L5: V3[] = [H.LEDY.status, H.LEDY.pause, H.LEDY.data, H.LEDY.supplies, H.LEDY.network]
  const zDiod = (c: () => Kadr) => () => { const q = c(); return L5.map((p) => naEkran(q, p) as P2) }
  const jasne = (c: Kadr) => swiatlo(c)
  const pap = (d: DrukarkaFilm, p = 0, druk: 'puste' | 'druk' = 'puste') => { d.barwiaca({ posuw: p }); d.etykiety({ posuw: p, wystaje: Math.min(11.5, 0.5 + p), druk }) }
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 0.95 : 0.75)]
  const DM = H.z620 ? 1.24 : 1.0
  const [PZ, PM] = H.z620 ? [0, 1] : [-1.15, 1.1] // ZD621: rząd diod jest nad ekranem, więc panel stoi niżej w kadrze, pod napisem
  const PAN = (u: number, z = 0): V3 => [lerp(K.panel.cel[0], H.GUZ.moc[0], u), K.panel.cel[1], K.panel.cel[2] + (H.z620 ? z : PZ)]
  const HPX = H.z620 ? 1000 : 560 // kropki pod panelem, obok logo
  const HPY = H.z620 ? 985 : 930
  /** wszystkie pięć świeci; od chwili a cztery gasną po kolei, pierwsza robi się zielona */
  const start = (t: number, a: number) => (i: number): [string, number] => (i ? [ZOLTE, 1 - k(t, a + (4 - i) * 0.07, a + (4 - i) * 0.07 + 0.12)] : [miesz(ZOLTE, '#4FD321', k(t, a + 0.3, a + 0.42)), 1])
  /** to samo na prawdziwych diodach drukarki */
  const startDiod = (d: DrukarkaFilm, t: number, a: number, o: OpcjeStanu = {}) => {
    stan(d, H, 'gotowa', t, { z: 'wisi', x: k(t, a + 0.3, a + 0.42), ...o })
    if (t < a + 0.42) (['network', 'supplies', 'data', 'pause'] as const).forEach((n, i) => d.dioda(n, ZOLTE, 1 - k(t, a + i * 0.07, a + i * 0.07 + 0.12)))
  }
  const zmiana = (a: number) => B.dz('szum', a, 0.45)

  // ═════ 1. Drukarka rusza, zapalają się wszystkie diody i nie gasną; kropki zalewają kadr na żółto; ZAWIESZONA ═════
  const nz = nazwaNaStart(B, T(1, 'wszystkie') - 0.12)
  const WL = T(1, 'zawiesza') - 0.26 // przycisk zasilania
  const ZAP = WL + 0.2
  const FL = T(1, 'świecą') + 0.02
  const s2 = S(2)
  const k1: Kl[] = [
    ...nz.kad,
    kl(WL - 0.04, K.panel, { az: -10, dm: 1.14 }),
    kl(T(1, 'starcie') + 0.1, K.panel, { az: -8, dm: 1.0 }),
    kl(T(1, 'wszystkie') + 0.14, K.diody, { az: -6, dm: DM * 1.06, cel: DIO }),
    kl(FL + 0.6, K.diody, { dm: DM * 0.98, cel: DIO }),
  ]
  const kd1 = (t: number) => lot(t, k1, { dryf: 0 })
  const p1: Poza = (d, t) => {
    const c = kd1(t)
    if (t < ZAP) stan(d, H, 'zgaszona', t)
    else stan(d, H, 'wisi', t, { z: 'zgaszona', x: k(t, ZAP, ZAP + 0.1) })
    pap(d)
    d.wcisnij('moc', wcis(t, WL))
    nz.rys(d, c, t)
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: 0, doo: FL + 0.6, poza: p1 })
  B.R.push({ i: 'moc', od: WL - 0.03, doo: WL + 0.22, poza: p1 })
  B.napis('wszystkie diody świecą', T(1, 'wszystkie') + 0.02, FL + 0.34)
  const ZA = FL + 0.44
  const BL = T(2, 'błąd') - 0.04
  const L2 = T(2, 'przytrzymaj') - 0.14
  const k1b: Kl[] = [
    kl(FL, K.przod, { az: 2, el: 11, dm: 1.32, cel: [0, YG * 1.0, 0] }),
    kl(ZA, K.przod, { az: -10, el: 9, dm: 1.46, cel: [0, YG * 0.7, 0] }),
    kl(BL, K.przod, { az: -7, el: 9, dm: 1.42, cel: [0, YG * 0.7, 0] }),
    kl(L2 + 0.6, K.przod, { az: -4, el: 9, dm: 1.38, cel: [0, YG * 0.7, 0] }),
  ]
  const kd1b = (t: number) => lot(t, k1b, { dryf: 0 })
  const w1 = haslo({ tx: 'ZAWIESZONA', ref: kd1b((ZA + BL) / 2), szer: 0.84 })
  const w2 = haslo({ tx: 'BŁĄD PAMIĘCI', ref: kd1b((BL + L2) / 2), szer: 0.82 })
  B.ujecie({
    od: FL,
    doo: L2 + 0.6,
    sc: piec(FL, 0.54, zDiod(() => kd1(FL))),
    poza: (d, t) => {
      const c = kd1b(t)
      stan(d, H, 'wisi', t)
      pap(d)
      w1(d, c, oknoSlowa(t, ZA, BL - 0.1), TUSZ)
      w2(d, c, oknoSlowa(t, BL, L2 + 1), TUSZ)
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.dz('klik', WL, 0.9)
  B.dz('lampka', ZAP, 0.9)
  B.dz('uderzenie', FL + 0.2, 1)
  B.dz('uderzenie', ZA + 0.08, 0.8)
  B.dz('uderzenie', BL + 0.08, 0.9)

  // ═════ 2. Przycisk zasilania przez pięć sekund: pięć kropek odlicza, diody nie gasną ═════
  const HO = T(2, 'przycisk') - 0.02
  const s3 = S(3)
  const PU = s3 - 0.12
  const k2: Kl[] = [
    kl(L2, K.panel, { az: -10, dm: 1.06 * PM, cel: PAN(0.2, 0.1) }),
    kl(HO, K.panel, { az: -8, dm: 0.94 * PM, cel: PAN(0.36, 0) }),
    kl(s3 + 0.5, K.panel, { az: -4, dm: 0.86 * PM, cel: PAN(0.42, -0.1) }),
  ]
  const kd2 = (t: number) => lot(t, k2, { dryf: 0 })
  const p2: Poza = (d, t) => { const c = kd2(t); stan(d, H, 'wisi', t); pap(d); d.wcisnij('moc', trzymaj(t, HO, PU)); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L2, doo: s3 + 0.5, sc: piec(L2, 0.5, zDiod(() => kd1b(L2))), poza: p2 })
  B.R.push({ i: 'moc', od: HO, doo: PU, poza: p2 })
  const sek = (t: number, a: number, b: number, n: number, kol = ZOLTE) => (i: number): [string, number] => { const s = lerp(a, b, (i + 1) / n) - 0.12; return [kol, k(t, s, s + 0.12)] }
  B.N.push({ od: HO - 0.3, doo: s3 + 0.1, el: (t) => <Rzad t={t} od={HO - 0.3} doo={s3 + 0.08} x={HPX} y={HPY} kol={sek(t, HO, PU, 5)} /> })
  B.napis('przytrzymaj 5 sekund', T(2, 'przytrzymaj') + 0.04, s3 + 0.02)
  zmiana(L2)
  B.dz('klik', HO, 1)
  for (let i = 1; i <= 5; i++) B.dz('licznik', lerp(HO, PU, i / 5) - 0.1, 0.6)

  // ═════ 3. Diody dalej świecą: kabel wychodzi, kropki gasną; pół minuty; kabel wraca ═════
  const L3 = T(3, 'wyjmij') - 0.34
  const WYJ = T(3, 'kabel') - 0.02
  const POC = T(3, 'pół') - 0.3
  const WP = T(3, 'powrotem') + 0.22
  const s4 = S(4)
  const k3: Kl[] = [
    kl(s3, K.diody, { az: -9, dm: DM * 1.1, cel: DIO }),
    kl(L3 + 0.5, K.diody, { az: -5, dm: DM * 0.98, cel: DIO }),
  ]
  const kd3 = (t: number) => lot(t, k3, { dryf: 0 })
  B.ujecie({ od: s3, doo: L3 + 0.5, sc: piec(s3, 0.5, zDiod(() => kd2(s3))), poza: (d, t) => { const c = kd3(t); stan(d, H, 'wisi', t); pap(d); return { kadr: c, ust: jasne(c) } } })
  B.napis('diody nie gasną', T(3, 'nie') + 0.02, L3 + 0.08)
  const ZL = H.ZL.zas
  const k3b: Kl[] = [
    kl(L3, K.zlacza, { az: -200, el: 20, d: 39, cel: [ZL[0] + 1.6, 2.6, ZL[2] - 2.4] }),
    kl(WYJ, K.zlacza, { az: -205, el: 18, d: 34, cel: [ZL[0] + 1.4, 2.2, ZL[2] - 3.2] }),
    kl(WP, K.zlacza, { az: -211, el: 17, d: 32, cel: [ZL[0] + 1.3, 2.1, ZL[2] - 3.4] }),
    kl(s4 + 0.5, K.zlacza, { az: -209, el: 16, d: 30, cel: [ZL[0] + 1.2, 2.1, ZL[2] - 2.6] }),
  ]
  const wtyk = (t: number) => 1 - 0.86 * k(t, WYJ, WYJ + 0.4, IOQ) + 0.86 * k(t, WP - 0.4, WP, IN)
  B.ujecie({
    od: L3,
    doo: s4 + 0.5,
    sc: piec(L3, 0.5, zDiod(() => kd3(L3))),
    poza: (d, t) => { const c = lot(t, k3b, { dryf: 0 }); stan(d, H, t < WYJ + 0.1 ? 'wisi' : 'zgaszona', t); pap(d); d.zasilanie(wtyk(t)); return { kadr: c, ust: jasne(c) } },
  })
  B.N.push({
    od: L3 + 0.2,
    doo: s4 + 0.12,
    el: (t) => <Rzad t={t} od={L3 + 0.2} doo={s4 + 0.1} y={930} kol={(i) => { if (t < POC - 0.1) { const s = WYJ + 0.1 + (4 - i) * 0.05; return [ZOLTE, 1 - k(t, s, s + 0.12)] } const [c, m] = sek(t, POC, WP - 0.5, 5, '#FFFFFF')(i); return [c, m * (1 - k(t, WP, WP + 0.16))] }} />,
  })
  B.napis('wyjmij kabel zasilania', T(3, 'wyjmij') + 0.02, POC - 0.08)
  B.napis('30 sekund przerwy', POC - 0.02, T(3, 'podłącz') - 0.1)
  B.napis('podłącz kabel', T(3, 'podłącz') - 0.04, s4 + 0.02)
  zmiana(s3)
  B.dz('lampka', T(3, 'nie') + 0.02, 0.6)
  zmiana(L3)
  B.dz('wtyczka', WYJ + 0.1, 1)
  B.dz('lampka', WYJ + 0.14, 0.7)
  for (let i = 1; i <= 5; i++) B.dz('licznik', lerp(POC, WP - 0.5, i / 5) - 0.1, 0.5)
  B.dz('wtyczka', WP, 1)

  // ═════ 4. Krótkie naciśnięcie; prawidłowy start: cztery diody gasną, pierwsza zostaje zielona ═════
  const KR = T(4, 'krótkim') + 0.16
  const L4 = T(4, 'po') - 0.12
  const GA = T(4, 'świecić') + 0.1
  const s5 = S(5)
  const k4: Kl[] = [
    kl(s4, K.panel, { az: -11, dm: 1.06 * PM, cel: PAN(0.2) }),
    kl(KR, K.panel, { az: -8, dm: 0.9 * PM, cel: PAN(0.4) }),
    kl(L4 + 0.5, K.panel, { az: -5, dm: 0.84 * PM, cel: PAN(0.42) }),
  ]
  const kd4 = (t: number) => lot(t, k4, { dryf: 0 })
  const p4: Poza = (d, t) => { const c = kd4(t); stan(d, H, 'wisi', t, { z: 'zgaszona', x: k(t, KR + 0.16, KR + 0.28) }); pap(d); d.wcisnij('moc', wcis(t, KR)); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: s4, doo: L4 + 0.5, sc: piec(s4, 0.5, () => X5.map((_, i) => [hudX(i, 5), 930] as P2)), poza: p4 })
  B.R.push({ i: 'moc', od: KR - 0.03, doo: KR + 0.22, poza: p4 })
  B.napis('krótkie naciśnięcie', T(4, 'krótkim') - 0.04, L4 + 0.06)
  const ZN = T(5, 'zawiesza') - 0.02 // znowu wszystkie
  const F5 = T(5, 'znowu') - 0.06
  const k4b: Kl[] = [
    kl(L4, K.diody, { az: -9, dm: DM * 1.12, cel: DIO }),
    kl(GA, K.diody, { az: -7, dm: DM * 1.02, cel: DIO }),
    kl(F5 + 0.6, K.diody, { az: -2, dm: DM * 0.92, cel: DIO }),
  ]
  const kd4b = (t: number) => lot(t, k4b, { dryf: 0 })
  B.ujecie({
    od: L4,
    doo: F5 + 0.6,
    sc: piec(L4, 0.5, zDiod(() => kd4(L4))),
    poza: (d, t) => { const c = kd4b(t); if (t < ZN) startDiod(d, t, GA); else stan(d, H, 'wisi', t, { z: 'gotowa', x: k(t, ZN, ZN + 0.1) }); pap(d); return { kadr: c, ust: jasne(c) } },
  })
  B.napis('zostaje tylko pierwsza', T(4, 'tylko') - 0.02, s5 + 0.1)
  B.podpis('zielona', H.LED, T(4, 'zielono') - 0.04, s5 + 0.1, 110, -200)
  zmiana(s4)
  B.dz('klik', KR, 1)
  B.dz('lampka', KR + 0.2, 0.8)
  zmiana(L4)
  for (let i = 0; i < 4; i++) B.dz('dotyk', GA + i * 0.07 + 0.04, 0.5)
  B.dz('lampka', GA + 0.36, 0.9)
  B.dz('lampka', ZN, 0.9)

  // ═════ 5. Znowu wszystkie: USTAWIENIA FABRYCZNE; wyłączona, pauza i wysuw trzymane, włączenie ═════
  const FA = T(5, 'przywróć') + 0.02
  const L5a = T(5, 'wyłącz') - 0.2
  const WY5 = T(5, 'wyłącz') + 0.24
  const L5b = T(5, 'przytrzymaj') - 0.06
  const HO5 = T(5, 'pauzy') - 0.12
  const WL5 = T(5, 'włącz') + 0.16
  const L5c = WL5 - 0.46
  const s6 = S(6)
  const k5: Kl[] = [
    kl(F5, K.przod, { az: 3, el: 11, dm: 1.32, cel: [0, YG * 1.0, 0] }),
    kl(FA, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(L5a + 0.6, K.przod, { az: -5, el: 9, dm: 1.4, cel: [0, YG * 0.7, 0] }),
  ]
  const kd5 = (t: number) => lot(t, k5, { dryf: 0 })
  const w5 = haslo({ tx: 'USTAWIENIA FABRYCZNE', ref: kd5((FA + L5a) / 2), szer: 0.81 })
  B.ujecie({ od: F5, doo: L5a + 0.6, sc: piec(F5, 0.52, zDiod(() => kd4b(F5))), poza: (d, t) => { const c = kd5(t); stan(d, H, 'wisi', t); pap(d); w5(d, c, oknoSlowa(t, FA, L5a + 1), TUSZ); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  const k5a: Kl[] = [
    kl(L5a, K.panel, { az: -10, dm: 1.02 * PM, cel: PAN(0.3) }),
    kl(L5b + 0.5, K.panel, { az: -7, dm: 0.88 * PM, cel: PAN(0.42) }),
  ]
  const kd5a = (t: number) => lot(t, k5a, { dryf: 0 })
  const p5a: Poza = (d, t) => { const c = kd5a(t); stan(d, H, 'wisi', t, { moc: 1 - k(t, WY5 + 0.1, WY5 + 0.3) }); pap(d); d.wcisnij('moc', wcis(t, WY5)); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L5a, doo: L5b + 0.5, sc: piec(L5a, 0.5, zDiod(() => kd5(L5a))), poza: p5a })
  B.R.push({ i: 'moc', od: WY5 - 0.03, doo: WY5 + 0.24, poza: p5a })
  B.napis('wyłącz drukarkę', T(5, 'wyłącz') + 0.02, L5b + 0.04)
  const PU6 = T(6, 'dioda') + 0.18
  const oba = (d: DrukarkaFilm, t: number, a: 'feed' | 'anuluj', ho: number, pu: number) => { d.wcisnij('pauza', trzymaj(t, ho, pu)); d.wcisnij(a, trzymaj(t, ho + 0.06, pu)) }
  const k5b: Kl[] = [
    kl(L5b, K.guziki, { az: 0, dm: 1.12 }),
    kl(HO5, K.guziki, { az: 4, dm: 1.0 }),
    kl(L5c + 0.5, K.guziki, { az: 8, dm: 0.94 }),
  ]
  const kd5b = (t: number) => lot(t, k5b, { dryf: 0 })
  const p5b: Poza = (d, t) => { const c = kd5b(t); stan(d, H, 'zgaszona', t); pap(d); oba(d, t, 'feed', HO5, PU6); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L5b, doo: L5c + 0.5, sc: piec(L5b, 0.5), poza: p5b })
  B.R.push({ i: 'pauza', od: HO5, doo: L5c + 0.1, poza: p5b }, { i: 'feed', od: HO5 + 0.06, doo: L5c + 0.1, poza: p5b })
  const [DXP, DYP] = H.z620 ? [-330, 175] : [-300, -40]
  B.podpis('pauza', H.GUZ.pauza, T(5, 'pauzy') - 0.06, L5c + 0.06, DXP, DYP)
  B.podpis('wysuw', H.GUZ.feed, T(5, 'wysuwu') - 0.06, L5c + 0.06, H.z620 ? 60 : -330, H.z620 ? 260 : 60)
  // włączenie z trzymanymi przyciskami i scena 6: aż zostanie tylko pierwsza dioda
  const GA6 = T(6, 'zostanie') + 0.16
  const s7 = S(7)
  const k6: Kl[] = [
    kl(L5c, K.panel, { az: -9, dm: 1.1 * PM, cel: PAN(0.04, 0.9) }),
    kl(WL5, K.panel, { az: -7, dm: 1.02 * PM, cel: PAN(0.04, 0.9) }),
    kl(s7 + 0.5, K.panel, { az: 1, dm: 0.96 * PM, cel: PAN(0.04, 0.9) }),
  ]
  const kd6 = (t: number) => lot(t, k6, { dryf: 0 })
  const p6: Poza = (d, t) => {
    const c = kd6(t)
    if (t < WL5 + 0.3) stan(d, H, 'wisi', t, { z: 'zgaszona', x: k(t, WL5 + 0.14, WL5 + 0.26) })
    else startDiod(d, t, GA6)
    pap(d)
    oba(d, t, 'feed', HO5, PU6)
    d.wcisnij('moc', wcis(t, WL5))
    return { kadr: c, ust: jasne(c) }
  }
  B.ujecie({ od: L5c, doo: s7 + 0.5, sc: piec(L5c, 0.44), poza: p6 })
  B.R.push({ i: 'moc', od: WL5 - 0.03, doo: WL5 + 0.24, poza: p6 }, { i: 'pauza', od: L5c + 0.1, doo: PU6, poza: p6 }, { i: 'feed', od: L5c + 0.1, doo: PU6, poza: p6 })
  B.napis('i włącz', T(5, 'włącz') - 0.02, s6 + 0.12)
  B.napis('trzymaj oba przyciski', T(6, 'trzymaj') + 0.02, PU6 - 0.02)
  B.napis('puść', PU6 + 0.04, s7 + 0.04)
  B.N.push({ od: WL5 + 0.1, doo: s7 + 0.1, el: (t) => <Rzad t={t} od={WL5 + 0.1} doo={s7 + 0.08} x={HPX} y={HPY} kol={t < WL5 + 0.4 ? () => [ZOLTE, k(t, WL5 + 0.14, WL5 + 0.26)] : start(t, GA6)} /> })
  B.dz('uderzenie', F5 + 0.2, 0.9)
  B.dz('uderzenie', FA + 0.08, 0.9)
  zmiana(L5a)
  B.dz('klik', WY5, 1)
  B.dz('przelacznik', WY5 + 0.2, 0.6)
  zmiana(L5b)
  B.dz('klik', HO5, 0.9)
  B.dz('klik', HO5 + 0.06, 0.6)
  zmiana(L5c)
  B.dz('klik', WL5, 1)
  B.dz('lampka', WL5 + 0.2, 0.8)
  for (let i = 0; i < 4; i++) B.dz('dotyk', GA6 + i * 0.07 + 0.04, 0.5)
  B.dz('lampka', GA6 + 0.36, 0.9)
  B.dz('klik', PU6, 0.8)

  // ═════ 7. Twoje ustawienia wracają do fabrycznych; kalibracja etykiet: pauza i anulowanie przez dwie sekundy ═════
  const KAS = T(7, 'kasuje') - 0.02
  const L7 = T(7, 'skalibruj') - 0.24
  const L7b = T(7, 'przytrzymaj') - 0.2
  const HO7 = T(7, 'pauzy') - 0.28
  const s8 = S(8)
  const PU7 = s8 - 0.2
  const pusta: Poza = (d) => { samBlat(d); const c = lot(0, [{ t: 0, az: 0, el: 5, d: 60, cel: [0, 8, 0], fov: 26 }], { dryf: 0 }); return { kadr: c, ust: { ...jasne(c), podloga: false } } }
  B.ujecie({ od: s7, doo: L7 + 0.5, sc: piec(s7, 0.46, () => X5.map((_, i) => [hudX(i, 5, HPX), HPY] as P2)), poza: pusta })
  B.N.push({
    od: s7 + 0.1,
    doo: L7 + 0.5,
    el: (t) => {
      const wy = k(t, L7 - 0.02, L7 + 0.3, IN)
      return (
        <SVG>
          {([['ciemność', 0.86], ['prędkość', 0.18], ['szerokość', 0.72]] as const).map(([tx, v], i) => {
            const a = KAS + 0.18 + i * 0.22
            const we = k(t, s7 + 0.12 + i * 0.06, s7 + 0.46 + i * 0.06, OUT)
            const u = k(t, a, a + 0.36, IOQ)
            const p = lerp(v, 0.5, u) + 0.012 * drga(t, a + 0.36, 5, 6)
            const kol = miesz(ZOLTE, '#8A99A3', u)
            const y = 380 + i * 215
            return (
              <g key={tx} transform={`translate(${-1900 * (1 - we) + 1900 * wy} 0)`}>
                <text x={300} y={y - 56} fontFamily={FONT} fontSize={74} fontWeight={700} letterSpacing="-0.03em" fill={TUSZ}>{tx}</text>
                <rect x={300} y={y - 11} width={1320} height={22} rx={11} fill="#C9D3D9" />
                <rect x={300} y={y - 11} width={1320 * p} height={22} rx={11} fill={kol} />
                <circle cx={300 + 1320 * p} cy={y} r={46} fill={kol} stroke="#FFFFFF" strokeWidth={10} />
              </g>
            )
          })}
        </SVG>
      )
    },
  })
  B.napis('twoje ustawienia znikają', T(7, 'twoje') - 0.1, L7 + 0.02)
  // etykieta przesuwa się pod czujnikiem
  const P7 = SKOK
  const CW: V3 = [K.wylot.cel[0], K.wylot.cel[1] + 2.6, K.wylot.cel[2]]
  const k7: Kl[] = [
    kl(L7, K.wylot, { az: -28, el: 22, dm: 1.62, cel: CW }),
    kl(L7b + 0.5, K.wylot, { az: -20, el: 22, dm: 1.48, cel: CW }),
  ]
  B.ujecie({ od: L7, doo: L7b + 0.5, sc: piec(L7, 0.5), poza: (d, t) => { const c = lot(t, k7, { dryf: 0 }); stan(d, H, 'gotowa', t); pap(d, P7 * k(t, T(7, 'skalibruj') + 0.14, T(7, 'nowa') + 0.1, IO)); return { kadr: c, ust: jasne(c) } } })
  B.napis('kalibracja etykiet', T(7, 'skalibruj') - 0.02, L7b + 0.04, { y: 955 })
  const k7b: Kl[] = [
    kl(L7b, K.guziki, { az: 0, dm: 1.14, cel: [K.guziki.cel[0], K.guziki.cel[1], K.guziki.cel[2] + 0.5] }),
    kl(HO7, K.guziki, { az: 4, dm: 1.02, cel: [K.guziki.cel[0], K.guziki.cel[1], K.guziki.cel[2] + 0.5] }),
    kl(s8 + 0.5, K.guziki, { az: 9, dm: 0.96, cel: [K.guziki.cel[0], K.guziki.cel[1], K.guziki.cel[2] + 0.5] }),
  ]
  const p7: Poza = (d, t) => { const c = lot(t, k7b, { dryf: 0 }); stan(d, H, 'gotowa', t); pap(d, P7); oba(d, t, 'anuluj', HO7, PU7); return { kadr: c, ust: jasne(c) } }
  B.ujecie({ od: L7b, doo: s8 + 0.5, sc: piec(L7b, 0.5), poza: p7 })
  B.R.push({ i: 'pauza', od: HO7, doo: PU7, poza: p7 }, { i: 'anuluj', od: HO7 + 0.06, doo: PU7, poza: p7 })
  B.podpis('pauza', H.GUZ.pauza, T(7, 'pauzy') - 0.06, s8 + 0.02, DXP, DYP)
  B.podpis('anulowanie', H.GUZ.anuluj, T(7, 'anulowania') - 0.06, s8 + 0.02, H.z620 ? 330 : -330, 60)
  B.napis('oba razem 2 sekundy', T(7, 'przez') - 0.04, s8 + 0.02)
  zmiana(s7)
  for (let i = 0; i < 3; i++) B.dz('klik', KAS + 0.18 + i * 0.22 + 0.32, 0.6)
  zmiana(L7)
  B.dz('wysun', T(7, 'skalibruj') + 0.16, 0.6)
  zmiana(L7b)
  B.dz('klik', HO7, 0.9)
  B.dz('klik', HO7 + 0.06, 0.6)
  B.dz('klik', PU7, 0.8)

  // ═════ 8. Oprogramowanie jeszcze raz: kropki pokazują postęp; plik jest na naszej stronie w zakładce Sterowniki ═════
  const SEND = T(8, 'oprogramowanie') + 0.16
  const L8 = T(8, 'program') - 0.26
  const s9 = S(9)
  const MON: V3 = [90, 0, 0]
  const M = monitorOkien(MON, 0.04)
  const KOD = H.z620 ? 'zd620' : 'zd621'
  const ust8 = (c: Kadr) => swiatlo(c, { cienR: 46, cienCel: [MON[0], 10, 0] })
  const WYS = M.srodek(PLIK, PLIK.wyslij)
  const k8: Kl[] = [
    M.kam(s8, 920, 72, { az: 6 }),
    M.kam(SEND - 0.1, 920, 47, { az: 3, cel: [WYS[0], WYS[1] + 2.3, WYS[2]] }),
    M.kam(L8 + 0.5, 920, 45, { az: 0, cel: [WYS[0], WYS[1] + 2.3, WYS[2]] }),
  ]
  const p8: Poza = (d, t) => { const c = lot(t, k8, { dryf: 0 }); stan(d, H, 'gotowa', t); d.barwiaca({}); d.dod.pokazMonitor(MON, 0.04, { warstwy: [warstwa(`tools-plik-${KOD}`, PLIK)] }); return { kadr: c, ust: ust8(c) } }
  B.ujecie({ od: s8, doo: L8 + 0.5, sc: piec(s8, 0.5), poza: p8 })
  B.N.push({ od: T(8, 'wgraj') - 0.1, doo: L8 + 0.1, poza: p8, el: (t, c) => <Obwod t={t} od={T(8, 'wgraj') - 0.1} doo={SEND + 0.5} kadr={c} P={M.rogi(PLIK, PLIK.wyslij)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: T(8, 'nie') + 0.2, doo: SEND + 0.5, poza: p8, el: (t, c) => <Kursor t={t} od={T(8, 'nie') + 0.2} doo={SEND + 0.44} kadr={c} p={lerp3([WYS[0] - 6, WYS[1] + 7, WYS[2]], [WYS[0] + 0.8, WYS[1] - 0.2, WYS[2]], k(t, T(8, 'nie') + 0.3, SEND - 0.08, IO))} klik={[SEND]} /> })
  B.N.push({ od: SEND + 0.1, doo: L8 + 0.24, el: (t) => <Rzad t={t} od={SEND + 0.1} doo={L8 + 0.22} y={965} kol={sek(t, SEND + 0.3, L8 + 0.02, 5, '#4FD321')} /> })
  B.napis('wgraj oprogramowanie jeszcze raz', T(8, 'wgraj') - 0.04, L8 + 0.04, { y: 790 })
  const ZJ = T(8, 'stronie')
  const STR = { x: 0, y: 0, w: 1840 }
  const FPX = 2400 / 2600 // okna liczy się dla szerokości 2400, a zrzut strony ma 2600 punktów
  const FIR = [1274 * FPX, 655 * FPX, 1670 * FPX, 735 * FPX] as const // Zebra Setup Utilities: tym programem wysyła się plik do drukarki
  const PROG = M.srodek(STR, FIR)
  const OBF = T(8, 'zakładce') + 0.1
  const KLI = T(8, 'sterowniki') + 0.44
  const k8b: Kl[] = [
    M.kam(L8, 920, 64, { az: 5 }),
    M.kam(ZJ, 920, 56, { az: 2, cel: [M.p(920, 540)[0], PROG[1] + 3, PROG[2]] }),
    M.kam(OBF + 0.3, 920, 40, { az: -2, cel: [PROG[0], PROG[1] + 1.2, PROG[2]] }),
    M.kam(s9 + 0.5, 920, 37, { az: -4, cel: [PROG[0], PROG[1] + 1.2, PROG[2]] }),
  ]
  const p8b: Poza = (d, t) => { const c = lot(t, k8b, { dryf: 0 }); stan(d, H, 'gotowa', t); d.barwiaca({}); d.dod.pokazMonitor(MON, 0.04, { warstwy: [{ img: 'strona-sterowniki', ...STR }] }); return { kadr: c, ust: ust8(c) } }
  B.ujecie({ od: L8, doo: s9 + 0.5, sc: piec(L8, 0.5), poza: p8b })
  B.napis('serwis-zebry.pl, zakładka Sterowniki', T(8, 'program') + 0.3, s9 - 0.16, { y: 44 })
  B.N.push({ od: OBF, doo: s9 + 0.1, poza: p8b, el: (t, c) => <Obwod t={t} od={OBF} doo={s9 + 0.08} kadr={c} P={M.rogi(STR, FIR)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: OBF, doo: s9 + 0.1, poza: p8b, el: (t, c) => { const p = PROG; return <Kursor t={t} od={OBF} doo={s9 + 0.06} kadr={c} p={lerp3([p[0] + 9, p[1] - 5, p[2]], [p[0] + 0.6, p[1] - 0.2, p[2]], k(t, OBF + 0.04, KLI - 0.08, IO))} klik={[KLI]} /> } })
  zmiana(s8)
  B.dz('klik', SEND, 0.9)
  for (let i = 1; i <= 5; i++) B.dz('licznik', lerp(SEND + 0.3, L8 + 0.02, i / 5) - 0.1, 0.5)
  zmiana(L8)
  B.dz('wysun', ZJ - 0.2, 0.4)
  B.dz('dotyk', OBF, 0.6)
  B.dz('klik', KLI, 0.8)

  // ═════ 9. Drukarka startuje: cztery kropki gasną, pierwsza zielona; etykieta rusza; zielona kropka zalewa kadr; GOTOWE ═════
  const GA9 = T(9, 'drukarka') + 0.12
  const DR = T(9, 'drukuje') - 0.06
  const MOC = T(9, 'gotowe')
  const F9 = MOC - 0.42
  const s10 = S(10)
  const YH = 150
  const k9: Kl[] = [
    kl(s9, K.przod, { az: -20, el: 17, dm: 1.42, cel: [0, YG * 0.6, 0] }),
    kl(MOC + 0.2, K.przod, { az: -9, el: 9, dm: 1.44, cel: [0, YG * 0.7, 0] }),
    kl(s10 + 0.6, K.przod, { az: -5, el: 8, dm: 1.38, cel: [0, YG * 0.7, 0] }),
  ]
  const kd9 = (t: number) => lot(t, k9, { dryf: 0 })
  const w9 = haslo({ tx: 'GOTOWE', ref: kd9(s10 - 0.3), szer: 0.72 })
  const p9cm = (t: number) => bieg(t, DR, s10 + 0.4, (2 * SKOK) / (s10 + 0.4 - DR))
  const p9 = (kol?: string): Poza => (d, t) => {
    const c = kd9(t)
    startDiod(d, t, GA9)
    pap(d, p9cm(t), 'druk')
    if (kol) w9(d, c, oknoSlowa(t, MOC - 0.02, s10 + 1), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return { kadr: c, ust: kol ? zalane(kol, c) : jasne(c) }
  }
  B.ujecie({ od: s9, doo: MOC + 0.1, sc: piec(s9, 0.46), poza: p9() })
  B.N.push({ od: s9 + 0.06, doo: MOC + 0.02, el: (t) => <Rzad t={t} od={s9 + 0.06} doo={F9 + 0.3} y={YH} kol={start(t, GA9)} /> })
  B.ujecie({ od: F9, doo: s10 + 0.6, sc: jedna(F9, 0.44, () => [hudX(0, 5), YH], HR), poza: p9(ZIEL) })
  zmiana(s9)
  for (let i = 0; i < 4; i++) B.dz('dotyk', GA9 + i * 0.07 + 0.04, 0.5)
  B.dz('lampka', GA9 + 0.36, 1)
  B.dz('druk', DR, 0.45, { dl: s10 - DR })
  B.dz('uderzenie', MOC, 1)

  // ═════ 10. Dalej wszystkie pięć: żółty kadr; na planszy układ na płycie głównej trzyma pięć zapalonych diod; serwis ═════
  const F10 = T(10, 'zawiesza') - 0.02
  const L10 = T(10, 'uszkodzona') - 0.2
  const PL = T(10, 'płyta') - 0.02
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    kl(s10, K.diody, { az: -9, dm: DM * 1.1, cel: DIO }),
    kl(L10 + 0.5, K.diody, { az: -5, dm: DM * 0.98, cel: DIO }),
  ]
  const kd10 = (t: number) => lot(t, k10, { dryf: 0 })
  B.ujecie({ od: s10, doo: L10 + 0.5, sc: piec(s10, 0.5), poza: (d, t) => { const c = kd10(t); stan(d, H, 'wisi', t, { z: 'gotowa', x: k(t, F10, F10 + 0.1) }); pap(d); return { kadr: c, ust: jasne(c) } } })
  B.napis('dalej się zawiesza', T(10, 'dalej') + 0.02, L10 + 0.04)
  B.ujecie({ od: L10, doo: zgl + 0.4, sc: piec(L10, 0.5, zDiod(() => kd10(L10))), poza: pusta })
  B.N.push({
    od: L10 + 0.1,
    doo: zgl + 0.4,
    el: (t) => {
      const we = k(t, L10 + 0.12, L10 + 0.5, OUT)
      const wy = k(t, zgl - 0.06, zgl + 0.3, IN)
      const zl = k(t, PL, PL + 0.14)
      return (
        <SVG>
          <g transform={`translate(0 ${1000 * (1 - we) + 1100 * wy})`}>
            <rect x={400} y={330} width={1120} height={610} rx={48} fill="#FFFFFF" stroke={miesz(TUSZ, CZERW, zl)} strokeWidth={16} />
            {X5.map((_, i) => {
              const x = 960 + (i - 2) * 190
              const u = 960 + (i - 2) * 46
              return (
                <g key={i}>
                  <path d={`M${u} 640V${590 - Math.abs(i - 2) * 24}H${x}V430`} fill="none" stroke={ZOLTE} strokeWidth={14} strokeLinejoin="round" />
                  <circle cx={x} cy={410} r={46} fill={ZOLTE} />
                </g>
              )
            })}
            {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${868 + i * 46} 834V870M800 ${670 + i * 34}H764M1120 ${670 + i * 34}H1156`} stroke={TUSZ} strokeWidth={12} strokeLinecap="round" />)}
            <rect x={806} y={634} width={308} height={206} rx={22} fill={miesz(TUSZ, CZERW, zl)} />
          </g>
        </SVG>
      )
    },
  })
  B.napis('uszkodzona płyta główna', T(10, 'płyta') - 0.04, zgl - 0.06)
  zmiana(s10)
  B.dz('lampka', F10, 0.9)
  zmiana(L10)
  B.dz('uderzenie', PL + 0.04, 0.9)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: K.ekran.cel, reszta: (d) => d.barwiaca({}) })
  return q
}

const OKNA620 = ['tools-plik-zd620', 'strona-sterowniki']
const OKNA621 = ['tools-plik-zd621', 'strona-sterowniki']
export const Zd620dZawieszona = utworzFilm('ZD620d', film, OKNA620)
export const Zd620tZawieszona = utworzFilm('ZD620t', film, OKNA620)
export const Zd621dZawieszona = utworzFilm('ZD621d', film, OKNA621)
export const Zd621tZawieszona = utworzFilm('ZD621t', film, OKNA621)
