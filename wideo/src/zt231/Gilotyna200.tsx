import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, czerwono, jasno, lot, type Kl } from './Film'
import { wlasne } from './Gilotyna'
import { BLEDY, GORA200, GOTOWA, RDY, kadry200 } from './Zestaw200'
import { zlacza } from './dodatki'
import { ET_X, SKOK, WALEK, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, cien, ekranPoWlaczeniu, haslo, oknoSlowa, otwarta, panel, poWlaczeniu200, scenaKoncowa, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// Błąd gilotyny (ZT230: CUT ERROR, ZT220: STATUS czerwona i PAUSE żółta): ostrze stanęło na drodze etykiet.
// Motyw: cięcie. Kadr rozcina jedna prosta linia, obie części rozsuwają się na boki jak dwa arkusze i odsłaniają następną scenę.
// Tak samo rozcięte są wielkie słowa: ostrze zacina się w połowie, przecina słowo do końca, a pod nim stoi już następne, całe.

/** wysokość zablokowanego ostrza: boki etykiety przecięte, środek jeszcze trzyma */
const ZACIETE = 0.7
/** ostrze wysunięte tak, że widać je całe */
const CALE = 0.92
const S_TNIJ = (() => {
  let s = 0
  while (tor(s)[0] < 19.45) s += 0.01
  return s
})()
const XL = -3.95
const XP = 9.15
const XS = 2.6
/** krawędź tnąca w układzie ostrza (litera V) */
const krawedz = (x: number) => 10.75 + (1.05 * Math.abs(x - XS)) / 6.55
/** górna krawędź szczeliny: druga połowa nożyc */
const GORNA = 12.72
const SRUBA: V3 = [6.2, 5.2, 14.9]

// ───────────────────────── własne części: radełkowana śruba silnika i klej na górnej krawędzi ─────────────────────────

type Moje = { sruba: THREE.Mesh; klej: THREE.Mesh[] }
const MO = new WeakMap<Drukarka, Moje>()
const moje = (d: Drukarka): Moje => {
  const jest = MO.get(d)
  if (jest) return jest
  const s = new THREE.Shape()
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2
    const r = 0.43 + 0.035 * Math.sign(Math.sin(a * 10))
    i ? s.lineTo(r * Math.cos(a), r * Math.sin(a)) : s.moveTo(r, 0)
  }
  const sruba = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), d.mat.szaryM)
  sruba.position.set(SRUBA[0], SRUBA[1], 14.84)
  sruba.castShadow = true
  d.op.gilotyna.add(sruba)
  const wzor = d.op.klejNoza
  const klej = Array.from({ length: 9 }, (_, i) => {
    const w = wzor[i + 3]
    const x = -0.9 + i * 0.88
    const g = w.geometry.clone()
    g.computeBoundingBox()
    const b = g.boundingBox!
    g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0)
    const m = new THREE.Mesh(g, w.material)
    m.position.set(x, 12.93 + 0.05 * Math.sin(i * 2.3), 19.345)
    m.userData.x = x
    m.visible = false
    d.op.gilotyna.add(m)
    return m
  })
  const w = { sruba, klej }
  d.poZeruj.push(() => {
    sruba.rotation.z = 0
    for (const m of klej) m.visible = false
  })
  MO.set(d, w)
  return w
}
/** warstwa cieczy na ostrzu na odcinku od xa do xb */
const naloz = (m: THREE.Mesh, xa: number, xb: number, kryc: number) => {
  const i = (x: number) => Math.round(clamp01((x - XL) / (XP - XL)) * 120)
  const [a, b] = [i(xa), i(xb)]
  m.visible = b > a && kryc > 0.005
  m.geometry.setDrawRange(a * 6 * 14, (b - a) * 6 * 14)
  ;(m.material as THREE.MeshPhysicalMaterial).opacity = kryc
}
/** patyczek na wysokości y; od = odległość od ostrza, trzonek do widza i w górę */
const patyk = (d: Drukarka, x: number, y: number, od: number, obrot = 0.6) => {
  d.patyczek.visible = true
  d.patyczek.position.set(x, y + 0.5 * od, 19.82 + od)
  d.patyczek.rotation.set(-2.3, 0, obrot)
}

// ───────────────────────── etykiety: wysuw, cięcie, odcięty kawałek ─────────────────────────

const ostrze = (t: number, C: number[]) => C.reduce((m, c) => Math.max(m, k(t, c - 0.07, c, IN) * (1 - k(t, c + 0.1, c + 0.22))), 0)
const wysuw = (t: number, C: number[], a: number) => {
  let p = a
  for (const c of C) {
    if (t < c) return SKOK * k(t, p, c - 0.07, Easing.bezier(0.3, 0, 0.5, 1))
    p = c + 0.16
  }
  return 0
}
/** odcięty kawałek zjeżdża po obudowie gilotyny i spada na stosik; każdy ląduje dokładnie na poprzednim */
const kawalek = (d: Drukarka, i: number, dt: number) => {
  const g = d.tasmy[i]
  g.g.visible = dt >= 0
  if (dt < 0) return
  const sm = S_TNIJ + SKOK / 2
  const [zc, yc] = tor(sm)
  const LAD = 0.26
  const u = Math.min(dt, LAD)
  const y = dt < LAD ? lerp(yc, 0.13, (u / LAD) ** 2) : 0.13
  const z = zc + 34 * u + 4 * (1 - Math.exp(-Math.max(0, dt - LAD) * 14))
  const pl = k(dt, 0.04, LAD)
  const a = -0.62 * Math.sin(Math.PI * clamp01(u / LAD))
  g.ustaw(S_TNIJ, S_TNIJ + SKOK, (s) => {
    const [z1, y1] = tor(s)
    const [rz, ry] = [lerp(z1 - zc, s - sm, pl), lerp(y1 - yc, 0, pl)]
    return [z + rz * Math.cos(a) - ry * Math.sin(a), y + rz * Math.sin(a) + ry * Math.cos(a)]
  }, ET_X, S_TNIJ + SKOK, 'druk')
}
/** praca gilotyny: etykiety wychodzą, w chwilach C są odcinane; zwraca położenie ostrza */
const praca = (d: Drukarka, t: number, C: number[], a: number) => {
  const w = wysuw(t, C, a)
  d.etykiety({ posuw: S_TNIJ + w + 2 * SKOK, wystaje: S_TNIJ + w, druk: 'druk' })
  const n = C.filter((c) => c <= t).length
  for (let j = Math.max(0, n - 3); j < n; j++) kawalek(d, j % 3, t - C[j])
  return ostrze(t, C)
}
/** etykieta zatrzymana na ostrzu: napęd próbuje ją przesunąć i odpuszcza */
const zaciete = (d: Drukarka, t: number, od: number, szarp: number[] = []) => {
  const p = szarp.reduce((s, x) => s + 0.3 * k(t, x, x + 0.1) * (1 - k(t, x + 0.12, x + 0.3)), 0)
  const w = 4.6 + p + 0.05 * drga(t, od, 14, 9)
  d.etykiety({ posuw: w + S_TNIJ + 2 * SKOK, wystaje: S_TNIJ + w, druk: 'druk' })
  return ZACIETE + 0.05 * drga(t, od, 13, 8) + szarp.reduce((s, x) => s + 0.05 * drga(t, x, 15, 12), 0)
}

// ───────────────────────── cięcie kadru ─────────────────────────

