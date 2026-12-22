import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import type { StanEkranu } from './ekrany'
import { CZ_O, DROGA, DZW_KAT, DZW_OS, ET_X, GL_KAT, GL_OS, ROLKA, R_NAP, R_PROW, SKOK, SZER_W, WAL, tor, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { M, ZIEL, ZOLTE, cien, czyscWalek, haslo, odlec, oknoSlowa, otwarta, panel, scenaKoncowa, utworzFilm, wBok, wcis, zalane, zamknij, type Budowa, type Koniec, type St } from './Zestaw'

// „Paper Jam” / „nie podaje etykiet” na ZT610 i ZT620: etykieta utknęła przy wałku.
// Motyw: taśmociąg. Kamera jedzie razem z pasem etykiet, z tą samą prędkością: z rolki, pod napinaczem i przez czujnik.
// Zacięcie zatrzymuje naraz pas, kamerę i muzykę, a pas staje w harmonijkę na półce przed głowicą.
// Po odwinięciu i wyczyszczeniu wałka ta sama jazda udaje się do końca, razem z czołem pasa.
// Tor etykiet, wałek i harmonijka są w układzie mechanizmu (d.srodek), do kamer i podpisów punkty idą przez M().

const ALERT: StanEkranu = { e: 'alert', tyt: 'Paper Jam', l: ['Media jammed.', 'Check the media.'], kol: 'r' }
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }

/** miejsce toru (cm od krawędzi odrywania), w którym etykiety mają z = z0 */
const naTorze = (z0: number) => {
  for (let s = -DROGA; s < 0; s += 0.01) if (tor(s)[0] >= z0) return s
  return 0
}

// ───────────────────────── etykieta nawinięta na wałek ─────────────────────────

/** najciaśniejszy zwój tuż nad gumą wałka; dwa zwoje mieszczą się między wałkiem a listwą odrywania */
const R0 = WAL.r + 0.015
const SKOK_ZW = 0.045
const P4 = SKOK_ZW / (4 * Math.PI)
const dlZw = (a: number) => R0 * a + P4 * a * a
const katZw = (s: number) => (-R0 + Math.sqrt(R0 * R0 + 4 * P4 * s)) / (2 * P4)
/** kąt, pod którym luźny koniec schodzi z wałka: w górę i do przodu, pod podniesioną głowicą */
const SCHODZI = -0.5
const ZWOJE = 4 * Math.PI
const LUZ = 1.5
const DL = dlZw(ZWOJE) + LUZ
/** etykieta na wałku: w = ile radianów jeszcze owija wałek, precz = o ile cm odjechała po odwinięciu, q = 0..1 wyłania się z gumy wałka */
const nawinieta = (d: Drukarka, w: number, precz: number, szer: number, q = 1) => {
  const [, WY, WZ] = d.WALEK
  const L = dlZw(w)
  const R = R0 - 0.13 * (1 - q)
  const r1 = R + 2 * P4 * w
  const [cz, cy] = [WZ + r1 * Math.sin(SCHODZI), WY + r1 * Math.cos(SCHODZI)]
  const pkt = (s: number): [number, number] => {
    if (s < L) {
      const a = katZw(Math.max(-0.5, s))
      const kat = SCHODZI - w + a
      const r = R + 2 * P4 * a
      return [WZ + r * Math.sin(kat), WY + r * Math.cos(kat)]
    }
    const u = (s - L) * q + precz
    return [cz + u * Math.cos(SCHODZI), cy - u * Math.sin(SCHODZI) - 0.018 * u * u]
  }
  d.walek.rotation.x = SCHODZI + ZWOJE - w // wałek obraca się razem z początkiem etykiety
  if (precz < 45) d.tasmy[0].ustaw(0, DL, pkt, ET_X, 2.2, 'druk', szer)
}

/** harmonijka: fałdy na prostym odcinku nad żebrowaną półką, za czujnikiem etykiet i przed głowicą */
const HA = naTorze(9.0)
const HB = naTorze(15.4)
/** od tego miejsca pas ma gęstą siatkę, żeby fałdy były ostre */
const FALDY = HA - 0.6
const harm = (h: number) => (s: number) => {
  const u = (s - HA) / (HB - HA)
  if (u <= 0 || u >= 1) return 0
  const zab = 1 - Math.abs((((s % 1) + 1) % 1) * 2 - 1)
  return h * zab * Math.min(1, u * 3.4, (1 - u) * 2.2) * (0.86 + 0.14 * Math.sin(Math.floor(s) * 2.1))
}
/** pas od rolki do miejsca s1, z harmonijką o wysokości h */
const pas = (d: Drukarka, szer: number, s1: number, posuw: number, h = 0) => {
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.tasmy[1].ustaw(-DROGA - 2, Math.min(FALDY, s1), (s) => tor(s, 1), ET_X, posuw, 'puste', szer)
  const f = harm(h)
  d.tasmy[2].ustaw(FALDY, Math.max(FALDY, s1), h > 0.004 ? (s) => { const [z, y] = tor(s, 1); return [z, y + f(s)] } : (s) => tor(s, 1), ET_X, posuw, 'puste', szer)
  d.rolka.rotation.x = posuw / ROLKA.r
}

// ───────────────────────── przekrój z prawej ─────────────────────────

