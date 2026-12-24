import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lerp3, lot, type Kl } from '../zt231/Film'
import { SKOK, SZER, type DrukarkaFilm } from './film'
import { Kursor, Obwod } from './kableNakladki'
import { CZERWONY, ZIELONY } from './model'
import { ROZMIAR, monitorOkien, warstwa } from './okna'
import { pasek, type Rzad } from './pasDruku'
import { ZIEL, ZOLTE, blyskG, bl, czujnikNa, haslo, kl, led, nazwaNaStart, miesz, nadCzujnikiem, oknoSlowa, pktTasmy, scenaKoncowa, swiatlo, trzymaj, uniesTasme, utworzFilm, zalane, type Budowa, type Koniec, type Sprzet, type Ujecie } from './Zestaw'

// Drukarka pomija co drugą etykietę (ZD220d, ZD220t, ZD230d, ZD230t).
// Motyw: wstęga etykiet zadrukowana, pusta, zadrukowana, pusta. Pusta etykieta jest oknem, przez które otwiera się następna scena,
// a klamra przy brzegu taśmy pokazuje, co drukarka uważa za jedną etykietę: najpierw dwie naraz, po kalibracji każdą osobno.
// Na końcu nie ma już pustej etykiety. Kalibracja według instrukcji Zebry: przycisk ze strzałką do drugiej grupy mignięć,
// po trzeciej grupie wracają ustawienia fabryczne.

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
 * Mignięcia diody na małej wstędze etykiet: na pierwszej jedna kropka, na drugiej dwie, na trzeciej trzy. G = chwile błysków.
 * puk = chwila zielonego pierścienia na drugiej etykiecie (puszczenie przycisku), zly = chwila przekreślenia trzeciej.
 */
