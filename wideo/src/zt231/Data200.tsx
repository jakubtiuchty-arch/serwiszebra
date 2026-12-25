import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, drga, k, lerp } from '../hc100/wspolne'
import { Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { CZERW, IOQ, SPR, jasno, lerp3, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { Uklad } from './Start200'
import { CIEMNA, GORA200, GOTOWA, KL, PODK, kadry200, polami } from './Zestaw200'
import { zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import { ET_X, SKOK, plotno, tekstura, tor, type Drukarka } from './model'
import { ZIEL, bl, cien, haslo, odl, panel, poWlaczeniu200, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// Miga trzecia dioda (DATA), a nic się nie drukuje (ZT220 i ZT230).
// Motyw: strumień znaków. Z komputera po prawej wychodzą trzy rzędy stojących znaków i biegną w lewo, prosto do drukarki. Póki drukarka
// ich nie rozumie, rzędy stoją i zamieniają się w znaki zapytania. Po sprawdzeniu sterownika znaki obracają się w ZPL, w trybie testowym
// wychodzą z drugiej strony jako szesnastkowy wydruk, a na końcu cały rozkaz od ^XA do ^XZ wpada do drukarki i wychodzi z niej etykieta.

const BIEL = '#FFFFFF'
const TUSZ_ = '#13202B'
const NOC = '#263440' // tło, gdy dane stoją: dioda DATA miga, ale to nie błąd ani gotowość, więc bez koloru stanu

// ───────────────────────── stanowisko i znaki ─────────────────────────

const MON: V3 = [101, 0, -8]
const MA = -0.12
const M = monitorOkien(MON, MA)
const EM = 6.7 // wielkość pisma w cm
const P = 4.05 // odstęp znaków
const YR = [23.4, 14.2, 5] // środki rzędów
const ZR = -24 // rzędy biegną za drukarką, tam gdzie kabel
const LEWA = 14.6 // pierwszy znak stojący przy drukarce
const PRAWA = 93 // tu znaki są jeszcze za monitorem

/** język drukarki biurowej (PCL): zwykłe rozkazy, których ZT200 nie zna */
const OBCE = ['<ESC>E<ESC>&l1X<ESC>&l26A', '<ESC>*p150x300Y<ESC>(s0p10h', '<ESC>*b240W<ESC>*rB<ESC>&l0H']
/** rozkaz etykiety z modelu: PALETA 0417, kod 041722310098, A12 */
const ZPL = ['^XA^FO40,30^A0N,60^FDPALETA 0417^FS', '^FO40,130^BY3^BCN,120^FD041722310098^FS', '^FO430,30^A0N,60^FDA12^FS^PQ1^XZ']
const MOJE = ['DARKNESS  +18.0', 'PRINT SPEED 3.0', 'TEAR OFF   +020']

type Zn = { ch: string; x: number; y: number; z?: number; ry?: number; rx?: number; sk?: number }
class Znaki {
  private geo = new Map<string, THREE.BufferGeometry>()
  private atlas: Map<string, [number, number]> = new Map()
  private mat: Record<string, THREE.MeshBasicMaterial> = {}
  private tx: THREE.CanvasTexture
  private glebia: THREE.MeshDepthMaterial
  private M: THREE.Mesh[] = []
  constructor(private d: Drukarka) {
    const Z = [...new Set([...OBCE, ...ZPL, ...MOJE, '?'].join(''))].filter((c) => c !== ' ')
    const [W, H, N] = [140, 260, 12]
    const q = plotno(W * N, H * Math.ceil(Z.length / N))
    const c = q.getContext('2d')!
    c.fillStyle = '#FFFFFF'
    c.font = '700 200px Menlo, Consolas, monospace'
    c.textAlign = 'center'
    Z.forEach((z, i) => {
      const [a, b] = [i % N, Math.floor(i / N)]
      c.fillText(z, (a + 0.5) * W, b * H + 194)
      this.atlas.set(z, [a, b])
    })
    this.tx = tekstura(q)
    this.uv = (z) => {
      const [a, b] = this.atlas.get(z)!
      return [(a * W + 1) / q.width, 1 - ((b + 1) * H - 1) / q.height, ((a + 1) * W - 1) / q.width, 1 - (b * H + 1) / q.height]
    }
    this.wym = [((W - 2) / 200) * EM, ((H - 2) / 200) * EM, ((194 - 73 - H / 2) / 200) * EM]
    this.glebia = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tx, alphaTest: 0.5, side: THREE.DoubleSide })
    d.poZeruj.push(() => this.ukryj())
  }
  private uv: (z: string) => [number, number, number, number]
  private wym: [number, number, number]
  ukryj() {
    this.M.forEach((m) => (m.visible = false))
  }
  private ksztalt(z: string) {
    let g = this.geo.get(z)
    if (!g) {
      const [w, h, dy] = this.wym
      g = new THREE.PlaneGeometry(w, h).translate(0, dy, 0) // początek układu: środek wersalika
      const [a, b, c, e] = this.uv(z)
      const u = g.attributes.uv as THREE.BufferAttribute
      u.setXY(0, a, e)
      u.setXY(1, c, e)
      u.setXY(2, a, b)
      u.setXY(3, c, b)
      this.geo.set(z, g)
    }
    return g
  }
  ustaw(L: Zn[], kol: string) {
    const mt = (this.mat[kol] ??= new THREE.MeshBasicMaterial({ color: kol, map: this.tx, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, toneMapped: false }))
    L = L.filter((z) => z.ch !== ' ')
    while (this.M.length < L.length) {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), mt)
      m.customDepthMaterial = this.glebia
      m.castShadow = true
      m.frustumCulled = false
      this.d.g.add(m)
      this.M.push(m)
    }
    this.M.forEach((m, i) => {
      const z = L[i]
      m.visible = !!z && (z.sk ?? 1) > 0.02
      if (!z) return
      m.geometry = this.ksztalt(z.ch)
      m.material = mt
      m.position.set(z.x, z.y, z.z ?? ZR)
      m.rotation.set(z.rx ?? 0, z.ry ?? 0, 0)
      m.scale.setScalar(z.sk ?? 1)
    })
  }
}
const WL = new WeakMap<Drukarka, Znaki>()
const znaki = (d: Drukarka) => {
  let z = WL.get(d)
  if (!z) WL.set(d, (z = new Znaki(d)))
  return z
}
/** znak obraca się i zmienia w inny */
const obrot = (t: number, a: number, z1: string, z2: string): { ch: string; ry: number } => {
  const u = k(t, a, a + 0.24, IO)
  return u < 0.5 ? { ch: z1, ry: Math.PI * u } : { ch: z2, ry: Math.PI * (u - 1) }
}

