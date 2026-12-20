import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from './Docisk'
import type { StanEkranu } from './ekrany'
import { CZERW, IOQ, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { DROGA, ET_X, ROLKA, SKOK, SZER, S_CZUJ, WALEK, ZIELONY, tor, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { CZ, ZIEL, ZOLTE, cien, czyscWalek, haslo, odlec, oknoSlowa, otwarta, panel, rolkaPrecz, scenaKoncowa, utworzFilm, wBok, wcis, zalane, zamknij, type Budowa, type Koniec, type St } from './Zestaw'

// „Paper Jam” (ZT231) i „nie podaje etykiet” (ZT111): etykieta utknęła przy wałku.
// Motyw: taśmociąg. Kamera jedzie na pasie etykiet; zacięcie zatrzymuje naraz pas, kamerę i muzykę.
// Po odwinięciu i wyczyszczeniu ta sama jazda udaje się do końca, razem z czołem nowej rolki.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Paper Jam', l: ['Media jammed.', 'Check the media.'], kol: 'r' }
const SRX = ET_X + SZER / 2
/** czoło wałka po stronie dźwigni */
const CZOLO: V3 = [10.2, WALEK[1], WALEK[2]]

// ───────────────────────── etykieta nawinięta na wałek ─────────────────────────

const R0 = 0.79
const SKOK_ZW = 0.055
const P4 = SKOK_ZW / (4 * Math.PI)
const dlZw = (a: number) => R0 * a + P4 * a * a
const katZw = (s: number) => (-R0 + Math.sqrt(R0 * R0 + 4 * P4 * s)) / (2 * P4)
/** kąt, pod którym luźny koniec schodzi z wałka: w górę i do przodu */
const SCHODZI = -0.5
const ZWOJE = 5 * Math.PI
const LUZ = 1.5
const DL = dlZw(ZWOJE) + LUZ
/** etykieta na wałku: w = ile radianów jeszcze owija wałek, precz = o ile cm odjechała po odwinięciu */
export const nawinieta = (d: Drukarka, w: number, precz = 0) => {
  const obr = SCHODZI + ZWOJE - w // obrót wałka razem z początkiem etykiety
  const L = dlZw(w)
  const r1 = R0 + 2 * P4 * w
  const [cz, cy] = [WALEK[2] + r1 * Math.sin(SCHODZI), WALEK[1] + r1 * Math.cos(SCHODZI)]
  const pkt = (s: number): [number, number] => {
    if (s < L) {
      const a = katZw(Math.max(-0.5, s))
      const kat = SCHODZI - w + a
      const r = R0 + 2 * P4 * a
      return [WALEK[2] + r * Math.sin(kat), WALEK[1] + r * Math.cos(kat)]
    }
    const u = s - L + precz
    return [cz + u * Math.cos(SCHODZI), cy - u * Math.sin(SCHODZI) - 0.018 * u * u]
  }
  d.walek.rotation.x = obr
  if (precz < 40) d.tasmy[0].ustaw(0, DL, pkt, ET_X, 2.2, 'druk')
}

/** od tego miejsca pas ma gęstą siatkę, żeby harmonijka miała ostre fałdy */
const FALDY = -9
/** pas od rolki do miejsca s1, z harmonijką o wysokości h przed głowicą */
export const pas = (d: Drukarka, s1: number, posuw: number, h = 0, gora: 'puste' | 'kod' = 'puste') => {
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.tasmy[1].ustaw(-DROGA - 2, Math.min(FALDY, s1), (s) => tor(s, 1), ET_X, posuw, gora)
  d.tasmy[2].ustaw(FALDY, Math.max(FALDY, s1), (s) => tor(s, 1), ET_X, posuw, gora, h > 0.004 ? { fala: harm(h) } : {})
  d.rolka.rotation.x = posuw / ROLKA.r
}
/** harmonijka: fałdy na odcinku tuż przed głowicą, pod stropem toru */
const harm = (h: number) => (x: number, s: number) => {
  const u = (s + 8.2) / 5.4
  if (u <= 0 || u >= 1) return 0
  const f = s * 1.3 + 0.16 * Math.sin(x * 4 + s)
  const zab = 1 - Math.abs((((f % 1) + 1) % 1) * 2 - 1)
  return h * zab * Math.min(1, u * 3.4, (1 - u) * 1.9) * (0.8 + 0.2 * Math.sin(x * 6 + Math.floor(f) * 2.1))
}

// ───────────────────────── boczna rama ─────────────────────────

const RAMA = new WeakMap<Drukarka, THREE.Object3D[]>()
/** chowa boczną ramę z łożyskiem, żeby z boku było widać wałek i etykietę */
export const bezRamy = (d: Drukarka) => {
  let r = RAMA.get(d)
  if (!r) {
    r = d.mech.children.filter((m) => {
      if (!(m instanceof THREE.Mesh)) return false
      m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!
      return b.min.x > 9.05 && b.max.x < 9.7 && b.max.z > 18 && b.min.y < 3
    })
    RAMA.set(d, r)
    const s = r
    d.poZeruj.push(() => s.forEach((m) => (m.visible = true)))
  }
  r.forEach((m) => (m.visible = false))
}

// ───────────────────────── nakładki ─────────────────────────

/** strzałka obiegająca czoło wałka; obr = kąt w radianach, kol = kolor, x = przekreślenie 0..1 */
const Obieg: React.FC<{ c: Kadr; obr: number; kol: string; kryc: number; x?: number }> = ({ c, obr, kol, kryc, x = 0 }) => {
  if (kryc <= 0.01) return null
  const [cx, cy] = naEkran(c, CZOLO)
  const R = Math.abs(naEkran(c, [CZOLO[0], CZOLO[1] + 1.55, CZOLO[2]])[1] - cy)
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
  const z = H.z111
  const S = (n: number) => B.S(n)
  const { LED, GUZ } = H
  const dobrze: St[] = ['g', null, null, null, null]
  const zle: St[] = z ? dobrze : ['r', null, null, null, null]

  // ═════ 1. Jazda na pasie pod głowicę; zacięcie zatrzymuje wszystko ═════
  const STOP = T(1, 'nie') + 0.06
  const KON1 = z ? STOP + 0.5 : T(1, 'albo') - 0.06 // przez szparę przy wałku na zewnątrz
  const V1 = 16
  const p1 = (t: number) => V1 * (Math.min(t, STOP) + 0.05 * (1 - Math.exp(-Math.max(0, t - STOP) / 0.05)))
  // kamera jedzie tuż nad pasem i hamuje razem z nim: do chwili STOP równo, potem tylko się kołysze
  const wys1 = (zz: number) => 9.42 + 0.2206 * Math.max(0, zz - 3.3)
  const kam1 = (t: number): Kadr => {
    const jazda = Math.min(t, STOP) / STOP
    const zz = lerp(8.5, 9.7, jazda) + 0.35 * k(t, STOP, KON1 + 0.5, OUT)
    const hop = 0.26 * drga(t, STOP, 5, 7)
    const nad = lerp(0.42, 1.15, k(jazda, 0, 0.75, IO)) + 0.07 * Math.sin(t * 2.6) + 0.14 * k(t, STOP, STOP + 0.4, OUT)
    const cx = 1.9 + 1.5 * Math.sin(t * 1.9 + 0.4) * (1 - 0.85 * jazda)
    return {
      poz: [cx, wys1(zz) + nad + 0.4 * hop, zz - hop],
      cel: [1.9, wys1(zz + 6) + lerp(0.15, 0.7, jazda) + hop, zz + 6],
      fov: 50,
      blisko: 0.12,
    }
  }
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      mechanizm(d)
      d.napinacz.visible = false // tędy jedzie kamera
      const h = 1.45 * k(t, STOP - 0.06, STOP + 0.36, OUT) + 0.16 * drga(t, STOP + 0.2, 6, 5)
      pas(d, -1.8, p1(t), h, 'kod')
      d.walek.rotation.x = p1(t) / 0.75
      d.swiatlo(ZIELONY, 1, 1)
      return { kadr: kam1(t), ust: jasno({ podloga: false, klucz: [30, 30, -20], cienR: 14, cienCel: [2, 11, 8], niebo: 1.7, otoczenie: 0.75 }) }
    },
  })
  B.dz('druk', 0, 0.5, { dl: STOP })
  B.dz('uderzenie', STOP, 1)
  B.dz('marszcz', STOP + 0.14, 1)

  const fid = T(2, 'wysuwu')
  const ZALEW = z ? 0 : T(1, 'paper') - 0.12
  const W1 = z ? KON1 + 0.34 : ZALEW + 0.27
  const W2 = W1 + 1.17 // słowo w pełni widoczne co najmniej 0,9 s
  const K1b: Kl[] = z
    ? [
        { t: KON1 - 0.1, az: 24, el: 5, d: 88, cel: [0, 21, 2], fov: 28 },
        { t: W1, az: 15, el: 5, d: 101, cel: [0, 22.4, 0], fov: 28 },
        { t: W2 + 0.2, az: 9, el: 5, d: 99, cel: [0, 22.4, 0], fov: 28 },
      ]
    : [
        { t: KON1 - 0.1, az: 16, el: 5, d: 60, cel: [-4, 17, 18], fov: 28 },
        { t: KON1 + 0.42, az: -10, el: 4, d: 31, cel: [-8.2, 19.6, 21], fov: 28 },
        { t: ZALEW - 0.06, az: -7, el: 4, d: 32, cel: [-8.2, 19.8, 21], fov: 28 },
        { t: ZALEW + 0.34, az: 7, el: 5, d: 101, cel: [0, 22.4, 0], fov: 28 },
        { t: W2 + 0.2, az: 13, el: 5, d: 98, cel: [0, 22.4, 0], fov: 28 },
      ]
  const s1w = haslo({ tx: z ? 'STOI' : 'PAPER JAM', ref: lot((W1 + W2) / 2, K1b, { dryf: 0 }), szer: z ? 0.6 : 0.84, maxH: 13.5 })
  const p1b = (cz: boolean): Poza => (d, t) => {
    const c = lot(t, K1b)
    panel(d, zle)
    d.pokaz(ALERT)
    d.etykiety({ posuw: 10.6, wystaje: -0.4, druk: 'puste' })
    if (z || cz) s1w(d, c, oknoSlowa(t, W1, W2), z ? CZERW : '#FFFFFF', { dy: -0.7 * (1 - k(t, W1, W1 + 0.26, OUT)) })
    return { kadr: c, ust: cz ? czerwono(cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: KON1, krag: { p: [2, 12.25, 18.6], dl: 0.4 }, poza: p1b(false) })
  if (!z) B.ujecie({ od: ZALEW, krag: { p: H.EKR, dl: 0.4 }, poza: p1b(true) })
  B.dz('szum', KON1 + 0.16, 0.5)
  if (!z) B.dz('lampka', KON1 + 0.4, 0.8)
  B.dz('uderzenie', W1 + 0.06, 0.9)

  // ═════ 2. FEED i jedna pusta etykieta: tak ma być ═════
  const wys = T(2, 'wysunąć')
  const pus = T(2, 'pustą')
  const s3 = S(3)
  const G = GUZ(1)
  const K2: Kl[] = [
    { t: W2, az: -16, el: 7, d: z ? 30 : 34, cel: [G[0] + 0.6, G[1] + (z ? -0.6 : 1.6), 20.6], fov: 28 },
    { t: fid, az: -5, el: 6, d: z ? 24 : 26, cel: [G[0] + 0.6, G[1] + (z ? -0.2 : 1.2), 20.6], fov: 28 },
    { t: wys - 0.1, az: 14, el: 12, d: 40, cel: [-1, 13.6, 20.6], fov: 28 },
    { t: pus + 0.3, az: 29, el: 22, d: 33, cel: [1.4, 11.6, 23.4], fov: 28 },
    { t: s3 + 0.3, az: 46, el: 17, d: 32, cel: [2, 11.8, 22.4], fov: 28 },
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
  B.podpis('FEED', G, W2 + 0.26, z ? wys - 0.75 : wys - 0.3, z ? 430 : 420, z ? -190 : -150, { poza: p2 })
  B.napis('jedna pusta etykieta', T(2, 'jedną') - 0.06, s3 - 0.06, { x: 1180, y: 110 })
  B.dz('szum', W2 + 0.16, 0.4)
  B.dz('guziki', fid, 1)
  B.dz('druk', wys - 0.1, 0.5, { dl: pus + 0.32 - wys + 0.1 })
  B.dz('klik', pus + 0.34, 0.4)

  // ═════ 3–6. Jedno ujęcie: wałek kręci się w miejscu, głowica w górę, odwijanie, czyszczenie ═════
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
    { t: s3 - 0.1, az: 78, el: 5, d: 27, cel: [6, 12.6, 14.2], fov: 28 },
    { t: sto, az: 72, el: 6, d: 22, cel: [6, 12.4, 14.4], fov: 28 },
    { t: blo, az: 66, el: 9, d: 18.5, cel: [6, 12.2, 13.2], fov: 28 },
    { t: s4 - 0.05, az: 63, el: 8, d: 21, cel: [5.4, 12.6, 13.4], fov: 28 },
    { t: pok + 0.2, az: 42, el: 11, d: 88, cel: [2.4, 17.6, 4], fov: 28 },
    { t: glo, az: 52, el: 9, d: 44, cel: [4.6, 15.8, 13], fov: 28 },
    { t: gor + 0.1, az: 44, el: 12, d: 32, cel: [3.8, 14, 15.4], fov: 28 },
    { t: owi, az: 38, el: 18, d: 19, cel: [2.8, 12.4, 17.2], fov: 28 },
    { t: odw - 0.1, az: 34, el: 20, d: 18, cel: [2.6, 12.2, 17.4], fov: 28 },
    { t: noz, az: 42, el: 19, d: 27, cel: [3, 13.4, 20.4], fov: 28 },
    { t: KODW + 0.2, az: 36, el: 27, d: 25, cel: [2.6, 12.6, 18], fov: 28 },
    { t: pat + 0.3, az: 28, el: 33, d: 22, cel: [2.4, 11.9, 17], fov: 28 },
    { t: obr, az: 22, el: 31, d: 20.5, cel: [2.8, 11.9, 17], fov: 28 },
    { t: s7 + 0.3, az: 30, el: 30, d: 22, cel: [3, 12, 17], fov: 28 },
  ]
  const obieg3 = (t: number) => 7.5 * (Math.min(t, s4 - 0.1) - s3 + 0.1)
  /** ile radianów jeszcze na wałku: trzy pociągnięcia palcami */
  const naw = (t: number) => ZWOJE * (1 - 0.3 * k(t, odw, odw + 0.5, IO) - 0.34 * k(t, pal - 0.1, pal + 0.55, IO) - 0.36 * k(t, noz - 0.15, KODW - 0.06, IO))
  const p3: Poza = (d, t) => {
    const c = lot(t, K3)
    const we = k(t, s4 - 0.1, pok + 0.02, (v) => v) // obudowa wraca, żeby można ją było otworzyć
    odlec(d, 1 - we)
    d.czesci.sciana.visible = true
    const otw = t >= pok // rama i nawinięta etykieta podmieniają się, gdy obudowa jest zamknięta, więc nic nie wskakuje na oczach widza
    if (!otw) bezRamy(d)
    rolkaPrecz(d, 1 - k(we, 0.1, 0.86, OUT)) // rolka wjeżdża od tyłu, spoza kadru
    panel(d, zle)
    d.pokaz(ALERT)
    d.otworz(k(t, pok + 0.04, pod + 0.3, IOQ))
    otwarta(d, k(t, OTW, glo + 0.16, IO))
    const cofa = k(t, KODW - 0.5, KODW + 0.2, IO) // po odwinięciu pas wraca z wałka na rolkę
    if (!otw) {
      // wałek kręci się pod stojącą etykietą, harmonijka ledwo drży; przy zamykaniu obudowy koniec pasa chowa się pod głowicę
      pas(d, lerp(1.2, -1.9, k(t, s4 - 0.1, pok - 0.1, IO)), 9.4 + 0.05 * Math.sin(obieg3(t) * 2), 1.15 + 0.05 * Math.sin(obieg3(t)))
      d.walek.rotation.x = obieg3(t)
    } else {
      pas(d, lerp(-1.9, -15, cofa), lerp(9.4, -3.7, cofa), 1.15 * (1 - k(cofa, 0, 0.6)))
      nawinieta(d, naw(t), 46 * k(t, KODW, KODW + 0.5, IN))
    }
    if (t > KODW - 0.5) {
      const a = kle + 0.5
      if (t > a - 0.32) {
        d.walek.rotation.x += 1.2 * Math.max(0, t - obr) // dalej wałek obraca ręka
        czyscWalek(d, t, a, s7 - 0.5)
      } else d.op.brudnyWalek(-99)
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: we > 0.5, klucz: lerp3(LEWE, [18, 46, 38], k(t, s4, pok)) }) }
  }
  B.ujecie({ od: s3 - 0.1, doo: s7 + 0.4, krag: { p: [2.6, 12.2, 19.4], dl: 0.42 }, poza: p3 })
  B.N.push({ od: s3 + 0.16, doo: s4 - 0.1, poza: p3, el: (t, c) => <Obieg c={c} obr={-obieg3(t)} kol={ZIEL} kryc={k(t, s3 + 0.16, s3 + 0.4) * (1 - k(t, s4 - 0.26, s4 - 0.1))} /> })
  B.podpis('wałek się kręci', [10.2, 11.0, 17.1], T(3, 'wałek') + 0.1, T(3, 'etykieta') + 0.35, -250, 190, { poza: p3 })
  B.podpis('etykieta stoi', [7, 12.5, 19.4], T(3, 'etykieta') + 0.1, T(3, 'coś') - 0.2, 60, -260, { poza: p3 })
  B.podpis('tu się zacięła', (t) => [7, 12.2 + 0.1 * Math.sin(t), 12.6], T(3, 'coś') + 0.02, s4 - 0.28, 330, -260, { poza: p3, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('szum', s3 + 0.06, 0.45)
  B.dz('druk', s3 + 0.1, 0.35, { dl: s4 - s3 - 0.3 })
  B.dz('marszcz', T(3, 'coś'), 0.7)
  B.dz('uderzenie', pok, 0.7)
  B.dz('pokrywa', pok + 0.2, 0.6)
  B.dz('dzwignia', OTW + 0.2, 0.9)
  B.dz('syk', gor - 0.2, 0.5)
  B.podpis('uwaga, gorąca', (t) => [8.4, 13.2 + 4 * k(t, OTW, glo + 0.16, IO), 17.6], T(4, 'uważaj') - 0.04, s5 - 0.34, 290, -120, { poza: p3, tlo: ZOLTE })
  B.napis('etykieta owinięta na wałku', owi - 0.06, odw - 0.14)
  B.napis('palcami, bez noży', pal - 0.06, s6 + 0.1)
  for (const a of [odw + 0.2, pal + 0.16, noz + 0.1]) B.dz('oderwij', a, 0.55)
  B.dz('wysun', KODW + 0.1, 0.6)
  B.napis('alkohol izopropylowy', alk - 0.1, obr + 0.5)
  B.napis('obracaj wałek ręką', T(6, 'wałek') - 0.06, s7 + 0.02)
  for (let i = 0; kle + 0.6 + i * 0.5 < s7 - 0.5; i++) B.dz('nasun', kle + 0.6 + i * 0.5, 0.35)

  // ═════ 7–8. Nowa rolka i ta sama jazda, tym razem do końca ═════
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
  const WJ = zal + 0.5
  /** czoło pasa na torze (cm) */
  const ZC: [number, number][] = [[rol - 0.3, -DROGA - 1], [rol + 0.24, -DROGA + 6.5], [czu + 0.06, S_CZUJ + 0.5], [pgl + 0.16, -5.6], [wal + 0.02, -1.85], [zam - 0.1, 0.5]]
  const czolo0 = (t: number) => {
    if (t <= ZC[0][0]) return ZC[0][1]
    for (let i = 0; i < ZC.length - 1; i++) if (t < ZC[i + 1][0]) return lerp(ZC[i][1], ZC[i + 1][1], (t - ZC[i][0]) / (ZC[i + 1][0] - ZC[i][0]))
    return ZC[ZC.length - 1][1]
  }
  const czolo = (t: number) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, i) => s + czolo0(t + i * 0.035), 0) / 7
  const zaCzolem = (t: number): V3 => {
    const [zz, y] = tor(czolo(t), 1)
    return [SRX, y + 0.4, zz + 0.8]
  }
  const C = (t: number, y = 0): V3 => { const p = zaCzolem(t); return [p[0], p[1] + y, p[2]] }
  const K7: Kl[] = [
    { t: s7 - 0.12, az: 64, el: 10, d: 74, cel: [2, 14.6, 0], fov: 30 },
    { t: WJ, az: 74, el: 11, d: 62, cel: [1, 13.8, -2], fov: 30 },
    { t: rol, az: 104, el: 12, d: 34, cel: C(rol), fov: 34 },
    { t: rol + 0.3, az: 116, el: 22, d: 22, cel: C(rol + 0.3), fov: 36 },
    { t: czu, az: 112, el: 24, d: 18, cel: C(czu), fov: 38 },
    { t: pgl, az: 92, el: 14, d: 21, cel: C(pgl, 1.9), fov: 38 },
    { t: wal, az: 66, el: 18, d: 20, cel: C(wal, 1), fov: 36 },
    { t: zam - 0.04, az: 54, el: 16, d: 25, cel: [3, 13.2, 17], fov: 33 },
    { t: ZAB, az: 46, el: 11, d: 38, cel: [2.6, 14.6, 15.6], fov: 30 },
    { t: fi2 - 0.1, az: -4, el: 7, d: z ? 46 : 44, cel: [-4.6, z ? 18.6 : 14.4, 20.4], fov: 28 },
    { t: s8 + 0.1, az: 8, el: 14, d: 42, cel: [-1.6, 13.4, 21], fov: 28 },
    { t: wyc + 0.2, az: 30, el: 17, d: 30, cel: [1.6, 10.4, 25], fov: 28 },
  ]
  const RUSZ = fi2 + 0.16
  const p7: Poza = (d, t) => {
    const c = lot(t, K7, { dryf: 0.5 })
    panel(d, dobrze)
    const otw = 1 - k(t, ZAB + 0.06, ZAB + 0.56, IOQ)
    d.otworz(otw)
    if (t < zam) otwarta(d, 1)
    else zamknij(d, t, zam - 0.02, ZAB)
    // nowa rolka wjeżdża z prawej na wieszak
    const wj = k(t, zal - 0.3, WJ, Easing7)
    d.wcisnij(1, wcis(t, fi2))
    const p = t < RUSZ ? 0 : wysun(t, RUSZ, got - 0.1, 17)
    const cz = czolo(t)
    d.etykiety({ posuw: cz + DROGA + p, wystaje: t < rol - 0.3 ? -99 : cz + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    d.rolka.position.x = 46 * (1 - wj)
    d.swiatlo(ZIELONY, t > czu - 0.1 && t < pgl ? 1 : 0, 1)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: t > ZAB || t < rol + 0.1, klucz: lerp3([18, 46, 38], LEWE, k(t, rol, czu)) }) }
  }
  B.ujecie({ od: s7 - 0.12, krag: { p: [8.8, 11.9, 17.1], dl: 0.44 }, poza: p7 })
  B.podpis('czujnik', [-1.6, CZ[1] + 0.3, CZ[2]], czu - 0.3, pgl - (z ? 0.5 : 0.36), -120, -300, { poza: p7 })
  B.podpis('głowica', [8.6, 16.9, 16.2], pgl - 0.06, wal - 0.12, -330, 60, { poza: p7 })
  B.podpis('wałek', [8.1, 12.2, 17.4], wal + 0.1, zam - 0.08, -270, 150, { poza: p7 })
  B.R.push({ i: 1, od: fi2 - 0.3, doo: fi2 + 0.28, poza: p7 })
  B.podpis('FEED', G, fi2 - 0.3, s8 - 0.08, z ? 300 : 360, z ? -170 : -130, { poza: p7 })
  B.dz('szum', s7 + 0.06, 0.45)
  B.dz('kaseta', WJ, 0.9)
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
  const A9 = W8 + 1.17
  const K8: Kl[] = [
    ...K7.slice(-1),
    { t: ZG - 0.06, az: 24, el: 13, d: 46, cel: [0.6, 13.4, 20], fov: 28 },
    { t: ZG + 0.34, az: 12, el: 5, d: 100, cel: [0, 22.4, 0], fov: 28 },
    { t: s9 + 0.5, az: 5, el: 5, d: 97, cel: [0, 22.4, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'GOTOWE', ref: lot(W8 + 0.5, K8, { dryf: 0 }), szer: 0.8, maxH: 13.5 })
  const p8 = (zi: boolean): Poza => (d, t) => {
    const c = lot(t, K8, { dryf: 0.5 })
    panel(d, dobrze)
    const p = wysun(t, RUSZ, got - 0.1, 17)
    d.etykiety({ posuw: 0.5 + DROGA + p, wystaje: 0.5 + Math.min(p, 13), druk: 'puste', ugiecie: 0.8 })
    if (zi) s8w(d, c, oknoSlowa(t, W8, A9), '#FFFFFF', { dy: -0.7 * (1 - k(t, W8, W8 + 0.26, OUT)) })
    return { kadr: c, ust: zi ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: wyc + 0.2, poza: p8(false) })
  B.ujecie({ od: ZG, krag: { p: LED(0), dl: 0.4 }, poza: p8(true) })
  B.dz('lampka', ZG, 0.9)
  B.dz('uderzenie', W8 + 0.06, 0.9)

  // ═════ 9. Wałek stoi: napęd ═════
  const sil = T(9, 'silnik')
  const kol = T(9, 'koła')
  const ele = T(9, 'elektronika')
  const zgl = T(9, 'zgłoś')
  const K9: Kl[] = [
    { t: A9, az: 74, el: 6, d: 20, cel: [6, 12.4, 15.6], fov: 28 },
    { t: T(9, 'kręci'), az: 80, el: 5, d: 15, cel: [7, 12, 16.4], fov: 28 },
    { t: sil - 0.1, az: 76, el: 5, d: 20, cel: [6.4, 12.4, 15.8], fov: 28 },
    { t: zgl + 0.4, az: 70, el: 6, d: 22, cel: [6.2, 12.4, 15.8], fov: 28 },
  ]
  const p9: Poza = (d, t) => {
    mechanizm(d)
    bezRamy(d)
    d.rolka.visible = d.wieszak.visible = false
    pas(d, 1.2, 9.4)
    const c = wBok(lot(t, K9), -0.27 * k(t, T(9, 'kręci') + 0.2, sil - 0.06, IOQ))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: LEWE }) }
  }
  B.ujecie({ od: A9, krag: { p: [2.6, 12.2, 19.4], dl: 0.42 }, poza: p9 })
  // strzałka próbuje ruszyć i cofa się
  const proba = (t: number) => -0.16 * Math.abs(Math.sin((t - A9) * 7)) * (1 - k(t, sil - 0.2, sil))
  B.N.push({ od: A9 + 0.2, doo: zgl, poza: p9, el: (t, c) => <Obieg c={c} obr={proba(t)} kol="#8B979F" kryc={k(t, A9 + 0.2, A9 + 0.4) * (1 - k(t, zgl - 0.14, zgl))} x={k(t, T(9, 'nie') - 0.06, T(9, 'nie') + 0.14, OUT)} /> })
  B.podpis('wałek stoi', CZOLO, A9 + 0.26, z ? T(9, 'nie') + 0.1 : sil - 0.34, z ? -230 : -330, z ? 250 : 300, { poza: p9 })
  B.N.push({ od: sil - 0.16, doo: zgl, poza: p9, el: (t) => <Naped t={t} od={sil - 0.16} sil={sil} kol={kol} ele={ele} doo={zgl} /> })
  B.dz('uderzenie', T(9, 'nie'), 0.7)
  for (const a of [sil, kol, ele]) B.dz('dotyk', a, 0.9)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: CZOLO })
  return q
}
const Easing7 = (x: number) => 1 - (1 - clamp01(x)) ** 2.4

export const Zt231NiePodajeEtykiet = utworzFilm('ZT231', film)
export const Zt111NiePodajeEtykiet = utworzFilm('ZT111', film)
