import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { ROZMIAR, monitorOkien, warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { CZERW, IOQ, SPR, jasno, lerp3, lot, type Kl } from './Film'
import { CZERWONY, ET_X, PODKLAD, SKOK, SZER, S_CZUJ, ZIELONY, plotno, tor, type Drukarka } from './model'
import { GORA200, GOTOWA, KL, PODK, RDY, bezObudowy, kadry200, kalibracja200, menu200, poz, type Kal200 } from './Zestaw200'
import { CZ, ZIEL, ZOLTE, bl, cien, czyscWalek, haslo, oknoSlowa, otwarta, panel, scenaKoncowa, trzymaj, tylkoPustka, utworzFilm, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: drukarka pomija co drugą etykietę albo drukuje na przerwie.
// Motyw: kulawy taśmociąg. Długi pas etykiet jedzie przez kadr: zadrukowana (wolno), pusta (szarpnięcie). Sceny są kolejnymi etykietami
// na tym samym pasie, więc między nimi przejeżdża pusta. Po kalibracji ruch robi się równy i każda etykieta ma nadruk.

const Y = 60

// ───────────────────────── pas etykiet ─────────────────────────

const TUSZE = new WeakMap<Drukarka, HTMLCanvasElement>()
/** sam tusz zwykłej etykiety z modelu, bez papieru */
const tusz = (d: Drukarka) => {
  let q = TUSZE.get(d)
  if (q) return q
  const z = d.teks.druk.image as HTMLCanvasElement
  q = plotno(z.width, z.height)
  const c = q.getContext('2d', { willReadFrequently: true })!
  c.drawImage(z, 0, 0)
  const o = c.getImageData(0, 0, z.width, z.height)
  for (let i = 0; i < o.data.length; i += 4) {
    const l = (0.2126 * o.data[i] + 0.7152 * o.data[i + 1] + 0.0722 * o.data[i + 2]) / 255
    o.data.set([21, 23, 26, 255 * Math.max(0, Math.min(1, (0.75 - l) / 0.62))], i)
  }
  c.putImageData(o, 0, 0)
  TUSZE.set(d, q)
  return q
}
/** nadruk kolejnych etykiet: null = pusta, liczba = o ile cm przesunięty wzdłuż taśmy */
const RZEDY = {
  codruga: [0, null],
  przerwa: [3.45, 3.45],
  // nadruk co 8/7 etykiety: ucieka coraz dalej i zapętla się bez nakładania
  dryf: [0, 1, 2, 3, 4, 5, 6, null].map((i) => (i === null ? null : (i * SKOK) / 7)),
} as Record<string, readonly (number | null)[]>
type Rzad = 'codruga' | 'przerwa' | 'dryf'
const tasma = (d: Drukarka, r: Rzad) => {
  const x = tusz(d)
  return wlasnaTasma(d, `pas-${r}`, () => RZEDY[r].map((v) => (v === null ? null : ((c, s) => c.drawImage(x, 0, -v * s, SZER * s, SKOK * s)) as Nadruk)))
}
/** droga etykiet z drukarki: łuk w dół na podłogę i dalej prosto przed siebie; s = cm od głowicy */
const tasmociag = (() => {
  const P = [[18.95, 12.42], [28.5, 12.9], [27.5, 0.2], [41, 0.2]]
  const T: [number, number, number][] = [[0, P[0][0], P[0][1]]]
  for (let i = 1; i <= 240; i++) {
    const u = i / 240
    const w = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3]
    const [z, y] = [0, 1].map((j) => w.reduce((s, v, n) => s + v * P[n][j], 0))
    const q = T[T.length - 1]
    T.push([q[0] + Math.hypot(z - q[1], y - q[2]), z, y])
  }
  const L = T[T.length - 1][0]
  return (s: number): [number, number] => {
    if (s <= 0) return tor(s)
    if (s >= L) return [P[3][0] + s - L, P[3][1]]
    let i = 0
    while (T[i + 1][0] < s) i++
    const f = (s - T[i][0]) / (T[i + 1][0] - T[i][0])
    return [lerp(T[i][1], T[i + 1][1], f), lerp(T[i][2], T[i + 1][2], f)]
  }
})()
/** długi pas prosto z drukarki; r = null: każda etykieta zadrukowana */
const zDrukarki = (d: Drukarka, r: Rzad | null, posuw: number, dl = 92) => {
  d.etykiety({ posuw, wystaje: -1.7, druk: 'puste' })
  d.wydruk.g.visible = false
  const t = r ? tasma(d, r) : d.tasmy[1]
  t.g.visible = true
  t.ustaw(-1.75, dl, tasmociag, ET_X, posuw, 'druk')
}
/** ten sam pas w pustej przestrzeni, na wysokości Y, jedzie wzdłuż osi z; x0 = lewy brzeg */
const naPlasko = (d: Drukarka, r: Rzad | null, posuw: number, x0 = -SZER / 2, i = 0) => {
  const t = r ? tasma(d, r) : d.tasmy[i]
  t.g.visible = true
  t.ustaw(-62, 62, (s) => [s, Y], x0, posuw, 'druk')
}
const PUSTKA = (c: Kadr) => jasno({ podloga: false, klucz: [-30, 100, 22] as V3, cienCel: c.cel, cienR: 40 })

/** kulawy rytm: w każdym takcie najpierw wolno jedna etykieta, potem szarpnięciem druga (cm) */
const TAKT = 0.96
const kulawo = (t: number, a = 0) => {
  const x = Math.max(0, t - a) / TAKT
  const n = Math.floor(x)
  const u = (x - n) * TAKT
  return SKOK * (2 * n + k(u, 0.04, 0.44, IO) + k(u, 0.6, 0.74, IO))
}

// ───────────────────────── przejścia: scena jest etykietą na pasie ─────────────────────────

const K0: Poza = () => ({ kadr: { poz: [0, 20, 100], cel: [0, 20, 0], fov: 28 }, ust: jasno() })
const PR = 60 // przerwa między etykietami (px)
const WP = 640 // pusta etykieta między scenami (px)
type Pas = { a: number; e: number; x: (t: number) => number; D: number }
const pas = (a: number, pusta: boolean): Pas => {
  const D = 1920 + PR + (pusta ? WP + PR : 0)
  const e = a + (pusta ? 0.62 : 0.5)
  // kulawo: wolny krok, postój, szarpnięcie; równo: jeden płynny ruch
  const x = pusta ? (t: number) => D * (0.52 * k(t, a, a + 0.32, IO) + 0.48 * k(t, a + 0.42, e, IO)) : (t: number) => D * k(t, a, e, IOQ)
  return { a, e, x, D }
}
const przesun = (px: number): React.CSSProperties => ({ transform: `translateX(${px.toFixed(1)}px)` })
/** stare ujęcia odjeżdżają w prawo; ich nakładki muszą zniknąć przed chwilą a */
const odjazd = (p: Pas, u: Ujecie) => {
  const s0 = u.styl
  u.doo = p.e
  u.styl = (t) => (t < p.a ? s0?.(t) ?? null : przesun(p.x(t)))
}
/** pole styl nowego ujęcia: wjeżdża z lewej */
const wjazd = (p: Pas) => (t: number) => (t < p.e ? przesun(p.x(t) - p.D) : null)
const prost = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
/** nowa scena wjeżdża jako następna etykieta: podkład między nimi i (gdy pusta) jedna pusta etykieta */
const etykieta = (B: Budowa, a: number, pusta: boolean, stare: Ujecie[], u: Ujecie) => {
  const p = pas(a, pusta)
  for (const s of stare) odjazd(p, s)
  const s1 = u.styl
  u.od = a
  u.styl = (t) => wjazd(p)(t) ?? s1?.(t) ?? null
  B.N.push({
    od: a - 0.16,
    doo: p.e + 0.16,
    poza: K0,
    el: (t) => {
      const x = p.x(t)
      const m = 26 * k(t, a - 0.16, a + 0.04, IO) * (1 - k(t, p.e - 0.05, p.e + 0.15, IO))
      if (m < 0.2) return null
      const r = 1.5 * m
      const okno = (l: number, w: number) => prost(l + m, m, w - 2 * m, 1080 - 2 * m, r)
      const sceny = [x, x - p.D].filter((l) => l < 1920 && l > -1920).map((l) => okno(l, 1920)).join('')
      const lp = x - PR - WP
      const pust = pusta && lp < 1920 && lp > -WP ? prost(lp, m, WP, 1080 - 2 * m, r) : ''
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <path d={`M-20 -20H1940V1100H-20Z${sceny}`} fill={PODKLAD} fillRule="evenodd" />
          {pust && <path d={pust} fill="#FBFBF8" stroke="rgba(90,70,30,.28)" strokeWidth={3} />}
        </svg>
      )
    },
  })
  B.dz('wysun', a + 0.16, 0.5)
  if (pusta) B.dz('klik', p.e - 0.08, 0.7)
  else B.dz('klik', p.e - 0.06, 0.4)
  return p
}
const ostatnie = (B: Budowa, n = 1) => B.U.slice(-n)

