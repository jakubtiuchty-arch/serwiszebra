import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { CZERWONY } from './model'
import { Docisk, blokada, rozstaw, uniesEt } from './ruchyA'
import { ROZMIAR, monitorOkien, warstwa } from './okna'
import { pasek, type Rzad } from './pasDruku'
import { ZIEL, ZOLTE, blyskG, bl, czujnikNa, haslo, kl, led, nazwaNaStart, miesz, nadCzujnikiem, oknoSlowa, otworzKlape, pktTasmy, scenaKoncowa, swiatlo, trzymaj, uniesTasme, utworzFilm, zalane, zamknijKlape, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Drukarka pomija co drugą etykietę (GK420d, GK420t, GC420d, GC420t).
// Motyw: wstęga etykiet zadrukowana, pusta, zadrukowana, pusta. Pusta etykieta jest oknem, przez które otwiera się następna scena,
// a klamra przy brzegu taśmy pokazuje, co drukarka uważa za jedną etykietę: najpierw dwie naraz, po kalibracji każdą osobno.
// Na końcu nie ma już pustej etykiety. Kalibracja według instrukcji Zebry: przycisk wysuwu do drugiej grupy mignięć (1–4 etykiety),
// po czwartej grupie wracają ustawienia fabryczne, po siódmej rusza kalibracja ręczna (etykiety z nadrukiem). Czujniki zamocowane na stałe.

const CO_DRUGA: Rzad[] = [0, null]

// ───────────────────────── punkty na taśmie i okno z etykiety ─────────────────────────

const X_ET = SZER / 2 - 0.2
/** obrys etykiety, której przód leży w s1, a tył w s0 (cm od wylotu); [punkt, miejsce w kadrze docelowym 0..1] */
const obrysEt = (H: Sprzet, s0: number, s1: number): [V3, number, number][] => {
  const L: [V3, number, number][] = []
  const N = 14
  for (let i = 0; i <= N; i++) L.push([pktTasmy(H, lerp(s0, s1, i / N), -X_ET, 0.02), 0, i / N])
  for (let i = N; i >= 0; i--) L.push([pktTasmy(H, lerp(s0, s1, i / N), X_ET, 0.02), 1, i / N])
  return L
}
/** nowa scena otwiera się z etykiety: okno rośnie od jej środka do obrysu, a potem do brzegów kadru */
const okno = (P: [V3, number, number][], kadr: (t: number) => Kadr, a: number, dl = 0.44): Ujecie['sc'] => (t) => {
  const u = (t - a) / dl
  if (u >= 1) return null
  if (u <= 0) return 'M0 0Z'
  const c = kadr(t)
  const E = P.map(([p]) => naEkran(c, p))
  const sx = E.reduce((s, p) => s + p[0], 0) / E.length
  const sy = E.reduce((s, p) => s + p[1], 0) / E.length
  const w = k(u, 0, 0.34, OUT)
  const v = k(u, 0.22, 1, IOQ)
  return `M${E.map(([x, y], i) => {
    const X = lerp(sx + (x - sx) * w, lerp(-60, 1980, P[i][1]), v)
    const Y = lerp(sy + (y - sy) * w, lerp(-60, 1140, P[i][2]), v)
    return `${X.toFixed(1)} ${Y.toFixed(1)}`
  }).join('L')}Z`
}
/** kolejne wysunięcia o jedną etykietę zaczynające się w chwilach A (cm) */
const skoki = (t: number, A: number[], dl = 0.4) => A.reduce((s, a) => s + SKOK * k(t, a, a + dl, (x) => (x < 0.2 ? (x * x) / 0.32 : x > 0.8 ? 1 - ((1 - x) * (1 - x)) / 0.32 : 0.125 + ((x - 0.2) * 0.75) / 0.6)), 0)

// ───────────────────────── nakładki ─────────────────────────

const d1 = (v: number) => v.toFixed(1)
/**
 * Klamra przy prawym brzegu taśmy od s0 do s1: kreska rośnie od środka, na końcach ząbki sięgają brzegu taśmy.
 * tx = opis na płytce obok, dx = odsunięcie płytki w px.
 */
const Klamra: React.FC<{ H: Sprzet; t: number; od: number; doo: number; kadr: Kadr; s0: number; s1: number; kol: string; tx?: string; txOd?: number; dx?: number; bok?: number; gr?: number; rozm?: number }> = ({ H, t, od, doo, kadr, s0, s1, kol, tx, txOd = od, dx = 40, bok = 0.75, gr = 9, rozm = 46 }) => {
  if (t < od || t > doo + 0.16) return null
  const u = k(t, od, od + 0.34, OUT)
  const p = (s: number, x: number) => naEkran(kadr, pktTasmy(H, s, x, 0.02))
  const sr = (s0 + s1) / 2
  const [a, b] = [lerp(sr, s0, u), lerp(sr, s1, u)]
  const L = Array.from({ length: 25 }, (_, i) => p(lerp(a, b, i / 24), SZER / 2 + bok))
  const z = (s: number) => [p(s, SZER / 2 + 0.12), p(s, SZER / 2 + bok + 0.22)]
  const dr = [L, z(a), z(b)].map((q) => `M${q.map(([x, y]) => `${d1(x)} ${d1(y)}`).join('L')}`).join('')
  const [mx, my] = p(sr, SZER / 2 + bok)
  const w = k(t, txOd, txOd + 0.22, SPR)
  return (
    <div style={{ opacity: k(t, od, od + 0.08) * (1 - k(t, doo, doo + 0.14, IN)) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path d={dr} fill="none" stroke="#FFFFFF" strokeWidth={gr + 7} strokeLinecap="round" strokeLinejoin="round" />
        <path d={dr} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {tx && t >= txOd && (
        <div style={{ position: 'absolute', left: mx + dx, top: my, transform: `translate(0,-50%) scale(${lerp(0.82, 1, w)})`, transformOrigin: '0 50%', opacity: clamp01(w * 3), background: '#FFFFFF', color: TUSZ, borderRadius: 16, padding: '7px 24px 11px', fontSize: rozm, fontWeight: 650, letterSpacing: '-0.022em', whiteSpace: 'nowrap' }}>{tx}</div>
      )}
    </div>
  )
}
/** linia wymiarowa przerwy: dwie kreski przy brzegach etykiet i strzałki skierowane do siebie */
const Przerwa: React.FC<{ H: Sprzet; t: number; od: number; doo: number; kadr: Kadr; s: number; kol?: string }> = ({ H, t, od, doo, kadr, s, kol = TUSZ }) => {
  if (t < od || t > doo + 0.16) return null
  const u = k(t, od, od + 0.26, OUT)
  const p = (q: number, x: number) => naEkran(kadr, pktTasmy(H, s + q, x, 0.02))
  const X = SZER / 2
  const kr = (P: number[][]) => `M${P.map(([x, y]) => `${d1(x)} ${d1(y)}`).join('L')}`
  const L: string[] = []
  for (const z of [-1, 1]) {
    L.push(kr([p(0.15 * z, X + 0.15), p(0.15 * z, X + 0.15 + 1.5 * u)]))
    const g = lerp(1.5, 0.2, u) * z
    L.push(kr([p(g + 1.15 * z, X + 1.1), p(g, X + 1.1)]), kr([p(g + 0.36 * z, X + 0.8), p(g, X + 1.1), p(g + 0.36 * z, X + 1.4)]))
  }
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.08) * (1 - k(t, doo, doo + 0.14, IN)) }}>
      <path d={L.join('')} fill="none" stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      <path d={L.join('')} fill="none" stroke={kol} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
/**
 * Mignięcia diody na małej wstędze etykiet: na pierwszej jedna kropka, na drugiej dwie i tak dalej. G = chwile błysków.
 * puk = chwila zielonego pierścienia na drugiej etykiecie (puszczenie przycisku), zly = chwila przekreślenia ostatniej.
 */
const Wstazka: React.FC<{ t: number; od: number; doo: number; G: number[][]; puk?: number; zly?: number; y?: number }> = ({ t, od, doo, G, puk = 1e6, zly, y = 188 }) => {
  if (t < od || t > doo) return null
  const [R, W, g0] = G.length > 3 ? [22, 236, 12] : [27, 252, 16]
  const we = k(t, od, od + 0.3, OUT)
  return (
    <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) translateX(${(1 - we) * -120}px)`, opacity: k(t, od, od + 0.14) * (1 - k(t, doo - 0.14, doo)), display: 'flex', gap: 14, padding: '10px 14px', background: '#E7D9B4', borderRadius: 10, boxShadow: '0 10px 34px rgba(19,32,43,.22)' }}>
      {G.map((g, i) => {
        const ost = zly !== undefined && i === G.length - 1
        const p = i === 1 ? k(t, puk, puk + 0.2, OUT) : 0
        const z = ost ? k(t, zly!, zly! + 0.12, OUT) : 0
        const z2 = ost ? k(t, zly! + 0.1, zly! + 0.22, OUT) : 0
        const kol = ost ? CZERW : ZIEL
        return (
          <div key={i} style={{ position: 'relative', width: W, height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: g0, background: '#FBFBF8', borderRadius: 9, boxShadow: `0 1px 4px rgba(70,50,10,.4), 0 0 0 ${d1(9 * p)}px ${ZIEL}` }}>
            {g.map((a, j) => {
              const m = k(t, a, a + 0.05)
              return <div key={j} style={{ width: 2 * R, height: 2 * R, borderRadius: R, background: miesz('#C3CED5', kol, m), boxShadow: `0 0 ${d1(30 * m * (1 - k(t, a + 0.1, a + 0.5)))}px ${kol}` }} />
            })}
            {z > 0 && (
              <svg width={W} height={104} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
                <path d={`M14 12L${lerp(14, W - 14, z)} ${lerp(12, 92, z)}${z2 > 0 ? `M${W - 14} 12L${lerp(W - 14, 14, z2)} ${lerp(12, 92, z2)}` : ''}`} stroke={CZERW} strokeWidth={13} strokeLinecap="round" fill="none" />
              </svg>
            )}
          </div>
        )
      })}
    </div>
  )
}
/** siedem serii mignięć na wstędze: serie 1–6 to małe etykiety z numerem (A = chwile zapalenia), siódma ma siedem kropek (G); puk = puszczenie przycisku */
const Siedem: React.FC<{ t: number; od: number; doo: number; A: number[]; G: number[]; puk: number }> = ({ t, od, doo, A, G, puk }) => {
  if (t < od || t > doo) return null
  const we = k(t, od, od + 0.3, OUT)
  const p = k(t, puk, puk + 0.2, OUT)
  const tlo = { position: 'relative' as const, height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9 }
  return (
    <div style={{ position: 'absolute', left: 960, top: 188, transform: `translate(-50%,0) translateX(${(1 - we) * -120}px)`, opacity: k(t, od, od + 0.14) * (1 - k(t, doo - 0.14, doo)), display: 'flex', gap: 14, padding: '10px 14px', background: '#E7D9B4', borderRadius: 10, boxShadow: '0 10px 34px rgba(19,32,43,.22)' }}>
      {A.map((a, i) => {
        const m = k(t, a, a + 0.08)
        return <div key={i} style={{ ...tlo, width: 84, background: miesz('#FBFBF8', ZIEL, m), color: miesz('#8A99A3', '#FFFFFF', m), fontSize: 56, fontWeight: 700, boxShadow: '0 1px 4px rgba(70,50,10,.4)' }}>{i + 1}</div>
      })}
      <div style={{ ...tlo, width: 432, gap: 12, background: '#FBFBF8', boxShadow: `0 1px 4px rgba(70,50,10,.4), 0 0 0 ${d1(9 * p)}px ${ZIEL}` }}>
        {G.map((a, j) => {
          const m = k(t, a, a + 0.05)
          return <div key={j} style={{ width: 44, height: 44, borderRadius: 22, background: miesz('#C3CED5', ZIEL, m), boxShadow: `0 0 ${d1(30 * m * (1 - k(t, a + 0.1, a + 0.5)))}px ${ZIEL}` }} />
        })}
      </div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const coDruga = (B: Budowa): Koniec => {
  const { T, H } = B
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => B.S(n))
  const { K } = H
  const CX = H.CZUJ[0]
  /** miejsce na wysuniętej taśmie, s cm za wylotem */
  const pas = (s: number, x = 0): V3 => pktTasmy(H, s, x, 0)
  /** przód etykiety nr n leży w posuw − n · SKOK */
  const etyk = (posuw: number, n: number) => obrysEt(H, posuw - SKOK * (n + 1) + 0.15, posuw - SKOK * n - 0.15)
  /** podświetlona przerwa w miejscu s toru, x = jak szeroko (0..1) */
  const zolta = (d: DrukarkaFilm, i: number, s: number, x: number, kol = ZOLTE, tor?: ReturnType<typeof uniesTasme>) => {
    if (x <= 0.01) return
    const P: [number, number][] = [-0.14, 0, 0.14].map((q) => { const p = pktTasmy(H, s + q, 0, 0.022, tor); return [p[2], p[1]] })
    d.dod.wstega(i, P, (-SZER / 2) * x, SZER * x, kol)
  }

  // ═════ 1. Zadrukowana, pusta, zadrukowana, pusta. Czerwień wychodzi z pustej etykiety ═════
  const KR = T(1, 'co') - 0.42 // czerwień z pustej etykiety, wielkie słowo wchodzi na „co drugą”
  const nz = nazwaNaStart(B, null, { N: Math.min(1.35, KR - 1.05) })
  const R1 = [0.3, nz.N + 0.12, nz.N + 0.6]
  const P1 = (t: number) => SKOK + skoki(t, R1)
  const PO = 4 * SKOK
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.6, K.wylot, { az: -24, el: 40, dm: 0.92, cel: pas(7) }),
    kl(KR - 0.12, K.wylot, { az: -18, el: 38, dm: 1.12, cel: pas(10) }),
    kl(KR + 0.42, K.przod, { az: -9, el: 15, dm: 1.58, cel: [0, H.YG * 0.66, 4] }),
    kl(s2 + 0.5, K.przod, { az: -5, el: 14, dm: 1.54, cel: [0, H.YG * 0.66, 4] }),
  ]
  const s1w = haslo({ tx: 'CO DRUGA ETYKIETA', ref: lot(s2 - 0.6, k1, { dryf: 0 }), szer: 0.86 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    led(d, 'g')
    d.barwiaca({ posuw: P1(t) })
    pasek(d, CO_DRUGA, { posuw: P1(t), wystaje: P1(t) })
    nz.rys(d, c, t)
    s1w(d, c, oknoSlowa(t, KR + 0.42, s2 - 0.1), '#FFFFFF', { dy: -0.9 * (1 - k(t, KR + 0.42, KR + 0.68, OUT)) })
    return c
  }
  B.ujecie({ od: 0, doo: s3, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: KR, doo: s3, sc: okno(etyk(PO, 1), (t) => lot(t, k1), KR), poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  for (const a of R1) B.dz('druk', a, 0.4, { dl: 0.36 })
  B.dz('uderzenie', KR + 0.44, 1)

  // ═════ 2. Klamra obejmuje dwie etykiety naraz; koniec etykiety to przerwa; potem każda ma swoją klamrę ═════
  const wie = T(2, 'nie')
  const gdz = T(2, 'gdzie')
  const kon = T(2, 'kończy')
  const pok = T(2, 'pokazać')
  const G2 = [1, 2, 3].map((n) => PO - n * SKOK) // przerwy na wysuniętej taśmie
  const k2: Kl[] = [
    kl(s2, K.wylot, { az: -40, el: 34, dm: 1.3, cel: pas(8) }),
    kl(gdz, K.wylot, { az: -30, el: 48, dm: 1.16, cel: pas(H.t ? 10.6 : 11.6, 4.4) }),
    kl(kon + 0.3, K.wylot, { az: -26, el: 52, dm: H.t ? 1.08 : 1.16, cel: pas(H.t ? 10.8 : 11.8, 4.6) }),
    kl(s3 + 0.4, K.wylot, { az: -18, el: 50, dm: 1.12, cel: pas(H.t ? 10 : 11, 3.2) }),
  ]
  B.ujecie({
    od: s2 - 0.08,
    doo: s4,
    sc: okno(etyk(PO, 1), (t) => lot(t, k1), s2 - 0.08),
    poza: (d, t) => {
      const c = lot(t, k2)
      led(d, 'g')
      d.barwiaca({})
      pasek(d, CO_DRUGA, { posuw: PO, wystaje: PO })
      zolta(d, 0, G2[0], k(t, kon, kon + 0.26, OUT))
      zolta(d, 1, G2[1], k(t, pok - 0.1, pok + 0.16, OUT))
      zolta(d, 2, G2[2], k(t, pok, pok + 0.26, OUT))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const PEK = pok - 0.12 // duża klamra znika, wchodzą klamry pojedynczych etykiet
  B.N.push({ od: wie, doo: PEK + 0.2, el: (t, c) => <Klamra H={H} t={t} od={wie} doo={PEK - 0.02} kadr={c} s0={PO - 2 * SKOK + 0.15} s1={PO - 0.15} kol={CZERW} tx="dla drukarki to jedna etykieta" txOd={wie + 0.12} dx={32} /> })
  ;[0, 1, 2].forEach((n) => B.N.push({ od: PEK + 0.1, doo: s3 - 0.1, el: (t, c) => <Klamra H={H} t={t} od={PEK + 0.1 + 0.1 * n} doo={s3 - 0.28} kadr={c} s0={PO - (n + 1) * SKOK + 0.2} s1={PO - n * SKOK - 0.2} kol={ZIEL} /> }))
  B.napis('przerwa = koniec etykiety', kon - 0.04, s3 - 0.16)
  B.dz('klik', wie + 0.04, 0.7)
  B.dz('klik', kon + 0.04, 0.8)
  ;[0, 1, 2].forEach((n) => B.dz('klik', PEK + 0.12 + 0.1 * n, 0.6))

  // ═════ 3. Pokrywa w górę, taśma kładzie się płasko, prowadnice dojeżdżają do niej z obu stron ═════
  const otw = T(3, 'otwórz')
  const lez = T(3, 'leżeć')
  const pla = T(3, 'płasko')
  const pod = T(3, 'pod')
  const pro = T(3, 'prowadnicami')
  const unies = (x: number) => uniesEt(H, x)
  const NC = nadCzujnikiem(H, unies(1))
  const zam = T(4, 'zamknij') + 0.02
  const trz = T(4, 'przytrzymaj')
  const raz = T(4, 'raz')
  const dwa = T(4, 'dwa')
  const pus = T(4, 'puść')
  const KLI = Math.min(zam + 0.95, trz - 0.28) // oba zatrzaski klikają
  const wys = T(5, 'wysuwa')
  const mie = T(5, 'mierzy')
  const k3: Kl[] = [
    kl(s3 - 0.1, K.przod, { az: 16, el: 20, dm: 1.0 }),
    kl(otw + 0.6, K.otwarta, { az: 24, el: 27, dm: 0.96 }),
    kl(lez, K.rolka, { az: 34, el: 26, dm: 1.0, cel: [0, H.ROLKA[1] + 1.4, 2.4] }),
    kl(pla + 0.3, K.pulpit, { az: 26, el: 32, dm: 1.1, cel: [0, H.WALEK[1] + 0.8, H.WALEK[2] - 3] }),
    kl(pro + 0.2, K.pulpit, { az: 8, el: 50, dm: 1.06, cel: [0, H.WALEK[1] + 0.4, H.WALEK[2] - 4] }),
    kl(zam, K.pulpit, { az: 4, el: 50, dm: 1.06, cel: [0, H.WALEK[1] + 0.4, H.WALEK[2] - 3.4] }),
    kl(KLI, K.przod, { az: 0, el: 24, dm: 0.98, cel: [0, H.YG * 0.6, 2] }),
    kl(trz + 0.35, K.panel, { az: 4, el: 54, dm: 0.88, cel: [K.panel.cel[0], K.panel.cel[1] + 0.5, K.panel.cel[2]] }),
    kl(raz, K.panel, { az: 8, el: 52, dm: 0.76, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(pus + 0.05, K.panel, { az: 10, el: 50, dm: 0.72, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(wys, K.wylot, { az: 20, el: 38, dm: 1.16, cel: pas(5) }),
    kl(mie + 0.1, K.wylot, { az: 22, el: 50, dm: 1.2, cel: pas(8, 1.8) }),
    kl(s6 + 0.4, K.wylot, { az: 17, el: 53, dm: 1.12, cel: pas(8.4, 1.8) }),
  ]
  const G4 = [[raz], [dwa + 0.05, dwa + 0.42], [1e5, 1e5, 1e5]]
  const DR5 = [pus + 0.45, mie - 0.12] // drukarka wysuwa cztery etykiety jednym ciągiem
  const dl5 = 4 * SKOK
  const p5 = (t: number) => dl5 * clamp01(bieg(t, DR5[0], DR5[1], 1) / bieg(DR5[1] + 1, DR5[0], DR5[1], 1))
  B.ujecie({
    od: s3,
    doo: s7,
    sc: okno(etyk(PO, 1), (t) => lot(t, k2), s3),
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({ posuw: p5(t) })
      if (t < zam) otworzKlape(d, t, otw + 0.02, otw + 0.85)
      else {
        blokada(d, k(t, zam - 0.15, zam))
        zamknijKlape(d, t, zam, KLI)
      }
      const u = k(t, otw + 0.35, otw + 0.95, IO) * (1 - k(t, lez - 0.05, pla + 0.3, IO))
      d.prowadnice(SZER / 2 + 0.03 + rozstaw(H, 1.5) * (1 - k(t, pod + 0.05, pro + 0.15, IOQ)))
      const w5 = p5(t)
      d.etykiety({ posuw: 0.2 + w5, wystaje: 0.4 + w5 - 0.2 * k(w5, 0, 3), druk: 'puste', tor: u > 0.001 ? unies(u) : undefined })
      // dioda: otwarta pokrywa miga na czerwono, po zamknięciu zielona, potem mignięcia przy trzymanym przycisku
      if (t < otw + 0.12) led(d, 'g')
      else if (t < KLI) led(d, 'r', bl(t, otw + 0.12))
      else led(d, 'g', t < trz ? k(t, KLI, KLI + 0.08) : t < pus + 0.1 ? blyskG(t, G4) : k(t, pus + 0.1, pus + 0.2))
      d.wcisnij('feed', trzymaj(t, trz, pus))
      if (t > mie - 0.2) [1, 2, 3].forEach((n, i) => zolta(d, i, 0.2 + dl5 - n * SKOK, k(t, mie + 0.05 + 0.3 * i, mie + 0.25 + 0.3 * i, OUT)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('etykiety leżą płasko', lez - 0.06, pod - 0.12)
  B.napis('pod obiema prowadnicami', pod - 0.02, zam - 0.06)
  B.dz('pokrywa', otw + 0.1, 0.7)
  B.dz('dotyk', pla + 0.28, 0.6)
  B.dz('nasun', pod + 0.35, 0.7)
  B.dz('klik', pro + 0.15, 0.8)

  // ═════ 4. Pokrywa w dół, przycisk wysuwu do drugiej grupy mignięć ═════
  const ROG = (zn: -1 | 1): V3 => { const [x, , z] = H.ZATRZ(zn); return [x * 0.86, H.YG * 0.66, z - 0.4] }
  for (const zn of [-1, 1] as const) B.N.push({ od: KLI - 0.4, doo: trz + 0.02, el: (t, c) => <Docisk t={t} a={KLI} doo={trz + 0.02} kadr={c} p={ROG(zn)} /> })
  B.dz('pokrywa', KLI - 0.3, 0.6)
  B.dz('przelacznik', KLI, 1)
  B.napis('przytrzymaj do dwóch mignięć', trz + 0.04, pus + 0.3)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: trz + 0.45, doo: pus + 0.42, el: (t) => <Wstazka t={t} od={trz + 0.45} doo={pus + 0.42} G={G4.slice(0, 2)} puk={pus} /> })
  B.dz('klik', trz, 0.8)
  for (const a of [raz, ...G4[1]]) B.dz('lampka', a, 0.7)
  B.dz('klik', pus, 0.7)

  // ═════ 5. Wysuwa puste etykiety; przy każdej przerwie linia wymiarowa ═════
  B.dz('druk', DR5[0], 0.45, { dl: DR5[1] - DR5[0] })
  ;[1, 2, 3].forEach((n, i) => {
    B.N.push({ od: mie + 0.05 + 0.3 * i, doo: s6 - 0.02, el: (t, c) => <Przerwa H={H} t={t} od={mie + 0.05 + 0.3 * i} doo={s6 - 0.18} kadr={c} s={0.2 + dl5 - n * SKOK} /> })
    B.dz('klik', mie + 0.1 + 0.3 * i, 0.8)
  })
  B.napis('od jednej do czterech etykiet', T(5, 'od') - 0.06, mie - 0.16)
  B.napis('mierzy każdą przerwę', mie - 0.05, s6 - 0.12)

  // ═════ 6. Czwarta grupa mignięć: ustawienia fabryczne ═════
  const czt = T(6, 'czterech')
  const mig = T(6, 'mignięć')
  const wra = T(6, 'wracają')
  const ust = T(6, 'ustawienia')
  const g6 = lerp(czt, wra - 0.12, 1 / 3) - czt
  const G6 = [[s6 + 0.2], [s6 + 0.52, s6 + 0.74], [s6 + 1.06, s6 + 1.27, s6 + 1.48], [0, 1, 2, 3].map((i) => czt + i * g6)]
  const k6: Kl[] = [
    kl(s6, K.panel, { az: -16, el: 48, dm: 1.0, cel: [K.panel.cel[0], K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(mig, K.panel, { az: -10, el: 52, dm: 0.84, cel: [K.panel.cel[0] + 0.2, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(s7 + 0.4, K.panel, { az: -4, el: 54, dm: 0.76, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
  ]
  B.ujecie({
    od: s6,
    doo: s8,
    sc: okno(etyk(0.2 + dl5, 1), (t) => lot(t, k3), s6),
    poza: (d, t) => {
      const c = lot(t, k6)
      d.barwiaca({})
      d.wcisnij('feed', trzymaj(t, s6 - 1, s7 + 0.6))
      led(d, 'g', blyskG(t, G6))
      d.etykiety({ posuw: 0, wystaje: 0.1, druk: 'puste' })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.napis('nie trzymaj dłużej', T(6, 'nie') - 0.05, ust - 0.18)
  B.napis('ustawienia fabryczne', ust - 0.06, s7 - 0.1)
  B.N.push({ od: s6 + 0.12, doo: s7 - 0.04, el: (t) => <Wstazka t={t} od={s6 + 0.12} doo={s7 - 0.04} G={G6} zly={wra} /> })
  B.R.push({ i: 'feed', od: s6 + 0.56, doo: wra })
  for (const a of G6.flat()) B.dz('lampka', a, 0.6)
  B.dz('uderzenie', wra + 0.06, 0.7)

  // ═════ 7. Etykiety z nadrukiem (kolorowy pas od producenta): przycisk do siódmej serii mignięć ═════
  const nad = T(7, 'nadruk')
  const dok = T(7, 'dokładniejsza')
  const pu7 = T(7, 'puść')
  const mi7 = T(7, 'mignięć')
  const TR7 = Math.max(nad + 0.9, dok - 0.45)
  const PUS7 = mi7 + 0.5
  const SER = Array.from({ length: 6 }, (_, i) => lerp(TR7 + 0.3, pu7 - 0.22, i / 5))
  const G7 = Array.from({ length: 7 }, (_, i) => lerp(pu7 + 0.1, mi7 + 0.3, i / 6))
  const P7 = 3 * SKOK
  /** nadruk producenta: niebieski pas na początku każdej wysuniętej etykiety */
  const nadruk = (d: DrukarkaFilm, x: number) => {
    if (x <= 0.01) return
    ;[0, 1, 2].forEach((n) => {
      const s1 = P7 - n * SKOK - 0.15
      const P: [number, number][] = Array.from({ length: 7 }, (_, i) => { const p = pktTasmy(H, s1 - 1.25 + (1.25 * i) / 6, 0, 0.022); return [p[2], p[1]] })
      d.dod.wstega(n, P, -X_ET * 1, 2 * X_ET * x, '#2C63A8')
    })
  }
  const k7: Kl[] = [
    kl(s7, K.wylot, { az: -26, el: 40, dm: 1.02, cel: pas(6) }),
    kl(nad + 0.25, K.wylot, { az: -16, el: 46, dm: 0.9, cel: pas(6.2) }),
    kl(TR7 - 0.05, K.panel, { az: -6, el: 50, dm: 0.92, cel: [K.panel.cel[0], K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(pu7, K.panel, { az: 2, el: 52, dm: 0.8, cel: [K.panel.cel[0] + 0.2, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(s8 + 0.4, K.panel, { az: 8, el: 50, dm: 0.72, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
  ]
  B.ujecie({
    od: s7,
    doo: s9,
    krag: { p: H.GUZ.feed, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.barwiaca({})
      d.wcisnij('feed', trzymaj(t, TR7, PUS7))
      led(d, 'g', t < TR7 ? 1 : t < PUS7 + 0.1 ? blyskG(t, [SER, G7]) : k(t, PUS7 + 0.1, PUS7 + 0.2))
      d.etykiety({ posuw: P7, wystaje: P7, druk: 'puste' })
      nadruk(d, k(t, nad - 0.3, nad + 0.12, IO))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('etykiety z nadrukiem', nad - 0.1, TR7 - 0.14)
  B.napis('dokładniejsza kalibracja', TR7 - 0.02, pu7 - 0.12)
  B.napis('puść po siódmej serii', pu7, PUS7 + 0.42)
  B.N.push({ od: TR7 + 0.1, doo: PUS7 + 0.5, el: (t) => <Siedem t={t} od={TR7 + 0.1} doo={PUS7 + 0.5} A={SER} G={G7} puk={PUS7} /> })
  B.R.push({ i: 'feed', od: TR7, doo: PUS7 })
  B.dz('nasun', nad, 0.6)
  B.dz('klik', TR7, 0.8)
  for (const a of SER) B.dz('lampka', a, 0.5)
  for (const a of G7) B.dz('lampka', a, 0.6)
  B.dz('klik', PUS7, 0.8)

  // ═════ 8. Wysokość etykiety w sterowniku taka jak na taśmie ═════
  const wyso = T(8, 'wysokość')
  const ma = T(8, 'ma')
  const tak = T(8, 'taka')
  const rol = T(8, 'rolce')
  const MON: V3 = [H.t ? 40 : 38, 0, -14]
  const OKNO = { GK420d: 'rozmiar-gk420d', GK420t: 'rozmiar-gk420t', GC420d: 'rozmiar-gc420d', GC420t: 'rozmiar-gc420t' }[H.w]
  const M8 = monitorOkien(MON, -0.1)
  const WYS = M8.srodek(ROZMIAR, ROZMIAR.wys)
  const POP = ma - 0.3 // wysokość etykiety zmienia się z 10 cm na 5 cm
  const P8 = -1.1 // etykieta nr 0 leży na pulpicie między rolką a wałkiem
  const k8: Kl[] = [
    M8.kam(s8, 960, 80, { az: -8 }),
    M8.kam(wyso + 0.5, 900, 50, { az: -6 }),
    M8.kam(POP - 0.3, 880, 41, { az: -5 }),
    M8.kam(tak - 0.08, 900, 43, { az: -6 }),
    { t: tak + 0.5, az: -20, el: 22, d: 112 * (H.t ? 1.05 : 1), cel: [17.5, H.t ? 19 : 18.2, -4], fov: 26 },
    { t: s9 + 0.4, az: -23, el: 24, d: 104 * (H.t ? 1.07 : 1), cel: [15.8, H.t ? 19.3 : 19, -3], fov: 26 },
  ]
  B.ujecie({
    od: s8,
    doo: s10,
    krag: { p: H.GUZ.feed, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      led(d, 'r', bl(t))
      d.otworz(1)
      d.barwiaca({})
      d.etykiety({ posuw: P8, wystaje: 0.4, druk: 'puste' })
      d.dod.pokazMonitor(MON, -0.1, { warstwy: [warstwa(OKNO, ROZMIAR), ...(t < POP ? [] : [warstwa('rozmiar-5', ROZMIAR)])] })
      return { kadr: c, ust: swiatlo(c, { cienR: 46, cienCel: [12, 8, 0] }) }
    },
  })
  B.N.push({ od: tak, doo: s9 - 0.3, el: (t, c) => <Klamra H={H} t={t} od={tak + 0.16} doo={s9 - 0.46} kadr={c} s0={P8 - SKOK + 0.15} s1={P8 - 0.15} kol={ZIEL} tx="na rolce: 50 mm" txOd={rol - 0.5} dx={44} gr={12} rozm={58} /> })
  B.napis('wysokość etykiety w sterowniku', wyso - 0.05, tak - 0.1, { y: 44 })
  B.N.push({ od: wyso + 0.34, doo: tak + 0.02, el: (t, c) => <Obwod t={t} od={wyso + 0.34} doo={tak + 0.02} kadr={c} P={M8.rogi(ROZMIAR, ROZMIAR.wys)} kol={ZOLTE} ods={7} /> })
  B.N.push({ od: wyso + 0.3, doo: tak + 0.02, el: (t, c) => <Kursor t={t} od={wyso + 0.3} doo={tak + 0.02} kadr={c} p={lerp3([WYS[0] + 10, WYS[1] - 9, WYS[2]], [WYS[0] + 1.9, WYS[1] - 0.35, WYS[2]], k(t, wyso + 0.4, POP - 0.2, IO))} klik={[POP]} /> })
  B.dz('dotyk', wyso, 0.6)
  B.dz('klik', POP, 0.8)
  B.dz('klik', rol - 0.06, 0.7)

  // ═════ 9. Nie ma już pustej etykiety: zielone zalanie i GOTOWE pół sekundy po starcie sceny ═════
  const MOC = s9 + 0.5
  const S9 = s9 - 0.3 // okno z etykiety zamyka się, zanim ruszy zielone zalanie
  const R9 = [S9 + 0.02, s9 + 0.24, s9 + 0.76, s9 + 1.28, s9 + 1.8, s9 + 2.32]
  const P9 = (t: number) => 2 * SKOK + skoki(t, R9, 0.42)
  const k9: Kl[] = [
    kl(S9 - 0.1, K.wylot, { az: -26, el: 42, dm: 1.0, cel: pas(6) }),
    kl(MOC - 0.42, K.wylot, { az: -21, el: 39, dm: 1.12, cel: pas(6) }),
    kl(MOC + 0.12, K.przod, { az: -8, el: 14, dm: 1.54, cel: [0, H.YG * 0.68, 4] }),
    kl(s10 + 0.3, K.przod, { az: -3, el: 13, dm: 1.49, cel: [0, H.YG * 0.68, 4] }),
  ]
  const s9w = haslo({ tx: 'GOTOWE', ref: lot(s10 - 0.6, k9, { dryf: 0 }), szer: 0.74 })
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k9)
    led(d, 'g')
    d.barwiaca({ posuw: P9(t) })
    d.etykiety({ posuw: P9(t), wystaje: Math.min(P9(t), 4 * SKOK), druk: 'druk' })
    s9w(d, c, oknoSlowa(t, MOC - 0.04, s10 - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.04, MOC + 0.18, OUT)) })
    return c
  }
  B.ujecie({ od: S9, doo: s10 + 1, sc: okno(etyk(P8, 0), (t) => lot(t, k8), S9, 0.4), poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.36, doo: s10 + 1, krag: { p: pas(5), dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  for (const a of R9) B.dz('druk', a, 0.4, { dl: 0.38 })
  B.dz('uderzenie', MOC, 1)

  // ═════ 10. Dalej pomija: światło czujnika gaśnie ═════
  const cz10 = T(10, 'czujnik')
  const usz = T(10, 'uszkodzony')
  const zgl = T(10, 'zgłoś')
  const k10: Kl[] = [
    kl(s10, K.otwarta, { dm: 0.86 }),
    kl(cz10, K.czujnik, { az: -24, el: 26, d: 27, cel: [CX, H.CZUJ[1] + 1.1, H.CZUJ[2]] }),
    kl(zgl + 0.4, K.czujnik, { az: -16, el: 25, d: 21, cel: [CX, H.CZUJ[1] + 0.9, H.CZUJ[2]] }),
  ]
  B.ujecie({
    od: s10,
    krag: { p: H.WYL, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k10)
      d.otworz(1)
      d.barwiaca({})
      led(d, 'r', bl(t, s10))
      d.etykiety({ posuw: NC.s + 2 * SKOK, wystaje: 0.4, druk: 'puste', tor: unies(1) })
      const o = czujnikNa(d, H, CX)
      d.promien(o, NC.h, CZERWONY, k(t, s10 + 0.3, s10 + 0.6) * (0.88 + 0.12 * Math.cos((t - s10) * 6)) * (1 - k(t, usz, usz + 0.35)))
      return { kadr: c, ust: zalane(CZERW, c) }
    },
  })
  B.podpis('czujnik', [CX, H.CZUJ[1] + 0.1, H.CZUJ[2]], cz10 - 0.04, zgl - 0.2, 300, 150)
  B.napis('może być uszkodzony', T(10, 'może') - 0.04, zgl - 0.16)
  B.dz('uderzenie', s10 + 0.1, 0.6)
  B.dz('lampka', s10 + 0.4, 0.6)
  B.dz('prasa', usz, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420dCoDrugaEtykieta = utworzFilm('GK420d', coDruga, ['rozmiar-gk420d', 'rozmiar-5'])
export const Gk420tCoDrugaEtykieta = utworzFilm('GK420t', coDruga, ['rozmiar-gk420t', 'rozmiar-5'])
export const Gc420dCoDrugaEtykieta = utworzFilm('GC420d', coDruga, ['rozmiar-gc420d', 'rozmiar-5'])
export const Gc420tCoDrugaEtykieta = utworzFilm('GC420t', coDruga, ['rozmiar-gc420t', 'rozmiar-5'])
