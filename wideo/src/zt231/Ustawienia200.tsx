import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { Obwod } from '../zd220/kableNakladki'
import { DRUK, STRONA, monitorOkien, warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { IOQ, SPR, jasno, lerp3, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { Uklad } from './Start200'
import { CIEMNA, GORA200, GOTOWA, KL, kadry200, lcdObok, polami, poz } from './Zestaw200'
import type { StanLcd } from './lcd200'
import { ET_X, SKOK, plotno, tekstura, tor, type Drukarka } from './model'
import { ZIEL, ZOLTE, haslo, odl, panel, poWlaczeniu200, scenaKoncowa, trzymaj, utworzFilm, wcis, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// Drukarka gubi ustawienia po wyłączeniu (ZT220 i ZT230).
// Motyw: gniazda pamięci. Obok drukarki stoi jej pamięć: trzy gniazda, a w nich ustawienia jak płytki. Niebieskie to ustawienia
// użytkownika. Gdy drukarka traci zasilanie, kadr gaśnie, niebieskie płytki wypadają na podłogę, a na ich miejsce wjeżdżają stare, białe.
// Program w komputerze wbija swoje płytki, a nowe oprogramowanie to rama z zatrzaskami: po niej wyłączenie nie rusza już żadnej wartości.

const BIEL = '#FFFFFF'
const NOC = '#33414E'
const NIEB3 = '#1874B2' // niebieski płytek 3D: w świetle sceny wychodzi jak NIEB na płasko
const WSZYSTKIE: St[] = ['g', 'y', 'y', 'y', 'y']

// ───────────────────────── pamięć: regał z gniazdami, płytki, rama z zatrzaskami ─────────────────────────

const REG = { x: 28.5, z: 6, a: (9 * Math.PI) / 180, w: 25.6, h: 27.4 }
const [TW, TH, TD] = [21.6, 7, 1.3]
const YG = [20.4, 12.5, 4.6] // środki gniazd od góry
const ZG = 0.86 + TD / 2 // płytka w gnieździe, przed płytą regału
const DALEKO = 135 // tyle od gniazda płytka jest już poza kadrem
const NAZWY = ['zaczernienie', 'prędkość', 'odrywanie']
const MOJE = ['18.0', '3.0', '+020']
const STARE = ['10.0', '4.0', '+000']
const PROG = ['15.0', '4.0']

/** punkt regału (x w prawo, y w górę, z do przodu) w świecie */
const naReg = (x: number, y: number, z: number): V3 => [REG.x + x * Math.cos(REG.a) + z * Math.sin(REG.a), y, REG.z - x * Math.sin(REG.a) + z * Math.cos(REG.a)]
type Miejsce = { p: V3; rx: number; sk: number }
const gniazdo = (i: number): Miejsce => ({ p: naReg(0, YG[i], ZG), rx: 0, sk: 1 })
/** gdzie płytka leży na podłodze po wypadnięciu: twarzą do góry, jedna przed drugą */
const lezy = (i: number): Miejsce => ({ p: naReg([1.6, -1.2, 0.5][i], TD / 2 + 0.05, [24.6, 16.4, 8.2][i]), rx: -Math.PI / 2, sk: 1 })
const spada = (i: number, dt: number): Miejsce => {
  const A = 0.17
  if (dt < A) {
    // dół płytki zsuwa się z półki
    const u = k(dt, 0, A, IN)
    return { p: naReg(0, YG[i] - 0.5 * u, ZG + 1.9 * u), rx: -0.2 * u, sk: 1 }
  }
  const F = [0.3, 0.24, 0.17][i]
  const f = Math.min(1, (dt - A) / F)
  const L = lezy(i)
  const q = naReg(0, YG[i] - 0.5, ZG + 1.9)
  const odb = f < 1 ? 0 : Math.abs(drga(dt, A + F, 7, 11)) // odbicie od podłogi
  return { p: [lerp(q[0], L.p[0], f), lerp(q[1], L.p[1], f * f) + 0.9 * odb, lerp(q[2], L.p[2], f)], rx: lerp(-0.2, L.rx, f) + 0.07 * odb, sk: 1 }
}
const wstaje = (i: number, dt: number): Miejsce => {
  const u = k(dt, 0, 0.5, IO)
  const [L, G] = [lezy(i), gniazdo(i)]
  const s = naReg(0, YG[i] + 1.4, 9)
  const b = (n: 0 | 1 | 2) => (1 - u) * (1 - u) * L.p[n] + 2 * u * (1 - u) * s[n] + u * u * G.p[n]
  return { p: [b(0), b(1), b(2)], rx: L.rx * (1 - k(u, 0.05, 0.72, IO)), sk: 1 }
}
type Ruch = 'brak' | 'gniazdo' | 'zPrawej' | 'wPrawo' | 'spada' | 'wstaje' | 'zEkranu'
type Faza = [number, Ruch]
const miejsce = (F: Faza[], i: number, t: number, skad?: V3): Miejsce | null => {
  let f: Faza = [-99, 'brak']
  for (const q of F) if (t >= q[0]) f = q
  const dt = t - f[0]
  switch (f[1]) {
    case 'brak': return null
    case 'gniazdo': return gniazdo(i)
    case 'zPrawej': return { ...gniazdo(i), p: naReg(DALEKO * (1 - k(dt, 0, 0.5, OUT)), YG[i], ZG) }
    case 'wPrawo': return dt > 0.5 ? null : { ...gniazdo(i), p: naReg(DALEKO * k(dt, 0, 0.5, IN), YG[i], ZG) }
    case 'spada': return spada(i, dt)
    case 'wstaje': return wstaje(i, dt)
    case 'zEkranu': {
      // z pola w oknie sterownika łukiem przed gniazdo i do środka
      const u = k(dt, 0, 0.6, IOQ)
      const G = gniazdo(i).p
      const s = naReg(46, YG[i] + 9, 15)
      const a = skad ?? G
      const b = (n: 0 | 1 | 2) => (1 - u) * (1 - u) * a[n] + 2 * u * (1 - u) * s[n] + u * u * G[n]
      return { p: [b(0), b(1), b(2)], rx: 0, sk: lerp(0.14, 1, k(u, 0, 0.75, OUT)) }
    }
  }
}

const PX = 60 // punktów płótna na cm
const twarz = (w: number, h: number, rys: (c: CanvasRenderingContext2D) => void) => {
  const q = plotno(w * PX, h * PX)
  const c = q.getContext('2d')!
  c.scale(PX, PX)
  rys(c)
  return tekstura(q)
}
class Plytka3 {
  g = new THREE.Group()
  constructor(d: Drukarka, nazwa: string, wart: string, tlo: string, pismo: string) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(TW, TH, TD, 4, 0.4), new THREE.MeshStandardMaterial({ color: tlo, roughness: 0.62 }))
    m.castShadow = m.receiveShadow = true
    const tx = twarz(TW - 0.8, TH - 0.8, (c) => {
      c.fillStyle = tlo
      c.fillRect(0, 0, 99, 99)
      c.fillStyle = pismo
      c.textBaseline = 'alphabetic'
      c.font = `600 1.62px ${FONT}`
      c.fillText(nazwa, 1.95, 1.75)
      c.font = `800 4.2px ${FONT}`
      c.fillText(wart, 1.8, 5.6)
    })
    const p = new THREE.Mesh(new THREE.PlaneGeometry(TW - 0.8, TH - 0.8), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.62 }))
    p.position.z = TD / 2 + 0.012
    p.receiveShadow = true
    this.g.add(m, p)
    this.g.rotation.order = 'YXZ'
    d.g.add(this.g)
    this.g.visible = false
  }
  ustaw(m: Miejsce | null, dx = 0) {
    this.g.visible = !!m
    if (!m) return
    this.g.position.set(m.p[0] + dx, m.p[1], m.p[2])
    this.g.rotation.set(m.rx, REG.a, 0)
    this.g.scale.setScalar(m.sk)
  }
}
class Pamiec {
  regal = new THREE.Group()
  rama = new THREE.Group()
  private zatrz: THREE.Mesh[] = []
  moje: Plytka3[]
  stare: Plytka3[]
  prog: Plytka3[]
  constructor(d: Drukarka) {
    const pud = (g: THREE.Object3D, w: number, h: number, gl: number, kol: string, p: V3, r = 0.35) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, gl, 4, Math.min(r, w / 2.05, h / 2.05, gl / 2.05)), new THREE.MeshStandardMaterial({ color: kol, roughness: 0.7 }))
      m.castShadow = m.receiveShadow = true
      m.position.set(...p)
      g.add(m)
      return m
    }
    const napis = (g: THREE.Object3D, tx: string, y: number, z: number, kol: string, tlo: string) => {
      const [w, h] = [22, 2.2]
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ roughness: 0.7, map: twarz(w, h, (c) => {
        c.fillStyle = tlo
        c.fillRect(0, 0, 99, 99)
        c.fillStyle = kol
        c.font = `700 1.62px ${FONT}`
        c.fillText(tx, 0.55, 1.68)
      }) }))
      m.position.set(0, y, z)
      g.add(m)
    }
    // regał: płyta, trzy ciemne gniazda i półki pod nimi
    pud(this.regal, REG.w, REG.h, 1.6, '#93A3AE', [0, REG.h / 2, 0], 0.5)
    for (const y of YG) {
      pud(this.regal, TW + 0.7, TH + 0.3, 0.3, '#5C6C78', [0, y, 0.72], 0.1)
      pud(this.regal, REG.w, 0.5, 2.6, '#93A3AE', [0, y - TH / 2 - 0.32, 1.5], 0.2)
    }
    pud(this.regal, REG.w, 0.9, 7, '#7F909B', [0, 0.45, -0.6], 0.3)
    napis(this.regal, 'pamięć drukarki', 25.75, 0.83, BIEL, '#93A3AE')
    // nowe oprogramowanie: rama nakładana na regał, z dwoma zatrzaskami przy każdym gnieździe
    const zr = ZG + TD / 2 + 0.35
    for (const s of [-1, 1]) pud(this.rama, 1.9, 28.4, 3.2, BIEL, [s * (TW / 2 + 1.35), 14.2, 1.6])
    pud(this.rama, TW + 4.6, 3.1, 3.2, BIEL, [0, 25.95, 1.6])
    napis(this.rama, 'oprogramowanie 72.19.6', 25.85, 3.215, TUSZ, BIEL)
    for (const y of YG) for (const s of [-1, 1]) {
      const m = pud(this.rama, 2.5, 3.6, 0.75, TUSZ, [0, y, zr + 0.45], 0.3)
      m.userData.s = s
      this.zatrz.push(m)
    }
    d.g.add(this.regal, this.rama)
    this.moje = MOJE.map((w, i) => new Plytka3(d, NAZWY[i], w, NIEB3, BIEL))
    this.stare = STARE.map((w, i) => new Plytka3(d, NAZWY[i], w, '#F4F6F7', TUSZ))
    this.prog = PROG.map((w, i) => new Plytka3(d, NAZWY[i], w, '#22303B', BIEL))
    this.ukryj()
  }
  ukryj() {
    this.regal.visible = this.rama.visible = false
    for (const p of [...this.moje, ...this.stare, ...this.prog]) p.ustaw(null)
  }
  postaw() {
    this.regal.visible = true
    this.regal.position.set(REG.x, 0, REG.z)
    this.regal.rotation.y = REG.a
  }
  /** u = 0 mała rama na ekranie komputera, 1 = na regale; z = zatrzaski (0 otwarte, 1 zamknięte) dla gniazda i */
  nalozRame(u: number, skad: V3, obrY: number, z: (i: number) => number) {
    this.rama.visible = u > 0.001
    if (!this.rama.visible) return
    const w = k(u, 0, 0.82, IO)
    const s = lerp(0.02, 1, k(u, 0, 0.6, OUT))
    const c = naReg(0, 0, 0.82 + 9 * (1 - k(u, 0.78, 1, IN)))
    const a: V3 = [skad[0], skad[1] - 14 * s, skad[2]]
    this.rama.position.set(lerp(a[0], c[0], w), Math.max(0, lerp(a[1], c[1], w) + 5 * Math.sin(Math.PI * w) * (1 - w)), lerp(a[2], c[2], w) + 10 * Math.sin(Math.PI * w))
    this.rama.rotation.y = lerp(obrY, REG.a, w)
    this.rama.scale.setScalar(s)
    this.zatrz.forEach((m, n) => {
      const q = z(Math.floor(n / 2))
      m.position.x = m.userData.s * lerp(TW / 2 + 1.55, TW / 2 + 0.1, q)
    })
  }
}
const PAM = new WeakMap<Drukarka, Pamiec>()
const pamiec = (d: Drukarka): Pamiec => {
  let p = PAM.get(d)
  if (!p) {
    const n = (p = new Pamiec(d))
    d.poZeruj.push(() => n.ukryj())
    PAM.set(d, p)
  }
  return p
}

