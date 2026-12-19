import React from 'react'
import { Easing } from 'remotion'
import { OPASKA_DL, POMARANCZ, WYLOT, ZOLTY, zwis } from '../hc100/model'
import { naEkran, type V3 } from '../hc100/silnik'
import type { Plan } from '../hc100/Zasoby'
import { FONT, STOL, TLO, type Grupa, type Linia, type Ujecie } from '../hc100/wspolne'
import {
  IN, IO, LEWE, LIN, OUT, PAN, P_CEL, P_EL, PLYN, STOL_UST, TOR, V_DRUKU, chip, clamp01, drga, drukuj, impuls, k, kamera, kartaWDrukarce, kasetaNad, koncowka, koncowkaPion, lerp,
  licznik, miga, naStole, obieMigaja, oderwij, opaskaWKasecie, piny, pokrywa, pom, przeswietl, rozruch, samaKaseta, szarpie, trzymanie, tyl, ust, wpada, zgas, zie, type Ctx,
} from './ruchy'

// Siedem usterek = siedem filmów, każdy dla HC100 i dla ZD510-HC. Fakty: HC100 User Guide 61207L-003, ZD510-HC User Guide P1099655-04EN.

export type Dzw = { p: 'klik' | 'wysun' | 'kaseta' | 'pokrywa' | 'szum' | 'oderwij' | 'nozyczki' | 'druk'; t: number; g: number; dl?: number }
export type Def = { U: Ujecie[]; L: Linia[]; D: Dzw[]; nad?: (p: Plan, t: number) => React.ReactNode }

// ── dźwięki
const klik = (t: number, g = 0.5): Dzw => ({ p: 'klik', t, g: g * 3.4, dl: 0.6 })
const wysun = (t: number, g = 0.55): Dzw => ({ p: 'wysun', t, g })
const wpad = (t: number, g = 0.72): Dzw => ({ p: 'kaseta', t, g, dl: 1.1 })
const trzask = (t: number, g = 1.5): Dzw => ({ p: 'pokrywa', t, g })
const szum = (t: number, g = 0.26): Dzw => ({ p: 'szum', t, g, dl: 1 })
const rwij = (t: number, g = 0.85): Dzw => ({ p: 'oderwij', t, g })
const druk = (t0: number, t1: number, g = 0.46): Dzw[] => {
  const o: Dzw[] = []
  // plik silnika ma 2,6 s z krótkim wejściem i wyjściem; kolejne powtórzenie zachodzi na poprzednie
  for (let t = t0; t < t1 - 0.05; t += 2.55) o.push({ p: 'druk', t, g, dl: Math.min(2.6, t1 - t) })
  return [...o, { p: 'pokrywa', t: t1 + 0.02, g: 0.3 }]
}
const dzwKoniec = (c: Ctx, n: number) => druk(c.T(n, 'zgłoś') + 0.1, c.T(n, 'zgłoś') + 0.1 + 12.6 / V_DRUKU)

// ── napisy: [od, 'b' biały albo 'c' ciemny, grupy słów, opcjonalny koniec]; linia znika tuż przed następną
type Wiersz = [number, 'b' | 'c', [Grupa['tx'], number][], number?, Partial<Linia>?]
const napisy = (kon: number, w: Wiersz[], baza: Partial<Linia> = {}): Linia[] =>
  w.map(([od, kol, gr, doo, wlasne], i) => ({
    ...baza,
    // poświata w kolorze tła: niewidoczna na tle, czytelna, gdy za napis wejdzie kaseta
    halo: kol === 'b' ? 'rgba(84,96,108,.9)' : 'rgba(227,233,236,.95)',
    ...wlasne,
    od,
    doo: Math.min(doo ?? 1e9, i < w.length - 1 ? w[i + 1][0] - 0.16 : kon),
    b: kol === 'b' ? (1 as const) : undefined,
    grupy: gr.map(([tx, o]) => ({ tx, od: o })),
  }))
const nazwa = (c: Ctx) => (c.zd ? 'Zebra ZD510-HC' : 'Zebra HC100')

// ── miarka na opasce leżącej na stole: od krawędzi wiodącej do cm
const miarka = (kadr: Parameters<typeof naEkran>[0], lewa: number, cm: number, napis: string, o: { p: number; kryj?: number; kreski?: boolean; txt?: number }) => {
  const A = naEkran(kadr, [-1.27, 0.16, -lewa])
  const B = naEkran(kadr, [1.27, 0.16, -lewa - cm])
  const w = (B[0] - A[0]) * o.p
  const [y1, y2] = [Math.min(A[1], B[1]), Math.max(A[1], B[1])]
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - (o.kryj ?? 0) }}>
      <defs>
        <pattern id="kr" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="9" height="22" fill={POMARANCZ} opacity="0.8" />
        </pattern>
      </defs>
      {o.kreski !== false && <rect x={A[0]} y={y1} width={Math.max(0, w)} height={y2 - y1} fill="url(#kr)" />}
      <g stroke="#fff" strokeWidth={4} strokeLinecap="round">
        <line x1={A[0]} x2={A[0]} y1={y2 + 34} y2={y2 + 74} />
        <line x1={A[0] + w} x2={A[0] + w} y1={y2 + 34} y2={y2 + 74} />
        <line x1={A[0]} x2={A[0] + w} y1={y2 + 54} y2={y2 + 54} />
      </g>
      <text x={A[0] + w / 2} y={y2 + 132} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={50} fill="#fff" opacity={o.txt ?? 1}>
        {napis}
      </text>
    </svg>
  )
}

// ───────────────────────── 1. miga na pomarańczowo ─────────────────────────

