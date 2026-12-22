import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { ALERTY, klucz, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, GL_OS, WN, ZLACZA, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { M, ZIEL, ZOLTE, bl, cien, ekranPoWlaczeniu, haslo, odlec, oknoSlowa, panel, poWlaczeniu, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'

// „Head Identification Failed” na ZT610 i ZT620 (port filmu ZT411): drukarka nie rozpoznaje głowicy.
// Motyw: okazanie. Głowica wyjeżdża z drukarki, staje w pustej przestrzeni i obraca się, a pionowa linia odczytu przesuwa się po niej.
// Nieznana głowica jest za linią ciemną sylwetką; znana zachowuje swój materiał. Ta sama linia dzieli kadr, gdy trzeba coś porównać.
// ZT610 ma trzy wersje głowicy (203, 300 i 600 dpi), ZT620 dwie (203 i 300 dpi): schemat milimetra paska pokazuje tyle wierszy, ile mówi lektor.
// Nic nie mruga: głowica wraca do drukarki ruchem, części odjeżdżają i wracają; miga tylko dioda STATUS, bo tak działa drukarka.

const ALERT: StanEkranu = { e: 'alert', tyt: 'Head Identification Failed', l: ['Printhead is not a Zebra', 'Certified Product.', 'Replace the Printhead'], kol: 'r' }
const ZIMNA: StanEkranu = ALERTY.underTemp
/** potwierdzony jest sam tytuł, więc bez wymyślonego opisu (tak samo w filmie „Head Under Temp”) */
const TERMISTOR: StanEkranu = { e: 'alert', tyt: 'Head Thermistor Fault', l: [], kol: 'y' }

/**
 * Tytuł „Head Identification Failed” jest za długi na jeden wiersz ekranu (wspólny rysunek zmniejsza go do 34 px).
 * Ten sam ekran z tytułem w trzech wierszach trafia do pamięci ekranów modelu, więc pokazuje go i drukarka, i plansza.
 */
const dlugiTytul = (d: Drukarka) => {
  const pam = (d as unknown as { ekrTeks: Map<string, THREE.CanvasTexture> }).ekrTeks
  const kl = klucz(ALERT)
  if (pam.has(kl)) return
  const t = d.ekranTeks({ ...ALERT, tyt: '', l: [] } as StanEkranu)
  const c = (t.image as HTMLCanvasElement).getContext('2d')!
  c.fillStyle = '#FFFFFF'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = '780 58px InterHC, Inter, Arial, sans-serif'
  ;['Head', 'Identification', 'Failed'].forEach((x, i) => c.fillText(x, 240, 220 + i * 57))
  c.font = '600 30px InterHC, Inter, Arial, sans-serif'
  if (ALERT.e === 'alert') ALERT.l.forEach((x, i) => c.fillText(x, 240, 378 + i * 34))
  t.needsUpdate = true
  pam.set(kl, t)
}

// ───────────────────────── głowica na okazaniu ─────────────────────────

/** oś obrotu głowicy w drukarce (tylna oś, ta sama co przy otwieraniu), w świecie */
const OS = new THREE.Vector3(...M(0, GL_OS[1], GL_OS[0]))
/** środek głowicy w zamkniętej drukarce, w świecie (szerokość rośnie w ZT620 o W) */
const DOMEK = (W: number): V3 => [3.75 + W / 2, 30.3, 13.55]
const srodek = (W: number) => new THREE.Vector3(...DOMEK(W)).sub(OS)
type Stan = { poz: V3; ry?: number; rx?: number }
const kw = (s: Stan) => new THREE.Quaternion().setFromEuler(new THREE.Euler(s.rx ?? 0, s.ry ?? 0, 0, 'YXZ'))
/** ustawia samą głowicę: środek w poz (świat), obrót ry (wokół pionu) i rx (przechył); grupa głowicy siedzi w środku drukarki przesuniętym o WN */
const postaw = (d: Drukarka, s: Stan) => {
  const q = kw(s)
  d.glowica.quaternion.copy(q)
  d.glowica.position.set(...s.poz).sub(srodek(d.W).applyQuaternion(q))
  d.glowica.position.y -= WN.y
  d.glowica.position.z -= WN.z
}
/** punkt głowicy podany tak, jak leży w zamkniętej drukarce (świat), przeliczony na miejsce okazania */
const naGl = (W: number, s: Stan, p: V3): V3 => new THREE.Vector3(...p).sub(OS).sub(srodek(W)).applyQuaternion(kw(s)).add(new THREE.Vector3(...s.poz)).toArray() as V3

type Czesci = { ciemne: { m: THREE.Mesh; mat: THREE.Material | THREE.Material[] }[]; pret: THREE.Mesh[] }
const MAT = new WeakMap<Drukarka, Czesci>()
const CIEMNA = new THREE.MeshStandardMaterial({ color: '#262D33', roughness: 0.82, side: THREE.DoubleSide })
const czesciGl = (d: Drukarka): Czesci => {
  let w = MAT.get(d)
  if (w) return w
  const n: Czesci = (w = { ciemne: [], pret: [] })
  d.glowica.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return
    if (!m.material.transparent) n.ciemne.push({ m, mat: m.material })
    // pręt prowadzący taśmę pod tylną krawędzią nie należy do głowicy: bez drukarki wisiałby w powietrzu
    m.geometry.computeBoundingBox()
    const b = m.geometry.boundingBox!
    const [y, z] = [(b.min.y + b.max.y) / 2 + m.position.y, (b.min.z + b.max.z) / 2 + m.position.z]
    if (Math.abs(y - 28.35) < 0.1 && Math.abs(z - 8.6) < 0.1 && b.max.x - b.min.x > 8) n.pret.push(m)
  })
  d.poZeruj.push(() => {
    n.ciemne.forEach((x) => (x.m.material = x.mat))
    n.pret.forEach((m) => (m.visible = true))
    d.glowica.rotation.y = d.glowica.rotation.z = 0
  })
  MAT.set(d, n)
  return n
}
/** nieznana głowica: cały zespół z jednego ciemnego materiału */
const sylwetka = (d: Drukarka) => czesciGl(d).ciemne.forEach((x) => (x.m.material = CIEMNA))
const bezPreta = (d: Drukarka) => czesciGl(d).pret.forEach((m) => (m.visible = false))
/** wszystko oprócz głowicy i obudowy odjeżdża z kadru (0..1): mechanizm w dół, belka docisku, rolki i taśma barwiąca w górę */
const precz = (d: Drukarka, x: number) => {
  const u = 80 * x * x
  const dol = [d.mech, d.czujnik, d.prowadnica, d.napinacz]
  const tyl = [d.rolka, d.wieszak, d.kalka, d.trzpienie]
  for (const g of dol) g.position.y -= u
  // rolki, trzpienie i tylna ściana idą też w górę, żeby wyszły z kadru, a nie zgasły w tle
  for (const g of tyl) g.position.z -= 0.5 * u
  for (const g of [...tyl, d.czesci.tyl]) g.position.y += 1.5 * u
  d.belka.position.y += u
  // płyta z dźwignią obraca się z głowicą, więc samo x wysyłałoby ją w głąb kadru: idzie też w górę
  d.plytaG.position.x += u
  d.plytaG.position.y += 1.3 * u
  for (const g of [...dol, ...tyl, d.belka, d.plytaG]) g.visible = g.visible && x < 0.99
}

