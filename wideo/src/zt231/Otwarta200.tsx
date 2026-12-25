import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from './Film'
import { wlasne } from './Gilotyna'
import { SKOK, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, haslo, panel, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import { BLEDY, GORA200, GOTOWA, KL, PAUZA, RDY, kadry200 } from './Zestaw200'
import type { StanLcd } from './lcd200'
import type { Poza } from './Zasoby'

// ZT220 / ZT230: głowica nie jest zamknięta (STATUS czerwona i PAUSE żółta, na ekranie ZT230 „HEAD OPEN / CLOSE HEAD”).
// Motyw: zatrzask. Kadr to dwie szczęki na wspólnym zawiasie pod dolnym brzegiem. Drukarka pęka na nich dokładnie
// na styku kolumny z panelem i pokrywy, a wielkie słowo między literami. Słowo zatrzaskuje się w całość, a w drukarce pod nim
// zostaje klin w kolorze błędu, dopóki głowica jest niedomknięta; razem z dźwignią obraz zaskakuje i klin znika.

type F = (t: number) => number

// ───────────────────────── szczęki ─────────────────────────

/** zawias leży pod dolnym brzegiem kadru */
const ZAW = 1080 + 170
const RAD = Math.PI / 180
/** kąt, przy którym szczęka jest całkiem poza kadrem */
const PRECZ = 88
/** powiększenie, przy którym odchylona szczęka nadal sięga górnego rogu kadru (przy dużym kącie pod nią widać już inną scenę) */
const szal = (kat: number, w: number) => {
  const a = Math.min(Math.abs(kat), 4.5) * RAD
  const d = ZAW - 1080
  return (ZAW - d * Math.cos(a)) / (1080 * Math.cos(a) - w * Math.sin(a))
}
const obrot = (kat: number, w: number, cs = 1) => {
  const s = 1 + (szal(kat, w) - 1) * cs
  return `rotate(${kat.toFixed(4)}deg) translateY(${((s - 1) * (ZAW - 1080)).toFixed(2)}px) scale(${s.toFixed(5)})`
}
const stylL = (x: number, a: number, cs = 1): React.CSSProperties => ({ transformOrigin: `${x.toFixed(2)}px ${ZAW}px`, transform: obrot(-a, x, cs) })
const stylP = (x: number, a: number, cs = 1): React.CSSProperties => ({ transformOrigin: `${x.toFixed(2)}px ${ZAW}px`, transform: obrot(a, 1920 - x, cs) })
/** punkt na promieniu z zawiasu; kąt od pionu, dodatni w prawo */
const promien = (x: number, kat: number, r = 3000) => `${(x + r * Math.sin(kat * RAD)).toFixed(1)} ${(ZAW - r * Math.cos(kat * RAD)).toFixed(1)}`
const klinS = (x: number, a: number, b: number) => (b - a < 0.02 ? '' : `M${x.toFixed(1)} ${ZAW}L${promien(x, a)}L${promien(x, b)}Z`)

/** kolor rozchodzi się z diody jak otwierający się wachlarz: najpierw promień w górę, potem oba ramiona obiegają kadr */
const wachlarz = (a: number, p: V3, kadr: (t: number) => Kadr, dl = 0.5) => (t: number): [number, number][] | null => {
  if (t >= a + dl) return null
  const [x, y] = naEkran(kadr(t), p)
  const r = 2700 * k(t, a - 0.02, a + dl * 0.36, OUT) + 20
  const f = lerp(5, 180, k(t, a + dl * 0.14, a + dl, IO))
  const P: [number, number][] = [[x, y]]
  const n = Math.max(2, Math.ceil(f / 6))
  for (let i = -n; i <= n; i++) P.push([x + r * Math.sin((f * i * RAD) / n), y - r * Math.cos((f * i * RAD) / n)])
  return P
}
const sciezka = (P: [number, number][]) => (P.length < 3 ? 'M0 0Z' : `M${P.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`)
/** ta część wielokąta, która leży na prawo od x0 */
const prawaCzesc = (P: [number, number][], x0: number) => {
  const W: [number, number][] = []
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length]
    if (a[0] >= x0) W.push(a)
    if (a[0] >= x0 !== b[0] >= x0) W.push([x0, a[1] + ((x0 - a[0]) * (b[1] - a[1])) / (b[0] - a[0])])
  })
  return W
}

// ───────────────────────── napisy na szczękach ─────────────────────────

const PLYTKA: React.CSSProperties = { position: 'absolute', whiteSpace: 'pre', fontSize: 62, fontWeight: 650, letterSpacing: '-0.022em', lineHeight: 1.15, color: TUSZ, background: '#FFFFFF', borderRadius: 18, padding: '10px 30px 14px', transform: 'translateX(-50%)' }
/** płytka jeździ razem ze szczęką: st = styl szczęki */
const NaSzczece: React.FC<{ st: React.CSSProperties; children: React.ReactNode }> = ({ st, children }) => <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, ...st }}>{children}</div>
const wej = (t: number, a: number, b: number) => ({ opacity: k(t, a, a + 0.16) * (1 - k(t, b - 0.14, b)), dy: 26 * (1 - k(t, a, a + 0.24, OUT)) })

// ───────────────────────── wielkie słowo z dwóch części ─────────────────────────

/** słowo za drukarką złożone z dwóch części; styk liter leży dokładnie na linii szczęk (xs = jej położenie w px), więc klin nigdy nie tnie litery */
const dwaSlowa = (d: Drukarka, w: ReturnType<typeof haslo>, [a, b]: [string, string], c: Kadr, xs: number, kol: string, kryc: number) => {
  if (kryc <= 0.003) return
  const m = w.miejsce(d)
  const [sa, sb, sc] = [a, b, a + b].map((x) => d.szerHasla(x) * m.h)
  const odst = sc - sa - sb // naturalne światło między literami
  const p = (o: number): V3 => [m.poz[0] + Math.cos(m.a) * o, m.poz[1], m.poz[2] - Math.sin(m.a) * o]
  let o = sa + odst / 2 - sc / 2
  for (let i = 0; i < 5; i++) {
    const [x0, x1] = [naEkran(c, p(o))[0], naEkran(c, p(o + 1))[0]]
    o += (xs - x0) / (x1 - x0)
  }
  d.haslo(a, p(o - odst / 2 - sa / 2), m.h, m.a, kol, kryc)
  d.haslo(b, p(o + odst / 2 + sb / 2), m.h, m.a, kol, kryc)
}

// ───────────────────────── pogięta etykieta ─────────────────────────

const ETYK = new WeakMap<Drukarka, THREE.Mesh>()
/** zmięta etykieta leżąca na torze; początek układu na jej środku */
const pogieta = (d: Drukarka) => {
  let m = ETYK.get(d)
  if (!m) {
    const g = new THREE.PlaneGeometry(9.8, 5.1, 70, 40)
    let z = 41
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    const fa = Array.from({ length: 7 }, (_, i) => ({ a: los() * Math.PI, f: 0.16 + 0.13 * i, p: los(), h: 0.62 / (1 + 0.75 * i) }))
    const P = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) {
      const [x, y] = [P.getX(i), P.getY(i)]
      let h = 0
      for (const q of fa) h += q.h * Math.abs(((((x * Math.cos(q.a) + y * Math.sin(q.a)) * q.f + q.p) % 1) + 1) % 1 * 2 - 1)
      P.setXYZ(i, x * 0.93 + 0.12 * Math.sin(y * 2.1), y * 0.9 + 0.1 * Math.sin(x * 1.7), h - 0.75 + 0.012 * x * x * Math.sin(y))
    }
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: d.teks.druk, roughness: 0.8, side: THREE.DoubleSide, flatShading: true }))
    m.castShadow = m.receiveShadow = true
    d.g.add(m)
    ETYK.set(d, m)
    const s = m
    d.poZeruj.push(() => (s.visible = false))
  }
  m.visible = true
  return m
}

