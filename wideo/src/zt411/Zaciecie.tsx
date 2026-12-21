import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import type { StanEkranu } from './ekrany'
import { DROGA, EKR, EKR_Z, ET_X, ROLKA, SKOK, S_CZUJ, SZER_W, tor, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { CZ, ZIEL, ZOLTE, cien, czyscWalek, haslo, odlec, oknoSlowa, otwarta, panel, scenaKoncowa, utworzFilm, wBok, wcis, zalane, zamknij, type Budowa, type Koniec, type St } from './Zestaw'

// „Paper Jam” / „nie podaje etykiet” na ZT411 i ZT421 (port filmu ZT231): etykieta utknęła przy wałku.
// Motyw: taśmociąg. Kamera jedzie na pasie etykiet od rolki w stronę głowicy; zacięcie zatrzymuje naraz pas, kamerę i muzykę,
// pas staje w harmonijkę przed napinaczem. Po odwinięciu i wyczyszczeniu wałka ta sama jazda udaje się do końca, razem z czołem pasa.
// ZT421: szersze etykiety (10,6 cm) i komora szersza o W = 6,7 cm; kadry ogólne odsuwają się o F.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Paper Jam', l: ['Media jammed.', 'Check the media.'], kol: 'r' }

/** wysokość toru etykiet nad punktem z (odcinek między rolką i głowicą) */
const yToru = (z: number) => {
  let a = -21.5
  let b = 0
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2
    if (tor(m, 1)[0] < z) a = m
    else b = m
  }
  return tor((a + b) / 2, 1)[1]
}

// ───────────────────────── etykieta nawinięta na wałek ─────────────────────────

const R0 = 0.79
const SKOK_ZW = 0.055
const P4 = SKOK_ZW / (4 * Math.PI)
const dlZw = (a: number) => R0 * a + P4 * a * a
const katZw = (s: number) => (-R0 + Math.sqrt(R0 * R0 + 4 * P4 * s)) / (2 * P4)
/** kąt, pod którym luźny koniec schodzi z wałka: w górę i do przodu, pod podniesioną głowicą */
const SCHODZI = -0.5
const ZWOJE = 5 * Math.PI
const LUZ = 1.5
const DL = dlZw(ZWOJE) + LUZ
/** etykieta na wałku: w = ile radianów jeszcze owija wałek, precz = o ile cm odjechała po odwinięciu */
const nawinieta = (d: Drukarka, w: number, precz: number, szer: number) => {
  const [, WY, WZ] = d.WALEK
  const obr = SCHODZI + ZWOJE - w // obrót wałka razem z początkiem etykiety
  const L = dlZw(w)
  const r1 = R0 + 2 * P4 * w
  const [cz, cy] = [WZ + r1 * Math.sin(SCHODZI), WY + r1 * Math.cos(SCHODZI)]
  const pkt = (s: number): [number, number] => {
    if (s < L) {
      const a = katZw(Math.max(-0.5, s))
      const kat = SCHODZI - w + a
      const r = R0 + 2 * P4 * a
      return [WZ + r * Math.sin(kat), WY + r * Math.cos(kat)]
    }
    const u = s - L + precz
    return [cz + u * Math.cos(SCHODZI), cy - u * Math.sin(SCHODZI) - 0.018 * u * u]
  }
  d.walek.rotation.x = obr
  if (precz < 40) d.tasmy[0].ustaw(0, DL, pkt, ET_X, 2.2, 'druk', szer)
}