// ───────────────────────── wydruki ─────────────────────────

/** wydruk trybu testowego: odebrane znaki i pod nimi ich kody szesnastkowe */
const HEX: Nadruk[] = (() => {
  const T = ZPL.join('')
  const N = 12
  const W = Array.from({ length: 12 }, (_, i) => T.slice(i * N, (i + 1) * N))
  return [0, 1].map((e): Nadruk => (c, s) => {
    c.fillStyle = '#15171A'
    c.textAlign = 'left'
    c.font = `700 ${0.44 * s}px Menlo, Consolas, monospace`
    W.slice(e * 4, e * 4 + 4).forEach((w, i) =>
      [...w].forEach((z, j) => {
        const x = (0.62 + j * 0.775) * s
        const y = (0.86 + i * 1.17) * s
        c.fillText(z, x + 0.13 * s, y)
        c.fillText(z.charCodeAt(0).toString(16).toUpperCase(), x, y + 0.5 * s)
      })
    )
  })
})()
const UG = 0.6
const GL = -1.75
/** etykiety z trybu testowego: p = ile cm wyszło; oder = od ilu sekund odłączone od drukarki */
const szesnastkowe = (d: Drukarka, p: number, oder: number) => {
  const tasma = wlasnaTasma(d, 'zt200-hex', () => HEX)
  const kon = -0.2 + p
  if (oder <= 0) {
    d.etykiety({ posuw: p, wystaje: kon, druk: 'puste', ugiecie: UG })
    const e = kon - 1.55 * (1 - k(p, 0, 1.2, (v) => v))
    if (e < kon - 0.01) d.wydruk.ustaw(Math.max(GL, e), kon, (s) => tor(s, UG), ET_X, p, 'puste')
    else d.wydruk.g.visible = false
    if (e > GL + 0.01) tasma.ustaw(GL, e, (s) => tor(s, UG), ET_X, p + 0.001, 'druk')
    return
  }
  d.etykiety({ posuw: 0, wystaje: -0.2, druk: 'puste', ugiecie: UG })
  if (oder > 0.6) return
  tasma.ustaw(-0.1, kon, (s) => tor(s, UG), ET_X, p + 0.001, 'druk')
  const u = oder
  tasma.g.position.set(0, -170 * u * u, 26 * u)
  tasma.g.rotation.set(0.5 * u, 0, 0)
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB, ED } = kadry200(H)
  const ZL = zlacza(H.w)
  const [W, U] = [ZL.wlacznik, ZL.usb]
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)

  // ───── chwile ─────
  const FL1 = T(1, 'miga') - 0.04 // kadr ciemnieje od diody DATA
  const NIC = T(1, 'nic') - 0.06
  const JAM = T(2, 'nie') - 0.04 // rzędy stają
  const ZP0 = T(3, 'pe') - 0.06 // znaki obracają się w ZPL
  const PL1 = s4 + 0.06 // i ruszają do drukarki
  const DRH = [T(4, 'wychodzą') - 0.22, T(4, 'liter') + 0.34] // szesnastkowy wydruk
  const ODR = T(4, 'testowy') + 0.38
  const WI1 = [T(4, 'wyłącz') - 0.12, s5 - 0.12] // widok w dwóch wierszach
  const OFF1 = T(4, 'drukarkę') + 0.22
  const ON1 = T(4, 'ją') + 0.02
  const HOLD1 = T(5, 'pauzy') - 0.06
  const REL1 = s6 - 0.4
  const FL2 = T(6, 'nic') - 0.08
  const WI2 = [T(6, 'wyłącz') - 0.1, s7 - 0.06]
  const OFF2 = T(6, 'drukarkę') + 0.22
  const HOLD2 = T(6, 'wysuwu') - 0.04
  const ON2 = T(6, 'dioda') + 0.04 - 2 // pierwsza dioda gaśnie dwie sekundy po włączeniu
  const ZGA = ON2 + 2
  const REL2 = ZGA + 0.2
  const SPA = T(7, 'kasuje') + 0.16 // ustawienia się przewracają
  const HOLD3 = T(7, 'pauzy') - 0.04
  const REL3 = HOLD3 + 2.1
  const SEND = s8 + 0.14
  const MOC = s8 + 0.5
  const XZ = T(8, 'wyszła') - 0.16 // ^XZ wpada do drukarki
  const DR8 = [XZ - 0.02, XZ + 0.5]
  const got = T(8, 'gotowe')
  const FL3 = T(9, 'miga') - 0.14
  const pro = T(9, 'projekcie')
  const ele = T(9, 'elektronice')
  const zgl = T(9, 'zgłoś')

  // ───── kamera ─────
  const W0 = { az: 3, el: 6, d: 134, cel: [28, 19, 0] as V3, fov: 28 }
  const DM = Z230 ? DP * 1.19 : DP * 1.3
  const PK: V3 = Z230 ? [PB[0], PB[1] - 0.5, PB[2]] : PB
  const DIO = { el: 5, d: Z230 ? 17.5 : 13.6, cel: (Z230 ? [ED[0], ED[1] + 0.2, ED[2]] : [ED[0], ED[1] - 0.5, ED[2]]) as V3, fov: 28 }
  const TYT = M.p(DRUK.x + (430 * DRUK.w) / 2400, DRUK.y + 20) // tytuł okna sterownika
  const ETK: V3 = [2.6, 9.6, 21]
  const LUKA: V3 = [LEWA + 14 * P, YR[2], ZR] // tu brakuje ostatniego znaku
  const K: Kl[] = [
    { t: 0, ...W0, d: 139 },
    { t: FL1, ...W0, d: 132 },
    { t: NIC - 0.02, ...W0, d: 128 },
    { t: T(1, 'się') + 0.24, az: 16, el: 15, d: 50, cel: [1.4, 13, 19], fov: 28 },
    { t: s2 - 0.16, az: 13, el: 14, d: 46, cel: [1.2, 13.2, 19], fov: 28 },
    { t: s2 + 0.36, az: -5, ...DIO },
    { t: T(2, 'komputer') - 0.18, az: 3, ...DIO, d: DIO.d * 0.94 },
    { t: T(2, 'coś') + 0.12, az: 0, el: 7, d: 100, cel: [70, 18, -8], fov: 28 },
    { t: T(2, 'ale') - 0.02, az: -4, el: 7, d: 92, cel: [68, 18, -8], fov: 28 },
    { t: JAM - 0.04, az: 2, el: 6, d: 112, cel: [22, 17, 0], fov: 28 },
    { t: s3 - 0.02, ...W0, d: 120, cel: [27, 17.8, 0] },
    { ...M.kam(T(3, 'sterownik') + 0.06, 900, 68, { az: -7 }) },
    { t: T(3, 'modelu') - 0.12, az: -7, el: 1, d: 23, cel: [TYT[0], TYT[1] - 0.9, TYT[2]], fov: 28 },
    { t: ZP0 - 0.02, az: -4, el: 1, d: 20, cel: [TYT[0] + 0.6, TYT[1] - 0.7, TYT[2]], fov: 28 },
    { t: ZP0 + 0.62, ...W0, d: 126 },
    { t: PL1 + 0.42, ...W0, d: 120, cel: [26, 18.4, 0] },
    { t: DRH[0] + 0.34, az: 5, el: 44, d: 30, cel: ETK, fov: 32 },
    { t: T(4, 'tryb'), az: 7, el: 48, d: 26, cel: ETK, fov: 32 },
    { t: WI1[0], az: 8, el: 49, d: 25, cel: ETK, fov: 32 },
    { t: WI1[0] + 0.7, az: -6, el: 5, d: DM * 1.12, cel: PK, fov: 28 },
    { t: s5 + 0.1, az: -7, el: 5, d: DM * 1.06, cel: PK, fov: 28 },
    { t: s6 - 0.16, az: 1, el: 5, d: DM * 0.97, cel: PK, fov: 28 },
    { t: s6 + 0.14, az: 2, el: 6, d: 84, cel: [10, 17, 4], fov: 28 },
    { t: FL2 + 0.36, ...W0, d: 136 },
    { t: WI2[0] + 0.3, ...W0, d: 128 },
    { t: WI2[1] - 0.3, ...W0, d: 134 },
    { t: T(7, 'ustawienia') + 0.34, ...W0, d: 122, cel: [30, 16.4, 0] },
    { t: T(7, 'skalibruj') + 0.14, az: 13, el: 13, d: 66, cel: [1, 14, 12], fov: 28 },
    { t: T(7, 'nowa') + 0.1, az: 10, el: 12, d: 60, cel: [0, 14.2, 13], fov: 28 },
    { t: HOLD3 - 0.12, az: -6, el: 5, d: DM * 1.03, cel: PK, fov: 28 },
    { t: s8 - 0.12, az: 1, el: 5, d: DM * 0.98, cel: PK, fov: 28 },
    { t: MOC - 0.02, ...W0, d: 122 },
    { t: XZ, ...W0, d: 130 },
    { t: got - 0.1, az: 22, el: 13, d: 121, cel: [0.6, 17.2, 0], fov: 28 },
    { t: s9 + 0.16, az: 26, el: 13, d: 118, cel: [0.6, 17.2, 0], fov: 28 },
    { t: FL3 + 0.5, ...W0, d: 128, cel: [30, 18, 0] },
    { t: T(9, 'błąd') - 0.04, ...W0, d: 122, cel: [32, 17.6, 0] },
    { t: pro + 0.1, az: -2, el: 6, d: 73, cel: [LUKA[0] - 9, 12.6, ZR], fov: 28 },
    { t: T(9, 'albo') - 0.06, az: -4, el: 6, d: 68, cel: [LUKA[0] - 7, 12.4, ZR], fov: 28 },
    { t: ele + 0.16, az: 40, el: 9, d: 88, cel: [6, 15, 0], fov: 28 },
    { t: zgl + 0.4, az: 46, el: 8, d: 78, cel: [6, 14.6, 0], fov: 28 },
  ]
  const kam = (t: number) => lot(t, K, { dryf: 0.4 })
  /** cień obejmuje drukarkę razem ze znakami */
  const cn = (c: Kadr) => {
    const x = k(odl(c), 26, 92, (v) => v)
    return { cienR: lerp(13, 74, x), cienCel: lerp3(c.cel, [Math.min(84, Math.max(10, c.cel[0])), 10, -8], x) }
  }

  // ───── rzędy znaków ─────
  const V = 25 // cm na sekundę
  const rzad = (r: number, tx: string, x0: number, f: (c: number, x: number) => Partial<Zn> | null = () => ({}), petla = false, stoi = 0): Zn[] => {
    const L: Zn[] = []
    const a = Math.floor((5 - x0) / P)
    const b = Math.ceil((PRAWA - x0) / P)
    for (let c = petla ? a : Math.max(0, a); c <= (petla ? b : Math.min(b, tx.length - 1)); c++) {
      const x = x0 + c * P
      if (x < 5 || x > PRAWA) continue
      const z = f(c, x)
      // najniższy rząd nie chowa się za ekranem monitora, więc jego znaki wstają z podłogi
      const w0 = r === 2 ? k(PRAWA - x, 0, 8, OUT) : 1
      const w = lerp(w0, w0 > 0.5 ? 1 : 0, stoi) // gdy rząd stoi, ostatni znak stoi prosto
      if (w < 0.02) continue
      if (z) L.push({ ch: tx[((c % tx.length) + tx.length) % tx.length], x, y: lerp(0.1, YR[r], w), rx: (-Math.PI / 2) * (1 - w), ...z })
    }
    return L
  }
  // rzędy zatrzymują się dokładnie tak, żeby pierwszy znak stał przy drukarce
  const przes = (r: number) => {
    const x = 40 - V * JAM + r * 1.3
    return LEWA - x - P * Math.round((LEWA - x) / P)
  }
  const kolumna = (c: number, r: number) => c - Math.round((LEWA - (40 + r * 1.3 + przes(r) - V * JAM)) / P)
  const zatrz = (t: number, a: number) => -1.7 * drga(t, a, 7, 9)
  const rzedy = (t: number): Zn[] => {
    if (t < PL1 + 3.2) {
      const flow = 78 * Math.max(0, t - PL1)
      return [0, 1, 2].flatMap((r) => {
        if (t < ZP0) {
          const x0 = 40 + r * 1.3 + przes(r) - V * Math.min(t, JAM) - zatrz(t, JAM)
          return rzad(r, OBCE[r], x0, (c, x) => {
            const z = OBCE[r][((c % OBCE[r].length) + OBCE[r].length) % OBCE[r].length]
            return obrot(t, JAM + 0.06 + Math.max(0, x - LEWA) * 0.0085 + r * 0.05, z, '?')
          }, true, k(t, JAM, JAM + 0.3))
        }
        return rzad(r, ZPL[r], LEWA - flow, (c) => {
          const x = LEWA + c * P
          return x > PRAWA ? {} : obrot(t, ZP0 + (PRAWA - 13 - Math.min(x, PRAWA - 13)) * 0.005 + r * 0.05, '?', ZPL[r][c] === ' ' ? '?' : ZPL[r][c])
        }, false, 1 - k(t, PL1, PL1 + 0.2))
      })
    }
    if (t > s6 - 0.3 && t < WI2[0] + 0.8) {
      // ten sam rozkaz wysłany jeszcze raz: dobiega do drukarki i stoi
      const a = s6 + 0.42
      return [0, 1, 2].flatMap((r) => rzad(r, ZPL[r], LEWA + 90 * (1 - k(t, s6 - 0.3, a + r * 0.05, OUT)) + zatrz(t, a + r * 0.05) * -0.6, undefined, false, k(t, a, a + 0.3)))
    }
    if (t > WI2[1] - 0.6 && t < T(7, 'przytrzymaj') + 0.4)
      return [0, 1, 2].flatMap((r) =>
        rzad(r, MOJE[r], LEWA + 1.6, (c) => {
          // znak po znaku przewraca się na podłogę
          const a = SPA + c * 0.045 + (2 - r) * 0.1
          const f = 0.2 + 0.1 * (2 - r)
          const u = Math.max(0, Math.min(1, (t - a) / f))
          const kl = u < 1 ? 0 : Math.abs(drga(t, a + f, 8, 12))
          return { y: lerp(YR[r], 0.12 + r * 0.03, u * u) + 0.8 * kl, z: ZR + [27, 17.5, 8][r] * u, rx: (-Math.PI / 2) * k(u, 0, 1, IN) }
        })
      )
    if (t > SEND - 0.05 && t < XZ + 0.3)
      return [0, 1, 2].flatMap((r) => {
        const kon = r === 2 ? ZPL[2].length - 3 : ZPL[r].length
        const x0 = PRAWA + r * 5 - 186 * (t - SEND)
        const L = rzad(r, ZPL[r].slice(0, kon), x0)
        // zamykające ^XZ jedzie osobno, na samym końcu
        return r === 2 ? [...L, ...rzad(1, '^XZ', lerp(PRAWA, 2, k(t, XZ - 0.72, XZ + 0.06, (v) => v)))] : L
      })
    if (t > s9 - 0.1) {
      // koniec rozkazu: w ostatnim rzędzie po ^X nie ma Z
      const a = FL3 + 0.36
      return [0, 1, 2].flatMap((r) => {
        const tx = r === 2 ? '^FDA12^FS^PQ1^X'.slice(-14) : ZPL[r].slice(-15)
        return rzad(r, tx, LEWA + 92 * (1 - k(t, s9 + 0.1, a + r * 0.05, OUT)) + zatrz(t, a + r * 0.05) * -0.6)
      })
    }
    return []
  }

  // ───── stan drukarki i komputera ─────
  const diody = (t: number): St[] => {
    const dane: St[] = ['g', null, bl(t, 0.12) > 0.5 ? 'g' : null, null, null]
    if (t < OFF1) return dane
    if (t < ON1) return CIEMNA
    if (t < s6 + 0.1) return poWlaczeniu200(t - ON1)
    if (t < OFF2) return dane
    if (t < ON2) return CIEMNA
    if (t < REL3 + 0.1) return poWlaczeniu200(t - ON2)
    // kalibracja: STATUS i SUPPLIES mrugają raz na żółto, potem miga PAUSE
    if (t < REL3 + 0.36) return ['y', null, null, 'y', null]
    if (t < s8 + 0.02) return [null, bl(t, REL3 + 0.36) > 0.5 ? 'y' : null, null, null, null]
    if (t < SEND) return GOTOWA
    if (t < DR8[1]) return ['g', null, bl(t, SEND) > 0.5 ? 'g' : null, null, null]
    if (t < s9 + 0.12) return GOTOWA
    return ['g', null, bl(t, FL3 - 0.12) > 0.5 ? 'g' : null, null, null]
  }
  const lcd = (t: number): StanLcd | null => {
    const start = (dt: number): StanLcd | null => (dt < 0.35 ? null : dt < 2.6 ? { logo: true } : {})
    if (t < OFF1) return {}
    if (t < ON1) return null
    if (t < OFF2) return start(t - ON1)
    if (t < ON2) return null
    if (t < REL3 + 0.1) return start(t - ON2)
    return t < s8 + 0.02 ? PODK : {}
  }
  const stan = (d: Drukarka, t: number, kol: string, zeZnakami = true) => {
    panel(d, diody(t))
    if (Z230) d.lcd(lcd(t))
    const prz = (a: number) => k(t, a - 0.03, a + 0.03, (v) => v)
    d.dod.wlacznik(1 - prz(OFF1) + prz(ON1) - prz(OFF2) + prz(ON2))
    d.dod.zasilanie(0, { poz: [-270, 0.4, -70], obrY: Math.PI / 2 }, [[-9.5, 0.6, -38], [-26, 0.4, -50], [-80, 0.4, -62]])
    d.dod.wtykSc.visible = false
    d.dod.usb(0, [[U[0] + 0.6, 2.6, U[2] - 16], [2, 0.35, -40], [30, 0.35, -36], [72, 0.35, -30], [96, 0.35, -24], [103, 0.4, -14]])
    const [h1, h2, h3] = [trzymaj(t, HOLD1, REL1), trzymaj(t, HOLD2, REL2), trzymaj(t, HOLD3, REL3)]
    d.wcisnij(KL.pause, Math.max(h1, h2, h3))
    d.wcisnij(KL.feed, Math.max(h1, h2))
    d.wcisnij(KL.cancel, h3)
    if (t < DR8[0]) szesnastkowe(d, 2 * SKOK * k(t, DRH[0], DRH[1], (v) => v), t - ODR)
    else {
      const p = SKOK * k(t, DR8[0], DR8[1], (v) => v)
      d.etykiety({ posuw: p, wystaje: -0.15 + p, druk: 'druk', ugiecie: UG })
    }
    if (zeZnakami) znaki(d).ustaw(rzedy(t), kol)
    d.op.pokazMonitor(MON, MA, { warstwy: [warstwa(Z230 ? 'druk-zt230' : 'druk-zt220', DRUK)] })
  }

  // ───── słowa ─────
  const ref = (t: number) => lot(t, K, { dryf: 0 })
  /** słowo przesunięte w lewo: po prawej stoi monitor */
  const lewo = (c: Kadr, x: number): Kadr => ({ ...c, poz: [c.poz[0] - x, c.poz[1], c.poz[2]], cel: [c.cel[0] - x, c.cel[1], c.cel[2]] })
  const w1 = haslo({ tx: H.w, ref: ref(FL1), gora: GORA200, szer: 0.66 })
  const w2 = haslo({ tx: 'USTAWIENIA FABRYCZNE', ref: lewo(ref(T(6, 'fabryczne')), 6), gora: GORA200, szer: 0.79 })
  const w3 = haslo({ tx: 'GOTOWE', ref: ref(got), gora: GORA200, szer: 0.66 })
  const okno = (t: number, a: number, b: number) => k(t, a, a + 0.16) * (1 - k(t, b - 0.14, b))
  const wjazd = (t: number, a: number) => ({ dy: -0.9 * (1 - k(t, a, a + 0.28, OUT)) })
  type Kol = 'j' | 'n' | 'z'
  const swiat = (kol: Kol): Poza => (d, t) => {
    const c = kam(t)
    stan(d, t, kol === 'j' ? TUSZ_ : BIEL)
    if (t < s2) w1(d, c, 1 - k(t, NIC + 0.02, NIC + 0.2), kol === 'j' ? TUSZ_ : BIEL)
    if (kol === 'n') w2(d, c, okno(t, T(6, 'przywróć') + 0.04, WI2[0] + 0.12), BIEL, wjazd(t, T(6, 'przywróć') + 0.04))
    if (kol === 'z') w3(d, c, okno(t, got - 0.12, s9 + 0.36), BIEL, wjazd(t, got - 0.12))
    return { kadr: c, ust: kol === 'j' ? jasno(cn(c)) : zalane(kol === 'n' ? NOC : ZIEL, cn(c)) }
  }
  const [PJ, PN, PZ] = (['j', 'n', 'z'] as Kol[]).map(swiat)
  /** wejście koloru: ZT220 kołem z diody, ZT230 kwadratami jak odświeżany ekran */
  const wejscie = (a: number, p: V3, dl = 0.42) => (Z230 ? { sc: polami(a, p, kam, dl) } : { krag: { p, dl } })

  // ═════ 1. Rzędy znaków biegną do drukarki, DATA miga, kadr ciemnieje od diody; z drukarki nic nie wychodzi ═════
  B.ujecie({ od: 0, poza: PJ })
  B.ujecie({ od: FL1, doo: s3 + 0.5, ...wejscie(FL1, LED(2)), poza: PN })
  B.napis('nic się nie drukuje', T(1, 'się') + 0.1, s2 + 0.02, { y: 985 })
  B.dz('licznik', 0.2, 0.4)
  B.dz('lampka', T(1, 'miga'), 0.8)
  B.dz('lampka', FL1, 1)
  B.dz('uderzenie', FL1 + 0.08, 0.9)
  B.dz('szum', NIC + 0.24, 0.6)
  B.dz('uderzenie', T(1, 'drukuje'), 0.6)

  // ═════ 2. DATA z bliska, potem wzdłuż rzędów do komputera i z powrotem; rzędy stają i zmieniają się w znaki zapytania ═════
  B.podpis('DATA miga', LED(2), s2 + 0.42, T(2, 'komputer') - 0.36, 400, -190)
  B.napis('komputer wysyła dane', T(2, 'coś') - 0.06, T(2, 'ale') + 0.06, { x: 640 })
  B.napis('drukarka ich nie rozumie', T(2, 'nie') + 0.12, s3 + 0.02)
  B.dz('lampka', T(2, 'dioda'), 0.6)
  B.dz('szum', T(2, 'komputer') + 0.1, 0.7)
  B.dz('licznik', T(2, 'wysyła'), 0.5)
  B.dz('szum', T(2, 'ale') + 0.3, 0.6)
  B.dz('uderzenie', JAM, 1)
  B.dz('licznik', JAM + 0.3, 0.9)

  // ═════ 3. Sterownik: model i ZPL w tytule okna; znaki obracają się w ZPL ═════
  B.ujecie({ od: s3 - 0.02, krag: { p: M.p(700, 400), dl: 0.44 }, poza: PJ })
  const naTyt = (a: number, b: number): V3[] => M.rogi(DRUK, [a, 12, b, 56])
  B.N.push({
    od: T(3, 'modelu') - 0.1,
    doo: ZP0 + 0.3,
    el: (t, c) => (
      <>
        <Obwod t={t} od={T(3, 'modelu') - 0.06} doo={ZP0 + 0.1} kadr={c} P={naTyt(243, 347)} kol={NIEB} ods={7} />
        <Obwod t={t} od={T(3, 'wersji') - 0.16} doo={ZP0 + 0.1} kadr={c} P={naTyt(472, 533)} kol={NIEB} ods={7} />
      </>
    ),
  })
  B.napis('sterownik', T(3, 'sterownik') - 0.04, T(3, 'modelu') - 0.12)
  B.napis(`model ${H.w}`, T(3, 'modelu') - 0.02, T(3, 'wersji') - 0.24)
  B.napis('wersja ZPL', T(3, 'wersji') - 0.14, PL1 + 0.3)
  B.dz('szum', s3 + 0.2, 0.6)
  B.dz('dotyk', T(3, 'modelu'), 0.8)
  B.dz('dotyk', T(3, 'wersji'), 0.8)
  B.dz('licznik', ZP0 + 0.36, 1)
  B.dz('klik', PL1, 0.6)

  // ═════ 4. Zamiast etykiety rzędy liter i cyfr; wyłącz i włącz ═════
  B.napis('rzędy liter i cyfr', T(4, 'rzędy') - 0.04, T(4, 'tryb') - 0.12)
  B.napis('tryb testowy', T(4, 'tryb') - 0.02, WI1[0] + 0.04)
  B.dz('szum', PL1 + 0.3, 0.6)
  B.dz('druk', DRH[0], 0.8, { dl: DRH[1] - DRH[0] })
  B.dz('oderwij', ODR + 0.04, 0.8)

  // ciemne zalanie sceny 6 leży pod wierszami, które ją zamykają
  B.ujecie({ od: FL2, doo: WI2[0] + 0.6, ...wejscie(FL2, LED(2)), poza: PN })

  // ───── widok w dwóch wierszach: na górze panel, pod nim wyłącznik; wiersze wjeżdżają z prawej i odjeżdżają w lewo jak dane ─────
  const GRA = 640
  const wiersze: [number, number][] = [WI1, WI2] as [number, number][]
  const ruch = (t: number, a: number, b: number, i: number) => 1960 * (1 - k(t, a + 0.07 * i, a + 0.42 + 0.07 * i, OUT)) - 1960 * k(t, b + 0.06 * i, b + 0.36 + 0.06 * i, IN)
  const PG: V3 = Z230 ? [PK[0], PK[1] + 0.6, PK[2]] : PK
  const gora = (t: number) => {
    const w = t < s5 + 1 ? WI1 : WI2
    const c = lot(t, [
      { t: w[0], az: -9, el: 5, d: DM * (Z230 ? 1.72 : 1.62), cel: PG, fov: 28 },
      { t: w[1] + 0.4, az: 1, el: 5, d: DM * (Z230 ? 1.58 : 1.46), cel: PG, fov: 28 },
    ], { dryf: 0.3 })
    return { ...(Z230 ? wBok(c, -0.2) : c), dy: (GRA / 2 - 540) / 1080 }
  }
  const dol = (t: number) => {
    const w = t < s5 + 1 ? WI1 : WI2
    const cel: V3 = [W[0] + 0.6, W[1] - 0.1, W[2]]
    const c = lot(t, [
      { t: w[0], az: 205, el: 6, d: 27, cel, fov: 28 },
      { t: w[1] + 0.4, az: 194, el: 5, d: 22.5, cel, fov: 28 },
    ], { dryf: 0.3 })
    return { ...c, dy: ((GRA + 12 + 1080) / 2 - 540) / 1080 }
  }
  const wGornym: Poza = (d, t) => { const c = gora(t); stan(d, t, TUSZ_, false); return { kadr: c, ust: jasno(cien(c)) } }
  const wDolnym: Poza = (d, t) => { const c = dol(t); stan(d, t, TUSZ_, false); return { kadr: c, ust: jasno(cien(c)) } }
  for (const [a, b] of wiersze) {
    B.ujecie({ od: a, doo: b + 0.38, sc: () => `M0 0H1920V${GRA}H0Z`, styl: (t) => ({ transform: `translateX(${ruch(t, a, b, 0).toFixed(1)}px)` }), poza: wGornym })
    B.ujecie({ od: a, doo: b + 0.44, sc: () => `M0 ${GRA + 12}H1920V1080H0Z`, styl: (t) => ({ transform: `translateX(${ruch(t, a, b, 1).toFixed(1)}px)` }), poza: wDolnym })
    B.N.push({
      od: a,
      doo: b + 0.44,
      el: (t) => {
        const [x0, x1] = [ruch(t, a, b, 0), ruch(t, a, b, 1)]
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <rect x={Math.min(x0, x1)} y={GRA - 0.5} width={1920 + Math.abs(x0 - x1)} height={13} fill={BIEL} />
            {[[x0, 0, GRA], [x1, GRA, 1080]].map(([x, y, z], i) => (
              <React.Fragment key={i}>
                {x > 0.5 && <rect x={x - 12} y={y} width={12} height={z - y} fill={BIEL} />}
                {x < -0.5 && <rect x={x + 1920} y={y} width={12} height={z - y} fill={BIEL} />}
              </React.Fragment>
            ))}
          </svg>
        )
      },
    })
    B.dz('wysun', a + 0.12, 0.7)
    B.dz('szum', b + 0.16, 0.5)
  }
  const ND = { x: 330, y: GRA + 130 }
  const NG = { x: Z230 ? 1510 : 1480, y: 110 }
  B.napis('wyłącz', OFF1 - 0.2, ON1 - 0.2, ND)
  B.napis('włącz', ON1 - 0.1, WI1[1] - 0.12, ND)
  B.dz('przelacznik', OFF1, 1)
  B.dz('przelacznik', ON1, 1)
  B.dz('prad', ON1 + 0.2, 0.3)

  // ═════ 5. PAUSE + FEED włącza tryb testowy ═════
  const NAP = { x: Z230 ? 1290 : 1300 }
  B.napis('tryb testowy', T(5, 'tryb') - 0.04, T(5, 'przytrzymasz') + 0.02, NAP)
  B.napis('PAUSE + FEED', T(5, 'razem') - 0.06, REL1, NAP)
  B.R.push({ i: KL.pause, od: HOLD1, doo: REL1 }, { i: KL.feed, od: HOLD1, doo: REL1 })
  B.dz('guziki', HOLD1, 1)
  B.dz('klik', REL1, 0.6)

  // ═════ 6. Rzędy znowu stoją: ustawienia fabryczne ═════
  B.dz('szum', s6 + 0.1, 0.5)
  B.dz('uderzenie', s6 + 0.44, 0.7)
  B.dz('lampka', FL2, 1)
  B.dz('uderzenie', T(6, 'przywróć') + 0.1, 0.9)
  B.napis('wyłącz', OFF2 - 0.2, HOLD2 - 0.3, ND)
  B.napis('FEED + PAUSE', T(6, 'przyciski') - 0.04, T(6, 'puść') - 0.14, NG)
  B.napis('włącz', ON2 - 0.12, T(6, 'puść') - 0.04, ND)
  B.napis('gaśnie pierwsza dioda', T(6, 'zgaśnie') - 0.04, WI2[1] - 0.12, NG)
  B.napis('puść przyciski', REL2 - 0.06, WI2[1] - 0.12, ND)
  B.R.push({ i: KL.feed, od: HOLD2, doo: REL2, poza: wGornym }, { i: KL.pause, od: HOLD2, doo: REL2, poza: wGornym })
  B.dz('przelacznik', OFF2, 1)
  B.dz('guziki', HOLD2, 1)
  B.dz('przelacznik', ON2, 1)
  B.dz('prad', ON2 + 0.2, 0.3)
  B.dz('lampka', ZGA, 0.9)
  B.dz('klik', REL2, 0.8)

  // ═════ 7. Twoje ustawienia się przewracają; kalibracja od nowa ═════
  B.napis('twoje ustawienia', T(7, 'twoje') - 0.04, T(7, 'skalibruj') - 0.14)
  B.napis('skalibruj etykiety', T(7, 'skalibruj') - 0.02, T(7, 'przytrzymaj') - 0.06)
  B.napis('PAUSE + CANCEL', T(7, 'przyciski') - 0.02, T(7, 'dwie') - 0.14, NAP)
  B.napis('2 sekundy', T(7, 'dwie') - 0.02, REL3 + 0.04, NAP)
  B.R.push({ i: KL.pause, od: HOLD3, doo: REL3 }, { i: KL.cancel, od: HOLD3, doo: REL3 })
  B.dz('uderzenie', SPA + 0.3, 0.8)
  B.dz('marszcz', SPA + 0.5, 0.6)
  B.dz('uderzenie', SPA + 0.9, 0.6)
  B.dz('szum', T(7, 'skalibruj'), 0.5)
  B.dz('guziki', HOLD3, 1)
  B.dz('klik', REL3, 0.7)
  B.dz('lampka', REL3 + 0.12, 0.8)

  // ═════ 8. Cały rozkaz wpada do drukarki, ^XZ na końcu; etykieta ═════
  B.ujecie({ od: MOC, doo: FL3 + 0.5, ...wejscie(MOC, LED(0), 0.4), poza: PZ })
  B.napis('jeszcze raz', T(8, 'jeszcze') - 0.04, XZ - 0.1, { x: 420 })
  B.dz('szum', SEND + 0.3, 0.8)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('licznik', SEND + 0.8, 0.6)
  B.dz('uderzenie', XZ, 0.8)
  B.dz('druk', DR8[0], 0.8, { dl: DR8[1] - DR8[0] })
  B.dz('uderzenie', got, 0.9)

  // ═════ 9. Dalej tylko miga: w rozkazie brakuje końca albo zawodzi elektronika ═════
  B.ujecie({ od: FL3, ...wejscie(FL3, LED(2)), poza: PN })
  const PL: V3 = [12.2, 14, 1]
  B.N.push({
    od: pro - 0.06,
    doo: ele + 0.1,
    el: (t, c) => <Obwod t={t} od={pro - 0.02} doo={T(9, 'albo') + 0.06} kadr={c} P={[[LUKA[0] - 1.8, LUKA[1] + 3.1, ZR], [LUKA[0] + 1.8, LUKA[1] + 3.1, ZR], [LUKA[0] + 1.8, LUKA[1] - 3.1, ZR], [LUKA[0] - 1.8, LUKA[1] - 3.1, ZR]]} kol={CZERW} ods={8} />,
  })
  B.N.push({
    od: ele - 0.1,
    doo: zgl,
    el: (t, c) => {
      const [x, y] = naEkran(c, PL)
      const we = k(t, ele - 0.02, ele + 0.26, SPR) * (1 - k(t, zgl - 0.2, zgl - 0.04, IN))
      return we > 0.02 && <Uklad x={x} y={y} s={we * 1.1} />
    },
  })
  B.napis('projekt etykiety', pro - 0.04, T(9, 'albo') + 0.02, { y: 985 })
  B.napis('elektronika drukarki', ele - 0.02, zgl - 0.08)
  B.dz('lampka', FL3, 1)
  B.dz('szum', FL3 + 0.1, 0.6)
  B.dz('uderzenie', FL3 + 0.4, 0.8)
  B.dz('szum', pro - 0.2, 0.4)
  B.dz('dotyk', pro, 0.9)
  B.dz('szum', ele - 0.2, 0.4)
  B.dz('prasa', ele + 0.08, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: PL })
  return q
}

export const Zt220MigaData = utworzFilm('ZT220', film, ['druk-zt220'])
export const Zt230MigaData = utworzFilm('ZT230', film, ['druk-zt230'])