// ───────────────────────── stan drukarki, ten sam we wszystkich ujęciach ─────────────────────────

const UG = 0.75
/** uchylenie głowicy i dźwigni, która nie doszła do końca */
const KAT0 = 0.07
const LEV0 = 0.27
const ZGIETA: V3 = [1.9, 13.15, 17]

// ───────────────────────── gilotyna (ZT220) ─────────────────────────

const ZACIETE = 0.7
const S_TNIJ = (() => {
  let s = 0
  while (tor(s, UG)[0] < 19.45) s += 0.01
  return s
})()
/** tyle wystaje etykieta po wydruku i pod gilotyną */
const WYDRUK = S_TNIJ + 4.6

// ───────────────────────── schemat czujnika ─────────────────────────

/** zatrzask siedzi w czujniku, ale sygnał nie wychodzi: wj = 0..1 opuszczony zatrzask, sy = droga sygnału, blad = krzyżyk */
const Schemat: React.FC<{ x0: number; sc: number; wj: number; sy: number; blad: number; wst: number; pod: number }> = ({ x0, sc, wj, sy, blad, wst, pod }) => {
  const [X, Y] = [x0 > 850 ? 1480 : 1400, 690]
  const xb = (x0 + 10 + X - 200) / 2 // tu sygnał się urywa
  const xs = lerp(X - 200, xb, sy)
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateX(${sc.toFixed(1)}px)` }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <g transform={`translate(0 ${wst.toFixed(2)})`} strokeLinejoin="round" strokeLinecap="round">
          {/* przewód do drukarki */}
          <path d={`M${X - 200} ${Y + 10}H${x0}`} stroke={TUSZ} strokeOpacity={0.2} strokeWidth={14} fill="none" />
          {sy > 0.01 && <path d={`M${X - 200} ${Y + 10}H${xs.toFixed(1)}`} stroke={CZERW} strokeWidth={14} fill="none" />}
          {/* zatrzask */}
          <g transform={`translate(0 ${(lerp(-760, 0, wj)).toFixed(1)})`}>
            <path d={`M${X - 62} ${Y - 440}H${X + 62}V${Y - 20}L${X + 26} ${Y + 34}H${X - 26}L${X - 62} ${Y - 20}Z`} fill={ZOLTE} stroke={TUSZ} strokeWidth={10} />
            <path d={`M${X - 62} ${Y - 150}H${X + 62}`} stroke={TUSZ} strokeWidth={10} />
          </g>
          {/* czujnik: gniazdo, w które zatrzask wchodzi z góry */}
          <path d={`M${X - 200} ${Y - 90}H${X - 74}V${Y + 46}H${X + 74}V${Y - 90}H${X + 200}V${Y + 140}H${X - 200}Z`} fill="#FFFFFF" stroke={TUSZ} strokeWidth={10} />
          <circle cx={X + 137} cy={Y + 92} r={22} fill={CZERW} stroke={TUSZ} strokeWidth={7} />
          {/* sygnał nie dochodzi */}
          {blad > 0.01 && (
            <g transform={`translate(${xb} ${Y + 10}) scale(${blad.toFixed(3)})`}>
              <circle r={62} fill={CZERW} stroke="#FFFFFF" strokeWidth={10} />
              <path d="M-24 -24L24 24M24 -24L-24 24" stroke="#FFFFFF" strokeWidth={17} />
            </g>
          )}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: X + 100, top: Y - 330, fontSize: 48, fontWeight: 650, color: TUSZ, opacity: pod }}>zatrzask</div>
      <div style={{ position: 'absolute', left: X + 228, top: Y - 6, fontSize: 48, fontWeight: 650, color: TUSZ, opacity: pod }}>czujnik</div>
      <div style={{ position: 'absolute', left: x0 + 60, top: 800, fontSize: 40, fontWeight: 600, color: '#5B6A74', opacity: pod }}>schemat</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const Z230 = H.w === 'ZT230'
  const { PAN, DP, PB, ED } = kadry200(H)
  const OTW = BLEDY.otwarta
  const stan = (d: Drukarka, st: St[], lcd: StanLcd) => {
    panel(d, st)
    if (Z230) d.lcd(lcd)
  }
  const blad = (d: Drukarka) => stan(d, OTW.st(0), OTW.lcd)
  /** styk kolumny z panelem i pokrywy: na nim pęka drukarka */
  const STYK: V3 = [-4.15, 16, 20.6]
  const L0 = LED(0)
  const L1 = LED(1)
  /** usterka od pierwszej klatki filmu: pogięta etykieta pod głowicą, pomarszczona taśma, dźwignia nie do końca; uch = uchylenie (1 = spoczynek) */
  const zacieta = (d: Drukarka, uch = 1, od?: number) => {
    d.glowica.rotation.x = -KAT0 * uch
    d.dzwignia.rotation.x = LEV0 * uch
    d.barwiaca({ kat: KAT0 * uch, zm: 1 })
    d.etykiety({ posuw: 2 * SKOK - 1.9, wystaje: -1.9, druk: 'druk', ugiecie: UG, ...(od === undefined ? {} : { od }) })
    const m = pogieta(d)
    m.position.set(...ZGIETA)
    m.rotation.set(0, 0.12, 0)
  }
  /** po naprawie: gładka taśma i etykieta wystająca o w cm; krawędź paska zawsze wypada na przerwie między etykietami */
  const sprawna = (d: Drukarka, w = 1.6) => {
    d.barwiaca({})
    d.etykiety({ posuw: 2 * SKOK + w, wystaje: w, druk: 'druk', ugiecie: UG })
  }
  const PUSTA = (tlo?: string): Poza => (d) => {
    tylkoPustka(d)
    return { kadr: { poz: [0, 60, 100], cel: [0, 60, 0] }, ust: jasno({ ...(tlo ? { tlo } : {}), podloga: false }) }
  }
  const CIEMNY = '#7E100B'

  const xStyk = (K: Kl[] | ((t: number) => Kadr), p: V3 = STYK): F => (t) => naEkran(typeof K === 'function' ? K(t) : lot(t, K), p)[0]

  // kolejność warstw: wyższe z leży na wierzchu
  const W: { z: number; u: Ujecie }[] = []
  const war = (z: number, u: Ujecie) => W.push({ z, u })
  type Szcz = { od: number; doo: number; poza: Poza; x: F; a: F }
  const lewa = (z: number, { od, doo, poza, x, a }: Szcz) =>
    war(z, { od, doo, poza, sc: (t) => (a(t) >= PRECZ ? 'M0 0Z' : `M-1500 -1500H${(x(t) + 0.6).toFixed(1)}V${ZAW}H-1500Z`), styl: (t) => stylL(x(t), a(t)) })
  const prawa = (z: number, { od, doo, poza, x, a }: Szcz) =>
    war(z, { od, doo, poza, sc: (t) => (a(t) >= PRECZ ? 'M0 0Z' : `M${x(t).toFixed(1)} -1500H3420V${ZAW}H${x(t).toFixed(1)}Z`), styl: (t) => stylP(x(t), a(t)) })
  /** klin między szczękami; gdy szczęki są szerzej, kolor zostaje paskiem (pas stopni) na krawędzi każdej z nich */
  const klin = (z: number, q: { od: number; doo: number; kol: string; x: F; a: F; b: F; pas?: number }) =>
    war(z, {
      od: q.od, doo: q.doo, poza: PUSTA(q.kol),
      sc: (t) => {
        const [x, a, b, p] = [q.x(t), q.a(t), q.b(t), q.pas ?? 3]
        if (a + b < 0.03) return 'M0 0Z'
        const [ia, ib] = [Math.max(0, a - p), Math.max(0, b - p)]
        const s = ia + ib <= 0 ? klinS(x, -a - 0.05, b + 0.05) : `${a > 0.06 && a < PRECZ ? klinS(x, -a - 0.05, -ia) : ''}${b > 0.06 && b < PRECZ ? klinS(x, ib, b + 0.05) : ''}`
        return s || 'M0 0Z'
      },
    })
  /** cała scena na dwóch szczękach; zamknięta jest zwykłym pełnym kadrem */
  const para = (z: number, q: { od: number; doo: number; poza: Poza; x: F; a: F; kol: string; pas?: number; cs?: F }) => {
    const { od, doo, poza, x, a, kol, pas, cs = () => 1 } = q
    const cala = (t: number) => a(t) < 0.02
    klin(z, { od, doo, kol, x, a, b: a, pas })
    war(z, {
      od, doo, poza,
      sc: (t) => (cala(t) ? null : a(t) >= PRECZ ? 'M0 0Z' : `M-1500 -1500H${(x(t) + 0.3).toFixed(1)}V${ZAW}H-1500Z`),
      styl: (t) => (cala(t) ? null : stylL(x(t), a(t), cs(t))),
    })
    war(z, {
      od, doo, poza,
      sc: (t) => (cala(t) || a(t) >= PRECZ ? 'M0 0Z' : `M${(x(t) - 0.3).toFixed(1)} -1500H3420V${ZAW}H${(x(t) - 0.3).toFixed(1)}Z`),
      styl: (t) => stylP(x(t), a(t), cs(t)),
    })
  }
  /**
   * Scena z wielkim słowem: drukarka staje na szczękach niedomknięta (klin między połówkami), a słowo nad nią zatrzaskuje się w całość.
   * Słowo z tłem to osobny pas kadru od góry do yc (tuż nad wierzchem drukarki), dlatego klin kończy się pod literami.
   */
  const paraSlowo = (z: number, q: { od: number; b: number; wy: number; poza: Poza; slowo: Poza; K: Kl[]; kol: string }) => {
    const { od, b, wy, poza, slowo, K, kol } = q
    const x = xStyk(K)
    const zost: F = (t) => 2 + drz(t)
    const a: F = (t) => (t < wy ? wpada(t, od, b, zost(t)) : odpada(t, wy, wy + 0.32, zost(wy)))
    const as: F = (t) => (t < b ? wpada(t, od, b) : t < wy ? 0 : odpada(t, wy, wy + 0.32))
    const yc: F = (t) => {
      const c = lot(t, K)
      return Math.min(...[-12, 12].flatMap((px) => [-20, 20].map((pz) => naEkran(c, [px, GORA200, pz])[1]))) - 10
    }
    // odkąd szczęki zakrywają kadr, pod nimi leży samo tło sceny: połówki stoją bez powiększenia, a rogi się nie odsłaniają
    let pel = b
    for (let t = od; t < b; t += 1 / 240) if (wpada(t, od, b, 2) < 4.4) { pel = t; break }
    war(z - 0.1, { od: pel, doo: wy, poza: (d, t) => { const r = poza(d, t); tylkoPustka(d); return r } })
    para(z, { od, doo: wy + 0.34, poza, x, a, kol, cs: (t) => 1 - k(t, pel, b + 0.08) + k(t, wy, wy + 0.12) })
    const pas = (z0: string) => (t: number) => (as(t) >= PRECZ || as(t) < 0.02 ? 'M0 0Z' : z0 === 'l' ? `M-1500 -1500H${(x(t) + 0.3).toFixed(1)}V${yc(t).toFixed(1)}H-1500Z` : `M${(x(t) - 0.3).toFixed(1)} -1500H3420V${yc(t).toFixed(1)}H${(x(t) - 0.3).toFixed(1)}Z`)
    war(z + 0.1, { od, doo: wy + 0.34, poza: slowo, sc: pas('l'), styl: (t) => stylL(x(t), as(t)) })
    war(z + 0.1, { od, doo: wy + 0.34, poza: slowo, sc: pas('p'), styl: (t) => stylP(x(t), as(t)) })
    war(z + 0.1, { od: b - 0.05, doo: wy + 0.05, poza: slowo, sc: (t) => (as(t) < 0.02 ? `M-10 -10H1930V${yc(t).toFixed(1)}H-10Z` : 'M0 0Z') })
  }
  /** szczęki wpadają z boków i zderzają się w chwili b; do_ = kąt, na którym zostają (niedomknięte odskakują, zamknięte trzymają) */
  const wpada = (t: number, a: number, b: number, do_ = 0) => (t < b ? lerp(PRECZ, do_, k(t, a, b, Easing.bezier(0.5, 0, 0.92, 0.7))) : do_ + (do_ > 0 ? 1.1 * drga(t, b, 3.2, 5.5) : 0))
  /** szczęki odskakują na boki */
  const odpada = (t: number, a: number, b: number, od_ = 0) => lerp(od_, PRECZ, k(t, a, b, Easing.bezier(0.55, 0, 0.9, 0.55)))
  /** klin nigdy nie stoi zupełnie nieruchomo */
  const drz = (t: number) => 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 12.7 + 1)

  // ═════ 1. Dwie połowy z nazwą modelu zatrzaskują się; diody zapalają kadr; klin otwiera się na nowo ═════
  const s2 = S(2)
  const LAT = 0.66
  const RED = Z230 ? T(1, 'pokazuje') - 0.04 : T(1, 'czerwono') - 0.1
  const YEL = Z230 ? 1e9 : T(1, 'żółto') - 0.08
  const PEK = Z230 ? T(1, 'chociaż') - 0.12 : YEL + 0.1 // klin wraca
  const ZJ = Z230 ? T(1, 'pokazuje') - 0.24 : T(1, 'świeci') - 0.1 // kamera rusza do panelu, nazwa schodzi
  const SLO = T(2, 'głowica') // wchodzi słowo OTWARTA
  const O1 = SLO - 0.24
  const O2 = SLO + 0.12
  const DUO: V3 = [(L0[0] + L1[0]) / 2, L0[1] + 0.75, L0[2]]
  const D1 = Z230 ? 14.2 : 14.6
  const k1: Kl[] = [
    { t: 0, az: -13, el: 5, d: 110, cel: [1.8, 21.9, 0], fov: 28 },
    { t: LAT, az: -9, el: 5, d: 104, cel: [1.8, 21.9, 0], fov: 28 },
    { t: ZJ, az: -5, el: 5, d: 101, cel: [1.8, 21.9, 0], fov: 28 },
    ...(Z230
      ? ([
          { t: RED + 0.62, az: -3, el: 4, d: D1 * 1.06, cel: ED, fov: 28 },
          { t: T(1, 'head'), az: -1, el: 4, d: D1, cel: ED, fov: 28 },
          { t: O2 + 0.3, az: 3, el: 4, d: D1 * 1.14, cel: ED, fov: 28 },
        ] as Kl[])
      : ([
          { t: RED + 0.12, az: -8, el: 5, d: 17.4, cel: [DUO[0] + 0.4, DUO[1], DUO[2]], fov: 28 },
          { t: YEL + 0.1, az: -4, el: 4, d: D1, cel: [DUO[0] + 0.5, DUO[1], DUO[2]], fov: 28 },
          { t: O2 + 0.3, az: 3, el: 4, d: D1 * 0.92, cel: [DUO[0] + 0.4, DUO[1], DUO[2]], fov: 28 },
        ] as Kl[])),
  ]
  // ZT230: panel odsuwa się w lewą szczękę, w prawej staje zamknięta głowica
  const bok1: F = (t) => (Z230 ? -0.235 * k(t, PEK - 0.1, PEK + 0.36, IO) : 0)
  const c1 = (t: number): Kadr => { const c = wBok(lot(t, k1), bok1(t)); const w = 0.35 * drga(t, LAT, 8, 9); return { ...c, poz: [c.poz[0], c.poz[1] + w, c.poz[2]], cel: [c.cel[0], c.cel[1] + w, c.cel[2]] } }
  const w1 = haslo({ tx: H.w, ref: lot(1.2, k1, { dryf: 0 }), gora: GORA200, szer: 0.62 })
  const p1 = (kol: 'j' | 'r' | 'y'): Poza => (d, t) => {
    const c = c1(t)
    if (t < RED) stan(d, GOTOWA, RDY)
    else stan(d, ['r', t >= YEL || Z230 ? 'y' : null, null, null, null], OTW.lcd)
    zacieta(d)
    dwaSlowa(d, w1, ['ZT', H.w.slice(2)], c, naEkran(c, STYK)[0], TUSZ, 1 - k(t, ZJ - 0.02, ZJ + 0.14))
    const q = cien(c)
    return { kadr: c, ust: kol === 'r' ? czerwono(q) : kol === 'y' ? zalane(ZOLTE, q) : jasno(q) }
  }
  const xW1 = xStyk(k1) // styk kolumny i pokrywy
  const a1: F = (t) => (t < LAT ? 3.3 * (1 - k(t, 0.06, LAT, Easing.bezier(0.6, 0, 0.95, 0.6))) : 0)
  para(0, { od: 0, doo: RED + 0.6, poza: p1('j'), x: (t) => xW1(Math.min(t, ZJ)), a: (t) => (t < 1.6 ? a1(t) : 0), kol: TUSZ, pas: 9 })
  const W1 = wachlarz(RED, L0, c1)
  const p1r = p1('r')
  const p1y = p1('y')
  if (Z230) war(1, { od: RED, doo: O2 + 0.05, poza: p1r, sc: (t) => { const P = W1(t); return P ? sciezka(P) : null } })
  else {
    // czerwony zalewa cały kadr; żółty tylko prawą szczękę, tę z diodą PAUSE
    war(1, { od: RED, doo: YEL, poza: p1r, sc: (t) => { const P = W1(t); return P ? sciezka(P) : null } })
    const xD = xStyk(k1, [DUO[0], L0[1], L0[2]])
    const a: F = (t) => 1.7 * k(t, PEK, PEK + 0.16, OUT) + 0.9 * drga(t, PEK, 3.4, 5) + drz(t) * k(t, PEK, PEK + 0.3)
    const W2 = wachlarz(YEL, L1, c1, 0.44)
    klin(1, { od: YEL, doo: O2 + 0.05, kol: TLO, x: xD, a, b: a })
    lewa(1, { od: YEL, doo: O2 + 0.05, poza: p1r, x: xD, a })
    prawa(1, { od: YEL, doo: O2 + 0.05, poza: p1r, x: xD, a })
    war(1, {
      od: YEL, doo: O2 + 0.05, poza: p1y,
      sc: (t) => { const P = W2(t); const x = xD(t); return P ? sciezka(prawaCzesc(P, x)) : `M${x.toFixed(1)} -1500H3420V${ZAW}H${x.toFixed(1)}Z` },
      styl: (t) => stylP(xD(t), a(t)),
    })
    const plytka = (tx: string, strona: 'l' | 'p', od: number, doo: number) =>
      B.N.push({
        od, doo, poza: p1r,
        el: (t) => {
          const x = xD(t)
          const w = wej(t, od, doo)
          return (
            <NaSzczece st={strona === 'l' ? stylL(x, a(t)) : stylP(x, a(t))}>
              <div style={{ ...PLYTKA, left: strona === 'l' ? x / 2 + 6 : (x + 1920) / 2, top: 92 + w.dy, opacity: w.opacity }}>{tx}</div>
            </NaSzczece>
          )
        },
      })
    plytka('STATUS na czerwono', 'l', T(2, 'czerwony') - 0.04, O1 + 0.16)
    plytka('PAUSE na żółto', 'p', T(2, 'żółta') - 0.04, O1 + 0.16)
    B.dz('dotyk', T(2, 'czerwony'), 0.7)
    B.dz('dotyk', T(2, 'żółta'), 0.7)
    B.dz('lampka', YEL, 0.9)
    B.dz('uderzenie', PEK + 0.04, 0.9)
  }
  B.dz('uderzenie', LAT, 1)
  B.dz('dzwignia', LAT, 0.7)
  B.dz('szum', ZJ + 0.3, 0.45)
  B.dz('lampka', RED, 0.9)
  B.dz('uderzenie', RED + 0.16, 0.8)

  // zamknięta głowica z bliska: w ZT230 stoi obok ekranu, który twierdzi co innego
  const zamknieta = (K: Kl[], x: number, przed: boolean): Poza => (d, t) => {
    const c = wBok(lot(t, K), x)
    blad(d)
    d.czesci.drzwi.visible = false
    if (przed) zacieta(d)
    else sprawna(d, WYDRUK)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  if (Z230) {
    const [Z1, Z2] = [PEK, PEK + 0.36]
    const X = 1010
    const kM: Kl[] = [
      { t: Z1, az: 70, el: 9, d: 60, cel: [2.6, 16.4, 11], fov: 28 },
      { t: Z2 + 0.2, az: 62, el: 8, d: 47, cel: [3, 16, 12.4], fov: 28 },
      { t: O2 + 0.2, az: 50, el: 8, d: 43, cel: [3, 15.8, 13], fov: 28 },
    ]
    const zost: F = (t) => 1.3 + drz(t)
    const a: F = (t) => (t < Z2 ? zost(t) * k(t, Z2 - 0.03, Z2 + 0.02) : zost(t) + 0.8 * drga(t, Z2, 3.4, 5))
    const b: F = (t) => (t < Z2 ? wpada(t, Z1, Z2, zost(t)) : a(t))
    klin(2, { od: Z1, doo: O2 + 0.05, kol: CIEMNY, x: () => X, a, b, pas: 3 })
    lewa(2, { od: Z2 - 0.05, doo: O2 + 0.05, poza: p1r, x: () => X, a })
    prawa(2, { od: Z1, doo: O2 + 0.05, poza: zamknieta(kM, 0.25, true), x: () => X, a: b })
    B.napis('głowica zamknięta', T(1, 'zamknięta') - 0.1, O1 + 0.1, { x: 1470 })
    B.dz('szum', Z1 + 0.1, 0.45)
    B.dz('uderzenie', Z2, 1)
    B.dz('dotyk', T(1, 'head'), 0.7)
  }

  // ═════ 2. OTWARTA: słowo zatrzaskuje się w całość, a w drukarce klin zostaje; głowica próbuje się domknąć ═════
  const MB = T(2, 'dopóki') + 0.1
  const kB: Kl[] = [
    { t: O1, az: 29, el: 5, d: 114, cel: [1.2, 21.8, 0], fov: 28 },
    { t: O2, az: 26, el: 5, d: 109, cel: [1.2, 21.8, 0], fov: 28 },
    { t: MB + 0.3, az: 21, el: 5, d: 106, cel: [1.2, 21.8, 0], fov: 28 },
  ]
  const wB = haslo({ tx: 'OTWARTA', ref: lot(O2 + 0.6, kB, { dryf: 0 }), gora: GORA200 + 1.4, szer: 0.74 })
  const pB: Poza = (d, t) => {
    const c = lot(t, kB)
    blad(d)
    zacieta(d)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  const pBs: Poza = (d, t) => {
    const c = lot(t, kB)
    tylkoPustka(d)
    dwaSlowa(d, wB, ['OT', 'WARTA'], c, naEkran(c, STYK)[0], '#FFFFFF', 1 - k(t, MB - 0.02, MB + 0.08))
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  paraSlowo(5, { od: O1, b: O2, wy: MB, poza: pB, slowo: pBs, K: kB, kol: CIEMNY })
  B.dz('szum', O1 + 0.06, 0.5)
  B.dz('uderzenie', O2, 1)
  B.dz('prasa', O2 + 0.1, 0.5)

  // z boku: głowica kilka milimetrów nad wałkiem, dwie próby i odskok
  const pr1 = T(2, 'zamknie') + 0.12
  const pr2 = T(2, 'końca') + 0.14
  const D_A = pr2 + 0.18
  const D_B = Math.max(D_A + 0.34, T(2, 'drukarka') + 0.16)
  const s3 = S(3)
  const kC: Kl[] = [
    { t: MB - 0.1, az: 74, el: 4, d: 46, cel: [4.6, 17, 13], fov: 28 },
    { t: MB + 0.4, az: 80, el: 3, d: 27, cel: [5, 15, 15.8], fov: 28 },
    { t: D_B + 0.1, az: 76, el: 3, d: 22, cel: [5, 14.4, 16.4], fov: 28 },
  ]
  const uch: F = (t) => {
    const proba = (a: number) => k(t, a - 0.32, a, IN) * (1 - k(t, a + 0.02, a + 0.16, OUT))
    return 1 - 0.84 * Math.max(proba(pr1), proba(pr2)) + 0.16 * (drga(t, pr1 + 0.1, 6, 7) + drga(t, pr2 + 0.1, 6, 7))
  }
  const pC: Poza = (d, t) => {
    const c = lot(t, kC)
    d.obudowa(false)
    zacieta(d, uch(t), -9)
    d.rolka.visible = d.wieszak.visible = false
    return { kadr: c, ust: czerwono({ ...cien(c), podloga: false }) }
  }
  war(4, { od: MB, doo: D_B + 0.05, poza: pC })
  B.napis('głowica niedomknięta', T(2, 'nie') - 0.06, D_A + 0.06)
  for (const p of [pr1, pr2]) {
    B.dz('dzwignia', p, 0.8)
    B.dz('prasa', p + 0.1, 0.45)
  }

  // STOI: znów całe słowo i klin w drukarce
  const OD3 = s3 - 0.04
  const kD: Kl[] = [
    { t: D_A, az: -16, el: 6, d: 112, cel: [-3.4, 21.8, 0], fov: 28 },
    { t: D_B, az: -13, el: 6, d: 106, cel: [-3.4, 21.8, 0], fov: 28 },
    { t: OD3 + 0.4, az: -9, el: 6, d: 102, cel: [-3.4, 21.8, 0], fov: 28 },
  ]
  const wD = haslo({ tx: 'STOI', ref: lot(D_B + 0.5, kD, { dryf: 0 }), gora: GORA200 + 1.4, szer: 0.6 })
  const pD: Poza = (d, t) => {
    const c = lot(t, kD)
    blad(d)
    zacieta(d)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  const pDs: Poza = (d, t) => {
    const c = lot(t, kD)
    tylkoPustka(d)
    dwaSlowa(d, wD, ['ST', 'OI'], c, naEkran(c, STYK)[0], CZERW, 1 - k(t, OD3 - 0.02, OD3 + 0.08))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  paraSlowo(7, { od: D_A, b: D_B, wy: OD3, poza: pD, slowo: pDs, K: kD, kol: CZERW })
  B.dz('szum', D_A + 0.06, 0.45)
  B.dz('uderzenie', D_B, 1)
  B.dz('szum', OD3 + 0.1, 0.45)

  // ═════ 3–5. Jedno ujęcie: pokrywa, dźwignia w górę, pogięta etykieta, taśma, dźwignia do końca ═════
  const pok = T(3, 'pokrywę')
  const dzw = T(3, 'dźwignię')
  const uwa = T(3, 'uważaj')
  const gor = T(3, 'gorąca')
  const s4 = S(4)
  const wyj = T(4, 'wyjmij')
  const wyg = T(4, 'wygładź')
  const tas = T(4, 'taśmę')
  const s5 = S(5)
  const obr = T(5, 'obróć')
  const konc = T(5, 'końca')
  const ZAB = T(5, 'zablokować') + 0.1
  const s6 = S(6)
  const kE: Kl[] = [
    { t: s3 - 0.1, az: 8, el: 8, d: 128, cel: [0, 21.5, 0], fov: 28 },
    { t: pok + 0.4, az: 22, el: 12, d: 116, cel: [-0.6, 22.4, 0], fov: 28 },
    { t: dzw + 0.16, az: 34, el: 13, d: 58, cel: [0.6, 18.4, 8], fov: 28 },
    { t: uwa, az: 38, el: 12, d: 46, cel: [1, 17.6, 11], fov: 28 },
    { t: s4 - 0.1, az: 36, el: 10, d: 41, cel: [1.2, 16.8, 12], fov: 28 },
    { t: T(4, 'nic') + 0.14, az: 10, el: 11, d: 21, cel: [1.7, 14.1, 17], fov: 28 },
    { t: wyj, az: 13, el: 13, d: 21.5, cel: [1.6, 14.4, 17], fov: 28 },
    { t: wyj + 0.7, az: 8, el: 12, d: 26, cel: [1.8, 16, 17], fov: 28 },
    { t: wyg + 0.3, az: 15, el: 11, d: 30, cel: [1.8, 18, 15.6], fov: 28 },
    { t: s5 + 0.1, az: 32, el: 11, d: 44, cel: [0.6, 17.8, 12], fov: 28 },
    { t: konc, az: 40, el: 9, d: 45, cel: [0.6, 16.8, 12], fov: 28 },
    { t: ZAB - 0.04, az: 40, el: 9, d: 43, cel: [0.6, 16.6, 12], fov: 28 },
    { t: ZAB + 0.5, az: 36, el: 9, d: 50, cel: [0.2, 17.2, 10], fov: 28 },
    { t: s6 + 0.4, az: 33, el: 9, d: 51, cel: [0.2, 17.2, 10], fov: 28 },
  ]
  // 1 = głowica w górze; przed końcem dźwignia dochodzi z oporem, potem zaskakuje
  const op: F = (t) =>
    t < obr ? k(t, dzw + 0.14, T(3, 'góry') + 0.1, IO)
    : t < ZAB - 0.09 ? lerp(1, 0.24, k(t, obr + 0.06, T(5, 'dół') + 0.16, IO)) - 0.12 * k(t, T(5, 'do'), konc + 0.2, IO)
    : 0.12 * (1 - k(t, ZAB - 0.09, ZAB, IN))
  const xE = xStyk(kE)
  const aE: F = (t) => {
    if (t >= ZAB) return 0
    const x = xE(t)
    const przy = k(x, 40, 330, (v) => v)
    return przy * k(t, pok + 0.1, pok + 0.6) * (Math.max(0.55, 2.7 * op(t)) + drz(t) + 0.5 * drga(t, T(3, 'góry') + 0.12, 3.4, 6))
  }
  const pE: Poza = (d, t) => {
    const c0 = lot(t, kE)
    const ws = 0.3 * drga(t, ZAB, 9, 9) // zatrzask wstrząsa kadrem
    const c: Kadr = { ...c0, poz: [c0.poz[0], c0.poz[1] + ws, c0.poz[2]], cel: [c0.cel[0], c0.cel[1] + ws, c0.cel[2]] }
    if (t < ZAB + 0.05) blad(d)
    else stan(d, PAUZA, RDY)
    d.otworz(k(t, pok - 0.28, pok + 0.42, IOQ) + 0.012 * drga(t, pok + 0.42, 5, 7))
    const o = op(t)
    const gl = t < ZAB - 0.09 ? k(o, 0.12, 1, (v) => v) * 0.94 + 0.06 : (0.06 * o) / 0.12
    const g = t < obr ? lerp(2 * KAT0, 1, o) : gl
    d.glowica.rotation.x = -0.5 * g + 0.008 * drga(t, ZAB, 11, 12)
    d.dzwignia.rotation.x = 1.35 * (t < obr ? Math.max(LEV0 / 1.35, k(t, dzw - 0.04, T(3, 'góry') - 0.04, IO)) : o) + 0.03 * drga(t, ZAB, 11, 10)
    // zmarszczki znikają od góry w dół, za ręcznym wygładzeniem
    const fr = lerp(-4, 32, k(t, wyg, tas + 0.46, IO))
    d.barwiaca({ kat: 0.5 * g, zm: t < wyg ? 1 : fr > 31 ? 0 : (s, q) => 1 - k(fr - (q.L - s), 0, 4) })
    const nap = k(t, wyg + 0.1, s5 + 0.1)
    d.etykiety({ posuw: 2 * SKOK - 1.9 + 3.5 * nap, wystaje: lerp(-1.9, 1.6, nap), druk: 'druk', ugiecie: UG })
    if (t < wyj + 0.8) {
      const m = pogieta(d)
      const u = k(t, wyj - 0.04, wyj + 0.66, Easing.bezier(0.5, 0, 0.9, 0.6))
      m.position.set(ZGIETA[0] + 11 * u * u, ZGIETA[1] + 0.7 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 1.5 * u * u, ZGIETA[2] + 17 * u)
      m.rotation.set(0.5 * u, 0.12 + 0.8 * u, -0.6 * u)
    }
    return { kadr: c, ust: jasno(cien(c)) }
  }
  para(6, { od: OD3, doo: s6 + 0.2, poza: pE, x: xE, a: aE, kol: CZERW, pas: 5 })
  const srodekE = 1240
  B.napis('dźwignia do góry', T(3, 'obróć') - 0.02, uwa - 0.1, { x: srodekE })
  B.podpis('gorąca głowica', (t) => [10.4, 12.7 + 4.7 * op(t), 17.2], uwa + 0.3, s4 - 0.12, 210, 190, { poza: pE, tlo: ZOLTE })
  B.podpis('pogięta etykieta', [3.4, 13.1, 19.1], T(4, 'nic') + 0.06, wyj - 0.12, 210, 210, { poza: pE })
  B.napis('taśma bez zmarszczek', tas - 0.1, s5 + 0.24)
  B.napis('do samego końca', T(5, 'do') - 0.04, ZAB - 0.2, { x: srodekE })
  B.napis('głowica zablokowana', ZAB + 0.16, s6 - 0.16, { x: srodekE })
  B.dz('pokrywa', pok + 0.04, 0.7)
  B.dz('dzwignia', dzw + 0.2, 0.8)
  B.dz('wysun', T(3, 'góry'), 0.45)
  B.dz('syk', uwa + 0.3, 0.45)
  B.dz('szum', s4 + 0.2, 0.45)
  B.dz('marszcz', wyj + 0.12, 0.8)
  B.dz('oderwij', wyj + 0.2, 0.4)
  B.dz('napiecie', tas + 0.2, 0.7)
  B.dz('wysun', obr + 0.24, 0.45)
  B.dz('dzwignia', T(5, 'dół') + 0.1, 0.6)
  B.dz('dzwignia', ZAB, 1)
  B.dz('uderzenie', ZAB, 1)
  B.dz('lampka', ZAB + 0.06, 0.5)

  // ═════ 6. Zielono, pauza, druk ═════
  const F1 = s6 - 0.14
  const F2 = s6 + 0.2
  const ZIE = Z230 ? T(6, 'zniknął') + 0.02 : T(6, 'zielony') - 0.06
  const PAU = T(6, 'pauzę') - 0.02
  const dru = T(6, 'drukuj')
  const G1 = dru - 0.44
  const G2 = dru - 0.08
  const s7 = S(7)
  const DG6 = Z230 ? DP * 0.98 : DP * 1.3
  const P6: V3 = Z230 ? PB : [PAN[0] + 0.13 * DG6, PAN[1] - 0.2, PAN[2]]
  const kF: Kl[] = [
    { t: F1, az: -13, el: 6, d: DG6 * 1.1, cel: P6, fov: 28 },
    { t: ZIE, az: -6, el: 5, d: DG6, cel: P6, fov: 28 },
    { t: PAU, az: 1, el: 5, d: DG6 * 0.94, cel: P6, fov: 28 },
    { t: G2 + 0.3, az: 4, el: 5, d: DG6 * 0.92, cel: P6, fov: 28 },
  ]
  const cF = (t: number) => lot(t, kF)
  const pF = (kol: boolean): Poza => (d, t) => {
    const c = cF(t)
    stan(d, t < PAU + 0.06 ? PAUZA : GOTOWA, RDY)
    sprawna(d)
    d.wcisnij(KL.pause, wcis(t, PAU))
    return { kadr: c, ust: kol ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  const pFj = pF(false)
  para(9, { od: F1, doo: ZIE + 0.55, poza: pFj, x: () => 960, a: (t) => (t > F2 + 0.6 ? 0 : wpada(t, F1, F2)), kol: TUSZ, pas: 0.6 })
  const W6 = wachlarz(ZIE, L0, cF)
  war(10, { od: ZIE, doo: G2 + 0.7, poza: pF(true), sc: (t) => { const P = W6(t); return P ? sciezka(P) : null } })
  B.R.push({ i: KL.pause, od: PAU - 0.16, doo: PAU + 0.02, poza: pFj })
  B.napis('przycisk pauzy', T(6, 'naciśnij') + 0.02, G1 + 0.1, { x: 1370 })
  B.dz('szum', F1 + 0.1, 0.4)
  B.dz('uderzenie', F2, 0.8)
  B.dz('lampka', ZIE, 1)
  B.dz('uderzenie', ZIE + 0.16, 1)
  B.dz('dotyk', PAU, 1)
  B.dz('klik', PAU + 0.02, 0.8)
  const kG: Kl[] = [
    { t: G1, az: 20, el: 6, d: 112, cel: [0, 21.8, 0], fov: 28 },
    { t: G2, az: 16, el: 6, d: 106, cel: [0, 21.8, 0], fov: 28 },
    { t: s7 + 0.4, az: 9, el: 6, d: 102, cel: [0, 21.8, 0], fov: 28 },
  ]
  const wG = haslo({ tx: 'DRUKUJE', ref: lot(G2 + 0.6, kG, { dryf: 0 }), gora: GORA200, szer: 0.78 })
  const KG = Z230 ? s7 + 0.08 : s7 - 0.06
  const XG = 1100
  const pG: Poza = (d, t) => {
    const c = lot(t, kG)
    stan(d, GOTOWA, RDY)
    const p = (x: number) => bieg(x, G2 - 0.06, s7 - 0.1, 1)
    sprawna(d, 1.6 + ((WYDRUK - 1.6) * p(t)) / p(1e6))
    dwaSlowa(d, wG, ['DRUK', 'UJE'], c, XG, '#FFFFFF', 1 - k(t, KG - 0.03, KG + 0.07))
    return { kadr: c, ust: zalane(ZIEL, cien(c)) }
  }
  const aG: F = (t) => (t < KG ? (t > G2 + 0.5 ? 0 : wpada(t, G1, G2)) : odpada(t, KG, KG + 0.32))
  para(12, { od: G1, doo: KG + 0.38, poza: pG, x: () => XG, a: Z230 ? (t) => (t < KG ? aG(t) : 0) : aG, kol: '#0C6B33', pas: 0.6 })
  B.dz('uderzenie', G2, 1)
  B.dz('druk', G2 - 0.06, 0.5, { dl: s7 - 0.1 - G2 })

  // ═════ 7–8. Diody albo komunikat zostają: w lewej szczęce panel, w prawej przyczyna ═════
  const s8 = S(8)
  const [zgl, ad, li] = [T(8, 'zgłoś'), T(8, 'serwis'), T(8, 'link')]
  const XJ = Z230 ? 900 : 760
  const [J1, J2] = Z230 ? [s7 + 0.06, s7 + 0.4] : [T(7, 'te') - 0.16, T(7, 'te') + 0.18]
  const SW = s8 - 0.06 // prawa szczęka odskakuje, pod nią schemat
  const kJ: Kl[] = [
    { t: J1, az: -8, el: 4, d: Z230 ? 15.4 : 13.6, cel: Z230 ? ED : [(L0[0] + L1[0]) / 2 + 0.3, L0[1] + 0.3, L0[2]], fov: 28 },
    { t: s8, az: -2, el: 4, d: Z230 ? 14.8 : 13, cel: Z230 ? ED : [(L0[0] + L1[0]) / 2 + 0.3, L0[1] + 0.3, L0[2]], fov: 28 },
    { t: zgl + 0.4, az: 4, el: 4, d: Z230 ? 14.4 : 12.6, cel: Z230 ? ED : [(L0[0] + L1[0]) / 2 + 0.3, L0[1] + 0.3, L0[2]], fov: 28 },
  ]
  const pJ: Poza = (d, t) => {
    const c = wBok(lot(t, kJ), (XJ / 2 - 960) / 1920)
    blad(d)
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  const PRB = Z230 ? T(7, 'widzi') + 0.06 : 1e9 // ZT230: szczęki próbują się domknąć i nie mogą
  const zJ: F = (t) => 1.3 + drz(t) - 1.05 * k(t, PRB - 0.26, PRB, IN) * (1 - k(t, PRB + 0.02, PRB + 0.16, OUT)) + 0.5 * drga(t, PRB + 0.12, 4, 6)
  const aJ: F = (t) => (t < J2 ? wpada(t, J1, J2, zJ(t)) : zJ(t) + 0.8 * drga(t, J2, 3.4, 5))
  const aJp: F = (t) => (Z230 ? aJ(t) : t < J2 ? zJ(t) * k(t, J2 - 0.03, J2 + 0.02) : aJ(t))
  const aS: F = (t) => (t < SW ? aJp(t) : odpada(t, SW, SW + 0.3, zJ(SW)))
  const xJ: F = () => XJ
  // lewa szczęka z panelem zostaje aż do końca; pod spodem ta sama scena w całości, z niej wyrasta plansza końcowa
  war(13, { od: J2, doo: zgl + 0.6, poza: pJ })
  const pS = PUSTA()
  prawa(14, { od: J2, doo: zgl + 0.6, poza: pS, x: xJ, a: aJp })
  klin(15, { od: J1, doo: zgl + 0.6, kol: CIEMNY, x: xJ, a: aJ, b: aJp, pas: 3 })
  lewa(16, { od: J1, doo: zgl + 0.6, poza: pJ, x: xJ, a: aJ })
  const srodekP = (XJ + 1920) / 2
  B.dz('uderzenie', J2, 1)
  B.dz('szum', J1 + 0.08, 0.45)
  if (Z230) {
    const kM: Kl[] = [
      { t: J1, az: 48, el: 9, d: 52, cel: [3, 16, 12], fov: 28 },
      { t: J2 + 0.3, az: 54, el: 8, d: 44, cel: [3.2, 15.8, 12.8], fov: 28 },
      { t: SW + 0.4, az: 66, el: 7, d: 38, cel: [3.6, 15.6, 13.4], fov: 28 },
    ]
    const b: F = (t) => (t < J2 ? wpada(t, J1, J2, zJ(t)) : aS(t))
    prawa(16, { od: J1, doo: SW + 0.36, poza: zamknieta(kM, (srodekP - 960) / 1920, false), x: xJ, a: b })
    B.napis('komunikat zostaje', T(7, 'nie') - 0.1, PRB - 0.3, { x: srodekP })
    B.napis('głowica zamknięta', T(7, 'że') - 0.02, SW + 0.02, { x: srodekP })
    B.dz('prasa', PRB, 0.7)
    B.dz('uderzenie', PRB + 0.02, 0.6)
  } else {
    // moduł gilotyny dosuwa się do drukarki i zaskakuje, kamera schodzi do ostrza
    const MOD = T(7, 'gilotyną') + 0.12
    const STOP = T(7, 'zatnie') + 0.12
    const kH: Kl[] = [
      { t: KG - 0.05, az: 34, el: 11, d: 116, cel: [1, 15.4, 4], fov: 28 },
      { t: MOD, az: 28, el: 11, d: 104, cel: [1, 17.4, 5], fov: 28 },
      { t: J1, az: 26, el: 12, d: 92, cel: [1.4, 17, 7], fov: 28 },
      { t: STOP - 0.1, az: 18, el: 14, d: 31, cel: [2.6, 13.4, 19.6], fov: 28 },
      { t: SW + 0.4, az: 9, el: 12, d: 28, cel: [2.6, 13.3, 19.7], fov: 28 },
    ]
    const cH = (t: number) => wBok(lot(t, kH), ((srodekP - 960) / 1920) * k(t, J1 - 0.2, J2 + 0.3, IO))
    const szarp = [T(7, 'się') + 0.1, T(7, 'ostrze') + 0.24]
    const pH: Poza = (d, t) => {
      const c = cH(t)
      if (t < J2 - 0.1) stan(d, GOTOWA, RDY)
      else blad(d)
      const p = szarp.reduce((s, x) => s + 0.3 * k(t, x, x + 0.1) * (1 - k(t, x + 0.12, x + 0.3)), 0)
      const w = 4.6 + p + 0.05 * drga(t, STOP, 14, 9)
      sprawna(d, S_TNIJ + w)
      const noz = ZACIETE * k(t, STOP - 0.08, STOP, IN) + 0.05 * drga(t, STOP, 13, 8) + szarp.reduce((s, x) => s + 0.05 * drga(t, x, 15, 12), 0)
      d.op.pokazGilotyne({ noz: Math.max(0, noz) })
      wlasne(d).szyba(1 - 0.88 * k(t, STOP - 0.62, STOP - 0.2)) // osłona przezroczysta: widać ostrze
      // zwykła przednia osłona pochyla się, wychodzi do przodu i odjeżdża w prawo
      if (t < KG + 1) {
        const pr = d.czesci.przod
        const th = 0.4 * k(t, KG + 0.16, KG + 0.4, IO)
        const [py, pz] = [1.3, 20]
        pr.visible = true
        pr.rotation.x = th
        pr.position.set(
          80 * k(t, KG + 0.36, KG + 0.92, Easing.bezier(0.5, 0, 0.8, 0.8)),
          py - (py * Math.cos(th) - pz * Math.sin(th)),
          pz - (py * Math.sin(th) + pz * Math.cos(th)) + 9 * k(t, KG + 0.2, KG + 0.5, IO),
        )
      }
      const u = 1 - k(t, KG + 0.24, MOD, Easing.bezier(0.35, 0, 0.85, 0.7))
      d.op.gilotyna.position.set(0, 2.4 * u, 62 * u - 0.12 * Math.abs(drga(t, MOD, 5, 9)))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    war(11, { od: KG, doo: J2 + 0.06, poza: pH })
    prawa(16, { od: J2, doo: SW + 0.36, poza: pH, x: xJ, a: aS })
    // krawędź ostrza, które zatrzymało się w połowie etykiety
    B.N.push({
      od: STOP + 0.06, doo: SW + 0.04, poza: pH,
      el: (t, c) => {
        const P = [-3.95, 2.6, 9.15].map((x) => naEkran(c, [x, 10.75 + (1.05 * Math.abs(x - 2.6)) / 6.55 + 1.75 * ZACIETE, 19.48]))
        const D = `M${P.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
        const u = k(t, STOP + 0.06, STOP + 0.42, IO)
        return (
          <NaSzczece st={stylP(XJ, aS(t))}>
            <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, SW - 0.1, SW + 0.02) }}>
              {([['#FFFFFF', 18], [CZERW, 9]] as const).map(([kol, g]) => (
                <path key={kol} d={D} pathLength={1} fill="none" stroke={kol} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
              ))}
            </svg>
          </NaSzczece>
        )
      },
    })
    B.napis('moduł gilotyny', T(7, 'gilotyną') - 0.04, J1)
    B.napis('te same diody', T(7, 'same') - 0.02, T(7, 'zatnie') - 0.2, { x: XJ / 2 + 6 })
    B.napis('zacięte ostrze', T(7, 'zatnie') - 0.04, SW + 0.02, { x: srodekP })
    B.dz('klik', KG + 0.2, 0.6)
    B.dz('wysun', KG + 0.5, 0.6)
    B.dz('uderzenie', MOD, 1)
    B.dz('klik', MOD, 0.8)
    B.dz('klik', STOP, 0.9)
    B.dz('prasa', STOP, 0.7)
    for (const x of szarp) B.dz('klik', x + 0.06, 0.45)
  }

  // schemat w prawej szczęce: zatrzask siedzi w gnieździe, sygnał nie dochodzi do drukarki
  const SN = SW + 0.72
  const BL = Math.max(T(8, 'działa') + 0.02, SN + 0.3)
  B.N.push({
    od: SW + 0.24, doo: zgl + 0.5, poza: pS,
    el: (t) => {
      const kr = k(t, zgl - 0.14, zgl + 0.1, IN)
      return (
        <div style={{ position: 'absolute', inset: 0, clipPath: `path('M${klinPrawy(XJ, aJp(t))}')` }}>
          <Schemat
            x0={XJ + 20}
            sc={1300 * (1 - k(t, SW + 0.24, SW + 0.56, OUT)) + 1300 * kr}
            wj={k(t, SW + 0.44, SN, IN)}
            sy={k(t, SN + 0.04, BL, IO)}
            blad={k(t, BL - 0.04, BL + 0.12, Easing.out(Easing.back(2.2)))}
            wst={9 * drga(t, SN, 8, 9)}
            pod={k(t, SN, SN + 0.2) * (1 - k(t, zgl - 0.3, zgl - 0.14))}
          />
        </div>
      )
    },
  })
  B.napis('czujnik zamknięcia głowicy', T(8, 'czujnik') - 0.02, zgl - 0.2, { x: srodekP })
  B.napis('naprawa w serwisie', T(8, 'naprawa') - 0.02, zgl - 0.2, { x: srodekP, y: 920 })
  B.dz('wysun', SW + 0.3, 0.5)
  B.dz('uderzenie', SN, 0.9)
  B.dz('klik', SN, 0.7)
  B.dz('prasa', BL, 0.7)

  // ═════ koniec ═════
  W.map((w, i) => ({ ...w, i })).sort((a, b) => a.z - b.z || a.i - b.i).forEach(({ u }) => B.ujecie(u))
  scenaKoncowa(B, { zgl, ad, li, p: L0, reszta: (d) => { if (Z230) d.lcd(RDY) } })
  return { zgl, ad, li }
}

/** obszar prawej szczęki w px (do przycięcia nakładki 2D) */
const klinPrawy = (x: number, b: number) => `${x} ${ZAW}L${promien(x, b)}L3400 -1200V${ZAW}Z`

export const Zt220OtwartaGlowica = utworzFilm('ZT220', film)
export const Zt230OtwartaGlowica = utworzFilm('ZT230', film)