const miganie = (c: Ctx): Def => {
  const { T, S, zd } = c
  const STOP = T(1, 'miga') - 0.06
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      drukuj(d, t, 0, STOP, 'dobra', 2.6)
      if (t < STOP) d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      else obieMigaja(d, t, STOP)
      d.g.position.x = 0.05 * drga(t, STOP, 11, 9)
      return {
        kadr: kamera(t, [
          { t: -0.5, az: 62, el: 20, d: 17, cel: [0, 11.3, 14.2], fov: 30, so: 0.22, dy: 0 },
          { t: 0.75, az: 60, el: 21, d: 21, cel: [0, 11.1, 14.6], fov: 30, so: 0.2, dy: 0, e: LIN },
          { t: STOP - 0.1, az: 50, el: 23, d: 68, cel: [0, 8.2, 4.6], so: 0, e: IO },
          { t: S(2), az: 45, el: 25, d: 64, cel: [0, 8.6, 4.4] },
        ]),
        ust: ust(),
      }
    },
  }
  const u2: Ujecie = {
    od: S(2),
    poza: (d, t) => {
      obieMigaja(d, t, STOP)
      return {
        kadr: kamera(t, [
          { t: S(2) - 0.4, az: 34, el: 33, d: 44, cel: [0, 11, 6] },
          { t: S(2) + 0.85, az: 0, el: P_EL + 2, d: 20, cel: [0, PAN.y + 0.4, PAN.z - 0.5], fov: 24, dy: 0.08, e: OUT },
          { t: T(2, 'kłopot') - 0.15, az: -3, el: P_EL + 1, d: 17, cel: [0, PAN.y + 0.45, PAN.z - 0.5], fov: 24, dy: 0.09, e: LIN },
          { t: T(2, 'kłopot') + 0.65, az: -27, el: 32, d: 50, cel: [0, 13, 5], dy: 0.235, e: IO },
          { t: S(3) + 1, az: -26, el: 32, d: 48, cel: [0, 13, 5.2], dy: 0.24, e: LIN },
        ]),
        ust: ust({ klucz: [8, 50, 34] }),
      }
    },
  }
  const WYS = T(3, 'wysuwania') + 0.1
  const WYJ = T(3, 'wyjmij')
  const NOWA = T(3, 'włóż') - 0.1
  const K3 = T(3, 'kasetę', 2) + 0.3
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      d.wcisnij(impuls(t, WYS, 0.34))
      d.ustawKasete(1.1 * k(t, WYS + 0.1, WYS + 0.3, OUT) + 14.6 * k(t, WYJ, WYJ + 0.85, IO), true, 0.001)
      d.kaseta.position.x = -3.2 * k(t, WYJ + 0.35, WYJ + 1.1) - 26 * k(t, NOWA - 0.26, NOWA, IN)
      d.kaseta.rotation.y = -0.1 * k(t, WYJ + 0.4, WYJ + 1.2)
      obieMigaja(d, t, STOP)
      return {
        kadr: kamera(t, [
          { t: S(3), az: -26, el: 32, d: 48, cel: [0, 13, 5.2], dy: 0.24 },
          { t: WYS + 0.1, az: -26, el: 32, d: 47, cel: [0, 13, 5.2], dy: 0.24, e: LIN },
          { t: WYJ + 0.95, az: -62, el: 14, d: 60, cel: [-1, 23.5, 1], e: IO },
          { t: T(3, 'boku') + 0.25, az: -70, el: 9, d: 43, cel: [-2.8, 25.2, 0], e: IO },
          { t: NOWA, az: -68, el: 10, d: 44, cel: [-2.6, 25, 0], e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u3b: Ujecie = {
    od: NOWA,
    poza: (d, t) => {
      wpada(d, t, NOWA, K3)
      if (t > K3 + 0.04) d.lampy(zie(), zgas)
      else obieMigaja(d, t, STOP)
      return {
        kadr: kamera(t, [
          { t: NOWA, az: -50, el: 21, d: 74, cel: [0, 17.5, 1], dy: 0.13 },
          { t: K3 + 0.2, az: -44, el: 25, d: 66, cel: [0, 13, 2], dy: 0.14, e: IO },
          { t: S(4) + 1, az: -38, el: 27, d: 62, cel: [0, 12, 2], dy: 0.14, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const PON = T(4, 'włóż') - 0.14
  const K4 = T(4, 'kasetę') + 0.32
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      samaKaseta(d, [0, 14.2, 0], lerp(-0.2, 0.1, k(t, S(4) - 0.2, PON + 0.6, OUT)), 1)
      return {
        kadr: kamera(t, [
          { t: S(4) - 0.2, az: -86, el: 8, d: 42, cel: [0, 8.2, -0.6] },
          { t: PON + 0.6, az: -70, el: 11, d: 46, cel: [0, 8.2, -0.3], e: OUT },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u4b: Ujecie = {
    od: PON,
    poza: (d, t) => {
      wpada(d, t, PON, K4)
      if (t > K4 + 0.04) d.lampy({ ...zie(), wypel: k(t, K4 + 0.04, K4 + 0.4, OUT) * 1.03 }, zgas)
      else obieMigaja(d, t, STOP)
      return {
        kadr: kamera(t, [
          { t: PON, az: 40, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13 },
          { t: PON + 0.12, az: 39, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K4 + 0.2, az: 30, el: 29, d: 60, cel: [0, 12, 3], dy: 0.15, e: IO },
          { t: S(5) + 0.5, az: 24, el: 32, d: 52, cel: [0, 12.6, 4.4], dy: 0.18, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const WY5 = T(5, 'wyłącz') - 0.14
  const W5 = T(5, 'wyjmij')
  const u5: Ujecie = {
    od: S(5),
    poza: (d, t) => {
      obieMigaja(d, t, S(5) - 0.05)
      return {
        kadr: kamera(t, [
          { t: S(5) - 0.2, az: 5, el: P_EL + 2, d: 24, cel: [0, PAN.y + 0.4, PAN.z - 0.5], fov: 24, dy: 0.05 },
          { t: W5 - 0.12, az: 0, el: P_EL + 2, d: 20, cel: [0, PAN.y + 0.4, PAN.z - 0.5], fov: 24, dy: 0.07, e: LIN },
        ]),
        ust: ust({ klucz: [8, 50, 34] }),
      }
    },
  }
  const u5w: Ujecie = {
    od: W5 - 0.12,
    poza: (d, t) => {
      obieMigaja(d, t, S(5) - 0.05)
      d.wcisnij(impuls(t, W5 - 0.1, 0.3))
      d.ustawKasete(1.1 * k(t, W5, W5 + 0.16, OUT) + 9.5 * k(t, W5 + 0.12, W5 + 0.85, IO))
      return {
        kadr: kamera(t, [
          { t: W5 - 0.12, az: -30, el: 26, d: 66, cel: [0, 16, 3], dy: 0.13 },
          { t: W5 + 0.95, az: -24, el: 24, d: 72, cel: [0, 17, 2], dy: 0.13, e: LIN },
        ]),
        ust: ust({ klucz: [8, 50, 34] }),
      }
    },
  }
  const u5b = tyl(WY5, S(6), { wyl: T(5, 'wyłącz'), odl: T(5, 'odłącz'), kaseta: false })
  const u6 = chip(S(6), S(7))
  const POD = T(8, 'podłącz') - 0.3
  const u7 = piny(S(7), POD, S(8) + 0.1)
  const WL8 = T(8, 'włóż') - 0.14
  const K8 = T(8, 'kasetę') + 0.4
  const u8 = tyl(POD, WL8, { podl: T(8, 'podłącz') + 0.1, wl: T(8, 'włącz') + 0.05, kaseta: false })
  const u8b: Ujecie = {
    od: WL8,
    poza: (d, t) => {
      wpada(d, t, WL8, K8, -22)
      if (t > K8 + 0.04) d.lampy({ ...zie(), wypel: k(t, K8 + 0.04, K8 + 0.35, OUT) * 1.03 }, zgas)
      else obieMigaja(d, t, WL8 - 0.3)
      return {
        kadr: kamera(t, [
          { t: WL8, az: -38, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13 },
          { t: WL8 + 0.12, az: -37, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K8 + 0.2, az: -20, el: 30, d: 58, cel: [0, 12.4, 3.6], dy: 0.16, e: IO },
          { t: S(9) + 0.5, az: -12, el: 34, d: 50, cel: [0, 12.8, 4.8], dy: 0.18, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const DOC = T(9, 'dociśnij')
  const KLI = T(9, 'kliknie') + 0.06
  const PAU = zd ? T(9, 'pauzę') + 0.08 : KLI
  const u9: Ujecie = {
    od: S(9),
    wejscie: { kolor: POMARANCZ },
    poza: (d, t) => {
      const a = 0.1 - 0.035 * k(t, DOC, DOC + 0.35, OUT) - 0.065 * k(t, KLI - 0.14, KLI, IN)
      d.pokrywa.rotation.x = -a
      d.g.position.y = -0.08 * impuls(t, KLI, 0.13)
      if (zd) d.wcisnijPauze(impuls(t, PAU, 0.3))
      if (t > PAU + 0.1) d.lampy({ ...zie(), wypel: k(t, PAU + 0.1, PAU + 0.45, OUT) * 1.03 }, zgas)
      else d.lampy(pom(miga(t, S(9))), zgas)
      return {
        kadr: kamera(t, [
          { t: S(9) - 0.2, az: 0, el: P_EL, d: 18.5, cel: P_CEL, fov: 24, dy: 0.07 },
          { t: T(9, 'sprawdź') - 0.1, az: -5, el: P_EL - 2, d: 20, cel: P_CEL, fov: 24, dy: 0.07, e: LIN },
          { t: DOC - 0.1, az: -58, el: 15, d: 40, cel: [0, 12.6, 7.4], dy: 0.12, e: IO },
          { t: KLI + 0.12, az: -54, el: 16, d: 38, cel: [0, 12.6, 7.4], dy: 0.12, e: LIN },
          { t: PAU + (zd ? -0.05 : 0.7), az: -14, el: 35, d: 45, cel: [0, 13.2, 5.8], dy: 0.2, e: IO },
          { t: S(10) + 0.5, az: -10, el: 35, d: 43, cel: [0, 13.2, 5.8], dy: 0.2, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u10: Ujecie = {
    od: S(10),
    poza: (d, t) => {
      const a = S(10) + 0.05
      const g = k(t, a, a + 0.9, IN)
      d.ustawKasete(24 * g, g < 1)
      przeswietl(d, t, a + 0.2, [['czytnik', T(10, 'zepsuć') - 0.1]], true)
      obieMigaja(d, t, S(10))
      return {
        kadr: kamera(t, [
          { t: S(10) - 0.2, az: 34, el: 26, d: 64, cel: [0, 12, 2] },
          { t: T(10, 'kasety'), az: 46, el: 22, d: 62, cel: [0, 12.6, -1], dy: 0.12, e: OUT },
          { t: T(10, 'zgłoś'), az: 40, el: 20, d: 58, cel: [0, 13.6, -1.5], dy: 0.13, e: LIN },
        ]),
        ust: ust({ cien: 0.34 }),
      }
    },
  }
  return {
    U: [u1, u2, u3, u3b, u4, u4b, u5, u5w, u5b, u6, u7, u8, u8b, u9, u10, koncowka(c, 10)],
    L: napisy(T(10, 'zgłoś') - 0.55, [
      [T(1, 'zebra'), 'c', [[nazwa(c), T(1, 'zebra')], [' miga', T(1, 'miga')], [' i nie drukuje', T(1, 'nie')]]],
      [T(2, 'pierścień'), 'b', [['Miga pierścień', T(2, 'pierścień')], [' i dioda', T(2, 'dioda')]]],
      [T(2, 'kłopot') + 0.5, 'c', [['Kłopot z kasetą', T(2, 'kłopot') + 0.5]]],
      [T(3, 'naciśnij'), 'c', [['Wysuń kasetę', T(3, 'naciśnij')]]],
      [T(3, 'zajrzyj'), 'c', [['Okienko puste?', T(3, 'zajrzyj')], [' Włóż nową', T(3, 'włóż')]]],
      [T(4, 'widzisz'), 'c', [['Widać opaski?', T(4, 'widzisz')]]],
      [T(4, 'włóż'), 'c', [['Włóż kasetę', T(4, 'włóż')], [' jeszcze raz', T(4, 'jeszcze')]]],
      [T(5, 'dalej'), 'b', [['Dalej miga?', T(5, 'dalej')]]],
      [T(5, 'wyjmij') + 0.12, 'c', [['Wyjmij kasetę', T(5, 'wyjmij') + 0.12]]],
      [T(5, 'wyłącz'), 'c', [['Wyłącz', T(5, 'wyłącz')], [' i odłącz zasilacz', T(5, 'odłącz')]]],
      [T(6, 'patyczkiem'), 'c', [['Alkohol izopropylowy', T(6, 'patyczkiem')], [zd ? ' min. 99%' : ' min. 90%', T(6, 'izopropylowym')]]],
      [T(6, 'przetrzyj'), 'c', [['Przetrzyj złoty chip', T(6, 'przetrzyj')]]],
      [T(7, 'złote'), 'b', [['Piny w gnieździe:', T(7, 'złote')], [' tylko góra–dół', T(7, 'tylko')]]],
      [T(8, 'gdy'), 'b', [['Poczekaj,', T(8, 'gdy')], [' aż wyschnie', T(8, 'wyschnie')]]],
      [T(8, 'podłącz'), 'c', [['Podłącz', T(8, 'podłącz')], [' i włącz', T(8, 'włącz')]]],
      [T(8, 'włóż'), 'c', [['Włóż kasetę', T(8, 'włóż')]]],
      [T(9, 'jeśli'), 'b', [['Miga sam pierścień?', T(9, 'jeśli')]]],
      [T(9, 'sprawdź') + 0.3, 'c', [['Dociśnij pokrywę,', T(9, 'sprawdź') + 0.3], [' aż kliknie', T(9, 'aż')]]],
      ...(zd ? ([[T(9, 'naciśnij'), 'c', [['Naciśnij pauzę', T(9, 'naciśnij')]]]] as Wiersz[]) : []),
      [T(10, 'nie'), 'c', [['Nie widzi żadnej kasety?', T(10, 'nie')]]],
      [T(10, 'mógł'), 'c', [['Mógł się zepsuć czytnik', T(10, 'mógł')]]],
    ]),
    D: [
      ...druk(0, STOP),
      klik(WYS + 0.1), wysun(WYS + 0.2), wpad(K3), wpad(K4), klik(W5), wysun(W5 + 0.1), klik(T(5, 'wyłącz') + 0.12, 0.45), wysun(T(5, 'odłącz') + 0.2, 0.5),
      wysun(T(8, 'podłącz') + 0.5, 0.45), klik(T(8, 'włącz') + 0.17, 0.45), wpad(K8), szum(S(9) - 0.06, 0.3), trzask(KLI, 1.5), ...(zd ? [klik(PAU + 0.1)] : []),
      wysun(S(10) + 0.35, 0.4), szum(T(10, 'zepsuć') + 0.05, 0.28), ...dzwKoniec(c, 10),
    ],
  }
}

// ───────────────────────── 2. kaseta nie wychodzi ─────────────────────────

const kasetaStoi = (c: Ctx): Def => {
  const { T, S, zd } = c
  const P1 = 0.28
  const P2 = T(1, 'wyjść') + 0.22
  const P3 = T(1, 'drukarki') + 0.12
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      szarpie(d, t, P1, P2, P3)
      return {
        kadr: kamera(t, [
          { t: -0.3, az: -12, el: 35, d: 45, cel: [0, 13.2, 5.4], dy: 0.2 },
          { t: P2 + 0.1, az: -4, el: 35, d: 42, cel: [0, 13.3, 5.4], dy: 0.21, e: LIN },
          { t: T(1, 'opasek') + 0.2, az: 34, el: 24, d: 72, cel: [0, 9.6, 2], dy: 0.12, e: IO },
          { t: S(2) + 0.5, az: 38, el: 23, d: 69, cel: [0, 9.6, 2], dy: 0.12, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const u2 = tyl(S(2), T(2, 'gdy') - 0.25, { wyl: T(2, 'wyłącz') + 0.1, wl: T(2, 'włącz') + 0.1 })
  const ZIE = T(2, 'zielono') - 0.05
  const P4 = T(2, 'wysuwania') + 0.12
  const u2b: Ujecie = {
    od: T(2, 'gdy') - 0.25,
    poza: (d, t) => {
      szarpie(d, t, P4, T(2, 'raz') + 0.1)
      rozruch(d, t - (ZIE - 0.74))
      return {
        kadr: kamera(t, [
          { t: T(2, 'gdy') - 0.25, az: -16, el: 33, d: 50, cel: [0, 13, 5], dy: 0.19 },
          { t: ZIE + 0.5, az: 0, el: 35, d: 43, cel: [0, 13.2, 5.6], dy: 0.21, e: OUT },
          { t: P4 + 0.1, az: 8, el: 34, d: 45, cel: [0, 13.2, 5.4], dy: 0.2, e: IO },
          { t: S(3) + 0.3, az: 10, el: 33, d: 46, cel: [0, 13.2, 5.4], dy: 0.2, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const WCI = T(3, 'przytrzymaj') + 0.12
  const PUS = T(3, 'puść') + 0.12
  const PEL = zd ? PUS - 0.12 : T(3, 'migać') - 0.05
  const u3 = trzymanie(S(3), WCI, PEL, PUS, !zd, [{ t: PUS + (zd ? 1.1 : 0.75), az: 20, el: 33, d: 46, cel: [0, 13.4, 5], dy: 0.2, e: IO }])
  const POK = T(4, 'pokrywę') + 0.1
  const PRZ = T(4, 'przyciski') + 0.1
  const UWO = T(4, 'uwolnij')
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      d.lampy(pom(miga(t, S(4))), zgas)
      pokrywa(d, t, k(t, PRZ, PRZ + 0.14) - k(t, POK + 0.12, POK + 0.3), POK)
      d.ustawKasete(1.6 + 0.9 * k(t, UWO + 0.1, UWO + 0.6, IO))
      const u = k(t, UWO, UWO + 0.6, IO)
      const o = k(t, POK - 0.05, POK + 0.1)
      if (o > 0)
        d.opaska.ustaw(
          lerp(7.4, 9.5, u),
          (q) => {
            const z = 6.0 + q + 3.5 * u
            const gr = 11.72 + 0.28 * Math.sin(q * 0.9) * (1 - u) + 4.2 * u * Math.sin(Math.min(1, q / 8) * Math.PI * 0.55) + 0.5 * u
            return [z, gr - 0.05 * Math.max(0, q - 5) ** 2]
          },
          0,
          'dobra'
        )
      return {
        kadr: kamera(t, [
          { t: S(4), az: 22, el: 34, d: 50, cel: [0, 13.4, 5], dy: 0.17 },
          { t: PRZ, az: 66, el: 14, d: 44, cel: [2, 12.4, 6.5], dy: 0.12, e: IO },
          { t: POK - 0.2, az: 64, el: 15, d: 42, cel: [2, 12.4, 6.6], dy: 0.12, e: LIN },
          { t: POK + 0.5, az: 36, el: 29, d: 52, cel: [0, 12.8, 6.4], dy: 0.17, e: IO },
          { t: S(5) + 0.5, az: 28, el: 32, d: 49, cel: [0, 12.8, 6.8], dy: 0.18, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const TNIJ = T(5, 'równo') + 0.06
  const u5: Ujecie = {
    od: S(5),
    poza: (d, t) => {
      kasetaNad(d, 17, 0, 30)
      opaskaWKasecie(d, t, { tnij: TNIJ, noz: T(5, 'kawałek') })
      return {
        kadr: kamera(t, [
          { t: S(5), az: -50, el: 16, d: 46, cel: [0, 26.6, 4.2] },
          { t: TNIJ - 0.14, az: -26, el: 18, d: 40, cel: [-1.6, 27.2, 5.2], dy: 0.14, e: IO },
          { t: T(5, 'nigdy') - 0.1, az: -26, el: 18, d: 39, cel: [-1.4, 27.2, 5], dy: 0.14, e: LIN },
          { t: T(5, 'wyciągaj') + 0.2, az: -40, el: 12, d: 27, cel: [0, 28.4, 3.2], dy: 0.12, e: OUT },
          { t: S(6) + 0.5, az: -42, el: 12, d: 26, cel: [0, 28.4, 3.2], dy: 0.12, e: LIN },
        ]),
        ust: ust({ klucz: LEWE, podloga: false }),
      }
    },
  }
  const WY6 = T(6, 'wyłącz') - 0.14
  const P6 = T(6, 'nie') + 0.02
  const u6: Ujecie = {
    od: S(6),
    poza: (d, t) => {
      szarpie(d, t, P6, T(6, 'wychodzi') + 0.28)
      return {
        kadr: kamera(t, [
          { t: S(6), az: 30, el: 30, d: 58, cel: [0, 12, 4], dy: 0.16 },
          { t: WY6 + 0.5, az: 14, el: 35, d: 44, cel: [0, 13.2, 5.4], dy: 0.18, e: OUT },
        ]),
        ust: ust(),
      }
    },
  }
  const ODW = T(6, 'odwróć') - 0.06
  const u6b = tyl(WY6, T(6, 'i') - 0.02, { wyl: T(6, 'wyłącz'), odl: T(6, 'odłącz') })
  const u6c: Ujecie = {
    od: T(6, 'i') - 0.02,
    poza: (d, t) => {
      d.lampy(zie(0), zgas)
      d.odwroc(k(t, ODW, ODW + 0.95, IO))
      return {
        kadr: kamera(t, [
          { t: T(6, 'i') - 0.02, az: 26, el: 20, d: 84, cel: [0, 9, 0] },
          { t: ODW + 0.95, az: 34, el: 30, d: 80, cel: [0, 10, 1], e: IO },
          { t: S(7) + 0.3, az: 34, el: 36, d: 66, cel: [0, 12.4, 2], e: IN },
        ]),
        ust: ust(),
      }
    },
  }
  const WKL = T(7, 'popchnij') - 0.05
  const PCH = T(7, 'stronę') - 0.1
  const PCH2 = T(7, 'tyłu') + 0.12
  const ZWO = T(7, 'zwolni') - 0.02
  const u7: Ujecie = {
    od: S(7),
    poza: (d, t) => {
      d.lampy(zie(0), zgas)
      d.odwroc(1)
      const we = k(t, WKL, WKL + 0.65, IO)
      const p = k(t, PCH, PCH2, IO)
      if (we > 0) {
        d.srubokret.visible = true
        d.srubokret.rotation.set(Math.PI - 0.1 - 0.16 * p, 0, 0)
        d.srubokret.position.set(0, lerp(-15, 1.0, we), 7.15 - 0.5 * p)
      }
      const s = d.wSwiecie(0, 0.18, 6.6)
      const b = d.wSwiecie(0, -5, 4)
      return {
        kadr: kamera(t, [
          { t: S(7) - 0.1, az: 36, el: 46, d: 44, cel: [s[0], s[1], s[2] - 3], dy: 0.06 },
          { t: T(7, 'zatrzask'), az: 30, el: 50, d: 18.5, cel: s, dy: 0.06, so: 0.08, e: OUT },
          { t: WKL + 0.1, az: 29, el: 50, d: 17.8, cel: s, dy: 0.06, so: 0.08, e: LIN },
          { t: PCH, az: 40, el: 36, d: 38, cel: b, dy: 0.1, e: IO },
          { t: PCH2 + 0.5, az: 44, el: 35, d: 34, cel: [b[0], b[1] - 1.5, b[2]], dy: 0.1, e: LIN },
        ]),
        ust: ust({ klucz: [14, 50, 30] }),
      }
    },
  }
  const u7b: Ujecie = {
    od: T(7, 'a') - 0.1,
    poza: (d, t) => {
      d.lampy(zie(0), zgas)
      d.ustawKasete(1.3 * k(t, ZWO, ZWO + 0.16, OUT) + 11 * k(t, ZWO + 0.25, ZWO + 1.0, IO))
      return {
        kadr: kamera(t, [
          { t: T(7, 'a') - 0.1, az: 34, el: 28, d: 62, cel: [0, 12.4, 2.4], dy: 0.12 },
          { t: ZWO + 1, az: 28, el: 24, d: 72, cel: [0, 15.2, 1.6], dy: 0.1, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const K8 = T(8, 'znowu') + 0.1
  const P8 = T(8, 'nową') + 0.1
  const RTG = T(8, 'wtedy') - 0.12
  const u8: Ujecie = {
    od: S(8),
    poza: (d, t) => {
      if (t < K8 + 0.16) wpada(d, t, S(8) - 0.05, K8)
      else szarpie(d, t, P8, T(8, 'kasetą') + 0.2)
      if (t > K8) d.lampy(pom(miga(t, K8)), zgas)
      return {
        kadr: kamera(t, [
          { t: S(8), az: 42, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13 },
          { t: S(8) + 0.1, az: 41, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K8 + 0.3, az: 30, el: 30, d: 58, cel: [0, 12.2, 3.6], dy: 0.16, e: IO },
          { t: RTG, az: 24, el: 32, d: 52, cel: [0, 12.6, 4.6], dy: 0.18, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const u8b: Ujecie = {
    od: RTG,
    poza: (d, t) => {
      przeswietl(d, t, RTG - 0.6, [['walek', T(8, 'jest')], ['glowica', T(8, 'potrzebny')]])
      d.lampy(pom(miga(t, K8)), zgas)
      return {
        kadr: kamera(t, [
          { t: RTG, az: 46, el: 22, d: 66, cel: [0, 11.5, 2] },
          { t: T(8, 'zgłoś'), az: 38, el: 20, d: 60, cel: [0, 13.6, 4], dy: 0.12, e: LIN },
        ]),
        ust: ust({ cien: 0.34 }),
      }
    },
  }
  const strzalka = (p: Plan, t: number) => {
    if (t < PCH - 0.35 || t > T(7, 'a') - 0.1) return null
    const kadr = u7.poza(p.d, t).kadr
    const a = naEkran(kadr, p.d.wSwiecie(-2.3, 0.15, 7.4))
    const b = naEkran(kadr, p.d.wSwiecie(-2.3, 0.25, 3.4))
    const x = k(t, PCH - 0.25, PCH + 0.25, OUT)
    const q = [lerp(a[0], b[0], x), lerp(a[1], b[1], x)]
    const kat = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
    return (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={a[0]} y1={a[1]} x2={q[0]} y2={q[1]} stroke={POMARANCZ} strokeWidth={14} strokeLinecap="round" />
        <path d="M 30 0 L -22 -28 L -22 28 Z" fill={POMARANCZ} transform={`translate(${q[0]} ${q[1]}) rotate(${kat})`} />
      </svg>
    )
  }
  return {
    U: [u1, u2, u2b, u3, u4, u5, u6, u6b, u6c, u7, u7b, u8, u8b, koncowka(c, 8)],
    nad: strzalka,
    L: napisy(T(8, 'zgłoś') - 0.55, [
      [T(1, 'kaseta'), 'c', [['Kaseta nie chce wyjść?', T(1, 'kaseta')]], T(1, 'drukarki') - 0.1],
      [T(1, 'zebra'), 'c', [[nazwa(c), T(1, 'zebra')]]],
      [T(2, 'wyłącz'), 'c', [['Wyłącz', T(2, 'wyłącz')], [' i włącz', T(2, 'włącz')]]],
      [T(2, 'zaświeci'), 'c', [['Zielone światło?', T(2, 'zaświeci')]]],
      [T(2, 'naciśnij'), 'c', [['Naciśnij', T(2, 'naciśnij')], [' jeszcze raz', T(2, 'jeszcze')]]],
      [T(3, 'nadal'), 'b', [['Nadal siedzi?', T(3, 'nadal')]]],
      [T(3, 'przytrzymaj'), 'b', [[(t) => `Przytrzymaj: ${licznik(t, WCI, PEL - 0.4, 6)} s`, T(3, 'przytrzymaj')]]],
      ...((zd
        ? [
            [T(3, 'puść'), 'b', [['Puść', T(3, 'puść')]], PUS + 0.4],
            [T(3, 'wypchnie'), 'c', [['Kaseta wyskoczy', T(3, 'wypchnie')]]],
          ]
        : [[T(3, 'migać'), 'b', [['Miga na żółto?', T(3, 'migać')], [' Puść', T(3, 'puść')]], PUS + 0.4]]) as Wiersz[]),
      [T(4, 'opaska'), 'c', [['Opaska została w środku?', T(4, 'opaska')]]],
      [T(4, 'naciśnij'), 'c', [['Przyciski po obu stronach', T(4, 'naciśnij')]]],
      [T(4, 'otwórz'), 'c', [['Otwórz pokrywę', T(4, 'otwórz')], [' i uwolnij opaskę', T(4, 'uwolnij')]]],
      [T(5, 'wystający'), 'c', [['Obetnij równo z kasetą', T(5, 'wystający')]]],
      [T(5, 'nigdy'), 'c', [['Nigdy nie wyciągaj', T(5, 'nigdy')]]],
      [T(6, 'kaseta'), 'c', [['Dalej nie wychodzi?', T(6, 'kaseta')]]],
      [T(6, 'wyłącz'), 'c', [['Wyłącz', T(6, 'wyłącz')], [' i odłącz zasilacz', T(6, 'odłącz')]]],
      [T(6, 'odwróć'), 'c', [['Odwróć drukarkę', T(6, 'odwróć')]]],
      [T(7, 'środkowej'), 'c', [['Środkowa szczelina:', T(7, 'środkowej')], [' tu jest zatrzask', T(7, 'zatrzask')]]],
      [T(7, 'popchnij'), 'c', [['Popchnij śrubokrętem', T(7, 'popchnij')], [' w stronę tyłu', T(7, 'stronę')]], undefined, { x: 1270 }],
      [T(7, 'kaseta'), 'c', [['Kaseta wolna', T(7, 'kaseta')]]],
      [T(8, 'zacina'), 'c', [['Zacina się', T(8, 'zacina')], [' nawet nowa kaseta?', T(8, 'nawet')]]],
      [T(8, 'wtedy'), 'c', [['Tu potrzebny jest serwis', T(8, 'wtedy')]]],
    ]),
    D: [
      klik(P1 + 0.1), klik(P2 + 0.1), klik(P3 + 0.1, 0.35), klik(T(2, 'wyłącz') + 0.22, 0.45), klik(T(2, 'włącz') + 0.22, 0.45), klik(P4 + 0.1), klik(T(2, 'raz') + 0.2, 0.4),
      klik(WCI, 0.6), klik(PUS + 0.05, 0.45), wysun(PUS + 0.22, 0.6), klik(PRZ + 0.08, 0.5), trzask(POK + 0.04), { p: 'nozyczki', t: TNIJ, g: 0.95 },
      klik(P6 + 0.1), klik(T(6, 'wychodzi') + 0.38, 0.4), klik(T(6, 'wyłącz') + 0.12, 0.45), wysun(T(6, 'odłącz') + 0.2, 0.45), szum(ODW + 0.45, 0.3), wpad(ODW + 0.93, 0.4),
      klik(WKL + 0.6, 0.35), trzask(PCH2 - 0.05, 0.9), wysun(ZWO + 0.08, 0.7), wpad(K8), klik(P8 + 0.1), klik(T(8, 'kasetą') + 0.3, 0.4), szum(T(8, 'potrzebny') + 0.1), ...dzwKoniec(c, 8),
    ],
  }
}

// ───────────────────────── 3. opaska wystaje z kasety ─────────────────────────

const wystaje = (c: Ctx): Def => {
  const { T, S, zd } = c
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      kasetaNad(d, 17)
      opaskaWKasecie(d, t, { dl: 7.4 * k(t, -0.1, 0.75, OUT) })
      d.lampy(zie(), zgas)
      return {
        kadr: kamera(t, [
          { t: -0.2, az: -46, el: 12, d: 25, cel: [0, 28.4, 5.6], so: 0.08, dy: 0.06 },
          { t: 0.75, az: -44, el: 13, d: 28, cel: [0, 28.2, 5.6], so: 0.06, dy: 0.06, e: LIN },
          { t: T(1, 'zebra') + 0.65, az: -38, el: 15, d: 106, cel: [0, 16.6, 1.5], dy: 0.08, e: IO },
          { t: S(2) + 0.4, az: -34, el: 16, d: 102, cel: [0, 16.8, 1.5], dy: 0.08, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const CIA = T(2, 'ciągnij')
  const USZ = T(2, 'uszkodzić')
  const u2: Ujecie = {
    od: S(2),
    poza: (d, t) => {
      const sz = 0.55 * impuls(t, CIA - 0.05, 0.28) + 0.75 * impuls(t, CIA + 0.28, 0.3) + 0.8 * impuls(t, USZ, 0.3)
      kasetaNad(d, 17, sz, 30)
      opaskaWKasecie(d, t, { szar: sz })
      return {
        kadr: kamera(t, [
          { t: S(2), az: -50, el: 16, d: 52, cel: [0, 26.4, 3.6] },
          { t: CIA - 0.1, az: -54, el: 14, d: 45, cel: [0, 26.6, 4.2], e: OUT },
          { t: S(3) + 0.4, az: -58, el: 13, d: 41, cel: [0, 26.8, 4.4], e: LIN },
        ]),
        ust: ust({ klucz: LEWE, podloga: false }),
      }
    },
  }
  const WEZ = T(3, 'weź') - 0.16
  const TNIJ = T(3, 'równo') + 0.06
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      kasetaNad(d, 17 - 9.5 * k(t, S(3) - 0.2, T(3, 'wkładaj') + 0.45, IO) + 3 * k(t, WEZ - 0.7, WEZ + 0.1, IO))
      d.kaseta.position.x = 0.75 * Math.sin((t - T(3, 'takim') + 0.1) * 17) * k(t, T(3, 'takim') - 0.1, T(3, 'takim')) * (1 - k(t, T(3, 'takim') + 0.62, T(3, 'takim') + 0.95))
      opaskaWKasecie(d, t)
      return {
        kadr: kamera(t, [
          { t: S(3), az: -52, el: 17, d: 88, cel: [0, 17, 2] },
          { t: T(3, 'takim'), az: -48, el: 19, d: 74, cel: [0, 16, 3], e: OUT },
          { t: WEZ + 0.2, az: -46, el: 19, d: 70, cel: [0, 16.4, 3.2], e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u3b: Ujecie = {
    od: WEZ,
    poza: (d, t) => {
      kasetaNad(d, 17, 0, 30)
      opaskaWKasecie(d, t, { tnij: TNIJ, noz: T(3, 'nożyczki') - 0.1 })
      return {
        kadr: kamera(t, [
          { t: WEZ, az: -44, el: 15, d: 46, cel: [0, 26.6, 4.4], dy: 0.13 },
          { t: TNIJ - 0.14, az: -24, el: 18, d: 40, cel: [-1.6, 27.2, 5.2], dy: 0.14, e: IO },
          { t: S(4) + 0.4, az: -30, el: 14, d: 35, cel: [-0.4, 27.4, 3.8], dy: 0.17, e: IO },
        ]),
        ust: ust({ klucz: LEWE, podloga: false }),
      }
    },
  }
  const K4 = T(4, 'kasetę') + 0.34
  const RES = zd ? 1e9 : T(4, 'wysunie') - 0.1
  const ODE = zd ? 1e9 : T(4, 'oderwij') + 0.2
  const DRU = zd ? T(4, 'drukować') : T(4, 'drukuj') + 0.05
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      wpada(d, t, S(4) + 0.1, K4, -22)
      if (t < K4) d.lampy(pom(miga(t, S(4))), pom(miga(t, S(4))))
      else d.lampy({ ...zie(), wypel: k(t, K4, K4 + 0.35, OUT) * 1.03, wir: (t > RES && t < RES + 0.9) || t > DRU ? t * 1.25 : undefined }, zgas)
      if (t > DRU) drukuj(d, t, DRU, S(5) + 1)
      else if (t > RES) {
        if (t < RES + 0.8) drukuj(d, t, RES, RES + 0.8, 'pusta')
        else oderwij(d, t, ODE, V_DRUKU * 0.8, 'pusta')
      }
      return {
        kadr: kamera(t, [
          { t: S(4), az: 38, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13 },
          { t: S(4) + 0.22, az: 37.6, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K4 + 0.15, az: 34, el: 26, d: 62, cel: [0, 11.6, 3.6], dy: 0.13, e: IO },
          zd ? { t: T(4, 'zielone') + 0.1, az: 14, el: 34, d: 47, cel: [0, 13, 5.6], dy: 0.2, e: IO } : { t: RES + 0.5, az: 46, el: 22, d: 50, cel: [0, 11, 8], dy: 0.12, e: IO },
          { t: DRU + 0.3, az: 48, el: 22, d: 60, cel: [0, 9.6, 7], dy: 0.12, e: IO },
          { t: S(5) + 0.4, az: 48, el: 22, d: 62, cel: [0, 9.4, 7], dy: 0.12, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const WCI = T(5, 'przytrzymasz') + 0.12
  const PEL = T(5, 'sekund') + 0.2
  const NAC = T(5, 'naciśnij') - 0.16
  const u5 = trzymanie(S(5), WCI, PEL, 1e6, !zd)
  const KRO = T(5, 'krótko') + 0.1
  const COF = T(5, 'cofnie') - 0.12
  const u5b: Ujecie = {
    od: NAC,
    poza: (d, t) => {
      d.wcisnij(impuls(t, KRO, 0.28))
      const dl = 3.4 * (1 - k(t, COF, COF + 0.5, IO))
      if (dl > 0.03) d.opaska.ustaw(dl, zwis(WYLOT.z, WYLOT.y, 0.04), 0, 'pusta')
      d.lampy({ ...zie(), wir: t > KRO + 0.25 && t < COF + 0.6 ? t * 1.25 : undefined }, zgas)
      d.ustawKasete(1.2 * k(t, COF + 0.62, COF + 0.8, OUT) + 6.5 * k(t, COF + 0.75, COF + 1.5, IO))
      return {
        kadr: kamera(t, [
          { t: NAC, az: 20, el: 32, d: 50, cel: [0, 12.6, 6.4], dy: 0.18 },
          { t: KRO + 0.1, az: 26, el: 30, d: 45, cel: [0, 12.4, 7.2], dy: 0.18, e: OUT },
          { t: COF + 0.5, az: 36, el: 26, d: 45, cel: [0, 12.0, 7.6], dy: 0.17, e: IO },
          { t: S(6), az: 34, el: 26, d: 60, cel: [0, 13.2, 4], dy: 0.12, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const WY6 = S(6) + 0.2
  const NO6 = T(6, 'włóż') - 0.12
  const K6 = T(6, 'kasetę') + 0.3
  const u6: Ujecie = {
    od: S(6),
    poza: (d, t) => {
      if (t < NO6) {
        d.ustawKasete(1.1 * k(t, WY6, WY6 + 0.18, OUT) + 14 * k(t, WY6 + 0.15, WY6 + 0.95, IO))
        d.kaseta.position.x = -30 * k(t, NO6 - 0.5, NO6, IN)
      } else wpada(d, t, NO6, K6)
      if (t > K6) d.lampy(zie(), zgas)
      else d.lampy(pom(miga(t, S(6))), zgas)
      return {
        kadr: kamera(t, [
          { t: S(6), az: -32, el: 25, d: 76, cel: [0, 16.5, 2], dy: 0.13 },
          { t: NO6 - 0.4, az: -42, el: 20, d: 82, cel: [0, 18.4, 1.4], dy: 0.14, e: IO },
          { t: NO6 + 0.1, az: -41, el: 20, d: 81, cel: [0, 18.2, 1.4], dy: 0.14, e: LIN },
          { t: K6 + 0.3, az: -32, el: 26, d: 66, cel: [0, 12.6, 2.6], dy: 0.14, e: IO },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u7: Ujecie = {
    od: S(7),
    poza: (d, t) => {
      przeswietl(d, t, S(7) - 0.6, [['czujnik', T(7, 'czujnik') - 0.3]])
      d.lampy(pom(miga(t, S(7))), zgas)
      return {
        kadr: kamera(t, [
          { t: S(7) - 0.2, az: 44, el: 26, d: 62, cel: [0, 11.6, 3] },
          { t: T(7, 'czujnik'), az: 34, el: 30, d: 46, cel: [0, 14, 5], dy: 0.15, e: IO },
          { t: T(7, 'zgłoś'), az: 30, el: 31, d: 40, cel: [0, 16, 5], dy: 0.15, e: LIN },
        ]),
        ust: ust({ cien: 0.34 }),
      }
    },
  }
  return {
    U: [u1, u2, u3, u3b, u4, u5, u5b, u6, u7, koncowka(c, 7)],
    L: napisy(T(7, 'zgłoś') - 0.55, [
      [T(1, 'zebra'), 'c', [[`${nazwa(c)}:`, T(1, 'zebra')], [' opaska wystaje z kasety', T(1, 'wystaje')]]],
      [T(2, 'nie'), 'c', [['Nie ciągnij,', T(2, 'nie')], [' uszkodzisz kasetę', T(2, 'uszkodzić')]]],
      [T(3, 'wkładaj'), 'c', [['Tak nie wkładaj', T(3, 'wkładaj')]]],
      [T(3, 'nożyczki'), 'c', [['Obetnij równo', T(3, 'nożyczki')], [' z krawędzią', T(3, 'krawędzią')]]],
      [T(4, 'włóż'), 'c', [['Włóż kasetę', T(4, 'włóż')]]],
      ...((zd
        ? [[T(4, 'zielone'), 'c', [['Zielone światło?', T(4, 'zielone')], [' Drukuj dalej', T(4, 'drukować')]]]]
        : [
            [T(4, 'wysunie') - 0.1, 'c', [['Wysunie resztkę', T(4, 'wysunie') - 0.1]]],
            [T(4, 'oderwij'), 'c', [['Oderwij ją', T(4, 'oderwij')], [' i drukuj dalej', T(4, 'drukuj')]]],
          ]) as Wiersz[]),
      [T(5, 'skąd'), 'b', [['Skąd taki kawałek?', T(5, 'skąd')]]],
      [T(5, 'przytrzymasz'), 'b', [[(t) => `Przytrzymany przycisk: ${licznik(t, WCI, PEL - 0.4, 6)} s`, T(5, 'przytrzymasz')]]],
      [T(5, 'naciśnij'), 'c', [['Naciśnij krótko,', T(5, 'naciśnij')], [' opaska się cofnie', T(5, 'cofnie')]]],
      [T(6, 'opaska'), 'c', [['Dalej się zacina?', T(6, 'opaska')], [' Włóż inną kasetę', T(6, 'włóż')]]],
      [T(7, 'zacina'), 'c', [['Zacina się każda?', T(7, 'zacina')]]],
      [T(7, 'wtedy'), 'c', [['Do sprawdzenia:', T(7, 'wtedy')], [' czujnik opasek', T(7, 'czujnik')]]],
    ]),
    D: [
      szum(0.3, 0.22), wysun(CIA + 0.1, 0.4), wysun(CIA + 0.42, 0.5), trzask(USZ + 0.15, 0.7), { p: 'nozyczki', t: TNIJ, g: 0.95 }, wpad(K4),
      ...(zd ? [] : [...druk(RES, RES + 0.8, 0.36), rwij(ODE + 0.07)]), ...druk(DRU, S(5) - 0.05, 0.4).slice(0, -1),
      klik(WCI, 0.6), klik(KRO + 0.1), ...druk(COF, COF + 0.5, 0.36), wysun(COF + 0.68), wysun(WY6 + 0.06, 0.5), wpad(K6), szum(T(7, 'czujnik') - 0.1, 0.28), ...dzwKoniec(c, 7),
    ],
  }
}

// ───────────────────────── 4. blady wydruk ─────────────────────────

const ZGORY = { az: 90, el: 74 }
const blady = (c: Ctx): Def => {
  const { T, S, zd } = c
  const CI1 = T(1, 'wychodzą') - 0.12
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      drukuj(d, t, -0.6, CI1 + 0.6, 'blada', 2.4)
      d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      return {
        kadr: kamera(t, [
          { t: -0.2, az: -58, el: 30, d: 22, cel: [0, 11.2, 14.6], fov: 30, so: 0.16, dy: 0 },
          { t: CI1 + 0.3, az: -42, el: 26, d: 50, cel: [0, 9.6, 9.5], so: 0, dy: 0.1, e: IO },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u1b: Ujecie = {
    od: CI1,
    poza: (d, t) => {
      naStole(d, lerp(-3.2, -8.4, k(t, CI1 - 0.2, S(2) + 0.2, OUT)), 'blada')
      return {
        kadr: kamera(t, [
          { ...ZGORY, t: CI1, d: 25, cel: [0, 0, 0], dy: 0.06 },
          { ...ZGORY, t: T(1, 'białymi'), el: 72, d: 21, cel: [0, 0, 0], dy: 0.06, e: OUT },
          { ...ZGORY, t: S(2) + 0.2, el: 66, d: 14.5, cel: [0, 0, 1.2], dy: 0.05, so: 0.05, e: IO },
        ]),
        ust: STOL_UST,
      }
    },
  }
  const KAD = T(2, 'potrzebujesz') - 0.16
  const u2: Ujecie = {
    od: S(2),
    poza: (d, t) => {
      przeswietl(d, t, S(2) - 0.6, [['glowica', T(2, 'wyczyść') - 0.1]])
      return {
        kadr: kamera(t, [
          { t: S(2) - 0.2, az: 24, el: 25, d: 66, cel: [0, 11.6, 3] },
          { t: KAD + 0.3, az: 34, el: 22, d: 50, cel: [0, 14.2, 5], dy: 0.13, e: OUT },
        ]),
        ust: ust({ cien: 0.34 }),
      }
    },
  }
  const u2b: Ujecie = {
    od: KAD,
    poza: (d, t) => {
      d.tylko(d.karta)
      const x = k(t, KAD - 0.1, KAD + 0.7, OUT)
      d.karta.position.set(0, 0.12, lerp(-26, 0, x))
      d.karta.rotation.set(-Math.PI / 2, 0, lerp(0.5, 0.06, k(t, KAD - 0.1, S(3), OUT)))
      return { kadr: kamera(t, [{ t: KAD, az: 74, el: 62, d: 38, cel: [0, 0, 0], dy: 0.07 }, { t: S(3) + 0.3, az: 66, el: 52, d: 32, cel: [0, 0, 0], dy: 0.07, e: OUT }]), ust: STOL_UST }
    },
  }
  const WYK = T(3, 'wyjmij')
  const WYL = T(3, 'wyłącz') + 0.1
  const PRZ = T(3, 'przyciski') + 0.1
  const POK = T(3, 'odskoczy') + 0.08
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      pokrywa(d, t, k(t, PRZ, PRZ + 0.14) - k(t, POK + 0.12, POK + 0.3), POK)
      const wyj = k(t, WYK + 0.02, WYK + 0.75, IN)
      d.ustawKasete(13 * k(t, WYK + 0.02, WYK + 0.45, OUT) + 6 * wyj, t < WYK + 0.76)
      d.kaseta.position.x = 44 * wyj
      d.lampy(zie(1 - k(t, WYL + 0.1, WYL + 0.22)), zgas)
      return {
        kadr: kamera(t, [
          { t: S(3), az: 20, el: 28, d: 66, cel: [0, 13, 3], dy: 0.12 },
          { t: WYL, az: 12, el: 35, d: 48, cel: [0, 13, 5.4], dy: 0.18, e: IO },
          { t: PRZ, az: 64, el: 15, d: 44, cel: [2, 12.4, 6.5], dy: 0.12, e: IO },
          { t: POK - 0.2, az: 62, el: 16, d: 42, cel: [2, 12.4, 6.6], dy: 0.12, e: LIN },
          { t: POK + 0.5, az: 42, el: 26, d: 58, cel: [0, 13, 5], dy: 0.13, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const KAR = T(4, 'wsuń') - 0.05
  const AZ = T(4, 'aż') - 0.1
  const DOS = T(4, 'przodu') + 0.12
  const ZAM = T(4, 'zamknij') + 0.5
  const we = (t: number) => 0.8 * k(t, KAR, AZ + 0.1, IO) + 0.2 * k(t, AZ, DOS, OUT)
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      pokrywa(d, t, 0, -9, ZAM)
      d.ustawKasete(0, false)
      d.lampy(zie(0), zgas)
      kartaWDrukarce(d, we(t), 0)
      return {
        kadr: kamera(t, [
          { t: S(4), az: 152, el: 30, d: 74, cel: [0, 14, 0], dy: 0.1 },
          { t: AZ + 0.2, az: 132, el: 38, d: 58, cel: [0, 14.6, 1.5], dy: 0.11, e: IO },
        ]),
        ust: ust({ klucz: [22, 48, -20] }),
      }
    },
  }
  const u4b: Ujecie = {
    od: AZ,
    poza: (d, t) => {
      pokrywa(d, t, 0, -9, ZAM)
      d.ustawKasete(0, false)
      d.lampy(zie(0), zgas)
      kartaWDrukarce(d, we(t), 0)
      return {
        kadr: kamera(t, [
          { t: AZ, az: 36, el: 20, d: 62, cel: [0, 12.4, 6], dy: 0.22 },
          { t: DOS, az: 32, el: 20, d: 52, cel: [0, 12.2, 7.4], dy: 0.25, e: OUT },
          { t: ZAM, az: 26, el: 28, d: 52, cel: [0, 12.8, 5.6], dy: 0.2, e: IO },
          { t: S(5) + 0.3, az: 20, el: 32, d: 47, cel: [0, 13, 5.6], dy: 0.2, e: OUT },
        ]),
        ust: ust(),
      }
    },
  }
  const TRZ = T(5, 'przycisk')
  const WLA = T(5, 'włącz') + 0.12
  const RUS = T(5, 'ruszy') - 0.02
  const STA = T(6, 'stanie') + 0.1
  const ru = (t: number) => 2.9 * Math.max(0, Math.min(t, STA) - RUS)
  const u5: Ujecie = {
    od: S(5),
    poza: (d, t) => {
      d.ustawKasete(0, false)
      d.wcisnij(k(t, TRZ + 0.05, TRZ + 0.2) - k(t, RUS + 0.12, RUS + 0.27))
      if (t < WLA) d.lampy(zie(0), zgas)
      else if (t < RUS) d.lampy({ kolor: t < WLA + 0.35 ? ZOLTY : POMARANCZ, moc: 1 }, zgas)
      else d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      kartaWDrukarce(d, 1, ru(t))
      return {
        kadr: kamera(t, [
          { t: S(5), az: 18, el: 33, d: 48, cel: [0, 13, 5.6], dy: 0.2 },
          { t: TRZ + 0.3, az: 8, el: 36, d: 42, cel: [0, 13.2, 6], dy: 0.235, e: IO },
          { t: RUS - 0.1, az: 15, el: 34, d: 40, cel: [0, 13, 6.4], dy: 0.235, e: LIN },
          { t: S(6) + 0.4, az: 32, el: 26, d: 46, cel: [0, 12, 7.6], dy: 0.17, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const GDY = T(6, 'gdy') - 0.12
  const u6: Ujecie = {
    od: S(6) + 0.1,
    poza: (d, t) => {
      d.ustawKasete(0, false)
      d.przezrocz(0.13)
      d.pokrywa.rotation.x = -0.42
      d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      kartaWDrukarce(d, 1, ru(t))
      return {
        kadr: kamera(t, [
          { t: S(6) + 0.1, az: 64, el: 16, d: 36, cel: [0, 11.9, 8], dy: 0.1 },
          { t: GDY + 0.2, az: 72, el: 13, d: 28, cel: [0, 11.8, 9], dy: 0.1, e: LIN },
        ]),
        ust: ust({ cien: 0.3 }),
      }
    },
  }
  const WY6 = T(6, 'wyjmij')
  const NO6 = (zd ? T(6, 'włożysz') : T(6, 'włóż')) - 0.1
  const K6 = (zd ? T(6, 'kasetę') : T(6, 'powrotem')) + 0.36
  const u6b: Ujecie = {
    od: GDY,
    poza: (d, t) => {
      if (t < NO6) d.ustawKasete(0, false)
      else wpada(d, t, NO6, K6)
      const p = k(t, WY6 + 0.05, WY6 + 0.6, IN)
      if (p < 1) kartaWDrukarce(d, 1, ru(t) + 26 * p)
      if (t < STA) d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      else if (t < K6) obieMigaja(d, t, STA)
      else d.lampy({ ...zie(), wypel: k(t, K6, K6 + 0.35, OUT) * 1.03 }, zgas)
      return {
        kadr: kamera(t, [
          { t: GDY, az: 40, el: 24, d: 50, cel: [0, 11, 8.4], dy: 0.11 },
          { t: WY6 + 0.1, az: 44, el: 24, d: 54, cel: [0, 10.8, 8], dy: 0.11, e: LIN },
          { t: NO6 - 0.02, az: 34, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13, e: IO },
          { t: NO6 + 0.12, az: 33, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K6 + 0.3, az: 28, el: 28, d: 62, cel: [0, 12.2, 3.2], dy: 0.15, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const u7: Ujecie = {
    od: S(7),
    poza: (d, t) => {
      const ile = zd ? 5 : 1
      const wsz = [d.kaseta, ...d.kasety].slice(0, ile)
      d.tylko(...wsz, d.karta)
      d.ustawKasete(0)
      wsz.forEach((o, i) => {
        const a = k(t, S(7) - 0.2 + i * 0.11, S(7) + 0.35 + i * 0.11, OUT)
        o.position.set((i - (ile - 1) / 2) * 5.4, 12.3, lerp(-46, 0, a))
        o.rotation.set(0, 0, 0)
      })
      const q = S(7) + (zd ? 0.75 : 0.45)
      d.karta.position.set(0, 0.12, lerp(34, 12.5, k(t, q, q + 0.5, OUT)))
      d.karta.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + lerp(0.5, 0.05, k(t, q, q + 0.6, OUT)))
      return {
        kadr: kamera(t, [
          { t: S(7), az: -36, el: 30, d: zd ? 84 : 74, cel: [0, 6.2, zd ? 2 : 3.4], dy: 0.07 },
          { t: S(8) + 0.2, az: -30, el: 32, d: zd ? 80 : 71, cel: [0, 6.2, zd ? 2.6 : 4], dy: 0.07, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const NO8 = T(8, 'włóż') - 0.14
  const K8 = T(8, 'kasetę') + 0.34
  const u8: Ujecie = {
    od: S(8),
    poza: (d, t) => {
      naStole(d, lerp(-9.4, -7.4, k(t, S(8) - 0.2, NO8 + 0.3, OUT)), 'blada')
      return { kadr: kamera(t, [{ ...ZGORY, t: S(8), d: 20, cel: [0, 0, 0], dy: 0.06 }, { ...ZGORY, t: NO8 + 0.2, d: 18, el: 70, cel: [0, 0, 0], dy: 0.06, e: LIN }]), ust: STOL_UST }
    },
  }
  const u8b: Ujecie = {
    od: NO8,
    poza: (d, t) => {
      wpada(d, t, NO8, K8, -22)
      const p = K8 + 0.28
      if (t > p) drukuj(d, t, p, S(9) + 1)
      if (t < K8) obieMigaja(d, t, NO8)
      else d.lampy({ ...zie(), wypel: k(t, K8, K8 + 0.3, OUT) * 1.03, wir: t > p ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(t, [
          { t: NO8, az: -40, el: 21, d: 80, cel: [0, 18, 1.6], dy: 0.13 },
          { t: NO8 + 0.12, az: -39.6, el: 21, d: 80, cel: [0, 17.8, 1.6], dy: 0.13, e: LIN },
          { t: K8 + 0.15, az: -38, el: 25, d: 62, cel: [0, 11.4, 3.4], dy: 0.13, e: IO },
          { t: S(9) + 0.2, az: -50, el: 22, d: 60, cel: [0, 9.8, 7], dy: 0.12, e: IO },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const u9: Ujecie = {
    od: S(9),
    poza: (d, t) => {
      przeswietl(d, t, S(9) - 0.6, [['glowica', T(9, 'głowica')]])
      return {
        kadr: kamera(t, [
          { t: S(9) - 0.2, az: 40, el: 24, d: 66, cel: [0, 11, 2] },
          { t: T(9, 'głowica') + 0.4, az: 32, el: 21, d: 52, cel: [0, 14, 4], dy: 0.13, e: IO },
          { t: T(9, 'zgłoś'), az: 28, el: 21, d: 47, cel: [0, 15, 4.4], dy: 0.13, e: LIN },
        ]),
        ust: ust({ cien: 0.34 }),
      }
    },
  }
  return {
    U: [u1, u1b, u2, u2b, u3, u4, u4b, u5, u6, u6b, u7, u8, u8b, u9, koncowka(c, 9)],
    L: napisy(T(9, 'zgłoś') - 0.55, [
      [T(1, 'zebra'), 'c', [[nazwa(c), T(1, 'zebra')]], CI1 - 0.14, { x: 1450 }],
      [T(1, 'blade'), 'b', [['Blady wydruk', T(1, 'blade')], [' albo białe paski?', T(1, 'białymi')]]],
      [T(2, 'wyczyść'), 'c', [['Najpierw wyczyść głowicę', T(2, 'wyczyść')]]],
      [T(2, 'karty'), 'b', [['Karta czyszcząca', T(2, 'karty')], ...((zd ? [] : [[' 61332M', T(2, 'czyszczącej')]]) as [string, number][])]],
      [T(3, 'wyjmij'), 'c', [['Wyjmij kasetę', T(3, 'wyjmij')], [' i wyłącz', T(3, 'wyłącz')]]],
      [T(3, 'naciśnij'), 'c', [['Przyciski po obu stronach', T(3, 'naciśnij')]]],
      [T(4, 'od'), 'c', [['Wsuń kartę od tyłu', T(4, 'od')], [' pod głowicę', T(4, 'pod')]]],
      [T(4, 'aż'), 'c', [['Brzeg karty ma wystawać', T(4, 'aż')]]],
      [T(4, 'zamknij'), 'c', [['Zamknij pokrywę', T(4, 'zamknij')]]],
      [T(5, 'trzymaj'), 'c', [['Trzymaj wysuwanie', T(5, 'trzymaj')], [' i włącz', T(5, 'włącz')]]],
      [T(5, 'puść') - 0.14, 'c', [[(t) => `Trzymaj: ${licznik(t, WLA, RUS - 0.15, 15)} s`, T(5, 'puść') - 0.14]]],
      [RUS - 0.1, 'c', [['Karta rusza? Puść', RUS - 0.1]]],
      [T(6, 'sama'), 'c', [['Karta czyści', T(6, 'sama')], [' głowicę i wałek', T(6, 'głowicę')]]],
      [T(6, 'stanie'), 'c', [['Stanęła? Wyjmij ją', T(6, 'stanie')]]],
      ...((zd
        ? [[T(6, 'odczekaj'), 'c', [['Odczekaj 2 minuty', T(6, 'odczekaj')], [' i włóż kasetę', T(6, 'włożysz')]]]]
        : [[T(6, 'włóż'), 'c', [['Włóż kasetę', T(6, 'włóż')]]]]) as Wiersz[]),
      [T(7, 'rób'), 'c', [[zd ? 'Czyść co 5 kaset' : 'Czyść po każdej kasecie', T(7, 'rób')]]],
      [T(8, 'dalej'), 'b', [['Dalej blado?', T(8, 'dalej')]]],
      [T(8, 'włóż'), 'c', [['Włóż inną kasetę:', T(8, 'włóż')], [' opaski też się starzeją', T(8, 'opaski')]]],
      [T(9, 'nic'), 'c', [['Bez zmian?', T(9, 'nic')]]],
      [T(9, 'głowica'), 'c', [['Zużyta głowica', T(9, 'głowica')]]],
    ]),
    D: [
      ...druk(0, CI1).slice(0, -1), szum(CI1 + 0.05, 0.22), szum(T(2, 'wyczyść') + 0.1, 0.26), szum(KAD + 0.1, 0.2), wysun(WYK + 0.15, 0.5), klik(WYL + 0.1, 0.45), klik(PRZ + 0.08), trzask(POK + 0.04),
      szum(KAR + 0.4, 0.2), trzask(ZAM, 1.6), klik(TRZ + 0.15), klik(WLA, 0.45), ...druk(RUS, STA, 0.34), rwij(WY6 + 0.3, 0.35), wpad(K6), szum(S(7) + 0.1, 0.22), wpad(K8),
      ...druk(K8 + 0.28, S(9), 0.4).slice(0, -1), szum(T(9, 'głowica') + 0.1, 0.28), ...dzwKoniec(c, 9),
    ],
  }
}

// ───────────────────────── 5. ucięty początek tekstu ─────────────────────────

const uciety = (c: Ctx): Def => {
  const { T, S } = c
  const CI1 = T(1, 'brakuje') - 0.12
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      d.przesunProjekt(-1.35)
      drukuj(d, t, -0.4, CI1 + 0.6, 'ucieta', 2.0, 0.16)
      d.lampy({ ...zie(), wir: t * 1.25 }, zgas)
      return {
        kadr: kamera(t, [
          { t: -0.2, az: 34, el: 46, d: 24, cel: [0, 11.4, 14.4], fov: 30, so: 0.12, dy: 0.02 },
          { t: CI1 + 0.3, az: 52, el: 34, d: 44, cel: [0, 9.8, 12.5], fov: 28, dy: 0.08, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const lewa1 = (t: number) => lerp(-4.2, -7.6, k(t, CI1 - 0.3, CI1 + 1.4, OUT))
  const u1b: Ujecie = {
    od: CI1,
    poza: (d, t) => {
      d.przesunProjekt(-1.35)
      naStole(d, lewa1(t), 'ucieta')
      return { kadr: kamera(t, [{ t: CI1, az: 90, el: 89, d: 26, cel: [0, 0, 0], dy: 0.02 }, { t: S(3) + 0.4, az: 90, el: 89, d: 22.5, cel: [0, 0, 0], dy: 0.02, e: LIN }], 0), ust: STOL_UST }
    },
  }
  // przekrój z boku: opaska między kasetą, głowicą i szczeliną
  const PRZOD = TOR.L + 0.15
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      d.ustawKasete(0, false)
      d.przezrocz(0.13)
      d.pokrywa.visible = false
      const we = k(t, S(3) - 0.25, T(3, 'jest'), OUT)
      const dl = 15
      const p = PRZOD - 9 * (1 - we)
      d.opaska.ustaw(dl, (u) => TOR.f(Math.max(0, p - dl + u)), 0, 'pusta')
      // silnik próbuje, ale opaska się nie cofa
      d.lampy(zie(), zgas)
      return {
        kadr: kamera(t, [
          { t: S(3) - 0.2, az: 58, el: 20, d: 40, cel: [0, 11.8, 8.4], dy: 0.1 },
          { t: T(3, 'przed') + 0.3, az: 76, el: 12, d: 22, cel: [0, 11.7, 9.8], dy: 0.1, e: OUT },
          { t: S(4) + 0.3, az: 78, el: 11, d: 20.5, cel: [0, 11.7, 9.9], dy: 0.1, e: LIN },
        ], 0.4),
        ust: ust({ cien: 0.3 }),
      }
    },
  }
  const P1 = T(4, 'przesuń') + 0.1
  const P2 = T(5, 'zacznij')
  const WTE = T(5, 'wtedy') - 0.1
  const R = 3.1
  const S0 = 15.7 // środek wydruku, cm od krawędzi wiodącej
  const lewa2 = (t: number) => lerp(-7.6, -13.9, k(t, T(5, 'długiej') - 0.1, T(5, 'długiej') + 0.8, IO))
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      const p = lerp(lerp(-1.35, 2.54 + 0.3, k(t, P1, P1 + 0.75, Easing.inOut(Easing.poly(4)))), 11.5, k(t, P2, P2 + 0.8, Easing.inOut(Easing.poly(4))))
      d.przesunProjekt(p)
      const x = k(t, WTE, WTE + 0.95, IO)
      if (x <= 0.001) naStole(d, lewa2(t), 'ucieta')
      else {
        // opaska zwija się w obręcz: koniec z klejem zachodzi na pusty początek
        d.tylko(d.opaska.siatka)
        const q = x / R
        const zc = lerp(-(lewa2(t) + S0), 0, x)
        const pkt = (s: number): [number, number] => {
          const f = (s - S0) * q
          const r = 1 / q + (0.09 * x * (s - S0)) / (R * 6.28)
          return [-r * Math.sin(f), r * Math.cos(f) - 1 / q]
        }
        let min = 0
        for (let i = 0; i <= 60; i++) min = Math.min(min, pkt((OPASKA_DL * i) / 60)[1])
        d.opaska.ustaw(OPASKA_DL, (u) => {
          const [z, y] = pkt(OPASKA_DL - u)
          return [zc + z, y - min + 0.12]
        }, 0, 'ucieta')
      }
      return {
        kadr: kamera(t, [
          { t: S(4), az: 90, el: 89, d: 22.5, cel: [0, 0, 0], dy: 0.02 },
          { t: T(5, 'na') - 0.1, az: 90, el: 89, d: 22, cel: [0, 0, 0], dy: 0.02, e: LIN },
          { t: T(5, 'długiej') + 0.8, az: 90, el: 89, d: 37, cel: [0, 0, 0], dy: 0.02, e: IO },
          { t: WTE, az: 90, el: 88, d: 36, cel: [0, 0, 0], dy: 0.02, e: LIN },
          { t: WTE + 1.0, az: 80, el: 52, d: 25, cel: [0, 3, 0], dy: 0.07, e: IO },
          { t: S(6) + 0.4, az: 72, el: 50, d: 23, cel: [0, 3, 0], dy: 0.07, e: LIN },
        ], k(t, WTE, WTE + 1)),
        ust: STOL_UST,
      }
    },
  }
  const nad = (p: Plan, t: number) => {
    if (t > T(2, 'pierwsze') - 0.1 && t < S(3)) {
      return miarka(u1b.poza(p.d, t).kadr, lewa1(t), 2.54, '2,5 cm', { p: k(t, T(2, 'pierwsze'), T(2, 'pierwsze') + 0.45, OUT), txt: k(t, T(2, 'pół'), T(2, 'pół') + 0.2) })
    }
    if (t >= S(3) && t > T(3, 'przed') - 0.1 && t < S(4)) {
      // odcinek między głowicą a szczeliną
      const kadr = u3.poza(p.d, t).kadr
      const x = k(t, T(3, 'przed') - 0.05, T(3, 'przed') + 0.4, OUT)
      const N = 24
      const gora: string[] = []
      const dol: string[] = []
      for (let i = 0; i <= N; i++) {
        const s = PRZOD - 2.5 * (1 - (i / N) * x)
        const [z, y] = TOR.f(s)
        const a = naEkran(kadr, [1.27, y + 0.03, z])
        const b = naEkran(kadr, [-1.27, y + 0.03, z])
        gora.push(`${a[0]},${a[1]}`)
        dol.unshift(`${b[0]},${b[1]}`)
      }
      const a = naEkran(kadr, [1.27, TOR.f(PRZOD - 2.5)[1], TOR.f(PRZOD - 2.5)[0]])
      const b = naEkran(kadr, [1.27, TOR.f(PRZOD - 2.5 * (1 - x))[1], TOR.f(PRZOD - 2.5 * (1 - x))[0]])
      const yy = Math.min(a[1], b[1]) - 130
      const gl = naEkran(kadr, [1.9, 12.6, 8.35])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs>
            <pattern id="kr2" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="9" height="20" fill={POMARANCZ} />
            </pattern>
          </defs>
          <polygon points={[...gora, ...dol].join(' ')} fill="url(#kr2)" />
          <g stroke={POMARANCZ} strokeWidth={5} strokeLinecap="round">
            <line x1={a[0]} y1={a[1] - 10} x2={a[0]} y2={yy - 16} />
            <line x1={b[0]} y1={b[1] - 10} x2={b[0]} y2={yy - 16} />
            <line x1={a[0]} y1={yy} x2={b[0]} y2={yy} />
          </g>
          <text x={(a[0] + b[0]) / 2} y={yy - 30} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={48} fill="#13202B" opacity={x}>
            2,5 cm
          </text>
          <text x={gl[0] + 70} y={gl[1] - 150} fontFamily={FONT} fontWeight={600} fontSize={40} fill="#5A6670" opacity={x}>
            głowica
          </text>
        </svg>
      )
    }
    if (t >= S(4) && t < WTE + 0.15) {
      const kadr = u4.poza(p.d, t).kadr
      const a = k(t, T(4, 'najmniej'), T(4, 'najmniej') + 0.4, OUT) * (1 - k(t, T(5, 'najlepiej'), T(5, 'najlepiej') + 0.25))
      const b = k(t, P2 + 0.35, P2 + 0.95, OUT)
      if (b > 0) return miarka(kadr, lewa2(t), 11.5, '11,5 cm', { p: b, kreski: false, txt: b, kryj: k(t, WTE - 0.15, WTE + 0.1) })
      if (a > 0) return miarka(kadr, lewa2(t), 2.54, '2,5 cm', { p: 1, kreski: false, kryj: 1 - a })
    }
    return null
  }
  return {
    U: [u1, u1b, u3, u4, koncowka(c, 6, S(6))],
    nad,
    L: napisy(T(6, 'zgłoś') - 0.16, [
      [T(1, 'zebra'), 'c', [[nazwa(c), T(1, 'zebra')]], CI1 - 0.14, { x: 430 }],
      [T(1, 'brakuje'), 'b', [['Brakuje początku tekstu?', T(1, 'brakuje')]]],
      [T(2, 'to'), 'b', [['To nie usterka', T(2, 'to')]]],
      [T(2, 'pierwsze'), 'b', [['Pierwsze 2,5 cm', T(2, 'pierwsze')], [' zostaje puste', T(2, 'zostaje')]]],
      [T(3, 'ten'), 'c', [['Ten odcinek jest', T(3, 'ten')], [' już przed głowicą', T(3, 'już')]], undefined, { x: 740 }],
      [T(3, 'drukarka'), 'c', [['Drukarka nie cofa opaski', T(3, 'drukarka')]], undefined, { x: 740 }],
      [T(4, 'przesuń'), 'b', [['Przesuń projekt', T(4, 'przesuń')], [' o min. 2,5 cm', T(4, 'najmniej')]]],
      [T(5, 'długiej'), 'b', [['Długa opaska na klej:', T(5, 'długiej')], [' zacznij od 11,5 cm', T(5, 'zacznij')]]],
      [T(5, 'wtedy'), 'b', [['Wydruk widać', T(5, 'wtedy')], [' po założeniu', T(5, 'po')]]],
      [T(6, 'drukarka'), 'c', [['Inny kłopot z drukarką?', T(6, 'drukarka')]]],
    ]),
    D: [...druk(0, CI1).slice(0, -1), szum(CI1 + 0.05, 0.22), szum(S(3) + 0.1, 0.22), szum(P1 + 0.36, 0.24), szum(P2 + 0.4, 0.24), szum(WTE + 0.5, 0.26), ...dzwKoniec(c, 6)],
  }
}

// ───────────────────────── 6. Short: pomarańczowe światło wiruje ─────────────────────────

const PION: Partial<Linia> = { x: 540, y: 296, rozm: 80 }
const wiruje = (c: Ctx): Def => {
  const { T, S, zd } = c
  const PAUZA = zd ? T(3, 'zielone') : T(3, 'oderwij') + 0.8
  const ODE = T(3, 'oderwij') + 0.34
  const WYS = zd ? 1e9 : T(3, 'wysuwania') + 0.1
  const DRU = zd ? T(3, 'wydrukuj') + 0.1 : 1e9
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      oderwij(d, t, 1e9)
      d.lampy({ ...pom(1), wir: t * 1.1 }, zgas)
      return {
        kadr: kamera(t, [
          { t: -0.2, az: -4, el: P_EL, d: 27, cel: P_CEL, fov: 24, dy: -0.05 },
          { t: T(1, 'zebra') - 0.2, az: 2, el: P_EL - 2, d: 33, cel: P_CEL, fov: 24, dy: -0.05, e: LIN },
          { t: T(1, 'światło') + 0.2, az: 40, el: 22, d: 112, cel: [0, 9, 6], dy: 0.06, e: IO },
          { t: S(2) + 0.5, az: 42, el: 21, d: 108, cel: [0, 9, 6.4], dy: 0.06, e: LIN },
        ]),
        ust: ust(),
      }
    },
  }
  const u2: Ujecie = {
    od: S(2),
    poza: (d, t) => {
      if (!zd && t < S(3)) szarpie(d, t, T(2, 'może') + 0.05, T(2, 'wysunąć') + 0.1)
      if (t < DRU) oderwij(d, t, ODE)
      else drukuj(d, t, DRU, S(4) + 1)
      if (!zd && t >= S(3)) {
        d.wcisnij(impuls(t, WYS, 0.32))
        d.ustawKasete(9.5 * k(t, WYS + 0.16, WYS + 0.8, OUT))
      }
      if (t < PAUZA) d.lampy({ ...pom(1), wir: t * 1.1 }, zgas)
      else d.lampy({ ...zie(), wir: t > DRU ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(2), az: 50, el: 20, d: 90, cel: [0.6, 9.2, 11.5], dy: 0.07 },
          { t: T(2, 'drukarka') - 0.1, az: 46, el: 20, d: 90, cel: [0.6, 9.2, 11], dy: 0.07, e: LIN },
          { t: T(2, 'nie') + 0.3, az: 24, el: 32, d: 98, cel: [0, 11.6, 5], dy: 0.07, e: IO },
          { t: S(3), az: 28, el: 30, d: 100, cel: [0, 11.2, 5.6], dy: 0.07, e: LIN },
          { t: ODE + 0.2, az: 40, el: 24, d: 108, cel: [0, 10, 6], dy: 0.07, e: IO },
          zd ? { t: PAUZA + 0.3, az: 16, el: 35, d: 92, cel: [0, 12, 6], dy: 0.09, e: IO } : { t: WYS + 0.3, az: 24, el: 30, d: 104, cel: [0, 12.4, 4], dy: 0.07, e: IO },
          { t: S(4) + 0.2, az: 32, el: 26, d: 112, cel: [0, 11.6, 4.6], dy: 0.07, e: IO },
        ]),
        ust: ust(),
      }
    },
  }
  const ST4 = T(4, 'razu') + 0.1
  const OD4 = T(4, 'wydruku') + 0.14
  const DR4 = T(4, 'ale') + 0.02
  const KO4 = T(4, 'skończy') + 0.12
  const dl4 = V_DRUKU * (ST4 - S(4) + 0.2)
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      if (t < ST4) drukuj(d, t, S(4) - 0.2, ST4)
      else if (t < DR4) oderwij(d, t, OD4, dl4)
      else drukuj(d, t, DR4, KO4)
      d.lampy({ ...zie(), wir: t < ST4 || (t > DR4 && t < KO4) ? t * 1.25 : undefined }, zgas)
      return {
        kadr: kamera(t, [
          { t: S(4), az: -46, el: 24, d: 92, cel: [0, 9.6, 9], dy: 0.07 },
          { t: OD4, az: -40, el: 24, d: 100, cel: [0, 9.6, 8], dy: 0.07, e: LIN },
          { t: DR4 + 0.3, az: -34, el: 26, d: 94, cel: [0, 10, 8], dy: 0.07, e: IO },
          { t: S(5) + 0.2, az: -42, el: 22, d: 102, cel: [0, 9.2, 8.5], dy: 0.07, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const KON = T(5, 'zgłoś') - 0.3
  const u5: Ujecie = {
    od: S(5),
    wejscie: { kolor: POMARANCZ },
    poza: (d, t) => {
      d.lampy({ ...pom(1), wir: t * 1.1 }, zgas)
      return { kadr: kamera(t, [{ t: S(5) - 0.2, az: 0, el: P_EL, d: 30, cel: P_CEL, fov: 24, dy: -0.05 }, { t: KON + 0.2, az: 5, el: P_EL - 2, d: 34, cel: P_CEL, fov: 24, dy: -0.05, e: LIN }]), ust: ust() }
    },
  }
  return {
    U: [u1, u2, u4, u5, koncowkaPion(c, 5, KON)],
    L: napisy(
      KON - 0.18,
      [
        [0.12, 'b', [['Światło wiruje?', 0.12]], T(1, 'zebra') - 0.12],
        [T(1, 'światło') + 0.1, 'c', [[nazwa(c), T(1, 'światło') + 0.1]]],
        [T(2, 'wisi'), 'c', [[zd ? 'Wisi poprzednia opaska' : 'Wisi gotowa opaska', T(2, 'wisi')]]],
        [T(2, 'nie'), 'c', [[zd ? 'Następna nie ruszy' : 'Blokuje kasetę', T(2, 'nie')]]],
        [T(3, 'oderwij'), 'c', [['Oderwij ją', T(3, 'oderwij')]]],
        ...((zd
          ? [
              [T(3, 'poczekaj'), 'c', [['Poczekaj na zielone', T(3, 'poczekaj')]]],
              [T(3, 'wydrukuj'), 'c', [['Wydrukuj jeszcze raz', T(3, 'wydrukuj')]]],
            ]
          : [[T(3, 'naciśnij'), 'c', [['Naciśnij wysuwanie', T(3, 'naciśnij')]]]]) as Wiersz[]),
        [T(4, 'odrywaj'), 'c', [['Odrywaj od razu', T(4, 'odrywaj')]]],
        [T(4, 'ale'), 'c', [['…ale nie w trakcie druku', T(4, 'ale')]]],
        [T(5, 'dalej'), 'b', [['Dalej wiruje?', T(5, 'dalej')]]],
      ],
      PION
    ),
    D: [
      szum(T(1, 'światło') - 0.1, 0.24), ...(zd ? [] : [klik(T(2, 'może') + 0.15), klik(T(2, 'wysunąć') + 0.2, 0.4), klik(WYS + 0.1), wysun(WYS + 0.2)]), rwij(ODE + 0.07), ...(zd ? druk(DRU, S(4), 0.42).slice(0, -1) : []),
      ...druk(S(4), ST4, 0.42), rwij(OD4 + 0.07), ...druk(DR4, KO4, 0.42), szum(S(5) - 0.06, 0.3), ...druk(T(5, 'zgłoś') + 0.05, T(5, 'zgłoś') + 0.05 + 11.4 / V_DRUKU),
    ],
  }
}

// ───────────────────────── 7. Short: pomarańczowy świeci stale ─────────────────────────

const hex = (a: string, b: string, x: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp01(x))).toString(16).padStart(2, '0')).join('')

const swieci = (c: Ctx): Def => {
  const { T, S, zd } = c
  const u1: Ujecie = {
    od: 0,
    poza: (d, t) => {
      d.lampy({ ...pom(1), wypel: k(t, -0.05, 0.4, OUT) * 1.05 }, zgas)
      return {
        kadr: kamera(t, [
          { t: -0.2, az: 5, el: P_EL + 2, d: 26, cel: P_CEL, fov: 24, dy: -0.05 },
          { t: T(1, 'zebra') - 0.2, az: -3, el: P_EL, d: 32, cel: P_CEL, fov: 24, dy: -0.05, e: LIN },
          { t: T(1, 'świeci') + 0.5, az: -32, el: 25, d: 112, cel: [0, 8.8, 2], dy: 0.07, e: IO },
          { t: S(2) + 0.4, az: -34, el: 24, d: 108, cel: [0, 8.8, 2], dy: 0.07, e: LIN },
        ]),
        ust: ust({ klucz: LEWE }),
      }
    },
  }
  const GOR = T(2, zd ? 'gorąco' : 'gorąca')
  const ZIM = T(2, zd ? 'zimno' : 'zimna')
  const u2: Ujecie = zd
    ? {
        od: S(2),
        poza: (d, t) => {
          d.lampy(pom(1), zgas)
          const g = k(t, GOR - 0.25, GOR + 0.2)
          const z = k(t, ZIM - 0.3, ZIM + 0.15)
          d.przezrocz(0.13)
          d.ustawKasete(0, false)
          d.grzej('glowica', g - 2 * z)
          const a = k(t, GOR - 0.8, GOR - 0.15, OUT)
          d.czesci.glowica.position.set(0, 12.25 + 8.5 * a, 8.35)
          d.czesci.glowica.rotation.x = lerp(0.22, 0.75, a)
          return {
            kadr: kamera(t, [
              { t: S(2) - 0.2, az: -26, el: 24, d: 112, cel: [0, 9.6, 2.5], dy: 0.07 },
              { t: GOR, az: -20, el: 22, d: 92, cel: [0, 12, 4], dy: 0.07, e: IO },
              { t: S(3) + 0.2, az: -14, el: 22, d: 88, cel: [0, 12.4, 4], dy: 0.07, e: LIN },
            ]),
            ust: ust({ klucz: LEWE, tlo: hex(hex(TLO, '#F3D6C2', g), '#CBE0EE', z), cien: 0.34 }),
          }
        },
      }
    : {
        od: S(2),
        poza: (d, t) => {
          d.lampy(pom(1), zgas)
          const SIL = T(2, 'silnik')
          przeswietl(d, t, S(2) - 0.6, [['glowica', T(2, 'głowica') - 0.2], ['silnik', SIL - 0.35]])
          const g = k(t, GOR - 0.25, GOR + 0.1)
          const z = k(t, ZIM - 0.25, ZIM + 0.1)
          const o = k(t, SIL - 0.5, SIL - 0.2)
          d.grzej('glowica', (g - 2 * z) * (1 - o))
          d.grzej('silnik', k(t, SIL - 0.2, SIL + 0.25))
          return {
            kadr: kamera(t, [
              { t: S(2) - 0.2, az: 26, el: 24, d: 112, cel: [0, 9.6, 2.5], dy: 0.07 },
              { t: GOR, az: 20, el: 22, d: 92, cel: [0, 12.4, 4], dy: 0.07, e: IO },
              { t: SIL - 0.4, az: 16, el: 22, d: 92, cel: [0.4, 12.4, 4], dy: 0.07, e: LIN },
              { t: SIL + 0.4, az: 30, el: 20, d: 98, cel: [4.4, 11, 5], dy: 0.07, e: IO },
            ]),
            ust: ust({ cien: 0.34 }),
          }
        },
      }
  const POD = zd ? T(3, 'nic') + 0.1 : T(3, 'pod') - 0.05
  const ZA = zd ? 1e9 : T(3, 'za') - 0.05
  const SLO = zd ? T(3, 'słońcu') - 0.2 : 1e9
  const RUS = zd ? T(3, 'ruszy') : 1e9
  const OST = zd ? T(3, 'ostygnie') : 1e9
  const u3: Ujecie = {
    od: S(3),
    poza: (d, t) => {
      const p = k(t, POD, POD + 0.75, IO)
      const gy = 1.16 * (1 - k(t, POD + 0.45, POD + 0.72, IN)) - 0.07 * impuls(t, POD + 0.72, 0.14)
      d.g.position.y = gy
      if (p < 1) {
        d.podkladka.visible = true
        d.podkladka.position.set(-34 * p, -gy, 6 * p)
        d.podkladka.rotation.y = 0.25 * p
      }
      const zz = k(t, ZA, ZA + 0.75, IO)
      if (!zd && zz < 1) {
        d.karton.visible = true
        d.karton.position.set(-1 - 40 * zz, -gy, -18.4)
      }
      d.kontakt.position.y = 0.02 - 0
      // słońce: ciepłe światło przez okno, które odjeżdża, gdy drukarka ma stanąć w cieniu
      const sl = zd ? k(t, SLO, SLO + 0.35) * (1 - k(t, T(3, 'i') + 0.05, T(3, 'i') + 0.6)) : 0
      const klucz: V3 = [lerp(LEWE[0], -34, sl), lerp(LEWE[1], 40, sl), lerp(LEWE[2], 20, sl)]
      if (sl > 0.01) {
        const v = [klucz[0], klucz[1] - 7, klucz[2]]
        const L = Math.hypot(...v)
        d.okiennica.visible = true
        d.okiennica.position.set((v[0] / L) * 30, 7 + (v[1] / L) * 30 - gy + 26 * (1 - sl), (v[2] / L) * 30)
        d.okiennica.lookAt(0, 7, 0)
      }
      if (t > OST + 0.2) d.lampy({ ...zie(), wir: t > RUS ? t * 1.25 : undefined }, zgas)
      else d.lampy(pom(1), zgas)
      if (t > RUS) drukuj(d, t, RUS, S(4) + 1)
      return {
        kadr: kamera(t, [
          { t: S(3) - 0.2, az: -40, el: 20, d: 124, cel: [-0.5, 7.6, -1], dy: 0.07 },
          { t: POD, az: -38, el: 19, d: 120, cel: [-0.5, 7.4, -1], dy: 0.07, e: LIN },
          zd ? { t: OST + 0.1, az: -34, el: 22, d: 108, cel: [0, 8.8, 2], dy: 0.07, e: IO } : { t: ZA + 0.4, az: -62, el: 19, d: 128, cel: [0, 7.6, -3], dy: 0.07, e: IO },
          { t: S(4) + 0.2, az: zd ? -44 : -58, el: 21, d: zd ? 104 : 122, cel: zd ? [0, 9, 6] : [0, 8, -1], dy: 0.07, e: LIN },
        ]),
        ust: ust({ klucz, kluczSila: 1.7 + 1.5 * sl, tlo: hex(TLO, '#F2E4C8', sl) }),
      }
    },
  }
  const WYL = T(4, 'wyłącz') + 0.05
  const WLA = T(4, 'włącz') + 0.05
  const TRZ = zd ? T(4, 'trzymając') : WYL
  const TRZ2 = zd ? T(4, 'sekund') + 0.35 : WYL + 0.16
  const PAN4 = WLA + 0.55
  const u4: Ujecie = {
    od: S(4),
    poza: (d, t) => {
      d.lampy(pom(1), zgas)
      return { kadr: kamera(t, [{ t: S(4) - 0.2, az: -6, el: P_EL, d: 34, cel: P_CEL, fov: 24, dy: -0.05 }, { t: WYL, az: -1, el: P_EL, d: 30.5, cel: P_CEL, fov: 24, dy: -0.05, e: LIN }]), ust: ust({ klucz: LEWE }) }
    },
  }
  const u4b: Ujecie = {
    od: WYL - 0.12,
    poza: (d, t) => {
      d.wtyk.visible = true
      d.wtyk.position.set(-3.4, 3.2, -12.2)
      const wys = k(t, TRZ2, TRZ2 + 0.1) - k(t, WLA + 0.08, WLA + 0.16)
      d.wlacznik.position.z = -12.2 - 0.16 * wys + (zd ? 0.14 * (k(t, TRZ, TRZ + 0.1) - k(t, TRZ2 - 0.02, TRZ2 + 0.06)) : 0.12 * impuls(t, WYL, 0.16)) + 0.12 * impuls(t, WLA, 0.16)
      d.lampy(zie(0), zgas)
      return {
        kadr: kamera(t, [
          { t: WYL - 0.12, az: -150, el: 22, d: 112, cel: [-1, 7.6, -8], dy: 0.09 },
          { t: WYL + 0.9, az: -161, el: 18, d: 92, cel: [-2, 7.2, -11], dy: 0.1, e: OUT },
          { t: PAN4 + 0.2, az: -164, el: 17, d: 86, cel: [-2.2, 7, -12], dy: 0.1, e: LIN },
        ]),
        ust: ust({ klucz: [-28, 44, -34] }),
      }
    },
  }
  const u4c: Ujecie = {
    od: PAN4,
    poza: (d, t) => {
      rozruch(d, (t - PAN4) * 1.5 + 0.1)
      return { kadr: kamera(t, [{ t: PAN4, az: 10, el: 40, d: 60, cel: [0, 13, 6.4], fov: 24, dy: 0.05 }, { t: S(5) + 0.3, az: 3, el: P_EL, d: 38, cel: P_CEL, fov: 24, dy: -0.05, e: OUT }]), ust: ust() }
    },
  }
  const KON = T(5, 'zgłoś') - 0.3
  const u5: Ujecie = {
    od: S(5),
    wejscie: { kolor: POMARANCZ },
    poza: (d, t) => {
      d.lampy(pom(1), zgas)
      return { kadr: kamera(t, [{ t: S(5) - 0.2, az: 0, el: P_EL, d: 30, cel: P_CEL, fov: 24, dy: -0.05 }, { t: KON + 0.2, az: -5, el: P_EL - 2, d: 34, cel: P_CEL, fov: 24, dy: -0.05, e: LIN }]), ust: ust() }
    },
  }
  return {
    U: [u1, u2, u3, u4, u4b, u4c, u5, koncowkaPion(c, 5, KON)],
    L: napisy(
      KON - 0.18,
      [
        [0.12, 'b', [['Świeci bez przerwy?', 0.12]], T(1, 'zebra') - 0.12],
        [T(1, 'świeci') + 0.35, 'c', [[nazwa(c), T(1, 'świeci') + 0.35]]],
        [T(2, 'ostrzeżenie'), 'c', [['To temperatura', T(2, 'ostrzeżenie')]]],
        [GOR - 0.2, 'c', [['Za gorąco', GOR - 0.2], [' albo za zimno', ZIM - 0.2]]],
        ...((zd ? [] : [[T(2, 'przegrzał'), 'c', [['Przegrzany silnik', T(2, 'przegrzał')]]]]) as Wiersz[]),
        [T(3, zd ? 'daj' : 'poczekaj'), 'c', [[zd ? 'Daj jej chwilę' : 'Poczekaj kilka minut', T(3, zd ? 'daj' : 'poczekaj')]]],
        ...((zd
          ? [
              [SLO, 'c', [['Nie stawiaj w słońcu', SLO]]],
              [T(3, 'nic'), 'c', [['Nic pod drukarką', T(3, 'nic')]]],
              [OST, 'c', [['Druk ruszy sam', OST]]],
            ]
          : [[T(3, 'nic'), 'c', [['Nic pod nią', T(3, 'nic')], [' ani za nią', T(3, 'ani')]]]]) as Wiersz[]),
        [T(4, 'dalej'), 'b', [['Dalej świeci?', T(4, 'dalej')]]],
        ...((zd
          ? [
              [T(4, 'wyłącz'), 'c', [['Wyłącz', T(4, 'wyłącz')]]],
              [TRZ, 'c', [[(t) => `Trzymaj: ${licznik(t, TRZ, TRZ2 - 0.1, 5)} s`, TRZ]]],
            ]
          : [
              [T(4, 'wyłącz'), 'c', [['Wyłącz', T(4, 'wyłącz')]]],
              [T(4, 'poczekaj'), 'c', [['Niech głowica ostygnie', T(4, 'poczekaj')]]],
            ]) as Wiersz[]),
        [T(4, 'włącz'), 'c', [['Włącz', T(4, 'włącz')]]],
        [T(5, 'nie'), 'b', [['Nie pomogło?', T(5, 'nie')]]],
      ],
      PION
    ),
    D: [
      szum(T(1, 'świeci') + 0.2, 0.24), szum(GOR - 0.3, 0.26), ...(zd ? [] : [szum(T(2, 'silnik') - 0.1, 0.26)]), szum(POD + 0.35, 0.28), wpad(POD + 0.72, 0.35), ...(zd ? druk(RUS, S(4), 0.42).slice(0, -1) : [szum(ZA + 0.35, 0.28)]),
      klik(zd ? TRZ + 0.05 : WYL + 0.08, 0.5), klik(WLA + 0.08, 0.5), szum(S(5) - 0.06, 0.3), ...druk(T(5, 'zgłoś') + 0.05, T(5, 'zgłoś') + 0.05 + 11.4 / V_DRUKU),
    ],
  }
}

export const FILMY = {
  'opaski-1-miga': miganie,
  'opaski-2-kaseta-nie-wychodzi': kasetaStoi,
  'opaski-3-opaska-wystaje': wystaje,
  'opaski-4-blady-wydruk': blady,
  'opaski-5-uciety-tekst': uciety,
  'short-opaski-6-wiruje': wiruje,
  'short-opaski-7-swieci': swieci,
} as const
export type NazwaFilmu = keyof typeof FILMY
/** ostatnia scena (z adresem) każdego filmu */
export const OSTATNIA: Record<NazwaFilmu, number> = {
  'opaski-1-miga': 10,
  'opaski-2-kaseta-nie-wychodzi': 8,
  'opaski-3-opaska-wystaje': 7,
  'opaski-4-blady-wydruk': 9,
  'opaski-5-uciety-tekst': 6,
  'short-opaski-6-wiruje': 5,
  'short-opaski-7-swieci': 5,
}
void [STOL, PLYN]