const Wstazka: React.FC<{ t: number; od: number; doo: number; G: number[][]; puk?: number; zly?: number; y?: number }> = ({ t, od, doo, G, puk = 1e6, zly = 1e6, y = 188 }) => {
  if (t < od || t > doo) return null
  const R = 27
  const we = k(t, od, od + 0.3, OUT)
  return (
    <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) translateX(${(1 - we) * -120}px)`, opacity: k(t, od, od + 0.14) * (1 - k(t, doo - 0.14, doo)), display: 'flex', gap: 14, padding: '10px 14px', background: '#E7D9B4', borderRadius: 10, boxShadow: '0 10px 34px rgba(19,32,43,.22)' }}>
      {G.map((g, i) => {
        const p = i === 1 ? k(t, puk, puk + 0.2, OUT) : 0
        const z = i === 2 ? k(t, zly, zly + 0.12, OUT) : 0
        const z2 = i === 2 ? k(t, zly + 0.1, zly + 0.22, OUT) : 0
        const kol = i === 2 ? CZERW : ZIEL
        return (
          <div key={i} style={{ position: 'relative', width: 252, height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, background: '#FBFBF8', borderRadius: 9, boxShadow: `0 1px 4px rgba(70,50,10,.4), 0 0 0 ${d1(9 * p)}px ${ZIEL}` }}>
            {g.map((a, j) => {
              const m = k(t, a, a + 0.05)
              return <div key={j} style={{ width: 2 * R, height: 2 * R, borderRadius: R, background: miesz('#C3CED5', kol, m), boxShadow: `0 0 ${d1(30 * m * (1 - k(t, a + 0.1, a + 0.5)))}px ${kol}` }} />
            })}
            {z > 0 && (
              <svg width={252} height={104} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
                <path d={`M14 12L${lerp(14, 238, z)} ${lerp(12, 92, z)}${z2 > 0 ? `M238 12L${lerp(238, 14, z2)} ${lerp(12, 92, z2)}` : ''}`} stroke={CZERW} strokeWidth={13} strokeLinecap="round" fill="none" />
              </svg>
            )}
          </div>
        )
      })}
    </div>
  )
}
/** strzałka w dół dociskająca róg klapy; a = chwila kliknięcia */
const Docisk: React.FC<{ t: number; a: number; doo: number; kadr: Kadr; p: V3 }> = ({ t, a, doo, kadr, p }) => {
  if (t < a - 0.32 || t > doo) return null
  const [x, y0] = naEkran(kadr, p)
  const y = y0 - 22 - 90 * (1 - k(t, a - 0.32, a, IN)) - 26 * k(t, a + 0.02, a + 0.3, OUT)
  const r = k(t, a, a + 0.5, OUT)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, a - 0.32, a - 0.2) * (1 - k(t, doo - 0.16, doo)) }}>
      {t > a && <circle cx={x} cy={y0} r={20 + 90 * r} fill="none" stroke={ZOLTE} strokeWidth={14 * (1 - r)} />}
      <path d={`M${x} ${y - 150}V${y}M${x - 46} ${y - 48}L${x} ${y}L${x + 46} ${y - 48}`} fill="none" stroke="#FFFFFF" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${x} ${y - 150}V${y}M${x - 46} ${y - 48}L${x} ${y}L${x + 46} ${y - 48}`} fill="none" stroke={TUSZ} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
  const pom = T(1, 'pomija')
  const KR = pom - 0.3
  const nz = nazwaNaStart(B, null)
  const R1 = [0.3, nz.N + 0.2, nz.N + 0.75]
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

  // ═════ 3. Klapa w górę, żółty suwak czujnika jedzie na środek; w świetle staje przerwa ═════
  const otw = T(3, 'otwórz')
  const czu = T(3, 'czujnik')
  const mal = T(3, 'mały')
  const przy = T(3, 'przy')
  const prw = T(3, 'przerwami')
  const srd = T(3, 'środku')
  const X0 = H.t ? 4.2 : 3.9
  const unies = (x: number) => uniesTasme(x, H.t ? 19 : 24, H.t ? { so: 1.6, dl: 6 } : {})
  const NC = nadCzujnikiem(H, unies(1))
  const P3 = NC.s + 2 * SKOK - 1.9 // na początku nad czujnikiem jest etykieta
  const klik1 = T(4, 'klikną')
  const klik2 = T(4, 'zatrzaski')
  const zam = T(4, 'pokrywę') - 0.12
  const trz = T(5, 'przytrzymaj')
  const raz = T(5, 'raz')
  const dwa = T(5, 'dwa')
  const pus = T(5, 'puść')
  const wys = T(6, 'wysuwa')
  const mie = T(6, 'mierzy')
  const k3: Kl[] = [
    kl(s3 - 0.1, K.przod, { az: 16, el: 20, dm: 1.0 }),
    kl(otw + 0.35, K.otwarta, { az: 24, el: 27, dm: 0.98 }),
    kl(czu + 0.1, K.pulpit, { az: 24, el: 34, dm: 0.86, cel: [1.6, H.CZUJ[1] + 1, H.CZUJ[2]] }),
    kl(mal + 0.4, K.czujnik, { az: 22, el: 27, d: 21, cel: [X0 - 1.4, H.CZUJ[1] + 0.7, H.CZUJ[2]] }),
    kl(prw, K.czujnik, { az: 14, el: 26, d: 25, cel: [1.0, H.CZUJ[1] + 0.9, H.CZUJ[2]] }),
    kl(srd + 0.1, K.czujnik, { az: 7, el: 27, d: 25, cel: [CX + 0.2, H.CZUJ[1] + 1.0, H.CZUJ[2]] }),
    kl(s4 - 0.12, K.czujnik, { az: 3, el: 46, d: 31, cel: [CX, H.CZUJ[1] + 1.6, H.CZUJ[2]] }),
    kl(zam + 0.55, K.przod, { az: -2, el: 21, dm: 1.02, cel: [0, H.YG * 0.6, 2] }),
    kl(klik2, K.przod, { az: 3, el: 21, dm: 0.96, cel: [0, H.YG * 0.6, 2] }),
    kl(trz + 0.05, K.panel, { az: 4, el: 54, dm: 0.86, cel: [K.panel.cel[0], K.panel.cel[1] + 0.5, K.panel.cel[2]] }),
    kl(raz, K.panel, { az: 8, el: 52, dm: 0.74, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(pus + 0.05, K.panel, { az: 10, el: 50, dm: 0.7, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(wys + 0.1, K.wylot, { az: 20, el: 38, dm: 1.16, cel: pas(5) }),
    kl(mie + 0.1, K.wylot, { az: 22, el: 50, dm: 1.2, cel: pas(8, 1.8) }),
    kl(s7 + 0.4, K.wylot, { az: 17, el: 53, dm: 1.12, cel: pas(8.4, 1.8) }),
  ]
  const G5 = [[raz], [dwa + 0.05, dwa + 0.42], [1e5, 1e5, 1e5]]
  const DR6 = [pus + 0.3, mie - 0.1] // drukarka wysuwa cztery etykiety jednym ciągiem
  const dl6 = 4 * SKOK
  const p6 = (t: number) => dl6 * clamp01(bieg(t, DR6[0], DR6[1], 1) / bieg(DR6[1] + 1, DR6[0], DR6[1], 1))
  const suw = (t: number) => lerp(X0, CX, k(t, prw - 0.05, srd + 0.12, IO))
  B.ujecie({
    od: s3,
    doo: s8,
    sc: okno(etyk(PO, 1), (t) => lot(t, k2), s3),
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({ posuw: t > DR6[0] ? p6(t) : 0 })
      // klapa: otwarcie, potem opada i zostaje uchylona, dopóki nie klikną oba rogi
      const o = k(t, otw + 0.02, otw + 0.85, IO)
      if (t < zam) {
        d.zatrzaskPociagnij(k(t, otw - 0.12, otw + 0.02, OUT) * (1 - k(t, otw + 0.25, otw + 0.45)))
        d.otworz(o)
      } else {
        const x = 1 - 0.975 * k(t, zam, zam + 0.62, IOQ)
        d.otworz(Math.max(0, x - 0.0125 * k(t, klik1 - 0.07, klik1, IN) - 0.0125 * k(t, klik2 - 0.07, klik2, IN)))
        d.zatrzaskPociagnij(0.5 * Math.max(k(t, klik1 - 0.09, klik1 - 0.02) * (1 - k(t, klik1, klik1 + 0.05)), k(t, klik2 - 0.09, klik2 - 0.02) * (1 - k(t, klik2, klik2 + 0.05))))
      }
      const u = k(t, otw + 0.75, mal, IO) * (1 - k(t, s4 - 0.15, zam + 0.1, IO))
      const rusz = 1.9 * k(t, srd + 0.1, srd + 0.5, IO)
      const w6 = p6(t)
      d.etykiety({ posuw: t < DR6[0] ? P3 + rusz : w6, wystaje: t < DR6[0] ? 0.4 : 0.4 + w6 - 0.4 * k(w6, 0, 3), druk: 'puste', tor: u > 0.001 ? unies(u) : undefined })
      if (t < klik2) {
        const cz = czujnikNa(d, H, suw(t))
        const z = k(t, srd, srd + 0.16)
        d.promien(cz, NC.h * u, miesz(CZERWONY, ZIELONY, z), k(t, mal - 0.25, mal) * (1 - k(t, s4 - 0.25, s4 - 0.05)))
      }
      // dioda: otwarta klapa miga na czerwono, po zamknięciu zielona, potem mignięcia przy trzymanym przycisku
      if (t < otw + 0.12) led(d, 'g')
      else if (t < klik2) led(d, 'r', bl(t, otw + 0.12))
      else led(d, 'g', t < trz ? k(t, klik2, klik2 + 0.08) : t < pus + 0.1 ? blyskG(t, G5) : k(t, pus + 0.1, pus + 0.2))
      d.wcisnij('feed', trzymaj(t, trz, pus))
      if (u > 0.5) zolta(d, 3, NC.s, k(t, srd + 0.42, srd + 0.62, OUT) * k(u, 0.55, 0.9), ZIELONY, unies(u))
      if (t > mie - 0.2) [1, 2, 3].forEach((n, i) => zolta(d, i, dl6 - n * SKOK, k(t, mie + 0.05 + 0.3 * i, mie + 0.25 + 0.3 * i, OUT)))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('czujnik', () => [X0, H.CZUJ[1] + 0.1, H.CZUJ[2]], czu - 0.02, przy - 0.1, -290, 150)
  B.napis('czujnik na środku', T(3, 'ma') - 0.05, s4 - 0.16)
  B.dz('pokrywa', otw + 0.1, 0.7)
  B.dz('dotyk', czu, 0.6)
  B.dz('lampka', mal - 0.1, 0.6)
  B.dz('nasun', prw + 0.05, 0.7)
  B.dz('klik', srd + 0.1, 0.8)

  // ═════ 4. Klapa opada i zostaje uchylona; docisk obu rogów, dwa kliknięcia ═════
  const ROG = (zn: -1 | 1): V3 => { const [x, y, z] = H.ZATRZ(zn); return [x * 0.92, y + (H.t ? 5 : 1.3), z - (H.t ? 1.2 : 0.4)] }
  B.N.push({ od: klik1 - 0.32, doo: trz - 0.3, el: (t, c) => <Docisk t={t} a={klik1} doo={trz - 0.3} kadr={c} p={ROG(-1)} /> })
  B.N.push({ od: klik2 - 0.32, doo: trz - 0.3, el: (t, c) => <Docisk t={t} a={klik2} doo={trz - 0.3} kadr={c} p={ROG(1)} /> })
  B.napis('dociśnij oba rogi', T(4, 'aż') - 0.1, trz - 0.36)
  B.dz('pokrywa', zam + 0.3, 0.6)
  B.dz('przelacznik', klik1, 0.9)
  B.dz('przelacznik', klik2, 1)

  // ═════ 5. Przycisk ze strzałką do drugiej grupy mignięć ═════
  B.napis('przytrzymaj do dwóch mignięć', trz + 0.04, pus + 0.3)
  B.R.push({ i: 'feed', od: trz, doo: pus })
  B.N.push({ od: trz + 0.45, doo: pus + 0.42, el: (t) => <Wstazka t={t} od={trz + 0.45} doo={pus + 0.42} G={G5.slice(0, 2)} puk={pus} /> })
  B.dz('klik', trz, 0.8)
  for (const a of [raz, ...G5[1]]) B.dz('lampka', a, 0.7)
  B.dz('klik', pus, 0.7)

  // ═════ 6. Wysuwa puste etykiety; przy każdej przerwie linia wymiarowa ═════
  B.dz('druk', DR6[0], 0.45, { dl: DR6[1] - DR6[0] })
  ;[1, 2, 3].forEach((n, i) => {
    B.N.push({ od: mie + 0.05 + 0.3 * i, doo: s7 - 0.02, el: (t, c) => <Przerwa H={H} t={t} od={mie + 0.05 + 0.3 * i} doo={s7 - 0.18} kadr={c} s={dl6 - n * SKOK} /> })
    B.dz('klik', mie + 0.1 + 0.3 * i, 0.8)
  })
  B.napis('mierzy każdą przerwę', mie - 0.05, s7 - 0.12)

  // ═════ 7. Trzecia grupa: ustawienia fabryczne ═════
  const po = T(7, 'po')
  const tr1 = T(7, 'trzech')
  const mig = T(7, 'mignięciach')
  const wra = T(7, 'wracają')
  const ust = T(7, 'ustawienia')
  const PU7 = s8 + 0.6
  const G7 = [[s7 + 0.2], [s7 + 0.55, s7 + 0.8], [tr1 + 0.1, lerp(tr1 + 0.1, mig + 0.25, 0.5), mig + 0.25]]
  const k7: Kl[] = [
    kl(s7, K.panel, { az: -16, el: 48, dm: 1.0, cel: [K.panel.cel[0], K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(po, K.panel, { az: -10, el: 52, dm: 0.84, cel: [K.panel.cel[0] + 0.2, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
    kl(s8 + 0.4, K.panel, { az: -4, el: 54, dm: 0.76, cel: [K.panel.cel[0] + 0.3, K.panel.cel[1] + 0.8, K.panel.cel[2]] }),
  ]
  B.ujecie({
    od: s7,
    doo: s9,
    sc: okno(etyk(dl6, 1), (t) => lot(t, k3), s7),
    poza: (d, t) => {
      const c = lot(t, k7)
      d.barwiaca({})
      d.wcisnij('feed', trzymaj(t, s7 - 1, PU7))
      led(d, 'g', blyskG(t, G7))
      d.etykiety({ posuw: 0, wystaje: 0.1, druk: 'puste' })
      return { kadr: c, ust: zalane(ZOLTE, c) }
    },
  })
  B.napis('nie trzymaj dłużej', T(7, 'nie') - 0.05, ust - 0.18)
  B.napis('ustawienia fabryczne', ust - 0.06, s8 - 0.14)
  B.N.push({ od: s7 + 0.12, doo: s8 - 0.06, el: (t) => <Wstazka t={t} od={s7 + 0.12} doo={s8 - 0.06} G={G7} zly={wra} /> })
  B.R.push({ i: 'feed', od: s7 + 0.56, doo: wra })
  for (const a of G7.flat()) B.dz('lampka', a, 0.7)
  B.dz('uderzenie', wra + 0.06, 0.7)

  // ═════ 8. Wysokość etykiety w sterowniku taka jak na taśmie ═════
  const wyso = T(8, 'wysokość')
  const ma = T(8, 'ma')
  const tak = T(8, 'taka')
  const rol = T(8, 'rolce')
  const MON: V3 = [H.t ? 40 : 38, 0, -14]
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
      d.dod.pokazMonitor(MON, -0.1, { warstwy: [warstwa(`rozmiar-${H.z230 ? 'zd230' : 'zd220'}`, ROZMIAR), ...(t < POP ? [] : [warstwa('rozmiar-5', ROZMIAR)])] })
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
  scenaKoncowa(B, { ...q, p: H.CZUJ })
  return q
}

export const Zd220dCoDrugaEtykieta = utworzFilm('ZD220d', coDruga, ['rozmiar-zd220', 'rozmiar-5'])
export const Zd220tCoDrugaEtykieta = utworzFilm('ZD220t', coDruga, ['rozmiar-zd220', 'rozmiar-5'])
export const Zd230dCoDrugaEtykieta = utworzFilm('ZD230d', coDruga, ['rozmiar-zd230', 'rozmiar-5'])
export const Zd230tCoDrugaEtykieta = utworzFilm('ZD230t', coDruga, ['rozmiar-zd230', 'rozmiar-5'])