// ───────────────────────── etykieta z ustawieniami ─────────────────────────

/** nazwy i zapis jak na wydruku konfiguracji ZT200; na końcu numer oprogramowania */
const USTAW: [string, string][] = [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['V72.18.4Z <-', 'FIRMWARE']]
const DALSZE: [string, string][] = [['832', 'PRINT WIDTH'], ['39.0IN 989MM', 'MAXIMUM LENGTH'], ['CONNECTED', 'USB COMM.'], ['<~> 7EH', 'CONTROL CHAR'], ['<^> 5EH', 'COMMAND CHAR'], ['<,> 2CH', 'DELIM./CHAR'], ['ZPL II', 'ZPL MODE']]
const druk = (T: [string, string][]): Nadruk => (c, s) => {
  c.fillStyle = '#15171A'
  c.font = `700 ${0.5 * s}px Menlo, Consolas, monospace`
  c.textAlign = 'left'
  T.forEach(([w, u], i) => {
    const y = (0.9 + i * 0.63) * s
    c.fillText(w, 0.6 * s, y)
    c.fillText(u, 5.6 * s, y)
  })
}
const UG = 0.6
const PCALE = 5.55 // cała etykieta poza listwą
const wydruk = (d: Drukarka, p: number) => {
  d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: UG })
  // tekst jest tylko na tym, co przeszło już pod głowicą; przed drukiem w szczelinie leży pusta etykieta
  const kon = -0.2 + p
  const e = kon - 1.55 * (1 - k(p, 0, 1.2, (v) => v))
  if (e < kon - 0.01) d.wydruk.ustaw(Math.max(-1.75, e), kon, (s) => tor(s, UG), ET_X, p, 'puste')
  else d.wydruk.g.visible = false
  if (e > -1.74) wlasnaTasma(d, 'zt200-ustawienia', () => [druk(USTAW), druk(DALSZE)]).ustaw(-1.75, e, (s) => tor(s, UG), ET_X, p + 0.001, 'druk')
}
/** punkt nadruku (cm od lewej i od góry etykiety) w świecie, gdy etykieta wyszła cała */
const naWydruku = (x: number, y: number): V3 => {
  const [z, h] = tor(-0.02 + PCALE - (SKOK - y), UG)
  return [ET_X + x, h + 0.03, z]
}
const wiersz = (i: number) => 0.9 + i * 0.63 - 0.18