// ───────────────────────── nakładki ─────────────────────────

type F = (t: number) => number
/** pionowa linia odczytu na ekranie */
const Linia: React.FC<{ x: number; kryc?: number }> = ({ x, kryc = 1 }) =>
  x < -20 || x > 1940 || kryc <= 0.01 ? null : (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: kryc }}>
      <path d={`M${x} 0V1080`} stroke="#FFFFFF" strokeWidth={16} />
      <path d={`M${x} 0V1080`} stroke={TUSZ} strokeWidth={6} />
      <path d={`M${x - 24} 0H${x + 24}L${x} 34ZM${x - 24} 1080H${x + 24}L${x} 1046Z`} fill={TUSZ} stroke="#FFFFFF" strokeWidth={5} strokeLinejoin="round" />
    </svg>
  )
const Plytka: React.FC<{ x: number; y: number; we: number; tlo?: string; kol?: string; rozm?: number; children: React.ReactNode }> = ({ x, y, we, tlo = '#FFFFFF', kol = TUSZ, rozm = 56, children }) =>
  we <= 0.01 ? null : (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: clamp01(we * 3), background: tlo, color: kol, borderRadius: 18, padding: '10px 30px 14px', fontSize: rozm, fontWeight: 700, letterSpacing: '-0.022em', whiteSpace: 'nowrap', fontFamily: FONT }}>{children}</div>
  )