/** prosta linia cięcia: punkt i kąt w stopniach (0 = poziomo) */
type Linia = { x?: number; y?: number; kat: number }
const osie = ({ x = 960, y = 540, kat }: Linia) => {
  const a = (kat * Math.PI) / 180
  return { x, y, u: [Math.cos(a), Math.sin(a)], n: [-Math.sin(a), Math.cos(a)] }
}
const pas = (l: Linia, dol: boolean) => {
  const { x, y, u, n } = osie(l)
  const R = 3200
  const z = dol ? R : -R
  const P = [[-R, 0], [R, 0], [R, z], [-R, z]].map(([a, b]) => `${(x + a * u[0] + b * n[0]).toFixed(1)} ${(y + a * u[1] + b * n[1]).toFixed(1)}`)
  return `M${P.join('L')}Z`
}
const DL = 0.56
/** odsunięcie połowy w chwili tt po cięciu w t: mała szczelina, potem ucieczka; strome linie rozjeżdżają się w poziomie, płaskie w pionie, więc brzegi arkuszy zostają na brzegach kadru */
const odsun = (tt: number, t: number, kat: number): [number, number] => {
  const p = 11 * k(tt, t, t + 0.05) + 1440 * k(tt, t + 0.06, t + DL, Easing.in(Easing.poly(2.3)))
  return Math.abs(kat) > 45 ? [-p * Math.sign(kat), 0] : [0, p]
}
/**
 * Stara scena rozcięta w chwili t: obie części rozsuwają się w poprzek linii. Wywołać zaraz po dodaniu nowej sceny (od ≤ t).
 * zLewej = z której strony wjeżdża ostrze.
 */
const rozsun = (B: Budowa, t: number, stara: Poza, l: Linia, o: { zLewej?: boolean; g?: number } = {}) => {
  const { zLewej = true, g = 0.85 } = o
  const { x, y, u } = osie(l)
  for (const s of [-1, 1])
    B.ujecie({
      od: t,
      doo: t + DL,
      sc: () => pas(l, s > 0),
      poza: stara,
      styl: (tt) => {
        const q = odsun(tt, t, l.kat)
        return { transform: `translate(${(s * q[0]).toFixed(1)}px,${(s * q[1]).toFixed(1)}px)` }
      },
    })
  // biała linia ostrza przebiega przez kadr; po cięciu zostaje jako krawędź obu arkuszy, a pod nimi wąski cień
  B.N.push({
    od: t - 0.13,
    doo: t + DL,
    el: (tt) => {
      const f = k(tt, t - 0.13, t, (v) => v * v)
      const R = 1300
      const a = zLewej ? -1 : 1
      const q = odsun(tt, t, l.kat)
      const kat = (Math.atan2(u[1], u[0]) * 180) / Math.PI
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'hidden' }}>
          <defs>
            <linearGradient id="cienCiecia" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0B1A26" stopOpacity={0.3} />
              <stop offset="1" stopColor="#0B1A26" stopOpacity={0} />
            </linearGradient>
          </defs>
          {tt < t ? (
            <line x1={x + a * R * u[0]} y1={y + a * R * u[1]} x2={x + a * (R - 2 * R * f) * u[0]} y2={y + a * (R - 2 * R * f) * u[1]} stroke="#FFFFFF" strokeWidth={9} />
          ) : (
            [-1, 1].map((s) => (
              <g key={s} transform={`translate(${x + s * q[0]} ${y + s * q[1]}) rotate(${kat + (s > 0 ? 180 : 0)})`}>
                <rect x={-1800} y={0} width={3600} height={Math.min(44, (Math.abs(q[0]) + q[1]) * 1.9)} fill="url(#cienCiecia)" />
                <rect x={-1800} y={-6} width={3600} height={7} fill="#FFFFFF" />
              </g>
            ))
          )}
        </svg>
      )
    },
  })
  B.dz('ciecie', t, g)
  B.dz('wysun', t + 0.24, 0.4)
}

/**
 * Wielkie słowo rozcięte w poziomie: ostrze wjeżdża z lewej, zacina się w połowie (a), po chwili przechodzi do końca (c),
 * górna i dolna część starego słowa odjeżdżają w przeciwne strony. Pod spodem (w scenie na dole) stoi już nowe słowo.
 * yc = środek liter na ekranie, yb = dolny brzeg paska ze słowem (nad drukarką).
 */
const tnijSlowo = (B: Budowa, q: { a: number; c: number; stara: Poza; yc: number; yb: number; ciemny: string }) => {
  const { a, c, stara, yc, yb, ciemny } = q
  const kon = c + 0.44
  const X0 = 1000 // tu ostrze staje
  const kat = (t: number) => (2.1 * k(t, a, a + 0.07, OUT) + 0.55 * drga(t, a + 0.03, 9, 7)) * (1 - k(t, c - 0.08, c - 0.01, IN))
  // klin: lewa górna część odchyla się, gdy ostrze utknie w połowie
  B.ujecie({ od: a, doo: c, sc: () => `M-20 -20H${X0}V${yc}H-20Z`, poza: stara, styl: (t) => ({ transformOrigin: `${X0}px 0px`, transform: `skewY(${kat(t).toFixed(3)}deg)` }) })
  const jazda = (t: number) => 18 * k(t, c, c + 0.05) + 2000 * k(t, c + 0.03, kon, Easing.in(Easing.poly(2.1)))
  B.ujecie({ od: c, doo: kon, sc: () => `M-20 -20H1940V${yc}H-20Z`, poza: stara, styl: (t) => ({ transform: `translateX(${-jazda(t).toFixed(1)}px)` }) })
  B.ujecie({ od: c, doo: kon, sc: () => `M-20 ${yc}H1940V${yb}H-20Z`, poza: stara, styl: (t) => ({ transform: `translateX(${jazda(t).toFixed(1)}px)` }) })
  B.N.push({
    od: a - 0.12,
    doo: c + 0.12,
    el: (t) => {
      const h = Math.tan((Math.max(0, kat(t)) * Math.PI) / 180) * X0
      const x = t < c - 0.08 ? X0 * k(t, a - 0.12, a, (v) => v) : lerp(X0, 1960, k(t, c - 0.08, c, (v) => v))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {t > a && t < c && <path d={`M${X0} ${yc}L-1 ${yc - h}V${yc}Z`} fill={ciemny} />}
          <line x1={-10} y1={yc} x2={x} y2={yc} stroke="#FFFFFF" strokeWidth={7} opacity={1 - k(t, c + 0.02, c + 0.12)} />
        </svg>
      )
    },
  })
  B.dz('klik', a, 0.8)
  B.dz('prasa', a + 0.02, 0.7)
  B.dz('ciecie', c, 0.9)
  B.dz('wysun', c + 0.2, 0.4)
}

/** krawędź ostrza narysowana na wierzchu: etykieta i osłona jej nie zasłaniają */
const obrys = (B: Budowa, a: number, b: number, noz: number, poza: Poza, kol = CZERW) =>
  B.N.push({
    od: a,
    doo: b,
    poza,
    el: (t, c) => {
      const d = `M${[XL, XS, XP].map((x) => naEkran(c, [x, krawedz(x) + 1.75 * noz, 19.48])).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
      const u = k(t, a, a + 0.4, IO)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, b - 0.14, b) }}>
          {([['#FFFFFF', 18], [kol, 9]] as const).map(([z, g]) => (
            <path key={z} d={d} pathLength={1} fill="none" stroke={z} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${u} 1.2`} opacity={u > 0 ? 1 : 0} />
          ))}
        </svg>
      )
    },
  })