/** od tego miejsca pas ma gęstą siatkę, żeby harmonijka miała ostre fałdy */
const FALDY = -20.4
/** harmonijka: fałdy na płaskim odcinku między rolką i napinaczem (z ≈ 1,6–5) */
const HA = -19.6
const HB = -16.1
const harm = (h: number) => (s: number) => {
  const u = (s - HA) / (HB - HA)
  if (u <= 0 || u >= 1) return 0
  const f = s * 1.3
  const zab = 1 - Math.abs((((f % 1) + 1) % 1) * 2 - 1)
  return h * zab * Math.min(1, u * 3.4, (1 - u) * 1.9) * (0.86 + 0.14 * Math.sin(Math.floor(f) * 2.1))
}
/** pas od rolki do miejsca s1, z harmonijką o wysokości h */
const pas = (d: Drukarka, szer: number, s1: number, posuw: number, h = 0) => {
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.tasmy[1].ustaw(-DROGA - 2, Math.min(FALDY, s1), (s) => tor(s, 1), ET_X, posuw, 'puste', szer)
  const f = harm(h)
  d.tasmy[2].ustaw(FALDY, Math.max(FALDY, s1), h > 0.004 ? (s) => { const [z, y] = tor(s, 1); return [z, y + f(s)] } : (s) => tor(s, 1), ET_X, posuw, 'puste', szer)
  d.rolka.rotation.x = posuw / ROLKA.r
}

// ───────────────────────── boczna rama ─────────────────────────

const RAMA = new WeakMap<Drukarka, THREE.Object3D[]>()
/** chowa ramę z łożyskiem i słupek po stronie drzwi, żeby z boku było widać wałek i etykietę */
const bezRamy = (d: Drukarka) => {
  let r = RAMA.get(d)
  if (!r) {
    r = d.mech.children.filter((m) => {
      if (!(m instanceof THREE.Mesh)) return false
      m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!
      return b.min.x > 10.95 + d.W && b.max.x < 12.1 + d.W && b.max.z > 18
    })
    RAMA.set(d, r)
    const s = r
    d.poZeruj.push(() => s.forEach((m) => (m.visible = true)))
  }
  r.forEach((m) => (m.visible = false))
}

// ───────────────────────── nakładki ─────────────────────────