// ───────────────────────── nakładki ─────────────────────────

/** płytka z ustawieniem jako znak na obrazie (te same kolory co płytki przy drukarce) */
const Znak: React.FC<{ x: number; y: number; i: number; s?: number; kryc?: number }> = ({ x, y, i, s = 1, kryc = 1 }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: 330, height: 108, transform: `translate(0, -50%) scale(${s})`, transformOrigin: '0 50%', opacity: kryc, background: NIEB, color: BIEL, borderRadius: 14, fontFamily: FONT }}>
    <div style={{ position: 'absolute', left: 20, top: 12, fontSize: 27, fontWeight: 600, lineHeight: 1 }}>{NAZWY[i]}</div>
    <div style={{ position: 'absolute', left: 18, top: 41, fontSize: 60, fontWeight: 800, lineHeight: 1 }}>{MOJE[i]}</div>
  </div>
)
const PASKI = [7, 3, 4, 9, 3, 6, 4, 3, 10, 4, 3, 7, 5, 3, 8, 4, 6, 3, 4, 9, 3, 5]
/** umowny projekt etykiety: kartka z kodem i tekstem, pod nią te same ustawienia */
const Projekt: React.FC<{ x: number; z: (i: number) => number }> = ({ x, z }) => {
  let p = 0
  return (
    <div style={{ position: 'absolute', left: x, top: 214, width: 640, height: 700, background: BIEL, borderRadius: 26, boxShadow: '0 18px 46px rgba(19,32,43,.28)', fontFamily: FONT }}>
      <svg width={640} height={420} style={{ position: 'absolute', left: 0, top: 0 }}>
        <rect x={60} y={56} width={520} height={330} rx={16} fill="#EEF2F4" stroke="#B4C1CA" strokeWidth={4} />
        <rect x={96} y={92} width={250} height={26} rx={6} fill="#22303B" />
        <rect x={96} y={136} width={170} height={18} rx={6} fill="#93A3AE" />
        {PASKI.map((w, i) => {
          const a = 96 + p * 4
          p += w / 2 + 1.6
          return <rect key={i} x={a} y={184} width={w * 1.7} height={130} fill="#22303B" />
        })}
        <rect x={96} y={334} width={300} height={18} rx={6} fill="#93A3AE" />
      </svg>
      {[0, 1].map((i) => <Znak key={i} x={60} y={478 + i * 130} i={i} s={1} kryc={z(i)} />)}
    </div>
  )
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB } = kadry200(H)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)

  // ───── chwile ─────
  const OFF1 = T(1, 'gubi') - 0.06
  const ON1 = T(1, 'wyłączeniu') + 0.52
  const HOLD = T(2, 'przyciski') + 0.36
  const REL = HOLD + 2.1 // dwie sekundy
  const DR = [REL + 0.26, s3 + 1.15] // wychodzi etykieta
  const por = T(3, 'porównaj')
  const RES = s4 + 0.12 // niebieskie wracają do gniazd
  const kaz = T(4, 'każdy')
  const NAD = [T(4, 'zaczernienie') - 0.08, T(4, 'prędkość') - 0.06] // płytki programu wchodzą w gniazda
  const ste = T(5, 'sterowniku')
  const pro = T(5, 'projekcie')
  const KAR = [pro - 0.2, T(5, Z230 ? 'zmiany' : 'nie') - 0.12] // projekt etykiety
  const POW = Z230 ? T(5, 'zapisują') - 0.06 : T(5, 'drukarce') - 0.08
  const OFF2 = T(6, 'znikają') - 0.06
  const ON2 = T(6, 'dalej') + 0.36
  const num = T(6, 'numer')
  const FLG = T(6, 'gubi') - 0.1 // żółte zalanie od numeru oprogramowania
  const WER = T(6, 'siedemdziesiąt') - 0.1
  const PROB = WER + 0.34 // jeszcze raz: niebieskie wchodzą i znowu wypadają
  const OFF3 = T(6, 'albo') - 0.3
  const ON3 = OFF3 + 0.5
  const RAM = T(7, 'sterowniki') + 0.02 // rama z zatrzaskami wychodzi z ekranu
  const MOC = s8 + 0.5 // wyłączenie: zatrzaski trzymają
  const ON4 = s8 + 1.5
  const ZEL = s8 + 2.5 // zielone zalanie
  const got = T(8, 'gotowe')
  const OFF5 = T(9, 'znikają') - 0.08
  const ply = T(9, 'płyta')
  const zgl = T(9, 'zgłoś')

  // ───── komputer z prawej strony pamięci ─────
  const MON: V3 = [80, 0, -4]
  const MA = -0.13
  const M = monitorOkien(MON, MA)
  /** przesunięcie komputera w prawo, poza kadr (null = nie ma go w scenie) */
  const monX = (t: number): number | null => {
    if (t < s4 + 0.02 || t > MOC - 0.02 || (t > POW + 0.5 && t < s7 - 0.3)) return null
    if (t < POW - 0.1) return 105 * (1 - k(t, s4 + 0.04, s4 + 0.7, OUT))
    if (t < s6) return 105 * k(t, POW - 0.1, POW + 0.46, IN)
    return 105 * (1 - k(t, s7 - 0.26, s7 + 0.42, OUT)) + 105 * k(t, RAM + 0.5, MOC - 0.06, IN)
  }
  const POLA = [DRUK.zacz, DRUK.predk]
  const ZOL = [ste + 0.02, ste + 0.42] // w oknie: 18, potem 3.0
  const warstwy = (t: number) => {
    if (t > s7 - 1.6) return [{ img: 'strona-sterowniki', x: 0, y: -240 * k(t, T(7, 'stronie') - 0.1, T(7, 'zakładce') + 0.4, IO), w: STRONA.w }]
    const W = [warstwa(Z230 ? 'druk-zt230' : 'druk-zt220', DRUK)]
    if (t >= ZOL[0]) W.push(warstwa('druk-z18', DRUK))
    if (t >= ZOL[1]) W.push(warstwa('druk-p3', DRUK))
    return W
  }

  // ───── kamera ─────
  const W0 = { az: 8, el: 8, d: 124, cel: [13.6, 16.4, 0] as V3, fov: 28 }
  const DM = Z230 ? DP * 1.17 : DP * 1.3
  /** ZT230: niżej i dalej, żeby zmieściły się podpisy PAUSE, FEED, CANCEL i napis ZEBRA */
  const PK: V3 = Z230 ? [PB[0], PB[1] - 1.1, PB[2]] : PB
  const ETK: V3 = [4.1, 10, 20.6]
  const FW = naWydruku(4.3, wiersz(6))
  const K: Kl[] = [
    { t: 0, ...W0, az: 5, d: 130 },
    { t: OFF1, ...W0 },
    { t: ON1 + 0.3, ...W0, az: 9, d: 120 },
    { t: T(2, 'teraz') - 0.1, az: 13, el: 7, d: 70, cel: [25, 17, 6], fov: 28 },
    { t: T(2, 'przytrzymaj') - 0.12, az: 14, el: 7, d: 66, cel: [25.6, 16.9, 6], fov: 28 },
    { t: HOLD - 0.12, az: -5, el: 5, d: DM * 1.02, cel: PK, fov: 28 },
    { t: REL + 0.04, az: 2, el: 5, d: DM * 0.97, cel: PK, fov: 28 },
    { t: s3 + 0.42, az: 5, el: 50, d: 23.5, cel: ETK, fov: 32 },
    { t: por, az: 7, el: 52, d: 22.8, cel: ETK, fov: 32 },
    { t: s4 - 0.06, az: 9, el: 53, d: 22.3, cel: ETK, fov: 32 },
    { t: s4 + 0.72, az: 11, el: 9, d: 92, cel: [30, 14.6, 4], fov: 28 },
    { ...M.kam(T(4, 'komputerze') + 0.04, 880, 62, { az: -4 }) },
    { ...M.kam(kaz - 0.02, 880, 56, { az: -6 }) },
    { t: NAD[0] - 0.34, az: 5, el: 8, d: 124, cel: [52, 16.6, 0], fov: 28 },
    { t: s5 + 0.04, az: 3, el: 8, d: 117, cel: [53, 16.6, 0], fov: 28 },
    { ...M.kam(ste - 0.06, 1150, 52, { az: -5 }) },
    { ...M.kam(KAR[1] - 0.02, 1190, 49, { az: -8 }) },
    ...(Z230
      ? [
          { t: T(5, 'ekranie') - 0.06, az: 8, el: 7, d: 98, cel: [4, 15.4, 2] as V3, fov: 28 },
          { t: OFF2, az: 10, el: 7, d: 95, cel: [4, 15.4, 2] as V3, fov: 28 },
        ]
      : [
          { t: POW + 0.22, az: 9, el: 8, d: 104, cel: [17, 15.6, 2] as V3, fov: 28 },
          { t: OFF2, az: 10, el: 8, d: 100, cel: [17, 15.6, 2] as V3, fov: 28 },
        ]),
    { t: ON2 + 0.1, az: 9, el: 9, d: 97, cel: [16, 15.4, 3], fov: 28 },
    { t: T(6, 'etykiecie') + 0.1, az: 10, el: 48, d: 23, cel: [ETK[0] - 1.6, ETK[1], ETK[2]], fov: 32 },
    { t: num + 0.2, az: 6, el: 54, d: 15.5, cel: [FW[0] + 0.2, FW[1], FW[2] - 0.6], fov: 32 },
    { t: FLG, az: 3, el: 54, d: 14.4, cel: [FW[0] + 0.2, FW[1], FW[2] - 0.6], fov: 32 },
    { t: WER - 0.02, ...W0, d: 122 },
    { t: s7 - 0.2, ...W0, az: 11, d: 117 },
    { ...M.kam(T(7, 'oprogramowanie') + 0.1, 920, 74, { az: -2, fov: 27 }) },
    { ...M.kam(T(7, 'stronie'), 920, 62, { az: -5, fov: 27 }) },
    { ...M.kam(RAM - 0.04, 920, 59, { az: -7, fov: 27 }) },
    { t: RAM + 0.62, az: 4, el: 8, d: 118, cel: [46, 16, 0], fov: 28 },
    { t: MOC - 0.04, az: 9, el: 8, d: 102, cel: [19, 15.6, 2], fov: 28 },
    { t: ZEL - 0.04, az: 11, el: 8, d: 92, cel: [21, 15.4, 3], fov: 28 },
    { t: ZEL + 0.62, ...W0, az: 9, d: 122 },
    { t: s9 + 0.06, ...W0, az: 11, d: 118 },
    { t: T(9, 'uszkodzona') + 0.1, az: 14, el: 7, d: 74, cel: [25, 17, 6], fov: 28 },
    { t: ply + 0.1, az: 15, el: 7, d: 66, cel: [26.4, 17.4, 6], fov: 28 },
    { t: zgl + 0.4, az: 16, el: 7, d: 62, cel: [27, 17.4, 6], fov: 28 },
  ]
  const kam = (t: number) => lot(t, K, { dryf: 0.5 })
  /** cień obejmuje drukarkę razem z pamięcią i komputerem */
  const cn = (c: Kadr) => {
    const x = k(odl(c), 26, 92, (v) => v)
    return { cienR: lerp(13, 74, x), cienCel: lerp3(c.cel, [Math.max(20, c.cel[0]), 12, 2], x) }
  }

  // ───── ustawienia w gniazdach ─────
  const po = (a: number, i: number, dl = 0.09) => a + i * dl
  const FM = [0, 1, 2].map((i): Faza[] => [
    i ? [i === 1 ? -0.16 : 0.34, 'zPrawej'] : [-9, 'gniazdo'],
    [po(OFF1 + 0.1, i), 'spada'],
    [po(RES, i), 'wstaje'],
    ...(i < 2 ? ([[NAD[i] - 0.34, 'spada'], [po(POW, i), 'wstaje']] as Faza[]) : []),
    [po(OFF2 + 0.06, i), 'spada'],
    [po(PROB, i), 'wstaje'],
    [po(OFF3 + 0.06, i), 'spada'],
    [po(RAM - 0.1, i), 'wstaje'],
    [po(OFF5 + 0.2, i), 'spada'],
  ])
  const FS = [0, 1, 2].map((i): Faza[] => [
    [po(ON1 + 0.04, i), 'zPrawej'],
    [po(RES - 0.12, i), 'wPrawo'],
    [po(ON2 + 0.02, i), 'zPrawej'],
    [po(PROB - 0.14, i), 'wPrawo'],
    [po(ON3 - 0.04, i), 'zPrawej'],
    [po(RAM - 0.24, i), 'wPrawo'],
  ])
  const FP = [0, 1].map((i): Faza[] => [[NAD[i] - 0.6, 'zEkranu'], [po(POW - 0.12, i), 'wPrawo']])
  const POCZ = POLA.map((p) => M.srodek(DRUK, p))

  // ───── stan drukarki ─────
  const okres = (t: number): { on: boolean; dt: number } => {
    if (t < OFF1) return { on: true, dt: 9 }
    if (t < ON1) return { on: false, dt: 0 }
    if (t < OFF2) return { on: true, dt: t - ON1 }
    if (t < ON2) return { on: false, dt: 0 }
    if (t < OFF3) return { on: true, dt: t - ON2 }
    if (t < ON3) return { on: false, dt: 0 }
    if (t < MOC) return { on: true, dt: t - ON3 }
    if (t < ON4) return { on: false, dt: 0 }
    if (t < OFF5) return { on: true, dt: t < ZEL ? 1 : 9 }
    return { on: false, dt: 0 }
  }
  const KLIKI = [0, 1, 2].map((n) => T(5, Z230 ? 'zmiany' : 'nie') + 0.42 + n * 0.22)
  const RDY18: StanLcd = { b: 'V72.18.4Z' }
  const stan = (d: Drukarka, t: number) => {
    const o = okres(t)
    panel(d, !o.on ? CIEMNA : t > ON4 && t < ZEL ? WSZYSTKIE : o.dt > 8 ? GOTOWA : poWlaczeniu200(o.dt))
    if (Z230) d.lcd(!o.on || o.dt < 0.35 ? null : o.dt < 2.6 ? { logo: true } : t > KLIKI[0] - 0.5 && t < OFF2 ? poz('DARKNESS', `${15 + KLIKI.filter((a) => t >= a + 0.06).length}.0`) : t > ZEL ? { b: 'V72.19.6Z' } : RDY18)
    d.dod.wlacznik(o.on ? 1 : 0)
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
  }

  // ───── słowa ─────
  const ref = (t: number) => lot(t, K, { dryf: 0 })
  const w1 = haslo({ tx: H.w, ref: ref(OFF1), gora: GORA200, szer: 0.62 })
  const w2 = haslo({ tx: '72.18.4', ref: ref(WER + 0.2), gora: GORA200, szer: 0.62 })
  const w3 = haslo({ tx: 'GOTOWE', ref: ref(got), gora: GORA200, szer: 0.66 })
  const okno = (t: number, a: number, b: number) => k(t, a, a + 0.16) * (1 - k(t, b - 0.14, b))
  const wjazd = (t: number, a: number) => ({ dy: -0.9 * (1 - k(t, a, a + 0.28, OUT)) })

  type Kol = 'j' | 'n' | 'y' | 'z'
  const TLA: Record<Kol, string | null> = { j: null, n: NOC, y: ZOLTE, z: ZIEL }
  const film3 = (kol: Kol): Poza => (d, t) => {
    const c = kam(t)
    stan(d, t)
    wydruk(d, t < DR[0] ? 0 : PCALE * k(t, DR[0], DR[1], (v) => v))
    const h = trzymaj(t, HOLD, REL)
    d.wcisnij(KL.feed, h)
    d.wcisnij(KL.cancel, h)
    if (Z230) for (const a of KLIKI) if (Math.abs(t - a) < 0.5) d.wcisnij(KL.wGore, wcis(t, a))
    const p = pamiec(d)
    p.postaw()
    // przy wyłączeniu zamknięte zatrzaski trzymają: płytki tylko drgną
    const dr = 0.35 * drga(t, MOC + 0.12, 6, 13)
    p.moje.forEach((x, i) => x.ustaw(miejsce(FM[i], i, t), dr * (i % 2 ? -1 : 1)))
    p.stare.forEach((x, i) => x.ustaw(miejsce(FS[i], i, t)))
    p.prog.forEach((x, i) => x.ustaw(miejsce(FP[i], i, t, POCZ[i])))
    if (t > RAM) p.nalozRame(k(t, RAM, RAM + 0.78, (v) => v), M.p(920, 560), MA, (i) => k(t, MOC + i * 0.05, MOC + 0.1 + i * 0.05, IN) * (1 - k(t, OFF5 + 0.1 + i * 0.05, OFF5 + 0.22 + i * 0.05, OUT)))
    const mx = monX(t)
    if (mx !== null) d.op.pokazMonitor([MON[0] + mx, 0, MON[2]], MA, { warstwy: warstwy(t) })
    if (t < s2 + 1) w1(d, c, 1 - k(t, s2 - 0.1, s2 + 0.2), kol === 'n' ? BIEL : TUSZ)
    if (kol === 'y') w2(d, c, okno(t, WER, s7 - 0.12), TUSZ, wjazd(t, WER))
    if (kol === 'z') w3(d, c, okno(t, got - 0.1, OFF5 + 0.1), BIEL, wjazd(t, got - 0.1))
    const tlo = TLA[kol]
    return { kadr: c, ust: tlo ? zalane(tlo, cn(c)) : jasno(cn(c)) }
  }
  const [PJ, PN, PY, PZ] = (['j', 'n', 'y', 'z'] as Kol[]).map(film3)
  const wejscie = (a: number, p: V3, dl = 0.42) => (Z230 ? { sc: polami(a, p, kam, dl) } : { krag: { p, dl } })

  // ═════ 1. Ustawienia w gniazdach; drukarka gaśnie, kadr razem z nią, płytki wypadają; po włączeniu wjeżdżają stare ═════
  B.ujecie({ od: 0, poza: PJ })
  B.ujecie({ od: OFF1, doo: ON1 + 0.42, krag: { p: LED(0), dl: 0.3 }, poza: PN })
  B.ujecie({ od: ON1, krag: { p: LED(0), dl: 0.4 }, poza: PJ })
  B.dz('klik', 0.12, 0.7)
  B.dz('klik', 0.62, 0.8)
  B.dz('przelacznik', OFF1, 1)
  const upadek = (a: number, n: number[] = [0, 1, 2]) => n.forEach((i) => B.dz('uderzenie', po(a, i) + 0.17 + [0.3, 0.24, 0.17][i], 0.75 - i * 0.12))
  const wsuniete = (a: number, g = 0.7, n: number[] = [0, 1, 2]) => n.forEach((i) => B.dz('klik', po(a, i) + 0.4, g))
  upadek(OFF1 + 0.1)
  B.dz('lampka', ON1, 0.8)
  B.dz('wysun', ON1 + 0.1, 0.5)
  wsuniete(ON1 + 0.04, 0.6)

  // ═════ 2. Co drukarka ma w pamięci; FEED i CANCEL przez dwie sekundy ═════
  B.napis('wartości w pamięci', T(2, 'teraz') - 0.1, T(2, 'przytrzymaj') + 0.02)
  for (const i of [KL.feed, KL.cancel]) B.R.push({ i, od: HOLD, doo: REL, poza: PJ })
  const NP = { x: 1420 }
  B.napis('FEED + CANCEL', T(2, 'wysuwu') - 0.24, T(2, 'dwie') - 0.14, NP)
  B.napis('2 sekundy', T(2, 'dwie') - 0.06, REL - 0.02, NP)
  B.dz('szum', T(2, 'przytrzymaj') + 0.2, 0.4)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', HOLD + 1, 0.4)
  B.dz('klik', HOLD + 2, 0.6)

  // ═════ 3. Wychodzi etykieta z ustawieniami; obok niej wartości użytkownika ═════
  B.dz('druk', DR[0], 0.55, { dl: DR[1] - DR[0] })
  const ZN = [0, 1, 2].map((i) => por + 0.04 + i * 0.2)
  B.N.push({
    od: por - 0.1,
    doo: s4 + 0.02,
    poza: PJ,
    el: (t, c) => (
      <>
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {ZN.map((a, i) => {
            const [x, y] = naEkran(c, naWydruku(9.35, wiersz(i)))
            const u = k(t, a + 0.18, a + 0.4, OUT) * (1 - k(t, s4 - 0.22, s4 - 0.08))
            const [X, Y] = [1500, 330 + i * 150]
            const m = x + 40 + (2 - i) * 26
            return u > 0.04 && <path key={i} d={`M${x} ${y}H${m}L${m + 60} ${Y}H${X}`} fill="none" stroke={NIEB} strokeWidth={6} strokeLinejoin="round" pathLength={1} strokeDasharray={`${u} 2`} />
          })}
        </svg>
        {ZN.map((a, i) => <Znak key={i} x={lerp(2000, 1500, k(t, a, a + 0.34, OUT)) + 520 * k(t, s4 - 0.26 + i * 0.03, s4 - 0.02, IN)} y={330 + i * 150} i={i} />)}
      </>
    ),
  })
  B.napis('twoje ustawienia', T(3, 'swoimi') - 0.2, s4 - 0.16, { x: 1600 })
  ZN.forEach((a) => B.dz('klik', a + 0.2, 0.6))

  // ═════ 4. Komputer: program wbija w gniazda swoje wartości ═════
  B.napis('program w komputerze', T(4, 'program') + 0.06, kaz - 0.1)
  B.napis('każdy wydruk może je nadpisać', kaz + 0.06, NAD[0] - 0.1)
  B.dz('szum', s4 + 0.1, 0.5)
  wsuniete(RES, 0.6)
  POLA.forEach((p, i) => {
    B.N.push({ od: T(4, 'komputerze') - 0.1 + i * 0.12, doo: NAD[0] - 0.4, poza: PJ, el: (t, c) => <Obwod t={t} od={T(4, 'komputerze') - 0.1 + i * 0.12} doo={NAD[0] - 0.4} kadr={c} P={M.rogi(DRUK, p)} kol={ZOLTE} ods={9} /> })
    B.dz('wysun', NAD[i] - 0.55, 0.6)
    B.dz('uderzenie', NAD[i], 0.9)
  })
  upadek(NAD[0] - 0.34, [0])
  B.dz('uderzenie', NAD[1] + 0.07, 0.6)

  // ═════ 5. Ta sama wartość w sterowniku, w projekcie i w drukarce ═════
  B.napis('w sterowniku', ste - 0.1, pro - 0.12)
  B.napis('i w projekcie etykiety', pro - 0.04, KAR[1] + 0.08)
  POLA.forEach((p, i) => {
    B.N.push({ od: ZOL[i] - 0.04, doo: KAR[1] + 0.06, poza: PJ, el: (t, c) => <Obwod t={t} od={ZOL[i] - 0.04} doo={KAR[1] + 0.06} kadr={c} P={M.rogi(DRUK, p)} kol={NIEB} ods={9} /> })
    B.dz('klik', ZOL[i], 0.9)
  })
  B.N.push({
    od: KAR[0],
    doo: KAR[1] + 0.4,
    el: (t) => <Projekt x={lerp(1990, 1190, k(t, KAR[0], KAR[0] + 0.4, OUT)) + 900 * k(t, KAR[1], KAR[1] + 0.36, IN)} z={(i) => k(t, KAR[0] + 0.3 + i * 0.12, KAR[0] + 0.4 + i * 0.12)} />,
  })
  B.dz('wysun', KAR[0] + 0.1, 0.7)
  B.dz('klik', KAR[0] + 0.36, 0.6)
  B.dz('klik', KAR[0] + 0.48, 0.6)
  if (Z230) {
    const a = T(5, 'zmiany') - 0.1
    lcdObok(B, {
      a,
      b: OFF2 - 0.06,
      h: [[-9, poz('DARKNESS', '15.0')], ...KLIKI.map((x, n): [number, StanLcd] => [x + 0.06, poz('DARKNESS', `${16 + n}.0`)])],
      poza: PJ,
      x: 36,
      y: 330,
      w: 420,
      powrot: false,
      wDl: 0.4,
    })
    for (const x of KLIKI) {
      B.R.push({ i: KL.wGore, od: x - 0.08, doo: x + 0.12, poza: PJ })
      B.dz('dotyk', x, 0.8)
    }
    B.napis('zapisują się same', POW - 0.02, OFF2 + 0.02)
  } else B.napis('nie tylko w drukarce', T(5, 'nie') + 0.02, OFF2 + 0.02)
  wsuniete(POW, 0.8, [0, 1])

  // ═════ 6. Znikają dalej: numer oprogramowania na tej samej etykiecie; od niego żółte zalanie ═════
  B.ujecie({ od: OFF2, doo: ON2 + 0.42, krag: { p: LED(0), dl: 0.3 }, poza: PN })
  B.ujecie({ od: ON2, krag: { p: LED(0), dl: 0.4 }, poza: PJ })
  B.dz('przelacznik', OFF2, 1)
  upadek(OFF2 + 0.06)
  B.dz('lampka', ON2, 0.7)
  wsuniete(ON2 + 0.02, 0.5)
  B.dz('szum', T(6, 'sprawdź') + 0.2, 0.4)
  const ZAK = num + 0.08
  B.N.push({
    od: ZAK,
    doo: FLG + 0.42,
    poza: PJ,
    el: (t, c) => {
      const u = k(t, ZAK, ZAK + 0.5, IO)
      const [y0, y1] = [wiersz(6) - 0.34, wiersz(6) + 0.34]
      const g = Array.from({ length: 13 }, (_, j) => naEkran(c, naWydruku(lerp(0.42, lerp(0.42, 8.55, u), j / 12), y0)))
      const b = Array.from({ length: 13 }, (_, j) => naEkran(c, naWydruku(lerp(0.42, lerp(0.42, 8.55, u), 1 - j / 12), y1)))
      return u > 0.01 ? <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, mixBlendMode: 'multiply' }}><path d={`M${[...g, ...b].map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} fill={ZOLTE} /></svg> : null
    },
  })
  B.napis('numer oprogramowania', num - 0.02, FLG - 0.02)
  B.dz('nasun', ZAK, 0.7)
  B.ujecie({ od: FLG, doo: s7 + 0.5, ...wejscie(FLG, FW), poza: PY })
  B.dz('lampka', FLG, 1)
  B.dz('uderzenie', FLG + 0.08, 0.8)
  B.dz('uderzenie', WER + 0.08, 0.9)
  wsuniete(PROB, 0.6)
  B.napis('albo wcześniejsza', T(6, 'albo') - 0.02, s7 - 0.14, { x: 330, y: 930 })
  upadek(OFF3 + 0.06)
  wsuniete(ON3 - 0.04, 0.5)

  // ═════ 7. Nowsze oprogramowanie: z komputera wychodzi rama z zatrzaskami i nakłada się na pamięć ═════
  B.ujecie({ od: s7 - 0.1, krag: { p: M.p(920, 540), dl: 0.42 }, poza: PJ })
  B.napis('nowsze oprogramowanie', T(7, 'nowsze') + 0.02, T(7, 'program') - 0.08)
  B.napis('ZDownloader', T(7, 'program') + 0.02, T(7, 'naszej') - 0.12)
  B.napis('serwis-zebry.pl/sterowniki', T(7, 'naszej') - 0.02, RAM - 0.02)
  B.dz('szum', s7 + 0.2, 0.5)
  B.dz('klik', T(7, 'program'), 0.5)
  B.dz('szum', T(7, 'zakładce'), 0.3)
  B.dz('wysun', RAM + 0.1, 0.7)
  wsuniete(RAM - 0.1, 0.5)
  B.dz('kaseta', RAM + 0.74, 0.9)

  // ═════ 8. Próba: drukarka gaśnie, zatrzaski trzymają; po włączeniu zielone zalanie, ustawienia na miejscu ═════
  B.ujecie({ od: MOC, doo: ZEL + 0.5, krag: { p: LED(0), dl: 0.3 }, poza: PN })
  B.napis('wyłącz', T(8, 'wyłącz') - 0.1, MOC + 0.86)
  B.napis('włącz', ON4 - 0.1, ZEL + 0.02)
  B.dz('przelacznik', MOC, 1)
  for (const i of [0, 1, 2]) B.dz('dzwignia', MOC + 0.06 + i * 0.05, 0.6)
  B.dz('przelacznik', ON4, 1)
  B.dz('prad', ON4 + 0.1, 0.35)
  B.ujecie({ od: ZEL, doo: OFF5 + 0.4, ...wejscie(ZEL, LED(0)), poza: PZ })
  B.napis('ustawienia zostały', ZEL + 0.1, got - 0.32)
  B.dz('lampka', ZEL, 1)
  B.dz('uderzenie', ZEL + 0.06, 1)
  B.dz('uderzenie', got - 0.02, 0.9)

  // ═════ 9. Znikają dalej: zatrzaski puszczają, gniazda zostają puste; płyta główna ═════
  B.ujecie({ od: OFF5, krag: { p: LED(0), dl: 0.32 }, poza: PN })
  B.dz('przelacznik', OFF5, 0.9)
  upadek(OFF5 + 0.2)
  const SR: V3 = naReg(0, YG[1], 1)
  B.N.push({
    od: ply - 0.1,
    doo: zgl - 0.02,
    poza: PN,
    el: (t, c) => {
      const [x, y] = naEkran(c, SR)
      const u = k(t, ply - 0.08, ply + 0.2, SPR) * (1 - k(t, zgl - 0.2, zgl - 0.04, IN))
      return u > 0.02 ? <Uklad x={x} y={y} s={1.15 * u} /> : null
    },
  })
  B.napis('płyta główna', ply + 0.02, zgl - 0.06)
  B.dz('prasa', ply + 0.06, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: SR })
  return q
}

export const Zt220NieZapisujeUstawien = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z18', 'druk-p3', 'strona-sterowniki'])
export const Zt230NieZapisujeUstawien = utworzFilm('ZT230', film, ['druk-zt230', 'druk-z18', 'druk-p3', 'strona-sterowniki'])
