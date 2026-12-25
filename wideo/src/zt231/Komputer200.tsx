import React from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { Blysk, Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, OPCJE, STRONA, ZSU, jednostki, monitorOkien, otworz, warstwa, type Warstwa } from '../zd220/okna'
import { wlasnaTasma, type Nadruk } from './CoDruga'
import { CZERW, IOQ, SPR, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { NIEB } from './Kreski'
import { CIEMNA, GORA200, GOTOWA, KL, kadry200, polami } from './Zestaw200'
import { Kabel, zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import { ET_X, plotno, tekstura, tor, type Drukarka } from './model'
import { ZIEL, bl, cien, haslo, odl, panel, poWlaczeniu200, scenaKoncowa, trzymaj, utworzFilm, wBok, zalane, type Budowa, type Koniec, type St } from './Zestaw'
import type { Poza } from './Zasoby'

// Komputer nie widzi drukarki podłączonej kablem USB (ZT220 i ZT230).
// Motyw: droga kabla. Drukarka stoi z prawej, komputer z lewej, a po podłodze między nimi biegnie jeden kabel. Gdzie droga jest przerwana,
// tam pęka cały obraz: pionowa szczelina, a kawałek za nią stoi wyżej albo niżej i kabel się nie schodzi. Wszystko za pierwszym pęknięciem,
// licząc od drukarki, jest czerwone. Każdy krok naprawy składa następny kawałek drogi, a zbliżenia złączy otwierają się w samej szczelinie.

const BIEL = '#FFFFFF'

// ───────────────────────── stanowisko ─────────────────────────

const MON: V3 = [-80, 0, -12]
const M = monitorOkien(MON, 0)
const PC: V3 = [-63, 0, 3] // mały komputer pod monitorem; gniazda USB na boku od strony drukarki
const [PW, PH, PD] = [17, 4.6, 18]
const BOK = PC[0] + PW / 2
const GA: V3 = [BOK, 2.5, 1.2] // tu trafia kabel drukarki
const GB: V3 = [BOK, 2.5, 7.6] // tu siedzi rozgałęziacz
const HUB: V3 = [-41, 0.95, 6.5]
const HL = 8.6
const HG: V3 = [HUB[0] + HL / 2, 0.95, 6.5] // gniazdo rozgałęziacza od strony drukarki
/** pęknięcia obrazu: miejsca na drodze, od drukarki do komputera */
const PEK: V3[] = [[-17.5, 1, 6.5], [HG[0] + 0.2, 1, 6.5], [BOK + 2.2, 1, 6.5]]
/** o ile px w dół stoi kawałek obrazu za pęknięciem */
const USKOK = [44, -50, 56]
const wek = (p: V3) => new THREE.Vector3(...p)

type Czesci = { pc: THREE.Group; wA: THREE.Group; wB: THREE.Group; hub: THREE.Group; ogon: Kabel; karta: THREE.Group }
const WL = new WeakMap<Drukarka, Czesci>()
const czesci = (d: Drukarka): Czesci => {
  const jest = WL.get(d)
  if (jest) return jest
  const siatka = (g: THREE.BufferGeometry, m: THREE.Material, r: THREE.Object3D, p: V3 = [0, 0, 0], c = true) => {
    const s = new THREE.Mesh(g, m)
    s.castShadow = s.receiveShadow = c
    s.position.set(...p)
    r.add(s)
    return s
  }
  const stal = d.mat.stal
  const czarny = new THREE.MeshStandardMaterial({ color: '#17191C', roughness: 0.55 })
  const czern = new THREE.MeshStandardMaterial({ color: '#050607', roughness: 0.9 })
  const bialy = new THREE.MeshPhysicalMaterial({ color: '#EEF1F3', roughness: 0.4, clearcoat: 0.2 })
  const grafit = new THREE.MeshPhysicalMaterial({ color: '#363E45', roughness: 0.5, clearcoat: 0.15 })
  // mały komputer: obudowa, przycisk z diodą z przodu, dwa gniazda USB na boku
  const pc = new THREE.Group()
  siatka(new RoundedBoxGeometry(PW, PH - 0.4, PD, 5, 0.5), grafit, pc, [0, PH / 2 + 0.1, 0])
  for (const x of [-6, 6]) for (const z of [-6.4, 6.4]) siatka(new THREE.CylinderGeometry(0.7, 0.7, 0.34, 20), czern, pc, [x, 0.17, z])
  siatka(new THREE.TorusGeometry(0.55, 0.08, 10, 30), new THREE.MeshBasicMaterial({ color: '#DDE6EA', toneMapped: false }), pc, [-6, 2.5, PD / 2 + 0.01], false)
  for (const g of [GA, GB]) {
    const z = g[2] - PC[2]
    siatka(new RoundedBoxGeometry(0.1, 0.78, 1.56, 2, 0.04), stal, pc, [PW / 2 + 0.02, g[1], z], false)
    siatka(new THREE.BoxGeometry(0.02, 0.54, 1.3), czern, pc, [PW / 2 + 0.075, g[1], z], false)
    siatka(new THREE.BoxGeometry(0.02, 0.16, 1.06), bialy, pc, [PW / 2 + 0.085, g[1] + 0.1, z], false)
  }
  pc.position.set(...PC)
  // wtyczka USB typu A: początek układu na licu gniazda, kabel wychodzi w +x, leży na płasko
  const wtyk = () => {
    const g = new THREE.Group()
    siatka(new RoundedBoxGeometry(1.5, 0.46, 1.2, 3, 0.05), stal, g, [-0.35, 0, 0])
    for (const z of [-0.28, 0.28]) siatka(new THREE.BoxGeometry(0.22, 0.48, 0.2), czern, g, [-0.62, 0, z], false)
    siatka(new RoundedBoxGeometry(2.8, 0.95, 1.65, 4, 0.24), czarny, g, [1.6, 0, 0])
    siatka(new THREE.CylinderGeometry(0.42, 0.28, 1.0, 20).rotateZ(-Math.PI / 2), czarny, g, [3.3, 0, 0])
    d.g.add(g)
    return g
  }
  const hub = new THREE.Group()
  siatka(new RoundedBoxGeometry(HL, 1.7, 4, 4, 0.4), bialy, hub)
  for (let i = 0; i < 3; i++) {
    siatka(new RoundedBoxGeometry(1.56, 0.1, 0.78, 2, 0.04), stal, hub, [-2.5 + i * 2.5, 0.83, 0.4], false)
    siatka(new THREE.BoxGeometry(1.3, 0.02, 0.54), czern, hub, [-2.5 + i * 2.5, 0.89, 0.4], false)
  }
  siatka(new RoundedBoxGeometry(0.1, 0.78, 1.56, 2, 0.04), stal, hub, [HL / 2 + 0.01, 0, 0], false)
  siatka(new THREE.BoxGeometry(0.02, 0.54, 1.3), czern, hub, [HL / 2 + 0.07, 0, 0], false)
  d.g.add(hub)
  const ogon = new Kabel(0.24, czarny, 60)
  d.g.add(ogon.m)
  // etykieta testowa w drodze: mała sztywna karta stojąca na kablu
  const karta = new THREE.Group()
  const [KW, KH] = [10.4, 5.2]
  const pl = plotno(KW * 100, KH * 100)
  const c = pl.getContext('2d')!
  c.scale(100, 100)
  c.fillStyle = '#FBFBF8'
  c.fillRect(0, 0, KW, KH)
  c.translate(0, -0.12)
  testowa(d.wersja)(c, 1)
  siatka(new RoundedBoxGeometry(KW, KH, 0.3, 3, 0.14), new THREE.MeshStandardMaterial({ color: '#FBFBF8', roughness: 0.7 }), karta)
  siatka(new THREE.PlaneGeometry(KW - 0.3, KH - 0.3), new THREE.MeshStandardMaterial({ map: tekstura(pl), roughness: 0.7 }), karta, [0, 0, 0.156], false)
  d.g.add(karta, pc)
  const n: Czesci = { pc, wA: wtyk(), wB: wtyk(), hub, ogon, karta }
  const ukryj = () => {
    for (const g of [n.pc, n.wA, n.wB, n.hub, n.ogon.m, n.karta]) g.visible = false
  }
  d.poZeruj.push(ukryj)
  ukryj()
  WL.set(d, n)
  return n
}

// ───────────────────────── wydruki ─────────────────────────

/** nazwy i zapis jak na wydruku konfiguracji ZT200 */
const USTAW: [string, string][] = [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['ZPL II', 'ZPL MODE']]
const konfiguracja: Nadruk = (c, s) => {
  c.fillStyle = '#15171A'
  c.font = `700 ${0.5 * s}px Menlo, Consolas, monospace`
  c.textAlign = 'left'
  USTAW.forEach(([w, u], i) => {
    const y = (0.9 + i * 0.63) * s
    c.fillText(w, 0.6 * s, y)
    c.fillText(u, 5.6 * s, y)
  })
}
/** etykieta testowa: nazwa sterownika, kod i port */
const testowa = (w: string): Nadruk => (c, s) => {
  c.fillStyle = '#15171A'
  c.textAlign = 'left'
  c.font = `800 ${0.98 * s}px ${FONT}`
  c.fillText('Test page', 0.62 * s, 1.42 * s)
  c.font = `600 ${0.5 * s}px ${FONT}`
  c.fillText(`ZDesigner ${w}-203dpi ZPL`, 0.64 * s, 2.2 * s)
  let q = 11
  let x = 0.66 * s
  for (let i = 0; i < 66; i++) {
    q = (q * 31 + 17) % 101
    const g = (1 + (q % 4)) * 0.0552 * s
    if (i % 2 === 0) c.fillRect(x, 2.62 * s, g, 1.72 * s)
    x += g
  }
  c.font = `600 ${0.4 * s}px ${FONT}`
  c.fillText('USB001', 0.64 * s, 4.86 * s)
}
const UG = 0.6
const P1 = 5.55 // cała etykieta poza listwą
const P2 = P1 + 5.4
const wydruk = (d: Drukarka, p: number) => {
  d.etykiety({ posuw: p, wystaje: -0.2 + p, druk: 'puste', ugiecie: UG })
  // nadruk jest tylko na tym, co przeszło już pod głowicą
  const kon = -0.2 + p
  const e = kon - 1.55 * (1 - k(p, 0, 1.2, (v) => v))
  if (e < kon - 0.01) d.wydruk.ustaw(Math.max(-1.75, e), kon, (s) => tor(s, UG), ET_X, p, 'puste')
  else d.wydruk.g.visible = false
  if (e > -1.74) wlasnaTasma(d, 'zt200-usb', (x) => [konfiguracja, testowa(x.wersja)]).ustaw(-1.75, e, (s) => tor(s, UG), ET_X, p + 0.001, 'druk')
}

// ───────────────────────── wycinki kadru ─────────────────────────

const NIC = 'M0 0Z'
const pas = (a: number, b: number) => {
  const [x, y] = [Math.max(-2, a), Math.min(1922, b)]
  return y - x < 0.6 ? NIC : `M${x.toFixed(1)} -2H${y.toFixed(1)}V1082H${x.toFixed(1)}Z`
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, PB, ED } = kadry200(H)
  const ZL = zlacza(H.w)
  const [W, U] = [ZL.wlacznik, ZL.usb]
  const [s2, s3, s4, s5, s6, s7, s8, s9, s10] = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(S)

  // ───── chwile ─────
  const NIE = T(1, 'nie') - 0.05 // komputer traci drukarkę
  const DROGA0 = T(1, 'podłączonej') - 0.06 // kamera rusza wzdłuż kabla
  const HOLD = T(2, 'wysuwu') - 0.06
  const REL = HOLD + 2.1
  const DR = [REL + 0.24, REL + 1.1] // etykieta z ustawieniami
  const SPRAW = T(2, 'sprawna') - 0.04
  const WP = T(3, 'be') + 0.02 // wtyczka do końca w drukarce
  const WH = T(3, 'stron') + 0.02 // i druga, w rozgałęziaczu
  const WY = T(3, 'podłącz') + 0.06 // kabel wychodzi z rozgałęziacza
  const KO = T(3, 'komputera') + 0.16 // i wchodzi w komputer
  const HB = T(3, 'bez') - 0.04
  const OFF1 = T(4, 'drukarkę') + 0.12
  const OUT1 = T(4, 'kabel') + 0.08
  const STR = s5 + 0.28 // strona na ekranie
  const KLP = T(5, 'sterowniki') + 0.16 // „Pobierz”
  const PRG = KLP + 0.3 // program otwarty
  const IN1 = T(6, 'kabel') + 0.22
  const ON1 = T(6, 'włącz') + 0.24
  const POJ = T(6, 'pojawić') + 0.02
  const NM = T(7, 'ma') - 0.06
  const KN = T(7, 'instalację') + 0.26 // Install New Printer
  const DAL = T(7, 'be') + 0.2 // Next
  const JES = DAL + 0.2
  const STN = s8 + 0.12 // okno sterownika
  const TES = T(8, 'testową') + 0.12 // Print test page
  const KAR = [TES + 0.06, TES + 0.98] // etykieta jedzie kablem do drukarki
  const DAN = KAR[1] - 0.1 // DATA zaczyna migać
  const MOC = s9 + 0.5
  const DR2 = [T(9, 'wyszła') - 0.34, T(9, 'wyszła') + 0.36]
  const got = T(9, 'gotowe')
  const ZN = T(10, 'nie') - 0.06 // droga pęka przy samej drukarce
  const gni = T(10, 'gniazdo')
  const zgl = T(10, 'zgłoś')

  // ───── okna w szczelinie: tył drukarki [otwarcie, zamknięcie] ─────
  const SZC: [number, number][] = [
    [s3 - 0.04, T(3, 'obu') - 0.22],
    [T(4, 'wyłącz') - 0.12, s5 - 0.06],
    [s6 + 0.12, T(6, 'powinna') - 0.24],
    [T(10, 'uszkodzone') - 0.06, zgl + 1],
  ]

  // ───── kamera od frontu, jedna przez cały film ─────
  const PAN = { az: 0, el: 7, d: 150, cel: [-43, 17.4, 0] as V3, fov: 28 }
  const DM = Z230 ? DP * 1.19 : DP * 1.3
  const PK: V3 = Z230 ? [PB[0], PB[1] - 1.1, PB[2]] : PB
  const ETK: V3 = [3.6, 10.2, 20.6]
  const DIO = { el: 5, d: Z230 ? 17.5 : 13.6, cel: (Z230 ? [ED[0], ED[1] + 0.2, ED[2]] : [ED[0], ED[1] - 0.5, ED[2]]) as V3, fov: 28 }
  const FR = { el: 9, d: 121, cel: [0, 17.8, 0] as V3, fov: 28 }
  /** nad monitorem zostaje miejsce na wielkie słowo */
  const BRA = { az: 0, el: 3, cel: [MON[0], 32.6, MON[2]] as V3, fov: 28 }
  const K: Kl[] = [
    { t: 0, ...PAN, d: 157, cel: [-43, 19.6, 0] },
    { t: DROGA0, ...PAN, d: 150, cel: [-43, 19.4, 0] },
    { t: DROGA0 + 0.62, az: 20, el: 15, d: 64, cel: [-20, 4, -2], fov: 28 },
    { t: DROGA0 + 1.12, az: 9, el: 14, d: 56, cel: [-43, 4, 5], fov: 28 },
    { ...M.kam(DROGA0 + 1.72, 960, 70) },
    { ...M.kam(s2 + 0.1, 960, 67) },
    { t: T(2, 'samą') + 0.05, az: -12, el: 8, d: 98, cel: [-6, 14.6, 0], fov: 28 },
    { t: T(2, 'przytrzymaj') - 0.2, az: -14, el: 8, d: 88, cel: [-3, 14.6, 0], fov: 28 },
    { t: HOLD - 0.1, az: -7, el: 5, d: DM * 1.03, cel: PK, fov: 28 },
    { t: REL + 0.02, az: 1, el: 5, d: DM * 0.97, cel: PK, fov: 28 },
    { t: DR[0] + 0.34, az: 5, el: 48, d: 26, cel: ETK, fov: 32 },
    { t: T(2, 'drukarka') - 0.04, az: 7, el: 51, d: 23.4, cel: ETK, fov: 32 },
    { t: SPRAW + 0.08, ...PAN, d: 152 },
    { t: s3 + 0.3, ...PAN, d: 147 },
    { t: SZC[0][1] - 0.02, ...PAN, d: 144 },
    { t: WH - 0.14, az: 26, el: 20, d: 47, cel: [-42, 1.4, 5], fov: 28 },
    { t: WY + 0.1, az: 27, el: 20, d: 45, cel: [-43.5, 1.4, 5], fov: 28 },
    { t: KO, az: 32, el: 21, d: 38, cel: [-49.5, 1.6, 3.6], fov: 28 },
    { t: HB + 0.1, az: 30, el: 21, d: 37, cel: [-49, 1.6, 3.8], fov: 28 },
    { t: HB + 0.9, ...PAN, d: 151 },
    { t: s4 + 0.12, ...PAN, d: 147 },
    { t: T(4, 'brakuje') - 0.06, ...BRA, d: 75 },
    { t: T(4, 'sterownika') + 0.52, ...BRA, d: 72 },
    { t: SZC[1][0] + 0.44, ...PAN, d: 151 },
    { t: SZC[1][1] - 0.14, ...PAN, d: 145 },
    { ...M.kam(STR + 0.36, 960, 74) },
    { ...M.kam(T(5, 'zakładce'), 960, 64) },
    { ...M.kam(PRG + 0.5, 960, 62) },
    { t: SZC[2][0] + 0.36, ...PAN, d: 151 },
    { t: SZC[2][1], ...PAN, d: 145 },
    { t: T(6, 'powinna') + 0.14, az: 10, el: 12, d: 74, cel: [-30, 7, 2], fov: 28 },
    { ...M.kam(POJ - 0.16, 1010, 82, { fov: 27 }) },
    { ...M.kam(s7 + 0.1, 1010, 77, { fov: 27 }) },
    { ...M.kam(KN - 0.3, 960, 73) },
    { ...M.kam(DAL - 0.1, 960, 70) },
    { ...M.kam(STN + 0.1, 960, 68) },
    { ...M.kam(TES + 0.04, 960, 61) },
    { t: lerp(KAR[0], KAR[1], 0.56), az: 4, el: 11, d: 66, cel: [-40, 8, 4], fov: 28 },
    { t: KAR[1] + 0.12, az: -8, ...DIO, d: DIO.d * 1.5 },
    { t: KAR[1] + 0.5, az: -5, ...DIO },
    { t: T(8, 'drukarki') + 0.06, az: 4, ...DIO, d: DIO.d * 0.93 },
    { t: MOC - 0.02, az: -10, ...FR, d: 104 },
    { t: MOC + 0.72, az: -6, ...FR },
    { t: s10 + 0.06, az: -3, ...FR, d: 118 },
    { t: ZN + 0.16, ...PAN, d: 152 },
    { t: zgl + 1, ...PAN, d: 142 },
  ]
  const kam = (t: number) => lot(t, K, { dryf: 0.35 })
  /** cień obejmuje całe stanowisko, razem z komputerem */
  const cn = (c: Kadr) => {
    const x = k(odl(c), 26, 92, (v) => v)
    return { cienR: lerp(13, 74, x), cienCel: lerp3(c.cel, [Math.min(-6, Math.max(-60, c.cel[0])), 12, 0], x) }
  }

  // ───── pęknięcia: 0 = droga cała, 1 = przerwana ─────
  const okno = (t: number, a: number, b: number, dl = 0.2) => k(t, a, a + 0.14, OUT) * (1 - k(t, b, b + dl, IN))
  const otw = [
    (t: number) => okno(t, DROGA0 + 0.1, SPRAW + 0.1) + okno(t, ZN, zgl + 9),
    (t: number) => okno(t, DROGA0 + 0.5, WY + 0.02),
    (t: number) => okno(t, NIE, POJ) + okno(t, NM, JES),
  ]
  /** przesunięcie kawałka i (0 = z drukarką) w px */
  const uskok = (i: number, t: number): number => (i === 0 ? 0 : lerp(uskok(i - 1, t), USKOK[i - 1], otw[i - 1](t)))
  /** „sama drukarka”: jej kawałek obrazu rozsuwa się na cały kadr, a gdy wyjdzie etykieta, droga wraca z lewej */
  const sama = (t: number) => k(t, T(2, 'samą') - 0.16, T(2, 'drukarkę') + 0.1, IOQ) * (1 - k(t, T(2, 'drukarka') + 0.02, SPRAW + 0.04, IOQ))
  const blisko = (t: number) => k(t, SZC[0][1] - 0.1, WH - 0.22, IOQ) * (1 - k(t, HB + 0.16, HB + 0.72, IOQ))
  const pxW = (t: number, x: number) => {
    const p = x < -140 ? -10 : x > 60 ? 1930 : naEkran(kam(t), [x, 1, 6.5])[0]
    // na zbliżeniu rozgałęziacza ostatnie pęknięcie zostaje poza kadrem, żeby nie cięło gniazd komputera
    const f = blisko(t) * clamp01((PEK[1][0] - x) / (PEK[1][0] - PEK[2][0]))
    return lerp(p, Math.min(p, -30), Math.max(sama(t), f))
  }
  /** brzegi kawałka i w px */
  const brzegi = (i: number, t: number): [number, number] => [i === 3 ? -10 : pxW(t, PEK[i][0]), i === 0 ? 1930 : pxW(t, PEK[i - 1][0])]

  // ───── czerwień: od lewego brzegu a do prawego b (cm na drodze) ─────
  /** wtyczka, która jedzie z rozgałęziacza do komputera, ciągnie za sobą czystą drogę */
  const jazda = (t: number) => k(t, WY, KO, IOQ)
  const czerwien = (t: number): [number, number] | null => {
    const [c1, c2, c3] = PEK.map((p) => p[0])
    if (t < NIE) return null
    if (t < PRG + 0.6) {
      const a = lerp(c3, -141, k(t, NIE, NIE + 0.36, OUT))
      let b = lerp(c3, c1, k(t, DROGA0 + 0.1, DROGA0 + 0.44, IOQ))
      b = lerp(b, c2, k(t, SPRAW + 0.06, SPRAW + 0.5, IOQ))
      b = lerp(b, c3, jazda(t))
      b = lerp(b, -141, k(t, PRG, PRG + 0.36, IOQ))
      return a < b - 0.05 ? [a, b] : null
    }
    if (t >= NM && t < JES + 0.6) return [lerp(c3, -141, k(t, NM, NM + 0.32, OUT)), lerp(c3, -141.2, k(t, JES, JES + 0.34, IOQ))]
    if (t >= ZN) return [lerp(c1, -141, k(t, ZN, ZN + 0.4, OUT)), c1]
    return null
  }

  // ───── program na monitorze ─────
  const M230 = Z230 ? 'zt230' : 'zt220'
  const wpisu = (t: number, a: number, znika = false): Warstwa => {
    const [x, y] = jednostki(ZSU, ZSU.wpis)
    const u = znika ? 1 - k(t, a, a + 0.26, IN) : k(t, a, a + 0.3, SPR)
    return warstwa(`zsu-nowa-${M230}`, ZSU, { wyt: [...ZSU.wpis], skala: u, moc: znika ? 1 : k(t, a, a + 0.08), piv: [x, y] })
  }
  const PRZ = STRONA.dol
  const przew = (t: number) => PRZ * k(t, T(5, 'stronie') + 0.1, T(5, 'zakładce') + 0.3, IO)
  const warstwy = (t: number): Warstwa[] => {
    const pusta = warstwa('zsu-pusta', ZSU)
    const L: Warstwa[] = []
    if (t < STR + 0.4) {
      // w scenie 1 na liście jest drukarka, dopóki komputer jej nie zgubi
      if (t < STR + 0.3) L.push(pusta)
      if (t < NIE + 0.3) L.push(wpisu(t, NIE, true))
    }
    if (t >= STR && t < PRG + 0.3) {
      const z = k(t, PRG - 0.06, PRG + 0.2, IN)
      L.push({ img: 'strona-sterowniki', x: 0, y: -przew(t), w: STRONA.w, piv: [920, 540], skala: lerp(0.35, 1, k(t, STR, STR + 0.26, OUT)) * (1 - 0.6 * z), moc: k(t, STR, STR + 0.12) * (1 - z) })
    }
    if (t >= PRG) L.push({ ...pusta, ...otworz(t, PRG, [1601, 852]) })
    if (t >= POJ && t < NM + 0.3) L.push(t < NM ? wpisu(t, POJ) : wpisu(t, NM, true))
    if (t >= JES) L.push(wpisu(t, JES))
    if (t >= KN + 0.08 && t < DAL + 0.4) {
      const z = 1 - k(t, DAL + 0.06, DAL + 0.3, IN)
      const o = otworz(t, KN + 0.08, jednostki(ZSU, ZSU.nowa))
      L.push(warstwa(`opcje-${M230}`, OPCJE, t < DAL ? o : { piv: jednostki(ZSU, ZSU.wpis), skala: z, moc: k(z, 0, 0.3) }))
    }
    if (t >= STN) L.push(warstwa(`druk-${M230}`, DRUK, otworz(t, STN, jednostki(ZSU, ZSU.wpis))))
    return L
  }

  // ───── stan drukarki, kabli i komputera ─────
  const stan = (d: Drukarka, t: number) => {
    const on = t < OFF1 || t >= ON1
    const st: St[] = !on ? CIEMNA : t < OFF1 ? GOTOWA : poWlaczeniu200(t - ON1)
    panel(d, t >= DAN && t < DR2[1] ? ['g', null, bl(t, DAN) > 0.5 ? 'g' : null, null, null] : st)
    if (Z230) d.lcd(((): StanLcd | null => (!on ? null : t < OFF1 ? {} : t - ON1 < 0.35 ? null : t - ON1 < 2.6 ? { logo: true } : {}))())
    d.dod.wlacznik(1 - k(t, OFF1 - 0.03, OFF1 + 0.03, (v) => v) + k(t, ON1 - 0.03, ON1 + 0.03, (v) => v))
    // przewód zasilający idzie za drukarką w prawo, poza kadr: na drodze leży tylko kabel USB
    d.dod.zasilanie(0, { poz: [240, 0.4, -70], obrY: -Math.PI / 2 }, [[-5.6, 0.6, -38], [8, 0.4, -50], [60, 0.4, -62]])
    d.dod.wtykSc.visible = false
    const h = trzymaj(t, HOLD, REL)
    d.wcisnij(KL.feed, h)
    d.wcisnij(KL.cancel, h)
    wydruk(d, P1 * k(t, DR[0], DR[1], (v) => v) + (P2 - P1) * k(t, DR2[0], DR2[1], (v) => v))
    // ── kabel USB
    const n = czesci(d)
    const druk = 2.6 * (1 - k(t, WP - 0.2, WP, IN)) + 6.2 * k(t, OUT1 - 0.04, OUT1 + 0.34, IOQ) * (1 - k(t, IN1 - 0.34, IN1, IN)) + 5.4 * k(t, gni - 0.4, gni - 0.02, IOQ)
    const u = jazda(t)
    const wys = 1.5 * (1 - k(t, WH - 0.18, WH, IN)) // z rozgałęziacza wystaje, dopóki nie zostanie dociśnięta
    const E: V3 = [lerp(HG[0] + wys, GA[0], u), lerp(HG[1], GA[1], u) + 3.4 * Math.sin(Math.PI * u) ** 0.9, lerp(HG[2], GA[2], u)]
    n.wA.visible = true
    n.wA.position.set(...E)
    const Q: V3 = [E[0] + 8.5, 0.35 + 0.42 * (E[1] - 0.35), E[2] + 0.2]
    const krz = d.dod.usb(druk, [
      [U[0] - 1.4, 3, U[2] - 27],
      [-14, 0.35, U[2] - 31],
      [-21.5, 0.35, U[2] - 18],
      [-23, 0.35, -10],
      [lerp(-24.6, -27, u), 0.35, lerp(2.4, 3, u)],
      ...(u > 0.05 ? ([[lerp(-26, -36, u), 0.35, lerp(5.6, 4.6, u)]] as V3[]) : []),
      Q,
      [E[0] + 3.7, E[1], E[2]],
    ])
    // ── komputer
    n.pc.visible = true
    d.op.pokazMonitor(MON, 0, { warstwy: warstwy(t) })
    // ── rozgałęziacz: odsuwa się na bok, potem wychodzi z gniazda i wyjeżdża z kadru
    const pr = k(t, HB, HB + 0.62, IN)
    if (pr < 0.999) {
      const bok = k(t, WY + 0.04, WY + 0.4, OUT)
      const hx: V3 = [HUB[0] + 5 * pr, HUB[1], HUB[2] + 5.4 * bok + 62 * pr]
      n.hub.visible = n.wB.visible = true
      n.hub.position.set(...hx)
      const w = 2.4 * k(t, HB - 0.1, HB + 0.08, IN)
      const b: V3 = [GB[0] + w + 5 * pr, lerp(GB[1], 0.7, k(pr, 0, 0.3)), GB[2] + 62 * pr]
      n.wB.position.set(...b)
      n.ogon.ustaw([[b[0] + 3.7, b[1], b[2]], [b[0] + 5, lerp(b[1], 0.95, 0.5), b[2] + 0.2], [hx[0] - HL / 2 - 1.4, 0.95, hx[2]], [hx[0] - HL / 2 + 0.2, 0.95, hx[2]]])
    }
    // ── etykieta testowa jedzie kablem do drukarki
    if (t > KAR[0] && t < KAR[1] + 0.1) {
      const v = lerp(0.985, 0.12, k(t, KAR[0], KAR[1], (x) => x))
      const p = krz.getPointAt(v)
      n.karta.visible = true
      n.karta.position.set(p.x, p.y + 0.3 + 2.6 * 1.25, p.z)
      n.karta.scale.setScalar(1.25 * k(t, KAR[0], KAR[0] + 0.16, OUT))
      n.karta.rotation.y = 0.1
    }
  }

  // ───── słowa ─────
  /** nazwa modelu stoi za drukarką, cała na prawo od pierwszego pęknięcia */
  const nazwa = (d: Drukarka, t: number) => {
    const kr = 1 - k(t, DROGA0 - 0.12, DROGA0 + 0.02)
    if (kr <= 0) return
    d.haslo(H.w, [-9.5, 42.6, -30], 72 / d.szerHasla(H.w), 0, TUSZ, kr)
  }
  const brak = (d: Drukarka, t: number) => {
    const [a, b] = [T(4, 'brakuje') - 0.04, SZC[1][0] + 0.02]
    const kr = k(t, a, a + 0.14) * (1 - k(t, b - 0.14, b))
    if (kr <= 0) return
    d.haslo('BRAK STEROWNIKA', [MON[0], 46.2 - 0.9 * (1 - k(t, a, a + 0.28, OUT)), MON[2] - 6], 59 / d.szerHasla('BRAK STEROWNIKA'), 0, BIEL, kr)
  }
  const w3 = haslo({ tx: 'GOTOWE', ref: lot(MOC + 0.72, K, { dryf: 0 }), gora: GORA200, szer: 0.66 })

  // ═════ jeden świat w kawałkach: jasny pod spodem, na nim kawałki przesunięte i czerwone ═════
  const swiat = (i: number, kol: 'j' | 'c' | 'z'): Poza => (d, t) => {
    const c0 = kam(t)
    const c: Kadr = { ...c0, dy: (c0.dy ?? 0) + uskok(i, t) / 1080 }
    stan(d, t)
    if (kol === 'j') nazwa(d, t)
    if (kol === 'c') brak(d, t)
    if (kol === 'z') w3(d, c, k(t, got - 0.14, got) * (1 - k(t, s10 - 0.04, s10 + 0.08)), BIEL, { dy: -0.9 * (1 - k(t, got - 0.14, got + 0.14, OUT)) })
    return { kadr: c, ust: kol === 'c' ? czerwono(cn(c)) : kol === 'z' ? zalane(ZIEL, cien(c)) : jasno(cn(c)) }
  }
  /** kawałek z komputerem: do kursorów i ramek na monitorze */
  const przyMon = swiat(3, 'j')
  B.ujecie({ od: 0, poza: swiat(0, 'j') })
  const wCzerwieni = (i: number, t: number): [number, number] | null => {
    const r = czerwien(t)
    if (!r) return null
    const [a, b] = brzegi(i, t)
    const q: [number, number] = [Math.max(a, pxW(t, r[0])), Math.min(b, pxW(t, r[1]))]
    return q[1] - q[0] > 0.6 ? q : null
  }
  for (const i of [1, 2, 3])
    B.ujecie({
      od: NIE,
      sc: (t) => {
        if (Math.abs(uskok(i, t)) < 0.05) return NIC
        const [a, b] = brzegi(i, t)
        const r = wCzerwieni(i, t)
        // cały kawałek jest czerwony: jasnego pod nim nie trzeba rysować
        return r && r[0] <= Math.max(0, a) + 0.7 && r[1] >= Math.min(1920, b) - 0.7 ? NIC : pas(a, b)
      },
      poza: swiat(i, 'j'),
    })
  for (const i of [0, 1, 2, 3])
    B.ujecie({ od: NIE, sc: (t) => { const r = wCzerwieni(i, t); return r ? pas(r[0], r[1]) : NIC }, poza: swiat(i, 'c') })

  // ═════ szczelina otwiera się i pokazuje tył drukarki ═════
  const SW: V3 = [W[0] + 1.25, (W[1] + U[1]) / 2 - 0.2, W[2]]
  const KT: Kl[] = [
    { t: SZC[0][0], az: 214, el: 10, d: 33, cel: [U[0], U[1] - 0.4, U[2] - 2], fov: 28 },
    { t: SZC[0][1], az: 209, el: 8, d: 27, cel: [U[0], U[1] - 0.2, U[2] - 2], fov: 28 },
    { t: SZC[1][0], az: 206, el: 7, d: 29, cel: SW, fov: 28 },
    { t: OUT1 - 0.2, az: 208, el: 8, d: 30, cel: [SW[0], SW[1] - 0.4, SW[2] - 1], fov: 28 },
    { t: SZC[1][1], az: 212, el: 10, d: 34, cel: [SW[0], SW[1] - 0.8, SW[2] - 2.4], fov: 28 },
    { t: SZC[2][0], az: 212, el: 10, d: 34, cel: [SW[0], SW[1] - 0.8, SW[2] - 2.4], fov: 28 },
    { t: SZC[2][1], az: 205, el: 7, d: 28, cel: SW, fov: 28 },
    { t: SZC[3][0], az: 212, el: 9, d: 33, cel: [U[0], U[1], U[2] - 1.6], fov: 28 },
    { t: zgl, az: 205, el: 6, d: 21, cel: [U[0], U[1] + 0.2, U[2]], fov: 28 },
  ]
  /** brzegi szczeliny w px: od pęknięcia przy drukarce do pęknięcia przy komputerze */
  const szczel = (t: number): [number, number] | null => {
    const s = SZC.find(([a, b]) => t >= a && t < b + 0.26)
    if (!s) return null
    const u = k(t, s[0], s[0] + 0.32, OUT) * (1 - k(t, s[1], s[1] + 0.26, IN))
    const [l, p] = [pxW(t, PEK[2][0]) + 8, pxW(t, PEK[0][0]) + 8]
    const o = s === SZC[1] || s === SZC[2] ? (l + p) / 2 : p
    return u < 0.004 ? null : [lerp(o, l, u), lerp(o, p, u)]
  }
  const tyl: Poza = (d, t) => {
    const c0 = lot(t, KT, { dryf: 0.3 })
    const [l, p] = [pxW(t, PEK[2][0]) + 8, pxW(t, PEK[0][0]) + 8]
    const c = wBok(c0, ((l + p) / 2 - 960) / 1920)
    stan(d, t)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: SZC[0][0], doo: zgl + 1, sc: (t) => { const q = szczel(t); return q ? pas(q[0], q[1]) : NIC }, poza: tyl })
  // białe brzegi szczelin i pęknięć
  B.N.push({
    od: NIE,
    doo: zgl - 0.1,
    el: (t) => {
      const q = szczel(t)
      // przed planszą końcową białe linie się zwężają, żeby nie zostały na niej
      const g = 14 * (1 - k(t, zgl - 0.3, zgl - 0.12))
      const L: [number, number][] = [0, 1, 2].map((i) => [pxW(t, PEK[i][0]), g * Math.min(1, otw[i](t))])
      if (q) L.push([q[0], g], [q[1], g])
      if (t > MOC && t < s10 + 0.5) return null
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {L.filter(([x, w], i) => w > 0.2 && x > -20 && x < 1940 && !(q && i < 3 && x > q[0] - 2 && x < q[1] + 2)).map(([x, w], i) => <rect key={i} x={x - w / 2} y={0} width={w} height={1080} fill={BIEL} />)}
        </svg>
      )
    },
  })

  // ═════ 1. Komputer gubi drukarkę, droga pęka; kamera jedzie wzdłuż kabla do pustej listy ═════
  B.dz('ciecie', NIE, 1)
  B.dz('uderzenie', NIE + 0.06, 0.9)
  B.dz('szum', DROGA0 + 0.3, 0.7)
  B.dz('ciecie', DROGA0 + 0.12, 0.8)
  B.dz('ciecie', DROGA0 + 0.52, 0.8)
  B.dz('klik', DROGA0 + 1.7, 0.5)
  B.napis('pusta lista drukarek', DROGA0 + 1.62, s2 + 0.12)

  // ═════ 2. Sama drukarka: FEED + CANCEL, etykieta z ustawieniami ═════
  B.R.push({ i: KL.feed, od: HOLD, doo: REL }, { i: KL.cancel, od: HOLD, doo: REL })
  const NAP = { x: Z230 ? 1290 : 1300 }
  B.napis('FEED + CANCEL', HOLD - 0.1, T(2, 'dwie') - 0.12, NAP)
  B.napis('2 sekundy', T(2, 'dwie') - 0.02, REL - 0.08, NAP)
  B.napis('etykieta z ustawieniami', T(2, 'etykieta') - 0.02, T(2, 'drukarka') - 0.1)
  B.napis('drukarka sprawna', SPRAW, SZC[0][0] - 0.02)
  B.dz('szum', T(2, 'samą') - 0.2, 0.5)
  B.dz('guziki', HOLD, 1)
  B.dz('klik', REL, 0.6)
  B.dz('druk', DR[0], 0.7, { dl: DR[1] - DR[0] })
  B.dz('klik', DR[1], 0.5)
  B.dz('szum', SPRAW - 0.2, 0.5)
  B.dz('wtyczka', SPRAW + 0.28, 1)

  // ═════ 3. Kabel do końca z obu stron i prosto do komputera ═════
  const SR = (t: number) => (pxW(t, PEK[2][0]) + pxW(t, PEK[0][0])) / 2 + 8
  const XG = SR(SZC[0][0] + 0.6)
  B.napis('do końca', WP - 0.3, SZC[0][1] + 0.04, { x: XG })
  B.napis('z obu stron', WH - 0.24, WY - 0.02)
  B.napis('prosto do komputera', T(3, 'prosto') - 0.02, HB - 0.12)
  B.napis('bez rozgałęziacza', HB, s4 - 0.02)
  B.N.push({ od: WP, doo: WP + 0.42, poza: tyl, el: (t, c) => <Blysk t={t} a={WP} kadr={c} p={[U[0], U[1], U[2] - 1.6]} kol={BIEL} r={150} dl={0.36} /> })
  B.dz('wysun', SZC[0][0] + 0.1, 0.6)
  B.dz('wtyczka', WP, 1)
  B.dz('szum', SZC[0][1] + 0.2, 0.5)
  B.dz('wtyczka', WH, 1)
  B.dz('klik', WY + 0.04, 0.7)
  B.dz('szum', lerp(WY, KO, 0.5), 0.4)
  B.dz('wtyczka', KO, 1)
  B.dz('klik', HB, 0.6)
  B.dz('wysun', HB + 0.3, 0.6)

  // ═════ 4. Brakuje sterownika; wyłączona drukarka, odłączony kabel ═════
  const XG2 = SR(SZC[1][0] + 0.7)
  B.napis('wyłącz drukarkę', OFF1 - 0.36, OUT1 - 0.18, { x: XG2 })
  B.napis('odłącz kabel', OUT1 - 0.06, SZC[1][1], { x: XG2 })
  B.dz('szum', s4 + 0.4, 0.5)
  B.dz('uderzenie', T(4, 'brakuje'), 0.9)
  B.dz('wysun', SZC[1][0] + 0.1, 0.6)
  B.dz('przelacznik', OFF1, 1)
  B.dz('klik', OUT1 + 0.02, 0.8)
  B.dz('szum', s5 + 0.1, 0.5)

  // ═════ 5. Program Zebry ze strony; droga do komputera znowu jasna ═════
  B.napis('Zebra Setup Utilities', T(5, 'program') - 0.04, T(5, 'na', 2) - 0.12)
  B.napis('serwis-zebry.pl/sterowniki', T(5, 'na', 2) - 0.02, PRG + 0.06)
  const POB = STRONA.pobierz.map((v) => (v * STRONA.w) / 2600)
  const punktPob = (t: number) => M.p((POB[0] + POB[2]) / 2 + 20, (POB[1] + POB[3]) / 2 + 6 - przew(t))
  B.N.push({ od: KLP - 0.8, doo: PRG + 0.14, poza: przyMon, el: (t, c) => <Kursor t={t} od={KLP - 0.8} doo={PRG + 0.12} kadr={c} p={lerp3(M.p(980, 760), punktPob(t), k(t, KLP - 0.72, KLP - 0.14, IO))} klik={[KLP]} /> })
  B.dz('wysun', STR + 0.1, 0.6)
  B.dz('szum', T(5, 'stronie') + 0.4, 0.3)
  B.dz('klik', KLP, 1)
  B.dz('uderzenie', PRG + 0.08, 0.7)
  B.dz('szum', PRG + 0.24, 0.6)

  // ═════ 6. Kabel, włącznik i drogą do komputera: drukarka pojawia się na liście ═════
  const XG3 = SR(SZC[2][0] + 0.7)
  B.napis('podłącz kabel', IN1 - 0.34, ON1 - 0.2, { x: XG3 })
  B.napis('włącz drukarkę', ON1 - 0.1, SZC[2][1], { x: XG3 })
  B.napis('drukarka na liście', POJ - 0.02, NM - 0.1)
  B.dz('wysun', SZC[2][0] + 0.1, 0.6)
  B.dz('wtyczka', IN1, 1)
  B.dz('przelacznik', ON1, 1)
  B.dz('prad', ON1 + 0.2, 0.4)
  B.dz('szum', T(6, 'powinna'), 0.5)
  B.dz('uderzenie', POJ + 0.1, 0.8)
  B.dz('klik', POJ, 0.7)

  // ═════ 7. Nie ma jej: instalacja nowej drukarki ═════
  const cel = (o: typeof ZSU | typeof OPCJE | typeof DRUK, r: readonly [number, number, number, number]) => M.srodek(o, r)
  B.N.push({
    od: KN - 0.86,
    doo: DAL + 0.3,
    poza: przyMon,
    el: (t, c) => {
      const a = lerp3(M.p(900, 720), cel(ZSU, ZSU.nowa), k(t, KN - 0.78, KN - 0.14, IO))
      const p = lerp3(a, cel(OPCJE, OPCJE.dalej), k(t, DAL - 0.6, DAL - 0.1, IO))
      return (
        <>
          <Obwod t={t} od={T(7, 'model') - 0.16} doo={T(7, 'port') + 0.02} kadr={c} P={M.rogi(OPCJE, OPCJE.nazwa)} kol={NIEB} ods={8} />
          <Obwod t={t} od={T(7, 'port') - 0.04} doo={DAL} kadr={c} P={M.rogi(OPCJE, OPCJE.usb)} kol={NIEB} ods={6} />
          <Kursor t={t} od={KN - 0.86} doo={DAL + 0.26} kadr={c} p={p} klik={[KN, DAL]} />
        </>
      )
    },
  })
  B.napis('Install New Printer', KN - 0.44, T(7, 'wybierz') - 0.1)
  B.napis('twój model', T(7, 'model') - 0.18, T(7, 'port') - 0.08)
  B.napis('port USB', T(7, 'port') - 0.02, DAL + 0.06)
  B.napis('drukarka na liście', JES + 0.02, STN + 0.3)
  B.dz('ciecie', NM, 0.9)
  B.dz('uderzenie', NM + 0.06, 0.7)
  B.dz('klik', KN, 1)
  B.dz('wysun', KN + 0.14, 0.5)
  B.dz('dotyk', T(7, 'model') - 0.1, 0.8)
  B.dz('dotyk', T(7, 'port'), 0.8)
  B.dz('klik', DAL, 1)
  B.dz('uderzenie', JES + 0.2, 0.8)

  // ═════ 8. Etykieta testowa jedzie kablem do drukarki, DATA miga ═════
  const TEST = [68, 1249, 468, 1328] as const
  B.N.push({
    od: STN + 0.24,
    doo: TES + 0.3,
    poza: przyMon,
    el: (t, c) => <Kursor t={t} od={STN + 0.24} doo={TES + 0.26} kadr={c} p={lerp3(M.p(820, 700), cel(DRUK, TEST), k(t, STN + 0.34, TES - 0.16, IO))} klik={[TES]} />,
  })
  B.napis('etykieta testowa', T(8, 'etykietę') - 0.04, KAR[1] - 0.04)
  B.podpis('DATA miga', LED(2), KAR[1] + 0.4, T(8, 'dane') - 0.06, 380, -190)
  B.napis('dane dochodzą do drukarki', T(8, 'dane') + 0.02, s9 - 0.1)
  B.dz('wysun', STN + 0.1, 0.5)
  B.dz('klik', TES, 1)
  B.dz('szum', lerp(KAR[0], KAR[1], 0.5), 0.8)
  B.dz('lampka', DAN + 0.04, 0.8)
  B.dz('klik', T(8, 'dane'), 0.4)

  // ═════ 9. Etykieta wyszła: zielone zalanie z diody DATA ═════
  const wejscie = Z230 ? { sc: (t: number) => zZielonym(t) } : {}
  const zZielonym = (t: number): string | null => {
    // na koniec zieleń zjeżdża w prawo, razem z kamerą, która wraca na drogę
    if (t >= s10) return pas(1930 * k(t, s10, s10 + 0.36, IOQ), 1930)
    return Z230 ? polami(MOC, LED(2), kam, 0.42)(t) : null
  }
  B.ujecie({ od: MOC, doo: s10 + 0.36, ...(Z230 ? wejscie : { krag: { p: LED(2), dl: 0.4 }, sc: (t: number) => zZielonym(t) }), poza: swiat(0, 'z') })
  B.dz('druk', DR2[0], 0.8, { dl: DR2[1] - DR2[0] })
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.06, 1)
  B.dz('uderzenie', got, 0.9)

  // ═════ 10. Droga pęka przy samej drukarce: gniazdo ═════
  const XG4 = SR(SZC[3][0] + 0.8)
  B.napis('gniazdo USB', gni - 0.04, zgl - 0.1, { x: XG4 })
  B.N.push({ od: gni - 0.02, doo: zgl - 0.06, poza: tyl, el: (t, c) => <Obwod t={t} od={gni - 0.02} doo={zgl - 0.06} kadr={c} P={[[U[0] + 0.85, U[1] + 0.95, U[2]], [U[0] - 0.85, U[1] + 0.95, U[2]], [U[0] - 0.85, U[1] - 0.95, U[2]], [U[0] + 0.85, U[1] - 0.95, U[2]]]} kol={CZERW} ods={14} /> })
  B.dz('szum', s10 + 0.2, 0.5)
  B.dz('ciecie', ZN, 1)
  B.dz('uderzenie', ZN + 0.06, 0.8)
  B.dz('wysun', SZC[3][0] + 0.1, 0.6)
  B.dz('klik', gni - 0.3, 0.6)
  B.dz('uderzenie', gni, 0.7)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: [-33, 17, 0] })
  return q
}

const okna = (m: string) => ['zsu-pusta', `zsu-nowa-${m}`, `opcje-${m}`, `druk-${m}`, 'strona-sterowniki']
export const Zt220KomputerNieWidziDrukarki = utworzFilm('ZT220', film, okna('zt220'))
export const Zt230KomputerNieWidziDrukarki = utworzFilm('ZT230', film, okna('zt230'))
