import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Blysk } from '../zd220/kableNakladki'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { CZERWONY, CZUJ, DROGA, ET_X, SZER, S_CZUJ, ZIELONY, type Drukarka } from './model'
import { Budowa, CZ, ZIEL, azK, cien, haslo, panel, scenaKoncowa, trzymaj, utworzFilm, wcis, zalane, zamknij, type Koniec, type St } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, INK, bezObudowy, kadry200, kalibracja200 } from './Zestaw200'
import type { Poza } from './Zasoby'

// ZT220: świecą dwie czerwone diody, chociaż etykiety są w środku.
// Motyw: światło diod. STATUS i SUPPLIES wychodzą z panelu jako dwa koła, stają nad drukarką i rozjeżdżając się otwierają wielkie słowo.
// Czerwień zalewa kadr dwoma kołami naraz, zielona jednym. Okrąg z diody SUPPLIES prowadzi kamerę do czujnika etykiet i tam zostaje:
// czerwony, gdy etykiety nie ma w wiązce, zielony, gdy jest. Każda zmiana sceny to okrąg z miejsca, o którym mowa.

const BIEL = '#FFFFFF'
const KR = ET_X + SZER
const BLAD = BLEDY.etykiety.st(0)
const PUSTO = 'M0 0Z'
const kolo = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
/** promień koła w chwili przejścia u 0..1 (u = 1 zasłania cały kadr z punktu x, y) */
const promien = (x: number, y: number, u: number) => Math.max(...[0, 1920].flatMap((a) => [0, 1080].map((b) => Math.hypot(a - x, b - y)))) * 1.02 * Easing.inOut(Easing.poly(2.4))(clamp01(u)) + 2

const Okr: React.FC<{ x: number; y: number; r: number; kol?: string; gr?: number; kr?: number; skos?: number }> = ({ x, y, r, kol = BIEL, gr = 12, kr = 1, skos = 0 }) =>
  r < 1 || kr <= 0 ? null : (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kr }}>
      <circle cx={x} cy={y} r={r} fill="none" stroke={kol} strokeWidth={gr} />
      {skos > 0 && <line x1={x - 0.707 * r} y1={y - 0.707 * r} x2={x - 0.707 * r + 1.414 * r * skos} y2={y - 0.707 * r + 1.414 * r * skos} stroke={kol} strokeWidth={gr} />}
    </svg>
  )

/** nowa scena wchodzi kołem (albo kilkoma naraz) z punktów P, liczonych w kadrze sceny pod spodem; brzeg koła jest obrysowany */
const okregiem = (B: Budowa, a: number, P: V3[], kadr: (t: number) => Kadr, o: { dl?: number; kol?: string } = {}) => {
  const { dl = 0.46, kol = BIEL } = o
  const kola = (t: number) => P.map((p) => {
    const [x, y] = naEkran(kadr(t), p)
    return { x, y, r: promien(x, y, (t - a) / dl) }
  })
  B.N.push({ od: a, doo: a + dl, el: (t) => (P.length > 1 ? null : <>{kola(t).map((q, i) => <Okr key={i} {...q} kol={kol} gr={lerp(26, 12, k(t, a, a + dl))} />)}</>) })
  return (t: number) => (t < a ? PUSTO : t >= a + dl ? null : kola(t).map((q) => kolo(q.x, q.y, q.r)).join(''))
}

/** ruch świateł z panelu: wy = wylot z diody, na = stoją nad drukarką, zb = zbiegają się, ot = zaczynają otwierać słowo, ko = słowo otwarte */
type Ruch = { wy: number; na: number; zb: number; ot: number; ko: number; kol: string; ile: 1 | 2 }
type Slowo = { M: { poz: V3; h: number; a: number; w: number } }
const PROM = 6
const swiatla = (d: Drukarka, c: Kadr, t: number, H: Budowa['H'], w: Slowo, r: Ruch) => {
  if (t < r.wy || t > r.ko + 0.24) return
  const { M } = w
  const u: V3 = [Math.cos(M.a), 0, -Math.sin(M.a)]
  const na = (x: number, dy = 0): V3 => [M.poz[0] + u[0] * x + 0.5 * Math.sin(M.a), M.poz[1] + dy, M.poz[2] + u[2] * x + 0.5 * Math.cos(M.a)]
  const z = k(t, r.zb, r.ot, IO)
  const x1 = k(t, r.ot, r.ko, IO)
  const kon = 1 - k(t, r.ko + 0.02, r.ko + 0.22, IN)
  ;[0, 3].forEach((i, j) => {
    if (r.ile === 1 && j && t < r.ot) return
    const zn = j ? 1 : -1
    const stoi = na(r.ile === 1 ? 0 : zn * 11.6, 1.7)
    const x = k(t, r.wy + 0.07 * j, r.na + 0.07 * j, IOQ)
    const y = 1 - x
    const L0 = H.LED(i)
    const L: V3 = [L0[0], L0[1], L0[2] + 0.5] // tuż przed panelem, żeby jego krzywizna nie ścinała koła
    const [p1, p2]: V3[] = [[L[0], L[1] + 4, L[2] + 13], [stoi[0] + 6 * Math.sin(M.a), stoi[1] + 9, stoi[2] + 26 * Math.cos(M.a)]]
    const lec = [0, 1, 2].map((q) => y * y * y * L[q] + 3 * y * y * x * p1[q] + 3 * y * x * x * p2[q] + x * x * x * stoi[q]) as V3
    const poz = t < r.zb ? lec : lerp3(stoi, na(zn * x1 * (M.w / 2 + 2.4)), t < r.ot ? z : 1)
    const pr = lerp(lerp(0.3, PROM, x), 0.95, z) * kon * k(t, r.wy, r.wy + 0.12, OUT)
    d.kola[i].g.children.forEach((m, q) => (m.renderOrder = q ? 21 : 20)) // po nadruku panelu, inaczej nadruk zasłania startujące koło
    d.kolo(i, poz, Math.max(0.011, pr), lerp(azK(c), M.a, k(x, 0.1, 0.9)), { kolor: BIEL, ik: r.kol, ikKr: 1 - k(z, 0.15, 0.6), nazwa: BIEL, nzKr: k(t, r.na - 0.1, r.na + 0.12) * (1 - k(z, 0, 0.25)), rn: PROM, kryc: kon > 0.01 ? 1 : 0 })
  })
}
/** wycinek kadru między dwoma światłami: w nim widać już słowo */
const otwarcie = (w: Slowo, kadr: (t: number) => Kadr, a: number, b: number) => (t: number) => {
  if (t < a) return PUSTO
  if (t >= b) return null
  const { M } = w
  const x = (M.w / 2 + 2.4) * k(t, a, b, IO)
  const [l, p] = [-1, 1].map((s) => naEkran(kadr(t), [M.poz[0] + s * x * Math.cos(M.a), M.poz[1], M.poz[2] - s * x * Math.sin(M.a)])[0])
  return `M${l.toFixed(1)} 0H${p.toFixed(1)}V1080H${l.toFixed(1)}Z`
}