// ───────────────────────── nakładki ─────────────────────────

/** ramka wokół odcinka pasa leżącego na wysokości Y: od z0 do z1 (cm) */
const Ramka: React.FC<{ c: Kadr; z0: number; z1: number; kol: string; kryc?: number; x0?: number; x1?: number }> = ({ c, z0, z1, kol, kryc = 1, x0 = -SZER / 2 - 0.45, x1 = SZER / 2 + 0.45 }) => {
  const P = ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const).map(([x, z]) => naEkran(c, [x, Y, z]))
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      <path d={`M${P.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill="none" stroke={kol} strokeWidth={13} strokeLinejoin="round" />
    </svg>
  )
}
/** znak przy pasie: ptaszek albo krzyżyk w kole */
const Znak: React.FC<{ t: number; od: number; doo: number; x: number; y: number; ok: boolean }> = ({ t, od, doo, x, y, ok }) => {
  const s = k(t, od, od + 0.24, SPR)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, od, od + 0.06) * (1 - k(t, doo - 0.12, doo)) }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <circle r={62} fill={ok ? ZIEL : CZERW} stroke="#FFFFFF" strokeWidth={8} />
        <path d={ok ? 'M-27 2L-8 22L29 -20' : 'M-23 -23L23 23M23 -23L-23 23'} fill="none" stroke="#FFFFFF" strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { PAN, DP } = kadry200(H)
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(S)
  const lcd = (d: Drukarka) => Z230 && d.lcd(RDY)
  const takty = (a: number, b: number, od = 0, g = 0.4) => {
    // dźwięk kulawego rytmu: druk, potem szarpnięcie bez druku
    for (let x = od; x < b; x += TAKT) {
      if (x + 0.04 >= a && x + 0.5 < b) B.dz('druk', x + 0.04, g, { dl: 0.36 })
      if (x + 0.6 >= a && x + 0.74 < b) B.dz('klik', x + 0.72, g + 0.2)
    }
  }

  // ═════ 1. Pas etykiet z drukarki: zadrukowana, pusta, zadrukowana, pusta; czerwone zalanie, CO DRUGA ═════
  const RED = T(1, 'pomija') + 0.02
  const SZ = { az: -38, el: 10, d: 116, cel: [2, 19.6, 11] as V3, fov: 28 }
  const NA = T(1, 'albo') + 0.02 // przejście do druku na przerwie
  const k1: Kl[] = [
    { t: 0, ...SZ, az: -45, d: 112 },
    { t: 1.7, ...SZ, az: -39 },
    { t: NA + 0.8, ...SZ, az: -31, d: 112 },
  ]
  const P1 = 6 * SKOK + 1.6
  const w0 = haslo({ tx: H.w, ref: lot(0.8, k1, { dryf: 0 }), gora: GORA200, szer: 0.6 })
  const w1 = haslo({ tx: 'CO DRUGA', ref: lot(RED + 1, k1, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const poza1 = (czerw: boolean): Poza => (d, t) => {
    panel(d, GOTOWA)
    lcd(d)
    zDrukarki(d, 'codruga', P1 + kulawo(t))
    const c = lot(t, k1)
    if (czerw) w1(d, c, oknoSlowa(t, RED + 0.42, NA - 0.12), '#FFFFFF', { dy: -0.9 * (1 - k(t, RED + 0.42, RED + 0.66, OUT)) })
    else w0(d, c, 1 - k(t, RED - 0.16, RED - 0.04), TUSZ)
    return { kadr: c, ust: czerw ? zalane(CZERW, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, doo: NA, poza: poza1(false) })
  // zalewa z pustej etykiety, która właśnie wyszła na podłogę
  const pusta1 = (t: number): V3 => {
    const p = P1 + kulawo(t)
    const n = Math.floor((p - 24) / (2 * SKOK))
    const [z, y] = tasmociag(p - (2 * n + 0.5) * SKOK)
    return [ET_X + SZER / 2, y, z]
  }
  B.ujecie({ od: RED, krag: { p: pusta1, dl: 0.42 }, poza: poza1(true) })
  takty(0, NA)
  B.dz('uderzenie', RED + 0.42, 1)

  // druk na przerwie: ten sam pas z góry, w poprzek kadru
  const prz = T(1, 'przerwie')
  const N2 = s2 - 0.04
  const k1b: Kl[] = [
    { t: NA, az: -84, el: 50, d: 46, cel: [0.4, Y, 3], fov: 28 },
    { t: prz, az: -87, el: 58, d: 36, cel: [0.6, Y, 2], fov: 28 },
    { t: N2 + 0.7, az: -90, el: 60, d: 33, cel: [0.6, Y, 1.4], fov: 28 },
  ]
  // staje tak, żeby przerwa z nadrukiem była pośrodku kadru
  const P1b = (t: number) => 5 * SKOK + 1.2 + kulawo(Math.min(t, NA + 3 * TAKT), NA)
  const PRZ1 = (t: number) => ((P1b(t) % SKOK) + SKOK) % SKOK
  etykieta(B, NA, true, ostatnie(B, 1), (B.U.push({
    od: NA,
    poza: (d, t) => {
      tylkoPustka(d)
      naPlasko(d, 'przerwa', P1b(t))
      const c = lot(t, k1b)
      return { kadr: c, ust: PUSTKA(c) }
    },
  }), ostatnie(B)[0]))
  B.podpis('druk na przerwie', (t) => [-SZER / 2 + 2.1, Y, PRZ1(t)], prz - 0.08, N2 - 0.24, 330, 250)
  B.dz('druk', NA + 0.66, 0.4, { dl: 0.3 })

  // ═════ 2. Drukarka nie wie, gdzie kończy się etykieta: dwie bierze za jedną; potem ramka na każdej ═════
  const kon = T(2, 'kończy')
  const pok = T(2, 'pokazać')
  const N3 = s3 - 0.04
  const k2: Kl[] = [
    { t: N2, az: -96, el: 44, d: 58, cel: [0, Y, 2], fov: 28 },
    { t: kon, az: -91, el: 52, d: 48, cel: [0.6, Y, 0], fov: 28 },
    { t: pok, az: -88, el: 55, d: 46, cel: [0.6, Y, 0], fov: 28 },
    { t: N3 + 0.7, az: -84, el: 57, d: 47, cel: [0.6, Y, 0], fov: 28 },
  ]
  // trzy kulawe takty, potem pas staje, gdy lektor mówi „pokazać”
  const P2 = (t: number) => 9 * SKOK + kulawo(Math.min(t, N2 + 3 * TAKT), N2)
  const poza2: Poza = (d, t) => {
    tylkoPustka(d)
    naPlasko(d, 'codruga', P2(t))
    const c = lot(t, k2)
    return { kadr: c, ust: PUSTKA(c) }
  }
  B.ujecie({ od: N2, poza: poza2 })
  etykieta(B, N2, true, [B.U[B.U.length - 2]], ostatnie(B)[0])
  const NIE = T(2, 'nie')
  // granice par leżą w posuw − 2n · SKOK; ramki jadą razem z pasem
  B.N.push({ od: NIE - 0.1, doo: N3 - 0.16, poza: poza2, el: (t, c) => {
    const p = P2(t)
    const u = k(t, pok - 0.1, pok + 0.16, IO)
    const kry = 1 - k(t, N3 - 0.3, N3 - 0.18)
    const g = 0.12
    const n0 = Math.round(p / (2 * SKOK))
    return (
      <>
        {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
          const n = n0 + i
          const z = p - 2 * n * SKOK
          const e = k(t, NIE - 0.1 + 0.05 * Math.abs(i), NIE + 0.06 + 0.05 * Math.abs(i))
          return (
            <React.Fragment key={n}>
              {u < 1 && <Ramka c={c} z0={z + g} z1={z + 2 * SKOK - g} kol={CZERW} kryc={kry * e * (1 - u)} />}
              {u > 0 && [0, 1].map((j) => <Ramka key={j} c={c} z0={z + j * SKOK + g} z1={z + (j + 1) * SKOK - g} kol={ZIEL} kryc={kry * u} />)}
            </React.Fragment>
          )
        })}
      </>
    )
  } })
  B.napis('dwie etykiety jako jedna', T(2, 'gdzie') - 0.04, T(2, 'trzeba') + 0.3)
  B.napis('koniec każdej etykiety', pok - 0.06, N3 - 0.18)
  B.dz('klik', NIE, 0.8)
  B.dz('uderzenie', pok + 0.06, 0.5)
  takty(N2 + 0.5, N2 + 3 * TAKT, N2, 0.35)

  // ═════ 3. PAUSE i CANCEL przez dwie sekundy; żółte zalanie z diody PAUSE, KALIBRACJA ═════
  const hold = T(3, 'pauzy') - 0.14
  const pusc = hold + 2.04
  const KAL = Math.max(pusc + 0.24, T(3, 'zaczyna') - 0.06)
  const N4 = s4 + 0.02
  const k3: Kl[] = [
    { t: N3, az: -11, el: 6, d: DP * (Z230 ? 1.4 : 1.5), cel: PAN, fov: 28, dy: 0.08 },
    { t: hold, az: -4, el: 5, d: DP * (Z230 ? 1.26 : 1.36), cel: PAN, fov: 28, dy: 0.08 },
    { t: KAL - 0.02, az: 1, el: 5, d: DP * (Z230 ? 1.22 : 1.31), cel: PAN, fov: 28, dy: 0.08 },
    { t: KAL + 0.5, az: 9, el: 5, d: 104, cel: [0, 22.4, 0], fov: 28 },
    { t: N4 + 0.8, az: 14, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
  ]
  const w3 = haslo({ tx: 'KALIBRACJA', ref: lot(KAL + 0.9, k3, { dryf: 0 }), gora: GORA200, szer: 0.8 })
  const stK = (t: number): St[] => (t < pusc + 0.06 ? GOTOWA : t < pusc + 0.5 ? ['y', 'y', null, 'y', null] : [null, bl(t) > 0.5 ? 'y' : null, null, null, null])
  const poza3 = (zol: boolean): Poza => (d, t) => {
    panel(d, stK(t))
    if (Z230) d.lcd(t < pusc + 0.06 ? RDY : PODK)
    for (const i of [KL.pause, KL.cancel]) d.wcisnij(i, trzymaj(t, hold, pusc))
    const c = lot(t, k3)
    if (zol) w3(d, c, oknoSlowa(t, KAL + 0.44, N4 - 0.14), TUSZ, { dy: -0.9 * (1 - k(t, KAL + 0.44, KAL + 0.68, OUT)) })
    return { kadr: c, ust: zol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: N3, doo: N4, poza: poza3(false) })
  etykieta(B, N3, true, [B.U[B.U.length - 2]], ostatnie(B)[0])
  ostatnie(B)[0].doo = KAL + 0.6
  B.ujecie({ od: KAL, krag: { p: H.LED(1), dl: 0.44 }, poza: poza3(true) })
  for (const i of [KL.pause, KL.cancel]) B.R.push({ i, od: hold, doo: pusc, poza: poza3(false) })
  B.napis('przytrzymaj PAUSE i CANCEL', T(3, 'przytrzymaj') + 0.24, T(3, 'dwie') - 0.12)
  B.napis('2 sekundy', T(3, 'dwie') - 0.02, KAL - 0.04)
  B.dz('guziki', hold, 1)
  B.dz('lampka', pusc + 0.06, 0.6)
  B.dz('uderzenie', KAL + 0.44, 0.9)

  // ═════ 4–6. Kalibracja: sam podkład w czujniku, taśma obok, PAUSE; etykieta i taśma z powrotem, PAUSE ═════
  const KA = N4 + 0.7
  const K: Kal200 = {
    a: KA,
    zde: T(4, 'odklej') - 0.02,
    wsu: T(4, 'w') - 0.02,
    pd: T(4, 'podkład') - 0.06,
    wyj: T(4, 'a') + 0.02,
    zb: T(5, 'głowicę') + 0.1,
    n1: T(5, 'pauzę') - 0.02,
    kon: s6 - 0.1,
    etk: T(6, 'etykietę') + 0.14,
    zal: T(6, 'taśmę') + 0.04,
    zc: T(6, 'głowicę') + 0.12,
    n2: T(6, 'pauzę') - 0.04,
    b: s7 - 0.1,
  }
  const nU = B.U.length
  const WYJ = { az: 27, el: 17, d: 30, cel: [1.4, 10.6, 19] as V3, fov: 30 }
  kalibracja200(B, K, {
    // na czas pomiaru kamera zjeżdża do podkładu, który wysuwa się z drukarki
    kam: (std) => [
      ...std.filter((z) => z.t < K.n1 + 0.05),
      { ...std.filter((z) => z.t < K.n1 + 0.05).slice(-1)[0], t: K.n1 + 0.14 },
      { t: T(5, 'drukarka') + 0.36, ...WYJ },
      { t: K.kon - 0.1, ...WYJ, az: 24, d: 27 },
      ...std.filter((z) => z.t > K.kon + 0.05),
    ],
    // drukarka stoi jeszcze zamknięta; klapa i głowica otwierają się na słowo „otwórz głowicę”
    reszta: (d, t) => {
      // pomiar: drukarka wysuwa podkład; w czujniku cały czas jest sam podkład
      const f = 3 * k(t, K.n1 + 0.3, K.kon - 0.1, IO) * (1 - k(t, K.etk - 0.5, K.etk, IO))
      if (f > 0) {
        const P = 3 * SKOK - (3.4 - S_CZUJ) + 9 * k(t, K.etk - 0.5, K.etk, IO) + f
        const gr = P - 3 * SKOK
        d.etykiety({ posuw: P, wystaje: Math.min(gr, P), druk: 'puste', ugiecie: 0.66 })
        if (gr < -1.7) d.wydruk.g.visible = false
        d.tasmy[0].ustaw(gr, P, (s) => tor(s, 0.66), ET_X, P, 'spod')
        d.tasmy[0].g.visible = true
        const jest = S_CZUJ > gr ? 0 : 1
        d.swiatlo(jest ? ZIELONY : CZERWONY, 1, jest, 1, 0)
      }
      if (t > K.zde + 0.3) return
      const op = k(t, T(4, 'otwórz') + 0.12, T(4, 'głowicę') + 0.16, OUT)
      d.otworz(k(t, N4 + 0.3, T(4, 'otwórz') + 0.16, IO))
      otwarta(d, op)
      d.barwiaca({ kat: 0.5 * op })
    },
    napisy: [
      ['otwórz głowicę', T(4, 'otwórz') + 0.1, K.zde - 0.16],
      ['odklej kilka etykiet', K.zde - 0.04, K.wsu - 0.12],
      ['sam podkład w czujniku', K.wsu + 0.06, K.wyj - 0.08],
      ['taśma obok', K.wyj + 0.06, s5 - 0.1],
      ['zamknij głowicę', T(5, 'zamknij') - 0.04, K.n1 - 0.36],
      ['naciśnij PAUSE', K.n1 - 0.24, T(5, 'drukarka') - 0.12],
      ['mierzy przerwę', T(5, 'mierzy') - 0.1, s6 - 0.02],
      ['etykieta w czujniku', T(6, 'wsuń') + 0.04, K.zal - 0.06],
      ['taśma na miejsce', K.zal + 0.06, T(6, 'zamknij') - 0.12],
      ['zamknij głowicę', T(6, 'zamknij') - 0.02, T(6, 'znowu') - 0.1],
      ['jeszcze raz PAUSE', T(6, 'znowu'), K.b - 0.12],
    ],
  })
  B.dz('szum', K.n1 + 0.3, 0.45, { dl: K.kon - K.n1 - 0.4 })
  const uKal = B.U[nU]
  etykieta(B, N4, true, [B.U[nU - 1]], uKal)
  B.dz('pokrywa', N4 + 0.6, 0.5)
  B.dz('dzwignia', T(4, 'głowicę') + 0.02, 0.7)

  // ═════ 7. Rodzaj etykiet: z przerwami, nie ciągłe ═════
  const N7 = s7 - 0.06
  // na ekranie ZT230 nowa wartość ma być widoczna przed zmianą sceny
  const N7b = Z230 ? T(7, 'mają') + 0.2 : T(7, 'mają') - 0.24
  const rod = T(7, 'rodzaj')
  if (Z230) {
    const m0 = B.U.length
    menu200(B, {
      a: N7 + 0.42,
      b: N7b - 0.02,
      kroki: [
        { t: N7 + 0.66, kl: KL.lewy, lcd: { menu: 0 } },
        { t: N7 + 0.94, kl: KL.ok, lcd: poz('DARKNESS', '15.0') },
        { t: N7 + 1.18, kl: KL.wPrawo, lcd: poz('PRINT SPEED', '6.0') },
        { t: N7 + 1.42, kl: KL.wPrawo, lcd: poz('MEDIA TYPE', 'CONTINUOUS') },
        { t: T(7, 'ustawieniach') + 0.12, kl: KL.wGore, lcd: poz('MEDIA TYPE', 'GAP/NOTCH') },
      ],
      powrot: false,
    })
    etykieta(B, N7, false, [uKal], B.U[m0])
    B.napis('rodzaj etykiet', rod - 0.1, N7b - 0.2, { x: 496, y: 130 })
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const POLE = [877, 612, 1355, 669] as const
    const kM: Kl[] = [
      M.kam(N7, 760, 64, { az: 7 }),
      M.kam(rod + 0.2, 720, 38, { az: 3 }),
      M.kam(N7b + 0.6, 720, 31, { az: -3 }),
    ]
    const pozaM: Poza = (d, t) => {
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: [warstwa('rozmiar-zt220', ROZMIAR)] })
      const c = lot(t, kM, { dryf: 0.4 })
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: N7, poza: pozaM })
    etykieta(B, N7, false, [uKal], ostatnie(B)[0])
    const PZ = M.srodek(ROZMIAR, POLE)
    const kli = T(7, 'sterowniku') + 0.14
    B.N.push({ od: rod - 0.06, doo: N7b - 0.18, poza: pozaM, el: (t, c) => <Obwod t={t} od={rod - 0.06} doo={N7b - 0.18} kadr={c} P={M.rogi(ROZMIAR, POLE)} kol={ZOLTE} ods={9} /> })
    B.N.push({ od: N7 + 0.6, doo: N7b - 0.18, poza: pozaM, el: (t, c) => <Kursor t={t} od={N7 + 0.6} doo={N7b - 0.18} kadr={c} p={lerp3([PZ[0] + 10, PZ[1] - 7, PZ[2]], [PZ[0] + 4, PZ[1] - 0.1, PZ[2]], k(t, N7 + 0.66, kli - 0.12, IO))} klik={[kli]} /> })
    B.napis('rodzaj etykiet', rod - 0.04, N7b - 0.2)
    B.dz('klik', kli, 0.8)
  }

  // dwa pasy obok siebie: etykiety z przerwami i papier ciągły
  const N8 = s8 - 0.06
  const prz7 = T(7, 'przerwami')
  const k7: Kl[] = [
    { t: N7b, az: -96, el: 50, d: 76, cel: [-1.4, Y, 4], fov: 28 },
    { t: prz7 + 0.2, az: -92, el: 58, d: 71, cel: [-1.4, Y, 4], fov: 28 },
    { t: N8 + 0.7, az: -88, el: 60, d: 71, cel: [-1.4, Y, 4], fov: 28 },
  ]
  const XA = 0.2 // dalszy pas: etykiety z przerwami
  const XB = -SZER - 2.8 // bliższy: ciągły
  const poza7: Poza = (d, t) => {
    tylkoPustka(d)
    const p = 12 * SKOK + 12 * (t - N7b)
    naPlasko(d, null, p, XA, 0)
    d.tasmy[1].g.visible = true
    d.tasmy[1].ustaw(-62, 62, (s) => [s, Y], XB, p, 'ciagle')
    const c = lot(t, k7)
    return { kadr: c, ust: PUSTKA(c) }
  }
  B.ujecie({ od: N7b, poza: poza7 })
  etykieta(B, N7b, false, [B.U[B.U.length - 2]], ostatnie(B)[0])
  // podpisy stoją na tle nad pasem i pod pasem, nie na etykietach
  const znak = (y: number, od: number, ok: boolean, tx: string) => {
    B.N.push({ od, doo: N8 - 0.06, poza: poza7, el: (t) => (
      <>
        <Znak t={t} od={od} doo={N8 - 0.06} x={ok ? 718 : 800} y={y} ok={ok} />
        <div style={{ position: 'absolute', left: ok ? 806 : 888, top: y, transform: `translate(0,-50%) scale(${lerp(0.7, 1, k(t, od, od + 0.24, SPR))})`, transformOrigin: '0 50%', opacity: k(t, od, od + 0.08) * (1 - k(t, N8 - 0.18, N8 - 0.06)), background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '9px 30px 13px', fontSize: 62, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
      </>
    ) })
    B.dz('klik', od + 0.06, 0.7)
  }
  znak(104, Math.max(prz7 - 0.1, N7b + 0.52), true, 'z przerwami')
  znak(978, T(7, 'nie') - 0.14, false, 'ciągłe')

  // ═════ 8. Wydruk dalej się przesuwa: brudny wałek się ślizga ═════
  const wyc = T(8, 'wyczyść')
  const N8b = wyc - 0.3
  const k8: Kl[] = [
    { t: N8, az: -86, el: 46, d: 54, cel: [0.4, Y, 6], fov: 28 },
    { t: T(8, 'przesuwa') + 0.2, az: -89, el: 55, d: 45, cel: [0.6, Y, 2], fov: 28 },
    { t: N8b + 0.7, az: -91, el: 56, d: 44, cel: [0.6, Y, 2], fov: 28 },
  ]
  const P8 = (t: number) => 9 * SKOK + 9.5 * (t - N8)
  B.ujecie({
    od: N8,
    poza: (d, t) => {
      tylkoPustka(d)
      naPlasko(d, 'dryf', P8(t))
      const c = lot(t, k8)
      return { kadr: c, ust: PUSTKA(c) }
    },
  })
  etykieta(B, N8, false, [B.U[B.U.length - 2]], ostatnie(B)[0])
  B.napis('wydruk się przesuwa', T(8, 'dalej') - 0.04, N8b - 0.18)
  B.dz('druk', N8 + 0.5, 0.35, { dl: N8b - N8 - 0.5 })
  const N9 = s9 - 0.02
  const CZA = T(8, 'wałek') - 0.06
  const CZB = N9 - 0.26
  const k8b: Kl[] = [
    { t: N8b, az: 44, el: 26, d: 40, cel: [2.6, 12.6, 16], fov: 28 },
    { t: CZA + 0.1, az: 32, el: 33, d: 25, cel: [2.6, 12, 17], fov: 28 },
    { t: N9 + 0.6, az: 24, el: 35, d: 23.5, cel: [2.6, 12, 17], fov: 28 },
  ]
  B.ujecie({
    od: N8b,
    poza: (d, t) => {
      panel(d, GOTOWA)
      lcd(d)
      d.otworz(1)
      otwarta(d, 1)
      d.tasma.g.visible = d.wydruk.g.visible = false
      czyscWalek(d, t, CZA, CZB)
      const c = lot(t, k8b)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  etykieta(B, N8b, false, [B.U[B.U.length - 2]], ostatnie(B)[0])
  B.napis('wyczyść wałek', wyc + 0.24, T(8, 'brudny') - 0.14)
  B.napis('brudny wałek się ślizga', T(8, 'brudny') - 0.04, N9 - 0.18)
  B.dz('marszcz', CZA + 0.3, 0.5)
  B.dz('marszcz', CZA + 0.9, 0.5)

  // ═════ 9. Równy ruch, każda etykieta zadrukowana; zielone zalanie, KAŻDA, GOTOWE ═════
  const MOC = s9 + 0.5
  const N10 = s10 - 0.04
  const GOT = T(9, 'gotowe') - 0.06
  const k9: Kl[] = [
    { t: N9, ...SZ, az: -43, d: 112 },
    { t: MOC + 0.6, ...SZ, az: -38 },
    { t: N10 + 0.8, ...SZ, az: -30, d: 113 },
  ]
  const wK = haslo({ tx: 'KAŻDA', ref: lot(MOC + 1.1, k9, { dryf: 0 }), gora: GORA200, szer: 0.42 })
  const wG = haslo({ tx: 'GOTOWE', ref: lot(GOT + 0.5, k9, { dryf: 0 }), gora: GORA200, szer: 0.7 })
  const poza9 = (ziel: boolean): Poza => (d, t) => {
    panel(d, GOTOWA)
    lcd(d)
    zDrukarki(d, null, P1 + 13.5 * (t - N9))
    const c = lot(t, k9)
    if (ziel) {
      wK(d, c, oknoSlowa(t, MOC + 0.38, GOT - 0.04), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC + 0.38, MOC + 0.62, OUT)) })
      wG(d, c, oknoSlowa(t, GOT + 0.02, N10 - 0.14), '#FFFFFF', { dy: -0.9 * (1 - k(t, GOT + 0.02, GOT + 0.26, OUT)) })
    }
    return { kadr: c, ust: ziel ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: N9, poza: poza9(false) })
  etykieta(B, N9, false, [B.U[B.U.length - 2]], ostatnie(B)[0])
  ostatnie(B)[0].doo = MOC + 0.6
  const srod9: V3 = (() => {
    const [z, y] = tasmociag(24)
    return [ET_X + SZER / 2, y, z]
  })()
  B.ujecie({ od: MOC, krag: { p: srod9, dl: 0.4 }, poza: poza9(true) })
  B.dz('druk', N9 + 0.4, 0.45, { dl: N10 - N9 - 0.4 })
  B.dz('uderzenie', MOC + 0.38, 0.9)
  B.dz('uderzenie', GOT + 0.02, 0.9)

  // ═════ 10. Kulawy rytm wraca: czujnik może być uszkodzony; serwis ═════
  const cz10 = T(10, 'czujnik')
  const usz = T(10, 'uszkodzony')
  const q = { zgl: T(10, 'zgłoś'), ad: T(10, 'serwis'), li: T(10, 'link') }
  const k10: Kl[] = [
    { t: N10, ...SZ, az: -42, d: 104 },
    { t: N10 + 1.7, ...SZ, az: -33, d: 92, cel: [2, 16.4, 14] },
  ]
  const P10 = (t: number) => P1 + kulawo(t, N10)
  B.ujecie({
    od: N10,
    poza: (d, t) => {
      panel(d, GOTOWA)
      lcd(d)
      zDrukarki(d, 'codruga', P10(t))
      const c = lot(t, k10)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  etykieta(B, N10, true, [B.U[B.U.length - 2]], ostatnie(B)[0])
  takty(N10 + 0.5, cz10 - 0.3, N10)

  // sam czujnik z bliska: światło mruga tym samym kulawym rytmem i gaśnie
  const N10b = cz10 - 0.32
  const k10b: Kl[] = [
    { t: N10b, az: 44, el: 21, d: 20, cel: [CZ[0] + 0.5, CZ[1] + 0.2, CZ[2]], fov: 28 },
    { t: cz10 + 0.4, az: 38, el: 17, d: 15, cel: [CZ[0] + 0.5, CZ[1] + 0.3, CZ[2]], fov: 28 },
    { t: q.zgl + 0.5, az: 31, el: 16, d: 13.6, cel: [CZ[0] + 0.5, CZ[1] + 0.3, CZ[2]], fov: 28 },
  ]
  B.ujecie({
    od: N10b,
    poza: (d, t) => {
      bezObudowy(d)
      d.kalka.visible = false
      d.glowica.visible = false
      d.etykiety({ posuw: P10(Math.min(t, usz)), wystaje: 2.6, druk: 'puste' })
      const m = t > usz ? 0 : 1 - k((t - N10b) % (TAKT / 2), 0.24, 0.3) + k((t - N10b) % (TAKT / 2), 0.42, 0.48)
      d.swiatlo(CZERWONY, m, 0, 1, 0)
      const c = lot(t, k10b)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  etykieta(B, N10b, true, [B.U[B.U.length - 2]], ostatnie(B)[0])
  B.podpis('czujnik może być uszkodzony', [CZ[0], CZ[1] + 0.75, CZ[2]], cz10 + 0.36, q.zgl - 0.12, 260, -290)
  B.dz('prasa', usz, 0.6)
  scenaKoncowa(B, { ...q, p: CZ })
  return q
}

export const Zt220DrukujeCoDrugaEtykiete = utworzFilm('ZT220', film, ['rozmiar-zt220'])
export const Zt230DrukujeCoDrugaEtykiete = utworzFilm('ZT230', film)
