import { zaokr } from '../zt231/model'
import type { Bryla, P2 } from './skorupa'
import { RW, TRZP, WN, WOZ } from '../zd220/wnetrze'

// Drogi materiałów w ZD620/ZD621 w płaszczyźnie [z, y] (cm): etykiety z rolki przez pulpit i wałek do wylotu, taśma barwiąca
// (tylko „t”) z dolnego trzpienia pod głowicą i przez jej przód na górny trzpień (instrukcja ZD200t, „Loading Zebra Transfer Roll Ribbon”).

export type Tor = { L: number; druk: number; p: (s: number) => P2 }

export const stycznaDo = (c: P2, r: number, p: P2, zn: number) => Math.atan2(p[1] - c[1], p[0] - c[0]) + zn * Math.acos(Math.min(1, r / Math.hypot(p[0] - c[0], p[1] - c[1])))
export const naKole = (c: P2, r: number, a: number): P2 => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]
const dlugosci = (P: P2[]) => {
  const S = [0]
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  return S
}
const naLamanej = (P: P2[], S: number[], s: number): P2 => {
  let a = 0
  let b = S.length - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (S[m] <= s) a = m
    else b = m
  }
  const f = (s - S[a]) / (S[b] - S[a] || 1)
  return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]
}
/** miejsce na łamanej najbliżej punktu q */
const blisko = (P: P2[], S: number[], q: P2) => {
  let naj = 0
  let m = 1e9
  for (let s = 0; s <= S[S.length - 1]; s += 0.01) {
    const p = naLamanej(P, S, s)
    const d = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (d < m) [m, naj] = [d, s]
  }
  return naj
}
/** wylot: papier wychodzi pod kątem kat0 i ugina się pod własnym ciężarem */
const zwis = (kon: P2, kat0: number, k1: number, k2: number) => {
  const D = 0.1
  let [z, y] = kon
  const tab: P2[] = [[z, y]]
  for (let i = 0; i < 420; i++) {
    const u = (i + 0.5) * D
    // na blacie taśma układa się łukiem: im niżej, tym mniej może opadać
    const a = Math.max(-1.5, -Math.acos(Math.max(-1, Math.min(1, 1 - Math.max(0, y - 0.05) / 2.4))), kat0 - k1 * u - k2 * u * u)
    z += Math.cos(a) * D
    y += Math.sin(a) * D
    tab.push([z, y])
  }
  return (u: number): P2 => {
    const f = Math.max(0, u) / D
    const i = Math.min(tab.length - 2, Math.floor(f))
    return [tab[i][0] + (tab[i + 1][0] - tab[i][0]) * (f - i), tab[i][1] + (tab[i + 1][1] - tab[i][1]) * (f - i)]
  }
}

/** gilza rolki etykiet: promień wewnętrzny i zewnętrzny; pełna rolka w filmach */
export const GILZA_E: P2 = [1.27, 1.55]
export const ROLKA_R = { d: 5.6, t: 5.8 }
/** środek rolki: gilza leży na piastach uchwytów */
export const osRolki = (b: Bryla, typ: 'd' | 't'): P2 => [b.Z(WN[typ].piasta[0]), WN[typ].piasta[1] / 10 - 0.57]

const TORY = new Map<string, Tor>()
const zapisz = (kl: string, t: Tor) => {
  if (TORY.size > 600) TORY.clear()
  TORY.set(kl, t)
  return t
}
/**
 * s = cm od krawędzi wylotu (ujemne w głąb); poniżej −L taśma leży już na rolce; druk = miejsce linii grzejnej (ujemne).
 * otw („t”): 1 = klapa otwarta, taśma leży swobodnie na przedniej listwie; 0 = zamknięta, język klapy przyciska ją w dół i taśma wychodzi
 * szczeliną pod nim. Od rolki do wałka obie drogi są takie same, więc przy ruchu klapy etykiety się nie przesuwają.
 */