const GNIAZDO = new WeakMap<Drukarka, THREE.Object3D[]>()
/** czarne gniazdo wałka po stronie drzwi */
const gniazdo = (d: Drukarka) => {
  let r = GNIAZDO.get(d)
  if (!r) {
    r = d.mech.children.filter((m) => {
      if (!(m instanceof THREE.Mesh)) return false
      m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!
      return b.min.x > 9.2 + d.W && b.max.x < 10.9 + d.W && b.min.z > 17 && b.max.z < 20
    })
    GNIAZDO.set(d, r)
    const s = r.map((m) => ({ m, p: m.position.clone() }))
    d.poZeruj.push(() => s.forEach(({ m, p }) => { m.visible = true; m.position.copy(p) }))
  }
  return r
}
/** chowa boczne płyty i czarne gniazdo wałka po stronie drzwi: z boku widać czoło wałka i pas etykiet */
const przekroj = (d: Drukarka) => {
  d.plyty(false)
  gniazdo(d).forEach((m) => (m.visible = false))
}
/** boczne płyty i gniazdo wjeżdżają z prawej razem z drzwiami, tuż przed nimi (x 0..1 jak w odlec) */
const plytyWracaja = (d: Drukarka, x: number) => {
  const e = 4.2 * k(x, 0, 0.72, (v) => v * v)
  if (e >= 4) return przekroj(d)
  for (const m of [d.plyta, d.plytaG, ...gniazdo(d)]) {
    m.position.x += 27 * e
    m.position.y += 9.6 * e
  }
}
/** ścianka mechanizmu zostaje na miejscu, gdy odlatuje reszta obudowy */
const scianka = (d: Drukarka) => {
  const g = d.czesci.sciana
  const z = g.userData.zaw as THREE.Vector3 | undefined
  g.position.set(z?.x ?? 0, z?.y ?? 0, z?.z ?? 0)
  g.visible = true
}
/** mechanizm bez obudowy, przed ciemną ścianką */
const mechanizm = (d: Drukarka) => {
  d.obudowa(false)
  scianka(d)
  przekroj(d)
}

/** trzonek patyczka: od czubka w prawo, w górę i do przodu, pod uniesioną głowicą; dłuższy, żeby jego drugi koniec zostawał poza kadrem */
const Z_OS = new THREE.Vector3(0, 0, 1)
const DL_TRZ = 2.2
const trzonek = (d: Drukarka, v: V3) => {
  d.patyczek.quaternion.setFromUnitVectors(Z_OS, new THREE.Vector3(...v).normalize())
  const trzon = d.patyczek.children[1]
  const z0: number = (trzon.userData.z0 ??= trzon.position.z)
  trzon.scale.y = DL_TRZ
  trzon.position.z = z0 + 6.5 * (DL_TRZ - 1)
}

/** punkt na dźwigni: dw i gl to 0..1 jak w d.podnies; dźwignia obraca się na płycie głowicy, a płyta razem z głowicą */
const naDzwigni = (x: number, dw: number, gl: number): V3 => {
  const [a, b] = [DZW_KAT * dw, -GL_KAT * gl]
  const [y, z] = [DZW_OS[1] - 3.9 * Math.cos(a) - GL_OS[1], DZW_OS[0] - 3.9 * Math.sin(a) - GL_OS[0]]
  return M(x, GL_OS[1] + y * Math.cos(b) - z * Math.sin(b), GL_OS[0] + y * Math.sin(b) + z * Math.cos(b))
}

// ───────────────────────── kamera ─────────────────────────

/** kadr z celu, kierunku (stopnie) i odległości */
const zKata = (cel: V3, az: number, el: number, d: number, fov = 28): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, blisko: 0.25 }
}
const miedzy = (a: Kadr, b: Kadr, x: number): Kadr => (x <= 0 ? a : x >= 1 ? b : { ...b, poz: lerp3(a.poz, b.poz, x), cel: lerp3(a.cel, b.cel, x), fov: lerp(a.fov ?? 28, b.fov ?? 28, x) })

// ───────────────────────── nakładki ─────────────────────────