// kabel i gniazdko za drukarką
const GN: V3 = [-43, 13, -36]
const GN_K = (-158 * Math.PI) / 180
const kabel = (d: Drukarka, wys: number) => {
  const v = [Math.sin(GN_K), Math.cos(GN_K)]
  d.dod.sciana(GN, GN_K)
  d.dod.zasilanie(0, { poz: [GN[0] + v[0] * (wys - 1.45), GN[1] - 0.02 * wys * wys, GN[2] + v[1] * (wys - 1.45)], obrY: GN_K, obrX: -0.02 * wys }, [[-13, 0.6, -40], [-26, 0.5, -55], [-41, 1.6, -58 - 0.4 * wys]])
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED } = H
  const Z230 = H.w === 'ZT230'
  const { ED } = kadry200(H)
  const W = zlacza(H.w).wlacznik
  const BL = BLEDY.gilotyna
  const zle = (d: Drukarka, t: number) => {
    panel(d, BL.st(t))
    if (Z230) d.lcd(BL.lcd)
  }
  const dobrze = (d: Drukarka) => {
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
  }
  const bezPradu = (d: Drukarka) => {
    panel(d, [null, null, null, null, null])
    if (Z230) d.lcd(null)
  }
  const J = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const R = (p: (d: Drukarka, t: number) => Kadr): Poza => (d, t) => { const c = p(d, t); return { kadr: c, ust: czerwono(cien(c)) } }

  // ═════ 1. Gilotyna tnie w rytm, trzecie cięcie rozcina kadr razem z nazwą; ostrze staje w połowie etykiety ═════
  const C1 = [0.55, 1.05, 1.55]
  const CI = T(1, 'gilotyną') - 0.04
  const STOP = T(1, 'stanęła')
  const s2 = S(2)
  const s3 = S(3)
  const kA: Kl[] = [
    { t: 0, az: -17, el: 6, d: 116, cel: [0, 21.6, 0], fov: 28 },
    { t: CI + 0.6, az: -4, el: 5, d: 101, cel: [0, 22.2, 0], fov: 28 },
  ]
  const w0 = haslo({ tx: H.w, ref: lot(1, kA, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const pA = J((d, t) => {
    const c = lot(t, kA)
    dobrze(d)
    d.op.pokazGilotyne({ noz: praca(d, t, C1, 0.02) })
    w0(d, c, 1, TUSZ)
    return c
  })
  const PANB = Z230 ? 12.4 : 10.6
  const pok = T(1, Z230 ? 'pokazuje' : 'świeci')
  const FL = Z230 ? T(1, 'cut') - 0.14 : T(1, 'czerwono') - 0.06
  const SZE: Kl = { t: 0, az: 3, el: 5, d: 110, cel: [0, 22.4, 0], fov: 28 }
  const kB: Kl[] = [
    { t: CI - 0.1, az: 44, el: 23, d: 31, cel: [2.6, 11.6, 19.8], fov: 30 },
    { t: STOP, az: 33, el: 18, d: 24, cel: [2.6, 12.2, 19.8], fov: 30 },
    { t: STOP + 0.36, az: 26, el: 16, d: 23, cel: [2.4, 12.4, 19.8], fov: 30 },
    { t: pok + 0.24, az: -8, el: 4, d: PANB, cel: ED, fov: 28 },
    { t: FL + 0.02, az: 1, el: 3, d: PANB * 0.92, cel: ED, fov: 28 },
    ...(Z230
      ? [{ ...SZE, t: FL + 0.46 }, { ...SZE, t: s2 + 2, az: 9, d: 108 }]
      : [{ ...SZE, t: FL + 0.52, d: 88, cel: [0, 15.6, 0] as V3 }, { ...SZE, t: s2 + 0.8, az: 9, d: 85, cel: [0, 15.6, 0] as V3 }]),
  ]
  const szarp1 = [STOP + 0.3]
  const p1 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, kB)
    // etykieta wychodzi, ostrze rusza w górę i staje w połowie drogi
    if (t < STOP) {
      const w = 4.6 * k(t, CI - 0.1, STOP - 0.06, Easing.bezier(0.3, 0, 0.5, 1))
      d.etykiety({ posuw: S_TNIJ + w + 2 * SKOK, wystaje: S_TNIJ + w, druk: 'druk' })
      d.op.pokazGilotyne({ noz: ZACIETE * k(t, STOP - 0.07, STOP, IN) })
      dobrze(d)
    } else {
      d.op.pokazGilotyne({ noz: zaciete(d, t, STOP, szarp1) })
      zle(d, t)
    }
    wlasne(d).szyba(0.16 + 0.84 * k(t, STOP + 0.4, pok + 0.1))
    return c
  }
  const p1j = J(p1)
  B.ujecie({ od: 0, poza: pA })
  B.ujecie({ od: CI, poza: p1j })
  rozsun(B, CI, pA, { x: 960, y: 520, kat: -34 }, { zLewej: false })
  obrys(B, STOP + 0.04, pok - 0.02, ZACIETE, p1j)
  C1.forEach((c) => B.dz('ciecie', c, 0.32))
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.05, 0.35, { dl: CI - 0.1 })
  B.dz('druk', CI + 0.06, 0.4, { dl: STOP - CI - 0.1 })
  B.dz('prasa', STOP, 1)
  B.dz('klik', STOP, 0.9)
  for (const x of szarp1) B.dz('klik', x + 0.06, 0.6)
  B.dz('szum', pok, 0.45)
  B.dz('uderzenie', FL + 0.06, 1)
  B.dz('lampka', FL, 0.9)

  // ═════ 1b–2. ZT230: CUT ERROR rozcięte na BŁĄD GILOTYNY. ZT220: kadr na pół, czerwony i żółty jak obie diody ═════
  const MAK: Kl = { t: 0, az: 20, el: 15, d: 21, cel: [2.6, 12.4, 19.8], fov: 30 }
  const na = T(2, 'na')
  const slowa = (tx1: string, tx2: string, kl: Kl[], s1: number, s2: number, a: number, c: number, we: number, wy: number) => {
    const w1 = haslo({ tx: tx1, ref: lot(s1, kl, { dryf: 0 }), gora: GORA200, szer: 0.84 })
    const w2 = haslo({ tx: tx2, ref: lot(s2, kl, { dryf: 0 }), gora: GORA200, szer: 0.84 })
    return (d: Drukarka, k0: Kadr, t: number, stare: boolean) => {
      const wej = oknoSlowa(t, we, 1e9)
      if (stare || t < c) w1(d, k0, stare ? 1 : wej, '#FFFFFF', { dy: stare ? 0 : -0.8 * (1 - k(t, we, we + 0.26, OUT)) })
      else w2(d, k0, 1 - k(t, wy - 0.12, wy), '#FFFFFF')
    }
  }
  let stara2: Poza // co widać tuż przed sceną 3
  if (Z230) {
    const a = 5.36
    const c = 5.66
    const M2 = T(2, 'się') + 0.04
    const sl = slowa('CUT ERROR', 'BŁĄD GILOTYNY', kB, a - 0.2, (c + M2) / 2 + 0.1, a, c, FL + 0.32, 1e9)
    const p1c = R((d, t) => { const k0 = p1(d, t); sl(d, k0, t, false); return k0 })
    const p1s = R((d, t) => { const k0 = p1(d, t); sl(d, k0, t, true); return k0 })
    B.ujecie({ od: FL, krag: { p: LED(0), dl: 0.3 }, poza: p1c })
    tnijSlowo(B, { a, c, stara: p1s, yc: 252, yb: 396, ciemny: '#8F120E' })
    B.dz('uderzenie', FL + 0.34, 0.9)
    const kM: Kl[] = [
      { ...MAK, t: M2 - 0.05, az: 40, el: 20, d: 27 },
      { ...MAK, t: na + 0.3, az: 24, d: 20.5 },
      { ...MAK, t: s3 + 0.6, az: 12, el: 13, d: 19 },
    ]
    const sz = [na + 0.02, T(2, 'etykiet') + 0.02]
    const pM = R((d, t) => {
      zle(d, t)
      d.op.pokazGilotyne({ noz: zaciete(d, t, 0, sz) })
      wlasne(d).szyba(0.16)
      return lot(t, kM)
    })
    B.ujecie({ od: M2, poza: pM })
    rozsun(B, M2, p1c, { x: 960, y: 262, kat: 5 })
    obrys(B, M2 + 0.3, s3 - 0.16, ZACIETE, pM)
    B.napis('ostrze na drodze etykiet', Math.max(na - 0.04, M2 + 0.44), s3 - 0.18)
    for (const x of sz) B.dz('klik', x + 0.06, 0.6)
    stara2 = pM
  } else {
    // prawa połowa kadru robi się żółta: dwie diody, dwa kolory
    const ZO = T(1, 'żółto') - 0.04
    const l: Linia = { x: 985, y: 540, kat: 97 }
    const p1c = R(p1)
    const p1z: Poza = (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, cien(c)) } }
    B.ujecie({ od: FL, krag: { p: LED(0), dl: 0.3 }, poza: p1c })
    B.ujecie({
      od: ZO,
      sc: (t) => {
        const { x, y, u, n } = osie(l)
        const g = 1200 * k(t, ZO, ZO + 0.26, IO)
        const P = [[-900, 0], [900, 0], [900, -g], [-900, -g]].map(([i, j]) => `${(x + i * u[0] + j * n[0]).toFixed(1)} ${(y + i * u[1] + j * n[1]).toFixed(1)}`)
        return `M${P.join('L')}Z`
      },
      doo: s2 + 0.16 + DL,
      poza: p1z,
    })
    B.N.push({ od: ZO - 0.1, doo: s2 + 0.16, el: (t) => { const { x, y, u } = osie(l); const f = lerp(-700, 700, k(t, ZO - 0.1, ZO + 0.02, (v) => v)); return <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}><line x1={x - 700 * u[0]} y1={y - 700 * u[1]} x2={x + f * u[0]} y2={y + f * u[1]} stroke="#FFFFFF" strokeWidth={9} /></svg> } })
    B.napis('STATUS', T(1, 'czerwono') + 0.24, s2 + 0.02, { x: 330, y: 150, rozm: 92 })
    B.napis('PAUSE', T(1, 'żółto') + 0.06, s2 + 0.02, { x: 1540, y: 150, rozm: 92 })
    B.dz('ciecie', ZO, 0.8)
    B.dz('uderzenie', ZO + 0.08, 0.8)

    // 2. zablokowane ostrze; potem te same diody przy otwartej głowicy
    const M2 = s2 + 0.16
    const W2 = T(2, 'te') - 0.12
    const sz = [T(2, 'zatrzymało') + 0.02, na, T(2, 'etykiet') + 0.04]
    const kM: Kl[] = [
      { ...MAK, t: M2 - 0.05, az: 44, el: 21, d: 28 },
      { ...MAK, t: T(2, 'zatrzymało') + 0.2, az: 28, d: 21 },
      { ...MAK, t: W2 + 0.6, az: 6, el: 13, d: 19.5 },
    ]
    const pM = R((d, t) => {
      zle(d, t)
      d.op.pokazGilotyne({ noz: zaciete(d, t, 0, sz) })
      wlasne(d).szyba(0.16)
      return lot(t, kM)
    })
    B.ujecie({ od: M2, poza: pM })
    // rozcinają się obie połowy: czerwona i żółta
    rozsun(B, M2, p1c, { x: l.x, y: l.y, kat: l.kat })
    const zolta = B.U.find((u) => u.poza === p1z)!
    zolta.doo = M2
    const gorna = B.U.find((u) => u.poza === p1c && u.od === M2)!
    gorna.poza = p1z
    obrys(B, M2 + 0.3, W2 - 0.1, ZACIETE, pM)
    B.napis('ostrze na drodze etykiet', na - 0.04, W2 - 0.12)
    for (const x of sz) B.dz('klik', x + 0.06, 0.6)

    const a = T(2, 'przy') - 0.1
    const c = a + 0.28
    const G2 = T(2, 'więc') + 0.02
    const kW: Kl[] = [
      { ...SZE, t: W2 - 0.05, az: -12, d: 112 },
      { ...SZE, t: a, az: -6, d: 109 },
      { ...SZE, t: G2 + 0.6, az: 1, d: 107 },
    ]
    const sl = slowa('BŁĄD GILOTYNY', 'OTWARTA GŁOWICA', kW, a - 0.3, (c + G2) / 2 + 0.1, a, c, W2 + 0.02, 1e9)
    const pw = (d: Drukarka, t: number, stare: boolean) => {
      const k0 = lot(t, kW)
      zle(d, t)
      d.op.pokazGilotyne({ noz: zaciete(d, t, 0) })
      sl(d, k0, t, stare)
      return k0
    }
    const pW = R((d, t) => pw(d, t, false))
    B.ujecie({ od: W2, poza: pW })
    rozsun(B, W2, pM, { x: 960, y: 600, kat: -9 }, { zLewej: false })
    tnijSlowo(B, { a, c, stara: R((d, t) => pw(d, t, true)), yc: 262, yb: 404, ciemny: '#8F120E' })
    B.podpis('te same diody', [(LED(0)[0] + LED(1)[0]) / 2, LED(0)[1] - 0.1, LED(0)[2]], T(2, 'same') - 0.02, a - 0.12, -470, 170, { poza: pW })
    B.dz('lampka', T(2, 'diody'), 0.8)

    // głowica dociśnięta dźwignią
    const DOC = T(2, 'dociśnij') + 0.24
    const kG: Kl[] = [
      { t: G2 - 0.05, az: 70, el: 14, d: 62, cel: [1.4, 15.6, 9], fov: 28 },
      { t: DOC, az: 52, el: 13, d: 46, cel: [2.4, 15, 11], fov: 28 },
      { t: s3 + 0.6, az: 42, el: 12, d: 43, cel: [2.6, 14.8, 12], fov: 28 },
    ]
    const pG = J((d, t) => {
      zle(d, t)
      d.otworz(1)
      d.op.pokazGilotyne({ noz: zaciete(d, t, 0) })
      otwarta(d, 1)
      const gl = 1 - k(t, T(2, 'ją') - 0.04, DOC - 0.08, IN)
      const dw = 1 - (0.75 * k(t, T(2, 'ją') + 0.1, DOC - 0.06, IO) + 0.25 * k(t, DOC - 0.06, DOC, IN))
      d.glowica.rotation.x = -0.5 * gl + 0.012 * drga(t, DOC, 11, 11)
      d.dzwignia.rotation.x = 1.35 * dw + 0.03 * drga(t, DOC, 11, 10)
      return lot(t, kG)
    })
    B.ujecie({ od: G2, poza: pG })
    rozsun(B, G2, pW, { x: 960, y: 262, kat: 5 })
    B.napis('głowica dociśnięta', DOC - 0.02, s3 - 0.16)
    B.dz('szum', G2 + 0.3, 0.4)
    B.dz('dzwignia', DOC, 1)
    B.dz('uderzenie', DOC, 0.5)
    stara2 = pG
  }

  // ═════ 3. Wyłącznik, kabel z gniazdka; ostrze jest ostre ═════
  const wyl = T(3, 'wyłącz') + 0.12
  const kab = T(3, 'kabel') + 0.06
  const O3 = T(3, 'ostrze') - 0.12
  const ostre = T(3, 'ostre')
  const s4 = S(4)
  const C3 = s3 - 0.03
  const gc: V3 = [GN[0] - 1.5, GN[1], GN[2] - 4]
  const k3: Kl[] = [
    { t: C3 - 0.05, az: -140, el: 13, d: 40, cel: [W[0], W[1] + 1, W[2]], fov: 28 },
    { t: wyl - 0.04, az: -160, el: 6, d: 15, cel: W, fov: 28 },
    { t: wyl + 0.3, az: -164, el: 6, d: 15.5, cel: [W[0] - 0.4, W[1] - 0.3, W[2]], fov: 28 },
    { t: kab - 0.1, az: -186, el: 10, d: 40, cel: gc, fov: 28 },
    { t: O3 + 0.6, az: -194, el: 9, d: 33, cel: gc, fov: 28 },
  ]
  const p3: Poza = (d, t) => {
    d.op.pokazGilotyne({ noz: ZACIETE })
    if (t > wyl) bezPradu(d)
    else zle(d, t)
    d.dod.wlacznik(1 - k(t, wyl - 0.03, wyl + 0.03, (x) => x))
    kabel(d, 7.5 * k(t, kab, kab + 0.42, Easing.bezier(0.6, 0, 0.25, 1)))
    const c = lot(t, k3)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: C3, poza: p3 })
  rozsun(B, C3, stara2, { x: 960, y: 540, kat: Z230 ? -14 : -78 }, { zLewej: Z230 })
  B.napis('wyłącznik z tyłu', wyl - 0.16, Math.min(wyl + 0.62, kab - 0.4))
  B.napis('kabel z gniazdka', kab - 0.04, O3 - 0.18)
  B.dz('przelacznik', wyl, 1)
  B.dz('szum', kab - 0.3, 0.4)
  B.dz('wtyczka', kab + 0.1, 0.8)

  const kO: Kl[] = [
    { t: O3 - 0.05, az: 52, el: 20, d: 34, cel: [2.6, 11.6, 20], fov: 28 },
    { t: ostre - 0.06, az: 24, el: 15, d: 37, cel: [2.6, 13.2, 20], fov: 28 },
    { t: s4 + 0.6, az: 8, el: 14, d: 36, cel: [2.6, 13.2, 20], fov: 28 },
  ]
  const wO = haslo({ tx: 'OSTRE', ref: lot(ostre + 0.7, kO, { dryf: 0 }), szer: 0.62, gora: 7, gl: 4 })
  const pO: Poza = (d, t) => {
    const c = lot(t, kO)
    tylkoPustka(d)
    d.op.pokazGilotyne({ noz: CALE })
    wlasne(d).szyba(0.14)
    wO(d, c, oknoSlowa(t, ostre - 0.02, 1e9), TUSZ, { dy: -0.6 * (1 - k(t, ostre - 0.02, ostre + 0.24, OUT)) })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: O3, poza: pO })
  rozsun(B, O3, p3, { x: 960, y: 540, kat: 68 })
  obrys(B, T(3, 'ostrze') + 0.1, s4 - 0.12, CALE, pO)
  B.napis('nie dotykaj palcami', T(3, 'nie') - 0.04, s4 - 0.16, { y: 930 })
  B.dz('uderzenie', ostre + 0.02, 0.9)

  // ═════ 4. Pokrywa, etykiety z gilotyny, śruba, osłona (jedno ujęcie) ═════
  const s5 = S(5)
  const s6 = S(6)
  const pkr = T(4, 'pokrywę')
  const ety = T(4, 'etykiety')
  const gil = T(4, 'gilotyny')
  const odk = T(4, 'odkręć')
  const sru = T(4, 'śrubę')
  const zdj = T(4, 'zdejmij')
  const osl = T(4, 'osłonę')
  const C4 = s4 - 0.03
  const k4: Kl[] = [
    { t: C4 - 0.05, az: 30, el: 12, d: 112, cel: [0, 19, 0], fov: 28 },
    { t: pkr + 0.12, az: 42, el: 15, d: 98, cel: [1, 21, 2], fov: 28 },
    { t: ety - 0.05, az: 36, el: 25, d: 44, cel: [2.4, 13.4, 16], fov: 28 },
    { t: gil + 0.3, az: 28, el: 26, d: 36, cel: [2.6, 12.8, 18], fov: 28 },
    { t: odk + 0.14, az: 26, el: 13, d: 14, cel: [2.7, 13.5, 20.3], fov: 28 },
    { t: zdj - 0.06, az: 14, el: 13, d: 15.5, cel: [2.7, 13.3, 20.3], fov: 28 },
    { t: osl + 0.1, az: 6, el: 20, d: 32, cel: [2.6, 13.8, 19.6], fov: 28 },
    { t: s5 + 0.6, az: 0, el: 21, d: 30, cel: [2.6, 13.2, 19.6], fov: 28 },
  ]
  const p4 = J((d, t) => {
    const c = lot(t, k4)
    d.otworz(k(t, pkr - 0.12, pkr + 0.44, IO) + 0.01 * drga(t, pkr + 0.44, 5, 7))
    otwarta(d, 0.8 * k(t, pkr + 0.4, ety - 0.02, IO))
    const w = k(t, ety + 0.02, gil + 0.42, Easing.bezier(0.5, 0, 0.3, 1))
    const dl = lerp(S_TNIJ + 4.6, -10, w)
    d.etykiety({ posuw: dl + 4 * SKOK, wystaje: dl, druk: 'druk' })
    const sr = 2.3 * k(t, odk + 0.1, sru + 0.3, Easing.bezier(0.3, 0, 0.7, 1)) + 26 * k(t, sru + 0.3, sru + 0.62, IN)
    const os = 2.6 * k(t, zdj - 0.02, zdj + 0.24, IO) + 24 * k(t, zdj + 0.24, osl + 0.34, IN)
    d.op.pokazGilotyne({ noz: ZACIETE, srubaCm: sr, oslonaCm: os, klej: -99 })
    d.op.sruba.visible = sr < 27
    wlasne(d)
    for (const m of moje(d).klej) m.visible = true
    bezPradu(d)
    return c
  })
  B.ujecie({ od: C4, poza: p4 })
  rozsun(B, C4, pO, { x: 960, y: 225, kat: -5 }, { zLewej: false })
  B.napis('etykiety z gilotyny', T(4, 'wyjmij') - 0.02, odk - 0.14)
  B.napis('odkręć śrubę', odk - 0.02, zdj - 0.14)
  B.napis('zdejmij osłonę', zdj - 0.02, s5 - 0.18, { y: 930 })
  B.dz('pokrywa', pkr + 0.1, 0.8)
  B.dz('dzwignia', pkr + 0.56, 0.6)
  B.dz('wysun', ety + 0.25, 0.7)
  B.dz('pokretlo', odk + 0.2, 0.8)
  B.dz('pokretlo', sru + 0.08, 0.7)
  B.dz('klik', sru + 0.32, 0.5)
  B.dz('wysun', zdj + 0.12, 0.7)
  B.dz('szum', osl + 0.1, 0.4)

  // ═════ 5. Ostrze schowane: śruba silnika wysuwa je w całości ═════
  const C5 = s5 - 0.03
  const obr = T(5, 'obróć')
  const sil = T(5, 'silnika')
  const cal = T(5, 'całe')
  const k5: Kl[] = [
    { t: C5 - 0.05, az: 22, el: 27, d: 30, cel: [2.6, 11.4, 20], fov: 28 },
    { t: T(5, 'schowało') + 0.2, az: 34, el: 27, d: 27, cel: [2.6, 11.4, 20], fov: 28 },
    { t: obr + 0.3, az: 66, el: 19, d: 44, cel: [3.4, 8.2, 18], fov: 28 },
    { t: cal - 0.24, az: 60, el: 20, d: 39, cel: [3.8, 8.0, 18], fov: 28 },
    { t: cal + 0.36, az: 34, el: 24, d: 30, cel: [2.6, 11.4, 19.6], fov: 28 },
    { t: s6 + 0.6, az: 28, el: 23, d: 28, cel: [2.6, 11.8, 19.6], fov: 28 },
  ]
  const kr5 = (t: number) => k(t, T(5, 'śrubę') + 0.02, cal - 0.02, Easing.bezier(0.35, 0.05, 0.5, 1))
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    tylkoPustka(d)
    d.op.pokazGilotyne({ noz: CALE * kr5(t), oslonaCm: 99, srubaCm: 99, klej: -99 })
    d.op.sruba.visible = false
    wlasne(d)
    const m5 = moje(d)
    m5.sruba.rotation.z = -9 * kr5(t)
    for (const m of m5.klej) m.visible = true
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: C5, poza: p5 })
  rozsun(B, C5, p4, { x: 960, y: 540, kat: 74 })
  B.podpis('ostrze schowane', [XS, 11.86, 19.6], T(5, 'się') - 0.02, obr - 0.1, 380, -230, { poza: p5 })
  B.podpis('śruba silnika', SRUBA, T(5, 'śrubę') - 0.04, cal - 0.2, 190, 200, { poza: p5 })
  B.napis('widać całe ostrze', cal - 0.1, s6 - 0.16)
  // łukowa strzałka wokół śruby, jak na rysunku w instrukcji
  B.N.push({
    od: T(5, 'śrubę') - 0.06,
    doo: cal - 0.12,
    poza: p5,
    el: (t, c) => {
      const a0 = -9 * kr5(t) * 0.5
      const P = (a: number, r = 2.3): string => { const [x, y] = naEkran(c, [SRUBA[0] + r * Math.cos(a), SRUBA[1] + r * Math.sin(a), SRUBA[2] - 0.2]); return `${x.toFixed(1)} ${y.toFixed(1)}` }
      const LUK = 4.1 * k(t, T(5, 'śrubę') - 0.06, T(5, 'śrubę') + 0.3, OUT)
      const pk = Array.from({ length: 40 }, (_, i) => P(a0 + 2.4 - (LUK * i) / 39))
      const g = a0 + 2.4 - LUK
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, cal - 0.28, cal - 0.14) }}>
          <path d={`M${pk.join('L')}`} fill="none" stroke={CZERW} strokeWidth={15} strokeLinejoin="round" />
          <path d={`M${P(g - 0.42)}L${P(g + 0.02, 2.95)}L${P(g + 0.02, 1.65)}Z`} fill={CZERW} />
        </svg>
      )
    },
  })
  obrys(B, cal - 0.08, s6 - 0.02, CALE, p5)
  B.dz('szum', obr + 0.2, 0.4)
  B.dz('pokretlo', T(5, 'śrubę') + 0.2, 0.8)
  B.dz('pokretlo', sil + 0.24, 0.8)
  B.dz('pokretlo', T(5, 'będzie') + 0.06, 0.6)
  B.dz('klik', cal, 0.9)

  // ═════ 6. Klej: najpierw ostrze, potem górna krawędź; czekanie w ciszy ═════
  const C6 = s6 - 0.03
  const s7 = S(7)
  const zet = T(6, 'zetrzyj') - 0.06
  const ZK = T(6, 'ostrza') + 0.42
  const G0 = T(6, 'górnej') - 0.02
  const G1 = T(6, 'krawędzi') + 0.56
  const pcz = T(6, 'poczekaj')
  const NZ6 = 0.72
  const PRZEJ = Easing.bezier(0.4, 0.1, 0.6, 0.9)
  const xK = (t: number) => lerp(XL + 0.3, XP - 0.3, k(t, zet, ZK, PRZEJ))
  const xG = (t: number) => lerp(XP - 1.2, XL + 1.6, k(t, G0, G1, PRZEJ))
  const yV = (x: number) => krawedz(x) + 1.75 * NZ6 - 0.28
  const k6: Kl[] = [
    { t: C6 - 0.05, az: -34, el: 22, d: 27, cel: [1.4, 12.2, 19.6], fov: 28 },
    { t: zet - 0.1, az: -18, el: 19, d: 14.5, cel: [-0.2, 12.4, 19.6], fov: 28 },
    { t: ZK - 0.1, az: 10, el: 19, d: 14.5, cel: [5.4, 12.4, 19.6], fov: 28 },
    { t: G0 + 0.2, az: 8, el: 15, d: 13.5, cel: [4.6, 12.7, 19.6], fov: 28 },
    { t: G1, az: -12, el: 15, d: 14.5, cel: [0.8, 12.6, 19.6], fov: 28 },
    { t: s7 + 0.6, az: 6, el: 21, d: 20, cel: [2.6, 12.3, 19.6], fov: 28 },
  ]
  const p6 = J((d, t) => {
    const c = lot(t, k6)
    d.otworz(1)
    otwarta(d, 0.8)
    d.etykiety({ posuw: 4 * SKOK - 10, wystaje: -10, druk: 'druk' })
    bezPradu(d)
    d.op.pokazGilotyne({ noz: NZ6, oslonaCm: 99, srubaCm: 99, klej: t < zet ? -99 : xK(t) })
    d.op.sruba.visible = false
    for (const m of moje(d).klej) m.visible = m.userData.x < (t < G0 ? 99 : xG(t))
    const wl = wlasne(d)
    ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set('#DCEFF7')
    // wilgoć schnie od lewej, w tej samej kolejności, w jakiej przeszedł patyczek
    naloz(wl.mokre, lerp(XL, XP, k(t, pcz + 0.1, s7 - 0.15, (v) => v)), t < zet ? XL : Math.min(XP, xK(t)), 0.34)
    const na6 = 1.4 * (1 - k(t, zet - 0.2, zet, IN))
    if (t < G0 - 0.2) {
      const pr = k(t, zet, zet + 0.1) * (1 - k(t, ZK - 0.1, ZK))
      patyk(d, xK(t), yV(xK(t)) + 0.1 * Math.sin(t * 36) * pr, 9 * (1 - k(t, s6 + 0.05, T(6, 'z'), OUT)) + na6 + 1.6 * k(t, ZK, G0 - 0.2, IO), 0.6 + 0.06 * Math.sin(t * 36) * pr)
    } else {
      const u = k(t, G0 - 0.2, G0, IO)
      const pr = k(t, G0, G0 + 0.1) * (1 - k(t, G1 - 0.1, G1))
      patyk(d, xG(t), lerp(yV(xK(ZK)), GORNA + 0.2, u) + 0.08 * Math.sin(t * 36) * pr, 1.6 * (1 - u) + 14 * k(t, G1 + 0.02, G1 + 0.4, IN), 0.6)
      if (t > G1 + 0.42) d.patyczek.visible = false
    }
    return c
  })
  B.ujecie({ od: C6, poza: p6 })
  rozsun(B, C6, p5, { x: 960, y: 560, kat: 11 }, { zLewej: false })
  B.napis('alkohol izopropylowy', T(6, 'alkoholem') - 0.04, zet - 0.02)
  B.napis('klej z ostrza', T(6, 'klej') - 0.12, G0 - 0.28)
  B.napis('górna krawędź', G0 - 0.06, pcz - 0.16)
  B.napis('poczekaj, aż wyschnie', pcz - 0.02, s7 - 0.16)
  B.dz('szum', s6 + 0.3, 0.3)
  for (const x of [0.1, 0.5, 0.9]) if (zet + x < ZK - 0.1) B.dz('wysun', zet + x, 0.35)
  for (const x of [0.1, 0.5]) B.dz('wysun', G0 + x, 0.35)

  // ═════ 7. Olej: cienko, nadmiar precz, z dala od głowicy i wałka ═════
  const C7 = s7 - 0.03
  const s8 = S(8)
  const OL0 = T(7, 'cienką') - 0.1
  const OL1 = T(7, 'silikonowego') + 0.1
  const nad = T(7, 'nadmiar')
  const N0 = nad + 0.16
  const N1 = T(7, 'żeby') + 0.2
  const gl7 = T(7, 'głowicę')
  const wa7 = T(7, 'wałek')
  const xO = (t: number) => lerp(XP - 0.25, XL + 0.25, k(t, OL0, OL1, PRZEJ))
  const xN = (t: number) => lerp(XL + 0.25, XP - 0.25, k(t, N0, N1, PRZEJ))
  const OLEJ = '#F3E9CF'
  const k7: Kl[] = [
    { t: C7 - 0.05, az: 36, el: 18, d: 20, cel: [5.0, 12.3, 19.6], fov: 28 },
    { t: OL0, az: 26, el: 17, d: 14, cel: [5.4, 12.3, 19.6], fov: 28 },
    { t: OL1 - 0.05, az: -12, el: 20, d: 14.5, cel: [-0.2, 12.3, 19.6], fov: 28 },
    { t: N0, az: -8, el: 14, d: 13, cel: [1.2, 12.1, 19.6], fov: 28 },
    { t: N1, az: 14, el: 18, d: 16, cel: [4.6, 12.3, 19.6], fov: 28 },
    { t: gl7 + 0.06, az: 73, el: 24, d: 38, cel: [2.6, 13.8, 15.6], fov: 28 },
    { t: s8 + 0.6, az: 86, el: 27, d: 35, cel: [2.6, 13.6, 15.8], fov: 28 },
  ]
  const p7 = J((d, t) => {
    const c = lot(t, k7)
    d.otworz(1)
    otwarta(d, 0.95)
    d.etykiety({ posuw: 4 * SKOK - 10, wystaje: -10, druk: 'druk' })
    bezPradu(d)
    d.op.pokazGilotyne({ noz: NZ6, oslonaCm: 99, srubaCm: 99 })
    d.op.sruba.visible = false
    const [x, x2] = [xO(t), xN(t)]
    const wl = wlasne(d)
    ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set(OLEJ)
    // najpierw gruba warstwa, po drugim przejściu patyczka zostaje cienka
    if (t < N0) naloz(wl.olej, x, XP, t < OL0 ? 0 : 0.8)
    else {
      naloz(wl.olej, x2, XP, t < N1 ? 0.8 : 0)
      naloz(wl.mokre, XL, t < N1 ? x2 : XP, 0.45)
    }
    // nadmiar zbiera się kroplą w środku litery V
    const kr = k(t, OL1 - 0.3, nad + 0.1) * (x2 > XS ? 0 : 1)
    wl.kropla.visible = kr > 0.02
    wl.kropla.scale.set(0.3 * kr, 0.36 * kr, 0.16 * kr)
    wl.kropla.position.set(XS, 10.64 - 0.18 * kr, 19.52)
    if (t < OL1 + 0.4) patyk(d, x, yV(x), 8 * (1 - k(t, s7 + 0.02, OL0, OUT)) + 11 * k(t, OL1 + 0.02, OL1 + 0.36, IN), 0.45)
    else if (t < N1 + 0.42) patyk(d, x2, yV(x2) + 0.08 * Math.sin(t * 36) * k(t, N0, N0 + 0.1), 11 * (1 - k(t, nad - 0.2, N0, OUT)) + 16 * k(t, N1 + 0.02, N1 + 0.4, IN), 0.6)
    return c
  })
  B.ujecie({ od: C7, poza: p7 })
  rozsun(B, C7, p6, { x: 960, y: 520, kat: -72 })
  B.napis('olej silikonowy', T(7, 'oleju') - 0.04, nad - 0.14)
  B.napis('nadmiar zetrzyj', nad - 0.02, T(7, 'żeby') + 0.12)
  B.podpis('bez oleju na głowicy', [1.4, 15.7, 15.9], gl7 - 0.08, s8 - 0.14, -560, -230, { poza: p7 })
  B.podpis('ani na wałku', [7.4, WALEK[1] + 0.5, WALEK[2] + 0.3], wa7 - 0.1, s8 - 0.14, 330, 240, { poza: p7 })
  for (const x of [0.05, 0.45, 0.85]) B.dz('wysun', OL0 + x, 0.3)
  B.dz('wysun', N0 + 0.1, 0.35)
  B.dz('wysun', N0 + 0.42, 0.35)
  B.dz('szum', gl7 - 0.2, 0.45)
  B.dz('klik', gl7, 0.4)
  B.dz('klik', wa7, 0.4)

  // ═════ 8. Osłona i śruba wracają, kabel, wyłącznik; ostrze samo opada ═════
  const C8 = s8 - 0.03
  const s9 = S(9)
  const os8 = T(8, 'osłonę')
  const dok = T(8, 'dokręć')
  const sr8 = T(8, 'śrubę')
  const pod = T(8, 'podłącz')
  const k8: Kl[] = [
    { t: C8 - 0.05, az: -30, el: 22, d: 34, cel: [2.6, 13.6, 19.6], fov: 28 },
    { t: os8 + 0.1, az: -10, el: 19, d: 30, cel: [2.6, 13.6, 19.6], fov: 28 },
    { t: dok + 0.08, az: 22, el: 13, d: 16, cel: [2.7, 13.4, 20.2], fov: 28 },
    { t: pod + 0.5, az: 34, el: 13, d: 15, cel: [2.7, 13.4, 20.2], fov: 28 },
  ]
  const p8 = J((d, t) => {
    const c = lot(t, k8)
    d.otworz(1)
    otwarta(d, 0.8 * (1 - k(t, s8 - 0.05, os8, IO)))
    d.etykiety({ posuw: 4 * SKOK - 10, wystaje: -10, druk: 'druk' })
    bezPradu(d)
    const os = 24 * (1 - k(t, os8 - 0.24, os8 + 0.2, IN))
    const sr = 24 * (1 - k(t, os8 + 0.22, dok - 0.02, OUT)) + 2.3 * (1 - k(t, dok, sr8 + 0.36, Easing.bezier(0.3, 0, 0.7, 1)))
    d.op.pokazGilotyne({ noz: NZ6, oslonaCm: os, srubaCm: sr })
    d.op.sruba.visible = t > os8 + 0.2
    const wl = wlasne(d)
    ;(wl.mokre.material as THREE.MeshPhysicalMaterial).color.set(OLEJ)
    naloz(wl.mokre, XL, XP, 0.45)
    return c
  })
  B.ujecie({ od: C8, poza: p8 })
  rozsun(B, C8, p7, { x: 960, y: 540, kat: 9 }, { zLewej: false })
  B.napis('osłona na miejsce', os8 - 0.12, dok - 0.12, { y: 930 })
  B.napis('dokręć śrubę', dok - 0.02, pod - 0.2)
  B.dz('uderzenie', os8 + 0.2, 0.9)
  B.dz('pokretlo', dok + 0.1, 0.8)
  B.dz('pokretlo', sr8 + 0.06, 0.7)
  B.dz('klik', sr8 + 0.37, 0.8)

  const CP = pod - 0.1
  const KAB = T(8, 'kabel') + 0.16
  const WLA = T(8, 'włącz') + 0.26
  const ost8 = T(8, 'ostrze')
  const CO = ost8 - 0.1
  const kP: Kl[] = [
    { t: CP - 0.05, az: -198, el: 12, d: 42, cel: gc, fov: 28 },
    { t: KAB + 0.04, az: -188, el: 9, d: 31, cel: gc, fov: 28 },
    { t: WLA - 0.1, az: -160, el: 6, d: 16, cel: W, fov: 28 },
    { t: CO + 0.6, az: -150, el: 7, d: 17, cel: [W[0], W[1] + 0.4, W[2]], fov: 28 },
  ]
  const pP: Poza = (d, t) => {
    d.op.pokazGilotyne({ noz: ZACIETE })
    bezPradu(d)
    d.dod.wlacznik(k(t, WLA - 0.03, WLA + 0.03, (x) => x))
    kabel(d, 7.5 * (1 - k(t, CP, KAB, IN)))
    const c = lot(t, kP)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: CP, poza: pP })
  rozsun(B, CP, p8, { x: 960, y: 540, kat: -70 })
  B.napis('podłącz kabel', pod - 0.02, KAB + 0.2)
  B.napis('włącz drukarkę', T(8, 'włącz') - 0.02, CO - 0.14)
  B.dz('wtyczka', KAB, 0.9)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.12, 0.35)

  // ═════ 9. Zielone zalanie; PRINTER READY / ZIELONY STATUS rozcięte na GOTOWE; gilotyna znowu tnie; co 2–3 rolki ═════
  const s10 = S(10)
  const WR = T(8, 'wróci') + 0.1
  const MOC = s9 + 0.5
  const got = T(9, 'gotowe')
  const dwie = T(9, 'dwie')
  const trzy = T(9, 'trzy')
  const CL = s9 - 0.3 // cięcie na panel
  const kW: Kl[] = [
    { t: CO - 0.05, az: -30, el: 28, d: 27, cel: [2.6, 12.2, 19.8], fov: 30 },
    { t: WR + 0.3, az: 2, el: 24, d: 19, cel: [2.6, 12.0, 19.8], fov: 30 },
    { t: CL + 0.6, az: 10, el: 23, d: 18.5, cel: [2.6, 12.0, 19.8], fov: 30 },
  ]
  const pV = J((d, t) => {
    const c = lot(t, kW)
    d.etykiety({ posuw: S_TNIJ - 0.25 + 2 * SKOK, wystaje: S_TNIJ - 0.25, druk: 'druk' })
    d.op.pokazGilotyne({ noz: ZACIETE * (1 - k(t, WR - 0.14, WR + 0.2, IO)) + 0.03 * drga(t, WR + 0.2, 12, 12) })
    wlasne(d).szyba(0.16)
    panel(d, poWlaczeniu200(t - WLA))
    if (Z230) ekranPoWlaczeniu(d, t - WLA)
    return c
  })
  B.ujecie({ od: CO, poza: pV })
  rozsun(B, CO, pP, { x: 960, y: 500, kat: 10 })
  B.napis('ostrze samo wraca', ost8 + 0.1, CL - 0.14)
  B.dz('wysun', WR - 0.02, 0.6)
  B.dz('klik', WR + 0.2, 0.9)

  const a9 = got - 0.42
  const c9 = a9 + 0.26
  const KSL = T(9, 'co') - 0.04 // GOTOWE schodzi, wjeżdżają rolki
  const AL = T(10, 'wraca') - 0.08
  const gi = T(10, 'gilotyna')
  const zgl = T(10, 'zgłoś')
  const KON = zgl - 0.1
  const C9: number[] = []
  for (let c = MOC + 1; c < s10 - 0.1; c += 0.5) C9.push(c)
  const k9: Kl[] = [
    { t: CL - 0.05, az: -12, el: 5, d: PANB * 1.15, cel: ED, fov: 28 },
    { t: MOC - 0.02, az: -2, el: 4, d: PANB * 0.95, cel: ED, fov: 28 },
    { ...SZE, t: MOC + 0.56, az: -9, d: 110 },
    { ...SZE, t: a9, az: -4, d: 107 },
    { ...SZE, t: KSL + 0.1, az: 2, d: 105 },
    { t: dwie + 0.12, az: 10, el: 9, d: 154, cel: [33, 19.5, 0], fov: 28 },
    { t: s10 - 0.12, az: 15, el: 9, d: 150, cel: [34, 19.5, 0], fov: 28 },
    { t: AL - 0.02, az: -7, el: 5, d: 60, cel: [-5, 21, 14], fov: 28 },
    { t: AL + 0.36, az: -3, el: 4, d: 34, cel: [-6.4, 21.4, 20], fov: 28 },
    { t: gi + 0.42, az: 24, el: 20, d: 31, cel: [2.4, 12.6, 19.4], fov: 28 },
    { t: KON + 0.6, az: 34, el: 19, d: 27, cel: [2.4, 12.4, 19.4], fov: 28 },
  ]
  const sl9 = slowa(Z230 ? 'PRINTER READY' : 'ZIELONY STATUS', 'GOTOWE', k9, (MOC + a9) / 2 + 0.3, (c9 + KSL) / 2, a9, c9, MOC + 0.44, KSL)
  const szarp9 = [AL + 0.5, gi + 0.4, gi + 0.95]
  const p9 = (d: Drukarka, t: number, stare = false): Kadr => {
    const c = lot(t, k9)
    let noz: number
    if (t < AL) {
      noz = praca(d, t, C9, MOC + 0.5)
      panel(d, poWlaczeniu200(t - WLA))
      if (Z230) ekranPoWlaczeniu(d, t - WLA)
    } else {
      noz = zaciete(d, t, AL, szarp9)
      zle(d, t)
    }
    d.op.pokazGilotyne({ noz })
    const wl = wlasne(d)
    wl.szyba(1 - 0.84 * k(t, gi - 0.16, gi + 0.3))
    // rolki wtaczają się z prawej i stają obok drukarki
    ;[dwie - 0.1, dwie + 0.08, trzy + 0.04].forEach((a, i) => {
      if (t < a - 0.3 || t > s10 + 0.45) return
      const dr = 70 * (1 - k(t, a - 0.3, a + 0.3, OUT)) + 110 * k(t, s10 - 0.2, s10 + 0.32, IN)
      const g = wl.rolki[i]
      g.visible = true
      g.position.set([28, 49.4, 70.8][i] + dr, 10.1, 4)
      g.children[0].rotation.x = dr / 10.1
    })
    if (t < KSL + 0.2) sl9(d, c, t, stare)
    return c
  }
  const zieleni = (stare: boolean): Poza => (d, t) => {
    const c = p9(d, t, stare)
    const r = t > dwie - 0.4 && t < s10 + 0.4
    return { kadr: c, ust: zalane(ZIEL, cien(c)) }
  }
  const p9j = J((d, t) => p9(d, t))
  const p9c = R((d, t) => p9(d, t))
  B.ujecie({ od: CL, poza: p9j })
  rozsun(B, CL, pV, { x: 960, y: 540, kat: -76 }, { zLewej: false })
  B.ujecie({ od: MOC, krag: { p: LED(0), dl: 0.3 }, poza: zieleni(false) })
  tnijSlowo(B, { a: a9, c: c9, stara: zieleni(true), yc: 262, yb: 396, ciemny: '#0C6632' })
  B.napis('co 2–3 rolki', dwie - 0.06, s10 - 0.2)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('uderzenie', MOC + 0.46, 0.8)
  C9.forEach((c) => B.dz('ciecie', c, c < KSL ? 0.36 : 0.2))
  B.dz('druk', MOC + 0.5, 0.3, { dl: KSL - MOC - 0.4 })
  for (const x of [dwie + 0.1, trzy + 0.24]) B.dz('uderzenie', x, 0.5)

  // ═════ 10. Błąd wraca: czerwień z diody, zablokowane ostrze, ostatnie cięcie na planszę serwisu ═════
  B.ujecie({ od: AL, krag: { p: LED(0), dl: 0.34 }, poza: p9c })
  obrys(B, gi + 0.3, KON - 0.12, ZACIETE, p9c)
  B.napis('gilotyna do naprawy', gi - 0.02, KON - 0.14)
  B.dz('lampka', AL, 1)
  B.dz('prasa', AL, 0.8)
  B.dz('uderzenie', AL + 0.08, 0.9)
  for (const x of szarp9) B.dz('klik', x + 0.06, 0.5)
  B.dz('szum', gi + 0.1, 0.4)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: LED(0), reszta: (d) => { d.op.pokazGilotyne({}); if (Z230) d.lcd(RDY) } })
  const kon = B.U[B.U.length - 1]
  kon.krag = undefined
  kon.od = KON
  rozsun(B, KON, p9c, { x: 960, y: 540, kat: -32 })
  return q
}

export const Zt220BladGilotyny = utworzFilm('ZT220', film)
export const Zt230BladGilotyny = utworzFilm('ZT230', film)