export const torEtykiet = (b: Bryla, typ: 'd' | 't', R: number, obc: boolean, ug: number, otw = 1): Tor => {
  if (typ === 'd' || otw >= 0.999) return tor1(b, typ, R, obc, ug, false)
  const [A, B] = [tor1(b, typ, R, obc, ug, false), tor1(b, typ, R, obc, ug, true)]
  const x = 1 - Math.max(0, otw)
  return { L: A.L, druk: A.druk, p: (s) => { const [p, q] = [A.p(s), B.p(s - B.L + A.L)]; return s < A.druk ? p : [p[0] + (q[0] - p[0]) * x, p[1] + (q[1] - p[1]) * x] } }
}
const tor1 = (b: Bryla, typ: 'd' | 't', R: number, obc: boolean, ug: number, jezyk: boolean): Tor => {
  const kl = `e|${typ}|${R.toFixed(3)}|${obc}|${ug.toFixed(3)}|${jezyk}`
  const jest = TORY.get(kl)
  if (jest) return jest
  const { Z, S } = b
  const N = WN[typ]
  const C = osRolki(b, typ)
  const P = (zr: number, y: number, r?: number): [number, number, number?] => [Z(zr), y / 10, r]
  const [wz, wy] = N.wal
  const gw = wy + RW + 0.45 // tuż nad wierzchem wałka, żeby łuk w narożniku nie wchodził w gumę
  const na = (zr: number, r?: number) => P(zr, S(zr) - 0.9, r)
  const sr: [number, number, number?][] = typ === 'd' ? [na(61, 1.6), na(33, 0.8), P(wz + 1.6, gw, 0.3), P(wz - 1.4, gw - 0.05, 0.3)] : [na(105, 1.8), na(52, 0.8), P(wz + 2.4, gw - 0.05, 0.3), ...(!jezyk ? [P(wz - 1, gw - 0.15, 0.3)] : [96, 109, 121, 131].map((a) => P(wz + (RW + 0.22) * Math.cos((a * Math.PI) / 180), wy + (RW + 0.22) * Math.sin((a * Math.PI) / 180), 0.3)))]
  const kon: [number, number, number?][] =
    // z obcinakiem droga kończy się na linii noża (opcje.ts), czoło modułu jest ok. 1,5 cm dalej
    // „d”: środkiem czarnej szczeliny (y 69,6–76,2 przy zr 7); „t”: pod językiem klapy (dół 68,6 przy zr 17,8–21,5), nad skośną wargą podstawy
    typ === 'd' ? (obc ? [P(9, 75.3, 0.8), P(-11.4, 71.4)] : [P(10, 75.9, 0.8), P(5, 74.9)]) : obc ? [...(jezyk ? [P(21.4, 67.9, 1.6)] : [P(26, 75.3, 1.2), P(18, 70.6, 0.8)]), P(-3.6, 63.6)] : jezyk ? [P(21.4, 67.9, 2.2), P(17.4, 65.6)] : [P(26, 75.3, 1.2), P(18.6, 71.2)]
  const p1 = sr[0] as unknown as P2
  const kat0 = [1, -1].map((zn) => stycznaDo(C, R, p1, zn)).sort((x, y) => Math.sin(y) - Math.sin(x))[0]
  const L1 = zaokr([[...naKole(C, R, kat0)], ...sr, ...kon] as [number, number, number?][], 14) as P2[]
  const D = dlugosci(L1)
  const L = D[D.length - 1]
  const n = L1.length
  const katK = Math.atan2(L1[n - 1][1] - L1[n - 2][1], L1[n - 1][0] - L1[n - 2][0])
  const wyl = zwis(L1[n - 1], katK, 0.06 * ug, 0.0062 * ug)
  return zapisz(kl, {
    L,
    druk: blisko(L1, D, [Z(wz), gw / 10]) - L,
    p: (s) => (s > 0 ? wyl(s) : s < -L ? naKole(C, R, kat0 - (s + L) / R) : naLamanej(L1, D, s + L)),
  })
}

/**
 * Droga z odklejakiem: od rolki po pulpicie na wałek, dalej przez punkty P (toryOpcji z opcje.ts, [z, y] w cm od wałka na zewnątrz).
 * s = 0 leży na punkcie numer zero (krawędź odklejania). Za ostatnim punktem taśma idzie prosto w tym samym kierunku.
 */
export const torPrzez = (b: Bryla, typ: 'd' | 't', R: number, P: P2[], zero = 2): Tor => {
  const kl = `p|${typ}|${R.toFixed(3)}|${zero}|${P.flat().map((q) => q.toFixed(2)).join(',')}`
  const jest = TORY.get(kl)
  if (jest) return jest
  const { S, Z } = b
  const N = WN[typ]
  const C = osRolki(b, typ)
  const na = (zr: number, r: number): [number, number, number] => [Z(zr), S(zr) / 10 - 0.09, r]
  const pul = typ === 'd' ? [na(61, 1.6), na(33, 0.8)] : [na(105, 1.8), na(52, 0.8)]
  const p1: P2 = [pul[0][0], pul[0][1]]
  const kat0 = [1, -1].map((zn) => stycznaDo(C, R, p1, zn)).sort((x, y) => Math.sin(y) - Math.sin(x))[0]
  // narożniki zaokrąglone tak, żeby łuk nie wszedł na sąsiedni odcinek; na samej krawędzi zagięcie jest ostre
  const pr = P.map((p, i): [number, number, number] => {
    if (!i || i === P.length - 1) return [...p, i ? 0 : 0.3]
    const [a, c] = [P[i - 1], P[i + 1]].map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))
    return [...p, i === zero ? 0.05 : Math.min(a, c) * 0.45]
  })
  const L1 = zaokr([[...naKole(C, R, kat0)], ...pul, ...pr] as [number, number, number?][], 14) as P2[]
  const D = dlugosci(L1)
  const s0 = blisko(L1, D, P[zero])
  const n = L1.length
  const kon = D[n - 1]
  const a = Math.atan2(L1[n - 1][1] - L1[n - 2][1], L1[n - 1][0] - L1[n - 2][0])
  return zapisz(kl, {
    L: s0,
    druk: blisko(L1, D, [Z(N.wal[0]), (N.wal[1] + RW + 0.45) / 10]) - s0,
    p: (s) => {
      const q = s + s0
      if (q < 0) return naKole(C, R, kat0 - q / R)
      return q > kon ? [L1[n - 1][0] + Math.cos(a) * (q - kon), L1[n - 1][1] + Math.sin(a) * (q - kon)] : naLamanej(L1, D, q)
    },
  })
}