const PX0 = 560
const PW = 1200
/** jeden milimetr paska grzejnego: n punktów, zapalają się, gdy mija je linia odczytu (u 0..1); hh = wysokość paska, mm = klamra „1 mm” nad nim */
const Pasek: React.FC<{ y: number; n: number; u: number; tx: string; we: number; hh: number; mm: boolean; rozm: number }> = ({ y, n, u, tx, we, hh, mm, rozm }) => {
  const p = PW / n
  const ph = hh * 0.5
  return (
    <div style={{ opacity: clamp01(we * 2) }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={PX0 - 60} y={y - hh / 2} width={lerp(0, PW + 120, we)} height={hh} rx={14} fill="#7A4A20" />
        {Array.from({ length: n }, (_, i) => {
          const a = k(u * n - i, 0.4, 1.1, OUT)
          const r = p * 0.4
          return <rect key={i} x={PX0 + (i + 0.5) * p - r} y={y - ph / 2} width={2 * r} height={ph} rx={6} fill={a > 0 ? '#FFD9A0' : '#5D3715'} transform={`translate(0 ${(-0.12 * ph * Math.sin(Math.PI * a)).toFixed(1)})`} opacity={we > 0.985 ? 1 : 0} />
        })}
        {mm && <path d={`M${PX0} ${y - hh / 2 - 52}V${y - hh / 2 - 16}M${PX0} ${y - hh / 2 - 34}H${PX0 + PW}M${PX0 + PW} ${y - hh / 2 - 52}V${y - hh / 2 - 16}`} stroke={TUSZ} strokeWidth={6} fill="none" opacity={we > 0.95 ? 1 : 0} />}
      </svg>
      {mm && <div style={{ position: 'absolute', left: PX0 + PW / 2, top: y - hh / 2 - 78, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 46, fontWeight: 700, color: TUSZ, opacity: we > 0.95 ? 1 : 0 }}>1 mm</div>}
      <div style={{ position: 'absolute', left: PX0 + PW / 2, top: y + hh / 2 + 36, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 44, fontWeight: 650, color: TUSZ, opacity: k(u, 0.9, 1) }}>{n} punktów</div>
      <Plytka x={270} y={y} we={we} rozm={rozm}>
        {tx}
      </Plytka>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const { W, LED } = H
  const S = (n: number) => B.S(n)
  const P = W / 2
  /** kadry ogólne ZT620 odsuwają się o F, kadry samej głowicy o FG (głowica jest dłuższa o W) */
  const F = H.z620 ? 1.13 : 1
  const FG = H.z620 ? 1.42 : 1
  const dobrze: St[] = ['g', null, null, null, null]
  const ZLE3: St[] = ['r', 'r', 'r', null, null]
  /** głowica w drukarce i miejsce okazania (środek głowicy) */
  const DOM = DOMEK(W)
  const EX: V3 = [P, 29, 3]
  const ex = (dx: number, dy: number, dz: number): V3 => [EX[0] + dx, EX[1] + dy, EX[2] + dz]
  const ng = (s: Stan, p: V3) => naGl(W, s, p)
  /** przedni dolny brzeg głowicy (tu wskazują podpisy) i środek paska grzejnego, w zamkniętej drukarce */
  const PRZOD: V3 = [3.5 + P, 29.3, 19.5]
  const PAS: V3 = [3.5 + P, 29.1, 18.3]
  const ekr = (d: Drukarka) => {
    dlugiTytul(d)
    return ALERT
  }

  /** okazanie: kadr z głowicą w stanie st(t); linia odczytu lin(t) dzieli go na część lewą (za linią) i prawą */
  type Okaz = { od: number; doo?: number; kam: (t: number) => Kadr; st: (t: number, lewa: boolean) => Stan; lewa: 's' | 'm'; prawa: 's' | 'm'; lin?: F; linOd?: number; linDo?: number; tlo?: (t: number) => string | null; krag?: Parameters<Budowa['ujecie']>[0]['krag']; reszta?: (d: Drukarka, t: number, c: Kadr) => void }
  const okaz = (o: Okaz) => {
    const poza = (lewa: boolean): Poza => (d, t) => {
      samaGlowica(d, 0)
      bezPreta(d)
      postaw(d, o.st(t, lewa))
      if ((lewa ? o.lewa : o.prawa) === 's') sylwetka(d)
      const c = o.kam(t)
      o.reszta?.(d, t, c)
      const kol = o.tlo?.(t)
      const p = { ...cien(c), podloga: false }
      return { kadr: c, ust: kol ? zalane(kol, p) : jasno(p) }
    }
    const Pz = poza(false)
    B.ujecie({ od: o.od, doo: o.doo, krag: o.krag, poza: Pz })
    if (o.lin) {
      const lin = o.lin
      const [a, b] = [o.linOd ?? o.od, o.linDo ?? o.doo]
      B.ujecie({ od: a, doo: b, poza: poza(true), sc: (t) => (lin(t) < 1 ? 'M0 0Z' : `M0 0H${Math.min(1920, lin(t)).toFixed(1)}V1080H0Z`) })
      B.N.push({ od: a, doo: b ?? 1e9, poza: Pz, el: (t) => <Linia x={lin(t)} /> })
    }
    return Pz
  }
  /** znak zapytania obok sylwetki */
  const pytajnik = (d: Drukarka, t: number, kol: string, kryc: number) => {
    if (kryc > 0) d.haslo('?', ex(12.5 * FG, 0.2 + 0.5 * Math.sin(t * 2.2), -4), 11.5 * FG, 0.06 * Math.sin(t * 1.7), kol, kryc)
  }

  // ═════ 1. Drukarka rozpada się na części, zostaje głowica; linia odczytu jej nie rozpoznaje ═════
  const SK1 = 1.22
  const SK2 = 2.12
  const wyjazd = (t: number) => k(t, 0.34, 1.16, IOQ)
  const ZAL = T(1, 'failed') - 0.36
  const W1 = ZAL + 0.27
  const s2 = S(2)
  const W2 = s2 + 0.18
  const KOMU = T(1, 'head') - 0.1
  const naBok = (t: number) => k(t, KOMU - 0.16, KOMU + 0.3, IOQ) * (1 - k(t, ZAL + 0.02, ZAL + 0.4, IOQ))
  const st1 = (t: number): Stan => {
    const w = wyjazd(t)
    return { poz: lerp3(lerp3(DOM, EX, w), ex(9.5 * FG, 0, 0), naBok(t)), ry: lerp(0, -0.42, w) - 0.5 * k(t, 1.1, 2.3, IO) + 1.15 * k(t, 2.2, 4.2, IO), rx: -0.3 * w }
  }
  const K1: Kl[] = [
    { t: 0, az: 30, el: 9, d: 120 * F, cel: [P, 22, 1], fov: 28 },
    { t: 0.5, az: 22, el: 8, d: 112 * F, cel: [P, 23, 1], fov: 28 },
    { t: 1.2, az: 4, el: 5, d: 38 * FG, cel: ex(0, 0.2, 0), fov: 28 },
    { t: 2.2, az: 0, el: 4, d: 35 * FG, cel: ex(0, 0.2, 0), fov: 28 },
    { t: KOMU, az: 0, el: 4, d: 46 * FG, cel: ex(0, 0.4, 0), fov: 28 },
    { t: ZAL - 0.1, az: 0, el: 4, d: 47 * FG, cel: ex(0, 0.4, 0), fov: 28 },
    { t: ZAL + 0.24, az: 0, el: 4, d: 58 * FG, cel: ex(0, 6.4, -1), fov: 28 },
    { t: W2 + 0.3, az: 4, el: 4, d: 55 * FG, cel: ex(0, 6.4, -1), fov: 28 },
  ]
  const s1w = haslo({ tx: 'NIEZNANA', ref: lot((W1 + W2) / 2, K1, { dryf: 0 }), szer: 0.82, maxH: 11 * FG, gora: EX[1] + 4.2 })
  const p1 = (stan: 's' | 'm', cz = false): Poza => (d, t) => {
    const c = lot(t, K1, { dryf: 0.5 })
    const w = wyjazd(t)
    panel(d, dobrze)
    d.zasilanie(1)
    odlec(d, k(t, 0.12, 1.14, (v) => v))
    d.etykiety({ wystaje: -99 })
    precz(d, k(t, 0.3, 1.1, (v) => v))
    if (t > 0.9) d.zasilanie(null)
    bezPreta(d)
    if (w > 0) postaw(d, st1(t))
    if (stan === 's') sylwetka(d)
    const we = k(t, KOMU - 0.06, KOMU + 0.36, OUT)
    // ekran zjeżdża z kadru, zanim wejdzie wielkie słowo
    const zj = k(t, ZAL, ZAL + 0.26, IN)
    if (we > 0) d.plansza(0, ekr(d), [EX[0] - 9.5 * FG - 16 * (1 - we), EX[1] + 0.3 - 34 * zj, EX[2]], [0, 0.1 + 0.5 * (1 - we), 0], 0.84 * FG, clamp01(we * 3) * (zj < 1 ? 1 : 0))
    if (cz) s1w(d, c, oknoSlowa(t, W1, W2), '#FFFFFF', { dy: -0.6 * (1 - k(t, W1, W1 + 0.26, OUT)) })
    const p = { ...cien(c), podloga: w < 0.5 }
    return { kadr: c, ust: cz ? czerwono(p) : jasno(p) }
  }
  const lin1 = (t: number) => lerp(-10, 1930, k(t, SK1, SK2, (v) => v))
  B.ujecie({ od: 0, poza: p1('m') })
  B.ujecie({ od: SK1, doo: SK2, poza: p1('s'), sc: (t) => `M0 0H${Math.max(0, lin1(t)).toFixed(1)}V1080H0Z` })
  B.ujecie({ od: SK2, poza: p1('s') })
  B.N.push({ od: SK1, doo: SK2, poza: p1('m'), el: (t) => <Linia x={lin1(t)} /> })
  B.dz('uderzenie', 0.16, 0.6)
  B.dz('szum', 0.5, 0.6)
  B.dz('skaner', SK1 + 0.05, 0.35)
  B.dz('wysun', KOMU + 0.1, 0.7)
  B.ujecie({ od: ZAL, krag: { p: [EX[0] - 9.5 * FG, EX[1] + 0.3, EX[2]], dl: 0.4 }, poza: p1('s', true) })
  B.dz('lampka', ZAL, 0.9)
  B.dz('uderzenie', W1 + 0.06, 1)

  // ═════ 2. Sylwetka i znak zapytania; głowica wraca do drukarki, trzy diody świecą na czerwono ═════
  const s3 = S(3)
  const WYL = T(3, 'wyłącz') + 0.3
  const POC = T(3, 'poczekaj')
  const WLA = T(3, 'włącz') + 0.14
  const A2 = W2 - 0.02
  const TRZ = T(2, 'trzy')
  const LK = T(2, 'głowicy') + 0.12 // koniec odczytu
  const SKL = TRZ - 0.42 // głowica wraca do drukarki, drukarka się składa
  const CZR = T(2, 'świecą') + 0.06 // czerwony od środkowej diody zalewa kadr
  const st2 = (t: number): Stan => {
    const w = k(t, SKL, SKL + 0.5, IOQ)
    return { poz: lerp3(ex(-7.6 * FG, -0.2, 0), DOM, w), ry: lerp(0.3 + 0.55 * Math.sin((t - A2) * 0.9), 0, w), rx: -0.3 * (1 - w) }
  }
  const lin2 = (t: number) => 560 + 420 * Math.sin((t - A2 - 0.4) * 3.4 - 1.4)
  const Wl = ZLACZA.wlacznik
  const NAP = WLA + 0.72 // kamera znowu z przodu
  const s4 = S(4)
  const PAN: V3 = [EKR.x, EKR.y + 1.4, EKR_Z]
  const L1 = LED(1)
  const K2: Kl[] = [
    { t: A2, az: 5, el: 4, d: 43 * FG, cel: ex(0, 0.4, 0), fov: 28 },
    { t: SKL - 0.1, az: -2, el: 4, d: 40 * FG, cel: ex(0, 0.4, 0), fov: 28 },
    { t: SKL + 0.42, az: 10, el: 7, d: 116 * F, cel: [P, 23, 0], fov: 28 },
    { t: T(2, 'status') - 0.02, az: -7, el: 5, d: 20, cel: [L1[0], L1[1] - 0.2, L1[2]], fov: 27 },
    { t: T(2, 'dane') + 0.2, az: -2, el: 4, d: 18, cel: [L1[0], L1[1] - 0.2, L1[2]], fov: 27 },
    { t: CZR + 0.1, az: 0, el: 4, d: 19, cel: [L1[0], L1[1] - 0.3, L1[2]], fov: 27 },
    { t: T(2, 'czerwono') + 0.24, az: -6, el: 5, d: 40, cel: [EKR.x + 0.6, EKR.y + 1.6, EKR_Z], fov: 27 },
    { t: s3 - 0.1, az: -12, el: 5, d: 44, cel: [EKR.x + 0.6, EKR.y + 1.2, EKR_Z - 1], fov: 27 },
    { t: lerp(s3 - 0.1, WYL - 0.1, 0.55), az: -84, el: 9, d: 104, cel: [-8, 19, -2], fov: 28 },
    { t: WYL - 0.08, az: -152, el: 8, d: 34, cel: [Wl[0], Wl[1] - 0.6, Wl[2]], fov: 28 },
    { t: POC + 0.3, az: -158, el: 7, d: 25, cel: [Wl[0], Wl[1] - 0.8, Wl[2]], fov: 28 },
    { t: WLA + 0.08, az: -163, el: 6, d: 22, cel: [Wl[0], Wl[1] - 0.8, Wl[2]], fov: 28 },
    { t: (WLA + NAP) / 2 + 0.06, az: -88, el: 8, d: 96, cel: [-8, 19, 0], fov: 28 },
    { t: NAP, az: -22, el: 6, d: 50, cel: PAN, fov: 28 },
    { t: s4 + 0.7, az: -7, el: 5, d: 42, cel: PAN, fov: 28 },
  ]
  const p2 = (kol: 'j' | 'r'): Poza => (d, t) => {
    const w = k(t, SKL - 0.1, SKL + 0.62, (v) => v)
    if (t < SKL + 0.7) odlec(d, 1 - w)
    if (t > SKL + 0.3) d.zasilanie(1)
    // etykiety wracają, gdy kamera patrzy tylko na panel
    if (t < T(2, 'dane')) d.etykiety({ wystaje: -99 })
    precz(d, 1 - k(t, SKL, SKL + 0.5, (v) => v))
    if (t < SKL + 0.5) {
      bezPreta(d)
      postaw(d, st2(t))
      sylwetka(d)
    }
    const st: St[] = t < WYL ? ZLE3 : t < WLA ? [null, null, null, null, null] : poWlaczeniu(t - WLA)
    panel(d, st)
    if (t < WYL) d.pokaz(ekr(d))
    else ekranPoWlaczeniu(d, t - WLA)
    d.wlacznik(1 - k(t, WYL - 0.03, WYL + 0.03, (v) => v) + k(t, WLA - 0.03, WLA + 0.03, (v) => v))
    // znak zapytania stoi obok sylwetki i znika, zanim drukarka się złoży
    pytajnik(d, t, CZERW, k(t, A2 + 0.32, A2 + 0.52) * (1 - k(t, SKL - 0.16, SKL - 0.02)))
    const c0 = lot(t, K2, { dryf: 0.5 })
    const c = wBok(c0, -0.24 * k(t, WYL + 0.1, POC + 0.1, IOQ) * (1 - k(t, WLA + 0.1, NAP - 0.1, IOQ)))
    const tyl = k(t, s3 - 0.1, WYL - 0.2) * (1 - k(t, WLA + 0.1, NAP - 0.1))
    const u = { ...cien(c), podloga: t > SKL + 0.3, klucz: lerp3(PR, [-18, 34, -46], tyl) }
    return { kadr: c, ust: kol === 'r' ? czerwono(u) : jasno(u) }
  }
  const p2j = p2('j')
  const p2r = p2('r')
  B.ujecie({ od: A2, krag: { p: EX, dl: 0.42 }, poza: p2j })
  B.ujecie({ od: CZR, krag: { p: L1, dl: 0.42 }, poza: p2r })
  B.N.push({ od: A2 + 0.36, doo: LK, poza: p2j, el: (t) => <Linia x={lin2(t)} kryc={k(t, A2 + 0.36, A2 + 0.5) * (1 - k(t, LK - 0.16, LK))} /> })
  B.podpis('nieznana głowica', (t) => ng(st2(t), PRZOD), T(2, 'rozpoznaje') - 0.04, SKL - 0.1, 120, 260, { poza: p2j, tlo: CZERW, kol: '#FFFFFF' })
  B.dz('szum', A2 + 0.1, 0.45)
  for (let i = 0; A2 + 0.8 + i * 0.92 < LK - 0.1; i++) B.dz('skaner', A2 + 0.8 + i * 0.92, 0.22)
  B.dz('szum', SKL + 0.1, 0.5)
  B.dz('kaseta', SKL + 0.5, 0.6)
  B.dz('uderzenie', SKL + 0.52, 0.7)
  // trzy diody wskazane po kolei
  const DIODY: [string, string, number, number][] = [['STATUS', 'status', 0, -330], ['PAUSE', 'pauza', 1, 0], ['DATA', 'dane', 2, 330]]
  // podpisy gasną do CZR + 0,16 s, dymek „świecą na czerwono” wchodzi dopiero po nich
  for (const [tx, sl, i, dx] of DIODY) {
    B.podpis(tx, LED(i), T(2, sl) - 0.02, CZR + 0.02, dx, -250, { tlo: CZERW, kol: '#FFFFFF' })
    B.dz('prasa', T(2, sl), 0.6)
  }
  B.napis('świecą na czerwono', Math.max(CZR + 0.32, T(2, 'czerwono') - 0.02), s3 - 0.02)
  B.dz('lampka', CZR, 0.9)
  B.dz('uderzenie', CZR + 0.22, 0.9)
  B.dz('szum', s3 + 0.2, 0.4)

  // ═════ 3. Wyłączyć, pół minuty, włączyć: od przełącznika czerwień znika, prawie cisza ═════
  const p3 = p2('j')
  B.ujecie({ od: WYL, krag: { p: Wl, dl: 0.42 }, poza: p3 })
  B.N.push({
    od: POC - 0.1,
    doo: WLA + 0.14,
    poza: p3,
    el: (t) => {
      const n = Math.round(30 * (1 - k(t, POC + 0.1, WLA - 0.04, (v) => v)))
      return (
        <div style={{ position: 'absolute', left: 980, top: 180, width: 780, height: 610, borderRadius: 40, background: '#FFFFFF', transform: `scale(${lerp(0.8, 1, k(t, POC - 0.1, POC + 0.16, OUT))})`, opacity: k(t, POC - 0.1, POC) * (1 - k(t, WLA, WLA + 0.12)), display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', fontFamily: FONT, fontSize: 430, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, color: TUSZ, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
          <span>
            {n}
            <span style={{ fontSize: 160, letterSpacing: 0, marginLeft: 34 }}>s</span>
          </span>
        </div>
      )
    },
  })
  B.napis('pół minuty bez prądu', T(3, 'pół') - 0.04, WLA - 0.02, { x: 1370, y: 860 })
  B.dz('przelacznik', WYL, 1)
  for (let i = 0; i < 5; i++) B.dz('licznik', POC + 0.14 + i * ((WLA - POC - 0.2) / 5), 0.3)
  B.dz('przelacznik', WLA, 1)
  B.dz('prad', WLA + 0.1, 0.4)
  B.dz('szum', WLA + 0.4, 0.5)
  B.dz('lampka', NAP, 0.6)

  // ═════ 4. Komunikat wraca: głowica nieoryginalna → oryginalna ═════
  const s5 = S(5)
  const wra = T(4, 'wraca') - 0.04
  const spr = T(4, 'sprawdź') + 0.06
  const wym = T(4, 'wymieniał')
  const WEJ = T(4, 'potrzebna') + 0.42 // oryginalna głowica staje na miejscu
  const ZNA = T(4, 'oryginalna') - 0.02 // i zostaje podpisana
  const PK: V3 = [EKR.x, EKR.y + 1.3, EKR_Z]
  const Kw: Kl[] = [
    { t: wra, az: -8, el: 5, d: 40, cel: PK, fov: 28 },
    { t: wra + 0.3, az: -5, el: 5, d: 34, cel: PK, fov: 28 },
    { t: spr + 0.5, az: -1, el: 5, d: 31, cel: PK, fov: 28 },
  ]
  B.ujecie({
    od: wra,
    doo: spr + 0.5,
    krag: { p: H.EKR, dl: 0.36 },
    poza: (d, t) => {
      panel(d, ZLE3)
      d.pokaz(ekr(d))
      d.zasilanie(1)
      const c = lot(t, Kw)
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  B.dz('lampka', wra, 0.9)
  B.dz('uderzenie', wra + 0.06, 0.9)
  const KE: Kl[] = [
    { t: spr, az: 0, el: 4, d: 42 * FG, cel: ex(0, 0.2, 0), fov: 28 },
    { t: wym + 0.4, az: -5, el: 4, d: 37 * FG, cel: ex(0, 0.2, 0), fov: 28 },
    { t: WEJ, az: 0, el: 4, d: 38 * FG, cel: ex(0, 0.2, 0), fov: 28 },
  ]
  // nieznana: linia sprawdza ją jeszcze raz i głowica odjeżdża
  const st4 = (t: number): Stan => ({ poz: ex(-30 * FG * k(t, wym + 0.42, WEJ - 0.36, IN), -0.2, 0), ry: 0.7 - 0.55 * (t - spr), rx: -0.35 })
  okaz({
    od: spr,
    kam: (t) => lot(t, KE, { dryf: 0.4 }),
    krag: { p: [PK[0], PK[1], PK[2] + 0.2], dl: 0.42 },
    lewa: 's',
    prawa: 's',
    lin: (t) => lerp(1930, -10, k(t, T(4, 'ktoś') - 0.16, wym + 0.04, IO)),
    linOd: spr + 0.46,
    linDo: wym + 0.06,
    st: st4,
  })
  B.podpis('wymieniona?', (t) => ng(st4(t), [PRZOD[0] + 2.4, PRZOD[1], PRZOD[2]]), wym - 0.04, T(4, 'głowicę') + 0.3, 420, 250, {})
  B.dz('szum', spr + 0.1, 0.45)
  B.dz('skaner', T(4, 'ktoś'), 0.35)
  B.dz('szum', WEJ - 0.4, 0.5)
  // oryginalna wjeżdża z drugiej strony; linia odczytu przechodzi i nic nie ciemnieje
  const D203 = T(5, 'dwieście') - 0.04
  const D300 = T(5, 'trzysta') - 0.04
  const D600 = H.z620 ? -1 : T(5, 'sześćset') - 0.04
  const WEZ = T(5, 'weź') - 0.12
  const s6 = S(6)
  const A5 = WEJ - 0.42
  const DOL = s5 - 0.12 // spojrzenie od spodu na pasek grzejny
  const SCH = D203 - 0.34
  const stO = (t: number): Stan => ({ poz: ex(30 * FG * (1 - k(t, A5, WEJ + 0.12, OUT)), -0.2, 0), ry: lerp(0.75 - 0.5 * (t - A5), 0, k(t, DOL, SCH + 0.1, IO)), rx: lerp(-0.4, -1.25, k(t, DOL, SCH + 0.1, IO)) })
  KE.push({ t: DOL, az: 0, el: 4, d: 37 * FG, cel: ex(0, 0.2, 0), fov: 28 }, { t: SCH + 0.12, az: 0, el: 2, d: 15 * FG, cel: ng(stO(SCH + 0.1), PAS), fov: 28 }, { t: SCH + 0.5, az: 0, el: 2, d: 9, cel: ng(stO(SCH + 0.1), PAS), fov: 28 })
  const LO = 0.8 // czas przejazdu linii odczytu
  const pO = okaz({ od: A5, doo: SCH + 0.5, kam: (t) => lot(t, KE, { dryf: 0.4 }), st: stO, lewa: 'm', prawa: 'm', lin: (t) => lerp(-10, 1930, k(t, ZNA, ZNA + LO, (v) => v)), linOd: ZNA, linDo: ZNA + LO })
  B.podpis('oryginalna głowica Zebry', (t) => ng(stO(t), PRZOD), ZNA + 0.78 * LO, DOL + 0.02, 80, 290, { poza: pO, tlo: ZIEL, kol: '#FFFFFF' })
  B.dz('uderzenie', WEJ, 0.7)
  B.dz('skaner', ZNA + 0.06, 0.35)
  B.dz('lampka', ZNA + 0.4, 0.8)
  B.dz('szum', DOL + 0.3, 0.45)

  // ═════ 5. Wersje dpi: milimetr paska (ZT610: 203, 300 i 600; ZT620: 203 i 300), potem porównanie starej i nowej ═════
  const pusto: Poza = (d, t) => {
    tylkoPustka(d)
    return { kadr: lot(t, [{ t: 0, az: 0, el: 0, d: 40, cel: [0, 60, 0] }]), ust: jasno({ podloga: false }) }
  }
  B.ujecie({ od: SCH, krag: { p: ng(stO(SCH + 0.1), PAS), dl: 0.36 }, poza: pusto })
  const licz = (t: number, a: number) => k(t, a + 0.06, a + 0.72, (v) => v)
  // wiersze schematu: [chwila, liczba punktów na milimetr, napis, y]
  const wiersze: [number, number, string, number][] = H.z620
    ? [
        [D203, 8, '203 dpi', 310],
        [D300, 12, '300 dpi', 740],
      ]
    : [
        [D203, 8, '203 dpi', 290],
        [D300, 12, '300 dpi', 560],
        [D600, 24, '600 dpi', 830],
      ]
  const HH = H.z620 ? 170 : 116
  B.N.push({
    od: SCH + 0.2,
    doo: WEZ + 0.3,
    el: (t) => (
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-1080 * k(t, WEZ - 0.12, WEZ + 0.28, IO)}px)` }}>
        {wiersze.map(([a, n, tx, y], i) => (
          <Pasek key={y} y={y} n={n} u={licz(t, a)} tx={tx} we={i ? k(t, a - 0.2, a + 0.04, OUT) : k(t, SCH + 0.2, SCH + 0.44, OUT)} hh={HH} mm={H.z620 || i === 0} rozm={H.z620 ? 64 : 58} />
        ))}
        {wiersze.map(([a, , , y]) => {
          const u = licz(t, a)
          const x = PX0 + PW * u
          const r = HH / 2 + 27
          return u > 0 && u < 1 ? (
            <svg key={y} width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
              <path d={`M${x} ${y - r}V${y + r}`} stroke="#FFFFFF" strokeWidth={16} />
              <path d={`M${x} ${y - r}V${y + r}`} stroke={TUSZ} strokeWidth={6} />
            </svg>
          ) : null
        })}
        <div style={{ position: 'absolute', left: 270, top: H.z620 ? 525 : 148, transform: 'translate(-50%,-50%)', fontFamily: FONT, fontSize: 44, fontWeight: 650, color: TUSZ, opacity: k(t, SCH + 0.24, SCH + 0.4) }}>schemat</div>
      </div>
    ),
  })
  for (const [a] of wiersze) {
    B.dz('skaner', a + 0.1, 0.3)
    B.dz('uderzenie', a + 0.06, 0.45)
  }
  const JAK = T(5, 'jaka') - 0.04
  const SAM = T(5, 'samą') - 0.02
  const K5: Kl[] = [
    { t: WEZ, az: 0, el: 5, d: 58 * FG, cel: ex(0, -0.4, 0), fov: 28 },
    { t: s6 + 0.3, az: 0, el: 5, d: 54 * FG, cel: ex(0, -0.4, 0), fov: 28 },
  ]
  const lin5 = (t: number) => lerp(1930, 960, k(t, WEZ - 0.02, WEZ + 0.42, IOQ))
  const p5 = okaz({ od: WEZ, kam: (t) => lot(t, K5, { dryf: 0.2 }), lewa: 'm', prawa: 'm', lin: lin5, linDo: s6 + 0.3, st: (t, lewa) => ({ poz: ex(lewa ? lerp(-46 * FG, -13.6 * FG, k(t, WEZ - 0.02, WEZ + 0.44, OUT)) : lerp(46 * FG, 13.6 * FG, k(t, WEZ - 0.14, WEZ + 0.36, OUT)), 1, 0), ry: 0.45 - 0.4 * (t - WEZ), rx: -0.45 }) })
  B.N.push({
    od: WEZ + 0.2,
    doo: s6 + 0.3,
    poza: p5,
    el: (t) => {
      // liczba po lewej jest stała, po prawej dochodzi ta sama
      const v = '203 dpi'
      const sk = 1 + 0.08 * k(t, JAK, JAK + 0.08) * (1 - k(t, JAK + 0.08, JAK + 0.3))
      const wy = 1 - k(t, s6 - 0.06, s6 + 0.04)
      return (
        <div style={{ position: 'absolute', inset: 0, opacity: wy }}>
          <Plytka x={480} y={860} we={k(t, WEZ + 0.22, WEZ + 0.46, OUT) * sk} rozm={64}>{`była: ${v}`}</Plytka>
          <Plytka x={1440} y={860} we={k(t, SAM - 0.04, SAM + 0.2, OUT) * sk} rozm={64}>{`nowa: ${v}`}</Plytka>
        </div>
      )
    },
  })
  B.napis('taka sama jak była', T(5, 'taką') + 0.02, s6 + 0.02)
  B.dz('wysun', WEZ + 0.16, 0.6)
  B.dz('klik', SAM + 0.06, 0.7)
  B.dz('prasa', JAK + 0.04, 0.5)

  // ═════ 6. Kabel głowicy: luźny wtyk, uszkodzony kabel ═════
  const ory = T(6, 'oryginalna')
  const win = T(6, 'winny')
  const luz = T(6, 'luźny')
  const usz = T(6, 'uszkodzony')
  const WSK = usz - 0.12 // wtyk wskakuje na miejsce
  const s7 = S(7)
  const K6: Kl[] = [
    { t: s6 - 0.1, az: 42, el: 36, d: 46 * F, cel: [3.4 + 0.7 * P, 32, 12], fov: 34 },
    { t: ory + 0.2, az: 36, el: 44, d: 38 * F, cel: [3.2 + 0.6 * P, 32.4, 11.4], fov: 34 },
    { t: win + 0.3, az: 30, el: 52, d: 29, cel: [2.4, 33, 10], fov: 34 },
    { t: luz, az: 26, el: 56, d: 22, cel: [2.4, 33.2, 9.8], fov: 34 },
    { t: usz, az: 22, el: 56, d: 21, cel: [1.8, 33.6, 9.2], fov: 34 },
    { t: s7 + 0.3, az: 18, el: 54, d: 24, cel: [1.6, 33.8, 8.8], fov: 34 },
  ]
  /** ile cm wtyk wystaje z gniazda */
  const wys6 = (t: number) => (t > WSK ? 0.12 * Math.abs(drga(t, WSK, 8, 10)) : 1.0 * k(t, win, win + 0.4, IO) + 0.16 * Math.sin(t * 19) * k(t, luz - 0.1, luz + 0.1))
  /** punkt na kablu między wtykiem a ścianką (w modelu podnosi się sam wtyk, kabel zostaje) */
  const PEK: V3 = M(1.1, 34.7, 8.1)
  const wtykP = (t: number): V3 => M(3.9, 32.3 + wys6(t), 12.0)
  const pokazKabel = (d: Drukarka, wys: number) => {
    d.kabelGlowicy.visible = true
    d.kabelGl(1 - wys / 2.2)
  }
  const p6: Poza = (d, t) => {
    // zostaje sama głowica, ścianka i kabel między nimi
    samaGlowica(d, 0)
    d.czesci.sciana.visible = true
    pokazKabel(d, wys6(t))
    const c = lot(t, K6)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: s6 - 0.1, krag: { p: ex(13 * FG, 1, 0), dl: 0.42 }, poza: p6 })
  B.podpis('oryginalna', M(6.4 + P, 30.6, 20.1), ory - 0.06, win - 0.2, 470, -200, { poza: p6, tlo: ZIEL, kol: '#FFFFFF' })
  B.podpis('kabel głowicy', PEK, T(6, 'kabel') - 0.06, luz - 0.16, 500, -110, { poza: p6 })
  B.podpis('luźny wtyk', wtykP, luz - 0.04, WSK - 0.06, 480, 190, { poza: p6 })
  const KU = T(6, 'head') - 0.3
  B.podpis('uszkodzony kabel', PEK, usz + 0.08, KU, 520, -120, { poza: p6, tlo: CZERW, kol: '#FFFFFF' })
  B.N.push({
    od: usz + 0.02,
    doo: KU + 0.14,
    poza: p6,
    el: (t, c) => {
      const [x, y] = naEkran(c, PEK)
      const r = 52 * k(t, usz + 0.02, usz + 0.2, OUT) * (1 - k(t, KU, KU + 0.14, IN))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }} strokeLinecap="round">
          <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke="#FFFFFF" strokeWidth={0.62 * r} />
          <path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`} stroke={CZERW} strokeWidth={0.38 * r} />
        </svg>
      )
    },
  })
  B.dz('szum', s6 + 0.06, 0.45)
  B.dz('wysun', win + 0.2, 0.5)
  B.dz('guziki', luz + 0.1, 0.4)
  B.dz('wtyczka', WSK, 1)
  B.dz('uderzenie', usz + 0.1, 0.5)

  // dwa komunikaty od uszkodzonego kabla: linia odczytu dzieli kadr na dwa żółte pola
  const H1 = T(6, 'head') - 0.2
  const H2 = T(6, 'head', 2) - 0.08
  const Km: Kl[] = [
    { t: H1, az: 0, el: 1, d: 42, cel: [0, 60, 0], fov: 28 },
    { t: s7 + 0.3, az: 0, el: 1, d: 39, cel: [0, 60, 0], fov: 28 },
  ]
  const lin6 = (t: number) => lerp(1930, 960, k(t, H2 - 0.12, H2 + 0.22, IOQ))
  const plan = (e: StanEkranu, kol: string, x: (t: number) => number): Poza => (d, t) => {
    tylkoPustka(d)
    d.plansza(0, e, [x(t), 60, 0], [0, 0.06 * Math.sin(t * 1.3), 0], 0.78)
    return { kadr: lot(t, Km, { dryf: 0.3 }), ust: jasno({ tlo: kol, podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
  }
  const bok = 9.2
  B.ujecie({ od: H1, krag: { p: PEK, dl: 0.4 }, poza: plan(ZIMNA, ZOLTE, (t) => -bok * k(t, H2 - 0.12, H2 + 0.22, IOQ)) })
  const pT = plan(TERMISTOR, '#E39B00', (t) => lerp(22, bok, k(t, H2 - 0.12, H2 + 0.22, IOQ)))
  B.ujecie({ od: H2 - 0.12, poza: pT, doo: s7 + 0.36, sc: (t) => `M${lin6(t).toFixed(1)} 0H1920V1080H${lin6(t).toFixed(1)}Z` })
  B.N.push({ od: H2 - 0.12, doo: s7 - 0.1, poza: pT, el: (t) => <Linia x={lin6(t)} /> })
  B.dz('lampka', H1, 0.9)
  B.dz('uderzenie', H2 + 0.18, 0.8)

  // ═════ 7. Bez komunikatu, STATUS miga na czerwono ═════
  const A7 = s7 - 0.1
  const sta = T(7, 'status')
  const CZ7 = T(7, 'czerwono') + 0.24
  const L0 = LED(0)
  const K7: Kl[] = [
    { t: A7, az: -18, el: 6, d: 56, cel: [EKR.x + 1.6, EKR.y + 1, EKR_Z], fov: 27 },
    { t: T(7, 'komunikatu') + 0.2, az: -10, el: 5, d: 42, cel: [EKR.x + 2.2, EKR.y + 1.2, EKR_Z], fov: 27 },
    { t: sta + 0.16, az: -6, el: 4, d: 17, cel: [L0[0] + 2.6, L0[1] - 0.6, L0[2]], fov: 27 },
    { t: CZ7 + 0.5, az: -3, el: 4, d: 16, cel: [L0[0] + 2.8, L0[1] - 0.7, L0[2]], fov: 27 },
  ]
  const p7: Poza = (d, t) => {
    d.dioda('status', '#FF2A1F', bl(t, T(7, 'miga') - 0.5))
    d.pokaz({ e: 'home', stan: 'idle' })
    d.zasilanie(1)
    const c = lot(t, K7)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: A7, doo: CZ7 + 0.5, krag: { p: [0, 60, 0], dl: 0.42 }, poza: p7 })
  B.podpis('brak komunikatu', [EKR.x + 0.6, EKR.y, EKR_Z], T(7, 'nie') - 0.02, sta - 0.3, 520, -170, { poza: p7 })
  B.podpis('STATUS miga', L0, sta - 0.02, CZ7 - 0.02, 120, -270, { poza: p7 })
  B.dz('szum', A7 + 0.1, 0.45)
  B.dz('lampka', T(7, 'miga'), 0.7)
  B.dz('lampka', CZ7, 0.9)
  B.dz('uderzenie', CZ7 + 0.08, 0.8)
  const s8 = S(8)
  const K7b: Kl[] = [
    { t: CZ7, az: 6, el: 4, d: 45 * FG, cel: ex(0, 0.4, 0), fov: 28 },
    { t: s8 + 0.4, az: -5, el: 4, d: 39 * FG, cel: ex(0, 0.4, 0), fov: 28 },
  ]
  const st7 = (t: number): Stan => ({ poz: ex(-7.6 * FG, -0.2, 0), ry: 0.6 - 0.45 * (t - CZ7), rx: -0.35 })
  const p7b = okaz({
    od: CZ7,
    kam: (t) => lot(t, K7b, { dryf: 0.4 }),
    krag: { p: L0, dl: 0.4 },
    lewa: 's',
    prawa: 's',
    tlo: () => CZERW,
    st: st7,
    reszta: (d, t) => pytajnik(d, t, '#FFFFFF', k(t, CZ7 + 0.36, CZ7 + 0.56) * (1 - k(t, s8 - 0.2, s8 - 0.08))),
  })
  const dru = T(7, 'drukarka')
  const jak7 = T(7, 'jaka')
  B.N.push({ od: dru - 0.1, doo: jak7 - 0.1, poza: p7b, el: (t) => <Linia x={560 + 420 * Math.sin((t - dru) * 3.4 - 1.5)} kryc={k(t, dru - 0.1, dru + 0.06) * (1 - k(t, jak7 - 0.26, jak7 - 0.1))} /> })
  B.podpis('jaka to głowica?', (t) => ng(st7(t), PRZOD), jak7 - 0.06, s8 - 0.2, 180, 270, { poza: p7b })
  for (let i = 0; i < 2; i++) B.dz('skaner', dru + 0.3 + i * 0.92, 0.22)

  // ═════ 8. Głowica i kabel do wymiany w serwisie ═════
  const A8 = s8 - 0.06
  const zgl = T(8, 'zgłoś')
  const kab = T(8, 'kabel')
  const wyn = T(8, 'wymienisz')
  const K8: Kl[] = [
    { t: A8, az: 56, el: 34, d: 50 * F, cel: [2.4 + 0.5 * P, 32, 12], fov: 30 },
    { t: wyn, az: 46, el: 46, d: 44 * F, cel: [1.8 + 0.5 * P, 32.4, 11.4], fov: 30 },
    { t: zgl + 0.5, az: 30, el: 38, d: 62 * F, cel: [1.8 + 0.5 * P, 32.4, 11.4], fov: 30 },
  ]
  const wys8 = (t: number) => 1.2 * k(t, kab, kab + 0.4, IO)
  const p8: Poza = (d, t) => {
    samaGlowica(d, 0)
    d.czesci.sciana.visible = true
    pokazKabel(d, wys8(t))
    const c = lot(t, K8)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: lerp3(PR, LEWE, k(t, A8, wyn)) }) }
  }
  B.ujecie({ od: A8, krag: { p: ex(-7.6 * FG, -0.2, 0), dl: 0.42 }, poza: p8 })
  B.podpis('głowica', M(6.4 + P, 30.6, 20.1), T(8, 'głowicę') - 0.02, wyn + 0.3, 480, 30, { poza: p8 })
  B.podpis('kabel', PEK, kab - 0.04, wyn + 0.3, 460, -170, { poza: p8 })
  B.napis('wymiana w serwisie', T(8, 'serwisie') - 0.12, zgl - 0.1)
  B.dz('szum', A8 + 0.1, 0.45)
  B.dz('wtyczka', kab + 0.1, 0.6)

  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: DOM })
  return q
}

export const Zt610NieRozpoznajeGlowicy = utworzFilm('ZT610', film)
export const Zt620NieRozpoznajeGlowicy = utworzFilm('ZT620', film)