/** strzałka obiegająca czoło wałka; obr = kąt w radianach, kol = kolor, x = przekreślenie 0..1 */
const Obieg: React.FC<{ c: Kadr; p: V3; obr: number; kol: string; kryc: number; x?: number }> = ({ c, p: P, obr, kol, kryc, x = 0 }) => {
  if (kryc <= 0.01) return null
  const [cx, cy] = naEkran(c, P)
  const R = Math.abs(naEkran(c, [P[0], P[1] + 1.75, P[2]])[1] - cy)
  const p = (a: number, r = R) => `${(cx - r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)}`
  const luk = (a: number, b: number) => `M${p(a)}A${R} ${R} 0 0 0 ${p(b)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {[0, Math.PI].map((f) => {
        const a = obr + f
        const g = R * 0.2
        const gr = `M${p(a + 1.75 - g / R, R - g)}L${p(a + 1.75)}L${p(a + 1.75 - g / R, R + g)}`
        return (
          <React.Fragment key={f}>
            <path d={luk(a, a + 1.75) + gr} stroke="#FFFFFF" strokeWidth={24} />
            <path d={luk(a, a + 1.75) + gr} stroke={kol} strokeWidth={14} />
          </React.Fragment>
        )
      })}
      {x > 0.01 && <path d={`M${cx - R * 0.8 * x} ${cy - R * 0.8 * x}L${cx + R * 0.8 * x} ${cy + R * 0.8 * x}M${cx + R * 0.8 * x} ${cy - R * 0.8 * x}L${cx - R * 0.8 * x} ${cy + R * 0.8 * x}`} stroke={CZERW} strokeWidth={22} />}
    </svg>
  )
}

/** strzałka w przestrzeni: łuk nad wałkiem w poprzek osi (x = miejsce na wałku), biegnie od tyłu do przodu */
const Luk: React.FC<{ c: Kadr; x: number; a: number; b: number; kryc: number }> = ({ c, x, a, b, kryc }) => {
  if (kryc <= 0.01 || b - a < 0.05) return null
  const R = 1.95
  const p = (u: number, r = R, dx = 0) => naEkran(c, M(x + dx, WAL.y + r * Math.cos(u), WAL.z + r * Math.sin(u)))
  const n = 24
  let s = ''
  for (let i = 0; i <= n; i++) s += `${i ? 'L' : 'M'}${p(lerp(a, b, i / n)).slice(0, 2).map((v) => v.toFixed(1)).join(' ')}`
  const [e, l, r] = [p(b), p(b - 0.36, R, -0.62), p(b - 0.36, R, 0.62)]
  s += `M${l[0].toFixed(1)} ${l[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${r[0].toFixed(1)} ${r[1].toFixed(1)}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={s} stroke="#FFFFFF" strokeWidth={30} />
      <path d={s} stroke={ZIEL} strokeWidth={18} />
    </svg>
  )
}

/** schemat napędu: elektronika → silnik → koła zębate → wałek; ruch nie dochodzi do wałka */
const Naped: React.FC<{ t: number; od: number; sil: number; kol: number; ele: number; doo: number }> = ({ t, od, sil, kol, ele, doo }) => {
  const Y = 520
  const X = { kol: 1010, sil: 1350, ele: 1690 }
  const zeb = (cx: number, cy: number, r: number, n: number, f: number) => {
    let s = ''
    for (let i = 0; i < n * 4; i++) {
      const a = f + (Math.floor(i / 2) / (n * 2)) * Math.PI * 2 + (i % 2 ? 0.5 : 0.1) * (Math.PI / n)
      const q = Math.floor(i / 2) % 2 ? r : r * 1.24
      s += `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`
    }
    return s + 'Z'
  }
  const zap = (a: number) => k(t, a, a + 0.16)
  const wej = (a: number) => 1 + 0.12 * k(t, a, a + 0.12, OUT) * (1 - k(t, a + 0.12, a + 0.45))
  const tlo = (a: number) => (zap(a) > 0.5 ? CZERW : '#FFFFFF')
  const ink = (a: number) => (zap(a) > 0.5 ? '#FFFFFF' : TUSZ)
  const we = k(t, od, od + 0.3, OUT)
  const pole = (x: number, a: number, el: React.ReactNode) => (
    <g transform={`translate(${x} ${Y}) scale(${(wej(a) * lerp(0.7, 1, we)).toFixed(3)})`}>
      <circle r={128} fill={tlo(a)} stroke={TUSZ} strokeWidth={9} />
      {el}
    </g>
  )
  const podpis = (x: number, a: number, tx: string) =>
    t > a && (
      <div style={{ position: 'absolute', left: x, top: Y + 190, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, k(t, a, a + 0.24, OUT))})`, opacity: k(t, a, a + 0.1), color: TUSZ, fontSize: 50, fontWeight: 700, letterSpacing: '-0.022em', whiteSpace: 'nowrap' }}>{tx}</div>
    )
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: we * (1 - k(t, doo - 0.16, doo)) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }} strokeLinejoin="round" strokeLinecap="round">
        <rect x={790} y={Y - 270} width={1080} height={540} rx={36} fill="#FFFFFF" />
        <path d={`M${X.ele} ${Y}H${lerp(X.ele, 840, we)}`} stroke={TUSZ} strokeWidth={10} />
        <path d={`M${870} ${Y - 26}L${840} ${Y}L${870} ${Y + 26}`} stroke={TUSZ} strokeWidth={10} fill="none" opacity={k(t, od + 0.2, od + 0.3)} />
        {pole(X.kol, kol, (
          <g fill="none" stroke={ink(kol)} strokeWidth={9}>
            <path d={zeb(-34, 20, 42, 10, 0)} />
            <path d={zeb(47, -32, 27, 7, 0.28)} />
            <circle cx={-34} cy={20} r={13} />
            <circle cx={47} cy={-32} r={8} />
          </g>
        ))}
        {pole(X.sil, sil, (
          <g>
            <circle r={72} fill="none" stroke={ink(sil)} strokeWidth={9} />
            <path d="M-32 32V-30L0 14L32 -30V32" fill="none" stroke={ink(sil)} strokeWidth={13} />
          </g>
        ))}
        {pole(X.ele, ele, (
          <g fill="none" stroke={ink(ele)} strokeWidth={9}>
            <rect x={-46} y={-46} width={92} height={92} rx={8} />
            <rect x={-20} y={-20} width={40} height={40} rx={4} />
            {[-26, 0, 26].map((u) => (
              <path key={u} d={`M${u} -46V-70M${u} 46V70M-46 ${u}H-70M46 ${u}H70`} />
            ))}
          </g>
        ))}
      </svg>
      {podpis(X.kol, kol, 'koła zębate')}
      {podpis(X.sil, sil, 'silnik')}
      {podpis(X.ele, ele, 'elektronika')}
      <div style={{ position: 'absolute', left: X.sil, top: Y - 215, transform: 'translate(-50%,-50%)', fontSize: 42, fontWeight: 650, color: TUSZ }}>schemat</div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W, LED, GUZ } = H
  const S = (n: number) => B.S(n)
  const F = H.z620 ? 1.13 : 1
  /** zbliżenia całej szerokości wałka: ZT620 ma go o 7 cm dłuższy */
  const G = H.z620 ? 1.4 : 1
  const P = W / 2
  const SZ = SZER_W[H.w]
  /** środek i prawa krawędź etykiet */
  const SRX = ET_X + SZ / 2
  const XE = ET_X + SZ
  /** środek wałka i jego czoło po stronie drzwi (sześciokątny czop) */
  const WX = 3.5 + P
  const CZOLO: V3 = M(9.3 + W, WAL.y, WAL.z)
  const dobrze: St[] = ['g', null, null, null, null]
  const zle: St[] = ['r', null, null, null, null]
  /** punkt na środku pasa w miejscu s toru (świat) */
  const naPasie = (s: number): V3 => {
    const [z, y] = tor(s, 1)
    return M(SRX, y, z)
  }

  // ═════ 1. Jazda razem z pasem: z rolki, pod napinaczem, przez czujnik; zacięcie zatrzymuje wszystko ═════
  const STOP = T(1, 'nie') + 0.06
  const KON1 = T(1, 'albo') - 0.02
  const V1 = 12.6
  const KON_S = naTorze(11.4)
  const S0 = KON_S - V1 * STOP
  const droga1 = (t: number) => V1 * (Math.min(t, STOP) + 0.05 * (1 - Math.exp(-Math.max(0, t - STOP) / 0.05)))
  const kam1 = (t: number): Kadr => {
    const s = S0 + V1 * Math.min(t, STOP)
    const cel = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => naPasie(s + i * 0.55)).reduce((a, p): V3 => [a[0] + p[0] / 9, a[1] + p[1] / 9, a[2] + p[2] / 9], [0, 0, 0] as V3)
    const j = clamp01(t / STOP)
    const po = k(t, STOP, KON1 + 0.2, OUT)
    const hop = 0.5 * drga(t, STOP, 5, 7) // kamera hamuje razem z pasem i jeszcze się buja
    const c = zKata([cel[0] + 0.12 * SZ, cel[1] + 0.3, cel[2] + hop], lerp(lerp(124, 98, k(j, 0, 1, IO)), 74, po), lerp(lerp(30, 20, j), 17, po), lerp(lerp(21, 25, j), 22, po) * (1 + 0.14 * (G - 1)) + 0.5 * W)
    return c
  }
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      mechanizm(d)
      const h = 1.25 * k(t, STOP - 0.06, STOP + 0.36, OUT) + 0.13 * drga(t, STOP + 0.2, 6, 5)
      const p = droga1(t)
      pas(d, SZ, -1.8, p + 2.0, h)
      d.walek.rotation.x = p / WAL.r
      return { kadr: kam1(t), ust: jasno({ ...cien(kam1(t)), podloga: false }) }
    },
  })
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('uderzenie', STOP, 1)
  B.dz('marszcz', STOP + 0.14, 1)

  const fid = T(2, 'wysuwu')
  const ZALEW = T(1, 'paper') - 0.14
  const W1 = ZALEW + 0.24
  const W2 = S(2) - 0.06
  const E = H.EKR
  const K1b: Kl[] = [
    { t: KON1 - 0.1, az: 20, el: 7, d: 62, cel: [-3, 26, 22], fov: 28 },
    { t: KON1 + 0.5, az: -10, el: 5, d: 38, cel: [E[0] + 0.5, E[1] + 0.6, E[2]], fov: 28 },
    { t: ZALEW - 0.06, az: -7, el: 5, d: 39, cel: [E[0] + 0.5, E[1] + 0.6, E[2]], fov: 28 },
    { t: ZALEW + 0.4, az: 4, el: 6, d: 119 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: W2 + 0.3, az: 8, el: 6, d: 116 * F, cel: [P, 24.5, 0], fov: 28 },
  ]
  const s1w = haslo({ tx: 'PAPER JAM', ref: lot((W1 + W2) / 2 + 0.1, K1b, { dryf: 0 }), szer: 0.8 })
  const p1b = (cz: boolean): Poza => (d, t) => {
    const c = lot(t, K1b)
    panel(d, zle)
    d.pokaz(ALERT)
    d.etykiety({ posuw: 0, wystaje: -0.4, druk: 'puste' })
    if (cz) s1w(d, c, oknoSlowa(t, W1, W2), '#FFFFFF', { dy: -0.9 * (1 - k(t, W1, W1 + 0.28, OUT)) })
    return { kadr: c, ust: cz ? czerwono(cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: KON1, krag: { p: M(SRX + 0.4, 27.5, 12), dl: 0.4 }, poza: p1b(false) })
  B.ujecie({ od: ZALEW, krag: { p: H.EKR, dl: 0.34 }, poza: p1b(true) })
  B.dz('szum', KON1 + 0.16, 0.5)
  B.dz('lampka', ZALEW + 0.02, 0.8)
  B.dz('uderzenie', W1 + 0.06, 0.9)

  // ═════ 2. FEED i jedna pusta etykieta: tak ma być ═════
  const wys = T(2, 'wysunąć')
  const pus = T(2, 'pustą')
  const s3 = S(3)
  const g = GUZ(1)
  const K2: Kl[] = [
    { t: W2 - 0.1, az: -18, el: 8, d: 36, cel: [g[0] + 0.6, g[1] + 1.6, g[2]], fov: 28 },
    { t: fid, az: -6, el: 6, d: 27, cel: [g[0] + 0.6, g[1] + 1.2, g[2]], fov: 28 },
    { t: wys - 0.06, az: 12, el: 12, d: 45 * F, cel: [SRX - 2.4, 27.4, 21], fov: 28 },
    { t: pus + 0.3, az: 29, el: 19, d: 33 * F, cel: [SRX + 0.6, 27.0, 22], fov: 28 },
    { t: s3 + 0.3, az: 44, el: 16, d: 32 * F, cel: [SRX + 1, 27.0, 21.6], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, K2)
    panel(d, dobrze)
    d.pokaz(GOTOWA)
    d.wcisnij(1, wcis(t, fid))
    const p = wysun(t, wys - 0.1, pus + 0.32, SKOK)
    d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: 0.8 })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: W2 - 0.1, krag: { p: H.EKR, dl: 0.4 }, poza: p2 })
  B.R.push({ i: 1, od: W2 + 0.26, doo: fid + 0.3, poza: p2 })
  B.podpis('FEED', g, W2 + 0.26, wys - 0.3, 420, -150, { poza: p2 })
  B.napis('jedna pusta etykieta', T(2, 'jedną') - 0.06, s3 - 0.06)
  B.dz('szum', W2 + 0.1, 0.4)
  B.dz('guziki', fid, 1)
  B.dz('druk', wys - 0.1, 0.5, { dl: pus + 0.32 - wys + 0.1 })
  B.dz('klik', pus + 0.34, 0.4)

  // ═════ 3–6. Jedno ujęcie: wałek kręci się w miejscu, pokrywa i dźwignia w górę, odwijanie, czyszczenie ═════
  const sto = T(3, 'stoi')
  const blo = T(3, 'blokuje')
  const s4 = S(4)
  const pod = T(4, 'podnieś')
  const ZWROT = pod + 0.12 // obudowa wróciła i jest zamknięta: od tej chwili pokrywa idzie w górę
  const obrD = T(4, 'obróć')
  const gla = T(4, 'głowica')
  const gor = T(4, 'gorąca')
  const s5 = S(5)
  const owi = T(5, 'owinęła')
  const odw = T(5, 'odwiń')
  const pal = T(5, 'palcami')
  const noz = T(5, 'noży')
  const KODW = T(5, 'śrubokrętów') + 0.5
  const s6 = S(6)
  const kle = T(6, 'klej')
  const pat = T(6, 'patyczkiem')
  const alk = T(6, 'izopropylowym')
  const obr = T(6, 'obracaj')
  const s7 = S(7)
  const [DZ1, DZ2] = [obrD + 0.1, T(4, 'góry') + 0.12]
  const K3: Kl[] = [
    { t: s3 - 0.1, az: 72, el: 13, d: 23, cel: M(8 + W, 28.0, 16.4), fov: 28 },
    { t: sto, az: 82, el: 10, d: 29, cel: M(5.5 + 0.7 * W, 27.6, 13.6), fov: 28 },
    { t: blo, az: 90, el: 8, d: 29, cel: M(5.5 + 0.7 * W, 27.4, 13.0), fov: 28 },
    { t: s4 - 0.05, az: 84, el: 11, d: 30, cel: M(5.5 + 0.7 * W, 27.6, 13.4), fov: 28 },
    { t: pod + 0.3, az: 42, el: 12, d: 98 * F, cel: [2 + P, 24, 2], fov: 28 },
    { t: DZ1 + 0.1, az: 58, el: 11, d: 54 * F, cel: M(7 + W, 31, 11), fov: 28 },
    { t: DZ2, az: 54, el: 11, d: 46 * F, cel: M(6.4 + W, 30.6, 13), fov: 28 },
    { t: gor + 0.1, az: 42, el: 11, d: 34 * F, cel: M(4.6 + P, 29.4, 17), fov: 28 },
    { t: owi, az: 36, el: 17, d: 21 * G, cel: M(SRX + 0.6, 28.9, 19.6), fov: 28 },
    { t: odw - 0.1, az: 33, el: 18, d: 20 * G, cel: M(SRX + 0.5, 28.9, 19.7), fov: 28 },
    { t: noz, az: 39, el: 18, d: 25 * G, cel: M(SRX + 0.9, 28.9, 20.8), fov: 28 },
    { t: KODW + 0.2, az: 30, el: 27, d: 25 * G, cel: M(WX + 0.4, 28.6, 20), fov: 28 },
    { t: pat + 0.4, az: 12, el: 35, d: 20 * G, cel: M(WX + 0.1, 28.8, 19.3), fov: 28 },
    { t: obr, az: 4, el: 37, d: 18.5 * G, cel: M(WX + 0.2, 28.8, 19.3), fov: 28 },
    { t: s7 + 0.1, az: 12, el: 35, d: 19.5 * G, cel: M(WX + 0.4, 28.8, 19.3), fov: 28 },
  ]
  const obieg3 = (t: number) => 7.5 * (Math.min(t, s4 - 0.1) - s3 + 0.1)
  /** ile radianów jeszcze na wałku: trzy pociągnięcia palcami */
  const naw = (t: number) => ZWOJE * (1 - 0.3 * k(t, odw, odw + 0.5, IO) - 0.34 * k(t, pal - 0.1, pal + 0.55, IO) - 0.36 * k(t, noz - 0.15, KODW - 0.06, IO))
  /** pas po odwinięciu cofa się na rolkę (koniec przy s = COF) */
  const COF = naTorze(-6)
  const p3: Poza = (d, t) => {
    const c = lot(t, K3, { dryf: 0.5 })
    const we = k(t, s4 - 0.14, ZWROT - 0.02, (v) => v) // obudowa wraca, żeby można ją było otworzyć
    odlec(d, 1 - we)
    scianka(d)
    // płyty i gniazdo wałka wjeżdżają razem z obudową, a etykieta wyłania się na wałku, więc za szybą nic nie wskakuje
    const otw = t >= ZWROT
    if (!otw) plytyWracaja(d, 1 - we)
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(k(t, ZWROT, obrD + 0.05, IOQ))
    otwarta(d, k(t, DZ1, DZ2, IO))
    const cofa = k(t, KODW - 0.5, KODW + 0.24, IO) // po odwinięciu pas wraca z wałka na rolkę
    if (!otw) {
      // wałek kręci się pod stojącą etykietą, harmonijka ledwo drży
      pas(d, SZ, -1.9, 9.4 + 0.05 * Math.sin(obieg3(t) * 2), 1.15 + 0.05 * Math.sin(obieg3(t)))
      const q = k(t, ZWROT - 0.3, ZWROT - 0.04, (v) => v)
      if (q > 0) nawinieta(d, naw(t), 0, SZ, q)
      d.walek.rotation.x = obieg3(t)
      d.brudnyWalek(-99)
    } else {
      pas(d, SZ, lerp(-1.9, COF, cofa), 9.4 + (COF + 1.9) * cofa, 1.15 * (1 - k(cofa, 0, 0.6)))
      nawinieta(d, naw(t), 46 * k(t, KODW, KODW + 0.5, IN), SZ)
    }
    if (t > KODW - 0.5) {
      const a = kle + 0.5
      if (t > a - 0.32) {
        d.walek.rotation.x += 1.2 * Math.max(0, t - obr) // dalej wałek obraca ręka
        const x = czyscWalek(d, t, a, s7 - 0.46)
        trzonek(d, [lerp(0.95, 0.55, clamp01((x + 3) / (13 + W))), 0.42, 0.55])
      } else d.brudnyWalek(-99)
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: we > 0.5 }) }
  }
  B.ujecie({ od: s3 - 0.1, doo: s7 + 0.4, krag: { p: M(SRX, 28.6, 20.2), dl: 0.42 }, poza: p3 })
  B.N.push({ od: s3 + 0.16, doo: s4 - 0.1, poza: p3, el: (t, c) => <Obieg c={c} p={CZOLO} obr={-obieg3(t)} kol={ZIEL} kryc={k(t, s3 + 0.16, s3 + 0.4) * (1 - k(t, s4 - 0.26, s4 - 0.1))} /> })
  B.podpis('wałek się kręci', M(9.3 + W, 26.8, 19), T(3, 'wałek') + 0.1, T(3, 'etykieta') + 0.35, 90, 250, { poza: p3 })
  B.podpis('etykieta stoi', M(XE, 28.0, 16.6), T(3, 'etykieta') + 0.1, T(3, 'coś') - 0.1, 350, 258, { poza: p3 })
  B.podpis('tu się zacięła', (t) => M(XE, 27.5 + 0.1 * Math.sin(t), 12.2), T(3, 'coś') + 0.02, s4 - 0.28, 60, 330, { poza: p3, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('szum', s3 + 0.06, 0.45)
  B.dz('druk', s3 + 0.1, 0.35, { dl: s4 - s3 - 0.3 })
  B.dz('marszcz', T(3, 'coś'), 0.7)
  B.dz('uderzenie', ZWROT, 0.7)
  B.dz('pokrywa', ZWROT + 0.14, 0.6)
  B.dz('dzwignia', DZ1 + 0.3, 0.9)
  B.dz('syk', gor - 0.2, 0.5)
  B.podpis('dźwignia w górę', (t) => naDzwigni(11.6 + W, k(t, DZ1, DZ2, IO), k(t, DZ1, DZ2, IO)), obrD - 0.04, T(4, 'uważaj') - 0.1, 230, 230, { poza: p3 })
  B.podpis('uwaga, gorąca', M(9.0 + W, 30.4, 19.2), gla - 0.06, s5 - 0.2, 260, 250, { poza: p3, tlo: ZOLTE })
  B.napis('etykieta owinięta na wałku', owi - 0.06, odw - 0.14)
  B.napis('palcami, bez noży', pal - 0.06, s6 - 0.2)
  for (const a of [odw + 0.2, pal + 0.16, noz + 0.1]) B.dz('oderwij', a, 0.55)
  B.dz('wysun', KODW + 0.1, 0.6)
  B.napis('alkohol izopropylowy', alk - 0.1, obr - 0.1)
  B.napis('obracaj wałek ręką', obr + 0.04, s7 + 0.02)
  B.N.push({ od: obr + 0.1, doo: s7 - 0.1, poza: p3, el: (t, c) => { const f = ((t - obr - 0.1) % 1.1) / 1.1; return <Luk c={c} x={WX - 2.6 * G} a={-1.0} b={lerp(-1.0, 1.15, k(f, 0, 0.6, IO))} kryc={k(f, 0.02, 0.12) * (1 - k(f, 0.82, 0.98)) * (1 - k(t, s7 - 0.22, s7 - 0.1))} /> } })
  for (let i = 0; kle + 0.6 + i * 0.5 < s7 - 0.5; i++) B.dz('nasun', kle + 0.6 + i * 0.5, 0.35)

  // ═════ 7. Ta sama jazda co na początku, teraz z czołem pasa: rolka, napinacz, czujnik, głowica, dźwignia w dół ═════
  const zal = T(7, 'załóż')
  const rol = T(7, 'rolki')
  const nap = T(7, 'napinaczem')
  const czu = T(7, 'czujnik')
  const glo = T(7, 'głowicą')
  const dzw = T(7, 'dźwignię')
  const ZAB = T(7, 'dół') + 0.24
  const nac = T(7, 'naciśnij')
  const fi2 = T(7, 'wysuwu')
  const s8 = S(8)
  const wyc = T(8, 'wychodzi')
  const got = T(8, 'gotowe')
  /** czoło pasa na torze (cm): z rolki pod napinacz, przez czujnik i pod głowicę */
  const ZC: [number, number][] = [
    [s7 - 0.1, -DROGA - 3.4],
    [zal + 0.3, -DROGA - 1.6],
    [rol + 0.1, naTorze(-5)],
    [nap + 0.12, naTorze(R_NAP.z)],
    [T(7, 'przez') + 0.05, naTorze(R_PROW.z + 0.5)],
    [czu + 0.14, naTorze(CZ_O.z)],
    [czu + 0.42, naTorze(9)],
    [glo + 0.1, naTorze(17.4)],
    [glo + 0.5, 0.8],
  ]
  const czolo0 = (t: number) => {
    if (t <= ZC[0][0]) return ZC[0][1]
    for (let i = 0; i < ZC.length - 1; i++) if (t < ZC[i + 1][0]) return lerp(ZC[i][1], ZC[i + 1][1], (t - ZC[i][0]) / (ZC[i + 1][0] - ZC[i][0]))
    return ZC[ZC.length - 1][1]
  }
  const czolo = (t: number) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, i) => s + czolo0(t + i * 0.035), 0) / 7
  const obD = T(7, 'obróć')
  const K7: Kl[] = [
    { t: glo, az: 62, el: 12, d: 30 + 0.6 * W, cel: M(5 + 0.6 * W, 28.4, 15.6), fov: 28 },
    { t: obD + 0.4, az: 52, el: 13, d: 27 + 0.6 * W, cel: M(5 + 0.6 * W, 28.4, 17), fov: 28 },
  ]
  const K7d: Kl[] = [
    { t: obD - 0.1, az: 66, el: 12, d: 62 * F, cel: M(7 + W, 31, 9), fov: 28 },
    { t: dzw + 0.1, az: 58, el: 11, d: 50 * F, cel: M(7 + W, 31, 11), fov: 28 },
    { t: ZAB + 0.6, az: 50, el: 10, d: 46 * F, cel: M(6.4 + W, 30.6, 12), fov: 28 },
  ]
  const kam7 = (t: number): Kadr => {
    const cel = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => naPasie(czolo(t + i * 0.05) - 0.6)).reduce((a, p): V3 => [a[0] + p[0] / 9, a[1] + p[1] / 9, a[2] + p[2] / 9], [0, 0, 0] as V3)
    const j = k(t, s7, glo, (v) => v)
    const c = zKata([cel[0] + 0.12 * SZ, cel[1] + 0.2, cel[2]], lerp(122, 72, k(j, 0.1, 1, IO)), lerp(26, 13, j), lerp(27, 27, j) * (1 + 0.14 * (G - 1)) + 0.5 * W)
    return miedzy(c, lot(t, K7, { dryf: 0.5 }), k(t, glo - 0.1, glo + 0.6, IO))
  }
  const p7: Poza = (d, t) => {
    const c = kam7(t)
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(1)
    d.plyty(false)
    otwarta(d, 1)
    const cz = czolo(t)
    d.etykiety({ posuw: cz + 0.2, wystaje: cz, druk: 'puste', ugiecie: 0.8 })
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: s7 - 0.06, krag: { p: M(WX, 28.5, 19), dl: 0.42 }, poza: p7 })
  const p7d: Poza = (d, t) => {
    const c = lot(t, K7d, { dryf: 0.5 })
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(1)
    if (t < dzw - 0.02) otwarta(d, 1)
    else zamknij(d, t, dzw, ZAB)
    d.etykiety({ posuw: 1, wystaje: 0.8, druk: 'puste', ugiecie: 0.8 })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: obD - 0.08, krag: { p: M(SRX, 28.8, 19.6), dl: 0.34 }, poza: p7d })
  B.podpis('napinacz', M(10.6 + W, R_NAP.y, R_NAP.z), nap - 0.1, T(7, 'przez') + 0.12, -190, 250, { poza: p7 })
  B.podpis('czujnik', M(10.6 + W, CZ_O.y + 1.1, CZ_O.z), T(7, 'przez') + 0.16, T(7, 'i', 1) + 0.1, 200, 260, { poza: p7 })
  B.podpis('głowica', M(9.6 + W, 30.7, 15.4), T(7, 'pod', 2) + 0.06, obD + 0.02, -260, -190, { poza: p7 })
  // ruch jak w zamknij(): głowica opada, dźwignia dochodzi do pionu w chwili ZAB
  const wDol = (t: number) => {
    if (t < dzw - 0.02) return naDzwigni(11.6 + W, 1, 1)
    const dw = 1 - (0.8 * k(t, dzw + (ZAB - dzw) * 0.35, ZAB - 0.1, IO) + 0.2 * k(t, ZAB - 0.08, ZAB, IN))
    return naDzwigni(11.6 + W, dw, 1 - k(t, dzw, Math.min(ZAB - 0.12, dzw + 0.52), IN))
  }
  B.podpis('dźwignia w dół', wDol, dzw - 0.12, nac - 0.06, 270, 190, { poza: p7d })
  B.dz('szum', s7 + 0.06, 0.45)
  B.dz('druk', rol - 0.6, 0.35, { dl: glo + 0.5 - rol + 0.6 })
  B.dz('klik', czu + 0.14, 0.6)
  B.dz('dzwignia', ZAB, 1)
  B.dz('uderzenie', ZAB, 0.5)

  // ═════ 7–8. FEED: etykiety wychodzą równo ═════
  const RUSZ = fi2 + 0.16
  const wyjazd = (t: number) => (t < RUSZ ? 0 : wysun(t, RUSZ, got - 0.1, 3 * SKOK))
  const K7b: Kl[] = [
    { t: nac - 0.1, az: -16, el: 7, d: 40, cel: [g[0] + 1.6, g[1] + 2.2, g[2]], fov: 28 },
    { t: fi2 - 0.06, az: -4, el: 6, d: 31, cel: [g[0] + 1.6, g[1] + 1.8, g[2]], fov: 28 },
    { t: s8 + 0.1, az: 10, el: 11, d: 46 * F, cel: [SRX - 2, 27.2, 22], fov: 28 },
    { t: wyc + 0.3, az: 30, el: 15, d: 38 * F, cel: [SRX + 1, 25.4, 24], fov: 28 },
  ]
  const p7b: Poza = (d, t) => {
    const c = lot(t, K7b, { dryf: 0.5 })
    panel(d, dobrze)
    d.pokaz(GOTOWA)
    d.wcisnij(1, wcis(t, fi2))
    const p = wyjazd(t)
    d.etykiety({ posuw: 1 + p, wystaje: 0.8 + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    return { kadr: c, ust: jasno({ ...cien(c), klucz: PR }) }
  }
  B.ujecie({ od: nac - 0.1, krag: { p: M(SRX, 28.8, 19.6), dl: 0.4 }, poza: p7b })
  B.R.push({ i: 1, od: nac + 0.26, doo: fi2 + 0.28, poza: p7b })
  B.podpis('FEED', g, nac + 0.26, s8 - 0.2, 400, -140, { poza: p7b })
  B.dz('szum', nac, 0.45)
  B.dz('guziki', fi2, 1)
  B.dz('druk', RUSZ, 0.45, { dl: got - 0.2 - RUSZ })
  B.napis('wychodzi równo', wyc - 0.06, got - 0.4)

  const s9 = S(9)
  const ZG = got - 0.36
  const W8 = ZG + 0.24
  const A9 = Math.max(W8 + 1.12, s9 + 0.06)
  const K8: Kl[] = [
    { t: wyc + 0.3, az: 30, el: 15, d: 38 * F, cel: [SRX + 1, 25.4, 24], fov: 28 },
    { t: ZG - 0.06, az: 22, el: 12, d: 52 * F, cel: [SRX - 1, 26, 20], fov: 28 },
    { t: ZG + 0.4, az: 8, el: 6, d: 119 * F, cel: [P, 24.5, 0], fov: 28 },
    { t: A9 + 0.5, az: 4, el: 6, d: 116 * F, cel: [P, 24.5, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(W8 + 0.6, K8, { dryf: 0 }), szer: 0.8 })
  const p8 = (zi: boolean): Poza => (d, t) => {
    const c = lot(t, K8, { dryf: 0.5 })
    panel(d, dobrze)
    d.pokaz(GOTOWA)
    const p = wyjazd(t)
    d.etykiety({ posuw: 1 + p, wystaje: 0.8 + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    if (zi) s8w(d, c, oknoSlowa(t, W8, A9 + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, W8, W8 + 0.28, OUT)) })
    return { kadr: c, ust: zi ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: wyc + 0.3, poza: p8(false) })
  B.ujecie({ od: ZG, krag: { p: LED(0), dl: 0.34 }, poza: p8(true) })
  B.dz('lampka', ZG, 0.9)
  B.dz('uderzenie', W8 + 0.06, 0.9)

  // ═════ 9. Wałek stoi: napęd ═════
  const sil = T(9, 'silnik')
  const kol = T(9, 'koła')
  const ele = T(9, 'elektronika')
  const zgl = T(9, 'zgłoś')
  const kre = T(9, 'kręci')
  const K9: Kl[] = [
    { t: A9, az: 74, el: 9, d: 24, cel: M(8 + W, 28.2, 16.6), fov: 28 },
    { t: kre, az: 82, el: 7, d: 17, cel: M(9 + W, 28.0, 17.8), fov: 28 },
    { t: sil - 0.1, az: 78, el: 7, d: 21, cel: M(8.4 + W, 28.0, 17.4), fov: 28 },
    { t: zgl + 0.4, az: 72, el: 8, d: 23, cel: M(8.2 + W, 28.0, 17.4), fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    mechanizm(d)
    d.rolka.visible = d.wieszak.visible = false
    pas(d, SZ, 0.4, 9.4)
    const c = wBok(lot(t, K9), -0.27 * k(t, kre + 0.2, sil - 0.06, IOQ))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  B.ujecie({ od: A9, krag: { p: M(SRX, 28.6, 20.2), dl: 0.42 }, poza: p9 })
  // strzałka próbuje ruszyć i cofa się
  const proba = (t: number) => -0.16 * Math.abs(Math.sin((t - A9) * 7)) * (1 - k(t, sil - 0.2, sil))
  B.N.push({ od: A9 + 0.2, doo: zgl, poza: p9, el: (t, c) => <Obieg c={c} p={CZOLO} obr={proba(t)} kol="#8B979F" kryc={k(t, A9 + 0.2, A9 + 0.4) * (1 - k(t, zgl - 0.14, zgl))} x={k(t, T(9, 'nie') - 0.06, T(9, 'nie') + 0.14, OUT)} /> })
  B.podpis('wałek stoi', CZOLO, A9 + 0.26, sil - 0.34, 40, 330, { poza: p9 })
  B.N.push({ od: sil - 0.16, doo: zgl, poza: p9, el: (t) => <Naped t={t} od={sil - 0.16} sil={sil} kol={kol} ele={ele} doo={zgl} /> })
  B.dz('uderzenie', T(9, 'nie'), 0.7)
  for (const a of [sil, kol, ele]) B.dz('dotyk', a, 0.9)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: CZOLO })
  return q
}

export const Zt610NiePodajeEtykiet = utworzFilm('ZT610', film)
export const Zt620NiePodajeEtykiet = utworzFilm('ZT620', film)