/** linia grzejna głowicy „t” w układzie wózka (mm rysunku otwartej drukarki): [zr, y] */
export const LIN_T: P2 = (() => {
  const kat = (WOZ.kat * Math.PI) / 180
  const v: P2 = [WN.t.wal[0] - WOZ.o[0], WN.t.wal[1] + RW + 0.2 - WOZ.o[1]]
  return [WOZ.o[0] + v[0] * Math.cos(kat) + v[1] * Math.sin(kat), WOZ.o[1] - v[0] * Math.sin(kat) + v[1] * Math.cos(kat)]
})()
/** osie trzpieni w układzie wózka [z, y] w cm: podający (dół) i odbiorczy (góra) */
export const trzpien = (b: Bryla, i: 'dol' | 'gora'): P2 => [b.Z(TRZP[i][0]), TRZP[i][1] / 10]
/** gilza taśmy 74 m: promień zewnętrzny */
export const GILZA_T = 0.98
/**
 * Taśma barwiąca w układzie wózka: rz = promień rolki podającej, rn = promień nawiniętej. s = 0 zejście z rolki (od spodu, taśma
 * wychodzi zza rolki), druk = linia grzejna, L = wejście na górny trzpień od wierzchu.
 */
export const torTasmy = (b: Bryla, rz: number, rn: number): Tor => {
  const kl = `t|${rz.toFixed(3)}|${rn.toFixed(3)}`
  const jest = TORY.get(kl)
  if (jest) return jest
  const { Z } = b
  const [lz, ly] = LIN_T
  const P = (dz: number, dy: number, r?: number): [number, number, number?] => [Z(lz + dz), (ly + dy) / 10, r]
  const sr = [P(2.2, -18.3, 0.35), P(-1.5, -7.6, 0.5), P(-0.35, 0, 0.3), P(-2.3, 5.4, 0.25), P(0.6, 9.4, 0.35)]
  const [Cd, Cg] = [trzpien(b, 'dol'), trzpien(b, 'gora')]
  const [pa, pb] = [sr[0], sr[sr.length - 1]] as unknown as P2[]
  const aD = [1, -1].map((zn) => stycznaDo(Cd, rz, pa, zn)).sort((x, y) => Math.sin(x) - Math.sin(y))[0]
  const aG = [1, -1].map((zn) => stycznaDo(Cg, rn, pb, zn)).sort((x, y) => Math.sin(y) - Math.sin(x))[0]
  const L1 = zaokr([[...naKole(Cd, rz, aD)], ...sr, [...naKole(Cg, rn, aG)]] as [number, number, number?][], 12) as P2[]
  const D = dlugosci(L1)
  const L = D[D.length - 1]
  // wałek prowadzący nad głowicą (r 3,4 mm): taśma idzie po jego wierzchu, zaokrąglenie toru nie może go ściąć
  const [wz, wy, WR] = [Z(lz + 1.4), (ly + 5.4) / 10, 0.358]
  const poWalku = ([z, y]: P2): P2 => {
    const r = Math.hypot(z - wz, y - wy)
    return r < WR && r > 0.01 ? [wz + ((z - wz) * WR) / r, wy + ((y - wy) * WR) / r] : [z, y]
  }
  return zapisz(kl, {
    L,
    druk: blisko(L1, D, [Z(lz), ly / 10]),
    p: (s) => (s <= 0 ? naKole(Cd, rz, aD + s / rz) : s >= L ? naKole(Cg, rn + (0.012 * (s - L)) / (2 * Math.PI * rn), aG + (s - L) / rn) : poWalku(naLamanej(L1, D, s))),
  })
}