/** szerokości słów w wysokościach wersalików (zmierzone czcionką filmu), żeby miejsce słowa było znane przed pierwszą klatką */
const SZER_SL: Record<string, number> = { 'BRAK ETYKIET': 9.682, KALIBRACJA: 8.506, GOTOWE: 5.951 }

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const { DP, PB: PB0, ED } = kadry200(H)
  const PB: V3 = [PB0[0] - 0.075 * DP, PB0[1], PB0[2]]
  const DWIE = [LED(0), LED(3)]
  const slowo = (tx: string, ref: Kadr, szer: number) => {
    const w = haslo({ tx, ref, gora: GORA200, szer })
    const M = w.miejsce({ szerHasla: () => SZER_SL[tx] } as unknown as Drukarka)
    return Object.assign(w, { M })
  }

  // ═════ 1–2. ZT220 drukuje i staje → dwie diody → dwa koła → BRAK ETYKIET → okrąg prowadzi do czujnika ═════
  const s2 = S(2)
  const s3 = S(3)
  const AL = T(1, 'świecą') - 0.04
  const cho = T(1, 'chociaż')
  const ety = T(1, 'etykiety')
  const FL = T(1, 'czerwone') + 0.3 // czerwień rusza z obu diod
  const brk = T(2, 'brak')
  const nie = T(2, 'nie')
  const rol = T(2, 'rolki')
  const wid = T(2, 'widzi', 2)
  const k1: Kl[] = [
    { t: 0, az: 24, el: 7, d: 116, cel: [0, 21.8, 0], fov: 28 },
    { t: 1.75, az: 11, el: 5, d: 106, cel: [0, 22.2, 0], fov: 28 },
    { t: AL + 0.12, az: -8, el: 4, d: 11.6, cel: [ED[0], ED[1] - 0.2, ED[2]], fov: 28 },
    { t: FL + 0.02, az: 2, el: 3, d: 9.8, cel: [ED[0], ED[1] - 0.2, ED[2]], fov: 28 },
    { t: cho + 0.5, az: 33, el: 8, d: 110, cel: [-0.4, 21.6, 0], fov: 28 },
    { t: s2 + 0.8, az: 38, el: 8, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: wid - 0.06, az: 42, el: 8, d: 106, cel: [0, 21.4, 0], fov: 28 },
    { t: T(2, 'to', 2) + 0.24, az: 46, el: 20, d: 24, cel: [-0.4, 10.9, 6.8], fov: 29 },
    { t: T(2, 'ten'), az: 37, el: 23, d: 15, cel: [-1.0, 10.6, 7.4], fov: 30 },
    { t: s3 + 0.5, az: 30, el: 23, d: 13.4, cel: [-1.2, 10.5, 7.5], fov: 30 },
  ]
  const kd1 = (t: number) => lot(t, k1)
  const REF = lot(brk + 0.8, k1, { dryf: 0 })
  const w0 = haslo({ tx: 'ZT220', ref: lot(1, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const w1 = slowo('BRAK ETYKIET', REF, 0.84)
  const R1: Ruch = { wy: FL + 0.16, na: FL + 0.92, zb: brk - 0.62, ot: brk - 0.1, ko: brk + 0.42, kol: CZERW, ile: 2 }
  const WYJ1 = wid - 0.12 // słowo schodzi, zanim ruszy kamera
  const p1 = (d: Drukarka, t: number, czer: boolean, sl: boolean): Kadr => {
    const c = kd1(t)
    panel(d, t < AL ? GOTOWA : BLAD)
    const p = bieg(t, 0.2, 1.9, 7)
    d.etykiety({ posuw: 11.4 + p, wystaje: 1.6 + p, druk: 'druk', ugiecie: 0.8 })
    const dr = k(t, cho - 0.08, cho + 0.6, IN)
    d.czesci.drzwi.position.x += 70 * dr
    d.czesci.drzwi.position.y -= 4 * dr
    d.czesci.drzwi.visible = dr < 1
    if (!czer) w0(d, c, t < AL ? 1 : 0, TUSZ)
    else {
      if (sl) w1(d, c, 1 - k(t, WYJ1 - 0.14, WYJ1), BIEL)
      swiatla(d, c, t, H, w1, R1)
    }
    return c
  }
  const p1c: Poza = (d, t) => { const c = p1(d, t, true, t >= R1.ko); return { kadr: c, ust: czerwono(cien(c)) } }
  B.ujecie({ od: 0, doo: FL + 0.7, poza: (d, t) => { const c = p1(d, t, false, false); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: FL, sc: okregiem(B, FL, DWIE, kd1, { dl: 0.62 }), poza: p1c })
  B.ujecie({ od: R1.ot, doo: R1.ko, sc: otwarcie(w1, kd1, R1.ot, R1.ko), poza: (d, t) => { const c = p1(d, t, true, true); return { kadr: c, ust: czerwono(cien(c)) } } })
  // pierścienie z obu diod
  const pier = (a: number, i: number, kol: string, r = 150, kd = kd1) => B.N.push({ od: a, doo: a + 0.6, el: (t) => <Blysk t={t} a={a} kadr={kd(t)} p={LED(i)} kol={kol} r={r} dl={0.58} /> })
  pier(T(1, 'dwie') - 0.02, 0, CZERWONY)
  pier(T(1, 'dwie') + 0.14, 3, CZERWONY)
  pier(T(1, 'czerwone') + 0.06, 0, CZERWONY, 210)
  pier(T(1, 'czerwone') + 0.06, 3, CZERWONY, 210)
  B.podpis('etykiety są w środku', [KR, 17.4, -14.6], ety + 0.2, R1.zb - 0.1, 330, -20, { poza: p1c })
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.2, 0.45, { dl: 1.7 })
  B.dz('wysun', AL - 0.3, 0.5)
  B.dz('lampka', AL, 1)
  B.dz('lampka', T(1, 'dwie') + 0.14, 0.6)
  B.dz('uderzenie', FL + 0.36, 1)
  B.dz('nasun', R1.na, 0.5)
  B.dz('wysun', cho + 0.34, 0.6)
  B.dz('klik', ety + 0.1, 0.4)
  B.dz('klik', R1.ot, 0.6)
  B.dz('uderzenie', R1.ko - 0.12, 0.9)

  // okrąg z diody SUPPLIES: na rolkę (przekreślona), potem na czujnik; tam się otwiera i widać jasne wnętrze
  const O0 = T(2, 'drukarka') + 0.06
  const O1 = nie + 0.02
  const O2 = wid + 0.06
  const O3 = T(2, 'tylko') + 0.3
  const O4 = O3 + 0.52
  const SR: V3 = [KR, 13.8, -9.8]
  const okrag = (t: number) => {
    const c = kd1(t)
    const [lx, ly] = naEkran(c, LED(3))
    const [rx, ry] = naEkran(c, SR)
    const rr = 1.1 * Math.abs(naEkran(c, [SR[0], SR[1] + 10.1, SR[2]])[1] - ry)
    const [cx, cy] = naEkran(c, CZ)
    if (t < O2) {
      const u = k(t, O0 + 0.1, O1, IO)
      return { x: lerp(lx, rx, u), y: lerp(ly, ry, u) - 120 * Math.sin(Math.PI * u), r: lerp(30 * k(t, O0 - 0.1, O0 + 0.12, SPR), rr, u) }
    }
    const u = k(t, O2, O3, IO)
    return { x: lerp(rx, cx, u), y: lerp(ry, cy, u), r: t < O3 ? lerp(rr, 48, u) : 48 + promien(cx, cy, (t - O3) / (O4 - O3)) }
  }
  const WJ = T(2, 'przechodzi') + 0.5 // etykieta w wiązce
  const p2: Poza = (d, t) => {
    bezObudowy(d)
    d.glowica.visible = d.kalka.visible = d.prowadnica.visible = d.wieszak.visible = false
    const x = k(t, T(2, 'przechodzi') - 0.1, WJ, IOQ)
    d.etykiety({ posuw: 11.4, wystaje: 3, bok: 15 * (1 - x), druk: 'puste', od: -9 + S_CZUJ + 3 })
    d.rolka.visible = false
    d.tasma.g.visible = d.wydruk.g.visible = x > 0
    const jest = t > WJ - 0.04 ? 1 : 0
    d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest)
    const c = kd1(t)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: O3, doo: s3 + 0.5, sc: (t) => { const o = okrag(t); return t < O3 ? PUSTO : t >= O4 ? null : kolo(o.x, o.y, o.r) }, poza: p2 })
  B.N.push({ od: O0 - 0.1, doo: O4, el: (t) => { const o = okrag(t); return <Okr {...o} gr={14} skos={k(t, nie + 0.16, nie + 0.4, OUT) * (1 - k(t, O2 - 0.1, O2 + 0.06))} /> } })
  /** mały okrąg wokół wiązki czujnika: czerwony = brak etykiety, zielony = jest */
  const znak = (od: number, doo: number, zm: number, kd: (t: number) => Kadr, r = 62) => {
    B.N.push({
      od,
      doo,
      el: (t) => {
        const c = kd(t)
        const [x, y] = naEkran(c, [CZ[0], CZ[1] + 0.05, CZ[2]])
        return (
          <>
            <Okr x={x} y={y} r={r * k(t, od, od + 0.24, SPR) * (1 + 0.16 * Math.max(0, drga(t, zm, 2.2, 6)))} kol={t >= zm ? ZIELONY : CZERWONY} gr={11} kr={1 - k(t, doo - 0.14, doo)} />
            <Blysk t={t} a={zm} kadr={c} p={CZ} kol={ZIELONY} r={260} dl={0.6} />
          </>
        )
      },
    })
    B.dz('lampka', zm, 0.8)
  }
  znak(O4 - 0.04, s3 - 0.02, WJ - 0.04, kd1)
  B.podpis('rolki nie widzi', [KR, 7.4, -4.6], rol - 0.16, wid + 0.02, 500, 70, { poza: p1c })
  B.podpis('czujnik etykiet', [CZ[0], CZ[1] + 0.3, CZ[2]], T(2, 'ten') - 0.02, s3 - 0.1, 470, -270, { poza: p2 })
  B.dz('wysun', O1 - 0.2, 0.5)
  B.dz('klik', nie + 0.3, 0.7)
  B.dz('szum', O3 - 0.1, 0.5)
  B.dz('nasun', WJ - 0.24, 0.6)

  // ═════ 3–4. Pokrywa, głowica, etykiety w szczelinę, prowadnica ═════
  const s4 = S(4)
  const s5 = S(5)
  const otw = T(3, 'otwórz')
  const pod = T(3, 'podnieś')
  const wsu = T(4, 'wsuń')
  const szc = T(4, 'szczelinę')
  const sam = T(4, 'samego')
  const KONC = T(4, 'końca') + 0.06
  const dos = T(4, 'dosuń')
  const pro = T(4, 'prowadnicę')
  const DOT = T(4, 'dotykała') + 0.06
  const odst = (t: number) => lerp(lerp(34, 2.4, k(t, dos - 0.14, pro + 0.2, OUT)), 0, k(t, T(4, 'tylko') - 0.06, DOT, IO))
  const k4: Kl[] = [
    { t: s3 - 0.05, az: 64, el: 9, d: 116, cel: [0, 18, 0], fov: 28 },
    { t: otw + 0.62, az: 40, el: 12, d: 128, cel: [0, 23, 0], fov: 28 },
    { t: pod + 0.1, az: 50, el: 15, d: 78, cel: [1, 17.6, 8], fov: 28 },
    { t: T(3, 'głowicę') + 0.4, az: 60, el: 14, d: 50, cel: [0.8, 15.4, 11], fov: 28 },
    { t: T(3, 'gorąca'), az: 54, el: 12, d: 44, cel: [0.8, 15.2, 12], fov: 28 },
    { t: wsu + 0.2, az: 42, el: 25, d: 44, cel: [2.4, 12.6, 9.6], fov: 28 },
    { t: sam, az: 33, el: 24, d: 23, cel: [0.2, 10.9, 8.2], fov: 28 },
    { t: KONC + 0.1, az: 30, el: 25, d: 18.5, cel: [-0.6, 10.7, 7.9], fov: 28 },
    { t: dos + 0.2, az: 12, el: 44, d: 40, cel: [1.6, 11.6, 10], fov: 28 },
    { t: DOT, az: 20, el: 38, d: 30, cel: [3.4, 11.4, 10.4], fov: 28 },
    { t: s5 + 0.4, az: 24, el: 36, d: 28, cel: [3.6, 11.4, 10.4], fov: 28 },
  ]
  const kd4 = (t: number) => lot(t, k4)
  B.ujecie({
    od: s3 - 0.02,
    sc: okregiem(B, s3 - 0.02, [CZ], kd1, { kol: ZIELONY }),
    poza: (d, t) => {
      const c = kd4(t)
      panel(d, BLAD)
      d.otworz(k(t, otw - 0.06, otw + 0.6, IOQ) + 0.012 * drga(t, otw + 0.6, 5, 7))
      const gl = k(t, pod + 0.34, pod + 0.62, SPR) + 0.024 * drga(t, pod + 0.6, 7, 8)
      d.dzwignia.rotation.x = 1.35 * k(t, pod + 0.02, pod + 0.36, IO)
      d.glowica.rotation.x = -0.5 * gl
      d.barwiaca({ kat: 0.5 * gl })
      const wy = k(t, wsu - 0.34, wsu + 0.16, IO)
      const we = k(t, wsu + 0.24, szc + 0.24, IO) * 0.87 + 0.13 * k(t, sam - 0.12, KONC, IN)
      const b = 2.1 + 8.4 * wy * (1 - we) - 2.1 * we
      const r = lerp(2.1, 0, we)
      d.etykiety({ posuw: 11.4, wystaje: 3, bok: r, bokS: (s) => (b - r) * k(s, -DROGA + 1, -DROGA + 7), druk: 'puste', podnies: 1.6 * k(t, wsu - 0.34, wsu, OUT) * (1 - k(t, szc + 0.16, szc + 0.56)) })
      const jest = k(t, KONC - 0.06, KONC + 0.03)
      d.swiatlo(jest > 0.5 ? ZIELONY : CZERWONY, 1, jest, 1, 0)
      // żeby było widać szczelinę, głowica i taśma barwiąca odjeżdżają w górę
      const u = k(t, wsu - 0.62, wsu + 0.12, IN)
      for (const g of [d.glowica, d.kalka, d.blona.g, d.rolkaK, d.gilza]) g.position.y += 46 * u
      if (u >= 1) d.glowica.visible = d.kalka.visible = d.rolkaK.visible = d.gilza.visible = d.blona.g.visible = false
      d.prowadnica.visible = t > dos - 0.14 || t < wsu + 0.1
      d.prowadnica.position.x = KR + (t < sam ? 2.4 + 50 * k(t, wsu - 0.5, wsu + 0.08, IN) : odst(t)) + 0.05 * Math.abs(drga(t, DOT, 8, 9))
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  znak(szc + 0.1, dos + 0.1, KONC, kd4, 58)
  B.napis('głowica może być gorąca', T(3, 'może') - 0.2, wsu - 0.1)
  B.napis('w szczelinę czujnika', szc - 0.2, sam - 0.18)
  B.napis('do samego końca', sam - 0.1, dos - 0.16)
  B.podpis('prowadnica', (t) => [KR + odst(t) + 0.3, 12, 11.4], pro + 0.1, T(4, 'tylko') - 0.06, 200, -280)
  B.napis('tylko dotyka', DOT - 0.06, s5 - 0.02)
  B.dz('szum', s3 + 0.1, 0.4)
  B.dz('pokrywa', otw + 0.14, 0.7)
  B.dz('dzwignia', pod + 0.36, 0.9)
  B.dz('wysun', wsu - 0.2, 0.4)
  B.dz('nasun', szc, 0.7)
  B.dz('klik', KONC, 1)
  B.dz('szum', dos, 0.4)
  B.dz('nasun', pro + 0.2, 0.5)
  B.dz('klik', DOT, 0.9)

  // ═════ 5. Kurz w czujniku: w ciemności świeci tylko wiązka, po przedmuchaniu wraca zielony okrąg ═════
  const s6 = S(6)
  const kur = T(5, 'kurz')
  const wyd = T(5, 'wydmuchaj')
  const k5: Kl[] = [
    { t: s5 - 0.1, az: 26, el: 22, d: 16, cel: [-1.3, 10.6, 7.5], fov: 30 },
    { t: kur, az: 50, el: 15, d: 8.8, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd - 0.05, az: 60, el: 13, d: 7.9, cel: [-1.7, 10.4, 7.5], fov: 30 },
    { t: wyd + 0.8, az: 66, el: 15, d: 10.4, cel: [-1.3, 10.45, 7.5], fov: 30 },
    { t: s6 + 0.4, az: 52, el: 19, d: 12, cel: [-1.1, 10.5, 7.5], fov: 30 },
  ]
  const kd5 = (t: number) => lot(t, k5)
  const WROT = T(5, 'powietrzem') + 0.2
  B.ujecie({
    od: s5 - 0.02,
    doo: s6 + 0.5,
    sc: okregiem(B, s5 - 0.02, [CZ], kd4),
    poza: (d, t) => {
      d.obudowa(false)
      d.glowica.visible = d.kalka.visible = d.rolka.visible = d.wieszak.visible = d.mech.visible = d.prowadnica.visible = false
      const b = k(t, wyd + 0.02, wyd + 0.72, (x) => x)
      d.ustawKurz(t < wyd + 0.8 ? 0.4 + 0.6 * k(t, s5, kur, (x) => x) : 0, t, b)
      const e = k(t, WROT - 0.4, WROT, IOQ)
      d.etykiety({ posuw: 11.4, wystaje: -6, bok: 9 * (1 - e), druk: 'puste' })
      d.wydruk.g.visible = d.rolka.visible = false
      d.tasma.g.visible = e > 0
      const jest = t > WROT - 0.05 ? 1 : 0
      d.swiatlo(jest ? ZIELONY : CZERWONY, lerp(0.35, 1, k(t, wyd + 0.1, wyd + 0.5)), jest)
      const r = k(t, wyd - 0.4, wyd - 0.04, OUT) - k(t, wyd + 0.72, wyd + 1.0, IN)
      d.rurka.visible = r > 0.001
      d.rurka.position.set(lerp(9, 0.5, r), CZUJ.y + 0.06, CZUJ.z + 0.35)
      d.rurka.rotation.set(0, -0.2, 0.05)
      const c = kd5(t)
      return { kadr: c, ust: zalane(INK, { ...cien(c), podloga: false }) }
    },
  })
  znak(WROT - 0.5, s6 - 0.02, WROT - 0.04, kd5, 92)
  B.podpis('kurz w czujniku', [-2.1, 10.2, 7.7], kur - 0.06, wyd - 0.14, 430, -270)
  B.napis('sprężone powietrze', T(5, 'sprężonym') - 0.06, s6 - 0.04)
  B.dz('uderzenie', s5 + 0.16, 0.6)
  B.dz('powietrze', wyd + 0.03, 0.9)
  B.dz('wysun', WROT - 0.2, 0.5)

  // ═════ 6–7. Głowica w dół, PAUSE, okręgi chowają się w diodach; potem diody wracają i otwierają KALIBRACJA ═════
  const s7 = S(7)
  const s8 = S(8)
  const Z1 = T(6, 'głowicę') + 0.34
  const N1 = T(6, 'pauzy') + 0.12
  const ZG = N1 + 0.24 // diody gasną
  const dru = T(6, 'drukuj')
  const R7 = T(7, 'diody') + 0.06
  const skl = T(7, 'skalibruj')
  const HOLD = T(7, 'pauzy') + 0.3
  const PUSC = HOLD + 2
  const k6: Kl[] = [
    { t: s6 - 0.1, az: 58, el: 15, d: 48, cel: [2, 14.8, 10], fov: 30 },
    { t: Z1 - 0.04, az: 48, el: 13, d: 38, cel: [2.6, 14.8, 12], fov: 30 },
    { t: N1 - 0.24, az: -8, el: 5, d: DP, cel: PB, fov: 28 },
    { t: dru - 0.05, az: 2, el: 4, d: DP * 0.94, cel: PB, fov: 28 },
    { t: dru + 0.72, az: 12, el: 6, d: 78, cel: [-1, 17.6, 4], fov: 28 },
    { t: R7 + 0.1, az: 9, el: 6, d: 74, cel: [-1.4, 18.2, 4], fov: 28 },
    { t: skl + 0.3, az: 4, el: 5, d: 108, cel: [0, 22.4, 0], fov: 28 },
    { t: skl + 1.2, az: 0, el: 5, d: 105, cel: [0, 22.4, 0], fov: 28 },
    { t: HOLD - 0.06, az: -6, el: 5, d: DP, cel: PB, fov: 28 },
    { t: PUSC + 0.4, az: 4, el: 4, d: DP * 0.94, cel: PB, fov: 28 },
  ]
  const kd6 = (t: number) => lot(t, k6)
  const w7 = slowo('KALIBRACJA', lot(skl + 0.8, k6, { dryf: 0 }), 0.74)
  const R_7: Ruch = { wy: R7 + 0.1, na: R7 + 0.62, zb: skl - 0.14, ot: skl + 0.18, ko: skl + 0.56, kol: CZERW, ile: 2 }
  const WYJ7 = skl + 1.3
  const st7 = (t: number): St[] => (t < ZG ? BLAD : t < R7 ? GOTOWA : t < PUSC ? BLAD : t < PUSC + 0.24 ? ['y', 'y', null, 'y', null] : [null, 'y', null, null, null])
  const p6 = (d: Drukarka, t: number, czer: boolean, sl: boolean): Kadr => {
    const c = kd6(t)
    panel(d, st7(t))
    const op = zamknij(d, t, s6 + 0.12, Z1)
    d.barwiaca({ kat: 0.5 * op })
    d.otworz(1 - k(t, Z1 + 0.06, Z1 + 0.6, IOQ))
    d.wcisnij(0, Math.max(wcis(t, N1), trzymaj(t, HOLD, PUSC)))
    d.wcisnij(2, trzymaj(t, HOLD, PUSC))
    const p = bieg(t, dru + 0.1, R7 + 0.02, 13)
    d.etykiety({ posuw: 11.4 + p, wystaje: Math.min(14, -0.2 + p), druk: t > dru ? 'druk' : 'puste', ugiecie: 0.85 })
    if (czer) {
      if (sl) w7(d, c, 1 - k(t, WYJ7 - 0.14, WYJ7), BIEL)
      swiatla(d, c, t, H, w7, R_7)
    }
    return c
  }
  B.ujecie({ od: s6 - 0.02, doo: R7 + 0.5, sc: okregiem(B, s6 - 0.02, [CZ], kd5, { kol: ZIELONY }), poza: (d, t) => { const c = p6(d, t, false, false); return { kadr: c, ust: jasno(cien(c)) } } })
  B.ujecie({ od: R7, doo: PUSC + 0.8, sc: okregiem(B, R7, DWIE, kd6, { dl: 0.46 }), poza: (d, t) => { const c = p6(d, t, true, t >= R_7.ko); return { kadr: c, ust: czerwono(cien(c)) } } })
  B.ujecie({ od: R_7.ot, doo: R_7.ko, sc: otwarcie(w7, kd6, R_7.ot, R_7.ko), poza: (d, t) => { const c = p6(d, t, true, true); return { kadr: c, ust: czerwono(cien(c)) } } })
  // okręgi wokół czerwonych diod: po naciśnięciu PAUSE ściągają się do diod i gasną razem z nimi
  B.N.push({
    od: N1 - 0.62,
    doo: ZG + 0.04,
    el: (t) => <>{DWIE.map((p, i) => { const [x, y] = naEkran(kd6(t), p); return <Okr key={i} x={x} y={y} r={66 * k(t, N1 - 0.6 + 0.08 * i, N1 - 0.32 + 0.08 * i, SPR) * (1 - k(t, N1 + 0.04, ZG, IN))} kol={CZERWONY} gr={11} /> })}</>,
  })
  pier(ZG, 0, ZIELONY, 170, kd6)
  B.R.push({ i: 0, od: N1 - 0.08, doo: N1 + 0.12 }, { i: 0, od: HOLD, doo: PUSC }, { i: 2, od: HOLD, doo: PUSC })
  B.napis('PAUSE', N1 - 0.34, T(6, 'czerwone') - 0.12, { x: 1540, y: 480, rozm: 96 })
  B.napis('czerwone diody zgasły', T(6, 'czerwone') - 0.04, dru - 0.08)
  B.napis('PAUSE + CANCEL', T(7, 'pauzy') - 0.1, PUSC + 0.02, { x: 1540, y: 470, rozm: 66 })
  B.napis('2 sekundy', T(7, 'dwie') - 0.08, PUSC + 0.02, { x: 1540, y: 600, rozm: 66 })
  B.dz('dzwignia', Z1, 0.9)
  B.dz('pokrywa', Z1 + 0.5, 0.6)
  B.dz('dotyk', N1, 1)
  B.dz('klik', N1 + 0.02, 0.8)
  B.dz('lampka', ZG, 0.9)
  B.dz('szum', dru + 0.3, 0.4)
  B.dz('druk', dru + 0.1, 0.45, { dl: R7 - dru - 0.1 })
  B.dz('lampka', R7, 1)
  B.dz('uderzenie', R7 + 0.3, 0.9)
  B.dz('klik', R_7.ot, 0.6)
  B.dz('uderzenie', R_7.ko - 0.12, 0.8)
  B.dz('szum', HOLD - 0.5, 0.4)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.5)
  B.dz('klik', PUSC, 0.7)

  // ═════ 8–9. Kalibracja: panel z diodami stoi obok drukarki ═════
  const s10 = S(10)
  const MOC = s10 + 0.5
  const K = {
    a: PUSC + 0.12,
    zde: T(8, 'zdejmij'),
    wsu: T(8, 'wsuń'),
    pd: T(8, 'podkład') + 0.12,
    wyj: T(8, 'wyjmij'),
    zb: T(8, 'głowicę') + 0.3,
    n1: T(8, 'pauzę') + 0.1,
    kon: S(9) + 0.1,
    etk: T(9, 'etykietę') + 0.3,
    zal: T(9, 'załóż'),
    zc: T(9, 'głowicę') + 0.3,
    n2: T(9, 'pauzę') + 0.1,
    b: MOC + 0.9, // okienko stoi, aż zaleje je zieleń
  }
  const n0 = B.N.length
  const kal = kalibracja200(B, K, {
    sc: okregiem(B, K.a, [H.GUZ(2)], kd6),
    napisy: [
      ['odklej kilka etykiet', K.zde - 0.04, K.wsu - 0.1],
      ['sam podkład w czujniku', K.wsu + 0.02, K.wyj - 0.1],
      ['bez taśmy barwiącej', K.wyj - 0.02, T(8, 'zamknij') - 0.06],
      ['głowica w dół', T(8, 'zamknij') + 0.04, K.n1 - 0.3],
      ['PAUSE', K.n1 - 0.2, K.kon - 0.16],
      ['etykieta w czujniku', K.kon + 0.08, K.zal - 0.14],
      ['taśma z powrotem', K.zal - 0.04, T(9, 'zamknij') - 0.06],
      ['głowica w dół', T(9, 'zamknij') + 0.04, T(9, 'jeszcze') - 0.02],
      ['jeszcze raz PAUSE', T(9, 'jeszcze') + 0.1, s10 - 0.06],
    ],
  })
  const okno = B.U[B.U.length - 1].poza // panel w okienku
  const blyskO = (a: number, i: number, kol: string) => B.N.push({ od: a, doo: a + 0.6, poza: okno, el: (t, c) => <Blysk t={t} a={a} kadr={c} p={LED(i)} kol={kol} r={74} dl={0.56} /> })
  blyskO(K.a + 0.56, 1, '#FFC21A')
  blyskO(K.n1 + 0.14, 3, '#FFC21A')
  blyskO(K.kon + 0.04, 1, '#FFC21A')
  blyskO(K.n2 + 0.12, 0, ZIELONY)
  B.N.push({ od: K.etk - 0.02, doo: K.etk + 0.6, poza: kal.poza, el: (t, c) => <Blysk t={t} a={K.etk - 0.02} kadr={c} p={CZ} kol={ZIELONY} r={200} dl={0.58} /> })
  B.dz('lampka', K.n1 + 0.14, 0.6)
  B.dz('lampka', K.n2 + 0.12, 0.9)

  // ═════ 10–11. Zielone koło z diody STATUS, GOTOWE; potem dwie czerwone diody i okrąg do czujnika ═════
  const s11 = S(11)
  const got = T(10, 'gotowe')
  const A11 = T(11, 'czerwone') + 0.02
  const czu = T(11, 'czujnik')
  const moz = T(11, 'może')
  const zgl = T(11, 'zgłoś')
  const X11 = czu - 0.22
  const k10: Kl[] = [
    { t: MOC - 0.05, az: -24, el: 7, d: 42, cel: [-6.4, 22.6, 18], fov: 28 },
    { t: T(10, 'zielony') + 0.1, az: -16, el: 6, d: 36, cel: [-6.8, 23, 18], fov: 28 },
    { t: got - 0.1, az: 12, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: s11 + 0.2, az: 18, el: 6, d: 104, cel: [0, 22.2, 0], fov: 28 },
    { t: A11 + 0.9, az: 30, el: 8, d: 106, cel: [0, 21.8, 0], fov: 28 },
    { t: X11, az: 34, el: 8, d: 104, cel: [0, 21.6, 0], fov: 28 },
    { t: X11 + 0.8, az: 40, el: 16, d: 20, cel: [-0.2, 12, 7.6], fov: 30 },
    { t: zgl + 0.4, az: 27, el: 17, d: 17.4, cel: [0, 13, 7.6], fov: 30 },
  ]
  const kd10 = (t: number) => lot(t, k10)
  const w10 = slowo('GOTOWE', lot(got + 0.6, k10, { dryf: 0 }), 0.7)
  const w11 = slowo('BRAK ETYKIET', lot(X11 - 0.4, k10, { dryf: 0 }), 0.84) // tylko miejsce, w którym stają oba światła
  const R10: Ruch = { wy: MOC + 0.4, na: T(10, 'status') + 0.04, zb: got - 0.06, ot: got + 0.12, ko: got + 0.42, kol: ZIEL, ile: 1 }
  const R11: Ruch = { wy: A11 + 0.12, na: A11 + 0.72, zb: X11 + 0.02, ot: X11 + 0.3, ko: X11 + 0.31, kol: CZERW, ile: 2 }
  const WYJ10 = A11 - 0.02
  const p10 = (d: Drukarka, t: number, czer: boolean, sl: boolean): Kadr => {
    const c = kd10(t)
    panel(d, t > A11 ? BLAD : GOTOWA)
    const p = bieg(t, R10.wy + 0.3, A11 + 0.05, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(14, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    if (!czer) {
      if (sl) w10(d, c, 1 - k(t, WYJ10 - 0.14, WYJ10), BIEL)
      swiatla(d, c, t, H, w10, R10)
    } else swiatla(d, c, t, H, w11, R11)
    return c
  }
  // zielone koło rusza z diody STATUS w okienku; ramka okienka chowa się pod kołem
  const nic = { dioda: () => {}, wcisnij: () => {} } as unknown as Drukarka
  const zieleni = okregiem(B, MOC, [LED(0)], (t) => okno(nic, t).kadr, { dl: 0.5 })
  for (const n of B.N.slice(n0)) {
    if (n.doo !== K.b) continue
    const el = n.el
    n.el = (t, c) => {
      const p = zieleni(t)
      return p === null ? null : t < MOC ? el(t, c) : <div style={{ position: 'absolute', inset: 0, clipPath: `path(evenodd, "M0 0H1920V1080H0Z${p}")` }}>{el(t, c)}</div>
    }
  }
  B.ujecie({ od: MOC, doo: A11 + 0.6, sc: zieleni, poza: (d, t) => { const c = p10(d, t, false, t >= R10.ko); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: R10.ot, doo: R10.ko, sc: otwarcie(w10, kd10, R10.ot, R10.ko), poza: (d, t) => { const c = p10(d, t, false, true); return { kadr: c, ust: zalane(ZIEL, cien(c)) } } })
  B.ujecie({ od: A11, doo: X11 + 1.2, sc: okregiem(B, A11, DWIE, kd10, { dl: 0.5 }), poza: (d, t) => { const c = p10(d, t, true, false); return { kadr: c, ust: czerwono(cien(c)) } } })
  pier(MOC + 0.36, 0, BIEL, 190, kd10)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.2, 1)
  B.dz('klik', R10.ot, 0.6)
  B.dz('uderzenie', R10.ko - 0.1, 0.9)
  B.dz('druk', R10.wy + 0.3, 0.4, { dl: A11 - R10.wy - 0.3 })
  B.dz('lampka', A11, 1)
  B.dz('uderzenie', A11 + 0.3, 0.8)

  // okrąg z diody SUPPLIES znów prowadzi do czujnika
  const Q3 = X11 + 0.42
  const Q4 = Q3 + 0.5
  const UNIES = 3.6
  const okrag2 = (t: number) => {
    const c = kd10(t)
    const [lx, ly] = naEkran(c, LED(3))
    const [cx, cy] = naEkran(c, CZ)
    const u = k(t, X11 - 0.1, Q3, IO)
    return { x: lerp(lx, cx, u), y: lerp(ly, cy, u), r: t < Q3 ? 48 * k(t, X11 - 0.3, X11 - 0.08, SPR) : 48 + promien(cx, cy, (t - Q3) / (Q4 - Q3)) }
  }
  const uni = (t: number) => UNIES * k(t, moz + 0.02, T(11, 'uszkodzony') + 0.16, IO)
  B.ujecie({
    od: Q3,
    sc: (t) => { const o = okrag2(t); return t < Q3 ? PUSTO : t >= Q4 ? null : kolo(o.x, o.y, o.r) },
    poza: (d, t) => {
      bezObudowy(d)
      d.glowica.visible = d.kalka.visible = d.prowadnica.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 11.4, wystaje: 3, druk: 'puste' })
      d.rolka.visible = false
      d.czujnik.position.y += uni(t) + 0.05 * Math.sin(t * 2.2)
      d.swiatlo(CZERWONY, 0)
      const c = kd10(t)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, cien: 0.2 }) }
    },
  })
  B.N.push({ od: X11 - 0.3, doo: Q4, el: (t) => <Okr {...okrag2(t)} gr={14} /> })
  B.podpis('czujnik do sprawdzenia', (t) => [-0.4, CZUJ.y + 0.7 + uni(t), CZUJ.z + 0.3], moz + 0.3, zgl - 0.12, 420, -150)
  B.dz('szum', X11 + 0.2, 0.5)
  B.dz('wysun', moz + 0.3, 0.6)
  const q = { zgl, ad: T(11, 'serwis'), li: T(11, 'link') }
  scenaKoncowa(B, { ...q, p: [CZ[0], CZ[1] + UNIES, CZ[2]] })
  return q
}

export const Zt220BrakEtykiet = utworzFilm('ZT220', film)