/** strzałka obiegająca czoło wałka; obr = kąt w radianach, kol = kolor, x = przekreślenie 0..1 */
const Obieg: React.FC<{ c: Kadr; p: V3; obr: number; kol: string; kryc: number; x?: number }> = ({ c, p: P, obr, kol, kryc, x = 0 }) => {
  if (kryc <= 0.01) return null
  const [cx, cy] = naEkran(c, P)
  const R = Math.abs(naEkran(c, [P[0], P[1] + 1.55, P[2]])[1] - cy)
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

/** mechanizm bez obudowy, przed ciemną ścianką */
const mechanizm = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W, LED, GUZ } = H
  const S = (n: number) => B.S(n)
  const F = H.z421 ? 1.12 : 1
  const SZ = SZER_W[H.w]
  const SRX = ET_X + SZ / 2
  /** czoło wałka po stronie dźwigni (sześciokątna końcówka) */
  const CZOLO: V3 = [10.6 + W, 16.0, 19.35]
  const WX = (-2 + 10.4 + W) / 2
  const dobrze: St[] = ['g', null, null, null, null]
  const zle: St[] = ['r', null, null, null, null]

  // ═════ 1. Jazda na pasie w stronę głowicy; zacięcie zatrzymuje wszystko ═════
  const STOP = T(1, 'nie') + 0.06
  const KON1 = T(1, 'albo') - 0.06 // pod głowicą, przez szparę przy wałku na zewnątrz
  const V1 = 16
  const p1 = (t: number) => V1 * (Math.min(t, STOP) + 0.05 * (1 - Math.exp(-Math.max(0, t - STOP) / 0.05)))
  // kamera jedzie tuż nad pasem i hamuje razem z nim: do chwili STOP równo, potem tylko się kołysze
  const kam1 = (t: number): Kadr => {
    const jazda = Math.min(t, STOP) / STOP
    const po = k(t, STOP, KON1 + 0.2, OUT) // po zacięciu kamera odskakuje w górę i w bok, patrzy z góry na fałdy
    const zz = lerp(-0.4, 0.9, jazda) - 2 * po
    const hop = 0.24 * drga(t, STOP, 5, 7)
    const nad = lerp(0.9, 1.8, k(jazda, 0, 0.75, IO)) + 0.07 * Math.sin(t * 2.6) + 1.2 * po
    const cx = SRX + SZ * (0.3 + 0.25 * po) + 0.8 * po + 0.6 * Math.sin(t * 1.9 + 0.4) * (1 - jazda)
    return {
      poz: [cx, yToru(zz) + nad + 0.4 * hop, zz - hop],
      cel: lerp3([SRX - 0.1 * SZ, yToru(zz + 6) + 0.4 + hop, zz + 6], [SRX + 0.4, 13.9, 4.2], po),
      fov: 50,
      blisko: 0.12,
    }
  }
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      mechanizm(d)
      d.napinacz.visible = false // tędy jedzie kamera
      const h = 1.3 * k(t, STOP - 0.06, STOP + 0.36, OUT) + 0.14 * drga(t, STOP + 0.2, 6, 5)
      pas(d, SZ, -1.8, p1(t), h)
      d.walek.rotation.x = p1(t) / 0.75
      d.swiatlo(1, 1)
      return { kadr: kam1(t), ust: jasno({ podloga: false, klucz: [30, 30, -20], cienR: 14, cienCel: [SRX, 14, 5], niebo: 1.7, otoczenie: 0.75 }) }
    },
  })
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('uderzenie', STOP, 1)
  B.dz('marszcz', STOP + 0.14, 1)

  const fid = T(2, 'wysuwu')
  const ZALEW = T(1, 'paper') - 0.12
  const W1 = ZALEW + 0.3
  const W2 = W1 + 1.14 // słowo w pełni widoczne co najmniej 0,9 s
  const E: V3 = [EKR.x, EKR.y, EKR_Z]
  const K1b: Kl[] = [
    { t: KON1 - 0.1, az: 18, el: 5, d: 56, cel: [SRX, 17.4, 20], fov: 28 },
    { t: KON1 + 0.5, az: -10, el: 4, d: 31, cel: [E[0] + 0.4, E[1] - 1.2, E[2]], fov: 28 },
    { t: ZALEW - 0.06, az: -7, el: 4, d: 32, cel: [E[0] + 0.4, E[1] - 1.2, E[2]], fov: 28 },
    { t: ZALEW + 0.34, az: 7, el: 5, d: 104 * F, cel: [W / 2, 22.5, 2], fov: 28 },
    { t: W2 + 0.2, az: 12, el: 5, d: 101 * F, cel: [W / 2, 22.5, 2], fov: 28 },
  ]
  const s1w = haslo({ tx: 'PAPER JAM', ref: lot((W1 + W2) / 2, K1b, { dryf: 0 }), szer: 0.84, maxH: 13.5 })
  const p1b = (cz: boolean): Poza => (d, t) => {
    const c = lot(t, K1b)
    panel(d, zle)
    d.pokaz(ALERT)
    d.etykiety({ posuw: 10.6, wystaje: -0.4, druk: 'puste' })
    if (cz) s1w(d, c, oknoSlowa(t, W1, W2), '#FFFFFF', { dy: -0.7 * (1 - k(t, W1, W1 + 0.26, OUT)) })
    return { kadr: c, ust: cz ? czerwono(cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: KON1, krag: { p: [SRX + 0.4, 14.2, 4.2], dl: 0.4 }, poza: p1b(false) })
  B.ujecie({ od: ZALEW, krag: { p: H.EKR, dl: 0.34 }, poza: p1b(true) })
  B.dz('szum', KON1 + 0.16, 0.5)
  B.dz('lampka', ZALEW + 0.02, 0.8)
  B.dz('uderzenie', W1 + 0.06, 0.9)

  // ═════ 2. FEED i jedna pusta etykieta: tak ma być ═════
  const wys = T(2, 'wysunąć')
  const pus = T(2, 'pustą')
  const s3 = S(3)
  const G = GUZ(1)
  const K2: Kl[] = [
    { t: W2, az: -16, el: 7, d: 34, cel: [G[0] + 0.6, G[1] + 1.6, G[2]], fov: 28 },
    { t: fid, az: -5, el: 6, d: 26, cel: [G[0] + 0.6, G[1] + 1.2, G[2]], fov: 28 },
    { t: wys - 0.1, az: 14, el: 12, d: 42 * F, cel: [SRX - 1, 17, 21], fov: 28 },
    { t: pus + 0.3, az: 29, el: 20, d: 34 * F, cel: [SRX + 0.6, 15.8, 23.4], fov: 28 },
    { t: s3 + 0.3, az: 44, el: 16, d: 33 * F, cel: [SRX + 1, 16, 22.4], fov: 28 },
  ]
  const p2: Poza = (d, t) => {
    const c = lot(t, K2)
    panel(d, dobrze)
    d.wcisnij(1, wcis(t, fid))
    const p = wysun(t, wys - 0.1, pus + 0.32, SKOK)
    d.etykiety({ posuw: 10.45 + p, wystaje: -0.2 + p, druk: 'puste', ugiecie: 0.8 })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: W2, krag: { p: G, dl: 0.42 }, poza: p2 })
  B.R.push({ i: 1, od: W2 + 0.26, doo: fid + 0.3, poza: p2 })
  B.podpis('FEED', G, W2 + 0.26, wys - 0.3, 420, -150, { poza: p2 })
  B.napis('jedna pusta etykieta', T(2, 'jedną') - 0.06, s3 - 0.06, { x: 1180, y: 110 })
  B.dz('szum', W2 + 0.16, 0.4)
  B.dz('guziki', fid, 1)
  B.dz('druk', wys - 0.1, 0.5, { dl: pus + 0.32 - wys + 0.1 })
  B.dz('klik', pus + 0.34, 0.4)

  // ═════ 3–6. Jedno ujęcie: wałek kręci się w miejscu, pokrywa i głowica w górę, odwijanie, czyszczenie ═════
  const sto = T(3, 'stoi')
  const blo = T(3, 'blokuje')
  const s4 = S(4)
  const pok = T(4, 'pokrywę')
  const pod = T(4, 'podnieś')
  const glo = T(4, 'głowicę')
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
  const OTW = pod + 0.16
  const K3: Kl[] = [
    { t: s3 - 0.1, az: 74, el: 16, d: 30, cel: [7 + W, 15.6, 15], fov: 28 },
    { t: sto, az: 80, el: 12, d: 40, cel: [5 + 0.7 * W, 15.4, 9.5], fov: 28 },
    { t: blo, az: 92, el: 8, d: 42, cel: [5 + 0.7 * W, 15, 8], fov: 28 },
    { t: s4 - 0.05, az: 86, el: 11, d: 38, cel: [5.5 + 0.7 * W, 15.4, 9], fov: 28 },
    { t: pok + 0.2, az: 40, el: 11, d: 92 * F, cel: [2.4 + W / 2, 19, 4], fov: 28 },
    { t: glo, az: 50, el: 10, d: 46 * F, cel: [4 + W / 2, 18, 12], fov: 28 },
    { t: gor + 0.1, az: 42, el: 12, d: 32 * F, cel: [SRX + 1, 17.4, 17.5], fov: 28 },
    { t: owi, az: 36, el: 16, d: 20, cel: [SRX + 0.5, 16.6, 19.6], fov: 28 },
    { t: odw - 0.1, az: 32, el: 17, d: 19, cel: [SRX + 0.4, 16.6, 19.8], fov: 28 },
    { t: noz, az: 40, el: 16, d: 26, cel: [SRX + 0.8, 17, 21], fov: 28 },
    { t: KODW + 0.2, az: 34, el: 21, d: 25, cel: [WX, 16.6, 20], fov: 28 },
    { t: pat + 0.3, az: 28, el: 24, d: 23, cel: [WX, 16.4, 19.6], fov: 28 },
    { t: obr, az: 22, el: 23, d: 22, cel: [WX + 0.4, 16.4, 19.6], fov: 28 },
    { t: s7 - 0.1, az: 26, el: 23, d: 23, cel: [WX + 0.5, 16.5, 19.6], fov: 28 },
  ]
  const obieg3 = (t: number) => 7.5 * (Math.min(t, s4 - 0.1) - s3 + 0.1)
  /** ile radianów jeszcze na wałku: trzy pociągnięcia palcami */
  const naw = (t: number) => ZWOJE * (1 - 0.3 * k(t, odw, odw + 0.5, IO) - 0.34 * k(t, pal - 0.1, pal + 0.55, IO) - 0.36 * k(t, noz - 0.15, KODW - 0.06, IO))
  /** pas po odwinięciu cofa się na rolkę (koniec przy s = COF), a w scenie 7 wraca tą samą drogą */
  const COF = -25
  const PCOF = 9.4 + COF + 1.9
  const p3: Poza = (d, t) => {
    const c = lot(t, KK, { dryf: 0.5 })
    const we = k(t, s4 - 0.1, pok + 0.02, (v) => v) // obudowa wraca, żeby można ją było otworzyć
    odlec(d, 1 - we)
    d.czesci.sciana.visible = true
    const otw = t >= pok // rama, napinacz i nawinięta etykieta podmieniają się, gdy obudowa jest zamknięta, więc nic nie wskakuje na oczach widza
    if (!otw) {
      bezRamy(d)
      d.napinacz.visible = false // przekrój: widać pas i harmonijkę pod blaszką napinacza
    }
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(k(t, pok + 0.04, pod + 0.3, IOQ))
    otwarta(d, k(t, OTW, glo + 0.16, IO))
    const cofa = k(t, KODW - 0.5, KODW + 0.2, IO) // po odwinięciu pas wraca z wałka na rolkę
    if (!otw) {
      // wałek kręci się pod stojącą etykietą, harmonijka ledwo drży
      pas(d, SZ, -1.9, 9.4 + 0.05 * Math.sin(obieg3(t) * 2), 1.15 + 0.05 * Math.sin(obieg3(t)))
      d.walek.rotation.x = obieg3(t)
    } else {
      pas(d, SZ, lerp(-1.9, COF, cofa), lerp(9.4, PCOF, cofa), 1.15 * (1 - k(cofa, 0, 0.6)))
      nawinieta(d, naw(t), 46 * k(t, KODW, KODW + 0.5, IN), SZ)
    }
    if (t > KODW - 0.5) {
      const a = kle + 0.5
      if (t > a - 0.32) {
        d.walek.rotation.x += 1.2 * Math.max(0, t - obr) // dalej wałek obraca ręka
        czyscWalek(d, t, a, s7 - 0.5)
      } else d.brudnyWalek(-99)
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: we > 0.5, klucz: lerp3(LEWE, [18, 46, 38], k(t, s4, pok)) }) }
  }
  B.ujecie({ od: s3 - 0.1, doo: s7 + 0.02, krag: { p: [SRX, 16.9, 21.4], dl: 0.42 }, poza: p3 })
  B.N.push({ od: s3 + 0.16, doo: s4 - 0.1, poza: p3, el: (t, c) => <Obieg c={c} p={CZOLO} obr={-obieg3(t)} kol={ZIEL} kryc={k(t, s3 + 0.16, s3 + 0.4) * (1 - k(t, s4 - 0.26, s4 - 0.1))} /> })
  B.podpis('wałek się kręci', [CZOLO[0], 15.0, 18.8], T(3, 'wałek') + 0.1, T(3, 'etykieta') + 0.35, -250, 190, { poza: p3 })
  B.podpis('etykieta stoi', [SRX + SZ / 2, 15.8, -0.6], T(3, 'etykieta') + 0.1, T(3, 'coś') - 0.2, 60, -260, { poza: p3 })
  B.podpis('tu się zacięła', (t) => [SRX + SZ / 2, 14.3 + 0.1 * Math.sin(t), 3.8], T(3, 'coś') + 0.02, s4 - 0.28, 100, -300, { poza: p3, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('szum', s3 + 0.06, 0.45)
  B.dz('druk', s3 + 0.1, 0.35, { dl: s4 - s3 - 0.3 })
  B.dz('marszcz', T(3, 'coś'), 0.7)
  B.dz('uderzenie', pok, 0.7)
  B.dz('pokrywa', pok + 0.2, 0.6)
  B.dz('dzwignia', OTW + 0.2, 0.9)
  B.dz('syk', gor - 0.2, 0.5)
  B.podpis('uwaga, gorąca', (t) => [SRX + SZ / 2 + 1.5, 18.2 + 1.4 * k(t, OTW, glo + 0.16, IO), 19.6], T(4, 'uważaj') - 0.04, s5 - 0.34, 290, -120, { poza: p3, tlo: ZOLTE })
  B.napis('etykieta owinięta na wałku', owi - 0.06, odw - 0.14)
  B.napis('palcami, bez noży', pal - 0.06, s6 + 0.1)
  for (const a of [odw + 0.2, pal + 0.16, noz + 0.1]) B.dz('oderwij', a, 0.55)
  B.dz('wysun', KODW + 0.1, 0.6)
  B.napis('alkohol izopropylowy', alk - 0.1, obr + 0.5)
  B.napis('obracaj wałek ręką', T(6, 'wałek') - 0.06, s7 + 0.02)
  for (let i = 0; kle + 0.6 + i * 0.5 < s7 - 0.5; i++) B.dz('nasun', kle + 0.6 + i * 0.5, 0.35)

  // ═════ 7–8. Etykiety od nowa i ta sama jazda, tym razem do końca ═════
  const zal = T(7, 'etykiety')
  const rol = T(7, 'rolki')
  const czu = T(7, 'czujnik')
  const pgl = T(7, 'głowicą')
  const wal = T(7, 'wałek')
  const zam = T(7, 'zamknij')
  const ZAB = T(7, 'głowicę') + 0.3
  const fi2 = T(7, 'wysuwu')
  const s8 = S(8)
  const wyc = T(8, 'wychodzi')
  const got = T(8, 'gotowe')
  /** czoło pasa na torze (cm): od rolki przez czujnik i pod głowicą na wałek */
  const ZC: [number, number][] = [[zal + 0.1, COF], [rol + 0.3, -17], [czu + 0.06, S_CZUJ + 0.5], [pgl + 0.16, -5.6], [wal + 0.02, -1.85], [zam - 0.1, 0.5]]
  const czolo0 = (t: number) => {
    if (t <= ZC[0][0]) return ZC[0][1]
    for (let i = 0; i < ZC.length - 1; i++) if (t < ZC[i + 1][0]) return lerp(ZC[i][1], ZC[i + 1][1], (t - ZC[i][0]) / (ZC[i + 1][0] - ZC[i][0]))
    return ZC[ZC.length - 1][1]
  }
  const czolo = (t: number) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, i) => s + czolo0(t + i * 0.035), 0) / 7
  /** posuw wzoru etykiet zgodny z chwilą, w której pas cofnął się na rolkę */
  const OFF = PCOF - COF - DROGA
  const K7: Kl[] = [
    { t: zal + 0.3, az: 60, el: 16, d: 46 * F, cel: [4 + 0.6 * W, 16, 7], fov: 28 },
    { t: rol, az: 90, el: 9, d: 42, cel: [5 + 0.7 * W, 15.4, 6], fov: 28 },
    { t: czu + 0.1, az: 88, el: 9, d: 40, cel: [5 + 0.7 * W, 15.2, 8], fov: 28 },
    { t: pgl, az: 70, el: 12, d: 36, cel: [5 + 0.6 * W, 16, 13], fov: 28 },
    { t: wal, az: 38, el: 14, d: 28, cel: [SRX + 1, 16.6, 19.5], fov: 28 },
    { t: zam - 0.04, az: 40, el: 13, d: 30, cel: [SRX + 1, 17, 18.5], fov: 28 },
    { t: ZAB, az: 40, el: 11, d: 42 * F, cel: [SRX + 1, 18.5, 16], fov: 28 },
    { t: fi2 - 0.1, az: -4, el: 7, d: 46, cel: [-4.6, 18.6, 22], fov: 28 },
    { t: s8 + 0.1, az: 8, el: 12, d: 44 * F, cel: [SRX - 1, 17, 22], fov: 28 },
    { t: wyc + 0.2, az: 30, el: 16, d: 32 * F, cel: [SRX + 1, 15.5, 25], fov: 28 },
  ]
  /** scena 3–8 to jedna droga kamery: od boku wałka, przez otwarcie i czyszczenie, po nawlekanie i wydruk */
  const KK = [...K3, ...K7]
  const RUSZ = fi2 + 0.16
  const p7: Poza = (d, t) => {
    const c = lot(t, KK, { dryf: 0.5 })
    panel(d, dobrze)
    const otw = 1 - k(t, ZAB + 0.06, ZAB + 0.56, IOQ)
    d.otworz(otw)
    d.napinacz.visible = t > ZAB + 0.6 // ten sam przekrój co w scenie 3; napinacz wraca pod zamkniętą pokrywą
    if (t < zam) otwarta(d, 1)
    else zamknij(d, t, zam - 0.02, ZAB)
    d.wcisnij(1, wcis(t, fi2))
    const p = t < RUSZ ? 0 : wysun(t, RUSZ, got - 0.1, 17)
    const cz = czolo(t)
    d.etykiety({ posuw: cz + DROGA + OFF + p, wystaje: cz + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    d.swiatlo(t > czu - 0.1 && t < pgl ? 1 : 0, 1)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: t > ZAB, klucz: lerp3(PR, LEWE, k(t, rol, czu) * (1 - k(t, wal, zam))) }) }
  }
  B.ujecie({ od: s7, poza: p7 }) // ta sama kamera i ten sam stan co na końcu sceny 6, więc cięcia nie widać
  B.podpis('czujnik', [10.3 + W, 13.6, 7.2], czu - 0.3, pgl - 0.3, 120, -330, { poza: p7 })
  B.podpis('głowica', [SRX + SZ / 2 + 1, 18.6, 17], pgl - 0.06, wal - 0.12, -330, -60, { poza: p7 })
  B.podpis('wałek', [SRX + SZ / 2 + 1, 15.3, 19.6], wal + 0.1, zam - 0.08, -270, 150, { poza: p7 })
  B.R.push({ i: 1, od: fi2 - 0.3, doo: fi2 + 0.28, poza: p7 })
  B.podpis('FEED', G, fi2 - 0.3, s8 - 0.08, 360, -130, { poza: p7 })
  B.dz('szum', s7 + 0.06, 0.45)
  B.dz('druk', rol - 0.2, 0.35, { dl: zam - rol })
  B.dz('klik', czu, 0.6)
  B.dz('szum', zam - 0.1, 0.45)
  B.dz('dzwignia', ZAB, 1)
  B.dz('pokrywa', ZAB + 0.4, 0.6)
  B.dz('guziki', fi2, 1)
  B.dz('druk', RUSZ, 0.45, { dl: got - 0.2 - RUSZ })
  B.napis('wychodzi równo', wyc - 0.06, got - 0.4, { x: 1240, y: 90 })

  const s9 = S(9)
  const ZG = got - 0.34
  const W8 = ZG + 0.3
  const A9 = W8 + 1.14
  const K8: Kl[] = [
    ...KK.slice(-1),
    { t: ZG - 0.06, az: 24, el: 13, d: 48 * F, cel: [SRX, 16.6, 20], fov: 28 },
    { t: ZG + 0.34, az: 12, el: 5, d: 102 * F, cel: [W / 2, 22.5, 2], fov: 28 },
    { t: s9 + 0.8, az: 6, el: 5, d: 99 * F, cel: [W / 2, 22.5, 2], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(W8 + 0.5, K8, { dryf: 0 }), szer: 0.8, maxH: 13.5 })
  const p8 = (zi: boolean): Poza => (d, t) => {
    const c = lot(t, K8, { dryf: 0.5 })
    panel(d, dobrze)
    const p = wysun(t, RUSZ, got - 0.1, 17)
    d.etykiety({ posuw: 0.5 + DROGA + OFF + p, wystaje: 0.5 + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    if (zi) s8w(d, c, oknoSlowa(t, W8, A9), '#FFFFFF', { dy: -0.7 * (1 - k(t, W8, W8 + 0.26, OUT)) })
    return { kadr: c, ust: zi ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: wyc + 0.2, poza: p8(false) })
  B.ujecie({ od: ZG, krag: { p: LED(0), dl: 0.34 }, poza: p8(true) })
  B.dz('lampka', ZG, 0.9)
  B.dz('uderzenie', W8 + 0.06, 0.9)

  // ═════ 9. Wałek stoi: napęd ═════
  const sil = T(9, 'silnik')
  const kol = T(9, 'koła')
  const ele = T(9, 'elektronika')
  const zgl = T(9, 'zgłoś')
  const K9: Kl[] = [
    { t: A9, az: 76, el: 6, d: 22, cel: [8 + W, 16.4, 16.4], fov: 28 },
    { t: T(9, 'kręci'), az: 82, el: 5, d: 16, cel: [9 + W, 16.2, 17.6], fov: 28 },
    { t: sil - 0.1, az: 78, el: 5, d: 21, cel: [8.4 + W, 16.4, 17], fov: 28 },
    { t: zgl + 0.4, az: 72, el: 6, d: 23, cel: [8.2 + W, 16.4, 17], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    mechanizm(d)
    bezRamy(d)
    d.rolka.visible = d.wieszak.visible = false
    pas(d, SZ, 1.2, 9.4)
    const c = wBok(lot(t, K9), -0.27 * k(t, T(9, 'kręci') + 0.2, sil - 0.06, IOQ))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  B.ujecie({ od: A9, krag: { p: [SRX, 16.9, 21.4], dl: 0.42 }, poza: p9 })
  // strzałka próbuje ruszyć i cofa się
  const proba = (t: number) => -0.16 * Math.abs(Math.sin((t - A9) * 7)) * (1 - k(t, sil - 0.2, sil))
  B.N.push({ od: A9 + 0.2, doo: zgl, poza: p9, el: (t, c) => <Obieg c={c} p={CZOLO} obr={proba(t)} kol="#8B979F" kryc={k(t, A9 + 0.2, A9 + 0.4) * (1 - k(t, zgl - 0.14, zgl))} x={k(t, T(9, 'nie') - 0.06, T(9, 'nie') + 0.14, OUT)} /> })
  B.podpis('wałek stoi', CZOLO, A9 + 0.26, sil - 0.34, -330, 300, { poza: p9 })
  B.N.push({ od: sil - 0.16, doo: zgl, poza: p9, el: (t) => <Naped t={t} od={sil - 0.16} sil={sil} kol={kol} ele={ele} doo={zgl} /> })
  B.dz('uderzenie', T(9, 'nie'), 0.7)
  for (const a of [sil, kol, ele]) B.dz('dotyk', a, 0.9)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: CZOLO })
  return q
}

export const Zt411NiePodajeEtykiet = utworzFilm('ZT411', film)
export const Zt421NiePodajeEtykiet = utworzFilm('ZT421', film)
